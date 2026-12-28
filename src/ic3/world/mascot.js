// IT Island – nhân vật thú bông: đầu to, thân quả trứng, tay dài, lông mềm. Mỗi loài chỉ là bảng màu + tai, sừng, mõm, đuôi.
// Cùng bộ khớp với nhân vật người (hông y=0.9, vai, cổ) nên đi, nhảy, lái xe, đội mũ, đeo cánh đều dùng chung.
import * as THREE from 'three';
import { mergeColored } from './perf.js';

const C = (h) => new THREE.Color(h), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// đốm tròn mềm trên mặt cầu đơn vị: 1 ở tâm, 0 ngoài bán kính r; đối xứng trái phải nếu cx > 0
const spot = (n, cx, cy, r, sx = 1, sy = 1, tilt = 0) => { if (n.z < 0) return 0; const x = Math.abs(n.x) - cx, y = n.y - cy, c = Math.cos(tilt), s = Math.sin(tilt); return 1 - sm(r * 0.78, r * 1.12, Math.hypot((x * c + y * s) / sx, (-x * s + y * c) / sy)); };
const stripes = (n, f, w) => sm(1 - w, 1 - w * 0.55, Math.sin(n.y * f + Math.abs(n.x) * 1.6));
const belly = (n) => (n.z > 0 ? 1 - sm(0.56, 0.74, Math.hypot(n.x, (n.y + 0.06) * 0.74)) : 0);

