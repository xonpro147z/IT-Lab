// Xe thật dựng từ mô hình glTF (ô tô 4 bánh và xe máy). Mỗi mô hình: tự xoay cho mũi xe về +z, chỉnh đúng kích thước thật,
// tách các bánh xe thành nhóm riêng để quay khi chạy, đổi màu sơn theo lựa chọn, người lái ngồi đúng ghế.
// Nguồn & giấy phép: xem models/CREDITS.txt (đều CC0 hoặc CC BY 4.0).
import * as THREE from 'three';
import { load, cutBox } from './assets.js';
import { paint, env } from './rides2.js';

// id: [tên, cấp mở, tốc độ km/h÷… (m/s trong game)]
// len = chiều dài thật (m) · ry = xoay thêm sau khi tự căn trục dài · paint = vật liệu sơn · moto = xe hai bánh
export const MODEL_RIDES = {
  vintage: { name: 'Xe cổ 1930', lv: 2, speed: 14, file: 'cars/vintage.glb', len: 4.2, rz: -0.2, paint: /^CarPaint$/, r: 0.4, credit: 'Old vintage car – piopis (CC0)' },
  gto: { name: 'Pontiac GTO 1967', lv: 3, speed: 18, file: 'cars/gto67.glb', len: 5.1, paint: /^CarPaint$/, r: 0.36, credit: "'Pontiac GTO 67' – thecali (CC0)" },
  m6: { name: 'BMW M6', lv: 4, speed: 19, file: 'cars/m6.glb', len: 4.87, paint: /^CarPaint$/, r: 0.35, credit: "'BMW M6 2006' – tyrant monkey (CC0)" },
  mustang: { name: 'Ford Mustang GT 2017', lv: 5, speed: 20, file: 'cars/mustang17.glb', len: 4.79, ry: Math.PI, paint: /^CARPAINT$/, r: 0.36, credit: "'2017 Ford Mustang GT' – IsaacOldton (CC BY 4.0)" },
  tesla: { name: 'Tesla Roadster (điện)', lv: 6, speed: 22, file: 'cars/roadster.glb', len: 4.23, paint: /^car_main_paint$/, r: 0.36, credit: "'Tesla Roadster 2020' – metarex.4d (CC BY 4.0)" },
  mustang69: { name: 'Mustang 1969 đua', lv: 7, speed: 21, file: 'cars/mustang69.glb', len: 4.67, paint: /^carpaint$/, r: 0.35, credit: "'Mustang John Bowe 1969' – vecarz (CC BY 4.0)" },
  gt500: { name: 'Shelby GT500', lv: 9, speed: 23, file: 'cars/gt500.glb', len: 4.83, paint: /^carpaint$/, r: 0.37, credit: "'Shelby GT500' – Jiaxing (CC BY 4.0)" },
  hyper: { name: 'Siêu xe Ý mui trần', lv: 11, speed: 24, file: 'cars/gt458.glb', len: 4.53, ry: Math.PI, wheelNodes: /^wheel_(fl|fr|rl|rr)$/, wr: -0.36, steer: 'steering_wheel', paint: /^Body_Color$/, open: true, credit: "'Ferrari 458 Italia' – vicent091036 (CC BY 4.0), đã gỡ logo",
    prep(o, bb) { o.traverse((m) => { if (m.isMesh && m.material && m.material.name === 'Ferrari_Yellow') { if (m.name === 'yellow_trim' || (m.parent && m.parent.name === 'main')) m.visible = false; else m.material = new THREE.MeshStandardMaterial({ color: '#2b2f33', metalness: 0.8, roughness: 0.35 }); } });
      const chrome = (m) => m.material && /chrome/i.test(m.material.name);
      cutBox(o, chrome, new THREE.Box3(new THREE.Vector3(-0.34, 0.5, bb.min.z - 0.1), new THREE.Vector3(0.34, 1.08, bb.min.z + 0.36)));
      cutBox(o, chrome, new THREE.Box3(new THREE.Vector3(-0.26, 0.12, bb.max.z - 0.42), new THREE.Vector3(0.26, 0.56, bb.max.z + 0.1))); } },
  blade: { name: 'Xe ý tưởng tương lai', lv: 12, speed: 24, file: 'cars/concept.glb', len: 4.36, wheelNodes: /^Wheel(Front|Rear)(L|R)$/, wr: 0.36, steer: 'InteriorSteeringBase', paint: /^Paint 1/, credit: 'CarConcept – Eric Chadwick / Khronos (CC BY 4.0)' },
  pcx: { name: 'Honda PCX', lv: 2, speed: 15, file: 'moto/pcx.glb', len: 1.93, ry: Math.PI, paint: /^paint_body$/, r: 0.3, moto: true, seat: 0.82, back: -0.18, credit: "'Honda PCX' – DevanirGrau (CC BY 4.0)" },
  aerox: { name: 'Yamaha Aerox 155', lv: 4, speed: 17, file: 'moto/aerox.glb', len: 1.99, ry: Math.PI, paint: /^paint_body$/, r: 0.3, moto: true, seat: 0.84, back: -0.2, credit: "'Yamaha Aerox Modified 155' – Pojan (CC BY 4.0)" },
  r12: { name: 'Mô tô cổ BMW R12', lv: 8, speed: 18, file: 'moto/r12.glb', len: 2.1, ry: Math.PI, paint: /^paint$/, r: 0.34, moto: true, seat: 0.78, back: -0.15, credit: "BMW R 12 – Lukáš Eršil (lukasersil.com), CC BY 4.0" },
};
export const MODEL_LIST = Object.entries(MODEL_RIDES).sort((a, b) => a[1].lv - b[1].lv).map(([id, c]) => [id, c.name, c.lv]);
export const MODEL_SPEED = Object.fromEntries(Object.entries(MODEL_RIDES).map(([id, c]) => [id, c.speed]));
// xe tự dựng ở bản cũ → xe thật gần nhất
export const RIDE_ALIAS = { car: 'mustang', ev3: 'tesla', ev5: 'tesla', ev7: 'm6', ev9: 'm6', cyber: 'blade', roadster: 'tesla', gt: 'hyper', wedge: 'blade', escoot: 'pcx', moto: 'aerox', kart: 'gto', vespa: 'pcx', ebike: 'pcx', mini: 'tesla', evsuv: 'm6', sport: 'aerox', box4: 'm6', pickup: 'gto', retro: 'mustang69', roadst: 'tesla' };

