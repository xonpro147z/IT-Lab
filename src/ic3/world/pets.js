// 🐾 Thú cưng: nuôi tối đa 2 con, đi theo chủ, vuốt ve / cho ăn / ném bóng cho bé nhặt. Có tiếng kêu riêng từng loài.
// Thú thật dùng mô hình có xương + hoạt ảnh (Quaternius, Vuena – CC0); thú tưởng tượng phủ màu/ánh sáng lên mô hình thật
// hoặc dựng riêng (slime, mây, robot, ma, rồng). Lưu: me.pets = [{ sp, name, love, t }], me.petOn = [chỉ số đang dắt theo].
import * as THREE from 'three';
import { load, instance } from './assets.js';
import { kit } from './isle.js';
import { isBad, clean } from './clean.js';

// src: q = Quaternius, v = Vuena, p = tự dựng · h = chiều cao (m) · voice = tiếng kêu
export const PETS = [
  { id: 'shiba', name: 'Cún Shiba', icon: '🐕', lv: 1, file: 'ShibaInu', src: 'q', h: 0.93, voice: 'bark', food: '🍖', d: 'Trung thành, vẫy đuôi tít mỗi khi gặp chủ.' },
  { id: 'cat', name: 'Mèo con', icon: '🐈', lv: 1, file: 'v_cat', src: 'v', h: 0.75, voice: 'meow', food: '🐟', d: 'Thích được gãi cằm, kêu rừ rừ khi vui.' },
  { id: 'fox', name: 'Cáo nhỏ', icon: '🦊', lv: 2, file: 'v_fox', src: 'v', h: 0.83, voice: 'yip', food: '🍗', d: 'Lanh lợi, đuôi bông xù.' },
  { id: 'husky', name: 'Chó Husky', icon: '🐕‍🦺', lv: 2, file: 'Husky', src: 'q', h: 1.08, voice: 'bark', food: '🍖', d: 'Mắt xanh, thích chạy nhảy cả ngày.' },
  { id: 'owl', name: 'Cú mèo', icon: '🦉', lv: 3, file: 'v_owl', src: 'v', h: 0.75, voice: 'hoot', food: '🐛', fly: true, d: 'Bay theo chủ, đêm về mắt sáng long lanh.' },
  { id: 'wolf', name: 'Sói xám', icon: '🐺', lv: 4, file: 'Wolf', src: 'q', h: 1.2, voice: 'howl', food: '🍖', d: 'Tru lên mỗi khi trăng lên.' },
  { id: 'deer', name: 'Nai con', icon: '🦌', lv: 5, file: 'Deer', src: 'q', h: 1.42, voice: 'bleat', food: '🌿', d: 'Hiền lành, chân thon chạy rất nhanh.' },
  { id: 'alpaca', name: 'Lạc đà Alpaca', icon: '🦙', lv: 6, file: 'Alpaca', src: 'q', h: 1.58, voice: 'hum', food: '🌾', d: 'Lông xù mềm, ngân nga khi vui.' },
  { id: 'donkey', name: 'Lừa con', icon: '🫏', lv: 6, file: 'Donkey', src: 'q', h: 1.42, voice: 'neigh', food: '🥕', d: 'Chăm chỉ, thích cà rốt.' },
  { id: 'pony', name: 'Ngựa Pony', icon: '🐴', lv: 7, file: 'Horse', src: 'q', h: 1.65, voice: 'neigh', food: '🍎', d: 'Ngựa nhỏ, phi nước đại cùng chủ.' },
  // ---- tưởng tượng ----
  { id: 'kitsune', name: 'Hồ ly pha lê', icon: '🔷', lv: 8, file: 'v_fox', src: 'v', h: 0.9, voice: 'yip', food: '✨', fan: 'crystal', d: 'Bộ lông pha lê phát sáng xanh băng.' },
  { id: 'slime', name: 'Slime thạch', icon: '🟢', lv: 5, src: 'p', voice: 'bloop', food: '🍬', fan: 1, d: 'Cục thạch biết nhún nhảy, lắc là rung rinh.' },
  { id: 'cloud', name: 'Cừu mây', icon: '☁️', lv: 6, src: 'p', voice: 'chime', food: '💧', fan: 1, d: 'Lông là mây thật, lơ lửng trên không.' },
  { id: 'robot', name: 'Robot mini', icon: '🤖', lv: 7, src: 'p', voice: 'beep', food: '🔋', fan: 1, d: 'Chạy bằng bánh xe, đèn ăng-ten nhấp nháy.' },
  { id: 'ghost', name: 'Ma nhỏ hiền', icon: '👻', lv: 8, src: 'p', voice: 'whoo', food: '🍭', fan: 1, d: 'Phát sáng mờ mờ, chỉ thích doạ cho vui.' },
  { id: 'unicorn', name: 'Kỳ lân', icon: '🦄', lv: 10, src: 'p', voice: 'neigh', food: '🌈', fan: 1, d: 'Sừng vàng lấp lánh, bờm cầu vồng.' },
  { id: 'spirit', name: 'Hươu ánh trăng', icon: '🌙', lv: 11, file: 'Stag', src: 'q', h: 1.65, voice: 'chime', food: '🌸', fan: 'spirit', d: 'Toả ánh bạc dịu, gạc lấp lánh như sao.' },
  { id: 'dragon', name: 'Rồng con', icon: '🐉', lv: 12, src: 'p', voice: 'growl', food: '🔥', fan: 1, d: 'Bay vỗ cánh, thỉnh thoảng phun lửa nhỏ.' },
  { id: 'shadow', name: 'Sói bóng đêm', icon: '🌑', lv: 13, file: 'Wolf', src: 'q', h: 1.27, voice: 'howl', food: '🌑', fan: 'shadow', d: 'Bộ lông tím than, mắt rực như sao băng.' },
  { id: 'phoenix', name: 'Phượng hoàng', icon: '🔥', lv: 14, file: 'v_owl', src: 'v', h: 0.9, voice: 'tweet', food: '🌶️', fly: true, fan: 'fire', d: 'Bộ lông lửa rực rỡ, toả sáng cả bầu trời đêm.' },
];
const OLD = { dog: 'shiba', bunny: 'cat', hamster: 'cat', duck: 'owl', penguin: 'owl', parrot: 'owl', panda: 'shiba', turtle: 'cat' };
export const petInfo = (id) => PETS.find((p) => p.id === (OLD[id] || id)) || PETS[0];
export const preloadPets = () => Promise.all([...new Set(PETS.filter((p) => p.file).map((p) => p.file + '|' + p.src))].map((k) => { const [f, s] = k.split('|'); return load('pets/' + f + '.glb', { smooth: s === 'q' }); }));

