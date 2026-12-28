// Phân tích khả năng hiểu bài từ nhật ký tìm hiểu (hl) trong sổ điểm. Không import gì để chạy được trong phép thử.
// Mọi "dấu hiệu" chỉ là gợi ý cho thầy cô: cần đủ số lượt mới nêu, và nêu kèm con số đã dùng.
export const SIGN = { doc: 'Đọc hiểu đề', tu: 'Thuật ngữ', kt: 'Kiến thức', th: 'Thực hành', vd: 'Vận dụng' };
const who = (r) => (r.u ? 'u:' + r.u : 'n:' + String(r.name).trim().toLowerCase() + '|' + r.class), pct = (a, b) => (b ? a / b : null), HELP = ['easy', 'real', 'pic', 'scene', 'sim', 'h1', 'h2', 'read', 'sai', 'terms'];
export function hieu(rs, topicOf = () => '') {
  const T = { f: [0, 0], s: [0, 0], m: [0, 0], e: [0, 0], o: [0, 0] }, Q = new Map(), W = new Map(), P = new Map(), K = new Map(), add = (o, v) => { if (v === 0 || v === 1) { o[1]++; o[0] += v; } }, get = (M, k, d) => M.get(k) || M.set(k, d()).get(k);
  for (const r of [...rs].sort((a, b) => a.at - b.at)) for (const [id, x] of Object.entries(r.hl || {})) {
    const les = id.startsWith('BH-'), p = get(P, who(r), () => ({ r, f: [0, 0], s: [0, 0], m: [0, 0], e: [0, 0], n: 0, h: 0, doc: [0, 0], tu: 0 })), u = x.u || [], help = u.filter((k) => HELP.includes(k)).length, any = x.f !== undefined || x.e !== undefined || x.m !== undefined; if (!any && !u.length) continue;
    if (les) add(T.o, x.f); else add(T.f, x.f); add(T.s, x.s); add(T.m, x.m); add(T.e, x.e); for (const k of ['f', 's', 'm', 'e']) add(p[k], x[k]); p.n++; if (help) p.h++; for (const t of x.t || []) { W.set(t, (W.get(t) || 0) + 1); p.tu++; }
    if (les) continue; const q = get(Q, id, () => ({ id, f: [0, 0], s: [0, 0], e: [0, 0], n: 0, h: 0, A: {} })); q.n++; if (help) q.h++; add(q.f, x.f); add(q.s, x.s); add(q.e, x.e); if (x.f === 0 && Number.isInteger(x.a)) q.A[x.a] = (q.A[x.a] || 0) + 1; const k = topicOf(id); if (k) { const t = get(K, k, () => ({ k, f: [0, 0], e: [0, 0], n: 0 })); t.n++; add(t.f, x.f); add(t.e, x.e); }
    if (x.f === 0 && (u.includes('easy') || u.includes('ask')) && x.s !== undefined) add(p.doc, x.s); // sai lúc đầu, đúng sau khi chỉ đọc lại đề cho dễ hiểu
  }
  const sign = (p) => { const L = [], r = (a) => pct(a[0], a[1]); if (p.doc[1] >= 3 && r(p.doc) >= 0.6) L.push(['doc', `${p.doc[0]}/${p.doc[1]} câu sai lúc đầu, đúng sau khi đọc lại đề`]); if (p.tu >= 5) L.push(['tu', `mở ${p.tu} thẻ thuật ngữ`]); if (p.s[1] >= 3 && r(p.s) < 0.5) L.push(['kt', `chỉ đúng ${p.s[0]}/${p.s[1]} câu sau khi xem giải thích`]); if (p.m[1] >= 2 && r(p.m) < 0.5) L.push(['th', `đạt ${p.m[0]}/${p.m[1]} bài thực hành`]); if (p.e[1] >= 3 && r(p.e) < 0.5) L.push(['vd', `đúng ${p.e[0]}/${p.e[1]} câu vận dụng`]); return L; };
  const people = [...P.values()].map((p) => ({ ...p, sign: sign(p) })).sort((a, b) => b.sign.length - a.sign.length || (pct(...a.f) ?? 1) - (pct(...b.f) ?? 1));
  return { T, n: P.size, people, terms: [...W].sort((a, b) => b[1] - a[1]), qs: [...Q.values()].sort((a, b) => b.h - a.h || (pct(...a.f) ?? 1) - (pct(...b.f) ?? 1)), topics: [...K.values()].filter((t) => t.f[1] >= 5).map((t) => ({ ...t, p: pct(...t.f) })).sort((a, b) => a.p - b.p) };
}
// tỉ lệ đúng câu gốc lần đầu theo từng tuần (thứ Hai là đầu tuần)
export function weeks(rs) { const M = new Map(); for (const r of rs) for (const [id, x] of Object.entries(r.hl || {})) { if (x.f !== 0 && x.f !== 1) continue; const d = new Date(r.at); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const e = M.get(+d) || M.set(+d, [0, 0]).get(+d); e[1]++; e[0] += x.f; void id; } return [...M].sort((a, b) => a[0] - b[0]).map(([t, e]) => ({ t, p: e[0] / e[1], n: e[1] })); }
