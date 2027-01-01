// Đấu trường năng lượng (làm lại ở 2.26 cho dễ hiểu): chín tháp pha lê trên một đảo bay, 2 đến 6 đội.
//  · Một việc duy nhất: trả lời đúng được một quả cầu, bấm vào một tháp để bắn. Tháp đội mình thì mạnh thêm, tháp đội khác thì yếu đi, cạn sức thì đổi chủ.
//  · Cứ 5 giây mỗi tháp đem về 1 điểm cho đội đang giữ, tháp giữa 3 điểm. Đúng ba câu liền được hai quả cầu.
//  · Mỗi 45 giây có một tháp vào giờ vàng, điểm gấp ba trong 15 giây, để cả lớp có lúc dồn sức.
// Đội ít người thì mỗi quả cầu mạnh hơn, nên đội đông hay ít đều như nhau.
const P = require('./play'), G = require('./group'), N = 9, MAX = 3, PAY = 5000, GOLD = 45000, LONG = 15000, HOLD = 1200;
const all = (A) => [...A.players.values()], r1 = (x) => Math.round(x * 10) / 10;
function log(A, x) { const E = A.en; E.ev = [...E.ev, { i: ++E.evn, ...x }].slice(-14); }
// sức bắn của một em: bằng sĩ số trung bình chia sĩ số đội em
function power(A, p) { const C = A.td.map((_, i) => G.mem(A, i).length).filter(Boolean); return C.length ? C.reduce((a, b) => a + b, 0) / C.length / Math.max(1, G.mem(A, p.team).length) : 1; }
const full = (A) => Math.max(4, Math.min(16, Math.round(all(A).length / 3)));
module.exports = {
  id: 'energy', name: 'Đấu trường năng lượng', self: true, keep: true, part: true, intro: 9000, N, MAX,
  create(A, d) { A.opt = P.opts(d.opt); const n = P.int(d.teams, 0, 6, 4); A.nTeams = n >= 2 ? n : 4; A.td = G.mkTd(A.nTeams, d); A.en = { st: Array.from({ length: N }, () => ({ o: -1, hp: 2 })), pts: Array(6).fill(0), pay: 0, gold: -1, goldAt: 0, ev: [], evn: 0 }; },
  join(A, p) { p.team = G.least(A); G.fixCap(A); },
  init(A, p) { P.init(A, p); p.orb = 0; p.shot = 0; p.took = 0; if (A.phase === 'play') P.next(A, p, Date.now()); },
  start(A) { const E = A.en; E.pay = A.qStart + PAY; E.goldAt = A.qStart + GOLD; for (const p of all(A)) P.next(A, p, A.qStart); },
  act(A, p, a, now, grade) {
    this.tick(A, now);
    if (a.k === 'shot') {
      const E = A.en, i = a.i, s = Number.isInteger(i) && E.st[i]; if (!s) return null; if (!p.orb) return 'Em chưa có quả cầu nào. Trả lời đúng để có nhé.'; const M = full(A), v = power(A, p); if (s.o === p.team && s.hp >= M) return 'Tháp này đã đầy sức, em chọn tháp khác nhé.';
      p.orb--; p.shot++; let took = 0; if (s.o === p.team) s.hp = Math.min(M, s.hp + v); else { s.hp -= v; if (s.hp <= 0.05) { s.o = p.team; s.hp = Math.min(M, Math.max(1, v)); took = 1; p.took++; } } p.score += took ? 30 : 10; log(A, { s: i, t: p.team, p: p.pid, k: took || undefined }); P.event(p, 'shot', { s: i, took: took || undefined }); return '';
    }
    if (!P.fits(p, a, now)) return null; const [ok, an] = grade(p.cur, a.a); P.mark(A, p, ok, an, now, HOLD); if (ok) { const g = p.streak % 3 === 0 ? 2 : 1, was = p.orb; p.orb = Math.min(MAX, p.orb + g); p.score += 10; P.event(p, 'orb', { g: p.orb - was, full: p.orb === was ? 1 : undefined }); } P.next(A, p, now + (ok ? 0 : HOLD)); return '';
  },
  tick(A, now) {
    const E = A.en; if (A.phase !== 'play' || now < A.qStart || !E.pay) return; if (now - E.pay > 60000) E.pay = now; // máy ngủ lâu: không cộng dồn
    while (now >= E.pay) { E.pay += PAY; E.st.forEach((s, i) => { if (s.o >= 0) E.pts[s.o] += (i ? 1 : 3) * (E.gold === i ? 3 : 1); }); }
    if (now >= E.goldAt) { if (E.gold >= 0) { E.gold = -1; E.goldAt = now + GOLD; } else { E.gold = Math.floor(P.rnd() * N); E.goldAt = now + LONG; log(A, { s: E.gold, g: 1 }); } }
  },
  over: () => false,
  teams(A) { const E = A.en; return A.td.map((t, i) => { const M = G.mem(A, i); return { i, name: t.name, color: t.color, icon: t.icon, cap: t.cap, n: M.length, sum: E.pts[i], avg: E.pts[i], tow: E.st.filter((s) => s.o === i).length, right: M.reduce((x, p) => x + p.correct, 0), prog: 0 }; }).sort((a, b) => b.avg - a.avg || b.tow - a.tow || b.right - a.right || a.i - b.i); },
  rank: (a, b) => b.score - a.score || b.correct - a.correct || a.joined - b.joined,
  end(A) { const T = this.teams(A).filter((t) => t.n); A.gw = T.length && T[0].avg > 0 ? T.filter((t) => t.avg === T[0].avg).map((t) => t.i) : []; for (const p of all(A)) p.xt = `${p.shot} lần bắn, chiếm ${p.took} tháp`; },
  win: (A, p) => !!A.gw && A.gw.includes(p.team),
  me(A, p, rank) { return { ...P.view(A, p), rank, orb: p.orb, orbMax: MAX, shot: p.shot, took: p.took, win: A.phase === 'end' ? this.win(A, p) : undefined }; },
  world(A) { const E = A.en, now = A.paused ? A.pauseAt : Date.now(); return { st: E.st.map((s) => [s.o, r1(s.hp)]), max: full(A), gold: E.gold, left: E.gold >= 0 ? Math.max(0, E.goldAt - now) : undefined, ev: E.ev }; },
  pub(A) { return { opt: A.opt, w: this.world(A), seats: P.seats(A), gw: A.phase === 'end' ? A.gw : undefined }; }, tv(A) { return this.world(A); }, row: (A, p) => ({ ...P.row(A, p), orb: p.orb, shot: p.shot, took: p.took }),
  shift(A, d) { P.later(A.en, ['pay', 'goldAt'], d); for (const p of all(A)) P.later(p, ['hold'], d); },
  bot(A, p, right) { if (p.orb && P.rnd() < 0.7) { const E = A.en, M = full(A), L = E.st.map((s, i) => i).filter((i) => E.st[i].o !== p.team || E.st[i].hp < M - 1); return { k: 'shot', i: E.gold >= 0 && P.rnd() < 0.5 ? E.gold : L[Math.floor(P.rnd() * L.length)] ?? 0 }; } return p.cur >= 0 && P.rnd() < 0.4 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null; },
  ops: G.ops,
};
