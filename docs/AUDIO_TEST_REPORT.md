# Kiểm thử âm thanh 2.15.0

**Chưa ai nghe bằng tai.** Mọi mục PASS dưới đây dựa trên số đo và trạng thái máy. Độ hay, độ dễ chịu và cân bằng giữa các tiếng cần thầy/cô nghe thật.

## Chạy thật, tự động

`node --test test/unit/*.test.js`: 167/167 (154 bài cũ và 13 bài mới).
`python3 tools/audio/check.py` (Chrome, AudioContext thật): 23/23. Gồm:

| Việc | Kết quả |
|---|---|
| Chưa bấm gì thì chưa tạo AudioContext; bấm rồi có đúng một | PASS |
| Tắt tiếng: treo trong 0,2 giây, gọi 50 hiệu ứng không tạo nguồn nào | PASS |
| Bật tắt 100 lần | PASS |
| Đổi bài 50 lần, bài cũ tắt hết | PASS |
| 300 hiệu ứng dồn dập: không quá 30 tiếng, xong thì tháo sạch | PASS |
| Mở đóng nhạc và xe của trò chơi 50 lần: vẫn một AudioContext | PASS |
| Kéo thanh âm lượng 60 lần không khởi động lại bài | PASS |
| Lệnh lớp: im lặng, giờ học, em đã tắt vẫn tắt, rời lớp trả mức cũ | PASS |
| Chuyển cửa sổ thì im, quay lại thì chạy tiếp | PASS |
| Nhiều xe: tối đa ba tiếng máy, xuống xe thì tắt | PASS |
| Mọi thanh 100%, 48 bạn di chuyển, 8 hiệu ứng lặp liên tục | đỉnh 0,91, không mẫu nào chạm trần |
| Tắt tiếng, hoặc mọi thanh về 0 | tín hiệu ra đúng bằng 0 |
| 13 vòng lặp nối liền | PASS |
| Đi bộ 8 giây | 25 bước, hoạt ảnh 24 |

Trong đảo thật (Chrome, card đồ hoạ giả lập): nhạc, môi trường, bước chân, xe, Đường đua, cần ảo, thẻ thưởng, Cài đặt đã mở và chụp ảnh. Máy học sinh đọc lệnh lớp qua HTTP thật từ `TeacherServer`: PASS.

## Mô phỏng

- 48 bạn: dữ liệu giả trên một máy, không phải 48 máy.
- Máy 2 GB, máy yếu: ép cấp máy trong mã, không phải máy thật.
- Mẫu .mp3 và tiếng trong video: kết xuất ngoại tuyến bằng chính `audio.js`. Video quay từng khung, tiếng phát lại đúng nhật ký âm thanh của đoạn quay đó. Không phải thu trực tiếp khi chơi.

## NOT TESTED

- Nghe bằng tai, loa phòng máy, tai nghe, chơi liền 45–90 phút.
- Electron trên Windows, macOS, Linux. Máy trường thật, số khung hình mỗi giây.
- Thẻ "Âm thanh trên đảo" ở ứng dụng giáo viên: chưa thử giữa hai máy thật qua LAN.
- Cần ảo với màn cảm ứng thật (mới thử bằng con trỏ chuột).
- Hết phiên, đổi tài khoản giữa chừng với tiếng đang phát: đổi tài khoản tải lại trang nên âm dừng theo, chưa có bài thử riêng.