// base: lông chính, tummy: bụng, limb: [tay, chân], tip: đầu tay/chân, head(n, mix): tô thêm lên đầu, body(n, mix): lên thân
export const MASCOTS = {
  panda: { n: 'Gấu trúc', base: '#f7f1e6', limb: ['#2b2a35', '#2b2a35'], ear: ['round', '#2b2a35', '#4a4452'], pad: '#e58f86', tail: ['stub', '#f7f1e6'], head: (n, m) => m('#2b2a35', spot(n, 0.4, 0.0, 0.29, 0.92, 1.2, -0.6)), body: (n, m) => m('#2b2a35', sm(0.5, 0.66, n.y) * 0.96) },
  fox: { n: 'Cáo cam', base: '#e8772e', tummy: '#fbeedd', tip: '#5a2f22', ear: ['tri', '#e8772e', '#fbe3cf', '#4a2a22'], muzzle: '#fbf1e4', tail: ['bush', '#e8772e', '#fdf3e6'], head: (n, m) => m('#fbf1e4', sm(-0.02, -0.26, n.y - Math.abs(n.x) * 0.45 + 0.06) * sm(-0.1, 0.25, n.z)) },
  rabbit: { n: 'Thỏ tuyết', base: '#fbf4f1', tummy: '#ffffff', ear: ['long', '#fbf4f1', '#f4aeb0'], pad: '#f0a0a0', nose: '#ee8f96', tail: ['puff', '#ffffff'], blush: '#f8b9b4' },
  cat: { n: 'Mèo mướp', base: '#e9b06a', tummy: '#fff3df', tip: '#fff3df', ear: ['tri', '#e9b06a', '#f7c3b2'], muzzle: '#fff3df', nose: '#e07f7f', tail: ['long', '#e9b06a', '#c17f3b'], head: (n, m) => { m('#bf7a35', n.y > 0.42 ? sm(0.72, 0.86, Math.cos(n.x * 17)) * sm(0.42, 0.55, n.y) * sm(-0.5, 0, n.z) : 0); m('#bf7a35', Math.abs(n.x) > 0.66 ? stripes(n, 15, 0.5) * sm(0.66, 0.78, Math.abs(n.x)) * (1 - sm(0.2, 0.4, n.y)) : 0); }, body: (n, m) => m('#bf7a35', stripes(n, 13, 0.55) * sm(0.55, 0.8, Math.abs(n.x) + (n.z < 0 ? 0.6 : 0))), whisk: '#8b6a4a' },
  dog: { n: 'Cún vàng', base: '#f1c886', tummy: '#fff6e6', tip: '#fff6e6', ear: ['flop', '#b97a3f', '#b97a3f'], muzzle: '#fff6e6', tail: ['curl', '#f1c886', '#fff6e6'], head: (n, m) => m('#fff6e6', (1 - sm(0.1, 0.17, Math.abs(n.x))) * sm(0, 0.3, n.z)) , collar: '#d8413a' },
  bear: { n: 'Gấu nâu', base: '#a9683c', tummy: '#d9a26c', ear: ['round', '#a9683c', '#d9a26c'], muzzle: '#e7bd8d', pad: '#d9a26c', tail: ['stub', '#a9683c'] },
  tiger: { n: 'Hổ con', base: '#f39a32', tummy: '#fff4e2', ear: ['round', '#f39a32', '#fff1e0'], muzzle: '#fff4e2', nose: '#d9706c', tail: ['long', '#f39a32', '#3b2a25'], stripe: '#3b2a25', head: (n, m) => { m('#3b2a25', sm(0.5, 0.58, n.y) * sm(0.45, 0.6, Math.sin(n.y * 26 + 0.8)) * (1 - sm(0.22, 0.34, Math.abs(n.x))) * sm(0, 0.3, n.z)); m('#3b2a25', sm(0.74, 0.82, Math.abs(n.x)) * sm(0.3, 0.6, Math.sin(n.y * 13 + 1))); }, body: (n, m) => m('#3b2a25', stripes(n, 12, 0.6) * sm(0.6, 0.78, Math.abs(n.x) + (n.z < 0 ? 0.6 : 0))), whisk: '#5b4334' },
  buffalo: { n: 'Trâu con', base: '#6f6a72', tummy: '#8d868c', tip: '#3c3940', ear: ['side', '#6f6a72', '#d99c98'], muzzle: '#b9a9a6', nostril: 1, horn: ['curve', '#e9dcc4', '#8a7b66'], tail: ['tuft', '#6f6a72', '#33303a'], body: (n, m) => m('#e6dcd0', (1 - sm(0.06, 0.12, Math.abs(n.y - 0.6 - n.x * n.x * 0.35))) * sm(0, 0.3, n.z)) },
  saola: { n: 'Sao la', base: '#8a5230', tummy: '#c08a58', tip: '#2f211c', ear: ['side', '#8a5230', '#e8b9a4'], muzzle: '#5c3724', horn: ['spear', '#3a2c27', '#6d5548'], tail: ['tuft', '#8a5230', '#fff6ea'], head: (n, m) => { m('#fff6ea', spot(n, 0.36, 0.34, 0.12, 1.4, 0.45, -0.3)); m('#fff6ea', spot(n, 0.62, -0.18, 0.13, 0.7, 1.3, 0.4)); } },
  langur: { n: 'Voọc chà vá', base: '#8f949c', tummy: '#a9adb3', limb: ['#f4f1ec', '#9b3f2c'], tip: '#2a2830', ear: ['none'], tail: ['long', '#ffffff', '#ffffff'], face: '#f0b27a', head: (n, m) => { m('#ffffff', spot(n, 0, -0.12, 0.62, 1.12, 0.92)); m('#f2b780', spot(n, 0, -0.02, 0.45, 1.12, 0.86)); m('#2a2830', sm(0.5, 0.6, n.y)); }, body: (n, m) => m('#c9502f', (1 - sm(0.05, 0.11, Math.abs(n.y - 0.66 + (n.z > 0 ? (1 - n.x * n.x) * 0.1 : 0))))) },
  penguin: { n: 'Cánh cụt', base: '#35507a', tummy: '#ffffff', limb: ['#35507a', '#f4a63a'], ear: ['none'], beak: '#f4a63a', tail: ['stub', '#35507a'], crest: '#35507a', blush: '#f9b8ae', head: (n, m) => m('#ffffff', Math.max(spot(n, 0.27, 0.02, 0.36, 1, 1.1), spot(n, 0, -0.34, 0.45, 1.25, 0.8))) },
  pig: { n: 'Heo con', base: '#f6b9ae', tummy: '#fbd3c9', tip: '#c97f76', ear: ['fold', '#f6b9ae', '#ee958c'], snout: '#ee9d93', tail: ['pig', '#ee9d93'], blush: '#f08d88' },
};

