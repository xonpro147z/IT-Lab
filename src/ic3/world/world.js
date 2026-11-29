// Đảo IC3 – thế giới 3D cho học sinh: đi lại (đi bộ, xe), Khu ôn luyện, Tủ đồ, Đấu trường, Bảng vàng,
// Nông trại, Chuồng thú, Trạm xe, Sân khấu… và gặp các bạn cùng lớp.
import * as THREE from 'three';
import { buildWorld, ZONES, ISLAND_R, ROAD_R, drawBoard, PENS, ISLANDS, ISLAND2, BRIDGE, LAB, HALL, COURTS, STADIUM, SCHOOL } from './map.js';
import { createNPCs } from './npc.js';
import { createSea } from './sea.js';
import { createSecret } from './secret.js';
import { screenTex } from './school.js';
import { makeAvatar, animate, CATALOG, DEFAULT, sanitize, unlocked, itemNeed, needText, disposeAvatar, randomLook, setRiding, RIDE_SPEED, auraClock } from './avatar.js';
import { portrait, itemIcon } from './portrait.js';
import { createArena } from './arena-client.js';
import { createNav, walkable, inSwim, seabed } from './nav.js';
import { createGames, GAMES } from './games.js';
import { createTyping } from './typing.js';
import { createFarm, CROPS, ITEMS, LIKES } from './farm.js';
import { createSocial, CHAT, EMOTES } from './social.js';
import { createAudio, TRACKS } from './audio.js';
import { createSky, PHASES, WEATHER, SHOWS } from './sky.js';
import { createActivities } from './activities.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = window.desktop && window.desktop.ic3;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const keyOf = (name, cls) => name.trim().toLowerCase() + '|' + cls.trim().toUpperCase();
function toast(msg, ms = 2600) { const d = document.createElement('div'); d.textContent = msg; $('#toast').appendChild(d); setTimeout(() => d.remove(), ms); }

// ---------- cấp độ (giống phần ôn luyện) ----------
const LV = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200];
const LV_TITLE = ['Người mới', 'Tập sự số', 'Nhà khám phá', 'Thám tử thông tin', 'Công dân số', 'Chiến binh bảo mật', 'Nhà sáng tạo', 'Đội trưởng cộng tác', 'Chuyên gia nhí', 'Cao thủ IC3', 'Bậc thầy IC3', 'Huyền thoại số', 'Siêu sao IC3', 'Đại sứ số', 'Vô địch IC3'];
const levelInfo = (xp) => { let l = 0; while (l + 1 < LV.length && xp >= LV[l + 1]) l++; const next = LV[l + 1] ?? LV[l] + 2000; return { lv: l + 1, title: LV_TITLE[l], cur: xp - LV[l], need: next - LV[l] }; };

// ---------- hồ sơ học sinh (dùng chung với phần ôn luyện) ----------
let profiles = {}, meKey = null, me = null;
const newProfile = (name, cls, school) => ({ name, class: cls, school, xp: 0, streak: 0, lastDay: '', best: {}, wrong: {}, badges: {}, st: { answered: 0, correct: 0, tests: 0, perfect: 0, passes: 0, maxCombo: 0, hotOk: 0, chBest: 0, fixed: 0 }, created: Date.now() });
function loadMe() { profiles = store.get('thl.ic3.profiles', {}); meKey = sessionStorage.getItem('thl.ic3.me'); me = meKey && profiles[meKey] ? profiles[meKey] : null; }
function saveMe() { if (!me) return; profiles = store.get('thl.ic3.profiles', {}); profiles[meKey] = me; store.set('thl.ic3.profiles', profiles); }
const looks = () => store.get('thl.ic3.looks', {});
const myLook = () => sanitize(looks()[meKey] || DEFAULT);
function saveLook(L) { const all = looks(); all[meKey] = L; store.set('thl.ic3.looks', all); }
const stats = () => ({ lv: levelInfo(me.xp).lv, ...farm.stats });
function worldId() { const all = store.get('thl.ic3.wid', {}); if (!all[meKey]) { all[meKey] = Math.random().toString(36).slice(2, 10); store.set('thl.ic3.wid', all); } return all[meKey]; }

// ---------- nhiệm vụ hằng ngày ----------
function daily() {
  const t = new Date().toISOString().slice(0, 10); let d = store.get('thl.ic3.daily', {});
  if (d.date !== t || d.key !== meKey) { d = { date: t, key: meKey, base: me.st.answered, closet: false, arena: false, farm: false, hi5: false }; store.set('thl.ic3.daily', d); }
  return d;
}
const markDaily = (k) => { const d = daily(); if (!d[k]) { d[k] = true; store.set('thl.ic3.daily', d); drawQuest(); } };

// ======================= KHỞI TẠO 3D =======================
const canvas = $('#cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
// chất lượng đồ hoạ tự động: máy yếu thì giảm độ phân giải để nhân vật đi mượt hơn
const Q = { pr: Math.min(devicePixelRatio, 1.5), acc: 0, n: 0, cool: 3 };
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9dcff'); scene.fog = new THREE.Fog('#a9dcff', 80, 190);
const audio = createAudio(store);
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 500);
const hemi = new THREE.HemisphereLight('#ffffff', '#88b36a', 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e0', 1.9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 130 }); sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const W = buildWorld(scene);
const nav = createNav(W, ISLAND_R);
// lưới riêng cho các lầu của trường (lầu 1–3 cùng mặt bằng): tường chung + lan can, bàn ghế của lầu 1
const navUp = W.storeys ? createNav(W, ISLAND_R, 0.6, { region: W.storeys.nav, filter: (c) => c.y0 === undefined || (c.y0 > 3 && c.y0 < 4) }) : null;
const onUpper = () => navUp && P.ground > 1.5 && P.pos.x > W.storeys.B.x0 && P.pos.x < W.storeys.B.x1 && P.pos.z > W.storeys.B.z0 && P.pos.z < W.storeys.B.z1;
const farm = createFarm({ scene, W, store, toast, tone, audio });
const sky = createSky({ scene, W, sun, hemi, renderer, ISLAND_R, mat: W.mat, store });
sky.onThunder = () => audio.sfx('thunder');
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- người chơi ----------
const P = {
  pos: new THREE.Vector3(0, 0, 9), vel: new THREE.Vector3(), face: Math.PI, y: 0, vy: 0, ground: 0, path: null, goal: null, onArrive: null, stuck: 0, repath: 0, lock: false, bounds: null, baseY: 0, flaps: 0,
  emote: null, chat: null,
  get target() { return this.goal; }, set target(v) { this.goal = v; if (!v) { this.path = null; this.onArrive = null; } },
};
let player = null, riding = false;
function spawnPlayer() {
  const wasRiding = riding;
  if (player) { dropTag(player); scene.remove(player); disposeAvatar(player); }
  player = makeAvatar(myLook()); scene.add(player);
  riding = wasRiding && setRiding(player, true);
  tagFor(player, esc(me.name), true);
}
const cam = { yaw: Math.PI * 0.22, pitch: 0.82, dist: 26, look: new THREE.Vector3(), focus: null };

// ---------- điều khiển ----------
// Bàn phím chống lỗi bộ gõ tiếng Việt: ưu tiên e.code (vị trí phím); khi Unikey/EVKey/Telex gửi ký tự đã bỏ dấu
// (vd. W → "ư", D → "đ", keyCode 229/231, code rỗng) thì đổi ngược ra phím gốc. Phím "ảo" tự nhả sau 0,6 s nếu không được
// nhắc lại; phím thật cũng tự nhả nếu mất sự kiện nhả phím quá 3 s (tránh nhân vật chạy mãi).
const keys = new Map(); // code → { t: lần cuối nhận, soft }
const down = (...c) => c.some((x) => keys.has(x));
const typing = (e) => e.target.closest && e.target.closest('input,textarea,select,iframe,[contenteditable]');
const overlayOpen = () => [...document.querySelectorAll('.ov')].some((o) => !o.hidden) || arena.blocking();
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const VK = { 87: 'KeyW', 65: 'KeyA', 83: 'KeyS', 68: 'KeyD', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: 'Space', 69: 'KeyE', 13: 'Enter', 16: 'ShiftLeft', 27: 'Escape', 77: 'KeyM', 81: 'KeyQ', 82: 'KeyR', 86: 'KeyV' };
const CH = { w: 'KeyW', 'ư': 'KeyW', a: 'KeyA', 'ă': 'KeyA', 'â': 'KeyA', 's': 'KeyS', d: 'KeyD', 'đ': 'KeyD', e: 'KeyE', 'ê': 'KeyE', ' ': 'Space', m: 'KeyM', q: 'KeyQ', r: 'KeyR', v: 'KeyV' };
function codeOf(e) {
  if (e.code && e.code !== 'Unidentified' && e.keyCode !== 229 && e.keyCode !== 231) return { c: e.code, soft: false };
  if (VK[e.keyCode]) return { c: VK[e.keyCode], soft: true };
  const k = String(e.key || '').toLowerCase(); const c = CH[k] || CH[k.normalize('NFD')[0]] || '';
  return { c, soft: true };
}
const pressed = (c) => keys.has(c);
function pruneKeys() { const now = performance.now(); for (const [c, v] of keys) if (now - v.t > (v.soft ? 600 : 3000)) keys.delete(c); }
// phím tắt chữ (T, O, B, L, N, G, C, F, H, 1–6) tắt sẵn để khỏi bấm nhầm – bật trong ⚙️ Cài đặt
const prefs = Object.assign({ hotkeys: false, quality: 'auto' }, store.get('thl.ic3.prefs', {}));
const setPref = (k, v) => { prefs[k] = v; store.set('thl.ic3.prefs', prefs); document.body.classList.toggle('hk', prefs.hotkeys); };
document.body.classList.toggle('hk', prefs.hotkeys);
let vHold = null;
addEventListener('keydown', (e) => {
  if (typing(e)) return;
  const { c, soft } = codeOf(e); if (!c) return;
  if (c === 'Escape') { if (document.querySelector('.sn-photo')) { document.querySelector('.sn-photo').remove(); return; } if (snap) return closeSelfie(); if (!$('#pop').hidden) { $('#pop').hidden = true; return; } closeOverlays(); return; }
  if (snap) { if (c === 'Space' || c === 'Enter') { e.preventDefault(); shootSelfie(); } return; }
  if (overlayOpen() || !me) return;
  if (MOVE.includes(c) || c === 'Space') e.preventDefault();
  const was = keys.get(c); keys.set(c, { t: performance.now(), soft });
  if (e.repeat || (was && soft)) return;
  switch (c) {
    case 'KeyE': case 'Enter': if (near) act(near); break;
    case 'KeyM': openMap(); break;
    case 'KeyQ': cam.yaw -= Math.PI / 8; break; case 'KeyR': cam.yaw += Math.PI / 8; break;
    case 'Space': if (acts.mode === 'hoop') acts.shoot(); else jump(); break;
    case 'KeyV': if (!soft) { clearTimeout(vHold); toast(riding ? '🚲 Giữ V thêm chút để xuống xe…' : '🚲 Giữ V thêm chút để lên xe…', 700); vHold = setTimeout(() => { if (keys.has('KeyV')) toggleRide(); }, 650); } break; // phải GIỮ phím V mới lên/xuống xe
  }
  if (prefs.hotkeys && !soft) {
    switch (c) {
      case 'KeyT': goTo('closet'); break; case 'KeyO': goTo('study'); break; case 'KeyB': goTo('arena'); break; case 'KeyL': goTo('board'); break; case 'KeyN': goTo('farm'); break;
      case 'KeyH': help(); break; case 'KeyF': highFive(); break; case 'KeyC': openPop('chat'); break; case 'KeyG': openBag(); break;
    }
    if (/^Digit[1-6]$/.test(c)) emote(EMOTES[+c.slice(5) - 1][0]);
  }
  if (MOVE.includes(c)) { P.target = null; if (mark) mark.visible = false; }
});
addEventListener('keyup', (e) => { const { c } = codeOf(e); if (c) keys.delete(c); if (c === 'KeyV') clearTimeout(vHold); if (e.code) keys.delete(e.code); });
addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => keys.clear());
// sau khi đóng một cửa sổ, trả bàn phím về cho trò chơi (tránh phím Space/Enter bấm nhầm nút cũ, hoặc phím bị "kẹt" trong khung ôn luyện)
function refocus() { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); window.focus(); keys.clear(); }
new MutationObserver(() => { if (!overlayOpen()) refocus(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

let drag = null;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => { refocus(); drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, moved: false, btn: e.button }; canvas.setPointerCapture(e.pointerId); $('#pop').hidden = true; });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 6) drag.moved = true;
  if (drag.moved && snap) { snap.off = (drag.so ?? (drag.so = snap.off)) - dx * 0.006; snap.h = Math.max(-0.1, Math.min(0.9, (drag.sh ?? (drag.sh = snap.h)) + dy * 0.004)); return; }
  if (drag.moved) { cam.yaw = drag.yaw - dx * 0.006; cam.pitch = Math.max(0.3, Math.min(1.3, drag.pitch + dy * 0.004)); }
});
canvas.addEventListener('pointerup', (e) => {
  const d = drag; drag = null; if (!d || d.moved || d.btn !== 0 || P.lock || overlayOpen() || !me) return;
  const r = canvas.getBoundingClientRect(); const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(v, camera);
  const hit = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(P.ground > 1 ? P.ground : 0)), hit)) walkTo(hit.x, hit.z, null);
});
canvas.addEventListener('wheel', (e) => { if (snap) { snap.dist = Math.max(2.2, Math.min(14, snap.dist + e.deltaY * 0.01)); return; } cam.dist = Math.max(10, Math.min(48, cam.dist + e.deltaY * 0.02)); }, { passive: true });
// gợn nước khi bơi
const splashes = [];
const splashGeo = new THREE.RingGeometry(0.5, 0.62, 24); splashGeo.rotateX(-Math.PI / 2);
function splashAt(x, z, s = 1) { let m = splashes.find((q) => !q.visible); if (!m) { if (splashes.length > 12) return; m = new THREE.Mesh(splashGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })); scene.add(m); splashes.push(m); } m.position.set(x, -0.8, z); m.userData = { t: 0, s }; m.visible = true; }
function updSplash(dt) { for (const m of splashes) if (m.visible) { m.userData.t += dt; const k = m.userData.t; m.scale.setScalar(m.userData.s * (1 + k * 3)); m.material.opacity = Math.max(0, 0.8 - k * 0.9); if (k > 0.9) m.visible = false; } }
let mark = null;
function clickMark(x, z) {
  if (!mark) { mark = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.55, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })); mark.rotation.x = -Math.PI / 2; scene.add(mark); }
  mark.position.set(x, 0.08, z); mark.userData.t = 0; mark.visible = true;
}
// đi tới (x, z) theo đường tìm được, tự vòng qua vật cản
function walkTo(x, z, onArrive) {
  const path = (onUpper() ? navUp : nav).find(P.pos.x, P.pos.z, x, z);
  if (!path) { toast('Không có lối đi tới chỗ đó'); return false; }
  P.goal = new THREE.Vector3(x, 0, z); P.path = path; P.onArrive = onArrive; P.stuck = 0; P.repath = 0; clickMark(x, z); stopEmote();
  return true;
}

