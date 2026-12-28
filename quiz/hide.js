// Giao câu xuống không kèm đáp án (tách khỏi engine.js để các chế độ dùng mà không gọi vòng lẫn nhau)
const { perm } = require('../grade');
const seedOf = (A, q) => A.code + '|' + q.id;
// thứ tự xáo không bao giờ trùng thứ tự gốc: trùng là để lộ đáp án câu sắp xếp
const mixOf = (A, q, n) => { const p = perm(seedOf(A, q), n); return n > 1 && p.every((x, i) => x === i) ? [...p.slice(1), p[0]] : p; };
// câu gửi xuống khi chưa hết giờ: bỏ đáp án, lời giải, vùng đúng; câu sắp xếp và ghép nối được xáo để thứ tự không lộ đáp án
function hideQ(A, q) {
  const { a, e, eAI, box, okm, nom, ...r } = q; void a, e, eAI, box, okm, nom; 
  if (q.t === 'order' && Array.isArray(q.items)) r.items = mixOf(A, q, q.items.length).map((k) => q.items[k]);
  if (q.t === 'match' && Array.isArray(q.R)) r.R = mixOf(A, q, q.R.length).map((k) => q.R[k]);
  return r;
}
// đáp án em gửi lên theo câu đã xáo → chỉ số gốc
function unmix(A, q, a) {
  if (!Array.isArray(a) || (q.t !== 'order' && q.t !== 'match')) return a; const p = mixOf(A, q, (q.t === 'order' ? q.items : q.R).length);
  return a.map((x) => (Number.isInteger(x) && x >= 0 && x < p.length ? p[x] : null));
}
module.exports = { hideQ, unmix, mixOf };
// chỉ số gốc → chỉ số theo câu đã xáo (học sinh ảo dùng)
module.exports.remix = (A, q, a) => { if (!Array.isArray(a) || (q.t !== 'order' && q.t !== 'match')) return a; const p = mixOf(A, q, (q.t === 'order' ? q.items : q.R).length); return a.map((x) => (x === null ? null : p.indexOf(x))); };
