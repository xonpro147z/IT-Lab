# Hiệu năng 2.23.0
Máy ảo 2 nhân, máy thầy cô và 48 máy giả lập chạy chung một máy tính.

| Việc | Kết quả |
|---|---|
| 48 máy cùng xin nội dung 45 câu, mỗi máy 10 lần | giữa 28 ms, 95% dưới 34 ms, chậm nhất 40 ms |
| Dung lượng một lần xin 45 câu | 46,7 KB |
| 48 máy nộp nhật ký tìm hiểu | 48/48 được ghi |
| Mở rồi đóng bài học 12 lần | không sót lớp phủ, không nạp trùng kiểu dáng |

Bài học, hoạt cảnh, thực hành chỉ tải khi em mở. Không máy học sinh nào gọi AI. Chạy lại: `node tools/class/load-help.js --n 48`.

Wi-Fi thật, máy 2 GB, FPS: **NOT TESTED**.

---
# Bản trước
# Hiệu năng phần giáo viên (2.22.0)
Đo trên máy ảo 2 nhân, không có card đồ hoạ. FPS, GPU, máy thật: **NOT TESTED**.

| Kho đề | Mở Đề ôn luyện | Mở ngân hàng câu hỏi | Tìm |
|---|---|---|---|
| 1.000 câu | 26 ms | 17 ms | 219 ms |
| 5.000 câu | 85 ms | 22 ms | 244 ms |
| 10.000 câu | 130 ms | 25 ms | 282 ms |

Lớp học trực tiếp, 48 máy giả lập trên cùng máy tính: lệnh tới máy trung vị 4 đến 5 ms, P95 8 đến 12 ms. Chuyển hoạt động 300 lần: bộ nhớ dùng 7,1 thành 7,6 MB. 60 máy và 1.000 lần: 7,8 MB. Chưa thấy rò rỉ trong phép thử ngắn này; chưa chạy nhiều giờ.

---
# Bản trước
# Hiệu năng (2.21.1-beta.1)
**FPS: NOT TESTED.** Máy kiểm thử không có card đồ hoạ nên không có con số nào về tốc độ khung hình.

## Khối lượng vẽ, 48 học sinh, 1366×768
| Trò | Mức hình | Lượt vẽ, máy em | Tam giác, máy em | Lượt vẽ, màn chiếu | Tam giác, màn chiếu |
|---|---|---|---|---|---|
| Bảng ô tri thức | Cao | 18 | 88.464 | 18 | 88.464 |
| Đường đua đỉnh núi | Cao | 97 | 211.448 | 195 | 307.330 |
| Bí mật két sắt | Cao | 106 | 211.420 | 190 | 302.186 |
| Đấu trường năng lượng | Cao | 52 | 149.416 | 154 | 230.732 |
| Bảng ô tri thức | Trung bình | 18 | 17.086 | 18 | 17.086 |
| Đường đua đỉnh núi | Trung bình | 60 | 55.298 | 107 | 72.978 |
| Bí mật két sắt | Trung bình | 62 | 53.980 | 103 | 72.222 |
| Đấu trường năng lượng | Trung bình | 54 | 66.776 | 92 | 65.948 |
| Bảng ô tri thức | Thấp | 18 | 14.926 | 18 | 14.926 |
| Đường đua đỉnh núi | Thấp | 58 | 53.918 | 66 | 53.462 |
| Bí mật két sắt | Thấp | 43 | 45.706 | 35 | 35.318 |
| Đấu trường năng lượng | Thấp | 46 | 58.950 | 64 | 48.592 |

Kéo co 1vs1 dùng sân Kéo co cũ với hai nhân vật, nhẹ hơn số đo của bản trước. Bảng 24 cặp trên máy thầy cô là hình phẳng, không vẽ 3D.

## Rò rỉ bộ nhớ
Dựng rồi huỷ lần lượt năm sân, 10 vòng: hình khối 66 rồi 66, ảnh 10 rồi 10, bộ nhớ JS 17.4 rồi 17.4 MB, không còn khung vẽ thừa.

