// Danh bạ trường dùng chung cho app Giáo viên: ô tìm trường (gõ để lọc), thêm trường mới kèm quận/huyện,
// và bộ "Trường + Lớp phụ trách" nhiều dòng cho tài khoản giáo viên.
// Từ 1/7/2025 TP.HCM không còn cấp quận (168 phường/xã) nhưng tên trường vẫn quen gọi theo quận/huyện cũ → danh sách dưới đây là đơn vị cũ.
export const QUAN = [
  ['TP.HCM (cũ)', ['Quận 1', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7', 'Quận 8', 'Quận 10', 'Quận 11', 'Quận 12', 'Quận Bình Tân', 'Quận Bình Thạnh', 'Quận Gò Vấp', 'Quận Phú Nhuận', 'Quận Tân Bình', 'Quận Tân Phú', 'TP Thủ Đức', 'Huyện Bình Chánh', 'Huyện Cần Giờ', 'Huyện Củ Chi', 'Huyện Hóc Môn', 'Huyện Nhà Bè']],
  ['Bình Dương (cũ)', ['TP Thủ Dầu Một', 'TP Dĩ An', 'TP Thuận An', 'TP Tân Uyên', 'TP Bến Cát', 'Huyện Bàu Bàng', 'Huyện Bắc Tân Uyên', 'Huyện Dầu Tiếng', 'Huyện Phú Giáo']],
  ['Bà Rịa – Vũng Tàu (cũ)', ['TP Vũng Tàu', 'TP Bà Rịa', 'TX Phú Mỹ', 'Huyện Châu Đức', 'Huyện Xuyên Mộc', 'Huyện Long Đất', 'Huyện Côn Đảo']],
];
export const quanOptions = (sel = '') => `<option value="">— Quận/huyện (cũ) —</option>${QUAN.map(([g, L]) => `<optgroup label="${g}">${L.map((q) => `<option ${q === sel ? 'selected' : ''}>${q}</option>`).join('')}</optgroup>`).join('')}<option ${sel === 'Khác' ? 'selected' : ''}>Khác</option>`;
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
export const sameSchool = (a, b) => norm(a) === norm(b);
// địa chỉ → link Google Maps (app mở bằng trình duyệt của máy, xem main.js setWindowOpenHandler)
export const mapUrl = (s) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([s.n, s.a, 'TP Hồ Chí Minh'].filter(Boolean).join(', '));
export const addrLink = (s, esc) => (s && s.a ? `<a class="sch-addr" href="${mapUrl(s)}" target="_blank" rel="noopener" title="Mở Google Maps">📍 ${esc(s.a)}</a>` : s ? `<a class="sch-addr muted" href="${mapUrl(s)}" target="_blank" rel="noopener">📍 Tìm trên Google Maps</a>` : '');
export const findSchool = (n) => (cache || []).find((s) => sameSchool(s.n, n));
let cache = null;
export async function loadSchools(T, fresh) { if (!cache || fresh) cache = await T.acct.schools().catch(() => []); return Array.isArray(cache) ? cache : []; }
export const datalist = (L, id = 'schList') => `<datalist id="${id}">${L.map((s) => `<option value="${s.n.replace(/"/g, '&quot;')}">${[s.q, s.a].filter(Boolean).join(' · ').replace(/</g, '&lt;')}</option>`).join('')}</datalist>`;
// Danh bạ trường (mọi giáo viên xem được): tìm theo tên/quận/địa chỉ, bấm địa chỉ mở Google Maps
export async function openSchoolBook(T, esc) {
  const L = await loadSchools(T, true), d = document.createElement('div'); d.className = 'ic3-modal';
  d.innerHTML = `<div class="card qz-form" style="max-width:760px;width:94vw"><h3>🏫 Danh bạ trường</h3><input class="field" id="sbQ" placeholder="🔎 Tìm theo tên trường, quận/huyện hoặc địa chỉ…"><div id="sbL" style="max-height:60vh;overflow:auto;margin-top:10px"></div><div style="text-align:right;margin-top:10px"><button class="btn ghost" data-c>Đóng</button></div></div>`;
  document.body.appendChild(d); d.querySelector('[data-c]').onclick = () => d.remove(); d.onclick = (e) => { if (e.target === d) d.remove(); };
  const draw = () => { const q = norm(d.querySelector('#sbQ').value), R = L.filter((s) => !q || norm([s.n, s.q, s.a].join(' ')).includes(q));
    d.querySelector('#sbL').innerHTML = R.length ? `<table class="tbl"><tr><th>Trường</th><th>Quận/huyện</th><th>Địa chỉ</th></tr>${R.slice(0, 300).map((s) => `<tr><td><b>${esc(s.n)}</b></td><td>${esc(s.q || '')}</td><td>${addrLink(s, esc)}</td></tr>`).join('')}</table>` : '<p class="muted">Không có trường nào khớp. Trường mới do quản trị viên thêm ở Quản trị › Trường học.</p>'; };
  d.querySelector('#sbQ').oninput = draw; draw(); d.querySelector('#sbQ').focus();
}