// ---------- di chuyển & va chạm ----------
function collide(p, R) {
  for (let pass = 0; pass < 2; pass++) for (const c of W.colliders) { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > c.r + R || Math.abs(dz) > c.r + R) continue; if (c.y1 !== undefined && (P.y < c.y0 || P.y > c.y1)) continue; const d = Math.hypot(dx, dz), m = c.r + R; if (d < m && d > 1e-4) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; } }
  const wr = W.walkRects.find((r) => p.x > r.x0 - 0.6 && p.x < r.x1 + 0.6 && p.z > r.z0 - 0.4 && p.z < r.z1 + 0.4);
  if (wr && Math.hypot(p.x, p.z) > ISLAND_R - 3) { p.x = Math.max(wr.x0, Math.min(wr.x1 + 2, p.x)); p.z = Math.max(wr.z0, Math.min(wr.z1, p.z)); return; }
  if (!walkable(W, p.x, p.z, 2.2)) { // ra ngoài mép đảo / cầu: kéo về điểm gần nhất còn đi được
    let best = null, bd = 1e9;
    for (const I of W.islands) { const dx = p.x - I.x, dz = p.z - I.z, d = Math.hypot(dx, dz) || 1, r = I.r - 2.25; const q = [I.x + (dx / d) * r, I.z + (dz / d) * r], dd = Math.hypot(q[0] - p.x, q[1] - p.z); if (dd < bd) { bd = dd; best = q; } }
    for (const sg of W.segs) { const [ax, az] = sg.a, [bx, bz] = sg.b, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / L2)), cx = ax + dx * t, cz = az + dz * t, ox = p.x - cx, oz = p.z - cz, od = Math.hypot(ox, oz) || 1, w = sg.w - 0.05; const q = od > w ? [cx + (ox / od) * w, cz + (oz / od) * w] : [p.x, p.z], dd = Math.hypot(q[0] - p.x, q[1] - p.z); if (dd < bd) { bd = dd; best = q; } }
    if (W.swim) { const S = W.swim, r = Math.hypot(p.x, p.z), an = Math.atan2(p.z, p.x), d = Math.atan2(Math.sin(an - S.a), Math.cos(an - S.a)), a2 = S.a + Math.max(-S.da + 0.01, Math.min(S.da - 0.01, d)), r2 = Math.max(S.r0 + 0.1, Math.min(S.r1 - 0.15, r)), q = [Math.cos(a2) * r2, Math.sin(a2) * r2], dd = Math.hypot(q[0] - p.x, q[1] - p.z); if (dd < bd) { bd = dd; best = q; } } // giữ trong vùng tắm biển
    if (best) { p.x = best[0]; p.z = best[1]; }
  }
  if (P.bounds) { const b = P.bounds, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d > b.r) { p.x = b.x + (dx / d) * b.r; p.z = b.z + (dz / d) * b.r; } }
}
const onBridge = (x, z) => { const [ax, az] = BRIDGE.a, [bx, bz] = BRIDGE.b, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = ((x - ax) * dx + (z - az) * dz) / L2; return t >= -0.02 && t <= 1.02 && Math.hypot(x - ax - dx * t, z - az - dz * t) < 3; };
const baseGround = (x, z) => { const s = W.stage; if (s && Math.abs(x - s.x) < s.w && Math.abs(z - s.z) < s.d) return s.y; if (onBridge(x, z)) return BRIDGE.y; for (const r of W.walkRects) if (x > r.x0 && x < r.x1 + 1 && z > r.z0 - 0.4 && z < r.z1 + 0.4) return r.y; if (W.swim && inSwim(W.swim, x, z)) { const r = Math.hypot(x, z); if (r > ISLAND_R - 1) return Math.max(seabed(r, ISLAND_R), SWIM_Y); } return 0; };
const SWIM_Y = -1.05; // độ cao khi bơi (đầu nhô khỏi mặt nước)
const inWater = () => W.swim && inSwim(W.swim, P.pos.x, P.pos.z) && seabed(Math.hypot(P.pos.x, P.pos.z), ISLAND_R) < -0.72;
// mặt sàn cao nhất mà chân em với tới (cy = độ cao hiện tại): sàn các tầng, chiếu nghỉ, bậc thang
function groundAt(x, z, cy = 0.3) {
  let best = baseGround(x, z); const lim = cy + 0.65;
  for (const f of W.floors || []) if (f.y > best && f.y <= lim && x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) best = f.y;
  for (const r of W.ramps || []) { if (x < r.x0 || x > r.x1) continue; const lo = Math.min(r.za, r.zb), hi = Math.max(r.za, r.zb); if (z < lo || z > hi) continue; const y = r.ya + ((r.yb - r.ya) * (z - r.za)) / (r.zb - r.za); if (y > best && y <= lim) best = y; }
  return best;
}
function jump() {
  if (P.lock || riding) return;
  if (P.swim) { audio.sfx('splash'); splashAt(P.pos.x, P.pos.z, 1.6); return; }
  const back = player.userData.L.back, wings = /^(angel|fairy|butterfly|bat|dragon|rainbow)$/.test(back);
  if (acts.busy()) return;
  if (P.y <= P.ground + 0.01) { P.vy = wings ? 9 : 7.5; P.flaps = 0; stopEmote(); audio.sfx('jump'); }
  else if (wings && P.flaps < 3) { P.vy = 6.5; P.flaps++; audio.sfx('flap'); }
}
function step(dt) {
  pruneKeys();
  let ix = 0, iz = 0;
  const free = !P.lock && !overlayOpen();
  if (free) { if (down('KeyW', 'ArrowUp')) iz -= 1; if (down('KeyS', 'ArrowDown')) iz += 1; if (down('KeyA', 'ArrowLeft')) ix -= 1; if (down('KeyD', 'ArrowRight')) ix += 1; }
  if (acts.busy()) {
    if ((ix || iz || P.path) && acts.mode !== 'slide') acts.cancelOnMove();
    else { P.vel.set(0, 0, 0); player.position.set(P.pos.x, P.y, P.pos.z); player.rotation.y = P.face; const u = player.userData; u.speed = acts.mode === 'slide' ? u.speed : 0; u.mps = 0; u.fly = false; u.groundY = P.ground; return; }
  }
  let dir = new THREE.Vector3();
  if (ix || iz) { const f = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), rt = new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)); dir.addScaledVector(f, -iz).addScaledVector(rt, ix).normalize(); P.target = null; }
  else if (P.path && !P.lock) {
    const w = P.path[0], d = new THREE.Vector3(w[0] - P.pos.x, 0, w[1] - P.pos.z), L = d.length();
    if (L < (P.path.length > 1 ? (riding ? 1.6 : 0.8) : 0.45)) { P.path.shift(); if (!P.path.length) { const cb = P.onArrive; P.target = null; if (mark) mark.visible = false; if (cb) cb(); } }
    else dir = d.normalize();
  }
  const run = down('ShiftLeft', 'ShiftRight');
  const wasSwim = P.swim; P.swim = inWater();
  if (P.swim && riding) toggleRide(false);
  if (P.swim !== wasSwim) { audio.sfx('splash'); splashAt(P.pos.x, P.pos.z, 2); if (P.swim && !store.get('thl.ic3.swimTip', false)) { store.set('thl.ic3.swimTip', true); toast('🏊 Đang bơi! Đừng bơi quá xa bờ nhé – phao giới hạn ở phía ngoài.', 4000); } }
  const speed = (riding ? (RIDE_SPEED[player.userData.L.ride] || 12) * (run ? 1.15 : 1) : run ? 10.5 : 7.2) * (P.swim ? 0.5 : 1);
  P.vel.lerp(dir.multiplyScalar(speed), 1 - Math.exp(-dt * (riding ? 5 : 11)));
  const before = P.pos.clone();
  P.pos.addScaledVector(P.vel, dt); collide(P.pos, riding ? 1.0 : 0.55);
  const moved = before.distanceTo(P.pos);
  if (P.path) {
    P.stuck = moved < speed * dt * 0.25 ? P.stuck + dt : 0;
    if (P.stuck > 0.9) { // kẹt: tìm đường lại; kẹt mãi thì đưa thẳng tới nơi
      P.stuck = 0; P.repath++;
      const g = P.goal, cb = P.onArrive;
      const np = P.repath < 3 && (onUpper() ? navUp : nav).find(P.pos.x, P.pos.z, g.x, g.z);
      if (np) P.path = np; else { P.pos.set(g.x, 0, g.z); collide(P.pos, 0.55); P.target = null; if (mark) mark.visible = false; if (cb) cb(); }
    }
  }
  // nhảy, lượn (cánh), bay (ba lô phản lực)
  const L = player.userData.L, wings = /^(angel|fairy|butterfly|bat|dragon|rainbow)$/.test(L.back), jet = L.back === 'jetpack';
  P.ground = groundAt(P.pos.x, P.pos.z, P.y);
  const holdUp = free && keys.has('Space') && !riding;
  let fly = false;
  if (jet && holdUp) { P.vy = Math.min(P.vy + 34 * dt, 6); fly = true; if (P.y > 14) P.vy = Math.min(P.vy, 0); }
  P.vy -= 22 * dt;
  if (wings && holdUp && P.vy < -1.6 && P.y > P.ground + 0.2) { P.vy = -1.6; fly = true; }
  const wasAir = P.y > P.ground + 0.6;
  P.y += P.vy * dt;
  if (P.y <= P.ground) { if (wasAir) audio.sfx('land'); P.y = P.ground; P.vy = 0; P.flaps = 0; }
  const sp = Math.hypot(P.vel.x, P.vel.z);
  if (sp > 0.3) { const a = Math.atan2(P.vel.x, P.vel.z); let d = a - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * (1 - Math.exp(-dt * (riding ? 6 : 11))); }
  player.position.set(P.pos.x, P.y + (P.baseY || 0), P.pos.z); player.rotation.y = P.face;
  if (P.swim) { if (!P.emote && (player.userData.pose === 'idle' || player.userData.pose === 'swim')) player.userData.pose = 'swim'; P.splT = (P.splT || 0) - dt; if (sp > 1 && P.splT <= 0) { P.splT = 0.5; splashAt(P.pos.x, P.pos.z, 1); } }
  else if (player.userData.pose === 'swim') player.userData.pose = 'idle';
  const u = player.userData; u.speed = sp / 7.2; u.mps = sp; u.fly = fly || (P.y > P.ground + 0.3 && (wings || jet)); u.groundY = P.ground;
  if (P.emote && (sp > 1 || performance.now() > P.emote.until)) stopEmote();
  if (!P.emote && !arena.active() && u.pose !== 'idle' && !['cheer', 'sad', 'wave'].includes(u.pose)) u.pose = 'idle';
}

// ---------- biểu cảm & nói ----------
function emote(pose, ms = 3500) { if (!player || arena.active()) return; P.emote = { pose, until: performance.now() + ms }; player.userData.pose = pose; P.vel.set(0, 0, 0); P.target = null; audio.sfx(pose); $('#pop').hidden = true; }
function stopEmote() { if (P.emote) { P.emote = null; if (player && !arena.active()) player.userData.pose = 'idle'; } }
function say(i) { P.chat = [i, Date.now()]; bubble(player, CHAT[i]); audio.sfx('pop'); $('#pop').hidden = true; }
function openPop(kind) {
  const el = $('#pop');
  if (!el.hidden && el.dataset.kind === kind) { el.hidden = true; return; }
  el.dataset.kind = kind; el.hidden = false;
  if (kind === 'emote') el.innerHTML = `<div class="emo">${EMOTES.map(([p, ic, t], i) => `<button data-e="${p}" title="${t} (phím ${i + 1})"><i>${ic}</i><small>${t}</small><kbd>${i + 1}</kbd></button>`).join('')}</div>`;
  else el.innerHTML = `<div class="chat">${CHAT.map((c, i) => `<button data-c="${i}">${esc(c)}</button>`).join('')}</div>`;
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) emote(b.dataset.e); else say(+b.dataset.c); refocus(); };
}
// bong bóng lời nói trên đầu
const bubbles = new Map();
function bubble(av, text) { let b = bubbles.get(av); if (!b) { const el = document.createElement('div'); el.className = 'say'; $('#labels').appendChild(el); b = { el }; bubbles.set(av, b); } b.el.textContent = text; b.until = performance.now() + 4500; }

// ---------- xe ----------
let helmetTip = false;
function toggleRide(force) {
  if (!player || arena.active() || P.lock) return;
  const L = player.userData.L; const on = force ?? !riding;
  if (on && L.ride === 'none') { toast('🚲 Em chưa chọn xe – ghé Trạm xe để chọn nhé!'); goTo('garage'); return; }
  riding = setRiding(player, on); stopEmote(); P.y = Math.max(P.y, P.ground);
  if (riding) { tone([392, 523, 659], 0.07, 'square', 0.05, 0.04); if (['bike', 'moto', 'scooter'].includes(L.ride) && L.hat !== 'helmet' && !helmetTip) { helmetTip = true; setTimeout(() => toast('⛑️ Nhớ đội mũ bảo hiểm khi đi xe nhé! (Tủ đồ → Mũ → Mũ bảo hiểm)', 4200), 600); } }
  drawActs();
}

// ---------- gặp bạn: đập tay, tặng quà ----------
function highFive() {
  if (!player || arena.active()) return;
  const o = social.nearest(4);
  if (!o) { toast('🙌 Đứng gần một bạn rồi bấm F để đập tay'); return; }
  P.face = Math.atan2(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z); emote('highfive', 1600);
  social.send(o.id, 'hi5'); toast(`🙌 Em đập tay với ${o.n}!`); markDaily('hi5');
}
function onSocialEvent(ev, o) {
  const who = (o && o.n) || ev.n || 'Một bạn';
  if (ev.type === 'hi5') { emote('highfive', 1600); if (o) P.face = Math.atan2(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z); toast(`🙌 ${who} đập tay với em!`); markDaily('hi5'); }
  if (ev.type === 'gift' && ev.data && ITEMS[ev.data.item]) { farm.give(ev.data.item); const it = ITEMS[ev.data.item]; toast(`🎁 ${who} tặng em 1 ${it.icon} ${it.name}!`, 3600); audio.sfx('gift'); setTimeout(() => emote('heart', 2000), 700); drawBagBtn(); }
}
const social = createSocial({
  THREE, scene, api, esc, toast, makeAvatar, animate, setRiding, disposeAvatar, tagFor: (av, h) => tagFor(av, h, false), dropTag,
  getMe: () => (me ? { id: worldId(), name: me.name, class: me.class, look: myLook() } : null),
  getState: () => { const r = (v) => Math.round(v * 100) / 100; return { x: r(P.pos.x), z: r(P.pos.z), y: r(P.y + (P.baseY || 0)), f: r(P.face), p: player ? player.userData.pose : 'idle', r: riding ? player.userData.L.ride : '', fl: player && player.userData.fly ? 1 : 0, ch: P.chat, g: r(P.ground), nt: P.notes.length ? P.notes : undefined, fw: secret && secret.last() ? secret.last() : undefined }; },
  myPos: () => P.pos, bubble, onEvent: onSocialEvent, audio, onFireworks: (x, z) => secret && secret.show(x, z, true),
});
let secret = null, sea = null, fwView = null; // fwView: camera ngẩng lên xem pháo hoa

