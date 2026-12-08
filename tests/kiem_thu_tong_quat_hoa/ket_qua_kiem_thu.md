# Kết quả Kiểm thử Tổng quát hóa trên Thiết bị Thật (LungCT)

- **Thiết bị kiểm thử**: Xiaomi Redmi Note 12 Turbo (`23049RAD8C`, serial `3f385c90`, Android On-Device 100%, không dùng server suy luận).
- **Phiên bản ứng dụng**:
  - Đợt đối chứng ban đầu: `v1.0.20` (`versionCode=21`, `gradcam_tail.tflite` post-softmax).
  - Đợt chính sau khi sửa `ZERO_CAM` (PHẦN 6 mục 9): **`v1.0.21` (`versionCode=22`, `gradcam_tail.tflite` pre-softmax logits `9.206.868 B`)**.
- **Mô hình trong APK**: Run `20261122T082142_409115Z` (`fusion_model.tflite` `110.005.844 B` SHA-256 `a5e5f746...`, `vit_cls.onnx` + `.data`, `gradcam_tail.tflite` `9.206.868 B` SHA-256 `00715b9a...`, `gradcam_weights.bin` `4.718.592 B`).
- **Tài khoản & Hồ sơ thử**: Bác sĩ `haidangblck15@gmail.com` (Dương Hải Đăng); thực hiện trên ca mới `CA-2026-000007` thuộc hồ sơ `BN-002 · Đỗ Văn B` theo xác nhận của sinh viên, không sửa/xóa dữ liệu cũ.
- **Thời gian thực hiện**: 08/12/2026 (14:15–14:28 cho `v1.0.20`; 15:09–15:30 cho IQ trên `v1.0.21`; 15:50–16:16 cho LIDC-IDRI trên `v1.0.21`).

---

## 1. Kết quả kiểm thử 6 ảnh IQ-OTH/NCCD trên `v1.0.21` (sau khi sửa `ZERO_CAM`)

*(Ghi chú minh bạch: `IQ-B1`, `IQ-M1`, `IQ-M2`, `IQ-N1`, `IQ-N2` thuộc tập `test` của run 22/11; `IQ-B2` là `Bengin case (114).jpg` thuộc tập **`validation`** của run 22/11 — chưa từng huấn luyện; 2 ảnh Normal `IQ-N1`, `IQ-N2` giữ nguyên kết quả đã chụp trên `v1.0.20`.)*

| Mã | Phiên bản | Nguồn | Nhãn bác sĩ | Dự đoán | Điểm 3 lớp `[B, M, N]` | Đúng/Sai | So với Colab (22/11) | Số vùng | Thời gian (ms) | ZERO_CAM |
|---|---|---|---|---|---|---|---:|---:|---:|---|
| `IQ-B1` | `v1.0.21` | IQ (`Bengin case (55).jpg`, `test`) | Benign | **Benign** | `[0.999810, 0.000002, 0.000188]` | **Đúng** | **Khớp** | **1** | 3367 *(cold)* | **Không (`PASS`)** |
| `IQ-B2` | `v1.0.21` | IQ (`Bengin case (114).jpg`, `validation`) | Benign | **Benign** | `[0.983813, 0.000027, 0.016159]` | **Đúng** | **Khớp** | **1** | 1969 | **Không (`PASS`)** |
| `IQ-M1` | `v1.0.21` | IQ (`Malignant case (10).jpg`, `test`) | Malignant | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Đúng** | **Khớp** | 0 | 2038 | **Không (`PASS`)** |
| `IQ-M2` | `v1.0.21` | IQ (`Malignant case (536).jpg`, `test`) | Malignant | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Đúng** | **Khớp** | 0 | 2016 | **Không (`PASS`)** |
| `IQ-N1` | `v1.0.20` | IQ (`Normal case (166).jpg`, `test`) | Normal | **Normal** | `[0.000000, 0.000000, 1.000000]` | **Đúng** | **Khớp** | 0 | 1802 | Có (`v1.0.20`) |
| `IQ-N2` | `v1.0.20` | IQ (`Normal case (323).jpg`, `test`) | Normal | **Normal** | `[0.000000, 0.000000, 1.000000]` | **Đúng** | **Khớp** | 0 | 1765 | Có (`v1.0.20`) |

### Chi tiết tọa độ vùng nghi ngờ, thành phần độ trễ & ảnh chụp

