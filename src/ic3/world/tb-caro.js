// Cờ caro: bàn 15 × 15, năm quân liền một hàng là thắng. Bàn là chuỗi 225 ký tự: '.' trống, 'x' người đi trước, 'o' người đi sau.
export const N = 15, D4 = [[1, 0], [0, 1], [1, 1], [1, -1]];
const at = (b, x, y) => (x < 0 || y < 0 || x >= N || y >= N ? '#' : b[y * N + x]);
export function line(b, q) { const c = b[q], x = q % N, y = (q / N) | 0; if (c === '.') return null; for (const [dx, dy] of D4) { const L = [q]; for (const s of [1, -1]) for (let k = 1; at(b, x + dx * k * s, y + dy * k * s) === c; k++) L.push(q + (dx + dy * N) * k * s); if (L.length >= 5) return L.sort((a, z) => a - z); } return null; }
function worth(b, q, c) { let s = 0; const x = q % N, y = (q / N) | 0; for (const [dx, dy] of D4) { let n = 1, open = 0; for (const g of [1, -1]) { let k = 1; while (at(b, x + dx * k * g, y + dy * k * g) === c) { n++; k++; } if (at(b, x + dx * k * g, y + dy * k * g) === '.') open++; } s += n >= 5 ? 1e6 : !open ? 0 : n === 4 ? (open === 2 ? 5e4 : 6e3) : n === 3 ? (open === 2 ? 5e3 : 350) : n === 2 ? (open === 2 ? 220 : 40) : open * 6; } return s; }
export default {
  ic: 'cross', name: 'Cờ caro', d: 'Hai bạn lần lượt đặt quân. Ai xếp được năm quân liền nhau theo hàng ngang, dọc hoặc chéo trước thì thắng.', min: 2, max: 2, sec: 40,
  make: (n, rnd = Math.random) => ({ rnd, b: '.'.repeat(N * N), f: rnd() < 0.5 ? 0 : 1, t: 0, n: 0, l: -1, w: null, win: null, tk: 0, r: '' }),
  turn: (S) => (S.win ? [] : [S.n % 2 ? 1 - S.f : S.f]), end: (S) => S.win,
  move(S, i, m) {
    if (S.win || !m) return false; if (m.a === 'x') { S.win = [1 - i]; S.r = 'x'; S.tk++; return true; } const q = m.q; if (!Number.isInteger(q) || i !== this.turn(S)[0] || S.b[q] !== '.') return false;
    S.b = S.b.slice(0, q) + (S.n % 2 ? 'o' : 'x') + S.b.slice(q + 1); S.n++; S.tk++; S.l = q; S.w = line(S.b, q); if (S.w) S.win = [i]; else if (S.n >= N * N) S.win = [0, 1]; return true;
  },
  bot(S) { const c = S.n % 2 ? 'o' : 'x', d = c === 'x' ? 'o' : 'x'; if (!S.n) return { q: 112 }; let best = -1, bv = -1; for (let q = 0; q < N * N; q++) { if (S.b[q] !== '.') continue; const x = q % N, y = (q / N) | 0; let near = false; for (let a = -2; a <= 2 && !near; a++) for (let e = -2; e <= 2; e++) if ('xo'.includes(at(S.b, x + a, y + e))) { near = true; break; } if (!near) continue; const v = worth(S.b, q, c) * 1.1 + worth(S.b, q, d) * 0.9 + S.rnd() * 30; if (v > bv) { bv = v; best = q; } } return { q: best }; },
  pub: (S) => ({ b: S.b, f: S.f, t: S.win ? -1 : S.n % 2 ? 1 - S.f : S.f, l: S.l, w: S.w || undefined, n: S.tk, r: S.r || undefined, e: S.win || undefined }),
  priv: () => null,
};