// ---------- hoạt động: ngồi, xích đu, cầu trượt, câu cá, vỏ sò, đá bóng, piano ----------
const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
P.notes = [];
const acts = createActivities({
  scene, W, P, audio, farm, ITEMS, ISLAND_R, sparkTex, toast, modal, markDaily, emote: (p, ms) => emote(p, ms),
  player: () => player, setPose: (p) => { if (player) player.userData.pose = p; P.emote = null; }, groundAt: (x, z) => groundAt(x, z),
  drawBag: () => drawBagBtn(), refreshPrompt: () => { promptKey = ''; }, others: () => [...social.list(), ...(npcs ? npcs.kickers() : [])],
  sendNote: (m) => { P.notes.push([m, Date.now()]); if (P.notes.length > 8) P.notes.shift(); },
});
// ---------- học sinh NPC trên Đảo Học đường ----------
let npcs = null; // tạo sau khi có nhãn tên (xem cuối tệp)
// ---------- tương tác theo khu vực ----------
let near = null;
const ACT = {
  study: { ic: '📚', t: 'Khu ôn luyện', s: 'Luyện tập, kiểm tra, thử thách 60 giây', b: 'Vào ôn luyện' },
  lab: { ic: '💻', t: 'Phòng tin học', s: 'Máy tính, trò chơi pixel, góc lắp ráp PC', b: 'Vào phòng' },
  hall: { ic: '🏟️', t: 'Nhà thi đấu đa năng', s: 'Bóng rổ, khán đài, bóng bàn', b: 'Vào nhà thi đấu' },
  pc: { ic: '🖥️', t: 'Máy tính', s: 'Ngồi vào máy: trò chơi, lắp ráp PC, ôn luyện IC3', b: 'Bật máy' },
  school: { ic: '🏫', t: 'Trường THCS Đảo IC3', s: 'Trệt + 3 lầu · 22 lớp học, thư viện, văn phòng · cầu thang ở hai đầu nhà', b: 'Vào trường' },
  pcbench: { ic: '🛠️', t: 'Bàn lắp ráp máy tính', s: 'Tháo lắp linh kiện PC trong 3D', b: 'Lắp ráp' },
  arena: { ic: '⚔️', t: 'Đấu trường', s: 'Nhập mã phòng thầy cô cho để thi đấu', b: 'Vào thi đấu', red: true },
  closet: { ic: '👕', t: 'Tủ đồ thời trang', s: 'Thay tóc, áo, mũ, cánh, hiệu ứng, xe', b: 'Thay đồ' },
  board: { ic: '🏆', t: 'Bảng vàng', s: 'Xếp hạng XP và gõ phím của lớp em', b: 'Xem bảng' },
  garage: { ic: '🚲', t: 'Trạm xe', s: 'Chọn xe đạp, ván trượt, xe hơi… để đi khắp đảo', b: 'Chọn xe' },
  stage: { ic: '🎤', t: 'Sân khấu', s: 'Lên sân khấu nhảy cùng các bạn', b: 'Nhảy nào!' },
  home: { ic: '🏠', t: 'Cổng TinHocLab', s: 'Về trang chủ TinHocLab', b: 'Ra cổng' },
};
function promptFor(t) {
  const ap = acts.promptFor(t); if (ap) return ap;
  if (t.id === 'plot') {
    const s = farm.plotState(t.i);
    const b = s.state === 'empty' ? 'Gieo hạt' : s.state === 'ripe' ? 'Thu hoạch' : !s.watered ? 'Tưới nước 💧' : '';
    return { ic: '🌱', t: `Luống rau số ${t.i + 1}`, s: s.text, b, green: true };
  }
  if (t.id === 'pen') { const p = PENS.find((x) => x.id === t.pen); return { ic: p.icon, t: p.name, s: `Cho ăn, vuốt ve${p.id === 'chicken' && farm.eggs ? ` · có ${farm.eggs} quả trứng 🥚` : ''}`, b: 'Chăm sóc' }; }
  if (t.id === 'camp') return (W.fireLight || 0) > 0.15 ? { ic: '🔥', t: 'Lửa trại', s: 'Ngồi quây quần bên lửa trại cùng các bạn', b: 'Ngồi xuống' } : { ic: '🪵', t: 'Lửa trại', s: 'Lửa trại được đốt vào buổi tối – quay lại sau 18 giờ nhé!', b: '' };
  if (t.id === 'npc') { const n = npcs && npcs.get(t.i); if (n) return { ic: n.kind === 'foot' ? '⚽' : '🧑‍🎓', t: n.name, s: `${n.cls} · ${n.kind === 'pc' ? 'đang dùng máy tính' : n.kind === 'sit' ? 'đang học bài' : n.kind === 'foot' ? 'đang đá bóng' : 'bạn cùng trường'}`, b: 'Trò chuyện' }; }
  return ACT[t.id];
}
let promptKey = '';
function updateNear() {
  let best = null;
  if (!arena.active()) for (const t of W.triggers) { if (t.off) continue; const d = Math.hypot(P.pos.x - t.x, P.pos.z - t.z); if (d < t.r && Math.abs(P.ground - (t.fy || 0)) < 1.5 && (!best || d < best.d)) best = { ...t, d }; }
  if (cam.save) best = null; // đang ngồi trước máy tính
  const el = $('#prompt');
  if (!best || overlayOpen()) { near = best; if (!el.hidden) el.hidden = true; promptKey = ''; return; }
  near = best;
  const a = promptFor(best), k = best.id + (best.i ?? best.pen ?? '') + a.s + a.b;
  if (k === promptKey && !el.hidden) return; promptKey = k;
  el.innerHTML = `<span class="ic">${a.ic}</span><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span>${a.b ? `<button class="btn sm ${a.red ? 'red' : a.green ? 'green' : ''}"><kbd>E</kbd>${a.b}</button>` : ''}`;
  const b = el.querySelector('button'); if (b) b.onclick = () => act(best);
  el.hidden = false;
}
function act(t) {
  if (typeof t === 'string') t = { id: t };
  P.target = null; keys.clear();
  const id = t.id;
  if (['seat', 'slide', 'piano', 'shell', 'fish', 'hoop'].includes(id)) {
    if (riding) toggleRide(false); const r = acts.act(t);
    const st = id === 'seat' && W.seats[t.i];
    if (st && st.kind === 'view' && acts.mode === 'sit') { if (!cam.save) cam.save = { dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw }; cam.yaw = st.face + Math.PI; cam.pitch = 0.16; cam.dist = 8; toast('🌅 Ngồi ngắm biển – kéo chuột để nhìn quanh, bấm W A S D để đứng dậy', 3500); }
    return r;
  }
  if (id === 'pc') { if (riding) toggleRide(false); return openPC(t.i); }
  if (id === 'camp') { if ((W.fireLight || 0) <= 0.15) return toast('🪵 Lửa trại chỉ đốt vào buổi tối. Em có thể đổi giờ trong ô thời gian phía trên để xem thử!', 4000); const si = (W.campSeats || []).find((k) => !W.triggers.some((q) => q.id === 'seat' && q.i === k && q.off)); if (si !== undefined) { const s0 = W.seats[si]; return walkTo(s0.x + Math.sin(s0.face) * -1.2, s0.z + Math.cos(s0.face) * -1.2, () => acts.act({ id: 'seat', i: si })); } return; }
  if (id === 'npc') { const n = npcs.talk(t.i); if (n) { P.face = Math.atan2(n.x - P.pos.x, n.z - P.pos.z); emote('wave', 1200); } return; }
  if (id === 'school') { if (riding) toggleRide(false); toast('🏫 Trường có tầng trệt + 3 lầu. Cầu thang ở hai đầu dãy nhà – cứ đi thẳng lên bậc thang là lên lầu!', 5000); return walkTo(138, -185.2, null); }
  if (id === 'pcbench') { if (riding) toggleRide(false); return openBench(); }
  if (id === 'lab') { if (riding) toggleRide(false); toast('💻 Vào Phòng tin học: ngồi vào máy (E) để chơi game, ôn luyện; góc lắp ráp ở bên phải.', 4200); return walkTo(107, -128, null); }
  if (id === 'hall') { if (riding) toggleRide(false); toast('🏟️ Nhà thi đấu: ném rổ, ngồi khán đài, bóng bàn…', 3600); return walkTo(133, -146, null); }
  if (['study', 'arena', 'closet'].includes(id) && riding) toggleRide(false);
  if (id === 'study') openStudy();
  if (id === 'closet') openCloset();
  if (id === 'arena') arena.openJoin();
  if (id === 'board') showBoard();
  if (id === 'garage') openGarage();
  if (id === 'stage') { if (riding) toggleRide(false); walkTo(W.stage.x + (Math.random() - 0.5) * 8, W.stage.z + (Math.random() - 0.5) * 4, () => emote('dance', 8000)); }
  if (id === 'plot') actPlot(t.i);
  if (id === 'pen') openPen(t.pen);
  if (id === 'home') { document.body.classList.add('leaving'); setTimeout(() => (location.href = '../../index.html'), 150); }
}
function goTo(id) {
  if (arena.active()) { toast('Em đang ở trong Đấu trường – bấm "Rời phòng" trước nhé.'); return; }
  const t = W.triggers.find((x) => x.id === id);
  if (!t) { const z = ZONES[id]; if (z) walkTo(z.pos[0], z.pos[1] + (id === 'farm' ? 13 : id === 'zoo' ? -2 : 0), null); return; }
  if (Math.hypot(P.pos.x - t.x, P.pos.z - t.z) < t.r) { act(t); return; }
  walkTo(t.x, t.z, () => act(t));
}
$('#hudSkills').onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) goTo(b.dataset.go); };

// ---------- Nông trại ----------
function unlockSnapshot() { const st = stats(), out = new Set(); for (const [cat, c] of Object.entries(CATALOG)) for (const it of c.items || []) if (it[2] && typeof it[2] === 'string' && unlocked(cat, it[0], st)) out.add(cat + ':' + it[0]); return out; }
function announceUnlocks(before) { const after = unlockSnapshot(); for (const k of after) if (!before.has(k)) { const [cat, id] = k.split(':'); const it = CATALOG[cat].items.find((x) => x[0] === id); setTimeout(() => { toast(`🔓 Mở khoá đồ mới: ${it[1]}! Vào Tủ đồ để mặc nhé.`, 4200); audio.sfx('unlock'); }, 700); } }
function actPlot(i) {
  const s = farm.plotState(i);
  if (s.state === 'empty') {
    const crops = Object.entries(CROPS);
    modal(`<div class="big">🌱</div><h2>Gieo hạt luống số ${i + 1}</h2><p class="muted" style="margin:0 0 12px">Tưới nước để rau lớn nhanh hơn. Thu hoạch xong em có thể cho thú ăn hoặc tặng bạn.</p>
      <div class="seeds">${crops.map(([k, c]) => { const lock = c.need && farm.stats.h < c.need; return `<button data-k="${k}" class="${lock ? 'lock' : ''}"><i>${c.icon}</i><b>${c.name}</b><small>${lock ? `🔒 Thu hoạch ${c.need} lần` : `${c.time} giây`}</small></button>`; }).join('')}</div>
      <button class="btn ghost" data-x style="margin-top:14px">Để sau</button>`);
    $('#ovModal .seeds').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.classList.contains('lock')) { toast('🔒 Thu hoạch thêm để mở loại hạt này'); return; } farm.plant(i, b.dataset.k); $('#ovModal').hidden = true; toast(`🌱 Đã gieo ${CROPS[b.dataset.k].icon} ${CROPS[b.dataset.k].name}. Nhớ tưới nước nhé!`); promptKey = ''; };
    return;
  }
  if (s.state === 'grow') { if (!s.watered) { farm.water(i); emote('clap', 900); toast('💧 Đã tưới – rau sẽ lớn nhanh hơn!'); promptKey = ''; } return; }
  if (s.state === 'ripe') {
    const before = unlockSnapshot(); const r = farm.harvest(i); if (!r) return;
    toast(`🧺 Thu hoạch ${r.n} ${CROPS[r.kind].icon} ${CROPS[r.kind].name}!`); emote('cheer', 1500); markDaily('farm'); drawBagBtn(); promptKey = '';
    announceUnlocks(before);
  }
}
function openPen(id) {
  const pen = PENS.find((x) => x.id === id), inv = farm.inv, foods = Object.keys(CROPS).filter((k) => inv[k]);
  const likes = LIKES[id] || [];
  modal(`<div class="big">${pen.icon}</div><h2>${pen.name}</h2><p class="muted" style="margin:0 0 12px">Các bạn ấy thích: ${likes.map((k) => CROPS[k].icon + ' ' + CROPS[k].name).join(', ')}</p>
    ${foods.length ? `<div class="seeds">${foods.map((k) => `<button data-feed="${k}" class="${likes.includes(k) ? 'like' : ''}"><i>${CROPS[k].icon}</i><b>${CROPS[k].name}</b><small>còn ${inv[k]}${likes.includes(k) ? ' · ❤️ thích' : ''}</small></button>`).join('')}</div>` : '<p class="muted">Em chưa có rau – ra 🥕 Nông trại trồng rau rồi quay lại cho ăn nhé!</p>'}
    <div style="display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap"><button class="btn" id="penPet">🤚 Vuốt ve</button>${id === 'chicken' ? `<button class="btn" id="penEgg" ${farm.eggs ? '' : 'disabled'}>🥚 Nhặt trứng (${farm.eggs})</button>` : ''}<button class="btn ghost" data-x>Đóng</button></div>`);
  const o = $('#ovModal');
  o.querySelectorAll('[data-feed]').forEach((b) => (b.onclick = () => {
    const before = unlockSnapshot(); const r = farm.feed(id, b.dataset.feed); if (!r) return; o.hidden = true;
    toast(r.liked ? `😍 Các bạn ${pen.icon} rất thích món này!` : `${pen.icon} Măm măm… cảm ơn em!`);
    if (r.gift && r.gift !== 'egg') toast(`🎁 Nhận được 1 ${ITEMS[r.gift].icon} ${ITEMS[r.gift].name}!`);
    if (r.gift === 'egg') setTimeout(() => toast('🥚 Gà vừa đẻ trứng – nhặt trứng ở chuồng gà nhé!'), 2600);
    markDaily('farm'); drawBagBtn(); announceUnlocks(before); emote('clap', 1200);
  }));
  $('#penPet').onclick = () => { farm.pet(id); o.hidden = true; emote('heart', 1500); };
  if ($('#penEgg')) $('#penEgg').onclick = () => { const n = farm.collectEggs(); o.hidden = true; if (n) { toast(`🥚 Nhặt được ${n} quả trứng!`); drawBagBtn(); } };
}
// túi đồ
function drawBagBtn() { const n = Object.values(farm.inv).reduce((a, b) => a + b, 0); const el = $('#actBag'); if (el) el.querySelector('.n').textContent = n || ''; }
function openBag() {
  const inv = farm.inv, items = Object.entries(inv).filter(([, n]) => n > 0), friend = social.nearest(6);
  modal(`<div class="big">🎒</div><h2>Túi đồ</h2>${items.length ? `<div class="seeds">${items.map(([k, n]) => `<div class="bagit"><i>${ITEMS[k].icon}</i><b>${ITEMS[k].name}</b><small>× ${n}</small>${friend ? `<button class="btn sm" data-gift="${k}">🎁 Tặng ${esc(friend.n.split(' ').pop())}</button>` : ''}</div>`).join('')}</div>` : '<p class="muted">Túi còn trống – ra Nông trại trồng rau nhé!</p>'}
    <p class="muted" style="font-size:13px;margin-top:12px">${friend ? `Đang đứng gần <b>${esc(friend.n)}</b> – em có thể tặng quà.` : 'Đứng gần một bạn để tặng quà cho bạn ấy.'} · Đã thu hoạch ${farm.stats.h} lần · cho thú ăn ${farm.stats.f} lần</p>
    <button class="btn ghost" data-x style="margin-top:8px">Đóng</button>`, 'dlg wide');
  $('#ovModal').querySelectorAll('[data-gift]').forEach((b) => (b.onclick = () => { const k = b.dataset.gift; if (!friend || !farm.take(k)) return; social.send(friend.id, 'gift', { item: k }); toast(`🎁 Đã tặng ${friend.n} 1 ${ITEMS[k].icon} ${ITEMS[k].name}`); emote('heart', 1500); drawBagBtn(); $('#ovModal').hidden = true; }));
}

