// Bài Màu: đánh lá cùng màu hoặc cùng số, hết bài trước là thắng (luật quen thuộc của dòng bài màu). Luật thuần, chủ bàn chạy.
// Lá bài 2 ký tự: màu r y g b (w = đổi màu) + 0-9 | S mất lượt | R đảo chiều | D cộng 2 (wD: cộng 4) | C đổi màu
export const COL = ['r', 'y', 'g', 'b'];
const newDeck = () => { const d = []; for (const c of COL) { d.push(c + '0'); for (const v of '123456789SRD') d.push(c + v, c + v); } for (let i = 0; i < 4; i++) d.push('wC', 'wD'); return d; };
const mix = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const fits = (card, top, col) => card[0] === 'w' || card[0] === col || (top[0] !== 'w' && card[1] === top[1]);
const draw = (S, i, n) => { for (; n > 0; n--) { if (!S.deck.length) { const top = S.disc.pop(); S.deck = mix(S.disc, S.rnd); S.disc = [top]; } if (!S.deck.length) return; S.hands[i].push(S.deck.pop()); } };
const next = (S, k = 1) => { const n = S.hands.length; S.t = (((S.t + S.dir * k) % n) + n) % n; S.drew = false; S.tk++; };

export default {
  ic: 'cards', name: 'Bài Màu', d: 'Đánh lá cùng màu hoặc cùng số với lá giữa bàn. Có lá mất lượt, đảo chiều, +2, +4. Ai hết bài trước thì thắng.', min: 2, max: 6, sec: 25,
  make(n, rnd = Math.random) {
    const S = { rnd, deck: mix(newDeck(), rnd), disc: [], hands: Array.from({ length: n }, () => []), t: 0, dir: 1, col: 'r', drew: false, tk: 0, win: null, l: [-1, ''] };
    for (let i = 0; i < n; i++) draw(S, i, 7);
    let k = S.deck.findIndex((c) => /\d/.test(c[1])); S.disc = S.deck.splice(k, 1); S.col = S.disc[0][0]; S.t = Math.floor(rnd() * n); return S;
  },
  turn: (S) => (S.win ? [] : [S.t]), end: (S) => S.win,
  move(S, i, m) {
    if (S.win || i !== S.t || !m) return false; const H = S.hands[i], top = S.disc[S.disc.length - 1];
    if (m.a === 'd') { if (S.drew) return false; draw(S, i, 1); S.l = [i, 'd']; if (H.length && fits(H[H.length - 1], top, S.col)) { S.drew = true; S.tk++; } else next(S); return true; }
    if (m.a === 'n') { if (!S.drew) return false; next(S); return true; }
    const k = m.k | 0, c = H[k]; if (m.a !== 'p' || !c || !fits(c, top, S.col) || (S.drew && k !== H.length - 1) || (c[0] === 'w' && !COL.includes(m.c))) return false;
    H.splice(k, 1); S.disc.push(c); S.col = c[0] === 'w' ? m.c : c[0]; S.l = [i, c];
    if (!H.length) { S.win = [i]; S.tk++; return true; }
    const two = S.hands.length === 2;
    if (c[1] === 'R') S.dir *= -1;
    if (c[1] === 'D') { const s = S.t; next(S); draw(S, S.t, c[0] === 'w' ? 4 : 2); S.t = s; next(S, 2); } else next(S, c[1] === 'S' || (c[1] === 'R' && two) ? 2 : 1);
    if (S.tk > 600) { const lo = Math.min(...S.hands.map((h) => h.length)); S.win = S.hands.map((h, j) => (h.length === lo ? j : -1)).filter((j) => j >= 0); } // ván quá dài: ít lá nhất thắng
    return true;
  },
  bot(S, i) {
    const H = S.hands[i], top = S.disc[S.disc.length - 1], ok = H.map((c, k) => [c, k]).filter(([c, k]) => fits(c, top, S.col) && (!S.drew || k === H.length - 1));
    if (!ok.length) return S.drew ? { a: 'n' } : { a: 'd' };
    const [c, k] = ok.sort((a, b) => (a[0][0] === 'w') - (b[0][0] === 'w') || /\d/.test(a[0][1]) - /\d/.test(b[0][1]))[0];
    const many = COL.map((q) => [H.filter((x) => x[0] === q).length, q]).sort((a, b) => b[0] - a[0])[0][1]; return { a: 'p', k, c: many };
  },
  pub: (S) => ({ t: S.t, r: S.dir, c: S.col, top: S.disc[S.disc.length - 1], n: S.hands.map((h) => h.length), w: S.drew ? 1 : 0, l: S.l, e: S.win || undefined }),
  priv: (S, i) => S.hands[i].join(''),
};