// tên hoạt ảnh của từng bộ mô hình
const CLIPS = {
  q: { idle: 'Idle', alt: 'Idle_2', walk: 'Walk', run: 'Gallop', eat: 'Eating', jump: 'Gallop_Jump', happy: 'Idle_2', sit: 'Idle_2_HeadLow|Idle_Headlow', sleep: 'Idle_2_HeadLow|Idle_Headlow', hit: 'Idle_HitReact1' },
  v: { idle: 'idle', alt: 'idle_alt', walk: 'walk', run: 'run', eat: 'eat', jump: 'jump', happy: 'call', sit: 'sit', sleep: 'sleep', fly: 'fly', hit: 'hit' },
};
const SIZE = new Map(); // chiều cao gốc mỗi tệp (đo một lần)
const LOOP_ONCE = new Set(['jump', 'hit']);
function tintMats(o, fn) { o.traverse((m) => { if (!m.isMesh) return; m.material = Array.isArray(m.material) ? m.material.map((x) => fn(x.clone(), m)) : fn(m.material.clone(), m); }); }
function decorate(g, U, P, model) {
  if (P.fan === 'crystal') tintMats(model, (m) => { m.color.lerp(new THREE.Color('#9fd8ff'), 0.75); m.emissive = new THREE.Color('#3aa0ff'); m.emissiveIntensity = 0.45; m.roughness = 0.25; m.metalness = 0.3; return m; });
  if (P.fan === 'spirit') tintMats(model, (m) => { m.color.lerp(new THREE.Color('#eef4ff'), 0.7); m.emissive = new THREE.Color('#9fc8ff'); m.emissiveIntensity = 0.35; return m; });
  if (P.fan === 'shadow') tintMats(model, (m) => { if (/Eye/i.test(m.name)) { m.color.set('#b388ff'); m.emissive = new THREE.Color('#d500f9'); m.emissiveIntensity = 2; } else { m.color.lerp(new THREE.Color('#2a1f45'), 0.75); m.emissive = new THREE.Color('#4a2c8a'); m.emissiveIntensity = 0.18; } return m; });
  if (P.fan === 'fire') tintMats(model, (m) => { if (m.map) { m.color.set('#ff8a50'); } else m.color.lerp(new THREE.Color('#ff7043'), 0.7); m.emissive = new THREE.Color('#ff3d00'); m.emissiveIntensity = 0.55; return m; });
  if (P.fan === 'crystal' || P.fan === 'spirit' || P.fan === 'fire' || P.fan === 'shadow') { // hạt lấp lánh bay quanh + đèn nhỏ
    const col = { crystal: '#7fd3ff', spirit: '#e3f0ff', fire: '#ffb74d', shadow: '#b388ff' }[P.fan];
    const n = 18, pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; g.add(pts);
    const seed = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]); U.spark = { pts, pos, seed };
    const L = new THREE.PointLight(col, P.fan === 'fire' ? 1.6 : 0.8, 5, 2); L.position.y = P.h * 0.7; g.add(L); U.light = L;
  }
}
export function makePet(id) {
  const P = petInfo(id);
  if (P.src === 'p') { const g = makeProc(P.id); Object.assign(g.userData.pet, { voice: P.voice, info: P, h: 1.0 }); return g; }
  const g = new THREE.Group(), path = 'pets/' + P.file + '.glb', gl = loadedPet(path);
  const U = { id: P.id, info: P, voice: P.voice, model: null, mixer: null, acts: {}, cur: null, air: 0, airT: 0, h: P.h, fly: !!P.fly, t: Math.random() * 10 };
  g.userData.pet = U;
  if (!gl) { ensurePet(path, P.src === 'q').then((x) => x && fill(x)); return g; } // tải khi cần: lắp mô hình vào sau
  fill(gl); return g;
  function fill(gl) {
  const { scene: model, animations } = instance(gl);
  if (!SIZE.has(path)) { const bb = new THREE.Box3().setFromObject(model, true); SIZE.set(path, bb.max.y - bb.min.y || 1); }
  const k = P.h / SIZE.get(path); model.scale.multiplyScalar(k); g.add(model); U.model = model;
  U.mixer = new THREE.AnimationMixer(model); const C = CLIPS[P.src];
  for (const [st, names] of Object.entries(C)) { const clip = names.split('|').map((n) => animations.find((a) => a.name === n)).find(Boolean); if (clip) { const a = U.mixer.clipAction(clip); if (LOOP_ONCE.has(st)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } U.acts[st] = a; } }
  decorate(g, U, P, model); play(U, 'idle', 0);
  }
}
const LOADED = new Map();
function loadedPet(path) { return LOADED.get(path); }
const PEND = new Map();
function ensurePet(path, smooth) { if (!PEND.has(path)) PEND.set(path, load(path, { smooth }).then((gl) => { LOADED.set(path, gl); return gl; }).catch(() => null)); return PEND.get(path); }
export async function readyPets(files) { await Promise.all(PETS.filter((p) => p.file && (!files || files.includes(p.id))).map((p) => ensurePet('pets/' + p.file + '.glb', p.src === 'q'))); }
function play(U, st, fade = 0.25) {
  const a = U.acts[st] || U.acts.idle; if (!a || U.cur === a) return; a.reset().setEffectiveWeight(1).play(); if (U.cur) U.cur.crossFadeTo(a, fade, false); U.cur = a; U.state = st;
}
// hoạt ảnh theo trạng thái: v = tốc độ (m/s), act = 'pet' | 'feed' | 'play' | 'sit' | 'sleep' | 'fetch' | null
export function animPet(g, dt, v, act, actT = 0) {
  const U = g.userData.pet; if (!U.model && !U.body) return g; /* mô hình GLB đang tải dần */ if (!U.model) return animProc(g, dt, v, act === 'fetch' ? null : act, actT);
  U.t += dt;
  let st = v > 2.6 ? 'run' : v > 0.15 ? 'walk' : 'idle';
  if (act === 'pet') st = 'happy'; else if (act === 'feed') st = 'eat'; else if (act === 'play') st = 'jump'; else if (act === 'sit') st = 'sit'; else if (act === 'sleep') st = 'sleep';
  if (st === 'idle') { U.idleT = (U.idleT || 0) + dt; if (U.idleT > 7 && U.acts.alt) { st = 'alt'; if (U.idleT > 10) U.idleT = 0; } } else U.idleT = 0;
  if (U.fly) { const want = v > 1.0 || act === 'play' ? 1.4 : 0; U.air += (want - U.air) * Math.min(1, dt * 3); if (U.air > 0.3 && U.acts.fly) st = 'fly'; g.children[0].position.y = U.air + (U.air > 0.3 ? Math.sin(U.t * 3) * 0.08 : 0); }
  play(U, st);
  if (U.cur) U.cur.timeScale = st === 'walk' ? THREE.MathUtils.clamp(v / 1.3, 0.6, 1.8) : st === 'run' ? THREE.MathUtils.clamp(v / 5, 0.8, 1.5) : 1;
  U.mixer.update(dt);
  if (U.spark) { const { pos, seed, pts } = U.spark; for (let i = 0; i < seed.length; i++) { const [a, b, c] = seed[i], k = (U.t * 0.25 + a) % 1, r = 0.35 + b * 0.35; pos[i * 3] = Math.cos(U.t * (0.6 + c) + a * 9) * r; pos[i * 3 + 1] = U.h * (0.2 + k * 1.1) + U.air; pos[i * 3 + 2] = Math.sin(U.t * (0.6 + c) + a * 9) * r; } pts.geometry.attributes.position.needsUpdate = true; pts.material.opacity = 0.5 + Math.sin(U.t * 4) * 0.3; }
  if (U.light) U.light.intensity = (U.info.fan === 'fire' ? 1.4 : 0.7) + Math.sin(U.t * 7) * 0.25;
}
export const petHeight = (g) => { const U = g.userData.pet; return (U.h || 0.6) + (U.air || 0); };

