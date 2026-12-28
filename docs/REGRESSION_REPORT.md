# Kiểm tra lại sau 2.16
## Kiểm thử tự động
`node --test test/unit/*.test.js`: 200 đạt, 0 lỗi (2.15 có 167; không xoá, không tắt bài nào). Mới: `rt.test.js` (27, dùng WebSocket thật), `rtlogic.test.js` (6).

## Chạy thật bằng Electron 33 trên Linux
| Việc | Kết quả |
|---|---|
| Đăng nhập, vào đảo, thấy bạn | đạt, 2 và 4 máy |
| Mời, đồng ý, sẵn sàng, bạn ảo, bắt đầu, về phòng, chơi tiếp, rời phòng | đạt |
| Phao Lăn 2 người + máy hết 3 hiệp, thưởng một lần | đạt |
| Đua 2 người + 2 máy; 4 người (đoạn đầu trận) | đạt |
| Phao Lăn 4 người (đoạn đầu trận) | đạt |
| Bóng đá 2 người: ghi bàn, hết giờ, thưởng | đạt |
| Thi pha màu 2 đội, 3 câu | đạt |
| Xem trận, thôi xem | đạt, 1 máy |
| Ngắt gói tin 1, 5, 12 giây giữa cuộc đua | đạt |
| Tải lại trang giữa cuộc đua | đạt, vào lại đúng xe |
| Tắt hẳn ứng dụng giáo viên rồi mở lại | đạt, báo trận dừng, tự nối trong 3 đến 7 giây sau khi mở |
| Tạm dừng, kết thúc sớm, Giờ học, Chơi tự do | đạt |
| Một mình khi không có máy thầy cô | Phao Lăn chơi hết trận; Đua và Pha màu mở được, chạy tiếp bằng kiểm thử luật |
| Chào, rủ nhảy cùng | đạt |
| Mở bằng trình duyệt thường, không có ứng dụng | ba trò một mình chạy được, sảnh báo chưa nối, bóng đá với bạn máy như trước |

## Lỗi tìm ra trong lúc chạy thật và đã sửa
- Thi pha màu không mở được vì trùng tên biến.
- Bảng "Trận vừa rồi" ghép sai tên khi có bạn rời phòng.
- Người rời phòng cuối cùng không được báo là đã ra.
- Hộp thoại rủ bạn nằm dưới lớp sảnh.
- Rủ bạn ngay sau khi chào bị bắt chờ.
- **Lỗi có từ 2.13:** nhãn tên bị che lại phình thành tấm tối lớn che màn hình trong chốc lát, do trùng tên lớp CSS `cov` với bìa sách.
- Mất mạng hơn 10 giây rồi nối lại: các bạn không thấy em tới 20 giây.

## NOT TESTED
- Windows, macOS, bộ cài đã đóng gói; máy vật lý khác nhau; Wi-Fi thật.
- 48 máy thật; FPS trên GPU.
- Cảm ứng trong trận nhiều người; ngồi cùng, chụp ảnh chung, tới chỗ em, hiệu ứng lên cấp giữa hai máy thật.
- Bóng đá 6 đấu 6 bằng ứng dụng thật (chỉ có máy mô phỏng); đua 8 ứng dụng thật.
- Đổi lớp, đổi tài khoản giữa trận bằng ứng dụng thật.
- Firebase: không đổi luật, không gọi tới máy chủ thật.

