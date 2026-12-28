# Báo cáo ánh sáng, vật liệu, màu – IT Island 2.12.0-beta.1

Ngày 26/12/2026. Sơ đồ chuỗi dựng hình: `docs/RENDER_PIPELINE.md`. Ảnh: `docs/anh-2.12.0/`.

## Kết quả ngắn
- Một công tắc, mặc định tắt: **Ánh sáng và màu mới**. Tắt đi là về đúng cách vẽ của 2.11.
- Thay đổi thấy rõ nhất: mặt nhân vật sáng rõ khi ngược nắng và ban đêm; đêm có màu ấm của đèn thay vì phủ xám xanh; trong nhà có đèn trần và nắng qua cửa sổ.
- **Nặng hơn bản cũ.** Trên máy thử không có card đồ hoạ, thời gian vẽ tăng 0–16% ở mức Đẹp và 10–45% ở máy yếu, nặng nhất là ban đêm và trong lớp. Hãy thử trên máy trường trước khi bật cho cả lớp.
- Không thêm đèn thật, không thêm lượt vẽ toàn màn hình, không thêm vùng đệm.
- Chưa thử trên máy thật, Electron đã đóng gói, LAN thật.

## Bật, tắt, hoàn tác
- **Bật:** Cài đặt trên đảo → *Ánh sáng và màu mới*. Đảo tải lại ở đúng chỗ đang đứng.
- **Tắt:** bỏ chọn ở cùng chỗ.
- **Bỏ hẳn bản cập nhật:** `git checkout` về 2.11.0-beta.1. Không có dữ liệu học sinh nào đổi dạng.
- Máy 2 GB hoặc 2 nhân luôn dùng ánh sáng cũ, kể cả khi đã chọn.

## Các nhận định trong đề bài, kiểm lại bằng số đo
Đo trên ảnh chụp 2.11, cùng góc với ảnh 2.12. Độ sáng từ 0 (đen) đến 1 (trắng).

| Nhận định | Kết quả kiểm |
|---|---|
| Ảnh bị “washed out” | Đúng, nhưng không phải do cháy sáng: 0% điểm ảnh cháy. Vùng tối bị nâng (1% tối nhất ở mức 0,10–0,26 tại phần lớn cảnh) và vùng sáng bị ép vào khoảng 0,85–0,92 |
| Cỏ xanh gắt | Đúng. Cỏ là phần tươi nhất trong khung |
| Nhân vật tối, xám ban đêm và khi ngược sáng | Đúng. Không có ánh sáng bù; đèn đường chỉ là hình vẽ phát sáng, không rọi vào ai |
| Trong nhà sáng như ngoài trời | Đúng. Mái được ẩn để nhìn vào nên nắng chiếu thẳng xuống |
| Quầng sáng tràn lan | Đúng một phần: áo trắng dưới nắng vượt ngưỡng cũ (1,22 so với 1,05); quầng quanh đèn là tấm ảnh quá sáng |
| Bóng đổ rời chân | Đúng, lệch khoảng 8 cm |
| Vật liệu giống nhựa | Đúng một phần: mọi chất liệu dùng gần như cùng một độ bóng |
| Sai không gian màu | Không thấy ở bầu trời mới. Vòm trời cũ lệch nhẹ ở máy không có hậu kỳ, giữ nguyên |

Lỗi tìm thêm: tường và lá sát camera làm **cả màn hình nổi chấm li ti** (có từ 2.10). Đã sửa cho cả khi tắt công tắc.

