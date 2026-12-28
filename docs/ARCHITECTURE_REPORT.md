# Báo cáo kiến trúc IT Island 2.10.0-beta.1

Ngày 26/12/2026. Kiểm toán bản cũ: `docs/ARCHITECTURE_AUDIT.md`. Ảnh so sánh: `docs/anh-2.10.0/`.

## Kết quả ngắn
- Dựng mới 72 mô hình cho 24 khu vực, mỗi mô hình ba mức chi tiết. Mọi thứ do mã Python trong `tools/blender-architecture` sinh ra bằng Blender 5.3.1.
- Vật cản, sàn, cầu thang, chỗ ngồi, 48 máy tính và điểm bấm E lấy nguyên từ bản cũ. Hai khác biệt có chủ ý: khán đài nhà thi đấu đảo thứ tự hàng; hai quảng trường thêm 25 vật cản nhỏ cho đồ mới.
- Cả cảnh nhẹ hơn hoặc ngang bản 2.9 ở hầu hết góc nhìn, vì nội thất và tầng khuất không còn được vẽ.
- Mặc định tắt. Chưa thử trên máy thật, Electron và LAN thật.

## Bật, tắt, quay lại
- **Bật:** Cài đặt trên đảo → *Kiến trúc mới (thử nghiệm)*. Nên bật cùng *Môi trường mới* để có đường nhựa và cỏ đảo nhà.
- **Quay lại công trình cũ:** tắt đúng nút đó, đảo tự tải lại ở chỗ đang đứng.
- **Bỏ hẳn bản cập nhật:** cài lại hoặc `git checkout` về 2.9.0-beta.1. Không có dữ liệu học sinh nào đổi dạng.
- Máy 2 GB, hoặc máy yếu tự chọn mức Nhẹ: luôn dùng công trình cũ, không tải tệp mới. Tải lỗi thì tự về công trình cũ.

## Đo tải (đếm chính xác, một khung hình có vẽ bóng)
Cùng góc nhìn, cùng bật nhân vật mới và môi trường mới; chỉ khác kiến trúc. Học sinh AI đi lại nên số dao động vài phần trăm giữa hai lần đo. “48 người” là 48 nhân vật mô phỏng trong một máy, **không phải** 48 máy nối thật; game chỉ vẽ tối đa 24 bạn gần nhất.

### Mức Đẹp, 1 người

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Chênh |
|---|---|---|---|
| Quảng trường chính | 251 → 180 | 951.540 → 788.761 | -17% |
| Nhìn từ trên cao | 308 → 212 | 929.219 → 745.415 | -20% |
| Đầu cầu, cổng trường | 125 → 109 | 612.024 → 594.093 | -3% |
| Sân trường | 309 → 290 | 712.580 → 675.318 | -5% |
| Trong phòng tin học | 232 → 204 | 689.238 → 625.787 | -9% |
| Trong lớp dãy A | 158 → 116 | 531.781 → 447.997 | -16% |

### Mức Đẹp, 15 người

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Chênh |
|---|---|---|---|
| Quảng trường chính | 290 → 213 | 1.062.276 → 915.559 | -14% |
| Nhìn từ trên cao | 356 → 249 | 975.550 → 807.384 | -17% |
| Đầu cầu, cổng trường | 104 → 105 | 605.588 → 596.245 | -2% |
| Sân trường | 241 → 249 | 780.080 → 643.160 | -18% |
| Trong phòng tin học | 237 → 223 | 683.185 → 722.454 | +6% |
| Trong lớp dãy A | 121 → 90 | 490.504 → 408.589 | -17% |

### Mức Đẹp, 30 người

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Chênh |
|---|---|---|---|
| Quảng trường chính | 304 → 235 | 1.141.065 → 992.453 | -13% |
| Nhìn từ trên cao | 369 → 283 | 1.024.353 → 861.475 | -16% |
| Đầu cầu, cổng trường | 116 → 124 | 605.470 → 595.014 | -2% |
| Sân trường | 306 → 315 | 706.280 → 688.204 | -3% |
| Trong phòng tin học | 209 → 234 | 664.722 → 698.048 | +5% |
| Trong lớp dãy A | 135 → 101 | 491.648 → 412.333 | -16% |

