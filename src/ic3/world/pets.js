// 🐾 Thú cưng: nuôi tối đa 2 con, đi theo chủ, vuốt ve / cho ăn / ném bóng cho bé nhặt. Có tiếng kêu riêng từng loài.
// Thú thật dùng mô hình có xương + hoạt ảnh (Quaternius, Vuena – CC0); thú tưởng tượng phủ màu/ánh sáng lên mô hình thật
// hoặc dựng riêng (slime, mây, robot, ma, rồng). Lưu: me.pets = [{ sp, name, love, t }], me.petOn = [chỉ số đang dắt theo].
import * as THREE from 'three';
import { load, instance } from './assets.js';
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
  { id: 'unicorn', name: 'Kỳ lân', icon: '🦄', lv: 10, file: 'Horse_White', src: 'q', h: 1.72, voice: 'neigh', food: '🌈', fan: 'unicorn', d: 'Sừng vàng lấp lánh, bờm cầu vồng.' },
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
  const bone = (n) => { let b = null; model.traverse((o) => { if (!b && o.isBone && o.name.replace(/[._]/g, '') === n) b = o; }); return b; };
  if (P.fan === 'unicorn') {
    const head = bone('Head'), hs = 1 / g.scale.x; // gắn vào xương đầu: sừng xoắn vàng + bờm cầu vồng
    if (head) { const k = hs * 0.9, horn = new THREE.Mesh(new THREE.ConeGeometry(0.045 * k, 0.32 * k, 12), new THREE.MeshStandardMaterial({ color: '#ffd54f', metalness: 0.7, roughness: 0.25, emissive: '#ffb300', emissiveIntensity: 0.4 }));
      horn.position.set(0, 0.16 * k, 0.12 * k); horn.rotation.x = 0.5; head.add(horn);
      ['#ff5252', '#ffb74d', '#fff176', '#81c784', '#64b5f6', '#ba68c8'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 * k, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 })); m.scale.set(0.7, 1, 1.4); m.position.set(0, (0.1 - i * 0.05) * k, (-0.05 - i * 0.07) * k); head.add(m); }); }
    tintMats(model, (m) => { if (/Hair/.test(m.name)) { m.color.set('#ffb3e6'); m.emissive = new THREE.Color('#ff80d5'); m.emissiveIntensity = 0.2; } return m; });
  }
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

const MC = new Map();
const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o })); return MC.get(k); };
function bx(p, w, h, d, c, x, y, z, o) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c, o) : c); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
function sp(p, r, c, x, y, z, o, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), typeof c === 'string' ? M(c, o) : c); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; p.add(m); return m; }
function cone(p, r, h, c, x, y, z, rx = 0, rz = 0, o) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), M(c, o)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; p.add(m); return m; }
// khớp quay (chân, đuôi, cánh): nhóm đặt ở điểm gốc để xoay quanh đó
function joint(p, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); p.add(j); return j; }
function eyes(head, w, y, z, s = 0.06, col = '#1d1d1f') { for (const sx of [-1, 1]) { sp(head, s, col, sx * w, y, z); sp(head, s * 0.38, '#ffffff', sx * w + s * 0.3, y + s * 0.35, z + s * 0.6, { emissive: '#ffffff', emissiveIntensity: 0.4 }); } }
function blush(head, w, y, z) { for (const sx of [-1, 1]) bx(head, 0.07, 0.035, 0.01, '#ff8fa3', sx * w, y, z); }
function legs4(g, U, c, w, d, h, r = 0.055) { for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const j = joint(g, sx * w, h, sz * d); bx(j, r * 2, h, r * 2, c, 0, -h / 2, 0); U.legs.push(j); } }