## Đã làm
| Phần | Nội dung |
|---|---|
| Nắng | Hướng nắng đi theo giờ, mỗi 6 phút một nấc để bóng không bò. Mặt trời thấp thì bóng dài hơn |
| Ánh sáng trời | Lấy màu bầu trời lúc đó; phần hắt từ đất đổi theo cỏ, cát hoặc tuyết |
| Đèn đêm | Mọi đèn đường gộp vào một ảnh nhìn từ trên xuống. Thêm bao nhiêu đèn cũng không tốn thêm khi vẽ |
| Trong nhà | Dãy đèn trần, sáng cạnh cửa sổ, vệt nắng qua ô cửa. Vào ra chuyển dần khoảng nửa giây |
| Nhân vật | Da, tóc, vải có cách bắt sáng riêng; bù sáng khuôn mặt, viền sáng nhẹ. Tính trong shader nên 48 bạn không thêm nguồn sáng nào |
| Vật liệu | 16 nhóm chất liệu có độ bóng riêng; kim loại, kính, nền ướt phản chiếu màu trời |
| Bóng đổ, bóng khe kẽ | Bóng sát chân; lớp khe kẽ chỉ làm tối chỗ không có nắng, không còn viền bẩn |
| Quầng sáng | Chỉ nguồn sáng thật mới có; áo trắng, cát, mây không còn phát quang |
| Xa gần | Xa thì nhạt màu trước rồi mới hoà chân trời. Nhìn từ trên cao thì bỏ lớp này |
| Độ nét | Tăng nét có chặn nên không viền trắng; khử răng cưa nhẹ khi máy tắt khử răng cưa phần cứng |

## Chọn đường nén sáng
So năm cách trên cùng ba cảnh, cùng góc (công cụ còn trong Visual Studio để xem lại):

| Cách | Nhận xét |
|---|---|
| Đang dùng ở 2.11 | Vùng tối bị nâng, ảnh như phủ sữa |
| ACES | Đậm, nhưng ngả cam và mất màu ở vùng sáng |
| AgX | Dịu, nhưng quá nhạt cho trò chơi thiếu nhi |
| **Khronos Neutral (chọn)** | Giữ đúng sắc độ của đồng phục, biển hiệu, nút màu; vùng tối thật sự tối; tính nhẹ |
| Tự viết | Gần Neutral nhưng da và cỏ gắt hơn, không đáng giữ riêng |

Máy có hậu kỳ và máy không có hậu kỳ dùng cùng một đường. Mỗi điểm ảnh chỉ qua đường nén một lần.

## Sáu bộ màu
Tự nhiên (mặc định), Ấm cúng, Nhiệt đới, Điện ảnh, Phấn nhẹ, Mốc trung tính. Xem `color-presets.jpg`. Chỉ người phát triển đổi được, trong Visual Studio; học sinh thấy bộ mặc định.

Bộ màu không đụng tới giao diện, câu hỏi, đáp án vì những phần đó không đi qua cảnh 3D. **Phòng pha Ánh sáng:** ảnh chụp lúc đang chơi giống hệt 2.11 ở từng điểm ảnh.

## Số đo trước và sau
| Cảnh | 1% tối nhất | Tương phản | Độ tươi |
|---|---|---|---|
| Quảng trường ngày | 0,177 → 0,100 | 0,193 → 0,218 | 0,464 → 0,470 |
| Quảng trường đêm | 0,197 → 0,156 | 0,142 → 0,179 | 0,305 → 0,493 |
| Lớp học | 0,259 → 0,120 | 0,132 → 0,175 | 0,305 → 0,341 |
| Ngược sáng | 0,117 → 0,117 | 0,196 → 0,189 | 0,438 → 0,410 |
| Mưa | 0,120 → 0,093 | 0,203 → 0,202 | 0,354 → 0,439 |
| 48 nhân vật | 0,123 → 0,062 | 0,188 → 0,207 | 0,514 → 0,459 |

Điểm ảnh cháy trắng: 0% ở mọi cảnh. Mất chi tiết vùng tối: cao nhất 0,8% (phòng máy, do màn hình đen).

## Đo tải
Cùng máy, cùng góc, đều bật nhân vật, môi trường, kiến trúc, nước và trời mới; chỉ khác ánh sáng. Số người là **nhân vật mô phỏng trong một máy**, không phải máy nối thật. Cột thời gian đo trên máy **không có card đồ hoạ** (Chrome vẽ bằng CPU, 1366×768), chỉ để so cũ với mới, **không suy ra được khung hình/giây**. Hai lần đo cùng một bản có thể lệch tới 30%.

