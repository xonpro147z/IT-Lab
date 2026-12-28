// Môi trường mới, phần bố cục: khu nào trồng cây gì, đạo cụ đặt ở đâu, cỏ hoa mọc chỗ nào, bướm chim đom đóm.
// Mọi vị trí tính từ hạt giống cố định nên các máy thấy giống nhau, không gửi gì qua mạng.
import * as THREE from 'three';
import { LIGHT2 } from './light2.js';
import { TAME, env2, createEnvBatch, envMat, WIND, GLOW, setSun } from './envkit.js';
import { fall } from './seasons.js';
import { SNOW } from './isle.js';

const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const segD = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t); };

// ---------- loài cây theo khu: [tên, số biến thể, trọng số, cỡ] ----------
const SP = { phuong: 2, banglang: 2, bang: 2, dua: 3, thong: 2, dao: 2, tron: 3, anqua: 3, nho: 2 }, SIZE = { phuong: 0.92, banglang: 0.95, bang: 0.9, dua: 0.92, thong: 0.92, dao: 0.98, tron: 0.92, anqua: 1.12, nho: 1.12 };
const MIX = {
  plaza: { dao: 0.3, tron: 0.22, nho: 0.26, banglang: 0.22 }, road: { phuong: 0.62, banglang: 0.38 }, school: { phuong: 0.36, banglang: 0.26, bang: 0.28, nho: 0.1 }, farm: { anqua: 0.68, tron: 0.22, nho: 0.1 },
  fun: { dao: 0.34, banglang: 0.28, nho: 0.2, tron: 0.18 }, study: { bang: 0.4, tron: 0.35, dao: 0.25 }, hill: { thong: 0.72, tron: 0.28 }, slope: { tron: 0.5, thong: 0.3, bang: 0.2 }, wild: { tron: 0.56, bang: 0.2, nho: 0.14, banglang: 0.1 }, home: { anqua: 0.4, tron: 0.34, dao: 0.26 },
};
export function zoneAt(x, z, y = 0) {
  if (x > 78 && z < -78) return 'school'; if (x > 112) return 'home'; const r = Math.hypot(x, z);
  if (segD(x, z, 26, -26, 66, -66) < 13) return 'road'; if (y > 4.2) return 'hill'; if (y > 1.8) return 'slope';
  if (Math.hypot(x - 60, z - 4) < 32 || Math.hypot(x - 38, z - 60) < 30) return 'farm'; if (r < 17 || (Math.abs(x) < 9 && z > 0 && z < 40)) return 'plaza';
  if (Math.hypot(x + 20, z + 15) < 17) return 'study'; if (Math.hypot(x + 52, z + 44) < 20 || Math.hypot(x, z + 60) < 22 || Math.hypot(x + 31, z - 11) < 14 || Math.hypot(x + 13, z - 33) < 14) return 'fun'; return 'wild';
}
const chooseBy = (mix, u) => { for (const k in mix) if ((u -= mix[k]) <= 0) return k; return Object.keys(mix)[0]; };
const TINT = (h, amt = 0.1) => { const c = new THREE.Color(); return c.setRGB(1 + (h - 0.5) * amt * 1.6, 1 + (hash(h * 91, 3) - 0.5) * amt, 1 - (h - 0.5) * amt * 1.6); };

