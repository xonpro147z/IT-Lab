// Sự sống ở biển và bãi cát: san hô, rong, đàn cá, rùa, hải âu, cua, đồ bãi biển. Vị trí tính từ hạt giống cố định; chỉ để ngắm, không gửi gì qua mạng.
import * as THREE from 'three';
import { S, SEA, LOW, KIT, seaMat } from './sea2.js';
import { shoreAt, bedY } from './ocean2.js';

const O = new THREE.Object3D(), rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const inst = (scene, name, list, mat, cast = false) => { const m = new THREE.InstancedMesh(KIT.get(name), mat, list.length); list.forEach(([x, y, z, ry = 0, s = 1, rx = 0, rz = 0], i) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = cast; m.receiveShadow = cast; m.name = 'bien2 ' + name; m.computeBoundingSphere(); scene.add(m); return m; };
// gộp nhiều món tĩnh thành một lưới (một lượt vẽ)
export function merged(list) {
  let n = 0, k = 0; for (const [g] of list) { const G = KIT.get(g); n += G.attributes.position.count; k += G.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint32Array(k), v = new THREE.Vector3(), q = new THREE.Matrix3(); let a = 0, b = 0;
  for (const [name, x, y, z, ry = 0, s = 1, rx = 0, rz = 0] of list) { const G = KIT.get(name), p = G.attributes.position, nn = G.attributes.normal, c = G.attributes.color; O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(s); O.updateMatrix(); q.getNormalMatrix(O.matrix);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(O.matrix).toArray(P, (a + i) * 3); v.fromBufferAttribute(nn, i).applyMatrix3(q).normalize().toArray(N, (a + i) * 3); C[(a + i) * 3] = c.getX(i); C[(a + i) * 3 + 1] = c.getY(i); C[(a + i) * 3 + 2] = c.getZ(i); }
    for (let i = 0; i < G.index.count; i++) I[b + i] = G.index.getX(i) + a; a += p.count; b += G.index.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
let STILL = null; const still = () => STILL || (STILL = seaMat());

// ---------- đồ bãi biển: gọi lúc dựng đảo, thay khối đơn giản cũ ở đúng chỗ cũ ----------
export function beachSet(root, x, z, noUmb = false) {
  const L = []; for (let i = 0; i < 4; i++) { const ux = x - 2 + (i % 2) * 7, uz = z - 9 + i * 6; if (!noUmb) L.push(['umb' + i, ux, 0, uz, i]); L.push(['lounge' + (i % 2), ux + 1.4, 0, uz, Math.PI, 1], ['towel' + (i % 2), ux + 0.2, 0.02, uz + 2.3, 0.5 + i, 0.95]); }
  L.push(['castle', x + 6, 0, z + 12, 1.2], ['bucket', x + 8.3, 0.02, z + 11.2, 0.6], ['bucket', x + 4.4, 0.02, z - 1.2, 2]);
  const r = rng(77); for (let i = 0; i < 34; i++) { const a = Math.PI + (r() - 0.5) * 1.1, q = 82 + r() * 11.5, k = ['shell', 'conch', 'star0', 'star1', 'shell'][Math.floor(r() * 5)], px = Math.cos(a) * q, pz = Math.sin(a) * q; if (Math.abs(pz - 18) < 2.2) continue; const d = Math.max(0, q - 91), y = -Math.pow(d / 13.2, 1.3) * 1.8 + 0.03; L.push([k, px, y, pz, r() * 6.3, 0.75 + r() * 0.7]); }
  L.push(['drift', -88.5, 0, -20, 0.7, 1.25], ['drift', -84.5, 0, 33, 2.1, 1], ['drift', -92, -0.03, 9, 1.4, 0.8]);
  const m = new THREE.Mesh(merged(L), still()); m.castShadow = m.receiveShadow = true; m.name = 'do bai bien'; m.userData.noMerge = true; root.add(m);
  // vật đứng mới: cột phao cứu sinh, biển chỉ dẫn, ván lướt – trả về để map.js đặt vật cản nhỏ
  const E = [['rescue', -85.5, 0, 12.6, -Math.PI / 2, 1], ['sign', -66.5, 0, 9.5, 0.9, 1], ['surf0', -79, 0.95, -20.6, 0.4, 1, -1.35], ['surf1', -77.6, 0.95, -20.9, -0.2, 1, -1.4]], e = new THREE.Mesh(merged(E), still()); e.castShadow = e.receiveShadow = true; e.name = 'do bai bien'; e.userData.noMerge = true; root.add(e);
  return E.map(([, a, , b]) => [a, b, 0.35]);
}

export function createSealife({ scene, W, fx }) {
  const r = rng(4242), bx = S.uBox.value, solid = [], swim = [], reefs = [];
  // san hô, đá ngầm, rong: mọc theo cụm ở vùng nước 3–17 m tính từ bờ
  const REEF = []; for (let i = 0; i < 9000 && REEF.length < (LOW ? 10 : 32); i++) { const x = bx.x + (r() - 0.5) * bx.z, z = bx.y + (r() - 0.5) * bx.z, d = shoreAt(x, z); if (d < 5 || d > 14 || REEF.some((q) => Math.hypot(q[0] - x, q[1] - z) < 15) || (Math.abs(z - 18) < 5 && x < -88 && x > -110)) continue; REEF.push([x, z]); }
  const far = (x, z) => W.islands.some((I) => Math.hypot(x - I.x, z - I.z) < I.r + 26); // rạn quanh đảo đi được mới trồng dày
  if (!LOW) { const weeds = []; REEF.forEach(([x, z], q) => { const n = far(x, z) ? 11 : 0; for (let i = 0; i < n; i++) { const a = r() * 6.28, w = Math.sqrt(r()) * 5.2, px = x + Math.cos(a) * w, pz = z + Math.sin(a) * w, d = shoreAt(px, pz); if (d < 2.6 || d > 19) continue; const y = bedY(d) - 0.06, room = SEA - 0.12 - y, k = i % 5; if (k === 4) weeds.push([px, y, pz, r() * 6.3, Math.min(room / 1.5, 0.7 + r() * 0.5)]); else { const nm = k === 0 ? 'rock' + (q % 3) : 'coral' + ((q + (i * 5) % 7) % 6); solid.push([nm, px, y, pz, r() * 6.3, Math.min(room / 1.25, k === 0 ? 0.5 + r() * 0.7 : 0.65 + r() * 0.6)]); } } });
    // gộp theo ô 40 m; xa hơn 58 m thì nước đã đặc, khỏi vẽ
    const cell = new Map(); for (const s of solid) { const k = Math.floor(s[1] / 40) + ',' + Math.floor(s[3] / 40); cell.has(k) || cell.set(k, []); cell.get(k).push(s); } for (const L of cell.values()) { const m = new THREE.Mesh(merged(L), still()); m.name = 'ran san ho'; scene.add(m); reefs.push(m); }
    inst(scene, 'weed', weeds, seaMat('weed')); }
  if (W.river) { const y = W.river.bottom + 0.05, m = new THREE.Mesh(merged([[-43.9, 65.2, 1], [-43.3, 67.9, 0], [-40, 67.9, 1], [-39.4, 66.2, 0], [-44.2, 66.7, 0]].map(([x, z, k], i) => ['lily' + k, x, y, z, i * 1.9, 0.9 + (i % 3) * 0.25])), still()); m.name = 'hoa sung'; m.renderOrder = 2; scene.add(m); }
  // ---------- đàn cá: đường bơi tính trên card ----------
  const fishMat = seaMat('', {}); fishMat.onBeforeCompile = (h) => { h.uniforms.uTime = S.uTime; h.vertexShader = `uniform float uTime; attribute vec4 aA, aB; // tâm x, y, z, bán kính · pha, tốc độ, cỡ, méo
    vec3 way(float t){ float a = t * aB.y + aB.x; return aA.xyz + vec3(cos(a) * aA.w * (1.0 + 0.28 * sin(a * 2.0 + aB.x)), sin(a * 3.0 + aB.x * 5.0) * 0.12, sin(a) * aA.w * aB.w + sin(a * 2.3 + aB.x) * 0.5); }\n` + h.vertexShader.replace('#include <begin_vertex>', `float ft = uTime + 0.9 * sin(uTime * 0.37 + aB.x); vec3 fa = way(ft), fd = normalize((way(ft + 0.12) - fa) * vec3(1.0, 0.6, 1.0) + 1e-5), fr = normalize(cross(vec3(0.0, 1.0, 0.0), fd)), fu = cross(fd, fr); vec3 lp = position; lp.x += sin(position.z * 5.0 - uTime * (7.0 + aB.y * 9.0) + aB.x * 9.0) * 0.07 * (1.0 - smoothstep(-0.45, 0.35, position.z)); vec3 transformed = fa + (fr * lp.x + fu * lp.y + fd * lp.z) * aB.z;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);'); }; fishMat.customProgramCacheKey = () => 'dan ca';
  const school = (name, list) => { const b = KIT.get(name), g = new THREE.InstancedBufferGeometry(); g.index = b.index; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, b.attributes[k]); const A = [], B = []; let mx = 0, c = list[0]; for (const [x, y, z, R, ph, v, s, e] of list) { A.push(x, y, z, R); B.push(ph, v, s, e); mx = Math.max(mx, Math.hypot(x - c[0], z - c[2]) + R * 1.5); } g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = list.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(c[0], c[1], c[2]), mx + 1); const m = new THREE.Mesh(g, fishMat); m.name = 'dan ca ' + name; scene.add(m); swim.push(m); return m; };
  if (!LOW) { const near = REEF.filter(([x, z]) => far(x, z)).slice(0, 13); near.push([-98, 1], [-97, 25], [77, -72]); near.forEach(([x, z], i) => { const L = [], n = 7 + (i % 3) * 3, dir = i % 2 ? 1 : -1; for (let k = 0; k < n; k++) L.push([x + (r() - 0.5) * 1.6, SEA - 0.55 - r() * 0.45, z + (r() - 0.5) * 1.6, 2.2 + r() * 1.6, r() * 1.9 + (k > n - 3 ? 3 : 0), dir * (0.22 + r() * 0.08), 0.5 + r() * 0.35, 0.75 + r() * 0.3]); school('fish' + (i % 5), L); }); }
  if (W.pond) { const L = []; for (let k = 0; k < 6; k++) L.push([W.pond.x, 0.055, W.pond.z, 1.3 + k * 0.42, k * 1.7, (k % 2 ? 1 : -1) * (0.2 + r() * 0.1), 0.62 + r() * 0.2, 0.9]); W.pond.koi = school('koi', L); }
  // ---------- rùa biển ----------
  const TT = [[-118, -20, 7, 0.09], [72, -84, 6, -0.1], [-60, 104, 8, 0.08]].map(([x, z, R, v], i) => ({ m: inst(scene, 'turtle', [[0, 0, 0]], seaMat('flap')), x, z, R, v, a: i * 2 })); for (const q of TT) { q.m.material.userData.k.uK.value.set(0, 1.7, 0.42, 0); q.m.frustumCulled = false; }
  // ---------- hải âu ----------
  const GN = LOW ? 4 : 9, gull = inst(scene, 'gull', Array.from({ length: GN }, () => [0, 0, 0]), seaMat('flap'), false), GG = Array.from({ length: GN }, (_, i) => ({ c: [[-96, 10], [78, -76], [-40, 100]][i % 3], R: 10 + r() * 16, y: 9 + r() * 8, v: (0.16 + r() * 0.1) * (i % 2 ? 1 : -1), a: r() * 6.28 })); gull.material.userData.k.uK.value.set(0, 7.5, 0.55, 0); gull.frustumCulled = false;
  // ---------- cua: bò ngang, thấy người tới gần thì chạy ----------
  const CN = LOW ? 3 : 7, crab = inst(scene, 'crab', Array.from({ length: CN }, () => [0, 0, 0]), still(), true), CC = Array.from({ length: CN }, (_, i) => { const a = Math.PI + (i / (CN - 1) - 0.5) * 0.95 + 0.03, q = 87 + r() * 4; return { x: Math.cos(a) * q, z: Math.sin(a) * q, hx: Math.cos(a) * q, hz: Math.sin(a) * q, tx: 0, tz: 0, w: r() * 4, go: false, ry: r() * 6, s: 0.9 + r() * 0.5 }; }); crab.frustumCulled = false;
  let bub = 0;
  return {
    REEF, update(dt, t, eye, P) {
      for (const L of [swim, reefs]) for (const m of L) { const b = m.geometry.boundingSphere; m.visible = Math.hypot(b.center.x - eye.x, b.center.z - eye.z) - b.radius < 58; }
      for (const q of TT) { q.a += q.v * dt * (0.7 + 0.5 * Math.sin(t * 0.3 + q.x)); const x = q.x + Math.cos(q.a) * q.R, z = q.z + Math.sin(q.a) * q.R * 0.7, up = Math.sin(t * 0.17 + q.x) ** 2; q.m.visible = Math.hypot(x - eye.x, z - eye.z) < 90; if (!q.m.visible) continue; O.position.set(x, SEA - 0.75 + up * 0.62, z); O.rotation.set(-Math.cos(t * 0.17 + q.x) * 0.12, Math.atan2(-Math.sin(q.a) * q.v, Math.cos(q.a) * 0.7 * q.v), 0); O.scale.setScalar(1); O.updateMatrix(); q.m.setMatrixAt(0, O.matrix); q.m.instanceMatrix.needsUpdate = true; if (up > 0.97 && fx && (bub -= dt) < 0) { bub = 1.4; fx.ring(x, z, 0.8); } }
      gull.visible = S.uRain.value < 0.5 && S.sDay.value > 0.2; if (gull.visible) { GG.forEach((g, i) => { g.a += g.v * dt; O.position.set(g.c[0] + Math.cos(g.a) * g.R, g.y + Math.sin(t * 0.4 + i) * 1.6, g.c[1] + Math.sin(g.a) * g.R * 0.8); O.rotation.set(0, Math.atan2(-Math.sin(g.a) * g.v, Math.cos(g.a) * g.v), -Math.sign(g.v) * 0.35, 'YXZ'); O.scale.setScalar(1.5); O.updateMatrix(); gull.setMatrixAt(i, O.matrix); }); O.rotation.order = 'XYZ'; gull.instanceMatrix.needsUpdate = true; }
      crab.visible = eye.x < -40; if (crab.visible) { CC.forEach((c, i) => { const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz), run = d < 2.6; c.w -= dt; if (run) { c.go = true; c.tx = c.x + (dx / (d || 1)) * 3; c.tz = c.z + (dz / (d || 1)) * 3; c.w = 0.4; } else if (c.w < 0) { c.go = !c.go; c.w = c.go ? 0.8 + r() * 1.4 : 1 + r() * 3.5; const a = r() * 6.28; c.tx = c.hx + Math.cos(a) * 2.2; c.tz = c.hz + Math.sin(a) * 2.2; }
        if (c.go) { const mx = c.tx - c.x, mz = c.tz - c.z, l = Math.hypot(mx, mz), v = (run ? 3.4 : 0.8) * dt; if (l > 0.06) { const nx = c.x + (mx / l) * v, nz = c.z + (mz / l) * v, q = Math.hypot(nx, nz); if (q < 94.5 && q > 78 && Math.abs(nz - 18) > 2) { c.x = nx; c.z = nz; } c.ry = Math.atan2(mx, mz) + Math.PI / 2; } }
        const q = Math.hypot(c.x, c.z), y = -Math.pow(Math.max(0, q - 91) / 13.2, 1.3) * 1.8 + 0.03; O.position.set(c.x, y + (c.go ? Math.abs(Math.sin(t * 16 + i)) * 0.025 : 0), c.z); O.rotation.set(0, c.ry, c.go ? Math.sin(t * 16 + i) * 0.06 : 0); O.scale.setScalar(c.s); O.updateMatrix(); crab.setMatrixAt(i, O.matrix); }); crab.instanceMatrix.needsUpdate = true; }
    },
  };
}
// cá heo, cá voi cho sea.js: cùng khung { mesh, userData.tail, userData.spout } như bản cũ
export function animal(name) { const m = seaMat('whale'), g = new THREE.Group(), b = new THREE.Mesh(KIT.get(name), m); m.userData.k.uK.value.set(name === 'whale' ? 0.35 : 1.6, name === 'whale' ? 1.3 : 7, name === 'whale' ? 0.75 : 0.22, name === 'whale' ? 3 : 0.9); b.frustumCulled = false; g.add(b); g.userData.tail = new THREE.Object3D(); return g; }
