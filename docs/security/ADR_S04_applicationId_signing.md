# ADR-S04: Quyết định giữ nguyên `applicationId` và cấu hình ký APK cho bản bàn giao khóa luận LungCT

- **Mã hạng mục**: `S-04`
- **Ngày chốt**: 16/12/2026
- **Trạng thái**: **Đã chốt (Accepted — Phạm vi Khóa luận tốt nghiệp)**
- **Người thực hiện**: Dương Hải Đăng (MSSV: 49.01.103.020)
- **Căn cứ quy chuẩn**: `AGENTS.md` (Phần I, Mục 3), `mobile/android/app/build.gradle`, `mobile/android/app/google-services.json`

---

## 1. Bối cảnh kỹ thuật

Trong cấu hình build Android hiện tại (`mobile/android/app/build.gradle` và bản sao theo dõi trong Git `mobile/native-templates/android/build.gradle`):

- `namespace`: `'com.anonymous.mobile'`
- `applicationId`: `'com.anonymous.mobile'`
- `versionCode`: `24` (`versionName`: `"1.0.23"`)
- `signingConfigs.release`: sử dụng `signingConfigs.debug` (`debug.keystore`, alias `androiddebugkey`)
- Tệp cấu hình Firebase `mobile/android/app/google-services.json` trên dự án `lungct1` đăng ký đúng tên gói `com.anonymous.mobile` cho Firebase Authentication, Cloud Firestore và Firebase Cloud Messaging (FCM).

Hạng mục rà soát bảo mật `S-04` đặt ra câu hỏi: có nên đổi `applicationId` (ví dụ sang `vn.edu.hcmue.lungct`) và tạo khóa ký phát hành riêng (`.jks`) trước khi bảo vệ khóa luận hay giữ nguyên cấu hình hiện tại.

---

## 2. Quyết định đã chốt

**Giữ nguyên `applicationId = 'com.anonymous.mobile'` và cấu hình ký hiện có cho toàn bộ các bản phát hành kiểm thử và bàn giao khóa luận tốt nghiệp (`v1.0.23`).**

### 4 lý do kỹ thuật và thực tiễn bắt buộc

1. **Tuân thủ quy tắc dự án (`AGENTS.md`, Phần I, Mục 3)**: Quy tắc phát triển khóa luận yêu cầu giữ nguyên `applicationId` (`com.anonymous.mobile`) và khóa ký debug/release hiện có để bảo toàn khả năng cài đặt cập nhật liền mạch.
2. **Bảo toàn kho dữ liệu mã hóa SQLCipher & khóa phần cứng Android Keystore TEE**: Trên thiết bị thực nghiệm vật lý (Xiaomi Redmi Note 12 Turbo `3f385c90`), việc giữ cùng `applicationId` và chữ ký APK cho phép nâng cấp tại chỗ (`adb install -r` từ `v1.0.21` → `v1.0.22` → `v1.0.23`) mà không cần gỡ cài đặt hay làm mất cặp khóa phần cứng `LungCt_Doctor_VaultKey_<ownerId>` trong Android Keystore TEE và cơ sở dữ liệu mã hóa cục bộ.
3. **Đồng bộ tuyệt đối với cấu hình Firebase (`lungct1`)**: Tệp `google-services.json` (Auth, Firestore Rules `S-01`, FCM Token) gắn trực tiếp với `package_name = "com.anonymous.mobile"`. Việc giữ nguyên định danh tránh rủi ro lệch SHA-1/package name khiến FCM hoặc Firebase Auth ngừng hoạt động sát ngày bảo vệ.
4. **Đảm bảo tính tái lập (Reproducibility) cho Hội đồng và Giảng viên hướng dẫn**: Khóa ký riêng (`.jks` + mật khẩu) theo nguyên tắc bảo mật không được đưa lên Git công khai; nếu chuyển sang khóa riêng chưa kèm hạ tầng CI/CD bảo mật, người chấm không thể tự chạy `./gradlew assembleRelease` từ mã nguồn sạch.

---

## 3. Lưu ý an toàn & Lộ trình chuyển đổi khi triển khai thực tế (Production / Google Play)

Quyết định giữ `debug.keystore` và `com.anonymous.mobile` **chỉ áp dụng cho phạm vi nghiên cứu và bàn giao khóa luận học thuật** — **không dùng trực tiếp cho phát hành công khai trên Google Play hoặc triển khai chính thức tại bệnh viện**.

Khi chuyển sang giai đoạn phát hành thương mại/lâm sàng, cần thực hiện đúng 4 bước:

1. **Đổi định danh ứng dụng**: Cập nhật `applicationId` (và `namespace` nếu cần) sang định danh tổ chức chính thức (ví dụ `vn.hcmue.lungct`), đồng bộ `mobile/app.json`, `mobile/android/app/build.gradle` và `mobile/native-templates/android/build.gradle`.
2. **Đăng ký ứng dụng Android mới trên Firebase Console**: Thêm package name mới + mã vân tay SHA-1/SHA-256 của khóa phát hành thật, tải lại `google-services.json` mới cho Auth/Firestore/FCM.
3. **Tạo khóa ký phát hành riêng (`.jks`) + Play App Signing**: Sinh khóa RSA 4096-bit bằng `keytool`, lưu tệp `.jks` và mật khẩu qua biến môi trường/Secret Manager bên ngoài kho Git (đã được lọc sẵn trong `.gitignore`), không dùng `signingConfigs.debug` cho `buildTypes.release`.
4. **Bật thu gọn mã và kiểm định phát hành**: Bật `minifyEnabled true` + `shrinkResources true` (R8/ProGuard) kèm bộ quy tắc giữ lớp JNI cho `onnxruntime`, `litert`, `sqlcipher`, kiểm thử lại toàn bộ luồng suy luận AI và ký gói AAB trước khi đưa lên Google Play.