// ---------- nơi nhận cây từ scenery.js / map.js / school.js: nhãn cũ + vị trí → loài mới ----------
let F = null; // { big: kho cây lớn và đạo cụ, small: hoa, sỏi, nấm…}
export const forest = () => F || (F = { big: createEnvBatch(envMat()), small: createEnvBatch(envMat(), { cast: false }), trees: [], spots: [] });
const mq = new THREE.Quaternion(), mp = new THREE.Vector3(), mv = new THREE.Vector3(), me = new THREE.Euler();
export function plantEnv(tag, list) {
  const f = forest(), kind = tag.split(':')[1];
  for (const m of list) {
    m.decompose(mp, mq, mv); const { x, y, z } = mp, h = hash(x, z), h2 = hash(x, z, 1), h3 = hash(x, z, 2);
    if (tag.startsWith('prop:')) { me.setFromQuaternion(mq, 'YXZ'); f.big.add(kind, new THREE.Matrix4().compose(mp, mq, kind === 'bench' ? mv.multiply(new THREE.Vector3(1, 1.1, 1)) : mv), null, kind === 'lamp' ? 0 : 90); f.spots.push([x, z, kind === 'lamp' ? 0.5 : 1.1, 0]); continue; }
    if (tag === 'tree:bush') { const v = zoneAt(x, z, y) === 'hill' ? (h < 0.5 ? 3 : 0) : [0, 1, 2, 0, 3][Math.floor(h * 5)], s = mv.x * (0.85 + h2 * 0.35); f.big.add('bui' + v, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), mq.setFromAxisAngle(UP, h3 * 6.28), mv.set(s, s * (0.9 + h * 0.25), s)), TINT(h2, 0.12), 80); f.spots.push([x, z, 1.1 * s, 0.25, 0]); continue; }
    const sp = tag.startsWith('one:') ? kind : /palm/.test(kind) ? 'dua' : /^fir/.test(kind) && y > 1.8 ? 'thong' : kind === 'autumn' ? 'phuong' : chooseBy(MIX[zoneAt(x, z, y)], h), v = Math.floor(h2 * SP[sp]), s = SIZE[sp] * mv.x * (0.9 + h3 * 0.2);
    me.set((hash(x, z, 4) - 0.5) * 0.09, h3 * 6.28, (hash(x, z, 5) - 0.5) * 0.09); f.big.add(sp + v, new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.03, z), mq.setFromEuler(me), mv.set(s, s * (0.92 + h * 0.18), s)), TINT(h2)); f.trees.push([x, y, z, sp, s]);
    f.spots.push([x, z, (sp === 'dua' ? 0.8 : 1.9) * s, sp === 'dua' ? 0.15 : 0.9, sp === 'phuong' ? 1 : sp === 'dao' || sp === 'banglang' ? 0.7 : 0]);
  }
}
const UP = new THREE.Vector3(0, 1, 0);

