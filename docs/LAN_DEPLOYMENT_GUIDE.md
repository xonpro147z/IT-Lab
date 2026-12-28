# Hướng dẫn dùng website trong phòng máy
## Mở website
1. Mở **IT Island Giáo viên**, đăng nhập.
2. Vào **Lớp học**, **Website lớp học**, bấm **Khởi động website lớp học**.
3. Windows hỏi tường lửa: chọn **Mạng riêng**, bấm **Cho phép**.
4. Bấm **Phóng to cho cả lớp** rồi chiếu lên bảng.

Lần sau mở app, website tự bật lại.

## Học sinh vào
Mở Chrome, Edge hoặc Safari. Quét mã, hoặc gõ đủ địa chỉ, ví dụ `http://192.168.1.20:3000`. Đăng nhập bằng tài khoản thầy cô đã cấp. Không cần Internet.

## Điện thoại của thầy cô
1. Ở mục Website lớp học, bấm **Lấy mã ghép nối**.
2. Trên điện thoại mở địa chỉ lớp thêm `/teacher`, nhập mã.
3. Trên máy chính bấm **Cho phép**.

Từ đó xem 48 em, giao bài, nhắn, khen, tạm dừng máy học sinh, điều khiển trò chơi. Màn chiếu ở `/presentation`. Quyền hết sau 5 giờ hoặc khi máy chính đăng xuất.

## Không vào được
| Hiện tượng | Cách sửa |
|---|---|
| Không máy nào vào được | Cho phép app qua tường lửa Windows |
| Máy dây vào được, Wi-Fi không | Bộ phát đang bật "cách li thiết bị". Nhờ người quản trị mạng tắt |
| Địa chỉ đổi sau khi khởi động lại | Xem lại địa chỉ trong app. Nhờ quản trị mạng cấp IP cố định cho máy thầy cô |
| Máy có hai mạng | Chọn đúng mạng ở mục Mạng dùng cho lớp |
| Báo cổng bận | App tự sang cổng kế, địa chỉ mới hiện ngay |
| Máy không vẽ được đảo | Vẫn học và làm bài được. Cập nhật trình duyệt và card đồ hoạ |

## HTTPS trong lớp (không bắt buộc)
Cần khi muốn cài như ứng dụng hoặc mã hoá toàn bộ. Dùng [mkcert](https://github.com/FiloSottile/mkcert):
```
mkcert -install
mkcert -cert-file cert.pem -key-file key.pem 192.168.1.20 localhost
```
Tạo thư mục `https` trong thư mục dữ liệu của app rồi đặt hai tệp vào đó, sau đó tắt và bật lại website. Thư mục dữ liệu: Windows `%APPDATA%\TinHocLab Giáo viên\ic3`, macOS `~/Library/Application Support/TinHocLab Giáo viên/ic3`, Linux `~/.config/TinHocLab Giáo viên/ic3`. Mỗi máy học sinh phải cài chứng chỉ gốc của mkcert một lần, nếu không trình duyệt sẽ cảnh báo.
