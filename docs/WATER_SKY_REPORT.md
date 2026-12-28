# Báo cáo biển, nước, bầu trời, thời tiết – IT Island 2.11.0-beta.1

Ngày 26/12/2026. Kiểm toán bản cũ: `docs/WATER_SKY_AUDIT.md`. Ảnh: `docs/anh-2.11.0/`.

## Kết quả ngắn
- Hai công tắc riêng, mặc định tắt: **Biển và nước mới**, **Bầu trời mới**. Không phụ thuộc nhau, cũng không phụ thuộc Môi trường mới, Kiến trúc mới.
- Biển đổi màu theo khoảng cách tới bờ đo từ chính hòn đảo, nên bọt ôm đúng cát, đá và cọc cầu.
- **Biển mới nặng hơn biển cũ.** Trên máy thử không có card đồ hoạ, khung hình nhìn thẳng ra biển tốn thêm khoảng 35–80% ở mức Đẹp và 10–40% ở máy yếu. Trong đất liền gần như bằng bản cũ. Vì vậy phải thử ở máy trường trước khi bật cho cả lớp.
- Chưa thử trên máy thật, Electron, LAN thật.

## Bật, tắt, hoàn tác
- **Bật:** Cài đặt trên đảo → *Biển và nước mới*, *Bầu trời mới*. Đảo tải lại ở đúng chỗ đang đứng.
- **Tắt thời tiết thay đổi:** Cài đặt → Thời tiết → chọn một kiểu cố định, ví dụ *Nắng đẹp*. *Tự động* mới là đổi 2 giờ một lần.
- **Giáo viên cố định bầu trời cho lớp:** trang giáo viên → Học sinh → Đang online → *Bầu trời trên đảo trong tiết học*. Máy học sinh nối LAN nhận sau khoảng 20 giây. Hết tiết chọn lại *Học sinh tự chọn*. Chỉ đi qua LAN; Firebase không thêm dữ liệu hay luật mới.
- **Quay lại biển, trời cũ:** tắt hai công tắc.
- **Bỏ hẳn bản cập nhật:** `git checkout` về 2.10.0-beta.1. Không có dữ liệu học sinh nào đổi dạng.
- Máy 2 GB hoặc 2 nhân, và máy yếu tự chọn mức Nhẹ: giữ bản cũ, không tải tệp mới. Tải lỗi thì tự về bản cũ.

## Đã làm
| Phần | Nội dung |
|---|---|
| Biển | Bốn màu nông đến sâu, sóng bốn hướng có đợt mạnh nhẹ, phản chiếu màu trời tính thẳng trong shader (không vẽ lại cảnh), vân sáng dưới đáy, vệt nắng và vệt trăng, bọt bờ, sóng nhỏ chạy vào, đầu sóng bạc |
| Bờ | Dốc cát, cát ướt, viền bọt khô; đồ bãi biển mới đặt đúng chỗ đồ cũ nên chỗ ngồi và vật cản không đổi (thêm 4 vật cản nhỏ cho phao cứu sinh, biển chỉ dẫn, ván lướt) |
| Dưới nước | Đáy biển, 6 loại san hô, rong, đá, 16 đàn cá, cá chép ở ao |
| Sinh vật khác | Cá heo, cá voi dựng lại; rùa, hải âu, cua (thấy người thì chạy) |
| Dấu vết trên nước | Vệt sau thuyền và người bơi, vòng gợn, giọt bắn |
| Nước ngọt | Hồ, ao, suối chảy đúng hướng và ra tới biển, mặt nước dưới thác, đài phun nước |
| Trời | Vòm ba tầng màu, 15 mốc giờ, 34 khối mây ba tầng, mây ti, sao, trăng |
| Thời tiết | 10 kiểu, chuyển dần; mưa dừng ở mái, giọt vỡ, nhỏ giọt mép mái, nền ướt, vũng nước trên đường; chớp dịu |
| Công cụ | `visual-studio.html`: gộp bốn phòng xem, 9 góc và giờ lưu sẵn, lưu thêm góc riêng, so cũ và mới cạnh nhau |

