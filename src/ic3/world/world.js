// IT Island – thế giới 3D cho học sinh: đi lại (đi bộ, xe), Khu ôn luyện, Tủ đồ, Đấu trường, Bảng vàng,
// Nông trại, Chuồng thú, Trạm xe, Sân khấu… và gặp các bạn cùng lớp.
import { LOW, TINY, BARE, WEAK, TOUCH } from './lowfx.js';
import { LIGHT2, onIsland, updateLight, bakeLamps, state as LS, grade, PRESETS, setPreset, dev as LD } from './light2.js';
import * as THREE from 'three';
import { LV, LV_TITLE, levelInfo, track, keepXP } from '../levels.js';
import { push } from '../../ui/bag.js';
import { HOMEI, HOME_BRIDGE } from './homeisland.js';
import { buildWorld, ZONES, ISLAND_R, ROAD_R, drawBoard, PENS, ISLANDS, ISLAND2, ISLAND2B, WINGS, BRIDGE, LAB, HALL, COURTS, STADIUM, SCHOOL } from './map.js';
import { fbm } from './terrain.js';
import { setIsleEnv, isleNight, SNOW } from './isle.js';
import { createNPCs } from './npc.js';
import { createSea } from './sea.js';
import { createSecret } from './secret.js';
import { createTurtle } from './turtle.js';
import { screenTex } from './school.js';
import { createPost } from './post.js';
import { LEVELS, rangeOf, touchPr, floorOf, createPace, createGov, createLightPool, stage } from './perf.js';
import { createStream, viewRange } from './stream.js';
import { finishEnv } from './env2.js';
import { CUT } from './envkit.js';
import { createPeople } from './people.js';
import { freeSeat } from './carousel.js';
import { FISH, RARE, logFish, countFish, fishSVG } from './fish.js';
import { createKeys } from './keys.js';
import { VIEWS, nextView, clampPitch, wheel, dirOf, boomLength } from './view.js';
import { WINGS as FLY_BACKS, WING_PRO, makeAvatar, blobOn, animate, CATALOG, DEFAULT, sanitize, unlocked, itemNeed, needText, disposeAvatar, randomLook, setRiding, RIDE_SPEED, auraClock, makeRide, setRideEnv, setRideDay } from './avatar.js';
import { RoomEnvironment } from '../../vendor/three/RoomEnvironment.js';
import { createQuests } from './quests.js';
import { openHome, homeThumb } from './home.js';
import { createPets, makePet, animPet, dropPet, makePuffs } from './pets.js';
import { createPetUI, petThumb } from './petui.js';
import { createVisit } from './visit.js';
import { fixHome } from './home-data.js';
import { pubPets, ACC as PET_ACC } from './pet-data.js';
import { portrait, itemIcon } from './portrait.js';
import { sayCls } from './social.js';
import { ico } from './ci.js';
import { tickRides } from './ridefx.js';
import { createHud, trackOf } from './hud.js';
import { createMap } from './mapui.js';
import { createSettings } from './settings.js';
import { watchOv, topOv, cheer, watchIcons } from './uikit.js';
document.querySelectorAll('[data-ico]').forEach((e) => (e.innerHTML = ico(e.dataset.ico, e.tagName === 'BUTTON' ? 28 : 34)));
import { createArena } from './arena-client.js';
import { createModes } from './modes.js';
import { createTables, GAMES as TABLES } from './tables.js';
import { createPlaces } from './place.js';
import { DESTS } from './dests.js';
import { createRT } from './rt.js';
import { createLobby } from './lobby.js';
import { createPhone, whereIs } from './phone.js';
import { createMini, MINI } from './minigames.js';
import { seasonOf, createSeason } from './seasons.js';
import { createNav, walkable, inSwim, seabed } from './nav.js';
import { createGames, GAMES } from './games.js';
import { createTyping } from './typing.js';
import { createFarm, CROPS, ITEMS, LIKES } from './farm.js';
import { createGarden } from './garden.js';
import { createSocial, CHAT, EMOTES } from './social.js';
import { createAudio, TRACKS } from './audio.js';
import { strideOf, CLASS } from './audio-mix.js';
import { createWallet, coin } from './wallet.js';
import { PRICES, SHOP, GOODS, EMOTE_NAME, priceOf } from './eco-data.js';
import { createVfx, flyXP, reward, caption, uiSounds } from './vfx.js';
import { water2, sky2, S as SEAS } from './sea2.js';
import { bakeMaps, buildSeabed, createFx } from './ocean2.js';
import { createSealife } from './sealife2.js';
import { createSky, PHASES, WEATHER, SHOWS } from './sky.js';
import { createActivities } from './activities.js';
// mô hình glTF thú cưng & xe tải khi cần (makePet / makeRide tự lắp vào sau) – nhẹ RAM cho máy 4 GB

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = window.desktop && window.desktop.ic3;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const toast = (msg, ms) => hud.toast(msg, ms);
window.ldStep(1, 'Đang dựng hòn đảo…');

// ---------- cấp độ (giống phần ôn luyện) ----------

// ---------- hồ sơ học sinh (dùng chung với phần ôn luyện) ----------
let profiles = {}, meKey = null, me = null;
function loadMe() { profiles = store.get('thl.ic3.profiles', {}); meKey = sessionStorage.getItem('thl.ic3.me'); me = meKey && profiles[meKey] ? track(profiles[meKey]) : null; }
function saveMe() { if (!me) return; profiles = store.get('thl.ic3.profiles', {}); profiles[meKey] = keepXP(me, profiles[meKey]); store.set('thl.ic3.profiles', profiles); } // cộng phần XP mới, không đè XP khung Ôn luyện vừa ghi
const looks = () => store.get('thl.ic3.looks', {});
const myLook = () => sanitize(looks()[meKey] || DEFAULT), netLook = () => (me && Array.isArray(me.petTeam) ? { ...myLook(), pt: pubPets(me) } : myLook()); // netLook: phần các bạn khác thấy, kèm thú đang dắt
function saveLook(L) { const all = looks(); all[meKey] = L; store.set('thl.ic3.looks', all); }
let wallet = null; // ví IT Coin, tạo cùng HUD
const stats = () => ({ lv: levelInfo(me.xp).lv, ...farm.stats, badges: me.badges || {}, inv: wallet && wallet.inv });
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
addEventListener('thl-xp', (e) => { if (!me) return; drawMe(); const d = e.detail || {}; if (d.src === 'quest' && d.why) { reward({ icon: 'medal', k: 'Xong nhiệm vụ', t: d.why.replace(/^Xong nhiệm vụ:\s*/, ''), x: `+${d.give} XP`, show: () => { audio.sfx('achieve'); vfx.sparkle(P.pos.x, P.y + 1.6, P.pos.z, 10); } }); } if (d.give) flyXP(d.give, () => audio.sfx('xp')); });

// ======================= KHỞI TẠO 3D =======================
const canvas = $('#cv');
document.body.classList.toggle("lowfx", LOW);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW || !WEAK, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = LOW || TOUCH ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
// ảnh phản chiếu studio cho sơn xe, crôm, kính (chỉ gán vào vật liệu xe, không ảnh hưởng cảnh)
const RIDE_ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; setRideEnv(RIDE_ENV); setIsleEnv(RIDE_ENV);
scene.background = new THREE.Color('#a9dcff'); scene.fog = new THREE.Fog('#a9dcff', 80, 190);
const audio = createAudio(store, { tier: BARE ? 0 : LOW || WEAK ? 1 : 2 }), vfx = createVfx({ scene, tier: BARE ? 0 : LOW ? 1 : 2 }); audio.onCaption(caption); uiSounds(audio);
const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 600);
const hemi = new THREE.HemisphereLight('#ffffff', '#88b36a', 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e0', 1.9); sun.castShadow = true;
sun.shadow.mapSize.setScalar(LOW ? 1024 : TOUCH ? 2048 : 4096); /* applyFx đổi theo mức */ sun.shadow.normalBias = LOW ? 0 : 0.03; Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 130 }); sun.shadow.bias = -0.0006;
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
// iPad, điện thoại vẽ thẳng ra màn hình: card kiểu ô khử răng cưa gần như miễn phí khi vẽ thẳng, còn ảnh HDR nhiều lớp vừa nóng máy vừa từng nháy đen trên Safari
const post = LOW || TOUCH ? null : createPost(renderer, scene, camera); if (LIGHT2) { if (!post) renderer.toneMapping = THREE.CustomToneMapping; sun.shadow.bias = LOW ? -0.0004 : -0.00025; if (LOW) Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26 }); /* bản đồ bóng 1024: thu vùng phủ cho nét hơn thay vì tăng cỡ */ } /* -0,0006 trên tầm 129 m là hở chân gần 8 cm */ const SKY = { night: 0, warm: 0 };
const FX = { ...LEVELS[rangeOf(store.get('thl.ic3.prefs', {}).quality, WEAK, TINY, TOUCH)[0]] }; let gov = null, lamps = null, liteOn = false, shadowsHere = true; // mức đồ hoạ đang chạy (perf.js)
function drawScene(dof = 1) { if (LIGHT2) onIsland(() => drawIsland(dof)); else drawIsland(dof); }
function drawIsland(dof) { if (viewNow() !== 'top') dof = 0; /* xoá phông chỉ hợp góc trên cao */ if (post) post.render(SKY, camera.position.distanceTo(cam.look), dof); else renderer.render(scene, camera); }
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
  player = makeAvatar(myLook(), { name: me.name, cls: me.class, school: me.school }, true); scene.add(player);
  riding = wasRiding && setRiding(player, true);
  tagFor(player, esc(me.name), true);
}
// camera isometric nhìn từ trên cao như MMORPG hành động
const cam = { yaw: Math.PI * 0.25, pitch: 0.98, dist: 48, look: new THREE.Vector3(), focus: null };

// ---------- góc nhìn (view.js): trên cao / thứ ba / thứ nhất ----------
const view = { mode: 'top', pitch: 0.3, d: 7, cur: 7, acc: 0, touched: 0, hid: false };
// các cảnh có camera riêng (đấu trường, ngồi máy tính, chụp ảnh, pháo hoa) giữ như cũ; đang đi xe thì góc thứ nhất tạm nhìn từ sau xe
const viewNow = () => (view.mode === 'top' || cam.focus || cam.save || snap || fwView || arena.active() ? 'top' : view.mode === 'first' && riding ? 'third' : view.mode);
const lens = () => (viewNow() === 'top' ? cam : view);
const unlockMouse = () => { if (document.pointerLockElement) document.exitPointerLock(); };
const near2 = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)); // góc b, viết lại cho gần a nhất
function setView(v, quiet, byWheel) {
  if (!VIEWS[v] || v === view.mode) return; const from = viewNow(); view.mode = v; view.acc = 0; setPref('view', v); glide = null; if (v !== 'first') unlockMouse();
  if (v !== 'top') { view.cur = from === 'top' ? Math.min(cam.dist, 26) : from === 'first' ? 1 : view.cur; view.pitch = v === 'first' ? 0 : 0.3; if (from === 'top') cam.yaw = near2(cam.yaw, P.face + Math.PI); }
  if (!byWheel) { view.d = Math.max(view.d, 7); cam.dist = Math.max(cam.dist, 26); } // vừa lăn vào sát rồi bấm P: trả về khoảng cách thường
  if (me) drawActs(); if (quiet) return;
  toast({ top: '🗺️ Góc nhìn: trên cao', third: '🎥 Góc nhìn thứ ba: kéo chuột để nhìn quanh', first: riding ? '👁️ Góc nhìn thứ nhất dùng khi đi bộ. Đang đi xe thì nhìn từ sau xe' : '👁️ Góc nhìn thứ nhất: bấm vào cảnh để nhìn bằng chuột, Esc để lấy lại chuột' }[v], 3500);
}
function viewCam(dt, vn) { // đặt camera cho góc thứ ba / thứ nhất
  const first = vn === 'first', y = player.position.y + (first ? 2.15 : 2);
  if (first) cam.look.set(player.position.x, y, player.position.z); else { const k = 1 - Math.exp(-dt * 16); cam.look.x += (player.position.x - cam.look.x) * k; cam.look.z += (player.position.z - cam.look.z) * k; cam.look.y += (y - cam.look.y) * k; }
  if (riding && !drag && T - view.touched > 1.2 && Math.hypot(P.vel.x, P.vel.z) > 3 && !down('KeyS', 'ArrowDown')) cam.yaw += (near2(cam.yaw, P.face + Math.PI) - cam.yaw) * (1 - Math.exp(-dt * 2.2)); // lái xe: camera tự quay về sau đuôi
  const d = dirOf(cam.yaw, view.pitch);
  if (first) { camera.position.copy(cam.look); camera.lookAt(cam.look.x - d[0], cam.look.y - d[1], cam.look.z - d[2]); return; }
  const want = view.d * (riding ? 1.35 : 1), len = boomLength(cam.look, d, want, insideHouse() ? [] : W.colliders, baseGround);
  view.cur += (len - view.cur) * (1 - Math.exp(-dt * (len < view.cur ? 18 : 5))); // vướng thì vào nhanh, thoáng thì ra từ từ
  camera.position.set(cam.look.x + d[0] * view.cur, cam.look.y + d[1] * view.cur, cam.look.z + d[2] * view.cur); camera.lookAt(cam.look);
}
const insideHouse = () => [...(W.wings || []), ...(W.roofs || [])].some(({ B }) => P.pos.x > B.x0 && P.pos.x < B.x1 && P.pos.z > B.z0 && P.pos.z < B.z1); // trong nhà tường đã mờ, khỏi né

// ---------- điều khiển ----------
// Phím giữ đọc qua keys.js: chịu được bộ gõ tiếng Việt (Telex) trên Windows và macOS
const keys = createKeys({ press: onPress, release: (c) => { if (c === 'KeyV') clearTimeout(vHold); } });
const down = (...c) => c.some((x) => keys.has(x));
const typing = (e) => e.target.closest && e.target.closest('input,textarea,select,iframe,[contenteditable]');
const overlayOpen = () => [...document.querySelectorAll('.ov')].some((o) => !o.hidden) || arena.blocking();
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
// phím tắt chữ (T, O, B, L, N, G, C, F, H, 1–6) tắt sẵn để khỏi bấm nhầm – bật trong ⚙️ Cài đặt
const prefs = Object.assign({ hotkeys: false, quality: 'auto' }, store.get('thl.ic3.prefs', {}));
const setPref = (k, v) => { prefs[k] = v; store.set('thl.ic3.prefs', prefs); document.body.classList.toggle('hk', prefs.hotkeys); };
document.body.classList.toggle('hk', prefs.hotkeys);
let vHold = null;
const NOKEY = (c) => c === 'Escape' || snap || overlayOpen() || !me;
addEventListener('keydown', (e) => {
  if (e.isComposing && typing(e)) return; const c = e.code; if (typing(e) && !(c === 'Escape' && topOv())) return;
  if (c === 'Escape') { if (hud.esc()) return; if (document.querySelector('.sn-photo')) { document.querySelector('.sn-photo').remove(); return; } if (snap) return closeSelfie(); if (!$('#pop').hidden) { $('#pop').hidden = true; return; } closeOverlays(); return; }
  if (snap) { if (c === 'Space' || c === 'Enter') { e.preventDefault(); shootSelfie(); } return; }
  if (overlayOpen() || !me) return;
  if (MOVE.includes(c) || c === 'Space') e.preventDefault();
  keys.down(e);
});
function onPress(c, { repeat }) {
  if (repeat || NOKEY(c)) return; if (people.key(c)) return;
  switch (c) {
    case 'KeyE': case 'Enter': if (quests && quests.tryVault()) break; if (near) act(near); break;
    case 'KeyM': openMap(); break;
    case 'KeyP': setView(nextView(view.mode)); break;
    case 'KeyQ': case 'KeyR': glideTo((glide ? glide.yaw : cam.yaw) + (c === 'KeyQ' ? -1 : 1) * Math.PI / 8, glide ? glide.pitch : lens().pitch); break;
    case 'Space': if (acts.mode === 'hoop') acts.shoot(); else jump(); break;
    case 'KeyV': clearTimeout(vHold); vHold = setTimeout(() => { if (!keys.has('KeyV')) return; toast(riding ? '🚲 Giữ V thêm chút để xuống xe…' : '🚲 Giữ V thêm chút để lên xe…', 700); vHold = setTimeout(() => { if (keys.has('KeyV')) toggleRide(); }, 450); }, 300); break; // phải GIỮ phím V mới lên/xuống xe
  }
  if (prefs.hotkeys) {
    switch (c) {
      case 'KeyT': goTo('closet'); break; case 'KeyO': goTo('study'); break; case 'KeyB': goTo('arena'); break; case 'KeyL': goTo('board'); break; case 'KeyN': goTo('farm'); break;
      case 'KeyH': help(); break; case 'KeyF': highFive(); break; case 'KeyC': openPop('chat'); break; case 'KeyG': openBag(); break;
    }
    if (/^Digit[1-6]$/.test(c)) emote(EMOTES[+c.slice(5) - 1][0]);
  }
  if (MOVE.includes(c)) { P.target = null; if (mark) mark.visible = false; }
}
addEventListener('keyup', (e) => keys.up(e));
addEventListener('paste', (e) => { if (!typing(e) && !overlayOpen() && me) keys.paste(e.clipboardData && e.clipboardData.getData('text')); }); // UniKey gõ bằng cách dán
addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => keys.clear());
// sau khi đóng một cửa sổ, trả bàn phím về cho trò chơi (tránh phím Space/Enter bấm nhầm nút cũ, hoặc phím bị "kẹt" trong khung ôn luyện)
function refocus(keep) { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); window.focus(); if (!keep) keys.clear(); }
// chỉ khi một cửa sổ vừa ĐÓNG: trước đây gợi ý nhỏ hiện/ẩn lúc đi ngang vật cũng xoá phím đang giữ → nhân vật khựng
let ovWas = false;
watchIcons(document.body); new MutationObserver(() => { watchOv(); const o = overlayOpen(); if (ovWas && !o) refocus(); if (o && !ovWas) unlockMouse(); ovWas = o; }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

let drag = null, glide = null; // glide: góc camera đang trượt tới (chuột gửi không đều nhịp, bám thẳng theo chuột thì giật)
function glideCam(dt) {
  if (!glide) return; const L = lens(); if (glide.L !== L || cam.yaw !== glide.y0 || L.pitch !== glide.p0 || cam.focus || snap || fwView) { glide = null; return; } // chỗ khác vừa đặt lại góc nhìn
  const k = 1 - Math.exp(-dt * 24); cam.yaw += (glide.yaw - cam.yaw) * k; L.pitch += (glide.pitch - L.pitch) * k; glide.y0 = cam.yaw; glide.p0 = L.pitch; view.touched = T;
  if (!drag && Math.abs(glide.yaw - cam.yaw) + Math.abs(glide.pitch - L.pitch) < 1e-3) glide = null;
}
const pickPerson = (x, y, max) => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), camera); return people.pick(r.ray, max); };
const glideTo = (yaw, pitch) => { const L = lens(); glide = { yaw, pitch, y0: cam.yaw, p0: L.pitch, L }; };
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => { refocus(true); /* vừa giữ W vừa xoay camera vẫn đi tiếp */ $('#pop').hidden = true; if (document.pointerLockElement) { const o = !P.lock && !overlayOpen() && me && pickPerson(0, 0, 14); if (o) people.open(o.id); return; }
  drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: lens().pitch, moved: false, btn: e.button }; canvas.setPointerCapture(e.pointerId);
  if (viewNow() === 'first' && e.pointerType === 'mouse') { try { const q = canvas.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch {} } // không khoá được chuột thì vẫn kéo để nhìn như thường
});
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) drag = null; });
document.addEventListener('mousemove', (e) => { if (document.pointerLockElement !== canvas) return; if (viewNow() !== 'first') return unlockMouse(); const g = glide || { yaw: cam.yaw, pitch: view.pitch }; glideTo(g.yaw - e.movementX * 0.0028, clampPitch('first', g.pitch + e.movementY * 0.0026)); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 6) drag.moved = true;
  if (drag.moved && snap) { snap.off = (drag.so ?? (drag.so = snap.off)) - dx * 0.006; snap.h = Math.max(-0.1, Math.min(0.9, (drag.sh ?? (drag.sh = snap.h)) + dy * 0.004)); return; }
  const s = e.pointerType === 'touch' && globalThis.THL_PAD ? THL_PAD.sens : 1; if (drag.moved) glideTo(drag.yaw - dx * 0.006 * s, clampPitch(viewNow(), drag.pitch + dy * 0.004 * s));
});
canvas.addEventListener('pointercancel', () => (drag = null));
canvas.addEventListener('pointerup', (e) => {
  const d = drag; drag = null; if (!d || d.moved || d.btn !== 0 || P.lock || overlayOpen() || !me) return;
  const r = canvas.getBoundingClientRect(); const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const who = !arena.active() && pickPerson(v.x, v.y, viewNow() === 'top' ? 90 : 40); if (who) return people.open(who.id); if (viewNow() === 'first' || people.led()) return;
  const ray = new THREE.Raycaster(); ray.setFromCamera(v, camera);
  const hit = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(P.ground > 1 ? P.ground : 0)), hit) && (viewNow() === 'top' || hit.distanceTo(P.pos) < 45)) walkTo(hit.x, hit.z, null);
});
canvas.addEventListener('wheel', (e) => { if (snap) { snap.dist = Math.max(2.2, Math.min(14, snap.dist + e.deltaY * 0.01)); return; }
  const vn = viewNow(); if (vn === 'top' && view.mode !== 'top') { cam.dist = Math.max(12, Math.min(70, cam.dist + e.deltaY * 0.02)); return; }
  const r = wheel({ view: vn, top: cam.dist, d: view.d, acc: arena.active() || cam.focus || cam.save ? -1e9 : view.acc }, e.deltaY); cam.dist = r.top; view.d = r.d; view.acc = Math.max(0, r.acc); if (r.view !== vn && !(r.view === 'first' && riding)) setView(r.view, false, true);
}, { passive: true });
// gợn nước khi bơi
const splashes = [];
const splashGeo = new THREE.RingGeometry(0.5, 0.62, 24); splashGeo.rotateX(-Math.PI / 2);
function splashAt(x, z, s = 1) { if (fx) { fx.ring(x, z, s * 0.75); if (s > 1) fx.splash(x, z, s * 0.6, 14); return; } let m = splashes.find((q) => !q.visible); if (!m) { if (splashes.length > 12) return; m = new THREE.Mesh(splashGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })); scene.add(m); splashes.push(m); } m.position.set(x, -0.8, z); m.userData = { t: 0, s }; m.visible = true; }
// vệt nước sau người bơi: chỗ 5 của mình, 6–13 của bạn bè
function swimWakes() {
  const me2 = Math.hypot(P.vel.x, P.vel.z); fx.wake(5, P.pos.x, P.pos.z, P.face, 1.7, P.swim && me2 > 0.6 ? 1.2 + me2 * 0.8 : 0); let k = 6;
  for (const o of social.list()) if (k < fx.SLOTS && Math.hypot(o.x, o.z) > ISLAND_R + 4 && W.swim && inSwim(W.swim, o.x, o.z)) fx.wake(k++, o.x, o.z, o.f || 0, 1.7, 2.6); while (k < fx.SLOTS) fx.wake(k++, 0, 0, 0, 0, 0);
}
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
  keys.prune();
  let ix = 0, iz = 0;
  const free = !P.lock && !overlayOpen() && !people.led();
  if (free) { if (down('KeyW', 'ArrowUp')) iz -= 1; if (down('KeyS', 'ArrowDown')) iz += 1; if (down('KeyA', 'ArrowLeft')) ix -= 1; if (down('KeyD', 'ArrowRight')) ix += 1; }
  const pad = globalThis.THL_PAD, joy = free && pad && !ix && !iz && (pad.x || pad.z) ? Math.min(1, Math.hypot(pad.x, pad.z)) : 0; if (joy) { ix = pad.x; iz = pad.z; } // cần ảo trên màn cảm ứng (src/web/touch.js): đẩy nhẹ đi chậm, đẩy hết chạy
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
  const run = down('ShiftLeft', 'ShiftRight') || (joy && pad.run), brake = riding && pad && pad.brake;
  const wasSwim = P.swim; P.swim = inWater();
  if (P.swim && riding) toggleRide(false);
  if (P.swim !== wasSwim) { audio.sfx('splash'); splashAt(P.pos.x, P.pos.z, 2); if (P.swim && !store.get('thl.ic3.swimTip', false)) { store.set('thl.ic3.swimTip', true); toast('🏊 Đang bơi! Đừng bơi quá xa bờ nhé – phao giới hạn ở phía ngoài.', 4000); } }
  const speed = (riding ? (RIDE_SPEED[player.userData.L.ride] || 12) * (run ? 1.15 : 1) : run ? 10.5 : 7.2) * (P.swim ? 0.5 : 1) * (brake ? 0 : joy ? Math.max(0.35, joy) : 1);
  P.vel.lerp(dir.multiplyScalar(speed), 1 - Math.exp(-dt * (brake ? 7 : riding ? 5 : 11)));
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
  const wasOn = P.y <= P.ground + 0.01 && P.vy <= 0; P.ground = groundAt(P.pos.x, P.pos.z, P.y);
  const holdUp = free && keys.has('Space') && !riding;
  let fly = false;
  if (jet && holdUp) { P.vy = Math.min(P.vy + 34 * dt, 6); fly = true; if (P.y > 14) P.vy = Math.min(P.vy, 0); }
  P.vy -= 22 * dt;
  if (wings && holdUp && P.vy < -1.6 && P.y > P.ground + 0.2) { P.vy = -1.6; fly = true; }
  const wasAir = P.y > P.ground + 0.6;
  P.y += P.vy * dt;
  if (wasOn && P.vy <= 0 && P.y > P.ground && P.y - P.ground < 0.5) { P.y = P.ground; P.vy = 0; } // xuống dốc: bám mặt đất, khỏi rơi–chạm–rơi từng chút
  if (P.y <= P.ground) { if (wasAir) { audio.sfx('land'); vfx.ground(surfaceAt(P.pos.x, P.pos.z), P.pos.x, P.ground, P.pos.z, 2); } P.y = P.ground; P.vy = 0; P.flaps = 0; }
  const sp = Math.hypot(P.vel.x, P.vel.z);
  if (sp > 0.3) { const a = Math.atan2(P.vel.x, P.vel.z); let d = a - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * (1 - Math.exp(-dt * (riding ? 6 : 11))); }
  const air = P.y > P.ground + 0.01; P.sy = air || !(Math.abs(P.sy - P.y) < 1.2) ? P.y : P.sy + (P.y - P.sy) * (1 - Math.exp(-dt * 16)); // bậc thang: nâng người lên êm, không giật từng nấc
  if (viewNow() === 'first') P.face = cam.yaw + Math.PI;
  player.position.set(P.pos.x, P.sy + (P.baseY || 0), P.pos.z); player.rotation.y = P.face;
  if (P.swim) { if (!P.emote && (player.userData.pose === 'idle' || player.userData.pose === 'swim')) player.userData.pose = 'swim'; P.splT = (P.splT || 0) - dt; if (sp > 1 && P.splT <= 0) { P.splT = 0.5; splashAt(P.pos.x, P.pos.z, 1); } }
  else if (player.userData.pose === 'swim') player.userData.pose = 'idle';
  const u = player.userData; u.speed = sp / 7.2; u.mps = sp; u.fly = fly || (P.y > P.ground + 0.3 && (wings || jet)); u.groundY = P.ground;
  if (P.emote && (sp > 1 || performance.now() > P.emote.until)) stopEmote();
  if (!P.emote && !arena.active() && u.pose !== 'idle' && !['cheer', 'sad', 'wave', 'swim'].includes(u.pose)) u.pose = 'idle'; // thiếu 'swim' thì dáng bơi bị xoá mỗi khung
}

