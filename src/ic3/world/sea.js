// Biển quanh IT Island: đàn cá heo nhảy khỏi mặt nước gần bờ, cá voi nổi lên phun nước ở ngoài khơi.
import * as THREE from 'three';
import { mergeColored } from './perf.js';
import { water2, waveAt } from './sea2.js';
import { animal } from './sealife2.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, flatShading: true, ...o });
function dolphin() {
  if (water2()) return animal('dolphin');
  const g = new THREE.Group(), body = M('#7f9db5'), belly = M('#e6eef3');
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), body); b.scale.set(0.75, 0.72, 2.2); g.add(b);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6), belly); bl.scale.set(0.62, 0.45, 1.9); bl.position.set(0, -0.16, 0.05); g.add(bl);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 8), body); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.08, 1.4); g.add(beak);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 4), body); fin.position.set(0, 0.5, -0.1); fin.rotation.x = -0.5; fin.scale.z = 0.3; g.add(fin);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.25), body); f.position.set(s * 0.42, -0.18, 0.45); f.rotation.z = s * -0.5; g.add(f); }
  const tail = new THREE.Group(); tail.position.set(0, 0, -1.15); g.add(tail);
  const ts = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 6), body); ts.rotation.x = -Math.PI / 2; ts.position.z = -0.25; tail.add(ts);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.32), body); fl.position.z = -0.62; tail.add(fl);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), M('#111')); e.position.set(s * 0.33, 0.08, 1.05); g.add(e); }
  g.userData.tail = tail; g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function whale() {
  const V2 = water2(), g = V2 ? animal('whale') : new THREE.Group(), body = M('#3d5a73'), belly = M('#d7e1e8');
  if (!V2) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), body); b.scale.set(1.1, 0.85, 3.6); g.add(b);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), belly); bl.scale.set(0.95, 0.55, 3.3); bl.position.y = -0.45; g.add(bl);
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 2.2), M('#c3cfd8')); r.position.set(0, -1.05, 1.0 + i * 0.05); r.rotation.z = (i - 3) * 0.06; g.add(r); } // rãnh bụng
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), body); fin.position.set(0, 1.2, -2.6); fin.scale.z = 0.4; g.add(fin);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.7), body); f.position.set(s * 2.0, -0.6, 1.6); f.rotation.set(0, s * 0.4, s * -0.4); g.add(f); }
  const tail = new THREE.Group(); tail.position.set(0, 0, -5.4); g.add(tail);
  const ts = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.4, 8), body); ts.rotation.x = -Math.PI / 2; ts.position.z = -0.8; tail.add(ts);
  for (const s of [-1, 1]) { const fl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.0), body); fl.position.set(s * 1.0, 0, -2.0); fl.rotation.y = s * -0.35; tail.add(fl); }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), M('#111')); e.position.set(s * 1.45, -0.2, 3.0); g.add(e); }
  g.userData.tail = tail; }
  // tia nước phun
  const spout = new THREE.Group(); spout.position.set(0, 1.3, 2.4); g.add(spout);
  const sm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false });
  for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), sm); d.userData.k = i / 9; spout.add(d); }
  spout.visible = false; g.userData.spout = spout;
  g.traverse((o) => { if (o.isMesh && o.material !== sm) o.castShadow = true; });
  return g;
}

