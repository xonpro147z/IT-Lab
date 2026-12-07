// 🏝️ Đảo Nhà riêng: đảo nhỏ phía đông nam, nối với đảo chính bằng cầu gỗ. Ngôi nhà quay cửa về cầu, mặt sau có sân gỗ nhìn ra biển.
// Mỗi tài khoản có một ngôi nhà khác nhau: màu tường, màu & kiểu mái, số tầng, ban công, ống khói, hàng rào, hoa… đều suy ra từ tên đăng nhập.
import * as THREE from 'three';
import { makeTree, makeBush } from './nature.js';

export const HOMEI = { x: 105, z: 77, r: 22 };
const A0 = Math.atan2(HOMEI.z, HOMEI.x), UX = Math.cos(A0), UZ = Math.sin(A0); // hướng từ đảo chính ra đảo nhà
export const HOME_BRIDGE = { a: [UX * 89.5, UZ * 89.5], b: [HOMEI.x - UX * (HOMEI.r - 2), HOMEI.z - UZ * (HOMEI.r - 2)], w: 1.3 }; // mặt cầu rộng 2,8 m, lan can ở ±1,45 m
const HC = { x: HOMEI.x + UX * 2.5, z: HOMEI.z + UZ * 2.5 }; // tâm nhà (lùi về phía biển một chút)
const ROT = Math.atan2(-UX, -UZ); // mặt trước (+z cục bộ) quay về cầu

