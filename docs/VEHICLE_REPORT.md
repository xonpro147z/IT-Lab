# Phương tiện – 2.14.0

## Đo các xe gốc (GLB)

Số tam giác là lúc hiện đầy đủ, tính cả phần dùng lại. "Bản nhẹ" là hai mức mới, mỗi mức một lượt vẽ.

| Xe | Tệp | Tam giác | Mảnh | Vật liệu | Ảnh | Bản nhẹ 1 | Bản nhẹ 2 |
|---|---|---|---|---|---|---|---|
| Xe cổ 1930 | 5,9 MB | 169.197 | 48 | 12 | 0 | 15.503 | 5.002 |
| Pontiac GTO 1967 | 6,5 MB | 207.868 | 63 | 13 | 0 | 13.523 | 4.014 |
| BMW M6 | 3,2 MB | 131.103 | 114 | 21 | 0 | 15.512 | 3.902 |
| Ford Mustang GT 2017 | 2,0 MB | 111.403 | 36 | 15 | 0 | 15.505 | 4.064 |
| Tesla Roadster | 3,8 MB | 163.490 | 105 | 24 | 9 | 15.505 | 4.471 |
| Mustang 1969 đua | 3,7 MB | 154.851 | 71 | 19 | 2 | 11.776 | 6.250 |
| Shelby GT500 | 3,6 MB | 149.051 | 116 | 15 | 0 | 15.339 | 4.711 |
| Siêu xe Ý mui trần | 6,8 MB | 326.171 | 51 | 16 | 0 | 14.047 | 4.219 |
| Xe ý tưởng tương lai | 6,7 MB | 132.504 | 109 | 29 | 14 | 15.509 | 3.330 |
| Honda PCX | 2,3 MB | 114.852 | 116 | 29 | 3 | 10.224 | 2.523 |
| Yamaha Aerox | 2,9 MB | 120.646 | 68 | 19 | 0 | 10.254 | 3.113 |
| BMW R12 | 2,0 MB | 102.488 | 159 | 23 | 6 | 10.250 | 3.160 |

`gtrs.glb` (151.722 tam giác) có trong thư mục nhưng không xe nào dùng. Em không xoá.

Trước đây xe của mọi bạn đều vẽ ở bản đầy đủ: 24 bạn lái ô tô cùng lúc có thể vượt 3 triệu tam giác, và mỗi máy phải tải 2–7 MB cho từng loại xe bạn khác chọn.

## Đã làm
- **Bản nhẹ cho xe bạn khác** (`models/cars/lod.glb`, một tệp cho cả 12 xe). Bạn ở xa dùng bản nhẹ 2, gần hơn dùng bản nhẹ 1. Chỉ hai xe trong vòng 13 m mới chuyển sang bản đầy đủ và mới tải tệp gốc. Mức Mượt và Máy cấu hình thấp không bao giờ tải bản đầy đủ của bạn khác.
- **Bánh trước bẻ lái, bánh lăn theo tốc độ** ở mọi ô tô và xe máy. Hai xe có bánh tách sẵn (Siêu xe Ý, Xe ý tưởng) trước đây quay lệch trục, nay dùng trục thẳng.
- **Xe đạp, ván trượt, xe trượt đứng dựng lại**: khung ống tròn, nan hoa, chắn bùn, giỏ mây, yên, xích; mặt ván cong hai đầu; cần lái xoay cùng bánh. Hai tay giữ đúng tay nắm khi bẻ lái.
- **Nghiêng xe khi vào cua** với xe hai bánh; ô tô chỉ chao nhẹ.
- **Đèn** trước, đèn sau và vệt sáng mặt đường buổi tối; đèn sau sáng lên khi phanh. Tất cả là một lưới tự phát sáng, không thêm nguồn sáng động.
- **Bóng tiếp đất** dưới gầm, nhún người khi lên và xuống xe, tầm nhìn mở rộng khi chạy nhanh (tắt khi bật Giảm chuyển động).
- **Shelby GT500 và Xe ý tưởng** trước đây lơ lửng 13 và 16 cm, GT500 còn không lăn bánh; đã hạ xuống đất và tách được bánh.
- **Đèn sau màu đỏ**: vài mô hình dùng chung một vật liệu trắng cho cả đèn trước lẫn đèn sau, nay tách phần phía sau thành đỏ.
- Màu sơn của từng xe được trả bộ nhớ khi xuống xe.

## Không đổi
Tốc độ, cấp mở khoá, va chạm, vị trí Trạm xe, giấy phép và tệp gốc của mọi mô hình. Có kiểm thử tự động so tốc độ và cấp mở khoá với bản 2.13.

## Đo được
Cảnh thử có 48 bạn giả lập, ai cũng đi xe, 19 xe đang hiện, mức Rất đẹp: 486 nghìn tam giác và 201 lượt vẽ cho cả khung hình. Đây là bạn giả trong trình duyệt, không phải 48 máy thật.

## Chưa làm, chưa kiểm
- Ghi đông của xe máy mô hình (PCX, Aerox, R12) dính liền thân nên chưa xoay; chỉ bánh trước xoay.
- Chưa đo FPS: môi trường thử không có card đồ hoạ.
- Hoạt ảnh lên xe là nhún người, chưa có động tác bước chân qua yên.
