# Kiểm toán nước, trời, thời tiết trước 2.11.0 (đọc mã của 2.10.0-beta.1)

| Phần | Tệp | Hiện trạng | Cách xử lý ở 2.11.0 |
|---|---|---|---|
| Mặt biển | `sky.js` | Lưới vành khăn, 3 sóng sin, nhiễu tính trong shader (hơn 20 lượt nhiễu mỗi điểm ảnh); nước đặc, hai màu nông và sâu; bọt theo bán kính đảo nên không ôm đá, cọc cầu | Biển mới đọc ảnh "khoảng cách tới bờ" đo từ chính cảnh thật |
| Dốc cát ra biển | `sky.js` | **Lỗi có sẵn:** mặt lưới úp xuống nên không hiện, biển cắt ngang bãi cát thành một đường | Lật lại và dùng chung chất cát với mặt đất (chỉ khi bật Nước mới) |
| Suối ra biển | `terrain.js`, `map.js` | **Lỗi có sẵn:** dải nước úp mặt xuống, nắp đảo màu cỏ lại che lòng suối nên đoạn suối sau cầu đá không thấy nước | Dải nước hai mặt, nắp đảo chỉ còn vành ngoài, chừa cửa suối (chỉ khi bật Nước mới) |
| Hồ, ao, thác | `terrain.js`, `map.js`, `scenery.js` | Màu xanh phẳng; thác đã có shader riêng khá tốt | Giữ màn thác, thay mặt hồ, ao |
| Đài phun nước | `nature.js` | 900 hạt tính bằng CPU mỗi khung, tính lại pháp tuyến mặt bể | Chuyển hết sang card đồ hoạ |
| Bơi | `world.js`, `nav.js` | Độ cao bơi -1,05 m; vùng bơi quạt 0,6 rad, bán kính 89–108 m. **Lỗi có sẵn:** dáng bơi bị xoá về dáng đứng mỗi khung | Giữ nguyên toạ độ; sửa để dáng bơi hiện ra |
| Câu cá | `activities.js`, `fish.js` | Phao ở -0,8 m (biển) và 0,08 m (ao) | Không đụng |
| Cá heo, cá voi, thuyền | `sea.js` | Có chuyển động, hình khối đơn giản | Giữ đường đi, thay mô hình, thêm bọt và vệt nước |
| Bầu trời | `sky.js` | Vòm hai màu, mây là thẻ ảnh mờ, sao tĩnh | Vòm ba tầng màu, mây khối, mây ti, sao lấp lánh |
| Giờ | `sky.js` | 10 mốc màu theo giờ thật | 15 mốc, thêm màu mây và màu biển |
| Thời tiết | `sky.js` | 6 kiểu, đổi 2 giờ một lần, giống nhau trên mọi máy nhờ tính từ ngày giờ; mưa rơi xuyên mái | Giữ cách tính, thêm 4 kiểu, mưa dừng ở mái |
| Tuyết | `seasons.js`, `isle.js` | Hạt tuyết và biến `SNOW` phủ trắng | Thời tiết "Tuyết" dùng lại đúng hai thứ này; mùa Giáng sinh đang rơi thì không thêm lớp thứ hai |
| Hậu kỳ | `post.js` | Bóng khe kẽ và xoá phông đọc ảnh độ sâu | Biển vẫn ghi độ sâu để không lỗi |
