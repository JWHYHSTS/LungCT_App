# Kết quả Kiểm thử Thực nghiệm trên Thiết bị Thật — Tuần 11 (LungCT)

- **Thiết bị kiểm thử**: Xiaomi Redmi Note 12 Turbo (`23049RAD8C`, serial `3f385c90`, Android On-Device 100%, không dùng server suy luận).
- **Phiên bản ứng dụng**:
  - Đợt đối chứng ban đầu: `v1.0.20` (`versionCode=21`, `gradcam_tail.tflite` post-softmax).
  - Đợt chính sau khi sửa `ZERO_CAM` (PHẦN 6 mục 9): **`v1.0.21` (`versionCode=22`, `gradcam_tail.tflite` pre-softmax logits `9.206.868 B`)**.
- **Mô hình trong APK**: Run `20261122T082142_409115Z` (`fusion_model.tflite` `110.005.844 B` SHA-256 `a5e5f746...`, `vit_cls.onnx` + `.data`, `gradcam_tail.tflite` `9.206.868 B` SHA-256 `00715b9a...`, `gradcam_weights.bin` `4.718.592 B`).
- **Tài khoản & Hồ sơ thử**: Bác sĩ `haidangblck15@gmail.com` (Dương Hải Đăng); thực hiện trên ca mới `CA-2026-000007` thuộc hồ sơ `BN-002 · Đỗ Văn B` theo xác nhận của sinh viên, không sửa/xóa dữ liệu cũ.
- **Thời gian thực hiện**: 08/12/2026 (14:15–14:28 cho `v1.0.20`; 15:09–15:30 cho `v1.0.21`).

---

## 1. Kết quả kiểm thử ảnh IQ-OTH/NCCD trên `v1.0.21` (sau khi sửa `ZERO_CAM`)

*(Ghi chú minh bạch: theo yêu cầu sinh viên, `IQ-B2` dùng ảnh `Bengin case (114).jpg` thuộc tập **`validation`** của run 22/11 — chưa từng huấn luyện — và giữ thêm dòng đối chứng `IQ-B2-68` của `Bengin case (68).jpg` thuộc tập `test`; 2 ảnh Normal `IQ-N1`, `IQ-N2` giữ nguyên kết quả đã chụp trên `v1.0.20`.)*

| Mã | Phiên bản | Nguồn | Nhãn bác sĩ | Dự đoán | Điểm 3 lớp `[B, M, N]` | Đúng/Sai | So với Colab (22/11) | Số vùng | Thời gian (ms) | ZERO_CAM |
|---|---|---|---|---|---|---|---:|---:|---:|---|
| `IQ-B1` | `v1.0.21` | IQ (`Bengin case (55).jpg`, `test`) | Benign | **Benign** | `[0.999810, 0.000002, 0.000188]` | **Đúng** | **Khớp** | **1** | 3367 *(cold)* | **Không (`PASS`)** |
| `IQ-B2` | `v1.0.21` | IQ (`Bengin case (114).jpg`, `validation`) | Benign | **Benign** | `[0.983813, 0.000027, 0.016159]` | **Đúng** | **Khớp** | **1** | 1969 | **Không (`PASS`)** |
| `IQ-B2-68` | `v1.0.21` | IQ (`Bengin case (68).jpg`, `test` — đối chứng) | Benign | **Benign** | `[0.999995, 0.000000, 0.000005]` | **Đúng** | **Khớp** | 0 | 1784 | **Không (`PASS`)** |
| `IQ-M1` | `v1.0.21` | IQ (`Malignant case (10).jpg`, `test`) | Malignant | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Đúng** | **Khớp** | 0 | 2038 | **Không (`PASS`)** |
| `IQ-M2` | `v1.0.21` | IQ (`Malignant case (536).jpg`, `test`) | Malignant | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Đúng** | **Khớp** | 0 | 2016 | **Không (`PASS`)** |
| `IQ-N1` | `v1.0.20` | IQ (`Normal case (166).jpg`, `test`) | Normal | **Normal** | `[0.000000, 0.000000, 1.000000]` | **Đúng** | **Khớp** | 0 | 1802 | Có (`v1.0.20`) |
| `IQ-N2` | `v1.0.20` | IQ (`Normal case (323).jpg`, `test`) | Normal | **Normal** | `[0.000000, 0.000000, 1.000000]` | **Đúng** | **Khớp** | 0 | 1765 | Có (`v1.0.20`) |

