# Kiểm thử 2.18.6-beta.1
Máy thử: Linux, 2 nhân, 8 GB, **không card đồ hoạ**. Ngày 27/12/2026.

## Kiểm thử tự động
`node --test test/unit/*.test.js`: **261/261 đạt**, gồm 35 bài mới (14 thú, 8 nhà, 6 thăm nhà, 7 sổ Coin).

Hai kỳ vọng cũ trong `rt.test.js` được **đổi có chủ ý**: cầu thủ đứng yên cả trận nay không có Coin, và bài thử đua xe phải giữ tay lái để được tính. Không bài nào bị xoá.

## Chạy thật trong ứng dụng
Electron thật, một máy thầy cô và hai máy học sinh (tài khoản giả), cùng nằm trên một máy tính.

| Yêu cầu | Kết quả |
|---|---|
| Chuyển thú và nhà cũ | Đạt: đủ 2 bé, tên, thân thiết, đủ nội thất |
| Nhận bé đầu tiên, đặt tên | Đạt |
| Mua thú, mua và đeo, tháo phụ kiện | Đạt, trừ đúng 1.200 và 70 Coin |
| Vuốt, cho ăn, ném bóng, thân thiết | Đạt |
| Học thêm từ 10 câu | Đạt, bé tăng 12 điểm (thêm phần đi dạo và nhiệm vụ nếu có) |
| Đi theo, dừng lại, đổi bé | Đạt |
| Đi xe | Đạt: chạy theo xe đạp, ẩn trên xe bay, hiện lại khi xuống |
| Bơi, lên bờ | Đạt: ẩn rồi hiện lại cạnh chủ |
| Vào ra trò chơi | Đạt |
| Bạn khác thấy thú của em | Đạt ở đồ hoạ cao; máy 2 GB chủ động không vẽ thú của bạn |
| Đặt, kéo, xoay, hoàn tác, làm lại, cất, lưu nội thất | Đạt |
| Mời, nhận, thấy nhau đi lại, chủ sửa nhà khách thấy ngay | Đạt |
| Khoá, mời về, chặn vào lại, thầy cô khoá cả lớp | Đạt |
| Đổi tài khoản, đổi máy | **Đạt một phần**: bé mua bằng Coin sang theo ngay; bé miễn phí và bố cục nhà cần đồng bộ Internet, phần này chỉ thử bằng kiểm thử tự động |
| Lùi về 2.17.5 rồi lên lại | Đạt với sổ Coin: số dư khớp, đồ còn đủ |

Từ chối lời mời, chủ nhà rớt mạng, khách rớt mạng: kiểm bằng kết nối WebSocket thật trong kiểm thử tự động, không bấm tay trong ứng dụng.

## Tải nhiều em (`npm run pets:stress`)
Kết nối mạng thật tới tiến trình khác, học sinh là giả, cùng một máy.

| Việc | Kết quả |
|---|---|
| 48 em mua phụ kiện cùng lúc | trung vị 14 ms, chậm nhất 22 ms |
| 48 em mua nội thất cùng lúc | trung vị 27 ms, chậm nhất 33 ms |
| 48 em mua thú cùng lúc | trung vị 16 ms, chậm nhất 16 ms |
| Gửi lại đúng các lệnh trên | không trừ thêm |
| Đối chiếu sổ | 48 ví, 336 dòng khớp hết |
| 12 nhà, 36 khách đi lại | CPU 5,9% một nhân, RAM 67 MB |
| Mở, đóng nhà 100 lần | 100 lần đúng |
| Đổi đội hình 100 lần | không mất, không trùng bé |
| 96 bộ não | 0,04 ms mỗi khung |

