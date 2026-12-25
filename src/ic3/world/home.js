// 🏠 Nhà của em: căn phòng riêng nhìn từ trên xuống (bỏ 2 bức tường phía trước).
// Nội thất mở khoá theo cấp, bày / cất từng món. Bằng khen tự treo lên tường khi vượt qua bài kiểm tra
// (me.passLog) hoặc đứng hạng 1 Đấu trường (me.arenaWins). Lưu trong hồ sơ học sinh: me.home.
import * as THREE from 'three';
import { autoRes } from './perf.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
function bx(p, w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
function cy(p, rt, rb, h, m, x, y, z, seg = 16) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
function sp(p, r, m, x, y, z) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }

// phòng 8 × 8 m: tường sau ở z = -4, tường trái ở x = -4
export const FURN = [
  ['bed', 'Giường ngủ', '🛏️', 1, (g) => { bx(g, 2.2, 0.45, 3.2, M('#8d6e63'), 2.6, 0.22, -2.3); bx(g, 2.1, 0.25, 3.0, M('#f5f5f5'), 2.6, 0.55, -2.25); bx(g, 2.1, 0.12, 1.9, M('#5c9ded'), 2.6, 0.72, -1.7); bx(g, 1.3, 0.2, 0.55, M('#ffffff'), 2.6, 0.75, -3.4); bx(g, 2.2, 1.1, 0.15, M('#6d4c41'), 2.6, 0.75, -3.9); }],
  ['desk', 'Bàn học', '🪑', 1, (g) => { bx(g, 2.2, 0.08, 1.0, M('#c8a27a'), -1.6, 1.15, -3.4); for (const [x, z] of [[-2.6, -3.8], [-0.6, -3.8], [-2.6, -3.0], [-0.6, -3.0]]) bx(g, 0.08, 1.15, 0.08, M('#6d4c41'), x, 0.57, z); bx(g, 0.7, 0.08, 0.7, M('#e53935'), -1.6, 0.7, -2.4); bx(g, 0.7, 0.8, 0.08, M('#e53935'), -1.6, 1.1, -2.05); bx(g, 0.5, 0.06, 0.35, M('#1e88e5'), -2.1, 1.22, -3.4); bx(g, 0.4, 0.3, 0.06, M('#fdfaf0'), -1.2, 1.32, -3.5); }],
  ['lamp', 'Đèn bàn', '💡', 2, (g) => { cy(g, 0.12, 0.15, 0.06, M('#37474f'), -0.85, 1.22, -3.6); cy(g, 0.025, 0.025, 0.5, M('#37474f'), -0.85, 1.48, -3.6); const s = cy(g, 0.1, 0.2, 0.22, M('#ffd54f', { emissive: '#ffb300', emissiveIntensity: 0.8 }), -0.85, 1.78, -3.6); const l = new THREE.PointLight('#ffd27a', 2.2, 4, 2); l.position.set(-0.85, 1.6, -3.4); g.add(l); }],
  ['rug', 'Thảm tròn', '🟣', 2, (g) => { const r = cy(g, 1.6, 1.6, 0.03, M('#b388ff'), 0.4, 0.02, 0.6, 40); r.receiveShadow = true; cy(g, 1.15, 1.15, 0.035, M('#ffd180'), 0.4, 0.025, 0.6, 40); }],
  ['plant', 'Chậu cây', '🪴', 3, (g) => { cy(g, 0.28, 0.22, 0.5, M('#d84315'), -3.5, 0.25, 3.3); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; sp(g, 0.28, M('#43a047'), -3.5 + Math.cos(a) * 0.18, 0.8 + (i % 2) * 0.2, 3.3 + Math.sin(a) * 0.18); } }],
  ['shelf', 'Tủ sách', '📚', 3, (g) => { bx(g, 0.5, 2.6, 2.2, M('#8d6e63'), -3.7, 1.3, 0.4); for (let j = 0; j < 4; j++) { bx(g, 0.48, 0.06, 2.1, M('#6d4c41'), -3.6, 0.35 + j * 0.62, 0.4); for (let b = 0; b < 8; b++) bx(g, 0.32, 0.45, 0.18, M(['#e53935', '#1e88e5', '#ffd54f', '#43a047', '#8e24aa'][(b + j) % 5]), -3.58, 0.62 + j * 0.62, -0.4 + b * 0.24); } }],
  ['pc', 'Máy tính chơi game', '🖥️', 4, (g) => { bx(g, 0.9, 0.55, 0.06, M('#111'), -1.6, 1.62, -3.75); bx(g, 0.84, 0.48, 0.02, M('#29b6f6', { emissive: '#0288d1', emissiveIntensity: 0.9 }), -1.6, 1.62, -3.71); bx(g, 0.25, 0.55, 0.55, M('#263238', { emissive: '#7c4dff', emissiveIntensity: 0.3 }), -0.4, 1.47, -3.5); }],
  ['wardrobe', 'Tủ quần áo', '🚪', 4, (g) => { bx(g, 1.6, 2.6, 0.7, M('#efe3c2'), 0.4, 1.3, -3.6); bx(g, 0.04, 2.4, 0.02, M('#a1887f'), 0.4, 1.3, -3.24); for (const x of [0.25, 0.55]) bx(g, 0.04, 0.3, 0.06, M('#c9a227'), x, 1.3, -3.22); }],
  ['sofa', 'Ghế sofa', '🛋️', 5, (g) => { bx(g, 2.4, 0.45, 0.9, M('#26a69a'), 1.2, 0.35, 3.2); bx(g, 2.4, 0.7, 0.25, M('#26a69a'), 1.2, 0.75, 3.6); for (const x of [0.05, 2.35]) bx(g, 0.25, 0.6, 0.9, M('#26a69a'), x, 0.5, 3.2); for (const x of [0.6, 1.8]) bx(g, 0.5, 0.4, 0.15, M('#ffcc80'), x, 0.8, 3.4); }],
  ['tv', 'TV màn hình lớn', '📺', 6, (g) => { bx(g, 1.8, 0.5, 0.5, M('#5d4037'), 1.2, 0.25, 0.9); bx(g, 1.7, 1.0, 0.06, M('#111'), 1.2, 1.05, 0.9); bx(g, 1.6, 0.9, 0.02, M('#7e57c2', { emissive: '#5e35b1', emissiveIntensity: 0.7 }), 1.2, 1.05, 0.94); }],
  ['aquarium', 'Bể cá', '🐠', 7, (g) => { bx(g, 1.2, 0.6, 0.5, M('#5d4037'), -3.6, 0.3, 2.2); const t = bx(g, 1.1, 0.7, 0.45, new THREE.MeshPhysicalMaterial({ color: '#7fd3ff', transparent: true, opacity: 0.45, roughness: 0.05 }), -3.6, 0.95, 2.2); for (let i = 0; i < 3; i++) { const f = sp(g, 0.06, M(['#ff7043', '#ffd54f', '#ec407a'][i], { emissive: '#ff7043', emissiveIntensity: 0.3 }), -3.6, 0.9 + i * 0.1, 2.2); f.scale.x = 1.8; f.userData.fish = i; } }],
  ['piano', 'Đàn piano', '🎹', 8, (g) => { bx(g, 1.6, 1.2, 0.6, M('#1d1d1f', { roughness: 0.25 }), 3.1, 0.6, 1.6); bx(g, 1.5, 0.05, 0.25, M('#ffffff'), 3.1, 0.82, 1.98); for (let i = 0; i < 10; i++) bx(g, 0.05, 0.06, 0.14, M('#111'), 2.45 + i * 0.14, 0.86, 1.92); bx(g, 0.7, 0.45, 0.4, M('#1d1d1f'), 3.1, 0.25, 2.4); }],
  ['telescope', 'Kính thiên văn', '🔭', 9, (g) => { for (let i = 0; i < 3; i++) { const l = cy(g, 0.03, 0.03, 1.3, M('#8d6e63'), 3.4 + Math.cos(i * 2.1) * 0.25, 0.6, 3.4 + Math.sin(i * 2.1) * 0.25, 6); l.rotation.z = Math.cos(i * 2.1) * 0.25; l.rotation.x = -Math.sin(i * 2.1) * 0.25; } const t = cy(g, 0.12, 0.09, 1.1, M('#eceff1', { metalness: 0.6 }), 3.4, 1.45, 3.4, 12); t.rotation.z = 0.9; }],
  ['arcade', 'Máy game thùng', '🕹️', 10, (g) => { bx(g, 0.9, 1.9, 0.8, M('#283593'), -3.5, 0.95, -1.8); bx(g, 0.04, 0.6, 0.6, M('#00e5ff', { emissive: '#00b8d4', emissiveIntensity: 1 }), -3.07, 1.45, -1.8); bx(g, 0.3, 0.06, 0.7, M('#ff4081'), -3.0, 1.05, -1.8); }],
  ['trophycase', 'Tủ cúp', '🏆', 11, (g) => { bx(g, 0.5, 2.2, 1.6, new THREE.MeshPhysicalMaterial({ color: '#d7ecff', transparent: true, opacity: 0.35, roughness: 0.05 }), 3.7, 1.1, 0.2); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) cy(g, 0.12, 0.06, 0.28, M('#ffc107', { metalness: 0.7, roughness: 0.3 }), 3.7, 0.5 + j * 0.9, -0.3 + i * 0.5, 10); bx(g, 0.55, 0.1, 1.65, M('#5d4037'), 3.7, 0.03, 0.2); }],
  ['chandelier', 'Đèn chùm pha lê', '✨', 12, (g) => { cy(g, 0.02, 0.02, 0.8, M('#c9a227'), 0, 3.6, 0, 6); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; sp(g, 0.09, M('#ffffff', { emissive: '#fff59d', emissiveIntensity: 1.2 }), Math.cos(a) * 0.6, 3.1, Math.sin(a) * 0.6); } const l = new THREE.PointLight('#fff2c8', 6, 12, 1.6); l.position.set(0, 3, 0); g.add(l); }],
];

