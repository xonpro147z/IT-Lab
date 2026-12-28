# KNOWN ISSUES (1.59.0)

- **XP/xu/vật phẩm tự luyện** (`prog/`) do máy HS tự ghi → chỉ là tiến độ tự luyện, sửa được bằng DevTools. Điểm **chính thức** chỉ có ở: đề chấm trên máy GV (LAN), Đấu trường (máy GV quyết định). Muốn chống sửa XP trên Internet cần máy chủ miễn phí (Cloudflare Worker) – chưa làm, cần thầy/cô đồng ý.
- **Đề kiểm tra chính thức** chỉ làm qua LAN (không đưa lên Firebase vì chưa có máy chủ chấm).
- **classId** = tên trường + tên lớp chuẩn hoá (`classkey.js`); chưa có bảng trường/lớp riêng → tên trường trong "Lớp phụ trách" phải trùng tên trường của học sinh (bỏ qua dấu, hoa thường, khoảng trắng).
- **ADMIN chính gắn với UID của app GV trên một máy**: cài lại app/đổi máy thì sửa `owner/uid` trong Firebase Console.
- **Lớp chưa dùng tài khoản HS** (máy GV không có danh sách tài khoản): LAN vẫn cho vào bằng tên + lớp để không mất khả năng 48 HS – khi đó tên/lớp do HS khai.
- **Phiên LAN** mất khi máy GV khởi động lại → máy HS tự đăng nhập lại bằng tài khoản vừa dùng; khởi động lại app HS thì phải nhập lại mật khẩu.
- Đăng nhập Google cho học sinh: **không làm** (thầy/cô chọn giữ tài khoản GV cấp).
- Chưa chạy: Electron E2E, rút dây mạng thật, build Windows trong môi trường này.

## Bảng vẽ hiểu đề (chưa phát hành)
- Chưa thử với khoá Gemini thật: mới kiểm bằng câu trả lời giả lập. Chất lượng bảng AI vẽ cần thầy cô xem lại.
- Chưa đo trên máy 2 GB. Máy bật "giảm chuyển động" thì bảng hiện từng phần, không vẽ nét.
- Máy học sinh bản cũ bỏ qua bảng vẽ, vẫn làm bài bình thường.

## 1.70.0
- AI lời giải chạy trên máy giáo viên (cần khoá Gemini); học sinh không gọi AI trực tiếp – đề nào chưa có lời giải thì thẻ Lời giải chỉ nêu đáp án đúng + gợi ý chung.
- Dấu * đơn dùng làm in nghiêng: phép nhân viết liền (2*3) không bị đổi, nhưng " *chữ* " có dấu cách hai bên sẽ thành nghiêng.
- Cờ là khối mỏng: mặt sau cờ Đảng thấy búa liềm bị lật gương.

## 1.68.0
- Vườn sau trường: ~9.000 khóm cỏ + 4.200 hoa (máy yếu 45%, máy rất yếu 25%) – chưa đo FPS trên máy thật; cả đồng cỏ tự ẩn khi em đi xa >120 m.
- Khi ngồi xích đu, nhân vật không đung đưa theo ghế.

## 1.67.0
- XP/nhiệm vụ lưu localStorage theo máy; học sinh đổi máy sẽ không mang theo tiến độ nhiệm vụ trong ngày (XP tổng vẫn theo hồ sơ).
- Ôn luyện: XP chỉ cộng khi kết thúc lượt; từng câu chỉ đẩy tiến độ nhiệm vụ.
- Đồ mới chỉ kiểm tra bằng ảnh render; một số món (ô dù, kiếm) có thể xuyên tóc/mũ ở vài tư thế.
- Vườn sau trường: thêm ~150 mesh (hàng rào/viền hoa dùng Instanced) – chưa đo FPS trên máy 2 GB.

## 1.66.0
- "Lag khi đứng yên, đi lại thì đỡ" chưa tái hiện được trên Chrome GPU phần mềm (đo JS < 6% thời gian khung hình, cả khi đứng lẫn đi). Đã sửa phần đo được (mùa Giáng sinh: đèn + tuyết). Nếu còn: bật Cài đặt › Chất lượng = Thấp và đo lại trên máy thật (DevTools › Performance khi đứng yên 10 giây).
- Vườn hoa là riêng từng học sinh trên máy đó (giống Nông trại), chưa đồng bộ cho cả lớp xem chung.
- Đổi Chất lượng sang Thấp trong lúc chơi chưa giảm số hạt tuyết ngay (áp dụng khi mở lại Đảo).
- Chọn chủ đề: nhóm Lắp ráp máy tính / Luyện gõ / Lập trình chỉ hiện khi thầy cô có đề thuộc nhóm đó (ngân hàng IC3 có sẵn không có câu loại này).

## 1.76.0
- Lộ trình/sao/điểm MOS lưu theo máy (như tiến độ Office cũ) – huy hiệu thì lưu vào hồ sơ em đang đăng nhập. Hai em dùng chung máy sẽ thấy chung tiến độ Office.
- Dự án AI tạo: AI có thể đặt nhiệm vụ đã "đúng sẵn" (vd. in đậm hàng đã đậm) – thầy cô xem lại danh sách nhiệm vụ trước khi giao, bấm ✕ Bỏ dự án chưa ổn.
- Thi thử MOS đi một chiều (không quay lại dự án trước) vì mỗi dự án mở tệp mới.
- Trộn thư chỉ có danh sách mẫu + "Type a New List"; chưa đọc danh sách từ tệp Excel em tự lưu.
- Đề dự án mới viết bằng tiếng Việt; khi chọn English, nhiệm vụ vẫn hiện tiếng Việt.

## 1.80.0
- Bài ở nhà chỉ lên mạng khi HS **đăng nhập tài khoản** (không phải chế độ khách) và GV đã dán Quy tắc mới. Điểm bài luyện tập do máy HS tự chấm (như LAN); đề chính thức máy GV chấm lại.
- Máy GV chỉ kéo bài của các em trong lớp mình phụ trách, tối đa 300 bài/em mỗi lần (lần sau kéo tiếp).
- Bài `res/` quá 1 năm được máy GV tự dọn (từ 1.80.1); lớp không còn GV nào mở app thì bài cũ nằm lại.
- Mỗi lượt luyện gõ ở nhà cũng là 1 bài trên mạng (≈1 KB) – nhiều nhưng vẫn nhỏ so với 1 GB.

## 1.83.0
- Kéo co vẽ tới 48 nhân vật 3D: máy yếu nên để Cài đặt › chất lượng Thấp (chỉ vẽ 8 em mỗi đội).
- Bản HS cũ (trước 1.83) vào phòng Kéo co mới sẽ không có màn tự làm – cập nhật cả máy HS.