// ---------- đạo cụ: đặt lúc dựng đảo (có vật cản nên phải trước hệ thống tìm đường) ----------
export function placeProps(W, { lanes, ring = 0, seat, area, discs = [], rects = [] }) {
  const f = forest(), h = (x, z) => (area === 'main' && W.hAt ? W.hAt(x, z) : 0), taken = [];
  const free = (x, z, r) => !discs.some(([a, b, q]) => Math.hypot(x - a, z - b) < q + r) && !rects.some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r) && lanes.every((L) => segD(x, z, L[0], L[1], L[2], L[3]) > L[4] / 2 + r * 0.6 + 0.35) && (!ring || Math.abs(Math.hypot(x, z) - ring) > 3 + r) && (!W.river || area !== 'main' || W.river.riverY(x, z)[0] > 3 + r)
    && !W.colliders.some((c) => c.y0 === undefined && Math.hypot(c.x - x, c.z - z) < c.r + r + 0.5) && !W.triggers.some((t) => t.x !== undefined && Math.hypot(t.x - x, t.z - z) < Math.min(3.4, t.r || 1.5) + r) && !taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r + 0.4);
  const put = (name, x, z, ry, r, { block = r > 0.3, s = 1, far = 90, col, sit } = {}) => {
    if (!free(x, z, r)) return false; taken.push([x, z, r]); f.big.add(name, new THREE.Matrix4().compose(new THREE.Vector3(x, h(x, z) - 0.02, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(s, s, s)), col || TINT(hash(x, z), 0.06), far); f.spots.push([x, z, r * 0.95, 0]);
    if (block) W.colliders.push({ x, z, r: r * 0.72 }); if (sit) for (const o of [-0.5, 0.5]) seat(x + Math.cos(ry) * o, z - Math.sin(ry) * o, 0.62, ry, 'bench'); return true; };
  // dọc đường: ghế, chậu hoa, thùng rác, ô cây xén, bụi hoa xen kẽ, hai bên khác nhịp
  const RUN = ['hedge', 'bench_wood', 'pot', 'hedge', 'planter', 'bin', 'hedge', 'pot'];
  lanes.forEach(([x0, z0, x1, z1, w], li) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, along = Math.atan2(-uz, ux); if (L < 12) return; let k = li * 3;
    for (let t = 5; t < L - 4; t += 4.6) for (const sd of [-1, 1]) { const name = RUN[k++ % RUN.length], big = name === 'planter', o = w / 2 + (big ? 1.7 : name === 'bench_wood' ? 1.25 : 0.95), x = x0 + ux * t - uz * o * sd, z = z0 + uz * t + ux * o * sd; if (Math.hypot(x, z) < 10 && area === 'main') continue;
      if (name === 'bench_wood') put(name, x, z, along + (sd > 0 ? Math.PI : 0), 1.05, { sit: true }); else if (name === 'hedge') put(name, x, z, along, 1.02, { s: 0.92 }); else put(name, x, z, hash(x, z) * 6, big ? 0.95 : 0.45); } });
  if (area === 'main') {
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + 0.13; put(i % 4 ? 'planter' : 'pot', Math.cos(a) * 9.4, Math.sin(a) * 9.4, a, i % 4 ? 0.95 : 0.45, { s: 1.05 }); } // vành bồn hoa quanh quảng trường
    // cây điểm nhấn và bồn bụi hoa quanh quảng trường: lớp gần – giữa – xa cho mọi góc nhìn
    const tree = (sp, x, z, s) => { if (!free(x, z, 1.5) || (W.hAt && Math.abs(W.hAt(x, z)) > 0.6)) return; taken.push([x, z, 1.5]); plantEnv('one:' + sp, [new THREE.Matrix4().compose(new THREE.Vector3(x, h(x, z), z), new THREE.Quaternion(), new THREE.Vector3(s, s, s))]); W.colliders.push({ x, z, r: 0.55 }); };
    for (let i = 0; i < 40; i++) { const a = i * 2.399, r = 13.5 + (i % 5) * 2.6; tree(['phuong', 'banglang', 'dao', 'nho', 'tron'][i % 5], Math.cos(a) * r, Math.sin(a) * r, 0.86 + hash(i, 3) * 0.2); }
    for (let i = 0; i < 90; i++) { const a = i * 2.399 + 0.8, r = 10.5 + (i % 9) * 2.3, x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z, 0.9)) { taken.push([x, z, 0.8]); plantEnv('tree:bush', [new THREE.Matrix4().compose(new THREE.Vector3(x, h(x, z), z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))]); } }
    for (const [x, z, ry] of [[4.3, 11.6, 0.4], [-4.4, -9.6, 2.6], [24, 3.8, 1.2], [-24, 5.4, -1]]) put('sign', x, z, ry, 0.6); for (const [x, z, ry] of [[-6.4, 13.4, 0.35], [40, -34, -0.8]]) put('board', x, z, ry, 1.15);
    for (const [x, z, ry] of [[-6, 28.5, 1.57], [46, 6, 0], [-46, -36, 0.8]]) put('bikerack', x, z, ry, 1.3); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; put('bollard', Math.cos(a) * (ring + 3.4), Math.sin(a) * (ring + 3.4), 0, 0.22); }
    for (const [cx, cz] of [[66, -14], [-20, -4]]) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; put('techcrate', cx + Math.cos(a) * 9.4, cz + Math.sin(a) * 9.4, a * 2, 0.62, { s: 0.85 + hash(i, cx) * 0.3 }); }
  } else for (const [x, z, ry] of [[97, -112, 0.8], [112, -100, -2.2], [116, -163.5, 0], [160, -163.5, 0], [104, -160, 1.57]]) { put('board', x, z, ry, 1.15); put('sign', x + 3, z + 2, ry, 0.6); put('bin', x - 2.4, z, ry, 0.55); put('bikerack', x + 5, z - 1, ry, 1.3); }
}

// ---------- đá lớn, vách: thay đá khối cũ ----------
export function envRock(m, hill) { const f = forest(); m.decompose(mp, mq, mv); const h = hash(mp.x, mp.z), s = (mv.x + mv.y + mv.z) / 3; me.setFromQuaternion(mq, 'YXZ');
  const big = s > 1.25 && hill, name = big ? 'cliff' : ['rock0', 'rock1', 'rock2', 'rock3'][Math.floor(h * 4)], k = big ? 0.55 * s : s * 0.92; f.big.add(name, new THREE.Matrix4().compose(new THREE.Vector3(mp.x, mp.y - s * 0.28, mp.z), mq.setFromAxisAngle(UP, me.y), mv.set(k, k * (0.85 + h * 0.3), k)), TINT(h, 0.08), big ? 0 : 100); f.spots.push([mp.x, mp.z, s * 1.2, 0.1, 0]); }