function makeProc(id) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const U = { id, body, legs: [], wings: [], tails: [], head: null, mode: 'walk', baseY: 0, t: Math.random() * 10, glow: null };
  const head = (y, z) => { const h = joint(body, 0, y, z); U.head = h; return h; };
  switch (id) {
    case 'dog': { legs4(body, U, '#e08a3c', 0.13, 0.17, 0.16); bx(body, 0.34, 0.24, 0.5, '#e8913f', 0, 0.28, 0); bx(body, 0.3, 0.12, 0.46, '#fff4e6', 0, 0.2, 0.01);
      const h = head(0.46, 0.27); bx(h, 0.3, 0.26, 0.26, '#e8913f', 0, 0.04, 0); bx(h, 0.16, 0.12, 0.12, '#fff4e6', 0, -0.03, 0.16); sp(h, 0.03, '#222', 0, 0.01, 0.23); eyes(h, 0.07, 0.08, 0.13, 0.035); for (const s of [-1, 1]) cone(h, 0.06, 0.16, '#d97a2c', s * 0.1, 0.22, 0, 0, s * -0.25);
      const t = joint(body, 0, 0.36, -0.25); bx(t, 0.07, 0.07, 0.16, '#e8913f', 0, 0.04, -0.07); U.tails.push(t); break; }
    case 'cat': { legs4(body, U, '#9e9e9e', 0.1, 0.15, 0.16, 0.045); bx(body, 0.26, 0.22, 0.46, '#a8a8a8', 0, 0.27, 0); for (let i = 0; i < 3; i++) bx(body, 0.27, 0.03, 0.05, '#6d6d6d', 0, 0.36, -0.12 + i * 0.12);
      const h = head(0.45, 0.24); bx(h, 0.28, 0.24, 0.24, '#a8a8a8', 0, 0.03, 0); for (const s of [-1, 1]) cone(h, 0.065, 0.12, '#8a8a8a', s * 0.09, 0.2, 0, 0, s * -0.2); eyes(h, 0.065, 0.06, 0.12, 0.038, '#2e7d32'); sp(h, 0.022, '#ff8fa3', 0, -0.01, 0.125); blush(h, 0.1, -0.02, 0.121);
      const t = joint(body, 0, 0.32, -0.23); bx(t, 0.05, 0.05, 0.36, '#8a8a8a', 0, 0.1, -0.14).rotation.x = -0.7; U.tails.push(t); break; }
    case 'bunny': { U.mode = 'hop'; sp(body, 0.2, '#ffffff', 0, 0.22, 0, null, 1, 0.9, 1.15); sp(body, 0.07, '#ffffff', 0, 0.24, -0.23);
      for (const s of [-1, 1]) bx(body, 0.08, 0.08, 0.16, '#f5f5f5', s * 0.1, 0.05, 0.12);
      const h = head(0.4, 0.16); sp(h, 0.14, '#ffffff', 0, 0, 0); for (const s of [-1, 1]) { const e = joint(h, s * 0.06, 0.1, 0); bx(e, 0.06, 0.26, 0.04, '#ffffff', 0, 0.13, 0); bx(e, 0.035, 0.2, 0.01, '#ffb3c1', 0, 0.13, 0.021); e.rotation.z = s * -0.15; U.tails.push(e); } eyes(h, 0.06, 0.03, 0.12, 0.03); sp(h, 0.02, '#ff8fa3', 0, -0.02, 0.135); break; }
    case 'hamster': { U.mode = 'scurry'; sp(body, 0.17, '#f0b36a', 0, 0.16, 0, null, 1, 0.85, 1.15); sp(body, 0.13, '#fff3e0', 0, 0.12, 0.05, null, 1, 0.8, 1.1);
      const h = head(0.24, 0.14); sp(h, 0.12, '#f0b36a', 0, 0, 0); for (const s of [-1, 1]) { sp(h, 0.04, '#e09a4f', s * 0.08, 0.1, 0); sp(h, 0.06, '#fff3e0', s * 0.07, -0.03, 0.06); } eyes(h, 0.05, 0.03, 0.1, 0.025); sp(h, 0.015, '#ff8fa3', 0, 0, 0.12); break; }
    case 'duck': { U.mode = 'waddle'; for (const s of [-1, 1]) { const j = joint(body, s * 0.07, 0.1, 0); bx(j, 0.04, 0.1, 0.04, '#ff9800', 0, -0.05, 0); bx(j, 0.1, 0.02, 0.12, '#ff9800', 0, -0.1, 0.04); U.legs.push(j); }
      sp(body, 0.17, '#ffd54f', 0, 0.24, 0, null, 1, 0.85, 1.25); for (const s of [-1, 1]) { const w = joint(body, s * 0.16, 0.28, 0); sp(w, 0.07, '#ffca28', 0, 0, -0.03, null, 0.4, 0.8, 1.4); U.wings.push(w); }
      const h = head(0.44, 0.12); sp(h, 0.12, '#ffd54f', 0, 0, 0); bx(h, 0.1, 0.04, 0.1, '#ff9800', 0, -0.02, 0.13); eyes(h, 0.06, 0.04, 0.09, 0.025); break; }
    case 'penguin': { U.mode = 'waddle'; for (const s of [-1, 1]) { const j = joint(body, s * 0.08, 0.06, 0.02); bx(j, 0.09, 0.04, 0.14, '#ff9800', 0, -0.03, 0.04); U.legs.push(j); }
      sp(body, 0.2, '#263238', 0, 0.3, 0, null, 1, 1.35, 1); sp(body, 0.16, '#ffffff', 0, 0.27, 0.07, null, 1, 1.25, 0.8); for (const s of [-1, 1]) { const w = joint(body, s * 0.19, 0.38, 0); bx(w, 0.04, 0.24, 0.12, '#263238', 0, -0.12, 0); U.wings.push(w); }
      const h = head(0.6, 0.02); sp(h, 0.13, '#263238', 0, 0, 0); sp(h, 0.1, '#ffffff', 0, -0.02, 0.05, null, 1, 0.9, 0.8); cone(h, 0.035, 0.09, '#ff9800', 0, -0.01, 0.15, Math.PI / 2); eyes(h, 0.045, 0.03, 0.115, 0.022); blush(h, 0.075, -0.02, 0.11); break; }
    case 'fox': { legs4(body, U, '#3e2723', 0.1, 0.16, 0.16, 0.045); bx(body, 0.26, 0.22, 0.48, '#ef6c00', 0, 0.28, 0); bx(body, 0.2, 0.1, 0.3, '#fff3e0', 0, 0.2, 0.08);
      const h = head(0.46, 0.27); bx(h, 0.28, 0.24, 0.24, '#ef6c00', 0, 0.03, 0); bx(h, 0.12, 0.1, 0.14, '#fff3e0', 0, -0.03, 0.15); sp(h, 0.025, '#222', 0, 0.01, 0.23); for (const s of [-1, 1]) cone(h, 0.07, 0.16, '#ef6c00', s * 0.09, 0.22, 0, 0, s * -0.15); eyes(h, 0.07, 0.07, 0.12, 0.032);
      const t = joint(body, 0, 0.32, -0.24); sp(t, 0.12, '#ef6c00', 0, 0.05, -0.18, null, 0.8, 0.8, 1.5); sp(t, 0.07, '#ffffff', 0, 0.08, -0.36); U.tails.push(t); break; }
    case 'panda': { legs4(body, U, '#1d1d1f', 0.13, 0.13, 0.14, 0.07); sp(body, 0.24, '#ffffff', 0, 0.3, 0, null, 1, 0.9, 1.15); bx(body, 0.44, 0.14, 0.18, '#1d1d1f', 0, 0.35, 0.08);
      const h = head(0.52, 0.22); sp(h, 0.18, '#ffffff', 0, 0, 0); for (const s of [-1, 1]) { sp(h, 0.065, '#1d1d1f', s * 0.13, 0.14, -0.02); sp(h, 0.05, '#1d1d1f', s * 0.065, 0.02, 0.14, null, 1, 1.3, 0.6); } eyes(h, 0.065, 0.025, 0.17, 0.022, '#ffffff'); sp(h, 0.025, '#1d1d1f', 0, -0.05, 0.175); break; }
    case 'turtle': { U.mode = 'slow'; legs4(body, U, '#7cb342', 0.15, 0.15, 0.08, 0.05); sp(body, 0.24, '#558b2f', 0, 0.12, 0, null, 1, 0.55, 1.15); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; sp(body, 0.06, '#8bc34a', Math.cos(a) * 0.12, 0.23, Math.sin(a) * 0.14, null, 1, 0.4, 1); }
      const h = head(0.14, 0.28); sp(h, 0.09, '#7cb342', 0, 0, 0); eyes(h, 0.04, 0.03, 0.07, 0.022); blush(h, 0.06, -0.01, 0.075); break; }
    case 'parrot': { U.mode = 'fly'; sp(body, 0.13, '#43a047', 0, 0, 0, null, 1, 1.1, 1.3); for (const s of [-1, 1]) { const w = joint(body, s * 0.1, 0.05, 0); bx(w, 0.3, 0.03, 0.18, s > 0 ? '#1e88e5' : '#1e88e5', s * 0.15, 0, 0); bx(w, 0.12, 0.031, 0.14, '#e53935', s * 0.26, 0, -0.01); U.wings.push(w); }
      const t = joint(body, 0, -0.02, -0.15); bx(t, 0.08, 0.02, 0.28, '#e53935', 0, 0, -0.13); U.tails.push(t);
      const h = head(0.16, 0.1); sp(h, 0.1, '#66bb6a', 0, 0, 0); sp(h, 0.07, '#ffeb3b', 0, -0.02, 0.05, null, 1, 0.8, 0.8); cone(h, 0.035, 0.08, '#ffcc80', 0, -0.03, 0.12, Math.PI / 2 + 0.4); eyes(h, 0.055, 0.03, 0.07, 0.022); break; }
    case 'slime': { U.mode = 'squish'; const jelly = new THREE.MeshPhysicalMaterial({ color: '#66e08a', roughness: 0.15, transmission: 0.35, thickness: 0.4, transparent: true, opacity: 0.82, emissive: '#1b8a3c', emissiveIntensity: 0.25 });
      const b = sp(body, 0.24, jelly, 0, 0.2, 0, null, 1.1, 0.85, 1.1); sp(body, 0.06, '#b9ffd0', 0.05, 0.3, 0.04, { emissive: '#b9ffd0', emissiveIntensity: 0.5 });
      const h = head(0.24, 0.2); eyes(h, 0.07, 0, 0.02, 0.04); bx(h, 0.08, 0.02, 0.01, '#1d1d1f', 0, -0.07, 0.03); U.squishM = b; break; }
    case 'cloud': { U.mode = 'float'; for (const [x, y, z, r] of [[0, 0, 0, 0.2], [0.15, 0.04, 0.05, 0.15], [-0.15, 0.04, 0.05, 0.15], [0, 0.12, -0.1, 0.16], [0.08, 0.05, -0.18, 0.13], [-0.08, 0.05, -0.18, 0.13], [0, 0.16, 0.06, 0.13]]) sp(body, r, '#ffffff', x, y, z, { emissive: '#e3f2fd', emissiveIntensity: 0.25 });
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const j = joint(body, sx * 0.1, -0.12, sz * 0.12); bx(j, 0.05, 0.12, 0.05, '#5d4037', 0, -0.06, 0); U.legs.push(j); }
      const h = head(0.04, 0.2); sp(h, 0.1, '#5d4037', 0, 0, 0, null, 0.9, 1, 0.8); for (const s of [-1, 1]) bx(h, 0.1, 0.04, 0.06, '#5d4037', s * 0.1, 0.02, -0.02); eyes(h, 0.04, 0.02, 0.07, 0.022, '#ffffff'); break; }
    case 'robot': { U.mode = 'roll'; const metal = M('#b0bec5', { metalness: 0.7, roughness: 0.3 }); bx(body, 0.3, 0.26, 0.26, metal, 0, 0.24, 0); bx(body, 0.16, 0.08, 0.01, '#26c6da', 0, 0.26, 0.131, { emissive: '#00e5ff', emissiveIntensity: 1 });
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 14), M('#37474f')); w.rotation.z = Math.PI / 2; w.position.set(s * 0.17, 0.07, 0); body.add(w); U.legs.push(w); }
      const h = head(0.46, 0); bx(h, 0.26, 0.18, 0.22, metal, 0, 0, 0); bx(h, 0.2, 0.1, 0.01, '#102027', 0, 0, 0.111); for (const s of [-1, 1]) bx(h, 0.05, 0.035, 0.012, '#00e5ff', s * 0.05, 0.01, 0.116, { emissive: '#00e5ff', emissiveIntensity: 1.3 });
      bx(h, 0.015, 0.14, 0.015, '#90a4ae', 0, 0.16, 0); U.glow = sp(h, 0.035, '#ff5252', 0, 0.24, 0, { emissive: '#ff1744', emissiveIntensity: 1.5 }); break; }
    case 'ghost': { U.mode = 'float'; const gm = new THREE.MeshStandardMaterial({ color: '#f3f6ff', emissive: '#c5d3ff', emissiveIntensity: 0.55, transparent: true, opacity: 0.78, roughness: 0.4 });
      sp(body, 0.22, gm, 0, 0.12, 0, null, 1, 1.05, 1); const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.24, 12, 1, true), gm); skirt.position.y = -0.04; body.add(skirt); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; sp(body, 0.06, gm, Math.cos(a) * 0.22, -0.17, Math.sin(a) * 0.22); }
      for (const s of [-1, 1]) { const w = joint(body, s * 0.22, 0.05, 0); sp(w, 0.06, gm, s * 0.04, -0.03, 0, null, 0.8, 1.3, 0.8); U.wings.push(w); }
      const h = head(0.16, 0.18); eyes(h, 0.07, 0, 0.02, 0.04); sp(h, 0.03, '#37474f', 0, -0.07, 0.03, null, 1, 1.3, 0.5); blush(h, 0.11, -0.04, 0.03); U.glow = skirt; break; }
    case 'kitsune': { const cr = M('#bbdefb', { emissive: '#64b5f6', emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.25 }); legs4(body, U, '#e3f2fd', 0.1, 0.16, 0.16, 0.045); bx(body, 0.26, 0.22, 0.46, '#e3f2fd', 0, 0.28, 0);
      const h = head(0.46, 0.26); bx(h, 0.28, 0.24, 0.24, '#e3f2fd', 0, 0.03, 0); bx(h, 0.12, 0.1, 0.14, '#ffffff', 0, -0.03, 0.15); for (const s of [-1, 1]) { const e = cone(h, 0.07, 0.17, '#e3f2fd', s * 0.09, 0.22, 0, 0, s * -0.15); cone(h, 0.035, 0.1, '#90caf9', s * 0.09, 0.21, 0.03, 0, s * -0.15, { emissive: '#42a5f5', emissiveIntensity: 0.8 }); } eyes(h, 0.07, 0.07, 0.12, 0.034, '#1565c0'); bx(h, 0.05, 0.05, 0.01, '#42a5f5', 0, 0.12, 0.121, { emissive: '#42a5f5', emissiveIntensity: 1 });
      for (const a of [-0.5, 0, 0.5]) { const t = joint(body, 0, 0.33, -0.22); t.rotation.y = a; const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), cr); k.scale.set(0.8, 0.8, 2.6); k.position.set(0, 0.08, -0.25); k.rotation.x = 0.5; t.add(k); U.tails.push(t); } break; }
    case 'unicorn': { legs4(body, U, '#ffffff', 0.12, 0.18, 0.26, 0.05); for (const l of U.legs) bx(l, 0.11, 0.05, 0.11, '#ffd54f', 0, -0.25, 0); bx(body, 0.3, 0.26, 0.54, '#ffffff', 0, 0.4, 0);
      const h = head(0.62, 0.3); h.rotation.x = -0.25; bx(h, 0.22, 0.22, 0.32, '#ffffff', 0, 0.06, 0.06); bx(h, 0.18, 0.14, 0.12, '#fce4ec', 0, -0.0, 0.26); eyes(h, 0.08, 0.1, 0.16, 0.034, '#6a1b9a'); blush(h, 0.11, 0.03, 0.15); for (const s of [-1, 1]) cone(h, 0.045, 0.1, '#ffffff', s * 0.07, 0.22, -0.02);
      cone(h, 0.035, 0.26, '#ffd54f', 0, 0.3, 0.12, 0.35, 0, { metalness: 0.6, roughness: 0.25, emissive: '#ffb300', emissiveIntensity: 0.4 });
      ['#ff5252', '#ffb74d', '#fff176', '#81c784', '#64b5f6', '#ba68c8'].forEach((c, i) => { bx(h, 0.06, 0.08, 0.06, c, 0, 0.18 - i * 0.07, -0.13 - i * 0.025); bx(body, 0.06, 0.06, 0.06, c, 0, 0.54, 0.2 - i * 0.06); });
      const t = joint(body, 0, 0.46, -0.27); ['#ff5252', '#ffb74d', '#fff176', '#64b5f6', '#ba68c8'].forEach((c, i) => bx(t, 0.07, 0.07, 0.07, c, 0, -i * 0.06, -0.05 - i * 0.03)); U.tails.push(t); break; }
    case 'dragon': { U.mode = 'fly'; const sc = M('#7e57c2'), bel = M('#ffcc80'); sp(body, 0.18, sc, 0, 0, 0, null, 1, 0.95, 1.35); sp(body, 0.13, bel, 0, -0.04, 0.08, null, 1, 0.9, 1.2);
      for (let i = 0; i < 3; i++) cone(body, 0.04, 0.08, '#ffca28', 0, 0.17, 0.1 - i * 0.12);
      for (const s of [-1, 1]) { const w = joint(body, s * 0.13, 0.08, -0.02); const wing = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 3), M('#b39ddb', { side: THREE.DoubleSide })); wing.scale.set(1, 1, 0.12); wing.rotation.z = s * -Math.PI / 2; wing.position.x = s * 0.24; w.add(wing); U.wings.push(w); }
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const j = joint(body, sx * 0.1, -0.12, sz * 0.1); bx(j, 0.06, 0.1, 0.06, sc, 0, -0.05, 0); U.legs.push(j); }
      const t = joint(body, 0, -0.02, -0.22); bx(t, 0.08, 0.08, 0.26, sc, 0, 0, -0.12); cone(t, 0.07, 0.1, '#ffca28', 0, 0, -0.3, -Math.PI / 2); U.tails.push(t);
      const h = head(0.2, 0.18); sp(h, 0.14, sc, 0, 0, 0, null, 1, 0.95, 1.05); bx(h, 0.14, 0.08, 0.12, sc, 0, -0.04, 0.13); for (const s of [-1, 1]) { cone(h, 0.03, 0.13, '#ffe082', s * 0.07, 0.15, -0.05, -0.4, s * -0.3); sp(h, 0.012, '#1d1d1f', s * 0.03, -0.03, 0.195); } eyes(h, 0.065, 0.05, 0.1, 0.034, '#ff6f00'); U.fire = true; break; }
    case 'phoenix': { U.mode = 'fly'; const fm = M('#ff7043', { emissive: '#ff3d00', emissiveIntensity: 0.6 }); sp(body, 0.14, fm, 0, 0, 0, null, 1, 1.05, 1.35); sp(body, 0.1, '#ffd54f', 0, -0.03, 0.07, { emissive: '#ffab00', emissiveIntensity: 0.6 }, 1, 1, 1);
      for (const s of [-1, 1]) { const w = joint(body, s * 0.1, 0.05, 0); for (let k = 0; k < 4; k++) bx(w, 0.16, 0.02, 0.09, ['#ff7043', '#ff9800', '#ffc107', '#ffeb3b'][k], s * (0.08 + k * 0.1), -k * 0.015, -k * 0.035, { emissive: '#ff6d00', emissiveIntensity: 0.6 }); U.wings.push(w); }
      const t = joint(body, 0, -0.02, -0.15); for (let k = 0; k < 5; k++) { const f = bx(t, 0.05, 0.02, 0.42, ['#ffeb3b', '#ffc107', '#ff9800', '#ff7043', '#f4511e'][k], (k - 2) * 0.05, 0, -0.2, { emissive: '#ff6d00', emissiveIntensity: 0.9 }); f.rotation.y = (k - 2) * 0.18; } U.tails.push(t);
      const h = head(0.16, 0.1); sp(h, 0.09, fm, 0, 0, 0); cone(h, 0.03, 0.08, '#ffe082', 0, -0.02, 0.11, Math.PI / 2 + 0.4); for (let k = 0; k < 3; k++) cone(h, 0.02, 0.12, '#ffeb3b', (k - 1) * 0.03, 0.12, -0.02, -0.3, (k - 1) * 0.3, { emissive: '#ffab00', emissiveIntensity: 0.8 }); eyes(h, 0.05, 0.02, 0.07, 0.02);
      const L = new THREE.PointLight('#ff8a3d', 0.8, 4, 2); body.add(L); U.light = L; U.fire = true; break; }
  }
  if (['fly', 'float'].includes(U.mode)) U.air = U.mode === 'fly' ? 1.5 : 1.0;
  body.scale.setScalar(1); g.scale.setScalar(1.8); // to hơn chút cho dễ nhìn bên cạnh nhân vật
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