// một mảnh trong life.glb (nặn bằng Blender, tools/blender-isle/pets_sdf.py + life.py)
function part(name, p, x = 0, y = 0, z = 0, sx = 1, mt) { const [[q, m]] = kit(name), o = new THREE.Mesh(q, mt || m); o.position.set(x, y, z); o.scale.x = sx; o.castShadow = true; p.add(o); return o; }
// khớp quay (đầu, chân, đuôi, cánh): nhóm đặt ở điểm gốc để xoay quanh đó
function joint(p, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); p.add(j); return j; }
const MM = {};
const special = {
  slime: () => { const m = kit('pet_slime')[0][1]; return new THREE.MeshPhysicalMaterial({ color: m.color, vertexColors: true, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true, opacity: 0.9, emissive: '#2fc86e', emissiveIntensity: 0.3 }); },
  ghost: () => { const m = kit('pet_ghost')[0][1].clone(); m.emissive.set('#a9b8ff'); m.emissiveIntensity = 0.28; return m; },
  lamp: () => new THREE.MeshStandardMaterial({ color: '#ff5a4a', emissive: '#ff2a1a', emissiveIntensity: 1 }),
};
const sm = (k) => (MM[k] ??= special[k]());

function makeProc(id) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const U = { id, body, legs: [], wings: [], tails: [], head: null, mode: 'walk', baseY: 0, t: Math.random() * 10, glow: null };
  const head = (y, z, ...names) => { U.head = joint(body, 0, y, z); names.forEach((n) => part(n, U.head)); };
  const pair = (list, name, x, y, z, mt, rz = 0) => { for (const s of [-1, 1]) { const j = joint(body, s * x, y, z); part(name, j, 0, 0, 0, s, mt).rotation.z = s * rz; list.push(j); } };
  part(`pet_${id}`, body, 0, 0, 0, 1, special[id] && sm(id));
  switch (id) {
    case 'slime': U.mode = 'squish'; part('pet_slime_face', body); part('pet_slime_leaf', body, 0, 0.435, -0.05); break;
    case 'cloud': U.mode = 'float'; for (const z of [0.12, -0.12]) pair(U.legs, 'pet_cloud_leg', 0.1, -0.12, z); head(0.09, 0.24, 'pet_cloud_head', 'pet_cloud_head_face'); break;
    case 'robot': U.mode = 'roll'; part('pet_robot_glow', body); pair(U.legs, 'pet_robot_leg', 0.16, 0.082, 0); pair(U.wings, 'pet_robot_arm', 0.185, 0.27, 0, null, 0.2); head(0.46, 0, 'pet_robot_head', 'pet_robot_head_glow'); U.glow = part('pet_robot_lamp', U.head, 0, 0, 0, 1, sm('lamp')); break;
    case 'ghost': { U.mode = 'float'; part('pet_ghost_face', body); const h = part('pet_ghost_hat', body, 0, 0.27, -0.03); h.rotation.set(-0.12, 0, 0.1); pair(U.wings, 'pet_ghost_wing', 0.18, 0.03, 0.03, sm('ghost')); break; }
    case 'unicorn': for (const z of [0.12, -0.14]) pair(U.legs, 'pet_unicorn_leg', 0.085, -0.08, z); body.children.forEach((o) => (o.position.y += 0.33)); U.tails.push(joint(body, 0, 0.39, -0.2)); part('pet_unicorn_tail', U.tails[0]); head(0.67, 0.22, 'pet_unicorn_head', 'pet_unicorn_head_face', 'pet_unicorn_mane'); part('pet_horn', U.head, 0, 0.14, 0.07).rotation.x = 0.35; break;
    case 'dragon': U.mode = 'fly'; U.fire = true; pair(U.wings, 'pet_dragon_wing', 0.1, 0.09, -0.05, null, 0.25); pair(U.legs, 'pet_dragon_leg', 0.105, -0.11, 0.1); pair(U.legs, 'pet_dragon_leg', 0.12, -0.12, -0.12); U.tails.push(joint(body, 0, -0.03, -0.17)); part('pet_dragon_tail', U.tails[0]); head(0.24, 0.18, 'pet_dragon_head', 'pet_dragon_head_face'); break;
  }
  if (['fly', 'float'].includes(U.mode)) U.air = U.mode === 'fly' ? 1.5 : 1.0;
  g.scale.setScalar(1.8); // to hơn chút cho dễ nhìn bên cạnh nhân vật
  g.userData.pet = U;
  return g;
}

