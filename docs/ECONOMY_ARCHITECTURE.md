# Kiến trúc IT Coin

## Nguồn số dư chính thức
Sổ `economy/ledger.jsonl` trong thư mục dữ liệu của **máy thầy cô**. Sổ chỉ ghi thêm. Số dư, kho đồ, huy hiệu, lịch sử đều tính lại từ sổ khi mở ứng dụng. Máy học sinh chỉ giữ một bản để xem (`thl.eco`) và hiện "chưa đồng bộ" khi không nối được.

## Thành phần

| Vai trò trong yêu cầu | Nằm ở |
|---|---|
| EconomyConfig | `src/ic3/world/eco-data.js`: mức thưởng, trần, giá, đồ mới, huy hiệu |
| WalletService, TransactionLedger, RewardService, ShopService, InventoryService | lớp `Economy` trong `eco.js` |
| MigrationService | `migrate()` và `merge()` trong `eco.js` |
| Cổng vào từ học sinh | `/api/eco` trong `lan.js`: view, buy, open, done |
| Cổng vào từ thầy cô | `ic3:t:eco` trong `ic3main.js`, phải đăng nhập, chỉ chạm lớp mình |
| Giao diện học sinh | `wallet.js`, Tủ đồ và Cửa hàng trong `world.js`, `eco.css` |
| Giao diện thầy cô | `teacher-coin.js` |

Gộp chung một lớp vì mọi việc cùng ghi vào một dòng sổ; tách ra sẽ phải ghi nhiều lần cho một giao dịch.

## Một dòng sổ

| Trường | Nghĩa |
|---|---|
| i, w, u | mã giao dịch, mã ví, tài khoản |
| k, s, e | loại, nguồn, mã sự kiện nguồn |
| a, b | số Coin (số nguyên, âm khi chi), số dư sau đó |
| it, bg | món đồ, huy hiệu đi kèm |
| t, r, by, g, x | lúc, lý do, ai tặng, đợt tặng, dòng được hoàn tác |

Không có trường trạng thái: dòng nằm trong sổ là đã xong, không nằm trong sổ là chưa từng xảy ra. Trường và lớp của học sinh lấy từ tài khoản, không chép vào ví, nên chuyển lớp không cần sửa sổ.

## Vì sao không thể trừ tiền mà mất đồ
1. Kiểm số dư, trừ tiền, cấp đồ nằm trong cùng một dòng và cùng một lượt chạy, không có lệnh nào chen vào giữa.
2. Máy thầy cô chỉ trả lời "xong" sau khi `fdatasync` thành công. Nhiều em mua cùng lúc thì gộp một lần ghi.
3. Ghi lỗi: cắt tệp về chỗ cũ, tính lại bộ nhớ từ đĩa, mọi lệnh đang chờ đều báo chưa xong.
4. Dòng cuối dở dang do mất điện được cất riêng rồi bỏ; dòng đó chưa từng được báo thành công.
5. Mất mạng lúc chờ trả lời: máy học sinh xem lại ví, không tự gửi lại lệnh mua.

## Chống thưởng hai lần
Mã sự kiện: `learn:set:<đề>`, `learn:bank:<bài>`, `learn:ls:<bài giảng>`, `full:…`, `week:<thứ Hai>`, `m:<trận>`, `gv:<đợt>`, `room:<bài>`, `bg:<huy hiệu>`, `rev:<giao dịch>`. Mã đã có trong ví thì không ghi nữa.

## Quyền riêng tư
Số dư và lịch sử chỉ gửi cho đúng tài khoản đó. Bạn khác chỉ thấy mã món đồ đang mặc. Máy thầy cô bỏ đồ Cửa hàng chưa sở hữu khỏi ngoại hình trước khi gửi đi.

## Firebase
Không đổi rules, không thêm đường dẫn, không thêm quyền. Bản xem lại của ví đi kèm túi dữ liệu cũ của em. Muốn mua đồ tại nhà cần máy chủ đáng tin cậy ngoài phòng máy; gói miễn phí hiện tại không có, nên chưa làm.
