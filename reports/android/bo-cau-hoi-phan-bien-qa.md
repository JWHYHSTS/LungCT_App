# BỘ CÂU HỎI PHẢN BIỆN HỘI ĐỒNG & HƯỚNG TRẢ LỜI (Q&A)

- **Đề tài**: Phát triển ứng dụng chẩn đoán ung thư phổi trên thiết bị di động (**LungCT** — Android On-Device Edge AI)
- **Sinh viên**: Dương Hải Đăng — MSSV: `49.01.103.020`
- **Nguyên tắc trả lời**: Ngắn gọn (30–60 giây/câu), thẳng thắn, bám sát số liệu đo kiểm thực tế, tuyệt đối không nói quá phạm vi lâm sàng.

---

## NHÓM 1: KIẾN TRÚC ON-DEVICE EDGE AI & CHUYỂN ĐỔI MÔ HÌNH

### Câu 1. Tại sao em chạy AI hoàn toàn trên điện thoại (On-Device) thay vì gửi ảnh CT lên Server/API cho nhẹ máy?
**Hướng trả lời**:
- Có 3 lý do cốt lõi gắn với bối cảnh y tế tại Việt Nam:
  1. **Quyền riêng tư dữ liệu y tế (PHI)**: Ảnh CT là dữ liệu nhạy cảm; chạy 100% On-Device đảm bảo ảnh lát cắt gốc không bao giờ rời khỏi thiết bị bệnh viện/bác sĩ.
  2. **Khả năng hoạt động khi mất mạng (Offline-First)**: Ở tuyến y tế cơ sở hoặc phòng chụp có sóng yếu, bác sĩ vẫn chạy suy luận và xem giải thích trực quan bình thường.
  3. **Không tốn chi phí máy chủ GPU duy trì**: Phù hợp mô hình triển khai thực tế ở quy mô nhỏ mà vẫn đạt độ trễ warm chỉ **1,81–2,18 giây/ảnh** trên thiết bị tầm trung Snapdragon 7+ Gen 2.

### Câu 2. Tại sao phải dùng song song 2 runtime là ONNX Runtime (cho ViT) và LiteRT/TFLite (cho Fusion) mà không gom về 1 runtime duy nhất?
**Hướng trả lời**:
- Do mô hình gốc Adaptive AACNN-ViT có hai nhánh xuất phát từ hai hệ sinh thái khác nhau: nhánh **ViT-Base** dùng khối Transformer (chuyển sang **ONNX** bảo toàn cấu trúc Multi-Head Self-Attention và thứ tự tensor NCHW với độ chính xác tuyệt đối), trong khi nhánh **CNN + Adaptive Fusion** được xây dựng trên Keras/TensorFlow nên chuyển sang **LiteRT/TFLite** giữ nguyên các tầng tích chập và kích hoạt cuối `conv5_block3_out`.
- Thực nghiệm đối chiếu toàn bộ **158/158 ảnh tập validation IQ-OTH/NCCD** chứng minh cặp runtime song hành này đạt **100% khớp nhãn** so với Google Colab gốc, sai số trung bình chỉ $9,96 \times 10^{-5}$ ($\max |\Delta \text{score}| = 5,35 \times 10^{-3}$).

### Câu 3. Làm sao em đảm bảo kết quả trên Android khớp số học với bản huấn luyện Python trên Google Colab?
**Hướng trả lời**:
- Ban đầu, dùng hàm `Bitmap.createScaledBitmap` mặc định của Android gây lệch pixel so với `Pillow` (`NEAREST`), dẫn đến lệch điểm số.
- Em đã cài đặt trực tiếp thuật toán **Pillow Nearest Resample** khớp công thức nguồn `Geometry.c` trong `LungCtPipelineModule.kt`, cố định thứ tự lớp `[0: Benign, 1: Malignant, 2: Normal]` và kiểm chứng tự động trên 158 ảnh validation (`parity_val158.json`): khớp **158/158 nhãn (100%)**, độ chính xác bảo toàn đúng **96,84%** (153/158) như Colab gốc.