// hoạt ảnh theo trạng thái: v = tốc độ (m/s), act = 'pet' | 'feed' | 'play' | 'sit' | null
function animProc(g, dt, v, act, actT = 0) {
  const U = g.userData.pet; U.t += dt; const t = U.t, mv = Math.min(1, v / 2.5), b = U.body;
  b.position.set(0, U.air || 0, 0); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1);
  const sw = Math.sin(t * 11) * 0.7 * mv;
  U.legs.forEach((l, i) => { if (U.mode === 'roll') l.rotation.x += v * dt * 6; else l.rotation.x = (i % 2 === (i < 2 ? 0 : 1) ? sw : -sw) * (U.mode === 'waddle' ? 0.6 : 1); });
  if (U.mode === 'hop' || U.mode === 'squish') { const hp = mv > 0.05 ? Math.abs(Math.sin(t * 7)) : Math.abs(Math.sin(t * 2)) * 0.15; b.position.y += hp * (U.mode === 'hop' ? 0.22 : 0.12); if (U.mode === 'squish') b.scale.set(1 + (1 - hp) * 0.12, 0.88 + hp * 0.22, 1 + (1 - hp) * 0.12); }
  if (U.mode === 'waddle') b.rotation.z = Math.sin(t * 9) * 0.14 * (0.3 + mv);
  if (U.mode === 'scurry' || U.mode === 'walk' || U.mode === 'slow') b.position.y += Math.abs(Math.sin(t * 11)) * 0.025 * mv;
  if (U.air) { b.position.y += Math.sin(t * 2.4) * 0.09; b.rotation.x = -mv * 0.2; if (U.mode === 'float') b.rotation.z = Math.sin(t * 1.7) * 0.06; }
  const flap = U.mode === 'fly' ? Math.sin(t * (14 - mv * 4)) * 0.75 : Math.sin(t * 3) * 0.25;
  U.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * flap));
  U.tails.forEach((tl, i) => { tl.rotation.y = (tl.userData.y0 ??= tl.rotation.y) + Math.sin(t * (act === 'pet' ? 18 : 6) + i) * (act === 'pet' ? 0.6 : 0.25); });
  if (U.head) { U.head.rotation.set(Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.7) * 0.25, 0); }
  if (U.glow) U.glow.material.emissiveIntensity = 0.6 + Math.sin(t * 6) * 0.5;
  if (U.light) U.light.intensity = 0.7 + Math.sin(t * 9) * 0.2;
  // hành động
  if (act === 'pet') { b.rotation.z += Math.sin(actT * 10) * 0.15; if (U.head) U.head.rotation.x = 0.25; }
  else if (act === 'feed') { if (U.head) U.head.rotation.x = 0.35 + Math.abs(Math.sin(actT * 12)) * 0.35; }
  else if (act === 'play') { const k = Math.min(1, actT / 1.2); b.position.y += Math.sin(k * Math.PI) * 0.7; b.rotation.y = k * Math.PI * 2; }
  else if (act === 'sit') { if (U.legs.length === 4 && U.mode === 'walk') { U.legs[2].rotation.x = U.legs[3].rotation.x = -1.3; b.rotation.x = -0.35; b.position.y -= 0.08; } }
}

