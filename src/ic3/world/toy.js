// Phong cách đồ chơi: thay hình lá (tấm ảnh lá) bằng khối tròn mịn, thay cỏ hoa bằng hình khối nhỏ, dừa và cây bo tròn.
// Tên mô hình, vị trí, cỡ chân đế giữ như bộ cũ nên bản đồ, vật cản, bản đồ 3D và sân kéo co không phải đổi.
import * as THREE from 'three';
import { env2, envGeo } from './envkit.js';

const C = (h) => new THREE.Color(h);
function gather(list) { // [[geometry, màu | null, matrix?]] → một hình có màu đỉnh
  let n = 0, k = 0; for (const [g] of list) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), I = n > 65535 ? new Uint32Array(k) : new Uint16Array(k), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, q = 0;
  for (const [g, c, m] of list) {
    const p = g.attributes.position, no = g.attributes.normal, gc = g.attributes.color, col = c && !gc ? C(c) : null; if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(P, (o + i) * 3); v.fromBufferAttribute(no, i); if (m) v.applyMatrix3(nm).normalize(); v.toArray(N, (o + i) * 3); if (col) col.toArray(K, (o + i) * 3); else v.fromBufferAttribute(gc, i).toArray(K, (o + i) * 3); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[q++] = g.index.getX(i) + o; else for (let i = 0; i < p.count; i++) I[q++] = i + o; o += p.count;
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(K, 3)); r.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); r.setIndex(new THREE.BufferAttribute(I, 1)); return r;
}
const T = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const cyl = (a, b, h, s, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open), ball = (r, d) => new THREE.SphereGeometry(r, ...[[6, 4], [7, 5], [11, 7]][d]);

// gom các tấm lá gần nhau thành khối tròn; cell: cỡ ô gom (mét)
function puffs(geo, cell, grow, dark, light, detail) {
  const p = geo.attributes.position, ix = geo.index, M = new Map(), v = new THREE.Vector3(), a = new THREE.Vector3(), n = ix ? ix.count : p.count; let y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < n; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(a.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k)); v.divideScalar(3); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); const key = [v.x, v.y, v.z].map((t) => Math.round(t / cell)).join(); const c = M.get(key) || [0, 0, 0, 0]; c[0] += v.x; c[1] += v.y; c[2] += v.z; c[3]++; M.set(key, c); }
  const D = C(dark), H = C(light), keep = [];
  for (const c of [...M.values()].sort((x, y) => y[3] - x[3])) { v.set(c[0], c[1], c[2]).divideScalar(c[3]); if (!keep.some((q) => q.distanceTo(v) < cell * 0.62)) keep.push(v.clone()); }
  return gather(keep.map((c) => leafBall(c, cell * grow * (0.88 + 0.24 * Math.abs(Math.sin(c.x * 7 + c.z * 3))), D, H, y0, y1, detail)));
}
function leafBall(c, r, D, H, y0, y1, detail) { // sáng dần lên ngọn
  if (env2()) return leafClump(c, r, D, H, y0, y1);
  const g = ball(r, detail), p = g.attributes.position, K = new Float32Array(p.count * 3), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const t = 0.3 * ((c.y - y0) / Math.max(0.5, y1 - y0)) + 0.35 + (p.getY(i) / r) * 0.42; q.copy(D).lerp(H, Math.max(0, Math.min(1, t))).toArray(K, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return [g, null, T(c.x, c.y, c.z)];
}

function leafClump(c, r, D, H, y0, y1) { // môi trường mới: cụm lá dựng trong Blender, vẫn nhuộm theo bảng màu và độ cao
  const s = envGeo(Math.abs(Math.sin(c.x * 3 + c.z)) < 0.5 ? 'cum0' : 'cum1', globalThis.THL_LOW ? 1 : 0), g = new THREE.BufferGeometry(), p = s.attributes.position.clone(), n = p.count, N = new Float32Array(n * 3), K = new Float32Array(n * 3), q = new THREE.Color(), a = s.attributes.normal, b = s.attributes.color;
  for (let i = 0; i < n; i++) { p.setXYZ(i, p.getX(i) * r, p.getY(i) * r * 0.92, p.getZ(i) * r); N.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); const L = b.getY(i) ** 2, t = 0.24 * ((c.y - y0) / Math.max(0.5, y1 - y0)) + L * 1.05 + 0.02; q.copy(D).lerp(H, Math.max(0, Math.min(1, t))).multiplyScalar(0.62 + L * 0.7).toArray(K, i * 3); }
  g.setAttribute('position', p); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(s.index); return [g, null, new THREE.Matrix4().makeRotationY(c.x * 5 + c.z * 3).setPosition(c.x, c.y, c.z)];
}
const LEAF = ['#4fa04a', '#a4dc6a'];
function toyTrees(D) { // ba dáng cây: tán bốn khối, thông kẹo, tán tròn
  const d = C(LEAF[0]), l = C(LEAF[1]), tr = (h, r) => gather([[cyl(r * 0.72, r, h, 9), '#a9714a', T(0, h / 2 - 0.2, 0)]]), B = (list) => gather(list.map(([x, y, z, r], i) => leafBall(new THREE.Vector3(x, y, z), r, d, l, 1.8, 6, i ? 1 : D)));
  const cone = (y, r, h) => { const g = new THREE.LatheGeometry([[0, h], [r * 0.24, h * 0.83], [r * 0.62, h * 0.42], [r * 0.95, h * 0.1], [r, 0], [r * 0.86, -h * 0.1], [0, -h * 0.05]].map((q) => new THREE.Vector2(...q)).reverse(), 14), p = g.attributes.position, K = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) q.copy(d).lerp(l, Math.max(0, Math.min(1, 0.15 + (p.getY(i) / h) * 0.6 + y * 0.05))).toArray(K, i * 3); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return [g, null, T(0, y, 0)]; };
  return {
    tree0: [tr(2.6, 0.34), B([[0, 3.5, 0, 1.75], [1.15, 2.95, 0.4, 1.15], [-1.1, 3.05, -0.35, 1.2], [0.1, 4.75, 0.1, 1.2]])],
    tree1: [tr(1.7, 0.3), gather([cone(1.35, 1.95, 2.3), cone(2.75, 1.6, 2.1), cone(4.05, 1.2, 2)])],
    tree2: [tr(2.7, 0.3), B([[0, 4.1, 0, 1.75], [1.2, 3.35, 0.7, 1.1], [-1.15, 3.4, 0.5, 1.15], [0.1, 3.3, -1.2, 1.1]])],
    bush0: [null, B([[-0.45, 0.35, 0, 0.75], [0.45, 0.3, 0.15, 0.65], [0.05, 0.62, -0.1, 0.6]])] };
}
function palm(h, lean) {
  const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(lean * 0.2, h * 0.55, 0), new THREE.Vector3(lean, h, 0)), L = [], leaf = [], d = C('#3f9e54'), l = C('#a6e070');
  for (let i = 0; i < 9; i++) { const t = i / 8, p = c.getPoint(t); L.push([cyl(0.2 - t * 0.05, 0.26 - t * 0.05, h / 8 + 0.12, 9), i % 2 ? '#c99a62' : '#b98650', T(p.x, p.y, p.z)]); }
  for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1, 7, 7), p = g.attributes.position, K = new Float32Array(p.count * 3), q = new THREE.Color(); for (let k = 0; k < p.count; k++) { const t = (p.getZ(k) + 1) / 2; p.setXYZ(k, p.getX(k) * 0.42 * Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) ** 0.6, p.getY(k) * 0.09 + Math.sin(t * 2.6) * 0.62 - t * t * 1.25, t * 2.7); q.copy(d).lerp(l, t * 0.8).toArray(K, k * 3); } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); leaf.push([g, null, T(lean, h, 0, (i / 8) * 6.283, i % 2 ? 0.12 : -0.06)]); }
  for (let i = 0; i < 3; i++) L.push([ball(0.2, 1), '#8a5a35', T(lean + Math.cos(i * 2.1) * 0.26, h - 0.18, Math.sin(i * 2.1) * 0.26)]); return [gather(L), gather(leaf)];
}
// hoa năm cánh; cánh trắng để nhuộm màu theo từng bông
const flower = () => gather([...[0, 1, 2, 3, 4].map((i) => [new THREE.ConeGeometry(0.155, 0.07, 6, 1, true), '#ffffff', T(Math.cos(i * 1.2566) * 0.16, 0.5, Math.sin(i * 1.2566) * 0.16)]), [new THREE.ConeGeometry(0.1, 0.08, 6, 1, true), '#ffd84a', T(0, 0.55, 0)], [cyl(0.03, 0.035, 0.5, 3, true), '#5fb14f', T(0, 0.24, 0)]]);
export function tuft() { // khóm cỏ ba lá mập: ngọn sáng, gốc hoà vào nền
  const g = gather([[-0.18, 0, 0.42, 0.4], [0.16, 0.06, -0.4, 0.46], [0, -0.14, 0.04, 0.56]].map(([x, z, r, h]) => [new THREE.ConeGeometry(0.12, h, 4, 1, true).translate(0, h / 2, 0), '#a5de68', T(x, 0, z, 0, z * 2, -r)])), n = g.attributes.normal, y = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) { n.setXYZ(i, 0, 1, 0); const k = 0.72 + 0.5 * Math.min(0.6, Math.max(0, y.getY(i))); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return g;
}

