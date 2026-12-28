# Rà soát thú cưng và nhà, bản 2.17.5-beta.1
Đọc mã trước khi sửa. Mục cuối ghi phần giữ lại, vì đề bài yêu cầu không viết lại thứ đang chạy tốt.

## Thú cưng (`pets.js`, 273 dòng)
| Chỗ | Hiện trạng 2.17.5 | Việc làm ở 2.18 |
|---|---|---|
| Dữ liệu | `me.pets = [{ sp, name, love, t }]`, bé đang dắt nhận ra bằng **vị trí trong mảng** (`petOn`). Trả một bé là lệch chỉ số | Mỗi bé có mã riêng `id`; vẫn ghi `petOn` để bản cũ đọc được |
| Thân thiết | Trừ 1 điểm mỗi phút mở game, thấp thì hiện "Nhớ chủ, chơi với bé nhé" | Bỏ hẳn phần trừ. Điểm chỉ tăng, có trần mỗi ngày |
| Hai máy | Bản có XP cao hơn thắng, bé nuôi ở máy kia mất | Gộp theo từng bé, có dấu bé đã trả |
| Đi theo | Đi thẳng tới chủ, mắc tường thì đứng lại | Đi theo vệt chân chủ, có né vật cản và đường thoát khi kẹt |
| Bóng | Bóng rơi chỗ không tới được thì bé kẹt ở trạng thái nhặt | Có hạn giờ, bỏ cuộc rồi quay lại |
| Hình | 14 loài dùng mô hình tải về (CC0) kiểu khối phẳng, lệch phong cách nhân vật lông bông; chưa có thỏ, rùa, cánh cụt, gấu trúc, capybara, khủng long | 15 loài nặn riêng thành thú bông, 3 loài đặc biệt dùng lại thân |
| Bạn khác | Không ai thấy thú của ai | Thấy thú của bạn, có giới hạn theo máy |
| Bộ nhớ | Đóng mở bảng thú để lại vật liệu và bộ xương | `dropPet` trả lại phần riêng |

## Nhà (`home.js`, 158 dòng; `homeisland.js`, 95 dòng)
| Chỗ | Hiện trạng 2.17.5 | Việc làm ở 2.18 |
|---|---|---|
| Nội thất | 16 món dựng bằng hộp và trụ, **mỗi món một chỗ cố định**, chỉ bật hoặc tắt | 53 món nặn riêng, kéo thả, xoay, hoàn tác |
| Lưu | `me.home.on = { bed: true… }` | `me.home.items` có toạ độ, giữ `on` cho bản cũ, giữ bố cục trước |
| Căn phòng | Một kiểu | 8 màu tường, 5 chất liệu, 5 loại sàn |
| Ngoại thất | Suy ra từ tên đăng nhập, không đổi được | Kiểu gốc giữ nguyên, thêm 6 kiểu và 9 mục tuỳ chỉnh |
| Thăm nhà | Không có | Qua máy thầy cô, có mời và khoá |
| Thành tích | Bằng khen treo tường | Phòng thành tích riêng |

## Kinh tế và mạng
- Sổ Coin 2.17 chỉ cho mua **một** cái mỗi món. Nội thất cần mua nhiều, nên thêm loại mua được tối đa 8 cái, mỗi lần bấm một mã chống trùng.
- Codex rà sổ 2.17 và tìm ra 8 lỗi thật, sửa trong bản này. Chi tiết ở `ECONOMY_FOLLOWUP.md`.
- `rt-server.js` đủ tốt để gắn thêm nhà, không cần máy chủ mới.

## Giữ nguyên
Khung hình chung một WebGL (`perf.js stage`), sổ `eco.js`, kết nối `rt-client.js`, 4 bản tin vị trí mỗi giây của đảo, giọng thú cũ, 8 loài còn lại, đảo Nhà và cầu gỗ.
