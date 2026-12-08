# Kết quả Kiểm thử Thực nghiệm trên Thiết bị Thật — Tuần 11 (LungCT)

- **Thiết bị kiểm thử**: Xiaomi Redmi Note 12 Turbo (`23049RAD8C`, serial `3f385c90`, Android on-device 100% không dùng server suy luận).
- **Phiên bản ứng dụng**: `com.anonymous.mobile` `v1.0.20` (`versionCode=21`).
- **Mô hình trong APK**: Run `20261122T082142_409115Z` (`fusion_model.tflite` 110.005.844 B, `vit_cls.onnx` + `.data`, `gradcam_tail.tflite` 9.206.972 B, `gradcam_weights.bin` 4.718.592 B).
- **Tài khoản & Hồ sơ thử**: Bác sĩ `haidangblck15@gmail.com` (Dương Hải Đăng); tạo ca mới (`CA-2026-000007`) trên hồ sơ có sẵn `BN-002 · Đỗ Văn B` theo xác nhận của sinh viên, không xóa hay sửa dữ liệu cũ.
- **Thời gian thực hiện PHẦN 2**: 08/12/2026 14:15–14:28 (GMT+7).

---

## 1. Kết quả kiểm thử 6 ảnh IQ-OTH/NCCD (tập `test`, split hash `915862cbad18`)

| Mã | Nguồn | Nhãn bác sĩ | Dự đoán | Điểm 3 lớp `[B, M, N]` | Đúng/Sai | So với Colab (22/11) | Số vùng | Thời gian (ms) | ZERO_CAM |
|---|---|---|---|---|---|---|---:|---:|---|
| `IQ-B1` | IQ-OTH/NCCD (`Bengin case (55).jpg`) | Benign | **Benign** | `[0.999810, 0.000002, 0.000188]` | **Đúng** | **Khớp** | 0 | 3199 *(lần đầu)* | Có (`ZERO_CAM`) |
| `IQ-B2` | IQ-OTH/NCCD (`Bengin case (68).jpg`) | Benign | **Benign** | `[0.999995, 0.000000, 0.000005]` | **Đúng** | **Khớp** | 0 | 1723 | Có (`ZERO_CAM`) |
| `IQ-M1` | IQ-OTH/NCCD (`Malignant case (10).jpg`) | Malignant | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Đúng** | **Khớp** | 0 | 1897 | Có (`ZERO_CAM`) |
| `IQ-M2` | IQ-OTH/NCCD (`Malignant case (536).jpg`) | Malignant | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Đúng** | **Khớp** | 0 | 1924 | Có (`ZERO_CAM`) |
| `IQ-N1` | IQ-OTH/NCCD (`Normal case (166).jpg`) | Normal | **Normal** | `[0.000000, 0.000000, 1.000000]` | **Đúng** | **Khớp** | 0 | 1802 | Có (`ZERO_CAM`) |
| `IQ-N2` | IQ-OTH/NCCD (`Normal case (323).jpg`) | Normal | **Normal** | `[0.000000, 0.000000, 1.000000]` | **Đúng** | **Khớp** | 0 | 1765 | Có (`ZERO_CAM`) |

### Chi tiết thời gian thành phần & ảnh chụp (từ `logcat -s LungCtPipeline:I`)

| Mã | ViT (ms) | Fusion (ms) | Grad-CAM (ms) | Tổng (ms) | Tọa độ vùng / CAM max | Ảnh chụp đã lưu |
|---|---:|---:|---:|---:|---|---|
| `IQ-B1` | 378 | 1157 | 356 | 3199 | Không có (`ZERO_CAM`) | `screenshots/IQ-B1_goc.png` *(không có tab Grad-CAM/Vùng)* |
| `IQ-B2` | 291 | 1151 | 257 | 1723 | Không có (`ZERO_CAM`) | `screenshots/IQ-B2_goc.png` *(không có tab Grad-CAM/Vùng)* |
| `IQ-M1` | 290 | 1151 | 433 | 1897 | Không có (`ZERO_CAM`) | `screenshots/IQ-M1_goc.png` *(không có tab Grad-CAM/Vùng)* |
| `IQ-M2` | 332 | 1149 | 423 | 1924 | Không có (`ZERO_CAM`) | `screenshots/IQ-M2_goc.png` *(không có tab Grad-CAM/Vùng)* |
| `IQ-N1` | 280 | 1152 | 341 | 1802 | Không vẽ (`Normal`) | `screenshots/IQ-N1_goc.png` *(Normal không vẽ vùng)* |
| `IQ-N2` | 281 | 1144 | 304 | 1765 | Không vẽ (`Normal`) | `screenshots/IQ-N2_goc.png` *(Normal không vẽ vùng)* |

### Trích nguyên văn logcat `LungCtPipeline`

