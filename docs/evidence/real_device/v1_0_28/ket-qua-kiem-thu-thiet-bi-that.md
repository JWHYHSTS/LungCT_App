# Kết quả kiểm thử thực tế trên thiết bị — LungCT Android v1.0.28 (Build 29)

- **Ngày kiểm thử**: `02/01/2027`
- **Phiên bản APK**: `release/android/LungCT_v1.0.28_release.apk` (`versionCode = 29`, `versionName = 1.0.28`, `585,472,580` bytes, SHA-256 `BA29BB7FF95BDC74D688BF0DC08D141D6A1AC8B29386A609A7C4F8556F709854`)
- **Thiết bị tham gia**:
  - **Máy 1 (Điện thoại thật)**: Xiaomi Redmi Note 12 Turbo (`3f385c90`, `23049RAD8C`, Android 13, cài đè `adb install -r` từ `v1.0.25` lên `v1.0.28`).
  - **Máy 2 (Máy ảo Android)**: `emulator-5554` (`sdk_gphone64_x86_64`, API 34, đăng nhập mới cùng tài khoản bác sĩ `haidangblck15@gmail.com`).
- **Hạ tầng đám mây**: Firebase Blaze (`lungct1`, Firestore + Cloud Storage `gs://lungct1.firebasestorage.app` + Cloud Functions v2 `asia-southeast1`).

---

## 1. Bảng kết quả kiểm thử thực tế đã chạy

| STT | Kịch bản kiểm thử | Phạm vi liên quan | Kết quả thực tế | Minh chứng |
| :-: | :--- | :--- | :---: | :--- |
| **1** | Cài đè `adb install -r` từ `v1.0.25` lên `v1.0.28` không mất dữ liệu cũ | `v1.0.27` / `v1.0.28` | **ĐẠT** (`5` ca nháp, `2` ca hoàn tất giữ nguyên; `AppInfoAiScreen` hiện `LungCT Android v1.0.28 (Build 29)`) | `01_home_after_login.png`, `06_app_info_ai.png` |
| **2** | Bỏ hộp thoại hỏi sao lưu khi đăng nhập; tài khoản mới mặc định tắt, tài khoản cũ giữ nguyên lựa chọn | `v1.0.28` Việc 1 | **ĐẠT** (Xiaomi giữ trạng thái **Đang bật** từ trước; Máy 2 đăng nhập mới không hiện hộp thoại và công tắc sao lưu mặc định **Đang tắt**) | `01_home_after_login.png`, `t04a_emu_device2_home_no_prompt.png`, `t04b_emu_device2_sync_restored.png` |
| **3** | Chuyển công tắc sao lưu vào Trung tâm đồng bộ; đồng nhất 8 hàng tab Tôi; kiểm tra cả Sáng & Tối | `v1.0.28` Việc 2 & 3 | **ĐẠT** (bật/tắt trong Trung tâm đồng bộ cập nhật ngay phụ đề tab Tôi; Sáng & Tối không bị cắt chữ) | `02a_profile_light.png`, `02b_profile_dark.png`, `03a/b/c/d_sync_backup_*.png`, `05_user_guide.png`, `04_ai_result.png` |
| **4** | Mã ca mới gắn hậu tố thiết bị, tạo ca ngoại tuyến cùng lúc trên 2 máy không trùng mã | `v1.0.27` Lỗi 2 | **ĐẠT** (tắt mạng đồng thời trên cả 2 máy lúc 11:51 → Xiaomi tạo **`CA-2027-000002-ZWM8`**, Máy 2 tạo **`CA-2027-000002-7GNG`**, ca cũ `CA-2026-000005` giữ nguyên) | `t01_new_case_device_code.png`, `t06a_offline_case_xiaomi.png`, `t06b_offline_case_emu.png` |
| **5** | Xuất phiếu PDF 2 lần liên tiếp tạo 2 tệp riêng biệt kèm dung lượng thật | `v1.0.26` Lỗi 3 | **ĐẠT** (tạo 2 tệp `..._114136921_isu1.pdf` và `..._114145068_m8p4.pdf`, dung lượng thật **`509 KB`**, tự sao lưu **`Đã sao lưu`**) | `t02_two_pdfs_real_size.png` |
| **6** | Xóa ảnh CT khi tắt mạng rồi bật Wi-Fi đồng bộ xóa trên Cloud Storage | `v1.0.26` Lỗi 4 | **ĐẠT** (tắt Wi-Fi/4G xóa lát cắt #2 → còn `1 ảnh CT`; bật Wi-Fi đồng bộ thành công `0 mục chưa đồng bộ`, `0 lỗi`) | `t03a_sync_uploaded_2img_2pdf.png`, `t03b_offline_deleted_slice2.png`, `t03c_reconnected_delete_synced.png` |
| **7** | Đăng nhập Máy 2 khôi phục ảnh CT & phiếu PDF từ Cloud Storage (bao gồm ảnh cũ từ `v1.0.25`) | `v1.0.26` Lỗi 2 & 5, `v1.0.27` Lỗi 4b | **ĐẠT** (Máy 2 tự kéo và khôi phục thành công **`27 tệp`** gồm `CA-2026-000008` 11 ảnh, `CA-2026-000005` 5 ảnh từ `v1.0.25` và ca thử nghiệm `CA-2027-000001-ZWM8`, `0` lỗi) | `t04b_emu_device2_sync_restored.png` |
| **8** | Ảnh đã xóa ở Máy 1 (Xiaomi) tự xóa trên Máy 2 khi Pull và không bị Máy 2 đẩy ngược lại sau khi sửa nhận xét | `v1.0.27` Lỗi 1 | **ĐẠT** (Xiaomi xóa ảnh #1 và đồng bộ → Máy 2 đồng bộ tự cập nhật về **`0 ảnh CT`** → Máy 2 nhập nhận xét `Test_L1_May2` và đồng bộ lại → cả 2 máy đều giữ **`0 ảnh CT`** và nhận đầy đủ `Test_L1_May2`) | `t05_cross_device_delete_verified.png` |

---

## 2. Các kịch bản chưa chạy tay trên tài khoản chính (đã kiểm chứng bằng Jest & Firebase Emulator)

Để tránh làm gián đoạn phiên làm việc hoặc khóa nhầm tài khoản bác sĩ chính trên thiết bị, 3 kịch bản dưới đây **chưa thực hiện tay trên tài khoản thật** và hiện đang được bảo chứng ở tầng kiểm thử tự động:

1. **Dọn dữ liệu trên máy rồi đăng nhập lại** (`v1.0.26` Lỗi 1): Đã PASS trên Jest (`cloudStorageFixesV26.test.ts`).
2. **Khóa tài khoản bác sĩ để kiểm tra chặn Storage & xóa tệp vật lý AUTH-08** (`v1.0.26` Lỗi 7 & `v1.0.27` Lỗi 3): Đã PASS 10/10 kịch bản trên **Firebase Storage Emulator** (`storage_rules_emulator.test.mjs`) và PASS trên Jest (`v27BugFixes.test.ts` — Lỗi 3).
3. **Ngắt mạng đúng giữa lúc tải tệp để ép `restoreFileFromCloudBackup` trả lỗi** (`v1.0.27` Lỗi 4a): Đã PASS trên Jest (`v27BugFixes.test.ts` — Lỗi 4a).

*(Khuyến nghị: nếu muốn kiểm thử tay thêm 3 kịch bản trên, nên tạo 1 tài khoản bác sĩ thử nghiệm riêng rồi khóa/dọn máy trên tài khoản thử nghiệm đó.)*
