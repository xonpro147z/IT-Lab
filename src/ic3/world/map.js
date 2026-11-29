// Đảo IC3 – dựng bản đồ: quảng trường, Thư viện Ôn luyện, Đấu trường, Tủ đồ, Bảng vàng (vòng trong),
// đường vòng cho xe, Nông trại, Chuồng thú, Trạm xe, Bãi biển, Sân khấu, Sân chơi (vòng ngoài).
import * as THREE from 'three';
import { makeAvatar, randomLook } from './avatar.js';
import { penHouse } from './buildings.js';
import { buildSchool, ISLAND2, BRIDGE, LAB, HALL, COURTS, STADIUM, SCHOOL } from './school.js';
export { ISLAND2, BRIDGE, LAB, HALL, COURTS, STADIUM, SCHOOL };

const M = new Map();
export const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!M.has(k)) M.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o })); return M.get(k); };
export function mesh(geo, m, x = 0, y = 0, z = 0, parent, cast = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();

export const ISLAND_R = 92;
export const ROAD_R = 42; // đường vòng cho xe
export const ISLANDS = [{ x: 0, z: 0, r: ISLAND_R }, ISLAND2];
export const ZONES = {
  study: { name: 'Khu ôn luyện', icon: '📚', pos: [-20, -15], color: '#ffcf3f' },
  arena: { name: 'Đấu trường', icon: '⚔️', pos: [22, -16], color: '#e53935' },
  closet: { name: 'Tủ đồ thời trang', icon: '👕', pos: [-18, 15], color: '#ff7eb6' },
  board: { name: 'Bảng vàng', icon: '🏆', pos: [17, 15], color: '#ffd400' },
  farm: { name: 'Nông trại', icon: '🥕', pos: [60, 4], color: '#8bc34a' },
  zoo: { name: 'Chuồng thú', icon: '🐮', pos: [38, 60], color: '#a1887f' },
  garage: { name: 'Trạm xe', icon: '🚲', pos: [-21, 29], color: '#29b6f6' },
  stage: { name: 'Sân khấu', icon: '🎤', pos: [0, -60], color: '#ab47bc' },
  beach: { name: 'Bãi biển', icon: '🏖️', pos: [-74, 6], color: '#ffcc80' },
  field: { name: 'Sân bóng mini', icon: '⚽', pos: [-26, -66], color: '#66bb6a' },
  lab: { name: 'Phòng tin học', icon: '💻', pos: [90, -150], color: '#1e88e5' },
  school: { name: 'Trường THCS', icon: '🏫', pos: [138, -179], color: '#f9a825' },
  hall: { name: 'Nhà thi đấu', icon: '🏟️', pos: [182, -150], color: '#c62828' },
  court: { name: 'Sân bóng rổ', icon: '🏀', pos: [134, -151], color: '#ef6c00' },
  camp: { name: 'Lửa trại', icon: '🔥', pos: [126, -118], color: '#ff7043' },
  stadium: { name: 'Sân bóng đá', icon: '🥅', pos: [148, -114], color: '#43a047' },
  park: { name: 'Sân chơi', icon: '🛝', pos: [-52, -44], color: '#4dd0e1' },
  home: { name: 'Về TinHocLab', icon: '🏠', pos: [0, 88], color: '#43a047' },
};
// Luống rau: 4 cột × 3 hàng quanh tâm Nông trại
export const PLOTS = [];
{ const [fx, fz] = ZONES.farm.pos; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) PLOTS.push({ i: PLOTS.length, x: fx - 9 + c * 6, z: fz - 6 + r * 6 }); }
// Chuồng thú
export const PENS = [
  { id: 'chicken', name: 'Chuồng gà', icon: '🐔', x: 22, z: 50, w: 9, d: 8, n: 6 },
  { id: 'cow', name: 'Chuồng bò', icon: '🐮', x: 38, z: 46, w: 11, d: 9, n: 3 },
  { id: 'pig', name: 'Chuồng heo', icon: '🐷', x: 54, z: 54, w: 10, d: 8, n: 4 },
  { id: 'sheep', name: 'Chuồng cừu', icon: '🐑', x: 46, z: 70, w: 11, d: 9, n: 4 },
  { id: 'rabbit', name: 'Chuồng thỏ', icon: '🐰', x: 28, z: 68, w: 8, d: 7, n: 5 },
];

