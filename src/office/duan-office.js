// Chế độ hướng dẫn từng bước cho 62 dự án Office và bản nháp tự lưu cho mọi tài liệu. Nạp trước *-pro.js (nơi bài được mở), sau office-path.js.
(() => {
  const T = TaskRunner.prototype, _start = T.start, _render = T.render, _free = T.free, D = window.Duan, A = () => Office.adapter, app = () => A() && A().app;
  let giu = '', kiem = null, demT = 0, luot = {};
  const kh = (ex) => (ex ? ex.id : 'tu-do-' + app()); // khoá bản nháp
  const nguyen = () => { try { return JSON.stringify(A().serialize()); } catch { return ''; } };
  // ---------- bản nháp: 4 giây xem một lần, đổi mới lưu ----------
  async function luu(self) {
    if (!A() || self.exam || self.dangDung) return; const s = nguyen(); if (!s || s === giu) return;
    const lan1 = giu === ''; giu = s; if (lan1) return; // lần đầu chỉ ghi nhận trạng thái gốc
    const ok = await D.Nhap.put(kh(self.ex), { doc: JSON.parse(s), marks: self.marks, cur: self.cur, giay: Math.floor((Date.now() - self.t0) / 1000) }), el = document.querySelector('.autosave span:last-child'); if (el) { el.textContent = ok ? 'Đã lưu nháp' : 'Chưa lưu được'; el.parentNode.title = ok ? 'Bài đang làm được cất trên máy này. Muốn giữ thành tệp, em dùng File > Save As.' : 'Máy không cho cất bản nháp. Em nhớ lưu bằng File > Save As.'; document.querySelector('.autosave .toggle')?.classList.toggle('on', ok); }
  }
  T.batLuu = function () { clearInterval(this.luuT); giu = ''; setTimeout(() => (giu = nguyen()), 400); this.luuT = setInterval(() => luu(this), 4000); if (!this.daNghe) { this.daNghe = 1; addEventListener('pagehide', () => luu(this)); document.addEventListener('visibilitychange', () => document.hidden && luu(this)); } };
  // ---------- mở bài ----------
  T.start = function (ex) {
    clearInterval(kiem); luot = {}; this.pane.classList.toggle('duan', !!ex.duan && !this.exam); goO(); _start.call(this, ex); if (this.exam) return; this.batLuu();
    setTimeout(() => this.moLai(ex), 0); // chờ các tệp Office khác nạp xong
  };
  T.free = function () { clearInterval(kiem); goO(); this.pane.classList.remove('duan'); _free.call(this); this.batLuu(); };
  T.moLai = async function (ex) {
    const n = this.boNhap ? null : await D.Nhap.get(kh(ex)); this.boNhap = false; if (this.ex !== ex) return;
    if (n && n.d && n.d.doc) { A().load(n.d.doc); A().setName(this.lx(ex).title); this.marks = n.d.marks || {}; this.cur = Math.min(n.d.cur || 0, ex.tasks.length - 1); this.t0 = Date.now() - (n.d.giay || 0) * 1000; giu = nguyen(); this.render(); toast('Đã mở lại bài em đang làm dở.', 'ok'); }
    else if (ex.duan) { const mau = this.dungMau(ex); this.render(); await D.moDau(ex, mau); }
    if (ex.duan) { kiem = setInterval(() => this.tuXem(), 900); this.render(); }
  };
  // ---------- sản phẩm mẫu: làm hết các bước trên tài liệu thật, chụp lại, rồi trả về tệp ban đầu ----------
  T.dungMau = function (ex) {
    this.dangDung = true; let h = '';
    try { for (const t of ex.tasks) { t.lam(this.api); if (this.app === 'excel') renderAll(); } if (this.app === 'ppt') renderAll(); h = MAU[this.app](); } catch (e) { console.warn('mẫu', ex.id, e); }
    this.load(ex); this.dangDung = false; giu = nguyen(); return h;
  };
  const MAU = {
    excel() { let R = 0, C = 0; for (const [a, o] of Object.entries(S.cells)) if (o.raw !== '') { const p = XL.parseAddr(a); R = Math.max(R, p.r); C = Math.max(C, p.c); } renderCharts(); let h = '<table class="xl">'; for (let r = 0; r <= R; r++) { if (grid.tBodies[0].rows[r].classList.contains('loc-an')) continue; h += '<tr>'; for (let c = 0; c <= C; c++) { const e = td(r, c); if (e.style.display === 'none') continue; h += `<td colspan="${e.colSpan}" style="${escapeHtml(e.style.cssText.replace(/overflow[^;]*;/, ''))}">${escapeHtml(e.textContent)}</td>`; } h += '</tr>'; } return h + '</table>' + $$('#charts canvas').map((c) => `<p><img src="${c.toDataURL()}" alt="Biểu đồ mẫu" style="max-width:380px"></p>`).join(''); },
    word() { const w = body.cloneNode(true); w.querySelectorAll('[contenteditable]').forEach((e) => e.removeAttribute('contenteditable')); return `<div class="giay page" style="column-count:${L.cols > 1 ? L.cols : 'auto'};background:${L.pageColor || '#fff'};${L.pageBorder ? 'border:' + L.pageBorder : ''}">${$('#hdr').innerText.trim() ? `<div style="color:#666">${escapeHtml($('#hdr').innerText)}</div>` : ''}<div class="body">${w.innerHTML}</div></div>`; },
    ppt() { return `<div class="trangs">${P.slides.map((s) => { return `<svg viewBox="0 0 960 540" role="img" aria-label="Trang mẫu"><foreignObject width="960" height="540">${slideDOM(s, { forShow: true }).outerHTML}</foreignObject></svg>`; /* SVG tự co theo khung ở mọi bản Chrome */ }).join('')}</div>`; },
  };
  // ---------- giao diện ----------
  T.render = function () {
    if (!this.ex || !this.ex.duan || this.exam) return _render.call(this); const ex = this.ex, t = ex.tasks[this.cur], n = ex.tasks.length, xong = ex.tasks.map((_, i) => !!(this.marks[i] || {}).done), het = xong.every(Boolean), lv = luot[this.cur] || 0, minh = this.pane.classList.contains('min');
    this.pane.innerHTML = `<div class="tp-head"><span class="proj">Dự án</span><b>${escapeHtml(ex.title)}</b><span class="timer">⏱ <span id="tpTimer">${this.elapsed()}</span></span><button class="hbtn" data-da="mau">Xem sản phẩm mẫu</button><button class="hbtn" data-da="lai">Làm lại từ đầu</button><button class="hbtn" data-da="min" aria-label="Thu nhỏ hoặc mở bảng hướng dẫn">${minh ? '▴' : '▾'}</button></div><div id="daK"></div>`;
    D.khung($('#daK'), { ten: `Bước ${this.cur + 1}: ${t.ten}`, viec: t.text, i: this.cur, xong, goi: t.goi.slice(0, lv), loi: this.loi ? escapeHtml(this.loi) : '', ok: this.dung || '', dang: this.dangByte,
      nut: [...(xong[this.cur] ? [[het ? 'nop' : 'tiep', het ? 'Hoàn thành dự án' : 'Bước tiếp theo', 'pri']] : [['kiem', 'Kiểm tra bước này', 'pri']]), ['goi', lv < t.goi.length ? 'Gợi ý' : 'Đã hết gợi ý', '', lv >= t.goi.length], ['mauB', 'Byte làm mẫu']] });
    this.pane.onclick = (e) => { const b = e.target.closest('[data-buoc]'), d = e.target.closest('[data-da]'); if (b) return this.sang(+b.dataset.buoc); if (d) this.bam(d.dataset.da); };
    this.chiO();
  };
  T.sang = function (i) { this.cur = i; this.loi = this.dung = this.dangByte = ''; goO(); this.render(); this.luuTien(); };
  T.luuTien = function () { const x = this.ex.tasks.filter((_, i) => (this.marks[i] || {}).done).length; D.ghi(this.ex.id, { ten: this.ex.title, app: this.app, s: this.cur, x, n: this.ex.tasks.length, h: this.hintsUsed || 0, g: Math.floor((Date.now() - this.t0) / 1000) }); };
  T.bam = async function (k) {
    const t = this.ex.tasks[this.cur];
    if (k === 'min') { this.pane.classList.toggle('min'); return this.render(); }
    if (k === 'tiep') { const i = this.ex.tasks.findIndex((_, j) => j > this.cur && !(this.marks[j] || {}).done); return this.sang(i < 0 ? this.ex.tasks.findIndex((_, j) => !(this.marks[j] || {}).done) : i); }
    if (k === 'nop') return this.hoanThanh();
    if (k === 'goi') { luot[this.cur] = (luot[this.cur] || 0) + 1; this.hintsUsed = (this.hintsUsed || 0) + 1; this.dangByte = 'giang'; return this.render(); }
    if (k === 'kiem') { chot(this.app); const v = this.vi(t); if (v === true) return this.dungRoi(); this.loi = v; this.dung = this.dangByte = ''; return this.render(); }
    if (k === 'mauB') return this.lamMau(t);
    if (k === 'lai') { if ((await D.hop('<h2>Làm lại từ đầu?</h2><p>Bài em đang làm trong dự án này sẽ bị xoá.</p>', [['Giữ bài của em', 'pri'], ['Làm lại']])) === 1) { await D.Nhap.del(kh(this.ex)); this.boNhap = true; this.start(this.ex); } return; }
    if (k === 'mau') { const s = JSON.parse(nguyen()), h = this.dungMau(this.ex); this.dangDung = true; A().load(s); A().setName(this.ex.title); this.dangDung = false; giu = nguyen(); this.render(); return D.hop(`<h2>Sản phẩm mẫu</h2><p>Bài của em không cần giống hệt, chỉ cần đủ các phần.</p><div class="da-mau">${h}</div>`); }
  };
  T.vi = function (t) { try { return t.why(this.api); } catch (e) { console.warn(e); return 'Chưa kiểm tra được bước này. Em xem lại phần vừa làm nhé.'; } };
  // tự nhận ra khi em làm đúng; ở Excel còn báo ngay khi vừa nhập sai ô cần làm
  T.tuXem = function () {
    if (!this.ex || this.dangDung || document.querySelector('.modal-bg, .da-hop[open], .dropdown')) return; const el = $('#tpTimer'); if (el) el.textContent = this.elapsed();
    if ((this.marks[this.cur] || {}).done || (this.app === 'excel' && editing)) return; const t = this.ex.tasks[this.cur], v = this.vi(t); if (v === true) return this.dungRoi();
    if (this.app === 'excel' && t.o[0][0] === 'ct') { const o = this.api.raw(t.o[0][1].split(':')[0]); if (o !== '' && o !== this.oCu) { this.oCu = o; if (!/còn trống/.test(v)) { this.loi = v; this.dung = ''; this.render(); } } }
  };
  const KHEN = ['Đúng rồi!', 'Chuẩn luôn!', 'Em làm được rồi!', 'Gọn gàng lắm!'];
  T.dungRoi = function () { this.marks[this.cur] = { ...(this.marks[this.cur] || {}), done: true }; this.loi = ''; this.dangByte = ''; this.dung = KHEN[this.cur % KHEN.length] + (this.ex.tasks.every((_, i) => (this.marks[i] || {}).done) ? ' Em đã xong mọi bước.' : ''); goO(); this.render(); this.luuTien(); luu(this); };
  T.hoanThanh = async function () {
    chot(this.app); const sai = this.ex.tasks.map((t) => this.vi(t)), i = sai.findIndex((v) => v !== true);
    if (i >= 0) { this.marks[i] = { ...(this.marks[i] || {}), done: false }; this.cur = i; this.dung = ''; this.loi = 'Bước này trước đó đã đúng, nhưng giờ có chỗ thay đổi. ' + sai[i]; return this.render(); }
    const n = this.ex.tasks.length, moi = D.xong(this.ex.id), giay = Math.floor((Date.now() - this.t0) / 1000); Progress.record(this.app, this.ex.id, n, n); this.luuTien(); D.ghi(this.ex.id, { ten: this.ex.title, app: this.app }); await luu(this);
    if (typeof OfficeX !== 'undefined') OfficeX.submit({ testId: 'off-' + this.ex.id, testTitle: `Dự án ${OfficeX.APPS[this.app]}: ${this.ex.title}`, score: 1000, correct: n, total: n, duration: giay, xp: 20, wrong: [] });
    const r = await D.hop(`<div class="da-mo"><div><h2>${moi ? 'Em đã hoàn thành dự án!' : 'Dự án vẫn đúng hết các bước'}</h2><p>${escapeHtml(this.ex.title)}, làm trong ${Math.max(1, Math.round(giay / 60))} phút.</p><p>Em vừa luyện: ${this.ex.skills.map(escapeHtml).join(', ')}.</p><p>Sản phẩm đã nằm trong Góc của em. Bây giờ em có thể thay số liệu, đổi màu, thêm phần của riêng mình.</p></div><div data-byte="mung"></div></div>`, [['Tự làm thêm'], ['Lưu thành tệp'], ['Chọn dự án khác', 'pri']]);
    if (r === 1) Office.saveAs(); if (r === 2) location.href = D.kho() + '#' + this.app;
  };
  const chot = (a) => { if (a === 'excel' && editing) commitEdit(); if (a === 'ppt') commitText(); };
  // ---------- chỉ chỗ và làm mẫu ----------
  const goO = () => document.querySelectorAll('.da-o, .da-go').forEach((x) => x.remove());
  T.chiO = function () { // Excel: khoanh ô cần làm; Word: tô đoạn cần sửa
    goO(); if ((this.marks[this.cur] || {}).done) return; const [k, x] = this.ex.tasks[this.cur].o[0];
    if (this.app === 'excel' && ['ct', 'gt', 'dd', 'dk', 'kt'].includes(k)) { const [p, q] = x.split(':').map((s) => XL.parseAddr(s)), a = cellRect(p.r, p.c), b = q ? cellRect(q.r, q.c) : a, d = document.createElement('div'); d.className = 'da-o'; Object.assign(d.style, { left: a.x - 2 + 'px', top: a.y - 2 + 'px', width: b.x + b.w - a.x + 1 + 'px', height: b.y + b.h - a.y + 1 + 'px' }); d.innerHTML = '<svg viewBox="0 0 46 40" aria-hidden="true"><path d="M44 20H10M22 6L6 20l16 14" fill="none" stroke="#e07b00" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; inner.append(d); }
  };
  T.lamMau = async function (t) {
    const [k, x, f] = t.o[0]; this.hintsUsed = (this.hintsUsed || 0) + 1;
    if (this.app === 'excel' && k === 'ct') { // gõ mẫu từng chữ ở bong bóng cạnh ô, không điền hộ em
      goO(); this.chiO(); const p = XL.parseAddr(x.split(':')[0]), r = cellRect(p.r, p.c), b = document.createElement('div'); b.className = 'da-go'; b.style.left = r.x + 'px'; b.style.top = r.y + r.h + 10 + 'px'; b.innerHTML = `<small>Byte gõ mẫu cho ô ${x.split(':')[0]}</small><span></span><i></i>`; inner.append(b); select(p.r, p.c); b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      for (let i = 1; i <= f.length && b.isConnected; i++) { b.children[1].textContent = f.slice(0, i); await new Promise((z) => setTimeout(z, 110)); } if (!b.isConnected) return;
      b.children[0].textContent = x.includes(':') ? 'Rồi nhấn Enter và kéo góc ô xuống. Đến lượt em!' : 'Rồi nhấn Enter. Đến lượt em!'; b.children[2].remove(); return setTimeout(() => b.remove(), 9000);
    }
    const I = this.coachInfo({ text: t.text + ' ' + t.goi.join(' ') + ' ' + (LENH[k] ? LENH[k](t.o[0]) : ''), hint: '' }), P = t.o.map((o) => o[1]).filter((s) => typeof s === 'string');
    if (this.app === 'word' && this.api.block) { const el = P.map((q) => this.api.block(q)).find(Boolean); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('coach-text'); setTimeout(() => el.classList.remove('coach-text'), 3500); } }
    if (I.cmds.length) this.coach('co-show', { dataset: { k: '0' } }, { text: t.text + ' ' + t.goi.join(' ') + ' ' + (LENH[k] ? LENH[k](t.o[0]) : ''), hint: '' }); else { luot[this.cur] = t.goi.length; this.dangByte = 'giang'; this.render(); }
  };
  // tên nút trên ribbon ứng với từng loại việc, để Byte chỉ đúng nút khi đề không nêu tên
  const LENH = { kc: ([, , v]) => ({ d: 'Bold', n: 'Italic', c: 'Font Size', m: 'Font Color', p: 'Font' })[v[0]] || 'Bold', can: ([, , v]) => ({ center: 'Center', right: 'Align Right', justify: 'Justify' })[v], bangW: () => 'Table', nenb: () => 'Shading', anh: () => 'Pictures', ap: () => 'Pictures', hinh: () => 'Shapes', hp: () => 'Shapes', wa: () => 'WordArt', ds: () => 'Bullets', st: () => 'New Slide', lk: () => 'Link to Slide', bd: () => 'Insert Column Chart', loc: () => 'Filter', kt: () => 'Data Validation', pv: () => 'PivotTable', dk: () => 'Conditional Formatting', mucluc: () => 'Table of Contents', dautrang: () => 'Header', sotrang: () => 'Page Number', nen: () => 'Format Background', chieu: () => 'From Beginning', sx: () => 'Sort Z to A' };
  // ---------- tài liệu tự do: hỏi khôi phục bản nháp ----------
  addEventListener('load', async () => {
    if (Office.MODE === 'practice' || new URLSearchParams(location.search).get('open')) return; const n = await D.Nhap.get(kh(null)); runner.batLuu(); if (!n || !n.d || !n.d.doc) return;
    const b = document.createElement('div'); b.className = 'nhap-bao'; b.setAttribute('role', 'status'); b.innerHTML = `<span>Có bản nháp chưa lưu lúc ${new Date(n.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}.</span><button>Mở lại</button><button>Bỏ qua</button>`; document.body.append(b);
    const [mo, bo] = b.querySelectorAll('button'); mo.onclick = () => { Office.closeBackstage(); A().load(n.d.doc); b.remove(); }; bo.onclick = () => b.remove();
  });
  document.head.insertAdjacentHTML('beforeend', '<style>.nhap-bao{position:fixed;right:18px;bottom:36px;z-index:3000;background:#14213d;color:#fff;padding:12px 16px;border-radius:12px;display:flex;gap:10px;align-items:center;font:14px "Segoe UI",sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.35)}.nhap-bao button{border:0;border-radius:8px;padding:7px 12px;font:600 13.5px "Segoe UI",sans-serif;cursor:pointer}.nhap-bao button:nth-of-type(1){background:#ffc53d}.autosave .toggle.on{background:#9fd89f}</style>');
})();
