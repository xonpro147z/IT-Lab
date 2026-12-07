// IT Island – Nông trại (trồng, tưới, thu hoạch rau) và Chuồng thú (cho ăn, vuốt ve, nhặt trứng).
// Mỗi học sinh có luống rau riêng, lưu trên máy (rau vẫn lớn khi em tắt máy).
import * as THREE from 'three';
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
function m(g, c, x, y, z, p, o) { const x3 = new THREE.Mesh(g, mat(c, o)); x3.position.set(x, y, z); x3.castShadow = true; p.add(x3); return x3; }
const B = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));

// ---------- cây rau theo giai đoạn ----------
function cropMesh(kind, stage) {
  const g = new THREE.Group();
  const spots = [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]];
  for (const [x, z] of spots) {
    const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = Math.random() * 6; g.add(p);
    if (stage === 0) { m(geo('seed', () => new THREE.SphereGeometry(0.12, 5, 4)), '#8d6e63', 0, 0.05, 0, p); continue; }
    if (stage === 1) { for (let i = 0; i < 2; i++) { const l = m(B(0.08, 0.3, 0.2), '#7cb342', (i - 0.5) * 0.12, 0.15, 0, p); l.rotation.z = (i - 0.5) * 0.8; } continue; }
    const leaf = kind === 'corn' ? '#689f38' : '#43a047';
    if (stage === 2 || kind === 'carrot' || kind === 'tomato' || kind === 'corn') {
      const h = kind === 'corn' ? (stage === 2 ? 1.2 : 2.0) : kind === 'tomato' ? (stage === 2 ? 0.8 : 1.1) : 0.6;
      if (kind === 'corn' || kind === 'tomato') m(B(0.08, h, 0.08), kind === 'tomato' ? '#a1887f' : leaf, 0, h / 2, 0, p);
      for (let i = 0; i < 4; i++) { const l = m(B(0.1, kind === 'corn' ? 0.8 : 0.5, 0.3), leaf, 0, kind === 'corn' ? h * (0.3 + i * 0.15) : 0.25, 0, p); l.rotation.set(0.6, (i * Math.PI) / 2, 0); l.position.x = Math.cos((i * Math.PI) / 2) * 0.15; l.position.z = Math.sin((i * Math.PI) / 2) * 0.15; }
    }
    if (stage < 3) continue;
    if (kind === 'carrot') { const c = m(geo('carrot', () => new THREE.ConeGeometry(0.16, 0.35, 6)), '#ff7043', 0, 0.08, 0, p); c.rotation.x = Math.PI; }
    if (kind === 'cabbage') { m(geo('cab', () => new THREE.IcosahedronGeometry(0.42, 1)), '#9ccc65', 0, 0.35, 0, p); m(geo('cab2', () => new THREE.IcosahedronGeometry(0.3, 1)), '#c5e1a5', 0, 0.5, 0, p); }
    if (kind === 'tomato') for (let i = 0; i < 3; i++) m(geo('tom', () => new THREE.SphereGeometry(0.13, 8, 6)), '#e53935', Math.cos(i * 2) * 0.18, 0.5 + i * 0.18, Math.sin(i * 2) * 0.18, p);
    if (kind === 'corn') for (const s of [-1, 1]) { const c = m(geo('corn', () => new THREE.CylinderGeometry(0.11, 0.09, 0.5, 6)), '#ffd54f', s * 0.16, 1.2, 0, p); c.rotation.z = s * 0.35; }
    if (kind === 'pumpkin') { const pk = m(geo('pk', () => new THREE.SphereGeometry(0.45, 10, 6)), '#fb8c00', 0, 0.35, 0, p); pk.scale.y = 0.75; m(B(0.08, 0.2, 0.08), '#5d4037', 0, 0.75, 0, p); }
    if (kind === 'watermelon') { const w = m(geo('wm', () => new THREE.SphereGeometry(0.45, 10, 6)), '#2e7d32', 0, 0.32, 0, p); w.scale.set(1.3, 0.75, 1); }
  }
  return g;
}

