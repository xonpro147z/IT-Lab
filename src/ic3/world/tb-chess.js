// Cờ vua đủ luật: nhập thành, bắt tốt qua đường, phong hậu, chiếu hết, hoà. Bàn cờ là chuỗi 64 ký tự, ô 0 = a8, chữ hoa = quân trắng.
export const START = 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';
const isW = (p) => p !== '.' && p === p.toUpperCase(), side = (p) => (p === '.' ? '' : isW(p) ? 'w' : 'b'), put = (b, i, p) => b.slice(0, i) + p + b.slice(i + 1);
const DIR = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]], n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] }; DIR.q = DIR.k = [...DIR.b, ...DIR.r];
export function hit(b, sq, by) { // ô sq có bị quân bên by đánh tới không
  const x = sq % 8, y = sq >> 3, P = (c) => (by === 'w' ? c.toUpperCase() : c), at = (X, Y) => (X < 0 || Y < 0 || X > 7 || Y > 7 ? '' : b[Y * 8 + X]);
  const f = by === 'w' ? 1 : -1; if (at(x - 1, y + f) === P('p') || at(x + 1, y + f) === P('p')) return true;
  for (const [dx, dy] of DIR.n) if (at(x + dx, y + dy) === P('n')) return true;
  for (const [dx, dy] of DIR.k) { if (at(x + dx, y + dy) === P('k')) return true; const s = dx && dy ? 'b' : 'r'; for (let k = 1; k < 8; k++) { const p = at(x + dx * k, y + dy * k); if (!p) break; if (p === '.') continue; if (p === P(s) || p === P('q')) return true; break; } }
  return false;
}
export const check = (G, s = G.t) => hit(G.b, G.b.indexOf(s === 'w' ? 'K' : 'k'), s === 'w' ? 'b' : 'w');
export function play(G, f, t, up = 'q') { // thế cờ mới sau nước f → t (không kiểm luật)
  let b = G.b, p = b[f], ep = -1, cs = G.cs; const w = isW(p), k = p.toLowerCase(), cap = b[t] !== '.';
  b = put(put(b, f, '.'), t, k === 'p' && (t < 8 || t > 55) ? (w ? up.toUpperCase() : up) : p);
  if (k === 'p') { if (t === G.ep) b = put(b, t + (w ? 8 : -8), '.'); if (Math.abs(t - f) === 16) ep = (f + t) / 2; }
  if (k === 'k') { cs = cs.replace(w ? /[KQ]/g : /[kq]/g, ''); if (Math.abs(t - f) === 2) { const r = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; b = put(put(b, r[1], b[r[0]]), r[0], '.'); } }
  for (const [sq, c] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (f === sq || t === sq) cs = cs.replace(c, '');
  return { b, t: G.t === 'w' ? 'b' : 'w', cs, ep, half: k === 'p' || cap ? 0 : G.half + 1 };
}
export function moves(G) { // mọi nước hợp lệ [[f, t], …]
  const out = [], me = G.t, foe = me === 'w' ? 'b' : 'w', add = (f, t) => { const g = play(G, f, t); if (!check(g, me)) out.push([f, t]); };
  for (let f = 0; f < 64; f++) {
    const p = G.b[f]; if (side(p) !== me) continue; const x = f % 8, y = f >> 3, k = p.toLowerCase();
    if (k === 'p') {
      const d = me === 'w' ? -1 : 1, one = f + d * 8; if (G.b[one] === '.') { add(f, one); if (y === (me === 'w' ? 6 : 1) && G.b[one + d * 8] === '.') add(f, one + d * 8); }
      for (const dx of [-1, 1]) if (x + dx >= 0 && x + dx < 8) { const t = one + dx; if (side(G.b[t]) === foe || t === G.ep) add(f, t); } continue;
    }
    for (const [dx, dy] of DIR[k]) for (let n = 1; n < (k === 'n' || k === 'k' ? 2 : 8); n++) { const X = x + dx * n, Y = y + dy * n; if (X < 0 || Y < 0 || X > 7 || Y > 7) break; const t = Y * 8 + X, s = side(G.b[t]); if (s === me) break; add(f, t); if (s) break; }
    if (k === 'k' && !hit(G.b, f, foe)) { const [K, Q] = me === 'w' ? 'KQ' : 'kq';
      if (G.cs.includes(K) && G.b[f + 1] === '.' && G.b[f + 2] === '.' && !hit(G.b, f + 1, foe)) add(f, f + 2);
      if (G.cs.includes(Q) && G.b[f - 1] === '.' && G.b[f - 2] === '.' && G.b[f - 3] === '.' && !hit(G.b, f - 1, foe)) add(f, f - 2); }
  }
  return out;
}
const VAL = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 0 };
function score(G) { let s = 0; for (let i = 0; i < 64; i++) { const p = G.b[i]; if (p === '.') continue; const k = p.toLowerCase(), x = i % 8, y = i >> 3, c = 7 - Math.abs(x - 3.5) - Math.abs(y - 3.5), v = VAL[k] + (k === 'k' ? 0 : c * (k === 'n' || k === 'b' ? 6 : 3)) + (k === 'p' ? (isW(p) ? 6 - y : y - 1) * 6 : 0); s += isW(p) ? v : -v; } return G.t === 'w' ? s : -s; }
function search(G, d, a, z) { if (!d) return score(G); const M = moves(G); if (!M.length) return check(G) ? -99999 - d : 0; M.sort((p, q) => (G.b[q[1]] !== '.') - (G.b[p[1]] !== '.')); for (const [f, t] of M) { const v = -search(play(G, f, t), d - 1, -z, -a); if (v > a) a = v; if (a >= z) break; } return a; }
export function think(G, rnd = Math.random) { let best = null, bv = -1e9; for (const m of moves(G)) { const v = -search(play(G, m[0], m[1]), 1, -1e9, 1e9) + rnd() * 45; if (v > bv) { bv = v; best = m; } } return best; }

