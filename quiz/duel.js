// Kéo co 1vs1: cả lớp chia thành từng cặp, mọi cặp thi cùng lúc. Một trận 3 hiệp ngắn (hoặc 1), giữa hai hiệp có thử thách bấm nhịp.
//  · Hai em một cặp nhận cùng thứ tự câu. Câu đúng kéo dây về phía mình; chuỗi đúng thêm lực có giới hạn. Bấm nhịp chỉ cho lợi thế bằng 1/4 một câu đúng.
//  · Lớp lẻ: một em đấu với máy tập, mỗi trận đổi người. Bạn rớt mạng thì máy tập kéo thay tới khi bạn nối lại.
//  · Cách ghép: ngẫu nhiên, theo trình độ, thầy cô chỉ định, vòng tròn, loại trực tiếp (thua thì đấu nhánh giao lưu), luyện với máy.
const P = require('./play'); const FMT = { random: 'Ghép ngẫu nhiên', level: 'Ghép theo trình độ', manual: 'Thầy cô chỉ định', round: 'Vòng tròn', knock: 'Loại trực tiếp', bot: 'Luyện với máy' };
const PULL = 0.31, RUN = 0.046, EVEN = 0.08, BEAT = 0.08, VS = 6, GAP = 7, RES = 8, HOLD = 2000, BOT = 0.6, OFF = 12000; const clamp = (x) => Math.max(-1, Math.min(1, x));
const get = (A, id) => A.players.get(id), on = (p, now) => !!p && (p.bot || now - p.seen < OFF), all = (A) => [...A.players.values()], elo = (p) => p.pts * 1000 + p.correct;
function meet(A, a, b, tag) { return { a, b, tag, r: 0, w: [0, 0], h: [], lead: [0, 0], done: false, out: undefined, n: [0, 0], bt: [0, 0], sr: [0, 0] }; }
// ghép một trận mới. Không gặp lại người cũ khi còn người khác, máy tập xoay vòng cho em ít gặp nhất
function pairUp(A) {
  const D = A.du, L = all(A).filter((p) => on(p, Date.now())), C = [], m = D.m; if (A.fmt === 'bot') return L.map((p) => meet(A, p.pid, ''));
  if (A.fmt === 'round') { if (!D.ring) D.ring = P.perm(A.code, L.length).map((i) => L[i].pid); for (const p of L) if (!D.ring.includes(p.pid)) D.ring.push(p.pid); const R = D.ring.filter((id) => get(A, id)); if (R.length % 2) R.push(''); const n = R.length, k = m % Math.max(1, n - 1), W = [R[0], ...R.slice(1).map((_, i) => R[1 + ((i + k) % (n - 1))])]; for (let i = 0; i < n / 2; i++) { const a = W[i], b = W[n - 1 - i]; if (a || b) C.push(meet(A, a || b, a ? b : '')); } return C; }
  let G; if (A.fmt === 'knock') { if (m === 0) D.top = P.perm(A.code, L.length).map((i) => L[i].pid); G = [[D.top.map((id) => get(A, id)).filter(Boolean), 'top'], [L.filter((p) => !D.top.includes(p.pid)), 'fun']]; }
  else { if (m === 0 && A.fmt === 'manual') { const used = new Set(); for (const [a, b] of D.man) if (get(A, a) && get(A, b) && !used.has(a) && !used.has(b)) { used.add(a); used.add(b); C.push(meet(A, a, b)); } G = [[L.filter((p) => !used.has(p.pid))]]; } else G = [[L]]; }
  for (const [M, tag] of G) {
    const R = P.perm(A.code + m + (tag || ''), M.length).map((i) => M[i]); if (tag !== 'top' || m) R.sort((x, y) => (tag === 'top' ? 0 : m ? elo(y) - elo(x) : A.fmt === 'level' ? (y.lvl ?? 0.6) - (x.lvl ?? 0.6) : 0)); // sau trận đầu: gặp bạn có thành tích gần mình
    if (R.length % 2) { const b = tag === 'top' ? R[0] : [...R].reverse().reduce((x, y) => (y.solo < x.solo ? y : x)); R.splice(R.indexOf(b), 1); C.push(meet(A, b.pid, '', tag)); }
    const S = []; while (R.length) { const a = R.shift(); let j = R.findIndex((x) => !a.met.includes(x.pid)); if (j < 0 || tag === 'top') j = 0; S.push([a, R.splice(j, 1)[0]]); }
    // cuối danh sách có thể chỉ còn hai em đã gặp nhau: đổi người với một cặp khác để không ai gặp lại bạn cũ
    if (tag !== 'top') for (const p of S) if (p[0].met.includes(p[1].pid)) for (const q of S) { const k = q === p ? -1 : [0, 1].findIndex((i) => !p[0].met.includes(q[i].pid) && !p[1].met.includes(q[1 - i].pid)); if (k >= 0) { const x = p[1]; p[1] = q[k]; q[k] = x; break; } }
    for (const [a, b] of S) C.push(meet(A, a.pid, b.pid, tag));
  } return C;
}
// dòng câu mới cho một trận, hai em trong cặp cùng seed nên cùng thứ tự câu
function deck(A, p, seed) { p.sd0 = seed; p.lap = 0; p.o = A.opt.mix ? P.perm(A.code + '|' + seed, A.qs.length) : A.qs.map((_, i) => i); p.k = 0; p.back = []; p.cur = -1; p.streak = 0; }
function phase(A, ph, sec, now) { const D = A.du; D.ph = ph; D.t0 = now; D.end = now + sec * 1000; }
function match(A, now) {
  const D = A.du; D.m++; D.h = 0; D.pairs = pairUp(A); for (const p of all(A)) p.pr = -1; D.pairs.forEach((c, i) => { const a = get(A, c.a), b = get(A, c.b); a.pr = i; a.sd = 0; a.met.push(c.b); if (b) { b.pr = i; b.sd = 1; b.met.push(c.a); } else a.solo++; for (const x of [a, b]) if (x) deck(A, x, 'cặp' + D.m + '|' + i); }); phase(A, 'vs', VS, now);
}
function hiep(A, now) { const D = A.du; D.h++; for (const c of D.pairs) { c.r = clamp((c.lead[0] - c.lead[1]) * BEAT); c.lead = [0, 0]; c.done = Math.max(...c.w) > A.bo / 2; c.bt = [now + 8000, now + 8000]; c.sr = [0, 0]; } for (const p of all(A)) { p.streak = 0; p.hold = 0; if (p.cur < 0) P.next(A, p, now); else p.qAt = now; } phase(A, 'pull', A.opt.sec, now); }
function pull(c, s) { c.sr[s]++; c.r = clamp(c.r + (s ? -1 : 1) * (PULL + Math.min(2, c.sr[s] - 1) * RUN)); c.n[s]++; if (Math.abs(c.r) >= 0.999) finish(c); }
function finish(c) { if (c.done) return; c.done = true; const x = Math.abs(c.r) < EVEN ? 0.5 : c.r > 0 ? 1 : 0; c.h.push(x); if (x === 0.5) { c.w[0] += 0.5; c.w[1] += 0.5; } else c.w[x ? 0 : 1]++; }
function close(A) {
  const D = A.du, top = []; for (const c of D.pairs) {
    if (c.out !== undefined) continue; const a = get(A, c.a), b = get(A, c.b); let o = c.w[0] === c.w[1] ? (c.n[0] === c.n[1] || c.tag !== 'top' ? 0.5 : c.n[0] > c.n[1] ? 1 : 0) : c.w[0] > c.w[1] ? 1 : 0; if (o === 0.5 && c.tag === 'top') o = 1; c.out = o;
    [[a, o], [b, 1 - o]].forEach(([p, v]) => { if (!p) return; p.mp++; if (v === 1) p.mw++; if (v === 0.5) p.md++; p.pts += v === 1 ? 3 : v === 0.5 ? 1 : 0; p.res = [...p.res, v].slice(-16); }); if (c.tag === 'top') top.push(o ? c.a : c.b || c.a);
  } if (A.fmt === 'knock') { D.top = top; if (top.length === 1) D.champ = top[0]; } for (const p of all(A)) p.score = p.pts * 100 + p.correct;
}
module.exports = {
  id: 'duel', name: 'Kéo co 1vs1', self: true, keep: true, part: true, intro: 5000, FMT, BEAT,
  create(A, d) { A.opt = P.opts(d.opt); A.opt.sec = P.int((d.opt || {}).sec, 20, 90, 45); A.fmt = Object.hasOwn(FMT, String(d.fmt)) ? d.fmt : 'random'; A.bo = +d.bo === 1 ? 1 : 3; A.du = { m: -1, of: P.int(d.matches, 1, 12, 5), h: 0, ph: 'wait', t0: 0, end: 0, pairs: [], man: [], champ: '' }; },
  init(A, p) { P.init(A, p); p.pr = -1; p.sd = 0; p.pts = 0; p.mp = 0; p.mw = 0; p.md = 0; p.solo = 0; p.met = []; p.res = []; },
  start(A, S) { for (const p of all(A)) p.lvl = S ? S(p) : null; const n = A.players.size; if (A.fmt === 'round') A.du.of = Math.min(A.du.of, Math.max(1, n - 1 + (n % 2))); if (A.fmt === 'knock') A.du.of = Math.max(1, Math.ceil(Math.log2(Math.max(2, n)))); A.du.go = true; },
  act(A, p, a, now, grade) {
    const D = A.du, c = D.pairs[p.pr]; if (a.k === 'beat') { if (!c || D.ph !== 'gap' || p.bh === D.m * 9 + D.h) return null; p.bh = D.m * 9 + D.h; c.lead[p.sd] = Math.max(0, Math.min(1, +a.v || 0)); return ''; }
    if (p.pr < 0 && p.cur < 0) P.next(A, p, now); if (!(D.ph === 'pull' || p.pr < 0) || !P.fits(p, a, now)) return null; const qi = p.cur, [ok, an] = grade(qi, a.a); P.mark(A, p, ok, an, now, HOLD); if (c && !c.done) { if (ok) pull(c, p.sd); else c.sr[p.sd] = 0; } P.next(A, p, now + (ok ? 0 : HOLD)); p.score = p.pts * 100 + p.correct; this.tick(A, now); return '';
  },
  tick(A, now) {
    const D = A.du; if (A.phase !== 'play' || now < A.qStart || D.over) return; if (D.go) { D.go = false; return match(A, now); }
    if (D.ph === 'vs' && now > D.end) return hiep(A, now);
    if (D.ph === 'pull') { for (const c of D.pairs) { if (c.done) continue; [c.a, c.b].forEach((id, s) => { if (c.done || (id && on(get(A, id), now))) { c.bt[s] = Math.max(c.bt[s], now + 9000); return; } if (now > c.bt[s]) { c.bt[s] = now + 11000 + P.rnd() * 4000; if (P.rnd() < BOT) pull(c, s); else c.sr[s] = 0; } }); } if (now > D.end) D.pairs.forEach(finish); if (D.pairs.every((c) => c.done)) { const last = D.h >= A.bo || D.pairs.every((c) => Math.max(...c.w) > A.bo / 2); if (last) { close(A); phase(A, 'res', RES, now); } else phase(A, 'gap', GAP, now); } return; }
    if (D.ph === 'gap' && now > D.end) return hiep(A, now); if (D.ph === 'res' && now > D.end) { if (D.m + 1 >= D.of || D.champ || !A.players.size) { D.over = true; return; } match(A, now); }
  },
  over: (A) => !!A.du.over,
  end(A) { if (['pull', 'gap'].includes(A.du.ph)) { for (const c of A.du.pairs) if (!c.done && A.du.ph === 'pull') finish(c); close(A); A.du.ph = 'res'; } for (const p of all(A)) { p.score = p.pts * 100 + p.correct; p.xt = `${p.mw} thắng, ${p.md} hoà, ${p.mp - p.mw - p.md} thua`; } },
  rank: (a, b, A) => (A.du && A.du.champ ? (b.pid === A.du.champ) - (a.pid === A.du.champ) : 0) || b.pts - a.pts || b.correct - a.correct || a.joined - b.joined,
  win(A, p) { const L = all(A).sort((a, b) => this.rank(a, b, A)); return p.pts > 0 && (A.du.champ ? A.du.champ === p.pid : L[0].pts === p.pts && L[0].correct === p.correct); },
  who: (A, id, s) => { const p = get(A, id); return p ? { pid: id, name: p.name, look: p.look, off: !on(p, Date.now()) || undefined } : { pid: '', name: 'Máy tập Rùa Nhỏ', look: { hat: 'none', skin: '#8fce72', topColor: '#0b7f76' }, bot: 1 }; },
  me(A, p, rank) { const D = A.du, c = D.pairs[p.pr], m = P.view(A, p); if (D.ph !== 'pull' && p.pr >= 0) m.q = null; return { ...m, rank, pts: p.pts, mw: p.mw, md: p.md, mp: p.mp, res: p.res, beat: p.bh === D.m * 9 + D.h, pair: c ? { opp: this.who(A, p.sd ? c.a : c.b), r: Math.round((p.sd ? -c.r : c.r) * 1000) / 1000, w: p.sd ? [c.w[1], c.w[0]] : c.w, h: c.h.map((x) => (p.sd ? 1 - x : x)), n: p.sd ? [c.n[1], c.n[0]] : c.n, done: c.done, out: c.out === undefined ? undefined : p.sd ? 1 - c.out : c.out, tag: c.tag } : null, win: A.phase === 'end' ? this.win(A, p) : undefined }; },
  clock(A) { const D = A.du, now = A.paused ? A.pauseAt : Date.now(); return { m: D.m, of: D.of, h: D.h, bo: A.bo, ph: D.ph, left: Math.max(0, D.end - now), fmt: A.fmt, sec: A.opt.sec, champ: D.champ || undefined }; },
  pub(A) { return { opt: A.opt, du: this.clock(A) }; },
  tv(A) { return { ...this.clock(A), man: A.du.man, pairs: A.du.pairs.map((c) => ({ a: c.a, b: c.b, r: Math.round(c.r * 100) / 100, w: c.w, done: c.done, out: c.out, tag: c.tag, n: c.n, off: [!on(get(A, c.a), Date.now()), !!c.b && !on(get(A, c.b), Date.now())] })) }; },
  row: (A, p) => ({ ...P.row(A, p), pts: p.pts, mw: p.mw, md: p.md, mp: p.mp, pr: p.pr }),
  shift(A, d) { P.later(A.du, ['t0', 'end'], d); for (const c of A.du.pairs) c.bt = c.bt.map((t) => t + d); for (const p of all(A)) P.later(p, ['hold'], d); },
  ops: { pair(A, [a, b] = []) { if (A.phase !== 'lobby') return 'Chỉ định cặp ở sảnh chờ, trước khi bắt đầu.'; const D = A.du; if (!get(A, a)) return 'Không thấy em này.'; D.man = D.man.filter((x) => ![a, b].some((id) => id && x.includes(id))); if (b && b !== a && get(A, b)) D.man.push([a, b]); return ''; }, skip(A) { const D = A.du; if (A.phase !== 'play' || D.ph === 'wait') return 'Trận chưa bắt đầu.'; D.end = Date.now() - 1; return ''; } },
  bot: (A, p, right) => (A.du.ph === 'gap' && p.pr >= 0 && p.bh !== A.du.m * 9 + A.du.h ? { k: 'beat', v: P.rnd() } : (A.du.ph === 'pull' || p.pr < 0) && p.cur >= 0 && P.rnd() < 0.5 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null),
};