// ---------- bản đồ mặt đất: nhìn thẳng từ trên xuống một lần lúc vào đảo để biết chỗ nào trống ----------
function mask(renderer, scene, box, hAt, skip) {
  const N = 512, S = box.s, rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: true }), cam = new THREE.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 1, 130); cam.position.set(box.x, 70, box.z); cam.up.set(0, 0, -1); cam.lookAt(box.x, 0, box.z); cam.layers.set(6);
  const hm = new THREE.DataTexture(new Uint16Array(256 * 256), 256, 256, THREE.RedFormat, THREE.HalfFloatType); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) hm.image.data[j * 256 + i] = THREE.DataUtils.toHalfFloat(hAt(box.x + ((i + 0.5) / 256 - 0.5) * S, box.z + ((j + 0.5) / 256 - 0.5) * S)); hm.minFilter = hm.magFilter = THREE.LinearFilter; hm.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uH: { value: hm }, uB: { value: new THREE.Vector3(box.x, box.z, S) } }, vertexShader: `#include <common>
#include <batching_pars_vertex>
varying vec3 vP; void main() { vec4 p = vec4(position, 1.0);
#include <batching_vertex>
#ifdef USE_BATCHING
p = batchingMatrix * p;
#endif
#ifdef USE_INSTANCING
p = instanceMatrix * p;
#endif
p = modelMatrix * p; vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`, fragmentShader: `uniform sampler2D uH; uniform vec3 uB; varying vec3 vP; void main() { float y = vP.y - texture2D(uH, (vP.xz - uB.xy) / uB.z + 0.5).r; if (y > 2.3 || y < 0.012) discard; gl_FragColor = vec4(1.0); }` });
  const old = [], v = new THREE.Vector3(); scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || skip(o)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!o.isInstancedMesh && !o.isBatchedMesh && g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > 170) return; const m = [].concat(o.material)[0]; if (!m || !m.visible || m.blending === THREE.AdditiveBlending || (m.transparent && m.opacity < 0.5)) return; old.push([o, o.layers.mask, o.frustumCulled]); o.layers.enable(6); o.frustumCulled = false; });
  const a = [renderer.getRenderTarget(), scene.background, scene.overrideMaterial, renderer.shadowMap.enabled, scene.fog, new THREE.Color(), renderer.getClearAlpha()]; renderer.getClearColor(a[5]); scene.background = null; scene.fog = null; scene.overrideMaterial = mat; renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear();
  const px = new Uint8Array(N * N * 4); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); renderer.setRenderTarget(a[0]); scene.background = a[1]; scene.overrideMaterial = a[2]; renderer.shadowMap.enabled = a[3]; scene.fog = a[4]; renderer.setClearColor(a[5], a[6]); for (const [o, m, c] of old) { o.layers.mask = m; o.frustumCulled = c; } rt.dispose(); mat.dispose();
  return { px, N, hm, at: (x, z) => { const i = Math.round(((x - box.x) / S + 0.5) * N - 0.5), j = Math.round((0.5 - (z - box.z) / S) * N - 0.5); return i < 0 || j < 0 || i >= N || j >= N ? 1 : px[(j * N + i) * 4] > 100 ? 1 : 0; } };
}

