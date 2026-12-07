// IT Island – các hoạt động: ngồi ghế (sân khấu, ghế đá, ghế bãi biển, khúc gỗ lửa trại), xích đu, bập bênh, cầu trượt,
// câu cá (ao vịt, cầu cảng), nhặt vỏ sò trên bãi biển, đá bóng, chơi đàn piano trên sân khấu.
import * as THREE from 'three';

export const CATCH = {
  pond: [['fish', 46], ['carp', 30], ['goldfish', 8], ['trash', 16]],
  sea: [['fish', 34], ['crab', 20], ['shrimp', 20], ['starfish', 10], ['trash', 16]],
};
// bài hát dân gian / cổ truyền (không còn bản quyền) – chỉ ghi tên nốt
export const SONGS = [
  { name: 'Kìa con bướm vàng (giai điệu Frère Jacques)', notes: 'C D E C C D E C E F G E F G G A G F E C G A G F E C C G3 C C G3 C' },
  { name: 'Twinkle Twinkle Little Star', notes: 'C C G G A A G F F E E D D C G G F F E E D G G F F E E D C C G G A A G F F E E D D C' },
  { name: 'Happy Birthday (giai điệu truyền thống)', notes: 'G3 G3 A3 G3 C B3 G3 G3 A3 G3 D C G3 G3 G E C B3 A3 F F E C D C' },
];
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const VN = { C: 'Đô', D: 'Rê', E: 'Mi', F: 'Fa', G: 'Son', A: 'La', B: 'Si' };
const KEYS = [['KeyA', 60, 'C'], ['KeyW', 61, ''], ['KeyS', 62, 'D'], ['KeyE', 63, ''], ['KeyD', 64, 'E'], ['KeyF', 65, 'F'], ['KeyT', 66, ''], ['KeyG', 67, 'G'], ['KeyY', 68, ''], ['KeyH', 69, 'A'], ['KeyU', 70, ''], ['KeyJ', 71, 'B'], ['KeyK', 72, 'C']];
const pickW = (list) => { const tot = list.reduce((a, b) => a + b[1], 0); let r = Math.random() * tot; for (const [k, w] of list) { r -= w; if (r <= 0) return k; } return list[0][0]; };

