# Phụ thuộc Electron
| Nơi | Dùng gì | Trên web |
|---|---|---|
| `main.js` | Cửa sổ, cập nhật, hộp thoại tệp | Không chạy. Mở và lưu tệp dùng ô chọn tệp và tải xuống của trình duyệt |
| `preload.js` | `contextBridge`, `ipcRenderer` | Chạy nguyên văn với `ipcRenderer` giả lập |
| `ic3main.js` | IPC học sinh | `src/web/ipc.js` gọi thẳng `/api/*` của máy thầy cô |
| `ic3main.js` | IPC giáo viên (`ic3:t:*`, 71 việc) | Thiết bị đã ghép nối gọi 14 kênh trong danh sách cho phép, qua đúng hàm cũ |
| `lan.js`, `ws.js`, `rt-server.js` | Chỉ Node | Dùng chung, không cần Electron. `ws.js` thêm một dòng trả lời giao thức con |
| `rt-client.js`, `live-client.js` | Node hoặc trình duyệt | Cùng một tệp chạy hai nơi |

Trang trong `src/` không gọi `require`. Không thêm thư viện giả lập Node nào vào trang.