export function buildWorld(scene) {
  const W = { colliders: [], triggers: [], labels: [], updaters: [], podium: [], arenaSpots: [], mannequins: [], seats: [], lamps: [], fishSpots: [], walkRects: [] };
  const seat = (x, z, y, face, kind = 'bench', extra = {}) => { const i = W.seats.length; W.seats.push({ i, x, z, y, face, kind, ...extra }); W.triggers.push({ id: 'seat', i, x, z, r: 1.25 }); };
  const root = new THREE.Group(); scene.add(root);
  const dyn = new THREE.Group(); scene.add(dyn); // các vật chuyển động – không gộp
  const col = (x, z, r) => W.colliders.push({ x, z, r });
  const wallCol = (x0, z0, x1, z1, r = 0.45) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.4))); for (let i = 0; i <= n; i++) col(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r); };
  const label = (id, text, icon, x, y, z) => W.labels.push({ id, text, icon, pos: new THREE.Vector3(x, y, z) });

  // ---------- nước & đảo ----------
  const water = W.water = mesh(new THREE.CircleGeometry(320, 64), new THREE.MeshStandardMaterial({ color: '#5ec8f2', roughness: 0.25, metalness: 0.1 }), 0, -0.9, 0, scene, false); water.rotation.x = -Math.PI / 2;
  mesh(new THREE.CylinderGeometry(ISLAND_R + 1.2, ISLAND_R - 1, 2.4, 72), mat('#b98a55'), 0, -1.25, 0, root);
  const grass = mesh(new THREE.CylinderGeometry(ISLAND_R + 1.2, ISLAND_R + 1.2, 0.3, 72), mat('#8fd46a'), 0, -0.15, 0, root, false); grass.name = 'ground';
  W.ground = grass;
  // bãi cát phía tây
  { const sand = mesh(new THREE.RingGeometry(ISLAND_R - 26, ISLAND_R + 1.2, 40, 1, Math.PI * 0.78, Math.PI * 0.44), mat('#f3dfae'), 0, 0.012, 0, root, false); sand.rotation.x = -Math.PI / 2; }
  for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, r = rnd() * (ISLAND_R - 4); const x = Math.cos(a) * r, z = Math.sin(a) * r; if (x < -60) continue; const p = mesh(new THREE.CircleGeometry(1.5 + rnd() * 3, 7), mat(rnd() > 0.5 ? '#84cc5f' : '#9adb74'), x, 0.01, z, root, false); p.rotation.x = -Math.PI / 2; }

  // ---------- quảng trường & đài phun nước ----------
  mesh(new THREE.CylinderGeometry(7, 7, 0.12, 24), mat('#e6dfd2'), 0, 0.02, 0, root, false);
  mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.7, 16), mat('#cfc6b6'), 0, 0.35, 0, root);
  const fw = mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.1, 16), new THREE.MeshStandardMaterial({ color: '#66d0ff', roughness: 0.1, emissive: '#1a7fb5', emissiveIntensity: 0.15 }), 0, 0.66, 0, dyn, false);
  mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 8), mat('#cfc6b6'), 0, 1.3, 0, root);
  mesh(new THREE.CylinderGeometry(1.0, 0.4, 0.3, 12), mat('#cfc6b6'), 0, 2.1, 0, root);
  const jet = mesh(new THREE.ConeGeometry(0.5, 1.4, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#bfeaff', transparent: true, opacity: 0.7, emissive: '#7fd3ff', emissiveIntensity: 0.4 }), 0, 2.9, 0, dyn, false);
  W.updaters.push((t) => { jet.scale.y = 1 + Math.sin(t * 4) * 0.12; fw.material.emissiveIntensity = 0.12 + Math.sin(t * 2) * 0.05; });
  col(0, 0, 2.8);

  // ---------- đường đá & đường nhựa ----------
  const stone = mat('#d9d4cb');
  const path = (x0, z0, x1, z1, w = 1) => {
    const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 1.6);
    for (let i = 0; i <= n; i++) { const t = i / n; const s = mesh(new THREE.CylinderGeometry((0.55 + rnd() * 0.2) * w, 0.6 * w, 0.12, 7), stone, x0 + (x1 - x0) * t + (rnd() - 0.5) * 0.7, 0.03, z0 + (z1 - z0) * t + (rnd() - 0.5) * 0.7, root, false); s.rotation.y = rnd() * 3; }
  };
  path(-5, -4, -15, -11); path(5, -4, 14, -13); path(-5, 5, -14, 12); path(5, 5, 13, 12);
  // đường nhựa vòng tròn
  { const road = mesh(new THREE.RingGeometry(ROAD_R - 2.6, ROAD_R + 2.6, 96), mat('#5b6168', { roughness: 0.95 }), 0, 0.02, 0, root, false); road.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; const d = mesh(new THREE.BoxGeometry(0.25, 0.02, 1.6), mat('#ffffff'), Math.cos(a) * ROAD_R, 0.04, Math.sin(a) * ROAD_R, root, false); d.rotation.y = -a; }
    for (const r of [ROAD_R - 2.75, ROAD_R + 2.75]) { const k = mesh(new THREE.RingGeometry(r - 0.18, r + 0.18, 96), mat('#e0e0e0'), 0, 0.03, 0, root, false); k.rotation.x = -Math.PI / 2; } }
  // các đường nhánh: đường đất rộng từ quảng trường ra đường vòng và tới các khu
  const lane = (x0, z0, x1, z1, w = 3, c = '#d7c9a8') => { const L = Math.hypot(x1 - x0, z1 - z0); const b = mesh(new THREE.BoxGeometry(w, 0.06, L), mat(c, { roughness: 1 }), (x0 + x1) / 2, 0.025, (z0 + z1) / 2, root, false); b.rotation.y = Math.atan2(x1 - x0, z1 - z0); };
  lane(0, 7, 0, ISLAND_R - 3, 3.2); lane(7, 0, 48, 2); lane(0, -7, 0, -54); lane(-6, 4, -17, 24); lane(12, 18, 32, 44); lane(-7, 0, -62, 4); lane(-14, -10, -46, -38); lane(30, -30, 60, -60, 5);

  // ---------- cây, bụi, đá, hoa ----------
  const tree = (x, z, kind = 'round', s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    if (kind === 'palm') { for (let i = 0; i < 5; i++) { const seg = mesh(new THREE.CylinderGeometry(0.22 * s, 0.28 * s, 1.1 * s, 6), mat('#a1785a'), i * 0.12 * s, (0.55 + i * 1.05) * s, 0, g); seg.rotation.z = -0.06 * i; } for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const l = mesh(new THREE.BoxGeometry(2.6 * s, 0.06, 0.7 * s), mat('#43a047'), 0.6 * s + Math.cos(a) * 1.1 * s, 5.4 * s, Math.sin(a) * 1.1 * s, g); l.rotation.y = -a; l.rotation.z = -0.35; } for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4; mesh(new THREE.IcosahedronGeometry(0.26 * s, 0), mat(k % 2 ? '#6d4c41' : '#7cb342'), 0.6 * s + Math.cos(a) * 0.35 * s, 5.05 * s, Math.sin(a) * 0.35 * s, g); } col(x, z, 0.6 * s); return g; }
    mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 1.6 * s, 6), mat('#8a5a35'), 0, 0.8 * s, 0, g);
    if (kind === 'pine') { mesh(new THREE.ConeGeometry(1.6 * s, 2.4 * s, 7), mat('#3e9b4f'), 0, 2.3 * s, 0, g); mesh(new THREE.ConeGeometry(1.2 * s, 1.9 * s, 7), mat('#47ad59'), 0, 3.4 * s, 0, g); }
    else if (kind === 'cherry') { for (let i = 0; i < 4; i++) mesh(new THREE.IcosahedronGeometry((0.9 + rnd() * 0.4) * s, 0), mat(i % 2 ? '#ffb3cf' : '#ff9cc2'), (rnd() - 0.5) * 1.4 * s, (2.2 + rnd() * 0.8) * s, (rnd() - 0.5) * 1.4 * s, g); }
    else if (kind === 'fruit') { mesh(new THREE.IcosahedronGeometry(1.5 * s, 0), mat('#5bbf5a'), 0, 2.6 * s, 0, g); for (let i = 0; i < 5; i++) mesh(new THREE.IcosahedronGeometry(0.18 * s, 0), mat('#ff7043'), (rnd() - 0.5) * 2 * s, (2 + rnd() * 1.5) * s, (rnd() - 0.5) * 2 * s, g); }
    else mesh(new THREE.IcosahedronGeometry(1.5 * s, 0), mat(rnd() > 0.5 ? '#5bbf5a' : '#6ccb63'), 0, 2.6 * s, 0, g);
    g.rotation.y = rnd() * 6; col(x, z, 0.8 * s); return g;
  };
  const bush = (x, z) => { const b = mesh(new THREE.IcosahedronGeometry(0.7 + rnd() * 0.3, 0), mat('#4fae55'), x, 0.5, z, root); b.scale.y = 0.75; };
  const rock = (x, z, s = 1) => { const r = mesh(new THREE.DodecahedronGeometry(0.6 * s, 0), mat('#a3a8ad'), x, 0.3 * s, z, root); r.rotation.set(rnd(), rnd(), rnd()); col(x, z, 0.6 * s); };
  const flowers = (x, z, n = 8) => { const cs = ['#ff5a7a', '#ffd400', '#ffffff', '#b36bff', '#ff8a3d']; for (let i = 0; i < n; i++) { const fx = x + (rnd() - 0.5) * 3, fz = z + (rnd() - 0.5) * 3; mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4), mat('#3d8b3d'), fx, 0.2, fz, root, false); mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), mat(cs[i % 5]), fx, 0.45, fz, root, false); } };
  // vùng không trồng cây (công trình, đường, khu chơi)
  const keep = [[0, 0, 9], [12, 30, 8], ...Object.entries(ZONES).map(([id, zz]) => [zz.pos[0], zz.pos[1], id === 'farm' ? 20 : id === 'zoo' ? 22 : id === 'beach' ? 16 : id === 'stage' ? 13 : id === 'park' ? 12 : id === 'field' ? 14 : 11]), [-72, -12, 5], [36, -36, 5], [44, -44, 5], [52, -52, 5], [58, -58, 6]];
  const onLane = (x, z) => Math.abs(x) < 3.5 && z > 5 || Math.abs(z) < 4 && x > 5 && x < 50 || Math.abs(x) < 3.5 && z < -5 && z > -56 || x < -5 && x > -64 && Math.abs(z - 4 * (-x / 62)) < 4;
  const away = (x, z) => keep.every(([a, b, r]) => Math.hypot(x - a, z - b) > r) && Math.abs(Math.hypot(x, z) - ROAD_R) > 4.5 && !onLane(x, z);
  let k = 0, tries = 0;
  while (k < 230 && tries++ < 5000) {
    const a = rnd() * Math.PI * 2, r = 12 + rnd() * (ISLAND_R - 15), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!away(x, z)) continue;
    if (x < -62) { if (rnd() < 0.5) tree(x, z, 'palm', 0.9 + rnd() * 0.3); k++; continue; }
    const t = rnd(); if (t < 0.3) tree(x, z, 'cherry', 0.9 + rnd() * 0.4); else if (t < 0.55) tree(x, z, 'round', 0.8 + rnd() * 0.5); else if (t < 0.72) tree(x, z, 'pine', 0.9 + rnd() * 0.5); else if (t < 0.78) tree(x, z, 'fruit', 0.9); else if (t < 0.9) bush(x, z); else rock(x, z, 0.7 + rnd());
    k++;
  }
  for (let i = 0; i < 60; i++) { const a = rnd() * Math.PI * 2, r = 9 + rnd() * 75, x = Math.cos(a) * r, z = Math.sin(a) * r; if (away(x, z) && x > -60) flowers(x, z, 5); }

  // ---------- hàng rào quanh đảo ----------
  const wood = mat('#c79058'), wood2 = mat('#a8743f');
  const N = 140;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, x = Math.cos(a) * (ISLAND_R - 1.2), z = Math.sin(a) * (ISLAND_R - 1.2);
    if (Math.abs(a - Math.PI / 2) < 0.03) continue; // lối ra cổng TinHocLab
    if (x < -70) continue; // bãi biển không có rào
    if (Math.abs(a - Math.PI * 1.75) < 0.05) continue; // lối lên cầu sang Đảo Học đường
    mesh(new THREE.BoxGeometry(0.25, 1.2, 0.25), wood2, x, 0.6, z, root);
    const a2 = ((i + 0.5) / N) * Math.PI * 2, len = (2 * Math.PI * (ISLAND_R - 1.2)) / N;
    for (const y of [0.45, 0.9]) { const r = mesh(new THREE.BoxGeometry(len, 0.12, 0.08), wood, Math.cos(a2) * (ISLAND_R - 1.2), y, Math.sin(a2) * (ISLAND_R - 1.2), root); r.rotation.y = -a2 + Math.PI / 2; }
  }

  // ---------- Thư viện Ôn luyện ----------
  {
    const [x, z] = ZONES.study.pos; const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    const face = Math.atan2(-x, -z); g.rotation.y = face;
    mesh(new THREE.CylinderGeometry(6.4, 6.6, 0.4, 10), mat('#d9cbb0'), 0, 0.2, 0, g);
    mesh(new THREE.CylinderGeometry(5.6, 5.6, 4, 10), mat('#f6e7c8'), 0, 2.4, 0, g);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 10; mesh(new THREE.BoxGeometry(0.5, 4, 0.5), mat('#c9a77a'), Math.sin(a) * 5.7, 2.4, Math.cos(a) * 5.7, g); }
    for (const [r, h, y, c] of [[7.6, 2.2, 5.4, '#ffcf3f'], [6.0, 1.9, 6.9, '#ffd95e'], [3.6, 1.6, 8.3, '#ffcf3f']]) mesh(new THREE.CylinderGeometry(r * 0.55, r, h, 10), mat(c), 0, y, 0, g);
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 6), mat('#6b4a2b'), 0, 9.6, 0, g); mesh(new THREE.IcosahedronGeometry(0.4, 0), mat('#7ed957'), 0, 10.3, 0, g);
    mesh(new THREE.BoxGeometry(2.2, 3, 0.4), mat('#8a5a35'), 0, 1.9, 5.55, g); mesh(new THREE.BoxGeometry(2.6, 0.3, 1.4), mat('#cfc6b6'), 0, 0.15, 6.6, g);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(1.2, 1.2, 0.3), mat('#9fdcff', { emissive: '#5bb8e6', emissiveIntensity: 0.2 }), s * 3.2, 2.8, 4.75, g).rotation.y = s * -0.55; }
    mesh(new THREE.BoxGeometry(3.4, 1.1, 0.25), new THREE.MeshStandardMaterial({ map: textTex('📚 ÔN LUYỆN', '#fff6db', '#7a4a12'), roughness: 0.8 }), 0, 4.0, 5.75, g);
    col(x, z, 6.4);
    const door = new THREE.Vector3(0, 0, 8.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), face).add(new THREE.Vector3(x, 0, z));
    W.triggers.push({ id: 'study', x: door.x, z: door.z, r: 3 });
    label('study', 'Khu ôn luyện', '📚', x, 11.5, z);
  }

  // ---------- Đấu trường ----------
  {
    const [x, z] = ZONES.arena.pos; const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    const R = 12, gateA = Math.atan2(-z, -x);
    W.arena = { x, z, R: R - 1.2, gateA };
    mesh(new THREE.CylinderGeometry(R, R, 0.16, 40), mat('#e9c98b'), 0, 0.05, 0, g, false);
    const ring = mesh(new THREE.RingGeometry(4.2, 4.8, 40), mat('#d4ad6a'), 0, 0.15, 0, g, false); ring.rotation.x = -Math.PI / 2;
    const em = mesh(new THREE.CircleGeometry(3, 6), new THREE.MeshStandardMaterial({ map: textTex('IC3', '#c94a3a', '#fff4d6', 80), roughness: 0.8 }), 0, 0.16, 0, g, false); em.rotation.x = -Math.PI / 2;
    const segs = 36, stoneM = mat('#cfc3b0'), stone2 = mat('#b9ab96'), red = mat('#d73b32'), blue = mat('#2f6fd6');
    const fg = new THREE.Group(); fg.position.copy(g.position); dyn.add(fg);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2; const d = Math.abs(((a - gateA + Math.PI * 3) % (2 * Math.PI)) - Math.PI); if (d < 0.32) continue;
      const sx = Math.cos(a) * R, sz = Math.sin(a) * R, len = (2 * Math.PI * R) / segs + 0.05;
      const wall = mesh(new THREE.BoxGeometry(len, 2.6, 1.2), i % 2 ? stoneM : stone2, sx, 1.3, sz, g); wall.rotation.y = -a + Math.PI / 2;
      const st = mesh(new THREE.BoxGeometry(len, 1.2, 1.6), stone2, Math.cos(a) * (R + 1.3), 0.6, Math.sin(a) * (R + 1.3), g); st.rotation.y = -a + Math.PI / 2;
      col(x + sx, z + sz, 1.2); col(x + Math.cos(a) * (R + 1.3), z + Math.sin(a) * (R + 1.3), 1.0);
      if (i % 4 === 0) { mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), mat('#6b4a2b'), sx, 2.5, sz, g); const f = mesh(new THREE.BoxGeometry(1.4, 0.9, 0.05), i % 8 ? red : blue, sx + Math.cos(a + 1.57) * 0.75, 4.4, sz + Math.sin(a + 1.57) * 0.75, fg); f.rotation.y = -a; W.updaters.push((t) => { f.rotation.y = -a + Math.sin(t * 3 + i) * 0.25; }); }
    }
    const gx = Math.cos(gateA) * R, gz = Math.sin(gateA) * R;
    for (const s of [-1, 1]) { const px = gx + Math.cos(gateA + Math.PI / 2) * 2.9 * s, pz = gz + Math.sin(gateA + Math.PI / 2) * 2.9 * s; mesh(new THREE.BoxGeometry(1.2, 5.2, 1.2), mat('#a33a2a'), px, 2.6, pz, g); col(x + px, z + pz, 0.9); }
    const lintel = mesh(new THREE.BoxGeometry(7.4, 1.3, 1.4), new THREE.MeshStandardMaterial({ map: textTex('⚔ ĐẤU TRƯỜNG', '#a33a2a', '#ffe08a'), roughness: 0.8 }), gx, 5.4, gz, g); lintel.rotation.y = -gateA + Math.PI / 2;
    const pdA = gateA + Math.PI, px = Math.cos(pdA) * 6.6, pz = Math.sin(pdA) * 6.6, side = new THREE.Vector3(Math.cos(pdA + Math.PI / 2), 0, Math.sin(pdA + Math.PI / 2));
    [[0, 1.6, '#ffd400'], [-2.2, 1.1, '#cfd6de'], [2.2, 0.7, '#e3a066']].forEach(([o, h, c], i) => {
      const bx = px + side.x * o, bz = pz + side.z * o;
      mesh(new THREE.BoxGeometry(2, h, 2), mat(c, { metalness: i === 0 ? 0.3 : 0.1 }), bx, h / 2, bz, g);
      const n = mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshStandardMaterial({ map: textTex(String(i + 1), c, '#1d1d1f', 90), roughness: 0.8 }), bx + Math.cos(gateA) * 1.01, h / 2, bz + Math.sin(gateA) * 1.01, g); n.rotation.y = -gateA + Math.PI / 2;
      W.podium.push(new THREE.Vector3(x + bx, h, z + bz));
    });
    for (let rg = 0; rg < 4; rg++) { const rr = 3.2 + rg * 2.1, n = 8 + rg * 6; for (let i = 0; i < n; i++) { const a = gateA + (i / n) * Math.PI * 2 + rg * 0.2; W.arenaSpots.push(new THREE.Vector3(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr)); } }
    W.triggers.push({ id: 'arena', x: x + Math.cos(gateA) * (R + 2.5), z: z + Math.sin(gateA) * (R + 2.5), r: 3.4 });
    label('arena', 'Đấu trường', '⚔️', x + gx, 7.6, z + gz);
  }

  // ---------- Tủ đồ thời trang ----------
  {
    const [x, z] = ZONES.closet.pos; const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    const face = Math.atan2(-x, -z); g.rotation.y = face;
    mesh(new THREE.BoxGeometry(7, 0.3, 5), mat('#e7d7bb'), 0, 0.15, 0, g);
    mesh(new THREE.BoxGeometry(6.6, 3.2, 0.3), mat('#ffffff'), 0, 1.9, -2.3, g);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.3, 3.4, 4.6), mat('#ffffff'), s * 3.3, 1.9, 0, g);
    for (let i = 0; i < 8; i++) { const st = mesh(new THREE.BoxGeometry(0.9, 0.12, 5.6), mat(i % 2 ? '#ffffff' : '#ff6aa6'), -3.15 + i * 0.9, 3.9, 0.2, g); st.rotation.x = 0.28; }
    for (let i = 0; i < 8; i++) mesh(new THREE.ConeGeometry(0.45, 0.5, 3), mat(i % 2 ? '#ffffff' : '#ff6aa6'), -3.15 + i * 0.9, 3.05, 3.05, g).rotation.x = Math.PI;
    mesh(new THREE.BoxGeometry(5.6, 0.12, 0.12), mat('#9aa0a6', { metalness: 0.6 }), 0, 3.0, -1.6, g);
    const cols = ['#e53935', '#1e88e5', '#ffd400', '#43a047', '#8e24aa', '#ff9800'];
    for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.8, 1.0, 0.1), mat(cols[i]), -2.4 + i * 0.95, 2.4, -1.6, g);
    mesh(new THREE.BoxGeometry(1.2, 2.4, 0.1), new THREE.MeshStandardMaterial({ color: '#dff4ff', roughness: 0.05, metalness: 0.8 }), 2.4, 1.6, -2.1, g);
    const sign = mesh(new THREE.BoxGeometry(3.6, 0.9, 0.2), new THREE.MeshStandardMaterial({ map: textTex('👕 TỦ ĐỒ', '#ff6aa6', '#ffffff'), roughness: 0.8 }), 0, 4.6, 2.6, g); sign.rotation.x = -0.1;
    for (const s of [-1, 1]) {
      const v = new THREE.Vector3(s * 4.6, 0, 2.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), face);
      const av = makeAvatar({ ...randomLook(), aura: s < 0 ? 'sparkle' : 'hearts', back: s < 0 ? 'butterfly' : 'angel' }); av.position.set(x + v.x, 0, z + v.z); av.rotation.y = face + s * 0.4; av.userData.pose = 'wave'; dyn.add(av); W.mannequins.push(av);
      mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 12), mat('#ffffff'), s * 4.6, 0.1, 2.2, g); col(x + v.x, z + v.z, 0.9);
    }
    col(x, z, 3.8);
    const door = new THREE.Vector3(0, 0, 5).applyAxisAngle(new THREE.Vector3(0, 1, 0), face).add(new THREE.Vector3(x, 0, z));
    W.triggers.push({ id: 'closet', x: door.x, z: door.z, r: 3 });
    label('closet', 'Tủ đồ thời trang', '👕', x, 6.2, z);
  }

  // ---------- Bảng vàng ----------
  {
    const [x, z] = ZONES.board.pos; const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    const face = Math.atan2(-x, -z); g.rotation.y = face;
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.4, 4.6, 0.4), wood2, s * 3, 2.3, 0, g);
    mesh(new THREE.BoxGeometry(6.6, 4, 0.3), mat('#7a5230'), 0, 3, 0, g);
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 300;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    mesh(new THREE.PlaneGeometry(6.1, 3.55), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), 0, 3, 0.16, g, false);
    mesh(new THREE.BoxGeometry(7.2, 0.5, 0.6), mat('#ffcf3f'), 0, 5.2, 0, g);
    W.board = { canvas, tex };
    const a = new THREE.Vector3(3, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), face); wallCol(x - a.x, z - a.z, x + a.x, z + a.z, 0.6);
    const front = new THREE.Vector3(0, 0, 3.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), face).add(new THREE.Vector3(x, 0, z));
    W.triggers.push({ id: 'board', x: front.x, z: front.z, r: 3 });
    label('board', 'Bảng vàng', '🏆', x, 6.4, z);
  }

  // ---------- ao vịt ----------
  {
    const px = 12, pz = 30;
    const pond = mesh(new THREE.CircleGeometry(5, 18), new THREE.MeshStandardMaterial({ color: '#4fc3f7', roughness: 0.15, metalness: 0.1 }), px, 0.04, pz, root, false); pond.rotation.x = -Math.PI / 2;
    const rim = mesh(new THREE.RingGeometry(5, 5.6, 18), mat('#cfc6b6'), px, 0.05, pz, root, false); rim.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 5; i++) { const l = mesh(new THREE.CircleGeometry(0.6, 6), mat('#58b05a'), px + (rnd() - 0.5) * 6, 0.07, pz + (rnd() - 0.5) * 6, root, false); l.rotation.x = -Math.PI / 2; }
    col(px, pz, 5.2); W.pond = { x: px, z: pz, r: 4 };
    for (const a of [0.3, 2.0, 3.6, 5.2]) W.fishSpots.push({ x: px + Math.cos(a) * 6.1, z: pz + Math.sin(a) * 6.1, face: Math.atan2(-Math.cos(a), -Math.sin(a)), water: 'pond' });
  }

  // ---------- NÔNG TRẠI ----------
  {
    const [fx, fz] = ZONES.farm.pos;
    // nền đất & hàng rào thấp
    mesh(new THREE.BoxGeometry(28, 0.08, 22), mat('#c8b07a', { roughness: 1 }), fx, 0.03, fz, root, false);
    for (const p of PLOTS) { mesh(new THREE.BoxGeometry(4.2, 0.3, 4.2), mat('#7a5230'), p.x, 0.12, p.z, root, false); mesh(new THREE.BoxGeometry(3.8, 0.1, 3.8), mat('#5d3d22', { roughness: 1 }), p.x, 0.3, p.z, root, false); W.triggers.push({ id: 'plot', i: p.i, x: p.x, z: p.z, r: 2.6 }); }
    // nhà kho đỏ
    { const bx = fx + 20, bz = fz - 8; const g = new THREE.Group(); g.position.set(bx, 0, bz); g.rotation.y = -Math.PI / 2; root.add(g);
      mesh(new THREE.BoxGeometry(8, 5, 7), mat('#c62828'), 0, 2.5, 0, g); const roof = mesh(new THREE.CylinderGeometry(4.3, 4.3, 7.4, 3, 1, false), mat('#5d4037'), 0, 6.1, 0, g); roof.rotation.set(Math.PI / 2, 0, Math.PI / 6); roof.scale.set(1, 1, 0.55);
      mesh(new THREE.BoxGeometry(3, 3.6, 0.2), mat('#ffffff'), 0, 1.8, 3.55, g); mesh(new THREE.BoxGeometry(2.7, 3.3, 0.22), mat('#8d1f1f'), 0, 1.8, 3.56, g);
      for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.2, 3.6, 0.24), mat('#ffffff'), s * 0, 1.8, 3.58, g).rotation.z = s * 0.73;
      mesh(new THREE.BoxGeometry(4.6, 0.9, 0.2), new THREE.MeshStandardMaterial({ map: textTex('🥕 NÔNG TRẠI', '#fff8e1', '#5d4037'), roughness: 0.8 }), 0, 4.4, 3.6, g);
      col(bx, bz, 4.6); for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.6, 0.6, 1, 10), mat('#ffd54f'), bx - 4.5, 0.5 + i * 0.02, bz + 3 - i * 1.4, root).rotation.z = Math.PI / 2; }
    // cối xay gió
    { const mx = fx + 16, mz = fz + 14; mesh(new THREE.CylinderGeometry(1.4, 2.2, 8, 8), mat('#f5f0e6'), mx, 4, mz, root); mesh(new THREE.ConeGeometry(1.9, 2, 8), mat('#8d6e63'), mx, 9, mz, root); col(mx, mz, 2.3);
      const hub = new THREE.Group(); hub.position.set(mx - 1.6, 7, mz); hub.rotation.y = Math.PI / 2; dyn.add(hub); for (let i = 0; i < 4; i++) { const b = mesh(new THREE.BoxGeometry(0.5, 4.6, 0.1), mat('#ffffff'), 0, 2.4, 0, new THREE.Group()); const arm = b.parent; arm.rotation.z = (i * Math.PI) / 2; hub.add(arm); }
      W.updaters.push((t) => { hub.rotation.z = t * 0.8; }); }
    // bù nhìn
    { const sx = fx - 14, sz = fz + 8; mesh(new THREE.BoxGeometry(0.2, 3, 0.2), mat('#8d6e63'), sx, 1.5, sz, root); mesh(new THREE.BoxGeometry(2.4, 0.2, 0.2), mat('#8d6e63'), sx, 2.3, sz, root); mesh(new THREE.BoxGeometry(1, 1.2, 0.5), mat('#1e88e5'), sx, 2.2, sz, root); mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mat('#ffe0b2'), sx, 3.1, sz, root); mesh(new THREE.ConeGeometry(0.8, 0.5, 10), mat('#e8c46a'), sx, 3.6, sz, root); col(sx, sz, 0.5); }
    // thùng tưới & giếng
    { const wx = fx - 14, wz = fz - 6; mesh(new THREE.CylinderGeometry(1.2, 1.3, 1, 10), mat('#a3a8ad'), wx, 0.5, wz, root); mesh(new THREE.CircleGeometry(1, 10), mat('#4fc3f7'), wx, 1.02, wz, root, false).rotation.x = -Math.PI / 2; for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.2, 2.6, 0.2), mat('#8d6e63'), wx + s * 1.1, 1.8, wz, root); mesh(new THREE.BoxGeometry(2.8, 0.7, 1.6), mat('#8d6e63'), wx, 3.3, wz, root); col(wx, wz, 1.4); }
    // rào gỗ thấp quanh nông trại (chừa lối vào phía tây và nam)
    const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2); for (let i = 0; i <= n; i++) mesh(new THREE.BoxGeometry(0.2, 1, 0.2), wood2, x0 + ((x1 - x0) * i) / n, 0.5, z0 + ((z1 - z0) * i) / n, root); const r = mesh(new THREE.BoxGeometry(0.08, 0.1, L), wood, (x0 + x1) / 2, 0.75, (z0 + z1) / 2, root); r.rotation.y = Math.atan2(x1 - x0, z1 - z0); wallCol(x0, z0, x1, z1, 0.3); };
    fence(fx - 14, fz - 11, fx + 14, fz - 11); fence(fx + 14, fz - 11, fx + 14, fz + 11); fence(fx - 14, fz + 11, fx - 3, fz + 11); fence(fx + 3, fz + 11, fx + 14, fz + 11); fence(fx - 14, fz - 11, fx - 14, fz - 3); fence(fx - 14, fz + 3, fx - 14, fz + 11);
    label('farm', 'Nông trại', '🥕', fx, 6, fz - 12);
  }

  // ---------- CHUỒNG THÚ ----------
  {
    const [zx, zz] = ZONES.zoo.pos;
    mesh(new THREE.CylinderGeometry(20, 20, 0.06, 32), mat('#cdb991', { roughness: 1 }), zx, 0.02, zz, root, false);
    W.pens = [];
    for (const p of PENS) {
      const hw = p.w / 2, hd = p.d / 2, gnd = p.id === 'pig' ? '#8d6e63' : p.id === 'chicken' ? '#d7c49a' : '#9ccc65';
      mesh(new THREE.BoxGeometry(p.w, 0.06, p.d), mat(gnd, { roughness: 1 }), p.x, 0.05, p.z, root, false);
      // cổng trước hướng về tâm khu chuồng
      const toC = Math.atan2(zx - p.x, zz - p.z); const front = new THREE.Vector3(Math.sin(toC), 0, Math.cos(toC));
      const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
      for (let s = 0; s < 4; s++) {
        const [ax, az] = corners[s], [bx, bz] = corners[(s + 1) % 4];
        const x0 = p.x + ax, z0 = p.z + az, x1 = p.x + bx, z1 = p.z + bz, L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 1.5);
        for (let i = 0; i <= n; i++) mesh(new THREE.BoxGeometry(0.22, 1.3, 0.22), wood2, x0 + ((x1 - x0) * i) / n, 0.65, z0 + ((z1 - z0) * i) / n, root);
        for (const y of [0.5, 1.0]) { const r = mesh(new THREE.BoxGeometry(0.1, 0.12, L), wood, (x0 + x1) / 2, y, (z0 + z1) / 2, root); r.rotation.y = Math.atan2(x1 - x0, z1 - z0); }
        wallCol(x0, z0, x1, z1, 0.35);
      }
      // máng ăn ở cạnh trước (bên trong); khoảng cách từ tâm tới rào theo hướng 'front'
      const edge = Math.min(hw / Math.max(1e-3, Math.abs(front.x)), hd / Math.max(1e-3, Math.abs(front.z)));
      const tx = p.x + front.x * (edge - 1.1), tz = p.z + front.z * (edge - 1.1);
      const trough = mesh(new THREE.BoxGeometry(2, 0.5, 0.7), mat('#8d6e63'), tx, 0.25, tz, root); trough.rotation.y = toC + Math.PI / 2;
      // chuồng nhỏ / nhà
      const hx = p.x - front.x * (edge - 1.7), hz = p.z - front.z * (edge - 1.7);
      const house = penHouse(p.id); house.position.set(hx, 0, hz); house.rotation.y = toC; root.add(house); col(hx, hz, p.id === 'cow' ? 2.4 : 1.8);
      // biển tên
      const sx = p.x + front.x * (edge + 1.2), sz = p.z + front.z * (edge + 1.2);
      mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), wood2, sx + 1.4, 0.8, sz, root);
      const sg = mesh(new THREE.BoxGeometry(2.8, 0.7, 0.1), new THREE.MeshStandardMaterial({ map: textTex(p.icon + ' ' + p.name.toUpperCase(), '#fff8e1', '#5d4037', 52), roughness: 0.8 }), sx + 1.4, 1.75, sz, root); sg.rotation.y = toC;
      W.pens.push({ ...p, hw: hw - 0.8, hd: hd - 0.8, trough: new THREE.Vector3(tx, 0, tz), house: new THREE.Vector3(hx, 0, hz) });
      W.triggers.push({ id: 'pen', pen: p.id, x: p.x + front.x * (edge + 2), z: p.z + front.z * (edge + 2), r: 3.2 });
    }
    label('zoo', 'Chuồng thú', '🐮', zx, 6, zz);
  }

  // ---------- TRẠM XE ----------
  {
    const [x, z] = ZONES.garage.pos; const g = new THREE.Group(); g.position.set(x, 0, z); const face = Math.atan2(-x, -z) + Math.PI * 0.15; g.rotation.y = face; root.add(g);
    mesh(new THREE.BoxGeometry(10, 0.2, 7), mat('#cfd8dc'), 0, 0.1, 0, g);
    for (const [px, pz] of [[-4.6, -3.2], [4.6, -3.2], [-4.6, 3.2], [4.6, 3.2]]) mesh(new THREE.CylinderGeometry(0.2, 0.2, 4, 8), mat('#90a4ae'), px, 2, pz, g);
    mesh(new THREE.BoxGeometry(10.6, 0.3, 7.6), mat('#29b6f6'), 0, 4.1, 0, g);
    mesh(new THREE.BoxGeometry(5, 0.9, 0.2), new THREE.MeshStandardMaterial({ map: textTex('🚲 TRẠM XE', '#29b6f6', '#ffffff'), roughness: 0.8 }), 0, 4.8, 3.6, g);
    for (let i = 0; i < 4; i++) { const c = ['#e53935', '#ffd400', '#43a047', '#1e88e5'][i]; mesh(new THREE.BoxGeometry(1.4, 0.9, 2.2), mat(c), -3.4 + i * 2.3, 0.65, -1.2, g); mesh(new THREE.BoxGeometry(1.1, 0.5, 1), mat(c), -3.4 + i * 2.3, 1.3, -1.4, g); for (const [wx, wz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), mat('#263238'), -3.4 + i * 2.3 + wx, 0.28, -1.2 + wz, g).rotation.z = Math.PI / 2; }
    const v = (a, b) => new THREE.Vector3(a, 0, b).applyAxisAngle(new THREE.Vector3(0, 1, 0), face).add(new THREE.Vector3(x, 0, z));
    for (const [a, b] of [[-4.6, -3.2], [4.6, -3.2], [-4.6, 3.2], [4.6, 3.2]]) { const q = v(a, b); col(q.x, q.z, 0.4); }
    for (let i = 0; i < 4; i++) { const q = v(-3.4 + i * 2.3, -1.2); col(q.x, q.z, 1.2); }
    const d = v(0, 5.5); W.triggers.push({ id: 'garage', x: d.x, z: d.z, r: 3.2 });
    label('garage', 'Trạm xe', '🚲', x, 6.2, z);
  }

  // ---------- SÂN KHẤU ----------
  {
    const [x, z] = ZONES.stage.pos;
    mesh(new THREE.BoxGeometry(16, 1, 9), mat('#6a1b9a'), x, 0.5, z - 2, root); mesh(new THREE.BoxGeometry(16.4, 0.12, 9.4), mat('#ce93d8'), x, 1.02, z - 2, root, false);
    mesh(new THREE.BoxGeometry(16, 7, 0.6), mat('#4a148c'), x, 3.5, z - 6.6, root);
    mesh(new THREE.BoxGeometry(9, 2, 0.2), new THREE.MeshStandardMaterial({ map: textTex('🎤 SÂN KHẤU', '#4a148c', '#ffd400'), roughness: 0.8 }), x, 5.6, z - 6.25, root);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(1.6, 3, 1.4), mat('#212121'), x + s * 9.2, 1.5, z - 4, root); for (const y of [0.9, 2.1]) mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12), mat('#616161'), x + s * 9.2, y, z - 3.28, root).rotation.x = Math.PI / 2; col(x + s * 9.2, z - 4, 1.2); }
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const bx = x + s * 3.5, bz = z + 6 + i * 2.4; mesh(new THREE.BoxGeometry(4, 0.4, 0.8), mat('#a1887f'), bx, 0.45, bz, root); mesh(new THREE.BoxGeometry(4, 0.6, 0.12), mat('#8d6e63'), bx, 0.95, bz + 0.42, root); for (const lx of [-1.7, 1.7]) mesh(new THREE.BoxGeometry(0.15, 0.3, 0.7), mat('#6d4c41'), bx + lx, 0.15, bz, root); for (const o of [-1.3, 0, 1.3]) seat(bx + o, bz, 0.65, Math.PI, 'stage'); }
    // đàn piano trên sân khấu
    { const g = new THREE.Group(); g.position.set(x - 5.2, 1.05, z - 3.2); g.rotation.y = 0.35; root.add(g); mesh(new THREE.BoxGeometry(2.2, 1.3, 0.9), mat('#1d1d1f', { roughness: 0.3 }), 0, 0.85, -0.2, g); mesh(new THREE.BoxGeometry(2.0, 0.08, 0.35), mat('#ffffff'), 0, 0.95, 0.38, g); for (let k = 0; k < 9; k++) if (k % 7 !== 2 && k % 7 !== 6) mesh(new THREE.BoxGeometry(0.1, 0.06, 0.2), mat('#1d1d1f'), -0.9 + k * 0.23 + 0.11, 1.0, 0.32, g); for (const lx of [-0.95, 0.95]) mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), mat('#1d1d1f'), lx, 0.3, 0.3, g); mesh(new THREE.BoxGeometry(1.2, 0.1, 0.5), mat('#5d4037'), 0, 0.5, 1.0, g);
      const fp = new THREE.Vector3(0, 0, 1.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.35); W.piano = { x: x - 5.2 + fp.x, z: z - 3.2 + fp.z, face: 0.35 + Math.PI, y: 1.05 }; W.triggers.push({ id: 'piano', x: W.piano.x, z: W.piano.z, r: 1.6 }); col(x - 5.2, z - 3.4, 1.1); }
    // đèn sân khấu đổi màu
    const lamps = []; for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), x - 6 + i * 3, 6.8, z - 6.1, dyn, false); lamps.push(l); }
    const hues = ['#ff5252', '#ffd400', '#69f0ae', '#40c4ff', '#e040fb']; W.updaters.push((t) => lamps.forEach((l, i) => l.material.color.set(hues[(Math.floor(t * 2) + i) % 5])));
    wallCol(x - 8, z - 6.6, x + 8, z - 6.6, 0.5);
    W.stage = { x, z: z - 2, y: 1.05, w: 7.5, d: 4.2 };
    W.triggers.push({ id: 'stage', x, z: z + 3.6, r: 3.5 });
    label('stage', 'Sân khấu', '🎤', x, 8.5, z - 6);
  }

  // ---------- BÃI BIỂN ----------
  {
    const [x, z] = ZONES.beach.pos;
    const ucols = ['#e53935', '#1e88e5', '#ffd400', '#43a047'];
    for (let i = 0; i < 4; i++) { const ux = x - 2 + (i % 2) * 7, uz = z - 9 + i * 6; mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), mat('#eeeeee'), ux, 1.5, uz, root); const u = mesh(new THREE.ConeGeometry(2, 0.9, 8), mat(ucols[i]), ux, 3.1, uz, root); u.rotation.y = 0.2; const ch = mesh(new THREE.BoxGeometry(1, 0.2, 2.2), mat('#ffffff'), ux + 1.4, 0.4, uz, root); ch.rotation.x = -0.2; col(ux, uz, 0.4); seat(ux + 1.4, uz, 0.55, Math.PI * 1.5, 'beach'); }
    // lửa trại & khúc gỗ để ngồi
    { const fx = -72, fz = -12; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; mesh(new THREE.DodecahedronGeometry(0.28, 0), mat('#9e9e9e'), fx + Math.cos(a) * 0.9, 0.15, fz + Math.sin(a) * 0.9, root); }
      for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6), mat('#6d4c41'), fx, 0.25, fz, root); l.rotation.set(Math.PI / 2 - 0.5, (i * Math.PI) / 3, 0); }
      const fire = new THREE.Group(); fire.position.set(fx, 0.25, fz); dyn.add(fire); const flames = [];
      for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.25 + (i % 2) * 0.1, 0.9, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb300' : '#ff5722', transparent: true, opacity: 0.85 })); f.position.set(Math.cos(i) * 0.15, 0.45, Math.sin(i) * 0.15); fire.add(f); flames.push(f); }
      const light = new THREE.PointLight('#ff9a3c', 0, 14, 1.6); light.position.set(fx, 1.4, fz); dyn.add(light);
      W.updaters.push((t) => { flames.forEach((f, i) => { f.scale.set(1, 0.7 + Math.sin(t * 12 + i * 2) * 0.25 + Math.random() * 0.1, 1); f.rotation.y = t * 2 + i; }); light.intensity = (W.fireLight || 0) * (2.4 + Math.sin(t * 20) * 0.4); });
      W.fire = { x: fx, z: fz }; col(fx, fz, 1.1);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4, lx = fx + Math.cos(a) * 2.6, lz = fz + Math.sin(a) * 2.6; const lg = mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 8), mat('#8d6e63'), lx, 0.3, lz, root); lg.rotation.set(0, -a, Math.PI / 2); seat(lx, lz, 0.6, Math.atan2(fx - lx, fz - lz), 'log'); } }
    // cầu cảng gỗ ra biển (câu cá)
    { const x0 = -(ISLAND_R - 6), x1 = -(ISLAND_R + 15), pz = 18; const L = x0 - x1; mesh(new THREE.BoxGeometry(L, 0.15, 3), mat('#a1785a'), (x0 + x1) / 2, 0.22, pz, root);
      for (let i = 0; i < L; i += 1.1) mesh(new THREE.BoxGeometry(0.06, 0.02, 3), mat('#7a5a3a'), x0 - i, 0.3, pz, root, false);
      for (let i = 0; i <= L; i += 3) for (const s of [-1.4, 1.4]) mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.6, 6), mat('#6d4c41'), x0 - i, -0.9, pz + s, root);
      for (const s of [-1.45, 1.45]) { mesh(new THREE.BoxGeometry(L - 4, 0.08, 0.08), mat('#8d6e63'), (x0 + x1) / 2 - 2, 1.0, pz + s, root); for (let i = 4; i <= L; i += 3) mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), mat('#8d6e63'), x0 - i, 0.65, pz + s, root); }
      W.walkRects.push({ x0: x1 + 0.5, x1: x0 + 1, z0: pz - 1.2, z1: pz + 1.2, y: 0.3 });
      W.fishSpots.push({ x: x1 + 1.3, z: pz, face: -Math.PI / 2, water: 'sea' }); W.fishSpots.push({ x: x1 + 4, z: pz - 1, face: Math.PI, water: 'sea' }); }
    for (let i = 0; i < 6; i++) { const s = mesh(new THREE.ConeGeometry(0.25, 0.3, 5), mat(['#ffab91', '#fff59d', '#f8bbd0'][i % 3]), x - 6 + rnd() * 12, 0.15, z - 12 + rnd() * 24, root); s.rotation.z = Math.PI / 2; }
    { const c = mesh(new THREE.CylinderGeometry(1.6, 1.8, 1, 8), mat('#f3dfae'), x + 6, 0.5, z + 12, root); col(x + 6, z + 12, 1.8); mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), mat('#f3dfae'), x + 6, 1.4, z + 12, root); }
    label('beach', 'Bãi biển', '🏖️', x, 5, z);
    // hàng dừa ven bờ
    for (let a = Math.PI - 0.56; a <= Math.PI + 0.56; a += 0.075) { const rr = ISLAND_R - 3.2 - (Math.floor(a * 40) % 3) * 1.6, px = Math.cos(a) * rr, pz = Math.sin(a) * rr; if (Math.abs(pz - 18) < 4 || Math.hypot(px + 72, pz + 12) < 5) continue; if (rnd() < 0.8) tree(px, pz, 'palm', 0.95 + rnd() * 0.35); }
    // ghế ngắm biển (ngồi xuống là camera quay ra biển)
    for (const a of [Math.PI - 0.47, Math.PI - 0.43, Math.PI - 0.27, Math.PI - 0.23, Math.PI + 0.13, Math.PI + 0.17, Math.PI + 0.36, Math.PI + 0.4]) {
      const rr = ISLAND_R - 6.2, px = Math.cos(a) * rr, pz = Math.sin(a) * rr, f = Math.atan2(px, pz), g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = f; root.add(g);
      mesh(new THREE.BoxGeometry(0.8, 0.12, 1.9), mat(['#ef5350', '#29b6f6', '#ffca28', '#66bb6a'][Math.floor(a * 10) % 4]), 0, 0.36, 0, g); mesh(new THREE.BoxGeometry(0.8, 0.1, 0.8), mat('#fafafa'), 0, 0.62, -0.75, g).rotation.x = -0.9;
      for (const [lx, lz] of [[-0.35, -0.8], [0.35, -0.8], [-0.35, 0.8], [0.35, 0.8]]) mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), mat('#8d6e63'), lx, 0.16, lz, g);
      seat(px, pz, 0.62, f, 'view');
    }
    // vùng tắm biển: bãi cát thoai thoải rồi nước sâu dần (bơi được)
    W.swim = { a: Math.PI, da: 0.6, r0: ISLAND_R - 3, r1: ISLAND_R + 16 };
    { const buoys = []; for (let a = Math.PI - 0.58; a <= Math.PI + 0.58; a += 0.05) { const b = mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(buoys.length % 2 ? '#ffffff' : '#ff3d00'), Math.cos(a) * (ISLAND_R + 16.4), -0.75, Math.sin(a) * (ISLAND_R + 16.4), dyn, false); b.userData.p = a * 7; buoys.push(b); }
      W.updaters.push((t) => buoys.forEach((b) => (b.position.y = -0.78 + Math.sin(t * 1.6 + b.userData.p) * 0.08))); }
  }

  // ---------- SÂN CHƠI ----------
  {
    const [x, z] = ZONES.park.pos;
    mesh(new THREE.CylinderGeometry(10, 10, 0.06, 28), mat('#ffe0b2', { roughness: 1 }), x, 0.02, z, root, false);
    // cầu trượt
    { const g = new THREE.Group(); g.position.set(x - 4, 0, z - 2); root.add(g); mesh(new THREE.BoxGeometry(2, 3, 2), mat('#ff7043'), 0, 1.5, 0, g); const s = mesh(new THREE.BoxGeometry(1.4, 0.15, 5), mat('#ffd400'), 0, 1.5, 3, g); s.rotation.x = 0.6; for (const sx of [-0.72, 0.72]) { const r = mesh(new THREE.BoxGeometry(0.1, 0.3, 5), mat('#ffb300'), sx, 1.62, 3, g); r.rotation.x = 0.6; } for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(1.4, 0.12, 0.3), mat('#42a5f5'), 0, 0.4 + i * 0.6, -1.4, g); col(x - 4, z - 2, 1.6);
      W.slide = { ladder: [x - 4, z - 4], top: [x - 4, 3.05, z - 2], start: [x - 4, 2.95, z - 1.0], end: [x - 4, 0.1, z + 3.1], out: [x - 4, z + 4.2] }; W.triggers.push({ id: 'slide', x: x - 4, z: z - 4.2, r: 1.5 }); }
    // xích đu
    { const sx = x + 4, sz = z - 3; for (const s of [-1, 1]) { const a = mesh(new THREE.BoxGeometry(0.2, 4, 0.2), mat('#42a5f5'), sx + s * 2.4, 2, sz, root); a.rotation.z = s * 0.1; } mesh(new THREE.BoxGeometry(5.2, 0.2, 0.2), mat('#42a5f5'), sx, 3.9, sz, root);
      for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx + s * 1.1, 3.8, sz); dyn.add(piv); mesh(new THREE.BoxGeometry(0.04, 2.8, 0.04), mat('#9e9e9e'), -0.35, -1.4, 0, piv); mesh(new THREE.BoxGeometry(0.04, 2.8, 0.04), mat('#9e9e9e'), 0.35, -1.4, 0, piv); mesh(new THREE.BoxGeometry(0.9, 0.12, 0.5), mat('#ef5350'), 0, -2.8, 0, piv); W.updaters.push((t) => { piv.rotation.x = Math.sin(t * 1.6 + s) * 0.35; }); seat(sx + s * 1.1, sz, 1.06, 0, 'swing', { piv }); }
      col(sx - 2.4, sz, 0.4); col(sx + 2.4, sz, 0.4); }
    // bập bênh & hộp cát
    { const g = new THREE.Group(); g.position.set(x + 3, 0, z + 5); dyn.add(g); mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat('#8d6e63'), 0, 0.3, 0, root === g ? g : (() => { const h = new THREE.Group(); h.position.copy(g.position); root.add(h); return h; })()); const b = new THREE.Group(); b.position.y = 0.6; g.add(b); mesh(new THREE.BoxGeometry(5, 0.15, 0.5), mat('#66bb6a'), 0, 0, 0, b); for (const ex of [-2.1, 2.1]) mesh(new THREE.BoxGeometry(0.1, 0.4, 0.4), mat('#ffd400'), ex + (ex > 0 ? -0.35 : 0.35), 0.25, 0, b); W.updaters.push((t) => { b.rotation.z = Math.sin(t * 1.4) * 0.25; }); col(x + 3, z + 5, 0.6); for (const sd of [-1, 1]) seat(x + 3 + sd * 2.2, z + 5, 0.7, sd < 0 ? Math.PI / 2 : -Math.PI / 2, 'seesaw', { g, b, side: sd }); }
    { mesh(new THREE.BoxGeometry(5, 0.4, 5), mat('#a1887f'), x - 5, 0.2, z + 5, root); mesh(new THREE.BoxGeometry(4.4, 0.42, 4.4), mat('#f3dfae'), x - 5, 0.22, z + 5, root, false); }
    label('park', 'Sân chơi', '🛝', x, 6, z);
  }

  // ---------- SÂN BÓNG ----------
  {
    const [x, z] = ZONES.field.pos, FW = 22, FD = 14;
    mesh(new THREE.BoxGeometry(FW, 0.05, FD), mat('#4caf50', { roughness: 1 }), x, 0.03, z, root, false);
    for (let i = 0; i < 11; i++) if (i % 2) mesh(new THREE.BoxGeometry(2, 0.051, FD), mat('#43a047', { roughness: 1 }), x - FW / 2 + 1 + i * 2, 0.031, z, root, false);
    const line = mat('#ffffff'); for (const [w2, d2, lx, lz] of [[FW, 0.15, 0, -FD / 2], [FW, 0.15, 0, FD / 2], [0.15, FD, -FW / 2, 0], [0.15, FD, FW / 2, 0], [0.15, FD, 0, 0]]) mesh(new THREE.BoxGeometry(w2, 0.06, d2), line, x + lx, 0.04, z + lz, root, false);
    const cr = mesh(new THREE.RingGeometry(2.2, 2.4, 28), line, x, 0.07, z, root, false); cr.rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) { const gx = x + s * (FW / 2 + 0.2); for (const gz of [-1.8, 1.8]) { mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), line, gx, 0.8, z + gz, root); col(gx, z + gz, 0.2); } mesh(new THREE.BoxGeometry(0.12, 0.12, 3.8), line, gx, 1.6, z, root); const net = mesh(new THREE.BoxGeometry(1.0, 1.6, 3.6), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }), gx + s * 0.5, 0.8, z, root, false); net.castShadow = false; wallCol(gx + s * 1.0, z - 1.8, gx + s * 1.0, z + 1.8, 0.2); }
    for (const [a, b, c, d] of [[x - FW / 2 - 1.5, z - FD / 2 - 1, x + FW / 2 + 1.5, z - FD / 2 - 1], [x - FW / 2 - 1.5, z + FD / 2 + 1, x + FW / 2 + 1.5, z + FD / 2 + 1]]) { const L = c - a; mesh(new THREE.BoxGeometry(L, 0.5, 0.15), mat('#ffffff'), (a + c) / 2, 0.25, b, root); }
    W.field = { x, z, w: FW / 2, d: FD / 2, goal: 1.8 };
    label('field', 'Sân bóng', '⚽', x, 5, z - FD / 2 - 2);
  }

  // ---------- cổng về TinHocLab ----------
  {
    const gz = ISLAND_R - 2;
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.6, 4, 0.6), mat('#2e7d32'), s * 2.2, 2, gz, root); col(s * 2.2, gz, 0.5); }
    mesh(new THREE.BoxGeometry(5.4, 1, 0.5), new THREE.MeshStandardMaterial({ map: textTex('🏠 TinHocLab', '#2e7d32', '#ffffff'), roughness: 0.8 }), 0, 4.1, gz, root);
    W.triggers.push({ id: 'home', x: 0, z: gz - 2.5, r: 2.6 });
  }
  // đèn đường dọc lối chính và quanh đường vòng
  const lamp = (x, z) => { W.lamps.push({ x, z, y: 3.1 }); mesh(new THREE.CylinderGeometry(0.1, 0.12, 3, 6), mat('#3a3f45'), x, 1.5, z, root); mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mat('#fff3b0', { emissive: '#ffd54f', emissiveIntensity: 0.6 }), x, 3.1, z, root); col(x, z, 0.3); };
  for (const z of [12, 20, 30, 50, 62, 74]) for (const s of [-1, 1]) lamp(s * 2.6, z);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + 0.07; lamp(Math.cos(a) * (ROAD_R + 3.6), Math.sin(a) * (ROAD_R + 3.6)); }
  // ghế đá
  for (const [bx, bz, ry] of [[-5, 10, 0], [5, 10, 0], [-9, -2, Math.PI / 2], [9, -2, Math.PI / 2], [-30, 0, Math.PI / 2], [30, 26, 0.6], [-46, -36, 0.8], [-58, -50, -0.6]]) { const b = mesh(new THREE.BoxGeometry(2.4, 0.2, 0.8), mat('#bcaaa4'), bx, 0.6, bz, root); b.rotation.y = ry; mesh(new THREE.BoxGeometry(0.3, 0.6, 0.6), mat('#9e9e9e'), bx, 0.3, bz, root);
    const ax = Math.cos(ry), az = -Math.sin(ry); let fx = Math.sin(ry), fz = Math.cos(ry); if (fx * -bx + fz * -bz < 0) { fx = -fx; fz = -fz; } const face = Math.atan2(fx, fz);
    for (const o of [-0.6, 0.6]) seat(bx + ax * o, bz + az * o, 0.7, face, 'bench'); }

  W.fields = [W.field];
  W.islands = ISLANDS; W.segs = [{ a: [0, ISLAND_R - 8], b: [0, ISLAND_R - 1.2], w: 1.6 }, { a: BRIDGE.a, b: BRIDGE.b, w: BRIDGE.w }];
  W.bldg = buildSchool(W, { scene, root, dyn, mesh, mat, col, wallCol, label, seat, textTex, tree, rnd });
  W.root = root; W.dyn = dyn; W.mat = mat;
  mergeStatic(root);
  return W;
}

