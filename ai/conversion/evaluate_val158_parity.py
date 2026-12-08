"""
Kiểm chứng đối chiếu (Parity) toàn bộ 158 ảnh tập validation của run 20261122T082142_409115Z:
So sánh pipeline On-Device (ViT ONNX + Fusion TFLite multi-output FP32, tiền xử lý Nearest)
với kết quả tham chiếu gốc từ Google Colab (`fusion/validation_predictions.csv`).

Tiêu chí đạt:
- Tỷ lệ khớp nhãn >= 98%
- Sai số tuyệt đối điểm số |Δscore| <= 0.01

Cách chạy:
  python ai/conversion/evaluate_val158_parity.py --dataset-dir <path_to_IQ_OTHNCCD>
"""
import argparse
import csv
import hashlib
import json
import os
import sys
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image
import tensorflow as tf

if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")
if sys.stderr.encoding and sys.stderr.encoding.lower() != "utf-8":
    sys.stderr.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent.parent
RUN_ID = "20261122T082142_409115Z"
EXTRACTED_DIR = ROOT / "ai" / "models" / "extracted" / RUN_ID
MANIFEST_PATH = EXTRACTED_DIR / "split_manifest.json"
REF_CSV_PATH = EXTRACTED_DIR / "fusion" / "validation_predictions.csv"
VIT_ONNX_PATH = ROOT / "mobile" / "android" / "app" / "src" / "main" / "assets" / "models" / "vit_cls.onnx"
FUSION_TFLITE_PATH = ROOT / "mobile" / "android" / "app" / "src" / "main" / "assets" / "models" / "fusion_model.tflite"
OUT_JSON_PATH = ROOT / "ai" / "conversion" / "parity_val158.json"

