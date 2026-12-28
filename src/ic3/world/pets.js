// Thú cưng trong thế giới. Dữ liệu ở pet-data.js, bộ não ở pet-ai.js, thú bông ở plush.js, màn hình nuôi thú ở petui.js.
// Ba nguồn hình: thú bông nặn riêng (plush.glb, 18 loài), mô hình có xương CC0 của Vuena (cú mèo, phượng hoàng), mảnh trong life.glb (6 loài tưởng tượng).
// Bé của em chạy đủ bộ não và va chạm; bé của bạn khác mỗi máy tự dựng lại chuyển động theo vị trí bạn ấy, không gửi gì thêm qua mạng.
import * as THREE from 'three';
import { load, instance } from './assets.js';
import { kit } from './isle.js';
import { clean } from './clean.js';
import { PETS, petInfo, petOf, fixPets, addAff, affLv, cleanPub } from './pet-data.js';
import { makeBrain, stepBrain, makeTrail, stepTrail, setAct, warpTo, spotNear } from './pet-ai.js';
import { makePlush, animPlush, plushLod, ensurePlush, plushReady, dress } from './plush.js';
export { PETS, petInfo };

// tên hoạt ảnh của từng bộ mô hình
const CLIPS = {
  q: { idle: 'Idle', alt: 'Idle_2', walk: 'Walk', run: 'Gallop', eat: 'Eating', jump: 'Gallop_Jump', happy: 'Idle_2', sit: 'Idle_2_HeadLow|Idle_Headlow', sleep: 'Idle_2_HeadLow|Idle_Headlow', hit: 'Idle_HitReact1' },
  v: { idle: 'idle', alt: 'idle_alt', walk: 'walk', run: 'run', eat: 'eat', jump: 'jump', happy: 'call', sit: 'sit', sleep: 'sleep', fly: 'fly', hit: 'hit' },
};
const SIZE = new Map(); // chiều cao gốc mỗi tệp (đo một lần)
const LOOP_ONCE = new Set(['jump', 'hit']);
function tintMats(o, fn) { o.traverse((m) => { if (!m.isMesh) return; m.userData.own = true; m.material = Array.isArray(m.material) ? m.material.map((x) => fn(x.clone(), m)) : fn(m.material.clone(), m); }); }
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
// o: { col, acc, lod } cho thú bông. Mô hình chưa tải xong thì trả nhóm trống rồi lắp vào sau
export function makePet(id, o = {}) {
  const P = petInfo(id);
  if (P.src === 'b') { if (plushReady()) return makePlush(P.id, o); const g = new THREE.Group(); g.userData.pet = { id: P.id, info: P, voice: P.voice, h: P.h, air: 0, t: 0, wait: true }; ensurePlush().then((ok) => { if (!ok || g.userData.gone) return; const q = makePlush(P.id, g.userData.opt || o); for (const c of [...q.children]) g.add(c); g.userData.pet = q.userData.pet; }); return g; }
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
export async function readyPets(files) { await Promise.all([ensurePlush(), ...PETS.filter((p) => p.file && (!files || files.includes(p.id))).map((p) => ensurePet('pets/' + p.file + '.glb', p.src === 'q'))]); }
// trả lại phần riêng của một bé (hạt, đèn, bộ xương, vật liệu nhuộm); hình và vật liệu dùng chung thì giữ
export function dropPet(g) { g.userData.gone = true; g.removeFromParent(); const U = g.userData.pet; if (U.mixer) { U.mixer.stopAllAction(); U.mixer.uncacheRoot(U.model); } g.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.userData.own) for (const m of [].concat(o.material)) m.dispose(); if (o.isPoints) { o.geometry.dispose(); o.material.dispose(); } if (o.isLight && o.dispose) o.dispose(); }); }
const ACT0 = { cheer: 'play', special: 'pet', look: null, wake: null, idle: null };
function play(U, st, fade = 0.25) {
  const a = U.acts[st] || U.acts.idle; if (!a || U.cur === a) return; a.reset().setEffectiveWeight(1).play(); if (U.cur) U.cur.crossFadeTo(a, fade, false); U.cur = a; U.state = st;
}
// hoạt ảnh theo trạng thái: v = tốc độ (m/s), act = 'pet' | 'feed' | 'play' | 'sit' | 'sleep' | 'fetch' | null
export function animPet(g, dt, v, act, actT = 0) {
  const U = g.userData.pet; if (U.wait) return g; if (U.plush) { animPlush(g, dt, v, act, actT); return g; } if (act in ACT0) act = ACT0[act];
  if (!U.model && !U.body) return g; /* mô hình GLB đang tải dần */ if (!U.model) return animProc(g, dt, v, act === 'fetch' ? null : act, actT);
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

// ---------- hạt nhỏ: tim, sao, dấu chân, nốt nhạc, lửa. Một bể dùng chung, không tạo mới lúc chơi ----------
const SHAPE = {
  heart: (q) => { q.fillStyle = '#ff5d7e'; q.beginPath(); q.moveTo(32, 54); q.bezierCurveTo(2, 34, 8, 8, 24, 10); q.quadraticCurveTo(30, 11, 32, 19); q.quadraticCurveTo(34, 11, 40, 10); q.bezierCurveTo(56, 8, 62, 34, 32, 54); q.fill(); q.fillStyle = 'rgba(255,255,255,.75)'; q.beginPath(); q.ellipse(20, 20, 4, 6, 0.6, 0, 7); q.fill(); },
  star: (q) => { q.fillStyle = '#ffd24a'; q.strokeStyle = '#f0a020'; q.lineWidth = 3; q.lineJoin = 'round'; q.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 11 : 25, a = -Math.PI / 2 + (k * Math.PI) / 5; q.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); } q.closePath(); q.fill(); q.stroke(); },
  paw: (q) => { q.fillStyle = '#ffb3c6'; for (const [x, y, a, b] of [[32, 42, 14, 11], [14, 27, 6, 8], [26, 17, 6, 8], [39, 17, 6, 8], [50, 27, 6, 8]]) { q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); q.fill(); } },
  note: (q) => { q.fillStyle = '#7c6cf0'; q.beginPath(); q.ellipse(22, 48, 9, 7, -0.4, 0, 7); q.fill(); q.fillRect(28, 12, 4, 36); q.beginPath(); q.moveTo(30, 12); q.quadraticCurveTo(48, 16, 46, 32); q.quadraticCurveTo(42, 22, 30, 24); q.fill(); },
  zz: (q) => { q.font = '900 46px system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 7; q.strokeStyle = '#3a4a80'; q.strokeText('z', 32, 32); q.fillStyle = '#fff'; q.fillText('z', 32, 32); },
  fire: (q) => { const g = q.createRadialGradient(32, 40, 3, 32, 36, 26); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ff9a3c'); g.addColorStop(1, 'rgba(255,80,40,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); },
};
const TEX = new Map(), texOf = (k) => { if (!TEX.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 64; SHAPE[k](c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; TEX.set(k, t); } return TEX.get(k); };
export function makePuffs(scene, max = 28) {
  const L = []; return { live: () => L.filter((s) => s.visible).length,
    pop(x, y, z, k = 'heart', n = 3, o = {}) { for (let i = 0; i < n; i++) { let s = L.find((q) => !q.visible && q.userData.t >= 0 && !q.userData.on); if (!s) { if (L.length >= max) return; s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); s.userData = { t: 0 }; scene.add(s); L.push(s); } s.material.map = texOf(k); s.material.needsUpdate = true; s.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5); s.userData = { on: true, t: -i * 0.16, vx: (Math.random() - 0.5) * 0.4, vy: o.vy ?? 0.9, life: o.life || 1.3, s: o.s || 0.34 }; s.visible = false; } },
    update(dt) { for (const s of L) { const u = s.userData; if (!u.on) continue; u.t += dt; if (u.t < 0) continue; const k = u.t / u.life; if (k > 1) { u.on = false; u.t = 0; s.visible = false; continue; } s.visible = true; s.position.y += u.vy * dt; s.position.x += u.vx * dt; s.scale.setScalar(u.s * Math.min(1, k * 6)); s.material.opacity = Math.min(1, (1 - k) * 2.2); } },
    end() { for (const s of L) { s.removeFromParent(); s.material.dispose(); } L.length = 0; } };
}
export const SAYS = { shiba: ['Gâu gâu!', 'Ném bóng đi chủ ơi!', 'Chủ ơi đợi em!'], husky: ['Gâu! Chạy thi không?', 'Awoo~'], cat: ['Meo~', 'Gãi cằm em đi…', 'Rừ rừ~'], rabbit: ['Chít!', 'Có cà rốt không ạ?', 'Em nhảy nè!'], fox: ['Kíp kíp!', 'Em nhanh nhất đảo!'], turtle: ['Từ từ thôi…', 'Chậm mà chắc!'], owl: ['Hu hú~', 'Học bài chưa?'], penguin: ['Quác!', 'Nóng quá, đi bơi đi!'], panda: ['Ưm… tre ngon ghê', 'Ôm cái nào!'], wolf: ['Awoooo~', 'Gừ… em canh cho chủ!'], capy: ['Bình tĩnh nào…', 'Ngồi nghỉ chút nhé'], deer: ['Be be~', 'Cỏ ở đây ngon ghê'], alpaca: ['Hmmm~', 'Lông em mềm không?'], donkey: ['Í ò!'], pony: ['Hí hí!', 'Phi nước đại nào!'], kitsune: ['Lông em lấp lánh không?'], slime: ['*bóp bép*', 'Bloop!'], cloud: ['Sắp mưa nè', 'Bay bay~'], robot: ['BEEP BOOP', 'Đang quét… không có virus!'], ghost: ['Hù!', 'Đừng sợ, em hiền mà~'], dino: ['Gràoo!', 'Em là vua đảo này!'], unicorn: ['Cầu vồng nè!', 'Hí hí~'], spirit: ['Trăng đẹp quá'], dragon: ['Grào!', 'Em phun lửa được đó!'], shadow: ['…', 'Em canh gác cho chủ'], phoenix: ['Bay lên nào!', 'Chíu chíu~'] };

