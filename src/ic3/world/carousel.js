// IT Island – đu quay ghế xích: 8 ghế đôi, 16 chỗ. Có người ngồi thì quay nhanh dần, ghế văng ra ngoài.
// Mỗi máy tự quay; chỗ ngồi gửi qua trạng thái (st.cr = số ghế) nên ai cũng thấy bạn mình ngồi đúng ghế.
import * as THREE from 'three';
import { mergeColored } from './perf.js';
import { archMove } from './archkit.js';

export const SEATS = 16, SPOT = { x: -62, z: 40, r: 5.9 };
const ARMS = 8, RIM = 3.7, TOP = 5.7, LEN = 3.75;
// ghế trống gần ghế `near` nhất (cùng băng trước), taken = Set số ghế đã có người
export function freeSeat(taken, near = 0) {
  const n = ((near | 0) % SEATS + SEATS) % SEATS; let best = -1, bd = 99;
  for (let i = 0; i < SEATS; i++) { if (taken.has(i)) continue; const a = i >> 1, b = n >> 1, d = Math.min((a - b + ARMS) % ARMS, (b - a + ARMS) % ARMS) * 2 + (i === n ? 0 : 0.5); if (d < bd) { bd = d; best = i; } }
  return best;
}
export function createCarousel(W, dyn) {
  const C = (h) => new THREE.Color(h), I = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 40) => new THREE.CylinderGeometry(a, b, h, s);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.05 }), root = new THREE.Group(); root.position.set(SPOT.x, W.hAt ? W.hAt(SPOT.x, SPOT.z) : 0, SPOT.z); dyn.add(root);
  const TEAL = C('#1f9aa8'), RED = C('#d8433f'), GOLD = C('#f2bd3d'), CREAM = C('#fff3dc'), NAVY = C('#2c4a78');
  // phần đứng yên: bệ tròn, hàng rào thấp
  const st = [[cyl(5.1, 5.3, 0.3, 48), I(0, 0.15, 0), TEAL], [cyl(4.7, 4.7, 0.06, 48), I(0, 0.32, 0), CREAM], [cyl(3.2, 3.2, 0.06, 48), I(0, 0.34, 0), RED], [cyl(1.5, 1.8, 0.5, 32), I(0, 0.6, 0), GOLD]];
  const gate = Math.atan2(-SPOT.x, -SPOT.z); // cửa vào quay về giữa đảo
  for (let i = 0; i < 32; i++) { const a = gate + (i / 32) * Math.PI * 2; if (i === 0 || i === 1 || i === 31) continue; st.push([cyl(0.05, 0.05, 0.8, 8), I(Math.sin(a) * 5.75, 0.4, Math.cos(a) * 5.75), i % 2 ? CREAM : RED]); const b = a + Math.PI / 32; if (i !== 30) st.push([box(1.14, 0.07, 0.05), I(Math.sin(b) * 5.75, 0.74, Math.cos(b) * 5.75, b), GOLD]); }
  // phần quay: trụ, mái sọc, diềm, đèn
  const sp = [[cyl(0.75, 0.75, 5.2, 24), I(0, 3.2, 0), CREAM], [cyl(1.05, 0.8, 0.5, 24), I(0, 5.5, 0), GOLD], [cyl(4.15, 4.15, 0.34, 48), I(0, 5.95, 0), TEAL], [cyl(4.25, 4.25, 0.07, 48), I(0, 6.14, 0), GOLD], [new THREE.SphereGeometry(0.32, 20, 14), I(0, 8.1, 0), GOLD]];
  for (let i = 0; i < 16; i++) { const cone = new THREE.ConeGeometry(4.25, 1.8, 3, 1, true, (i / 16) * Math.PI * 2, Math.PI / 8); sp.push([cone, I(0, 7.05, 0), i % 2 ? CREAM : RED]); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; sp.push([box(0.5, 1.1, 0.06), I(Math.sin(a) * 0.76, 2.2, Math.cos(a) * 0.76, a), i % 2 ? RED : TEAL], [new THREE.SphereGeometry(0.17, 14, 10), I(Math.sin(a) * 0.8, 3.4, Math.cos(a) * 0.8), GOLD]); }
  const put = (l, p) => { const o = new THREE.Mesh(mergeColored(THREE, l), m); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, A2 = !!W.arch; if (A2) W.arch.at('dq_de', SPOT.x, root.position.y, SPOT.z, gate); else put(st, root);
  const spin = new THREE.Group(); root.add(spin); if (A2) spin.add(archMove('dq_quay')); else { put(sp, spin);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff0b0' }), 32); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; bulbs.setMatrixAt(i, I(Math.sin(a) * 4.2, 5.95, Math.cos(a) * 4.2)); } spin.add(bulbs); }
  // ghế đôi treo xích, nhìn theo chiều quay (+x của cánh tay)
  const chair = (c) => mergeColored(THREE, [[box(0.8, 0.1, 2.5), I(0, 0, 0), c], [box(0.1, 0.75, 2.5), I(-0.42, 0.36, 0, 0, 0, 0.14), c], [box(0.12, 0.12, 2.56), I(-0.49, 0.76, 0), GOLD], [box(0.12, 0.08, 2.5), I(0.42, 0.42, 0), GOLD],
    ...[-1.28, 1.28].flatMap((z) => [[box(0.8, 0.42, 0.07), I(0, 0.2, z), CREAM], [cyl(0.022, 0.022, LEN, 6), I(0, LEN / 2, z * 0.93, 0, z > 0 ? -0.05 : 0.05), NAVY]])]);
  const CH = A2 ? [] : [TEAL, RED, GOLD, NAVY].map(chair), arms = Array.from({ length: ARMS }, (_, i) => { const a = new THREE.Group(); a.rotation.y = (i / ARMS) * Math.PI * 2; spin.add(a); const p = new THREE.Group(); p.position.set(0, TOP, RIM); a.add(p); const s = A2 ? archMove('dq_ghe', ['#2aa79a', '#f2705c', '#f7b733', '#4a86d8'][i % 4]) : new THREE.Mesh(CH[i % 4], m); s.position.y = -LEN; s.castShadow = true; p.add(s); return { p, s, a: a.rotation.y }; });
  W.colliders.push({ x: SPOT.x, z: SPOT.z, r: SPOT.r });
  const ex = SPOT.x + Math.sin(gate) * 7.1, ez = SPOT.z + Math.cos(gate) * 7.1; W.triggers.push({ id: 'carousel', x: ex, z: ez, r: 2.2 });
  let last = 0, w = 0.16, riders = 0;
  W.updaters.push((t) => { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; w += ((riders ? 0.85 : 0.16) - w) * Math.min(1, dt * 0.45); spin.rotation.y += w * dt; const k = w * w * 0.62; arms.forEach((A, i) => { A.p.rotation.x = -k - Math.sin(t * 1.3 + i) * 0.012; }); });
  return {
    seat(i) { const A = arms[i >> 1], z = i % 2 ? 0.66 : -0.66; return { kind: 'spin', i, get face() { return A.a + spin.rotation.y + Math.PI / 2; }, at(out) { A.s.updateWorldMatrix(true, false); return A.s.localToWorld(out.set(0.05, 0.07, z)); }, exit: [ex, ez] }; },
    riders(n) { riders = n; },
  };
}
