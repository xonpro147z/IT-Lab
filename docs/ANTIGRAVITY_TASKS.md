# Việc cho Antigravity (2.21.1-beta.1)
**Tình trạng:** hết hạn mức, mở lại khoảng 21 giờ ngày 01/01/2027. **Chưa làm phần nào** của bản này. Mô hình, sân và giao diện do Claude làm.
Việc đang chờ và lời nhắc chép nguyên khối: `docs/ai/ANTIGRAVITY_TASKS.md`.

---
# Bản trước
# Việc cho Antigravity (2.21.0-beta.1)
**Tình trạng:** hết hạn mức từ 15:45 ngày 27/12/2026, mở lại khoảng 21 giờ ngày 01/01/2027. Antigravity **chưa làm phần nào** của bản này. Giao diện năm thẻ, tranh minh hoạ và mã do Claude làm.

| # | Việc | Tệp | Nghiệm thu |
|---|---|---|---|
| 1 | Thêm nhịp chuyển động cho nhân vật trên thẻ | `src/ic3/modes.css` | Tắt khi bật Giảm chuyển động, không đổi bố cục ở 1366×768 |
| 2 | Cảnh riêng cho Hacker và Quán cà phê | `tools/blender-architecture/art.py` | Cùng phong cách bảy tranh hiện có |
| 3 | Nền theo khối lớp cho Thông thường | `src/ic3/world/flow.css`, `src/ic3/art/` | Chữ vẫn đọc rõ, mỗi ảnh dưới 40 KB |

Dùng lại lời nhắc ở phần dưới.

---
# Bản trước
# Việc cho Antigravity (2.20.0-beta.1)
**Tình trạng:** đã gọi lúc 15:45 ngày 27/12/2026, nguyên văn trả lời:
> RESOURCE_EXHAUSTED (code 429): Individual quota reached… Resets in 125h26m24s.

Antigravity **chưa làm phần nào** của bản này. Toàn bộ hình ảnh và mã do Claude làm. Hạn mức mở lại khoảng 21 giờ ngày 01/01/2027.

## Lời nhắc dùng riêng (chép nguyên khối)
```
Bạn làm hình ảnh cho IT Island, app Electron dạy tin học cho học sinh lớp 3 đến 6. Đọc trước: docs/GAME_VISUAL_REPORT.md, docs/DESIGN_SYSTEM.md, docs/PERFORMANCE_REPORT.md.
Không đọc cloud.json, .env, thư mục profiles/, economy/. Không commit, không push, không thêm thư viện, không tải gì từ Internet khi app chạy.
Chỉ sửa tệp ghi ở cột "Tệp" của việc được giao. Không sửa lan.js, quiz/, eco.js, arena-client.js, arena-teacher.js.
Màn hình không quyết định ai đúng, ai thắng, thưởng bao nhiêu. Chỉ vẽ theo dữ liệu nhận được.
Tự vẽ mọi thứ. Không dùng nhân vật, logo, mô hình, nhạc của trò chơi khác.
Màu: #0d3f45, #fffaf0, #ffc53d, #0b7f76, #e2604a. Chữ var(--sf). Hoạ tiết: vảy mai rùa sáu cạnh. Đúng và sai phải phân biệt bằng cả chữ và biểu tượng.
Không blur, không chớp sáng mạnh. calm() trả về true thì bỏ chuyển động trang trí.
Một WebGLRenderer dùng chung qua createShow(). Vật lặp lại phải dùng many(). Trả bộ nhớ khi dispose().
Xong thì chạy: node --test test/unit/*.test.js ; python3 tools/ui-studio/measure.py 10. Ghi rõ việc nào chưa thử.
```

## Các việc và tệp
| # | Việc | Tệp | Nghiệm thu |
|---|---|---|---|
| 1 | Thêm chi tiết sân khấu, khán đài | `tools/blender-architecture/show.py` | `show.glb` dưới 3 MB, tên mô hình giữ nguyên |
| 2 | Thêm đường đua thứ hai | `src/ic3/world/race3d.js` | Xe không xuyên nhau, 48 xe, không tăng quá 10 lượt vẽ |
| 3 | Thời tiết và giờ trong ngày cho sân kéo co | `src/ic3/world/tug3d.js` | Tay vẫn chạm dây, vạch thắng vẫn rõ |
| 4 | Kiểu dáng thẻ đúng, sai, thắng | `src/ic3/world/show.css` (`.gx*`) | Không che đáp án ở 1366×768 |

## Giao diện lập trình
```
createShow(host, {light, eye, at, fov, span, tier}, build) → {el, sc, cam, go, play, follow, lift, mood, party, sparks, add, onFrame, info, dispose}
createCrowd(show, {real, names, drive, tug}) → {D, set(list, me), move, pose, hide, update}
createBell3D(host, {view}) → {setSeats, set, ring, onRing, dispose}
createRace3D(host, {view}) → {setSeats, set, mini, dispose}
createTug3D(host) → {setTeams, setRope, intro, pull, focusMe, end, lift, dispose}
createGameFx({sfx, host}) → {count, correct, wrong, info, victory, defeat, rewards, clear}
```