### Câu 4. Tại sao dung lượng APK lên đến ~585 MB và RAM đỉnh gần 1 GB? Có gây tràn bộ nhớ (OOM) không?
**Hướng trả lời**:
- Vì đề tài yêu cầu **bảo toàn nguyên vẹn trọng số FP32** của mô hình lai (ViT-Base ~343 MB + Fusion ~110 MB + Grad-CAM tail ~9,2 MB) và đóng gói `STORED` không nén trong APK để nạp trực tiếp nhanh hơn.
- Để chống OOM khi xử lý đa lát cắt, em đã triển khai tối ưu **MEM-01**: gọi `bitmap.recycle()` ngay sau khi trích pixel, khóa tuần tự `inferenceLock` chống cấp phát tensor song song, và tự cắt tỉa bộ nhớ đệm `gradcam_cache`.
- Đo thực tế bằng `dumpsys meminfo` trên Xiaomi Redmi Note 12 Turbo (8/12 GB RAM): RAM khởi động chỉ **137,1 MiB PSS** và RAM đỉnh ngay sau suy luận đầy đủ + Grad-CAM là **975,4 MiB PSS (< 1 GB)**, hoạt động ổn định không OOM. Hướng giảm APK xuống < 150 MB (lượng tử hóa FP16/INT8 QAT) đã được đề xuất trong Chương 5.

---

## NHÓM 2: GRAD-CAM, "VÙNG ẢNH HƯỞNG CAO" & DOMAIN SHIFT / SHORTCUT LEARNING

### Câu 5. TFLite/LiteRT không hỗ trợ Autograd như PyTorch — em làm thế nào tính được Grad-CAM hoàn toàn trên Android?
**Hướng trả lời**:
- Em tách phần đuôi phân loại sau tầng `conv5_block3_out` ($16 \times 16 \times 2048$) thành một mô hình phụ rất nhẹ `gradcam_tail.tflite` (9,2 MB) và trích xuất 2 ma trận trọng số tuyến tính $W_1, W_0$ vào `gradcam_weights.bin` (4,7 MB).
- Trên điện thoại, tầng Native tính đạo hàm bằng **sai phân trung tâm** ($\epsilon = 10^{-3}$) trên 256 chiều vector đặc trưng `cnn_tok` qua `gradcam_tail.tflite`, sau đó lan truyền ngược giải tích qua $W_1, W_0$ và đạo hàm ReLU để thu trọng số kênh $\alpha_k$, rồi tổ hợp tuyến tính tạo bản đồ nhiệt $16 \times 16$, nội suy lên $512 \times 512$ và ánh xạ bảng màu Jet LUT 256 — hoàn toàn không cần Autograd và chỉ tốn ~570 ms.

### Câu 6. Lỗi `ZERO_CAM` là gì và em đã giải quyết như thế nào?
**Hướng trả lời**:
- Ở phiên bản cũ (`v1.0.20`), `gradcam_tail.tflite` xuất xác suất **sau Softmax**. Khi mô hình tự tin tuyệt đối (`score = 1,000000`), độ dốc của hàm Softmax bão hòa về `0`, khiến sai phân trung tâm trả về `0` trên cả **6/6 ảnh kiểm thử** (`ZERO_CAM`).
- Em đã xuất lại `gradcam_tail.tflite` theo đầu ra **pre-softmax logits** (giữ nguyên xác suất sau softmax với sai số `0.00e+00`). Kết quả kiểm chứng: trên Python khớp 3/3 mẫu (`max_diff ≤ 0,0012`), và trên điện thoại thật **10/10 ảnh (100%)** đều đạt `gradcamStatus = PASS`, triệt tiêu hoàn toàn `ZERO_CAM`.

### Câu 7. Tại sao em đổi tên "Vùng nghi ngờ" thành "Vùng ảnh hưởng cao"? Khung màu cam có phải là vị trí khối u/nốt phổi không?
**Hướng trả lời**:
- **Không phải vị trí khối u.** Mô hình Adaptive AACNN-ViT là mô hình **phân loại cấp lát cắt (image-level classification)**, không phải mô hình phát hiện hay phân đoạn nốt phổi (như YOLO/U-Net).
- Vì vậy, **Grad-CAM và khung Vùng ảnh hưởng cao (`CAM ≥ 50%`) chỉ cho biết vùng ảnh mà mô hình dựa vào nhiều nhất khi đưa ra dự đoán**, giúp bác sĩ tự kiểm tra xem mô hình có đang nhìn vào vùng nhu mô hợp lý hay đang học nhầm chi tiết ngoài lề — **tuyệt đối không dùng để định vị tổn thương lâm sàng**. Việc đổi tên sang **"Vùng ảnh hưởng cao"** giúp truyền đạt chính xác bản chất toán học và tránh hiểu lầm y khoa.