// bằng khen (canvas): viền đỏ – vàng, quốc huy cách điệu bằng ngôi sao, tên học sinh, lý do, ngày
function certTex(name, title, reason, date) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 360; const g = c.getContext('2d');
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 512, 360); g.strokeStyle = '#c62828'; g.lineWidth = 18; g.strokeRect(9, 9, 494, 342); g.strokeStyle = '#d4a62a'; g.lineWidth = 6; g.strokeRect(26, 26, 460, 308);
  g.fillStyle = '#d4a62a'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 11 : 26, a = -Math.PI / 2 + (k / 10) * Math.PI * 2; k ? g.lineTo(256 + Math.cos(a) * r, 62 + Math.sin(a) * r) : g.moveTo(256 + Math.cos(a) * r, 62 + Math.sin(a) * r); } g.fill();
  g.textAlign = 'center'; g.fillStyle = '#c62828'; g.font = '900 52px Georgia, serif'; g.fillText(title, 256, 140);
  g.fillStyle = '#333'; g.font = 'italic 22px Georgia, serif'; g.fillText('Trao tặng em', 256, 178);
  g.fillStyle = '#1a237e'; g.font = '800 34px Georgia, serif'; let s = 34; while (g.measureText(name).width > 420 && s > 16) { s -= 2; g.font = `800 ${s}px Georgia, serif`; } g.fillText(name, 256, 218);
  g.fillStyle = '#444'; g.font = '20px system-ui, sans-serif'; s = 20; while (g.measureText(reason).width > 430 && s > 11) { s -= 1; g.font = `${s}px system-ui, sans-serif`; } g.fillText(reason, 256, 258);
  g.fillStyle = '#777'; g.font = 'italic 16px Georgia, serif'; g.fillText(date, 256, 300);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const fmt = (t) => { const d = new Date(t); return `Ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`; };