| Mã | ViT (ms) | Fusion (ms) | Grad-CAM (ms) | Tổng (ms) | Tọa độ `[x, y, w, h]` & CAM max | Ảnh chụp đã lưu |
|---|---:|---:|---:|---:|---|---|
| `IQ-B1` | 324 | 1171 | 454 | 3367 | **Vùng #1**: `[189, 137, 31, 59]`, `CAM max=0.84`, `1288 px (0.49%)`, `CAM TB=0.65` | `IQ-B1_goc.png`, `IQ-B1_gradcam.png`, `IQ-B1_vung.png` |
| `IQ-B2` | 287 | 1164 | 501 | 1969 | **Vùng #1**: `[180, 286, 66, 36]`, `CAM max=0.74`, `1467 px (0.56%)`, `CAM TB=0.59` | `IQ-B2_goc.png`, `IQ-B2_gradcam.png`, `IQ-B2_vung.png` |
| `IQ-M1` | 298 | 1159 | 543 | 2038 | Không vẽ (điểm nóng ở viền ngoài thành ngực ngoài mặt nạ phổi) | `IQ-M1_goc.png`, `IQ-M1_gradcam.png` |
| `IQ-M2` | 298 | 1168 | 536 | 2016 | Không vẽ (điểm nóng ở viền ngoài thành ngực ngoài mặt nạ phổi) | `IQ-M2_goc.png`, `IQ-M2_gradcam.png` |
| `IQ-N1` | 280 | 1152 | 341 | 1802 | Không vẽ (Normal) | `IQ-N1_goc.png` |
| `IQ-N2` | 281 | 1144 | 304 | 1765 | Không vẽ (Normal) | `IQ-N2_goc.png` |

### Đối chứng Trước (`v1.0.20` post-softmax) vs Sau (`v1.0.21` pre-softmax logits)

| Mã | `v1.0.20` (post-softmax) | `v1.0.21` (pre-softmax logits) | Cải thiện thực tế |
|---|---|---|---|
| `IQ-B1` (`55`) | `ZERO_CAM` (0 vùng) | **`PASS` — 1 vùng `[189, 137, 31, 59]`, `CAM max 0.84`** | Hết `ZERO_CAM`, khoanh được vùng chú ý trong phổi |
| `IQ-M1` (`10`) | `ZERO_CAM` (0 vùng) | **`PASS`** (0 vùng do điểm nóng ở viền thành ngực) | Hết `ZERO_CAM` dù `score=1.000`, lộ rõ hiện tượng shortcut learning |
| `IQ-M2` (`536`) | `ZERO_CAM` (0 vùng) | **`PASS`** (0 vùng do điểm nóng ở viền thành ngực) | Hết `ZERO_CAM` dù `score=1.000`, lộ rõ hiện tượng shortcut learning |

### Trích nguyên văn logcat `LungCtPipeline` (`v1.0.21`)

```text
12-08 15:09:24.683  1684 23093 I LungCtPipeline: [MODEL_LOADED] Sẵn sàng suy luận on-device & Grad-CAM: run_id=20261122T082142_409115Z_GRADCAM_LOGITS, fusion_size=110005844 bytes, tail_size=9206868 bytes, weights_size=4718592 bytes
12-08 15:09:26.633  1684 23093 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796717360136_Bengin_case__55_.jpg, origSize=512x512, pred=Benign, Benign=0,999810, Malignant=0,000002, Normal=0,000188, vitLatency=324ms, fusionLatency=1171ms, gradcamLatency=454ms, total=3367ms, gradcamStatus=PASS, suspiciousCount=1
12-08 15:17:55.383  1684 24627 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796717870422_Malignant_case__10_.jpg, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=298ms, fusionLatency=1159ms, gradcamLatency=543ms, total=2038ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:21:20.483  1684 25234 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796718075311_Malignant_case__536_.jpg, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=298ms, fusionLatency=1168ms, gradcamLatency=536ms, total=2016ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:27:09.466  1684 26838 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796718424485_Bengin_case__114_.jpg, origSize=512x512, pred=Benign, Benign=0,983813, Malignant=0,000027, Normal=0,016159, vitLatency=287ms, fusionLatency=1164ms, gradcamLatency=501ms, total=1969ms, gradcamStatus=PASS, suspiciousCount=1
```

