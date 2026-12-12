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
| 2026-12-12 | Rules: thêm 3 test quản trị (khoá GV/HS, nhật ký) | chưa chạy tại máy (emulator bị chặn) – chờ GitHub Actions | – |
| – | Hacker/Café trong app thật, nhiều máy | chưa chạy | – |
| – | Đỉnh cao tinh thông trong app thật, 48 HS | chưa chạy | – |
| – | Electron E2E, 48 HS LAN, build Windows | chưa chạy | – |

Chạy lại: `node --test test/unit/*.test.js`; rules: `cd test/rules && npm i && npm test` (cần Java 11+).