// ---------- biểu cảm & nói ----------
function emote(pose, ms = 3500, snd = pose) { if (!player || arena.active()) return; P.emote = { pose, until: performance.now() + ms }; player.userData.pose = pose; P.vel.set(0, 0, 0); P.target = null; audio.sfx(snd); $('#pop').hidden = true; }
function stopEmote() { if (P.emote) { P.emote = null; if (player && !arena.active()) player.userData.pose = 'idle'; } }
function say(i) { P.chat = [i, Date.now()]; bubble(player, CHAT[i]); audio.sfx('pop'); $('#pop').hidden = true; }
function openPop(kind) {
  const el = $('#pop');
  if (!el.hidden && el.dataset.kind === kind) { el.hidden = true; return; }
  el.dataset.kind = kind; el.hidden = false;
  if (kind === 'emote') el.innerHTML = `<div class="emo">${EMOTES.map(([p, ic, t], i) => `<button data-e="${p}" title="${t} (phím ${i + 1})"><i>${ic}</i><small>${t}</small><kbd>${i + 1}</kbd></button>`).join('')}${wallet.emotes().map(([p, t]) => `<button data-e="${p}"><i>${iconKey('emote:' + p, 34)}</i><small>${t}</small></button>`).join('')}</div>`;
  else el.innerHTML = `<div class="chat">${CHAT.map((c, i) => `<button data-c="${i}">${esc(c)}</button>`).join('')}</div>`;
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) emote(b.dataset.e, 3500, EMOTE_NAME[b.dataset.e] ? 'pop' : b.dataset.e); else say(+b.dataset.c); refocus(); };
}
// bong bóng lời nói trên đầu
const bubbles = new Map();
function bubble(av, text) { let b = bubbles.get(av); if (!b) { const el = document.createElement('div'); el.className = sayCls(av.userData.L); $('#labels').appendChild(el); b = { el }; bubbles.set(av, b); } b.el.className = sayCls(av.userData.L); b.el.textContent = text; b.until = performance.now() + 4500; }

// ---------- xe ----------
let helmetTip = false;
function toggleRide(force) {
  if (!player || arena.active() || P.lock) return;
  const L = player.userData.L; const on = force ?? !riding;
  if (on && people.led()) { toast('Em đang nắm tay bạn. Buông tay rồi hãy lên xe nhé'); return; }
  if (on && L.ride === 'none') { toast('🚲 Em chưa chọn xe – ghé Trạm xe để chọn nhé!'); goTo('garage'); return; }
  riding = setRiding(player, on); stopEmote(); P.y = Math.max(P.y, P.ground);
  if (riding) { if (['bike', 'scooter', 'pcx', 'aerox', 'r12'].includes(L.ride) && L.hat !== 'helmet' && !helmetTip) { helmetTip = true; setTimeout(() => toast('⛑️ Nhớ đội mũ bảo hiểm khi đi xe nhé! (Tủ đồ → Mũ → Mũ bảo hiểm)', 4200), 600); } }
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
  if (modes && modes.onEvent(ev)) return; if (places && places.onEvent(ev)) return; if (tables && tables.onEvent(ev)) return; if (phone && phone.onEvent(ev)) return;
  if (ev.type === 'drg') { if (W.dragon) W.dragon.show(); return; } if (people.onEvent(ev, o)) return;
  if (ev.type === 'hi5') { emote('highfive', 1600); if (o) P.face = Math.atan2(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z); toast(`🙌 ${who} đập tay với em!`); markDaily('hi5'); }
  if (ev.type === 'gift' && ev.data && ITEMS[ev.data.item]) { farm.give(ev.data.item); const it = ITEMS[ev.data.item]; toast(`🎁 ${who} tặng em 1 ${it.icon} ${it.name}!`, 3600); audio.sfx('gift'); setTimeout(() => emote('heart', 2000), 700); drawBagBtn(); }
}
const rt = createRT({ api, me: () => (me ? { name: me.name, class: me.class, look: myLook() } : null), worldId }); // trò chơi nhiều người qua máy thầy cô
let lobby = null;
const social = createSocial({
  place: (id) => people.place(id) || acts.place(id), onSnow: (q, id) => people.fly(q, id),
  THREE, scene, api, esc, toast, makeAvatar, animate, setRiding, disposeAvatar, tagFor: (av, h) => tagFor(av, h, false), dropTag,
  getMe: () => (me ? { id: worldId(), name: me.name, class: me.class, look: netLook() } : null),
  getState: () => { const r = (v) => Math.round(v * 100) / 100; return { x: r(P.pos.x), z: r(P.pos.z), y: r(P.y + (P.baseY || 0)), f: r(P.face), p: player ? player.userData.pose : 'idle', r: riding ? player.userData.L.ride : '', fl: player && player.userData.fly ? 1 : 0, ch: P.chat, g: r(P.ground), nt: P.notes.length ? P.notes : undefined, fw: secret && secret.last() ? secret.last() : undefined , rm: modes ? modes.hostState() : undefined, tb: tables ? tables.state() : undefined, in: places ? places.state() : undefined, fp: phone && !(tables && tables.busy) ? phone.state() : undefined, i: [stats().lv, farm.stats.h || 0, farm.stats.f || 0, Math.floor(performance.now() / 60000), countFish(me.fish)], ...people.state() }; },
  myPos: () => P.pos, bubble, onEvent: onSocialEvent, audio, onFireworks: (x, z) => secret && secret.show(x, z, true),
});
let seasonId = null, season = null, quests = null, turtle = null, secret = null, sea = null, fwView = null, pets = null, petUI = null, petsReady = false, modes = null, tables = null, places = null, phone = null, minis = null, fx = null, sealife = null; // fwView: camera ngẩng lên xem pháo hoa

// ---------- hoạt động: ngồi, xích đu, cầu trượt, câu cá, vỏ sò, đá bóng, piano ----------
const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
P.notes = [];
const snowy = () => seasonId === 'xmas';
const people = createPeople({
  THREE, scene, P, social, esc, toast, audio, modal, refocus, portrait, stage, makeAvatar, animate, disposeAvatar, bubble, snowy, markDaily, arena: { active: () => arena.active() },
  npcs: () => npcs, me: () => me, saveFriend: (l) => { me.fr = l; saveMe(); }, walkTo: (x, z, cb) => walkTo(x, z, cb), collide: (p) => collide(p, 0.55), ground: (x, z) => groundAt(x, z),
  pose: (p, ms, snd) => emote(p, ms, snd), riding: () => riding, toggleRide: (v) => toggleRide(v), busy: () => acts.busy(), spin: () => acts.spin(), standUp: () => acts.standUp(), ride: (k) => rideCarousel(k), seat: (k) => W.carousel.seat(k), freeSeat, fishN: Object.keys(FISH).length,
});
// lên đu quay: chọn ghế trống gần ghế `near` nhất
function rideCarousel(near) { const k = freeSeat(people.taken(), near === undefined ? Math.floor(Math.random() * 16) : near); if (k < 0) return toast('Đu quay hết chỗ rồi, chờ một chút nhé'); if (riding) toggleRide(false); P.path = null; acts.sitAt(W.carousel.seat(k)); }
// ---------- sổ cá ----------
let fishT = 0;
const fishCard = Object.assign(document.createElement('div'), { className: 'fcard', hidden: true }); fishCard.setAttribute('role', 'status'); document.body.appendChild(fishCard);
function onFish(c) {
  const r = logFish(me.fish, c), F = FISH[c.id]; me.fish = r.book; saveMe(); if (r.isNew) { audio.sfx('star'); drawActs(); }
  fishCard.innerHTML = `${fishSVG(c.id)}<div><small class="r${F.r}">${RARE[F.r]}${r.isNew ? ' · Loài mới' : r.best ? ' · Kỷ lục mới' : ''}</small><b>${F.n} <span>${String(c.cm).replace('.', ',')} cm</span></b><p>${F.f}</p><button>Sổ cá ${countFish(me.fish)}/${Object.keys(FISH).length}</button></div>`;
  fishCard.hidden = false; clearTimeout(fishT); fishT = setTimeout(() => (fishCard.hidden = true), 6500); fishCard.querySelector('button').onclick = () => { fishCard.hidden = true; openFish(); };
}
const fishBook = () => { const b = me.fish || {}, part = (w, t) => `<h3>${t}</h3><div class="fgrid">${Object.entries(FISH).filter(([, F]) => F.w === w).map(([k, F]) => { const x = Array.isArray(b[k]) ? b[k] : null; return `<div class="fi ${x ? '' : 'off'}">${fishSVG(k, !x)}<b>${x ? F.n : 'Chưa gặp'}</b><small class="r${F.r}">${RARE[F.r]}</small>${x ? `<em>${x[0]} con, dài nhất ${String(x[1]).replace('.', ',')} cm</em><p>${F.f}</p>` : ''}</div>`; }).join('')}</div>`; return `<p class="g-lead">Câu ở ao trong đảo và ở cầu cảng ngoài biển. Phao chìm thì bấm E thật nhanh.</p>${part('pond', 'Nước ngọt')}${part('sea', 'Biển')}`; };
const openFish = () => openBag('fish');
const acts = createActivities({ onFish, ico, fishSVG, fishCount: () => countFish(me && me.fish), board: () => rideCarousel(),
  scene, W, P, audio, farm, ITEMS, ISLAND_R, sparkTex, toast, modal, markDaily, emote: (p, ms) => emote(p, ms),
  player: () => player, setPose: (p) => { if (player) player.userData.pose = p; P.emote = null; }, groundAt: (x, z) => groundAt(x, z),
  drawBag: () => drawBagBtn(), refreshPrompt: () => { promptKey = ''; }, others: () => [...social.list(), ...(npcs ? npcs.kickers() : [])],
  rt, mate: (p) => { const m = rt.mate(p); return m && m.w ? social.get(m.w) : null; },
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
  ...Object.fromEntries(Object.entries(MINI).map(([k, g]) => [k, { ic: g.ic, t: g.name, s: g.tagline, b: 'Vào chơi' }])),
  chua: { ic: 'bell', t: 'Chùa Sen', s: 'Nơi yên tĩnh: dâng hương, treo lời ước, ngồi tĩnh tâm', b: 'Vào chùa' },
  quan: { ic: 'glass', t: 'Quán Rùa', s: 'Cờ vua, tỉ phú, cá ngựa, caro, ô ăn quan, bài màu', b: 'Vào quán' },
  rap: { ic: 'tv', t: 'Rạp phim', s: 'Xem hoạt hình cùng các bạn', b: 'Vào rạp' },
  soi: { ic: 'wolf', t: 'Làng Ma Sói', s: 'Ngồi quanh lửa, tìm sói trong làng', b: 'Vào làng' },
  games: { ic: '🎲', t: 'Nhà trò chơi', s: 'Bài Màu, Cờ vua, Tỉ phú Đảo, Ma Sói', b: 'Vào chơi' },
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
  el.innerHTML = `<span class="ic">${ico(a.ic, 38)}</span><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span>${a.b ? `<button class="btn sm ${a.red ? 'red' : a.green ? 'green' : ''}"><kbd>E</kbd>${a.b}</button>` : ''}`;
  const b = el.querySelector('button'); if (b) b.onclick = () => act(best);
  el.hidden = false;
}
function act(t) {
  if (typeof t === 'string') t = { id: t };
  P.target = null; keys.clear();
  const id = t.id;
  if (t.fn) return t.fn();
  if (id === 'pet') { if (riding) toggleRide(false); return pets && pets.interact(t.i, 'pet'); }
  if (['seat', 'slide', 'piano', 'shell', 'fish', 'hoop', 'carousel'].includes(id)) {
    if (riding) toggleRide(false); const r = acts.act(t);
    const st = id === 'seat' && W.seats[t.i];
    if (st && st.kind === 'view' && acts.mode === 'sit') { if (!cam.save) cam.save = { dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw }; cam.yaw = st.face + Math.PI; cam.pitch = 0.16; cam.dist = 8; toast('Ngồi ngắm biển: kéo chuột để nhìn quanh, bấm W A S D để đứng dậy', 3500); }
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
  if (MINI[id]) { if (riding) toggleRide(false); return minis.open(id); }
  if (DESTS[id]) { if (riding) toggleRide(false); if (arena.active()) return toast('Em đang ở trong Đấu trường, rời phòng trước nhé.'); stopEmote(); return places.open(id); }
  if (id === 'games') { if (riding) toggleRide(false); tables.hub(); }
  if (id === 'board') showBoard();
  if (id === 'garage') openGarage();
  if (id === 'stage') { if (riding) toggleRide(false); walkTo(W.stage.x + (Math.random() - 0.5) * 8, W.stage.z + (Math.random() - 0.5) * 4, () => emote('dance', 8000)); }
  if (id === 'plot') actPlot(t.i);
  if (id === 'pen') openPen(t.pen);
  if (id === 'house') return openMyHome();
  if (id === 'home') { document.body.classList.add('leaving'); setTimeout(() => (location.href = '../../index.html'), 150); }
}
let visit = null;
function openMyHome(v) { // v: đang đi thăm nhà bạn
  if (visit && visit.home) return; if (riding) toggleRide(false); if (!v) loadMe(); P.lock = true; P.path = null; $('#ovModal').hidden = true; $('#prompt').hidden = true;
  const net = { get p() { return rt.p; }, live: () => rt.up && (!!v || (visit.home && document.querySelector('.hm-live:not([hidden])'))), cmd: (a, d) => rt.cmd(a, d), put: (d) => rt.put(d) };
  const h = openHome({ visit: v, getMe: () => me, saveMe, lv: levelInfo(me.xp).lv, toast, esc, audio, makeAvatar, animate, disposeAvatar, makePet, animPet, dropPet, puffs: makePuffs, look: myLook(), who: { name: me.name, cls: me.class, school: me.school }, wallet: () => wallet, portrait, net,
    shop: { wallet: () => wallet, esc, audio }, petCare: (id, k) => pets && pets.care(id, k, true), addXP: (x) => { gainXP('island', x, 'Nhà của em'); }, onStudy: () => openStudy(), album: (u) => savePhotoToAlbum(u), build: () => W.buildMyHouse(meKey, me.name, me.home), guests: () => visit.guestsTab(), onGuest: (d) => visit.onGuest(d), publish: () => visit.publish(),
    onClose: (h2) => { visit.detach(h2); P.lock = false; refocus(); drawMe(); } });
  visit.attach(h);
}
function goTo(id) {
  if (arena.active()) { toast('Em đang ở trong Đấu trường – bấm "Rời phòng" trước nhé.'); return; }
  const t = W.triggers.find((x) => x.id === id);
  if (!t) { const z = ZONES[id]; if (z) walkTo(z.pos[0], z.pos[1] + (id === 'farm' ? 13 : id === 'zoo' ? -2 : 0), null); return; }
  if (Math.hypot(P.pos.x - t.x, P.pos.z - t.z) < t.r) { act(t); return; }
  walkTo(t.x, t.z, () => act(t));
}

// ---------- Nông trại ----------
function unlockSnapshot() { const st = stats(), out = new Set(); for (const [cat, c] of Object.entries(CATALOG)) for (const it of c.items || []) if (it[2] && typeof it[2] === 'string' && unlocked(cat, it[0], st)) out.add(cat + ':' + it[0]); return out; }
function announceUnlocks(before) { const after = unlockSnapshot(); for (const k of after) if (!before.has(k)) { const [cat, id] = k.split(':'); const it = CATALOG[cat].items.find((x) => x[0] === id); setTimeout(() => { const wear = !['none', 'pet'].includes(cat) && cat in myLook(); reward({ html: itemIcon(cat, id, myLook()), k: 'Mở khoá đồ mới', t: it[1], btn: wear ? 'Mặc ngay' : 'Xem', show: () => { audio.sfx('unlock'); vfx.sparkle(P.pos.x, P.y + 1.4, P.pos.z, 14, '#9df0e0', 0.9); }, run: () => { if (!wear) return openCloset(); saveLook({ ...myLook(), [cat]: id }); if (cat === 'ride' && riding) toggleRide(false); spawnPlayer(); drawMe(); drawActs(); arena.lookChanged(); audio.sfx('equip'); emote('cheer', 1400); } }); }, 700); } }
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
function drawBagBtn() { const n = Object.values(farm.inv).reduce((a, b) => a + b, 0); hud.count('bag', n); }
const EQ = [['hat', 'Mũ', 'hat', 'none'], ['acc', 'Kính, phụ kiện', 'glasses', 'none'], ['top', 'Áo', 'shirt'], ['bottom', 'Quần', 'pants'], ['shoes', 'Giày', 'shoe'], ['hand', 'Cầm tay', 'hand', 'none'], ['back', 'Cánh, ba lô', 'wings', 'none'], ['aura', 'Hiệu ứng', 'aura', 'none'], ['ride', 'Xe', 'bike', 'none']];
const nameOf = (c, id) => ((CATALOG[c].items || []).find((x) => x[0] === id) || [, ''])[1];
// hồ sơ của em: chỉ mở trên máy em, bạn khác xem thẻ người chơi (không có điểm học)
function openMe() {
  loadMe(); const L = levelInfo(me.xp), S = me.st, st = stats(), D = window.THLXP ? THLXP.state() : null, own = Object.entries(CATALOG).filter(([, C]) => C.items).reduce((a, [c, C]) => { for (const [id] of C.items) { if (id === 'none') continue; const r = c === 'ride' ? 'r' : 'c'; a[r][1]++; if (unlocked(c, id, st)) a[r][0]++; } return a; }, { c: [0, 0], r: [0, 0] }), q = me.quests || {}, cell = (i, v, t) => `<div>${ico(i, 38)}<b>${v}</b><small>${t}</small></div>`;
  const o = modal(`<div class="g-me3"><div class="pc-3d"><canvas></canvas></div><button class="btn" data-go="closet">Tủ đồ</button><button class="btn ghost" data-go="shop">Cửa hàng</button></div><section><header class="g-h"><h2>${esc(me.name)}</h2><button class="pc-x" data-x aria-label="Đóng">×</button></header><p class="g-lead">Lớp ${esc(me.class)}${me.school ? ', ' + esc(me.school) : ''}. Trang này chỉ em thấy.</p>
    <div class="g-lv"><div class="g-ring big" style="--p:${L.max ? 1 : L.cur / L.need}"><i></i><b>${L.lv}</b></div><div><strong>${esc(L.title)}</strong><span>${L.max ? 'Em đã đạt cấp cao nhất' : `${L.cur}/${L.need} XP, còn ${L.need - L.cur} XP nữa lên cấp ${L.lv + 1}`}</span><span>Tổng cộng ${(me.xp || 0).toLocaleString('vi-VN')} XP</span></div></div>
    <h3>Học tập</h3><div class="g-cells">${cell('book', S.correct || 0, 'câu đúng')}${cell('scroll', S.tests || 0, 'bài kiểm tra')}${cell('fire', me.streak || 0, 'ngày học liền')}${cell('aura', S.maxCombo || 0, 'câu đúng liên tiếp')}</div>
    <h3>Bộ sưu tập</h3><div class="g-cells">${cell('shirt', own.c.join('/'), 'món đồ đã mở')}${cell('car', own.r.join('/'), 'xe đã mở')}${cell('fish', `${countFish(me.fish)}/${Object.keys(FISH).length}`, 'loài cá')}${cell('medal', Object.keys(me.badges || {}).length + wallet.badges()[0], 'huy hiệu')}${cell('trophy', Object.keys(q.claimed || {}).length, 'thành tích')}</div>
    <footer>${wallet.acct ? `<button class="btn ghost" data-go="wallet">Ví ${coin(wallet.bal)}</button>` : ''}<button class="btn ghost" data-go="badge">Huy hiệu</button><button class="btn ghost" data-go="quest">Nhiệm vụ${D ? ` ${D.quests.filter((x) => x.done).length}/${D.quests.length}` : ''}</button><button class="btn ghost" data-go="bag">Túi đồ</button><button class="btn ghost" data-go="board">Bảng vàng</button></footer></section>`, 'g-prof');
  people.figure(o, myLook(), { name: me.name, cls: me.class, school: me.school }); o.onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) { $('#ovModal').hidden = true; run[b.dataset.go](); } };
}
let bagTab = 'item';
function openBag(to) { if (to) bagTab = to;
  const inv0 = farm.inv, fr = social.nearest(6), L = myLook(), items0 = Object.entries(inv0).filter(([, n]) => n > 0), KIND = [['Rau quả', (k) => CROPS[k]], ['Từ chuồng thú', (k) => ['egg', 'milk', 'wool'].includes(k)], ['Từ biển và ao', () => true]], used = new Set();
  const card = ([k, n]) => `<div class="g-item"><i>${ITEMS[k].icon}</i><b>${ITEMS[k].name}</b><small>Có ${n}</small><button class="btn ghost sm" data-gift="${k}" ${fr ? '' : 'disabled'}>Tặng bạn</button></div>`;
  const V = {
    item: () => (items0.length ? `<p class="g-lead">${fr ? `Em đang đứng gần <b>${esc(fr.n)}</b>, có thể tặng quà.` : 'Đứng gần một bạn để tặng quà. Rau quả đem cho thú ăn ở Chuồng thú.'}</p>` + KIND.map(([t, f]) => { const G = items0.filter(([k]) => !used.has(k) && f(k)); G.forEach(([k]) => used.add(k)); return G.length ? `<h3>${t}</h3><div class="g-items">${G.map(card).join('')}</div>` : ''; }).join('') : `<div class="g-empty">${ico('leaf', 72)}<p>Túi còn trống. Ra Nông trại trồng rau hoặc câu cá nhé.</p><button class="btn" data-go="farm">Đến Nông trại</button></div>`),
    wear: () => `<div class="g-wear">${EQ.map(([c, t, i, none]) => { const on = L[c] && L[c] !== 'none' && isOn(L, c, L[c]); return `<div class="g-item w"><span class="pv">${on ? lazyIcon(c, L[c], L) : ico(i, 44)}</span><span><small>${t}</small><b>${on ? esc(nameOf(c, L[c]) || 'Đang mặc') : 'Chưa mang'}</b></span><button class="btn sm" data-swap="${c}">${on ? 'Đổi' : 'Chọn'}</button>${on && (none || (ONOFF[c] && L.animal !== 'none')) ? `<button class="btn ghost sm" data-off="${c}">Tháo</button>` : ''}</div>`; }).join('')}</div>`,
    fish: () => fishBook(), };
  const o = modal(`<header class="g-h"><h2>Túi đồ</h2><button class="pc-x" data-x aria-label="Đóng">×</button></header><div class="g-seg wide" role="tablist">${[['item', 'Vật phẩm'], ['wear', 'Đang mang'], ['fish', `Sổ cá ${countFish(me.fish)}/${Object.keys(FISH).length}`]].map(([k, t]) => `<button role="tab" aria-selected="${bagTab === k}" data-tab="${k}">${t}</button>`).join('')}</div><div class="g-scroll">${V[bagTab]()}</div>`, 'g-big');
  o.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.tab) { openBag(d.tab); return document.querySelector(`#ovModal [data-tab="${d.tab}"]`).focus({ preventScroll: true }); }
    if (d.go) { $('#ovModal').hidden = true; run[d.go](); } if (d.swap) { $('#ovModal').hidden = true; if (d.swap === 'ride') return openGarage(); openCloset(false, SUBS.find((t) => t[2].includes(d.swap))[0]); }
    if (d.off) { if (d.off === 'ride' && riding) toggleRide(false); saveLook(ONOFF[d.off] ? putOn({ ...myLook() }, d.off, 'off') : { ...myLook(), [d.off]: 'none' }); spawnPlayer(); drawMe(); drawActs(); arena.lookChanged(); openBag(); }
    if (d.gift) { const k = d.gift; if (!fr || !farm.take(k)) return; social.send(fr.id, 'gift', { item: k }); toast(`🎁 Đã tặng ${fr.n} 1 ${ITEMS[k].name}`); emote('heart', 1500); drawBagBtn(); $('#ovModal').hidden = true; }
  };
}

