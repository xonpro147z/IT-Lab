// Hình khối của nhân vật: khối bo mềm, tay chân thon, tóc tạo lọn, khuôn mặt vẽ nét cao. avatar.js ghép các phần này lại.
// Hệ toạ độ đầu: tâm (0,0,0), nửa rộng ~0.41, mặt nhìn về +z.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
const low = () => !!globalThis.THL_LOW;

// khối "siêu ellipsoid": n = 2 là hình cầu, n lớn dần thành hộp bo góc. Giữ 6 nhóm vật liệu và UV như BoxGeometry.
export function soft(w, h, d, n = 4.5, seg = low() ? 4 : 7, warp) {
  const g = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg), p = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = (Math.abs(v.x) ** n + Math.abs(v.y) ** n + Math.abs(v.z) ** n) ** (-1 / n); v.multiplyScalar(k);
    const e = n - 1; N.setXYZ(i, ...new THREE.Vector3(Math.sign(v.x) * Math.abs(v.x) ** e / H[0], Math.sign(v.y) * Math.abs(v.y) ** e / H[1], Math.sign(v.z) * Math.abs(v.z) ** e / H[2]).normalize().toArray());
    v.set(v.x * H[0], v.y * H[1], v.z * H[2]); if (warp) warp(v); p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
// ống tay / ống quần: đi từ y = 0 xuống -len, bán kính r0 → r1, hai đầu bo tròn
export function limb(r0, r1, len, bulge = 0) {
  const pts = [], A = 5, M = 6;
  for (let i = 0; i <= A; i++) { const a = (i / A) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, Math.sin(a) * r0), Math.cos(a) * r0 * 0.75)); }
  for (let i = 1; i <= M; i++) { const t = i / M; pts.push(new THREE.Vector2(r0 + (r1 - r0) * t + Math.sin(t * Math.PI) * bulge, -len * t)); }
  pts.push(new THREE.Vector2(r1 * 0.86, -len - 0.02), new THREE.Vector2(0.0001, -len - 0.015));
  return new THREE.LatheGeometry(pts.reverse(), low() ? 10 : 18);
}

