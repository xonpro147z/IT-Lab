# Bàn giao 2.30.0
**2.30.0:** `audio-ban.js` chứa mọi tiếng bàn chơi (tên bắt đầu bằng `b`). Bàn 3D gọi `my.snd(tên, ghế hoặc chỗ trên bàn, số đi kèm)`. Nhạc từng trò: bảng `NHAC` trong `pl-quan.js`, bài ở `audio-music.js`. Đổi thời gian vòng quay thì sửa cả `twQuay` trong `place.css` và `wheelTicks`.

**2.29.0:** bàn 3D tách tệp: `tb3-kit.js` (đồ nghề), `tb3-ty.js` (Tỉ phú), `tb3-bai.js` (Bài Màu), `tb3-quan.js` (Ô ăn quan), `tb3d.js` (cờ vua, caro, cá ngựa, nơi đăng ký). `tb-ngoi.js`: góc nhìn khi ngồi (bảng `CAM`), hai tay, ném đồ, vòng quay. `tb-fx.js`: hiệu ứng. `tb-the.js`: hình 22 thẻ và hình lá bài. Luật gửi kèm `f` (việc vừa xảy ra) và `k` (số nước), bàn 3D diễn lại `f` rồi chốt theo số liệu của luật. Đổi cách xoay chữ của ô Tỉ phú: hàm `frame` trong `tb3-ty.js`.

**2.28.0:** `xem.js` (liên kết phim, trình phát, giữ nhịp), `yt-embed.js` (Referer cho khung YouTube trong Electron), `mascot-do.js` (áo quần cho nhân vật thú), `tb-cover.js` (hình bìa trò chơi). Hộp thoại khi ở nơi có cảnh riêng phải nằm trên 62 (`body.in-place` trong `place.css`). Món mới: thêm giá vào `eco-data.js`, tên vào `avatar.js`, hình vào `mascot-do.js` hoặc `game.css` (`sb-`, `sf-`), rồi chạy `test/unit/ban228.test.js`.

**2.27.0:** nơi có cảnh riêng: `place.js` (khung), `place-kit.js` (vật liệu, hình khối, cây cối), `pl-*.js` (từng nơi), `dests.js` (nhìn từ ngoài). Bàn chơi: luật ở `tb-*.js`, bàn 3D ở `tb3d.js`, nút bấm ở `HUD` trong `tb-view.js`. Phim: `films.js`. Tết: `tet.js`. Vị trí trong phòng gửi qua `st.in`. Tượng dựng bằng `tools/blender-places/tuong.py`.

**2.24.3:** `createPace`, `floorOf` trong `perf.js`; `fxKey` đổi để quên mức thấp đã nhớ nhầm.

**2.24.2:** `post` là null khi TOUCH; nhịp vẽ ở đầu `loop()`; màn chờ mở qua `ldOpen()`; `web.js` `model()` nén GLB.

**2.24.1:** sửa đồ hoạ iPad (`lowfx.js` TOUCH, `perf.js` touchPr và createGov slow, `stream.js` full) và bố cục dựng đứng (`touch.css`, cuối `web.css`, TALL trong `hud.js`). Chờ thầy cô gửi Bảng đo tốc độ trên iPad thật.

**Trạng thái:** đã commit trên máy Claude, nhánh `feature/web-platform`, tách từ `bang-ve-hieu-de` (2.23.0). Chưa đẩy GitHub, chưa phát hành, chưa đặt lên Internet.

## Thử trước khi dùng thật
1. `npm install`, `npm test`, `npm run test:cross-platform`.
2. Sao lưu thư mục dữ liệu của app giáo viên. Bản này chỉ thêm mục `web` trong `teacher.json`.
3. `npm run start:teacher`, mở Website lớp học. Một điện thoại, một máy tính khác cùng Wi-Fi vào đảo.
4. Ghép điện thoại của thầy cô, giao một đề, bấm Tạm dừng nhìn lên bảng.
5. Thử trên máy yếu nhất phòng rồi mới dùng cả lớp.