### Nhận xét ngắn, trung thực (PHẦN 2 trên `v1.0.21`)

1. **Phân loại & Tương đương Colab**: Đúng **6/6 ảnh IQ** và **khớp tuyệt đối 6/6 với Colab run `20261122T082142_409115Z`** (`|Δscore| ≤ 2.7e-5`); thời gian suy luận warm ổn định **`1,97 – 2,04 giây/ảnh`** trên `v1.0.21`.
2. **Hiệu quả sửa lỗi `ZERO_CAM` (Mục 9)**: Trên `v1.0.21`, **4/4 ảnh Benign/Malignant đều đạt `gradcamStatus = PASS`** (0% `ZERO_CAM`, kể cả `IQ-M1` và `IQ-M2` có `score = 1,000000`), giải quyết dứt điểm hiện tượng bão hòa Softmax ở `v1.0.20`.
3. **Phát hiện khoa học quan trọng về Grad-CAM & Bộ lọc mặt nạ phổi**:
   - Với `IQ-B1` (`Bengin case (55).jpg`) và `IQ-B2` (`Bengin case (114).jpg`), bản đồ nhiệt tập trung bên trong nhu mô phổi → ứng dụng vẽ đầy đủ viền phổi xanh lá và khoanh đúng 1 vùng nghi ngờ (`[189, 137, 31, 59]`, `CAM max = 0,84` và `[180, 286, 66, 36]`, `CAM max = 0,74`).
   - Với `IQ-M1` (`Malignant case (10).jpg`) và `IQ-M2` (`Malignant case (536).jpg`), dù mô hình phân loại đúng `1,000`, bản đồ nhiệt Grad-CAM lại tập trung ở **viền ngoài thành ngực** — dấu hiệu đặc trưng của hiện tượng **shortcut learning** khi huấn luyện chỉ bằng nhãn cấp ảnh trên bộ dữ liệu IQ-OTH/NCCD. Bộ lọc mặt nạ phổi của ứng dụng đã hoạt động đúng mục đích: phát hiện vùng chú ý nằm ngoài phổi và chủ động không vẽ khung sai chỗ (*"Vùng chú ý của mô hình không nằm trong phổi: không vẽ để tránh khoanh sai chỗ"*).
   - Nhận định này là minh chứng thực nghiệm rất thuyết phục cho lý do cần đánh giá ngoài phân phối trên **LIDC-IDRI** (PHẦN 3–5) và nhấn mạnh khuyến cáo chỉ dùng AI hỗ trợ tham khảo, không thay thế bác sĩ.

---

## 2. Kết quả kiểm thử ngoài tập (6 ảnh LIDC-IDRI) trên `v1.0.21` (PHẦN 4)

- **Nguồn dữ liệu**: 6 lát cắt DICOM chuyển đổi sang PNG 512×512 RGB (cửa sổ phổi chuẩn `WL = -600 HU`, `WW = 1500 HU`) từ 4 chuỗi CT của bộ **LIDC-IDRI** (TCIA, hoàn toàn ngoài tập huấn luyện IQ-OTH/NCCD).
- **Nhãn chuẩn (Ground Truth)**: Chẩn đoán xác định bằng mô bệnh học/lâm sàng (`tcia-diagnosis-data-2012-04-20.xls`: mã `1` = Benign, mã `2` = Malignant) kết hợp đường viền đồng thuận của **4/4 bác sĩ X-quang** trong XML LIDC-IDRI; 2 lát Bình thường cách mọi nốt tối thiểu `57,5 mm` và `72,5 mm`.