// ---------- tóc ----------
const HX = 0.42, HY = 0.4, HZ = 0.41;
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function finish(pos, col, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// mảng tóc ôm đầu: mỗi "lọn" phồng ở giữa và nhọn dần ở đuôi. fr/sd/bk = cao độ chân tóc phía trước/bên/sau.
function shell({ fr = 0.19, sd = -0.12, bk = -0.26, k = 15, zig = 0.09, vol = 0.05, top = 0.05, sw = 0.25, wave = 0, flare = 0, deep = 1 }) {
  const U = low() ? 60 : 132, V = low() ? 14 : 30, pos = [], col = [], idx = [];
  for (let i = 0; i <= U; i++) {
    const az = (i / U) * Math.PI * 2 - Math.PI, a = Math.abs(az) / Math.PI;
    const wz = az + 0.16 * Math.sin(3 * az + 1.3) * Math.sin(a * Math.PI) + 0.05 * Math.sin(7 * az), q = (((wz * k) / (Math.PI * 2)) % 1 + 1) % 1, c = Math.sin(q * Math.PI) ** 0.7; // 0 = khe giữa hai lọn, 1 = giữa lọn
    const base = a < 0.36 ? mix(fr, sd, ss(0.2, 0.36, a)) : mix(sd, bk, ss(0.36, 0.52, a)), z1 = zig * (a < 0.3 ? 1 : 0.8) * (0.75 + 0.5 * Math.abs(Math.sin(wz * 5.7))), end = base - z1 * (c - 0.5);
    for (let j = 0; j <= V + 2; j++) {
      const t = Math.min(1, j / V), tuck = Math.max(0, j - V) * 0.5; // hai vòng cuối cuộn vào trong để chân tóc có độ dày
      const lim = end > -0.31 ? end : -0.05, cut = Math.max(end, lim), th = Math.acos(Math.max(-0.999, Math.min(0.999, cut / (HY + vol)))), f = end < lim ? Math.max(0.35, 1 - (-0.05 - end) * 0.55) : 1; // phần buông dài chiếm số vòng còn lại
      let y, rr, drop = 0; if (t <= f) { const T = (t / f) * th; y = Math.cos(T); rr = Math.sin(T); } else { drop = ((t - f) / (1 - f)) * (-0.05 - end); y = Math.cos(th); rr = Math.sin(th); }
      const sa = az + sw * t * t * (a < 0.4 ? 1 : 0.4), n = 2.35, dx = Math.sin(sa) * rr, dz = Math.cos(sa) * rr, m = (Math.abs(dx) ** n + Math.abs(y) ** n + Math.abs(dz) ** n) ** (-1 / n);
      const ridge = deep * 0.055 * (c - 0.55) * ss(0.12, 0.75, t), thick = vol + ridge + top * Math.max(0, y) ** 2 - tuck * 0.09, tip = drop > 0 ? 1 - 0.25 * ss(0.75, 1, t) + flare * drop : 1;
      const wv = wave * Math.sin(drop * 11 + q * 2 + Math.round(wz * k / 6.283)) * Math.min(1, drop * 3);
      pos.push(dx * m * (HX + thick + wv) * tip, y * m * (HY + thick) - drop, dz * m * (HZ + thick + wv * 0.6) * tip);
      const s = mix(0.5, 1, c) * mix(0.82, 1.08, t) + 0.3 * Math.exp(-(((t - 0.36 - 0.04 * Math.sin(wz * 9)) / 0.07) ** 2)) * c - tuck * 0.35; col.push(s, s, s);
      if (i < U && j < V + 2) { const o = i * (V + 3) + j; idx.push(o, o + 1, o + V + 3, o + 1, o + V + 4, o + V + 3); }
    }
  }
  return finish(pos, col, idx);
}
// một lọn tóc rời chạy theo đường cong, đầu nhọn; flat = độ dẹt
function lock(pts, r, { flat = 0.65, tip = 0.04, root = 0.55, sg = low() ? 7 : 12, rs = low() ? 6 : 9, kn = 0 } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), F = cv.computeFrenetFrames(sg, false), pos = [], col = [], idx = [];
  for (let i = 0; i <= sg; i++) {
    const t = i / sg, c = cv.getPointAt(t), w = (i === 0 || i === sg ? 0.02 : 1) * r * mix(root, 1, ss(0, 0.35, t)) * mix(tip, 1, (1 - ss(0.45, 1, t)) ** 0.8) * (1 + kn * Math.abs(Math.sin(t * Math.PI * 4.5)) - kn * 0.6);
    for (let j = 0; j <= rs; j++) { const a = (j / rs) * Math.PI * 2, x = Math.cos(a) * w, y = Math.sin(a) * w * flat; pos.push(c.x + F.normals[i].x * x + F.binormals[i].x * y, c.y + F.normals[i].y * x + F.binormals[i].y * y, c.z + F.normals[i].z * x + F.binormals[i].z * y);
      const s = mix(0.72, 1.08, t) + 0.16 * Math.sin(a * 3) + 0.22 * Math.exp(-(((t - 0.4) / 0.12) ** 2)); col.push(s, s, s); if (i < sg && j < rs) { const o = i * (rs + 1) + j; idx.push(o, o + 1, o + rs + 1, o + 1, o + rs + 2, o + rs + 1); } }
  }
  const g = finish(pos, col, idx); // Frenet có thể lật chiều: bảo đảm pháp tuyến hướng ra ngoài
  const n = g.attributes.normal, mid = Math.floor(sg / 2), o = mid * (rs + 1), cc = cv.getPointAt(mid / sg), d = (pos[o * 3] - cc.x) * n.getX(o) + (pos[o * 3 + 1] - cc.y) * n.getY(o) + (pos[o * 3 + 2] - cc.z) * n.getZ(o);
  if (d < 0) { const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } g.computeVertexNormals(); }
  return g;
}
const ball = (x, y, z, r, sq = 1) => { const g = new THREE.SphereGeometry(r, low() ? 10 : 18, low() ? 8 : 14); g.deleteAttribute('uv'); const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), e = p.getY(i) / r, tw = Math.sin(a * 6 + e * 5), k = 1 + 0.05 * tw; p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * sq + y, p.getZ(i) * k + z); const s = 0.86 + 0.16 * tw + 0.2 * Math.max(0, e); c.push(s, s, s); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const both = (f) => [...f(-1), ...f(1)];
const tail = (x, y, z, dx, len, r = 0.13, o) => [lock([[x, y, z], [x + dx * 0.7, y + 0.03, z - 0.13], [x + dx, y - len * 0.45, z - 0.17], [x + dx * 0.75, y - len, z - 0.08]], r, { flat: 0.8, tip: 0.12, ...o }), lock([[x, y, z], [x + dx * 0.5 + 0.03, y - 0.02, z - 0.1], [x + dx * 0.8 + 0.05, y - len * 0.4, z - 0.09], [x + dx * 0.5, y - len * 0.85, z - 0.02]], r * 0.75, { tip: 0.1, ...o })];
// tóc xoăn: lọn tròn rải đều trên mặt cầu (xoắn Fibonacci), chừa khuôn mặt
const curls = (n, R, cy, r, yMin) => { const o = []; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), x = Math.sin(a) * q * R, z = Math.cos(a) * q * R - 0.04, Y = cy + y * R; if (Y < yMin || (z > 0.12 && Y < 0.2 && Math.abs(x) < 0.4)) continue; o.push(ball(x, Y, z, r * (0.85 + 0.35 * ((i * 7) % 5) / 4))); } return o; };
// cánh lông vũ: 3 lớp lông xếp chồng, xoè từ khớp vai ra (dùng chung khung với các cánh phẳng nên giữ nguyên hoạ tiết và nhịp vỗ)
export function featherWing() {
  const parts = [], quill = (bx, by, ang, len, w, z, sh) => {
    const g = new THREE.PlaneGeometry(1, 1, 8, 4), q = g.attributes.position, c = [], ca = Math.cos(ang), sa = Math.sin(ang);
    for (let i = 0; i < q.count; i++) { const t = q.getX(i) + 0.5, e = q.getY(i), ww = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) ** 0.5, x = t * len, y = e * ww - 0.1 * len * t * t; q.setXYZ(i, bx + ca * x - sa * y, by + sa * x + ca * y, z + 0.035 * (1 - 4 * e * e) - 0.07 * t * t); const k = sh * (0.74 + 0.26 * t + 0.1 * (1 - Math.abs(e) * 2)); c.push(k, k, k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); parts.push(g); };
  const arm = (t) => [1.02 * t, 0.52 * Math.sin(t * 2.2)];
  for (const [n, L0, L1, w, z, sh] of [[13, 0.5, 0.95, 0.19, 0, 1], [11, 0.34, 0.6, 0.17, 0.045, 0.94], [9, 0.2, 0.34, 0.14, 0.09, 1.06]]) for (let i = 0; i < n; i++) { const t = i / (n - 1), [x, y] = arm(t); quill(x, y, mix(-1.75, 0.42, t ** 1.25), mix(L0, L1, t ** 0.8), w, z - t * 0.01, sh); }
  return mergeGeometries(parts);
}
// áo choàng: vải rủ, xoè và gợn nếp dần xuống gấu
export function capeGeo() { const g = new THREE.PlaneGeometry(1, 1.5, 40, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / 1.5, x = p.getX(i); p.setXYZ(i, x * mix(0.62, 1.2, t ** 0.8), p.getY(i), 0.16 * Math.cos(x * Math.PI) * -1 + 0.14 + 0.045 * t * Math.sin(x * 34) - 0.12 * t); } g.computeVertexNormals(); return g; }
const STYLE = {
  short: () => [shell({ k: 17, top: 0.03 })],
  spiky: () => [shell({ k: 15, zig: 0.12, vol: 0.04 }), ...[[0, 0.2, 0.3], [-0.2, 0.16, 0.24], [0.2, 0.16, 0.24], [-0.1, 0, 0.36], [0.13, -0.02, 0.36], [-0.28, -0.06, 0.24], [0.29, -0.06, 0.24], [0, -0.2, 0.3], [-0.18, -0.25, 0.22], [0.18, -0.25, 0.22]].map(([x, z, h]) => lock([[x * 0.8, 0.28, z * 0.8], [x, 0.44, z + 0.03], [x * 1.45, 0.42 + h * 0.85, z * 1.2 + 0.1]], 0.13, { root: 0.95, flat: 0.8 }))],
  side: () => [shell({ k: 14, fr: 0.21, zig: 0.1, sw: 0.5, vol: 0.06, top: 0.05 })],
  bob: () => [shell({ k: 20, fr: 0.16, sd: -0.42, bk: -0.44, zig: 0.05, vol: 0.075, flare: 0.12, sw: 0.1 })],
  long: () => [shell({ k: 20, fr: 0.17, sd: -0.62, bk: -1.0, zig: 0.12, vol: 0.07, sw: 0.12, wave: 0.012 })],
  wavy: () => [shell({ k: 16, fr: 0.15, sd: -0.6, bk: -0.98, zig: 0.12, vol: 0.08, sw: 0.3, wave: 0.045, flare: 0.12 })],
  hime: () => [shell({ k: 24, fr: 0.1, sd: -0.38, bk: -1.08, zig: 0.015, vol: 0.06, sw: 0, deep: 0.6 })],
  pony: () => [shell({ k: 18, fr: 0.16, sd: 0, bk: -0.2, zig: 0.07, vol: 0.045 }), ...tail(0, 0.26, -0.42, 0, 0.72, 0.15)],
  highpony: () => [shell({ k: 18, fr: 0.16, sd: 0, bk: -0.2, zig: 0.07, vol: 0.045 }), ...tail(0, 0.5, -0.24, 0, 0.95, 0.16).map((g) => g.translate(0, 0, -0.03))],
  sidepony: () => [shell({ k: 18, fr: 0.16, sd: 0, bk: -0.2, zig: 0.08, vol: 0.045, sw: 0.5 }), lock([[0.36, 0.22, -0.16], [0.56, 0.24, -0.16], [0.6, -0.1, -0.1], [0.5, -0.55, 0]], 0.15, { flat: 0.8, tip: 0.1 })],
  buns: () => [shell({ k: 18, fr: 0.15, sd: -0.1, bk: -0.2, zig: 0.07 }), ...both((s) => [ball(0.32 * s, 0.42, -0.08, 0.17, 0.95)])],
  spacebuns: () => [shell({ k: 18, fr: 0.15, sd: -0.28, bk: -0.22, zig: 0.08 }), ...both((s) => [ball(0.29 * s, 0.47, -0.02, 0.19)])],
  manbun: () => [shell({ k: 20, fr: 0.27, sd: 0.02, bk: -0.18, zig: 0.03, vol: 0.035, sw: 0 }), ball(0, 0.42, -0.28, 0.16)],
  twintail: () => [shell({ k: 18, fr: 0.17, sd: -0.14, bk: -0.2, zig: 0.08 }), ...both((s) => [lock([[0.36 * s, 0.24, -0.12], [0.58 * s, 0.26, -0.14], [0.62 * s, -0.16, -0.12], [0.5 * s, -0.78, -0.04]], 0.16, { flat: 0.8, tip: 0.1 }), lock([[0.38 * s, 0.22, -0.14], [0.5 * s, 0.12, -0.24], [0.52 * s, -0.2, -0.2], [0.44 * s, -0.6, -0.14]], 0.11)])],
  braid: () => [shell({ k: 18, fr: 0.16, sd: -0.04, bk: -0.22, zig: 0.07 }), lock([[0, 0.05, -0.4], [0, -0.15, -0.52], [0, -0.55, -0.5], [0, -1.05, -0.4]], 0.15, { kn: 0.32, sg: 30, flat: 0.8, tip: 0.25 })],
  longbraids: () => [shell({ k: 18, fr: 0.15, sd: -0.12, bk: -0.2, zig: 0.06 }), ...both((s) => [lock([[0.36 * s, 0, -0.08], [0.5 * s, -0.12, -0.02], [0.5 * s, -0.6, 0.1], [0.42 * s, -1.2, 0.16]], 0.13, { kn: 0.32, sg: 34, flat: 0.85, tip: 0.25 })])],
  curly: () => [shell({ k: 12, fr: 0.24, sd: 0, bk: -0.25, zig: 0.05 }), ...curls(110, 0.46, 0.1, 0.095, -0.28)],
  afro: () => [shell({ k: 12, fr: 0.25, sd: 0.05, bk: -0.2, vol: 0.1 }), ...curls(120, 0.58, 0.14, 0.125, -0.22)],
  undercut: () => [shell({ k: 26, fr: 0.27, sd: 0.02, bk: -0.12, zig: 0.01, vol: 0.012, deep: 0.25 }), ...[-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => lock([[x, 0.38, 0.32], [x * 1.05, 0.5 + (i % 2) * 0.03, 0.18], [x * 1.1, 0.48, -0.12], [x, 0.28, -0.38]], 0.11, { root: 0.85, flat: 0.75, tip: 0.05 }))],
  quiff: () => [shell({ k: 20, fr: 0.27, sd: 0, bk: -0.2, zig: 0.03, vol: 0.035 }), ...[-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => lock([[x, 0.3, 0.3], [x * 1.05, 0.46, 0.4], [x * 1.12, 0.57 + (i % 2) * 0.04, 0.22], [x, 0.42, -0.16]], 0.11, { root: 0.9, flat: 0.75, tip: 0.05 }))],
  pixie: () => [shell({ k: 16, fr: 0.2, sd: -0.14, bk: -0.2, zig: 0.12, sw: 0.4, vol: 0.05 })],
  buzz: () => [shell({ k: 40, fr: 0.24, sd: 0.02, bk: -0.18, zig: 0.005, vol: 0.014, deep: 0.12 })],
  mohawk: () => [shell({ k: 40, fr: 0.25, sd: 0.04, bk: -0.16, zig: 0.005, vol: 0.01, deep: 0.12 }), ...[0.3, 0.17, 0.03, -0.11, -0.25, -0.37].map((z, i) => lock([[0, 0.3 - Math.max(0, -z - 0.2) * 1.2, z * 0.95], [0, 0.5 - Math.max(0, -z - 0.15), z * 1.1], [0, 0.78 - Math.max(0, -z - 0.1) * 0.9, z * 1.35 - 0.04]], 0.12, { root: 1, flat: 0.8, tip: 0.05 }))],
  rocker: () => [shell({ k: 15, fr: 0.19, sd: -0.45, bk: -0.72, zig: 0.16, vol: 0.075, sw: 0.25, flare: 0.1 }), ...[-0.24, -0.08, 0.09, 0.25].map((x, i) => lock([[x * 0.8, 0.3, -0.02], [x, 0.46, 0], [x * 1.7, 0.66 - (i % 2) * 0.05, -0.08]], 0.13, { root: 0.95 }))],
};
const HG = new Map();
export function hairGeo(id, hatted) {
  const k = id + (hatted ? '+' : ''); if (HG.has(k)) return HG.get(k);
  // đội mũ trùm: chỉ giữ mảng tóc ôm đầu + phần buông xuống, bỏ lọn dựng trên đỉnh
  const parts = (STYLE[id] || STYLE.short)(), keep = hatted ? parts.filter((g, i) => { if (!i) return true; g.computeBoundingBox(); return g.boundingBox.max.y < 0.36; }) : parts;
  const g = mergeGeometries(keep); g.translate(0, 0.42, 0); if (hatted) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.8) p.setY(i, 0.8); }
  HG.set(k, g); return g;
}
export const sharedHair = () => HG.values();

