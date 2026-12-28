// Bảng xếp hạng trường / lớp. Mỗi em một dòng { n tên, c lớp, x tổng XP, b XP lúc đầu tuần, wk tuần } – XP tuần = x − b.
// Dùng chung cho máy giáo viên (LAN) và Firebase (rank/{sid}/{u}). Trường, lớp luôn lấy từ tài khoản thầy cô cấp, không lấy từ máy học sinh khai.
const { cid } = require('./classkey');
const num = (v) => Math.max(0, Math.min(1e7, Math.round(+v || 0)));
// dòng mới từ dòng cũ: sang tuần thì chốt mốc; XP không lùi (máy ở trường và ở nhà lệch nhau)
function nextRow(old, { x, w }, wk) {
  const X = Math.max(num(x), num(old && old.x));
  if (!old) return { x: X, b: Math.max(0, X - num(w)), wk };
  return { x: X, b: old.wk === wk ? num(old.b) : num(old.x), wk };
}
// rows: [{ u, n, c, x, b, wk }] cùng một trường → 4 bảng (lớp/trường × tuần/tất cả), mỗi bảng có tổng XP (sum), 10 bạn đầu + thứ hạng của em
function boards(rows, me, wk) {
  const mine = rows.find((r) => r.u === me) || {}, make = (L, val) => {
    const S = L.map((r) => ({ u: r.u, n: r.n, c: r.c, v: val(r) })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v || String(a.n).localeCompare(String(b.n), 'vi'));
    S.forEach((r, i) => { r.r = i && S[i - 1].v === r.v ? S[i - 1].r : i + 1; }); // bằng điểm = cùng hạng
    const i = S.findIndex((r) => r.u === me), out = ({ u, ...r }) => (u === me ? { ...r, me: true } : r); // không gửi tên đăng nhập của bạn khác ra giao diện
    return { n: S.length, sum: S.reduce((a, r) => a + r.v, 0), top: S.slice(0, 10).map(out), mine: i >= 10 ? out(S[i]) : null };
  };
  const cls = rows.filter((r) => cid(r.c) === cid(mine.c)), week = (r) => (r.wk === wk ? num(r.x) - num(r.b) : 0), all = (r) => num(r.x);
  return { cls: { week: make(cls, week), all: make(cls, all) }, school: { week: make(rows, week), all: make(rows, all) } };
}
module.exports = { nextRow, boards };
