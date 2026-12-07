// Tải và dùng lại mô hình glTF (thú cưng, xe). Tải trước khi khởi động; clone() để dùng nhiều lần.
// Mô hình: Quaternius & Vuena (CC0), Kenney (CC0), Ferrari 458 của vicent091036 (CC BY 4.0), CarConcept của Eric Chadwick / Khronos (CC BY 4.0).
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { clone as skClone } from '../../vendor/three/utils/SkeletonUtils.js';

const loader = new GLTFLoader(), cache = new Map();
const BASE = new URL('./models/', import.meta.url).href;
// Bóng mượt: gộp pháp tuyến các đỉnh trùng vị trí (mô hình low-poly bị tách đỉnh theo mặt → nhìn như khối ghép)
export function smoothNormals(geo) {
  const pos = geo.attributes.position, idx = geo.index, n = pos.count, acc = new Map(), key = (i) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3();
  const tri = idx ? idx.count / 3 : n / 3, keys = new Array(n);
  for (let i = 0; i < n; i++) keys[i] = key(i);
  for (let t = 0; t < tri; t++) { const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2); fn.subVectors(c, b).cross(a.sub(b)); // độ dài ~ diện tích
    for (const i of [i0, i1, i2]) { let v = acc.get(keys[i]); if (!v) acc.set(keys[i], (v = new THREE.Vector3())); v.add(fn); } }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const v = acc.get(keys[i]); const l = v.length() || 1; out[i * 3] = v.x / l; out[i * 3 + 1] = v.y / l; out[i * 3 + 2] = v.z / l; }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}
export function load(path, opt = {}) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(BASE + path).then((g) => {
    g.scene.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (opt.smooth) smoothNormals(m.geometry); } });
    return g; }).catch((e) => { console.warn('model', path, e); return null; }));
  return cache.get(path);
}
export const ready = (path) => cache.get(path);
// bản sao dùng được ngay (khung xương riêng nếu có)
export function instance(g) { const o = skClone(g.scene); return { scene: o, animations: g.animations }; }
// Xoá tam giác của một mesh nằm trong hộp (toạ độ thế giới) – dùng để bỏ logo hãng trên mô hình xe
export function cutBox(root, test, box) {
  root.updateMatrixWorld(true); const v = new THREE.Vector3(), c = new THREE.Vector3();
  root.traverse((m) => { if (!m.isMesh || !test(m)) return; const g = m.geometry.index ? m.geometry : null; if (!g) return; const p = g.attributes.position, ix = g.index.array, keep = [];
    for (let t = 0; t < ix.length; t += 3) { c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(p, ix[t + k]).applyMatrix4(m.matrixWorld)); c.multiplyScalar(1 / 3); if (!box.containsPoint(c)) keep.push(ix[t], ix[t + 1], ix[t + 2]); }
    const ng = g.clone(); ng.setIndex(keep); m.geometry = ng; });
}
