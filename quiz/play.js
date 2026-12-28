// Dòng câu hỏi không hết cho các trò trong Sân chơi (từ 2.21.1). Trò lo luật chơi, tệp này lo câu hỏi:
//  · mỗi em đi hết đề một lượt rồi mới lặp; câu sai quay lại sau 3 câu; hết đề thì ưu tiên câu còn sai
//  · p.hist ghi đúng lần đầu và số lần làm (note của flow.js) nên báo cáo học tập dùng chung với mọi chế độ
const { note, stat, opts, int } = require('./flow'), { hideQ } = require('./hide'), { perm } = require('../grade');
function init(A, p, seed = p.pid) { p.sd0 = seed; p.lap = 0; p.o = A.opt.mix ? perm(A.code + '|' + seed, A.qs.length) : A.qs.map((_, i) => i); p.k = 0; p.back = []; p.hist = {}; p.qn = 0; p.cur = -1; p.hold = 0; p.score = 0; p.correct = 0; p.answered = 0; p.streak = 0; p.best = 0; p.last = null; p.done = false; p.lastSeq = p.lastSeq || 0; p.ev = null; p.evn = 0; }
function next(A, p, now) {
  const was = p.cur, due = p.back.findIndex((b) => b.at <= p.qn + 1); p.qn++; p.qAt = Math.max(now, A.qStart || 0);
  if (due >= 0) p.cur = p.back.splice(due, 1)[0].qi; else { if (p.k >= p.o.length && !p.back.length) { p.lap++; p.o = perm(A.code + '|' + p.sd0 + '|' + p.lap, A.qs.length); if (p.o[0] === was && p.o.length > 1) p.o.push(p.o.shift()); p.k = 0; } p.cur = p.k < p.o.length ? p.o[p.k++] : p.back.shift().qi; }
}
// ghi một lượt trả lời. hold: mili giây phải chờ trước câu kế (đọc lời giải)
function mark(A, p, ok, an, now, hold = 0) {
  note(p, p.cur, ok, an, Math.max(0, Math.min(6e5, now - p.qAt))); p.answered++; if (ok) { p.correct++; p.streak++; p.best = Math.max(p.best, p.streak); } else { p.streak = 0; if (!p.back.some((b) => b.qi === p.cur)) p.back.push({ qi: p.cur, at: p.qn + 3 }); }
  p.last = { ok, qi: p.cur, n: p.qn }; if (!ok) p.hold = now + hold;
}
const fits = (p, a, now) => a.k === 'a' && p.cur >= 0 && +a.i === p.cur && +a.n === p.qn && now >= (p.hold || 0);
const event = (p, k, x) => { p.ev = { k, n: ++p.evn, ...x }; };
function view(A, p, q = p.cur >= 0 ? hideQ(A, A.qs[p.cur]) : null) { const s = stat(p), L = p.last; return { pid: p.pid, team: p.team, score: p.score, streak: p.streak, best: p.best, correct: p.correct, answered: p.answered, first: s.first, master: s.master, total: A.qs.length, cur: p.cur, qn: p.qn, q, ev: p.ev, wait: p.hold ? Math.max(0, p.hold - (A.paused ? A.pauseAt : Date.now())) || undefined : undefined, last: L ? { ok: L.ok, qn: L.n, q: A.opt.explain ? A.qs[L.qi] : undefined } : null }; }
const live = (A) => [...A.players.values()].filter((p) => p.bot || Date.now() - p.seen < 60000);
const row = (A, p) => { const s = stat(p); return { first: s.first, master: s.master, prog: Math.min(1, s.done / A.qs.length) }; };
const seats = (A) => [...A.players.values()].slice(0, 80).map((p) => [p.pid, p.name, p.look, p.class, p.team]);
const later = (o, ks, d) => { for (const k of ks) if (o[k]) o[k] += d; };
module.exports = { init, next, mark, fits, event, view, live, row, seats, later, opts, int, stat, note, hideQ, perm, rnd: Math.random };
