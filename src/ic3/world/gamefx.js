// Phản hồi dùng chung cho mọi trò thi: đếm ngược, đúng, sai, chuỗi đúng, thưởng, thắng, thua, khán đài, pháo giấy. Một chỗ duy nhất, chế độ nào cũng gọi vào đây.
// Hiệu ứng khác đã có sẵn thì dùng lại, không viết bản thứ hai: lên cấp (uikit.js cheer), thẻ nhiệm vụ và XP bay (vfx.js), Coin (wallet.js), máy quay và pháo giấy 3D (showkit.js), nhạc màn chiếu (arena-fx.js).
// Luôn có chữ đi kèm màu. Bật Giảm chuyển động hoặc Bớt hiệu ứng thì chỉ còn chữ, không rơi giấy, không phóng to.
import { ico } from './ci.js';
import { confetti as paper } from '../arena-fx.js';
export const stillFx = () => { const c = document.body.classList; let p = {}; try { p = JSON.parse(localStorage.getItem('thl.ic3.prefs')) || {}; } catch {} return !!(p.calm || p.fewfx) || (c.contains('calm') && !globalThis.THL_LOW) || matchMedia('(prefers-reduced-motion: reduce)').matches; };
export const confetti = () => { if (!stillFx()) paper(); };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MEDAL = ['medal', 'silver', 'bronze'];
export const rankIcon = (r, size = 26) => (r <= 3 ? `<span class="gx-rk" aria-label="Hạng ${r}">${ico(MEDAL[r - 1], size)}</span>` : `<b class="gx-rk">${r}</b>`);

export function createGameFx({ sfx = () => {}, host = () => document.body } = {}) {
  let box = null, T = 0, lastN = null;
  const layer = () => { if (!box || !box.isConnected) { box = document.createElement('div'); box.className = 'gx'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); host().appendChild(box); } box.classList.toggle('still', stillFx()); return box; };
  const show = (cls, html, ms = 1500) => { const b = layer(), d = document.createElement('div'); d.className = 'gx-i ' + cls; d.innerHTML = html; b.replaceChildren(d); clearTimeout(T); if (ms) T = setTimeout(clear, ms); return d; };
  const clear = () => { clearTimeout(T); if (box) box.replaceChildren(); lastN = null; };
  return {
    clear,
    // gọi mỗi khung cũng được: chỉ vẽ lại khi số đổi
    count(n, note = '') { if (n === lastN) return; lastN = n; if (n <= 0) { sfx('go'); show('go', '<b>Bắt đầu</b>', 800); return; } sfx('count'); show('num', `<b>${n}</b>${note ? `<span>${esc(note)}</span>` : ''}`, 0); lastN = n; },
    correct({ gain = '', streak = 0, note = '' } = {}) { sfx(streak >= 3 ? 'combo' : 'right'); show('ok', `${ico('check', 58)}<div><b>Chính xác</b>${note ? `<span>${esc(note)}</span>` : ''}</div>${gain ? `<em>${esc(gain)}</em>` : ''}${streak >= 2 ? `<i>${ico('fire', 26)}Đúng ${streak} câu liền</i>` : ''}`, 2400); },
    wrong({ title = 'Chưa đúng', note = '', out = false } = {}) { sfx(out ? 'lose' : 'wrong'); show('no', `${ico('cross', 58)}<div><b>${esc(title)}</b>${note ? `<span>${esc(note)}</span>` : ''}</div>`, 2600); },
    info({ title, note = '', icon = 'help', sound = 'achieve' }) { sfx(sound); show('hi', `${ico(icon, 58)}<div><b>${esc(title)}</b>${note ? `<span>${esc(note)}</span>` : ''}</div>`, 2800); },
    victory({ title, note = '' }) { sfx('victory'); show('win', `${ico('trophy', 84)}<div><b>${esc(title)}</b>${note ? `<span>${esc(note)}</span>` : ''}</div>`, 4200); setTimeout(confetti, 300); },
    defeat({ title, note = '' }) { sfx('achieve'); show('hi', `${ico('medal', 70)}<div><b>${esc(title)}</b>${note ? `<span>${esc(note)}</span>` : ''}</div>`, 3600); },
    // dải thưởng trong bảng kết quả. Số do nơi gọi đưa vào, tệp này không tính thưởng
    rewards: ({ xp = 0, had = false, cert = false } = {}) => `<div class="gx-rw">${xp ? `<span>${ico('star', 30)}<b>+${xp} XP</b></span>` : ''}${had ? '<span>XP của trận này đã được cộng</span>' : ''}${cert ? `<span>${ico('scroll', 30)}<b>Bằng khen</b></span>` : ''}</div>`,
  };
}
