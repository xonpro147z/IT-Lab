// IT Island – thế giới 3D cho học sinh: đi lại (đi bộ, xe), Khu ôn luyện, Tủ đồ, Đấu trường, Bảng vàng,
// Nông trại, Chuồng thú, Trạm xe, Sân khấu… và gặp các bạn cùng lớp.
import * as THREE from 'three';
import { LV, LV_TITLE, levelInfo, track, keepXP, mergeProf } from '../levels.js';
import { HOMEI, HOME_BRIDGE } from './homeisland.js';
import { buildWorld, ZONES, ISLAND_R, ROAD_R, drawBoard, PENS, ISLANDS, ISLAND2, ISLAND2B, WINGS, BRIDGE, LAB, HALL, COURTS, STADIUM, SCHOOL } from './map.js';
import { fbm } from './terrain.js';
import { createNPCs } from './npc.js';
import { createSea } from './sea.js';
import { createSecret } from './secret.js';
import { screenTex } from './school.js';
import { WINGS as FLY_BACKS, WING_PRO, makeAvatar, animate, CATALOG, DEFAULT, sanitize, unlocked, itemNeed, needText, disposeAvatar, randomLook, setRiding, RIDE_SPEED, auraClock, makeRide, setRideEnv, setRideDay } from './avatar.js';
import { RoomEnvironment } from '../../vendor/three/RoomEnvironment.js';
import { createQuests } from './quests.js';
import { openHome } from './home.js';
import { createPets, makePet, animPet } from './pets.js';
import { portrait, itemIcon } from './portrait.js';
import { ico } from '../../ui/icons.js';
document.querySelectorAll('[data-ico]').forEach((e) => (e.innerHTML = ico(e.dataset.ico, e.tagName === 'BUTTON' ? 20 : 22)));
import { createArena } from './arena-client.js';
import { createModes } from './modes.js';
import { seasonOf, createSeason } from './seasons.js';
import { createNav, walkable, inSwim, seabed } from './nav.js';
import { createGames, GAMES } from './games.js';
import { createTyping } from './typing.js';
import { createFarm, CROPS, ITEMS, LIKES } from './farm.js';
import { createGarden } from './garden.js';
import { createSocial, CHAT, EMOTES } from './social.js';
import { createAudio, TRACKS } from './audio.js';
import { createSky, PHASES, WEATHER, SHOWS } from './sky.js';
import { createActivities } from './activities.js';
// mô hình glTF thú cưng & xe tải khi cần (makePet / makeRide tự lắp vào sau) – nhẹ RAM cho máy 4 GB

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = window.desktop && window.desktop.ic3;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const keyOf = (name, cls) => name.trim().toLowerCase() + '|' + cls.trim().toUpperCase();
function toast(msg, ms = 2600) { const d = document.createElement('div'); d.textContent = msg; $('#toast').appendChild(d); setTimeout(() => d.remove(), ms); }

// ---------- cấp độ (giống phần ôn luyện) ----------

// ---------- hồ sơ học sinh (dùng chung với phần ôn luyện) ----------
let profiles = {}, meKey = null, me = null;
const newProfile = (name, cls, school) => ({ name, class: cls, school, xp: 0, streak: 0, lastDay: '', best: {}, wrong: {}, badges: {}, st: { answered: 0, correct: 0, tests: 0, perfect: 0, passes: 0, maxCombo: 0, hotOk: 0, chBest: 0, fixed: 0 }, created: Date.now() });
function loadMe() { profiles = store.get('thl.ic3.profiles', {}); meKey = sessionStorage.getItem('thl.ic3.me'); me = meKey && profiles[meKey] ? track(profiles[meKey]) : null; }
function saveMe() { if (!me) return; profiles = store.get('thl.ic3.profiles', {}); profiles[meKey] = keepXP(me, profiles[meKey]); store.set('thl.ic3.profiles', profiles); } // cộng phần XP mới, không đè XP khung Ôn luyện vừa ghi
const looks = () => store.get('thl.ic3.looks', {});
const myLook = () => sanitize(looks()[meKey] || DEFAULT);
function saveLook(L) { const all = looks(); all[meKey] = L; store.set('thl.ic3.looks', all); }
const stats = () => ({ lv: levelInfo(me.xp).lv, ...farm.stats, badges: me.badges || {} });
function worldId() { const all = store.get('thl.ic3.wid', {}); if (!all[meKey]) { all[meKey] = Math.random().toString(36).slice(2, 10); store.set('thl.ic3.wid', all); } return all[meKey]; }

// ---------- nhiệm vụ hằng ngày ----------
function daily() {
  const t = new Date().toISOString().slice(0, 10); let d = store.get('thl.ic3.daily', {});
  if (d.date !== t || d.key !== meKey) { d = { date: t, key: meKey, base: me.st.answered, closet: false, arena: false, farm: false, hi5: false }; store.set('thl.ic3.daily', d); }
  return d;
}
const markDaily = (k) => { const d = daily(); const first = !d[k]; if (first) { d[k] = true; store.set('thl.ic3.daily', d); } if (window.THLXP && me) { loadMe(); THLXP.bump(k, 1, me); saveMe(); drawMe(); } drawQuest(); };
// cộng XP qua hệ dùng chung (src/ui/xp.js): hiện "+XP · nguồn", có trần mỗi ngày, tính vào nhiệm vụ
function gainXP(src, x, why) { if (!me || netLost || !(x > 0)) return 0; loadMe(); const g = window.THLXP ? THLXP.award(src, x, why, me) : (me.xp += x, x); saveMe(); drawMe(); drawQuest(); return g; }
addEventListener('thl-xp', () => { if (me) drawMe(); });

// ======================= KHỞI TẠO 3D =======================
const canvas = $('#cv');
// máy yếu (≤4 GB RAM hoặc ≤4 nhân CPU, hoặc em chọn "Thấp"): tắt khử răng cưa, bóng đổ nhẹ, cỏ thưa hơn
const LOW = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 || (store.get('thl.ic3.prefs', {}).quality === 'low');
// máy rất yếu (2 GB RAM / 2 nhân): thêm 30 khung/giây, tô màu đơn giản, sương gần, độ phân giải thấp hơn
const TINY = LOW && store.get('thl.ic3.prefs', {}).quality !== 'high' && ((navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2 || store.get('thl.ic3.prefs', {}).quality === 'low');
globalThis.THL_TINY = TINY;
globalThis.THL_LOW = LOW; /* scenery.js đọc để giảm mật độ cỏ */ document.body.classList.toggle("lowfx", LOW);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, TINY ? 0.7 : LOW ? 0.85 : 1.5));
// chất lượng đồ hoạ tự động: máy yếu thì giảm độ phân giải để nhân vật đi mượt hơn
const Q = { pr: Math.min(devicePixelRatio, TINY ? 0.7 : LOW ? 0.85 : 1.5), acc: 0, n: 0, cool: 3, drops: 0 };
renderer.shadowMap.enabled = !LOW; renderer.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
// ảnh phản chiếu studio cho sơn xe, crôm, kính (chỉ gán vào vật liệu xe, không ảnh hưởng cảnh)
const RIDE_ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; setRideEnv(RIDE_ENV);
scene.background = new THREE.Color('#a9dcff'); scene.fog = new THREE.Fog('#a9dcff', 80, 190);
const audio = createAudio(store);
const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 600);
const hemi = new THREE.HemisphereLight('#ffffff', '#88b36a', 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e0', 1.9); sun.castShadow = true;
sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 130 }); sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const W = buildWorld(scene);
const nav = createNav(W, ISLAND_R);
// lưới riêng cho các lầu của trường (lầu 1–3 cùng mặt bằng): tường chung + lan can, bàn ghế của lầu 1
// mỗi dãy nhà (A, B, C) có lưới tìm đường riêng cho các lầu (mọi lầu cùng mặt bằng)
const navUps = (W.wings || []).map((wg) => createNav(W, ISLAND_R, 0.6, { region: wg.nav, filter: (c) => c.y0 === undefined || (c.y0 > 3 && c.y0 < 4) })), navUp = navUps[0] || null;
const wingAt = (x = P.pos.x, z = P.pos.z) => (W.wings || []).findIndex((wg) => x > wg.B.x0 && x < wg.B.x1 && z > wg.B.z0 && z < wg.B.z1);
const navHere = () => { const i = P.ground > 1.5 ? wingAt() : -1; return i >= 0 ? navUps[i] : nav; };
const farm = createFarm({ scene, W, store, toast, tone, audio });
const garden = createGarden({ scene, W, store, toast: (...a) => toast(...a), modal: (...a) => modal(...a), audio, emote: (...a) => emote(...a), addXP: (x) => gainXP('island', x, 'Hoa nở'), onWater: () => markDaily('water'), low: LOW, tiny: TINY });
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
  player = makeAvatar(myLook(), { name: me.name, cls: me.class, school: me.school }); scene.add(player);
  riding = wasRiding && setRiding(player, true);
  tagFor(player, esc(me.name), true);
}
// camera isometric nhìn từ trên cao như MMORPG hành động
const cam = { yaw: Math.PI * 0.25, pitch: 0.98, dist: 48, look: new THREE.Vector3(), focus: null };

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
// phím thật: chỉ nhả khi có keyup / mất focus (không tự nhả theo giờ – macOS giữ phím chữ có dấu không lặp lại, trước đây làm nhân vật khựng).
// phím "ảo" của bộ gõ: lần đầu chờ 0,9 s (độ trễ lặp phím của hệ điều hành), khi đã lặp thì nhả sau 0,25 s không nhắc lại
function pruneKeys() { const now = performance.now(); for (const [c, v] of keys) if (v.soft && now - v.t > (v.rep ? 250 : 900)) keys.delete(c); }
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
  const was = keys.get(c); keys.set(c, { t: performance.now(), soft, rep: !!was });
  if (e.repeat || (was && soft)) return;
  switch (c) {
    case 'KeyE': case 'Enter': if (quests && quests.tryVault()) break; if (near) act(near); break;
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
addEventListener('keyup', (e) => { const { c } = codeOf(e); if (c) keys.delete(c); if (e.key === 'Meta') keys.clear(); /* macOS không gửi keyup của phím khác khi đang giữ ⌘ */ if (c === 'KeyV') clearTimeout(vHold); if (e.code) keys.delete(e.code); });
addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => keys.clear());
// sau khi đóng một cửa sổ, trả bàn phím về cho trò chơi (tránh phím Space/Enter bấm nhầm nút cũ, hoặc phím bị "kẹt" trong khung ôn luyện)
function refocus(keep) { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); window.focus(); if (!keep) keys.clear(); }
new MutationObserver(() => { if (!overlayOpen()) refocus(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

let drag = null;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => { refocus(true); /* vừa giữ W vừa xoay camera vẫn đi tiếp */ drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, moved: false, btn: e.button }; canvas.setPointerCapture(e.pointerId); $('#pop').hidden = true; });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 6) drag.moved = true;
  if (drag.moved && snap) { snap.off = (drag.so ?? (drag.so = snap.off)) - dx * 0.006; snap.h = Math.max(-0.1, Math.min(0.9, (drag.sh ?? (drag.sh = snap.h)) + dy * 0.004)); return; }
  if (drag.moved) { cam.yaw = drag.yaw - dx * 0.006; cam.pitch = Math.max(0.62, Math.min(1.32, drag.pitch + dy * 0.004)); }
});
canvas.addEventListener('pointerup', (e) => {
  const d = drag; drag = null; if (!d || d.moved || d.btn !== 0 || P.lock || overlayOpen() || !me) return;
  const r = canvas.getBoundingClientRect(); const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(v, camera);
  const hit = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(P.ground > 1 ? P.ground : 0)), hit)) walkTo(hit.x, hit.z, null);
});
canvas.addEventListener('wheel', (e) => { if (snap) { snap.dist = Math.max(2.2, Math.min(14, snap.dist + e.deltaY * 0.01)); return; } cam.dist = Math.max(12, Math.min(70, cam.dist + e.deltaY * 0.02)); }, { passive: true });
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
  const path = navHere().find(P.pos.x, P.pos.z, x, z);
  if (!path) { toast('Không có lối đi tới chỗ đó'); return false; }
  P.goal = new THREE.Vector3(x, 0, z); P.path = path; P.onArrive = onArrive; P.stuck = 0; P.repath = 0; clickMark(x, z); stopEmote();
  return true;
}

