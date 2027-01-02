// Ô ăn quan: ô 0 và 6 là ô quan, 1-5 là ô dân của người thứ nhất, 7-11 của người thứ hai. Dân tính 1, quan tính 10.
export const QV = 10, mine = (i, k) => (i ? k > 6 : k > 0 && k < 6), R12 = (k) => (k + 12) % 12;
// Rải quân: trả về các bước [kiểu, ô, số] để máy nào cũng vẽ lại đúng như luật. kiểu: l nhấc | d đặt | c ăn
export function sow(c0, q0, k, d) {
  const c = [...c0], q = [...q0], st = []; let hand = c[k], got = 0, guard = 0; c[k] = 0; st.push(['l', k, hand]);
  for (;;) {
    while (hand) { k = R12(k + d); c[k]++; hand--; st.push(['d', k]); } const a = R12(k + d), big = a % 6 === 0; if (++guard > 60) break;
    if (!big && c[a]) { hand = c[a]; c[a] = 0; k = a; st.push(['l', k, hand]); continue; }
    if (big && (c[a] || q[a / 6])) break; // gặp ô quan còn quân thì dừng
    let e = a, ate = false; for (;;) { const t = R12(e + d), n = c[t] + (t % 6 === 0 ? q[t / 6] * QV : 0); if (!n) break; got += n; c[t] = 0; if (t % 6 === 0) q[t / 6] = 0; st.push(['c', t, n]); ate = true; const z = R12(t + d); if (c[z] || (z % 6 === 0 && q[z / 6])) break; e = z; } void ate; break;
  }
  return { c, q, got, st };
}
const sum = (S, i) => S.c.reduce((a, v, k) => a + (mine(i, k) ? v : 0), 0);
function next(S) {
  S.tk++; if (!S.q[0] && !S.q[1] && !S.c[0] && !S.c[6]) { for (const i of [0, 1]) S.m[i] += sum(S, i); S.c = S.c.map(() => 0); return fin(S); } if (S.tk > 160) { for (const i of [0, 1]) S.m[i] += sum(S, i); return fin(S); }
  S.t = 1 - S.t; if (!sum(S, S.t)) { for (let k = 1; k < 6; k++) S.c[k + S.t * 6] = 1; S.m[S.t] -= 5; S.b = S.tk; } // hết dân thì gieo lại mỗi ô một quân từ số đã ăn (thiếu thì vay)
}
function fin(S) { const [a, b] = S.m; S.win = a === b ? [0, 1] : [a > b ? 0 : 1]; }
export default {
  ic: 'seed', name: 'Ô ăn quan', d: 'Bốc một ô dân rồi rải lần lượt từng quân. Hết quân mà gặp ô trống thì ăn cả ô kế tiếp. Ai được nhiều quân hơn thì thắng.', min: 2, max: 2, sec: 40,
  opts: [['lv', 'Bạn ảo', [['de', 'Dễ'], ['vua', 'Vừa'], ['kho', 'Khó']]]],
  make: (n, rnd = Math.random, now = 0, o = {}) => ({ rnd, lv: o.lv, wt: 0, c: Array.from({ length: 12 }, (_, k) => (k % 6 ? 5 : 0)), q: [1, 1], m: [0, 0], t: rnd() < 0.5 ? 0 : 1, l: null, tk: 0, b: -1, win: null, r: '' }),
  turn: (S) => (S.win ? [] : [S.t]), end: (S) => S.win,
  move(S, i, m) { if (S.win || !m) return false; if (m.a === 'x') { S.win = [1 - i]; S.r = 'x'; S.tk++; return true; } const k = m.k, d = m.d; if (i !== S.t || !Number.isInteger(k) || !mine(i, k) || !S.c[k] || (d !== 1 && d !== -1)) return false; S.l = [i, k, d, S.c.join('.'), S.q.join('')]; const r = sow(S.c, S.q, k, d); S.wt = 500 + r.st.reduce((a, [v]) => a + { l: 340, d: 215, c: 720 }[v], 0); S.c = r.c; S.q = r.q; S.m[i] += r.got; S.l.push(r.got); next(S); return true; },
  bot(S, i) { let best = null, bv = -1e9; for (let k = 0; k < 12; k++) if (mine(i, k) && S.c[k]) for (const d of [1, -1]) { const r = sow(S.c, S.q, k, d); let foe = 0; for (let j = 0; j < 12; j++) if (mine(1 - i, j) && r.c[j]) for (const e of [1, -1]) foe = Math.max(foe, sow(r.c, r.q, j, e).got); const v = S.lv === 'de' ? S.rnd() * 9 + r.got * 0.4 : r.got - foe * (S.lv === 'kho' ? 0.95 : 0.7) + S.rnd() * (S.lv === 'kho' ? 0.2 : 1.5); if (v > bv) { bv = v; best = { k, d }; } } return best; },
  wait: (S) => S.wt,
  pub: (S) => ({ c: S.c, q: S.q, m: S.m, t: S.win ? -1 : S.t, l: S.l || undefined, k: S.tk, b: S.b === S.tk ? 1 : undefined, r: S.r || undefined, e: S.win || undefined }),
  priv: () => null,
};
