"""
Kiểm thử tổng quát hóa — Chuyển đúng 6 lát cắt LIDC-IDRI đã chọn từ DICOM sang PNG 512x512:
- Cửa sổ phổi chuẩn: WL = -600 HU, WW = 1500 HU ([-1350, +150] HU)
- Tên tệp: LIDC-<loai>-<ma_bn>-z<instance>.png (AT = ác tính, LT = lành tính, BT = không nốt)
- Lưu kèm ảnh đường viền / mặt nạ nốt đồng thuận (>= 50%) của bác sĩ: ..._bacsi.png
- Lưu kèm mặt nạ nhị phân bác sĩ (.npy) trong lidc/meta/masks/ để phục vụ tính IoU ở PHẦN 5.
"""
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
import pydicom
from PIL import Image

if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent.parent.parent
LIDC_DIR = ROOT / "tests" / "kiem_thu_tong_quat_hoa" / "lidc"
META_DIR = LIDC_DIR / "meta"
SELECTED_JSON_PATH = META_DIR / "chon_6_lat.json"
PNG_DIR = LIDC_DIR / "png"
MASK_DIR = META_DIR / "masks"

WL = -600.0
WW = 1500.0


def dicom_to_lung_window_rgb(dcm_path: Path) -> np.ndarray:
    """Đọc DICOM, chuyển sang đơn vị HU và áp cửa sổ phổi (WL -600, WW 1500) -> ảnh RGB 512x512 uint8."""
    ds = pydicom.dcmread(str(dcm_path))
    arr = ds.pixel_array.astype(np.float32)
    slope = float(getattr(ds, "RescaleSlope", 1.0))
    intercept = float(getattr(ds, "RescaleIntercept", 0.0))
    hu = arr * slope + intercept

    low = WL - WW / 2.0
    high = WL + WW / 2.0
    norm = np.clip((hu - low) / (high - low), 0.0, 1.0)
    gray = np.round(norm * 255.0).astype(np.uint8)
    if gray.shape != (512, 512):
        gray = cv2.resize(gray, (512, 512), interpolation=cv2.INTER_LINEAR)
    return cv2.cvtColor(gray, cv2.COLOR_GRAY2RGB)


def build_consensus_mask(contours_list, num_radiologists: int) -> np.ndarray:
    """Tạo mặt nạ nhị phân đồng thuận >= 50% từ các đường viền bác sĩ trên lưới 512x512."""
    if not contours_list or num_radiologists <= 0:
        return np.zeros((512, 512), dtype=np.uint8)
    vote = np.zeros((512, 512), dtype=np.uint8)
    for pts in contours_list:
        m = np.zeros((512, 512), dtype=np.uint8)
        poly = np.array(pts, dtype=np.int32).reshape((-1, 1, 2))
        cv2.fillPoly(m, [poly], 1)
        vote += m
    threshold = math.ceil(num_radiologists * 0.5)
    return (vote >= threshold).astype(np.uint8)


def main():
    if not SELECTED_JSON_PATH.exists():
        raise FileNotFoundError(f"Chưa có {SELECTED_JSON_PATH}. Hãy chạy chon_lat_cat.py trước.")

    slices = json.loads(SELECTED_JSON_PATH.read_text(encoding="utf-8"))
    PNG_DIR.mkdir(parents=True, exist_ok=True)
    MASK_DIR.mkdir(parents=True, exist_ok=True)

    updated = []
    for s in slices:
        loai = s["loai"]
        short_id = s["patient_id"].replace("LIDC-IDRI-", "")
        inst = int(s["instance_number"])
        base_name = f"LIDC-{loai}-{short_id}-z{inst}"

        dcm_path = ROOT / s["dcm_file"]
        rgb = dicom_to_lung_window_rgb(dcm_path)

        png_path = PNG_DIR / f"{base_name}.png"
        Image.fromarray(rgb, mode="RGB").save(str(png_path))

        # Ảnh đối chứng đường viền nốt của bác sĩ
        overlay = rgb.copy()
        mask = build_consensus_mask(s.get("contours", []), int(s.get("num_radiologists", 0)))
        mask_path = MASK_DIR / f"{base_name}_mask.npy"
        np.save(str(mask_path), mask)

        if mask.sum() > 0:
            # Vẽ từng đường viền bác sĩ bằng màu vàng mảnh
            for pts in s.get("contours", []):
                poly = np.array(pts, dtype=np.int32).reshape((-1, 1, 2))
                cv2.polylines(overlay, [poly], isClosed=True, color=(255, 220, 0), thickness=1)
            # Vẽ đường viền đồng thuận >= 50% bằng xanh lá đậm
            cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            cv2.drawContours(overlay, cnts, -1, (0, 255, 80), thickness=2)
            # Vẽ bounding box [x, y, w, h]
            x, y, w, h = s["bbox"]
            cv2.rectangle(overlay, (x, y), (x + w, y + h), (0, 220, 255), thickness=1)
            label_txt = f"{s['patient_id']} | {loai} ({s['diameter_mm']}mm, {s['num_radiologists']}/4 BS)"
        else:
            label_txt = f"{s['patient_id']} | BT (khong not, cach >={s.get('min_dist_to_nodule_mm', 30):.0f}mm)"

        cv2.putText(overlay, label_txt, (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 120), 1, cv2.LINE_AA)
        bacsi_path = PNG_DIR / f"{base_name}_bacsi.png"
        Image.fromarray(overlay, mode="RGB").save(str(bacsi_path))

        s["png_name"] = f"{base_name}.png"
        s["png_path"] = str(png_path.relative_to(ROOT)).replace("\\", "/")
        s["bacsi_png_path"] = str(bacsi_path.relative_to(ROOT)).replace("\\", "/")
        s["mask_npy_path"] = str(mask_path.relative_to(ROOT)).replace("\\", "/")
        updated.append(s)
        print(f"[+] Xuất {png_path.name} + {bacsi_path.name} (mask px={int(mask.sum())})")

    SELECTED_JSON_PATH.write_text(json.dumps(updated, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n[+] Hoàn tất xuất {len(updated)} lát cắt PNG + ảnh đường viền bác sĩ tại {PNG_DIR.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
