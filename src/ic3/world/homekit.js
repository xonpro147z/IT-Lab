// Nội thất và ngoại thất nhà riêng: nạp khi cần (furn.glb, homes.glb từ tools/blender-architecture), mỗi món một lượt vẽ, mọi món chung một vật liệu.
// Dùng được trên cả máy yếu nhất: không cần kho kiến trúc của đảo. Mã chất liệu nằm ở alpha như kit.py.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
const BASE = new URL('./models/architecture/', import.meta.url).href, KIT = new Map(), SETS = new Map();
export function loadSet(name) {
  if (!SETS.has(name)) SETS.set(name, new GLTFLoader().loadAsync(BASE + name + '.glb').then((g) => { for (const o of g.scene.children) { const m = /^(.+)_(\d)$/.exec(o.name); if (!m || !o.geometry) continue; if (!KIT.has(m[1])) KIT.set(m[1], []); KIT.get(m[1])[+m[2]] = pack(o.geometry); } return true; }).catch((e) => { console.warn('Không tải được ' + name, e); SETS.delete(name); return false; }));
  return SETS.get(name);
}
export const has = (n) => KIT.has(n), geoOf = (n, l = 0) => { const a = KIT.get(n); return a[Math.min(l, a.length - 1)]; };
// màu 8 bit, pháp tuyến 8 bit: bớt hai phần ba bộ nhớ
function pack(g) { const n = g.attributes.normal, c = g.attributes.color, N = new Int8Array(n.count * 4), K = new Uint8Array(n.count * 4); for (let i = 0; i < n.count; i++) { N.set([n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 0], i * 4); for (let k = 0; k < 3; k++) K[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, Math.max(0, c.getComponent(i, k)))) * 255); K[i * 4 + 3] = Math.floor(c.getW(i) * 32) * 8 + 4; } const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); o.setAttribute('color', new THREE.BufferAttribute(K, 4, true)); o.setIndex(g.index); o.computeBoundingSphere(); o.computeBoundingBox(); return o; }
const ROUGH = [.5, .9, .62, .6, .85, .9, .95, .95, .06, .3, .5, .85, .6, .6, .2, .6], MATS = new Map(), NIGHT = { value: 0 };
export const homeNight = (v) => (NIGHT.value = v);
// ghost: 'ok' | 'bad' cho bóng xem trước khi đặt đồ
export function kitMat(tint = '#ffffff', ghost = '') {
  const key = tint + '|' + ghost + (globalThis.THL_LOW ? 'l' : ''); if (MATS.has(key)) return MATS.get(key); const low = !!globalThis.THL_LOW, m = low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  if (ghost) { m.transparent = true; m.opacity = 0.62; m.depthWrite = false; } m.userData.shared = true; const T = new THREE.Color(tint), G = new THREE.Color(ghost === 'bad' ? '#ff4a3a' : '#38d68a');
  m.onBeforeCompile = (h) => { Object.assign(h.uniforms, { uT: { value: T }, uN: NIGHT, uG: { value: new THREE.Vector4(G.r, G.g, G.b, ghost ? 0.62 : 0) } });
    h.vertexShader = 'uniform vec3 uT; flat varying float vMt;\n' + h.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvMt = floor(color.a * 31.875 + 0.01); vColor.rgb = color.rgb * color.rgb; if (vMt == 12.0 || vMt == 13.0) vColor.rgb *= uT; vColor.a = 1.0;');
    h.fragmentShader = `uniform float uN; uniform vec4 uG; flat varying float vMt; const float RG[16] = float[16](${ROUGH.map((v) => v.toFixed(2)).join()});\n` + h.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = RG[int(vMt + 0.5)];').replace('#include <opaque_fragment>', `int mt = int(vMt + 0.5); if (mt == 10) outgoingLight = diffuseColor.rgb * (1.0 + 0.9 * uN); else if (mt == 14) outgoingLight = diffuseColor.rgb * 0.98; else if (mt == 8) outgoingLight = mix(outgoingLight + 0.06, vec3(1.0, 0.8, 0.5) * 0.95, uN * 0.8);
      outgoingLight = mix(outgoingLight, uG.rgb, uG.a);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'hk' + low; MATS.set(key, m); return m;
}
export function piece(name, { tint, ghost, lod = 0 } = {}) { const o = new THREE.Mesh(geoOf(name, lod), kitMat(tint, ghost)); o.castShadow = !ghost; o.receiveShadow = true; o.userData.keep = o.userData.kit = o.userData.noMerge = true; return o; }
export const setTint = (o, tint, ghost) => { o.material = kitMat(tint, ghost); };
