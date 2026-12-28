# Đưa lên Internet
**Chưa triển khai thử.** Máy chủ đã chạy được ở máy cục bộ và qua chứng chỉ tự kí. Docker chưa dựng thử vì máy làm việc không chạy được Docker. Chưa mua tên miền, hosting hay dịch vụ nào.

**Giới hạn hiện nay:** bản máy chủ chỉ có phần học sinh. Chưa có trang giáo viên, giao bài, báo cáo. Một máy chủ là một trường, dữ liệu nằm trong tệp ở `THL_DATA`.

## Các bước
1. `npm run build:web`, chép thư mục `dist-web/it-island-web-2.24.0` lên máy chủ có Node 18 trở lên.
2. Nhập tài khoản: `node tools/web/start.js --acc danh-sach.csv --data /duong-dan/du-lieu`, rồi xoá tệp CSV.
3. Đặt `PORT`, `THL_DATA`, `THL_HOSTS`, `THL_PROXY=1` theo `env.example`.
4. Đặt máy chủ HTTPS phía trước. Ví dụ Caddy, tự xin chứng chỉ, chuyển tiếp cả WebSocket:
```
ten-mien-cua-truong {
    reverse_proxy 127.0.0.1:3000
}
```
5. Chỉ mở cổng 80 và 443 ra ngoài. Không mở cổng 3000.
6. Sao lưu `THL_DATA` hằng ngày.

Không chạy bản này trên Internet mà thiếu HTTPS. Hỏi ý kiến nhà trường và phụ huynh trước khi đưa thông tin học sinh ra ngoài trường.
