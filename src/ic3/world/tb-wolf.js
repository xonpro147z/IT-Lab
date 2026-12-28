// Ma Sói: đêm sói chọn bạn, tiên tri soi, bảo vệ che chở; ngày cả làng bàn bằng câu có sẵn rồi bỏ phiếu. Không chat tự do.
// vai: w sói | s tiên tri | g bảo vệ | v dân làng
export const ROLE = { w: ['🐺', 'Ma Sói', 'Mỗi đêm cùng bầy sói chọn một bạn. Ban ngày giả làm dân làng.'], s: ['🔮', 'Tiên tri', 'Mỗi đêm soi một bạn xem có phải sói không.'], g: ['🛡️', 'Bảo vệ', 'Mỗi đêm che chở một bạn, không che cùng một bạn hai đêm liền.'], v: ['🧑‍🌾', 'Dân làng', 'Lắng nghe, suy luận và bỏ phiếu tìm sói.'] };
export const SAY = ['Mình là dân làng thật mà!', 'Mình nghi {x}', 'Mình tin {x}', '{x} im lặng quá, sao vậy?', 'Mình là tiên tri: {x} là sói!', 'Mình là tiên tri: {x} không phải sói', 'Bỏ phiếu {x} nhé', 'Khoan, đừng bỏ phiếu vội', 'Hợp lý đó', 'Haha!'];
export const wolvesOf = (n) => (n >= 9 ? 3 : n >= 6 ? 2 : 1), LEN = { n: 25, d: 45, v: 25 };
const alive = (S) => S.R.map((_, i) => i).filter((i) => S.al[i]), one = (L, rnd) => L[Math.floor(rnd() * L.length)];
const most = (votes) => { const c = {}; for (const v of votes) if (v >= 0) c[v] = (c[v] || 0) + 1; const L = Object.entries(c).sort((a, b) => b[1] - a[1]); return L.length && (L.length < 2 || L[0][1] > L[1][1]) ? +L[0][0] : -1; };
function go(S, ph, now) { S.ph = ph; S.act = {}; S.at = now; S.dl = now + LEN[ph] * 1000; if (ph === 'n') { S.day++; S.c = []; } }
function out(S, i, why) { S.x = i < 0 ? [-1, why] : [i, why, S.R[i]]; if (i >= 0) S.al[i] = 0; const A = alive(S), w = A.filter((k) => S.R[k] === 'w').length; const won = !w ? 'v' : w * 2 >= A.length ? 'w' : ''; if (won) { S.side = won; S.win = S.R.map((r, k) => ((r === 'w') === (won === 'w') ? k : -1)).filter((k) => k >= 0); S.ph = 'e'; } return !!won; }
function dawn(S, now) { // hết đêm
  const W = alive(S).filter((i) => S.R[i] === 'w'), v = W.map((i) => S.act[i]).filter((x) => x >= 0); let k = most(v); if (k < 0 && v.length) k = v[0];
  const g = S.R.findIndex((r, i) => r === 'g' && S.al[i]), save = g >= 0 ? S.act[g] : -1; S.last = save === undefined ? -1 : save;
  if (!out(S, k >= 0 && k !== save ? k : -1, k >= 0 && k === save ? 's' : 'n')) go(S, 'd', now);
}
export default {
  secret: true,
  ic: 'wolf', name: 'Ma Sói', d: 'Sói ẩn trong làng! Đêm sói hành động, ngày cả làng bàn luận bằng câu có sẵn và bỏ phiếu. 5–12 bạn, thiếu thì thêm bạn ảo.', min: 5, max: 12,
  make(n, rnd = Math.random, now = Date.now()) {
    const L = [...Array(wolvesOf(n)).fill('w'), 's', 'g']; while (L.length < n) L.push('v'); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    const S = { rnd, R: L, al: Array(n).fill(1), day: 0, c: [], x: null, seen: {}, last: -1, win: null, side: '', say: {} }; go(S, 'n', now); return S;
  },
  turn: () => [], end: (S) => S.win,
  move(S, i, m, now = Date.now()) {
    if (S.win || !S.al[i] || !m) return false; const to = m.i === undefined ? -1 : m.i | 0, ok = to >= 0 && S.al[to];
    if (S.ph === 'n' && m.a === 'n') { const r = S.R[i]; if (r === 'v') return false; if (!ok || S.act[i] !== undefined) return false; if (r === 'w' && S.R[to] === 'w') return false; if (r === 's' && to === i) return false; if (r === 'g' && to === S.last) return false; S.act[i] = to; if (r === 's') (S.seen[i] = S.seen[i] || []).push([to, S.R[to] === 'w' ? 1 : 0]); return true; }
    if ((S.ph === 'd' || S.ph === 'v') && m.a === 'c') { const k = m.k | 0; if (!SAY[k] || (SAY[k].includes('{x}') && !ok) || now - (S.say[i] || 0) < 1500) return false; S.say[i] = now; S.c.push([i, k, SAY[k].includes('{x}') ? to : -1]); S.c = S.c.slice(-7); return true; }
    if (S.ph === 'd' && m.a === 'k') { S.act[i] = 1; return true; }
    if (S.ph === 'v' && m.a === 'v' && (ok || to === -1) && to !== i) { S.act[i] = to; return true; }
    return false;
  },
  tick(S, now, isBot) {
    if (S.win) return; const A = alive(S), t = (now - S.at) / 1000;
    for (const i of A) if (isBot(i)) { // bạn ảo làm từng việc sau vài giây cho tự nhiên
      const others = A.filter((k) => k !== i), known = (S.seen[i] || []).filter(([k]) => S.al[k]), bad = known.find((q) => q[1]);
      if (S.ph === 'n' && S.act[i] === undefined && t > 2 + (i % 4)) { const r = S.R[i]; if (r === 'w') { const pals = A.filter((k) => S.R[k] === 'w').map((k) => S.act[k]).find((v) => v >= 0); this.move(S, i, { a: 'n', i: pals >= 0 ? pals : one(others.filter((k) => S.R[k] !== 'w'), S.rnd) }, now); } else if (r === 's') { const L = others.filter((k) => !known.some((q) => q[0] === k)); if (L.length) this.move(S, i, { a: 'n', i: one(L, S.rnd) }, now); else S.act[i] = -1; } else if (r === 'g') this.move(S, i, { a: 'n', i: one(A.filter((k) => k !== S.last), S.rnd) }, now); }
      if (S.ph === 'd') { if (!S.say['b' + i + S.day] && t > 4 + ((i * 7) % 13)) { S.say['b' + i + S.day] = 1; this.move(S, i, bad ? { a: 'c', k: 4, i: bad[0] } : { a: 'c', k: one([0, 1, 1, 2, 3, 7, 8], S.rnd), i: one(others, S.rnd) }, now); } if (t > 20) S.act[i] = 1; }
      if (S.ph === 'v' && S.act[i] === undefined && t > 2 + ((i * 3) % 8)) { const sus = S.c.filter(([a, k, x]) => (k === 1 || k === 4 || k === 6) && x >= 0 && x !== i && S.al[x] && a !== i && !(S.R[i] === 'w' && S.R[x] === 'w')).map((q) => q[2]); this.move(S, i, { a: 'v', i: bad ? bad[0] : sus.length && S.rnd() < 0.75 ? one(sus, S.rnd) : one(others.filter((k) => !(S.R[i] === 'w' && S.R[k] === 'w')), S.rnd) }, now); }
    }
    const over = now >= S.dl;
    if (S.ph === 'n') { if (over || (t > 6 && A.every((i) => S.R[i] === 'v' || S.act[i] !== undefined))) dawn(S, now); }
    else if (S.ph === 'd') { if (over || A.every((i) => S.act[i])) go(S, 'v', now); }
    else if (S.ph === 'v' && (over || A.every((i) => S.act[i] !== undefined))) { const k = most(A.map((i) => (S.act[i] === undefined ? -1 : S.act[i]))); if (!out(S, k, 'v')) go(S, 'n', now); }
  },
  bot: () => null,
  pub: (S, now = Date.now()) => ({ ph: S.ph, y: S.day, s: Math.max(0, Math.ceil((S.dl - now) / 1000)), a: S.al.join(''), x: S.x || undefined, c: S.c, v: S.ph === 'v' ? S.R.map((_, i) => (S.act[i] === undefined ? '' : S.act[i])) : undefined, k: S.ph === 'd' ? S.R.map((_, i) => (S.act[i] ? 1 : 0)).join('') : undefined, q: S.side || undefined, R: S.win ? S.R.join('') : undefined, e: S.win || undefined }),
  priv: (S, i) => ({ r: S.R[i], w: S.R[i] === 'w' ? S.R.map((r, k) => (r === 'w' ? k : -1)).filter((k) => k >= 0) : undefined, s: S.seen[i], t: S.ph === 'n' ? S.act[i] : undefined, g: S.R[i] === 'g' ? S.last : undefined }),
};