export function certsOf(me) {
  const out = [];
  for (const p of me.passLog || []) out.push({ t: p.t, title: 'GIẤY KHEN', reason: `Vượt qua bài kiểm tra "${p.name}" với ${p.score} điểm`, kind: 'pass' });
  for (const a of me.arenaWins || []) out.push({ t: a.t, title: 'BẰNG KHEN', reason: `Hạng nhất Đấu trường "${a.name}" (${a.n} bạn tham gia)`, kind: 'arena' });
  return out.sort((a, b) => b.t - a.t);
}

// phong cách phòng (tab Trang trí)
export const WALLS = [['cream', 'Kem', '#f3e9d8'], ['mint', 'Bạc hà', '#d4f0e0'], ['sky', 'Xanh trời', '#d3e9fb'], ['pink', 'Hồng phấn', '#ffe0ea'], ['lav', 'Oải hương', '#e6ddff'], ['sun', 'Nắng vàng', '#fff1bf'], ['wood', 'Ốp gỗ', '#c49a6c'], ['night', 'Đêm sao', '#2c3459']];
export const FLOORS = [['oak', 'Gỗ sồi', ['#c9935a', '#bf8a52', '#d29c62', '#c48e56']], ['walnut', 'Gỗ óc chó', ['#7a5136', '#6e4830', '#85593b', '#734c33']], ['tile', 'Gạch ca rô', null], ['carpet', 'Thảm xanh', ['#5c7fc4', '#5a7cc0', '#5f83c8', '#5a7cc0']], ['marble', 'Đá cẩm thạch', null]];
function floorCanvas(id) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), F = FLOORS.find((f) => f[0] === id) || FLOORS[0];
  if (id === 'tile') { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#f5f5f5' : '#37474f'; g.fillRect(i * 32, j * 32, 32, 32); } }
  else if (id === 'marble') { g.fillStyle = '#eceff1'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,130,140,.35)'; for (let k = 0; k < 14; k++) { g.lineWidth = 1 + Math.random() * 2; g.beginPath(); let x = Math.random() * 256, y = 0; g.moveTo(x, y); while (y < 256) { x += (Math.random() - 0.5) * 30; y += 20; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }
  else { for (let i = 0; i < 8; i++) { g.fillStyle = F[2][i % 4]; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, i * 32, 256, id === 'carpet' ? 0 : 2); if (id !== 'carpet') g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); } if (id === 'carpet') { g.fillStyle = 'rgba(255,255,255,.06)'; for (let k = 0; k < 900; k++) g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } }
  return c;
}

