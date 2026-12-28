// Bóng đá trên đảo: mặt sân, lưới, quả bóng, bảng tỉ số.
// Có máy thầy cô: cả lớp chung một quả bóng, máy thầy cô tính bóng và tỉ số (rt-match.js), máy này chỉ gửi chỗ đứng, đoán trước cú chạm của em rồi khớp lại.
// Không có máy thầy cô: mỗi máy tự tính bóng của mình như trước.
// Vật lý chạy theo bước cố định 1/120 giây nên máy nhanh hay chậm bóng lăn như nhau.
import * as THREE from 'three';
import { puffs, confetti } from './minikit.js';
import { stepBall, kickBall, BALL_R as R, BALL_STEP as STEP } from './mg-logic.js';
import { ballNow } from './rt-logic.js';

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// mặt sân: cỏ cắt sọc, đủ vạch (biên, giữa sân, vùng cấm, chấm phạt đền, cung góc). w, d tính bằng mét
export function pitchTex(w, d, goal) {
  const K = globalThis.THL_LOW ? 28 : 56; return canvas(Math.round(w * K), Math.round(d * K), (g, W, H) => {
    const n = Math.round(w / 2); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#5aa53c' : '#69b445'; g.fillRect((i * W) / n, 0, W / n + 1, H); }
    for (let i = 0; i < w * d * 26; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,190,.10)' : 'rgba(20,70,20,.12)'; g.fillRect(Math.random() * W, Math.random() * H, 1.5, K * 0.09); }
    g.strokeStyle = 'rgba(255,255,255,.94)'; g.lineWidth = K * 0.11; const m = K * 0.14, cx = W / 2, cy = H / 2, box = goal * 1.75 * K, sm = goal * 1.15 * K, dp = Math.min(3.6, w * 0.13) * K, arc = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }, dot = (x) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, cy, K * 0.13, 0, 7); g.fill(); };
    g.strokeRect(m, m, W - 2 * m, H - 2 * m); g.beginPath(); g.moveTo(cx, m); g.lineTo(cx, H - m); g.stroke(); arc(cx, cy, 2.3 * K, 0, 7); dot(cx);
    for (const s of [0, 1]) { const X = (v) => (s ? W - m - v : m + v), e = s ? -1 : 1; g.strokeRect(Math.min(X(0), X(dp)), cy - box, dp, box * 2); g.strokeRect(Math.min(X(0), X(dp * 0.42)), cy - sm, dp * 0.42, sm * 2); dot(X(dp * 0.72)); const a = Math.acos(0.28 / 0.62); g.beginPath(); g.arc(X(dp * 0.72), cy, dp * 0.45 / 1, s ? Math.PI - a * 0.8 : -a * 0.8, s ? Math.PI + a * 0.8 : a * 0.8); g.stroke();
      arc(X(0), m, 0.6 * K, e > 0 ? 0 : Math.PI / 2, e > 0 ? Math.PI / 2 : Math.PI); arc(X(0), H - m, 0.6 * K, e > 0 ? -Math.PI / 2 : Math.PI, e > 0 ? 0 : Math.PI * 1.5); }
  });
}
// lưới rổ: mắt lưới hình thoi, thắt dần
let HN = null;
export function hoopNet() {
  if (HN) return HN; const P = [], n = 12, R = [0.225, 0.185, 0.155, 0.14, 0.15], pt = (i, k) => { const a = ((i + (k % 2) / 2) / n) * 6.283; return [Math.sin(a) * R[k], 0.22 - k * 0.11, Math.cos(a) * R[k]]; };
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { P.push(...pt(i, k), ...pt(i, k + 1), ...pt(i + (k % 2 ? 1 : 0), k), ...pt(i + (k % 2 ? 0 : -1) + (k % 2 ? 0 : 0), k + 1)); }
  HN = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return HN;
}
const NET = { w: 1.78, h: 1.93 }; // khớp khung 'goal' trong park.py
function netGeo() { // lưng lưới 10 × 6 ô có trọng số phồng, nóc và hai bên
  const P = [], U = [], B = [], I = [], add = (x, y, z, u, v, b) => (P.push(x, y, z), U.push(u, v), B.push(b), P.length / 3 - 1), F = 4.2;
  for (let j = 0; j <= 6; j++) for (let i = 0; i <= 10; i++) { const k = j / 6, x = (i / 5 - 1) * NET.w; add(x, 1.5 - 1.45 * k, -0.75 - 0.35 * k, x * F, k * 1.5 * F, Math.sin((i / 10) * Math.PI) * Math.sin(k * Math.PI * 0.9 + 0.15)); }
  for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) { const a = j * 11 + i; I.push(a, a + 1, a + 12, a, a + 12, a + 11); }
  const quad = (q) => { const a = q.map((p) => add(p[0], p[1], p[2], p[3] * F, p[4] * F, 0)); I.push(a[0], a[1], a[2], a[0], a[2], a[3]); };
  quad([[-NET.w, NET.h, 0, -NET.w, 0], [NET.w, NET.h, 0, NET.w, 0], [NET.w, 1.5, -0.75, NET.w, 0.86], [-NET.w, 1.5, -0.75, -NET.w, 0.86]]);
  for (const s of [-1, 1]) quad([[s * NET.w, 0.05, 0, 0, 0.05], [s * NET.w, NET.h, 0, 0, NET.h], [s * NET.w, 1.5, -0.75, 0.75, 1.5], [s * NET.w, 0.05, -1.1, 1.1, 0.05]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('nb', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function ballGeo() { // 12 miếng đen năm cạnh + 20 miếng trắng sáu cạnh, tô theo từng mặt nhỏ
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, C5 = [], C6 = [], v = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < ico.count; i += 3) { v.fromBufferAttribute(ico, i); u.fromBufferAttribute(ico, i + 1); w.fromBufferAttribute(ico, i + 2); for (const p of [v, u, w]) if (!C5.some((q) => q.distanceTo(p) < 0.01)) C5.push(p.clone()); C6.push(v.clone().add(u).add(w).normalize()); }
  const g = new THREE.IcosahedronGeometry(0.38, globalThis.THL_LOW ? 5 : 11), P = g.attributes.position, col = new Float32Array(P.count * 3), b = new THREE.Color('#23252e'), wh = new THREE.Color('#fbfaf5'), se = new THREE.Color('#b9bcc4');
  for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).add(u.fromBufferAttribute(P, i + 1)).add(w.fromBufferAttribute(P, i + 2)).normalize(); const a = Math.min(...C5.map((q) => q.distanceTo(v))) , d = C6.map((q) => q.distanceTo(v)).sort((x, y) => x - y), c = a < 0.345 ? b : d[1] - d[0] < 0.045 ? se : wh; for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const N = g.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g;
}

const MATCH = 180; // giây
const mmss = (t) => { const s = Math.max(0, Math.ceil(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function createBalls({ scene, W, P, audio, others, player, markDaily, ico, rt, mate }) {
  const fields = (W.fields || []).filter(Boolean); if (!fields.length) return { list: [], update() {} };
  const geo = ballGeo(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }), paper = puffs(scene, 90, { geo: new THREE.PlaneGeometry(1, 0.6), g: 7, drag: 1.6, spin: 6 }), q = new THREE.Quaternion(), ax = new THREE.Vector3();
  // lưới bốn khung thành: một chất liệu, chỉ khi có bộ khung mới (khung cũ đã có lưới sẵn)
  const nets = []; if (W.arch) { const t = canvas(64, 64, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(0, 0, 64, 64); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshBasicMaterial({ map: t, alphaMap: t, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }); for (const o of W.goals || []) { const n = new THREE.Mesh(netGeo(), m); n.position.set(o.x, 0, o.z); n.rotation.y = o.ry; n.scale.setScalar(o.s); scene.add(n); nets.push({ n, a: 0, v: 0, base: n.geometry.attributes.position.array.slice() }); } }
  const netStep = (N, dt) => { if (!N.a && !N.v) return; N.v += (-190 * N.a - 9 * N.v) * dt; N.a += N.v * dt; if (Math.abs(N.a) + Math.abs(N.v) * 0.05 < 0.004) N.a = N.v = 0; const A = N.n.geometry.attributes, p = A.position.array; for (let i = 0; i < 77; i++) p[i * 3 + 2] = N.base[i * 3 + 2] - N.a * A.nb.array[i]; A.position.needsUpdate = true; };
  const hud = Object.assign(document.createElement('div'), { className: 'g-play ball hud', hidden: true }); document.body.appendChild(hud);
  const list = fields.map((F) => {
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.name = 'bóng đá'; scene.add(mesh);
    const B = { F, mesh, p: new THREE.Vector3(), v: new THREE.Vector3(), y: 2, vy: 0, cool: 0, goalT: 0, in: 0, hit: 0, last: new Map(), M: { on: false, t: MATCH, a: 0, b: 0, end: 0 } };
    B.reset = () => { B.p.set(F.x, 0, F.z); B.v.set(0, 0, 0); B.y = 2; B.vy = 0; B.in = 0; }; B.reset();
    if (F.board && W.arch) { // bảng tỉ số ngoài trời: vẽ lại đúng lúc số đổi
      const t = canvas(520, 220, () => {}), k = F.bs || 1, s = new THREE.Mesh(new THREE.PlaneGeometry(5.2 * k, 2.2 * k), new THREE.MeshBasicMaterial({ map: t })); s.position.set(F.board[0], 4 * k, F.board[1] + 0.165 * k); s.name = 'bảng tỉ số'; scene.add(s);
      B.board = () => { const M = B.M, key = `${M.a},${M.b},${M.on ? mmss(M.t) : M.end > 0}`; if (key === B.key) return; B.key = key; const g = t.image.getContext('2d'); g.fillStyle = '#10333f'; g.fillRect(0, 0, 520, 220); g.textAlign = 'center'; g.textBaseline = 'middle'; const T = (x, y, w, f, c) => { g.font = `800 ${f}px "Baloo 2", system-ui, sans-serif`; g.fillStyle = c; g.fillText(w, x, y); }; T(110, 40, 'ĐỎ', 40, '#ff8a78'); T(410, 40, 'XANH', 40, '#7cc4ff'); T(110, 135, M.a, 128, '#fff'); T(410, 135, M.b, 128, '#fff'); T(260, 120, M.on ? mmss(M.t) : M.end > 0 ? 'HẾT GIỜ' : 'CHẠM BÓNG', M.on ? 58 : 27, '#ffd25c'); T(260, 168, M.on ? 'còn lại' : M.end > 0 ? '' : 'để bắt đầu', 24, '#a9d6d2'); t.needsUpdate = true; }; B.board();
      document.fonts && document.fonts.ready.then(() => { B.key = ''; B.board(); });
    } return B;
  });
  let hkey = '';
  const drawHud = (B) => { // bảng nhỏ góc phải khi em đứng trên sân
    if (!B) { if (!hud.hidden) hud.hidden = true; hkey = ''; return; } const M = B.M, sh = shared(B), rm = sh && B.net.d.rm, k = `${M.on},${M.a},${M.b},${mmss(M.t)},${M.end > 0},${sh},${rm}`; hud.hidden = false; if (k === hkey) return; hkey = k;
    const res = M.a === M.b ? 'Hai đội hoà nhau' : `Đội ${M.a > M.b ? 'đỏ' : 'xanh'} thắng`;
    hud.innerHTML = `<header>${ico('ball', 24)}<b>Bóng đá</b></header><div class="sc"><span class="r">Đỏ</span><b>${M.a}</b><i>${M.end > 0 ? 'Hết giờ' : mmss(M.t)}</i><b>${M.b}</b><span class="b">Xanh</span></div><p>${M.end > 0 ? res + '. Chạm bóng để đá trận mới' : M.on ? 'Đỏ sút sang phải bảng tỉ số, xanh sút sang trái' : 'Chạy vào bóng để đá. Trận đấu dài 3 phút'}</p>${rm ? `<p>${may(B) ? 'Em đang trong trận đấu đội' : 'Các bạn đang đấu đội. Em đứng xem nhé'}</p>` : sh ? '<p>Cả lớp đang chung một quả bóng</p>' : ''}`;
  };
  function kick(B, k, dt) {
    const F = B.F, pr = B.last.get(k.id) || { x: k.x, z: k.z }; const vx = (k.x - pr.x) / Math.max(dt, 1e-3), vz = (k.z - pr.z) / Math.max(dt, 1e-3); B.last.set(k.id, { x: k.x, z: k.z }); if (!kickBall(B, k.x, k.z, vx, vz)) return; audio.sfx('kick', B.p, 30); const av = k.me ? player() : k.av; if (av) av.userData.kickT = 0.34;
    if (k.me) { markDaily && markDaily('play'); if (!B.M.on) { B.M = { on: true, t: MATCH, a: 0, b: 0, end: 0 }; audio.sfx('whistle', null); } }
  }
  // ---------- bóng chung qua máy thầy cô ----------
  const RL = { stepBall, kickBall, BALL_STEP: STEP }; let sub = -1, sentAt = 0, mv = { x: 0, z: 0, t: 0, vx: 0, vz: 0 };
  const shared = (B) => !!(rt && rt.up && sub === list.indexOf(B) && B.net && (B.net.d.rm || B.net.d.w > 1)), /* chỉ có mình em gần sân: đá với các bạn máy như trước */ est = (B) => ballNow(RL, B.F, B.net.d, B.net.n, rt.now(), B.my || []);
  const may = (B) => { const id = B.net.d.rm; return !id || !!(rt.room && rt.room.id === id && !rt.watch); };
  if (rt) {
    rt.on('ready', () => { sub = -1; for (const B of list) B.net = null; }); rt.on('net', () => { if (!rt.up) { sub = -1; for (const B of list) if (B.net) { B.net = null; B.my = []; B.M = { on: false, t: MATCH, a: 0, b: 0, end: 0 }; B.reset(); } } });
    rt.on('bs', (m) => { const B = list[m.d.f]; if (!B || (B.net && m.n <= B.net.n)) return; const a = B.net ? est(B) : null; B.net = { n: m.n, d: m.d, at: performance.now() }; B.my = (B.my || []).filter((k) => k.kc === m.d.k && rt.now() - k.t < 300); if (a) { const b = est(B), e = (B.err = B.err || { x: 0, y: 0, z: 0 }); e.x += a.p.x - b.p.x; e.z += a.p.z - b.p.z; e.y += a.y - b.y; if (Math.hypot(e.x, e.z) > 3) e.x = e.y = e.z = 0; } });
    rt.on('be', (m) => { const B = list[m.f]; if (!B) return; const F = B.F, near = Math.hypot(P.pos.x - F.x, P.pos.z - F.z) < 45; for (const e of m.l) { if (e[0] === 'kick' && e[1] !== rt.p) { audio.sfx('kick', B.p, 30); const o = mate && mate(e[1]); if (o && o.av) o.av.userData.kickT = 0.34; } else if (e[0] === 'post') audio.sfx('rim', B.p, 40); else if (e[0] === 'net') { const N = nets.find((n) => Math.abs(n.n.position.x - B.p.x) < 2.6 && Math.abs(n.n.position.z - F.z) < 1); if (N) N.v += 5.5 * e[1]; } else if (e[0] === 'goal') { audio.sfx('goal', B.p, 60); if (near) confetti(paper, F.x + e[1] * F.w, 1.2, F.z, 60); if (Math.abs(P.pos.x - F.x) < F.w + 3 && Math.abs(P.pos.z - F.z) < F.d + 3) W.onGoal && W.onGoal(); } else if (e[0] === 'end' || e[0] === 'start') audio.sfx('whistle', null); } });
  }
  // máy chủ thấy các bạn trên sân 20 lần mỗi giây, mượt hơn 4 lần mỗi giây của đảo
  const place = (w) => { const B = list[sub]; if (!B || !shared(B) || performance.now() - B.net.at > 600) return null; const m = rt.byW(w), q = m && B.net.d.p.find((x) => x[0] === m.p); return q ? [q[1], q[2]] : null; };
  function netStep2(B, dt) {
    const F = B.F, t = rt.now(), b = est(B), e = (B.err = B.err || { x: 0, y: 0, z: 0 }), k = Math.exp(-dt * 12); e.x *= k; e.y *= k; e.z *= k;
    if (mv.t && dt > 0) { const vx = (P.pos.x - mv.x) / dt, vz = (P.pos.z - mv.z) / dt; mv.vx += (vx - mv.vx) * 0.5; mv.vz += (vz - mv.vz) * 0.5; if (Math.hypot(vx, vz) > 40) mv.vx = mv.vz = 0; } Object.assign(mv, { x: P.pos.x, z: P.pos.z, t: 1 });
    const inF = Math.abs(P.pos.x - F.x) < F.w + 4 && Math.abs(P.pos.z - F.z) < F.d + 4; if (inF && performance.now() - sentAt > 48) { sentAt = performance.now(); rt.put({ t: 'b', x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2) }); }
    if (inF && may(B) && !(B.my && B.my.length)) { const dx = b.p.x - P.pos.x, dz = b.p.z - P.pos.z; if (kickBall(b, P.pos.x, P.pos.z, mv.vx, mv.vz)) { (B.my = B.my || []).push({ t, dx, dz, vx: mv.vx, vz: mv.vz, kc: B.net.d.k }); audio.sfx('kick', B.p, 30); if (player()) player().userData.kickT = 0.34; markDaily && markDaily('play'); } }
    const m = B.net.d.m; B.M = { on: !!m[0], t: m[0] ? Math.max(0, m[1] - Math.min(1, (t - B.net.n) / 1000)) : m[1], a: m[2], b: m[3], end: m[4] ? 1 : 0 }; B.p.set(b.p.x + e.x, 0, b.p.z + e.z); B.v.set(b.v.x, 0, b.v.z); B.y = Math.max(R, b.y + e.y);
  }
  const draw = (B, dt) => { B.board && B.board(); B.mesh.position.set(B.p.x, B.y, B.p.z); const v = B.v.length(); if (v > 0.03) B.mesh.quaternion.premultiply(q.setFromAxisAngle(ax.set(B.v.z / v, 0, -B.v.x / v), (v * dt) / R)); };
  function update(dt) {
    if (rt && rt.up) { let f = -1, bd = sub >= 0 ? 55 : 45; list.forEach((B, i) => { const d = Math.hypot(P.pos.x - B.F.x, P.pos.z - B.F.z) - B.F.w; if (d < bd) { bd = d; f = i; } }); if (f !== sub) { sub = f; for (const B of list) { B.net = null; B.my = []; } mv.t = 0; rt.cmd('field', { f }); } }
    paper.step(dt); for (const N of nets) netStep(N, Math.min(dt, 1 / 30));
    const ks = [{ id: 'me', x: P.pos.x, z: P.pos.z, me: true }, ...others()]; let here = null;
    for (let i = 0; i < list.length; i++) {
      const B = list[i], F = B.F, M = B.M, far = Math.hypot(P.pos.x - F.x, P.pos.z - F.z); if (far > 70 && B.v.lengthSq() < 0.01) { B.last.clear(); if (M.on) { M.on = false; B.board && B.board(); } continue; }
      if (Math.abs(P.pos.x - F.x) < F.w + 3 && Math.abs(P.pos.z - F.z) < F.d + 3) here = B;
      const sh = shared(B); if (sh !== !!B.sh) { B.sh = sh; B.err = null; B.my = []; mv.t = 0; if (!sh) { B.M = { on: false, t: MATCH, a: 0, b: 0, end: 0 }; B.reset(); } }
      if (sh) { netStep2(B, dt); draw(B, dt); continue; }
      B.cool -= dt; for (const k of ks) kick(B, k, dt);
      B.acc = Math.min(0.25, (B.acc || 0) + dt);
      while (B.acc >= STEP) { B.acc -= STEP; const ev = stepBall(B, F, STEP); if (ev === 'post') audio.sfx('rim', B.p, 40); else if (ev) { B.goalT = 2.2; if (M.on) ev > 0 ? M.a++ : M.b++; audio.sfx('goal', B.p, 60); const near = far < 45; if (near) confetti(paper, B.p.x, 1.2, B.p.z, 60); if (here === B) B.cheer = true; } }
      if (B.hit) { const N = nets.find((n) => Math.abs(n.n.position.x - B.p.x) < 2.6 && Math.abs(n.n.position.z - F.z) < 1); if (N) N.v += 5.5 * B.hit; B.hit = 0; }
      if (B.cheer) { B.cheer = false; W.onGoal && W.onGoal(); }
      if (M.on) { M.t -= dt; if (M.t <= 0) { M.on = false; M.t = 0; M.end = 12; audio.sfx('whistle', null); } } else if (M.end > 0) { M.end -= dt; if (M.end <= 0) { M.t = MATCH; M.a = M.b = 0; } }
      if (B.goalT > 0) { B.goalT -= dt; if (B.goalT <= 0) B.reset(); }
      draw(B, dt);
    }
    drawHud(document.body.classList.contains('hud-off') ? null : here);
  }
  return { list, update, place, shared };
}
