// Cảnh vật đảo chính kiểu fantasy MMORPG: bộ tài sản dùng lại (cây tán lá rủ, cây lá kim, đá, cỏ, hoa),
// vẽ bằng InstancedMesh (mỗi loại 1–2 lượt vẽ cho hàng trăm bản sao) và đặt theo bố cục có chủ đích:
// rừng phủ đồi, hàng cây dọc đường, cụm cây đóng khung từng khu, đá quanh vách/bờ suối, cỏ hoa trên đồng.
// Kèm các điểm nhấn: đền cổ, thác nước, cầu đá, cối xay gió, trại bỏ hoang, vòng đá cổ.
import * as THREE from 'three';
import { makeTree, makeBush } from './nature.js';
import { PLATEAUS, TRAILS, BRIDGES, POND, fbm } from './terrain.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const MX = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(s, s, s));
// gộp các mảnh (đã đặt vị trí) thành 1 geometry có màu đỉnh
function merge(list) {
  const parts = list.map(([g0, m, c]) => { const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(m); g.computeVertexNormals(); return [g, c]; });
  const n = parts.reduce((s, [g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of parts) { const cnt = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); const ca = g.attributes.color; for (let i = 0; i < cnt; i++) { const k = (o + i) * 3; if (ca) { C[k] = ca.getX(i); C[k + 1] = ca.getY(i); C[k + 2] = ca.getZ(i); } else { C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; } } o += cnt; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); out.computeBoundingSphere(); return out;
}
// lá rủ: dải cong từ gốc vươn lên rồi rủ xuống, có gân giữa nổi (3 đỉnh/hàng), màu đậm ở gốc → sáng ở ngọn
function petal(len, wid, droop, c0, c1, segs = 4) {
  const pos = [], col = [], idx = [], a = new THREE.Color(c0), b = new THREE.Color(c1), t0 = new THREE.Color();
  let y = 0, z = 0;
  for (let s = 0; s <= segs; s++) {
    const t = s / segs, pitch = -0.55 + (droop + 0.55) * Math.pow(t, 1.25), w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)), 0.75) * (1 - t * 0.35);
    if (s) { y -= Math.sin(pitch) * (len / segs); z += Math.cos(pitch) * (len / segs); }
    pos.push(-w / 2, y - w * 0.12, z, 0, y + w * 0.08, z, w / 2, y - w * 0.12, z);
    t0.copy(a).lerp(b, Math.pow(t, 0.8)); for (let k = 0; k < 3; k++) { const f = k === 1 ? 1.08 : 0.94; col.push(t0.r * f, t0.g * f, t0.b * f); }
    if (s) { const p = (s - 1) * 3, q = s * 3; idx.push(p, q, p + 1, p + 1, q, q + 1, p + 1, q + 1, p + 2, p + 2, q + 1, q + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function cluster(list, cx, cy, cz, n, len, wid, droop, c0, c1, rnd, tilt = 0) {
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd() * 0.4, l = len * (0.85 + rnd() * 0.3); list.push([petal(l, wid, droop + (rnd() - 0.5) * 0.3, c0, c1), MX(cx, cy + (rnd() - 0.5) * 0.15, cz, a, 1, tilt), null]); }
  list.push([new THREE.IcosahedronGeometry(len * 0.42, 0).scale(1, 0.6, 1), MX(cx, cy + 0.05, cz), new THREE.Color(c0).lerp(new THREE.Color(c1), 0.35)]);
}
function trunk(list, h, r0, r1, bend, col) {
  const segs = 4, c = new THREE.Color(col); let x = 0, y = 0;
  for (let i = 0; i < segs; i++) { const t0 = i / segs, t1 = (i + 1) / segs, L = h / segs, nx = bend * t1 * t1, ra = r0 + (r1 - r0) * t0, rb = r0 + (r1 - r0) * t1; list.push([new THREE.CylinderGeometry(rb, ra, L * 1.05, 6), MX((x + nx) / 2, y + L / 2, 0, 0, 1, 0, -Math.atan2(nx - x, L)), c.clone().multiplyScalar(0.9 + i * 0.05)]); x = nx; y += L; }
  return [x, y];
}
// ---------- bộ cây ----------
const PAL = { teal: ['#1f5f55', '#4fae8e'], olive: ['#5f6a2a', '#b3ad55'], green: ['#2f6b3a', '#7cc067'], deep: ['#1e4a3c', '#3f8a6c'], autumn: ['#8a4a22', '#e8a24a'] };
function emberTree(pal, rnd) { // cây tán lá rủ nhiều tầng
  const bark = [], leaf = [], [c0, c1] = PAL[pal];
  const [tx, ty] = trunk(bark, 3.2, 0.32, 0.16, (rnd() - 0.5) * 1.4, '#6b4a3a');
  bark.push([new THREE.CylinderGeometry(0.05, 0.1, 1.3, 5), MX(tx * 0.6 + 0.4, ty * 0.75, 0.2, 0.5, 1, 0.3, -0.9), new THREE.Color('#5e4033')]);
  cluster(leaf, tx, ty + 0.35, 0, 10, 1.9, 0.75, 1.25, c0, c1, rnd);
  cluster(leaf, tx * 0.6 + 0.9, ty * 0.72, 0.4, 7, 1.2, 0.55, 1.15, c0, c1, rnd, 0.15);
  if (rnd() < 0.6) cluster(leaf, tx * 0.6 - 0.8, ty * 0.82, -0.5, 7, 1.15, 0.5, 1.15, c0, c1, rnd, -0.15);
  return [merge(bark), merge(leaf)];
}
function conifer(pal, rnd) { // cây lá kim nhiều tầng lá rủ
  const bark = [], leaf = [], [c0, c1] = PAL[pal];
  trunk(bark, 1.6, 0.26, 0.2, 0, '#5a3d2f');
  for (let k = 0; k < 4; k++) { const t = k / 3; cluster(leaf, 0, 1.3 + k * 1.05, 0, 9 - k, 1.9 - t * 1.2, 0.7 - t * 0.3, 1.35, c0, c1, rnd); }
  leaf.push([new THREE.ConeGeometry(0.35, 0.9, 6), MX(0, 5.0, 0), new THREE.Color(c1)]);
  return [merge(bark), merge(leaf)];
}
function fromNature(kind, rnd) { // dùng lại cây có sẵn trong nature.js
  const g = makeTree(kind, 1, rnd); g.updateMatrixWorld(true); const out = [];
  g.traverse((o) => { if (o.isMesh) { const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); out.push(geo); } });
  return out;
}
function rockGeo(rnd, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, cols = [], top = new THREE.Color('#c3bccd'), bot = new THREE.Color('#7f7a8c'), mid = new THREE.Color('#a39db0'), c = new THREE.Color(), seen = new Map();
  for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); let k = seen.get(key); if (!k) { k = 0.78 + rnd() * 0.4; seen.set(key, k); } p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.72, p.getZ(i) * k); }
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); c.copy(bot).lerp(mid, ss(-0.6, 0.1, y)).lerp(top, ss(0.2, 0.7, y)); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); return g.toNonIndexed();
}
function flowerGeo() { const list = [[new THREE.CylinderGeometry(0.015, 0.015, 0.3, 3).translate(0, 0.15, 0), new THREE.Matrix4(), new THREE.Color('#3d7a36')]]; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; list.push([new THREE.CircleGeometry(0.05, 4).rotateX(-Math.PI / 2), MX(Math.cos(a) * 0.05, 0.31, Math.sin(a) * 0.05), new THREE.Color('#ffffff')]); } list.push([new THREE.CircleGeometry(0.03, 4).rotateX(-Math.PI / 2), MX(0, 0.325, 0), new THREE.Color('#ffd23a')]); return merge(list); }

