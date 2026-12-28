# Kiểm thử 2.17.5-beta.1

Máy thử: Linux, 2 nhân, không card đồ hoạ. Ngày 27/12/2026.

## Đã chạy thật

| Kiểm thử | Kết quả |
|---|---|
| `node --test test/unit/*.test.js` trong kho mã | 226/226 đạt, trong đó 26 bài mới về Coin |
| Chạy riêng từ gói ZIP | 178/178 đạt |
| Ứng dụng Electron thật: 1 máy thầy cô, 2 máy học sinh, tài khoản giả | Tặng, mua, mặc, thiếu Coin, duyệt bài, hoàn tác, trận Pha màu 2 em (10 và 5 Coin), chấm lại bài ôn (80 Coin), nhiệm vụ tuần, huy hiệu |
| Tự sửa localStorage để mặc đồ chưa mua | Bị gỡ khi đồng bộ |
| Tắt đột ngột ứng dụng thầy cô (kill) rồi mở lại | Học sinh thấy "chưa đồng bộ", mua bị từ chối, nối lại sau khoảng 2 giây kể từ khi máy lên, số dư đúng |
| Học sinh còn dùng 2.16.5 với máy thầy cô 2.17.5 | Đăng nhập và Tủ đồ dùng được |

## Mô phỏng trên một máy (`npm run eco:stress`)
Kết nối là kết nối mạng thật tới tiến trình khác, học sinh là giả.

| Việc | Kết quả |
|---|---|
| 60 kết nối cùng lúc | đạt |
| Tặng 48 em một lượt | 7 ms, mỗi em đúng một tin riêng |
| Gửi lại cùng đợt cho 60 em | 48 bỏ qua, 12 được bù |
| 48 em mua cùng lúc | P50 33.3 ms, P95 34 ms |
| Một em bấm 10 lần | trừ một lần |
| Một trận báo 20 lần | cộng một lần |
| Giết máy chủ giữa đợt mua | 49 lệnh đã báo xong đều còn trên đĩa (50 lệnh đã ghi, 144 lệnh gửi đi) |
| 100 lần mua liên tiếp | P95 2.9 ms |
| Đối chiếu cuối | 60 ví, 396 dòng, khớp hết |

## So với 2.16.5, đo cùng buổi, cùng máy

| | CPU một nhân | RAM | Ra | Vào | RTT P50/95/99 | Lệch trạng thái |
|---|---|---|---|---|---|---|
| 48 máy, 2.16.5 | 13,7% | 85 MB | 235,1 KB/s | 34,7 KB/s | 2,8 / 4,1 / 5,5 ms | 0/9200 |
| 48 máy, 2.17.5 | 14,8% | 96 MB | 233,3 KB/s | 35,0 KB/s | 2,9 / 4,3 / 6,6 ms | 0/9200 |
| 60 máy, 2.17.5 | 16,0% | 96 MB | 238,1 KB/s | 34,9 KB/s | 2,9 / 4,2 / 6,2 ms | 0/9200 |

Mỗi cấu hình đo một lần 25 giây, chênh lệch nhỏ chưa kết luận được. Lưu lượng khi không có giao dịch không tăng.

## Lỗi tìm ra khi thử và đã sửa
- Lệnh đến đúng lúc sổ vừa ghi xong có thể chờ mãi.
- Câu trả lời "đã có món này" có thể dựa trên dòng chưa ghi xuống đĩa.
- Gộp sổ có dòng cũ làm mất số đếm trò chơi trong ngày, vượt được trần.
- Khung hồ sơ không hiện do CSS ghi đè.

## NOT TESTED
- Máy tính thật trong phòng máy, Windows, macOS, Wi-Fi.
- Rút điện thật. Chỉ thử giết tiến trình và giả lập dòng ghi dở, ổ đĩa lỗi.
- Bài làm ở nhà gửi qua Firebase thật rồi nhận Coin khi máy thầy cô kéo về.
- Lớp học chạy nhiều tuần.
- FPS khi 48 em cùng nhận thưởng: máy thử không có card đồ hoạ. Mỗi máy chỉ vẽ hiệu ứng của chính mình.
- Bài giảng có Coin và trang kết quả Ôn luyện bấm tay từ đầu tới cuối: chỉ thử qua máy chủ.

## BLOCKED
- Codex rà soát giao dịch: máy Mac không nối trong lúc làm.
- Antigravity vẽ biểu tượng: hết hạn mức từ 2.16. Claude tự vẽ đồng xu, huy hiệu, 16 món đồ mới và 5 điệu biểu cảm.