// ---------- dựng phần nhìn: bản đồ, cỏ, hoa, chi tiết nhỏ, sinh vật ----------
function petalTex() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 13, 7, 0.7, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); return t; }
const FLW = ['hoa0', 'hoa1', 'hoa2', 'hoa3'];
export function finishEnv(W, { renderer, scene, snow, beach, R, avoid = [] }) {
  if (!env2()) return null;
  const f = forest(), low = !!globalThis.THL_LOW, grounds = W.grounds || [], isGround = (o) => grounds.some((g) => g.mesh === o) || avoid.includes(o); scene.updateMatrixWorld(true);
  const lists = []; let seed = 0; const rnd = () => hash(++seed * 0.713, 5.1, 3);
  for (const g of grounds) {
    const b = g.box, M = mask(renderer, scene, b, g.hAt, isGround), near = new Float32Array(M.N * M.N), N = M.N, cell = b.s / N;
    // chừa chỗ: vật cản, ghế, điểm tương tác, lối vào
    const hole = (x, z, r) => { const i0 = Math.floor(((x - r - b.x) / b.s + 0.5) * N), i1 = Math.ceil(((x + r - b.x) / b.s + 0.5) * N), j0 = Math.floor(((z - r - b.z) / b.s + 0.5) * N), j1 = Math.ceil(((z + r - b.z) / b.s + 0.5) * N); for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) if (Math.hypot((i + 0.5) * cell - b.s / 2 + b.x - x, (j + 0.5) * cell - b.s / 2 + b.z - z) < r) near[j * N + i] = 1; };
    for (const t of W.triggers) if (t.x !== undefined) hole(t.x, t.z, Math.min(2.2, t.r || 1.5) * 0.8); for (const s of W.seats) hole(s.x, s.z, 0.8);
    const D = new Uint8Array(N * N * 4), road = g.road, inside = g.inside, wx = (i) => ((i + 0.5) / N - 0.5) * b.s + b.x, wz = (j) => ((j + 0.5) / N - 0.5) * b.s + b.z, dens = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = wx(i), z = wz(j), k = j * N + i, blk = M.px[((N - 1 - j) * N + i) * 4] > 100 || near[k]; const rd = road(x, z); dens[k] = blk || !inside(x, z) || g.bare(x, z) ? 0 : ss(0.12, 0.5, rd) * (rd < 1.5 ? 1 : 0.86); D[k * 4] = 255; D[k * 4 + 3] = 0; }
    // cỏ thưa dần sát vật: làm mềm một ô
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; D[k * 4 + 3] = !dens[k - 1] || !dens[k + 1] || !dens[k - N] || !dens[k + N] ? 90 * dens[k] : 255 * Math.min(dens[k], (dens[k - 1] + dens[k + 1] + dens[k - N] + dens[k + N]) / 4 + 0.35); }
    for (const [x, z, r, lit = 0, hue = 0] of f.spots) { if (Math.abs(x - b.x) > b.s / 2 || Math.abs(z - b.z) > b.s / 2) continue; const rr = r * 2.3, q = Math.ceil(rr / cell), ci = Math.floor(((x - b.x) / b.s + 0.5) * N), cj = Math.floor(((z - b.z) / b.s + 0.5) * N);
      for (let j = Math.max(0, cj - q); j <= Math.min(N - 1, cj + q); j++) for (let i = Math.max(0, ci - q); i <= Math.min(N - 1, ci + q); i++) { const d = Math.hypot(wx(i) - x, wz(j) - z) / rr; if (d >= 1) continue; const k = (j * N + i) * 4, a = (1 - d) ** 2; D[k] = Math.max(70, D[k] * (1 - 0.5 * a)); const l = 255 * lit * (1 - d) ** 0.7 * (0.55 + 0.45 * hash(i, j)); if (l > D[k + 1]) { D[k + 1] = l; D[k + 2] = 255 * hue; } if (d < 0.14) D[k + 3] = 0; } }
    const tx = new THREE.DataTexture(D, N, N); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; g.map = tx; g.hm = M.hm; g.dens = (x, z) => { const i = Math.floor(((x - b.x) / b.s + 0.5) * N), j = Math.floor(((z - b.z) / b.s + 0.5) * N); return i < 0 || j < 0 || i >= N || j >= N ? 0 : D[(j * N + i) * 4 + 3] / 255; };
    const U = g.mesh.material.userData.U; U.uInfo.value = tx; U.uBox.value.set(b.x, b.z, b.s); lists.push(g);
    // hoa, nấm, sỏi, cành khô, vỏ sò: chỉ đặt chỗ trống thật
    const put = (name, x, z, s, far, tint = 0.08) => f.small.add(name, new THREE.Matrix4().compose(new THREE.Vector3(x, g.hAt(x, z) - 0.02, z), new THREE.Quaternion().setFromAxisAngle(UP, rnd() * 6.28), new THREE.Vector3(s, s * (0.85 + rnd() * 0.3), s)), TINT(rnd(), tint), far);
    const Q = low ? 0.4 : 1, area = b.s * b.s; let nf = 0;
    for (let i = 0; i < area * 0.55 && nf < 1500 * Q; i++) { const x = b.x + (rnd() - 0.5) * b.s, z = b.z + (rnd() - 0.5) * b.s; if (g.dens(x, z) < 0.5) continue; const rd = road(x, z), bed = Math.sin(x * 0.17 + 2) * Math.sin(z * 0.15 - 1) + 0.5 * Math.sin(x * 0.41 + z * 0.33), edge = rd < 1.9; if (bed < (edge ? 0.15 : 0.62)) continue; nf++; put(FLW[Math.floor((Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05) * 0.5 + 0.5) * 3.99 + (rnd() < 0.18 ? 1 : 0)) % 4], x, z, 0.95 + rnd() * 0.5, 62); }
    for (const [x, , z, sp, s] of f.trees) { if (Math.abs(x - b.x) > b.s / 2 || Math.abs(z - b.z) > b.s / 2) continue; const n = low ? 1 : 2; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = (0.75 + rnd() * 1.9) * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (g.dens(px, pz) < 0.3) continue; const u = rnd(); put(sp === 'thong' || sp === 'bang' ? (u < 0.4 ? 'mushroom' : u < 0.7 ? 'twig' : 'pebbles') : u < 0.22 ? 'mushroom' : u < 0.42 ? 'twig' : u < 0.62 ? 'pebbles' : u < 0.9 ? 'bui3' : 'stump', px, pz, u >= 0.62 && u < 0.9 ? 0.6 + rnd() * 0.3 : 0.9 + rnd() * 0.5, 26); } }
    if (g.sandy) for (let i = 0; i < 900 * Q; i++) { const x = b.x + (rnd() - 0.5) * b.s, z = b.z + (rnd() - 0.5) * b.s; if (!g.sandy(x, z) || M.at(x, z) || near[Math.floor(((z - b.z) / b.s + 0.5) * N) * N + Math.floor(((x - b.x) / b.s + 0.5) * N)]) continue; const u = rnd(); put(u < 0.4 ? 'shell' : u < 0.6 ? 'conch' : u < 0.8 ? 'starfish' : 'pebbles', x, z, 0.8 + rnd() * 0.6, 32); }
    if (W.river && g.main) for (let i = 0, n = 0; i < 1600 && n < 46; i++) { const x = -56 + rnd() * 24, z = 56 + rnd() * 34, d = W.river.riverY(x, z)[0]; if (d < 2 || d > 3.6) continue; n++; f.big.add('khomho' + (n % 2), new THREE.Matrix4().compose(new THREE.Vector3(x, g.hAt(x, z) - 0.05, z), new THREE.Quaternion().setFromAxisAngle(UP, rnd() * 6), new THREE.Vector3(1, 0.9 + rnd() * 0.4, 1)), null, 70); }
  }
  if (W.arch) for (const b of [f.big, f.small]) { const keep = b.list.filter((o) => !/^(phuong|banglang|bang|dua|thong|dao|tron|anqua|nho|bui|hoa|cum|rock)\d/.test(o.name) || !W.arch.covers(o.m.elements[12], o.m.elements[14])); b.list.length = 0; b.list.push(...keep); } // cây, hoa không mọc trong nhà
  f.big.build(scene); if (f.small.count) f.small.build(scene);
  const grass = makeGrass(scene, low ? 3200 : 9500), life = makeLife(scene, low);
  const drift = low ? null : fall(scene, 90, { box: 46, h: 12, size: 0.2, maxPx: 8, speed: 0.55, sway: 1.5, opacity: 0.9, colors: ['#ff8fb4', '#ffb4cf', '#ff7a4a', '#9ccb55', '#e8c25a'], map: petalTex() });
  let cur = null, det = 1; const pick = (p) => lists.find((g) => g.inside(p.x, p.z)) || cur || lists[0];
  return { big: f.big, small: f.small, grounds: lists, detail(d) { det = d; grass.set(d); life.set(d > 0.5); },
    update(dt, t, eye, focus, st, sunDir) { WIND.t.value = t % 3600; if (sunDir) setSun(sunDir); const g = pick(focus); if (g !== cur) { cur = g; grass.ground(g); } grass.at(focus); const on = low ? 0.8 : det > 0.9 ? 1.2 : det > 0.7 ? 1 : 0.7; f.big.update(eye, on); f.small.count && f.small.update(eye, on); life.update(t, focus, st.night, st.rain); GLOW.value = st.night; if (drift) drift(dt, t, focus.x, focus.z, renderer.getPixelRatio()); } };
}

