# Bảng câu chữ đã đổi và chuỗi đã xóa — LungCT v1.0.28

- Tổng khóa trước khi rút gọn: **981**
- Tổng khóa sau khi rút gọn: **599** (giữ đối xứng 100% giữa i.json và en.json)
- Số chuỗi đã cập nhật / thêm mới: **205**
- Số chuỗi dư thừa đã xóa (đã kiểm tra không còn dùng trong toàn mã nguồn): **385**

## 1. Danh sách chuỗi đã đổi / thêm mới

| Màn hình | Khóa | Câu cũ | Câu mới |
| :--- | :--- | :--- | :--- |
| Trạng thái tài khoản | msg.msg_07 | Tài khoản đã bị khóa. Liên hệ quản trị viên. Dữ liệu chưa đồng bộ được giữ an toàn trên máy. | Tài khoản đã bị khóa. Liên hệ quản trị viên; dữ liệu chưa đồng bộ vẫn được giữ trên máy. |
| Trang chủ / Ngoại tuyến | msg.msg_08 | Không kết nối được máy chủ. Bạn vẫn có thể làm việc ngoại tuyến; dữ liệu sẽ được đồng bộ sau. | Không kết nối được máy chủ. Bạn vẫn làm việc được và đồng bộ khi có mạng. |
| Đăng nhập | ui.quen_mat_khau_va_ang_ky_can_ket_noi_mang_lan_ang | Đăng nhập, đăng ký và đặt lại mật khẩu cần kết nối mạng qua Firebase. Phiên đã đăng nhập vẫn suy luận AI ngoại tuyến trên thiết bị; mật khẩu không bao giờ lưu nguyên văn. | Đăng nhập, đăng ký và đặt lại mật khẩu cần mạng. Sau khi đăng nhập, AI vẫn chạy trên điện thoại khi ngoại tuyến. |
| Đăng ký | ui.thong_tin_ban_vua_nhap_se_khong_uoc_luu | Các thông tin bạn vừa nhập sẽ không được lưu. Bạn có chắc chắn muốn quay lại? | Thông tin bạn vừa nhập sẽ không được lưu. Bạn muốn quay lại? |
| Quên mật khẩu | ui.nhap_email_a_ang_ky_neu_email_hop_le_ban_se_nhan | Nhập email đã đăng ký. Nếu email hợp lệ, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu. | Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu. |
| Trang chủ | ui.adaptive_aacnnvit_phan_tich_khong_can_mang | Adaptive AACNN–ViT · phân tích không cần mạng | Phân tích ảnh CT trên điện thoại, không cần mạng. |
| Trang chủ | ui.mo_hinh_phan_tich_chua_san_sang_tren_thiet_bi_na | Mô hình phân tích chưa sẵn sàng trên thiết bị này. Không thể phân tích ảnh. | Mô hình AI chưa sẵn sàng. Không thể phân tích ảnh lúc này. |
| Trang chủ | ui.chon_benh_nhan_huong_dan | Chọn bệnh nhân có sẵn từ danh sách hoặc tạo bệnh nhân mới để bắt đầu: | Chọn bệnh nhân có sẵn hoặc thêm bệnh nhân mới: |
| Thêm / Sửa bệnh nhân | doctor_detail.patient_form_desc | Nhập các thông tin hành chính của bệnh nhân. Các trường có dấu (*) là bắt buộc trong biểu mẫu này. | Nhập thông tin bệnh nhân. Các mục có dấu (*) là bắt buộc. |
| Thêm / Sửa bệnh nhân | doctor_detail.discard_dialog_body | Các thông tin bạn vừa nhập vào biểu mẫu sẽ bị xóa hoàn toàn khỏi phiên làm việc này. | Thông tin bạn vừa nhập sẽ không được lưu. |
| Chi tiết bệnh nhân | doctor_detail.patient_create_case_btn | + Tạo ca chụp mới cho bệnh nhân này | + Tạo ca mới |
| Chi tiết bệnh nhân | doctor_detail.patient_case_history_title | Lịch sử ca bệnh ({{count}}) | Lịch sử ca ({{count}}) |
| Chi tiết bệnh nhân | doctor_detail.patient_empty_cases_title | Bệnh nhân chưa có ca chụp cắt lớp nào. Hãy bấm nút Tạo ca chụp mới để bắt đầu. | Chưa có ca nào. Bấm "+ Tạo ca mới" để bắt đầu. |
| Chi tiết bệnh nhân | doctor_detail.patient_menu_body | Chọn thao tác bạn muốn thực hiện với hồ sơ này. | Chọn thao tác cho bệnh nhân này. |
| Chi tiết bệnh nhân | doctor_detail.patient_menu_delete | Xóa mềm bệnh nhân vào thùng rác | Chuyển bệnh nhân vào thùng rác |
| Chi tiết bệnh nhân | doctor_detail.trash_confirm_title | Xác nhận xóa mềm bệnh nhân? | Chuyển bệnh nhân vào thùng rác? |
| Chi tiết bệnh nhân | doctor_detail.trash_confirm_body | Bệnh nhân {{name}} ({{code}}) và tất cả các ca chụp liên quan sẽ được chuyển vào thùng rác. Dữ liệu có thể mất khi khởi động lại ứng dụng. | Chuyển bệnh nhân {{name}} ({{code}}) và các ca liên quan vào thùng rác? Bạn có thể khôi phục sau. |
| Chi tiết bệnh nhân | doctor_detail.trash_confirm_btn | Xóa vào thùng rác | Chuyển vào thùng rác |
| Chi tiết ca | doctor_detail.case_not_found_title | Không tìm thấy ca bệnh | Không tìm thấy ca |
| Chi tiết ca | doctor_detail.case_not_found_body | Mã ca bệnh không tồn tại hoặc đã bị xóa khỏi phiên làm việc. | Ca này không tồn tại hoặc đã bị xóa. |
| Chi tiết ca | doctor_detail.case_total_images | Tổng số: {{count}} ảnh lát cắt | Tổng số: {{count}} ảnh CT |
| Chi tiết ca | doctor_detail.case_grid_title | Lưới ảnh lát cắt ({{count}}) | Ảnh CT ({{count}}) |
| Chi tiết ca | doctor_detail.case_empty_images_title | Chưa có ảnh lát cắt nào | Chưa có ảnh CT |
| Chi tiết ca | doctor_detail.case_empty_images_body | Nhấn nút "+ Thêm ảnh CT" phía trên để nạp ảnh cắt lớp cho ca này. | Bấm "+ Thêm ảnh CT" để thêm ảnh cho ca này. |
| Chi tiết ca | doctor_detail.case_notes_saved_prefix | Đã lưu mã hóa cục bộ lúc {{time}} | Đã lưu lúc {{time}} |
| Chi tiết ca | doctor_detail.case_notes_helper | Dữ liệu nhận xét được mã hóa SQLCipher cục bộ và tự đồng bộ khi trực tuyến. | Nhận xét được lưu trên máy và đồng bộ khi có mạng. |
| Chi tiết ca | doctor_detail.case_notes_locked_helper | Hồ sơ đã hoàn tất — nhận xét được khóa cố định theo quy tắc BR-CASE-02. | Ca đã hoàn tất, không thể sửa nhận xét. |
| Chi tiết ca | doctor_detail.case_complete_btn | Hoàn tất ca bệnh | Hoàn tất ca |
| Chi tiết ca | doctor_detail.case_complete_disabled_reason | Cần có ít nhất 1 ảnh CT và không có ảnh đang phân tích để hoàn tất ca. | Cần ít nhất 1 ảnh CT và không có ảnh đang phân tích. |
| Chi tiết ca | doctor_detail.case_completed_read_only_banner_title | Hồ sơ ca bệnh đã hoàn tất | Ca đã hoàn tất |
| Chi tiết ca | doctor_detail.case_completed_read_only_banner | Ca bệnh đã hoàn tất và được khóa theo quy tắc y tế BR-CASE-02 (Chế độ chỉ đọc). Không thể thêm, xóa ảnh lát cắt hoặc thay đổi nhận xét. | Ca đã hoàn tất, chỉ xem được. |
| Chi tiết ca | doctor_detail.case_source_picker_title | Nạp ảnh cắt lớp ngực CT | Thêm ảnh CT |
| Chi tiết ca | doctor_detail.case_source_gallery | Chọn từ Thư viện ảnh (Photo Gallery) | Chọn 1 ảnh từ thư viện |
| Chi tiết ca | doctor_detail.case_source_camera | Chụp trực tiếp từ Máy ảnh (Camera) | Chụp bằng camera |
| Chi tiết ca | doctor_detail.case_complete_confirm_title | Xác nhận hoàn tất ca bệnh | Hoàn tất ca? |
| Chi tiết ca | doctor_detail.case_complete_confirm_body | Bạn đang chuẩn bị chốt ca {{code}} với {{count}} ảnh lát cắt. Các ảnh phân tích đạt sẽ được ghi nhận vào báo cáo. | Chốt ca {{code}} với {{count}} ảnh CT? Sau khi hoàn tất, ca chỉ xem được. |
| Chi tiết ca | doctor_detail.case_menu_title | Tùy chọn ca bệnh | Tùy chọn ca |
| Chi tiết ca | doctor_detail.case_menu_body | Chọn thao tác muốn thực hiện với ca bệnh này. | Chọn thao tác cho ca này. |
| Chi tiết ca | doctor_detail.case_menu_delete | Xóa mềm ca bệnh vào Thùng rác | Chuyển ca vào thùng rác |
| Chi tiết ca | doctor_detail.case_delete_confirm_title | Xác nhận xóa mềm ca bệnh? | Chuyển ca vào thùng rác? |
| Chi tiết ca | doctor_detail.case_delete_confirm_body | Ca bệnh {{code}} sẽ được chuyển vào thùng rác và có thể khôi phục sau. | Chuyển ca {{code}} vào thùng rác? Bạn có thể khôi phục sau. |
| Chi tiết ca | doctor_detail.case_photo_taken_title | Đã chụp ảnh CT thành công | Đã chụp ảnh CT |
| Chi tiết ca | doctor_detail.case_file_loaded_title | Đã nạp tệp ảnh thực tế | Đã thêm ảnh CT |
| Chi tiết ca | doctor_detail.case_image_loaded_body | Đã nạp tệp: {{name}}. <br> Ảnh đã được lưu an toàn trong thư mục ứng dụng và sẵn sàng để phân tích On-Device AI. | Đã thêm {{name}}. Ảnh đã lưu trên máy và sẵn sàng phân tích AI. |
| Chi tiết ca | doctor_detail.case_completed_success_title | Hoàn tất ca bệnh thành công | Đã hoàn tất ca |
| Chi tiết ca | doctor_detail.case_completed_success_body | Ca bệnh {{code}} đã được hoàn tất và lưu trữ an toàn trong kho mã hóa. | Ca {{code}} đã được hoàn tất và lưu trên máy. |
| Kết quả AI | doctor_detail.ai_result_empty_body | Ca bệnh này chưa có ảnh CT hoặc chỉ số ảnh không tồn tại. | Ca này chưa có ảnh CT hoặc ảnh không tồn tại. |
| Kết quả AI | doctor_detail.ai_banner_fail_title | Không thể phân tích ảnh này (MSG-10) | Không phân tích được ảnh |
| Kết quả AI | doctor_detail.ai_banner_fail_body | Không thể phân tích ảnh này. Vui lòng thử lại hoặc kiểm tra thông báo lỗi. | Không phân tích được ảnh này. Hãy thử lại hoặc chọn ảnh khác. |
| Kết quả AI | doctor_detail.ai_banner_nocam_title | Không thể tạo Grad-CAM (MSG-11) | Không tạo được Grad-CAM |
| Kết quả AI | doctor_detail.ai_banner_nocam_body | Phân loại AI thành công nhưng nhánh giải thích Grad-CAM không thể trích xuất bản đồ nhiệt từ lát cắt này. | Đã có kết quả phân loại nhưng không tạo được bản đồ nhiệt Grad-CAM cho ảnh này. |
| Kết quả AI | doctor_detail.ai_disclaimer_title | Kết quả AI chỉ hỗ trợ tham khảo | Kết quả AI chỉ để tham khảo |
| Kết quả AI | doctor_detail.ai_disclaimer_body | Không thay thế kết luận chẩn đoán của bác sĩ. Bản đồ nhiệt Grad-CAM thể hiện vùng ảnh đóng góp vào dự đoán của nhánh CNN, không phải vị trí khối u đã được sinh thiết xác nhận. | Không thay thế kết luận của bác sĩ; điểm dự đoán không phải xác suất mắc bệnh. Grad-CAM cho biết vùng ảnh mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u. |
| Kết quả AI | doctor_detail.ai_btn_running | Đang phân tích On-Device... | Đang phân tích... |
| Kết quả AI | doctor_detail.ai_btn_run_slice | Chạy phân tích AI Lát Cắt Này (FP32) | Phân tích ảnh CT này |
| Kết quả AI | doctor_detail.ai_source_real_device | Thiết bị thực tế (ViT ONNX + Fusion TFLite) | Chạy trên điện thoại |
| Kết quả AI | doctor_detail.ai_busy_body | Tiến trình suy luận AI Edge FP32 đang được thực thi. Vui lòng không bấm liên tiếp. | Đang phân tích ảnh. Vui lòng đợi xong. |
| Kết quả AI | doctor_detail.ai_run_success_title | Phân tích On-Device Hoàn Tất | Đã phân tích xong |
| Kết quả AI | doctor_detail.ai_run_success_body | Mô hình trên thiết bị đã phân tích thành công lát cắt #{{slice}}: <br> - Kết luận: {{cls}} <br> - Lành tính: {{benign}}% <br> - Ác tính: {{malignant}}% <br> - Bình thường: {{normal}}% <br> - Độ trễ ViT: {{vit}} ms <br> - Độ trễ Fusion: {{fusion}} ms <br> (Kết quả đã được mã hóa và lưu trữ an toàn) | Lát cắt #{{slice}}: {{cls}} (Lành tính {{benign}}% · Ác tính {{malignant}}% · Bình thường {{normal}}%). Thời gian: ViT {{vit}} ms, Fusion {{fusion}} ms. |
| Kết quả AI | doctor_detail.ai_device_file_success_body | Đã phân tích tệp: {{name}} <br> - Kết luận: {{cls}} <br> - Lành tính: {{benign}}% <br> - Ác tính: {{malignant}}% <br> - Bình thường: {{normal}}% <br> - Độ trễ ViT: {{vit}} ms <br> - Độ trễ Fusion: {{fusion}} ms | Tệp {{name}}: {{cls}} (Lành tính {{benign}}% · Ác tính {{malignant}}% · Bình thường {{normal}}%). Thời gian: ViT {{vit}} ms, Fusion {{fusion}} ms. |
| Kết quả AI | doctor_detail.ai_error_title | Lỗi phân tích AI (MSG-10) | Không phân tích được ảnh |
| Kết quả AI | doctor_detail.ai_error_default_msg | Không thể thực hiện suy luận on-device cho lát cắt này. | Không thể phân tích ảnh CT này trên điện thoại. |
| Kết quả AI | doctor_detail.ai_error_device_file_msg | Không thể giải mã hoặc suy luận tệp ảnh đã chọn. | Không đọc hoặc không phân tích được ảnh đã chọn. |
| Kết quả AI | doctor_detail.ai_watermark_real | ON-DEVICE AI THỰC | CHẠY TRÊN ĐIỆN THOẠI |
| Kết quả AI | doctor_detail.on_device | Trên thiết bị (On-Device) | Trên điện thoại |
| Xuất phiếu PDF | doctor_detail.export_pdf_title | Xuất PDF | Xuất phiếu PDF |
| Xuất phiếu PDF | doctor_detail.pdf_config_card_title | Cấu hình báo cáo | Tùy chọn phiếu PDF |
| Xuất phiếu PDF | doctor_detail.pdf_config_case_desc | Báo cáo chẩn đoán ca {{code}} ({{name}}) | Phiếu PDF ca {{code}} ({{name}}) |
| Xuất phiếu PDF | doctor_detail.pdf_lang_label | Ngôn ngữ tài liệu | Ngôn ngữ phiếu PDF |
| Xuất phiếu PDF | doctor_detail.pdf_attach_gradcam | Đính kèm bản đồ nhiệt Grad-CAM của từng lát cắt | Kèm bản đồ nhiệt Grad-CAM |
| Xuất phiếu PDF | doctor_detail.pdf_attach_suspicious_overlay | Đính kèm ảnh viền phổi & vùng ảnh hưởng cao (Grad-CAM) | Kèm ảnh vùng ảnh hưởng cao |
| Xuất phiếu PDF | doctor_detail.pdf_persisted_tag | Lưu trữ an toàn trên thiết bị | Lưu trên máy |
| Xuất phiếu PDF | doctor_detail.pdf_empty_history | Chưa có bản báo cáo nào được tạo cho ca này. Hãy bấm "Tạo báo cáo PDF mới" ở trên. | Chưa có phiếu PDF nào. Bấm "Tạo phiếu PDF mới" ở trên. |
| Xuất phiếu PDF | doctor_detail.pdf_generate_btn | Tạo báo cáo PDF mới | Tạo phiếu PDF mới |
| Xuất phiếu PDF | doctor_detail.pdf_history_title | Tài liệu đã tạo ({{count}}) | Phiếu PDF đã tạo ({{count}}) |
| Xuất phiếu PDF | doctor_detail.pdf_generating_hint | Đang biên dịch tệp PDF y tế cục bộ... | Đang tạo phiếu PDF... |
| Xuất phiếu PDF | doctor_detail.pdf_success_title | Xuất PDF thành công | Đã tạo phiếu PDF |
| Xuất phiếu PDF | doctor_detail.pdf_success_body | Đã biên dịch thành công tệp {{fileName}} ({{size}}). Tệp đã được lưu vào bộ nhớ máy, sẵn sàng để xem hoặc chia sẻ. | Đã tạo phiếu {{fileName}} ({{size}}). |
| Xuất phiếu PDF | doctor_detail.pdf_error_title | Lỗi xuất tài liệu | Không tạo được phiếu PDF |
| Xuất phiếu PDF | doctor_detail.pdf_phi_warning_title | Tuân thủ bảo mật dữ liệu y tế (PHI) | Lưu ý khi chia sẻ phiếu PDF |
| Xuất phiếu PDF | doctor_detail.pdf_phi_warning_body | Tài liệu PDF chứa thông tin định danh và hình ảnh chẩn đoán của bệnh nhân. Chỉ chia sẻ với các nhân viên y tế có thẩm quyền qua các kênh trao đổi an toàn. | Phiếu PDF có thông tin bệnh nhân. Chỉ chia sẻ cho người có thẩm quyền. |
| Xuất phiếu PDF | doctor_detail.pdf_share_confirm_title | Chia sẻ dữ liệu nhạy cảm? | Chia sẻ phiếu PDF? |
| Xuất phiếu PDF | doctor_detail.pdf_share_confirm_body | Tệp "{{file}}" chứa thông tin chẩn đoán của bệnh nhân {{name}}. Bạn có chắc chắn muốn chia sẻ tệp này không? | Phiếu "{{file}}" có thông tin của bệnh nhân {{name}}. Chỉ chia sẻ cho người có thẩm quyền. |
| Quản trị viên | admin.privacy_notice | Không hiển thị dữ liệu bệnh nhân, ca hay ảnh CT của tài khoản này (BR-OWN-03). | Không hiển thị thông tin bệnh nhân, ca hay ảnh CT của tài khoản này. |
| Quản trị viên | admin.approve_confirm_body | Bác sĩ {{name}} sẽ có quyền đăng nhập và thực hiện chẩn đoán hình ảnh trên hệ thống. | Cho phép bác sĩ {{name}} đăng nhập và sử dụng ứng dụng? |
| Quản trị viên | admin.lock_dialog_body | Tài khoản {{name}} sẽ bị vô hiệu hóa quyền truy cập hệ thống ngay lập tức. | Tài khoản {{name}} sẽ bị khóa quyền truy cập ngay lập tức. |
| Quản trị viên | admin.offline_banner_title | Đang ngoại tuyến — Dữ liệu lưu trong phiên | Đang ngoại tuyến |
| Quản trị viên | admin.offline_banner_body | Các thao tác duyệt và khóa tài khoản tạm thời bị vô hiệu hóa khi không có kết nối mạng (Q-22). | Không thể duyệt hoặc khóa tài khoản khi mất mạng. |
| Quản trị viên | admin.chart_note | Chỉ dữ liệu đã đồng bộ, không gồm kết quả giả lập; không có dữ liệu định danh bệnh nhân. | Chỉ gồm dữ liệu đã đồng bộ, không hiển thị thông tin bệnh nhân. |
| Quản trị viên | admin.logout_confirm_body | Bạn có chắc chắn muốn đăng xuất khỏi tài khoản Quản trị viên? | Bạn muốn đăng xuất khỏi tài khoản Quản trị viên? |
| Cài đặt | admin.settings_dialog_body_full | Tùy chỉnh ngôn ngữ hiển thị và chủ đề giao diện (Sáng / Tối / Theo hệ thống). | Chọn ngôn ngữ và giao diện sáng, tối hoặc theo hệ thống. |
| Tab Tôi | common.trash_subtitle | Khôi phục hoặc dọn dẹp ca và bệnh nhân đã xóa | Khôi phục hoặc xóa bệnh nhân và ca đã xóa |
| Tab Tôi | sync.profile_backup_on | (mới thêm) | Sao lưu ảnh và PDF: Đang bật |
| Tab Tôi | sync.profile_backup_off | (mới thêm) | Sao lưu ảnh và PDF: Đang tắt |
| Trung tâm đồng bộ | sync.online_desc | Sẵn sàng đồng bộ hai chiều hồ sơ bệnh án lên Cloud Firestore và sao lưu ảnh CT/PDF lên Cloud Storage theo tùy chọn của bạn. | Sẵn sàng đồng bộ hồ sơ bệnh nhân, ca và sao lưu ảnh CT, phiếu PDF theo lựa chọn của bạn. |
| Trung tâm đồng bộ | sync.offline_desc | Thiết bị đang ngoại tuyến. Mọi thay đổi mới được lưu an toàn vào bộ nhớ mã hóa trên máy (Local-First). | Đang ngoại tuyến. Thay đổi mới được lưu trên máy và đồng bộ khi có mạng. |
| Trung tâm đồng bộ | sync.outbox_title | Hàng đợi chờ gửi (Outbox) | Đang chờ đồng bộ |
| Trung tâm đồng bộ | sync.pending_patients | Hồ sơ bệnh nhân chờ gửi | Bệnh nhân chờ đồng bộ |
| Trung tâm đồng bộ | sync.pending_cases | Hồ sơ ca bệnh chờ gửi | Ca chờ đồng bộ |
| Trung tâm đồng bộ | sync.pending_media_backups | Ảnh CT & PDF chờ sao lưu Cloud | Ảnh CT và phiếu PDF chờ sao lưu |
| Trung tâm đồng bộ | sync.last_result_title | Phiên đồng bộ gần nhất | Đồng bộ gần nhất |
| Trung tâm đồng bộ | sync.last_result_pushed | Đã đẩy lên: {{patients}} bệnh nhân, {{cases}} ca bệnh | Đã gửi: {{patients}} bệnh nhân, {{cases}} ca |
| Trung tâm đồng bộ | sync.last_result_pulled | Đã tải về: {{patients}} bệnh nhân, {{cases}} ca bệnh | Đã tải về: {{patients}} bệnh nhân, {{cases}} ca |
| Trung tâm đồng bộ | sync.last_result_storage_uploaded | Cloud Storage: đã sao lưu {{images}} ảnh CT, {{pdfs}} báo cáo PDF | Đã sao lưu: {{images}} ảnh CT, {{pdfs}} phiếu PDF |
| Trung tâm đồng bộ | sync.last_result_storage_restored | Đã khôi phục từ Cloud Storage: {{count}} tệp | Đã khôi phục: {{count}} tệp |
| Trung tâm đồng bộ | sync.last_result_restore_failed | Không tải được từ Cloud Storage: {{images}} ảnh CT, {{pdfs}} phiếu PDF (sẽ thử lại ở lần đồng bộ sau). | Không tải được {{images}} ảnh CT, {{pdfs}} phiếu PDF. Sẽ thử lại ở lần đồng bộ sau. |
| Trung tâm đồng bộ | sync.last_result_conflicts | Cảnh báo xung đột giữ bản cục bộ: {{count}} mục | Có {{count}} mục xung đột, đang giữ bản trên máy. |
| Xuất phiếu PDF | sync.pdf_backed_up_cloud | Đã sao lưu Cloud | Đã sao lưu |
| Xuất phiếu PDF | sync.pdf_pending_cloud | Chờ sao lưu Cloud | Chờ sao lưu |
| Trung tâm đồng bộ | cloud_backup.section_title | (mới thêm) | Sao lưu |
| Trung tâm đồng bộ | cloud_backup.toggle_sub_on | Đang bật sao lưu riêng theo tài khoản để khôi phục khi đổi máy. | Lưu lên Cloud Storage để khôi phục khi đổi máy. |
| Trung tâm đồng bộ | cloud_backup.toggle_sub_off | Đang tắt — ngừng tải tệp mới lên Cloud Storage, không xóa tệp đã sao lưu trước đó. | Đang tắt. Tệp đã sao lưu trước đó vẫn được giữ. |
| Trung tâm đồng bộ | cloud_backup.skipped_wifi_only | Đang chờ Wi-Fi để tải ảnh CT & phiếu PDF lên Cloud Storage. | Đang chờ Wi-Fi để sao lưu ảnh CT và phiếu PDF. |
| Trung tâm đồng bộ | cloud_backup.skipped_disabled | Sao lưu ảnh CT & PDF đang tắt trong mục Tôi (chỉ đồng bộ hồ sơ văn bản). | Sao lưu ảnh CT và phiếu PDF đang tắt. Bạn có thể bật trong Trung tâm đồng bộ. |
| Thống kê | doctor_stats.banner_local | Số liệu thống kê được tổng hợp trực tiếp từ kho lưu trữ mã hóa cục bộ của bác sĩ. | Số liệu tổng hợp từ dữ liệu trên máy của bạn. |
| Thống kê | doctor_stats.unit_note | * Đơn vị thống kê: theo số ca khám (ca) và số ảnh CT (ảnh). | * Thống kê theo số ca và số ảnh CT. |
| Thống kê | doctor_stats.sync_formula_note | * Dữ liệu tổng hợp kỳ {{period}} từ SQLite mã hóa nội bộ thiết bị | * Tổng hợp kỳ {{period}} từ dữ liệu trên máy. |
| Thùng rác | trash.banner_body | Ca bệnh trong thùng rác có thể được khôi phục về danh sách làm việc hoặc xóa vĩnh viễn để giải phóng dung lượng ảnh CT và báo cáo. | Bạn có thể khôi phục ca đã xóa hoặc xóa vĩnh viễn. |
| Thùng rác | trash.banner_body_v2 | Hồ sơ trong thùng rác được phân nhóm theo Bệnh nhân và Ca bệnh. Khôi phục bệnh nhân sẽ khôi phục nhất quán các ca bệnh liên quan; xóa vĩnh viễn sẽ giải phóng ảnh CT, Grad-CAM, PDF và đồng bộ xóa lên đám mây. | Khôi phục bệnh nhân sẽ khôi phục cả các ca liên quan. Xóa vĩnh viễn không thể hoàn tác và xóa cả trên đám mây. |
| Thùng rác | trash.restore_case_title | Khôi phục ca bệnh | Khôi phục ca |
| Thùng rác | trash.restore_case_confirm_body | Khôi phục ca bệnh {{code}} về danh sách hoạt động? | Khôi phục ca {{code}} về danh sách? |
| Thùng rác | trash.case_options_title | Tùy chọn ca bệnh | Tùy chọn ca |
| Thùng rác | trash.case_options_body | Ca bệnh {{code}} đang trong thùng rác. Bạn muốn khôi phục về danh sách hay xóa vĩnh viễn khỏi máy? | Khôi phục ca {{code}} hay xóa vĩnh viễn? |
| Thùng rác | trash.hard_delete_case_title | Xóa vĩnh viễn ca bệnh? | Xóa vĩnh viễn ca? |
| Thùng rác | trash.hard_delete_case_confirm_body | Ca bệnh {{code}} cùng toàn bộ ảnh lát cắt và báo cáo PDF liên quan sẽ bị xóa vĩnh viễn khỏi thiết bị. Thao tác này KHÔNG thể hoàn tác. Bạn có chắc chắn muốn xóa? | Xóa vĩnh viễn ca {{code}} cùng ảnh CT và phiếu PDF liên quan? Không thể khôi phục và sẽ xóa cả trên đám mây. |
| Thùng rác | trash.hard_delete_patient_confirm_body | Bệnh nhân {{name}} ({{code}}) cùng TOÀN BỘ ca bệnh, ảnh CT, Grad-CAM, ghi chú và báo cáo PDF liên quan sẽ bị xóa vĩnh viễn khỏi thiết bị và đồng bộ xóa khỏi đám mây. Thao tác này KHÔNG thể hoàn tác. | Xóa vĩnh viễn bệnh nhân {{name}} ({{code}}) cùng mọi ca, ảnh CT và phiếu PDF liên quan? Không thể khôi phục và sẽ xóa cả trên đám mây. |
| Thùng rác | trash.empty_patients_trash_confirm_body | Toàn bộ {{count}} bệnh nhân trong thùng rác và mọi ca bệnh, ảnh CT, Grad-CAM, PDF liên quan sẽ bị xóa vĩnh viễn. Thao tác này KHÔNG thể hoàn tác. | Xóa vĩnh viễn {{count}} bệnh nhân cùng mọi ca, ảnh CT và phiếu PDF liên quan? Không thể khôi phục và sẽ xóa cả trên đám mây. |
| Thùng rác | trash.empty_cases_trash_title | Dọn sạch thùng rác ca bệnh? | Dọn sạch thùng rác ca? |
| Thùng rác | trash.empty_cases_trash_confirm_body | Toàn bộ {{count}} ca bệnh trong thùng rác cùng ảnh CT, Grad-CAM và báo cáo PDF đính kèm sẽ bị xóa vĩnh viễn. Thao tác này KHÔNG thể hoàn tác. | Xóa vĩnh viễn {{count}} ca cùng ảnh CT và phiếu PDF liên quan? Không thể khôi phục và sẽ xóa cả trên đám mây. |
| Thùng rác | trash.restore_patient_confirm_body | Khôi phục bệnh nhân {{name}} ({{code}}) cùng các ca bệnh liên quan đang trong thùng rác về danh sách hoạt động? | Khôi phục bệnh nhân {{name}} ({{code}}) và các ca liên quan? |
| Thùng rác | trash.empty_patients_body | Hiện không có hồ sơ bệnh nhân nào đang chờ trong thùng rác. | Không có bệnh nhân nào trong thùng rác. |
| Thùng rác | trash.empty_cases_title | Không có ca bệnh trong thùng rác | Không có ca trong thùng rác |
| Thùng rác | trash.empty_cases_body | Hiện không có ca bệnh nào đang chờ trong thùng rác. | Không có ca nào trong thùng rác. |
| Thùng rác | trash.tab_cases | Ca bệnh ({{count}}) | Ca ({{count}}) |
| Thùng rác | trash.search_cases_placeholder | Tìm ca bệnh theo mã ca, tên hoặc mã bệnh nhân | Tìm theo mã ca, tên hoặc mã bệnh nhân |
| Thùng rác | trash.patient_meta_cases | {{count}} ca bệnh liên quan trong thùng rác | {{count}} ca liên quan |
| Thùng rác | trash.empty_trash_success | Đã dọn sạch thùng rác (xóa {{count}} ca bệnh) | Đã xóa vĩnh viễn {{count}} ca. |
| Thùng rác | trash.hard_delete_success | Đã xóa vĩnh viễn ca bệnh {{code}} | Đã xóa vĩnh viễn ca {{code}}. |
| Thùng rác | trash.restore_success | Đã khôi phục ca bệnh {{code}} | Đã khôi phục ca {{code}}. |
| Thùng rác | trash.batch_restore_success | Đã khôi phục thành công {{count}} hồ sơ. | Đã khôi phục {{count}} hồ sơ. |
| Thùng rác | trash.batch_restore_partial | Đã khôi phục {{count}} hồ sơ; {{failed}} hồ sơ gặp lỗi không thể khôi phục. | Đã khôi phục {{count}} hồ sơ; {{failed}} hồ sơ lỗi. |
| Chỉnh sửa hồ sơ | profile_edit.readonly_hint | UID, email, vai trò và trạng thái phê duyệt do hệ thống quản lý, không thể tự thay đổi. | Email, vai trò và trạng thái do hệ thống quản lý, không tự đổi được. |
| Chỉnh sửa hồ sơ | profile_edit.save_success | Thông tin cá nhân đã được lưu và đồng bộ với Firebase thành công. | Đã lưu thông tin cá nhân. |
| Chỉnh sửa hồ sơ | profile_edit.offline_banner | Cần kết nối Internet để cập nhật và đồng bộ hồ sơ cá nhân với Cloud Firestore. | Cần kết nối mạng để cập nhật thông tin cá nhân. |
| Chỉnh sửa hồ sơ | profile_edit.offline_error | Thiết bị đang ngoại tuyến. Vui lòng kết nối Internet để lưu thông tin cá nhân. | Đang ngoại tuyến. Hãy kết nối mạng để lưu. |
| Tab Tôi | account_deletion.subtitle | Gửi yêu cầu rà soát & xử lý xóa tài khoản | Gửi yêu cầu xử lý xóa tài khoản |
| Yêu cầu xóa tài khoản | account_deletion.status_approved | Đã duyệt & khóa truy cập (đang xóa tự động) | Đã duyệt và khóa truy cập (đang xóa) |
| Yêu cầu xóa tài khoản | account_deletion.status_completed_deleted | Đã xóa hoàn tất trên Firebase Auth, Firestore & Storage | Đã xóa tài khoản và dữ liệu đám mây |
| Yêu cầu xóa tài khoản | account_deletion.reauth_desc | Nhập mật khẩu đăng nhập hiện tại của tài khoản để xác nhận chính chủ trước khi gửi yêu cầu. | Nhập mật khẩu hiện tại để xác nhận trước khi gửi yêu cầu. |
| Yêu cầu xóa tài khoản | account_deletion.ack_checkbox | Tôi hiểu rằng yêu cầu sẽ được Quản trị viên rà soát và có thể dẫn đến khóa quyền truy cập cũng như xóa dữ liệu theo chính sách lưu giữ. | Tôi hiểu yêu cầu sẽ được quản trị viên duyệt và có thể xóa vĩnh viễn tài khoản cùng dữ liệu trên đám mây. |
| Yêu cầu xóa tài khoản | account_deletion.local_wipe_title | Dọn dữ liệu cục bộ trên thiết bị này | Dọn dữ liệu trên máy này |
| Yêu cầu xóa tài khoản | account_deletion.local_wipe_desc | Xóa toàn bộ ảnh CT, Grad-CAM, tệp PDF, CSDL cục bộ, phiên đăng nhập và gỡ FCM Token của tài khoản này trên máy rồi đăng xuất. | Xóa hồ sơ, ảnh CT, phiếu PDF và phiên đăng nhập của tài khoản này trên máy rồi đăng xuất. Dữ liệu đã đồng bộ trên đám mây vẫn giữ nguyên. |
| Thêm nhiều ảnh CT | multi_image.preview_hint | Đã chọn {{selected}}/{{total}} ảnh hợp lệ. Chạm vào từng ảnh để bỏ chọn trước khi thêm vào ca bệnh. | Đã chọn {{selected}}/{{total}} ảnh hợp lệ. Chạm vào ảnh để bỏ chọn. |
| Thêm nhiều ảnh CT | multi_image.added_success_title | Đã thêm ảnh CT vào ca bệnh | Đã thêm ảnh CT |
| Chi tiết ca | multi_image.batch_title | Phân tích hàng loạt On-Device | Phân tích hàng loạt |
| Chi tiết ca | multi_image.batch_stats_line | Thành công: {{succeeded}} · Thất bại: {{failed}} · Chưa xử lý: {{pending}} (Xử lý tuần tự từng lát cắt, không tự suy ra chẩn đoán toàn bệnh nhân). | Xong: {{succeeded}} · Lỗi: {{failed}} · Chờ: {{pending}}. Mỗi ảnh phân tích riêng. |
| Chi tiết ca | multi_image.batch_stop_btn | Dừng hàng đợi an toàn | Dừng phân tích |
| Chi tiết ca | multi_image.batch_done_title | Hoàn tất phiên phân tích hàng loạt | Đã xong phiên phân tích |
| Tab Tôi | user_guide.subtitle | 9 bước thao tác chuẩn từ tạo ca đến phân tích AI & PDF | Các bước tạo ca, phân tích AI và xuất phiếu PDF |
| Hướng dẫn sử dụng | user_guide.intro_title | Quy trình sử dụng LungCT (9 bước) | Hướng dẫn nhanh (9 bước) |
| Hướng dẫn sử dụng | user_guide.intro_body | Chạm vào từng bước bên dưới để xem hướng dẫn chi tiết và hình ảnh minh họa thực tế từ ứng dụng LungCT Android. | Chạm vào từng bước để xem hướng dẫn ngắn và ảnh minh họa. |
| Hướng dẫn sử dụng | user_guide.step1_summary | Tạo tài khoản bác sĩ, chờ quản trị viên phê duyệt và đăng nhập bảo mật. | Tạo tài khoản bác sĩ, chờ duyệt và đăng nhập. |
| Hướng dẫn sử dụng | user_guide.step1_details | • Chọn "Đăng ký" với email công việc, họ tên, đơn vị công tác và chuyên khoa. <br> • Tài khoản mới có trạng thái "Chờ duyệt" cho đến khi Quản trị viên kích hoạt. <br> • Sau khi đăng nhập thành công, ứng dụng vẫn hoạt động ngoại tuyến hoàn toàn cho công việc lâm sàng và AI On-Device. | • Bấm "Đăng ký" và nhập họ tên, email, nơi công tác, chuyên khoa. <br> • Chờ quản trị viên duyệt tài khoản. <br> • Sau khi đăng nhập, bạn vẫn dùng được AI trên điện thoại khi ngoại tuyến. |
| Hướng dẫn sử dụng | user_guide.step2_summary | Quản lý danh sách bệnh nhân riêng biệt, mã hóa theo từng tài khoản bác sĩ. | Thêm và quản lý bệnh nhân theo tài khoản của bạn. |
| Hướng dẫn sử dụng | user_guide.step2_details | • Tại tab "Bệnh nhân" hoặc nút nhanh trên "Trang chủ", chọn "Thêm bệnh nhân". <br> • Nhập mã bệnh nhân duy nhất, họ tên, ngày sinh, giới tính và tiền sử/triệu chứng. <br> • Dữ liệu được mã hóa AES-256 trong SQLCipher cục bộ và cô lập 100% theo tài khoản của bạn. | • Mở tab "Bệnh nhân" hoặc "Trang chủ", bấm "Thêm bệnh nhân". <br> • Nhập mã bệnh nhân, họ tên, ngày sinh, giới tính và triệu chứng. <br> • Hồ sơ được lưu riêng trên máy theo tài khoản của bạn. |
| Hướng dẫn sử dụng | user_guide.step2_caption | Màn hình Trang chủ LungCT với các thao tác nhanh tạo bệnh nhân và theo dõi ca khám. | Trang chủ LungCT với thao tác tạo bệnh nhân và xem ca nháp. |
| Hướng dẫn sử dụng | user_guide.step3_title | Tạo ca bệnh mới | Tạo ca mới |
| Hướng dẫn sử dụng | user_guide.step3_summary | Mở hồ sơ bệnh nhân và tạo ca chụp CT theo ngày khám. | Mở hồ sơ bệnh nhân và tạo ca theo ngày chụp. |
| Hướng dẫn sử dụng | user_guide.step3_details | • Trong trang chi tiết bệnh nhân, nhấn "Tạo ca bệnh mới". <br> • Hệ thống tự cấp mã ca duy nhất (CA-YYYY-XXXXXX) ở trạng thái "Nháp" để bạn thêm ảnh CT và ghi chú lâm sàng. <br> • Sau khi phân tích xong, bạn có thể nhấn "Hoàn tất ca bệnh" để khóa kết quả. | • Trong Chi tiết bệnh nhân, bấm "+ Tạo ca mới". <br> • Ca mới ở trạng thái "Nháp" để thêm ảnh CT và ghi nhận xét. <br> • Xong việc thì bấm "Hoàn tất ca" để khóa chỉ xem. |
| Hướng dẫn sử dụng | user_guide.step4_summary | Hỗ trợ chọn nhiều lát cắt 2D JPG/PNG cùng lúc, chọn 1 ảnh hoặc chụp camera. | Chọn nhiều ảnh CT (JPG/PNG), chọn 1 ảnh hoặc chụp camera. |
| Hướng dẫn sử dụng | user_guide.step4_details | • Trong Chi tiết ca bệnh, nhấn "Thêm ảnh CT" để chọn: Chọn nhiều ảnh CT, Chọn 1 ảnh từ thư viện hoặc Chụp bằng camera. <br> • Khi chọn nhiều ảnh, màn hình xem trước cho phép bỏ chọn từng ảnh, tự kiểm tra định dạng JPG/PNG, dung lượng ≤ 20 MB và cảnh báo ảnh trùng lặp bằng SHA-256. <br> • Ảnh được lưu trong vùng lưu trữ riêng của ứng dụng để suy luận AI 100% trên thiết bị (không gửi lên máy chủ AI). Nếu bạn bật sao lưu đám mây trong mục Tôi, ảnh sẽ được sao lưu riêng theo tài khoản trên Cloud Storage (mặc định qua Wi-Fi). | • Trong Chi tiết ca, bấm "+ Thêm ảnh CT" để chọn nhiều ảnh, 1 ảnh hoặc chụp camera. <br> • Kiểm tra lại ảnh trên màn hình xem trước và bỏ chọn ảnh không cần. <br> • Ảnh được giữ trên điện thoại để phân tích AI; chỉ sao lưu lên Cloud Storage khi bạn bật trong Trung tâm đồng bộ. |
| Hướng dẫn sử dụng | user_guide.step4_caption | Màn hình Chi tiết ca bệnh hiển thị nhiều lát cắt CT cùng hàng đợi phân tích AI. | Chi tiết ca với danh sách ảnh CT và phân tích hàng loạt. |
| Hướng dẫn sử dụng | user_guide.step5_title | Phân tích bằng AI On-Device | Phân tích bằng AI trên điện thoại |
| Hướng dẫn sử dụng | user_guide.step5_summary | Chạy phân tích từng ảnh hoặc hàng loạt tuần tự 100% trên điện thoại, không cần Internet. | Phân tích từng ảnh hoặc nhiều ảnh ngay trên điện thoại, không cần mạng. |
| Hướng dẫn sử dụng | user_guide.step5_details | • Bấm "Phân tích ảnh chưa xử lý" hoặc "Phân tích tất cả ảnh" trong Chi tiết ca bệnh để chạy hàng đợi tuần tự (1 ảnh/lượt để tránh tràn RAM). <br> • Theo dõi tiến độ trực tiếp (ví dụ: 3/10 ảnh), có thể bấm "Dừng hàng đợi an toàn" bất cứ lúc nào hoặc "Thử lại ảnh lỗi". <br> • Kết quả của từng lát cắt được lưu độc lập; hệ thống không tự suy ra kết luận chẩn đoán toàn bệnh nhân. | • Bấm "Phân tích ảnh chưa xử lý" hoặc "Phân tích tất cả ảnh" trong Chi tiết ca. <br> • Ứng dụng chạy lần lượt từng ảnh; bạn có thể dừng hoặc thử lại ảnh lỗi. <br> • Kết quả AI chỉ để tham khảo, mỗi ảnh được đánh giá riêng. |
| Hướng dẫn sử dụng | user_guide.step6_summary | Kiểm tra điểm số 3 lớp, bản đồ nhiệt Grad-CAM, phóng to và ghim ghi chú thủ công. | Xem điểm 3 lớp, bản đồ nhiệt Grad-CAM và vùng ảnh hưởng cao. |
| Hướng dẫn sử dụng | user_guide.step6_details | • Chạm vào từng lát cắt để xem điểm dự đoán 3 lớp (Lành tính / Ác tính / Bình thường) và độ trễ thực thi thực tế. <br> • Chuyển đổi giữa Ảnh gốc, Grad-CAM và Vùng ảnh hưởng cao, kết hợp thanh trượt độ mờ và phóng to 1.5x. <br> • Lưu ý: Grad-CAM chỉ cho biết vùng ảnh mô hình dựa vào nhiều nhất khi dự đoán để bác sĩ kiểm chứng tính hợp lý, không dùng để định vị khối u lâm sàng. | • Chạm vào từng ảnh CT để xem điểm 3 lớp (Lành tính, Ác tính, Bình thường). <br> • Chuyển giữa Ảnh gốc, Grad-CAM và Vùng ảnh hưởng cao; có thể phóng to và ghim ghi chú. <br> • Grad-CAM là vùng ảnh mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u. |
| Hướng dẫn sử dụng | user_guide.step6_caption | Màn hình Kết quả AI hiển thị Vùng ảnh hưởng cao (Grad-CAM) tách biệt với ghim ghi chú thủ công của bác sĩ. | Kết quả AI với vùng ảnh hưởng cao và ghim ghi chú của bác sĩ. |
| Hướng dẫn sử dụng | user_guide.step7_summary | Đánh giá mức độ đồng ý với kết quả phân loại và tính hữu ích của Grad-CAM cho từng lát cắt. | Đánh giá dự đoán AI và mức độ hữu ích của Grad-CAM cho từng ảnh. |
| Hướng dẫn sử dụng | user_guide.step7_details | • Ngay dưới khu vực kết quả AI & Grad-CAM của mỗi lát cắt, chọn trạng thái phản hồi (Đồng ý / Không đồng ý / Chưa đủ thông tin), đánh giá Grad-CAM (không bắt buộc) và nhập nhận xét bổ sung. <br> • Phản hồi gắn chặt với đúng phiên bản ảnh và ID kết quả AI, lưu mã hóa độc lập mà không ghi đè kết quả AI gốc hay tự huấn luyện lại mô hình. | • Dưới kết quả AI của mỗi ảnh, chọn Đồng ý, Không đồng ý hoặc Chưa đủ thông tin. <br> • Có thể đánh giá thêm Grad-CAM và nhập nhận xét ngắn. <br> • Phản hồi được lưu riêng, không thay đổi kết quả AI ban đầu. |
| Hướng dẫn sử dụng | user_guide.step8_title | Xuất báo cáo PDF cục bộ | Xuất phiếu PDF |
| Hướng dẫn sử dụng | user_guide.step8_summary | Tạo phiếu báo cáo PDF đa lát cắt ngay trên thiết bị để lưu trữ hoặc chia sẻ. | Tạo phiếu PDF ngay trên điện thoại để lưu hoặc chia sẻ. |
| Hướng dẫn sử dụng | user_guide.step8_details | • Trong Chi tiết ca bệnh, chọn "Xuất báo cáo PDF" để chọn ngôn ngữ (Tiếng Việt / English) và tùy chọn kèm ảnh Grad-CAM / Vùng ảnh hưởng cao. <br> • Phiếu PDF được biên dịch cục bộ trên máy, hiển thị đầy đủ điểm số từng lát cắt, nhận xét bác sĩ và khuyến cáo giới hạn của hệ thống nghiên cứu. | • Trong Chi tiết ca, bấm "Xuất PDF" và chọn ngôn ngữ cùng ảnh đính kèm. <br> • Mỗi lần xuất tạo một phiếu PDF riêng trên máy. <br> • Phiếu PDF có thông tin bệnh nhân, chỉ chia sẻ cho người có thẩm quyền. |
| Hướng dẫn sử dụng | user_guide.step8_caption | Xem trước báo cáo PDF đa lát cắt được tạo hoàn toàn trên thiết bị Android. | Xem trước phiếu PDF đa lát cắt tạo trên điện thoại. |
| Hướng dẫn sử dụng | user_guide.step9_summary | Đồng bộ hồ sơ khi có Internet và quản lý khôi phục/xóa vĩnh viễn trong Thùng rác. | Đồng bộ hồ sơ, bật/tắt sao lưu và quản lý Thùng rác. |
| Hướng dẫn sử dụng | user_guide.step9_details | • Mở "Trung tâm đồng bộ" tại tab Tôi để đồng bộ hồ sơ bệnh nhân, ca bệnh và phản hồi AI với Cloud Firestore; khi bật tùy chọn "Sao lưu ảnh CT và phiếu PDF" trong tab Tôi, ứng dụng sao lưu và khôi phục tệp riêng theo tài khoản qua Firebase Cloud Storage (mặc định chỉ qua Wi-Fi). <br> • Mở "Thùng rác" (2 nhóm Bệnh nhân & Ca bệnh) để tìm kiếm, khôi phục từng hoặc nhiều hồ sơ, hoặc xóa vĩnh viễn kèm đồng bộ xóa trên Firestore và Cloud Storage. | • Mở "Trung tâm đồng bộ" để đồng bộ bệnh nhân, ca và bật/tắt sao lưu ảnh CT, phiếu PDF lên Cloud Storage. <br> • Mở "Thùng rác" để khôi phục bệnh nhân, ca hoặc xóa vĩnh viễn. <br> • Xóa vĩnh viễn không thể khôi phục và xóa cả trên đám mây. |
| Thông tin ứng dụng và AI | app_info_ai.title | Thông tin ứng dụng & AI | Thông tin ứng dụng và AI |
| Tab Tôi | app_info_ai.subtitle | Mô hình Adaptive AACNN–ViT, Grad-CAM, phiên bản & giới hạn | Mô hình AI, Grad-CAM, phiên bản và giới hạn |
| Thông tin ứng dụng và AI | app_info_ai.disclaimer_title | Khuyến cáo quan trọng về phạm vi nghiên cứu | Lưu ý quan trọng |
| Thông tin ứng dụng và AI | app_info_ai.disclaimer_body | • Điểm dự đoán của mô hình KHÔNG phải xác suất mắc bệnh đã được xác nhận lâm sàng. <br> • Grad-CAM thể hiện vùng ảnh đóng góp nhiều nhất vào dự đoán của mô hình, KHÔNG xác nhận hay định vị vị trí khối u. <br> • LungCT là sản phẩm nghiên cứu khóa luận tốt nghiệp, KHÔNG thay thế kết luận chuyên môn của bác sĩ. | • Kết quả AI chỉ để tham khảo, không thay thế kết luận của bác sĩ. Điểm dự đoán không phải xác suất mắc bệnh. <br> • Grad-CAM là vùng ảnh mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u. <br> • LungCT là sản phẩm nghiên cứu. |
| Thông tin ứng dụng và AI | app_info_ai.version_section | Phiên bản ứng dụng & mô hình | Phiên bản ứng dụng và mô hình |
| Thông tin ứng dụng và AI | app_info_ai.storage_label | Bảo mật lưu trữ | Lưu trữ trên máy |
| Thông tin ứng dụng và AI | app_info_ai.arch_section | Kiến trúc lai Adaptive AACNN–ViT | Mô hình Adaptive AACNN–ViT |
| Thông tin ứng dụng và AI | app_info_ai.branch_vit_title | 1. Nhánh Vision Transformer — ViT (ONNX Runtime) | 1. Nhánh ViT (ONNX Runtime) |
| Thông tin ứng dụng và AI | app_info_ai.branch_vit_desc | Tệp vit_cls.onnx chạy qua ONNX Runtime Mobile (1.31.1), trích xuất vector đặc trưng toàn cục CLS token (768 chiều) giúp nắm bắt ngữ cảnh cấu trúc phổi trên toàn bộ lát cắt. | Trích đặc trưng toàn cục (768 chiều) trên toàn lát cắt CT qua vit_cls.onnx. |
| Thông tin ứng dụng và AI | app_info_ai.branch_cnn_title | 2. Nhánh AACNN & Tầng Hợp nhất — Fusion (LiteRT / TFLite) | 2. Nhánh AACNN & Hợp nhất (LiteRT) |
| Thông tin ứng dụng và AI | app_info_ai.branch_cnn_desc | Tệp fusion_model.tflite chạy qua Google LiteRT (1.4.0), kết hợp đặc trưng kết cấu cục bộ từ mạng tích chập (CNN) với CLS token 768 chiều từ ViT để xuất điểm dự đoán 3 lớp cố định: 0: Benign (Lành tính), 1: Malignant (Ác tính), 2: Normal (Bình thường). | Kết hợp đặc trưng CNN và ViT qua fusion_model.tflite để xuất điểm 3 lớp: Benign (Lành tính), Malignant (Ác tính), Normal (Bình thường). |
| Thông tin ứng dụng và AI | app_info_ai.preprocess_title | 3. Quy trình tiền xử lý đầu vào | 3. Tiền xử lý ảnh đầu vào |
| Thông tin ứng dụng và AI | app_info_ai.preprocess_desc | Nhận lát cắt ảnh CT 2D (JPG/PNG), giải mã cục bộ, chuẩn hóa kích thước 224×224 bằng nội suy Nearest Resampling (tương đương Pillow Nearest) và chuẩn hóa tensor Float32 đồng nhất với quá trình huấn luyện. | Nhận ảnh CT 2D (JPG/PNG), đổi kích thước và chuẩn hóa Float32 trên điện thoại trước khi suy luận. |
| Thông tin ứng dụng và AI | app_info_ai.gradcam_section | Cơ chế giải thích Grad-CAM On-Device | Giải thích bằng Grad-CAM |
| Thông tin ứng dụng và AI | app_info_ai.gradcam_desc | Ứng dụng tính toán bản đồ Grad-CAM trực tiếp trên thiết bị từ lớp tích chập cuối conv5_block3_out bằng nhánh gradcam_tail.tflite xuất đầu ra pre-softmax logits (khắc phục lỗi bão hòa ZERO_CAM khi điểm số tiến gần 1,0). Bản đồ nhiệt và khung "Vùng ảnh hưởng cao" chỉ minh họa vùng ảnh mà mô hình dựa vào nhiều nhất khi dự đoán để bác sĩ kiểm tra tính hợp lý, không dùng để khoanh vùng hay khẳng định vị trí tổn thương. | Tính Grad-CAM trực tiếp trên điện thoại từ lớp tích chập cuối. Bản đồ nhiệt và vùng ảnh hưởng cao chỉ cho biết vùng mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u. |
| Kết quả AI | ai_feedback.section_subtitle | Đánh giá tùy chọn cho lát cắt hiện tại. Không bắt buộc để hoàn tất ca bệnh và không ghi đè kết quả AI gốc. | Tùy chọn cho ảnh hiện tại, không thay đổi kết quả AI ban đầu. |
| Kết quả AI | ai_feedback.saved_success | Đã lưu phản hồi kết quả AI vào kho mã hóa cục bộ. | Đã lưu phản hồi. |
| Kết quả AI | ai_feedback.updated_success | Đã cập nhật phản hồi kết quả AI cho lát cắt này. | Đã cập nhật phản hồi. |
| Kết quả AI | ai_feedback.policy_note | Phản hồi gắn với đúng phiên bản ảnh và mã kết quả AI hiện tại; không tự huấn luyện lại mô hình và không phải nhãn chuẩn lâm sàng khi chưa xác minh độc lập. | Phản hồi được lưu riêng theo phiên bản ảnh và kết quả AI này, không tự huấn luyện lại mô hình. |