### Câu 8. Tại sao khi kiểm thử trên 6 ảnh LIDC-IDRI ngoài tập, độ chính xác chỉ đạt 2/6 và Grad-CAM đạt IoU = 0,000 so với 4 bác sĩ? Đây có phải là lỗi của ứng dụng không?
**Hướng trả lời**:
- **Không phải lỗi của ứng dụng Android** — vì cùng trọng số đó trên 158 ảnh tập validation IQ-OTH/NCCD, ứng dụng khớp **100% với bản Colab gốc (96,84%)**.
- Kết quả trên LIDC-IDRI phản ánh trung thực 2 hiện tượng kinh điển của học sâu y khoa trên **bộ trọng số gốc**:
  1. **Domain Shift (Lệch miền dữ liệu)**: Mô hình gốc chỉ huấn luyện đơn nguồn trên IQ-OTH/NCCD (ảnh JPG một dòng máy, ~51% lớp Malignant); khi gặp ảnh DICOM LIDC-IDRI chuẩn hóa cửa sổ phổi `WL=-600/WW=1500` khác độ tương phản và khung FOV, mô hình dự đoán thiên lệch toàn bộ 6/6 về lớp Malignant.
  2. **Shortcut Learning (Học đường tắt)**: Trên 4 lát LIDC có nốt thật, đỉnh Grad-CAM lệch ra thành ngực ngoài phổi (bộ lọc mặt nạ phổi Otsu + Flood Fill đã làm đúng vai trò an toàn là chặn không vẽ khung sai); trên 2 lát bình thường, Grad-CAM chú ý vào mạch máu rốn phổi hai bên.
- Phát hiện này chứng minh giá trị của việc tích hợp **Grad-CAM trực tiếp trên thiết bị**: nhờ có nó mà bác sĩ nhìn ra ngay khi nào mô hình đang dựa vào vùng bất hợp lý, thay vì tin mù quáng vào con số xác suất `100%`.

---

## NHÓM 3: BẢO MẬT Y TẾ, SQLCIPHER, KEYSTORE & QUY TẮC FIRESTORE

### Câu 9. Dữ liệu bệnh nhân lưu trên điện thoại được bảo vệ như thế nào nếu bị mất máy hoặc kẻ xấu dùng ADB trích xuất?
**Hướng trả lời**:
- Hệ thống áp dụng bảo vệ đa lớp theo hướng dẫn OWASP MASVS:
  1. **Mã hóa CSDL cấp trang bằng SQLCipher 4.6.1** (AES-256-CBC + HMAC-SHA512): kiểm thử bằng lệnh `strings` trên tệp `.db` trả về `0` byte văn bản rõ.
  2. **Quản lý khóa hai tầng trong phần cứng TEE**: Passphrase 256-bit của SQLCipher được bọc bằng khóa AES-256-GCM trong **Android Keystore**; kiểm chứng `KeyInfo` thực tế trên Xiaomi xác nhận `insideSecureHardware=true, securityLevel=TRUSTED_ENVIRONMENT`.
  3. **Bịt kín 5 lỗ hổng thực tế (`S-01`, `S-02`, `S-03`, `S-05`, `S-09`)**: khóa sao lưu `.encrypted.bak` thay cho `.plaintext.bak` (`S-05`), tắt `android:allowBackup="false"` chống `adb backup` (`S-09`), gỡ quyền `SYSTEM_ALERT_WINDOW` trên bản Release (`S-03`), xóa mật khẩu mặc định (`S-02`), và cô lập dữ liệu cục bộ theo `ownerId`.