### Mức Đẹp, 48 người

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Chênh |
|---|---|---|---|
| Quảng trường chính | 316 → 230 | 1.155.518 → 1.006.621 | -13% |
| Nhìn từ trên cao | 380 → 285 | 1.025.671 → 867.609 | -15% |
| Đầu cầu, cổng trường | 94 → 128 | 597.638 → 606.853 | +2% |
| Sân trường | 305 → 283 | 810.283 → 667.016 | -18% |
| Trong phòng tin học | 241 → 220 | 677.550 → 656.164 | -3% |
| Trong lớp dãy A | 111 → 120 | 480.476 → 458.738 | -5% |

Số bản cũ của góc “Nhìn từ trên cao” 48 người lấy từ lần đo 2.9.0. Hai bảng 15 và 30 người đo trước lần giảm chi tiết nội thất cuối cùng.

### Mức Nhẹ, 1 người

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Chênh |
|---|---|---|---|
| Quảng trường chính | 249 → 191 | 678.314 → 587.870 | -13% |
| Nhìn từ trên cao | 303 → 214 | 688.750 → 582.215 | -15% |
| Đầu cầu, cổng trường | 77 → 84 | 442.525 → 434.317 | -2% |
| Sân trường | 309 → 310 | 658.333 → 569.457 | -14% |
| Trong phòng tin học | 285 → 222 | 545.765 → 512.799 | -6% |
| Trong lớp dãy A | 145 → 115 | 466.146 → 426.412 | -9% |

### Mức Nhẹ, 48 người

| Góc nhìn | Lượt vẽ, cũ → mới | Tam giác, cũ → mới | Chênh |
|---|---|---|---|
| Quảng trường chính | 300 → 229 | 806.676 → 707.578 | -12% |
| Nhìn từ trên cao | 372 → 279 | 808.326 → 699.173 | -14% |
| Đầu cầu, cổng trường | 106 → 82 | 443.749 → 442.577 | +0% |
| Sân trường | 292 → 292 | 642.509 → 550.399 | -14% |
| Trong phòng tin học | 308 → 267 | 667.313 → 561.516 | -16% |
| Trong lớp dãy A | 140 → 111 | 461.342 → 422.827 | -8% |

### Bộ nhớ và tải

| | Cũ | Mới |
|---|---|---|
| Số khối hình trên card (sau hai góc nhìn) | 1.276 | 836 |
| Dữ liệu hình đã nạp | 50,3 MB | 37,2 MB |
| Ảnh vân, ước tính | 169,7 MB | 172,3 MB |
| Tệp phải đọc khi vào đảo | 27 MB | 46 MB |
| Thời gian vào đảo trên máy thử (không có card đồ hoạ) | 14,6 giây | 16,3 giây |

**Không báo FPS và thời gian khung hình**: máy thử chỉ có bộ vẽ bằng phần mềm, con số không đại diện cho máy trường.

## Cách làm nhẹ
- Tất cả công trình nằm trong một `BatchedMesh`, một vật liệu, một lượt vẽ. Card tự bỏ mô-đun ngoài khung hình.
- Ba mức chi tiết đổi theo khoảng cách 20 m và 52 m; mức Nhẹ đổi sớm hơn ba lần.
- Bóng đổ vẽ bằng khối thấp nhất. Nội thất không đổ bóng và không được vẽ khi em ở xa quá 14 m hoặc khác tầng.
- Kính đặc nhìn từ ngoài, bỏ lớp trong suốt. Ở trong nhà mới nhìn xuyên ra ngoài.
- 48 màn hình dùng chung một ảnh, một lưới. Không có bộ vẽ phụ nào.
- Một shader cho 16 chất liệu, 8 vân 256×256 (89 KB). Bóng khe nướng sẵn vào màu đỉnh.
- Máy tự điều chỉnh theo tốc độ khung hình bằng bộ có sẵn; mức chi tiết công trình đi theo.

