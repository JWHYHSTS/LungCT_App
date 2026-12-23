# Tài liệu kỹ thuật & Đặc tả cập nhật 6 chức năng hoàn thiện LungCT (v1.0.24)

**Phiên bản ứng dụng:** `LungCT Android v1.0.24` (`versionCode: 25`, `applicationId: com.anonymous.mobile`)  
**Sinh viên thực hiện:** Dương Hải Đăng — MSSV: `49.01.103.020`  
**Giảng viên hướng dẫn:** ThS. Trịnh Huy Hoàng  
**Kiến trúc:** Android On-Device Edge AI (Adaptive AACNN–ViT: ONNX Runtime Mobile `1.31.1` + LiteRT `1.4.0`), SQLCipher `4.6.1` + Android Keystore AES-256-GCM, Firebase (Auth, Firestore, FCM — gói Spark).

---

## 1. Phạm vi 6 chức năng hoàn thiện

| STT | Chức năng | Màn hình / Module chính | Chính sách & Bảo mật áp dụng |
| :---: | :--- | :--- | :--- |
| **CN1** | **Chỉnh sửa thông tin cá nhân** | `EditProfileModal.tsx`, `DoctorProfileScreen.tsx`, `AdminProfileScreen.tsx`, `authService.ts`, `AuthContext.tsx` | Cho phép sửa `fullName`, `workplace`, `specialty`, `phone` (không dùng ảnh đại diện theo yêu cầu chốt). Chặn tự sửa `uid`/`id`, `email`, `role`, `status`, `auditLogs` ở cả client lẫn Firestore Rules. Kiểm tra ngoại tuyến, không giả lập thành công. |
| **CN2** | **Yêu cầu xóa tài khoản (Phương án A — Spark)** | `AccountDeletionScreen.tsx`, `accountDeletionService.ts`, `AdminAccountDetailScreen.tsx` | Quy trình 6 bước: cảnh báo dữ liệu liên quan & chính sách lưu giữ hồ sơ y tế → xác thực lại mật khẩu thật (`EmailAuthProvider` + `reauthenticateWithCredential`) → gửi `/accountDeletionRequests/{requestId}` (`PENDING_REVIEW`) → theo dõi trạng thái / tự hủy → Admin duyệt khóa (`APPROVED_LOCKED` + `auditLogs`) hoặc từ chối (`REJECTED`) → tùy chọn dọn sạch dữ liệu cục bộ + gỡ FCM Token + đăng xuất. Không nhúng Admin SDK, không báo đã xóa khi mới gửi yêu cầu. |
| **CN3** | **Thêm & phân tích nhiều ảnh CT** | `LungCtPipelineModule.kt` (+ `native-templates/android/`), `MultiImagePreviewModal.tsx`, `batchAnalysisQueue.ts`, `CaseDetailScreen.tsx` | Chọn nhiều ảnh qua Android `Intent.EXTRA_ALLOW_MULTIPLE`; kiểm tra từng ảnh (JPG/JPEG/PNG, `≤ 20 MB`, giải mã `64..8192 px`, SHA-256 phát hiện trùng lặp); xem trước & bỏ chọn; giữ nguyên chọn 1 ảnh & chụp camera. Hàng đợi phân tích tuần tự 100% On-Device (`concurrency = 1`), tiến độ `x/N`, Dừng an toàn, Thử lại ảnh lỗi, thống kê Thành công/Thất bại/Chưa xử lý. Không suy diễn chẩn đoán toàn bệnh nhân. |
| **CN4** | **Nâng cấp Thùng rác (2 nhóm) & Tombstone Sync** | `TrashScreen.tsx`, `localStorageService.ts`, `patientRepository.ts`, `caseRepository.ts`, `syncEngine.ts` | Chia 2 nhóm **Bệnh nhân** và **Ca bệnh**; tìm kiếm; thời điểm xóa (`trashedAt`); khôi phục đơn & khôi phục nhiều hồ sơ; xóa vĩnh viễn có xác nhận & dọn sạch theo nhóm. Xóa sạch ảnh CT, Grad-CAM, PDF, ghi chú lát cắt, phản hồi AI, hàng SQLite và ghi `DeletedTombstoneEntity` để `SyncEngine` đẩy `deleteDoc` lên Firestore, chặn tuyệt đối việc hồ sơ đã xóa vĩnh viễn tự hồi sinh khi Pull. |
| **CN5** | **Hướng dẫn sử dụng & Thông tin ứng dụng / AI** | `UserGuideScreen.tsx`, `AppInfoAiScreen.tsx`, `mobile/assets/guide/*.jpg` | Hướng dẫn 9 bước trực quan có ảnh chụp màn hình thực tế từ LungCT Android; Thông tin mô hình Adaptive AACNN–ViT, vai trò nhánh CNN & ViT, tiền xử lý Pillow Nearest Float32, ONNX Runtime + LiteRT, 3 lớp phân loại, Grad-CAM pre-softmax logits, số liệu thực nghiệm đối chiếu (`158/158` Colab parity `96,84%`, 12 ảnh thật IQ/LIDC-IDRI, giới hạn Domain Shift & Shortcut Learning) và 3 khuyến cáo y khoa bắt buộc. |
| **CN6** | **Phản hồi kết quả AI từng lát cắt** | `AIImageResultScreen.tsx`, `CaseDetailScreen.tsx`, `localStorageService.ts`, `caseRepository.ts`, `syncEngine.ts` | Tích hợp trực tiếp bên dưới khu vực kết quả phân loại & Grad-CAM (không tạo màn hình rời). 3 mức đánh giá phân loại (`AGREE` / `DISAGREE` / `INSUFFICIENT_INFO`), 3 mức đánh giá Grad-CAM tùy chọn (`HELPFUL` / `NOT_HELPFUL` / `UNABLE_TO_EVALUATE`, ẩn khi không có Grad-CAM hợp lệ), nhận xét bổ sung. Lưu mã hóa độc lập theo `(ownerId, caseId, imageId, imageVersion, resultId, modelVersion)`, giữ nguyên liên kết khi chạy lại AI tạo `resultId` mới, đồng bộ `/aiFeedback` theo `doctorId == auth.uid`, hiển thị badge `"Đã đánh giá"` trên danh sách lát cắt. |