| Muốn đổi | Tệp |
|---|---|
| Máy chủ web, tệp nào được phát, đăng nhập | `web.js` |
| Việc thiết bị giáo viên được làm | `ALLOW` trong `web-pair.js` |
| Kênh của desktop chạy trên web ra sao | `src/web/ipc.js` |
| Nút cảm ứng, giao diện đảo trên điện thoại | `src/web/touch.js`, `touch.css` |
| Phần học trên điện thoại | `src/web/web.css` |
| Trang điện thoại giáo viên, màn chiếu | `src/web/teacher.js`, `present.js` |
| Mục Website lớp học | `src/ic3/teacher-web.js` |
| Bản chạy riêng | `tools/web/` |

Thêm kênh IPC mới cho học sinh thì thêm vào bảng `H` trong `src/web/ipc.js`, nếu không trên web sẽ báo "chỉ có trong ứng dụng".

Việc tiếp theo: cuối `docs/WEB_PROGRESS.md`.

---
# Bản trước
# Bàn giao 2.23.0
**Trạng thái:** đã commit trên máy Claude, nhánh `bang-ve-hieu-de`. Chưa đẩy GitHub, chưa phát hành.

## Thử trước khi dùng thật
1. `npm install`, `node --test test/unit/*.test.js`, `node tools/class/load-help.js`.
2. Sao lưu thư mục dữ liệu của ứng dụng giáo viên. Bản này thêm tệp `help.json`, không đổi tệp cũ.
3. Mở Xưởng câu hỏi, lọc 12 câu mẫu, đọc từng câu, duyệt.
4. Một máy học sinh: Luyện tập, bấm Em chưa hiểu đề, cố ý chọn sai, thử câu tương tự, học một bài.
5. Xem Báo cáo, Khả năng hiểu bài, rồi mới dùng cả lớp.

| Muốn đổi | Tệp |
|---|---|
| Kho nội dung, luật duyệt, nhập xuất | `help-store.js` |
| Nội dung soạn sẵn, thẻ từ | `src/ic3/learn/help-seed.js`, `terms.js` |
| Luật môi trường thực hành / giao diện | `src/ic3/learn/sim-core.js` / `sims.js` |
| Hoạt cảnh, bài học | `src/ic3/learn/scenes.js`, `lessons.js` |
| Cách đo mức, lịch ôn | `src/ic3/learn/adapt.js` |
| Xưởng, báo cáo | `src/ic3/teacher-studio.js`, `teacher-hieu.js`, `hieu-calc.js` |

Việc tiếp theo: mục "chưa làm" trong `KNOWN_ISSUES.md`.

---
# Bản trước
# Bàn giao 2.22.0
**Trạng thái:** đã commit trên máy Claude, nhánh `bang-ve-hieu-de`. Chưa đẩy GitHub, chưa phát hành.

## Thử trước khi dùng thật
1. `npm install`, `node --test test/unit/*.test.js`, `node tools/class/load-live.js`.
2. Sao lưu thư mục dữ liệu của ứng dụng giáo viên.
3. Một máy thầy cô, hai máy học sinh: bắt đầu tiết 45 phút, giao đề, bấm Nhìn lên bảng, cho một em tắt máy giữa bài rồi mở lại.
4. Sau đó mới thử cả lớp.

| Muốn đổi | Tệp |
|---|---|
| Tiết học, lệnh, điểm danh, chế độ | `class-live.js` |
| Ghi đĩa an toàn, sổ điểm | `safefile.js` |
| Thanh và thẻ trên máy học sinh | `preload.js` |
| Trực tiếp, Tiết học, Điểm danh, bảng Trang chủ | `src/ic3/teacher-live.js` |
| Phân tích, Chữa bài, hồ sơ | `src/ic3/teacher-heat.js`, `heat-calc.js` |

Việc tiếp theo: mục "chưa làm" trong `KNOWN_ISSUES.md`.

---
# Bản trước
# Bàn giao 2.21.1-beta.1
**Trạng thái:** mã xong. Chưa commit, chưa đẩy lên git, chưa gắn thẻ phát hành, chưa đụng Firebase.

