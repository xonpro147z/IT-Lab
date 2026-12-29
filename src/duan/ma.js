// Dùng chung cho dự án viết mã: ghép mã theo bước, chấm một bước trên chương trình CHẠY THẬT của em.
export const maBuoc = (pj, n) => { const s = (pj.ma || '').split('\n').map((l) => l.match(/^(\d+)(?:-(\d+))?\|(.*)$/)).filter((m) => m && +m[1] <= n && n <= (m[2] ? +m[2] : 99)).map((m) => m[3]); return s.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'; };
// dự án web: mã ghép có dòng "== tên tệp"
export function tepWeb(pj, n) { const o = { 'index.html': '', 'style.css': '', 'script.js': '' }; for (const [f, s] of Object.entries(pj.web)) o[f] = maBuoc({ ma: s }, n).trimStart(); return o; }
export const boChuThich = (s, app) => (app === 'python' ? s.replace(/#.*$/gm, '') : app === 'sql' ? s.replace(/--.*$/gm, '') : s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''));
const gon = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/[ \t]+/g, ' ');
// tìm lần lượt từng đoạn chữ; trả về đoạn đầu tiên không thấy
export function thieu(out, L) { const s = gon(out); let i = 0; for (const w of L) { const k = s.indexOf(gon(w), i); if (k < 0) return w; i = k + gon(w).length; } return null; }
const PYFILE = (f) => `\nprint(open(${JSON.stringify(f)}, encoding="utf-8").read())\n`;
// chay(code, stdin, pre) → { out, error, timeout }. Trả về [{ ok, vao, can, ra, loi }]
export async function chamBuoc(pj, i, code, chay) {
  const b = pj.b[i], kq = [];
  if (b.can && !b.can.test(boChuThich(code, pj.app))) kq.push({ ok: false, cau: true });
  for (const [vao, ...L] of b.c || []) {
    const r = await chay(code, vao, pj.pre), t = r.error ? null : thieu(r.out, L);
    kq.push({ ok: !r.error && t === null, vao, can: L, ra: r.out, loi: r.error || '', thieu: t, timeout: r.timeout });
    if (r.error) return kq; // lỗi thì các lần sau cũng lỗi, báo ngay cho em
  }
  for (const [vao, w] of b.khong || []) { const r = await chay(code, vao, pj.pre); const co = !r.error && thieu(r.out, [w]) === null; kq.push({ ok: !r.error && !co, vao, du: w, ra: r.out, loi: r.error || '' }); }
  if (b.tep) { const r = await chay(code + PYFILE(b.tep[0]), b.c[0][0], pj.pre), t = r.error ? null : thieu(r.out, b.tep.slice(1)); kq.push({ ok: !r.error && t === null, vao: b.c[0][0], can: b.tep.slice(1), ra: r.out, loi: r.error || '', thieu: t }); }
  return kq;
}