// ---------- hình khối ----------
// mặt cầu nắn: shape(n, v) sửa đỉnh v theo hướng n; paint(n, mix) tô màu từng đỉnh
// len(n): độ dài lông tại chỗ đó (0..1), ghi vào độ dài pháp tuyến
function ball(seg, rx, ry, rz, base, paint, shape, len) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.72)), p = g.attributes.position, col = new Float32Array(p.count * 3), n = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color(), b = C(base), memo = {};
  const mix = (h, k) => { if (k > 0) c.lerp(memo[h] || (memo[h] = C(h)), Math.min(1, k)); };
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i); v.set(n.x * rx, n.y * ry, n.z * rz); if (shape) shape(n, v); p.setXYZ(i, v.x, v.y, v.z);
    c.copy(b); if (paint) paint(n, mix); c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  // đường nối ở kinh tuyến 0: lấy chung pháp tuyến hai mép cho khỏi lộ vệt
  const nm = g.attributes.normal, w = seg, h = Math.round(seg * 0.72); for (let y = 0; y <= h; y++) { const a = y * (w + 1), z = a + w; n.fromBufferAttribute(nm, a).add(v.fromBufferAttribute(nm, z)).normalize(); nm.setXYZ(a, n.x, n.y, n.z); nm.setXYZ(z, n.x, n.y, n.z); }
  if (len) { const o = new THREE.SphereGeometry(1, seg, h).attributes.position; for (let i = 0; i < o.count; i++) { n.fromBufferAttribute(o, i); const k = Math.max(0.02, len(n)); nm.setXYZ(i, nm.getX(i) * k, nm.getY(i) * k, nm.getZ(i) * k); } }
  return g;
}
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => [g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)), null];
function solid(g, h) { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(h); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const tube = (pts, r, h, r1 = r) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, 1, 8), p = g.attributes.position, path = g.parameters.path, v = new THREE.Vector3(), o = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 9) / 14; path.getPointAt(t, o); v.fromBufferAttribute(p, i).sub(o).multiplyScalar(r + (r1 - r) * t).add(o); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return solid(g, h); };
const eggX = (y) => 1 + 0.1 * Math.max(0, -y) + 0.3 * Math.max(0, -y) ** 3 - 0.24 * Math.max(0, y) ** 1.6; // thân quả trứng: hông rộng, vai thon
const BODY = { rx: 0.59, ry: 0.79, rz: 0.5, y: 1.12 };

