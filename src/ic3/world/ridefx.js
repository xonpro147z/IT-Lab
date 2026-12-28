// Xe trên đảo: bản nhẹ cho xe của bạn khác, đèn, bóng tiếp đất, bẻ lái. Không thêm nguồn sáng động nào, vật liệu và hình dùng chung.
// models/cars/lod.glb do tools/rides-lod.py tạo từ chính các xe gốc: mỗi xe một lưới, hai mức (khoảng 12 nghìn và 4 nghìn tam giác).
import * as THREE from 'three';
import { load } from './assets.js';
import { ensureRide, modelRide, rideReady, MODEL_RIDES } from './rides3.js';
import { rideDay } from './rides2.js';

const KIT = new Map(), tint = new Map(), LIVE = new Set(), FULL_MAX = 2, FULL_D = 13, MID_D = 26; let pend = null, clock = 0;
const loadLod = () => pend || (pend = load('cars/lod.glb').then((g) => { if (!g) { pend = null; return; } for (const o of g.scene.children) { const m = /^(.+)_([12])$/.exec(o.name); if (m) { if (!KIT.has(m[1])) KIT.set(m[1], { info: null, l: [] }); const K = KIT.get(m[1]); K.l[+m[2] - 1] = o; if (o.userData.bb) K.info = o.userData; } } }));
function lodMat(c) { // màu sơn thay vào chỗ có alpha 0
  if (tint.has(c)) return tint.get(c); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.1 }), u = { value: new THREE.Color(c) }; m.onBeforeCompile = (h) => { h.uniforms.uP = u; h.vertexShader = 'uniform vec3 uP;\n' + h.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = color.a < 0.5 ? uP : color.rgb * color.rgb; vColor.a = 1.0;'); }; m.customProgramCacheKey = () => 'xe nhẹ'; tint.set(c, m); return m;
}
// ---------- đèn trước, đèn sau, vệt sáng trên mặt đường: một lưới, một lượt vẽ, chỉ hiện buổi tối hoặc lúc phanh ----------
const LM = () => new THREE.ShaderMaterial({ uniforms: { uN: { value: 0 }, uB: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  vertexShader: 'attribute float k; varying vec2 vU; varying float vK; void main() { vU = uv * 2.0 - 1.0; vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uN, uB; varying vec2 vU; varying float vK; void main() { float r = length(vU), a; vec3 c; if (vK < 0.5) { c = vec3(1.0, 0.93, 0.72); a = (smoothstep(0.42, 0.1, r) + 0.45 * pow(max(0.0, 1.0 - r), 2.0)) * uN; } else if (vK < 1.5) { c = vec3(1.0, 0.12, 0.06); a = (smoothstep(0.5, 0.15, r) + 0.6 * pow(max(0.0, 1.0 - r), 2.0)) * min(1.0, uN * 0.55 + uB); } else { c = vec3(1.0, 0.86, 0.56); a = pow(max(0.0, 1.0 - r), 1.4) * 0.34 * uN; } gl_FragColor = vec4(c * a, a); }' });
const LG = new Map();
function lampGeo(b, moto) { // b: [x0, y0, z0, x1, y1, z1]
  const key = b.join() + moto; if (LG.has(key)) return LG.get(key); const P = [], U = [], K = [], I = [], w = b[3] - b[0], h = b[4] - b[1], quad = (v, k) => { const o = P.length / 3; v.forEach((p) => P.push(...p)); U.push(0, 0, 1, 0, 1, 1, 0, 1); K.push(k, k, k, k); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const up = (x, y, z, s, k) => quad([[x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z]], k), yh = b[1] + h * (moto ? 0.62 : 0.46), yt = b[1] + h * 0.6;
  if (moto) { up(0, yh, b[5] * 0.86, 0.2, 0); up(0, yt, b[2] * 0.98, 0.15, 1); } else for (const s of [-1, 1]) { up(s * w * 0.33, yh, b[5] - 0.1, 0.24, 0); up(s * w * 0.35, yt, b[2] - 0.03, 0.26, 1); }
  const L = moto ? 4.5 : 6.5, W = moto ? 1.1 : 1.9; quad([[-W * 0.7, 0.07, b[5] + 0.1], [W * 0.7, 0.07, b[5] + 0.1], [W * 1.5, 0.07, b[5] + L], [-W * 1.5, 0.07, b[5] + L]], 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); LG.set(key, g); return g;
}
let SG = null, SM = null;
function lampOn(g) { const [b, moto] = g.userData.lampOf, l = new THREE.Mesh(lampGeo(b, moto), LM()); l.renderOrder = 7; l.userData.keep = l.userData.noShadow = true; l.name = 'đèn xe'; l.material.userData.own = true; g.add(l); return (g.userData.lamp = l); }
export function dressRide(g, b, moto = false) { // gắn đèn và bóng tiếp đất
  g.userData.lampOf = [b, moto]; // đèn chỉ dựng khi thật sự cần (tối hoặc phanh) nên không làm lệch khung ngắm xe ở Trạm xe
  if (!SG) { SG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); SM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { vec2 q = max(vec2(0.0), abs(vU) - vec2(0.45, 0.6)) / vec2(0.55, 0.4); gl_FragColor = vec4(0.03, 0.05, 0.06, 0.5 * pow(max(0.0, 1.0 - length(q)), 1.5)); }' }); }
  const sh = new THREE.Mesh(SG, SM); sh.scale.set((b[3] - b[0]) * 1.25, 1, (b[5] - b[2]) * 1.12); sh.position.set(0, 0.035, (b[2] + b[5]) / 2); sh.renderOrder = 1; sh.userData.keep = sh.userData.noShadow = true; g.add(sh); g.userData.contact = sh;
}
// ---------- xe của bạn khác: bản nhẹ trước, chỉ hai xe gần nhất mới dùng bản đầy đủ ----------
export function farRide(g, kind, col) { // trả về chỗ ngồi hoặc null nếu bản nhẹ chưa tải xong (khi đó g.userData.pending)
  const K = KIT.get(kind); if (!K || !K.info) return null; const mk = (o) => { const m = new THREE.Mesh(o.geometry, lodMat(col)); m.scale.copy(o.scale); m.castShadow = m.receiveShadow = true; m.userData.keep = true; g.add(m); return m; };
  const b = K.info.bb; g.userData.far = { kind, col, l: K.l.map(mk), full: null, on: -1 }; g.userData.far.l[1].visible = false; dressRide(g, b, !!MODEL_RIDES[kind].moto); LIVE.add(g); return K.info;
}
export const farReady = () => loadLod();
export function tickRides(cam, dt) {
  clock -= dt; if (clock > 0 || !LIVE.size) return; clock = 0.25; const L = [], p = new THREE.Vector3();
  for (const g of LIVE) { let r = g; while (r.parent) r = r.parent; if (!r.isScene) { if (g.userData.seen || (g.userData.idle = (g.userData.idle || 0) + 1) > 40) LIVE.delete(g); continue; } g.userData.seen = true; if (!g.parent.visible) continue; L.push([g, g.getWorldPosition(p).distanceTo(cam.position)]); }
  L.sort((a, b) => a[1] - b[1]); let n = 0; const z = Math.tan((cam.fov * Math.PI) / 360) * 1.92; // góc nhìn hẹp (nhìn từ trên) phóng to vật ở xa
  for (const [g, d] of L) {
    const F = g.userData.far; let on = d * z < MID_D ? 1 : 2; if (!globalThis.THL_LOW && d < FULL_D + (F.on === 0 ? 2 : 0) && n < FULL_MAX) { n++; if (F.full) on = 0; else if (rideReady(F.kind)) { const w = [], box = new THREE.Group(); modelRide(box, F.kind, F.col, w); box.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(box); F.full = box; g.userData.wheels = w; on = 0; } else ensureRide(F.kind); }
    if (on !== F.on) { F.on = on; F.l[0].visible = on === 1; F.l[1].visible = on === 2; if (F.full) F.full.visible = on === 0; }
    g.userData.contact.visible = d < 34;
  }
}
// ---------- mỗi khung hình: bẻ lái, nghiêng xe, đèn phanh ----------
export function driveRide(av, dt) {
  const u = av.userData, R = u.ride, D = R.userData, y = av.rotation.y; let dy = y - (u.ry0 ?? y); dy = Math.atan2(Math.sin(dy), Math.cos(dy)); u.ry0 = y; const v = u.mps || 0, rate = dt > 0 ? THREE.MathUtils.clamp(dy / dt, -4, 4) : 0, k = Math.min(1, dt * 9);
  u.steer = (u.steer || 0) + (THREE.MathUtils.clamp(rate * 0.22, -0.52, 0.52) * Math.min(1, v / 2) - (u.steer || 0)) * k; u.lean = (u.lean || 0) + (THREE.MathUtils.clamp(-rate * v * 0.012, -0.3, 0.3) - (u.lean || 0)) * k;
  const dv = (v - (u.v0 ?? v)) / Math.max(dt, 1e-3); u.v0 = (u.v0 ?? v) + (v - (u.v0 ?? v)) * Math.min(1, dt * 12); u.brk = Math.max(0, (u.brk || 0) - dt * 2.2); if (dv < -5 && v > 0.4) u.brk = 1;
  const two = D.mode === 'bike' || D.mode === 'sitHigh' || (D.mode === 'stand' && !D.float); D.leanK = two ? 1 : 0; if (!D.float) R.rotation.z = two ? u.lean : -u.lean * 0.16; if (D.fork) D.fork.rotation.y = u.steer;
  for (const w of D.wheels) if (w.userData.front) { w.rotation.order = 'YXZ'; w.rotation.y = u.steer; }
  const n = Math.min(1, Math.max(0, (0.75 - rideDay()) * 2)), L = D.lamp || (D.lampOf && (n > 0.02 || u.brk > 0.02) ? lampOn(R) : null); if (L) { const M = L.material.uniforms; M.uN.value = n; M.uB.value = u.brk; L.visible = n > 0.02 || u.brk > 0.02; }
}