**Mức Đẹp, 1 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Vẽ bằng CPU, cũ → mới | Chênh |
|---|---|---|---|---|
| Quảng trường, ngày | 249 → 266 | 827.683 → 848.948 | 1226 → 1217 ms | -1% |
| Quảng trường, đêm | 287 → 290 | 963.691 → 977.921 | 1718 → 1819 ms | +6% |
| Lớp học | 160 → 166 | 679.481 → 673.252 | 1516 → 1678 ms | +11% |
| Bãi biển | 90 → 93 | 396.507 → 430.619 | 699 → 735 ms | +5% |
| Quảng trường, mưa | 385 → 393 | 1.741.601 → 1.780.627 | 1720 → 1924 ms | +12% |

Hình, ảnh vân, shader trong bộ nhớ: 905/121/98 → 923/124/98.

**Mức Đẹp, 15 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Vẽ bằng CPU, cũ → mới | Chênh |
|---|---|---|---|---|
| Quảng trường, ngày | 286 → 301 | 901.403 → 925.436 | 1262 → 1273 ms | +1% |
| Quảng trường, đêm | 312 → 311 | 1.111.598 → 1.138.726 | 1735 → 1924 ms | +11% |
| Lớp học | 177 → 172 | 701.907 → 689.095 | 1490 → 1673 ms | +12% |
| Bãi biển | 89 → 93 | 391.587 → 430.619 | 684 → 719 ms | +5% |
| Quảng trường, mưa | 408 → 416 | 1.932.007 → 1.986.229 | 1721 → 1939 ms | +13% |

Hình, ảnh vân, shader trong bộ nhớ: 969/165/98 → 973/166/100.

**Mức Đẹp, 30 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Vẽ bằng CPU, cũ → mới | Chênh |
|---|---|---|---|---|
| Quảng trường, ngày | 321 → 332 | 966.759 → 945.068 | 1311 → 1288 ms | -2% |
| Quảng trường, đêm | 326 → 325 | 1.194.805 → 1.189.470 | 1776 → 1989 ms | +12% |
| Lớp học | 153 → 164 | 676.395 → 675.710 | 1509 → 1700 ms | +13% |
| Bãi biển | 91 → 92 | 397.305 → 429.821 | 724 → 732 ms | +1% |
| Quảng trường, mưa | 419 → 431 | 2.013.863 → 2.046.694 | 1752 → 1974 ms | +13% |

Hình, ảnh vân, shader trong bộ nhớ: 976/188/98 → 977/202/100.

**Mức Đẹp, 48 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Vẽ bằng CPU, cũ → mới | Chênh |
|---|---|---|---|---|
| Quảng trường, ngày | 338 → 314 | 955.107 → 954.666 | 1381 → 1308 ms | -5% |
| Quảng trường, đêm | 333 → 327 | 1.203.354 → 1.202.500 | 1780 → 2050 ms | +15% |
| Lớp học | 188 → 177 | 710.415 → 682.079 | 1511 → 1721 ms | +14% |
| Bãi biển | 90 → 96 | 396.507 → 432.217 | 684 → 746 ms | +9% |
| Quảng trường, mưa | 421 → 436 | 2.014.720 → 2.056.786 | 1797 → 2087 ms | +16% |

Hình, ảnh vân, shader trong bộ nhớ: 1005/221/98 → 1010/219/99.

**Máy yếu (mức Nhẹ), 1 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Vẽ bằng CPU, cũ → mới | Chênh |
|---|---|---|---|---|
| Quảng trường, ngày | 139 → 139 | 313.070 → 307.265 | 190 → 211 ms | +11% |
| Quảng trường, đêm | 191 → 173 | 364.674 → 357.664 | 220 → 262 ms | +19% |
| Lớp học | 74 → 63 | 301.991 → 291.727 | 262 → 339 ms | +29% |
| Bãi biển | 54 → 52 | 136.661 → 134.269 | 87 → 104 ms | +20% |
| Quảng trường, mưa | 116 → 119 | 378.460 → 377.516 | 230 → 281 ms | +22% |

Hình, ảnh vân, shader trong bộ nhớ: 905/111/82 → 921/114/82.