const NAKED = () => 0;
function headGeo(S, d) {
  const l = [], hard = [], H = 0.42, big = Math.round(64 * d), mid = Math.round(26 * d), small = Math.round(16 * d);
  l.push(at(ball(big, 0.63, 0.51, 0.53, S.base, (n, m) => { if (S.head) S.head(n, m); if (S.blush) m(S.blush, spot(n, 0.6, -0.26, 0.17) * 0.75); }, (n, v) => { v.x *= 1 + 0.07 * Math.max(0, -n.y); v.y *= n.y < 0 ? 0.92 : 1; }, (n) => (n.z < 0 ? 1 : sm(0.12, 0.34, Math.hypot(Math.abs(n.x) - 0.36, n.y - 0.04)) * sm(0.1, 0.42, Math.hypot(n.x, n.y + 0.24)))), 0, H, 0));
  if (S.muzzle) l.push(at(ball(mid, S.nostril ? 0.3 : 0.2, S.nostril ? 0.17 : 0.13, 0.13, S.muzzle, null, null, (n) => 0.45 * sm(0.75, 0.2, n.z)), 0, 0.27, 0.47));
  if (S.snout) { hard.push(at(ball(mid, 0.17, 0.125, 0.1, S.snout), 0, 0.33, 0.51)); for (const s of [-1, 1]) hard.push(at(ball(8, 0.024, 0.036, 0.02, '#a5524c'), 0.055 * s, 0.335, 0.605)); }
  if (S.nostril) for (const s of [-1, 1]) hard.push(at(ball(8, 0.032, 0.024, 0.02, '#4b4146'), 0.1 * s, 0.31, 0.575));
  if (S.beak) hard.push(at(ball(mid, 0.13, 0.06, 0.15, S.beak, null, (n, v) => { v.x *= 1 - 0.45 * Math.max(0, n.z); }), 0, 0.33, 0.53));
  if (!S.snout && !S.nostril && !S.beak) hard.push(at(ball(small, 0.052, 0.036, 0.034, S.nose || '#3a2b2b'), 0, S.muzzle ? 0.35 : 0.33, S.muzzle ? 0.578 : 0.522));
  if (!S.beak && !S.nostril) { const z = S.muzzle ? 0.583 : S.snout ? 0.485 : 0.515, y = S.snout ? 0.19 : S.muzzle ? 0.265 : 0.25; for (const s of [-1, 1]) hard.push(at(tube([[0, 0.02, 0], [0.03 * s, -0.008, 0], [0.07 * s, 0.012, -0.016]], 0.0085, '#6b3f3a'), 0, y, z)); }
  if (S.whisk) for (const s of [-1, 1]) for (const k of [-1, 1]) hard.push(at(tube([[0, 0, 0], [0.12 * s, 0.015 * k, -0.03], [0.22 * s, 0.045 * k, -0.09]], 0.005, S.whisk, 0.002), 0.2 * s, 0.27 + 0.03 * k, 0.5));
  const [ek, ec, ei, et] = S.ear;
  for (const s of [-1, 1]) {
    const inner = (n, m) => m(ei, n.z > 0 ? 1 - sm(0.5, 0.72, Math.hypot(n.x, n.y)) : 0);
    if (ek === 'round') l.push(at(ball(mid, 0.17, 0.17, 0.085, ec, inner), 0.4 * s, 0.83, 0, -0.1, 0, -0.35 * s));
    if (ek === 'tri') l.push(at(ball(mid, 0.18, 0.25, 0.08, ec, (n, m) => { inner({ x: n.x, y: n.y * 0.8 + 0.12, z: n.z }, m); if (et) m(et, sm(0.42, 0.62, n.y)); }, (n, v) => { v.x *= n.y > 0 ? 1 - 0.85 * n.y ** 1.1 : 1; }), 0.36 * s, 0.88, 0, -0.08, 0, -0.32 * s));
    if (ek === 'long') l.push(at(ball(mid, 0.115, 0.36, 0.065, ec, inner), 0.21 * s, 1.17, -0.03, -0.12, 0, -0.14 * s));
    if (ek === 'flop') l.push(at(ball(mid, 0.14, 0.27, 0.07, ec, null, (n, v) => { v.x *= 1 - 0.25 * n.y; }), 0.58 * s, 0.52, 0.02, 0, 0.35 * s, 0.32 * s));
    if (ek === 'fold') l.push(at(ball(mid, 0.17, 0.18, 0.055, ec, inner, (n, v) => { v.x *= n.y > 0 ? 1 - 0.6 * n.y : 1; v.z += Math.max(0, n.y) * 0.13; }), 0.38 * s, 0.86, 0.08, 0.35, 0, -0.45 * s));
    if (ek === 'side') l.push(at(ball(mid, 0.21, 0.1, 0.06, ec, (n, m) => m(ei, n.z > 0 ? 1 - sm(0.4, 0.62, Math.hypot(n.x * 0.9, n.y)) : 0), (n, v) => { v.y *= n.x * s > 0 ? 1 - 0.6 * Math.abs(n.x) : 1; }), 0.66 * s, 0.55, -0.02, 0, 0, -0.25 * s));
    if (S.horn && S.horn[0] === 'curve') hard.push(at(tube([[0, 0, 0], [0.2 * s, 0.08, -0.02], [0.33 * s, 0.24, -0.06], [0.27 * s, 0.42, -0.1]], 0.085, S.horn[1], 0.018), 0.32 * s, 0.8, 0));
    if (S.horn && S.horn[0] === 'spear') hard.push(at(tube([[0, 0, 0], [0.03 * s, 0.25, -0.05], [0.08 * s, 0.6, -0.17]], 0.045, S.horn[1], 0.012), 0.16 * s, 0.86, 0));
  }
  if (S.crest) for (const [a, h] of [[-0.35, 0.13], [0, 0.18], [0.35, 0.13]]) l.push(at(ball(small, 0.035, h, 0.035, S.crest), a * 0.16, 0.96, 0, -0.3, 0, -a));
  if (S.collar) { hard.push(at(solid(new THREE.TorusGeometry(0.39, 0.045, 8, 32).rotateX(Math.PI / 2), S.collar), 0, -0.09, 0)); hard.push(at(ball(12, 0.07, 0.07, 0.05, '#f2c230'), 0, -0.17, 0.4)); }
  for (const s of [-1, 1]) { hard.push(at(ball(18, 0.074, 0.092, 0.045, '#17120f'), 0.235 * s, 0.445, 0.487, 0, 0.4 * s)); hard.push(at(ball(8, 0.025, 0.029, 0.013, '#ffffff'), 0.235 * s - 0.006, 0.484, 0.531)); hard.push(at(ball(6, 0.012, 0.013, 0.008, '#cfd6e2'), 0.235 * s + 0.026, 0.41, 0.528)); }
  return [mergeColored(THREE, l), mergeColored(THREE, hard)];
}
function bodyGeo(S, d) {
  const l = [], mid = Math.round(24 * d);
  l.push(at(ball(Math.round(48 * d), BODY.rx, BODY.ry, BODY.rz, S.base, (n, m) => { if (S.tummy) m(S.tummy, belly(n)); if (S.body) S.body(n, m); }, (n, v) => { v.x *= eggX(n.y); v.z *= eggX(n.y); }), 0, BODY.y, 0));
  const [k, c, c2] = S.tail || [];
  if (k === 'stub' || k === 'puff') { const r = k === 'puff' ? 0.17 : 0.11; l.push(at(ball(mid, r, r, r, c), 0, 0.72, -0.5)); }
  if (k === 'bush') l.push(at(ball(mid, 0.18, 0.44, 0.18, c, (n, m) => m(c2, sm(0.35, 0.55, n.y)), (n, v) => { const w = n.y > 0 ? 1 - 0.3 * n.y : 1 + 0.55 * n.y; v.x *= w; v.z *= w; }), 0.05, 0.9, -0.76, -0.62));
  if (k === 'long') { l.push(at(tube([[0, 0, 0], [0.03, -0.02, -0.25], [0.1, 0.22, -0.42], [0.06, 0.5, -0.4]], 0.062, c, 0.055), 0, 0.68, -0.44)); l.push(at(ball(mid, 0.075, 0.12, 0.075, c2), 0.06, 1.2, -0.84)); }
  if (k === 'curl') l.push(at(tube([[0, 0, 0], [0, 0.16, -0.16], [0.05, 0.36, -0.08], [0.08, 0.3, 0.08]], 0.095, c, 0.06), 0, 0.82, -0.5));
  if (k === 'pig') l.push(at(tube([[0, 0, 0], [0.07, 0.05, -0.06], [0, 0.11, -0.1], [-0.06, 0.05, -0.13], [0, 0, -0.18]], 0.026, c, 0.016), 0, 0.78, -0.47));
  if (k === 'tuft') { l.push(at(tube([[0, 0, 0], [0.02, -0.12, -0.12], [0.02, -0.36, -0.15]], 0.034, c, 0.026), 0, 0.82, -0.46)); l.push(at(ball(mid, 0.06, 0.13, 0.06, c2), 0.02, 0.38, -0.61)); }
  return mergeColored(THREE, l);
}
const armGeo = (S, d, s) => mergeColored(THREE, [
  at(ball(Math.round(26 * d), 0.2, 0.53, 0.2, (S.limb || [])[0] || S.base, (n, m) => { if (S.tip) m(S.tip, sm(-0.52, -0.68, n.y)); if (S.pad) m(S.pad, spot({ x: n.x, y: n.y, z: n.z }, 0, -0.72, 0.24, 1.5, 0.7)); if (S.stripe) m(S.stripe, sm(0.35, 0.6, Math.sin(n.y * 11)) * (n.y > -0.75 && n.y < 0.6 ? 1 : 0)); }, (n, v) => { const w = 0.72 + 0.4 * sm(0.75, -0.75, n.y); v.x *= w; v.z *= w; }), 0.13 * s, -0.46, 0, 0, 0, 0.26 * s),
]);
const legGeo = (S, d, s) => mergeColored(THREE, [
  at(ball(Math.round(24 * d), 0.235, 0.42, 0.25, (S.limb || [])[1] || S.base, (n, m) => { if (S.tip && !S.limb) m(S.tip, sm(-0.45, -0.6, n.y)); }, (n, v) => { v.y = Math.max(v.y, -0.33); if (n.y < 0) v.z += 0.06 * -n.y; }), 0.045 * s, -0.46, 0),
]);