// ---------- quản lý thú cưng trong thế giới ----------
export function createPets(C) {
  const { scene, W, P, getMe, saveMe, toast, esc, audio } = C, live = [], puffs = makePuffs(scene), trail = makeTrail(), LOWG = () => !!globalThis.THL_LOW, TINYG = () => !!globalThis.THL_TINY, V = new THREE.Vector3();
  const today = () => new Date().toDateString(), mine = () => { const me = getMe(); if (me && fixPets(me)) save(me, false); return me; };
  const save = (me = getMe(), stamp = true) => { if (stamp) me.petAt = Date.now(); saveMe(); };
  const ply = () => C.player && C.player(), voice = (L, k) => audio && audio.animal && audio.animal(k || L.g.userData.pet.voice, { x: L.b.x, z: L.b.z }), sfx = (k, L) => audio && audio.sfx && audio.sfx(k, L && { x: L.b.x, z: L.b.z });
  const setPose = (pl, pose, ms) => { P.emote = { pose, until: performance.now() + ms }; pl.userData.pose = pose; }, top = (L) => L.b.y + petHeight(L.g) + 0.25, sayOf = (p) => { const a = SAYS[p.kind] || ['…']; return a[Math.floor(Math.random() * a.length)]; };
  // ---------- bóng ----------
  let ball = null, ballM = null, busy = null, distW = 0, chatT = 12, zT = 0;
  const ballMesh = () => { if (ballM) return ballM; const c = document.createElement('canvas'); c.width = 64; c.height = 32; const q = c.getContext('2d'); q.fillStyle = '#d4e157'; q.fillRect(0, 0, 64, 32); q.strokeStyle = '#ffffff'; q.lineWidth = 3; q.beginPath(); q.moveTo(0, 8); q.bezierCurveTo(20, 30, 44, 30, 64, 8); q.moveTo(0, 24); q.bezierCurveTo(20, 2, 44, 2, 64, 24); q.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; ballM = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); ballM.castShadow = true; return ballM; };
  function endBall() { if (ball) { ball.m.removeFromParent(); ball = null; } for (const L of live) if (['fetch', 'return'].includes(L.b.st)) { L.b.st = 'follow'; L.b.tm = 0; } }
  // ---------- đội hình ----------
  function remove(L) { if (C.dropTag) C.dropTag(L.g); if (L.halo) { L.halo.geometry.dispose(); L.halo.material.dispose(); } dropPet(L.g); }
  // dựng lại đúng bé nào thay đổi: đổi tên, đổi phụ kiện không làm bé kia giật về chỗ cũ
  function sync() {
    const me = mine(); if (!me) return; const want = me.petTeam.map((id) => petOf(me, id)).filter(Boolean), key = (p) => [p.kind, p.col, p.name, JSON.stringify(p.acc)].join('|');
    for (let i = live.length - 1; i >= 0; i--) if (!want.some((p) => p.id === live[i].id && p.kind === live[i].kind && p.col === live[i].col)) { if (ball && (ball.held === live[i] || ball.by === live[i])) endBall(); remove(live[i]); live.splice(i, 1); }
    W.triggers = W.triggers.filter((t) => t.id !== 'pet'); const E = env(0, true);
    want.forEach((p, slot) => { const I = petInfo(p.kind); let L = live.find((x) => x.id === p.id);
      if (!L) { const g = makePet(p.kind, { col: p.col, acc: p.acc, lod: LOWG() ? 1 : 0 }); g.userData.opt = { col: p.col, acc: p.acc, lod: LOWG() ? 1 : 0 }; const b = makeBrain({ id: p.id, slot, y: P.ground || 0, slow: I.gait === 'slow', fly: !!I.fly }); L = { id: p.id, kind: p.kind, col: p.col, g, b }; const [x, z] = spotNear(b, E); b.x = x; b.z = z; b.face = P.face; scene.add(g); live.push(L); L.trig = { id: 'pet', i: p.id, x, z, r: 1.9, fy: 0 }; }
      else if (L.key !== key(p) && L.g.userData.pet.plush) dress(L.g, p.acc); else if (L.key !== key(p)) L.g.userData.opt = { col: p.col, acc: p.acc };
      L.b.slot = slot; W.triggers.push(L.trig); if (L.name !== p.name) { L.name = p.name; if (C.dropTag) C.dropTag(L.g); L.g.userData.tagY = I.h ? I.h + 0.45 : petHeight(L.g) + 0.45; if (C.tagFor) C.tagFor(L.g, esc(clean(p.name, I.name))).classList.add('pettag'); } L.key = key(p); L.lv = affLv(p).lv;
      if (L.lv >= 9 && !L.halo && !LOWG()) { L.halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd86b', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); L.halo.position.y = 0.05; L.g.add(L.halo); } });
  }
  const FAST = 14; // xe nhanh hoặc biết bay: bé ngồi chờ, xuống xe thì hiện lại ở chỗ đứng được
  const E0 = { trail, others: [], collide: (p, r) => C.collide(p, r), ground: (x, z, y) => { if (C.water(x, z)) return null; return C.ground(x, z, y); }, busy: (x, z) => W.triggers.some((t) => t.id !== 'pet' && !t.off && Math.hypot(t.x - x, t.z - z) < 1.6) };
  function env(sp, raw) { const pl = ply(), pose = pl ? pl.userData.pose : 'idle', rs = raw ? 0 : C.rideSpeed(); return Object.assign(E0, { x: P.pos.x, z: P.pos.z, y: P.ground || 0, face: P.face, v: sp, sit: pose === 'sit', dance: pose === 'dance', ride: rs > 0, hide: !raw && (!!P.swim || C.away() || rs >= FAST || !!(pl && pl.userData.fly && (P.y - (P.ground || 0)) > 1.5)), ball }); }
  // ---------- một khung hình ----------
  let lx = null, lz = 0, spd = 0;
  // học ở khung Ôn luyện hay trang khác cũng làm bé quý em hơn: cứ 10 câu trả lời thêm thì tính một lần (trần mỗi ngày do care giữ)
  let studyT = 0;
  function studied(me) { const n = (me.st && me.st.answered) || 0; if (!(me.petAns <= n)) { me.petAns = n; return; } if (n - me.petAns >= 10 && me.petTeam) { me.petAns = n; for (const id of [...me.petTeam]) care(id, 'learn', true); } }
  function update(dt) {
    const me = getMe(); if (!me) return; if ((studyT -= dt) < 0) { studyT = 4; studied(me); } puffs.update(dt); if (lx !== null && dt > 0) { const m = Math.hypot(P.pos.x - lx, P.pos.z - lz); spd += ((m > 6 ? 0 : m / dt) - spd) * Math.min(1, dt * 12); if (live.length && m < 6 && !live[0].hid) { distW += m; if (distW > 150) { distW = 0; for (const L of live) care(L.id, 'walk', true); } } } lx = P.pos.x; lz = P.pos.z;
    const E = env(spd), pl = ply(); stepTrail(trail, E.x, E.z, E.y); E.others = live.map((L) => L.b);
    if (ball && !ball.held) { const b = ball; b.t += dt; b.vy -= 9.8 * dt; const p = { x: b.x + b.vx * dt, z: b.z + b.vz * dt }, x1 = p.x, z1 = p.z; C.collide(p, 0.15); if (Math.hypot(p.x - x1, p.z - z1) > 0.02) { b.vx *= -0.35; b.vz *= -0.35; } b.x = p.x; b.z = p.z; b.y += b.vy * dt; const wet = C.water(b.x, b.z), gy = (wet ? -0.4 : C.ground(b.x, b.z, b.y)) + 0.12; if (b.y < gy) { b.y = gy; if (Math.abs(b.vy) > 1.5) { b.vy *= -0.45; b.vx *= 0.6; b.vz *= 0.6; } else { b.vy = 0; b.vx *= 0.9; b.vz *= 0.9; } } b.m.position.set(b.x, b.y, b.z); b.m.rotation.x += (Math.abs(b.vx) + Math.abs(b.vz)) * dt * 3; if (b.t > 14 && !live.some((L) => L.b.st === 'fetch')) endBall(); }
    for (const L of live) {
      const b = L.b, U = L.g.userData.pet, ev = stepBrain(b, dt, Object.assign(E, { dance: E.dance && L.lv >= 6 }));
      if (ev === 'grab' && ball) { ball.held = L; voice(L); } else if (ev === 'bring') { endBall(); setAct(b, 'cheer', 1.6); voice(L); puffs.pop(b.x, top(L), b.z, 'star', 3); care(L.id, 'play'); if (pl) setPose(pl, 'cheer', 1200); } else if (ev === 'lost') { endBall(); toast('Bé không tới được chỗ quả bóng. Em ném chỗ thoáng hơn nhé.'); } else if (ev === 'hide') L.hid = true; else if (ev === 'show') { L.hid = false; puffs.pop(b.x, b.y + 0.6, b.z, 'star', 2); } else if (ev === 'warp' && !L.hid) puffs.pop(b.x, b.y + 0.6, b.z, 'star', 2);
      if (ball && ball.held === L) { const h = petHeight(L.g) * 0.5, f = U.h * 0.5; ball.m.position.set(b.x + Math.sin(b.face) * f, b.y + h, b.z + Math.cos(b.face) * f); }
      L.g.visible = !L.hid; L.trig.off = L.hid || C.riding(); L.trig.x = b.x; L.trig.z = b.z; L.trig.fy = b.y; if (L.hid) continue;
      L.g.position.set(b.x, b.y, b.z); L.g.rotation.y = b.face; if (U.plush) plushLod(L.g, LOWG() || V.copy(L.g.position).distanceTo(C.camera.position) > 16 ? 1 : 0); animPet(L.g, dt, b.v, b.act, b.actT);
      if (L.halo) L.halo.rotation.y += dt * 0.6; if (b.v > 2 && !C.calm()) { L.ft = (L.ft || 0) + b.v * dt; if (L.lv >= 5 && L.ft > 1.6) { L.ft = 0; puffs.pop(b.x, b.y + 0.12, b.z, L.lv >= 8 ? 'star' : 'paw', 1, { vy: 0.12, life: 0.9, s: 0.2 }); } }
      if (U.fire && b.act === 'play' && b.actT > 0.6 && b.actT - dt <= 0.6) puffs.pop(b.x + Math.sin(b.face) * 0.6, b.y + (U.air || 0) + 0.4, b.z + Math.cos(b.face) * 0.6, 'fire', 3);
      if (b.act === 'sleep' && (zT -= dt) < 0) { zT = 1.7; puffs.pop(b.x, top(L) - 0.2, b.z, 'zz', 1, { vy: 0.5, s: 0.26 }); }
    }
    chatT -= dt; if (chatT < 0 && live.length) { chatT = 20 + Math.random() * 25; const L = live[Math.floor(Math.random() * live.length)], p = petOf(me, L.id); if (p && !L.hid && !E.sit && L.b.act !== 'sleep') { voice(L); if (C.bubble && Math.random() < 0.6) C.bubble(L.g, sayOf(p)); } }
    if (busy) { busy.t += dt; if (pl && busy.kind === 'throw') { pl.userData.throwK = busy.t / 0.7; if (!busy.thrown && busy.t > 0.32) { busy.thrown = true; throwBall(); } } if (busy.t > busy.dur) { if (pl && ['pat', 'feed', 'throw'].includes(pl.userData.pose)) { P.emote = null; pl.userData.pose = 'idle'; } P.lock = false; busy = null; } }
    others(dt);
  }
  // ---------- chăm sóc ----------
  function care(id, kind, quiet) { const me = mine(), p = me && petOf(me, id); if (!p) return 0; const l0 = affLv(p).lv, g = addAff(p, kind, today()); if (!g) return 0; p.m = Date.now(); save(me); const l1 = affLv(p); if (l1.lv > l0) { const L = live.find((x) => x.id === id); if (L) { L.lv = l1.lv; puffs.pop(L.b.x, top(L), L.b.z, 'heart', 5); setAct(L.b, 'cheer', 1.8); sync(); } if (C.onLevel) C.onLevel(p, l1); } else if (!quiet && g) puffsGain(id, g); return g; }
  const puffsGain = (id) => { const L = live.find((x) => x.id === id); if (L) puffs.pop(L.b.x, top(L) + 0.2, L.b.z, 'heart', 1); };
  function throwBall() { const L = live.find((x) => x.id === busy.id) || live[0]; if (!L) return; endBall(); const m = ballMesh(); scene.add(m); const f = P.face, sp = 6.5 + Math.random(); ball = { m, t: 0, by: L, x: P.pos.x + Math.sin(f) * 0.4 - Math.cos(f) * 0.35, y: (P.ground || 0) + 1.7, z: P.pos.z + Math.cos(f) * 0.4 + Math.sin(f) * 0.35, vx: Math.sin(f) * sp, vy: 4.6, vz: Math.cos(f) * sp, held: null }; sfx('whoosh'); L.b.st = 'fetch'; L.b.tm = -0.25; L.b.act = null; voice(L); }
  function interact(id, kind) {
    const L = live.find((x) => x.id === id), pl = ply(), me = mine(), p = petOf(me, id); if (!p || !pl) return; if (!L || L.hid) { toast(L ? 'Bé đang nghỉ. Em xuống xe hoặc lên bờ rồi gọi bé nhé.' : 'Bé đang ở Nhà của em. Bấm Dắt đi chơi để bé ra ngoài cùng em nhé.'); return; } if (busy) return;
    if (kind === 'call') { endBall(); const E = env(0); if (Math.hypot(L.b.x - E.x, L.b.z - E.z) > 9) warpTo(L.b, E); L.b.st = 'follow'; L.b.act = null; L.b.rest = 0; setAct(L.b, 'cheer', 1); voice(L); puffs.pop(L.b.x, top(L), L.b.z, 'note', 2); return; }
    if (kind === 'sit' || kind === 'sleep' || kind === 'special') { L.b.st = 'idle'; L.b.rest = kind === 'special' ? 0 : 15; setAct(L.b, kind, kind === 'special' ? 2.4 : 1e9); voice(L); return; }
    if (kind === 'play') { if (ball) return toast('Đợi bé mang quả bóng này về đã nhé.'); busy = { kind: 'throw', id, t: 0, dur: 0.75 }; setPose(pl, 'throw', 900); pl.userData.throwK = 0; hold(); return; }
    const doIt = () => { const dx = L.b.x - P.pos.x, dz = L.b.z - P.pos.z; P.face = Math.atan2(dx, dz); pl.rotation.y = P.face; hold(); L.b.st = 'idle'; L.b.rest = 0; setAct(L.b, kind, 2.6); setPose(pl, kind === 'pet' ? 'pat' : 'feed', 3000); busy = { kind, t: 0, dur: 2.6 };
      if (kind === 'feed') { audio && audio.animal && audio.animal('munch', { x: L.b.x, z: L.b.z }); setTimeout(() => live.includes(L) && (voice(L), puffs.pop(L.b.x, top(L), L.b.z, 'note', 2)), 1500); } else { voice(L, p.kind === 'cat' ? 'purr' : null); puffs.pop(L.b.x, top(L), L.b.z, 'heart', 4); if (C.bubble) C.bubble(L.g, sayOf(p)); } care(id, kind); };
    const d = Math.hypot(L.b.x - P.pos.x, L.b.z - P.pos.z); if (d < 1.7 || !C.walkTo) doIt(); else { L.b.st = 'idle'; L.b.rest = 15; setAct(L.b, 'sit', 6); const a = Math.atan2(P.pos.x - L.b.x, P.pos.z - L.b.z); C.walkTo(L.b.x + Math.sin(a), L.b.z + Math.cos(a), () => live.includes(L) && doIt()); }
  }
  const hold = () => { P.lock = true; P.path = null; P.vel.set(0, 0, 0); };
  const promptFor = (t) => { const me = getMe(), p = me && petOf(me, t.i); if (!p) return null; const I = petInfo(p.kind), a = affLv(p); return { ic: 'paw', t: p.name, s: `${I.name} · ${a.name}`, b: 'Vuốt ve', green: true }; };

  // ---------- thú của bạn khác: chọn bé ở gần, đổi mức chi tiết, bớt nhịp cử động khi xa ----------
  const O = new Map(); let pickT = 0, frame = 0; const BUD = () => (TINYG() ? 0 : LOWG() ? 8 : 28), stat = { near: 0, far: 0, off: 0 };
  function others(dt) {
    frame++; if ((pickT -= dt) <= 0) { pickT = 0.5; const L = []; for (const o of C.players()) { if (!o.av || !o.av.visible || o.st.r) continue; const pt = cleanPub(o.L && o.L.pt); if (!pt.length) continue; const d = Math.hypot(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z); if (d < (LOWG() ? 18 : 36)) pt.forEach((q, i) => L.push({ k: o.id + '/' + i, o, q, i, d: d + i * 4, sig: q.join('|') })); }
      L.sort((a, b) => a.d - b.d); stat.off = Math.max(0, L.length - BUD()); let heavy = 0; const keep = new Set(); for (const w of L.slice(0, BUD())) { const src = petInfo(w.q[0]).src; if (src !== 'b' && ((heavy += 1) > 4 || w.d > 16)) continue; keep.add(w.k); const e = O.get(w.k); if (e && e.sig === w.sig) { e.o = w.o; e.d = w.d; continue; } if (e) dropPet(e.g); const acc = {}; for (const a of w.q[3].split('.')) if (a) acc[C.accSlot(a)] = a; const g = makePet(w.q[0], { col: w.q[2], acc, lod: 1 }), p = w.o.av.position; g.position.copy(p); scene.add(g); O.set(w.k, { ...w, g, x: p.x - 1.2, z: p.z - 1.2, f: 0, v: 0, y: p.y, rest: 0 }); }
      for (const [k, e] of O) if (!keep.has(k)) { dropPet(e.g); O.delete(k); } }
    stat.near = stat.far = 0; let n = 0; for (const e of O.values()) { n++; const av = e.o.av, far = V.copy(e.g.position).distanceTo(C.camera.position) > (LOWG() ? 9 : 15); if (e.g.userData.pet.plush) plushLod(e.g, far ? 2 : 1); far ? stat.far++ : stat.near++; if (!av.parent) { e.g.visible = false; continue; } e.g.visible = av.visible; const st = e.o.st, s = e.i ? 1 : -1, f = av.rotation.y, tx = av.position.x - Math.sin(f) * 1.45 + Math.cos(f) * s * 1.05, tz = av.position.z - Math.cos(f) * 1.45 - Math.sin(f) * s * 1.05, dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz); let sp = 0;
      if (d > 14) { e.x = tx; e.z = tz; } else if (d > (e.v > 0.3 ? 0.15 : 0.9)) { sp = Math.min(11, d * 2.6); e.x += (dx / d) * sp * dt; e.z += (dz / d) * sp * dt; e.f += Math.atan2(Math.sin(Math.atan2(dx, dz) - e.f), Math.cos(Math.atan2(dx, dz) - e.f)) * Math.min(1, dt * 8); } e.v += (sp - e.v) * Math.min(1, dt * 8); e.rest = e.v > 0.3 ? 0 : e.rest + dt; e.y += ((Number.isFinite(st.g) ? st.g : av.position.y) - e.y) * Math.min(1, dt * 6); e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.f; e.acc = (e.acc || 0) + dt; if (!far || (frame + n) % 3 === 0) { animPet(e.g, e.acc, e.v, e.rest > 6 ? 'sit' : null, 0); e.acc = 0; } }
  }
  // bật lại đồ hoạ, rời lớp: dọn hết
  function clear() { endBall(); for (const L of live.splice(0)) remove(L); for (const e of O.values()) dropPet(e.g); O.clear(); W.triggers = W.triggers.filter((t) => t.id !== 'pet'); }
  addEventListener('thl-xp', (e) => { const d = e.detail || {}, me = getMe(); if (!me || !d.give || !Array.isArray(me.petTeam)) return; const k = d.src === 'quest' ? 'quest' : ['quiz', 'test', 'learn', 'lesson', 'office', 'ic3', 'practice'].includes(d.src) ? 'learn' : ''; if (k) for (const id of me.petTeam) care(id, k, true); });
  return { sync, update, interact, care, promptFor, clear, save, mine, live: () => live, count: () => mine().pets.length, stat: () => ({ own: live.length, ...stat, puffs: puffs.live() }) };
}
