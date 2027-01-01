// 🎄💐 Đảo theo mùa: Giáng sinh (tuyết, cây thông đèn nhấp nháy, quà, ông già Noel, nhạc Jingle Bells)
// và Ngày Nhà giáo Việt Nam 20/11 (cổng hoa tri ân, cánh hoa rơi, bảng lời chúc gửi thầy cô).
// Chế độ do admin chọn ('auto' | 'xmas' | 'tet' | 'teacher' | 'none'); 'auto' theo ngày trên máy.
import * as THREE from 'three';
import { createTet, isTet } from './tet.js';

export function seasonOf(mode, d = new Date()) {
  if (mode === 'xmas' || mode === 'teacher' || mode === 'tet') return mode;
  if (mode === 'none') return null;
  if (isTet(d)) return 'tet';
  const m = d.getMonth() + 1, day = d.getDate();
  if (m === 11 && day >= 15 && day <= 21) return 'teacher';
  if (m === 12 && day >= 10) return 'xmas';
  return null;
}

const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const dot = () => canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
const petal = () => canvasTex(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 14, 8, 0.6, 0, 7); g.fill(); });

// hạt rơi (tuyết / cánh hoa) là THỜI TIẾT CỦA MÔI TRƯỜNG: mỗi hạt có toạ độ thế giới cố định, rơi theo thời gian;
// chỉ "cuộn vòng" quanh điểm nhìn ở mép hộp xa (≥ nửa hộp) nên đi lại thấy tuyết đứng yên trong không gian, không bám theo người.
// Toàn bộ chuyển động tính trên GPU (vertex shader): CPU không phải cập nhật hàng nghìn hạt mỗi khung hình.
// Kích thước hạt bị chặn theo pixel + mờ dần khi sát camera → không có hạt khổng lồ che màn hình (tốn GPU vẽ chồng).
export function fall(scene, n, opt) {
  const geo = new THREE.BufferGeometry(), seed = new Float32Array(n * 4), col = new Float32Array(n * 3), S = opt.box;
  for (let i = 0; i < n; i++) { seed.set([Math.random() * S, Math.random() * opt.h, Math.random() * S, 0.6 + Math.random() * 0.8], i * 4); const c = new THREE.Color(opt.colors[i % opt.colors.length]); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const U = { uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uS: { value: S }, uH: { value: opt.h }, uSp: { value: opt.speed }, uSw: { value: opt.sway }, uSz: { value: opt.size }, uMax: { value: opt.maxPx || 7 }, uPR: { value: 1 }, uOp: { value: opt.opacity ?? 0.9 }, uMap: { value: opt.map } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexColors: true,
    vertexShader: `attribute vec4 seed; uniform float uT, uS, uH, uSp, uSw, uSz, uMax, uPR; uniform vec2 uC; varying vec3 vC; varying float vA;
      void main() { vC = color; float k = seed.w, id = seed.x * 1.7 + seed.z;
        vec3 p = vec3(seed.x + sin(uT * 0.8 * k + id) * uSw, mod(seed.y - uT * uSp * k, uH), seed.z + cos(uT * 0.6 * k + id * 1.3) * uSw);
        p.xz = uC + mod(p.xz - uC + uS * 0.5, uS) - uS * 0.5;  // hộp cuộn vòng quanh điểm nhìn, hạt giữ nguyên vị trí thế giới
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z;
        gl_PointSize = min(uSz * uPR * 600.0 / max(d, 0.1), uMax * uPR);
        vA = smoothstep(1.5, 4.0, d) * (1.0 - smoothstep(uS * 0.38, uS * 0.5, length(p.xz - uC))); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uOp; varying vec3 vC; varying float vA;
      void main() { vec4 t = texture2D(uMap, gl_PointCoord); float a = t.a * uOp * vA; if (a < 0.02) discard; gl_FragColor = vec4(vC * t.rgb, a); }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  return (dt, t, cx, cz, pr) => { U.uT.value = t; U.uC.value.set(cx, cz); if (pr) U.uPR.value = pr; };
}

// ---------- 🎄 cây thông Noel với dây đèn nhấp nháy ----------
function xmasTree(x, z, s = 1, light = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 10), M('#6d4c41')); trunk.position.y = 0.6; g.add(trunk);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 0.8, 16), M('#c62828', { roughness: 0.4 })); pot.position.y = 0.4; g.add(pot);
  const green = M('#1b6e3a', { roughness: 0.85 });
  const tiers = [[2.6, 2.4, 1.2], [2.1, 2.2, 2.6], [1.6, 2, 3.9], [1.05, 1.7, 5.1]];
  for (const [r, h, y] of tiers) { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), green); c.position.y = y + h / 2 - 0.2; c.castShadow = true; g.add(c); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), M('#ffd54f', { emissive: '#ffb300', emissiveIntensity: 1.2, metalness: 0.4 })); star.position.y = 7.15; star.scale.set(1, 1.3, 0.45); g.add(star);
  // dây đèn: xoắn ốc quanh tán cây, mỗi bóng một màu, nhấp nháy theo nhóm
  const N = 140, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), N), tmp = new THREE.Object3D();
  const COLS = ['#ff1744', '#ffea00', '#00e676', '#2979ff', '#ff9100', '#e040fb'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) { const k = i / N, y = 1.3 + k * 5.4, r = 2.55 * (1 - k * 0.86) + 0.05, a = k * Math.PI * 2 * 7; tmp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tmp.updateMatrix(); bulbs.setMatrixAt(i, tmp.matrix); bulbs.setColorAt(i, COLS[i % COLS.length]); }
  bulbs.frustumCulled = false; g.add(bulbs);
  // quả châu
  const balls = ['#e53935', '#fdd835', '#1e88e5', '#ffffff'];
  for (let i = 0; i < 26; i++) { const k = Math.random(), y = 1.3 + k * 5, r = 2.5 * (1 - k * 0.86), a = Math.random() * 7; const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), M(balls[i % 4], { metalness: 0.6, roughness: 0.2 })); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(b); }
  // quà dưới gốc
  const GC = [['#e53935', '#ffd54f'], ['#1e88e5', '#ffffff'], ['#43a047', '#e53935'], ['#8e24aa', '#ffeb3b'], ['#ff7043', '#ffffff']];
  GC.forEach(([c, rb], i) => { const a = (i / GC.length) * 7 + 0.4, d = 1.9 + (i % 2) * 0.5, sz = 0.55 + (i % 3) * 0.15; const box = new THREE.Group(); box.position.set(Math.cos(a) * d, sz / 2, Math.sin(a) * d); box.rotation.y = a;
    box.add(new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), M(c))); const r1 = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.02, sz * 1.02, sz * 0.18), M(rb)); box.add(r1); const r2 = r1.clone(); r2.rotation.y = Math.PI / 2; box.add(r2); g.add(box); });
  const glow = light ? new THREE.PointLight('#ffcf7a', 0, 16, 1.6) : { intensity: 0 }; if (light) { glow.position.y = 3.4; g.add(glow); }
  const base = COLS.map((c) => c.clone()), off = new THREE.Color('#333');
  return { group: g, update(t, night) {
    star.rotation.y = t * 0.8; star.material.emissiveIntensity = 0.9 + Math.sin(t * 3) * 0.4;
    const ph = Math.floor(t * 2.5) % 3;
    for (let i = 0; i < N; i++) { const on = (i + ph) % 3 !== 0 || Math.sin(t * 6 + i) > 0.6; bulbs.setColorAt(i, on ? base[i % base.length] : off); }
    bulbs.instanceColor.needsUpdate = true; glow.intensity = night * (2.2 + Math.sin(t * 5) * 0.4);
  } };
}

// ---------- chữ trên băng rôn ----------
const banner = (lines, bg, fg = '#fff', w = 1024, h = 256) => canvasTex(w, h, (g) => {
  const gr = g.createLinearGradient(0, 0, w, 0); bg.forEach((c, i) => gr.addColorStop(i / (bg.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([t, size], i) => { g.font = `900 ${size}px system-ui, sans-serif`; g.fillText(t, w / 2, h * ((i + 1) / (lines.length + 1)), w - 60); });
});

// ---------- 💐 cổng hoa 20/11 ----------
function teacherGate(x, z, face) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face;
  const post = M('#fff3e0'), FL = ['#ff4081', '#ff80ab', '#ffeb3b', '#ff7043', '#ffffff', '#e91e63'];
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4.6, 12), post); p.position.set(s * 3.4, 2.3, 0); g.add(p); }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.32, 10, 40, Math.PI), M('#e91e63', { roughness: 0.5 })); arch.position.y = 4.5; g.add(arch);
  for (let i = 0; i < 60; i++) { const a = (i / 59) * Math.PI, f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + Math.random() * 0.1, 0), M(FL[i % FL.length], { roughness: 0.6 })); f.position.set(Math.cos(a) * 3.4 + (Math.random() - 0.5) * 0.3, 4.5 + Math.sin(a) * 3.4 + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.5); g.add(f); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: banner([['TRI ÂN THẦY CÔ', 96], ['20 · 11', 72]], ['#ff4081', '#ff9100', '#ff4081']), side: THREE.DoubleSide })); sign.position.set(0, 4.6, 0.05); g.add(sign);
  return g;
}
function pot(x, z, c) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.6, 12), M('#8d6e63')); p.position.y = 0.3; g.add(p);
  for (let i = 0; i < 7; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), M('#558b2f')); const a = i, r = 0.18; st.position.set(Math.cos(a) * r, 1, Math.sin(a) * r); g.add(st); const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), M(c[i % c.length])); f.position.set(Math.cos(a) * r, 1.48, Math.sin(a) * r); g.add(f); }
  return g;
}

// ---------- bảng lời chúc (giấy nhớ) ----------
function wishBoard(x, z, face, wishes) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face;
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.18), M('#795548')); l.position.set(s * 1.9, 1.3, 0); g.add(l); }
  const tex = canvasTex(1024, 640, () => {}), mat = new THREE.MeshBasicMaterial({ map: tex }); // luôn đọc được kể cả ban đêm
  const board = new THREE.Mesh(new THREE.BoxGeometry(4, 2.5, 0.12), mat); board.position.y = 2.1; g.add(board);
  const draw = () => {
    const c = tex.image, gg = c.getContext('2d'); gg.fillStyle = '#c8a27a'; gg.fillRect(0, 0, 1024, 640); gg.fillStyle = '#6d4c41'; gg.fillRect(0, 0, 1024, 24); gg.fillRect(0, 616, 1024, 24);
    gg.fillStyle = '#fff'; gg.font = '900 54px system-ui'; gg.textAlign = 'center'; gg.fillText('💌 Lời chúc gửi thầy cô', 512, 84);
    const NC = ['#fff59d', '#f8bbd0', '#b3e5fc', '#c8e6c9', '#ffe0b2'];
    wishes.slice(-8).forEach((w, i) => { const cx = 140 + (i % 4) * 248, cy = 210 + Math.floor(i / 4) * 210; gg.save(); gg.translate(cx, cy); gg.rotate(((i * 37) % 11 - 5) / 60);
      gg.fillStyle = NC[i % NC.length]; gg.fillRect(-105, -80, 210, 170); gg.fillStyle = '#e53935'; gg.beginPath(); gg.arc(0, -72, 9, 0, 7); gg.fill();
      gg.fillStyle = '#3e2723'; gg.font = '600 22px system-ui'; gg.textAlign = 'left'; const words = String(w.t).split(' '); let line = '', y = -40;
      for (const wd of words) { if (gg.measureText(line + wd).width > 180) { gg.fillText(line, -92, y); line = ''; y += 28; if (y > 50) break; } line += wd + ' '; } if (y <= 50) gg.fillText(line, -92, y);
      gg.font = '700 18px system-ui'; gg.fillStyle = '#6d4c41'; gg.fillText('– ' + String(w.n || '').split(' ').pop(), -92, 78); gg.restore(); });
    if (!wishes.length) { gg.fillStyle = 'rgba(255,255,255,.85)'; gg.font = '600 34px system-ui'; gg.fillText('Bấm E để viết lời chúc đầu tiên!', 512, 360); }
    tex.needsUpdate = true;
  };
  draw();
  return { group: g, draw };
}

// ---------- nhạc ----------
// Jingle Bells (James Lord Pierpont, 1857 – đã thuộc phạm vi công cộng): [nốt MIDI, số phách]
export const JINGLE = (() => {
  const A = [[64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4], [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5]];
  return [...A, [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2], ...A, [67, 1], [67, 1], [65, 1], [62, 1], [60, 4]];
})();

// C: { scene, W, audio, toast, modal, esc, getMe, social }
export function createSeason(kind, C) {
  if (!kind) return null;
  const { scene, W } = C, root = new THREE.Group(); scene.add(root);
  const ups = [];
  const col = (x, z, r) => W.colliders.push({ x, z, r });
  if (kind === 'xmas') {
    const TX = 30, TZ = 9; // bãi cỏ trống giữa Bảng vàng và Nông trại, cách xa lối đi (trước đặt giữa lối lên Sân khấu → cản đường)
    const tree = xmasTree(TX, TZ, 1, !globalThis.THL_LOW); root.add(tree.group); col(TX, TZ, 2.8); ups.push((dt, t, st) => tree.update(t, st.night));
    for (const [x, z] of [[25.5, 12.5], [34.5, 12.5], [24, 6.5], [36, 6.5]]) { const s = xmasTree(x, z, 0.42, false); root.add(s.group); col(x, z, 1.2); ups.push((dt, t, st) => s.update(t + x, st.night)); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshBasicMaterial({ map: banner([['🎄 MERRY CHRISTMAS 🎄', 92], ['Giáng sinh an lành', 60]], ['#c62828', '#2e7d32', '#c62828']), side: THREE.DoubleSide }));
    sign.position.set(TX, 8.4, TZ); root.add(sign);
    const snow = fall(scene, globalThis.THL_LOW ? 1500 : 3200, { box: 60, h: 20, size: 0.3, maxPx: 10, speed: 1.5, sway: 0.5, map: dot(), colors: ['#ffffff'], opacity: 0.95 }); ups.push((dt, t, st, p) => snow(dt, t, st.cx ?? p.x, st.cz ?? p.z, st.pr));
    W.labels.push({ id: 'xmas', text: 'Cây thông Noel', icon: '🎄', pos: new THREE.Vector3(TX, 9.4, TZ) });
    W.triggers.push({ id: 'xmas', x: TX, z: TZ + 3.4, r: 3.6, pr: { ic: '🎄', t: 'Cây thông Noel', s: 'Bấm để nghe nhạc Giáng sinh và nhận quà', b: 'Mở quà 🎁' }, fn: () => gift() });
    let lastGift = +localStorage.getItem('thl.xmasGift') || 0;
    function gift() {
      const today = new Date().toDateString();
      if (new Date(lastGift).toDateString() === today) return C.toast('🎁 Hôm nay em đã mở quà rồi – mai quay lại nhé! 🎅');
      lastGift = Date.now(); localStorage.setItem('thl.xmasGift', lastGift); C.addXP && C.addXP(20); C.audio && C.audio.sfx && C.audio.sfx('star');
      C.toast(['🎅 Ông già Noel tặng em +20 XP!', '🦌 Tuần lộc gửi em +20 XP!', '⛄ Người tuyết chúc em học giỏi: +20 XP!'][Math.floor(Math.random() * 3)], 4000);
    }
  }
  if (kind === 'teacher') {
    root.add(teacherGate(0, -12, 0)); col(-3.4, -12, 0.5); col(3.4, -12, 0.5);
    for (const [x, z] of [[-5, -10], [5, -10], [-9, -6], [9, -6], [-6, 10], [6, 10]]) { root.add(pot(x, z, ['#ff4081', '#ffeb3b', '#ffffff', '#ff7043'])); col(x, z, 0.6); }
    const wishes = JSON.parse(localStorage.getItem('thl.wishes2011') || '[]');
    const B = wishBoard(-8, -14, 0.52, wishes); root.add(B.group); col(-8, -14, 2);
    const petals = fall(scene, globalThis.THL_LOW ? 400 : 700, { box: 60, h: 22, size: 0.26, maxPx: 10, speed: 1.1, sway: 1.4, map: petal(), colors: ['#ff80ab', '#f8bbd0', '#ffffff', '#ffd54f'], opacity: 0.95 }); ups.push((dt, t, st, p) => petals(dt, t, st.cx ?? p.x, st.cz ?? p.z, st.pr));
    W.labels.push({ id: 'wish', text: 'Bảng lời chúc 20/11', icon: '💌', pos: new THREE.Vector3(-8, 4.2, -14) });
    W.triggers.push({ id: 'wish', x: -6.6, z: -11.6, r: 3.2, pr: { ic: '💌', t: 'Bảng lời chúc 20/11', s: 'Viết lời chúc gửi thầy cô nhân Ngày Nhà giáo Việt Nam', b: 'Viết lời chúc' }, fn: () => write() });
    const SAMPLE = ['Chúc thầy cô luôn mạnh khoẻ và hạnh phúc!', 'Em cảm ơn thầy cô đã dạy dỗ em!', 'Chúc thầy cô có nhiều niềm vui bên học trò!', 'Em sẽ cố gắng học thật giỏi để thầy cô vui!'];
    function write() {
      const me = (C.getMe && C.getMe()) || {};
      const box = C.modal(`<div class="big">💌</div><h2>Lời chúc gửi thầy cô</h2><p class="muted" style="margin:0 0 8px">Nhân Ngày Nhà giáo Việt Nam 20/11</p>
        <div class="wish-s">${SAMPLE.map((x, i) => `<button data-s="${i}">${C.esc(x)}</button>`).join('')}</div>
        <textarea class="field" id="wishT" rows="3" maxlength="90" placeholder="Viết lời chúc của em (tối đa 90 chữ cái)…"></textarea>
        <div class="foot"><button class="btn ghost" data-x>Để sau</button><button class="btn red" id="wishGo">Gắn lên bảng 📌</button></div>`, 'dlg');
      box.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => (box.querySelector('#wishT').value = SAMPLE[+b.dataset.s])));
      box.querySelector('#wishGo').onclick = () => {
        const t = box.querySelector('#wishT').value.trim(); if (!t) return C.toast('Em hãy viết lời chúc nhé');
        wishes.push({ t, n: me.name || 'Em', at: Date.now() }); localStorage.setItem('thl.wishes2011', JSON.stringify(wishes.slice(-20)));
        B.draw(); document.getElementById('ovModal').hidden = true; C.toast('💌 Đã gắn lời chúc lên bảng. Cảm ơn em!', 3500); C.addXP && C.addXP(10);
        if (C.say) C.say('💐 ' + t);
      };
    }
  }
  if (kind === 'tet') createTet(C, root, ups, scene, fall);
  return {
    kind,
    want: (w) => (kind === 'tet' ? (w === 'festival' || w === 'rain' || w === 'library' ? w : 'tet') : kind === 'xmas' ? 'xmas' : kind === 'teacher' && w !== 'festival' && w !== 'rain' ? 'teacher' : w),
    update(dt, t, st, p) { for (const f of ups) f(dt, t, st, p); },
  };
}
