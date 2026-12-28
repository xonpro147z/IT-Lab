# Lộ trình chơi nhiều máy

Chưa làm trong 2.14.0 và 2.15.0 (2.15.0 chỉ làm âm thanh, hiệu ứng, cần ảo). Dự kiến bắt đầu ở 2.16.0. Tài liệu này ghi đúng hiện trạng và việc cần có trước khi mở rộng.

## Hiện trạng

| Trò | Một mình | Bạn ảo | Cùng một máy | Mạng LAN | Qua Internet (Firebase) |
|---|---|---|---|---|---|
| Đường đua, Phao Lăn | Có | Có, 3 | Không | Không | Không |
| Phòng RGB | Có | Không | Không | Không | Không |
| Bài Màu, Cờ vua, Tỉ phú Đảo, Ma Sói | Có, với bạn ảo | Có | Không | Có | Có, chậm hơn |
| Cờ thám hiểm, Đấu nhanh, Kéo co, Hacker, Đua ngôi sao | Có, với bạn ảo | Có | Không | Có | Có, chậm hơn |
| Đấu trường của thầy cô | Không | Không | Không | Có, qua máy giáo viên | Có, bằng mã kết nối |
| Câu cá, ném rổ | Có | Không | Không | Bạn khác chỉ thấy dáng | như LAN |
| Bóng đá | Có | Có, ở sân lớn | Không | Thấy bạn chạy; bóng mỗi máy một khác | như LAN |
| Đu quay, đàn piano, nắm tay, ném tuyết | Có | Không | Không | Có | Có |

Đảo chính đồng bộ vị trí theo nhịp: LAN 4 lần mỗi giây, Internet mỗi giây một lần. Bàn chơi do máy tạo bàn giữ luật, máy khác chỉ gửi nước đi.

48 người trên đảo và số người trong một ván là hai việc khác nhau. Một ván hiện tối đa 12 bạn (Ma Sói); đảo không bị giới hạn theo con số đó.

## Trần của kênh hiện tại
- Trạng thái mỗi em dưới 1.500 ký tự, mỗi sự kiện dưới 600 ký tự, 5 sự kiện mỗi lượt.
- Đủ cho trò theo lượt. Không đủ cho đua xe hay xô đẩy, vì hai trò đó cần khoảng 15–20 lần mỗi giây.

## Thứ tự nên làm
1. **Bóng đá trên LAN.** Một máy trong sân (người vào trước) giữ bóng và gửi vị trí, vận tốc, tỉ số khoảng 10 lần mỗi giây. Máy khác nội suy. Luật bóng đã tách thành `stepBall` nên dùng lại được. Cần thêm một kênh UDP hoặc WebSocket riêng ở máy giáo viên.
2. **Phao Lăn 4 bạn thật trên LAN.** Máy tạo phòng chạy `stepPush`, máy khác chỉ gửi phím. Thiếu người thì thêm bạn ảo như hiện nay.
3. **Đường đua 4 bạn thật.** Mỗi máy tự lái xe mình và gửi vị trí; máy chủ phòng quyết định hộp đồ, thứ hạng. Va chạm giữa hai xe thật cần nới lỏng để không giật.
4. **Phòng RGB hai đội.** Cùng một đề, so điểm khi hết giờ. Chỉ cần gửi kết quả nên dùng ngay kênh cũ.

## Điều kiện trước khi bắt đầu
- Đo trên phòng máy thật: 48 máy vào đảo, bốn phòng chơi cùng lúc, ghi độ trễ và số gói mất.
- Không nới luật Firebase và không làm bản thời gian thực qua Internet khi còn ở gói Spark.
- Vai bí mật chỉ gửi tới đúng người, như Ma Sói đang làm.

## Âm thanh và hiệu ứng khi có nhiều máy (ghi thêm ở 2.15.0)
- Đã có: tiếng chân, tiếng xe của bạn ở gần tính ngay trên máy em từ vị trí đã đồng bộ, không gửi thêm gì.
- Chưa có: bạn lên cấp, nhận thưởng thì máy khác chưa thấy. Cần một sự kiện ngắn, tối đa một lần mỗi 10 giây mỗi bạn.
- Bóng đá đồng bộ rồi thì tiếng đá, còi, ghi bàn phải phát theo sự kiện của máy giữ bóng, không theo bóng giả lập của từng máy.
