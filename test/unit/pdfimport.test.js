// Nhận dạng đề từ PDF: các kiểu trong bộ IC3 GS6 (gạch đầu dòng "(Đúng)", bảng Đúng đứng trước, "a. … (Đúng)", chữ dính)
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const L = (t) => ({ t, b: [...t].map(() => false), c: [...t].map(() => false) });
const parse = async (txt) => (await import(pathToFileURL(path.join(__dirname, '../../src/ic3/pdfimport.js')))).parseQuestions({ lines: txt.split('\n').map(L) });

test('phương án gạch đầu dòng, đáp án ghi (Đúng), lẫn dòng "Câu 3:"', async () => {
  const q = await parse(`1. Biểu tượng nào cho biết trang Web an toàn?
• Key
• Lock (Đúng)
• Bell
2. Chọn hai phẩm chất? (Chọn 2)
• Tính khách quan (Đúng)
• Thiên kiến
• Hiện hành (Đúng)
Câu 3: Bộ lọc nào để mua hàng?
• Maps
• Shopping (Đúng)`);
  assert.equal(q.length, 3);
  assert.deepEqual([q[0].q.t, q[0].q.o, q[0].q.a], ['one', ['Key', 'Lock', 'Bell'], 1]);
  assert.deepEqual([q[1].q.t, q[1].q.a], ['multi', [0, 2]]);
  assert.equal(q[2].q.a, 1);
});

test('"a. AND (Đúng)" là câu chọn đáp án, không phải Đúng/Sai; dấu (Đúng) rơi xuống dòng sau', async () => {
  const q = await parse(`1. Toán tử nào xem kết quả chứa nhiều từ khóa?
a. AND (Đúng)
b. BUT
c. EXCEPT
2. Kịch bản nào được phép?
a. Bạn dùng ba khung hình trong bài đánh giá.
(Đúng)
b. Bạn chiếu phim thu tiền vé.`);
  assert.deepEqual([q[0].q.t, q[0].q.a], ['one', 0]);
  assert.deepEqual([q[1].q.t, q[1].q.a, q[1].q.o[0]], ['one', 0, 'Bạn dùng ba khung hình trong bài đánh giá.']);
});

test('bảng có cột Đúng/Có đứng trước; ý kết thúc bằng CÓ/KHÔNG in hoa', async () => {
  const q = await parse(`Câu 1: Với mỗi câu phát biểu về bản quyền, hãy chọn Đúng hoặc Sai.
Đúng ‖ Bản quyền tồn tại ngay sau khi tác phẩm được tạo ra
Sai ‖ Luật bản quyền chỉ bảo vệ tranh vẽ
Câu 2: Hãy chọn Có nếu bạn có thể sử dụng hoặc Không nếu không thể.
a) Ảnh từ cuốn sách xuất bản năm 1992.
KHÔNG
b) Bức ảnh chụp cách đây 100 năm. CÓ`);
  assert.deepEqual([q[0].q.t, q[0].q.s, q[0].q.a], ['yesno', ['Bản quyền tồn tại ngay sau khi tác phẩm được tạo ra', 'Luật bản quyền chỉ bảo vệ tranh vẽ'], [true, false]]);
  assert.deepEqual([q[1].q.t, q[1].q.a, q[1].q.lab], ['yesno', [false, true], ['Có', 'Không']]);
  assert.equal(q[1].q.s[0], 'Ảnh từ cuốn sách xuất bản năm 1992.');
});

test('tách chữ dính khi PDF mất dấu cách ("màmột"), giữ từ lạ', async () => {
  const { unglueAll } = await import(pathToFileURL(path.join(__dirname, '../../src/ic3/pdfimport.js')));
  const r = unglueAll([L('mà một có giấy hình ảnh hiệu ứng'), L('nào màmột cógiấy hìnhảnh Hiệuứng micrô Gỉới')]);
  assert.equal(r[1].t, 'nào mà một có giấy hình ảnh Hiệu ứng micrô Gỉới');
  assert.equal(r[1].b.length, r[1].t.length);
});

test('meme: bình thường theo câu → đề → chung; bật ngẫu nhiên thì bốc trong cả kho, không lặp ngay', async () => {
  const { pickMeme } = await import(pathToFileURL(path.join(__dirname, '../../src/ic3/qrender.js')));
  const common = { ok: [{ f: 'c1.gif' }], no: [], base: 'C/' }, other = { base: 'O/', memes: { ok: [{ f: 'o1.gif' }], no: [] }, qs: [{ okm: { f: 'q9.gif' } }] };
  const set = { base: 'S/', memes: { ok: [{ f: 's1.gif' }], no: [] }, qs: [] };
  assert.deepEqual(pickMeme({ okm: { f: 'own.gif' } }, true, set, common), [[{ f: 'own.gif' }], 'S/']);
  assert.deepEqual(pickMeme({}, true, set, common), [[{ f: 's1.gif' }], 'S/']);
  assert.deepEqual(pickMeme({}, false, set, common), [[], 'C/']);
  const rs = { ...set, memeRandom: true }, seen = new Set(); let last = '';
  for (let i = 0; i < 60; i++) { const [[m], b] = pickMeme({}, true, rs, common, [other]); assert.notEqual(m.f, last); last = m.f; seen.add(m.f + '@' + b); }
  assert.deepEqual([...seen].sort(), ['c1.gif@C/', 'o1.gif@O/', 'q9.gif@O/', 's1.gif@S/']);
});
