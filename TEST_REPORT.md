# TEST REPORT (chỉ ghi test đã chạy thật)
| Ngày | Bộ test | Nơi chạy | Kết quả |
|------|---------|----------|---------|
| 2026-12-07 | Rules emulator (15) | GitHub Actions run 47868672610 | 15/15 PASS |
| 2026-12-11 | Unit `test/unit` (lan + grade, 6) | máy làm việc (Node 22) | 6/6 PASS |
| 2026-12-12 | Unit `test/unit` (lan + grade, 8) | máy làm việc (Node 22) | 8/8 PASS |
| 2026-12-12 | Build .deb x64 bản HS, cài bằng dpkg, mở app bằng user thường dưới Xvfb | máy làm việc (Linux container) | PASS: Exec đúng, chrome-sandbox root 4755, app mở có sandbox, WM_CLASS "IT Island" khớp .desktop |
| – | .deb bản GV, arm64, máy Mint/Ubuntu thật | chưa chạy | – |
| 2026-12-12 | Unit mastery (3) + toàn bộ test/unit (11) | máy làm việc | 11/11 PASS |
| 2026-12-12 | Ảnh chụp cảnh núi (Chrome headless, giữa đường + lên đỉnh) | máy làm việc | vẽ đúng, không lỗi console |
| 2026-12-12 | test/unit (12) + ảnh chụp 3 ngọn núi (Chrome headless) | máy làm việc | 12/12 PASS, 3 cảnh vẽ đúng, không lỗi |
| 2026-12-12 | test/unit (18, thêm hacker 3 + cafe 3) + ảnh chụp cảnh quán (Chrome headless) | máy làm việc | 18/18 PASS, cảnh quán vẽ đúng |
| 2026-12-12 | Unit test/unit (22: lan, grade, mastery, hacker, cafe, **lanauth 4** – gồm 48 HS cùng vào phòng LAN) | máy làm việc | 22/22 PASS |
| 2026-12-12 | Rules emulator: 24 test (gồm 9 test mới: ADMIN chính, giả phiên GV, chéo lớp GV A/B, khác trường, đề riêng tư, khoá thu hồi phiên) | máy thầy (VM Linux + Firebase Emulator 4.11.2 đã cài) | **24/24 PASS** (lần đầu 21/24: sửa 2 test viết sai + 1 lỗ hổng thật: GV đọc được HS trường khác cùng tên lớp) |
| 2026-12-12 | Unit 24 (thêm classkey 2: nhiều trường) | máy làm việc | 24/24 PASS; luật Firebase không đổi so với bản đã chạy 24/24 |
| 2026-12-12 | Rules emulator 25 (thêm danh bạ trường) | máy thầy (VM + Emulator 4.11.2) | 25/25 PASS |
| 2026-12-12 | Rules emulator 25 (danh bạ trường + địa chỉ) | máy thầy (VM + Emulator) | 25/25 PASS |
| – | Không vào Đảo khi offline kể cả phiên lưu sẵn | NOT TESTED (cần Electron) | – |
| – | Hacker/Café trong app thật, nhiều máy | chưa chạy | – |
| – | Đỉnh cao tinh thông trong app thật, 48 HS | chưa chạy | – |
| – | Electron E2E, 48 HS LAN, build Windows | chưa chạy | – |

Chạy lại: `node --test test/unit/*.test.js`; rules: `cd test/rules && npm i && npm test` (cần Java 11+).
