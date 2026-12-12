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
    d.querySelector('#sbL').innerHTML = R.length ? `<table class="tbl"><tr><th>Trường</th><th>Quận/huyện</th><th>Địa chỉ</th></tr>${R.slice(0, 300).map((s) => `<tr><td><b>${esc(s.n)}</b></td><td>${esc(s.q || '')}</td><td>${addrLink(s, esc)}</td></tr>`).join('')}</table>` : '<p class="muted">Không có trường nào khớp. Trường mới: gõ tên ở ô Trường rồi bấm ➕ Thêm trường.</p>'; };
  d.querySelector('#sbQ').oninput = draw; draw(); d.querySelector('#sbQ').focus();
}

// gõ tên trường chưa có trong danh bạ → hiện ô chọn quận/huyện + nút Thêm
export function askNewSchool(T, esc, input, onAdded) {
  const L = cache || [], v = input.value.trim(); let box = input.parentElement.querySelector('.sch-new'); if (box) box.remove();
  if (!v || L.some((s) => sameSchool(s.n, v))) return;
  box = document.createElement('div'); box.className = 'sch-new';
  box.innerHTML = `<span>Chưa có <b>${esc(v)}</b> trong danh bạ.</span><select class="field">${quanOptions()}</select><input class="field adr" placeholder="Địa chỉ (không bắt buộc)"><button class="btn sm">➕ Thêm trường</button>`;
  input.parentElement.appendChild(box);
  box.querySelector('button').onclick = async () => { const q = box.querySelector('select').value; if (!q) return box.querySelector('select').focus(); const r = await T.acct.addSchool({ n: v, q, a: box.querySelector('.adr').value }); if (r && r.ok === false) { box.querySelector('span').textContent = r.msg; return; } cache = null; await loadSchools(T, true); box.remove(); onAdded && onAdded(); };
}

// ["Trường A/7A","Trường A/7B","9A"] ⇄ dòng [{ s: 'Trường A', c: '7A, 7B' }, { s: '', c: '9A' }]
export function toRows(list) { const g = new Map(); for (const x of list || []) { const i = String(x).lastIndexOf('/'), s = i >= 0 ? x.slice(0, i) : '', c = i >= 0 ? x.slice(i + 1) : x; if (!g.has(s)) g.set(s, []); g.get(s).push(c); } return [...g].map(([s, c]) => ({ s, c: c.join(', ') })); }
export const fromRows = (rows) => rows.filter((r) => r.c.trim()).map((r) => (r.s.trim() ? r.s.trim() + ': ' : '') + r.c.trim()).join('; ');

// bộ chọn "Trường ▾ + Lớp" nhiều dòng; trả về hàm đọc giá trị (chuỗi cho parseCls ở máy chủ)
export async function schoolClassPicker(T, esc, host, list) {
  const L = await loadSchools(T);
  host.innerHTML = `${datalist(L)}<div class="sch-rows"></div><button type="button" class="btn sm ghost sch-add">+ Thêm trường</button> <button type="button" class="btn sm ghost sch-book">🏫 Xem danh bạ trường</button>`;
  host.querySelector('.sch-book').onclick = () => openSchoolBook(T, esc);
  const rowsEl = host.querySelector('.sch-rows');
  const addRow = (r = { s: '', c: '' }) => {
    const d = document.createElement('div'); d.className = 'sch-row';
    d.innerHTML = `<div class="sch-in"><input class="field sch" list="schList" placeholder="🔎 Gõ để tìm trường…" value="${esc(r.s)}"><div class="sch-a">${addrLink(findSchool(r.s), esc)}</div></div><input class="field cl" placeholder="Lớp: 7A, 7B" value="${esc(r.c)}"><button type="button" class="btn sm ghost" title="Bỏ trường này">✕</button>`;
    const inp = d.querySelector('.sch'), showA = () => (d.querySelector('.sch-a').innerHTML = addrLink(findSchool(inp.value), esc));
    inp.onchange = () => { showA(); askNewSchool(T, esc, inp, () => { host.querySelector('#schList').outerHTML = datalist(cache); showA(); }); };
    d.querySelector('button').onclick = () => d.remove(); rowsEl.appendChild(d);
  };
  (toRows(list).length ? toRows(list) : [{ s: '', c: '' }]).forEach(addRow);
  host.querySelector('.sch-add').onclick = () => addRow();
  return () => fromRows([...rowsEl.querySelectorAll('.sch-row')].map((d) => ({ s: d.querySelector('.sch').value, c: d.querySelector('.cl').value })));
}
