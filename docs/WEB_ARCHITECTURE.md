# Kiến trúc bản web
```
Trình duyệt                              App IT Island Giáo viên
 src/*.html (tệp của desktop)             web.js        cổng 3000: trang, /api, /media, WebSocket
 /web/platform.js                    ⇄      └ TeacherServer (lan.js): lớp, điểm, hồ sơ, ví, đấu trường
   http.js + rt-client + live-client          └ rt-server.js: đảo và trò chơi thời gian thực
   + ipc.js + preload.js                  web-pair.js   điện thoại, máy tính bảng của thầy cô
App desktop của học sinh  ───── cổng 47123 ──┘ cùng TeacherServer, nên cùng lớp và cùng đảo
```
**Một mã nguồn.** `web.js` ghép `preload.js` với lớp nền tảng thành một tệp. Sửa màn hình cho desktop là web có theo.

**Lớp nền tảng** (`src/web/ipc.js`)
| Việc | Desktop | Web |
|---|---|---|
| Tiến độ, ví, điểm | Máy thầy cô | Máy thầy cô |
| Bài chờ gửi khi mất mạng | Tệp | `localStorage`, gửi lại khi có mạng |
| Đề, nội dung hỗ trợ đã tải | Tệp | IndexedDB |
| Phiên đăng nhập | Tiến trình chính | `sessionStorage`, đóng thẻ là hết |
| Tệp của em | Hộp thoại | Ô chọn tệp, tải xuống |

**Đường dẫn:** `/play`, `/island`, `/classroom` cho học sinh. `/teacher`, `/presentation` cho thiết bị đã ghép nối.

**Chế độ chạy**
| | Lệnh | Dùng khi |
|---|---|---|
| Trong lớp (LAN) | App giáo viên, Lớp học, Website lớp học | Dạy hằng ngày |
| Phát triển | `npm run dev:web` | Sửa mã, 48 tài khoản thử |
| Máy chủ riêng | `npm run start:web`, Docker | Đưa lên Internet, xem ONLINE_DEPLOYMENT_GUIDE.md |

Cấu hình bằng biến môi trường trong `tools/web/env.example`. Mã không ghi cứng IP hay tên miền.

**Kế hoạch ban đầu đã đổi một điểm:** không tách thư mục dùng chung mới, vì `preload.js` đã là ranh giới đủ tốt.