// bộ cỏ dại thảo nguyên dùng chung cho cả hai đảo (tạo một lần)
let GK = null;
const GN = () => (globalThis.THL_LOW ? 0.45 : 1); // máy yếu: cỏ thưa hơn một nửa (đọc lúc dựng cảnh, sau khi world.js đặt cờ)
function grassKit(W) {
  if (GK) return GK;
  const grassTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 46; i++) { const x = 6 + Math.random() * 116, hgt = 50 + Math.random() * 74, lean = (Math.random() - 0.5) * 26, w = 2 + Math.random() * 2.5, gold = Math.random();
    const gr = g.createLinearGradient(0, 128, 0, 128 - hgt); gr.addColorStop(0, '#3f6b2c'); gr.addColorStop(0.55, gold > 0.5 ? '#8fb24a' : '#6f9e3c'); gr.addColorStop(1, gold > 0.45 ? '#e3cf7a' : '#a9c95e');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 128); g.quadraticCurveTo(x + lean * 0.3, 128 - hgt * 0.6, x + lean, 128 - hgt); g.quadraticCurveTo(x + lean * 0.3 + w * 0.5, 128 - hgt * 0.6, x + w, 128); g.fill();
    if (gold > 0.82) { g.fillStyle = '#e8d08a'; for (let k = 0; k < 6; k++) g.fillRect(x + lean - 1 + (k % 2) * 2, 128 - hgt + k * 3, 2.5, 3); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const tallG = (() => { const a = new THREE.PlaneGeometry(1.3, 0.95).translate(0, 0.47, 0), b = a.clone().rotateY(Math.PI / 2), c = a.clone().rotateY(Math.PI / 4), g = new THREE.BufferGeometry(), parts = [a, b, c].map((x) => x.toNonIndexed());
  g.setAttribute('position', new THREE.Float32BufferAttribute(parts.flatMap((x) => [...x.attributes.position.array]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(parts.flatMap((x) => [...x.attributes.uv.array]), 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(0).flatMap(() => [0, 1, 0]), 3)); return g; })();
const GRASS = new THREE.MeshLambertMaterial({ map: grassTex, alphaTest: 0.45, side: THREE.DoubleSide }), uWind = { value: 0 };
GRASS.onBeforeCompile = (sh) => { sh.uniforms.uWind = uWind; sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 gp = instanceMatrix * vec4(0.,0.,0.,1.);\nfloat sw = sin(uWind * 1.6 + gp.x * 0.35 + gp.z * 0.22) * 0.5 + sin(uWind * 2.7 + gp.x * 0.9) * 0.2;\ntransformed.x += sw * 0.14 * uv.y * uv.y; transformed.z += sw * 0.07 * uv.y * uv.y;'); };
  W.updaters.push((t) => (uWind.value = t));
  return (GK = { geo: tallG, mat: GRASS });
}
let TK = null;
const treeKinds = (rnd) => TK || (TK = { teal: emberTree('teal', rnd), teal2: emberTree('teal', rnd), olive: emberTree('olive', rnd), green: emberTree('green', rnd), green2: emberTree('green', rnd), autumn: emberTree('autumn', rnd), fir: conifer('deep', rnd), fir2: conifer('teal', rnd), round: fromNature('round', rnd), cherry: fromNature('cherry', rnd), palm: fromNature('palm', rnd) });
const LEAFM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), BARKM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
// Cắt một loại cây/đá/cỏ thành từng ô 64 m, mỗi ô một InstancedMesh có khối bao riêng: Three.js bỏ qua ô ngoài tầm nhìn
// và ngoài vùng đổ bóng. Trước đây mỗi loại là 1 khối phủ cả đảo nên luôn bị vẽ hết – kể cả trong lượt tính bóng mỗi khung hình.
// Hình ảnh y hệt (cùng hình, cùng vị trí, cùng màu), chỉ bớt việc thừa.
const CELL = 64;
export function chunked(parent, g, m, list, cast, colors) {
  const cells = new Map(), v = new THREE.Vector3(), out = [];
  list.forEach((mm, i) => { v.setFromMatrixPosition(mm); const k = Math.floor(v.x / CELL) + ',' + Math.floor(v.z / CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); });
  for (const idx of cells.values()) {
    const im = new THREE.InstancedMesh(g, m, idx.length);
    idx.forEach((i, j) => { im.setMatrixAt(j, list[i]); if (colors) im.setColorAt(j, colors[i % colors.length]); });
    im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); im.matrixAutoUpdate = false; im.updateMatrix(); parent.add(im); out.push(im);
  }
  return out[0];
}
function addInstances(dyn, KINDS, inst) { for (const k in KINDS) { const list = inst[k]; if (!list || !list.length) continue; const [bg, lg] = KINDS[k]; for (const [g, m] of [[bg, BARKM], [lg, LEAFM]]) chunked(dyn, g, m, list, true); } }
// đảo Học đường: phẳng (nhiều công trình) – cây kiểu mới, cỏ dại, hoa; tránh công trình và tầm nhìn ra biển
export function plantIsland2(W, { dyn, rnd, circles, freeSpot, col }) {
  const KINDS = treeKinds(rnd), inst = Object.fromEntries(Object.keys(KINDS).map((k) => [k, []])), inUnion = (x, z, m = 0) => circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.r - m);
  const edgeD = (x, z) => Math.max(...circles.map((c) => c.r - Math.hypot(x - c.x, z - c.z)));
  const x0 = Math.min(...circles.map((c) => c.x - c.r)), x1 = Math.max(...circles.map((c) => c.x + c.r)), z0 = Math.min(...circles.map((c) => c.z - c.r)), z1 = Math.max(...circles.map((c) => c.z + c.r));
  for (let z = z0; z < z1; z += 3.4) for (let x = x0; x < x1; x += 3.4) { const px = x + (rnd() - 0.5) * 2.6, pz = z + (rnd() - 0.5) * 2.6, e = edgeD(px, pz); if (e < 3.5 || !freeSpot(px, pz)) continue; const n = fbm(px * 0.05 + 11, pz * 0.05 - 4); if (n < (e < 10 ? 0.38 : 0.58)) continue; const r = rnd(); const kind = e < 9 && r < 0.5 ? 'palm' : r < 0.25 ? 'teal' : r < 0.45 ? 'green' : r < 0.6 ? 'olive' : r < 0.72 ? 'cherry' : r < 0.85 ? 'fir2' : r < 0.93 ? 'green2' : 'autumn'; inst[kind].push(MX(px, -0.05, pz, rnd() * 6.3, 0.85 + rnd() * 0.45)); col(px, pz, 0.5); }
  addInstances(dyn, KINDS, inst);
  const { geo, mat } = grassKit(W), tufts = [], flowers = [], fg = flowerGeo(), fcols = ['#ffffff', '#ffd23a', '#ff9ec7', '#b99cff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < 40000 && tufts.length < 6000 * GN(); i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!inUnion(x, z, 2) || !freeSpot(x, z)) continue; if (rnd() > ss(0.25, 0.6, fbm(x * 0.07, z * 0.07)) + 0.15) continue; const s = 0.7 + rnd() * 0.7, m = new THREE.Matrix4().compose(V3(x, -0.04, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), rnd() * 6), V3(s, s, s)); (rnd() < 0.1 ? flowers : tufts).push(m); }
  for (const [g, m, list, c] of [[geo, mat, tufts], [fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), flowers, fcols]]) { if (!list.length) continue; const im = new THREE.InstancedMesh(g, m, list.length); list.forEach((mm, i) => { im.setMatrixAt(i, mm); if (c) im.setColorAt(i, c[i % c.length]); }); im.receiveShadow = true; im.computeBoundingSphere(); dyn.add(im); }
}

