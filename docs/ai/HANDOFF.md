# Bàn giao cho AI tiếp theo
**2.30.0:** thêm tiếng thì viết trong `audio-ban.js`, chạy `test/unit/ban230.test.js` và `tools/audio/check.py`.

**2.29.0:** đọc đầu `docs/HANDOFF.md`. Gemini vẽ hình 22 thẻ vòng quay, Codex gợi ý vài ký hiệu lá bài (bom, sét, băng). Đổi luật `tb-tycoon.js` hoặc `tb-cards.js` thì chạy `node --test test/unit/tables.test.js`: nó chơi thử 440 ván và đối chiếu phần máy khách dựng lại.

**2.28.0:** đọc đầu `docs/HANDOFF.md`. Gemini vẽ 7 hình bìa trò chơi và soát `xem.js` (sáu góp ý, nhận năm). Codex soát `yt-embed.js` (hai góp ý: một sai, một ghi vào `KNOWN_ISSUES`).

**2.27.0:** thêm nơi mới thì viết `pl-<tên>.js` theo mẫu `pl-rap.js`, khai trong `DEF` và `PLACE` của `place.js`. Thêm trò trên bàn: luật `tb-*.js` (make, move, turn, bot, pub, priv), bàn 3D trong `tb3d.js`, nút trong `HUD` của `tb-view.js`, rồi chạy `test/unit/ban227.test.js`. Gemini viết nháp bố cục và nhạc chùa, giai điệu Tết, lời biển đọc, lời chúc, lời thoại sáu phim; Claude dựng cảnh, viết mã, chỉnh lời và kiểm thử.

**2.26.0:** đọc đầu `docs/KNOWN_ISSUES.md`. Sửa Đỉnh cao, Hacker, Năng lượng thì sửa luật ở `quiz/` trước, chạy `node tools/quiz/load-self.js --only mastery,hacker,energy`. Thêm đường đua: thêm mục vào `src/ic3/race-tracks.js`, ảnh vào `art/race/`, bài thử `play5ui` tự kiểm đường có đè lên nhau không.

**2.25.0:** đọc `docs/PROJECT_LEARNING_REPORT.md` và `PRODUCT_AUDIT.md`. Sửa nội dung một dự án thì chạy lại công cụ kiểm của môn đó trong `tools/duan/`. Đừng gỡ dòng `onbeforeunload` trong `scratch.html`: thiếu nó cửa sổ Electron không đóng được khi vừa sửa bài.

**2.24.0:** đọc `docs/WEB_ARCHITECTURE.md` trước. Trang học sinh dùng chung cho desktop và web: sửa trong `src/` phải thử cả hai. Không gọi thẳng `crypto.subtle`, `navigator.mediaDevices` hay hàm nào cần HTTPS.

**2.22.0:** đọc `docs/KNOWN_ISSUES.md` mục "chưa làm". Việc cho Codex khi máy thầy cô có bản này: đọc lại `class-live.js`, `safefile.js`, `preload.js`. Đụng tới lớp học thì chạy `node tools/class/load-live.js`.

1. Đọc `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `FILE_OWNERSHIP.md`.
2. Xem `TASK_BOARD.md`. Việc mở: X-03 (Codex đọc lại mã), P-01 (ChatGPT), G-01 (Gemini), A-01 (Antigravity, từ 01/01/2027).
3. Làm trên nhánh git riêng, chỉ sửa tệp ghi trong việc của mình.
4. Trước khi trả bài: `node --test test/unit/*.test.js`. Đụng tới `quiz/` hay `lan.js` thì chạy thêm `npm run quiz:load:self`.
5. Ghi kết quả thật vào tệp việc của mình. Điều chưa chạy thì ghi NOT TESTED.

Hướng dẫn cho thầy cô nằm ở `docs/HANDOFF.md`.
