// Sân của Đỉnh cao tinh thông: tranh núi dựng sẵn bằng Blender, các bạn là ảnh chân dung đi theo đường leo. Không dùng WebGL nên máy rất yếu cũng mượt.
import { MT, BAO } from '../mountains.js';
import { PATH } from '../peak-path.js';
import { portraitURL } from './portrait.js';
import { ico } from './ci.js';
import { stillFx } from './gamefx.js';

const AP = new URL('../art/peaks/', import.meta.url).href;
const at = (L, t) => { const u = Math.max(0, Math.min(1, t)) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(u)), k = u - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * k, L[i][1] + (L[i + 1][1] - L[i][1]) * k]; };
export function createPeak2D(host, { view = 'me', map = 'fansipan' } = {}) {
  const L = PATH[map] || PATH.fansipan, el = document.createElement('div'), P = new Map(); el.className = 'pk2'; host.appendChild(el);
  el.innerHTML = `<div class="pk2-w"><img src="${AP}${map}.webp" alt="${MT[map][0]}"><img class="duoi" src="${AP}${map}.webp" alt=""><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="r"/></svg><div class="pk2-c"></div><div class="pk2-p"></div></div><canvas></canvas>`;
  const W = el.firstChild, img = W.querySelector('img'), done = W.querySelector('.r'), camps = W.querySelector('.pk2-c'), pins = W.querySelector('.pk2-p'), cv = el.lastChild;
  let w = 0, h = 0, cam = 'all', me = null, up = 0, side = 0, raf = 0, last = 0, dead = false, ck = '', quake = 0;
  const ready = new Promise((ok) => { if (img.complete) ok(); else { img.onload = ok; img.onerror = ok; } });
  function fit() { // tranh luôn phủ kín sân; em ở giữa phần trống phía trên khung câu hỏi
    const a = el.clientWidth, b = el.clientHeight; if (!a || !b) return; w = Math.max(a, (b * 16) / 9); h = (w * 9) / 16; W.style.width = w + 'px'; W.style.height = h + 'px'; const m = me && P.get(me), z = cam === 'me' && m ? 1.7 : 1, [px, py] = z > 1 ? at(L, m.t) : [50, 46], fx = a * (0.5 - side), fy = b * (z > 1 ? (1 - up) * 0.62 : 0.5), cl = (v, lo) => Math.max(lo, Math.min(0, v)), x = cl(fx - (px / 100) * w * z, a - w * z), y = Math.max(b - h * z - (z > 1 ? b * up : 0), Math.min(z > 1 ? b * 0.12 : 0, fy - (py / 100) * h * z)); W.style.transform = `translate(${x}px, ${y}px) scale(${z})`; W.style.setProperty('--z', 1 / z);
  }
  const ro = new ResizeObserver(fit); ro.observe(el);
  function pose(p) { const [x, y] = at(L, p.s), k = p.slot % 5, r = Math.floor(p.slot / 5); p.el.style.left = x + (p.id === me ? 0 : (k - 2) * 1.5) + '%'; p.el.style.top = y - (p.id === me ? 0 : r * 2.2 + (k % 2) * 0.9) + '%'; }
  function step(now) { raf = 0; if (dead) return; const dt = Math.min(0.1, (now - last) / 1000) || 0.016; last = now; let go = false; for (const p of P.values()) { const d = p.t - p.s; if (Math.abs(d) < 0.0008) { if (p.s !== p.t) { p.s = p.t; pose(p); p.el.classList.remove('go'); } continue; } p.s += stillFx() ? d : Math.sign(d) * Math.min(Math.abs(d), dt * (0.05 + Math.abs(d) * 1.1)); p.el.classList.add('go'); pose(p); go = true; } const m = me && P.get(me); if (m) done.setAttribute('d', 'M' + [...L.slice(0, Math.ceil(m.s * (L.length - 1))), at(L, m.s)].map((p) => p.join(' ')).join('L')); if (go) raf = requestAnimationFrame(step); }
  // seats: [pid, tên, hình]; M: số câu nắm vững theo cùng thứ tự; K: { total, need, camps }
  function set(seats, M, K, id) {
    me = id; const key = K.camps.join() + K.need + '/' + K.total; if (key !== ck) { ck = key; camps.innerHTML = K.camps.slice(0, -1).map((c, i) => { const [x, y] = at(L, c / K.total); return `<span class="t" style="left:${x}%;top:${y}%"><img src="${AP}leu.webp" alt=""><b>${i + 1}</b></span>`; }).join('') + (K.need < K.total ? (([x, y]) => `<span class="g" style="left:${x}%;top:${y}%">${ico('star', 30)}<b>Mốc tinh thông</b></span>`)(at(L, K.need / K.total)) : '') + (([x, y]) => `<span class="f" style="left:${x}%;top:${y}%"><img src="${AP}co.webp" alt="Đỉnh núi"></span>`)(L[L.length - 1]); }
    const at0 = new Map(), ord = seats.map((s, i) => [s, M[i] || 0]).sort((a, b) => (a[0][0] === id ? -1 : b[0][0] === id ? 1 : 0)); for (const [s, n] of ord) { const t = n / K.total, g = Math.round(t * 40), slot = at0.get(g) || 0; at0.set(g, slot + 1); let p = P.get(s[0]); if (!p) { const e = document.createElement('div'); e.className = 'pk2-i' + (s[0] === id ? ' me' : ''); e.innerHTML = `<img src="${portraitURL(s[2])}" alt=""><b></b>`; e.lastChild.textContent = s[0] === id ? 'Em' : String(s[1]).trim().split(/\s+/).pop(); pins.appendChild(e); P.set(s[0], (p = { id: s[0], el: e, s: t, t, slot })); pose(p); } if (p.slot !== slot) { p.slot = slot; pose(p); } p.t = t; p.el.classList.toggle('top', n >= K.total); }
    for (const [k, p] of P) if (!seats.some((s) => s[0] === k)) { p.el.remove(); P.delete(k); } fit(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }
  // tuyết, hoa anh đào, tro bụi: vài chục hạt nhẹ
  const kind = MT[map][4]; let fl = [], tf = 0; function fall(now) { if (dead) return; requestAnimationFrame(fall); if (now - tf < 32 || document.hidden) return; const dt = Math.min(0.1, (now - tf) / 1000); tf = now; const a = el.clientWidth, b = el.clientHeight; if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } const g = cv.getContext('2d'), N = quake > now ? 190 : kind ? 46 : 0; g.clearRect(0, 0, a, b); while (fl.length < N) fl.push([Math.random() * a, Math.random() * -b, Math.random()]); if (fl.length > N) fl.length = Math.max(N, fl.length - 3); const q = quake > now, c = BAO[kind][2]; g.fillStyle = c; for (const p of fl) { p[1] += dt * (q ? 520 : 46) * (0.6 + p[2]); p[0] += dt * (q ? 190 : 22) * Math.sin(now / 900 + p[2] * 9); if (p[1] > b) { p[1] = -8; p[0] = Math.random() * a; } g.globalAlpha = 0.45 + p[2] * 0.5; g.beginPath(); if (kind === 'petal' || !kind) g.ellipse(p[0], p[1], 5 + p[2] * 3, 2.5 + p[2] * 2, now / 700 + p[2] * 6, 0, 7); else g.arc(p[0], p[1], (q ? 3 : 1.6) + p[2] * 2.6, 0, 7); g.fill(); } }
  if (!stillFx() && !globalThis.THL_TINY) requestAnimationFrame(fall);
  const show = { ready, lift(v, x = 0) { if (Math.abs(v - up) < 0.005 && Math.abs(x - side) < 0.005) return; up = v; side = x; fit(); }, info: () => null };
  return { show, ready, set, camera(c) { if (cam === c) return; cam = c; fit(); }, shake() { quake = performance.now() + 2600; if (!stillFx()) { el.classList.remove('quake'); void el.offsetWidth; el.classList.add('quake'); } }, end() { cam = 'all'; fit(); el.classList.add('end'); }, dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); el.remove(); }, view };
}
