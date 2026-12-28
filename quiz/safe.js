// Bí mật két sắt: mỗi em giữ một két có mã bằng biểu tượng. Câu đúng cho một chìa khoá và một phần thưởng; mỗi chìa là một lần thử mã két khác.
//  · Thử mã xong máy báo mấy ký hiệu đúng chỗ, mấy ký hiệu có nhưng sai chỗ. Sổ tay tự ghi lại, em suy luận cho lần sau.
//  · Mở được: 30 pha lê từ kho chung, lấy thêm tối đa 10% (không quá 15) của chủ két. Chủ két đổi mã và được bảo vệ một phút. Em ở nửa dưới bảng không bị lấy.
//  · Két Rùa Vua là của riêng từng em, ai cũng thử được, đổi mã sau mỗi lần mở.
// Mã két là biểu tượng trong trò, sinh ngẫu nhiên mỗi trận, không liên quan mật khẩu tài khoản.
const P = require('./play'), crypto = require('crypto'); const SYM = ['star', 'moon', 'leaf', 'fish', 'shell', 'bolt'], LV = [[3, 4], [3, 5], [4, 6]];
const KEYS = 4, GAPMS = 4000, TRIES = 6, CLUES = 2, GUARD = 60000, AIM = 20000, CRACK = 30, KING = 25, GEM = 10, HOLD = 2500;
const all = (A) => [...A.players.values()], shuf = (n) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const make = (A) => shuf(A.lv[1]).slice(0, A.lv[0]), note = (p, id, gen) => { const n = p.book[id]; return n && n.gen === gen ? n : (p.book[id] = { gen, t: [], c: [] }); }, genOf = (A, p, id) => (id === 'vua' ? p.kgen : (A.players.get(id) || {}).gen), codeOf = (A, p, id) => (id === 'vua' ? p.king : (A.players.get(id) || {}).code);
const low = (A, x) => { const L = all(A).sort((a, b) => b.score - a.score); return L.length < 4 || L.indexOf(x) >= L.length / 2; };
// vì sao chưa thử được két này. '' là được
function shut(A, p, id, now) { if (id === 'vua') return note(p, id, p.kgen).t.length >= TRIES ? 'used' : ''; const x = A.players.get(id); if (!x || x === p) return 'gone'; if (now < x.guard) return 'guard'; if (note(p, id, x.gen).t.length >= TRIES) return 'used'; return all(A).filter((y) => y !== p && y !== x && y.aim === id && now - y.aimAt < AIM).length >= 2 ? 'busy' : ''; }
module.exports = {
  id: 'safe', name: 'Bí mật két sắt', self: true, keep: true, part: true, intro: 6000, SYM, LV, TRIES,
  create(A, d) { A.opt = P.opts(d.opt); A.lv = LV[P.int(d.level, 1, 3, 1) - 1]; },
  init(A, p) { P.init(A, p); p.code = make(A); p.gen = 1; p.king = make(A); p.kgen = 1; p.key = 1; p.sh = 0; p.box = 0; p.book = {}; p.guard = 0; p.aim = 'vua'; p.aimAt = 0; p.tryAt = 0; p.open = 0; p.lost = 0; p.news = null; if (A.phase === 'play') P.next(A, p, Date.now()); },
  act(A, p, a, now, grade) {
    if (a.k === 'a') { if (p.box) return 'Em chọn phần thưởng trước nhé.'; if (!P.fits(p, a, now)) return null; const [ok, an] = grade(p.cur, a.a); P.mark(A, p, ok, an, now, HOLD); if (ok) { p.key = Math.min(KEYS, p.key + 1); p.box = 1; P.event(p, 'key', {}); } else P.next(A, p, now + HOLD); return ''; }
    if (a.k === 'box') {
      if (!p.box) return null; if (a.t === 'gem') p.score += GEM; else if (a.t === 'shield') { if (p.sh) return 'Em đã có khiên rồi.'; p.sh = 1; }
      else if (a.t === 'clue') { const g = genOf(A, p, p.aim), C = codeOf(A, p, p.aim); if (!C) return 'Két này không còn. Em chọn két khác.'; const N = note(p, p.aim, g); if (N.c.length >= CLUES) return 'Két này đã đủ hai manh mối.'; const out = Array.from({ length: A.lv[1] }, (_, i) => i).filter((s) => !C.includes(s) && !N.c.some((c) => c.s === s && c.no)); if (out.length) N.c.push({ s: out[crypto.randomInt(out.length)], no: 1 }); else { const i = crypto.randomInt(C.length); N.c.push({ s: C[i], at: i }); } }
      else return null; p.box = 0; P.event(p, a.t, {}); P.next(A, p, now); return '';
    }
    if (a.k === 'aim') { const id = String(a.t), w = shut(A, p, id, now); if (w === 'gone' || w === 'guard' || w === 'busy') return { gone: 'Két này không còn.', guard: 'Két này đang được bảo vệ.', busy: 'Đã có hai bạn đang thử két này. Em chọn két khác nhé.' }[w]; p.aim = id; p.aimAt = now; return ''; }
    if (a.k !== 'try') return null; const id = p.aim, w = shut(A, p, id, now); if (w) return { gone: 'Két này không còn.', guard: 'Két này đang được bảo vệ.', used: 'Em đã hết lượt thử két này.', busy: 'Đã có hai bạn đang thử két này.' }[w]; if (!p.key) return 'Em cần một chìa khoá. Trả lời đúng để có thêm.'; if (now - p.tryAt < GAPMS) return 'Khoá đang xoay lại, chờ chút nhé.';
    const C = codeOf(A, p, id), g = Array.isArray(a.g) ? a.g.map(Number) : []; if (g.length !== C.length || g.some((x) => !Number.isInteger(x) || x < 0 || x >= A.lv[1]) || new Set(g).size !== g.length) return 'Mỗi ô chọn một biểu tượng khác nhau.';
    p.key--; p.tryAt = now; p.aimAt = now; const ex = g.filter((x, i) => C[i] === x).length, near = g.filter((x) => C.includes(x)).length - ex; note(p, id, genOf(A, p, id)).t.push([g, ex, near]); if (ex < C.length) { P.event(p, 'try', { ex, near }); return ''; }
    p.open++; if (id === 'vua') { p.score += KING; p.king = make(A); p.kgen++; P.event(p, 'open', { gain: KING, who: 'Rùa Vua' }); return ''; }
    const x = A.players.get(id); let cut = 0, kept = ''; if (x.sh) { x.sh = 0; kept = 'shield'; } else if (low(A, x)) kept = 'low'; else cut = Math.min(15, Math.floor(x.score * 0.1)); x.score -= cut; x.lost += cut; x.code = make(A); x.gen++; x.guard = now + GUARD; x.news = { n: (x.news ? x.news.n : 0) + 1, by: p.name, cut, kept }; p.score += CRACK + cut; p.aim = 'vua'; P.event(p, 'open', { gain: CRACK + cut, who: x.name }); return '';
  },
  over: () => false, rank: (a, b) => b.score - a.score || b.open - a.open || b.correct - a.correct || a.joined - b.joined, win(A, p) { const L = all(A).sort(this.rank); return p.score > 0 && L[0].score === p.score && L[0].open === p.open; },
  end(A) { for (const p of all(A)) p.xt = `Mở ${p.open} két`; },
  me(A, p, rank) {
    const now = A.paused ? A.pauseAt : Date.now(), N = note(p, p.aim, genOf(A, p, p.aim) || 0), m = P.view(A, p); if (p.box) m.q = null;
    return { ...m, rank, key: p.key, keyMax: KEYS, sh: p.sh, box: !!p.box, code: p.code, aim: p.aim, aimName: p.aim === 'vua' ? 'Rùa Vua' : (A.players.get(p.aim) || {}).name || '', notes: N.t, clues: N.c, left: TRIES - N.t.length, cool: Math.max(0, GAPMS - (now - p.tryAt)), guard: Math.max(0, p.guard - now), open: p.open, news: p.news, aims: all(A).filter((x) => x !== p).map((x) => [x.pid, shut(A, p, x.pid, now), (p.book[x.pid] && p.book[x.pid].gen === x.gen ? p.book[x.pid].t.length : 0), x.score]), king: shut(A, p, 'vua', now), win: A.phase === 'end' ? this.win(A, p) : undefined };
  },
  pub(A) { return { opt: A.opt, sf: { n: A.lv[0], m: A.lv[1], sym: SYM.slice(0, A.lv[1]), tries: TRIES }, seats: P.seats(A) }; }, row: (A, p) => ({ ...P.row(A, p), open: p.open, key: p.key, sh: p.sh, lost: p.lost }),
  shift(A, d) { for (const p of all(A)) P.later(p, ['hold', 'guard', 'aimAt', 'tryAt'], d); },
  bot(A, p, right) { const now = Date.now(); if (p.box) return { k: 'box', t: ['gem', 'clue', 'gem', p.sh ? 'gem' : 'shield'][Math.floor(P.rnd() * 4)] }; if (p.key && now - p.tryAt > GAPMS && P.rnd() < 0.4) { if (shut(A, p, p.aim, now)) { const L = all(A).filter((x) => x !== p && !shut(A, p, x.pid, now)); return L.length ? { k: 'aim', t: L[Math.floor(P.rnd() * L.length)].pid } : null; } return { k: 'try', g: guess(A, p) }; } return p.cur >= 0 && P.rnd() < 0.4 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null; },
};
// học sinh ảo: chọn một mã còn khớp với mọi ghi chép
function guess(A, p) { const N = note(p, p.aim, genOf(A, p, p.aim)); for (let k = 0; k < 200; k++) { const g = make(A); if (N.t.every(([h, e, n]) => { const x = h.filter((s, i) => g[i] === s).length; return x === e && h.filter((s) => g.includes(s)).length - x === n; }) && N.c.every((c) => (c.no ? !g.includes(c.s) : g[c.at] === c.s))) return g; } return make(A); }
