// Hộp xác nhận mua dùng chung cho Cửa hàng thú cưng và nội thất. Máy thầy cô quyết định có bán hay không; ở đây chỉ hỏi và chờ câu trả lời.
import { ico } from './ci.js';
import { coin } from './wallet.js';
import { priceOf } from './eco-data.js';
export function ask(host, html, cls = '') {
  host.querySelector(':scope > .s-ask')?.remove(); if (!html) return null; const d = document.createElement('div'), back = document.activeElement; d.className = 's-ask ' + cls; d.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; host.appendChild(d);
  d.close = () => { d.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); }; d.onclick = (e) => { if (e.target === d || e.target.closest('[data-no]')) d.close(); }; d.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); d.close(); } }; (d.querySelector('input') || d.querySelector('[data-ok]') || d.querySelector('button'))?.focus(); return d;
}
export function askBuy(C, host, { key, name, pv, free = 0, done }) { // free > 0: nhận nuôi miễn phí, không qua ví
  const p = priceOf(key), W = C.wallet(), pic = `<span class="pv">${pv}</span>`, nm = C.esc(name);
  if (!W.on) return ask(host, `${ico('people', 64)}<h3>Chưa đồng bộ</h3><p>Muốn mua, em cần đăng nhập trong mạng lớp khi máy thầy cô đang mở.</p><div class="row"><button class="btn" data-no>Đã hiểu</button></div>`);
  const left = W.bal - p; if (left < 0) return ask(host, `${pic}<h3>Còn thiếu ${coin(-left, 24)}</h3><p>${nm} giá ${p.toLocaleString('vi-VN')}, ví em có ${W.bal.toLocaleString('vi-VN')}. Một bài ôn luyện mới được 50 Coin, làm bài thầy cô giao được 100.</p><div class="row"><button class="btn" data-no>Đã hiểu</button></div>`);
  const d = ask(host, `${pic}<h3>Mua ${nm}?</h3><dl><div><dt>Ví hiện có</dt><dd>${coin(W.bal)}</dd></div><div><dt>Giá</dt><dd>${coin(p)}</dd></div><div><dt>Còn lại sau khi mua</dt><dd>${coin(left)}</dd></div></dl><div class="row"><button class="btn ghost" data-no>Để sau</button><button class="btn" data-ok>Mua</button></div>`);
  d.querySelector('[data-ok]').onclick = async (e) => { e.target.disabled = true; e.target.textContent = 'Đang mua…'; const r = await W.buy(key, p); if (!host.isConnected) { if (r.ok) done(r, true); return; } if (!r.ok) return ask(host, `${ico('cross', 60)}<h3>Chưa mua được</h3><p>${C.esc(r.msg || 'Em thử lại nhé.')}</p><div class="row"><button class="btn" data-no>Đóng</button></div>`); d.remove(); C.audio.sfx('unlock'); done(r); };
  return d;
}
