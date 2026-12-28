// Tính cho trang Phân tích câu hỏi. Không import gì để chạy được trong phép thử.
export const blank = (a) => a === null || a === undefined || (Array.isArray(a) && (!a.length || a.every((x) => x === null || x === undefined)));
export const who = (r) => (r.u ? 'u:' + r.u : 'n:' + String(r.name).trim().toLowerCase() + '|' + r.class);
// mỗi em một lượt: first lượt đầu, last lượt gần nhất, best điểm cao nhất
export function pickRuns(L, how = 'first') { const M = new Map(); for (const r of L) { const k = who(r), o = M.get(k); if (!o || (how === 'first' ? r.at < o.at : how === 'last' ? r.at > o.at : r.score > o.score || (r.score === o.score && r.at < o.at))) M.set(k, r); } return [...M.values()]; }
// ô: 1 đúng, 0 sai, -1 bỏ trống, null không có câu này trong lượt làm (đề đã sửa, bài cũ)
export function matrix(runs, qs) {
  const rows = runs.map((r) => { const I = new Map((r.qids || []).map((id, i) => [String(id), i])), W = new Set((r.wrong || []).map(String)); return { r, c: qs.map((q) => { const i = I.get(String(q.id)); if (i === undefined) return null; if (!W.has(String(q.id))) return 1; return r.ans && blank(r.ans[i]) ? -1 : 0; }), a: qs.map((q) => { const i = I.get(String(q.id)); return i === undefined || !r.ans ? undefined : r.ans[i]; }) }; });
  const cols = qs.map((q, j) => { const v = rows.map((x) => x.c[j]).filter((x) => x !== null), ok = v.filter((x) => x === 1).length, skip = v.filter((x) => x === -1).length, D = Array((q.o || []).length).fill(0); if (q.t === 'one' || q.t === 'drop') for (const x of rows) if (x.c[j] !== null && Number.isInteger(x.a[j]) && x.a[j] >= 0 && x.a[j] < D.length) D[x.a[j]]++; let top = -1; D.forEach((n, i) => { if (i !== q.a && n > 0 && (top < 0 || n > D[top])) top = i; }); return { q, n: v.length, ok, skip, no: v.length - ok - skip, p: v.length ? ok / v.length : null, D: D.length ? D : null, top }; });
  return { rows, cols };
}
export function topics(cols) { const M = new Map(); for (const c of cols) { const k = String(c.q.topic || '').trim() || 'Chưa xếp chủ đề', e = M.get(k) || { k, n: 0, ok: 0, q: 0 }; e.n += c.n; e.ok += c.ok; e.q++; M.set(k, e); } return [...M.values()].filter((e) => e.n).map((e) => ({ ...e, p: e.ok / e.n })).sort((a, b) => a.p - b.p); }
// câu nên chữa: đủ người làm (từ 3 em) và dưới mức đúng cho trước, sai nhiều lên đầu
export const weak = (cols, p = 0.7) => cols.filter((c) => c.n >= 3 && c.p < p).sort((a, b) => a.p - b.p || b.n - a.n);
export const bands = (runs) => { const B = Array(5).fill(0); for (const r of runs) B[Math.min(4, Math.floor(r.score / 200))]++; return B; };