| Mã | Phiên bản | Tệp LIDC-IDRI | Nhãn bác sĩ (GT) | Dự đoán app | Điểm 3 lớp `[B, M, N]` | Đúng/Sai | Số vùng | Thời gian (ms) | ZERO_CAM |
|---|---|---|---|---|---|---|---:|---:|---|
| `LIDC-AT1` | `v1.0.21` | `LIDC-AT-0191-z47.png` (u 30,01 mm phổi phải) | Malignant | **Malignant** | `[0.000001, 0.999999, 0.000000]` | **Đúng** | 0 | 1955 | **Không (`PASS`)** |
| `LIDC-AT2` | `v1.0.21` | `LIDC-AT-0242-z41.png` (u 23,96 mm phổi trái) | Malignant | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Đúng** | 0 | 2047 | **Không (`PASS`)** |
| `LIDC-LT1` | `v1.0.21` | `LIDC-LT-0183-z25.png` (nốt 17,10 mm phổi phải) | Benign | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Sai** | 0 | 1893 | **Không (`PASS`)** |
| `LIDC-LT2` | `v1.0.21` | `LIDC-LT-0187-z21.png` (nốt 22,53 mm phổi trái) | Benign | **Malignant** | `[0.000000, 1.000000, 0.000000]` | **Sai** | 0 | 1814 | **Không (`PASS`)** |
| `LIDC-BT1` | `v1.0.21` | `LIDC-BT-0242-z68.png` (không nốt, ≥57,5 mm) | Normal | **Malignant** | `[0.000000, 0.999997, 0.000003]` | **Sai** | **2** | 2180 | **Không (`PASS`)** |
| `LIDC-BT2` | `v1.0.21` | `LIDC-BT-0242-z74.png` (không nốt, ≥72,5 mm) | Normal | **Malignant** | `[0.000000, 0.999997, 0.000002]` | **Sai** | **2** | 2167 | **Không (`PASS`)** |

### Chi tiết tọa độ vùng nghi ngờ, thành phần độ trễ & ảnh chụp (LIDC-IDRI)

| Mã | ViT (ms) | Fusion (ms) | Grad-CAM (ms) | Tổng (ms) | Tọa độ `[x, y, w, h]` & CAM max | Ảnh chụp đã lưu |
|---|---:|---:|---:|---:|---|---|
| `LIDC-AT1` | 292 | 1167 | 459 | 1955 | Không vẽ (đỉnh CAM ở rìa thành ngực trái; khối u thật phổi phải chỉ có ánh vàng-xanh nhẹ) | `LIDC-AT1_goc.png`, `LIDC-AT1_gradcam.png` |
| `LIDC-AT2` | 293 | 1156 | 578 | 2047 | Không vẽ (điểm nóng đỏ/vàng ở hai rìa thành ngực ngoài) | `LIDC-AT2_goc.png`, `LIDC-AT2_gradcam.png` |
| `LIDC-LT1` | 281 | 1157 | 437 | 1893 | Không vẽ (điểm nóng ngoài mặt nạ phổi; bỏ qua chụp Grad-CAM theo quy ước khi `0` vùng) | `LIDC-LT1_goc.png` |
| `LIDC-LT2` | 292 | 1161 | 337 | 1814 | Không vẽ (điểm nóng ngoài mặt nạ phổi; bỏ qua chụp Grad-CAM theo quy ước khi `0` vùng) | `LIDC-LT2_goc.png` |
| `LIDC-BT1` | 299 | 1158 | 692 | 2180 | **Vùng #1**: `[155, 248, 40, 47]`, `CAM max=0.66`, `1000 px (0.38%)`, `CAM TB=0.56`<br>**Vùng #2**: `[301, 256, 43, 41]`, `CAM max=0.54`, `820 px (0.31%)`, `CAM TB=0.51` | `LIDC-BT1_goc.png`, `LIDC-BT1_gradcam.png`, `LIDC-BT1_vung.png` |
| `LIDC-BT2` | 288 | 1160 | 703 | 2167 | **Vùng #1**: `[192, 239, 86, 116]`, `CAM max=0.90`, `4361 px (1.66%)`, `CAM TB=0.64`<br>**Vùng #2**: `[290, 228, 104, 134]`, `CAM max=0.86`, `6945 px (2.65%)`, `CAM TB=0.66` | `LIDC-BT2_goc.png`, `LIDC-BT2_gradcam.png`, `LIDC-BT2_vung.png` |

### Trích nguyên văn logcat `LungCtPipeline` — 6 ảnh LIDC-IDRI (`v1.0.21`)

