// Hiệu ứng hạt và phản hồi thưởng trên đảo. MỘT lưới instanced, một lượt vẽ, một ảnh hạt; hạt hết hạn tự trả chỗ, đầy thì hạt của người khác bị bỏ trước.
// Hạt nước, vệt sóng của biển mới vẫn ở ocean2.js; hạt trong trò riêng vẫn dùng puffs() của minikit.js.
import * as THREE from 'three';
import { ico } from './ci.js';
export const calm = () => document.body.classList.contains('calm') || document.body.classList.contains('fewfx') || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const CELL = { puff: 0, leaf: 1, spark: 2, ring: 3, drop: 4, grain: 5, petal: 6, beam: 7 };
function atlas() { // 4 × 2 ô, vẽ bằng canvas nên không cần tệp ảnh
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), at = (i, f) => { g.save(); g.translate((i % 4) * 64 + 32, (i >> 2) * 64 + 32); g.beginPath(); g.rect(-32, -32, 64, 64); g.clip(); /* phép 'destination-in' xoá cả ảnh nếu không khoanh ô */ f(); g.restore(); }, rad = (r, S) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); S.forEach(([k, a]) => q.addColorStop(k, `rgba(255,255,255,${a})`)); return q; }; g.fillStyle = '#fff';
  at(0, () => { g.fillStyle = rad(29, [[0, 0.95], [0.55, 0.62], [1, 0]]); g.beginPath(); g.arc(0, 0, 29, 0, 7); g.fill(); });
  at(1, () => { g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(21, -2, 0, 26); g.quadraticCurveTo(-21, -2, 0, -26); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 24); g.stroke(); });
  at(2, () => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, r = i % 2 ? 6 : 27; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); } g.fill(); });
  at(3, () => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.stroke(); });
  at(4, () => { g.beginPath(); g.moveTo(0, -24); g.bezierCurveTo(16, 0, 14, 20, 0, 22); g.bezierCurveTo(-14, 20, -16, 0, 0, -24); g.fill(); });
  at(5, () => { g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); }); at(6, () => { g.beginPath(); g.ellipse(0, 0, 13, 24, 0, 0, 7); g.fill(); });
  at(7, () => { const q = g.createLinearGradient(0, 30, 0, -30); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-22, -30, 44, 60); g.globalCompositeOperation = 'destination-in'; const w = g.createLinearGradient(-22, 0, 22, 0); w.addColorStop(0, 'rgba(0,0,0,0)'); w.addColorStop(0.5, '#000'); w.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = w; g.fillRect(-32, -32, 64, 64); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
const DUST = { grass: ['#cfe3a4', 0], dirt: ['#ecd6b4', 1], sand: ['#fff3d6', 1], road: ['#e3e6ea', 0.6], brick: ['#ecd9c6', 0.5], stone: ['#e4e4e0', 0.5], wood: ['#e6cfa8', 0.35], floor: ['#e8e8ee', 0], water: ['#d9f4ff', 1] };

export function createVfx({ scene, tier }) {
  const MAX = [48, 110, 240][tier], geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  const mk = () => new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage), aP = mk(), aC = mk(), aM = mk(); geo.setAttribute('aP', aP); geo.setAttribute('aC', aC); geo.setAttribute('aM', aM); geo.instanceCount = 0; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: atlas() } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aP, aC, aM; varying vec2 vU; varying vec4 vC; void main() { vC = aC; float c = aM.y; vU = (vec2(mod(c, 4.0), 1.0 - floor(c / 4.0)) + clamp(uv, 0.02, 0.98)) * vec2(0.25, 0.5); float s = sin(aM.x), k = cos(aM.x); vec2 p = mat2(k, s, -s, k) * position.xy * vec2(1.0, aM.w) * aP.w; vec4 v; if (aM.z > 0.5) v = viewMatrix * vec4(aP.xyz + vec3(p.x, 0.0, p.y), 1.0); else { v = viewMatrix * vec4(aP.xyz, 1.0); v.xy += p; } gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying vec4 vC; void main() { float a = texture2D(map, vU).a * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false; mesh.name = 'vfx'; mesh.userData.keep = mesh.userData.noShadow = true; scene.add(mesh);
  const L = [], col = new THREE.Color(), cache = new Map(), rgb = (c) => { let v = cache.get(c); if (!v) { col.set(c); cache.set(c, (v = [col.r, col.g, col.b])); } return v; }, R = (a, b) => a + Math.random() * (b - a);
  // o: { g trọng lực, drag, grow, spin, flat, tall, a độ đậm, mine: của em }
  function emit(cell, x, y, z, vx, vy, vz, size, life, color, o = {}) {
    let p; if (L.length >= MAX) { const i = o.mine ? L.findIndex((q) => !q.mine) : -1; if (i < 0) return; p = L[i]; } else { p = {}; L.push(p); }
    Object.assign(p, { cell, x, y, z, vx, vy, vz, size, life, t: 0, c: rgb(color), g: 0, drag: 0, grow: 0, spin: 0, flat: 0, tall: 1, a: 1, mine: false, r: o.flat || o.tall ? 0 : Math.random() * 6.283 }, o);
  }
  function update(dt) {
    let n = 0; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); } }
    for (const p of L) { const k = p.t / p.life, d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.spin * dt; aP.setXYZW(n, p.x, p.y, p.z, Math.max(0.001, p.size * (1 + p.grow * k))); aC.setXYZW(n, p.c[0], p.c[1], p.c[2], p.a * (k < 0.12 ? k / 0.12 : 1 - Math.pow((k - 0.12) / 0.88, 1.6))); aM.setXYZW(n, p.r, p.cell, p.flat ? 1 : 0, p.tall); n++; }
    geo.instanceCount = n; mesh.visible = n > 0; if (n) for (const a of [aP, aC, aM]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  const few = () => calm() || tier === 0;
  // ---------- các hiệu ứng dùng sẵn ----------
  const F = {
    // bụi, cát, cỏ, nước theo mặt đất dưới chân. k: 1 bước chạy, 2 tiếp đất, 3 xe phanh
    ground(surf, x, y, z, k = 1, vx = 0, vz = 0, mine = true) {
      if (few() && k < 2) return; const [c, a] = DUST[surf] || DUST.grass, n = few() ? 2 : [0, 2, 9, 4][k];
      if (surf === 'water') { emit(CELL.ring, x, y + 0.04, z, 0, 0, 0, 0.5, 0.8, '#e9fbff', { flat: 1, grow: 2.6, a: 0.7, mine }); for (let i = 0; i < n; i++) emit(CELL.drop, x, y + 0.1, z, R(-1.4, 1.4), R(1.4, 2.8), R(-1.4, 1.4), 0.12, 0.45, '#e0f7ff', { g: 9, mine }); return; }
      if (a) for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, s = k === 2 ? R(1.2, 2.4) : R(0.2, 0.6); emit(CELL.puff, x + Math.sin(q) * 0.15, y + 0.1, z + Math.cos(q) * 0.15, Math.sin(q) * s - vx * 0.12, R(0.3, 0.8), Math.cos(q) * s - vz * 0.12, k === 2 ? R(0.45, 0.7) : R(0.32, 0.5), R(0.45, 0.8), c, { drag: 3, grow: 1.4, a: 0.7 * a, mine }); }
      if (surf === 'grass') for (let i = 0; i < (k === 2 ? 6 : 1); i++) emit(CELL.leaf, x + R(-0.2, 0.2), y + 0.1, z + R(-0.2, 0.2), R(-1.2, 1.2) - vx * 0.1, R(1.2, 2.4), R(-1.2, 1.2) - vz * 0.1, 0.18, 0.6, i % 2 ? '#8fce5a' : '#b7dd78', { g: 6, spin: R(-8, 8), mine });
      if (k === 2) emit(CELL.ring, x, y + 0.05, z, 0, 0, 0, 0.7, 0.35, c, { flat: 1, grow: 1.6, a: 0.35, mine });
    },
    sparkle(x, y, z, n = 8, c = '#ffe48a', r = 0.7) { if (few()) n = Math.min(3, n); for (let i = 0; i < n; i++) { const q = (i / n) * 6.283; emit(CELL.spark, x + Math.sin(q) * r * 0.3, y, z + Math.cos(q) * r * 0.3, Math.sin(q) * r * 2, R(0.8, 2), Math.cos(q) * r * 2, R(0.24, 0.44), R(0.6, 1), c, { drag: 2, g: 1, spin: R(-3, 3), mine: true }); } },
    // lên cấp: hai vòng sáng dưới chân, tia sao xoáy lên. Không chớp, không che màn hình
    level(x, y, z) { emit(CELL.ring, x, y + 0.06, z, 0, 0, 0, 1.2, 0.9, '#ffd34d', { flat: 1, grow: 3, a: 0.85, mine: true }); emit(CELL.beam, x, y + 1.7, z, 0, 0.3, 0, 1.5, 1.3, '#ffe9a3', { tall: 2.4, a: 0.34, mine: true }); if (few()) return F.sparkle(x, y + 1, z, 3); emit(CELL.ring, x, y + 0.08, z, 0, 0, 0, 0.7, 1.3, '#4fd6c0', { flat: 1, grow: 5, a: 0.6, mine: true }); for (let i = 0; i < 26; i++) { const q = i * 0.75, r = 0.5 + (i % 3) * 0.3; emit(i % 4 ? CELL.spark : CELL.petal, x + Math.sin(q) * r, y + 0.1 + i * 0.05, z + Math.cos(q) * r, Math.cos(q) * 1.4, R(1.6, 3), -Math.sin(q) * 1.4, R(0.24, 0.46), R(0.8, 1.5), ['#ffd34d', '#4fd6c0', '#ff9d8a', '#fff3c4'][i % 4], { drag: 0.6, spin: R(-4, 4), mine: true }); } },
    // vòng dẫn đường ở chỗ em có thể bấm E, cổng trò chơi khi em lại gần
    pulse(x, y, z, c = '#4fd6c0', s = 1) { emit(CELL.ring, x, y + 0.06, z, 0, 0, 0, s, 1.1, c, { flat: 1, grow: 1.1, a: 0.6 }); },
    falling(x, y, z, c) { if (!few()) emit(CELL.leaf, x, y, z, R(-0.5, 0.5), -0.5, R(-0.5, 0.5), 0.2, 4, c, { g: 0.12, spin: R(-2, 2), drag: 0.1 }); },
  };
  return { emit, update, ...F, MAX, get count() { return L.length; }, clear() { L.length = 0; }, dispose() { scene.remove(mesh); geo.dispose(); mat.uniforms.map.value.dispose(); mat.dispose(); } };
}