// ---------- Trạm xe ----------
function openGarage() {
  const st = stats(), L = myLook(), C = CATALOG.ride;
  let pick = L.ride === 'none' ? 'bike' : L.ride, color = L.rideColor;
  const draw = () => {
    modal(`<div class="big">🚲</div><h2>Trạm xe</h2><p class="muted" style="margin:0 0 12px">Chọn xe để đi khắp đảo – <b>giữ</b> <kbd>V</kbd> (hoặc bấm nút 🚲 Lên xe) để lên / xuống xe. Lên cấp để mở thêm xe mới!</p>
      <div class="seeds">${C.items.filter((x) => x[0] !== 'none').map(([id, name]) => { const ok = unlocked('ride', id, st), n = itemNeed('ride', id); return `<button data-r="${id}" class="${pick === id ? 'on' : ''} ${ok ? '' : 'lock'}"><i>${itemIcon('ride', id, L, 42)}</i><b>${name}</b><small>${ok ? `${Math.round(RIDE_SPEED[id] * 3.6)} km/h` : '🔒 ' + needText(n)}</small></button>`; }).join('')}</div>
      <div class="sw" style="justify-content:center;margin-top:12px">${CATALOG.rideColor.colors.map((c) => `<button data-c="${c}" class="${color === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button class="btn ghost" data-x>Đóng</button><button class="btn red" id="gGo">🚀 Lên xe</button></div>`, 'dlg wide');
    const o = $('#ovModal');
    o.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { if (b.classList.contains('lock')) { toast('🔒 ' + needText(itemNeed('ride', b.dataset.r)) + ' để mở xe này'); return; } pick = b.dataset.r; draw(); }));
    o.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { color = b.dataset.c; draw(); }));
    $('#gGo').onclick = () => { const nl = { ...myLook(), ride: pick, rideColor: color }; saveLook(nl); o.hidden = true; riding = true; spawnPlayer(); arena.lookChanged(); drawActs(); toggleRide(true); };
  };
  draw();
}

// ---------- toà nhà: mái ẩn, tường mờ khi em ở bên trong ----------
function updateRoofs() {
  const S = W.storeys;
  if (S) {
    const B = S.B, inside = P.pos.x > B.x0 && P.pos.x < B.x1 && P.pos.z > B.z0 && P.pos.z < B.z1, k = Math.max(0, Math.min(S.n - 1, Math.floor((P.ground + 0.4) / S.h)));
    S.roof.visible = !inside;
    S.groups.forEach((g, j) => { g.visible = !inside || j <= k; const o = inside && j === k ? 0.22 : 1; for (const m of [S.wallMs[j], S.trimMs[j]]) { m.opacity += (o - m.opacity) * 0.2; m.depthWrite = m.opacity > 0.9; } });
  }
  for (const r of W.roofs || []) {
    const B = r.B, inside = P.pos.x > B.x0 && P.pos.x < B.x1 && P.pos.z > B.z0 && P.pos.z < B.z1;
    r.roof.visible = !inside; const o = inside ? 0.18 : 1;
    for (const m of [r.wallM, r.trimM]) { m.opacity += (o - m.opacity) * 0.2; m.depthWrite = m.opacity > 0.9; }
  }
}

// ---------- khung nhúng (Tháo lắp 3D) ----------
function openFrame(url, title) {
  const o = $('#ovFrame'); o.innerHTML = `<div class="fbar"><button class="btn sm" id="frX">‹ Về Phòng tin học</button><b>${esc(title)}</b></div><iframe src="${url}" title="${esc(title)}"></iframe>`; o.hidden = false; $('#prompt').hidden = true;
  $('#frX').onclick = () => { o.hidden = true; o.innerHTML = ''; acts.standUp(); };
}
function openBench() {
  P.face = -Math.PI / 2;
  modal(`<div class="big">🛠️</div><h2>Góc lắp ráp máy tính</h2><p class="muted" style="margin:0 0 12px">Mô hình 3D thật của một bộ máy tính để bàn.</p>
    <div class="seeds"><button data-m="explore"><i>🔍</i><b>Khám phá</b><small>Xem từng linh kiện, X-quang, mặt cắt</small></button><button data-m="practice"><i>🧩</i><b>Lắp ráp</b><small>Lắp từng bước theo hướng dẫn</small></button><button data-m="teardown"><i>🪛</i><b>Tháo lắp</b><small>Kéo linh kiện ra, lắp lại đúng chỗ</small></button></div>
    <button class="btn ghost" data-x style="margin-top:14px">Để sau</button>`, 'dlg wide');
  $('#ovModal .seeds').onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; $('#ovModal').hidden = true; markDaily('play'); openFrame(`../../anatomy/index.html?scale=pc&asm=${b.dataset.m}`, b.querySelector('b').textContent + ' – Lắp ráp máy tính'); };
}

// ---------- máy tính trong Phòng tin học ----------
export const GAME_PASS = 850; // điểm bài kiểm tra IC3 trong ngày cần đạt để mở khoá trò chơi
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const todayExam = () => { loadMe(); return (me && me.examDay && me.examDay[todayKey()]) || 0; };
let pcGames = null, pcIdx = -1;
let pcScreen = null, pcTok = 0;
const scrTex = { boot: screenTex('boot'), desk: screenTex('desk') };
// bấm E: đi tới ghế → ngồi xuống → máy khởi động trên màn hình 3D → rồi mới hiện màn hình máy tính
function openPC(i) {
  const pc = W.pcs[i], tok = ++pcTok;
  walkTo(pc.x, pc.z + 0.45, () => {
    if (tok !== pcTok) return;
    pcIdx = i; acts.sitAt({ kind: 'pc', x: pc.x, z: pc.z, y: pc.y, face: pc.face }); if (player) player.userData.pose = 'piano';
    if (!cam.save) cam.save = { dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw };
    cam.focus = new THREE.Vector3(pc.mx, pc.my - 1.6 - 0.05, pc.mz); cam.focus.fast = true; cam.focus.fp = true; cam.look.set(pc.mx, pc.my - 0.05, pc.mz); cam.dist = 1.5; cam.pitch = 0.12; cam.yaw = pc.face + Math.PI;
    if (player) player.visible = false; // nhìn thẳng vào màn hình như đang ngồi trước máy
    if (!pcScreen) { pcScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshBasicMaterial({ map: scrTex.boot })); scene.add(pcScreen); }
    pcScreen.material.map = scrTex.boot; pcScreen.position.set(pc.mx, pc.my, pc.mz + 0.015); pcScreen.rotation.y = pc.face + Math.PI; pcScreen.visible = true;
    audio.sfx('boot');
    setTimeout(() => { if (tok === pcTok && acts.mode === 'sit') pcScreen.material.map = scrTex.desk; }, 1100);
    setTimeout(() => { if (tok === pcTok && acts.mode === 'sit') showPC(); }, 1700);
  });
}
function pcCamCheck() { if (cam.save && acts.mode !== 'sit' && $('#ovModal').hidden) { cam.focus = null; if (player) player.visible = true; Object.assign(cam, cam.save); cam.save = null; if (pcScreen) pcScreen.visible = false; pcTok++; } }
function showPC() {
  const o = modal(`<div class="mon"><div class="scr" id="pcScr"></div><div class="stand"></div></div>`, 'pcwin');
  const ovm = o.parentElement;
  const obs = new MutationObserver(() => { if (ovm.hidden) { obs.disconnect(); if (pcGames) { pcGames.close(); pcGames = null; } if (acts.mode === 'sit') acts.standUp(); } });
  obs.observe(ovm, { attributes: true, attributeFilter: ['hidden'] });
  desktop();
}
function desktop(win) {
  const scr = $('#pcScr'); if (!scr) return;
  if (pcGames) { pcGames.close(); pcGames = null; }
  const sc = todayExam(), ok = sc >= GAME_PASS, now = new Date();
  scr.innerHTML = `<div class="desk">
    <div class="icons">
      <button data-app="games"><i>🎮${ok ? '' : '<s>🔒</s>'}</i><span>Trò chơi</span></button>
      <button data-app="build"><i>🛠️</i><span>Lắp ráp PC</span></button>
      <button data-app="study"><i>📚</i><span>Ôn luyện IC3</span></button>
      <button data-app="typing"><i>⌨️</i><span>Luyện gõ phím</span></button>
      <button data-app="today"><i>📊</i><span>Kết quả hôm nay</span></button>
    </div>
    <div class="win" id="pcWin"></div>
    <div class="task"><span class="st">🪟 TinHocLab OS</span><span class="who">👤 ${esc(me.name)} · Lớp ${esc(me.class)}</span><span class="lock ${ok ? 'on' : ''}">${ok ? '🎮 Đã mở khoá trò chơi' : `🔒 Trò chơi: cần ${GAME_PASS} điểm`}</span><span class="clk">${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}</span><button class="off" data-x title="Tắt máy">⏻</button></div></div>`;
  scr.querySelectorAll('[data-app]').forEach((b) => (b.onclick = () => openApp(b.dataset.app)));
  openApp(win || (ok ? 'games' : 'today'));
}
function openApp(app) {
  const w = $('#pcWin'); if (!w) return; audio.sfx('click');
  if (pcGames) { pcGames.close(); pcGames = null; }
  const sc = todayExam(), ok = sc >= GAME_PASS;
  const head = (ic, t) => `<div class="wt"><span>${ic} ${t}</span><button class="wx" data-x2>✕</button></div>`;
  if (app === 'today' || (app === 'games' && !ok)) {
    const pct = Math.min(100, (sc / GAME_PASS) * 100);
    w.innerHTML = head('📊', app === 'games' ? 'Trò chơi đang khoá' : 'Kết quả hôm nay') + `<div class="wb today">
      <div class="big2">${ok ? '🎉' : '🔒'}</div>
      <h3>${ok ? 'Hôm nay em đã mở khoá trò chơi!' : 'Làm bài kiểm tra IC3 để mở khoá trò chơi'}</h3>
      <p>Mỗi ngày, em cần <b>1 bài KIỂM TRA</b> (chủ đề, thi thử hoặc đề của thầy cô) đạt <b>từ ${GAME_PASS}/1000 điểm</b>. Mở khoá xong em được chơi đến hết ngày.</p>
      <div class="pbar"><i style="width:${pct}%"></i><span>Điểm cao nhất hôm nay: <b>${sc || 'chưa làm'}</b>${sc ? '/1000' : ''}</span><u style="left:100%"></u></div>
      ${ok ? '<button class="btn red" data-app2="games">🎮 Chơi ngay</button>' : '<button class="btn red" data-app2="study">📚 Làm bài kiểm tra ngay</button>'}
      <p class="muted" style="font-size:12.5px;margin-top:12px">Mẹo: vào Ôn luyện → chọn một chủ đề → bấm “📝 Kiểm tra”. Bài luyện tập không tính.</p></div>`;
  } else if (app === 'games') {
    w.innerHTML = head('🎮', 'Trò chơi pixel') + '<div class="wb" id="gBox"></div>';
    pcGames = createGames($('#gBox'), { tone, store, key: meKey, onExit: () => openApp('today') });
    if (!store.get('thl.ic3.gamesHi', {})[todayKey() + meKey]) { const x = store.get('thl.ic3.gamesHi', {}); x[todayKey() + meKey] = 1; store.set('thl.ic3.gamesHi', x); audio.sfx('gameUnlock'); }
    markDaily('play');
  } else if (app === 'typing') {
    w.innerHTML = head('⌨️', 'Luyện gõ phím 60 giây') + '<div class="wb" id="tyBox"></div>';
    pcGames = createTyping($('#tyBox'), { best: typingBest(), tone, onDone: saveTyping });
  } else if (app === 'build') {
    $('#ovModal').hidden = true; openBench(); return;
  } else if (app === 'study') {
    $('#ovModal').hidden = true; openStudy(); return;
  }
  w.querySelector('[data-x2]').onclick = () => { w.innerHTML = ''; if (pcGames) { pcGames.close(); pcGames = null; } };
  w.querySelectorAll('[data-app2]').forEach((b) => (b.onclick = () => openApp(b.dataset.app2)));
}

