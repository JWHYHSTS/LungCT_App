"""Phân tích vị trí vùng nghi ngờ (phổi phải / phổi trái / ngoài phổi) và đối chiếu đường viền bác sĩ LIDC-IDRI.

Thực hiện phân tích vùng nghi ngờ và đối chiếu bác sĩ cho 12 ảnh (6 ảnh IQ-OTH/NCCD + 6 ảnh LIDC-IDRI):
1. Tái lập thuật toán Otsu + flood fill tách mask 2 lá phổi tương đồng `taoMaskPhoi` trong `LungCtPipelineModule.kt`.
2. Gán mỗi vùng nghi ngờ của ứng dụng theo quy ước giải phẫu CT:
   - Nửa trái ảnh = Phổi phải (Right lung) của bệnh nhân.
   - Nửa phải ảnh = Phổi trái (Left lung) của bệnh nhân.
3. Đối chiếu khung vùng nghi ngờ của ứng dụng với mask đồng thuận 4 bác sĩ trên 4 lát cắt LIDC có nốt
   (tính IoU, kiểm tra tâm khung có nằm trong mask nốt hay không).
4. Xuất ảnh đối chiếu `<ma>_doichieu.png` vào `tests/kiem_thu_tong_quat_hoa/screenshots/` và bản tóm tắt JSON.
"""

from __future__ import annotations

import csv
import json
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import cv2
import numpy as np

BASE_DIR = Path(__file__).resolve().parent
CSV_PATH = BASE_DIR / "ket_qua_kiem_thu.csv"
IQ_DIR = BASE_DIR / "iq_test"
LIDC_PNG_DIR = BASE_DIR / "lidc" / "png"
LIDC_MASK_DIR = BASE_DIR / "lidc" / "meta" / "masks"
LIDC_META_JSON = BASE_DIR / "lidc" / "meta" / "chon_6_lat.json"
SCREENSHOTS_DIR = BASE_DIR / "screenshots"
OUTPUT_JSON_PATH = BASE_DIR / "phan_tich_vung.json"


@dataclass
class RegionAnalysis:
    """Kết quả phân tích cho một vùng nghi ngờ do ứng dụng khoanh."""

    region_id: int
    bbox: list[int]
    centroid: list[float]
    lung_side: str
    right_overlap_ratio: float
    left_overlap_ratio: float
    iou_with_doctor: float | None
    centroid_in_doctor_nodule: bool | None
    nodule_match_status: str


@dataclass
class SliceAnalysis:
    """Kết quả tổng hợp phân tích cho một lát cắt trong bộ 12 ảnh kiểm thử."""

    ma: str
    nguon: str
    tep_anh: str
    nhan_bac_si: str
    du_doan: str
    so_vung: int
    lung_split_mode: str
    right_lung_area_px: int
    left_lung_area_px: int
    doctor_nodule_area_px: int
    doctor_nodule_lung_side: str | None
    regions: list[RegionAnalysis]
    summary_lung_sides: str
    summary_doctor_comparison: str
    overlay_image: str


def _fill_holes_flood_fill(binary_mask: np.ndarray) -> np.ndarray:
    """Lấp đầy các lỗ bên trong mask nhị phân bằng flood fill từ 4 biên ảnh."""
    h, w = binary_mask.shape
    flood = (binary_mask.astype(np.uint8) * 255).copy()
    ff_mask = np.zeros((h + 2, w + 2), dtype=np.uint8)
    for x in range(w):
        if flood[0, x] == 0:
            cv2.floodFill(flood, ff_mask, (x, 0), 128)
        if flood[h - 1, x] == 0:
            cv2.floodFill(flood, ff_mask, (x, h - 1), 128)
    for y in range(h):
        if flood[y, 0] == 0:
            cv2.floodFill(flood, ff_mask, (0, y), 128)
        if flood[y, w - 1] == 0:
            cv2.floodFill(flood, ff_mask, (w - 1, y), 128)
    return flood != 128


def _ellipse_kernel(k_input: int) -> np.ndarray:
    """Tạo kernel hình elip kích thước lẻ tương ứng `getEllipseOffsets` trên Android."""
    k = max(3, k_input if k_input % 2 == 1 else k_input + 1)
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))


