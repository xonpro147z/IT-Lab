// Bảng ô tri thức: các đội thay nhau chọn một hòn đảo, CẢ LỚP cùng trả lời câu của đảo đó.
//  · Đội tới lượt có từ nửa số em đang có mặt trả lời đúng thì chiếm ô. Sai thì đội khác đúng nhiều nhất (từ 60%) được chiếm thay.
//  · Thách ô của đội bạn: chỉ được khi đội mình đúng còn đội giữ ô không đúng. Mỗi đội 2 lần thách, ô vừa đổi chủ được yên 2 lượt.
//  · Hình thức màn chiếu (scr): không cần máy học sinh, thầy cô nhập câu trả lời của từng đội.
const P = require('./play'), G = require('./group');
const RULES = { most: 'Nhiều đảo nhất', line: 'Thẳng hàng', row: 'Hàng ngang', col: 'Hàng dọc', diag: 'Đường chéo', link: 'Vùng liền lớn nhất', points: 'Nhiều điểm nhất' }, KINDS = ['guard', 'double', 'hard', 'help', 'again', 'mystery'];
const PICK = 10, SHOW = 6, DARE = 2, REST = 2, VAL = { double: 4, hard: 5 }, val = (c) => VAL[c.k] || 2, LINES = ['line', 'row', 'col', 'diag'];
const here = (A, i, now = Date.now()) => G.here(A, i, now), playing = (A, i) => A.scr || G.mem(A, i).length > 0;
const near = (n, i) => { const x = i % n, y = (i / n) | 0, L = []; if (x) L.push(i - 1); if (x < n - 1) L.push(i + 1); if (y) L.push(i - n); if (y < n - 1) L.push(i + n); return L; };
// ô đội t được chọn lúc này. '' là được
function why(A, t, i) { const g = A.g, c = g.c[i]; if (!c) return 'Đảo này không có trên bảng.'; if (c.o === t) return 'Đảo này đã là của đội em.'; if (c.o < 0) return ''; if (c.k === 'guard') return 'Đảo này có khiên bảo vệ.'; if (g.turnN - c.at <= REST) return 'Đảo vừa đổi chủ, chờ thêm lượt nữa.'; if (g.dare[t] >= DARE) return 'Đội em đã dùng hết lượt thách.'; return ''; }
const open = (A, t) => A.g.c.map((_, i) => i).filter((i) => !why(A, t, i));
function link(g, t) { const S = new Set(); let best = 0; g.c.forEach((c, i) => { if (c.o !== t || S.has(i)) return; let n = 0; const Q = [i]; S.add(i); while (Q.length) { const x = Q.pop(); n++; for (const y of near(g.n, x)) if (g.c[y].o === t && !S.has(y)) { S.add(y); Q.push(y); } } best = Math.max(best, n); }); return best; }
// các ô thẳng hàng của đội t (rỗng nếu chưa có)
function straight(g, t, rule) { const n = g.n, L = n === 3 ? 3 : 4, D = [...(rule !== 'col' && rule !== 'diag' ? [[1, 0]] : []), ...(rule !== 'row' && rule !== 'diag' ? [[0, 1]] : []), ...(rule === 'line' || rule === 'diag' ? [[1, 1], [1, -1]] : [])]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [dx, dy] of D) { const R = []; for (let k = 0; k < L; k++) { const u = x + dx * k, v = y + dy * k; if (u < 0 || v < 0 || u >= n || v >= n || g.c[v * n + u].o !== t) break; R.push(v * n + u); } if (R.length === L) return R; } return []; }
const cells = (g, t) => g.c.filter((c) => c.o === t).length, points = (g, t) => g.c.reduce((s, c) => s + (c.o === t ? val(c) : 0), 0) + g.bonus[t], metric = (A, t) => (A.rule === 'link' ? link(A.g, t) : A.rule === 'points' ? points(A.g, t) : cells(A.g, t));
function take(A, i, t) { const g = A.g, c = g.c[i]; c.o = t; c.at = g.turnN; if (c.k !== 'mystery') return ''; c.k = c.m === 'guard' ? 'guard' : ''; if (c.m === 'two') { g.bonus[t] += 2; return 'Đảo bí ẩn: cộng 2 điểm'; } if (c.m === 'guard') return 'Đảo bí ẩn: có khiên bảo vệ'; const F = near(g.n, i).filter((x) => g.c[x].o < 0 && !g.c[x].k).filter((x) => { if (!LINES.includes(A.rule)) return true; g.c[x].o = t; const bad = straight(g, t, A.rule).length > 0; g.c[x].o = -1; return !bad; }); if (!F.length) { g.bonus[t] += 2; return 'Đảo bí ẩn: cộng 2 điểm'; } g.c[F[0]].o = t; g.c[F[0]].at = g.turnN; g.gift = F[0]; return 'Đảo bí ẩn: tặng thêm một đảo bên cạnh'; }
function phase(A, ph, sec, now) { const g = A.g; g.ph = ph; g.t0 = now; g.end = now + sec * 1000; }
function turn(A, now, first) { const g = A.g; let t = g.turn; for (let k = 0; k < A.nTeams; k++) { if (!first || k) t = (t + 1) % A.nTeams; if (playing(A, t) && open(A, t).length) { g.turn = t; g.turnN++; g.vote = {}; g.cell = -1; g.second = false; g.gift = undefined; phase(A, 'pick', A.scr ? 3600 : PICK, now); return; } } g.over = true; }
function ask(A, now) { const g = A.g; g.seq++; g.qi = g.o[g.k % g.o.length]; g.k++; g.ans = {}; g.tv = {}; g.base = A.td.map((_, i) => here(A, i, now).map((p) => p.pid)); g.res = null; phase(A, 'ask', A.scr ? 3600 : A.opt.sec, now); }
function choose(A, i, now) { const g = A.g; g.cell = i; if (g.c[i].o >= 0) g.dare[g.turn]++; ask(A, now); }
function resolve(A, now) {
  const g = A.g, c = g.c[g.cell], t = g.turn, rate = A.td.map((_, i) => { if (A.scr) return g.tv[i] === undefined ? -1 : g.tv[i] ? 1 : 0; const B = g.base[i].length ? g.base[i] : []; return B.length ? B.filter((id) => g.ans[id] && g.ans[id].ok).length / B.length : -1; }), need = c.k === 'hard' && !A.scr ? 0.66 : 0.5, was = c.o; let to = -1, msg = '';
  if (was >= 0) { if (rate[t] >= need && rate[was] < 0.5) to = t; else msg = rate[t] >= need ? 'Đội giữ đảo cũng trả lời đúng nên giữ được đảo.' : 'Thách không thành công.'; }
  else if (rate[t] >= need) to = t; else if (c.k === 'again' && !g.second) { g.second = true; g.res = { ok: false, to: -1, was, by: t, msg: 'Đảo cơ hội thứ hai: đội được trả lời thêm một câu.', rate, more: true }; return phase(A, 'show', SHOW, now); }
  else { const S = rate.map((r, i) => [r, i]).filter(([r, i]) => i !== t && r >= 0.6).sort((a, b) => b[0] - a[0] || cells(g, a[1]) - cells(g, b[1]) || ((a[1] - t + A.nTeams) % A.nTeams) - ((b[1] - t + A.nTeams) % A.nTeams)); if (S.length) { to = S[0][1]; msg = 'Đội khác trả lời đúng nên được chiếm đảo.'; } else msg = 'Chưa đội nào đủ câu đúng. Đảo vẫn còn trống.'; }
  if (to >= 0) { const m = take(A, g.cell, to); if (m) msg = m; g.right[to]++; } g.res = { ok: to === t, to, was, by: t, msg, rate, gift: g.gift }; phase(A, 'show', SHOW, now);
}
function after(A, now) {
  const g = A.g; if (g.res && g.res.more) return ask(A, now); if (LINES.includes(A.rule)) for (let t = 0; t < A.nTeams; t++) { const L = straight(g, t, A.rule); if (L.length) { g.over = true; g.line = L; g.lineBy = t; return; } }
  if (g.c.every((c) => c.o >= 0) || g.turnN >= g.n * g.n * 2) { g.over = true; return; } turn(A, now);
}
module.exports = {
  id: 'grid', name: 'Bảng ô tri thức', self: true, keep: true, part: true, intro: 6000, RULES, KINDS, straight, link, ops: null,
  create(A, d) {
    A.opt = P.opts(d.opt); A.opt.sec = P.int((d.opt || {}).sec, 10, 120, 25); A.rule = Object.hasOwn(RULES, String(d.rule)) ? d.rule : 'most'; A.scr = !!d.scr; A.nTeams = P.int(d.teams, 2, 8, 4); A.td = G.mkTd(A.nTeams, d); const n = P.int(d.size, 3, 6, 4), N = n * n, S = P.perm(A.code + 'ô', N), z = () => A.td.map(() => 0);
    const c = Array.from({ length: N }, () => ({ o: -1, k: '', at: -9 })); if (d.special !== false) for (let i = 0; i < Math.floor(N / 4); i++) { const x = c[S[i]]; x.k = KINDS[(i + S[0]) % KINDS.length]; if (x.k === 'mystery') x.m = ['two', 'guard', 'gift'][S[i] % 3]; }
    A.g = { n, c, o: P.perm(A.code, A.qs.length), k: 0, turn: 0, turnN: 0, seq: 0, ph: 'wait', t0: 0, end: 0, vote: {}, ans: {}, tv: {}, base: [], dare: z(), bonus: z(), right: z(), cell: -1, over: false };
  },
  join(A, p) { p.team = G.least(A); G.fixCap(A); },
  start(A) { G.fixCap(A); A.g.turn = P.int(P.perm(A.code + 't', A.nTeams)[0], 0, 7, 0); turn(A, A.qStart, true); },
  init(A, p) { P.init(A, p); },
  act(A, p, a, now, grade) {
    const g = A.g; if (A.scr) return 'Thầy cô đang nhập câu trả lời cho các đội.';
    if (a.k === 'pick') { if (g.ph !== 'pick' || p.team !== g.turn) return 'Chưa tới lượt đội em chọn đảo.'; const w = why(A, p.team, +a.c); if (w) return w; g.vote[p.pid] = +a.c; this.tick(A, now); return ''; }
    if (a.k !== 'a' || g.ph !== 'ask' || +a.n !== g.seq || g.ans[p.pid]) return null; const [ok, an] = grade(g.qi, a.a); g.ans[p.pid] = { ok }; P.note(p, g.qi, ok, an, now - g.t0); p.answered++; if (ok) { p.correct++; p.streak++; p.best = Math.max(p.best, p.streak); p.score += 100; } else p.streak = 0; this.tick(A, now); return '';
  },
  tick(A, now) {
    const g = A.g; if (A.phase !== 'play' || now < A.qStart || g.over) return;
    if (g.ph === 'pick') { const M = here(A, g.turn, now), C = new Map(); for (const [id, c] of Object.entries(g.vote)) if (M.some((p) => p.pid === id)) C.set(c, (C.get(c) || 0) + 1); const b = [...C].sort((x, y) => y[1] - x[1])[0]; if (b && (b[1] * 2 > M.length || now > g.end)) return choose(A, b[0], now); if (now > g.end || (!A.scr && !M.length)) { g.skip = { t: g.turn, n: g.turnN }; g.miss = (g.miss || 0) + 1; if (g.miss > A.nTeams * 3) { g.over = true; return; } turn(A, now); } return; } // không ai chọn: bỏ lượt; cả lớp bỏ ba vòng liền thì kết thúc
    if (g.ph === 'ask') { if (!A.scr && (now > g.end || (g.base.flat().length && g.base.flat().every((id) => g.ans[id])))) { g.miss = 0; resolve(A, now); } return; } if (g.ph === 'show' && now > g.end) after(A, now);
  },
  over: (A) => A.g.over,
  end(A) { const g = A.g, T = A.td.map((_, i) => i).filter((i) => playing(A, i)); if (g.line) { A.gw = [g.lineBy]; return; } const M = T.map((i) => [metric(A, i), points(g, i), g.right[i], i]), top = [...M].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0]; A.gw = top && top[0] > 0 ? M.filter((x) => x[0] === top[0] && x[1] === top[1] && x[2] === top[2]).map((x) => x[3]) : []; }, // hoà cả ba thì cùng thắng
  win: (A, p) => !!A.gw && A.gw.includes(p.team),
  teams(A) { const g = A.g; return A.td.map((t, i) => { const M = G.mem(A, i); return { i, name: t.name, color: t.color, icon: t.icon, cap: t.cap, n: A.scr ? 1 : M.length, sum: M.reduce((s, p) => s + p.score, 0), avg: metric(A, i), cells: cells(g, i), pts: points(g, i), dare: DARE - g.dare[i], right: g.right[i], prog: cells(g, i) / g.c.length }; }).sort((a, b) => b.avg - a.avg || b.pts - a.pts || b.right - a.right || a.i - b.i); },
  me(A, p) { const g = A.g, m = P.view(A, p, null), x = g.ans[p.pid]; return { ...m, cur: g.qi, qn: g.seq, cap: A.td[p.team] && A.td[p.team].cap === p.pid, turn: p.team === g.turn, vote: g.vote[p.pid], answered: !!x, last: g.ph === 'show' && x ? { ok: x.ok } : null, q: undefined, win: A.phase === 'end' ? this.win(A, p) : undefined }; },
  board(A) {
    const g = A.g, now = A.paused ? A.pauseAt : Date.now(), V = {}; for (const c of Object.values(g.vote)) V[c] = (V[c] || 0) + 1; const q = g.ph === 'ask' ? P.hideQ(A, A.qs[g.qi]) : g.ph === 'show' ? A.qs[g.qi] : undefined;
    if (q && g.ph === 'ask' && g.c[g.cell].k === 'help' && q.t === 'one' && q.o.length > 2) q.hide = [P.perm(A.code + g.seq, q.o.length).find((i) => i !== A.qs[g.qi].a)];
    return { n: g.n, c: g.c.map((c) => [c.o, c.k, c.o >= 0 && g.turnN - c.at <= REST && c.k !== 'guard' ? 1 : 0]), rule: A.rule, scr: A.scr, turn: g.turn, turnN: g.turnN, ph: g.ph, left: Math.max(0, g.end - now), cell: g.cell, seq: g.seq, vote: V, q, got: g.ph === 'ask' ? [Object.keys(g.ans).length, g.base.flat().length] : undefined, res: g.ph === 'show' ? g.res : undefined, skip: g.skip && g.skip.n === g.turnN - 1 ? g.skip.t : undefined, line: g.line, tv: A.scr ? g.tv : undefined };
  },
  pub(A) { return { opt: A.opt, g: this.board(A), gw: A.phase === 'end' ? A.gw : undefined, seats: P.seats(A) }; }, tv(A) { return this.board(A); }, row: P.row,
  shift(A, d) { P.later(A.g, ['t0', 'end'], d); },
  bot(A, p, right) { const g = A.g; if (g.ph === 'pick' && p.team === g.turn && g.vote[p.pid] === undefined) { const v = Object.values(g.vote), L = open(A, p.team), F = L.filter((i) => g.c[i].o < 0); return { k: 'pick', c: v.length ? v[0] : (F.length ? F : L)[Math.floor(P.rnd() * (F.length || L.length))] }; } return g.ph === 'ask' && !g.ans[p.pid] ? { k: 'a', n: g.seq, a: right(g.qi) } : null; },
};
module.exports.ops = {
  ...G.ops,
  pick(A, i) { if (!A.scr || A.phase !== 'play' || A.g.ph !== 'pick') return 'Lúc này không chọn đảo được.'; const w = why(A, A.g.turn, +i); if (w) return w; choose(A, +i, Date.now()); return ''; },
  // câu trả lời của một đội: true/false hoặc số thứ tự phương án (câu chọn một đáp án)
  enter(A, { i, v } = {}) { const g = A.g; if (!A.scr || g.ph !== 'ask' || !A.td[+i]) return 'Lúc này không nhập được.'; if (v === null) delete g.tv[+i]; else g.tv[+i] = typeof v === 'number' ? A._g(g.qi, v)[0] : !!v; return ''; },
  settle(A) { const g = A.g; if (!A.scr || g.ph !== 'ask') return 'Lúc này chưa chốt được.'; if (g.tv[g.turn] === undefined) return 'Nhập câu trả lời của đội tới lượt trước.'; resolve(A, Date.now()); return ''; },
  skip(A) { const g = A.g; if (A.phase !== 'play') return 'Trận chưa bắt đầu.'; if (g.ph === 'show') after(A, Date.now()); else if (g.ph === 'pick') turn(A, Date.now()); else return 'Đang chờ trả lời.'; return ''; },
};
