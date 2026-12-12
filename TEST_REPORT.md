# TEST REPORT (chỉ ghi test đã chạy thật)
| Ngày | Bộ test | Nơi chạy | Kết quả |
|------|---------|----------|---------|
| 2026-12-07 | Rules emulator (15) | GitHub Actions run 47868672610 | 15/15 PASS |
| 2026-12-11 | Unit `test/unit` (lan + grade, 6) | máy làm việc (Node 22) | 6/6 PASS |
| 2026-12-12 | Unit `test/unit` (lan + grade, 8) | máy làm việc (Node 22) | 8/8 PASS |
| – | Electron E2E, 48 HS LAN, build Windows | chưa chạy | – |

Chạy lại: `node --test test/unit/*.test.js`; rules: `cd test/rules && npm i && npm test` (cần Java 11+).
