# Kiểm kê sản phẩm trước và sau 2.25.0
Ngày 29/12/2026. Mã gốc: nhánh `web-2.24`, commit 9f66c7d (2.24.3). Ảnh trước: `docs/screenshots-2.25/truoc`, ảnh sau: `docs/screenshots-2.25/sau`.

| Khu | Có sẵn, giữ lại | Chỗ yếu tìm thấy | Đã làm ở 2.25.0 | Còn lại |
|---|---|---|---|---|
| Trang chủ | Rùa Đồng, đèn lồng 7 ngày, bảng xếp hạng, 19 phòng | Lưới thẻ giống nhau, không rõ việc tiếp theo; mạng chậm thì ghi đè danh sách bài Office bằng rỗng | Bản đồ chín đảo, Byte gợi ý, dự án đang làm, thử thách ngày, huy hiệu, nền tối, chế độ nhẹ | Ảnh đại diện dùng chữ cái tên |
| Điều hướng | `data-nav`, chuyển trang mượt | Mỗi phòng một kiểu thanh trên | Trang chủ, Lập trình, Robot, Scratch, Thư viện, Luyện Office dùng chung `ds/tokens.css` | Phím tắt, Mạng, An toàn số, Bách khoa, Hướng nghiệp, trang Giáo viên còn kiểu cũ |
| Lập trình | Monaco, Pyodide, clang WASM, 31 thử thách | Vòng lặp vô hạn trong trang web làm treo; worker Python với được mạng và kho dữ liệu; biên dịch không có hạn giờ; rời trang mất mã | Cách ly worker, hạn giờ, chặn lặp, nhiều tệp, JS, SQL, 43 thử thách, 34 dự án, xem từng bước | Chưa có đặt điểm dừng (breakpoint); tua từng bước chỉ có với Python |
| Office | Ribbon, bài luyện MOS, chấm từng việc | Không có bản nháp; tệp ngoài đưa thẳng HTML vào trang | 32 dự án, Byte làm mẫu, bản nháp, lọc HTML, Filter, Data Validation, PivotTable, Link to Slide | Ribbon giữ như 2.24 vì đề bài bị cắt đúng đoạn này |
| Scratch | Scratch 3 nguyên bản, 11 thử thách | Một bản lưu chung cho mọi bài, báo đã lưu khi chưa chắc, chặn đóng cửa sổ | 31 dự án, bản nháp riêng, bản dự phòng ngay trước đó, chấm bằng chạy thật | Khối tự tạo (My Blocks) chưa có trong dự án mẫu |
| Phần cứng, mạng | 4 phòng 3D | Không thấy lỗi mới | Không sửa, chỉ thêm lối vào từ đảo | |
| Lưu dự án | IndexedDB, túi học tập theo em | Nhiều kiểu lưu riêng lẻ | `duan/phien.js` dùng chung; tiến độ `thl.duan`, `thl.robot` đi theo tài khoản | Bản nháp nằm trên máy đã làm, chưa theo tài khoản sang máy khác |
| Giáo viên | Giao bài, theo dõi lớp | Chưa giao được dự án mới | 32 dự án Office có trong danh sách giao | Giao dự án Scratch, Lập trình; duyệt sản phẩm nổi bật của lớp |
| Web | `web.js`, trang dùng chung | | Mọi trang mới chạy qua HTTP trong mạng LAN | iPad, điện thoại thật chưa thử |
| Lớp nền tảng | `preload.js`, `src/web/ipc.js` | | Không đổi | |

Trùng lặp đã gỡ: sáu nút hình đảo ở phần phòng học (nay là nút lọc chữ, bản đồ đảo ở trên).
