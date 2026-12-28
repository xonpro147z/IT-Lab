# Hệ thống thú cưng 2.18
Mã: `pet-data.js` (dữ liệu), `plush.js` (thú bông), `pets.js` (quản lý trong đảo), `petui.js` (màn hình). Tất cả trong `src/ic3/world/`.

## Loài
26 loài. **15 loài nặn mới** thành thú bông: shiba, mèo, thỏ, cáo, husky, rùa, cánh cụt, gấu trúc, sói, capybara, nai, alpaca, lừa, pony, khủng long. Ba loài đặc biệt (hồ ly pha lê, hươu ánh trăng, sói bóng đêm) dùng lại thân cáo, nai, sói với vật liệu riêng. 8 loài còn lại giữ hình cũ.

Mỗi loài có thân, tai, đuôi, mõm và dáng đi riêng (chạy nước kiệu, nhảy, lạch bạch, chậm, nặng nề). Không loài nào là quả cầu đổi màu.

**Giới hạn cần biết:** thú bông cử động bằng các khớp cứng (đầu, chân, đuôi, tai), không phải bộ xương biến dạng da. Với thân bông ngắn, mối nối được che trong lông nên nhìn liền, nhưng động tác uốn lưng thì không có.

| Mức hình | Tam giác mỗi bé | Dùng khi |
|---|---|---|
| Gần | khoảng 10.000 | Bé của em, dưới 16 m, máy khá |
| Vừa | khoảng 2.800 | Xa hơn, hoặc máy yếu |
| Xa | khoảng 1.100, một lệnh vẽ | Bé của bạn ở xa |

## Dữ liệu và chuyển đổi
- Chuyển tự động khi mở. Chạy lại bao nhiêu lần cũng ra cùng kết quả, hai máy cùng chuyển một hồ sơ ra cùng mã bé.
- Bản 2.17 vẫn mở được hồ sơ mới: 6 loài nó không biết hiện thành loài gần giống, loài thật không mất.
- Gộp hai máy: giữ đủ bé, tên theo lần sửa sau, thân thiết lấy số lớn.

**Đổi máy:** bé đón bằng Coin nằm trong sổ của thầy cô nên hiện ở mọi máy trong lớp ngay. Bé nhận miễn phí, tên, thân thiết và bố cục nhà đi theo hồ sơ học sinh, tức là **cần đồng bộ tài khoản qua Internet** như XP từ trước tới nay. Phòng máy không có Internet thì các phần này nằm ở máy cũ.

## Chăm sóc
Vuốt ve, cho ăn, ném bóng, chụp ảnh, gọi lại, ngồi, ngủ, động tác riêng. Học bài, xong nhiệm vụ và đi dạo cũng tăng thân thiết.

10 cấp thân thiết, mở động tác, màu lông, dấu chân, vòng sáng. **Không** mở lợi thế nào trong bài học, trò chơi hay kiếm Coin. Bé không đói, không ốm, không buồn khi em vắng.

## Cửa hàng
- 26 bé (300 đến 2.000 Coin), 12 phụ kiện (50 đến 250 Coin). Hai bé đầu vẫn miễn phí theo cấp.
- Mua đi qua sổ của thầy cô. Bé đã có thì nút mua biến mất, bé cũ không phải mua lại.
- Không trứng, không rút ngẫu nhiên.

Máy thầy cô không kiểm chứng được cấp XP, nên lượt nhận miễn phí tính ở máy học sinh, giống các món mở theo cấp từ 2.17.

## Thú của bạn khác
Mỗi máy tự dựng chuyển động từ vị trí bạn ấy, chỉ gửi loài, tên, màu, phụ kiện khi thay đổi. Giới hạn 28 bé ở máy khá, 8 ở máy yếu, 0 ở máy 2 GB (vẫn thấy bé của mình).

## Ảnh
`docs/thu-nha-2.18/pet-before-after.jpg`, `pet-collection.jpg`, `pet-shop.jpg`, `pet-care.jpg`, `pet-animation.jpg`.
