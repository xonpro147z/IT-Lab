# Rà soát trước khi làm IT Coin (bản 2.16.5)

Đọc mã, không đụng dữ liệu thật.

## Dữ liệu học sinh đang nằm ở đâu

| Dữ liệu | Nơi giữ | Ai quyết định |
|---|---|---|
| XP, thống kê, huy hiệu, nhiệm vụ | localStorage `thl.ic3.profiles`, chép lên Firebase `prog/` | Máy học sinh |
| Ngoại hình, đồ đang mặc | `thl.ic3.looks` | Máy học sinh |
| Nông trại, vườn, trò chơi, túi | `thl.ic3.farm`, `garden`, `games`, qua `bag.js` | Máy học sinh |
| Đồ mở khoá | Không lưu, tính lại từ cấp độ, Nông trại, huy hiệu Office | Máy học sinh |
| Kết quả bài làm | `results.json` trên máy thầy cô | Máy thầy cô, có chấm lại đề của thầy cô |
| Tài khoản | `accounts.json` trên máy thầy cô | Máy thầy cô |
| Kết quả trò chơi cùng bạn | Bộ nhớ máy thầy cô (2.16) | Máy thầy cô |

## Chỗ cộng XP và mở khoá
`xp.js` (award, bump, badge), `ic3.js` (nộp bài, bài giảng, thử thách 60 giây), `office-path.js`, `office-common.js`, `world.js` (gainXP), `quests.js`, `seasons.js`, `garden.js`, `home.js`, `zombie.js`, `modes.js`, `arena-client.js`, `lobby.js` (thưởng theo mã trận). Mở khoá: `unlocked()` trong `avatar.js`.

Tất cả giữ nguyên trong 2.17. XP không đổi, không tiêu khi mua đồ.

## Rủi ro nếu cộng Coin theo cách cũ

| Rủi ro | Vì sao | Cách xử lý trong 2.17 |
|---|---|---|
| Học sinh tự sửa số | localStorage sửa được | Số dư chỉ tính trên máy thầy cô |
| Thưởng hai lần khi tải lại, gửi lại | Mỗi trang tự nhớ | Mã sự kiện ghi trong sổ, mỗi mã một lần |
| Đổi máy thấy số khác | Mỗi máy một bản | Số dư theo tài khoản, đọc từ máy thầy cô |
| Hai máy cùng mua | Hai bản ghi độc lập | Kiểm, trừ, cấp đồ trong một dòng sổ |
| Mất điện giữa chừng | Ghi hai tệp | Một dòng sổ, báo xong chỉ sau khi đĩa nhận |
| Khai điểm cao | Bài ôn có sẵn do máy học sinh chấm | Máy thầy cô chấm lại từ đáp án gửi lên |
| Word, Excel, lắp máy | Máy học sinh tự chấm, không gửi đủ để chấm lại | Không tự cộng, chờ thầy cô duyệt |
| Đổi lớp, đổi họ tên | Khoá theo tên | Ví gắn với tài khoản và lúc tạo tài khoản |
