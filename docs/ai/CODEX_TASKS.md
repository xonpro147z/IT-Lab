# X-21 (2.24.0)
**Lời nhắc, dán nguyên:**

> Dự án IT Island, app dạy Tin học cho học sinh lớp 3 tới 9. Đọc `web.js`, `web-pair.js`, `src/web/ipc.js`, `src/web/http.js`, `test/unit/web.test.js`. Chỉ đọc. Đề xuất bản vá và bài kiểm cho: vòng đời phiên khi thu hồi, WebSocket đang mở mà tài khoản bị xoá, bài chờ gửi khi đổi tài khoản, hai thẻ cùng lúc. Tối đa tám mục, ghi tệp và dòng. Trả lời bằng tiếng Việt, nói rõ điều chưa kiểm được.

Kết quả: chưa có.

---
# Việc cho Codex, 2.23.0 (X-12)
Làm sau khi mã 2.23 đã có trong `~/IT-Lab`. Chỉ đọc.
> Đọc `help-store.js`, phần `/api/help` và `cleanHl` trong `lan.js`, các hàm quanh `canAsk`, `openDec`, `checkPractice`, `goLesson` trong `src/ic3/ic3.js`, và `src/ic3/learn/sim-core.js`. Tìm đường nào khiến học sinh nhận lời giải trong lúc thi, nhật ký hl làm sai sổ điểm, mất nội dung đã duyệt, và nhiệm vụ thực hành chấm sai một cách làm đúng. Mỗi lỗi: tệp, dòng, cách tái hiện, mức độ.

---
# Bản trước
# Việc của Codex
Codex đọc được thư mục `~/IT-Lab` trên máy thầy cô và trả lời bằng chữ, không sửa tệp.
## X-01: Rà soát mất dữ liệu khi máy thầy cô tắt
- **AI phụ trách:** Codex
- **Được sửa:** Không sửa tệp, chỉ báo cáo
- **Tệp liên quan:** `lan.js`, `quiz/engine.js`, `quiz/test.js`, `flow-client.js`
- **Phụ thuộc:** Không
- **Yêu cầu:** Chỉ ra nơi mất, tệp và lý do
- **Nghiệm thu:** Mỗi nhận định có chỗ trong mã
- **Lệnh kiểm thử:** Không
- **Trạng thái:** DONE
- **Kết quả thực tế:** Tìm ra: báo nhận trước khi ghi đĩa, bản lưu bị xoá trước khi ghi xong kết quả, nhận đáp án sau giờ, bản cũ ghi đè bản mới, hàng đợi của máy em bỏ bớt bài, bài thử tải kiểm quá lỏng. Claude đã sửa và viết bài thử

## X-02: Rà soát cân bằng năm trò
- **AI phụ trách:** Codex
- **Được sửa:** Không sửa tệp
- **Tệp liên quan:** Bản mô tả luật
- **Phụ thuộc:** Không
- **Yêu cầu:** Con số cụ thể, lý do
- **Nghiệm thu:** Có phương án thay thế
- **Lệnh kiểm thử:** Không
- **Trạng thái:** DONE
- **Kết quả thực tế:** Các con số được dùng: lực kéo, bệ nhảy, dây leo, số chìa khoá, thời gian bảo vệ, điểm hạ gục, điều kiện cướp ô

## X-03: Đọc lại mã 2.21.1
- **AI phụ trách:** Codex
- **Được sửa:** Không sửa tệp
- **Tệp liên quan:** `quiz/{play,grid,duel,summit,safe,energy,keep}.js`, `play-client.js`
- **Phụ thuộc:** Thầy cô giải nén 2.21.1 vào `~/IT-Lab` trước, vì Codex chỉ đọc được bản trên máy đó
- **Yêu cầu:** Tìm lỗi thật, không góp ý phong cách
- **Nghiệm thu:** Danh sách lỗi kèm cách tái hiện
- **Lệnh kiểm thử:** `node --test test/unit/*.test.js`
- **Trạng thái:** TODO
- **Kết quả thực tế:** Chưa làm
