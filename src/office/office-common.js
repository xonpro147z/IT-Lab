// Shared components for the Word / Excel / PowerPoint simulators (English UI)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---- Title bar (Office 365 look) ----
function buildTitlebar({ app, letter }) {
  const tb = $('#titlebar');
  tb.innerHTML = `
    <div class="waffle" title="App launcher"><svg width="16" height="16" viewBox="0 0 16 16">${[0, 6, 12].map((x) => [0, 6, 12].map((y) => `<rect x="${x}" y="${y}" width="3.5" height="3.5" fill="#fff"/>`).join('')).join('')}</svg></div>
    <div class="applogo">${letter}</div>
    <div class="autosave">AutoSave <span class="toggle"></span><span>Off</span></div>
    <button class="qa" id="qaSave" title="Save (Ctrl+S)">${iconSVG('save', 16)}</button>
    <button class="qa" id="qaUndo" title="Undo (Ctrl+Z)">${iconSVG('undo', 16)}</button>
    <button class="qa" id="qaRedo" title="Redo (Ctrl+Y)">${iconSVG('redo', 16)}</button>
    ${app === 'PowerPoint' ? `<button class="qa" id="qaShow" title="Start From Beginning (F5)">${iconSVG('play', 16)}</button>` : ''}
    <div class="docname"><span id="docname">${app}</span><div class="search">${iconSVG('search', 14)}<input id="tellme" placeholder="Search (Alt+Q)"></div></div>
    <div class="spacer"></div>
    <button class="exbtn" id="btnEx">Practice Projects</button>
    <div class="user" id="user">ST</div>`;
  const ini = (Progress.student() || 'Student').trim().split(/\s+/).map((w) => w[0]).slice(-2).join('').toUpperCase();
  $('#user').textContent = ini; $('#user').title = Progress.student() || 'Student';
  // "Tell me" search: find a ribbon command by its label and click it
  $('#tellme').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const q = e.target.value.trim().toLowerCase(); if (!q) return;
    const btn = $$('#ribbon .rb, #ribbon [title], #ribbon [data-tip]').find((b) => ((b.title || b.dataset.tip || '') + ' ' + b.textContent).toLowerCase().includes(q)); // data-tip: ScreenTip đã chuyển title sang
    if (!btn) return toast(`No command found for "${e.target.value}"`, 'warn');
    const panel = btn.closest('.rpanel'); const tab = panel && $(`#tabs [data-tab="${panel.id.slice(3)}"]`); if (tab) tab.click();
    btn.style.outline = '2px solid #f29d2b'; setTimeout(() => (btn.style.outline = ''), 1500);
    e.target.value = ''; e.target.blur();
  });
  document.addEventListener('keydown', (e) => { if (e.altKey && e.key.toLowerCase() === 'q') { e.preventDefault(); $('#tellme').focus(); } });
}
// tệp mở từ ngoài có thể chứa mã chạy: chỉ giữ chữ, hình, bảng và định dạng
function sachHTML(html) {
  if (!html) return ''; const d = new DOMParser().parseFromString(String(html), 'text/html'); d.querySelectorAll('script,iframe,object,embed,link,meta,base,form,noscript,template').forEach((x) => x.remove());
  d.querySelectorAll('*').forEach((x) => [...x.attributes].forEach((a) => { const v = a.value.replace(/[\u0000-\u0020]/g, '').toLowerCase(); if (/^on/i.test(a.name) || a.name === 'srcdoc' || (/^(href|src|xlink:href|action|formaction|data|from|to|values)$/i.test(a.name) && /^(javascript|vbscript|data:text)/.test(v))) x.removeAttribute(a.name); })); return d.body.innerHTML;
}
function setDocTitle(name, app) { $('#docname').textContent = `${name} - ${app}`; document.title = `${name} - ${app}`; }

// ---- Ribbon tabs ----
function initRibbon(onFile) {
  applyIcons();
  $$('#tabs button[data-tab]').forEach((b) => b.addEventListener('click', () => {
    $$('#tabs button').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    $$('.rpanel').forEach((p) => p.classList.toggle('on', p.id === 'rp-' + b.dataset.tab));
    fitRibbon();
  }));
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fitRibbon, 80); });
  setTimeout(fitRibbon, 0); setTimeout(fitRibbon, 600);
  const f = $('#tabs .file'); if (f) f.addEventListener('click', onFile);
  // keep the document selection when clicking ribbon buttons
  $('#ribbon').addEventListener('mousedown', (e) => { if (!e.target.closest('select,input')) e.preventDefault(); });
  // group dialog launchers
  $$('.grp .glabel').forEach((g) => { if (!g.querySelector('.launch')) g.insertAdjacentHTML('beforeend', '<svg class="launch" viewBox="0 0 12 12"><path d="M2 2h3M2 2v3M2 2l7 7M9 5v4H5" fill="none" stroke="#616161" stroke-width="1"/></svg>'); });
  $('#tabs').insertAdjacentHTML('beforeend', `<span class="tabsep"></span><span class="rbtn">💬 Comments</span><span class="rbtn share">Share ▾</span>`);
}

// ---- Ribbon tự thu gọn nhóm khi cửa sổ hẹp (giống Office thật) ----
let grpPop = null;
function closeGroupPop() { if (!grpPop) return; const { pop, grp, body } = grpPop; grp.insertBefore(body, grp.querySelector('.glabel')); pop.remove(); grpPop = null; }
function collapseGroup(g) {
  g.classList.add('collapsed');
  const label = (g.querySelector('.glabel').firstChild?.textContent || '').trim();
  const ic = g.querySelector('.gbody [data-i] svg, .gbody svg');
  const b = document.createElement('button'); b.className = 'rb big gcoll'; b.title = label;
  b.innerHTML = `<span class="gci">${ic ? ic.outerHTML : ''}</span>${label}<span class="caret">▾</span>`;
  g.insertBefore(b, g.firstChild);
  b.addEventListener('click', (e) => {
    e.stopPropagation(); if (grpPop && grpPop.grp === g) return closeGroupPop(); closeGroupPop();
    const body = g.querySelector('.gbody'); const pop = document.createElement('div'); pop.className = 'grouppop';
    pop.appendChild(body); document.body.appendChild(pop);
    const r = b.getBoundingClientRect(); pop.style.top = r.bottom + 4 + 'px'; pop.style.left = Math.max(6, Math.min(r.left, innerWidth - pop.offsetWidth - 8)) + 'px';
    pop.addEventListener('mousedown', (ev) => { if (!ev.target.closest('select,input')) ev.preventDefault(); });
    grpPop = { pop, grp: g, body };
  });
}
function fitRibbon() {
  const rb = $('#ribbon'); if (!rb) return;
  closeGroupPop();
  $$('.grp.collapsed', rb).forEach((g) => { g.classList.remove('collapsed'); g.querySelector('.gcoll')?.remove(); });
  const panel = $('.rpanel.on', rb); if (!panel) return;
  const groups = $$(':scope > .grp', panel).filter((g) => !g.classList.contains('grow'));
  const gc = $('.galcells', panel); if (gc) gc.style.maxWidth = '';
  for (let i = groups.length - 1; i >= 1 && rb.scrollWidth > rb.clientWidth + 1; i--) collapseGroup(groups[i]);
  if (gc && gc.firstElementChild) { const cw = gc.firstElementChild.offsetWidth || 76; gc.style.maxWidth = Math.max(cw, Math.floor((gc.clientWidth + 1) / cw) * cw) + 'px'; }
}
document.addEventListener('mousedown', (e) => { if (grpPop && !grpPop.pop.contains(e.target) && !e.target.closest('.gcoll,.dropdown,.modal,.mbg')) closeGroupPop(); });