// ---------- nhãn công trình, tên người chơi, bong bóng ----------
const labelEls = W.labels.map((l) => { const d = document.createElement('div'); d.className = 'lbl'; d.innerHTML = `<i style="background:${ZONES[l.id].color}">${l.icon}</i>${esc(l.text)}`; d.onclick = () => goTo(l.id); $('#labels').appendChild(d); return d; });
const tags = new Map();
export function tagFor(av, html, me) { let el = tags.get(av); if (!el) { el = document.createElement('div'); el.className = 'tag' + (me ? ' me' : ''); $('#labels').appendChild(el); tags.set(av, el); } el.innerHTML = html; return el; }
function dropTag(av) { const el = tags.get(av); if (el) { el.remove(); tags.delete(av); } const b = bubbles.get(av); if (b) { b.el.remove(); bubbles.delete(av); } }
const v3 = new THREE.Vector3();
function project(p, el, dy = 0, maxD = 1e9) {
  v3.copy(p); v3.y += dy;
  const far = camera.position.distanceTo(v3) > maxD;
  v3.project(camera);
  const vis = !far && v3.z < 1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.2;
  el.style.display = vis ? '' : 'none';
  if (vis) el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * innerWidth}px, ${(-v3.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
}
function drawLabels() {
  W.labels.forEach((l, i) => { project(l.pos, labelEls[i], 0, 95); labelEls[i].style.opacity = arena.active() ? 0 : 1; });
  for (const [av, el] of tags) { if (!av.parent) { dropTag(av); continue; } if (!av.visible) { el.style.display = 'none'; continue; } project(av.position, el, (av.userData.ride ? 4.2 : 3.7) + (av.userData.baseY || 0), 70); }
  const now = performance.now();
  for (const [av, b] of bubbles) { if (now > b.until || !av.parent) { b.el.remove(); bubbles.delete(av); continue; } project(av.position, b.el, 4.9 + (av.userData.baseY || 0), 70); }
}

// ---------- bản đồ nhỏ (theo người chơi) & bản đồ lớn ----------
const mini = $('#mini'), mg = mini.getContext('2d');
function drawZonesOn(g, k, rot) {
  g.strokeStyle = '#bcaaa4'; g.lineWidth = Math.max(3, 6 * k); g.beginPath(); g.moveTo(BRIDGE.a[0] * k, BRIDGE.a[1] * k); g.lineTo(BRIDGE.b[0] * k, BRIDGE.b[1] * k); g.stroke();
  g.fillStyle = '#8fd46a'; g.beginPath(); g.arc(0, 0, ISLAND_R * k, 0, 7); g.fill(); g.beginPath(); g.arc(ISLAND2.x * k, ISLAND2.z * k, ISLAND2.r * k, 0, 7); g.fill();
  const rr = (B, c) => { g.fillStyle = c; g.fillRect(B.x0 * k, B.z0 * k, (B.x1 - B.x0) * k, (B.z1 - B.z0) * k); };
  rr({ x0: SCHOOL.x0, x1: SCHOOL.x1, z0: SCHOOL.z0, z1: SCHOOL.z1 }, '#ffe082'); rr({ x0: SCHOOL.x0, x1: SCHOOL.x1, z0: SCHOOL.z1, z1: -167 }, '#e0d3bb'); rr(LAB, '#ffffff'); rr(HALL, '#ef9a9a');
  for (const C of COURTS) rr({ x0: C.x - C.w, x1: C.x + C.w, z0: C.z - C.d, z1: C.z + C.d }, '#ffb74d'); rr({ x0: STADIUM.x - STADIUM.w - 3, x1: STADIUM.x + STADIUM.w + 3, z0: STADIUM.z - STADIUM.d - 3, z1: STADIUM.z + STADIUM.d }, '#c0533a'); rr({ x0: STADIUM.x - STADIUM.w, x1: STADIUM.x + STADIUM.w, z0: STADIUM.z - STADIUM.d, z1: STADIUM.z + STADIUM.d }, '#66bb6a');
  g.fillStyle = '#f3dfae'; g.beginPath(); g.arc(0, 0, ISLAND_R * k, Math.PI * 0.78, Math.PI * 1.22); g.arc(0, 0, (ISLAND_R - 26) * k, Math.PI * 1.22, Math.PI * 0.78, true); g.fill();
  g.strokeStyle = '#6b7178'; g.lineWidth = Math.max(2, 5 * k); g.beginPath(); g.arc(0, 0, ROAD_R * k, 0, 7); g.stroke();
  g.fillStyle = '#e6dfd2'; g.beginPath(); g.arc(0, 0, 7 * k, 0, 7); g.fill();
  g.strokeStyle = '#e6dfd2'; g.lineWidth = Math.max(2, 3 * k); g.beginPath(); g.moveTo(0, 6 * k); g.lineTo(0, (ISLAND_R - 3) * k); g.moveTo(6 * k, 0); g.lineTo(48 * k, 2 * k); g.moveTo(0, -6 * k); g.lineTo(0, -54 * k); g.stroke();
  g.fillStyle = '#c8b07a'; g.fillRect((ZONES.farm.pos[0] - 14) * k, (ZONES.farm.pos[1] - 11) * k, 28 * k, 22 * k);
  g.fillStyle = '#4fc3f7'; g.beginPath(); g.arc(12 * k, 30 * k, 5 * k, 0, 7); g.fill();
}
function drawMini() {
  const S = 180, VR = 55, k = (S / 2 - 6) / VR, cx = S / 2;
  mg.clearRect(0, 0, S, S); mg.fillStyle = '#5ec8f2'; mg.fillRect(0, 0, S, S);
  mg.save(); mg.translate(cx, cx); mg.rotate(cam.yaw); mg.translate(-P.pos.x * k, -P.pos.z * k);
  drawZonesOn(mg, k);
  mg.font = '15px system-ui'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
  for (const z of Object.values(ZONES)) { const x = z.pos[0] * k, y = z.pos[1] * k; mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(x, y, 10, 0, 7); mg.fill(); mg.save(); mg.translate(x, y); mg.rotate(-cam.yaw); mg.fillText(z.icon, 0, 1); mg.restore(); }
  for (const o of social.list()) { mg.fillStyle = '#1e88e5'; mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.beginPath(); mg.arc(o.x * k, o.z * k, 4.5, 0, 7); mg.fill(); mg.stroke(); }
  mg.save(); mg.translate(P.pos.x * k, P.pos.z * k); mg.rotate(-P.face + Math.PI); mg.fillStyle = '#ff3b30'; mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(0, -8); mg.lineTo(6, 6); mg.lineTo(0, 3); mg.lineTo(-6, 6); mg.closePath(); mg.fill(); mg.stroke(); mg.restore();
  mg.restore();
  mg.fillStyle = '#1d1d1f'; mg.font = 'bold 12px system-ui'; mg.fillText('N', cx + Math.sin(-cam.yaw) * (S / 2 - 12), cx - Math.cos(-cam.yaw) * (S / 2 - 12));
}
$('#mini').onclick = () => openMap();
function openMap() {
  const o = $('#ovMap'); o.hidden = false; $('#prompt').hidden = true;
  const S = Math.min(620, innerHeight - 140), MX = (Math.min(...ISLANDS.map((I) => I.x - I.r)) + Math.max(...ISLANDS.map((I) => I.x + I.r))) / 2, MZ = (Math.min(...ISLANDS.map((I) => I.z - I.r)) + Math.max(...ISLANDS.map((I) => I.z + I.r))) / 2, span = Math.max(...ISLANDS.map((I) => Math.max(Math.abs(I.x - MX), Math.abs(I.z - MZ)) + I.r)), k = (S / 2 - 10) / span;
  o.innerHTML = `<div class="pane mapp"><div class="mh"><h2>🗺️ Bản đồ Đảo IC3</h2><span class="muted">Bấm vào một khu để tự đi tới đó · phím <kbd>M</kbd></span><button class="btn sm ghost" id="mapX">Đóng</button></div><canvas id="bigMap" width="${S}" height="${S}"></canvas><div class="mleg">${Object.entries(ZONES).map(([id, z]) => `<button data-z="${id}">${z.icon} ${z.name}</button>`).join('')}</div></div>`;
  const g = $('#bigMap').getContext('2d'); g.fillStyle = '#5ec8f2'; g.fillRect(0, 0, S, S); g.save(); g.translate(S / 2 - MX * k, S / 2 - MZ * k);
  drawZonesOn(g, k);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const z of Object.values(ZONES)) { const x = z.pos[0] * k, y = z.pos[1] * k; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.font = '20px system-ui'; g.fillText(z.icon, x, y + 1); g.font = '700 12px system-ui'; g.fillStyle = '#1d1d1f'; g.fillText(z.name, x, y + 27); }
  for (const p of social.list()) { g.fillStyle = '#1e88e5'; g.beginPath(); g.arc(p.x * k, p.z * k, 6, 0, 7); g.fill(); g.font = '600 11px system-ui'; g.fillText(p.n.split(' ').pop(), p.x * k, p.z * k - 12); }
  g.fillStyle = '#ff3b30'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(P.pos.x * k, P.pos.z * k, 8, 0, 7); g.fill(); g.stroke(); g.restore();
  const close = () => { o.hidden = true; };
  $('#mapX').onclick = close; o.onclick = (e) => { if (e.target === o) close(); };
  o.querySelectorAll('[data-z]').forEach((b) => (b.onclick = () => { close(); goTo(b.dataset.z); }));
  $('#bigMap').onclick = (e) => { const r = e.target.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width * S - S / 2) / k + MX, z = ((e.clientY - r.top) / r.height * S - S / 2) / k + MZ; let best = null, bd = 9; for (const [id, zz] of Object.entries(ZONES)) { const d = Math.hypot(zz.pos[0] - x, zz.pos[1] - z); if (d < bd) { bd = d; best = id; } } close(); if (best) goTo(best); else walkTo(x, z, null); };
}