// ---------- khuôn mặt (toạ độ 64×64, vẽ ở 512×512) ----------
export function drawFace(g, face, skin, shut) {
  const INK = '#2a1c1a'; g.save(); g.scale(g.canvas.width / 64, g.canvas.width / 64); g.fillStyle = skin; g.fillRect(0, 0, 64, 64); g.lineCap = g.lineJoin = 'round';
  const el = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  const curve = (w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); p.length === 6 ? g.quadraticCurveTo(...p.slice(2)) : g.bezierCurveTo(...p.slice(2)); g.stroke(); };
  const cheeks = () => { for (const x of [13, 51]) { const r = g.createRadialGradient(x, 41, 0, x, 41, 7.5); r.addColorStop(0, 'rgba(255,92,104,.42)'); r.addColorStop(1, 'rgba(255,92,104,0)'); g.fillStyle = r; g.fillRect(x - 8, 33, 16, 16); } };
  const brow = (s, up = 0, tilt = 0) => curve(1.7, 'rgba(52,32,26,.8)', 32 + s * 6.2, 20 - up + tilt, 32 + s * 10.5, 17 - up, 32 + s * 15.6, 19.6 - up - tilt * 0.4);
  const closed = (s, happy) => { const x = 32 + s * 11; curve(1.9, INK, x - 5, 31, x, happy ? 25.5 : 35, x + 5, 31); if (!happy) curve(1.1, INK, x + s * 4, 32.6, x + s * 5.4, 33.4, x + s * 6.4, 33); };
  const eye = (s, k = 1, cut = 0) => {
    if (shut) return closed(s, false); const x = 32 + s * 11, y = 30.5;
    g.save(); g.beginPath(); g.ellipse(x, y, 5.1 * k, 7 * k, 0, 0, 7); g.clip(); g.fillStyle = '#fffdfb'; g.fillRect(x - 8, y - 9, 16, 18);
    const gr = g.createLinearGradient(0, y - 6, 0, y + 7); gr.addColorStop(0, '#24130f'); gr.addColorStop(0.5, '#4d2a1c'); gr.addColorStop(1, '#b3754a'); el(x - s * 0.5, y + 0.5, 4.25 * k, 6.2 * k, gr); el(x - s * 0.5, y + 0.2, 2 * k, 3.1 * k, '#140a08');
    g.fillStyle = 'rgba(60,40,60,.22)'; g.fillRect(x - 8, y - 9, 16, 4.2); if (cut) { g.fillStyle = skin; g.fillRect(x - 8, y - 9, 16, cut + 2); } g.restore();
    el(x + 1.3, y - 2.7 + cut * 0.5, 1.65 * k, 2 * k, '#fff'); el(x - 1.7, y + 3, 0.85, 1, 'rgba(255,255,255,.85)');
    const ty = y - 6.4 * k + cut; curve(2, INK, x - s * 4.9, ty + 2.6, x - s * 1, ty - 2, x + s * 5.4, ty + 2.6); curve(1.2, INK, x + s * 5, ty + 2.2, x + s * 6, ty + 1.7, x + s * 6.6, ty + 0.8); // mí trên và đuôi mi
  };
  const eyes = (k, cut) => { eye(-1, k, cut); eye(1, k, cut); };
  const smile = (w = 5.4) => curve(1.7, '#7a2f2a', 32 - w, 42.6, 32, 47.4, 32 + w, 42.6);
  const open = (w, h) => { g.save(); g.beginPath(); g.moveTo(32 - w, 41.4); g.quadraticCurveTo(32, 43, 32 + w, 41.4); g.bezierCurveTo(32 + w, 41.4 + h * 1.3, 32 - w, 41.4 + h * 1.3, 32 - w, 41.4); g.closePath(); g.fillStyle = '#7d2230'; g.fill(); g.clip(); el(32, 41.6 + h, w * 0.7, h * 0.45, '#ff7f8a'); g.fillStyle = '#fff'; g.fillRect(32 - w, 40, w * 2, 3.7); g.restore(); };
  const nose = () => { el(32, 37.6, 1.5, 0.95, 'rgba(190,84,66,.38)'); };
  const shape = (x, y, r, c, n) => { g.fillStyle = c; g.beginPath(); if (n) for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } else { g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y, x - r * 0.9, y - r * 1.2, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.9, y - r * 1.2, x + r * 1.6, y, x, y + r); } g.closePath(); g.fill(); };
  if (face === 'robot') { g.fillStyle = '#17232b'; g.beginPath(); g.roundRect(6, 18, 52, 32, 9); g.fill(); g.shadowColor = '#40e0d0'; g.shadowBlur = 18; g.fillStyle = '#5ff5e6'; for (const x of [15, 37]) { g.beginPath(); g.roundRect(x, shut ? 30 : 26, 12, shut ? 2 : 8, shut ? 1 : 3); g.fill(); } g.beginPath(); g.roundRect(23, 41, 18, 2.6, 1.3); g.fill(); g.restore(); return; }
  if (face === 'cool') { eyes(1, 3.4); brow(-1, -1, 1.8); brow(1, -1, 1.8); curve(1.8, '#7a2f2a', 27, 44.4, 33, 45.8, 38, 42.4); }
  else if (face === 'grin') { eyes(); brow(-1, 1); brow(1, 1); open(6.4, 6.4); cheeks(); }
  else if (face === 'wink') { eye(-1); closed(1, true); brow(-1, 1.4); brow(1, 0); open(4.8, 5); cheeks(); }
  else if (face === 'wow') { eyes(1.1); brow(-1, 3); brow(1, 3); el(32, 45, 2.8, 3.8, '#7d2230'); el(32, 46.8, 1.7, 1.4, '#ff7f8a'); }
  else if (face === 'cat') { eyes(); brow(-1); brow(1); curve(1.6, '#7a2f2a', 25.8, 42, 29, 46.4, 32, 42.4); curve(1.6, '#7a2f2a', 32, 42.4, 35, 46.4, 38.2, 42); cheeks(); for (const s of [-1, 1]) for (const d of [0, 3]) curve(0.8, 'rgba(70,44,38,.55)', 32 + s * 19, 40 + d, 32 + s * 23, 39 + d * 1.3, 32 + s * 27, 38.6 + d * 1.6); }
  else if (face === 'sleepy') { closed(-1); closed(1); brow(-1, -1); brow(1, -1); el(32, 44, 2.2, 1.6, '#7d2230'); cheeks(); }
  else if (face === 'tongue') { eye(-1); closed(1, true); brow(-1, 1); brow(1, 0); open(5.6, 5.4); el(34, 48.4, 2.9, 3.4, '#ff7f8a'); curve(0.7, '#d84f60', 34, 46.4, 34.2, 48, 34, 49.6); cheeks(); }
  else if (face === 'star' || face === 'heart') { for (const s of [-1, 1]) { shape(32 + s * 11, 30.5, 7.6, face === 'star' ? '#ffb300' : '#ff2f62', face === 'star'); el(32 + s * 11 - 1.8, 28.2, 1.2, 1.5, 'rgba(255,255,255,.9)'); } brow(-1, 2); brow(1, 2); open(6, 6); cheeks(); }
  else if (face === 'focus') { eyes(1, 1.8); brow(-1, -2, 2.4); brow(1, -2, 2.4); curve(1.8, '#7a2f2a', 28, 44, 32, 43.2, 36, 44); }
  else { eyes(); brow(-1); brow(1); smile(); cheeks(); }
  nose(); g.restore();
}
export const BLINKS = ['smile', 'grin', 'wink', 'wow', 'cat', 'tongue', 'focus', 'cool', 'robot'];
