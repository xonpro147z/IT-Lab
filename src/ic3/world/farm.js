// IT Island – Nông trại (trồng, tưới, thu hoạch rau) và Chuồng thú (cho ăn, vuốt ve, nhặt trứng).
// Mỗi học sinh có luống rau riêng, lưu trên máy (rau vẫn lớn khi em tắt máy).
import * as THREE from 'three';
import { kit } from './isle.js';
import { PLOTS, PENS } from './map.js';

export const CROPS = {
  carrot: { name: 'Cà rốt', icon: '🥕', time: 60, yield: [2, 3] },
  cabbage: { name: 'Bắp cải', icon: '🥬', time: 80, yield: [2, 3] },
  tomato: { name: 'Cà chua', icon: '🍅', time: 90, yield: [3, 4] },
  corn: { name: 'Ngô', icon: '🌽', time: 100, yield: [2, 4], need: 2 },
  pumpkin: { name: 'Bí ngô', icon: '🎃', time: 120, yield: [1, 2], need: 5 },
  watermelon: { name: 'Dưa hấu', icon: '🍉', time: 150, yield: [1, 2], need: 10 },
};
export const ITEMS = { ...Object.fromEntries(Object.entries(CROPS).map(([k, c]) => [k, { name: c.name, icon: c.icon }])), egg: { name: 'Trứng gà', icon: '🥚' }, milk: { name: 'Sữa bò', icon: '🥛' }, wool: { name: 'Lông cừu', icon: '🧶' }, fish: { name: 'Cá rô', icon: '🐟' }, carp: { name: 'Cá chép', icon: '🐠' }, goldfish: { name: 'Cá vàng', icon: '🐡' }, crab: { name: 'Con cua', icon: '🦀' }, shrimp: { name: 'Con tôm', icon: '🦐' }, starfish: { name: 'Sao biển', icon: '⭐' }, shell: { name: 'Vỏ sò', icon: '🐚' } };
// món mỗi con vật thích (cho ăn đúng món được nhiều tim hơn)
export const LIKES = { chicken: ['corn', 'tomato'], cow: ['cabbage', 'corn'], pig: ['pumpkin', 'watermelon', 'tomato'], sheep: ['cabbage', 'carrot'], rabbit: ['carrot', 'cabbage'] };
const GIFT = { chicken: 'egg', cow: 'milk', sheep: 'wool' };

const M = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!M.has(k)) M.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true, ...o })); return M.get(k); };
const G = new Map(); const geo = (k, f) => { if (!G.has(k)) G.set(k, f()); return G.get(k); };
const B = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));

// ---------- cây rau theo giai đoạn ----------
function cropMesh(kind, stage) {
  const g = new THREE.Group();
  const spots = [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]];
  const name = stage === 0 ? 'crop_seed' : stage === 1 ? 'crop_sprout' : `crop_${kind}_${stage}`;
  for (const [x, z] of spots) kit(name).forEach(([q, mt]) => { const o = new THREE.Mesh(q, mt); o.position.set(x, 0, z); o.rotation.y = Math.random() * 6; o.castShadow = o.receiveShadow = true; g.add(o); });
  return g;
}

// ---------- con vật (nặn trong Blender: models/isle/animals.glb – thân liền khối, chân rời để đi) ----------
const LEGS = { cow: [0.34, 0.86, 0.62, -0.6], pig: [0.25, 0.42, 0.36, -0.4], sheep: [0.21, 0.64, 0.3, -0.34], chicken: [0.11, 0.32, 0.02], rabbit: [0.11, 0.2, 0.2, -0.24] }; // lệch ngang, cao hông, trước, sau
const COAT = { cow: ['#ffffff', '#ffffff', '#e9b98c'], pig: ['#ffffff', '#ffe3dc'], sheep: ['#ffffff', '#f1e2c8'], chicken: ['#ffffff', '#e0a468', '#ffffff', '#a97b5c'], rabbit: ['#ffffff', '#c9a183', '#a59a96', '#ffffff'], duck: ['#ffffff'] }, COATS = new Map();
const coat = (m, c) => { if (c === '#ffffff') return m; if (!COATS.has(c)) { const t = m.clone(); t.color.set(c); COATS.set(c, t); } return COATS.get(c); };
let nth = 0;
function makeAnimal(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const legs = [], C = COAT[kind], c = C[nth++ % C.length];
  const add = (name, p) => kit(name).forEach(([q, m]) => { const o = new THREE.Mesh(q, coat(m, c)); o.castShadow = o.receiveShadow = true; p.add(o); });
  add(kind, body);
  if (LEGS[kind]) { const [x, h, ...zs] = LEGS[kind]; for (const z of zs) for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * x, h, z); body.add(piv); add(kind + '_leg', piv); legs.push(piv); } }
  g.scale.setScalar(0.92 + ((nth * 37) % 10) / 60);
  g.userData = { kind, body, legs, t: Math.random() * 10 };
  return g;
}

