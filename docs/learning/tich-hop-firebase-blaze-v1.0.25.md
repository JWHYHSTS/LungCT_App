# Tích hợp hoàn thiện Firebase Blaze: Cloud Storage & Cloud Functions v2 (LungCT v1.0.25)

**Phiên bản ứng dụng:** `LungCT Android v1.0.25` (`versionCode: 26`, `applicationId: com.anonymous.mobile`)  
**Dự án Firebase:** `lungct1` (Gói cước Blaze — Pay as you go; sử dụng hoàn toàn trong hạn mức Free Tier `US-CENTRAL1`)  
**Kiến trúc AI:** Giữ nguyên **100% On-Device Edge AI** (Adaptive AACNN–ViT: ONNX Runtime `1.31.1` + LiteRT `1.4.0`). Firebase Cloud Storage & Cloud Functions tuyệt đối không làm máy chủ suy luận AI hay sinh Grad-CAM.

---

## 1. Hạng mục 1 — Firebase Cloud Storage (Sao lưu & khôi phục ảnh CT + báo cáo PDF)

- **Bucket mặc định:** `gs://lungct1.firebasestorage.app` (khởi tạo trên `No cost location — US-CENTRAL1`).
- **Quy tắc bảo mật (`infra/firebase/storage.rules`):**
  - Đường dẫn cô lập tuyệt đối theo UID bác sĩ:
    - Ảnh CT: `doctors/{doctorId}/cases/{caseId}/images/{fileName}` (`image/jpeg` hoặc `image/png`, `≤ 20 MB`).
    - Báo cáo PDF: `doctors/{doctorId}/cases/{caseId}/reports/{fileName}` (`application/pdf`, `≤ 25 MB`).
  - Bác sĩ chỉ được đọc/ghi/xóa tệp dưới nhánh `request.auth.uid == doctorId`.
  - Mặc định từ chối toàn bộ các đường dẫn khác (`allow read, write: if false`).
- **Kiểm thử Emulator (`tests/security/storage_rules_emulator.test.mjs`):** **6/6 ca kiểm thử PASS (100%)** (tải lên/đọc/xóa đúng chủ sở hữu, chặn đọc/ghi/xóa chéo giữa BS A & BS B, chặn sai MIME type `application/octet-stream`, chặn đường dẫn lạ, chặn ẩn danh).
- **Tích hợp ứng dụng di động:**
  - `mobile/src/services/firebase/firebaseConfig.ts`: khởi tạo `firebaseStorage = getStorage(firebaseApp)`.
  - `mobile/src/services/firebase/storageBackupService.ts`: mã hóa/giải mã Base64 thuần TypeScript tương thích 100% Hermes Android (`uploadCTImageBackup`, `uploadPdfReportBackup`, `restoreFileFromCloudBackup`, `deleteCloudBackupFile`).
  - `LungCtPipelineModule.kt` (đồng bộ `mobile/native-templates/android/LungCtPipelineModule.kt`): bổ sung `fileExists` và `writeBase64ToLocalFile` an toàn trong sandbox `filesDir`.
  - `SyncEngine`: tự động sao lưu ảnh CT & báo cáo PDF chờ gửi lên Cloud Storage khi trực tuyến, đính kèm `cloudImages` & `cloudReports` vào siêu dữ liệu ca trên Firestore, tự động tải khôi phục tệp khi thiếu cục bộ, và đồng bộ xóa tệp sao lưu trên Cloud Storage khi xóa vĩnh viễn ca/bệnh nhân trong Thùng rác (CN4).
  - `SyncCenterModal` & `ExportPdfScreen`: hiển thị số tệp ảnh CT & PDF chờ sao lưu Cloud, kết quả sao lưu/khôi phục và badge **`Đã sao lưu Cloud`** / **`Chờ sao lưu Cloud`**.

---

## 2. Tùy chọn A & B — Firebase Cloud Functions v2 (`infra/firebase/functions/`)

Triển khai bằng TypeScript (Node 22, region `asia-southeast1` đồng miền với Cloud Firestore của dự án `lungct1`):

