# AUDIT – IT Island (cập nhật 2026-12-11)

| # | Mức | Vấn đề | Trạng thái |
|---|-----|--------|-----------|
| A1 | Critical | Mã băm mật khẩu HS công khai ở `acc/`, `prof/` ghi được bằng mã đó | DONE 1.51.0 |
| A2 | Critical | HS đọc được hồ sơ/tiến độ HS khác | DONE GĐ1a |
| A3 | Critical | `sets/` đọc công khai → lộ đáp án mọi đề | DONE 1.51.0 (chỉ lớp được giao) |
| A4 | High | GV sửa/xoá được đề GV khác | DONE 1.51.0 (`setsBy`) |
| A5 | High | LAN tin điểm/XP máy HS tự khai, gửi lặp vô hạn | DONE 1.51.1 (kẹp) + 1.52.0 (chấm lại ở máy GV) |
| A6 | Critical | Đáp án vẫn nằm trong đề tải xuống máy HS (chấm ở máy HS) | DONE 1.53.0 cho đề chính thức qua LAN; đề luyện tập vẫn kèm đáp án (cần để chấm từng câu) |
| A7 | High | Kết quả online chưa gửi về GV phụ trách | TODO |
| A8 | High | XP/coin/vật phẩm trong `prog` do HS tự ghi | TODO |
| A9 | Medium | `tch/` (họ tên, email GV) đọc công khai | TODO |
| A10 | Medium | LAN `/api/sets` không kiểm lớp, ai trong mạng cũng tải được | TODO |
| A11 | Low | SHARD_MAX=12 chỉ áp Internet; LAN không giới hạn (đúng yêu cầu 48 HS) | OK, không đổi |
