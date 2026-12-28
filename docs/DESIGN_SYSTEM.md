# Hệ thống thiết kế "Mai Rùa"

Mã thật: `src/ic3/world/game.css` (biến và thành phần), `uikit.js` (cửa sổ, chú thích, chúc mừng), `ci.js` (biểu tượng). Xem trực tiếp: `node tools/ui-studio/serve.js`, mở http://127.0.0.1:8790, chọn Thành phần.

## Ý tưởng
Đảo nằm trên lưng Rùa Đồng, nên dấu riêng là **vành mai rùa** `.g-ring`: 12 tấm sáng dần theo XP. Vành này lặp lại ở bản đồ nhỏ và màn chờ. Các phần còn lại giữ phẳng, dày, dễ bấm.

## Ba hướng đã dựng thử
Chấm theo thang 5, do Claude tự đánh giá trên bản dựng HTML; phần che màn hình là số đo ở 1366 × 768.

| | A. Mai Rùa | B. Kẹo Dẻo | C. Sổ Tay |
|---|---|---|---|
| Thẩm mỹ | 5 | 4 | 4 |
| Dễ đọc | 4 | 3 | 5 |
| Hợp thế giới IT Island | 5 | 3 | 4 |
| Cảm giác bấm | 4 | 5 | 3 |
| Che màn hình | 12,5% | 15,3% | 11,8% |
| Nhẹ máy | 4 | 3 | 5 |
| Dễ mở rộng | 5 | 3 | 4 |

Chọn A, lấy thêm độ gọn của C (chỉ một nhiệm vụ theo dõi) và cảm giác nút lún của B. Ảnh: `concept-A.jpg`, `concept-B.jpg`, `concept-C.jpg`. Đây là bản dựng thử, không phải ảnh sản phẩm.

## Biến chính

| Nhóm | Biến | Dùng khi |
|---|---|---|
| Khung | `--g-frame #0d3f45` | Viền, ô nổi trên cảnh |
| Mặt giấy | `--g-surface #fffaf0`, `--g-raise`, `--g-sunk` | Cửa sổ, thẻ, ô lõm |
| Hành động | `--g-sun #ffc53d` | Mỗi màn chỉ một việc chính |
| Đang chọn | `--g-lagoon #0b7f76` | Thẻ, công tắc, nút phụ |
| Cần chú ý | `--g-coral #c93b28` | Số đếm, cảnh báo |
| Chữ | `--g-display` Grandstander, `--sf` Nunito | Tiêu đề, nội dung |
| Cỡ chữ | 12,5 / 14 / 16 / 20 / 27 px | |
| Khoảng cách | 4 / 8 / 12 / 16 / 24 px | |
| Bo góc | 10 / 16 / 28 px | Nút nhỏ / thẻ / cửa sổ |

## Chuyển động

| Biến | Thời gian | Dùng |
|---|---|---|
| `--g-press` | 90 ms | Nút lún xuống |
| `--g-hover` | 130 ms | Rê chuột |
| `--g-tip` | 150 ms | Chú thích |
| `--g-open` | 210 ms | Mở cửa sổ |
| `--g-page` | 240 ms | Đổi trang |

Chúc mừng dài 2,2 giây, bấm đâu cũng bỏ qua được. Máy yếu, mục Giảm chuyển động hoặc cài đặt của hệ điều hành đều tắt hiệu ứng.

## Lớp hiển thị
Nhãn 10, HUD 20, nhắc phím 25, bảng Thêm 32, tin thầy cô 35, cửa sổ 40, tin nhanh 60, chú thích 80, màn chờ 90.

## Quy tắc cửa sổ
- Dùng `modal(html, lớp)` hoặc phần tử `.ov`; `watchOv()` tự gắn vai trò hộp thoại, giữ Tab bên trong và trả vị trí bàn phím.
- Esc đóng lớp trên cùng, kể cả khi đang ở ô nhập.
- Đang gõ thì mọi phím tắt và phím đi lại đứng yên.
- Có cửa sổ mở thì tin nhanh xuống cạnh dưới, mỗi lúc một tin.

## Thêm biểu tượng
1. Vẽ hình phẳng khung 48 trong `CI` của `src/ic3/world/ci.js`.
2. Chạy `python3 tools/icons-clay.py`. Công cụ dựng khối, chiếu một nguồn sáng chung và ghép lại `src/ui/icons.webp`.
3. Gọi `ico('tên', 32)`.

## Trang giáo viên
Giữ bộ màu và phông riêng (`teacher-ui.css`, Be Vietnam) vì cần đọc bảng nhiều hơn chơi. Trạng thái học sinh có cả hình lẫn chữ, không chỉ dựa vào màu.