// ---------- lông ----------
const NOISE = `
float fh(vec3 p){ p=fract(p*0.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float fn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const SHELLS = 9;
// shell: các lớp vỏ mỏng xếp chồng, lớp càng ngoài càng thưa → ra sợi lông thật ở mép người
function furMat(shell) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vFp;${shell ? 'varying float vFh; varying float vFl;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFp = position;${shell ? `\nvFh = (float(gl_InstanceID) + 1.) / ${SHELLS}.; vFl = length(normal); transformed += normal * vFh * .04; transformed.y -= vFh * vFh * vFl * .012;` : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFp;${shell ? 'varying float vFh; varying float vFl;' : ''}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${shell ? 'float fz = fn(vFp * vec3(120., 78., 120.)); if (vFl < .12 || fz < .2 + vFh * .62) discard; diffuseColor.rgb *= .84 + .24 * vFh;' : 'diffuseColor.rgb *= .93 + .12 * fn(vFp * vec3(60., 22., 60.));'}`)
      .replace('#include <opaque_fragment>', 'float fr = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.4); outgoingLight += (fr * 1.15 + .06) * reflectedLight.indirectDiffuse * vec3(1.05, 1., .96);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'fur' + !!shell; return m;
}
let FUR = null, SHELL = null, HARD = null; const GEOS = new Map();
const geos = (id, d) => { const k = id + d; if (!GEOS.has(k)) { const S = MASCOTS[id], [head, face] = headGeo(S, d); GEOS.set(k, { head, face, body: bodyGeo(S, d), arm: [armGeo(S, d, -1), armGeo(S, d, 1)], leg: [legGeo(S, d, -1), legGeo(S, d, 1)] }); } return GEOS.get(k); };
export const mascotGeos = () => [...GEOS.values()].flatMap((g) => [g.head, g.face, g.body, ...g.arm, ...g.leg]);
// dựng thân, đầu, tay, chân vào nhóm body; fur = lông sợi (chỉ dùng cho nhân vật của em, thẻ người chơi, tủ đồ)
export function buildMascot(id, body, fur) {
  const g = geos(id, fur ? 1 : 0.62), lo = fur ? geos(id, 0.62) : {}; FUR = FUR || furMat(false); HARD = HARD || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 });
  const put = (geo, p, shell) => { const m = new THREE.Mesh(geo, FUR); m.userData.keep = true; m.castShadow = true; p.add(m);
    if (fur) { SHELL = SHELL || furMat(true); const f = new THREE.InstancedMesh(shell, SHELL, SHELLS), I = new THREE.Matrix4(); for (let i = 0; i < SHELLS; i++) f.setMatrixAt(i, I); f.userData.keep = f.userData.noShadow = true; f.frustumCulled = false; f.receiveShadow = true; p.add(f); } return m; };
  const mk = (x, y, k = 1) => { const n = new THREE.Group(); n.position.set(x, y, 0); n.scale.setScalar(k); body.add(n); return n; };
  put(g.body, body, lo.body);
  const legs = [-1, 1].map((s, i) => { const h = mk(0.2 * s, 0.9); put(g.leg[i], h, fur && lo.leg[i]); return h; });
  const arms = [-1, 1].map((s, i) => { const h = mk(0.4 * s, 1.66, 0.92); put(g.arm[i], h, fur && lo.arm[i]); return h; });
  const neck = mk(0, 1.82, 1.1), head = put(g.head, neck, lo.head), face = new THREE.Mesh(g.face, HARD); face.userData.keep = true; neck.add(face);
  return { legs, arms, neck, head };
}
// áo mặc ngoài lông: ôm theo thân quả trứng, hoạ tiết in ở mặt trước
export function shirtGeo() {
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0.95, 1.12), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = eggX(y) * 1.11; p.setXYZ(i, x * BODY.rx * k, y * BODY.ry * 1.02 + BODY.y, z * BODY.rz * k); uv.setXY(i, z > 0 ? 0.5 + x * 0.5 : x > 0 ? 0.985 : 0.015, (y + 0.48) / 1.06); }
  g.computeVertexNormals(); return g;
}
export const sleeveGeo = (s) => { const g = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, 1.45), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = (0.72 + 0.4 * sm(0.75, -0.75, y)) * 1.13; p.setXYZ(i, p.getX(i) * 0.2 * w, y * 0.55, p.getZ(i) * 0.2 * w); } g.rotateZ(0.26 * s).translate(0.13 * s, -0.46, 0); g.computeVertexNormals(); return g; };