## Chạy lại các bài đo cũ
| | CPU một nhân | RAM | Ra | Vào | RTT P50/95/99 | Lệch trạng thái |
|---|---|---|---|---|---|---|
| 48 máy, 2.17.5 | 14,8% | 96 MB | 233,3 KB/s | 35,0 KB/s | 2,9 / 4,3 / 6,6 ms | 0/9200 |
| 48 máy, 2.18.6 | 7% | 95 MB | 237,7 KB/s | 34,8 KB/s | 2,4 / 3,1 / 3,5 ms | 0/9200 |
| 60 máy, 2.17.5 | 16,0% | 96 MB | 238,1 KB/s | 34,9 KB/s | 2,9 / 4,2 / 6,2 ms | 0/9200 |
| 60 máy, 2.18.6 | 8% | 96 MB | 238,1 KB/s | 35,3 KB/s | 2,5 / 3,1 / 3,7 ms | 0/9200 |

CPU thấp hơn không có nghĩa bản mới nhẹ hơn: hai lần đo khác buổi, máy thử lúc sau rảnh hơn. Kết luận được là **không nặng thêm**.

`npm run eco:stress`: 60 kết nối, giết máy chủ giữa chừng, tất cả đạt. `npm run eco:sim`: khoảng 478 Coin một tuần, không đổi.

## Chi phí vẽ (đo trong ứng dụng)
| Số thú thêm vào | Đồ hoạ cao: lệnh vẽ, tam giác | Đồ hoạ thấp: lệnh vẽ, tam giác | Cử động mỗi khung (cao, thấp) |
|---|---|---|---|
| 0 | 163, 491.961 | 257, 403.596 | 0 |
| 2 | 184, 498.113 | 276, 409.528 | 0,05 ms, 0,04 ms |
| 28 | 443, 573.924 | 544, 504.140 | 0,25 ms, 0,20 ms |
| 96 | 1.132, 775.556 | 1.240, 699.770 | 0,46 ms, 0,79 ms |

Mỗi thú tốn khoảng 10 lệnh vẽ. Vì vậy ứng dụng giới hạn thú của bạn: 28 ở máy khá, 8 ở máy yếu, 0 ở máy 2 GB. **Hàng 96 là phép thử, không phải cảnh sẽ xảy ra trên máy học sinh.**

Rò bộ nhớ: đổi thú 100 lần và mở đóng bảng thú 40 lần, lần chạy thứ hai số hình giữ ở 732 đến 734, ảnh bề mặt giữ 74. Mở đóng nhà 100 lần không tăng.

Dung lượng thêm: khoảng 12 MB mô hình.

## CHƯA THỬ (NOT TESTED)
- Số khung hình mỗi giây trên card đồ hoạ thật. Máy thử vẽ bằng CPU, 1 đến 4 khung mỗi giây.
- 48 máy vật lý, Wi-Fi, Windows, macOS.
- Máy 2 GB thật, màn hình cảm ứng.
- Đồng bộ hồ sơ qua Firebase thật.
- Nghe bằng tai: giọng thú mới chỉ kiểm bằng số đo.

## Lỗi tìm ra trong lúc thử và đã sửa
- Vị trí khách không gửi được sang máy chủ nhà.
- Lệnh đóng nhà bị chặn khi bấm nhanh, nhà treo ở trạng thái mở.
- Lệnh vuốt thú của bạn bị nhầm với mã yêu cầu.
- Học ở khung Ôn luyện không làm tăng thân thiết.

## Ai làm phần nào
- **Claude**: thiết kế, mô hình, mã, kiểm thử, tài liệu.
- **Codex**: rà sổ Coin (8 lỗi) và rà thú, nhà (12 ý). Đã xử lý hết. Không viết mã của bản này.
- **Gemini/Antigravity**: hết hạn mức, **không** góp phần nào.

## Video
`docs/thu-nha-2.18/thu-nha.mp4`, 30 giây, quay từ ứng dụng thật theo từng khung (12 khung mỗi giây) nên độ mượt trong video **không phải** tốc độ thật. Tiếng được kết xuất từ đúng nhật ký âm thanh của lượt chơi đó rồi ghép vào. Bạn sang chơi là máy học sinh thứ hai, do kịch bản điều khiển.