def segment_left_right_lungs(
    bgr_img: np.ndarray,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, str, int]:
    """Tách mask phổi phải (trái ảnh) và phổi trái (phải ảnh) bằng Otsu + flood fill.

    Trả về:
        right_lung: Mask bool của phổi phải bệnh nhân (nửa trái ảnh CT).
        left_lung: Mask bool của phổi trái bệnh nhân (nửa phải ảnh CT).
        lung_union: Mask hợp nhất toàn bộ nhu mô phổi (khớp `taoMaskPhoi` trên Android).
        split_mode: "two_components" nếu tách sẵn 2 thành phần liên thông,
            hoặc "midline_split" nếu 2 phổi dính nhau tại trung thất trước và tách theo đường giữa thân.
        midline_x: Tọa độ x đường giữa phân tách (để trực quan hóa).
    """
    h, w = bgr_img.shape[:2]
    # Quy đổi xám theo đúng công thức BT.601 trong LungCtPipelineModule.kt
    b = bgr_img[:, :, 0].astype(np.float32)
    g = bgr_img[:, :, 1].astype(np.float32)
    r = bgr_img[:, :, 2].astype(np.float32)
    gray = np.clip((0.299 * r + 0.587 * g + 0.114 * b).astype(np.uint8), 0, 255)

    # Làm mượt nhị thức 5x5 tương đồng [1,4,6,4,1]/16 hai chiều
    kernel_1d = np.array([1, 4, 6, 4, 1], dtype=np.float32) / 16.0
    blur = cv2.sepFilter2D(gray, cv2.CV_8U, kernel_1d, kernel_1d, borderType=cv2.BORDER_REPLICATE)

    otsu_val, _ = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    sang = blur >= int(otsu_val)

    elip3 = _ellipse_kernel(3)
    sang_open = cv2.morphologyEx(sang.astype(np.uint8), cv2.MORPH_OPEN, elip3) > 0

    num_s, labels_s, stats_s, _ = cv2.connectedComponentsWithStats(sang_open.astype(np.uint8), connectivity=8)
    if num_s < 2:
        empty = np.zeros((h, w), dtype=bool)
        return empty, empty, empty, "failed_no_body", w // 2

    body_id = 1 + int(np.argmax(stats_s[1:, cv2.CC_STAT_AREA]))
    than = labels_s == body_id
    than_day = _fill_holes_flood_fill(than)

    ys_body, xs_body = np.where(than_day)
    body_mid_x = int(round(float(np.mean(xs_body)))) if len(xs_body) > 0 else w // 2

    toi = than_day & (~sang)
    elip5 = _ellipse_kernel(5)
    toi_open = cv2.morphologyEx(toi.astype(np.uint8), cv2.MORPH_OPEN, elip5) > 0

    num_t, labels_t, stats_t, centroids_t = cv2.connectedComponentsWithStats(
        toi_open.astype(np.uint8), connectivity=8
    )
    min_lung_area = int(0.005 * w * h)
    candidates = [
        (comp_id, int(stats_t[comp_id, cv2.CC_STAT_AREA]), float(centroids_t[comp_id][0]))
        for comp_id in range(1, num_t)
        if stats_t[comp_id, cv2.CC_STAT_AREA] >= min_lung_area
    ]
    candidates.sort(key=lambda item: item[1], reverse=True)
    top_comps = candidates[:2]

    if not top_comps:
        empty = np.zeros((h, w), dtype=bool)
        return empty, empty, empty, "failed_no_lung", body_mid_x

    k_val = int(round(min(w, h) * 0.03))
    elip_k = _ellipse_kernel(k_val)

    phoi_raw = np.zeros((h, w), dtype=bool)
    for comp_id, _, _ in top_comps:
        phoi_raw |= labels_t == comp_id

    phoi_close = cv2.morphologyEx(phoi_raw.astype(np.uint8), cv2.MORPH_CLOSE, elip_k) > 0
    phoi_day = _fill_holes_flood_fill(phoi_close)
    lung_union = cv2.dilate(phoi_day.astype(np.uint8), elip_k) > 0

    if len(top_comps) == 2:
        # Sắp theo tọa độ X tâm khối: nhỏ hơn (trái ảnh) = phổi phải; lớn hơn (phải ảnh) = phổi trái
        top_comps_lr = sorted(top_comps, key=lambda item: item[2])
        right_id, _, right_cx = top_comps_lr[0]
        left_id, _, left_cx = top_comps_lr[1]

        def _refine_single(comp_id: int) -> np.ndarray:
            m = (labels_t == comp_id).astype(np.uint8)
            m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, elip_k)
            m = _fill_holes_flood_fill(m > 0).astype(np.uint8)
            return cv2.dilate(m, elip_k) > 0

        r_mask = _refine_single(right_id) & lung_union
        l_mask = _refine_single(left_id) & lung_union
        mid_x = int(round((right_cx + left_cx) / 2.0))

        # Giải quyết vùng giao nhỏ nếu phép dilate chạm nhau ở trung thất
        overlap = r_mask & l_mask
        if np.any(overlap):
            xs_grid = np.broadcast_to(np.arange(w)[None, :], (h, w))
            r_mask = (r_mask & (~overlap)) | (overlap & (xs_grid < mid_x))
            l_mask = (l_mask & (~overlap)) | (overlap & (xs_grid >= mid_x))

        # Các pixel thuộc lung_union chưa gán (nếu có do closing hợp nhất) gán theo mid_x
        unassigned = lung_union & (~r_mask) & (~l_mask)
        if np.any(unassigned):
            xs_grid = np.broadcast_to(np.arange(w)[None, :], (h, w))
            r_mask |= unassigned & (xs_grid < mid_x)
            l_mask |= unassigned & (xs_grid >= mid_x)

        return r_mask, l_mask, lung_union, "two_components", mid_x

    # Trường hợp 2 phổi nối liền nhau ở trung thất trước -> tách theo đường giữa thân người
    xs_grid = np.broadcast_to(np.arange(w)[None, :], (h, w))
    r_mask = lung_union & (xs_grid < body_mid_x)
    l_mask = lung_union & (xs_grid >= body_mid_x)
    return r_mask, l_mask, lung_union, "midline_split", body_mid_x


