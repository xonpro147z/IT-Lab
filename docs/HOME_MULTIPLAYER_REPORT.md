# Thăm nhà bạn 2.18
Mã: `rt-home.js` (máy thầy cô), `src/ic3/world/visit.js` (máy học sinh). Dùng lại kết nối 2.16, không cần Internet, không thêm máy chủ.

## Cách chơi
1. Mở **Nhà của em**, tab **Khách**, bấm **Mời** bên cạnh tên bạn.
2. Bạn bấm **Sang chơi**. Lời mời hết hạn sau 30 giây.
3. Hoặc bật **Mở cửa cho cả lớp** để bạn tự vào.

Chủ nhà có thể khoá cửa, mời một bạn hoặc tất cả về. Bạn bị mời về phải chờ 60 giây mới vào lại được.

## Ai làm được gì
| | Chủ nhà | Khách | Thầy cô |
|---|---|---|---|
| Dời đồ, mua đồ | Có | Không | |
| Vuốt thú, biểu cảm có sẵn, chụp ảnh | Có | Có (chủ tắt được chụp ảnh) | |
| Xem điểm, ví | Của mình | Không | |
| Khoá thăm nhà cả lớp | | | Có, trong thẻ Phòng chơi |

Không có ô nhập chữ, không voice chat. Tối đa 6 khách một nhà, chỉ bạn cùng lớp.

## Máy thầy cô kiểm tra
- Khách phải được mời hoặc nhà đang mở. Không nhận lời mời thay bạn khác được.
- Bố cục được lọc lại bằng đúng luật của máy học sinh, số món so với sổ Coin.
- Chỉ gửi mã món và toạ độ (cả nhà 90 món dưới 4 KB), không gửi mô hình.
- Vị trí khách gửi gộp 5 lần mỗi giây, chỉ khi có đổi.

## Khi rớt mạng
- Chủ rớt: khách ở lại chờ 20 giây, chủ nối lại thì chơi tiếp, không thì về đảo.
- Khách rớt: ra khỏi nhà, vào lại được.
- Thầy cô chuyển sang giờ học: mọi khách về đảo.

## Số đo (`npm run pets:stress`)
48 kết nối WebSocket riêng tới máy chủ ở tiến trình riêng, **tất cả trên một máy tính 2 nhân**. Không phải 48 máy thật.

| Việc | Kết quả |
|---|---|
| 12 nhà mở cùng lúc, 36 khách, từ lúc mời tới lúc thấy nhà | trung vị 17 ms, chậm nhất 30 ms |
| 12 nhà cùng đi lại 10 giây | CPU 5,9% một nhân, ra 36,5 KB/s, vào 18,2 KB/s |
| Lẫn vị trí giữa hai nhà | 0 |
| Mở và đóng nhà 100 lần | 100 lần đúng |
| Sau khi đóng hết | máy chủ không giữ lại nhà nào |

Khi đo tải phát hiện một lỗi: em bấm quá nhanh thì lệnh **đóng nhà** cũng bị chặn, nhà treo ở trạng thái mở. Đã sửa, rời và đóng nhà luôn được nhận.

## Đã thử bằng ứng dụng thật
Một máy thầy cô và hai máy học sinh chạy Electron: mời, nhận, đi lại thấy nhau, khách không có nút sửa, chủ thêm TV thì khách thấy ngay, biểu cảm, thầy cô khoá, tự vào nhà mở, mời về, chặn vào lại. Tất cả đúng.

**Chưa thử:** hai máy vật lý, Wi-Fi yếu, Windows.

Ảnh: `docs/thu-nha-2.18/home-visit.jpg`.