// ---------- thuyền: mỗi chiếc gộp thành một lưới có màu theo đỉnh ----------
const boatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
function bake(parts) { const o = new THREE.Object3D(), L = parts.map(([g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1]) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); return [g, o.matrix.clone(), new THREE.Color(c)]; }); const m = new THREE.Mesh(mergeColored(THREE, L), boatMat); m.castShadow = true; return m; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
// thân thuyền nhìn từ trên: mũi nhọn, đuôi tròn
function hull(len, wide, high) { const s = new THREE.Shape(); s.moveTo(0, len / 2); s.quadraticCurveTo(wide / 2, len / 5, wide / 2, -len / 6); s.quadraticCurveTo(wide / 2, -len / 2, 0, -len / 2); s.quadraticCurveTo(-wide / 2, -len / 2, -wide / 2, -len / 6); s.quadraticCurveTo(-wide / 2, len / 5, 0, len / 2); const g = new THREE.ExtrudeGeometry(s, { depth: high, bevelEnabled: false, curveSegments: 6 }); g.rotateX(Math.PI / 2); g.translate(0, high, 0); return g; }
function sail(w, h) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w * 1.1, h * 0.25, 0.05, h); s.lineTo(0, 0); return new THREE.ShapeGeometry(s, 6).rotateY(Math.PI / 2); }
function sailboat(c1, c2) { return bake([[hull(5.2, 1.9, 0.8), c1], [hull(4.7, 1.5, 0.1), '#ffe3b8', 0, 0.75], [cyl(0.06, 0.08, 5, 6), '#fff1d6', 0, 3.2, 0.3], [sail(2.3, 4.2), c2, 0.02, 1.25, 0.2], [sail(1.7, 3.4), '#ffffff', -0.02, 1.35, 0.4, 0, Math.PI], [new THREE.ConeGeometry(0.16, 0.6, 3), c1, 0, 5.6, 0.0, -Math.PI / 2]]); }
function basket(c) { return bake([[cyl(1.05, 0.75, 0.6, 18), c], [cyl(1.1, 1.1, 0.12, 18), '#fff1d6', 0, 0.3], [cyl(0.92, 0.92, 0.05, 18), '#8a5a35', 0, 0.33], [box(1.7, 0.08, 0.3), '#ffd9a0', 0, 0.4], [cyl(0.04, 0.04, 2.2, 5), '#ffd9a0', 0.8, 0.6, 0.3, 0, 0, 0.9]]); }
function cruise() { // du thuyền hai tầng, dây cờ nhỏ
  const L = [[hull(13, 4.2, 1.3), '#ffffff'], [hull(13.1, 4.3, 0.25), '#ff6b81', 0, 0.75], [box(3.3, 1.5, 7.4), '#fff6e6', 0, 2.05, -0.9], [box(3.7, 0.16, 8.2), '#ffffff', 0, 2.88, -0.8], [box(2.7, 1.3, 4.8), '#fff6e6', 0, 3.6, -1.4], [box(3.4, 0.16, 6.6), '#54b6ff', 0, 4.35, -1.2], [cyl(0.35, 0.42, 1.2, 12), '#ff6b81', 0, 5.0, -2.6], [cyl(0.38, 0.38, 0.25, 12), '#39406b', 0, 5.6, -2.6], [cyl(0.05, 0.05, 2.4, 5), '#fff1d6', 0, 5.4, 1.6]];
  for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) L.push([box(0.06, 0.62, 0.85), '#5ab8e8', s * 1.67, 2.15, 1.9 - k * 1.4]); for (let k = 0; k < 3; k++) L.push([box(0.06, 0.55, 0.9), '#5ab8e8', s * 1.37, 3.65, 0 - k * 1.4]); L.push([box(0.07, 0.07, 8.0), '#ff6b81', s * 1.75, 3.35, -0.8]); }
  ['#ff6b81', '#ffd043', '#54b6ff', '#7ed957', '#ff9a3d', '#a58aff'].forEach((c, k) => L.push([new THREE.ConeGeometry(0.2, 0.42, 3), c, 0, 6.2 - k * 0.12 + Math.abs(k - 2.5) * 0.08, 1.2 - k * 0.7, Math.PI]));
  return bake(L);
}
// tuyến chạy: một vòng bầu dục trên vịnh phía tây, các thuyền cách đều nhau nên không bao giờ chạm; thuyền neo bập bềnh cạnh Cầu Rồng
export const FLEET = { cx: -130, cz: 0, rx: 18, rz: 42, n: 5 };
export const MOORED = [[93, -57, 0.6, 0], [57, -93, 2.4, 1], [88, -50, 4, 2], [50, -88, 1.2, 2], [-83, -52, 0.3, 2], [-88, 46, 2, 2]];

