# Bảng vẽ hiểu đề – kế hoạch

**Spec:** docs/superpowers/specs/2026-12-28-bang-ve-hieu-de-design.md
**Ràng buộc:** chạy offline, không thêm thư viện, chữ AI trả về luôn được làm sạch trước khi vào trang.

- [x] 1. `src/ic3/sketch-spec.js` – `norm(raw) → {bd, err}`, `hashQ(q)`, `usable(q)`, `hard(q)`, `leak(q, bd)`, `prompt(q, now, ask)`, `parse(text)`. Test: `test/unit/sketch.test.js`.
- [x] 2. `src/ic3/sketch-draw.js` – `steps(bd, {base, photo}) → [{cap, svg}]`, `ICONS`, `credits(bd)`. Test: đủ mọi hình, chữ không vượt khung, chữ lạ được thoát.
- [x] 3. `src/ic3/sketch-view.js`, `sketch.css` – `mount(el, bd, opt)`.
- [x] 4. `src/ic3/ic3.js` – nút xem bảng, thử lại, giới hạn 3 lần; `sketch-bank.js` bảng cho câu có sẵn.
- [x] 5. Bỏ `bd` khi thi đấu và đề chính thức: `quiz/hide.js`, `grade.js`, `modes-hub.js`. Test.
- [x] 6. `src/ic3/sketch-teacher.js` – duyệt, chat, vẽ tự động; nối vào `editor.js`, `teacher.js`.
- [x] 7. Báo cáo: `hbq` trong kết quả (`lan.js`, `teacher.js`). Test.

**Dễ hỏng:** AI trả thiếu trường; đề sửa sau khi duyệt; thầy cô đang sửa đề khi AI chạy ngầm; máy tắt chuyển động; đáp án lộ trong bảng.
