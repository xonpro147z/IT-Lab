// Bài Màu: sáu lá mỗi bạn, đánh lá cùng màu, cùng số hoặc cùng ký hiệu; hết bài trước là thắng. Luật thuần, chủ bàn chạy.
// Lá bài 2 ký tự: màu r y g b (w = đa sắc) + 0-9 | R đổi hướng | S đóng băng | D cộng hai (dồn được) | B vỏ chuối | G hộp quà | T dọn tay
// đa sắc: wC đổi màu | wZ tia sét | wK bom hẹn giờ | wE trứng bất ngờ. 'xB' là vỏ chuối đang giấu trong chồng bốc.
export const COL = ['r', 'y', 'g', 'b'], HAND = 6;
const EGG = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'R', 'S', 'D', 'T'];
const newDeck = () => { const d = []; for (const c of COL) { d.push(c + '0'); for (const v of '123456789RSD') d.push(c + v, c + v); for (const v of 'BGT') d.push(c + v); } d.push(...'CCCCZZKKEE'.split('').map((v) => 'w' + v)); return d; };
const mix = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const fits = (card, top, col) => card[0] === 'w' || card[0] === col || (top[0] !== 'w' && card[1] === top[1]);
export const needsColor = (c) => c[0] === 'w', needsFoe = (c) => c[1] === 'G';
// tới lượt mà đang bị dồn +2 thì chỉ được đánh tiếp +2
export const canPlay = (c, top, col, pen) => (pen ? c[1] === 'D' : fits(c, top, col));
function take(S) { if (!S.deck.length) { const top = S.disc.pop(); S.deck = mix(S.disc, S.rnd); S.disc = [top]; } return S.deck.pop(); }
// bốc n lá; trúng vỏ chuối thì trượt ngã, bốc thêm ba. Trả về [số lá đã bốc, có trượt không]
function draw(S, i, n) { let got = 0, slip = false; for (let left = n, guard = 0; left > 0 && guard < 80; guard++) { const c = take(S); if (c === undefined) break; if (c === 'xB') { if (!slip) { slip = true; left += 3; } S.f.push(['B', i]); continue; } S.hands[i].push(c); got++; left--; } return [got, slip]; }
const at = (S, k = 1) => { const n = S.hands.length; return (((S.t + S.dir * k) % n) + n) % n; };
function next(S, k = 1) {
  S.t = at(S, k); S.drew = false; S.tk++;
  S.bombs = S.bombs.map((b) => b - 1); while (S.bombs.includes(0)) { S.bombs.splice(S.bombs.indexOf(0), 1); S.f.push(['K', S.t, draw(S, S.t, 4)[0]]); } // bom nổ trúng ai tới lượt thì người đó bốc bốn lá, vẫn được đi
  if (S.stuck >= S.hands.length || S.tk > 600) { const lo = Math.min(...S.hands.map((h) => h.length)); S.win = S.hands.map((h, j) => (S.stuck >= S.hands.length || h.length === lo ? j : -1)).filter((j) => j >= 0); } // cả vòng không ai bốc hay đánh được: hoà; ván quá dài: ít lá nhất thắng
}
export default {
  ic: 'cards', name: 'Bài Màu', d: 'Mỗi bạn sáu lá. Đánh lá cùng màu, cùng số hoặc cùng ký hiệu. Có vỏ chuối, hộp quà, tia sét, bom hẹn giờ. Ai hết bài trước thì thắng.', min: 2, max: 6, sec: 20,
  make(n, rnd = Math.random) {
    const S = { rnd, deck: mix(newDeck(), rnd), disc: [], hands: Array.from({ length: n }, () => []), t: Math.floor(rnd() * n), dir: 1, col: 'r', drew: false, pen: 0, bombs: [], stuck: 0, tk: 0, win: null, l: [-1, ''], f: [] };
    for (let i = 0; i < n; i++) draw(S, i, HAND);
    S.disc = S.deck.splice(S.deck.findIndex((c) => /\d/.test(c[1])), 1); S.col = S.disc[0][0]; return S;
  },
  turn: (S) => (S.win ? [] : [S.t]), end: (S) => S.win,
  move(S, i, m) {
    if (S.win || i !== S.t || !m) return false; const H = S.hands[i], top = S.disc[S.disc.length - 1];
    if (m.a === 'd') {
      if (S.drew) return false; S.f = [];
      if (S.pen) { const p = S.pen; S.pen = 0; S.l = [i, 'd', p]; S.f.push(['D', i, draw(S, i, p)[0]]); next(S); return true; }
      const [got, slip] = draw(S, i, 1); S.l = [i, 'd', got]; if (!slip) S.f.push(['d', i, got]); S.stuck = got ? 0 : S.stuck + 1;
      if (!slip && got && fits(H[H.length - 1], top, S.col)) { S.drew = true; S.tk++; } else next(S); return true;
    }
    if (m.a === 'n') { if (!S.drew) return false; S.f = []; S.l = [i, 'n']; next(S); return true; }
    const k = m.k | 0, c = H[k], n = S.hands.length; if (m.a !== 'p' || !c || !canPlay(c, top, S.col, S.pen) || (S.drew && k !== H.length - 1) || (c[0] === 'w' && !COL.includes(m.c))) return false;
    if (needsFoe(c) && (!Number.isInteger(m.to) || m.to === i || !S.hands[m.to])) return false;
    H.splice(k, 1); S.disc.push(c); S.col = c[0] === 'w' ? m.c : c[0]; S.l = [i, c]; S.f = [['p', i, c]]; S.stuck = 0; let v = c[1], skip = 1;
    if (v === 'E') { v = EGG[Math.floor(S.rnd() * EGG.length)]; const x = S.col + v; S.disc[S.disc.length - 1] = x; S.f.push(['E', i, x]); } // trứng nở thành lá màu; lá nở ra ở lại trong bộ bài
    if (v === 'R') { S.dir *= -1; S.f.push(['R', i]); if (n === 2) skip = 2; }
    if (v === 'S') { S.f.push(['S', at(S)]); skip = 2; }
    if (v === 'T') { const q = H.filter((x) => x[0] === S.col); if (q.length) { S.hands[i] = H.filter((x) => x[0] !== S.col); S.disc.splice(S.disc.length - 1, 0, ...q); } S.f.push(['T', i, q.length]); }
    if (v === 'B') { S.deck.splice(Math.max(0, S.deck.length - 1 - Math.floor(S.rnd() * Math.min(12, S.deck.length))), 0, 'xB'); S.f.push(['b', i]); }
    if (v === 'G') S.f.push(['G', i, m.to, draw(S, m.to, 2)[0]]);
    if (v === 'K') { S.bombs.push(3 + Math.floor(S.rnd() * 5)); S.f.push(['k', i]); }
    if (v === 'Z') { const j = at(S); let g = 0, x; do { const b = S.hands[j].length; if (!draw(S, j, 1)[0]) break; x = S.hands[j][S.hands[j].length - 1]; g += S.hands[j].length - b; } while (g < 6 && x[0] !== S.col && x[0] !== 'w'); S.f.push(['Z', j, g]); skip = 2; }
    if (v === 'D') { const j = at(S); S.pen += 2; if (S.hands[i].length && S.hands[j].some((x) => x[1] === 'D')) S.f.push(['+', j, S.pen]); else { const p = S.pen; S.pen = 0; S.f.push(['D', j, draw(S, j, p)[0]]); skip = 2; } } // bạn kế có +2 thì được dồn tiếp, không có thì chịu hết
    if (!S.hands[i].length) { S.win = [i]; S.tk++; return true; }
    if (S.hands[i].length === 1) S.f.push(['1', i]);
    next(S, skip); return true;
  },
  late: (S) => (S.drew ? { a: 'n' } : { a: 'd' }), // hết giờ: bốc một lá nếu chưa bốc, rồi chuyển lượt
  bot(S, i) {
    const H = S.hands[i], top = S.disc[S.disc.length - 1], ok = H.map((c, k) => [c, k]).filter(([c, k]) => canPlay(c, top, S.col, S.pen) && (!S.drew || k === H.length - 1)); if (!ok.length) return S.drew ? { a: 'n' } : { a: 'd' };
    const num = (q) => H.filter((x) => x[0] === q).length, nx = S.hands[at(S)].length, foes = S.hands.map((h, j) => [h.length, j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]), val = ([c]) => (c[0] === 'w' ? (nx < 3 ? 6 : -3) : c[1] === 'T' ? num(c[0]) * 2 : /\d/.test(c[1]) ? 2 + num(c[0]) * 0.3 : (nx < 4 ? 5 : 1.5) + num(c[0]) * 0.3) + S.rnd() * 0.5;
    const [c, k] = ok.sort((a, b) => val(b) - val(a))[0]; return { a: 'p', k, c: [...COL].sort((a, b) => num(b) - num(a))[0], to: foes[0][1] };
  },
  // phần ai cũng thấy. f: các hiệu ứng của nước vừa rồi, máy nào cũng diễn lại đúng như nhau
  pub: (S) => ({ t: S.t, r: S.dir, c: S.col, top: S.disc[S.disc.length - 1], n: S.hands.map((h) => h.length), w: S.drew ? 1 : 0, l: S.l, f: S.f, k: S.tk, p: S.pen || undefined, b: S.bombs.length || undefined, e: S.win || undefined }),
  priv: (S, i) => S.hands[i].join(''),
};
