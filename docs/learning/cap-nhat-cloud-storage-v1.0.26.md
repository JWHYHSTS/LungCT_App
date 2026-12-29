# Khắc phục 8 lỗi Cloud Storage và nâng cấp bảo mật sao lưu (LungCT v1.0.26)

**Phiên bản ứng dụng:** `LungCT Android v1.0.26` (`versionCode: 27`, `applicationId: com.anonymous.mobile`, giữ nguyên khóa ký để cài đè `adb install -r` từ `v1.0.25` không mất dữ liệu).  
**Kiến trúc AI:** Không thay đổi mô hình Adaptive AACNN–ViT, thứ tự nhãn `[Benign, Malignant, Normal]`, hay thuật toán Grad-CAM pre-softmax. 100% suy luận chạy On-Device.

---

## 1. Tổng hợp 8 vấn đề đã khắc phục (TDD: viết test tái hiện trượt trước → sửa đạt)

### Nhóm A — Chống mất dữ liệu
1. **Lỗi 1 — Tách biệt "Dọn dữ liệu trên máy" khỏi lệnh xóa đám mây**:
   - Bổ sung `localStorageService.purgeLocalOwnerDataOnly(ownerId)` xóa toàn bộ tệp cục bộ (ảnh CT, Grad-CAM/overlay, PDF), bảng mã hóa và SQLite của tài khoản trên máy hiện tại **mà không ghi tombstone và không thêm vào hàng đợi xóa Cloud Storage**.
   - `accountDeletionService.ts` (`wipeLocalDeviceDataForUser`) chuyển sang gọi `purgeLocalOwnerDataOnly(ownerId)`. Khi bác sĩ đăng nhập lại, toàn bộ hồ sơ và tệp đã sao lưu được khôi phục nguyên vẹn.
2. **Lỗi 2 — Bảo toàn danh sách sao lưu khi sửa ca trên máy chưa tải đủ ảnh**:
   - `CaseEntity` lưu ảnh chụp metadata đám mây gần nhất (`remoteCloudImages`, `remoteCloudReports`, `remoteImageCount`, `remoteAiSummary`) và danh sách ID ảnh/PDF thực sự đã bị bác sĩ xóa (`removedImageIds`, `removedReportIds`).
   - Khi Push ca bệnh, `SyncEngine` hợp nhất danh sách cục bộ với danh sách từ đám mây (chỉ loại bỏ tệp đã bị bác sĩ xóa thật), bảo toàn `imageCount` và `aiSummary` nếu máy hiện tại chưa tải ảnh về.
3. **Lỗi 3 — Tên tệp PDF duy nhất & dung lượng thật**:
   - `PdfReportService.exportCasePdf` gắn dấu thời gian kèm hậu tố ngắn vào tên tệp (`BaoCao_CT_{caseCode}_{lang}_{YYYYMMDD_HHmmssSSS}_{rand}.pdf`), không còn ghi đè bản xuất cũ.
   - Dung lượng tệp (`fileSize`, `byteSize`) và `sha256` được đọc trực tiếp từ tệp vật lý qua `getLocalFileMetadata` (Native Kotlin + Node fallback), bỏ hoàn toàn chuỗi ghi cứng `'1.2 MB'`.
   - Khi khôi phục bản PDF cũ từ `v1.0.25` bị trùng tên, `SyncEngine` tự tách tên cục bộ theo `cr.id` để tránh ghi đè nhau.

### Nhóm B — Quản lý tệp sao lưu & kiểm tra toàn vẹn
4. **Lỗi 4 (4a, 4b, 4c) — Hàng đợi xóa tệp Cloud Storage bền vững**:
   - Thêm bảng mã hóa `cloudDeleteQueue` (`PendingCloudDeleteEntity`) lưu bền vững theo `ownerId`.
   - `removeCTImage` (4a) và `deleteExportedPdf` (4b) tự động đẩy `cloudStoragePath` vào `cloudDeleteQueue` và đánh dấu ca bệnh `pending` để đồng bộ cập nhật Firestore. `ExportPdfScreen` chỉ gỡ khỏi hàng đợi khi lệnh xóa trả về thành công (hoặc `404`).
   - Với Tombstone (4c), `SyncEngine` chỉ gọi `markTombstoneSynced` khi **cả** tài liệu Firestore lẫn toàn bộ `cloudStoragePaths` đều xóa thành công; các đường dẫn lỗi mạng được giữ lại qua `updateTombstoneProgress` để thử lại các lần sau.