**Máy yếu (mức Nhẹ), 48 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Vẽ bằng CPU, cũ → mới | Chênh |
|---|---|---|---|---|
| Quảng trường, ngày | 188 → 190 | 371.498 → 375.908 | 247 → 284 ms | +15% |
| Quảng trường, đêm | 179 → 181 | 395.691 → 396.027 | 239 → 346 ms | +45% |
| Lớp học | 66 → 69 | 289.724 → 279.112 | 281 → 348 ms | +24% |
| Bãi biển | 53 → 52 | 135.067 → 134.269 | 92 → 101 ms | +10% |
| Quảng trường, mưa | 136 → 135 | 415.113 → 413.507 | 248 → 318 ms | +28% |

Hình, ảnh vân, shader trong bộ nhớ: 993/212/82 → 1006/222/82.

Máy yếu lúc đầu chậm thêm 33–62% (1 người). Đã giảm bằng cách tính màu sương một lần mỗi khung, đọc bản đồ đèn một lần thay vì ba, bỏ các phép tính bằng không.

## Kiểm thử
| Mục | Kết quả |
|---|---|
| Kiểm thử tự động | 138/138 đạt, trong đó 6 bài mới |
| `world.html`, `classkey.js`, `grade.js` | Có trong mã gốc; gói trước không kèm vì không đổi |
| Giáo viên khoá giờ, thời tiết qua HTTP | ĐẠT (bài tự động) |
| 1, 15, 30, 48 nhân vật mô phỏng | ĐẠT |
| Tắt lần lượt nhân vật, môi trường, kiến trúc, nước, trời mới; tắt hết | ĐẠT, không lỗi shader |
| Tắt ánh sáng mới | So bằng mắt ba cảnh với 2.11: giống, trừ lỗi chấm li ti đã sửa |
| Máy yếu 4 nhân; máy 2 nhân 2 GB | ĐẠT; máy 2 GB giữ bản cũ |
| Trong nhà, ngoài trời, ngày, đêm, nắng, mưa, tuyết | ĐẠT |
| Phòng pha Ánh sáng | ĐẠT, trùng từng điểm ảnh |
| 1366×768; tỉ lệ điểm ảnh 2× kiểu Retina (giả lập) | ĐẠT |
| Bộ nhớ sau 4 vòng đi quanh đảo, đổi giờ và bộ màu | 345 → 318 → 292 → 308 MB; ảnh vân 125 → 136; shader 116 → 121 |
| Đổi bộ màu 60 lần liên tiếp | ĐẠT, 287 MB |
| Mất rồi khôi phục WebGL (giả lập) | ĐẠT, cảnh hiện lại như trước |
| Visual Studio: kéo so cũ và mới, bộ màu, biểu đồ sáng, xuất JSON, xuất PNG | ĐẠT |
| Đua xe, Phao Lăn | NOT TESTED bằng hình; chỉ kiểm bằng mã là phần mới không chạy ngoài cảnh đảo |
| Khung hình/giây máy thật, màn hình Retina thật, card Intel cũ, Electron đã đóng gói, tự cập nhật, LAN 48 máy | NOT TESTED |
| Chơi liền nhiều giờ | NOT TESTED |

## Còn thiếu
- Đèn đường không đổ bóng, và sáng xuyên qua tường mỏng ở gần đèn.
- Hướng nắng nhảy từng nấc 6 phút trong giờ đảo; nhìn kỹ có thể thấy bóng dịch một chút.
- Trên máy yếu, vài loại hạt kiểu cũ (pháo hoa, cánh hoa) không đi qua phần chỉnh màu.
- Mô hình kiến trúc cũ (khi tắt Kiến trúc mới) vẫn có tường trong suốt vàng nhạt trong lớp học như trước.

## Phân công AI
| AI | Việc | Trạng thái |
|---|---|---|
| Codex | Rà không gian màu và đường nén sáng; rà shader, bộ nhớ, hiệu năng | Đã dùng hai lượt. Theo góp ý: chọn Neutral, nâng ngưỡng quầng sáng, khe kẽ chỉ làm tối chỗ thiếu nắng, sửa khung bóng đổ máy yếu |
| Antigravity | Xem ảnh | **Không làm được:** hết hạn mức |
| Claude | Đo, viết shader, tích hợp, tối ưu, Visual Studio, kiểm thử, xem ảnh, báo cáo | Đã làm |

Không dùng dịch vụ trả phí nào. Không có ảnh nào do AI vẽ; mọi ảnh chụp từ trò chơi đang chạy.
