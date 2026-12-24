# Phân quyền IT Island (1.59.0)

Ba loại tài khoản. Quyền được kiểm ở **luật Firebase** (`teachers.js` TEACHER_RULES), **IPC** (`ic3main.js` guard/asAdmin) và **máy chủ LAN** (`lan.js`) – không chỉ ẩn nút.

| Vai trò | Đăng nhập | Lưu ở | Được | Không được |
|---|---|---|---|---|
| ADMIN | app Giáo viên, tên+mật khẩu hoặc Google | `tch/{u}.r = 'admin'` | mọi quyền GV; thêm/sửa/xoá/duyệt/khoá GV; khoá HS; xem Tổng quan, danh sách HS, Nhật ký | – |
| TEACHER | app Giáo viên | `tch/{u}.r = 'teacher'`, lớp ở `tcls/{u}` | tạo TK HS lớp mình, giao đề cho lớp mình, sửa/xoá đề của mình, xem tiến độ HS lớp mình | đọc danh sách toàn trường, nhật ký; sửa đề GV khác; tự nâng quyền |
| STUDENT | app học sinh, tên+mật khẩu do GV tạo | `sacc/main/{u}` | đọc hồ sơ/tiến độ của mình, đề giao cho lớp mình | đọc HS khác, đề lớp khác, đáp án đề chính thức |

- **Chủ hệ thống / ADMIN chính**: chủ dự án tự tạo trong **Firebase Console › Data** nút `owner = { uid: "<UID hiện ở màn Thiết lập>", u: "<tên đăng nhập admin>" }`. Luật chặn mọi ghi vào `owner` từ app. Chỉ máy có đúng UID đó tạo/khôi phục được tài khoản ADMIN chính, và chỉ chủ hệ thống cấp/sửa/xoá quyền ADMIN. Không ai (kể cả ADMIN khác) khoá/xoá được ADMIN chính. Không có mật khẩu/email admin trong mã nguồn.
- **Nhiều trường**: ghi `THCS Lê Lợi: 7A, 7B; THCS Kim Đồng: 8C`. Mã lớp = trường + lớp (`classkey.js`), nên tên trường phải ghi giống cột "Trường" trong danh sách học sinh (không phân biệt dấu/hoa thường). Học sinh không ghi trường thì GV ghi lớp không kèm trường.
- **Lớp phụ trách**: ADMIN nhập ở Quản trị › Giáo viên; app ghi `tcls/{GV}/{classId}` để luật kiểm. GV chỉ đọc/sửa hồ sơ, đặt lại mật khẩu, xem tiến độ, giao bài cho HS thuộc lớp mình.
- **Đề**: riêng tư mặc định; tick "Chia sẻ vào kho chung" → `setsPub/{id}` cho GV khác đọc. Giao bài: tick lớp cụ thể trong đề.
- **LAN**: đăng nhập trên máy GV → máy GV cấp mã phiên 12 giờ (`x-thl-tok`); kết quả/Đấu trường/Đảo/đề lấy tên, lớp từ phiên. Máy GV có danh sách tài khoản thì không có phiên bị từ chối (401).
- **GV đăng ký bằng Google** → yêu cầu nằm ở `treq/` → ADMIN duyệt mới thành GV.
- **Bảng xếp hạng** `rank/main/{u}`: HS chỉ ghi dòng của mình với đúng tên, lớp, trường trong `sacc`; chỉ đọc được các dòng cùng trường (luật bắt truy vấn theo trường của mình). Chưa ghi trường thì không vào bảng.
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
