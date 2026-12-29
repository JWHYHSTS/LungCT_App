# BÁO CÁO KHÓA LUẬN TỐT NGHIỆP

## ĐỀ TÀI: PHÁT TRIỂN ỨNG DỤNG CHẨN ĐOÁN UNG THƯ PHỔI TRÊN THIẾT BỊ DI ĐỘNG

> **Thông tin khóa luận**:
> - **Cơ quan đào tạo**: Bộ Giáo dục và Đào tạo – Trường Đại học Sư phạm Thành phố Hồ Chí Minh – Khoa Công nghệ Thông tin.
> - **Ngành đào tạo**: Sư phạm Tin học (Khóa 49, Niên khóa 2026 – 2027).
> - **Sinh viên thực hiện**: **DƯƠNG HẢI ĐĂNG** — MSSV: **49.01.103.020**.
> - **Giảng viên hướng dẫn**: **ThS. TRỊNH HUY HOÀNG**.
> - **Tình trạng văn bản**: **Bản thảo khóa luận hiện hành (Working Draft)** — Soạn thảo theo cấu trúc 5 chương chuẩn của Đề cương chi tiết đã duyệt, tập trung phân hệ Android và mô hình On-Device Edge AI kết hợp dịch vụ đám mây Firebase.
> - **Cam kết dữ liệu**: 100% dữ liệu thực nghiệm sử dụng bộ dữ liệu công khai ẩn danh (**IQ-OTH/NCCD** cho kiểm chứng trong phân phối và **LIDC-IDRI / TCIA** cho kiểm thử tổng quát hóa ngoài phân phối) hoặc dữ liệu giả định tổng hợp (synthetic mock data); tuyệt đối không sử dụng dữ liệu bệnh nhân thực tế khi chưa có phê duyệt của Hội đồng Đạo đức Y sinh.

---

## MỤC LỤC TỔNG QUÁT