// ---------- Trạm xe ----------
// hạng xe theo cấp mở khoá: càng hiếm càng nhanh và càng đẹp
const RARITY = (lv) => (lv >= 10 ? ['leg', 'Huyền thoại', '#ffb300'] : lv >= 7 ? ['epic', 'Sử thi', '#a259ff'] : lv >= 4 ? ['rare', 'Hiếm', '#2f80ff'] : ['com', 'Thường', '#8e8e93']);
let garageView = null;
// Ảnh nhỏ của từng món đồ phải dựng 3D rồi chụp: vẽ dần mỗi khung một ít, cửa sổ mở ra ngay thay vì chờ đủ mấy chục ảnh
const LZ = []; let lzN = 0, lzOn = false;
function lazyIcon(...a) { const id = 'lz' + ++lzN; LZ.push([id, a]); if (!lzOn) { lzOn = true; queueMicrotask(lzPump); } return `<span id="${id}" class="lz"></span>`; }
function lzPump() { const t0 = performance.now(); while (LZ.length && performance.now() - t0 < 14) { const [id, a] = LZ.shift(), el = document.getElementById(id); if (el) el.innerHTML = itemIcon(...a); } if (LZ.length) setTimeout(lzPump, 0); else lzOn = false; }
function openGarage() {
  const st = stats(), L = myLook(), C = CATALOG.ride, items = C.items.filter((x) => x[0] !== 'none');
  let pick = L.ride === 'none' ? 'bike' : L.ride, color = L.rideColor;
  const lvOf = (id) => { const n = itemNeed('ride', id); return n && n.lv ? n.lv : 1; };
  const maxSp = Math.max(...items.map(([id]) => RIDE_SPEED[id] || 10));
  const owned = items.filter(([id]) => unlocked('ride', id, st)).length;
  modal(`<div class="garage"><div class="gshow"><canvas id="gCv"></canvas><div class="gtop"><span class="gbadge" id="gBadge"></span><span class="gown">Đã mở ${owned}/${items.length} xe</span></div>
      <div class="ginfo"><h2 id="gName"></h2><div class="gstat"><span>Tốc độ</span><i><b id="gSp"></b></i><em id="gSpT"></em></div><div class="gstat"><span>Mở khoá</span><i><b id="gLv"></b></i><em id="gLvT"></em></div>
      <div class="sw gcol">${CATALOG.rideColor.colors.map((c) => `<button data-c="${c}" style="background:${c}"></button>`).join('')}</div>
      <div class="gbtns"><button class="btn ghost" data-x>Đóng</button><button class="btn red" id="gGo"></button></div></div></div>
    <div class="glist"><h3>Trạm xe</h3><p class="muted">Lên cấp để mở xe, hoặc mua sớm bằng IT Coin trong Cửa hàng.</p><div class="gcards">${items.map(([id, name]) => { const ok = unlocked('ride', id, st), [rk, rn] = RARITY(lvOf(id)); return `<button data-r="${id}" class="gcard ${rk} ${ok ? '' : 'lock'}"><i>${lazyIcon('ride', id, L, 42)}</i><b>${name}</b><small>${ok ? `${Math.round((RIDE_SPEED[id] || 10) * 3.6)} km/h` : 'Mở khi: ' + needText(itemNeed('ride', id)).toLowerCase()}</small><span class="rk">${rn}</span></button>`; }).join('')}</div></div></div>`, 'dlg garagew');
  const o = $('#ovModal'), rr = stage(THREE, 'garage', $('#gCv')), cv = rr.domElement;
  // phòng trưng bày 3D: bục xoay, đèn studio, phản chiếu
  rr.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1 : 1.5)); rr.outputColorSpace = THREE.SRGBColorSpace; rr.toneMapping = THREE.ACESFilmicToneMapping; rr.toneMappingExposure = 1.05; rr.shadowMap.enabled = true;
  const sc = new THREE.Scene(); sc.environment = RIDE_ENV;
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(4, 8, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); sc.add(key, new THREE.HemisphereLight('#dfe9ff', '#2a2a35', 0.6));
  const rim = new THREE.DirectionalLight('#7fb6ff', 1.6); rim.position.set(-6, 3, -6); sc.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.75, 0.22, 64), new THREE.MeshStandardMaterial({ color: '#fff4e2', roughness: 0.6 })); disc.position.y = -0.11; disc.receiveShadow = true; sc.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.68, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: '#ffffff' })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; sc.add(ring);
  const cm = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const spin = new THREE.Group(); sc.add(spin); let car = null, rot = 0.6, drag = null;
  cv.onpointerdown = (e) => { drag = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (drag !== null) { rot += (e.clientX - drag) * 0.01; drag = e.clientX; } }; cv.onpointerup = () => (drag = null);
  const show = () => {
    if (car) { spin.remove(car); car.traverse((x) => x.geometry && !x.userData.keep && x.geometry.dispose()); } /* keep: hình dùng chung của xe mô hình */
    const mine = (car = makeRide(pick, color)); car.traverse((x) => { if (x.isMesh) x.castShadow = true; }); spin.add(car);
    const wait = car.userData.pending; $('.gshow').classList.toggle('busy', !!wait); if (wait) wait.then(() => { if (car === mine && garageView) { $('.gshow').classList.remove('busy'); show(); } });
    const bb = new THREE.Box3().setFromObject(car), sz = bb.getSize(new THREE.Vector3()), rad = Math.max(1.2, Math.hypot(Math.max(sz.x, sz.z), sz.y) / 2), d = rad / Math.sin(THREE.MathUtils.degToRad(cm.fov / 2) * Math.min(1, cm.aspect)) * 1.12;
    cm.position.set(0, d * 0.42, d * 0.91); cm.lookAt(0, sz.y * 0.4, 0);
    const ok = unlocked('ride', pick, st), lv = lvOf(pick), [rk, rn, rc] = RARITY(lv), name = (items.find((x) => x[0] === pick) || [, ''])[1];
    $('#gName').textContent = name; const b = $('#gBadge'); b.textContent = rn; b.className = 'gbadge ' + rk; ring.material.color.set(rc);
    const sp = Math.round((RIDE_SPEED[pick] || 10) * 3.6); $('#gSp').style.width = ((RIDE_SPEED[pick] || 10) / maxSp) * 100 + '%'; $('#gSpT').textContent = sp + ' km/h';
    $('#gLv').style.width = Math.min(100, (lv / 12) * 100) + '%'; $('#gLvT').textContent = 'Cấp ' + lv;
    const go = $('#gGo'), pr = priceOf('ride:' + pick); go.disabled = !ok && !pr; go.innerHTML = !ok && pr ? `Mua trong Cửa hàng ${coin(pr)}` : ok ? (L.ride === pick && L.rideColor === color ? 'Lên xe' : 'Chọn xe này') : `Mở khi: ${needText(itemNeed('ride', pick)).toLowerCase()}`;
    o.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x.dataset.r === pick)); o.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x.dataset.c === color));
  };
  o.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { pick = b.dataset.r; show(); }));
  o.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { color = b.dataset.c; show(); }));
  $('#gGo').onclick = () => { if (!unlocked('ride', pick, st)) { if (priceOf('ride:' + pick)) { closeGarage(); o.hidden = true; openShop('ride'); } return; } const nl = { ...myLook(), ride: pick, rideColor: color }; saveLook(nl); closeGarage(); o.hidden = true; riding = true; spawnPlayer(); arena.lookChanged(); drawActs(); toggleRide(true); toast('🚗 Đã chọn ' + $('#gName').textContent + '!'); };
  show();
  garageView = { rr, sc, cm, cv, tick: (dt) => { if (o.hidden) return closeGarage(); if (drag === null) rot += dt * 0.35; spin.rotation.y = rot; const w = cv.clientWidth, h = cv.clientHeight; if (w && h && (w !== garageView.w || h !== garageView.h)) { garageView.w = w; garageView.h = h; rr.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix(); } rr.render(sc, cm); } };
}
function closeGarage() { if (!garageView) return; garageView = null; }

// ---------- toà nhà: mái ẩn, tường mờ khi em ở bên trong ----------
function updateRoofs() {
  const eye = viewNow() === 'first'; // nhìn bằng mắt nhân vật thì giữ nguyên mái, tường, các lầu trên
  for (const S of W.wings || []) {
    const B = S.B, inside = !eye && P.pos.x > B.x0 && P.pos.x < B.x1 && P.pos.z > B.z0 && P.pos.z < B.z1, k = Math.max(0, Math.min(S.n - 1, Math.floor((P.ground + 0.4) / S.h)));
    S.roof.visible = !inside;
    S.groups.forEach((g, j) => { g.visible = !inside || j <= k; const o = inside && j === k ? 0.22 : 1; for (const m of [S.wallMs[j], S.trimMs[j]]) { m.opacity += (o - m.opacity) * 0.2; m.depthWrite = m.opacity > 0.9; } });
  }
  for (const r of W.roofs || []) {
    const B = r.B, inside = !eye && P.pos.x > B.x0 && P.pos.x < B.x1 && P.pos.z > B.z0 && P.pos.z < B.z1;
    r.roof.visible = !inside; const o = inside ? 0.18 : 1;
    for (const m of [r.wallM, r.trimM]) { m.opacity += (o - m.opacity) * 0.2; m.depthWrite = m.opacity > 0.9; }
  }
}

