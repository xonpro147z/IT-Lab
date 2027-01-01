// Phòng máy bí mật của trò Hacker: một tranh Blender, chừa màn hình lớn ở giữa để đặt giao diện lên. Không dùng WebGL.
import { stillFx } from './gamefx.js';
import { ico } from './ci.js';
const AP = new URL('../art/peaks/', import.meta.url).href;
// mật khẩu trong trò chơi, không liên quan mật khẩu tài khoản. Hình là biểu tượng đất nặn có sẵn
const PWI = { 'QUẢ TÁO': 'apple', 'RỒNG CON': 'dragon', ROBOT: 'robot', 'NGÔI SAO': 'star', 'CÚP VÀNG': 'trophy', 'CÀ RỐT': 'carrot', 'CON CUA': 'crab', 'MẶT TRĂNG': 'moon', 'TÀU HOẢ': 'train', 'VỎ ỐC': 'shell', 'KẸO NGỌT': 'candy', 'TRÁI TIM': 'heart' };
export const PW_ICON = (w, z) => ico(PWI[w] || 'lock', z);
export const SCREEN = [19.1, 15.8, 81.7, 77]; // trái, trên, phải, dưới của màn hình trên tranh (%), do tools/blender-peaks/room.py in ra
export function createHack2D(host) {
  const el = document.createElement('div'); el.className = 'hk2'; el.innerHTML = `<div class="hk2-w"><img src="${AP}phong.webp" alt=""><i class="hk2-g"></i></div>`; host.appendChild(el); const W = el.firstChild;
  // tranh phủ kín sân; vị trí màn hình được báo ra ngoài bằng biến CSS để khung câu hỏi nằm gọn bên trong
  const fit = () => { const root = host.closest('.fw, .pt') || host, a = el.clientWidth, b = el.clientHeight; if (!a || !b) return; const [l, t, r, d] = SCREEN, z = Math.max(a / 16, b / 9) * (b < 820 ? 1.16 : 1.06), w = z * 16, h = z * 9, x = Math.max(a - w, Math.min(0, a * 0.42 - ((l + r) / 200) * w)), y = Math.max(b - h, Math.min(0, b * 0.53 - ((t + d) / 200) * h)); W.style.cssText = `width:${w}px;height:${h}px;transform:translate(${x}px,${y}px)`; for (const [k, v] of Object.entries({ l: x + (l / 100) * w, t: y + (t / 100) * h, w: ((r - l) / 100) * w, h: ((d - t) / 100) * h })) root.style.setProperty('--s' + k, Math.round(v) + 'px'); };
  const ro = new ResizeObserver(fit); ro.observe(el); fit(); const img = W.querySelector('img'), ready = new Promise((ok) => { if (img.complete) ok(); else img.onload = img.onerror = ok; });
  return { ready, show: { ready, lift() {}, info: () => null }, mood(m) { el.dataset.m = m; }, shake() { if (stillFx()) return; el.classList.remove('quake'); void el.offsetWidth; el.classList.add('quake'); }, end() { el.dataset.m = ''; }, dispose() { ro.disconnect(); el.remove(); } };
}