// ---------- HUD ----------
function drawMe() {
  const L = levelInfo(me.xp);
  $('#hudMe').innerHTML = `<span class="pav">${portrait(myLook(), 50)}<span class="lv">${L.lv}</span></span><span><b>${esc(me.name)}</b><small>${esc(L.title)}</small><div class="xpb"><i style="width:${(L.cur / L.need) * 100}%"></i><span>${L.cur}/${L.need} XP</span></div><span class="cls">Lớp ${esc(me.class)}</span></span>`;
  $('#hudMe').className = 'hud hud-me card2';
  $('#hudMe').onclick = () => openCloset();
}
let questMin = false;
function drawQuest() {
  const d = daily(), n = Math.min(10, me.st.answered - d.base);
  const q = [
    { ic: '📚', t: 'Ôn luyện 10 câu', s: `${n}/10 câu hôm nay`, p: n / 10, go: 'study' },
    { ic: '🥕', t: 'Chăm Nông trại', s: d.farm ? 'Đã xong ✓' : 'Thu hoạch rau hoặc cho thú ăn', p: d.farm ? 1 : 0, go: 'farm' },
    { ic: '🙌', t: 'Đập tay một bạn', s: d.hi5 ? 'Đã xong ✓' : 'Đứng gần bạn, bấm F', p: d.hi5 ? 1 : 0 },
    { ic: '🎣', t: 'Vui chơi trên đảo', s: d.play ? 'Đã xong ✓' : 'Câu cá, nhặt vỏ sò, đá bóng, cầu trượt…', p: d.play ? 1 : 0, go: 'beach' },
    { ic: '👕', t: 'Thay một bộ đồ mới', s: d.closet ? 'Đã xong ✓' : 'Ghé Tủ đồ thời trang', p: d.closet ? 1 : 0, go: 'closet' },
    { ic: '⚔️', t: 'Tham gia Đấu trường', s: d.arena ? 'Đã xong ✓' : 'Khi thầy cô mở phòng', p: d.arena ? 1 : 0, go: 'arena' },
  ];
  const el = $('#hudQuest'); el.className = 'hud hud-quest card2' + (questMin ? ' min' : '');
  el.innerHTML = `<h4>NHIỆM VỤ HÔM NAY <button id="qMin">${questMin ? 'Mở' : 'Thu gọn'}</button></h4>${q.map((x) => `<div class="q" ${x.go ? `data-go="${x.go}"` : ''}><i>${x.ic}</i><span style="flex:1"><b>${x.t}</b><small>${x.s}</small><div class="bar"><u style="width:${x.p * 100}%"></u></div></span></div>`).join('')}`;
  $('#qMin').onclick = (e) => { e.stopPropagation(); questMin = !questMin; drawQuest(); };
  el.querySelectorAll('.q[data-go]').forEach((x) => (x.onclick = () => goTo(x.dataset.go)));
}
async function drawNet() {
  const el = $('#hudNet'); if (!api) { el.innerHTML = '<i></i>Một máy'; return; }
  const s = await api.status(); const v = social.via, n = social.count;
  el.className = 'chip' + (s.connected || v === 'internet' || v === 'lan' ? ' on' : '');
  el.innerHTML = `<i></i>${v === 'lan' ? (s.connected ? `Phòng máy · ${n} bạn trên đảo` : `📶 Cùng wifi · ${n} bạn trên đảo`) : v === 'internet' ? `🌐 Internet · ${n} bạn trên đảo` : s.connected ? 'Đã nối máy giáo viên' : 'Chơi một mình'}`;
}
function drawActs() {
  const L = player ? player.userData.L : DEFAULT;
  $('#hudActs').innerHTML = `<button id="actBag" title="Túi đồ (G)"><i>🎒</i><span>Túi đồ</span><b class="n"></b></button>
    <button id="actEmo" title="Biểu cảm (1-6)"><i>😀</i><span>Biểu cảm</span></button>
    <button id="actChat" title="Nói (C)"><i>💬</i><span>Nói</span></button>
    <button id="actHi5" title="Đập tay (F)"><i>🙌</i><span>Đập tay</span></button>
    <button id="actRide" class="${riding ? 'on' : ''}" title="Lên / xuống xe (V)"><i>${L.ride !== 'none' ? itemIcon('ride', L.ride, L, 34) : '🚲'}</i><span>${riding ? 'Xuống xe' : 'Lên xe'}</span></button>
    <button id="actMap" title="Bản đồ (M)"><i>🗺️</i><span>Bản đồ</span></button>
    <button id="actSnap" title="Chụp ảnh selfie"><i>📸</i><span>Chụp ảnh</span></button>`;
  $('#actBag').onclick = openBag; $('#actEmo').onclick = () => openPop('emote'); $('#actChat').onclick = () => openPop('chat'); $('#actHi5').onclick = highFive; $('#actRide').onclick = () => toggleRide(); $('#actMap').onclick = openMap; $('#actSnap').onclick = () => openSelfie();
  drawBagBtn();
}
// ======================= CHỤP ẢNH SELFIE =======================
// Camera quay ra trước mặt nhân vật, chọn dáng & khung, đếm 3-2-1 rồi chụp (ảnh 3D không có chữ / nút); lưu về máy hoặc album
const SNAP_POSES = [['idle', '🙂', 'Đứng'], ['wave', '👋', 'Vẫy tay'], ['heart', '❤️', 'Bắn tim'], ['cheer', '🙌', 'Ăn mừng'], ['dance', '💃', 'Nhảy'], ['clap', '👏', 'Vỗ tay']];
const SNAP_FRAMES = [['none', 'Không khung'], ['polaroid', '📷 Polaroid'], ['flower', '🌸 Hoa'], ['beach', '🏝️ Biển'], ['school', '🏫 Trường'], ['star', '⭐ Ngôi sao']];
let snap = null;
function openSelfie() {
  if (snap || !player || overlayOpen()) return;
  if (riding) toggleRide(false); acts.standUp && acts.busy() && acts.standUp();
  snap = { pose: 'wave', frame: 'polaroid', save: { dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw }, off: 0, dist: 4.4, h: 0, back: false };
  P.lock = true; P.path = null; P.vel.set(0, 0, 0); document.body.classList.add('snapping');
  const ui = document.createElement('div'); ui.className = 'snapui'; ui.id = 'snapUI';
  ui.innerHTML = `<div class="sn-top"><b>📸 Chụp ảnh</b><span class="muted">kéo chuột để xoay · lăn chuột để gần / xa</span><button class="btn sm ghost" id="snX">✕ Thoát</button></div>
    <div class="sn-bot"><div class="sn-row"><span>Dáng</span>${SNAP_POSES.map(([id, ic, n]) => `<button data-p="${id}" title="${n}">${ic}<small>${n}</small></button>`).join('')}</div>
      <div class="sn-row"><span>Khung</span>${SNAP_FRAMES.map(([id, n]) => `<button data-f="${id}">${n}</button>`).join('')}</div>
      <div class="sn-row"><button data-v="front" class="on">🤳 Selfie</button><button data-v="back">🏞️ Ảnh cảnh (quay lưng)</button><button id="snAlbum">🖼️ Album</button><span style="flex:1"></span><button class="btn red sn-go" id="snGo">📸 Chụp</button></div></div>`;
  document.body.appendChild(ui);
  const mark = () => { ui.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('on', b.dataset.p === snap.pose)); ui.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('on', b.dataset.f === snap.frame)); ui.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', (b.dataset.v === 'back') === snap.back)); };
  ui.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { snap.pose = b.dataset.p; player.userData.pose = snap.pose; }
    if (b.dataset.f) snap.frame = b.dataset.f;
    if (b.dataset.v) { snap.back = b.dataset.v === 'back'; snap.off = 0; }
    if (b.id === 'snX') return closeSelfie();
    if (b.id === 'snGo') return shootSelfie();
    if (b.id === 'snAlbum') return showAlbum();
    mark(); audio.sfx('click');
  };
  player.userData.pose = snap.pose; mark();
}
function selfieCam() {
  if (!snap) return;
  const y0 = P.y + (P.baseY || 0);
  cam.yaw = P.face + (snap.back ? Math.PI : 0) + snap.off; cam.pitch = 0.12 + snap.h; cam.dist = snap.dist;
  cam.focus = new THREE.Vector3(P.pos.x, y0 - (snap.back ? -0.6 : 0.15), P.pos.z);
}
function closeSelfie() {
  if (!snap) return; const u = $('#snapUI'); if (u) u.remove(); document.body.classList.remove('snapping');
  Object.assign(cam, snap.save); cam.focus = null; P.lock = false; if (player) player.userData.pose = 'idle'; snap = null;
}
function shootSelfie() {
  const ui = $('#snapUI'); if (!ui || snap.busy) return; snap.busy = true; ui.classList.add('count');
  let n = 3; const cd = document.createElement('div'); cd.className = 'sn-count'; document.body.appendChild(cd);
  const tickN = () => {
    if (n > 0) { cd.textContent = n; cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); audio.sfx('click'); n--; setTimeout(tickN, 700); return; }
    cd.remove(); ui.style.visibility = 'hidden';
    requestAnimationFrame(() => {
      selfieCam(); camera.updateMatrixWorld(); renderer.render(scene, camera);
      const raw = renderer.domElement.toDataURL('image/png');
      const fl = document.createElement('div'); fl.className = 'sn-flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 500); audio.sfx('shutter');
      ui.style.visibility = ''; ui.classList.remove('count'); snap.busy = false;
      composeSelfie(raw, snap.frame).then(showPhoto);
    });
  };
  tickN();
}
function composeSelfie(raw, frame) {
  return new Promise((res) => {
    const im = new Image(); im.onload = () => {
      const W0 = 1280, H0 = Math.round((W0 * im.height) / im.width), pad = frame === 'none' ? 0 : 36, bottom = frame === 'none' ? 0 : 120;
      const c = document.createElement('canvas'); c.width = W0 + pad * 2; c.height = H0 + pad + (bottom || 0) + (frame === 'none' ? 0 : pad * 0); const g = c.getContext('2d');
      const bg = { polaroid: '#ffffff', flower: '#ffe4ef', beach: '#d8f3ff', school: '#fff4c2', star: '#1b1f4b' }[frame] || '#fff';
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(im, pad, pad, W0, H0);
      const d = new Date(), date = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      if (frame !== 'none') {
        const deco = { flower: ['🌸', '🌼', '🌷'], beach: ['🌴', '🐚', '🌊'], school: ['📚', '✏️', '🏫'], star: ['⭐', '✨', '🌟'], polaroid: [] }[frame];
        g.font = '64px system-ui'; deco.forEach((e, i) => { g.fillText(e, 10 + i * 6, 70 + i * 4); g.fillText(e, c.width - 80 - i * 6, H0 + pad - 10 - i * 30); });
        g.fillStyle = frame === 'star' ? '#ffe58a' : '#1d1d1f'; g.font = "700 46px 'Segoe Print', 'Comic Sans MS', system-ui"; g.textAlign = 'left';
        g.fillText(`${me ? me.name : ''} · Đảo IC3`, pad + 6, H0 + pad + 72); g.textAlign = 'right'; g.font = '600 32px system-ui'; g.fillStyle = frame === 'star' ? '#cfd8ff' : '#6e6e73'; g.fillText(date, c.width - pad - 6, H0 + pad + 70);
      } else { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 30px system-ui'; g.textAlign = 'right'; g.fillText(`📸 Đảo IC3 · ${date}`, c.width - 20, c.height - 22); }
      res(c.toDataURL('image/jpeg', 0.92));
    }; im.src = raw;
  });
}
function savePhotoToAlbum(url) {
  const c = document.createElement('canvas'), im = new Image(); im.onload = () => { const w = 480, h = Math.round((w * im.height) / im.width); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); const al = store.get('thl.ic3.album', []); al.unshift({ u: c.toDataURL('image/jpeg', 0.8), at: Date.now() }); store.set('thl.ic3.album', al.slice(0, 8)); }; im.src = url;
}
function downloadPhoto(url) { const a = document.createElement('a'); const d = new Date(); a.href = url; a.download = `DaoIC3-selfie-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.jpg`; document.body.appendChild(a); a.click(); a.remove(); }
function showPhoto(url) {
  savePhotoToAlbum(url); markDaily('play');
  const d = document.createElement('div'); d.className = 'sn-photo'; d.innerHTML = `<div class="card"><img src="${url}" alt="Ảnh selfie"><div class="sn-acts"><button class="btn red" data-a="dl">⬇ Lưu ảnh về máy</button><button class="btn" data-a="again">📸 Chụp tiếp</button><button class="btn ghost" data-a="close">Xong</button></div><p class="muted" style="font-size:12.5px;margin:6px 0 0">Ảnh đã được thêm vào 🖼️ Album (8 ảnh gần nhất trên máy này).</p></div>`;
  document.body.appendChild(d);
  d.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b && e.target !== d) return; const a = b ? b.dataset.a : 'again'; if (a === 'dl') return downloadPhoto(url); d.remove(); if (a === 'close') closeSelfie(); };
}
function showAlbum() {
  const al = store.get('thl.ic3.album', []);
  const d = document.createElement('div'); d.className = 'sn-photo'; d.innerHTML = `<div class="card"><h3 style="margin:0 0 10px">🖼️ Album ảnh</h3>${al.length ? `<div class="sn-grid">${al.map((x, i) => `<img src="${x.u}" data-i="${i}" title="Bấm để lưu về máy">`).join('')}</div>` : '<p class="muted">Chưa có ảnh nào – chụp thử một tấm nhé!</p>'}<div class="sn-acts"><button class="btn ghost" data-a="close">Đóng</button></div></div>`;
  document.body.appendChild(d);
  d.onclick = (e) => { const im = e.target.closest('img[data-i]'); if (im) return downloadPhoto(al[+im.dataset.i].u); if (e.target.closest('[data-a]') || e.target === d) d.remove(); };
}

const HUD_ALL = ['#hudMe', '#hudQuest', '#hudTop', '#hudMap', '#hudSkills', '#hudHome', '#hudActs'];
function showHUD(on) { HUD_ALL.forEach((s) => ($(s).hidden = !on)); }

// ---------- âm thanh nhỏ ----------

export function tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.15) { audio.tone(freqs, dur, type, gap, vol); }
const soundIcon = () => ($('#bSound').textContent = audio.cfg.on ? '🔊' : '🔇');
soundIcon(); $('#bSound').onclick = () => openSettings();
// ---------- cài đặt: âm thanh, thời gian, thời tiết ----------
function openSettings() {
  const a = audio.cfg, k = sky.cfg;
  const range = (id, v) => `<input type="range" min="0" max="1" step="0.05" value="${v}" data-a="${id}">`;
  modal(`<div class="big">⚙️</div><h2>Cài đặt</h2>
    <div class="setg">
      <div class="row"><b>⌨️ Phím tắt nhanh</b><label class="sw2"><input type="checkbox" id="sHk" ${prefs.hotkeys ? 'checked' : ''}><i></i></label></div>
      <p class="muted np">Tắt: chỉ dùng <kbd>W A S D</kbd>, <kbd>Space</kbd>, <kbd>E</kbd>, <kbd>M</kbd> – không lo bấm nhầm khi đang gõ tiếng Việt. Bật: thêm <kbd>T</kbd> <kbd>O</kbd> <kbd>B</kbd> <kbd>L</kbd> <kbd>N</kbd> <kbd>G</kbd> <kbd>C</kbd> <kbd>F</kbd> <kbd>H</kbd> <kbd>1</kbd>–<kbd>6</kbd>. Lên/xuống xe luôn phải <b>giữ</b> <kbd>V</kbd>.</p>
      <div class="row"><b>🖥️ Đồ hoạ</b><div class="chips" id="sQ"><button data-v="auto">Tự động</button><button data-v="high">Đẹp</button><button data-v="low">Nhẹ – mượt</button></div></div>
      <div class="row"><b>🔊 Âm thanh</b><label class="sw2"><input type="checkbox" id="sOn" ${a.on ? 'checked' : ''}><i></i></label></div>
      <div class="row"><span>🎵 Nhạc nền</span>${range('music', a.music)}</div>
      <div class="row"><span>🔔 Hiệu ứng</span>${range('sfx', a.sfx)}</div>
      <div class="row"><span>🌿 Âm thanh thiên nhiên</span>${range('amb', a.amb)}</div>
      <div class="row"><span>🎼 Bài nhạc</span><select id="sTrack"><option value="auto">Tự chọn theo khu vực & giờ</option>${Object.entries(TRACKS).map(([id, t]) => `<option value="${id}" ${a.track === id ? 'selected' : ''}>${t.name}</option>`).join('')}</select></div>
      <p class="muted np">Đang phát: <b id="sNow">${audio.playing ? TRACKS[audio.playing].name : '—'}</b> · nhạc do TinHocLab tự soạn</p>
      <div class="row"><b>🕐 Thời gian</b><div class="chips" id="sTime"><button data-v="real">Giờ thật</button>${PHASES.map(([id, n, ic]) => `<button data-v="${id}">${ic} ${n}</button>`).join('')}${SHOWS.map(([id, n, ic]) => `<button data-v="${id}">${ic} ${n}</button>`).join('')}</div></div>
      <div class="row"><b>🌦️ Thời tiết</b><div class="chips" id="sWeather"><button data-v="auto">Tự động</button>${Object.entries(WEATHER).map(([id, [n, ic]]) => `<button data-v="${id}">${ic} ${n}</button>`).join('')}</div></div>
      <p class="muted" style="font-size:12.5px">"Giờ thật" lấy theo đồng hồ máy tính. "Tự động": thời tiết đổi mỗi 2 giờ, giống nhau trên máy của cả lớp. Đổi ở đây chỉ áp dụng cho máy của em.</p>
    </div><button class="btn red" data-x style="margin-top:12px">Xong</button>`, 'dlg wide');
  $('#sTrack').value = a.track;
  $('#sHk').onchange = (e) => setPref('hotkeys', e.target.checked);
  const mq = () => document.querySelectorAll('#sQ button').forEach((b) => b.classList.toggle('on', b.dataset.v === prefs.quality)); mq();
  $('#sQ').onclick = (e) => { const b = e.target.closest('button'); if (b) { setPref('quality', b.dataset.v); applyQuality(true); mq(); } };
  const mark = () => { document.querySelectorAll('#sTime button').forEach((b) => b.classList.toggle('on', b.dataset.v === sky.cfg.time)); document.querySelectorAll('#sWeather button').forEach((b) => b.classList.toggle('on', b.dataset.v === sky.cfg.weather)); };
  mark();
  $('#sOn').onchange = (e) => { audio.set('on', e.target.checked); soundIcon(); };
  document.querySelectorAll('[data-a]').forEach((r) => (r.oninput = () => audio.set(r.dataset.a, +r.value)));
  $('#sTrack').onchange = (e) => { audio.set('track', e.target.value); setTimeout(() => { const n = $('#sNow'); if (n) n.textContent = audio.playing ? TRACKS[audio.playing].name : '—'; }, 300); };
  $('#sTime').onclick = (e) => { const b = e.target.closest('button'); if (b) { sky.set('time', b.dataset.v); mark(); if (b.dataset.v === 'rise' || b.dataset.v === 'set') { $('#ovModal').hidden = true; cam.yaw = b.dataset.v === 'rise' ? -Math.PI / 2 : Math.PI / 2; cam.pitch = 0.1; cam.dist = Math.max(cam.dist, 14); toast(b.dataset.v === 'rise' ? '🌄 Mặt trời mọc ở phía Đông – tua nhanh, xem lại liên tục. Chọn “Giờ thật” để trở về.' : '🌇 Mặt trời lặn xuống biển phía Tây – ra bãi biển ngồi ghế ngắm cho đẹp nhé!', 5000); } } };
  $('#sWeather').onclick = (e) => { const b = e.target.closest('button'); if (b) { sky.set('weather', b.dataset.v); mark(); } };
}
function drawSky() { const l = sky.label(); const el = $('#hudSky'); if (el) el.innerHTML = `<i>${l.icon}</i><b>${l.clock}</b><span>${l.phase} · ${l.weather}</span>`; }
$('#bHelp').onclick = () => help();
$('#hudSky').onclick = () => openSettings();
function help() {
  modal(`<div class="big">🗺️</div><h2>Cách chơi</h2><div class="helpg">
    <div><b>🚶 Đi lại</b><span><kbd>W A S D</kbd> / mũi tên · <b>bấm chuột</b> xuống đất · giữ <kbd>Shift</kbd> chạy nhanh</span></div>
    <div><b>🦘 Nhảy, bay</b><span><kbd>Space</kbd> · có <b>cánh</b>: bấm thêm để vỗ cánh, giữ để lượn · có <b>ba lô phản lực</b>: giữ để bay</span></div>
    <div><b>🚲 Đi xe</b><span>Trạm xe có thêm xe điện mini, SUV điện, bán tải thép, xe mui trần, siêu xe GT, siêu xe nêm, xe máy điện tay ga (mở khoá theo cấp) · <b>giữ</b> <kbd>V</kbd> hoặc nút 🚲 để lên / xuống xe · chọn xe ở <b>Trạm xe</b> hoặc Tủ đồ</span></div>
    <div><b>🎥 Góc nhìn</b><span>kéo chuột hoặc <kbd>Q</kbd> / <kbd>R</kbd> · lăn chuột để phóng to</span></div>
    <div><b>✋ Tương tác</b><span>đến gần rồi bấm <kbd>E</kbd> · <kbd>M</kbd> bản đồ · các nút ở thanh dưới: túi đồ, biểu cảm, nói, đập tay, 📸 chụp ảnh</span></div>
    <div><b>👫 Với bạn bè</b><span>bấm nút Biểu cảm, Nói, Đập tay ở thanh dưới (bật phím tắt để dùng <kbd>1</kbd>–<kbd>6</kbd>, <kbd>C</kbd>, <kbd>F</kbd>) · tặng rau trong Túi đồ · bấm <kbd>E</kbd> cạnh bạn NPC để trò chuyện</span></div>
    <div><b>🎣 Vui chơi</b><span>ngồi ghế, xích đu, bập bênh, cầu trượt · câu cá ở ao vịt & cầu cảng · nhặt vỏ sò · đá bóng ở Sân bóng · chơi đàn trên Sân khấu · lửa trại bãi biển</span></div>
    <div><b>🌈 Bầu trời & biển</b><span>⚙️ Cài đặt → <b>Xem mặt trời mọc / lặn</b> (tua nhanh) · trời <b>Cầu vồng</b> · ra bãi biển phía tây ngắm <b>cá heo</b>, ngoài khơi có <b>cá voi</b> phun nước · 🤫 nghe nói có một <b>nhiệm vụ bí mật</b>…</span></div>
    <div><b>📶 Gặp bạn cùng lớp</b><span>các máy dùng chung wifi tự thấy nhau (cùng tên lớp). Có máy giáo viên thì nối vào máy giáo viên; không có thì máy mở Đảo đầu tiên tự làm máy chủ. Lần đầu máy hỏi quyền mạng → chọn <b>Cho phép</b>.</span></div>
    <div><b>🏫 Đảo Học đường</b><span>qua cầu ở phía Đông Bắc · <b>Trường THCS</b> trệt + 3 lầu, lên lầu bằng cầu thang ở hai đầu nhà · nói chuyện với các bạn học sinh (<kbd>E</kbd>) · <b>Phòng tin học</b> 48 máy: ngồi vào máy để chơi game pixel (cần 1 bài kiểm tra IC3 ≥ 850 điểm trong ngày), góc lắp ráp PC · <b>Nhà thi đấu</b>, <b>sân bóng rổ</b> (ném rổ bằng <kbd>E</kbd>/<kbd>Space</kbd>), <b>sân bóng đá</b> có khán đài</span></div>
    <div><b>🌦️ Bầu trời</b><span>ngày đêm theo giờ thật, thời tiết đổi mỗi 2 giờ · bấm ô giờ ở trên cùng để đổi nhạc, giờ, thời tiết</span></div>
    <div><b>⚡ Phím tắt</b><span>mặc định đã <b>tắt</b> để không bấm nhầm (nhất là khi máy bật bộ gõ tiếng Việt). Bật trong ⚙️ Cài đặt để dùng <kbd>T</kbd> Tủ đồ · <kbd>O</kbd> Ôn luyện · <kbd>B</kbd> Đấu trường · <kbd>L</kbd> Bảng vàng · <kbd>N</kbd> Nông trại</span></div></div>
    <button class="btn red" data-x style="margin-top:16px">Đã hiểu!</button>`, 'dlg wide');
}
function modal(html, cls = 'dlg') {
  const o = $('#ovModal'); o.innerHTML = `<div class="pane ${cls}">${html}</div>`; if (o.hidden) audio.sfx('open'); o.hidden = false; $('#prompt').hidden = true; $('#pop').hidden = true; promptKey = '';
  o.onclick = (e) => { if (e.target === o || e.target.closest('[data-x]')) o.hidden = true; };
  return o.firstElementChild;
}
function closeOverlays() {
  if (!$('#ovStudy').hidden) return closeStudy();
  if (!$('#ovFrame').hidden) { $('#ovFrame').hidden = true; $('#ovFrame').innerHTML = ''; acts.standUp(); return; }
  if (!$('#ovCloset').hidden) return closeCloset(false);
  if (!$('#ovMap').hidden) { $('#ovMap').hidden = true; return; }
  if (!$('#ovModal').hidden) { $('#ovModal').hidden = true; return; }
  arena.escape();
}

