# AUDIT – IT Island (cập nhật 2026-12-12, bản 1.59.0)

| # | Mức | Vấn đề | Trạng thái |
|---|-----|--------|-----------|
| A1 | Critical | Mã băm mật khẩu HS công khai (`acc/`, `prof/`) | DONE 1.51.0 |
| A2 | Critical | HS đọc hồ sơ/tiến độ HS khác | DONE (rules test) |
| A3 | Critical | Đề đọc công khai, lộ đáp án | DONE 1.51.0; đề riêng tư mặc định 1.59.0 |
| A4 | High | GV sửa/xoá đề GV khác | DONE 1.51.0 |
| A5 | High | LAN tin điểm/XP máy HS khai | DONE 1.52.0 (máy GV chấm lại) |
| A6 | Critical | Đáp án đề chính thức nằm trên máy HS | DONE 1.53.0 (chỉ LAN) |
| A12 | Critical | BOOT: ai cũng tự thành ADMIN khi Firebase trống | DONE 1.59.0: chỉ máy có UID ghi ở nút `owner` (tạo trong Console) |
| A13 | Critical | `tses`: GV chỉ dùng Google bị giả phiên bằng khoá rỗng | DONE 1.59.0 (`k` phải là chuỗi) |
| A14 | High | GV đọc/sửa/đặt lại mật khẩu HS mọi lớp | DONE 1.59.0 (`tcls/{GV}/{classId}`) |
| A15 | High | ADMIN thường cấp ADMIN / khoá ADMIN chính | DONE 1.59.0 (chỉ chủ hệ thống) |
| A16 | High | API LAN tin tên/lớp máy HS, ai gõ trùng tên vào thay chỗ | DONE 1.59.0 (phiên `x-thl-tok` 12 giờ) |
| A17 | High | Đường vào Đảo bằng phiên lưu sẵn bỏ qua kiểm tra mạng | DONE 1.59.0 (một cổng: mạng thật + tài khoản xác thực trong lần chạy) |
| A18 | Medium | Khoá HS chưa thu hồi phiên đang mở | DONE 1.59.0 |
| A7 | High | Kết quả online chưa về GV phụ trách | TODO |
| A8 | High | XP/xu tự luyện trong `prog` do máy HS ghi | KNOWN ISSUE – chỉ là tự luyện, không phải điểm chính thức |
| A9 | Medium | `tch/` (họ tên, email GV) đọc được khi đăng nhập | TODO (Google login cần) |
| A19 | Low | `#lgGoogle` không tồn tại (bấm TK Google cũ bị lỗi) | DONE 1.59.0 |
