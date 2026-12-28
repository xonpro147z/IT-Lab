# Kiểm tra đường mạng trước 2.16 (đọc mã bản 2.15.0-beta.1)

## 1. Ai giữ trạng thái gì
| Phần | Trạng thái chính nằm ở | Kênh | Nhịp | Ghi chú |
|---|---|---|---|---|
| Đảo trong phòng máy | `lan.js` `TeacherServer.worldSync`, bộ nhớ máy thầy cô | HTTP `/api/world`, cổng 47123 | mỗi máy hỏi 4 lần/giây, kết nối mới mỗi lần | trả lại toàn bộ bạn cùng lớp, ngoại hình chỉ gửi khi đổi |
| Đảo không có máy thầy cô | một máy học sinh do cả nhóm bầu (`peer.js`), cổng 47125, UDP 47126 | HTTP | 4 lần/giây | không xác thực |
| Đảo qua Internet | Firebase (`cloud.js`) | REST | 1 lần/giây | tối đa 12 bạn mỗi đảo, giữ nguyên |
| Đấu trường câu hỏi | `lan.js` `arena*` | HTTP | hỏi định kỳ | máy chủ chấm điểm, không đổi trong 2.16 |
| Bàn cờ, Bài Màu, Tỉ phú, Ma Sói | máy của học sinh mở bàn (`tables.js`) | trạng thái nằm trong tin `/api/world` | 4 lần/giây | phần bí mật gửi riêng từng em; không đổi trong 2.16 |
| Bóng đá | **từng máy tự tính riêng** (`ballgame.js`) | không gửi | | hai bạn thấy hai quả bóng khác nhau |
| Đường đua, Phao Lăn, Pha màu | máy của em, bạn ảo | không gửi | | chỉ chơi một mình |
| XP, tiến độ | hồ sơ trên máy em, đẩy lên Firebase khi có mạng | | | máy chủ không giữ sổ XP |

## 2. Xác thực và nhận diện lớp
- `/api/login` cấp phiên (24 ký tự, 12 giờ). `sesOf` đọc tên, lớp, khoá trường + lớp từ phiên.
- Máy thầy cô **chưa nhập tài khoản nào** thì không bắt buộc phiên.
- Tìm máy thầy cô bằng UDP 47124 mỗi 2 giây; mất tín hiệu quá 20 giây mới coi là mất.

## 3. Giới hạn sẵn có
Tin `/api/world` tối đa 30 KB, 10 sự kiện mỗi lần, hộp thư 20 sự kiện trong 15 giây, bạn im 10 giây thì biến mất. Firebase: trạng thái dưới 1500 ký tự, ngoại hình dưới 2000, sự kiện dưới 600, 5 sự kiện mỗi lần.

## 4. Đo hiện trạng (máy mô phỏng trên một máy 2 nhân, `/api/world`)
| Số máy | Yêu cầu/giây | Vào | Ra | P50 / P95 |
|---|---|---|---|---|
| 48 | 192 | khoảng 0,24 MB/s | 1,39 MB/s | 0,6 / 1,5 ms |
| 60 | 238 | khoảng 0,35 MB/s | 2,15 MB/s | 0,5 / 1,0 ms |

Mức này ổn nên 2.16 **giữ nguyên** kênh đảo, không tăng cả thế giới lên 15 đến 20 lần/giây.

## 5. Chỗ dễ lệch, dễ hỏng
| Mức | Vấn đề | Xử lý trong 2.16 |
|---|---|---|
| Nặng | Bóng, tỉ số khác nhau ở mỗi máy | Máy thầy cô tính, xem `FOOTBALL_REPORT.md` |
| Nặng | `/api/world` nhận mã và tên người gửi do máy học sinh khai: đóng giả được bạn khác | Đã sửa: tên lấy từ phiên, mã đang thuộc tài khoản khác thì từ chối |
| Nặng | Phòng đảo chia theo tên lớp, hai trường cùng có "7A" thì thấy nhau | Đã sửa: chia theo khoá trường + lớp |
| Vừa | Hộp thư chỉ theo mã người nhận: lẫn lớp, và thư gửi cho bạn đã rời nằm lại mãi | Đã sửa: khoá theo lớp, dọn mỗi 30 giây |
| Vừa | 4 Hz không đủ cho bóng và xe | Kênh riêng 15 đến 20 Hz, chỉ gửi cho người trong trận hoặc trên sân |
| Vừa | Không có số thứ tự, giờ máy chủ, bộ đệm nội suy | Có trong kênh mới |
| Nhẹ | Bàn cờ do máy chủ bàn giữ: chủ bàn tắt máy là mất bàn | Chưa đổi, ghi lại để biết |
| Nhẹ | XP do máy em cộng | Kết quả trận do máy thầy cô chốt; số XP vẫn cộng ở máy em như trước |

## 6. Kiến trúc trước và sau
```
Trước                                     2.16
HS ─HTTP 4 Hz─> máy GV (đảo)              HS ─HTTP 4 Hz─> máy GV (đảo, giữ nguyên)
HS: bóng riêng, xe riêng, phao riêng      HS ─WebSocket /rt, cùng cổng 47123─> máy GV
HS ─(không có GV)─> máy bạn / Firebase        phòng, lời mời, quyền thầy cô, bóng, phao, xe, pha màu
                                          HS ─(không có GV)─> như trước; phần chơi chung báo rõ là chưa nối
```

## 7. Ai rà soát
Codex và Antigravity được giao việc lúc bắt đầu, nhưng máy của thầy cô mất kết nối trước khi lấy được kết quả, nên **không có ý kiến nào của hai công cụ này trong bản 2.16**. Bảng ở mục 5 là do Claude đọc mã.