CLASSES = ["Benign", "Malignant", "Normal"]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser(description="Validate On-Device ONNX+TFLite parity on 158 validation images.")
    parser.add_argument("--dataset-dir", required=True, help="Thư mục gốc chứa bộ ảnh IQ-OTH/NCCD (có Benign/Malignant/Normal).")
    parser.add_argument("--threads", type=int, default=max(4, min(8, os.cpu_count() or 4)), help="Số luồng CPU.")
    args = parser.parse_args()

    ds_dir = Path(args.dataset_dir)
    if not ds_dir.exists():
        raise FileNotFoundError(f"Không tìm thấy thư mục dataset: {ds_dir}")

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    val_items = manifest["validation"]
    assert len(val_items) == 158, f"Expected 158 validation images, found {len(val_items)}"

    ref_by_sha = {}
    with REF_CSV_PATH.open("r", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            ref_by_sha[row["image_sha256"]] = {
                "actual": row["actual"],
                "predicted": row["predicted"],
                "scores": [
                    float(row["score_Benign"]),
                    float(row["score_Malignant"]),
                    float(row["score_Normal"]),
                ],
            }

    print(f"[*] Run ID: {RUN_ID} | Validation samples: {len(val_items)} | Threads: {args.threads}", flush=True)
    print(f"[*] ViT ONNX: {VIT_ONNX_PATH.name} | Fusion TFLite: {FUSION_TFLITE_PATH.name}", flush=True)

    so = ort.SessionOptions()
    so.intra_op_num_threads = args.threads
    so.inter_op_num_threads = 1
    vit_sess = ort.InferenceSession(str(VIT_ONNX_PATH), sess_options=so, providers=["CPUExecutionProvider"])

    interp = tf.lite.Interpreter(model_path=str(FUSION_TFLITE_PATH), num_threads=args.threads)
    interp.allocate_tensors()
    in_details = interp.get_input_details()
    out_details = interp.get_output_details()
    img_idx = in_details[0]["index"] if in_details[0]["shape"][1] == 512 else in_details[1]["index"]
    vit_idx = in_details[1]["index"] if in_details[0]["shape"][1] == 512 else in_details[0]["index"]
    scores_idx = next(o["index"] for o in out_details if o["name"].endswith(":0"))

    mean = np.array([0.5, 0.5, 0.5], dtype=np.float32).reshape(1, 3, 1, 1)
    std = np.array([0.5, 0.5, 0.5], dtype=np.float32).reshape(1, 3, 1, 1)

    t0 = time.perf_counter()
    samples_report = []
    max_diff_overall = 0.0
    all_diffs = []
    label_matches = 0
    colab_correct = 0
    ondevice_correct = 0
    within_001 = 0

    for idx, item in enumerate(val_items, 1):
        rel = item["relative_path"]
        expected_sha = item["sha256"]
        img_path = ds_dir / rel
        if not img_path.exists():
            raise FileNotFoundError(f"Thiếu ảnh validation: {img_path}")
        actual_sha = sha256_file(img_path)
        assert actual_sha == expected_sha, f"SHA-256 lệch tại {rel}: {actual_sha} != {expected_sha}"

        ref = ref_by_sha[expected_sha]
        img = Image.open(img_path).convert("RGB")
        cnn_arr = np.asarray(img.resize((512, 512), Image.Resampling.NEAREST), dtype=np.float32)[None] / 255.0
        vit_arr = np.asarray(img.resize((224, 224), Image.Resampling.NEAREST), dtype=np.float32).transpose(2, 0, 1)[None] / 255.0
        vit_norm = (vit_arr - mean) / std

        vit_cls = vit_sess.run(["cls_token"], {"pixel_values": vit_norm})[0]
        interp.set_tensor(img_idx, cnn_arr)
        interp.set_tensor(vit_idx, vit_cls)
        interp.invoke()
        od_scores = interp.get_tensor(scores_idx)[0].astype(np.float64).tolist()
        od_pred = CLASSES[int(np.argmax(od_scores))]

        ref_scores = ref["scores"]
        diffs = [abs(a - b) for a, b in zip(od_scores, ref_scores)]
        max_d = max(diffs)
        all_diffs.append(max_d)
        if max_d > max_diff_overall:
            max_diff_overall = max_d
        if max_d <= 0.01:
            within_001 += 1

        matched = od_pred == ref["predicted"]
        if matched:
            label_matches += 1
        if ref["predicted"] == ref["actual"]:
            colab_correct += 1
        if od_pred == ref["actual"]:
            ondevice_correct += 1

        samples_report.append({
            "index": idx,
            "relative_path": rel,
            "sha256": expected_sha,
            "actual": ref["actual"],
            "colab_predicted": ref["predicted"],
            "ondevice_predicted": od_pred,
            "label_match": matched,
            "colab_scores": ref_scores,
            "ondevice_scores": od_scores,
            "max_abs_diff": max_d,
        })

        if idx % 20 == 0 or idx == len(val_items):
            elapsed = time.perf_counter() - t0
            print(
                f"  [{idx:3d}/{len(val_items)}] elapsed={elapsed:.1f}s | match={label_matches}/{idx} | max_diff={max_diff_overall:.2e}",
                flush=True,
            )

    elapsed_total = time.perf_counter() - t0
    match_rate = label_matches / len(val_items)
    passed = (match_rate >= 0.98) and (max_diff_overall <= 0.01)

    report = {
        "run_id": RUN_ID,
        "split": "validation",
        "split_manifest_sha256": sha256_file(MANIFEST_PATH),
        "fusion_tflite_sha256": sha256_file(FUSION_TFLITE_PATH),
        "vit_onnx_sha256": sha256_file(VIT_ONNX_PATH),
        "total_images": len(val_items),
        "label_match_count": label_matches,
        "label_match_rate": round(match_rate, 6),
        "within_0_01_count": within_001,
        "max_abs_score_diff": max_diff_overall,
        "mean_abs_score_diff": float(np.mean(all_diffs)),
        "p99_abs_score_diff": float(np.percentile(all_diffs, 99)),
        "colab_accuracy": round(colab_correct / len(val_items), 6),
        "ondevice_accuracy": round(ondevice_correct / len(val_items), 6),
        "elapsed_seconds": round(elapsed_total, 2),
        "criteria": {
            "min_label_match_rate": 0.98,
            "max_abs_score_diff": 0.01,
        },
        "pass": passed,
        "samples": samples_report,
    }
    OUT_JSON_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n=== PARITY VAL-158 SUMMARY ===", flush=True)
    print(f"Label match : {label_matches}/{len(val_items)} ({match_rate * 100:.2f}%)", flush=True)
    print(f"Max |Δscore|: {max_diff_overall:.2e} (mean={np.mean(all_diffs):.2e})", flush=True)
    print(f"Colab acc   : {colab_correct}/{len(val_items)} ({colab_correct / len(val_items) * 100:.2f}%)", flush=True)
    print(f"OnDevice acc: {ondevice_correct}/{len(val_items)} ({ondevice_correct / len(val_items) * 100:.2f}%)", flush=True)
    print(f"PASS        : {passed} -> saved {OUT_JSON_PATH}", flush=True)


if __name__ == "__main__":
    main()