## Thử trước khi phát hành
1. `npm install`, rồi `node --test test/unit/*.test.js`.
2. App thầy cô: Tổ chức trò chơi, Sân chơi, lần lượt năm trò đầu danh sách với hai máy học sinh và "+10 học sinh ảo" bốn lần.
3. Đang chơi thì tắt app thầy cô, mở lại, bấm Tiếp tục. Điểm phải còn nguyên.
4. Bảng ô: chọn "Chỉ dùng màn chiếu", chơi thử không cần máy học sinh.
5. **Đo FPS ở máy yếu nhất** và thử Đấu trường năng lượng với cả lớp trên Wi-Fi. Đây là hai điều chưa kiểm được.
6. Cập nhật mọi máy cùng bản.

## Sửa gì ở đâu
| Muốn đổi | Tệp |
|---|---|
| Luật từng trò, các con số | `quiz/grid.js`, `duel.js`, `summit.js`, `safe.js`, `energy.js` |
| Thứ tự câu, câu sai quay lại | `quiz/play.js` |
| Lưu và mở lại trận | `quiz/keep.js` |
| Tên, luật ngắn, tên kỹ năng | `src/ic3/play-info.js` |
| Thiết lập của thầy cô | `FIELDS` trong `src/ic3/modes-hub.js` |
| Màn thầy cô | `src/ic3/play-teacher.js`, cuối `modes.css` |
| Màn học sinh | `src/ic3/world/play-client.js`, `play.css` |
| Sân 3D | `src/ic3/world/grid3d.js`, `summit3d.js`, `vault3d.js`, `tug3d.js` |
| Mô hình | `tools/blender-architecture/play5.py`, rồi `python3 build.py play5` |

Đấu trường năng lượng, Đỉnh cao và Hacker vẽ bằng tranh dựng sẵn (`world/energy2d.js`, `peak2d.js`, `hack2d.js`, tranh ở `art/peaks`, kết xuất bằng `tools/blender-peaks`). Chỗ chín bệ tháp trong `energy2d.js` lấy từ `room.py dao`. Đường đua: số liệu ở `ic3/race-tracks.js`, cảnh ở `world/race-maps.js`.

---
# Bản trước
# Bàn giao 2.21.0-beta.1
**Trạng thái:** mã xong. Chưa commit, chưa đẩy lên git, chưa gắn thẻ phát hành, chưa đụng Firebase.

## Thử trước khi phát hành
1. `npm install`, rồi `node --test test/unit/*.test.js`.
2. App thầy cô: Tổ chức trò chơi, chọn một đề, chạy lần lượt năm chế độ với hai máy học sinh và "+10 học sinh ảo" bốn lần.
3. Kiểm tra: đang làm bài thì tắt app thầy cô, mở lại, bấm Tiếp tục. Bài của em phải còn nguyên.
4. Kiểm tra: rút dây mạng một máy học sinh một phút rồi cắm lại.
5. Báo cáo: Xuất Excel, Tạo đề ôn từ câu sai, Chơi lại bằng chế độ khác.
6. Cập nhật mọi máy cùng bản, chạy beta một lớp trước. **Đừng dùng cho bài kiểm tra lấy điểm thật trước khi thử một buổi.**

## Sửa gì ở đâu
| Muốn đổi | Tệp |
|---|---|
| Luật Thông thường, vật phẩm, câu phục hồi | `quiz/flow.js`, `quiz/solo.js` |
| Luật Kiểm tra | `quiz/test.js` |
| Luật Nhóm, tên và màu đội | `quiz/group.js` |
| Báo cáo, Excel, đề ôn | `quiz/report.js` |
| Năm thẻ, Sân chơi, thiết lập | `src/ic3/modes-hub.js`, `modes.css` |
| Theo dõi trực tiếp, chia đội, cụm điều khiển, báo cáo | `src/ic3/flow-teacher.js` |
| Màn hình học sinh | `src/ic3/world/flow-client.js`, `flow.css` |
| Tranh trên thẻ | `tools/blender-architecture/art.py`, `tools/ui-studio/art.html`, `art.py` |

Thêm một trò vào Sân chơi: viết luật trong `quiz/`, thêm vào MODES của `engine.js`, thêm một dòng vào GAMES và FIELDS của `modes-hub.js`, một ảnh `src/ic3/art/<mã>.webp`.