// kiến trúc mới: ẩn tầng trên và mái của nhà em đang đứng, hiện nội thất đúng chỗ; cây, tường che em thì thưa dần
function updateArch(vn) {
  const x = P.pos.x, z = P.pos.z, eye = vn === 'first', free = !cam.focus && !snap && !fwView; CUT.uP.value.set(x, P.y + 1.2, z); CUT.uCut.value = eye || !free ? 0 : vn === 'top' ? 2.6 : 1.9;
  const A = W.arch; if (!A) return; const ints = []; let box = null;
  for (const [B, name, n, h] of W.archBox || (W.archBox = [...W.wings.map((S) => [S.B, S.name, S.n, S.h]), ...W.roofs.map((r) => [r.B, r.name, 1, 99])])) {
    const inside = x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1, near = x > B.x0 - 14 && x < B.x1 + 14 && z > B.z0 - 14 && z < B.z1 + 14, k = Math.max(0, Math.min(n - 1, Math.floor((P.ground + 0.4) / h))), one = n === 1;
    if (near) ints.push(one ? name : name + k); if (inside) box = B; for (let j = 0; j < n && !one; j++) A.hide(name + j, inside && !eye && j > k); A.hide(name + 'mai', inside && !eye);
  }
  A.show(ints); A.box(box); A.night(SKY.night || 0); A.update(camera.position, FX.det > 0.9 ? 1.15 : FX.det > 0.7 ? 1 : 0.75);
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
// điểm bài kiểm tra IC3 trong ngày cần đạt để mở khoá trò chơi: khối 1–5 thấp hơn vì bài còn mới với các em
export const gamePass = (cls) => { const k = parseInt(String(cls || '').replace(/^\D+/, ''), 10); return k >= 1 && k <= 5 ? 600 : 850; };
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
  const sc = todayExam(), ok = sc >= gamePass(me.class), now = new Date();
  scr.innerHTML = `<div class="desk">
    <div class="icons">
      <button data-app="games"><i>🎮${ok ? '' : '<s>🔒</s>'}</i><span>Trò chơi</span></button>
      <button data-app="build"><i>🛠️</i><span>Lắp ráp PC</span></button>
      <button data-app="study"><i>📚</i><span>Ôn luyện IC3</span></button>
      <button data-app="typing"><i>⌨️</i><span>Luyện gõ phím</span></button>
      <button data-app="today"><i>📊</i><span>Kết quả hôm nay</span></button>
    </div>
    <div class="win" id="pcWin"></div>
    <div class="task"><span class="st">🪟 IT Island OS</span><span class="who">👤 ${esc(me.name)} · Lớp ${esc(me.class)}</span><span class="lock ${ok ? 'on' : ''}">${ok ? '🎮 Đã mở khoá trò chơi' : `🔒 Trò chơi: cần ${gamePass(me.class)} điểm`}</span><span class="clk">${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}</span><button class="off" data-x title="Tắt máy">⏻</button></div></div>`;
  scr.querySelectorAll('[data-app]').forEach((b) => (b.onclick = () => openApp(b.dataset.app)));
  openApp(win || (ok ? 'games' : 'today'));
}
function openApp(app) {
  const w = $('#pcWin'); if (!w) return; audio.sfx('click');
  if (pcGames) { pcGames.close(); pcGames = null; }
  const sc = todayExam(), ok = sc >= gamePass(me.class);
  const head = (ic, t) => `<div class="wt"><span>${ic} ${t}</span><button class="wx" data-x2>✕</button></div>`;
  if (app === 'today' || (app === 'games' && !ok)) {
    const pct = Math.min(100, (sc / gamePass(me.class)) * 100);
    w.innerHTML = head('📊', app === 'games' ? 'Trò chơi đang khoá' : 'Kết quả hôm nay') + `<div class="wb today">
      <div class="big2">${ok ? '🎉' : '🔒'}</div>
      <h3>${ok ? 'Hôm nay em đã mở khoá trò chơi!' : 'Làm bài kiểm tra IC3 để mở khoá trò chơi'}</h3>
      <p>Mỗi ngày, em cần <b>1 bài KIỂM TRA</b> (chủ đề, thi thử hoặc đề của thầy cô) đạt <b>từ ${gamePass(me.class)}/1000 điểm</b>. Mở khoá xong em được chơi đến hết ngày.</p>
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
const mkLabel = (l) => { const d = document.createElement('div'); d.className = 'lbl'; d.innerHTML = `<i style="background:${ZONES[l.id] ? ZONES[l.id].color : '#7a8f5c'}">${ico(l.icon, 24)}</i>${esc(l.text)}`; if (ZONES[l.id]) d.onclick = () => goTo(l.id); else d.classList.add('poi'); /* điểm khám phá */ $('#labels').appendChild(d); return d; };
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
const TAG_MAX = 12, LP = new Map(), hudR = { t: 0, L: [] }, now2 = () => performance.now(); let covT = 0;
function drawLabels() {
  W.labels.forEach((l, i) => { if (!labelEls[i]) labelEls[i] = mkLabel(l); /* nhãn thêm sau (trang trí theo mùa) */ project(l.pos, labelEls[i], 0, 95); labelEls[i].style.opacity = arena.active() ? 0 : 1; });
  for (const [av, el] of tags) { if (!av.parent) { dropTag(av); continue; } if (!av.visible) { el.style.display = 'none'; continue; } project(av.position, el, av.userData.tagY ?? ((av.userData.ride ? 4.2 : 3.7) + (av.userData.baseY || 0)), 70); }
  const now = performance.now();
  for (const [av, b] of bubbles) { if (now > b.until || !av.parent) { b.el.remove(); bubbles.delete(av); continue; } project(av.position, b.el, av.userData.tagY !== undefined ? av.userData.tagY + 0.9 : 4.9 + (av.userData.baseY || 0), 70); }
  if (now - covT > 200) { covT = now; spread(); }
}
// 5 lần mỗi giây: nhãn gần camera giữ chỗ trước, nhãn nào đè lên nó (hoặc che người em) thì ẩn đi
function spread() {
  const L = [], put = (el, p, me) => { if (el.style.display === 'none') return; let w = LP.get(el); if (!w || w[2] !== el.textContent) LP.set(el, (w = [el.offsetWidth, el.offsetHeight, el.textContent])); const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px/.exec(el.style.transform); if (m) L.push({ el, x: +m[1], y: +m[2], w: w[0], h: w[1], d: me ? -1 : camera.position.distanceTo(p) }); };
  W.labels.forEach((l, i) => put(labelEls[i], l.pos)); const near = [...tags].filter(([av]) => av !== player && av.visible).map(([av, el]) => [av, el, camera.position.distanceTo(av.position)]).sort((a, b) => a[2] - b[2]);
  if (player && tags.has(player)) put(tags.get(player), player.position, true); near.forEach(([av, el], i) => { const keep = bubbles.has(av) || people.with(av), n = L.length; put(el, av.position, keep); if (L.length > n) L[n].drop = i >= TAG_MAX && !keep; }); // đông người: chỉ giữ tên của các bạn gần nhất và bạn đang nói chuyện, đang nắm tay em if (LP.size > 400) LP.clear();
  if (now2() - hudR.t > 1000) { hudR.t = now2(); hudR.L = [...document.querySelectorAll('.hud,.g-news')].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left, r.top, r.right, r.bottom]); } // chỗ các khung giao diện đang nằm
  const kept = [...hudR.L]; if (player && viewNow() !== 'first') { v3.copy(player.position).project(camera); const x = (v3.x * 0.5 + 0.5) * innerWidth, y = (-v3.y * 0.5 + 0.5) * innerHeight; v3.copy(player.position); v3.y += 2.9; v3.project(camera); const t = (-v3.y * 0.5 + 0.5) * innerHeight; kept.push([x - (y - t) * 0.22, t, x + (y - t) * 0.22, y]); }
  const face = near.slice(0, 8).filter((n) => n[2] < 40).map(([av, el, d]) => { const h = 2.9 + (av.userData.baseY || 0); v3.copy(av.position); v3.y += h; v3.project(camera); const x = (v3.x * 0.5 + 0.5) * innerWidth, t = (-v3.y * 0.5 + 0.5) * innerHeight; v3.copy(av.position); v3.y += h - 1.35; v3.project(camera); const y = (-v3.y * 0.5 + 0.5) * innerHeight; return { el, d, b: [x - (y - t) * 0.5, t, x + (y - t) * 0.5, y] }; }); // tên bạn đứng xa không được đè lên mặt bạn đứng gần
  L.sort((a, b) => a.d - b.d); for (const q of L) { const b = [q.x - q.w / 2 - 3, q.y - q.h - 2, q.x + q.w / 2 + 3, q.y + 2], hit = (k) => b[0] < k[2] && b[2] > k[0] && b[1] < k[3] && b[3] > k[1], bad = q.drop || (q.d >= 0 && (kept.some(hit) || face.some((f) => f.el !== q.el && f.d < q.d && hit(f.b)))); if (!bad) kept.push(b); if (q.el.classList.contains('lapped') !== bad) q.el.classList.toggle('lapped', bad); }
}

// ---------- bản đồ nhỏ (theo người chơi) & bản đồ lớn ----------
const mini = $('#mini'), mg = mini.getContext('2d');
// tên ngắn trên bản đồ
const SHORT = { chua: 'Chùa Sen', quan: 'Quán Rùa', rap: 'Rạp phim', soi: 'Làng Ma Sói', games: 'Nhà trò chơi', race: 'Đường đua', mix: 'Pha màu', push: 'Phao Lăn', carousel: 'Đu quay', house: 'Nhà của em', study: 'Ôn luyện', arena: 'Đấu trường', closet: 'Tủ đồ', board: 'Bảng vàng', farm: 'Nông trại', zoo: 'Chuồng thú', garage: 'Trạm xe', stage: 'Sân khấu', beach: 'Bãi biển', field: 'Sân mini', lab: 'Phòng máy', school: 'Dãy A', hall: 'Nhà thi đấu', court: 'Bóng rổ', camp: 'Lửa trại', stadium: 'Sân bóng', park: 'Sân chơi', home: 'Cổng' };
// ảnh nền đảo chính vẽ từ địa hình thật (đồi, rừng, suối, đường), dựng một lần
let terrImg = null;
function terrainImage() {
  if (terrImg || !W.hAt) return terrImg; const R = ISLAND_R, N = 368, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  const sc = (2 * R) / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -R + (i + 0.5) * sc, z = -R + (j + 0.5) * sc, r = Math.hypot(x, z), o = (j * N + i) * 4; if (r > R) { d[o + 3] = 0; continue; }
    const h = W.hAt(x, z), sh = (W.hAt(x + 1, z - 1) - h) * 22, ang = Math.atan2(z, x), beach = Math.abs(Math.atan2(Math.sin(ang - Math.PI), Math.cos(ang - Math.PI))) < Math.PI * 0.22 && r > R - 27;
    let c3 = beach ? [255, 231, 176] : h > 4.2 ? [112, 190, 88] : h > 1.4 ? [134, 207, 92] : [156, 222, 100];
    const rv = W.river ? W.river.riverY(x, z)[0] : 9, tr = W.trailD ? W.trailD(x, z) : 9, rd = Math.abs(r - ROAD_R);
    if (rd < 2.7) c3 = [255, 234, 200]; if (tr < 1.1) c3 = [240, 205, 152]; if (rv < 1.8 && h < 8) c3 = [95, 180, 220];
    const k2 = Math.max(0.72, Math.min(1.18, 1 - sh * 0.05)); d[o] = c3[0] * k2; d[o + 1] = c3[1] * k2; d[o + 2] = c3[2] * k2; d[o + 3] = 255; }
  g.putImageData(im, 0, 0); terrImg = c; return c;
}
// ảnh đảo Học đường (vẽ một lần): cỏ, sân, đường, mái nhà các dãy, sân thể thao, cây
let sch2 = null;
function school2Image() {
  if (sch2) return sch2; const C2 = [ISLAND2, ISLAND2B], x0 = Math.min(...C2.map((c) => c.x - c.r)), x1 = Math.max(...C2.map((c) => c.x + c.r)), z0 = Math.min(...C2.map((c) => c.z - c.r)), z1 = Math.max(...C2.map((c) => c.z + c.r)), S = 3, N = Math.ceil((x1 - x0) * S), M = Math.ceil((z1 - z0) * S);
  const c = document.createElement('canvas'); c.width = N; c.height = M; const g = c.getContext('2d'), im = g.createImageData(N, M), d = im.data;
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const x = x0 + i / S, z = z0 + j / S, o = (j * N + i) * 4, e = Math.max(...C2.map((q) => q.r - Math.hypot(x - q.x, z - q.z))); if (e < 0) continue; const n = fbm(x * 0.05, z * 0.05), dry = Math.max(0, fbm(x * 0.025 + 9, z * 0.025) - 0.55) * 2; let r = 136 + n * 34 + dry * 30, gg = 208 + n * 18 + dry * 6, b = 88 + n * 14; if (e < 2.5) { r = 255; gg = 231; b = 176; } d.set([r, gg, b, 255], o); }
  g.putImageData(im, 0, 0); g.setTransform(S, 0, 0, S, -x0 * S, -z0 * S);
  const R = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(a, b, w, h); }, box = (B, col, label) => { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(B.x0 + 0.8, B.z0 + 0.8, B.x1 - B.x0, B.z1 - B.z0); R(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0, col); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.5; g.strokeRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0); if (label) { g.fillStyle = '#fff'; g.font = '800 7px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, (B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2); } };
  g.strokeStyle = '#d8c9a6'; g.lineCap = 'round'; for (const [a, b, e, f, w] of [[94, -94, 104, -104, 6], [104, -104, 93, -142, 3], [104, -104, 111, -128, 3], [111, -128, 111, -167, 3], [111, -132, 182, -133, 3], [104, -104, 130, -111, 3], [104, -167, 104, -228, 3.4], [172, -167, 172, -228, 3.4], [84, -228.5, 208, -228.5, 4]]) { g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(e, f); g.stroke(); }
  R(108, -183.5, 60, 16.5, '#dccdb2'); g.fillStyle = '#ffeccb'; g.beginPath(); g.arc(104, -104, 9, 0, 7); g.fill();
  for (const Ct of COURTS) { R(Ct.x - Ct.w, Ct.z - Ct.d, Ct.w * 2, Ct.d * 2, '#e88d3a'); R(Ct.x - Ct.w + 1, Ct.z - Ct.d + 1, Ct.w * 2 - 2, Ct.d * 2 - 2, '#3d7ec9'); }
  R(STADIUM.x - STADIUM.w - 3.5, STADIUM.z - STADIUM.d - 3, STADIUM.w * 2 + 7, STADIUM.d * 2 + 6, '#c0533a'); R(STADIUM.x - STADIUM.w, STADIUM.z - STADIUM.d, STADIUM.w * 2, STADIUM.d * 2, '#4caf50'); g.strokeStyle = '#fff'; g.lineWidth = 0.4; g.strokeRect(STADIUM.x - STADIUM.w + 0.6, STADIUM.z - STADIUM.d + 0.6, STADIUM.w * 2 - 1.2, STADIUM.d * 2 - 1.2);
  box(LAB, '#5c8fd6'); box(HALL, '#3f6fb5'); for (const w of WINGS) box(w, '#c0453a', 'DÃY ' + w.name);
  g.fillStyle = 'rgba(44,94,48,.85)'; for (const cl of W.colliders) if (cl.r === 0.5 && C2.some((q) => Math.hypot(cl.x - q.x, cl.z - q.z) < q.r)) { g.beginPath(); g.arc(cl.x, cl.z, 1.5, 0, 7); g.fill(); }
  return (sch2 = { c, x0, x1, z0, z1 });
}
function drawZonesOn(g, k, rot) {
  g.strokeStyle = '#bcaaa4'; g.lineWidth = Math.max(3, 6 * k); g.beginPath(); g.moveTo(BRIDGE.a[0] * k, BRIDGE.a[1] * k); g.lineTo(BRIDGE.b[0] * k, BRIDGE.b[1] * k); g.stroke();
  const t2 = school2Image(); g.drawImage(t2.c, t2.x0 * k, t2.z0 * k, (t2.x1 - t2.x0) * k, (t2.z1 - t2.z0) * k);
  const ti = terrainImage(); if (ti) g.drawImage(ti, -ISLAND_R * k, -ISLAND_R * k, 2 * ISLAND_R * k, 2 * ISLAND_R * k); else { g.fillStyle = '#9ada60'; g.beginPath(); g.arc(0, 0, ISLAND_R * k, 0, 7); g.fill(); }
  g.fillStyle = '#ffeccb'; g.beginPath(); g.arc(0, 0, 7 * k, 0, 7); g.fill();
  { const I = HOMEI, B = HOME_BRIDGE; g.strokeStyle = '#a77b52'; g.lineWidth = Math.max(2, 2.6 * k); g.beginPath(); g.moveTo(B.a[0] * k, B.a[1] * k); g.lineTo(B.b[0] * k, B.b[1] * k); g.stroke(); g.fillStyle = '#ecd9a8'; g.beginPath(); g.arc(I.x * k, I.z * k, (I.r + 1.5) * k, 0, 7); g.fill(); g.fillStyle = '#7fb069'; g.beginPath(); g.arc(I.x * k, I.z * k, (I.r - 2.5) * k, 0, 7); g.fill(); g.fillStyle = '#c0533a'; g.save(); g.translate((I.x + Math.cos(Math.atan2(I.z, I.x)) * 2.5) * k, (I.z + Math.sin(Math.atan2(I.z, I.x)) * 2.5) * k); g.rotate(-Math.atan2(I.z, I.x) + Math.PI / 2); g.fillRect(-4.5 * k, -4 * k, 9 * k, 8 * k); g.restore(); }
  g.fillStyle = '#f0cd98'; g.fillRect((ZONES.farm.pos[0] - 14) * k, (ZONES.farm.pos[1] - 11) * k, 28 * k, 22 * k);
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
const bigMap = createMap({ W, P, ZONES, ISLANDS, SHORT, ACT, esc, $, zonesOn: drawZonesOn, friends: () => social.list(), path: (x, z) => navHere().find(P.pos.x, P.pos.z, x, z), goTo: (id) => goTo(id), walkTo: (x, z) => walkTo(x, z, null), m3: () => (prefs.map3 === undefined ? !LOW : !!prefs.map3), setM3: (v) => setPref('map3', v), questZone: () => { const X = window.THLXP && me; const q = X && trackOf([...THLXP.state().quests, ...THLXP.week().quests], prefs.track); return !q ? '' : q.go === 'ic3' ? 'study' : q.go === 'island' ? { arena: 'arena', table: 'games', farm: 'farm', closet: 'closet' }[q.task] || '' : ''; } });
const openMap = () => bigMap.open();

// ---------- HUD ----------
function drawMe() { hud.me(me, levelInfo(me.xp), myLook()); }
// XP cả lớp góp trong tuần (bảng xếp hạng có sẵn, tải lại sau 10 phút để giữ hạn mức Firebase miễn phí)
let classGoal = null, goalAt = 0;
// thầy cô cố định giờ, thời tiết cho cả lớp (qua LAN); mất kết nối thoáng qua thì giữ nguyên
async function loadSky() { if (!api || !api.sky || document.hidden) return; const v = await api.sky().catch(() => undefined); if (v !== undefined) sky.setLock(v); }
let linkOff = false; async function loadFilm() { if (!api || !api.film || document.hidden) return; const v = await api.film().catch(() => undefined); if (v !== undefined) linkOff = v === 'off'; }
async function loadAud() { if (!api || !api.aud || document.hidden) return; const a = await api.aud().catch(() => undefined); if (a !== undefined) classAudio(a); }
// thầy cô đặt chế độ âm thanh cho lớp: chỉ làm nhỏ đi. Rời lớp (null) thì trả đúng thiết lập riêng của em
function classAudio(a) { const was = audio.cls; if (!audio.setClass(a)) return; const n = audio.cls; soundIcon(); if (n && (!was || was.m !== n.m)) { audio.sfx('teacher'); toast(`🔔 Thầy cô đặt âm thanh lớp: ${CLASS[n.m][0]}`, 4200); } else if (!n && was) toast('Âm thanh trở lại như em đã chọn', 2600); if (document.querySelector('.g-set [data-tab=sound][aria-selected=true]')) settings.open('sound'); }
async function loadGoal() {
  if (!me || !me.u || !api || !api.rank || Date.now() - goalAt < 600000) return; goalAt = Date.now();
  const H = (window.THLXP && THLXP.days()) || {}, d = new Date(); let w = 0; for (let i = (d.getDay() + 6) % 7; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i); w += H[x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate()] || 0; }
  const r = await api.rank({ u: me.u, x: me.xp || 0, w }).catch(() => null), B = r && r.ok && r.cls && r.cls.week; if (!B || !Number.isFinite(B.sum)) { goalAt = Date.now() - 540000; return; } // hỏng mạng hoặc máy thầy cô bản cũ: một phút sau thử lại
  classGoal = { sum: B.sum, n: B.n }; if ((B.mine || B.top.some((x) => x.me)) && window.THLXP && THLXP.classGoal(B.sum, me)) { saveMe(); drawMe(); toast('🎉 Cả lớp vừa chạm mốc XP tuần này! Em được thưởng vì đã góp sức', 5000); }
}
function goQuest(id) { const q = [...THLXP.state().quests, ...THLXP.week().quests].find((x) => x.id === id); if (!q) return; if (q.go === 'ic3') return goTo('study'); if (q.go === 'island') return q.task === 'arena' ? goTo('arena') : q.task === 'table' ? goTo('games') : q.task === 'farm' ? goTo('farm') : q.task === 'closet' ? goTo('closet') : toast(q.t); toast('Nhiệm vụ này làm ở phòng học bên ngoài Đảo, đang mở…'); setTimeout(() => (location.href = THLXP.link(q.go, 2)), 600); }
function drawQuest() { const X = window.THLXP && me; hud.quest(X ? THLXP.state() : null, X ? THLXP.week().quests : [], quests ? quests.ready() : 0); hud.count('quest', quests ? quests.ready() : 0); }
// Mất mạng khi đang trên Đảo: khoá di chuyển, thử nối lại 30 giây, không được thì về màn hình chính
const NET_GRACE = 30;
let netLost = 0, netBusy = false;
async function netWatch() {
  if (!api || !api.net || netBusy || !me) return; netBusy = true;
  const n = await api.net().catch(() => ({ mode: 'offline' })); netBusy = false;
  const ov = $('#netOv') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'netOv', className: 'net-ov', hidden: true }));
  if (n.mode !== 'offline') { if (netLost) { const w = api.accWho ? await api.accWho().catch(() => ({})) : { u: meKey }; if (w.u !== meKey) { location.reload(); return; } netLost = 0; ov.hidden = true; P.lock = !!document.querySelector('.mn-ov:not([hidden]),.tb-ov:not([hidden]),.md-ov:not([hidden]),.home-ov'); toast('✅ Đã kết nối lại'); /* đang mở trò chơi thì đảo vẫn khoá, kẻo nhân vật chạy trong nền */ } return; } // nối lại: xác thực lại phiên, sai thì về màn đăng nhập
  if (!netLost) netLost = Date.now(); if (minis) minis.pause(); // trò một mình tạm dừng, nối lại rồi chơi tiếp
  const left = Math.max(0, NET_GRACE - Math.round((Date.now() - netLost) / 1000)); P.lock = true;
  ov.hidden = false; ov.innerHTML = `<div class="pane"><div class="spin"></div><h3>Đang kết nối lại…</h3><p>Mất kết nối tới máy giáo viên / Internet. Còn <b>${left}</b> giây.</p><p class="muted">Tiến độ đã lưu trên máy em; phần thưởng chỉ được cộng khi máy chủ xác nhận.</p></div>`;
  if (!left) { try { sessionStorage.setItem('thl.offmsg', 'Đã rời đảo vì mất kết nối quá 30 giây. IT Island yêu cầu kết nối mạng. Bạn vẫn có thể sử dụng các phòng thực hành và nội dung học tập ngoại tuyến.'); } catch {} location.href = '../../index.html'; }
}
async function drawNet() {
  if (!api) return hud.net({ n: 0, on: false, text: 'Chơi một máy' });
  const s = await api.status(), v = social.via, n = social.count;
  hud.net({ n, on: s.connected || v === 'internet' || v === 'lan', lost: !!netLost, text: netLost ? 'Đang mất kết nối, đảo tự nối lại' : v === 'lan' ? (s.connected ? 'Đã nối máy thầy cô' : 'Chơi cùng wifi') : v === 'internet' ? 'Chơi qua Internet' : s.connected ? 'Đã nối máy thầy cô' : 'Chơi một mình' });
}
function drawActs() { hud.acts({ riding, viewName: VIEWS[view.mode], snow: snowy(), fw: secret && secret.unlocked() }); drawBagBtn(); hud.count('quest', quests ? quests.ready() : 0); if (phone) phone.badge(); }
// Pháo hoa: camera lùi ra sau lưng nhân vật, hạ thấp và ngước lên bầu trời; hết màn bắn thì trượt về góc cũ
const topFov = () => 32 + 12 * Math.min(1, Math.max(0, (0.9 - camera.aspect) / 0.35)); // màn dựng đứng hẹp ngang: mở ống kính để thấy hai bên
function fov(f, k) { camera.fov += (f - camera.fov) * k; camera.updateProjectionMatrix(); }
function fwCam(dt) {
  const k = 1 - Math.exp(-dt * 1.8), ang = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  fwView.t += dt; if (!fwView.back && (fwView.t > 12 || snap)) { fwView.back = fwView.t; cam.focus = null; document.body.classList.remove('fwview'); P.lock = false; }
  if (fwView.back) { const S = fwView.save; fov(topFov(), k); cam.yaw = ang(cam.yaw, S.yaw); cam.pitch += (S.pitch - cam.pitch) * k; cam.dist += (S.dist - cam.dist) * k; if (fwView.t - fwView.back > 2.2 || snap) { Object.assign(cam, S); fov(topFov(), 1); fwView = null; } return; }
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
      selfieCam(); camera.updateMatrixWorld(); drawScene();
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

const showHUD = (on) => hud.show(on);

// ---------- âm thanh nhỏ ----------

export function tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.15) { audio.tone(freqs, dur, type, gap, vol); }
const soundIcon = () => hud.sound(!audio.muted);
// ---------- giao diện khi chơi (hud.js): ở đây chỉ nối nút với việc thật ----------
let sets = null, setsAt = 0; // đề và lời nhắn thầy cô giao: hỏi lúc vào đảo, lúc mở sổ nhiệm vụ, và mỗi 2 phút khi có máy thầy cô (LAN)
async function loadSets(force) { if (!api || !api.sets || !me || (!force && Date.now() - setsAt < 60000)) return; setsAt = Date.now(); const r = await api.sets().catch(() => null), L = r && Array.isArray(r.sets) ? r.sets : null; if (!L) return; const d = todayKey(); sets = L.filter((x) => x.kind !== 'lesson' && x.kind !== 'notice' && x.kind !== 'office' && !(('T-' + x.id) in (me.best || {}))); hud.notices(L.filter((x) => x.kind === 'notice' && x.notice && (!x.due || x.due >= d)).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 3)); }
setInterval(() => { if (!document.hidden && social.via === 'lan') loadSets(); }, 120000);
const run = {
  me: () => openMe(), map: () => openMap(), quest: () => { loadSets(true).then(() => { if (document.querySelector('#ovModal:not([hidden]) [data-tab=gv][aria-selected=true]')) quests.open(); }); quests.open(); }, bag: () => openBag(), closet: () => openCloset(), shop: () => openShop(), wallet: () => wallet.openWallet(), badge: () => wallet.openBadges(), phone: () => phone && phone.open(), people: () => me && people.list(), emote: () => openPop('emote'), chat: () => openPop('chat'), ride: () => toggleRide(),
  study: () => goTo('study'), arena: () => goTo('arena'), board: () => showBoard(), farm: () => goTo('farm'), house: () => goTo('house'), garage: () => goTo('garage'), hi5: highFive, pet: () => petUI && petUI.open(), snow: () => people.snow(), snap: openSelfie, view: () => { setView(nextView(view.mode)); drawActs(); }, fw: () => secret.launch(), help: () => help(),
  home: () => { document.body.classList.add('leaving'); setTimeout(() => (location.href = '../../index.html'), 150); }, settings: (t) => settings.open(t), sound: () => { audio.set('on', !audio.cfg.on); soundIcon(); },
};
const hooray = (t, s, i) => { cheer(t, s, i); audio.sfx(i === 'trophy' ? 'level' : 'achieve'); if (player) { vfx.level(P.pos.x, P.ground, P.pos.z); if (i === 'trophy' && !P.lock && !riding) emote('cheer', 1800, 'none'); } };
wallet = createWallet({ api, esc, modal, audio, store, rt, reward, key: () => meKey, me: () => { loadMe(); return me; }, shop: (t) => openShop(t), wear: (k) => wearNow(k), nameOf: (k) => nameKey(k), iconOf: (k) => iconKey(k), change: () => { if (!me || !player) return; const L = myLook(), C = wallet.clean(L); if (JSON.stringify(L) !== JSON.stringify(C)) { saveLook(C); spawnPlayer(); drawMe(); arena.lookChanged(); } if (closet && closet.sync) closet.sync(); if (petUI) petUI.reconcile(); if (visit && visit.home && !visit.home.visit) visit.home.redraw(); } });
const hud = createHud({ esc, portrait, store, modal, run, setPref, cheer: hooray, refocus: () => refocus(), prefs: () => prefs, goQuest, busy: () => !!topOv(), redraw: () => { drawQuest(); drawActs(); } });
const lookUI = () => { const c = document.body.classList; c.toggle('calm', !!prefs.calm || LOW); c.toggle('sharp', !!prefs.sharp); c.toggle('fewfx', !!prefs.fewfx); c.toggle('noshake', !!prefs.noshake); document.body.style.setProperty('--ui', prefs.zoom || (innerWidth >= 2300 ? 1.3 : 1)); };
lookUI(); hud.mode(prefs.hud || 'full'); soundIcon();
// ---------- cài đặt: âm thanh, thời gian, thời tiết ----------
const settings = createSettings({ perf: () => perfBox(), modal, ico, audio, sky, toast, prefs, setPref, store, weak: WEAK, tiny: BARE, low: LOW, PHASES, SHOWS, WEATHER, VIEWS, TRACKS, view: () => view.mode, setView: (v) => { setView(v, true); drawActs(); }, hud: (m) => hud.mode(m), look: lookUI, sound: soundIcon, redraw: () => { drawQuest(); drawActs(); }, reload: () => { savePos(); location.reload(); }, studio: () => { savePos(); location.href = 'studio.html'; }, close: () => { $('#ovModal').hidden = true; },
  sunShow: (v) => { cam.yaw = v === 'rise' ? -Math.PI / 2 : Math.PI / 2; cam.pitch = 0.1; cam.dist = Math.max(cam.dist, 14); toast(v === 'rise' ? 'Mặt trời mọc ở phía Đông, chiếu lại liên tục. Chọn Giờ thật để trở về.' : 'Mặt trời lặn xuống biển phía Tây. Ra bãi biển ngồi ghế ngắm cho đẹp nhé!', 5000); } });
function drawSky() { hud.sky(sky.label(), W.fireLight > 0.45); }
function help() {
  const k = (t) => t.split(' ').map((x) => `<kbd>${x}</kbd>`).join(''), hot = prefs.hotkeys ? '' : ' (bật Phím tắt nhanh trong Cài đặt)', card = (i, t, L) => `<section>${ico(i, 44)}<div><h3>${t}</h3>${L.map((x) => `<p>${x}</p>`).join('')}</div></section>`;
  modal(`<header class="g-h"><h2>Cách chơi</h2><button class="pc-x" data-x aria-label="Đóng">×</button></header><div class="g-scroll g-help">
    ${card('person', 'Đi lại', [`${k('W A S D')} hoặc bấm chuột xuống đất để đi. Giữ ${k('Shift')} để chạy.`, `${k('Space')} để nhảy. Có cánh thì bấm thêm để vỗ cánh, có ba lô phản lực thì giữ để bay.`])}
    ${card('eye', 'Nhìn quanh', [`Kéo chuột hoặc bấm ${k('Q R')} để xoay, lăn chuột để lại gần.`, `${k('P')} đổi góc nhìn: trên cao, sau lưng, bằng mắt nhân vật.`])}
    ${card('hand', 'Tương tác', [`Đến gần rồi bấm ${k('E')}: ngồi ghế, câu cá, đánh đàn, mở cửa…`, `${k('M')} mở bản đồ, chọn một nơi là nhân vật tự đi tới.`])}
    ${card('bike', 'Đi xe', [`Giữ ${k('V')} để lên hoặc xuống xe. Chọn xe ở Trạm xe, lên cấp thì mở thêm xe.`])}
    ${card('people', 'Cùng bạn', [`Bấm vào một bạn để nắm tay, đập tay, nhắn câu có sẵn.`, `Tặng rau quả trong Túi đồ khi đứng gần bạn. ${k('1–6')} biểu cảm, ${k('C')} nói, ${k('F')} đập tay${hot}.`, 'Các máy chung wifi, cùng lớp thì tự thấy nhau. Lần đầu máy hỏi quyền mạng, em chọn Cho phép.'])}
    ${card('school', 'Đảo Học đường', [`Qua cầu phía Đông Bắc. Phòng tin học có 48 máy: ôn luyện, gõ phím, lắp ráp, chơi trò pixel khi bài kiểm tra IC3 trong ngày đạt ${gamePass(me.class)} điểm.`])}
    ${card('sun', 'Bầu trời', ['Ngày đêm theo giờ thật. Bấm ô giờ ở trên cùng để xem mặt trời mọc, lặn hoặc đổi thời tiết.'])}
    ${card('aura', 'Bí mật', ['Bãi biển phía tây có cá heo, ngoài khơi có cá voi. Nghe nói còn một nhiệm vụ bí mật…'])}
    <p class="g-fine">Mô hình 3D. Thú cưng: Quaternius, Vuena (CC0). Xe: vicent091036, Eric Chadwick/Khronos, metarex.4d, IsaacOldton, vecarz, Jiaxing, DevanirGrau, Pojan, Lukáš Eršil (CC BY 4.0); tyrant monkey, thecali, piopis (CC0). Chi tiết trong models/CREDITS.txt.</p></div>`, 'g-big');
}
function modal(html, cls = 'dlg') {
  html = html.replace(/<div class="big">([^<]+)<\/div>/, (_, e) => `<div class="big">${ico(e, 64)}</div>`);
  const o = $('#ovModal'); o.innerHTML = `<div class="pane ${cls}">${html}</div>`; if (o.hidden) audio.sfx('open'); o.hidden = false; $('#prompt').hidden = true; $('#pop').hidden = true; promptKey = '';
  o.onclick = (e) => { if (e.target === o || e.target.closest('[data-x]')) o.hidden = true; };
  return o.firstElementChild;
}
function closeOverlays() {
  if (phone && phone.isOpen) return phone.close(); if (minis && minis.isOpen) return minis.close();
  if (!$('#ovStudy').hidden) return closeStudy();
  if (!$('#ovFrame').hidden) { $('#ovFrame').hidden = true; $('#ovFrame').innerHTML = ''; acts.standUp(); return; }
  if (!$('#ovCloset').hidden) return closeCloset(false);
  if (!$('#ovMap').hidden) return bigMap.close();
  if (!$('#ovModal').hidden) { $('#ovModal').hidden = true; return; }
  arena.escape();
}

// ======================= ĐĂNG NHẬP =======================
function viewLogin(q = '?go=island', why = '') { showHUD(false); if (why) try { sessionStorage.setItem('thl.outmsg', why); } catch {} location.replace('../../login.html' + q); } // màn đăng nhập chung: src/login.html
// đưa tiến độ lên mạng (nếu thầy cô bật Internet) để về nhà chơi tiếp; 60 giây/lần
const pushProf = () => push(); // src/ui/bag.js: gồm cả dữ liệu các phòng học
setInterval(pushProf, 60000);
// vừa gộp hồ sơ từ máy khác (cùng tài khoản mở hai nơi): đọc lại để lần lưu sau không đè mất
addEventListener('thl-prof', (e) => { if (me && e.detail.u === meKey) { loadMe(); drawMe(); if (pets) pets.sync(); } });
// nhớ vị trí nhân vật (5 giây/lần và khi đóng app) để lần sau vào lại đứng đúng chỗ cũ
function savePos() { if (!me || !player || !P.pos) return; me.pos = { x: Math.round(P.pos.x * 100) / 100, z: Math.round(P.pos.z * 100) / 100, y: Math.round(Math.max(P.ground || 0, 0) * 100) / 100, f: Math.round(P.face * 100) / 100 }; saveMe(); }
setInterval(savePos, 5000); addEventListener('beforeunload', savePos);
// màn chờ chỉ mở khi đủ hai việc: em đã vào lớp VÀ đảo đã vẽ được. Trước đây xong một việc là mở nên có lúc thấy nền xanh trống
let entered = false, booted = false; const ldOpen = () => { if (entered && booted) window.ldDone(); };
function enter(firstTime) {
  farm.setUser(meKey); garden.setUser(meKey);
  spawnPlayer(); P.pos.set(0, 0, 9); P.face = 0; if (W.buildMyHouse) (fixHome(me), W.buildMyHouse(meKey, me.name, me.home));
  const sp = me.pos; /* vào lại đứng đúng chỗ lần trước thoát */
  if (sp && [sp.x, sp.z, sp.y].every(Number.isFinite) && Math.abs(sp.x) < 600 && Math.abs(sp.z) < 600) { P.pos.set(sp.x, 0, sp.z); P.y = Math.max(0, sp.y); P.face = sp.f || 0; collide(P.pos, 0.55); }
  setView(prefs.view, true); // góc nhìn em chọn lần trước
  showHUD(true); drawMe(); drawQuest(); drawActs(); drawNet(); refreshBoard();
  if (firstTime) { saveLook({ ...DEFAULT, animal: ['panda', 'fox', 'rabbit', 'cat', 'dog', 'bear', 'tiger', 'penguin'][Math.floor(Math.random() * 8)] }); setTimeout(() => openCloset(true), 400); }
  else if (!store.get('thl.ic3.helped4', false)) { store.set('thl.ic3.helped4', true); help(); }
  else if (!store.get('thl.ic3.animal1', false)) { store.set('thl.ic3.animal1', true); if (myLook().animal === 'none') setTimeout(() => { openCloset(); toast('Đảo có 12 nhân vật thú bông. Chọn một bạn em thích, hoặc bấm Huỷ để giữ nhân vật cũ', 7000); }, 700); }
  wallet.load(); wallet.hud(); setTimeout(wallet.refresh, 3000 + Math.random() * 2000); rt.start(); arena.resume(); setTimeout(loadGoal, 12000); setTimeout(loadSky, 4000); setTimeout(loadSets, 2500); if (window.gfxBack) toast('Thiết lập đồ hoạ vừa chọn không chạy được trên máy này, đảo đã trả lại lựa chọn cũ', 7000); setTimeout(() => localStorage.removeItem('thl.ic3.gfxTry'), 6000); setInterval(loadSky, 20000); loadAud(); setInterval(loadAud, 5000); loadFilm(); setInterval(loadFilm, 8000);
  entered = true; ldOpen(); const go = new URLSearchParams(location.search).get('go'); // trang Khám phá mở thẳng một nơi: ?go=arena
  if (go && !firstTime && !arena.active()) setTimeout(() => goTo(go), 900);
}

// ======================= KHU ÔN LUYỆN =======================
function openStudy() {
  const f = $('#studyFrame');
  if (!f.src) f.src = '../ic3.html?embed=1';
  else try { saveMe(); f.contentWindow.__ic3 && (f.contentWindow.__ic3.reload ? f.contentWindow.__ic3.reload() : f.contentWindow.__ic3.viewHome()); } catch {}
  audio.frame(true); $('#ovStudy').hidden = false; $('#prompt').hidden = true; near = null;
}
function closeStudy() { loadMe(); setTimeout(() => drawQuest(), 0);
  audio.frame(false); $('#ovStudy').hidden = true; refocus();
  const old = me.xp; loadMe(); if (!me) return viewLogin();
  drawMe(); drawQuest(); refreshBoard();
  if (me.xp > old) { toast(`⭐ +${me.xp - old} XP từ ôn luyện!`); audio.sfx('success'); }
  if (todayExam() >= gamePass(me.class) && !store.get('thl.ic3.unlockSeen', {})[todayKey() + meKey]) { const x = store.get('thl.ic3.unlockSeen', {}); x[todayKey() + meKey] = 1; store.set('thl.ic3.unlockSeen', x); setTimeout(() => { toast(`🎮 Tuyệt vời! Em đạt ${todayExam()} điểm – đã mở khoá trò chơi ở Phòng tin học hôm nay!`, 5000); audio.sfx('gameUnlock'); }, 800); }
  P.pos.add(new THREE.Vector3(Math.sin(P.face), 0, Math.cos(P.face)).multiplyScalar(-2.5)); collide(P.pos, 0.55);
}
addEventListener('message', (e) => { if (e.data === 'ic3-close') closeStudy(); if (e.data === 'ic3-logout') { viewLogin('?out'); } });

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
  const draw = (rows, val, note) => { const mine = (x) => x.name.toLowerCase() === me.name.toLowerCase(), top = rows.slice(0, 3), at = rows.findIndex(mine), rest = rows.slice(3, 15);
    const o = modal(`<header class="g-h"><h2>Bảng vàng lớp ${esc(me.class)}</h2><button class="pc-x" data-x aria-label="Đóng">×</button></header><div class="g-seg wide" role="tablist"><button role="tab" data-tab="xp" aria-selected="${tab === 'xp'}">Điểm XP</button><button role="tab" data-tab="typing" aria-selected="${tab === 'typing'}">Gõ phím</button></div>
      <div class="g-scroll">${rows.length ? `<ol class="g-pod">${top.map((x, i) => `<li class="p${i + 1} ${mine(x) ? 'me' : ''}"><b>${esc(x.name)}</b><span>${val(x)}</span><i>${i + 1}</i></li>`).join('')}</ol><ol class="g-rank" start="4">${rest.map((x, i) => `<li class="${mine(x) ? 'me' : ''}"><i>${i + 4}</i><b>${esc(x.name)}</b><span>${val(x)}</span></li>`).join('')}${at >= 15 ? `<li class="me"><i>${at + 1}</i><b>${esc(me.name)}</b><span>${val(rows[at])}</span></li>` : ''}</ol>` : `<div class="g-empty">${ico('trophy', 80)}<p>Chưa có ai trên bảng. Em ôn luyện để là người đầu tiên nhé.</p></div>`}</div><p class="g-fine">${note}</p>`, 'g-big g-board');
    o.onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b && b.dataset.tab !== tab) showBoard(b.dataset.tab); }; };
  if (tab === 'typing') return typingRows().then(({ rows, net }) => draw(rows, (x) => `${x.wpm} từ/phút, đúng ${x.acc}%`, `${net ? 'Kỷ lục của cả lớp.' : 'Kỷ lục trên máy này.'} Luyện gõ ở Phòng tin học, ngồi vào máy rồi chọn Luyện gõ phím.`));
  refreshBoard().then(() => draw(boardRows, (x) => `${x.xp} XP`, 'Xếp theo XP học và chơi, không phải điểm kiểm tra.'));
}

// ======================= TỦ ĐỒ THỜI TRANG =======================
let closet = null;
const plainT = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
// closet.L: bộ đồ sẽ lưu (chỉ gồm món đã có). closet.T: món đang mặc THỬ trong Cửa hàng, chỉ thay trên hình, không bao giờ được lưu.
// Cửa hàng và Túi đồ: cùng một khung, một cảnh 3D. Cửa hàng xem, mặc thử, mua; Túi đồ thay món đã có rồi lưu.
// Nhóm lớn → mục nhỏ → bộ sưu tập. Mục: [khoá, tên, các loại trong danh mục]
const GROUPS = [['toi', 'Nhân vật', 'cow', [['animal', 'Nhân vật', ['animal']], ['face', 'Mặt, màu da', ['face', 'skin']], ['badge', 'Bảng tên', ['badge']], ['sets', 'Bộ đã lưu', []]]],
  ['do', 'Quần áo', 'shirt', [['top', 'Áo, váy', ['top', 'topColor', 'print']], ['bottom', 'Quần', ['bottom', 'bottomColor']], ['shoes', 'Giày', ['shoes', 'shoeColor']]]],
  ['phu', 'Phụ kiện', 'bag', [['hat', 'Mũ', ['hat', 'hatColor']], ['hair', 'Tóc', ['hair', 'hairColor']], ['neck', 'Đeo cổ', ['acc', 'hatColor']], ['glass', 'Kính, mặt', ['acc']], ['pack', 'Balo, cánh', ['back', 'backColor']], ['hand', 'Cầm tay', ['hand']], ['aura', 'Hiệu ứng', ['aura', 'auraColor']]]],
  ['di', 'Đi lại', 'bike', [['ride', 'Xe', ['ride', 'rideColor']], ['walk', 'Dáng đi', ['walk']]]],
  ['chat', 'Chat', 'chat', [['bubble', 'Bong bóng', ['bubble']], ['bframe', 'Khung', ['bframe']], ['emote', 'Biểu cảm', ['emote']], ['frame', 'Khung hồ sơ', ['frame']]]],
  ['dice', 'Xúc xắc', 'dice', [['dice', 'Xúc xắc', ['dice']]]], ['nha', 'Nội thất', 'house', []]];
const SUBS = GROUPS.flatMap(([g, , , S]) => S.map((s) => [...s, g])), OLDTAB = { new: 'top', acc: 'neck', print: 'top', back: 'pack', skin: 'face' };
const NECK = ['scarf', 'bowtie', 'necklace', 'medal', 'pearl', 'khansoc', 'khantam', 'chuong'];
const BOSUU = { top: [['Cơ bản', ['tee', 'polo', 'hoodie', 'jacket', 'sweater', 'raincoat', 'aoni', 'yem', 'overalls', 'cardigan', 'vest', 'flannel', 'shirt', 'blouse', 'hawaii', 'puffer', 'dobien']], ['Váy, đầm', ['dress', 'hoaday', 'yemtho', 'satin', 'princess', 'gown']], ['Thể thao', ['jersey', 'bongda', 'tank', 'tracksuit', 'varsity']], ['Đồng phục', ['uniform', 'sailor', 'chef', 'doctor', 'giaohang', 'phache', 'cuuhoa', 'phicong', 'astro', 'suit', 'tuxedo']], ['Truyền thống', ['aodai', 'aolam', 'yukata', 'cheongsam']], ['Hoá trang', ['ninja', 'hero', 'pirate', 'knight']]], pack: [['Ba lô', ['bag', 'satchel', 'turtlepack', 'basket', 'teddy', 'shell', 'guitar', 'sword', 'jetpack']], ['Cánh', null], ['Áo choàng', ['cape']]] };
const inTab = (t, c, id) => (c !== 'acc' ? true : id === 'none' ? true : NECK.includes(id) === (t === 'neck'));
// thú bông mặc đồ theo ba công tắc wear, legw, feet; bạn học sinh luôn mặc
const ONOFF = { top: 'wear', print: 'wear', topColor: 'wear', bottom: 'legw', bottomColor: 'legw', shoes: 'feet', shoeColor: 'feet' }, KHONG = { top: 'Không mặc áo', bottom: 'Không quần', shoes: 'Chân trần' };
const INDUOC = ['tee', 'hoodie', 'jacket', 'jersey', 'polo', 'sweater', 'aoni'];
const putOn = (L, c, v) => { if (v === 'off' && ONOFF[c]) { L[ONOFF[c]] = 'off'; return L; } L[c] = v; if (ONOFF[c]) L[ONOFF[c]] = 'on'; if (c === 'print' && !INDUOC.includes(L.top)) L.top = 'tee'; return L; };
const isOn = (L, c, v) => (v === 'off' ? L[ONOFF[c]] === 'off' : L[c] === v && (L.animal === 'none' || !ONOFF[c] || L[ONOFF[c]] === 'on'));
const itemsOf = (c) => (c === 'emote' ? Object.keys(SHOP.emote).map((k) => [k, EMOTE_NAME[k], '$']) : CATALOG[c].items);
const nameKey = (key) => { const [c, id] = String(key).split(':'); if (GOODS[c]) return (GOODS[c][id] || [0, key])[1]; const n = (itemsOf(c).find((x) => x[0] === id) || [, key])[1], pre = { frame: 'Khung ', print: 'Hình in ', aura: 'Hiệu ứng ', emote: 'Biểu cảm ', bubble: 'Bong bóng ', bframe: 'Khung chat ', dice: 'Xúc xắc ', walk: 'Dáng đi ' }[c]; return pre ? pre + n[0].toLowerCase() + n.slice(1) : n; }, iconKey = (key, s = 66, L = myLook()) => { const [c, id] = key.split(':'); if (c === 'pet' || c === 'pacc') return petThumb(id, s); if (c === 'furn' || c === 'home') return homeThumb(c === 'home' ? key : id, s); return c === 'emote' ? ico({ bow: 'person', think: 'help', jump: 'muscle', spin: 'carousel', robotd: 'robot' }[id] || 'smile', s) : itemIcon(c, id, L, s); };
const hasKey = (c, id, st) => id === 'off' || (c === 'emote' ? wallet.inv.has('emote:' + id) : unlocked(c, id, st));
function wearNow(key) { const [c, id] = key.split(':'); if (c === 'pet') return petUI.open('own'); if (c === 'pacc') return petUI.open('acc'); if (c === 'furn' || c === 'home') return openMyHome(); if (c === 'emote') return emote(id, 3500, 'pop'); if (!hasKey(c, id, stats())) return toast('Món này chưa vào tủ đồ của em'); if (c === 'ride' && riding) toggleRide(false); saveLook(putOn({ ...myLook() }, c, id)); spawnPlayer(); drawMe(); drawActs(); arena.lookChanged(); audio.sfx('equip'); }
const wardrobe = (f) => { const all = store.get('thl.wardrobe', {}), w = all[meKey] || (all[meKey] = {}); w.fav = Array.isArray(w.fav) ? w.fav : []; w.sets = Array.isArray(w.sets) ? w.sets : []; if (f) { f(w); store.set('thl.wardrobe', all); } return w; };
const openShop = (tab) => { wallet.refresh(); openCloset(false, tab || 'top', true); };
function openCloset(first, tab, shop) {
  $('#prompt').hidden = true; near = null; if (closet) { if (closet.av) disposeAvatar(closet.av); closet = null; }
  const o = $('#ovCloset'), L0 = myLook(); let st = stats(); tab = OLDTAB[tab] || tab; if (!SUBS.some((s) => s[0] === tab)) tab = shop ? 'top' : 'animal';
  closet = { L: { ...L0 }, L0, T: {}, tab, first, shop, q: '', col: 'all', sel: null, zoom: 0.9 };
  o.innerHTML = `<div class="pane closet sh ${shop ? 'shop' : ''}"><header class="sh-h"><div class="sh-sw" role="tablist" aria-label="Cửa hàng hay túi đồ">${first ? '<b>Tạo nhân vật của em</b>' : `<button role="tab" id="clShop" aria-selected="${!!shop}" class="${shop ? 'on' : ''}">Cửa hàng</button><button role="tab" id="clBag" aria-selected="${!shop}" class="${shop ? '' : 'on'}">Tủ đồ</button>`}</div><span class="s-bal" id="clBal" role="status" ${first ? 'hidden' : ''}></span><label class="g-find">${ico('search', 24)}<input id="clQ" type="search" placeholder="Tìm món đồ" aria-label="Tìm món đồ"></label>${first ? '' : '<button class="pc-x" id="clCancel" aria-label="Đóng">×</button>'}</header>
    <nav class="sh-g" id="clTabs" role="tablist" aria-label="Nhóm đồ"></nav><div class="sh-t" id="clSub" role="tablist" aria-label="Mục"></div>
    <div class="sh-m"><div class="stage"><div class="sh-b"><button class="sh-i" id="clPose" title="Tạo dáng" aria-label="Tạo dáng">${ico('smile', 24)}</button><button class="sh-i" id="clSpin" title="Tự xoay" aria-label="Tự xoay" aria-pressed="false">${ico('undo', 24)}</button><button class="sh-i" id="clRide" title="Thử xe" aria-label="Thử xe">${ico('bike', 24)}</button>${shop ? '' : `<button class="sh-i" id="clRnd" title="Ngẫu nhiên" aria-label="Ngẫu nhiên">${ico('dice', 24)}</button>`}</div><canvas id="clCv" aria-label="Nhân vật của em, kéo để xoay"></canvas><div class="sh-chat" id="clChat" hidden></div><p class="sh-k">Kéo để xoay</p><button class="sh-c" id="clCmp" aria-pressed="false" ${first ? 'hidden' : ''}>Xem bộ cũ</button><div class="sh-n" role="status"><b id="clN"></b><small id="clS"></small></div></div>
    <div class="side"><div class="sh-f" id="clCol" role="radiogroup" aria-label="Bộ sưu tập"></div><div class="items" id="clItems"></div></div></div>
    <div class="foot" id="clFoot"></div></div>`;
  o.hidden = false; const my = closet;
  const rr = stage(THREE, 'closet', $('#clCv')), cv = rr.domElement; rr.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1 : 1.5)); rr.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#dfe6f2', 1.9)); const dl = new THREE.DirectionalLight('#fff4dc', 1.7); dl.position.set(3, 6, 6); sc.add(dl);
  const cm = new THREE.PerspectiveCamera(30, 1, 0.1, 60); cm.position.set(0, 2.3, 12); cm.lookAt(0, 1.5, 0);
  Object.assign(closet, { rr, sc, cm, rot: 0.25, spin: false, rideOn: closet.tab === 'ride' && L0.ride !== 'none' });
  const spinUI = () => $('#clSpin').setAttribute('aria-pressed', closet.spin), sub = () => SUBS.find((s) => s[0] === closet.tab);
  let dg = null; cv.onpointerdown = (e) => { dg = { x: e.clientX, r: closet.rot }; closet.spin = false; spinUI(); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (dg) closet.rot = dg.r + (e.clientX - dg.x) * 0.01; }; cv.onpointerup = () => (dg = null); cv.onwheel = (e) => { e.preventDefault(); closet.zoom = Math.max(0.45, Math.min(1.25, closet.zoom * Math.exp(e.deltaY * 0.0012))); };
  const worn = () => (closet.cmp ? closet.L0 : { ...closet.L, ...closet.T });
  const rebuild = () => { if (closet.av) { sc.remove(closet.av); disposeAvatar(closet.av); } const L = worn(); closet.av = makeAvatar(L, { name: me.name, cls: me.class, school: me.school }, true); closet.av.userData.pose = closet.pose || 'idle'; if (closet.tab === 'walk') { closet.av.userData.speed = 0.8; closet.av.userData.mps = 3; } if (closet.rideOn && L.ride !== 'none') setRiding(closet.av, true); sc.add(closet.av); o.querySelector('.stage').dataset.frame = L.frame;
    const chat = ['bubble', 'bframe'].includes(closet.tab), C = $('#clChat'); C.hidden = !chat; o.querySelector('.stage').classList.toggle('noi', chat); if (chat) C.innerHTML = `<div class="sh-ca"><i>${portrait({ animal: 'rabbit' }, 44)}</i><span class="say">Kiểu chat mới xinh ghê!</span></div><div class="sh-ca toi"><span class="${sayCls(L)}">Xin chào cả lớp, mình mới đổi nè!</span><i>${portrait(L, 44)}</i></div>`;
    $('#clCmp').setAttribute('aria-pressed', !!closet.cmp); $('#clCmp').textContent = closet.cmp ? 'Xem bộ mới' : 'Xem bộ cũ'; $('#clCmp').hidden = first || (!closet.cmp && JSON.stringify(worn()) === JSON.stringify(closet.L0)); };
  closet.rebuild = rebuild; rebuild();
  const shown = (s) => (shop ? !['animal', 'face', 'badge', 'sets'].includes(s[0]) : s[0] !== 'emote') && !(first && s[0] === 'sets') && !(closet.L.animal !== 'none' && ['hair', 'face'].includes(s[0]) && !(shop && s[0] === 'hair'));
  const tabs = () => { const g = sub()[3]; $('#clTabs').innerHTML = GROUPS.filter((G) => (G[0] === 'nha' ? !first : G[3].some((s) => shown(s)))).map(([k, t, i]) => `<button role="tab" aria-selected="${g === k}" data-g="${k}" class="${g === k ? 'on' : ''} g-${k}">${ico(i, 32)}<span>${t}</span></button>`).join(''); const S = SUBS.filter((s) => s[3] === g && shown(s)); $('#clSub').innerHTML = S.length > 1 ? S.map(([k, t]) => `<button role="tab" aria-selected="${closet.tab === k}" data-t="${k}" class="${closet.tab === k ? 'on' : ''}">${t}</button>`).join('') : ''; };
  const cols = () => { const c = BOSUU[closet.tab] || [], L = [['all', 'Tất cả'], ...c.map(([n], i) => [String(i), n]), ...(shop ? [['moi', 'Hàng mới'], ['du', 'Đủ Coin'], ['chua', 'Chưa có']] : first ? [] : [['yeu', 'Yêu thích']])]; if (!L.some(([k]) => k === closet.col)) closet.col = 'all'; $('#clCol').innerHTML = closet.tab === 'sets' ? '' : L.map(([k, t]) => `<button role="radio" data-o="${k}" aria-checked="${closet.col === k}" class="${closet.col === k ? 'on' : ''}">${t}</button>`).join(''); };
  const sets = () => { const w = wardrobe(); return `<div class="o-list">${w.sets.map((s, i) => `<div class="o-card"><span class="pv">${portrait(sanitize(s.L), 96)}</span><b>${esc(s.n)}</b><div><button class="btn sm" data-wear="${i}">Mặc</button><button class="btn ghost sm" data-del="${i}" aria-label="Xoá ${esc(s.n)}">Xoá</button></div></div>`).join('')}${w.sets.length < 8 ? '<div class="o-card new"><b>Bộ đang mặc thử trên hình</b><button class="btn sm" data-keep>Lưu thành bộ mới</button></div>' : ''}</div>`; };
  const pill = (c, id, L) => { if (isOn(L, c, id)) return '<small class="st on">Đang dùng</small>'; if (hasKey(c, id, st)) return `<small class="st ok">${shop && !priceOf(c + ':' + id) ? 'Miễn phí' : 'Đã có'}</small>`; const p = priceOf(c + ':' + id), n = c === 'emote' ? { own: '$' } : itemNeed(c, id); return p ? `<small class="st gia ${wallet.on && wallet.bal < p ? 'no' : ''}">${coin(p, 18)}</small>` : `<small class="st">${esc(needText(n))}</small>`; };
  const face = (c, id) => (c === 'bubble' || c === 'bframe' ? `<span class="${sayCls({ ...closet.L, [c]: id })} thu">Xin chào!</span>` : c === 'emote' ? iconKey(c + ':' + id, 74) : lazyIcon(id === 'off' ? ONOFF[c] : c, id, closet.L, 104));
  const items = () => {
    const q = plainT(closet.q.trim()), t = sub(), cats = q ? Object.keys(CATALOG).filter((c) => !['wear', 'legw', 'feet', 'badge'].includes(c) && CATALOG[c].items && (!shop || c !== 'animal')) : t[2]; $('#clItems').scrollTop = 0; if (closet.tab === 'sets' && !q) return void ($('#clItems').innerHTML = sets());
    const fav = shop ? [] : wardrobe().fav, k0 = closet.col, sets2 = (BOSUU[closet.tab] || [])[+k0], V = { ...closet.L, ...closet.T };
    const part = (c) => { const C = c === 'emote' ? { label: 'Biểu cảm' } : CATALOG[c];
      if (C.colors) return shop || k0 !== 'all' || q ? '' : `<h5>${C.label}</h5><div class="sw">${C.colors.map((col, i) => `<button data-c="${c}" data-v="${col}" class="${closet.L[c] === col ? 'on' : ''}" style="background:${col}" aria-label="${C.label} màu ${i + 1}"></button>`).join('')}</div>`;
      let G = itemsOf(c).filter(([id, name]) => { const ok = hasKey(c, id, st), p = priceOf(c + ':' + id); if (q) { if (!plainT(name).includes(q)) return false; } else { if (!inTab(closet.tab, c, id)) return false; if (c === 'print' && k0 !== 'all' && k0 !== 'moi' && k0 !== 'yeu' && k0 !== 'du' && k0 !== 'chua') return false; if (sets2 && c !== 'print') { const L = sets2[1]; if (L ? !L.includes(id) : !FLY_BACKS.includes(id)) return false; } if (k0 === 'moi' && !(SHOP[c] && SHOP[c][id])) return false; if (k0 === 'yeu' && !fav.includes(c + ':' + id)) return false; if (k0 === 'du' && (ok || !p || p > wallet.bal)) return false; if (k0 === 'chua' && ok) return false; } return shop || ok; });
      if (shop) G = G.map((x, i) => [x, hasKey(c, x[0], st) ? -1e4 + i : priceOf(c + ':' + x[0]) || 1e6 + i]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
      if (!q && KHONG[c] && closet.L.animal !== 'none' && k0 === 'all') G = [['off', KHONG[c]], ...G]; if (!G.length) return '';
      return `${cats.filter((x) => x === 'emote' || CATALOG[x].items).length > 1 ? `<h5>${C.label.replace(/ \(.*/, '')}</h5>` : ''}<div class="grid">${G.map(([id, name]) => { const k = c + ':' + id, ok = hasKey(c, id, st), on = shop ? (closet.sel ? closet.sel.k === k : isOn(V, c, id)) : isOn(V, c, id), f = fav.includes(k);
        const tile = `<button class="it c-${c} ${on ? 'on' : ''} ${ok || priceOf(k) ? '' : 'lock'}" aria-pressed="${on}" data-c="${c}" data-v="${id}"><span class="pv">${face(c, id)}</span><b>${esc(name)}</b>${pill(c, id, closet.L)}</button>`;
        return shop || first || ['none', 'off'].includes(id) ? tile : `<div class="itw">${tile}<button class="fav" data-fav="${k}" aria-pressed="${f}" aria-label="${f ? 'Bỏ yêu thích' : 'Yêu thích'} ${esc(name)}">${ico('heart', 20)}</button></div>`; }).join('')}</div>`; };
    $('#clItems').innerHTML = cats.map(part).join('') || `<p class="g-empty">${k0 === 'yeu' ? 'Chưa có món yêu thích ở mục này. Bấm hình trái tim trên món đồ để thêm.' : k0 === 'du' ? 'Chưa có món nào vừa số Coin của em ở mục này. Học thêm một bài rồi quay lại nhé.' : 'Không có món nào khớp. Em thử mục khác nhé.'}</p>`;
  };
  // tên món đang chọn dưới hình và nút lớn ở chân
  const foot = () => {
    $('#clBal').innerHTML = coin(wallet.bal, 24); const s = closet.sel, f = $('#clFoot'), V = { ...closet.L, ...closet.T }, c = (s && s.c) || sub()[2][0], id = s ? s.id : c && CATALOG[c] && CATALOG[c].items ? (ONOFF[c] && V.animal !== 'none' && V[ONOFF[c]] === 'off' ? 'off' : V[c]) : '', nm = id === 'off' ? KHONG[c] : id ? nameKey(c + ':' + id) : me.name, d = SHOP[c] && SHOP[c][id];
    const ok = !id || hasKey(c, id, st), p = id ? priceOf(c + ':' + id) : 0, n = !id || id === 'off' ? null : c === 'emote' ? { own: '$' } : itemNeed(c, id), using = c !== 'emote' && id && isOn(closet.L, c, id); $('#clN').textContent = nm; $('#clS').textContent = using ? (shop ? 'Đang dùng' : d ? d[2] : 'Đang mặc') : d ? d[2] : ok ? 'Đã có trong túi đồ' : n && n.own === '!' ? 'Quà riêng thầy cô tặng, không bán' : n && !n.own ? `${p ? 'Miễn phí' : 'Chỉ mở'} khi: ${needText(n).toLowerCase()}` : 'Mặc thử, chưa mua';
    if (!shop) { const ch = JSON.stringify(closet.L) !== JSON.stringify(closet.L0); f.innerHTML = `${first ? '' : '<button class="btn ghost" id="clDef">Về mặc định</button>'}<button class="sh-go" id="clSave" ${ch || first ? '' : 'disabled'}>${first ? 'Xong, vào đảo!' : ch ? 'Lưu bộ đồ' : 'Đang dùng'}</button>`; return; }
    f.innerHTML = `<button class="sh-go" ${using && !Object.keys(closet.T).length ? 'disabled' : ''} id="${ok ? 'shWear' : p ? 'shBuy' : 'shNo'}" ${!ok && !p ? 'disabled' : ''}>${c === 'emote' && ok ? 'Xem lại' : using ? 'Đang dùng' : ok ? 'Dùng món này' : p ? (wallet.on && wallet.bal < p ? `Còn thiếu ${coin(p - wallet.bal, 24)}` : `Mua ${coin(p, 24)}`) : esc(needText(n))}</button>`;
  };
  const ask = (html, cls = '') => { const old = o.querySelector('.s-ask'); if (old) old.remove(); if (!html) { const b = $('#clItems .it.on'); if (b) b.focus({ preventScroll: true }); return null; } const d = document.createElement('div'); d.className = 's-ask ' + cls; d.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="skT">${html}</div>`; o.querySelector('.closet').appendChild(d); d.onclick = (e) => { if (e.target === d || e.target.closest('[data-no]')) ask(); }; d.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); ask(); } if (e.key === 'Tab') { const B = [...d.querySelectorAll('button')], i = B.indexOf(document.activeElement); e.preventDefault(); B[(i + (e.shiftKey ? -1 : 1) + B.length) % B.length].focus(); } }; const f = d.querySelector('[data-ok],[data-no]'); if (f) f.focus(); return d; };
  const askBuy = () => { const s = closet.sel, p = priceOf(s.k), left = wallet.bal - p, pv = `<span class="pv">${iconKey(s.k, 104, closet.L)}</span>`, nm = esc(nameKey(s.k)); if (!wallet.on) return ask(`${ico('people', 64)}<h3 id="skT">Chưa đồng bộ</h3><p>Muốn mua, em cần đăng nhập trong mạng lớp khi máy thầy cô đang mở.</p><div class="row"><button class="btn" data-no>Đã hiểu</button></div>`);
    if (left < 0) { const d = ask(`${pv}<h3 id="skT">Còn thiếu ${coin(-left, 24)}</h3><p>${nm} giá ${p.toLocaleString('vi-VN')}, ví em có ${wallet.bal.toLocaleString('vi-VN')}. Một bài ôn luyện mới được 50 Coin, làm bài thầy cô giao được 100.</p><div class="row"><button class="btn ghost" data-no>Để sau</button><button class="btn" data-ok>Đi ôn luyện</button></div>`); d.querySelector('[data-ok]').onclick = () => { closeCloset(false); goTo('study'); }; return; }
    const d = ask(`${pv}<h3 id="skT">Mua ${nm}?</h3><dl><div><dt>Ví hiện có</dt><dd>${coin(wallet.bal)}</dd></div><div><dt>Giá</dt><dd>${coin(p)}</dd></div><div><dt>Còn lại sau khi mua</dt><dd>${coin(left)}</dd></div></dl><div class="row"><button class="btn ghost" data-no>Để sau</button><button class="btn" data-ok>Mua</button></div>`);
    d.querySelector('[data-ok]').onclick = async (e) => { e.target.disabled = true; e.target.textContent = 'Đang mua…'; const r = await wallet.buy(s.k, p); if (closet !== my) return; st = stats(); items(); foot(); if (!r.ok) return ask(`${ico('cross', 60)}<h3 id="skT">Chưa mua được</h3><p>${esc(r.msg || 'Em thử lại nhé.')}</p><div class="row"><button class="btn" data-no>Đóng</button></div>`);
      audio.sfx('unlock'); const w = ask(`${pv}<h3 id="skT">${nm} là của em rồi!</h3><p>Ví còn ${coin(wallet.bal)}. Món đồ nằm trong ${s.c === 'emote' ? 'bảng Biểu cảm' : s.c === 'ride' ? 'Trạm xe và Tủ đồ' : 'Tủ đồ'}.</p><div class="row"><button class="btn ghost" data-no>Xem tiếp</button><button class="btn" data-ok>${s.c === 'emote' ? 'Xem thử' : 'Mặc ngay'}</button></div>`, 'done'); w.querySelector('[data-ok]').onclick = () => { ask(); wearSel(); }; }; };
  const wearSel = () => { const k = closet.sel || { c: sub()[2][0], id: 'off' }; if (k.c === 'emote') return pose(k.id); if (k.id === 'off') { const L = putOn({ ...myLook() }, k.c, 'off'); saveLook(L); spawnPlayer(); drawMe(); arena.lookChanged(); audio.sfx('equip'); } else wearNow(k.c + ':' + k.id); closet.L = myLook(); closet.L0 = { ...closet.L }; closet.T = {}; rebuild(); items(); foot(); if (k.id !== 'off') toast(`✨ Em đang dùng ${nameKey(k.c + ':' + k.id)}`); };
  const pose = (p) => { closet.pose = p; closet.av.userData.pose = p; };
  const go = (t) => { closet.tab = t; closet.sel = null; closet.T = {}; closet.col = 'all'; closet.q = $('#clQ').value = ''; closet.pose = 'idle'; closet.rideOn = t === 'ride' && closet.L.ride !== 'none'; rebuild(); tabs(); cols(); items(); foot(); };
  closet.sync = () => { st = stats(); if (!o.querySelector('.s-ask')) { const y = $('#clItems').scrollTop; foot(); if (shop) { items(); $('#clItems').scrollTop = y; } } }; // ví vừa đổi (thầy cô tặng, vừa nối mạng)
  tabs(); cols(); items(); foot();
  $('#clQ').oninput = (e) => { closet.q = e.target.value; clearTimeout(closet.qt); closet.qt = setTimeout(() => closet === my && items(), 140); };
  $('#clTabs').onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; if (b.dataset.g === 'nha') { closeCloset(!shop && JSON.stringify(closet.L) !== JSON.stringify(closet.L0)); return openMyHome(); } const s = SUBS.find((x) => x[3] === b.dataset.g && shown(x)); go(s[0]); const f = $(`#clTabs [data-g="${b.dataset.g}"]`); if (f) f.focus({ preventScroll: true }); };
  $('#clSub').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { go(b.dataset.t); $(`#clSub [data-t="${closet.tab}"]`).focus({ preventScroll: true }); } };
  $('#clCol').onclick = (e) => { const b = e.target.closest('[data-o]'); if (b) { closet.col = b.dataset.o; cols(); items(); } };
  $('#clItems').onclick = (e) => {
    const d = e.target.closest('button'); if (!d) return; const y = $('#clItems').scrollTop, back = (s) => { items(); foot(); $('#clItems').scrollTop = y; const f = s && $('#clItems ' + s); if (f) f.focus({ preventScroll: true }); };
    if (d.dataset.fav) { wardrobe((w) => { const k = d.dataset.fav; w.fav = w.fav.includes(k) ? w.fav.filter((x) => x !== k) : [...w.fav, k]; }); return back(`[data-fav="${CSS.escape(d.dataset.fav)}"]`); }
    if ('keep' in d.dataset) { wardrobe((w) => { let n = 1; while (w.sets.some((s) => s.n === 'Bộ ' + n)) n++; w.sets.push({ n: 'Bộ ' + n, L: { ...closet.L } }); }); audio.sfx('confirm'); return back(); }
    if (d.dataset.del) { wardrobe((w) => w.sets.splice(+d.dataset.del, 1)); return back(); }
    if (d.dataset.wear) { const S = wardrobe().sets[+d.dataset.wear]; if (!S) return; const L = sanitize(S.L); for (const k of Object.keys(L)) if (CATALOG[k].items && !unlocked(k, L[k], st)) L[k] = DEFAULT[k]; closet.L = L; closet.cmp = false; rebuild(); tabs(); foot(); return; }
    const b = d.closest('[data-c]'); if (!b) return; const { c, v } = b.dataset; closet.cmp = false;
    if (shop) { closet.sel = { c, id: v, k: c + ':' + v }; if (c === 'emote') pose(v); else { closet.pose = 'idle'; const L = putOn({ ...closet.L }, c, v); if (['hair', 'face'].includes(c)) L.animal = 'none'; closet.T = Object.fromEntries(Object.entries(L).filter(([k, x]) => closet.L[k] !== x)); } }
    else { putOn(closet.L, c, v); closet.sel = CATALOG[c].colors ? null : { c, id: v, k: c + ':' + v }; if (c === 'animal') tabs(); }
    if (c === 'ride') closet.rideOn = v !== 'none'; else if (shop) closet.rideOn = false; rebuild(); back(`[data-c="${c}"][data-v="${CSS.escape(v)}"]`);
  };
  $('#clFoot').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'shBuy') askBuy(); else if (b.id === 'shWear') wearSel(); else if (b.id === 'clSave') closeCloset(true); else if (b.id === 'clDef') { closet.L = { ...DEFAULT }; closet.cmp = false; closet.sel = null; rebuild(); tabs(); items(); foot(); toast('Đã về bộ mặc định. Bấm Lưu bộ đồ nếu em muốn giữ'); } };
  if ($('#clRnd')) $('#clRnd').onclick = () => { const r = randomLook(); for (const k of Object.keys(r)) if (CATALOG[k].items && !unlocked(k, r[k], st)) r[k] = closet.L[k]; for (const k of ['ride', 'frame', 'walk', 'bubble', 'bframe', 'dice']) r[k] = closet.L[k]; closet.L = r; closet.cmp = false; closet.sel = null; if (!shown(sub())) closet.tab = 'animal'; rebuild(); tabs(); items(); foot(); };
  $('#clSpin').onclick = () => { closet.spin = !closet.spin; spinUI(); };
  $('#clPose').onclick = () => { const seq = ['cheer', 'wave', 'dance', 'heart', ...wallet.emotes().map((x) => x[0]), 'idle']; pose(seq[(seq.indexOf(closet.pose || 'idle') + 1) % seq.length]); };
  $('#clCmp').onclick = () => { closet.cmp = !closet.cmp; rebuild(); };
  $('#clRide').onclick = () => { if (({ ...closet.L, ...closet.T }).ride === 'none') { go('ride'); toast('Chọn một chiếc xe trước nhé!'); return; } closet.rideOn = !closet.rideOn; rebuild(); };
  if ($('#clCancel')) $('#clCancel').onclick = () => closeCloset(false);
  const swap = (toShop) => { if (!!shop === toShop) return; if (toShop) { if (JSON.stringify(closet.L) !== JSON.stringify(closet.L0)) closeCloset(true); openShop(closet ? closet.tab : tab); } else openCloset(false, closet.tab); }; // sang Cửa hàng thì giữ bộ vừa phối
  if (!first) { $('#clShop').onclick = () => swap(true); $('#clBag').onclick = () => swap(false); }
  requestAnimationFrame(() => { if (closet !== my) return; const r = cv.getBoundingClientRect(); rr.setSize(r.width, r.height, false); cm.aspect = r.width / r.height; cm.updateProjectionMatrix(); });
}
function closeCloset(save) {
  if (!closet) return; if (closet.first && !save) return;
  if (save) {
    const changed = JSON.stringify(closet.L) !== JSON.stringify(closet.L0);
    if (closet.L.ride === 'none') riding = false;
    saveLook(closet.L); spawnPlayer(); drawMe(); drawActs();
    if (changed && !closet.first) { markDaily('closet'); toast('✨ Bộ đồ mới đẹp quá!'); audio.sfx('success'); emote('cheer', 1600); }
    if (closet.first) { markDaily('closet'); setTimeout(help, 300); store.set('thl.ic3.helped2', true); }
    arena.lookChanged();
  }
  if (closet.av) disposeAvatar(closet.av); closet = null;
  $('#ovCloset').hidden = true;
}

