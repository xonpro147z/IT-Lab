# Thử tải (2.16.5)

## Bốn loại, đừng lẫn với nhau
| Loại | Đã làm? |
|---|---|
| 1. 48 nhân vật giả trong một trình duyệt | có từ 2.10, không nói lên điều gì về mạng |
| 2. 48 đến 60 **kết nối mạng độc lập mô phỏng** trên một máy | **có**, là các số dưới đây |
| 3. Nhiều cửa sổ ứng dụng thật | **có**, 4 ứng dụng học sinh Electron + 1 ứng dụng giáo viên, cùng một máy |
| 4. 48 máy tính vật lý | **NOT TESTED**, cần phòng máy của thầy cô |

Mỗi máy mô phỏng mở một WebSocket riêng bằng đúng `rt-client.js`, hỏi đảo 4 lần/giây như ứng dụng thật, và chơi theo luật thật. Máy chủ chạy ở tiến trình riêng. Máy đo: 2 nhân, 8 GB, Linux, mọi kết nối qua 127.0.0.1, không có card mạng hay Wi-Fi thật. **CPU máy thầy cô thật sẽ khác.**

## Kịch bản chính 48 máy
8 đua (2 phòng), 12 bóng đá, 8 phao (2 phòng), 6 cờ (3 bàn), 10 Ma Sói, 4 dạo đảo. Cờ và Ma Sói được mô phỏng bằng trạng thái bàn đi qua kênh đảo, không chơi hết ván.

## Theo số máy (30 giây mỗi cỡ)
RTT gồm cả khoảng 2,5 ms của đường mạng giả. KB/s chỉ tính kênh trực tiếp; kênh đảo cũ thêm khoảng 1,4 MB/s ở 48 máy.

| Máy | CPU một nhân | RAM | KB/s vào / ra | RTT P50 / 95 / 99 (ms) | Một bước P50 / 95 / 99 (ms) | Trễ vòng lặp (ms) | Ảnh lệch / giống | Còn nối |
|---|---|---|---|---|---|---|---|---|
| 1 | 1,1% | 53 MB | 0 / 0 | 3 / 3,4 / 7,1 | 0 / 0,01 / 0,03 | 0,16 / 0,24 / 0,68 | 0 / 0 | 1/1 |
| 2 | 2,2% | 58 MB | 2,8 / 6,6 | 2,7 / 3,1 / 3,9 | 0,02 / 0,18 / 0,22 | 0,16 / 0,53 / 0,94 | 0 / 400 | 2/2 |
| 4 | 3,7% | 75 MB | 6,6 / 24 | 2,7 / 3,1 / 4,6 | 0,08 / 0,25 / 0,31 | 0,22 / 0,68 / 0,92 | 0 / 1200 | 4/4 |
| 8 | 5,2% | 81 MB | 12,8 / 43 | 2,6 / 3,3 / 4,5 | 0,15 / 0,26 / 0,35 | 0,19 / 0,76 / 0,99 | 0 / 2400 | 8/8 |
| 15 | 7,1% | 84 MB | 18,2 / 106,5 | 2,6 / 3,3 / 4,3 | 0,23 / 0,35 / 0,5 | 0,15 / 0,79 / 1,04 | 0 / 4800 | 15/15 |
| 30 | 9,7% | 80 MB | 22,1 / 186 | 2,7 / 3,7 / 4,1 | 0,22 / 0,44 / 0,6 | 0,15 / 0,84 / 1,08 | 0 / 6800 | 30/30 |
| 48 | 11,4% | 94 MB | 34,7 / 235,4 | 2,7 / 3,8 / 4,6 | 0,27 / 0,47 / 0,63 | 0,11 / 0,82 / 1,02 | 0 / 9200 | 48/48 |
| 60 | 13,2% | 93 MB | 35 / 236,9 | 2,8 / 3,9 / 4,7 | 0,28 / 0,46 / 0,67 | 0,09 / 0,83 / 1,04 | 0 / 9200 | 60/60 |

Một bước phải xong trong 16,7 ms; ở 60 máy P99 là 0,67 ms. "Ảnh lệch" so từng ảnh chụp cùng mốc giờ giữa các máy cùng phòng (đua, phao, bóng).

## 48 máy khi mạng xấu (40 giây)
| Mạng | RTT P50 / 95 / 99 (ms) | Đoán lệch xe P50 / P95 | Nối lại P50 / lâu nhất, tính từ lúc ngắt | Còn nối |
|---|---|---|---|---|
| tốt | 2,8 / 3,9 / 4,5 | 0 / 0,5 m | | 48/48 |
| trễ 50 rung 10 ms | 60 / 67 / 69 | 0 / 0,6 m | | 48/48 |
| trễ 100 rung 30 ms | 131 / 150 / 155 | 0,1 / 0,6 m | | 48/48 |
| trễ 200 rung 60 ms | 264 / 302 / 312 | 0,1 / 0,7 m | | 48/48 |
| ngắt 5 giây | 2,8 / 4,2 / 4,9 | 0 / 0,5 m | 7,1 / 8,8 giây | 48/48 |
| ngắt 15 giây | 2,8 / 4 / 4,6 | 0 / 0,5 m | 16,7 / 18,2 giây | 48/48 |
| 8 máy hỏi đảo chậm 4 lần | 2,8 / 3,9 / 4,5 | 0 / 0,7 m | | 48/48 |

Không có kết quả trận nào khác nhau giữa các máy. Lần đo đầu cho thấy nối lại sau khi ngắt 5 giây mất tới 11,4 giây; đã giảm mức chờ tối đa từ 8 xuống 3 giây rồi đo lại, bảng trên là số sau khi sửa.

Máy đọc không kịp (ngừng đọc hẳn): kiểm thử riêng cho thấy chỉ máy đó bị bỏ ảnh, hàng chờ không quá khoảng 53 KB, máy khác nhận đủ 600/600 ảnh.

## Chạy lâu
48 máy, 8 phút, 62 trận chơi nối tiếp: CPU 9,1% một nhân, bước P99 0,43 ms, không máy nào rớt, không kết quả nào lệch, đóng hết thì còn 0 kết nối. Đáy bộ nhớ JavaScript từng phút lên xuống trong khoảng 8,6 đến 14,5 MB, không tăng đều, nên chưa thấy rò rỉ. RAM cả tiến trình 104 MB. Chưa đo cả buổi học dài.

## Chưa thử
- 48 máy vật lý, Wi-Fi phòng máy, switch cũ, Windows, máy 2 GB: **NOT TESTED**.
- FPS trên card đồ hoạ thật: **NOT TESTED** (máy đo không có GPU).