// ---- Dropdowns ----
let openDD = null;
function closeDropdown() { if (openDD) { openDD.remove(); openDD = null; } }
function dropdown(anchor, html, onPick) {
  closeDropdown();
  const d = document.createElement('div');
  d.className = 'dropdown'; d.innerHTML = html;
  document.body.appendChild(d);
  applyIcons(d);
  const r = anchor.getBoundingClientRect();
  d.style.left = Math.max(4, Math.min(r.left, innerWidth - d.offsetWidth - 8)) + 'px';
  d.style.top = Math.min(r.bottom + 2, innerHeight - d.offsetHeight - 6) + 'px';
  d.addEventListener('mousedown', (e) => e.preventDefault());
  d.addEventListener('click', (e) => { const it = e.target.closest('[data-v]'); if (it) { closeDropdown(); onPick(it.dataset.v, it); } });
  openDD = d;
  setTimeout(() => document.addEventListener('mousedown', function h(e) { if (!d.contains(e.target)) { closeDropdown(); document.removeEventListener('mousedown', h); } }), 0);
  return d;
}
const PALETTE = ['#000000', '#ffffff', '#e7e6e6', '#44546a', '#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47',
  '#7f7f7f', '#f2f2f2', '#d0cece', '#d6dce4', '#d9e2f3', '#fbe5d5', '#ededed', '#fff2cc', '#deebf6', '#e2efd9',
  '#595959', '#d8d8d8', '#aeaaaa', '#adb9ca', '#b4c6e7', '#f7cbac', '#dbdbdb', '#fee599', '#bdd7ee', '#c5e0b3',
  '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0'];
const COLOR_NAMES = { '#c00000': 'Dark Red', '#ff0000': 'Red', '#ffc000': 'Orange', '#ffff00': 'Yellow', '#92d050': 'Light Green', '#00b050': 'Green', '#00b0f0': 'Light Blue', '#0070c0': 'Blue', '#002060': 'Dark Blue', '#7030a0': 'Purple', '#000000': 'Black', '#ffffff': 'White' };
function colorPicker(anchor, onPick, { none = false, noneLabel = 'No Color' } = {}) {
  dropdown(anchor, `${none ? `<div class="it" data-v="none">${noneLabel}</div><div class="sep"></div>` : ''}<div class="hd">Theme Colors</div><div class="swatches">${PALETTE.slice(0, 30).map((c) => `<span data-v="${c}" title="${COLOR_NAMES[c] || c}" style="background:${c}"></span>`).join('')}</div><div class="hd">Standard Colors</div><div class="swatches">${PALETTE.slice(30).map((c) => `<span data-v="${c}" title="${COLOR_NAMES[c] || c}" style="background:${c}"></span>`).join('')}</div>`, onPick);
}

function modal(html, buttons = [['Close', 'primary']]) {
  return new Promise((resolve) => {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal">${html}<div class="actions">${buttons.map(([t, c], i) => `<button class="btn ${c || ''}" data-i="${i}">${t}</button>`).join('')}</div></div>`;
    document.body.appendChild(bg);
    bg.querySelectorAll('.actions button').forEach((b) => b.onclick = () => { const v = $$('input,select,textarea', bg).map((x) => (x.type === 'checkbox' ? x.checked : x.value)); bg.remove(); resolve({ i: +b.dataset.i, v }); });
    const first = bg.querySelector('input'); if (first) setTimeout(() => first.focus(), 30);
    bg.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const p = bg.querySelector('.btn.primary'); p && p.click(); } });
  });
}

// ---- Backstage (File tab) ----
function backstage(items, startTab) {
  const bs = document.createElement('div'); bs.id = 'backstage';
  bs.innerHTML = `<div class="bs-nav"><div data-k="back" class="back">⟵</div>${items.map((it, i) => `<div data-k="${i}">${it.label}</div>`).join('')}<div data-k="home" style="margin-top:30px">Exit to IT Island</div></div><div class="bs-body"></div>`;
  document.body.appendChild(bs);
  const body = bs.querySelector('.bs-body');
  const show = (i) => { const it = items[i]; if (it.render) { body.innerHTML = ''; it.render(body, () => bs.remove()); } else { bs.remove(); it.action(); } };
  bs.querySelector('.bs-nav').onclick = (e) => {
    const k = e.target.dataset.k; if (k === undefined) return;
    if (k === 'back') bs.remove(); else if (k === 'home') location.href = '../index.html'; else show(+k);
  };
  show(startTab || 0);
  return bs;
}

async function saveJSON(name, ext, obj) {
  const content = JSON.stringify(obj);
  if (window.desktop) { const r = await window.desktop.saveFile({ defaultName: name + '.' + ext, filters: [{ name: 'IT Island file', extensions: [ext] }], content }); if (r.ok) toast('Saved: ' + r.path, 'ok'); }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content])); a.download = name + '.' + ext; a.click(); }
}
async function openJSON(ext) {
  if (!window.desktop) return null;
  const r = await window.desktop.openFile({ filters: [{ name: 'IT Island file', extensions: [ext] }] });
  if (!r.ok) return null;
  try { return JSON.parse(r.content); } catch { toast('This file is not valid.', 'err'); return null; }
}
async function exportText(name, ext, label, content) {
  if (window.desktop) { const r = await window.desktop.saveFile({ defaultName: name + '.' + ext, filters: [{ name: label, extensions: [ext] }], content }); if (r.ok) toast('Exported: ' + r.path, 'ok'); }
}
async function pickImage() {
  if (window.desktop) { const r = await window.desktop.openImage(); return r.ok ? r.dataUrl : null; }
  return new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(i.files[0]); }; i.click(); });
}

