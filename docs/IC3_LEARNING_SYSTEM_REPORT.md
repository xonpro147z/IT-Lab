# Hệ thống học IC3 qua trải nghiệm (2.23.0)
Mục tiêu: em tự hiểu rồi tự giải câu IC3 gốc. Đề gốc và đáp án không bị sửa ở bất kì đâu.

## Em đi qua những gì
1. Gặp câu khó, bấm **Em chưa hiểu đề**. Đề được tách thành chuyện đang xảy ra, điều đang hỏi, việc phải làm. Từ dễ bỏ sót (KHÔNG, NHẤT, ĐẦU TIÊN, Chọn 2) được gạch chân.
2. Chọn sai thì thấy lời giải thích cho **đúng phương án em vừa chọn**, chưa thấy đáp án, rồi chọn lại một lần.
3. Làm một câu tương tự trong tình huống khác, hoặc vào bài học 6 bước.
4. Bài học: đoán tình huống, xem hoạt cảnh, xem cách làm, tự làm, hai câu vận dụng, câu IC3 gốc. Bước tự làm phải đạt mới đi tiếp.
5. Câu sai quay lại sau 1 ngày, rồi thưa dần.

## Các phần
| Phần | Báo cáo | Tệp chính |
|---|---|---|
| Xưởng câu hỏi | QUESTION_STUDIO_REPORT | `help-store.js`, `src/ic3/teacher-studio.js` |
| Giải mã đề | QUESTION_DECODER_REPORT | `learn/decode.js`, `decoder.js`, `terms.js` |
| Byte | BYTE_ASSISTANT_REPORT | `learn/byte.js` |
| Hoạt cảnh | VISUAL_LEARNING_REPORT | `learn/scenes.js` |
| Thực hành | SIMULATOR_REPORT | `learn/sim-core.js`, `sims.js` |
| Bài học | MICRO_LESSON_REPORT | `learn/lessons.js`, `lesson.js` |
| Thích ứng | ADAPTIVE_LEARNING_REPORT | `learn/adapt.js` |
| Phân tích | LEARNING_ANALYTICS_REPORT | `hieu-calc.js`, `teacher-hieu.js` |

## Một em chưa biết gì, học xong có tự giải thích và áp dụng được không?
**Chưa biết.** Thiết kế bắt em làm được và trả lời đúng trong tình huống mới trước câu gốc, nhưng chưa em nào học thử bản này. Không có số liệu nào về hiệu quả học tập. Cách kiểm: chọn hai lớp gần sức nhau, một lớp dùng, một lớp học như cũ, làm cùng một đề sau một tuần. Khi làm, nhờ vài em giải thích thành lời vì sao chọn đáp án đó.