1. **`onAccountDeletionRequestUpdated` (Tùy chọn A — Tự động hóa xóa tài khoản CN2):**
   - Kích hoạt trên `accountDeletionRequests/{requestId}` khi Quản trị viên đổi trạng thái sang `APPROVED_LOCKED`.
   - Bảo vệ an toàn: chặn tự xóa tài khoản `admin`.
   - Sử dụng `firebase-admin` phía máy chủ (tuyệt đối không nhúng Admin SDK vào app Android):
     1. Gửi thông báo FCM cuối cùng cho người dùng (nếu còn `fcmToken`).
     2. Xóa vĩnh viễn tài khoản đăng nhập trên **Firebase Authentication** (`admin.auth().deleteUser(uid)`).
     3. Xóa theo lô toàn bộ dữ liệu liên quan trên **Cloud Firestore** (`/patients`, `/cases`, `/aiFeedback`, `/users/{uid}`).
     4. Xóa sạch toàn bộ ảnh CT & PDF sao lưu trên **Cloud Storage** theo tiền tố `doctors/{uid}/`.
     5. Cập nhật trạng thái yêu cầu thành **`COMPLETED_DELETED`** kèm `completedAt` và `cleanupSummary`.
   - Khi Quản trị viên chuyển yêu cầu sang `REJECTED`, tự động bắn thông báo đẩy FCM báo kết quả từ chối cho bác sĩ.
2. **`onUserStatusChangedPushFcm` (Tùy chọn B — Thông báo đẩy FCM tự động từ server):**
   - Kích hoạt trên `users/{userId}` khi `status` thay đổi (`pending -> active`, `active -> locked`, `locked -> active`).
   - Gửi Push Notification thật qua `admin.messaging().send(...)` tới kênh Android `lungct_clinical_alerts` (không chứa dữ liệu nhạy cảm PHI/PII), tự động xóa `fcmToken` hỏng/hết hạn nếu FCM báo `registration-token-not-registered`.

---

## 3. Lệnh triển khai lên dự án Firebase `lungct1`

```powershell
# 1. Đăng nhập tài khoản Google chủ dự án lungct1 (1 lần duy nhất)
firebase login

# 2. Deploy đồng thời Storage Rules + 2 Cloud Functions v2 lên dự án lungct1
cd infra/firebase
firebase deploy --only storage,functions --project lungct1
```

---

## 4. Kết quả đóng gói & kiểm thử (`v1.0.25`)

- **Mobile Jest:** `26/26` suites, `208/208` tests PASS (`storageBackupService.test.ts`: `6/6` PASS).
- **Cloud Functions v2:** `tsc` `0` lỗi, `2/2` tests PASS.
- **Security Rules Emulator:** Firestore `12/12` PASS + Cloud Storage `6/6` PASS.
- **APK Release:** `release/android/LungCT_v1.0.25_release.apk` (`versionCode=26`, `versionName=1.0.25`, `585.474.964 bytes`, SHA-256 `9F283ADF002C4675AA2D209E39EDBF61481AAF8E5E7D4DF99F0B3D7CA10BB942`, `allowBackup=false`, `0` quyền `SYSTEM_ALERT_WINDOW`).
- **Deploy thực tế lên Firebase `lungct1`:**
  - `storage.rules`: Released trên `lungct1.firebasestorage.app`.
  - Cloud Functions v2 (`asia-southeast1`, Node 22): `onUserStatusChangedPushFcm` & `onAccountDeletionRequestUpdated` tạo thành công (`Deploy complete!`), kèm chính sách tự dọn Artifact Registry 1 ngày.
- **Minh chứng thực tế trên Xiaomi Redmi Note 12 Turbo (`3f385c90`, `v1.0.25`):**
  - `docs/evidence/real_device/v1_0_25/01_v1025_home.png`: Nâng cấp `adb install -r` bảo toàn 100% dữ liệu (`5` ca nháp, `2` hoàn tất).
  - `docs/evidence/real_device/v1_0_25/02_v1025_sync_center_cloud_storage.png`: Sao lưu trực tiếp thành công **`22 ảnh CT` và `4 báo cáo PDF`** lên Firebase Cloud Storage (`Outbox = 0 mục`, `0` lỗi).
