// Bộ não của một bé thú: máy trạng thái thuần tính toán, không dính tới hình ảnh nên chạy thử được bằng Node.
// Bé đi theo VỆT CHÂN của chủ khi ở xa (đi được qua cửa, cầu, cầu thang mà không cần tìm đường), chỉ đi thẳng khi đã ở gần.
// follow theo chủ · idle đứng cạnh · explore dạo quanh · look, sit, sleep, wake khi chủ nghỉ · eat, play, happy khi được chăm · fetch, return nhặt bóng · hide tạm ẩn (bơi, trò chơi)
export const TRAIL_STEP = 0.7;
export function makeTrail() { return { L: [], n: 0 }; } // n: số thứ tự của điểm kế tiếp
export function stepTrail(T, x, z, y) { const a = T.L[T.L.length - 1]; if (a && Math.hypot(a[0] - x, a[1] - z) > 12) { T.L.length = 0; T.n += 100; } if (a && T.L.length && Math.hypot(a[0] - x, a[1] - z) < TRAIL_STEP) return; T.L.push([x, z, y, T.n++]); if (T.L.length > 90) T.L.shift(); }
export function makeBrain(o) { return { x: 0, z: 0, y: 0, face: 0, slot: 0, st: 'follow', t: 0, dur: 0, v: 0, act: null, actT: 0, wx: 0, wz: 0, rest: 0, stuck: 0, side: 0, sideT: 0, at: -1, warp: 0, rnd: Math.random, ...o }; }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// chỗ đứng cạnh chủ: chếch sau trái, chếch sau phải
export const slotAt = (E, slot) => { const s = slot % 2 ? 1 : -1, b = 1.35 + (slot >> 1) * 0.9; return [E.x - Math.sin(E.face) * b + Math.cos(E.face) * s * 1.05, E.z - Math.cos(E.face) * b - Math.sin(E.face) * s * 1.05]; };
const P = { x: 0, z: 0 };
function free(E, x, z, y) { P.x = x; P.z = z; E.collide(P, 0.3); if (Math.hypot(P.x - x, P.z - z) > 0.05) return false; const g = E.ground(x, z, y); return g !== null && Math.abs(g - y) < 0.8; }
// tìm chỗ đứng hợp lệ quanh chủ: thử 10 hướng, không có thì đứng ngay chỗ chủ
export function spotNear(b, E) { const [sx, sz] = slotAt(E, b.slot); if (free(E, sx, sz, E.y)) return [sx, sz]; for (let i = 0; i < 10; i++) { const a = E.face + Math.PI + (i % 2 ? 1 : -1) * (i + 1) * 0.31, r = 1.2 + (i % 3) * 0.3, x = E.x + Math.sin(a) * r, z = E.z + Math.cos(a) * r; if (free(E, x, z, E.y)) return [x, z]; } return [E.x, E.z]; }
export function warpTo(b, E) { const [x, z] = spotNear(b, E); b.x = x; b.z = z; b.y = E.y; b.at = E.trail ? E.trail.n : -1; b.stuck = b.sideT = b.noT = 0; b.best = 99; b.v = 0; b.warp++; if (['fetch', 'return'].includes(b.st)) b.st = 'follow'; }
export function setAct(b, act, dur) { b.act = act; b.actT = 0; b.dur = dur; }
// một bước đi tới (tx, tz) với tốc độ sp: va chạm thì trượt theo tường, chững lại thì né sang một bên
function walk(b, E, tx, tz, sp, dt) {
  let dx = tx - b.x, dz = tz - b.z; const d = Math.hypot(dx, dz); if (d < 0.05) return 0; let a = Math.atan2(dx, dz); if (b.sideT > 0) { b.sideT -= dt; a += b.side * 1.25; }
  for (const o of E.others || []) if (o !== b) { const ex = b.x - o.x, ez = b.z - o.z, q = Math.hypot(ex, ez); if (q < 0.75 && q > 0.01) { b.x += (ex / q) * dt * 1.2; b.z += (ez / q) * dt * 1.2; } } // hai bé không đứng chồng lên nhau
  const s = Math.min(d, sp * dt), x0 = b.x, z0 = b.z; P.x = x0 + Math.sin(a) * s; P.z = z0 + Math.cos(a) * s; E.collide(P, 0.3);
  const g = E.ground(P.x, P.z, b.y); if (g === null || (g - b.y > 0.7 && !b.fly) || b.y - g > 1.6) { b.stuck += dt * 1.5; if (b.sideT <= 0) { b.side = b.rnd() < 0.5 ? -1 : 1; b.sideT = 0.5; } return 0; } // mép nước, mép đảo, bậc quá cao: không bước
  b.x = P.x; b.z = P.z; b.gy = g; const m = Math.hypot(b.x - x0, b.z - z0); if (m < s * 0.35) { b.stuck += dt; if (b.stuck > 0.35 && b.sideT <= 0) { b.side = b.side ? -b.side : b.rnd() < 0.5 ? -1 : 1; b.sideT = 0.7; } } else b.stuck = Math.max(0, b.stuck - dt * 0.7);
  b.face += wrap(a - b.face) * Math.min(1, dt * 9); return m / dt;
}
// E: { x, z, y, face, v: tốc độ chủ, sit, dance, hide, ride, trail, collide(p, r), ground(x, z, y) → cao độ hoặc null, others, ball, busy(x, z) } → sự kiện
export function stepBrain(b, dt, E) {
  let ev = ''; b.t += dt; if (E.hide) { if (b.st !== 'hide') { b.st = 'hide'; b.act = null; ev = 'hide'; } b.v = 0; return ev; } if (b.st === 'hide') { b.st = 'follow'; warpTo(b, E); return 'show'; }
  const d = Math.hypot(E.x - b.x, E.z - b.z), max = b.slow ? 7.5 : E.ride ? 15 : 11.5; let sp = 0;
  if (b.act) { b.actT += dt; if (b.actT > b.dur) { const was = b.act; b.act = null; b.actT = 0; if (was === 'wake') b.rest = 0; } }
  if (d < 3.4 || d < (b.best ?? 99) - 0.4) { b.best = d < 3.4 ? 99 : d; b.noT = 0; } else b.noT = (b.noT || 0) + dt; // lâu không lại gần được hơn: đang bị chắn
  if (d > 26 || (b.stuck > 2.2 && d > 3.5) || (b.noT > (E.v > 0.5 ? 8 : 4) && !['fetch', 'return'].includes(b.st)) || Math.abs(b.y - E.y) > 6) { warpTo(b, E); return 'warp'; }
  if (b.st === 'fetch' && E.ball) { sp = walk(b, E, E.ball.x, E.ball.z, b.slow ? 3.2 : 6.5, dt); b.tm = (b.tm || 0) + dt; if (Math.hypot(E.ball.x - b.x, E.ball.z - b.z) < 0.6 && E.ball.y < b.y + 0.7) { b.st = 'return'; b.tm = 0; ev = 'grab'; } else if (b.tm > 9 || b.stuck > 1.5) { b.st = 'follow'; b.tm = 0; ev = 'lost'; } }
  else if (b.st === 'return') { b.tm = (b.tm || 0) + dt; sp = walk(b, E, E.x + Math.sin(E.face) * 1.1, E.z + Math.cos(E.face) * 1.1, b.slow ? 3 : 5.5, dt); if (d < 1.7) { b.st = 'follow'; b.tm = 0; ev = 'bring'; } else if (b.tm > 10) { warpTo(b, E); b.tm = 0; ev = 'bring'; } }
  else if (b.act && !['sit', 'sleep', 'look'].includes(b.act)) { b.face += wrap(Math.atan2(E.x - b.x, E.z - b.z) - b.face) * Math.min(1, dt * 6); } // đang được chăm: đứng yên, quay mặt về chủ
  else if (E.v > 0.4 || d > 3.4) { // chủ đang đi
    if (b.act) { if (b.act === 'sleep') { setAct(b, 'wake', 0.5); } else b.act = null; } b.rest = 0; b.st = 'follow'; let tx, tz; const T = E.trail;
    if (T && T.L.length && d > 2.6) { if (b.at < T.L[0][3]) { let bi = 0, bd = 1e9; T.L.forEach((q, i) => { const e = Math.hypot(q[0] - b.x, q[1] - b.z); if (e < bd) { bd = e; bi = i; } }); b.at = T.L[bi][3]; } let q = T.L[Math.min(T.L.length - 1, b.at - T.L[0][3])]; while (q && Math.hypot(q[0] - b.x, q[1] - b.z) < 0.7 && b.at < T.n - 1) { b.at++; q = T.L[b.at - T.L[0][3]]; } if (q) { tx = q[0]; tz = q[1]; } }
    if (tx === undefined) { [tx, tz] = slotAt(E, b.slot); b.at = T ? T.n - 1 : -1; if (d < 1.0) { tx = b.x + (b.x - E.x); tz = b.z + (b.z - E.z); } }
    sp = walk(b, E, tx, tz, Math.min(max, Math.max(1.6, E.v * 0.95 + Math.max(0, d - 2.2) * 1.8)), dt);
  } else { // chủ đứng yên: thứ tự nghỉ ngơi tự nhiên
    if (b.st === 'follow') { b.st = 'idle'; b.rest = 0; } b.rest += dt;
    if (E.sit && !b.act && b.st !== 'explore') setAct(b, 'sit', 1e9); else if (!E.sit && b.act === 'sit' && b.dur > 1e8 && b.rest < 14) b.act = null;
    if (E.dance && !b.act && b.rnd() < dt * 0.6) setAct(b, 'cheer', 1.6);
    if (b.act === 'sleep' || b.act === 'sit') { if (b.rest > 48 && b.act === 'sit') setAct(b, 'sleep', 1e9); }
    else if (!b.act) {
      if (b.st === 'explore') { sp = walk(b, E, b.wx, b.wz, b.slow ? 0.7 : 1.3, dt); if (Math.hypot(b.wx - b.x, b.wz - b.z) < 0.25 || b.stuck > 0.5 || (b.tm -= dt) < 0) { b.st = 'idle'; b.stuck = 0; setAct(b, b.rnd() < 0.5 ? 'look' : 'special', 2.2); } }
      else if (b.rest > 26) setAct(b, 'sit', 1e9);
      else if (d < 0.85) { const [sx, sz] = spotNear(b, E); b.wx = sx; b.wz = sz; b.tm = 3; b.st = 'explore'; }
      else if ((b.next = (b.next ?? 3 + b.rnd() * 3) - dt) < 0) { b.next = 5 + b.rnd() * 5; const r = b.rnd(); if (r < 0.45) { const a = b.rnd() * 6.28, q = 1.3 + b.rnd() * 1.6, x = E.x + Math.sin(a) * q, z = E.z + Math.cos(a) * q; if (free(E, x, z, E.y) && !(E.busy && E.busy(x, z))) { b.wx = x; b.wz = z; b.tm = 5; b.st = 'explore'; } } else setAct(b, r < 0.7 ? 'look' : 'special', 2.3); }
      else b.face += wrap(Math.atan2(E.x - b.x, E.z - b.z) - b.face) * Math.min(1, dt * 2);
    }
  }
  const gy = b.gy ?? E.y; b.y += (gy - b.y) * Math.min(1, dt * 9); b.v += (sp - b.v) * Math.min(1, dt * 9); if (b.st === 'explore') b.stuck = Math.min(b.stuck, 0.6); return ev;
}
