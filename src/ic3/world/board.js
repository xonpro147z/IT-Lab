// Cờ thám hiểm: cả phòng cùng trả lời một câu, ai đúng thì tung xúc xắc và đi. Luật thuần ở đây, bàn cờ 3D bên dưới.
import * as THREE from 'three';
import { stage, mergeColored } from './perf.js';
import { makeAvatar, animate, disposeAvatar } from './avatar.js';

export const LAST = 30;
export const JUMP = { 4: 9, 11: 17, 19: 25, 14: 8, 22: 16, 28: 21 }; // ô có cầu vồng (lên) và ô có vũng bùn (xuống)
// từ ô pos đi d bước: [ô dừng chân, ô cuối cùng sau khi trượt]
export function walk(pos, d) { const n = Math.min(LAST, Math.max(0, pos | 0) + Math.max(0, d | 0)); return [n, JUMP[n] || n]; }
// toạ độ ô i: đường rắn bò 5 hàng, ô 0 là vạch xuất phát
export function cellAt(i) { const k = Math.max(0, i - 1), r = Math.floor(k / 6), c = k % 6, x = r % 2 ? 5 - c : c; return i === 0 ? [-7.6, 5.2] : [-4.75 + x * 1.9 + 0.6, 5.2 - r * 2.3]; }