// ---------- quản lý thú cưng trong thế giới ----------
export function createPets(C) {
  const { scene, W, P, getMe, saveMe, lv, toast, esc, modal, audio } = C;
  const live = [], fx = [];
  const emojiTex = new Map();
  const etex = (e) => { if (!emojiTex.has(e)) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.font = '52px system-ui, "Apple Color Emoji", "Noto Color Emoji"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(e, 32, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; emojiTex.set(e, t); } return emojiTex.get(e); };
  function pop(x, y, z, e = '❤️', n = 3) { for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: etex(e), transparent: true, depthWrite: false })); s.scale.setScalar(0.42); s.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4); s.userData = { t: -k * 0.2, vx: (Math.random() - 0.5) * 0.4 }; scene.add(s); fx.push(s); } }
  const voice = (L, kind) => audio && audio.animal && audio.animal(kind || L.g.userData.pet.voice, { x: L.x, z: L.z });
  const mine = () => { const me = getMe(); me.pets = (me.pets || []).map((p) => ({ ...p, sp: petInfo(p.sp).id })); me.petOn = (me.petOn || me.pets.map((_, i) => i)).filter((i) => i < me.pets.length).slice(0, 2); return me; };
  const ply = () => C.player && C.player();
  const setPose = (pl, pose, ms) => { P.emote = { pose, until: performance.now() + ms }; pl.userData.pose = pose; };
  // ---------- quả bóng ----------
  let ball = null;
  const ballMesh = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const q = c.getContext('2d'); q.fillStyle = '#d4e157'; q.fillRect(0, 0, 64, 32); q.strokeStyle = '#ffffff'; q.lineWidth = 3; q.beginPath(); q.moveTo(0, 8); q.bezierCurveTo(20, 30, 44, 30, 64, 8); q.moveTo(0, 24); q.bezierCurveTo(20, 2, 44, 2, 64, 24); q.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); m.castShadow = true; return m; };
  function sync() {
    const me = mine();
    for (const L of live.splice(0)) scene.remove(L.g);
    W.triggers = W.triggers.filter((t) => t.id !== 'pet');
    me.petOn.forEach((i, slot) => { const p = me.pets[i]; if (!p) return; const g = makePet(p.sp); const ang = P.face + Math.PI + (slot ? 0.6 : -0.6);
      const L = { i, slot, g, x: P.pos.x + Math.sin(ang) * 1.8, z: P.pos.z + Math.cos(ang) * 1.8, y: P.ground || 0, face: P.face, act: null, actT: 0, dur: 0, v: 0, idle: 0, mode: 'follow' };
      L.trig = { id: 'pet', i, x: L.x, z: L.z, r: 1.9, fy: 0 }; W.triggers.push(L.trig);
      g.position.set(L.x, L.y, L.z); scene.add(g); live.push(L);
      g.userData.tagY = petHeight(g) + 0.45; if (C.tagFor) C.tagFor(g, `${petInfo(p.sp).icon} ${esc(clean(p.name, petInfo(p.sp).name))}`).classList.add('pettag'); });
  }
  const face = (L, tx, tz, dt, k = 8) => { let a = Math.atan2(tx - L.x, tz - L.z) - L.face; a = Math.atan2(Math.sin(a), Math.cos(a)); L.face += a * Math.min(1, dt * k); };
  const moveTo = (L, tx, tz, sp, dt) => { const dx = tx - L.x, dz = tz - L.z, d = Math.hypot(dx, dz); if (d < 0.05) return 0; const s = Math.min(d, sp * dt); L.x += (dx / d) * s; L.z += (dz / d) * s; face(L, tx, tz, dt); return s / dt; };
  let decay = 0, chatT = 10, busy = null;
  function update(dt) {
    const me = getMe(); if (!me) return;
    decay += dt; if (decay > 60) { decay = 0; for (const p of me.pets || []) p.love = Math.max(0, (p.love ?? 50) - 1); }
    const moving = P.vel ? Math.hypot(P.vel.x, P.vel.z) : 0, pl = ply(), pose = pl ? pl.userData.pose : 'idle';
    // bóng bay theo đường parabol rồi nảy
    if (ball && !ball.held) { const b = ball; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const gy = (P.ground || 0) + 0.11; if (b.y < gy) { b.y = gy; if (Math.abs(b.vy) > 1.5) { b.vy *= -0.45; b.vx *= 0.6; b.vz *= 0.6; } else { b.vy = 0; b.vx *= 0.9; b.vz *= 0.9; b.landed = true; } } b.m.position.set(b.x, b.y, b.z); b.m.rotation.x += dt * 8; }
    for (const L of live) {
      const U = L.g.userData.pet, side = L.slot ? 1 : -1; let sp = 0;
      if (L.act) { L.actT += dt; if (L.actT > L.dur) { L.act = null; L.actT = 0; } }
      if (L.mode === 'fetch' && ball) {
        sp = moveTo(L, ball.x, ball.z, 6.5, dt);
        if (Math.hypot(ball.x - L.x, ball.z - L.z) < 0.55 && ball.y < (P.ground || 0) + 0.6) { ball.held = L; L.mode = 'return'; voice(L); }
      } else if (L.mode === 'return') {
        sp = moveTo(L, P.pos.x + Math.sin(P.face) * 1.1, P.pos.z + Math.cos(P.face) * 1.1, 5.5, dt);
        if (ball && ball.held === L) { const h = petHeight(L.g) * 0.55, f = U.h * 0.55; ball.m.position.set(L.x + Math.sin(L.face) * f, L.y + h, L.z + Math.cos(L.face) * f); }
        if (Math.hypot(P.pos.x - L.x, P.pos.z - L.z) < 1.5) { if (ball) { scene.remove(ball.m); ball = null; } L.mode = 'follow'; L.act = 'pet'; L.actT = 0; L.dur = 1.8; voice(L); pop(L.x, L.y + petHeight(L.g) + 0.3, L.z, '⭐', 3); love(L.i, 'play', 6); if (pl) setPose(pl, 'cheer', 1400); }
      } else if (!L.act || L.act === 'sit' || L.act === 'sleep') {
        // theo sau chủ, lệch trái/phải; chủ đứng yên thì lững thững quanh đó; chủ ngồi thì ngồi theo
        let tx = P.pos.x - Math.sin(P.face) * 1.6 + Math.cos(P.face) * side * 1.0, tz = P.pos.z - Math.cos(P.face) * 1.6 - Math.sin(P.face) * side * 1.0;
        if (moving < 0.3) { L.idle += dt; if (L.idle > 5 + L.slot * 2) { L.idle = 0; L.wx = (Math.random() - 0.5) * 3; L.wz = (Math.random() - 0.5) * 3; } tx += L.wx || 0; tz += L.wz || 0; } else L.wx = L.wz = 0;
        const d = Math.hypot(tx - L.x, tz - L.z); if (d > 30) { L.x = tx; L.z = tz; }
        if (d > 0.3) sp = moveTo(L, tx, tz, Math.min(8, d * 2.4), dt);
        L.act = pose === 'sit' && moving < 0.1 && d < 0.5 ? (U.acts && U.acts.sleep && L.idle > 3 ? 'sleep' : 'sit') : L.act === 'sit' || L.act === 'sleep' ? null : L.act; if (L.act === 'sit' || L.act === 'sleep') L.dur = 1e9;
        if (pose === 'dance' && Math.random() < dt * 0.4 && !L.act) { L.act = 'play'; L.actT = 0; L.dur = 1.1; }
      } else if (pl) face(L, P.pos.x, P.pos.z, dt, 6);
      L.y += ((P.ground || 0) - L.y) * Math.min(1, dt * 6);
      L.v += (sp - L.v) * Math.min(1, dt * 8);
      L.g.position.set(L.x, L.y, L.z); L.g.rotation.y = L.face; animPet(L.g, dt, L.v, L.act, L.actT);
      L.trig.x = L.x; L.trig.z = L.z; L.trig.fy = L.y;
      if (U.fire && L.act === 'play' && L.actT > 0.6 && L.actT < 0.7) pop(L.x + Math.sin(L.face) * 0.5, L.y + (U.air || 0) + 0.4, L.z + Math.cos(L.face) * 0.5, '🔥', 3);
    }
    // thỉnh thoảng bé kêu / nói
    chatT -= dt; if (chatT < 0 && live.length) { chatT = 18 + Math.random() * 22; const L = live[Math.floor(Math.random() * live.length)], p = me.pets[L.i]; if (p && Math.hypot(P.pos.x - L.x, P.pos.z - L.z) < 10) { voice(L); if (C.bubble && Math.random() < 0.6) C.bubble(L.g, sayOf(p)); } }
    for (let i = fx.length - 1; i >= 0; i--) { const s = fx[i], u = s.userData; u.t += dt; if (u.t < 0) { s.visible = false; continue; } s.visible = true; if (!u.stay) { s.position.y += dt * 0.9; s.position.x += u.vx * dt; } s.material.opacity = Math.max(0, 1 - u.t / (u.life || 1.4)); if (u.t > (u.life || 1.4)) { scene.remove(s); s.material.dispose(); fx.splice(i, 1); } }
    if (busy) { busy.t += dt; if (pl && busy.kind === 'throw') { pl.userData.throwK = busy.t / 0.7; if (!busy.thrown && busy.t > 0.32) { busy.thrown = true; throwBall(); } } if (busy.t > busy.dur) { if (pl && ['pat', 'feed', 'throw'].includes(pl.userData.pose)) { P.emote = null; pl.userData.pose = 'idle'; } P.lock = false; busy = null; } }
  }
  const SAYS = { shiba: ['Gâu gâu! 🐾', 'Ném bóng đi chủ ơi!', 'Chủ ơi đợi em!'], husky: ['Gâu! Chạy thi không?', 'Awoo~'], cat: ['Meo~', 'Gãi cằm em đi…', 'Rừ rừ 😺'], fox: ['Kíp kíp!', 'Em nhanh nhất đảo!'], owl: ['Hu hú~', 'Học bài chưa?'], wolf: ['Awoooo 🌙', 'Gừ… em canh cho chủ!'], deer: ['Be be~', 'Cỏ ở đây ngon ghê 🌿'], alpaca: ['Hmmm~ 🦙', 'Lông em mềm không?'], donkey: ['Í ò! 🥕'], pony: ['Hí hí! 🐴', 'Phi nước đại nào!'], kitsune: ['Lông em lấp lánh không? ✨'], slime: ['*bóp bép*', 'Bloop! 💚'], cloud: ['Sắp mưa nè ☔', 'Bay bay~'], robot: ['BEEP BOOP 🤖', 'Pin: 100%!'], ghost: ['Hù! 👻', 'Đừng sợ, em hiền mà~'], unicorn: ['Cầu vồng nè! 🌈', 'Hí hí~'], spirit: ['Trăng đẹp quá 🌙', '✨'], dragon: ['Grào! 🔥', 'Em phun lửa được đó!'], shadow: ['…', 'Em canh gác cho chủ 🌑'], phoenix: ['Bay lên nào! 🔥', 'Chíu chíu~'] };
  const sayOf = (p) => { const a = SAYS[petInfo(p.sp).id] || ['…']; return a[Math.floor(Math.random() * a.length)]; };
  function love(i, kind, gain) { const me = getMe(), p = me.pets[i]; if (!p) return; p.cool = p.cool || {}; const now = Date.now(); if (!p.cool[kind] || now - p.cool[kind] > 20000) { p.cool[kind] = now; p.love = Math.min(100, (p.love ?? 50) + gain); if (kind === 'feed') p.fed = now; saveMe(); } }
  function throwBall() { const pl = ply(); if (ball) scene.remove(ball.m); const m = ballMesh(); scene.add(m); const f = P.face, sp = 6.5 + Math.random();
    ball = { m, x: P.pos.x + Math.sin(f) * 0.4 + Math.cos(f) * -0.35, y: (P.ground || 0) + 1.7, z: P.pos.z + Math.cos(f) * 0.4 - Math.sin(f) * -0.35, vx: Math.sin(f) * sp, vy: 4.6, vz: Math.cos(f) * sp, landed: false, held: null };
    audio && audio.sfx && audio.sfx('whoosh');
    const L = live.find((x) => x.i === busy.i) || live[0]; if (L) setTimeout(() => { L.mode = 'fetch'; L.act = null; voice(L); }, 250); }
  // tương tác: nhân vật đi tới cạnh bé rồi ngồi xổm vuốt ve / cho ăn; ném bóng cho bé chạy nhặt về
  function interact(i, kind) {
    const L = live.find((x) => x.i === i), pl = ply(); if (!L || !pl) { toast('🏠 Bé đang ở Nhà của em – bấm "Dắt đi chơi" để bé ra ngoài cùng em nhé.'); return; }
    if (busy) return; const p = getMe().pets[i], info = petInfo(p.sp);
    if (kind === 'call') { L.mode = 'follow'; L.x = P.pos.x + Math.sin(P.face) * 1.3; L.z = P.pos.z + Math.cos(P.face) * 1.3; voice(L); pop(L.x, L.y + petHeight(L.g), L.z, '🐾', 1); return; }
    if (kind === 'play') { if (ball) return; busy = { kind: 'throw', i, t: 0, dur: 0.75 }; setPose(pl, 'throw', 900); pl.userData.throwK = 0; P.lock = true; P.path = null; P.vel.set(0, 0, 0); return; }
    const doIt = () => {
      const dx = L.x - P.pos.x, dz = L.z - P.pos.z; P.face = Math.atan2(dx, dz); pl.rotation.y = P.face; P.lock = true; P.path = null; P.vel.set(0, 0, 0);
      L.mode = 'follow'; L.act = kind; L.actT = 0; L.dur = 2.6; setPose(pl, kind === 'pet' ? 'pat' : 'feed', 3000); busy = { kind, i, t: 0, dur: 2.6 };
      const top = L.y + petHeight(L.g) + 0.25;
      if (kind === 'feed') { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: etex(info.food), transparent: true, depthWrite: false })); s.scale.setScalar(0.35); s.position.set(P.pos.x + Math.sin(P.face) * 0.7, (P.ground || 0) + 0.75, P.pos.z + Math.cos(P.face) * 0.7); s.userData = { t: 0, vx: 0, stay: true, life: 2.2 }; scene.add(s); fx.push(s);
        audio && audio.animal && audio.animal('munch', { x: L.x, z: L.z }); setTimeout(() => voice(L), 1500); setTimeout(() => pop(L.x, top, L.z, '😋', 1), 1200); love(i, 'feed', 6); }
      else { voice(L, info.id === 'cat' ? 'purr' : null); pop(L.x, top, L.z, '❤️', 4); love(i, 'pet', 3); if (C.bubble) C.bubble(L.g, sayOf(p)); }
    };
    const d = Math.hypot(L.x - P.pos.x, L.z - P.pos.z);
    if (d < 1.7 || !C.walkTo) doIt(); else { L.mode = 'follow'; L.act = 'sit'; L.dur = 6; const a = Math.atan2(P.pos.x - L.x, P.pos.z - L.z); C.walkTo(L.x + Math.sin(a) * 1.0, L.z + Math.cos(a) * 1.0, doIt); }
  }
  const mood = (p) => { const l = p.love ?? 50; return l >= 85 ? ['🥰', 'Cực kỳ yêu em'] : l >= 60 ? ['😊', 'Vui vẻ'] : l >= 35 ? ['🙂', 'Bình thường'] : ['🥺', 'Nhớ chủ – chơi với bé nhé!']; };
  // Electron không hỗ trợ prompt() → tự làm hộp nhập tên
  function askName(title, def, cb) {
    modal(`<div class="big">✏️</div><h2>${title}</h2><input id="petName" maxlength="16" value="${esc(def)}" style="width:100%;font:600 16px var(--sf);padding:10px 12px;border-radius:12px;border:2px solid #d1d1d6;margin:8px 0 14px"><div class="foot"><button class="btn ghost" id="pnBack">Quay lại</button><button class="btn red" id="pnOk">Xong</button></div>`);
    const ip = document.getElementById('petName'); ip.focus(); ip.select();
    const ok = () => { const n = ip.value.trim(); if (n && isBad(n)) { ip.style.borderColor = '#ff3b30'; ip.select(); return toast('🙅 Tên có từ ngữ không phù hợp – các bạn khác cũng nhìn thấy tên này, em đặt tên khác nhé!'); } if (n) cb(n.slice(0, 16)); else openPanel(); };
    document.getElementById('pnOk').onclick = ok; ip.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); }; document.getElementById('pnBack').onclick = () => openPanel();
  }
  function openPanel() {
    const me = mine(), level = lv();
    const owned = me.pets.map((p, i) => { const I = petInfo(p.sp), [mi, mt] = mood(p), on = me.petOn.includes(i);
      return `<div class="petcard ${on ? 'on' : ''}"><div class="pc-h"><i>${I.icon}</i><span><b>${esc(p.name)}</b><small>${I.name} · ${mi} ${mt}</small></span><button class="btn sm ghost" data-ren="${i}" title="Đổi tên">✏️</button></div>
        <div class="pc-love"><div style="width:${p.love ?? 50}%"></div></div>
        <div class="pc-act">${on ? `<button data-a="pet" data-i="${i}">🤲 Vuốt ve</button><button data-a="feed" data-i="${i}">${I.food} Cho ăn</button><button data-a="play" data-i="${i}">🎾 Ném bóng</button><button data-a="call" data-i="${i}">📣 Gọi lại</button><button data-off="${i}">🏠 Để ở nhà</button>` : `<button data-on="${i}">🐾 Dắt đi chơi</button>`}<button class="danger" data-rel="${i}">Trả về</button></div></div>`; }).join('');
    const shop = PETS.map((I) => { const ok = level >= I.lv; return `<button class="petpick ${ok ? '' : 'lock'} ${I.fan ? 'fan' : ''}" data-adopt="${I.id}" title="${esc(I.d)}"><i>${I.icon}</i><b>${I.name}</b><small>${ok ? (I.fan ? '✨ Tưởng tượng' : 'Nhận nuôi') : '🔒 Cấp ' + I.lv}</small></button>`; }).join('');
    modal(`<div class="big">🐾</div><h2>Thú cưng của em</h2><p class="muted" style="margin:0 0 10px">Nuôi tối đa <b>2</b> bé. Đứng gần bé bấm <b>E</b> để vuốt ve; ném bóng để bé chạy nhặt về!</p>
      ${owned ? `<div class="petown">${owned}</div>` : '<p class="muted">Em chưa nuôi bé nào. Chọn một bé bên dưới!</p>'}
      ${me.pets.length < 2 ? `<h3 style="margin:14px 0 8px">Nhận nuôi</h3><div class="petshop">${shop}</div>` : '<p class="muted" style="margin-top:10px">Đã đủ 2 bé. Muốn nuôi bé khác thì “Trả về” một bé trước nhé.</p>'}
      <div class="foot"><button class="btn red" data-x>Xong</button></div>`, 'dlg wide');
    const root = document.querySelector('#ovModal');
    root.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { root.hidden = true; interact(+b.dataset.i, b.dataset.a); }));
    root.querySelectorAll('[data-on]').forEach((b) => (b.onclick = () => { const i = +b.dataset.on; if (!me.petOn.includes(i)) me.petOn.push(i); saveMe(); sync(); openPanel(); }));
    root.querySelectorAll('[data-off]').forEach((b) => (b.onclick = () => { me.petOn = me.petOn.filter((x) => x !== +b.dataset.off); saveMe(); sync(); openPanel(); toast('🏠 Bé đang chơi ở Nhà của em.'); }));
    root.querySelectorAll('[data-ren]').forEach((b) => (b.onclick = () => { const p = me.pets[+b.dataset.ren]; askName('Tên mới cho bé', p.name, (n) => { p.name = n; saveMe(); sync(); openPanel(); }); }));
    root.querySelectorAll('[data-rel]').forEach((b) => (b.onclick = () => { const i = +b.dataset.rel, p = me.pets[i]; if (!confirm(`Trả ${p.name} về trạm cứu hộ? Bé sẽ không còn trong danh sách của em.`)) return; me.pets.splice(i, 1); me.petOn = me.petOn.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)); saveMe(); sync(); openPanel(); }));
    root.querySelectorAll('[data-adopt]').forEach((b) => (b.onclick = () => { const I = petInfo(b.dataset.adopt); if (level < I.lv) return toast(`🔒 ${I.name} mở ở cấp ${I.lv} – ôn luyện để lên cấp nhé!`); if (me.pets.length >= 2) return;
      askName(`Đặt tên cho ${I.icon} ${I.name}`, I.name.split(' ').pop(), (n) => { me.pets.push({ sp: I.id, name: n, love: 50, t: Date.now() }); me.petOn.push(me.pets.length - 1); me.petOn = me.petOn.slice(0, 2); saveMe(); sync(); audio && audio.animal && audio.animal(I.voice);
        toast(`🎉 ${I.icon} ${n} đã về với em! Bé sẽ đi theo em khắp đảo.`, 4500); openPanel(); }); }));
  }
  const promptFor = (t) => { const me = getMe(), p = me && me.pets[t.i]; if (!p) return null; const I = petInfo(p.sp); return { ic: I.icon, t: p.name, s: `${I.name} · ${mood(p)[0]} ${mood(p)[1]} · 🐾 Thú cưng để cho ăn, ném bóng`, b: 'Vuốt ve 🤲', green: true }; };
  return { sync, update, openPanel, interact, promptFor, act: (i, k) => love(i, k, 3), live: () => live, count: () => mine().pets.length };
}
