# Hệ thống âm thanh 2.15.0

## Tệp

| Tệp | Việc |
|---|---|
| `audio.js` | Bộ máy: nhóm tiếng, nhạc, môi trường, hiệu ứng, bước chân, xe, tắt mở |
| `audio-mix.js` | Luật trộn thuần số: đọc thiết lập, mẫu âm lượng, lệnh lớp, chọn bài, ưu tiên, vòng tua |
| `audio-music.js` | Bản nhạc và câu nhạc ngắn |
| `audio-bank.js`, `audio-list.js`, `audio/` | Kho 166 mẫu, tải khi cần |
| `audio-offline.js` | Kết xuất và đo không cần loa |
| `audio-studio.html` | Phòng thử cho người phát triển, mở từ Visual Studio |

## Đường tiếng

Chín nhóm (nhạc, thiên nhiên, thời tiết, nhân vật, xe, nút bấm, trò chơi, thông báo, thầy cô) → tổng → nén 8:1 → giới hạn cứng 0,97 → loa. Vào nhà thì thiên nhiên, thời tiết, xe đi qua bộ lọc trầm và có vang phòng.

Tắt tiếng: tổng về 0 trong 20 mili giây rồi treo cả AudioContext. Chuyển cửa sổ khác cũng vậy.

## Nhạc

- 7 bài mới: Đảo Rùa Đồng (chủ đề), Quảng trường, Sân trường, Góc học bài, Đường đua, Đấu trường kiến thức, Chuẩn bị. 14 bài cũ được chơi lại bằng nhạc cụ có mẫu thật.
- Bốn lớp: giai điệu, hoà âm, trống, trầm. Mỗi bốn ô nhịp đổi cách phối; đứng yên thì trống lùi lại.
- Đổi khu: chờ 4 giây cho chắc, bài cũ chạy ít nhất 18 giây, chuyển chồng mờ khoảng 2 giây. Vào trò chơi thì đổi ngay.
- Bài cân về cùng một độ to (khoảng −22 dB, bài đêm và góc học nhỏ hơn).

## Bước chân, xe

- 9 loại mặt đất. Tiếng chân kêu đúng lúc hoạt ảnh đặt chân. Bạn khác: chỉ người trong 13 mét, tối đa bốn người gần nhất.
- Xe: vòng tua có bốn số, nhả ga thì dịu, tăng ga thì sáng tiếng. Xe điện, xe đạp, ván trượt, đĩa bay có tiếng riêng. Tối đa ba tiếng máy cùng lúc.

## Âm thanh lớp học

Dùng lại đường của "Bầu trời trên đảo": tài khoản giáo viên đã đăng nhập → máy giáo viên → `/api/cfg` trong LAN → máy học sinh hỏi 5 giây một lần. Không thêm quyền, không thêm cổng, không dùng Firebase.

| Chế độ | Tác dụng |
|---|---|
| Chơi tự do | Học sinh tự chỉnh |
| Giờ học | Nhạc còn 35%, xe 30%, thông báo 80% |
| Cả lớp im lặng | Chỉ còn tín hiệu thầy cô |
| Sự kiện | Nhạc lễ hội |
| Đeo tai nghe | Chặn mức to nhất, mặc định 60% |

Lệnh lớp chỉ nhân nhỏ lại. Em đã tắt tiếng thì vẫn tắt. Rời lớp là trả đúng mức em đã chọn, vì mức đó không bị ghi đè. Không đụng âm lượng máy, không dùng micro.

## Theo sức máy

| | 2 GB | Yếu | Khá trở lên |
|---|---|---|---|
| Số hiệu ứng cùng lúc | 10 | 18 | 30 |
| Vang | Không | Không | Có |
| Môi trường | Tổng hợp nhẹ | 4 lớp mẫu, còn lại tổng hợp | 9 lớp mẫu |
| Tiếng của bạn khác | Không | Có | Có |
| Trần bộ nhớ mẫu | 9 MB | 16 MB | 40 MB |

Số đo khi kết xuất ngoại tuyến trên máy kiểm thử (2 nhân, không loa): 2,5% một nhân ở hai mức thấp, 6,1% ở mức cao. Chưa đo trên máy trường.
