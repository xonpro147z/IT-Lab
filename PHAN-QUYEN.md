# Phân quyền IT Island (1.57.0)

Ba loại tài khoản. Quyền được kiểm ở **luật Firebase** (`teachers.js` TEACHER_RULES), **IPC** (`ic3main.js` guard/asAdmin) và **máy chủ LAN** (`lan.js`) – không chỉ ẩn nút.

| Vai trò | Đăng nhập | Lưu ở | Được | Không được |
|---|---|---|---|---|
| ADMIN | app Giáo viên, tên+mật khẩu hoặc Google | `tch/{u}.r = 'admin'` | mọi quyền GV; thêm/sửa/xoá/duyệt/khoá GV; khoá HS; xem Tổng quan, danh sách HS, Nhật ký | – |
| TEACHER | app Giáo viên | `tch/{u}.r = 'teacher'`, lớp ở `tch/{u}.cls` | tạo TK HS, giao đề cho lớp mình, sửa/xoá đề của mình, xem tiến độ HS | đọc danh sách toàn trường, nhật ký; sửa đề GV khác; tự nâng quyền |
| STUDENT | app học sinh, tên+mật khẩu do GV tạo | `sacc/main/{u}` | đọc hồ sơ/tiến độ của mình, đề giao cho lớp mình | đọc HS khác, đề lớp khác, đáp án đề chính thức |

- **ADMIN đầu tiên**: chỉ tạo được khi Firebase chưa có giáo viên nào (BOOT). Sau đó chỉ ADMIN cấp quyền ADMIN. Không có mật khẩu/email admin trong mã nguồn.
- **GV đăng ký bằng Google** → yêu cầu nằm ở `treq/` → ADMIN duyệt mới thành GV.
- **Khoá**: `tch/{u}/lk` (GV mất mọi quyền ngay ở luật), `sacc/main/{u}/lk` (HS không tạo được phiên đăng nhập).
- **Nhật ký** `log/`: chỉ thêm, không sửa/xoá, chỉ ADMIN đọc; ghi duyệt/khoá/sửa/xoá TK, giao bài, đưa TK HS lên mạng.
- **Đề kiểm tra chính thức** (chỉ bật Kiểm tra): chỉ làm qua LAN, máy GV chấm, máy HS không nhận đáp án.

## Mạng
| Trạng thái | Điều kiện | Đảo |
|---|---|---|
| LAN | đang nối máy giáo viên (máy chủ LAN) | vào được, 48+ HS, không giới hạn 12 |
| Online | đọc được Firebase bằng phiên của máy | vào được |
| Offline | không tới được cả hai | khoá; phòng thực hành vẫn dùng |
Đang chơi mà mất mạng: chờ nối lại 30 giây (`NET_GRACE` trong world.js) rồi về màn hình chính.

Giới hạn (gói Firebase miễn phí, không có máy chủ riêng): XP/xu của HS khi học một mình vẫn do máy HS ghi vào `prog/` của chính em → chỉ coi là tiến độ tự luyện; điểm Đấu trường do máy GV quyết định.
