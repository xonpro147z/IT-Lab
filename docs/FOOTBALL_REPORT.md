# Bóng đá chung (2.16.0)
**Cách chạy.** Mỗi lớp có một quả bóng cho mỗi sân, nằm ở máy thầy cô. Đứng gần sân thì máy tự nhận bóng.
- Không mở phòng: ai chạm bóng cũng được, cú chạm đầu tiên mở trận 3 phút như trước.
- Mở phòng: hai đội, sân mini tối đa 3 đấu 3, sân lớn 6 đấu 6. Chỉ người trong trận chạm được bóng, các bạn khác đứng xem.

**Máy chủ giữ:** vị trí, vận tốc, ma sát, nảy, cột dọc, cú sút, bàn thắng, đồng hồ, giao bóng, kết quả. Dùng lại `stepBall` có sẵn, cú sút tách ra `kickBall` để hai bên dùng chung. Luật không đổi.
**Máy học sinh:** gửi chỗ đứng 20 lần/giây khi ở trên sân, tính tiếp bóng, hiện ngay cú chạm của mình rồi khớp lại.

| Tình huống | Xử lý | Kiểm thử |
|---|---|---|
| Hai bạn chạm cùng lúc | bạn gần bóng hơn được tính, chỉ một cú | có |
| Bóng qua vạch | ghi một lần, bóng nằm trong lưới 2,2 giây rồi giao lại | có |
| Bàn thắng sát giờ | xét bàn trước, trừ giờ sau, nên được tính | có |
| Chạy nhanh vô lý, dịch chuyển | ghìm ở 16 m/giây; nhảy xa hơn 6 m thì không sút được trong 0,3 giây | có |
| Rời trận, mất mạng, vào lại | giữ chỗ 30 giây | có |
| Máy thầy cô mở lại | trận dừng, báo cho học sinh, không thưởng | chạy thật |

**Đã chạy thật trên 2 ứng dụng Electron + 1 ứng dụng giáo viên (cùng một máy):** hai bên thấy cùng vị trí bóng (lệch không quá 0,1 đến 0,5 m giữa hai lần hỏi không cùng lúc), tỉ số 2 : 0 giống nhau, đội thắng +15 XP, đội thua +8 XP.

**Bạn máy (NPC):** chỉ có một mình em gần sân thì vẫn đá với bạn máy như trước. Có bạn thật thứ hai tới gần hoặc mở trận thì bạn máy ra ngoài biên đứng xem. Va chạm người với người không có, như trước.
