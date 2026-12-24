// 🏝️ Đảo Nhà riêng: đảo nhỏ phía đông nam, nối với đảo chính bằng cầu gỗ. Ngôi nhà quay cửa về cầu, mặt sau có sân gỗ nhìn ra biển.
// Mỗi tài khoản có một ngôi nhà khác nhau: màu tường, màu & kiểu mái, số tầng, ban công, ống khói, hàng rào, hoa… đều suy ra từ tên đăng nhập.
import * as THREE from 'three';
import { makeTree, makeBush } from './nature.js';
import { put, kmat, kbox, tileRoof, groundMat, roadAttr } from './isle.js';

export const HOMEI = { x: 105, z: 77, r: 22 };
const A0 = Math.atan2(HOMEI.z, HOMEI.x), UX = Math.cos(A0), UZ = Math.sin(A0); // hướng từ đảo chính ra đảo nhà
export const HOME_BRIDGE = { a: [UX * 89.5, UZ * 89.5], b: [HOMEI.x - UX * (HOMEI.r - 2), HOMEI.z - UZ * (HOMEI.r - 2)], w: 1.3 }; // mặt cầu rộng 2,8 m, lan can ở ±1,45 m
const HC = { x: HOMEI.x + UX * 2.5, z: HOMEI.z + UZ * 2.5 }; // tâm nhà (lùi về phía biển một chút)
const ROT = Math.atan2(-UX, -UZ); // mặt trước (+z cục bộ) quay về cầu

