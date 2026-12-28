# An toàn dữ liệu (2.22.0)
## Lỗi "thao tác mất" ghi trước đây trong trận đấu
Chạy lại `load-self.js --n 48 --q 10` trên mã hiện tại: cả 14 chế độ đều 0 thao tác mất, 0 điểm lệch. Bản 2.21.1 đã sửa bằng `quiz/keep.js`. Chế độ Tiếp sức có lúc làm **công cụ** gãy vì trận xong trước lúc tắt nóng. Đã sửa công cụ: tắt sớm hơn, và báo lỗi nếu trận đã xong, không bỏ qua điều kiện nào. Tắt nóng ở 5 thời điểm khác nhau cho hai chế độ Thông thường và Tinh thông: đều 0.

## Lỗi thật tìm được ở sổ điểm
| # | Lỗi | Ai tìm | Đã sửa |
|---|---|---|---|
| 1 | Máy thầy cô báo "đã nhận" 1,5 giây trước khi ghi đĩa. Tắt nóng: **mất 48/48 bài** | Claude, Codex | Ghi nhật ký trước khi báo nhận. Đo lại: còn 48/48 |
| 2 | Máy học sinh xoá bài khỏi hàng chờ cả khi bị từ chối (hết phiên) | Codex | Chỉ xoá khi máy thầy cô trả ok |
| 3 | Tệp hỏng bị coi như trống, lần ghi sau xoá sạch dữ liệu cũ | Codex | Giữ bản hỏng, lấy bản .bak |
| 4 | Hai lượt làm cách nhau 30 phút, gửi bù cùng lúc, bị gộp làm một | Codex | So giờ làm bài, không so giờ nhận |
| 5 | Đổi tài khoản lúc chờ mạng: bài của em A có thể lên mạng dưới tên em B | Codex | Chốt chủ bài trước khi chờ |
| 6 | Đang kiểm tra mà tắt máy thì mất hết | Claude, Codex | Cất sau mỗi thao tác, mở lại làm tiếp |
| 7 | Mốc đồng bộ mạng lưu trước sổ điểm | Codex | Hết nhờ mục 1 |
| 8 | Hết giờ đúng lúc bấm Nộp: cộng XP hai lần | Codex | Mỗi lượt có mã riêng, chỉ nộp một lần |
| 9 | Đề trên 200 câu bị cắt đáp án | Codex | Nâng lên 500 |
| 10 | Gửi lại bài cũ được tính là học lại tuần này | Codex | Gửi lại không tính |
| 11 | Học sinh chuyển lớp vẫn giữ phiên lớp cũ tới 12 giờ | Codex, lượt 2 | Bắt đăng nhập lại |

## Số đo mới
`node tools/class/load-live.js`, 48 máy giả lập nộp bài liên tục, giết tiến trình máy thầy cô ở thời điểm ngẫu nhiên. Bốn lượt đầu có 28 lần tắt nóng: 4.483 bài đã báo nhận, **mất 0, trùng 0, sai người hoặc sai điểm 0**. Chạy lại sau khi sửa theo Codex: 4 lần tắt nóng, 726 bài, cũng 0.

## Còn hở
- Mất điện có thể mất khoảng 0,3 giây cuối vì ổ đĩa được ép ghi theo nhịp đó. **NOT TESTED** bằng cách rút điện thật.
- Bài **luyện tập** đang làm dở chưa được cất, chỉ có bài kiểm tra.
- Lời nhắn chưa tới máy học sinh thì mất nếu máy thầy cô tắt đúng lúc đó. Tiết học, chế độ lớp và bài đang giao thì còn.
