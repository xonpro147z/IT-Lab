# Hình ảnh ba trò thi (2.20.0-beta.1, 27/12/2026)
Ảnh chụp từ app thật nằm ở `docs/screenshots-2.20/`. Không có ảnh concept hay mockup nào trong thư mục đó. Học sinh trong ảnh là hai tài khoản thử và "học sinh ảo" của nút +10.

## Hướng mỹ thuật
Low-poly nắn tròn, tự dựng bằng Blender. Hoạ tiết riêng là **vảy mai rùa sáu cạnh**: nền sân, bục, khung màn LED, khán đài và bãi cỏ đều dùng. Bảng màu chung: `#0d3f45`, `#fffaf0`, `#ffc53d`, `#0b7f76`, `#e2604a`. Khung giao diện là khối đặc có viền và bóng cứng, không blur.
Không dùng mô hình hay hoạ tiết của trò chơi khác.

| Trò | Sân | Có gì |
|---|---|---|
| Rung chuông vàng | Sân khấu trên đảo | Chuông vàng có quả lắc, giàn son, màn LED hiện câu hỏi, 48 bục đánh số (80 bục khi lớp đông hơn 48), hai khán đài 96 chỗ, sân cứu trợ, bục vinh danh, đèn rọi |
| Đua xe kiến thức | Vịnh Tri Thức | Đường vòng quanh mai rùa lớn, cổng xuất phát và đích, đạo cụ sách, bút chì, quả địa cầu, khán đài, 48 xe, bản đồ nhỏ |
| Kéo co | Hội kéo co | Đường cát, thảm hai đội, dây xoắn có nơ, vạch thắng có cọc cờ, trống, khán giả mặc màu đội |

Nhân vật của em là hình thật em đã chọn. Các bạn đứng xa được vẽ gộp với đúng màu da, tóc, áo. Máy yếu có ít nhân vật thật hơn.

## Hiệu ứng dùng chung
| Yêu cầu | Nằm ở đâu |
|---|---|
| Countdown, Correct, Wrong, Streak, Victory, Defeat | `src/ic3/world/gamefx.js` |
| XP Reward, Coin Reward | `rewards()` trong `gamefx.js`; Coin vẫn do sổ Coin báo như cũ |
| Combo | Chính là chuỗi đúng liên tiếp, không làm hai tên cho một thứ |
| Level Up | Dùng lại hiệu ứng lên cấp sẵn có của đảo |
| Confetti trong sân, Camera Transition, Podium, đèn | `src/ic3/world/showkit.js` |
| Spectator Mode | Khán đài của Rung chuông vàng, em vẫn trả lời để chờ cứu trợ |

**Giảm chuyển động:** tuỳ chọn sẵn có trong cài đặt, thêm nút "Bớt hiệu ứng" trên máy thầy cô. Khi bật: máy quay cắt thẳng, không rung, không tia sáng, pháo giấy ít hẳn.

## Mười ba trạng thái Rung chuông vàng
Mời lớp (01), vào sân (02), giới thiệu sân và đếm ngược (03), hiện câu và chọn (04), đã chốt (05), đáp án (10), đúng (07), sai (08), về khán đài (09), cứu trợ (11, 12), lên rung chuông (13), thưởng và vinh danh (14, 15). Số trong ngoặc là số ảnh `bell-xx`.

## Sửa mô hình
`python3 tools/blender-architecture/build.py show`, nguồn là `tools/blender-architecture/show.py`. Xem nhanh bằng `node tools/ui-studio/serve.js` rồi mở `tools/ui-studio/show.html?mode=bell|race|tug`. Trang này chỉ dành cho người phát triển, không nằm trong app.
