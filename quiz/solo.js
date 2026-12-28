// Thông thường: mỗi em làm theo tiến độ của mình. Luật nằm ở flow.js
const F = require('./flow');
module.exports = {
  id: 'solo', name: 'Thông thường', self: true, keep: true, intro: 4000,
  create(A, d) { A.opt = F.opts(d.opt); },
  init: F.init, me: F.me,
  act(A, p, a, now, grade) { if (a.k === 'item') return F.use(A, p, a.t); if (a.k !== 'a' || p.cur < 0 || +a.i !== p.cur || +a.n !== p.qn) return null; const [ok, an] = grade(p.cur, a.a); F.answer(A, p, ok, an, now); return ''; },
  over: (A) => { const L = [...A.players.values()].filter((p) => p.bot || Date.now() - p.seen < 60000); return L.length > 0 && L.every((p) => p.done); },
  pub: (A) => ({ opt: A.opt, mute: A.mute || undefined }),
  row: (A, p) => { const s = F.stat(p); return { first: s.first, master: s.master, prog: Math.min(1, s.done / A.qs.length), stage: p.stage }; },
  bot: (A, p, right) => (p.cur >= 0 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null),
};
