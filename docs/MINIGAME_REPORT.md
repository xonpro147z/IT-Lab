# Trò chơi và công trình trên đảo – 2.14.0-beta.1

Ảnh trước và sau, cùng các đoạn phim chơi thử, nằm trong `docs/mini-2.14.0/`. Mọi ảnh chụp từ game đang chạy, không dùng ảnh ý tưởng.

## Đã làm

| Trò | Hình | Cách chơi và giao diện |
|---|---|---|
| Đường đua linh kiện | Bo mạch khổng lồ, cầu vượt, cổng, khán đài, đèn, rào mềm, linh kiện làm bằng Blender | Lướt cua, trớn xe, tự cứu khi kẹt, phím R; tốc độ, hạng, vòng, bản đồ nhỏ, đếm 3-2-1, kết quả, kỷ lục; xe máy tránh nhau và không chạy quá tốc độ tối đa |
| Phòng RGB | Bàn thí nghiệm, ba đèn, màn chiếu cộng màu | Núm xoay, thanh kéo, nút cộng trừ, bàn phím; màu mẫu và màu pha cạnh nhau, mã HEX, lời giải thích thiếu hoặc thừa màu nào |
| Phao Lăn | Sàn phao, đảo nhỏ, cọc tiêu, sóng, bọt, mây | Mỗi bạn một màu kèm ký hiệu; vạch báo sàn sắp thu; rơi xuống nước thì nổi và xem tiếp; điểm từng hiệp, đồng điểm thì đồng hạng |
| Bài Màu, Cờ vua, Tỉ phú Đảo, Ma Sói | Lá bài, quân cờ, ô địa danh, làng ngày và đêm vẽ riêng | Quân và bài chuyển động, đồng hồ, lượt đi, kết quả; Cờ vua có phong cấp và hoà do lặp thế; Tỉ phú xem được chi tiết ô |
| Câu cá | Cần cong, dây võng, phao, sóng, bóng cá, cá nhảy | Năm bước Ném, Chờ, Cắn, Kéo, Xem cá; thanh thời gian lúc cá cắn; số cá lượt này và Sổ cá |
| Bóng đá | Mặt sân đủ vạch, khung và lưới phồng khi trúng bóng, bóng 32 miếng, bảng tỉ số ngoài trời | Trận 3 phút bắt đầu khi em chạm bóng, có kết quả; bóng bật cột và xà; động tác sút; pháo giấy |
| Ném rổ | Cột, bảng, lưới mới | Thanh lực, số quả vào, chuỗi, kỷ lục |
| Kéo co 3D | Giữ hình cũ | Dùng chung bộ vẽ, trả bộ nhớ khi thoát |

Khung chung cho ba trò 3D: màn giới thiệu có hình phím, đếm ngược, tạm dừng, kết quả, thưởng, chơi lại, thoát (`minigames.js`, `minikit.js`, `mini.css`). Rời trò thì trả lại camera, giao diện, phím và vị trí nhân vật.

## Công trình (cần bật Nhà cửa mới)
19 mô hình trong `models/architecture/park.glb`, dựng bằng `tools/blender-architecture/park.py`, mỗi mô hình ba mức chi tiết: rồng, vòm cầu, đu quay (bệ, phần quay, ghế), cầu trượt, xích đu, bập bênh, hố cát, khán đài, đèn sân, bảng tỉ số, khung thành, cột bóng rổ, đàn piano, ô che nắng, làng trên cây.

- Điểm bấm E, chỗ ngồi và đường đi giữ nguyên. Chỉ thêm vật cản nhỏ ở bốn chân của hai bảng tỉ số.
- Lửa và nước của Cầu Rồng tính trên card đồ hoạ, một lượt vẽ, không thêm nguồn sáng. Lịch diễn buổi tối giữ nguyên.

## Không đổi
Tỉ lệ cá, thời gian chờ, cửa sổ bấm E, XP của mọi trò (15 khi thắng, 8 khi thua), trần XP, luật bài, bàn cờ, Firebase, mạng LAN, đăng nhập.

## Phần còn lại của 2.13 đã xử lý
- Emoji trong hộp thoại, bảng chọn chủ đề, ba trò luyện một mình, Nông trại, Chuồng thú, Nhà: đổi sang biểu tượng của đảo. Còn vài emoji chưa có hình (tua vít ở Góc lắp ráp, một số thú cưng) và nhãn dán trong Điện thoại giữ nguyên vì là nội dung tin nhắn.
- Tên bạn: tối đa 12 tên gần nhất, tên bạn xa không đè lên mặt bạn gần, luôn giữ tên bạn đang nói chuyện hoặc nắm tay em.
- Tải lại đảo trong 6 giây sau khi đổi mức đồ hoạ không bị coi là lỗi. Bộ vẽ sập, trang báo lỗi, hoặc hai lần liền không vào nổi thì vẫn tự trả mức cũ.

## Chưa làm
- Khu Ôn luyện chưa đổi bố cục. Khi con trỏ đang ở trong khung Ôn luyện, Esc vẫn không thoát, để em khỏi lỡ tay bỏ bài.
- Sân chơi, bóng đá, bóng rổ chỉ có hình mới khi bật Nhà cửa mới; mức Mượt và Máy cấu hình thấp vẫn thấy hình cũ. Riêng quả bóng, mặt sân, lưới rổ và bảng điểm thì mức nào cũng có.
- Tỉ số bóng đá tính riêng trên từng máy vì bóng chưa được gửi qua mạng. Xem `MULTIPLAYER_ROADMAP.md`.
- Đua xe và Phao Lăn chưa có nút cảm ứng, chỉ chơi bằng bàn phím. Phòng RGB và trò bàn bấm chạm được nhưng chưa thử trên màn hình cảm ứng thật.

## Ai làm gì
- **Claude**: đọc mã, thiết kế, viết mã, dựng mô hình, kiểm thử, tài liệu.
- **Codex**: rà phần trò 3D, trò bàn và trò luyện một mình; tìm ra 11 lỗi, đã sửa hết. Codex chưa rà phần câu cá, bóng đá, xe và công trình viết sau đó.
- **Antigravity**: hết hạn mức nên không tham gia bản này.