```text
12-08 15:50:25.714  1684   317 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796719819172_LIDC-AT-0191-z47.png, origSize=512x512, pred=Malignant, Benign=0,000001, Malignant=0,999999, Normal=0,000000, vitLatency=292ms, fusionLatency=1167ms, gradcamLatency=459ms, total=1955ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:55:04.963  1684  1767 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796720093434_LIDC-AT-0242-z41.png, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=293ms, fusionLatency=1156ms, gradcamLatency=578ms, total=2047ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:56:43.669  1684  2998 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796720195198_LIDC-LT-0183-z25.png, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=281ms, fusionLatency=1157ms, gradcamLatency=437ms, total=1893ms, gradcamStatus=PASS, suspiciousCount=0
12-08 15:59:23.106  1684  3534 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796720355080_LIDC-LT-0187-z21.png, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=1,000000, Normal=0,000000, vitLatency=292ms, fusionLatency=1161ms, gradcamLatency=337ms, total=1814ms, gradcamStatus=PASS, suspiciousCount=0
12-08 16:00:34.925  1684  3942 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796720426901_LIDC-BT-0242-z68.png, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=0,999997, Normal=0,000003, vitLatency=299ms, fusionLatency=1158ms, gradcamLatency=692ms, total=2180ms, gradcamStatus=PASS, suspiciousCount=2
12-08 16:01:24.477  1684  4226 I LungCtPipeline: [INFERENCE_RUN] model=20261122T082142_409115Z_GRADCAM_LOGITS, source=ct_1796720479818_LIDC-BT-0242-z74.png, origSize=512x512, pred=Malignant, Benign=0,000000, Malignant=0,999997, Normal=0,000002, vitLatency=288ms, fusionLatency=1160ms, gradcamLatency=703ms, total=2167ms, gradcamStatus=PASS, suspiciousCount=2
```

### Nhận xét ngắn, trung thực (PHẦN 4 — kiểm thử ngoài tập LIDC-IDRI)

1. **Hiệu năng kỹ thuật On-Device ổn định**: Cả **6/6 ảnh LIDC** đều chạy hoàn toàn trên điện thoại Xiaomi trong **`1,81 – 2,18 giây/ảnh`** (trung bình `2,01 s`) và **6/6 đạt `gradcamStatus = PASS`** (0% `ZERO_CAM`), không lỗi crash hay tràn bộ nhớ.
2. **Độ chính xác phân loại ngoài tập giảm mạnh do lệch miền dữ liệu (Domain Shift)**:
   - Mô hình dự đoán **6/6 ảnh LIDC đều là `Malignant`** (`score ≥ 0,999997`) → chỉ khớp nhãn bác sĩ **2/6 ảnh** (đúng 2 ca Ác tính; sai 2 ca Lành tính `LIDC-LT1`, `LIDC-LT2` và sai 2 ca Bình thường `LIDC-BT1`, `LIDC-BT2`).
   - Nguyên nhân khách quan: mô hình gốc chỉ được huấn luyện trên duy nhất bộ IQ-OTH/NCCD (ảnh JPG mất cân bằng lớp, ~51% là `Malignant`, cửa sổ và nguồn máy chụp đồng nhất từ Siemens SOMATOM). Khi chuyển sang ảnh DICOM LIDC-IDRI (máy chụp khác, độ dày lát `2,5 mm`, cửa sổ phổi chuẩn `WL=-600 / WW=1500`, vòng FOV nền đen tròn rõ nét), phân phối cường độ pixel thay đổi hoàn toàn khiến bộ phân loại sụp về lớp đa số `Malignant`. Riêng `LIDC-LT1` (`0183`) và `LIDC-LT2` (`0187`) còn là các ca lành tính có hình thái nốt lớn (`17–22 mm`) khiến chính 4 bác sĩ X-quang cũng chấm điểm nghi ngờ ác tính `4,25/5` trước khi sinh thiết.
3. **Phát hiện quan trọng từ bản đồ nhiệt Grad-CAM và vùng nghi ngờ**:
   - Trên cả 4 ảnh có nốt thật (`AT1`, `AT2`, `LT1`, `LT2`), đỉnh Grad-CAM đều rơi ra rìa ngoài thành ngực (hiện tượng **shortcut learning** tương tự `IQ-M1`, `IQ-M2`), nên bộ lọc mặt nạ phổi của app không vẽ khung sai chỗ (`0` vùng).
   - Ngược lại, trên 2 lát cắt bình thường (`LIDC-BT1`, `LIDC-BT2`), app khoanh **2 vùng nghi ngờ** đối xứng hai bên phổi — thực chất là **hai vùng mạch máu rốn phổi bình thường** sáng rõ trên lát cắt giữa ngực. Điều này khẳng định rõ ràng bằng thực nghiệm: *mô hình chưa đủ khả năng tổng quát hóa ngoài miền dữ liệu và khung nghi ngờ chỉ là vùng chú ý tham khảo, không phải khẳng định tổn thương ác tính*.
   - Chi tiết gán phổi trái/phải và đối chiếu với đường viền bác sĩ trên cả 12 ảnh được trình bày định lượng ở Mục 3 bên dưới.