export function buildHomeIsland(W, { root, dyn, mesh, mat, col, label, rnd }) {
  const I = HOMEI;
  mesh(new THREE.CylinderGeometry(I.r + 1.5, I.r - 1, 2.6, 56), mat('#c2a27a'), I.x, -1.35, I.z, root); // vách đất
  mesh(new THREE.CylinderGeometry(I.r + 1.6, I.r + 1.6, 0.25, 56), mat('#ecd9a8', { roughness: 1 }), I.x, -0.12, I.z, root, false); // bãi cát
  { // thảm cỏ thật + lối lát đá từ cầu tới cửa
    const R = I.r - 2.3, geo = new THREE.PlaneGeometry(R * 2, R * 2, 44, 44).rotateX(-Math.PI / 2); geo.translate(I.x, 0.02, I.z); const p = geo.attributes.position, cl = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - I.x, dz = p.getZ(i) - I.z, r = Math.hypot(dx, dz), n = Math.sin(dx * 0.3) * Math.cos(dz * 0.25); if (r > R) { p.setX(i, I.x + (dx / r) * R); p.setZ(i, I.z + (dz / r) * R); } c.set('#8fbe4c').lerp(new THREE.Color('#aecf5e'), 0.5 + n * 0.5).lerp(new THREE.Color('#e6d199'), Math.min(1, Math.max(0, (r - R + 2.2) / 2))); cl.set([c.r, c.g, c.b], i * 3); }
    geo.computeVertexNormals(); geo.setAttribute('color', new THREE.BufferAttribute(cl, 3)); const [bx, bz] = HOME_BRIDGE.b; roadAttr(geo, { paths: [[bx, bz, HC.x - UX * 5, HC.z - UZ * 5, 2.4]] });
    const g = new THREE.Mesh(geo, groundMat()); g.receiveShadow = true; g.userData.noMerge = true; root.add(g);
    for (let k = 0; k < 9; k++) { const a = A0 + Math.PI + (k % 2 ? 1 : -1) * (0.35 + k * 0.09), r = I.r - 4.5 - (k % 3) * 1.4; for (let q = 0; q < 3; q++) put('flower', root, I.x + Math.cos(a) * r + Math.cos(q * 2.1) * 0.6, 0, I.z + Math.sin(a) * r + Math.sin(q * 2.1) * 0.6, q, 1.1); }
  }
  // cầu gỗ
  { const [ax, az] = HOME_BRIDGE.a, [bx, bz] = HOME_BRIDGE.b, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), g = new THREE.Group(); g.position.set((ax + bx) / 2, 0, (az + bz) / 2); g.rotation.y = ang; root.add(g);
    const plank = mat('#a77b52'), dark = mat('#6d4c33');
    for (let t = -L / 2; t < L / 2; t += 0.42) mesh(new THREE.BoxGeometry(2.8, 0.12, 0.38), plank, 0, 0.12 + Math.sin(((t + L / 2) / L) * Math.PI) * 0.25, t, g);
    for (const s of [-1, 1]) { for (let t = -L / 2; t <= L / 2 + 0.1; t += 2.2) { mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), dark, s * 1.45, -0.2, t, g); } const r = mesh(new THREE.BoxGeometry(0.1, 0.1, L), dark, s * 1.45, 1.0, 0, g); }
  }
  // cây dừa, đá, bụi cây quanh đảo; cầu tàu nhỏ phía biển
  for (let i = 0; i < 10; i++) { const a = A0 + Math.PI * 0.35 + (i / 10) * Math.PI * 1.3 + (rnd() - 0.5) * 0.2, r = I.r - 3.5 - rnd() * 2; const t = makeTree('palm', 0.9 + rnd() * 0.35, rnd); t.position.set(I.x + Math.cos(a) * r, 0, I.z + Math.sin(a) * r); t.rotation.y = rnd() * 6; root.add(t); col(t.position.x, t.position.z, 0.5); }
  for (let i = 0; i < 9; i++) { const a = rnd() * Math.PI * 2, r = I.r - 1.2 + rnd(); const m = mesh(new THREE.DodecahedronGeometry(0.5 + rnd() * 0.6, 0), mat('#9e9a93'), I.x + Math.cos(a) * r, 0.1, I.z + Math.sin(a) * r, root); m.rotation.set(rnd(), rnd(), rnd()); }
  { const g = new THREE.Group(), a = A0 + 0.5; g.position.set(I.x + Math.cos(a) * (I.r - 1), 0, I.z + Math.sin(a) * (I.r - 1)); g.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); root.add(g);
    for (let k = 0; k < 14; k++) mesh(new THREE.BoxGeometry(2, 0.12, 0.38), mat('#a77b52'), 0, 0.25, k * 0.45, g); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 6), mat('#6d4c33'), s * 0.95, -0.4, k * 2, g);
    const boat = new THREE.Group(); boat.position.set(1.8, -0.55, 4.5); g.add(boat); mesh(new THREE.BoxGeometry(1.2, 0.4, 2.8), mat('#ffffff'), 0, 0, 0, boat); mesh(new THREE.BoxGeometry(1.0, 0.1, 2.4), mat('#8d6e63'), 0, 0.15, 0, boat); const bob = boat; W.updaters.push((t) => { bob.position.y = -0.55 + Math.sin(t * 1.3) * 0.06; bob.rotation.z = Math.sin(t * 0.9) * 0.04; }); }
  W.triggers.push({ id: 'house', x: HC.x - UX * 6.2, z: HC.z - UZ * 6.2, r: 2.4 });
  label('house', 'Nhà của em', '🏡', HC.x, 9, HC.z);

  // ---------- ngôi nhà theo tài khoản ----------
  let cur = null, curCols = [];
  W.buildMyHouse = (user, name) => {
    if (cur) { dyn.remove(cur); cur.traverse((o) => { if (o.isMesh && !o.userData.kit) o.geometry.dispose(); }); W.colliders = W.colliders.filter((c) => !curCols.includes(c)); }
    let h = 2166136261; for (const ch of String(user || 'guest')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } // FNV-1a
    let s = h >>> 0; const R = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; return (s % 10000) / 10000; }, pick = (a) => a[Math.floor(R() * a.length)];
    const wallC = pick(['#fff3dc', '#e8f1f8', '#fde2e4', '#e3f4e1', '#fff8c4', '#ece4ff', '#f6e1c8', '#dfeaf7', '#ffffff']), roofC = pick(['#c0533a', '#3f5b7a', '#4f7f55', '#7a4a8a', '#3b3f45', '#b8862e', '#a33b52']);
    const trimC = pick(['#7a5236', '#ffffff', '#37474f', '#5d4037']), shutC = pick(['#4f8a5b', '#2f6fa6', '#c0533a', '#f2b632', '#7a4a8a']), roofT = pick(['gable', 'gable', 'hip', 'flat']), two = R() < 0.5;
    const Wd = 8 + Math.floor(R() * 3), Dp = 7 + Math.floor(R() * 2), H1 = 3.3, Ht = two ? H1 * 2 : H1, chimney = R() < 0.55, flowers = pick([['#ff5a7a', '#ffd400', '#ffffff'], ['#b36bff', '#ff8fb1', '#ffffff'], ['#ff8a3d', '#ffd400', '#e53935'], ['#64b5f6', '#ffffff', '#ffd400']]);
    const g = new THREE.Group(); g.position.set(HC.x, 0, HC.z); g.rotation.y = ROT; dyn.add(g); cur = g; curCols = [];
    const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const wall = kmat('plas', wallC), trim = kmat('wood'), stone = kmat('stone'), wood = kmat('wood'), glass = new THREE.MeshPhysicalMaterial({ color: '#bfe3f5', roughness: 0.05, transparent: true, opacity: 0.45 });
    add(kbox(Wd + 1.2, 0.5, Dp + 1.2), stone, 0, 0.25, 0);
    add(kbox(Wd, Ht, Dp, 4), wall, 0, 0.5 + Ht / 2, 0);
    for (const [x, z] of [[-Wd / 2, -Dp / 2], [Wd / 2, -Dp / 2], [-Wd / 2, Dp / 2], [Wd / 2, Dp / 2]]) add(kbox(0.32, Ht + 0.1, 0.32, 2), trim, x, 0.5 + Ht / 2, z);
    for (const y of two ? [0.6, 0.5 + H1, 0.5 + Ht - 0.1] : [0.6, 0.5 + Ht - 0.1]) add(kbox(Wd + 0.16, 0.22, Dp + 0.16, 2), trim, 0, y, 0);
    const top = 0.5 + Ht;
    if (roofT === 'flat') { // mái vườn: bồn cây quanh mép + pin mặt trời
      add(kbox(Wd + 1.4, 0.4, Dp + 1.4), kmat('cream'), 0, top + 0.2, 0); for (const sz of [-1, 1]) for (const sx of [-1, 1]) put('hedge', g, (sx * Wd) / 4, top + 0.4, sz * (Dp / 2 + 0.3), 0, (Wd / 2 + 0.6) / 4); for (const sx of [-1, 1]) put('creeper', g, sx * (Wd / 2 + 0.6), top + 0.35, 0, (sx * Math.PI) / 2);
      for (let i = 0; i < 3; i++) add(kbox(1.5, 0.08, 2, 2.4), kmat('solar'), -2 + i * 1.9, top + 0.95, -0.6).rotation.x = -0.35; }
    else { const R0 = tileRoof(Wd + 1.8, Dp + 2, 2.9, roofC, wall, 0.26); R0.position.y = top - 0.05; g.add(R0);
      if (roofT === 'hip') { const R1 = tileRoof(4.6, Wd * 0.5, 1.9, roofC, wall, 0.26); R1.position.set(0, top - 0.02, Dp / 2 - 0.9); R1.rotation.y = Math.PI / 2; g.add(R1); put('crest', g, 0, top + 0.75, Dp / 2 + 0.98, 0, 0.34); } } // thêm mái hồi trước cửa
    if (chimney && roofT !== 'flat') { add(kbox(0.85, 2.8, 0.85, 2), stone, Wd / 2 - 1.6, top + 1.7, -1.2); add(kbox(1.08, 0.2, 1.08, 2), stone, Wd / 2 - 1.6, top + 3.15, -1.2); }
    // mặt trước: cửa vòm có mái đồng, cửa sổ vòm có cánh chớp và bồn hoa
    put('hdoor', g, 0, 0.5, Dp / 2 + 0.02);
    const win = (x, y, z, ry = 0, k = 1) => put('hwin', g, x, y - 0.7, z, ry, k, shutC);
    for (const x of [-Wd / 2 + 1.55, Wd / 2 - 1.55]) win(x, 1.95, Dp / 2 + 0.03);
    if (two) { for (const x of [-Wd / 2 + 1.7, Wd / 2 - 1.7]) win(x, 2.0 + H1, Dp / 2 + 0.03); put('hwin', g, 0, 0.75 + H1, Dp / 2 + 0.03, 0, 1.2, shutC); put('creeper', g, 0, 0.55 + H1, Dp / 2 + 0.25, 0, 0.8); }
    for (const z of [-1.5, 1.5]) for (const sx of [-1, 1]) win(sx * (Wd / 2 + 0.03), 1.95, z, (sx * Math.PI) / 2, 0.9);
    // mặt sau nhìn ra biển: cửa kính lớn + sân gỗ, ghế dựa, dù che
    add(new THREE.BoxGeometry(Wd - 2, 2.4, 0.08), glass, 0, 1.75, -Dp / 2 - 0.03); for (let k = 0; k <= 3; k++) add(kbox(0.14, 2.5, 0.16, 2), trim, -(Wd - 2) / 2 + k * (Wd - 2) / 3, 1.75, -Dp / 2 - 0.05);
    add(kbox(Wd + 1, 0.2, 3.4, 2.2), wood, 0, 0.45, -Dp / 2 - 2.2); for (const sx of [-1, 1]) put('hedge', g, sx * (Wd / 2 + 0.2), 0.5, -Dp / 2 - 2.2, Math.PI / 2, 0.8);
    for (const sx of [-1.6, 1.6]) { const ch = new THREE.Group(); ch.position.set(sx, 0.55, -Dp / 2 - 2.5); ch.rotation.y = Math.PI; g.add(ch); const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 1.6), M('#ffffff')); c1.position.y = 0.3; ch.add(c1); const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.12), M('#ffffff')); c2.position.set(0, 0.6, -0.75); c2.rotation.x = -0.5; ch.add(c2); }
    add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), M('#eeeeee'), 0, 1.7, -Dp / 2 - 2.6); add(new THREE.ConeGeometry(1.6, 0.6, 32), M(shutC), 0, 2.9, -Dp / 2 - 2.6);
    // hàng rào + hộp thư có tên chủ nhà
    pick([0, 1, 2]); const hedge = R() < 0.4; // giữ đúng thứ tự ngẫu nhiên để nhà các em không đổi kiểu
    for (const sx of [-1, 1]) { if (hedge) put('hedge', g, sx * 3.5, 0, Dp / 2 + 3.2, 0, 0.95); else for (let k = 0; k < 3; k++) put('fence', g, sx * 1.6 + (sx > 0 ? k * 1.2 : -(k + 1) * 1.2), 0, Dp / 2 + 3.2, 0, 0.8); }
    const plate = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 256, 96); q.strokeStyle = trimC; q.lineWidth = 8; q.strokeRect(4, 4, 248, 88); q.fillStyle = '#3e2723'; q.textAlign = 'center'; q.font = '700 22px Georgia, serif'; q.fillText('NHÀ CỦA', 128, 34); let fs = 30; q.font = `800 ${fs}px system-ui, sans-serif`; while (q.measureText(name).width > 230 && fs > 14) { fs -= 2; q.font = `800 ${fs}px system-ui, sans-serif`; } q.fillText(name || 'Em', 128, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    add(new THREE.BoxGeometry(0.1, 1.2, 0.1), trim, 1.4, 0.6, Dp / 2 + 3.4); add(new THREE.BoxGeometry(0.55, 0.38, 0.32), M(shutC), 1.4, 1.35, Dp / 2 + 3.4); const pl = add(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshStandardMaterial({ map: plate }), 1.4, 1.85, Dp / 2 + 3.42); add(new THREE.BoxGeometry(0.95, 0.4, 0.04), trim, 1.4, 1.85, Dp / 2 + 3.39);
    for (const [x, z] of [[-Wd / 2 - 1, Dp / 2 + 1.5], [Wd / 2 + 1, Dp / 2 + 1.5], [-Wd / 2 - 1, -Dp / 2 - 1], [Wd / 2 + 1, -Dp / 2 - 1]]) { const b = makeBush(R); b.position.set(x, 0, z); g.add(b); }
    for (const sx of [-1, 1]) put('lamp', g, sx * 1.4, 0, Dp / 2 + 3.4, 0, 0.75);
    // va chạm: thân nhà + sân sau; hàng rào hai bên lối vào
    const L2W = (lx, lz) => [HC.x + Math.cos(ROT) * lx + Math.sin(ROT) * lz, HC.z - Math.sin(ROT) * lx + Math.cos(ROT) * lz];
    const edge = (ax, az, bx2, bz2, r = 0.55) => { const [x0, z0] = L2W(ax, az), [x1, z1] = L2W(bx2, bz2), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.4))); for (let i = 0; i <= n; i++) { const c = { x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, r }; W.colliders.push(c); curCols.push(c); } };
    edge(-Wd / 2 - 0.3, -Dp / 2 - 0.3, Wd / 2 + 0.3, -Dp / 2 - 0.3); edge(-Wd / 2 - 0.3, Dp / 2 + 0.3, Wd / 2 + 0.3, Dp / 2 + 0.3); edge(-Wd / 2 - 0.3, -Dp / 2, -Wd / 2 - 0.3, Dp / 2); edge(Wd / 2 + 0.3, -Dp / 2, Wd / 2 + 0.3, Dp / 2);
    edge(-Wd / 2 + 0.5, Dp / 2 + 3.2, -1.4, Dp / 2 + 3.2, 0.3); edge(1.4, Dp / 2 + 3.2, Wd / 2 - 0.5, Dp / 2 + 3.2, 0.3);
    const tr = W.triggers.find((t) => t.id === 'house'); if (tr) { const [tx, tz] = L2W(0, Dp / 2 + 1.9); tr.x = tx; tr.z = tz; }
    return { roofT, two, wallC, roofC };
  };
}
