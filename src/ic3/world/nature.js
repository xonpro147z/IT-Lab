// Cây cối, lửa trại, đài phun nước "gần thật": tán lá nhiều lớp bo tròn có sắc độ, thân cong có cành,
// dừa có tàu lá rủ, lửa bằng hạt sáng bay lên + tàn lửa + khói, đài phun nước nhiều tầng với tia nước hạt.
import * as THREE from 'three';
import { kitTree, put } from './isle.js';

// ---------- tiện ích ----------
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise3 = (x, y, z) => hash(Math.floor(x * 3), Math.floor(y * 3), Math.floor(z * 3)) * 0.5 + hash(x * 7.3, y * 7.3, z * 7.3) * 0.5;
// gộp nhiều hình (đã đặt vị trí) thành 1 geometry có màu đỉnh → mỗi cây chỉ 2 lượt vẽ
function merge(list) {
  let n = 0; const parts = list.map(([geo, m, col]) => { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return [g, col]; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const [g, col] of parts) {
    const p = g.attributes.position.array, nn = g.attributes.normal.array, c = g.attributes.color && g.attributes.color.array; P.set(p, o * 3); N.set(nn, o * 3);
    for (let i = 0; i < g.attributes.position.count; i++) { if (c) { C[(o + i) * 3] = c[i * 3]; C[(o + i) * 3 + 1] = c[i * 3 + 1]; C[(o + i) * 3 + 2] = c[i * 3 + 2]; } else { C[(o + i) * 3] = col.r; C[(o + i) * 3 + 1] = col.g; C[(o + i) * 3 + 2] = col.b; } }
    o += g.attributes.position.count; g.dispose();
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); out.computeBoundingSphere(); return out;
}
const MX = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const BARK = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
const LEAF = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
// một khối lá: cầu chia nhỏ, làm gồ ghề, tô màu tối dưới – sáng trên, lốm đốm
function blob(r, base, light, rnd) {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, cols = new Float32Array(p.count * 3), c0 = new THREE.Color(base), c1 = new THREE.Color(light), tmp = new THREE.Color(), off = rnd() * 50;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let k = seen.get(key); if (k === undefined) { k = 0.82 + noise3(x / r + off, y / r, z / r) * 0.36; seen.set(key, k); }
    p.setXYZ(i, x * k, y * k * 0.92, z * k);
    const t = THREE.MathUtils.clamp((y / r + 1) / 2 + (hash(x + off, y, z) - 0.5) * 0.35, 0, 1);
    tmp.copy(c0).lerp(c1, t); cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const nr = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) * 1.1, p.getZ(i)).normalize(); nr.set([v.x, v.y, v.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return g;
}
// thân cây cong, thuôn dần, có vân màu
function trunk(list, h, r0, r1, bend, col, rnd, segs = 5) {
  const c = new THREE.Color(col); let x = 0, y = 0, z = 0; const dx = (rnd() - 0.5) * bend, dz = (rnd() - 0.5) * bend;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs, ra = r0 + (r1 - r0) * t0, rb = r0 + (r1 - r0) * t1, L = h / segs;
    const nx = x + dx * (t1 * t1 - t0 * t0) * h * 0.3, nz = z + dz * (t1 * t1 - t0 * t0) * h * 0.3;
    const ax = Math.atan2(nz - z, L), az = -Math.atan2(nx - x, L);
    list.push([new THREE.CylinderGeometry(rb, ra, L * 1.04, 9), MX((x + nx) / 2, y + L / 2, (z + nz) / 2, ax, 0, az), c.clone().multiplyScalar(0.85 + hash(i, h, r0) * 0.3)]);
    x = nx; z = nz; y += L;
  }
  return new THREE.Vector3(x, y, z);
}

const SWAY = []; // tán lá đung đưa theo gió
export function updateNature(t) { for (const s of SWAY) { s.o.rotation.z = Math.sin(t * s.f + s.p) * s.a; s.o.rotation.x = Math.cos(t * s.f * 0.8 + s.p) * s.a * 0.7; } }