// ---------- con vật (khối) ----------
function makeAnimal(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const legs = [];
  const leg = (x, z, h, c, w = 0.16) => { const piv = new THREE.Group(); piv.position.set(x, h, z); body.add(piv); m(B(w, h, w), c, 0, -h / 2, 0, piv); legs.push(piv); };
  if (kind === 'chicken') { m(B(0.55, 0.45, 0.7), '#ffffff', 0, 0.55, 0, body); m(B(0.36, 0.36, 0.36), '#ffffff', 0, 0.9, 0.3, body); m(B(0.12, 0.16, 0.2), '#e53935', 0, 1.15, 0.3, body); m(B(0.12, 0.08, 0.14), '#ffb300', 0, 0.88, 0.52, body); m(B(0.1, 0.12, 0.06), '#e53935', 0, 0.78, 0.48, body); m(B(0.3, 0.3, 0.15), '#eeeeee', 0, 0.7, -0.4, body); for (const s of [-1, 1]) { m(B(0.06, 0.06, 0.02), '#1d1d1f', s * 0.12, 0.96, 0.48, body); leg(s * 0.12, 0, 0.32, '#ffb300', 0.07); } }
  if (kind === 'cow') { m(B(1.1, 0.9, 1.8), '#ffffff', 0, 1.25, 0, body); for (const [x, y, z] of [[0.56, 1.3, 0.2], [-0.56, 1.1, -0.4], [0.2, 1.71, -0.5]]) m(B(0.02 + (x ? 0 : 0.5), 0.4, 0.5), '#212121', x, y, z, body); m(B(0.7, 0.7, 0.7), '#ffffff', 0, 1.55, 1.1, body); m(B(0.72, 0.32, 0.3), '#f8bbd0', 0, 1.35, 1.48, body); for (const s of [-1, 1]) { m(B(0.08, 0.08, 0.02), '#1d1d1f', s * 0.18, 1.7, 1.46, body); m(B(0.1, 0.25, 0.1), '#fff8e1', s * 0.28, 2.0, 1.0, body); m(B(0.25, 0.12, 0.1), '#ffffff', s * 0.45, 1.75, 1.0, body); } for (const [x, z] of [[-0.38, 0.6], [0.38, 0.6], [-0.38, -0.6], [0.38, -0.6]]) leg(x, z, 0.82, '#ffffff', 0.24); m(B(0.4, 0.15, 0.35), '#f8bbd0', 0, 0.78, -0.3, body); }
  if (kind === 'pig') { m(B(0.85, 0.7, 1.2), '#f8a5c2', 0, 0.75, 0, body); m(B(0.6, 0.55, 0.5), '#f8a5c2', 0, 0.9, 0.75, body); m(B(0.34, 0.24, 0.12), '#f06292', 0, 0.82, 1.04, body); for (const s of [-1, 1]) { m(B(0.06, 0.06, 0.02), '#1d1d1f', s * 0.15, 1.02, 1.0, body); m(B(0.2, 0.2, 0.06), '#f06292', s * 0.22, 1.2, 0.62, body).rotation.x = 0.4; } for (const [x, z] of [[-0.25, 0.4], [0.25, 0.4], [-0.25, -0.4], [0.25, -0.4]]) leg(x, z, 0.42, '#f48fb1', 0.18); m(B(0.08, 0.08, 0.2), '#f06292', 0, 0.9, -0.66, body); }
  if (kind === 'sheep') { for (let i = 0; i < 7; i++) m(geo('wool', () => new THREE.IcosahedronGeometry(0.38, 0)), '#fafafa', (i % 3 - 1) * 0.3, 1.0 + (i % 2) * 0.18, (Math.floor(i / 3) - 1) * 0.38, body); m(B(0.42, 0.5, 0.45), '#424242', 0, 1.15, 0.7, body); for (const s of [-1, 1]) { m(B(0.07, 0.07, 0.02), '#ffffff', s * 0.12, 1.25, 0.93, body); m(B(0.25, 0.1, 0.12), '#424242', s * 0.3, 1.25, 0.65, body); } for (const [x, z] of [[-0.25, 0.35], [0.25, 0.35], [-0.25, -0.35], [0.25, -0.35]]) leg(x, z, 0.62, '#424242', 0.13); }
  if (kind === 'rabbit') { m(B(0.45, 0.4, 0.6), '#efebe9', 0, 0.35, 0, body); m(B(0.36, 0.34, 0.34), '#efebe9', 0, 0.62, 0.3, body); for (const s of [-1, 1]) { const e = m(B(0.1, 0.42, 0.06), '#efebe9', s * 0.1, 0.95, 0.26, body); e.rotation.z = -s * 0.15; m(B(0.05, 0.28, 0.02), '#f8bbd0', s * 0.1, 0.95, 0.3, body).rotation.z = -s * 0.15; m(B(0.05, 0.05, 0.02), '#1d1d1f', s * 0.1, 0.68, 0.48, body); leg(s * 0.13, 0.15, 0.16, '#efebe9', 0.1); } m(geo('tail', () => new THREE.SphereGeometry(0.1, 6, 4)), '#ffffff', 0, 0.42, -0.32, body); }
  if (kind === 'duck') { m(B(0.45, 0.32, 0.6), '#ffffff', 0, 0.12, 0, body); m(B(0.28, 0.3, 0.28), '#2e7d32', 0, 0.42, 0.25, body); m(B(0.2, 0.06, 0.16), '#ffb300', 0, 0.38, 0.45, body); m(B(0.2, 0.12, 0.2), '#e0e0e0', 0, 0.22, -0.32, body); }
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
        u.body.rotation.x = 0;
        if (!A.target) { A.wait -= dt; if (A.wait <= 0) { const tg = new THREE.Vector3(A.pen.x + (Math.random() - 0.5) * A.pen.hw * 2, 0, A.pen.z + (Math.random() - 0.5) * A.pen.hd * 2); if (!A.pen.house || tg.distanceTo(A.pen.house) > (A.pen.id === 'cow' ? 3.2 : 2.6)) A.target = tg; else A.wait = 0.2; } }
        else { const d = A.target.clone().sub(a.position); d.y = 0; const L = d.length(); if (L < 0.3) { A.target = null; A.wait = 1 + Math.random() * 4; } else { d.multiplyScalar(1 / L); a.position.addScaledVector(d, A.speed * dt); let r = Math.atan2(d.x, d.z) - a.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); a.rotation.y += r * Math.min(1, dt * 6); moving = true; } }
      }
      const sw = moving ? Math.sin(u.t * (A.pen.id === 'rabbit' ? 14 : 10)) * 0.6 : 0;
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
