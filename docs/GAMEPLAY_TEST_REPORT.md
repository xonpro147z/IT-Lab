# Báo cáo kiểm thử 2.14.0-beta.1

Môi trường: Chrome không giao diện trên Linux, 2 nhân CPU, **không có card đồ hoạ** (SwiftShader). Vì vậy không có số FPS nào trong báo cáo này. Tài khoản, bạn bè và máy giáo viên là dữ liệu giả.

- **Chạy thật**: chạy trong game đang mở bằng trình duyệt.
- **Mô phỏng**: chạy luật trong Node, hoặc cho máy tự lái, tự bấm thay người.

## Kiểm thử tự động
`node --test test/unit/*.test.js`: 154 bài, đạt 154. Giải nén riêng tệp ZIP rồi chạy: đạt 106 bài có trong gói. Không xoá hay tắt bài nào. Ba bài cũ được cập nhật theo tệp mới (thêm bộ mô hình `park`, nơi đặt phần tắt ánh xạ tông, số biểu tượng).

11 bài mới (10 bài trong `mini214.test.js`, 1 bài cờ vua): đua xe ở 30, 60, 144 khung hình cho cùng quãng đường; lái ẩu không ra khỏi rào; lời nhắc pha màu; đồng hạng; bóng vào lưới đúng một bàn; bóng bật cột, vọt xà, 200 cú sút ngẫu nhiên không ra khỏi sân; tỉ lệ cá giữ nguyên; bản nhẹ của xe, tốc độ và cấp mở khoá giữ nguyên; không tạo bộ vẽ mới; phân biệt lỗi đồ hoạ với tải lại; phong cấp và hoà do lặp thế ở cờ vua.

## Chơi trọn ván

| Trò | Cách kiểm | Kết quả |
|---|---|---|
| Đường đua, 3 vòng tới bảng kết quả | Chạy thật, máy tự lái, ở 5 mức đồ hoạ và máy 2 GB giả lập | Đạt. Có ván thắng và ván thua, XP đúng 15 và 8 |
| Phao Lăn, 3 hiệp tới xếp hạng | như trên | Đạt. Có ván nhất, ba và tư |
| Chơi lại, rời giữa ván, không cộng XP hai lần, trả lại điều khiển và vị trí | như trên | Đạt |
| Phòng RGB: mở, pha, chấm | Chạy thật | Đạt |
| Bài Màu, Cờ vua, Tỉ phú Đảo, Ma Sói tới kết quả | Chạy thật, tua nhanh đồng hồ để bạn ảo và lượt hết giờ tự đi | Đạt. Thưởng đúng một lần, chơi ván nữa, rời bàn |
| Luật trò bàn | Mô phỏng 200 ván Bài Màu, 200 ván Tỉ phú, mọi cỡ làng Ma Sói, bảng perft cờ vua | Đạt |
| Câu cá: ném, chờ, cắn, kéo, nhận, tiếp tục, để lỡ, đứng dậy giữa chừng | Chạy thật | Đạt |
| Bóng đá: chạm bóng bắt đầu, ghi bàn, bóng về giữa sân, hết giờ có kết quả | Chạy thật, đặt sẵn vị trí bóng | Đạt |
| Ném rổ: vào rổ, chuỗi, thoát | Chạy thật | Đạt |
| Lên xe, bẻ lái, nghiêng, phanh, xuống xe | Chạy thật với xe đạp | Đạt |

## Màu của Phòng RGB
Đọc điểm ảnh ở giữa vùng chồng ba đèn trên ảnh chụp: `#FF0000`, `#00FF00`, `#0000FF`, `#FFFFFF`, `#000000`, `#FFFF00`, `#00FFFF`, `#FF00FF`, thêm `#FF8833` và `#112244`. Cả mười khớp từng đơn vị ở màn 3D, ô màu và chữ HEX.

## Vòng đời và bộ nhớ
Mở, chơi, đóng mỗi trò 20 lần, rồi đổi trò ngẫu nhiên 100 lần (đua, Phao Lăn, pha màu, bốn trò bàn, câu cá, ném rổ, lên xuống xe).

| Đại lượng | Kết quả |
|---|---|
| Bộ vẽ của trò 3D | Luôn 22 hình, 1 ảnh, 12 chương trình sau mỗi lần đóng |
| Ngữ cảnh WebGL | 3 từ đầu tới cuối |
| Trình nghe sự kiện, hẹn giờ, âm thanh | 24, 7, 1, không đổi |
| Thẻ canvas, lớp phủ còn sót | 2, 0 |
| Bộ nhớ JS | 243–328 MB, không tăng dần |
| Hình của đảo | Tăng từ 730 lên 843 trong khoảng 260 lần đổi. Riêng câu cá lặp 40 lần thì đứng yên ở 755; phần tăng xuất hiện khi nhân vật bị đưa sang khu khác và đảo nạp thêm cảnh. Em chưa chạy đủ lâu để thấy mức trần |

Phòng tranh và Nhà của em đã chuyển sang dùng chung bộ vẽ: mở đóng 20 lần, số hình, ảnh, chương trình không đổi. Kéo co 3D lặp 7 lần, đứng yên ở khoảng 60 hình.

## Nhập liệu và gián đoạn (chạy thật)
- WASD, mũi tên, Space, Enter, Esc. Phím kiểu bộ gõ tiếng Việt (mã 229): xe vẫn chạy.
- Mất tiêu điểm cửa sổ: nhân vật dừng, trò 3D tự tạm dừng.
- Mất mạng giữa cuộc đua: trò tạm dừng, có bảng báo; nối lại thì ván còn nguyên, đảo vẫn khoá, nhân vật không chạy ngầm. Bản 2.13 mở khoá đảo ở bước này; đã sửa.
- Đóng trò khi đang tải: không còn lớp phủ, điều khiển trả lại đúng.

## Màn hình và chế độ
- 1366×768: mọi trò. 1920×1080: đua, Phao Lăn, Phòng RGB.
- Giảm chuyển động: đua và Phao Lăn chơi trọn ván.
- Nhân vật mới, Biển mới, Ánh sáng mới bật và tắt: đi qua năm mức đồ hoạ.

## NOT TESTED
- FPS và độ mượt trên máy có card đồ hoạ, máy học sinh thật.
- 48 máy kết nối thật. Con số 48 trong báo cáo là 48 bạn giả trong một trình duyệt.
- Hai máy thật chơi chung một bàn sau khi đổi hình. Luật và dữ liệu gửi đi có kiểm thử tự động, còn hai cửa sổ thật thì chưa.
- Màn hình cảm ứng, trackpad, tay cầm.
- Bản cài đặt Windows, macOS, Linux; bản Electron chạy thật.
- Âm thanh: chỉ kiểm là không báo lỗi, chưa nghe.
- Trò cổ điển ở phòng máy, Đoàn tàu, Chặn Zombie: chỉ mở lên và rà mã, chưa chơi trọn ván ở bản này.