export function plantWorld(W, { root, dyn, scene, mesh, mat, col, R, roadR, keep, lanes, beach, rnd }) {
  const h = W.hAt, occ = W.occD, LEAF = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), BARK = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const ROCKM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const slopeAt = (x, z) => Math.hypot(h(x + 0.8, z) - h(x - 0.8, z), h(x, z + 0.8) - h(x, z - 0.8)) / 1.6;
  const riverD = (x, z) => (W.river ? W.river.riverY(x, z)[0] : 99);
  const landmarkD = (x, z) => Math.min(...Object.values(PLATEAUS).map(([px, pz, pr]) => Math.hypot(x - px, z - pz) - pr));
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  // ô trống cho cây: không chạm khu chơi, đường, vật cản, suối, đường mòn, công trình điểm nhấn
  const freeSpot = (x, z, r = 1.5) => {
    const rr = Math.hypot(x, z); if (rr > R - 3.5 || beach(x, z)) return false;
    if (keep.some(([a, b, kr]) => Math.hypot(x - a, z - b) < kr + 1)) return false;
    if (Math.abs(rr - roadR) < 4.8 || lanes.some((L) => segD(x, z, L[0], L[1], L[2], L[3]) < L[4] / 2 + 1.6)) return false;
    if (riverD(x, z) < 3.2 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 2.5 || W.trailD(x, z) < 2.2 || landmarkD(x, z) < 2.5) return false;
    return !W.colliders.some((c) => Math.abs(c.x - x) < c.r + r && Math.abs(c.z - z) < c.r + r && Math.hypot(c.x - x, c.z - z) < c.r + r);
  };
  // ----- bộ tài sản cây (mỗi loại = 1 InstancedMesh thân + 1 lá) -----
  const KINDS = treeKinds(rnd);
  const inst = Object.fromEntries(Object.keys(KINDS).map((k) => [k, []]));
  const addTree = (kind, x, z, s = 1, block = true) => { inst[kind].push(MX(x, h(x, z) - 0.05, z, rnd() * Math.PI * 2, s * (0.85 + rnd() * 0.3))); if (block) col(x, z, 0.5 * s); };

  // 1) rừng phủ đồi + bìa rừng (dày dần theo độ trống và nhiễu), lá kim trên cao, tán rủ ở thấp
  for (let gz = -R; gz <= R; gz += 3.1) for (let gx = -R; gx <= R; gx += 3.1) {
    const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4, d = occ(x, z), n = fbm(x * 0.045 + 3, z * 0.045 - 7);
    const dens = ss(2.5, 8, d) * (0.45 + n * 0.9); if (dens < 0.42 || !freeSpot(x, z, 1.2)) continue;
    const y = h(x, z), r = rnd(); let kind;
    if (y > 4.5) kind = r < 0.55 ? 'fir' : r < 0.75 ? 'fir2' : 'teal';
    else if (y > 2) kind = r < 0.35 ? 'teal' : r < 0.55 ? 'teal2' : r < 0.7 ? 'fir2' : r < 0.85 ? 'green' : 'olive';
    else kind = r < 0.3 ? 'green' : r < 0.5 ? 'green2' : r < 0.65 ? 'olive' : r < 0.8 ? 'teal' : r < 0.93 ? 'round' : 'autumn';
    addTree(kind, x, z, 0.9 + rnd() * 0.5);
  }
  // 2) hàng cây dọc các đường chính (cách đều, so le hai bên) → dẫn hướng người chơi
  for (const [x0, z0, x1, z1, w] of lanes) {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    for (let t = 8; t < L - 6; t += 11) for (const sd of [-1, 1]) { const o = w / 2 + 3.2, x = x0 + ux * (t + (sd > 0 ? 0 : 5.5)) - uz * o * sd, z = z0 + uz * (t + (sd > 0 ? 0 : 5.5)) + ux * o * sd; if (freeSpot(x, z, 1)) addTree(Math.hypot(x, z) < 30 ? 'cherry' : 'green2', x, z, 0.85); }
  }
  for (let a = 0; a < Math.PI * 2; a += 0.21) for (const rr of [roadR + 6.5, roadR - 6.5]) { const x = Math.cos(a + (rr > roadR ? 0.1 : 0)) * rr, z = Math.sin(a + (rr > roadR ? 0.1 : 0)) * rr; if (freeSpot(x, z, 1.2) && rnd() < 0.7) addTree(rr > roadR ? 'teal2' : 'round', x, z, 0.8); }
  // 3) cụm cây đóng khung sau lưng mỗi khu (chừa mặt hướng về quảng trường)
  for (const [kx, kz, kr] of keep) { if (Math.hypot(kx, kz) < 12 || Math.hypot(kx, kz) > R - 8) continue; const back = Math.atan2(kz, kx); for (let i = -2; i <= 2; i++) { const a = back + i * 0.42, rr = kr + 3.5 + rnd() * 1.5, x = kx + Math.cos(a) * rr, z = kz + Math.sin(a) * rr; if (freeSpot(x, z, 1.2)) addTree(i % 2 ? 'olive' : 'teal', x, z, 1.05); } }
  // 4) dừa trên bãi biển
  for (let a = Math.PI * 0.8; a < Math.PI * 1.2; a += 0.035) { const rr = R - 25 + rnd() * 4, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (!W.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.5) && rnd() < 0.45) addTree('palm', x, z, 0.95, true); }
  for (const k in KINDS) {
    const list = inst[k]; if (!list.length) continue; const [bg, lg] = KINDS[k];
    for (const [g, m] of [[bg, BARK], [lg, LEAF]]) chunked(dyn, g, m, list, true);
  }

  // ----- đá: cụm quanh vách dốc, bờ suối, bìa rừng -----
  const rockG = [rockGeo(rnd, 1), rockGeo(rnd, 1), rockGeo(rnd, 0)], rocks = [[], [], []];
  const addRock = (x, z, s, block = s > 0.7) => { rocks[Math.floor(rnd() * 3)].push(new THREE.Matrix4().compose(V3(x, h(x, z) + s * 0.12, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 0.3, rnd() * 6, rnd() * 0.3)), V3(s * (0.9 + rnd() * 0.5), s, s * (0.8 + rnd() * 0.5)))); if (block) col(x, z, s * 0.9); };
  for (let i = 0; i < 2600; i++) { const x = (rnd() - 0.5) * 2 * R, z = (rnd() - 0.5) * 2 * R, sl = slopeAt(x, z); if (sl > 0.55 && freeSpot(x, z, 1) && rnd() < 0.5) addRock(x, z, 0.6 + sl * 0.9 + rnd() * 0.5); else if (riverD(x, z) > 2.3 && riverD(x, z) < 4 && rnd() < 0.25) addRock(x, z, 0.35 + rnd() * 0.4, false); else if (occ(x, z) > 6 && occ(x, z) < 9 && freeSpot(x, z, 1) && rnd() < 0.05) addRock(x, z, 0.5 + rnd() * 0.8); }
  // ----- đồng cỏ dại cao kiểu thảo nguyên: khóm cỏ 2 mặt bắt chéo, lá xanh ngọn vàng, lay theo gió -----
  const { geo: tallG, mat: GRASS } = grassKit(W);
  const tufts = [], flowers = [], fg = flowerGeo(), fcols = ['#ffffff', '#ffd23a', '#ff9ec7', '#b99cff', '#ff8a5c'].map((c) => new THREE.Color(c));
  for (let i = 0; i < 60000 && tufts.length < 15000 * GN(); i++) { const x = (rnd() - 0.5) * 2 * R, z = (rnd() - 0.5) * 2 * R, d = occ(x, z); if (Math.hypot(x, z) > R - 2 || beach(x, z) || d < 0.45 || riverD(x, z) < 2.2 || W.trailD(x, z) < 1.1) continue;
    const n = fbm(x * 0.07 + 5, z * 0.07 - 2); if (rnd() > ss(0.22, 0.6, n) * ss(0.45, 2.2, d) + 0.2) continue; // mọc thành đám dày/thưa tự nhiên
    if (rnd() < 0.08) { const s = 0.7 + rnd() * 0.7; flowers.push(new THREE.Matrix4().compose(V3(x, h(x, z), z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), rnd() * 6), V3(s, s, s))); continue; }
    const s = 0.7 + rnd() * 0.75; tufts.push(new THREE.Matrix4().compose(V3(x, h(x, z) - 0.04, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), rnd() * 6), V3(s, s * (0.8 + rnd() * 0.5), s))); }
  const add = (g, m, list, cast, colors) => (list.length ? chunked(dyn, g, m, list, cast, colors) : undefined);
  rocks.forEach((l, i) => add(rockG[i], ROCKM, l, true));
  add(tallG, GRASS, tufts, false); add(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), flowers, false, fcols);
  { const bushes = [], bg = (() => { const b = makeBush(rnd); return b.geometry; })(); for (let i = 0; i < 1500 && bushes.length < 260; i++) { const x = (rnd() - 0.5) * 2 * R, z = (rnd() - 0.5) * 2 * R, d = occ(x, z); if (d > 2.5 && d < 7 && freeSpot(x, z, 0.8)) bushes.push(MX(x, h(x, z) - 0.1, z, rnd() * 6, 0.8 + rnd() * 0.5)); } add(bg, LEAF, bushes, true); }

  buildLandmarks(W, { root, dyn, mesh, mat, col, rnd, h, addRock });
}

