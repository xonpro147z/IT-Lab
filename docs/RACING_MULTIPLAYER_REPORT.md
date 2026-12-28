# Đường đua nhiều người (2.16.2)
Phòng 2 đến 8 xe, mặc định 4. Chủ phòng thêm "Bạn ảo", luôn có nhãn. Chơi một mình với ba bạn ảo giữ nguyên.

- Mọi máy dựng xong sân (chờ tối đa 15 giây) thì máy chủ mới đếm 3, 2, 1. Máy yếu không xuất phát sau.
- Máy chủ giữ vị trí, vòng, hộp quà, bong bóng, xếp hạng. Một hộp quà chỉ một bạn nhận. Chạy ngược không được tính vòng.
- Trận xong khi mọi người còn chơi đã về đích, hoặc 45 giây sau bạn đầu tiên, hoặc sau 6 phút.
- Va chạm mềm như trước. Xe của em không giật khi bị đẩy: phần lệch trượt về.

| Yêu cầu | Cách thử |
|---|---|
| 4 và 8 người thật, 1 người + 3 bạn ảo, chơi lại | kiểm thử qua WebSocket thật |
| Xuất phát cùng lúc, về đích sát nhau, tranh một hộp quà, chạy ngược, kẹt, đưa xe về đường | kiểm thử luật |
| Ngắt 1, 5, 12 giây; tải lại trang giữa trận | chạy thật trên 2 ứng dụng Electron |
| Đoán lệch khi mạng tốt | P50 bằng 0, P95 0,5 m (xem `LOAD_TEST_REPORT.md`) |

P95 0,5 m đến từ va chạm giữa hai xe: máy em thấy xe bạn trễ khoảng 0,1 giây nên đoán cú húc chưa thật khớp.