// ======================= ĐĂNG NHẬP =======================
function viewLogin() {
  showHUD(false);
  const recent = Object.values(profiles).sort((a, b) => (b.lastLogin || 0) - (a.lastLogin || 0)).slice(0, 8);
  const L = looks();
  const o = $('#ovLogin'); o.hidden = false;
  o.innerHTML = `<div class="pane login2"><h1>Chào mừng tới Đảo IC3! 🏝️</h1><p class="muted" style="margin:0">Nhập họ tên và lớp để tạo nhân vật của em. Thầy cô sẽ xem được kết quả ôn luyện và thi đấu.</p>
    <label>Họ và tên</label><input class="field" id="lgName" placeholder="Ví dụ: Nguyễn Văn An" maxlength="50" autocomplete="off">
    <div class="row"><div><label>Trường (không bắt buộc)</label><input class="field" id="lgSchool" placeholder="THCS …" maxlength="50"></div><div><label>Lớp</label><input class="field" id="lgClass" placeholder="7A" maxlength="10" style="text-transform:uppercase"></div></div>
    <button class="btn red" id="lgGo" style="width:100%;margin-top:20px">Vào đảo ›</button>
    ${recent.length ? `<label>Hoặc chọn tên đã dùng trên máy này</label><div class="recent">${recent.map((p) => { const k = keyOf(p.name, p.class); return `<button data-k="${esc(k)}"><span class="pav">${portrait(sanitize(L[k] || DEFAULT), 28)}</span>${esc(p.name)} · ${esc(p.class)}</button>`; }).join('')}</div>` : ''}</div>`;
  const go = (name, cls, school) => {
    name = name.trim().replace(/\s+/g, ' '); cls = cls.trim().toUpperCase();
    if (name.split(' ').length < 2) return toast('Hãy nhập đầy đủ họ và tên');
    if (!cls) return toast('Hãy nhập lớp');
    meKey = keyOf(name, cls); me = profiles[meKey] || newProfile(name, cls, school);
    if (school) me.school = school; me.lastLogin = Date.now(); saveMe();
    sessionStorage.setItem('thl.ic3.me', meKey);
    o.hidden = true; enter(!looks()[meKey]);
  };
  $('#lgGo').onclick = () => go($('#lgName').value, $('#lgClass').value, $('#lgSchool').value.trim());
  o.querySelectorAll('.recent button').forEach((b) => (b.onclick = () => { const p = profiles[b.dataset.k]; go(p.name, p.class, p.school); }));
  o.querySelectorAll('.field').forEach((f) => f.addEventListener('keydown', (e) => e.key === 'Enter' && $('#lgGo').click()));
  setTimeout(() => $('#lgName').focus(), 50);
}
function enter(firstTime) {
  farm.setUser(meKey);
  spawnPlayer(); P.pos.set(0, 0, 9); P.face = 0;
  showHUD(true); drawMe(); drawQuest(); drawActs(); drawNet(); refreshBoard();
  if (firstTime) { saveLook(DEFAULT); setTimeout(() => openCloset(true), 400); }
  else if (!store.get('thl.ic3.helped4', false)) { store.set('thl.ic3.helped4', true); help(); }
  arena.resume();
}

// ======================= KHU ÔN LUYỆN =======================
function openStudy() {
  const f = $('#studyFrame');
  if (!f.src) f.src = '../ic3.html?embed=1';
  else try { f.contentWindow.__ic3 && f.contentWindow.__ic3.me && f.contentWindow.__ic3.viewHome(); } catch {}
  $('#ovStudy').hidden = false; $('#prompt').hidden = true; near = null;
}
function closeStudy() {
  $('#ovStudy').hidden = true; refocus();
  const old = me.xp; loadMe(); if (!me) return viewLogin();
  drawMe(); drawQuest(); refreshBoard();
  if (me.xp > old) { toast(`⭐ +${me.xp - old} XP từ ôn luyện!`); tone([523, 659, 784]); }
  if (todayExam() >= GAME_PASS && !store.get('thl.ic3.unlockSeen', {})[todayKey() + meKey]) { const x = store.get('thl.ic3.unlockSeen', {}); x[todayKey() + meKey] = 1; store.set('thl.ic3.unlockSeen', x); setTimeout(() => { toast(`🎮 Tuyệt vời! Em đạt ${todayExam()} điểm – đã mở khoá trò chơi ở Phòng tin học hôm nay!`, 5000); audio.sfx('gameUnlock'); }, 800); }
  P.pos.add(new THREE.Vector3(Math.sin(P.face), 0, Math.cos(P.face)).multiplyScalar(-2.5)); collide(P.pos, 0.55);
}
addEventListener('message', (e) => { if (e.data === 'ic3-close') closeStudy(); if (e.data === 'ic3-logout') { $('#ovStudy').hidden = true; sessionStorage.removeItem('thl.ic3.me'); loadMe(); viewLogin(); } });

// ======================= BẢNG VÀNG =======================
let boardRows = [];
async function refreshBoard() {
  let rows = [];
  const r = api ? await api.leaderboard(me.class, 'week').catch(() => ({ ok: false })) : { ok: false };
  if (r.ok) rows = r.rows;
  else rows = Object.values(store.get('thl.ic3.profiles', {})).filter((p) => p.class === me.class).map((p) => ({ name: p.name, xp: p.xp })).sort((a, b) => b.xp - a.xp);
  boardRows = rows; drawBoard(W, rows, `🏆 Lớp ${me.class} – ${r.ok ? 'tuần này' : 'trên máy này'}`);
}
// ---------- gõ phím: lưu kỷ lục & gửi lên Bảng vàng ----------
const typingBest = () => { loadMe(); return (me && me.typing) || null; };
function saveTyping(s, rec) {
  const pr = store.get('thl.ic3.profiles', {}), p = pr[meKey];
  if (p && rec) { p.typing = { wpm: s.wpm, acc: s.acc, mode: s.mode, at: Date.now() }; store.set('thl.ic3.profiles', pr); loadMe(); }
  markDaily('play');
  if (api && s.total >= 5) api.submit({ name: me.name, class: me.class, school: me.school || '', level: 0, testId: 'TYPING', testTitle: `⌨️ Gõ phím: ${s.wpm} từ/phút (${s.acc}%)`, mode: 'typing', score: s.wpm, correct: s.acc, total: 100, duration: 60, xp: 0, at: Date.now() }).catch(() => {});
}
async function typingRows() {
  const r = api ? await api.leaderboard(me.class, 'all', 'typing').catch(() => ({ ok: false })) : { ok: false };
  if (r.ok && r.rows.length) return { rows: r.rows, net: true };
  return { rows: Object.values(store.get('thl.ic3.profiles', {})).filter((p) => p.class === me.class && p.typing).map((p) => ({ name: p.name, wpm: p.typing.wpm, acc: p.typing.acc })).sort((a, b) => b.wpm - a.wpm || b.acc - a.acc), net: false };
}
function showBoard(tab = 'xp') {
  if (tab === 'typing') {
    typingRows().then(({ rows, net }) => {
      modal(`<div class="big">⌨️</div><h2>Bảng vàng gõ phím – lớp ${esc(me.class)}</h2><div class="chips lbtabs"><button data-tab="xp">🏆 Điểm XP</button><button data-tab="typing" class="on">⌨️ Gõ phím</button></div>
        <table class="lbtbl">${rows.length ? rows.slice(0, 15).map((x, i) => `<tr style="${x.name.toLowerCase() === me.name.toLowerCase() ? 'background:#fff8e1' : ''}"><td style="width:36px;font-weight:800">${['🥇', '🥈', '🥉'][i] || i + 1}</td><td>${esc(x.name)}</td><td style="text-align:right"><b>${x.wpm}</b> từ/phút</td><td style="text-align:right;color:#6e6e73">${x.acc}%</td></tr>`).join('') : '<tr><td class="muted" style="text-align:center;padding:18px">Chưa có ai – hãy là người đầu tiên!</td></tr>'}</table>
        <p class="muted" style="font-size:13px">${net ? 'Kỷ lục của cả lớp (gửi về máy thầy cô).' : 'Kỷ lục trên máy này.'} Luyện gõ ở <b>Phòng tin học</b> → ngồi vào máy → ⌨️ Luyện gõ phím (không cần mở khoá).</p>
        <button class="btn red" data-x>Đóng</button>`, 'dlg');
      document.querySelectorAll('.lbtabs [data-tab]').forEach((b) => (b.onclick = () => showBoard(b.dataset.tab)));
    });
    return;
  }
  refreshBoard().then(() => {
    modal(`<div class="big">🏆</div><h2>Bảng vàng lớp ${esc(me.class)}</h2><div class="chips lbtabs"><button data-tab="xp" class="on">🏆 Điểm XP</button><button data-tab="typing">⌨️ Gõ phím</button></div><table class="lbtbl">${boardRows.slice(0, 15).map((x, i) => `<tr style="${x.name.toLowerCase() === me.name.toLowerCase() ? 'background:#fff8e1' : ''}"><td style="width:36px;font-weight:800">${['🥇', '🥈', '🥉'][i] || i + 1}</td><td>${esc(x.name)}</td><td style="text-align:right"><b>${x.xp}</b> XP</td></tr>`).join('') || '<tr><td class="muted" style="text-align:center;padding:20px">Chưa có ai – hãy ôn luyện để lên bảng!</td></tr>'}</table><button class="btn" data-x style="margin-top:16px">Đóng</button>`);
    document.querySelectorAll('.lbtabs [data-tab]').forEach((b) => (b.onclick = () => showBoard(b.dataset.tab)));
  });
}

