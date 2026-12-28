# Bảo mật bản web
## Cách bảo vệ
| Rủi ro | Cách chặn | Có bài kiểm |
|---|---|---|
| Lộ mật khẩu trên http | Máy chủ gửi chuỗi dùng một lần, trình duyệt trả chữ kí HMAC. Mật khẩu và mã băm không đi qua mạng | Có |
| Đoán mật khẩu | 12 lần một phút cho mỗi tên và máy, 60 cho mỗi tên, 90 cho mỗi máy | Có |
| Đọc tệp trên máy thầy cô | Chỉ phát thư mục `src/` theo danh sách đuôi. Trang giáo viên và nội dung chưa duyệt trả 404 | Có |
| Trang lạ gọi vào máy thầy cô | Kiểm Host và Origin cho cả WebSocket | Có |
| Học sinh vào trang giáo viên | Mã 6 số 3 phút, thầy cô bấm Cho phép trên máy chính, cookie HttpOnly 5 giờ, gỡ được từng máy | Có |
| Thiết bị giáo viên bị mất | Không đổi được mật khẩu, tài khoản, không xoá kết quả, không mở tệp. Danh sách học sinh không kèm mật khẩu, ngày sinh | Có |
| Máy chính đăng xuất | Mọi thiết bị mất quyền và luồng sự kiện đóng | Có |
| Một yêu cầu lỗi làm tắt app | Bắt lỗi từng yêu cầu | Có |
| Chèn mã | CSP chỉ cho tệp cùng địa chỉ. Còn `unsafe-inline` như bản desktop | Không |

Codex đọc bản tóm tắt thiết kế và nêu tám điểm. Đã sửa ba: luồng sự kiện sau khi hết phiên, lỗi trong hàm xử lý, trần cho bảng thiết bị. Khi rà lại thêm một điểm: bạn khác không còn khoá được tên của em bằng cách đăng nhập sai liên tục.

## Còn phải biết
- **http không mã hoá.** Người trong cùng Wi-Fi có công cụ nghe mạng thấy được nội dung và mã phiên của em. Mật khẩu thì không. Muốn kín hoàn toàn, dùng HTTPS theo LAN_DEPLOYMENT_GUIDE.md. Dữ liệu ghép nối của thầy cô cũng vậy: đừng ghép trên Wi-Fi lạ.
- Ngân hàng câu luyện tập có sẵn nằm trong mã trang, kèm đáp án, giống bản desktop. Đề kiểm tra chính thức do máy thầy cô chấm, đáp án không gửi xuống.
- XP tự luyện do máy em báo lên, như trước. Coin và điểm chính thức do máy thầy cô giữ.
- Chưa có bên ngoài kiểm thử xâm nhập.
