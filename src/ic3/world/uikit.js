// Quy tắc chung cho mọi lớp cửa sổ trên đảo: chú thích khi rê chuột, giữ Tab trong cửa sổ đang mở, trả tiêu điểm khi đóng, và màn chúc mừng.
import { ico, hasIcon } from './ci.js';
const $ = (s, r = document) => r.querySelector(s), calm = () => document.body.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOC = 'button:not(:disabled),[href],input:not(:disabled),select,textarea,[tabindex="0"]', shown = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
export const topOv = () => [...document.querySelectorAll('.ov')].filter((o) => !o.hidden).pop() || null;

// ---------- chú thích ----------
{
  const tip = $('#gTip'); let t = 0, on = null;
  const hide = () => { clearTimeout(t); on = null; tip.hidden = true; };
  const show = (b) => { on = b; clearTimeout(t); t = setTimeout(() => { if (on !== b || !b.isConnected) return; tip.textContent = b.dataset.tip; if (b.dataset.key) tip.append(Object.assign(document.createElement('kbd'), { textContent: b.dataset.key })); tip.hidden = false; const r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, up = r.top > innerHeight / 2; tip.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)))}px,${Math.round(up ? r.top - h - 10 : r.bottom + 10)}px)`; }, 160); };
  addEventListener('pointerover', (e) => { const b = e.target.closest && e.target.closest('[data-tip]'); if (b !== on) b ? show(b) : hide(); });
  addEventListener('focusin', (e) => { const b = e.target.closest('[data-tip]'); if (b && b.matches(':focus-visible')) show(b); else hide(); }); addEventListener('pointerdown', hide); addEventListener('keydown', hide);
}

// ---------- cửa sổ: vai trò, Tab đi vòng bên trong, đóng thì trả tiêu điểm nếu em đang dùng bàn phím ----------
let was = null, back = null;
export function watchOv() { // world.js gọi mỗi khi thuộc tính hidden của một lớp đổi
  const o = topOv(); if (o === was) return;
  if (o && !was) { const a = document.activeElement; back = a && a !== document.body && a.matches(':focus-visible') ? a : null; }
  if (o) { const p = o.childElementCount === 1 ? o.firstElementChild : o; if ( !p.hasAttribute('role')) { p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); const h = $('h1,h2,h3', p); if (h) p.setAttribute('aria-label', h.textContent); } if (p && !o.contains(document.activeElement)) { p.tabIndex = -1; p.focus({ preventScroll: true }); } }
  else if (back) { const b = back; back = null; setTimeout(() => { if (!topOv() && b.isConnected && b.offsetParent) b.focus({ focusVisible: true }); }, 0); }
  was = o;
}
addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return; const o = topOv(); if (!o || $('iframe', o)) return; const L = [...o.querySelectorAll(FOC)].filter(shown); if (!L.length) return;
  const a = document.activeElement, i = L.indexOf(a); if (e.shiftKey ? i <= 0 : i === L.length - 1 || i < 0) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); }
});

// ---------- chúc mừng: 2,2 giây, bấm đâu cũng bỏ qua được, không chặn thao tác ----------
let live = null;
export function cheer(title, sub, icon = 'medal') {
  if (live) live(); const d = document.createElement('div'); d.className = 'g-cheer'; d.setAttribute('role', 'status'); d.innerHTML = `<div>${ico(icon, 104)}<b></b><span></span></div>`; $('b', d).textContent = title; $('span', d).textContent = sub; document.body.appendChild(d);
  const T = setTimeout(() => live && live(), 2200); live = () => { clearTimeout(T); d.remove(); removeEventListener('pointerdown', live); live = null; }; addEventListener('pointerdown', live);
  if (!calm()) for (let i = 0; i < 26; i++) { const c = document.createElement('i'), a = (i / 26) * 6.283, r = 130 + (i * 53) % 120; c.style.background = ['#ffc53d', '#ff8f7d', '#3fd0bd', '#54a8ff'][i % 4]; d.appendChild(c); c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * 0.7}px) rotate(${i * 40}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r * 0.7 + 190}px) rotate(${i * 90}deg)`, opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'forwards' }); }
}

// ---------- emoji trong hộp thoại → biểu tượng của đảo. Chỉ đụng tới chữ hiển thị, bỏ qua ô chọn và ô nhập ----------
const EMO = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*/gu, NOT = 'option,textarea,script,style,svg,[data-emoji],.ph-ov,.sn-photo';
export function iconize(root) {
  const L = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { EMO.lastIndex = 0; if (EMO.test(w.currentNode.data)) L.push(w.currentNode); }
  for (const n of L) { const p = n.parentElement; if (!p || p.closest(NOT)) continue; EMO.lastIndex = 0; let at = 0, hit = false; const f = document.createDocumentFragment(); for (const m of n.data.matchAll(EMO)) { if (!hasIcon(m[0])) continue; hit = true; f.append(n.data.slice(at, m.index)); const s = document.createElement('span'); s.className = 'em'; s.innerHTML = ico(m[0], 24); f.append(s); at = m.index + m[0].length; } if (hit) { f.append(n.data.slice(at)); n.replaceWith(f); } }
}
export function watchIcons(el) { iconize(el); new MutationObserver((M) => { for (const m of M) for (const n of m.addedNodes) if (n.nodeType === 1) iconize(n); else if (n.nodeType === 3 && n.parentElement) iconize(n.parentElement); }).observe(el, { childList: true, subtree: true }); }
