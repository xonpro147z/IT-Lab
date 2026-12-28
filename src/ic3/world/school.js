// IT Island – ĐẢO HỌC ĐƯỜNG (đảo thứ hai, nối bằng cầu):
// Trường THCS 4 tầng (trệt + 3 lầu, cầu thang hai đầu, hành lang, 24 phòng), Phòng tin học 48 máy,
// Nhà thi đấu đa năng, 2 sân bóng rổ, sân bóng đá có đường chạy & khán đài.
// Tường & mái của toà nhà nằm riêng (không gộp chung với đảo) để làm mờ / ẩn tầng trên khi học sinh vào trong.
import * as THREE from 'three';
import { makeFire, makeFountain, pavingMat } from './nature.js';
import { plantIsland2, chunked } from './scenery.js';
import { env2, addGround, GCOL, cutable } from './envkit.js';
import { placeProps } from './env2.js';
import { plainKey } from './perf.js';
import { bakeInto } from './map.js';
import { fbm } from './terrain.js';
import { arch2 } from './archkit.js';
import { pitchTex, hoopNet } from './ballgame.js';
import { put, ARCH, flushKit, grain, groundMat, roadAttr, tileRoof, solarRoof, kmat } from './isle.js';

export const ISLAND2 = { x: 140, z: -140, r: 72 };
export const BRIDGE = { a: [60, -60], b: [94, -94], w: 2.7, y: 0.3 };
export const PLAZA = { x: 104, z: -104 };
export const LAB = { x0: 80, x1: 106, z0: -166, z1: -142, door: [91, 95] };
export const HALL = { x0: 164, x1: 200, z0: -164, z1: -136, door: [180, 184] };
export const COURTS = [{ x: 124, z: -151, w: 7, d: 12 }, { x: 144, z: -151, w: 7, d: 12 }];
export const COURT = COURTS[1];
export const STADIUM = { x: 148, z: -114, w: 16, d: 10 };
export const SCHOOL = { x0: 108, x1: 168, z0: -198.5, zc: -187, z1: -183.5, h: 3.6, n: 4, tw: 6, rooms: 5, name: 'A' }; // phòng học rộng 9,6 × 11,5 m
// trường mở rộng: Dãy B, Dãy C nằm phía Nam (mặt sau nhìn ra biển), sân trong ở giữa
export const WINGS = [SCHOOL, { ...SCHOOL, x0: 84, x1: 144, z0: -246.5, zc: -235, z1: -231.5, name: 'B', sea: true }, { ...SCHOOL, x0: 148, x1: 208, z0: -246.5, zc: -235, z1: -231.5, name: 'C', sea: true }];
export const ISLAND2B = { x: 146, z: -226, r: 72 }; // phần đảo nới rộng cho Dãy B, C
export const YARD = { x0: 108, x1: 168, z0: -183.5, z1: -167 };
export const CAMP = { x: 122, z: -120 }; // lửa trại – chỉ đốt vào buổi tối

function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
// cờ Tổ quốc (sao vàng 5 cánh vẽ hình học) và cờ Đảng (búa liềm vàng) – vẽ bằng canvas, không cần ảnh
const FLAGS = {};
function flagTex(kind) {
  if (FLAGS[kind]) return FLAGS[kind];
  return (FLAGS[kind] = canvasTex(300, 200, (g, w, h) => {
    g.fillStyle = '#da251d'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffde00'; g.strokeStyle = '#ffde00';
    if (kind === 'vn') { const cx = w / 2, cy = h / 2, R = h * 0.3, r = R * 0.382; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill(); return; }
    // búa liềm ở góc trên cạnh cán cờ: lưỡi liềm trăng khuyết + cán, búa chéo đầu ở trên-trái
    g.save(); g.translate(w * 0.25, h * 0.36); g.scale(h / 200, h / 200);
    g.beginPath(); g.arc(0, 0, 50, -1.05, 3.45, false); g.arc(-9, -9, 41, 3.3, -1.0, true); g.closePath(); g.fill();
    g.save(); g.translate(-30, 40); g.rotate(Math.PI * 0.25); g.fillRect(-7, -4, 14, 30); g.restore();
    g.save(); g.rotate(-Math.PI / 4); g.fillRect(-6, -34, 12, 86); g.fillRect(-24, -52, 48, 20); g.restore();
    g.restore();
  }));
}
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
    if (kind === 'lock') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0d47a1'); gr.addColorStop(1, '#4a148c'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 20px system-ui'; g.textAlign = 'center'; g.fillText('IT Island OS', W / 2, 76); g.font = '13px system-ui'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('Ngồi vào ghế để đăng nhập', W / 2, 102); return; }
    if (kind === 'boot') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('🪟 IT Island OS', W / 2, 74); g.fillStyle = '#333'; g.fillRect(58, 100, 140, 8); g.fillStyle = '#1e88e5'; g.fillRect(58, 100, 90, 8); return; }
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1e88e5'); gr.addColorStop(1, '#7c4dff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const ic = ['🎮', '🛠️', '📚', '📊']; g.font = '26px system-ui'; ic.forEach((e, i) => g.fillText(e, 14, 34 + i * 32)); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H - 18, W, 18); g.fillStyle = '#fff'; g.font = 'bold 15px system-ui'; g.fillText('IT Island OS', 120, 84);
  });
}

// gộp các khối cùng vật liệu trong một nhóm (mỗi tầng một nhóm để ẩn / hiện theo tầng)
function mergeGroup(grp) {
  grp.updateMatrixWorld(true);
  const groups = new Map(), toRemove = [];
  grp.traverse((o) => { if (!o.isMesh || o.material.map || o.userData.keep) return; const pk = plainKey(o.material), key = (pk || o.material.uuid) + (o.castShadow ? 's' : 'n'); if (!groups.has(key)) groups.set(key, { m: o.material, pk, cast: o.castShadow, list: [] }); groups.get(key).list.push(o); toRemove.push(o); });
  for (const o of toRemove) o.parent.remove(o);
  for (const { m, pk, cast, list } of groups.values()) {
    if (pk) { bakeInto(grp, list, m, cast); continue; }
    let n = 0; const parts = list.map((o) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, off * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3); off += g.attributes.position.count; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.computeBoundingSphere();
    const mm = new THREE.Mesh(geo, m); mm.castShadow = cast; mm.receiveShadow = true; mm.matrixAutoUpdate = false; grp.add(mm);
  }
}

