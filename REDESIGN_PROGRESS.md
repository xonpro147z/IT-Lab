# REDESIGN_PROGRESS – IT Island "Explorer"

Kế hoạch & quyết định: tài liệu "IT-Lab – Khảo sát & Kế hoạch tái thiết kế" (đã duyệt 22/12/2026).
Quyết định: trang mở đầu HS = Khám phá (đảo 3D tải khi vào) · GV/Admin giữ dashboard riêng · kiến trúc sáng/tối từ đầu, hoàn thiện sáng trước · giữ bản sắc logo cũ (đảo dừa, mặt trời, </>, trời xanh–chàm; GV san hô + mũ) · minh hoạ vector tự vẽ · ưu tiên máy yếu.

## Giai đoạn 1 – Nền móng: XONG, chờ duyệt trang mẫu
Tệp mới (chưa trang nào dùng – không đổi giao diện hiện có):
- `src/ds/tokens.css` – biến màu/chữ/khoảng cách/bo góc/độ nổi/chuyển động; `[data-theme="dark"]` khung sẵn; `[data-app="teacher"]` điểm nhấn san hô; `.ds-lite` + reduced-motion tắt chuyển động.
- `src/ds/components.css` – nút, ô nhập, tìm kiếm, toggle, tab, chip, badge, thẻ, thẻ ảnh bìa, tiến độ, vòng %, ô số liệu, avatar, bảng dữ liệu, hộp thoại, thông báo, tooltip, trạng thái rỗng/đang tải/lỗi, thanh trên, thanh bên, lưới, carousel.
- `src/ds/ds.js` – 70 icon SVG nét đều (`DS.icon`, `data-ic`), `DS.toast`, `DS.dialog` (giữ focus, Esc), `DS.carousel` (nút + phím ← →), `DS.theme`, tự bật `.ds-lite` khi máy ≤4 GB hoặc ≤2 nhân.
- `src/ds/art.js` – logo mới (HS + GV), 6 ảnh bìa (đảo, IC3, đấu trường, Office, lập trình, phần cứng), minh hoạ trạng thái rỗng.
- `src/ds/index.html` – trang mẫu chạy thật.

Kiểm tra: trang mẫu ở 1280×720, 1366×768, 1440×900, 1920×1080 – không tràn ngang, không lỗi JS; chữ giao diện ≥12 px; thử nền tối (chỉ đổi biến); hộp thoại, thông báo, carousel chạy.
Chưa làm: 14 ảnh bìa còn lại (khu học + 7 trò chơi) – giai đoạn 2; icons.js/appicons.js cũ vẫn còn, sẽ thay khi chuyển từng trang; avatar mẫu dùng màu cố định chưa theo nền tối.

## Giai đoạn 2 – Học sinh: ĐANG LÀM
- [x] Trang Khám phá (1.93.0): src/index.html, src/ui/home.css, src/ui/home.js, ảnh bìa src/ds/shots.
- [x] Trang chủ phong cách thơ mộng (1.97.0): src/ui/sky (ảnh dựng bằng Blender, 3 buổi), đèn lồng, 6 đảo nhỏ, phông Grandstander.
- [x] Bảng xếp hạng trường, lớp (1.98.0): rank.js.
- [x] Đăng nhập trước + tải dữ liệu theo tài khoản (2.0.0): src/login.html, src/ui/login.js, src/ui/bag.js.
- [ ] Chọn trò chơi, hồ sơ và thành tích.
- NOT TESTED: cửa sổ Electron thật, máy 2–4 GB, LAN nhiều máy.
## Giai đoạn 3 – Trong trò chơi: CHƯA LÀM
## Giai đoạn 4 – Giáo viên: GẦN XONG
- [x] 2.0.0: đăng nhập, Hôm nay, thanh trái, kho đề, bài giảng, báo cáo, học sinh, tạo phòng thi, cài đặt (src/ic3/teacher-ui.css, teacher.js).
- [ ] Bên trong trình soạn câu hỏi, nhập đề, soạn bài giảng: đã theo màu và phông mới, bố cục và emoji cũ còn nguyên.
## Giai đoạn 5 – Quản trị: XONG PHẦN CHÍNH (2.0.0)
## Giai đoạn 6 – Các khu còn lại: CHƯA LÀM
## Giai đoạn 7 – Kiểm thử & hoàn thiện: CHƯA LÀM

## Đồ hoạ 3D "Đảo Rùa Đồng" (thầy/cô chọn concept C, 22–23/12/2026)
- [x] Đợt 2a (1.94.0): nhân vật (figure.js), hậu kỳ (post.js), biểu tượng tủ đồ 3D. Đợt 2b + 3 (1.95.0): chuồng, con vật, trạm xe, sân khấu, sân chơi, Bảng vàng, đảo Học đường, đảo Nhà, sân kéo co (kit2.glb, animals.glb). Đợt 4 (1.96.0): thú cưng tưởng tượng, rau Nông trại (life.glb). Còn lại: nội thất nhà, quán cà phê, núi Tinh thông.
- [x] Đợt 1 (1.91.0): đảo chính – rùa, địa hình, cây, ôn luyện, đấu trường, tủ đồ, nông trại, đèn, biển.
- [x] 1.92.0: Rùa Đồng thức giấc, vịnh đá vôi, thảm hoa, mây.
- [ ] Đợt 2: nhân vật, thú cưng, chuồng thú, trạm xe, sân khấu, sân chơi, Bảng vàng.
- [ ] Đợt 3: đảo Học đường, đảo Nhà, trong nhà; cảnh Đỉnh cao tinh thông.