// ---------- di chuyển & va chạm ----------
function collide(p, R, sw = 0) { // sw: thu hẹp cầu (khi đi xe)
  for (let pass = 0; pass < 2; pass++) for (const c of W.colliders) { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > c.r + R || Math.abs(dz) > c.r + R) continue; if (c.y1 !== undefined && (P.y < c.y0 || P.y > c.y1)) continue; const d = Math.hypot(dx, dz), m = c.r + R; if (d < m && d > 1e-4) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; } }
  const wr = W.walkRects.find((r) => p.x > r.x0 - 0.6 && p.x < r.x1 + 0.6 && p.z > r.z0 - 0.4 && p.z < r.z1 + 0.4);
  if (wr && Math.hypot(p.x, p.z) > ISLAND_R - 3) { p.x = Math.max(wr.x0, Math.min(wr.x1 + 2, p.x)); p.z = Math.max(wr.z0, Math.min(wr.z1, p.z)); return; }
  if (!walkable(W, p.x, p.z, 2.2, sw)) { // ra ngoài mép đảo / cầu: kéo về điểm gần nhất còn đi được
    let best = null, bd = 1e9;
    for (const I of W.islands) { const dx = p.x - I.x, dz = p.z - I.z, d = Math.hypot(dx, dz) || 1, r = I.r - 2.25; const q = [I.x + (dx / d) * r, I.z + (dz / d) * r], dd = Math.hypot(q[0] - p.x, q[1] - p.z); if (dd < bd) { bd = dd; best = q; } }
    for (const sg of W.segs) { const [ax, az] = sg.a, [bx, bz] = sg.b, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / L2)), cx = ax + dx * t, cz = az + dz * t, ox = p.x - cx, oz = p.z - cz, od = Math.hypot(ox, oz) || 1, w = sg.w - 0.05 - sw; const q = od > w ? [cx + (ox / od) * w, cz + (oz / od) * w] : [p.x, p.z], dd = Math.hypot(q[0] - p.x, q[1] - p.z); if (dd < bd) { bd = dd; best = q; } }
    if (W.swim) { const S = W.swim, r = Math.hypot(p.x, p.z), an = Math.atan2(p.z, p.x), d = Math.atan2(Math.sin(an - S.a), Math.cos(an - S.a)), a2 = S.a + Math.max(-S.da + 0.01, Math.min(S.da - 0.01, d)), r2 = Math.max(S.r0 + 0.1, Math.min(S.r1 - 0.15, r)), q = [Math.cos(a2) * r2, Math.sin(a2) * r2], dd = Math.hypot(q[0] - p.x, q[1] - p.z); if (dd < bd) { bd = dd; best = q; } } // giữ trong vùng tắm biển
    if (best) { p.x = best[0]; p.z = best[1]; }
  }
  if (P.bounds) { const b = P.bounds, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d > b.r) { p.x = b.x + (dx / d) * b.r; p.z = b.z + (dz / d) * b.r; } }
}
// xe dài ~4 m: kiểm tra va chạm ở mũi, đuôi và giữa xe (không chỉ một điểm giữa) để mũi xe không thò qua tường
function collideRide(p) {
  const fx = Math.sin(P.face), fz = Math.cos(P.face);
  // giữa xe: thân rộng ~2 m nên cách lan can cầu 0,9 m; mũi/đuôi hẹp hơn
  for (const [o, R, sw] of [[1.3, 0.8, 0.35], [-1.3, 0.8, 0.35], [0, 1.0, 0.9]]) { const q = { x: p.x + fx * o, z: p.z + fz * o }; collide(q, R, sw); p.x = q.x - fx * o; p.z = q.z - fz * o; }
}
const onBridge = (x, z) => { const [ax, az] = BRIDGE.a, [bx, bz] = BRIDGE.b, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = ((x - ax) * dx + (z - az) * dz) / L2; return t >= -0.02 && t <= 1.02 && Math.hypot(x - ax - dx * t, z - az - dz * t) < 3; };
const baseGround = (x, z) => { const s = W.stage; if (s && Math.abs(x - s.x) < s.w && Math.abs(z - s.z) < s.d) return s.y; if (onBridge(x, z)) return BRIDGE.y; for (const r of W.walkRects) if (x > r.x0 && x < r.x1 + 1 && z > r.z0 - 0.4 && z < r.z1 + 0.4) return r.y; if (W.swim && inSwim(W.swim, x, z)) { const r = Math.hypot(x, z); if (r > ISLAND_R - 1) return Math.max(seabed(r, ISLAND_R), SWIM_Y); } return W.hAt ? W.hAt(x, z) : 0; }; // đồi núi: bám theo địa hình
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
  const back = player.userData.L.back, wings = FLY_BACKS.includes(back);
  if (acts.busy()) return;
  if (P.y <= P.ground + 0.01) { P.vy = wings ? 9 : 7.5; P.flaps = 0; stopEmote(); audio.sfx('jump'); }
  else if (wings && P.flaps < (WING_PRO.includes(back) ? 6 : 3)) { P.vy = 6.5; P.flaps++; audio.sfx('flap'); }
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
  // đi từng bước nhỏ (≤0,3 m) để xe chạy nhanh / máy yếu (dt lớn) không "nhảy" xuyên qua tường mỏng
  const disp = P.vel.clone().multiplyScalar(dt), nSub = Math.min(12, Math.max(1, Math.ceil(disp.length() / 0.3)));
  for (let k = 0; k < nSub; k++) { P.pos.addScaledVector(disp, 1 / nSub); if (riding) collideRide(P.pos); else collide(P.pos, 0.55); }
  const moved = before.distanceTo(P.pos);
  if (P.path) {
    P.stuck = moved < speed * dt * 0.25 ? P.stuck + dt : 0;
    if (P.stuck > 0.9) { // kẹt: tìm đường lại; kẹt mãi thì đưa thẳng tới nơi
      P.stuck = 0; P.repath++;
      const g = P.goal, cb = P.onArrive;
      const np = P.repath < 3 && navHere().find(P.pos.x, P.pos.z, g.x, g.z);
      if (np) P.path = np; else { P.pos.set(g.x, 0, g.z); collide(P.pos, 0.55); P.target = null; if (mark) mark.visible = false; if (cb) cb(); }
    }
  }
  // nhảy, lượn (cánh), bay (ba lô phản lực)
  const L = player.userData.L, wings = FLY_BACKS.includes(L.back), jet = L.back === 'jetpack';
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
  if (riding) { tone([392, 523, 659], 0.07, 'square', 0.05, 0.04); if (['bike', 'scooter', 'pcx', 'aerox', 'r12'].includes(L.ride) && L.hat !== 'helmet' && !helmetTip) { helmetTip = true; setTimeout(() => toast('⛑️ Nhớ đội mũ bảo hiểm khi đi xe nhé! (Tủ đồ → Mũ → Mũ bảo hiểm)', 4200), 600); } }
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
  if (modes && modes.onEvent(ev)) return;
  if (ev.type === 'hi5') { emote('highfive', 1600); if (o) P.face = Math.atan2(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z); toast(`🙌 ${who} đập tay với em!`); markDaily('hi5'); }
  if (ev.type === 'gift' && ev.data && ITEMS[ev.data.item]) { farm.give(ev.data.item); const it = ITEMS[ev.data.item]; toast(`🎁 ${who} tặng em 1 ${it.icon} ${it.name}!`, 3600); audio.sfx('gift'); setTimeout(() => emote('heart', 2000), 700); drawBagBtn(); }
}
const social = createSocial({
  THREE, scene, api, esc, toast, makeAvatar, animate, setRiding, disposeAvatar, tagFor: (av, h) => tagFor(av, h, false), dropTag,
  getMe: () => (me ? { id: worldId(), name: me.name, class: me.class, look: myLook() } : null),
  getState: () => { const r = (v) => Math.round(v * 100) / 100; return { x: r(P.pos.x), z: r(P.pos.z), y: r(P.y + (P.baseY || 0)), f: r(P.face), p: player ? player.userData.pose : 'idle', r: riding ? player.userData.L.ride : '', fl: player && player.userData.fly ? 1 : 0, ch: P.chat, g: r(P.ground), nt: P.notes.length ? P.notes : undefined, fw: secret && secret.last() ? secret.last() : undefined , rm: modes ? modes.hostState() : undefined}; },
  myPos: () => P.pos, bubble, onEvent: onSocialEvent, audio, onFireworks: (x, z) => secret && secret.show(x, z, true),
});
let season = null, quests = null, secret = null, sea = null, fwView = null, pets = null, petsReady = false, modes = null; // fwView: camera ngẩng lên xem pháo hoa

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
  school: { ic: '🏫', t: 'Trường THCS IT Island', s: 'Trệt + 3 lầu · 22 lớp học, thư viện, văn phòng · cầu thang ở hai đầu nhà', b: 'Vào trường' },
  pcbench: { ic: '🛠️', t: 'Bàn lắp ráp máy tính', s: 'Tháo lắp linh kiện PC trong 3D', b: 'Lắp ráp' },
  arena: { ic: '⚔️', t: 'Đấu trường', s: 'Nhập mã phòng thầy cô cho để thi đấu', b: 'Vào thi đấu', red: true },
  closet: { ic: '👕', t: 'Tủ đồ thời trang', s: 'Thay tóc, áo, mũ, cánh, hiệu ứng, xe', b: 'Thay đồ' },
  board: { ic: '🏆', t: 'Bảng vàng', s: 'Xếp hạng XP và gõ phím của lớp em', b: 'Xem bảng' },
  garage: { ic: '🚲', t: 'Trạm xe', s: 'Chọn xe đạp, ván trượt, xe hơi… để đi khắp đảo', b: 'Chọn xe' },
  stage: { ic: '🎤', t: 'Sân khấu', s: 'Lên sân khấu nhảy cùng các bạn', b: 'Nhảy nào!' },
  home: { ic: '🏠', t: 'Cổng IT Island', s: 'Về trang chủ IT Island', b: 'Ra cổng' },
  house: { ic: '🏡', t: 'Nhà của em', s: 'Ngủ, ngồi học, trang trí phòng, chơi với thú cưng', b: 'Vào nhà' },
};
function promptFor(t) {
  if (t.pr) return t.pr; // vật trang trí theo mùa
  const ap = acts.promptFor(t); if (ap) return ap;
  if (t.id === 'plot') {
    const s = farm.plotState(t.i);
    const b = s.state === 'empty' ? 'Gieo hạt' : s.state === 'ripe' ? 'Thu hoạch' : !s.watered ? 'Tưới nước 💧' : '';
    return { ic: '🌱', t: `Luống rau số ${t.i + 1}`, s: s.text, b, green: true };
  }
  if (t.id === 'pet') return pets ? pets.promptFor(t) : null;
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
  if (t.fn) return t.fn();
  if (id === 'pet') { if (riding) toggleRide(false); return pets && pets.interact(t.i, 'pet'); }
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
  if (id === 'arena') modes.openHub();
  if (id === 'board') showBoard();
  if (id === 'garage') openGarage();
  if (id === 'stage') { if (riding) toggleRide(false); walkTo(W.stage.x + (Math.random() - 0.5) * 8, W.stage.z + (Math.random() - 0.5) * 4, () => emote('dance', 8000)); }
  if (id === 'plot') actPlot(t.i);
  if (id === 'pen') openPen(t.pen);
  if (id === 'house') return openMyHome();
  if (id === 'home') { document.body.classList.add('leaving'); setTimeout(() => (location.href = '../../index.html'), 150); }
}
function openMyHome() {
  if (riding) toggleRide(false); loadMe(); P.lock = true; P.path = null;
  openHome({ me, saveMe, lv: levelInfo(me.xp).lv, toast, esc, audio, makeAvatar, animate, disposeAvatar, makePet, animPet, look: myLook(), who: { name: me.name, cls: me.class, school: me.school },
    petAct: (i, k) => pets && pets.act(i, k), addXP: (x) => { me.xp += x; saveMe(); drawMe(); }, onStudy: () => openStudy(), onClose: () => { P.lock = false; refocus(); drawMe(); } });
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
// hạng xe theo cấp mở khoá: càng hiếm càng nhanh và càng đẹp
const RARITY = (lv) => (lv >= 10 ? ['leg', 'Huyền thoại', '#ffb300'] : lv >= 7 ? ['epic', 'Sử thi', '#a259ff'] : lv >= 4 ? ['rare', 'Hiếm', '#2f80ff'] : ['com', 'Thường', '#8e8e93']);
let garageView = null;
function openGarage() {
  const st = stats(), L = myLook(), C = CATALOG.ride, items = C.items.filter((x) => x[0] !== 'none');
  let pick = L.ride === 'none' ? 'bike' : L.ride, color = L.rideColor;
  const lvOf = (id) => { const n = itemNeed('ride', id); return n && n.lv ? n.lv : 1; };
  const maxSp = Math.max(...items.map(([id]) => RIDE_SPEED[id] || 10));
  const owned = items.filter(([id]) => unlocked('ride', id, st)).length;
  modal(`<div class="garage"><div class="gshow"><canvas id="gCv"></canvas><div class="gtop"><span class="gbadge" id="gBadge"></span><span class="gown">🔑 ${owned}/${items.length} xe</span></div>
      <div class="ginfo"><h2 id="gName"></h2><div class="gstat"><span>Tốc độ</span><i><b id="gSp"></b></i><em id="gSpT"></em></div><div class="gstat"><span>Mở khoá</span><i><b id="gLv"></b></i><em id="gLvT"></em></div>
      <div class="sw gcol">${CATALOG.rideColor.colors.map((c) => `<button data-c="${c}" style="background:${c}"></button>`).join('')}</div>
      <div class="gbtns"><button class="btn ghost" data-x>Đóng</button><button class="btn red" id="gGo"></button></div></div></div>
    <div class="glist"><h3>🚗 Trạm xe</h3><p class="muted">Lên cấp bằng cách ôn luyện, làm nhiệm vụ để mở khoá xe hiếm hơn!</p><div class="gcards">${items.map(([id, name]) => { const ok = unlocked('ride', id, st), [rk, rn] = RARITY(lvOf(id)); return `<button data-r="${id}" class="gcard ${rk} ${ok ? '' : 'lock'}"><i>${itemIcon('ride', id, L, 42)}</i><b>${name}</b><small>${ok ? `${Math.round((RIDE_SPEED[id] || 10) * 3.6)} km/h` : '🔒 ' + needText(itemNeed('ride', id))}</small><span class="rk">${rn}</span></button>`; }).join('')}</div></div></div>`, 'dlg garagew');
  const o = $('#ovModal'), cv = $('#gCv');
  // phòng trưng bày 3D: bục xoay, đèn studio, phản chiếu
  const rr = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); rr.setPixelRatio(Math.min(devicePixelRatio, 2)); rr.outputColorSpace = THREE.SRGBColorSpace; rr.toneMapping = THREE.ACESFilmicToneMapping; rr.toneMappingExposure = 1.05; rr.shadowMap.enabled = true;
  const sc = new THREE.Scene(); sc.environment = RIDE_ENV;
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(4, 8, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); sc.add(key, new THREE.HemisphereLight('#dfe9ff', '#2a2a35', 0.6));
  const rim = new THREE.DirectionalLight('#7fb6ff', 1.6); rim.position.set(-6, 3, -6); sc.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.75, 0.22, 64), new THREE.MeshPhysicalMaterial({ color: '#20232b', metalness: 0.6, roughness: 0.25, clearcoat: 1, envMap: RIDE_ENV })); disc.position.y = -0.11; disc.receiveShadow = true; sc.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.68, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: '#ffffff' })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; sc.add(ring);
  const cm = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const spin = new THREE.Group(); sc.add(spin); let car = null, rot = 0.6, drag = null;
  cv.onpointerdown = (e) => { drag = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (drag !== null) { rot += (e.clientX - drag) * 0.01; drag = e.clientX; } }; cv.onpointerup = () => (drag = null);
  const show = () => {
    if (car) { spin.remove(car); car.traverse((x) => x.geometry && x.geometry.dispose()); }
    car = makeRide(pick, color); car.traverse((x) => { if (x.isMesh) x.castShadow = true; }); spin.add(car);
    const bb = new THREE.Box3().setFromObject(car), sz = bb.getSize(new THREE.Vector3()), rad = Math.max(1.2, Math.hypot(Math.max(sz.x, sz.z), sz.y) / 2), d = rad / Math.sin(THREE.MathUtils.degToRad(cm.fov / 2) * Math.min(1, cm.aspect)) * 1.12;
    cm.position.set(0, d * 0.42, d * 0.91); cm.lookAt(0, sz.y * 0.4, 0);
    const ok = unlocked('ride', pick, st), lv = lvOf(pick), [rk, rn, rc] = RARITY(lv), name = (items.find((x) => x[0] === pick) || [, ''])[1];
    $('#gName').textContent = name; const b = $('#gBadge'); b.textContent = rn; b.className = 'gbadge ' + rk; ring.material.color.set(rc);
    const sp = Math.round((RIDE_SPEED[pick] || 10) * 3.6); $('#gSp').style.width = ((RIDE_SPEED[pick] || 10) / maxSp) * 100 + '%'; $('#gSpT').textContent = sp + ' km/h';
    $('#gLv').style.width = Math.min(100, (lv / 12) * 100) + '%'; $('#gLvT').textContent = 'Cấp ' + lv;
    const go = $('#gGo'); go.disabled = !ok; go.textContent = ok ? (L.ride === pick && L.rideColor === color ? '🚀 Lên xe' : '✅ Chọn xe này') : '🔒 ' + needText(itemNeed('ride', pick));
    o.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x.dataset.r === pick)); o.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x.dataset.c === color));
  };
  o.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { pick = b.dataset.r; show(); }));
  o.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { color = b.dataset.c; show(); }));
  $('#gGo').onclick = () => { if (!unlocked('ride', pick, st)) return; const nl = { ...myLook(), ride: pick, rideColor: color }; saveLook(nl); closeGarage(); o.hidden = true; riding = true; spawnPlayer(); arena.lookChanged(); drawActs(); toggleRide(true); toast('🚗 Đã chọn ' + $('#gName').textContent + '!'); };
  show();
  garageView = { rr, sc, cm, cv, tick: (dt) => { if (o.hidden) return closeGarage(); if (drag === null) rot += dt * 0.35; spin.rotation.y = rot; const w = cv.clientWidth, h = cv.clientHeight; if (w && h && (w !== garageView.w || h !== garageView.h)) { garageView.w = w; garageView.h = h; rr.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix(); } rr.render(sc, cm); } };
}
function closeGarage() { if (!garageView) return; garageView.rr.dispose(); garageView = null; }