## Lỗi có sẵn đã sửa trong lúc làm
- **Dáng bơi bị xoá mỗi khung:** nhân vật bơi mà đứng thẳng. Nay quạt tay đạp chân, cả khi tắt nước mới.
- **Vệt sọc mờ do lớp bóng khe kẽ** ở một số độ phân giải: phép làm tròn rơi đúng ranh giới điểm ảnh. Sửa cho cả bản cũ.
- **Dốc cát và đoạn suối ra biển không hiện:** chỉ sửa khi bật nước mới.

## Đo tải
Cùng máy, cùng góc nhìn, đều bật nhân vật, môi trường, kiến trúc mới; chỉ khác nước và trời. “48 người” là 48 nhân vật mô phỏng trong một máy, **không phải** 48 máy nối thật.
Cột thời gian đo trên máy **không có card đồ hoạ** (Chrome vẽ bằng CPU, 1366×768), chỉ dùng để so cũ với mới, **không suy ra được khung hình/giây**. Hai lần đo cùng một bản có thể lệch tới 30%. Học sinh AI đi lại nên số tam giác dao động.

**Mức Đẹp, 1 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Thời gian vẽ bằng CPU, cũ → mới |
|---|---|---|---|
| Bãi biển | 71 → 69 | 332.818 → 393.968 | 298 → 432 ms |
| Ngang mặt nước, nhìn chân trời | 81 → 66 | 322.216 → 383.132 | 223 → 374 ms |
| Quảng trường | 229 → 231 | 790.536 → 807.720 | 885 → 870 ms |
| Quảng trường lúc mưa | 264 → 221 | 1.218.114 → 969.966 | 1382 → 1459 ms |
| Suối và thác | 98 → 108 | 653.154 → 695.494 | 809 → 887 ms |

**Mức Đẹp, 15 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Thời gian vẽ bằng CPU, cũ → mới |
|---|---|---|---|
| Bãi biển | 76 → 72 | 332.880 → 396.362 | 315 → 443 ms |
| Ngang mặt nước, nhìn chân trời | 93 → 70 | 322.398 → 386.324 | 225 → 376 ms |
| Quảng trường | 255 → 270 | 860.004 → 897.266 | 917 → 914 ms |
| Quảng trường lúc mưa | 310 → 261 | 1.622.016 → 1.138.977 | 1476 → 1506 ms |
| Suối và thác | 94 → 110 | 648.466 → 696.638 | 822 → 834 ms |

**Mức Đẹp, 30 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Thời gian vẽ bằng CPU, cũ → mới |
|---|---|---|---|
| Bãi biển | 67 → 74 | 332.848 → 397.958 | 313 → 423 ms |
| Ngang mặt nước, nhìn chân trời | 80 → 70 | 322.128 → 387.042 | 204 → 365 ms |
| Quảng trường | 291 → 279 | 914.696 → 945.036 | 932 → 930 ms |
| Quảng trường lúc mưa | 303 → 308 | 1.457.196 → 1.502.604 | 1475 → 1521 ms |
| Suối và thác | 98 → 104 | 648.474 → 692.464 | 814 → 818 ms |

**Mức Đẹp, 48 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Thời gian vẽ bằng CPU, cũ → mới |
|---|---|---|---|
| Bãi biển | 60 → 72 | 332.228 → 399.052 | 310 → 427 ms |
| Ngang mặt nước, nhìn chân trời | 76 → 72 | 321.530 → 386.624 | 231 → 367 ms |
| Quảng trường | 295 → 305 | 908.710 → 948.884 | 891 → 930 ms |
| Quảng trường lúc mưa | 266 → 275 | 1.194.745 → 1.227.563 | 1456 → 1522 ms |
| Suối và thác | 98 → 109 | 648.474 → 694.466 | 813 → 857 ms |

**Máy yếu (4 nhân, mức Tự động), 1 người**

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Thời gian vẽ bằng CPU, cũ → mới |
|---|---|---|---|
| Bãi biển | 85 → 76 | 175.670 → 188.994 | 69 → 89 ms |
| Ngang mặt nước, nhìn chân trời | 86 → 74 | 204.655 → 220.331 | 69 → 97 ms |
| Quảng trường | 253 → 262 | 610.794 → 609.908 | 189 → 184 ms |
| Quảng trường lúc mưa | 411 → 422 | 1.390.536 → 1.399.884 | 229 → 225 ms |
| Suối và thác | 135 → 170 | 359.009 → 400.657 | 161 → 152 ms |

