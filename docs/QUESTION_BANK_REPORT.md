# Ngân hàng câu hỏi (2.19.0-beta.1)

Mở: Đề ôn luyện, Ngân hàng câu hỏi. Dữ liệu vẫn nằm trong các đề, không có kho thứ hai. Bộ nhập PDF, Word, Excel cũ giữ nguyên; Excel đúng mẫu mới thì vào màn xem trước.

## Làm được
- Nhập `.xlsx`, `.xlsm`, `.csv`. Sáu dạng: một đáp án, nhiều đáp án, đúng/sai, ghép nối, sắp xếp, chọn từ.
- Xếp theo chương trình (IC3 GS6 Level 1, 2, 3, Spark, Tin 3 đến 12), chủ đề, độ khó, khối.
- Xem trước, báo lỗi theo ô (ví dụ "Ô K6: Chưa ghi đáp án đúng"), sửa ngay tại chỗ. Dòng lỗi không nhập được.
- Tìm câu trùng trong tệp, trong các đề và trong bộ có sẵn. Trùng hẳn thì tự bỏ chọn; cùng câu hỏi khác đáp án thì chỉ báo.
- Ảnh chèn trong dòng Excel, hoặc chọn kèm tệp ảnh trùng tên ở cột Hình ảnh.
- Tệp mẫu có danh sách chọn, trang danh mục và hướng dẫn.
- Lọc, xếp loại hàng loạt, tạo đề từ câu đã chọn, xuất Excel.

## Cần biết
- **IC3 GS6 Level 3 chưa có câu nào trong app.** Khung chương trình và chủ đề đã sẵn, câu hỏi do thầy cô nhập. Level 1 có 85 câu, Level 2 có 84 câu.
- Tên chủ đề không khớp chương trình thì báo và để trống, không đoán.
- Dạng bấm vào hình không có trong Excel, tạo trong trình soạn đề.
- Tệp `.xls` cũ đi qua bộ nhận dạng cũ, không có số dòng.

## Đã thử
- `test/unit/qbank.test.js`: 7 bài đạt.
- App thật: nhập tệp 15 dòng có 2 dòng lỗi, 2 dòng trùng, 1 ảnh chèn, 1 ảnh rời. Sửa một dòng lỗi rồi nhập 13 câu, đủ 2 ảnh, đúng xếp loại.
- Tệp mẫu mở được bằng LibreOffice và openpyxl. **NOT TESTED:** Microsoft Excel, tệp trên 1.000 dòng.
