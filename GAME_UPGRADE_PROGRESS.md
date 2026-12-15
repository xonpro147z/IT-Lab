# GAME_UPGRADE_PROGRESS

## P0 – Hacker (Cyber Hack) – XONG (1.86.0)
File: `lan.js` (luật, phần thưởng, giải mã, khôi phục, bot), `src/ic3/world/arena-client.js` (màn chơi), `src/ic3/world/hack-fix.js` (mới – 5 thử thách khôi phục), `src/ic3/world/world.css`, `test/unit/hacker.test.js`.

Đã làm:
- Chọn 1/5 mật khẩu giả lập, 20 s, hết giờ tự chọn; mật khẩu chỉ nằm ở máy GV, máy bạn khác không nhận được.
- Gói dữ liệu: 100/250/500 ₿, ×2 có trần, khiên, bộ giải mã, lượt hack.
- Giải mã: mục tiêu (avatar chữ cái, tên, ₿), 3 mật khẩu/1 đúng, đúng lấy 20%, sai mất lượt + nhớ mật khẩu sai, cooldown 12 s, bảo vệ 30 s, tối đa 2 lần liền cùng 1 bạn.
- Khôi phục: 5 mini game, đề + đáp án sinh và chấm ở máy GV; bị khoá trả lời tới khi xong (sai 3 lần thì mở).
- Màn hướng dẫn (trong màn chọn mật khẩu), bảng tổng kết cá nhân, bot tự chọn mật khẩu/khôi phục.

Test thực tế:
- `node --test test/unit/*.test.js`: 15 file, 0 lỗi (hacker.test.js: 4 test mới).
- Playwright 1366×768: TeacherServer thật + 30 bot, học sinh đi hết: chọn mật khẩu → trả lời → gói → hack → đoán → cả 5 mini game (server xác nhận đã khôi phục) → tổng kết.
- Lỗi tìm được khi test và đã sửa: danh sách mục tiêu vẽ lại mỗi lần điểm bot đổi nên nút bị thay liên tục, không bấm được.

Còn thiếu / NOT TESTED:
- Chưa thử ở 1024×768 và 1920×1080; chưa thử trên LAN thật 48 máy.
- Avatar mục tiêu là ô tròn chữ cái, chưa phải hình nhân vật.
- Màn GV chưa có cột riêng cho số lần bị hack/khôi phục (đã có số lần hack thành công/thất bại).

## P1 – Đỉnh cao tinh thông (Mastery Peak) – XONG (1.87.0)
File: `lan.js` (5 chặng, trạm nghỉ, vật phẩm, gợi ý, số liệu lần đầu/làm lại, bot), `src/ic3/world/arena-client.js` (hướng dẫn, trạm nghỉ, mini game, gợi ý, tổng kết), `src/ic3/world/mt-games.js` (mới – 6 mini game), `src/ic3/world/mountain.js` (4 trạm + biển tên chặng), `src/ic3/arena-teacher.js` (mục tiêu 90%, bật gợi ý, cột theo dõi), `src/ic3/world/world.css`, `test/unit/mastery.test.js`.

Đã làm: bản đồ 5 chặng có checkpoint, bạn cùng phòng hiện trên núi (đã có từ trước), hoạt ảnh leo/ăn mừng đỉnh (đã có); mục tiêu GV 60–100%; câu sai vào hàng đợi làm lại sau 2 câu; vật phẩm không làm tăng độ cao; tiếp tế đồng đội; 6 mini game có Thử lại/Bỏ qua; số liệu đúng lần đầu và tinh thông tách riêng; GV theo dõi sai/làm lại/tinh thông.

Test thực tế:
- `node --test test/unit/*.test.js`: 15 file, 0 lỗi (mastery.test.js: 6 test).
- Playwright 1366×768 + 30 bot: hướng dẫn → trả lời → trạm nghỉ (ba lô) → gợi ý ẩn đúng 1 phương án sai → 6 mini game (vẽ vòng tròn +188, hành trang +200, các game khác bấm Bỏ qua) → bản đồ trạm 4 → lên đỉnh → tổng kết. Bot tặng Dây leo cho học sinh (thấy thông báo).
- Lỗi tìm được khi test và đã sửa: gợi ý bị tính vào câu đang hiện nên không ẩn được gì; một chú thích `//` nuốt mất code của Khiên.

Còn thiếu / NOT TESTED:
- Điểm mini game do máy học sinh tự báo (tối đa 200, không ảnh hưởng độ cao/kết quả học tập) – chưa chấm ở máy GV.
- Lật thẻ/trình tự/phản xạ/vượt chướng ngại chỉ chạy qua bằng nút Bỏ qua trong test tự động, chưa chơi tay hết.
- Chưa thử 1024×768, 1920×1080; chưa chụp màn GV mới.
### 1.87.1 – đồ hoạ Đỉnh cao tinh thông
Theo góp ý "đồ hoạ quá đơn giản": núi luôn làm nền (thêm `padLeft`, `refit` cho mountain.js), thẻ câu hỏi/hướng dẫn/trạm nghỉ/mini game kiểu phiêu lưu (world.css). Test: chụp lại 1366×768 với 30 bot, luồng chạy đủ như 1.87.0. NOT TESTED: FPS trên máy yếu khi núi luôn vẽ phía sau (trước đây núi cũng vẽ liên tục dù ẩn, nên không tăng tải).

## P2 – Chặn Zombie – XONG (1.88.0)
File: `src/ic3/world/zombie.js` (mới), `src/ic3/world/modes.js` (bỏ bản cũ, tải zombie.js khi mở), `src/ic3/world/world.css`.

Đã làm: bảng câu hỏi tách khỏi sân, không cắt chữ; sprite tự vẽ (4 loại zombie, học sinh, robot) cache 1 lần; 4 làn = 4 đáp án; đúng → bắn, đẩy lùi, năng lượng; sai/hết giờ → zombie lao lên, căn cứ mất máu; thời gian đọc theo độ dài câu; 5 đợt, boss đợt 3 và 5 cần 3 câu đúng; cửa hàng 5 nâng cấp; hướng dẫn, đếm ngược, thắng/thua, ôn tiếp hoặc kết thúc, kết quả học tập.

Test thực tế: trang thử riêng (.zdtest/t.html, không đưa vào gói) + Playwright ở 1024×768, 1366×768, 1920×1080: không chữ nào tràn, không có "…"; trả lời bằng phím, hết đợt 1 → mua robot + sức mạnh → đợt 2 → thua → ôn tập → kết quả (+XP). Unit test cũ: 15 file, 0 lỗi.

Còn thiếu / NOT TESTED:
- Đây là chế độ luyện MỘT MÌNH trên đảo (như bản cũ), chưa có bản nhiều người ở Đấu trường GV; câu hỏi lấy từ bộ đề trên máy học sinh nên không cần giấu đáp án với máy chủ.
- "Kết thúc hay ôn tiếp khi thua" do học sinh chọn – chưa có cấu hình của giáo viên (chế độ một mình không có GV).
- Chưa thử trong cửa sổ Electron thật và trên máy 2–4 GB; chưa chơi đến đợt 5 bằng tay.
## P3 – Multiplayer/tối ưu – CHƯA LÀM