// hộp thoại Thêm/Sửa trường (chỉ quản trị viên): tên + quận/huyện + địa chỉ, xem trước link Google Maps
export function schoolForm(T, esc, x, L) {
  return new Promise((res) => {
    const d = document.createElement('div'); d.className = 'ic3-modal';
    d.innerHTML = `<div class="card qz-form"><h3>${x ? 'Sửa trường' : '🏫 Thêm trường'}</h3>
      <label>Tên trường<input class="field" id="sfN" value="${esc(x ? x.n : '')}" ${x ? 'disabled' : ''} placeholder="vd: THCS Lê Lợi"></label>
      <label>Quận/huyện <small class="muted">(đơn vị cũ, để dễ tìm)</small><select class="field" id="sfQ">${quanOptions(x ? x.q : '')}</select></label>
      <label>Địa chỉ <small class="muted">(không bắt buộc)</small><input class="field" id="sfA" value="${esc(x ? x.a || '' : '')}" placeholder="vd: 2 Lê Quý Đôn, P. Võ Thị Sáu"></label>
      <div id="sfM" class="sch-prev"></div><div class="pwmsg" id="sfE"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" data-c>Huỷ</button><button class="btn qzb" data-ok>${x ? 'Lưu' : 'Thêm trường'}</button></div></div>`;
    document.body.appendChild(d);
    const g = (k) => d.querySelector('#' + k), done = (v) => { d.remove(); res(v); };
    const prev = () => { const n = g('sfN').value.trim(); g('sfM').innerHTML = n ? 'Xem trước: ' + addrLink({ n, a: g('sfA').value.trim() }, esc) : ''; };
    g('sfN').oninput = prev; g('sfA').oninput = prev; prev();
    d.querySelector('[data-c]').onclick = () => done(false);
    d.querySelector('[data-ok]').onclick = async () => {
      const n = g('sfN').value.trim(), q = g('sfQ').value, a = g('sfA').value.trim(), err = (m) => { g('sfE').textContent = m; g('sfE').className = 'pwmsg no'; };
      if (n.length < 3) return err('Nhập tên trường (ít nhất 3 ký tự)'); if (!q) return err('Chọn quận/huyện');
      if (!x && (L || []).some((s) => sameSchool(s.n, n))) return err('Trường này đã có trong danh bạ');
      const r = x ? await T.acct.editSchool({ n: x.n, q, a }) : await T.acct.addSchool({ n, q, a });
      if (r && r.ok === false) return err(r.msg || 'Không lưu được'); cache = null; done(true);
    };
    (x ? g('sfQ') : g('sfN')).focus();
  });
}

// ["Trường A/7A","Trường A/7B","9A"] ⇄ dòng [{ s: 'Trường A', c: '7A, 7B' }, { s: '', c: '9A' }]
export function toRows(list) { const g = new Map(); for (const x of list || []) { const i = String(x).lastIndexOf('/'), s = i >= 0 ? x.slice(0, i) : '', c = i >= 0 ? x.slice(i + 1) : x; if (!g.has(s)) g.set(s, []); g.get(s).push(c); } return [...g].map(([s, c]) => ({ s, c: c.join(', ') })); }
export const fromRows = (rows) => rows.filter((r) => r.c.trim()).map((r) => (r.s.trim() ? r.s.trim() + ': ' : '') + r.c.trim()).join('; ');

