// Phòng xem nhân vật: xoay, phóng to mặt, đổi đồ, xem động tác, so bản cũ và mới, đo số tam giác / lượt vẽ / khung hình với 1 đến 48 bạn.
import * as THREE from 'three';
import { makeAvatar, animate, disposeAvatar, setRiding, CATALOG, DEFAULT, sanitize, randomLook } from './avatar.js';
import { heroReady } from './hero.js';

const $ = (s) => document.querySelector(s), cv = $('#cv'), Q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const sc = new THREE.Scene(); sc.background = new THREE.Color('#cfe3f5'); sc.add(new THREE.HemisphereLight('#ffffff', '#c9b89c', 1.9)); const sun = new THREE.DirectionalLight('#fff0d8', 2.5); sun.position.set(-5, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 40 }); sc.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e9dcc3', roughness: 0.95 })); floor.receiveShadow = true; sc.add(floor);
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100), S = { mode: Q.get('mode') || 'both', pose: 'idle', walk: false, n: +Q.get('n') || 1, yaw: 0.35, pitch: 0.08, dist: 9, ty: 1.4, spin: false, mix: true, L: { ...DEFAULT, hair: 'side' } };
let list = [];
const POSES = [['idle', 'Đứng'], ['walk', 'Đi'], ['run', 'Chạy'], ['wave', 'Vẫy tay'], ['cheer', 'Ăn mừng'], ['dance', 'Nhảy'], ['clap', 'Vỗ tay'], ['heart', 'Bắn tim'], ['sad', 'Buồn'], ['sit', 'Ngồi'], ['highfive', 'Đập tay'], ['fish', 'Câu cá'], ['swim', 'Bơi'], ['ride', 'Đạp xe']];
function build() {
  for (const a of list) { if (a.userData.ride) setRiding(a, false); sc.remove(a); disposeAvatar(a); } list = [];
  const kinds = S.mode === 'both' ? ['old', 'new'] : [S.mode]; let sd = 11; const rnd = Math.random; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // cùng một nhóm bạn cho hai bản
  const looks = [...Array(S.n)].map((_, i) => (i && S.mix ? { ...randomLook(), animal: 'none', aura: 'none' } : S.L)); Math.random = rnd;
  kinds.forEach((k, q) => looks.forEach((L, i) => { const a = makeAvatar({ ...L, ride: S.pose === 'ride' ? 'bike' : 'none' }, { name: 'Minh An', cls: '7A1', school: 'IT Island' }, S.n < 6, k), c = Math.ceil(Math.sqrt(S.n * 1.6)), row = Math.floor(i / c), x = S.n === 1 ? 0 : ((i % c) - (Math.min(c, S.n) - 1) / 2) * 1.35, side = kinds.length > 1 ? (q ? 1 : -1) * (S.n === 1 ? 0.95 : c * 0.72 + 0.4) : 0; a.position.set(x + side, 0, -row * 1.5 + (S.n > 1 ? 2 : 0)); a.userData.t = i * 1.7; sc.add(a); list.push(a); if (S.pose === 'ride') setRiding(a, true); }));
  $('#tag').innerHTML = kinds.length > 1 ? '<span>Bản cũ</span><span>Bản mới</span>' : ''; pose();
}
const pose = () => { for (const a of list) { const u = a.userData; u.pose = ['walk', 'run', 'ride'].includes(S.pose) ? 'idle' : S.pose; u.speed = { walk: 0.55, run: 1.15, ride: 1 }[S.pose] || 0; u.mps = u.speed * 5; } };
const btn = (on, d, t) => `<button ${d} aria-pressed="${!!on}">${t}</button>`;
function side() {
  $('#side').innerHTML = `<button data-back>‹ Về đảo</button><h1>Phòng xem nhân vật</h1>${heroReady() ? '' : '<p>Chưa tải được mô hình nhân vật mới, đang hiện bản cũ.</p>'}
    <h2>Bản xem</h2><div class="g">${[['both', 'So sánh'], ['old', 'Bản cũ'], ['new', 'Bản mới']].map(([k, t]) => btn(S.mode === k, `data-m="${k}"`, t)).join('')}</div>
    <h2>Góc nhìn</h2><div class="g">${[['full', 'Toàn thân'], ['face', 'Khuôn mặt'], ['shoe', 'Giày'], ['back', 'Sau lưng']].map(([k, t]) => `<button data-v="${k}">${t}</button>`).join('')}${btn(S.spin, 'data-spin', 'Tự xoay')}</div>
    <h2>Động tác</h2><div class="g">${POSES.map(([k, t]) => btn(S.pose === k, `data-p="${k}"`, t)).join('')}</div>
    <h2>Số nhân vật mỗi bản</h2><div class="g">${[1, 5, 15, 30, 48].map((n) => btn(S.n === n, `data-n="${n}"`, n)).join('')}</div>
    <h2>Trang phục</h2>${Object.entries(CATALOG).filter(([k]) => !['animal', 'wear', 'ride', 'rideColor', 'badge'].includes(k)).map(([k, c]) => (c.colors ? `<label>${c.label}</label><div class="g">${c.colors.map((h) => `<button class="sw" style="background:${h}" data-k="${k}" data-c="${h}" aria-label="${c.label} ${h}" aria-pressed="${S.L[k] === h}"></button>`).join('')}</div>` : `<label>${c.label}<select data-k="${k}">${c.items.map(([id, t]) => `<option value="${id}" ${S.L[k] === id ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`)).join('')}`;
}
const VIEW = { full: [0.35, 0.08, 9, 1.4], face: [0.3, 0.02, 3.6, 2.2], shoe: [0.7, 0.35, 3.2, 0.25], back: [Math.PI - 0.4, 0.1, 9, 1.4] };
const view = (k) => { [S.yaw, S.pitch, S.dist, S.ty] = VIEW[k]; if (S.n > 1) { S.dist = 9 + S.n * 0.36; S.pitch = 0.25; S.ty = 1; } };
$('#side').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('back' in d) return (location.href = 'world.html'); if (d.v) return view(d.v); if ('spin' in d) S.spin = !S.spin; else if (d.m) S.mode = d.m; else if (d.n) { S.n = +d.n; view('full'); } else if (d.p) { const re = d.p === 'ride' || S.pose === 'ride'; S.pose = d.p; if (!re) { pose(); return side(); } } else if (d.c) S.L[d.k] = d.c; const y = $('#side').scrollTop; build(); side(); $('#side').scrollTop = y; };
$('#side').onchange = (e) => { if (e.target.dataset.k) { S.L = sanitize({ ...S.L, [e.target.dataset.k]: e.target.value }); build(); } };
let drag = null; cv.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (!drag) return; S.yaw -= (e.clientX - drag[0]) * 0.008; S.pitch = Math.max(-0.2, Math.min(1.3, S.pitch + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; }; cv.onpointerup = () => (drag = null); cv.onwheel = (e) => { e.preventDefault(); S.dist = Math.max(1.6, Math.min(34, S.dist * (1 + e.deltaY * 0.001))); };
let last = performance.now(), t0 = last, fr = 0, fps = 0; const at = new THREE.Vector3(), info = { calls: 0, tris: 0 };
function draw() { const w = cv.clientWidth, h = cv.clientHeight, pr = r.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } at.set(0, S.ty, 0); cam.position.set(Math.sin(S.yaw) * Math.cos(S.pitch) * S.dist, S.ty + Math.sin(S.pitch) * S.dist, Math.cos(S.yaw) * Math.cos(S.pitch) * S.dist); cam.lookAt(at); r.render(sc, cam); info.calls = r.info.render.calls; info.tris = r.info.render.triangles; }
function frame(now) { requestAnimationFrame(frame); if (globalThis.__hold) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (S.spin) S.yaw += dt * 0.7; for (const a of list) animate(a, dt); draw(); fr++; if (now - t0 > 700) { fps = (fr * 1000) / (now - t0); fr = 0; t0 = now; $('#st').innerHTML = `<table><tr><td>Khung hình</td><td><b>${fps.toFixed(0)}</b>/giây</td></tr><tr><td>Tam giác</td><td><b>${info.tris.toLocaleString('vi')}</b></td></tr><tr><td>Lượt vẽ</td><td><b>${info.calls}</b></td></tr><tr><td>Nhân vật</td><td><b>${list.length}</b></td></tr></table><small>Gồm cả lượt vẽ bóng đổ</small>`; } }
globalThis.__studio = { renderer: r, scene: sc, camera: cam, S, build, side, view, pose, draw, info, list: () => list, step: (dt, n = 1) => { for (let i = 0; i < n; i++) for (const a of list) animate(a, dt); draw(); return { ...info }; } };
build(); side(); requestAnimationFrame(frame);
