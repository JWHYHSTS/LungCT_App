"""
Kiểm thử tổng quát hóa — Chọn 6 lát cắt kiểm thử ngoài phân phối từ bộ LIDC-IDRI:
- 2 nốt ác tính (chẩn đoán cấp nốt mã 2 = ung thư phổi nguyên phát), 2 bệnh nhân khác nhau
- 2 nốt lành tính (chẩn đoán cấp nốt mã 1 = lành tính / không ác tính), 2 bệnh nhân khác nhau
  (bỏ mã 0 = không rõ và mã 3 = di căn; ưu tiên nốt >= 10 mm, >= 3/4 bác sĩ khoanh, lát diện tích đồng thuận >= 50% lớn nhất)
- 2 lát không có nốt từ 1 bệnh nhân đã chọn, cách mọi nốt đã khoanh >= 30 mm theo trục z và thấy rõ 2 phổi.

Tạo:
- tests/kiem_thu_tong_quat_hoa/lidc/meta/chon_6_lat.tcia (danh sách dự phòng tải NBIA)
- tests/kiem_thu_tong_quat_hoa/lidc/meta/chon_6_lat.json (metadata đầy đủ cho chuyen_dicom_png.py và phan_tich_vung.py)
"""
import argparse
import io
import json
import math
import shutil
import sys
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np
import pydicom
import requests
import xlrd

if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent.parent.parent
LIDC_DIR = ROOT / "tests" / "kiem_thu_tong_quat_hoa" / "lidc"
META_DIR = LIDC_DIR / "meta"
XML_DIR = META_DIR / "LIDC-XML-only"
XLS_PATH = META_DIR / "tcia-diagnosis-data-2012-04-20.xls"
TCIA_FULL_PATH = META_DIR / "TCIA_LIDC-IDRI_20200921.tcia"
TCIA_SUB_PATH = META_DIR / "chon_6_lat.tcia"
SERIES_CACHE_PATH = META_DIR / "tcia_ct_series_cache.json"
SELECTED_JSON_PATH = META_DIR / "chon_6_lat.json"
DICOM_DIR = LIDC_DIR / "dicom"

NBIA_BASE = "https://services.cancerimagingarchive.net/nbia-api/services/v1"


def to_int_or_none(v):
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    try:
        return int(float(s))
    except ValueError:
        return None


def load_diagnosis_xls():
    """Đọc tcia-diagnosis-data-2012-04-20.xls, chỉ giữ bệnh nhân có chẩn đoán cấp nốt 1 hoặc 2."""
    wb = xlrd.open_workbook(str(XLS_PATH))
    sh = wb.sheet_by_index(0)
    patients = {}
    for r in range(1, sh.nrows):
        pid = str(sh.cell_value(r, 0)).strip()
        if not pid.startswith("LIDC-IDRI-"):
            continue
        pat_diag = to_int_or_none(sh.cell_value(r, 1)) or 0
        pat_method = to_int_or_none(sh.cell_value(r, 2)) or 0

        # Nodule 1..5 at columns (4,5), (6,7), (8,9), (10,11), (12,13)
        nod_diags = []
        nod_methods = []
        for c in (4, 6, 8, 10, 12):
            if c < sh.ncols:
                v = to_int_or_none(sh.cell_value(r, c))
                if v is not None:
                    nod_diags.append(v)
                    mv = to_int_or_none(sh.cell_value(r, c + 1)) if (c + 1) < sh.ncols else None
                    nod_methods.append(mv or 0)

        # Chỉ giữ bệnh nhân có chẩn đoán cấp nốt rõ ràng thuộc {1} hoặc {2}, không dính 0 hay 3
        if not nod_diags:
            continue
        unique_diags = set(nod_diags)
        if unique_diags == {1} and pat_diag == 1:
            patients[pid] = {
                "patient_id": pid,
                "diag_code": 1,
                "diag_label": "Benign",
                "diag_methods": nod_methods,
                "num_diagnosed_nodules": len(nod_diags),
            }
        elif unique_diags == {2} and pat_diag == 2:
            patients[pid] = {
                "patient_id": pid,
                "diag_code": 2,
                "diag_label": "Malignant",
                "diag_methods": nod_methods,
                "num_diagnosed_nodules": len(nod_diags),
            }
    return patients


