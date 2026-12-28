# Kiểm kê âm thanh (trước 2.15.0)

Đọc mã 2.14.0-beta.1. Claude đọc toàn bộ `audio.js` và mọi chỗ gọi; Codex rà riêng vòng đời AudioContext trên cùng bản đó. Hai bên tìm ra cùng các lỗi chính.

## Các AudioContext

| Nơi tạo | Dùng khi | Sống cùng lúc với đảo |
|---|---|---|
| `world/audio.js` | Đảo, mọi trò trên đảo | Có |
| `ic3.js` | Khung Ôn luyện (iframe) | Có, giữ lại cả khi đóng khung |
| `arena-fx.js` | Màn chiếu Đấu trường ở ứng dụng giáo viên | Không |
| `typing/sound.js`, `office/ppt-pro.js` | Phòng luyện gõ, PowerPoint | Không |

Trên đảo tối đa 2 context. Trò chơi mới của 2.14 không tạo thêm context.

## Hiện trạng

- 100% tổng hợp bằng WebAudio, không có tệp âm thanh nào. Chạy ngoại tuyến được.
- Ba nhóm âm lượng: nhạc, hiệu ứng, thiên nhiên. Lưu ở `thl.ic3.audio`, cờ cũ `thl.ic3.mute`.
- 14 bài nhạc, khoảng 30 tiếng con vật, 45 hiệu ứng. Có vang, có khoảng cách và trái phải theo camera.

## Lỗi và chỗ yếu

| # | Vấn đề | Mức | Ở 2.15.0 |
|---|---|---|---|
| 1 | Tắt tiếng trên đảo vẫn nghe tiếng trong khung Ôn luyện; đóng khung giữa bài vẫn đếm ngược | Cao | Đã sửa |
| 2 | Thu nhỏ hoặc chuyển cửa sổ, nhạc và mọi vòng lặp vẫn chạy | Cao | Đã sửa |
| 3 | Đang tắt tiếng vẫn chạy 7 vòng nhiễu, 3 bộ dao động, bộ lập lịch 40 ms | Vừa | Đã sửa, treo cả context |
| 4 | Kéo thanh âm lượng làm bài nhạc bắt đầu lại, bài cũ còn nối 3 giây | Vừa | Đã sửa |
| 5 | Hiệu ứng về 0 vẫn nghe tiếng vang của vài con vật | Vừa | Đã sửa |
| 6 | Máy khựng vài giây thì mọi nốt lỡ dồn vào một lúc, dễ vỡ tiếng; chỉ có bộ nén 4:1 | Vừa | Đã sửa, thêm giới hạn cứng |
| 7 | Bước chân theo đồng hồ 0,34 giây chia tốc độ, tới 8,5 bước một giây, không khớp chân | Vừa | Đã sửa, theo pha hoạt ảnh |
| 8 | Đi sát ranh giới hai khu, nhạc đổi qua lại liên tục | Vừa | Đã sửa, có trễ |
| 9 | Nhiều thao tác chỉ là tiếng "bíp" sóng vuông (xu, mở khoá, ghi bàn, đếm ngược) | Vừa | Đã thay |
| 10 | Vào nhà nghe y như ngoài trời; xe của bạn không có tiếng | Thấp | Đã làm |
| 11 | Không có giới hạn số tiếng cùng lúc, không có mức ưu tiên | Vừa | Đã làm |
| 12 | Không có chế độ âm thanh cho giáo viên | Thiếu | Đã làm |

Phần giữ lại: bộ tổng hợp nhạc cụ, tiếng con vật, 14 bài nhạc, cách tính vị trí, khoá lưu trữ cũ.
