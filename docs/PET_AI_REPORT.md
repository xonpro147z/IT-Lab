# Bộ não thú cưng 2.18
Mã: `src/ic3/world/pet-ai.js`, 55 dòng, thuần tính toán. Kiểm thử chạy bằng Node, không cần màn hình.

## Trạng thái
| Trạng thái | Khi nào |
|---|---|
| Đi theo | Chủ đi, hoặc cách chủ hơn 3,4 m |
| Đứng cạnh, dạo quanh, nhìn, động tác riêng | Chủ đứng yên |
| Ngồi, ngủ, thức dậy | Chủ ngồi, hoặc đứng yên lâu |
| Ăn, vui, được vuốt | Em chăm bé |
| Nhặt bóng, mang về | Em ném bóng |
| Tạm ẩn | Chủ bơi, vào trò chơi, đi xe từ 14 m/s hoặc bay |

## Tìm đường
Bé đi theo **vệt chân của chủ**, mỗi điểm cách 0,7 m, giữ 90 điểm. Nhờ vậy bé qua được cửa, cầu và cầu thang mà không cần tính đường. Ở gần thì đi thẳng tới chỗ đứng chếch sau lưng chủ.

- Va tường: trượt theo tường, rồi né sang một bên.
- Mép nước, mép đảo, bậc cao: không bước tới.
- Kẹt quá lâu, quá xa (26 m) hoặc khác tầng: hiện lại cạnh chủ ở chỗ đứng được.
- Hai bé giữ khoảng cách, không đứng chồng lên nhau, không chắn điểm tương tác.

## Chi phí
| Đo | Kết quả | Loại số đo |
|---|---|---|
| 96 bộ não, 60 giây trò chơi | 0,04 đến 0,07 ms mỗi khung | Mô phỏng tính toán bằng Node, va chạm đơn giản |
| Cử động 28 thú bông | 0,25 ms mỗi khung | JavaScript trong ứng dụng, đồ hoạ cao |
| Cử động 96 thú bông | 0,46 ms mỗi khung (đồ hoạ thấp 0,79 ms) | Như trên |

Các số này chưa gồm thời gian vẽ của card đồ hoạ. Không suy ra máy học sinh vẽ mượt 96 bé.

## Đã thử trong ứng dụng thật
Đi theo, chạy theo xe đạp, ẩn trên xe bay, ẩn khi bơi, hiện lại khi lên bờ, nhặt bóng, vào ra trò chơi. Máy thử không có card đồ hoạ nên chạy 1 đến 4 khung mỗi giây; độ mượt mắt thường **chưa kiểm được**.
