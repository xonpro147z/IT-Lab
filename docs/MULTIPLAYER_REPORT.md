# Trò chơi nhiều người trong phòng máy (2.16)

## Có gì mới
| Bản | Nội dung | Báo cáo |
|---|---|---|
| 2.16.0 | kênh thời gian thực trên máy thầy cô, bóng đá chung | `NETWORK_ARCHITECTURE.md`, `FOOTBALL_REPORT.md` |
| 2.16.1 | Phao Lăn 2 đến 4 bạn, 3 hiệp, bạn ảo tuỳ chọn, rơi thì xem tiếp | bên dưới |
| 2.16.2 | Đường đua 2 đến 8 xe | `RACING_MULTIPLAYER_REPORT.md` |
| 2.16.3 | Thi pha màu cả lớp, 2 hoặc 4 đội | `RGB_MULTIPLAYER_REPORT.md` |
| 2.16.4 | sảnh, mời bạn, xem trận, rủ bạn, trang điều khiển của thầy cô | `CLASSROOM_CONTROL_REPORT.md` |
| 2.16.5 | thử tải, Network Debug Studio | `LOAD_TEST_REPORT.md` |

Vào từ Điện thoại đảo › **Chơi cùng bạn**, Nhà trò chơi, hoặc nút "Chơi cùng bạn" ở màn hướng dẫn của từng trò. Chơi một mình giữ nguyên.

## Phao Lăn
Máy thầy cô tính va chạm, rơi, điểm, sàn thu nhỏ. Đã kiểm thử 2 người + 2 bạn ảo, 3 + 1, 4 người, đủ 3 hiệp, chơi lại, mỗi trận một mã thưởng. Chạy thật với 4 ứng dụng Electron: bốn máy thấy cùng vị trí, cùng bảng điểm. Hai phao cuối rơi cùng lúc thì hoà hiệp, không ai được 3 điểm.

## Mời và rủ
- Chỉ mời được bạn cùng lớp đang có mặt. Mời lại cùng một bạn phải chờ 10 giây; bị từ chối thì 60 giây. Lời mời hết hạn sau 30 giây. Có nút chặn 10 phút.
- Rủ: chào, nhảy cùng, ngồi cùng, chụp ảnh chung, tới chỗ em. Bạn phải bấm Đồng ý; không ai bị kéo đi. Vẫy tay, đập tay, nhảy đôi, nắm tay, biểu cảm có từ trước nên giữ nguyên.
- Bạn lên cấp: hiện vòng sáng và một dòng chữ, mỗi em tối đa một lần trong 10 giây.
- Không có ô nhập chữ, không có thoại.

## Thưởng
Kết quả do máy thầy cô chốt, kèm mã trận và danh sách em được thưởng. Máy em ghi mã trận **trước** khi cộng XP, nên tải lại trang hay nối lại không cộng lần hai. Mức XP giữ như Nhà trò chơi (thắng 15, còn lại 8). Trận dừng sớm hoặc rời giữa chừng không được thưởng.

## Hình từ ứng dụng thật (`docs/mang-2.16/`)
`bong-da-hai-may.jpg` (chụp hai máy cách nhau vài giây), `dua-xe-bon-may.jpg`, `phao-lan-bon-may.jpg`, `pha-mau-doi.jpg`, `sanh-loi-moi-phong-cho.jpg`, `giao-vien.jpg`, `debug-studio.png`. Bốn ứng dụng chạy chung một máy không có GPU nên các khung hình không chụp cùng tích tắc. Không có video: ở tốc độ vẽ đó video sẽ giật và gây hiểu nhầm.

## Codex rà soát mã 2.15 và cách xử lý
| Ý kiến | Xử lý |
|---|---|
| Đóng giả bạn, lẫn hai trường, hộp thư lẫn lớp, hộp thư phình | đã sửa, có kiểm thử |
| Mất sự kiện khi mạng lỗi; quà nhận hai lần | đã sửa trong LAN: gửi lại, mỗi sự kiện có mã, bên nhận bỏ bản trùng |
| Thưởng lại ván bàn cờ cũ | đã sửa: nhớ mọi mã ván trong lượt chơi |
| Đăng xuất đúng lúc máy đang đăng nhập lại | đã sửa |
| Hai máy thầy cô giành nhau khi đã chọn địa chỉ bằng tay | đã sửa |
| Phòng câu hỏi: người lạ gửi lệnh đóng phòng | đã sửa: chỉ nhận từ chủ phòng |
| Lệch bóng | đã thay bằng bóng chung |
| Đảo không có máy thầy cô thì không xác thực | **còn đó**, cần tài khoản ở máy ngang hàng mới giải được |
| Chủ bàn Ma Sói giữ vai của cả bàn | **còn đó**: em mở bàn mà biết lập trình thì đọc được |
| Đấu nhanh, Kéo co: điểm tăng ngay khi trả lời đúng | **còn đó**, chưa đổi luật chơi |
| Máy làm chủ đảo ngang hàng bị đưa ra khi mất mạng | **còn đó** |

Antigravity hết hạn mức nên không tham gia; giao diện do Claude làm.