// ======================= ĐẤU TRƯỜNG =======================
const arena = createArena({
  THREE, scene, W, api, toast, tone, esc, modal, portrait, makeAvatar, animate, disposeAvatar, tagFor,
  get me() { return me; }, get look() { return myLook(); }, get player() { return player; }, P, cam,
  addXP(x) { gainXP('arena', Math.max(15, x || 0), 'Trận Đấu trường'); },
  done() { markDaily('arena'); },
  // (XP của trận do addXP bên trên cộng qua gainXP)
  sfx: (k) => audio.sfx(k),
  arenaWin(title, n, mode) { loadMe(); (me.arenaWins = me.arenaWins || []).push({ name: title || 'Đấu trường', n, t: Date.now() }); saveMe(); toast(mode === 'bell' ? 'Em đã rung chuông vàng! Bằng khen đã được treo trong Nhà của em.' : mode === 'race' ? 'Em về nhất cuộc đua! Bằng khen đã được treo trong Nhà của em.' : '🥇 Hạng nhất Đấu trường! Bằng khen đã được treo trong Nhà của em.', 5000); },
  showHUD(on) { if (!on && riding) toggleRide(false); hud.show(on); $('#hudMe').hidden = false; },
});

// ======================= VÒNG LẶP =======================
let last = performance.now(), T = 0, netT = 0, skyT = 0;
let wasIn = null, nearL = [], nearT = -1, stepK = 0;
// mặt đất dưới chân, dùng chung cho tiếng bước và hạt bụi
function surfaceAt(x, z) {
  if (P.swim) return 'water'; const r = Math.hypot(x, z), s = W.stage; if (onBridge(x, z) || (s && Math.abs(x - s.x) < s.w && Math.abs(z - s.z) < s.d)) return 'wood'; if (P.ground > 1.4 && wingAt(x, z) >= 0) return 'floor';
  if (insideHouse()) return x > 170 ? 'wood' : 'floor'; if (r > 95) return x > 78 && z < -140 ? 'brick' : Math.hypot(x - ISLAND2.x, z - ISLAND2.z) > ISLAND2.r - 9 ? 'sand' : 'grass';
  if (seabed(r, ISLAND_R) < 0.02 && r > ISLAND_R - 3 && P.ground < -0.12) return 'water'; if (x < -60 && r > ISLAND_R - 27) return 'sand'; if (W.river && x < -20 && z > 30 && W.river.riverY(x, z)[0] < 1.6) return 'water'; if (r < 14) return 'brick';
  if (W.roadD && W.roadD(x, z) < 0) return Math.abs(r - ROAD_R) < 2.7 ? 'road' : 'stone'; const f = ZONES.farm.pos; if (Math.hypot(x - f[0], z - f[1]) < 14 || (W.trailD && W.trailD(x, z) < 0.8)) return 'dirt'; return 'grass';
}
// bạn đứng gần, cập nhật 4 lần mỗi giây: đủ cho tiếng chân và tiếng xe của vài người gần nhất, không phát cả lớp
function audioNear() {
  if (T - nearT > 0.25 || T < nearT) { nearT = T; nearL = arena.active() || (minis && minis.isOpen) ? [] : social.list().map((o) => ({ o, d: Math.hypot(o.x - P.pos.x, o.z - P.pos.z) })).filter((q) => q.d < 30 && q.o.av.visible).sort((a, b) => a.d - b.d).slice(0, 4).map(({ o }) => ({ id: o.id, av: o.av, surf: surfaceAt(o.x, o.z) })); }
  for (const n of nearL) { const u = n.av.userData, p = n.av.position; n.x = p.x; n.z = p.z; n.y = p.y; n.ph = u.ph || 0; n.step = u.speed || 0; n.mps = u.mps || 0; n.ride = u.ride && u.L ? u.L.ride : ''; } return nearL;
}
// bụi chân, nước bắn, vệt xe, vòng dẫn đường: đi cùng nhịp chân với tiếng bước
let guideT = 0;
function feel(dt) {
  const u = player.userData, sp = u.mps || 0, x = P.pos.x, z = P.pos.z, s = surfaceAt(x, z), on = P.y <= P.ground + 0.05, k = strideOf(u.ph || 0);
  if (k !== stepK) { stepK = k; if (P.swim && sp > 1 && k % 3 === 0) audio.sfx('swim'); if (on && !riding && !P.swim && (sp > 8.2 || (s === 'water' && sp > 1.5))) vfx.ground(s, x, P.ground, z, 1, P.vel.x, P.vel.z); for (const n of nearL) if (!n.ride && n.step > 1.1) vfx.ground(n.surf, n.x, n.y, n.z, 1, 0, 0, false); }
  if (riding && on && sp > 7 && ['sand', 'dirt', 'grass'].includes(s) && !u.L.ride.match(/cloud|ufo/)) { u.dstT = (u.dstT || 0) - dt; if (u.dstT <= 0) { u.dstT = 0.09; vfx.ground(s, x - Math.sin(P.face) * 1.1, P.ground, z - Math.cos(P.face) * 1.1, 1, P.vel.x, P.vel.z); } }
  guideT -= dt; if (guideT <= 0) { guideT = 1.25; if (near && !overlayOpen() && !acts.busy() && Number.isFinite(near.x)) vfx.pulse(near.x, near.fy || (W.hAt ? Math.max(0, baseGround(near.x, near.z)) : 0), near.z, '#4fd6c0', 0.9);
    for (const id of ['race', 'mix', 'push']) { const p = ZONES[id].pos, d = Math.hypot(x - p[0], z - p[1]); if (d < 13 && d > 1.5) { vfx.pulse(p[0], baseGround(p[0], p[1]), p[1], ZONES[id].color, 2.6); if (d < 8) vfx.sparkle(p[0], baseGround(p[0], p[1]) + 3.6, p[1], 5, ZONES[id].color, 1.4); } }
    if (SKY.night < 0.5 && s === 'grass' && !insideHouse()) vfx.falling(x + (Math.random() - 0.5) * 16, P.ground + 5 + Math.random() * 3, z + (Math.random() - 0.5) * 16, Math.random() < 0.5 ? '#a9d36a' : '#ffb7c9'); }
  vfx.update(dt);
}
function updateAudio(dt, st) {
  const x = P.pos.x, z = P.pos.z, r = Math.hypot(x, z), u = player.userData, L = u.L;
  const inLab = x > LAB.x0 && x < LAB.x1 && z > LAB.z0 && z < LAB.z1, inside = inLab || insideHouse();
  const near = (id, rr) => { const p = ZONES[id].pos; return Math.hypot(x - p[0], z - p[1]) < rr; };
  if (places && places.on) { const A = places.amb(); audio.room(false); audio.setListener(x, z, cam.yaw); return audio.update(dt, { want: places.track(), force: true, rain: 0, wind: 0, shore: 0, fall: 0, fire: 0, day: 0, night: 0, stream: 0, park: 0, ...A, ride: '', mps: 0, jet: false, step: 0, onGround: true, surf: '', animals: [], duck: 1, game: true, inside: false, pc: 0, ph: 0, swim: false, others: [] }); }
  audio.room(arena.quiet()); const mst = minis && minis.isOpen ? minis.scene() : ''; let want = 'main', force = true;
  if (mst) want = mst; else if (arena.active()) want = arena.blocking() ? 'quiz' : 'festival'; else if (!OVS.study.hidden || document.querySelector('.md-ov:not([hidden])')) want = OVS.study.hidden ? 'quiz' : 'library'; else if (document.querySelector('.tb-ov:not([hidden])')) want = 'library';
  else if ((force = false)) ; // hết các chỗ đổi nhạc ngay; từ đây là theo khu vực
  else if (st.rain > 0.5) want = 'rain';
  else if (st.night > 0.6) want = 'night';
  else if (near('stage', 26) || (audio.cls && audio.cls.m === 'event')) want = 'festival';
  else if (inLab || near('study', 9)) want = 'library'; else if (wingAt() >= 0 || (x > 78 && z < -100)) want = 'school'; else if (r < 17) want = 'plaza';
  else if (x < -56) want = 'beach';
  else if (near('farm', 26) || near('zoo', 28)) want = 'farm';
  else if (Math.hypot(x - ISLAND2.x, z - ISLAND2.z) < ISLAND2.r) want = st.hour >= 17 && st.hour < 19.3 ? 'sunset' : 'beach';
  else if (st.hour >= 17 && st.hour < 19.3) want = 'sunset'; else if (st.hour < 9.5) want = 'morning';
  if (season) want = season.want(want);
  const fd = Math.min(99, ...(W.fires || [W.fire]).filter((f) => f && (!f.night || st.night > 0.15)).map((f) => Math.hypot(x - f.x, z - f.z)));
  const animals = farm.animals().filter((a) => Math.abs(a.pos.x - x) < 34 && Math.abs(a.pos.z - z) < 34);
  const rv = W.river, dR = rv && x < -20 && z > 30 ? rv.riverY(x, z)[0] : 99, dF = rv ? Math.hypot(x - rv.fallAt[0], z - rv.fallAt[1]) : 99; if (inside !== wasIn) { if (wasIn !== null && !arena.active()) audio.sfx('door'); wasIn = inside; }
  audio.setListener(x, z, cam.yaw);
  const mg = minis && minis.sound(); audio.update(dt, {
    want, rain: st.rain, wind: Math.min(1, 0.3 + st.storm + Math.sin(T * 0.13) * 0.18), shore: Math.max(Math.min(1, Math.max(0, 1 - Math.max(...W.islands.map((I) => I.r - Math.hypot(x - I.x, z - I.z))) / 16)), x < -55 ? 0.8 : 0, onBridge(x, z) ? 1 : 0), fall: Math.max(0, 1 - r / 15) * 0.5 + Math.max(0, 1 - dF / 22), fire: Math.max(0, 1 - fd / 14) * (0.4 + st.night * 0.6),
    day: st.day, night: st.night, ride: mg ? mg.ride : riding ? L.ride : '', mps: mg ? mg.mps : u.mps || 0, jet: L.back === 'jetpack' && u.fly && keys.has('Space'), step: (u.mps || 0) / 2.5, onGround: P.y <= P.ground + 0.05, surf: surfaceAt(x, z), animals,
    duck: !$('#ovStudy').hidden ? 0.4 : 1, force, game: !!mg, inside, pc: inLab ? 1 : 0, stream: Math.max(0, 1 - Math.max(0, dR - 1) / 13), park: x > -78 && r < 80 ? 1 : 0.4, ph: u.ph, swim: P.swim, others: audioNear(),
  });
}
// Bộ điều tốc 60 khung/giây (perf.js). Mức hợp với máy được nhớ lại: lần sau vào đảo là đúng mức ngay, không phải dò nữa.
const fxKey = () => prefs.quality + '|' + devicePixelRatio + '|d3' + (TOUCH ? 'c' : '');
function applyQuality(fresh) {
  const [start, best0] = rangeOf(prefs.quality, WEAK, TINY, TOUCH), best = LOW ? Math.max(4, best0) : best0, got = store.get('thl.ic3.fx3', null), old = !fresh && got && got.key === fxKey() ? got : null;
  const worst = LOW ? LEVELS.length - 1 : floorOf(prefs.quality, TOUCH);
  let lv = old && old.lv >= best && old.lv <= worst ? old.lv : Math.max(start, best);
  if (old && old.easy && lv - 1 >= best && lv - 1 > (old.bad ?? -1)) lv--; // lần trước dư sức suốt: thử đẹp hơn một bậc
  // hai thứ này đổi là phải biên dịch lại mọi shader → chốt một lần lúc vào đảo (hoặc khi em tự đổi mức), không đổi giữa chừng
  shadowsHere = LEVELS[lv].sh > 0; if (LEVELS[lv].lite) liteOn = true;
  fxMem = { key: fxKey(), lv, bad: old ? old.bad : undefined, locked: !!(old && old.locked) }; gov = createGov({ start: lv, best, worst, locked: fxMem.locked }); applyFx(lv);
}
let fxMem = null, slowTold = false; const pace = createPace();
function govTick(ms) {
  const was = gov.level, lv = gov.tick(ms); if (lv !== null) { if (gov.locked) fxMem.locked = true; else fxMem.bad = was; fxMem.easy = false; applyFx(lv); }
  else if (gov.slow && !slowTold) { slowTold = true; toast('Máy chạy hơi chậm ở mức Đẹp. Vào Cài đặt, Đồ hoạ, chọn Cân bằng để mượt hơn', 8000); }
  else if (gov.easy && !fxMem.easy) { fxMem.easy = true; store.set('thl.ic3.fx3', fxMem); }
}
function applyFx(lv) {
  const L = LEVELS[lv], pr = TOUCH ? touchPr(L.pr, innerWidth, innerHeight, devicePixelRatio) : Math.min(devicePixelRatio, L.pr); Object.assign(FX, L, { lv }); if (prefs.quality === 'high' && !LOW) FX.far = 1; /* chọn Đẹp thì không kéo sương lại gần */ globalThis.THL_FAR = FX.far; if (sky.ocean) sky.ocean.mat.uniforms.uOn.value.x = lv < 4 ? 1 : 0; // máy hụt hơi: bỏ gợn nhỏ và vân sáng đáy, không phải dịch lại shader
  if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); }
  if (post) post.set(L.post);
  const sh = shadowsHere && L.sh > 0; sun.castShadow = shadowsHere; sun.shadow.intensity = sh ? 1 : 0; blobOn(!sh); // tắt bóng thật thì hiện vệt bóng tròn dưới chân
  const sm = LOW || lv >= 5 ? 1024 : lv > 0 ? 2048 : 4096; if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.setScalar(sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  garden.detail(L.det); if (env) env.detail(L.det);
  fxMem.lv = lv; store.set('thl.ic3.fx3', fxMem);
}
let stream = null, env = null; const envSun = new THREE.Vector3();
const seeRange = () => viewNow() !== 'top' ? scene.fog.far + 6 : Math.min(viewRange(cam.pitch, cam.dist * (riding ? 1.12 : 1), camera.fov), scene.fog.far + cam.dist * 0.3);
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
  PF.last = { fps: PF.fps, renderMs: PF.ms, calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, prog: (i.programs || []).length, pr: +renderer.getPixelRatio().toFixed(2), shadow: sun.castShadow && FX.sh > 0, lv: FX.lv, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
  PF.n = 0; PF.rms = 0; PF.t0 = now;
  if (PF.el) { const L = PF.last; PF.el.textContent = `${GPU}\n${L.fps} khung/s · vẽ ${L.renderMs} ms\n${L.calls} lần vẽ · ${(L.tris / 1000).toFixed(0)}k tam giác\n${L.geo} hình · ${L.tex} ảnh · ${L.prog} shader\nmức ${FX.lv + 1}/${LEVELS.length} · độ nét ${L.pr} · bóng ${L.shadow ? 'bật' : 'tắt'}${L.heapMB ? ' · ' + L.heapMB + ' MB' : ''}`; }
}
const GPU = (() => { try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 90); } catch { return '?'; } })();
if (/swiftshader|llvmpipe|basic render|software/i.test(GPU)) setTimeout(() => toast('Máy này chưa dùng được card đồ hoạ nên đảo chạy chậm. Nhờ thầy cô cập nhật driver card đồ hoạ nhé.', 9000), 6000);
globalThis.__perf = () => PF.last;
function perfBox() { if (PF.el) { PF.el.remove(); PF.el = null; return; } PF.el = document.createElement('pre'); PF.el.id = 'perfBox'; document.body.appendChild(PF.el); }
addEventListener('keydown', (e) => { if (e.code !== 'F3') return; e.preventDefault(); perfBox(); });
const OVS = { study: $('#ovStudy'), frame: $('#ovFrame'), modal: $('#ovModal'), map: $('#ovMap'), login: $('#ovLogin') }; let lastDraw = 0, shadowN = 0, drawn = false; renderer.shadowMap.autoUpdate = false;
let miniT = 0;
// Nắng đi theo camera nhưng nhảy đúng từng ô của bản đồ bóng: mép bóng của nhà, cây đứng yên, không rung rung khi em đi
const SUN_D = new THREE.Vector3(18, 34, 12), SUN_X = new THREE.Vector3(0, 1, 0).cross(SUN_D).normalize(), SUN_Y = SUN_D.clone().normalize().cross(SUN_X), sunAt = new THREE.Vector3();
function aimSun(ahead = 0) { // ahead: góc nhìn ngang thì dời vùng có bóng ra phía trước mặt
  const cs = sun.shadow.camera, px = (cs.right - cs.left) / sun.shadow.mapSize.x; sunAt.set(cam.look.x - Math.sin(cam.yaw) * ahead, 0, cam.look.z - Math.cos(cam.yaw) * ahead);
  const a = sunAt.dot(SUN_X), b = sunAt.dot(SUN_Y); sunAt.addScaledVector(SUN_X, Math.round(a / px) * px - a).addScaledVector(SUN_Y, Math.round(b / px) * px - b);
  sun.target.position.copy(sunAt); sun.position.copy(sunAt).add(SUN_D);
}
// light2: nắng đổi hướng theo giờ. Đi từng nấc 6 phút để bóng nhà, cây đứng yên giữa hai nấc; không xuống thấp quá 30 độ kẻo bóng kéo lê cả sân
let sunStep = -1;
function aimHour(st) {
  const up = st.hour > 5.6 && st.hour < 18.4, k = up ? Math.round(st.hour * 10) : -2; if (k === sunStep) return; sunStep = k;
  if (up) { const a = ((k / 10 - 6) / 12) * Math.PI, y = Math.min(0.86, Math.max(0.5, Math.sin(a))), h = Math.sqrt(1 - y * y), x = Math.cos(a) * 0.9, l = Math.hypot(x, 0.42); SUN_D.set((x / l) * h, y, (0.42 / l) * h); } else SUN_D.set(-0.42, 0.82, 0.39);
  SUN_D.multiplyScalar(40 / SUN_D.length()); SUN_X.set(0, 1, 0).cross(SUN_D).normalize(); SUN_Y.copy(SUN_D).normalize().cross(SUN_X);
}
// phòng đang đứng: khung, cao độ sàn của tầng, chiều cao tầng
function lightRoom() {
  if (!me || !player) return null; const x = P.pos.x, z = P.pos.z, on = (B) => x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1;
  for (const w of W.wings || []) if (on(w.B)) { const f = Math.max(0, Math.min(w.n - 1, Math.floor((P.ground + 0.4) / w.h))); return { B: w.LB || (w.LB = { ...w.B, zw: w.zc }), y: f * w.h, h: w.h }; }
  for (const r of W.roofs || []) if (on(r.B)) return { B: r.B, y: 0, h: r.name === 'hall' ? 9 : 4.6 }; return null;
}
// Nhịp vẽ: tối đa 60 hình/giây (màn 120 Hz không cần gấp đôi việc); chọn "Mát máy" hoặc đứng yên 4 giây thì 30. Máy nguội và đỡ tốn pin
let actAt = 0, slowBeat = false; for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove']) addEventListener(e, () => (actAt = performance.now()), { passive: true, capture: true });
function loop(now) {
  requestAnimationFrame(loop);
  if (P.path || riding || fwView || cam.focus || P.vel.lengthSq() > 0.01 || arena.active() || acts.busy()) actAt = now;
  const slow = +prefs.fps === 30 || now - actAt > 4000, beat = pace(now, slow); if (beat === null) return; if (slow !== slowBeat) { slowBeat = slow; drawn = false; }
  if (liteOn && now - liteAt > 2000) { liteAt = now; liteMats(scene); }
  if (gov && now > last && !document.hidden && drawn) govTick(beat);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); /* khung đầu: rAF có thể trả giờ cũ hơn 'last' → âm, camera văng xa */ last = now; T += dt; auraClock.value = T; /* máy yếu (<20 khung/giây) vẫn đi đúng tốc độ, không bị "chậm như quay chậm" */
  const vn = me && player ? viewNow() : 'top'; globalThis.THL_FAR = FX.far * (vn === 'top' ? 1 : prefs.quality === 'high' && !LOW ? 0.9 : 0.62); // nhìn ngang thấy tới chân trời: sương gần hơn để giữ tốc độ
  const skySt = sky.update(dt, T, cam.look); W.fireLight = skySt.night; isleNight(skySt.night); if (env) env.update(dt, T, camera.position, cam.look, skySt, envSun.copy(sun.position).sub(sun.target.position));
  SKY.night = skySt.night; SKY.warm = Math.max(0, 1 - Math.abs(skySt.hour - 17.8) / 1.9, 1 - Math.abs(skySt.hour - 6.2) / 1.5) * (1 - skySt.cloud * 0.6);
  if (LIGHT2) { const R = lightRoom(); updateLight(dt, skySt, { sun, hemi, fog: scene.fog, look: cam.look, box: R && R.B, floor: R ? R.y : 0, height: R ? R.h : 4, snow: SNOW.value }); renderer.toneMappingExposure = LS.boost; aimHour(skySt); }
  else if (post) { hemi.intensity *= 0.84; sun.intensity *= 1.3 + SKY.warm * 0.9; } // có bóng khe kẽ rồi thì bớt sáng đều, tăng nắng cho rõ khối
  const nightUI = skySt.night > 0.45; if (nightUI !== document.body.classList.contains('night')) document.body.classList.toggle('night', nightUI);
  if (me && player) {
    step(dt); acts.update(dt, T); if (acts.busy()) { player.position.set(P.pos.x, P.y, P.pos.z); player.rotation.y = P.face; } W.carousel.riders(people.taken().size + (acts.spin() >= 0 ? 1 : 0)); people.update(dt, player); animate(player, dt); updateNear();
    W.ppos = P.pos; updateAudio(dt, skySt); feel(dt); if (season) { skySt.cx = cam.look.x; skySt.cz = cam.look.z; skySt.pr = renderer.getPixelRatio(); season.update(dt, T, skySt, P.pos); } /* tuyết cuộn quanh điểm nhìn, toạ độ thế giới */ setRideDay(skySt.day); tickRides(camera, dt);
    arena.update(dt); social.setVisible(!arena.active()); social.update(dt); if (npcs) npcs.update(dt, T, { hide: arena.active(), far: FX.npc }); if (sea) sea.update(dt, T); if (sealife) sealife.update(dt, T, cam.look, P.pos); if (fx) swimWakes(); if (secret) secret.update(dt); if (quests) quests.update(dt); if (modes) modes.update(dt); if (pets) { if (!petsReady) { petsReady = true; pets.sync(); } pets.update(dt); }
    glideCam(dt); if (snap) selfieCam();
    if (fwView) fwCam(dt);
    if (vn === 'first') { player.visible = false; view.hid = true; } else if (view.hid) { player.visible = true; view.hid = false; }
    { const n = vn === 'first' ? 0.12 : vn === 'third' ? 0.25 : 0.5, f = (vn === 'first' ? 68 : vn === 'third' ? 55 : topFov()) + (riding && player && !cam.focus && !document.body.classList.contains('calm') ? Math.min(1, (player.userData.mps || 0) / 20) * (vn === 'third' ? 8 : 2.5) : 0); /* chạy nhanh thì mở rộng tầm nhìn */ if (camera.near !== n) { camera.near = n; camera.updateProjectionMatrix(); } if (!fwView && Math.abs(camera.fov - f) > 0.05) fov(f, vn === 'top' ? 1 : 1 - Math.exp(-dt * 9)); }
    if (vn !== 'top') viewCam(dt, vn); else {
    const tgt = cam.focus || player.position;
    cam.look.lerp(new THREE.Vector3(tgt.x, cam.focus ? 1.6 + (cam.focus.y || 0) : 1.6 + P.ground + Math.max(0, P.y - P.ground) * 0.6, tgt.z), 1 - Math.exp(-dt * (cam.focus && cam.focus.fast ? 3 : 7)));
    const cd = cam.dist * (riding ? 1.12 : 1), cp = Math.cos(cam.pitch);
    camera.position.set(cam.look.x + Math.sin(cam.yaw) * cp * cd, cam.look.y + Math.sin(cam.pitch) * cd, cam.look.z + Math.cos(cam.yaw) * cp * cd);
    camera.lookAt(cam.look);
    }
    if (water2() && !fwView && camera.position.y < -0.45 && Math.hypot(camera.position.x, camera.position.z) > ISLAND_R) { camera.position.y = -0.45; } // không để camera chìm dưới mặt biển
    aimSun(vn === 'top' ? 0 : 16);
    miniT -= dt; if (miniT <= 0) { miniT = 0.1; drawMini(); } /* bản đồ nhỏ 10 lần/giây là đủ, khỏi vẽ lại cả đảo mỗi khung hình */ drawLabels(); updateRoofs(); updateArch(vn); pcCamCheck(); updSplash(dt);
    netT += dt; if (netT > 3) { netT = 0; drawNet(); netWatch(); } skyT -= dt; if (skyT <= 0) { skyT = 1; drawSky(); }
  } else { camera.position.set(Math.sin(T * 0.1) * 80, 45, Math.cos(T * 0.1) * 80); camera.lookAt(0, 0, 0); }
  for (const f of W.updaters) f(T);
  if (turtle) turtle.update(dt, T, arena.active() || [...document.querySelectorAll('[id^=ov]')].some((o) => !o.hidden));
  farm.update(dt, T); garden.update(dt, T);
  W.mannequins.forEach((m) => animate(m, dt));
  if (mark && mark.visible) { mark.userData.t += dt; mark.scale.setScalar(1 + (mark.userData.t % 1) * 0.8); mark.material.opacity = Math.max(0, 0.9 - (mark.userData.t % 1)); }
  // không vẽ đảo khi bị che kín (màn Ôn luyện, Office, lập trình…); hộp thoại mờ phủ lên thì chỉ vẽ ~12 khung/giây – nhìn không khác, máy đỡ nóng
  const cover = !OVS.study.hidden || !OVS.frame.hidden || (lastDraw && arena.covers()) || (lastDraw && (closet || garageView || document.querySelector('.home-ov,.md-ov.solo,.md-ov.tug3,.tb-ov,.pl-ov'))), /* cửa sổ che kín đảo và tự vẽ 3D riêng: giữ nguyên hình đảo phía sau, khỏi vẽ hai cảnh */ dim = !cover && (!OVS.modal.hidden || !OVS.map.hidden || !OVS.login.hidden);
  drawn = !cover && !dim; // chỉ chấm điểm tốc độ khi đang vẽ đảo thật
  if (!cover && (!dim || now - lastDraw > 80)) { lastDraw = now; shadowN++; renderer.shadowMap.needsUpdate = FX.sh > 0 && (shadowN % FX.sh === 0 || dim); /* bóng không cần tính mỗi khung */ if (lamps) lamps.update(now, cam.look); if (stream) stream.tick(now, cam.look, seeRange(), vn === 'top' ? 0 : 0.011); const r0 = performance.now(); drawScene(cam.focus ? 0.5 : 1); perfTick(now, performance.now() - r0); }
  if (cover && PF.el && now - PF.t0 > 1000) { const q = arena.stage(); if (q) { PF.t0 = now; PF.n = PF.rms = 0; PF.last = { stage: true, fps: Math.round(1000 / q.ms), ...q }; PF.el.textContent = `${GPU}\nSân thi: ${PF.last.fps} khung/s\n${q.calls} lần vẽ · ${(q.tris / 1000).toFixed(0)}k tam giác\n${q.geo} hình · ${q.tex} ảnh\nmức ${q.tier} · độ nét ${q.pr.toFixed(2)}`; } }
  if (garageView) garageView.tick(dt);
  if (closet) {
    closet.av.rotation.y = closet.rot; if (closet.spin) closet.rot += dt * 0.6; animate(closet.av, dt);
    // khung hình luôn vừa: đo lại kích thước canvas và lùi camera cho vừa nhân vật + xe
    const cv = closet.rr.domElement, w = cv.clientWidth, h = cv.clientHeight;
    if (w > 0 && h > 0 && (w !== closet.cw || h !== closet.ch)) { closet.cw = w; closet.ch = h; closet.rr.setSize(w, h, false); closet.cm.aspect = w / h; closet.cm.updateProjectionMatrix(); }
    if (closet.fitFor !== closet.av) { closet.fitFor = closet.av; const bb = new THREE.Box3().setFromObject(closet.av), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3()); closet.fit = { r: Math.max(Math.hypot(sz.x, sz.z) * 0.55, sz.y * 0.55, 1.2), cy: ct.y }; }
    const f = closet.fit, vf = THREE.MathUtils.degToRad(closet.cm.fov) / 2, hf = Math.atan(Math.tan(vf) * closet.cm.aspect), d = (f.r * 1.12 * closet.zoom) / Math.sin(Math.min(vf, hf));
    closet.cm.position.set(0, f.cy + d * 0.12, d); closet.cm.lookAt(0, f.cy, 0);
    closet.rr.render(closet.sc, closet.cm);
  }
}
fx = water2() ? createFx(scene) : null; sea = createSea({ scene, audio, P, fx });
secret = createSecret({ scene, W, P, store, toast, audio, modal, esc, isNight: () => (W.fireLight || 0) > 0.3, onUnlock: () => drawActs(), onShow: (x, z) => { if (riding) toggleRide(false); P.path = null; P.vel.set(0, 0, 0); P.lock = true; fwView = { t: 0, x, z, save: fwView ? fwView.save : { dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw } }; } });
turtle = createTurtle({ W, P, getMe: () => me, saveMe, toast, modal, audio, onStudy: () => openStudy() });
quests = createQuests({ W, P, getMe: () => me, saveMe, addXP: (x) => { saveMe(); gainXP('quest', x, 'Sổ nhiệm vụ'); }, toast, modal, esc, audio, isNight: () => (W.fireLight || 0) > 0.3, book: { sets: () => sets, prefs: () => prefs, goQuest, cheer: hooray, study: () => openStudy(), pin: (id) => { setPref('track', prefs.track === id ? undefined : id); drawQuest(); } } });
// trang trí theo mùa (Giáng sinh, 20/11…): chế độ do admin chọn, mặc định tự động theo ngày
(async () => { const mode = api && api.season ? await api.season().catch(() => 'auto') : 'auto'; seasonId = seasonOf(new URLSearchParams(location.search).get('season') || mode); sky.snowBase = snowy() ? 1 : 0; season = createSeason(seasonId, { scene, W, audio, toast, modal, esc, getMe: () => me, addXP: (x) => { me.xp += x; saveMe(); drawMe(); }, say: (t) => player && bubble(player, t) }); if (season) window.__world.season = () => season; if (me) drawActs(); })();
modes = createModes({ note: (q, ok) => { if (ok || !q.id || !me) return; loadMe(); (me.wrong = me.wrong || {})[q.id] = (me.wrong[q.id] || 0) + 1; saveMe(); } /* câu sai trong trò chơi vào sổ tay câu sai */, esc, toast, modal, social, api, getMe: () => (me ? { id: worldId(), name: me.name, class: me.class, wrong: me.wrong } : null), look: () => myLook(), portrait, audio, openTeacher: () => arena.openJoin(),
  addXP: (x) => { gainXP('arena', x, 'Đấu trường'); markDaily('arena'); }, onWin: (t, n) => { loadMe(); (me.arenaWins = me.arenaWins || []).push({ name: t, n, t: Date.now() }); saveMe(); toast('🥇 Chiến thắng! Bằng khen đã được treo trong Nhà của em.', 4500); }, lock: (v) => { P.lock = v; if (v) { P.path = null; P.vel.set(0, 0, 0); } } });
