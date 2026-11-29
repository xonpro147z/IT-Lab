// Xe "thật" hơn: sơn bóng, bánh mâm nhiều chấu, đèn LED, thân bo tròn. Kiểu dáng lấy cảm hứng, không dùng tên/logo hãng.
import * as THREE from 'three';

const paint = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, metalness: o.matte ? 0.2 : 0.45, roughness: o.matte ? 0.62 : 0.28, clearcoat: o.matte ? 0 : 1, clearcoatRoughness: 0.08 });
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.1, ...o });
const BLK = M('#141618', { roughness: 0.75 }), TRIM = M('#22262a', { roughness: 0.4, metalness: 0.4 }), CHROME = M('#e8eef2', { metalness: 1, roughness: 0.12 });
const GLASS = new THREE.MeshPhysicalMaterial({ color: '#0d151c', metalness: 0.3, roughness: 0.04, transparent: true, opacity: 0.72, clearcoat: 1, depthWrite: false });
const LIGHT = M('#ffffff', { emissive: '#eaf4ff', emissiveIntensity: 1.6 }), TAIL = M('#ff1f3d', { emissive: '#e00024', emissiveIntensity: 1.2 }), AMBER = M('#ff8a1f', { emissive: '#ff6d00', emissiveIntensity: 0.8 });

function add(p, geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
const bx = (p, w, h, d, m, x, y, z, r = 0) => { const o = add(p, roundBox(w, h, d, r), m, x, y, z); return o; };
function roundBox(w, h, d, r) {
  if (!r) return new THREE.BoxGeometry(w, h, d);
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -(d - 0.06) / 2); return g;
}
// thân xe từ biên dạng hông (z,y) – điểm có thể là [z,y] hoặc ['q',cz,cy,z,y] (đường cong)
function side(p, pts, w, m, bev = 0.12) {
  const s = new THREE.Shape(); let first = true;
  for (const q of pts) { if (q[0] === 'q') s.quadraticCurveTo(q[1], q[2], q[3], q[4]); else if (first) { s.moveTo(q[0], q[1]); first = false; } else s.lineTo(q[0], q[1]); }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 4, curveSegments: 10 });
  geo.translate(0, 0, -(w - 2 * bev) / 2); geo.rotateY(-Math.PI / 2); geo.computeVertexNormals();
  return add(p, geo, m);
}
// bánh xe: lốp + mâm kim loại nhiều chấu + đĩa phanh + kẹp phanh
function wheel(p, wheels, r, w, x, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, r, z); p.add(g); g.userData.r = r;
  const sd = Math.sign(x) || 1;
  add(g, new THREE.CylinderGeometry(r, r, w, 28).rotateZ(Math.PI / 2), BLK);
  add(g, new THREE.TorusGeometry(r * 0.86, r * 0.1, 8, 28).rotateY(Math.PI / 2), BLK, sd * w * 0.42);
  const rimM = o.rim || M('#1b1d20', { metalness: 0.8, roughness: 0.3 });
  add(g, new THREE.CylinderGeometry(r * 0.72, r * 0.72, w * 0.7, 28).rotateZ(Math.PI / 2), M('#0a0b0c'), 0);
  add(g, new THREE.TorusGeometry(r * 0.7, r * 0.05, 6, 28).rotateY(Math.PI / 2), rimM, sd * w * 0.36);
  add(g, new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.03, 20).rotateZ(Math.PI / 2), M('#8a9096', { metalness: 0.9, roughness: 0.4 }), sd * w * 0.18);
  const n = o.spokes || 10;
  for (let i = 0; i < n; i++) { const s = add(g, new THREE.BoxGeometry(0.04, r * 0.62, i % 2 && n > 6 ? 0.05 : 0.08), rimM, sd * w * 0.34, 0, 0); s.geometry.translate(0, r * 0.33, 0); s.rotation.x = (i / n) * Math.PI * 2; s.rotation.z = sd * 0.12; }
  add(g, new THREE.CylinderGeometry(r * 0.13, r * 0.13, 0.06, 10).rotateZ(Math.PI / 2), rimM, sd * w * 0.38);
  wheels.push(g);
  if (o.caliper) bx(p, 0.08, r * 0.38, r * 0.3, M(o.caliper, { emissive: o.caliper, emissiveIntensity: 0.15 }), x - sd * w * 0.05, r + r * 0.32, z - r * 0.25, 0.03);
  return g;
}
function seats(p, y, z, sx = 0.4) { for (const x of [-sx, sx]) { bx(p, 0.5, 0.14, 0.55, TRIM, x, y, z, 0.05); bx(p, 0.48, 0.7, 0.14, TRIM, x, y + 0.36, z - 0.3, 0.06); } }
const mirror = (p, m, x, y, z) => { bx(p, 0.06, 0.04, 0.16, BLK, x * 0.93, y - 0.04, z); bx(p, 0.18, 0.14, 0.08, m, x * 1.06, y, z, 0.04); };
const arch = (p, x, z, r, w) => { const a = add(p, new THREE.TorusGeometry(r + 0.06, 0.07, 6, 16, Math.PI).rotateY(Math.PI / 2), BLK, x, r, z); a.scale.x = w; return a; };