const LANES = [[94, -94, PLAZA.x, PLAZA.z, 6], [104, -167, 104, -228, 3.4], [172, -167, 172, -228, 3.4], [84, -228.5, 208, -228.5, 4], [PLAZA.x, PLAZA.z, 93, -142, 3.2], [PLAZA.x, PLAZA.z, 111, -128, 3.2], [111, -128, 111, -167, 3.2], [111, -132, 182, -133, 3.2], [PLAZA.x, PLAZA.z, 130, -111, 3.2]];
export function buildSchool(W, H) {
  const { scene, root, dyn, mesh, mat, col, wallCol, label, seat, tree, rnd } = H, A2 = arch2(), AR = ARCH.set, ghost = () => new THREE.Object3D(); // A2: kiến trúc mới lo phần nhìn, ở đây chỉ còn va chạm, chỗ ngồi, nhãn
  const I = ISLAND2, bg = new THREE.Group(); scene.add(bg);
  W.roofs = []; W.hoops = []; W.pcs = []; W.floors = []; W.ramps = []; W.classSeats = []; W.labSeats = []; W.standSeats = [];
  const colY = (x, z, r, y0, y1) => W.colliders.push({ x, z, r, y0, y1 });
  const wallY = (x0, z0, x1, z1, r, y0, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.4))); for (let i = 0; i <= n; i++) colY(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r, y0, y1); };
  const seatF = (x, z, y, face, kind, fy, extra) => { seat(x, z, y, face, kind, extra); W.triggers[W.triggers.length - 1].fy = fy; W.triggers[W.triggers.length - 1].r = 0.95; return W.seats.length - 1; };
  const lamp = (x, z) => { W.lamps.push({ x, z, y: 2.6 }); put('lamp', root, x, 0, z); col(x, z, 0.3); };

  // ---------- đảo ----------
  const CIRC = [I, ISLAND2B], inU = (x, z, m = 0) => CIRC.some((c) => Math.hypot(x - c.x, z - c.z) < c.r - m);
  for (const c of CIRC) mesh(new THREE.CylinderGeometry(c.r + 1.2, c.r - 1, 2.4, 72), mat('#b98a55'), c.x, -1.25, c.z, root);
  { // mặt đất liền một tấm cho cả đảo ghép: cỏ thảo nguyên ấm, lốm đốm cỏ khô
    const bx0 = Math.min(...CIRC.map((c) => c.x - c.r - 2)), bx1 = Math.max(...CIRC.map((c) => c.x + c.r + 2)), bz0 = Math.min(...CIRC.map((c) => c.z - c.r - 2)), bz1 = Math.max(...CIRC.map((c) => c.z + c.r + 2));
    const geo = new THREE.PlaneGeometry(bx1 - bx0, bz1 - bz0, Math.ceil(bx1 - bx0), Math.ceil(bz1 - bz0)).rotateX(-Math.PI / 2); geo.translate((bx0 + bx1) / 2, 0, (bz0 + bz1) / 2);
    const P = geo.attributes.position, C = new Float32Array(P.count * 3), g1 = new THREE.Color(env2() ? GCOL.G1 : '#86cf55'), g2 = new THREE.Color(env2() ? GCOL.G2 : '#a6e06a'), dry = new THREE.Color(env2() ? GCOL.DRY : '#c4e66c'), c = new THREE.Color();
    for (let k = 0; k < P.count; k++) { const x = P.getX(k), z = P.getZ(k); c.copy(g1).lerp(g2, Math.min(1, Math.max(0, (fbm(x * 0.05, z * 0.05) - 0.35) * 3))).lerp(dry, Math.max(0, fbm(x * 0.025 + 9, z * 0.025) - 0.55) * 2.2); C.set([c.r, c.g, c.b], k * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); const ix = geo.index.array, keep = [];
    for (let t = 0; t < ix.length; t += 3) if ([0, 1, 2].every((q) => inU(P.getX(ix[t + q]), P.getZ(ix[t + q]), -1.2))) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    geo.setIndex(keep); geo.computeVertexNormals(); roadAttr(geo, { paths: LANES, rects: [[YARD.x0, YARD.z0, YARD.x1, YARD.z1]], discs: [[PLAZA.x, PLAZA.z, 9]] }); const gm = new THREE.Mesh(geo, groundMat()); gm.receiveShadow = true; gm.position.y = -0.005; gm.userData.noMerge = true; scene.add(gm);
    if (env2()) addGround(W, gm, { x: (bx0 + bx1) / 2, z: (bz0 + bz1) / 2, s: Math.max(bx1 - bx0, bz1 - bz0) + 2 }, { hAt: () => 0, inside: (x, z) => inU(x, z, 1.6), bare: () => false, road: (x, z) => { let d = Math.min(Math.hypot(x - PLAZA.x, z - PLAZA.z) - 9, Math.max(YARD.x0 - x, x - YARD.x1, YARD.z0 - z, z - YARD.z1)); for (const [a, b, c, e, w] of LANES) { const dx = c - a, dz = e - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - a - dx * t, z - b - dz * t) - w / 2); } return d; } });
  }
  // ---------- cầu ----------
  {
    const [ax, az] = BRIDGE.a, [bx, bz] = BRIDGE.b, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const g = new THREE.Group(); g.position.set(mx, 0, mz); g.rotation.y = ang; root.add(g);
    { const n = Math.round(L / 4); for (let k = 0; k < n; k++) put('bridge', g, 0, 0, -L / 2 + (k + 0.5) * (L / n)).scale.z = L / n / 4; }
    for (const k of [-L / 2 + 8, 0, L / 2 - 8]) for (const s of [-1, 1]) { const lx = mx + Math.cos(ang) * s * 3.4 + Math.sin(ang) * k, lz = mz - Math.sin(ang) * s * 3.4 + Math.cos(ang) * k; W.lamps.push({ x: lx, z: lz, y: 2.6 }); put('lamp', root, lx, 0, lz); }
  }
  // ---------- cổng trường & quảng trường ----------
  {
    // cổng trường kiểu bảng tên mái cong: 2 trụ lớn màu kem, chân đá xám, bảng tên chữ vàng nổi, cờ trên đỉnh
    const mesh = A2 ? ghost : H.mesh, gx = 97.6, gz = -97.6, g = new THREE.Group(); g.position.set(gx, 0, gz); g.rotation.y = -Math.PI / 4; root.add(g);
    const cream = mat('#efe3c2', { flatShading: false }), cream2 = mat('#e2d3ad', { flatShading: false }), granite = mat('#3f4448'), gold = mat('#d4a62a', { metalness: 0.6, roughness: 0.35 });
    for (const s of [-1, 1]) { const px = s * 6.2;
      mesh(new THREE.BoxGeometry(2.6, 1.3, 2.6), granite, px, 0.65, 0, g); mesh(new THREE.BoxGeometry(2.2, 6.6, 2.2), cream, px, 4.6, 0, g);
      for (const y of [2.2, 4.6]) mesh(new THREE.BoxGeometry(2.35, 0.18, 2.35), cream2, px, y, 0, g);
      mesh(new THREE.BoxGeometry(1.3, 1.3, 0.12), mat('#8c7a52'), px, 6.6, 1.12, g); mesh(new THREE.BoxGeometry(1.0, 1.0, 0.14), cream2, px, 6.6, 1.13, g); // ô hoa văn
      mesh(new THREE.BoxGeometry(2.9, 0.4, 2.9), cream2, px, 8.1, 0, g); mesh(new THREE.BoxGeometry(2.2, 0.35, 2.2), cream, px, 8.45, 0, g);
      col(gx + s * 6.2 * Math.cos(Math.PI / 4), gz + s * 6.2 * Math.sin(Math.PI / 4), 1.7); }
    // bảng tên: khối mái cong (hai đầu vểnh lên như mái đình)
    const sh = new THREE.Shape(); sh.moveTo(-8.2, 0); sh.lineTo(8.2, 0); sh.quadraticCurveTo(8.9, 0.6, 9.3, 2.6); sh.quadraticCurveTo(8.4, 2.4, 7.6, 2.9); sh.lineTo(1.6, 3.3); sh.quadraticCurveTo(0, 3.9, -1.6, 3.3); sh.lineTo(-7.6, 2.9); sh.quadraticCurveTo(-8.4, 2.4, -9.3, 2.6); sh.quadraticCurveTo(-8.9, 0.6, -8.2, 0);
    const board = mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 10 }), cream, 0, 8.6, -0.55, g);
    mesh(new THREE.BoxGeometry(16, 0.35, 1.5), cream2, 0, 8.45, 0, g); for (let k = -3; k <= 3; k++) mesh(new THREE.BoxGeometry(0.4, 0.9, 1.0), cream2, k * 2.1, 7.95, 0.1, g); // dầm & con sơn
    const T = canvasTex(1536, 360, (q, Wd, Hd) => { q.fillStyle = A2 ? '#fff6e2' : '#efe3c2'; q.fillRect(0, 0, Wd, Hd); q.strokeStyle = A2 ? '#3f8ee6' : '#c9b78c'; q.lineWidth = 6; q.strokeRect(14, 14, Wd - 28, Hd - 28);
      const txt = (t, size, y, w = 0.9) => { q.font = `800 ${size}px Georgia, 'Times New Roman', serif`; let s = size; while (q.measureText(t).width > Wd * w && s > 20) { s -= 4; q.font = `800 ${s}px Georgia, 'Times New Roman', serif`; } q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = A2 ? '#ffd98a' : '#8a6418'; q.fillText(t, Wd / 2 + 3, y + 4); const gr = q.createLinearGradient(0, y - s / 2, 0, y + s / 2); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(0.5, '#d9a52a'); gr.addColorStop(1, '#a9781a'); q.fillStyle = A2 ? '#2f4a86' : gr; q.fillText(t, Wd / 2, y); };
      txt('PHÒNG GIÁO DỤC – ĐÀO TẠO IT ISLAND', 42, 62, 0.6); txt('TRƯỜNG TRUNG HỌC CƠ SỞ', 66, 132, 0.75); txt('IT ISLAND', 150, 255, 0.7); });
    const panel = H.mesh(new THREE.PlaneGeometry(14.2, 3.3), new THREE.MeshStandardMaterial({ map: T, roughness: 0.6 }), 0, 10.25, 0.64, g, false); if (A2) { AR.at('cong', gx, 0, gz, -Math.PI / 4); panel.scale.set(0.6, 0.52, 1); panel.position.set(0, 7.42, 0.27); }
    const back = panel.clone(); back.rotation.y = Math.PI; back.position.z = -panel.position.z; g.add(back);
    // cờ trên đỉnh bảng
    for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.4, 6), mat('#dfe3e6', { metalness: 0.6 }), s * 0.7, 13.7, 0, g); const f = H.mesh(new THREE.BoxGeometry(1.4, 0.93, 0.03), new THREE.MeshStandardMaterial({ map: flagTex(s < 0 ? 'vn' : 'dang'), roughness: 0.8, emissive: '#3a0000', emissiveIntensity: 0.15 }), A2 ? s * 6.2 + 0.72 : s * 0.7 + 0.72, A2 ? 10.9 : 14.9, 0, dyn); if (A2) H.mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 8), mat('#fff6e6'), s * 6.2, 9.9, 0, g); f.position.applyMatrix4(g.matrixWorld.compose(g.position, g.quaternion, g.scale)); f.rotation.y = -Math.PI / 4; W.updaters.push((t) => { f.rotation.y = -Math.PI / 4 + Math.sin(t * 2.6 + s) * 0.2; }); }
    // hai cánh cổng sắt mở vào trong
    for (const s of [-1, 1]) { const leaf = new THREE.Group(); leaf.position.set(s * 4.95, 0, 0); leaf.rotation.y = s * 1.25; g.add(leaf); mesh(new THREE.BoxGeometry(4.6, 0.12, 0.1), gold, -s * 2.3, 0.4, 0, leaf); mesh(new THREE.BoxGeometry(4.6, 0.12, 0.1), gold, -s * 2.3, 3.4, 0, leaf); for (let k = 0; k < 14; k++) mesh(new THREE.BoxGeometry(0.06, 3.3, 0.06), mat('#c9cdd1', { metalness: 0.7 }), -s * (0.2 + k * 0.32), 1.9, 0, leaf); }
  }
  mesh(new THREE.CylinderGeometry(9, 9, 0.12, 48), pavingMat(), PLAZA.x, 0.02, PLAZA.z, root, false);
  { // đài phun nước: cùng mẫu với quảng trường đảo chính (bồn đá 2 tầng, tia nước, gợn sóng)
    const { x, z } = PLAZA, F = makeFountain(); F.group.position.set(x, 0, z); dyn.add(F.group); if (A2) { AR.at('be_phun', x, 0, z); } let lt = 0;
    W.updaters.push((t) => { const dt = Math.min(0.05, t - lt || 0.016); lt = t; F.update(dt, t); }); col(x, z, 2.9);
  }
  // sân trường lát gạch trước toà nhà
  // cột cờ giữa sân trường
  { const mesh = A2 ? ghost : H.mesh, fx = 138, fz = -173; if (A2) { AR.at('cot_co', fx, 0, fz); AR.at('san', (YARD.x0 + YARD.x1) / 2, 0, (YARD.z0 + YARD.z1) / 2); } mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 14), mat('#cfc6b6'), fx, 0.25, fz, root); mesh(new THREE.CylinderGeometry(0.12, 0.14, 9, 8), mat('#eceff1', { metalness: 0.5 }), fx, 4.8, fz, root); const f = H.mesh(new THREE.BoxGeometry(2.4, 1.6, 0.05), new THREE.MeshStandardMaterial({ map: flagTex('vn'), roughness: 0.8, side: THREE.DoubleSide }), fx + 1.25, 8.4, fz, dyn); W.updaters.push((t) => { f.rotation.y = Math.sin(t * 2) * 0.2; }); col(fx, fz, 1.9); }
  // ghế đá & bồn cây quanh sân trường
  for (const x of [116, 126, 150, 160]) { put('bench', root, x, 0, -169.5); seatF(x - 0.5, -169.5, 0.6, 0, 'bench', 0); seatF(x + 0.5, -169.5, 0.6, 0, 'bench', 0); col(x, -169.5, 0.6); }
  for (const x of [121, 155]) { mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.6, 12), mat('#a1887f'), x, 0.3, -176, root); tree(x, -176, 'round', 1.0); col(x, -176, 1.6); }
  // ---------- sân sau dãy A / trước dãy B, C: vườn hoa thư giãn ----------
  // Lối lát đá ngang dọc, đèn lồng gỗ (giống đảo chính), dãy ghế đá quay vào bồn hoa, cây anh đào.
  // Hoa trong bồn nở – khép theo chu kỳ riêng từng bông; khi khép lại thì cánh hoa rơi lả tả theo gió.
  {
    const Z0 = -226, Z1 = -201, ZM = (Z0 + Z1) / 2;
    const paveT = canvasTex(64, 64, (g) => { g.fillStyle = '#d8ccb6'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#bfae92'; g.lineWidth = 2; for (const [x, y, w, h] of [[1, 1, 30, 30], [33, 1, 30, 14], [33, 17, 30, 14], [1, 33, 14, 30], [17, 33, 46, 30]]) g.strokeRect(x, y, w, h); }, [1, 1]);
    const pave = (x0, z0, x1, z1) => { const t = paveT.clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / 2.5, (z1 - z0) / 2.5); const f = mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), (x0 + x1) / 2, 0.045, (z0 + z1) / 2, root, false); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; };
    pave(88, ZM - 2, 204, ZM + 2); for (const x of [138]) pave(x - 2, Z0, x + 2, Z1);
    const lantern = (x, z) => { W.lamps.push({ x, z, y: 2.75 });
      mesh(new THREE.CylinderGeometry(0.11, 0.15, 3.3, 6), mat('#6b4a33'), x, 1.65, z, root); mesh(new THREE.BoxGeometry(0.34, 0.25, 0.34), mat('#8a8f94'), x, 0.12, z, root);
      mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 6), mat('#ffe9a8', { emissive: '#ffc35a', emissiveIntensity: 0.8 }), x, 3.5, z, root);
      mesh(new THREE.ConeGeometry(0.27, 0.22, 6), mat('#3d3027'), x, 3.8, z, root); col(x, z, 0.3); };
    for (let x = 92; x <= 200; x += 12) for (const dz of [-3, 3]) lantern(x + (dz > 0 ? 6 : 0), ZM + dz);
    for (const z of [Z0 + 3, Z1 - 3]) for (const dx of [-3, 3]) lantern(138 + dx, z);
    // bồn hoa xây gạch + hoa nở/rụng
    const BEDS = []; for (const bx of [96, 114, 162, 180, 196]) for (const bz of [ZM - 8, ZM + 8]) BEDS.push([bx, bz]);
    for (const bz of [ZM - 8, ZM + 8]) BEDS.push([128, bz], [148, bz]);
    const brick = mat('#b5654a'), soil = mat('#5b4030', { roughness: 1 });
    for (const [x, z] of BEDS) { mesh(new THREE.BoxGeometry(7, 0.55, 2.6), brick, x, 0.27, z, root); mesh(new THREE.BoxGeometry(6.6, 0.05, 2.2), soil, x, 0.56, z, root, false); wallCol(x - 3.3, z, x + 3.3, z, 1.2); }
    const PER = 26, N = BEDS.length * PER, petalG = new THREE.ConeGeometry(0.3, 0.2, 7, 1, true); petalG.rotateX(Math.PI); petalG.translate(0, 0.06, 0);
    const heads = new THREE.InstancedMesh(petalG, new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), N), cores = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), mat('#ffd54a', { emissive: '#7a5a00', emissiveIntensity: 0.3 }), N);
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.022, 1, 4), mat('#3f8a3a'), N);
    const FC = ['#ff5a7a', '#ff8fb1', '#ffd400', '#ffffff', '#b36bff', '#ff8a3d', '#e53935', '#f48fb1'], fl = [], o = new THREE.Object3D(), c3 = new THREE.Color();
    BEDS.forEach(([bx, bz], b) => { const pal = [FC[b % FC.length], FC[(b + 3) % FC.length]]; for (let i = 0; i < PER; i++) { const f = { x: bx + (rnd() - 0.5) * 6.2, z: bz + (rnd() - 0.5) * 1.9, h: 0.35 + rnd() * 0.3, ph: rnd() * 6.28, sp: 0.18 + rnd() * 0.12, col: pal[i % 2], open: 1 }; fl.push(f); const k = fl.length - 1;
      o.position.set(f.x, 0.58 + f.h / 2, f.z); o.scale.set(1, f.h, 1); o.rotation.set((rnd() - 0.5) * 0.2, 0, (rnd() - 0.5) * 0.2); o.updateMatrix(); stems.setMatrixAt(k, o.matrix); heads.setColorAt(k, c3.set(f.col)); } });
    for (const m of [heads, cores, stems]) { m.castShadow = true; m.frustumCulled = false; m.userData.noMerge = true; dyn.add(m); }
    // cánh hoa rơi
    const NP = 260, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), pst = Array.from({ length: NP }, () => ({ life: 0 }));
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
    const ptex = canvasTex(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 13, 7, 0.6, 0, 7); g.fill(); });
    const petals = new THREE.Points(pg, new THREE.PointsMaterial({ map: ptex, size: 0.22, vertexColors: true, transparent: true, alphaTest: 0.3 })); petals.frustumCulled = false; dyn.add(petals);
    let pi = 0, acc = 0, lt = 0;
    W.updaters.push((t) => { const dt = Math.min(0.05, t - lt || 0.016); lt = t; acc += dt;
      if (acc > 0.08) { acc = 0;
        fl.forEach((f, k) => { const s = Math.sin(t * f.sp + f.ph), open = THREE.MathUtils.smoothstep(s, -0.35, 0.45); // nụ → nở
          if (f.open > 0.7 && open < f.open && rnd() < 0.25) { const q = pst[pi], j = pi; pi = (pi + 1) % NP; q.life = 4 + rnd() * 3; q.x = f.x; q.y = 0.7 + f.h; q.z = f.z; q.vx = (rnd() - 0.3) * 0.5; q.vz = (rnd() - 0.5) * 0.4; q.ph = rnd() * 6; c3.set(f.col); pc[j * 3] = c3.r; pc[j * 3 + 1] = c3.g; pc[j * 3 + 2] = c3.b; }
          f.open = open; const sc = 0.3 + open * 0.9, y = 0.58 + f.h;
          o.rotation.set(0, f.ph, 0); o.position.set(f.x, y, f.z); o.scale.set(sc, 0.5 + open * 0.5, sc); o.updateMatrix(); heads.setMatrixAt(k, o.matrix);
          o.scale.setScalar(0.6 + open * 0.6); o.position.y = y + 0.06; o.updateMatrix(); cores.setMatrixAt(k, o.matrix); });
        heads.instanceMatrix.needsUpdate = cores.instanceMatrix.needsUpdate = true; }
      for (let j = 0; j < NP; j++) { const q = pst[j]; if (q.life <= 0) { pp[j * 3 + 1] = -50; continue; } q.life -= dt;
        if (q.y > 0.6) { q.y -= dt * 0.32; q.x += (q.vx + Math.sin(t * 2 + q.ph) * 0.35) * dt; q.z += (q.vz + Math.cos(t * 1.7 + q.ph) * 0.25) * dt; }
        pp[j * 3] = q.x; pp[j * 3 + 1] = q.y; pp[j * 3 + 2] = q.z; }
      pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true; });
    // ghế đá quay mặt vào bồn hoa, 2 bên lối giữa
    for (const [bx] of BEDS.filter((b, i) => i % 2 === 0)) for (const s of [-1, 1]) { const bz = ZM + s * 4.6, face = s > 0 ? 0 : Math.PI;
      mesh(new THREE.BoxGeometry(2.6, 0.18, 0.75), mat('#c9c2b6'), bx, 0.52, bz, root); for (const dx of [-0.95, 0.95]) mesh(new THREE.BoxGeometry(0.28, 0.45, 0.6), mat('#9e9a92'), bx + dx, 0.22, bz, root);
      mesh(new THREE.BoxGeometry(2.6, 0.5, 0.12), mat('#c9c2b6'), bx, 0.85, bz - s * 0.36, root); col(bx, bz, 0.7);
      for (const dx of [-0.6, 0.6]) seat(bx + dx, bz, 0.62, face, 'bench'); }
    // anh đào hai đầu lối giữa và giữa sân
    for (const [x, z] of [[138, ZM - 9], [138, ZM + 9], [86, ZM], [206, ZM], [122, ZM - 11], [154, ZM - 11], [122, ZM + 11], [154, ZM + 11]]) tree(x, z, 'cherry', 1.15);
    W.npcSpots2 = [[92, ZM], [110, ZM], [130, ZM], [146, ZM], [168, ZM], [188, ZM], [138, Z0 + 2], [138, Z1 - 1], [104, -215], [172, -215]];
  }

  // ---------- lửa trại buổi tối ----------
  {
    const { x: fx, z: fz } = CAMP;
    mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.08, 24), mat('#cdb48a', { roughness: 1 }), fx, 0.02, fz, root, false);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; mesh(new THREE.DodecahedronGeometry(0.3, 0), mat('#9e9e9e'), fx + Math.cos(a) * 1.0, 0.16, fz + Math.sin(a) * 1.0, root); }
    for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.6, 6), mat('#6d4c41'), fx, 0.3, fz, root); l.rotation.set(Math.PI / 2 - 0.55, (i * Math.PI) / 4, 0); }
    const FR = makeFire(1.25); FR.group.position.set(fx, 0.25, fz); dyn.add(FR.group); let lt = 0;
    const light = new THREE.PointLight('#ff9a3c', 0, 18, 1.5); light.position.set(fx, 1.6, fz); dyn.add(light);
    W.updaters.push((t) => {
      const dt = Math.min(0.05, t - lt || 0.016); lt = t; const on = (W.fireLight || 0) > 0.15; FR.update(dt, t, on); light.intensity = on ? (W.fireLight || 0) * (3 + Math.sin(t * 20) * 0.5) : 0;
    });
    col(fx, fz, 1.2);
    W.campSeats = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.2, lx = fx + Math.cos(a) * 3.1, lz = fz + Math.sin(a) * 3.1; const lg = mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.5, 8), mat('#8d6e63'), lx, 0.3, lz, root); lg.rotation.set(0, -a, Math.PI / 2); W.campSeats.push(seatF(lx, lz, 0.6, Math.atan2(fx - lx, fz - lz), 'log', 0)); col(lx, lz, 0.55); }
    W.fires = [W.fire, { x: fx, z: fz, night: true }].filter(Boolean);
    W.triggers.push({ id: 'camp', x: fx + 4.2, z: fz + 2, r: 1.6 });
    label('camp', 'Lửa trại', '🔥', fx, 4.5, fz);
  }

  // ---------- cây, đèn & hàng rào quanh đảo ----------
  const rects = [...WINGS.map((w) => [w.x0 - 4, w.z0 - 3, w.x1 + 4, w.z1 + 5]), [80, -232, 212, -183], [80, -300, 212, -246], [100, -232, 108, -165], [168, -232, 176, -165], [LAB.x0 - 3, LAB.z0 - 3, LAB.x1 + 3, LAB.z1 + 6], [HALL.x0 - 3, HALL.z0 - 3, HALL.x1 + 3, HALL.z1 + 6], [116, -166, 153, -136], [STADIUM.x - STADIUM.w - 5, STADIUM.z - STADIUM.d - 5, STADIUM.x + STADIUM.w + 5, STADIUM.z + STADIUM.d + 8], [SCHOOL.x0 - 3, SCHOOL.z0 - 3, SCHOOL.x1 + 3, YARD.z1 + 2], [107, -170, 186, -128], [CAMP.x - 6, CAMP.z - 6, CAMP.x + 6, CAMP.z + 6]];
  const freeSpot = (x, z) => rects.every(([a, b, c, d]) => x < a || x > c || z < b || z > d) && Math.hypot(x - PLAZA.x, z - PLAZA.z) > 12 && Math.hypot(x - 96, z + 96) > 9 && !(Math.abs(x - 98) < 4 && z < -104 && z > -142);
  // hàng rào theo viền ngoài đảo ghép (bỏ phần nằm bên trong đảo kia), chừa lối lên cầu
  for (const c of CIRC) { const N = Math.round(c.r * 1.55), gap = Math.atan2(BRIDGE.b[1] - c.z, BRIDGE.b[0] - c.x), rr = c.r - 1.2, len = (2 * Math.PI * rr) / N;
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, a2 = ((i + 0.5) / N) * Math.PI * 2; if (c === I && Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.06) continue;
      const x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr, mx = c.x + Math.cos(a2) * rr, mz = c.z + Math.sin(a2) * rr; if (CIRC.some((o) => o !== c && Math.hypot(mx - o.x, mz - o.z) < o.r - 0.5)) continue;
      mesh(new THREE.BoxGeometry(0.25, 1.2, 0.25), mat('#a8743f'), x, 0.6, z, root); for (const y of [0.45, 0.9]) { const r2 = mesh(new THREE.BoxGeometry(len, 0.12, 0.08), mat('#c79058'), mx, y, mz, root); r2.rotation.y = -a2 + Math.PI / 2; } } }
  W.plant2 = () => plantIsland2(W, { dyn, rnd, circles: CIRC, freeSpot, col }); // gọi sau khi dựng xong các dãy nhà
  for (const [x, z] of [[108, -114], [108, -126], [114, -140], [114, -160], [128, -130], [160, -130], [176, -130], [98, -136], [168, -100], [126, -98]]) lamp(x, z);

  // ---------- vỏ toà nhà 1 tầng: tường (có cửa), cửa sổ, mái – tách riêng để làm mờ ----------
  function shell(B, h, wallCol0, roofKind, roofCol, name, sign) {
    const g = new THREE.Group(); bg.add(g);
    const wallM = grain(new THREE.MeshStandardMaterial({ color: wallCol0, roughness: 0.85, transparent: true, opacity: 1 })), trimM = grain(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, transparent: true, opacity: 1 }));
    const glassM = new THREE.MeshStandardMaterial({ color: '#9fd6ff', roughness: 0.15, transparent: true, opacity: 0.55 });
    const w = B.x1 - B.x0, d = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, T = 0.4;
    const wall = (x, z, lw, ld, hh = h, y = hh / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(lw, hh, ld), wallM); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    wall(cx, B.z0, w, T); wall(B.x0, cz, T, d); wall(B.x1, cz, T, d);
    const [d0, d1] = B.door; wall((B.x0 + d0) / 2, B.z1, d0 - B.x0, T); wall((d1 + B.x1) / 2, B.z1, B.x1 - d1, T); wall((d0 + d1) / 2, B.z1, d1 - d0, T, h - 3, 3 + (h - 3) / 2);
    for (let x = B.x0 + 3; x < B.x1 - 2; x += 4) { if (x > d0 - 2 && x < d1 + 2) continue; for (const z of [B.z1 + 0.22, B.z0 - 0.22]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.05), glassM); gw.position.set(x, Math.min(h * 0.55, 2.4), z); g.add(gw); const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), trimM); fr.position.set(x, Math.min(h * 0.55, 2.4) - 0.75, z); g.add(fr); } }
    for (let z = B.z0 + 3; z < B.z1 - 2; z += 4) for (const x of [B.x0 - 0.22, B.x1 + 0.22]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 2.2), glassM); gw.position.set(x, Math.min(h * 0.55, 2.4), z); g.add(gw); }
    for (const [x, z] of [[B.x0, B.z0], [B.x1, B.z0], [B.x0, B.z1], [B.x1, B.z1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.7, h + 0.2, 0.7), trimM); c.position.set(x, h / 2, z); g.add(c); }
    const sg = new THREE.Mesh(new THREE.BoxGeometry(Math.min(12, w - 4), 1.3, 0.2), new THREE.MeshStandardMaterial({ map: signTex(sign, wallCol0 === '#ffffff' ? '#1565c0' : '#c62828', '#ffffff', 1024, 120, 80), roughness: 0.8 })); sg.position.set((d0 + d1) / 2, h + 0.2, B.z1 + 0.35); g.add(sg);
    const roof = new THREE.Group(); g.add(roof); const R = roofKind === 'gable' ? tileRoof(d + 2.4, w + 2.6, 4.2, roofCol, kmat('cream')) : solarRoof(w + 1.6, d + 1.8, 4.6); R.position.set(cx, h + 0.05, cz); if (roofKind === 'gable') R.rotation.y = Math.PI / 2; roof.add(R);
    for (const s2 of [-1, 1]) for (let k = -w / 2 + 2; k < w / 2; k += 4.2) if (s2 < 0 || Math.abs(cx + k - (d0 + d1) / 2) > 8) put('creeper', roof, cx + k, h + 0.1, cz + s2 * (d / 2 + 0.7), s2 > 0 ? 0 : Math.PI);
    if (A2) { while (g.children.length) g.remove(g.children[0]); g.add(roof); roof.clear(); const K = name === 'lab' ? 'tin' : 'thi'; for (const [p, q, i] of [['_tuong', ''], ['_sanh', ''], ['_mai', 'mai'], ['_noi', '', true]]) AR.at(K + p, cx, 0, cz, 0, { grp: name + q, int: !!i, tint: roofCol }); sg.position.y = name === 'lab' ? 3.86 : 4.3; sg.position.z = B.z1 + (name === 'lab' ? 2.82 : 3.62); cutable(sg.material); sg.scale.set(name === 'lab' ? 0.5 : 0.72, name === 'lab' ? 0.44 : 0.5, 1); g.add(sg); }
    wallCol(B.x0, B.z0, B.x1, B.z0, 0.4); wallCol(B.x0, B.z0, B.x0, B.z1, 0.4); wallCol(B.x1, B.z0, B.x1, B.z1, 0.4); wallCol(B.x0, B.z1, d0 - 0.2, B.z1, 0.4); wallCol(d1 + 0.2, B.z1, B.x1, B.z1, 0.4);
    W.roofs.push({ B, roof, wallM, trimM, glassM, name });
    return g;
  }

  // ======================= PHÒNG TIN HỌC (48 máy) =======================
  {
    const mesh = A2 ? ghost : H.mesh, B = LAB; shell(B, 4.4, '#ffffff', 'gable', '#1565c0', 'lab', '💻 PHÒNG TIN HỌC');
    const floorT = canvasTex(64, 64, (g) => { g.fillStyle = '#eceff1'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#cfd8dc'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64); g.fillStyle = '#e3e8ea'; g.fillRect(2, 2, 30, 30); g.fillRect(34, 34, 30, 30); }, [(B.x1 - B.x0) / 2, (B.z1 - B.z0) / 2]);
    const fl = mesh(new THREE.PlaneGeometry(B.x1 - B.x0, B.z1 - B.z0), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.6 }), (B.x0 + B.x1) / 2, 0.05, (B.z0 + B.z1) / 2, root, false); fl.rotation.x = -Math.PI / 2;
    // bảng, màn chiếu, máy chiếu, bàn giáo viên
    mesh(new THREE.BoxGeometry(6.5, 2.1, 0.1), new THREE.MeshStandardMaterial({ map: signTex('IC3 · TIN HỌC', '#ffffff', '#1565c0', 512, 168, 70), roughness: 0.5 }), 86.5, 2.2, B.z0 + 0.3, root);
    mesh(new THREE.BoxGeometry(5, 2.8, 0.06), new THREE.MeshBasicMaterial({ map: canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#0b1026'; g.fillRect(0, 0, w, h); g.fillStyle = '#69f0ae'; g.font = 'bold 18px monospace'; g.fillText('PHÒNG TIN HỌC', 50, 62); g.fillStyle = '#ffd54f'; g.font = '13px monospace'; g.fillText('Bài kiểm tra IC3 ≥ 850', 40, 98); g.fillText('→ mở khoá trò chơi pixel', 32, 120); }) }), 94.5, 2.4, B.z0 + 0.3, root);
    mesh(new THREE.BoxGeometry(0.6, 0.25, 0.5), mat('#eeeeee'), 94.5, 4.0, B.z0 + 5, root);
    mesh(new THREE.BoxGeometry(3, 0.8, 1.1), mat('#8d6e63'), 88, 0.4, B.z0 + 2.6, root); mesh(new THREE.BoxGeometry(0.8, 0.5, 0.05), mat('#212121'), 88, 1.05, B.z0 + 2.3, root); col(87.2, B.z0 + 2.6, 0.75); col(88.8, B.z0 + 2.6, 0.75);
    // 6 dãy × 8 máy (2 khối 4 máy, lối đi ở giữa)
    const scrM = new THREE.MeshBasicMaterial({ map: screenTex('lock') }); if (A2) labScreens(bg, W);
    const XS = [82.9, 84.5, 86.1, 87.7, 92.3, 93.9, 95.5, 97.1], ZS = [-160, -157.3, -154.6, -151.9, -149.2, -146.5];
    for (const z of ZS) {
      for (const [a, b] of [[82.1, 88.5], [91.5, 97.9]]) { if (A2) AR.at('tin_ban', (a + b) / 2, 0, z, 0, { grp: 'lab', int: true }); mesh(new THREE.BoxGeometry(b - a, 0.08, 0.9), mat('#f5f5f5'), (a + b) / 2, 0.76, z, root); for (const lx of [a + 0.06, (a + b) / 2, b - 0.06]) mesh(new THREE.BoxGeometry(0.06, 0.74, 0.84), mat('#9e9e9e'), lx, 0.37, z, root); mesh(new THREE.BoxGeometry(b - a, 0.5, 0.04), mat('#cfd8dc'), (a + b) / 2, 0.45, z - 0.4, root); { const n0 = W.colliders.length; wallCol(a + 0.35, z, b - 0.35, z, 0.42); for (let q = n0; q < W.colliders.length; q++) W.colliders[q].soft = true; } }
      for (const x of XS) {
        if (A2) AR.at('tin_may', x, 0, z, 0, { grp: 'lab', int: true });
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
    W.labSeats = W.pcs.map((p) => p.i); if (A2) W.labScreens();
  }

  // ======================= NHÀ THI ĐẤU ĐA NĂNG =======================
  {
    const mesh = A2 ? ghost : H.mesh, B = HALL; shell(B, 9, '#eceff1', 'arc', '#c62828', 'hall', '🏟️ NHÀ THI ĐẤU ĐA NĂNG');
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
    const fl = H.mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.35, metalness: 0.05 }), cx, 0.05, cz, root, false); fl.rotation.x = -Math.PI / 2;
    // khán đài phía bắc 4 bậc (ngồi được)
    for (let t = 0; t < 4; t++) { const z = B.z0 + 1.2 + (A2 ? 3 - t : t) * 1.1, y = 0.45 + t * 0.6; /* bản mới: hàng thấp nằm sát sân nên hàng nào cũng nhìn thấy sân */ mesh(new THREE.BoxGeometry(w - 6, 0.5 + t * 0.6, 1.1), mat('#90a4ae'), cx, (0.5 + t * 0.6) / 2, z, root); for (let x = cx - (w - 8) / 2; x <= cx + (w - 8) / 2; x += 2.0) { mesh(new THREE.BoxGeometry(0.9, 0.12, 0.6), mat(['#e53935', '#1e88e5', '#ffd400', '#43a047'][t]), x, y + 0.36, z, root); W.standSeats.push(seatF(x, z, y + 0.42, 0, 'stand', 0.5 + t * 0.6)); } W.floors.push({ x0: cx - (w - 6) / 2, x1: cx + (w - 6) / 2, z0: z - 0.55, z1: z + 0.55, y: 0.5 + t * 0.6 }); }
    wallCol(cx - (w - 6) / 2, B.z0 + 4.4, cx + (w - 6) / 2, B.z0 + 4.4, 0.2);
    H.mesh(new THREE.BoxGeometry(6, 2, 0.2), new THREE.MeshStandardMaterial({ map: signTex('NHÀ  0 : 0  KHÁCH', '#111111', '#ff5252', 768, 256, 110), roughness: 0.6 }), cx, 7, B.z0 + 0.4, root);
    for (const x of [B.x0 + 4, B.x1 - 4]) { mesh(new THREE.BoxGeometry(2.6, 0.08, 1.5), mat('#1565c0'), x, 0.76, B.z1 - 3, root); mesh(new THREE.BoxGeometry(0.03, 0.16, 1.5), mat('#ffffff'), x, 0.88, B.z1 - 3, root); for (const [lx, lz] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), mat('#424242'), x + lx, 0.37, B.z1 - 3 + lz, root); col(x - 0.7, B.z1 - 3, 0.8); col(x + 0.7, B.z1 - 3, 0.8); }
    for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(2.2, 0.15, 0.6), mat('#fffde7', { emissive: '#fff59d', emissiveIntensity: 0.5 }), B.x0 + 4 + k * 5.6, 8.4, cz, root, false);
    hoop(B.x0 + 1.4, cz + 1, Math.PI / 2, true); hoop(B.x1 - 1.4, cz + 1, -Math.PI / 2, true);
    W.triggers.push({ id: 'hall', x: 182, z: B.z1 + 2.4, r: 2.6 });
    label('hall', 'Nhà thi đấu đa năng', '🏟️', cx, 13, cz);
  }

  // ---------- cột rổ ----------
  function hoop(x, z, face) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; root.add(g);
    if (A2) W.arch.at('cot_ro', x, 0, z, face); else { mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.6, 8), mat('#455a64'), 0, 1.8, -0.9, g); mesh(new THREE.BoxGeometry(0.12, 0.12, 1.0), mat('#455a64'), 0, 3.5, -0.45, g);
    mesh(new THREE.BoxGeometry(1.8, 1.05, 0.06), mat('#ffffff'), 0, 3.5, 0, g); mesh(new THREE.BoxGeometry(0.6, 0.45, 0.07), mat('#e53935'), 0, 3.35, 0.005, g); mesh(new THREE.BoxGeometry(0.5, 0.35, 0.08), mat('#ffffff'), 0, 3.35, 0.01, g); }
    const rim = mesh(new THREE.TorusGeometry(0.23, 0.02, 6, 18), mat('#ff6d00'), 0, 3.05, 0.3, g); rim.rotation.x = Math.PI / 2;
    const net = new THREE.LineSegments(hoopNet(), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })); net.position.set(0, 2.83, 0.3);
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
    for (let k = 0; k < 3; k++) { const z = C.z - 6 + k * 6, bx = C.x + (ci === 0 ? -1 : 1) * (C.w + 2.6); put('bench', root, bx, 0, z, Math.PI / 2); for (const o of [-0.7, 0.7]) seatF(bx, z + o, 0.6, ci === 0 ? Math.PI / 2 : -Math.PI / 2, 'bench', 0); col(bx, z, 0.9); }
  });
  label('court', 'Sân bóng rổ', '🏀', 134, 6, -151);

  // ======================= SÂN BÓNG ĐÁ + ĐƯỜNG CHẠY =======================
  {
    const S = STADIUM, FW = S.w * 2, FD = S.d * 2;
    const tr = mesh(new THREE.PlaneGeometry(FW + 7, FD + 6), mat('#c0533a', { roughness: 1 }), S.x, 0.035, S.z - 0.5, root, false); tr.rotation.x = -Math.PI / 2;
    for (let k = 1; k < 4; k++) for (const s of [-1, 1]) { const l = mesh(new THREE.PlaneGeometry(FW + 7, 0.06), mat('#ffffff'), S.x, 0.04, S.z - 0.5 + s * (FD / 2 + k * 0.75), root, false); l.rotation.x = -Math.PI / 2; }
    const ft = pitchTex(FW, FD, 2.4);
    const f = mesh(new THREE.PlaneGeometry(FW, FD), new THREE.MeshStandardMaterial({ map: ft, roughness: 1 }), S.x, 0.05, S.z, root, false); f.rotation.x = -Math.PI / 2;
    W.goals = W.goals || [];
    for (const s of [-1, 1]) { const gx = S.x + s * (S.w + 0.2); put('goal', root, gx, 0, S.z, (-s * Math.PI) / 2, 1.36); W.goals.push({ x: gx, z: S.z, ry: (-s * Math.PI) / 2, s: 1.36 }); for (const gz of [-2.4, 2.4]) col(gx, S.z + gz, 0.2); wallCol(gx + s * 1.4, S.z - 2.4, gx + s * 1.4, S.z + 2.4, 0.2); }
    if (A2) W.arch.at('khan_dai_bong', S.x, 0, S.z + S.d + 3.4); const m1 = A2 ? ghost : mesh;
    for (let t = 0; t < 4; t++) { const z = S.z + S.d + 3.4 + t * 1.1, y = 0.4 + t * 0.55; m1(new THREE.BoxGeometry(FW - 2, 0.4 + t * 0.55, 1.1), mat('#b0bec5'), S.x, (0.4 + t * 0.55) / 2, z, root); for (let x = S.x - FW / 2 + 2.5; x <= S.x + FW / 2 - 2.5; x += 2.4) { m1(new THREE.BoxGeometry(0.9, 0.12, 0.6), mat(['#43a047', '#ffd400', '#1e88e5', '#e53935'][t]), x, y + 0.3, z, root); W.standSeats.push(seatF(x, z, y + 0.38, Math.PI, 'stand', 0.4 + t * 0.55)); } W.floors.push({ x0: S.x - FW / 2 + 1, x1: S.x + FW / 2 - 1, z0: z - 0.55, z1: z + 0.55, y: 0.4 + t * 0.55 }); }
    // khán đài là bậc thang: bước lên từng bậc và ngồi ở hàng nào cũng được (bỏ tường chắn phía trước)
    wallCol(S.x - FW / 2 + 1, S.z + S.d + 3.4 + 3 * 1.1 + 0.75, S.x + FW / 2 - 1, S.z + S.d + 3.4 + 3 * 1.1 + 0.75, 0.25);
    for (const [x, z] of [[S.x - S.w - 3, S.z - S.d - 3.5], [S.x + S.w + 3, S.z - S.d - 3.5]]) { if (A2) W.arch.at('den_san', x, 0, z); m1(new THREE.CylinderGeometry(0.2, 0.25, 9, 8), mat('#78909c'), x, 4.5, z, root); m1(new THREE.BoxGeometry(2.4, 1.4, 0.4), mat('#fff8e1', { emissive: '#fff59d', emissiveIntensity: 0.6 }), x, 9, z, root); col(x, z, 0.4); W.lamps.push({ x, z, y: 9 }); }
    W.fields = W.fields || []; W.fields.push({ x: S.x, z: S.z, w: S.w, d: S.d, goal: 2.4, board: [S.x, S.z - S.d - 4.6] }); if (A2) W.arch.at('bang_ti_so', S.x, 0, S.z - S.d - 4.6); for (const o of [-2.3, 2.3]) if (A2) col(S.x + o, S.z - S.d - 4.6, 0.3);
    label('stadium', 'Sân bóng đá', '⚽', S.x, 6, S.z - S.d - 1);
  }

  // ======================= TRƯỜNG THCS 4 TẦNG (trệt + 3 lầu) =======================
  W.wings = []; WINGS.forEach((w, wi) => buildSchoolHouse(w, wi)); W.storeys = W.wings[0];
  function buildSchoolHouse(S, wi) {
    const h = S.h, N = S.n, X0 = S.x0, X1 = S.x1, Z0 = S.z0, ZC = S.zc, Z1 = S.z1, CX0 = X0 + S.tw, CX1 = X1 - S.tw, NR = S.rooms, RW = (CX1 - CX0) / NR, ZN = Z0 + 2.5, zMid = (Z0 + ZC) / 2;
    const groups = [], wallMs = [], trimMs = [];
    const glassM = new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: S.sea ? 0.28 : 0.55, depthWrite: false });
    const GROUND = { A: ['🏢 Văn phòng', '📖 Thư viện', 'Lớp 6A', 'Lớp 6B', 'Lớp 6C'], B: ['🎵 Âm nhạc', '🎨 Mĩ thuật', 'Lớp 6D', 'Lớp 6E', 'Lớp 6G'], C: ['🔬 Thí nghiệm', '🏥 Y tế', 'Lớp 6H', 'Lớp 6K', 'Lớp 6L'] }, LET = { A: 'ABCDE', B: 'DEGHI', C: 'KLMNP' };
    const roomName = (k, r) => (k === 0 ? GROUND[S.name][r] : `Lớp ${6 + k}${LET[S.name][r]}`);
    W.storeyRooms = W.storeyRooms || [];
    for (let k = 0; k < N; k++) {
      const y = k * h, g = new THREE.Group(); bg.add(g); groups.push(g);
      const wallM = grain(new THREE.MeshStandardMaterial({ color: '#ffe08a', roughness: 0.85, transparent: true, opacity: 1 })), trimM = grain(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, transparent: true, opacity: 1 }));
      wallMs.push(wallM); trimMs.push(trimM);
      const box = (w, hh, d, m, x, yy, z, cast = true) => { if (A2 && !m.map) return null; const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, yy, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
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
      for (let r = 1; r < NR; r++) wallZ(Z0, ZC, CX0 + r * RW);
      for (let r = 0; r < NR; r++) {
        const x0 = CX0 + r * RW, d0 = x0 + RW - 2.7, d1 = x0 + RW - 0.3;
        wallX(x0, d0, ZC); wallX(d1, x0 + RW, ZC); wallX(d0, d1, ZC, h - 2.4, y + 2.4);
        box(2.4, 0.06, 0.06, trimM, (d0 + d1) / 2, y + 2.4, ZC + 0.16);
        box(1.2, 2.3, 0.06, mat('#8d6e63'), d0 - 0.6 + 0.05, y + 1.15, ZC + 0.1); // cánh cửa mở sát tường
        for (const gx of [x0 + 2.6]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.36), glassM); gw.position.set(gx, y + 1.7, ZC); A2 || g.add(gw); }
        if (S.sea) { for (const gx of [x0 + 2.5, x0 + 7.1]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 0.36), glassM); gw.position.set(gx, y + 1.75, Z0); A2 || g.add(gw); box(4.2, 0.12, 0.25, trimM, gx, y + 0.5, Z0 - 0.2); box(0.08, 2.4, 0.38, trimM, gx, y + 1.75, Z0); } } // cửa kính lớn nhìn ra biển
        else for (const gx of [x0 + 2.2, x0 + 5.0, x0 + 7.8]) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.36), glassM); gw.position.set(gx, y + 1.8, Z0); A2 || g.add(gw); box(2.4, 0.12, 0.2, trimM, gx, y + 1.05, Z0 - 0.2); }
        // biển tên phòng
        const sm = new THREE.MeshStandardMaterial({ map: signTex(roomName(k, r), '#1565c0', '#ffffff', 512, 128, 70), roughness: 0.7 });
        box(1.7, 0.42, 0.06, sm, (d0 + d1) / 2, y + 2.78, ZC + 0.2, false);
        W.storeyRooms.push({ w: wi, k, r, name: roomName(k, r), x0, x1: x0 + RW, z0: Z0, z1: Z1 });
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
        for (let r = 1; r < NR; r++) wallCol(CX0 + r * RW, Z0, CX0 + r * RW, ZC, 0.3);
        for (let r = 0; r < NR; r++) { const x0 = CX0 + r * RW; wallCol(x0, ZC, x0 + RW - 2.9, ZC, 0.2); }
      }
      // ---- nội thất từng phòng ----
      for (let r = 0; r < NR; r++) {
        const nm = roomName(k, r), x0 = CX0 + r * RW, kind = /Văn phòng|Y tế/.test(nm) ? 'office' : /Thư viện/.test(nm) ? 'library' : 'class';
        const cY = (x, z, rr) => { colY(x, z, rr, y - 0.3, y + 2.5); W.colliders[W.colliders.length - 1].soft = true; };
        for (const lx of [x0 + 2.4, x0 + 4.8, x0 + 7.2]) box(1.6, 0.08, 0.4, mat('#fffde7', { emissive: '#fff59d', emissiveIntensity: 0.5 }), lx, y + h - 0.08, zMid, false);
        if (kind === 'class') {
          box(0.1, 1.3, 3.6, mat('#2e5d3a'), x0 + 0.2, y + 1.6, zMid); box(0.14, 1.45, 3.8, mat('#8d6e63'), x0 + 0.17, y + 1.6, zMid); box(0.3, 0.06, 3.6, mat('#bcaaa4'), x0 + 0.3, y + 0.9, zMid, false);
          box(0.7, 0.8, 1.4, mat('#8d6e63'), x0 + 1.5, y + 0.4, zMid + 2.2); cY(x0 + 1.5, zMid + 1.9, 0.5); cY(x0 + 1.5, zMid + 2.5, 0.5);
          box(0.1, 1.0, 2.4, mat(['#ffcc80', '#a5d6a7', '#90caf9', '#f48fb1'][(k + r) % 4]), x0 + RW - 0.2, y + 1.7, zMid);
          for (const rx of [x0 + 2.9, x0 + 4.7, x0 + 6.5]) for (const cz of [zMid - 3.2, zMid, zMid + 3.2]) {
            box(0.55, 0.06, 1.25, mat('#c8a27a'), rx, y + 0.74, cz); box(0.5, 0.7, 0.05, mat('#a1887f'), rx, y + 0.37, cz - 0.58); box(0.5, 0.7, 0.05, mat('#a1887f'), rx, y + 0.37, cz + 0.58);
            for (const o of [-0.3, 0.3]) { const sx = rx + 0.6, sz = cz + o; box(0.36, 0.05, 0.36, mat('#5d8aa8'), sx, y + 0.46, sz); box(0.05, 0.4, 0.36, mat('#5d8aa8'), sx + 0.18, y + 0.68, sz); const si = seatF(sx, sz, y + 0.52, -Math.PI / 2, 'chair', y); W.classSeats.push({ si, k, w: wi }); }
            cY(rx, cz - 0.3, 0.36); cY(rx, cz + 0.3, 0.36);
          }
        } else if (kind === 'library') {
          for (let s = 0; s < 3; s++) { const sx = x0 + 1.4 + s * 2.9; box(2.2, 2.2, 0.45, mat('#8d6e63'), sx, y + 1.1, Z0 + 0.45); for (let j = 0; j < 4; j++) for (let b = 0; b < 6; b++) box(0.25, 0.38, 0.3, mat(['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc'][(b + j + s) % 5]), sx - 0.85 + b * 0.34, y + 0.35 + j * 0.52, Z0 + 0.5, false); wallY(sx - 1.1, Z0 + 0.5, sx + 1.1, Z0 + 0.5, 0.3, y - 0.3, y + 2.5); }
          for (const [tx, tz] of [[x0 + 3.2, zMid + 1.2], [x0 + 6.6, zMid + 1.2], [x0 + 4.9, zMid - 2.6]]) { box(1.4, 0.06, 1.4, mat('#c8a27a'), tx, y + 0.74, tz); box(0.12, 0.72, 0.12, mat('#6d4c41'), tx, y + 0.37, tz); cY(tx, tz, 0.75); for (const [ox, oz, f] of [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, -1, 0], [0, 1, Math.PI]]) { box(0.4, 0.05, 0.4, mat('#ef6c00'), tx + ox, y + 0.46, tz + oz); W.classSeats.push({ si: seatF(tx + ox, tz + oz, y + 0.52, f, 'chair', y), k }); } }
        } else {
          for (const [dx, dz] of [[x0 + 2, Z0 + 1.6], [x0 + 5, Z0 + 1.6], [x0 + 2, zMid + 1.2]]) { box(1.6, 0.06, 0.8, mat('#795548'), dx, y + 0.76, dz); box(1.5, 0.72, 0.06, mat('#6d4c41'), dx, y + 0.38, dz - 0.36); box(0.6, 0.4, 0.05, mat('#212121'), dx, y + 1.0, dz - 0.15); cY(dx - 0.4, dz, 0.45); cY(dx + 0.4, dz, 0.45); box(0.4, 0.05, 0.4, mat('#37474f'), dx, y + 0.46, dz + 0.75); W.classSeats.push({ si: seatF(dx, dz + 0.75, y + 0.52, Math.PI, 'chair', y), k }); }
          box(0.5, 1.8, 1.6, mat('#90a4ae'), x0 + RW - 0.5, y + 0.9, Z0 + 1.2); cY(x0 + RW - 0.5, Z0 + 1.2, 0.8);
        }
      }
      // chậu cây hành lang
      for (let x = X0 + 4; x < X1 - 2; x += 8) { box(0.6, 0.5, 0.6, mat('#a1887f'), x, y + 0.25, Z1 - 0.6); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), mat('#4caf50')); lf.position.set(x, y + 0.9, Z1 - 0.6); A2 || g.add(lf); colY(x, Z1 - 0.6, 0.4, y - 0.3, y + 2.5); W.colliders[W.colliders.length - 1].soft = true; }
      if (k === 0) { // ghế chờ ở hành lang tầng trệt
        for (const x of [CX0 + 12, CX0 + 36]) { box(2, 0.42, 0.5, mat('#90a4ae'), x, 0.3, ZC + 0.6); seatF(x - 0.5, ZC + 0.6, 0.56, Math.PI, 'bench', 0); seatF(x + 0.5, ZC + 0.6, 0.56, Math.PI, 'bench', 0); colY(x - 0.5, ZC + 0.6, 0.4, -0.3, 2.5); colY(x + 0.5, ZC + 0.6, 0.4, -0.3, 2.5); }
      }
      if (A2) { storeyV2(AR, S, k, (r) => roomName(k, r)); if (!k) AR.rect({ x0: X0 - 0.4, x1: X1 + 0.4, z0: Z0 - 0.4, z1: Z1 + 0.3 }); }
      mergeGroup(g);
    }
    // mái + biển trường
    const roofG = new THREE.Group(); bg.add(roofG); const top = N * h, rd = Z1 - Z0 + 1.6;
    { const o = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0 + 0.8, 0.4, Z1 - Z0 + 0.8), new THREE.MeshStandardMaterial({ color: '#eeeeee', roughness: 0.8 })); o.position.set((X0 + X1) / 2, top + 0.2, (Z0 + Z1) / 2); o.castShadow = true; A2 || roofG.add(o); }
    if (A2) AR.at(S.name === 'A' ? 'tr_maiA' : 'tr_mai', X0, top, Z0, 0, { grp: S.name + 'mai', tint: WCOL[S.name][1] });
    else { const R = tileRoof(X1 - X0 + 2.6, rd + 1.6, 4.4, '#c4452f', kmat('cream'), 0.42); R.position.set((X0 + X1) / 2, top + 0.4, (Z0 + Z1) / 2); roofG.add(R);
      for (let x = X0 + 2; x < X1; x += 4.1) if (Math.abs(x - (X0 + X1) / 2) > 12) put('creeper', roofG, x, top + 0.45, Z1 + 0.5); }
    { const m = new THREE.Mesh(new THREE.BoxGeometry(22, 2.0, 0.3), new THREE.MeshStandardMaterial({ map: signTex(S.name === 'A' ? 'DÃY A · TRƯỜNG THCS IT ISLAND' : 'DÃY ' + S.name, '#1565c0', '#ffffff', 1024, 96, 72), roughness: 0.7 })); m.position.set((X0 + X1) / 2, top + 1.4, Z1 + 0.6); roofG.add(m); if (A2) { m.position.set((X0 + X1) / 2, top + (S.name === 'A' ? 1.75 : 1.05), Z1 + (S.name === 'A' ? 0.62 : 0.5)); m.scale.set(S.name === 'A' ? 0.92 : 0.45, S.name === 'A' ? 0.95 : 0.55, 1); }
      else put('crest', roofG, (X0 + X1) / 2, top + 4.1, Z1 + 0.55); }
    W.wings.push({ name: S.name, zc: S.zc, B: { x0: X0, x1: X1, z0: Z0, z1: Z1 + 0.3 }, nav: { x0: X0 + 0.3, x1: X1 - 0.3, z0: Z0 + 0.3, z1: Z1 - 0.3 }, groups, roof: roofG, wallMs, trimMs, h, n: N });
    if (S.name === 'A') W.triggers.push({ id: 'school', x: (X0 + X1) / 2, z: Z1 + 2.2, r: 2.4, fy: 0 });
    label(S.name === 'A' ? 'school' : 'school' + S.name, S.name === 'A' ? 'Dãy A' : 'Dãy ' + S.name, '🏫', (X0 + X1) / 2, N * h + 5.5, (Z0 + Z1) / 2);
  }

  // điểm dạo chơi cho học sinh NPC (mặt đất)
  W.npcSpots = [[PLAZA.x + 6, PLAZA.z - 4], [112, -120], [126, -172], [150, -171], [138, -179], [118, -185], [156, -185], [130, -185.5], [111, -150], [134, -138], [156, -134], [90, -144], [90, -153], [172, -140], [190, -142], [128, -108], [170, -112], [148, -129], [100, -112], [160, -176]];
  W.npcSpots.push(...(W.npcSpots2 || []));
  W.plant2(); if (env2()) placeProps(W, { lanes: LANES, seat, area: 'school', discs: [[PLAZA.x, PLAZA.z, 9]], rects: [[YARD.x0, YARD.z0, YARD.x1, YARD.z1]] });
  for (const g of bg.children) if (g.isGroup) flushKit(g, chunked); // giàn hoa, đèn, tượng trên mái: mỗi loại một lượt vẽ
  W.school = { roofs: W.roofs };
  return bg;
}

