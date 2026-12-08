# Quy trình chuyển đổi và kiểm chứng mô hình On-Device (`ai/conversion/`)

## 1. Phân định phiên bản mô hình (Run chính vs Đối chứng)

- **Mô hình chính đang triển khai trong APK Android (`LungCT`)**:
  - **Run ID**: `20261122T082142_409115Z`
  - **Thư mục nguồn giải nén**: `ai/models/extracted/20261122T082142_409115Z/`
  - **Thứ tự nhãn cố định**: `0: Benign`, `1: Malignant`, `2: Normal`
  - **Split manifest**: SHA-256 `915862cbad1822415badfeeb0c40dc9cdf1436ee9cb75706be36412d866453d9`
- **Cấu hình đối chứng lịch sử (giữ nguyên trạng, không xóa)**:
  - **Run ID**: `20261024T050904_329781Z` (`ai/models/extracted/primary/` và `ai/models/source/`)
  - Vai trò: Lưu trữ mốc huấn luyện và kiểm chứng ban đầu để đối chiếu lịch sử; **không** phải bộ trọng số đóng gói trong APK hiện hành.

## 2. Ánh xạ tệp chuyển đổi sang `mobile/android/app/src/main/assets/models/`

| Tệp sinh ra trong `ai/conversion/` | Tệp đóng gói trong APK (`assets/models/`) | Vai trò |
|---|---|---|
| `fusion_model_multi.tflite` | `fusion_model.tflite` | Mô hình Fusion đa đầu ra FP32 (3 lớp + `conv5_block3_out` + `cnn_tok` + `vit_tok` + `a0`), `110.005.844` B, SHA-256 `a5e5f746cf769b5a807879005529eac00d9b28706f941b42a988f6363a90bd95` |
| `gradcam_tail.tflite` | `gradcam_tail.tflite` | Mô hình đuôi tính đạo hàm sai phân trung tâm phục vụ Grad-CAM Native |
| `gradcam_weights.bin` | `gradcam_weights.bin` | Trọng số nhị phân Float32 gồm `W1 (512×256)` và `W0 (2048×512)` nối tiếp (`4.718.592` B) |
| `vit_cls.onnx` + `vit_cls.onnx.data` | `vit_cls.onnx` + `vit_cls.onnx.data` | Nhánh Vision Transformer trích vector CLS 768 chiều (ONNX Runtime Mobile) |

## 3. Script chính

- `export_gradcam_bundle.py`: Xuất `fusion_model_multi.tflite`, `gradcam_tail.tflite`, `gradcam_weights.bin` từ run `20261122T082142_409115Z`.
- `convert_vit_to_onnx.py`: Xuất `vit_cls.onnx` + `vit_cls.onnx.data`.
- `evaluate_new_parity.py`, `test_tflite_gradcam_parity.py`, `verify_all_gradcam.py`: Kiểm chứng parity giữa Keras FP32 và ONNX/TFLite.
