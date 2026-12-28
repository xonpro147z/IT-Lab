# IT Coin, Cửa hàng, khen thưởng: báo cáo 2.17.5-beta.1

## Đã xong

| Mốc | Nội dung |
|---|---|
| 2.17.0 | Ví, sổ giao dịch trên máy thầy cô, chống nhân đôi, sao lưu |
| 2.17.1 | Thưởng bài học, bài thầy cô giao, tuần, trò chơi, có trần mỗi ngày |
| 2.17.2 | Cửa hàng 13 mục, mặc thử, xoay, so bộ cũ, xác nhận mua |
| 2.17.3 | Tủ đồ chỉ gồm đồ đã có, yêu thích, 8 bộ đồ lưu, về mặc định; hồ sơ có ví và huy hiệu |
| 2.17.4 | Trang Khen thưởng cho thầy cô, duyệt bài, hoàn tác, gộp sổ |
| 2.17.5 | Kiểm thử, thử tải, mô phỏng cân bằng, Economy Debug Studio |

Ảnh ứng dụng thật ở `docs/kinh-te-2.17/`. Riêng `economy-studio.jpg` là công cụ phát triển. Ảnh `reward-animation.jpg` giữ các đồng xu đứng yên để chụp, và tắt chế độ giảm chuyển động vì máy thử tự bật.

## Giới hạn cần biết
- Mỗi máy thầy cô một sổ. Hai phòng máy thì phải gộp tay.
- Không mua được đồ ở nhà.
- Đáp án ngân hàng IC3 có sẵn trong ứng dụng, em rành máy tính vẫn có thể lấy đáp án để nhận Coin. Mỗi bài chỉ một lần nên thiệt hại có hạn.
- Đồ mở theo cấp dựa vào XP trên máy học sinh như trước nay, máy thầy cô không kiểm được.
- Em ngồi yên suốt trận vẫn được 5 Coin tham gia ở bốn trò cùng bạn; Đấu trường thì phải trả lời.
- Lịch sử giao dịch không xoá được, chỉ hoàn tác bằng một dòng mới.

## Economy Debug Studio
`npm run eco:studio`, mở http://127.0.0.1:47291. Chỉ dữ liệu giả, chỉ nghe trên máy này, không nằm trong bộ cài.

## Cần làm tay
Không có việc nào với Firebase. Cập nhật máy thầy cô trước, rồi tới máy học sinh.
