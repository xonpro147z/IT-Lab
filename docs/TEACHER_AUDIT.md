# Rà soát ứng dụng giáo viên trước khi sửa (2.21.1)
Đọc mã `lan.js`, `ic3main.js`, `rt-server.js`, `src/ic3/teacher*.js`, và chụp mọi trang (`screenshots-2.22/truoc/`). Codex rà soát mất dữ liệu độc lập, chỉ đọc.

## Đang chạy tốt, giữ lại
Đề ôn luyện, ngân hàng câu hỏi, bài giảng, tổ chức trò chơi, tài khoản, Coin và nhật ký giao dịch, kết quả làm bài, báo cáo IC3, quản trị, đồng bộ Firebase.

## Chưa có
Lệnh tới máy học sinh ngoài đảo, tiết học có đồng hồ, điểm danh, bảng từng em từng câu, chữa bài trên màn chiếu, hồ sơ một em, báo cáo PDF.

## Trùng hoặc khó dùng
- "Đang online" chỉ xem, không làm được gì với em đang chọn.
- Điều khiển đảo nằm trong Học sinh, cách xa danh sách em đang nối.
- Trang chủ không cho biết lớp đang làm gì.
- Muốn giao đề phải vào kho đề, xuất bản, rồi nhắc miệng.

## Đồng bộ và hiệu năng
- Máy học sinh chỉ báo có mặt 15 giây một lần, và chỉ khi mở phần Tin học. Ở phần khác thì thầy cô không thấy.
- Kho 10.000 câu vẫn nhanh, không cần viết lại. Số đo ở `PERFORMANCE_REPORT.md`.

## Mất dữ liệu
Mười lỗi, xem `DATA_INTEGRITY_REPORT.md`.