export function createSea({ scene, audio, P, fx = null }) { // fx: vệt nước, vòng gợn, giọt bắn của Nước mới
  const F = FLEET, fleet = [cruise(), sailboat('#ff6b6b', '#ffd043'), sailboat('#4bb0ff', '#ff8dc0'), sailboat('#ffb02e', '#7ed957'), sailboat('#7a5cf0', '#ff9a3d')], moor = MOORED.map(([x, z, f, k]) => { const m = k === 2 ? basket(['#ff9a3d', '#54b6ff', '#7ed957'][Math.abs(x) % 3]) : sailboat(k ? '#4bb0ff' : '#ff6b81', k ? '#ffd043' : '#54b6ff'); m.position.set(x, 0, z); m.rotation.y = f; scene.add(m); return m; }); fleet.forEach((m) => scene.add(m));
  const sailing = (t) => { const bob = (m, i, y) => { m.position.y = -0.95 + y + Math.sin(t * 1.1 + i * 2) * 0.09 + (fx ? waveAt(m.position.x, m.position.z, t) * (i < 9 ? 0.85 : 0.25) : 0); m.rotation.x = Math.sin(t * 0.9 + i) * 0.03; m.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.05; }; fleet.forEach((m, i) => { const a = t * 0.018 + (i / F.n) * Math.PI * 2; m.position.x = F.cx + Math.cos(a) * F.rx; m.position.z = F.cz + Math.sin(a) * F.rz; m.rotation.y = Math.atan2(-Math.sin(a) * F.rx, Math.cos(a) * F.rz); bob(m, i, 0); if (fx) { const L = i ? 2.4 : 6; fx.wake(i, m.position.x + Math.sin(m.rotation.y) * L, m.position.z + Math.cos(m.rotation.y) * L, m.rotation.y, i ? 4.6 : 9.5, i ? 11 : 24); } }); moor.forEach((m, i) => bob(m, i + 9, MOORED[i][3] === 2 ? 0.3 : 0)); };
  const SEA = -0.85, pods = [], whales = [];
  // 3 đàn cá heo: bãi biển phía tây, ngoài cầu, quanh Đảo Học đường
  for (const [cx, cz, r] of [[-130, 0, 7], [-62, 128, 12], [228, -160, 10]]) {
    const c = r ? { x: cx, z: cz } : null;
    const pod = { c: c || { x: 0, z: 0 }, r: r || 118, a: Math.random() * 6, sp: r ? 0.12 : 0.05, list: [] };
    for (let i = 0; i < 3; i++) { const d = dolphin(); scene.add(d); pod.list.push({ m: d, off: i * 1.7, ph: Math.random() * 6, jump: 0, next: 1 + Math.random() * 4 + i }); }
    pods.push(pod);
  }
  for (const [cx, cz, r, a0, sp] of [[-155, 55, 38, 2.5, 0.045], [40, 172, 34, 5.4, -0.05]]) { const w = whale(); scene.add(w); whales.push({ m: w, cx, cz, r, a: a0, sp, next: 4 + Math.random() * 6, t: 0 }); }
  let splashCool = 0;
  function update(dt, t) {
    splashCool -= dt; sailing(t);
    for (const pod of pods) {
      pod.a += pod.sp * dt;
      for (const d of pod.list) {
        const a = pod.a - d.off * 0.08, rr = pod.r + Math.sin(t * 0.3 + d.ph) * 3;
        const x = pod.c.x + Math.cos(a) * rr, z = pod.c.z + Math.sin(a) * rr;
        const dx = -Math.sin(a) * Math.sign(pod.sp), dz = Math.cos(a) * Math.sign(pod.sp);
        d.next -= dt; let y = SEA - 0.7, pitch = 0;
        if (d.next <= 0 && d.jump <= 0) { if (fx) { fx.splash(x, z, 1.1, 12); fx.ring(x, z, 1.3); } d.jump = 1.3; d.next = 3 + Math.random() * 5; }
        if (d.jump > 0) { d.jump -= dt; const k = 1 - d.jump / 1.3; y = SEA - 0.5 + Math.sin(k * Math.PI) * 2.6; pitch = -Math.cos(k * Math.PI) * 0.9; if (d.jump <= 0 && fx) { fx.splash(x, z, 1.4, 16); fx.ring(x, z, 1.7); } if (d.jump <= 0 && splashCool <= 0 && Math.hypot(P.pos.x - x, P.pos.z - z) < 45) { audio.sfx('splash', { x, z }, 45); splashCool = 0.6; } }
        d.m.position.set(x, y, z); d.m.rotation.set(pitch, Math.atan2(dx, dz), 0); d.m.userData.tail.rotation.x = Math.sin(t * 8 + d.ph) * 0.35;
        d.m.visible = d.jump > 0 || Math.sin(t * 1.3 + d.ph) > -0.3; // lúc lặn lúc nổi
      }
    }
    for (const w of whales) {
      w.a += w.sp * dt; w.next -= dt;
      const x = w.cx + Math.cos(w.a) * w.r, z = w.cz + Math.sin(w.a) * w.r, dir = Math.sign(w.sp);
      let y = SEA - 2.2;
      if (w.next <= 0) { w.t += dt; const k = Math.min(1, w.t / 9); y = SEA - 2.2 + Math.sin(k * Math.PI) * 1.9; w.m.userData.spout.visible = k > 0.3 && k < 0.6; if (k >= 1) { w.t = 0; w.next = 10 + Math.random() * 10; } }
      else w.m.userData.spout.visible = false;
      w.m.position.set(x, y, z); w.m.rotation.y = Math.atan2(-Math.sin(w.a) * dir, Math.cos(w.a) * dir);
      w.m.userData.tail.rotation.x = Math.sin(t * 1.2) * 0.25;
      if (w.m.userData.spout.visible) w.m.userData.spout.children.forEach((s) => { const k = (s.userData.k + t * 0.9) % 1; s.position.set(Math.sin(k * 12) * 0.3 * k, k * 5, Math.cos(k * 9) * 0.3 * k); s.scale.setScalar(0.5 + k * 1.6); s.material.opacity = 0.8 * (1 - k); });
    }
  }
  return { update, objects: [...fleet, ...moor, ...pods.flatMap((p) => p.list.map((d) => d.m)), ...whales.map((w) => w.m)] };
}
