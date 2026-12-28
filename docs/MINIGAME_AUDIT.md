# Kiểm kê trò chơi trên đảo (trước khi làm 2.14.0)

Đối chiếu trực tiếp mã nguồn 2.13.0-beta.1 và chụp lại từng trò ở mức Rất đẹp, 1366×768. Cột "Đã xử lý ở 2.14.0" ghi việc đã làm sau khi kiểm kê.

## Trò 3D có màn chơi riêng

| | Đường đua linh kiện | Phòng RGB | Phao Lăn |
|---|---|---|---|
| Vào ở đâu | Cổng Đường đua trên đảo, hoặc bàn Nhà trò chơi | Cổng Pha màu, hoặc Nhà trò chơi | Cổng Phao Lăn, hoặc Nhà trò chơi |
| Cách chơi | Đua 3 vòng, nhặt hộp đồ | Kéo ba đèn để giống màu mẫu | Đẩy các bạn khỏi sàn phao, 3 hiệp |
| Số người | 1 em và 3 máy | 1 em | 1 em và 3 máy |
| Đồng bộ nhiều máy | Không | Không | Không |
| Dựng hình | Three.js, dùng chung một bộ vẽ `mini` | như bên trái | như bên trái |
| Mô hình | Khối hộp, trụ ghép trong mã | Khối cầu, hộp | Khối trụ, hộp |
| Hoạt ảnh | Xe trượt, không lăn bánh | Không có | Nhân vật có sẵn |
| Giao diện | Chữ và nút đơn giản | Ba thanh trượt | Bảng điểm chữ |
| Thưởng | 15 XP khi thắng, 8 XP khi thua (nguồn `table`, có trần ngày của THLXP) | như bên trái | như bên trái |
| Lưu | Kỷ lục thời gian trong máy | Không | Không |
| Lỗi thấy được | Tường ảo không có hình, xe kẹt ở mép | Phối màu bị ánh xạ tông nên lệch mã HEX | Bốn hạng tính sai khi đồng điểm |
| Thiếu | Hướng dẫn hình, bản đồ nhỏ, đếm ngược, cứu xe kẹt | Giải thích thừa thiếu màu nào | Xem tiếp sau khi rơi, hạng từng hiệp |
| Máy yếu | Chạy được | Chạy được | Chạy được |
| Đã xử lý ở 2.14.0 | Làm lại toàn bộ | Làm lại toàn bộ | Làm lại toàn bộ |

## Trò trên bàn (Nhà trò chơi)

| | Bài Màu | Cờ vua | Tỉ phú Đảo | Ma Sói |
|---|---|---|---|---|
| Số người | 2–6 | 2 | 2–6 | 5–12 |
| Bạn ảo | Có | Có | Có | Có |
| Nhiều máy | Có, máy tạo bàn giữ luật, gửi qua đồng bộ của đảo | Có | Có | Có |
| Dựng hình | HTML và CSS, không dùng 3D | như bên trái | như bên trái | như bên trái |
| Thưởng | 15 hoặc 8 XP | như bên trái | như bên trái | như bên trái |
| Lỗi thấy được | Vẽ lại cả bàn mỗi giây | Nền bàn trong suốt, không chọn được quân khi phong cấp, thiếu hoà do lặp ba lần, đầu hàng sớm vẫn nhận XP | Nền bàn trong suốt | Số phiên bản làm lộ việc có người vừa hành động |
| Đã xử lý ở 2.14.0 | Hình và hoạt ảnh mới, đồng hồ cập nhật riêng | Sửa cả bốn lỗi, quân cờ mới | Ô địa danh, quân đi từng ô, xem chi tiết ô | Vá chỗ lộ, cảnh ngày đêm |

## Hoạt động ngay trên đảo

| | Câu cá | Bóng đá | Ném rổ | Đu quay, xích đu, bập bênh, cầu trượt | Đàn piano |
|---|---|---|---|---|---|
| Vào ở đâu | Cầu cảng, ao | Sân làng, sân lớn | Hai sân ngoài trời, nhà thi đấu | Sân chơi, cạnh bãi biển | Sân khấu |
| Số người | Từng em | Ai đứng trên sân cũng chạm được bóng | Từng em | 16 chỗ ở đu quay, còn lại từng ghế | Từng em |
| Nhiều máy | Bạn khác thấy dáng câu | Mỗi máy tự tính bóng, không gửi | Bạn khác thấy dáng ném | Chỗ ngồi được gửi | Nốt nhạc được gửi |
| Thưởng | Cá vào túi và Sổ cá, nhiệm vụ ngày | Nhiệm vụ ngày | Nhiệm vụ ngày | Nhiệm vụ ngày | Không |
| Lỗi thấy được | Đứng dậy rồi câu lại trong 0,6 giây thì cú kéo cũ áp vào lượt mới | Bóng lăn khác nhau tuỳ số khung hình, xuyên cột | Thanh lực che lời nhắc | Hình cũ | Đàn chỉ là một khối hộp đen |
| Thiếu | Hoạt ảnh ném, kéo, sóng, bảng trạng thái | Tỉ số, đồng hồ, lưới, kết quả | Giao diện | | |
| Đã xử lý ở 2.14.0 | Viết lại (`fishing.js`) | Viết lại (`ballgame.js`) | Cột, lưới, thanh lực mới | Mô hình mới | Mô hình mới |

## Trò học tập trong Đấu trường

| Trò | Số người | Nhiều máy | Thưởng | Ghi chú |
|---|---|---|---|---|
| Cờ thám hiểm, Đấu nhanh, Kéo co, Hacker | 2–8 | Có, máy tạo phòng giữ luật | 40 XP khi thắng, 15 XP khi thua | Đáp án không gửi cho người chơi trước khi hết câu |
| Đua ngôi sao | 2 | Có | như trên | |
| Đấu trường của thầy cô | Cả lớp | Có, qua máy giáo viên | Theo điểm, tối thiểu 15 XP | |
| Chặn Zombie | 1 | Không | 8 XP mỗi câu đúng, tối thiểu 5 | |
| Đoàn tàu tri thức | 1 | Không | Theo số câu | Trước đây bấm nhanh ở màn cuối có thể cộng nhiều lần. Đã chặn |
| Phòng tranh 3D | 1 | Không | Theo số câu | Trước đây thoát xong vẫn cộng được, tạo bộ vẽ mới mỗi lần mở. Đã sửa |
| Trò cổ điển ở phòng máy | 1 | Không | Không | Trước đây chơi lại thì vòng lặp cũ vẫn chạy. Đã sửa |

Ảnh hiện trạng nằm ở nửa trái của các ảnh trong `docs/mini-2.14.0/`.
