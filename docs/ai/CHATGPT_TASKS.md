# P-20 (2.24.0)
**Lời nhắc, dán nguyên:**

> Dự án IT Island, app dạy Tin học cho học sinh lớp 3 tới 9. Dán ảnh đăng nhập, trang chủ, đảo, câu hỏi trên điện thoại từ `docs/screenshots-web`. Hỏi: học sinh lớp 3 lần đầu mở web sẽ vướng ở đâu, câu chữ nào khó hiểu, nên bỏ bớt gì. Không gửi tên hay điểm học sinh thật. Trả lời bằng tiếng Việt, nói rõ điều chưa kiểm được.

Kết quả: chưa có.

---
# Việc cho ChatGPT, 2.23.0 (P-10)
Dán đoạn dưới vào ChatGPT, đính kèm `docs/noi-dung-mau/45-cau.json` và `src/ic3/learn/lessons.js`.

> Bạn là chuyên gia sư phạm tin học cho học sinh Việt Nam 11 đến 15 tuổi. IT Island là ứng dụng luyện IC3 chạy trong phòng máy. Học sinh chán câu hỏi dài, đoán mò, không hiểu thuật ngữ, thuộc vị trí đáp án. Mục tiêu là các em tự hiểu rồi tự giải câu gốc.
> Tệp JSON có 45 câu. "goc" là câu gốc, không được sửa. "giup" là phần hỗ trợ: easy, short, real, h1, h2, why, no (phản hồi từng phương án sai), eq (câu vận dụng). Tệp lessons.js có tám bài học 6 bước.
> Hãy tìm: gợi ý lộ đáp án bằng lời khác, câu khó hiểu với học sinh lớp 6, phản hồi chê hoặc chung chung, câu vận dụng chỉ đổi vài chữ, sai kiến thức, ví dụ gây hiểu lầm. Không khen.
> Trả lời hai phần. Phần 1: bảng mã câu, trường, vấn đề, câu sửa đề nghị. Phần 2: JSON cùng cấu trúc, chỉ gồm các câu cần sửa, giữ nguyên id, sig, goc, và "giup" đầy đủ mọi trường.

Nhập phần 2 ở Xưởng câu hỏi, Nhập kết quả AI. Mọi câu sẽ chờ duyệt lại.

---
# Bản trước
# Việc của ChatGPT
Không gọi trực tiếp được từ đây. Vai trò đánh giá luật chơi của bản này đã giao cho Codex (X-02). ChatGPT **chưa tham gia**.
## P-01: Phê bình trải nghiệm
- **AI phụ trách:** ChatGPT
- **Được sửa:** Không sửa tệp
- **Tệp liên quan:** `docs/GAMEPLAY_REPORT.md`, `docs/screenshots-2.21.1/`
- **Phụ thuộc:** Thầy cô chép tay
- **Yêu cầu:** Đứng ở góc nhìn học sinh lớp 4 và thầy cô đứng lớp
- **Nghiệm thu:** Tối đa 10 góp ý, xếp theo mức ảnh hưởng, có cách sửa
- **Lệnh kiểm thử:** Không
- **Trạng thái:** BLOCKED
- **Kết quả thực tế:** Chưa có

## Lời nhắc chép nguyên khối cho ChatGPT
```
Bạn là giám đốc trò chơi và người thiết kế trải nghiệm cho trẻ em.
IT Island là app Electron dạy tin học cho học sinh lớp 3 đến 6. Sân chơi 2.21.1 có năm trò mới: Bảng ô tri thức, Kéo co 1vs1, Đường đua đỉnh núi, Bí mật két sắt, Đấu trường năng lượng.
Tôi đính kèm GAMEPLAY_REPORT.md và các ảnh chụp màn hình trong screenshots-2.21.1. Với từng trò hãy trả lời: học sinh lớp 4 có hiểu phải làm gì trong 10 giây đầu không; chỗ nào em giỏi thắng quá sớm hoặc em yếu bỏ cuộc; chữ nào dài hoặc khó; thầy cô nhìn màn chiếu có biết trận đang tới đâu không. Chọn 10 góp ý quan trọng nhất, mỗi góp ý một câu lý do và một câu cách sửa.
Không chép hình, nhân vật, mã của sản phẩm khác. Không đọc cloud.json, .env, hồ sơ học sinh. Không commit, không push.
Trả lời bằng tiếng Việt. Ghi rõ điều nào bạn đã xem thật, điều nào chỉ suy đoán.
```