// Gán trường & lớp cho giáo viên: mỗi trường (lấy từ danh bạ quản trị viên đã thêm) là một thẻ, lớp là các nhãn trong thẻ.
// Trả về hàm đọc giá trị (chuỗi cho parseCls ở máy chủ).
const clsSplit = (v) => String(v || '').split(/[,;\s]+/).map((c) => c.trim().toUpperCase()).filter(Boolean);
export async function schoolClassPicker(T, esc, host, list) {
  const L = await loadSchools(T);
  host.innerHTML = '<div class="sp-cards"></div><select class="field sp-sel"></select>';
  const cards = host.querySelector('.sp-cards'), sel = host.querySelector('.sp-sel');
  const used = () => [...cards.children].map((c) => c.dataset.s);
  const fillSel = () => {
    const u = used(), free = L.filter((s) => !u.some((x) => sameSchool(x, s.n))), g = new Map();
    for (const s of free) { const k = s.q || 'Khác'; if (!g.has(k)) g.set(k, []); g.get(k).push(s); }
    sel.innerHTML = `<option value="">${!L.length ? 'Danh bạ chưa có trường – thêm ở Quản trị › Trường học' : free.length ? '＋ Gán trường cho giáo viên…' : '✓ Đã gán hết các trường trong danh bạ'}</option>`
      + [...g].map(([q, S]) => `<optgroup label="${esc(q)}">${S.map((s) => `<option value="${esc(s.n)}">${esc(s.n)}</option>`).join('')}</optgroup>`).join('');
    sel.disabled = !free.length;
  };
  const addCard = (s, cls) => {
    const x = findSchool(s), c = document.createElement('div'); c.className = 'sp-card'; c.dataset.s = x ? x.n : s;
    c.innerHTML = `<div class="sp-hd"><span class="sp-ic">${s ? '🏫' : '📋'}</span><div class="sp-t"><b>${s ? esc(c.dataset.s) : 'Lớp chưa ghi trường'}</b><small>${x ? [esc(x.q || ''), addrLink(x, esc)].filter(Boolean).join(' · ') : s ? '⚠ Không có trong danh bạ trường' : 'Tài khoản cũ – nên chuyển các lớp này vào đúng trường'}</small></div><button type="button" class="sp-x" title="Bỏ trường này">✕</button></div>
      <div class="sp-cls"><input class="sp-in" placeholder="Gõ lớp, vd 7A rồi Enter"></div><div class="sp-hint"></div>`;
    const box = c.querySelector('.sp-cls'), inp = c.querySelector('.sp-in');
    const hint = () => (c.querySelector('.sp-hint').textContent = box.querySelector('.spc') ? '' : 'Chưa có lớp – trường chỉ được lưu khi có ít nhất 1 lớp.');
    const add = (v) => { for (const k of clsSplit(v)) if (![...box.querySelectorAll('.spc')].some((e) => e.dataset.c === k)) { const e = document.createElement('span'); e.className = 'spc'; e.dataset.c = k; e.innerHTML = `${esc(k)}<i title="Bỏ lớp">✕</i>`; e.querySelector('i').onclick = () => { e.remove(); hint(); }; box.insertBefore(e, inp); } hint(); };
    inp.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ',' || e.key === ';') { e.preventDefault(); add(inp.value); inp.value = ''; }
      else if (e.key === 'Backspace' && !inp.value) { const l = [...box.querySelectorAll('.spc')].pop(); if (l) { l.remove(); hint(); } }
    };
    inp.onblur = () => { add(inp.value); inp.value = ''; };
    box.onclick = (e) => { if (e.target === box) inp.focus(); };
    c.querySelector('.sp-x').onclick = () => { c.remove(); fillSel(); };
    add(cls); cards.appendChild(c); return inp;
  };
  for (const r of toRows(list)) addCard(r.s, r.c);
  sel.onchange = () => { if (!sel.value) return; const i = addCard(sel.value, ''); fillSel(); i.focus(); };
  fillSel();
  return () => fromRows([...cards.children].map((c) => ({ s: c.dataset.s, c: [...c.querySelectorAll('.spc')].map((e) => e.dataset.c).concat(clsSplit(c.querySelector('.sp-in').value)).join(', ') })));
}