- [LỜI CẢM ƠN](#lời-cảm-ơn)
- [TÓM TẮT KHÓA LUẬN (ABSTRACT)](#tóm-tắt-khóa-luận-abstract)
- [DANH MỤC TỪ VIẾT TẮT](#danh-mục-từ-viết-tắt)
- [DANH MỤC BẢNG BIỂU VÀ HÌNH VẼ](#danh-mục-bảng-biểu-và-hình-vẽ)
- [MỞ ĐẦU](#mở-đầu)
  - [1. Tính cấp thiết của đề tài / Lý do chọn đề tài](#1-tính-cấp-thiết-của-đề-tài--lý-do-chọn-đề-tài)
  - [2. Mục đích nghiên cứu](#2-mục-đích-nghiên-cứu)
    - [2.1 Mục tiêu chung](#21-mục-tiêu-chung)
    - [2.2 Mục tiêu cụ thể](#22-mục-tiêu-cụ-thể)
  - [3. Phạm vi nghiên cứu](#3-phạm-vi-nghiên-cứu)
    - [3.1 Đối tượng nghiên cứu](#31-đối-tượng-nghiên-cứu)
    - [3.2 Phạm vi nghiên cứu](#32-phạm-vi-nghiên-cứu)
  - [4. Phương pháp nghiên cứu](#4-phương-pháp-nghiên-cứu)
  - [5. Cấu trúc của khóa luận tốt nghiệp](#5-cấu-trúc-của-khóa-luận-tốt-nghiệp)
- [CHƯƠNG 1: TỔNG QUAN TÌNH HÌNH NGHIÊN CỨU](#chương-1-tổng-quan-tình-hình-nghiên-cứu)
  - [1.1 Bài toán chẩn đoán ung thư phổi dựa trên ảnh CT](#11-bài-toán-chẩn-đoán-ung-thư-phổi-dựa-trên-ảnh-ct)
  - [1.2 Các nghiên cứu ứng dụng học sâu trong chẩn đoán ung thư phổi](#12-các-nghiên-cứu-ứng-dụng-học-sâu-trong-chẩn-đoán-ung-thư-phổi)
  - [1.3 Ứng dụng thiết bị di động trong hỗ trợ y tế](#13-ứng-dụng-thiết-bị-di-động-trong-hỗ-trợ-y-tế)
  - [1.4 Các phương án triển khai mô hình học sâu trên ứng dụng di động](#14-các-phương-án-triển-khai-mô-hình-học-sâu-trên-ứng-dụng-di-động)
  - [1.5 Nhận xét và hướng tiếp cận của đề tài](#15-nhận-xét-và-hướng-tiếp-cận-của-đề-tài)
- [CHƯƠNG 2: CƠ SỞ LÝ THUYẾT VÀ NỀN TẢNG CÔNG NGHỆ](#chương-2-cơ-sở-lý-thuyết-và-nền-tảng-công-nghệ)
  - [2.1 Mô hình học sâu phân loại ảnh CT phổi](#21-mô-hình-học-sâu-phân-loại-ảnh-ct-phổi)
  - [2.2 Nền tảng công nghệ phát triển hệ thống](#22-nền-tảng-công-nghệ-phát-triển-hệ-thống)
  - [2.3 Đặc thù triển khai trên hệ điều hành Android](#23-đặc-thù-triển-khai-trên-hệ-điều-hành-android)
- [CHƯƠNG 3: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG](#chương-3-phân-tích-và-thiết-kế-hệ-thống)
  - [3.1 Phân tích yêu cầu](#31-phân-tích-yêu-cầu)
  - [3.2 Mô hình hóa hệ thống](#32-mô-hình-hóa-hệ-thống)
  - [3.3 Thiết kế kiến trúc tổng thể](#33-thiết-kế-kiến-trúc-tổng-thể)
  - [3.4 Thiết kế cơ sở dữ liệu và tầng lưu trữ an toàn](#34-thiết-kế-cơ-sở-dữ-liệu-và-tầng-lưu-trữ-an-toàn)
  - [3.5 Thiết kế giao diện người dùng](#35-thiết-kế-giao-diện-người-dùng)
- [CHƯƠNG 4: CÀI ĐẶT, THỰC NGHIỆM VÀ ĐÁNH GIÁ](#chương-4-cài-đặt-thực-nghiệm-và-đánh-giá)
  - [4.1 Môi trường cài đặt và triển khai](#41-môi-trường-cài-đặt-và-triển-khai)
  - [4.2 Chuyển đổi và tích hợp mô hình trên thiết bị](#42-chuyển-đổi-và-tích-hợp-mô-hình-trên-thiết-bị)
  - [4.3 Cài đặt ứng dụng React Native và các dịch vụ Firebase](#43-cài-đặt-ứng-dụng-react-native-và-các-dịch-vụ-firebase)
  - [4.4 Cấu hình, đóng gói và phát hành ứng dụng Android](#44-cấu-hình-đóng-gói-và-phát-hành-ứng-dụng-android)
  - [4.5 Thực nghiệm và đo lường kết quả](#45-thực-nghiệm-và-đo-lường-kết-quả)
  - [4.6 Đánh giá kết quả và đối sánh phạm vi đề tài](#46-đánh-giá-kết-quả-và-đối-sánh-phạm-vi-đề-tài)
- [CHƯƠNG 5: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN](#chương-5-kết-luận-và-hướng-phát-triển)
  - [5.1 Kết quả đạt được](#51-kết-quả-đạt-được)
  - [5.2 Hạn chế](#52-hạn-chế)
  - [5.3 Hướng phát triển](#53-hướng-phát-triển)
- [TÀI LIỆU THAM KHẢO](#tài-liệu-tham-khảo)

---

## TÓM TẮT KHÓA LUẬN (ABSTRACT)

Ung thư phổi hiện là loại ung thư phổ biến hàng đầu và là nguyên nhân tử vong do ung thư cao nhất trên toàn cầu cũng như tại Việt Nam. Tầm soát định kỳ bằng chụp cắt lớp vi tính liều thấp (LDCT) đã được chứng minh giúp giảm 20% tỷ lệ tử vong. Tuy nhiên, việc đánh giá hàng trăm lát cắt CT trong mỗi ca chụp đặt áp lực quá tải lên các bác sĩ chẩn đoán hình ảnh, đặc biệt tại các cơ sở y tế tuyến dưới.

Khóa luận này nghiên cứu và phát triển **phân hệ Android** trong giải pháp di động toàn diện **LungCT**, hỗ trợ bác sĩ đánh giá phân loại ảnh CT phổi ngay trên điện thoại thông minh. Dựa trên đề cương đã được phê duyệt, đề tài được nâng cấp về mặt kiến trúc: Chuyển đổi mô hình học sâu lai kết hợp giữa mạng nơ-ron tích chập và biến đổi thị giác **AACNN-ViT Adaptive** sang định dạng tối ưu **ONNX Runtime Mobile (FP32)** kết hợp khối **Fusion LiteRT (FP32)**, cho phép **thực thi suy luận phân loại 3 lớp trực tiếp trên thiết bị (On-Device Edge AI) hoàn toàn ngoại tuyến không cần kết nối mạng Internet**.

Về mặt thực nghiệm kỹ thuật, pipeline suy luận phân loại đã chạy thành công trên máy ảo Android Emulator x86_64 API 34 và điện thoại vật lý Xiaomi Redmi Note 12 Turbo (`23049RAD8C`, Snapdragon 7+ Gen 2) với thời gian suy luận kỹ thuật đạt ~1.580 ms trên máy ảo và ~1,81–2,18 giây/ảnh (gồm ViT ONNX ~290 ms, Fusion LiteRT ~1.160 ms và Grad-CAM + phân đoạn phổi ~340–700 ms) trên máy thật (không gọi là độ trễ lâm sàng). Khóa luận xây dựng hoàn chỉnh giao diện theo thiết kế 59 màn hình Figma bằng React Native New Architecture (TypeScript), hiện thực hóa tầng lưu trữ cục bộ mã hóa toàn bộ tệp SQLite cấp trang bằng **SQLCipher 4.6.1** kết hợp **Android Keystore (`NativeCryptoVaultModule.kt`, AES-256-GCM + kiểm chứng phần cứng `KeyInfo` TEE + sao lưu mã hóa `.encrypted.bak` S-05)** và kiểm chứng thuật toán bảo toàn dữ liệu nháp AUTH-08. Đồng thời, ứng dụng đã tích hợp đầy đủ **Firebase Authentication (đăng nhập, đăng ký chờ duyệt, quên mật khẩu, khôi phục phiên ngoại tuyến an toàn)**, **Cloud Firestore & Sync Engine Offline-First (hàng đợi Outbox, phát hiện xung đột, quy tắc cô lập `doctorId == auth.uid` S-01 đạt 15/15 ca kiểm thử Emulator, nhật ký thao tác quản trị Firestore)**, **Firebase Cloud Messaging (`LungCtMessagingService` & `LungCtNotificationsModule` miễn phí trên gói Spark)**, **Pinch-to-Zoom & Ghi chú thủ công của bác sĩ trên lát cắt CT (UI-10)**, **xuất phiếu kết quả PDF-01 nâng cao (`expo-print` & `expo-sharing`, đính kèm ảnh viền phổi – vùng ảnh hưởng cao Grad-CAM, bảng tọa độ giải thích mô hình & độ trễ thực tế)**, đạt **0 lỗi TypeScript**, **0 lỗi / 0 cảnh báo ESLint**, **21/21 test suites với 183/183 tests Jest thành công (100%)**, và đóng gói thành công tệp **`LungCT_v1.0.23_release.apk` (`versionCode 24`, `allowBackup=false`, gỡ `SYSTEM_ALERT_WINDOW`)**. Đặc biệt, khóa luận đã hiện thực hóa thành công thuật toán **Grad-CAM On-Device 100% Native không cần Autograd sử dụng đầu ra pre-softmax logits** (triệt tiêu hoàn toàn lỗi bão hòa `ZERO_CAM` trên 10/10 ảnh thật `v1.0.21`), kiểm chứng tương đương số học **158/158 (100%)** ảnh validation IQ-OTH/NCCD so với Google Colab (`max |Δscore| = 5.35e-3`, độ chính xác `96,84%`), đồng thời thực hiện **kiểm thử tổng quát hóa ngoài tập trên 6 lát cắt DICOM LIDC-IDRI** để đánh giá khách quan hạn chế Domain Shift (`2/6` đúng nhãn) và Shortcut Learning (`0/4` trùng nốt so với đường viền đồng thuận 4 bác sĩ).

---

## DANH MỤC TỪ VIẾT TẮT

| Viết tắt | Thuật ngữ tiếng Anh đầy đủ | Ý nghĩa tiếng Việt |
| :--- | :--- | :--- |
| **AI** | Artificial Intelligence | Trí tuệ nhân tạo |
| **CNN** | Convolutional Neural Network | Mạng nơ-ron tích chập |
| **ViT** | Vision Transformer | Kiến trúc Transformer cho thị giác máy tính |
| **Edge AI** | Edge Artificial Intelligence | Trí tuệ nhân tạo tại biên / trên thiết bị |
| **CT** | Computed Tomography | Chụp cắt lớp vi tính |
| **LDCT** | Low-Dose Computed Tomography | Chụp cắt lớp vi tính liều thấp |
| **Grad-CAM** | Gradient-weighted Class Activation Mapping | Bản đồ kích hoạt lớp có trọng số gradient |
| **DICOM** | Digital Imaging and Communications in Medicine | Tiêu chuẩn hình ảnh và truyền thông y tế số |
| **PHI** | Protected Health Information | Thông tin sức khỏe được bảo vệ |
| **PII** | Personally Identifiable Information | Thông tin định danh cá nhân |
| **AES** | Advanced Encryption Standard | Tiêu chuẩn mã hóa nâng cao |
| **GCM** | Galois/Counter Mode | Chế độ mã hóa có chứng thực toàn vẹn |
| **PBKDF2** | Password-Based Key Derivation Function 2 | Hàm dẫn xuất khóa dựa trên mật khẩu |
| **TEE** | Trusted Execution Environment | Môi trường thực thi tin cậy phần cứng |
| **IoU** | Intersection over Union | Chỉ số giao trên hợp đánh giá mức độ trùng khớp vùng |
| **OOD** | Out-of-Distribution | Dữ liệu ngoài phân phối huấn luyện |
| **FCM** | Firebase Cloud Messaging | Dịch vụ thông báo đẩy đám mây của Firebase |

---

## DANH MỤC BẢNG BIỂU VÀ HÌNH VẼ

### Danh mục Hình vẽ
- **Hình 3.1**: Kiến trúc tổng thể ứng dụng LungCT Android theo mô hình Offline-First Edge AI kết hợp dịch vụ đám mây Firebase (`docs/architecture/exports/hinh_3_1_kien_truc_tong_the_android.png`).
- **Hình 3.2**: Quy trình xử lý ảnh CT On-Device 6 bước từ giải mã, suy luận AACNN-ViT, Grad-CAM Native đến phân đoạn phổi và xuất PDF-01 (`docs/architecture/exports/hinh_3_2_pipeline_ai_gradcam_vung_nghi_ngo.png`).
- **Hình 3.3**: Mô hình bảo mật lưu trữ cục bộ hai tầng (Android Keystore + SQLCipher 4.6.1), đồng bộ Outbox Offline-First và thông báo đẩy FCM (`docs/architecture/exports/hinh_3_3_luu_tru_dong_bo_fcm.png`).
- **Hình 3.4**: Sơ đồ Use Case tổng quát hệ thống LungCT Android phân tách 2 tác nhân Bác sĩ và Quản trị viên (`docs/architecture/exports/hinh_3_4_use_case_tong_quat.png`).
- **Hình 3.5**: Sơ đồ Tuần tự — Luồng suy luận AI On-Device, Grad-CAM pre-softmax không Autograd và phân đoạn phổi ngoại tuyến (`docs/architecture/exports/hinh_3_5_sequence_ai_ondevice.png`).
- **Hình 3.6**: Sơ đồ Tuần tự — Luồng đồng bộ hai chiều Offline-First (Outbox SQLCipher ↔ Cloud Firestore & FCM) (`docs/architecture/exports/hinh_3_6_sequence_sync_offline_first.png`).
- **Hình 3.7**: Sơ đồ Thực thể Liên kết (ERD) hệ thống lưu trữ chuẩn hóa cô lập theo `ownerId` (`docs/architecture/exports/hinh_3_7_erd_luu_tru_du_lieu.png`).
- **Hình 4.1**: Đối chiếu vị trí vùng ảnh hưởng cao (Grad-CAM) trên ảnh `IQ-B1` (`Bengin case (55).jpg`) — phân tách phổi phải/phổi trái theo quy ước CT (`tests/kiem_thu_tong_quat_hoa/screenshots/IQ-B1_doichieu.png`).
- **Hình 4.2**: Đối chiếu đường viền đồng thuận 4 bác sĩ trên `LIDC-AT1` (`LIDC-IDRI-0191`, u 30,01 mm phổi phải) — bộ lọc mặt nạ phổi chặn vẽ khung ngoài phổi (`tests/kiem_thu_tong_quat_hoa/screenshots/LIDC-AT1_doichieu.png`).
- **Hình 4.3**: Đối chiếu đường viền đồng thuận 4 bác sĩ trên `LIDC-AT2` (`LIDC-IDRI-0242`, u 23,96 mm phổi trái) — minh chứng hiện tượng Shortcut Learning (`tests/kiem_thu_tong_quat_hoa/screenshots/LIDC-AT2_doichieu.png`).
- **Hình 4.4**: Đối chiếu dương tính giả trên lát cắt bình thường `LIDC-BT1` (`LIDC-IDRI-0242`, không có nốt) — app khoanh 2 vùng ảnh hưởng cao đối xứng tại mạch máu rốn phổi hai bên (`tests/kiem_thu_tong_quat_hoa/screenshots/LIDC-BT1_doichieu.png`).
- **Hình 4.5**: Thực nghiệm trên Xiaomi (`v1.0.23`) — Phóng to `1.5x`, **Vùng ảnh hưởng cao (Grad-CAM)** tách biệt với ghim ghi chú thủ công bác sĩ `#1/#2` và cảnh báo bảo mật PHI khi chia sẻ lát cắt (`docs/evidence/real_device/v1_0_23/hinh_4_5_zoom_ghim_va_chia_se_phi.png`).
- **Hình 4.6**: Thực nghiệm trên Xiaomi (`v1.0.23`) — Xuất báo cáo PDF đa lát cắt cục bộ cho ca 5 lát cắt `CA-2026-000005` (`1,2 MB`, 3 trang ISO A4) (`docs/evidence/real_device/v1_0_23/hinh_4_6_xuat_pdf_da_lat_cat.png`).
- **Hình 4.7**: Thực nghiệm trên Xiaomi (`v1.0.22`) — Chuyển trạng thái Ngoại tuyến (Local-First) sang Trực tuyến (`Outbox = 0 mục`) trên Cloud Firestore với bộ quy tắc bảo mật `S-01` (`docs/evidence/real_device/v1_0_23/hinh_4_7_dong_bo_offline_online.png`).
- **Hình 4.8**: Thực nghiệm trên Xiaomi (`v1.0.22`) — Kênh thông báo đẩy Firebase Cloud Messaging (`lungct_clinical_alerts`, gói Spark) và hiển thị trên khay thông báo Android 13 (`docs/evidence/real_device/v1_0_23/hinh_4_8_thong_bao_fcm_android.png`).

### Danh mục Bảng biểu
- **Bảng 4.1**: Kết quả đo lường suy luận kỹ thuật AI On-Device trên Máy ảo Android x86_64 API 34.
- **Bảng 4.2**: Tổng hợp 3 trạng thái kiểm chứng độc lập cho tầng lưu trữ SQLCipher.
- **Bảng 4.3**: Phân rã độ trễ phần cứng và mức tiêu thụ RAM thực tế trên Xiaomi Redmi Note 12 Turbo.
- **Bảng 4.4**: Tổng hợp 5 bản vá bảo mật và kiểm chứng Firestore Security Rules Emulator (15/15 PASS).
- **Bảng 4.5**: Đối chiếu tương đương số học giữa Google Colab và On-Device trên toàn bộ 158 ảnh tập Validation IQ-OTH/NCCD.
- **Bảng 4.6**: Đối chứng hiệu quả sửa lỗi bão hòa `ZERO_CAM` giữa `v1.0.20` (post-softmax) và `v1.0.21` (pre-softmax logits).
- **Bảng 4.7**: Tổng hợp kết quả kiểm thử tổng quát hóa 12 ảnh thật trên Xiaomi (6 ảnh IQ-OTH/NCCD + 6 ảnh LIDC-IDRI) kèm gán phổi trái/phải và đối chiếu đường viền 4 bác sĩ.
- **Bảng 4.8**: Đối sánh tổng thể kết quả triển khai phân hệ Android (`v1.0.22`) với Đề cương chi tiết đã duyệt.

---

## MỞ ĐẦU

### 1. Tính cấp thiết của đề tài / Lý do chọn đề tài
Ung thư phổi là loại ung thư có tỷ lệ mắc mới và tử vong hàng đầu thế giới (theo GLOBOCAN 2024 có khoảng 2,6 triệu ca mới và 1,9 triệu ca tử vong). Tại Việt Nam, ung thư phổi đứng thứ hai về số ca mắc (23.085 ca) và đứng đầu về số ca tử vong (21.340 ca). Thử nghiệm sàng lọc quốc gia NLST (Mỹ) đã chứng minh tầm soát bằng ảnh CT liều thấp giúp giảm 20% tỷ lệ tử vong.

Tuy nhiên, mỗi lần chụp ngực tạo ra hàng trăm lát cắt CT, đòi hỏi bác sĩ chẩn đoán hình ảnh phải quan sát kỹ lưỡng từng lát cắt để phát hiện tổn thương nhỏ. Điều này gây quá tải lớn, đặc biệt ở tuyến y tế cơ sở nơi thiếu hụt nhân lực chuyên môn cao. Việc xây dựng ứng dụng hỗ trợ chẩn đoán trên điện thoại thông minh là hướng đi mang tính thời đại nhờ tính cơ động cao.

Đặc biệt, để ứng dụng phát huy hiệu quả tối đa tại Việt Nam, hệ thống không thể phụ thuộc hoàn toàn vào đường truyền mạng Internet của bệnh viện. Do đó, việc nghiên cứu giải pháp **chạy mô hình học sâu trực tiếp trên phần cứng điện thoại Android (On-Device Edge AI)**, hoạt động ngay cả khi mất mạng, đồng thời bảo mật dữ liệu bệnh nhân cục bộ là bài toán vừa có giá trị khoa học vừa có ý nghĩa thực tiễn cấp bách.

### 2. Mục đích nghiên cứu

#### 2.1 Mục tiêu chung
Xây dựng ứng dụng di động phân hệ Android bằng React Native (TypeScript), hỗ trợ bác sĩ đánh giá phân loại ảnh CT phổi của bệnh nhân, thông qua việc **tích hợp mô hình học sâu AACNN-ViT Adaptive chạy trực tiếp trên thiết bị (On-Device AI)** không phụ thuộc Internet, kết hợp giao diện trực quan hóa bản đồ nhiệt Grad-CAM. Đồng thời, kết nối dịch vụ đám mây Firebase phục vụ xác thực người dùng, phân quyền bác sĩ, lưu trữ sao lưu và đồng bộ dữ liệu khi trực tuyến. Sản phẩm được đóng gói bộ cài đặt APK để cài đặt thử nghiệm trên điện thoại Android.

#### 2.2 Mục tiêu cụ thể
1. **Nghiên cứu lý thuyết**: Tổng quan về ung thư phổi, ảnh CT, mô hình lai tích hợp CNN và Vision Transformer (AACNN-ViT Adaptive), cơ chế giải thích mô hình Grad-CAM và các công nghệ AI On-Device trên Android (ONNX Runtime Mobile, Google LiteRT).
2. **Tối ưu và tích hợp mô hình On-Device**: Chuyển đổi và đóng gói mô hình AACNN-ViT Adaptive sang định dạng FP32 di động; xây dựng native pipeline tiền xử lý ảnh chuẩn Pillow Nearest Resample trực tiếp trên Android; nghiên cứu giải pháp Grad-CAM on-device không cần Autograd.
3. **Phân tích và thiết kế hệ thống**: Xây dựng kiến trúc Offline-First Edge AI kết hợp dịch vụ đám mây Firebase; mô hình hóa hệ thống bằng biểu đồ UML; thiết kế tầng lưu trữ cục bộ mã hóa toàn bộ tệp (Repository Pattern, SQLCipher 4.6.1 + Android Keystore AES-256-GCM), cơ chế đồng bộ Outbox/xung đột hai chiều và xử lý chính sách AUTH-08.
4. **Hiện thực hóa phân hệ Android**: Cài đặt các màn hình chuẩn theo hệ thống thiết kế Figma bằng React Native (TypeScript); hoàn thiện phân hệ Bác sĩ và Quản trị viên kết nối Cloud Firestore thật, xuất báo cáo PDF vật lý và đồng bộ ngoại tuyến/trực tuyến.
5. **Thực nghiệm, đóng gói và đo lường kỹ thuật**: Đánh giá độ chính xác phân loại 3 lớp (Normal, Benign, Malignant) trên bộ dữ liệu IQ-OTH/NCCD; đối chứng sai lệch số học giữa Google Colab và Android Native trên toàn bộ 158 ảnh tập validation; kiểm thử tổng quát hóa ngoài tập trên 6 lát cắt DICOM LIDC-IDRI có đường viền đồng thuận 4 bác sĩ; đóng gói tệp APK Release độc lập (`v1.0.22`, `versionCode 23`); kiểm thử tự động (`183/183` Jest tests, `15/15` Firestore Emulator tests) và đo kiểm trên máy ảo Android API 34 và điện thoại thật **Xiaomi Redmi Note 12 Turbo**.

### 3. Phạm vi nghiên cứu

#### 3.1 Đối tượng nghiên cứu
- Ảnh CT phổi dạng lát cắt hai chiều (2D CT slices) và bài toán phân loại đa lớp mức độ tổn thương.
- Mô hình học sâu lai AACNN-ViT Adaptive và kỹ thuật giải thích mô hình Grad-CAM.
- Công nghệ Trí tuệ nhân tạo biên (Edge AI): ONNX Runtime Mobile, Google LiteRT trên hệ điều hành Android.
- Công nghệ phát triển ứng dụng di động đa nền tảng React Native New Architecture (TypeScript) và dịch vụ đám mây Firebase.

#### 3.2 Phạm vi nghiên cứu
- **Dữ liệu**: Bộ dữ liệu ảnh CT phổi công khai **IQ-OTH/NCCD** gồm 1.190 lát cắt phân loại 3 lớp (Normal, Benign, Malignant) ở định dạng JPEG/PNG cho huấn luyện/đối chứng trong phân phối, và bộ dữ liệu công khai **LIDC-IDRI (TCIA)** (chuyển đổi 6 lát cắt DICOM tiêu biểu theo cửa sổ phổi chuẩn `WL = -600 HU, WW = 1500 HU` kèm mặt nạ đồng thuận 4/4 bác sĩ X-quang) cho kiểm thử tổng quát hóa ngoài phân phối (OOD). Khóa luận tập trung phân loại ảnh lát cắt 2D, chưa xử lý khối ảnh CT 3D thể tích đầy đủ.
- **Mô hình**: Kế thừa kiến trúc và trọng số đã huấn luyện của mô hình AACNN-ViT Adaptive, tập trung vào bài toán chuyển đổi mô hình, tối ưu hóa suy luận On-Device và trực quan hóa kết quả trực tiếp trên thiết bị di động (không gọi API máy chủ suy luận hay FastAPI).
- **Nền tảng thực nghiệm**: Phân hệ Android hỗ trợ từ Android 7.0 (`minSdkVersion = 24`) đến Android 16 (`targetSdkVersion = 36`, `compileSdk = 37`). Môi trường đo kiểm: Máy ảo Android Studio Emulator (API 34) và điện thoại Android vật lý đại diện (dự kiến Xiaomi Redmi Note 12 Turbo).
- **Phân định phạm vi chức năng ngoại tuyến và trực tuyến**:
  - *Ngoại tuyến (Offline)*: Tiền xử lý ảnh, suy luận phân loại AI On-Device, hiển thị trạng thái giải thích mô hình (hoặc `MSG-11` khi Grad-CAM ngoại tuyến chưa khả dụng), quản lý hồ sơ bệnh nhân và ca bệnh trên bộ lưu trữ mã hóa SQLCipher cục bộ, ghi nhận thao tác vào hàng đợi Outbox, xuất báo cáo PDF vật lý.
  - *Trực tuyến (Online)*: Đăng nhập/Đăng ký/Quên mật khẩu qua Firebase Authentication, kiểm tra trạng thái phê duyệt tài khoản trên Firestore, đồng bộ hai chiều hàng đợi Outbox (`SyncEngine`), thông báo đẩy **Firebase Cloud Messaging (FCM)** miễn phí trên gói Spark và cập nhật thống kê quản trị viên. (*Firebase Cloud Storage sao lưu tệp ảnh/PDF lên đám mây được định hướng mở rộng khi nâng cấp gói cước Blaze*).
- **Khuyến cáo y khoa**: Kết quả của ứng dụng mang tính chất hỗ trợ tham khảo (Clinical Decision Support), không thay thế kết luận chẩn đoán chính thức của bác sĩ chuyên khoa; hệ thống chưa qua thử nghiệm lâm sàng thực địa trên bệnh nhân thật.

### 4. Phương pháp nghiên cứu
1. **Phương pháp nghiên cứu lý thuyết**: Thu thập, tổng hợp các bài báo khoa học về chẩn đoán ung thư phổi, Vision Transformer, On-Device AI và tài liệu kỹ thuật chính thức của React Native, Android Developers, ONNX Runtime, Google LiteRT.
2. **Phương pháp phân tích - thiết kế hướng đối tượng**: Mô hình hóa hệ thống bằng UML (Use Case, Activity, Sequence, Class/ERD diagram) tuân thủ tiêu chuẩn Clean Architecture.
3. **Phương pháp phát triển phần mềm Agile/Scrum**: Phân chia các chu kỳ lặp (sprints) ngắn, nghiệm thu từng đầu việc bằng mã nguồn, test suite, đóng gói APK và minh chứng thực tế.
4. **Phương pháp thực nghiệm đa môi trường**: Phân tách minh bạch giữa:
   - Môi trường Jest Sandbox: Kiểm chứng logic nghiệp vụ, Firebase Auth/Sync/PDF mocks, thuật toán mã hóa AES-256-GCM và kịch bản biên AUTH-08.
   - Môi trường máy ảo Android Emulator: Đo kiểm thời gian suy luận native, tương tác giao diện và vòng đời lưu trữ SQLCipher qua ADB.
   - Môi trường thiết bị Android vật lý thật: Đo kiểm độ trễ thực tế, bộ nhớ RAM, thao tác Camera/Picker, PDF, Sync và mức độ bảo vệ phần cứng Android Keystore (`KeyInfo`).

### 5. Cấu trúc của khóa luận tốt nghiệp
Khóa luận được kết cấu theo **5 chương chuẩn** của Đề cương chi tiết:
- **Chương 1: Tổng quan tình hình nghiên cứu**: Trình bày bài toán chẩn đoán ung thư phổi trên ảnh CT, các nghiên cứu học sâu liên quan, xu hướng ứng dụng di động trong y tế và so sánh các phương án triển khai mô hình học sâu (Cloud-based vs. Edge AI On-Device).
- **Chương 2: Cơ sở lý thuyết và nền tảng công nghệ**: Trình bày mô hình học sâu AACNN-ViT Adaptive, Grad-CAM, các độ đo đánh giá; nền tảng công nghệ React Native New Architecture (TypeScript), dịch vụ đám mây Firebase; đặc thù triển khai trên hệ điều hành Android (Android Keystore, SQLCipher, ONNX Runtime Android).
- **Chương 3: Phân tích và thiết kế hệ thống**: Đặc tả yêu cầu chức năng/phi chức năng, mô hình hóa use case, thiết kế kiến trúc hệ thống Edge-First, thiết kế cơ sở dữ liệu và tầng lưu trữ mã hóa an toàn, thiết kế cấu trúc dữ liệu Cloud Firestore, thiết kế giao diện người dùng.
- **Chương 4: Cài đặt, thực nghiệm và đánh giá**: Trình bày quá trình cài đặt tầng suy luận On-Device trên Android, kết nối dịch vụ đám mây Firebase (Authentication, Firestore, Storage), hiện thực hóa ứng dụng React Native, đóng gói phát hành APK, kịch bản thực nghiệm đo lường hiệu năng và đánh giá ứng dụng thực tế trên thiết bị Android.
- **Chương 5: Kết luận và hướng phát triển**: Tổng kết các kết quả đạt được của phân hệ Android, các hạn chế còn tồn tại và đề xuất hướng phát triển tiếp theo.

---

## CHƯƠNG 1: TỔNG QUAN TÌNH HÌNH NGHIÊN CỨU

### 1.1 Bài toán chẩn đoán ung thư phổi dựa trên ảnh CT
Trình bày cơ chế tạo ảnh chụp cắt lớp vi tính lồng ngực (Computed Tomography - CT), thang đo độ suy giảm bức xạ Hounsfield (HU) của các mô cơ thể. Phân tích đặc điểm hình thái học của nốt phổi lành tính (bờ nhẵn, viền rõ, vôi hóa trung tâm) và nốt phổi ác tính (bờ đa cung, viền gai, cấu trúc co kéo màng phổi). Nêu bật sự phức tạp của việc phân biệt tổn thương trên các lát cắt độc lập.

### 1.2 Các nghiên cứu ứng dụng học sâu trong chẩn đoán ung thư phổi
Điểm qua các công trình nghiên cứu tiêu biểu:
- Các mô hình dựa trên mạng tích chập CNN truyền thống (AlexNet, VGG, ResNet, DenseNet).
- Ứng dụng mô hình Vision Transformer (ViT) của Dosovitskiy et al. (2020) giúp mô hình hóa mối quan hệ không gian toàn cục.
- Mô hình lai AACNN-ViT Adaptive của Rahman et al. (2026): Kết hợp ưu điểm trích xuất đặc trưng vân cục bộ của CNN với năng lực biểu diễn ngữ cảnh tầm xa của ViT qua cơ chế hợp nhất đặc trưng thích ứng.
- Tập dữ liệu nghiên cứu công khai: LIDC-IDRI, LUNA16 và tập dữ liệu IQ-OTH/NCCD (Iraq).

### 1.3 Ứng dụng thiết bị di động trong hỗ trợ y tế (mHealth)
Khảo sát xu hướng ứng dụng công nghệ di động trong y tế lâm sàng. Bác sĩ cần một công cụ tra cứu, hội chẩn nhanh ngay tại buồng bệnh hoặc phòng phẫu thuật mà không bị giới hạn vào các trạm làm việc (Workstation) cồng kềnh.

### 1.4 Các phương án triển khai mô hình học sâu trên ứng dụng di động
Phân tích và đối chiếu 3 kiến trúc triển khai:
1. **Kiến trúc thuần Đám mây (Cloud Inference)**: Ứng dụng di động chỉ làm giao diện (Thin Client), tải ảnh lên máy chủ GPU xử lý. *Nhược điểm*: Chi phí vận hành máy chủ đắt đỏ, phụ thuộc hoàn toàn vào kết nối mạng, nguy cơ rò rỉ dữ liệu y tế qua đường truyền.
2. **Kiến trúc thuần Biên (Edge AI / On-Device Inference)**: Mô hình được nén và nhúng trực tiếp vào ứng dụng di động, thực thi suy luận bằng CPU/GPU/NPU của điện thoại. *Ưu điểm*: Chạy 100% ngoại tuyến, bảo mật dữ liệu tuyệt đối (dữ liệu ảnh không rời khỏi máy), phản hồi tức thì với độ trễ cố định.
3. **Kiến trúc Lai thích ứng (Hybrid Edge-First - Hướng tiếp cận của đề tài)**: Ưu tiên thực hiện suy luận chẩn đoán sơ bộ ngay trên thiết bị; đồng thời sử dụng máy chủ đám mây để lưu trữ hồ sơ tập trung, đồng bộ dữ liệu và chạy phân tích nâng cao khi người dùng yêu cầu.

### 1.5 Nhận xét và hướng tiếp cận của đề tài
Khóa luận chọn hướng tiếp cận **Kiến trúc Trí tuệ Nhân tạo Biên (On-Device Edge AI kết hợp Dịch vụ Đám mây)**. Đề tài do sinh viên **Dương Hải Đăng** thực hiện, trọng tâm nghiên cứu tập trung vào việc hiện thực hóa suy luận mô hình AACNN-ViT Adaptive bằng native engine trên hệ điều hành Android, đảm bảo ứng dụng vận hành mượt mà, độc lập với kết nối mạng, đồng thời thiết kế tầng bảo vệ dữ liệu hồ sơ bệnh nhân cục bộ đạt chuẩn mật mã học y tế.

---

## CHƯƠNG 2: CƠ SỞ LÝ THUYẾT VÀ NỀN TẢNG CÔNG NGHỆ

### 2.1 Mô hình học sâu phân loại ảnh CT phổi
- **Cấu trúc mạng AACNN-ViT Adaptive**:
  - Khối tích chập tăng cường chú ý (Attention-Augmented CNN): Trích xuất bản đồ đặc trưng cấp thấp và cục bộ của nốt phổi.
  - Khối biến đổi thị giác (Vision Transformer): Chia bản đồ đặc trưng thành các mẩu vá (patches), áp dụng Multi-Head Self-Attention để liên kết ngữ cảnh nhu mô phổi toàn lát cắt.
  - Khối hợp nhất đặc trưng thích ứng (Adaptive Fusion Layer): Tự động điều chỉnh trọng số đóng góp giữa nhánh CNN và nhánh ViT để đưa ra vector phân lớp cuối cùng.
- **Kỹ thuật trực quan hóa Grad-CAM (Gradient-weighted Class Activation Mapping)**: Tính toán đạo hàm của điểm số phân lớp đối với bản đồ đặc trưng cuối cùng để sinh bản đồ nhiệt thể hiện **vùng ảnh hưởng cao** — tức vùng ảnh mà mô hình dựa vào nhiều nhất khi đưa ra dự đoán, giúp bác sĩ tự kiểm tra xem mô hình có nhìn vào vùng hợp lý hay không (không dùng để xác định vị trí tổn thương).
- **Các độ đo đánh giá hiệu năng**: Độ chính xác tổng quát (Accuracy), Độ nhạy (Sensitivity/Recall), Độ đặc hiệu (Specificity), Điểm F1-score và Ma trận nhầm lẫn (Confusion Matrix).

### 2.2 Nền tảng công nghệ phát triển hệ thống
- **React Native New Architecture**: Ứng dụng phiên bản 0.88.0 với engine JavaScript Hermes tối ưu hóa bytecode, Fabric Renderer và Nitro Modules.
- **Ngôn ngữ TypeScript**: Bảo đảm tính chặt chẽ về kiểu dữ liệu (Strict Typing), giảm thiểu tối đa lỗi lúc chạy (Runtime Errors).
- **Hệ sinh thái Firebase**: Firebase Authentication (xác thực và phiên làm việc), Cloud Firestore (đồng bộ hồ sơ ca bệnh, phân quyền), Cloud Storage (lưu trữ sao lưu hồ sơ khi trực tuyến) và Firebase Cloud Messaging (thông báo đẩy).

### 2.3 Đặc thù triển khai trên hệ điều hành Android
- **Cơ chế quản lý khóa phần cứng Android Keystore System**:
  - Lưu trữ khóa mật mã AES-256 an toàn trong vùng thực thi tin cậy phần cứng (TEE/StrongBox Keymaster), ngăn ngừa trích xuất khóa ngay cả khi thiết bị Android bị root.
- **Cơ sở dữ liệu SQLite mã hóa (SQLCipher)**: Mã hóa toàn bộ tệp cơ sở dữ liệu trên đĩa ở cấp độ trang (page-level encryption) bằng AES-256-CBC.
- **Runtime suy luận AI trên Android**:
  - **ONNX Runtime Mobile (v1.24.3)**: Tối ưu hóa tính toán ma trận thông qua thư viện native C++ (x86_64, arm64-v8a).
  - **Google LiteRT / TensorFlow Lite (v1.4.0)**: Hỗ trợ thực thi mô hình phân lớp thích ứng với độ trễ cực thấp.
  - **Android System Image Picker**: Cơ chế cấp quyền truy cập ảnh an toàn (`content://`) không yêu cầu quyền đọc toàn bộ bộ nhớ máy (`READ_MEDIA_IMAGES`), bảo vệ quyền riêng tư theo quy chuẩn Google Play Store.

---

## CHƯƠNG 3: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

### 3.1 Phân tích yêu cầu
- **Yêu cầu chức năng (Functional Requirements)**:
  - Nhóm chức năng Bác sĩ: Đăng nhập/Đăng xuất; Quản lý hồ sơ bệnh nhân (tạo mới, sửa, xóa mềm, khôi phục); Quản lý ca bệnh CT; Phân tích lát cắt CT bằng On-Device AI; Trực quan hóa bản đồ nhiệt Grad-CAM; Xuất phiếu kết quả PDF.
  - Nhóm chức năng Quản trị viên: Quản lý tài khoản người dùng; Phê duyệt/Khóa tài khoản bác sĩ; Xem thống kê hệ thống.
- **Yêu cầu phi chức năng (Non-Functional Requirements)**:
  - Thời gian suy luận On-Device < 1500ms trên điện thoại Android tiêu chuẩn.
  - 100% chức năng chẩn đoán cốt lõi hoạt động bình thường khi không có kết nối mạng (Offline-First).
  - Mã hóa 100% dữ liệu sức khỏe và định danh (PII/PHI) trước khi ghi xuống bộ nhớ cục bộ.
  - Giao diện thân thiện, tuân thủ tiêu chuẩn y tế, hỗ trợ 2 chế độ Sáng/Tối và đa ngôn ngữ (Tiếng Việt / Tiếng Anh).

### 3.2 Mô hình hóa hệ thống
- **Sơ đồ Use Case tổng quát**: Phân định rõ 2 tác nhân chính là **Bác sĩ (Doctor)** (8 nhóm Use Case từ UC-01 đến UC-08) và **Quản trị viên (Administrator)** (5 nhóm Use Case từ UC-09 đến UC-13), tuân thủ nghiêm ngặt ranh giới ẩn danh dữ liệu bệnh nhân `BR-OWN-03` và quy tắc cô lập `doctorId == auth.uid` (`S-01`).

![Hình 3.4 — Sơ đồ Use Case tổng quát hệ thống LungCT Android](../../docs/architecture/exports/hinh_3_4_use_case_tong_quat.png)

*Hình 3.4: Sơ đồ Use Case tổng quát phân tách 2 tác nhân Bác sĩ và Quản trị viên trên kiến trúc Android Offline-First Edge AI + Firebase.*

- **Sơ đồ tuần tự (Sequence Diagram)**:
  - **Luồng phân tích AI On-Device & Grad-CAM ngoại tuyến (Hình 3.5)**: Bác sĩ chọn ảnh CT → Tiền xử lý Pillow Nearest Resample & tái chế `Bitmap` (`MEM-01`) → ONNX Runtime (`vit_cls.onnx`) → LiteRT (`fusion_model.tflite` + `gradcam_tail.tflite` pre-softmax logits) → Otsu/Flood Fill khoanh vùng phổi → Lưu kết quả mã hóa SQLCipher.

![Hình 3.5 — Sơ đồ Tuần tự: Luồng suy luận AI On-Device và Grad-CAM ngoại tuyến](../../docs/architecture/exports/hinh_3_5_sequence_ai_ondevice.png)

*Hình 3.5: Sơ đồ Tuần tự chi tiết luồng suy luận AI On-Device, Grad-CAM pre-softmax không Autograd và lưu trữ mã hóa SQLCipher hoàn toàn ngoại tuyến.*

  - **Luồng đồng bộ hai chiều trực tuyến Offline-First (Hình 3.6)**: Pha ngoại tuyến ghi vào SQLCipher với `syncState = 'pending'` (Outbox); pha trực tuyến `SyncEngine` thực thi Push → Pull qua Cloud Firestore (`S-01`), giải quyết xung đột ưu tiên giữ bản nháp cục bộ (`AUTH-08`) và bắn thông báo Android FCM.

![Hình 3.6 — Sơ đồ Tuần tự: Luồng đồng bộ hai chiều Offline-First và thông báo FCM](../../docs/architecture/exports/hinh_3_6_sequence_sync_offline_first.png)

*Hình 3.6: Sơ đồ Tuần tự luồng đồng bộ dữ liệu hai chiều Offline-First (Outbox SQLCipher ↔ Cloud Firestore) kết hợp thông báo hệ thống FCM.*

- **Sơ đồ lớp và mô hình thực thể liên kết (ERD)**: 6 thực thể cốt lõi chuẩn hóa gồm `AccountEntity`, `PatientEntity`, `CaseEntity`, `CTImageEntity`, `AIPredictionResultEntity`, `DoctorStatsProjection` cùng 4 thực thể mở rộng gồm `ExportedPdfEntity` (`PDF-01`), `SliceAnnotationEntity` (`UI-10`), `DeletedTombstoneEntity` (đồng bộ xóa vĩnh viễn Thùng rác 2 nhóm) và `AIFeedbackEntity` (phản hồi kết quả AI độc lập từng lát cắt) được trình bày chi tiết tại Hình 3.7 (Mục 3.4) và tài liệu `docs/learning/cap-nhat-6-chuc-nang-v1.0.24.md`.

### 3.3 Thiết kế kiến trúc tổng thể
Hệ thống được thiết kế theo mô hình Clean Architecture đa tầng kết hợp **100% On-Device Edge AI** và các dịch vụ đám mây Firebase (xác thực, đồng bộ, thông báo đẩy). Toàn bộ sơ đồ nguồn được quản lý tại `docs/architecture/LungCT_KienTruc.drawio` và `docs/architecture/LungCT_Pipeline.drawio`:

![Hình 3.1 — Kiến trúc tổng thể hệ thống LungCT Android (On-Device Edge AI + Firebase)](../../docs/architecture/exports/hinh_3_1_kien_truc_tong_the_android.png)

*Hình 3.1: Kiến trúc tổng thể ứng dụng LungCT Android theo mô hình Offline-First Edge AI kết hợp dịch vụ đám mây Firebase.*

#### Kiến trúc Pipeline suy luận AI, Grad-CAM không Autograd và Trích xuất vùng ảnh hưởng cao On-Device
Để vận hành toàn bộ chuỗi phân loại và giải thích trực quan ngay trên điện thoại Android không phụ thuộc máy chủ, ứng dụng cài đặt pipeline 6 bước trong tầng Native Kotlin/C++ (`LungCtPipelineModule.kt`):
1. **Giải mã & Tối ưu bộ nhớ (MEM-01)**: Giải mã lát cắt CT 2D (JPG/PNG) trong vùng sandbox, trích mảng pixel gốc và gọi `bitmap.recycle()` ngay lập tức nhằm giảm đỉnh tiêu thụ RAM trước khi chạy mạng học sâu; sử dụng khóa đồng bộ `inferenceLock` chống cấp phát tensor song song khi xử lý đa lát cắt.
2. **Tiền xử lý 2 nhánh chuẩn Pillow Nearest Resample**: Cài đặt trực tiếp thuật toán lấy mẫu Nearest Neighbour khớp tuyệt đối với Pillow (`Geometry.c`), xuất đồng thời tensor ViT `(1, 3, 224, 224)` và tensor CNN `(1, 512, 512, 3)` định dạng Float32.
3. **Suy luận lai Adaptive AACNN-ViT**: Chạy ONNX Runtime Mobile (`vit_cls.onnx`) trích vector CLS 768 chiều, hợp nhất cùng nhánh ResNet50 trong LiteRT (`fusion_model.tflite`, biến thể multi-output từ run `20261122T082142_409115Z`) để xuất đồng thời phân phối xác suất 3 lớp `[0: Benign, 1: Malignant, 2: Normal]` và activation map `conv5_block3_out` ($16 \times 16 \times 2048$).
4. **Grad-CAM giải tích – số học không cần Autograd (Pre-softmax Logits)**: Dùng mô hình đuôi `gradcam_tail.tflite` xuất đầu ra **pre-softmax logits** (`9.206.868 bytes`, SHA-256 `00715b9a...`) tính sai phân trung tâm ($\epsilon = 10^{-3}$) trên 256 chiều `cnn_tok` để tìm vector gradient $\mathbf{v}_{\text{grad}}$ — loại bỏ hoàn toàn hiện tượng bão hòa Softmax (`ZERO_CAM`) ngay cả khi điểm số lớp đạt `1.000000` — sau đó lan truyền ngược qua ma trận trọng số $W_1, W_0$ (`gradcam_weights.bin`) kết hợp đạo hàm ReLU, nội suy song tuyến và ánh xạ bảng màu **Jet LUT 256**.
5. **Phân đoạn phổi (Otsu + Flood Fill) & Trích xuất vùng ảnh hưởng cao**: Tách mặt nạ nhu mô phổi bằng ngưỡng hóa Otsu + Flood Fill biên + phép biến đổi hình thái học (Open/Close) để vẽ viền phổi xanh lá; giao bản đồ nhiệt ($\text{CAM} \ge 50\%$) với mặt nạ phổi để trích xuất các thành phần liên thông (*Connected Components*), vẽ khung bao vùng ảnh hưởng cao và xuất tọa độ định lượng $[x, y, w, h]$, $CAM_{\max}$, diện tích (pixel & tỷ lệ %) nhằm giải thích vùng ảnh mô hình dựa vào nhiều nhất khi dự đoán (không dùng để định vị tổn thương lâm sàng).
6. **Hiển thị đa chế độ, Ghi chú thủ công (UI-10) & Xuất báo cáo PDF-01**: Hỗ trợ 3 chế độ xem di động (`Ảnh gốc` · `Grad-CAM` · `Vùng ảnh hưởng cao`), thao tác Pinch-to-Zoom (1.0x–4.0x), Pan, ghim ghi chú thủ công của bác sĩ tách biệt hoàn toàn với vùng ảnh hưởng cao của mô hình, và xuất báo cáo PDF cục bộ chuẩn lâm sàng.

![Hình 3.2 — Pipeline xử lý ảnh CT, Grad-CAM không Autograd và Trích xuất vùng ảnh hưởng cao On-Device](../../docs/architecture/exports/hinh_3_2_pipeline_ai_gradcam_vung_nghi_ngo.png)

*Hình 3.2: Quy trình xử lý ảnh CT On-Device 6 bước từ giải mã, suy luận AACNN-ViT, Grad-CAM Native đến phân đoạn phổi và xuất PDF-01.*

### 3.4 Thiết kế cơ sở dữ liệu và tầng lưu trữ an toàn

![Hình 3.3 — Kiến trúc bảo mật lưu trữ SQLCipher, đồng bộ Offline-First và thông báo FCM](../../docs/architecture/exports/hinh_3_3_luu_tru_dong_bo_fcm.png)

*Hình 3.3: Mô hình bảo mật lưu trữ cục bộ hai tầng (Android Keystore + SQLCipher 4.6.1), đồng bộ Outbox Offline-First và thông báo đẩy FCM.*

![Hình 3.7 — Sơ đồ Thực thể Liên kết (ERD) hệ thống lưu trữ LungCT](../../docs/architecture/exports/hinh_3_7_erd_luu_tru_du_lieu.png)

*Hình 3.7: Sơ đồ Thực thể Liên kết (ERD) chuẩn hóa 6 thực thể cốt lõi cùng 2 thực thể mở rộng (`ExportedPdfEntity`, `SliceAnnotationEntity`) cô lập theo `ownerId`.*

- **Kiến trúc CSDL SQLite quan hệ kết hợp mã hóa toàn bộ tệp nhị phân cấp trang (SQLCipher Architecture)**:
  - Do yêu cầu bảo toàn dữ liệu y tế, tránh nghẽn RAM khi nạp toàn bộ mảng JSON lớn của AsyncStorage, hệ thống thiết kế cơ sở dữ liệu SQLite quan hệ chuẩn hóa tại đường dẫn cô lập `/data/data/com.anonymous.mobile/databases/lungct_secure_{ownerId}.db`.
  - Hệ thống 4 bảng quan hệ chuẩn:
    - `secure_patients`: Quản lý hồ sơ bệnh nhân, mã định danh, thông tin nhân khẩu và payload mã hóa.
    - `secure_cases`: Quản lý ca bệnh chụp cắt lớp, khóa ngoại `FOREIGN KEY (patient_id) REFERENCES secure_patients(patient_id)`, trạng thái ca, nhận xét và chẩn đoán của bác sĩ.
    - `secure_predictions`: Lưu trữ kết quả phân tích AI cục bộ, điểm số 3 lớp bệnh, phiên bản mô hình và độ trễ suy luận.
    - `secure_metadata`: Ghi nhận trạng thái chuyển dịch dữ liệu (migration status), mốc thời gian và phiên bản CSDL.
- **Cơ chế mã hóa cấp trang nhị phân bằng SQLCipher 4.6.1**:
  - *Mô hình bảo mật*: Sử dụng thư viện `net.zetetic:sqlcipher-android:4.6.1` thay thế SQLite tiêu chuẩn của Android, thực thi mã hóa toàn bộ cấu trúc B-Tree và tệp nhị phân trên đĩa vật lý (Page-level Full Database Encryption) bằng thuật toán 256-bit AES-CBC kết hợp HMAC-SHA512 cho từng trang đĩa 4096 bytes.
  - *Quản lý Passphrase CSDL an toàn qua Android Keystore*: Mật khẩu mở CSDL SQLCipher là chuỗi khóa 256-bit sinh ngẫu nhiên bằng `SecureRandom`. Chuỗi này được mã hóa chứng thực bằng AES-256-GCM qua Master Key được quản lý trong Android Keystore System (`LungCt_Doctor_VaultKey_{ownerId}`) trước khi lưu trữ. Khi ứng dụng khởi động, chỉ khi mở được Master Key từ Keystore thì mới giải mã được passphrase để mở CSDL SQLCipher.
  - *Bảo vệ chống trích xuất vật lý (Root / Forensics Dump)*: Mọi bảng, tên cột và dữ liệu nhạy cảm (kể cả các cột chỉ mục `patient_code`, `full_name`, `phone`, `symptoms`, `doctor_comment`) đều được làm mờ hoàn toàn trong các khối cipher. Dùng công cụ phân tích nhị phân như `strings` quét tệp `.db` hoàn toàn không trích xuất được bất kỳ chuỗi văn bản rõ (plaintext) nào.
- **Dịch vụ chuyển đổi an toàn không làm mất dữ liệu (Zero Data Loss Migration)**:
  - Cơ chế tự động nhận diện header 16 bytes `"SQLite format 3"` của tệp SQLite plaintext cũ.
  - Tự động di chuyển toàn bộ dữ liệu bảng sang tệp SQLCipher mã hóa mới, mã hóa trực tiếp bản sao lưu thành `lungct_secure_{ownerId}.db.encrypted.bak` bằng Android Keystore Master Key và không để lại tệp `.plaintext.bak` trên đĩa (S-05).
  - Cơ chế phục hồi khi gián đoạn (Resume after interruption) và tính Idempotency: chạy lại không gây mất mát hay nhân đôi bản ghi.
- **Cô lập dữ liệu đa người dùng (Multi-Tenancy)**: Khóa lưu trữ cục bộ và tệp SQLite được gắn tiền tố theo mã định danh bác sĩ `lungct_secure_{ownerId}.db` và `@lungct_db/v1/{ownerId}/...`, triệt tiêu hoàn toàn nguy cơ rò rỉ chéo thông tin bệnh án giữa các bác sĩ trên cùng một thiết bị.
- **Mã hóa chứng thực Authenticated Encryption**: Sử dụng chuẩn **AES-256-GCM** với IV 96-bit ngẫu nhiên và Authentication Tag 128-bit chống giả mạo ciphertext, tích hợp trực tiếp qua Android Keystore System.
  - Khi tài khoản bác sĩ bị khóa từ máy chủ trung tâm:
    - Xóa toàn bộ dữ liệu đã đồng bộ (`synced`).
    - **Bảo lưu tuyệt đối dữ liệu nháp chưa gửi (`pending` / `conflict`)**.
    - Áp dụng ngoại lệ toàn vẹn khóa ngoại: Giữ lại bản ghi bệnh nhân gốc (dù đã sync) nếu bệnh nhân đó đang có ca nháp chưa đồng bộ gắn liền, ngăn ngừa lỗi đứt gãy quan hệ dữ liệu.
- **Quy tắc quản lý vòng đời đối tượng và chính sách xóa an toàn (Safe Deletion & Data Lifecycle Policies)**:
  - Để đảm bảo tính pháp lý y khoa (Medico-legal compliance) và tính toàn vẹn dữ liệu lâm sàng, hệ thống thiết lập bộ 6 chính sách vòng đời dữ liệu nhất quán trên cả tầng lưu trữ và giao diện người dùng:
    1. *Chính sách 1A — Giới hạn quyền xóa ảnh CT theo trạng thái ca*: Thao tác xóa lát cắt ảnh CT chỉ được phép thực hiện khi ca bệnh ở trạng thái `DRAFT` (Nháp) trên màn hình Chi tiết ca (`CaseDetailScreen`) và Màn hình chi tiết kết quả AI (`AIImageResultScreen`). Đối với ca đã `COMPLETED` (Hoàn tất) hoặc ca đang trong `Thùng rác`, nút xóa bị ẩn/vô hiệu hóa hoàn toàn nhằm bảo vệ tính nguyên vẹn của hồ sơ bệnh án đã kết luận.
    2. *Chính sách 2A — Xử lý lan truyền khi xóa lát cắt CT*: Khi bác sĩ xác nhận xóa một lát cắt ảnh CT trong ca nháp:
       - Bản ghi ảnh được chuyển trạng thái sang `REMOVED` và tệp ảnh nhị phân vật lý trong sandbox ứng dụng được thu hồi qua `LungCtPipelineModule.deleteLocalFile`.
       - Toàn bộ kết quả phân loại AI gắn liền với lát cắt bị hủy hiệu lực, chuyển sang trạng thái `SUPERSEDED`.
       - Hệ thống tự động tính toán lại điểm số tổng hợp và nhãn của ca (`aiLabelSummary`, `aiScore`, `analyzedCount`, `labelCounts`).
    3. *Chính sách 3A — Quản lý vòng đời và xóa báo cáo PDF (`ExportPdfScreen`)*: Bổ sung thao tác xóa cho từng tệp PDF đã xuất kèm hộp thoại cảnh báo an toàn thông tin nhạy cảm (PHI). Khi xóa:
       - Xóa tệp nhị phân PDF vật lý trong bộ nhớ đệm cache (`cacheDir/Print`) nhằm giải phóng dung lượng thiết bị.
       - Xóa bản ghi lịch sử xuất PDF của ca bệnh.
       - Loại bỏ hoàn toàn bản ghi demo placeholder mẫu (`20/10/2026`).
       - Thông báo minh bạch cho bác sĩ: Các bản sao PDF đã được chia sẻ ra ngoài qua ứng dụng thứ ba (Zalo, Google Drive, Email) độc lập với bộ nhớ ứng dụng và không bị ảnh hưởng.
    4. *Chính sách 4A — Khôi phục ca bệnh và Chế độ chỉ đọc (Read-only Guard)*:
       - Hỗ trợ thao tác khôi phục ca bệnh (`restoreCase`) trực tiếp từ Thùng rác trên màn hình danh sách ca bệnh (`DoctorCasesScreen`).
       - Khi người dùng truy cập ca bệnh đang trong thùng rác, màn hình `CaseDetailScreen` tự động bật chế độ Read-only: hiển thị Banner cảnh báo và vô hiệu hóa các thao tác thay đổi dữ liệu (thêm/xóa ảnh, phân tích AI, hoàn tất ca).
    5. *Chính sách 5A — Lan truyền xóa mềm và khôi phục bệnh nhân (Cascade Soft-Delete / Cascade Restore)*:
       - Khi đưa bệnh nhân vào thùng rác (`trashPatient`): Tầng lưu trữ tự động áp dụng xóa mềm lan truyền (Cascade Soft-Delete) sang toàn bộ các ca bệnh con thuộc bệnh nhân đó.
       - Khi khôi phục bệnh nhân (`restorePatient`): Hệ thống tự động khôi phục lại các ca bệnh con (Cascade Restore) về đúng trạng thái ban đầu (`DRAFT` hoặc `COMPLETED`) mà không làm xáo trộn tiến trình điều trị.
    6. *Chính sách 6A — Mở khóa tài khoản bác sĩ cho Quản trị viên (`AdminAccountDetailScreen`)*:
       - Bổ sung nút "Mở khóa tài khoản" (`btn_unlock`) kèm icon `unlock` khi tài khoản ở trạng thái `locked`.
       - Mở dialog xác nhận, thực thi cập nhật trạng thái `status: 'active'` và xóa bỏ `lockReason` đồng bộ trực tiếp lên Cloud Firestore và ghi nhận nhật ký kiểm toán (Audit Log).

### 3.5 Thiết kế giao diện người dùng
Giao diện ứng dụng được thiết kế bám sát 59 khung thiết kế Figma:
- Thiết lập hệ thống Design Tokens gồm bảng màu y tế, khoảng cách và phông chữ chuẩn.
- Cấu trúc thanh điều hướng Tab Bar 5 mục: Trang chủ (Home), Bệnh nhân (Patients), Ca bệnh (Cases), Thống kê (Stats), Tôi (Profile).
- **Màn hình hiển thị kết quả phân tích AI (`AIImageResultScreen` & `CTImageView`)**:
  - Trực quan hóa 3 chế độ xem chuẩn di động: **Ảnh gốc** — **Grad-CAM** (kèm thanh trượt Opacity 0–100% và thang màu Jet 5 mốc) — **Vùng ảnh hưởng cao** (viền nhu mô phổi xanh lá + khung vùng ảnh hưởng cao Grad-CAM ≥ 50% kèm tọa độ định lượng phục vụ kiểm tra tính hợp lý của mô hình, không định vị tổn thương).
  - Tích hợp công cụ **Pinch-to-Zoom (1.0x–4.0x)**, kéo di chuyển (Pan) có giới hạn biên, chạm đúp phóng to/đặt lại, thanh điều khiển một tay (`−` / `1.0x` / `+`), và tính năng **đánh dấu & ghi chú thủ công của bác sĩ (UI-10)** bằng ghim xanh dương tách biệt hoàn toàn với vùng AI gợi ý, lưu trữ mã hóa theo từng lát cắt.
  - Tổng hợp chẩn đoán ca bệnh đa lát cắt theo nguyên tắc ưu tiên lâm sàng (có $\ge 1$ lát cắt Ác tính sẽ ưu tiên cảnh báo toàn ca ở mức Ác tính).

---

## CHƯƠNG 4: CÀI ĐẶT, THỰC NGHIỆM VÀ ĐÁNH GIÁ

### 4.1 Môi trường cài đặt và triển khai
- **Môi trường phát triển**:
  - Máy tính phát triển: Windows 11 64-bit, Node.js `v22.19.0`, Expo SDK `~58.0.19`, React Native `0.88.0`, TypeScript `~6.0.3`, OpenJDK 17, Android Build Tools `37.0.0`, Android NDK `27.1.12297006`.
- **Môi trường thực nghiệm**:
  - Máy ảo (giai đoạn kiểm chứng MOB-02 & SQLCipher): Android Studio Emulator (`sdk_gphone64_x86_64`, API 34, độ phân giải 1080x2400).
  - Thiết bị vật lý thực nghiệm nghiệm thu tổng thể: Điện thoại Android thật **Xiaomi Redmi Note 12 Turbo** (`3f385c90`, model `23049RAD8C`, Snapdragon 7+ Gen 2, `arm64-v8a`).

### 4.2 Chuyển đổi và tích hợp mô hình trên thiết bị
1. **Chuyển đổi và đóng gói trọng số On-Device FP32**:
   - Đóng gói mô hình lai Adaptive AACNN-ViT (run chính `20261122T082142_409115Z`) sang 2 nhánh chạy song hành trực tiếp trên thiết bị: `vit_cls.onnx` + `vit_cls.onnx.data` (ONNX Runtime Mobile `1.31.1`) và `fusion_model.tflite` + `gradcam_tail.tflite` + `gradcam_weights.bin` chứa ma trận trọng số $W_1, W_0$ (Google LiteRT `1.4.0`).
   - Cố định thứ tự nhãn đầu ra `0: Benign`, `1: Malignant`, `2: Normal` xuyên suốt từ Google Colab (`colab_target.ipynb`) sang Android Native.
2. **Cài đặt Engine suy luận On-Device, Grad-CAM Native & Tối ưu bộ nhớ (MEM-01)**:
   - Cài đặt thuật toán tiền xử lý **Pillow Nearest Resample** chuẩn xác trong `LungCtPipelineModule.kt`, giảm sai số so với Python xuống $\le 9.89 \times 10^{-5}$.
   - Hiện thực hóa **Grad-CAM giải tích – số học không cần Autograd** trên `conv5_block3_out` ($16 \times 16 \times 2048$) kèm bảng màu Jet LUT 256 mức và phát hiện trung thực hiện tượng bão hòa gradient (`ZERO_CAM`).
   - Cài đặt **Phân đoạn phổi (Otsu + Flood Fill + Morphological Open/Close)** và thuật toán trích xuất **Vùng ảnh hưởng cao (Grad-CAM ≥ 50%)** (Connected Components, khung bao $[x, y, w, h]$, $CAM_{\max}$, diện tích) khớp số học với Google Colab Mục 24 & 28.
   - Tối ưu quản lý bộ nhớ đa lát cắt (**MEM-01**): tái chế `Bitmap` gốc ngay sau `getPixels()` và trong khối `finally` của mọi ảnh phủ, đồng bộ hóa luồng bằng `inferenceLock`, tự động cắt tỉa cache `gradcam_cache` và cung cấp API `releaseInferenceMemory()` giải phóng RAM khi rời màn hình.

### 4.3 Cài đặt ứng dụng React Native và các dịch vụ Firebase
1. **Ứng dụng React Native New Architecture & Trải nghiệm lâm sàng**:
   - Hoàn thiện đầy đủ phân hệ Bác sĩ và Quản trị viên (59 màn hình Figma), loại bỏ hoàn toàn các nút giả lập trên giao diện bản phát hành chính thức (Production Polish), hỗ trợ song ngữ Việt–Anh và Sáng/Tối.
   - Nâng cấp `CTImageView` & `AIImageResultScreen`: 3 chế độ xem (`Ảnh gốc` · `Grad-CAM` · `Vùng ảnh hưởng cao`), hỗ trợ **Pinch-to-Zoom (1.0x–4.0x)**, Pan có khóa cuộn dọc, chạm đúp đặt lại, điều khiển một tay và **đánh dấu ghi chú thủ công của bác sĩ (`UI-10`)** lưu trữ mã hóa độc lập theo từng lát cắt.
   - Hiện thực hóa tầng lưu trữ bảo mật `NativeCryptoVaultModule.kt` (SQLCipher 4.6.1 + Android Keystore AES-256-GCM + kiểm chứng phần cứng `KeyInfo` + AUTH-08) và tổng hợp chẩn đoán ca đa lát cắt theo nguyên tắc ưu tiên Ác tính trong `CaseRepository`.
   - Hoàn thiện **Xuất phiếu kết quả y tế cục bộ (`PDF-01`)** qua `expo-print` & `expo-sharing`: tự động mã hóa Base64 Data URI cho toàn bộ ảnh CT gốc, Grad-CAM và ảnh viền phổi – vùng ảnh hưởng cao, kèm bảng tọa độ giải thích mô hình và quy tắc `break-inside: avoid` chống gãy trang khi xuất ca đa lát cắt.
2. **Dịch vụ đám mây Firebase (Authentication, Firestore, SyncEngine & FCM)**:
   - **Firebase Authentication (`firebase ^13.2.0`)**: Đăng nhập, đăng ký bác sĩ chờ duyệt (`pending`), khôi phục mật khẩu qua email và phân quyền chặt từ Firestore (`role: 'doctor' | 'admin'`).
   - **Cloud Firestore & `SyncEngine` Offline-First**: Bảo vệ dữ liệu bằng `infra/firebase/firestore.rules`, hàng đợi Outbox, đồng bộ hai chiều Push → Pull tự động khi `expo-network` có mạng và giao diện `SyncCenterModal`.
   - **Firebase Cloud Messaging (`FCM-01` — Gói Spark miễn phí)**: Cài đặt dịch vụ Native Android `LungCtMessagingService.kt`, cầu nối `LungCtNotificationsModule.kt` (xin quyền `POST_NOTIFICATIONS` trên Android 13+, lấy FCM Device Token thật lưu vào `users/{uid}`) và `fcmService.ts` nhận đẩy từ Firebase Console cùng thông báo hệ thống khi hoàn tất đồng bộ Outbox.
   - *Phân định phạm vi*: Firebase **tuyệt đối không tham gia suy luận AI hay sinh Grad-CAM**. Hạng mục sao lưu tệp ảnh/PDF lên Firebase Cloud Storage được dự kiến mở rộng khi nâng cấp gói cước Blaze.

### 4.4 Cấu hình, đóng gói, tăng cường bảo mật và phát hành ứng dụng Android (`v1.0.22`)
- Thiết lập cấu hình `mobile/android/app/build.gradle` (và bản mẫu tái tạo `mobile/native-templates/android/build.gradle`) với `applicationId = "com.anonymous.mobile"`, `versionCode = 23`, `versionName = "1.0.22"`, `minSdkVersion = 24`, `targetSdkVersion = 36`, `compileSdkVersion = 37`, bật `noCompress 'tflite', 'onnx', 'data', 'bin'` và `useLegacyPackaging = true`, tích hợp `com.google.gms:google-services:4.4.2` + `firebase-bom:33.7.0` + `firebase-messaging`.
- Bổ sung thư viện `net.zetetic:sqlcipher-android:4.6.1@aar`, `androidx.sqlite:sqlite:2.4.0` và nạp `System.loadLibrary("sqlcipher")` trong `MainApplication.kt`.
- Đồng bộ chính xác runtime `com.microsoft.onnxruntime:onnxruntime-android:1.31.1` nhằm giải quyết dứt điểm lỗi liên kết động `UnsatisfiedLinkError: OrtGetApiBase@VERS_1.31.0` do khác biệt phiên bản với `libonnxruntime.so` (1.31.1) nhúng kèm.
- Khắc phục triệt để lỗi giới hạn độ dài đường dẫn 260 ký tự (`MAX_PATH`) của CMake/Ninja trên Windows bằng cách cấu hình `buildStagingDirectory` ngắn (`%TEMP%\lct_cxx\<subproject>`) trong `mobile/android/build.gradle` trước plugin root, đồng thời đồng bộ bản mẫu này sang `mobile/native-templates/android/root-build.gradle`.
- **Triển khai 5 bản vá tăng cường bảo mật & hoàn thiện bản phát hành (`v1.0.21` → `v1.0.22`)**:
  - **S-01 (Firestore Security Rules)**: Siết chặt `infra/firebase/firestore.rules` theo điều kiện cô lập `doctorId == request.auth.uid` trên cả hai collection `patients` và `cases` (chỉ bác sĩ chủ sở hữu đang `active` được đọc/ghi; Quản trị viên chỉ đọc thống kê tổng hợp), đồng thời sửa truy vấn `patients` trong `syncEngine.ts` dùng đúng trường `doctorId`. Kiểm chứng trên **Firebase Firestore Emulator đạt 15/15 ca kiểm thử PASS** (`tests/security/firestore_rules_emulator.test.mjs`) và đã triển khai (Publish) trực tiếp lên dự án Cloud Firestore `lungct1`.
  - **S-02 (Loại bỏ mật khẩu dự phòng mặc định)**: Xóa hoàn toàn fallback `'password123'` trong `authService.ts` và bổ sung unit tests chặn đăng nhập/đăng ký khi thiếu mật khẩu hợp lệ.
  - **S-03 (Gỡ quyền vẽ đè cửa sổ bản Release)**: Loại bỏ `android.permission.SYSTEM_ALERT_WINDOW` khỏi bản Release APK bằng `tools:node="remove"` trong `mobile/android/app/src/release/AndroidManifest.xml` (đồng bộ sang `mobile/native-templates/android/release-AndroidManifest.xml`).
  - **S-05 (Xóa triệt để tệp sao lưu văn bản rõ)**: Cập nhật `NativeCryptoVaultModule.kt` mã hóa trực tiếp bản sao lưu thành `.encrypted.bak` (AES-256-GCM qua Android Keystore) và ghi đè xóa sạch mọi tệp `.plaintext.bak` cũ.
  - **S-09 (Tắt sao lưu ADB/Cloud tự động)**: Đặt `android:allowBackup="false"` trong `AndroidManifest.xml` để ngăn trích xuất dữ liệu y tế qua `adb backup`.
  - **Hoàn thiện giao diện chính thức (`v1.0.22`)**: Loại bỏ toàn bộ thông báo mô phỏng/đang phát triển còn sót, nối trực tiếp Thùng rác (`TrashScreen`) từ tab Tôi, nối Chia sẻ ảnh lát cắt đơn qua `expo-sharing` kèm cảnh báo PHI, lưu/đọc Nhật ký thao tác quản trị (`auditLogs`) trực tiếp trên Cloud Firestore, nối Đổi mật khẩu Quản trị viên qua Firebase Auth, khôi phục phiên ngoại tuyến từ cache an toàn (không lưu mật khẩu), và sử dụng độ trễ suy luận thực tế (`durationMs`) trong phiếu PDF-01 thay cho giá trị cố định.
- Đóng gói thành công bản phát hành độc lập **`mobile/android/app/build/outputs/apk/release/app-release.apk`** **v1.0.23 (`versionCode 24`)** qua `./gradlew assembleRelease` (`BUILD SUCCESSFUL`, 636 tasks; sao lưu bàn giao tại `release/android/LungCT_v1.0.23_release.apk`):
  - **Dung lượng tệp**: `584,824,896` bytes (**557,73 MiB / 584,82 MB**).
  - **Mã băm SHA-256**: `9257362AC9BBD54E2D68FD3961085D6D373EB98B80747018E012824034BBA755`.
  - **Xác minh `aapt2`**: `package='com.anonymous.mobile'`, `versionCode='24'`, `versionName='1.0.23'`, `allowBackup=false`, **0 quyền `SYSTEM_ALERT_WINDOW`**.
  - **Thành phần trọng số AI bên trong APK (`STORED` không nén trong `assets/models/`)**: `vit_cls.onnx` + `vit_cls.onnx.data`, `fusion_model.tflite` (`110,005,844 bytes`, SHA-256 `a5e5f746...`), `gradcam_tail.tflite` pre-softmax logits (`9,206,868 bytes`, SHA-256 `00715b9a...`), `gradcam_weights.bin` (`4,718,592 bytes`), cùng bundle Hermes bytecode `assets/index.android.bundle`, cấu hình Firebase `google-services.json`, dịch vụ đẩy `LungCtMessagingService` và thư viện native cho cả 4 kiến trúc (`arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64`).

### 4.5 Thực nghiệm và đo lường kết quả

#### A. Kết quả kiểm thử tĩnh và kiểm thử tự động (TypeScript, Lint, Jest)
- **Kiểm tra kiểu TypeScript (`npm run typecheck`)**: Đạt **0 lỗi** trên toàn bộ dự án.
- **Kiểm tra bộ unit/integration test (`npm test -- --watchAll=false`)**: Toàn bộ hệ thống vượt qua **21/21 test suites** với **183/183 test cases thành công (100%)** trong môi trường Jest sandbox, bao gồm các ca kiểm thử về chặn mật khẩu mặc định (S-02), Cascade Soft-Delete, Restore Case, tổng hợp ưu tiên Ác tính đa lát cắt, lưu trữ mã hóa ghi chú thủ công của bác sĩ (`multiSliceAndAnnotations.test.ts`), đăng ký thông báo đẩy FCM (`fcmService.test.ts`) và xuất PDF-01 nâng cao.
- **Kiểm thử quy tắc bảo mật Cloud Firestore trên Firebase Emulator thật (`tests/security/firestore_rules_emulator.test.mjs`)**: Vượt qua **15/15 kịch bản bảo mật (100%)** trên 5 vai trò/trạng thái (2 bác sĩ đang hoạt động độc lập, 1 bác sĩ bị khóa, 1 quản trị viên, 1 người dùng chưa đăng nhập), xác nhận cô lập tuyệt đối theo `doctorId == request.auth.uid` (Bảng 4.4).

*Bảng 4.4: Tổng hợp 5 bản vá bảo mật triển khai và kiểm chứng từ `v1.0.21` đến `v1.0.22`.*

| Mã | Hạng mục bảo mật | Giải pháp kỹ thuật đã triển khai | Kết quả kiểm chứng |
| :--- | :--- | :--- | :--- |
| **S-01** | Cô lập dữ liệu Firestore | Siết `firestore.rules` theo `doctorId == auth.uid` cho `patients`/`cases`; sửa query `syncEngine.ts` | **PASS 15/15** trên Emulator & **đã Publish lên `lungct1`** |
| **S-02** | Xóa mật khẩu mặc định | Gỡ fallback `'password123'` trong `authService.ts` | **PASS** 2 unit test mới (`183/183` Jest PASS) |
| **S-03** | Gỡ quyền vẽ đè cửa sổ | Loại `SYSTEM_ALERT_WINDOW` khỏi Release APK (`tools:node="remove"`) | **PASS** (`aapt2 dump badging`: 0 quyền) |
| **S-04** | Định danh gói & Khóa ký | Chốt giữ `com.anonymous.mobile` + khóa ký hiện có cho khóa luận (`docs/security/ADR_S04_applicationId_signing.md`) | **Đã chốt ADR-S04** (bảo toàn nâng cấp `adb install -r` & khóa TEE) |
| **S-05** | Bảo vệ sao lưu SQLCipher | Mã hóa trực tiếp `.encrypted.bak` (AES-256-GCM) & xóa `.plaintext.bak` | **PASS** (đồng bộ cả `android` & `native-templates`) |
| **S-09** | Chặn sao lưu ADB tự động | Thiết lập `android:allowBackup="false"` trong `AndroidManifest.xml` | **PASS** (`aapt2 dump xmltree`: `allowBackup=false`) |
  - Tích hợp dịch vụ mới: `authService.test.ts` (xác thực Firebase & khôi phục mật khẩu), `syncEngine.test.ts` (đồng bộ Outbox & xử lý xung đột), `pdfReportService.test.ts` (kết xuất HTML/PDF đính kèm ảnh vùng ảnh hưởng cao Grad-CAM & bảng tọa độ), `fcmService.test.ts` (FCM Device Token & thông báo hệ thống).
  - Giao diện, điều hướng, i18n, Theme, Dev Audit: `authNavigation.test.tsx`, `doctorTabs.test.tsx`, `doctorDetailScreens.test.tsx`, `adminScreens.test.tsx`, `components.test.tsx`, `theme.test.ts`, `icons.test.ts`, `i18n.test.ts`, `settingsStorage.test.ts`, `sourceAudit.test.ts`.
  - AI & Lưu trữ mã hóa: `onDevicePipeline.test.ts`, `localStorageService.test.ts`, `patientRepository.test.ts`, `caseRepository.test.ts`, `multiSliceAndAnnotations.test.ts`, `sqliteMigration.test.ts`, `sqlcipherVault.test.ts`.
- **Kiểm tra quy chuẩn mã nguồn (`npm run lint`)**: Đạt **0 errors và 0 warnings** trên toàn bộ mã nguồn TypeScript/React Native.
- *Đính chính khoa học về phạm vi kiểm thử*: Kết quả kiểm thử trên Jest được thực thi trong môi trường mô phỏng (Node.js runtime với mock cho Firebase SDK và Native Modules); trên **máy ảo Android qua APK Release**, ta đã kiểm chứng quá trình suy luận On-Device và lưu trữ SQLCipher trên tệp đĩa vật lý. Tuyệt đối không đánh đồng kết quả Jest hay máy ảo với việc đo kiểm trên điện thoại Android vật lý thật.
- *Chính sách bảo vệ*: Đã loại bỏ cơ chế mã hóa dự phòng bằng hash/xor thô sơ; nếu native module chưa sẵn sàng thì hệ thống từ chối lưu và báo lỗi rõ ràng. Lọc `ownerId` bảo đảm cô lập dữ liệu cục bộ kết hợp phân quyền trên `firestore.rules`. Không tự khẳng định phần cứng TEE/StrongBox nếu chưa đo kiểm qua `KeyInfo` trên thiết bị thật.

#### B. Kết quả thực nghiệm suy luận kỹ thuật AI On-Device trên Máy ảo Android x86_64 API 34
Thực nghiệm đo lường thời gian suy luận kỹ thuật trên môi trường giả lập Android Studio Emulator (`sdk_gphone64_x86_64`, Android 14 API 34, CPU x86_64, RAM 2.5 GB) ở chế độ ngoại tuyến hoàn toàn (`svc wifi disable` & `svc data disable`):

- **Mẫu CT đối chứng**: Ảnh chuẩn `Benign/Bengin case (114).jpg` từ bộ dữ liệu IQ-OTH/NCCD, số lần đo: chạy đối chứng độc lập qua 2 phương thức thực thi (chương trình nhị phân Native C++ Runner và ứng dụng Android APK Release).
- **Kết quả đo lường chi tiết**:

| Phương thức thực thi | Thành phần thực thi | Thời gian thực thi | Kết quả dự đoán | Đánh giá kỹ thuật |
| :--- | :--- | :---: | :---: | :--- |
| **1. Native C++ Runner (NDK)** | Tiền xử lý + Nạp Session<br>ViT ONNX (FP32)<br>Fusion LiteRT (FP32)<br>**Tổng thời gian suy luận Native** | ~707 ms<br>804.04 ms<br>1,027.29 ms<br>**1,831.32 ms** | Benign: `0.97285`<br>Malignant: `0.00019`<br>Normal: `0.02696`<br>**Nhãn: Benign** | Khớp chính xác tuyệt đối với kết quả kiểm chứng chuyển đổi FP32 tại MOB-01 (sai số $\le 10^{-7}$). |
| **2. Ứng dụng Android APK UI (`app-release.apk`)** | Tiền xử lý Bitmap Android<br>ViT ONNX Module<br>Fusion LiteRT Module<br>**Tổng độ trễ suy luận trong App** | N/A (Decode trực tiếp)<br>1,475.20 ms<br>104.80 ms<br>**1,580.00 ms** | Benign: **0.97282**<br>Malignant: **0.00029**<br>Normal: **0.02689**<br>**ScoreCard: 0.973 / 0.000 / 0.027** | Sai số $\Delta_{\max} \le 9.89 \times 10^{-5}$ do khác biệt giải mã JPEG giữa Android Bitmap và Pillow. Nhãn dự đoán hoàn toàn đồng nhất. |

*(Lưu ý khoa học: Con số trên là thời gian suy luận kỹ thuật của vi xử lý trên môi trường giả lập máy ảo, tuyệt đối không được gọi là "độ trễ lâm sàng" - clinical latency; hệ thống chưa qua đo kiểm thời gian tác nghiệp lâm sàng với bác sĩ tại bệnh viện).*

#### C. Kiểm nghiệm tính bền vững và Mã hóa CSDL SQLCipher thực tế trên Máy ảo Android
- Đã thực hiện kiểm chứng độ bền vững và tính an toàn mật mã học trên bản build APK Release mới (`app-release.apk`) cài đặt trên máy ảo Android API 34:
  1. **Tích hợp Native SQLCipher 4.6.1**:
     - Module `NativeCryptoVaultModule.kt` tích hợp trực tiếp `net.zetetic.database.sqlcipher.SQLiteDatabase`.
     - Quản lý khóa hai tầng: Khóa Master Key trong Android Keystore (`LungCt_Doctor_VaultKey_<ownerId>`) bảo vệ passphrase 256-bit của SQLCipher; SQLCipher mã hóa toàn bộ trang đĩa bằng AES-256-CBC và HMAC-SHA512.
  2. **Thực nghiệm chuyển đổi an toàn (Zero Data Loss Migration)**:
     - Khởi động ứng dụng, đăng nhập tài khoản bác sĩ (`bs.an@example.com` / `usr-doc-01`).
     - Hệ thống tự động nhận diện kho SQLite cũ và thực hiện chuyển đổi sang SQLCipher. Tệp CSDL mã hóa mới `lungct_secure_usr_doc_01.db` được tạo thành công với kích thước 53.248 bytes.
     - Tệp kho cũ được tự động đổi tên và lưu trữ an toàn thành `lungct_secure_usr_doc_01.db.plaintext.bak` (kích thước 61.440 bytes), đảm bảo không xảy ra rủi ro mất dữ liệu.
  3. **Kiểm tra tính an toàn dữ liệu trên tệp CSDL bằng lệnh `strings`**:
     - Dùng công cụ `strings` quét các chuỗi nhạy cảm trên tệp CSDL SQLite:
       `adb shell "strings /data/data/com.anonymous.mobile/databases/lungct_secure_usr_doc_01.db | grep -iE 'Bui_Duc|Nguyen|Minh|Le_Van'"`
     - **Kết quả: Không tìm thấy các chuỗi được dò trong tệp DB bằng lệnh đã chạy**, phản ánh các trang đĩa đã được SQLCipher mã hóa khối AES-256-CBC.
     - *Cập nhật khắc phục S-05 (`v1.0.21`–`v1.0.22`)*: Tồn đọng tệp sao lưu văn bản rõ `.plaintext.bak` ở đợt kiểm nghiệm máy ảo đầu tiên đã được khắc phục hoàn toàn trong `NativeCryptoVaultModule.kt` bằng cách mã hóa trực tiếp sang `lungct_secure_{ownerId}.db.encrypted.bak` (AES-256-GCM qua Android Keystore) và ghi đè/xóa sạch tệp `.plaintext.bak` cũ.
  4. **Kiểm tra nghiệp vụ UI và bảo vệ tệp ảnh CT trong vùng Sandbox**:
     - Mở danh sách bệnh nhân trên giao diện: Toàn bộ danh sách 7 bệnh nhân (`BN-2026-SQLITE · Bui_Duc_SQLite`, `BN-2026-888 · Le_Van_Sua_Da_Cap_Nhat`, `BN-000126 · Phạm Thị Dung`, v.v.) hiển thị từ CSDL SQLCipher.
     - **Cơ chế bảo vệ ảnh CT trong vùng lưu trữ**: Các tệp ảnh CT lưu tại thư mục nội bộ của ứng dụng (`/data/user/0/com.anonymous.mobile/files/`) **chưa được mã hóa riêng từng tệp**, mà hiện tại được bảo vệ thông qua cơ chế phân quyền bảo mật thư mục sandbox của hệ điều hành Linux/Android (chỉ UID của ứng dụng mới có quyền truy cập).
  5. **Xác thực Vòng đời Đóng/Mở lại Ứng dụng & Phân định phạm vi**:
     - *Trong Jest sandbox*: Đã kiểm thử logic nạp lại từ repository và đọc lại bản ghi sau khi hủy/khởi tạo lại instance.
     - *Trên máy ảo Android qua APK Release*: Đã thực hiện `am force-stop` và `am start` nạp lại giao diện đăng nhập và phiên làm việc; tuy nhiên việc khởi chạy ứng dụng thành công chỉ chứng minh tiến trình nạp được mã nhị phân và khởi tạo CSDL, **chưa được coi là đã kiểm thử lại toàn bộ chuỗi suy luận On-Device AI trên bản build cập nhật này**.
  6. **Bảng tổng hợp 3 trạng thái độc lập (Nguyên tắc trung thực khoa học)**:
     | Nghiệp vụ / Tính năng | 1. Đã viết mã (Code Complete) | 2. Đạt Jest Sandbox (Node.js Mock In-Memory) | 3. Đã kiểm thử trên APK Máy ảo (Real Android SQLCipher on Disk) |
     | :--- | :---: | :---: | :---: |
     | Khởi tạo CSDL SQLite Native (`lungct_secure_*.db`) | Đạt | Đạt | Đạt (Kích thước đĩa 61.440 bytes) |
     | Chuyển đổi dữ liệu cũ sang SQLCipher | Đạt | Đạt (150/150 tests) | Đạt (Di chuyển và tạo tệp `.plaintext.bak`) |
     | Khả năng chạy lại & phục hồi (Resume) | Đạt | Đạt (`sqliteMigration.test.ts`) | Đạt (Không trùng lặp bản ghi) |
     | Thao tác Bệnh nhân (Thêm/Sửa/Thùng rác) | Đạt | Đạt | Đạt (`BN-2026-SQLITE`, tổng 7 BN) |
     | Tạo Ca bệnh & Khóa ngoại liên kết | Đạt | Đạt | Đạt (`CA-2026-000005`, tổng 5 ca) |
     | Nhận xét Bác sĩ có mã hóa an toàn | Đạt | Đạt | Đạt (Ghi chú `Benh_nhan_co_not_mo_phoi_phai`) |
     | Lưu kết quả On-Device AI vào SQLite | Đạt | Đạt | Đạt (`res_1793118243771_jb5ws`, latency 3.744ms) |
     | Vòng đời sau đóng/mở lại app (`am force-stop`) | Đạt | Đạt | Đạt (Đọc lại 100% từ đĩa SQLite) |
     | Mã hóa toàn bộ tệp nhị phân cấp trang (SQLCipher 4.6.1) | Đạt | Đạt (`sqlcipherVault.test.ts`, 145/145 tests) | Đạt (Tệp 53.248 bytes, `strings` ra 0 byte plaintext) |
     | Sao lưu an toàn kho cũ (`.plaintext.bak`) | Đạt | Đạt | Đạt (Tệp backup 61.440 bytes bảo toàn) |

#### D. Kết quả thực nghiệm và Đo kiểm Telemetry trên Thiết bị vật lý thật (Xiaomi Redmi Note 12 Turbo)
- **Thiết bị đo kiểm**: Xiaomi Redmi Note 12 Turbo (`3f385c90`, model `23049RAD8C`, Android 13 API 33, kiến trúc `arm64-v8a`, chip Qualcomm Snapdragon 7+ Gen 2 - 8 nhân Kryo, 8GB/12GB LPDDR5).
- **Trạng thái thực tế**:
  1. Đã cài đặt thành công bản phát hành độc lập **`app-release.apk` v1.0.7 (`versionCode 8`, 544.04 MB)** qua cổng USB bằng lệnh `adb install -r -d`.
  2. Khắc phục triệt để lỗi JNI runtime trên máy thật: Phát hiện lỗi `UnsatisfiedLinkError: OrtGetApiBase` khi bấm chạy suy luận AI do lệch version giữa `onnxruntime-android:1.31.0` và `libonnxruntime.so` (1.31.1). Đã vá hoàn chỉnh bằng `onnxruntime-android:1.31.1` và bọc `catch (e: Throwable)` an toàn trong `LungCtPipelineModule.kt`.
  3. **Đo kiểm Telemetry Suy luận On-Device Edge AI thực tế (Mô hình Adaptive AACNN-ViT)**:
     - Lát cắt CT thực nghiệm: `ct_1794582264887_IMG_1792171739167_1792177341452.jpg` (kích thước gốc 512×512, tỷ lệ 1:1 từ bộ dữ liệu IQ-OTH/NCCD).
     - Kết quả phân loại On-Device: **Ác tính (Malignant)**.
     - Phân bố xác suất 3 lớp nhãn:
       + **Ác tính (Malignant)**: `0.999701` (**99.9701%**)
       + **Lành tính (Benign)**: `0.000153` (**0.0153%**)
       + **Bình thường (Normal)**: `0.000145` (**0.0145%**)
     - Bảng phân rã độ trễ phần cứng thực tế trên Snapdragon 7+ Gen 2:
       | Phân đoạn chuỗi xử lý Native | Thời gian đo đạc thực tế | Ghi chú kỹ thuật |
       | :--- | :--- | :--- |
       | **ViT Feature Extractor (ONNX)** | **`317 ms`** | ONNX Runtime Mobile 1.31.1 trích xuất CLS Token 768 chiều trên CPU đa luồng |
       | **Fusion Classifier (LiteRT/TFLite)** | **`1,146 ms`** | LiteRT 1.4.0 tích hợp đa nhánh CNN và ViT tokens phân loại 3 lớp |
       | **Tổng chuỗi Native End-to-End** | **`2,745 ms`** | Bao gồm nạp ảnh 512×512, Nearest Resampling C++, ViT ONNX, Fusion TFLite và Softmax |
     - Mức tiêu thụ bộ nhớ RAM thực tế (`adb shell dumpsys meminfo com.anonymous.mobile`):
       | Thành phần bộ nhớ | Dung lượng PSS thực tế | Ghi chú phân bổ bộ nhớ |
       | :--- | :--- | :--- |
       | **Native Heap PSS** | **`641.1 MB`** (`641,080 KB`) | Chứa trọng số mô hình ViT ONNX (~343 MB) + Fusion TFLite (~150 MB) và Tensor buffers |
       | **Dalvik / Java Heap PSS** | **`14.1 MB`** (`14,064 KB`) | Tầng mã nguồn React Native / JVM cực kỳ nhẹ và tối ưu |
       | **Graphics / EGL** | **`76.9 MB`** (`76,932 KB`) | Bộ nhớ dựng hình giao diện Native Surface |
       | **TOTAL PSS ĐỈNH** | **`946.2 MB`** (`946,213 KB`) | Hoạt động mượt mà trên thiết bị 8GB/12GB RAM, không bị OOM Killer |
       | **TOTAL RSS** | **`1,075.4 MB`** (`1,075,448 KB`) | Tổng không gian bộ nhớ tiến trình thường trú |
  4. **Kiểm chứng Vòng đời lưu trữ SQLCipher & Mã hóa trên đĩa**:
     - Ca bệnh `CA-2026-000001 • Nguyễn Văn A` sau khi phân tích được cập nhật nhãn `Ác tính`, hoàn tất ca bệnh và bảo toàn 100% dữ liệu điểm số trong cơ sở dữ liệu mã hóa SQLite / SQLCipher on-device.
  5. **Kiểm chứng Xuất Báo cáo Y tế PDF Cục bộ (PDF-01 Nâng cao)**:
     - Biên dịch thành công tệp `BaoCao_CT_CA-2026-000001_vi.pdf` (Dung lượng ~1.2 MB) trực tiếp trên thiết bị bằng `expo-print` hoàn toàn On-Device, không gửi dữ liệu ra máy chủ ngoại vi.
     - Phiếu PDF hiển thị chuẩn y tế: thông tin hành chính ca bệnh, biểu đồ thanh xác suất 3 lớp nhãn, ảnh lát cắt gốc CT, bản đồ nhiệt Grad-CAM, ảnh viền phổi & vùng ảnh hưởng cao (Grad-CAM ≥ 50%), kèm **Bảng tọa độ và chỉ số định lượng vùng ảnh hưởng cao** (Khung `[x, y, w, h]`, Điểm CAM Max, Diện tích pixel và tỷ lệ %) — kèm chú thích rõ ràng rằng Grad-CAM chỉ cho biết vùng ảnh mô hình dựa vào nhiều nhất khi dự đoán để bác sĩ tự kiểm tra tính hợp lý, không dùng để xác định vị trí tổn thương.
     - Ứng dụng xử lý mã hóa Base64 Data URI cho toàn bộ ảnh nhúng vào HTML template, khắc phục triệt để rào cản an ninh WebView Android 11+ (`file:///` URI access), bảo đảm phiếu in kết xuất sắc nét và tương thích tính năng chia sẻ/in trực tiếp (`expo-sharing`).
  6. **Kiểm chứng Kiến trúc Offline-First & Sync Engine với Cloud Firestore**:
     - Trung tâm đồng bộ `SyncCenterModal` nhận diện trạng thái mạng `Trực tuyến`, đẩy ca bệnh và tổng kết phân loại AI lên Firestore thành công, xóa sạch hàng đợi Outbox (0 mục chờ gửi).
  7. **Kiểm chứng Quản trị viên (Admin) & Thống kê Thời gian thực**:
     - Đăng nhập tài khoản Quản trị viên `admin.dang@lungct.vn`, hệ thống nhận diện `role: "admin"` và chuyển sang bảng điều khiển quản trị.
     - Danh sách hiển thị đầy đủ 5 tài khoản Bác sĩ đang hoạt động lấy trực tiếp từ Firestore.
     - Bảng thống kê tổng hợp thời gian thực tổng hợp trực tiếp từ Firestore: 5 bác sĩ hoạt động, 2 ca hoàn tất, 3 ảnh đã phân tích (2 Ác tính, 1 Bình thường), tuân thủ tuyệt đối chuẩn bảo mật ẩn danh PHI.
  8. **Kiểm chứng bản phát hành `v1.0.20` (`versionCode 21`) — `KeyInfo` Phần cứng TEE & Firebase Cloud Messaging (FCM)**:
     - Cài đặt thành công bản `v1.0.20` (`584,809,688 bytes`, SHA-256 `3CABC4A2...B036809`) trực tiếp lên **Xiaomi Redmi Note 12 Turbo (`3f385c90`)**.
     - **Kiểm chứng phần cứng Android Keystore (`KeyInfo` Audit)**: Logcat thực tế ghi nhận `[KEYINFO_AUDIT] model=Xiaomi 23049RAD8C, api=33, keySize=256, insideSecureHardware=true, securityLevel=TRUSTED_ENVIRONMENT`, xác nhận khóa AES-256-GCM bảo vệ passphrase SQLCipher được lưu và thực thi trong phân vùng bảo mật phần cứng **TEE (Trusted Execution Environment)** của chip Snapdragon 7+ Gen 2.
     - **Kiểm chứng Thông báo đẩy FCM (Gói Spark miễn phí)**: Ứng dụng kích hoạt hợp lệ hộp thoại xin quyền thông báo Android 13 (`POST_NOTIFICATIONS`) và thu nhận thành công FCM Device Token thật (`LungCtNotifications: Lay FCM Token thanh cong (do dai=142)`) đồng bộ lên Cloud Firestore.
     - **Mức tiêu thụ RAM khi khởi động bản `v1.0.20`**: `TOTAL PSS = 167.5 MB` (`Native Heap: 30.3 MB`, `Dalvik Heap: 18.5 MB`, `Graphics: 46.1 MB`); giao diện Trang chủ hiển thị badge **`On-Device FP32`** sạch hoàn toàn nhãn mô phỏng.
  9. **Kiểm chứng tổng thể bản phát hành chính thức `v1.0.22` → `v1.0.23` (`versionCode 24`) trên thiết bị thật (16/12/2026)**:
     - **Cài đặt nâng cấp tại chỗ (`adb install -r`)**: Nâng cấp liên tiếp từ `v1.0.21` → `v1.0.22` → `v1.0.23` (`versionCode=24`, `package=com.anonymous.mobile` theo quyết định `ADR-S04`) thành công, bảo toàn nguyên vẹn phiên đăng nhập, kho dữ liệu mã hóa SQLCipher và khóa phần cứng TEE (`[KEYINFO_AUDIT] model=Xiaomi 23049RAD8C, api=33, keySize=256, insideSecureHardware=true, securityLevel=TRUSTED_ENVIRONMENT`), đồng thời thu nhận FCM Device Token hợp lệ (`do dai=142`).
     - **Đo kiểm RAM đỉnh (`adb shell dumpsys meminfo com.anonymous.mobile`) & suy luận thực tế trên `v1.0.22`**:
       + *Trạng thái khởi động tĩnh (Login)*: `TOTAL PSS = 140,382 KB` (**137,1 MiB / 140,4 MB**), `TOTAL RSS = 259,956 KB` (**253,9 MiB**), `Native Heap = 20,7 MB`, `Dalvik Heap = 11,8 MB`, `Graphics = 45,7 MB`.
       + *Trạng thái đỉnh ngay sau suy luận đầy đủ On-Device AI + Grad-CAM Pre-softmax Logits* (lát cắt `ct_sample_benign_case_114.jpg`, lần chạy lạnh đầu phiên gồm nạp mô hình: `vitLatency = 348 ms`, `fusionLatency = 1.167 ms`, `gradcamLatency = 574 ms`, `total = 3.479 ms`, dự đoán `Benign = 0,983813`, `gradcamStatus = PASS`): **`TOTAL PSS ĐỈNH = 998,800 KB` (975,4 MiB / 998,8 MB)**, **`TOTAL RSS = 1,134,216 KB` (1.107,6 MiB / 1.134,2 MB)**, trong đó `Native Heap PSS = 670,1 MB`, `Dalvik Heap PSS = 35,6 MB`, `Graphics = 77,3 MB` — dưới ngưỡng 1 GB PSS, vận hành ổn định không OOM.
     - **Kiểm thử các chức năng hoàn thiện trên giao diện thực tế**:
       + *Thùng rác (`TrashScreen`)*: Mở trực tiếp từ tab **Tôi**, hiển thị ca bệnh đã xóa mềm (`CA-2026-000007 · Đỗ Văn B`) cùng hai thao tác `Khôi phục` và `Xóa vĩnh viễn`.
       + *Phóng to `1.5x`, Ghim ghi chú thủ công & Chia sẻ bảo mật PHI (**Hình 4.5**)*: Xác nhận hiển thị song song khung **Vùng ảnh hưởng cao (Grad-CAM)** (`[x=180, y=286, w=66, h=36]`, `CAM max = 0,74`) với 2 ghim ghi chú thủ công tách biệt của bác sĩ (`#1`, `#2`) và hộp thoại cảnh báo dữ liệu nhạy cảm PHI trước khi chia sẻ lát cắt đơn. *Lưu ý nguyên tắc giải thích AI*: Grad-CAM chỉ cho biết **vùng ảnh hưởng cao** — vùng ảnh mà mô hình dựa vào nhiều nhất khi đưa ra dự đoán để bác sĩ tự kiểm tra xem mô hình có nhìn vào vùng hợp lý hay không, **tuyệt đối không dùng để xác định vị trí tổn thương hay nốt phổi lâm sàng**. Trên bản **`v1.0.23`**, toàn bộ giao diện ứng dụng, thông báo Native và phiếu PDF đã hiển thị đồng nhất thuật ngữ **"Vùng ảnh hưởng cao"**.
       + *Xuất báo cáo PDF đa lát cắt cục bộ (**Hình 4.6**)*: Biên dịch thành công tệp `BaoCao_CT_CA-2026-000005_vi.pdf` (`1,2 MB`, 3 trang ISO A4 cho đủ 5 lát cắt của ca `CA-2026-000005`), hiển thị đúng độ trễ suy luận thực tế (`1515 ms`), tổng hợp ưu tiên `Ác tính`, và hộp thoại hoàn tất hiển thị chuẩn xác dung lượng `(1.2 MB)` trên bản **`v1.0.23`**.
       + *Chuyển trạng thái Ngoại tuyến → Trực tuyến với Firestore Rules `S-01` (**Hình 4.7**)*: Khi tắt Wi-Fi và dữ liệu di động, ứng dụng chuyển sang chế độ **Ngoại tuyến (Local-First)**, giữ nguyên trạng thái mô hình `On-Device FP32` sẵn sàng; khi bật lại kết nối và bấm `Đồng bộ ngay`, hệ thống đồng bộ hai chiều thành công lên Cloud Firestore `lungct1` (`Outbox = 0 mục`, `0` lỗi `PERMISSION_DENIED`).
       + *Kênh thông báo đẩy FCM trên gói Spark (**Hình 4.8**)*: Xác nhận kích hoạt thành công kênh thông báo hệ thống `lungct_clinical_alerts` và hiển thị thông báo thực tế kèm biểu tượng LungCT trên khay thông báo Android 13.

![Hình 4.5 — Phóng to 1.5x, vùng ảnh hưởng cao Grad-CAM, ghim thủ công bác sĩ #1/#2 và cảnh báo chia sẻ PHI trên v1.0.22](../../docs/evidence/real_device/v1_0_23/hinh_4_5_zoom_ghim_va_chia_se_phi.png)

*Hình 4.5: Kiểm chứng trên Xiaomi (`v1.0.23`) — (a) Phóng to `1.5x` hiển thị tách biệt **Vùng ảnh hưởng cao (Grad-CAM)** (chỉ giải thích vùng mô hình dựa vào khi dự đoán, không định vị tổn thương) với ghim ghi chú thủ công `#1/#2` của bác sĩ; (b) Hộp thoại cảnh báo bảo mật PHI khi chia sẻ lát cắt đơn.*

![Hình 4.6 — Xuất báo cáo PDF đa lát cắt cục bộ cho ca 5 lát cắt CA-2026-000005 trên v1.0.23](../../docs/evidence/real_device/v1_0_23/hinh_4_6_xuat_pdf_da_lat_cat.png)

*Hình 4.6: Kiểm chứng trên Xiaomi (`v1.0.23`) — (a) Tệp `BaoCao_CT_CA-2026-000005_vi.pdf` (`1,2 MB`) tạo cục bộ bằng `expo-print` kèm tùy chọn đính kèm Vùng ảnh hưởng cao; (b) Bản xem trước in 3 trang ISO A4 đầy đủ 5 lát cắt kèm độ trễ thực tế.*

![Hình 4.7 — Đồng bộ hai chiều Offline-First từ Ngoại tuyến sang Trực tuyến (Outbox = 0) với Firestore Rules S-01](../../docs/evidence/real_device/v1_0_23/hinh_4_7_dong_bo_offline_online.png)

*Hình 4.7: Kiểm chứng trên Xiaomi (`v1.0.22`) — (a) Trạng thái Ngoại tuyến (Local-First) vẫn giữ `On-Device FP32` sẵn sàng; (b) Trạng thái Trực tuyến đồng bộ thành công với Cloud Firestore `lungct1` sau khi Publish bộ quy tắc `S-01` (`Outbox = 0 mục`).*

![Hình 4.8 — Kênh thông báo đẩy Firebase Cloud Messaging và khay thông báo Android 13 trên v1.0.22](../../docs/evidence/real_device/v1_0_23/hinh_4_8_thong_bao_fcm_android.png)

*Hình 4.8: Kiểm chứng trên Xiaomi (`v1.0.22`) — (a) Xác nhận kích hoạt kênh `lungct_clinical_alerts` và đồng bộ FCM Token (`142` ký tự); (b) Thông báo thực tế hiển thị trên khay thông báo hệ thống Android 13.*

- **Minh chứng thực nghiệm phần cứng**: Toàn bộ ảnh chụp màn hình kiểm chứng đã được thu thập và lưu trữ tại `docs/evidence/real_device/` (gồm cả bộ `docs/evidence/real_device/v1_0_23/` cho phiên bản phát hành `v1.0.22`).

#### E. Kiểm chứng tương đương số học 158 ảnh Validation & Kiểm thử tổng quát hóa ngoài phân phối (IQ-OTH/NCCD & LIDC-IDRI) trên `v1.0.21`
Để đánh giá toàn diện cả **độ trung thực số học của tầng triển khai On-Device** lẫn **năng lực tổng quát hóa thực tế của trọng số mô hình trên dữ liệu ngoài tập huấn luyện**, khóa luận tiến hành 3 thực nghiệm định lượng độc lập:

1. **Đối chiếu tương đương số học trên toàn bộ 158 ảnh tập Validation IQ-OTH/NCCD** (`ai/conversion/evaluate_val158_parity.py` → `ai/conversion/parity_val158.json`):

*Bảng 4.5: Đối chiếu tương đương số học giữa Google Colab (run `20261122T082142_409115Z`) và mô hình On-Device (ONNX + LiteRT) trên 158 ảnh tập Validation IQ-OTH/NCCD.*

| Chỉ tiêu đánh giá | Google Colab (Keras/PyTorch gốc) | On-Device (ViT ONNX + Fusion LiteRT) | Kết luận đối chiếu |
| :--- | :---: | :---: | :--- |
| **Số mẫu đánh giá** | 158 ảnh (chưa dùng huấn luyện) | 158 ảnh (cùng tệp đầu vào) | Tập validation cố định (`manifest 915862cbad18...`) |
| **Tỷ lệ khớp nhãn dự đoán** | Chuẩn đối chứng | **158 / 158 (100,00%)** | Khớp tuyệt đối 100% không sai lệch nhãn nào |
| **Độ chính xác so với nhãn bác sĩ** | **153 / 158 (96,84%)** | **153 / 158 (96,84%)** | Bảo toàn nguyên vẹn độ chính xác mô hình gốc |
| **Sai lệch điểm tuyệt đối lớn nhất ($\max |\Delta \text{score}|$)** | — | **`5,35 × 10⁻³`** ($\le 0,01$) | Đạt chuẩn sai số chuyển đổi FP32 |
| **Sai lệch điểm trung bình ($\text{mean } |\Delta \text{score}|$)** | — | **`9,96 × 10⁻⁵`** | Độ ổn định số học rất cao |

2. **Hiệu quả khắc phục triệt để lỗi bão hòa Grad-CAM (`ZERO_CAM`) bằng đầu ra Pre-softmax Logits**:
   - Trên phiên bản đối chứng `v1.0.20`, `gradcam_tail.tflite` xuất xác suất sau hàm Softmax nên khi mô hình rất tự tin (`score = 1.000000`), đạo hàm tiến về $0$ khiến **6/6 ảnh IQ kiểm thử ban đầu đều rơi vào `ZERO_CAM`**.
   - Sau khi xuất lại `gradcam_tail.tflite` theo đầu ra **pre-softmax logits** (`9.206.868 B`, sai lệch `|softmax(logits) - orig| = 0.00e+00`) ở `v1.0.21`: kiểm chứng Python (`gradcam_parity_report.json`) đạt **3/3 PASS** (`max_diff ≤ 0,0012` kể cả `Malignant score = 1,000000`), và trên điện thoại thật Xiaomi **10/10 ảnh chạy trên `v1.0.21` (4 ảnh IQ Benign/Malignant + 6 ảnh LIDC-IDRI) đều đạt `gradcamStatus = PASS` (0% `ZERO_CAM`)**.

*Bảng 4.6: Đối chứng hiệu quả sửa lỗi bão hòa `ZERO_CAM` trên điện thoại thật Xiaomi Redmi Note 12 Turbo.*

| Mã ảnh | `v1.0.20` (post-softmax) | `v1.0.21` (pre-softmax logits) | Cải thiện thực nghiệm |
| :--- | :--- | :--- | :--- |
| `IQ-B1` (`Bengin case (55)`) | `ZERO_CAM` (0 vùng) | **`PASS`** — 1 vùng `[189, 137, 31, 59]`, `CAM max = 0,84` | Hết `ZERO_CAM`, khoanh đúng vùng chú ý trong phổi phải |
| `IQ-M1` (`Malignant case (10)`) | `ZERO_CAM` (0 vùng) | **`PASS`** (0 vùng do điểm nóng ở thành ngực ngoài) | Hết `ZERO_CAM` dù `score = 1,000`, lộ rõ shortcut learning |
| `IQ-M2` (`Malignant case (536)`) | `ZERO_CAM` (0 vùng) | **`PASS`** (0 vùng do điểm nóng ở thành ngực ngoài) | Hết `ZERO_CAM` dù `score = 1,000`, lộ rõ shortcut learning |

3. **Kiểm thử tổng quát hóa 12 ảnh thật trên Xiaomi (`v1.0.21`), gán phổi trái/phải và đối chiếu đường viền 4 bác sĩ LIDC-IDRI** (`tests/kiem_thu_tong_quat_hoa/ket_qua_kiem_thu.md`, `phan_tich_vung.py`):
   - **Bộ 6 ảnh trong phân phối (IQ-OTH/NCCD)**: 5 ảnh thuộc tập `test` (`IQ-B1`, `IQ-M1`, `IQ-M2`, `IQ-N1`, `IQ-N2`) + 1 ảnh thuộc tập `validation` chưa từng huấn luyện (`IQ-B2`: `Bengin case (114).jpg`).
   - **Bộ 6 ảnh ngoài phân phối (LIDC-IDRI / TCIA)**: trích xuất từ 4 chuỗi CT DICOM (cửa sổ phổi chuẩn `WL = -600 HU, WW = 1500 HU`, kích thước `512×512`) kèm nhãn chẩn đoán mô bệnh học (`tcia-diagnosis-data-2012-04-20.xls`) và mặt nạ đồng thuận **4/4 bác sĩ X-quang** (`LIDC-AT1` u 30,01 mm phổi phải, `LIDC-AT2` u 23,96 mm phổi trái, `LIDC-LT1` nốt lành 17,10 mm phổi phải, `LIDC-LT2` nốt lành 22,53 mm phổi trái, cùng 2 lát bình thường `LIDC-BT1`/`LIDC-BT2` cách mọi nốt $\ge 57,5\text{ mm}$ và $\ge 72,5\text{ mm}$).
   - **Tự động gán vị trí phổi trái/phải theo quy ước giải phẫu CT** (`phan_tich_vung.py` tái lập thuật toán Otsu + Flood Fill, tách sạch 2 thành phần lá phổi trên 12/12 ảnh: nửa trái ảnh = **phổi phải**, nửa phải ảnh = **phổi trái**).

*Bảng 4.7: Tổng hợp kiểm thử thực nghiệm 12 ảnh thật trên Xiaomi Redmi Note 12 Turbo (`v1.0.21`) kèm phân tích vị trí phổi và đối chiếu đường viền đồng thuận 4 bác sĩ.*

| Mã | Nguồn | Nhãn BS (GT) | App dự đoán | Đúng/Sai | Thời gian | Grad-CAM | Vị trí vùng ảnh hưởng cao (quy ước CT) | Đối chiếu đường viền 4 BS (IoU / Tâm) |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| `IQ-B1` | IQ (`test`) | Benign | **Benign** | **Đúng** | 3367 ms *(cold)* | `PASS` | **Vùng 1: phổi phải** (`CAM 0,84`) | Không đánh giá *(IQ không có tọa độ u)* |
| `IQ-B2` | IQ (`val`) | Benign | **Benign** | **Đúng** | 1969 ms | `PASS` | **Vùng 1: phổi phải** (`CAM 0,74`) | Không đánh giá *(IQ không có tọa độ u)* |
| `IQ-M1` | IQ (`test`) | Malignant | **Malignant** | **Đúng** | 2038 ms | `PASS` | 0 vùng *(CAM ở rìa thành ngực)* | Không đánh giá *(IQ không có tọa độ u)* |
| `IQ-M2` | IQ (`test`) | Malignant | **Malignant** | **Đúng** | 2016 ms | `PASS` | 0 vùng *(CAM ở rìa thành ngực)* | Không đánh giá *(IQ không có tọa độ u)* |
| `IQ-N1` | IQ (`test`, `v1.0.20`) | Normal | **Normal** | **Đúng** | 1802 ms | `ZERO_CAM` | 0 vùng *(Normal)* | Không đánh giá *(IQ không có tọa độ u)* |
| `IQ-N2` | IQ (`test`, `v1.0.20`) | Normal | **Normal** | **Đúng** | 1765 ms | `ZERO_CAM` | 0 vùng *(Normal)* | Không đánh giá *(IQ không có tọa độ u)* |
| `LIDC-AT1` | LIDC-IDRI | Malignant *(u 30,01 mm)* | **Malignant** | **Đúng** | 1955 ms | `PASS` | 0 vùng | **LỆCH** — 0 vùng (`IoU=0,000`; nốt BS ở phổi phải) |
| `LIDC-AT2` | LIDC-IDRI | Malignant *(u 23,96 mm)* | **Malignant** | **Đúng** | 2047 ms | `PASS` | 0 vùng | **LỆCH** — 0 vùng (`IoU=0,000`; nốt BS ở phổi trái) |
| `LIDC-LT1` | LIDC-IDRI | Benign *(nốt 17,10 mm)* | **Malignant** | **Sai** | 1893 ms | `PASS` | 0 vùng | **LỆCH** — 0 vùng (`IoU=0,000`; nốt BS ở phổi phải) |
| `LIDC-LT2` | LIDC-IDRI | Benign *(nốt 22,53 mm)* | **Malignant** | **Sai** | 1814 ms | `PASS` | 0 vùng | **LỆCH** — 0 vùng (`IoU=0,000`; nốt BS ở phổi trái) |
| `LIDC-BT1` | LIDC-IDRI | Normal *(≥57,5 mm)* | **Malignant** | **Sai** | 2180 ms | `PASS` | **Vùng 1: phổi phải; Vùng 2: phổi trái** | **LỆCH** — Dương tính giả (2 vùng rốn phổi) |
| `LIDC-BT2` | LIDC-IDRI | Normal *(≥72,5 mm)* | **Malignant** | **Sai** | 2167 ms | `PASS` | **Vùng 1: phổi phải; Vùng 2: phổi trái** | **LỆCH** — Dương tính giả (2 vùng rốn phổi) |

![Hình 4.1 — Đối chiếu vị trí vùng ảnh hưởng cao Grad-CAM trên ảnh IQ-B1 (phổi phải theo quy ước CT)](../../tests/kiem_thu_tong_quat_hoa/screenshots/IQ-B1_doichieu.png)

*Hình 4.1: Đối chiếu mặt nạ phân tách phổi phải/phổi trái và vùng ảnh hưởng cao #1 (Grad-CAM ≥ 50%) trên `IQ-B1` (`Bengin case (55).jpg`).*

![Hình 4.2 — Đối chiếu đường viền đồng thuận 4 bác sĩ trên LIDC-AT1](../../tests/kiem_thu_tong_quat_hoa/screenshots/LIDC-AT1_doichieu.png)

*Hình 4.2: Đối chiếu trên `LIDC-AT1` (u ác tính 30,01 mm phổi phải) — đỉnh Grad-CAM lệch ra thành ngực nên bộ lọc phổi không vẽ khung giả (`IoU = 0,000`).*

![Hình 4.3 — Đối chiếu đường viền đồng thuận 4 bác sĩ trên LIDC-AT2](../../tests/kiem_thu_tong_quat_hoa/screenshots/LIDC-AT2_doichieu.png)

*Hình 4.3: Đối chiếu trên `LIDC-AT2` (u ác tính 23,96 mm phổi trái) — minh chứng hiện tượng Shortcut Learning trên dữ liệu ngoài tập.*

![Hình 4.4 — Đối chiếu dương tính giả trên lát cắt bình thường LIDC-BT1](../../tests/kiem_thu_tong_quat_hoa/screenshots/LIDC-BT1_doichieu.png)

*Hình 4.4: Đối chiếu trên lát bình thường `LIDC-BT1` — ứng dụng khoanh 2 vùng đối xứng ở cả hai lá phổi rơi đúng vào mạch máu rốn phổi bình thường (dương tính giả do lệch miền).*

- **Phân tích khoa học trung thực rút ra từ thực nghiệm 12 ảnh**:
  1. **Tầng triển khai Android hoạt động chính xác 100% theo mô hình gốc**: khớp **158/158 (100%)** với Google Colab trên tập validation IQ-OTH/NCCD, **6/6** trên thiết bị thật với IQ-OTH/NCCD, độ trễ warm ổn định **`1,81–2,18 giây/ảnh`** và **0% `ZERO_CAM`** trên `v1.0.21`.
  2. **Hiện tượng Lệch miền dữ liệu (Domain Shift)**: Do trọng số mô hình gốc chỉ được huấn luyện đơn nguồn trên IQ-OTH/NCCD (ảnh JPG mất cân bằng lớp ~51% Malignant, một dòng máy chụp Siemens SOMATOM), khi gặp ảnh DICOM LIDC-IDRI (khác thiết bị, cửa sổ phổi `WL=-600/WW=1500`, vòng nền FOV tròn rõ nét), mô hình dự đoán cả **6/6 ảnh LIDC là Malignant** (chỉ khớp nhãn bác sĩ **2/6**).
  3. **Hiện tượng Học đường tắt (Shortcut Learning) & Vai trò thực chất của Grad-CAM**: Trên 4 lát LIDC có nốt thật, đỉnh bản đồ nhiệt Grad-CAM rơi ra viền ngoài thành ngực (**0/4 trùng nốt, `IoU = 0,000`**); bộ lọc mặt nạ phổi đã phát huy vai trò an toàn khi chủ động chặn vẽ khung sai chỗ. Ngược lại, trên 2 lát bình thường (`LIDC-BT1`, `LIDC-BT2`), app khoanh 2 vùng ảnh hưởng cao đối xứng tại **hai bên mạch máu rốn phổi bình thường**. Kết quả này củng cố nguyên tắc giải thích AI cốt lõi: *Grad-CAM chỉ cho biết vùng ảnh mà mô hình dựa vào nhiều nhất khi đưa ra dự đoán để bác sĩ tự kiểm tra xem mô hình có nhìn vào vùng hợp lý hay không, tuyệt đối không dùng để xác định vị trí tổn thương hay nốt phổi lâm sàng*.

### 4.6 Đánh giá kết quả và đối sánh phạm vi đề tài
Phân tích giải pháp kỹ thuật đã triển khai chính thức trên Android (**Dương Hải Đăng**) và đối chiếu với Đề cương chi tiết đã duyệt:

| Tiêu chí | Phân hệ Android (Phạm vi chính thức hiện tại) | Ghi chú đối sánh kiến trúc |
| :--- | :--- | :--- |
| **Sinh viên thực hiện** | **Dương Hải Đăng** (MSSV: 49.01.103.020) | Toàn bộ phạm vi Android On-Device |
| **Nền tảng mục tiêu** | `minSdk 24` / `targetSdk 36` / `compileSdk 37` | Đóng gói độc lập `LungCT_v1.0.25_release.apk` (`versionCode 26`) |
| **Runtime AI On-Device** | ONNX Runtime (`1.31.1`) + LiteRT (`1.4.0`) C++/Kotlin | Chạy 100% trực tiếp trên thiết bị; hỗ trợ chọn nhiều ảnh & hàng đợi phân tích tuần tự; khớp **158/158 (100%)** Colab validation |
| **Giải thích & Khoanh vùng** | **Grad-CAM Pre-softmax Logits không Autograd + Otsu/Flood Fill + Bounding Box** | Triệt tiêu **0% `ZERO_CAM`**, bộ lọc phổi chặn khoanh giả, tái chế Bitmap MEM-01 |
| **Khảo sát, Ghi chú & Phản hồi AI** | **3 chế độ xem + Pinch-to-Zoom (1x–4x) + Ghi chú thủ công (UI-10) + Phản hồi AI từng lát cắt (CN6)** | Ghim bác sĩ và phản hồi AI lưu mã hóa độc lập theo `(imageId, imageVersion, resultId)`, không ghi đè kết quả AI gốc |
| **Quản lý tài khoản & Thùng rác** | **Chỉnh sửa hồ sơ cá nhân (CN1) + Yêu cầu xóa tài khoản Spark (CN2) + Thùng rác 2 nhóm & Tombstone Sync (CN4) + Hướng dẫn & Thông tin AI (CN5)** | Kiểm tra ngoại tuyến, xác thực lại mật khẩu thật trước khi gửi yêu cầu xóa, chống hồi sinh hồ sơ đã xóa vĩnh viễn sau Pull |
| **Cơ sở dữ liệu cục bộ** | **SQLCipher 4.6.1 (Page-level AES-256) + `.encrypted.bak` (S-05)** | Bảo vệ dữ liệu ngoại tuyến trên đĩa (0 byte plaintext, `allowBackup=false` S-09) |
| **Quản lý khóa an toàn** | Android Keystore System (AES-256-GCM + `KeyInfo` Hardware Audit TEE) | Chặt chẽ, không mật khẩu mặc định (S-02), gỡ `SYSTEM_ALERT_WINDOW` (S-03) |
| **Xác thực, Đồng bộ, Storage & FCM** | **Firebase Auth + Firestore (`12/12` Emulator) + Cloud Storage (`6/6` Emulator) + Cloud Functions v2 (Blaze) + `SyncEngine` + FCM** | Offline-First, sao lưu & khôi phục ảnh CT/PDF cô lập theo UID, tự động xóa tài khoản CN2 & bắn FCM từ server |
| **Báo cáo PDF y tế** | `expo-print` + `expo-sharing` (**PDF-01 Nâng cao**) | Nhúng Base64 ảnh CT, Grad-CAM, Vùng ảnh hưởng cao, Bảng tọa độ & độ trễ thực tế |

---

## CHƯƠNG 5: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

### 5.1 Kết quả đạt được
1. Hiện thực hóa thành công ứng dụng **LungCT (`v1.0.25`)** trên nền tảng Android (React Native `0.88.0`, TypeScript, New Architecture) với đầy đủ các phân hệ Bác sĩ và Quản trị viên, bổ sung hoàn chỉnh 6 chức năng hoàn thiện sản phẩm (**CN1** Chỉnh sửa thông tin cá nhân, **CN2** Yêu cầu xóa tài khoản có xác thực lại danh tính, duyệt Admin & Cloud Function tự động xóa hoàn tất trên Auth/Firestore/Storage, **CN3** Thêm nhiều ảnh CT kiểm tra định dạng/SHA-256 & hàng đợi phân tích AI tuần tự On-Device, **CN4** Nâng cấp Thùng rác 2 nhóm Bệnh nhân/Ca bệnh kèm khôi phục hàng loạt và Tombstone đồng bộ xóa vĩnh viễn trên cả Firestore & Cloud Storage, **CN5** Hướng dẫn sử dụng 9 bước có ảnh thực tế & Thông tin mô hình AI minh bạch khuyến cáo, **CN6** Phản hồi kết quả AI trực tiếp trên từng lát cắt gắn chặt `(imageId, resultId)`), tích hợp đầy đủ **4/4 dịch vụ Firebase theo Đề cương** (**Authentication, Cloud Firestore, Cloud Storage sao lưu/khôi phục ảnh CT & PDF, Cloud Messaging + Cloud Functions v2 trên gói Blaze**), đạt **0 lỗi TypeScript**, **0 lỗi / 0 cảnh báo ESLint**, **26/26 test suites với 208/208 tests Jest PASS (100%)**, **2/2 tests Cloud Functions PASS**, **12/12 ca Firestore Rules Emulator PASS** và **6/6 ca Storage Rules Emulator PASS**.
2. Tích hợp và kiểm chứng thành công pipeline suy luận phân loại Trí tuệ nhân tạo biên (On-Device AI) trên Android với mô hình AACNN-ViT Adaptive FP32 (ONNX Runtime Mobile `1.31.1` + LiteRT `1.4.0`), đạt độ tương đương số học **158/158 (100%)** khớp nhãn so với Google Colab trên toàn tập validation IQ-OTH/NCCD (`max |Δscore| = 5,35 × 10⁻³`, độ chính xác `96,84%`), độ trễ tổng trên Xiaomi Redmi Note 12 Turbo ổn định **`1,81–2,18 giây/ảnh`** hoàn toàn ngoại tuyến.
3. Giải quyết triệt để vấn đề sai lệch tiền xử lý ảnh bằng thuật toán Native Pillow Nearest Resample và khắc phục triệt để lỗi bão hòa gradient **`ZERO_CAM`** bằng đầu ra **pre-softmax logits** (`gradcam_tail.tflite` mới), đạt **0% `ZERO_CAM`** trên 10/10 ảnh kiểm thử thực tế trên thiết bị `v1.0.21`.
4. Hiện thực hóa thành công thuật toán **Grad-CAM On-Device 100% Native không cần Autograd** kết hợp **Phân đoạn nhu mô phổi (Otsu + Flood Fill) & Trích xuất vùng ảnh hưởng cao (Grad-CAM ≥ 50%)**, đi kèm công cụ phân tích tự động `phan_tich_vung.py` gán vị trí phổi trái/phải theo quy ước giải phẫu CT và đối chiếu định lượng IoU với đường viền đồng thuận 4 bác sĩ trên bộ dữ liệu ngoài phân phối **LIDC-IDRI**.
5. Nâng cao trải nghiệm khảo sát ảnh CT cho bác sĩ (**UI-10**): tinh gọn 3 chế độ xem di động (`Ảnh gốc` · `Grad-CAM` · `Vùng ảnh hưởng cao`), hỗ trợ **Pinch-to-Zoom (1.0x–4.0x)**, Pan có giới hạn biên, chia sẻ lát cắt kèm cảnh báo PHI và **đánh dấu ghi chú thủ công của bác sĩ** lưu trữ mã hóa độc lập theo từng lát cắt.
6. Hoàn thiện 5 bản vá tăng cường bảo mật (`S-01` Firestore Rules theo `doctorId`, `S-02` bỏ mật khẩu mặc định, `S-03` gỡ `SYSTEM_ALERT_WINDOW` bản Release, `S-05` sao lưu mã hóa `.encrypted.bak`, `S-09` đặt `allowBackup=false`) kết hợp **SQLCipher 4.6.1 + Android Keystore AES-256-GCM TEE (`KeyInfo` xác thực phần cứng)** và khôi phục phiên ngoại tuyến an toàn không lưu mật khẩu.
7. Hoàn thiện đầy đủ 4/4 dịch vụ Firebase & nghiệp vụ Y tế theo Đề cương trên gói Blaze: **Firebase Authentication**, **Cloud Firestore & `SyncEngine` Offline-First**, **Firebase Cloud Storage (`storage.rules`: `6/6` Emulator)** sao lưu/khôi phục ảnh CT & PDF và tự xóa khi dọn Thùng rác, **Cloud Functions v2 (`onAccountDeletionRequestUpdated` & `onUserStatusChangedPushFcm`)**, lưu/đọc **Nhật ký thao tác quản trị (`auditLogs`)**, thống kê Quản trị viên thời gian thực và **Xuất báo cáo PDF-01 nâng cao** với độ trễ thực tế (`durationMs`) không dùng điểm số giả.
8. Đóng gói thành công tệp **`LungCT_v1.0.25_release.apk` (`versionCode 26`, `585.474.964 bytes`, SHA-256 `9F283ADF...CA10BB942`, `allowBackup=false`, 0 quyền `SYSTEM_ALERT_WINDOW`)**, cài đặt nâng cấp tại chỗ (`adb install -r`) thành công lên **Xiaomi Redmi Note 12 Turbo (`3f385c90`)** bảo toàn 100% dữ liệu hiện có, kiểm chứng sao lưu trực tiếp thành công **`22 ảnh CT` và `4 báo cáo PDF`** lên Firebase Cloud Storage (`Outbox = 0 mục`, `0` lỗi) và deploy thực tế 2 Cloud Functions v2 tại `asia-southeast1` (`docs/evidence/real_device/v1_0_25/`).

### 5.2 Hạn chế
- **Khả năng tổng quát hóa ngoài miền dữ liệu (Domain Shift) & Học đường tắt (Shortcut Learning)**: Thực nghiệm ngoài tập trên 6 lát cắt DICOM LIDC-IDRI cho thấy mô hình gốc huấn luyện đơn nguồn trên IQ-OTH/NCCD chỉ đạt **2/6** nhãn đúng (thiên hẳn về lớp đa số Malignant) và **0/4 trùng nốt (`IoU = 0,000`)** so với đường viền đồng thuận 4 bác sĩ (đỉnh Grad-CAM lệch ra thành ngực hoặc khoanh mạch máu rốn phổi bình thường ở lát cắt Normal). Điều này khẳng định mô hình hiện tại chưa thể sử dụng độc lập ngoài miền dữ liệu huấn luyện.
- **Kích thước mô hình FP32 & Quy chuẩn pháp lý**: Bản cài đặt APK đóng gói đầy đủ trọng số FP32 của ViT và Fusion (~585,5 MB); ứng dụng hiện xử lý lát cắt 2D JPG/PNG (chưa hỗ trợ trực tiếp khối thể tích DICOM 3D) và chưa trải qua kiểm định lâm sàng / chứng nhận thiết bị y tế.

### 5.3 Hướng phát triển
- **Khắc phục Domain Shift & Shortcut Learning**: Thu thập và huấn luyện lại mô hình trên dữ liệu đa trung tâm đã chuẩn hóa thang Hounsfield (kết hợp IQ-OTH/NCCD, LIDC-IDRI, LUNA16), áp dụng tăng cường dữ liệu mô phỏng thay đổi cửa sổ CT và kết hợp bài toán **phát hiện/phân đoạn nốt phổi (Nodule Detection/Segmentation)** thay vì chỉ phân loại cấp lát cắt.
- Thực hiện lộ trình chuyển đổi `applicationId` + khóa ký phát hành riêng (`.jks` / Play App Signing) theo 4 bước đã lập trong `docs/security/ADR_S04_applicationId_signing.md` khi đưa sản phẩm lên Google Play hoặc triển khai chính thức tại cơ sở y tế.
- Nghiên cứu nén và lượng tử hóa mô hình (FP16 / INT8 QAT) kết hợp NPU/GPU delegate nhằm thu nhỏ dung lượng APK dưới 150 MB và rút ngắn thời gian suy luận dưới 500 ms.
- Mở rộng khả năng đọc tệp chuẩn **DICOM** đa lát cắt (3D volume) và đánh giá lâm sàng đa trung tâm tại các cơ sở y tế khi có phê duyệt Hội đồng Đạo đức Y sinh.

---

## TÀI LIỆU THAM KHẢO

1. F. Bray, M. Laversanne, H. Sung, J. Ferlay, R. L. Siegel, I. Soerjomataram, and A. Jemal, "Global cancer statistics 2022: GLOBOCAN estimates of incidence and mortality worldwide for 36 cancers in 185 countries," *CA: A Cancer Journal for Clinicians*, vol. 74, no. 3, pp. 229–263, May/Jun. 2024.
2. National Lung Screening Trial Research Team, "Reduced lung-cancer mortality with low-dose computed tomographic screening," *New England Journal of Medicine*, vol. 365, no. 5, pp. 395–409, Aug. 2011.
3. M. I. Rahman et al., "AACNN-ViT: Adaptive attention-augmented convolutional and vision transformer fusion for lung cancer detection," *Journal of Imaging*, vol. 12, no. 2, Art. no. 62, 2026.
4. A. Dosovitskiy et al., "An image is worth 16x16 words: Transformers for image recognition at scale," in *Proc. Int. Conf. Learn. Represent. (ICLR)*, 2021.
5. K. He, X. Zhang, S. Ren, and J. Sun, "Deep residual learning for image recognition," in *Proc. IEEE Conf. Comput. Vis. Pattern Recognit. (CVPR)*, Las Vegas, NV, USA, 2016, pp. 770–778.
6. A. Vaswani et al., "Attention is all you need," in *Adv. Neural Inf. Process. Syst. (NeurIPS)*, vol. 30, 2017, pp. 5998–6008.
7. R. R. Selvaraju, M. Cogswell, A. Das, R. Vedantam, D. Parikh, and D. Batra, "Grad-CAM: Visual explanations from deep networks via gradient-based localization," in *Proc. IEEE Int. Conf. Comput. Vis. (ICCV)*, Venice, Italy, 2017, pp. 618–626.
8. H. F. Al-Yasriy, M. S. Al-Husieny, F. Y. Mohsen, E. A. Khalil, and Z. S. Hassan, "Diagnosis of lung cancer based on CT scans using CNN," *IOP Conf. Ser.: Mater. Sci. Eng.*, vol. 928, no. 2, Art. no. 022035, 2020. *(Nguồn bộ dữ liệu IQ-OTH/NCCD).*
9. S. G. Armato III et al., "The Lung Image Database Consortium (LIDC) and Image Database Resource Initiative (IDRI): A completed reference database of lung nodules on CT scans," *Medical Physics*, vol. 38, no. 2, pp. 915–931, Feb. 2011.
10. A. A. A. Setio et al., "Validation, comparison, and combination of algorithms for automatic detection of pulmonary nodules in computed tomography images: The LUNA16 challenge," *Medical Image Analysis*, vol. 42, pp. 1–13, Dec. 2017.
11. N. Otsu, "A threshold selection method from gray-level histograms," *IEEE Trans. Syst., Man, Cybern.*, vol. 9, no. 1, pp. 62–66, Jan. 1979.
12. R. Geirhos et al., "Shortcut learning in deep neural networks," *Nature Machine Intelligence*, vol. 2, pp. 665–673, Nov. 2020.
13. A. J. DeGrave, J. D. Janizek, and S.-I. Lee, "AI for radiographic COVID-19 detection selects shortcuts over signal," *Nature Machine Intelligence*, vol. 3, pp. 610–619, May 2021.
14. M. Sandler, A. Howard, M. Zhu, A. Zhmoginov, and L.-C. Chen, "MobileNetV2: Inverted residuals and linear bottlenecks," in *Proc. IEEE/CVF Conf. Comput. Vis. Pattern Recognit. (CVPR)*, Salt Lake City, UT, USA, 2018, pp. 4510–4520.
15. J. Chen and X. Ran, "Deep learning with edge computing: A review," *Proceedings of the IEEE*, vol. 107, no. 8, pp. 1655–1674, Aug. 2019.
16. G. Litjens et al., "A survey on deep learning in medical image analysis," *Medical Image Analysis*, vol. 42, pp. 60–88, Dec. 2017.
17. A. Esteva et al., "A guide to deep learning in healthcare," *Nature Medicine*, vol. 25, pp. 24–29, Jan. 2019.
18. E. J. Topol, "High-performance medicine: The convergence of human and artificial intelligence," *Nature Medicine*, vol. 25, pp. 44–56, Jan. 2019.
19. Meta Platforms, Inc., "React Native New Architecture: Fabric & TurboModules Documentation," [Online]. Available: https://reactnative.dev/architecture/overview (truy cập ngày 15/12/2026).
20. Microsoft Corporation, "TypeScript Language Documentation," [Online]. Available: https://www.typescriptlang.org/docs/ (truy cập ngày 15/12/2026).
21. Microsoft Corporation, "ONNX Runtime Mobile Documentation," [Online]. Available: https://onnxruntime.ai/docs/ (truy cập ngày 15/12/2026).
22. Google LLC, "LiteRT (formerly TensorFlow Lite) On-Device Inference Documentation," [Online]. Available: https://ai.google.dev/edge/litert (truy cập ngày 15/12/2026).
23. Google LLC, "Android Keystore System & Hardware-Backed Security (KeyInfo)," *Android Developers*, [Online]. Available: https://developer.android.com/privacy-and-security/keystore (truy cập ngày 15/12/2026).
24. Zetetic LLC, "SQLCipher — Full Database Encryption for SQLite on Android," [Online]. Available: https://www.zetetic.net/sqlcipher/ (truy cập ngày 15/12/2026).
25. Google LLC, "Firebase Authentication, Cloud Firestore Security Rules & Firebase Cloud Messaging Documentation," [Online]. Available: https://firebase.google.com/docs (truy cập ngày 15/12/2026).
26. National Institute of Standards and Technology (NIST), "Recommendation for Block Cipher Modes of Operation: Galois/Counter Mode (GCM) and GMAC," *NIST Special Publication 800-38D*, Nov. 2007.
27. OWASP Foundation, "OWASP Mobile Application Security Verification Standard (MASVS)," [Online]. Available: https://mas.owasp.org/MASVS/ (truy cập ngày 15/12/2026).
28. World Health Organization (WHO), *Ethics and Governance of Artificial Intelligence for Health: WHO Guidance*, Geneva, Switzerland: WHO, 2021.