---

## 3. Phân tích vị trí phổi trái/phải & Đối chiếu đường viền bác sĩ trên 12 ảnh (PHẦN 5)

- **Script tự động**: `tests/kiem_thu_tong_quat_hoa/phan_tich_vung.py` (tái lập thuật toán Otsu + flood fill tương đồng `taoMaskPhoi` trong `LungCtPipelineModule.kt`; toàn bộ 12/12 ảnh tách sạch 2 thành phần lá phổi riêng biệt `two_components`).
- **Quy ước giải phẫu CT**: nửa **trái ảnh** là **phổi phải** của bệnh nhân (`R`); nửa **phải ảnh** là **phổi trái** của bệnh nhân (`L`).
- **Dữ liệu JSON chi tiết**: `tests/kiem_thu_tong_quat_hoa/phan_tich_vung.json`.
- **Ghi chú bắt buộc về IQ-OTH/NCCD**: Bộ dữ liệu IQ-OTH/NCCD chỉ cung cấp nhãn ở mức lát cắt/ca bệnh, **không có tọa độ hay mặt nạ khối u**, do đó không đánh giá trúng/lệch vị trí trên 6 ảnh IQ.

### Bảng tổng hợp đầy đủ 12 ảnh (Phân loại + Phổi trái/phải + Đối chiếu bác sĩ)

| Mã | Nguồn | Nhãn BS (GT) | App dự đoán | Đúng/Sai nhãn | Số vùng app | Vị trí vùng nghi ngờ (quy ước CT) | Đối chiếu đường viền 4 BS (IoU / Tâm) | Ảnh đối chiếu |
|---|---|---|---|---|---:|---|---|---|
| `IQ-B1` | IQ (`test`) | Benign | Benign | **Đúng** | 1 | **Vùng 1: phổi phải** | Không đánh giá trúng/lệch *(IQ không có tọa độ u)* | `IQ-B1_doichieu.png` |
| `IQ-B2` | IQ (`val`) | Benign | Benign | **Đúng** | 1 | **Vùng 1: phổi phải** | Không đánh giá trúng/lệch *(IQ không có tọa độ u)* | `IQ-B2_doichieu.png` |
| `IQ-M1` | IQ (`test`) | Malignant | Malignant | **Đúng** | 0 | Không có vùng nghi ngờ | Không đánh giá trúng/lệch *(IQ không có tọa độ u)* | `IQ-M1_doichieu.png` |
| `IQ-M2` | IQ (`test`) | Malignant | Malignant | **Đúng** | 0 | Không có vùng nghi ngờ | Không đánh giá trúng/lệch *(IQ không có tọa độ u)* | `IQ-M2_doichieu.png` |
| `IQ-N1` | IQ (`test`) | Normal | Normal | **Đúng** | 0 | Không có vùng nghi ngờ | Không đánh giá trúng/lệch *(IQ không có tọa độ u)* | `IQ-N1_doichieu.png` |
| `IQ-N2` | IQ (`test`) | Normal | Normal | **Đúng** | 0 | Không có vùng nghi ngờ | Không đánh giá trúng/lệch *(IQ không có tọa độ u)* | `IQ-N2_doichieu.png` |
| `LIDC-AT1` | LIDC-IDRI | Malignant *(u phổi phải)* | Malignant | **Đúng** | 0 | Không có vùng nghi ngờ | **LỆCH** — Không khoanh vùng (`IoU=0.000`; nốt BS ở **phổi phải**) | `LIDC-AT1_doichieu.png` |
| `LIDC-AT2` | LIDC-IDRI | Malignant *(u phổi trái)* | Malignant | **Đúng** | 0 | Không có vùng nghi ngờ | **LỆCH** — Không khoanh vùng (`IoU=0.000`; nốt BS ở **phổi trái**) | `LIDC-AT2_doichieu.png` |
| `LIDC-LT1` | LIDC-IDRI | Benign *(nốt phổi phải)* | Malignant | **Sai** | 0 | Không có vùng nghi ngờ | **LỆCH** — Không khoanh vùng (`IoU=0.000`; nốt BS ở **phổi phải**) | `LIDC-LT1_doichieu.png` |
| `LIDC-LT2` | LIDC-IDRI | Benign *(nốt phổi trái)* | Malignant | **Sai** | 0 | Không có vùng nghi ngờ | **LỆCH** — Không khoanh vùng (`IoU=0.000`; nốt BS ở **phổi trái**) | `LIDC-LT2_doichieu.png` |
| `LIDC-BT1` | LIDC-IDRI | Normal *(không nốt)* | Malignant | **Sai** | 2 | **Vùng 1: phổi phải; Vùng 2: phổi trái** *(cả hai phổi)* | **LỆCH** — Dương tính giả (2 vùng rốn phổi/mạch máu bình thường) | `LIDC-BT1_doichieu.png` |
| `LIDC-BT2` | LIDC-IDRI | Normal *(không nốt)* | Malignant | **Sai** | 2 | **Vùng 1: phổi phải; Vùng 2: phổi trái** *(cả hai phổi)* | **LỆCH** — Dương tính giả (2 vùng rốn phổi/mạch máu bình thường) | `LIDC-BT2_doichieu.png` |