---

## 2. Thay đổi Mô hình Dữ liệu (ERD cục bộ & Cloud Firestore)

### 2.1 Thực thể cục bộ mới (`mobile/src/services/storage/types.ts`)
1. **`DeletedTombstoneEntity`** (bảng mã hóa `@lungct_db/v1/{ownerId}/tombstones`):
   - `entityType`: `'patient' | 'case'`
   - `entityId`: `string`
   - `ownerId`: `string`
   - `deletedAt`: `string` (ISO 8601)
   - `syncedToCloud`: `boolean`
2. **`AIFeedbackEntity`** (bảng mã hóa `@lungct_db/v1/{ownerId}/feedbacks`):
   - `feedbackId`, `ownerId`, `caseId`, `imageId`, `imageVersion`, `resultId`, `modelVersion`
   - `classificationFeedback`: `'AGREE' | 'DISAGREE' | 'INSUFFICIENT_INFO'`
   - `gradcamFeedback?`: `'HELPFUL' | 'NOT_HELPFUL' | 'UNABLE_TO_EVALUATE'`
   - `comment?`, `syncState`, `createdAt`, `updatedAt`

### 2.2 Bộ sưu tập Cloud Firestore mới & Security Rules (`infra/firebase/firestore.rules`)
- **`/users/{userId}`**: Ràng buộc `create` yêu cầu `isAuthenticated() && request.auth.uid == userId`; ràng buộc `update` tự sửa hồ sơ cấm chạm `['role', 'status', 'email', 'id', 'uid', 'auditLogs']`.
- **`/patients/{patientId}` & `/cases/{caseId}`**: Bổ sung `allow delete` cho bác sĩ sở hữu đang hoạt động (`isActiveDoctor() && resource.data.doctorId == request.auth.uid`) hoặc `isAdmin()` để hỗ trợ đồng bộ xóa vĩnh viễn từ Thùng rác (vẫn chặn tuyệt đối xóa chéo giữa các bác sĩ).
- **`/accountDeletionRequests/{requestId}`**: Chỉ chủ tài khoản (`uid == request.auth.uid`) được tạo (`PENDING_REVIEW`), đọc và tự hủy (`PENDING_REVIEW -> CANCELLED`); Quản trị viên được đọc và duyệt (`APPROVED_LOCKED` / `REJECTED`).
- **`/aiFeedback/{feedbackId}`**: Cô lập tuyệt đối theo `doctorId == request.auth.uid && ownerId == request.auth.uid` cho bác sĩ đang hoạt động; Quản trị viên được đọc.

