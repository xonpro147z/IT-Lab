// Bản đồ lớn (2.13): danh sách + tìm bên trái, bản đồ 3D hoặc 2D kéo, phóng, xoay được bên phải.
// Ghim tự nhường chỗ: ghim quan trọng giữ lại, ghim nằm đè thì ẩn tới khi phóng to; các bạn đứng sát nhau gộp thành một số.
import { ico } from './ci.js';
export const CATS = { learn: ['Học tập', '#2d7fd6'], play: ['Vui chơi', '#d8432f'], use: ['Dịch vụ', '#c07a00'], go: ['Di chuyển', '#6a55c9'], poi: ['Khám phá', '#5d7a45'] };
const OF = { study: 'learn', school: 'learn', lab: 'learn', hall: 'learn', closet: 'use', board: 'use', farm: 'use', zoo: 'use', house: 'use', garage: 'go', home: 'go' };
const DESC = { beach: 'Cát, sóng, ghế nằm. Có cá heo ngoài khơi', field: 'Đá bóng cùng các bạn', court: 'Ném bóng rổ, bấm E để ném', stadium: 'Sân cỏ lớn có khán đài', camp: 'Quây quần bên lửa vào buổi tối', carousel: 'Ngồi đu quay cùng tối đa 16 bạn', park: 'Cầu trượt, xích đu, bập bênh', chua: 'Sân chùa yên tĩnh, dâng hương, ngồi tĩnh tâm, vườn sau núi', quan: 'Tám bàn cờ: cờ vua, tỉ phú, cá ngựa, caro, ô ăn quan, bài màu', rap: 'Mở phòng chiếu, xem hoạt hình cùng lớp', soi: 'Ngồi quanh lửa chơi Ma Sói', farm: 'Trồng rau, tưới nước, thu hoạch', zoo: 'Cho gà, bò, heo, cừu, thỏ ăn' };
export const catOf = (id) => OF[id] || 'play';
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
// chọn ghim nào được hiện, tên nào được hiện. P: [{x, y, r, w, pri, must}] toạ độ điểm ảnh → [{pin, name}]
export function declutter(P) {
  const out = P.map(() => ({ pin: false, name: false })), kept = [], hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const order = P.map((p, i) => i).sort((a, b) => P[b].pri - P[a].pri);
  for (const i of order) { const p = P[i], b = [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r]; if (p.must || !kept.some((k) => hit(b, k))) { out[i].pin = true; kept.push(b); } }
  for (const i of order) { const p = P[i]; if (!out[i].pin || !p.w) continue; const b = [p.x - p.w / 2, p.y + p.r, p.x + p.w / 2, p.y + p.r + 20], own = [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r]; if (p.must || !kept.some((k) => hit(b, k) && !(k[0] === own[0] && k[1] === own[1]))) { out[i].name = true; kept.push(b); } }
  return out;
}
export function cluster(F, d = 34) { const G = []; for (const f of F) { const g = G.find((q) => Math.hypot(q.x - f.x, q.y - f.y) < d); if (g) g.list.push(f); else G.push({ x: f.x, y: f.y, list: [f] }); } return G; }