// ---------- tim bay lên khi vật được cho ăn / vuốt ve ----------
let heartTex = null;
function hearts(scene, pos, n = 5, icon = '♥', color = '#ff3b6b') {
  if (!heartTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 32, 12, 6, 32, 20); g.bezierCurveTo(52, 6, 60, 32, 32, 54); g.fill(); heartTex = new THREE.CanvasTexture(c); }
  const list = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, color, transparent: true, depthWrite: false })); s.scale.setScalar(0.6); s.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 1 + Math.random() * 0.5, (Math.random() - 0.5) * 1.2)); s.userData.v = 1.2 + Math.random(); s.userData.life = 0; scene.add(s); list.push(s); }
  return list;
}

export function createFarm({ scene, W, store, toast, tone, audio }) {
  const root = new THREE.Group(); scene.add(root);
  let key = null, S = null;
  const fresh = () => ({ plots: PLOTS.map(() => null), inv: { carrot: 2, cabbage: 1 }, h: 0, f: 0, pet: 0, eggs: 0 });
  const save = () => { if (!key) return; const all = store.get('thl.ic3.farm', {}); all[key] = S; store.set('thl.ic3.farm', all); };
  const plotG = PLOTS.map((p) => { const g = new THREE.Group(); g.position.set(p.x, 0.36, p.z); root.add(g); const wet = new THREE.Mesh(B(3.8, 0.02, 3.8), mat('#3e2a18', { roughness: 0.4 })); wet.position.y = -0.03; wet.visible = false; g.add(wet); const star = new THREE.Mesh(geo('star', () => new THREE.OctahedronGeometry(0.28, 0)), new THREE.MeshStandardMaterial({ color: '#ffd400', emissive: '#ffb300', emissiveIntensity: 0.7 })); star.position.y = 2.2; star.visible = false; g.add(star); return { g, wet, star, crop: null, stage: -1, kind: null }; });
  const fx = [];

  function setUser(k) { key = k; const all = store.get('thl.ic3.farm', {}); S = { ...fresh(), ...(all[k] || {}) }; if (!Array.isArray(S.plots) || S.plots.length !== PLOTS.length) S.plots = PLOTS.map(() => null); refresh(true); }
  const growTime = (p) => CROPS[p.c].time * (p.w ? 0.6 : 1) * 1000;
  const progress = (p) => Math.min(1, (Date.now() - p.t0) / growTime(p));
  const stageOf = (p) => { const k = progress(p); return k >= 1 ? 3 : k > 0.6 ? 2 : k > 0.2 ? 1 : 0; };
  function refresh(force) {
    if (!S) return;
    PLOTS.forEach((_, i) => {
      const p = S.plots[i], V = plotG[i], st = p ? stageOf(p) : -1, kind = p ? p.c : null;
      V.wet.visible = !!(p && p.w); V.star.visible = st === 3;
      if (!force && st === V.stage && kind === V.kind) return;
      if (V.crop) { V.g.remove(V.crop); V.crop = null; }
      if (p) { V.crop = cropMesh(p.c, st); V.g.add(V.crop); if (V.stage >= 0 && st > V.stage && st === 3) (audio ? audio.sfx('coin', V.g.position) : tone([784, 988], 0.08, 'triangle', 0.07, 0.05)); }
      V.stage = st; V.kind = kind;
    });
  }

  // ---------- con vật ----------
  const animals = [];
  for (const pen of W.pens || []) for (let i = 0; i < pen.n; i++) {
    const a = makeAnimal(pen.id); a.position.set(pen.x + (Math.random() - 0.5) * pen.hw * 2, 0, pen.z + (Math.random() - 0.5) * pen.hd * 2); a.rotation.y = Math.random() * 6; root.add(a);
    animals.push({ a, pen, target: null, wait: Math.random() * 3, eat: 0, speed: pen.id === 'rabbit' ? 2.2 : pen.id === 'chicken' ? 1.6 : 1.1 });
  }
  if (W.pond) for (let i = 0; i < 3; i++) { const d = makeAnimal('duck'); root.add(d); animals.push({ a: d, duck: true, ph: (i / 3) * Math.PI * 2, r: 1.6 + i * 0.8 }); }
  const eggs = []; // trứng chờ nhặt
  function layEgg(pen) { if (eggs.length >= 6) return; const e = new THREE.Mesh(geo('egg', () => new THREE.SphereGeometry(0.16, 8, 6)), mat('#fff8e1')); e.scale.y = 1.3; e.position.copy(pen.house).add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.2, (Math.random() - 0.5) * 2)); e.castShadow = true; root.add(e); eggs.push(e); }

  function update(dt, t) {
    if (S && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) refresh(false);
    plotG.forEach((V) => { if (V.star.visible) { V.star.position.y = 2.2 + Math.sin(t * 3) * 0.2; V.star.rotation.y = t * 2; } });
    for (const A of animals) {
      const a = A.a, u = a.userData; u.t += dt;
      if (A.duck) { const ang = t * 0.4 + A.ph; a.position.set(W.pond.x + Math.cos(ang) * A.r, 0.05 + Math.sin(t * 3 + A.ph) * 0.03, W.pond.z + Math.sin(ang) * A.r); a.rotation.y = -ang; continue; }
      let moving = false;
      if (A.eat > 0) { A.eat -= dt; const d = A.feedAt.clone().sub(a.position); d.y = 0; if (d.length() > 0.9) { d.normalize(); a.position.addScaledVector(d, A.speed * 1.6 * dt); a.rotation.y = Math.atan2(d.x, d.z); moving = true; } else { u.body.rotation.x = 0.35 + Math.sin(u.t * 12) * 0.1; } }
      else {
        u.body.rotation.x = A.pen.id === 'chicken' && !A.target ? 0.55 * Math.max(0, Math.sin(u.t * 1.7)) ** 8 * (1 + Math.sin(u.t * 22) * 0.25) : 0; // gà đứng yên thì mổ thóc
        if (!A.target) { A.wait -= dt; if (A.wait <= 0) { const tg = new THREE.Vector3(A.pen.x + (Math.random() - 0.5) * A.pen.hw * 2, 0, A.pen.z + (Math.random() - 0.5) * A.pen.hd * 2); if (!A.pen.house || tg.distanceTo(A.pen.house) > (A.pen.id === 'cow' ? 3.2 : 2.6)) A.target = tg; else A.wait = 0.2; } }
        else { const d = A.target.clone().sub(a.position); d.y = 0; const L = d.length(); if (L < 0.3) { A.target = null; A.wait = 1 + Math.random() * 4; } else { d.multiplyScalar(1 / L); a.position.addScaledVector(d, A.speed * dt); let r = Math.atan2(d.x, d.z) - a.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); a.rotation.y += r * Math.min(1, dt * 6); moving = true; } }
      }
      const sw = moving ? Math.sin(u.t * (A.pen.id === 'rabbit' ? 14 : 10)) * 0.6 : 0;
      u.body.position.y = moving ? Math.abs(Math.sin(u.t * 10)) * 0.025 : 0; u.body.scale.y = 1 + Math.sin(u.t * 2.2) * 0.012; // nhún khi đi, thở khi đứng
      u.legs.forEach((l, i) => (l.rotation.x = i % 2 ? sw : -sw));
      a.position.y = A.pen.id === 'rabbit' && moving ? Math.abs(Math.sin(u.t * 7)) * 0.3 : 0;
    }
    for (let i = fx.length - 1; i >= 0; i--) { const s = fx[i]; s.userData.life += dt; s.position.y += s.userData.v * dt; s.material.opacity = Math.max(0, 1 - s.userData.life / 1.6); if (s.userData.life > 1.6) { scene.remove(s); s.material.dispose(); fx.splice(i, 1); } }
  }

  // ---------- thao tác ----------
  const unlockedCrops = () => Object.entries(CROPS).filter(([, c]) => !c.need || S.h >= c.need);
  function plotState(i) {
    const p = S.plots[i];
    if (!p) return { state: 'empty', text: 'Luống trống – gieo hạt nào!' };
    const c = CROPS[p.c], k = progress(p);
    if (k >= 1) return { state: 'ripe', text: `${c.icon} ${c.name} đã chín – thu hoạch thôi!` };
    const left = Math.ceil((growTime(p) * (1 - k)) / 1000);
    return { state: 'grow', text: `${c.icon} ${c.name} đang lớn · còn ${left} giây${p.w ? ' · đã tưới 💧' : ''}`, watered: !!p.w };
  }
  function plant(i, kind) { if (S.plots[i]) return; S.plots[i] = { c: kind, t0: Date.now(), w: false }; save(); refresh(true); audio ? audio.sfx('plant') : tone([523, 659], 0.08, 'triangle', 0.06, 0.06); }
  function water(i) {
    const p = S.plots[i]; if (!p || p.w) return false;
    const k = progress(p); p.w = true; p.t0 = Date.now() - k * growTime(p); // giữ nguyên phần đã lớn
    save(); refresh(true); audio ? audio.sfx('water') : tone([880, 1046], 0.06, 'sine', 0.05, 0.05);
    const s = hearts(scene, plotG[i].g.position, 4, '', '#4fc3f7'); fx.push(...s); return true;
  }
  function harvest(i) {
    const p = S.plots[i]; if (!p || progress(p) < 1) return null;
    const c = CROPS[p.c], n = c.yield[0] + Math.floor(Math.random() * (c.yield[1] - c.yield[0] + 1));
    S.inv[p.c] = (S.inv[p.c] || 0) + n; S.h++; S.plots[i] = null; save(); refresh(true);
    audio ? audio.sfx('harvest') : tone([523, 659, 784, 1046], 0.09, 'triangle', 0.06, 0.08); fx.push(...hearts(scene, plotG[i].g.position, 6, '', '#ffd400'));
    return { kind: p.c, n, h: S.h };
  }
  function feed(penId, item) {
    if (!S.inv[item]) return null;
    S.inv[item]--; if (!S.inv[item]) delete S.inv[item]; S.f++;
    const pen = (W.pens || []).find((x) => x.id === penId); const liked = (LIKES[penId] || []).includes(item);
    animals.filter((A) => A.pen === pen).forEach((A, k) => { A.eat = 5; A.target = null; A.feedAt = pen.trough.clone().add(new THREE.Vector3((k - 1) * 0.7, 0, 0)); });
    fx.push(...hearts(scene, pen.trough, liked ? 9 : 4));
    if (audio) { audio.animal(penId, pen.trough); if (liked) setTimeout(() => audio.sfx('heart'), 500); } else tone(liked ? [659, 784, 988, 1318] : [659, 784], 0.1, 'triangle', 0.08, 0.07);
    let gift = null;
    if (GIFT[penId] && (liked || Math.random() < 0.5)) { gift = GIFT[penId]; if (penId === 'chicken') setTimeout(() => layEgg(pen), 2500); else { S.inv[gift] = (S.inv[gift] || 0) + 1; } }
    save();
    return { liked, f: S.f, gift };
  }
  function pet(penId) { const pen = (W.pens || []).find((x) => x.id === penId); fx.push(...hearts(scene, pen.trough, 3, '', '#ff7eb6')); S.pet++; save(); if (audio) { audio.animal(penId, pen.trough); setTimeout(() => audio.sfx('heart'), 400); } }
  function collectEggs() { const n = eggs.length; eggs.forEach((e) => root.remove(e)); eggs.length = 0; if (n) { S.inv.egg = (S.inv.egg || 0) + n; save(); audio ? audio.sfx('coin') : tone([988, 1318], 0.08, 'triangle', 0.06, 0.06); } return n; }
  function take(item, n = 1) { if ((S.inv[item] || 0) < n) return false; S.inv[item] -= n; if (!S.inv[item]) delete S.inv[item]; save(); return true; }
  function give(item, n = 1) { if (!ITEMS[item]) return; S.inv[item] = (S.inv[item] || 0) + n; save(); }
  const ripeCount = () => S ? S.plots.filter((p) => p && progress(p) >= 1).length : 0;

  return { animals: () => animals.map((A) => ({ kind: A.duck ? 'duck' : A.pen.id, pos: A.a.position })), setUser, update, plotState, plant, water, harvest, feed, pet, collectEggs, take, give, unlockedCrops, ripeCount, get eggs() { return eggs.length; }, get inv() { return S ? S.inv : {}; }, get stats() { return S ? { h: S.h, f: S.f } : { h: 0, f: 0 }; } };
}
