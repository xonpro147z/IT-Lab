# Việc của Claude
## C-01: Câu trả lời đã báo nhận không được mất
- **AI phụ trách:** Claude
- **Được sửa:** `quiz/keep.js`, `quiz/engine.js`, `lan.js`, `quiz/test.js`, `flow-client.js`
- **Tệp liên quan:** `test/unit/keep.test.js`
- **Phụ thuộc:** X-01
- **Yêu cầu:** Ghi xuống đĩa trước khi trả lời máy em
- **Nghiệm thu:** Tắt nóng giữa trận: 0 câu đã báo nhận bị mất, 0 lệch đúng lần đầu
- **Lệnh kiểm thử:** `node --test test/unit/keep.test.js`, `node tools/quiz/load-self.js --n 48 --q 10`
- **Trạng thái:** DONE
- **Kết quả thực tế:** Đạt, số đo ở MULTIPLAYER_TEST_REPORT.md

## C-02: Luật năm trò
- **AI phụ trách:** Claude
- **Được sửa:** `quiz/play.js, grid.js, duel.js, summit.js, safe.js, energy.js, engine.js`
- **Tệp liên quan:** `quiz/flow.js`, `quiz/group.js`
- **Phụ thuộc:** X-02
- **Yêu cầu:** Chấm trên máy thầy cô, dùng chung ngân hàng câu và báo cáo
- **Nghiệm thu:** Bài thử riêng cho từng trò, mô phỏng 48 em
- **Lệnh kiểm thử:** `node --test test/unit/play5.test.js`
- **Trạng thái:** DONE
- **Kết quả thực tế:** 17 bài đạt

## C-03: Mô hình và sân 3D
- **AI phụ trách:** Claude
- **Được sửa:** `tools/blender-architecture/play5.py`, `src/ic3/world/{grid3d,summit3d,vault3d,energy3d}.js`, `tug3d.js`
- **Tệp liên quan:** `showkit.js`, `minikit.js`
- **Phụ thuộc:** C-02
- **Yêu cầu:** Vẽ gộp, ba mức hình, một WebGLRenderer, trả bộ nhớ
- **Nghiệm thu:** Đổi trò liên tục không tăng bộ nhớ
- **Lệnh kiểm thử:** `python3 tools/ui-studio/measure5.py 10`
- **Trạng thái:** DONE
- **Kết quả thực tế:** Số đo ở PERFORMANCE_REPORT.md. FPS chưa đo

## C-04: Giao diện
- **AI phụ trách:** Claude
- **Được sửa:** `src/ic3/world/play-client.js, play.css`, `src/ic3/play-teacher.js, play-info.js, modes-hub.js, modes.css, arena-teacher.js`
- **Tệp liên quan:** `arena-client.js`
- **Phụ thuộc:** C-02, C-03
- **Yêu cầu:** Đủ giới thiệu, chơi, đúng, sai, tạm dừng, kết thúc, báo cáo
- **Nghiệm thu:** Chạy trong app thật, ảnh ở docs/screenshots-2.21.1
- **Lệnh kiểm thử:** Chạy tay theo HANDOFF.md
- **Trạng thái:** DONE
- **Kết quả thực tế:** Đã chạy cả năm trò với một app thầy cô, hai app học sinh và 20 học sinh ảo

## C-05: Kiểm thử và đóng gói
- **AI phụ trách:** Claude
- **Được sửa:** `docs/`, `package.json`
- **Tệp liên quan:** toàn bộ
- **Phụ thuộc:** C-01 đến C-04
- **Yêu cầu:** Không báo đạt nếu chưa chạy
- **Nghiệm thu:** Giải nén ZIP ra thư mục sạch, chạy lại bài thử
- **Lệnh kiểm thử:** `node --test test/unit/*.test.js`
- **Trạng thái:** DONE
- **Kết quả thực tế:** Xem INTEGRATION_REPORT.md