def fetch_ct_series_metadata():
    """Lấy danh sách CT series của LIDC-IDRI từ NBIA API (có cache cục bộ)."""
    if SERIES_CACHE_PATH.exists():
        return json.loads(SERIES_CACHE_PATH.read_text(encoding="utf-8"))
    resp = requests.get(
        f"{NBIA_BASE}/getSeries",
        params={"Collection": "LIDC-IDRI", "Modality": "CT"},
        timeout=45,
    )
    resp.raise_for_status()
    data = resp.json()
    SERIES_CACHE_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return data


def strip_ns(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def parse_xml_series(xml_path: Path):
    """Phân tích tệp XML LIDC-IDRI, trích tất cả nốt >= 3 mm (có đa giác) và vị trí z mọi nốt."""
    tree = ET.parse(str(xml_path))
    root = tree.getroot()
    if strip_ns(root.tag) != "LidcReadMessage":
        return None

    series_uid = None
    study_uid = None
    for elem in root.iter():
        t = strip_ns(elem.tag)
        if t == "SeriesInstanceUid" and elem.text:
            series_uid = elem.text.strip()
        elif t == "StudyInstanceUID" and elem.text:
            study_uid = elem.text.strip()
        if series_uid and study_uid:
            break

    if not series_uid:
        return None

    all_nodule_z = set()
    reader_nodules = []  # list of dicts (one per reader-nodule with polygon >= 3 pts)
    session_idx = 0

    for child in root:
        if strip_ns(child.tag) != "readingSession":
            continue
        session_idx += 1
        for nod in child:
            if strip_ns(nod.tag) != "unblindedReadNodule":
                continue
            nodule_id = ""
            malignancy = None
            rois_by_z = defaultdict(list)

            for sub in nod:
                st = strip_ns(sub.tag)
                if st == "noduleID" and sub.text:
                    nodule_id = sub.text.strip()
                elif st == "characteristics":
                    for ch in sub:
                        if strip_ns(ch.tag) == "malignancy" and ch.text:
                            try:
                                malignancy = float(ch.text.strip())
                            except ValueError:
                                pass
                elif st == "roi":
                    z_val = None
                    sop_uid = None
                    inclusion = True
                    pts = []
                    for rsub in sub:
                        rt = strip_ns(rsub.tag)
                        if rt == "imageZposition" and rsub.text:
                            z_val = float(rsub.text.strip())
                        elif rt == "imageSOP_UID" and rsub.text:
                            sop_uid = rsub.text.strip()
                        elif rt == "inclusion" and rsub.text:
                            inclusion = rsub.text.strip().upper() == "TRUE"
                        elif rt == "edgeMap":
                            x_c = y_c = None
                            for csub in rsub:
                                ct = strip_ns(csub.tag)
                                if ct == "xCoord" and csub.text:
                                    x_c = int(float(csub.text.strip()))
                                elif ct == "yCoord" and csub.text:
                                    y_c = int(float(csub.text.strip()))
                            if x_c is not None and y_c is not None:
                                pts.append((x_c, y_c))
                    if z_val is not None:
                        all_nodule_z.add(round(z_val, 3))
                        if len(pts) >= 3:
                            rois_by_z[round(z_val, 3)].append({
                                "z": round(z_val, 3),
                                "sop_uid": sop_uid or "",
                                "inclusion": inclusion,
                                "points": pts,
                            })

            if rois_by_z:
                all_x, all_y, all_z = [], [], []
                for z_k, rlist in rois_by_z.items():
                    for r_item in rlist:
                        if r_item["inclusion"]:
                            for px, py in r_item["points"]:
                                all_x.append(px)
                                all_y.append(py)
                                all_z.append(z_k)
                if all_x:
                    reader_nodules.append({
                        "session": session_idx,
                        "nodule_id": nodule_id,
                        "malignancy": malignancy,
                        "cx": float(np.mean(all_x)),
                        "cy": float(np.mean(all_y)),
                        "cz": float(np.mean(all_z)),
                        "z_min": float(min(all_z)),
                        "z_max": float(max(all_z)),
                        "rois_by_z": dict(rois_by_z),
                    })

    return {
        "xml_path": str(xml_path.relative_to(ROOT)).replace("\\", "/"),
        "series_uid": series_uid,
        "study_uid": study_uid or "",
        "num_sessions": session_idx,
        "all_nodule_z": sorted(all_nodule_z),
        "reader_nodules": reader_nodules,
    }


def cluster_nodules(reader_nodules):
    """Gom nhóm các khoanh của tối đa 4 bác sĩ thuộc cùng 1 nốt vật lý (khoảng cách tâm 3D)."""
    clusters = []
    for rn in reader_nodules:
        best_c = None
        best_dist = 1e9
        for cl in clusters:
            # Không gom 2 nốt trong cùng 1 phiên đọc của cùng 1 bác sĩ
            if any(x["session"] == rn["session"] for x in cl):
                continue
            cx = np.mean([x["cx"] for x in cl])
            cy = np.mean([x["cy"] for x in cl])
            cz = np.mean([x["cz"] for x in cl])
            d_xy = math.hypot(rn["cx"] - cx, rn["cy"] - cy)
            d_z = abs(rn["cz"] - cz)
            if d_xy <= 25.0 and d_z <= 15.0:
                d = d_xy + d_z
                if d < best_dist:
                    best_dist = d
                    best_c = cl
        if best_c is not None:
            best_c.append(rn)
        else:
            clusters.append([rn])
    return clusters


def compute_consensus_best_slice(cluster):
    """Tìm lát z có diện tích nốt đồng thuận >= 50% lớn nhất trong 1 cụm nốt."""
    n_rad = len(cluster)
    threshold = math.ceil(n_rad * 0.5)
    z_values = sorted({z for rn in cluster for z in rn["rois_by_z"].keys()})

    best = None
    for z in z_values:
        vote = np.zeros((512, 512), dtype=np.uint8)
        sop_uids = []
        contours_on_z = []
        for rn in cluster:
            rlist = rn["rois_by_z"].get(z)
            if not rlist:
                continue
            mask = np.zeros((512, 512), dtype=np.uint8)
            for r_item in rlist:
                if r_item["sop_uid"]:
                    sop_uids.append(r_item["sop_uid"])
                pts = np.array(r_item["points"], dtype=np.int32).reshape((-1, 1, 2))
                if r_item["inclusion"]:
                    cv2.fillPoly(mask, [pts], 1)
                    contours_on_z.append(r_item["points"])
            for r_item in rlist:
                if not r_item["inclusion"]:
                    pts = np.array(r_item["points"], dtype=np.int32).reshape((-1, 1, 2))
                    cv2.fillPoly(mask, [pts], 0)
            vote += mask

        consensus = (vote >= threshold).astype(np.uint8)
        area_px = int(consensus.sum())
        if area_px <= 0:
            continue
        ys, xs = np.where(consensus > 0)
        x0, x1 = int(xs.min()), int(xs.max())
        y0, y1 = int(ys.min()), int(ys.max())
        w, h = x1 - x0 + 1, y1 - y0 + 1
        eq_diam_px = 2.0 * math.sqrt(area_px / math.pi)
        max_dim_px = float(max(w, h))

        if best is None or area_px > best["area_px"]:
            best = {
                "z": z,
                "sop_uid": sop_uids[0] if sop_uids else "",
                "area_px": area_px,
                "bbox": [x0, y0, w, h],
                "eq_diam_px": round(eq_diam_px, 2),
                "max_dim_px": round(max_dim_px, 2),
                "contours": contours_on_z,
            }

    if best is None:
        return None
    mal_scores = [rn["malignancy"] for rn in cluster if rn["malignancy"] is not None]
    best["num_radiologists"] = n_rad
    best["malignancy_mean"] = round(float(np.mean(mal_scores)), 2) if mal_scores else None
    best["malignancy_scores"] = mal_scores
    return best


def find_candidates():
    diag_patients = load_diagnosis_xls()
    print(f"[*] Bệnh nhân có chẩn đoán cấp nốt thuần (1=lành, 2=ác tính nguyên phát): {len(diag_patients)}")
    n_b = sum(1 for v in diag_patients.values() if v["diag_code"] == 1)
    n_m = sum(1 for v in diag_patients.values() if v["diag_code"] == 2)
    print(f"    -> Lành tính (mã 1): {n_b} | Ác tính nguyên phát (mã 2): {n_m}")

    ct_series = fetch_ct_series_metadata()
    series_by_uid = {}
    target_uids = set()
    for s in ct_series:
        pid = s.get("PatientID", "")
        if pid in diag_patients:
            uid = s["SeriesInstanceUID"]
            series_by_uid[uid] = s
            target_uids.add(uid)
    print(f"[*] Số CT series trên TCIA ứng với nhóm bệnh nhân trên: {len(target_uids)}")

    # Đọc nhanh XML khớp target_uids
    candidates = {1: [], 2: []}
    for xml_path in sorted(XML_DIR.rglob("*.xml")):
        # Lọc nhanh bằng chuỗi trước khi parse đầy đủ
        head = xml_path.read_text(encoding="utf-8", errors="ignore")[:2000]
        if "LidcReadMessage" not in head:
            continue
        matched_uid = None
        for uid in target_uids:
            if uid in head:
                matched_uid = uid
                break
        if not matched_uid:
            continue

        parsed = parse_xml_series(xml_path)
        if not parsed or not parsed["reader_nodules"]:
            continue

        s_meta = series_by_uid[matched_uid]
        pid = s_meta["PatientID"]
        p_diag = diag_patients[pid]
        clusters = cluster_nodules(parsed["reader_nodules"])

        large_clusters = []
        for cl in clusters:
            best_sl = compute_consensus_best_slice(cl)
            if best_sl is None:
                continue
            # Ưu tiên nốt >= 3/4 bác sĩ khoanh và đường kính tương đương >= 18 px (~>=12 mm, chắc chắn >=10 mm)
            if best_sl["num_radiologists"] >= 3 and best_sl["eq_diam_px"] >= 18.0:
                large_clusters.append(best_sl)

        if not large_clusters:
            continue

        # Chọn nốt lớn nhất trong series
        large_clusters.sort(key=lambda x: (x["num_radiologists"], x["area_px"]), reverse=True)
        top_nod = large_clusters[0]
        diag_code = p_diag["diag_code"]

        # Đánh điểm ưu tiên: 4/4 bác sĩ, chỉ 1 nốt lớn (không mơ hồ khi khớp .xls), kích thước hợp lý 20-70 px,
        # dung lượng series vừa phải (< 200 MB), điểm ác tính bác sĩ phù hợp nhãn bệnh học
        mal_m = top_nod["malignancy_mean"] or 3.0
        mal_align = (5.0 - mal_m) if diag_code == 1 else mal_m
        unambiguous_bonus = 10.0 if len(large_clusters) == 1 else 0.0
        biopsy_bonus = 5.0 if any(m in (2, 3) for m in p_diag["diag_methods"]) else 0.0
        size_ok = 5.0 if 20.0 <= top_nod["eq_diam_px"] <= 65.0 else 0.0
        rad_bonus = 8.0 if top_nod["num_radiologists"] == 4 else 0.0
        file_mb = float(s_meta.get("FileSize", 0)) / (1024 * 1024)
        compact_bonus = 3.0 if 40.0 <= file_mb <= 180.0 else 0.0

        score = unambiguous_bonus + biopsy_bonus + size_ok + rad_bonus + mal_align + compact_bonus
        candidates[diag_code].append({
            "score": round(score, 2),
            "patient_id": pid,
            "diag_code": diag_code,
            "diag_label": p_diag["diag_label"],
            "diag_methods": p_diag["diag_methods"],
            "study_uid": s_meta["StudyInstanceUID"],
            "series_uid": matched_uid,
            "image_count": int(s_meta.get("ImageCount", 0)),
            "file_size_bytes": int(s_meta.get("FileSize", 0)),
            "file_size_mb": round(file_mb, 2),
            "xml_path": parsed["xml_path"],
            "num_large_nodules": len(large_clusters),
            "all_nodule_z": parsed["all_nodule_z"],
            "nodule": top_nod,
        })

    for code in (1, 2):
        candidates[code].sort(key=lambda x: x["score"], reverse=True)
    return candidates


def select_4_patients(candidates):
    """Chọn 2 ác tính (mã 2) và 2 lành tính (mã 1) ở 4 bệnh nhân khác nhau."""
    selected = []
    used_pids = set()
    for code, prefix in ((2, "AT"), (1, "LT")):
        picked = 0
        for c in candidates[code]:
            if c["patient_id"] in used_pids:
                continue
            used_pids.add(c["patient_id"])
            c["loai"] = prefix
            selected.append(c)
            picked += 1
            if picked == 2:
                break
        if picked < 2:
            raise RuntimeError(f"Không đủ 2 bệnh nhân cho mã chẩn đoán {code} (chỉ tìm được {picked})")
    return selected


def write_tcia_subset(selected):
    """Giữ phần header của TCIA_LIDC-IDRI_20200921.tcia, chỉ giữ 4 SeriesInstanceUID đã chọn."""
    lines = TCIA_FULL_PATH.read_text(encoding="utf-8", errors="ignore").splitlines()
    header = []
    for line in lines:
        header.append(line)
        if line.strip().startswith("ListOfSeriesToDownload="):
            break
    uids = [item["series_uid"] for item in selected]
    TCIA_SUB_PATH.write_text("\n".join(header + uids) + "\n", encoding="utf-8")
    print(f"[+] Đã tạo tệp dự phòng NBIA: {TCIA_SUB_PATH.relative_to(ROOT)} ({len(uids)} series)")


def download_selected_series(selected):
    """Tự tải đúng 4 series DICOM từ NBIA REST API vào lidc/dicom/<ma_bn>/."""
    total_bytes = sum(s["file_size_bytes"] for s in selected)
    total_mb = total_bytes / (1024 * 1024)
    total_gb = total_bytes / (1024 ** 3)
    print(f"\n[*] Tổng dung lượng ước tính (4 series): {total_mb:.1f} MB ({total_gb:.3f} GB)")
    if total_gb > 2.0:
        raise RuntimeError(f"Tổng dung lượng {total_gb:.2f} GB > 2 GB — dừng lại để hỏi sinh viên trước khi tải!")

    for item in selected:
        pid = item["patient_id"]
        uid = item["series_uid"]
        out_dir = DICOM_DIR / pid
        out_dir.mkdir(parents=True, exist_ok=True)
        existing_dcms = list(out_dir.glob("*.dcm"))
        if len(existing_dcms) >= max(10, int(item["image_count"] * 0.9)):
            print(f"  [SKIP] {pid}: đã có sẵn {len(existing_dcms)} tệp .dcm tại {out_dir.relative_to(ROOT)}")
            continue

        print(f"  [DOWNLOAD] {pid} ({item['loai']}, {item['file_size_mb']} MB, {item['image_count']} lát)...", flush=True)
        resp = requests.get(
            f"{NBIA_BASE}/getImage",
            params={"SeriesInstanceUID": uid},
            stream=True,
            timeout=180,
        )
        resp.raise_for_status()
        buf = io.BytesIO()
        downloaded = 0
        for chunk in resp.iter_content(chunk_size=1 << 20):
            if chunk:
                buf.write(chunk)
                downloaded += len(chunk)
        print(f"    -> Đã tải ZIP {downloaded / (1024 * 1024):.1f} MB, đang giải nén...", flush=True)
        buf.seek(0)
        with zipfile.ZipFile(buf) as zf:
            dcm_count = 0
            for member in zf.infolist():
                if member.is_dir():
                    continue
                name = Path(member.filename).name
                if name.lower().endswith(".dcm"):
                    target = out_dir / name
                    with zf.open(member) as src, target.open("wb") as dst:
                        shutil.copyfileobj(src, dst)
                    dcm_count += 1
        print(f"    -> Đã giải nén {dcm_count} tệp DICOM vào {out_dir.relative_to(ROOT)}", flush=True)


def lung_air_ratio(dcm_path: Path) -> tuple[float, int]:
    """Đánh giá nhanh xem lát CT có thấy rõ 2 phổi (2 vùng khí tách biệt trái/phải trong lồng ngực)."""
    ds = pydicom.dcmread(str(dcm_path))
    arr = ds.pixel_array.astype(np.float32)
    slope = float(getattr(ds, "RescaleSlope", 1.0))
    intercept = float(getattr(ds, "RescaleIntercept", 0.0))
    hu = arr * slope + intercept

    # Mặt nạ cơ thể (HU > -400) -> fill holes để tìm vùng bên trong cơ thể
    body = (hu > -400).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    body = cv2.morphologyEx(body, cv2.MORPH_CLOSE, kernel)
    num_l, labels, stats, _ = cv2.connectedComponentsWithStats(body, connectivity=8)
    if num_l <= 1:
        return 0.0, 0
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    body_mask = (labels == largest).astype(np.uint8)
    # Fill interior holes of body
    inv = (1 - body_mask).astype(np.uint8)
    ff = inv.copy()
    h, w = ff.shape
    mask_ff = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, mask_ff, (0, 0), 0)
    cv2.floodFill(ff, mask_ff, (w - 1, 0), 0)
    cv2.floodFill(ff, mask_ff, (0, h - 1), 0)
    cv2.floodFill(ff, mask_ff, (w - 1, h - 1), 0)
    lung_cand = ((ff > 0) & (hu < -350)).astype(np.uint8)
    lung_cand = cv2.morphologyEx(lung_cand, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    nl, ll, st, cent = cv2.connectedComponentsWithStats(lung_cand, connectivity=8)
    big_lungs = [i for i in range(1, nl) if st[i, cv2.CC_STAT_AREA] >= 4000]
    ratio = float(lung_cand.sum()) / float(h * w)
    # Kiểm tra có ít nhất 2 khối phổi nằm 2 bên tâm ảnh (trái & phải)
    has_left = any(cent[i][0] < w * 0.48 for i in big_lungs)
    has_right = any(cent[i][0] > w * 0.52 for i in big_lungs)
    two_lungs = 2 if (len(big_lungs) >= 2 and has_left and has_right) else len(big_lungs)
    return ratio, two_lungs


def enrich_from_dicoms_and_pick_normals(selected):
    """Đọc DICOM thực tế để lấy InstanceNumber, đường kính mm chính xác và chọn 2 lát không có nốt (>= 30 mm)."""
    slices_meta = []
    normal_candidates_all = []

    for item in selected:
        pid = item["patient_id"]
        dcm_dir = DICOM_DIR / pid
        dcm_files = sorted(dcm_dir.glob("*.dcm"))
        sop_to_info = {}
        z_list = []

        for df in dcm_files:
            ds = pydicom.dcmread(str(df), stop_before_pixels=True)
            sop = str(getattr(ds, "SOPInstanceUID", ""))
            inst = int(getattr(ds, "InstanceNumber", 0))
            ipp = getattr(ds, "ImagePositionPatient", None)
            z_pos = round(float(ipp[2]), 3) if ipp is not None else round(float(getattr(ds, "SliceLocation", 0.0)), 3)
            ps = getattr(ds, "PixelSpacing", [1.0, 1.0])
            px_spacing = [float(ps[0]), float(ps[1])]
            thickness = float(getattr(ds, "SliceThickness", 0.0))
            info = {
                "dcm_file": str(df.relative_to(ROOT)).replace("\\", "/"),
                "sop_uid": sop,
                "instance_number": inst,
                "z": z_pos,
                "pixel_spacing": px_spacing,
                "slice_thickness": thickness,
            }
            sop_to_info[sop] = info
            z_list.append(info)

        z_list.sort(key=lambda x: x["z"])
        nod = item["nodule"]
        match = sop_to_info.get(nod["sop_uid"])
        if match is None:
            # Fallback theo z gần nhất
            match = min(z_list, key=lambda x: abs(x["z"] - nod["z"]))

        px_mm = float(np.mean(match["pixel_spacing"]))
        diam_mm = round(nod["eq_diam_px"] * px_mm, 2)
        max_dim_mm = round(nod["max_dim_px"] * px_mm, 2)

        slices_meta.append({
            "loai": item["loai"],
            "patient_id": pid,
            "study_uid": item["study_uid"],
            "series_uid": item["series_uid"],
            "xml_path": item["xml_path"],
            "dcm_file": match["dcm_file"],
            "sop_uid": match["sop_uid"],
            "instance_number": match["instance_number"],
            "z": match["z"],
            "pixel_spacing_mm": match["pixel_spacing"],
            "slice_thickness_mm": match["slice_thickness"],
            "diag_code": item["diag_code"],
            "diag_label": item["diag_label"],
            "num_radiologists": nod["num_radiologists"],
            "diameter_mm": diam_mm,
            "max_dim_mm": max_dim_mm,
            "bbox": nod["bbox"],
            "area_px": nod["area_px"],
            "malignancy_mean": nod["malignancy_mean"],
            "contours": nod["contours"],
        })

        # Tìm các lát cách MỌI nốt đã khoanh trong XML >= 30 mm theo trục z
        all_nz = item["all_nodule_z"]
        far_slices = [s for s in z_list if all(abs(s["z"] - nz) >= 30.0 for nz in all_nz)]
        good_normals = []
        # Lấy mẫu cách đều để kiểm tra diện tích 2 phổi nhanh
        step = max(1, len(far_slices) // 30)
        for s in far_slices[::step]:
            ratio, n_lungs = lung_air_ratio(ROOT / s["dcm_file"])
            if n_lungs >= 2 and 0.12 <= ratio <= 0.45:
                good_normals.append({
                    **s,
                    "lung_ratio": round(ratio, 4),
                    "min_dist_to_nodule_mm": round(min(abs(s["z"] - nz) for nz in all_nz), 2),
                })
        if len(good_normals) >= 2:
            normal_candidates_all.append((item, good_normals))

    if not normal_candidates_all:
        raise RuntimeError("Không tìm thấy bệnh nhân nào trong 4 bệnh nhân có >= 2 lát sạch cách nốt >= 30 mm thấy rõ 2 phổi!")

    # Chọn bệnh nhân có nhiều lát sạch thấy rõ 2 phổi nhất, lấy 2 lát cách nhau >= 15 mm
    normal_candidates_all.sort(key=lambda x: len(x[1]), reverse=True)
    chosen_item, pool = normal_candidates_all[0]
    pool.sort(key=lambda x: x["lung_ratio"], reverse=True)
    bt1 = pool[0]
    bt2 = None
    for cand in pool[1:]:
        if abs(cand["z"] - bt1["z"]) >= 15.0:
            bt2 = cand
            break
    if bt2 is None:
        bt2 = pool[1]

    for bt in sorted([bt1, bt2], key=lambda x: x["instance_number"]):
        slices_meta.append({
            "loai": "BT",
            "patient_id": chosen_item["patient_id"],
            "study_uid": chosen_item["study_uid"],
            "series_uid": chosen_item["series_uid"],
            "xml_path": chosen_item["xml_path"],
            "dcm_file": bt["dcm_file"],
            "sop_uid": bt["sop_uid"],
            "instance_number": bt["instance_number"],
            "z": bt["z"],
            "pixel_spacing_mm": bt["pixel_spacing"],
            "slice_thickness_mm": bt["slice_thickness"],
            "diag_code": 0,
            "diag_label": "Normal",
            "num_radiologists": 0,
            "diameter_mm": 0.0,
            "max_dim_mm": 0.0,
            "bbox": None,
            "area_px": 0,
            "malignancy_mean": None,
            "min_dist_to_nodule_mm": bt["min_dist_to_nodule_mm"],
            "lung_ratio": bt["lung_ratio"],
            "contours": [],
        })

    return slices_meta


def print_table(slices_meta):
    print("\n" + "=" * 120)
    print(" BẢNG 6 LÁT CẮT LIDC-IDRI ĐÃ CHỌN (PHẦN 3)")
    print("=" * 120)
    header = (
        f"{'Loại':4s} | {'Bệnh nhân':14s} | {'Inst':4s} | {'z (mm)':8s} | {'Nhãn':9s} | "
        f"{'ĐK (mm)':7s} | {'BS':3s} | {'Mal TB':6s} | {'BBox [x,y,w,h]':20s} | {'SeriesInstanceUID'}"
    )
    print(header)
    print("-" * len(header))
    for s in slices_meta:
        mal = f"{s['malignancy_mean']:.2f}" if s["malignancy_mean"] is not None else "-"
        dk = f"{s['diameter_mm']:.1f}" if s["diameter_mm"] > 0 else f"≥{s.get('min_dist_to_nodule_mm', 30):.0f}mm*"
        bs = f"{s['num_radiologists']}/4" if s["num_radiologists"] > 0 else "-"
        bb = str(s["bbox"]) if s["bbox"] else "-"
        print(
            f"{s['loai']:4s} | {s['patient_id']:14s} | {s['instance_number']:4d} | {s['z']:8.2f} | "
            f"{s['diag_label']:9s} | {dk:7s} | {bs:3s} | {mal:6s} | {bb:20s} | {s['series_uid']}"
        )
    print("=" * 120)
    print("(*Với lát BT: cột ĐK hiển thị khoảng cách tối thiểu theo trục z tới mọi nốt đã khoanh)")


def main():
    parser = argparse.ArgumentParser(description="Chọn 6 lát LIDC-IDRI và tải DICOM từ TCIA.")
    parser.add_argument("--select-only", action="store_true", help="Chỉ chọn 4 series, tạo .tcia và báo dung lượng, chưa tải DICOM.")
    args = parser.parse_args()

    candidates = find_candidates()
    print(f"[*] Ứng viên đạt chuẩn (>=3/4 BS, đường kính >=18 px): Lành tính={len(candidates[1])}, Ác tính={len(candidates[2])}")
    for code, title in ((2, "Top 5 Ác tính (mã 2)"), (1, "Top 5 Lành tính (mã 1)")):
        print(f"  {title}:")
        for c in candidates[code][:5]:
            n = c["nodule"]
            print(
                f"    {c['patient_id']} | score={c['score']} | rad={n['num_radiologists']}/4 | "
                f"diam_px={n['eq_diam_px']} | mal={n['malignancy_mean']} | n_large={c['num_large_nodules']} | "
                f"size={c['file_size_mb']} MB | slices={c['image_count']}"
            )

    selected = select_4_patients(candidates)
    write_tcia_subset(selected)

    total_mb = sum(s["file_size_bytes"] for s in selected) / (1024 * 1024)
    print(f"\n[*] 4 bệnh nhân được chọn: {[s['patient_id'] + '(' + s['loai'] + ')' for s in selected]}")
    print(f"[*] Tổng dung lượng 4 series DICOM: {total_mb:.1f} MB ({total_mb / 1024:.3f} GB)")

    if args.select_only:
        return

    download_selected_series(selected)
    slices_meta = enrich_from_dicoms_and_pick_normals(selected)
    print_table(slices_meta)

    SELECTED_JSON_PATH.write_text(json.dumps(slices_meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[+] Đã lưu metadata 6 lát cắt tại: {SELECTED_JSON_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