// tách tam giác nằm trong hình trụ bánh xe thành lưới con quanh tâm bánh (để quay được)
function splitWheels(T, centers, r, half) {
  const v = new THREE.Vector3(), nrm = new THREE.Vector3(), M3 = new THREE.Matrix3(), pivots = centers.map((c) => { const p = new THREE.Group(); p.position.copy(c); p.userData.r = r; T.add(p); return p; });
  const meshes = []; T.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && m.visible) meshes.push(m); });
  for (const m of meshes) {
    const g = m.geometry, pos = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length : pos.count, W = new Array(pos.count);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); W[i] = -1; for (let k = 0; k < centers.length; k++) { const c = centers[k]; if (Math.abs(v.x - c.x) < half && Math.hypot(v.y - c.y, v.z - c.z) < r * 1.06) { W[i] = k; break; } } }
    const keep = [], take = centers.map(() => []);
    for (let t = 0; t < n; t += 3) { const a = idx ? idx[t] : t, b = idx ? idx[t + 1] : t + 1, c = idx ? idx[t + 2] : t + 2; if (W[a] >= 0 && W[a] === W[b] && W[a] === W[c]) take[W[a]].push(a, b, c); else keep.push(a, b, c); }
    if (take.every((x) => !x.length)) continue;
    M3.getNormalMatrix(m.matrixWorld);
    take.forEach((list, k) => { if (!list.length) return; const ng = new THREE.BufferGeometry(), P = new Float32Array(list.length * 3), N = g.attributes.normal ? new Float32Array(list.length * 3) : null, U = g.attributes.uv ? new Float32Array(list.length * 2) : null;
      list.forEach((vi, j) => { v.fromBufferAttribute(pos, vi).applyMatrix4(m.matrixWorld).sub(centers[k]); P.set([v.x, v.y, v.z], j * 3); if (N) { nrm.fromBufferAttribute(g.attributes.normal, vi).applyMatrix3(M3).normalize(); N.set([nrm.x, nrm.y, nrm.z], j * 3); } if (U) U.set([g.attributes.uv.getX(vi), g.attributes.uv.getY(vi)], j * 2); });
      ng.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (N) ng.setAttribute('normal', new THREE.BufferAttribute(N, 3)); else ng.computeVertexNormals(); if (U) ng.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      const wm = new THREE.Mesh(ng, m.material); wm.castShadow = true; pivots[k].add(wm); });
    const kg = g.clone(); if (!kg.index) { const ia = new Uint32Array(keep); kg.setIndex(new THREE.BufferAttribute(ia, 1)); } else kg.setIndex(keep); m.geometry = kg;
  }
  return pivots;
}
// Xe có tới 188 mảnh rời → mỗi mảnh một lượt vẽ. Gộp các mảnh cùng vật liệu, gắn cùng một chỗ (thân xe hoặc từng bánh): còn vài chục lượt.
function mergeBody(T, wheels) {
  T.updateMatrixWorld(true); const W = new Set(wheels), by = new Map(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
  T.traverse((m) => {
    if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.children.length || Array.isArray(m.material) || m.material.vertexColors || m.geometry.attributes.uv1 || Object.keys(m.geometry.morphAttributes).length) return;
    let r = m; for (let o = m; o && o !== T; o = o.parent) if (!o.visible) return; while (r !== T && !W.has(r)) r = r.parent; if (r === m) return;
    const k = r.uuid + m.material.uuid + !!m.geometry.attributes.uv; if (!by.has(k)) by.set(k, { r, mat: m.material, l: [] }); by.get(k).l.push(m);
  });
  for (const { r, mat, l } of by.values()) {
    if (l.length < 2) continue; let nv = 0, ni = 0; for (const m of l) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals(); }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = l[0].geometry.attributes.uv ? new Float32Array(nv * 2) : null, I = new Uint32Array(ni); let o = 0, q = 0; inv.copy(r.matrixWorld).invert();
    for (const m of l) {
      const g = m.geometry, A = g.attributes, n = A.position.count, c = g.index ? g.index.count : n; M.multiplyMatrices(inv, m.matrixWorld); N3.getNormalMatrix(M); const flip = M.determinant() < 0;
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M).toArray(P, (o + i) * 3); v.fromBufferAttribute(A.normal, i).applyMatrix3(N3).normalize().toArray(N, (o + i) * 3); if (U) { U[(o + i) * 2] = A.uv.getX(i); U[(o + i) * 2 + 1] = A.uv.getY(i); } }
      for (let i = 0; i < c; i++) { const j = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; I[q + i] = o + (g.index ? g.index.getX(j) : j); }
      o += n; q += c; m.parent.remove(m);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; r.add(m);
  }
}
// vài mô hình dùng chung một vật liệu đèn trắng cho cả trước lẫn sau: tách phần nằm nửa sau xe ra thành đèn đỏ
function redRear(T) {
  const L = [], v = new THREE.Vector3(); T.updateMatrixWorld(true); T.traverse((m) => { const t = m.material; if (m.isMesh && m.visible && !m.isSkinnedMesh && t && t.emissive && !t.emissiveMap && t.emissive.r + t.emissive.g + t.emissive.b > 0.6 && t.emissive.g > t.emissive.r * 0.6) L.push(m); });
  for (const m of L) {
    const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, F = [], B = [], z = (i) => v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).z;
    for (let i = 0; i < n; i += 3) { const q = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)); (z(q[0]) + z(q[1]) + z(q[2]) < 0 ? B : F).push(...q); } if (!B.length) continue;
    const red = m.material.clone(); red.color.set('#8a120a'); red.emissive.set('#ff2412'); red.emissiveIntensity = Math.min(1.2, red.emissiveIntensity); const gb = g.clone(); gb.setIndex(B); if (!F.length) { m.geometry = gb; m.material = red; continue; }
    const gf = g.clone(); gf.setIndex(F); m.geometry = gf; const b = new THREE.Mesh(gb, red); b.position.copy(m.position); b.quaternion.copy(m.quaternion); b.scale.copy(m.scale); m.parent.add(b);
  }
}
const TPL = new Map();
async function prepare(id) {
  const c = MODEL_RIDES[id], g = await load(c.file); if (!g) return;
  const o = g.scene, T = new THREE.Group(); T.add(o);
  // mô hình có xương (bánh gắn khung xương) → đổi thành lưới thường ở tư thế gốc để tách bánh được
  const sk = []; o.traverse((m) => { if (m.isSkinnedMesh) sk.push(m); }); for (const m of sk) { const n = new THREE.Mesh(m.geometry, m.material); n.name = m.name; n.position.copy(m.position); n.quaternion.copy(m.quaternion); n.scale.copy(m.scale); m.parent.add(n); m.parent.remove(m); }
  const rm = []; o.traverse((m) => { if (m.isMesh && ([].concat(m.material).some((mm) => /^(floor|mattefloor|ground)$/i.test(mm.name)) || /_(floor|mattefloor|ground)$/i.test(m.name))) rm.push(m); }); rm.forEach((m) => m.parent.remove(m));
  o.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(o); const s0 = bb.getSize(new THREE.Vector3());
  if (s0.x > s0.z) o.rotation.y = Math.PI / 2; o.rotation.y += c.ry || 0; o.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(o); const sz = bb.getSize(new THREE.Vector3()); o.scale.multiplyScalar(c.len / sz.z); o.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(o); const ct = bb.getCenter(new THREE.Vector3()); o.position.set(o.position.x - ct.x, o.position.y - bb.min.y, o.position.z - ct.z); T.updateMatrixWorld(true);
  { const v = new THREE.Vector3(); let lo = 9; T.traverse((m) => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count; for (let i = 0; i < n; i += 2) lo = Math.min(lo, v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld).y); }); if (lo > 0.02 && lo < 1) { o.position.y -= lo; T.updateMatrixWorld(true); } } // khung bao lớn hơn phần nhìn thấy (GT500): hạ xe xuống chạm đất
  bb = new THREE.Box3().setFromObject(T); if (c.prep) c.prep(T, bb);
  o.traverse((m) => { if (!m.isMesh) return; m.castShadow = true; for (const mt of [].concat(m.material)) { if (mt.transmission > 0) { mt.transmission = 0; mt.transparent = true; mt.opacity = 0.32; mt.depthWrite = false; } if (/glass|vidro|bolha|tranparente|window/i.test(mt.name) && mt.opacity > 0.5 && !mt.map) { mt.transparent = true; mt.opacity = 0.4; mt.depthWrite = false; } if (mt.isMeshStandardMaterial) env(mt, 0.9); if (mt.emissive && !/light|lamp|led|glow|neon|emis|farol|luz|head|tail|brake/i.test(mt.name)) { mt.emissive.set(0); mt.emissiveMap = null; } } }); // chỉ đèn mới được tự sáng
  // bánh xe: theo tên nút (nếu mô hình có sẵn) hoặc tự tìm từ điểm chạm đất
  let wheels = [];
  if (c.wheelNodes) { const l = []; T.traverse((n) => { if (c.wheelNodes.test(n.name)) l.push(n); }); // bánh có sẵn: bọc trong một trục thẳng theo thân xe để vừa quay vừa bẻ lái được
    wheels = l.map((n) => { const p = new THREE.Group(), b = new THREE.Box3().setFromObject(n); b.getCenter(p.position); p.userData.r = Math.abs(c.wr); T.add(p); p.updateMatrixWorld(true); p.attach(n); return p; }); }
  else {
    const low = []; const v = new THREE.Vector3(); T.traverse((m) => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.y < 0.05) low.push(v.clone()); } });
    const groups = c.moto ? [(p) => p.z > 0, (p) => p.z <= 0] : [(p) => p.x > 0 && p.z > 0, (p) => p.x <= 0 && p.z > 0, (p) => p.x > 0 && p.z <= 0, (p) => p.x <= 0 && p.z <= 0];
    const centers = groups.map((f) => { const ps = low.filter(f); if (!ps.length) return null; const m = ps.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / ps.length); return new THREE.Vector3(c.moto ? 0 : m.x, c.r, m.z); });
    if (centers.every(Boolean)) wheels = splitWheels(T, centers, c.r, c.moto ? 0.2 : 0.26);
  }
  redRear(T);
  mergeBody(T, wheels);
  T.traverse((m) => { if (m.isMesh) m.userData.keep = true; });
  const st = c.steer && T.getObjectByName(c.steer), sp = new THREE.Vector3(); if (st) { st.getWorldPosition(sp); }
  TPL.set(id, { T, wheelNames: wheels.map((w) => w.uuid), bb: new THREE.Box3().setFromObject(T), steer: st ? sp : null });
}
// mô hình xe chỉ tải khi cần (máy 4 GB RAM không gánh nổi cả 13 chiếc ~80 MB cùng lúc)
const PEND = new Map();
export const rideTemplate = (id) => TPL.get(id); // cho tools/rides-lod.py
export const rideReady = (id) => TPL.has(id);
export function ensureRide(id) { if (!PEND.has(id)) PEND.set(id, prepare(id).catch((e) => console.warn('ride', id, e))); return PEND.get(id); }
export async function readyRides(ids = Object.keys(MODEL_RIDES)) { await Promise.all(ids.filter((id) => MODEL_RIDES[id]).map(ensureRide)); }
// gắn bản sao mô hình vào nhóm xe g; trả về chỗ ngồi
export function modelRide(g, kind, col, wheels) {
  const c = MODEL_RIDES[kind], t = TPL.get(kind); if (!t) return null;
  const o = t.T.clone(true); g.add(o);
  const paints = new Map();
  o.traverse((m) => { if (m.isMesh) { const ms = [].concat(m.material).map((mt) => { if (!c.paint.test(mt.name)) return mt; if (!paints.has(mt)) { const p = paint(col); p.metalness = 0.6; p.roughness = 0.28; p.userData.own = true; if (mt.map) p.map = mt.map; paints.set(mt, p); } return paints.get(mt); }); m.material = Array.isArray(m.material) ? ms : ms[0]; } });
  const ids = new Set(t.wheelNames), a = [], b = []; t.T.traverse((n) => a.push(n)); o.traverse((n) => b.push(n)); // clone giữ nguyên thứ tự duyệt
  a.forEach((n, i) => { if (ids.has(n.uuid)) { b[i].userData.r = n.userData.r; b[i].userData.front = b[i].position.z > 0; wheels.push(b[i]); } });
  const L = t.bb.max.z - t.bb.min.z, Wd = t.bb.max.x - t.bb.min.x, H = t.bb.max.y;
  const box = [...t.bb.min.toArray(), ...t.bb.max.toArray()];
  if (c.moto) return { bb: box, seat: c.seat, mode: 'sitHigh', rider: { k: 0.82, x: 0, z: c.back } };
  // người lái thu nhỏ cho vừa khoang xe (đầu nhân vật to nên phải thấp hơn mui)
  const sx = t.steer ? t.steer.x : Wd * 0.17, sz = t.steer ? t.steer.z - 0.5 : L * (c.rz ?? -0.12), seat = c.open ? 0.5 : Math.max(0.28, H * 0.26);
  return { bb: box, seat, mode: 'sit', rider: { k: c.open ? 0.75 : Math.min(0.55, (H - 0.22) / 2.3), x: sx, z: sz } };
}
