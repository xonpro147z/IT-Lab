# Chơi chung web và desktop
**Thật:** một trình duyệt Chrome và một app desktop cùng lớp, mỗi bên thấy bên kia trên đảo. Hai trình duyệt WebKit và hai Chrome cũng vậy.

**Mô phỏng** (`npm run test:multiplayer`): nửa lớp đi cổng web, nửa lớp đi cổng desktop, cùng một máy chủ. Mọi máy ảo chạy trên một máy tính 2 nhân, không có Wi-Fi, không có đồ hoạ.

| Số em | Web + desktop | Mỗi em thấy | Vị trí P95 web / desktop | Kênh thời gian thực P95 | CPU máy chủ | RAM |
|---|---|---|---|---|---|---|
| 5 | 2 + 3 | 4 bạn | 1,5 / 1,6 ms | 0,6 ms | 2,1% | 104 MB |
| 10 | 5 + 5 | 9 bạn | 1,5 / 1,4 ms | 0,5 ms | 3,6% | 110 MB |
| 20 | 10 + 10 | 19 bạn | 1,2 / 1,1 ms | 0,5 ms | 4,5% | 126 MB |
| 30 | 15 + 15 | 29 bạn | 1,9 / 1,5 ms | 0,7 ms | 5,6% | 140 MB |
| 48 | 24 + 24 | 47 bạn | 1,3 / 1,4 ms | 0,6 ms | 7,1% | 161 MB |

Không ai rớt. Lớp không bị chia thành nhiều đảo. CPU tính theo một nhân.

Máy chủ vẫn giữ quyền quyết định điểm, Coin và kết quả trò chơi như trước. Web không có đường tắt nào riêng.

**Chưa kiểm thử:** 48 máy thật, Wi-Fi trường, điện thoại khoá màn hình giữa trận.
