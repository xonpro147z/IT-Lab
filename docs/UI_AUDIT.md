# Rà soát giao diện trước khi làm 2.13

Nguồn: mã 2.12.0-beta.1 và ảnh chụp 1366 × 768. Ảnh trước, sau nằm trong `docs/ui-2.13.0/`.

## Danh mục

| Nhóm | Có gì ở 2.12 | Ở đâu |
|---|---|---|
| Trước khi vào đảo | Đăng nhập, Trang chủ, Màn chờ | `src/login.html`, `src/index.html`, `world.html` |
| HUD | Tên và cấp, nhiệm vụ, giờ, thời tiết, số bạn, bản đồ nhỏ, hai cụm nút | `world.html`, `world.js`, `world.css` |
| Cửa sổ trên đảo | Tủ đồ, Túi đồ, Bản đồ, Nhiệm vụ, Bảng vàng, Cài đặt, Cách chơi, Bạn bè, Thú cưng, Trạm xe, Nhà, Đấu trường, Điện thoại (tin lớp, địa điểm, trò chơi, album) | `world.js`, `quests.js`, `phone.js`, `pets.js`, `modes.js`, `people.js` |
| Bảng nhỏ | Biểu cảm, câu nói nhanh, nhắc phím E | `world.js` |
| Ô nhập | Tìm chủ đề, tên thú, mã phòng, mã kết nối, đăng nhập | nhiều tệp |
| Trạng thái | Đang tải, mất mạng (đếm ngược rồi về trang chủ), danh sách trống | `world.js` |
| Giáo viên | Hôm nay, Đề, Bài giảng, Trò chơi, Học sinh, Báo cáo, Quản trị, Cài đặt | `src/ic3/teacher*.js` |

Phím đang chạy và được giữ nguyên: W A S D, Shift, Space, E, M, P, Q, R, giữ V, 1 đến 6, Esc, F3. Các phím T, O, B, L, N, G chỉ chạy khi bật Phím tắt nhanh.

## Vấn đề tìm thấy

| Mức | Vấn đề | Đã xử lý |
|---|---|---|
| Cao | Đóng cửa sổ xong mất vị trí bàn phím; Tab lọt ra sau cửa sổ | Có |
| Cao | Esc không đóng khi đang ở ô nhập | Có |
| Cao | Danh sách Bạn bè chỉ hiện một người do trùng tên lớp CSS `.pl` | Có |
| Cao | Thầy cô không tìm, lọc hay chọn được khi 48 em online; mỗi tin mới dựng lại cả trang | Có |
| Cao | Không có trang hồ sơ, bấm ảnh thì mở thẳng tủ đồ | Có |
| Vừa | Nhãn tên, nhãn khu nằm đè nhau và đè lên HUD | Có |
| Vừa | Cài đặt đồ hoạ là sáu công tắc kỹ thuật, mỗi lần bật là một lần tải lại | Có |
| Vừa | CSS của HUD chồng nhiều lớp qua các bản, khoảng 24 KB không còn dùng | Đã xoá |
| Vừa | Ô mạng và ô giờ ghi lại DOM liên tục dù chữ không đổi | Có |
| Vừa | Đổi bầu trời cho cả lớp áp dụng ngay, không hỏi | Có |
| Vừa | Nền mờ toàn màn hình (`backdrop-filter`) ở vài hộp thoại, nặng với máy yếu | Đã bỏ ở hộp thoại; còn ở vài bảng nhỏ trong trò chơi |
| Nhẹ | Trộn emoji hệ thống với biểu tượng vẽ | Phần lớn; xem UI_UX_REPORT |

## Tiền và cửa hàng
Dự án **không có tiền trong game và không món nào có giá**. Đồ mở theo cấp, số lần thu hoạch, số lần cho ăn hoặc huy hiệu. Vì vậy 2.13 không vẽ ô số dư hay nút Mua. "Cửa hàng" trong yêu cầu là Tủ đồ và Trạm xe, có hiện điều kiện mở khoá.
