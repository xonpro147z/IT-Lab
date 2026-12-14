// Cho giao diện giống Office thật hơn – dùng chung Word / Excel / PowerPoint, chỉ "gọi hộ" các nút ribbon sẵn có (không đổi cách chấm bài):
//  • ScreenTip: rê chuột lên nút ribbon → thẻ mô tả kiểu Office (tên lệnh, phím tắt, giải thích ngắn)
//  • KeyTips: bấm phím Alt → hiện chữ cái trên tab và nút; gõ chữ để dùng lệnh không cần chuột (Alt, H, 1 = in đậm…)
//  • Thanh công cụ mini khi bôi đen chữ (Word, PowerPoint)
//  • Menu chuột phải (Cut/Copy/Paste, Font…, Link…, Comment; Excel: chèn/xoá/xoá nội dung/sắp xếp)
//  • Hộp thoại Font (nút mở rộng góc nhóm Font, hoặc Ctrl+D) – Word & PowerPoint
(() => {
  const app = /excel/i.test(document.title) || document.querySelector('#grid,#sheet') ? 'excel' : /powerpoint/i.test(document.title) || document.querySelector('#thumbs') ? 'ppt' : 'word';
  const Q = (s, r = document) => r.querySelector(s), QA = (s, r = document) => [...r.querySelectorAll(s)];
  const H = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tipOf = (el) => el.dataset.tip || el.getAttribute('title') || '';
  const btn = (prefix) => QA('#ribbon button, #ribbon select, #ribbon [title]').find((b) => tipOf(b).toLowerCase().startsWith(prefix.toLowerCase()));
  const press = (prefix) => { const b = btn(prefix); if (b) { b.click(); return true; } return false; };

  // ---------------- ScreenTip ----------------
  const DESC = {
    'Paste': 'Thêm nội dung từ khay nhớ tạm vào tài liệu.', 'Cut': 'Xoá phần đã chọn và đưa vào khay nhớ tạm để dán chỗ khác.', 'Copy': 'Sao chép phần đã chọn vào khay nhớ tạm.',
    'Format Painter': 'Chép định dạng của một chỗ để áp cho chỗ khác. Bấm đúp để dùng nhiều lần.',
    'Font': 'Chọn phông chữ mới cho chữ.', 'Font Size': 'Đổi cỡ chữ.', 'Increase Font Size': 'Tăng cỡ chữ một chút.', 'Decrease Font Size': 'Giảm cỡ chữ một chút.',
    'Bold': 'Làm chữ đậm.', 'Italic': 'Làm chữ nghiêng.', 'Underline': 'Gạch chân chữ.', 'Strikethrough': 'Gạch ngang giữa chữ.', 'Subscript': 'Chữ nhỏ dưới dòng (H₂O).', 'Superscript': 'Chữ nhỏ trên dòng (x²).',
    'Clear All Formatting': 'Bỏ mọi định dạng, chỉ giữ chữ thường.', 'Text Highlight Color': 'Tô nền chữ như bút dạ quang.', 'Font Color': 'Đổi màu chữ.', 'Change Case': 'Đổi chữ HOA, thường, Viết Hoa Đầu Từ…',
    'Bullets': 'Tạo danh sách gạch đầu dòng.', 'Numbering': 'Tạo danh sách đánh số.', 'Decrease Indent': 'Đưa đoạn văn sát lề hơn.', 'Increase Indent': 'Đẩy đoạn văn thụt vào trong.',
    'Align Left': 'Căn thẳng lề trái.', 'Center': 'Căn giữa.', 'Align Right': 'Căn thẳng lề phải.', 'Justify': 'Căn đều hai bên lề.', 'Line and Paragraph Spacing': 'Chọn khoảng cách giữa các dòng và đoạn.',
    'Find': 'Tìm chữ trong tài liệu.', 'Replace': 'Tìm và thay thế chữ.', 'Select All': 'Chọn toàn bộ.', 'Table': 'Chèn bảng.', 'Pictures': 'Chèn ảnh.', 'Shapes': 'Chèn hình vẽ có sẵn.',
    'Link': 'Tạo liên kết tới trang web hoặc vị trí khác.', 'New Comment': 'Thêm ghi chú bên lề.', 'Header': 'Nội dung lặp lại ở đầu mỗi trang.', 'Footer': 'Nội dung lặp lại ở cuối mỗi trang.', 'Page Number': 'Đánh số trang.',
    'Margins': 'Đổi lề trang.', 'Orientation': 'Trang dọc hoặc ngang.', 'Columns': 'Chia văn bản thành nhiều cột.', 'Breaks': 'Ngắt trang, ngắt cột, ngắt phần.', 'Table of Contents': 'Tạo mục lục tự động từ các Heading.',
    'Wrap Text': 'Xuống dòng trong ô để hiện đủ chữ.', 'Merge & Center': 'Gộp các ô đã chọn thành một và căn giữa.', 'AutoSum': 'Tính tổng nhanh các ô bên trên hoặc bên trái (Alt+=).', 'Sort & Filter': 'Sắp xếp hoặc lọc dữ liệu.',
    'Conditional Formatting': 'Tô màu ô tự động theo điều kiện.', 'Format as Table': 'Biến vùng dữ liệu thành bảng có định dạng sẵn.', 'Insert': 'Chèn ô, hàng, cột hoặc trang tính.', 'Delete': 'Xoá ô, hàng, cột hoặc trang tính.',
    'New Slide': 'Thêm trang chiếu mới.', 'Layout': 'Đổi bố cục trang chiếu.', 'Duplicate': 'Nhân đôi trang chiếu.', 'Shape Fill': 'Màu nền của hình.', 'Shape Outline': 'Màu viền của hình.',
  };
  let tipEl = null, tipT = 0;
  const hideTip = () => { clearTimeout(tipT); if (tipEl) tipEl.remove(); tipEl = null; };
  document.addEventListener('mouseover', (e) => {
    const b = e.target.closest('#ribbon [title], #ribbon [data-tip], #titlebar [title], .mini-tb [data-tip]'); if (!b || b.contains(e.relatedTarget)) return;
    if (b.title) { b.dataset.tip = b.title; b.removeAttribute('title'); } // bỏ tooltip mặc định của trình duyệt
    const t = b.dataset.tip; if (!t) return; hideTip();
    tipT = setTimeout(() => {
      const m = t.match(/^(.*?)\s*\(([^)]*(?:Ctrl|Alt|Shift|F\d)[^)]*)\)\s*$/), name = m ? m[1] : t, key = m ? m[2] : '';
      tipEl = document.createElement('div'); tipEl.className = 'stip';
      tipEl.innerHTML = `<b>${H(name)}${key ? ` <span>(${H(key)})</span>` : ''}</b>${DESC[name] ? `<p>${H(DESC[name])}</p>` : ''}`;
      document.body.appendChild(tipEl); const r = b.getBoundingClientRect();
      tipEl.style.left = Math.max(6, Math.min(r.left, innerWidth - tipEl.offsetWidth - 6)) + 'px'; tipEl.style.top = Math.min(r.bottom + 6, innerHeight - tipEl.offsetHeight - 6) + 'px';
    }, 550);
  });
  document.addEventListener('mouseout', (e) => { const b = e.target.closest('[data-tip]'); if (b && !b.contains(e.relatedTarget)) hideTip(); });
  document.addEventListener('mousedown', hideTip, true);

  // ---------------- KeyTips (phím Alt) ----------------
  const TABK = { File: 'F', Home: 'H', Insert: 'N', Design: 'G', Layout: 'P', 'Page Layout': 'P', References: 'S', Review: 'R', View: 'W', Formulas: 'M', Data: 'A', Transitions: 'K', Animations: 'A', 'Slide Show': 'S', Draw: 'JI', Help: 'Y' };
  const CMDK = { 'Paste': 'V', 'Cut': 'X', 'Copy': 'C', 'Format Painter': 'FP', 'Font': 'FF', 'Font Size': 'FS', 'Increase Font Size': 'FG', 'Decrease Font Size': 'FK', 'Bold': '1', 'Italic': '2', 'Underline': '3', 'Strikethrough': '4', 'Subscript': '5', 'Superscript': '6',
    'Text Highlight Color': 'I', 'Font Color': 'FC', 'Clear All Formatting': 'E', 'Bullets': 'U', 'Numbering': 'N', 'Decrease Indent': 'AO', 'Increase Indent': 'AI', 'Align Left': 'AL', 'Center': 'AC', 'Align Right': 'AR', 'Justify': 'AJ',
    'Find': 'FD', 'Replace': 'R', 'Wrap Text': 'W', 'Merge & Center': 'M', 'AutoSum': 'US', 'Sort & Filter': 'S', 'New Slide': 'I', 'Table': 'T', 'Pictures': 'P', 'Shapes': 'SH', 'Link': 'K' };
  let kt = null; // { level: 'tabs' | 'cmds', map: Map(key → el), buf }
  const clearKT = () => { QA('.ktip').forEach((x) => x.remove()); kt = null; };
  const label = (el) => (tipOf(el) || el.textContent || '').replace(/\s*\(.*\)\s*$/, '').trim();
  function showKT(level) {
    QA('.ktip').forEach((x) => x.remove());
    const els = level === 'tabs' ? QA('#tabs > button').filter((b) => !b.hidden && b.offsetWidth) : QA('.rpanel.on button, .rpanel.on select').filter((b) => b.offsetWidth && !b.closest('.dropdown'));
    const map = new Map(), used = new Set();
    for (const el of els) { const k = (level === 'tabs' ? TABK[el.textContent.trim()] : CMDK[label(el)]); if (k && !used.has(k)) { map.set(k, el); used.add(k); } }
    const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let i = 0;
    for (const el of els) { if ([...map.values()].includes(el)) continue; let k; do { k = level === 'tabs' ? AZ[i % 26] + (i >= 26 ? AZ[Math.floor(i / 26)] : '') : 'Y' + AZ[i % 26] + (i >= 26 ? Math.floor(i / 26) : ''); i++; } while (used.has(k) || [...used].some((u) => u.startsWith(k) || k.startsWith(u))); map.set(k, el); used.add(k); }
    for (const [k, el] of map) { const r = el.getBoundingClientRect(), d = document.createElement('span'); d.className = 'ktip'; d.textContent = k; d.style.left = r.left + r.width / 2 + 'px'; d.style.top = (level === 'tabs' ? r.bottom - 4 : r.bottom - 6) + 'px'; document.body.appendChild(d); }
    kt = { level, map, buf: '' };
  }
  let altAlone = false;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Alt') { altAlone = !e.repeat; return; }
    altAlone = false;
    if (!kt) return;
    if (e.key === 'Escape') { e.preventDefault(); kt.level === 'cmds' ? showKT('tabs') : clearKT(); return; }
    if (e.key.length !== 1) return;
    e.preventDefault(); e.stopPropagation();
    kt.buf += e.key.toUpperCase();
    const hit = kt.map.get(kt.buf);
    if (hit) {
      if (kt.level === 'tabs') { hit.click(); if (hit.classList.contains('file')) clearKT(); else setTimeout(() => showKT('cmds'), 30); }
      else { clearKT(); if (hit.tagName === 'SELECT') { hit.focus(); try { hit.showPicker(); } catch {} } else hit.click(); }
      return;
    }
    if (![...kt.map.keys()].some((k) => k.startsWith(kt.buf))) kt.buf = '';
    QA('.ktip').forEach((d) => d.classList.toggle('dim', !!kt.buf && !d.textContent.startsWith(kt.buf)));
  }, true);
  document.addEventListener('keyup', (e) => { if (e.key === 'Alt' && altAlone) { e.preventDefault(); kt ? clearKT() : showKT('tabs'); } altAlone = false; }, true);
  document.addEventListener('mousedown', () => kt && clearKT(), true);
  addEventListener('resize', () => kt && clearKT());

  // ---------------- Hộp thoại Font (Word, PowerPoint) ----------------
  const editable = () => { const s = getSelection(); return s.rangeCount && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest('[contenteditable="true"]'); };
  async function fontDialog() {
    if (app === 'excel' || typeof modal !== 'function') return; const m = Q('.mini-tb'); if (m) m.hidden = true;
    const s = getSelection(), rng = s.rangeCount ? s.getRangeAt(0).cloneRange() : null, ed = editable();
    const fn = Q('#fontName'), fz = Q('#fontSize'), on = (c) => { try { return document.queryCommandState(c); } catch { return false; } };
    const fonts = fn ? [...fn.options].map((o) => o.value) : ['Calibri'], sizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 60, 72];
    const cur = { f: fn ? fn.value : 'Calibri', z: fz ? fz.value : '11', b: on('bold'), i: on('italic'), u: on('underline'), st: on('strikeThrough'), sup: on('superscript'), sub: on('subscript') };
    const style = cur.b && cur.i ? 'Bold Italic' : cur.b ? 'Bold' : cur.i ? 'Italic' : 'Regular';
    const r = await modal(`<h3>Font</h3><div class="fdlg"><div class="tabs"><b>Font</b><span>Advanced</span></div>
      <div class="fd-row"><label>Font:<select id="fdF">${fonts.map((f) => `<option ${f === cur.f ? 'selected' : ''} style="font-family:'${H(f)}'">${H(f)}</option>`).join('')}</select></label>
        <label>Font style:<select id="fdS">${['Regular', 'Italic', 'Bold', 'Bold Italic'].map((x) => `<option ${x === style ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label>Size:<select id="fdZ">${sizes.map((x) => `<option ${String(x) === String(cur.z) ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
      <div class="fd-row"><label>Font color:<input type="color" id="fdC" value="#000000"></label><label>Underline style:<select id="fdU"><option ${cur.u ? '' : 'selected'}>(none)</option><option ${cur.u ? 'selected' : ''}>Words only</option></select></label></div>
      <fieldset><legend>Effects</legend><label><input type="checkbox" id="fdSt" ${cur.st ? 'checked' : ''}> Strikethrough</label><label><input type="checkbox" id="fdSup" ${cur.sup ? 'checked' : ''}> Superscript</label><label><input type="checkbox" id="fdSub" ${cur.sub ? 'checked' : ''}> Subscript</label></fieldset>
      <fieldset><legend>Preview</legend><div class="fd-prev" id="fdP">${H((rng && rng.toString().slice(0, 40)) || cur.f)}</div></fieldset></div>`, [['Cancel'], ['OK', 'primary']]);
    if (r.i !== 1 || !rng) return;
    const [f, st, z, color, u, strike, sup, sub] = r.v;
    if (ed) ed.focus(); s.removeAllRanges(); s.addRange(rng);
    const set = (el, v) => { if (el && el.value !== String(v)) { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); } };
    set(fn, f); set(fz, z);
    const want = { bold: /Bold/.test(st), italic: /Italic/.test(st), underline: u !== '(none)', strikeThrough: strike, superscript: sup, subscript: sub };
    const T = { bold: 'Bold', italic: 'Italic', underline: 'Underline', strikeThrough: 'Strikethrough', superscript: 'Superscript', subscript: 'Subscript' };
    for (const [c, w] of Object.entries(want)) if (on(c) !== w) { s.removeAllRanges(); s.addRange(rng); press(T[c]) || document.execCommand(c); }
    if (color && color !== '#000000') { s.removeAllRanges(); s.addRange(rng); document.execCommand('foreColor', false, color); }
  }
  const wireLaunch = () => QA('.grp').forEach((g) => { const l = g.querySelector('.glabel'), x = g.querySelector('.glabel .launch'); if (l && x && /^\s*Font\s*$/.test(l.firstChild ? l.firstChild.textContent : '') && !x.onclick) { x.onclick = fontDialog; x.dataset.tip = 'Font (Ctrl+D)'; } });
  wireLaunch(); setTimeout(wireLaunch, 800);
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'd' && app !== 'excel' && editable()) { e.preventDefault(); fontDialog(); } });

  // ---------------- Thanh công cụ mini khi bôi đen (Word, PowerPoint) ----------------
  if (app !== 'excel') {
    const mt = document.createElement('div'); mt.className = 'mini-tb'; mt.hidden = true;
    const B = [['Bold', '<b>B</b>'], ['Italic', '<i>I</i>'], ['Underline', '<u>U</u>'], ['Text Highlight Color', '<span style="background:#ffeb3b;padding:0 3px">ab</span>'], ['Font Color', '<span style="border-bottom:3px solid #e53935">A</span>'], ['Bullets', '•≡'], ['Numbering', '1≡'], ['Increase Font Size', 'A<sup>+</sup>'], ['Decrease Font Size', 'A<sup>−</sup>']];
    mt.innerHTML = B.filter(([t]) => btn(t)).map(([t, h]) => `<button data-p="${t}" data-tip="${H(tipOf(btn(t)))}">${h}</button>`).join('');
    document.body.appendChild(mt);
    mt.addEventListener('mousedown', (e) => e.preventDefault());
    mt.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) press(b.dataset.p); });
    let hideT = 0;
    document.addEventListener('mouseup', (e) => {
      if (e.target.closest('.mini-tb')) return;
      setTimeout(() => {
        const s = getSelection(); if (!s.rangeCount || s.isCollapsed || !editable() || e.button !== 0) { mt.hidden = true; return; }
        const r = s.getRangeAt(0).getBoundingClientRect(); if (!r.width) return;
        mt.hidden = false; mt.style.left = Math.max(6, Math.min(r.left, innerWidth - mt.offsetWidth - 6)) + 'px'; mt.style.top = Math.max(6, r.top - mt.offsetHeight - 10) + 'px';
        mt.style.opacity = 1; clearTimeout(hideT);
      }, 10);
    });
    document.addEventListener('mousemove', (e) => { if (mt.hidden) return; const r = mt.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); mt.style.opacity = d < 30 ? 1 : d > 160 ? 0 : 1 - (d - 30) / 130; if (d > 220) mt.hidden = true; }); // mờ dần khi chuột đi xa – như Office
    document.addEventListener('keydown', () => { mt.hidden = true; });
    document.addEventListener('contextmenu', () => { mt.hidden = true; }, true);
  }

  // ---------------- Menu chuột phải ----------------
  if (typeof PRO !== 'undefined' && PRO.ctxMenu) document.addEventListener('contextmenu', (e) => {
    const inText = app !== 'excel' && e.target.closest('[contenteditable="true"]'), inCell = app === 'excel' && e.target.closest('#grid td, #grid .cell, #sheet td, .cells td, .grid td');
    if (!inText && !inCell) return;
    e.preventDefault();
    const it = (t, v, ic, p) => ({ t, v, ic, dis: !btn(p || t) && !['font', 'copy', 'cut'].includes(v) });
    const items = inText
      ? [it('Cut', 'cut', '✂️'), it('Copy', 'copy', '📄'), it('Paste', 'paste', '📋'), '-', it('Font…', 'font', '𝐀', 'Bold'), it('Link…', 'link', '🔗', 'Link'), it('New Comment', 'comment', '💬', 'New Comment')]
      : [it('Cut', 'cut', '✂️'), it('Copy', 'copy', '📄'), it('Paste', 'paste', '📋'), '-', it('Insert…', 'ins', '➕', 'Insert'), it('Delete…', 'del', '➖', 'Delete'), it('Clear Contents', 'clr', '🧹', 'Clear'), '-', it('Sort', 'sort', '↕️', 'Sort & Filter'), it('Format Cells…', 'fmt', '🔧', 'Format')];
    PRO.ctxMenu(e.clientX, e.clientY, items, (v) => {
      const P = { cut: () => press('Cut') || document.execCommand('cut'), copy: () => press('Copy') || document.execCommand('copy'), paste: () => press('Paste'), font: fontDialog, link: () => press('Link'), comment: () => press('New Comment'),
        ins: () => press('Insert'), del: () => press('Delete'), clr: () => press('Clear'), sort: () => press('Sort & Filter'), fmt: () => press('Format') };
      (P[v] || (() => {}))();
    });
  });
})();