def _classify_point_and_box(
    bbox: list[int],
    right_lung: np.ndarray,
    left_lung: np.ndarray,
) -> tuple[str, float, float, tuple[float, float]]:
    """Xác định vùng nghi ngờ nằm ở phổi phải, phổi trái hay ngoài phổi."""
    h, w = right_lung.shape
    x, y, bw, bh = bbox
    cx = x + bw / 2.0
    cy = y + bh / 2.0
    cxi = int(np.clip(round(cx), 0, w - 1))
    cyi = int(np.clip(round(cy), 0, h - 1))

    x1 = max(0, x)
    y1 = max(0, y)
    x2 = min(w, x + bw)
    y2 = min(h, y + bh)
    box_area = max(1, (x2 - x1) * (y2 - y1))

    r_ratio = float(np.sum(right_lung[y1:y2, x1:x2])) / box_area
    l_ratio = float(np.sum(left_lung[y1:y2, x1:x2])) / box_area

    if right_lung[cyi, cxi]:
        side = "phổi phải"
    elif left_lung[cyi, cxi]:
        side = "phổi trái"
    elif r_ratio > 0.25 or l_ratio > 0.25:
        # Fallback khi tâm khung rơi đúng vào lỗ nhỏ mạch máu/rốn phổi nhưng phần lớn khung nằm trong phổi
        side = "phổi phải" if r_ratio >= l_ratio else "phổi trái"
    else:
        side = "ngoài phổi"

    return side, round(r_ratio, 4), round(l_ratio, 4), (round(cx, 1), round(cy, 1))