### Câu 10. Làm thế nào đảm bảo Bác sĩ A không thể đọc hoặc sửa hồ sơ bệnh nhân của Bác sĩ B trên Cloud Firestore?
**Hướng trả lời**:
- Em triển khai quy tắc bảo mật phía máy chủ trong `infra/firebase/firestore.rules` (**`S-01`**): cả hai collection `/patients/{patientId}` và `/cases/{caseId}` đều bắt buộc `isActiveDoctor()` (`userDocExists() && role == 'doctor' && status == 'active'`) và `doctorId == request.auth.uid` cho cả `read`, `create`, `update`, đồng thời chặn đổi `doctorId` sang người khác.
- Bộ quy tắc này đã vượt qua **15/15 kịch bản kiểm thử tự động trên Firebase Firestore Emulator** (với 5 vai trò/trạng thái) và đã được **Publish chính thức lên dự án `lungct1`**, xác nhận đồng bộ thực tế không lỗi trên điện thoại.

### Câu 11. Quản trị viên (Admin) có xem được tên bệnh nhân hay hình ảnh CT không?
**Hướng trả lời**:
- **Không.** Theo quy tắc nghiệp vụ ẩn danh `BR-OWN-03`, giao diện Quản trị viên chỉ duyệt/khóa tài khoản bác sĩ, xem nhật ký thao tác quản trị (`auditLogs` lưu trên Firestore) và xem các con số thống kê tổng hợp (tổng bác sĩ, tổng ca, phân bố 3 lớp) mà **không hiển thị danh tính bệnh nhân và không truy cập ảnh CT**.

### Câu 12. Tại sao bản APK bàn giao vẫn để `applicationId = com.anonymous.mobile` và dùng `debug.keystore`?
**Hướng trả lời**:
- Đây là quyết định kỹ thuật có chủ đích đã được lập hồ sơ **`ADR-S04`** (`docs/security/ADR_S04_applicationId_signing.md`) tuân thủ quy định bảo toàn nâng cấp của đề tài:
  1. Giữ khả năng nâng cấp tại chỗ (`adb install -r`) mà không mất kho SQLCipher & khóa TEE trên máy thực nghiệm;
  2. Khớp tuyệt đối với `google-services.json` của dự án Firebase `lungct1`;
  3. Cho phép Hội đồng tái build `./gradlew assembleRelease` từ mã nguồn sạch mà không cần mật khẩu khóa ký cá nhân.
- Hồ sơ `ADR-S04` cũng ghi rõ 4 bước chuyển đổi bắt buộc sang định danh riêng + khóa `.jks` / Play App Signing nếu đưa lên Google Play hoặc triển khai tại bệnh viện.

---

## NHÓM 4: KIẾN TRÚC OFFLINE-FIRST, ĐỒNG BỘ, PDF & FCM

### Câu 13. Cơ chế đồng bộ Offline-First xử lý xung đột (conflict) như thế nào nếu sửa dữ liệu khi mất mạng?
**Hướng trả lời**:
- Mọi thao tác tạo/sửa bệnh nhân hoặc ca bệnh khi ngoại tuyến đều ghi ngay vào SQLCipher với trạng thái `syncState = 'pending'` (hàng đợi Outbox) và ưu tiên giữ bản nháp cục bộ (`AUTH-08`).
- Khi `expo-network` báo có mạng trở lại, `SyncEngine` thực hiện **Push trước → Pull sau** theo nguyên tắc kiểm tra dấu thời gian `updatedAt`: bản ghi mới hơn thắng, và các bản nháp cục bộ chưa đồng bộ không bị ghi đè mất bởi dữ liệu cũ từ đám mây.

### Câu 14. Tại sao trên điện thoại vẫn có thông báo đẩy (FCM) dù đang dùng gói Firebase Spark miễn phí? Còn Firebase Cloud Storage thì sao?
**Hướng trả lời**:
- **Firebase Cloud Messaging (FCM)** được Google cung cấp miễn phí hoàn toàn trên gói **Spark** (không cần Cloud Functions trả phí nếu gửi qua Firebase Console hoặc kênh thông báo cục bộ Android 13 `lungct_clinical_alerts` kết hợp đồng bộ FCM Device Token 142 ký tự lên Firestore).
- Riêng **Firebase Cloud Storage** từ chính sách mới của Google yêu cầu nâng cấp gói **Blaze** có thẻ thanh toán quốc tế mới khởi tạo được bucket mặc định. Vì toàn bộ suy luận AI và tạo PDF đã hoạt động 100% cục bộ trên máy, em giữ Cloud Storage ở phạm vi mở rộng sao lưu tệp ảnh/PDF khi nâng cấp hạ tầng Blaze.

