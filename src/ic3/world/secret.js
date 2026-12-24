// 🤫 Nhiệm vụ bí mật: tìm 5 "ngôi sao pháo hoa" giấu quanh hai đảo. Đủ 5 sao → mở khoá bắn pháo hoa (chỉ bắn được buổi tối).
// Pháo hoa của em cũng hiện trên máy các bạn đang ở cùng đảo (gửi kèm trạng thái nhân vật).
import * as THREE from 'three';

export function createSecret({ scene, W, P, store, toast, audio, modal, esc, isNight, onShow, onUnlock }) {
  const KEY = 'thl.ic3.secret';
  const data = () => Object.assign({ found: [], fw: 0 }, store.get(KEY, {}));
  const S = W.storeys, sch = S ? S.B : null, h = S ? S.h : 3.6;
  // vị trí 5 ngôi sao + câu đố gợi ý
  const ALL = [
    { id: 'roof', x: sch ? sch.x1 - 7.5 : 160, y: S ? (S.n - 1) * h + 1.2 : 12, z: sch ? sch.z0 + 2 : -195, hint: 'Lên tầng cao nhất của ngôi trường, vào lớp học cuối dãy và tìm ở góc phòng.' },
    { id: 'lib', x: sch ? sch.x0 + 6 + 9.6 + 8.6 : 130, y: 1.2, z: sch ? sch.z0 + 1.3 : -197, hint: 'Nơi có nhiều sách nhất trường – sau những kệ sách cao.' },
    { id: 'pier', x: -100, y: -0.2, z: 13.5, hint: 'Bơi ra cạnh cây cầu gỗ ở bãi biển, ngó xuống mặt nước.' },
    { id: 'stand', x: 148 + 13.5, y: 3.1, z: -114 + 10 + 3.4 + 3.3, hint: 'Hàng ghế cao nhất của khán đài sân bóng đá, ở phía cuối.' },
    { id: 'stage', x: W.stage ? W.stage.x : 0, y: W.stage ? W.stage.y + 1.3 : 2, z: W.stage ? W.stage.z - W.stage.d + 0.8 : -20, hint: 'Phía sau sân khấu biểu diễn trên đảo chính.' },
    ...(W.hAt ? (() => { const hy = (x, z, d = 1.2) => (W.hAt(x, z) || 0) + d, L = Object.fromEntries(W.labels.map((l) => [l.id, l.pos])), out = [];
      const add = (id, p, dx, dz, hint) => { if (p) out.push({ id, x: p.x + dx, y: hy(p.x + dx, p.z + dz), z: p.z + dz, hint }); };
      add('temple', L.temple, 0, -4.5, 'Giữa những cột đá đổ nát trên đỉnh đồi phía Tây Bắc.');
      add('falls', L.falls, 2.5, 3.5, 'Nơi nước trắng xoá đổ xuống hồ – nhìn quanh bờ đá.');
      add('mill', L.mill, 2.6, 2.6, 'Dưới chân cánh quạt khổng lồ đang quay trên đồi phía Đông.');
      add('camp2', L.camp2, -2.5, 1.5, 'Cạnh những chiếc lều bị bỏ lại sâu trong rừng.');
      add('stones', L.stones, 0, 0, 'Chính giữa vòng tròn đá cổ trên đồi phía Nam.');
      add('arena', W.arena && { x: W.arena.x, z: W.arena.z }, 0, 0, 'Ngay trên huy hiệu giữa Đấu trường.');
      add('fountain', { x: 0, z: 0 }, 0, 3.4, 'Bên cạnh đài phun nước ở quảng trường trung tâm.');
      add('beachfire', W.fire, 2.2, 2.2, 'Gần đống lửa trại trên bãi biển.');
      return out; })() : []),
  ];
  // mỗi học sinh có 5 vị trí ngẫu nhiên riêng (chọn một lần và lưu lại; giữ các sao đã tìm từ bản cũ)
  const SPOTS = (() => { const d = data(); let pool = Array.isArray(d.pool) ? d.pool.filter((id) => ALL.some((s) => s.id === id)) : [];
    if (pool.length < 5) { const rest = ALL.map((s) => s.id).filter((id) => !pool.includes(id) && !d.found.includes(id)).sort(() => Math.random() - 0.5); pool = [...new Set([...d.found.filter((id) => ALL.some((s) => s.id === id)), ...pool, ...rest])].slice(0, 5); store.set(KEY, { ...d, pool }); }
    return pool.map((id) => ALL.find((s) => s.id === id)); })();
  const glowMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const starGeo = new THREE.OctahedronGeometry(0.42, 0), stars = [];
  for (const sp of SPOTS) {
    const m = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: '#ffd54f', emissive: '#ffb300', emissiveIntensity: 1.3, metalness: 0.3, roughness: 0.3 }));
    m.position.set(sp.x, sp.y, sp.z); m.userData.sp = sp; scene.add(m);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: '#ffe082', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(1.8); m.add(glow);
    stars.push(m);
  }
  const refresh = () => { const d = data(); stars.forEach((m) => (m.visible = !d.found.includes(m.userData.sp.id))); hud(); };
  function hud() {
    const d = data(); let el = document.getElementById('hudSecret');
    if (!d.found.length || d.found.length >= SPOTS.length) { if (el) el.remove(); if (d.found.length >= SPOTS.length && onUnlock && !hud.done) { hud.done = true; setTimeout(onUnlock); } return; }
    if (!el) { el = document.createElement('button'); el.id = 'hudSecret'; el.className = 'chip secretchip'; document.body.appendChild(el); el.onclick = openInfo; }
    el.innerHTML = `🤫 Nhiệm vụ bí mật <b>${d.found.length}/${SPOTS.length}</b>`;
  }
  function openInfo() {
    const d = data(), done = d.found.length >= SPOTS.length;
    if (done) return launch();
    modal(`<div class="big">🤫</div><h2>Nhiệm vụ bí mật</h2><p class="muted" style="margin:0 0 10px">Tìm đủ <b>5 ngôi sao pháo hoa</b> giấu quanh hai đảo để mở khoá <b>bắn pháo hoa</b> vào buổi tối!</p>
      <ol class="secret-list">${SPOTS.map((s) => `<li class="${d.found.includes(s.id) ? 'ok' : ''}">${d.found.includes(s.id) ? '⭐ <s>' + esc(s.hint) + '</s>' : '❔ ' + esc(s.hint)}</li>`).join('')}</ol>
      <button class="btn red" data-x>Đi tìm tiếp!</button>`, 'dlg');
  }
  // ---------- pháo hoa ----------
  // Mỗi quả: tên lửa toé tia → nổ thành N "sao" có vệt đuôi (H điểm lịch sử), lực cản không khí + trọng lực,
  // đổi màu từ trắng nóng sang màu chính, cuối đời lấp lánh. 4 kiểu: mẫu đơn, liễu vàng rủ, vòng tròn, cúc 2 lớp.
  // Ánh sáng: 3 đèn PointLight tạo sẵn (không thêm/bớt đèn giữa chừng để khỏi biên dịch lại shader) loé theo màu quả nổ.
  const shells = [];
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const ptMat = (size) => new THREE.PointsMaterial({ map: dot, vertexColors: true, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const cloud = (n, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, ptMat(size)); p.frustumCulled = false; scene.add(p); return p; };
  const lights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffffff', 0, 120, 1.2); l.userData.f = 0; scene.add(l); return l; }); let li = 0;
  const KINDS = ['peony', 'willow', 'ring', 'mum'];
  function rocket(x, z, col, delay = 0, remote = false) {
    const kind = KINDS[Math.floor(Math.random() * KINDS.length)], c = new THREE.Color(kind === 'willow' ? '#ffb347' : col), c2 = new THREE.Color(['#ffffff', '#ffd54f', '#7cf'][Math.floor(Math.random() * 3)]);
    const N = kind === 'mum' ? 260 : kind === 'ring' ? 120 : 200, H = kind === 'willow' ? 12 : 7, life = kind === 'willow' ? 4.2 : 2.8;
    const p = new Float32Array(N * 3), v = new Float32Array(N * 3), tw = new Float32Array(N), two = new Uint8Array(N);
    const ax = Math.random() * Math.PI, az = Math.random() * Math.PI; // nghiêng mặt phẳng vòng tròn
    for (let i = 0; i < N; i++) {
      let dx, dy, dz;
      if (kind === 'ring') { const a = (i / N) * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a) * Math.cos(ax); dz = Math.sin(a) * Math.sin(ax); const t = dx; dx = t * Math.cos(az) - dz * Math.sin(az); dz = t * Math.sin(az) + dz * Math.cos(az); }
      else { const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u); dx = r * Math.cos(th); dy = u; dz = r * Math.sin(th); }
      const s = (kind === 'willow' ? 15 : 19) * (kind === 'mum' && i % 2 ? 0.55 : 0.92 + Math.random() * 0.16);
      v[i * 3] = dx * s; v[i * 3 + 1] = dy * s; v[i * 3 + 2] = dz * s; tw[i] = Math.random() * 10; two[i] = kind === 'mum' && i % 2;
    }
    const trail = cloud(18, 0.7), burst = cloud(N * H, kind === 'willow' ? 0.85 : 1.05); burst.visible = false;
    shells.push({ kind, trail, burst, p, v, tw, two, N, H, life, c, c2, x: x + (Math.random() - 0.5) * 10, z: z + (Math.random() - 0.5) * 10, y: 0.5, top: 16 + Math.random() * 10, t: -delay, st: 'up', remote, hist: [] });
  }
  function show(x, z, remote) {
    const cols = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#ff2d55', '#bf5af2', '#ffffff', '#ff9500', '#64d2ff'];
    for (let i = 0; i < 11; i++) rocket(x, z, cols[(i + Math.floor(Math.random() * 9)) % 9], i * 0.6 + (i === 10 ? 0.8 : 0), remote);
  }
  let cool = 0;
  function launch() {
    if (data().found.length < SPOTS.length) return openInfo();
    if (!isNight()) return toast('🌙 Pháo hoa chỉ bắn được vào buổi tối – đợi trời tối, hoặc đổi giờ ở ô thời gian phía trên nhé!', 4500);
    if (cool > 0) return toast('🎆 Đang nạp pháo hoa, chờ chút…');
    cool = 10; const d = data(); d.fw++; store.set(KEY, d);
    const x = P.pos.x + Math.sin(P.face) * 34, z = P.pos.z + Math.cos(P.face) * 34;
    show(x, z); lastShow = { x: Math.round(x), z: Math.round(z), n: Date.now() }; if (onShow) onShow(x, z);
    toast('🎆 Bùm! Pháo hoa của em đang thắp sáng bầu trời!', 3000);
  }
  let lastShow = null;
  const tmp = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
  function update(dt) {
    cool -= dt;
    for (const m of stars) if (m.visible) { m.rotation.y += dt * 1.6; m.position.y = m.userData.sp.y + Math.sin(performance.now() / 400) * 0.12;
      if (Math.hypot(P.pos.x - m.position.x, P.pos.z - m.position.z) < 1.5 && Math.abs((P.y || 0) + 0.8 - m.position.y) < 2.2) collect(m); }
    for (const l of lights) { l.userData.f *= Math.exp(-dt * (l.userData.slow ? 1.1 : 2.6)); l.intensity = l.userData.f * (0.85 + Math.random() * 0.3) * 160; }
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i]; s.t += dt; if (s.t < 0) continue;
      if (s.st === 'up') {
        s.y += dt * (30 - s.t * 6); s.x += Math.sin(s.t * 9) * dt * 0.6; s.hist.unshift([s.x, s.y, s.z]); s.hist.length = Math.min(s.hist.length, 18);
        const a = s.trail.geometry.attributes, k = s.hist.length;
        for (let j = 0; j < 18; j++) { const h = s.hist[Math.min(j, k - 1)], f = j < k ? (1 - j / 18) * (0.6 + Math.random() * 0.5) : 0; a.position.setXYZ(j, h[0] + (Math.random() - 0.5) * 0.25 * j / 9, h[1] - j * 0.05, h[2] + (Math.random() - 0.5) * 0.25 * j / 9); a.color.setXYZ(j, f, f * 0.75, f * 0.35); }
        a.position.needsUpdate = a.color.needsUpdate = true;
        if (s.t < dt * 1.5) audio.sfx('whoosh');
        if (s.y >= s.top) {
          s.st = 'boom'; s.t = 0; s.trail.visible = false; s.burst.visible = true; audio.sfx('boom');
          for (let j = 0; j < s.N; j++) { s.p[j * 3] = s.x; s.p[j * 3 + 1] = s.y; s.p[j * 3 + 2] = s.z; }
          const pos = s.burst.geometry.attributes.position.array; for (let j = 0; j < pos.length; j += 3) { pos[j] = s.x; pos[j + 1] = s.y; pos[j + 2] = s.z; }
          const l = lights[li++ % 3]; l.position.set(s.x, s.y - 2, s.z); l.color.copy(s.c).lerp(new THREE.Color('#fff'), 0.35); l.userData.f = s.kind === 'mum' ? 1.4 : 1; l.userData.slow = s.kind === 'willow';
        }
      } else {
        const k = s.t, drag = Math.exp(-dt * (s.kind === 'willow' ? 2.2 : 1.6)), g = s.kind === 'willow' ? 5.5 : 3.6, N = s.N, H = s.H;
        const pos = s.burst.geometry.attributes.position.array, col = s.burst.geometry.attributes.color.array;
        pos.copyWithin(N * 3, 0, N * (H - 1) * 3); // đẩy lịch sử lùi 1 bậc → vệt đuôi
        for (let j = 0; j < N; j++) { const o = j * 3; s.v[o] *= drag; s.v[o + 1] = s.v[o + 1] * drag - g * dt; s.v[o + 2] *= drag; s.p[o] += s.v[o] * dt; s.p[o + 1] += s.v[o + 1] * dt; s.p[o + 2] += s.v[o + 2] * dt; pos[o] = s.p[o]; pos[o + 1] = s.p[o + 1]; pos[o + 2] = s.p[o + 2]; }
        const lifeK = k / s.life, fade = Math.max(0, 1 - lifeK * lifeK), hot = Math.max(0, 1 - k * 3);
        for (let j = 0; j < N; j++) {
          const base = s.two[j] ? s.c2 : s.c; tmp.copy(base).lerp(WHITE, hot * 0.8);
          let b = fade * 1.6; if (lifeK > 0.55 && s.kind !== 'willow') b *= Math.sin(k * 40 + s.tw[j]) > 0.2 ? 1.5 : 0.15; // lấp lánh cuối đời
          for (let h = 0; h < H; h++) { const o = (h * N + j) * 3, f = b * Math.pow(1 - h / H, s.kind === 'willow' ? 1.2 : 2); col[o] = tmp.r * f; col[o + 1] = tmp.g * f; col[o + 2] = tmp.b * f; }
        }
        s.burst.geometry.attributes.position.needsUpdate = s.burst.geometry.attributes.color.needsUpdate = true;
        if (k > s.life + 0.3) { for (const o of [s.trail, s.burst]) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } shells.splice(i, 1); }
      }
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