export function createMap(C) {
  const { W, P, ZONES, ISLANDS, SHORT, ACT, esc, $ } = C; let view = null, sel = null, cat = 'all', q = '', PINS = [], route = null, raf = 0;
  const x0 = Math.min(...ISLANDS.map((I) => I.x - I.r)), x1 = Math.max(...ISLANDS.map((I) => I.x + I.r)), z0 = Math.min(...ISLANDS.map((I) => I.z - I.r)), z1 = Math.max(...ISLANDS.map((I) => I.z + I.r)), MX = (x0 + x1) / 2, MZ = (z0 + z1) / 2, span = Math.max(...ISLANDS.map((I) => Math.max(Math.abs(I.x - MX), Math.abs(I.z - MZ)) + I.r));
  const o = () => $('#ovMap'), close = () => { o().hidden = true; end(); }; const end = () => { if (view) view.close(); view = null; cancelAnimationFrame(raf); raf = 0; };
  // tranh nền: vẽ một lần cho mỗi lần mở, dùng cho cả hai kiểu xem
  function paint(A) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = A / 2 / span; c.width = c.height = A; const sea = g.createRadialGradient(A / 2, A / 2, A * 0.1, A / 2, A / 2, A * 0.75); sea.addColorStop(0, '#6fd3ff'); sea.addColorStop(1, '#46a9e6'); g.fillStyle = sea; g.fillRect(0, 0, A, A);
    g.translate(A / 2 - MX * k, A / 2 - MZ * k); for (const I of ISLANDS) { const gr = g.createRadialGradient(I.x * k, I.z * k, I.r * k, I.x * k, I.z * k, (I.r + 12) * k); gr.addColorStop(0, 'rgba(170,240,255,.85)'); gr.addColorStop(1, 'rgba(170,240,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(I.x * k, I.z * k, (I.r + 12) * k, 0, 7); g.fill(); }
    g.fillStyle = '#f0dfae'; for (const I of ISLANDS) { g.beginPath(); g.arc(I.x * k, I.z * k, (I.r + 1.8) * k, 0, 7); g.fill(); } C.zonesOn(g, k); return c;
  }
  // kiểu 2D: cùng giao tiếp với kiểu 3D (map3d.js): at, zoom, turn, look, close
  function flat(box, art, ask) {
    const cv = $('#bigMap'), V = { x: MX, z: MZ, k: 1 }; art.id = 'bigMap'; art.className = 'flat'; cv.replaceWith(art); const w = () => box.clientWidth, h = () => box.clientHeight, base = () => Math.min(w(), h()) / 2 / span; let d = null;
    const lay = () => { V.k = Math.max(0.9, Math.min(5, V.k)); V.x = Math.max(x0, Math.min(x1, V.x)); V.z = Math.max(z0, Math.min(z1, V.z)); const s = base() * V.k; art.style.transform = `translate(${w() / 2 - (V.x - MX + span) * s}px,${h() / 2 - (V.z - MZ + span) * s}px) scale(${(2 * span * s) / art.width})`; ask(); };
    const world = (e) => { const r = box.getBoundingClientRect(), s = base() * V.k * (r.width / w()); return [V.x + (e.clientX - r.left - r.width / 2) / s, V.z + (e.clientY - r.top - r.height / 2) / s]; };
    art.onpointerdown = (e) => { d = { x: e.clientX, y: e.clientY, vx: V.x, vz: V.z, m: false }; art.setPointerCapture(e.pointerId); }; art.onpointermove = (e) => { if (!d) return; const s = base() * V.k, a = e.clientX - d.x, b = e.clientY - d.y; if (Math.abs(a) + Math.abs(b) > 6) d.m = true; if (d.m) { V.x = d.vx - a / s; V.z = d.vz - b / s; lay(); } }; art.onpointerup = (e) => { const m = d && d.m; d = null; if (!m) spot(...world(e)); }; art.onwheel = (e) => { e.preventDefault(); V.k *= Math.exp(-e.deltaY * 0.0014); lay(); };
    lay(); return { at: (x, z) => [w() / 2 + (x - V.x) * base() * V.k, h() / 2 + (z - V.z) * base() * V.k], zoom: (f) => { V.k *= f; lay(); }, look: (x, z, k) => { V.x = x; V.z = z; if (k) V.k = Math.max(V.k, 2); lay(); }, turn: null, close() {} };
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(place); };
  function place() {
    raf = 0; if (!view || o().hidden) return; const L = PINS.filter((p) => p.k !== 'fr'), k = q || cat !== 'all', pts = L.map((p) => { const [x, y] = view.at(p.x, p.z, p.h), on = !k || p.k === 'me' || p === sel || match(p); return { x, y, r: p.k === 'poi' ? 13 : p.k === 'me' ? 12 : 19, w: p.k === 'me' ? 0 : p.w, pri: on ? (p.k === 'me' ? 200 : p === sel ? 300 : p.quest ? 120 : p.k === 'poi' ? 10 : 50 + (p.cat === 'learn' ? 5 : 0)) : -1, must: p.k === 'me' || p === sel, off: !on }; }), S = declutter(pts.map((p) => (p.off ? { ...p, r: 0, w: 0, x: -9999 } : p)));
    L.forEach((p, i) => { const e = p.el.style; e.transform = `translate(${pts[i].x.toFixed(1)}px,${pts[i].y.toFixed(1)}px)`; p.el.classList.toggle('hid', pts[i].off || !S[i].pin); p.el.classList.toggle('nm', S[i].name); });
    const F = PINS.filter((p) => p.k === 'fr'), G = cluster(F.map((p) => { const [x, y] = view.at(p.x, p.z, p.h); return { x, y, p }; })); F.forEach((p) => p.el.classList.add('hid')); for (const g of G) { const p = g.list[0].p; p.el.style.transform = `translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px)`; p.el.classList.remove('hid'); p.el.firstChild.textContent = g.list.length > 1 ? g.list.length : ''; p.el.classList.toggle('many', g.list.length > 1); p.el.lastChild.textContent = g.list.length > 1 ? `${g.list.length} bạn` : p.name; }
    const r = $('#mapR'); r.setAttribute('d', route ? 'M' + route.map(([x, z]) => view.at(x, z, 0.5).map((v) => v.toFixed(1)).join(' ')).join('L') : '');
  }
  const match = (p) => (cat === 'all' || p.cat === cat) && (!q || plain(p.name).includes(plain(q))), far = (p) => Math.round(Math.hypot(p.x - P.pos.x, p.z - P.pos.z));
  function list() {
    const L = PINS.filter((p) => (p.k === 'z' || p.k === 'poi') && match(p)).sort((a, b) => (a.k === b.k ? 0 : a.k === 'z' ? -1 : 1) || a.name.localeCompare(b.name, 'vi'));
    $('#mapL').innerHTML = L.map((p) => `<button data-i="${PINS.indexOf(p)}" aria-current="${p === sel}">${ico(p.icon, 34)}<span><b>${esc(p.name)}</b><small>${CATS[p.cat][0]}, cách em ${far(p)} m</small></span>${p.quest ? '<em>Nhiệm vụ</em>' : ''}</button>`).join('') || '<p class="g-empty">Không có nơi nào khớp.</p>';
  }
  function pick(p, move) {
    sel = p; route = null; const c = $('#mapC'); c.hidden = !p; list(); if (!p) return ask(); PINS.forEach((x) => x.el.classList.toggle('sel', x === p));
    const a = ACT[p.id] || {}; route = C.path(p.x, p.z); if (route) route = [[P.pos.x, P.pos.z], ...route];
    c.innerHTML = `${ico(p.icon, 72)}<div><small style="--c:${CATS[p.cat] ? CATS[p.cat][1] : '#666'}">${CATS[p.cat] ? CATS[p.cat][0] : ''}</small><h3>${esc(p.full || p.name)}</h3><p>${esc(DESC[p.id] || a.s || (p.k === 'fr' ? 'Bạn đang ở trên đảo' : p.k === 'spot' ? 'Điểm em vừa chọn trên bản đồ' : 'Điểm khám phá. Đến gần để xem có gì.'))}</p><span>Cách em ${far(p)} m${route ? '' : '. Chưa tìm được lối đi'}</span></div><button class="btn" data-m="go" ${route || p.id ? '' : 'disabled'}>${p.id ? 'Đi tới' : 'Đi tới đây'}</button>`;
    if (move && view) view.look(p.x, p.z, true); ask();
  }
  function spot(x, z) { if (!ISLANDS.some((I) => Math.hypot(x - I.x, z - I.z) < I.r)) return pick(null); const p = PINS.find((k) => k.k === 'spot'); Object.assign(p, { x, z }); pick(p); }
  function go() { const p = sel; if (!p) return; close(); if (p.id) C.goTo(p.id); else C.walkTo(p.x, p.z); }
  function open(focus) {
    end(); sel = null; route = null; q = ''; cat = 'all'; const m3 = C.m3(), qz = C.questZone(); $('#prompt').hidden = true;
    const zs = Object.entries(ZONES).map(([id, z]) => ({ k: 'z', id, name: SHORT[id] || z.name, full: z.name, icon: z.icon, x: z.pos[0], z: z.pos[1], h: 13, cat: catOf(id), quest: qz === id })), poi = W.labels.filter((l) => !ZONES[l.id] && !zs.some((s) => Math.hypot(s.x - l.pos.x, s.z - l.pos.z) < 6)).map((l) => ({ k: 'poi', name: l.text, icon: l.icon, x: l.pos.x, z: l.pos.z, h: 6, cat: 'poi' }));
    PINS = [...poi, ...zs, ...C.friends().map((f) => ({ k: 'fr', name: f.n, icon: 'people', x: f.x, z: f.z, h: 2 })), { k: 'spot', name: 'Chỗ em chọn', icon: 'pin', x: 1e5, z: 1e5, h: 1 }, { k: 'me', name: 'Em ở đây', icon: 'pin', x: P.pos.x, z: P.pos.z, h: 2 }];
    o().innerHTML = `<div class="pane g-map2"><aside><header class="g-h"><h2>Bản đồ</h2></header><label class="g-find">${ico('search', 26)}<input type="search" id="mapQ" placeholder="Tìm nơi muốn đến" aria-label="Tìm nơi muốn đến"></label><div class="g-cats" role="radiogroup" aria-label="Loại địa điểm"><button role="radio" data-cat="all" aria-checked="true">Tất cả</button>${Object.entries(CATS).map(([k, [t, c]]) => `<button role="radio" data-cat="${k}" aria-checked="false" style="--c:${c}">${t}</button>`).join('')}</div><div id="mapL"></div></aside>
      <div class="mwrap" id="mapW"><canvas id="bigMap"></canvas><svg class="mroute" aria-hidden="true"><path id="mapR"/></svg><div class="mpins">${PINS.map((p, i) => `<button class="mpin ${p.k}" data-i="${i}" tabindex="-1" style="--c:${(CATS[p.cat] || ['', '#2d7fd6'])[1]}">${p.k === 'fr' || p.k === 'me' ? '<i></i>' : `<i>${ico(p.icon, p.k === 'poi' ? 20 : 30)}</i>`}<span>${esc(p.name)}</span></button>`).join('')}</div>
        <div class="mctl"><button data-m="in" aria-label="Phóng to">+</button><button data-m="out" aria-label="Thu nhỏ">−</button>${m3 ? '<button data-m="tl" aria-label="Xoay trái">⟲</button><button data-m="tr" aria-label="Xoay phải">⟳</button>' : ''}<button data-m="me" class="w">Về chỗ em</button><button data-m="3d" class="w">${m3 ? 'Bản 2D' : 'Bản 3D'}</button></div><button class="pc-x" data-m="x" aria-label="Đóng bản đồ">×</button><div class="mcard" id="mapC" hidden></div></div></div>`;
    o().hidden = false; const els = [...o().querySelectorAll('.mpin')]; PINS.forEach((p, i) => { p.el = els[i]; p.w = p.k === 'fr' ? 0 : Math.round(p.el.lastChild.offsetWidth) + 6; }); $('#mapQ').oninput = (e) => { q = e.target.value.trim(); list(); ask(); };
    o().onclick = (e) => {
      if (e.target === o()) return close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.i) return pick(PINS[+d.i], !b.classList.contains('mpin')); if (d.cat) { cat = d.cat; b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', x === b)); list(); return ask(); }
      const m = d.m; if (m === 'x') close(); else if (m === 'go') go(); else if (m === '3d') { C.setM3(!m3); open(); } else if (!view) return; else if (m === 'in') view.zoom(1.35); else if (m === 'out') view.zoom(1 / 1.35); else if (m === 'tl') view.turn(-0.5); else if (m === 'tr') view.turn(0.5); else if (m === 'me') view.look(P.pos.x, P.pos.z, true);
    };
    list(); const box = $('#mapW'), art = paint(m3 ? 1536 : 1400), start = () => { ask(); if (focus) { const p = PINS.find((x) => x.id === focus); if (p) pick(p, true); } };
    if (!m3) { view = flat(box, art, ask); return start(); }
    import('./map3d.js').then((M) => { if (o().hidden || !document.contains(box)) return; view = M.openMap3D({ slot: $('#bigMap'), box, art, W, ISLANDS, MX, MZ, span, ask, onPick: spot }); start(); }).catch((e) => { console.warn('Bản đồ 3D:', e); view = flat(box, art, ask); start(); });
  }
  return { open, close, get isOpen() { return !!view; } };
}