### Chi tiết tọa độ vùng nghi ngờ, thành phần độ trễ & ảnh chụp (`v1.0.21`)

| Mã | ViT (ms) | Fusion (ms) | Grad-CAM (ms) | Tổng (ms) | Tọa độ `[x, y, w, h]` & CAM max | Ảnh chụp đã lưu |
|---|---:|---:|---:|---:|---|---|
| `IQ-B1` | 324 | 1171 | 454 | 3367 | **Vùng #1**: `[189, 137, 31, 59]`, `CAM max=0.84`, `1288 px (0.49%)`, `CAM TB=0.65` | `IQ-B1_goc.png`, `IQ-B1_gradcam.png`, `IQ-B1_vung.png` |
| `IQ-B2` (`114`) | 287 | 1164 | 501 | 1969 | **Vùng #1**: `[180, 286, 66, 36]`, `CAM max=0.74`, `1467 px (0.56%)`, `CAM TB=0.59` | `IQ-B114_goc.png`, `IQ-B114_gradcam.png`, `IQ-B114_vung.png` |
| `IQ-B2-68` | 292 | 1159 | 317 | 1784 | Không vẽ (điểm nóng ở mép bàn CT ngoài mặt nạ phổi) | `IQ-B2_goc.png`, `IQ-B2_gradcam.png` |
| `IQ-M1` | 298 | 1159 | 543 | 2038 | Không vẽ (điểm nóng ở viền ngoài thành ngực ngoài mặt nạ phổi) | `IQ-M1_goc.png`, `IQ-M1_gradcam.png` |
| `IQ-M2` | 298 | 1168 | 536 | 2016 | Không vẽ (điểm nóng ở viền ngoài thành ngực ngoài mặt nạ phổi) | `IQ-M2_goc.png`, `IQ-M2_gradcam.png` |
| `IQ-N1` | 280 | 1152 | 341 | 1802 | Không vẽ (Normal) | `IQ-N1_goc.png` |
| `IQ-N2` | 281 | 1144 | 304 | 1765 | Không vẽ (Normal) | `IQ-N2_goc.png` |

### Đối chứng Trước (`v1.0.20` post-softmax) vs Sau (`v1.0.21` pre-softmax logits)

| Mã | `v1.0.20` (post-softmax) | `v1.0.21` (pre-softmax logits) | Cải thiện thực tế |
|---|---|---|---|
| `IQ-B1` (`55`) | `ZERO_CAM` (0 vùng) | **`PASS` — 1 vùng `[189, 137, 31, 59]`, `CAM max 0.84`** | Hết `ZERO_CAM`, khoanh được vùng chú ý trong phổi |
| `IQ-B2-68` (`68`) | `ZERO_CAM` (0 vùng) | **`PASS`** (0 vùng do điểm nóng ở bàn chụp CT) | Hết `ZERO_CAM`, lộ rõ điểm nóng ngoài phổi & bộ lọc phổi chặn đúng |
| `IQ-M1` (`10`) | `ZERO_CAM` (0 vùng) | **`PASS`** (0 vùng do điểm nóng ở viền thành ngực) | Hết `ZERO_CAM` dù `score=1.000`, lộ rõ hiện tượng shortcut learning |
| `IQ-M2` (`536`) | `ZERO_CAM` (0 vùng) | **`PASS`** (0 vùng do điểm nóng ở viền thành ngực) | Hết `ZERO_CAM` dù `score=1.000`, lộ rõ hiện tượng shortcut learning |

### Trích nguyên văn logcat `LungCtPipeline` (`v1.0.21`)