const gameLock = (v) => { P.lock = v; if (v) { P.path = null; P.vel.set(0, 0, 0); } else refocus(); }, gameEnd = (win, name) => { const got = gainXP('table', win ? 15 : 8, name); if (window.THLXP) { THLXP.bump('table', 1, me); saveMe(); drawQuest(); } return got; };
minis = createMini({ esc, ico, store, audio, key: () => meKey, look: () => myLook(), lock: gameLock, onEnd: gameEnd, toast, why: (g) => rt.why(g), together: () => lobby && lobby.together(), playWith: (g) => lobby.playWith(g) });
tables = createTables({ esc, toast, modal, social, ico, portrait, audio, look: () => myLook(), getMe: () => (me ? { id: worldId(), name: me.name } : null), lock: (v) => gameLock(v || !!(places && places.on)), d3: (t) => !!(places && ((places.id === 'quan' && t.b[0] === 'q') || (places.id === 'soi' && t.b === 'soi'))), onEnd: gameEnd, mini: MINI, openMini: (k) => minis.open(k), why: () => rt.why(), playWith: (g) => lobby.playWith(g) });
places = createPlaces({ esc, ico, toast, audio, social, portrait, tables, modal, look: () => myLook(), me: () => ({ id: worldId(), name: me.name }), lock: gameLock, linkOk: () => !linkOff, say: (i) => { P.chat = [i, Date.now()]; }, onOut: () => { if (me) drawActs(); } });
lobby = createLobby({ arena, rt, esc, ico, toast, modal, portrait, audio, minis, social, store, key: () => meKey, look: () => myLook(), lock: gameLock, onEnd: gameEnd, bubble, emote: (p, ms) => emote(p, ms), selfie: () => openSelfie(), study: () => { if (!arena.active()) openStudy(); }, quitTables: () => tables.quit(), fields: W.fields, level: () => (me ? levelInfo(me.xp).lv : 0), sparkle: (p) => vfx.level(p.x, p.y, p.z),
  walkTo: (x, z) => { if (!arena.active()) walkTo(x, z, null); }, goTo: (z) => goTo(z), zone: (z) => ZONES[z] && ZONES[z].name, where: () => whereIs({ x: P.pos.x, z: P.pos.z }, ZONES, TABLES).z, plaza: () => { if (arena.active()) return; acts.standUp(); walkTo((Math.random() - 0.5) * 8, 7 + Math.random() * 4, null); },
  teleport: (x, z, f) => { if (riding) toggleRide(false); acts.standUp(); P.path = null; P.vel.set(0, 0, 0); P.pos.x = x; P.pos.z = z; P.face = f; cam.yaw = f + Math.PI; },
  sit: (w) => { const o = social.get(w), p = o ? o.av.position : P.pos, t = W.triggers.filter((q) => q.id === 'seat' && !q.off).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!t || Math.hypot(t.x - p.x, t.z - p.z) > 40) return toast('Quanh đây không còn ghế trống'); walkTo(t.x, t.z, () => act(t)); } });