## Camera và nhân vật
- Cây, tường, mái, biển mới nằm giữa camera và em thì thưa dần quanh nhân vật. Mặt đất dưới chân không bị xoá.
- Trong nhà: mái và tầng trên ẩn, tường phía camera mở ra từ ngang ngực; góc nhìn thứ nhất giữ nguyên mái và tường.
- Cây, bụi, hoa rơi vào lòng công trình đã bị loại khi dựng đảo.

## Đã chạy thử (trình duyệt Chrome, bộ vẽ phần mềm)
| Việc | Kết quả |
|---|---|
| 34 tệp kiểm thử của dự án, gồm `arch2.test.js` mới | Đạt |
| So toàn bộ vật cản, 44 sàn, 36 dốc, 1.305 chỗ ngồi, 1.399 điểm tương tác, 48 máy giữa hai bản | Khớp, trừ hai khác biệt chủ ý nêu trên và sỏi ven suối đặt ngẫu nhiên |
| Tìm đường từ quảng trường tới mọi điểm ở mặt đất | 557/617 tới được; bản 2.9 là 554/614. Phần không tới gồm ghế trong phòng như trước và vài vỏ sò đặt ngẫu nhiên |
| Đi bằng phím thật: vào lớp, lên cầu thang tới lầu 1, đi hết hành lang, vào phòng tin học, vào nhà thi đấu | Đạt, độ cao đúng 1,8 m và 3,6 m |
| Bấm E ngồi vào máy tính, hiện bảng chọn | Đạt |
| Lời nhắc bấm E ở thư viện, đấu trường, tủ đồ, bảng vàng, nhà trò chơi, trạm xe, sân khấu, phòng tin học, ba cổng trò chơi | Hiện đúng |
| Ngày, đêm, tuyết; góc trên cao, thứ ba, thứ nhất | Đã xem ảnh |
| Bản đồ 3D, mở Đường đua và Phao lăn, tủ đồ | Mở được |
| Nút bật trong Cài đặt | Bật xong đảo tải lại, giữ vị trí |
| Tắt kiến trúc mới | Trở về đúng công trình cũ |
| Xưởng xem kiến trúc | Đổi công trình, tầng, mái, nội thất, va chạm, khung lưới, mức chi tiết, ngày đêm, cũ và mới |

| Giải nén `p21000.zip` đè lên bản 2.9 rồi chạy lại 34 tệp kiểm thử và mở đảo | Đạt |

**Nếu chạy kiểm thử ngay trong gói rời** thì `ci.test.js` và `rank.test.js` báo lỗi vì gói cập nhật không kèm `world.html`, `rank.js` (hai tệp này không đổi). Codex thấy 2/69 mục hỏng ở gói 2.9 cũng do vậy. Hãy giải nén đè lên dự án rồi mới chạy.

## CHƯA KIỂM THỬ (NOT TESTED)
- FPS, độ mượt, nhiệt trên máy thật; máy 4 GB; card Intel cũ.
- Bản Electron và bản cài đặt; tự cập nhật.
- LAN thật nhiều máy; 48 học sinh thật; một máy bật và một máy tắt kiến trúc mới cùng chơi (bạn ngồi khán đài nhà thi đấu có thể lệch độ cao).
- Đi vào từng phòng trong 60 phòng: mới đi thử một lớp, phòng tin học, nhà thi đấu; các phòng khác dùng cùng mô-đun và vật cản cũ.
- Cưỡi xe, thú cưng, đấu trường có người chơi, rồng, nhiệm vụ, câu cá, chức năng giáo viên khi bật kiến trúc mới. Mưa, sương mù.