def _compute_box_vs_mask(
    bbox: list[int],
    doctor_mask: np.ndarray,
) -> tuple[float, bool, str]:
    """Tính IoU và kiểm tra tâm khung app có nằm trong mask đồng thuận của bác sĩ hay không."""
    h, w = doctor_mask.shape
    x, y, bw, bh = bbox
    x1, y1 = max(0, x), max(0, y)
    x2, y2 = min(w, x + bw), min(h, y + bh)

    box_mask = np.zeros((h, w), dtype=bool)
    box_mask[y1:y2, x1:x2] = True
    doc_bool = doctor_mask > 0

    inter = int(np.sum(box_mask & doc_bool))
    union = int(np.sum(box_mask | doc_bool))
    iou = float(inter) / float(union) if union > 0 else 0.0

    cxi = int(np.clip(round(x + bw / 2.0), 0, w - 1))
    cyi = int(np.clip(round(y + bh / 2.0), 0, h - 1))
    centroid_in = bool(doc_bool[cyi, cxi])

    if centroid_in:
        verdict = "TRÚNG nốt"
    elif iou > 0.0:
        verdict = "LỆCH (chạm mép, tâm ngoài nốt)"
    else:
        verdict = "LỆCH"

    return round(iou, 4), centroid_in, verdict


