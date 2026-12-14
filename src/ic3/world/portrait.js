import * as THREE from 'three';
import { makeRide, makeAvatar, disposeAvatar } from './avatar.js';
import { MODEL_RIDES, rideReady } from './rides3.js';
function initTR() {
  if (!TR) { const cv = document.createElement('canvas'); cv.width = 192; cv.height = 144; const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace; const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a96a3', 2.2)); const d = new THREE.DirectionalLight('#ffffff', 2.2); d.position.set(4, 6, 5); sc.add(d); const d2 = new THREE.DirectionalLight('#cfe3ff', 0.8); d2.position.set(-5, 3, -4); sc.add(d2); TR = { r, sc, cm: new THREE.PerspectiveCamera(28, 4 / 3, 0.1, 100) }; }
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
// ảnh 3D thu nhỏ đồ sau lưng / phụ kiện: vẽ chính nhân vật (đúng hình món đồ, không cần vẽ tay biểu tượng)
function avThumb(cat, id, L) {
  const k = cat + id + (L.backColor || '') + (L.hairColor || '') + (L.skin || ''); if (thumbs.has(k)) return thumbs.get(k);
  let url = '';
  try {
    initTR();
    const av = makeAvatar({ ...L, [cat]: id, aura: 'none', ride: 'none', hand: cat === 'hand' ? id : 'none', back: cat === 'back' ? id : 'none', hat: cat === 'acc' ? 'none' : L.hat });
    av.rotation.y = cat === 'back' ? Math.PI + 0.35 : cat === 'hand' ? -0.5 : 0.35; TR.sc.add(av); av.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(av); if (cat === 'acc') { bb.min.y = 1.55; bb.max.y = Math.min(bb.max.y, 2.85); bb.min.x = Math.max(bb.min.x, -0.6); bb.max.x = Math.min(bb.max.x, 0.6); }
    const ct = bb.getCenter(new THREE.Vector3()), rad = bb.getSize(new THREE.Vector3()).length() / 2, dist = rad / Math.sin(THREE.MathUtils.degToRad(14)) * (cat === 'acc' ? 0.7 : 0.8);
    TR.cm.position.set(ct.x + dist * 0.1, ct.y + dist * 0.12, ct.z + dist); TR.cm.lookAt(ct);
    TR.r.render(TR.sc, TR.cm); url = TR.r.domElement.toDataURL('image/png'); TR.sc.remove(av); disposeAvatar(av);
  } catch (e) { url = ''; }
  thumbs.set(k, url); return url;
}
const img3d = (u) => `<img src="${u}" alt="" style="width:100%;height:100%;object-fit:contain" draggable="false">`;
// Ảnh đại diện 2D (SVG) vẽ từ bộ đồ của nhân vật – dùng cho danh sách người chơi, trang giáo viên
const SKIN = '#f6c9a0';
export function portrait(look = {}, size = 44) {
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
  const tc = L.topColor || '#1e88e5', bc = L.bottomColor || '#3c4a6b', sc = L.shoeColor || '#ffffff';
  const shirt = (fill, extra = '') => `<path d="M14 8l-9 6 4 8 5-3v23h20V19l5 3 4-8-9-6c-2 3-5 4-10 4s-8-1-10-4z" fill="${fill}" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>${extra}`;
  if (cat === 'top') {
    const T = {
      tee: shirt(tc), uniform: shirt('#ffffff', '<path d="M18 8l6 8 6-8" fill="#e53935"/><path d="M23 15l-2 9 3-2 3 2-2-9z" fill="#e53935"/>'),
      hoodie: shirt(tc, `<path d="M17 8q7 9 14 0" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="2"/><rect x="17" y="30" width="14" height="6" rx="2" fill="rgba(0,0,0,.15)"/>`),
      jacket: shirt(tc, '<rect x="21" y="10" width="6" height="32" fill="#f4f4f4"/>'),
      jersey: shirt(tc, '<text x="24" y="33" font-size="11" font-weight="800" text-anchor="middle" fill="rgba(255,255,255,.9)" stroke="rgba(0,0,0,.3)" stroke-width=".4">10</text>'),
      aodai: `<path d="M16 6l-8 6 3 7 5-3v28h16V16l5 3 3-7-8-6c-2 2-4 3-8 3s-6-1-8-3z" fill="${tc}" stroke="rgba(0,0,0,.25)"/><circle cx="20" cy="24" r="1.6" fill="#ffd400"/><circle cx="26" cy="29" r="1.6" fill="#ffd400"/><circle cx="22" cy="34" r="1.6" fill="#ffd400"/>`,
      suit: shirt(tc, '<path d="M18 8l6 14 6-14z" fill="#fff"/><path d="M23 10h2l1 10-2 3-2-3z" fill="#c62828"/>'),
      polo: shirt(tc, `<rect x="19" y="8" width="10" height="4" fill="rgba(0,0,0,.2)"/><circle cx="24" cy="15" r="1" fill="#1d1d1f"/>`),
      sweater: shirt(tc, '<path d="M14 22l3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3" stroke="rgba(255,255,255,.7)" stroke-width="2" fill="none"/>'),
      dress: `<path d="M17 6h14l2 12 9 26H6l9-26z" fill="${tc}" stroke="rgba(0,0,0,.25)"/><circle cx="18" cy="32" r="1.5" fill="#fff"/><circle cx="28" cy="36" r="1.5" fill="#fff"/>`,
      raincoat: shirt(tc, '<path d="M24 10v32" stroke="rgba(0,0,0,.25)" stroke-width="2"/><path d="M16 8q8-8 16 0" fill="rgba(0,0,0,.15)"/>'),
      overalls: shirt(tc, `<rect x="15" y="22" width="18" height="20" fill="${bc}"/><rect x="15" y="12" width="3" height="11" fill="${bc}"/><rect x="30" y="12" width="3" height="11" fill="${bc}"/><circle cx="16.5" cy="22" r="1.4" fill="#ffd400"/><circle cx="31.5" cy="22" r="1.4" fill="#ffd400"/>`),
      chef: shirt('#ffffff', '<g fill="#9e9e9e"><circle cx="20" cy="20" r="1.3"/><circle cx="28" cy="20" r="1.3"/><circle cx="20" cy="28" r="1.3"/><circle cx="28" cy="28" r="1.3"/></g><rect x="18" y="8" width="12" height="3" fill="#e53935"/>'),
      doctor: shirt('#ffffff', '<path d="M19 8l5 12 5-12z" fill="#8ecbff"/><rect x="29" y="24" width="5" height="1.6" fill="#e53935"/><rect x="30.7" y="22.3" width="1.6" height="5" fill="#e53935"/>'),
      ninja: shirt('#263238', `<rect x="14" y="30" width="20" height="3" fill="${tc === '#1d1d1f' ? '#e53935' : tc}"/>`),
      hero: shirt(tc, '<path d="M24 14l8 6-8 10-8-10z" fill="#ffd400"/><rect x="14" y="38" width="20" height="3" fill="#ffd400"/>'),
      pirate: shirt('#f5f0e6', '<rect x="14" y="14" width="5" height="28" fill="#5d4037"/><rect x="29" y="14" width="5" height="28" fill="#5d4037"/><rect x="14" y="32" width="20" height="4" fill="#e53935"/>'),
      astro: shirt('#eceff1', '<rect x="18" y="20" width="12" height="8" fill="#1e88e5"/><rect x="19.5" y="22" width="3" height="2" fill="#e53935"/><rect x="24" y="22" width="3" height="2" fill="#ffd400"/>'),
    };
    return svg(T[id] || shirt(tc));
  }
  if (cat === 'print') {
    const P = { none: '', ic3: '<text x="24" y="31" font-size="9" font-weight="800" text-anchor="middle" fill="#1d1d1f">IC3</text>', star: '<text x="24" y="33" font-size="13" text-anchor="middle" fill="#ffd400">★</text>', heart: '<text x="24" y="33" font-size="12" text-anchor="middle" fill="#ff3b6b">♥</text>', bolt: '<path d="M26 18l-6 9h4l-2 8 7-11h-4z" fill="#ffd400"/>', stripe: '<g fill="rgba(0,0,0,.22)"><rect x="14" y="21" width="20" height="3"/><rect x="14" y="27" width="20" height="3"/><rect x="14" y="33" width="20" height="3"/></g>', pixel: '<g><rect x="19" y="22" width="4" height="4" fill="#e53935"/><rect x="23" y="22" width="4" height="4" fill="#ffd400"/><rect x="19" y="26" width="4" height="4" fill="#43a047"/><rect x="23" y="26" width="4" height="4" fill="#1e88e5"/></g>', cat: '<text x="24" y="33" font-size="12" text-anchor="middle">🐱</text>', code: '<text x="24" y="31" font-size="8" font-weight="800" text-anchor="middle" fill="#1d1d1f" font-family="monospace">&lt;/&gt;</text>', flower: '<text x="24" y="33" font-size="12" text-anchor="middle">🌸</text>', smile: '<text x="24" y="33" font-size="12" text-anchor="middle">😊</text>', wifi: '<text x="24" y="33" font-size="12" text-anchor="middle">📶</text>', game: '<text x="24" y="33" font-size="12" text-anchor="middle">🎮</text>', rocket: '<text x="24" y="33" font-size="12" text-anchor="middle">🚀</text>', chick: '<text x="24" y="33" font-size="12" text-anchor="middle">🐥</text>' };
    const base = ['tee', 'hoodie', 'jacket', 'jersey', 'polo', 'sweater'].includes(L.top) ? tc : '#ffffff';
    return svg(shirt(base, P[id] || ''));
  }
  if (cat === 'bottom') {
    const B = {
      pants: `<path d="M14 6h20l2 38h-9l-3-26-3 26h-9z" fill="${bc}" stroke="rgba(0,0,0,.25)"/>`,
      jeans: `<path d="M14 6h20l2 38h-9l-3-26-3 26h-9z" fill="${bc === '#1d1d1f' ? '#2b3550' : bc}" stroke="rgba(0,0,0,.25)"/><path d="M15 10h18" stroke="rgba(255,255,255,.5)" stroke-dasharray="2 2"/>`,
      shorts: `<path d="M13 10h22l2 20h-10l-3-10-3 10h-10z" fill="${bc}" stroke="rgba(0,0,0,.25)"/>`,
      skirt: `<path d="M16 10h16l7 24H9z" fill="${bc}" stroke="rgba(0,0,0,.25)"/>`,
      cargo: `<path d="M14 6h20l2 38h-9l-3-26-3 26h-9z" fill="${bc}" stroke="rgba(0,0,0,.25)"/><rect x="12" y="22" width="5" height="7" fill="rgba(0,0,0,.2)"/><rect x="31" y="22" width="5" height="7" fill="rgba(0,0,0,.2)"/>`,
      tutu: `<path d="M16 12h16l12 14-6 2-4-3-4 3-4-3-4 3-4-3-4 3-6-2z" fill="${bc}" stroke="rgba(0,0,0,.25)"/>`,
    };
    return svg(B[id] || B.pants);
  }
  if (cat === 'shoes') {
    const S = {
      sneaker: `<path d="M8 30h16l4-6h6l6 8v6H8z" fill="${sc}" stroke="rgba(0,0,0,.3)"/><rect x="8" y="36" width="32" height="3" fill="#333"/>`,
      boot: `<path d="M12 12h12v18l12 3v6H12z" fill="${sc}" stroke="rgba(0,0,0,.3)"/><rect x="12" y="37" width="24" height="3" fill="#333"/>`,
      sandal: `<rect x="8" y="34" width="32" height="4" rx="2" fill="#333"/><path d="M14 34l6-8 6 8" fill="none" stroke="${sc}" stroke-width="3"/>`,
      rain: `<path d="M12 6h14v24l12 3v6H12z" fill="${sc}" stroke="rgba(0,0,0,.3)"/><rect x="12" y="37" width="26" height="3" fill="#333"/>`,
      roller: `<path d="M8 22h16l4-6h6l6 8v6H8z" fill="${sc}" stroke="rgba(0,0,0,.3)"/><circle cx="13" cy="37" r="4" fill="#ffd400"/><circle cx="24" cy="37" r="4" fill="#ffd400"/><circle cx="35" cy="37" r="4" fill="#ffd400"/>`,
    };
    return svg(S[id] || S.sneaker);
  }
  if (cat === 'acc') {
    const A = { none: '✖️', glasses: '👓', shades: '🕶️', scarf: '🧣', bowtie: '🎀', necklace: '📿', mask: '😷', mustache: '🥸', heartglass: '😍', starglass: '🤩', medal: '🏅', halo: '😇' };
    if (!A[id]) { const u = avThumb('acc', id, L); if (u) return img3d(u); }
    return svg(`<text x="24" y="33" font-size="24" text-anchor="middle">${A[id] || '❔'}</text>`);
  }
  if (cat === 'back') {
    const wc = L.backColor || '#ffffff';
    const wing = (c, extra = '') => `<path d="M24 26C14 6 2 6 4 16s10 12 20 10zM24 26C34 6 46 6 44 16s-10 12-20 10z" fill="${c}" stroke="rgba(0,0,0,.3)"/>${extra}`;
    const B = { none: '<text x="24" y="33" font-size="24" text-anchor="middle">✖️</text>', bag: '<text x="24" y="33" font-size="24" text-anchor="middle">🎒</text>', basket: '<text x="24" y="33" font-size="24" text-anchor="middle">🧺</text>', guitar: '<text x="24" y="33" font-size="24" text-anchor="middle">🎸</text>', cape: `<path d="M14 8h20l6 34H8z" fill="${wc === '#ffffff' ? '#c62828' : wc}" stroke="rgba(0,0,0,.3)"/>`, jetpack: '<text x="24" y="33" font-size="24" text-anchor="middle">🚀</text>',
      butterfly: wing(wc, '<circle cx="12" cy="14" r="3" fill="#fff"/><circle cx="36" cy="14" r="3" fill="#fff"/>'), fairy: wing(wc + '99'), angel: wing(wc, '<path d="M8 14q8 4 14 8M40 14q-8 4-14 8" stroke="rgba(0,0,0,.15)" fill="none"/>'),
      bat: `<path d="M24 24L10 10l-6 8 4 2-2 6 8-2 2 6zM24 24l14-14 6 8-4 2 2 6-8-2-2 6z" fill="${wc === '#ffffff' ? '#3a2a4a' : wc}"/>`, dragon: `<path d="M24 24L6 4l-2 14 6 0-2 8 8-2 2 8zM24 24L42 4l2 14-6 0 2 8-8-2-2 8z" fill="${wc === '#ffffff' ? '#43a047' : wc}" stroke="rgba(0,0,0,.3)"/>`,
      rainbow: wing('url(#rb)', '<defs><linearGradient id="rb" x2="0" y2="1"><stop offset="0" stop-color="#ff5252"/><stop offset=".33" stop-color="#ffd400"/><stop offset=".66" stop-color="#69f0ae"/><stop offset="1" stop-color="#7c4dff"/></linearGradient></defs>') };
    if (!B[id]) { const u = avThumb('back', id, L); if (u) return img3d(u); }
    return svg(B[id] || B.none);
  }
  if (cat === 'aura') {
    const ac = L.auraColor || '#ffe066';
    const AU = { none: ['', '✖️'], glow: [ac, '✨'], sparkle: ['#ffffff', '✨'], hearts: ['#ff7eb6', '💗'], leaves: ['#7cb342', '🍃'], bubbles: ['#80d8ff', '🫧'], stars: ['#ffd400', '⭐'], ice: ['#81d4fa', '❄️'], fire: ['#ff6d00', '🔥'], electric: ['#40c4ff', '⚡'], rainbow: ['url(#ar)', '🌈'], galaxy: ['#7c4dff', '🌌'], divine: ['#ffd54f', '🌟'] };
    const [c, e] = AU[id] || AU.none;
    return svg(`${id === 'rainbow' ? '<defs><linearGradient id="ar"><stop offset="0" stop-color="#ff5252"/><stop offset=".5" stop-color="#ffd400"/><stop offset="1" stop-color="#7c4dff"/></linearGradient></defs>' : ''}${c ? `<ellipse cx="24" cy="36" rx="19" ry="7" fill="none" stroke="${c}" stroke-width="4"/>` : ''}<text x="24" y="${c ? 26 : 33}" font-size="${c ? 18 : 24}" text-anchor="middle">${e}</text>`);
  }
  if (cat === 'hand' || cat === 'badge') {
    const E = { none: '✖️', book: '📘', pencil: '✏️', ruler: '📏', flag: '🚩', balloon: '🎈', icecream: '🍦', magnifier: '🔍', tablet: '📱', racket: '🏸', mic: '🎤', laptop: '💻', torch: '🔥', wand: '🪄', trophy: '🏆', on: '🪪', off: '🚫' };
    if (!E[id] && cat === 'hand') { const u = avThumb('hand', id, L); if (u) return img3d(u); }
    return svg(`<text x="24" y="34" font-size="28" text-anchor="middle">${E[id] || '❔'}</text>`);
  }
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
