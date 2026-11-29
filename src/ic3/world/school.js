// Đảo IC3 – ĐẢO HỌC ĐƯỜNG (đảo thứ hai, nối bằng cầu):
// Trường THCS 4 tầng (trệt + 3 lầu, cầu thang hai đầu, hành lang, 24 phòng), Phòng tin học 48 máy,
// Nhà thi đấu đa năng, 2 sân bóng rổ, sân bóng đá có đường chạy & khán đài.
// Tường & mái của toà nhà nằm riêng (không gộp chung với đảo) để làm mờ / ẩn tầng trên khi học sinh vào trong.
import * as THREE from 'three';

export const ISLAND2 = { x: 140, z: -140, r: 72 };
export const BRIDGE = { a: [60, -60], b: [94, -94], w: 2.7, y: 0.3 };
export const PLAZA = { x: 104, z: -104 };
export const LAB = { x0: 80, x1: 106, z0: -166, z1: -142, door: [91, 95] };
export const HALL = { x0: 164, x1: 200, z0: -164, z1: -136, door: [180, 184] };
export const COURTS = [{ x: 124, z: -151, w: 7, d: 12 }, { x: 144, z: -151, w: 7, d: 12 }];
export const COURT = COURTS[1];
export const STADIUM = { x: 148, z: -114, w: 16, d: 10 };
export const SCHOOL = { x0: 108, x1: 168, z0: -196, zc: -187, z1: -183.5, h: 3.6, n: 4, tw: 6 };
export const YARD = { x0: 108, x1: 168, z0: -183.5, z1: -167 };
export const CAMP = { x: 122, z: -120 }; // lửa trại – chỉ đốt vào buổi tối

