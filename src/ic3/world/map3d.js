// Bản đồ 3D: đảo thu nhỏ, kéo để xoay, lăn chuột để phóng. Nền dùng lại tranh bản đồ 2D, nhà cửa dùng lại bộ mô hình của đảo.
// Chỉ vẽ khi có thay đổi (kéo, phóng, mở) nên không ngốn máy lúc đứng yên.
import * as THREE from 'three';
import { stage } from './perf.js';
import { put, kbox } from './isle.js';

let S = null; // cảnh giữ lại giữa các lần mở
const V = { yaw: 0.35, pitch: 0.95, dist: 1, x: null, z: null };
// trả về cùng bộ hàm với bản đồ 2D trong mapui.js: at(x, z, cao) → điểm ảnh, zoom, turn, look, close
export function openMap3D({ slot, box, art, W, ISLANDS, MX, MZ, span, ask: placed, onPick }) {
  const r = stage(THREE, 'map', slot), cv = r.domElement, w = box.clientWidth, h = box.clientHeight; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false);
  if (!S) S = build(W, ISLANDS, MX, MZ, span); S.tex.image = art; S.tex.needsUpdate = true; V.x = MX; V.z = MZ; V.dist = 1;
  const cam = new THREE.PerspectiveCamera(32, w / h, 10, 2400), v = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ground = (x, z) => (W.hAt && Math.hypot(x, z) < ISLANDS[0].r ? W.hAt(x, z) : 0);
  let raf = 0, dead = false, drag = null;
  function draw() { raf = 0; if (dead) return; V.dist = Math.max(0.22, Math.min(1.15, V.dist)); V.x = Math.max(MX - span, Math.min(MX + span, V.x)); V.z = Math.max(MZ - span, Math.min(MZ + span, V.z)); const d = span * 3.05 * V.dist; cam.position.set(V.x + Math.sin(V.yaw) * Math.cos(V.pitch) * d, Math.sin(V.pitch) * d, V.z + Math.cos(V.yaw) * Math.cos(V.pitch) * d); cam.lookAt(V.x, 0, V.z); cam.updateMatrixWorld(); r.render(S.sc, cam); placed(); }
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const hit = (e) => { const b = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam); return ray.ray.intersectPlane(plane, v); };
  cv.style.cssText = 'width:100%;height:100%;cursor:grab;touch-action:none'; cv.oncontextmenu = (e) => e.preventDefault();
  // kéo: dời bản đồ; kéo bằng chuột phải hoặc giữ Shift: xoay
  cv.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, yaw: V.yaw, pitch: V.pitch, vx: V.x, vz: V.z, turn: e.button === 2 || e.shiftKey, moved: false }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true; if (!drag.moved) return;
    if (drag.turn) { V.yaw = drag.yaw - dx * 0.007; V.pitch = Math.max(0.45, Math.min(1.5, drag.pitch + dy * 0.005)); } else { const k = (span * 3.05 * V.dist * 2 * Math.tan(0.279)) / h, a = -dx * k, b = (-dy * k) / Math.sin(V.pitch); V.x = drag.vx + a * Math.cos(V.yaw) + b * Math.sin(V.yaw); V.z = drag.vz - a * Math.sin(V.yaw) + b * Math.cos(V.yaw); } ask(); };
  cv.onpointerup = (e) => { const d = drag; drag = null; if (d && !d.moved && !d.turn && hit(e)) onPick(v.x, v.z); };
  cv.onpointercancel = () => (drag = null);
  cv.onwheel = (e) => { e.preventDefault(); V.dist *= Math.exp(e.deltaY * 0.0012); ask(); };
  draw(); return { at(x, z, up = 6) { v.set(x, ground(x, z) + up, z).project(cam); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; }, zoom(f) { V.dist /= f; ask(); }, turn(a) { V.yaw += a; ask(); }, look(x, z, near) { V.x = x; V.z = z; if (near) V.dist = Math.min(V.dist, 0.5); ask(); }, close() { dead = true; if (raf) cancelAnimationFrame(raf); cv.onpointerdown = cv.onpointermove = cv.onpointerup = cv.onwheel = cv.oncontextmenu = null; } };
}
function build(W, ISLANDS, MX, MZ, span) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#58b9e4'); sc.add(new THREE.HemisphereLight('#ffffff', '#c9b88f', 2.2)); const sun = new THREE.DirectionalLight('#fff0d6', 2); sun.position.set(-150, 260, 120); sc.add(sun);
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); sc.add(o); return o; }, lam = (c) => new THREE.MeshLambertMaterial({ color: c }), tex = new THREE.CanvasTexture(document.createElement('canvas')); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sea = add(new THREE.CircleGeometry(span * 6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#58b9e4' }), MX, -7, MZ); sea.renderOrder = -1;
  const sand = lam('#ecd9a2'), rock = lam('#b99a6b');
  ISLANDS.forEach((I, i) => {
    add(new THREE.CircleGeometry(I.r + 9, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fdcf0', transparent: true, opacity: 0.6, depthWrite: false }), I.x, -6.8 + i * 0.05, I.z);
    add(new THREE.CylinderGeometry(I.r + 0.6, I.r + 4, 6, 64, 1, true), sand, I.x, -3.1, I.z); add(new THREE.CylinderGeometry(I.r + 4, I.r + 5, 1.2, 64, 1, true), rock, I.x, -6.4, I.z);
    // mặt đảo: lưới tròn, đảo chính nhô theo độ cao thật; ảnh lấy từ tranh bản đồ
    const g = new THREE.RingGeometry(0.01, I.r + 0.6, 72, i ? 1 : 40).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k) + I.x, z = p.getZ(k) + I.z; if (!i && W.hAt && Math.hypot(x, z) < I.r - 1) p.setY(k, W.hAt(x, z)); u.setXY(k, 0.5 + (x - MX) / (2 * span), 0.5 - (z - MZ) / (2 * span)); }
    g.computeVertexNormals(); add(g, new THREE.MeshLambertMaterial({ map: tex }), I.x, 0, I.z);
  });
  for (const s of W.segs || []) { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); add(kbox(L, 0.8, s.w * 2), lam('#a77b52'), (s.a[0] + s.b[0]) / 2, 0.2, (s.a[1] + s.b[1]) / 2).rotation.y = -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); }
  const K = (n, x, z, ry, s, t) => { try { put(n, sc, x, W.hAt && Math.hypot(x, z) < 88 ? W.hAt(x, z) : 0, z, ry, s, t); } catch {} }, face = (x, z) => Math.atan2(-x, -z); // thiếu mô hình nào thì bỏ qua mô hình đó
  for (const [n, x, z, s] of [['study', -20, -15, 1.25], ['arena', 22, -16, 1.1], ['shop', -18, 15, 1.5], ['board', 17, 15, 1.7], ['garage', -13, 33, 1.4], ['stage', 0, -62, 1.2], ['barn', 38, 60, 1.5], ['mill', 60, 16, 1.4], ['gtower', 0, 84, 1.3], ['slide', -52, -44, 2], ['goal', -36, -66, 1.8]]) K(n, x, z, face(x, z), s);
  const box = (w, h, d, c, x, z, rc) => { add(kbox(w, h, d), lam(c), x, h / 2, z); add(new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4), lam(rc), x, h + h * 0.2, z).scale.set(w, h * 0.42, d); };
  box(46, 11, 13, '#fbe6b8', 138, -186, '#c9553d'); box(26, 9, 20, '#e9eef4', 184, -158, '#4d7fb8'); box(15, 7, 11, '#eaf4ee', 90, -157, '#3f9a86'); const H = ISLANDS[3]; if (H) box(10, 5.5, 9, '#fff4dc', H.x, H.z, '#c0533a');
  // đu quay
  add(new THREE.CylinderGeometry(1, 1, 7, 12), lam('#fff3dc'), -62, 3.5, 40); add(new THREE.ConeGeometry(6.4, 3, 16), lam('#d8433f'), -62, 8, 40); add(new THREE.CylinderGeometry(6.4, 6.4, 0.7, 24), lam('#1f9aa8'), -62, 6.3, 40);
  let q = 9; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, T = ['tree0', 'tree1', 'tree2'];
  for (let i = 0, n = 0; i < 700 && n < 46; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 84, x = Math.cos(a) * d, z = Math.sin(a) * d; if (x < -66 || (W.occD && W.occD(x, z) < 1.5)) continue; n++; K(T[n % 3], x, z, a * 5, 1.15 + rnd() * 0.5, n % 9 === 4 ? '!#ff9cc0' : undefined); }
  for (let i = 0; i < 6; i++) K('palm' + (i % 2), -76 + (i % 3) * 4, -14 + i * 7, i, 1.4);
  return { sc, tex };
}