### Trả lời trực tiếp câu hỏi của Giảng viên hướng dẫn

> **Câu hỏi**: *"App khoanh 2 vùng nghi ngờ thì cả 2 đều là ung thư hay sao? Vùng nằm ở phổi trái, phải hay cả hai?"*

1. **Không — khi app khoanh 2 vùng nghi ngờ, KHÔNG có nghĩa cả 2 vùng đều là khối u ung thư.**
   - Về bản chất thuật toán, ứng dụng chỉ tách các thành phần liên thông có giá trị Grad-CAM $\ge 50\%$ so với đỉnh bản đồ nhiệt nằm bên trong mặt nạ phổi. Do đó, mỗi khung chỉ biểu thị **một vùng ảnh đóng góp nhiều vào quyết định của mô hình AI** (mang tính giải thích/tham khảo), **không phải phát hiện khối u đã được xác nhận lâm sàng** (mô hình cũng được huấn luyện bằng nhãn cấp lát cắt, không huấn luyện định vị khối u/object detection).
   - **Minh chứng thực tế rõ nhất**: trên `LIDC-BT1` (`z68`) và `LIDC-BT2` (`z74`) — hai lát cắt bình thường cách mọi nốt $\ge 57,5\text{ mm}$ — app vẫn khoanh **2 vùng nghi ngờ** đối xứng hai bên; đối chiếu giải phẫu cho thấy cả 2 khung đều nằm ngay trên **mạch máu rốn phổi bình thường** (dương tính giả do lệch miền dữ liệu).
2. **Về vị trí phổi trái / phổi phải** (theo quy ước CT: trái ảnh = phổi phải, phải ảnh = phổi trái):
   - Trên các ảnh IQ có vùng khoanh (`IQ-B1`, `IQ-B2`): mỗi ảnh có 1 vùng đều nằm ở **phổi phải**.
   - Trên các ảnh LIDC có 2 vùng khoanh (`LIDC-BT1`, `LIDC-BT2`): các vùng nằm ở **cả hai lá phổi** (`Vùng 1: phổi phải`, `Vùng 2: phổi trái`).
3. **Về mức độ chính xác vị trí so với đường viền đồng thuận 4 bác sĩ LIDC-IDRI**:
   - Trên cả **4/4 lát có nốt thật** (`LIDC-AT1`, `LIDC-AT2`, `LIDC-LT1`, `LIDC-LT2`): **0/4 TRÚNG nốt (`IoU = 0,000`)** vì đỉnh Grad-CAM của mô hình bị lệch ra thành ngực ngoài (**shortcut learning**) và bị bộ lọc mặt nạ phổi chặn vẽ.
   - Kết luận trung thực cho khóa luận: **kỹ thuật triển khai On-Device trên Android hoạt động chính xác 100% theo mô hình gốc** (`158/158` ảnh validation IQ khớp Colab, `0% ZERO_CAM` sau khi chuyển sang pre-softmax logits), nhưng **bản thân trọng số mô hình huấn luyện đơn nguồn trên IQ-OTH/NCCD chưa đủ khả năng tổng quát hóa ngoài miền dữ liệu và chưa thay thế được định vị khối u của bác sĩ**.
