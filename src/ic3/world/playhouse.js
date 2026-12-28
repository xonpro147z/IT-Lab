// Nhà trò chơi ngoài trời: sàn tròn, ô lớn che bàn, quân cờ, xúc xắc và lá bài khổng lồ. Bấm E để mở bàn chơi (tables.js).
import * as THREE from 'three';
import { arch2 } from './archkit.js';

export function buildPlayhouse({ root, mesh: mesh0, mat, col, label, seat, textTex, pos: [x, z] }, W) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); root.add(g);
  const A2 = arch2(), mesh = A2 ? () => new THREE.Object3D() : mesh0; if (A2) W.arch.at('nha_choi', x, 0, z, g.rotation.y);
  const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n), wood = mat('#ffc98f'), cream = mat('#fff1d6'), white = mat('#ffffff'), ink = mat('#39406b'), C = ['#ff6b6b', '#ffcf3f', '#4fcf7a', '#4bb0ff'];
  mesh(cyl(4.6, 4.8, 0.14, 40), cream, 0, 0.06, 0, g); mesh(cyl(4.1, 4.1, 0.16, 40), mat('#8fd0ff'), 0, 0.07, 0, g);
  // bàn và ô che sọc màu
  mesh(cyl(1.35, 1.35, 0.16, 28), wood, 0, 0.95, 0, g); mesh(cyl(0.22, 0.5, 0.9, 12), cream, 0, 0.45, 0, g); mesh(cyl(0.07, 0.07, 3.4, 8), cream, 0, 2.4, 0, g);
  for (let i = 0; i < 12; i++) mesh(new THREE.ConeGeometry(3, 1.1, 3, 1, false, (i / 12) * Math.PI * 2, Math.PI / 6), i % 2 ? white : mat('#ff7a8a'), 0, 4.3, 0, g); mesh(new THREE.SphereGeometry(0.2, 12, 8), mat('#ffcf3f'), 0, 4.95, 0, g);
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.BoxGeometry(0.34, 0.03, 0.5), mat(C[i]), Math.sin(i * 1.57 + 0.4) * 0.75, 1.05, Math.cos(i * 1.57 + 0.4) * 0.75, g); c.rotation.y = i * 1.57; }
  const w = new THREE.Vector3(); g.updateMatrixWorld(true);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, sx = Math.sin(a) * 2.2, sz = Math.cos(a) * 2.2; mesh(cyl(0.46, 0.4, 0.5, 18), mat(C[i]), sx, 0.38, sz, g); w.set(sx, 0, sz).applyMatrix4(g.matrixWorld); seat(w.x, w.z, 0.7, Math.atan2(x - w.x, z - w.z), 'bench'); }
  const solid = (lx, lz, r) => { w.set(lx, 0, lz).applyMatrix4(g.matrixWorld); col(w.x, w.z, r); }; solid(0, 0, 1.5);
  // quân cờ: hậu và tốt
  const lathe = (P, m, lx, lz) => { mesh(new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), 22), m, lx, 0.1, lz, g); solid(lx, lz, 0.7); };
  lathe([[0, 0], [0.75, 0], [0.75, 0.25], [0.5, 0.4], [0.3, 1.1], [0.28, 1.9], [0.52, 2.05], [0.3, 2.15], [0.5, 2.75], [0.35, 2.7], [0, 2.75]], cream, -3.6, -1.2); mesh(new THREE.SphereGeometry(0.2, 12, 8), mat('#ffcf3f'), -3.6, 3.0, -1.2, g);
  lathe([[0, 0], [0.6, 0], [0.6, 0.22], [0.36, 0.38], [0.2, 1.05], [0.42, 1.15], [0.2, 1.25], [0, 1.25]], ink, -3.3, 1.2); mesh(new THREE.SphereGeometry(0.38, 16, 12), ink, -3.3, 1.65, 1.2, g);
  // xúc xắc
  const die = (lx, ly, lz, s, ry, n) => { const d = new THREE.Group(); d.position.set(lx, ly, lz); d.rotation.y = ry; g.add(d); mesh(new THREE.BoxGeometry(s, s, s), white, 0, 0, 0, d); const p = { 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 3: [[-1, -1], [0, 0], [1, 1]] }; const dot = (a, b, f) => { const o = mesh(cyl(s * 0.09, s * 0.09, 0.03, 12), f === 1 ? mat('#ff6b6b') : ink, 0, 0, 0, d, false); if (f === 0) o.position.set(a, s / 2, b); else { o.rotation.x = Math.PI / 2; if (f === 1) o.position.set(a, b, s / 2); else { o.rotation.set(0, 0, Math.PI / 2); o.position.set(s / 2, a, b); } } }; for (const [a, b] of p[n]) { dot(a * s * 0.27, b * s * 0.27, 0); dot(-a * s * 0.27, b * s * 0.27, 1); } dot(0, 0, 2); dot(s * 0.27, s * 0.27, 2); };
  die(3.4, 0.7, 1.2, 1.1, 0.5, 5); die(3.7, 0.55, -0.5, 0.8, -0.4, 3); solid(3.4, 1.2, 0.8); solid(3.7, -0.5, 0.6);
  // ba lá bài xoè phía sau, biển tên
  [-1, 0, 1].forEach((k) => { const c = new THREE.Group(); c.position.set(k * 0.95, 1.75, -3.7 - Math.abs(k) * 0.05 + k * 0.06); c.rotation.z = -k * 0.2; g.add(c); mesh(new THREE.BoxGeometry(1.5, 2.3, 0.1), white, 0, 0, 0, c); mesh(new THREE.BoxGeometry(1.26, 2.06, 0.12), mat(C[k + 1]), 0, 0, 0, c); const o = mesh(new THREE.SphereGeometry(0.5, 18, 12), white, 0, 0, 0.05, c); o.scale.set(0.85, 1.25, 0.12); o.rotation.z = -0.4; });
  for (let k = -1; k < 2; k++) solid(k * 1.1, -3.7, 0.7);
  const bs = mesh0(new THREE.BoxGeometry(3.8, 0.95, 0.2), new THREE.MeshStandardMaterial({ map: textTex('NHÀ TRÒ CHƠI', '#7a5cf0', '#ffffff', 66), roughness: 0.8 }), 0, 5.7, -3.7, g); if (A2) { bs.position.set(0, 4.72, 4.3); bs.rotation.x = -0.5; bs.scale.set(0.95, 0.8, 0.5); } for (const s of [-1, 1]) mesh(cyl(0.09, 0.09, 6.1, 8), cream, s * 1.95, 3.05, -3.75, g);
  w.set(0, 0, 3.6).applyMatrix4(g.matrixWorld); W.triggers.push({ id: 'games', x: w.x, z: w.z, r: 2.6 });
  label('games', 'Nhà trò chơi', '🎲', x, 7, z);
}