// ---------- CÂY ----------
export const makeTree = (kind, s, rnd) => kitTree(kind, s, rnd);
export const makeBush = () => put('bush0');

// ---------- LỬA TRẠI ----------
function glowTex(stops) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let FT = null;
const fireTex = () => FT || (FT = { flame: glowTex([[0, 'rgba(255,255,230,1)'], [0.25, 'rgba(255,214,90,0.95)'], [0.55, 'rgba(255,110,20,0.55)'], [1, 'rgba(255,40,0,0)']]), smoke: glowTex([[0, 'rgba(120,120,120,0.55)'], [0.6, 'rgba(90,90,90,0.22)'], [1, 'rgba(60,60,60,0)']]), dot: glowTex([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,190,90,0.9)'], [1, 'rgba(255,90,0,0)']]) });
export function makeFire(scale = 1) {
  const g = new THREE.Group(), T = fireTex(), N = 34, flames = [], embers = [], smoke = [];
  for (let i = 0; i < N; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.flame, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.userData = { t: Math.random() }; g.add(sp); flames.push(sp); }
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.userData = { t: Math.random(), x: 0, z: 0 }; g.add(sp); embers.push(sp); }
  for (let i = 0; i < 8; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.smoke, transparent: true, depthWrite: false })); sp.userData = { t: Math.random() }; g.add(sp); smoke.push(sp); }
  const coal = new THREE.Mesh(new THREE.CircleGeometry(0.42 * scale, 20), new THREE.MeshBasicMaterial({ map: T.dot, color: '#ff6a1a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); coal.rotation.x = -Math.PI / 2; coal.position.y = 0.03; g.add(coal);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.flame, color: '#ff8a3c', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = 0.6 * scale; halo.scale.setScalar(2.6 * scale); g.add(halo);
  g.scale.setScalar(1);
  const update = (dt, t, on = true) => {
    g.visible = on; if (!on) return;
    for (const sp of flames) { const u = sp.userData; u.t += dt * (1.3 + (u.sp || (u.sp = Math.random() * 0.8))); if (u.t > 1) { u.t -= 1; u.a = Math.random() * 6.28; u.r = Math.random() * 0.22 * scale; }
      const k = u.t, a = u.a || 0, r = (u.r || 0.1) * (1 - k * 0.8); sp.position.set(Math.cos(a) * r + Math.sin(t * 7 + a) * 0.04, (0.1 + k * 1.15) * scale, Math.sin(a) * r);
      const sz = (0.75 - k * 0.55) * scale * (0.9 + Math.sin(t * 13 + a * 3) * 0.1); sp.scale.set(sz * 0.8, sz * 1.25, 1);
      sp.material.opacity = Math.min(1, (1 - k) * 1.6) * 0.9; sp.material.color.setRGB(1, 0.95 - k * 0.45, 0.8 - k * 0.75); }
    for (const sp of embers) { const u = sp.userData; u.t += dt * 0.45; if (u.t > 1) { u.t = 0; u.x = (Math.random() - 0.5) * 0.3; u.z = (Math.random() - 0.5) * 0.3; u.w = Math.random() * 6; }
      sp.position.set(u.x + Math.sin(t * 2 + (u.w || 0)) * 0.25 * u.t, (0.4 + u.t * 2.6) * scale, u.z + Math.cos(t * 1.7 + (u.w || 0)) * 0.25 * u.t); sp.scale.setScalar(0.07 * scale); sp.material.opacity = (1 - u.t) * (0.6 + Math.random() * 0.4); }
    for (const sp of smoke) { const u = sp.userData; u.t += dt * 0.16; if (u.t > 1) u.t -= 1; sp.position.set(Math.sin(t * 0.5 + u.t * 4) * 0.3 * u.t, (1.3 + u.t * 3.2) * scale, Math.cos(t * 0.4) * 0.2 * u.t); sp.scale.setScalar((0.5 + u.t * 1.8) * scale); sp.material.opacity = Math.sin(u.t * Math.PI) * 0.28; }
    coal.material.opacity = 0.75 + Math.sin(t * 9) * 0.12 + Math.random() * 0.08; halo.material.opacity = 0.28 + Math.sin(t * 17) * 0.04;
  };
  return { group: g, update };
}

// ---------- ĐÀI PHUN NƯỚC ----------
// ---------- vân đá vẽ bằng canvas (không cần tệp ảnh): đá granite lốm đốm + mạch vữa ----------
const rnd = (a) => { let s = a * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
function speckle(g, w, h, r, n) { for (let i = 0; i < n; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(70,62,52,${0.05 + r() * 0.12})` : `rgba(255,252,245,${0.06 + r() * 0.14})`; const s = r() < 0.92 ? 1 + r() * 2 : 3 + r() * 4; g.fillRect(r() * w, r() * h, s, s); } }
function stoneShade(r, base) { const k = (r() - 0.5) * 26; return `rgb(${base[0] + k + (r() - 0.5) * 8 | 0},${base[1] + k | 0},${base[2] + k + (r() - 0.5) * 8 | 0})`; }
const TEX = {};
// khối đá xây (bồn đài phun nước): các viên so le, cạnh hơi bo, vữa sẫm
export function blockTex() {
  if (TEX.block) return TEX.block;
  const W = 1024, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = rnd(7);
  g.fillStyle = '#8f877b'; g.fillRect(0, 0, W, H);
  const rows = 4, rh = H / rows;
  for (let y = 0; y < rows; y++) { let x = (y % 2) * -64; while (x < W) { const bw = 100 + r() * 60; g.fillStyle = stoneShade(r, [214, 205, 190]); g.beginPath(); g.roundRect(x + 3, y * rh + 3, bw - 6, rh - 6, 6); g.fill();
    const gr = g.createLinearGradient(0, y * rh, 0, y * rh + rh); gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = gr; g.fill(); x += bw; } }
  speckle(g, W, H, r, 9000);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (TEX.block = t);
}
// sân lát đá quanh đài phun nước: các vòng tròn đồng tâm, mỗi vòng chia nhiều phiến đá
export function pavingTex() {
  if (TEX.pave) return TEX.pave;
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rnd(3), C = S / 2;
  g.fillStyle = '#8c8478'; g.fillRect(0, 0, S, S);
  const rings = 9, step = C / rings;
  for (let i = rings - 1; i >= 0; i--) {
    const r0 = i * step, r1 = (i + 1) * step - 3, n = Math.max(6, Math.round((2 * Math.PI * (r0 + r1) / 2) / 70)), off = r() * 6.28;
    for (let k = 0; k < n; k++) { const a0 = off + (k / n) * 6.283 + 0.012, a1 = off + ((k + 1) / n) * 6.283 - 0.012; g.beginPath(); g.arc(C, C, r1, a0, a1); g.arc(C, C, Math.max(r0 + 3, 0), a1, a0, true); g.closePath();
      g.fillStyle = i % 3 === 2 ? stoneShade(r, [176, 160, 140]) : stoneShade(r, [222, 214, 200]); g.fill(); }
  }
  g.fillStyle = '#d9cfbf'; g.beginPath(); g.arc(C, C, step * 0.9, 0, 6.283); g.fill();
  speckle(g, S, S, r, 26000);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (TEX.pave = t);
}
export function pavingMat() { return new THREE.MeshStandardMaterial({ map: pavingTex(), roughness: 0.9 }); }
export function makeFountain() {
  const g = new THREE.Group();
  const bt = blockTex(); const t1 = bt.clone(); t1.repeat.set(14, 1.5); t1.needsUpdate = true; const t2 = bt.clone(); t2.repeat.set(4, 2); t2.needsUpdate = true;
  const stone = new THREE.MeshStandardMaterial({ map: t1, roughness: 0.8 }), stone2 = new THREE.MeshStandardMaterial({ map: t2, color: '#e8e0d2', roughness: 0.8 });
  const lathe = (pts, m, segs = 48) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segs), m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  lathe([[0, 0], [2.75, 0], [2.8, 0.08], [2.8, 0.62], [2.62, 0.72], [2.45, 0.7], [2.42, 0.2], [0, 0.2]], stone); // bồn dưới, có gờ
  lathe([[0, 0.2], [0.42, 0.2], [0.36, 0.6], [0.3, 1.3], [0.34, 1.55], [0.2, 1.62], [0, 1.62]], stone2, 24); // trụ
  lathe([[0, 1.55], [0.3, 1.5], [1.15, 1.72], [1.25, 1.86], [1.15, 1.9], [0.25, 1.74], [0, 1.76]], stone); // bát giữa
  lathe([[0, 1.85], [0.16, 1.85], [0.12, 2.5], [0.2, 2.62], [0.08, 2.72], [0, 2.75]], stone2, 20); // trụ trên
  lathe([[0, 2.55], [0.15, 2.52], [0.55, 2.66], [0.6, 2.75], [0.12, 2.68], [0, 2.7]], stone); // bát trên
  // mặt nước gợn sóng
  const mkWater = (r, y) => { const geo = new THREE.CircleGeometry(r, 48, 0, Math.PI * 2); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#2f8fb8', roughness: 0.06, metalness: 0.1, transmission: 0, transparent: true, opacity: 0.85, clearcoat: 1, clearcoatRoughness: 0.05 })); m.position.y = y; g.add(m); geo.userData.base = geo.attributes.position.array.slice(); return m; };
  const w1 = mkWater(2.43, 0.58), w2 = mkWater(1.12, 1.84);
  // tia nước: hạt bay theo đường parabol
  const tex = glowTex([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(210,240,255,0.75)'], [1, 'rgba(190,230,255,0)']]);
  const N = 900, pos = new Float32Array(N * 3), st = [];
  for (let i = 0; i < N; i++) st.push({ t: Math.random() * 1.5, k: i % 9 });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: tex, size: 0.11, transparent: true, opacity: 0.85, depthWrite: false, color: '#e6f7ff' })); pts.frustumCulled = false; g.add(pts);
  // tia giữa phun thẳng lên; 8 tia vòng cung từ bát giữa xuống bồn dưới
  const launch = (s) => { if (s.k === 0) { s.o = [0, 2.75, 0]; const a = Math.random() * 6.28, sp = Math.random() * 0.35; s.v = [Math.cos(a) * sp, 4.2 + Math.random() * 0.5, Math.sin(a) * sp]; } else { const a = (s.k - 1) / 8 * Math.PI * 2; s.o = [Math.cos(a) * 1.2, 1.88, Math.sin(a) * 1.2]; const sp = 1.45 + Math.random() * 0.15; s.v = [Math.cos(a) * sp, 1.6 + Math.random() * 0.15, Math.sin(a) * sp]; } s.t = 0; };
  st.forEach((s) => { launch(s); s.t = Math.random() * 1.4; });
  const rings = []; for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.6; r.userData.t = i / 4; g.add(r); rings.push(r); }
  const ripple = (m, t, a) => { const p = m.geometry.attributes.position, b = m.geometry.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], d = Math.hypot(x, z); p.array[i * 3 + 1] = Math.sin(d * 7 - t * 5) * a * Math.min(1, d) + Math.sin(x * 3 + t * 2) * a * 0.4; } p.needsUpdate = true; m.geometry.computeVertexNormals(); };
  let acc = 0;
  const update = (dt, t) => {
    for (let i = 0; i < N; i++) { const s = st[i]; s.t += dt; const x = s.o[0] + s.v[0] * s.t, y = s.o[1] + s.v[1] * s.t - 4.9 * s.t * s.t, z = s.o[2] + s.v[2] * s.t; if ((y < 0.6 && Math.hypot(x, z) < 2.4) || (s.k === 0 && s.t > 0.5 && y < 1.9 && Math.hypot(x, z) < 1.1)) { launch(s); } pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
    pg.attributes.position.needsUpdate = true;
    for (const r of rings) { r.userData.t = (r.userData.t + dt * 0.5) % 1; const k = r.userData.t; r.scale.setScalar(0.3 + k * 2.2); r.material.opacity = (1 - k) * 0.25; }
    acc += dt; if (acc > 0.05) { acc = 0; ripple(w1, t, 0.025); ripple(w2, t * 1.3, 0.02); }
  };
  return { group: g, update };
}