### Câu 15. Khi một ca bệnh có nhiều lát cắt CT (ví dụ 5 lát gồm cả Bình thường, Lành tính và Ác tính), ứng dụng tổng hợp kết luận ca bệnh theo quy tắc nào?
**Hướng trả lời**:
- Ứng dụng áp dụng **nguyên tắc ưu tiên nguy cơ cao nhất (`Malignant > Benign > Normal`)** trong `CaseRepository` và `ExportPdfScreen`: chỉ cần có ít nhất 1 lát cắt phân loại Ác tính, trạng thái tổng hợp toàn ca và phiếu PDF sẽ ưu tiên cảnh báo mức Ác tính để tránh bỏ sót (false negative) cho bác sĩ; đồng thời phiếu PDF vẫn in chi tiết từng lát cắt để bác sĩ đối chiếu toàn bộ.

---

## NHÓM 5: KIỂM THỬ, HẠN CHẾ & HƯỚNG PHÁT TRIỂN

### Câu 16. Hệ thống đã được kiểm thử ở những mức độ nào?
**Hướng trả lời**:
- Đầy đủ 4 tầng kiểm thử độc lập, tách bạch rõ ràng phạm vi:
  1. **Kiểm tra tĩnh**: `TypeScript` (0 lỗi), `ESLint` (0 lỗi, 0 cảnh báo).
  2. **Kiểm thử tự động**: **21/21 test suites, 183/183 tests Jest PASS (100%)** và **15/15 ca kiểm thử Firestore Rules Emulator PASS (100%)**.
  3. **Kiểm chứng số học mô hình**: Đối chiếu **158/158 ảnh validation IQ-OTH/NCCD** khớp 100% với Google Colab gốc.
  4. **Thực nghiệm trên phần cứng thật**: Đo độ trễ, RAM đỉnh (`975,4 MiB PSS`), `KeyInfo` TEE, Grad-CAM pre-softmax, PDF đa lát cắt, Offline→Online Sync và kiểm thử tổng quát hóa 12 ảnh thật (6 IQ + 6 LIDC-IDRI) trên **Xiaomi Redmi Note 12 Turbo**.

### Câu 17. Ảnh CT trong thư mục sandbox của ứng dụng có được mã hóa từng tệp không?
**Hướng trả lời**:
- Em trả lời trung thực: toàn bộ siêu dữ liệu bệnh nhân, ca bệnh, điểm AI, ghi chú bác sĩ và nhật ký đã được mã hóa AES-256 cấp trang trong **SQLCipher**; còn các tệp ảnh CT `.jpg` hiện lưu trong thư mục riêng tư `/data/user/0/com.anonymous.mobile/files/` được bảo vệ bằng cơ chế cô lập UID sandbox của Android/Linux kết hợp tắt `allowBackup=false`, chưa mã hóa từng tệp ảnh riêng lẻ để giữ tốc độ giải mã Bitmap nhanh. Mã hóa từng tệp ảnh bằng `EncryptedFile` (hoặc AES-256-GCM streaming) là hướng nâng cấp trực tiếp cho phiên bản bệnh viện.

### Câu 18. Nếu có thêm thời gian, em ưu tiên cải tiến điều gì nhất để đưa ứng dụng vào sử dụng thực tế?
**Hướng trả lời**:
- Ưu tiên số 1 là **giải quyết bài toán dữ liệu & mô hình AI**: huấn luyện lại trên tập CT đa trung tâm đã chuẩn hóa thang Hounsfield (kết hợp IQ-OTH/NCCD, LIDC-IDRI, LUNA16) và chuyển từ phân loại cấp lát cắt sang bài toán **phát hiện/phân đoạn nốt phổi 2D/3D** để khắc phục Domain Shift và Shortcut Learning.
- Ưu tiên số 2 là **lượng tử hóa FP16/INT8 kết hợp NPU/GPU delegate** để giảm dung lượng APK từ ~585 MB xuống dưới 150 MB và rút thời gian suy luận xuống dưới 500 ms, cùng với hỗ trợ đọc trực tiếp định dạng **DICOM** chuẩn bệnh viện.
