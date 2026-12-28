# Phối hợp AI, bản 2.24.0
| AI | Kết nối thật | Đã góp |
|---|---|---|
| Claude | CONNECTED | Toàn bộ thiết kế, mã, kiểm thử, tài liệu |
| Codex | CONNECTED từ 22:06 ngày 28/12/2026, trước đó máy thầy cô mất kết nối | Góp ý bảo mật dựa trên bản tóm tắt, tám điểm, ba điểm đã sửa. Lượt hỏi đầu Codex từ chối vì câu hỏi viết theo hướng tìm lỗ hổng, lượt sau hỏi bản vá thì trả lời. Không sửa tệp, không chạy bài kiểm nào |
| Gemini, Antigravity | QUOTA_EXHAUSTED, còn khoảng 95 giờ | Không góp gì |
| ChatGPT | MANUAL_HANDOFF_REQUIRED | Không góp gì |

Lời nhắc sẵn cho từng AI nằm trong `docs/ai/`. Không mua thêm hạn mức.

---
# Bản trước
# Cộng tác giữa các AI, bản 2.23.0
| AI | Kết nối thật | Đã làm |
|---|---|---|
| Claude | Có | Toàn bộ mã, hình Byte, hoạt cảnh, 45 câu, bài học, kiểm thử, tài liệu |
| Codex | Có, chỉ đọc | Lượt 1: nêu 30 câu gốc nên xem lại và 12 hiểu lầm hay gặp. Lượt 2: soát 16 ý kiến thức và cách nói của báo cáo |
| Gemini, Antigravity | Hết hạn mức, hỏi lại tối 28/12, còn khoảng 96 giờ | Không tham gia. Claude làm thay phần hình ảnh |
| ChatGPT | Không có kết nối | Không tham gia. Claude làm thay phần sư phạm |

Từ lượt 2 của Codex đã sửa: lời cảnh báo khi xếp một cột, xoá trên USB flash, chương trình nạp vào RAM, PDF và phông chữ, BCC khi trả lời tất cả, giấy phép ND, câu chữ của dấu hiệu đọc đề. Việc đang chờ từng AI nằm ở `docs/ai/`.

---
# Bản trước
# Cộng tác giữa các AI, bản 2.22.0
| AI | Kết nối thật | Đã làm |
|---|---|---|
| Claude | Có | Toàn bộ mã, giao diện, kiểm thử, tài liệu |
| Codex | Có, chỉ đọc | Lượt 1: đọc mã, tìm 10 lỗi dữ liệu, đúng cả 10. Lượt 2: soát giao thức lớp học theo mô tả, nêu 8 mục, 4 mục đã sửa |
| Gemini, Antigravity | Hết hạn mức | Không tham gia |
| ChatGPT | Không có kết nối | Không tham gia |

Lượt 2 Codex chưa đọc được mã mới vì máy thầy cô chưa có bản này. Thiết kế do Claude làm thay, **chưa AI nào khác xem giao diện**. Không dùng API trả phí, không gửi dữ liệu học sinh.

---
# Bản trước
# Cộng tác giữa các AI, bản 2.21.1-beta.1
| AI | Kết nối thật | Tham gia thật | Đã làm | Tệp đã sửa |
|---|---|---|---|---|
| Claude | Có | Có | Toàn bộ mã, mô hình, giao diện, kiểm thử, tài liệu | Mọi tệp của bản này |
| Codex | Có, chỉ đọc | Có, hai lần | Tìm nguyên nhân mất câu trả lời khi tắt máy; góp ý cân bằng năm trò | Không, chỉ trả lời bằng chữ |
| Antigravity | Hết hạn mức tới khoảng 21 giờ 01/01/2027 | Không | Chưa có | Không |
| Gemini | Chỉ có đường qua Antigravity, cùng hết hạn mức | Không | Chưa có | Không |
| ChatGPT | Không có kết nối | Không | Chưa có, đã soạn sẵn lời nhắc để thầy cô chép | Không |

## Codex đã đổi được gì
- **Mất dữ liệu:** Codex chỉ ra máy thầy cô báo nhận trước khi ghi đĩa và nêu sáu chỗ hở. Claude sửa, viết 9 bài thử. Mô phỏng 48 em: từ 8 đến 60 lượt mất mỗi trận xuống 0.
- **Cân bằng:** thời gian chọn đảo, ngưỡng chiếm thay, lực kéo, bệ nhảy, số chìa khoá, điểm hạ gục và thời gian bảo vệ lấy theo góp ý của Codex.

## Thay vai
Antigravity và Gemini hết hạn mức nên Claude làm phần hình. Vai đánh giá luật của ChatGPT giao cho Codex.

## Giới hạn
- Codex **chưa đọc mã** của năm trò, vì chỉ thấy bản 2.21 trên máy thầy cô. Việc này là X-03, còn TODO.
- Chưa AI nào ngoài Claude xem ảnh chụp giao diện.
- Không mua hạn mức, không dùng API trả phí, không gửi dữ liệu học sinh cho AI nào.
