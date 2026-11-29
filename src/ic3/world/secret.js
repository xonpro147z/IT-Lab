// 🤫 Nhiệm vụ bí mật: tìm 5 "ngôi sao pháo hoa" giấu quanh hai đảo. Đủ 5 sao → mở khoá bắn pháo hoa (chỉ bắn được buổi tối).
// Pháo hoa của em cũng hiện trên máy các bạn đang ở cùng đảo (gửi kèm trạng thái nhân vật).
import * as THREE from 'three';

export function createSecret({ scene, W, P, store, toast, audio, modal, esc, isNight, onShow }) {
  const KEY = 'thl.ic3.secret';
  const data = () => Object.assign({ found: [], fw: 0 }, store.get(KEY, {}));
  const S = W.storeys, sch = S ? S.B : null, h = S ? S.h : 3.6;
  // vị trí 5 ngôi sao + câu đố gợi ý
  const SPOTS = [
    { id: 'roof', x: sch ? sch.x1 - 7.5 : 160, y: S ? (S.n - 1) * h + 1.2 : 12, z: sch ? sch.z0 + 2 : -195, hint: 'Lên tầng cao nhất của ngôi trường, vào lớp học cuối dãy và tìm ở góc phòng.' },
    { id: 'lib', x: sch ? sch.x0 + 6 + 9.6 + 8.6 : 130, y: 1.2, z: sch ? sch.z0 + 1.3 : -197, hint: 'Nơi có nhiều sách nhất trường – sau những kệ sách cao.' },
    { id: 'pier', x: -100, y: -0.2, z: 13.5, hint: 'Bơi ra cạnh cây cầu gỗ ở bãi biển, ngó xuống mặt nước.' },
    { id: 'stand', x: 148 + 13.5, y: 3.1, z: -114 + 10 + 3.4 + 3.3, hint: 'Hàng ghế cao nhất của khán đài sân bóng đá, ở phía cuối.' },
    { id: 'stage', x: W.stage ? W.stage.x : 0, y: W.stage ? W.stage.y + 1.3 : 2, z: W.stage ? W.stage.z - W.stage.d + 0.8 : -20, hint: 'Phía sau sân khấu biểu diễn trên đảo chính.' },
  ];
  const starGeo = new THREE.OctahedronGeometry(0.42, 0), stars = [];
  for (const sp of SPOTS) {
    const m = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: '#ffd54f', emissive: '#ffb300', emissiveIntensity: 1.3, metalness: 0.3, roughness: 0.3 }));
    m.position.set(sp.x, sp.y, sp.z); m.userData.sp = sp; scene.add(m);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ffe082', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(1.8); m.add(glow);
    stars.push(m);
  }
  const refresh = () => { const d = data(); stars.forEach((m) => (m.visible = !d.found.includes(m.userData.sp.id))); hud(); };
  function hud() {
    const d = data(); let el = document.getElementById('hudSecret');
    if (!d.found.length) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'hudSecret'; el.className = 'chip secretchip'; document.body.appendChild(el); el.onclick = openInfo; }
    el.innerHTML = d.found.length >= SPOTS.length ? '🎆 <b>Pháo hoa</b>' : `🤫 Nhiệm vụ bí mật <b>${d.found.length}/${SPOTS.length}</b>`;
  }
  function openInfo() {
    const d = data(), done = d.found.length >= SPOTS.length;
    if (done) return launch();
    modal(`<div class="big">🤫</div><h2>Nhiệm vụ bí mật</h2><p class="muted" style="margin:0 0 10px">Tìm đủ <b>5 ngôi sao pháo hoa</b> giấu quanh hai đảo để mở khoá <b>bắn pháo hoa</b> vào buổi tối!</p>
      <ol class="secret-list">${SPOTS.map((s) => `<li class="${d.found.includes(s.id) ? 'ok' : ''}">${d.found.includes(s.id) ? '⭐ <s>' + esc(s.hint) + '</s>' : '❔ ' + esc(s.hint)}</li>`).join('')}</ol>
      <button class="btn red" data-x>Đi tìm tiếp!</button>`, 'dlg');
  }
  // ---------- pháo hoa ----------
  const shells = [];
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const ptGeo = (n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); return g; };
  function rocket(x, z, col, delay = 0, remote = false) {
    const trail = new THREE.Points(ptGeo(1), new THREE.PointsMaterial({ map: dot, color: '#fff3c4', size: 1.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const N = 140, burst = new THREE.Points(ptGeo(N), new THREE.PointsMaterial({ map: dot, color: col, size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const vel = []; for (let i = 0; i < N; i++) { const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), s = 9 + Math.random() * 3; vel.push(r * Math.cos(th) * s, u * s, r * Math.sin(th) * s); }
    trail.frustumCulled = burst.frustumCulled = false; scene.add(trail); scene.add(burst); burst.visible = false;
    shells.push({ trail, burst, vel, x: x + (Math.random() - 0.5) * 6, z: z + (Math.random() - 0.5) * 6, y: 0.5, top: 13 + Math.random() * 7, t: -delay, st: 'up', remote });
  }
  function show(x, z, remote) {
    const cols = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#ff2d55', '#af52de', '#ffffff', '#ff9500'];
    for (let i = 0; i < 9; i++) rocket(x, z, cols[(i + Math.floor(Math.random() * 8)) % 8], i * 0.55, remote);
  }
  let cool = 0;
  function launch() {
    if (data().found.length < SPOTS.length) return openInfo();
    if (!isNight()) return toast('🌙 Pháo hoa chỉ bắn được vào buổi tối – đợi trời tối, hoặc đổi giờ ở ô thời gian phía trên nhé!', 4500);
    if (cool > 0) return toast('🎆 Đang nạp pháo hoa, chờ chút…');
    cool = 9; const d = data(); d.fw++; store.set(KEY, d);
    const x = P.pos.x + Math.sin(P.face) * 18, z = P.pos.z + Math.cos(P.face) * 18;
    show(x, z); lastShow = { x: Math.round(x), z: Math.round(z), n: Date.now() }; if (onShow) onShow(x, z);
    toast('🎆 Bùm! Pháo hoa của em đang thắp sáng bầu trời!', 3000);
  }
  let lastShow = null;
  function update(dt) {
    cool -= dt;
    for (const m of stars) if (m.visible) { m.rotation.y += dt * 1.6; m.position.y = m.userData.sp.y + Math.sin(performance.now() / 400) * 0.12;
      if (Math.hypot(P.pos.x - m.position.x, P.pos.z - m.position.z) < 1.5 && Math.abs((P.y || 0) + 0.8 - m.position.y) < 2.2) collect(m); }
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i]; s.t += dt; if (s.t < 0) continue;
      if (s.st === 'up') { s.y += dt * 26; s.trail.geometry.attributes.position.setXYZ(0, s.x, s.y, s.z); s.trail.geometry.attributes.position.needsUpdate = true; if (s.t < dt * 1.5) audio.sfx('whoosh') ; if (s.y >= s.top) { s.st = 'boom'; s.t = 0; s.trail.visible = false; s.burst.visible = true; audio.sfx('boom'); } }
      else { const a = s.burst.geometry.attributes.position, k = s.t; for (let j = 0; j < s.vel.length / 3; j++) a.setXYZ(j, s.x + s.vel[j * 3] * k * (1 - k * 0.25), s.top + s.vel[j * 3 + 1] * k * (1 - k * 0.25) - 4 * k * k, s.z + s.vel[j * 3 + 2] * k * (1 - k * 0.25)); a.needsUpdate = true; s.burst.material.opacity = Math.max(0, 1 - k / 2.2); s.burst.material.size = 1.5 - k * 0.3;
        if (k > 2.3) { scene.remove(s.trail); scene.remove(s.burst); s.trail.geometry.dispose(); s.burst.geometry.dispose(); shells.splice(i, 1); } }
    }
  }
  function collect(m) {
    const d = data(), id = m.userData.sp.id; if (d.found.includes(id)) return;
    d.found.push(id); store.set(KEY, d); m.visible = false; audio.sfx('star') ; refresh();
    const n = d.found.length;
    if (n === 1) toast('⭐ Em vừa tìm thấy một NGÔI SAO BÍ MẬT! Bấm nút 🤫 trên màn hình để xem gợi ý 4 sao còn lại.', 6000);
    else if (n < SPOTS.length) toast(`⭐ Tìm thấy sao bí mật ${n}/${SPOTS.length}!`, 3500);
    else { toast('🎆 Đủ 5 sao! Em đã mở khoá PHÁO HOA – tối nay bấm nút 🎆 để bắn nhé!', 7000); if (isNight()) launch(); }
  }
  refresh();
  return { refresh, debug: () => shells.map((s) => [s.st, +s.y.toFixed(1), +s.t.toFixed(2), s.burst.visible]), update, launch, show, unlocked: () => data().found.length >= SPOTS.length, last: () => lastShow, hints: SPOTS.map((s) => s.hint) };
}