// ---------- toà nhà: mái ẩn, tường mờ khi em ở bên trong ----------
function updateRoofs() {
  for (const S of W.wings || []) {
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
    <div class="task"><span class="st">🪟 IT Island OS</span><span class="who">👤 ${esc(me.name)} · Lớp ${esc(me.class)}</span><span class="lock ${ok ? 'on' : ''}">${ok ? '🎮 Đã mở khoá trò chơi' : `🔒 Trò chơi: cần ${GAME_PASS} điểm`}</span><span class="clk">${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}</span><button class="off" data-x title="Tắt máy">⏻</button></div></div>`;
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
const mkLabel = (l) => { const d = document.createElement('div'); d.className = 'lbl'; d.innerHTML = `<i style="background:${ZONES[l.id] ? ZONES[l.id].color : '#7a8f5c'}">${l.icon}</i>${esc(l.text)}`; if (ZONES[l.id]) d.onclick = () => goTo(l.id); else d.classList.add('poi'); /* điểm khám phá */ $('#labels').appendChild(d); return d; };
const labelEls = W.labels.map(mkLabel);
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
  W.labels.forEach((l, i) => { if (!labelEls[i]) labelEls[i] = mkLabel(l); /* nhãn thêm sau (trang trí theo mùa) */ project(l.pos, labelEls[i], 0, 95); labelEls[i].style.opacity = arena.active() ? 0 : 1; });
  for (const [av, el] of tags) { if (!av.parent) { dropTag(av); continue; } if (!av.visible) { el.style.display = 'none'; continue; } project(av.position, el, av.userData.tagY ?? ((av.userData.ride ? 4.2 : 3.7) + (av.userData.baseY || 0)), 70); }
  const now = performance.now();
  for (const [av, b] of bubbles) { if (now > b.until || !av.parent) { b.el.remove(); bubbles.delete(av); continue; } project(av.position, b.el, av.userData.tagY !== undefined ? av.userData.tagY + 0.9 : 4.9 + (av.userData.baseY || 0), 70); }
}

// ---------- bản đồ nhỏ (theo người chơi) & bản đồ lớn ----------
const mini = $('#mini'), mg = mini.getContext('2d');
// tên ngắn trên bản đồ
const SHORT = { house: 'Nhà của em', study: 'Ôn luyện', arena: 'Đấu trường', closet: 'Tủ đồ', board: 'Bảng vàng', farm: 'Nông trại', zoo: 'Chuồng thú', garage: 'Trạm xe', stage: 'Sân khấu', beach: 'Bãi biển', field: 'Sân mini', lab: 'Phòng máy', school: 'Dãy A', hall: 'Nhà thi đấu', court: 'Bóng rổ', camp: 'Lửa trại', stadium: 'Sân bóng', park: 'Sân chơi', home: 'Cổng' };
// ảnh nền đảo chính vẽ từ địa hình thật (đồi, rừng, suối, đường), dựng một lần
let terrImg = null;
function terrainImage() {
  if (terrImg || !W.hAt) return terrImg; const R = ISLAND_R, N = 368, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  const sc = (2 * R) / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -R + (i + 0.5) * sc, z = -R + (j + 0.5) * sc, r = Math.hypot(x, z), o = (j * N + i) * 4; if (r > R) { d[o + 3] = 0; continue; }
    const h = W.hAt(x, z), sh = (W.hAt(x + 1, z - 1) - h) * 22, ang = Math.atan2(z, x), beach = Math.abs(Math.atan2(Math.sin(ang - Math.PI), Math.cos(ang - Math.PI))) < Math.PI * 0.22 && r > R - 27;
    let c3 = beach ? [240, 222, 170] : h > 4.2 ? [111, 146, 86] : h > 1.4 ? [132, 172, 92] : [156, 196, 104];
    const rv = W.river ? W.river.riverY(x, z)[0] : 9, tr = W.trailD ? W.trailD(x, z) : 9, rd = Math.abs(r - ROAD_R);
    if (rd < 2.7) c3 = [214, 186, 140]; if (tr < 1.1) c3 = [205, 176, 128]; if (rv < 1.8 && h < 8) c3 = [95, 180, 220];
    const k2 = Math.max(0.72, Math.min(1.18, 1 - sh * 0.05)); d[o] = c3[0] * k2; d[o + 1] = c3[1] * k2; d[o + 2] = c3[2] * k2; d[o + 3] = 255; }
  g.putImageData(im, 0, 0); terrImg = c; return c;
}
// ảnh đảo Học đường (vẽ một lần): cỏ, sân, đường, mái nhà các dãy, sân thể thao, cây
let sch2 = null;
function school2Image() {
  if (sch2) return sch2; const C2 = [ISLAND2, ISLAND2B], x0 = Math.min(...C2.map((c) => c.x - c.r)), x1 = Math.max(...C2.map((c) => c.x + c.r)), z0 = Math.min(...C2.map((c) => c.z - c.r)), z1 = Math.max(...C2.map((c) => c.z + c.r)), S = 3, N = Math.ceil((x1 - x0) * S), M = Math.ceil((z1 - z0) * S);
  const c = document.createElement('canvas'); c.width = N; c.height = M; const g = c.getContext('2d'), im = g.createImageData(N, M), d = im.data;
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const x = x0 + i / S, z = z0 + j / S, o = (j * N + i) * 4, e = Math.max(...C2.map((q) => q.r - Math.hypot(x - q.x, z - q.z))); if (e < 0) continue; const n = fbm(x * 0.05, z * 0.05), dry = Math.max(0, fbm(x * 0.025 + 9, z * 0.025) - 0.55) * 2; let r = 132 + n * 40 + dry * 50, gg = 176 + n * 22 + dry * 10, b = 92 + n * 10; if (e < 2.5) { r = 214; gg = 196; b = 150; } d.set([r, gg, b, 255], o); }
  g.putImageData(im, 0, 0); g.setTransform(S, 0, 0, S, -x0 * S, -z0 * S);
  const R = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(a, b, w, h); }, box = (B, col, label) => { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(B.x0 + 0.8, B.z0 + 0.8, B.x1 - B.x0, B.z1 - B.z0); R(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0, col); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.5; g.strokeRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0); if (label) { g.fillStyle = '#fff'; g.font = '800 7px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, (B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2); } };
  g.strokeStyle = '#d8c9a6'; g.lineCap = 'round'; for (const [a, b, e, f, w] of [[94, -94, 104, -104, 6], [104, -104, 93, -142, 3], [104, -104, 111, -128, 3], [111, -128, 111, -167, 3], [111, -132, 182, -133, 3], [104, -104, 130, -111, 3], [104, -167, 104, -228, 3.4], [172, -167, 172, -228, 3.4], [84, -228.5, 208, -228.5, 4]]) { g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(e, f); g.stroke(); }
  R(108, -183.5, 60, 16.5, '#dccdb2'); g.fillStyle = '#e6dfd2'; g.beginPath(); g.arc(104, -104, 9, 0, 7); g.fill();
  for (const Ct of COURTS) { R(Ct.x - Ct.w, Ct.z - Ct.d, Ct.w * 2, Ct.d * 2, '#e88d3a'); R(Ct.x - Ct.w + 1, Ct.z - Ct.d + 1, Ct.w * 2 - 2, Ct.d * 2 - 2, '#3d7ec9'); }
  R(STADIUM.x - STADIUM.w - 3.5, STADIUM.z - STADIUM.d - 3, STADIUM.w * 2 + 7, STADIUM.d * 2 + 6, '#c0533a'); R(STADIUM.x - STADIUM.w, STADIUM.z - STADIUM.d, STADIUM.w * 2, STADIUM.d * 2, '#4caf50'); g.strokeStyle = '#fff'; g.lineWidth = 0.4; g.strokeRect(STADIUM.x - STADIUM.w + 0.6, STADIUM.z - STADIUM.d + 0.6, STADIUM.w * 2 - 1.2, STADIUM.d * 2 - 1.2);
  box(LAB, '#5c8fd6'); box(HALL, '#3f6fb5'); for (const w of WINGS) box(w, '#c0453a', 'DÃY ' + w.name);
  g.fillStyle = 'rgba(44,94,48,.85)'; for (const cl of W.colliders) if (cl.r === 0.5 && C2.some((q) => Math.hypot(cl.x - q.x, cl.z - q.z) < q.r)) { g.beginPath(); g.arc(cl.x, cl.z, 1.5, 0, 7); g.fill(); }
  return (sch2 = { c, x0, x1, z0, z1 });
}
function drawZonesOn(g, k, rot) {
  g.strokeStyle = '#bcaaa4'; g.lineWidth = Math.max(3, 6 * k); g.beginPath(); g.moveTo(BRIDGE.a[0] * k, BRIDGE.a[1] * k); g.lineTo(BRIDGE.b[0] * k, BRIDGE.b[1] * k); g.stroke();
  const t2 = school2Image(); g.drawImage(t2.c, t2.x0 * k, t2.z0 * k, (t2.x1 - t2.x0) * k, (t2.z1 - t2.z0) * k);
  const ti = terrainImage(); if (ti) g.drawImage(ti, -ISLAND_R * k, -ISLAND_R * k, 2 * ISLAND_R * k, 2 * ISLAND_R * k); else { g.fillStyle = '#9cc468'; g.beginPath(); g.arc(0, 0, ISLAND_R * k, 0, 7); g.fill(); }
  g.fillStyle = '#e6dfd2'; g.beginPath(); g.arc(0, 0, 7 * k, 0, 7); g.fill();
  { const I = HOMEI, B = HOME_BRIDGE; g.strokeStyle = '#a77b52'; g.lineWidth = Math.max(2, 2.6 * k); g.beginPath(); g.moveTo(B.a[0] * k, B.a[1] * k); g.lineTo(B.b[0] * k, B.b[1] * k); g.stroke(); g.fillStyle = '#ecd9a8'; g.beginPath(); g.arc(I.x * k, I.z * k, (I.r + 1.5) * k, 0, 7); g.fill(); g.fillStyle = '#7fb069'; g.beginPath(); g.arc(I.x * k, I.z * k, (I.r - 2.5) * k, 0, 7); g.fill(); g.fillStyle = '#c0533a'; g.save(); g.translate((I.x + Math.cos(Math.atan2(I.z, I.x)) * 2.5) * k, (I.z + Math.sin(Math.atan2(I.z, I.x)) * 2.5) * k); g.rotate(-Math.atan2(I.z, I.x) + Math.PI / 2); g.fillRect(-4.5 * k, -4 * k, 9 * k, 8 * k); g.restore(); }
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
  const S = Math.min(660, innerHeight - 150, innerWidth - 60), dpr = Math.min(2, devicePixelRatio || 1), MX = (Math.min(...ISLANDS.map((I) => I.x - I.r)) + Math.max(...ISLANDS.map((I) => I.x + I.r))) / 2, MZ = (Math.min(...ISLANDS.map((I) => I.z - I.r)) + Math.max(...ISLANDS.map((I) => I.z + I.r))) / 2, span = Math.max(...ISLANDS.map((I) => Math.max(Math.abs(I.x - MX), Math.abs(I.z - MZ)) + I.r)), k = (S / 2 - 18) / span;
  const px = (wx, wz) => [S / 2 + (wx - MX) * k, S / 2 + (wz - MZ) * k];
  // ghim: khu chính (to) + địa điểm phụ (nhỏ, bỏ cái nằm quá sát một khu chính); tên chỉ hiện khi rê chuột
  const zp = Object.entries(ZONES).map(([id, z]) => ({ id, name: SHORT[id] || z.name, icon: z.icon, x: z.pos[0], z: z.pos[1], c: z.color || '#3b82f6' }));
  const ex = W.labels.filter((l) => !ZONES[l.id] && !zp.some((q) => Math.hypot(q.x - l.pos.x, q.z - l.pos.z) < 6)).map((l) => ({ name: l.text, icon: l.icon, x: l.pos.x, z: l.pos.z }));
  const pin = (p, cls, data) => { const [x, y] = px(p.x, p.z); return `<button class="mpin ${cls}" ${data} style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${p.c || '#7a8f5c'}"><i>${p.icon}</i><span>${esc(p.name)}</span></button>`; };
  const [mx, my] = px(P.pos.x, P.pos.z);
  o.innerHTML = `<div class="pane mapp"><div class="mh"><h2>🗺️ Bản đồ IT Island</h2><span class="muted">Rê chuột vào biểu tượng để xem tên · bấm để tự đi tới · phím <kbd>M</kbd></span><button class="btn sm ghost" id="mapX">Đóng</button></div>
    <div class="mwrap" style="width:${S}px;height:${S}px"><canvas id="bigMap" width="${Math.round(S * dpr)}" height="${Math.round(S * dpr)}" style="width:${S}px;height:${S}px"></canvas>
      <div class="mpins">${ex.map((p) => pin(p, 'sm', `data-wx="${p.x}" data-wz="${p.z}"`)).join('')}${zp.map((p) => pin(p, '', `data-z="${p.id}"`)).join('')}
        ${social.list().map((p) => `<button class="mpin fr" style="left:${px(p.x, p.z)[0]}px;top:${px(p.x, p.z)[1]}px"><i></i><span>${esc(p.n)}</span></button>`).join('')}
        <div class="mpin me" style="left:${mx}px;top:${my}px"><i></i><span>Em đang ở đây</span></div></div>
      <div class="mcomp"><b>B</b></div></div>
    <div class="mleg">${zp.map((p) => `<button data-z="${p.id}">${p.icon} ${esc(p.name)}</button>`).join('')}</div></div>`;
  const g = $('#bigMap').getContext('2d'); g.scale(dpr, dpr);
  // biển: chuyển màu sâu dần ra ngoài + vệt sóng
  const sea = g.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.75); sea.addColorStop(0, '#4fc0ea'); sea.addColorStop(1, '#1f78b8'); g.fillStyle = sea; g.fillRect(0, 0, S, S);
  let sd = 11; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.4; g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = rr() * S, y = rr() * S, w = 6 + rr() * 10; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y); g.stroke(); }
  g.save(); g.translate(S / 2 - MX * k, S / 2 - MZ * k);
  // nước nông quanh đảo + bóng đổ, rồi viền cát
  for (const I of ISLANDS) { const gr = g.createRadialGradient(I.x * k, I.z * k, I.r * k, I.x * k, I.z * k, (I.r + 12) * k); gr.addColorStop(0, 'rgba(170,240,255,.85)'); gr.addColorStop(1, 'rgba(170,240,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(I.x * k, I.z * k, (I.r + 12) * k, 0, 7); g.fill(); }
  g.shadowColor = 'rgba(10,50,80,.45)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = '#f0dfae'; for (const I of ISLANDS) { g.beginPath(); g.arc(I.x * k, I.z * k, (I.r + 1.8) * k, 0, 7); g.fill(); }
  g.shadowColor = 'transparent';
  drawZonesOn(g, k); g.restore();
  // viền tối nhẹ ở mép cho có chiều sâu
  const vg = g.createRadialGradient(S / 2, S / 2, S * 0.45, S / 2, S / 2, S * 0.72); vg.addColorStop(0, 'rgba(0,30,60,0)'); vg.addColorStop(1, 'rgba(0,30,60,.28)'); g.fillStyle = vg; g.fillRect(0, 0, S, S);
  const close = () => { o.hidden = true; };
  $('#mapX').onclick = close; o.onclick = (e) => { if (e.target === o) close(); };
  o.querySelectorAll('[data-z]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); close(); goTo(b.dataset.z); }));
  o.querySelectorAll('[data-wx]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); close(); walkTo(+b.dataset.wx, +b.dataset.wz, null); }));
  // rê vào tên ở chú giải → ghim tương ứng sáng lên
  o.querySelectorAll('.mleg [data-z]').forEach((b) => { const p = o.querySelector(`.mpins [data-z="${b.dataset.z}"]`); b.onmouseenter = () => p && p.classList.add('hl'); b.onmouseleave = () => p && p.classList.remove('hl'); });
  $('#bigMap').onclick = (e) => { const r = e.target.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width * S - S / 2) / k + MX, z = ((e.clientY - r.top) / r.height * S - S / 2) / k + MZ; close(); walkTo(x, z, null); };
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
  const st = window.THLXP && me ? THLXP.state() : null, ICO = { learn: 'book', arena: 'swords', skill: 'star', island: 'leaf' }, GO = { ic3: 'study', island: null };
  const q = (st ? st.quests : []).map((x) => ({ ic: ICO[x.group] || 'star', t: `${x.ic} ${x.t}`, s: x.done ? `Đã xong ✓ · +${x.xp} XP` : `${x.have}/${x.need} · thưởng +${x.xp} XP${x.group === 'skill' ? ' · ngoài Đảo' : ''}`, p: x.have / x.need, go: x.go === 'ic3' ? 'study' : x.task === 'arena' ? 'arena' : x.task === 'farm' ? 'farm' : null, out: x.group === 'skill' ? x.go : null, done: x.done }));
  const el = $('#hudQuest'); el.className = 'hud hud-quest card2' + (questMin ? ' min' : '');
  const nr = quests ? quests.ready() : 0;
  const nd = q.filter((x) => x.done).length;
  el.innerHTML = `<button class="qbookbtn" id="qBook">${ico('scroll', 18)} Sổ nhiệm vụ${nr ? `<span>${nr}</span>` : ''}</button><h4>NHIỆM VỤ HÔM NAY · ${nd}/${q.length} <button id="qMin">${questMin ? 'Mở' : 'Thu gọn'}</button></h4>${st && !st.bonus ? `<div class="qbonus">🎁 Xong cả ${q.length} nhiệm vụ: +${THLXP.BONUS} XP</div>` : st ? '<div class="qbonus ok">🎁 Đã nhận thưởng cả ngày!</div>' : ''}<div class="qlist">${q.map((x) => `<div class="q ${x.done ? 'done' : ''}" ${x.go ? `data-go="${x.go}"` : x.out ? `data-out="${x.out}"` : ''}><i>${ico(x.ic, 20)}</i><span style="flex:1"><b>${esc(x.t)}</b><small>${esc(x.s)}</small><div class="bar"><u style="width:${x.p * 100}%"></u></div></span></div>`).join('')}</div>`;
  $('#qMin').onclick = (e) => { e.stopPropagation(); questMin = !questMin; drawQuest(); };
  $('#qBook').onclick = (e) => { e.stopPropagation(); quests && quests.open(); };
  el.querySelectorAll('.q[data-go]').forEach((x) => (x.onclick = () => goTo(x.dataset.go)));
  el.querySelectorAll('.q[data-out]').forEach((x) => (x.onclick = () => { toast('🚪 Nhiệm vụ này làm ở phòng học bên ngoài Đảo – đang mở…'); setTimeout(() => (location.href = THLXP.link(x.dataset.out, 2)), 600); }));
}
// Mất mạng khi đang trên Đảo: khoá di chuyển, thử nối lại 30 giây, không được thì về màn hình chính
const NET_GRACE = 30;
let netLost = 0, netBusy = false;
async function netWatch() {
  if (!api || !api.net || netBusy || !me) return; netBusy = true;
  const n = await api.net().catch(() => ({ mode: 'offline' })); netBusy = false;
  const ov = $('#netOv') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'netOv', className: 'net-ov', hidden: true }));
  if (n.mode !== 'offline') { if (netLost) { const w = api.accWho ? await api.accWho().catch(() => ({})) : { u: meKey }; if (w.u !== meKey) { location.reload(); return; } netLost = 0; ov.hidden = true; P.lock = false; toast('✅ Đã kết nối lại'); } return; } // nối lại: xác thực lại phiên, sai thì về màn đăng nhập
  if (!netLost) netLost = Date.now();
  const left = Math.max(0, NET_GRACE - Math.round((Date.now() - netLost) / 1000)); P.lock = true;
  ov.hidden = false; ov.innerHTML = `<div class="pane"><div class="spin"></div><h3>Đang kết nối lại…</h3><p>Mất kết nối tới máy giáo viên / Internet. Còn <b>${left}</b> giây.</p><p class="muted">Tiến độ đã lưu trên máy em; phần thưởng chỉ được cộng khi máy chủ xác nhận.</p></div>`;
  if (!left) { try { sessionStorage.setItem('thl.offmsg', 'IT Island yêu cầu kết nối mạng. Bạn vẫn có thể sử dụng các phòng thực hành và nội dung học tập ngoại tuyến.'); } catch {} location.href = '../../index.html'; }
}
async function drawNet() {
  const el = $('#hudNet'); if (!api) { el.innerHTML = '<i></i>Một máy'; return; }
  const s = await api.status(); const v = social.via, n = social.count;
  el.className = 'chip' + (s.connected || v === 'internet' || v === 'lan' ? ' on' : '');
  el.innerHTML = `<i></i>${v === 'lan' ? (s.connected ? `Phòng máy · ${n} bạn trên đảo` : `Cùng wifi · ${n} bạn trên đảo`) : v === 'internet' ? `Internet · ${n} bạn trên đảo` : s.connected ? 'Đã nối máy giáo viên' : 'Chơi một mình'}`;
}
function drawActs() {
  const L = player ? player.userData.L : DEFAULT;
  $('#hudActs').innerHTML = `<button id="actBag" title="Túi đồ (G)"><i>${ico('bag')}</i><span>Túi đồ</span><b class="n"></b></button>
    <button id="actEmo" title="Biểu cảm (1-6)"><i>${ico('smile')}</i><span>Biểu cảm</span></button>
    <button id="actChat" title="Nói (C)"><i>${ico('chat')}</i><span>Nói</span></button>
    <button id="actHi5" title="Đập tay (F)"><i>${ico('hand')}</i><span>Đập tay</span></button>
    <button id="actRide" class="${riding ? 'on' : ''}" title="Lên / xuống xe (V)"><i>${ico('bike')}</i><span>${riding ? 'Xuống xe' : 'Lên xe'}</span></button>
    <button id="actHome" title="Nhà của em"><i>${ico('house')}</i><span>Nhà</span></button>
    <button id="actPet" title="Thú cưng"><i>${ico('paw')}</i><span>Thú cưng</span></button>
    <button id="actMap" title="Bản đồ (M)"><i>${ico('map')}</i><span>Bản đồ</span></button>${secret && secret.unlocked() ? `<button id="actFw" title="Bắn pháo hoa (buổi tối)"><i>${ico('spark')}</i><span>Pháo hoa</span></button>` : ''}
    <button id="actSnap" title="Chụp ảnh selfie"><i>${ico('camera')}</i><span>Chụp ảnh</span></button>`;
  $('#actBag').onclick = openBag; $('#actEmo').onclick = () => openPop('emote'); $('#actChat').onclick = () => openPop('chat'); $('#actHi5').onclick = highFive; $('#actRide').onclick = () => toggleRide(); $('#actMap').onclick = openMap; $('#actPet').onclick = () => pets && pets.openPanel(); if ($('#actFw')) $('#actFw').onclick = () => secret.launch(); $('#actHome').onclick = () => goTo('house'); $('#actSnap').onclick = () => openSelfie();
  drawBagBtn();
}
// Pháo hoa: camera lùi ra sau lưng nhân vật, hạ thấp và ngước lên bầu trời; hết màn bắn thì trượt về góc cũ
function fov(f, k) { camera.fov += (f - camera.fov) * k; camera.updateProjectionMatrix(); }
function fwCam(dt) {
  const k = 1 - Math.exp(-dt * 1.8), ang = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  fwView.t += dt; if (!fwView.back && (fwView.t > 12 || snap)) { fwView.back = fwView.t; cam.focus = null; document.body.classList.remove('fwview'); P.lock = false; }
  if (fwView.back) { const S = fwView.save; fov(32, k); cam.yaw = ang(cam.yaw, S.yaw); cam.pitch += (S.pitch - cam.pitch) * k; cam.dist += (S.dist - cam.dist) * k; if (fwView.t - fwView.back > 2.2 || snap) { Object.assign(cam, S); fov(32, 1); fwView = null; } return; }
  document.body.classList.add('fwview');
  const dx = fwView.x - P.pos.x, dz = fwView.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
  P.face = Math.atan2(dx, dz); player.rotation.y = P.face;
  // máy quay thấp sau lưng (cách 6 m, cao 1.7 m), ống kính rộng 55°, ngước 18° → thấy vai nhân vật và cả bầu trời
  cam.focus = new THREE.Vector3(P.pos.x + (dx / d) * 10, P.ground + 5.3, P.pos.z + (dz / d) * 10);
  cam.yaw = ang(cam.yaw, P.face + Math.PI); cam.pitch += (-0.314 - cam.pitch) * k; cam.dist += (16.8 - cam.dist) * k; fov(55, k);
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
        g.fillText(`${me ? me.name : ''} · IT Island`, pad + 6, H0 + pad + 72); g.textAlign = 'right'; g.font = '600 32px system-ui'; g.fillStyle = frame === 'star' ? '#cfd8ff' : '#6e6e73'; g.fillText(date, c.width - pad - 6, H0 + pad + 70);
      } else { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 30px system-ui'; g.textAlign = 'right'; g.fillText(`📸 IT Island · ${date}`, c.width - 20, c.height - 22); }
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
const soundIcon = () => ($('#bSound').innerHTML = ico(audio.cfg.on ? 'sound' : 'mute', 20));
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
      <p class="muted np">Đang phát: <b id="sNow">${audio.playing ? TRACKS[audio.playing].name : '—'}</b> · nhạc IT Island tự soạn và nhạc cổ điển đã hết bản quyền (Beethoven, Mozart, Pachelbel, Grieg)</p>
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
function drawSky() { const l = sky.label(); const el = $('#hudSky'); if (el) el.innerHTML = `<i>${ico(W.fireLight > 0.45 ? 'moon' : 'sun', 17)}</i><b>${l.clock}</b><span>${l.phase} · ${l.weather}</span>`; }
$('#bHelp').onclick = () => help();
$('#hudSky').onclick = () => openSettings();
function help() {
  modal(`<div class="big">🗺️</div><h2>Cách chơi</h2><div class="helpg">
    <div><b>🚶 Đi lại</b><span><kbd>W A S D</kbd> / mũi tên · <b>bấm chuột</b> xuống đất · giữ <kbd>Shift</kbd> chạy nhanh</span></div>
    <div><b>🦘 Nhảy, bay</b><span><kbd>Space</kbd> · có <b>cánh</b>: bấm thêm để vỗ cánh bay lên (cánh hiếm vỗ được 6 lần), giữ để lượn · có <b>ba lô phản lực</b>: giữ để bay</span></div>
    <div><b>🚗 Đi xe</b><span>Trạm xe có ô tô và xe máy dựng từ mô hình thật: xe cổ 1930, Pontiac GTO, BMW M6, Mustang GT, Tesla Roadster, Mustang 1969, Shelby GT500, siêu xe mui trần, xe ý tưởng; Honda PCX, Yamaha Aerox, mô tô cổ BMW R12 (mở khoá theo cấp) · <b>giữ</b> <kbd>V</kbd> hoặc nút 🚲 để lên / xuống xe</span></div>
    <div><b>🎥 Góc nhìn</b><span>kéo chuột hoặc <kbd>Q</kbd> / <kbd>R</kbd> · lăn chuột để phóng to</span></div>
    <div><b>✋ Tương tác</b><span>đến gần rồi bấm <kbd>E</kbd> · <kbd>M</kbd> bản đồ · các nút ở thanh dưới: túi đồ, biểu cảm, nói, đập tay, 📸 chụp ảnh</span></div>
    <div><b>👫 Với bạn bè</b><span>bấm nút Biểu cảm, Nói, Đập tay ở thanh dưới (bật phím tắt để dùng <kbd>1</kbd>–<kbd>6</kbd>, <kbd>C</kbd>, <kbd>F</kbd>) · tặng rau trong Túi đồ · bấm <kbd>E</kbd> cạnh bạn NPC để trò chuyện</span></div>
    <div><b>🎣 Vui chơi</b><span>ngồi ghế, xích đu, bập bênh, cầu trượt · câu cá ở ao vịt & cầu cảng · nhặt vỏ sò · đá bóng ở Sân bóng · chơi đàn trên Sân khấu · lửa trại bãi biển</span></div>
    <div><b>🌈 Bầu trời & biển</b><span>⚙️ Cài đặt → <b>Xem mặt trời mọc / lặn</b> (tua nhanh) · trời <b>Cầu vồng</b> · ra bãi biển phía tây ngắm <b>cá heo</b>, ngoài khơi có <b>cá voi</b> phun nước · 🤫 nghe nói có một <b>nhiệm vụ bí mật</b>…</span></div>
    <div><b>📶 Gặp bạn cùng lớp</b><span>các máy dùng chung wifi tự thấy nhau (cùng tên lớp). Có máy giáo viên thì nối vào máy giáo viên; không có thì máy mở Đảo đầu tiên tự làm máy chủ. Lần đầu máy hỏi quyền mạng → chọn <b>Cho phép</b>.</span></div>
    <div><b>🏫 Đảo Học đường</b><span>qua cầu ở phía Đông Bắc · <b>Trường THCS</b> trệt + 3 lầu, lên lầu bằng cầu thang ở hai đầu nhà · nói chuyện với các bạn học sinh (<kbd>E</kbd>) · <b>Phòng tin học</b> 48 máy: ngồi vào máy để chơi game pixel (cần 1 bài kiểm tra IC3 ≥ 850 điểm trong ngày), góc lắp ráp PC · <b>Nhà thi đấu</b>, <b>sân bóng rổ</b> (ném rổ bằng <kbd>E</kbd>/<kbd>Space</kbd>), <b>sân bóng đá</b> có khán đài</span></div>
    <div><b>🌦️ Bầu trời</b><span>ngày đêm theo giờ thật, thời tiết đổi mỗi 2 giờ · bấm ô giờ ở trên cùng để đổi nhạc, giờ, thời tiết</span></div>
    <div><b>📜 Mô hình 3D</b><span>Thú cưng: Quaternius, Vuena (CC0) · Xe ô tô & xe máy: vicent091036, Eric Chadwick/Khronos, metarex.4d, IsaacOldton, vecarz, Jiaxing, DevanirGrau, Pojan, Lukáš Eršil (CC BY 4.0); tyrant monkey, thecali, piopis (CC0) – chi tiết trong models/CREDITS.txt</span></div>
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
  const recent = Object.entries(profiles).filter(([k, p]) => p.u === k).sort((a, b) => (b[1].lastLogin || 0) - (a[1].lastLogin || 0)).slice(0, 6);
  const L = looks();
  const o = $('#ovLogin'); o.hidden = false;
  o.innerHTML = `<div class="pane login2 login3"><div class="lg-logo">🏝️</div><h1>IT Island</h1><p class="muted" style="margin:0 0 6px">Đăng nhập bằng tài khoản thầy cô đã cấp cho em.</p>
    <label>Tên đăng nhập</label><input class="field" id="lgUser" placeholder="Ví dụ: 26alnvhung" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false">
    <label>Mật khẩu</label><div class="lg-pw"><input class="field" id="lgPass" type="password" placeholder="••••••" maxlength="40"><button id="lgEye" title="Hiện mật khẩu">👁️</button></div>
    <div class="lg-err" id="lgErr" hidden></div>
    <button class="btn red" id="lgGo" style="width:100%;margin-top:16px">Vào đảo ›</button>
    ${recent.length ? `<label>Tài khoản đã dùng trên máy này</label><div class="recent">${recent.map(([k, p]) => `<button data-u="${esc(k)}"><span class="pav">${portrait(sanitize(L[k] || DEFAULT), 28)}</span><span><b>${esc(p.name)}</b><small>${k.startsWith('g_') ? 'Google' : esc(k)} · ${esc(p.class)}</small></span></button>`).join('')}</div>` : ''}
    <p class="muted lg-help">Quên mật khẩu? Nhờ thầy cô đặt lại trong phần mềm <b>IT Island Giáo viên</b>.</p></div>`;
  const err = (m) => { const e = $('#lgErr'); e.textContent = m; e.hidden = !m; };
  const go = async () => {
    const u = $('#lgUser').value.trim().toLowerCase(), pw = $('#lgPass').value; if (!u) return err('Hãy nhập tên đăng nhập'); if (!pw) return err('Hãy nhập mật khẩu');
    if (!api || !api.accLogin) return err('Cần mở bằng ứng dụng IT Island');
    const b = $('#lgGo'); b.disabled = true; b.textContent = 'Đang kiểm tra…'; err('');
    const r = await api.accLogin(u, pw).catch((e) => ({ ok: false, msg: e.message }));
    if (r.ok && api.net) { const n = await api.net().catch(() => ({ mode: 'offline' })); if (n.mode === 'offline') { b.disabled = false; b.textContent = 'Vào đảo ›'; err('🔒 IT Island yêu cầu kết nối mạng. Bạn vẫn có thể sử dụng các phòng thực hành và nội dung học tập ngoại tuyến.'); fixNet(); return; } } // Đảo là thế giới trực tuyến: phải chạm được máy GV hoặc Firebase
    b.disabled = false; b.textContent = 'Vào đảo ›'; if (!r.ok) { err('❌ ' + (r.msg || 'Đăng nhập không được')); if (/Chưa kết nối/.test(r.msg || '')) fixNet(); return; }
    enterAs(r);
  };
  // máy học sinh chưa biết máy giáo viên / Internet của trường: cho dán mã kết nối hoặc nhập địa chỉ máy giáo viên
  const fixNet = () => {
    if ($('#lgFix')) return;
    $('#lgErr').insertAdjacentHTML('afterend', `<div class="lg-fix" id="lgFix"><b>Cách khắc phục (chỉ cần làm 1 lần trên máy này):</b>
      <label>① Mã kết nối của trường <small class="muted">(bắt đầu bằng THL1. – thầy cô lấy ở Quản trị › Kết nối Internet; dùng được cả ở nhà)</small></label><textarea class="field" id="lgCode" rows="2" placeholder="THL1.…"></textarea>
      <label>② Hoặc địa chỉ máy giáo viên <small class="muted">(cùng mạng ở trường – xem ở mục Máy chủ lớp trên máy thầy cô)</small></label><input class="field" id="lgHost" placeholder="Ví dụ: 192.168.1.10">
      <button class="btn" id="lgSave" style="width:100%;margin-top:10px">Lưu và đăng nhập lại</button></div>`);
    $('#lgSave').onclick = async () => {
      const code = $('#lgCode').value.trim(), host = $('#lgHost').value.trim(); if (!code && !host) return err('Hãy dán mã kết nối hoặc nhập địa chỉ máy giáo viên');
      if (code) { const r = await api.cloudSet(code).catch((e) => ({ ok: false, msg: e.message })); if (r && r.ok === false) return err('❌ Mã kết nối không đúng: ' + (r.msg || '')); }
      if (host) await api.setHost(host).catch(() => {});
      $('#lgFix').remove(); go();
    };
  };
  // chung cho tài khoản thầy cô cấp và tài khoản Google
  const enterAs = async (r) => {
    const a = r.acc; profiles = store.get('thl.ic3.profiles', {});
    // tiến độ cũ (đăng nhập bằng họ tên + lớp trước đây) chuyển sang tài khoản mới
    if (profiles[a.u] && profiles[keyOf(a.name, a.cls)]) mergeProf(profiles[a.u], profiles[keyOf(a.name, a.cls)]); // từng ôn luyện bằng họ tên + lớp → gộp, không mất XP
    if (!profiles[a.u]) { const old = profiles[keyOf(a.name, a.cls)]; profiles[a.u] = old ? { ...old } : newProfile(a.name, a.cls, a.school); const lk = looks(); if (old && lk[keyOf(a.name, a.cls)] && !lk[a.u]) { lk[a.u] = lk[keyOf(a.name, a.cls)]; store.set('thl.ic3.looks', lk); } }
    meKey = a.u; me = track(profiles[a.u]);
    const remote = await api.accPull(a.u).catch(() => null); // chơi ở máy khác (ở nhà / ở trường) thì lấy tiến độ mới hơn
    if (remote && remote.prof && (remote.prof.xp || 0) > (me.xp || 0)) { me = track(remote.prof); if (remote.look) { const lk = looks(); lk[a.u] = remote.look; store.set('thl.ic3.looks', lk); } }
    if (!a.cls) a.cls = me.class || ''; // tài khoản Google: lớp em tự nhập một lần
    if (!a.cls) { a.cls = await askClass(o, a.name); if (!a.cls) return; me.class = a.cls; }
    Object.assign(me, { u: a.u, name: a.name, class: a.cls, school: a.school || me.school, lastLogin: Date.now() }); saveMe();
    sessionStorage.setItem('thl.ic3.me', meKey); sessionStorage.setItem('thl.ic3.h', r.h);
    o.hidden = true; enter(!looks()[meKey]); pushProf();
  };
  $('#lgGo').onclick = go; $('#lgEye').onclick = () => { const f = $('#lgPass'); f.type = f.type === 'password' ? 'text' : 'password'; };
  o.querySelectorAll('.recent button').forEach((b) => (b.onclick = () => { if (b.dataset.u.startsWith('g_')) return err('Tài khoản Google cũ không còn dùng để vào Đảo – hãy đăng nhập bằng tài khoản thầy cô cấp.'); $('#lgUser').value = b.dataset.u; $('#lgPass').focus(); }));
  o.querySelectorAll('.field').forEach((f) => f.addEventListener('keydown', (e) => e.key === 'Enter' && go()));
  setTimeout(() => $('#lgUser').focus(), 50);
}
// tài khoản Google chưa có lớp: hỏi một lần
function askClass(o, name) {
  return new Promise((res) => {
    o.querySelector('.pane').innerHTML = `<div class="lg-logo">👋</div><h1>Chào ${esc(name)}!</h1><p class="muted">Em học lớp nào? (để vào đúng lớp, gặp các bạn và nhận đề của thầy cô)</p>
      <label>Lớp</label><input class="field" id="lgCls" placeholder="Ví dụ: 7A" maxlength="12"><button class="btn red" id="lgClsGo" style="width:100%;margin-top:16px">Vào đảo ›</button>`;
    const ok = () => { const v = $('#lgCls').value.trim(); if (!v) return $('#lgCls').focus(); res(v); };
    $('#lgClsGo').onclick = ok; $('#lgCls').onkeydown = (e) => { if (e.key === 'Enter') ok(); }; setTimeout(() => $('#lgCls').focus(), 50);
  });
}
// đưa tiến độ lên mạng (nếu thầy cô bật Internet) để về nhà chơi tiếp; 60 giây/lần
async function pushProf() { const h = sessionStorage.getItem('thl.ic3.h'); if (!api || !api.accPush || !me || !me.u || !h) return; api.accPush({ u: me.u, h, prof: me, look: looks()[meKey] || null }).catch(() => {}); }
setInterval(pushProf, 60000);
// nhớ vị trí nhân vật (5 giây/lần và khi đóng app) để lần sau vào lại đứng đúng chỗ cũ
function savePos() { if (!me || !player || !P.pos) return; me.pos = { x: Math.round(P.pos.x * 100) / 100, z: Math.round(P.pos.z * 100) / 100, y: Math.round(Math.max(P.ground || 0, 0) * 100) / 100, f: Math.round(P.face * 100) / 100 }; saveMe(); }
setInterval(savePos, 5000); addEventListener('beforeunload', savePos);
function enter(firstTime) {
  farm.setUser(meKey); garden.setUser(meKey);
  spawnPlayer(); P.pos.set(0, 0, 9); P.face = 0; if (W.buildMyHouse) W.buildMyHouse(meKey, me.name);
  const sp = me.pos; /* vào lại đứng đúng chỗ lần trước thoát */
  if (sp && [sp.x, sp.z, sp.y].every(Number.isFinite) && Math.abs(sp.x) < 600 && Math.abs(sp.z) < 600) { P.pos.set(sp.x, 0, sp.z); P.y = Math.max(0, sp.y); P.face = sp.f || 0; collide(P.pos, 0.55); }
  showHUD(true); drawMe(); drawQuest(); drawActs(); drawNet(); refreshBoard();
  if (firstTime) { saveLook(DEFAULT); setTimeout(() => openCloset(true), 400); }
  else if (!store.get('thl.ic3.helped4', false)) { store.set('thl.ic3.helped4', true); help(); }
  arena.resume();
}

// ======================= KHU ÔN LUYỆN =======================
function openStudy() {
  const f = $('#studyFrame');
  if (!f.src) f.src = '../ic3.html?embed=1';
  else try { saveMe(); f.contentWindow.__ic3 && (f.contentWindow.__ic3.reload ? f.contentWindow.__ic3.reload() : f.contentWindow.__ic3.viewHome()); } catch {}
  $('#ovStudy').hidden = false; $('#prompt').hidden = true; near = null;
}
function closeStudy() { loadMe(); setTimeout(() => drawQuest(), 0);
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
  // mỗi lượt gõ hợp lệ (≥5 từ, chính xác ≥50%) được XP: nhanh + chính xác thì nhiều hơn, phá kỷ lục +5 (giới hạn XP gõ phím mỗi ngày nằm trong xp.js)
  if (s.total >= 5 && s.acc >= 50) {
    const x = Math.round(6 + (Math.min(s.wpm, 60) / 4) * (s.acc / 100)) + (rec ? 5 : 0), g = gainXP('typing', x, 'Luyện gõ phím');
    if (window.THLXP && me) { THLXP.bump('typing', 1, me); saveMe(); drawQuest(); }
    toast(g > 0 ? `⌨️ +${g} XP luyện gõ phím!` : '⌨️ Hôm nay em đã nhận đủ XP gõ phím – vẫn luyện tiếp để phá kỷ lục nhé!');
  } else toast('Gõ ít nhất 5 từ và đúng từ 50% để nhận XP nhé!');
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
const TABS = [['hair', '💇 Tóc', ['hair', 'hairColor']], ['face', '😊 Mặt & da', ['face', 'skin']], ['top', '👕 Áo', ['top', 'topColor', 'print']], ['bottom', '👖 Quần & giày', ['bottom', 'bottomColor', 'shoes', 'shoeColor']], ['hat', '🧢 Mũ', ['hat', 'hatColor']], ['acc', '🕶️ Phụ kiện', ['acc', 'badge']], ['hand', '✋ Cầm tay', ['hand']], ['back', '🪽 Cánh & lưng', ['back', 'backColor']], ['aura', '✨ Hiệu ứng', ['aura', 'auraColor']], ['ride', '🚲 Xe', ['ride', 'rideColor']]];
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
  const rebuild = () => { if (closet.av) { sc.remove(closet.av); disposeAvatar(closet.av); } closet.av = makeAvatar(closet.L, { name: me.name, cls: me.class, school: me.school }); closet.av.userData.pose = closet.pose || 'idle'; if (closet.rideOn) setRiding(closet.av, true); sc.add(closet.av); };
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
  addXP(x) { gainXP('arena', Math.max(15, x || 0), 'Trận Đấu trường'); },
  done() { markDaily('arena'); },
  // (XP của trận do addXP bên trên cộng qua gainXP)
  arenaWin(title, n) { loadMe(); (me.arenaWins = me.arenaWins || []).push({ name: title || 'Đấu trường', n, t: Date.now() }); saveMe(); toast('🥇 Hạng nhất Đấu trường! Bằng khen đã được treo trong Nhà của em.', 5000); },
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
  if (season) want = season.want(want);
  const fd = Math.min(99, ...(W.fires || [W.fire]).filter((f) => f && (!f.night || st.night > 0.15)).map((f) => Math.hypot(x - f.x, z - f.z)));
  const animals = farm.animals().filter((a) => Math.abs(a.pos.x - x) < 34 && Math.abs(a.pos.z - z) < 34);
  const groundType = x < -60 && r > ISLAND_R - 27 ? 'sand' : Math.abs(r - ROAD_R) < 2.7 ? 'road' : 'grass';
  audio.setListener(x, z, cam.yaw);
  audio.update(dt, {
    want, rain: st.rain, wind: 0.3 + st.storm, shore: Math.max(Math.min(1, Math.max(0, 1 - Math.max(...W.islands.map((I) => I.r - Math.hypot(x - I.x, z - I.z))) / 16)), x < -55 ? 0.8 : 0, onBridge(x, z) ? 1 : 0), fount: Math.max(0, 1 - r / 14), fire: Math.max(0, 1 - fd / 14) * (0.4 + st.night * 0.6),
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
  const max = Math.min(devicePixelRatio, LOW ? 1 : 1.5);
  if (ms > 24 && Q.pr > 0.75) { Q.pr = Math.max(0.75, Q.pr - 0.25); applyQuality(); Q.cool = 3; Q.drops++; }
  else if (ms > 24 && (Q.det ?? 1) > 0.25) { Q.det = Math.max(0.25, (Q.det ?? 1) - 0.25); garden.detail(Q.det); Q.cool = 3; } // độ phân giải đã thấp nhất mà vẫn giật → vẽ bớt cỏ/hoa/cánh hoa
  else if (ms < 13 && Q.pr < max && Q.drops < 2) { /* đã phải hạ 2 lần thì giữ nguyên, khỏi lên xuống liên tục gây giật */ Q.pr = Math.min(max, Q.pr + 0.25); applyQuality(); Q.cool = 6; }
}
// đổi vật liệu PBR (MeshStandard) sang Lambert rẻ hơn nhiều; dùng chung đối tượng màu nên code đổi màu về sau vẫn có tác dụng
let liteAt = -1e9; const LITE = new Map(), LKEEP = ['opacity', 'emissiveIntensity', 'map', 'emissiveMap', 'transparent', 'visible', 'alphaTest'];
function liteOf(m) {
  if (!m || !m.isMeshStandardMaterial || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return m;
  let l = LITE.get(m); if (l) return l;
  l = new THREE.MeshLambertMaterial({ map: m.map, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, depthWrite: m.depthWrite, fog: m.fog, flatShading: m.flatShading });
  l.color = m.color; l.emissive = m.emissive; l.name = m.name; LITE.set(m, l);
  for (const k of LKEEP) { let v = m[k]; Object.defineProperty(m, k, { get: () => v, set: (x) => { v = x; l[k] = x; }, configurable: true }); }
  const nu = Object.getOwnPropertyDescriptor(THREE.Material.prototype, 'needsUpdate'); if (nu && nu.set) Object.defineProperty(m, 'needsUpdate', { set: (x) => { nu.set.call(m, x); l.needsUpdate = x; }, configurable: true });
  return l;
}
function liteMats(root) { root.traverse((o) => { if (!o.isMesh || !o.material) return; o.material = Array.isArray(o.material) ? o.material.map(liteOf) : liteOf(o.material); }); }
// F3: bảng đo hiệu năng (khung/giây, thời gian vẽ, số lần vẽ, tam giác, bộ nhớ đồ hoạ) – để biết máy yếu nặng ở đâu
const PF = { n: 0, t0: 0, ms: 0, fps: 0, rms: 0, el: null };
function perfTick(now, rms) {
  PF.n++; PF.rms += rms; if (now - PF.t0 < 1000) return;
  const i = renderer.info; PF.fps = Math.round((PF.n * 1000) / (now - PF.t0)); PF.ms = +(PF.rms / PF.n).toFixed(1);
  PF.last = { fps: PF.fps, renderMs: PF.ms, calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, prog: (i.programs || []).length, pr: +renderer.getPixelRatio().toFixed(2), shadow: renderer.shadowMap.enabled, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
  PF.n = 0; PF.rms = 0; PF.t0 = now;
  if (PF.el) { const L = PF.last; PF.el.textContent = `${L.fps} khung/s · vẽ ${L.renderMs} ms\n${L.calls} lần vẽ · ${(L.tris / 1000).toFixed(0)}k tam giác\n${L.geo} hình · ${L.tex} ảnh · ${L.prog} shader\nđộ nét ${L.pr} · bóng ${L.shadow ? 'bật' : 'tắt'}${L.heapMB ? ' · ' + L.heapMB + ' MB' : ''}`; }
}
globalThis.__perf = () => PF.last;
addEventListener('keydown', (e) => { if (e.code !== 'F3') return; e.preventDefault(); if (PF.el) { PF.el.remove(); PF.el = null; return; } PF.el = document.createElement('pre'); PF.el.id = 'perfBox'; document.body.appendChild(PF.el); });
const OVS = { study: $('#ovStudy'), frame: $('#ovFrame'), modal: $('#ovModal'), map: $('#ovMap'), login: $('#ovLogin') }; let lastDraw = 0, shadowN = 0; renderer.shadowMap.autoUpdate = false;
let miniT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (TINY && now - last < 30) return; /* giới hạn ~30 khung/giây: máy yếu đỡ nóng, đều hơn */
  if (TINY && now - liteAt > 2000) { liteAt = now; liteMats(scene); }
  tuneQuality(Math.min(0.25, (now - last) / 1000));
  const dt = Math.min(0.1, (now - last) / 1000); last = now; T += dt; auraClock.value = T; /* máy yếu (<20 khung/giây) vẫn đi đúng tốc độ, không bị "chậm như quay chậm" */
  const skySt = sky.update(dt, T, cam.look); W.fireLight = skySt.night;
  const nightUI = skySt.night > 0.45; if (nightUI !== document.body.classList.contains('night')) document.body.classList.toggle('night', nightUI);
  if (me && player) {
    step(dt); acts.update(dt, T); if (acts.busy()) { player.position.set(P.pos.x, P.y, P.pos.z); player.rotation.y = P.face; } animate(player, dt); updateNear();
    W.ppos = P.pos; updateAudio(dt, skySt); if (season) { skySt.cx = cam.look.x; skySt.cz = cam.look.z; skySt.pr = renderer.getPixelRatio(); season.update(dt, T, skySt, P.pos); } /* tuyết cuộn quanh điểm nhìn, toạ độ thế giới */ setRideDay(skySt.day);
    arena.update(dt); social.setVisible(!arena.active()); social.update(dt); if (npcs) npcs.update(dt, T, { hide: arena.active() }); if (sea) sea.update(dt, T); if (secret) secret.update(dt); if (quests) quests.update(dt); if (modes) modes.update(dt); if (pets) { if (!petsReady) { petsReady = true; pets.sync(); } pets.update(dt); }
    if (snap) selfieCam();
    if (fwView) fwCam(dt);
    const tgt = cam.focus || player.position;
    cam.look.lerp(new THREE.Vector3(tgt.x, cam.focus ? 1.6 + (cam.focus.y || 0) : 1.6 + P.ground + Math.max(0, P.y - P.ground) * 0.6, tgt.z), 1 - Math.exp(-dt * (cam.focus && cam.focus.fast ? 3 : 7)));
    const cd = cam.dist * (riding ? 1.12 : 1), cp = Math.cos(cam.pitch);
    camera.position.set(cam.look.x + Math.sin(cam.yaw) * cp * cd, cam.look.y + Math.sin(cam.pitch) * cd, cam.look.z + Math.cos(cam.yaw) * cp * cd);
    camera.lookAt(cam.look);
    sun.position.set(cam.look.x + 18, 34, cam.look.z + 12); sun.target.position.set(cam.look.x, 0, cam.look.z);
    miniT -= dt; if (miniT <= 0) { miniT = 0.1; drawMini(); } /* bản đồ nhỏ 10 lần/giây là đủ, khỏi vẽ lại cả đảo mỗi khung hình */ drawLabels(); updateRoofs(); pcCamCheck(); updSplash(dt);
    netT += dt; if (netT > 3) { netT = 0; drawNet(); netWatch(); } skyT -= dt; if (skyT <= 0) { skyT = 1; drawSky(); }
  } else { camera.position.set(Math.sin(T * 0.1) * 80, 45, Math.cos(T * 0.1) * 80); camera.lookAt(0, 0, 0); }
  for (const f of W.updaters) f(T);
  farm.update(dt, T); garden.update(dt, T);
  W.mannequins.forEach((m) => animate(m, dt));
  if (mark && mark.visible) { mark.userData.t += dt; mark.scale.setScalar(1 + (mark.userData.t % 1) * 0.8); mark.material.opacity = Math.max(0, 0.9 - (mark.userData.t % 1)); }
  // không vẽ đảo khi bị che kín (màn Ôn luyện, Office, lập trình…); hộp thoại mờ phủ lên thì chỉ vẽ ~12 khung/giây – nhìn không khác, máy đỡ nóng
  const cover = !OVS.study.hidden || !OVS.frame.hidden, dim = !cover && (!OVS.modal.hidden || !OVS.map.hidden || !OVS.login.hidden);
  if (!cover && (!dim || now - lastDraw > 80)) { lastDraw = now; shadowN++; renderer.shadowMap.needsUpdate = shadowN % 2 === 0 || dim; /* bóng tính 30 lần/giây (mắt không phân biệt): đỡ nửa lượt vẽ bóng */ const r0 = performance.now(); renderer.render(scene, camera); perfTick(now, performance.now() - r0); }
  if (garageView) garageView.tick(dt);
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
secret = createSecret({ scene, W, P, store, toast, audio, modal, esc, isNight: () => (W.fireLight || 0) > 0.3, onUnlock: () => drawActs(), onShow: (x, z) => { if (riding) toggleRide(false); P.path = null; P.vel.set(0, 0, 0); P.lock = true; fwView = { t: 0, x, z, save: fwView ? fwView.save : { dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw } }; } });
quests = createQuests({ W, P, getMe: () => me, saveMe, addXP: (x) => { me.xp += x; saveMe(); drawMe(); drawQuest(); }, toast, modal, esc, audio, isNight: () => (W.fireLight || 0) > 0.3 });
// trang trí theo mùa (Giáng sinh, 20/11…): chế độ do admin chọn, mặc định tự động theo ngày
(async () => { const mode = api && api.season ? await api.season().catch(() => 'auto') : 'auto'; season = createSeason(seasonOf(new URLSearchParams(location.search).get('season') || mode), { scene, W, audio, toast, modal, esc, getMe: () => me, addXP: (x) => { me.xp += x; saveMe(); drawMe(); }, say: (t) => player && bubble(player, t) }); if (season) window.__world.season = () => season; })();
modes = createModes({ esc, toast, modal, social, api, getMe: () => (me ? { id: worldId(), name: me.name, class: me.class, wrong: me.wrong } : null), look: () => myLook(), portrait, audio, openTeacher: () => arena.openJoin(),
  addXP: (x) => { gainXP('arena', x, 'Đấu trường'); markDaily('arena'); }, onWin: (t, n) => { loadMe(); (me.arenaWins = me.arenaWins || []).push({ name: t, n, t: Date.now() }); saveMe(); toast('🥇 Chiến thắng! Bằng khen đã được treo trong Nhà của em.', 4500); }, lock: (v) => { P.lock = v; if (v) { P.path = null; P.vel.set(0, 0, 0); } } });
pets = createPets({ scene, W, P, getMe: () => me, saveMe, lv: () => levelInfo(me.xp).lv, toast, esc, modal, audio, tagFor: (av, h) => tagFor(av, h, false), bubble, player: () => player, walkTo });
npcs = createNPCs({ W, nav, P, scene, esc, night: () => W.fireLight || 0, tagFor: (av, h) => tagFor(av, h, false), bubble, balls: () => acts.balls() });
requestAnimationFrame(loop);
setTimeout(() => $('#loading').classList.add('done'), 300);
loadMe();
// mọi đường vào Đảo đi qua một cổng: có mạng thật (LAN/Online) + tài khoản đã xác thực trong lần chạy này
(async () => {
  if (!me) return viewLogin();
  const n = api && api.net ? await api.net().catch(() => ({ mode: 'offline' })) : { mode: 'offline' };
  const w = api && api.accWho ? await api.accWho().catch(() => ({})) : {};
  if (n.mode !== 'offline' && w.u && w.u === meKey) return enter(!looks()[meKey]);
  viewLogin(); if (n.mode === 'offline') { const e = $('#lgErr'); if (e) { e.textContent = '🔒 IT Island yêu cầu kết nối mạng. Bạn vẫn có thể sử dụng các phòng thực hành và nội dung học tập ngoại tuyến.'; e.hidden = false; } }
  else if ($('#lgUser')) { $('#lgUser').value = meKey.startsWith('g_') ? '' : meKey; $('#lgPass') && $('#lgPass').focus(); } // phiên cũ chưa xác thực lại: nhập lại mật khẩu
})();
window.__openGarage = () => openGarage();
window.__world = { _W: W, garden, pets: () => pets, modes: () => modes, hAt: (x, z) => W.hAt(x, z), river: () => W.river, occD: (x, z) => W.occD(x, z), THREE_V: THREE.Vector3, navUp, npcs: () => npcs, secret: () => secret, sea: () => sea, renderer, sky, audio, acts, get me() { return me; }, P, cam, W, act, goTo, walkTo, arena, openCloset, scene, farm, social, nav, emote, toggleRide, openMap, openGarage, get player() { return player; }, get riding() { return riding; } };
