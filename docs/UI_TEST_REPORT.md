# Kiểm thử 2.13.0-beta.1

Môi trường: Linux trên máy chủ, Chrome, **không có card đồ hoạ**, dữ liệu giả 12 đến 48 bạn. Không phải máy của trường.

## Vì sao ZIP 2.12 chỉ đạt 84/87
ZIP cập nhật chỉ chứa tệp thay đổi. `world.html`, `classkey.js` và `grade.js` khi đó không đổi nên không có trong ZIP, nhưng có đủ trong repository. Giải nén đè lên dự án thì chạy đủ. ZIP 2.13 kèm sẵn các tệp mà bài kiểm cần: giải nén riêng ZIP chạy đạt 95/95, giải nén đè lên dự án chạy đạt 143/143.

## Đã chạy

| Nội dung | Kết quả |
|---|---|
| Kiểm thử đơn vị | 143/143. Có 5 bài mới; 4 bài cũ sửa chỗ tìm chữ vì phần cài đặt chuyển sang tệp khác |
| Thao tác trên đảo: đi lại, mở và đóng từng nút, ô nhập, Tab, nhận thưởng ba lần liền, mặc thử, so, lưu, huỷ, tháo đồ, cài đặt, phím tắt, ẩn HUD | 59/59, chạy trên bản đã giải nén từ ZIP. Ở mức đồ hoạ cao, máy không có card nên quá chậm: bài kiểm lỡ mất màn chúc mừng 2,2 giây và chưa chạy hết |
| Mở và đóng cửa sổ 100 lần | Số phần tử không tăng quá ngưỡng 60, không còn cửa sổ sót |
| Đổi mức đồ hoạ | Tải lại đúng một lần; giả lập lần tải lỗi thì trả thiết lập cũ |
| Ôn luyện, sảnh Đấu trường | Mở, đóng, HUD trở lại |
| Mất mạng khi đang ở đảo (giả lập) | Hiện hộp kết nối lại |
| Đăng nhập (giả lập máy chủ) | Sai mật khẩu, đúng, đăng xuất, mất mạng rồi có lại |
| Giáo viên, Đang online với 48 em | 16/16. Lượt đầu 15/16 do dữ liệu giả trùng tên, sửa dữ liệu rồi chạy lại |
| Tràn ngang | 26 màn ở 1366 × 768, 1093 × 614 (Windows 125%) và 911 × 512 (150%), hai cỡ sau với tên rất dài, XP rất lớn, 48 bạn. Bốn màn chính ở 1024, 1280, 1440, 1920, 2560. Không màn nào tràn |

## Hiệu năng
Đo ở mức thấp, 48 bạn, đang đi. Đây là thời gian tính kiểu chữ và bố cục của trình duyệt cho mỗi khung hình, **không phải FPS**.

| | 2.12 | 2.13 |
|---|---|---|
| HUD hiện | 0,83 ms | 0,88 ms |
| HUD ẩn | 0,19 ms | gần 0 ms |
| Đứng yên, HUD hiện | 0,33 ms | gần 0 ms |
| Số phần tử trên trang | khoảng 2.280 | khoảng 1.210 |

Làm mới danh sách 48 em ở trang giáo viên: thường 11 ms, chậm nhất 18 ms.

## Chưa kiểm
- **NOT TESTED:** FPS thật trên máy trường, máy 2 GB, card đồ hoạ thật.
- **NOT TESTED:** bản cài Electron trên Windows, macOS, Linux; màn Retina.
- **NOT TESTED:** UniKey, EVKey và bộ gõ macOS thật. Chỉ mô phỏng sự kiện ghép chữ; bài kiểm phím Telex cũ vẫn đạt.
- **NOT TESTED:** 48 máy nối thật; đăng nhập, lớp học và phân quyền với Firebase thật. Mã phân quyền không đổi.
- **NOT TESTED:** chơi trọn một ván của từng trò; trình đọc màn hình.
- **BLOCKED:** Antigravity rà ảnh, vì hết hạn mức.

## Nên thử trên máy trường
1. Một máy yếu: vào đảo, mở Tủ đồ và Bản đồ, đi lại khi bật Telex.
2. Máy thầy cô: mở Học sinh, Đang online khi có vài em vào.
3. Cài đặt, Đồ hoạ, Tự động, Áp dụng.