```text
12-08 14:15:48.785 20821 12282 I LungCtPipeline: [MODEL_LOADED] Sẵn sàng suy luận on-device & Grad-CAM: run_id=20261122T082142_409115Z_GRADCAM, fusion_size=110005844 bytes, tail_size=9206972 bytes, weights_size=4718592 bytes
12-08 14:15:50.680 20821 12282 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM, source=ct_1796714083444_Bengin_case__55_.jpg, origSize=512x512, pred=Benign, Benign=0,999810, Malignant=0,000002, Normal=0,000188, vitLatency=378ms, fusionLatency=1157ms, gradcamLatency=356ms, total=3199ms, gradcamStatus=ZERO_CAM, suspiciousCount=0
12-08 14:18:09.585 20821 12712 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM, source=ct_1796714284804_Bengin_case__68_.jpg, origSize=512x512, pred=Benign, Benign=0,999995, Malignant=0,000000, Normal=0,000005, vitLatency=291ms, fusionLatency=1151ms, gradcamLatency=257ms, total=1723ms, gradcamStatus=ZERO_CAM, suspiciousCount=0
12-08 14:20:12.752 20821 13310 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM, source=ct_1796714407122_Malignant_case__10_.jpg, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=290ms, fusionLatency=1151ms, gradcamLatency=433ms, total=1897ms, gradcamStatus=ZERO_CAM, suspiciousCount=0
12-08 14:21:25.764 20821 13618 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM, source=ct_1796714480895_Malignant_case__536_.jpg, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=332ms, fusionLatency=1149ms, gradcamLatency=423ms, total=1924ms, gradcamStatus=ZERO_CAM, suspiciousCount=0
12-08 14:26:49.814 20821 14767 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM, source=ct_1796714804398_Normal_case__166_.jpg, origSize=512x512, pred=Normal, Benign=0,000000, Malignant=0,000000, Normal=1,000000, vitLatency=280ms, fusionLatency=1152ms, gradcamLatency=341ms, total=1802ms, gradcamStatus=ZERO_CAM, suspiciousCount=0
12-08 14:27:45.729 20821 15068 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM, source=ct_1796714861539_Normal_case__323_.jpg, origSize=512x512, pred=Normal, Benign=0,000000, Malignant=0,000000, Normal=1,000000, vitLatency=281ms, fusionLatency=1144ms, gradcamLatency=304ms, total=1765ms, gradcamStatus=ZERO_CAM, suspiciousCount=0
```

### Nhận xét ngắn, trung thực (PHẦN 2 — IQ-OTH/NCCD trên `v1.0.20`)

1. **Độ chính xác và tính tương đương Colab**: Ứng dụng dự đoán **đúng 6/6 ảnh** (100% trên mẫu 6 ảnh) và **khớp tuyệt đối 6/6 với kết quả Colab run `20261122T082142_409115Z`** đến 6 chữ số thập phân (sai lệch `|Δscore| < 1e-6`), chứng tỏ pipeline suy luận phân loại ONNX ViT + TFLite Fusion FP32 trên Android tương đương gần như hoàn toàn với bản Keras/TensorFlow gốc.
2. **Tốc độ suy luận**: Lần đầu chạy (cold start, gồm nạp mô hình) mất `3.20 s`; 5 lần kế tiếp (warm) ổn định ở **`1.72 – 1.92 s/ảnh`** (trung bình `1.82 s`), trong đó ViT ~`280–332 ms`, Fusion ~`1144–1152 ms`, Grad-CAM ~`257–433 ms`.
3. **Hạn chế lớn nhất phát hiện được (`ZERO_CAM`)**: Cả **6/6 ảnh** (bao gồm 2 ảnh Benign và 2 ảnh Malignant có khối u nhìn thấy rõ như `IQ-M1`) đều rơi vào trạng thái **`ZERO_CAM`** (`suspiciousCount = 0`), do đó ứng dụng không thể hiển thị lớp nhiệt Grad-CAM và không khoanh được vùng nghi ngờ trên phiên bản `v1.0.20`.
   - **Nguyên nhân kỹ thuật**: `gradcam_tail.tflite` hiện xuất xác suất **sau Softmax** (`score_c`) thay vì **pre-softmax logits**. Trên tập `test` 159 ảnh của run 22/11, có tới **81/82 ảnh Malignant đúng** đạt `score_Malignant ≥ 0.999997`, khiến đạo hàm sau Softmax bị triệt tiêu bởi bão hòa hàm mũ (`maxCam ≤ 1e-12`).
   - **Hướng khắc phục**: Giữ nguyên ghi nhận trung thực này cho bản đối chứng `v1.0.20`, và sửa triệt để ở **PHẦN 6 mục 9** (xuất lại `gradcam_tail.tflite` trả pre-softmax logits → build `v1.0.21`) rồi chạy lại chính các ảnh `IQ-B1`, `IQ-M1`, `IQ-M2` để có đối chứng Trước/Sau.
4. **Ghi chú quy trình**: HyperOS chặn `adb shell input` (`INJECT_EVENTS`), nên thao tác chọn ảnh được bấm tay trên thiết bị thật, còn ảnh chụp màn hình (`screencap`), UI tree (`uiautomator dump`) và nhật ký suy luận (`logcat`) được thu tự động qua ADB.