setInterval(() => { if (me) lobby.tick(); }, 2000);
phone = createPhone({ esc, ico, store, social, toast, portrait, zones: ZONES, games: TABLES, key: () => meKey, getMe: () => me, look: () => myLook(), rooms: () => tables.rooms(), join: (id) => tables.join(id), goTo: (id) => goTo(id), walkTo: (x, z) => walkTo(x, z, null), goal: () => classGoal, refreshGoal: (cb) => loadGoal().then(cb), quest: (id) => goQuest(id), clock: () => { const l = sky.label(), h = +l.clock.slice(0, 2), t = l.weather.toLowerCase(); return { clock: l.clock, weather: l.weather, icon: /mưa|giông/.test(t) ? 'rain' : /tuyết/.test(t) ? 'snow' : /mây|âm u|sương/.test(t) ? 'cloud' : h >= 18 || h < 5 ? 'moon' : 'sun', part: h >= 5 && h < 16 ? 'sang' : h >= 16 && h < 18 ? 'chieu' : 'toi' }; },
  run: (k) => ({ friends: () => people.list(), map: openMap, camera: openSelfie, album: showAlbum, closet: () => openCloset(), myhome: () => openMyHome(), board: () => showBoard(), pet: () => petUI && petUI.open(), settings: () => settings.open(), me: () => openMe(), bag: () => openBag(), study: () => goTo('study'), hub: () => tables.hub(), play: () => lobby.hub() })[k]() });
