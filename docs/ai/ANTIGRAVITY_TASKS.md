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