function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
// biển chữ tự co cỡ chữ cho vừa khung (không bị cắt chữ)
export function signTex(text, bg, fg, w = 1024, h = 160, max = 96) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(4, h * 0.05); g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
    let s = max; const f = (n) => `800 ${n}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    g.font = f(s); while (g.measureText(text).width > w * 0.88 && s > 12) { s -= 2; g.font = f(s); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + s * 0.05);
  });
}
export function screenTex(kind = 'desk') {
  return canvasTex(256, 160, (g, W, H) => {
    if (kind === 'lock') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0d47a1'); gr.addColorStop(1, '#4a148c'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 20px system-ui'; g.textAlign = 'center'; g.fillText('TinHocLab OS', W / 2, 76); g.font = '13px system-ui'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('Ngồi vào ghế để đăng nhập', W / 2, 102); return; }
    if (kind === 'boot') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('🪟 TinHocLab OS', W / 2, 74); g.fillStyle = '#333'; g.fillRect(58, 100, 140, 8); g.fillStyle = '#1e88e5'; g.fillRect(58, 100, 90, 8); return; }
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1e88e5'); gr.addColorStop(1, '#7c4dff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const ic = ['🎮', '🛠️', '📚', '📊']; g.font = '26px system-ui'; ic.forEach((e, i) => g.fillText(e, 14, 34 + i * 32)); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H - 18, W, 18); g.fillStyle = '#fff'; g.font = 'bold 15px system-ui'; g.fillText('TinHocLab OS', 120, 84);
  });
}

// gộp các khối cùng vật liệu trong một nhóm (mỗi tầng một nhóm để ẩn / hiện theo tầng)
function mergeGroup(grp) {
  grp.updateMatrixWorld(true);
  const groups = new Map(), toRemove = [];
  grp.traverse((o) => { if (!o.isMesh || o.material.map || o.userData.keep) return; const key = o.material.uuid + (o.castShadow ? 's' : 'n'); if (!groups.has(key)) groups.set(key, { m: o.material, cast: o.castShadow, list: [] }); groups.get(key).list.push(o); toRemove.push(o); });
  for (const o of toRemove) o.parent.remove(o);
  for (const { m, cast, list } of groups.values()) {
    let n = 0; const parts = list.map((o) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, off * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3); off += g.attributes.position.count; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.computeBoundingSphere();
    const mm = new THREE.Mesh(geo, m); mm.castShadow = cast; mm.receiveShadow = true; mm.matrixAutoUpdate = false; grp.add(mm);
  }
}

export function buildSchool(W, H) {
  const { scene, root, dyn, mesh, mat, col, wallCol, label, seat, tree, rnd } = H;
  const I = ISLAND2, bg = new THREE.Group(); scene.add(bg);
  W.roofs = []; W.hoops = []; W.pcs = []; W.floors = []; W.ramps = []; W.classSeats = []; W.labSeats = []; W.standSeats = [];
  const colY = (x, z, r, y0, y1) => W.colliders.push({ x, z, r, y0, y1 });
  const wallY = (x0, z0, x1, z1, r, y0, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.4))); for (let i = 0; i <= n; i++) colY(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r, y0, y1); };
  const seatF = (x, z, y, face, kind, fy, extra) => { seat(x, z, y, face, kind, extra); W.triggers[W.triggers.length - 1].fy = fy; W.triggers[W.triggers.length - 1].r = 0.95; return W.seats.length - 1; };
  const lamp = (x, z) => { W.lamps.push({ x, z, y: 3.1 }); mesh(new THREE.CylinderGeometry(0.1, 0.12, 3, 6), mat('#3a3f45'), x, 1.5, z, root); mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mat('#fff3b0', { emissive: '#ffd54f', emissiveIntensity: 0.6 }), x, 3.1, z, root); col(x, z, 0.3); };

  // ---------- đảo ----------
  mesh(new THREE.CylinderGeometry(I.r + 1.2, I.r - 1, 2.4, 64), mat('#b98a55'), I.x, -1.25, I.z, root);
  mesh(new THREE.CylinderGeometry(I.r + 1.2, I.r + 1.2, 0.3, 64), mat('#8fd46a'), I.x, -0.15, I.z, root, false);
  // ---------- cầu ----------
  {
    const [ax, az] = BRIDGE.a, [bx, bz] = BRIDGE.b, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const g = new THREE.Group(); g.position.set(mx, 0, mz); g.rotation.y = ang; root.add(g);
    mesh(new THREE.BoxGeometry(6, 0.3, L), mat('#bcaaa4'), 0, 0.15, 0, g); mesh(new THREE.BoxGeometry(4, 0.02, L), mat('#8d6e63'), 0, 0.31, 0, g, false);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.3, 0.9, L), mat('#eeeeee'), s * 3, 0.6, 0, g); for (let k = -L / 2 + 2; k < L / 2; k += 4) mesh(new THREE.BoxGeometry(0.4, 1.3, 0.4), mat('#e0e0e0'), s * 3, 0.65, k, g); }
    for (let k = -L / 2 + 6; k < L / 2 - 4; k += 9) mesh(new THREE.CylinderGeometry(0.9, 1.1, 3, 10), mat('#cfc6b6'), 0, -1.6, k, g);
    for (const k of [-L / 2 + 8, 0, L / 2 - 8]) for (const s of [-1, 1]) { const lx = mx + Math.cos(ang) * s * 3.4 + Math.sin(ang) * k, lz = mz - Math.sin(ang) * s * 3.4 + Math.cos(ang) * k; W.lamps.push({ x: lx, z: lz, y: 3.1 }); mesh(new THREE.CylinderGeometry(0.1, 0.12, 3, 6), mat('#3a3f45'), lx, 1.5, lz, root); mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mat('#fff3b0', { emissive: '#ffd54f', emissiveIntensity: 0.6 }), lx, 3.1, lz, root); }
  }
  // ---------- cổng trường & quảng trường ----------
  {
    const gx = 97.6, gz = -97.6, g = new THREE.Group(); g.position.set(gx, 0, gz); g.rotation.y = -Math.PI / 4; root.add(g);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(1.1, 5.4, 1.1), mat('#1565c0'), s * 4.6, 2.7, 0, g); mesh(new THREE.BoxGeometry(1.4, 0.4, 1.4), mat('#ffffff'), s * 4.6, 5.5, 0, g); mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), mat('#cfd8dc'), s * 4.6, 0.3, 0, g); }
    const sm = new THREE.MeshStandardMaterial({ map: signTex('🏫 TRƯỜNG THCS ĐẢO IC3', '#1565c0', '#ffffff', 1024, 140, 84), roughness: 0.7 });
    mesh(new THREE.BoxGeometry(10.4, 1.5, 0.5), [mat('#1565c0'), mat('#1565c0'), mat('#1565c0'), mat('#1565c0'), sm, sm], 0, 5.0, 0, g);
    const ux = Math.cos(Math.PI / 4), uz = Math.sin(Math.PI / 4); for (const s of [-1, 1]) col(gx + s * 4.6 * ux, gz + s * 4.6 * uz, 0.8);
  }
  mesh(new THREE.CylinderGeometry(9, 9, 0.12, 28), mat('#e6dfd2'), PLAZA.x, 0.02, PLAZA.z, root, false);
  { // đài phun nước
    const { x, z } = PLAZA; mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.7, 20), mat('#cfc6b6'), x, 0.35, z, root); mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.05, 20), mat('#4fc3f7', { roughness: 0.2 }), x, 0.66, z, root, false);
    mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 10), mat('#e0e0e0'), x, 1.2, z, root); const top = mesh(new THREE.SphereGeometry(0.55, 12, 8), mat('#81d4fa', { transparent: true, opacity: 0.7, roughness: 0.1 }), x, 2.2, z, dyn, false);
    W.updaters.push((t) => { top.scale.set(1 + Math.sin(t * 3) * 0.08, 1 + Math.cos(t * 3) * 0.15, 1 + Math.sin(t * 3) * 0.08); }); col(x, z, 2.9);
  }
  const lane = (x0, z0, x1, z1, w = 3.2) => { const L = Math.hypot(x1 - x0, z1 - z0); const b = mesh(new THREE.BoxGeometry(w, 0.06, L), mat('#d7c9a8', { roughness: 1 }), (x0 + x1) / 2, 0.025, (z0 + z1) / 2, root, false); b.rotation.y = Math.atan2(x1 - x0, z1 - z0); };
  lane(94, -94, PLAZA.x, PLAZA.z, 6); lane(PLAZA.x, PLAZA.z, 93, -142); lane(PLAZA.x, PLAZA.z, 111, -128); lane(111, -128, 111, -167); lane(111, -132, 182, -133); lane(PLAZA.x, PLAZA.z, 130, -111);
  // sân trường lát gạch trước toà nhà
  { const yt = canvasTex(64, 64, (g) => { g.fillStyle = '#d9cbb3'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c9b89c'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); }, [(YARD.x1 - YARD.x0) / 3, (YARD.z1 - YARD.z0) / 3]); const f = mesh(new THREE.PlaneGeometry(YARD.x1 - YARD.x0, YARD.z1 - YARD.z0), new THREE.MeshStandardMaterial({ map: yt, roughness: 1 }), (YARD.x0 + YARD.x1) / 2, 0.03, (YARD.z0 + YARD.z1) / 2, root, false); f.rotation.x = -Math.PI / 2; }
  // cột cờ giữa sân trường
  { const fx = 138, fz = -173; mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 14), mat('#cfc6b6'), fx, 0.25, fz, root); mesh(new THREE.CylinderGeometry(0.12, 0.14, 9, 8), mat('#eceff1', { metalness: 0.5 }), fx, 4.8, fz, root); const f = mesh(new THREE.BoxGeometry(2.4, 1.6, 0.05), new THREE.MeshStandardMaterial({ map: canvasTex(120, 80, (g) => { g.fillStyle = '#da251d'; g.fillRect(0, 0, 120, 80); g.fillStyle = '#ffff00'; g.font = '56px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', 60, 42); }), roughness: 0.8, side: THREE.DoubleSide }), fx + 1.25, 8.4, fz, dyn); W.updaters.push((t) => { f.rotation.y = Math.sin(t * 2) * 0.2; }); col(fx, fz, 1.9); }
  // ghế đá & bồn cây quanh sân trường
  for (const x of [116, 126, 150, 160]) { mesh(new THREE.BoxGeometry(2.2, 0.45, 0.7), mat('#b0bec5'), x, 0.3, -169.5, root); seatF(x - 0.5, -169.5, 0.6, 0, 'bench', 0); seatF(x + 0.5, -169.5, 0.6, 0, 'bench', 0); col(x, -169.5, 0.6); }
  for (const x of [121, 155]) { mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.6, 12), mat('#a1887f'), x, 0.3, -176, root); tree(x, -176, 'round', 1.0); col(x, -176, 1.6); }

  // ---------- lửa trại buổi tối ----------
  {
    const { x: fx, z: fz } = CAMP;
    mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.08, 24), mat('#cdb48a', { roughness: 1 }), fx, 0.02, fz, root, false);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; mesh(new THREE.DodecahedronGeometry(0.3, 0), mat('#9e9e9e'), fx + Math.cos(a) * 1.0, 0.16, fz + Math.sin(a) * 1.0, root); }
    for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.6, 6), mat('#6d4c41'), fx, 0.3, fz, root); l.rotation.set(Math.PI / 2 - 0.55, (i * Math.PI) / 4, 0); }
    const fire = new THREE.Group(); fire.position.set(fx, 0.3, fz); dyn.add(fire); const flames = [];
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.3 + (i % 2) * 0.12, 1.2, 6), new THREE.MeshBasicMaterial({ color: ['#ff5722', '#ffb300', '#ffeb3b'][i % 3], transparent: true, opacity: 0.85 })); f.position.set(Math.cos(i) * 0.2, 0.55, Math.sin(i) * 0.2); fire.add(f); flames.push(f); }
    const sparks = []; for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: '#ffcc80' })); fire.add(p); sparks.push(p); }
    const light = new THREE.PointLight('#ff9a3c', 0, 18, 1.5); light.position.set(fx, 1.6, fz); dyn.add(light);
    W.updaters.push((t) => {
      const on = (W.fireLight || 0) > 0.15; fire.visible = on; light.intensity = on ? (W.fireLight || 0) * (3 + Math.sin(t * 20) * 0.5) : 0;
      if (!on) return; flames.forEach((f, i) => { f.scale.set(1, 0.7 + Math.sin(t * 11 + i * 2) * 0.28 + Math.random() * 0.1, 1); f.rotation.y = t * 2 + i; });
      sparks.forEach((p, i) => { const k = (t * 0.6 + i / sparks.length) % 1; p.position.set(Math.sin(i * 7 + t) * 0.4 * k, 0.6 + k * 3.2, Math.cos(i * 5 + t) * 0.4 * k); p.visible = k < 0.9; });
    });
    col(fx, fz, 1.2);
    W.campSeats = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.2, lx = fx + Math.cos(a) * 3.1, lz = fz + Math.sin(a) * 3.1; const lg = mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.5, 8), mat('#8d6e63'), lx, 0.3, lz, root); lg.rotation.set(0, -a, Math.PI / 2); W.campSeats.push(seatF(lx, lz, 0.6, Math.atan2(fx - lx, fz - lz), 'log', 0)); col(lx, lz, 0.55); }
    W.fires = [W.fire, { x: fx, z: fz, night: true }].filter(Boolean);
    W.triggers.push({ id: 'camp', x: fx + 4.2, z: fz + 2, r: 1.6 });
    label('camp', 'Lửa trại', '🔥', fx, 4.5, fz);
  }

  // ---------- cây, đèn & hàng rào quanh đảo ----------
  const rects = [[LAB.x0 - 3, LAB.z0 - 3, LAB.x1 + 3, LAB.z1 + 6], [HALL.x0 - 3, HALL.z0 - 3, HALL.x1 + 3, HALL.z1 + 6], [116, -166, 153, -136], [STADIUM.x - STADIUM.w - 5, STADIUM.z - STADIUM.d - 5, STADIUM.x + STADIUM.w + 5, STADIUM.z + STADIUM.d + 8], [SCHOOL.x0 - 3, SCHOOL.z0 - 3, SCHOOL.x1 + 3, YARD.z1 + 2], [107, -170, 186, -128], [CAMP.x - 6, CAMP.z - 6, CAMP.x + 6, CAMP.z + 6]];
  const freeSpot = (x, z) => rects.every(([a, b, c, d]) => x < a || x > c || z < b || z > d) && Math.hypot(x - PLAZA.x, z - PLAZA.z) > 12 && Math.hypot(x - 96, z + 96) > 9 && !(Math.abs(x - 98) < 4 && z < -104 && z > -142);
  for (let i = 0, k = 0; i < 1500 && k < 90; i++) { const a = rnd() * Math.PI * 2, r = 6 + rnd() * (I.r - 9), x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r; if (!freeSpot(x, z)) continue; tree(x, z, ['round', 'pine', 'cherry'][k % 3], 0.8 + rnd() * 0.5); k++; }
  { const N = 110, gap = Math.atan2(1, -1); for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.06) continue; const x = I.x + Math.cos(a) * (I.r - 1.2), z = I.z + Math.sin(a) * (I.r - 1.2); mesh(new THREE.BoxGeometry(0.25, 1.2, 0.25), mat('#a8743f'), x, 0.6, z, root); const a2 = ((i + 0.5) / N) * Math.PI * 2, len = (2 * Math.PI * (I.r - 1.2)) / N; for (const y of [0.45, 0.9]) { const r2 = mesh(new THREE.BoxGeometry(len, 0.12, 0.08), mat('#c79058'), I.x + Math.cos(a2) * (I.r - 1.2), y, I.z + Math.sin(a2) * (I.r - 1.2), root); r2.rotation.y = -a2 + Math.PI / 2; } } }
  for (let a = 0; a < Math.PI * 2; a += 0.21) { const x = I.x + Math.cos(a) * (I.r - 4.5), z = I.z + Math.sin(a) * (I.r - 4.5); if (freeSpot(x, z) && Math.abs(Math.atan2(Math.sin(a - Math.atan2(1, -1)), Math.cos(a - Math.atan2(1, -1)))) > 0.2) tree(x, z, 'palm', 0.9 + rnd() * 0.3); }
  for (const [x, z] of [[108, -114], [108, -126], [114, -140], [114, -160], [128, -130], [160, -130], [176, -130], [98, -136], [168, -100], [126, -98]]) lamp(x, z);

  // ---------- vỏ toà nhà 1 tầng: tường (có cửa), cửa sổ, mái – tách riêng để làm mờ ----------
  function shell(B, h, wallCol0, roofKind, roofCol, name, sign) {
    const g = new THREE.Group(); bg.add(g);
    const wallM = new THREE.MeshStandardMaterial({ color: wallCol0, roughness: 0.85, transparent: true, opacity: 1 }), trimM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, transparent: true, opacity: 1 });
    const glassM = new THREE.MeshStandardMaterial({ color: '#9fd6ff', roughness: 0.15, transparent: true, opacity: 0.55 });
    const w = B.x1 - B.x0, d = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, T = 0.4;
    const wall = (x, z, lw, ld, hh = h, y = hh / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(lw, hh, ld), wallM); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    wall(cx, B.z0, w, T); wall(B.x0, cz, T, d); wall(B.x1, cz, T, d);
    const [d0, d1] = B.door; wall((B.x0 + d0) / 2, B.z1, d0 - B.x0, T); wall((d1 + B.x1) / 2, B.z1, B.x1 - d1, T); wall((d0 + d1) / 2, B.z1, d1 - d0, T, h - 3, 3 + (h - 3) / 2);
    for (let x = B.x0 + 3; x < B.x1 - 2; x += 4) { if (x > d0 - 2 && x < d1 + 2) continue; for (const z of [B.z1 + 0.22, B.z0 - 0.22]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.05), glassM); gw.position.set(x, Math.min(h * 0.55, 2.4), z); g.add(gw); const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), trimM); fr.position.set(x, Math.min(h * 0.55, 2.4) - 0.75, z); g.add(fr); } }
    for (let z = B.z0 + 3; z < B.z1 - 2; z += 4) for (const x of [B.x0 - 0.22, B.x1 + 0.22]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 2.2), glassM); gw.position.set(x, Math.min(h * 0.55, 2.4), z); g.add(gw); }
    for (const [x, z] of [[B.x0, B.z0], [B.x1, B.z0], [B.x0, B.z1], [B.x1, B.z1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.7, h + 0.2, 0.7), trimM); c.position.set(x, h / 2, z); g.add(c); }
    const sg = new THREE.Mesh(new THREE.BoxGeometry(Math.min(12, w - 4), 1.3, 0.2), new THREE.MeshStandardMaterial({ map: signTex(sign, wallCol0 === '#ffffff' ? '#1565c0' : '#c62828', '#ffffff', 1024, 120, 80), roughness: 0.8 })); sg.position.set((d0 + d1) / 2, h + 0.2, B.z1 + 0.35); g.add(sg);
    const roof = new THREE.Group(); g.add(roof); const rm = new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.7, flatShading: true });
    if (roofKind === 'gable') { const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.8, 0); s.lineTo(0, 3.4); s.lineTo(w / 2 + 0.8, 0); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: d + 1.6, bevelEnabled: false }); geo.translate(0, 0, -(d + 1.6) / 2); const m = new THREE.Mesh(geo, rm); m.position.set(cx, h, cz); m.castShadow = true; roof.add(m); }
    else { const m = new THREE.Mesh(new THREE.CylinderGeometry(d / 2 + 0.8, d / 2 + 0.8, w + 1.2, 28, 1, false, 0, Math.PI), rm); m.rotation.set(0, 0, Math.PI / 2); m.position.set(cx, h - 0.2, cz); m.scale.set(0.42, 1, 1); m.castShadow = true; roof.add(m); const rimM = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.4, d + 1.4), trimM); rimM.position.set(cx, h, cz); roof.add(rimM); }
    wallCol(B.x0, B.z0, B.x1, B.z0, 0.4); wallCol(B.x0, B.z0, B.x0, B.z1, 0.4); wallCol(B.x1, B.z0, B.x1, B.z1, 0.4); wallCol(B.x0, B.z1, d0 - 0.2, B.z1, 0.4); wallCol(d1 + 0.2, B.z1, B.x1, B.z1, 0.4);
    W.roofs.push({ B, roof, wallM, trimM, glassM, name });
    return g;
  }

  // ======================= PHÒNG TIN HỌC (48 máy) =======================
  {
    const B = LAB; shell(B, 4.4, '#ffffff', 'gable', '#1565c0', 'lab', '💻 PHÒNG TIN HỌC');
    const floorT = canvasTex(64, 64, (g) => { g.fillStyle = '#eceff1'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#cfd8dc'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64); g.fillStyle = '#e3e8ea'; g.fillRect(2, 2, 30, 30); g.fillRect(34, 34, 30, 30); }, [(B.x1 - B.x0) / 2, (B.z1 - B.z0) / 2]);
    const fl = mesh(new THREE.PlaneGeometry(B.x1 - B.x0, B.z1 - B.z0), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.6 }), (B.x0 + B.x1) / 2, 0.05, (B.z0 + B.z1) / 2, root, false); fl.rotation.x = -Math.PI / 2;
    // bảng, màn chiếu, máy chiếu, bàn giáo viên
    mesh(new THREE.BoxGeometry(6.5, 2.1, 0.1), new THREE.MeshStandardMaterial({ map: signTex('IC3 · TIN HỌC', '#ffffff', '#1565c0', 512, 168, 70), roughness: 0.5 }), 86.5, 2.2, B.z0 + 0.3, root);
    mesh(new THREE.BoxGeometry(5, 2.8, 0.06), new THREE.MeshBasicMaterial({ map: canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#0b1026'; g.fillRect(0, 0, w, h); g.fillStyle = '#69f0ae'; g.font = 'bold 18px monospace'; g.fillText('PHÒNG TIN HỌC', 50, 62); g.fillStyle = '#ffd54f'; g.font = '13px monospace'; g.fillText('Bài kiểm tra IC3 ≥ 850', 40, 98); g.fillText('→ mở khoá trò chơi pixel', 32, 120); }) }), 94.5, 2.4, B.z0 + 0.3, root);
    mesh(new THREE.BoxGeometry(0.6, 0.25, 0.5), mat('#eeeeee'), 94.5, 4.0, B.z0 + 5, root);
    mesh(new THREE.BoxGeometry(3, 0.8, 1.1), mat('#8d6e63'), 88, 0.4, B.z0 + 2.6, root); mesh(new THREE.BoxGeometry(0.8, 0.5, 0.05), mat('#212121'), 88, 1.05, B.z0 + 2.3, root); col(87.2, B.z0 + 2.6, 0.75); col(88.8, B.z0 + 2.6, 0.75);
    // 6 dãy × 8 máy (2 khối 4 máy, lối đi ở giữa)
    const scrM = new THREE.MeshBasicMaterial({ map: screenTex('lock') });
    const XS = [82.9, 84.5, 86.1, 87.7, 92.3, 93.9, 95.5, 97.1], ZS = [-160, -157.3, -154.6, -151.9, -149.2, -146.5];
    for (const z of ZS) {
      for (const [a, b] of [[82.1, 88.5], [91.5, 97.9]]) { mesh(new THREE.BoxGeometry(b - a, 0.08, 0.9), mat('#f5f5f5'), (a + b) / 2, 0.76, z, root); for (const lx of [a + 0.06, (a + b) / 2, b - 0.06]) mesh(new THREE.BoxGeometry(0.06, 0.74, 0.84), mat('#9e9e9e'), lx, 0.37, z, root); mesh(new THREE.BoxGeometry(b - a, 0.5, 0.04), mat('#cfd8dc'), (a + b) / 2, 0.45, z - 0.4, root); { const n0 = W.colliders.length; wallCol(a + 0.35, z, b - 0.35, z, 0.42); for (let q = n0; q < W.colliders.length; q++) W.colliders[q].soft = true; } }
      for (const x of XS) {
        mesh(new THREE.BoxGeometry(0.95, 0.6, 0.05), mat('#212121'), x, 1.22, z - 0.22, root); const sc = mesh(new THREE.PlaneGeometry(0.88, 0.53), scrM, x, 1.22, z - 0.19, root, false); sc.userData.keep = true;
        mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), mat('#424242'), x, 0.92, z - 0.25, root); mesh(new THREE.BoxGeometry(0.6, 0.03, 0.22), mat('#424242'), x, 0.81, z + 0.08, root); mesh(new THREE.BoxGeometry(0.1, 0.03, 0.15), mat('#616161'), x + 0.45, 0.81, z + 0.1, root);
        mesh(new THREE.BoxGeometry(0.26, 0.55, 0.55), mat('#37474f'), x + 0.58, 0.36, z - 0.1, root); mesh(new THREE.BoxGeometry(0.02, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: '#69f0ae' }), x + 0.44, 0.56, z + 0.18, root, false);
        mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), mat('#1e88e5'), x, 0.5, z + 0.85, root); mesh(new THREE.BoxGeometry(0.5, 0.55, 0.08), mat('#1e88e5'), x, 0.85, z + 1.1, root); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6), mat('#424242'), x, 0.25, z + 0.85, root);
        const i = W.pcs.length; W.pcs.push({ i, x, z: z + 0.85, face: Math.PI, y: 0.56, mx: x, my: 1.22, mz: z - 0.18 }); W.triggers.push({ id: 'pc', i, x, z: z + 1.05, r: 0.78 });
      }
    }
    // góc lắp ráp PC: 3 bàn thợ có vỏ máy mở, bo mạch, RAM, card đồ hoạ + kệ linh kiện
    for (const z of [-160, -154.5, -149]) {
      const x = 103.2; mesh(new THREE.BoxGeometry(1.3, 0.1, 2.8), mat('#a1785a'), x, 0.9, z, root); for (const [lx, lz] of [[-0.55, -1.3], [0.55, -1.3], [-0.55, 1.3], [0.55, 1.3]]) mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), mat('#6d4c41'), x + lx, 0.45, z + lz, root);
      mesh(new THREE.BoxGeometry(1.0, 1.0, 0.5), mat('#263238'), x + 0.05, 1.45, z - 0.7, root); mesh(new THREE.BoxGeometry(0.9, 0.9, 0.03), new THREE.MeshStandardMaterial({ color: '#80deea', transparent: true, opacity: 0.35 }), x + 0.05, 1.45, z - 0.44, root, false);
      mesh(new THREE.BoxGeometry(0.6, 0.6, 0.02), mat('#2e7d32'), x + 0.05, 1.5, z - 0.7, root); mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), mat('#b0bec5', { metalness: 0.6 }), x + 0.05, 1.6, z - 0.6, root);
      mesh(new THREE.BoxGeometry(0.5, 0.04, 0.7), mat('#1b5e20'), x, 0.97, z + 0.4, root); for (let k = 0; k < 2; k++) mesh(new THREE.BoxGeometry(0.4, 0.04, 0.06), mat('#212121'), x, 1.0, z + 0.25 + k * 0.1, root);
      mesh(new THREE.BoxGeometry(0.25, 0.12, 0.6), mat('#212121'), x - 0.3, 1.0, z + 0.95, root); for (const fz of [0.8, 1.1]) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10), mat('#ff5252'), x - 0.3, 1.07, z + fz, root);
      col(x, z - 0.8, 0.75); col(x, z + 0.8, 0.75); W.triggers.push({ id: 'pcbench', x: x - 1.6, z, r: 1.3 });
    }
    mesh(new THREE.BoxGeometry(0.5, 2.2, 3.4), mat('#8d6e63'), 105.4, 1.1, -144.6, root); for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) mesh(new THREE.BoxGeometry(0.3, 0.25, 0.4), mat(['#ef5350', '#42a5f5', '#66bb6a', '#ffca28'][(k + j) % 4]), 105.2, 0.4 + k * 0.5, -146 + j * 0.6, root); col(105.4, -144.6, 1.0);
    mesh(new THREE.BoxGeometry(0.1, 0.9, 3.8), new THREE.MeshStandardMaterial({ map: signTex('🛠️ GÓC LẮP RÁP PC', '#ffd54f', '#5d4037', 1024, 220, 110), roughness: 0.8 }), B.x1 - 0.28, 2.6, -154.5, root);
    for (const [z, t, c] of [[-158, '🖱️ CHUỘT', '#ffcdd2'], [-150, '⌨️ BÀN PHÍM', '#c8e6c9']]) mesh(new THREE.BoxGeometry(0.06, 1.2, 2.6), new THREE.MeshStandardMaterial({ map: signTex(t, c, '#1d1d1f', 512, 240, 90), roughness: 0.8 }), B.x0 + 0.25, 2.2, z, root);
    W.triggers.push({ id: 'lab', x: 93, z: B.z1 + 2.4, r: 2.6 });
    label('lab', 'Phòng tin học · 48 máy', '💻', 93, 9, (B.z0 + B.z1) / 2);
    W.labSeats = W.pcs.map((p) => p.i);
  }

  // ======================= NHÀ THI ĐẤU ĐA NĂNG =======================
  {
    const B = HALL; shell(B, 9, '#eceff1', 'arc', '#c62828', 'hall', '🏟️ NHÀ THI ĐẤU ĐA NĂNG');
    const w = B.x1 - B.x0 - 1, d = B.z1 - B.z0 - 1, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
    const ft = canvasTex(1024, 800, (g, Wd, Hd) => {
      for (let i = 0; i < 36; i++) { g.fillStyle = i % 2 ? '#d9a066' : '#d19356'; g.fillRect(0, (i * Hd) / 36, Wd, Hd / 36 + 1); }
      g.strokeStyle = 'rgba(120,70,30,.25)'; g.lineWidth = 1; for (let i = 0; i < 300; i++) { const y = Math.random() * Hd, x = Math.random() * Wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y); g.stroke(); }
      const mx = 70, my = 200, Wc = Wd - 2 * mx, Hc = Hd - my - 150;
      g.fillStyle = 'rgba(30,136,229,.55)'; g.fillRect(mx, my, Wc, Hc);
      g.fillStyle = 'rgba(229,57,53,.6)'; for (const x of [mx, Wd - mx - 170]) g.fillRect(x, my + Hc / 2 - 100, 170, 200);
      g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(mx, my, Wc, Hc); g.beginPath(); g.moveTo(Wd / 2, my); g.lineTo(Wd / 2, my + Hc); g.stroke(); g.beginPath(); g.arc(Wd / 2, my + Hc / 2, 80, 0, 7); g.stroke();
      for (const [x, s] of [[mx, 1], [Wd - mx, -1]]) { g.strokeRect(Math.min(x, x + s * 170), my + Hc / 2 - 100, 170, 200); g.beginPath(); g.arc(x + s * 170, my + Hc / 2, 80, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(x, my + Hc / 2, 260, -Math.PI / 2 + (s < 0 ? Math.PI : 0), Math.PI / 2 + (s < 0 ? Math.PI : 0)); g.stroke(); }
      g.strokeStyle = '#ffd54f'; g.lineWidth = 3; g.strokeRect(mx + 70, my + 50, Wc - 140, Hc - 100);
    });
    const fl = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.35, metalness: 0.05 }), cx, 0.05, cz, root, false); fl.rotation.x = -Math.PI / 2;
    // khán đài phía bắc 4 bậc (ngồi được)
    for (let t = 0; t < 4; t++) { const z = B.z0 + 1.2 + t * 1.1, y = 0.45 + t * 0.6; mesh(new THREE.BoxGeometry(w - 6, 0.5 + t * 0.6, 1.1), mat('#90a4ae'), cx, (0.5 + t * 0.6) / 2, z, root); for (let x = cx - (w - 8) / 2; x <= cx + (w - 8) / 2; x += 2.0) { mesh(new THREE.BoxGeometry(0.9, 0.12, 0.6), mat(['#e53935', '#1e88e5', '#ffd400', '#43a047'][t]), x, y + 0.36, z, root); W.standSeats.push(seatF(x, z, y + 0.42, 0, 'stand', 0)); } }
    wallCol(cx - (w - 6) / 2, B.z0 + 4.4, cx + (w - 6) / 2, B.z0 + 4.4, 0.2);
    mesh(new THREE.BoxGeometry(6, 2, 0.2), new THREE.MeshStandardMaterial({ map: signTex('NHÀ  0 : 0  KHÁCH', '#111111', '#ff5252', 768, 256, 110), roughness: 0.6 }), cx, 7, B.z0 + 0.4, root);
    for (const x of [B.x0 + 4, B.x1 - 4]) { mesh(new THREE.BoxGeometry(2.6, 0.08, 1.5), mat('#1565c0'), x, 0.76, B.z1 - 3, root); mesh(new THREE.BoxGeometry(0.03, 0.16, 1.5), mat('#ffffff'), x, 0.88, B.z1 - 3, root); for (const [lx, lz] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), mat('#424242'), x + lx, 0.37, B.z1 - 3 + lz, root); col(x - 0.7, B.z1 - 3, 0.8); col(x + 0.7, B.z1 - 3, 0.8); }
    for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(2.2, 0.15, 0.6), mat('#fffde7', { emissive: '#fff59d', emissiveIntensity: 0.5 }), B.x0 + 4 + k * 5.6, 8.4, cz, root, false);
    hoop(B.x0 + 1.4, cz + 1, Math.PI / 2, true); hoop(B.x1 - 1.4, cz + 1, -Math.PI / 2, true);
    W.triggers.push({ id: 'hall', x: 182, z: B.z1 + 2.4, r: 2.6 });
    label('hall', 'Nhà thi đấu đa năng', '🏟️', cx, 13, cz);
  }

  // ---------- cột rổ ----------
  function hoop(x, z, face) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; root.add(g);
    mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.6, 8), mat('#455a64'), 0, 1.8, -0.9, g); mesh(new THREE.BoxGeometry(0.12, 0.12, 1.0), mat('#455a64'), 0, 3.5, -0.45, g);
    mesh(new THREE.BoxGeometry(1.8, 1.05, 0.06), mat('#ffffff'), 0, 3.5, 0, g); mesh(new THREE.BoxGeometry(0.6, 0.45, 0.07), mat('#e53935'), 0, 3.35, 0.005, g); mesh(new THREE.BoxGeometry(0.5, 0.35, 0.08), mat('#ffffff'), 0, 3.35, 0.01, g);
    const rim = mesh(new THREE.TorusGeometry(0.23, 0.02, 6, 18), mat('#ff6d00'), 0, 3.05, 0.3, g); rim.rotation.x = Math.PI / 2;
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.15, 0.4, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.8 })); net.position.set(0, 2.83, 0.3);
    const gd = new THREE.Group(); gd.position.copy(g.position); gd.rotation.y = face; dyn.add(gd); gd.add(net);
    col(x - Math.sin(face) * 0.9, z - Math.cos(face) * 0.9, 0.3);
    const fwd = new THREE.Vector3(Math.sin(face), 0, Math.cos(face)), rimW = new THREE.Vector3(x, 3.05, z).addScaledVector(fwd, 0.3), spot = new THREE.Vector3(x, 0, z).addScaledVector(fwd, 4.6);
    const i = W.hoops.length; W.hoops.push({ i, rim: rimW, spot, face: face + Math.PI, net }); W.triggers.push({ id: 'hoop', i, x: spot.x, z: spot.z, r: 1.4 });
  }

  // ======================= 2 SÂN BÓNG RỔ NGOÀI TRỜI =======================
  const ct = canvasTex(256, 440, (g, Wd, Hd) => { g.fillStyle = '#ef6c00'; g.fillRect(0, 0, Wd, Hd); g.fillStyle = '#1565c0'; g.fillRect(12, 12, Wd - 24, Hd - 24); g.fillStyle = '#ef6c00'; for (const y of [12, Hd - 12 - 90]) g.fillRect(Wd / 2 - 45, y, 90, 90); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(12, 12, Wd - 24, Hd - 24); g.beginPath(); g.moveTo(12, Hd / 2); g.lineTo(Wd - 12, Hd / 2); g.stroke(); g.beginPath(); g.arc(Wd / 2, Hd / 2, 30, 0, 7); g.stroke(); for (const [y, s] of [[12, 1], [Hd - 12, -1]]) { g.strokeRect(Wd / 2 - 45, s > 0 ? y : y - 90, 90, 90); g.beginPath(); g.arc(Wd / 2, y, 95, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : Math.PI * 2); g.stroke(); } });
  const courtM = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.9 });
  COURTS.forEach((C, ci) => {
    const f = mesh(new THREE.PlaneGeometry(C.w * 2, C.d * 2), courtM, C.x, 0.05, C.z, root, false); f.rotation.x = -Math.PI / 2;
    hoop(C.x, C.z - C.d + 0.3, 0); hoop(C.x, C.z + C.d - 0.3, Math.PI);
    for (const s of [-1, 1]) for (let k = -C.d; k <= C.d; k += 3) mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), mat('#78909c'), C.x + s * (C.w + 1), 1.2, C.z + k, root);
    const xs = ci === 0 ? [-1] : [1]; for (const s of xs) { mesh(new THREE.BoxGeometry(0.04, 2.2, C.d * 2), new THREE.MeshStandardMaterial({ color: '#90a4ae', transparent: true, opacity: 0.25 }), C.x + s * (C.w + 1), 1.2, C.z, root, false); wallCol(C.x + s * (C.w + 1), C.z - C.d, C.x + s * (C.w + 1), C.z + C.d, 0.2); }
    for (let k = 0; k < 3; k++) { const z = C.z - 6 + k * 6, bx = C.x + (ci === 0 ? -1 : 1) * (C.w + 2.6); mesh(new THREE.BoxGeometry(0.8, 0.45, 2.4), mat('#bcaaa4'), bx, 0.35, z, root); for (const o of [-0.7, 0.7]) seatF(bx, z + o, 0.6, ci === 0 ? Math.PI / 2 : -Math.PI / 2, 'bench', 0); col(bx, z, 0.9); }
  });
  label('court', 'Sân bóng rổ', '🏀', 134, 6, -151);

  // ======================= SÂN BÓNG ĐÁ + ĐƯỜNG CHẠY =======================
  {
    const S = STADIUM, FW = S.w * 2, FD = S.d * 2;
    const tr = mesh(new THREE.PlaneGeometry(FW + 7, FD + 6), mat('#c0533a', { roughness: 1 }), S.x, 0.035, S.z - 0.5, root, false); tr.rotation.x = -Math.PI / 2;
    for (let k = 1; k < 4; k++) for (const s of [-1, 1]) { const l = mesh(new THREE.PlaneGeometry(FW + 7, 0.06), mat('#ffffff'), S.x, 0.04, S.z - 0.5 + s * (FD / 2 + k * 0.75), root, false); l.rotation.x = -Math.PI / 2; }
    const ft = canvasTex(512, 320, (g, Wd, Hd) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#43a047' : '#4caf50'; g.fillRect((i * Wd) / 16, 0, Wd / 16 + 1, Hd); } g.strokeStyle = '#fff'; g.lineWidth = 3; const m = 10; g.strokeRect(m, m, Wd - 2 * m, Hd - 2 * m); g.beginPath(); g.moveTo(Wd / 2, m); g.lineTo(Wd / 2, Hd - m); g.stroke(); g.beginPath(); g.arc(Wd / 2, Hd / 2, 40, 0, 7); g.stroke(); for (const [x, s] of [[m, 1], [Wd - m, -1]]) { g.strokeRect(s > 0 ? x : x - 70, Hd / 2 - 80, 70, 160); g.strokeRect(s > 0 ? x : x - 26, Hd / 2 - 40, 26, 80); } });
    const f = mesh(new THREE.PlaneGeometry(FW, FD), new THREE.MeshStandardMaterial({ map: ft, roughness: 1 }), S.x, 0.05, S.z, root, false); f.rotation.x = -Math.PI / 2;
    const line = mat('#ffffff');
    for (const s of [-1, 1]) { const gx = S.x + s * (S.w + 0.2); for (const gz of [-2.4, 2.4]) { mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 6), line, gx, 1.1, S.z + gz, root); col(gx, S.z + gz, 0.2); } mesh(new THREE.BoxGeometry(0.14, 0.14, 5), line, gx, 2.2, S.z, root); const net = mesh(new THREE.BoxGeometry(1.4, 2.2, 4.8), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }), gx + s * 0.7, 1.1, S.z, root, false); net.castShadow = false; wallCol(gx + s * 1.4, S.z - 2.4, gx + s * 1.4, S.z + 2.4, 0.2); }
    for (let t = 0; t < 4; t++) { const z = S.z + S.d + 3.4 + t * 1.1, y = 0.4 + t * 0.55; mesh(new THREE.BoxGeometry(FW - 2, 0.4 + t * 0.55, 1.1), mat('#b0bec5'), S.x, (0.4 + t * 0.55) / 2, z, root); for (let x = S.x - FW / 2 + 2.5; x <= S.x + FW / 2 - 2.5; x += 2.4) { mesh(new THREE.BoxGeometry(0.9, 0.12, 0.6), mat(['#43a047', '#ffd400', '#1e88e5', '#e53935'][t]), x, y + 0.3, z, root); W.standSeats.push(seatF(x, z, y + 0.38, Math.PI, 'stand', 0)); } }
    wallCol(S.x - FW / 2 + 1, S.z + S.d + 2.8, S.x + FW / 2 - 1, S.z + S.d + 2.8, 0.25);
    for (const [x, z] of [[S.x - S.w - 3, S.z - S.d - 3.5], [S.x + S.w + 3, S.z - S.d - 3.5]]) { mesh(new THREE.CylinderGeometry(0.2, 0.25, 9, 8), mat('#78909c'), x, 4.5, z, root); mesh(new THREE.BoxGeometry(2.4, 1.4, 0.4), mat('#fff8e1', { emissive: '#fff59d', emissiveIntensity: 0.6 }), x, 9, z, root); col(x, z, 0.4); W.lamps.push({ x, z, y: 9 }); }
    W.fields = W.fields || []; W.fields.push({ x: S.x, z: S.z, w: S.w, d: S.d, goal: 2.4 });
    label('stadium', 'Sân bóng đá', '⚽', S.x, 6, S.z - S.d - 1);
  }

  // ======================= TRƯỜNG THCS 4 TẦNG (trệt + 3 lầu) =======================
  buildSchoolHouse();
  function buildSchoolHouse() {
    const S = SCHOOL, h = S.h, N = S.n, X0 = S.x0, X1 = S.x1, Z0 = S.z0, ZC = S.zc, Z1 = S.z1, CX0 = X0 + S.tw, CX1 = X1 - S.tw, RW = (CX1 - CX0) / 6, ZN = Z0 + 2.5, zMid = (Z0 + ZC) / 2;
    const groups = [], wallMs = [], trimMs = [];
    const glassM = new THREE.MeshStandardMaterial({ color: '#9fd6ff', roughness: 0.15, transparent: true, opacity: 0.55 });
    const roomName = (k, r) => (k === 0 ? ['🏢 Văn phòng', '📖 Thư viện', 'Lớp 6A', 'Lớp 6B', 'Lớp 6C', 'Lớp 6D'][r] : `Lớp ${6 + k}${'ABCDEF'[r]}`);
    W.storeyRooms = [];
    for (let k = 0; k < N; k++) {
      const y = k * h, g = new THREE.Group(); bg.add(g); groups.push(g);
      const wallM = new THREE.MeshStandardMaterial({ color: '#ffe08a', roughness: 0.85, transparent: true, opacity: 1 }), trimM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, transparent: true, opacity: 1 });
      wallMs.push(wallM); trimMs.push(trimM);
      const box = (w, hh, d, m, x, yy, z, cast = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, yy, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
      const wallX = (x0, x1, z, hh = h, y0 = y) => box(x1 - x0, hh, 0.3, wallM, (x0 + x1) / 2, y0 + hh / 2, z);
      const wallZ = (z0, z1, x, hh = h, y0 = y) => box(0.3, hh, z1 - z0, wallM, x, y0 + hh / 2, (z0 + z1) / 2);
      // sàn
      const floorCol = k === 0 ? '#e6dccb' : '#ddd3c2', corrCol = '#c9b79b';
      if (k === 0) { box(CX1 - CX0, 0.06, ZC - Z0, mat(floorCol), (CX0 + CX1) / 2, 0.03, (Z0 + ZC) / 2, false); box(X1 - X0, 0.06, Z1 - ZC, mat(corrCol), (X0 + X1) / 2, 0.04, (ZC + Z1) / 2, false); }
      else {
        box(CX1 - CX0, 0.3, ZC - Z0, mat(floorCol), (CX0 + CX1) / 2, y - 0.15, (Z0 + ZC) / 2); box(X1 - X0, 0.3, Z1 - ZC + 0.4, mat(corrCol), (X0 + X1) / 2, y - 0.15, (ZC + Z1 + 0.4) / 2);
        W.floors.push({ x0: CX0, x1: CX1, z0: Z0, z1: ZC, y }, { x0: X0, x1: X1, z0: ZC, z1: Z1 + 0.2, y });
      }
      // tường ngoài, tường hành lang, vách giữa các phòng
      wallX(X0, X1, Z0); wallZ(Z0, Z1, X0); wallZ(Z0, Z1, X1); wallZ(Z0, ZC, CX0); wallZ(Z0, ZC, CX1);
      for (let r = 1; r < 6; r++) wallZ(Z0, ZC, CX0 + r * RW);
      for (let r = 0; r < 6; r++) {
        const x0 = CX0 + r * RW, d0 = x0 + 5.3, d1 = x0 + 7.7;
        wallX(x0, d0, ZC); wallX(d1, x0 + RW, ZC); wallX(d0, d1, ZC, h - 2.4, y + 2.4);
        box(2.4, 0.06, 0.06, trimM, (d0 + d1) / 2, y + 2.4, ZC + 0.16);
        box(1.2, 2.3, 0.06, mat('#8d6e63'), d0 - 0.6 + 0.05, y + 1.15, ZC + 0.1); // cánh cửa mở sát tường
        for (const gx of [x0 + 2.6]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.36), glassM); gw.position.set(gx, y + 1.7, ZC); g.add(gw); }
        for (const gx of [x0 + 2.2, x0 + 5.8]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.36), glassM); gw.position.set(gx, y + 1.8, Z0); g.add(gw); box(2.4, 0.12, 0.2, trimM, gx, y + 1.05, Z0 - 0.2); }
        // biển tên phòng
        const sm = new THREE.MeshStandardMaterial({ map: signTex(roomName(k, r), '#1565c0', '#ffffff', 512, 128, 70), roughness: 0.7 });
        box(1.7, 0.42, 0.06, sm, (d0 + d1) / 2, y + 2.78, ZC + 0.2, false);
        W.storeyRooms.push({ k, r, name: roomName(k, r), x0, x1: x0 + RW });
      }
      // cột & lan can hành lang (lầu 1 trở lên)
      for (let x = X0; x <= X1 + 0.01; x += 8) { box(0.5, h, 0.5, trimM, x, y + h / 2, Z1); if (k === 0) col(x, Z1, 0.35); }
      box(X1 - X0, 0.35, 0.35, trimM, (X0 + X1) / 2, y + h - 0.17, Z1);
      if (k > 0) { box(X1 - X0, 0.9, 0.12, wallM, (X0 + X1) / 2, y + 0.45, Z1); box(X1 - X0 + 0.2, 0.12, 0.28, trimM, (X0 + X1) / 2, y + 0.95, Z1); wallY(X0, Z1, X1, Z1, 0.3, y - 0.3, y + 2.2); }
      // ---- cầu thang hai đầu nhà (chiếu nghỉ ở giữa) ----
      for (const tx of [X0, CX1]) {
        const xa = tx + 1.5, xb = tx + 4.5;
        if (k < N - 1) {
          // chiếu nghỉ phía bắc
          box(S.tw, 0.3, ZN - Z0, mat('#d7ccc8'), tx + S.tw / 2, y + h / 2 - 0.15, (Z0 + ZN) / 2); W.floors.push({ x0: tx, x1: tx + S.tw, z0: Z0, z1: ZN, y: y + h / 2 });
          // 2 vế thang: vế A đi lên phía bắc, vế B quay về phía nam
          const L = ZC - ZN, n = 11;
          for (let i = 0; i < n; i++) {
            const tA = y + ((i + 1) / n) * (h / 2), zA = ZC - ((i + 0.5) / n) * L; box(3, tA - (y - 0.1), L / n + 0.02, mat('#bdbdbd'), xa, (tA + y - 0.1) / 2, zA);
            const tB = y + h / 2 + ((i + 1) / n) * (h / 2), zB = ZN + ((i + 0.5) / n) * L; box(3, 0.32, L / n + 0.02, mat('#bdbdbd'), xb, tB - 0.16, zB);
            box(3, 0.04, 0.08, mat('#8d6e63'), xa, tA + 0.01, zA - L / n / 2 + 0.06, false);
          }
          W.ramps.push({ x0: tx, x1: tx + 3, za: ZC, zb: ZN, ya: y, yb: y + h / 2 }, { x0: tx + 3, x1: tx + S.tw, za: ZN, zb: ZC, ya: y + h / 2, yb: y + h });
          // vách ngăn giữa hai vế
          box(0.2, h, L, wallM, tx + 3, y + h / 2 + (k === 0 ? 0 : 0), (ZN + ZC) / 2);
        }
        if (k === 0) { box(3, 1.0, 0.3, wallM, xb, 0.5, ZC); wallY(tx + 3.2, ZC, tx + S.tw - 0.2, ZC, 0.3, -1, 1.6); } // không chui dưới gầm thang
        if (k === N - 1) { box(3, 1.0, 0.12, wallM, xa, y + 0.5, ZC); box(3.1, 0.1, 0.25, trimM, xa, y + 1.0, ZC); wallY(tx + 0.2, ZC, tx + 2.8, ZC, 0.3, y - 0.3, y + 2.2); }
      }
      if (k === 0) {
        wallCol(X0 + 3, ZN, X0 + 3, ZC, 0.2); wallCol(CX1 + 3, ZN, CX1 + 3, ZC, 0.2); // va chạm chung cho mọi tầng (cùng mặt bằng)
        wallCol(X0, Z0, X1, Z0, 0.35); wallCol(X0, Z0, X0, Z1, 0.35); wallCol(X1, Z0, X1, Z1, 0.35); wallCol(CX0, Z0, CX0, ZC, 0.3); wallCol(CX1, Z0, CX1, ZC, 0.3);
        for (let r = 1; r < 6; r++) wallCol(CX0 + r * RW, Z0, CX0 + r * RW, ZC, 0.3);
        for (let r = 0; r < 6; r++) { const x0 = CX0 + r * RW; wallCol(x0, ZC, x0 + 5.1, ZC, 0.2); wallCol(x0 + 7.9, ZC, x0 + RW, ZC, 0.2); }
      }
      // ---- nội thất từng phòng ----
      for (let r = 0; r < 6; r++) {
        const x0 = CX0 + r * RW, kind = k === 0 && r === 0 ? 'office' : k === 0 && r === 1 ? 'library' : 'class';
        const cY = (x, z, rr) => { colY(x, z, rr, y - 0.3, y + 2.5); W.colliders[W.colliders.length - 1].soft = true; };
        for (const lx of [x0 + 2.5, x0 + 5.5]) box(1.6, 0.08, 0.4, mat('#fffde7', { emissive: '#fff59d', emissiveIntensity: 0.5 }), lx, y + h - 0.08, zMid, false);
        if (kind === 'class') {
          box(0.1, 1.3, 3.6, mat('#2e5d3a'), x0 + 0.2, y + 1.6, zMid); box(0.14, 1.45, 3.8, mat('#8d6e63'), x0 + 0.17, y + 1.6, zMid); box(0.3, 0.06, 3.6, mat('#bcaaa4'), x0 + 0.3, y + 0.9, zMid, false);
          box(0.7, 0.8, 1.4, mat('#8d6e63'), x0 + 1.5, y + 0.4, zMid + 2.2); cY(x0 + 1.5, zMid + 1.9, 0.5); cY(x0 + 1.5, zMid + 2.5, 0.5);
          box(0.1, 1.0, 2.4, mat(['#ffcc80', '#a5d6a7', '#90caf9', '#f48fb1'][(k + r) % 4]), x0 + RW - 0.2, y + 1.7, zMid);
          for (const rx of [x0 + 2.8, x0 + 4.1, x0 + 5.4]) for (const cz of [-194.2, -191.6, -189.0]) {
            box(0.55, 0.06, 1.25, mat('#c8a27a'), rx, y + 0.74, cz); box(0.5, 0.7, 0.05, mat('#a1887f'), rx, y + 0.37, cz - 0.58); box(0.5, 0.7, 0.05, mat('#a1887f'), rx, y + 0.37, cz + 0.58);
            for (const o of [-0.3, 0.3]) { const sx = rx + 0.6, sz = cz + o; box(0.36, 0.05, 0.36, mat('#5d8aa8'), sx, y + 0.46, sz); box(0.05, 0.4, 0.36, mat('#5d8aa8'), sx + 0.18, y + 0.68, sz); const si = seatF(sx, sz, y + 0.52, -Math.PI / 2, 'chair', y); W.classSeats.push({ si, k }); }
            cY(rx, cz - 0.3, 0.36); cY(rx, cz + 0.3, 0.36);
          }
        } else if (kind === 'library') {
          for (let s = 0; s < 3; s++) { const sx = x0 + 1.2 + s * 2.4; box(2.2, 2.2, 0.45, mat('#8d6e63'), sx, y + 1.1, Z0 + 0.45); for (let j = 0; j < 4; j++) for (let b = 0; b < 6; b++) box(0.25, 0.38, 0.3, mat(['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc'][(b + j + s) % 5]), sx - 0.85 + b * 0.34, y + 0.35 + j * 0.52, Z0 + 0.5, false); wallY(sx - 1.1, Z0 + 0.5, sx + 1.1, Z0 + 0.5, 0.3, y - 0.3, y + 2.5); }
          for (const [tx, tz] of [[x0 + 3, zMid + 1], [x0 + 5.6, zMid + 1]]) { box(1.4, 0.06, 1.4, mat('#c8a27a'), tx, y + 0.74, tz); box(0.12, 0.72, 0.12, mat('#6d4c41'), tx, y + 0.37, tz); cY(tx, tz, 0.75); for (const [ox, oz, f] of [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, -1, 0], [0, 1, Math.PI]]) { box(0.4, 0.05, 0.4, mat('#ef6c00'), tx + ox, y + 0.46, tz + oz); W.classSeats.push({ si: seatF(tx + ox, tz + oz, y + 0.52, f, 'chair', y), k }); } }
        } else {
          for (const [dx, dz] of [[x0 + 2, Z0 + 1.6], [x0 + 5, Z0 + 1.6], [x0 + 2, zMid + 1.2]]) { box(1.6, 0.06, 0.8, mat('#795548'), dx, y + 0.76, dz); box(1.5, 0.72, 0.06, mat('#6d4c41'), dx, y + 0.38, dz - 0.36); box(0.6, 0.4, 0.05, mat('#212121'), dx, y + 1.0, dz - 0.15); cY(dx - 0.4, dz, 0.45); cY(dx + 0.4, dz, 0.45); box(0.4, 0.05, 0.4, mat('#37474f'), dx, y + 0.46, dz + 0.75); W.classSeats.push({ si: seatF(dx, dz + 0.75, y + 0.52, Math.PI, 'chair', y), k }); }
          box(0.5, 1.8, 1.6, mat('#90a4ae'), x0 + RW - 0.5, y + 0.9, Z0 + 1.2); cY(x0 + RW - 0.5, Z0 + 1.2, 0.8);
        }
      }
      // chậu cây hành lang
      for (let x = X0 + 4; x < X1 - 2; x += 8) { box(0.6, 0.5, 0.6, mat('#a1887f'), x, y + 0.25, Z1 - 0.6); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), mat('#4caf50')); lf.position.set(x, y + 0.9, Z1 - 0.6); g.add(lf); colY(x, Z1 - 0.6, 0.4, y - 0.3, y + 2.5); W.colliders[W.colliders.length - 1].soft = true; }
      if (k === 0) { // ghế chờ ở hành lang tầng trệt
        for (const x of [CX0 + 12, CX0 + 36]) { box(2, 0.42, 0.5, mat('#90a4ae'), x, 0.3, ZC + 0.6); seatF(x - 0.5, ZC + 0.6, 0.56, Math.PI, 'bench', 0); seatF(x + 0.5, ZC + 0.6, 0.56, Math.PI, 'bench', 0); colY(x - 0.5, ZC + 0.6, 0.4, -0.3, 2.5); colY(x + 0.5, ZC + 0.6, 0.4, -0.3, 2.5); }
      }
      mergeGroup(g);
    }
    // mái + biển trường
    const roofG = new THREE.Group(); bg.add(roofG); const top = N * h, rd = Z1 - Z0 + 1.6;
    { const o = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0 + 0.8, 0.4, Z1 - Z0 + 0.8), new THREE.MeshStandardMaterial({ color: '#eeeeee', roughness: 0.8 })); o.position.set((X0 + X1) / 2, top + 0.2, (Z0 + Z1) / 2); o.castShadow = true; roofG.add(o); }
    { const s = new THREE.Shape(); s.moveTo(-rd / 2, 0); s.lineTo(0, 3.4); s.lineTo(rd / 2, 0); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: X1 - X0 + 1.6, bevelEnabled: false }); geo.translate(0, 0, -(X1 - X0 + 1.6) / 2); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.7, flatShading: true })); m.rotation.y = Math.PI / 2; m.position.set((X0 + X1) / 2, top + 0.4, (Z0 + Z1) / 2); m.castShadow = true; roofG.add(m); }
    { const m = new THREE.Mesh(new THREE.BoxGeometry(22, 2.0, 0.3), new THREE.MeshStandardMaterial({ map: signTex('TRƯỜNG THCS ĐẢO IC3', '#1565c0', '#ffffff', 1024, 96, 72), roughness: 0.7 })); m.position.set((X0 + X1) / 2, top + 1.4, Z1 + 0.6); roofG.add(m);
      const e = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 24), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#ffd54f'; g.fillRect(0, 0, 128, 128); g.font = '80px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏫', 64, 70); }), roughness: 0.6 })); e.rotation.x = Math.PI / 2; e.position.set((X0 + X1) / 2, top + 3.4, Z1 - 3.5); roofG.add(e); }
    W.storeys = { B: { x0: X0, x1: X1, z0: Z0, z1: Z1 + 0.3 }, nav: { x0: X0 + 0.3, x1: X1 - 0.3, z0: Z0 + 0.3, z1: Z1 - 0.3 }, groups, roof: roofG, wallMs, trimMs, h, n: N };
    W.triggers.push({ id: 'school', x: (X0 + X1) / 2, z: Z1 + 2.2, r: 2.4, fy: 0 });
    label('school', 'Trường THCS Đảo IC3', '🏫', (X0 + X1) / 2, N * h + 5.5, (Z0 + Z1) / 2);
  }

  // điểm dạo chơi cho học sinh NPC (mặt đất)
  W.npcSpots = [[PLAZA.x + 6, PLAZA.z - 4], [112, -120], [126, -172], [150, -171], [138, -179], [118, -185], [156, -185], [130, -185.5], [111, -150], [134, -138], [156, -134], [90, -144], [90, -153], [172, -140], [190, -142], [128, -108], [170, -112], [148, -129], [100, -112], [160, -176]];
  W.school = { roofs: W.roofs };
  return bg;
}