// ---------- cỏ: một lưới, mỗi khóm "cuộn vòng" quanh điểm nhìn trong shader nên đi đâu cũng có cỏ mà bộ nhớ không đổi ----------
function makeGrass(scene, n) {
  const P = [], K = [], I = [], blade = (a, x, z, h, w, b) => { const c = Math.cos(a), s = Math.sin(a), o = P.length / 3, f = (u, v, y) => P.push(x + c * u - s * v, y, z + s * u + c * v); f(-w, 0, 0); f(w, 0, 0); f(-w * 0.75, b * 0.35, h * 0.55); f(w * 0.75, b * 0.35, h * 0.55); f(0, b, h); K.push(0, 0, 0.55, 0.55, 1); I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); };
  blade(0.2, 0, 0, 0.46, 0.042, 0.15); blade(2.2, 0.09, 0.05, 0.36, 0.038, 0.17); blade(4.1, -0.08, 0.06, 0.4, 0.04, 0.2); blade(5.3, 0.02, -0.1, 0.28, 0.036, 0.14);
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setIndex(I);
  const S = new Float32Array(n * 4); for (let i = 0; i < n; i++) S.set([hash(i, 1), hash(i, 2), hash(i, 3), i % 5 < 3 ? 34 : 88], i * 4); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); geo.instanceCount = n;
  const U = { uC: { value: new THREE.Vector2() }, uInfo: { value: null }, uHm: { value: null }, uCol: { value: null }, uBox: { value: new THREE.Vector3(0, 0, 1) }, uW: WIND.t, uWk: WIND.k, uSnow: SNOW }, m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, name: 'co' });
  m.onBeforeCompile = (h) => { Object.assign(h.uniforms, U); h.vertexShader = `attribute vec4 aS; attribute float aK; uniform vec2 uC; uniform vec3 uBox; uniform sampler2D uInfo, uHm, uCol; uniform float uW, uWk, uSnow; varying vec3 vG;\n` + h.vertexShader.replace('#include <begin_vertex>', `vec3 transformed; { float S = aS.w; vec2 b = aS.xy * S, p = uC + mod(b - uC + S * 0.5, S) - S * 0.5, q = (p - uBox.xy) / uBox.z + 0.5; vec4 inf = texture2D(uInfo, q); float r = length(p - uC) / (S * 0.5), tall = 0.62 + 0.75 * smoothstep(-0.2, 0.8, sin(p.x * 0.31 + sin(p.y * 0.17)) * sin(p.y * 0.27 + 1.0)) + 0.35 * aS.z;
        float s = step(aS.z * 0.9 + 0.08, inf.a) * smoothstep(1.0, 0.78, r) * (S > 50.0 ? 1.45 * smoothstep(0.3, 0.42, r) : 1.0) * tall; float a = aS.z * 40.0; vec3 v = position * vec3(s, s, s); v.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * v.xz;
        float g = sin(uW * 1.5 + p.x * 0.32 + p.y * 0.21) * 0.6 + sin(uW * 2.7 + p.x * 0.9) * 0.22; v.xz += vec2(g, g * 0.55) * aK * aK * 0.17 * s * uWk; transformed = vec3(p.x, texture2D(uHm, q).r - 0.02, p.y) + v; vec3 c = texture2D(uCol, q).rgb; vG = c * mix(0.62, 1.42, aK) * mix(vec3(1.0), vec3(1.08, 1.03, 0.78), aK * (0.4 + 0.6 * fract(aS.z * 7.3))) * inf.r; ${LIGHT2 ? TAME('vG') : ''} vG = mix(vG, vec3(0.7, 0.84, 1.0), uSnow * (0.45 + 0.45 * aK)); }`);
    h.fragmentShader = 'varying vec3 vG;\n' + h.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vG;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  m.customProgramCacheKey = () => 'co'; const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.receiveShadow = true; o.name = 'co'; o.visible = false; scene.add(o);
  return { set(d) { geo.instanceCount = Math.max(300, Math.round(n * d)); }, at(p) { U.uC.value.set(p.x, p.z); }, ground(g) { o.visible = true; U.uInfo.value = g.map; U.uHm.value = g.hm; U.uCol.value = g.colTex; U.uBox.value.set(g.box.x, g.box.z, g.box.s); } };
}

