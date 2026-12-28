# Theo dõi kinh tế sau 2.17

## Đã sửa trong 2.18
Codex rà `eco.js` của 2.17 và nêu 8 lỗi. Em kiểm từng ý, đúng cả 8, sửa cả 8, mỗi lỗi có bài kiểm thử.

| Lỗi | Hậu quả trước khi sửa |
|---|---|
| Báo mua thành công trước khi ghi xong đĩa | Đĩa lỗi thì em thấy có món mà sổ không có |
| Mã món có đuôi thừa vẫn được nhận | Mất Coin cho món không dùng được |
| Một dòng sổ hỏng làm ví âm | Em không mua được gì |
| Khôi phục hỏng thì hàng đợi treo | Phải mở lại ứng dụng |
| Hoàn tác lần tặng lấy luôn món tự mua | Mất đồ |
| Gộp hai sổ đếm trùng nhiệm vụ tuần | Thưởng tuần sai |
| Huy hiệu dựa vào mã bài do máy học sinh khai | Có thể nhận nhầm huy hiệu |
| Ngồi yên cả trận vẫn có Coin | Treo máy kiếm Coin |

## Thế nào là có tham gia
Máy thầy cô tự tính từ điều nó thấy, không hỏi máy học sinh.

| Trò | Điều kiện nhận Coin tham gia |
|---|---|
| Phao Lăn | Đẩy hướng hoặc lướt tổng cộng nửa giây |
| Đường đua | Về đích, hoặc cầm lái tổng cộng 2 giây |
| Bóng đá | Chạm bóng một lần, hoặc chạy tổng cộng 12 m |
| Pha màu | Trả lời từ một nửa số câu em có mặt, **đúng hay sai đều tính** |

Mức đặt thấp để em chơi chậm, thủ môn, em vào muộn vẫn được tính.

## Giá mới
Thú 300 đến 2.000, phụ kiện thú 50 đến 250, nội thất 40 đến 400, kiểu nhà 400 đến 900 Coin.

Mô phỏng `npm run eco:sim` (học sinh giả, không phải số đo ở lớp): em học 2 buổi mỗi tuần có khoảng 478 Coin một tuần, đủ một phụ kiện và một món nội thất, hoặc một bé thú thường sau một tuần. Mức thưởng giữ nguyên như 2.17.

Bảng "Mua được (tuần 32)" của công cụ này vẫn tính trên 177 món của 2.17, chưa cộng thú và nội thất.

## Còn theo dõi
- Xem lại giá sau 4 tuần dùng thật.
- Cấp XP vẫn do máy học sinh giữ, nên phần tặng theo cấp dựa vào máy học sinh.
- Hai em thay nhau chơi cho có để lấy Coin tham gia: vẫn có thể, nhưng bị trần mỗi ngày chặn.
