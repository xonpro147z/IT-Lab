# PROGRESS – P0 phân quyền

## Đã xong
- 1.83.0: Kéo co tự làm. Test: unit arena-tug (48 em, chia 24/24, sai không kéo, đúng kéo, qua vạch kết thúc, đội thắng); Playwright với máy GV thật (lan.js) + 47 HS ảo: màn GV khi chơi và công bố kết quả, màn HS khi chơi (24/đội), câu ghép kéo 2 thẻ chờ 25 giây vẫn còn, bảng tổng kết, bục vinh quang. NOT TESTED: 48 máy thật trong LAN, khung hình trên máy 2 GB, qua Firebase.
- 1.82.1: phiên mạng cho mọi kiểu đăng nhập HS + tải đề song song + báo lý do. Test: tự kiểm tra login qua LAN mở phiên sses (và báo lỗi khi luật từ chối), 14 unit PASS. NOT TESTED: Firebase thật trên máy trường.
- 1.82.0: cập nhật bản GV + Mac tự cập nhật + cài Mac 1 dòng + hồ sơ SignPath. Test: chạy thử bước thay ứng dụng Mac bằng mô phỏng trên Linux (thay ditto bằng cp) → bản mới vào đúng chỗ, xoá bản cũ; chọn tệp tải theo Release thật v1.78.1 (HS/GV, arm64). NOT TESTED: trên Mac thật, kênh teacher.yml trên Windows (cần build qua Actions), ký số (chờ SignPath duyệt).
- 1.81.0: nhập PDF + meme ngẫu nhiên. Test: chạy bộ nhận dạng trên 21 PDF thật của thầy (Tài liệu/BỘ CÂU HỎI), đối chiếu ảnh trang với đáp án nhận được (Level 1 CĐ3 trang 5–6, 8; Level 2 CĐ6 trang 1); Playwright: nhập PDF qua màn hình giáo viên (31 câu), bật Meme ngẫu nhiên và lưu; unit pdfimport.test.js 5 PASS (gồm pickMeme). NOT TESTED: meme ngẫu nhiên trên máy HS thật, PDF dạng ảnh scan.
- 1.80.1: giờ máy chủ cho bài ở nhà + GV tự dọn bài quá 1 năm. Test: 13 unit PASS, check-imports PASS, tự kiểm tra pullRes/cleanRes (mốc since, bỏ bản hỏng, 403, lệnh xoá). Test luật thêm: ghi lùi giờ bị chặn, GV chỉ xoá bài quá 1 năm. NOT TESTED: emulator luật trong máy này, Firebase thật.
- 1.80.0: bài làm ở nhà → Firebase `res/` → máy GV. Test: 13 unit PASS, check-imports PASS, tự kiểm tra pullRes (bỏ bản hỏng, bỏ em 403, mốc since), đo ghi sổ 48 bài/20.000 bài. Thêm test luật `res` (chạy trong Actions). NOT TESTED: Firebase thật, emulator luật trong máy này, Electron thật.
- 1.79.0: trang chủ (thông báo, việc nên làm, chuỗi 7 ngày, lộ trình Office) + giáo viên (Lớp của tôi, xuất Excel, ghim thông báo). Test: ảnh Playwright trang chủ có dữ liệu giả lập; Lớp của tôi với 5 em giả lập (đúng 5 tình trạng, cột gõ phím); ghim thông báo lưu đúng kind notice; 13 unit PASS. NOT TESTED: thông báo/dự án qua Firebase thật và LAN thật – xem bảng kiểm tra phòng máy.
- 1.78.0: mèo gõ phím trên đảo, biểu tượng + mồi tò mò trang chủ, Space mới. Test: ảnh Playwright trang chủ, Space (trang đầu, Python), khung gõ phím có mèo (gõ thật 3 từ); 13 unit PASS. NOT TESTED: khung gõ phím bên trong đảo thật (chỉ thử trang riêng), cửa sổ hẹp/máy 2 GB.
- 1.77.0: đồ hoạ nhân vật + 6 món cấp cao + ribbon Office. Test: ảnh Playwright (swiftshader) nhân vật cầm đồ 2 góc, 6 món mới, 23 ô Tủ đồ; ribbon 3 ứng dụng; PowerPoint bấm Quick Styles/Shape Effects/Character Spacing/Change Case/Copy-Paste/Section; chạy lại 13 dự án 1.76 vẫn chấm đúng; 13 unit PASS. NOT TESTED: GPU thật/FPS với cánh mới, máy 2 GB, ảnh Tủ đồ trên máy không có WebGL.
- 1.76.0: Office pro (13 dự án, MOS, tốc độ, lộ trình, giao dự án + AI). Test: 13 unit PASS (thêm officepath.test.js); Playwright: 10 dự án mới tự giải bằng API → chấm đủ điểm, ban đầu 0 điểm; Trộn thư và Slide Master bấm bằng giao diện; tốc độ Excel/Word bằng phím thật (3 sao); thi MOS 4 dự án tới bảng điểm; trang Luyện tập (lộ trình, huy hiệu, giấy chứng nhận, bài giao, dự án AI mở và chấm được); giáo viên: hộp Giao dự án Office + AI giả lập, thẻ Office ở Thống kê. NOT TESTED: Gemini thật, gửi kết quả Office qua LAN thật / bảng xếp hạng MOS của lớp, in giấy chứng nhận ra máy in, áo mới trên đảo (chưa xem ảnh 3D).
- 1.71.0: AI tự viết lời giải (ngầm, máy giáo viên); học sinh chỉ thấy khi làm sai. Test: Playwright giáo viên (AI giả lập tự chạy sau 8 giây, nhãn hiện đúng) + học sinh (đúng → không hiện, sai → hiện lời giải). NOT TESTED: Gemini thật, giới hạn lượt thật.
- 1.70.0: giao diện làm bài, định dạng chữ + AI lời giải (giáo viên), đồng bộ XP, cờ, biển. Test: 10/10 unit PASS; Playwright: màn làm bài (ảnh cạnh câu, lightbox, Có/Không, lời giải), soạn câu giáo viên (thanh định dạng, AI giả lập), biển sau trường, ảnh cờ. NOT TESTED: gọi Gemini thật (dùng giả lập), đồng bộ XP qua 2 máy thật.
- 1.69.0: Bản đồ lớn – ghim HTML, tên hiện khi rê chuột. Test: ảnh Playwright bản đồ + rê chuột vào Nông trại (33 ghim, không lỗi trang). NOT TESTED: màn cảm ứng (không có rê chuột – tên hiện khi chạm giữ/focus).
- 1.68.0: Vườn hoa Biển Xanh làm lại (src/ic3/world/garden-back.js). Test: 10/10 unit PASS; ảnh Playwright (swiftshader) ban ngày, sương mù, ban đêm ở 6 góc. NOT TESTED: FPS trên GPU thật / máy 2 GB.
- 1.67.0: XP chung (xp.js) cho mọi phân hệ + 8 nhiệm vụ/ngày; 40 cấp; ~45 đồ nam/nữ mới; vườn hoa sau trường mở rộng; làm lại giao diện làm bài + trang Ôn luyện. Test: 10/10 unit PASS; ảnh chụp Playwright trang Ôn luyện, màn làm bài, vườn, nhân vật. NOT TESTED: bản đóng gói Electron, máy học sinh thật, XP các trang Văn phòng (word/excel/powerpoint) mới qua Progress.record.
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