```text
12-08 15:09:24.683  1684 23093 I LungCtPipeline: [MODEL_LOADED] Sẵn sàng suy luận on-device & Grad-CAM: run_id=20261122T082142_409115Z_GRADCAM_LOGITS, fusion_size=110005844 bytes, tail_size=9206868 bytes, weights_size=4718592 bytes
12-08 15:09:26.633  1684 23093 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796717360136_Bengin_case__55_.jpg, origSize=512x512, pred=Benign, Benign=0,999810, Malignant=0,000002, Normal=0,000188, vitLatency=324ms, fusionLatency=1171ms, gradcamLatency=454ms, total=3367ms, gradcamStatus=PASS, suspiciousCount=1
12-08 15:15:36.573  1684 24135 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796717731783_Bengin_case__68_.jpg, origSize=512x512, pred=Benign, Benign=0,999995, Malignant=0,000000, Normal=0,000005, vitLatency=292ms, fusionLatency=1159ms, gradcamLatency=317ms, total=1784ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:17:55.383  1684 24627 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796717870422_Malignant_case__10_.jpg, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=298ms, fusionLatency=1159ms, gradcamLatency=543ms, total=2038ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:21:20.483  1684 25234 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796718075311_Malignant_case__536_.jpg, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=298ms, fusionLatency=1168ms, gradcamLatency=536ms, total=2016ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:27:09.466  1684 26838 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796718424485_Bengin_case__114_.jpg, origSize=512x512, pred=Benign, Benign=0,983813, Malignant=0,000027, Normal=0,016159, vitLatency=287ms, fusionLatency=1164ms, gradcamLatency=501ms, total=1969ms, gradcamStatus=PASS, suspiciousCount=1
```

### Nhận xét ngắn, trung thực (PHẦN 2 trên `v1.0.21`)

1. **Phân loại & Tương đương Colab**: Đúng **7/7 ảnh IQ đã chạy** (6 ảnh chính + 1 ảnh đối chứng) và **khớp tuyệt đối 7/7 với Colab run `20261122T082142_409115Z`** (`|Δscore| ≤ 2.7e-5`); thời gian suy luận warm ổn định **`1,78 – 2,04 giây/ảnh`**.
2. **Hiệu quả sửa lỗi `ZERO_CAM` (Mục 9)**: Trên `v1.0.21`, **5/5 ảnh Benign/Malignant đều đạt `gradcamStatus = PASS`** (0% `ZERO_CAM`, kể cả `IQ-M1` và `IQ-M2` có `score = 1,000000`), giải quyết dứt điểm hiện tượng bão hòa Softmax ở `v1.0.20`.
3. **Phát hiện khoa học quan trọng về Grad-CAM & Bộ lọc mặt nạ phổi**:
   - Với `IQ-B1` (`Bengin case (55).jpg`) và `IQ-B2` (`Bengin case (114).jpg`), bản đồ nhiệt tập trung bên trong nhu mô phổi → ứng dụng vẽ đầy đủ viền phổi xanh lá và khoanh đúng 1 vùng nghi ngờ (`[189, 137, 31, 59]`, `CAM max = 0,84` và `[180, 286, 66, 36]`, `CAM max = 0,74`).
   - Với `IQ-B2-68` (`Bengin case (68).jpg`), `IQ-M1` (`Malignant case (10).jpg`) và `IQ-M2` (`Malignant case (536).jpg`), dù mô hình phân loại đúng `1,000`, bản đồ nhiệt Grad-CAM lại tập trung ở **mép bàn chụp CT hoặc viền ngoài thành ngực** — dấu hiệu đặc trưng của hiện tượng **shortcut learning** (học đặc trưng nền/khung chụp) khi huấn luyện chỉ bằng nhãn cấp ảnh trên bộ dữ liệu IQ-OTH/NCCD. Bộ lọc mặt nạ phổi của ứng dụng đã hoạt động đúng mục đích: phát hiện vùng chú ý nằm ngoài phổi và chủ động không vẽ khung sai chỗ (*"Vùng chú ý của mô hình không nằm trong phổi: không vẽ để tránh khoanh sai chỗ"*).
   - Nhận định này là minh chứng thực nghiệm rất thuyết phục cho lý do cần đánh giá ngoài phân phối trên **LIDC-IDRI** (PHẦN 3–5) và nhấn mạnh khuyến cáo chỉ dùng AI hỗ trợ tham khảo, không thay thế bác sĩ.
