// Phòng thử thú cưng và nội thất, chỉ cho người phát triển. window.__studio dựng ảnh ghép cho Cửa hàng và ảnh kiểm tra dáng.
import * as THREE from 'three';
import { PETS, ACC } from './pet-data.js';
import { FURN, STYLES } from './home-data.js';
import { makePet, animPet, readyPets, petHeight, dropPet } from './pets.js';
import { loadSet, piece, has } from './homekit.js';
const cv = document.querySelector('#c'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }), sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(24, 1, 0.1, 200); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace;
sc.add(new THREE.HemisphereLight('#ffffff', '#dcd3c0', 1.9)); const d = new THREE.DirectionalLight('#fff1d8', 2); d.position.set(3, 6, 5); sc.add(d); await readyPets(); await loadSet('furn'); await loadSet('homes');
const box = new THREE.Box3(), V = new THREE.Vector3();
function shoot(o, px, yaw = 0.5, pitch = 0.32, pad = 1.08) { r.setSize(px, px, false); cm.aspect = 1; sc.add(o); o.updateMatrixWorld(true); box.setFromObject(o, true); const c = box.getCenter(new THREE.Vector3()), R = box.getSize(V).length() / 2; const D = (R * pad) / Math.sin((cm.fov * Math.PI) / 360); cm.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * D, c.y + Math.sin(pitch) * D, c.z + Math.cos(yaw) * Math.cos(pitch) * D); cm.lookAt(c); cm.updateProjectionMatrix(); r.render(sc, cm); sc.remove(o); }
const sheet = (L, cols, px, f) => { const c = document.createElement('canvas'); c.width = cols * px; c.height = Math.ceil(L.length / cols) * px; const q = c.getContext('2d'); L.forEach((k, i) => { f(k, px); q.drawImage(cv, (i % cols) * px, Math.floor(i / cols) * px); }); return c; };
const pose = (g, act, v = 0, t = 0.8, n = 40) => { for (let i = 0; i < n; i++) animPet(g, 1 / 30, v, act, t + 0); return g; };
const accG = (id) => { const g = makePet('shiba', { acc: { [ACC[id]]: id } }), o = g.userData.pet.acc[0], w = new THREE.Group(); const m = o.clone(); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1); w.add(m); return w; };
window.__studio = {
  pets: () => sheet([...PETS.map((p) => p.id), ...Object.keys(ACC)], 8, 160, (k, px) => { if (ACC[k]) return shoot(accG(k), px, k === 'pack' || k === 'cape' ? 2.7 : 0.45, 0.3); const g = pose(makePet(k), null); shoot(g, px, 0.5, 0.2, 0.92); dropPet(g); }).toDataURL('image/webp', 0.86),
  furn: () => sheet([...Object.keys(FURN), ...Object.keys(STYLES).filter(Boolean).map((s) => 'home:' + s)], 8, 160, (k, px) => { const g = new THREE.Group(); if (k.startsWith('home:')) { const s = k.slice(5), C = { tropic: ['#ffe9c0', '#e2b457', '#8a5a34'], cottage: ['#c98f5c', '#a8503a', '#7a4a2c'], pastel: ['#ffd6e4', '#b69af0', '#ff9fbd'], modern: ['#ffffff', '#5a6b86', '#2f5fa8'], tech: ['#dfe9ff', '#4a5a8c', '#6b7cf0'], tree: ['#d9a066', '#d96a4a', '#8a5a34'] }[s]; g.add(piece('h_' + s, { tint: C[0] }), piece('h_' + s + '_roof', { tint: C[1] }), piece('h_' + s + '_door', { tint: C[2] }), piece('h_' + s + '_win', { tint: '#ffffff' })); } else { g.add(piece(k)); if (k === 'aquarium') g.add(piece('x_tank')); } const F = FURN[k]; shoot(g, px, 0.55, F && F.k === 'r' ? 0.9 : F && F.k === 'w' ? 0.1 : 0.36, 0.98); }).toDataURL('image/webp', 0.86),
  poses: (ids, acts, px = 220, yaw = 0.7) => sheet(ids.flatMap((i) => acts.map((a) => [i, a])), acts.length, px, ([i, a], p) => { const g = makePet(i, a.acc ? { acc: a.acc } : {}); if (a.t === undefined || !a.act) pose(g, a.act || null, a.v || 0); else for (let k = 0; k < 40; k++) animPet(g, 1 / 30, a.v || 0, a.act, a.t); shoot(g, p, a.yaw ?? yaw, 0.18, 1.0); dropPet(g); }).toDataURL('image/webp', 0.9),
};
document.title = 'XONG';