**Máy yếu, 48 người** (đo trước khi đổi thứ tự vẽ mặt biển ở mức này; sau đó góc quảng trường 1 người từ 244 xuống 184 ms)

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Thời gian vẽ bằng CPU, cũ → mới |
|---|---|---|---|
| Bãi biển | 70 → 71 | 173.932 → 187.692 | 69 → 97 ms |
| Ngang mặt nước, nhìn chân trời | 80 → 75 | 205.051 → 224.153 | 74 → 82 ms |
| Quảng trường | 309 → 328 | 708.248 → 716.174 | 215 → 267 ms |
| Quảng trường lúc mưa | 462 → 372 | 1.515.806 → 1.310.727 | 235 → 252 ms |
| Suối và thác | 131 → 124 | 357.449 → 370.361 | 159 → 204 ms |

- Tệp tải thêm: 0,6 MB. Số ảnh vân và bộ nhớ card gần như không đổi.
- Đổi liên tiếp 9 kiểu thời tiết hai vòng: số shader giữ nguyên 103, nên không phải dịch shader giữa chừng.

## Kiểm thử
| Mục | Kết quả |
|---|---|
| Kiểm thử tự động | 132/132 đạt, trong đó 6 bài mới cho nước và trời |
| Đi từ bờ xuống nước bằng phím thật, bơi, nhảy, camera cúi sát nước | ĐẠT: độ cao bơi vẫn -1,05 m, camera không chìm |
| Câu cá ở cầu cảng bằng phím E | ĐẠT: ném được cần, phao nổi đúng mặt nước. Chưa chờ tới lúc cá cắn |
| Mưa khi ở trong lớp và ngoài sân | ĐẠT: trong lớp không có mưa |
| Đổi thời tiết liên tục, ngày sang đêm | ĐẠT |
| Bật tắt từng công tắc: chỉ nước, chỉ trời, cả hai, tắt cả hai, tắt kiến trúc và môi trường | ĐẠT, không lỗi shader |
| Máy yếu 4 nhân; máy 2 nhân 2 GB | ĐẠT; máy 2 GB không tải tệp mới |
| Giáo viên khoá giờ, thời tiết | Đường LAN và phần đảo nhận lệnh: ĐẠT khi thử riêng. Bấm từ trang giáo viên thật sang máy học sinh thật: NOT TESTED |
| Bộ nhớ sau 4 vòng đi quanh đảo, đổi giờ và thời tiết | 284 → 289 → 287 → 287 → 288 MB bộ nhớ; ảnh vân 121 → 134 → 136 → 138 → 141; hình 921 → 947 → 963 → 970 → 977 |
| 1366×768, 1920×1080 | ĐẠT |
| Màn hình Retina, khung hình/giây máy thật, Electron đã đóng gói, tự cập nhật, LAN 48 máy | NOT TESTED |
| Chơi liền nhiều giờ | NOT TESTED |
| Đi thuyền | Đảo không có thuyền để lái nên không áp dụng |

## Còn thiếu
- Dấu chân trên cát, bong bóng, mòng biển đậu: chưa làm.
- Biển của trò Phao Lăn và bản đồ 3D vẫn là nước cũ.
- Máy bật và máy tắt trời mới có thể thấy khác nhau, dù kiểu thời tiết tự động giống nhau.
- Mây nhìn từ góc trên cao hầu như không thấy, vì camera cúi xuống đất.

## Phân công AI
| AI | Việc | Trạng thái |
|---|---|---|
| Antigravity | Dự kiến concept, xem ảnh | **Không làm được:** gọi lúc bắt đầu thì báo hết hạn mức, còn khoảng 148 giờ |
| Codex | Phối bảng màu trời và biển 15 mốc giờ; rà rủi ro shader trên Windows/Intel | Đã dùng. Claude chỉnh đậm màu ban ngày; sửa theo 5 góp ý (thứ tự ngưỡng `smoothstep`, lấy mẫu ảnh trong nhánh, pháp tuyến mây, chỗ `discard`, suy giảm sóng) |
| Claude | Shader, mô hình Blender, thời tiết, tích hợp, tối ưu, kiểm thử, báo cáo | Đã làm |

Không dùng dịch vụ trả phí nào.
