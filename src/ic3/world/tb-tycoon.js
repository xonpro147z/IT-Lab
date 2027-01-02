// Tỉ phú Đảo: bàn 32 ô. Mua đất, xây nhà, khách sạn, thu tiền thuê, mua lại đất, vòng quay may mắn. Luật thuần, chủ bàn chạy.
// Tiền tính bằng nghìn (K). Cấp của thành phố: 0 đất trống, 1-3 số nhà, 4 khách sạn.
// kiểu ô: g xuất phát | p thành phố | b bãi biển | c vòng quay | i đảo hoang | v giải vô địch | a du lịch | x thuế
const KIND = 'gpppbpppipppcpbpvpbpcpppabppcpxp', GR = [0, 0, 0, 0, -1, 1, 1, 1, -1, 2, 2, 2, -1, 3, -1, 3, -1, 4, -1, 4, -1, 5, 5, 5, -1, -1, 6, 6, -1, 7, -1, 7], PR = [0, 60, 60, 80, 100, 100, 100, 120, 0, 140, 140, 160, 0, 180, 120, 200, 0, 220, 140, 240, 0, 260, 260, 280, 0, 160, 300, 320, 0, 360, 0, 400];
const NAME = {
  the: 'Xuất phát|Bangkok|Chiang Mai|Jakarta|Phuket|Singapore|Manila|Đài Bắc|Đảo hoang|Seoul|Busan|Osaka|Vòng quay|Cairo|Maldives|Istanbul|Giải vô địch|Praha|Hawaii|Vienna|Vòng quay|Toronto|Chicago|San Francisco|Du lịch|Nice|Milan|Roma|Vòng quay|Paris|Thuế|London',
  viet: 'Xuất phát|Hà Giang|Sa Pa|Hạ Long|Trà Cổ|Hải Phòng|Nam Định|Ninh Bình|Đảo hoang|Vinh|Phong Nha|Huế|Vòng quay|Hội An|Mỹ Khê|Quy Nhơn|Giải vô địch|Pleiku|Nha Trang|Buôn Ma Thuột|Vòng quay|Đà Lạt|Biên Hoà|Vũng Tàu|Du lịch|Mũi Né|Cần Thơ|Cà Mau|Vòng quay|Hà Nội|Thuế|TP Hồ Chí Minh',
};
export const N = 32, KINDS = [...KIND], GROUP_OF = GR, PRICE = PR, nameOf = (map, k) => (NAME[map] || NAME.the).split('|')[k] || '', land = (k) => KINDS[k] === 'p' || KINDS[k] === 'b', SALARY = 300, FREE = 200, FLY = 50;
const GROUPS = [0, 1, 2, 3, 4, 5, 6, 7].map((g) => GR.map((x, k) => (x === g && KIND[k] === 'p' ? k : -1)).filter((k) => k >= 0)), BEACH = [...KIND].map((c, k) => (c === 'b' ? k : -1)).filter((k) => k >= 0), LINES = [0, 8, 16, 24].map((a) => [1, 2, 3, 4, 5, 6, 7].map((d) => a + d).filter(land));
// thẻ của vòng quay: [mã, tên, giải thích]
export const CARDS = [['Trúng giải rút thăm', 'Nhận 200K từ ngân hàng.'], ['Mùa du lịch', 'Nhận 30K cho mỗi ô đất của em.'], ['Sinh nhật vui vẻ', 'Mỗi bạn mừng em 50K.'], ['Đi quá tốc độ', 'Nộp phạt 100K.'], ['Sửa nhà', 'Trả 20K mỗi căn nhà, 80K mỗi khách sạn.'], ['Góp quỹ từ thiện', 'Tặng 10% tiền mặt cho bạn ít tiền nhất.'], ['Về vạch xuất phát', 'Đi tới Xuất phát và nhận lương.'], ['Vé máy bay', 'Bay tới ô Du lịch, lượt sau chọn nơi đến.'], ['Bão lớn', 'Dạt vào Đảo hoang, không nhận lương.'], ['Mùa giải mới', 'Tới Giải vô địch và chọn nơi đăng cai.'], ['Nghỉ biển', 'Đi tới bãi biển gần nhất phía trước.'], ['Quay đầu', 'Lùi lại ba ô.'],
  ['Động đất', 'Chọn thành phố của bạn khác, làm sập một căn nhà.'], ['Mất điện', 'Chọn đất của bạn khác, miễn tiền thuê hai vòng.'], ['Bán lại cho ngân hàng', 'Chọn thành phố của bạn khác, ngân hàng mua lại đúng giá đã bỏ ra.'], ['Đổi đất', 'Đổi một thành phố của em lấy một thành phố của bạn khác.'], ['Lễ hội đường phố', 'Chọn đất của em, tiền thuê nhân đôi đến hết ván.'], ['Đội thợ xây', 'Xây miễn phí một căn nhà ở thành phố của em.'], ['Lá chắn', 'Che chở một ô đất khỏi thẻ tấn công kế tiếp.'], ['Thiên thần', 'Giữ lại. Miễn tiền thuê một lần.'], ['Phiếu giảm giá', 'Giữ lại. Giảm một nửa tiền thuê một lần.'], ['Thuyền cứu hộ', 'Giữ lại. Rời Đảo hoang miễn phí một lần.']];
