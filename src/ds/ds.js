// IT Island Design System – JS dùng chung (không phụ thuộc thư viện).
// DS.icon(name, size?) → chuỗi <svg>; <i class="ds-ic" data-ic="home"></i> tự vẽ khi gọi DS.hydrate().
// DS.toast(text, kind?), DS.dialog({title, body, actions}) → Promise, DS.carousel(el), DS.theme('light'|'dark').
(function () {
  // Bộ icon nét đều 24×24, nét 1.8, đầu tròn; vẽ bằng currentColor. Tự vẽ – không chép bộ icon thương hiệu.
  const I = {
    home: 'M3.5 10.5 12 3.5l8.5 7M5.5 9v11h4.5v-6h4v6h4.5V9',
    compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM15.5 8.5l-2 5-5 2 2-5Z',
    island: 'M3 19c2.5-1.6 5.5-1.6 8 0s5.5 1.6 8 0M7 16.5c1.2-2 3-3 5-3s3.8 1 5 3M12 13.5V7M12 7c-1.5-2-4-2.5-6-1.5M12 7c1.5-2 4-2.5 6-1.5M12 7c-.5-2 0-3.5 1.5-4.5M17.5 3.5h.01',
    book: 'M4 5.5C6.5 4.2 9.3 4.2 12 6c2.7-1.8 5.5-1.8 8-.5v13c-2.5-1.3-5.3-1.3-8 .5-2.7-1.8-5.5-1.8-8-.5ZM12 6v13',
    trophy: 'M7.5 4h9v5a4.5 4.5 0 0 1-9 0ZM7.5 6H4v1.5A3.5 3.5 0 0 0 7.5 11M16.5 6H20v1.5a3.5 3.5 0 0 1-3.5 3.5M12 13.5V17M8.5 20.5h7M9.5 17h5',
    swords: 'M14.5 4.5 19.5 4l-.5 5-9 9-4.5-4.5ZM4.5 19.5l3-3M3.5 14.5l6 6M9.5 4.5 4.5 4l.5 5 3.3 3.3M19.5 19.5l-3-3M20.5 14.5l-3.5 3.5',
    game: 'M7 7.5h10a4 4 0 0 1 4 4v1.5a3.5 3.5 0 0 1-6.3 2.1L14 14h-4l-.7 1.1A3.5 3.5 0 0 1 3 13v-1.5a4 4 0 0 1 4-4ZM8 10v3M6.5 11.5h3M15.5 10.5h.01M17.5 12.5h.01',
    doc: 'M6 3h8l4 4v14H6ZM14 3v4h4M9 12h6M9 15.5h6M9 9h2',
    sheet: 'M4 4h16v16H4ZM4 9.5h16M4 15h16M10 4v16',
    slides: 'M3.5 5h17v11h-17ZM12 16v3.5M8.5 20h7M7 12.5l3-3 2.5 2 3.5-3.5',
    code: 'M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13',
    blocks: 'M4 4h7v7H4ZM13 13h7v7h-7ZM13 4h7v7h-7ZM4 13h7v7H4Z',
    keyboard: 'M3 6.5h18v11H3ZM6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7.5 14h9',
    cpu: 'M7 7h10v10H7ZM10 10h4v4h-4ZM9.5 3.5V7M14.5 3.5V7M9.5 17v3.5M14.5 17v3.5M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5',
    network: 'M12 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM19 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM12 8.5V12M12 12l-5.5 3.8M12 12l5.5 3.8',
    shield: 'M12 3.5 19.5 6v5.5c0 4.5-3.2 8-7.5 9-4.3-1-7.5-4.5-7.5-9V6ZM8.8 12l2.2 2.2 4.2-4.4',
    command: 'M9 9h6v6H9ZM9 9V6.5A2.5 2.5 0 1 0 6.5 9H9ZM15 9V6.5A2.5 2.5 0 1 1 17.5 9H15ZM9 15v2.5A2.5 2.5 0 1 1 6.5 15H9ZM15 15v2.5a2.5 2.5 0 1 0 2.5-2.5H15Z',
    library: 'M4 4.5h4v15H4ZM10 4.5h4v15h-4ZM16 5.5l3.8-1 3 14-3.8 1Z',
    briefcase: 'M3.5 8h17v11.5h-17ZM9 8V5.5h6V8M3.5 13h17',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c1-3.5 4-5.5 7.5-5.5s6.5 2 7.5 5.5',
    users: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.8-3.2 3.3-5 6.5-5s5.7 1.8 6.5 5M16 4.8a3.5 3.5 0 0 1 0 6.4M17.5 15.2c2 .6 3.4 2.2 4 4.8',
    star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z',
    flame: 'M12 21c3.6 0 6-2.6 6-6 0-4-3-6-4-9.5-1.5 1.5-2 3.5-2 5-1-.8-1.8-2-2-3.5C7.5 8.5 6 11.5 6 15c0 3.4 2.4 6 6 6Z',
    bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6Z',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 12h.01',
    medal: 'M8 3h8l-2 5.5h-4ZM12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 12.5v4M10.5 13.5 12 12.5',
    gift: 'M4 9h16v4H4ZM5.5 13h13v7.5h-13ZM12 9v11.5M12 9c-1.5-3-5-3.5-5-1s3.5 1 5 1ZM12 9c1.5-3 5-3.5 5-1s-3.5 1-5 1Z',
    play: 'M8 5v14l11-7Z',
    pause: 'M7.5 5h3v14h-3ZM13.5 5h3v14h-3Z',
    plus: 'M12 5v14M5 12h14',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    x: 'M6 6l12 12M18 6 6 18',
    chevR: 'M9.5 6l6 6-6 6', chevL: 'M14.5 6l-6 6 6 6', chevD: 'M6 9.5l6 6 6-6', arrowR: 'M4.5 12h15M13.5 6l6 6-6 6',
    search: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM15.5 15.5l5 5',
    bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15ZM10 20.5a2 2 0 0 0 4 0',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 2.8l1.7 2.4 2.9-.4.6 2.9 2.6 1.3-1 2.7 1 2.7-2.6 1.3-.6 2.9-2.9-.4L12 21.2l-1.7-2.4-2.9.4-.6-2.9-2.6-1.3 1-2.7-1-2.7 2.6-1.3.6-2.9 2.9.4Z',
    logout: 'M14 4h5.5v16H14M9.5 8 5.5 12l4 4M5.5 12H15',
    chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6.5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2',
    calendar: 'M4 6h16v14.5H4ZM4 10.5h16M8.5 3.5v4M15.5 3.5v4',
    upload: 'M12 15.5V4M7 8.5l5-5 5 5M4.5 15.5V20h15v-4.5',
    download: 'M12 4v11.5M7 10.5l5 5 5-5M4.5 15.5V20h15v-4.5',
    edit: 'M4 20l1-4.5L15.5 5l3.5 3.5L8.5 19ZM13.5 7l3.5 3.5',
    trash: 'M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 14h9l1-14M10 10.5v6M14 10.5v6',
    eye: 'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    lock: 'M5.5 10.5h13v10h-13ZM8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14.5v2',
    wifi: 'M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
    wifiOff: 'M3 3l18 18M8.5 16a5 5 0 0 1 7 0M5.5 12.5a9.5 9.5 0 0 1 4.5-2.4M14.5 10.2a9.5 9.5 0 0 1 4 2.3M2.5 9a14 14 0 0 1 4-2.6M11 5.6a14 14 0 0 1 10.5 3.4M12 19.5h.01',
    cloud: 'M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a5 5 0 0 1-.5 10Z',
    sparkle: 'M12 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8ZM19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z',
    map: 'M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5ZM9 4v13.5M15 6.5V20',
    flag: 'M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11',
    mountain: 'M2.5 19.5 9 8l4 6.5 2.5-3.5 6 8.5ZM7 11.5l2 1.5 2-1.5',
    rocket: 'M12 15.5 8.5 12C10 7 13.5 4 19.5 4.5 20 10.5 17 14 12 15.5ZM8.5 12 5 11.5l2.5-3h4M12 15.5l.5 3.5 3-2.5v-4M15 9.5h.01M6.5 17.5c-1 1-1.5 3-1.5 3s2-.5 3-1.5',
    sun: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
    moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.5M12 7.5h.01',
    alert: 'M12 3.5 21.5 20h-19ZM12 10v4.5M12 17.5h.01',
    grid: 'M4 4h6.5v6.5H4ZM13.5 4H20v6.5h-6.5ZM4 13.5h6.5V20H4ZM13.5 13.5H20V20h-6.5Z',
    list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
    filter: 'M4 5h16l-6 7.5V19l-4 1.5v-8Z',
    teacher: 'M2.5 8.5 12 4l9.5 4.5L12 13ZM6.5 10.5v5c1.5 1.5 3.5 2.3 5.5 2.3s4-.8 5.5-2.3v-5M21.5 8.5v5',
    monitor: 'M3.5 4.5h17v11.5h-17ZM9 20h6M12 16v4',
  };
  const icon = (n, s = 20, extra = '') => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${I[n] || I.sparkle}"/></svg>`;
  const hydrate = (root = document) => root.querySelectorAll('[data-ic]:not([data-ic-done])').forEach((el) => { el.innerHTML = icon(el.dataset.ic, el.dataset.size || 20); el.dataset.icDone = 1; el.classList.add('ds-ic'); });

  let toastBox = null;
  function toast(text, kind = 'info', ms = 3200) {
    if (!toastBox) { toastBox = document.createElement('div'); toastBox.className = 'ds-toasts'; toastBox.setAttribute('role', 'status'); toastBox.setAttribute('aria-live', 'polite'); document.body.appendChild(toastBox); }
    const t = document.createElement('div'); t.className = 'ds-toast ' + kind;
    t.innerHTML = `<span class="ds-ic">${icon(kind === 'ok' ? 'check' : kind === 'danger' ? 'alert' : 'info', 18)}</span><span></span>`; t.lastChild.textContent = text;
    toastBox.appendChild(t); setTimeout(() => t.remove(), ms); return t;
  }
  // hộp thoại: trả về Promise với giá trị nút bấm (Esc / bấm nền = null). Giữ focus trong hộp.
  function dialog({ title = '', body = '', actions = [['Đóng', null, 'secondary']] } = {}) {
    return new Promise((done) => {
      const prev = document.activeElement, s = document.createElement('div'); s.className = 'ds-scrim';
      s.innerHTML = `<div class="ds-dialog" role="dialog" aria-modal="true" aria-labelledby="dsdlg-t"><h2 id="dsdlg-t"></h2><div class="ds-body"></div><div class="actions"></div></div>`;
      s.querySelector('h2').textContent = title; const b = s.querySelector('.ds-body'); typeof body === 'string' ? (b.innerHTML = body) : b.appendChild(body);
      const close = (v) => { s.remove(); removeEventListener('keydown', key, true); prev && prev.focus && prev.focus(); done(v); };
      actions.forEach(([label, val, kind = 'primary']) => { const x = document.createElement('button'); x.className = 'ds-btn ' + kind; x.textContent = label; x.onclick = () => close(val); s.querySelector('.actions').appendChild(x); });
      const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } if (e.key === 'Tab') { const f = [...s.querySelectorAll('button,input,select,textarea,a[href]')]; if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } };
      s.addEventListener('mousedown', (e) => { if (e.target === s) close(null); }); addEventListener('keydown', key, true);
      document.body.appendChild(s); const first = s.querySelector('.actions button:last-child'); first && first.focus();
    });
  }
  // carousel: .ds-carousel > .ds-track; thêm nút trước/sau, ẩn nút ở hai đầu, phím ← → khi focus vào dải.
  function carousel(el) {
    const tr = el.querySelector('.ds-track'); if (!tr || el.dataset.ready) return; el.dataset.ready = 1;
    const mk = (cls, ic, lab) => { const b = document.createElement('button'); b.className = 'nav ' + cls; b.type = 'button'; b.setAttribute('aria-label', lab); b.innerHTML = icon(ic, 20); el.appendChild(b); return b; };
    const prev = mk('prev', 'chevL', 'Xem trước'), next = mk('next', 'chevR', 'Xem tiếp');
    const page = () => Math.max(tr.clientWidth * 0.85, 240);
    const upd = () => { prev.disabled = tr.scrollLeft < 8; next.disabled = tr.scrollLeft + tr.clientWidth > tr.scrollWidth - 8; };
    prev.onclick = () => tr.scrollBy({ left: -page() }); next.onclick = () => tr.scrollBy({ left: page() });
    tr.tabIndex = 0; tr.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); } if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); } });
    tr.addEventListener('scroll', upd, { passive: true }); new ResizeObserver(upd).observe(tr); upd();
  }
  // hero: thẻ đang ở giữa sáng rõ, hai bên mờ; chấm chỉ vị trí; nút/phím chuyển đúng 1 thẻ
  function hero(el) {
    const tr = el.querySelector('.ds-track'), sl = [...tr.children]; if (!sl.length || el.dataset.ready) return; carousel(el);
    const dots = document.createElement('div'); dots.className = 'ds-dots'; el.after(dots);
    sl.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Thẻ ' + (i + 1)); b.onclick = () => go(i); dots.appendChild(b); });
    const go = (i) => { const s = sl[Math.max(0, Math.min(sl.length - 1, i))]; tr.scrollTo({ left: s.offsetLeft - (tr.clientWidth - s.clientWidth) / 2 }); };
    const cur = () => { const mid = tr.scrollLeft + tr.clientWidth / 2; let k = 0, d = 1e9; sl.forEach((s, i) => { const x = Math.abs(s.offsetLeft + s.clientWidth / 2 - mid); if (x < d) { d = x; k = i; } }); return k; };
    const upd = () => { const k = cur(); sl.forEach((s, i) => s.classList.toggle('on', i === k)); [...dots.children].forEach((b, i) => b.setAttribute('aria-current', i === k)); };
    el.querySelector('.nav.prev').onclick = () => go(cur() - 1); el.querySelector('.nav.next').onclick = () => go(cur() + 1);
    tr.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); upd();
  }
  function theme(t) { if (t) { document.documentElement.dataset.theme = t; try { localStorage.setItem('thl.ds.theme', t); } catch {} } return document.documentElement.dataset.theme || 'light'; }
  // máy yếu (≤4 GB hoặc ≤2 nhân) → tắt chuyển động, bớt bóng
  if ((navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) document.documentElement.classList.add('ds-lite');
  window.DS = Object.assign(window.DS || {}, { icon, icons: I, hydrate, toast, dialog, carousel, hero, theme });
  if (document.readyState !== 'loading') hydrate(); else document.addEventListener('DOMContentLoaded', () => hydrate());
})();
