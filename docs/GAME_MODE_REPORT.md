# Năm chế độ chơi (2.21.0-beta.1, 27/12/2026)
Luồng: chọn bộ câu hỏi, chọn chế độ, thiết lập, mời lớp, chơi, xem báo cáo. Đổi chế độ hoặc chơi lại đều giữ nguyên bộ câu. Ảnh chụp app thật nằm ở `docs/screenshots-2.21/`.

## Cấu trúc
Không có hệ thống chấm điểm thứ hai. Mọi chế độ dùng `gradeQ` trong `grade.js`, qua một chỗ duy nhất là `arenaGrader` trong `lan.js`.

| Tầng | Tệp |
|---|---|
| Danh sách chế độ và các móc nối | `quiz/engine.js` |
| Mỗi em một tiến độ (Thông thường, bốn cách thi Nhóm) | `quiz/flow.js` |
| Luật từng chế độ | `quiz/solo.js`, `test.js`, `group.js`; Leo núi vẫn ở `lan.js` |
| Giấu đáp án trước khi gửi | `quiz/hide.js` |
| Báo cáo, đề ôn, Excel | `quiz/report.js` |
| Giao diện thầy cô | `src/ic3/modes-hub.js`, `flow-teacher.js`, `modes.css` |
| Giao diện học sinh | `src/ic3/world/flow-client.js`, `flow.css` |

## Từng chế độ
**Thông thường.** Câu đúng 1000 điểm. Thưởng tốc độ mặc định tắt, bật thì từ 600 đến 1000. Từ câu đúng thứ ba liền nhau thêm 100. Đúng ba câu liền nhận Kính lúp, Nhân đôi hoặc Khiên. Câu sai quay lại sau 3 câu, đúng được nửa điểm. Hết đề thì ôn lại câu còn sai, không tính điểm trò chơi. Thời gian đọc lời giải không tính vào tốc độ.

**Đỉnh cao tinh thông.** Mốc 70, 80, 90, 100% hoặc tự nhập từ 50. Giới hạn 2, 3, 4, 6 lượt mỗi câu hoặc không giới hạn. Hết lượt thì đi tiếp nên không bị kẹt; chưa đủ mốc thì không tính là lên đỉnh.

**Sân chơi.** 7 trò chạy được. Xem `GAME_PROGRESS.md`.

**Kiểm tra.** Bài lưu trên máy thầy cô sau mỗi lần chọn, máy em giữ thêm bản nháp để gửi lại. Đáp án không gửi xuống máy em cho tới khi thầy cô cho xem. Không cộng XP. Tắt hết âm thanh. Điểm, thứ hạng của bạn không gửi xuống.

**Nhóm.** So sánh công bằng khi đội lệch người:
| Cách thi | Cách tính |
|---|---|
| Điểm trung bình, Đối đầu | Trung bình điểm các em |
| Cộng điểm cả đội | Tổng điểm, quy về sĩ số đội đông nhất |
| Tiếp sức, Thảo luận | Mỗi đội một dãy câu giống nhau, sĩ số không ảnh hưởng |
| Hợp tác | Cả lớp cùng đạt mốc số câu đúng |

Tiếp sức bỏ qua em rớt mạng. Thảo luận chốt khi quá nửa số em chọn giống nhau, hoặc đội trưởng chốt; cả đội đã trả lời mà chia đều quá 15 giây thì lấy ý đội trưởng.

## Điểm học tập và điểm trò chơi
Hai số tách riêng. Điểm học tập là số câu đúng **ngay lần đầu**, quy về thang 10. Thành thạo là số câu làm đúng sau khi luyện. Vật phẩm, tốc độ, chuỗi chỉ ảnh hưởng điểm trò chơi. Riêng Tiếp sức chỉ tính những câu tới lượt em.

## Kiểm thử
| Chế độ | App thật, 2 máy học sinh và 40 học sinh ảo | Mô phỏng 48 em, tắt nóng máy thầy cô giữa giờ |
|---|---|---|
| Thông thường | Trọn trận | Đạt |
| Leo núi | Vào trận, dừng, xem kết quả; chưa leo tới đỉnh trên máy học sinh | Đạt |
| Kiểm tra | Trọn bài, tải lại trang, tắt app thầy cô giữa giờ rồi mở lại, công bố đáp án | Đạt, không mất bài |
| Nhóm: Tiếp sức | Trọn trận | Đạt |
| Nhóm: Thảo luận | Nêu ý kiến, đội trưởng chốt, chưa hết đề | Đạt |
| Nhóm: Đối đầu, Hợp tác | Tới màn kết quả | Đạt |
| Nhóm: Điểm trung bình, Cộng điểm | Không chạy riêng trong app thật | Đạt |
| Sân chơi | Đua xe mở từ giao diện mới; Cổ điển, Kéo co, Hacker, Quán cà phê vào trận được | Rung chuông vàng, Đua xe đạt |

Số đo ở `MULTIPLAYER_TEST_REPORT.md`. Phần chưa thử ở `KNOWN_ISSUES.md`.

## Lỗi tìm thấy khi thử và đã sửa
- Leo núi không ghi lại trận, máy thầy cô tắt là mất hết. Nay mở lại được.
- Thảo luận có thể kẹt mãi khi ý kiến chia đều.
- Máy thầy cô tắt ngay sau khi nhận đáp án thì câu trên máy em bị khoá. Nay câu tự mở lại.
- Báo cáo Tiếp sức tính câu của bạn là câu em bỏ trống.
- Xem lại câu ghép nối trong bài kiểm tra bị lệch thứ tự.
- Vật phẩm Gợi ý của Leo núi không có tác dụng (lỗi cũ).

## Antigravity
Hết hạn mức tới khoảng 21 giờ ngày 01/01/2027, **chưa làm phần nào**. Giao diện năm thẻ, tranh và mã do Claude làm.
