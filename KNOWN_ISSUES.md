# KNOWN ISSUES (1.59.0)

- **XP/xu/vật phẩm tự luyện** (`prog/`) do máy HS tự ghi → chỉ là tiến độ tự luyện, sửa được bằng DevTools. Điểm **chính thức** chỉ có ở: đề chấm trên máy GV (LAN), Đấu trường (máy GV quyết định). Muốn chống sửa XP trên Internet cần máy chủ miễn phí (Cloudflare Worker) – chưa làm, cần thầy/cô đồng ý.
- **Đề kiểm tra chính thức** chỉ làm qua LAN (không đưa lên Firebase vì chưa có máy chủ chấm).
- **classId** = tên trường + tên lớp chuẩn hoá (`classkey.js`); chưa có bảng trường/lớp riêng → tên trường trong "Lớp phụ trách" phải trùng tên trường của học sinh (bỏ qua dấu, hoa thường, khoảng trắng).
- **ADMIN chính gắn với UID của app GV trên một máy**: cài lại app/đổi máy thì sửa `owner/uid` trong Firebase Console.
- **Lớp chưa dùng tài khoản HS** (máy GV không có danh sách tài khoản): LAN vẫn cho vào bằng tên + lớp để không mất khả năng 48 HS – khi đó tên/lớp do HS khai.
- **Phiên LAN** mất khi máy GV khởi động lại → máy HS tự đăng nhập lại bằng tài khoản vừa dùng; khởi động lại app HS thì phải nhập lại mật khẩu.
- Đăng nhập Google cho học sinh: **không làm** (thầy/cô chọn giữ tài khoản GV cấp).
- Chưa chạy: Electron E2E, rút dây mạng thật, build Windows trong môi trường này.