5. **Lỗi 5 — Tính SHA-256 thật & tải về tệp tạm có đối chiếu toàn vẹn**:
   - Gỡ bỏ chuỗi SHA-256 của chuỗi rỗng (`e3b0c442...`) trong `caseRepository.ts`.
   - `LungCtPipelineModule.kt` (`uploadFileToFirebaseStorage`) vừa stream upload vừa tính `SHA-256` thật và `byteSize` thật, trả về để cập nhật vào bản ghi cục bộ và Firestore.
   - `downloadFileFromFirebaseStorage` tải về tệp tạm `*.tmp.<ts>`, đối chiếu `Content-Length` và `SHA-256` (hoặc `expectedByteSize` với các bản sao lưu cũ từ `v1.0.25`), chỉ đổi tên sang tệp đích khi khớp; nếu lỗi mạng hoặc sai hash thì xóa ngay tệp tạm và báo lỗi.

### Nhóm C — Quyền, sự đồng ý & tính nhất quán
6. **Lỗi 6 — Hỏi ý kiến bác sĩ trước khi sao lưu & tùy chọn chỉ dùng Wi-Fi**:
   - Thêm `CloudBackupPreference` theo từng `ownerId` (`prompted`, `enabled`, `wifiOnly`, mặc định `enabled: false`, `wifiOnly: true`). Các tài khoản nâng cấp từ `v1.0.25` sẽ được hỏi lại đúng 1 lần sau khi đăng nhập.
   - Thêm hộp thoại xin xác nhận 1 lần ở `DoctorHomeScreen` và cụm công tắc **"Sao lưu ảnh CT và phiếu PDF"** + **"Chỉ tải lên khi có Wi-Fi"** trong tab **Tôi** (`DoctorProfileScreen`). Tắt công tắc chỉ ngừng tải tệp mới, không xóa tệp cũ trên đám mây.
   - Cả `SyncEngine` và `ExportPdfScreen` đều kiểm tra `checkCloudMediaUploadAllowed(ownerId)` trước khi tải tệp mới lên Cloud Storage.
7. **Lỗi 7 — Siết `infra/firebase/storage.rules` & xử lý từ chối ghi đè an toàn**:
   - `storage.rules` dùng `firestore.exists(...)` và `firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data` để chỉ cho phép bác sĩ có `role == 'doctor'` và `status == 'active'` được `read`, `delete` và `create` (không cấp `update` và ràng buộc `resource == null` để chặn ghi đè).
   - Bổ sung kiểm thử liên dịch vụ Firestore + Storage Emulator (`tests/security/storage_rules_emulator.test.mjs`) cho đủ các trường hợp: bác sĩ active, bác sĩ khác, tài khoản bị khóa (`locked`), chờ duyệt (`pending`), quản trị viên (`admin`), ghi đè, sai MIME, quá `20 MB` / `25 MB`, chưa đăng nhập.
   - Khi upload gặp HTTP `403` do tệp đã được tải lên ở phiên trước (rules chặn ghi đè), `storageBackupService.ts` kiểm tra metadata đối tượng từ xa (`getFirebaseStorageObjectMetadata` / `getMetadata`): nếu tệp tồn tại trên Storage của chính bác sĩ và khớp dung lượng thì đánh dấu `synced` thay vì lặp lỗi mãi; nếu bị 403 do tài khoản khóa/chờ duyệt thì báo lỗi thật.
8. **Lỗi 8 (8a, 8b) — Đồng bộ nội dung hướng dẫn & không gửi `originalFileName` lên đám mây**:
   - Cập nhật `vi.json`, `en.json`, `SyncCenterModal.tsx` và `AuthContext.tsx` phản ánh đúng cơ chế AI chạy 100% On-Device kết hợp sao lưu tùy chọn qua Firebase Cloud Storage (mặc định Wi-Fi).
   - Gỡ bỏ hoàn toàn `originalFileName` khỏi payload `cloudImages` gửi lên Firestore và `customMetadata` của Cloud Storage để tránh rò rỉ PHI.

---