// ---- MOS-style exam task pane ----
const TL = (en, vi) => (typeof OfficeLang !== 'undefined' ? OfficeLang.t(en, vi) : en);
const plainTxt = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
// Mẹo cho người mới: [mẫu tìm trong đề, tên lệnh trên ribbon để 👉 (nếu có), mẹo tiếng Việt, mẹo tiếng Anh]
const COACH_TIPS = [
  [/\bSUMIF\b/, null, 'SUMIF cộng có điều kiện: =SUMIF(vùng điều kiện, "điều kiện", vùng cần cộng).', 'SUMIF adds with a condition: =SUMIF(range, "criteria", sum_range).'],
  [/\bCOUNTIF\b/, null, 'COUNTIF đếm ô thoả điều kiện: =COUNTIF(vùng, "điều kiện").', 'COUNTIF counts cells that match: =COUNTIF(range, "criteria").'],
  [/\bXLOOKUP\b/, null, 'XLOOKUP tra cứu: =XLOOKUP(giá trị cần tìm, cột tìm, cột kết quả, giá trị khi không thấy).', 'XLOOKUP: =XLOOKUP(lookup_value, lookup_array, return_array, if_not_found).'],
  [/\bIFERROR\b/, null, 'IFERROR thay lỗi bằng giá trị khác: =IFERROR(công thức, 0).', 'IFERROR replaces errors: =IFERROR(formula, 0).'],
  [/\bSUM\b|total|tổng/i, 'AutoSum', 'Hàm SUM cộng một vùng: gõ =SUM(ô đầu:ô cuối) rồi Enter, hoặc bấm AutoSum.', 'SUM adds a range: type =SUM(first:last) and press Enter, or use AutoSum.'],
  [/\bAVERAGE\b|trung bình|\bTB\b/i, null, 'Hàm AVERAGE tính trung bình: =AVERAGE(ô đầu:ô cuối).', 'AVERAGE: =AVERAGE(first:last).'],
  [/\bMAX\b|\bMIN\b/, null, 'MAX lấy số lớn nhất, MIN lấy số nhỏ nhất: =MAX(C3:C12), =MIN(C3:C12).', 'MAX/MIN: =MAX(C3:C12), =MIN(C3:C12).'],
  [/"Pass"|"Đạt"|otherwise|nếu/i, null, 'Dùng hàm IF: =IF(điều kiện, "khi đúng", "khi sai"), ví dụ =IF(D3>=5,"Pass","Fail").', 'Use IF: =IF(condition, "if true", "if false"), e.g. =IF(D3>=5,"Pass","Fail").'],
  [/multiply|nhân|×/i, null, 'Phép nhân dùng dấu *: ví dụ =B4*C4.', 'Multiply with *: e.g. =B4*C4.'],
  [/divide|chia/i, null, 'Phép chia dùng dấu /: ví dụ =B4/C4.', 'Divide with /: e.g. =B4/C4.'],
  [/\$[A-Z]+\$\d+|absolute|tuyệt đối/i, null, 'Địa chỉ tuyệt đối có dấu $ (vd $C$10) để khi kéo công thức ô đó không đổi. Bấm F4 để thêm $ nhanh.', 'An absolute reference ($C$10) stays fixed when you copy the formula. Press F4 to add $.'],
  [/[A-Z]\d+:[A-Z]\d+/, null, 'Kéo chuột từ ô đầu tới ô cuối để chọn vùng. Nếu là công thức: gõ ở ô đầu rồi kéo nút điền (ô vuông nhỏ góc dưới phải) để chép xuống.', 'Drag from the first to the last cell to select a range. For a formula: type it in the first cell, then drag the fill handle down.'],
  [/Currency|Accounting|tiền/i, 'Accounting Number Format', 'Chọn vùng ô, rồi chọn định dạng Currency/Accounting ở nhóm Number (thẻ Home).', 'Select the cells, then choose Currency/Accounting in the Number group (Home).'],
  [/Percent|phần trăm/i, 'Percent Style', 'Chọn vùng ô rồi bấm % (Percent Style) ở nhóm Number, hoặc Ctrl+Shift+%.', 'Select the cells and click % (Percent Style), or press Ctrl+Shift+%.'],
  [/decimal|thập phân/i, 'Increase Decimal', 'Dùng Increase Decimal / Decrease Decimal ở nhóm Number để thêm/bớt chữ số thập phân.', 'Use Increase/Decrease Decimal in the Number group.'],
  [/fill color|màu nền|tô nền/i, 'Fill Color', 'Chọn vùng rồi bấm mũi tên Fill Color (thùng sơn) ở thẻ Home.', 'Select the cells, then use Fill Color (paint bucket) on Home.'],
  [/chart|biểu đồ/i, 'Recommended Charts', 'Chọn vùng dữ liệu trước, rồi vào thẻ Insert và chọn biểu đồ.', 'Select the data first, then choose a chart on the Insert tab.'],
  [/delete sheet|Sheet\d/i, null, 'Bấm chuột phải vào tên sheet ở dưới đáy cửa sổ → Delete.', 'Right-click the sheet tab at the bottom → Delete.'],
  [/\bSave\b|\bLưu (?!ý)/i, null, 'Vào File → Save As → chọn thư mục (Documents/Desktop), gõ tên và chọn kiểu file → Save.', 'Go to File → Save As → choose the folder, type the name, pick the file type → Save.'],
  [/Export|PDF/i, null, 'Vào File → Export (hoặc Save As) → chọn PDF.', 'Go to File → Export (or Save As) → choose PDF.'],
  [/Ctrl\+/i, null, 'Giữ phím Ctrl rồi bấm phím chữ được nêu trong đề (ví dụ Ctrl+B). Nhớ chọn chữ/ô trước.', 'Hold Ctrl and press the key named in the task (e.g. Ctrl+B). Select first.'],
  [/in đậm/i, 'Bold', 'In đậm: nút B (Bold) ở thẻ Home, hoặc Ctrl+B.', ''], [/in nghiêng/i, 'Italic', 'In nghiêng: nút I (Italic), hoặc Ctrl+I.', ''], [/gạch chân/i, 'Underline', 'Gạch chân: nút U (Underline), hoặc Ctrl+U.', ''],
  [/căn giữa/i, 'Center', 'Căn giữa: Center ở nhóm Paragraph, hoặc Ctrl+E.', ''], [/căn phải/i, 'Align Right', 'Căn phải: Align Right, hoặc Ctrl+R.', ''], [/căn đều/i, 'Justify', 'Căn đều hai bên: Justify, hoặc Ctrl+J.', ''],
  [/cỡ chữ|cỡ \d+|\d+ pt/i, 'Font Size', 'Cỡ chữ: ô số Font Size ở thẻ Home.', 'Font Size box on the Home tab.'], [/phông|font\b/i, 'Font', 'Phông chữ: ô Font ở thẻ Home (bấm Ctrl+A trước nếu đổi cả văn bản).', 'Font box on the Home tab.'],
  [/màu chữ|font colou?r|\b(Red|Yellow|White|Blue)\b/, 'Font Color', 'Màu chữ: mũi tên Font Color (chữ A gạch màu) ở thẻ Home.', 'Font Color (the A with a colored bar) on Home.'],
  [/giãn dòng|line spacing/i, 'Line and Paragraph Spacing', 'Giãn dòng: nút Line and Paragraph Spacing ở nhóm Paragraph.', ''],
  [/orientation|Landscape|khổ ngang/i, 'Orientation', 'Thẻ Layout → Orientation → Landscape.', 'Layout → Orientation → Landscape.'],
  [/margins|lề/i, 'Margins', 'Thẻ Layout → Margins → chọn kiểu lề.', 'Layout → Margins.'], [/columns|cột báo|hai cột/i, 'Columns', 'Thẻ Layout → Columns → Two.', 'Layout → Columns → Two.'],
  [/highlight|tô sáng/i, 'Text Highlight Color', 'Chọn chữ rồi dùng Text Highlight Color (bút dạ quang) ở thẻ Home.', 'Select the text, then Text Highlight Color on Home.'],
  [/hyperlink|liên kết/i, 'Link', 'Chọn chữ → thẻ Insert → Link (Ctrl+K) → gõ địa chỉ.', 'Select the text → Insert → Link (Ctrl+K).'], [/page number|số trang/i, 'Page Number', 'Thẻ Insert → Page Number → chọn vị trí.', 'Insert → Page Number.'],
  [/table|bảng|Period/i, null, 'Bấm vào ô của bảng rồi gõ; dùng phím Tab để sang ô bên cạnh.', 'Click a table cell and type; press Tab to move to the next cell.'],
  [/Merge Field|Finish &|Mail Merge|chèn trường|DanhHieu/i, null, 'Thẻ Mailings: đặt con trỏ đúng chỗ → Insert Merge Field → chọn tên trường. Cuối cùng Finish & Merge.', 'Mailings: place the cursor → Insert Merge Field. Then Finish & Merge.'],
  [/new slide|slide mới|Add slide|Thêm .*slide|Thêm trang chiếu|trang chiếu mới/i, 'New Slide', 'Thẻ Home → New Slide (Ctrl+M), bấm mũi tên để chọn bố cục.', 'Home → New Slide (Ctrl+M).'],
  [/layout|bố cục/i, 'Layout', 'Thẻ Home → Layout → chọn bố cục.', 'Home → Layout.'], [/insert a picture|chèn (?:một )?(?:ảnh|hình ảnh)|một hình ảnh|\bPictures\b|stock/i, 'Pictures', 'Thẻ Insert → Pictures.', 'Insert → Pictures.'], [/reorder|thứ tự (?:các )?slide|sắp xếp (?:lại )?(?:các )?slide/i, null, 'Kéo hình thu nhỏ của slide ở cột bên trái lên/xuống để đổi thứ tự.', 'Drag the slide thumbnails on the left up or down to reorder.'], [/\bshape\b|hình (?:khối|ngôi sao|vẽ)|\bStar\b/i, 'Shapes', 'Thẻ Insert → Shapes → chọn hình rồi kéo vẽ trên slide.', 'Insert → Shapes, then drag on the slide.'],
  [/transition|chuyển slide|chuyển trang|Duration|thời lượng/i, null, 'Thẻ Transitions → chọn hiệu ứng; Duration ở bên phải; Apply To All để áp cho mọi slide.', 'Transitions tab → pick an effect; Duration on the right; Apply To All.'],
  [/animation|hiệu ứng (?!chuyển)/i, null, 'Chọn đối tượng trên slide → thẻ Animations → chọn hiệu ứng; Start/Delay ở bên phải.', 'Select the object → Animations → pick an effect; Start/Delay on the right.'],
  [/slide show|trình chiếu/i, null, 'Bấm F5 để trình chiếu từ đầu, Esc để thoát.', 'Press F5 to start from the beginning, Esc to exit.'], [/theme|chủ đề/i, null, 'Thẻ Design → chọn một Theme.', 'Design → pick a Theme.'],
  [/background|nền/i, null, 'Thẻ Design → Format Background → chọn kiểu nền → Apply to All.', 'Design → Format Background → Apply to All.'], [/notes|ghi chú/i, null, 'Bấm vào ô "Click to add notes" dưới slide rồi gõ.', 'Click "Click to add notes" under the slide and type.'],
  [/xoá slide|delete slide|trùng/i, null, 'Bấm chuột phải vào slide ở cột bên trái → Delete Slide (hoặc chọn rồi bấm Delete).', 'Right-click the slide thumbnail → Delete Slide.'],
  [/#N\/A|#DIV|#REF|báo lỗi/i, null, 'Bấm vào ô báo lỗi, đọc công thức trên thanh công thức (fx) để tìm chỗ sai rồi sửa.', 'Click the error cell and read its formula in the formula bar (fx) to find the mistake.'], [/tiêu đề slide|title of slide|placeholder|enter the title|đặt tiêu đề|nhập tiêu đề|có tiêu đề/i, null, 'Bấm vào ô chữ trên slide/tài liệu rồi gõ hoặc sửa nội dung.', 'Click into the placeholder/text and type.'],
];
class TaskRunner {
  constructor({ app, exercises, load, api }) {
    Object.assign(this, { app, exercises, load, api });
    this.ex = null; this.cur = 0; this.results = null; this.marks = {}; this.t0 = 0; this.timer = null;
    this.pane = $('#taskpane'); this.keys = new Set(); this.exam = null;
    // ghi lại phím tắt em đã bấm trong dự án (chấm "cách làm" ở thử thách tốc độ)
    document.addEventListener('keydown', (e) => {
      if (!this.ex || ['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
      const m = (e.ctrlKey || e.metaKey ? 'ctrl+' : '') + (e.shiftKey ? 'shift+' : '') + (e.altKey ? 'alt+' : '');
      this.keys.add(m + e.key.toLowerCase()); if (/^Digit\d$/.test(e.code)) this.keys.add(m + e.code.slice(5));
      if (e.shiftKey && e.code === 'Digit5') this.keys.add(m + '%');
    }, true);
  }
  // bản đề bài theo ngôn ngữ đang chọn (tài liệu và cách chấm giữ nguyên)
  lx(ex) { return typeof OfficeLang !== 'undefined' ? OfficeLang.localize([ex])[0] : ex; }
  listHTML() {
    return `<div class="exlist">${this.exercises.map((raw, i) => {
      const ex = this.lx(raw); const r = Progress.get(this.app, ex.id);
      return `<div class="excard" data-i="${i}"><span class="st">${r ? (r.score === r.max ? TL('✔ Completed', '✔ Hoàn thành') : `${r.score}/${r.max}`) : ''}</span><b>${TL('Project', 'Dự án')} ${i + 1}: ${escapeHtml(ex.title)}</b><p>${escapeHtml(ex.intro)}</p><p style="color:#8a8886">${ex.tasks.length} ${TL('tasks', 'nhiệm vụ')}</p></div>`;
    }).join('')}</div>`;
  }
  renderPicker(body, close) {
    body.innerHTML = `<h2>${TL('Practice Projects', 'Dự án luyện tập')}</h2><p style="color:#616161;margin-top:-8px;font-size:13px">${TL('Choose a project, complete each task, then click <b>Submit project</b> to see your score.', 'Chọn một dự án, làm từng nhiệm vụ, rồi bấm <b>Nộp bài</b> để xem điểm.')} ${this.langSwitch()}</p>${this.listHTML()}
      <h2 style="margin-top:30px;font-size:22px">${TL('Blank', 'Trống')}</h2><div class="exlist"><div class="excard" data-free="1"><b>${TL('Blank document', 'Tài liệu trống')}</b><p>${TL('Free practice without scoring.', 'Luyện tập tự do, không chấm điểm.')}</p></div></div>`;
    body.querySelectorAll('.excard').forEach((c) => c.onclick = () => { close(); if (c.dataset.free) this.free(); else this.start(this.exercises[+c.dataset.i]); });
    this.bindLang(body, () => this.renderPicker(body, close));
  }
  langSwitch() { if (typeof OfficeLang === 'undefined') return ''; const l = OfficeLang.get(); return `<span class="langsw" title="Ngôn ngữ đề bài / Task language"><button data-lang="vi" class="${l === 'vi' ? 'on' : ''}">Tiếng Việt</button><button data-lang="en" class="${l === 'en' ? 'on' : ''}">English</button></span>`; }
  bindLang(root, redraw) { root.querySelectorAll('[data-lang]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); OfficeLang.set(b.dataset.lang); redraw(); })); }
  free() { this.ex = null; this.pane.hidden = true; clearInterval(this.timer); this.load(null); }
  start(ex) {
    this.ex = ex; this.cur = 0; this.results = null; this.marks = {}; this.keys.clear(); this.coachLv = {}; this.coachMsg = ''; this.hintsUsed = 0;
    this.load(ex);
    this.pane.hidden = false; this.pane.classList.remove('min');
    this.t0 = Date.now(); clearInterval(this.timer);
    this.timer = setInterval(() => { const el = $('#tpTimer'); if (el) el.textContent = this.elapsed(); }, 1000);
    this.render();
  }
  elapsed() { const s = Math.floor((Date.now() - this.t0) / 1000); const p = (x) => String(x).padStart(2, '0'); return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; }
  render() {
    if (!this.ex) return;
    const ex = this.lx(this.ex);
    const t = ex.tasks[this.cur]; const res = this.results; const mk = this.marks[this.cur] || {};
    const idx = this.exercises.indexOf(this.ex) + 1;
    this.pane.innerHTML = `<div class="tp-head"><span class="proj">${TL(`Project ${idx} of ${this.exercises.length}`, `Dự án ${idx}/${this.exercises.length}`)}</span><b>${escapeHtml(ex.title)}</b>
        ${this.langSwitch()}
        <span class="timer" title="${TL('Time elapsed', 'Thời gian đã làm')}">⏱ <span id="tpTimer">${this.elapsed()}</span></span>
        <button class="hbtn" data-a="list">${TL('Projects', 'Danh sách dự án')}</button><button class="hbtn" data-a="restart">${TL('Restart project', 'Làm lại từ đầu')}</button><button class="hbtn submit" data-a="check">${TL('Submit project', 'Nộp bài')}</button><button class="hbtn" data-a="min" title="${TL('Minimize', 'Thu nhỏ')}">▾</button></div>
      <div class="tp-body"><div class="tp-tabs">${ex.tasks.map((_, i) => { const m = this.marks[i] || {}; const st = res ? (res[i] ? 'ok' : 'bad') : ''; return `<button data-i="${i}" class="${i === this.cur ? 'on' : ''} ${st}">${TL('Task', 'Nhiệm vụ')} ${i + 1}<span class="m">${res ? (res[i] ? '✔' : '✘') : (m.done ? '✓' : '') + (m.review ? ' ⚑' : '')}</span></button>`; }).join('')}</div>
      <div class="tp-text">${t.text}${res ? `<div class="res" style="color:${res[this.cur] ? '#107c10' : '#c50f1f'}">${res[this.cur] ? TL('✔ Correct', '✔ Đúng') : TL('✘ Not correct yet', '✘ Chưa đúng') + (t.hint ? TL(' — Hint: ', ' — Gợi ý: ') + t.hint : '')}</div>` : ''}${this.exam ? '' : this.coachHtml(t)}</div>
      <div class="tp-act"><label><input type="checkbox" data-m="done" ${mk.done ? 'checked' : ''}> ${TL('Mark task complete', 'Đánh dấu đã làm xong')}</label><label><input type="checkbox" data-m="review" ${mk.review ? 'checked' : ''}> ${TL('Mark for review', 'Đánh dấu để xem lại')}</label>
        <div style="display:flex;gap:6px;margin-top:auto"><button class="btn" data-a="prev">◀ ${TL('Previous', 'Trước')}</button><button class="btn" data-a="next">${TL('Next', 'Tiếp')} ▶</button></div></div></div>`;
    if (this.exam) this.examHead();
    this.pane.querySelectorAll('.tp-tabs button').forEach((b) => b.onclick = () => { this.cur = +b.dataset.i; this.coachMsg = ''; this.render(); });
    this.pane.querySelectorAll('[data-m]').forEach((c) => c.onchange = () => { this.marks[this.cur] = { ...(this.marks[this.cur] || {}), [c.dataset.m]: c.checked }; this.render(); });
    this.bindLang(this.pane, () => this.render());
    this.pane.onclick = async (e) => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'check') this.check();
      if (a && a.startsWith('co-')) return this.coach(a, e.target, t);
      if (a === 'xnext') { if (await modal(this.exam.i + 1 < this.exam.list.length ? '<h3>Sang dự án tiếp?</h3><p>Dự án này sẽ được chấm ngay và <b>không quay lại được</b>.</p>' : '<h3>Nộp bài thi?</h3><p>Bài thi sẽ được chấm điểm và kết thúc.</p>', [['Huỷ'], ['Đồng ý', 'primary']]).then((r) => r.i === 1)) this.examNext(); }
      if (a === 'next') { this.cur = (this.cur + 1) % ex.tasks.length; this.coachMsg = ''; this.render(); }
      if (a === 'prev') { this.cur = (this.cur - 1 + ex.tasks.length) % ex.tasks.length; this.coachMsg = ''; this.render(); }
      if (a === 'min') { this.pane.classList.toggle('min'); e.target.textContent = this.pane.classList.contains('min') ? '▴' : '▾'; }
      if (a === 'restart') { const r = await modal(TL('<h3>Restart project</h3><p>All changes you made in this project will be lost. Do you want to restart?</p>', '<h3>Làm lại từ đầu</h3><p>Mọi thay đổi em đã làm trong dự án này sẽ mất. Em có muốn làm lại không?</p>'), [[TL('Cancel', 'Huỷ')], [TL('Restart', 'Làm lại'), 'primary']]); if (r.i === 1) this.start(this.ex); }
      if (a === 'list') this.onList && this.onList();
    };
  }
  // ---- Tự khám phá: gợi ý từng bậc cho người mới (không dùng khi thi) ----
  coachInfo(t) {
    const bold = [...t.text.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1].replace(/<[^>]+>/g, '')), all = (t.text + ' ' + (t.hint || '')).replace(/<[^>]+>/g, ' ').toLowerCase();
    const quotes = bold.filter((b) => /^".+"$/.test(b)).map((b) => b.slice(1, -1));
    const ctl = $$('#ribbon [title], #ribbon [data-tip], #ribbon button, #ribbon .rb').flatMap((el) => [el.title, el.dataset.tip, el.getAttribute('aria-label'), el.children.length <= 2 ? el.textContent : ''].filter(Boolean).map((n) => ({ el, n: n.replace(/\s*\(.*\)\s*$/, '').replace(/\s+/g, ' ').trim() }))).filter((c) => c.n.length >= 3 && c.n.length <= 32); // tên lệnh: tooltip hoặc chữ trên nút
    const seen = new Set(), cmds = [];
    const hid = (el) => { const p = el.closest('.rpanel'), b = p && $(`#tabs [data-tab="${p.id.slice(3)}"]`); return !b || b.hidden ? 1 : 0; };
    for (const c of ctl.sort((x, y) => y.n.length - x.n.length || hid(x.el) - hid(y.el))) { // tên dài trước: "Font Color" thắng "Font"; trùng tên thì ưu tiên thẻ đang hiện
      const n = c.n.toLowerCase(), hit = new RegExp('(^|[^a-z])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(all);
      if (!hit || seen.has(n) || [...seen].some((s) => s.includes(n))) continue; seen.add(n); cmds.push(c);
    }
    cmds.sort((x, y) => all.indexOf(x.n.toLowerCase()) - all.indexOf(y.n.toLowerCase()));
    const raw = (t.text + ' ' + (t.hint || '')).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&'), tips = [];
    for (const [re, cmd, vi, en] of COACH_TIPS) {
      if (!re.test(raw) || tips.length >= 2) continue; if (vi || en) tips.push(TL(en || vi, vi || en));
      const c = cmd && !seen.has(cmd.toLowerCase()) && ctl.find((x) => x.n.toLowerCase() === cmd.toLowerCase() && x.el.offsetParent !== undefined); if (c) { seen.add(cmd.toLowerCase()); cmds.push(c); }
    }
    return { quotes, cmds: cmds.slice(0, 4), tips };
  }
  coachHtml(t) {
    const I = this.coachInfo(t), lv = (this.coachLv || {})[this.cur] || 0;
    const tabOf = (el) => { const p = el.closest('.rpanel'), b = p && $(`#tabs [data-tab="${p.id.slice(3)}"]`); return b ? b.textContent.trim() + (b.classList.contains('ctx') ? TL(' (appears when you select the object)', ' (thẻ này chỉ hiện khi em bấm chọn đối tượng)') : '') : ''; };
    const auto = I.cmds.length ? TL('Look for ', 'Tìm lệnh ') + I.cmds.map((c) => `<b>${escapeHtml(c.n)}</b>${tabOf(c.el) ? TL(' on the ', ' ở thẻ ') + '<b>' + escapeHtml(tabOf(c.el)) + '</b>' : ''}`).join(', ') + '.' : TL('Bold words in the task are command names. Type one into the Tell me box (Alt+Q) to find it.', 'Chữ in đậm trong đề thường là tên lệnh. Gõ tên đó vào ô "Tell me" (Alt+Q) để tìm.');
    return `<div class="tp-coach"><b>🧭 ${TL('Explore', 'Tự khám phá')}</b>
      ${I.quotes.length ? `<button class="hbtn" data-a="co-find">🔍 ${TL('Find the text', 'Tìm đoạn cần sửa')}</button>` : ''}
      <button class="hbtn" data-a="co-hint">💡 ${TL('Hint', 'Gợi ý')}</button>
      ${I.cmds.length ? I.cmds.map((c, i) => `<button class="hbtn" data-a="co-show" data-k="${i}" ${lv < 1 ? 'hidden' : ''}>👉 ${escapeHtml(c.n)}</button>`).join('') : ''}
      <button class="hbtn" data-a="co-try">✅ ${TL('Check this task', 'Em làm đúng chưa?')}</button>
      <div class="tp-coach-msg" ${lv < 1 && !this.coachMsg ? 'hidden' : ''}>${this.coachMsg || (lv >= 1 ? (t.hint ? '💡 ' + t.hint + '<br>' : '') + (!t.hint ? I.tips.map((x) => '💡 ' + x + '<br>').join('') : '') + (I.cmds.length || (!t.hint && !I.tips.length) ? '🧭 ' + auto : '') + (I.cmds.length ? TL(' Still stuck? Click 👉 to see where it is.', ' Vẫn chưa thấy? Bấm 👉 để em xem lệnh nằm ở đâu.') : '') : '')}</div></div>`;
  }
  coach(a, btn, t) {
    const I = this.coachInfo(t); this.coachMsg = '';
    if (a === 'co-hint') { this.coachLv = { ...(this.coachLv || {}), [this.cur]: 1 }; this.hintsUsed = (this.hintsUsed || 0) + 1; return this.render(); }
    if (a === 'co-find') { // bước 1: chỉ đoạn chữ cần chọn
      const el = this.api && this.api.block && I.quotes.map((q) => this.api.block(q)).find(Boolean);
      if (!el) { this.coachMsg = TL('Scroll through the document to find the quoted text.', 'Em kéo xem tài liệu để tìm đoạn chữ trong dấu ngoặc kép nhé.'); return this.render(); }
      el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('coach-text'); setTimeout(() => el.classList.remove('coach-text'), 2600);
      this.coachMsg = TL('Here it is – select (highlight) this text first, then apply the command.', 'Đây rồi – bôi đen (chọn) đoạn này trước, rồi mới bấm lệnh.'); return this.render();
    }
    if (a === 'co-show') { // bậc cao nhất: mở đúng thẻ và nháy vòng quanh nút lệnh
      const c = I.cmds[+btn.dataset.k]; if (!c) return;
      const p = c.el.closest('.rpanel'), tab = p && $(`#tabs [data-tab="${p.id.slice(3)}"]`);
      if (tab && tab.hidden) { // thẻ ngữ cảnh (Picture Format, Table Design…) chỉ hiện khi đã chọn đối tượng
        const what = /pic/.test(p.id) ? TL('the picture', 'ảnh') : /vid|play/.test(p.id) ? TL('the video', 'video') : /tbl|table/.test(p.id) ? TL('a table cell', 'một ô trong bảng') : /shp|shape|draw/.test(p.id) ? TL('the shape', 'hình') : /chart/.test(p.id) ? TL('the chart', 'biểu đồ') : TL('the object', 'đối tượng');
        this.coachMsg = TL(`<b>${escapeHtml(c.n)}</b> is on the <b>${escapeHtml(tab.textContent)}</b> tab, which appears only after you click ${what}. Click ${what} first (insert it if it isn't there yet), then press 👉 again.`, `Lệnh <b>${escapeHtml(c.n)}</b> nằm ở thẻ <b>${escapeHtml(tab.textContent)}</b>. Thẻ này chỉ hiện ra khi em bấm chọn ${what}. Hãy bấm vào ${what} trước (chưa có thì chèn vào), rồi bấm 👉 lại nhé.`);
        return this.render();
      }
      if (tab) tab.click();
      document.querySelectorAll('.coach-ring').forEach((x) => x.classList.remove('coach-ring')); c.el.classList.add('coach-ring'); c.el.scrollIntoView({ block: 'nearest', inline: 'center' });
      const tip = document.createElement('div'); tip.className = 'coach-tip'; tip.textContent = TL('Click here: ', 'Bấm vào đây: ') + c.n; document.body.appendChild(tip);
      const r = c.el.getBoundingClientRect(); if (!r.width) { tip.remove(); c.el.classList.remove('coach-ring'); return; } tip.style.left = Math.max(8, Math.min(innerWidth - 220, r.left)) + 'px'; tip.style.top = r.bottom + 8 + 'px';
      const off = () => { c.el.classList.remove('coach-ring'); tip.remove(); }; setTimeout(off, 4000); c.el.addEventListener('click', off, { once: true });
      this.hintsUsed = (this.hintsUsed || 0) + 1; return;
    }
    if (a === 'co-try') { // tự kiểm tra 1 nhiệm vụ – không chấm điểm, không lưu
      let ok = false; try { ok = !!t.check(this.api); } catch { ok = false; }
      this.coachMsg = ok ? TL('✔ Correct! Move on to the next task.', '✔ Đúng rồi! Sang nhiệm vụ tiếp theo nhé.') : TL('✘ Not yet. Read the bold words again, or click 💡 Hint.', '✘ Chưa đúng. Đọc lại các chữ in đậm, hoặc bấm 💡 Gợi ý.');
      if (ok) this.marks[this.cur] = { ...(this.marks[this.cur] || {}), done: true }; return this.render();
    }
  }
  check() {
    const ex = this.lx(this.ex);
    this.results = ex.tasks.map((t) => { try { return !!t.check(this.api); } catch (err) { console.warn(err); return false; } });
    const score = this.results.filter(Boolean).length;
    Progress.record(this.app, ex.id, score, ex.tasks.length);
    this.render();
    const pct = Math.round(score / ex.tasks.length * 100), secs = Math.floor((Date.now() - this.t0) / 1000), X = typeof OfficeX !== 'undefined' ? OfficeX : null;
    // thử thách tốc độ: 1 sao = đúng hết; +1 dùng đủ phím tắt; +1 xong trong thời gian chuẩn
    const used = ex.tasks.map((t) => !t.keys || t.keys.every((k) => this.keys.has(k)));
    let stars = 0, extra = '';
    if (ex.speed) {
      const allKeys = used.every(Boolean), fast = secs <= ex.speed.par; stars = score === ex.tasks.length ? 1 + (allKeys ? 1 : 0) + (fast ? 1 : 0) : 0;
      const isNew = X && X.setStars(ex.id, stars);
      extra = `<div class="spd"><div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= stars ? 'on' : ''}">★</span>`).join('')}</div>
        <p>⏱ ${secs} giây / chuẩn ${ex.speed.par} giây ${fast ? '✅' : '❌'} · ⌨️ phím tắt ${used.filter(Boolean).length}/${ex.tasks.length} ${allKeys ? '✅' : '❌'}${isNew && stars ? ' · 🎉 Kỉ lục mới!' : ''}</p>
        ${allKeys ? '' : '<p style="font-size:13px">Chưa quen phím tắt? Luyện ở phòng <a href="../keys/keys.html">⚡ Phím tắt</a>.</p>'}</div>`;
    }
    if (X && score === ex.tasks.length && !this.exam) { // kỉ lục thời gian của em cho mọi dự án làm đúng hết – để biết mình nhanh lên bao nhiêu
      const old = X.setTime(ex.id, secs), best = X.bestTime(ex.id), mmss = (v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
      extra = `<div class="spd"><p>⏱ ${TL('Your time', 'Thời gian của em')}: <b>${mmss(secs)}</b> · ${TL('Your best', 'Kỉ lục của em')}: <b>${mmss(best)}</b>${old > 0 ? ` · 🎉 ${TL(`New record, ${old - secs}s faster!`, `Kỉ lục mới, nhanh hơn ${old - secs} giây!`)}` : old < 0 ? ` · ${TL('First full score!', 'Lần đầu làm đúng hết!')}` : ` · ${TL(`${secs - best}s slower than your best`, `chậm hơn kỉ lục ${secs - best} giây`)}`}</p>${ex.speed ? '' : `<p style="font-size:13px">${TL('Want ⭐⭐ for the Silver badge? Try a ⚡ Speed challenge project.', 'Muốn huy hiệu Bạc? Cần ⭐⭐ ở một dự án "⚡ Tốc độ" (xem ở Lộ trình Office).')}</p>`}</div>` + extra;
    }
    if (X) {
      X.submit({ testId: 'off-' + ex.id, testTitle: `${X.APPS[this.app]}: ${plainTxt(ex.title)}`, score: Math.round(score / ex.tasks.length * 1000), correct: score, total: ex.tasks.length, duration: secs, xp: Math.round(pct / 5), wrong: ex.tasks.filter((_, i) => !this.results[i]).map((t) => plainTxt(t.text)) });
      const got = X.reward(this.app, X.status(this.app, this.exercises).tier);
      if (got.length) extra += `<div class="newbadge">🎖 Huy hiệu mới: <b>${got.join(', ')}</b> – xem ở Lộ trình Office!</div>`;
    }
    modal(`<h3>${score === ex.tasks.length ? TL('🎉 Excellent work!', '🎉 Xuất sắc!') : TL('Project results', 'Kết quả dự án')}</h3>
      <p><b>${escapeHtml(ex.title)}</b>${Progress.student() ? ' — ' + escapeHtml(Progress.student()) : ''} · ${TL('Time', 'Thời gian')}: ${this.elapsed()}</p>
      <div style="font-size:30px;font-weight:700;color:${pct >= 80 ? '#107c10' : pct >= 50 ? '#b35c00' : '#c50f1f'}">${TL(`${score}/${ex.tasks.length} tasks correct`, `Đúng ${score}/${ex.tasks.length} nhiệm vụ`)} (${pct}%)</div>
      ${extra}<div style="margin-top:10px">${ex.tasks.map((t, i) => `<div style="padding:3px 0">${this.results[i] ? '✅' : '❌'} ${TL('Task', 'Nhiệm vụ')} ${i + 1}: ${t.text.replace(/<[^>]+>/g, '')}${ex.speed && t.keys ? (used[i] ? ' <small class="how k">⚡ phím tắt</small>' : ' <small class="how m">🖱 chuột</small>') : ''}</div>`).join('')}</div>`, [[TL('Close', 'Đóng'), 'primary']]);
  }
  // ---------- Thi thử MOS: 4 dự án ngẫu nhiên, 50 phút, không gợi ý, chấm khi nộp, điểm /1000 ----------
  startExam(n = 4, mins = 50) {
    const pool = this.exercises.filter((e) => !e.speed && !e.custom && !e.duan).sort(() => Math.random() - 0.5);
    this.exam = { list: pool.slice(0, Math.min(n, pool.length)), i: 0, got: [], t0: Date.now(), end: Date.now() + mins * 60e3 };
    clearInterval(this.examTm);
    this.examTm = setInterval(() => { const E = this.exam; if (!E) return clearInterval(this.examTm); const left = Math.max(0, Math.round((E.end - Date.now()) / 1000)), el = $('#xmLeft'); if (el) { el.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; el.classList.toggle('low', left < 300); } if (!left) this.examFinish(true); }, 1000);
    this.start(this.exam.list[0]);
  }
  examHead() {
    const E = this.exam, ex = this.lx(this.ex), last = E.i + 1 === E.list.length, h = this.pane.querySelector('.tp-head');
    h.innerHTML = `<span class="proj">🏆 Thi thử MOS · Dự án ${E.i + 1}/${E.list.length}</span><b>${escapeHtml(ex.title)}</b><span class="timer xm" title="Thời gian còn lại">⏳ <span id="xmLeft">--:--</span></span>
      <span style="font-size:12px;color:#605e5c">Không có gợi ý · chấm khi nộp</span><button class="hbtn submit" data-a="xnext">${last ? 'Nộp bài thi' : 'Dự án tiếp ▶'}</button>`;
  }
  examGrade() { const E = this.exam, ex = this.lx(this.ex); if (E.got[E.i]) return; E.got[E.i] = { title: ex.title, tasks: ex.tasks.map((t) => { let ok = false; try { ok = !!t.check(this.api); } catch {} return { ok, text: plainTxt(t.text) }; }) }; }
  examNext() { const E = this.exam; this.examGrade(); if (E.i + 1 < E.list.length) { E.i++; this.start(E.list[E.i]); } else this.examFinish(); }
  async examFinish(auto) {
    const E = this.exam; if (!E || E.done) return; E.done = true; clearInterval(this.examTm);
    this.examGrade();
    const all = E.got.filter(Boolean).flatMap((g) => g.tasks), total = E.list.reduce((s, e) => s + e.tasks.length, 0), ok = all.filter((t) => t.ok).length;
    const score = Math.round(ok / total * 1000), secs = Math.round((Date.now() - E.t0) / 1000), X = typeof OfficeX !== 'undefined' ? OfficeX : null, w = X ? X.who() : { name: '' };
    const prevBest = X ? X.mosBest(this.app) : 0;
    if (X) {
      X.addMos({ app: this.app, score, secs, at: Date.now(), name: w.name, cls: w.cls });
      X.submit({ testId: 'mos-' + this.app, testTitle: `Thi thử MOS – ${X.APPS[this.app]} (${E.list.length} dự án)`, score, correct: ok, total, duration: secs, xp: Math.round(score / 20), wrong: E.got.filter(Boolean).flatMap((g) => g.tasks.filter((t) => !t.ok).map((t) => `[${g.title}] ${t.text}`)) });
      try { window.THLXP && THLXP.award(this.app === 'ppt' ? 'powerpoint' : this.app, Math.round(score / 15), 'Thi thử MOS'); } catch {}
    }
    const got = X ? X.reward(this.app, X.status(this.app, this.exercises).tier) : [];
    this.exam = null; this.ex = null; this.pane.hidden = true;
    let board = '';
    try { const L = X ? X.mosList(this.app) : []; const best = new Map(); for (const r of L) { const k = (r.name || 'Khách') + '|' + (r.cls || ''); if (!best.has(k) || best.get(k).score < r.score) best.set(k, r); } board = [...best.values()].sort((a, b) => b.score - a.score || a.secs - b.secs).slice(0, 5).map((r, i) => `<li><b>${i + 1}.</b> ${escapeHtml(r.name || 'Khách')} <small>${escapeHtml(r.cls || '')}</small><span>${r.score}</span></li>`).join(''); } catch {}
    const pass = score >= (X ? X.PASS : 700);
    await modal(`<h3>${pass ? '🏆 ĐẠT' : '📋 Chưa đạt'} – Thi thử MOS ${X ? X.APPS[this.app] : ''}</h3>
      <p style="margin-top:-6px;color:#605e5c">${auto ? '⏰ Hết giờ – bài tự nộp. ' : ''}Thời gian: ${Math.floor(secs / 60)} phút ${secs % 60} giây · cần ${X ? X.PASS : 700}/1000 để đạt</p>
      <div style="font-size:40px;font-weight:700;color:${pass ? '#107c10' : '#c50f1f'}">${score}<small style="font-size:16px;color:#605e5c"> /1000</small>${score > prevBest && prevBest ? ' <small style="font-size:14px">🎉 kỉ lục mới</small>' : ''}</div>
      ${got.length ? `<div class="newbadge">🎖 Huy hiệu mới: <b>${got.join(', ')}</b></div>` : ''}
      <div class="xmres">${E.got.map((g) => g ? `<div><b>${escapeHtml(g.title)}</b> – ${g.tasks.filter((t) => t.ok).length}/${g.tasks.length}<div>${g.tasks.map((t) => `<div style="font-size:13px;padding:1px 0">${t.ok ? '✅' : '❌'} ${escapeHtml(t.text)}</div>`).join('')}</div></div>` : '').join('')}
        ${E.list.slice(E.got.length).map((e) => `<div><b>${escapeHtml(this.lx(e).title)}</b> – chưa làm (0/${e.tasks.length})</div>`).join('')}</div>
      ${board ? `<h4 style="margin:12px 0 4px">🏅 Bảng điểm trên máy này</h4><ol class="xmboard">${board}</ol>` : ''}`, [['Về Luyện tập', 'primary']]);
    this.onList && this.onList();
  }
}

// ---- Shared shortcuts ----
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDropdown(); const bs = $('#backstage'); if (bs) bs.remove(); } });