- 1.66.0 (HS – Đảo):
  - Đấu trường chọn chủ đề làm lại (`src/ic3/world/topicpick.js` mới, `modes.js`, `world.css`): Gợi ý cho em (đề thầy cô giao đúng khối, ôn câu sai, chơi gần đây, phù hợp khối) · Chọn theo nội dung (9 nhóm, nhóm rỗng ẩn) · Chọn theo khối · thẻ có độ khó/khối/số câu/thời lượng/Chơi ngay · tìm kiếm · lọc khối + độ khó · ★ yêu thích · gần đây · Xem thêm (6 thẻ/lần).
  - Lag + tuyết (`seasons.js`, `sky.js`, `world.js`): nguyên nhân đo được = mùa Giáng sinh (tự bật từ 10/12) thêm 5 PointLight (mọi vật liệu trong cảnh tính thêm 5 nguồn sáng) + 2600 hạt tuyết cập nhật bằng CPU mỗi khung hình và vẽ hạt khổng lồ sát camera. Đo trên Chrome (GPU phần mềm): khung hình 200 ms → 167 ms, bằng khi tắt mùa. Tuyết/mưa: toạ độ thế giới, cuộn vòng quanh điểm nhìn (trước đây cả hộp tuyết gắn vào vị trí người chơi nên đi theo người). Bản đồ nhỏ vẽ 10 lần/giây thay vì mỗi khung hình.
  - Vườn hoa (`garden.js`, `garden-grow.js` mới): 12 bồn – 3 trước + 3 sau mỗi Dãy B, C; 5 loại hoa; trồng · tưới (ẩm 3 phút, khô lớn 35%) · 3 giai đoạn hình ảnh · giọt nước khi tưới · nở +5 XP; lưu theo học sinh trên máy (`thl.ic3.garden`).
  - Test: `test/unit/garden.test.js` (công thức lớn, nhóm chủ đề, khối lớp, gợi ý) – 10/10 file unit PASS.
  - Chưa kiểm: chạy trên máy thật (GPU thật, M4/máy trường); "lag khi đứng yên, đỡ khi đi" chưa tái hiện được trong môi trường giả lập – xem KNOWN_ISSUES.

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
- P0 (audit 12/12 tối) DONE 1.59.0 trừ A7 (kết quả online về GV) – chờ GitHub Actions chạy 9 test rules mới.
- P1 TODO: Host Dashboard (QR, khoá phòng, tạm dừng/tiếp tục, xuất .xlsx), Admin quản lý lớp/trường, thông báo/sự kiện, kéo co lớp đông.