export function createActivities(C) {
  const { scene, W, P, audio } = C;
  const A = { mode: null }; // sit | slide | fish | piano
  let trigTick = 0;

  // ---------- ngồi ----------
  const v = new THREE.Vector3();
  function seatPos(s, out) {
    if (s.kind === 'swing') { out.set(0, -2.8 + 0.07, 0); s.piv.localToWorld(out); return out; }
    if (s.kind === 'seesaw') { out.set(s.side * 2.15, 0.12, 0); s.b.localToWorld(out); return out; }
    return out.set(s.x, s.y, s.z);
  }
  function sit(i, custom) {
    const s = custom || W.seats[i]; if (!s) return;
    A.mode = 'sit'; A.seat = s; P.target = null; P.vel.set(0, 0, 0); P.lock = false;
    seatPos(s, v); P.pos.set(v.x, 0, v.z); P.face = s.face; C.setPose('sit'); audio.sfx('seat');
    if (s.kind === 'swing') audio.sfx('creak');
    if (s.kind !== 'pc') C.toast(s.kind === 'swing' ? '🎠 Đang đu xích đu – bấm phím di chuyển để đứng dậy' : s.kind === 'seesaw' ? '⚖️ Rủ thêm một bạn ngồi đầu bên kia nhé!' : '🪑 Bấm phím di chuyển (W A S D) để đứng dậy');
  }
  function standUp() {
    if (!A.mode) return; const m = A.mode;
    if (m === 'fish') endFish(true);
    if (m === 'hoop') endHoop();
    if (m === 'piano') { const o = document.getElementById('ovModal'); if (o && o.dataset.piano) o.hidden = true; }
    if (m === 'sit' || m === 'piano') { const s = A.seat || { face: P.face }, k = s.kind === 'pc' ? -1.2 : 1.1; P.pos.x += Math.sin(s.face) * k; P.pos.z += Math.cos(s.face) * k; }
    A.mode = null; A.seat = null; P.lock = false; P.y = P.ground = C.groundAt(P.pos.x, P.pos.z); C.setPose('idle');
  }

  // ---------- cầu trượt ----------
  function slide() {
    const S = W.slide; if (!S) return; A.mode = 'slide'; A.t = 0; P.lock = true; P.target = null; P.vel.set(0, 0, 0); P.face = 0;
    P.pos.set(S.ladder[0], 0, S.ladder[1]); C.setPose('idle');
  }
  const ease = (x) => x * x * (3 - 2 * x);
  function updSlide(dt) {
    const S = W.slide; A.t += dt; const t = A.t;
    if (t < 1.2) { const k = t / 1.2; P.pos.z = S.ladder[1] + (S.top[2] - S.ladder[1]) * k; P.y = S.top[1] * k; C.player().userData.speed = 0.6; }
    else if (t < 1.5) { const k = (t - 1.2) / 0.3; P.pos.z = S.top[2] + (S.start[2] - S.top[2]) * k; P.y = S.top[1]; C.setPose('sit'); if (!A.whee) { A.whee = true; audio.sfx('whee'); } }
    else if (t < 2.6) { const k = ease((t - 1.5) / 1.1); P.pos.z = S.start[2] + (S.end[2] - S.start[2]) * k; P.y = S.start[1] + (S.end[1] - S.start[1]) * k; }
    else if (t < 2.9) { const k = (t - 2.6) / 0.3; P.pos.z = S.end[2] + (S.out[1] - S.end[2]) * k; P.y = Math.max(0, S.end[1] * (1 - k)); C.setPose('cheer'); }
    else { A.mode = null; A.whee = false; P.lock = false; P.y = 0; C.setPose('idle'); C.markDaily && C.markDaily('play'); }
    P.pos.x = S.ladder[0]; P.ground = P.y;
  }

  // ---------- câu cá ----------
  let rod = null, bob = null, line = null;
  function makeRod() {
    const g = new THREE.Group(); const m1 = new THREE.MeshStandardMaterial({ color: '#8d6e63' }); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 2.4, 6), m1); p.position.set(0, -0.9, 1.0); p.rotation.x = 1.15; g.add(p);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), new THREE.MeshStandardMaterial({ color: '#b0bec5', metalness: 0.6 })); reel.position.set(0.06, -0.95, 0.15); reel.rotation.z = Math.PI / 2; g.add(reel);
    g.userData.tip = new THREE.Object3D(); g.userData.tip.position.set(0, -0.9 + Math.cos(1.15) * 1.2, 1.0 + Math.sin(1.15) * 1.2); g.add(g.userData.tip); return g;
  }
  function startFish(spot) {
    standUp(); A.mode = 'fish'; A.spot = spot; A.fs = 'idle'; P.target = null; P.vel.set(0, 0, 0);
    P.pos.set(spot.x, 0, spot.z); P.face = spot.face; C.setPose('fish');
    rod = makeRod(); C.player().userData.arms[1].add(rod);
    bob = new THREE.Group(); const top = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e53935' })); const bot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff' })); bob.add(top, bot); bob.visible = false; scene.add(bob);
    line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })); line.frustumCulled = false; line.visible = false; scene.add(line);
    cast();
  }
  function cast() {
    const s = A.spot, d = s.water === 'sea' ? 5 : 3.2;
    A.fs = 'wait'; A.t = 0; A.wait = 2.2 + Math.random() * 4; A.bobAt = new THREE.Vector3(s.x + Math.sin(s.face) * d, s.water === 'sea' ? -0.8 : 0.08, s.z + Math.cos(s.face) * d);
    bob.position.copy(A.bobAt); bob.visible = true; line.visible = true; audio.sfx('splash', A.bobAt, 20); C.setPose('fish');
  }
  function endFish(silent) {
    if (rod && rod.parent) rod.parent.remove(rod); if (bob) scene.remove(bob); if (line) scene.remove(line); rod = bob = line = null;
    if (!silent) C.setPose('idle');
  }
  function reel() {
    if (A.fs !== 'bite') return false;
    A.fs = 'reel'; A.t = 0; audio.sfx('reel');
    const item = pickW(CATCH[A.spot.water]);
    setTimeout(() => {
      if (A.mode !== 'fish') return;
      audio.sfx('splash', A.bobAt, 20);
      if (item === 'trash') { C.toast('🩴 Em câu được một chiếc dép cũ – nhặt rác giúp nước sạch hơn! 🌊', 3600); audio.sfx('coin'); }
      else { C.farm.give(item); const it = C.ITEMS[item]; C.toast(`🎣 Câu được ${it.icon} ${it.name}!${item === 'goldfish' ? ' Hiếm lắm đó!' : ''}`, 3200); audio.sfx('harvest'); C.emote && C.emote('cheer', 1200); }
      C.markDaily && C.markDaily('play'); C.drawBag && C.drawBag();
      A.fs = 'idle'; bob.visible = false; line.visible = false; C.setPose('fish');
    }, 600);
    return true;
  }
  const tipW = new THREE.Vector3();
  function updFish(dt, t) {
    A.t += dt;
    if (A.fs === 'wait') { bob.position.y = A.bobAt.y + Math.sin(t * 2) * 0.03; if (A.t > A.wait) { A.fs = 'bite'; A.t = 0; audio.sfx('bite', A.bobAt, 20); C.refreshPrompt(); } }
    else if (A.fs === 'bite') { bob.position.y = A.bobAt.y - 0.12 - Math.abs(Math.sin(t * 18)) * 0.12; if (A.t > 1.3) { A.fs = 'idle'; bob.visible = false; line.visible = false; C.toast('🐟 Cá chạy mất rồi – lần sau bấm E nhanh hơn nhé!'); C.refreshPrompt(); } }
    else if (A.fs === 'reel') { bob.position.lerp(new THREE.Vector3(P.pos.x, 1.4, P.pos.z), Math.min(1, dt * 4)); }
    if (rod && line && line.visible) { rod.userData.tip.getWorldPosition(tipW); const pa = line.geometry.attributes.position; pa.setXYZ(0, tipW.x, tipW.y, tipW.z); pa.setXYZ(1, bob.position.x, bob.position.y + 0.1, bob.position.z); pa.needsUpdate = true; }
  }

  // ---------- vỏ sò, sao biển trên bãi biển ----------
  const shells = [];
  function shellMesh(kind) {
    if (kind === 'starfish') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.28, a = (i / 10) * Math.PI * 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#ff8a65', roughness: 0.8 })); g.rotation.x = -Math.PI / 2; return g; }
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: ['#f8bbd0', '#fff59d', '#ffe0b2'][Math.floor(Math.random() * 3)], roughness: 0.6 })); g.scale.set(1, 0.45, 1.2); return g;
  }
  function spawnShell(k) {
    const kind = Math.random() < 0.3 ? 'starfish' : 'shell', R = C.ISLAND_R;
    const a = Math.PI * (0.82 + Math.random() * 0.36), r = R - 22 + Math.random() * 18;
    const m = shellMesh(kind); m.position.set(Math.cos(a) * r, 0.06, Math.sin(a) * r); m.rotation.z = Math.random() * 6; scene.add(m);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: C.sparkTex, color: '#fffde7', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(0.9); glow.position.set(m.position.x, 0.5, m.position.z); scene.add(glow);
    const tr = { id: 'shell', k, x: m.position.x, z: m.position.z, r: 1.3 }; W.triggers.push(tr);
    shells[k] = { m, glow, tr, kind };
  }
  function pickShell(k) {
    const s = shells[k]; if (!s) return;
    scene.remove(s.m); scene.remove(s.glow); W.triggers.splice(W.triggers.indexOf(s.tr), 1); shells[k] = null;
    const item = s.kind === 'starfish' ? 'starfish' : 'shell'; C.farm.give(item); audio.sfx('shell');
    C.toast(`${C.ITEMS[item].icon} Nhặt được ${C.ITEMS[item].name}!`); C.drawBag && C.drawBag(); C.markDaily && C.markDaily('play');
    setTimeout(() => spawnShell(k), 40000 + Math.random() * 30000);
  }

  // ---------- bóng đá (mỗi sân một quả) ----------
  function ballMesh() {
    const geo = new THREE.IcosahedronGeometry(0.38, 1), nonIdx = geo.index ? geo.toNonIndexed() : geo, cols = [], c1 = new THREE.Color('#ffffff'), c2 = new THREE.Color('#1d1d1f');
    for (let f = 0; f < nonIdx.attributes.position.count / 3; f++) { const c = f % 4 === 0 ? c2 : c1; for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b); }
    nonIdx.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(nonIdx, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5 })); m.castShadow = true; scene.add(m); return m;
  }
  const balls = (W.fields || []).filter(Boolean).map((F) => { const b = { F, mesh: ballMesh(), p: new THREE.Vector3(), v: new THREE.Vector3(), y: 2, vy: 0, cool: 0, goalT: 0, last: new Map() }; b.reset = () => { b.p.set(F.x, 0, F.z); b.v.set(0, 0, 0); b.y = 2; b.vy = 0; }; b.reset(); return b; });
  function kickers() { const out = [{ id: 'me', x: P.pos.x, z: P.pos.z, me: true }]; for (const o of C.others()) out.push({ id: o.id, x: o.x, z: o.z }); return out; }
  function updBall(B, dt) {
    const F = B.F;
    if (Math.hypot(P.pos.x - F.x, P.pos.z - F.z) > 70 && B.v.lengthSq() < 0.01) return;
    B.cool -= dt;
    for (const k of kickers()) {
      const pr = B.last.get(k.id) || { x: k.x, z: k.z }; const vx = (k.x - pr.x) / Math.max(dt, 1e-3), vz = (k.z - pr.z) / Math.max(dt, 1e-3); B.last.set(k.id, { x: k.x, z: k.z });
      const dx = B.p.x - k.x, dz = B.p.z - k.z, d = Math.hypot(dx, dz);
      if (d < 0.95 && B.y < 1.4 && B.cool <= 0) {
        const sp = Math.hypot(vx, vz), nx = dx / (d || 1), nz = dz / (d || 1);
        const pow = 4 + sp * 1.15; B.v.set(nx * pow + vx * 0.4, 0, nz * pow + vz * 0.4); B.vy = sp > 5 ? 3.5 : 1.5; B.cool = 0.25;
        audio.sfx('kick', B.p, 30); if (k.me) C.markDaily && C.markDaily('play');
      }
    }
    B.p.addScaledVector(B.v, dt); B.v.multiplyScalar(Math.max(0, 1 - dt * (B.y > 0.4 ? 0.3 : 1.1)));
    B.vy -= 20 * dt; B.y += B.vy * dt; if (B.y < 0.38) { B.y = 0.38; B.vy = Math.abs(B.vy) > 2 ? -B.vy * 0.45 : 0; }
    if (Math.abs(B.p.x - F.x) > F.w) {
      if (Math.abs(B.p.z - F.z) < F.goal && B.y < 1.8) { if (B.goalT <= 0) { B.goalT = 2.2; audio.sfx('goal', B.p, 60); C.toast('⚽ VÀOOO! Một bàn thắng tuyệt đẹp!', 2800); } if (Math.abs(B.p.x - F.x) > F.w + 1.2) { B.p.x = F.x + Math.sign(B.p.x - F.x) * (F.w + 1.2); B.v.x *= -0.2; } }
      else { B.p.x = F.x + Math.sign(B.p.x - F.x) * F.w; B.v.x *= -0.6; }
    }
    if (Math.abs(B.p.z - F.z) > F.d + 0.8) { B.p.z = F.z + Math.sign(B.p.z - F.z) * (F.d + 0.8); B.v.z *= -0.6; }
    if (B.goalT > 0) { B.goalT -= dt; if (B.goalT <= 0) B.reset(); }
    B.mesh.position.set(B.p.x, B.y, B.p.z); if (B.v.length() > 0.05) { B.mesh.rotation.x += (B.v.z * dt) / 0.38; B.mesh.rotation.z -= (B.v.x * dt) / 0.38; }
  }

  // ---------- ném bóng rổ ----------
  const bball = (() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), new THREE.MeshStandardMaterial({ color: '#ef6c00', roughness: 0.6 })); const l = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.012, 4, 20), new THREE.MeshBasicMaterial({ color: '#1d1d1f' })); m.add(l); const l2 = l.clone(); l2.rotation.y = Math.PI / 2; m.add(l2); m.castShadow = true; m.visible = false; scene.add(m); return m; })();
  const HS = { shots: 0, makes: 0, streak: 0, best: (() => { try { return +localStorage.getItem('thl.ic3.hoopBest') || 0; } catch { return 0; } })() };
  let bar = null;
  function startHoop(i) {
    standUp(); const h = W.hoops[i]; A.mode = 'hoop'; A.hoop = h; A.hs = 'aim'; A.t = 0; P.target = null; P.vel.set(0, 0, 0);
    P.pos.set(h.spot.x, 0, h.spot.z); P.face = h.face; C.setPose('idle');
    if (!bar) { bar = document.createElement('div'); bar.className = 'shootbar'; document.body.appendChild(bar); }
    bar.innerHTML = '<div class="sb-t">🏀 Ném rổ – bấm <kbd>E</kbd> hoặc <kbd>Space</kbd> khi kim vào ô xanh</div><div class="sb-bar"><i class="ok"></i><b></b></div><div class="sb-s"></div>'; bar.hidden = false; drawHS();
  }
  const drawHS = () => { if (bar) bar.querySelector('.sb-s').textContent = `Vào ${HS.makes}/${HS.shots} · liên tiếp ${HS.streak} · kỷ lục ${HS.best}`; };
  function shoot() {
    if (A.mode !== 'hoop' || A.hs !== 'aim') return;
    const p = A.power, err = Math.abs(p - 0.62), make = err < 0.06 || (err < 0.12 && Math.random() < 0.5);
    A.hs = 'fly'; A.t = 0; A.make = make; HS.shots++; C.setPose('shoot'); audio.sfx('jump');
    const h = A.hoop, from = new THREE.Vector3(P.pos.x, 2.3, P.pos.z), dir = h.rim.clone().sub(from).setY(0).normalize();
    A.from = from; A.to = make ? h.rim.clone() : h.rim.clone().addScaledVector(dir, (p < 0.62 ? -0.55 : 0.5)).add(new THREE.Vector3(0, p < 0.62 ? -0.15 : 0.25, 0)); bball.visible = true;
  }
  function updHoop(dt, t) {
    const h = A.hoop; A.t += dt;
    if (A.hs === 'aim') { A.power = (Math.sin(t * 2.4) + 1) / 2; if (bar) bar.querySelector('b').style.left = A.power * 100 + '%'; bball.visible = true; bball.position.set(P.pos.x + Math.sin(P.face) * 0.35, 1.5 + Math.abs(Math.sin(t * 6)) * 0.5, P.pos.z + Math.cos(P.face) * 0.35); }
    else if (A.hs === 'fly') { const k = Math.min(1, A.t / 0.9); bball.position.lerpVectors(A.from, A.to, k); bball.position.y += Math.sin(k * Math.PI) * 2.2; bball.rotation.x += dt * 10; if (k >= 1) { A.hs = 'after'; A.t = 0; if (A.make) { HS.makes++; HS.streak++; if (HS.streak > HS.best) { HS.best = HS.streak; try { localStorage.setItem('thl.ic3.hoopBest', HS.best); } catch {} } audio.sfx('swish', h.rim, 30); if (HS.streak % 3 === 0) { C.toast(`🔥 ${HS.streak} quả liên tiếp!`); C.setPose('cheer'); } C.markDaily && C.markDaily('play'); } else { HS.streak = 0; audio.sfx('rim', h.rim, 30); } drawHS(); A.v = A.make ? new THREE.Vector3(0, -2, 0) : A.to.clone().sub(A.from).setY(0).normalize().multiplyScalar(-2).setY(2.5); } }
    else if (A.hs === 'after') { A.v.y -= 12 * dt; bball.position.addScaledVector(A.v, dt); if (A.make) h.net.scale.y = 1 + Math.sin(A.t * 30) * 0.15 * Math.max(0, 1 - A.t * 2); if (bball.position.y < 0.24) { bball.position.y = 0.24; A.v.y = Math.abs(A.v.y) * 0.5; } if (A.t > 1.2) { A.hs = 'aim'; C.setPose('idle'); h.net.scale.y = 1; } }
  }
  function endHoop() { bball.visible = false; if (bar) bar.hidden = true; }

  // ---------- đàn piano ----------
  function piano() {
    standUp(); const S = W.piano; A.mode = 'piano'; A.seat = { face: S.face }; P.pos.set(S.x, 0, S.z); P.face = S.face; P.y = 0; C.setPose('sit'); P.lock = true;
    const song = SONGS[0];
    const o = C.modal(`<div class="big">🎹</div><h2>Đàn piano</h2><p class="muted" style="margin:0 0 10px">Bấm phím trên màn hình hoặc bàn phím <kbd>A S D F G H J K</kbd> (phím đen: <kbd>W E T Y U</kbd>). Các bạn ở gần sẽ nghe thấy!</p>
      <div class="piano">${KEYS.map(([k, m, n]) => `<button data-m="${m}" data-k="${k}" class="${n ? 'w' : 'b'}">${n ? `<small>${VN[n]}</small><kbd>${k.slice(3)}</kbd>` : ''}</button>`).join('')}</div>
      <div class="song"><select id="pSong">${SONGS.map((s, i) => `<option value="${i}">${s.name}</option>`).join('')}</select><div id="pNotes"></div></div>
      <button class="btn ghost" data-x style="margin-top:12px">Đứng dậy</button>`, 'dlg wide');
    o.parentElement.dataset.piano = '1';
    const show = (i) => { document.getElementById('pNotes').innerHTML = SONGS[i].notes.split(' ').map((n) => `<span>${VN[n[0]]}${n.length > 1 ? '<sub>trầm</sub>' : ''}</span>`).join(''); };
    show(0); document.getElementById('pSong').onchange = (e) => show(+e.target.value);
    const play = (m, el) => { audio.note(m, null); C.sendNote(m); if (el) { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 160); } };
    o.querySelectorAll('[data-m]').forEach((b) => (b.onpointerdown = (e) => { e.preventDefault(); play(+b.dataset.m, b); }));
    const onKey = (e) => { if (A.mode !== 'piano' || e.repeat) return; const k = KEYS.find((x) => x[0] === e.code); if (k) { e.preventDefault(); e.stopPropagation(); play(k[1], o.querySelector(`[data-k="${k[0]}"]`)); } };
    addEventListener('keydown', onKey, true);
    const obs = new MutationObserver(() => { if (o.parentElement.hidden) { obs.disconnect(); removeEventListener('keydown', onKey, true); delete o.parentElement.dataset.piano; if (A.mode === 'piano') standUp(); } });
    obs.observe(o.parentElement, { attributes: true, attributeFilter: ['hidden'] });
  }

  // ---------- gợi ý & thao tác ----------
  function promptFor(t) {
    if (t.id === 'seat') { const s = W.seats[t.i]; const n = { view: 'Ghế ngắm biển', chair: 'Ghế học sinh', stand: 'Ghế khán đài', stage: 'Ghế xem sân khấu', bench: 'Ghế đá', beach: 'Ghế nằm bãi biển', log: 'Khúc gỗ bên lửa trại', swing: 'Xích đu', seesaw: 'Bập bênh' }[s.kind]; return { ic: { swing: '🎠', seesaw: '⚖️', log: '🔥', beach: '🏖️', view: '🌅' }[s.kind] || '🪑', t: n, s: A.mode === 'sit' && A.seat === s ? 'Bấm W A S D để đứng dậy' : s.kind === 'view' ? 'Ngồi ngắm biển, ngắm hoàng hôn' : 'Ngồi nghỉ một chút', b: A.mode === 'sit' && A.seat === s ? '' : 'Ngồi' }; }
    if (t.id === 'hoop') return A.mode === 'hoop' ? { ic: '🏀', t: 'Ném rổ', s: 'Bấm E/Space đúng lúc · W A S D để thôi', b: 'Ném', red: true } : { ic: '🏀', t: 'Cột bóng rổ', s: 'Thử tài ném rổ – xem em vào được bao nhiêu quả liên tiếp!', b: 'Ném rổ' };
    if (t.id === 'slide') return { ic: '🛝', t: 'Cầu trượt', s: 'Leo lên và trượt xuống thôi!', b: 'Trượt' };
    if (t.id === 'piano') return { ic: '🎹', t: 'Đàn piano', s: 'Chơi đàn cho cả đảo cùng nghe', b: 'Chơi đàn' };
    if (t.id === 'shell') { const s = shells[t.k]; return { ic: s && s.kind === 'starfish' ? '⭐' : '🐚', t: s && s.kind === 'starfish' ? 'Sao biển' : 'Vỏ sò', s: 'Có gì lấp lánh trên cát…', b: 'Nhặt' }; }
    if (t.id === 'fish') {
      if (A.mode === 'fish') return A.fs === 'bite' ? { ic: '❗', t: 'CÁ CẮN CÂU!', s: 'Bấm E thật nhanh!', b: 'Kéo cần', red: true } : A.fs === 'wait' ? { ic: '🎣', t: 'Đang chờ cá…', s: 'Kiên nhẫn nhé – phao chìm thì bấm E', b: '' } : { ic: '🎣', t: 'Câu cá', s: 'Bấm E để quăng câu lần nữa · W A S D để đứng dậy', b: 'Quăng câu' };
      return { ic: '🎣', t: t.water === 'sea' ? 'Câu cá ngoài biển' : 'Câu cá ở ao', s: t.water === 'sea' ? 'Có thể câu được cua, tôm, sao biển' : 'Cá rô, cá chép… và cả cá vàng hiếm!', b: 'Câu cá' };
    }
    return null;
  }
  function act(t) {
    if (t.id === 'seat') return sit(t.i);
    if (t.id === 'hoop') { if (A.mode === 'hoop') return shoot(); return startHoop(t.i); }
    if (t.id === 'slide') return slide();
    if (t.id === 'piano') return piano();
    if (t.id === 'shell') return pickShell(t.k);
    if (t.id === 'fish') { if (A.mode === 'fish') { if (A.fs === 'bite') reel(); else if (A.fs === 'idle') cast(); return; } return startFish(W.fishSpots[t.i]); }
  }
  for (let i = 0; i < W.fishSpots.length; i++) { const f = W.fishSpots[i]; W.triggers.push({ id: 'fish', i, water: f.water, x: f.x, z: f.z, r: 1.6 }); }
  for (let k = 0; k < 10; k++) spawnShell(k);

  function update(dt, t) {
    if (A.mode === 'sit' && A.seat) { const s = A.seat; seatPos(s, v); P.pos.set(v.x, 0, v.z); P.y = v.y - 0.86; P.ground = P.y; P.face = s.kind === 'seesaw' ? s.face : s.face; if (s.kind === 'swing') { const r = s.piv.rotation.x; C.player().rotation.x = 0; P.swingTilt = r; } }
    if (A.mode === 'piano') { P.y = W.piano.y - 0.36; P.ground = P.y; }
    if (A.mode === 'hoop') { P.pos.set(A.hoop.spot.x, 0, A.hoop.spot.z); P.y = 0; P.ground = 0; }
    if (A.mode === 'slide') updSlide(dt);
    if (A.mode === 'fish') updFish(dt, t);
    for (const B of balls) updBall(B, dt);
    if (A.mode === 'hoop') updHoop(dt, t);
    for (const s of shells) if (s) s.glow.material.opacity = 0.4 + 0.4 * Math.sin(t * 3 + s.tr.x);
  }
  return {
    update, promptFor, act, standUp, shoot, sitAt: (s) => sit(-1, s), balls: () => balls,
    busy: () => !!A.mode, get mode() { return A.mode; },
    cancelOnMove() { if (A.mode && A.mode !== 'slide') standUp(); },
  };
}
