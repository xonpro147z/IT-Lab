// Đỉnh cao tinh thông (làm lại ở 2.26). Mỗi em tự leo theo nhịp của mình.
//  · Mỗi câu nắm vững đưa em lên một bậc. Câu sai quay lại sau ba câu, không tụt độ cao. Từ lượt thứ ba, câu ghép nối, sắp xếp, nhiều ý được phép bỏ qua.
//  · Cứ 3 hoặc 4 câu nắm vững là qua một chặng: vào trạm nghỉ, chọn 1 trong 3 món đồ chưa biết bên trong: đồ hỗ trợ, trò nhỏ, cơn bão cho cả lớp, hoặc chỉ là chỗ nghỉ yên.
//  · Đạt mốc thầy cô chọn là tinh thông, em vẫn được leo tiếp tới đỉnh. Chặng cuối là chặng mở đường: điểm thưởng và điểm mất đều gấp đôi.
//  · Ai tới trạm đầu tiên thì dọn đường cho cả lớp và được thưởng.
// tên, độ cao, tranh và đường leo của từng núi: src/ic3/mountains.js
const P = require('./play'), MT = ['fansipan', 'badden', 'fuji', 'everest', 'kilimanjaro', 'matterhorn', 'denali', 'aconcagua', 'ban', 'vesuvius'], all = (A) => [...A.players.values()], HOLD = 1200, STORM = 20000, CALM = 45000;
const order = (a, b) => b.score - a.score || b.mast.length - a.mast.length || a.joined - b.joined, rnd = (n) => Math.floor(Math.random() * n);
const KIT = ['cut', 'again', 'twice'], GAME = ['circle', 'pairs', 'swarm'];
// 12 phần: đồ hỗ trợ 6, trò nhỏ 4, yên 1, cơn bão 1
const find = () => { const r = rnd(12); return r < 6 ? { t: 'kit', k: KIT[rnd(3)] } : r < 10 ? { t: 'game', g: GAME[rnd(3)] } : r < 11 ? { t: 'rest' } : { t: 'storm' }; };
const camp = (A, n) => { let c = 0; while (c < A.camps.length && n >= A.camps[c]) c++; return c; };
function add(p, v) { p.score = Math.max(0, p.score + v); return v; }
function done(A, p, now) { p.done = true; p.doneAt = now; p.cur = -1; }
function next(A, p, now) { // hết câu chưa nắm vững thì dừng: không lặp lại đề như các trò khác
  p.qn++; p.qAt = Math.max(now, A.qStart || 0); const due = p.back.findIndex((b) => b.at <= p.qn); p.cur = due >= 0 ? p.back.splice(due, 1)[0].qi : p.k < p.o.length ? p.o[p.k++] : p.back.length ? p.back.shift().qi : -1; if (p.cur < 0) done(A, p, now);
}
module.exports = {
  id: 'mastery', name: 'Đỉnh cao tinh thông', self: true, keep: true, intro: 11000, MT, KIT, GAME,
  create(A, d) {
    A.opt = P.opts(d.opt); const n = P.int(d.nq, 1, 60, 60); A.qs = A.qs.slice(0, n); A.map = MT.includes(d.map) ? d.map : 'fansipan'; const g = +d.goal; A.goal = g >= 0.5 && g <= 1 ? g : 0.8; A.need = Math.max(1, Math.ceil(A.qs.length * A.goal)); A.items = d.items !== false; A.first = {};
    const T = A.qs.length, k = Math.max(1, Math.min(8, Math.round(T / 3.5))); A.camps = Array.from({ length: k }, (_, i) => Math.round(((i + 1) * T) / k)); // mốc số câu nắm vững của từng trạm, trạm cuối là đỉnh
  },
  init(A, p) { P.init(A, p); p.mast = []; p.cp = 0; p.kit = { cut: 0, again: 0, twice: 0 }; p.cutQ = 0; p.pend = null; p.clear = 0; p.retryN = 0; p.wrongN = 0; p.firstN = 0; p.firstOk = 0; p.games = 0; p.circle = 0; p.storm = 0; p.top = 0; p.peakAt = 0; p.pass = 0; if (A.phase === 'play') next(A, p, Date.now()); },
  act(A, p, a, now, grade) {
    if (p.done) return null; const B = p.pend;
    if (a.k === 'dig') { if (p.storm) { p.storm = 0; add(p, 20); P.event(p, 'dug', { d: 20 }); } return ''; }
    if (B) {
      if (a.k === 'pick' && B.t === 'rest') {
        const c = P.int(a.c, 0, 2, 0), L = [0, 1, 2].map(find); if (L[c].t === 'storm' && now - (A.stormAt || 0) < CALM) L[c] = { t: 'kit', k: 'twice' }; const it = L[c]; p.pend = null; // cả lớp không bị bão liên tục
        if (it.t === 'kit') p.kit[it.k] = Math.min(3, p.kit[it.k] + 1); if (it.t === 'game') p.pend = { t: 'game', g: it.g };
        if (it.t === 'storm') { A.stormAt = now; add(p, 100); for (const x of all(A)) if (x !== p && !x.done && !x.bot && !x.pend) { x.storm = now + STORM; P.event(x, 'storm', { who: p.name }); } }
        P.event(p, 'find', { c, all: L }); if (!p.pend) next(A, p, now); return '';
      }
      if (a.k === 'game' && B.t === 'game') { const r = Math.max(0, Math.min(1, +a.r || 0)), v = add(p, Math.round(r * 15) * 10); p.pend = null; p.games++; if (B.g === 'circle') p.circle = Math.max(p.circle, Math.round(r * 100)); P.event(p, 'game', { d: v, g: B.g }); next(A, p, now); return ''; } // shortcut: kết quả trò nhỏ do máy em tự báo, tối đa 150 điểm và không đổi độ cao; muốn chặt hơn thì chấm ở máy thầy cô
      return 'Em chọn một món ở trạm nghỉ trước nhé.';
    }
    const q = A.qs[p.cur], H = p.hist[p.cur];
    if (a.k === 'cut') { if (!p.kit.cut || !q || q.t !== 'one' || q.o.length < 3 || p.cutQ === p.qn) return 'Câu này không dùng được Kính lúp.'; p.kit.cut--; p.cutQ = p.qn; return ''; }
    if (a.k === 'pass') { if (!this.canPass(A, p)) return null; p.pass++; p.streak = 0; P.event(p, 'pass'); next(A, p, now); return ''; }
    if (!P.fits(p, a, now)) return null; const [ok, an] = grade(p.cur, a.a), last = camp(A, p.mast.length) >= A.camps.length - 1, x2 = last ? 2 : 1, first = !H, took = Math.max(0, Math.min(6e5, now - p.qAt));
    if (!ok && p.kit.again) { P.note(p, p.cur, ok, an, took); p.answered++; if (first) p.firstN++; p.kit.again--; if (p.cutQ === p.qn) p.cutQ++; p.qn++; P.event(p, 'again'); p.chance = p.cur; return ''; } // còn một lượt nữa cho đúng câu này; báo cáo học tập vẫn ghi lần đầu là sai
    const more = p.chance === p.cur; P.note(p, p.cur, ok, an, took); p.answered++; if (first) { p.firstN++; if (ok) p.firstOk++; } else if (!more) p.retryN++; p.last = { ok, qi: p.cur, n: p.qn };
    if (ok) {
      p.correct++; p.streak++; p.best = Math.max(p.best, p.streak); p.mast.push(p.cur); let v = (first || more ? 100 : 60) + Math.min(4, p.streak - 1) * 10; v *= x2; if (p.kit.twice) { p.kit.twice--; v *= 2; } add(p, v); const cp = camp(A, p.mast.length), up = cp > p.cp; p.cp = cp;
      if (p.mast.length >= A.need && !p.top) { p.top = now; } if (p.mast.length >= A.qs.length) { p.peakAt = now; if (!A.first.top) { A.first.top = p.pid; } add(p, 300); P.event(p, 'peak', { d: v + 300 }); done(A, p, now); return ''; }
      if (up) { const lead = !A.first[cp]; if (lead) { A.first[cp] = p.pid; p.clear++; add(p, 80); } P.event(p, 'camp', { d: v, cp, lead: lead ? 1 : undefined }); if (A.items) { p.pend = { t: 'rest' }; p.cur = -1; return ''; } } else P.event(p, p.top === now ? 'goal' : 'up', { d: v });
      next(A, p, now);
    } else { p.wrongN++; p.streak = 0; p.hold = now + HOLD; p.back.push({ qi: p.cur, at: p.qn + 4 }); const d = last ? add(p, -50) : 0; P.event(p, 'miss', { d }); next(A, p, now + HOLD); }
    return '';
  },
  canPass(A, p) { const q = p.cur >= 0 && A.qs[p.cur], H = p.hist[p.cur]; return !!q && ['match', 'order', 'multi', 'yesno'].includes(q.t) && !!H && H.n >= 2; },
  tick(A, now) { for (const p of A.players.values()) if (p.storm && now > p.storm) p.storm = 0; },
  over: (A) => { const L = P.live(A); return L.length > 0 && L.every((p) => p.done); },
  rank: order, win: (A, p) => p.mast.length >= A.need,
  // bốn danh hiệu cuối trận
  titles(A) { const L = all(A).filter((p) => p.answered), T = {}, best = (k, f) => { const s = L.filter((p) => f(p) > 0).sort((a, b) => f(b) - f(a))[0]; if (s) T[k] = s.pid; }; best('score', (p) => p.score); best('fast', (p) => (p.top ? 1e14 - p.top : 0)); best('clear', (p) => p.clear); best('retry', (p) => p.retryN); return T; },
  end(A) { A.ttl = this.titles(A); for (const p of all(A)) p.xt = `${p.mast.length}/${A.qs.length} câu nắm vững${p.peakAt ? ', lên tới đỉnh' : p.top ? ', đạt tinh thông' : ''}`; },
  me(A, p, rank) {
    const now = A.paused ? A.pauseAt : Date.now(), v = P.view(A, p); if (v.q && p.cutQ === p.qn) { const w = A.qs[p.cur], L = w.o.map((_, i) => i).filter((i) => i !== w.a); v.q.hide = L.filter((_, i) => i !== p.qn % L.length).slice(0, Math.max(1, w.o.length - 2)); }
    return { ...v, rank, mast: p.mast.length, need: A.need, cp: p.cp, kit: p.kit, canCut: !!(p.kit.cut && v.q && v.q.t === 'one' && v.q.o.length > 2 && p.cutQ !== p.qn), pass: this.canPass(A, p) || undefined, again: p.chance === p.cur && p.cur >= 0 ? 1 : undefined, pend: p.pend || undefined, storm: p.storm ? Math.max(0, p.storm - now) : undefined, top: !!p.top, done: p.done, peak: !!p.peakAt, back: p.back.length, retryN: p.retryN, wrongN: p.wrongN, firstN: p.firstN, firstOk: p.firstOk, clear: p.clear, circle: p.circle, last2: camp(A, p.mast.length) >= A.camps.length - 1 || undefined, win: A.phase === 'end' ? this.win(A, p) : undefined };
  },
  pub(A) { const L = all(A).slice(0, 80); return { opt: A.opt, pk: { total: A.qs.length, need: A.need, camps: A.camps, first: Object.keys(A.first).length }, seats: P.seats(A), mt: L.map((p) => p.mast.length), ttl: A.ttl, cir: L.filter((p) => p.circle).sort((a, b) => b.circle - a.circle).slice(0, 3).map((p) => [p.pid, p.circle]) }; },
  tv: (A) => ({ total: A.qs.length, need: A.need, camps: A.camps, top: all(A).filter((p) => p.top).length, peak: all(A).filter((p) => p.peakAt).length, retry: all(A).reduce((s, p) => s + p.retryN, 0), ttl: A.ttl }),
  row: (A, p) => ({ ...P.row(A, p), wrongN: p.wrongN, retryN: p.retryN, firstN: p.firstN, firstOk: p.firstOk, games: p.games, cp: p.cp, top: !!p.top, peak: !!p.peakAt, clear: p.clear, tries: p.mast.length ? +(p.answered / Math.max(1, Object.keys(p.hist).length)).toFixed(1) : 0 }),
  shift(A, d) { if (A.stormAt) A.stormAt += d; for (const p of all(A)) P.later(p, ['hold', 'storm', 'top', 'peakAt'], d); },
  bot: (A, p, right) => (p.pend ? (p.pend.t === 'rest' ? { k: 'pick', c: rnd(3) } : { k: 'game', r: Math.random() }) : p.cur >= 0 && Math.random() < 0.4 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null),
};