## 2. Danh sách chuỗi đã xóa (không còn dùng)

| Khóa | Câu cũ (VI) |
| :--- | :--- |
| msg.msg_03 | Grad-CAM thể hiện vùng ảnh đóng góp vào dự đoán của nhánh CNN, không phải vị trí khối u đã được xác nhận. |
| msg.msg_04 | Ảnh chụp lại có thể khác ảnh CT gốc và nằm ngoài phân bố dữ liệu huấn luyện. |
| msg.msg_05 | Lần đăng nhập đầu tiên trên thiết bị cần kết nối mạng. |
| msg.msg_09 | Mô hình phân tích chưa sẵn sàng trên thiết bị này. |
| msg.msg_10 | Phân tích ảnh không thành công. Hãy thử lại. |
| msg.msg_11 | Thiếu Grad-CAM cho ảnh này. Kết quả phân loại vẫn được giữ. |
| msg.msg_12 | Ca sẽ được hoàn tất với kết quả một phần. |
| msg.msg_13 | Xóa vĩnh viễn? Dữ liệu sẽ không thể khôi phục. |
| msg.msg_14 | Còn {{n}} thay đổi chưa đồng bộ. |
| msg.msg_15 | Chỉ hỗ trợ ảnh JPEG hoặc PNG. |
| msg.msg_16 | Bạn có cập nhật mới trong LungCT. |
| label.hoat_ong | Hoạt động |
| label.ang_phan_tich | Đang phân tích |
| label.a_phan_tich | Đã phân tích |
| label.phan_tich_loi | Phân tích lỗi |
| label.co_grad_cam | Có Grad-CAM |
| label.grad_cam_khong_co_vung_noi_bat | Grad-CAM không có vùng nổi bật |
| label.khong_ho_tro_grad_cam | Không hỗ trợ Grad-CAM |
| label.thieu_grad_cam | Thiếu Grad-CAM |
| label.tren_ien_thoai | Trên điện thoại |
| label.may_chu | Máy chủ |
| label.a_ong_bo | Đã đồng bộ |
| label.ang_ong_bo | Đang đồng bộ |
| label.xung_ot | Xung đột |
| label.mo_hinh_san_sang | Mô hình sẵn sàng |
| label.mo_hinh_chua_san_sang | Mô hình chưa sẵn sàng |
| label.mo_phong | Mô phỏng |
| label.du_lieu_mo_phong_khong_phai_ket_qua_ai_that | DỮ LIỆU MÔ PHỎNG — KHÔNG PHẢI KẾT QUẢ AI THẬT |
| ui.chi_ang_nhap_uoc_tai_khoan_a_thiet_lap_tren_may_ | Cần kết nối mạng để đăng nhập tài khoản mới hoặc đăng nhập lại sau khi đăng xuất. Phiên đang mở vẫn làm việc ngoại tuyến bình thường. |
| ui.quyen_rieng_tu | Quyền riêng tư |
| ui.tieng_viet | Tiếng Việt |
| ui.du_lieu_uoc_xu_ly_o_au | Dữ liệu được xử lý ở đâu |
| ui.anh_ct_va_ket_qua_phan_tich_uoc_xu_ly_tren_chinh | Ảnh CT và kết quả phân tích được xử lý trên chính điện thoại. Phân tích không cần Internet. |
| ui.ai_thay_du_lieu_cua_ban | Ai thấy dữ liệu của bạn |
| ui.chi_tai_khoan_bac_si_cua_ban_quan_tri_vien_chi_x | Chỉ tài khoản bác sĩ của bạn. Quản trị viên chỉ xem số liệu tổng hợp, không xem hồ sơ hay ảnh CT. |
| ui.luu_tru_tren_thiet_bi | Lưu trữ trên thiết bị |
| ui.du_lieu_cuc_bo_uoc_ma_hoa_va_tach_theo_tai_khoan | Dữ liệu cục bộ được mã hóa và tách theo tài khoản. Mật khẩu không được lưu nguyên văn. |
| ui.gioi_han_cua_ai | Giới hạn của AI |
| ui.ket_qua_ai_chi_ho_tro_tham_khao_khong_thay_the_k | Kết quả AI chỉ hỗ trợ tham khảo, không thay thế kết luận của bác sĩ. |
| ui.toi_a_hieu | Tôi đã hiểu |
| ui.cho_duyet | Chờ duyệt |
| ui.a_khoa | Đã khóa |
| ui.tai_khoan_ang_cho_quan_tri_vien_duyet_ban_se_nha | Tài khoản đang chờ quản trị viên duyệt. Bạn sẽ nhận thông báo khi được duyệt. |
| ui.tai_khoan_a_bi_khoa_lien_he_quan_tri_vien_du_lie | Tài khoản đã bị khóa. Liên hệ quản trị viên. Dữ liệu chưa đồng bộ được giữ an toàn trên máy. |
| ui.gui_huong_dan | Gửi hướng dẫn |
| ui.oi_mat_khau | Đổi mật khẩu |
| ui.mat_khau_hien_tai | Mật khẩu hiện tại * |
| ui.mat_khau_moi | Mật khẩu mới * |
| ui.xac_nhan_mat_khau_moi | Xác nhận mật khẩu mới * |
| ui.cac_thiet_bi_khac | Các thiết bị khác |
| ui.sau_khi_oi_thiet_bi_khac_can_ang_nhap_truc_tuyen | Sau khi đổi, thiết bị khác cần đăng nhập trực tuyến lại. |
| ui.luu | Lưu |
| ui.huy | Hủy |
| ui.ban_van_co_the_lam_viec_du_lieu_se_ong_bo_sau_co | Bạn vẫn có thể làm việc; dữ liệu sẽ đồng bộ sau. Còn 3 thay đổi chưa đồng bộ. |
| ui.1_anh_loi | 1 ảnh lỗi |
| ui.cho_ong_bo | Chờ đồng bộ |
| ui.xin_chao_bs_an | Xin chào, BS. An |
| ui.tao_ca_au_tien_chon_benh_nhan_them_anh_ct_va_pha | Tạo ca đầu tiên: chọn bệnh nhân, thêm ảnh CT và phân tích ngay trên thiết bị. |
| ui.tao_benh_nhan_moi | Tạo bệnh nhân mới |
| ui.tim_theo_ma_hoac_ho_ten_benh_nhan | Tìm theo mã hoặc họ tên bệnh nhân |
| ui.sap_xep_gan_nhat | Sắp xếp: Gần nhất |
| ui.a_ong_bo | Đã đồng bộ |
| ui.xung_ot | Xung đột |
| ui.loc_va_sap_xep | Lọc và sắp xếp |
| ui.trang_thai | Trạng thái |
| ui.sap_xep | Sắp xếp |
| ui.ca_gan_nhat | Ca gần nhất |
| ui.ho_ten_az | Họ tên A–Z |
| ui.ma_benh_nhan | Mã bệnh nhân |
| ui.at_lai | Đặt lại |
| ui.ap_dung | Áp dụng |
| ui.khac | Khác |
| ui.gioi_tinh | Giới tính * |
| ui.ma_benh_nhan_2 | Mã bệnh nhân * |
| ui.130_ky_tu_chu_so_gach_ngang | 1–30 ký tự: chữ, số, gạch ngang. |
| ui.ngay_sinh | Ngày sinh * |
| ui.ien_thoai | Điện thoại |
| ui.ia_chi | Địa chỉ |
| ui.trieu_chung | Triệu chứng |
| ui.ho_keo_dai_3_tuan | Ho kéo dài 3 tuần |
| ui.tien_su | Tiền sử |
| ui.ma_benh_nhan_a_ton_tai | Mã bệnh nhân đã tồn tại. |
| ui.ngay_sinh_khong_hop_le | Ngày sinh không hợp lệ. |
| ui.bo_thong_tin_chua_luu | Bỏ thông tin chưa lưu? |
| ui.cac_thong_tin_ban_vua_nhap_se_khong_uoc_luu | Các thông tin bạn vừa nhập sẽ không được lưu. |
| ui.ho_keo_dai_au_nguc_nhe | Ho kéo dài, đau ngực nhẹ |
| ui.hut_thuoc_20_nam | Hút thuốc 20 năm |
| ui.cac_ca_2 | Các ca (2) |
| ui.chi_tiet_benh_nhan | Chi tiết bệnh nhân |
| ui.chuyen_benh_nhan_vao_thung_rac | Chuyển bệnh nhân vào Thùng rác? |
| ui.cac_ca_cua_benh_nhan_nay_cung_uoc_chuyen_vao_thu | Các ca của bệnh nhân này cũng được chuyển vào Thùng rác. Bạn có thể khôi phục trong Thùng rác. |
| ui.chuyen_vao_thung_rac | Chuyển vào thùng rác |
| ui.mot_phan | Một phần |
| ui.nhan_xet_ca | Nhận xét ca |
| ui.nhap_nhan_xet_cua_bac_si | Nhập nhận xét của bác sĩ… |
| ui.tu_ong_luu | Tự động lưu |
| ui.chi_tiet_ca | Chi tiết ca |
| ui.chua_co_anh_ct | Chưa có ảnh CT |
| ui.them_anh_tu_thu_vien_hoac_chup_bang_camera_ho_tr | Thêm ảnh từ thư viện hoặc chụp bằng camera. Hỗ trợ JPEG/PNG. |
| ui.them_anh | Thêm ảnh |
| ui.hoan_tat_ca | Hoàn tất ca |
| ui.can_it_nhat_1_anh_va_khong_co_anh_ang_phan_tich | Cần ít nhất 1 ảnh và không có ảnh đang phân tích. |
| ui.tren_thiet_bi | Trên thiết bị |
| ui.ang_phan_tich_cho_xong_hoac_huy_truoc_khi_hoan_t | Đang phân tích — chờ xong hoặc hủy trước khi hoàn tất. |
| ui.phan_tich_tat_ca | Phân tích tất cả |
| ui.ton_thuong_dang_not_thuy_tren_phai_can_oi_chieu_ | Tổn thương dạng nốt thùy trên phải, cần đối chiếu lâm sàng. |
| ui.anh_3_phan_tich_khong_thanh_cong | Ảnh 3 phân tích không thành công. |
| ui.phien_ban_1 | Phiên bản 1 |
| ui.ca_a_hoan_tat_chi_oc | Ca đã hoàn tất — chỉ đọc |
| ui.muon_sua_hay_tao_ban_hieu_chinh_pdf_lay_tu_ban_c | Muốn sửa, hãy tạo bản hiệu chỉnh. PDF lấy từ bản chụp lúc hoàn tất. |
| ui.xuat_pdf | Xuất PDF |
| ui.tao_ban_hieu_chinh | Tạo bản hiệu chỉnh |
| ui.xem_ket_qua | Xem kết quả |
| ui.phan_tich_lai | Phân tích lại |
| ui.thay_anh | Thay ảnh |
| ui.phan_tich_bang_may_chu_khi_co_mang | Phân tích bằng máy chủ (khi có mạng) |
| ui.go_anh_khoi_ca | Gỡ ảnh khỏi ca |
| ui.them_anh_ct | Thêm ảnh CT |
| ui.chon_tu_thu_vien | Chọn từ thư viện |
| ui.chon_mot_hoac_nhieu_anh | Chọn một hoặc nhiều ảnh |
| ui.chup_bang_camera | Chụp bằng camera |
| ui.anh_chup_lai_co_the_khac_anh_ct_goc | Ảnh chụp lại có thể khác ảnh CT gốc |
| ui.chi_ho_tro_anh_jpeg_hoac_png | Chỉ hỗ trợ ảnh JPEG hoặc PNG. |
| ui.can_quyen_camera | Cần quyền camera |
| ui.lungct_can_quyen_camera_e_chup_anh_phim_ct_ban_c | LungCT cần quyền camera để chụp ảnh phim CT. Bạn có thể bật quyền trong Cài đặt của thiết bị. |
| ui.e_sau | Để sau |
| ui.mo_cai_at | Mở Cài đặt |
| ui.xem_truoc_anh | Xem trước ảnh |
| ui.anh_chup_lai | Ảnh chụp lại |
| ui.anh_chup_lai_co_the_khac_anh_ct_goc_va_nam_ngoai | Ảnh chụp lại có thể khác ảnh CT gốc và nằm ngoài phân bố dữ liệu huấn luyện. |
| ui.dung_anh | Dùng ảnh |
| ui.chup_lai | Chụp lại |
| ui.ket_qua_mot_phan | Kết quả một phần |
| ui.ca_se_uoc_hoan_tat_voi_ket_qua_mot_phan | Ca sẽ được hoàn tất với kết quả một phần. |
| ui.trang_thai_tung_anh | Trạng thái từng ảnh |
| ui.at | Đạt |
| ui.thieu | Thiếu |
| ui.loi | Lỗi |
| ui.nhan_xet_se_uoc_khoa_cung_ca | Nhận xét sẽ được khóa cùng ca |
| ui.sau_khi_hoan_tat_ca_chi_con_oc_ket_qua_ai_chi_ho | Sau khi hoàn tất, ca chỉ còn đọc. Kết quả AI chỉ hỗ trợ tham khảo, không thay thế kết luận của bác sĩ. |
| ui.quay_lai | Quay lại |
| ui.anh_1_3_thu_vien | Ảnh 1/3 · Thư viện |
| ui.nhan_ai | Nhãn AI |
| ui.iem_score_la_au_ra_cua_mo_hinh_chua_uoc_hieu_chu | Điểm (score) là đầu ra của mô hình, chưa được hiệu chuẩn thành xác suất mắc bệnh. |
| ui.thong_tin_phan_tich | Thông tin phân tích |
| ui.phan_loai | Phân loại |
| ui.nguon_thuc_thi | Nguồn thực thi |
| ui.thoi_iem | Thời điểm |
| ui.thoi_gian_xu_ly | Thời gian xử lý |
| ui.o_thuc_te | ‹đo thực tế› |
| ui.ket_qua_ai_chi_ho_tro_tham_khao | Kết quả AI chỉ hỗ trợ tham khảo |
| ui.khong_thay_the_ket_luan_cua_bac_si_grad_cam_the_ | Không thay thế kết luận của bác sĩ. Grad-CAM thể hiện vùng ảnh đóng góp vào dự đoán của nhánh CNN, không phải vị trí khối u đã được xác nhận. |
| ui.ket_qua_anh | Kết quả ảnh |
| ui.nhan_xet_anh | Nhận xét ảnh |
| ui.vung_not_thuy_tren_phai | Vùng nốt thùy trên phải. |
| ui.phan_tich_anh_khong_thanh_cong | Phân tích ảnh không thành công |
| ui.hay_thu_lai_khong_co_iem_cho_anh_nay | Hãy thử lại. Không có điểm cho ảnh này. |
| ui.thu_lai_phan_tich | Thử lại phân tích |
| ui.thieu_grad_cam_cho_anh_nay | Thiếu Grad-CAM cho ảnh này |
| ui.ket_qua_phan_loai_van_uoc_giu | Kết quả phân loại vẫn được giữ. |
| ui.thu_lai_grad_cam | Thử lại Grad-CAM |
| ui.ket_qua_gia_lap_chi_e_phat_trien | KẾT QUẢ GIẢ LẬP — chỉ để phát triển |
| ui.khong_phai_ket_qua_cua_mo_hinh_khong_xuat_hien_t | Không phải kết quả của mô hình. Không xuất hiện trong bản phát hành. |
| ui.tuy_chon | Tùy chọn |
| ui.ngon_ngu_pdf | Ngôn ngữ PDF |
| ui.kem_anh_grad_cam | Kèm ảnh Grad-CAM |
| ui.phien_ban_ca | Phiên bản ca |
| ui.hoan_tat_phien_ban_1 | Hoàn tất · Phiên bản 1 |
| ui.chia_se | Chia sẻ |
| ui.pdf_a_xuat | PDF đã xuất |
| ui.tao_20_10_2026_11_02_tieng_viet_co_grad_cam | Tạo 20/10/2026 11:02 · Tiếng Việt · có Grad-CAM |
| ui.tao_pdf | Tạo PDF |
| ui.chia_se_du_lieu_nhay_cam | Chia sẻ dữ liệu nhạy cảm? |
| ui.pdf_chua_thong_tin_benh_nhan_va_anh_ct_chi_chia_ | PDF chứa thông tin bệnh nhân và ảnh CT. Chỉ chia sẻ cho người có thẩm quyền. |
| ui.tiep_tuc_chia_se | Tiếp tục chia sẻ |
| ui.khoi_phuc | Khôi phục |
| ui.xoa_vinh_vien | Xóa vĩnh viễn |
| ui.benh_nhan_1 | Bệnh nhân (1) |
| ui.don_thung_rac | Dọn thùng rác |
| ui.thung_rac | Thùng rác |
| ui.xoa_vinh_vien_2 | Xóa vĩnh viễn? |
| ui.du_lieu_se_khong_the_khoi_phuc_anh_ket_qua_va_pd | Dữ liệu sẽ không thể khôi phục. Ảnh, kết quả và PDF của ca sẽ bị xóa khỏi thiết bị và máy chủ. |
| ui.so_anh_theo_nhan_ai | Số ảnh theo nhãn AI |
| ui.lanh_tinh | Lành tính |
| ui.ac_tinh | Ác tính |
| ui.binh_thuong | Bình thường |
| ui.em_theo_anh_co_ket_qua_phan_loai_hop_le_cua_phie | Đếm theo ảnh có kết quả phân loại hợp lệ của phiên bản ảnh hiện tại. Không tính retry, ảnh bị thay, mock, mục trong thùng rác. |
| ui.thong_ke | Thống kê |
| ui.ca_hoan_tat | Ca hoàn tất |
| ui.anh_a_phan_tich | Ảnh đã phân tích |
| ui.so_lieu_tren_thiet_bi | Số liệu trên thiết bị |
| ui.xuat_bang | Xuất bảng |
| ui.thong_bao | Thông báo |
| ui.anh_dau_a_oc_tat_ca | Đánh dấu đã đọc tất cả |
| ui.tai_khoan_a_uoc_duyet | Tài khoản đã được duyệt |
| ui.hom_nay_08_15_chua_oc | Hôm nay 08:15 · Chưa đọc |
| ui.co_xung_ot_ong_bo_can_xu_ly | Có xung đột đồng bộ cần xử lý |
| ui.hom_qua_17_40_chua_oc | Hôm qua 17:40 · Chưa đọc |
| ui.a_hoan_tat_ca_ca_2026_000043 | Đã hoàn tất ca CA-2026-000043 |
| ui.ong_bo_thanh_cong_6_thay_oi | Đồng bộ thành công 6 thay đổi |
| ui.bs_nguyen_minh_an | BS. Nguyễn Minh An |
| ui.hoat_ong | Hoạt động |
| ui.kiem_tra_trang_thai_10_30_hom_nay | Kiểm tra trạng thái: 10:30 hôm nay |
| ui.sua_ho_so | Sửa hồ sơ |
| ui.cai_at | Cài đặt |
| ui.ngon_ngu_giao_dien_quyen | Ngôn ngữ, giao diện, quyền |
| ui.2_ca_1_benh_nhan | 2 ca · 1 bệnh nhân |
| ui.trung_tam_ong_bo | Trung tâm đồng bộ |
| ui.3_thay_oi_cho_gui | 3 thay đổi chờ gửi |
| ui.ang_xuat | Đăng xuất |
| ui.ang_xuat_2 | Đăng xuất? |
| ui.con_3_thay_oi_chua_ong_bo_du_lieu_van_uoc_giu_an | Còn 3 thay đổi chưa đồng bộ. Dữ liệu vẫn được giữ an toàn trên máy và sẽ đồng bộ ở lần đăng nhập sau. |
| ui.o_lai | Ở lại |
| ui.ngon_ngu | Ngôn ngữ |
| ui.giao_dien | Giao diện |
| ui.theo_he_thong_sang_toi | Theo hệ thống (Sáng/Tối) |
| ui.tu_phan_tich_sau_khi_them_anh | Tự phân tích sau khi thêm ảnh |
| ui.chay_tren_thiet_bi_khong_can_mang | Chạy trên thiết bị, không cần mạng |
| ui.quyen_thiet_bi | Quyền thiết bị |
| ui.camera_bi_tu_choi_thong_bao_cho_phep | Camera: Bị từ chối · Thông báo: Cho phép |
| ui.xem_thong_bao_bao_ve_rieng_tu | Xem thông báo bảo vệ riêng tư |
| ui.thong_tin_mo_hinh | Thông tin mô hình |
| ui.san_sang | Sẵn sàng |
| ui.phien_ban | Phiên bản |
| ui.thu_tu_lop | Thứ tự lớp |
| ui.grad_cam_tinh_tren_nhanh_cnn | Grad-CAM tính trên nhánh CNN. |
| ui.phien_ban_app | Phiên bản app |
| ui.ong_bo | Đồng bộ |
| ui.cho_gui | Chờ gửi |
| ui.ong_bo_thanh_cong_gan_nhat_10_30_hom_nay | Đồng bộ thành công gần nhất: 10:30 hôm nay |
| ui.ong_bo_ngay | Đồng bộ ngay |
| ui.can_xu_ly | Cần xử lý |
| ui.ca_2026_000040_nhan_xet_ca | CA-2026-000040 · Nhận xét ca |
| ui.sua_tren_2_thiet_bi | Sửa trên 2 thiết bị |
| ui.bn_000122_ho_so | BN-000122 · Hồ sơ |
| ui.gui_loi_se_thu_lai | Gửi lỗi, sẽ thử lại |
| ui.loi_gui | Lỗi gửi |
| ui.thu_lai_tu_ong | Thử lại tự động |
| ui.giai_quyet_xung_ot | Giải quyết xung đột |
| ui.tren_may_nay | Trên máy này |
| ui.sua_18_10_2026_09_12 | Sửa 18/10/2026 09:12 |
| ui.not_mo_thuy_duoi_trai_theo_doi_sau_3_thang | Nốt mờ thùy dưới trái, theo dõi sau 3 tháng. |
| ui.tren_may_chu | Trên máy chủ |
| ui.sua_18_10_2026_09_30_thiet_bi_khac | Sửa 18/10/2026 09:30 (thiết bị khác) |
| ui.not_mo_thuy_duoi_trai_e_nghi_chup_lai_sau_3_than | Nốt mờ thùy dưới trái, đề nghị chụp lại sau 3 tháng. |
| ui.a_chon | Đã chọn |
| ui.giu_phien_ban_a_chon | Giữ phiên bản đã chọn |
| ui.bs_pham_thu_ha | BS. Phạm Thu Hà |
| ui.bs_vo_quoc_huy | BS. Võ Quốc Huy |
| ui.bs_ang_lan_anh | BS. Đặng Lan Anh |
| ui.bs_mai_van_khoa | BS. Mai Văn Khoa |
| ui.ha_pham_example_com_bv_thuc_hanh_a_23_10_2026 | ha.pham@example.com · BV Thực hành A · 23/10/2026 |
| ui.huy_vo_example_com_bv_thuc_hanh_b_22_10_2026 | huy.vo@example.com · BV Thực hành B · 22/10/2026 |
| ui.lan_dang_example_com_bv_thuc_hanh_a_01_10_2026 | lan.dang@example.com · BV Thực hành A · 01/10/2026 |
| ui.khoa_mai_example_com_bv_thuc_hanh_c_12_09_2026 | khoa.mai@example.com · BV Thực hành C · 12/09/2026 |
| ui.tim_theo_ho_ten_email | Tìm theo họ tên, email |
| ui.cho_duyet_2 | Chờ duyệt (2) |
| ui.du_lieu_cap_nhat_luc_09_05_duyet_khoa_can_ket_no | Dữ liệu cập nhật lúc 09:05. Duyệt/khóa cần kết nối mạng. |
| ui.duyet | Duyệt |
| ui.khong_hien_thi_du_lieu_benh_nhan_ca_hay_anh_ct_c | Không hiển thị dữ liệu bệnh nhân, ca hay ảnh CT của tài khoản này. |
| ui.nhat_ky_thao_tac_quan_tri | Nhật ký thao tác quản trị |
| ui.chua_co_thao_tac | Chưa có thao tác. |
| ui.23_10_2026_15_02_duyet_boi_quan_tri_vien | 23/10/2026 15:02 · Duyệt bởi Quản trị viên |
| ui.chi_tiet_tai_khoan | Chi tiết tài khoản |
| ui.duyet_tai_khoan | Duyệt tài khoản |
| ui.khoa_tai_khoan | Khóa tài khoản |
| ui.khoa_tai_khoan_nay | Khóa tài khoản này? |
| ui.bac_si_se_bi_ang_xuat_o_lan_ket_noi_ke_tiep_du_l | Bác sĩ sẽ bị đăng xuất ở lần kết nối kế tiếp; dữ liệu chưa đồng bộ được giữ trên máy của họ. |
| ui.ly_do_khoa | Lý do khóa * |
| ui.yeu_cau_tu_on_vi_cong_tac | Yêu cầu từ đơn vị công tác |
| ui.khoa | Khóa |
| ui.thong_ke_he_thong | Thống kê hệ thống |
| ui.bac_si_hoat_ong | Bác sĩ hoạt động |
| ui.anh_theo_nhan_ai | Ảnh theo nhãn AI |
| ui.chi_du_lieu_a_ong_bo | Chỉ dữ liệu đã đồng bộ |
| ui.khong_gom_ket_qua_gia_lap_mock_khong_co_du_lieu_ | Không gồm kết quả giả lập (mock). Không có dữ liệu định danh bệnh nhân. |
| ui.ngon_ngu_giao_dien | Ngôn ngữ, giao diện |
| ui.chua_the_ang_nhap_lan_au_tren_thiet_bi | Chưa thể đăng nhập lần đầu trên thiết bị |
| ui.lan_ang_nhap_au_tien_tren_thiet_bi_can_ket_noi_m | Lần đăng nhập đầu tiên trên thiết bị cần kết nối mạng. |
| ui.mat_khau_khong_ung_hay_nhap_lai | Mật khẩu không đúng. Hãy nhập lại. |
| ui.phan_tich_bang_may_chu | Phân tích bằng máy chủ? |
| ui.anh_se_uoc_gui_toi_may_chu_qua_ket_noi_ma_hoa_e_ | Ảnh sẽ được gửi tới máy chủ qua kết nối mã hóa để phân tích. Kết quả trả về cùng định dạng, nguồn thực thi ghi là “Máy chủ”. |
| ui.gui_va_phan_tich | Gửi và phân tích |
| ui.ang_kiem_tra_3_anh_moi | Đang kiểm tra 3 ảnh mới |
| ui.hop_le | Hợp lệ |
| ui.anh_chup_lai_se_canh_bao | Ảnh chụp lại — sẽ cảnh báo |
| ui.thu_lai | THỬ LẠI |
| ui.cho_phan_tich | Chờ phân tích |
| ui.ang_phan_tich | Đang phân tích… |
| ui.a_phan_tich | Đã phân tích |
| ui.thieu_grad_cam | Thiếu Grad-CAM |
| ui.phan_tich_loi | Phân tích lỗi |
| ui.thap | Thấp |
| ui.cao | Cao |
| ui.muc_ong_gop_tuong_oi_trong_anh_nay | Mức đóng góp tương đối trong ảnh này |
| ui.anh_goc | Ảnh gốc |
| ui.o_phu_grad_cam | Độ phủ Grad-CAM |
| ui.trang_chu | Trang chủ |
| ui.anh_gia_lap_chi_e_thiet_ke | ẢNH GIẢ LẬP — chỉ để thiết kế |
| ui.ang_kiem_tra_mo_hinh_tren_thiet_bi | Đang kiểm tra mô hình trên thiết bị… |
| ui.tu_ong_ien_autofill_cua_android | Tự động điền (Autofill của Android) |
| ui.thoat_lungct | Thoát LungCT? |
| ui.du_lieu_a_uoc_luu_tren_may_phan_tich_ang_chay_se | Dữ liệu đã được lưu trên máy. Phân tích đang chạy sẽ dừng khi thoát. |
| ui.thoat | Thoát |
| ui.chon_ngay_sinh | Chọn ngày sinh |
| ui.ho_tro_phan_loai_anh_ct_phoi | Hỗ trợ phân loại ảnh CT phổi |
| ui.ang_xu_ly | Đang xử lý… |
| ui.tren_ien_thoai | Trên điện thoại |
| ui.phan_tich_ai_van_chay_tren_ien_thoai_du_lieu_se_ | Phân tích AI vẫn chạy trên điện thoại. Dữ liệu sẽ đồng bộ khi có mạng. |
| ui.ang_ong_bo | Đang đồng bộ |
| ui.ang_gui_3_thay_oi | Đang gửi 3 thay đổi… |
| ui.khong_ket_noi_uoc_may_chu | Không kết nối được máy chủ |
| ui.ban_van_co_the_lam_viec_ngoai_tuyen_du_lieu_se_u | Bạn vẫn có thể làm việc ngoại tuyến; dữ liệu sẽ được đồng bộ sau. |
| ui.khong_thay_the_ket_luan_cua_bac_si | Không thay thế kết luận của bác sĩ. |
| ui.chi_oc | Chỉ đọc |
| ui.ca_a_hoan_tat_tao_ban_hieu_chinh_e_sua | Ca đã hoàn tất. Tạo bản hiệu chỉnh để sửa. |
| ui.du_lieu_mo_phong_khong_phai_ket_qua_ai_that | DỮ LIỆU MÔ PHỎNG — KHÔNG PHẢI KẾT QUẢ AI THẬT |
| ui.chi_co_trong_ban_dev_khong_tinh_thong_ke_khong_c | Chỉ có trong bản dev; không tính thống kê, không cho hoàn tất ca. |
| ui.7_ngay | 7 ngày |
| ui.30_ngay | 30 ngày |
| ui.xoa_vinh_vien_ca_nay | Xóa vĩnh viễn ca này? |
| ui.hoan_tat_ca_2 | Hoàn tất ca? |
| ui.hanh_ong_khong_the_hoan_tac_anh_va_ket_qua_cua_c | Hành động không thể hoàn tác. Ảnh và kết quả của ca sẽ bị xóa khỏi thiết bị và máy chủ. |
| ui.sau_khi_hoan_tat_ca_chi_con_oc_ban_van_co_the_xu | Sau khi hoàn tất, ca chỉ còn đọc. Bạn vẫn có thể xuất PDF. |
| ui.chup_anh | Chụp ảnh |
| ui.khong_the_ong_bo_thu_lai_sau | Không thể đồng bộ. Thử lại sau. |
| ui.a_luu_nhap | Đã lưu nháp |
| ui.a_chuyen_ca_vao_thung_rac | Đã chuyển ca vào Thùng rác |
| ui.hoan_tac | HOÀN TÁC |
| ui.khong_tim_thay_ket_qua | Không tìm thấy kết quả |
| ui.khong_tai_uoc_du_lieu | Không tải được dữ liệu |
| ui.thu_lai_2 | Thử lại |
| ui.du_lieu_tren_may_van_dung_uoc_thay_oi_se_ong_bo_ | Dữ liệu trên máy vẫn dùng được. Thay đổi sẽ đồng bộ khi có mạng. |
| ui.ca_gan_ay | Ca gần đây |
| ui.ang_phan_tich_2_3_anh | Đang phân tích 2/3 ảnh |
| ui.ang_tai_mo_hinh_tren_thiet_bi | Đang tải mô hình trên thiết bị… |
| ui.khong_mo_uoc_du_lieu_tren_may | Không mở được dữ liệu trên máy |
| ui.du_lieu_cua_ban_khong_bi_xoa_hay_thu_lai_neu_van | Dữ liệu của bạn không bị xóa. Hãy thử lại; nếu vẫn lỗi, liên hệ hỗ trợ kèm mã tra cứu. |
| ui.ma_tra_cuu | Mã tra cứu: ••••-•••• |
| ui.tai_lieu_pdf | Tài liệu PDF |
| ui.them_2 | Thêm (2) |
| ui.chon_anh_trinh_chon_cua_he_thong | Chọn ảnh (trình chọn của hệ thống) |
| ui.thang_3_1968 | Tháng 3, 1968 |
| doctor_detail.patient_case_summary | Chụp ngày {{date}} · {{count}} ảnh · {{status}} · {{label}} ({{score}}) |
| doctor_detail.case_source_picker_subtitle | Chọn nguồn tải ảnh lát cắt CT cho ca khám này |
| doctor_detail.ai_banner_simulated_title | Chế độ mô phỏng On-device |
| doctor_detail.ai_banner_simulated_body | Kết quả hiển thị trên thiết bị nhằm mục đích nghiên cứu và tham khảo chuyên môn, không thay thế chẩn đoán xác định của bác sĩ. |
| doctor_detail.ai_tab_orig | Ảnh gốc |
| doctor_detail.ai_tab_cam | Grad-CAM |
| doctor_detail.ai_share_notice_body | Chia sẻ ảnh lát cắt qua bảng chia sẻ hệ thống Android. |
| doctor_detail.pdf_template_val | V1.0 - Tiêu chuẩn |
| doctor_detail.pdf_session_tag | Lưu trữ an toàn trên thiết bị |
| doctor_detail.pdf_notice_title | Tạo tài liệu PDF (PDF-01) |
| doctor_detail.pdf_notice_body | [Chế độ mô phỏng] Chức năng biên dịch file PDF vật lý theo mẫu chẩn đoán hình ảnh sẽ được tích hợp ở gói PDF-01. Cấu hình đã chọn: Ngôn ngữ {{lang}}, Kèm Grad-CAM: {{cam}}. |
| doctor_detail.pdf_share_implemented_notice_title | Chia sẻ tài liệu |
| doctor_detail.common_yes | Có |
| doctor_detail.common_no | Không |
| doctor_detail.ai_gradcam_offline_unavailable | Không khả dụng ngoại tuyến (MSG-11) |
| doctor_detail.zoom_note | Zoom: {{scale}}x (Chạm đúp để đặt lại) |
| doctor_detail.case_simulated_image_title | Đã thêm ảnh cắt lớp |
| doctor_detail.case_simulated_image_body | [Mô phỏng] Đã nạp thành công ảnh lát cắt #{{slice}}. Dữ liệu đã lưu tạm trong phiên mô phỏng. |
| admin.mock_scope_notice | Các thao tác duyệt, khóa và mở khóa tài khoản được đồng bộ trực tiếp với Cloud Firestore. |
| admin.action_settings_sub | Tùy chọn ngôn ngữ và giao diện |
| admin.feature_notice_title | Tính năng Quản trị |
| admin.feature_notice_body | Liên kết đặt lại mật khẩu sẽ được gửi trực tiếp qua Firebase Authentication. |
| admin.theme_light | Sáng |
| admin.theme_dark | Tối |
| admin.theme_current_label | Chủ đề: {{theme}} |
| sync.pending_count_sub | thay đổi chờ gửi |
| sync.pending_count_real | {{count}} thay đổi chờ gửi |
| sync.all_synced_sub | Tất cả hồ sơ đã được đồng bộ |
| doctor_stats.title | Thống kê |
| doctor_stats.banner_simulated | Đang tổng hợp số liệu từ kho lưu trữ mã hóa cục bộ... |
| trash.cases_title | Thùng rác ca bệnh |
| trash.banner_title | Quản lý thùng rác ca bệnh |
| trash.empty_trash_title | Dọn sạch thùng rác? |
| trash.empty_trash_confirm_body | Toàn bộ ca bệnh trong thùng rác và các tệp ảnh cắt lớp, báo cáo đính kèm sẽ bị xóa vĩnh viễn khỏi bộ nhớ máy. Thao tác này KHÔNG thể hoàn tác. |
| trash.empty_title | Thùng rác trống |
| trash.empty_body | Không có ca bệnh nào trong thùng rác. |
| trash.filter_all | Tất cả |
| cloud_backup.consent_title | Bật sao lưu ảnh CT và phiếu PDF? |
| cloud_backup.consent_body | Ảnh CT và phiếu PDF của bạn có thể được sao lưu riêng theo tài khoản trên Firebase Cloud Storage để khôi phục khi đổi thiết bị. AI vẫn chạy 100% trên điện thoại. Mặc định chỉ tải lên khi có Wi-Fi và bạn có thể tắt bất cứ lúc nào trong mục Tôi. |
| cloud_backup.consent_enable_btn | Bật sao lưu (chỉ Wi-Fi) |
| cloud_backup.consent_later_btn | Để sau |
| cloud_backup.wifi_only_sub | Tránh dùng dữ liệu di động 4G/5G khi sao lưu ảnh CT. |
