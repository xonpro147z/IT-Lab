// Bộ mô hình "Đảo Rùa Đồng" (dựng bằng Blender, models/isle/kit.glb): cây, công trình, vành mai rùa, đầu và chèo rùa.
// kit2.glb: sân khấu, bảng vàng, trạm xe, sân chơi, khu chuồng… animals.glb: con vật (thân + chân rời để đi lại).
// life.glb: thú tưởng tượng (thân, đầu, cánh, chân rời) và rau theo từng giai đoạn.
// put() đặt bản sao dùng chung hình + vật liệu; flushKit() gom mọi bản sao thành InstancedMesh để vẽ nhanh.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { toyKit } from './toy.js';
import { env2, envGeo, envMat, groundMat2 } from './envkit.js';
import { WET } from './sea2.js';
import { arch2, archHas, SNOW as ASNOW } from './archkit.js';

const BASE = new URL('./models/isle/', import.meta.url).href, TL = new THREE.TextureLoader();
export const tex = (f, rep = true) => { const t = TL.load(BASE + f); t.colorSpace = /_D|grain/.test(f) ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const low = () => !!globalThis.THL_LOW, tiny = () => !!globalThis.THL_TINY;

// bảng màu đồ chơi: mỗi chất liệu một màu nhựa mịn; PAL đổi màu theo từng công trình để em nhận ra từ xa
const TOY = { stone: '#ffe9c9', plas: '#fff6e6', gold: '#ffcb45', bronze: '#f59a55', dome: '#54b6ff', wood: '#d79a5e', bark: '#b27a50', rock: '#c9bddb', dark: '#6d5aa8', sail: '#ffffff', tile: '#ff7a63', cream: '#fff1d2', straw: '#ffd873', iron: '#7c86ad', moss: '#8fd45f', rope: '#e8bf86', coral2: '#ff7466', teal: '#3fd0bd', sun: '#ffd043', velvet: '#ff5f86', paint: '#ffffff' };
const PAL = { arena: { stone: '#ffdcae', dark: '#7a63c9', plas: '#fff3dc' }, gtower: { stone: '#ffdcae', dome: '#ff6f6a' }, col: { stone: '#fff1d6' }, booth: { dome: '#ff8dc0', stone: '#ffe3f0', wood: '#ff9ccb', plas: '#fff2f8' }, study: { dome: '#4aa8ff', stone: '#ffe6c2', bronze: '#ff9d5c' }, barn: { wood: '#ff7b6b', dome: '#ffcf4f' }, shop: { bronze: '#7fd38b', wood: '#ffb877' }, garage: { bronze: '#ffb648', stone: '#ffeccc', dome: '#ff7d6d' }, stage: { dome: '#a884ff', bronze: '#ff9ecb' }, board: { dome: '#ffd042', wood: '#e8a765', bronze: '#ff9d5c' }, mill: { plas: '#fff1dc', bronze: '#ff8a72' }, tower: { plas: '#eaf6ff' }, slide: { dome: '#ff8dc0' }, swing: { dome: '#54b6ff' }, bench: { stone: '#ffd9a0' }, lamp: { bronze: '#7f8fd6' }, terrace: { stone: '#f1e6ff' } };
const SHINY = new Set(), BRIGHT = { turtle: 1.35, ring: 1.35, sand: 1.3, fur: 1.4, pet: 1.5, crop: 1.3 };
// tuyết phủ mặt hướng lên (mùa Giáng sinh): SNOW.value 0 → 1, đổi lúc nào cũng được, không phải biên dịch lại
export const SNOW = { value: 0 }; ASNOW.v = SNOW;
const snowOn = (h, k = '1.0') => { h.uniforms.uSnow = SNOW; h.uniforms.uWet = WET; h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow, uWet;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  diffuseColor.rgb *= 1.0 - uWet * 0.2;
  if (uSnow > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.82, 1.08), uSnow * (${k}) * smoothstep(0.25, 0.8, dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));`); };
const snowTop = (h) => snowOn(h, '0.92');
export const leafShader = (h) => { snowOn(h, '0.85'); h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
const petalShader = (h) => { leafShader(h); h.vertexShader = h.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (color.b < 0.9) vColor = color;'); }; // chỉ nhuộm cánh trắng, giữ nhị vàng và cuống xanh
const grayLeaf = (h) => { leafShader(h); h.fragmentShader = h.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = diffuse * (0.42 + 0.95 * dot(vColor.rgb, vec3(0.3, 0.6, 0.1)));'); }; // tán đổi hẳn màu (hoa đào, lá thu)
const soft = (name, shader) => { const l = new THREE.MeshLambertMaterial({ vertexColors: true, name, side: name === 'leaf' && env2() ? THREE.DoubleSide : THREE.FrontSide }); l.onBeforeCompile = shader; return l; };
const SOFT = { leaf: soft('leaf', leafShader), toy: soft('toy', snowTop), petal: soft('flower', petalShader) };
// ngói năng lượng → bạt sọc xanh trắng
function stripes() { const c = document.createElement('canvas'); c.width = 128; c.height = 8; const g = c.getContext('2d'); g.fillStyle = '#4fb4ff'; g.fillRect(0, 0, 128, 8); g.fillStyle = '#ffffff'; g.fillRect(64, 0, 64, 8); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const mats = new Map();
function fix(m) {
  if (mats.has(m.name)) return mats.get(m.name);
  let o = m;
  if (m.name === 'petglow') { o = new THREE.MeshBasicMaterial({ vertexColors: true, name: m.name }); o.color.setScalar(1.6); }
  else {
    if (m.map) m.map.anisotropy = 4; m.metalness = 0; if (m.name === 'pet') m.roughness = 0.55; if (m.name === 'peteye') m.roughness = 0.15;
    if (TOY[m.name]) { m.map = m.normalMap = null; m.color.set(TOY[m.name]); m.roughness = 0.62; m.onBeforeCompile = snowTop; } else if (BRIGHT[m.name]) m.color.multiplyScalar(BRIGHT[m.name]);
    if (m.name === 'solar') { m.map = stripes(); m.color.set('#ffffff'); m.roughness = 0.6; m.onBeforeCompile = snowTop; }
  }
  mats.set(m.name, o); return o;
}
const kmats = new Map();
const KIT = new Map(); // tên → [[geometry, material], …]
// kit2 và animals xuất không kèm ảnh: fix() trả lại vật liệu cùng tên đã có ảnh từ kit.glb nên phải duyệt kit.glb trước
for (const [i, g] of (await Promise.all(['kit.glb', 'kit2.glb', 'animals.glb', 'life.glb'].map((f) => new GLTFLoader().loadAsync(BASE + f)))).entries()) {
  for (const n of g.scene.children) { const l = []; n.traverse((o) => { if (o.isMesh) l.push([o.geometry, fix(o.material)]); }); KIT.set(n.name, l); }
  if (i === 1) { toyKit(KIT, SOFT, low()); for (const n in PAL) for (const e of KIT.get(n)) if (PAL[n][e[1].name]) e[1] = kmat(e[1].name, PAL[n][e[1].name]); }
}
// môi trường mới: cây, bụi, đèn, ghế chỉ mang nhãn; loài và biến thể chọn theo khu trong env2.js
const TAG = new Map(), tagged = (tag, g) => { if (!TAG.has(tag)) { const c = g.clone(); c.userData = { env: tag }; TAG.set(tag, c); } return TAG.get(tag); };
if (env2()) { KIT.set('bush0', [[tagged('tree:bush', envGeo('bui0')), envMat(SNOW)]]); KIT.set('lamp', [[tagged('prop:lamp', envGeo('lamp')), envMat()]]); KIT.set('bench', [[tagged('prop:bench', envGeo('bench')), envMat()]]); }
const ENVT = { palm: 'dua0', palm2: 'dua1', cherry: 'dao0', fir: 'thong0', fir2: 'thong1' };
export const kit = (name) => KIT.get(name);
// gọi sau khi world.js biết máy yếu hay mạnh, trước khi dựng đảo: máy yếu bỏ ảnh gồ ghề và phản chiếu
export function setIsleEnv(t) { for (const m of mats.values()) if (!low() && SHINY.has(m)) m.envMap = t; else if (low() && m.isMeshStandardMaterial) { m.normalMap = null; m.metalness = Math.min(m.metalness, 0.1); } }
export function isleNight(n) { TU.uNight.value = n; for (const m of SHINY) m.envMapIntensity = 1 - n * 0.8; const g = mats.get('glow'); if (g) g.emissiveIntensity = 0.35 + n * 1.5; }

// vật liệu của bộ mô hình (vữa, gỗ, đá, ngói…) đổi màu theo ý, dùng cho công trình dựng bằng mã
export function kmat(name, color) { const k = name + color; if (!kmats.has(k)) { const m = mats.get(name).clone(); if (color) m.color.set(color); kmats.set(k, m); } return kmats.get(k); }
// hộp có UV theo mét để vân vữa/gỗ/đá không bị kéo dãn
export function kbox(w, h, d, t = 3) { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < u.count; i++) { const [a, b] = S[Math.floor(i / 4)]; u.setXY(i, (u.getX(i) * a) / t, (u.getY(i) * b) / t); } g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); return g; }
// mái ngói âm dương, nóc dọc trục x, bốn góc hơi vểnh; endM: vật liệu bịt hai đầu hồi
export function tileRoof(w, d, h, color, endM, pitch = 0.3) {
  const G = new THREE.Group(), L = Math.hypot(d / 2, h), nr = Math.max(4, Math.round(L / (pitch * 1.7))), nc = Math.max(8, Math.round((w / pitch) * 3)), pos = [], idx = [], M = nc + 1, cv = 0.18;
  const Y = (t) => h * (t - cv * Math.sin(Math.PI * t)), lift = (x, t) => 0.45 * (1 - t) ** 2 * Math.abs((2 * x) / w) ** 7;
  for (const s of [-1, 1]) for (let r = 0; r < nr; r++) { const b = pos.length / 3, row = (t, up, dn) => { for (let c = 0; c <= nc; c++) { const x = -w / 2 + (w * c) / nc; pos.push(x, Y(t) + up - dn + lift(x, t) + 0.17 * pitch * Math.abs(Math.sin((c * Math.PI) / 3)), (s * d * (1 - t)) / 2); } };
    const t0 = r / nr, t1 = Math.min(1, (r + 1.1) / nr); row(t0, 0.36 * pitch, 0.36 * pitch); row(t0, 0.36 * pitch, 0); row(t1, 0.08, 0);
    for (let q = 0; q < 2; q++) for (let c = 0; c < nc; c++) { const a = b + q * M + c; s > 0 ? idx.push(a, a + 1, a + M, a + 1, a + M + 1, a + M) : idx.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const wh = (geo) => geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
  add(g, kmat('tile', color)); add(wh(new THREE.CylinderGeometry(pitch * 0.5, pitch * 0.5, w + 0.2, 12).rotateZ(Math.PI / 2)), kmat('tile', color), 0, h + 0.1);
  for (const s of [-1, 1]) { add(wh(new THREE.ConeGeometry(pitch * 0.55, pitch * 2.6, 12)), kmat('gold'), (s * w) / 2, h + pitch * 1.4);
    if (endM) { const sh = new THREE.Shape(); sh.moveTo(-d / 2 + 0.3, -0.05); for (let i = 1; i <= 8; i++) sh.lineTo((-d / 2) * (1 - i / 8) * 0.97, Y(i / 8) - 0.04); for (let i = 7; i >= 0; i--) sh.lineTo((d / 2) * (1 - i / 8) * 0.97, Y(i / 8) - 0.04); const e = wh(new THREE.ShapeGeometry(sh)); const m = endM.clone(); m.side = THREE.DoubleSide; add(e, m, s * (w / 2 - 0.55)).rotation.y = Math.PI / 2; } }
  return G;
}
// mái vòm pin mặt trời có gân đồng, trục dọc x
export function solarRoof(w, d, h) {
  const G = new THREE.Group(), N = 24, pos = [], uv = [], col = [], idx = [], P = (i, o = 0) => { const a = (Math.PI * i) / N; return [-Math.cos(a) * (d / 2 + o), Math.sin(a) ** 0.9 * h + o]; };
  for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { const [z, y] = P(i); pos.push((s * w) / 2, y, z); uv.push((s * w) / 4.8, ((i / N) * (d + h)) / 2.4); col.push(1, 1, 1); if (i < N && s < 0) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(idx); g.computeVertexNormals();
  const sol = kmat('solar'); sol.side = THREE.DoubleSide; const add = (geo, m) => { geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; }; add(g, sol);
  const n = Math.max(3, Math.round(w / 5)); for (let k = 0; k <= n; k++) { const x = -w / 2 + (w * k) / n, c = new THREE.CatmullRomCurve3(Array.from({ length: N + 1 }, (_, i) => { const [z, y] = P(i, 0.05); return new THREE.Vector3(x, y, z); })); add(new THREE.TubeGeometry(c, 40, 0.2, 8), kmat('bronze')); }
  for (const s of [-1, 1]) { const sh = new THREE.Shape(); for (let i = 0; i <= N; i++) { const [z, y] = P(i, -0.1); i ? sh.lineTo(z, y) : sh.moveTo(z, y); } const m = kmat('cream'); m.side = THREE.DoubleSide; const e = add(new THREE.ShapeGeometry(sh), m); e.rotation.y = Math.PI / 2; e.position.x = s * (w / 2 - 0.1); const b = add(new THREE.CylinderGeometry(0.16, 0.16, w + 0.3, 10).rotateZ(Math.PI / 2), kmat('gold')); b.position.z = (s * d) / 2; }
  return G;
}

const tints = new Map();
const tinted = (m, c) => { if (!c) return m; const k = m.name + c; if (!tints.has(k)) { const t = m.clone(); const g = c[0] === '!'; t.onBeforeCompile = g ? grayLeaf : m.onBeforeCompile; t.color.set(g ? c.slice(1) : c); tints.set(k, t); } return tints.get(k); };
export function put(name, parent, x = 0, y = 0, z = 0, ry = 0, s = 1, tint) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  if (arch2() && archHas(name)) { g.userData.arch = { name, tint }; if (parent) parent.add(g); return g; } // kiến trúc mới: chỉ để lại nhãn, flushKit gom vào ARCH
  for (const [geo, m] of KIT.get(name)) { const o = new THREE.Mesh(geo, m.name === 'leaf' ? tinted(m, tint) : m.name === 'paint' && tint ? kmat('paint', tint) : m); o.castShadow = o.receiveShadow = true; o.userData.kit = true; g.add(o); }
  if (parent) parent.add(g); return g;
}
// cây: loại cũ → mô hình mới + sắc lá
const TREES = { green: ['tree0'], green2: ['tree1'], round: ['tree2'], teal: ['tree1', '#d2f0dc'], teal2: ['tree0', '#dcf2d0'], olive: ['tree2', '#f6efb4'], autumn: ['tree0', '!#f09a3e'], cherry: ['tree2', '!#ff9cc0'], fir: ['tree1', '#b2dcb8'], fir2: ['tree0', '#c0e2c4'], palm: ['palm0'], palm2: ['palm1'] };
export function kitTree(kind, s = 1, rnd = Math.random) { if (env2()) { rnd(); const g = new THREE.Group(), o = new THREE.Mesh(tagged('tree:' + kind, envGeo(ENVT[kind] || 'tron0')), envMat()); o.castShadow = o.receiveShadow = true; o.userData.kit = true; g.add(o); g.scale.setScalar(s); return g; } const [n, c] = TREES[kind === 'palm' && rnd() < 0.5 ? 'palm2' : kind] || TREES.round; return put(n, null, 0, 0, 0, 0, s, c); }
export const treeParts = (kind) => { if (env2()) return [[tagged('tree:' + kind, envGeo(ENVT[kind] || 'tron0')), envMat()]]; const [n, c] = TREES[kind]; return KIT.get(n).map(([g, m]) => [g, m.name === 'leaf' ? tinted(m, c) : m]); };

export const ARCH = { set: null }; // map.js gán kho mô-đun kiến trúc mới
export function flushKit(root, chunked) {
  root.updateMatrixWorld(true); if (ARCH.set) root.traverse((o) => { const a = o.userData.arch; if (a) { ARCH.set.add(a.name, o.matrixWorld.clone(), { tint: a.tint }); o.userData.arch = null; } }); const by = new Map(), rm = [];
  root.traverse((o) => { if (!o.userData.kit) return; const k = o.geometry.uuid + o.material.uuid; if (!by.has(k)) by.set(k, [o.geometry, o.material, []]); by.get(k)[2].push(o.matrixWorld.clone()); rm.push(o); });
  rm.forEach((o) => o.parent.remove(o));
  for (const [g, m, l] of by.values()) chunked(root, g, m, l, true);
}

export const grain = (m) => m; // khối một màu để mịn như nhựa

// mặt đất: màu đỉnh phẳng, mảng cỏ hai sắc mềm; đường lát phiến bo tròn, viền sáng theo khoảng cách tới mép đường (aRoad, mét)
export function groundMat() {
  if (env2()) return groundMat2(SNOW, arch2());
  const m = tiny() ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = (h) => { snowOn(h, '0.94 - 0.5 * smoothstep(0.35, -0.25, vRoad)'); // lối đi: tuyết mỏng, vẫn thấy phiến lát
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRoad; varying float vRoad; varying vec3 vGw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad; vGw = position;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRoad; varying vec3 vGw;').replace('#include <color_fragment>', `#include <color_fragment>
      { float pa = sin(vGw.x * 0.31 + sin(vGw.z * 0.23) * 1.7) * sin(vGw.z * 0.27 + sin(vGw.x * 0.19) * 1.9); diffuseColor.rgb *= 0.96 + 0.07 * smoothstep(-0.12, 0.12, pa);
        vec2 q = vGw.xz / 1.55; float aa = fwidth(q.x) + fwidth(q.y) + 0.02;
        if (vRoad < 0.4) { float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 id = vec2(floor(q.x), row), f = abs(fract(q) - 0.5) - 0.23; float e = length(max(f, 0.0)) - 0.2;
          float tone = fract(sin(dot(id, vec2(12.7, 78.2))) * 437.5); vec3 slab = mix(vec3(0.93, 0.80, 0.62), vec3(1.0, 0.90, 0.74), tone), pv = mix(slab, vec3(0.80, 0.64, 0.47), smoothstep(0.0, aa, e) * (1.0 - smoothstep(0.25, 0.9, aa)));
          pv = mix(pv, vec3(1.0, 0.95, 0.84), smoothstep(-0.42, -0.34, vRoad)); float w = smoothstep(0.06, -0.06, vRoad); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.84, smoothstep(0.35, 0.0, vRoad)), pv, w); } }`);
  };
  return m;
}
// gắn aRoad cho mặt đất phẳng: paths = [[x0,z0,x1,z1,rộng]…], rects = [[x0,z0,x1,z1]…], discs = [[x,z,r]…]
export function roadAttr(geo, { paths = [], rects = [], discs = [] }) {
  const P = geo.attributes.position, R = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); let d = 9;
    for (const [a, b, c, e, w] of paths) { const dx = c - a, dz = e - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - a - dx * t, z - b - dz * t) - w / 2); }
    for (const [a, b, c, e] of rects) { const qx = Math.max(a - x, x - c), qz = Math.max(b - z, z - e); d = Math.min(d, Math.max(qx, qz)); }
    for (const [a, b, r] of discs) d = Math.min(d, Math.hypot(x - a, z - b) - r);
    R[i] = d; }
  geo.setAttribute('aRoad', new THREE.BufferAttribute(R, 1)); return geo;
}
// rùa đồng: vành mai quanh đảo, đầu hướng đông, bốn chèo
// vịnh đá vôi quanh đảo: [mô hình, x, z, xoay, cỡ, bán kính bãi cạn] – toàn bộ ở ngoài biển, không vướng lối đi
export const KARST = [['karst0', -158, -48, 0.4, 1.25, 11], ['karst2', -132, -72, 2, 1, 6], ['karst1', -178, 6, 1.2, 1.35, 13], ['karst2', -146, 96, 4, 1.2, 7], ['karst1', -104, 122, 2.6, 1, 10],
  ['terrace', 2, 150, 0.6, 1.1, 14], ['karst2', 74, 146, 1, 1.1, 7], ['karst0', 112, 158, 3.4, 1.1, 10], ['karst1', -84, -128, 5, 1.1, 11], ['karst0', -22, -152, 2.2, 1.2, 10], ['karst2', 22, -132, 3, 0.9, 5], ['karst1', 176, 22, 0.3, 1.2, 12], ['karst2', 160, -24, 5, 1.1, 7]];
export function buildBay(root) { for (const [n, x, z, ry, s] of KARST) put(n, root, x, -0.85, z, ry, s); }
// uLit: số tấm mai sáng (thắp từ sát đầu rùa lan về hai bên); uOpen: độ mở mắt 0–1
const TU = { uLit: { value: 0 }, uNight: { value: 0 }, uT: { value: 0 }, uFlash: { value: 0 }, uOpen: { value: 0 } };
const glsl = (m, decl, at, code) => { m.onBeforeCompile = (h) => { Object.assign(h.uniforms, TU); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + decl).replace(at, at + '\n' + code); }; };
export function buildTurtle(root, dyn) {
  for (const n of ['ring', 'flipA', 'flipB', 'flipC', 'flipD']) put(n, root);
  glsl(mats.get('ring'), 'uniform float uLit, uNight, uT, uFlash;', '#include <emissivemap_fragment>', `{ float pl = floor(vMapUv.x * 2.0 + 0.001), rank = pl < 18.0 ? 2.0 * (17.0 - pl) + 1.0 : 2.0 * (pl - 18.0);
    if (rank < uLit) { vec3 tc = sampledDiffuseColor.rgb; float cop = smoothstep(0.05, 0.22, tc.r - tc.g) * smoothstep(0.12, 0.35, tc.r);
      float wave = 0.75 + 0.25 * sin(uT * 1.6 - rank * 0.35), fl = rank > uLit - 1.5 ? uFlash * (0.6 + 0.4 * sin(uT * 9.0)) : 0.0;
      totalEmissiveRadiance += vec3(1.0, 0.62, 0.20) * (cop * (0.55 + 0.75 * uNight) * wave + fl * (0.25 + cop)); } }`);
  glsl(mats.get('eye'), 'uniform float uOpen;', '#include <color_fragment>', `{ float ly = abs(vMapUv.y - 0.5) * 2.0; if (ly >= uOpen * 1.05) diffuseColor.rgb = mix(vec3(0.03, 0.06, 0.05), vec3(0.13, 0.25, 0.18), smoothstep(0.0, 0.07, ly - uOpen * 1.05)); }`);
  // đầu rùa động đậy: thở, chớp mắt, nhìn theo em khi đã tỉnh – không gộp với cảnh tĩnh
  const YAW = Math.PI + 0.3, neck = new THREE.Group(); neck.position.set(137, 0, -25); neck.rotation.y = YAW; dyn.add(neck); const head = put('head', neck, -106); // cổ vòng dưới nước, mặt ngoái nhìn vào đảo
  let stage = 0, blink = 3;
  return { spot: [86, -15], set(n, st) { TU.uLit.value = n; stage = st; }, flash() { TU.uFlash.value = 1; },
    update(dt, T, p) {
      TU.uT.value = T % 1000; TU.uFlash.value = Math.max(0, TU.uFlash.value - dt / 6); const k = Math.min(1, dt * 1.5);
      blink -= dt; if (blink < -0.16) blink = 2.5 + Math.random() * 4;
      const open = [0, 0, 0.42, 0.8, 0.95][stage], to = blink < 0 ? 0 : open; TU.uOpen.value += (to - TU.uOpen.value) * Math.min(1, dt * (blink < 0 ? 30 : 9));
      neck.position.y += ((stage < 2 ? -5.4 : stage < 4 ? -4.2 : -3.4) + Math.sin(T * (stage < 2 ? 0.7 : 1.1)) * 0.3 - neck.position.y) * k;
      const yaw = YAW + (stage < 2 ? 0 : Math.max(-0.2, Math.min(0.2, (p.z + 15) * 0.006))); neck.rotation.y += (yaw - neck.rotation.y) * k * 0.6;
    } };
}
