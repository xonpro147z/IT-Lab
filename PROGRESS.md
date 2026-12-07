# PROGRESS – P0 phân quyền

## Đã xong
- GĐ1a: phiên HS do luật xác minh (spw/sses/sacc/prog) – 10 test PASS (Actions).
- P0-a: đóng nhánh cũ `acc`/`prof` (mã băm công khai) trong `cloud.js`; `accounts.js` bỏ ghi acc/prof và fallback login cũ, tiến độ chỉ qua `prog`.
- P0-a: đề `sets/{id}` có chủ `setsBy/{id}`: chỉ GV chủ hoặc admin sửa/xoá (`teachers.js`).

- P0-b (1.51.0): giao đề theo lớp `asg/{sid}/{classId}/{setId}`; `sets` không còn liệt kê công khai: HS chỉ đọc đề giao đúng lớp+trường (`sacc.k`), GV đọc tất cả (kho chung); chỉ GV chủ giao/thu hồi. Cache đề tách theo lớp (`cloud-sets-{classId}.json`).
- P2: SHARD_MAX=12 chỉ áp cho đường Internet (Firebase); LAN không dùng → 48 HS LAN giữ nguyên. Không đổi.

## File đã sửa
cloud.js, accounts.js, teachers.js, ic3main.js, package.json, test/rules/rules.test.mjs

## Test
- 15 test: thêm 3 test chéo 2 GV cho sets, 2 test giao đề 2 lớp/2 trường; test A1 đổi thành "acc/prof đã đóng".
- Tại máy chỉ kiểm cú pháp + build rules. Kết quả emulator: chờ Actions "rules".

## Việc còn lại
- classId hiện = mã lớp chuẩn hoá (chưa có bảng classes riêng); GV chưa bị giới hạn chỉ giao cho lớp mình phụ trách.
- Chưa có UI chọn lớp khi giao (giao cho mọi lớp trong `tch.cls`).
- results online gửi đúng GV phụ trách; kiểm quyền LAN /api/result, /api/sets.
- tch còn đọc công khai (Google login cần liệt kê) – cân nhắc tch_g/{emailKey}.
- Tách cache theo UID. P1 ngân hàng, P2 SHARD_MAX.

## Bước tiếp
Actions rules xanh → kết quả online theo GV phụ trách + kiểm quyền LAN.
