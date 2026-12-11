# KNOWN ISSUES

- **Đáp án đề kiểm tra lộ qua DevTools**: máy HS nhận đề kèm đáp án để chấm và hiện đáp án. Hướng sửa: đề có cờ `exam` thì máy GV (LAN) / Cloudflare Worker (Internet) gửi đề đã bỏ trường `a`, HS nộp `ans`, máy chủ chấm (`grade.js` đã sẵn).
- **Câu `hot` có ảnh**: máy HS tự báo trúng vùng 'box', máy GV chưa kiểm toạ độ.
- **XP/coin online**: lưu trong `prog` do HS ghi → sửa được bằng DevTools. Cần ghi phần thưởng qua máy chủ tin cậy.
- **Kết quả online**: chưa có nhánh `sub/` theo GV phụ trách.
- Chưa chạy thử 48 HS LAN, E2E Electron, đóng gói Windows trong môi trường này.
