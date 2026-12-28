# Chạy trò chơi nhiều người trong phòng máy
## Cần có
- Máy thầy cô: ứng dụng Giáo viên, máy chủ lớp đang bật. Nên cắm dây mạng.
- Máy học sinh: bản 2.16 trở lên, cùng mạng LAN. Bản cũ vẫn vào đảo được nhưng không thấy phần chơi chung.
- Không cần Internet, không cần tài khoản mới, không tốn phí. Không phải mở thêm cổng: vẫn dùng TCP 47123 và UDP 47124 như trước. Đừng tắt tường lửa.

## Thử với hai máy thật
1. Máy A mở ứng dụng Giáo viên, xem địa chỉ ở góc dưới bên trái.
2. Máy B và C đăng nhập hai tài khoản học sinh cùng lớp, vào đảo. Trong Điện thoại đảo bấm **Chơi cùng bạn**; góc phải phải ghi "Đã kết nối".
3. B mở phòng Phao Lăn, mời C. C đồng ý, bấm Sẵn sàng, B bấm Bắt đầu.
4. Rút dây mạng máy C 5 giây rồi cắm lại: C phải tự vào lại đúng phao của mình.
5. Mở phòng Bóng đá, kiểm tra hai máy thấy cùng một quả bóng.

## Thử cả phòng
1. Bắt đầu 10 máy, rồi 24, rồi cả lớp. Mỗi lần nhìn trang Trò chơi nhiều người.
2. Mở **Thi pha màu** cho cả lớp, 4 đội, 5 câu.
3. Chia nhóm: 8 em đua, 8 em phao, 12 em bóng đá, còn lại dạo đảo hoặc xem trận.
4. Ghi lại nhãn mạng ở máy học sinh. Nhiều máy báo "Kết nối chậm" thường do Wi-Fi yếu; hãy thử cắm dây.

## Khi không nối được
| Thấy | Làm |
|---|---|
| "Chưa nối được máy thầy cô" | xem máy chủ lớp đã bật chưa; hai máy có cùng mạng không; thử nhập địa chỉ máy thầy cô ở màn đăng nhập |
| Nhiều mạng Wi-Fi khách chặn máy này thấy máy kia | dùng mạng nội bộ của phòng máy |
| "Tài khoản của em đang mở ở máy khác" | mỗi em một tài khoản; bấm "Chơi ở máy này" để chuyển |

## Công cụ cho người phát triển (không nằm trong bộ cài)
| Lệnh | Việc |
|---|---|
| `npm run start:teacher` | ứng dụng giáo viên thật |
| `npm run rt:server` | máy chủ thử không giao diện, chỉ nghe trên máy này |
| `npm run rt:students -- --n 10` | 10 học sinh mô phỏng vào máy chủ thử, tự vào phòng đang chờ |
| `npm run rt:students -- --n 10 --host 192.168.1.10 --port 47123 --khach` | vào ứng dụng giáo viên thật chưa nhập tài khoản nào |
| `npm run rt:load`, `npm run rt:load60` | thử tải 48 và 60 máy mô phỏng |
| `npm run rt:load:all`, `npm run rt:load:net` | mọi cỡ lớp; mạng trễ, rung, ngắt |
| `npm run rt:status` | số đo của máy chủ thử |
| `npm run rt:studio` | Network Debug Studio tại http://127.0.0.1:47290 |