export const MODES = { nhanh: [8, 1500, 'Nhanh, 8 phút'], chuan: [15, 2000, 'Chuẩn, 15 phút'], daigia: [25, 4000, 'Đại gia, 25 phút'] };
export const money = (v) => (v >= 1000 ? `${+(v / 1000).toFixed(2)}M` : `${v}K`);
// ---------- giá trị ----------
export const buildCost = (k, lv) => (lv === 4 ? PR[k] : Math.round(PR[k] * 0.5)); // tiền để lên tới cấp lv
export const spent = (k, lv) => { let s = PR[k]; for (let j = 1; j <= lv; j++) s += buildCost(k, j); return s; };
const all = (S, L, i) => L.every((k) => S.o[k] === i), RATE = [0.2, 0.7, 1.6, 2.8, 4.5];
export const rent = (S, k) => { const o = S.o[k]; if (o < 0 || S.off[k]) return 0; const r = KIND[k] === 'b' ? 25 * 2 ** (BEACH.filter((b) => S.o[b] === o).length - 1) : PR[k] * RATE[S.lv[k]] * (all(S, GROUPS[GR[k]], o) ? 2 : 1); return Math.round(r * (S.fes[k] ? 2 : 1) * (S.cup === k ? Math.min(5, S.cn + 1) : 1)); };
const own = (S, i) => S.o.map((o, k) => (o === i ? k : -1)).filter((k) => k >= 0), estate = (S, i) => own(S, i).reduce((a, k) => a + spent(k, S.lv[k]), 0);
export const wealth = (S, i) => (S.out[i] ? 0 : S.m[i] + estate(S, i));
const alive = (S) => S.m.map((_, i) => i).filter((i) => !S.out[i]);
const wins = (S, i) => (GROUPS.filter((g) => all(S, g, i)).length >= 3 ? 'n' : LINES.some((l) => all(S, l, i)) ? 'c' : all(S, BEACH, i) ? 'b' : '');
const free = (S, k) => { S.o[k] = -1; S.lv[k] = S.fes[k] = S.sh[k] = S.off[k] = 0; if (S.cup === k) S.cup = -1; };
// ---------- lượt ----------
const ask = (S, ph) => { S.ph = ph; };
function over(S, W, why) { S.win = W; S.why = why; S.ph = 'e'; }
function check(S) { const A = alive(S); if (A.length < 2) return over(S, A, 't'), true; for (const i of A) { const w = wins(S, i); if (w) return over(S, [i], w), true; } return false; }
function rich(S) { const W = S.m.map((_, i) => wealth(S, i)), hi = Math.max(...W); over(S, W.map((v, i) => (v === hi && !S.out[i] ? i : -1)).filter((i) => i >= 0), 'g'); }
function turnOver(S, now) {
  if (S.win || check(S)) return; if (now >= S.until || S.tk > 1500) return rich(S);
  const i = S.t; if (S.again && !S.out[i] && !S.isl[i]) { S.again = false; S.ph = S.fly[i] ? 'f' : 'r'; return; }
  S.again = false; S.dbl = 0; do { S.t = (S.t + 1) % S.m.length; if (!S.t) { S.rd++; S.off = S.off.map((v) => Math.max(0, v - 1)); } } while (S.out[S.t]); S.ph = S.isl[S.t] ? 'i' : S.fly[S.t] ? 'f' : 'r';
}
// trả tiền: đủ thì trả ngay, thiếu thì phải bán đất (pha s), bán hết vẫn thiếu thì rời bàn
function pay(S, i, n, to, then) {
  if (S.m[i] >= n) { S.m[i] -= n; if (to >= 0) S.m[to] += n; if (n) S.f.push(['$', i, to, n]); return then(); }
  if (S.m[i] + own(S, i).reduce((a, k) => a + half(S, k), 0) < n) { const all1 = S.m[i] + own(S, i).reduce((a, k) => a + half(S, k), 0); if (to >= 0) S.m[to] += all1; S.m[i] = 0; own(S, i).forEach((k) => free(S, k)); S.out[i] = 1; S.again = false; S.f.push(['x', i]); return then(true); }
  S.debt = { n, to, then }; ask(S, 's');
}
const half = (S, k) => Math.round(spent(k, S.lv[k]) / 2), done = (S, now) => () => turnOver(S, now);
function walk(S, i, to, how, salary = true) { const a = S.pos[i]; S.pos[i] = to; S.f.push([how, i, a, to]); if (salary && how !== 'j' && how !== '<' && to < a) { S.m[i] += SALARY; S.f.push(['+', i, SALARY]); } }
function island(S, i) { S.pos[i] = 8; S.isl[i] = 3; S.again = false; }
function land1(S, i, now) {
  const k = S.pos[i], c = KIND[k], end = done(S, now);
  if (c === 'i') { island(S, i); return end(); }
  if (c === 'c') return spin(S, i, now);
  if (c === 'x') { const n = Math.round(estate(S, i) * 0.1); S.f.push(['t', i, n]); return pay(S, i, n, -1, end); }
  if (c === 'a') { S.fly[i] = 1; S.again = false; return end(); }
  if (c === 'v') return own(S, i).length ? ask(S, 'v') : end();
  if (c === 'g') return own(S, i).some((q) => KIND[q] === 'p' && S.lv[q] < 4 && S.m[i] >= buildCost(q, S.lv[q] + 1)) ? ask(S, 'g') : end();
  if (S.o[k] < 0) return S.m[i] >= PR[k] ? ask(S, 'b') : end();
  if (S.o[k] === i) return c === 'p' && S.lv[k] < 4 && S.m[i] >= buildCost(k, S.lv[k] + 1) ? ask(S, 'u') : end();
  const r = rent(S, k); if (!r) { S.f.push(['0', i, k]); return end(); } if (S.held[i].includes('A') || S.held[i].includes('P')) return ask(S, 'q'); charge(S, i, r, now);
}
function charge(S, i, r, now) { const k = S.pos[i], o = S.o[k]; S.f.push(['r', i, o, r, k]); pay(S, i, r, o, (out) => { if (!out && S.buy && KIND[k] === 'p' && S.lv[k] < 4 && S.o[k] === o && S.m[i] >= 2 * spent(k, S.lv[k])) return ask(S, 'o'); turnOver(S, now); }); }
// ---------- vòng quay ----------
const foe = (S, i) => S.o.map((o, k) => (o >= 0 && o !== i && KIND[k] === 'p' ? k : -1)).filter((k) => k >= 0);
// các ô được chọn ở pha hiện tại
export function targets(S, i) {
  const mineAll = own(S, i), city = mineAll.filter((k) => KIND[k] === 'p'); if (S.ph === 's' || S.ph === 'v') return mineAll; if (S.ph === 'g') return city.filter((k) => S.lv[k] < 4 && S.m[i] >= buildCost(k, S.lv[k] + 1)); if (S.ph === 'f') return KINDS.map((_, k) => k).filter((k) => k !== S.pos[i]);
  if (S.ph === 'k') return { 12: () => foe(S, i).filter((k) => S.lv[k] > 0), 13: () => S.o.map((o, k) => (o >= 0 && o !== i ? k : -1)).filter((k) => k >= 0), 14: () => foe(S, i), 15: () => (S.pick < 0 ? city : foe(S, i).filter((k) => S.lv[k] < 4)), 16: () => mineAll.filter((k) => !S.fes[k]), 17: () => city.filter((k) => S.lv[k] < 3), 18: () => mineAll.filter((k) => !S.sh[k]) }[S.card](); return [];
}
function spin(S, i, now) {
  const c = Math.floor(S.rnd() * CARDS.length), end = done(S, now); S.card = c; S.f.push(['c', i, c]); const give = (n) => { S.m[i] += n; S.f.push(['+', i, n]); end(); };
  if (c === 0) return give(200); if (c === 1) return give(30 * own(S, i).length);
  if (c === 2) { for (const j of alive(S)) if (j !== i) { const n = Math.min(50, S.m[j]); S.m[j] -= n; S.m[i] += n; S.f.push(['$', j, i, n]); } return end(); }
  if (c === 3) return pay(S, i, 100, -1, end); if (c === 4) return pay(S, i, own(S, i).reduce((a, k) => a + (S.lv[k] === 4 ? 80 : 20 * S.lv[k]), 0), -1, end);
  if (c === 5) { const A = alive(S).filter((j) => j !== i).sort((a, b) => S.m[a] - S.m[b]); return pay(S, i, Math.round(S.m[i] * 0.1), A[0] ?? -1, end); }
  if (c === 6) { walk(S, i, 0, 'm'); return land1(S, i, now); } if (c === 7) { walk(S, i, 24, 'j', false); return land1(S, i, now); } if (c === 8) { walk(S, i, 8, 'j', false); return land1(S, i, now); } if (c === 9) { walk(S, i, 16, 'm'); return land1(S, i, now); }
  if (c === 10) { const p = S.pos[i]; walk(S, i, BEACH.find((b) => b > p) ?? BEACH[0], 'm'); return land1(S, i, now); } if (c === 11) { walk(S, i, (S.pos[i] + N - 3) % N, '<', false); return land1(S, i, now); }
  if (c >= 19) { S.held[i] += 'APT'[c - 19]; return end(); }
  S.pick = -1; ask(S, 'k'); if (!targets(S, i).length || (c === 15 && !foe(S, i).some((k) => S.lv[k] < 4))) { S.f.push(['-', i]); return end(); }
}
function use(S, i, k, now) { // thẻ cần chọn ô
  const c = S.card, end = done(S, now); if (c === 15 && S.pick < 0) { S.pick = k; return; }
  const hit = c === 12 || c === 13 || c === 14 || c === 15; if (hit && S.sh[k]) { S.sh[k] = 0; S.f.push(['s', i, k]); return end(); }
  if (c === 12) { S.lv[k]--; S.f.push(['q', i, k]); } if (c === 13) { S.off[k] = 2; S.f.push(['o', i, k]); } if (c === 14) { const o = S.o[k], n = spent(k, S.lv[k]); S.m[o] += n; free(S, k); S.f.push(['e', i, k]); S.f.push(['+', o, n]); }
  if (c === 15) { const a = S.pick, o = S.o[k]; S.o[a] = o; S.o[k] = i; S.f.push(['w', i, a, k]); } if (c === 16) { S.fes[k] = 1; S.f.push(['l', i, k]); } if (c === 17) { S.lv[k]++; S.f.push(['u', i, k, S.lv[k]]); } if (c === 18) { S.sh[k] = 1; S.f.push(['h', i, k]); } end();
}
function rollMove(S, i, now) { const d = S.d[0] + S.d[1]; walk(S, i, (S.pos[i] + d) % N, 'm'); land1(S, i, now); }
export default {
  ic: 'city', name: 'Tỉ phú Đảo', d: 'Mua đất, xây nhà, thu tiền thuê. Độc quyền ba nhóm màu, cả một cạnh bàn hoặc mọi bãi biển thì thắng ngay. Hết giờ ai nhiều tài sản nhất thì thắng.', min: 2, max: 4, sec: 25,
  opts: [['map', 'Bản đồ', [['the', 'Vòng quanh thế giới'], ['viet', 'Xuyên Việt']]], ['mode', 'Chế độ', Object.entries(MODES).map(([k, v]) => [k, v[2]])], ['buy', 'Mua lại đất', [['1', 'Có'], ['0', 'Không']]]],
  make(n, rnd = Math.random, now = 0, o = {}) { const M = MODES[o.mode] || MODES.chuan, Z = () => Array(N).fill(0); return { rnd, map: NAME[o.map] ? o.map : 'the', buy: o.buy !== '0', until: now + M[0] * 60000, pos: Array(n).fill(0), m: Array(n).fill(M[1]), isl: Array(n).fill(0), fly: Array(n).fill(0), held: Array(n).fill(''), out: Array(n).fill(0), o: Array(N).fill(-1), lv: Z(), fes: Z(), sh: Z(), off: Z(), cup: -1, cn: 0, card: -1, pick: -1, t: 0, rd: 1, dbl: 0, again: false, ph: 'r', d: [1, 1], f: [], tk: 0, win: null, why: '' }; },
  turn: (S) => (S.win ? [] : [S.t]), end: (S) => S.win,
  // m.a: r gieo | y/n đồng ý/không (y kèm n: số nhà) | t chọn ô k | p trả tiền rời đảo | T dùng thuyền | A thiên thần | P phiếu giảm giá
  move(S, i, m, now = 0) {
    if (S.win || i !== S.t || !m) return false; const ph = S.ph, k = S.pos[i], a = m.a, end = done(S, now), ok = () => { S.tk++; S.f = []; return true; }, R = () => { S.d = [1 + Math.floor(S.rnd() * 6), 1 + Math.floor(S.rnd() * 6)]; S.f.push(['d', i, Math.max(0, Math.min(9, m.p | 0))]); return S.d[0] === S.d[1]; };
    if (ph === 'r' || (ph === 'f' && a === 'r')) { if (a !== 'r') return false; ok(); S.fly[i] = 0; if (R()) { if (++S.dbl >= 3) { S.f.push(['3', i]); walk(S, i, 8, 'j', false); island(S, i); end(); return true; } S.again = true; } rollMove(S, i, now); return true; }
    if (ph === 'f') { if (a !== 't' || !targets(S, i).includes(m.k) || S.m[i] < FLY) return false; ok(); S.fly[i] = 0; S.m[i] -= FLY; walk(S, i, m.k, 'a'); land1(S, i, now); return true; }
    if (ph === 'i') {
      if (a === 'r') { ok(); if (R()) { S.isl[i] = 0; rollMove(S, i, now); } else { if (!--S.isl[i]) S.f.push(['y', i]); end(); } return true; }
      if (a === 'p') { if (S.m[i] < FREE) return false; ok(); S.m[i] -= FREE; S.f.push(['$', i, -1, FREE]); } else if (a === 'T') { if (!S.held[i].includes('T')) return false; ok(); S.held[i] = S.held[i].replace('T', ''); } else return false;
      S.isl[i] = 0; S.ph = 'r'; return true;
    }
    if (ph === 'q') { const r = rent(S, k); if (a !== 'n' && a !== 'A' && a !== 'P') return false; if (a !== 'n' && !S.held[i].includes(a)) return false; ok(); if (a === 'A') { S.held[i] = S.held[i].replace('A', ''); S.f.push(['A', i]); end(); } else if (a === 'P') { S.held[i] = S.held[i].replace('P', ''); S.f.push(['P', i]); charge(S, i, Math.round(r / 2), now); } else charge(S, i, r, now); return true; }
    if (ph === 's') { if (a !== 't' || S.o[m.k] !== i) return false; ok(); S.m[i] += half(S, m.k); S.f.push(['v', i, m.k, half(S, m.k)]); free(S, m.k); if (S.m[i] >= S.debt.n) { const D = S.debt; S.debt = null; S.ph = 'r'; pay(S, i, D.n, D.to, D.then); } return true; }
    if (ph === 'v' || ph === 'g' || ph === 'k') { if (a === 'n' && ph !== 'k') { ok(); end(); return true; } if (a !== 't' || !targets(S, i).includes(m.k)) return false; ok(); if (ph === 'k') { use(S, i, m.k, now); return true; } if (ph === 'v') { S.cup = m.k; S.cn = Math.min(4, S.cn + 1); S.f.push(['V', i, m.k, S.cn + 1]); } else { S.lv[m.k]++; S.m[i] -= buildCost(m.k, S.lv[m.k]); S.f.push(['u', i, m.k, S.lv[m.k]]); } end(); return true; }
    if (a !== 'y' && a !== 'n') return false; if (a === 'n') { ok(); end(); return true; }
    if (ph === 'b' || ph === 'u') { const from = ph === 'b' ? 0 : S.lv[k], top = KIND[k] === 'b' ? 0 : ph === 'u' && S.lv[k] === 3 ? 4 : S.rd < 2 ? 2 : 3, to = Math.max(from + (ph === 'u' ? 1 : 0), Math.min(top, Number.isInteger(m.n) ? m.n : from + (ph === 'u' ? 1 : 0))); let c = ph === 'b' ? PR[k] : 0; for (let j = from + 1; j <= to; j++) c += buildCost(k, j); if (c > S.m[i] || to > Math.max(top, from + 1)) return false; ok(); S.m[i] -= c; S.o[k] = i; S.lv[k] = to; S.f.push([ph, i, k, to, c]); end(); return true; }
    if (ph === 'o') { const c = 2 * spent(k, S.lv[k]), o = S.o[k]; if (S.m[i] < c) return false; ok(); S.m[i] -= c; S.m[o] += c; S.o[k] = i; S.sh[k] = S.fes[k] = 0; if (S.cup === k) S.cup = -1; S.f.push(['O', i, k, o, c]); end(); return true; }
    return false;
  },
  bot(S, i) {
    const k = S.pos[i], M = S.m[i], T = targets(S, i), rich1 = (L, f) => [...L].sort((a, b) => f(b) - f(a))[0];
    if (S.ph === 'r') return { a: 'r', p: Math.floor(S.rnd() * 10) }; if (S.ph === 'i') return S.held[i].includes('T') ? { a: 'T' } : M > 900 && S.rnd() < 0.5 ? { a: 'p' } : { a: 'r' }; if (S.ph === 'q') return { a: S.held[i].includes('A') && rent(S, k) > 60 ? 'A' : S.held[i].includes('P') ? 'P' : 'n' };
    if (S.ph === 's') return { a: 't', k: rich1(T, (q) => -spent(q, S.lv[q]) * (S.cup === q ? 3 : 1)) }; if (S.ph === 'v') return { a: 't', k: rich1(T, (q) => rent(S, q)) }; if (S.ph === 'g') { const q = rich1(T, (x) => PR[x]); return M - buildCost(q, S.lv[q] + 1) > 150 ? { a: 't', k: q } : { a: 'n' }; }
    if (S.ph === 'f') { const L = T.filter((q) => land(q) && S.o[q] < 0 && PR[q] * 1.5 < M - FLY); return L.length && M > FLY ? { a: 't', k: rich1(L, (q) => PR[q] + (GR[q] >= 0 && GROUPS[GR[q]].some((x) => S.o[x] === i) ? 300 : 0)) } : { a: 'r', p: 5 }; }
    if (S.ph === 'k') return { a: 't', k: S.card === 15 && S.pick < 0 ? rich1(T, (q) => -spent(q, S.lv[q])) : rich1(T, (q) => spent(q, S.lv[q])) };
    if (S.ph === 'o') return { a: 2 * spent(k, S.lv[k]) < M * 0.5 ? 'y' : 'n' };
    const from = S.ph === 'b' ? 0 : S.lv[k]; let n = from, c = S.ph === 'b' ? PR[k] : 0; if (S.ph === 'u') { n++; c += buildCost(k, n); } if (M - c < 120) return { a: 'n' }; const top = KIND[k] === 'b' ? 0 : from === 3 ? 4 : S.rd < 2 ? 2 : 3; while (n < top && M - c - buildCost(k, n + 1) > 350) c += buildCost(k, ++n); return { a: 'y', n };
  },
  // bàn 3D diễn lại nước vừa rồi: máy bạn ảo chờ chừng này rồi mới đi tiếp (mili giây)
  wait: (S) => 700 + S.f.reduce((a, e) => a + ({ d: 1300, m: 160 * ((e[3] - e[2] + N) % N), c: 4200, j: 900, a: 900, '<': 600 }[e[0]] || 420), 0),
  pub: (S, now = 0) => ({ g: S.map, t: S.t, ph: S.ph, d: S.d, p: S.pos, m: S.m, j: S.isl.join(''), y: S.fly.join(''), h: S.held, x: S.out, o: S.o.map((v) => (v < 0 ? '-' : v)).join(''), v: S.lv.join(''), z: S.o.map((_, k) => (S.fes[k] ? 1 : 0) + (S.sh[k] ? 2 : 0) + (S.off[k] ? 4 : 0)).join(''), c: [S.cup, S.cn], q: S.ph === 'k' ? [S.card, S.pick] : S.ph === 's' ? [S.debt.n] : undefined, r: S.rd, b: S.buy ? 1 : 0, s: Math.max(0, Math.ceil((S.until - now) / 1e4) * 10), f: S.f.slice(-9), e: S.win || undefined, w: S.why || undefined, k: S.tk }),
  // dựng lại trạng thái đủ dùng cho targets, rent ở máy khách từ phần ai cũng thấy
  from: (s) => ({ ph: s.ph, pos: s.p, m: s.m, o: [...s.o].map((v) => (v === '-' ? -1 : +v)), lv: [...s.v].map(Number), fes: [...s.z].map((v) => +v & 1), sh: [...s.z].map((v) => +v & 2), off: [...s.z].map((v) => +v & 4), cup: s.c[0], cn: s.c[1], card: s.q ? s.q[0] : -1, pick: s.q ? s.q[1] : -1, rd: s.r }),
  priv: () => null,
};
