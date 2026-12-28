# Hiệu năng bản web
## Tải trang
| | Lần đầu | Mở lại |
|---|---|---|
| Từ đăng nhập tới lúc đi được trên đảo | 14,7 MB, 3,9 giây | 0,05 MB, 2,7 giây |

Mở lại chỉ hỏi thẻ ETag. Đo bằng Chrome có hồ sơ lưu trên đĩa. Cửa sổ ẩn danh tải lại 6,7 MB vì không giữ tệp mô hình lớn.

## 48 máy mở cùng lúc
Đo giữa các tiến trình trên một máy: mọi em tải xong 14 MB sau 2,0 giây, mở lại 0,4 giây, máy chủ dùng khoảng một nhân CPU và 159 MB RAM.

Mạng thật sẽ chậm hơn nhiều. Phép tính: cả lớp cần khoảng 670 MB. Dây mạng 1 Gbps từ máy thầy cô mất chừng 6 giây, 100 Mbps chừng 1 phút, Wi-Fi có thể vài phút. Nên cho lớp mở trước giờ học một lần.

## Vẽ hình
Máy thử không có card đồ hoạ nên chỉ ghi khối lượng vẽ: 230 lượt vẽ, 385 nghìn tam giác, 82 ảnh, mức đồ hoạ tự hạ xuống 8. Vẽ bằng phần mềm được 17 hình/giây. **Chưa có số FPS trên máy thật.** Các mức đồ hoạ và bộ tự chỉnh dùng chung với desktop.

Chạy lại: `node tools/web/load-web.js --n 48 --json ket-qua.json`.
