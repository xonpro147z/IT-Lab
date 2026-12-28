// Luật ba trò nhỏ, không dính tới hình ảnh nên kiểm thử được. Mọi hàm nhận số liệu từ mg-design.js.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- đua xe ----------
// đường khép kín: nội suy Catmull-Rom rồi chia đều theo chiều dài; mỗi điểm [x, z, hướng]
export function makeTrack(P, n = 360) {
  const raw = [], m = P.length; for (let i = 0; i < m; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => P[(i + k + m) % m]); for (let j = 0; j < 24; j++) { const t = j / 24, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); raw.push([f(0), f(1)]); } }
  const L = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const len = L[raw.length], pts = []; let k = 0; for (let i = 0; i < n; i++) { const s = (i / n) * len; while (L[k + 1] < s) k++; const t = (s - L[k]) / (L[k + 1] - L[k]), a = raw[k], b = raw[(k + 1) % raw.length]; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  pts.forEach((p, i) => { const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]; p[2] = Math.atan2(b[0] - a[0], b[1] - a[1]); }); return { pts, len, n };
}
export const spot = (T, f, off = 0) => { const p = T.pts[Math.round(f * T.n) % T.n]; return [p[0] + Math.cos(p[2]) * off, p[1] - Math.sin(p[2]) * off, p[2]]; };
// độ cao mặt đường: một cây cầu vượt, hai đầu dốc thoải
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const heightAt = (D, f) => { const [a, b, h, r] = D.bridge || [0, 0, 0, 1]; f = ((f % 1) + 1) % 1; return h * Math.min(ease((f - a) / r), ease((b - f) / r)); };
export const wallAt = (D) => D.width / 2 + D.verge; // mép trong của rào, tính từ tim đường
export function makeRace(D, rnd = Math.random) {
  const T = makeTrack(D.track), cars = D.cars.map(([name, , , skill], i) => { const back = 6 + Math.floor((Math.max(4, D.cars.length) - 1 - i) / 2) * 8, p = T.pts[T.n - back], off = i % 2 ? 2.4 : -2.4; return { i, name, skill, x: p[0] + Math.cos(p[2]) * off, z: p[1] - Math.sin(p[2]) * off, a: p[2], va: p[2], sm: 0, v: 0, k: T.n - back, prog: -back, lat: off, item: '', boost: 0, shield: 0, slow: 0, stuck: 0, wrong: 0, fin: 0, use: 0, lane: (rnd() - 0.5) * 4 }; });
  return { T, D, rnd, cars, t: 0, bubbles: [], boxes: D.itemSpots.flatMap((f) => [-3.4, 0, 3.4].map((o) => { const [x, z] = spot(T, f, o); return { x, z, f, off: 0 }; })), pads: D.boostPads.map((f, i) => [...spot(T, f, i % 2 ? 2.2 : -2.2), f]), ev: [], place: [] };
}
export const lapOf = (S, c) => clamp(Math.floor(c.prog / S.T.n) + 1, 1, S.D.laps);
export const ranking = (S) => [...S.cars].sort((a, b) => (a.fin || 1e9) - (b.fin || 1e9) || b.prog - a.prog);
function useItem(S, c) {
  const it = c.item; if (!it) return; c.item = ''; S.ev.push(['use', c.i, it]);
  if (it === 'slow') S.bubbles.push({ x: c.x - Math.sin(c.a) * 2.6, z: c.z - Math.cos(c.a) * 2.6, k: c.k, by: c.i, t: S.t }); else c[it] = S.D.items[it][2];
}
// bạn ảo: nhìn trước theo tốc độ, né xe chậm và bong bóng nằm trên làn của mình
function drive(S, c) {
  const { T, D } = S, lim = D.width / 2 - 1.2; let lane = c.lane;
  const dodge = (lat, d, room) => { if (d > 0.5 && d < 11 && Math.abs(lat - lane) < room) lane = lat + (lat > 0 ? -1 : 1) * room; };
  for (const q of S.cars) if (q !== c && q.v < c.v + 1) dodge(q.lat, (q.prog - c.prog) * T.len / T.n, 2.3);
  if (c.shield <= 0) for (const b of S.bubbles) { const p = T.pts[b.k]; dodge((b.x - p[0]) * Math.cos(p[2]) - (b.z - p[1]) * Math.sin(p[2]), ((b.k - c.k + T.n) % T.n) * T.len / T.n, 2.4); }
  lane = clamp(lane, -lim, lim); const p = T.pts[(c.k + 7 + Math.round(Math.max(0, c.v) * 0.55)) % T.n], d = wrap(Math.atan2(p[0] + Math.cos(p[2]) * lane - c.x, p[1] - Math.sin(p[2]) * lane - c.z) - c.a);
  return [Math.abs(d) > 0.75 ? 0.35 : 1, clamp(d * 2.6, -1, 1)];
}
function rescue(S, c) { const p = S.T.pts[c.k]; c.x = p[0]; c.z = p[1]; c.a = c.va = p[2]; c.v = c.sm = c.stuck = c.wrong = 0; S.ev.push(['back', c.i]); }
// input của người chơi: { th: ga −1..1, st: lái −1..1 (dương = rẽ trái), use, reset }
// input: một người (xe 0) hoặc mảng theo số xe; ô trống = bạn ảo lái. S.ghost: máy học sinh đoán trước, không tự nhặt đồ
export function stepRace(S, dt, input) {
  const { T, D } = S, W = wallAt(D) - 0.95, IN = Array.isArray(input) ? input : [input]; S.t += dt; S.ev.length = 0; const lead = Math.max(...S.cars.map((c) => (IN[c.i] || !c.i ? c.prog : -1e9)));
  for (const c of S.cars) {
    if (S.ghost && c.i !== S.me) continue; // máy học sinh chỉ đoán trước xe của mình
    let th, st; const inp = IN[c.i], bot = !inp || c.fin > 0;
    if (bot) { [th, st] = drive(S, c); if (c.item && (c.use -= dt) < 0) useItem(S, c); }
    else { th = inp.th; st = inp.st; if (inp.use && !S.ghost) useItem(S, c); if (inp.reset) rescue(S, c); } c.th = th; c.st = st;
    const off = Math.abs(c.lat) > D.width / 2 + 0.4;
    // bạn ảo chạy theo tay nghề, chờ em một chút khi vượt quá xa; không bao giờ nhanh hơn xe của em
    let top = D.maxSpeed * (bot && !c.fin ? Math.min(1, 0.8 + c.skill * 0.17 - clamp((c.prog - lead) / T.n, -0.3, 0.3) * 0.35) : 1) * (c.fin ? 0.6 : 1); if (c.boost > 0) top *= 1.4; else if (off) top *= D.offTrackFactor; if (c.slow > 0) top *= 0.5;
    // vừa phanh vừa bẻ lái ở tốc độ cao: xe trượt bánh thay vì đứng khựng
    c.sm += (st - c.sm) * Math.min(1, dt * 11); const drift = th < 0 && c.v > 7 && Math.abs(c.sm) > 0.4; c.drift = drift;
    const want = drift ? c.v * 0.8 : th >= 0 ? th * top : -4; c.v += clamp(want - c.v, -(drift ? 7 : th < 0 && c.v > 0 ? D.brake : c.v > top ? 14 : 6) * dt, D.accel * (c.boost > 0 ? 2.2 : 1) * dt);
    c.a += c.sm * D.turnRate * clamp(c.v / 6, -1, 1) * (1 - 0.32 * clamp(c.v / D.maxSpeed, 0, 1)) * (drift ? 1.25 : 1) * dt;
    // xe lao theo quán tính, lốp kéo hướng chạy về hướng mũi xe
    const grip = drift ? 3 : off ? 5 : 9; c.va += wrap(c.a - c.va) * (1 - Math.exp(-grip * dt)); c.v *= 1 - Math.abs(Math.sin(c.a - c.va)) * 0.5 * dt; c.x += Math.sin(c.va) * c.v * dt; c.z += Math.cos(c.va) * c.v * dt;
    for (const q of ['boost', 'shield', 'slow']) c[q] = Math.max(0, c[q] - dt);
    // vị trí trên đường: chỉ dò quanh chỗ cũ nên cắt ngang sân không được tính vòng
    let bk = 0, bd = 1e9; for (let q = -10; q <= 14; q++) { const p = T.pts[(c.k + q + T.n) % T.n], d = (p[0] - c.x) ** 2 + (p[1] - c.z) ** 2; if (d < bd) { bd = d; bk = q; } } c.prog += bk; c.k = (c.k + bk + T.n) % T.n;
    const p = T.pts[c.k], nx = Math.cos(p[2]), nz = -Math.sin(p[2]); c.lat = (c.x - p[0]) * nx + (c.z - p[1]) * nz;
    if (Math.abs(c.lat) > W) { // rào mềm: đẩy vào, bật nhẹ, mất chút tốc độ, mũi xe xoay dần theo đường nên không dính rào
      const s = Math.sign(c.lat), over = Math.abs(c.lat) - W; c.x -= nx * s * over; c.z -= nz * s * over; c.lat = s * W; let vx = Math.sin(c.va) * c.v, vz = Math.cos(c.va) * c.v; const hit = (vx * nx + vz * nz) * s;
      if (hit > 0) { const back = c.v < 0; vx -= nx * s * hit * 1.35; vz -= nz * s * hit * 1.35; const v = Math.hypot(vx, vz) * (1 - Math.min(0.35, hit * 0.03)); c.v = back ? -v : v; c.va = Math.atan2(back ? -vx : vx, back ? -vz : vz); if (hit > 2) S.ev.push(['wall', c.i, hit]); }
      const t = Math.cos(c.a - p[2]) >= 0 ? p[2] : p[2] + Math.PI; c.a += wrap(t - c.a) * Math.min(1, dt * 4);
    }
    c.stuck = Math.abs(th) > 0.2 && Math.abs(c.v) < 1 ? c.stuck + dt : 0; c.wrong = Math.cos(c.va - p[2]) * c.v < -1.5 ? c.wrong + dt : 0; if (c.stuck > 2 || bd > 900 || (bot && c.wrong > 1.5)) rescue(S, c);
    if (S.ghost) ; else if (!c.fin && c.prog >= T.n * D.laps) { c.fin = S.t; S.place.push(c.i); S.ev.push(['fin', c.i]); } else if (!c.fin && c.prog > 0 && Math.floor(c.prog / T.n) > (c.lap || 0)) { c.lap = Math.floor(c.prog / T.n); S.ev.push(['lap', c.i, c.lap + 1]); }
    if (!S.ghost) for (const b of S.boxes) if (S.t > b.off && Math.hypot(b.x - c.x, b.z - c.z) < 1.9) { b.off = S.t + 5; S.ev.push(['box', c.i, b.x, b.z]); if (!c.item && !c.fin) { c.item = ['boost', 'shield', 'slow'][Math.floor(S.rnd() * 3)]; c.use = 1 + S.rnd() * 4; S.ev.push(['get', c.i, c.item]); } }
    for (const q of S.pads) if (c.boost < 0.5 && Math.hypot(q[0] - c.x, q[1] - c.z) < 2.1) { c.boost = 1; S.ev.push(['pad', c.i]); }
    if (!S.ghost) S.bubbles = S.bubbles.filter((b) => { if (S.t - b.t > 14) return false; if ((b.by === c.i && S.t - b.t < 1.5) || Math.hypot(b.x - c.x, b.z - c.z) > 1.7) return true; if (c.shield <= 0) { c.slow = D.items.slow[2]; S.ev.push(['slow', c.i]); } return false; });
  }
  for (let i = 0; i < S.cars.length; i++) for (let j = i + 1; j < S.cars.length; j++) { const a = S.cars[i], b = S.cars[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d < 2) { const k = (2 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; const m = (a.v - b.v) * 0.25; a.v -= m * dt * 8; b.v += m * dt * 8; if (IN[i] || !i) S.ev.push(['bump', i]); if (IN[j]) S.ev.push(['bump', j]); } }
}

// ---------- đẩy trên sàn nổi ----------
export function makePush(D, rnd = Math.random, n = 4) { const S = { D, rnd, n, round: 0, score: Array(n).fill(0), ev: [], P: [] }; nextRound(S); return S; }
export function nextRound(S) { S.round++; S.t = 0; S.over = false; S.P = Array.from({ length: S.n }, (_, i) => { const a = (i / S.n) * Math.PI * 2; return { i, x: Math.sin(a) * 7, z: Math.cos(a) * 7, vx: 0, vz: 0, a: a + Math.PI, up: true, cd: 0.8, dash: 0, by: -1, byT: -9, fell: 0, aim: 0 }; }); }
// sàn nhỏ dần tới cỡ cuối, quá giờ thì chìm hẳn để hiệp nào cũng có hồi kết
export const floorR = (S) => { const D = S.D, k = S.t / D.roundSeconds; return k < 1 ? D.radius - (D.radius - D.shrinkTo) * k : Math.max(0, D.shrinkTo * (1 - (S.t - D.roundSeconds) / 8)); };
export function stepPush(S, dt, input) { // input: { x, z, dash } của phao 0, hoặc mảng theo số phao; ô trống = bạn ảo
  const D = S.D, R = floorR(S), IN = Array.isArray(input) ? input : [input]; S.t += dt; S.ev.length = 0; if (S.over) return;
  const live = S.P.filter((p) => p.up);
  for (const p of live) {
    if (S.ghost && p.i !== S.me) continue; // máy học sinh chỉ đoán trước phao của mình, các phao khác theo máy chủ
    let ix = 0, iz = 0, dash = false; const r = Math.hypot(p.x, p.z);
    if (IN[p.i]) { ({ x: ix, z: iz, dash } = IN[p.i]); }
    else {
      const [, , , ag, ca] = D.bots[(p.i + 2) % 3], foe = live.filter((q) => q !== p).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (r > R * (0.88 - ca * 0.3) || !foe) { ix = -p.x; iz = -p.z; }
      else { const lead = 0.25; ix = foe.x + foe.vx * lead - p.x; iz = foe.z + foe.vz * lead - p.z; const d = Math.hypot(ix, iz), out = (foe.x * ix + foe.z * iz) / (d || 1); p.aim += dt; if (d < 5 && p.aim > 1.6 - ag && (out > 0 || S.rnd() < ag * dt)) { dash = true; } if (d < 2.6 && ag < 0.6) { ix += -p.x * 0.4; iz += -p.z * 0.4; } }
    }
    p.ix = ix; p.iz = iz; const l = Math.hypot(ix, iz); if (l > 0.01) { ix /= l; iz /= l; p.a += wrap(Math.atan2(ix, iz) - p.a) * Math.min(1, dt * 12); }
    p.cd = Math.max(0, p.cd - dt); p.dash = Math.max(0, p.dash - dt);
    if (dash && p.cd <= 0) { p.vx = Math.sin(p.a) * D.dashSpeed; p.vz = Math.cos(p.a) * D.dashSpeed; p.cd = D.dashCooldown; p.dash = 0.3; p.aim = 0; S.ev.push(['dash', p.i]); }
    else if (l > 0.01 && p.vx * ix + p.vz * iz < D.maxSpeed) { p.vx += ix * D.moveAccel * dt; p.vz += iz * D.moveAccel * dt; }
    const f = Math.exp(-(p.dash > 0 ? 1.2 : D.friction * (l > 0.01 ? 0.7 : 1)) * dt); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.z += p.vz * dt;
  }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d >= 2) continue; const nx = dx / d, nz = dz / d, k = (2 - d) / 2; a.x -= nx * k; a.z -= nz * k; b.x += nx * k; b.z += nz * k;
    const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rel <= 0) continue; const J = rel * (1 + D.bounce) / 2; a.vx -= nx * J; a.vz -= nz * J; b.vx += nx * J; b.vz += nz * J; a.by = b.i; b.by = a.i; a.byT = b.byT = S.t; a.dash = b.dash = 0; if (rel > 3) S.ev.push(['hit', a.i, b.i, rel]);
  }
  for (const p of live) if (Math.hypot(p.x, p.z) > R + 0.35) { if (S.ghost) continue; p.up = false; p.fell = S.t; S.ev.push(['fall', p.i]); if (p.by >= 0 && S.t - p.byT < 3) S.score[p.by]++; }
  const left = S.P.filter((p) => p.up); if (left.length <= 1 && !S.ghost) { S.over = true; if (left[0]) S.score[left[0].i] += 3; S.ev.push(['round', left[0] ? left[0].i : -1]); }
}