// M: { toy, leaf, petal }. Thay phần lá, cỏ, hoa của mọi mô hình trong KIT; cây, dừa, bụi, hoa thay hẳn
export function toyKit(KIT, M, low) {
  const D = low ? 1 : 2, trees = toyTrees(D), done = new Set();
  for (const [name, list] of KIT) KIT.set(name, list.flatMap(([g, m]) => {
    if (m.name === 'leaf') { const big = name === 'banyan'; return [[puffs(g, big ? 2.7 : /^karst|terrace/.test(name) ? 2.5 : /study|stage|tower|mill|garage/.test(name) ? 1.3 : 0.95, big ? 0.82 : 0.66, ...LEAF, big ? D : 1), M.leaf]]; }
    if (m.name === 'flower') return [[puffs(g, 0.45, 0.42, '#ff86a8', '#ffd0dc', 1), M.leaf]];
    if (m.name === 'grass') return [];
    const c = g.attributes.color; if (c && !done.has(g) && !['ring', 'turtle', 'eye', 'glow', 'pool'].includes(m.name)) { done.add(g); const K = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], hi = Math.max(...v, 0.05); for (let k = 0; k < 3; k++) K[i * 3 + k] = (v[k] / hi) ** 0.5 * (0.62 + 0.38 * Math.min(1, hi)); } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); } // bớt vệt tối giả cũ: nhựa sáng đều
    return [[g, m]];
  }));
  for (const k in trees) KIT.set(k, [trees[k][0] && [trees[k][0], M.toy], [trees[k][1], M.leaf]].filter(Boolean));
  [palm(6.4, 1), palm(5.2, -1.1)].forEach((p, i) => KIT.set('palm' + i, [[p[0], M.toy], [p[1], M.leaf]])); KIT.set('flower', [[flower(), M.petal]]);
}
