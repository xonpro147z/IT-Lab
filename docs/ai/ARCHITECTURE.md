# Kiến trúc phần Sân chơi
```
Máy thầy cô                                        Máy học sinh
ic3main.js → lan.js ── HTTP, 0,2 đến 0,5 giây ──→ arena-client.js
   │   └ quiz/engine.js (MODES)                      ├ flow-client.js   Thông thường, Nhóm, Kiểm tra
   │       ├ play.js   dòng câu hỏi chung            ├ show-client.js   Rung chuông, Đua xe
   │       └ grid, duel, summit, safe, energy        └ play-client.js   năm trò 2.21.1
   ├ quiz/keep.js  bản lưu và nhật ký trên đĩa            └ grid3d, tug3d, summit3d, vault3d, energy3d
   └ quiz/report.js  báo cáo, Excel                            └ showkit.js → minikit.js (một WebGLRenderer)
arena-teacher.js → play-teacher.js (màn chiếu, dùng lại cùng các sân 3D)
```
- Một trò là một tệp trong `quiz/` với các hàm `create, init, act, me, pub, tick, over, end, rank, win, shift, bot, tv`. Chấm điểm chỉ qua `grade` do `lan.js` đưa vào.
- `quiz/play.js` lo thứ tự câu, câu sai quay lại, đúng lần đầu. Vì vậy mọi trò có cùng báo cáo học tập.
- Máy học sinh nạp sân 3D bằng `import()` khi vào trò, trò không chơi thì không nạp.
- Lời giới thiệu, tên, giá kỹ năng nằm ở `src/ic3/play-info.js`; `test/unit/play5ui.test.js` kiểm tra chúng khớp với luật.
- **An toàn khi tắt máy:** `keep.js` ghi thay đổi xuống nhật ký trước khi trả lời máy em.
