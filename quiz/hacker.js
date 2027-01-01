// Hacker (làm lại ở 2.26). Mỗi em giữ một mật khẩu suốt trận. Câu đúng được mở 1 trong 3 ổ: điểm ₿, nhân đôi, nhân ba, ổ trống hoặc lượt HACK.
// HACK: chọn một bạn, máy hiện 3 mật khẩu, chỉ 1 đúng. Đúng thì lấy một phần ₿, bạn kia phải sửa máy mới chơi tiếp. Sai thì biết thêm mật khẩu đó không phải (mật khẩu không đổi, nên nhớ được là lợi thế).
// Mật khẩu, phần thưởng, đề sửa máy và ₿ đều do máy thầy cô giữ; máy em chỉ thấy phần của mình.
const P = require('./play'), crypto = require('crypto');
const PW = ['QUẢ TÁO', 'RỒNG CON', 'ROBOT', 'NGÔI SAO', 'CÚP VÀNG', 'CÀ RỐT', 'CON CUA', 'MẶT TRĂNG', 'TÀU HOẢ', 'VỎ ỐC', 'KẸO NGỌT', 'TRÁI TIM'], PICK = 20000, GUARD = 8000, UPLOAD = 4500, HOLD = 1500, TOP = 9999999;
// trọng số trên tổng 74: cộng nhiều hơn nhân, lượt hack khoảng 1 trên 8
const GIFT = [[3, { t: 'none' }], [4, { t: 'add', v: 10 }], [15, { t: 'add', v: 20 }], [15, { t: 'add', v: 30 }], [10, { t: 'add', v: 50 }], [4, { t: 'add', v: 100 }], [9, { t: 'mul', v: 2 }], [5, { t: 'mul', v: 3 }], [9, { t: 'hack' }]], SUM = GIFT.reduce((s, g) => s + g[0], 0);
const rnd = (n) => crypto.randomInt(n), mix = (L) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function gift() { let r = rnd(SUM); for (const [w, g] of GIFT) if ((r -= w) < 0) return { ...g }; }
const all = (A) => [...A.players.values()], order = (a, b) => b.score - a.score || b.correct - a.correct || a.joined - b.joined, say = (x) => x.toLocaleString('vi-VN');
// bốn kiểu sửa máy, đều làm bằng chuột trong vài giây: nối dây, nhớ đèn, làm mát, tải tệp
const FIX = ['wire', 'light', 'cool', 'load'];
function fix(g = FIX[rnd(FIX.length)]) {
  if (g === 'wire') { const r = mix([0, 1, 2, 3]); return { g, d: { r }, a: [0, 1, 2, 3].map((i) => r.indexOf(i)).join('') }; } // dây trái i nối cổng phải cùng màu
  if (g === 'light') { const s = []; while (s.length < 4) { const c = rnd(9); if (c !== s[s.length - 1]) s.push(c); } return { g, d: { s }, a: s.join('') }; }
  if (g === 'cool') { const t = 18 + rnd(20), from = 70 + rnd(26); return { g, d: { t, from }, a: String(t) }; }
  return { g: 'load', d: { ms: UPLOAD }, a: 'xong', at: Date.now() };
}
const pw = (p, now = Date.now()) => { if (!p.pw && now > p.pwDue) p.pw = p.pwOpts[rnd(p.pwOpts.length)]; return !!p.pw; }; // hết giờ chọn: máy chọn giúp
const safe = (T, now) => (T.lock || now - T.freeAt < GUARD ? 'guard' : T.score <= 0 ? 'empty' : '');
function log(A, x) { A.news = [{ n: (A.news[0] ? A.news[0].n : 0) + 1, ...x }, ...A.news].slice(0, 6); }
module.exports = {
  id: 'hacker', name: 'Hacker', self: true, keep: true, part: true, intro: 9000, PW, GIFT, fix,
  create(A, d) { A.opt = P.opts(d.opt); A.need = [0, 500, 1000, 2000, 5000].includes(+d.gold) ? +d.gold : 0; A.cut = [10, 20, 30].includes(+d.cut) ? +d.cut / 100 : 0.2; A.news = []; },
  init(A, p) { P.init(A, p); p.pwOpts = mix(PW).slice(0, 5); p.pw = null; p.pwDue = Math.max(Date.now(), A.qStart || 0) + PICK; p.pend = null; p.tried = {}; p.lock = null; p.fixN = 0; p.freeAt = 0; p.hacks = 0; p.hackFail = 0; p.hit = 0; p.gain = 0; p.loot = 0; p.box = null; if (A.phase === 'play') P.next(A, p, Date.now()); },
  act(A, p, a, now, grade) {
    if (a.k === 'setpw') { if (!p.pw && p.pwOpts.includes(a.w)) p.pw = a.w; return ''; }
    if (!pw(p, now)) return 'Em chọn mật khẩu trước nhé.';
    if (a.k === 'fix' && p.lock) {
      const L = p.lock, ok = L.g === 'load' ? now - L.at >= L.d.ms - 400 : String(a.v) === L.a;
      if (ok || p.fixN >= 2) { p.lock = null; p.fixN = 0; p.freeAt = now; P.event(p, 'fixed'); } else { p.fixN++; p.lock = fix(L.g); P.event(p, 'refix'); } return ''; // sai ba lần vẫn cho chơi tiếp, không ai bị kẹt
    }
    if (p.lock) return 'Máy em đang bị hack, em sửa máy trước đã.';
    const B = p.pend;
    if (a.k === 'chest' && B && B.t === 'chest') {
      const c = P.int(a.c, 0, 2, 0), r = B.opts[c], was = p.score; p.pend = r.t === 'hack' ? { t: 'hack' } : null; if (r.t === 'add') p.score += r.v; if (r.t === 'mul') p.score *= r.v; p.score = Math.min(TOP, p.score); p.gain += p.score - was;
      p.box = { c, all: B.opts }; P.event(p, 'box', { c, all: B.opts, d: p.score - was }); if (!p.pend) P.next(A, p, now); return '';
    }
    if (a.k === 'hack' && B && B.t === 'hack') {
      const T = A.players.get(a.p); if (!T || T === p) { p.pend = null; P.next(A, p, now); return ''; } const no = safe(T, now); if (no) return no === 'guard' ? `${T.name} đang sửa máy, em chọn bạn khác nhé.` : `${T.name} chưa có ₿, em chọn bạn khác nhé.`;
      pw(T, now + PICK * 2); p.pend = { t: 'pw', pid: T.pid, name: T.name, opts: mix([T.pw, ...mix(T.pwOpts.filter((w) => w !== T.pw)).slice(0, 2)]) }; return '';
    }
    if (a.k === 'pw' && B && B.t === 'pw') {
      const T = A.players.get(B.pid); if (!B.opts.includes(a.w)) return null; p.pend = null; P.next(A, p, now); if (!T) return '';
      if (a.w !== T.pw) { const L = (p.tried[T.pid] = p.tried[T.pid] || []); if (!L.includes(a.w)) L.push(a.w); p.hackFail++; P.event(p, 'deny', { who: T.name, w: a.w }); return ''; }
      const n = T.lock ? 0 : Math.min(T.score, Math.max(1, Math.round(T.score * A.cut))); T.score -= n; p.score = Math.min(TOP, p.score + n); p.hacks++; p.loot += n; if (n) { T.hit++; T.lock = fix(); T.fixN = 0; P.event(T, 'hit', { who: p.name, d: -n }); log(A, { a: p.name, b: T.name, v: n }); } P.event(p, 'grant', { who: T.name, d: n }); return '';
    }
    if (B) return 'Em chọn một ổ dữ liệu trước nhé.'; if (!P.fits(p, a, now)) return null;
    const [ok, an] = grade(p.cur, a.a); P.mark(A, p, ok, an, now, HOLD); if (ok) { p.pend = { t: 'chest', opts: [gift(), gift(), gift()] }; p.cur = -1; } else P.next(A, p, now + HOLD); return '';
  },
  over: (A) => A.need > 0 && all(A).some((p) => p.score >= A.need),
  rank: order, win: (A, p) => p.score > 0 && all(A).sort(order)[0] === p,
  end(A) { for (const p of all(A)) p.xt = `${say(p.score)} ₿, hack thành công ${p.hacks} lần, bị hack ${p.hit} lần`; },
  me(A, p, rank) {
    const now = A.paused ? A.pauseAt : Date.now(), B = p.pend; pw(p, now); const m = { ...P.view(A, p), rank, pw: p.pw, pwOpts: p.pw ? undefined : p.pwOpts, pwLeft: p.pw ? undefined : Math.max(0, p.pwDue - now), lock: p.lock ? { g: p.lock.g, d: p.lock.d, n: p.fixN } : undefined, hacks: p.hacks, hackFail: p.hackFail, hit: p.hit, win: A.phase === 'end' ? this.win(A, p) : undefined };
    if (!p.pw || p.lock || B) m.q = null; if (B) m.pend = B.t === 'chest' ? { t: 'chest' } : B.t === 'hack' ? { t: 'hack', list: all(A).filter((x) => x !== p).sort(order).map((x) => [x.pid, x.score, safe(x, now), (p.tried[x.pid] || []).length]) } : { t: 'pw', pid: B.pid, name: B.name, opts: B.opts, no: p.tried[B.pid] || [] }; return m;
  },
  pub: (A) => ({ opt: A.opt, hk: { need: A.need, cut: A.cut, news: A.news }, seats: P.seats(A) }), tv: (A) => ({ need: A.need, news: A.news }),
  row: (A, p) => ({ ...P.row(A, p), hacks: p.hacks, hackFail: p.hackFail, hit: p.hit, loot: p.loot, fixing: !!p.lock, pwOk: !!p.pw }),
  shift(A, d) { for (const p of all(A)) { P.later(p, ['hold', 'pwDue', 'freeAt'], d); if (p.lock && p.lock.at) p.lock.at += d; } },
  bot(A, p, right) {
    if (!p.pw) return { k: 'setpw', w: p.pwOpts[0] }; if (p.lock) return { k: 'fix', v: p.lock.a }; const B = p.pend, now = Date.now(); if (B) return B.t === 'chest' ? { k: 'chest', c: rnd(3) } : B.t === 'hack' ? { k: 'hack', p: (mix(all(A).filter((x) => x !== p && !safe(x, now)))[0] || {}).pid } : { k: 'pw', w: B.opts[rnd(3)] };
    return p.cur >= 0 && Math.random() < 0.5 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null;
  },
};
