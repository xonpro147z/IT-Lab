# Cài như ứng dụng (PWA)
| Tình huống | Điều xảy ra |
|---|---|
| `http://192.168…` trong lớp | Dùng bình thường, có thể thêm lối tắt. Trình duyệt **không** cho cài PWA hay mở khi mất mạng |
| HTTPS hoặc localhost | Có manifest, biểu tượng, service worker, trang báo mất mạng |

Đã thử trên localhost bằng Chrome: tắt mạng rồi mở lại phần học được. Trang chưa từng mở hiện "Chưa thấy máy của thầy cô". Kho lưu không chứa tài khoản, điểm, đề, ảnh đề hay trang giáo viên.

Bản mới: service worker luôn hỏi máy chủ trước, mất mạng mới dùng bản đã lưu, nên không kẹt bản cũ.

Đảo khi mất hẳn máy thầy cô: chưa thử. Chưa cài thử trên điện thoại.