// ======================= ĐIỂM NHẤN =======================
function buildLandmarks(W, { root, dyn, mesh, mat, col, rnd, h, addRock }) {
  const stone = mat('#b9b2a5'), stone2 = mat('#9d968a'), moss = mat('#6f9a4f'), wood = mat('#7a5236'), wood2 = mat('#5c3d28'), cloth = mat('#d9c7a0'), clothR = mat('#b5483a');
  const G = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, h(x, z), z); g.rotation.y = ry; root.add(g); return g; };
  // ----- Đền cổ đổ nát trên đỉnh đồi Tây Bắc -----
  { const [x, z] = PLATEAUS.temple, g = G(x, z, 0.3);
    mesh(new THREE.CylinderGeometry(6.2, 6.8, 0.6, 8), stone2, 0, 0.1, 0, g); mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.5, 8), stone, 0, 0.6, 0, g);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, cx = Math.cos(a) * 4.0, cz = Math.sin(a) * 4.0, hh = [3.6, 3.6, 1.4, 3.6, 2.2, 3.6, 0.9, 3.0][i];
      mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), stone2, cx, 1.0, cz, g); mesh(new THREE.CylinderGeometry(0.32, 0.36, hh, 8), stone, cx, 1.15 + hh / 2, cz, g);
      if (hh > 3) mesh(new THREE.BoxGeometry(0.85, 0.3, 0.85), stone2, cx, 1.15 + hh + 0.15, cz, g); if (hh < 2.5) mesh(new THREE.DodecahedronGeometry(0.3, 0), moss, cx, 1.15 + hh, cz, g); }
    for (const [a, b] of [[0, 1], [3, 4]]) { const a0 = (a / 8) * Math.PI * 2, a1 = (b / 8) * Math.PI * 2, mx = (Math.cos(a0) + Math.cos(a1)) * 2, mz = (Math.sin(a0) + Math.sin(a1)) * 2; const l = mesh(new THREE.BoxGeometry(3.3, 0.45, 0.75), stone2, mx, 5.0, mz, g); l.rotation.y = -Math.atan2(mz, mx) + Math.PI / 2; }
    const fall = mesh(new THREE.CylinderGeometry(0.32, 0.36, 3.2, 8), stone, 5.6, 0.45, 2.2, g); fall.rotation.set(0, 0.6, Math.PI / 2);
    // vòm cổng + đá thần phát sáng ở giữa
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.8, 4.2, 0.8), stone2, s * 1.6, 2.9, 5.6, g);
    { const arch = mesh(new THREE.TorusGeometry(1.6, 0.38, 6, 12, Math.PI), stone, 0, 5.0, 5.6, g); }
    mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.6, 6), stone2, 0, 1.15, 0, g);
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: '#7ff3ff', emissive: '#3fd0ff', emissiveIntensity: 1.6, roughness: 0.3 })); rune.position.set(x, h(x, z) + 2.6, z); rune.scale.y = 1.6; rune.userData.noMerge = true; dyn.add(rune);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color: '#9ff6ff', transparent: true, opacity: 0.7 })); ring.position.copy(rune.position); dyn.add(ring);
    const pl = new THREE.PointLight('#6fe3ff', 2.2, 12, 1.5); pl.position.copy(rune.position); dyn.add(pl);
    W.updaters.push((t) => { rune.rotation.y = t * 0.8; rune.position.y = h(x, z) + 2.6 + Math.sin(t * 1.6) * 0.15; ring.rotation.set(Math.PI / 2 + Math.sin(t) * 0.2, 0, t * 0.6); pl.intensity = 1.8 + Math.sin(t * 2.3) * 0.5; });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; col(x + Math.cos(a + 0.3) * 4.0, z + Math.sin(a + 0.3) * 4.0, 0.45); }
    col(x, z, 1.2); for (const s of [-1, 1]) { const ax = s * 1.6, az = 5.6, c = Math.cos(0.3), sn = Math.sin(0.3); col(x + ax * c + az * sn, z - ax * sn + az * c, 0.5); }
    W.labels.push({ id: 'temple', text: 'Đền Cổ', icon: '🏛️', pos: new THREE.Vector3(x, h(x, z) + 7, z) });
  }
  // ----- Thác nước: vách đá hai bên, bọt trắng và hơi nước dưới chân thác -----
  if (W.river) { const [fx, fz] = W.river.fallAt, top = W.river.top, bot = W.river.bottom;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI - 0.2, s = 0.9 + rnd() * 1.1, x = fx + Math.cos(a) * 2.6 * (i % 2 ? 1 : 1.25), z = fz - 1.2 + Math.sin(a) * 1.3; addRock(x, z, s, true); }
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) addRock(fx + sd * (2.2 + k * 0.7), fz - 0.8 + k * 0.4, 1.4 - k * 0.3, true);
    const [ax, az] = W.river.pts[1], [bx, bz] = W.river.pts[2], ang = Math.atan2(bx - ax, bz - az), hgt = top - bot + 0.4;
    const fdx = Math.sin(ang), fdz = Math.cos(ang); // hướng nước chảy
    // màn nước: lưới cong theo đường parabol (nước vọt qua mép đá rồi rơi thẳng), loe rộng dần về chân thác.
    // Shader: 3 lớp vệt nước chạy xuống ở tốc độ khác nhau + bọt trắng ở mép trên và chân thác, mờ dần hai bên.
    const geo = new THREE.PlaneGeometry(3.2, hgt, 10, 28), gp = geo.attributes.position;
    for (let k = 0; k < gp.count; k++) { const v = (gp.getY(k) + hgt / 2) / hgt, drop = (1 - v) * hgt; gp.setZ(k, -0.7 + 0.42 * Math.sqrt(drop) + Math.sin(gp.getX(k) * 2.1) * 0.08); gp.setX(k, gp.getX(k) * (1 + (1 - v) * 0.3)); }
    geo.computeVertexNormals();
    const fallU = { uT: { value: 0 }, uLit: { value: 1 } };
    const fallM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, fallU]),
      vertexShader: `varying vec2 vUv; #include <fog_pars_vertex>
        void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`.replace(/#include <([a-z_]+)>/g, '\n#include <$1>\n'),
      fragmentShader: `uniform float uT; uniform float uLit; varying vec2 vUv; #include <common> #include <fog_pars_fragment>
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec2 uv = vUv; float y = uv.y;
          float s1 = n(vec2(uv.x*22.0, y*2.2 + uT*2.6)); float s2 = n(vec2(uv.x*46.0+3.1, y*4.0 + uT*4.1)); float s3 = n(vec2(uv.x*9.0+7.7, y*1.2 + uT*1.7));
          float streak = smoothstep(0.45, 0.95, s1*0.55 + s2*0.45);
          float foam = smoothstep(0.82, 1.0, y) * 0.8 + smoothstep(0.28, 0.0, y) * (0.6 + 0.4*s2);
          vec3 deep = vec3(0.10,0.42,0.52), mid = vec3(0.42,0.74,0.82);
          vec3 col = mix(deep, mid, s3); col = mix(col, vec3(0.95,0.98,1.0), clamp(streak*0.85 + foam, 0.0, 1.0));
          float side = smoothstep(0.0, 0.16, uv.x) * smoothstep(1.0, 0.84, uv.x);
          float a = (0.55 + streak*0.35 + foam*0.3) * side * (0.85 + 0.15*s3);
          gl_FragColor = vec4(col * uLit, clamp(a, 0.0, 0.95));
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`.replace(/#include <([a-z_]+)>/g, '\n#include <$1>\n') });
    const sheet = new THREE.Mesh(geo, fallM); sheet.position.set(fx, bot + hgt / 2 - 0.1, fz); sheet.rotation.y = ang; sheet.userData.noMerge = true; sheet.renderOrder = 2; dyn.add(sheet);
    // chân thác: điểm nước chạm mặt hồ (đầu cong của màn nước)
    const hx = fx + fdx * (-0.7 + 0.42 * Math.sqrt(hgt)), hz = fz + fdz * (-0.7 + 0.42 * Math.sqrt(hgt));
    const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    // tia nước bắn toé
    const n = 220, pos = new Float32Array(n * 3), sp = Array.from({ length: n }, () => ({ t: rnd() * 1.2, a: rnd() * Math.PI * 2, v: 1.2 + rnd() * 2.4, u: 2 + rnd() * 2.8, l: 0.6 + rnd() * 0.7 }));
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const spray = new THREE.Points(pg, new THREE.PointsMaterial({ map: soft, color: '#f4fbff', size: 0.28, transparent: true, opacity: 0.85, depthWrite: false })); spray.frustumCulled = false; dyn.add(spray);
    // hơi nước bốc lên: các đám mây mờ phình to rồi tan
    const mist = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.userData = { t: i / 14, a: rnd() * 6.28, r: rnd() }; dyn.add(m); return m; });
    // gợn sóng tròn lan ra trên mặt hồ
    const rings = Array.from({ length: 4 }, (_, i) => { const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.set(hx, bot + 0.06, hz); r.userData.t = i / 4; dyn.add(r); return r; });
    let lt = 0;
    W.updaters.push((t) => { const dt = Math.min(0.05, t - lt || 0.016); lt = t; fallU.uT.value = t; const lit = 1 - (W.fireLight || 0) * 0.72; fallM.uniforms.uLit.value = lit; fallM.uniforms.uT.value = t;
      for (let i = 0; i < n; i++) { const q = sp[i]; q.t += dt; if (q.t > q.l) { q.t = 0; q.a = rnd() * Math.PI * 2; q.v = 1.2 + rnd() * 2.4; q.u = 2 + rnd() * 2.8; } const k = q.t; pos[i * 3] = hx + Math.cos(q.a) * (0.3 + q.v * k); pos[i * 3 + 1] = bot + 0.1 + q.u * k - 4.9 * k * k; pos[i * 3 + 2] = hz + Math.sin(q.a) * (0.3 + q.v * k); }
      pg.attributes.position.needsUpdate = true; spray.material.color.setScalar(lit);
      for (const m of mist) { const u = m.userData; u.t = (u.t + dt * 0.18) % 1; const k = u.t; m.position.set(hx + Math.cos(u.a) * (0.4 + k * 1.8), bot + 0.4 + k * (2.2 + u.r * 1.5), hz + Math.sin(u.a) * (0.4 + k * 1.8)); m.scale.setScalar(1.4 + k * 3.6); m.material.opacity = Math.sin(k * Math.PI) * 0.22 * lit; }
      for (const r of rings) { r.userData.t = (r.userData.t + dt * 0.35) % 1; const k = r.userData.t; r.scale.setScalar(0.5 + k * 3.2); r.material.opacity = (1 - k) * 0.35 * lit; } });
    W.labels.push({ id: 'falls', text: 'Thác Ngọc', icon: '💧', pos: new THREE.Vector3(fx, top + 3, fz) });
  }
  // ----- Cầu đá vòm qua suối -----
  for (const [bx, bz, ba, bl, bw] of BRIDGES) {
    const y0 = h(bx, bz), g = new THREE.Group(); g.position.set(bx, y0, bz); g.rotation.y = -ba; root.add(g);
    for (let i = 0; i < 7; i++) { const t = i / 6 - 0.5, y = Math.cos(t * Math.PI) * 0.35; mesh(new THREE.BoxGeometry(bl / 7 + 0.05, 0.3, bw), i % 2 ? stone : stone2, t * bl * (6 / 7), y - 0.05, 0, g); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(bl / 7 + 0.02, 0.55, 0.3), stone2, t * bl * (6 / 7), y + 0.35, s * (bw / 2 - 0.1), g); }
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), stone, s * (bl / 2 + 0.1), 0.4, bw / 2 - 0.1, g); mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), stone, s * (bl / 2 + 0.1), 0.4, -bw / 2 + 0.1, g); }
    mesh(new THREE.TorusGeometry(1.4, 0.35, 6, 10, Math.PI), stone2, 0, -0.9, bw / 2 - 0.15, g); mesh(new THREE.TorusGeometry(1.4, 0.35, 6, 10, Math.PI), stone2, 0, -0.9, -bw / 2 + 0.15, g);
  }
  // ----- Cối xay gió trên đồi phía Đông -----
  { const [x, z] = PLATEAUS.mill, g = G(x, z, -0.9);
    mesh(new THREE.CylinderGeometry(1.7, 2.3, 6.5, 8), mat('#e6d8bd'), 0, 3.25, 0, g); mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.5, 8), stone2, 0, 0.25, 0, g);
    for (const y of [1.6, 3.6]) mesh(new THREE.BoxGeometry(0.7, 0.9, 0.12), wood2, 0, y, 2.1 - y * 0.08, g);
    mesh(new THREE.ConeGeometry(2.3, 2.4, 8), mat('#b5523b'), 0, 7.7, 0, g); mesh(new THREE.BoxGeometry(1.2, 1.8, 0.1), wood, 0, 0.9, 2.28, g);
    const hub = new THREE.Group(); hub.position.set(x - Math.sin(0.9) * 0, h(x, z) + 6.6, z); const dir = new THREE.Vector3(Math.sin(-0.9), 0, Math.cos(-0.9)); hub.position.addScaledVector(dir, 2.0); hub.rotation.y = -0.9; dyn.add(hub);
    const sails = new THREE.Group(); hub.add(sails); mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.6, 8).rotateX(Math.PI / 2), wood2, 0, 0, 0, sails);
    for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; sails.add(arm); mesh(new THREE.BoxGeometry(0.16, 4.8, 0.12), wood, 0, 2.5, 0.1, arm); mesh(new THREE.BoxGeometry(1.1, 3.6, 0.05), cloth, 0.62, 2.9, 0.12, arm); }
    W.updaters.push((t) => { sails.rotation.z = t * 0.7; });
    col(x, z, 2.5); W.labels.push({ id: 'mill', text: 'Cối Xay Gió', icon: '🌾', pos: new THREE.Vector3(x, h(x, z) + 10.5, z) });
  }
  // ----- Trại bỏ hoang trong rừng Đông Bắc -----
  { const [x, z] = PLATEAUS.camp, g = G(x, z, 0.4);
    const tent = (tx, tz, ry, c) => { const s = new THREE.Shape(); s.moveTo(-1.6, 0); s.lineTo(1.6, 0); s.lineTo(0, 2.1); s.closePath(); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }).translate(0, 0, -1.5), c, tx, 0, tz, g); m.rotation.y = ry; mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 4), wood2, tx, 1.2, tz, g); };
    tent(-2.6, -1.2, 0.3, cloth); tent(2.4, -2.0, -0.4, mat('#a38f6a'));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; mesh(new THREE.DodecahedronGeometry(0.22, 0), stone2, Math.cos(a) * 0.7, 0.12, 1.8 + Math.sin(a) * 0.7, g); }
    for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 5), mat('#2f2a26'), 0, 0.15, 1.8, g); l.rotation.set(Math.PI / 2, (i * Math.PI) / 3, 0); }
    for (const [cx, cz] of [[1.6, 2.6], [2.2, 2.0], [1.9, 2.4]]) mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), wood, cx, 0.3, cz, g);
    mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 10), wood2, -1.8, 0.45, 2.4, g);
    const lg = mesh(new THREE.CylinderGeometry(0.28, 0.3, 2.4, 7), wood, -0.6, 0.28, 3.4, g); lg.rotation.z = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 5), wood2, 3.6, 1.8, 1.0, g); const fl = mesh(new THREE.BoxGeometry(0.04, 0.9, 1.3), clothR, 3.6, 3.0, 1.66, g); fl.rotation.x = 0.15;
    col(x, z, 2.2); W.labels.push({ id: 'camp2', text: 'Trại Bỏ Hoang', icon: '⛺', pos: new THREE.Vector3(x, h(x, z) + 4.5, z) });
  }
  // ----- Vòng đá cổ trên đồi phía Nam -----
  { const [x, z] = PLATEAUS.stones, g = G(x, z, 0);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, cx = Math.cos(a) * 5, cz = Math.sin(a) * 5, hh = i === 4 ? 0.8 : 2.4 + (i % 3) * 0.5; const s = mesh(new THREE.BoxGeometry(0.9, hh, 0.55), i % 2 ? stone : stone2, cx, hh / 2, cz, g); s.rotation.set((rnd() - 0.5) * 0.12, -a, (rnd() - 0.5) * 0.12); if (i === 4) { s.rotation.z = Math.PI / 2 - 0.2; s.position.y = 0.3; } if (i % 3 === 0) mesh(new THREE.BoxGeometry(2.6, 0.4, 0.6), stone2, Math.cos(a + 0.35) * 5, hh + 0.1, Math.sin(a + 0.35) * 5, g).rotation.y = -a - 0.35 + Math.PI / 2; col(x + cx, z + cz, 0.6); }
    mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.6, 7), stone2, 0, 0.3, 0, g); mesh(new THREE.BoxGeometry(1.8, 0.2, 1.0), stone, 0, 0.7, 0, g); col(x, z, 1.4);
    W.labels.push({ id: 'stones', text: 'Vòng Đá Cổ', icon: '🗿', pos: new THREE.Vector3(x, h(x, z) + 5, z) });
  }
}
