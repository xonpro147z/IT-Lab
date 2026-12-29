# Tình trạng từng AI
**Kiểm tra cho 2.25.0 (sáng 29/12/2026):** Codex CONNECTED, đọc mã 2.24.3 và nêu 8 lỗi, cả 8 đã sửa. Gemini CONNECTED (hạn mức mở lại), góp ý bố cục đảo và màu từng khu, phần lớn đã dùng. Antigravity không dùng tới. ChatGPT MANUAL_HANDOFF_REQUIRED, chưa có ý kiến nào từ ChatGPT trong bản này.

**Kiểm tra cho 2.24.0 (22:06, 28/12/2026):** Codex CONNECTED, trả lời một việc. Gemini và Antigravity QUOTA_EXHAUSTED, còn khoảng 95 giờ. ChatGPT MANUAL_HANDOFF_REQUIRED. Từ 21:00 tới 22:00 máy thầy cô mất kết nối nên Claude làm tiếp một mình.

**Kiểm tra lại cho 2.23.0 (20:35, 28/12/2026):** Codex CONNECTED, trả lời hai việc. Gemini và Antigravity QUOTA_EXHAUSTED, còn khoảng 96 giờ. ChatGPT MANUAL_HANDOFF_REQUIRED.

**Kiểm tra lại cho 2.22.0 (tối 28/12/2026):** Codex CONNECTED, trả lời hai việc. Gemini và Antigravity vẫn QUOTA_EXHAUSTED. ChatGPT vẫn MANUAL_HANDOFF_REQUIRED.

Lần trước:
Kiểm tra lúc 12:05 ngày 28/12/2026, trên máy của thầy cô qua các kết nối đã cấp quyền.
| AI | Trạng thái | Cách biết |
|---|---|---|
| Claude | CONNECTED | Đang chạy |
| Codex | CONNECTED | Gọi qua cầu nối, trả lời thật hai lần. Chỉ đọc `~/IT-Lab`, không sửa tệp |
| Antigravity | QUOTA_EXHAUSTED | Trả lời: "Individual quota reached… Resets in 105h4m45s", tức khoảng 21:10 ngày 01/01/2027 |
| Gemini | QUOTA_EXHAUSTED | Chỉ có đường qua Antigravity CLI. Không thấy Gemini CLI riêng |
| ChatGPT | MANUAL_HANDOFF_REQUIRED | Không có kết nối trực tiếp. Lời nhắc có sẵn trong CHATGPT_TASKS.md |
| Blender trên máy thầy cô | CONNECTED | Bản này không dùng tới, mô hình dựng bằng Blender 5.3 ở phía Claude |

Không mua thêm hạn mức, không dùng API trả phí, không đổi thông tin đăng nhập nào.