## Đã làm
- Trò nào vào mới nạp mã trò đó (`import()`). Bộ 36 mô hình của năm trò nặng 1,5 MB, chỉ nạp khi vào một trong năm trò.
- Đảo, nhà, két, cây, học sinh ở xa, đạn, vòng chân: vẽ gộp. Một WebGLRenderer cho mọi trò. Ba mức hình tự chọn theo máy.
- Đấu trường: máy em hỏi máy thầy cô 5 lần mỗi giây, mỗi lần khoảng 9 KB. 48 em chừng 2 MB mỗi giây (tính ra, chưa đo trên Wi-Fi). **Nên dùng mạng dây hoặc Wi-Fi 5 GHz cho trò này.** Các trò khác hỏi 2 lần mỗi giây.

## Đo lại
```
node tools/ui-studio/serve.js
python3 tools/ui-studio/measure5.py 10
```
Đo FPS ở phòng máy: mở trò với "+10 học sinh ảo" bốn lần, trên máy em bấm F3, ghi số ở máy yếu nhất.

---
# Bản trước
# Hiệu năng (2.20.0-beta.1)
**FPS: NOT TESTED.** Máy kiểm thử không có card đồ hoạ. Chưa xác nhận mục tiêu 30 hình/giây ở máy yếu hay 60 hình/giây ở máy đủ sức. Thầy cô xem hướng dẫn đo ở cuối tài liệu.

## Số đo được: khối lượng vẽ, 48 học sinh, 1366×768, cảnh màn chiếu (đủ tên)
| Trò | Mức | Lượt vẽ | Tam giác |
|---|---|---|---|
| Rung chuông vàng | Cao | 219 | 293.182 |
| Đua xe | Cao | 34 | 202.016 |
| Kéo co | Cao | 247 | 388.360 |
| Rung chuông vàng | Trung bình | 132 | 70.420 |
| Đua xe | Trung bình | 34 | 107.116 |
| Kéo co | Trung bình | 143 | 99.308 |
| Rung chuông vàng | Thấp | 64 | 33.516 |
| Đua xe | Thấp | 34 | 84.030 |
| Kéo co | Thấp | 75 | 46.844 |
Mức do app tự chọn theo máy. Lượt vẽ gồm cả lượt đổ bóng. Màn hình học sinh nhẹ hơn vì chỉ hiện tên em.

## Đã làm
- Học sinh ở xa, xe, bánh xe, bục, khán giả: vẽ gộp (InstancedMesh). Pháo giấy, bụi, tia sáng dùng lại chỗ cũ, có giới hạn số lượng.
- Mô hình có ba mức chi tiết. Ba mức hình khác nhau ở số nhân vật thật, bóng đổ, cây, khán giả, độ nét màn LED.
- `autoRes` tự hạ độ nét khi máy tụt khung hình.
- Một `WebGLRenderer` cho mọi trò. Thế giới bên dưới ngừng vẽ khi sân thi che kín.
- Không tải gì từ Internet khi chơi. Bộ mô hình ba trò nặng 2,2 MB.

## Rò rỉ bộ nhớ
Dựng rồi huỷ lần lượt cả ba sân 20 vòng: hình khối 14 rồi 14, ảnh 3 rồi 3, shader 8 rồi 8, bộ nhớ JS 15.4 rồi 15.4 MB. Trong app thật, đổi Kéo co, Rung chuông vàng, Đua xe cá nhân, Đua xe đội hai vòng: bộ nhớ JS giữ ở 215 MB, số khung canvas không tăng.

**Lỗi tìm ra nhờ bài này:** chuyển thẳng từ Kéo co sang Rung chuông vàng làm mất hình sân, và mở lại một sân cùng cỡ thì hình bị kéo giãn. Cả hai đã sửa trong `minikit.js`, nên các trò nhỏ khác dùng chung cũng được sửa.

## Chạy lại
```
node tools/ui-studio/serve.js
python3 tools/ui-studio/measure.py 20
```
## Đo FPS ở phòng máy
Mở một trận với "+10 học sinh ảo" bốn lần, trên máy học sinh bấm F3 để hiện bảng đo, ghi số ở máy yếu nhất trong lúc hiện câu hỏi và lúc xe tăng tốc.