---

## 3. Kết quả kiểm thử tự động & bảo mật (đã thực thi thực tế)

- **Prettier (`prettier --check` trên toàn bộ file tạo/sửa):** Đạt 100%.
- **TypeScript (`npm run typecheck`):** `0` lỗi.
- **ESLint (`npm run lint`):** `0` lỗi, `0` cảnh báo.
- **Jest Regression Suite (`npm test -- --watchAll=false`):** **25/25 suites, 202/202 tests PASS (100%)**, bao gồm 4 bộ kiểm thử mới cho `accountDeletionService`, `batchAnalysisQueue`, `trashAndSyncTombstone`, `aiFeedback` và mở rộng `authService.test.ts`.
- **Firebase Firestore Security Rules Emulator (`tests/security/firestore_rules_emulator.test.mjs`):** **12/12 ca kiểm thử PASS (100%)** cho S-01, CN1, CN2, CN4 và CN6.
- **Đóng gói APK Release (`v1.0.24`, `versionCode 25`):**
  - Tệp đầu ra: `release/android/LungCT_v1.0.24_release.apk`
  - Dung lượng: `585.385.520 bytes` (~585,39 MB)
  - SHA-256: `72D868B1CF8861F2D8D4EE93654BBBC2C42A16992798EB0D39B104F6CD687A67`
  - Kiểm chứng `aapt2`: `package=com.anonymous.mobile`, `versionCode=25`, `versionName=1.0.24`, `allowBackup=false`, `0` quyền `SYSTEM_ALERT_WINDOW`.

---

## 4. Minh chứng chạy thực tế trên thiết bị Xiaomi Redmi Note 12 Turbo (`3f385c90`, `v1.0.24`)

Đã cài đè `adb install -r` giữ nguyên 100% phiên & dữ liệu SQLCipher hiện có (`CA-2026-000008`, `CA-2026-000005`, `BN-001`, `BN-002`) và chụp **14 ảnh minh chứng thật** lưu tại `docs/evidence/real_device/v1_0_24/`:

- **CN1 (Chỉnh sửa hồ sơ cá nhân):** `01_profile_menu.png`, `02_cn1_edit_profile.png`, `07_doctor_profile.png`
- **CN2 (Yêu cầu xóa tài khoản — Phương án A Spark):** `03_cn2_account_deletion.png`
- **CN3 (Thêm nhiều ảnh CT & Hàng đợi phân tích tuần tự):** `09_cn3_case_batch_queue.png`, `09b_cn3_add_multi_sheet.png`
- **CN4 (Thùng rác 2 nhóm Bệnh nhân & Ca bệnh + thời điểm xóa):** `08_cn4_trash_cases.png`, `08b_cn4_trash_patients.png`
- **CN5 (Hướng dẫn sử dụng 9 bước & Thông tin ứng dụng / AI):** `04_cn5_user_guide.png`, `05_cn5_app_info_ai.png`
- **CN6 (Phản hồi kết quả AI trực tiếp trên lát cắt + lưu mã hóa + badge Đã đánh giá):** `10_cn6_ai_feedback_inline.png`, `10b_cn6_ai_feedback_saved.png`, `10c_cn6_case_evaluated_badge.png`
- **Kiểm chứng giữ nguyên dữ liệu sau nâng cấp `v1.0.24`:** `06_doctor_home.png`