export function createBoard3D(host) {
  const slot = document.createElement('canvas'); slot.className = 'bd-cv'; host.appendChild(slot);
  const r = stage(THREE, 'board', slot), cv = r.domElement; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = !globalThis.THL_LOW; r.setPixelRatio(Math.min(devicePixelRatio || 1, globalThis.THL_LOW ? 1 : 1.5));
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#a9dcf5'); sc.add(new THREE.HemisphereLight('#ffffff', '#b9a98c', 2)); const sun = new THREE.DirectionalLight('#fff0d8', 2.4); sun.position.set(-7, 14, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9 }); sc.add(sun);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 120), C = (h) => new THREE.Color(h), at = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  // đảo nhỏ nổi, ô cờ, cầu vồng, vũng bùn, cây
  const l = [[new THREE.CylinderGeometry(10.6, 9.4, 0.9, 56), at(0, -0.62, 0.4), C('#8dc55a')], [new THREE.CylinderGeometry(9.4, 5, 2.2, 40), at(0, -2.1, 0.4), C('#b98a58')]], own = [], TINT = ['#fff6e2', '#ffd9a0', '#bfe3f7', '#f9c9c4', '#cfe9b4', '#ddd0f4'];
  for (let i = 0; i <= LAST; i++) { const [x, z] = cellAt(i), up = JUMP[i] > i, dn = JUMP[i] < i; l.push([new THREE.CylinderGeometry(i && i < LAST ? 0.78 : 1.05, i && i < LAST ? 0.84 : 1.12, 0.22, 28), at(x, -0.06, z), C(i === LAST ? '#f2bd3d' : i === 0 ? '#ffffff' : up ? '#5fc46b' : dn ? '#9a7250' : TINT[i % 6])]); }
  for (let i = 0; i < LAST; i++) { const [x, z] = cellAt(i), [X, Z] = cellAt(i + 1); for (const k of [0.4, 0.5, 0.6]) l.push([new THREE.SphereGeometry(0.075, 8, 6), at(x + (X - x) * k, -0.13, z + (Z - z) * k), C('#fffbe8')]); }
  for (const [a, b] of Object.entries(JUMP)) if (b > a) { const [x, z] = cellAt(+a), [X, Z] = cellAt(b), D = Math.hypot(X - x, Z - z); ['#ff6b5e', '#ffc845', '#4fb6f0'].forEach((c, k) => { const m = [0, 1, 2].map((q) => new THREE.Vector3(x + (X - x) * (q / 2), [0.05, D * 0.62 + 0.4 - k * 0.24, 0.05][q], z + (Z - z) * (q / 2))); l.push([new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(...m), 24, 0.065, 8), at(0, 0, 0), C(c)]); }); }
  let q = 5; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = 8.6 + rnd() * 1.5, x = Math.sin(a) * d, z = Math.cos(a) * d + 0.4, s = 0.7 + rnd() * 0.5; if (z > 5.5 && Math.abs(x) < 7 || x < -6 && z > 3) continue; l.push([new THREE.CylinderGeometry(0.09, 0.13, 0.7 * s, 8), at(x, 0.15, z), C('#8a6240')]); for (const [ox, oy, rr] of [[0, 0.85, 0.5], [0.24, 0.66, 0.34], [-0.24, 0.7, 0.36]]) l.push([new THREE.IcosahedronGeometry(rr * s, 2), at(x + ox * s, oy * s + 0.1, z), C(i % 4 ? '#4f9e4a' : '#f0a3bd')]); }
  { const [x, z] = cellAt(LAST); l.push([new THREE.CylinderGeometry(0.05, 0.05, 3, 8), at(x + 0.85, 1.4, z - 0.4), C('#ffffff')], [new THREE.BoxGeometry(1.1, 0.7, 0.04), at(x + 1.42, 2.5, z - 0.4), C('#d8433f')]); }
  const board = new THREE.Mesh(mergeColored(THREE, l), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); board.castShadow = board.receiveShadow = true; sc.add(board); own.push(board); for (const [g] of l) g.dispose();
  // số ô: một ảnh chung cho cả bàn
  const c = document.createElement('canvas'); c.width = 768; c.height = 768; const g = c.getContext('2d'); g.font = '900 78px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2a5c';
  const P = [], U = [], ix = []; for (let i = 1; i <= LAST; i++) { const u = (i % 6) * 128, w = Math.floor(i / 6) * 128, [x, z] = cellAt(i), n = P.length / 3; g.fillText(i === LAST ? 'Đích' : i, u + 64, w + 68, 116); for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { P.push(x + a * 0.5, 0.06, z + b * 0.5); U.push((u + 64 + a * 60) / 768, 1 - (w + 64 + b * 60) / 768); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ng.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); ng.setIndex(ix); const nt = new THREE.CanvasTexture(c); nt.colorSpace = THREE.SRGBColorSpace; nt.anisotropy = 4; const nums = new THREE.Mesh(ng, new THREE.MeshBasicMaterial({ map: nt, transparent: true, depthWrite: false })); sc.add(nums); own.push(nums);
  // xúc xắc
  const face = (n) => { const k = document.createElement('canvas'); k.width = k.height = 96; const t = k.getContext('2d'); t.fillStyle = '#fffdf6'; t.fillRect(0, 0, 96, 96); t.fillStyle = n === 1 ? '#d8433f' : '#2c4a78'; for (const [x, y] of { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] }[n]) { t.beginPath(); t.arc(22 + x * 26, 22 + y * 26, 9, 0, 7); t.fill(); } const x = new THREE.CanvasTexture(k); x.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: x, roughness: 0.4 }); };
  const die = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), [1, 6, 2, 5, 3, 4].map(face)); die.castShadow = true; die.visible = false; sc.add(die); own.push(die);
  const UP = { 1: [0, 0, Math.PI / 2], 6: [0, 0, -Math.PI / 2], 2: [0, 0, 0], 5: [Math.PI, 0, 0], 3: [-Math.PI / 2, 0, 0], 4: [Math.PI / 2, 0, 0] }; // xoay để mặt n ngửa lên

  const tok = new Map(); let t0 = performance.now(), raf = 0, dead = false, myId = null, dt0 = t0, dieT = -9, dieN = 1, endId = null, up = 0, upT = 0;
  const spot = (i, k, n) => { const [x, z] = cellAt(i), a = (k / Math.max(1, n)) * 6.283, d = n > 1 ? 0.42 : 0; return new THREE.Vector3(x + Math.sin(a) * d, 0.05, z + Math.cos(a) * d); };
  // P: [id, tên, ô hiện tại, ô trước khi đi, số xúc xắc, trạng thái]; moving: đang công bố kết quả vòng key
  function sync(Pl, look, me, moving, key) {
    myId = me; const ids = new Set(Pl.map((p) => p[0]));
    for (const [id, k] of tok) if (!ids.has(id)) { sc.remove(k.av); disposeAvatar(k.av); tok.delete(id); }
    Pl.forEach((p, i) => {
      let k = tok.get(p[0]); if (!k) { const av = makeAvatar({ ...look(p[0]), ride: 'none', aura: 'none' }, { name: p[1] }); av.scale.setScalar(0.43); k = { av, q: [], cell: moving ? p[3] : p[2], key: '' }; av.position.copy(spot(k.cell, i, Pl.length)); sc.add(av); tok.set(p[0], k); }
      k.i = i; k.n = Pl.length; if (k.key === key) return; k.key = key;
      if (!moving) { if (!k.q.length && k.cell !== p[2]) { k.cell = p[2]; k.av.position.copy(spot(k.cell, i, k.n)); } return; }
      k.q = []; if (p[4] > 0) { const [stop, fin] = walk(p[3], p[4]); for (let c = p[3] + 1; c <= stop; c++) k.q.push([c, 0.26, 0.5]); if (fin !== stop) k.q.push([fin, 0.9, fin > stop ? 3 : 0]); k.wait = 1.25; }
      if (p[0] === me && p[4] > 0) { dieN = p[4]; dieT = performance.now(); }
    });
  }
  const v = new THREE.Vector3(), look = new THREE.Vector3(0, 0, 0.6), eu = new THREE.Euler(), qt = new THREE.Quaternion();
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(0.06, (now - dt0) / 1000); dt0 = now; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const pr = r.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    for (const [id, k] of tok) {
      const u = k.av.userData; if (k.wait > 0) k.wait -= dt;
      else if (k.q.length) { const [c, dur, hop] = k.q[0]; if (!k.from) { k.from = k.av.position.clone(); k.u = 0; } k.u = Math.min(1, k.u + dt / dur); const to = spot(c, k.i, k.n); v.copy(k.from).lerp(to, k.u); v.y = 0.05 + Math.sin(k.u * Math.PI) * hop; k.av.rotation.y = Math.atan2(to.x - k.from.x, to.z - k.from.z); k.av.position.copy(v); if (k.u >= 1) { k.cell = c; k.q.shift(); k.from = null; } }
      else { k.av.position.lerp(spot(k.cell, k.i, k.n), Math.min(1, dt * 6)); k.av.rotation.y += Math.atan2(Math.sin(-k.av.rotation.y), Math.cos(-k.av.rotation.y)) * Math.min(1, dt * 5); }
      u.speed = k.q.length && !(k.wait > 0) ? 0.8 : 0; u.pose = endId === id ? 'cheer' : 'idle'; u.groundY = k.av.position.y; animate(k.av, dt);
    }
    const s = (now - dieT) / 1000; die.visible = s >= 0 && s < 2.6; if (die.visible) { const a = Math.min(1, s / 0.95), b = 1 - a; eu.set(...UP[dieN]); qt.setFromEuler(eu); die.quaternion.setFromEuler(new THREE.Euler(b * 14, b * 11, b * 8)).multiply(qt); die.position.set(6.9 - a * 0.4, 0.6 + Math.abs(Math.cos(a * 8)) * b * 2.6, 3.4 + b * 2); }
    // máy quay: nhìn cả bàn, hơi nghiêng về quân của em
    const me = tok.get(myId), mx = me ? me.av.position.x : 0, mz = me ? me.av.position.z : 0; up += (upT - up) * Math.min(1, dt * 3); v.set(mx * 0.16, 0, 0.9 + mz * 0.1); look.lerp(v, Math.min(1, dt * 1.5));
    const dist = Math.max(18.5, 21 / Math.max(0.6, cam.aspect * 0.62)) * (1 + up * 0.2), z = look.z + up * 4.6; /* up: bảng câu hỏi che nửa dưới thì lùi máy, đẩy bàn cờ lên */ cam.position.set(look.x + Math.sin((now - t0) / 9000) * 0.6, dist * 0.76, z + dist * 0.72); cam.lookAt(look.x, 0, z); r.render(sc, cam);
  }
  raf = requestAnimationFrame(frame);
  return { sync, end(id) { endId = id; }, lift(q) { upT = q ? 1 : 0; }, dispose() { dead = true; cancelAnimationFrame(raf); for (const k of tok.values()) disposeAvatar(k.av); for (const o of own) { o.geometry.dispose(); for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } } sun.shadow.map && sun.shadow.map.dispose(); cv.remove(); } };
}