// ---------- kiến trúc mới ----------
const WCOL = { A: ['#ffe3a3', '#d9603f'], B: ['#ffd0b8', '#2f9f95'], C: ['#cfe6fb', '#e58a2e'] }; // màu tường, màu ngói riêng từng dãy
// một tầng: mỗi phòng gồm mặt sau, tường hành lang, sàn, nội thất; hai buồng thang; mặt trước là nhịp cột 8 m
function storeyV2(AR, S, k, nameOf) {
  const y = k * S.h, grp = S.name + k, CX0 = S.x0 + S.tw, CX1 = S.x1 - S.tw, RW = (CX1 - CX0) / S.rooms, tint = WCOL[S.name][0], o = { grp, tint }, g0 = k ? '' : '0';
  for (let r = 0; r < S.rooms; r++) { const x = CX0 + r * RW, n = nameOf(r);
    AR.at(S.sea ? 'tr_bien' : 'tr_sau', x + RW, y, S.z0, Math.PI, o); AR.at('tr_hl', x, y, S.zc, 0, o); AR.at('tr_san' + g0, x, y, S.z0, 0, o); if (r) AR.at('tr_vach', x, y, S.z0, 0, { ...o, int: true });
    AR.at(/Văn phòng/.test(n) ? 'p_vp' : /Y tế/.test(n) ? 'p_yte' : /Thư viện/.test(n) ? 'p_tv' : /Âm nhạc/.test(n) ? 'p_nhac' : /Mĩ thuật/.test(n) ? 'p_ve' : /Thí nghiệm/.test(n) ? 'p_tn' : 'p_lop', x, y, S.z0, 0, { grp, int: true }); }
  for (const x of [S.x0, CX1]) { if (!k) AR.at('tr_san0', x, y, S.z0, 0, { ...o, s: [6 / 9.6, 1, 1] }); AR.at(k < S.n - 1 ? 'tr_thang' : 'tr_thangt', x, y, S.z0, 0, { grp }); AR.at('tr_sau', x + 6, y, S.z0, Math.PI, { ...o, s: [6 / 9.6, 1, 1] }); }
  for (const x of [CX0, CX1]) AR.at('tr_vach', x, y, S.z0, 0, o);
  AR.at('tr_hoi', S.x1, y, S.z0, 0, o); AR.at('tr_hoi', S.x0, y, S.z1, Math.PI, o);
  AR.at('tr_hls' + g0, S.x0, y, S.zc, 0, { ...o, s: [(S.x1 - S.x0) / 60, 1, 1] }); for (let x = S.x0; x < S.x1 - 4; x += 8) AR.at('tr_cot' + g0, x, y, S.z1, 0, x + 8 > S.x1 ? { ...o, s: [(S.x1 - x) / 8, 1, 1] } : o);
  if (!k && S.name === 'A') AR.at('tr_sanh', (S.x0 + S.x1) / 2, 0, S.z1, 0, o);
}
// 48 màn hình chung một ảnh: biểu trưng, bài học, soạn thảo, màn hình nghỉ; mỗi máy lấy một ô
function labScreens(parent, W) {
  const t = canvasTex(1024, 640, (g) => {
    const F = (s) => `800 ${s}px system-ui, sans-serif`, cell = (i, f) => { g.save(); g.translate((i % 2) * 512, (i >> 1) * 320); g.beginPath(); g.rect(0, 0, 512, 320); g.clip(); f(); g.restore(); }, bg = (a, b) => { const q = g.createLinearGradient(0, 0, 512, 320); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 512, 320); };
    cell(0, () => { bg('#2f7de0', '#5b4bd6'); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.beginPath(); g.roundRect(206, 60, 100, 100, 22); g.fill(); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(256, 128, 32, Math.PI, 0); g.fill(); g.fillStyle = '#4fae57'; g.beginPath(); g.arc(256, 100, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = F(46); g.fillText('IT-Lab', 256, 220); g.font = '24px system-ui, sans-serif'; g.fillText('Ngồi vào ghế để đăng nhập', 256, 262); });
    cell(1, () => { bg('#eaf4ff', '#d7e9ff'); g.fillStyle = '#2f4a86'; g.fillRect(0, 0, 512, 44); g.fillStyle = '#fff'; g.font = F(24); g.fillText('Bài học hôm nay', 18, 31); ['#ff7a62', '#ffc93c', '#58b368', '#3f8ee6', '#8b6cf0', '#2fb5a5'].forEach((c, i) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(22 + (i % 3) * 160, 62 + (i >> 0 > 2 ? 124 : 0), 146, 110, 12); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(34 + (i % 3) * 160, 74 + (i > 2 ? 124 : 0), 122, 58, 8); g.fill(); g.fillStyle = '#9fb4d0'; g.fillRect(34 + (i % 3) * 160, 144 + (i > 2 ? 124 : 0), 90, 10); }); });
    cell(2, () => { bg('#ffffff', '#f3f6fb'); g.fillStyle = '#3f8ee6'; g.fillRect(0, 0, 512, 56); g.fillStyle = '#e4ebf5'; g.fillRect(0, 56, 512, 36); g.fillStyle = '#fff'; g.fillRect(90, 108, 332, 212); g.strokeStyle = '#cfd9e8'; g.strokeRect(90, 108, 332, 212); g.fillStyle = '#2f4a86'; g.fillRect(150, 128, 212, 18); g.fillStyle = '#9aa9c2'; for (let i = 0; i < 6; i++) g.fillRect(116, 164 + i * 22, i % 3 === 2 ? 170 : 280, 8); });
    cell(3, () => { bg('#141b3c', '#2c2362'); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + (i % 5) * 0.13})`; g.fillRect((i * 97) % 512, (i * 61) % 320, 3, 3); } ['#ff7a62', '#ffc93c', '#6fd0ff'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(256, 160, 40 + i * 28, i, i + 4.2); g.stroke(); }); });
  });
  const m = new THREE.MeshBasicMaterial({ map: t }); let mesh = null; m.name = 'màn hình';
  W.labScreens = () => { const P = [], V = [], I = [], w = 0.45, h = 0.27; W.pcs.forEach((p, i) => { const c = [0, 1, 0, 2, 0, 3, 1][(i * 5) % 7], u = (c % 2) / 2, v = c < 2 ? 0.5 : 0, n = P.length / 3, z = p.mz - 0.006; P.push(p.x - w, p.my - h, z, p.x + w, p.my - h, z, p.x + w, p.my + h, z, p.x - w, p.my + h, z); V.push(u, v, u + 0.5, v, u + 0.5, v + 0.5, u, v + 0.5); I.push(n, n + 1, n + 2, n, n + 2, n + 3); });
    for (const [x, y, z, a, b, c] of [[86.5, 2.2, LAB.z0 + 0.37, 3.2, 1.04, 1], [94.5, 2.4, LAB.z0 + 0.37, 2.5, 1.36, 0]]) { const n = P.length / 3, u = (c % 2) / 2; P.push(x - a, y - b, z, x + a, y - b, z, x + a, y + b, z, x - a, y + b, z); V.push(u, 0.5, u + 0.5, 0.5, u + 0.5, 1, u, 1); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I); mesh = new THREE.Mesh(g, m); mesh.name = 'màn hình'; parent.add(mesh); };
}
