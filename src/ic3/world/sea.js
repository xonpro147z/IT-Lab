// Biển quanh IT Island: đàn cá heo nhảy khỏi mặt nước gần bờ, cá voi nổi lên phun nước ở ngoài khơi.
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, flatShading: true, ...o });
function dolphin() {
  const g = new THREE.Group(), body = M('#7f9db5'), belly = M('#e6eef3');
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), body); b.scale.set(0.75, 0.72, 2.2); g.add(b);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6), belly); bl.scale.set(0.62, 0.45, 1.9); bl.position.set(0, -0.16, 0.05); g.add(bl);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 8), body); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.08, 1.4); g.add(beak);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 4), body); fin.position.set(0, 0.5, -0.1); fin.rotation.x = -0.5; fin.scale.z = 0.3; g.add(fin);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.25), body); f.position.set(s * 0.42, -0.18, 0.45); f.rotation.z = s * -0.5; g.add(f); }
  const tail = new THREE.Group(); tail.position.set(0, 0, -1.15); g.add(tail);
  const ts = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 6), body); ts.rotation.x = -Math.PI / 2; ts.position.z = -0.25; tail.add(ts);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.32), body); fl.position.z = -0.62; tail.add(fl);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), M('#111')); e.position.set(s * 0.33, 0.08, 1.05); g.add(e); }
  g.userData.tail = tail; g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function whale() {
  const g = new THREE.Group(), body = M('#3d5a73'), belly = M('#d7e1e8');
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), body); b.scale.set(1.1, 0.85, 3.6); g.add(b);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), belly); bl.scale.set(0.95, 0.55, 3.3); bl.position.y = -0.45; g.add(bl);
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 2.2), M('#c3cfd8')); r.position.set(0, -1.05, 1.0 + i * 0.05); r.rotation.z = (i - 3) * 0.06; g.add(r); } // rãnh bụng
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), body); fin.position.set(0, 1.2, -2.6); fin.scale.z = 0.4; g.add(fin);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.7), body); f.position.set(s * 2.0, -0.6, 1.6); f.rotation.set(0, s * 0.4, s * -0.4); g.add(f); }
  const tail = new THREE.Group(); tail.position.set(0, 0, -5.4); g.add(tail);
  const ts = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.4, 8), body); ts.rotation.x = -Math.PI / 2; ts.position.z = -0.8; tail.add(ts);
  for (const s of [-1, 1]) { const fl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.0), body); fl.position.set(s * 1.0, 0, -2.0); fl.rotation.y = s * -0.35; tail.add(fl); }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), M('#111')); e.position.set(s * 1.45, -0.2, 3.0); g.add(e); }
  // tia nước phun
  const spout = new THREE.Group(); spout.position.set(0, 1.3, 2.4); g.add(spout);
  const sm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false });
  for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), sm); d.userData.k = i / 9; spout.add(d); }
  spout.visible = false; g.userData.tail = tail; g.userData.spout = spout;
  g.traverse((o) => { if (o.isMesh && o.material !== sm) o.castShadow = true; });
  return g;
}

export function createSea({ scene, audio, P }) {
  const SEA = -0.85, pods = [], whales = [];
  // 3 đàn cá heo: bãi biển phía tây, ngoài cầu, quanh Đảo Học đường
  for (const [cx, cz, r] of [[-122, -10, 14], [-62, 128, 12], [228, -160, 10]]) {
    const c = r ? { x: cx, z: cz } : null;
    const pod = { c: c || { x: 0, z: 0 }, r: r || 118, a: Math.random() * 6, sp: r ? 0.12 : 0.05, list: [] };
    for (let i = 0; i < 3; i++) { const d = dolphin(); scene.add(d); pod.list.push({ m: d, off: i * 1.7, ph: Math.random() * 6, jump: 0, next: 1 + Math.random() * 4 + i }); }
    pods.push(pod);
  }
  for (const [cx, cz, r, a0, sp] of [[-155, 55, 38, 2.5, 0.045], [40, 172, 34, 5.4, -0.05]]) { const w = whale(); scene.add(w); whales.push({ m: w, cx, cz, r, a: a0, sp, next: 4 + Math.random() * 6, t: 0 }); }
  let splashCool = 0;
  function update(dt, t) {
    splashCool -= dt;
    for (const pod of pods) {
      pod.a += pod.sp * dt;
      for (const d of pod.list) {
        const a = pod.a - d.off * 0.08, rr = pod.r + Math.sin(t * 0.3 + d.ph) * 3;
        const x = pod.c.x + Math.cos(a) * rr, z = pod.c.z + Math.sin(a) * rr;
        const dx = -Math.sin(a) * Math.sign(pod.sp), dz = Math.cos(a) * Math.sign(pod.sp);
        d.next -= dt; let y = SEA - 0.7, pitch = 0;
        if (d.next <= 0 && d.jump <= 0) { d.jump = 1.3; d.next = 3 + Math.random() * 5; }
        if (d.jump > 0) { d.jump -= dt; const k = 1 - d.jump / 1.3; y = SEA - 0.5 + Math.sin(k * Math.PI) * 2.6; pitch = -Math.cos(k * Math.PI) * 0.9; if (d.jump <= 0 && splashCool <= 0 && Math.hypot(P.pos.x - x, P.pos.z - z) < 45) { audio.sfx('splash', { x, z }, 45); splashCool = 0.6; } }
        d.m.position.set(x, y, z); d.m.rotation.set(pitch, Math.atan2(dx, dz), 0); d.m.userData.tail.rotation.x = Math.sin(t * 8 + d.ph) * 0.35;
        d.m.visible = d.jump > 0 || Math.sin(t * 1.3 + d.ph) > -0.3; // lúc lặn lúc nổi
      }
    }
    for (const w of whales) {
      w.a += w.sp * dt; w.next -= dt;
      const x = w.cx + Math.cos(w.a) * w.r, z = w.cz + Math.sin(w.a) * w.r, dir = Math.sign(w.sp);
      let y = SEA - 2.2;
      if (w.next <= 0) { w.t += dt; const k = Math.min(1, w.t / 9); y = SEA - 2.2 + Math.sin(k * Math.PI) * 1.9; w.m.userData.spout.visible = k > 0.3 && k < 0.6; if (k >= 1) { w.t = 0; w.next = 10 + Math.random() * 10; } }
      else w.m.userData.spout.visible = false;
      w.m.position.set(x, y, z); w.m.rotation.y = Math.atan2(-Math.sin(w.a) * dir, Math.cos(w.a) * dir);
      w.m.userData.tail.rotation.x = Math.sin(t * 1.2) * 0.25;
      if (w.m.userData.spout.visible) w.m.userData.spout.children.forEach((s) => { const k = (s.userData.k + t * 0.9) % 1; s.position.set(Math.sin(k * 12) * 0.3 * k, k * 5, Math.cos(k * 9) * 0.3 * k); s.scale.setScalar(0.5 + k * 1.6); s.material.opacity = 0.8 * (1 - k); });
    }
  }
  return { update };
}