// ---------- thưởng: biểu tượng bay về thanh XP, thẻ nhiệm vụ, thẻ đồ mới ----------
let flying = 0;
export function flyXP(n, done) { // vài đồng sao bay từ giữa dưới màn hình về thẻ của em; tắt chuyển động thì chỉ cộng số
  const to = document.querySelector('#hudMe'); if (!to || to.hidden || calm() || flying > 6 || document.querySelector('.ov:not([hidden])')) return done && done(); const b = to.getBoundingClientRect(), k = Math.min(4, 1 + Math.floor(n / 8)); let left = k;
  for (let i = 0; i < k; i++) { flying++; const d = document.createElement('i'), x = innerWidth / 2 + (i - (k - 1) / 2) * 46, y = innerHeight * 0.66; d.className = 'v-fly'; d.innerHTML = ico('star', 34); document.body.appendChild(d); const tx = b.left + 34, ty = b.top + 34; const A = d.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x}px,${y - 46}px) scale(1.1)`, opacity: 1, offset: 0.25 }, { transform: `translate(${(x + tx) / 2}px,${Math.min(y, ty) - 30 + (y - ty) * 0.25}px) scale(1)`, opacity: 1, offset: 0.6 }, { transform: `translate(${tx}px,${ty}px) scale(.45)`, opacity: 0.9 }], { duration: 900, delay: i * 90, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' }); const end = () => { flying--; d.remove(); if (--left === 0 && done) done(); }; A.onfinish = end; A.oncancel = end; }
}
const Q = []; let showing = false;
// thẻ thưởng góc trên, lần lượt từng thẻ. o: { icon | html, k: dòng nhỏ, t: tên, x: phần thưởng, btn, run }
export function reward(o) { if (Q.length < 6) Q.push(o); if (!showing) nextCard(); }
function nextCard() {
  if (Q.length && document.querySelector('.ov:not([hidden])')) { showing = true; return void setTimeout(nextCard, 700); } // đang mở cửa sổ: đợi em đóng rồi mới hiện, khỏi che chữ
  const o = Q.shift(); if (!o) { showing = false; return; } showing = true; const d = document.createElement('div'); d.className = 'v-card'; d.setAttribute('role', 'status'); d.innerHTML = `<span class="pic">${o.html || ico(o.icon || 'medal', 64)}</span><div><small></small><b></b>${o.x ? '<em></em>' : ''}</div>${o.btn ? '<button class="btn sm"></button>' : ''}`; d.querySelector('small').textContent = o.k; d.querySelector('b').textContent = o.t; if (o.x) d.querySelector('em').textContent = o.x;
  let T = 0; const out = () => { clearTimeout(T); d.classList.add('out'); setTimeout(() => { d.remove(); nextCard(); }, 220); }; if (o.btn) { const b = d.querySelector('button'); b.textContent = o.btn; b.onclick = () => { out(); o.run(); }; } document.body.appendChild(d); if (o.show) o.show(d); T = setTimeout(out, o.btn ? 6500 : 3200);
}
let capT = 0;
export function caption(t) { let e = document.getElementById('sndCap'); if (!e) { e = document.createElement('div'); e.id = 'sndCap'; e.setAttribute('aria-live', 'polite'); document.body.appendChild(e); } if (e.textContent !== t || e.hidden) e.textContent = t; e.hidden = false; clearTimeout(capT); capT = setTimeout(() => (e.hidden = true), 1800); }

// ---------- tiếng cho mọi nút bấm, một chỗ duy nhất: chỉ kêu khi em thật sự bấm, không kêu khi giao diện tự vẽ lại ----------
export function uiSounds(audio) {
  const kind = (b) => { const c = b.classList, t = b.textContent.trim(); if (b.dataset.snd) return b.dataset.snd; if (b.closest('#clItems')) return 'equip'; if ('x' in b.dataset || c.contains('pc-x') || b.dataset.a === 'x' || /^(Đóng|Huỷ|Thoát|Rời|Để sau|Quay lại)/.test(t)) return 'back'; if (b.getAttribute('role') === 'tab') return 'page'; return c.contains('btn') && !c.contains('ghost') ? 'confirm' : 'click'; };
  // chờ nút chạy xong việc của nó: việc đó đã có tiếng riêng (đánh cờ, gieo hạt, mở bảng…) thì thôi, không kêu chồng
  addEventListener('click', (e) => { if (!e.isTrusted) return; const b = e.target.closest && e.target.closest('button,[role=button],summary,a.btn'); if (!b || b.disabled || b.dataset.snd === 'off') return; const k = kind(b), t0 = performance.now(); setTimeout(() => { if (!(audio.at >= t0)) audio.sfx(k); }, 0); }, true);
  addEventListener('change', (e) => { const t = e.target; if (t.type === 'checkbox') audio.sfx(t.checked ? 'toggle' : 'toggleOff'); else if (t.tagName === 'SELECT') audio.sfx('click'); }, true);
  addEventListener('input', (e) => { if (e.target.type === 'range') audio.sfx('slider'); }, true);
  // chỉ các nút lớn của thanh dưới và nút chính, và phải dừng lại 90 ms: lướt qua cả hàng thì không kêu
  let h = 0, on = null; addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest && e.target.closest('#hudDock button,.mn-card .btn,.g-pre button,.v-card .btn'); if (b === on) return; on = b; clearTimeout(h); if (b) h = setTimeout(() => on === b && audio.sfx('hover'), 90); });
}
