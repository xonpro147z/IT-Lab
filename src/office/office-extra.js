// Tính năng Office bổ sung (1.76): Word › Mailings (trộn thư), PowerPoint › View › Slide Master,
// Excel: phím tắt Ctrl+1, Ctrl+Shift+%, Ctrl+Shift+$.
(() => {
  if (typeof runner === 'undefined') return;
  const msg = (t) => toast(t, 'info', 2600);

  // ================= WORD: MAIL MERGE =================
  if (runner.app === 'word') {
    const LISTS = {
      KhenThuong_7A1: { cols: ['HoTen', 'Lop', 'DanhHieu'], rows: [['Nguyễn Hoàng Anh', '7A1', 'Học sinh Giỏi'], ['Trần Bảo Ngọc', '7A1', 'Học sinh Giỏi'], ['Lê Đức Thịnh', '7A1', 'Học sinh Khá'], ['Phạm Thu Trang', '7A1', 'Học sinh Giỏi'], ['Vũ Minh Quân', '7A1', 'Học sinh Khá']] },
      MoiHop_PhuHuynh: { cols: ['PhuHuynh', 'HocSinh', 'Lop'], rows: [['Ông Nguyễn Văn Hùng', 'Nguyễn Gia Bảo', '6A3'], ['Bà Trần Thị Mai', 'Lê Minh Châu', '6A3'], ['Ông Phạm Quốc Toàn', 'Phạm Khánh Linh', '6A3']] },
    };
    const reset = () => (window.MM = { list: null, preview: false, previewed: false, merged: false, rec: 0, tpl: '' });
    reset();
    const ld = runner.load; runner.load = (ex) => { reset(); ld(ex); body.classList.remove('mmhl'); };
    PRO.addTab('mail', 'Mailings', [
      PRO.grp('Start Mail Merge', PRO.big('mmStart', '📨', 'Start Mail<br>Merge', 'Start Mail Merge', true) + PRO.big('mmSel', '👥', 'Select<br>Recipients', 'Select Recipients', true) + PRO.big('mmEdit', '📝', 'Edit<br>Recipient List', 'Edit Recipient List')),
      PRO.grp('Write &amp; Insert Fields', PRO.big('mmHl', '🖍️', 'Highlight<br>Merge Fields', 'Highlight Merge Fields') + PRO.big('mmIns', '➕', 'Insert Merge<br>Field', 'Insert Merge Field', true)),
      PRO.grp('Preview Results', PRO.big('mmPrev', '👁️', 'Preview<br>Results', 'Preview Results') + '<div class="mmnav"><button class="rb" id="mmBack" title="Previous Record">◀</button><input id="mmNo" value="1" readonly><button class="rb" id="mmFwd" title="Next Record">▶</button></div>'),
      PRO.grp('Finish', PRO.big('mmFin', '✅', 'Finish &amp;<br>Merge', 'Finish & Merge', true)),
    ].join(''), { before: 'review' });
    const fields = () => [...body.querySelectorAll('.mfield')];
    const need = () => { if (!MM.list) { msg('Hãy chọn danh sách người nhận trước: Select Recipients.'); return false; } return true; };
    const draw = () => {
      const row = MM.list && MM.list.rows[MM.rec];
      fields().forEach((f) => { const k = MM.list ? MM.list.cols.indexOf(f.dataset.f) : -1; f.textContent = MM.preview && row && k >= 0 ? row[k] : `«${f.dataset.f}»`; });
      $('#mmNo').value = MM.rec + 1; $('#mmPrev').classList.toggle('on', MM.preview);
    };
    const useList = (name, L) => { MM.list = { name, ...L }; MM.rec = 0; draw(); msg(`Đã chọn danh sách "${name}" (${L.rows.length} người nhận).`); };
    $('#mmStart').onclick = () => dropdown($('#mmStart'), ['Letters', 'E-mail Messages', 'Envelopes', 'Labels', 'Normal Word Document'].map((x) => `<div class="it" data-v="${x}">${x}</div>`).join(''), (v) => msg(v === 'Normal Word Document' ? 'Đã tắt trộn thư.' : `Kiểu trộn thư: ${v}`));
    $('#mmSel').onclick = () => dropdown($('#mmSel'), '<div class="it" data-v="new">Type a New List…</div><div class="it" data-v="old">Use an Existing List…</div><div class="it" style="opacity:.45">Choose from Outlook Contacts…</div>', async (v) => {
      if (v === 'old') {
        const r = await modal(`<h3>Select Data Source</h3><p style="color:#605e5c;margin-top:-6px">Documents › Danh sách</p><select class="fdsel" size="3" style="width:100%">${Object.keys(LISTS).map((k, i) => `<option ${i ? '' : 'selected'} value="${k}">📗 ${k}.xlsx</option>`).join('')}</select>`, [['Cancel'], ['Open', 'primary']]);
        if (r.i === 1 && LISTS[r.v[0]]) useList(r.v[0], LISTS[r.v[0]]);
      } else if (v === 'new') {
        const r = await modal('<h3>New Address List</h3><p style="font-size:13px;color:#605e5c">Dòng đầu là tên cột, các dòng sau là dữ liệu; ngăn cách bằng dấu chấm phẩy (;)</p><textarea rows="7" style="width:100%">HoTen;Lop\nNguyễn Văn A;7A1\nTrần Thị B;7A1</textarea>', [['Cancel'], ['OK', 'primary']]);
        if (r.i !== 1) return;
        const lines = String(r.v[0] || '').split('\n').map((l) => l.split(';').map((x) => x.trim())).filter((l) => l.some(Boolean));
        const cols = (lines.shift() || []).map((c) => c.replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 20)).filter(Boolean);
        if (!cols.length || !lines.length) return msg('Danh sách trống.');
        useList('Danh sách mới', { cols, rows: lines.slice(0, 50) });
      }
    });
    $('#mmEdit').onclick = () => { if (!need()) return; modal(`<h3>Mail Merge Recipients – ${escapeHtml(MM.list.name)}</h3><table class="mmtbl"><tr>${MM.list.cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr>${MM.list.rows.map((r) => `<tr>${r.map((x) => `<td>${escapeHtml(x)}</td>`).join('')}</tr>`).join('')}</table>`, [['OK', 'primary']]); };
    $('#mmIns').onclick = () => { if (!need()) return; dropdown($('#mmIns'), MM.list.cols.map((c) => `<div class="it" data-v="${escapeHtml(c)}">${escapeHtml(c)}</div>`).join(''), (f) => {
      // chèn bằng Range (insertHTML của Chrome hay đẩy khối không sửa được ra ngoài đoạn văn)
      restoreSel(); const sel = getSelection(); if (!sel.rangeCount || !body.contains(sel.anchorNode)) return msg('Bấm vào chỗ cần chèn trong văn bản trước.');
      const r = sel.getRangeAt(0), sp = document.createElement('span'), gap = document.createTextNode('\u00a0');
      sp.className = 'mfield'; sp.contentEditable = 'false'; sp.dataset.f = f; sp.textContent = `«${f}»`;
      r.deleteContents(); r.insertNode(gap); r.insertNode(sp); r.setStartAfter(gap); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); saveSel(); changed(); draw();
    }); };
    $('#mmHl').onclick = () => { body.classList.toggle('mmhl'); $('#mmHl').classList.toggle('on', body.classList.contains('mmhl')); };
    $('#mmPrev').onclick = () => { if (!need()) return; if (!fields().length) return msg('Chưa có trường trộn nào – dùng Insert Merge Field.'); MM.preview = !MM.preview; if (MM.preview) MM.previewed = true; draw(); };
    const step = (d) => { if (!MM.list) return; MM.rec = (MM.rec + d + MM.list.rows.length) % MM.list.rows.length; if (!MM.preview) { MM.preview = true; MM.previewed = true; } draw(); };
    $('#mmBack').onclick = () => step(-1); $('#mmFwd').onclick = () => step(1);
    $('#mmFin').onclick = () => dropdown($('#mmFin'), '<div class="it" data-v="doc">Edit Individual Documents…</div><div class="it" data-v="print">Print Documents…</div><div class="it" data-v="mail">Send E-mail Messages…</div>', async (v) => {
      if (!need()) return; if (!fields().length) return msg('Chưa có trường trộn nào – dùng Insert Merge Field.');
      if (v !== 'doc') return msg(v === 'print' ? 'Máy in ảo: hãy dùng Edit Individual Documents để xem các bản đã trộn.' : 'Phòng máy không gửi email thật – dùng Edit Individual Documents.');
      const r = await modal('<h3>Merge to New Document</h3><label><input type="radio" name="mmr" checked> All</label>', [['Cancel'], ['OK', 'primary']]); if (r.i !== 1) return;
      MM.preview = false; draw(); MM.tpl = body.innerHTML;
      const out = MM.list.rows.map((row) => { const d = document.createElement('div'); d.innerHTML = MM.tpl; d.querySelectorAll('.mfield').forEach((f) => { const k = MM.list.cols.indexOf(f.dataset.f); f.replaceWith(document.createTextNode(k >= 0 ? row[k] || '' : '')); }); return d.innerHTML; });
      body.innerHTML = out.join(PAGEBREAK); MM.merged = true; changed();
      msg(`Đã tạo ${out.length} bản – mỗi người nhận một trang.`);
    });
  }

  // ================= POWERPOINT: VIEW › SLIDE MASTER =================
  if (runner.app === 'ppt') {
    PRO.addTab('view', 'View', PRO.grp('Presentation Views', PRO.big('vNormal', '🖥️', 'Normal', 'Normal')) + PRO.grp('Master Views', PRO.big('vMaster', '🧩', 'Slide<br>Master', 'Slide Master')));
    $('#tabs [data-tab="show"]').after($('#tabs [data-tab="view"]')); // đúng thứ tự tab như PowerPoint
    const FONTS = ['(Giữ nguyên)', 'Calibri', 'Arial', 'Cambria', 'Times New Roman', 'Segoe UI', 'Arial Black', 'Georgia'];
    const SW = ['#000000', '#ffffff', '#c00000', '#ff0000', '#ffc000', '#00b050', '#0070c0', '#002060', '#7030a0'];
    const openMaster = () => {
      const M = P.master || {};
      const p = PRO.pane('masterPane', '🧩 Slide Master', `<div class="mstr"><p class="mnote">Thay đổi ở đây áp dụng cho <b>tất cả</b> slide (như sửa slide cái trong PowerPoint).</p>
        <label>Phông chữ tiêu đề<select id="mfF">${FONTS.map((f, i) => `<option value="${i ? f : ''}" ${M.titleFont === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
        <label>Màu chữ tiêu đề</label><div class="msw">${SW.map((c) => `<button data-c="${c}" style="background:${c}" class="${M.titleColor === c ? 'on' : ''}" title="${c}"></button>`).join('')}<input type="color" id="mfC" value="${M.titleColor || '#000000'}" title="More Colors…"></div>
        <label>Cỡ chữ nội dung<select id="mfB"><option value="">(Giữ nguyên)</option>${[18, 20, 24, 28, 32].map((n) => `<option ${M.bodySize === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" id="mfOn" ${M.footer ? 'checked' : ''}> Footer (chân trang)</label><input id="mfT" placeholder="Nội dung chân trang" value="${escapeHtml(M.footer || '')}">
        <div class="mbtn"><button class="btn primary" id="mfApply">Apply to All</button><button class="btn" id="mfClose">Close Master View</button></div></div>`, { width: 290 });
      let color = M.titleColor || '';
      p.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { color = b.dataset.c; p.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); }));
      p.querySelector('#mfC').oninput = (e) => { color = e.target.value; p.querySelectorAll('[data-c]').forEach((x) => x.classList.remove('on')); };
      p.querySelector('#mfT').oninput = () => (p.querySelector('#mfOn').checked = !!p.querySelector('#mfT').value.trim());
      const apply = () => {
        const font = p.querySelector('#mfF').value, size = +p.querySelector('#mfB').value || 0, foot = p.querySelector('#mfOn').checked ? p.querySelector('#mfT').value.trim().slice(0, 80) : '';
        snap();
        for (const s of P.slides) {
          s.els = s.els.filter((e) => !e.mf);
          for (const e of s.els) { if (e.ph === 'title') { if (font) e.st.font = font; if (color) e.st.color = color; } if (size && (e.ph === 'body' || e.ph === 'body2')) e.st.fontSize = size; }
          if (foot) s.els.push({ id: nid(), type: 'text', mf: 1, x: 60, y: 498, w: 840, h: 32, html: escapeHtml(foot), st: { fontSize: 14, align: 'center', color: '#7f7f7f' }, anim: null });
        }
        P.master = { titleFont: font, titleColor: color, bodySize: size, footer: foot };
        renderAll(); msg('Đã áp dụng Slide Master cho mọi slide.');
      };
      p.querySelector('#mfApply').onclick = apply;
      p.querySelector('#mfClose').onclick = () => { apply(); PRO.closePane('masterPane'); };
    };
    $('#vMaster').onclick = openMaster;
    $('#vNormal').onclick = () => PRO.closePane('masterPane');
  }


  // ================= WORD: Text Effects + Multilevel List =================
  if (runner.app === 'word') {
    const FX = [['Xanh', 'color:#2f5597'], ['Viền', 'color:#fff;-webkit-text-stroke:1px #4472c4'], ['Bóng', 'color:#404040;text-shadow:2px 2px 3px rgba(0,0,0,.45)'], ['Phát sáng', 'color:#7f6000;text-shadow:0 0 6px #ffd54f,0 0 3px #ffd54f'],
      ['Cam', 'color:#c55a11;text-shadow:1px 1px 0 #f4b183'], ['Vàng', 'color:#bf9000;text-shadow:1px 1px 2px rgba(0,0,0,.35)'], ['Xanh lá', 'color:#548235;-webkit-text-stroke:.5px #375623'], ['Đen viền', 'color:#000;-webkit-text-stroke:.6px #fff;text-shadow:1px 1px 0 #000']];
    $('#btnEffects').onclick = () => dropdown($('#btnEffects'), `<div class="tfxg">${FX.map(([n, st], i) => `<div class="it" data-v="${i}" title="${n}" style="${st}">A</div>`).join('')}</div><div class="it" data-v="clear">Clear Text Effects</div>`, (v) => {
      restoreSel(); const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed || !body.contains(sel.anchorNode)) return msg('Bôi đen chữ trước khi chọn hiệu ứng.');
      const rg = sel.getRangeAt(0);
      if (v === 'clear') { body.querySelectorAll('span.tfx').forEach((sp) => { if (rg.intersectsNode(sp)) sp.replaceWith(...sp.childNodes); }); changed(); return; }
      const sp = document.createElement('span'); sp.className = 'tfx'; sp.style.cssText = FX[+v][1];
      try { rg.surroundContents(sp); } catch { sp.appendChild(rg.extractContents()); rg.insertNode(sp); }
      changed();
    });
    $('#btnMulti').onclick = () => dropdown($('#btnMulti'), '<div class="it" data-v="ml">1. › a. › i.</div><div class="it" data-v="mlp">1) 2) 3)</div><div class="it" data-v="mlb">• › ○ › ■</div><div class="it" data-v="none">None</div>', (v) => {
      restoreSel(); const n = getSelection().anchorNode; const cur = n && (n.nodeType === 1 ? n : n.parentElement).closest('ol,ul');
      if (v === 'none') { if (cur) exec(cur.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); return; }
      const tag = v === 'mlb' ? 'UL' : 'OL';
      if (!cur || cur.tagName !== tag) exec(tag === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
      const m = getSelection().anchorNode; let L = m && (m.nodeType === 1 ? m : m.parentElement).closest('ol,ul'); while (L && L.parentElement && L.parentElement.closest('ol,ul') && body.contains(L.parentElement)) L = L.parentElement.closest('ol,ul');
      if (L) { L.classList.remove('ml', 'mlp', 'mlb'); L.classList.add(v); changed(); msg('Bấm Increase Indent (hoặc Tab) để xuống cấp con.'); }
    });
  }

  // ================= POWERPOINT: Clipboard, Reset, Section, Font, Paragraph, Drawing, Editing =================
  if (runner.app === 'ppt') {
    let clip = null, painter = null;
    const sel = () => selId && findEl(selId);
    const copyEl = (cut) => { const o = sel(); if (!o) return msg('Chọn một đối tượng trước.'); clip = JSON.parse(JSON.stringify(o)); if (cut) { snap(); slide().els = slide().els.filter((e) => e.id !== o.id); selId = null; renderAll(); } };
    const pasteEl = () => { if (!clip) return msg('Chưa có gì để dán.'); snap(); const n = { ...JSON.parse(JSON.stringify(clip)), id: nid(), x: clip.x + 20, y: clip.y + 20 }; delete n.ph; slide().els.push(n); clip = n; selId = n.id; renderAll(); };
    $('#btnPCut').onclick = () => (editId ? document.execCommand('cut') : copyEl(true));
    $('#btnPCopy').onclick = () => (editId ? document.execCommand('copy') : copyEl(false));
    $('#btnPPaste').onclick = async () => { if (editId) { restoreSel(); if (!document.execCommand('paste')) { try { document.execCommand('insertText', false, await navigator.clipboard.readText()); } catch { msg('Dùng Ctrl+V để dán chữ.'); } } return; } pasteEl(); };
    document.addEventListener('keydown', (e) => {
      if (editId || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      const k = e.key.toLowerCase(); if (k === 'c' && selId) { copyEl(false); e.preventDefault(); } else if (k === 'x' && selId) { copyEl(true); e.preventDefault(); } else if (k === 'v' && clip) { pasteEl(); e.preventDefault(); }
    }, true);
    $('#btnPPainter').onclick = () => { const o = sel(); if (!o) return msg('Chọn đối tượng có định dạng muốn chép trước.'); painter = JSON.parse(JSON.stringify(o.st || {})); $('#btnPPainter').classList.add('on'); msg('Bấm vào đối tượng cần dán định dạng.'); };
    const sel0 = window.selectEl; window.selectEl = (id, edit) => { sel0(id, edit); if (painter && id) { const o = findEl(id); if (o) { snap(); o.st = { ...o.st, ...painter }; painter = null; $('#btnPPainter').classList.remove('on'); renderAll(); } } };
    $('#btnPReset').onclick = () => { const s = slide(), f = makeSlide(s.layout, {}); snap(); for (const e of s.els) { const d = e.ph && f.els.find((x) => x.ph === e.ph); if (d) Object.assign(e, { x: d.x, y: d.y, w: d.w, h: d.h, st: { ...d.st } }); } renderAll(); msg('Đã đặt lại vị trí và định dạng các khung chữ theo bố cục.'); };
    const th0 = window.renderThumbs; window.renderThumbs = () => { th0(); P.slides.forEach((s, i) => { if (!s.section) return; const t = $(`#thumbs .thumb[data-i="${i}"]`); if (t) t.insertAdjacentHTML('beforebegin', `<div class="thsec">▾ ${escapeHtml(s.section)}</div>`); }); };
    $('#btnPSection').onclick = () => dropdown($('#btnPSection'), '<div class="it" data-v="add">Add Section</div><div class="it" data-v="ren">Rename Section</div><div class="it" data-v="del">Remove All Sections</div>', async (v) => {
      if (v === 'del') { snap(); P.slides.forEach((s) => delete s.section); return renderAll(); }
      const r = await modal(`<h3>${v === 'add' ? 'Add' : 'Rename'} Section</h3><input class="rs" style="width:100%;height:30px" value="${v === 'add' ? 'Untitled Section' : escapeHtml(slide().section || '')}">`, [['Cancel'], [v === 'add' ? 'Add' : 'Rename', 'primary']]);
      if (r.i === 1 && r.v[0]) { snap(); slide().section = String(r.v[0]).slice(0, 40); renderAll(); }
    });
    $('#btnPClear').onclick = () => withTarget((o) => { for (const k of ['bold', 'italic', 'underline', 'strike', 'shadow', 'ls', 'color', 'font']) delete o.st[k]; o.html = (o.html || '').replace(/<\/?(b|strong|i|em|u|s|strike|font)\b[^>]*>/gi, '').replace(/ style="[^"]*"/gi, ''); }, () => document.execCommand('removeFormat'));
    $('#btnCharSp').onclick = () => dropdown($('#btnCharSp'), [[-3, 'Very Tight'], [-1.5, 'Tight'], [0, 'Normal'], [3, 'Loose'], [6, 'Very Loose']].map(([v, t]) => `<div class="it" data-v="${v}">${t}</div>`).join(''), (v) => withTarget((o) => { o.st.ls = +v || undefined; }));
    const CASE = { sentence: (t) => t.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()), lower: (t) => t.toLowerCase(), upper: (t) => t.toUpperCase(), cap: (t) => t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()), toggle: (t) => [...t].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('') };
    $('#btnPCase').onclick = () => dropdown($('#btnPCase'), '<div class="it" data-v="sentence">Sentence case.</div><div class="it" data-v="lower">lowercase</div><div class="it" data-v="upper">UPPERCASE</div><div class="it" data-v="cap">Capitalize Each Word</div><div class="it" data-v="toggle">tOGGLE cASE</div>', (v) => withTarget((o) => { const d = document.createElement('div'); d.innerHTML = o.html || ''; const w = document.createTreeWalker(d, 4); let n; while ((n = w.nextNode())) n.data = CASE[v](n.data); o.html = d.innerHTML; }, () => document.execCommand('insertText', false, CASE[v](getSelection().toString()))));
    const pick = (id, items, key) => ($(id).onclick = () => dropdown($(id), items.map(([v, t]) => `<div class="it" data-v="${v}">${t}</div>`).join(''), (v) => withTarget((o) => { o.st[key] = isNaN(+v) || v === '' ? v || undefined : +v; })));
    pick('#btnTextDir', [['', 'Horizontal'], ['vert', 'Rotate all text 90°'], ['r270', 'Rotate all text 270°'], ['stack', 'Stacked']], 'dir');
    pick('#btnCols', [[1, 'One Column'], [2, 'Two Columns'], [3, 'Three Columns']], 'cols');
    pick('#btnAlignText', [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']], 'va');
    pick('#btnShEffects', [['shadow', 'Shadow'], ['glow', 'Glow'], ['soft', 'Soft Edges'], ['bevel', 'Bevel'], ['', 'No Effect']], 'fx');
    const QS = [['#4472c4', '#2f528f', '#fff'], ['#ed7d31', '#ae5a21', '#fff'], ['#a5a5a5', '#787878', '#fff'], ['#ffc000', '#bc8c00', '#000'], ['#5b9bd5', '#41719c', '#fff'], ['#70ad47', '#507e32', '#fff'], ['#ffffff', '#4472c4', '#4472c4'], ['#262626', '#000000', '#fff']];
    $('#btnQuick').onclick = () => dropdown($('#btnQuick'), `<div class="qsg">${QS.map(([f, s, c], i) => `<div class="it" data-v="${i}" style="background:${f};border:2px solid ${s};color:${c}">Abc</div>`).join('')}</div>`, (v) => withTarget((o) => { const [f, s, c] = QS[+v]; if (o.type === 'shape') Object.assign(o.st, { fill: f, stroke: s, color: c }); else Object.assign(o.st, { bgFill: f, stroke: s, color: c }); }));
    const allText = () => P.slides.flatMap((s, i) => s.els.filter((e) => e.html).map((e) => ({ s, i, e })));
    $('#btnPFind').onclick = async () => {
      const r = await modal('<h3>Find</h3><input class="rs" style="width:100%;height:30px" placeholder="Find what">', [['Close'], ['Find Next', 'primary']]); const q = String(r.v[0] || '').trim().toLowerCase(); if (r.i !== 1 || !q) return;
      const hits = allText().filter(({ e }) => e.html.replace(/<[^>]+>/g, '').toLowerCase().includes(q)); if (!hits.length) return msg('Không tìm thấy "' + q + '".');
      const h = hits.find((x) => x.i > cur || (x.i === cur && x.e.id !== selId)) || hits[0]; goSlide(h.i); selectEl(h.e.id); msg(`Tìm thấy ${hits.length} chỗ.`);
    };
    const replaceAll = async () => {
      const r = await modal('<h3>Replace</h3><label style="font-size:13px">Find what:<input class="rs" style="width:100%;height:28px"></label><label style="font-size:13px">Replace with:<input class="rs" style="width:100%;height:28px"></label>', [['Close'], ['Replace All', 'primary']]);
      const a = String(r.v[0] || ''), b = String(r.v[1] || ''); if (r.i !== 1 || !a) return; commitText(); snap(); let n = 0;
      for (const { e } of allText()) { const d = document.createElement('div'); d.innerHTML = e.html; const w = document.createTreeWalker(d, 4); let t; while ((t = w.nextNode())) { const parts = t.data.split(a); if (parts.length > 1) { n += parts.length - 1; t.data = parts.join(b); } } e.html = d.innerHTML; }
      renderAll(); msg(`Đã thay ${n} chỗ.`);
    };
    $('#btnPReplace').onclick = () => dropdown($('#btnPReplace'), '<div class="it" data-v="r">Replace…</div><div class="it" data-v="f">Replace Fonts…</div>', async (v) => {
      if (v === 'r') return replaceAll();
      const fonts = [...new Set(P.slides.flatMap((s) => s.els.map((e) => (e.st && e.st.font) || '(Theme font)')))];
      const r = await modal(`<h3>Replace Font</h3><label style="font-size:13px">Replace:<select class="rs" style="width:100%">${fonts.map((f) => `<option>${escapeHtml(f)}</option>`).join('')}</select></label><label style="font-size:13px">With:<select class="rs" style="width:100%">${[...$('#fontName').options].map((o) => `<option>${o.value}</option>`).join('')}</select></label>`, [['Close'], ['Replace', 'primary']]);
      if (r.i !== 1) return; snap(); for (const s of P.slides) for (const e of s.els) if (((e.st && e.st.font) || '(Theme font)') === r.v[0]) e.st.font = r.v[1]; renderAll();
    });
    $('#btnPSelect').onclick = () => dropdown($('#btnPSelect'), '<div class="it" data-v="pane">Selection Pane…</div>', () => {
      const name = (e) => (e.ph ? { title: 'Title', subtitle: 'Subtitle', body: 'Content Placeholder', body2: 'Content Placeholder 2' }[e.ph] || 'Placeholder' : e.type === 'image' ? 'Picture' : e.type === 'shape' ? 'Shape' : 'TextBox');
      const p = PRO.pane('selPane', 'Selection', `<div class="selpane">${slide().els.slice().reverse().map((e, i) => `<div class="it" data-id="${e.id}"><span>${name(e)} ${slide().els.length - i}</span><small>${escapeHtml((e.html || '').replace(/<[^>]+>/g, '').slice(0, 18))}</small></div>`).join('')}</div>`, { width: 240 });
      p.querySelectorAll('[data-id]').forEach((x) => (x.onclick = () => selectEl(x.dataset.id)));
    });
  }

  // ================= EXCEL: phím tắt định dạng =================
  if (runner.app === 'excel') {
    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || editing) return;
      const click = (sel) => { const b = $(sel); if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } };
      if (!e.shiftKey && (e.key === '1' || e.code === 'Digit1')) click('#btnFormatCells');
      else if (e.shiftKey && (e.key === '%' || e.code === 'Digit5')) click('[data-nf="percent"]');
      else if (e.shiftKey && (e.key === '$' || e.code === 'Digit4')) click('[data-nf="accounting"]');
    }, true);
  }
})();