export const RIDES2 = {
  // Mini SUV điện vuông vức, hai tông màu
  mini(p, col, wh) {
    const c = paint(col), L = 3.2, W = 1.66;
    side(p, [[-1.6, 0.3], [1.6, 0.3], [1.62, 0.95], ['q', 1.6, 1.02, 1.45, 1.03], [1.05, 1.08], [0.85, 1.75], [-1.45, 1.78], ['q', -1.6, 1.78, -1.62, 1.6], [-1.62, 0.5]], W, c, 0.1);
    side(p, [[0.98, 1.1], [0.8, 1.72], [-1.4, 1.74], [-1.52, 1.12]], W + 0.02, GLASS, 0.02);
    bx(p, W - 0.04, 0.07, 2.4, paint('#d7dbdf'), 0, 1.82, -0.3, 0.03); // nóc trắng
    for (const z of [0.1, -0.85]) bx(p, 0.03, 0.66, 0.08, BLK, W / 2 + 0.0, 1.42, z);
    bx(p, W + 0.06, 0.28, 3.28, BLK, 0, 0.42, 0, 0.1); // ốp nhựa đen dưới thân
    bx(p, 1.2, 0.34, 0.04, TRIM, 0, 0.82, 1.64, 0.05); // lưới tản nhiệt
    const v1 = bx(p, 0.7, 0.04, 0.03, LIGHT, -0.33, 0.93, 1.66); v1.rotation.z = -0.12; const v2 = bx(p, 0.7, 0.04, 0.03, LIGHT, 0.33, 0.93, 1.66); v2.rotation.z = 0.12;
    for (const s of [-1, 1]) { bx(p, 0.26, 0.16, 0.05, LIGHT, s * 0.6, 0.9, 1.64, 0.04); bx(p, 0.08, 0.36, 0.04, TAIL, s * 0.75, 1.2, -1.64); arch(p, s * W / 2, 1.0, 0.36, 1.2); arch(p, s * W / 2, -1.0, 0.36, 1.2); mirror(p, c, s * W / 2, 1.2, 0.95); }
    for (const [x, z] of [[-0.76, 1.0], [0.76, 1.0], [-0.76, -1.0], [0.76, -1.0]]) wheel(p, wh, 0.36, 0.26, x, z, { spokes: 6, rim: M('#202326', { metalness: 0.4 }) });
    seats(p, 0.6, 0.05); return { seat: 0.62, mode: 'sit' };
  },
  // SUV hạng sang hình hộp cổ điển
  box4(p, col, wh) {
    const c = paint(col), W = 1.98;
    side(p, [[-2.35, 0.42], [2.3, 0.42], [2.36, 1.32], [0.95, 1.36], [0.75, 2.12], [-2.3, 2.12], [-2.36, 1.3]], W, c, 0.06);
    side(p, [[0.88, 1.38], [0.72, 2.05], [-2.25, 2.05], [-2.28, 1.38]], W + 0.02, GLASS, 0.02);
    for (const z of [0.15, -0.95]) bx(p, 0.03, 0.66, 0.1, c, W / 2 + 0.01, 1.71, z);
    bx(p, W - 0.1, 0.04, 2.9, BLK, 0, 2.15, -0.7);
    bx(p, 1.0, 0.5, 0.06, TRIM, 0, 1.06, 2.36, 0.04); for (let i = -4; i <= 4; i++) bx(p, 0.035, 0.44, 0.05, CHROME, i * 0.11, 1.06, 2.39);
    bx(p, W + 0.06, 0.36, 0.25, BLK, 0, 0.58, 2.3, 0.08); bx(p, W + 0.06, 0.36, 0.25, BLK, 0, 0.58, -2.3, 0.08);
    for (const s of [-1, 1]) {
      add(p, new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20).rotateX(Math.PI / 2), TRIM, s * 0.75, 1.08, 2.36); add(p, new THREE.TorusGeometry(0.14, 0.025, 6, 20), LIGHT, s * 0.75, 1.08, 2.41); add(p, new THREE.CircleGeometry(0.09, 16), M('#cfe6ff', { emissive: '#bcd9ff', emissiveIntensity: 1 }), s * 0.75, 1.08, 2.405);
      bx(p, 0.12, 0.08, 0.1, AMBER, s * 0.86, 1.36, 2.2); bx(p, 0.1, 0.5, 0.05, TAIL, s * 0.85, 1.05, -2.36);
      bx(p, 0.25, 0.06, 3.0, TRIM, s * (W / 2 + 0.12), 0.5, 0, 0.03); // bậc lên xuống
      for (const z of [1.45, -1.45]) { const f = bx(p, 0.22, 0.12, 1.05, c, s * (W / 2 + 0.05), 1.0, z, 0.05); }
      for (const z of [-0.2, -0.35]) add(p, new THREE.CylinderGeometry(0.045, 0.045, 0.2, 10).rotateX(Math.PI / 2), CHROME, s * (W / 2 + 0.05), 0.5, z);
      mirror(p, c, s * W / 2, 1.55, 0.7);
    }
    for (const [x, z] of [[-0.86, 1.45], [0.86, 1.45], [-0.86, -1.45], [0.86, -1.45]]) wheel(p, wh, 0.46, 0.34, x, z, { spokes: 10 });
    seats(p, 0.8, 0); return { seat: 0.82, mode: 'sit' };
  },
  // Xe thể thao cổ điển lưng tròn
  retro(p, col, wh) {
    const c = paint(col), W = 1.78;
    side(p, [[-2.1, 0.32], [2.1, 0.32], [2.15, 0.6], ['q', 2.1, 0.86, 1.6, 0.92], [0.55, 1.0], ['q', 0.2, 1.42, -0.45, 1.42], ['q', -1.55, 1.38, -2.05, 0.82], [-2.12, 0.5]], W, c, 0.16);
    side(p, [[0.5, 1.02], ['q', 0.18, 1.36, -0.45, 1.37], ['q', -1.0, 1.35, -1.3, 1.1], [-0.9, 1.02]], W - 0.18, GLASS, 0.06);
    for (const s of [-1, 1]) {
      const f = add(p, new THREE.SphereGeometry(0.3, 16, 12), c, s * 0.6, 0.78, 1.58); f.scale.set(0.95, 0.75, 1.5);
      add(p, new THREE.CylinderGeometry(0.15, 0.15, 0.08, 20).rotateX(Math.PI / 2 - 0.25), CHROME, s * 0.6, 0.86, 1.96); add(p, new THREE.CircleGeometry(0.13, 18), LIGHT, s * 0.6, 0.87, 2.005).rotation.x = -0.25;
      bx(p, 0.3, 0.09, 0.06, AMBER, s * 0.5, 0.5, 2.15, 0.03); bx(p, 0.06, 0.08, 0.12, CHROME, s * 0.33, 0.62, 2.2);
      const rf = add(p, new THREE.SphereGeometry(0.36, 16, 12), c, s * 0.68, 0.72, -1.3); rf.scale.set(0.8, 0.7, 1.6);
      mirror(p, c, s * 0.82, 1.06, 0.55);
    }
    bx(p, W + 0.04, 0.1, 0.12, BLK, 0, 0.5, 2.16, 0.04); bx(p, W + 0.04, 0.1, 0.12, BLK, 0, 0.5, -2.16, 0.04);
    bx(p, 1.45, 0.08, 0.06, TAIL, 0, 0.82, -2.08); // dải đèn hậu
    bx(p, 1.35, 0.05, 0.5, c, 0, 1.12, -1.75, 0.03); for (const s of [-1, 1]) bx(p, 0.05, 0.16, 0.4, c, s * 0.62, 1.04, -1.75); // cánh gió đuôi cá voi
    for (const [x, z, w] of [[-0.78, 1.3, 0.26], [0.78, 1.3, 0.26], [-0.8, -1.25, 0.32], [0.8, -1.25, 0.32]]) wheel(p, wh, 0.34, w, x, z, { spokes: 5, rim: M('#c8cdd2', { metalness: 0.9, roughness: 0.25 }) });
    seats(p, 0.5, -0.05, 0.36); return { seat: 0.52, mode: 'sit' };
  },
  // Siêu xe sơn đen nhám, khe gió sâu, đèn LED mảnh
  hyper(p, col, wh) {
    const c = paint(col, { matte: true }), W = 2.0;
    side(p, [[-2.25, 0.25], [2.25, 0.22], [2.32, 0.42], ['q', 2.1, 0.66, 1.4, 0.78], [0.75, 0.86], ['q', 0.1, 1.24, -0.55, 1.22], ['q', -1.5, 1.08, -2.2, 0.9], [-2.28, 0.45]], W, c, 0.2);
    const cab = add(p, new THREE.SphereGeometry(0.75, 20, 14), GLASS, 0, 0.98, -0.15); cab.scale.set(0.95, 0.42, 1.55);
    for (const s of [-1, 1]) {
      const a = bx(p, 0.04, 0.03, 0.5, LIGHT, s * 0.68, 0.62, 1.95); a.rotation.y = s * 0.5; const b = bx(p, 0.04, 0.32, 0.03, LIGHT, s * 0.82, 0.48, 1.86); b.rotation.z = s * 0.25;
      bx(p, 0.12, 0.38, 0.9, BLK, s * (W / 2 + 0.02), 0.62, -0.55, 0.05); // khe gió hông
      const sl = bx(p, 0.03, 0.03, 0.5, LIGHT, s * (W / 2 + 0.03), 0.84, 0.15); sl.rotation.x = 0.25;
      const ld = bx(p, 0.5, 0.04, 0.05, TAIL, s * 0.55, 0.78, -2.27); ld.rotation.z = s * -0.18;
      mirror(p, c, s * 0.82, 1.0, 0.55);
    }
    bx(p, 1.9, 0.05, 0.35, BLK, 0, 0.22, 2.25, 0.02); bx(p, 1.2, 0.22, 0.05, BLK, 0, 0.42, 2.3, 0.04); // cản trước + lưới
    for (const s of [-1, 1]) bx(p, 0.32, 0.06, 0.7, BLK, s * 0.28, 0.78, 1.45, 0.03); // khe gió nắp ca-pô
    bx(p, 1.7, 0.3, 0.1, BLK, 0, 0.35, -2.28, 0.05); bx(p, 1.7, 0.04, 0.32, BLK, 0, 1.02, -2.05, 0.02);
    for (const [x, z, r] of [[-0.9, 1.35, 0.36], [0.9, 1.35, 0.36], [-0.92, -1.35, 0.38], [0.92, -1.35, 0.38]]) wheel(p, wh, r, 0.32, x, z, { spokes: 10, caliper: '#c79a3a' });
    seats(p, 0.38, -0.2, 0.36); return { seat: 0.42, mode: 'sit' };
  },
  // Siêu xe góc cạnh, đèn LED chữ Y
  blade(p, col, wh) {
    const c = paint(col), W = 2.06;
    side(p, [[-2.35, 0.25], [2.3, 0.22], [2.4, 0.4], [1.3, 0.78], [0.7, 0.85], [-0.05, 1.2], [-0.9, 1.2], [-2.3, 0.98], [-2.38, 0.42]], W, c, 0.08);
    side(p, [[0.62, 0.87], [-0.07, 1.17], [-0.85, 1.17], [-1.25, 1.03], [-0.4, 0.9]], W - 0.36, GLASS, 0.03);
    for (const s of [-1, 1]) {
      const y1 = bx(p, 0.04, 0.04, 0.45, LIGHT, s * 0.78, 0.6, 2.08); y1.rotation.y = s * 0.35; const y2 = bx(p, 0.04, 0.32, 0.04, LIGHT, s * 0.93, 0.48, 2.12); y2.rotation.z = s * 0.45; const y3 = bx(p, 0.04, 0.3, 0.04, LIGHT, s * 0.93, 0.72, 2.1); y3.rotation.z = s * -0.45;
      for (let i = 0; i < 3; i++) { const f = bx(p, 0.05, 0.5, 0.06, BLK, s * (W / 2 + 0.02), 0.62, -0.25 - i * 0.28); f.rotation.x = 0.35; } // mang gió
      const t = bx(p, 0.05, 0.05, 0.45, TAIL, s * 0.75, 0.74, -2.3); t.rotation.y = s * -0.4; const t2 = bx(p, 0.04, 0.28, 0.04, TAIL, s * 0.92, 0.62, -2.32); t2.rotation.z = s * 0.5;
      mirror(p, c, s * 0.9, 0.98, 0.45);
    }
    for (const x of [-0.45, 0.45]) { const k = bx(p, 0.6, 0.05, 0.9, BLK, x, 0.73, 1.35); k.rotation.z = x > 0 ? -0.08 : 0.08; }
    bx(p, 2.0, 0.06, 0.4, BLK, 0, 0.22, 2.3); bx(p, 1.8, 0.32, 0.25, BLK, 0, 0.4, -2.25, 0.04); for (let i = -3; i <= 3; i++) bx(p, 0.03, 0.3, 0.3, TRIM, i * 0.24, 0.38, -2.3);
    for (const s of [-1, 1]) add(p, new THREE.CylinderGeometry(0.07, 0.07, 0.15, 6).rotateX(Math.PI / 2), CHROME, s * 0.1, 0.9, -2.33);
    for (const [x, z, r] of [[-0.95, 1.4, 0.37], [0.95, 1.4, 0.37], [-0.96, -1.38, 0.39], [0.96, -1.38, 0.39]]) wheel(p, wh, r, 0.34, x, z, { spokes: 10, caliper: '#e0b33a' });
    seats(p, 0.38, -0.25, 0.38); return { seat: 0.42, mode: 'sit' };
  },
  // Mô tô thể thao: yếm che, kính chắn gió, mâm viền đỏ
  sport(p, col, wh) {
    const c = paint(col), red = M('#e53935', { emissive: '#b71c1c', emissiveIntensity: 0.3 });
    for (const z of [0.78, -0.72]) { const w = wheel(p, wh, 0.32, 0.18, 0, z, { spokes: 5, rim: M('#16181a', { metalness: 0.6 }) }); add(w, new THREE.TorusGeometry(0.25, 0.012, 4, 28).rotateY(Math.PI / 2), red, 0.095); add(w, new THREE.TorusGeometry(0.25, 0.012, 4, 28).rotateY(Math.PI / 2), red, -0.095); }
    side(p, [[0.95, 0.62], [0.75, 1.2], [0.45, 1.25], [0.2, 0.95], [-0.1, 0.5], [0.35, 0.35], [0.75, 0.4]], 0.5, c, 0.1); // yếm
    side(p, [[0.2, 0.95], [-0.25, 1.08], [-0.45, 0.98], [-0.2, 0.55], [0.05, 0.55]], 0.42, BLK, 0.08); // bình xăng
    side(p, [[-0.25, 0.98], [-0.8, 1.08], [-1.0, 1.15], [-0.95, 0.98], [-0.45, 0.85]], 0.3, c, 0.07); // đuôi
    bx(p, 0.3, 0.07, 0.42, M('#1a1a1a', { roughness: 0.9 }), 0, 1.05, -0.5, 0.03);
    const sc = bx(p, 0.4, 0.3, 0.03, GLASS, 0, 1.33, 0.62); sc.rotation.x = -0.75;
    for (const s of [-1, 1]) { const l = bx(p, 0.1, 0.03, 0.03, LIGHT, s * 0.1, 1.05, 0.95); l.rotation.z = s * 0.4; mirror(p, BLK, s * 0.28, 1.25, 0.55); bx(p, 0.03, 0.66, 0.05, CHROME, s * 0.08, 0.68, 0.72).rotation.x = 0.35; bx(p, 0.03, 0.05, 0.3, AMBER, s * 0.27, 0.95, 0.4); }
    bx(p, 0.55, 0.04, 0.04, BLK, 0, 1.12, 0.48); bx(p, 0.12, 0.05, 0.04, TAIL, 0, 1.1, -1.0);
    bx(p, 0.3, 0.3, 0.4, M('#9aa0a6', { metalness: 0.8 }), 0, 0.52, 0.05, 0.05); add(p, new THREE.CylinderGeometry(0.06, 0.06, 0.55, 10).rotateX(Math.PI / 2 - 0.3), CHROME, 0.16, 0.5, -0.4);
    return { seat: 1.06, mode: 'sitHigh' };
  },
  // Xe tay ga cổ điển bo tròn, yên nâu, đèn tròn mạ crôm
  vespa(p, col, wh) {
    const c = paint(col);
    for (const z of [0.62, -0.58]) wheel(p, wh, 0.27, 0.14, 0, z, { spokes: 6, rim: M('#1b1c1e', { metalness: 0.5 }) });
    side(p, [[0.75, 0.45], ['q', 0.85, 0.9, 0.62, 1.3], [0.5, 1.32], ['q', 0.55, 0.8, 0.35, 0.42]], 0.46, c, 0.12); // ống cổ + che chân
    bx(p, 0.4, 0.05, 0.6, M('#5d6166', { roughness: 0.8 }), 0, 0.38, 0.05, 0.03); // sàn để chân
    side(p, [[-0.25, 0.4], ['q', -0.2, 0.88, -0.45, 0.9], [-0.98, 0.88], ['q', -1.05, 0.55, -0.7, 0.42]], 0.5, c, 0.15); // thân sau
    bx(p, 0.38, 0.12, 0.78, M('#6b3e26', { roughness: 0.6 }), 0, 0.98, -0.55, 0.06);
    add(p, new THREE.TorusGeometry(0.3, 0.015, 6, 20, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI / 2), CHROME, 0, 0.96, -0.62);
    const fd = side(p, [[0.75, 0.5], ['q', 0.6, 0.72, 0.38, 0.55], [0.5, 0.5], ['q', 0.62, 0.62, 0.72, 0.45]], 0.22, c, 0.05);
    add(p, new THREE.CylinderGeometry(0.13, 0.13, 0.07, 22).rotateX(Math.PI / 2), CHROME, 0, 1.42, 0.62); add(p, new THREE.CircleGeometry(0.1, 18), LIGHT, 0, 1.42, 0.66);
    bx(p, 0.6, 0.05, 0.05, CHROME, 0, 1.38, 0.52);
    for (const s of [-1, 1]) { bx(p, 0.12, 0.05, 0.05, BLK, s * 0.36, 1.38, 0.52, 0.02); add(p, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16).rotateX(Math.PI / 2), BLK, s * 0.42, 1.68, 0.48); bx(p, 0.015, 0.3, 0.015, BLK, s * 0.36, 1.52, 0.5); }
    bx(p, 0.18, 0.06, 0.04, TAIL, 0, 0.82, -1.0); bx(p, 0.07, 0.2, 0.03, LIGHT, 0, 1.08, 0.79);
    return { seat: 1.05, mode: 'sitHigh' };
  },
  // Xe máy điện hiện đại: thân phẳng mượt, hộp pin hông
  ebike(p, col, wh) {
    const c = paint(col, { matte: true });
    for (const z of [0.66, -0.6]) wheel(p, wh, 0.29, 0.13, 0, z, { spokes: 5, rim: M('#1a1c1e', { metalness: 0.6 }) });
    side(p, [[0.8, 0.5], [0.66, 1.35], [0.52, 1.36], [0.42, 0.42]], 0.44, c, 0.1);
    bx(p, 0.4, 0.05, 0.65, M('#25282b'), 0, 0.38, 0.02, 0.03);
    side(p, [[-0.25, 0.4], [-0.3, 0.86], [-1.0, 0.92], [-1.05, 0.55], [-0.75, 0.38]], 0.54, c, 0.16);
    bx(p, 0.4, 0.13, 0.82, M('#1d1f21', { roughness: 0.7 }), 0, 1.0, -0.55, 0.06);
    for (const s of [-1, 1]) { bx(p, 0.02, 0.04, 0.5, M('#d0d6db', { metalness: 0.9 }), s * 0.28, 0.72, -0.55); bx(p, 0.26, 0.04, 0.05, BLK, s * 0.32, 1.36, 0.55); bx(p, 0.012, 0.32, 0.012, BLK, s * 0.4, 1.52, 0.5); bx(p, 0.12, 0.1, 0.02, BLK, s * 0.44, 1.7, 0.48, 0.03); }
    add(p, new THREE.CylinderGeometry(0.12, 0.12, 0.06, 22).rotateX(Math.PI / 2), CHROME, 0, 1.36, 0.67); add(p, new THREE.CircleGeometry(0.095, 18), LIGHT, 0, 1.36, 0.705);
    const st = bx(p, 0.2, 0.025, 0.02, LIGHT, 0, 1.12, 0.81); st.rotation.z = 0.1;
    bx(p, 0.4, 0.06, 0.06, TAIL, 0, 0.88, -1.02, 0.02); bx(p, 0.36, 0.04, 0.3, M('#c4c9ce', { metalness: 0.9 }), 0, 1.02, -1.0);
    return { seat: 1.07, mode: 'sitHigh' };
  },
};
export const RIDES2_LIST = [['mini', 'Xe điện mini vuông vức', 4], ['ebike', 'Xe máy điện tay ga hiện đại', 3], ['vespa', 'Xe tay ga cổ điển', 3], ['sport', 'Mô tô thể thao', 7], ['box4', 'SUV hộp hạng sang', 8], ['retro', 'Xe thể thao cổ điển', 9], ['hyper', 'Siêu xe đen nhám', 11], ['blade', 'Siêu xe đèn chữ Y', 12]];
export const RIDES2_SPEED = { mini: 15, ebike: 14, vespa: 13, sport: 20, box4: 18, retro: 20, hyper: 24, blade: 24 };