### Cải tiến độ tin cậy bổ sung cùng bản `v1.0.26`
- **Đồng bộ `cloudReports` ngay sau khi xuất PDF trực tuyến**: `markExportedPdfCloudBackedUp` tự đánh dấu ca bệnh cha sang `pending` (tăng `revision`) và `ExportPdfScreen` kích hoạt `SyncEngine.syncAll` ngay sau khi upload PDF thành công để máy thứ hai nhận được phiếu PDF mới ngay lập tức.
- **Mã ca bệnh tăng đơn điệu (`CA-YYYY-NNNNNN`)**: `createCase` tính `maxSeq + 1` từ danh sách mã ca trong năm hiện tại, không bị trùng mã sau khi xóa vĩnh viễn ca cũ.
- **Cloud Function CN2 chỉ định tường minh bucket `lungct1.firebasestorage.app`**: `onAccountDeletionRequestUpdated` dùng `admin.storage().bucket(STORAGE_BUCKET_NAME)` để tránh trỏ nhầm đuôi `.appspot.com` khi xóa tệp của tài khoản đã duyệt xóa.
- **Kích hoạt `AUTH-08` trong `AuthContext`**: khi `onAuthStateChanged` phát hiện tài khoản có `status === 'locked'`, tự động gọi `purgeSyncedDataOnAccountLocked(uid)` trước khi đăng xuất (dọn hồ sơ đã đồng bộ, giữ nguyên ca nháp chưa đồng bộ).
- **Gạt bật công tắc sao lưu trong tab Tôi tự kích hoạt đồng bộ & cô lập mock store**: `DoctorProfileScreen` gọi `SyncEngine.syncAll` ngay khi bật công tắc (nếu trực tuyến), và `AIImageResultScreen` chỉ đăng ký `subscribeDoctorStore` cho tài khoản demo nội bộ, không ảnh hưởng bác sĩ thật.

---

## 2. Kết quả kiểm thử tự động & đóng gói Release (`v1.0.26`)

- **Kiểm tra tĩnh:** `npm run typecheck` (`0` lỗi), `npm run lint` (`0` lỗi, `0` cảnh báo).
- **Jest Sandbox (`npm test -- --watchAll=false`):** **27/27 test suites, 218/218 tests PASS (100%)**, bao gồm bộ hồi quy TDD mới `cloudStorageFixesV26.test.ts` (10/10 PASS).
- **Cloud Functions v2 (`infra/firebase/functions`):** `tsc` `0` lỗi, **2/2 tests PASS**.
- **Firebase Emulator (`--only firestore,storage`):**
  - Firestore Security Rules (`tests/security/firestore_rules_emulator.test.mjs`): **12/12 PASS (100%)**.
  - Cloud Storage Security Rules (`tests/security/storage_rules_emulator.test.mjs`, kiểm tra chéo `firestore.get` sang `users/{uid}`): **10/10 PASS (100%)**.
- **Đóng gói APK Release (`./gradlew.bat assembleRelease`):** `BUILD SUCCESSFUL` (1m 10s, 636 tasks).
  - Đường dẫn: `release/android/LungCT_v1.0.26_release.apk`
  - Dung lượng: `585,512,932 bytes` (`558,39 MiB / 585,51 MB`)
  - SHA-256: `1C2DB06063A1F06E6A3BF00DA701ED0526751648D512D6B69B05230D4A94997D`
  - Xác minh `aapt2`: `package='com.anonymous.mobile'`, `versionCode='27'`, `versionName='1.0.26'`, `allowBackup=false`, `0` quyền `SYSTEM_ALERT_WINDOW`.
- **Kiểm thử trên điện thoại thật:** Chưa thực hiện ở phiên này (chờ người dùng kết nối thiết bị, Publish `infra/firebase/storage.rules` và gửi ảnh minh chứng 6 kịch bản vào `docs/evidence/cloud-storage/ket-qua-kiem-thu-v1.0.26.md`).

---

## 3. Lưu ý triển khai quy tắc Storage trước khi thử trên điện thoại thật

Tệp `infra/firebase/storage.rules` đã được cập nhật cục bộ và kiểm thử trên Emulator nhưng **chưa tự động deploy**. Trước khi kiểm thử mục 6 trên điện thoại thật, cần Publish nội dung `infra/firebase/storage.rules` lên **Firebase Console → Storage → Rules** (dự án `lungct1`).
