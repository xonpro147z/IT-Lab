// Địa hình đảo chính kiểu MMORPG fantasy: một lưới duy nhất có đồi thoải, vách đá, suối, thác, hồ.
// Thung lũng làng (mọi khu chơi, đường, vật thể có sẵn) luôn phẳng ở y = 0 để giữ nguyên lối chơi;
// đồi chỉ mọc ở vùng trống, cao dần theo khoảng cách tới công trình gần nhất.
import * as THREE from 'three';
import { groundMat } from './isle.js';
import { env2, addGround, GCOL } from './envkit.js';
import { water2 } from './sea2.js';
import { inlandMat } from './ocean2.js';

const S = 1; // ô lưới 1 m
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 7, z * 2.1 - 3) * 0.3 + vnoise(x * 4.3 - 11, z * 4.3 + 5) * 0.15;
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const polyD = (x, z, P) => { let d = 1e9, ti = 0; for (let i = 0; i < P.length - 1; i++) { const v = segD(x, z, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]); if (v < d) { d = v; ti = i; } } return [d, ti]; };

// ---------- thiết kế: đồi, suối, đường mòn (toạ độ đảo chính, bán kính 92 m) ----------
// đồi: [x, z, bán kính, độ cao]
export const HILLS = [
  [-48, 54, 18, 11], [-30, 70, 12, 6], [-28, 50, 9, 4],    // Tây Bắc: đồi đền cổ + suối thác
  [68, 34, 14, 7], [60, 44, 8, 4],                         // Đông Bắc: rừng trại bỏ hoang
  [70, -24, 12, 8], [74, -42, 10, 5],                      // Đông: đồi cối xay gió
  [22, -70, 12, 7], [40, -66, 9, 5], [-8, -78, 9, 4],      // Nam: vòng đá cổ
  [-66, -34, 11, 6], [-48, -72, 11, 5],                    // Tây Nam
  [14, 66, 10, 5], [64, 68, 11, 6],                        // Bắc
];
// mặt bằng trên đỉnh đồi cho công trình: [x, z, bán kính]
export const PLATEAUS = { temple: [-48, 54, 7.5], camp: [68, 34, 6], mill: [70, -24, 4.5], stones: [22, -70, 7] };
// suối: mạch nguồn trên sườn đồi đền → thác → hồ → ra biển phía bắc
export const RIVER = [[-40, 58], [-40.6, 61.8], [-41.5, 66], [-43, 70.5], [-45, 76], [-47.5, 81], [-50.5, 88], [-53, 95]];
export const POND = { x: -41.7, z: 66.3, r: 3.4 };
export const FALL = 1; // thác: đoạn 1 → 2
// đường mòn khám phá (không phải đường chính)
export const TRAILS = [
  [[-24, 33], [-31, 40], [-38, 46], [-44, 50], [-48, 54]],                                   // lên đền cổ
  [[-2, 76], [-14, 78], [-26, 77], [-36, 74.5], [-44, 73.2], [-52, 70], [-58, 64]],           // ven biển, qua cầu đá
  [[46, 22], [54, 26], [62, 31], [68, 34]],                                                  // vào trại bỏ hoang
  [[56, -8], [62, -14], [67, -20], [70, -24]],                                               // lên cối xay gió
  [[8, -56], [13, -61], [18, -66], [22, -70]],                                               // lên vòng đá cổ
];
// cầu đá: [x, z, hướng (rad), dài, rộng]
export const BRIDGES = [[-44, 73.2, Math.atan2(70 - 74.5, -52 + 36), 6.5, 2.6]];