// ---------- pha màu ----------
export const matchColor = (a, b) => Math.round(Math.max(0, 100 - Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2.2)); // lệch một nấc 17 ở một đèn: còn 92%
export const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
export const starsOf = (avg, S) => S.filter((s) => avg >= s).length;
// xếp hạng cuối: bằng điểm thì đồng hạng; ai cũng 0 điểm thì không có người thắng
export const placeOf = (score, i) => score.filter((v) => v > score[i]).length + 1;
// lời khuyên sau khi chấm: đèn nào còn thiếu, đèn nào dư, chênh bao nhiêu
export function advice(c, t, N = ['Đỏ', 'Lục', 'Lam']) { const less = [], more = []; t.forEach((v, i) => { if (c[i] < v) less.push(`${N[i]} thiếu ${v - c[i]}`); else if (c[i] > v) more.push(`${N[i]} dư ${c[i] - v}`); }); return { less, more, exact: !less.length && !more.length }; }

// ---------- bóng đá ----------
export const BALL_R = 0.38, BALL_STEP = 1 / 120; const R = BALL_R;
// người ở (kx, kz) đang chạy (vx, vz) chạm bóng: sút theo hướng chạm và tốc độ chạy. Trả về true nếu đúng là một cú sút
export function kickBall(B, kx, kz, vx, vz) {
  const vv = Math.hypot(vx, vz); if (vv > 14) { vx *= 14 / vv; vz *= 14 / vv; } if (B.in || B.cool > 0 || B.y > 1.4) return false; const dx = B.p.x - kx, dz = B.p.z - kz, d = Math.hypot(dx, dz); if (d > 0.95) return false;
  const sp = Math.min(14, vv), nx = dx / (d || 1), nz = dz / (d || 1), pow = 4 + sp * 1.15; B.v.x = nx * pow + vx * 0.4; B.v.z = nz * pow + vz * 0.4; B.vy = sp > 5 ? 3.5 : 1.5; B.cool = 0.25; return true;
}
// một bước bóng lăn trong sân F (w, d: nửa dài, nửa rộng; goal: nửa rộng khung thành). Trả về 1 / -1 khi bóng vừa qua vạch gôn, 'post' khi trúng cột
export function stepBall(B, F, dt) {
  const bar = (1.95 * F.goal) / 1.8, deep = 1.0 * (F.goal / 1.8), air = B.y > R + 0.03; let ev = null;
  const f = Math.exp(-dt * (air ? 0.25 : 0.75)); B.v.x *= f; B.v.z *= f; const sp = Math.hypot(B.v.x, B.v.z); if (!air && sp > 0) { const k = Math.max(0, sp - 0.9 * dt) / sp; B.v.x *= k; B.v.z *= k; }
  B.vy -= 20 * dt; B.y += B.vy * dt; if (B.y < R) { B.y = R; B.vy = B.vy < -1.6 ? -B.vy * 0.52 : 0; }
  const ox = B.p.x - F.x; B.p.x += B.v.x * dt; B.p.z += B.v.z * dt; let x = B.p.x - F.x, z = B.p.z - F.z; const s = Math.sign(x) || 1, G = F.w + 0.2;
  if (B.in) { // đã nằm trong lưới: lưới giữ bóng lại
    if (Math.abs(x) > G + deep - R) { B.p.x = F.x + s * (G + deep - R); if (Math.abs(B.v.x) > 1) { B.hit = Math.min(1, Math.abs(B.v.x) / 14); } B.v.x *= -0.12; } if (Math.abs(z) > F.goal - R) { B.p.z = F.z + Math.sign(z) * (F.goal - R); B.v.z *= -0.2; } if (B.y > bar - R) { B.y = bar - R; B.vy = Math.min(0, B.vy); } if (Math.abs(x) < G + R) { B.p.x = F.x + s * (G + R); B.v.x = Math.abs(B.v.x) * s * 0.2; } return null;
  }
  // cột dọc và xà ngang
  if (Math.abs(x) > F.w - 0.6) {
    for (const q of [-1, 1]) { const dx = x - s * G, dz = z - q * F.goal, d = Math.hypot(dx, dz), m = R + 0.09; if (d < m && B.y < bar + R) { const nx = dx / (d || 1), nz = dz / (d || 1), vn = B.v.x * nx + B.v.z * nz; B.p.x += nx * (m - d); B.p.z += nz * (m - d); if (vn < 0) { B.v.x -= 1.6 * vn * nx; B.v.z -= 1.6 * vn * nz; if (vn < -2) ev = 'post'; } x = B.p.x - F.x; z = B.p.z - F.z; } }
    if (Math.abs(z) < F.goal) { const dx = x - s * G, dy = B.y - bar, d = Math.hypot(dx, dy), m = R + 0.09; if (d < m) { const nx = dx / (d || 1), ny = dy / (d || 1), vn = B.v.x * nx + B.vy * ny; B.p.x += nx * (m - d); B.y += ny * (m - d); if (vn < 0) { B.v.x -= 1.55 * vn * nx; B.vy -= 1.55 * vn * ny; if (vn < -2) ev = 'post'; } x = B.p.x - F.x; } }
  }
  if (Math.abs(x) > F.w) {
    if (Math.abs(z) < F.goal - 0.1 && B.y < bar - 0.1) { if (Math.abs(x) > G + R * 0.6) { B.in = s; return s; } }
    else { B.p.x = F.x + s * F.w; if (Math.abs(ox) <= F.w + 0.01 || B.v.x * s > 0) B.v.x = -Math.abs(B.v.x) * s * 0.6; }
  }
  if (Math.abs(z) > F.d + 0.4) { B.p.z = F.z + Math.sign(z) * (F.d + 0.4); B.v.z = -Math.abs(B.v.z) * Math.sign(z) * 0.6; } return ev;
}
