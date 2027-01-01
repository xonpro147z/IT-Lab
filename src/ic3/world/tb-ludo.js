// Cờ cá ngựa: gieo 1 hoặc 6 để ra quân, đi hết vòng 56 ô rồi lên chuồng; đá ngựa bạn khác khi dừng đúng ô. Hai ngựa về chuồng trước thì thắng.
// Vị trí mỗi ngựa: -1 trong chuồng, 0-55 trên vòng (tính từ ô xuất phát của mình), 56-61 bậc lên chuồng (61 là tới đích).
export const LOOP = 56, GOAL = 61, NEED = 2;
export const side = (n, i) => (n === 2 ? i * 2 : i), cell = (n, i, p) => (side(n, i) * 14 + p) % LOOP; // ô thật trên vòng
// toạ độ trên lưới 15 × 15 (bàn hình chữ thập): góc nhìn từ phía dưới, đi theo chiều kim đồng hồ
const Q14 = [[6, 14], [6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [6, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8], [0, 7]], turn = ([x, y], k) => { for (; k > 0; k--) [x, y] = [14 - y, x]; return [x, y]; };
export const loopXY = (c) => turn(Q14[c % 14], Math.floor(c / 14)), homeXY = (sd, s) => turn([7, 13 - s], sd), stallXY = (sd, k) => turn([1.6 + (k % 2) * 1.9, 10.55 + (k > 1 ? 1.9 : 0)], sd);
export const spotXY = (n, i, k, p) => (p < 0 ? stallXY(side(n, i), k) : p < LOOP ? loopXY(cell(n, i, p)) : homeXY(side(n, i), p - LOOP));
export function options(S, i, d) { // các ngựa đi được với mặt xúc xắc d: [ngựa, tới]
  const n = S.p.length, H = S.p[i], out = []; H.forEach((p, k) => { if (p >= GOAL) return; const to = p < 0 ? (d === 1 || d === 6 ? 0 : -1) : Math.min(GOAL, p + d); if (to < 0 || (to < GOAL && H.includes(to))) return; if (p < 0 && H.indexOf(p) < k) return; out.push([k, to]); }); void n; return out;
}
const done = (H) => H.filter((p) => p >= GOAL).length, far = (H) => H.reduce((a, p) => a + p + 1, 0);
const next = (S, again) => { S.ph = 'r'; S.tk++; if (!again) S.t = (S.t + 1) % S.p.length; if (S.tk > 420 && !S.win) { const W = S.p.map(far), hi = Math.max(...W); S.win = W.map((v, i) => (v === hi ? i : -1)).filter((i) => i >= 0); } };
function go(S, i, k, to) {
  const n = S.p.length, from = S.p[i][k]; S.p[i][k] = to; let hit = -1; if (to < LOOP) { const c = cell(n, i, to); S.p.forEach((H, j) => j !== i && H.forEach((p, q) => { if (p >= 0 && p < LOOP && cell(n, j, p) === c) { H[q] = -1; hit = j; } })); }
  S.l = [i, hit >= 0 ? 'x' : from < 0 ? 'o' : to >= GOAL ? 'h' : 'g', k, from, to, hit]; if (done(S.p[i]) >= NEED) { S.win = [i]; S.tk++; return; } next(S, S.d === 6);
}
export default {
  ic: 'dice', name: 'Cờ cá ngựa', d: 'Gieo 1 hoặc 6 để ra quân, được 6 thì gieo tiếp. Dừng đúng ô có ngựa bạn thì đá về chuồng. Hai ngựa về đích trước là thắng.', min: 2, max: 4, sec: 20,
  make: (n, rnd = Math.random) => ({ rnd, p: Array.from({ length: n }, () => [-1, -1, -1, -1]), t: Math.floor(rnd() * n), ph: 'r', d: 1, l: [-1, ''], tk: 0, win: null }),
  turn: (S) => (S.win ? [] : [S.t]), end: (S) => S.win,
  move(S, i, m) {
    if (S.win || i !== S.t || !m) return false;
    if (S.ph === 'r') { if (m.a !== 'r') return false; S.d = 1 + Math.floor(S.rnd() * 6); const o = options(S, i, S.d); if (!o.length) { S.l = [i, 'n']; next(S, S.d === 6); } else if (o.length === 1) go(S, i, ...o[0]); else { S.ph = 'm'; S.l = [i, 'r']; S.tk++; } return true; }
    const o = m.a === 'h' && options(S, i, S.d).find(([k]) => k === (m.k | 0)); if (!o) return false; go(S, i, ...o); return true;
  },
  bot(S, i) { if (S.ph === 'r') return { a: 'r' }; const n = S.p.length, v = ([k, to]) => { const c = to < LOOP ? cell(n, i, to) : -1, hit = c >= 0 && S.p.some((H, j) => j !== i && H.some((p) => p >= 0 && p < LOOP && cell(n, j, p) === c)); return (hit ? 90 : 0) + (to >= GOAL ? 80 : 0) + (S.p[i][k] < 0 ? 40 : 0) + to * 0.5; }; const o = options(S, i, S.d).sort((a, b) => v(b) - v(a))[0]; return o ? { a: 'h', k: o[0] } : null; },
  pub: (S) => ({ t: S.t, ph: S.ph, d: S.d, p: S.p, l: S.l, k: S.tk, e: S.win || undefined }),
  priv: () => null,
};