export function buildHomeIsland(W, { root, dyn, mesh, mat, col, label, rnd }) {
  const I = HOMEI;
  mesh(new THREE.CylinderGeometry(I.r + 1.5, I.r - 1, 2.6, 56), mat('#c2a27a'), I.x, -1.35, I.z, root); // vách đất
  mesh(new THREE.CylinderGeometry(I.r + 1.6, I.r + 1.6, 0.25, 56), mat('#ecd9a8', { roughness: 1 }), I.x, -0.12, I.z, root, false); // bãi cát
  { // thảm cỏ màu chuyển nhẹ
    const geo = new THREE.CircleGeometry(I.r - 2.5, 48); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, cl = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 0.3) * Math.cos(p.getZ(i) * 0.25); c.setHSL(0.26 + n * 0.02, 0.45, 0.42 + n * 0.04); cl.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cl, 3)); const g = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); g.position.set(I.x, 0.02, I.z); g.receiveShadow = true; g.userData.noMerge = true; root.add(g);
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
  // lối đá từ cầu tới cửa nhà
  { const [bx, bz] = HOME_BRIDGE.b; for (let k = 0; k < 6; k++) { const t = k / 5, x = bx + (HC.x + UX * -6 - bx) * t, z = bz + (HC.z + UZ * -6 - bz) * t; const s = mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 9), mat('#d8d2c4'), x, 0.05, z, root, false); s.rotation.y = k; } }
  W.triggers.push({ id: 'house', x: HC.x - UX * 6.2, z: HC.z - UZ * 6.2, r: 2.4 });
  label('house', 'Nhà của em', '🏡', HC.x, 9, HC.z);

  // ---------- ngôi nhà theo tài khoản ----------
  let cur = null, curCols = [];
  W.buildMyHouse = (user, name) => {
    if (cur) { dyn.remove(cur); cur.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } }); W.colliders = W.colliders.filter((c) => !curCols.includes(c)); }
    let h = 2166136261; for (const ch of String(user || 'guest')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } // FNV-1a
    let s = h >>> 0; const R = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; return (s % 10000) / 10000; }, pick = (a) => a[Math.floor(R() * a.length)];
    const wallC = pick(['#fff3dc', '#e8f1f8', '#fde2e4', '#e3f4e1', '#fff8c4', '#ece4ff', '#f6e1c8', '#dfeaf7', '#ffffff']), roofC = pick(['#c0533a', '#3f5b7a', '#4f7f55', '#7a4a8a', '#3b3f45', '#b8862e', '#a33b52']);
    const trimC = pick(['#7a5236', '#ffffff', '#37474f', '#5d4037']), shutC = pick(['#4f8a5b', '#2f6fa6', '#c0533a', '#f2b632', '#7a4a8a']), roofT = pick(['gable', 'gable', 'hip', 'flat']), two = R() < 0.5;
    const Wd = 8 + Math.floor(R() * 3), Dp = 7 + Math.floor(R() * 2), H1 = 3.3, Ht = two ? H1 * 2 : H1, chimney = R() < 0.55, flowers = pick([['#ff5a7a', '#ffd400', '#ffffff'], ['#b36bff', '#ff8fb1', '#ffffff'], ['#ff8a3d', '#ffd400', '#e53935'], ['#64b5f6', '#ffffff', '#ffd400']]);
    const g = new THREE.Group(); g.position.set(HC.x, 0, HC.z); g.rotation.y = ROT; dyn.add(g); cur = g; curCols = [];
    const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const wall = M(wallC), trim = M(trimC), roofM = M(roofC, { roughness: 0.6 }), stone = M('#b9b2a6'), wood = M('#8d5a3b'), glow = M('#ffe7a8', { emissive: '#ffb84d', emissiveIntensity: 0.15, roughness: 0.2 }), glass = new THREE.MeshPhysicalMaterial({ color: '#bfe3f5', roughness: 0.05, transparent: true, opacity: 0.45 });
    add(new THREE.BoxGeometry(Wd + 1.2, 0.5, Dp + 1.2), stone, 0, 0.25, 0);
    add(new THREE.BoxGeometry(Wd, Ht, Dp), wall, 0, 0.5 + Ht / 2, 0);
    for (const [x, z] of [[-Wd / 2, -Dp / 2], [Wd / 2, -Dp / 2], [-Wd / 2, Dp / 2], [Wd / 2, Dp / 2]]) add(new THREE.BoxGeometry(0.3, Ht + 0.1, 0.3), trim, x, 0.5 + Ht / 2, z);
    if (two) add(new THREE.BoxGeometry(Wd + 0.2, 0.22, Dp + 0.2), trim, 0, 0.5 + H1, 0);
    const top = 0.5 + Ht;
    if (roofT === 'flat') { add(new THREE.BoxGeometry(Wd + 1.4, 0.35, Dp + 1.4), roofM, 0, top + 0.17, 0); add(new THREE.BoxGeometry(Wd + 1.4, 0.4, 0.15), trim, 0, top + 0.45, (Dp + 1.4) / 2); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(1.2, 0.08, 1.8), M('#1d3557', { metalness: 0.6, roughness: 0.2 }), -2 + i * 1.6, top + 0.5, -0.8).rotation.x = -0.3; }
    else if (roofT === 'hip') { const r = add(new THREE.ConeGeometry(Math.hypot(Wd, Dp) * 0.62, 2.6, 4), roofM, 0, top + 1.3, 0); r.rotation.y = Math.PI / 4; r.scale.set(Wd / Dp * 0.95 > 1 ? 1.08 : 1, 1, 1); }
    else { for (const sd of [-1, 1]) { const r = add(new THREE.BoxGeometry(Wd + 1.2, 0.26, Dp / 2 / Math.cos(0.6) + 0.7), roofM, 0, top + Math.tan(0.6) * Dp / 4 + 0.05, sd * Dp / 4); r.rotation.x = sd * 0.6; }
      const tri = new THREE.Shape(); tri.moveTo(-Dp / 2, 0); tri.lineTo(Dp / 2, 0); tri.lineTo(0, Math.tan(0.6) * Dp / 2); tri.closePath(); for (const sx of [-1, 1]) { const m = add(new THREE.ShapeGeometry(tri), wall, sx * (Wd / 2 + 0.01), top, 0); m.rotation.y = sx * Math.PI / 2; m.material = wall; m.material.side = THREE.DoubleSide; } }
    if (chimney && roofT !== 'flat') { add(new THREE.BoxGeometry(0.8, 2.6, 0.8), M('#9e5b45'), Wd / 2 - 1.6, top + 1.4, -1, g); add(new THREE.BoxGeometry(1, 0.2, 1), stone, Wd / 2 - 1.6, top + 2.75, -1); }
    // mặt trước: cửa, mái hiên, bậc thềm, cửa sổ có chớp
    add(new THREE.BoxGeometry(1.5, 2.4, 0.12), wood, 0, 1.7, Dp / 2 + 0.02); add(new THREE.SphereGeometry(0.07, 8, 6), M('#d4a62a', { metalness: 0.7 }), 0.5, 1.65, Dp / 2 + 0.12);
    const aw = add(new THREE.BoxGeometry(2.8, 0.14, 1.4), roofM, 0, 3.2, Dp / 2 + 0.6); aw.rotation.x = 0.3;
    for (let i = 0; i < 2; i++) add(new THREE.BoxGeometry(2.4 - i * 0.3, 0.22, 0.6), stone, 0, 0.11 + i * 0.22, Dp / 2 + 0.9 - i * 0.3);
    const win = (x, y, z, ry = 0, w = 1.3) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); const pane = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, 0.08), glow); o.add(pane); for (const [ww, hh, yy] of [[w + 0.2, 0.12, 0.66], [w + 0.2, 0.12, -0.66]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, 0.14), trim); b.position.y = yy; o.add(b); } for (const sx of [-1, 1]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.3, 0.06), M(shutC)); sh.position.set(sx * (w / 2 + 0.28), 0, 0.02); o.add(sh); } const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.22, 0.32), wood); box.position.set(0, -0.75, 0.16); o.add(box); for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), M(flowers[k % 3])); f.position.set(-w / 2 + 0.15 + k * (w - 0.3) / 4, -0.55, 0.2); o.add(f); } };
    for (const x of [-Wd / 2 + 1.7, Wd / 2 - 1.7]) win(x, 2.0, Dp / 2 + 0.03);
    if (two) { for (const x of [-Wd / 2 + 1.7, 0, Wd / 2 - 1.7]) win(x, 2.0 + H1, Dp / 2 + 0.03); add(new THREE.BoxGeometry(3.2, 0.15, 1.2), trim, 0, 0.5 + H1, Dp / 2 + 0.6); for (let k = 0; k < 9; k++) add(new THREE.BoxGeometry(0.06, 0.9, 0.06), trim, -1.5 + k * 0.375, 1.0 + H1, Dp / 2 + 1.15); add(new THREE.BoxGeometry(3.2, 0.08, 0.08), trim, 0, 1.45 + H1, Dp / 2 + 1.15); }
    for (const z of [-1.5, 1.5]) for (const sx of [-1, 1]) win(sx * (Wd / 2 + 0.03), 2.0, z, sx * Math.PI / 2, 1.1);
    // mặt sau nhìn ra biển: cửa kính lớn + sân gỗ, ghế dựa, dù che
    add(new THREE.BoxGeometry(Wd - 2, 2.4, 0.08), glass, 0, 1.75, -Dp / 2 - 0.03); for (let k = 0; k <= 3; k++) add(new THREE.BoxGeometry(0.1, 2.5, 0.12), trim, -(Wd - 2) / 2 + k * (Wd - 2) / 3, 1.75, -Dp / 2 - 0.05);
    add(new THREE.BoxGeometry(Wd + 1, 0.2, 3.4), M('#b88a5c'), 0, 0.45, -Dp / 2 - 2.2); for (let k = 0; k < 8; k++) add(new THREE.BoxGeometry(Wd + 1, 0.02, 0.04), M('#8f6640'), 0, 0.56, -Dp / 2 - 0.7 - k * 0.42);
    for (const sx of [-1.6, 1.6]) { const ch = new THREE.Group(); ch.position.set(sx, 0.55, -Dp / 2 - 2.5); ch.rotation.y = Math.PI; g.add(ch); const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 1.6), M('#ffffff')); c1.position.y = 0.3; ch.add(c1); const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.12), M('#ffffff')); c2.position.set(0, 0.6, -0.75); c2.rotation.x = -0.5; ch.add(c2); }
    add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), M('#eeeeee'), 0, 1.7, -Dp / 2 - 2.6); add(new THREE.ConeGeometry(1.5, 0.6, 10), M(shutC), 0, 2.9, -Dp / 2 - 2.6);
    // hàng rào + hộp thư có tên chủ nhà
    const fenceC = M(pick(['#f5f0e6', '#ffffff', '#8d6e63'])), hedge = R() < 0.4;
    for (const sx of [-1, 1]) { if (hedge) add(new THREE.BoxGeometry(Wd / 2 - 1.5, 0.9, 0.7), M('#3f7d3a'), sx * (Wd / 4 + 0.75), 0.45, Dp / 2 + 3.2); else { for (let k = 0; k < 7; k++) add(new THREE.BoxGeometry(0.12, 0.9, 0.08), fenceC, sx * (1.6 + k * 0.55), 0.45, Dp / 2 + 3.2); add(new THREE.BoxGeometry(3.6, 0.1, 0.06), fenceC, sx * 3.3, 0.7, Dp / 2 + 3.2); } }
    const plate = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 256, 96); q.strokeStyle = trimC; q.lineWidth = 8; q.strokeRect(4, 4, 248, 88); q.fillStyle = '#3e2723'; q.textAlign = 'center'; q.font = '700 22px Georgia, serif'; q.fillText('NHÀ CỦA', 128, 34); let fs = 30; q.font = `800 ${fs}px system-ui, sans-serif`; while (q.measureText(name).width > 230 && fs > 14) { fs -= 2; q.font = `800 ${fs}px system-ui, sans-serif`; } q.fillText(name || 'Em', 128, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    add(new THREE.BoxGeometry(0.1, 1.2, 0.1), trim, 1.4, 0.6, Dp / 2 + 3.4); add(new THREE.BoxGeometry(0.55, 0.38, 0.32), M(shutC), 1.4, 1.35, Dp / 2 + 3.4); const pl = add(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshStandardMaterial({ map: plate }), 1.4, 1.85, Dp / 2 + 3.42); add(new THREE.BoxGeometry(0.95, 0.4, 0.04), trim, 1.4, 1.85, Dp / 2 + 3.39);
    for (const [x, z] of [[-Wd / 2 - 1, Dp / 2 + 1.5], [Wd / 2 + 1, Dp / 2 + 1.5], [-Wd / 2 - 1, -Dp / 2 - 1], [Wd / 2 + 1, -Dp / 2 - 1]]) { const b = makeBush(R); b.position.set(x, 0, z); g.add(b); }
    for (const sx of [-1, 1]) { const L = new THREE.Group(); L.position.set(sx * 1.4, 0, Dp / 2 + 3.4); g.add(L); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.8, 6), trim); p.position.y = 0.9; L.add(p); const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), M('#ffe9a8', { emissive: '#ffc35a', emissiveIntensity: 0.9 })); l.position.y = 1.95; L.add(l); }
    W.houseGlow = glow;
    // va chạm: thân nhà + sân sau; hàng rào hai bên lối vào
    const L2W = (lx, lz) => [HC.x + Math.cos(ROT) * lx + Math.sin(ROT) * lz, HC.z - Math.sin(ROT) * lx + Math.cos(ROT) * lz];
    const edge = (ax, az, bx2, bz2, r = 0.55) => { const [x0, z0] = L2W(ax, az), [x1, z1] = L2W(bx2, bz2), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.4))); for (let i = 0; i <= n; i++) { const c = { x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, r }; W.colliders.push(c); curCols.push(c); } };
    edge(-Wd / 2 - 0.3, -Dp / 2 - 0.3, Wd / 2 + 0.3, -Dp / 2 - 0.3); edge(-Wd / 2 - 0.3, Dp / 2 + 0.3, Wd / 2 + 0.3, Dp / 2 + 0.3); edge(-Wd / 2 - 0.3, -Dp / 2, -Wd / 2 - 0.3, Dp / 2); edge(Wd / 2 + 0.3, -Dp / 2, Wd / 2 + 0.3, Dp / 2);
    edge(-Wd / 2 + 0.5, Dp / 2 + 3.2, -1.4, Dp / 2 + 3.2, 0.3); edge(1.4, Dp / 2 + 3.2, Wd / 2 - 0.5, Dp / 2 + 3.2, 0.3);
    const tr = W.triggers.find((t) => t.id === 'house'); if (tr) { const [tx, tz] = L2W(0, Dp / 2 + 1.9); tr.x = tx; tr.z = tz; }
    return { roofT, two, wallC, roofC };
  };
  W.updaters.push(() => { if (W.houseGlow) W.houseGlow.emissiveIntensity = 0.15 + (W.fireLight || 0) * 1.3; });
}
