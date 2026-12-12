# PROGRESS – P0 phân quyền

## Đã xong
- GĐ1a: phiên HS do luật xác minh (spw/sses/sacc/prog) – 10 test PASS (Actions).
- P0-a: đóng nhánh cũ `acc`/`prof` (mã băm công khai) trong `cloud.js`; `accounts.js` bỏ ghi acc/prof và fallback login cũ, tiến độ chỉ qua `prog`.
- P0-a: đề `sets/{id}` có chủ `setsBy/{id}`: chỉ GV chủ hoặc admin sửa/xoá (`teachers.js`).

- P0-b (1.51.0): giao đề theo lớp `asg/{sid}/{classId}/{setId}`; `sets` không còn liệt kê công khai: HS chỉ đọc đề giao đúng lớp+trường (`sacc.k`), GV đọc tất cả (kho chung); chỉ GV chủ giao/thu hồi. Cache đề tách theo lớp (`cloud-sets-{classId}.json`).
- P2: SHARD_MAX=12 chỉ áp cho đường Internet (Firebase); LAN không dùng → 48 HS LAN giữ nguyên. Không đổi.

- 1.51.0: 15/15 test rules PASS trên Actions (run 47868672610).
- 1.51.1: máy chủ LAN `addResult` kẹp total/correct/xp/duration (total ≤ số câu thật của đề), chống gửi kết quả liên tục (cùng HS+bài trong 5 giây). Test đơn vị `test/unit/lan.test.js` (3/3 PASS tại máy), thêm vào workflow rules.
- 1.52.0: `grade.js` chấm lại bài ở máy GV (LAN); thêm AUDIT/ROADMAP/CHANGELOG/TEST_REPORT/KNOWN_ISSUES.
- 1.53.0 (A6): `grade.js` hideAnswers/isOfficial; LAN `/api/sets` bỏ đáp án đề chính thức, `/api/result` trả điểm do máy GV chấm; `ic3.js` nộp trước rồi hiện điểm máy GV báo, ẩn xem lại đáp án; `teachers.js` không đưa đề chính thức lên Firebase; `editor.js` ghi chú.
- 1.53.1 Linux: build/linux/after-install.sh, after-remove.sh, package.json (linux desktop, --x64 --arm64), build/teacher.config.js, updater.js.
- 1.54.0 Mountain: src/ic3/world/mountain.js (mới), arena-client.js, world.css, arena-teacher.js, lan.js, test/unit/mastery.test.js.

## File đã sửa
cloud.js, accounts.js, teachers.js, ic3main.js, lan.js, package.json, test/rules/rules.test.mjs, test/unit/lan.test.js, grade.js, test/unit/grade.test.js, .github/workflows/rules.yml

## Test
- 15 test: thêm 3 test chéo 2 GV cho sets, 2 test giao đề 2 lớp/2 trường; test A1 đổi thành "acc/prof đã đóng".
- Tại máy chỉ kiểm cú pháp + build rules. Kết quả emulator: chờ Actions "rules".

## Việc còn lại
- Đáp án vẫn nằm trên máy HS (chấm điểm ở máy HS) – muốn giấu đáp án đề kiểm tra phải chấm ở máy GV (LAN) / Worker (Internet).
- classId hiện = mã lớp chuẩn hoá (chưa có bảng classes riêng); GV chưa bị giới hạn chỉ giao cho lớp mình phụ trách.
- Chưa có UI chọn lớp khi giao (giao cho mọi lớp trong `tch.cls`).
- results online gửi đúng GV phụ trách; kiểm quyền LAN /api/result, /api/sets.
- tch còn đọc công khai (Google login cần liệt kê) – cân nhắc tch_g/{emailKey}.
- Tách cache theo UID. P1 ngân hàng, P2 SHARD_MAX.

## Bước tiếp
Yêu cầu 12/12 tối (phân quyền 3 vai trò): Admin Dashboard DONE 1.57.0 (chờ Actions rules) → Online/LAN/Offline + cổng Đảo + nối lại 30s DONE 1.58.0 → kéo co lớp đông, dashboard GV (QR, khoá phòng, tạm dừng, xuất .xlsx).
Yêu cầu 12/12: Mountain DONE (1.55.0, 3 núi), Hacker DONE + Café DONE (1.56.0) → Host Dashboard (lobby QR/khoá phòng/tạm dừng/biểu đồ/xuất .xlsx) TODO.
A7 kết quả online về GV phụ trách, A8 phần thưởng XP/coin, A10 LAN /api/sets theo lớp. (Xem ROADMAP.md)
Actions rules xanh → kết quả online theo GV phụ trách + kiểm quyền LAN.