// ======================= TỦ ĐỒ THỜI TRANG =======================
let closet = null;
const TABS = [['hair', '💇 Tóc', ['hair', 'hairColor']], ['face', '😊 Mặt & da', ['face', 'skin']], ['top', '👕 Áo', ['top', 'topColor', 'print']], ['bottom', '👖 Quần & giày', ['bottom', 'bottomColor', 'shoes', 'shoeColor']], ['hat', '🧢 Mũ', ['hat', 'hatColor']], ['acc', '🕶️ Phụ kiện', ['acc']], ['back', '🪽 Cánh & lưng', ['back', 'backColor']], ['aura', '✨ Hiệu ứng', ['aura', 'auraColor']], ['ride', '🚲 Xe', ['ride', 'rideColor']]];
function openCloset(first) {
  $('#prompt').hidden = true; near = null;
  const o = $('#ovCloset'); o.hidden = false;
  const L0 = myLook(); const st = stats();
  closet = { L: { ...L0 }, L0, tab: 'hair', first };
  o.innerHTML = `<div class="pane closet"><div class="stage"><div class="nm">${first ? 'Tạo nhân vật của em ✨' : esc(me.name)}</div><canvas id="clCv"></canvas><div class="sbtn"><button class="btn sm ghost" id="clRnd">🎲 Ngẫu nhiên</button><button class="btn sm ghost" id="clPose">👋 Tạo dáng</button><button class="btn sm ghost" id="clRide">🚲 Thử xe</button></div></div>
    <div class="side"><div class="tabs2" id="clTabs"></div><div class="items" id="clItems"></div>
    <div class="foot"><span class="muted">Cấp ${st.lv} · 🔒 mở khi lên cấp (ôn luyện) hoặc chăm Nông trại</span>${first ? '' : '<button class="btn ghost" id="clCancel">Huỷ</button>'}<button class="btn red" id="clSave">${first ? 'Xong, vào đảo!' : 'Lưu bộ đồ'}</button></div></div></div>`;
  const cv = $('#clCv'); const rr = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); rr.setPixelRatio(Math.min(devicePixelRatio, 2)); rr.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#ffb3d1', 1.6)); const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(3, 6, 6); sc.add(dl);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.2, 32), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })); floor.position.y = -0.1; sc.add(floor);
  const cm = new THREE.PerspectiveCamera(30, 1, 0.1, 60); cm.position.set(0, 2.3, 12); cm.lookAt(0, 1.5, 0);
  Object.assign(closet, { rr, sc, cm, rot: 0.4, spin: true, rideOn: false });
  let dg = null; cv.onpointerdown = (e) => { dg = { x: e.clientX, r: closet.rot }; closet.spin = false; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (dg) closet.rot = dg.r + (e.clientX - dg.x) * 0.01; }; cv.onpointerup = () => (dg = null);
  const rebuild = () => { if (closet.av) { sc.remove(closet.av); disposeAvatar(closet.av); } closet.av = makeAvatar(closet.L); closet.av.userData.pose = closet.pose || 'idle'; if (closet.rideOn) setRiding(closet.av, true); sc.add(closet.av); };
  closet.rebuild = rebuild; rebuild();
  const tabs = () => { $('#clTabs').innerHTML = TABS.map(([k, t]) => `<button data-t="${k}" class="${closet.tab === k ? 'on' : ''}">${t}</button>`).join(''); };
  const items = () => {
    const [, , cats] = TABS.find((x) => x[0] === closet.tab);
    $('#clItems').innerHTML = cats.map((c) => {
      const C = CATALOG[c];
      if (C.colors) return `<h5>${C.label}</h5><div class="sw">${C.colors.map((col) => `<button data-c="${c}" data-v="${col}" class="${closet.L[c] === col ? 'on' : ''}" style="background:${col}"></button>`).join('')}</div>`;
      return `<h5>${C.label}</h5><div class="grid">${C.items.map(([id, name]) => { const ok = unlocked(c, id, st), n = itemNeed(c, id); return `<button class="it ${closet.L[c] === id ? 'on' : ''} ${ok ? '' : 'lock'}" data-c="${c}" data-v="${id}" ${ok ? '' : `data-lock="${esc(needText(n))}"`}><span class="pv">${itemIcon(c, id, closet.L)}</span>${esc(name)}${ok ? '' : `<span class="lk">🔒 ${esc(needText(n))}</span>`}</button>`; }).join('')}</div>`;
    }).join('');
  };
  tabs(); items();
  $('#clTabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { closet.tab = b.dataset.t; if (closet.tab === 'ride' && closet.L.ride !== 'none') { closet.rideOn = true; rebuild(); } tabs(); items(); } };
  $('#clItems').onclick = (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    if (b.dataset.lock) { toast(`🔒 Món này mở khi: ${b.dataset.lock}. Cố lên nhé!`); return; }
    closet.L[b.dataset.c] = b.dataset.v; if (b.dataset.c === 'ride') closet.rideOn = b.dataset.v !== 'none'; rebuild(); items(); tone([880], 0.05, 'triangle', 0, 0.06);
  };
  $('#clRnd').onclick = () => { const r = randomLook(); for (const k of Object.keys(r)) if (CATALOG[k].items && !unlocked(k, r[k], st)) r[k] = closet.L[k]; r.ride = closet.L.ride; closet.L = r; rebuild(); items(); };
  $('#clPose').onclick = () => { const seq = ['cheer', 'wave', 'dance', 'heart', 'idle']; closet.pose = seq[(seq.indexOf(closet.pose || 'idle') + 1) % seq.length]; closet.av.userData.pose = closet.pose; };
  $('#clRide').onclick = () => { if (closet.L.ride === 'none') { closet.tab = 'ride'; tabs(); items(); toast('Chọn một chiếc xe trước nhé!'); return; } closet.rideOn = !closet.rideOn; rebuild(); };
  $('#clSave').onclick = () => closeCloset(true);
  if ($('#clCancel')) $('#clCancel').onclick = () => closeCloset(false);
  requestAnimationFrame(() => { const r = cv.getBoundingClientRect(); rr.setSize(r.width, r.height, false); cm.aspect = r.width / r.height; cm.updateProjectionMatrix(); });
}
function closeCloset(save) {
  if (!closet) return; if (closet.first && !save) return;
  if (save) {
    const changed = JSON.stringify(closet.L) !== JSON.stringify(closet.L0);
    if (closet.L.ride === 'none') riding = false;
    saveLook(closet.L); spawnPlayer(); drawMe(); drawActs();
    if (changed && !closet.first) { markDaily('closet'); toast('✨ Bộ đồ mới đẹp quá!'); tone([660, 880, 1320], 0.1, 'triangle'); emote('cheer', 1600); }
    if (closet.first) { markDaily('closet'); setTimeout(help, 300); store.set('thl.ic3.helped2', true); }
    arena.lookChanged();
  }
  if (closet.av) disposeAvatar(closet.av); closet.rr.dispose(); closet = null;
  $('#ovCloset').hidden = true;
}

// ======================= ĐẤU TRƯỜNG =======================
const arena = createArena({
  THREE, scene, W, api, toast, tone, esc, modal, portrait, makeAvatar, animate, disposeAvatar, tagFor,
  get me() { return me; }, get look() { return myLook(); }, get player() { return player; }, P, cam,
  addXP(x) { if (!x) return; loadMe(); me.xp += x; saveMe(); drawMe(); },
  done() { markDaily('arena'); },
  showHUD(on) { if (!on && riding) toggleRide(false); ['#hudQuest', '#hudSkills', '#hudHome', '#hudTop', '#hudMap', '#hudActs'].forEach((s) => ($(s).hidden = !on)); },
});

// ======================= VÒNG LẶP =======================
let last = performance.now(), T = 0, netT = 0, skyT = 0;
function updateAudio(dt, st) {
  const x = P.pos.x, z = P.pos.z, r = Math.hypot(x, z), u = player.userData, L = u.L;
  const near = (id, rr) => { const p = ZONES[id].pos; return Math.hypot(x - p[0], z - p[1]) < rr; };
  let want = 'morning';
  if (arena.active()) want = 'festival';
  else if (st.rain > 0.5) want = 'rain';
  else if (st.night > 0.6) want = 'night';
  else if (near('stage', 26)) want = 'festival';
  else if (x < -56) want = 'beach';
  else if (near('farm', 26) || near('zoo', 28)) want = 'farm';
  else if (Math.hypot(x - ISLAND2.x, z - ISLAND2.z) < ISLAND2.r) want = st.hour >= 17 && st.hour < 19.3 ? 'sunset' : 'beach';
  else if (st.hour >= 17 && st.hour < 19.3) want = 'sunset';
  const fd = Math.min(99, ...(W.fires || [W.fire]).filter((f) => f && (!f.night || st.night > 0.15)).map((f) => Math.hypot(x - f.x, z - f.z)));
  const animals = farm.animals().filter((a) => Math.abs(a.pos.x - x) < 34 && Math.abs(a.pos.z - z) < 34);
  const groundType = x < -60 && r > ISLAND_R - 27 ? 'sand' : Math.abs(r - ROAD_R) < 2.7 ? 'road' : 'grass';
  audio.setListener(x, z, cam.yaw);
  audio.update(dt, {
    want, rain: st.rain, wind: 0.3 + st.storm, shore: Math.max(...W.islands.map((I) => Math.min(1, Math.max(0, 1 - (I.r - Math.hypot(x - I.x, z - I.z)) / 16))), x < -55 ? 0.8 : 0, onBridge(x, z) ? 1 : 0), fount: Math.max(0, 1 - r / 14), fire: Math.max(0, 1 - fd / 14) * (0.4 + st.night * 0.6),
    day: st.day, night: st.night, ride: riding ? L.ride : '', mps: u.mps || 0, jet: L.back === 'jetpack' && u.fly && keys.has('Space'), step: (u.mps || 0) / 2.5, onGround: P.y <= P.ground + 0.05, ground: groundType, animals,
    duck: !$('#ovStudy').hidden ? 0.25 : arena.active() ? 0.5 : 1,
  });
}
function applyQuality(force) {
  const want = prefs.quality === 'high' ? Math.min(devicePixelRatio, 2) : prefs.quality === 'low' ? Math.min(devicePixelRatio, 0.85) : Q.pr;
  if (force || Math.abs(renderer.getPixelRatio() - want) > 0.01) { renderer.setPixelRatio(want); renderer.setSize(innerWidth, innerHeight, false); }
  renderer.shadowMap.enabled = prefs.quality !== 'low' && want >= 0.9;
}
function tuneQuality(rawDt) {
  if (prefs.quality !== 'auto') return; Q.acc += rawDt; Q.n++; Q.cool -= rawDt;
  if (Q.acc < 2 || Q.cool > 0) return; const ms = (Q.acc / Q.n) * 1000; Q.acc = 0; Q.n = 0;
  const max = Math.min(devicePixelRatio, 1.5);
  if (ms > 24 && Q.pr > 0.75) { Q.pr = Math.max(0.75, Q.pr - 0.25); applyQuality(); Q.cool = 3; }
  else if (ms < 13 && Q.pr < max) { Q.pr = Math.min(max, Q.pr + 0.25); applyQuality(); Q.cool = 6; }
}
function loop(now) {
  requestAnimationFrame(loop);
  tuneQuality(Math.min(0.25, (now - last) / 1000));
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; auraClock.value = T;
  const skySt = sky.update(dt, T, cam.look); W.fireLight = skySt.night;
  if (me && player) {
    step(dt); acts.update(dt, T); if (acts.busy()) { player.position.set(P.pos.x, P.y, P.pos.z); player.rotation.y = P.face; } animate(player, dt); updateNear();
    updateAudio(dt, skySt);
    arena.update(dt); social.setVisible(!arena.active()); social.update(dt); if (npcs) npcs.update(dt, T, { hide: arena.active() }); if (sea) sea.update(dt, T); if (secret) secret.update(dt);
    if (snap) selfieCam();
    if (fwView) { if (performance.now() > fwView.until || snap) { Object.assign(cam, fwView.save); cam.focus = null; fwView = null; } else { cam.focus = new THREE.Vector3(fwView.x, 13, fwView.z); cam.dist = 30; cam.pitch = 0.04; } }
    const tgt = cam.focus || player.position;
    cam.look.lerp(new THREE.Vector3(tgt.x, cam.focus ? 1.6 + (cam.focus.y || 0) : 1.6 + P.ground + Math.max(0, P.y - P.ground) * 0.6, tgt.z), 1 - Math.exp(-dt * (cam.focus && cam.focus.fast ? 3 : 7)));
    const cd = cam.dist * (riding ? 1.12 : 1), cp = Math.cos(cam.pitch);
    camera.position.set(cam.look.x + Math.sin(cam.yaw) * cp * cd, cam.look.y + Math.sin(cam.pitch) * cd, cam.look.z + Math.cos(cam.yaw) * cp * cd);
    camera.lookAt(cam.look);
    sun.position.set(cam.look.x + 18, 34, cam.look.z + 12); sun.target.position.set(cam.look.x, 0, cam.look.z);
    drawMini(); drawLabels(); updateRoofs(); pcCamCheck(); updSplash(dt);
    netT += dt; if (netT > 3) { netT = 0; drawNet(); } skyT -= dt; if (skyT <= 0) { skyT = 1; drawSky(); }
  } else { camera.position.set(Math.sin(T * 0.1) * 80, 45, Math.cos(T * 0.1) * 80); camera.lookAt(0, 0, 0); }
  for (const f of W.updaters) f(T);
  farm.update(dt, T);
  W.mannequins.forEach((m) => animate(m, dt));
  if (mark && mark.visible) { mark.userData.t += dt; mark.scale.setScalar(1 + (mark.userData.t % 1) * 0.8); mark.material.opacity = Math.max(0, 0.9 - (mark.userData.t % 1)); }
  renderer.render(scene, camera);
  if (closet) {
    closet.av.rotation.y = closet.rot; if (closet.spin) closet.rot += dt * 0.6; animate(closet.av, dt);
    // khung hình luôn vừa: đo lại kích thước canvas và lùi camera cho vừa nhân vật + xe
    const cv = closet.rr.domElement, w = cv.clientWidth, h = cv.clientHeight;
    if (w > 0 && h > 0 && (w !== closet.cw || h !== closet.ch)) { closet.cw = w; closet.ch = h; closet.rr.setSize(w, h, false); closet.cm.aspect = w / h; closet.cm.updateProjectionMatrix(); }
    if (closet.fitFor !== closet.av) { closet.fitFor = closet.av; const bb = new THREE.Box3().setFromObject(closet.av), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3()); closet.fit = { r: Math.max(Math.hypot(sz.x, sz.z) * 0.55, sz.y * 0.55, 1.2), cy: ct.y }; }
    const f = closet.fit, vf = THREE.MathUtils.degToRad(closet.cm.fov) / 2, hf = Math.atan(Math.tan(vf) * closet.cm.aspect), d = (f.r * 1.18) / Math.sin(Math.min(vf, hf));
    closet.cm.position.set(0, f.cy + d * 0.12, d); closet.cm.lookAt(0, f.cy, 0);
    closet.rr.render(closet.sc, closet.cm);
  }
}
applyQuality(true);
sea = createSea({ scene, audio, P });
secret = createSecret({ scene, W, P, store, toast, audio, modal, esc, isNight: () => (W.fireLight || 0) > 0.3, onShow: (x, z) => { fwView = { until: performance.now() + 7500, x, z, save: fwView ? fwView.save : { dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw } }; } });
npcs = createNPCs({ W, nav, P, scene, esc, night: () => W.fireLight || 0, tagFor: (av, h) => tagFor(av, h, false), bubble, balls: () => acts.balls() });
requestAnimationFrame(loop);
setTimeout(() => $('#loading').classList.add('done'), 300);
loadMe();
if (me) enter(!looks()[meKey]); else viewLogin();
window.__world = { THREE_V: THREE.Vector3, navUp, npcs: () => npcs, secret: () => secret, sea: () => sea, renderer, sky, audio, acts, get me() { return me; }, P, cam, W, act, goTo, walkTo, arena, openCloset, scene, farm, social, nav, emote, toggleRide, openMap, openGarage, get player() { return player; }, get riding() { return riding; } };