// ---------- bướm và chim (cánh vỗ trong shader), đom đóm và bụi sáng ----------
function makeLife(scene, low) {
  const n = low ? 10 : 26, nb = low ? 4 : 9, geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.32, 0, 0, -0.3, -1, 0, 0.5, -0.8, 0, -0.5, 0, 0, 0.32, 0, 0, -0.3, 1, 0, 0.5, 0.8, 0, -0.5], 3)); geo.setIndex([0, 1, 2, 2, 1, 3, 4, 6, 5, 6, 7, 5]);
  const S = new Float32Array((n + nb) * 4), C = new Float32Array((n + nb) * 3), cs = ['#ff9ac0', '#ffd34d', '#7cc8ff', '#ffffff', '#ff8a4a', '#b893ff']; for (let i = 0; i < n + nb; i++) { S.set([hash(i, 7), hash(i, 8), hash(i, 9), i < n ? 0 : 1], i * 4); new THREE.Color(i < n ? cs[i % 6] : '#f7fbff').toArray(C, i * 3); }
  geo.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); geo.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3)); geo.instanceCount = n + nb;
  const U = { uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uA: { value: 1 }, uL: { value: 1 } };
  const wings = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 aS; attribute vec3 aC; uniform float uT, uA; uniform vec2 uC; varying vec3 vC; varying vec2 vU; void main() { float bird = aS.w, k = aS.z * 6.28, S = mix(44.0, 220.0, bird); vec2 b = aS.xy * S; float sp = mix(0.5, 0.12, bird), rr = mix(1.6 + aS.z * 2.0, 26.0 + aS.z * 20.0, bird), a = uT * sp * (0.7 + aS.x * 0.6) + k; vec2 c = b + vec2(cos(a), sin(a * mix(1.3, 1.0, bird))) * rr, p = uC + mod(c - uC + S * 0.5, S) - S * 0.5; float f = a + 1.57, flap = sin(uT * mix(13.0 + aS.y * 5.0, 5.0, bird) + k) * mix(1.05, 0.45, bird);
      vec3 v = position * mix(0.17, 0.95, bird); v = vec3(v.x * cos(flap), abs(v.x) * sin(flap), v.z * mix(1.0, 0.5, bird)); v.xz = mat2(sin(f), -cos(f), cos(f), sin(f)) * v.xz; float y = mix(0.9 + aS.y * 1.4 + sin(uT * 1.7 + k) * 0.35, 27.0 + aS.y * 12.0, bird); vC = aC; vU = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p.x + v.x, y + v.y, p.y + v.z, 1.0); if (uA < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`, fragmentShader: `uniform float uL; varying vec3 vC; varying vec2 vU; void main() { float e = smoothstep(1.05, 0.7, length(vU * vec2(1.0, 1.2))); gl_FragColor = vec4(mix(vC * 0.35, vC, e) * uL, 1.0);
#include <colorspace_fragment>
}` })); wings.frustumCulled = false; wings.name = 'bướm'; scene.add(wings);
  const m = low ? 30 : 80, pg = new THREE.BufferGeometry(), ps = new Float32Array(m * 3); for (let i = 0; i < m; i++) ps.set([hash(i, 11), hash(i, 12), hash(i, 13)], i * 3); pg.setAttribute('position', new THREE.BufferAttribute(ps, 3)); const V = { uT: U.uT, uC: U.uC, uN: { value: 0 } };
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: V, vertexShader: `uniform float uT, uN; uniform vec2 uC; varying float vA; void main() { float k = position.y * 40.0; vec2 b = position.xz * 40.0 + vec2(sin(uT * 0.5 + k), cos(uT * 0.4 + k * 1.3)) * 1.4, p = uC + mod(b - uC + 20.0, 40.0) - 20.0; vec4 mv = viewMatrix * vec4(p.x, 0.5 + position.y * 2.6 + sin(uT * 0.7 + k) * 0.4, p.y, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(mix(46.0, 130.0, uN) / -mv.z, mix(5.0, 14.0, uN)); vA = mix(0.16, pow(0.5 + 0.5 * sin(uT * 2.0 + k * 3.0), 2.0), uN) * smoothstep(20.0, 14.0, length(p - uC)) * smoothstep(1.0, 4.0, -mv.z); }`, fragmentShader: `uniform float uN; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(vec3(1.0, 0.95, 0.8), vec3(0.85, 1.0, 0.35), uN), pow(max(0.0, 1.0 - d), 1.6) * vA); }` })); pts.frustumCulled = false; pts.name = 'đom đóm'; scene.add(pts);
  let on = true; return { set(v) { on = v; wings.visible = pts.visible = v; }, update(t, c, night, rain) { U.uT.value = t % 3600; U.uC.value.set(c.x, c.z); U.uA.value = night < 0.4 && !rain ? 1 : 0; U.uL.value = 1 - night * 0.7; V.uN.value = night; if (on) pts.visible = !rain; } };
}