export default {
  ic: 'chess', name: 'Cờ vua', d: 'Hai bạn đấu trí, đủ luật nhập thành và phong hậu. Chọn quân sẽ hiện các ô đi được.', min: 2, max: 2, sec: 90,
  make(n, rnd = Math.random) { return { G: { b: START, t: 'w', cs: 'KQkq', ep: -1, half: 0 }, w: rnd() < 0.5 ? 0 : 1, l: null, res: '', win: null, seen: { [START + 'wKQkq-1']: 1 }, tk: 0 }; },
  turn: (S) => (S.win ? [] : [S.G.t === 'w' ? S.w : 1 - S.w]), end: (S) => S.win,
  move(S, i, m) {
    if (S.win || !m) return false; if (m.a === 'x') { S.win = [1 - i]; S.res = 'x'; S.tk++; return true; }
    if (i !== (S.G.t === 'w' ? S.w : 1 - S.w) || !moves(S.G).some(([f, t]) => f === m.f && t === m.t)) return false;
    S.G = play(S.G, m.f, m.t, ['q', 'r', 'b', 'n'].includes(m.p) ? m.p : 'q'); S.l = [m.f, m.t]; S.tk++; const k = S.G.b + S.G.t + S.G.cs + S.G.ep; S.seen[k] = (S.seen[k] || 0) + 1;
    const few = S.G.b.replace(/[.kK]/g, ''); if (!moves(S.G).length) { S.res = check(S.G) ? 'm' : 's'; S.win = S.res === 'm' ? [i] : [0, 1]; } else if (S.G.half >= 100 || S.seen[k] >= 3 || /^[nbNB]?$/.test(few)) { S.res = 'd'; S.win = [0, 1]; }
    return true;
  },
  bot(S) { const m = think(S.G, Math.random); return m && { f: m[0], t: m[1] }; },
  pub: (S) => ({ b: S.G.b, t: S.G.t, cs: S.G.cs, ep: S.G.ep, l: S.l || undefined, w: S.w, r: S.res || undefined, n: S.tk, e: S.win || undefined }),
  priv: () => null,
};
