# A-20 (2.24.0)
**Lời nhắc, dán nguyên:**

> Dự án IT Island, app dạy Tin học cho học sinh lớp 3 tới 9. Chạy `npm run dev:web`, mở trên một điện thoại Android và một iPhone thật. Thử đi, xoay, lái xe, gõ chữ khi bàn phím ảo hiện. Chỉ sửa `src/web/touch.js`, `src/web/touch.css`. Chụp ảnh trước và sau. Trả lời bằng tiếng Việt, nói rõ điều chưa kiểm được.

Kết quả: chưa có.

---
# Việc cho Antigravity, 2.23.0 (A-10)
> Dự án Electron IT Island, JavaScript thuần, không thư viện giao diện. Chỉ sửa `src/ic3/learn/learn.css`, `byte.js`, `scenes.js`.
> Việc: (1) làm 11 tư thế của Byte chuyển động mềm hơn; (2) làm đẹp hình trong tám hoạt cảnh; (3) dùng khoảng trống bên phải khung cảnh tốt hơn.
> Giữ nguyên: tên các tư thế trong POSES, cấu trúc dữ liệu cảnh (v, b, di, hien, an, chu, mau, sang, doi), phụ đề, giảm chuyển động, lớp `byte-calm`. Lớp CSS mới phải nằm dưới .lr, .gmd, .hoc, .smk hoặc có tiền tố hc-, bt-.
> Kiểm: `node --test test/unit/learn.test.js test/unit/hieu.test.js` phải đạt. Chụp ảnh trước và sau ở 1024×768 và 1920×1080. Không đẩy GitHub.

---
# Bản trước
# Việc của Antigravity
Hết hạn mức, mở lại khoảng 21 giờ 01/01/2027. **Chưa tham gia** bản này.
## A-01: Trau chuốt chuyển động
- **AI phụ trách:** Antigravity
- **Được sửa:** `src/ic3/world/{grid3d,summit3d,vault3d,energy3d}.js`
- **Tệp liên quan:** `showkit.js`, `minikit.js` (chỉ đọc)
- **Phụ thuộc:** Hạn mức mở lại; làm trên nhánh git riêng
- **Yêu cầu:** Dùng `many()` cho vật lặp, `calm()` thì bỏ chuyển động trang trí, không thêm thư viện, không tạo WebGLRenderer mới
- **Nghiệm thu:** Lượt vẽ không tăng quá 10% so với PERFORMANCE_REPORT.md
- **Lệnh kiểm thử:** `node --test test/unit/*.test.js`, `python3 tools/ui-studio/measure5.py 10`
- **Trạng thái:** BLOCKED
- **Kết quả thực tế:** Chưa có

## Lời nhắc chép nguyên khối cho Antigravity
```
Bạn làm hình ảnh 3D bằng three.js r170.
IT Island là app Electron dạy tin học cho học sinh lớp 3 đến 6. Sân chơi 2.21.1 có năm trò mới: Bảng ô tri thức, Kéo co 1vs1, Đường đua đỉnh núi, Bí mật két sắt, Đấu trường năng lượng.
Đọc docs/ai/ARCHITECTURE.md, docs/DESIGN_SYSTEM.md, docs/PERFORMANCE_REPORT.md. Chỉ sửa bốn tệp grid3d.js, summit3d.js, vault3d.js, energy3d.js trong src/ic3/world. Việc cần làm: (1) nhân vật leo dây leo có động tác tay chân thật thay vì đứng nhún; (2) sóng nước quanh các đảo và hào nước; (3) máy quay lia một vòng khi có đội thắng. Màn hình không được quyết định ai đúng, ai thắng, chỉ vẽ theo dữ liệu nhận được.
Không chép hình, nhân vật, mã của sản phẩm khác. Không đọc cloud.json, .env, hồ sơ học sinh. Không commit, không push.
Trả lời bằng tiếng Việt. Ghi rõ điều nào bạn đã xem thật, điều nào chỉ suy đoán.
```