## Chưa hoàn thành
- Cảnh trong Đường đua, Phao lăn, Pha màu vẫn là đồ hoạ cũ (yêu cầu cho phép để sau).
- Đu quay, sân chơi, sân bóng, cột bóng rổ, khán đài sân bóng đá, đàn piano, ô che bãi biển, ngôi làng nhỏ trên cây và rồng trên cầu giữ hình cũ. Phòng riêng bên trong nhà của em cũng giữ nguyên.
- Quán cà phê là trò chơi vẽ phẳng, trên đảo không có toà nhà riêng nên không có gì để dựng.
- Thư viện ôn luyện, cửa hàng, cối xay, chuồng thú không vào trong được, như bản cũ. Muốn vào được phải thêm vật cản và chức năng mới.
- Đồng hồ trên tháp là hình cố định; giờ thật nằm ở bảng tin điện tử.
- Hiệu ứng riêng lúc bắt đầu trận ở đấu trường chưa thêm.
- Biển tên cũ (Tủ đồ, Trạm xe, Đấu trường…) chưa thưa ra khi che nhân vật.
- Thư mục mô hình gộp thành bốn tệp theo khu (`school`, `campus`, `town`, `farm`) thay vì tách tám thư mục như đề bài, để tải ít tệp hơn.

## Phân công AI
| AI | Việc | Kết quả |
|---|---|---|
| Antigravity (Gemini) | Kiểm tra hạn mức | Hết, báo còn khoảng 159 giờ. **Chưa làm gì cho 2.10** |
| Codex | Thiết kế 8 công trình nông trại, cửa hàng, trạm xe theo bộ khung | Trả về mã đầy đủ. Claude giữ bố cục, kích thước, bảng màu và viết lại gọn vì không lấy được nguyên tệp |
| Codex | Rà lỗi mã hiển thị | 8 ý; sửa 3 lỗi thật: mức chi tiết không đổi khi đổi đồ hoạ lúc đứng yên, `smoothstep` ngược chiều, chia cho 0 |
| Claude | Kiểm toán, bộ khung, trường, phòng máy, nhà thi đấu, quảng trường, đảo chính, shader, tích hợp, thử, đo | |

Blender trên Mac không dùng tới; mọi mô hình dựng trong Blender trên máy của Claude.

