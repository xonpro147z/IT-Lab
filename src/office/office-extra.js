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