// Gộp mọi khối tĩnh cùng vật liệu thành một lưới để vẽ nhanh (hàng nghìn khối → vài chục lần vẽ)
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const groups = new Map(), toRemove = [];
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.map) return;
    const key = o.material.uuid + (o.castShadow ? 's' : 'n');
    if (!groups.has(key)) groups.set(key, { m: o.material, cast: o.castShadow, list: [] });
    groups.get(key).list.push(o); toRemove.push(o);
  });
  for (const o of toRemove) o.parent.remove(o);
  for (const { m, cast, list } of groups.values()) {
    let n = 0; const parts = list.map((o) => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, off * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3); off += g.attributes.position.count; g.dispose(); }
    for (const o of list) o.geometry.dispose();
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.computeBoundingSphere();
    const mm = new THREE.Mesh(geo, m); mm.castShadow = cast; mm.receiveShadow = true; mm.matrixAutoUpdate = false; root.add(mm);
  }
}

export function textTex(text, bg, fg, size = 60) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.fillStyle = fg; g.font = `800 ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function drawBoard(W, rows, title) {
  const { canvas: c, tex } = W.board; const g = c.getContext('2d');
  g.fillStyle = '#2f5d3a'; g.fillRect(0, 0, 512, 300);
  g.fillStyle = '#ffe08a'; g.font = '800 30px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(title, 256, 40);
  g.textAlign = 'left'; g.font = '600 24px system-ui, sans-serif';
  if (!rows.length) { g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('Chưa có ai – hãy là người đầu tiên!', 256, 160); }
  rows.slice(0, 6).forEach((r, i) => { const y = 82 + i * 36; g.fillStyle = ['#ffd400', '#e0e6ee', '#f0a868'][i] || '#ffffff'; g.fillText(`${i + 1}. ${r.name}`.slice(0, 26), 30, y); g.textAlign = 'right'; g.fillText(`${r.xp} XP`, 482, y); g.textAlign = 'left'; });
  tex.needsUpdate = true;
}
