# Rà soát trước khi đưa lên web (2.24.0)
Rà ngày 28/12/2026 trên nhánh `feature/web-platform`, tách từ 2.23.0.

## Kết luận
Trang học sinh vốn đã là HTML, JavaScript thuần và Three.js đóng gói sẵn. Chúng chỉ chạm tới Electron qua một cửa duy nhất: `window.desktop` do `preload.js` tạo. Vì vậy không cần viết lại màn hình nào. Chỉ cần một bản `ipcRenderer` cho trình duyệt và một máy chủ web gắn vào `TeacherServer` sẵn có.

## Phân loại
| Nhóm | Phần | Cách xử lý |
|---|---|---|
| A. Chạy ngay trên trình duyệt | Đảo 3D, Đấu trường, luyện tập, Byte, mô phỏng, Office, gõ phím, Scratch, bách khoa, âm thanh, chữ, mô hình | Dùng nguyên tệp |
| B. Cần lớp chuyển đổi | Đăng nhập, gửi bài, hồ sơ, ví, kênh thời gian thực, mở và lưu tệp, phiên bản | `src/web/ipc.js` |
| C. Cần máy chủ | Phát trang, đăng nhập bằng chữ kí, ghép thiết bị giáo viên | `web.js`, `web-pair.js` |
| D. Chỉ trên máy tính | Tự cập nhật app, tự tìm máy thầy cô bằng UDP, hộp thoại lưu tệp của hệ điều hành, đăng nhập Google, soạn tài khoản | Ẩn hoặc báo rõ trên web |
| E. Phải thay | `crypto.randomUUID`, `navigator.clipboard`, `crypto.subtle` (trình duyệt giấu khi trang chạy http) | `src/web/http.js` và SHA-256 trong `ipc.js` |

## Lỗi tìm thấy khi chuyển
- Mua đồ trong Cửa hàng hỏng trên http vì thiếu `crypto.randomUUID`. Đã sửa.
- Firefox bỏ qua importmap nếu có mô-đun chạy trước. Đã đổi thứ tự.
- Bộ lọc tệp chặn nhầm `teacher-studio.js` làm trang giáo viên trắng trên máy tính bảng. Đã sửa.
- Lời mời vào phòng thi còn nằm đè khi em đã vào bằng mã. Đã sửa cho cả desktop.