---
# Bản trước
# Bàn giao 2.20.0-beta.1
**Trạng thái:** mã xong. Chưa commit, chưa đẩy lên git, chưa gắn thẻ phát hành, chưa đụng Firebase.

## Thử trước khi phát hành
1. `npm install`, rồi `node --test test/unit/*.test.js`.
2. App thầy cô: Tổ chức trò chơi, lần lượt Rung chuông vàng, Đua xe kiến thức, Kéo co, bấm "+10 học sinh ảo" bốn lần.
3. Hai máy học sinh cùng lớp: chơi trọn một trận mỗi trò, chọn màu xe.
4. Đang hỏi thì tắt app thầy cô, mở lại, bấm Tiếp tục.
5. Bấm Trình chiếu trên máy chiếu thật, đứng cuối lớp xem có đọc được không.
6. **Đo FPS ở máy yếu nhất** theo `PERFORMANCE_REPORT.md`. Đây là việc quan trọng nhất còn thiếu.
7. Cập nhật cả máy thầy cô lẫn máy học sinh, chạy beta một lớp trước. Thẻ phát hành sẽ tự cập nhật mọi máy.

## Sửa gì ở đâu
| Muốn đổi | Tệp |
|---|---|
| Luật Đua xe | `quiz/race.js` |
| Sân 3D | `src/ic3/world/bell3d.js`, `race3d.js`, `tug3d.js`, khung chung `showkit.js` |
| Bảng, thanh, kết quả trên máy em | `src/ic3/world/show-client.js`, `show.css` |
| Hiệu ứng chung | `src/ic3/world/gamefx.js` |
| Màn hình thầy cô | `src/ic3/show-teacher.js`, `arena-teacher.js` |
| Mô hình | `tools/blender-architecture/show.py` |
| Đóng gói mã nguồn | `node tools/pack-source.mjs ten-tep.zip` |

`bell-client.js` và `bell-teacher.js` đã được thay bằng `show-client.js` và `show-teacher.js`, đủ chức năng cũ.

## Gói mã nguồn
Gói trước thiếu mô hình 3D, âm thanh và bài kiểm thử. `tools/pack-source.mjs` nay gom đủ, ghi `SOURCE_MANIFEST.txt` có mã kiểm từng tệp, giải nén ra thư mục trống rồi so lại và chạy bài kiểm thử từ bản giải nén. Gói không có `package-lock.json`, `cloud.json`, `.env`. **Khi giải nén đè lên bản đang dùng, `cloud.json` của thầy cô được giữ nguyên.**

## Việc còn lại
- Đo ở phòng máy thật, xem `KNOWN_ISSUES.md`.
- Các việc hình ảnh trong `ANTIGRAVITY_TASKS.md`.
- Sinh tồn kiến thức.

---
# Bản trước
# Bàn giao 2.19.0-beta.1
**Trạng thái:** mã xong, gồm cả 2.18.7. Chưa đẩy lên git, chưa gắn thẻ phát hành, chưa đụng Firebase.

## Thử trước khi phát hành
1. `node --test test/unit/*.test.js`, rồi `npm run quiz:load` (khoảng 3 phút).
2. Mở app thầy cô, vào Tổ chức trò chơi, chọn Rung chuông vàng, bấm "+10 học sinh ảo" để thử một mình.
3. Hai máy học sinh cùng lớp: bấm Vào sân, chơi hết trận, thử Tạm dừng và Cứu trợ.
4. Đang hỏi thì tắt app thầy cô, mở lại, bấm Tiếp tục.
5. Một em đổi tên thú, sang máy khác đăng nhập, kiểm tên thú và nhà.
6. Ngân hàng câu hỏi: tải tệp mẫu, mở bằng Microsoft Excel, điền vài câu rồi nhập.
7. **Cập nhật cả máy thầy cô lẫn máy học sinh.** Thẻ phát hành sẽ tự cập nhật mọi máy, nên chạy beta một lớp trước.

