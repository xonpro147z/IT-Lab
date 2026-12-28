# Hệ trò chơi giáo dục (2.19.0-beta.1)

## Kết luận ngắn
Rung chuông vàng chạy trọn vòng trên app thật: thầy cô tạo phòng, mời lớp, hỏi, tạm dừng, cứu trợ, kết thúc, xem câu sai nhiều, xuất Excel. Đua xe kiến thức và Sinh tồn kiến thức **chưa làm**, đúng yêu cầu hoàn thiện Rung chuông vàng trước. Trong app không có nút nào cho hai chế độ này.

## Các chế độ trong yêu cầu
| Yêu cầu | Tình trạng |
|---|---|
| Rung chuông vàng | Mới, xong từ đầu đến cuối |
| Kéo co kiến thức | Đã có từ trước (chế độ Kéo co đội), giữ nguyên |
| Đấu trường kiến thức | Đã có (chế độ Cổ điển) |
| Thử thách đồng đội | Đã có (chế độ Đấu đội) |
| Ôn tập cá nhân | Đã có (mục Ôn luyện, Đỉnh cao tinh thông) |
| Đua xe kiến thức, Sinh tồn kiến thức | Chưa làm. Có điểm nối sẵn trong `quiz/engine.js` |

Tạm dừng, mở lại sau khi máy tắt, chọn câu theo chủ đề và độ khó, báo cáo và Excel dùng chung cho mọi chế độ hỏi từng câu. Chế độ tự làm (Kéo co, Hacker, Quán cà phê, Leo núi) có tạm dừng; báo cáo của chúng chỉ có điểm, không có từng câu. Chế độ tự làm chưa mở lại được sau khi máy thầy cô tắt.

## Các tầng
| Tầng | Tệp | Việc |
|---|---|---|
| Luật | `quiz/bell.js` | Loại, cơ hội, cứu trợ, khán đài, xếp hạng |
| Bộ máy | `quiz/engine.js` | Danh sách chế độ, che đáp án, chấm lại, cất và mở trận |
| Báo cáo | `quiz/report.js`, `xlsxwrite.js` | Câu sai nhiều, bốn trang Excel |
| Phòng thi | `lan.js` (`arena*`) | Kết nối, đồng hồ, quyền, thưởng |
| Máy thầy cô | `src/ic3/arena-teacher.js`, `bell-teacher.js` | Tạo phòng, điều khiển, màn chiếu |
| Máy em | `src/ic3/world/arena-client.js`, `bell-client.js` | Nối phòng, khung câu hỏi, kết quả |
| Sân khấu 3D | `src/ic3/world/bell3d.js` | Dùng chung cho đảo và màn chiếu |

## Thêm một chế độ
1. Tạo `quiz/<tên>.js` theo các móc: `create, join, start, points, reveal, over, rank, pub, me, row, end, win, badge, ops`. Móc nào không cần thì bỏ.
2. Khai báo trong `MODES` của `quiz/engine.js` và `MODE_NAME` trong `lan.js`.
3. Thêm thẻ trong `MODES` của `arena-teacher.js`, phần vẽ riêng trong `arena-client.js`.
4. Thêm kiểm thử như `test/unit/bell.test.js`.

## Luật Rung chuông vàng
- Mỗi em có 1 đến 3 cơ hội. Hết cơ hội thì về khán đài, vẫn trả lời tiếp để ôn và chờ cứu trợ.
- Cả sàn cùng sai thì không em nào bị loại.
- Máy em rớt mạng đúng lúc hết giờ: bỏ qua tối đa 2 câu.
- Cứu trợ 0 đến 3 lượt, gọi nửa khán đài trả lời tốt hoặc cả khán đài. Thầy cô cho riêng một em vào lại được.
- Còn trên sàn khi hết câu hỏi thì rung chuông.

## Chống lộ đáp án
Trước khi hết giờ, máy thầy cô không gửi: đáp án, lời giải, vùng đúng, điểm mới, thứ hạng mới, em nào đúng. Câu sắp xếp và ghép nối được xáo và không bao giờ trùng thứ tự gốc. Đề đang thi ngừng phát cho mục Ôn luyện.

**Giới hạn còn lại:** đề đã phát hành từ trước thì máy em có thể đã có đáp án. Màn tạo phòng cảnh báo việc này. Hai bộ câu có sẵn (IC3 Level 1, 2) nằm trong app nên cũng vậy. Thi lấy điểm thì dùng đề chưa phát hành.

## Thưởng
XP, nhiệm vụ Đấu trường, Coin, bằng khen dùng lại hệ cũ. Mỗi trận trả một lần, kể cả khi tải lại trang hoặc mở lại máy thầy cô. Huy hiệu Chuông vàng cần ít nhất 5 em thật, 10 câu và trả lời đúng câu cuối. Mức Coin giữ nguyên.

## Lỗi cũ tìm thấy và đã sửa
1. Kết quả còn chờ gửi của em trước bị tính cho em đăng nhập sau trên cùng máy.
2. Hồ sơ dài bị cắt giữa chừng khi đồng bộ, có thể hỏng dữ liệu.
3. Máy em nhận được thứ tự đúng, vùng đúng và điểm trước khi hết giờ.
4. Trả lời thay bạn được nếu biết mã chỗ ngồi.
5. Tải lại trang ở màn kết quả thì được cộng XP lần nữa.
6. Máy thầy cô tắt ngay sau khi nhận đáp án thì đáp án đó mất. Máy em nay tự gửi lại.