W.onDragon = () => { for (const o of social.list()) if (Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < 90) social.send(o.id, 'drg'); };
setInterval(() => { if (!me) return; if (places.on && arena.active()) places.close(); tables.update(); }, 250); setInterval(() => { if (me) phone.ingest(); }, 3000);
pets = createPets({ scene, W, P, getMe: () => me, saveMe, toast, esc, audio, camera, tagFor: (av, h) => tagFor(av, h, false), dropTag, bubble, player: () => player, walkTo, collide: (p, r) => collide(p, r), ground: (x, z, y) => groundAt(x, z, y), water: (x, z) => !!(W.swim && inSwim(W.swim, x, z) && seabed(Math.hypot(x, z), ISLAND_R) < -0.35), riding: () => riding, rideSpeed: () => (riding && player ? RIDE_SPEED[player.userData.L.ride] || 12 : 0),
  away: () => arena.active() || places.on || (minis && minis.isOpen) || (tables && tables.busy) || !!document.querySelector('.md-ov:not([hidden])') || (acts.busy() && acts.spin() >= 0), calm: () => document.body.classList.contains('calm'), players: () => social.list().map((o) => social.get(o.id)).filter(Boolean), accSlot: (a) => PET_ACC[a], onLevel: (p, a) => { audio.sfx('achieve'); toast(`${p.name} quý em hơn rồi: ${a.name}`, 3500); if (petUI) petUI.draw(); } });
visit = createVisit({ rt, esc, toast, audio, getMe: () => me, save: () => saveMe(), lv: () => levelInfo(me.xp).lv, wallet: () => wallet, openHome: (v) => openMyHome(v), busy: () => arena.active() || (minis && minis.isOpen) || (tables && tables.busy) || !!(rt.room && rt.room.ph === 'play') || !$('#ovStudy').hidden || !!(visit && visit.home), accOf: (a) => Object.fromEntries(String(a || '').split('.').filter((x) => PET_ACC[x]).map((x) => [PET_ACC[x], x])) });
petUI = createPetUI({ pets, wallet: () => wallet, getMe: () => me, lv: () => levelInfo(me.xp).lv, toast, esc, audio, modal, photo: () => openSelfie(), study: () => goTo('study') });
npcs = createNPCs({ W, nav, P, scene, esc, night: () => W.fireLight || 0, tagFor: (av, h) => tagFor(av, h, false), bubble, balls: () => acts.balls() });
lamps = createLightPool(THREE, scene, LOW ? 1 : 2); lamps.scan();
applyQuality();
// Vào đảo chỉ nạp vùng quanh chỗ đứng (stream.js); phần còn lại nạp dần trong lúc chơi
async function boot() {
  window.ldStep(2, 'Đang trồng cây, dựng nhà…'); await new Promise((r) => setTimeout(r, 0));
  try { env = finishEnv(W, { renderer, scene, R: ISLAND_R }); if (env) env.detail(FX.det); } catch (e) { console.warn('Môi trường mới:', e); }
  if (LIGHT2) { // gộp mọi đèn vào một ảnh: đèn đường vàng ấm, mỗi khu một sắc
    const Z = (id, h, r, k) => (ZONES[id] ? [[ZONES[id].pos[0], ZONES[id].pos[1], h, r, k]] : []), SCH = [[118, -178, '#fff0d0', 20, 0.4], [138, -178, '#fff0d0', 20, 0.4], [158, -178, '#fff0d0', 20, 0.4]];
    bakeLamps([...W.lamps.map((l) => [l.x, l.z, '#ffdc96', 9.5, 1.15]), ...Z('study', '#7fd0ff', 15, 0.55), ...Z('arena', '#ff9a4a', 24, 0.6), ...Z('games', '#c98bff', 15, 0.7), ...Object.entries(DESTS).flatMap(([id, d]) => Z(id, d[5], 17, 0.75)), ...Z('stage', '#ff7fc4', 18, 0.7), ...Z('board', '#ffd76a', 11, 0.7), ...Z('closet', '#ff9ec7', 12, 0.55), ...Z('garage', '#8fe0ff', 13, 0.5), ...Z('farm', '#ffc070', 18, 0.45), ...Z('carousel', '#ffb3e6', 14, 0.7), ...Z('house', '#ffc98a', 14, 0.7), [-98, 18, '#ffb866', 9, 0.8], [-107, 18, '#ffb866', 10, 1], [-86, 18, '#ffb866', 8, 0.7], ...SCH], SEAS.uBox.value);
  }
  if (water2() || sky2()) try { // đo bờ biển và độ cao mái một lần, trước khi cảnh được chia để nạp dần
    const land = (x, z) => !(W.river && Math.hypot(x, z) > ISLAND_R - 6 && W.river.riverY(x, z)[0] < 2.4) && ISLANDS.some((I) => Math.hypot(x - I.x, z - I.z) < I.r - 1.5) || (Math.hypot(x, z) < ISLAND_R + 6.1 && Math.abs(Math.atan2(z, -x)) < Math.PI * 0.2);
    bakeMaps(renderer, scene, { land, roof: sky2(), hide: [W.water, sky.ocean && sky.ocean.mesh, ...sea.objects, player].filter(Boolean) }); if (sky.sk2) sky.sk2.roofs();
    if (water2()) { if (!LOW) buildSeabed(scene); sealife = createSealife({ scene, W, fx }); }
  } catch (e) { console.warn('Biển mới:', e); }
  if (liteOn) { liteAt = performance.now(); liteMats(scene); }
  window.ldStep(3, 'Đang nạp cảnh quanh em…'); await new Promise((r) => setTimeout(r, 0));
  stream = createStream(THREE, { renderer, scene, camera, target: post && post.target, all: !LOW });
  try { await stream.start(P.pos, 62, undefined, (k) => window.ldStep(3 + k * 2), TOUCH ? 6000 : 0); window.ldStep(5, 'Đang kết nối với lớp…'); renderer.shadowMap.needsUpdate = true; drawScene(); } catch (e) { console.warn('Nạp cảnh:', e); for (const i of stream.items) i.o.layers.mask = 1; stream = null; } // lỗi thì hiện hết như cũ
}
boot().then(() => { last = performance.now(); requestAnimationFrame(loop); setTimeout(() => { booted = true; ldOpen(); }, 200); }).catch((e) => { console.error(e); window.dispatchEvent(new ErrorEvent('error', { message: String(e) })); });
loadMe();
// mọi đường vào Đảo đi qua một cổng: có mạng thật (LAN/Online) + tài khoản đã xác thực trong lần chạy này
(async () => {
  if (!me) return viewLogin('?go=island', meKey ? 'Máy này chưa đọc được hồ sơ của em nên chưa vào đảo được. Em đăng nhập lại nhé. (mã Đ1)' : '');
  const ask = () => (api && api.net ? api.net().catch((e) => ({ mode: 'offline', why: e.message })) : Promise.resolve({ mode: 'offline', why: 'không mở bằng ứng dụng' }));
  let n = await ask(); // mạng chậm hay chập chờn: thử lại trong 25 giây, không đẩy em ra ngay
  if (n.mode === 'offline' && api && api.net) {
    const ov = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'net-ov', innerHTML: '<div class="pane"><div class="spin"></div><h3>Đang kết nối vào đảo…</h3><p>Mạng hơi chậm, em chờ một chút nhé.</p></div>' }));
    for (const t0 = Date.now(); n.mode === 'offline' && Date.now() - t0 < 25000;) { await new Promise((r) => setTimeout(r, 1600)); n = await ask(); }
    ov.remove();
  }
  const w = api && api.accWho ? await api.accWho().catch(() => ({})) : {};
  if (n.mode !== 'offline' && w.u && w.u === meKey) return enter(!looks()[meKey]);
  if (n.mode === 'offline') { sessionStorage.setItem('thl.offmsg', 'Chưa vào đảo được vì máy không nối được mạng' + (n.why ? ' (' + n.why + ')' : '') + '. Các phòng học vẫn dùng được.'); location.replace('../../index.html'); return; }
  viewLogin('?go=island&u=' + encodeURIComponent(meKey), `Phiên đăng nhập ${w.u ? 'đang là của tài khoản ' + w.u : 'đã hết'}. Em nhập lại mật khẩu để vào đảo. (mã Đ2)`); // phiên cũ chưa xác thực lại: nhập lại mật khẩu
})();
window.__setView = setView; window.__snd = audio; window.__vfx = vfx; window.__reward = { reward, flyXP, hooray, announceUnlocks }; window.__ppl = people; window.__modes = () => modes;
window.__openGarage = () => openGarage();
window.__world = { places: () => places, visit: () => visit, petUI: () => petUI, wallet: () => wallet, openMyHome, draw: drawScene, L2: { dev: LD, grade, PRESETS, setPreset, state: LS }, hemi, sun, view, SEA2: () => SEAS, fx: () => fx, sealife: () => sealife, post, fxLv: () => FX, camera, env: () => env, mini: () => minis, rt, lobby: () => lobby, tables: () => tables, phone: () => phone, applyFx, stream: () => stream, _W: W, garden, pets: () => pets, modes: () => modes, hAt: (x, z) => W.hAt(x, z), river: () => W.river, occD: (x, z) => W.occD(x, z), THREE_V: THREE.Vector3, navUp, npcs: () => npcs, secret: () => secret, sea: () => sea, renderer, sky, audio, acts, get me() { return me; }, P, cam, W, act, goTo, walkTo, arena, openCloset, scene, farm, social, nav, emote, toggleRide, openMap, openGarage, get player() { return player; }, get riding() { return riding; } };