## Sửa gì ở đâu
| Muốn đổi | Tệp |
|---|---|
| Luật Rung chuông vàng | `quiz/bell.js` |
| Thêm chế độ chơi | `quiz/engine.js`, xem `EDUCATION_ENGINE_REPORT.md` |
| Cột Excel, luật kiểm câu | `src/ic3/qbank.js` |
| Màn ngân hàng câu hỏi | `src/ic3/qbank-ui.js` |
| Báo cáo, Excel kết quả | `quiz/report.js`, `xlsxwrite.js` |
| Sân khấu 3D | `src/ic3/world/bell3d.js` |
| Hồ sơ trên máy thầy cô | `profstore.js`, phía học sinh là `src/ui/bag.js` |

Dữ liệu mới trên máy thầy cô: `profiles/` (hồ sơ), `matches/` (báo cáo trận), `arena-live.json` (trận đang chơi). Nên sao lưu cùng `economy/`.

## Lùi lại
Cài lại 2.18.6 (chưa chạy thử việc lùi bản). Theo mã nguồn thì hồ sơ, đề và sổ Coin mở được như cũ; bản cũ bỏ qua `profiles/`, `matches/` và phần xếp loại câu hỏi. Đừng xoá `profiles/` để khi lên lại còn dùng.

## Việc còn lại
- Đo ở phòng máy thật: Windows, Wi-Fi, máy 2 GB, 48 máy.
- Thử Rung chuông vàng qua Internet.
- Đua xe kiến thức, Sinh tồn kiến thức.
- Câu hỏi IC3 GS6 Level 3.
- Việc hình ảnh trong `ANTIGRAVITY_TASKS.md`.
- Chế độ tự làm chưa mở lại được sau khi máy thầy cô tắt.

---
# Bản trước
# Bàn giao 2.18.6-beta.1
**Trạng thái:** mã xong, chưa đẩy lên git, chưa gắn thẻ phát hành, chưa đụng Firebase.

## Thử trước khi phát hành
1. `node --test test/unit/*.test.js`
2. `npm run start:teacher` trên một máy, `npm start` trên hai máy khác, đăng nhập hai em cùng lớp.
3. Mở hồ sơ một em **đã có thú và nhà cũ**: kiểm đủ bé, đủ tên, đủ nội thất.
4. Mua một phụ kiện, bày một món nội thất, mời bạn sang nhà.
5. Thử trên máy yếu nhất phòng, xem độ mượt khi dắt hai bé giữa quảng trường.
6. Thẻ phát hành sẽ tự cập nhật mọi máy, nên chạy beta một lớp trước.

## Sửa gì ở đâu
| Muốn đổi | Tệp |
|---|---|
| Loài, tính cách, điểm thân thiết | `src/ic3/world/pet-data.js` |
| Cách bé đi theo, nghỉ, nhặt bóng | `src/ic3/world/pet-ai.js` |
| Nội thất, luật đặt, kiểu nhà | `src/ic3/world/home-data.js` |
| Giá | `GOODS` trong `src/ic3/world/eco-data.js` |
| Số khách, thời gian chờ | `rt-home.js` |
| Hình thú, phụ kiện | `tools/blender-pets`, rồi mở `pet-studio.html` để chụp lại ảnh nhỏ |
| Hình nội thất, nhà | `python3 tools/blender-architecture/build.py furn` hoặc `homes` |

Mã loài, mã món đã phát hành thì không đổi tên: sổ Coin và hồ sơ học sinh trỏ vào đó.

## Lùi lại
Cài lại 2.17.5 (gói `p21705.zip`). Hồ sơ 2.18 mở được bằng 2.17: 6 loài mới hiện thành loài gần giống, nội thất mới ẩn đi. Sổ Coin giữ nguyên các dòng mua thú và nội thất, lên lại 2.18 là có lại. Đừng xoá thư mục `economy`.

## Việc còn lại
- Đo ở phòng máy thật: Windows, Wi-Fi, card đồ hoạ, 48 máy.
- Gemini/Antigravity hết hạn mức nên chưa góp phần nào trong bản này.
- Xem lại giá sau 4 tuần.
- Từ 2.16: chuyển Ma Sói và các bàn cờ sang máy chủ thầy cô.