def _render_comparison_image(
    bgr_img: np.ndarray,
    right_lung: np.ndarray,
    left_lung: np.ndarray,
    split_mode: str,
    midline_x: int,
    doctor_mask: np.ndarray | None,
    regions: list[RegionAnalysis],
    ma: str,
    nhan_bac_si: str,
    du_doan: str,
    summary_side: str,
    summary_doc: str,
    out_path: Path,
) -> None:
    """Vẽ ảnh đối chiếu 512x584 (512x512 lát cắt CT + thanh chú giải 72px bên dưới)."""
    canvas = bgr_img.copy()
    h, w = canvas.shape[:2]

    # Viền phổi phải (trái ảnh, màu vàng-cyan) & phổi trái (phải ảnh, màu xanh dương sáng)
    r_cnts, _ = cv2.findContours(right_lung.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    l_cnts, _ = cv2.findContours(left_lung.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(canvas, r_cnts, -1, (255, 220, 0), 1)
    cv2.drawContours(canvas, l_cnts, -1, (255, 140, 40), 1)

    if split_mode == "midline_split":
        for y_dash in range(10, h - 10, 12):
            cv2.line(canvas, (midline_x, y_dash), (midline_x, min(h - 10, y_dash + 6)), (180, 180, 180), 1)

    # Nhãn quy ước CT góc trên 2 bên
    cv2.putText(canvas, "R (Phoi phai)", (10, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (255, 220, 0), 1, cv2.LINE_AA)
    cv2.putText(
        canvas, "L (Phoi trai)", (w - 122, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (255, 160, 60), 1, cv2.LINE_AA
    )

    # Mask đồng thuận 4 bác sĩ LIDC (xanh lá)
    if doctor_mask is not None and np.any(doctor_mask > 0):
        doc_bool = doctor_mask > 0
        tint = canvas.copy()
        tint[doc_bool] = (0, 220, 0)
        canvas = cv2.addWeighted(canvas, 0.72, tint, 0.28, 0)
        d_cnts, _ = cv2.findContours(doc_bool.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(canvas, d_cnts, -1, (0, 255, 0), 2)
        ys_d, xs_d = np.where(doc_bool)
        tx = max(6, min(w - 95, int(np.min(xs_d))))
        ty = max(40, int(np.min(ys_d)) - 6)
        cv2.putText(canvas, "Not BS (4/4)", (tx, ty), cv2.FONT_HERSHEY_SIMPLEX, 0.46, (0, 255, 0), 1, cv2.LINE_AA)

    # Khung vùng nghi ngờ của ứng dụng (Đỏ cho Malignant, Cam cho Benign)
    box_color = (0, 40, 255) if du_doan == "Malignant" else (0, 165, 255)
    for reg in regions:
        x, y, bw, bh = reg.bbox
        cx, cy = int(round(reg.centroid[0])), int(round(reg.centroid[1]))
        cv2.rectangle(canvas, (x, y), (x + bw, y + bh), box_color, 2)
        cv2.drawMarker(canvas, (cx, cy), (255, 255, 255), cv2.MARKER_CROSS, 8, 1)
        side_short = "P" if reg.lung_side == "phổi phải" else ("T" if reg.lung_side == "phổi trái" else "N")
        label = f"#{reg.region_id}:{side_short}"
        ly = max(36, y - 5)
        cv2.putText(canvas, label, (x, ly), cv2.FONT_HERSHEY_SIMPLEX, 0.5, box_color, 2, cv2.LINE_AA)

    # Thanh chú giải tiếng Việt không dấu (OpenCV Hershey font) ở dưới lát cắt
    footer = np.full((76, w, 3), (24, 28, 34), dtype=np.uint8)
    line1 = f"{ma} | GT: {nhan_bac_si} | App: {du_doan} | Vung: {len(regions)}"
    line2 = _strip_vn(f"Vi tri: {summary_side}")
    if "IQ-OTH/NCCD" in summary_doc:
        line3_raw = "BS: Khong danh gia trung/lech (IQ khong co toa do u)"
    elif "Không khoanh vùng" in summary_doc:
        # Giữ đủ thông tin: LECH - 0 vung, IoU=0.000 (not BS: phoi phai/trai)
        side_txt = "phoi phai" if "phổi phải" in summary_doc else "phoi trai"
        line3_raw = f"BS: LECH - Khong khoanh vung (IoU=0.000; not BS: {side_txt})"
    elif "Dương tính giả" in summary_doc:
        line3_raw = "BS: LECH - Duong tinh gia (khoanh 2 vung ron phoi, lat Normal)"
    else:
        line3_raw = f"BS: {summary_doc}"
    line3 = _strip_vn(line3_raw)
    cv2.putText(footer, line1, (10, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (240, 240, 240), 1, cv2.LINE_AA)
    cv2.putText(footer, line2, (10, 44), cv2.FONT_HERSHEY_SIMPLEX, 0.42, (120, 230, 255), 1, cv2.LINE_AA)
    cv2.putText(footer, line3, (10, 66), cv2.FONT_HERSHEY_SIMPLEX, 0.41, (120, 255, 140), 1, cv2.LINE_AA)

    combined = np.vstack([canvas, footer])
    cv2.imwrite(str(out_path), combined)


def _strip_vn(text: str) -> str:
    """Chuyển chuỗi tiếng Việt có dấu sang ASCII an toàn cho nhãn ảnh OpenCV."""
    text = text.replace("—", "-").replace("–", "-")
    mapping = str.maketrans(
        "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ"
        "ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ",
        "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd"
        "AAAAAAAAAAAAAAAAAEEEEEEEEEEEIIIIIOOOOOOOOOOOOOOOOOUUUUUUUUUUUYYYYYD",
    )
    return text.translate(mapping)


def main() -> None:
    """Chạy phân tích cho toàn bộ 12 ảnh trong `ket_qua_kiem_thu.csv`."""
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
    with CSV_PATH.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))

    results: list[SliceAnalysis] = []

    for row in rows:
        ma = row["ma"].strip()
        nguon = row["nguon"].strip()
        tep_anh = row["tep_anh"].strip()
        nhan_bac_si = row["nhan_bac_si"].strip()
        du_doan = row["du_doan"].strip()
        raw_regions: list[dict[str, Any]] = json.loads(row["vung_nghi_ngo"] or "[]")

        is_lidc = ma.startswith("LIDC-")
        img_path = (LIDC_PNG_DIR / tep_anh) if is_lidc else (IQ_DIR / tep_anh)
        bgr = cv2.imread(str(img_path), cv2.IMREAD_COLOR)
        if bgr is None:
            raise FileNotFoundError(f"Không đọc được ảnh nguồn: {img_path}")

        right_lung, left_lung, _, split_mode, mid_x = segment_left_right_lungs(bgr)

        doctor_mask: np.ndarray | None = None
        doctor_area = 0
        doctor_side: str | None = None
        if is_lidc:
            mask_path = LIDC_MASK_DIR / f"{Path(tep_anh).stem}_mask.npy"
            if mask_path.exists():
                doctor_mask = np.load(mask_path)
                doctor_area = int(np.sum(doctor_mask > 0))
                if doctor_area > 0:
                    ys_d, xs_d = np.where(doctor_mask > 0)
                    d_bbox = [
                        int(np.min(xs_d)),
                        int(np.min(ys_d)),
                        int(np.max(xs_d) - np.min(xs_d) + 1),
                        int(np.max(ys_d) - np.min(ys_d) + 1),
                    ]
                    doctor_side, _, _, _ = _classify_point_and_box(d_bbox, right_lung, left_lung)

        reg_analyses: list[RegionAnalysis] = []
        side_parts: list[str] = []
        doc_parts: list[str] = []

        for reg in raw_regions:
            rid = int(reg["id"])
            bbox = [int(reg["x"]), int(reg["y"]), int(reg["w"]), int(reg["h"])]
            side, r_ov, l_ov, (cx, cy) = _classify_point_and_box(bbox, right_lung, left_lung)
            side_parts.append(f"Vùng {rid}: {side}")

            if not is_lidc:
                iou_val = None
                c_in = None
                match_str = "Không đánh giá (IQ không có tọa độ u)"
            elif doctor_mask is not None and doctor_area > 0:
                iou_val, c_in, match_str = _compute_box_vs_mask(bbox, doctor_mask)
                doc_parts.append(f"Vùng {rid}: {match_str} (IoU={iou_val:.3f})")
            else:
                iou_val = 0.0
                c_in = False
                match_str = "LỆCH (dương tính giả trên lát bình thường)"
                doc_parts.append(f"Vùng {rid}: LỆCH (lát bình thường không nốt)")

            reg_analyses.append(
                RegionAnalysis(
                    region_id=rid,
                    bbox=bbox,
                    centroid=[cx, cy],
                    lung_side=side,
                    right_overlap_ratio=r_ov,
                    left_overlap_ratio=l_ov,
                    iou_with_doctor=iou_val,
                    centroid_in_doctor_nodule=c_in,
                    nodule_match_status=match_str,
                )
            )

        summary_side = "; ".join(side_parts) if side_parts else "Không có vùng nghi ngờ"

        if not is_lidc:
            summary_doc = "Không đánh giá trúng/lệch (IQ-OTH/NCCD chỉ có nhãn lát/ca, không có tọa độ u)"
        elif doctor_area > 0:
            if doc_parts:
                summary_doc = "; ".join(doc_parts)
            else:
                summary_doc = (
                    f"LỆCH — Không khoanh vùng (0 vùng, IoU=0.000; nốt BS ở {doctor_side})"
                )
        else:
            if doc_parts:
                summary_doc = "LỆCH — Dương tính giả (khoanh 2 vùng rốn phổi trên lát bình thường)"
            else:
                summary_doc = "ĐÚNG — Không khoanh vùng trên lát bình thường"

        out_img = SCREENSHOTS_DIR / f"{ma}_doichieu.png"
        _render_comparison_image(
            bgr_img=bgr,
            right_lung=right_lung,
            left_lung=left_lung,
            split_mode=split_mode,
            midline_x=mid_x,
            doctor_mask=doctor_mask,
            regions=reg_analyses,
            ma=ma,
            nhan_bac_si=nhan_bac_si,
            du_doan=du_doan,
            summary_side=summary_side,
            summary_doc=summary_doc,
            out_path=out_img,
        )

        analysis = SliceAnalysis(
            ma=ma,
            nguon=nguon,
            tep_anh=tep_anh,
            nhan_bac_si=nhan_bac_si,
            du_doan=du_doan,
            so_vung=len(reg_analyses),
            lung_split_mode=split_mode,
            right_lung_area_px=int(np.sum(right_lung)),
            left_lung_area_px=int(np.sum(left_lung)),
            doctor_nodule_area_px=doctor_area,
            doctor_nodule_lung_side=doctor_side,
            regions=reg_analyses,
            summary_lung_sides=summary_side,
            summary_doctor_comparison=summary_doc,
            overlay_image=f"screenshots/{ma}_doichieu.png",
        )
        results.append(analysis)

        print(
            f"[{ma:8s}] split={split_mode:14s} | nốt BS={str(doctor_side or '-'):10s} | "
            f"{summary_side} | {summary_doc}"
        )

    OUTPUT_JSON_PATH.write_text(
        json.dumps([asdict(r) for r in results], ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"\nĐã lưu kết quả JSON: {OUTPUT_JSON_PATH}")
    print(f"Đã xuất {len(results)} ảnh đối chiếu trong: {SCREENSHOTS_DIR}")


if __name__ == "__main__":
    main()