export function buildTerrain(W, { root, scene, R, lanes, roadR, keep, beach }) {
  const N = Math.ceil((2 * R + 8) / S) + 1, off = R + 4, idx = (i, j) => j * N + i;
  const wx = (i) => i * S - off, wz = (j) => j * S - off;
  const ci = (x) => Math.round((x + off) / S);
  // 1) vùng bận: mọi khu, đường, vật thể có sẵn → khoảng cách tới vùng bận (biến đổi khoảng cách 2 lượt)
  const occ = new Float32Array(N * N).fill(1e6);
  const mark = (x, z, r) => { const k = Math.ceil(r / S) + 1, i0 = ci(x), j0 = ci(z); for (let j = j0 - k; j <= j0 + k; j++) for (let i = i0 - k; i <= i0 + k; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const d = Math.hypot(wx(i) - x, wz(j) - z) - r; if (d < occ[idx(i, j)]) occ[idx(i, j)] = Math.max(0, d); } };
  for (const [x, z, r] of keep) mark(x, z, r);
  for (const c of W.colliders) if (Math.hypot(c.x, c.z) < R + 2) mark(c.x, c.z, c.r + 1.2);
  for (const s of W.seats) mark(s.x, s.z, 1.5);
  for (const t of W.triggers) if (t.x !== undefined) mark(t.x, t.z, 1.5);
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  root.traverse((o) => { if (!o.isMesh) return; o.getWorldPosition(v); if (Math.hypot(v.x, v.z) > R + 2) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); mark(v.x, v.z, Math.min(8, o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.z)) + 0.8); });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = wx(i), z = wz(j), r = Math.hypot(x, z);
    let d = occ[idx(i, j)];
    for (const L of lanes) d = Math.min(d, Math.max(0, segD(x, z, L[0], L[1], L[2], L[3]) - L[4] / 2 - 1));
    d = Math.min(d, Math.max(0, Math.abs(r - roadR) - 4));
    if (beach(x, z)) d = 0;
    occ[idx(i, j)] = d;
  }
  // chamfer: lan khoảng cách ra toàn lưới
  for (let pass = 0; pass < 2; pass++) for (let j0 = 0; j0 < N; j0++) for (let i0 = 0; i0 < N; i0++) {
    const i = pass ? N - 1 - i0 : i0, j = pass ? N - 1 - j0 : j0, s = pass ? 1 : -1; let d = occ[idx(i, j)];
    if (i + s >= 0 && i + s < N) d = Math.min(d, occ[idx(i + s, j)] + S); if (j + s >= 0 && j + s < N) d = Math.min(d, occ[idx(i, j + s)] + S);
    if (i + s >= 0 && i + s < N && j + s >= 0 && j + s < N) d = Math.min(d, occ[idx(i + s, j + s)] + S * 1.414); if (i - s >= 0 && i - s < N && j + s >= 0 && j + s < N) d = Math.min(d, occ[idx(i - s, j + s)] + S * 1.414);
    occ[idx(i, j)] = d;
  }
  // 2) độ cao: đồi (gauss) + gợn tự nhiên, nhân với "độ trống" và tắt dần ở mép đảo; suối khoét lòng
  const H = new Float32Array(N * N), bank = new Float32Array(N * N);
  const freeK = (d) => ss(3, 16, d);
  const hillAt = (x, z) => { let h = 0; for (const [hx, hz, hr, hh] of HILLS) { const q = ((x - hx) ** 2 + (z - hz) ** 2) / (hr * hr); h += hh * Math.exp(-q * 1.6); } return h + (fbm(x * 0.06, z * 0.06) - 0.45) * 3.2; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = wx(i), z = wz(j), r = Math.hypot(x, z), k = freeK(occ[idx(i, j)]) * ss(R - 1, R - 12, r);
    // bậc thang mềm: tạo vách và mặt bằng như địa hình được tạc tay
    let h = Math.max(0, hillAt(x, z)) * k; const st = 2.2, f = h / st, fl = Math.floor(f), fr = f - fl; h = (fl + ss(0.35, 0.85, fr)) * st * 0.55 + h * 0.45;
    H[idx(i, j)] = h;
  }
  // san phẳng đỉnh đồi chỗ đặt công trình
  for (const [px, pz, pr] of Object.values(PLATEAUS)) { const top = H[idx(ci(px), ci(pz))]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(wx(i) - px, wz(j) - pz); if (d < pr + 5) { const w = ss(pr + 5, pr, d); H[idx(i, j)] = H[idx(i, j)] * (1 - w) + top * w; } } }
  // suối: mặt nước giảm dần từ nguồn tới biển (thác = bậc hạ đột ngột); khoét lòng sâu 0.9 m dưới mặt nước
  const rv = RIVER.map(([x, z]) => [x, z, 0]);
  { const hAtRaw = (x, z) => H[idx(Math.max(0, Math.min(N - 1, ci(x))), Math.max(0, Math.min(N - 1, ci(z))))]; let prev = 1e9;
    rv.forEach((p, k) => { let h = Math.min(prev, hAtRaw(p[0], p[1]) - 0.35); if (k === FALL + 1) h = Math.min(h, 0.9); /* thác cao: rơi thẳng xuống hồ */ if (k === rv.length - 1) h = -0.85; p[2] = Math.max(-0.85, h); prev = p[2]; }); }
  const riverY = (x, z) => { const [d, t] = polyD(x, z, rv); const a = rv[t], b = rv[t + 1], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, u = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / L2)); return [d, a[2] + (b[2] - a[2]) * (t === FALL ? ss(0.35, 0.65, u) : u)]; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = wx(i), z = wz(j); let [d, wy] = riverY(x, z); const pd = Math.hypot(x - POND.x, z - POND.z);
    if (pd < POND.r + 3) { d = Math.min(d, Math.max(0, pd - POND.r + 1.6)); wy = Math.min(wy, rv[FALL + 1][2]); }
    const ub = BRIDGES.some(([bx, bz, ba, bl, bw]) => { const dx = x - bx, dz = z - bz, u = dx * Math.cos(ba) + dz * Math.sin(ba), v = -dx * Math.sin(ba) + dz * Math.cos(ba); return Math.abs(u) < bl / 2 && Math.abs(v) < bw / 2 + 0.3; });
    if (d < 5 && !ub) { const bed = wy - 0.9, w = ss(4.5, 1.2, d); H[idx(i, j)] = H[idx(i, j)] * (1 - w) + Math.min(H[idx(i, j)], bed) * w; bank[idx(i, j)] = 1 - ss(1.2, 3.2, d); }
  }
  // đường mòn: san nhẹ theo dốc (không khoét)
  const trailD = (x, z) => Math.min(...TRAILS.map((P) => polyD(x, z, P)[0]));
  const hAt = (x, z) => { // nội suy song tuyến
    const fx = (x + off) / S, fz = (z + off) / S, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0;
    const u = fx - i, w = fz - j; return H[idx(i, j)] * (1 - u) * (1 - w) + H[idx(i + 1, j)] * u * (1 - w) + H[idx(i, j + 1)] * (1 - u) * w + H[idx(i + 1, j + 1)] * u * w;
  };

  // 3) lưới + màu đỉnh: cỏ nhiều sắc, đá trên dốc, đất trên đường, cát bờ biển, bóng ở chỗ trũng (AO)
  const geo = new THREE.PlaneGeometry((N - 1) * S, (N - 1) * S, N - 1, N - 1).rotateX(-Math.PI / 2);
  const P = geo.attributes.position, C = new Float32Array(P.count * 3), RD = new Float32Array(P.count), col = new THREE.Color(), tmp = new THREE.Color();
  const G1 = new THREE.Color('#86cf55'), G2 = new THREE.Color('#a6e06a'), G3 = new THREE.Color('#6cbd50'), DRY = new THREE.Color('#bfe56c'), ROCK = new THREE.Color('#d3c6e2'), ROCK2 = new THREE.Color('#b9aacd'), DIRT = new THREE.Color('#f0cd98'), DIRT2 = new THREE.Color('#a9845a'), SAND = new THREE.Color('#ffe7b0'), WET = new THREE.Color('#8b7a5c'), MOSS = new THREE.Color('#7f9a52');
  const V2 = env2(), MIX = V2 && new Float32Array(P.count * 3), SOIL = new THREE.Color('#b98a5c'); if (V2) { G1.set(GCOL.G1); G2.set(GCOL.G2); G3.set(GCOL.G3); DRY.set(GCOL.DRY); ROCK.set(GCOL.ROCK); ROCK2.set(GCOL.ROCK2); DIRT.set(GCOL.DIRT); SAND.set(GCOL.SAND); WET.set(GCOL.WET); }
  for (let k = 0; k < P.count; k++) {
    const x = P.getX(k), z = P.getZ(k), i = ci(x), j = ci(z), id = idx(i, j), h = H[id];
    P.setY(k, h);
    const hx = H[idx(Math.min(N - 1, i + 1), j)] - H[idx(Math.max(0, i - 1), j)], hz = H[idx(i, Math.min(N - 1, j + 1))] - H[idx(i, Math.max(0, j - 1))], slope = Math.hypot(hx, hz) / (2 * S);
    const n1 = fbm(x * 0.05, z * 0.05), n2 = fbm(x * 0.3 + 40, z * 0.3);
    col.copy(G1).lerp(G2, ss(0.35, 0.7, n1)); col.lerp(G3, ss(1, 6, h) * 0.45 + (n2 - 0.5) * 0.2); col.lerp(DRY, ss(0.55, 0.8, fbm(x * 0.025 + 9, z * 0.025)) * 0.55); /* mảng cỏ khô vàng kiểu thảo nguyên */
    col.lerp(ROCK, ss(0.85, 1.35, slope)); if (slope > 1.1) col.lerp(ROCK2, ss(0.3, 0.7, n2) * 0.5);
    // đường: vòng chính lát đá đất, nhánh đất nén, đường mòn đất nhạt
    let ld = Math.abs(Math.hypot(x, z) - roadR) - 2.6; for (const L of lanes) ld = Math.min(ld, segD(x, z, L[0], L[1], L[2], L[3]) - L[4] / 2);
    RD[k] = beach(x, z) ? 9 : Math.min(9, ld);
    const td = trailD(x, z); if (V2) { const r = Math.hypot(x, z); MIX[k * 3] = ss(0.7, 1.25, slope); MIX[k * 3 + 1] = Math.max(ss(1.7, 0.3, td), bank[id] * 0.75); MIX[k * 3 + 2] = beach(x, z) ? ss(R - 29, R - 23, r) : ss(R - 2.6, R - 0.6, r) * 0.9; } if (td < 1.6 && !V2) col.lerp(DIRT, ss(1.6, 0.3, td) * 0.85);
    if (beach(x, z)) { const r = Math.hypot(x, z); col.lerp(SAND, ss(R - 30, R - 24, r)); if (!water2()) col.lerp(WET, ss(R - 2.5, R + 0.5, r) * 0.5); }
    if (bank[id] > 0) col.lerp(new THREE.Color(V2 ? GCOL.BANK : '#cfe0a0'), bank[id] * 0.55);
    // AO: chỗ trũng & chân dốc tối hơn, đỉnh đồi sáng hơn
    let lap = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lap += H[idx(Math.max(0, Math.min(N - 1, i + a)), Math.max(0, Math.min(N - 1, j + b)))]; lap = lap / 4 - h;
    col.multiplyScalar(Math.max(0.78, Math.min(1.06, 1 - lap * 0.28)));
    C[k * 3] = col.r; C[k * 3 + 1] = col.g; C[k * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setAttribute('aRoad', new THREE.BufferAttribute(RD, 1)); if (V2) geo.setAttribute('aMix', new THREE.BufferAttribute(MIX, 3));
  // chỉ giữ phần trong đảo (viền răng cưa được nắp đảo bên dưới che)
  const keepTri = (a) => { for (let k = 0; k < 3; k++) if (Math.hypot(P.getX(a[k]), P.getZ(a[k])) > R + 1.6) return false; return true; };
  const ix = geo.index.array, keepIx = []; for (let t = 0; t < ix.length; t += 3) if (keepTri([ix[t], ix[t + 1], ix[t + 2]])) keepIx.push(ix[t], ix[t + 1], ix[t + 2]);
  geo.setIndex(keepIx); geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, groundMat());
  terrain.receiveShadow = true; terrain.name = 'ground'; scene.add(terrain);

  // 4) nước suối + hồ (dải mặt nước theo đường suối, có hoạ tiết chảy)
  const wt = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#4fb6dc'; g.fillRect(0, 0, 64, 256); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.3})`; g.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 10, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wmat = new THREE.MeshStandardMaterial({ map: wt, transparent: true, opacity: 0.88, roughness: 0.15, metalness: 0.05 });
  const WA = water2(); { const pts = [], uvs = [], ixs = [], flow = [], side = []; let acc = 0; const n = 80, curve = new THREE.CatmullRomCurve3(rv.map(([x, z, y]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
    for (let k = 0; k <= n; k++) { const t = k / n, p = curve.getPointAt(t); if (WA && Math.hypot(p.x, p.z) > R + 1.6) break; /* ra tới biển thì nhường mặt biển */ const tg = curve.getTangentAt(t), sx = -tg.z, sz = tg.x, L = Math.hypot(sx, sz) || 1, w = 1.7 + (t < 0.15 ? -0.6 : 0) + (k / n > 0.85 ? 1.5 : 0); if (k) acc += p.distanceTo(curve.getPointAt((k - 1) / n));
      const y = riverY(p.x, p.z)[1] + 0.02; pts.push(p.x + (sx / L) * w, y, p.z + (sz / L) * w, p.x - (sx / L) * w, y, p.z - (sz / L) * w); uvs.push(0, acc / 6, 1, acc / 6); { const q = curve.getPointAt(Math.min(1, t + 0.004)), dl = Math.hypot(q.x - p.x, q.z - p.z) || 1, dy = Math.min(1, Math.max(0, (riverY(p.x, p.z)[1] - riverY(q.x, q.z)[1]) / dl)), fl = Math.hypot(tg.x, tg.z) || 1, e = [tg.x / fl, tg.z / fl, t > 0.98 ? 0.2 : dy]; flow.push(...e, ...e); side.push(1, -1); } if (k) { const a = (k - 1) * 2; ixs.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(ixs); g.computeVertexNormals();
    if (WA) { g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); }
    const m = new THREE.Mesh(g, WA ? inlandMat({ flow: true, tint: 0.3, a: 0.72 }) : wmat); scene.add(m); m.renderOrder = 1;
    const pm = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 0.4, 32).rotateX(-Math.PI / 2), WA ? (W.pondMat = inlandMat({ hits: [[POND.x, POND.z, 0]], tint: 0.62, a: 0.66 })) : wmat); pm.position.set(POND.x, rv[FALL + 1][2] + 0.03, POND.z); scene.add(pm); pm.renderOrder = WA ? 1 : 0;
    W.updaters.push((t) => { wt.offset.y = -t * 0.45; }); }

  W.hAt = hAt; W.occD = (x, z) => { const i = ci(x), j = ci(z); return i < 0 || j < 0 || i >= N || j >= N ? 0 : occ[idx(i, j)]; };
  W.river = { pts: rv, riverY, fallAt: [(rv[FALL][0] + rv[FALL + 1][0]) / 2, (rv[FALL][1] + rv[FALL + 1][1]) / 2], top: rv[FALL][2], bottom: rv[FALL + 1][2] };
  W.trailD = trailD; W.roadD = (x, z) => { let d = Math.abs(Math.hypot(x, z) - roadR) - 2.6; for (const L of lanes) d = Math.min(d, segD(x, z, L[0], L[1], L[2], L[3]) - L[4] / 2); return d; };
  if (V2) addGround(W, terrain, { x: 0, z: 0, s: 2 * R + 6 }, { main: true, hAt, inside: (x, z) => Math.hypot(x, z) < R - 1.4, bare: (x, z) => beach(x, z) || riverY(x, z)[0] < 2.1 || trailD(x, z) < 0.8, sandy: (x, z) => beach(x, z) && Math.hypot(x, z) < R - 2 && Math.hypot(x, z) > R - 23,
    road: W.roadD });
  return terrain;
}
