# Kênh thời gian thực (2.16)

## Tệp
| Tệp | Chạy ở | Việc |
|---|---|---|
| `ws.js` | cả hai | khung WebSocket RFC 6455, không thư viện ngoài |
| `rt-server.js` | máy thầy cô | phiên, phòng, lời mời, quyền thầy cô, vòng lặp, số đo |
| `rt-match.js` | máy thầy cô | luật trận: `Ball`, `Football`, `Push`, `Race`, `Mix`; nạp đúng `mg-logic.js` mà học sinh dùng |
| `rt-client.js` | tiến trình chính của máy học sinh | một kết nối cho mọi trò, nhịp tim, đồng hồ, nối lại |
| `src/ic3/world/rt.js`, `rt-logic.js` | trang | phân phát tin, bộ đệm ảnh chụp, đoán trước |
| `src/ic3/world/lobby.js` | trang | sảnh, phòng chờ, lời mời, rủ bạn, lệnh của thầy cô |
| `src/ic3/teacher-play.js` | ứng dụng giáo viên | trang Học sinh, mục Trò chơi nhiều người |

Các mô-đun đề bài gợi ý được gộp: SessionManager, RoomManager, MatchManager, PlayerRegistry, NetworkMetrics nằm trong `rt-server.js` (chúng dùng chung một bảng phiên); InputBuffer là `Input` trong `rt-match.js`; SnapshotManager, InterpolationBuffer là `SnapBuffer`; NetworkClock, ReconnectManager nằm trong `rt-client.js`.

## Vì sao WebSocket tự viết
Cùng cổng 47123 nên không phải mở thêm tường lửa. TCP giữ thứ tự, sự kiện không mất. Thêm gói `ws` sẽ phải đổi `package-lock.json` và làm hỏng `npm ci` trên GitHub Actions. Phần cần dùng chỉ khoảng 60 dòng và có kiểm thử khung chia mảnh, khung dài, khung sai.

## Các loại tin
| Loại | Ví dụ | Bảo đảm |
|---|---|---|
| Lệnh `c` / trả lời `r` | tạo phòng, mời, nộp màu | có mã, có trả lời, quá 6 giây thì báo |
| Điều khiển `i`, vị trí trên sân `b` | ga, lái, húc | 30 tin/giây (`b` 20), có số thứ tự; máy nghẽn thì bỏ |
| Ảnh chụp `s`, `bs` | vị trí, điểm | đua và phao 15 Hz, bóng 20 Hz; máy nghẽn quá 32 KB thì bỏ ảnh đó |
| Sự kiện `e`, `be` | húc, bàn thắng, về đích | không bỏ; nối lại **không** phát lại sự kiện cũ |
| Trạng thái `rm`, `ls`, `ro`, `ctl` | phòng, danh sách, quyền | gửi bản đầy đủ, nối lại là gửi lại |

Không dùng mã hoá chênh lệch (delta): ảnh chụp 8 xe khoảng 0,56 KB, đo 48 máy cả lớp mới 0,24 MB/s nên chưa đáng thêm phức tạp.

## Nhịp và đoán trước
- Luật chạy bước cố định 1/60 giây trên máy thầy cô (bóng 1/120). Máy đứng hình thì bỏ phần dư, không tua nhanh.
- Mỗi bước máy chủ dùng đúng **một** lệnh của mỗi em, nên gửi dồn không chạy nhanh hơn. Hàng lệnh tối đa 12.
- Xe và phao của em: đoán trước bằng cùng luật, có ảnh mới thì đặt lại rồi chạy lại các lệnh chưa được xác nhận; phần lệch trượt về trong khoảng 0,2 giây.
- Xe và phao bạn: nội suy trễ khoảng 100 ms, tự tăng tới 250 ms khi mạng rung. Hết ảnh thì đứng yên.
- Bóng: tính tiếp từ ảnh mới nhất, tối đa 250 ms.
- Quá 1,2 giây không có tin: dừng đoán và hiện "Đang chờ máy thầy cô".

## Quyền
- Danh tính lấy từ phiên đăng nhập. Bạn cùng lớp chỉ thấy mã công khai, không thấy tên đăng nhập. Mã phiên không đưa ra trang.
- Mọi lệnh kiểm tra cùng khoá trường + lớp. Tin tối đa 8 KB, 60 tin/giây, 4 lệnh/giây; sai nhiều thì ngắt.
- Lệnh của thầy cô không đi qua mạng: gọi thẳng trong tiến trình của ứng dụng giáo viên, sau `guard()`.
- Màu mẫu của Thi pha màu buộc phải gửi xuống máy để hiện, nên một em biết lập trình có thể đọc được số. Đây là giới hạn đã biết.

## Mất kết nối
| Tình huống | Điều xảy ra |
|---|---|
| Ngắt ngắn | giữ chỗ 30 giây, tự nối lại sau 0,2 đến 4 giây (tăng dần, có phần ngẫu nhiên) |
| Quá 30 giây | mất chỗ trong trận, bạn khác chơi tiếp |
| Tải lại trang | kết nối nằm ngoài trang nên còn nguyên, trang mở lại đúng trận |
| Máy thầy cô tắt hẳn | trận mất vì chỉ nằm trong bộ nhớ; học sinh được báo, không ai được cộng thưởng |
| Một tài khoản hai máy | máy vào sau được giữ, máy trước dừng và có nút "Chơi ở máy này" |
| Không có máy thầy cô | chơi một mình với bạn ảo như trước |

## Lùi lại bản cũ
Kênh mới là phần thêm vào. Bỏ dòng `this.server.on('upgrade', …)` trong `lan.js` thì học sinh thấy "Chưa nối máy thầy cô" và mọi trò trở về cách chơi của 2.15.