export function openHome(C) {
  const { me, saveMe, lv, toast, esc, audio, onClose } = C;
  me.home = Object.assign({ on: { bed: true, desk: true }, wall: 'cream', floor: 'oak' }, me.home || {});
  const ov = document.createElement('div'); ov.className = 'home-ov'; document.body.appendChild(ov);
  ov.innerHTML = `<div class="home"><div class="home-3d"><canvas></canvas><div class="home-title">🏡 Nhà của <b>${esc(me.name)}</b><span>Cấp ${lv}</span></div><button class="btn ghost home-x">🚪 Ra ngoài</button>
      <div class="home-dock"><button data-do="sleep">🛏️ Đi ngủ</button><button data-do="study">📖 Ngồi học</button><button data-do="stand" hidden>🧍 Đứng dậy</button><button data-do="openStudy" hidden>📚 Mở Ôn luyện</button></div><div class="home-hint">Bấm xuống sàn để đi lại · kéo để xoay phòng · bấm vào thú cưng để vuốt ve</div></div>
    <div class="home-side"><div class="home-tabs"><button data-t="furn" class="on">🛋️ Nội thất</button><button data-t="deco">🎨 Trang trí</button><button data-t="cert">🏅 Bằng khen</button></div><div class="home-list"></div></div></div>`;
  const cv = ov.querySelector('canvas'), rr = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); let sunOn = () => {}; const res = autoRes(rr, { onShadow: (v) => sunOn(v) }); rr.outputColorSpace = THREE.SRGBColorSpace; rr.shadowMap.enabled = true;
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#2b2f3a');
  const hemi = new THREE.HemisphereLight('#fff6e8', '#5a4a3a', 1.3); sc.add(hemi); const sun = new THREE.DirectionalLight('#fff1d6', 2.2); sun.position.set(6, 10, 7); sun.castShadow = true; sunOn = (v) => { sun.castShadow = v; }; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sc.add(sun);
  const nightL = new THREE.PointLight('#ffcf8a', 0, 9, 1.6); nightL.position.set(-0.85, 2.2, -3.2); sc.add(nightL);
  const floorT = new THREE.CanvasTexture(floorCanvas(me.home.floor)); floorT.colorSpace = THREE.SRGBColorSpace; floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(2, 2);
  const room = new THREE.Group(); sc.add(room);
  const floor = bx(room, 8, 0.2, 8, M('#ffffff', { map: floorT }), 0, -0.1, 0); floor.receiveShadow = true;
  const wall = M((WALLS.find((w) => w[0] === me.home.wall) || WALLS[0])[2]), trim = M('#8d6e63');
  bx(room, 8.2, 4, 0.2, wall, 0, 2, -4.1); bx(room, 0.2, 4, 8, wall, -4.1, 2, 0);
  bx(room, 8.2, 0.25, 0.25, trim, 0, 0.12, -3.95); bx(room, 0.25, 0.25, 8, trim, -3.95, 0.12, 0);
  const winM = new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 170; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 170); gr.addColorStop(0, '#7cc8ff'); gr.addColorStop(0.55, '#cfeeff'); gr.addColorStop(0.56, '#2f9fd6'); gr.addColorStop(1, '#1d6fa8'); g.fillStyle = gr; g.fillRect(0, 0, 256, 170); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(50 + i * 80, 30 + (i % 2) * 15, 28, 10, 0, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), winM);
  win.position.set(-3.98, 2.1, -0.9); win.rotation.y = Math.PI / 2; room.add(win); bx(room, 0.15, 1.8, 0.1, trim, -3.95, 2.1, -0.9); bx(room, 0.15, 0.1, 2.6, trim, -3.95, 2.1, -0.9); bx(room, 0.3, 0.1, 2.7, trim, -3.9, 1.25, -0.9);
  const furnG = new THREE.Group(), certG = new THREE.Group(), petG = new THREE.Group(); room.add(furnG, certG, petG);
  // nhân vật của em trong phòng
  const av = C.makeAvatar ? C.makeAvatar(C.look, C.who) : null; const A = { mode: 'stand', tx: 0.6, tz: 1.6, x: 0.6, z: 1.6, face: Math.PI * 0.85 };
  if (av) room.add(av);
  // thú cưng (cả bé đang dắt theo lẫn bé để ở nhà) chơi trong phòng
  const pets = (me.pets || []).map((p, i) => { const g = C.makePet(p.sp); g.scale.multiplyScalar(0.85); petG.add(g); const o = { i, p, g, x: -1 + i * 2, z: 2.2, tx: 0, tz: 2, face: 0, wait: 1 + i, act: null, actT: 0, v: 0 }; g.userData.slot = o; return o; });
  const cm = new THREE.PerspectiveCamera(34, 1, 0.1, 100); let yaw = 0.78, drag = null, moved = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  cv.onpointerdown = (e) => { drag = e.clientX; moved = 0; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (drag !== null) { const d = e.clientX - drag; moved += Math.abs(d); yaw = Math.max(0.1, Math.min(1.45, yaw - d * 0.006)); drag = e.clientX; } };
  cv.onpointerup = (e) => { drag = null; if (moved > 6) return; const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cm);
    const ph = ray.intersectObjects(petG.children, true)[0]; if (ph) { let o = ph.object; while (o && !o.userData.slot) o = o.parent; if (o) { const s = o.userData.slot; s.act = 'pet'; s.actT = 0; heart(s.x, s.z); C.petAct && C.petAct(s.i, 'pet'); return; } }
    if (A.mode !== 'stand' && A.mode !== 'walk') return; if (ray.ray.intersectPlane(plane, hit)) { A.tx = Math.max(-3.4, Math.min(3.6, hit.x)); A.tz = Math.max(-3.2, Math.min(3.6, hit.z)); A.mode = 'walk'; } };
  // trái tim bay lên khi vuốt ve
  const hearts = []; const hTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.font = '50px system-ui, "Apple Color Emoji", "Noto Color Emoji"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('❤️', 32, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const zTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.font = '900 44px Georgia, serif'; q.fillStyle = '#ffffff'; q.strokeStyle = '#1a237e'; q.lineWidth = 5; q.textAlign = 'center'; q.textBaseline = 'middle'; q.strokeText('z', 32, 34); q.fillText('z', 32, 34); return new THREE.CanvasTexture(c); })();
  function heart(x, z, tex = hTex, y = 1.1, n = 3) { for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.scale.setScalar(0.4); s.position.set(x + (Math.random() - 0.5) * 0.3, y, z); s.userData = { t: -k * 0.25 }; room.add(s); hearts.push(s); } }
  function build() {
    furnG.clear(); certG.clear();
    for (const [id, , , need, fn] of FURN) if (me.home.on[id] && lv >= need) { const g = new THREE.Group(); g.userData.id = id; fn(g); furnG.add(g); }
    const cs = certsOf(me).slice(0, 6); // 6 bằng khen mới nhất trên tường sau, 2 hàng
    cs.forEach((c, i) => { const g = new THREE.Group(), x = -2.4 + (i % 3) * 1.35, y = i < 3 ? 3.2 : 2.15; g.position.set(x + 0.6, y, -3.98); certG.add(g);
      bx(g, 1.16, 0.86, 0.06, M(c.kind === 'arena' ? '#d4a62a' : '#6d4c41', { metalness: c.kind === 'arena' ? 0.6 : 0, roughness: 0.4 }), 0, 0, 0.02); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.74), new THREE.MeshStandardMaterial({ map: certTex(me.name.toUpperCase(), c.title, c.reason, fmt(c.t)), roughness: 0.6 })); p.position.z = 0.06; g.add(p); });
  }
  function applyStyle() {
    wall.color.set((WALLS.find((w) => w[0] === me.home.wall) || WALLS[0])[2]);
    floorT.image = floorCanvas(me.home.floor); floorT.needsUpdate = true;
  }
  const dock = ov.querySelector('.home-dock'), show = (ids) => dock.querySelectorAll('[data-do]').forEach((b) => (b.hidden = !ids.includes(b.dataset.do)));
  function setMode(m) {
    const prev = A.mode; A.mode = m; if (!av) return; av.rotation.set(0, 0, 0); av.userData.pose = 'idle';
    if (m === 'sleep') { if (!me.home.on.bed) return toast('🛏️ Hãy bày Giường ngủ ra trước nhé (tab Nội thất).'), setMode('stand'); av.position.set(2.6, 0.8, -0.95); av.rotation.set(-Math.PI / 2, 0, 0); show(['stand']); A.zz = 0;
      const k = 'thl.ic3.sleep', d = new Date().toDateString(); if (localStorage.getItem(k) !== d) { localStorage.setItem(k, d); C.addXP && C.addXP(10); toast('😴 Ngủ một giấc thật ngon… +10 XP năng lượng hôm nay!', 4000); } else toast('😴 Khò khò…', 2000); }
    else if (m === 'sit') { if (!me.home.on.desk) return toast('🪑 Hãy bày Bàn học ra trước nhé (tab Nội thất).'), setMode('stand'); av.position.set(-1.6, 0.02, -2.35); A.face = Math.PI; av.userData.pose = 'sit'; show(['stand', 'openStudy']); toast('📖 Em đã ngồi vào bàn học. Bấm "Mở Ôn luyện" để luyện bài ngay tại nhà!', 3500); }
    else { if (prev === 'sleep') { A.x = 1.1; A.z = -0.4; } else if (prev === 'sit') { A.x = -1.6; A.z = -1.5; } A.tx = A.x; A.tz = A.z; show(['sleep', 'study']); }
  }
  dock.onclick = (e) => { const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset.do;
    if (d === 'sleep') setMode('sleep'); else if (d === 'study') setMode('sit'); else if (d === 'stand') setMode('stand'); else if (d === 'openStudy') { close(); C.onStudy && C.onStudy(); } };
  function list(tab) {
    const L = ov.querySelector('.home-list'), certs = certsOf(me);
    if (tab === 'furn') L.innerHTML = `<p class="muted">Lên cấp để mở thêm nội thất. Bấm để bày ra / cất đi.</p><div class="home-grid">${FURN.map(([id, name, ic, need]) => { const ok = lv >= need, on = ok && me.home.on[id]; return `<button data-f="${id}" class="${on ? 'on' : ''} ${ok ? '' : 'lock'}"><i>${ic}</i><b>${name}</b><small>${ok ? (on ? '✓ Đang bày' : 'Bấm để bày') : '🔒 Cấp ' + need}</small></button>`; }).join('')}</div>`;
    else if (tab === 'deco') L.innerHTML = `<p class="muted">Chọn màu tường và kiểu sàn cho căn phòng của em.</p><h4 class="home-h">🧱 Màu tường</h4><div class="home-sw">${WALLS.map(([id, n, c]) => `<button data-w="${id}" class="${me.home.wall === id ? 'on' : ''}" title="${n}"><i style="background:${c}"></i><small>${n}</small></button>`).join('')}</div>
      <h4 class="home-h">🪵 Sàn nhà</h4><div class="home-sw">${FLOORS.map(([id, n]) => `<button data-fl="${id}" class="${me.home.floor === id ? 'on' : ''}"><i style="background-image:url(${floorCanvas(id).toDataURL()});background-size:cover"></i><small>${n}</small></button>`).join('')}</div>`;
    else L.innerHTML = certs.length ? `<p class="muted">Bằng khen mới nhất được treo trên tường (tối đa 6).</p>${certs.map((c) => `<div class="home-cert ${c.kind}"><i>${c.kind === 'arena' ? '🥇' : '📜'}</i><span><b>${c.title}</b><small>${esc(c.reason)}</small><em>${fmt(c.t)}</em></span></div>`).join('')}`
      : `<div class="home-empty"><div>🏅</div><b>Chưa có bằng khen nào</b><p class="muted">Vượt qua một <b>bài kiểm tra</b> (đạt từ 700 điểm) hoặc giành <b>hạng nhất Đấu trường</b> để được treo bằng khen ở đây!</p></div>`;
    L.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { const id = b.dataset.f, it = FURN.find((x) => x[0] === id); if (lv < it[3]) return toast(`🔒 ${it[1]} mở ở cấp ${it[3]} – ôn luyện để lên cấp nhé!`); me.home.on[id] = !me.home.on[id]; saveMe(); audio && audio.sfx && audio.sfx('pop'); build(); list('furn'); if ((id === 'bed' && A.mode === 'sleep') || (id === 'desk' && A.mode === 'sit')) setMode('stand'); }));
    L.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { me.home.wall = b.dataset.w; saveMe(); applyStyle(); list('deco'); }));
    L.querySelectorAll('[data-fl]').forEach((b) => (b.onclick = () => { me.home.floor = b.dataset.fl; saveMe(); applyStyle(); list('deco'); }));
  }
  ov.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { ov.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); list(b.dataset.t); }));
  build(); list('furn'); setMode('stand');
  let alive = true, last = performance.now(), t0 = last;
  const loop = () => { if (!alive) return; requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; res(now); const t = (now - t0) / 1000;
    const w = cv.clientWidth, h = cv.clientHeight; if (w && h && (cv.width !== Math.floor(w * rr.getPixelRatio()))) { rr.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix(); }
    furnG.traverse((o) => { if (o.userData.fish !== undefined) o.position.x = -3.6 + Math.sin(t * (0.8 + o.userData.fish * 0.3) + o.userData.fish) * 0.4; });
    // ngủ thì tắt đèn phòng, bật đèn ngủ
    const dark = A.mode === 'sleep' ? 1 : 0; hemi.intensity += ((dark ? 0.25 : 1.3) - hemi.intensity) * Math.min(1, dt * 2); sun.intensity += ((dark ? 0.15 : 2.2) - sun.intensity) * Math.min(1, dt * 2); nightL.intensity += ((dark ? 3 : 0) - nightL.intensity) * Math.min(1, dt * 2);
    if (av) {
      if (A.mode === 'walk' || A.mode === 'stand') { const dx = A.tx - A.x, dz = A.tz - A.z, d = Math.hypot(dx, dz); let sp = 0; if (d > 0.08) { sp = Math.min(2.6, d * 3); A.x += (dx / d) * sp * dt; A.z += (dz / d) * sp * dt; let a = Math.atan2(dx, dz) - A.face; a = Math.atan2(Math.sin(a), Math.cos(a)); A.face += a * Math.min(1, dt * 10); } else A.mode = 'stand'; av.position.set(A.x, 0, A.z); av.userData.speed = sp / 2.6; }
      else av.userData.speed = 0;
      if (A.mode !== 'sleep') av.rotation.y = A.face;
      C.animate(av, dt);
      if (A.mode === 'sleep') { A.zz = (A.zz || 0) - dt; if (A.zz < 0) { A.zz = 1.1; heart(2.6, -3.0, zTex, 1.3, 1); } }
    }
    for (const s of pets) { const U = s.g.userData.pet; s.wait -= dt;
      if (s.act) { s.actT += dt; if (s.actT > 1.6) { s.act = null; s.actT = 0; } }
      if (s.wait < 0 && !s.act) { s.wait = 2 + Math.random() * 4; s.tx = (Math.random() - 0.5) * 6; s.tz = -0.5 + Math.random() * 3.6; if (av && Math.random() < 0.4) { s.tx = av.position.x + (Math.random() - 0.5) * 1.6; s.tz = av.position.z + 0.8 + Math.random() * 0.6; } }
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz); let sp = 0; if (d > 0.1 && !s.act) { sp = Math.min(U.mode === 'slow' ? 0.6 : 1.8, d * 2); s.x += (dx / d) * sp * dt; s.z += (dz / d) * sp * dt; let a = Math.atan2(dx, dz) - s.face; a = Math.atan2(Math.sin(a), Math.cos(a)); s.face += a * Math.min(1, dt * 8); }
      s.v += (sp - s.v) * Math.min(1, dt * 8); s.g.position.set(s.x, 0, s.z); s.g.rotation.y = s.face; C.animPet(s.g, dt, s.v, s.act, s.actT); }
    for (let i = hearts.length - 1; i >= 0; i--) { const s = hearts[i], u = s.userData; u.t += dt; s.visible = u.t >= 0; if (u.t < 0) continue; s.position.y += dt * 0.7; s.position.x += Math.sin(u.t * 3) * dt * 0.2; s.material.opacity = Math.max(0, 1 - u.t / 1.6); if (u.t > 1.6) { room.remove(s); s.material.dispose(); hearts.splice(i, 1); } }
    const dd = 13.5; cm.position.set(Math.sin(yaw) * dd, 9.5, Math.cos(yaw) * dd); cm.lookAt(0, 0.9, 0); rr.render(sc, cm); };
  loop();
  const close = () => { if (!alive) return; alive = false; if (av && C.disposeAvatar) C.disposeAvatar(av); rr.dispose(); ov.remove(); onClose && onClose(); };
  ov.querySelector('.home-x').onclick = close;
  return { close };
}