## Danh sách mô hình (tam giác theo mức chi tiết)
| Mô hình | Tệp | Cao | Vừa | Thấp |
|---|---|---|---|---|
| `p_lop` | school.glb | 8.132 | 1.392 | 684 |
| `p_nhac` | school.glb | 8.304 | 1.648 | 708 |
| `p_tn` | school.glb | 9.320 | 1.380 | 708 |
| `p_tv` | school.glb | 12.560 | 1.854 | 894 |
| `p_ve` | school.glb | 8.992 | 1.716 | 918 |
| `p_vp` | school.glb | 3.676 | 640 | 234 |
| `p_yte` | school.glb | 3.360 | 688 | 354 |
| `tr_bien` | school.glb | 2.394 | 334 | 150 |
| `tr_cot0` | school.glb | 244 | 84 | 36 |
| `tr_cot` | school.glb | 3.820 | 304 | 192 |
| `tr_hl` | school.glb | 1.608 | 396 | 192 |
| `tr_hls0` | school.glb | 232 | 76 | 76 |
| `tr_hls` | school.glb | 300 | 112 | 112 |
| `tr_hoi` | school.glb | 1.426 | 402 | 174 |
| `tr_mai` | school.glb | 9.136 | 1.816 | 1.038 |
| `tr_maiA` | school.glb | 11.228 | 2.882 | 1.498 |
| `tr_san0` | school.glb | 84 | 84 | 84 |
| `tr_san` | school.glb | 86 | 86 | 86 |
| `tr_sanh` | school.glb | 2.564 | 476 | 340 |
| `tr_sau` | school.glb | 1.878 | 414 | 162 |
| `tr_thang` | school.glb | 812 | 628 | 276 |
| `tr_thangt` | school.glb | 88 | 24 | 24 |
| `tr_vach` | school.glb | 162 | 70 | 34 |
| `bang_tin` | campus.glb | 756 | 284 | 198 |
| `be_phun` | campus.glb | 2.192 | 1.008 | 448 |
| `bien_canh` | campus.glb | 40 | 20 | 20 |
| `bien_chi` | campus.glb | 320 | 108 | 70 |
| `bieu_tuong` | campus.glb | 4.576 | 1.872 | 1.240 |
| `chu` | campus.glb | 2.384 | 392 | 372 |
| `cong` | campus.glb | 10.056 | 3.052 | 1.812 |
| `cot_co` | campus.glb | 1.832 | 380 | 318 |
| `dong_ho` | campus.glb | 2.788 | 1.316 | 716 |
| `san` | campus.glb | 1.216 | 976 | 608 |
| `thi_mai` | campus.glb | 3.832 | 1.644 | 1.098 |
| `thi_noi` | campus.glb | 11.368 | 3.028 | 1.638 |
| `thi_sanh` | campus.glb | 4.340 | 452 | 352 |
| `thi_tuong` | campus.glb | 13.790 | 3.994 | 1.990 |
| `tin_ban` | campus.glb | 320 | 72 | 72 |
| `tin_mai` | campus.glb | 4.196 | 1.316 | 990 |
| `tin_may` | campus.glb | 1.482 | 116 | 36 |
| `tin_noi` | campus.glb | 8.408 | 2.036 | 1.412 |
| `tin_sanh` | campus.glb | 4.084 | 700 | 544 |
| `tin_tuong` | campus.glb | 8.894 | 2.702 | 1.030 |
| `arena` | town.glb | 9.708 | 4.292 | 2.400 |
| `ben_cau` | town.glb | 4.264 | 1.848 | 1.332 |
| `board` | town.glb | 4.868 | 1.464 | 648 |
| `booth` | town.glb | 5.758 | 2.026 | 1.426 |
| `bridge` | town.glb | 1.076 | 652 | 280 |
| `col` | town.glb | 512 | 288 | 120 |
| `cong_dua` | town.glb | 2.404 | 1.436 | 570 |
| `cong_mau` | town.glb | 2.424 | 1.422 | 514 |
| `cong_phao` | town.glb | 3.376 | 1.888 | 1.128 |
| `gtower` | town.glb | 512 | 266 | 162 |
| `mai_flat` | town.glb | 6.656 | 660 | 534 |
| `mai_gable` | town.glb | 3.244 | 532 | 276 |
| `mai_hip` | town.glb | 2.108 | 460 | 220 |
| `nha1` | town.glb | 9.556 | 1.968 | 928 |
| `nha2` | town.glb | 16.492 | 3.276 | 1.512 |
| `nha_choi` | town.glb | 10.424 | 4.326 | 1.892 |
| `ong_khoi` | town.glb | 248 | 72 | 64 |
| `stage` | town.glb | 4.372 | 2.072 | 822 |
| `study` | town.glb | 15.636 | 2.942 | 1.788 |
| `barn` | farm.glb | 4.180 | 1.456 | 520 |
| `bu_nhin` | farm.glb | 1.202 | 594 | 336 |
| `burrow` | farm.glb | 4.720 | 1.024 | 566 |
| `coop` | farm.glb | 5.268 | 1.200 | 588 |
| `fold` | farm.glb | 2.242 | 692 | 226 |
| `garage` | farm.glb | 6.488 | 3.072 | 1.276 |
| `gieng` | farm.glb | 2.044 | 512 | 308 |
| `mill` | farm.glb | 5.824 | 2.292 | 966 |
| `shop` | farm.glb | 22.128 | 3.916 | 1.790 |
| `sty` | farm.glb | 3.248 | 1.088 | 674 |

Ngoài ra: `detail.webp` (8 vân). Tất cả tự dựng, không tải tài nguyên ngoài, không dùng logo thương hiệu, không lấy gì từ procv.site.
