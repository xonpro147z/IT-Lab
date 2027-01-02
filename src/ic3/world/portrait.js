import * as THREE from 'three';
import { makeRide, makeAvatar, disposeAvatar, sanitize, animate } from './avatar.js';
import { MODEL_RIDES, rideReady } from './rides3.js';
function initTR() {
  if (!TR) { const cv = document.createElement('canvas'); cv.width = 192; cv.height = 144; const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace; const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a96a3', 1.7)); const d = new THREE.DirectionalLight('#fff4e2', 1.9); d.position.set(4, 6, 5); sc.add(d); const d2 = new THREE.DirectionalLight('#cfe3ff', 0.8); d2.position.set(-5, 3, -4); sc.add(d2); TR = { r, sc, cm: new THREE.PerspectiveCamera(28, 4 / 3, 0.1, 100) }; }
}
// ảnh 3D thu nhỏ của xe (render một lần, lưu cache)
const thumbs = new Map(); let TR = null;
function rideThumb(id, col) {
  const k = id + col; if (thumbs.has(k)) return thumbs.get(k);
  let url = '';
  try {
    initTR();
    if (MODEL_RIDES[id] && !rideReady(id)) return `models/thumbs/${id}.png`; // ảnh chụp sẵn: không phải tải mô hình 3D chỉ để vẽ biểu tượng
    const g = makeRide(id, col);
    g.rotation.y = -0.65; TR.sc.add(g);
    const bb = new THREE.Box3().setFromObject(g), ct = bb.getCenter(new THREE.Vector3()), rad = bb.getSize(new THREE.Vector3()).length() / 2;
    const dist = rad / Math.sin(THREE.MathUtils.degToRad(14)) * 0.92; TR.cm.position.set(ct.x + dist * 0.25, ct.y + dist * 0.32, ct.z + dist * 0.92); TR.cm.lookAt(ct);
    TR.r.render(TR.sc, TR.cm); url = TR.r.domElement.toDataURL('image/png'); TR.sc.remove(g);
    g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  } catch (e) { url = ''; }
  thumbs.set(k, url); return url;
}
// ảnh 3D thu nhỏ của từng món đồ và ảnh chân dung: vẽ chính nhân vật rồi cắt đúng vùng [thấp, cao, nửa rộng, góc quay, lệch ngang]
const CROP = { head: [1.72, 2.86, 0.62, 0.32], hat: [1.85, 3.45, 0.95, 0.35], acc: [1.5, 2.75, 0.55, 0.3], top: [0.72, 1.98, 0.72, 0.35], print: [0.85, 1.9, 0.5, 0.12], bottom: [0.02, 1.12, 0.62, 0.4], shoes: [0, 0.42, 0.44, 0.7], back: [0.4, 2.7, 1.7, Math.PI + 0.35], hand: [0.42, 1.62, 0.55, -0.55, 0.3] };
const PRINTS = ['tee', 'hoodie', 'jacket', 'jersey', 'polo', 'sweater'];
function avThumb(cat, id, L) {
  const P = { ...L, aura: 'none', ride: 'none', back: 'none', hand: 'none', badge: 'off' }; if (cat !== 'head') { P[cat] = id; if (cat !== 'hat') P.hat = 'none'; if (cat === 'animal') P.acc = 'none'; } if (cat === 'print' && !PRINTS.includes(P.top)) P.top = 'tee';
  const sw = { top: 'wear', print: 'wear', bottom: 'legw', shoes: 'feet' }[cat], pet = P.animal !== 'none', bong = pet && !['head', 'animal', 'hair', 'face'].includes(cat); // thú bông: chụp cả người đang mặc món đó
  if (bong) { if (cat === 'wear' || cat === 'legw' || cat === 'feet') delete P[id]; if (sw) P[sw] = 'on'; if (cat === 'top') { P.legw = P.feet = 'off'; P.acc = 'none'; } if (cat === 'bottom') P.feet = 'off'; } else { if (cat === 'bottom' || cat === 'shoes') P.top = 'tee'; if (cat === 'shoes') P.bottom = 'pants'; if (cat !== 'head' && cat !== 'animal') P.animal = 'none'; }
  const k = cat + JSON.stringify(P); if (thumbs.has(k)) return thumbs.get(k);
  let url = '';
  try {
    initTR(); const sq = cat === 'head' || cat === 'animal' || bong || cat === 'walk'; TR.r.setSize(sq ? 160 : 192, sq ? 160 : 144, false); TR.cm.aspect = sq ? 1 : 4 / 3; TR.cm.updateProjectionMatrix();
    const [y0, y1, hw, rot, ox = 0] = cat === 'walk' ? [0, pet ? 3.1 : 2.8, 1.1, 1.1] : bong ? (cat === 'hat' ? [1.45, 3.45, 1.2, 0.3] : cat === 'shoes' || cat === 'feet' ? [0, 1.5, 0.8, 0.45] : cat === 'hand' ? [0.1, 3, 1.15, 0.5] : [0, 2.95, 1.05, cat === 'back' ? 2.7 : 0.3]) : pet && cat !== 'hair' && cat !== 'face' ? [1.5, 3.3, 0.9, 0.25] : CROP[cat === 'animal' ? 'head' : cat], av = makeAvatar(P); if (cat === 'walk') { Object.assign(av.userData, { speed: 1, mps: 4, ph: 1.25 }); animate(av, 0.016); } av.rotation.y = rot; TR.sc.add(av);
    const f = Math.tan(THREE.MathUtils.degToRad(14)), dist = Math.max((y1 - y0) / 2 / f, hw / f / TR.cm.aspect) + 0.4, cy = (y0 + y1) / 2;
    TR.cm.position.set(ox, cy + dist * 0.12, dist); TR.cm.lookAt(ox, cy, 0);
    TR.r.render(TR.sc, TR.cm); url = TR.r.domElement.toDataURL('image/png'); TR.sc.remove(av); disposeAvatar(av);
  } catch { url = ''; }
  if (TR) { TR.r.setSize(192, 144, false); TR.cm.aspect = 4 / 3; TR.cm.updateProjectionMatrix(); }
  if (thumbs.size > 900) thumbs.delete(thumbs.keys().next().value); // cả trường vào ra nhiều ngày cũng không phình bộ nhớ
  thumbs.set(k, url); return url;
}
const img3d = (u) => `<img src="${u}" alt="" style="width:100%;height:100%;object-fit:contain" draggable="false">`;
// Ảnh đại diện 2D (SVG) vẽ từ bộ đồ của nhân vật – dùng cho danh sách người chơi, trang giáo viên
const SKIN = '#f6c9a0';
export const portraitURL = (look = {}) => avThumb('head', '', sanitize(look)) || '';
export function portrait(look = {}, size = 44) {
  const u = avThumb('head', '', sanitize(look)); if (u) return `<img class="av3d" src="${u}" width="${size}" height="${size}" alt="" draggable="false">`;
  // không có WebGL: vẽ phẳng
  const s = look.skin || SKIN, h = look.hairColor || '#1b1b1f', top = ['uniform', 'chef', 'doctor'].includes(look.top) ? '#ffffff' : look.top === 'astro' ? '#eceff1' : look.top === 'ninja' ? '#263238' : look.top === 'pirate' ? '#f5f0e6' : (look.topColor || '#1e88e5');
  const hat = look.hat || 'none', hc = look.hatColor || '#e53935', hair = look.hair || 'short';
  const p = [];
  p.push(`<rect x="10" y="40" width="28" height="12" rx="2" fill="${top}" stroke="rgba(0,0,0,.15)"/>`);
  if (look.top === 'uniform') p.push('<path d="M20 40l4 6 4-6" fill="#e53935"/>');
  if (look.back && /^(angel|fairy|butterfly|bat|dragon|rainbow|bee|leaf|swan|phoenix|crystal|mecha|neon|starwing)$/.test(look.back)) { const wc = look.back === 'rainbow' ? '#ffd400' : look.back === 'bat' ? '#3a2a4a' : look.back === 'dragon' ? '#43a047' : (look.backColor || '#ffffff'); p.unshift(`<path d="M10 44q-12-14-8-26q6 10 10 14z" fill="${wc}" stroke="rgba(0,0,0,.2)"/><path d="M38 44q12-14 8-26q-6 10-10 14z" fill="${wc}" stroke="rgba(0,0,0,.2)"/>`); }
  // tóc phía sau
  const COVER = ['nonla', 'wizard', 'beanie', 'crown', 'helmet', 'dino', 'viking', 'santa', 'chefhat', 'pirate', 'straw'];
  if (hair === 'afro' && !COVER.includes(hat)) p.push(`<circle cx="24" cy="18" r="17" fill="${h}"/>`);
  if (hair === 'twintail') p.push(`<rect x="3" y="18" width="7" height="20" rx="3" fill="${h}"/><rect x="38" y="18" width="7" height="20" rx="3" fill="${h}"/>`);
  if (['long', 'bob'].includes(hair) && !['nonla', 'wizard', 'beanie'].includes(hat)) p.push(`<rect x="9" y="12" width="30" height="${hair === 'long' ? 30 : 24}" rx="2" fill="${h}"/>`);
  p.push(`<rect x="11" y="12" width="26" height="26" rx="3" fill="${s}"/>`);
  // tóc
  if (!COVER.includes(hat)) {
    if (['short', 'side', 'pony', 'buns', 'bob', 'long', 'twintail', 'braid'].includes(hair)) p.push(`<rect x="10" y="9" width="28" height="8" rx="2" fill="${h}"/>`);
    if (hair === 'side') p.push(`<rect x="10" y="15" width="14" height="4" fill="${h}"/>`);
    if (hair === 'spiky') p.push(`<path d="M10 17l3-9 4 6 4-8 4 8 4-8 4 7 3-6v10z" fill="${h}"/>`);
    if (hair === 'buns') p.push(`<rect x="7" y="4" width="9" height="9" rx="2" fill="${h}"/><rect x="32" y="4" width="9" height="9" rx="2" fill="${h}"/>`);
    if (hair === 'curly') p.push(`<circle cx="14" cy="11" r="6" fill="${h}"/><circle cx="24" cy="8" r="7" fill="${h}"/><circle cx="34" cy="11" r="6" fill="${h}"/>`);
    if (hair === 'undercut') p.push(`<path d="M10 16l2-8h26l1 5z" fill="${h}"/>`);
    if (hair === 'mohawk') p.push(`<rect x="21" y="3" width="6" height="11" fill="${h}"/>`);
  }
  // mặt
  const f = look.face || 'smile';
  if (f === 'cool') p.push('<rect x="14" y="21" width="9" height="5" fill="#111"/><rect x="25" y="21" width="9" height="5" fill="#111"/><rect x="22" y="22" width="4" height="2" fill="#111"/>');
  else if (f === 'star') p.push('<text x="18.5" y="27" font-size="8" text-anchor="middle" fill="#ffb300">★</text><text x="29.5" y="27" font-size="8" text-anchor="middle" fill="#ffb300">★</text>');
  else if (f === 'heart') p.push('<text x="18.5" y="27" font-size="8" text-anchor="middle" fill="#ff3b6b">♥</text><text x="29.5" y="27" font-size="8" text-anchor="middle" fill="#ff3b6b">♥</text>');
  else if (f === 'robot') p.push('<rect x="12" y="19" width="24" height="15" fill="#263238"/><rect x="15" y="22" width="5" height="3" fill="#40e0d0"/><rect x="28" y="22" width="5" height="3" fill="#40e0d0"/><rect x="19" y="29" width="10" height="2" fill="#40e0d0"/>');
  else if (f === 'sleepy') p.push('<path d="M16 24q3 2 6 0M26 24q3 2 6 0" stroke="#1d1d1f" stroke-width="1.6" fill="none"/>');
  else if (f === 'wink') p.push('<circle cx="19" cy="24" r="2" fill="#1d1d1f"/><path d="M27 25q2.5-3 5 0" stroke="#1d1d1f" stroke-width="1.6" fill="none"/>');
  else p.push('<circle cx="19" cy="24" r="2" fill="#1d1d1f"/><circle cx="29" cy="24" r="2" fill="#1d1d1f"/>');
  if (f === 'robot') {} else if (f === 'tongue') p.push('<path d="M19 30q5 5 10 0" stroke="#1d1d1f" stroke-width="1.6" fill="none"/><ellipse cx="25" cy="33" rx="2.4" ry="3" fill="#ff6b81"/>');
  else if (f === 'wow') p.push('<ellipse cx="24" cy="32" rx="2" ry="2.6" fill="#1d1d1f"/>');
  else if (f === 'grin') p.push('<path d="M18 30q6 7 12 0z" fill="#1d1d1f"/>');
  else if (f === 'focus' || f === 'cool') p.push('<path d="M20 32h8" stroke="#1d1d1f" stroke-width="1.6"/>');
  else p.push('<path d="M19 30q5 5 10 0" stroke="#1d1d1f" stroke-width="1.6" fill="none"/>');
  if (look.acc === 'glasses') p.push('<rect x="14" y="20" width="9" height="7" fill="none" stroke="#1d1d1f" stroke-width="1.2"/><rect x="25" y="20" width="9" height="7" fill="none" stroke="#1d1d1f" stroke-width="1.2"/>');
  if (look.acc === 'heartglass') p.push('<text x="18.5" y="28" font-size="10" text-anchor="middle" fill="#ff3b6b">♥</text><text x="29.5" y="28" font-size="10" text-anchor="middle" fill="#ff3b6b">♥</text>');
  if (look.acc === 'starglass') p.push('<text x="18.5" y="28" font-size="10" text-anchor="middle" fill="#ffcc00">★</text><text x="29.5" y="28" font-size="10" text-anchor="middle" fill="#ffcc00">★</text>');
  if (look.acc === 'mask') p.push('<rect x="15" y="28" width="18" height="8" rx="3" fill="#e3f2fd" stroke="#b0bec5"/>');
  if (look.acc === 'mustache') p.push(`<path d="M18 30q3-3 6 0q3-3 6 0" stroke="${h}" stroke-width="2.4" fill="none"/>`);
  if (look.acc === 'bowtie') p.push('<path d="M19 40l5 3 5-3v6l-5-3-5 3z" fill="#e53935"/>');
  if (look.acc === 'shades') p.push('<rect x="13" y="21" width="22" height="5" rx="1" fill="#111"/>');
  // mũ
  if (hat === 'cap') p.push(`<rect x="10" y="7" width="28" height="8" rx="2" fill="${hc}"/><rect x="22" y="13" width="18" height="3" fill="${hc}"/>`);
  if (hat === 'beanie') p.push(`<rect x="9" y="6" width="30" height="12" rx="3" fill="${hc}"/><circle cx="24" cy="5" r="3" fill="#fff"/>`);
  if (hat === 'nonla') p.push('<path d="M2 16L24 2l22 14z" fill="#e9d59a" stroke="#b89b53"/>');
  if (hat === 'wizard') p.push(`<path d="M8 14L26 -2 40 14z" fill="${hc}"/><rect x="5" y="12" width="38" height="4" rx="2" fill="${hc}"/>`);
  if (hat === 'starcrown') p.push('<path d="M10 14V3l4 6 3-8 4 8 3-9 3 9 4-8 3 8 4-6v11z" fill="#ffd54f" stroke="#c99a00"/><circle cx="24" cy="11" r="2" fill="#e53935"/><circle cx="17" cy="11" r="1.5" fill="#2979ff"/><circle cx="31" cy="11" r="1.5" fill="#00e676"/><path d="M24-3l1.5 3 3 .5-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.5z" fill="#fff59d"/>');
  if (hat === 'crown') p.push('<path d="M11 14V5l5 5 4-7 4 7 4-7 4 7 5-5v9z" fill="#ffcc00" stroke="#c99a00"/>');
  if (hat === 'phones') p.push(`<path d="M9 22V14a15 13 0 0 1 30 0v8" stroke="${hc}" stroke-width="3" fill="none"/><rect x="6" y="18" width="6" height="9" rx="2" fill="${hc}"/><rect x="36" y="18" width="6" height="9" rx="2" fill="${hc}"/>`);
  if (hat === 'bunny') p.push('<rect x="15" y="-6" width="6" height="17" rx="3" fill="#fff" stroke="#ddd"/><rect x="27" y="-6" width="6" height="17" rx="3" fill="#fff" stroke="#ddd"/>');
  if (hat === 'flower') p.push(`<circle cx="33" cy="14" r="4" fill="${hc}"/><circle cx="33" cy="14" r="1.6" fill="#ffd400"/>`);
  if (hat === 'helmet') p.push(`<path d="M8 20a16 15 0 0 1 32 0z" fill="${hc}"/><rect x="8" y="18" width="32" height="3" fill="#1d1d1f"/>`);
  if (hat === 'straw') p.push(`<ellipse cx="24" cy="13" rx="23" ry="4" fill="#e8c46a"/><rect x="13" y="3" width="22" height="10" rx="3" fill="#e8c46a"/><rect x="13" y="9" width="22" height="3" fill="${hc}"/>`);
  if (hat === 'cat') p.push(`<path d="M11 13l2-10 7 7zM37 13l-2-10-7 7z" fill="${hc}"/>`);
  if (hat === 'party') p.push(`<path d="M17 12l7-17 7 17z" fill="${hc}"/><circle cx="24" cy="-5" r="2.4" fill="#ffd400"/>`);
  if (hat === 'santa') p.push('<path d="M10 12q10-20 26-8l-2 8z" fill="#e53935"/><rect x="9" y="10" width="30" height="5" rx="2" fill="#fff"/><circle cx="37" cy="4" r="3" fill="#fff"/>');
  if (hat === 'chefhat') p.push('<rect x="13" y="5" width="22" height="9" fill="#fff" stroke="#ddd"/><circle cx="17" cy="3" r="6" fill="#fff"/><circle cx="24" cy="0" r="7" fill="#fff"/><circle cx="31" cy="3" r="6" fill="#fff"/>');
  if (hat === 'dino') p.push(`<rect x="8" y="5" width="32" height="20" rx="5" fill="${hc === '#ffffff' ? '#43a047' : hc}"/><path d="M16 5l3-5 3 5 3-5 3 5 3-5 3 5z" fill="#ffd400"/>`);
  if (hat === 'grad') p.push('<rect x="12" y="7" width="24" height="7" fill="#1d1d1f"/><path d="M2 8l22-8 22 8-22 6z" fill="#1d1d1f"/><path d="M36 8v10" stroke="#ffd400" stroke-width="2"/>');
  if (hat === 'pirate') p.push('<path d="M4 14q20-22 40 0z" fill="#1d1d1f"/><circle cx="24" cy="8" r="2.4" fill="#fff"/>');
  if (hat === 'viking') p.push('<path d="M10 16a14 12 0 0 1 28 0z" fill="#9aa0a6"/><path d="M10 12q-8-4-6-12q4 8 9 9zM38 12q8-4 6-12q-4 8-9 9z" fill="#fff8e1"/>');
  if (look.acc === 'halo') p.push('<ellipse cx="24" cy="3" rx="10" ry="2.5" fill="none" stroke="#ffcc00" stroke-width="2"/>');
  return `<svg viewBox="0 -6 48 58" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${p.join('')}</svg>`;
}

// Biểu tượng cho từng món đồ trong Tủ đồ (áo, hình in, quần, giày, phụ kiện)
export function itemIcon(cat, id, L = {}, size = 58) {
  const svg = (inner) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  if (id === 'none' && ['acc', 'back', 'hand', 'print'].includes(cat)) return svg('<path d="M15 15l18 18M33 15L15 33" stroke="#9aa3b5" stroke-width="4" stroke-linecap="round"/>');
  if (['animal', 'hat', 'top', 'print', 'bottom', 'shoes', 'acc', 'back', 'hand', 'walk'].includes(cat) || (['wear', 'legw', 'feet'].includes(cat) && L.animal && L.animal !== 'none')) { const u = avThumb(cat, id, L); return u ? img3d(u) : svg(''); }
  if (cat === 'dice') { const [a, b, c] = { none: ['#fffaf0', '#b3261e', '#d9cdb8'], xanhbien: ['#4a9ae8', '#ffffff', '#2c6fb8'], dolua: ['#e5404a', '#ffe9a8', '#a82630'], gosoi: ['#c99258', '#4a2c16', '#96642f'], duahau: ['#ff6b78', '#2a2024', '#3f9a50'] }[id] || ['#fff', '#333', '#ccc']; return svg(`<g transform="translate(4 3)"><path d="M20 2 37 11v19L20 40 3 30V11z" fill="${c}"/><path d="M20 2 37 11 20 20 3 11z" fill="${a}"/><path d="M3 11l17 9v20L3 30z" fill="${a}" opacity=".82"/><path d="M20 2 37 11v19L20 40 3 30V11zM3 11l17 9 17-9M20 20v20" fill="none" stroke="#1c2a44" stroke-width="1.6" stroke-linejoin="round"/><g fill="${b}"><ellipse cx="20" cy="11" rx="3.2" ry="1.9"/><ellipse cx="8" cy="20" rx="1.7" ry="2.4"/><ellipse cx="15" cy="30" rx="1.7" ry="2.4"/><ellipse cx="25" cy="32" rx="1.7" ry="2.4"/><ellipse cx="28.5" cy="25.5" rx="1.7" ry="2.4"/><ellipse cx="32" cy="19" rx="1.7" ry="2.4"/></g></g>`); }
  if (cat === 'aura') {
    const ac = L.auraColor || '#ffe066';
    const AU = { none: ['', '✖️'], glow: [ac, '✨'], sparkle: ['#ffffff', '✨'], hearts: ['#ff7eb6', '💗'], leaves: ['#7cb342', '🍃'], bubbles: ['#80d8ff', '🫧'], stars: ['#ffd400', '⭐'], ice: ['#81d4fa', '❄️'], fire: ['#ff6d00', '🔥'], electric: ['#40c4ff', '⚡'], rainbow: ['url(#ar)', '🌈'], galaxy: ['#7c4dff', '🌌'], divine: ['#ffd54f', '🌟'], pixels: ['#4fd6c0', '🟨'], notes: ['#a58aff', '🎵'] };
    const [c, e] = AU[id] || AU.none;
    return svg(`${id === 'rainbow' ? '<defs><linearGradient id="ar"><stop offset="0" stop-color="#ff5252"/><stop offset=".5" stop-color="#ffd400"/><stop offset="1" stop-color="#7c4dff"/></linearGradient></defs>' : ''}${c ? `<ellipse cx="24" cy="36" rx="19" ry="7" fill="none" stroke="${c}" stroke-width="4"/>` : ''}<text x="24" y="${c ? 26 : 33}" font-size="${c ? 18 : 24}" text-anchor="middle">${e}</text>`);
  }
  if (cat === 'wear') return svg(`<path d="M16 9l-10 6 4 9 4-2v18h20V22l4 2 4-9-10-6q-8 6-16 0z" fill="${id === 'on' ? L.topColor || '#1e88e5' : 'none'}" stroke="#9aa3b5" stroke-width="2.5" stroke-linejoin="round"/>`);
  if (cat === 'badge') {
    const E = { on: '🪪', off: '🚫' };
    return svg(`<text x="24" y="34" font-size="28" text-anchor="middle">${E[id] || '❔'}</text>`);
  }
  if (cat === 'frame') return `<span class="fr-ic" data-frame="${id}"></span>`;
  if (cat === 'ride') {
    const R = { none: '✖️', skate: '🛹', bike: '🚲', scooter: '🛴', moto: '🛵', kart: '🏎️', car: '🚗', cloud: '☁️', ufo: '🛸' };
    if (id !== 'none') { const u = rideThumb(id, L.rideColor || '#e53935'); if (u) return `<img src="${u}" alt="" style="width:100%;height:100%;object-fit:contain" draggable="false">`; }
    return svg(`<text x="24" y="34" font-size="28" text-anchor="middle">${R[id] || '❔'}</text>`);
  }
  // ảnh chân dung: bỏ mũ khi chọn tóc, bỏ cánh để nhìn rõ món đang chọn
  const P = { ...L, [cat]: id, back: 'none' };
  if (cat === 'hair' || cat === 'hairColor') P.hat = 'none';
  return portrait(P, size);
}
