// 62 dự án Office có hướng dẫn từng bước. Mỗi bước ghi bằng các "việc" (o): cùng một việc vừa dùng để CHẤM, vừa dùng để DỰNG sản phẩm mẫu và kiểm thử.
// Chấm trả về true, hoặc một câu nói rõ chỗ chưa đúng (em biết sửa gì, không chỉ "chưa đúng").
const DuAn = (() => {
  const run = (L, a) => { for (const [k, ...x] of L) { const v = LUAT[k].ok(a, ...x); if (v !== true) return v || 'Chưa đúng, em xem lại nhé.'; } return true; };
  const chuan = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  // ---------- EXCEL ----------
  const o1 = (rg) => rg.split(':')[0], pa = (x) => XL.parseAddr(x), ERR = { '#DIV/0!': 'đang chia cho 0 hoặc ô trống', '#NAME?': 'gõ sai tên hàm hoặc quên dấu nháy kép ở chữ', '#VALUE!': 'đang tính trên ô chứa chữ', '#REF!': 'trỏ tới ô không còn', '#N/A': 'không tìm thấy giá trị cần tra' };
  const tinh = (a, f) => XL.evaluate(XL.parse(f.slice(1)), { get: (r, c) => a.val(XL.addr(r, c)) });
  const FMT = { so: ['number', 'int', 'accounting', 'currency'], phantram: ['percent'], ngay: ['date'] };
  const bang = (x, y) => (typeof x === 'number' && typeof y === 'number' ? Math.abs(x - y) < 0.01 : chuan(x) === chuan(y));
  let M = {}; // nội dung thật cho sản phẩm mẫu của dự án đang dựng (MAU_ND ở cuối tệp)
  const tranh = (k) => { const L = typeof SAMPLE_IMAGES === 'undefined' ? [] : SAMPLE_IMAGES; return (L.find((x) => x.key === k) || L[0] || { url: '' }).url; }, SAC = ['#2f6fd0', '#e2604a', '#1f8f7f', '#c77700', '#7a4fd0'];
  const oHinh = (a, s, i, n, html) => { const w = Math.min(230, (840 - (n - 1) * 24) / n), x0 = (960 - n * w - (n - 1) * 24) / 2; a.P.slides[s - 1].els.push({ id: 'sh' + s + i + Math.random(), type: 'shape', shape: 'round', x: x0 + i * (w + 24), y: 396, w, h: 92, html, st: { fill: SAC[i % 5], stroke: 'transparent', color: '#ffffff', fontSize: 24, bold: true }, anim: null }); };
  const lamO = (a, rg, f) => { for (const x of a.range(rg)) f(x, a.S.cells[x] || (a.S.cells[x] = { raw: '', s: {} })); };
  const LUAT = {
    // công thức: [vùng, công thức của ô đầu, tên hàm phải dùng]
    ct: {
      ok(a, rg, f, ham) {
        const g = pa(o1(rg));
        for (const x of a.range(rg)) {
          const p = pa(x), raw = a.raw(x), v = a.val(x);
          if (raw === '') return a.range(rg).length > 1 && x !== o1(rg) ? `Ô ${x} còn trống. Em kéo chấm vuông ở góc ô ${o1(rg)} xuống để chép công thức.` : `Ô ${x} còn trống.`;
          if (raw[0] !== '=' || !/[A-Z]\$?\d/i.test(raw)) { const m = tinh(a, XL.shift(f, p.r - g.r, p.c - g.c)); return bang(v, m) ? `Kết quả ở ${x} đúng rồi, nhưng đang gõ sẵn số. Khi dữ liệu đổi, ô này có tự tính lại không? Hãy dùng công thức bắt đầu bằng dấu =.` : `Ô ${x} cần một công thức bắt đầu bằng dấu = và có tên ô.`; }
          if (XL.isErr(v)) return `Ô ${x} báo ${v.code}: ${ERR[v.code] || 'công thức có chỗ sai'}.`;
          if (ham && !a.formula(x).includes(ham + '(')) return `Bước này luyện hàm ${ham}. Ô ${x} chưa dùng hàm đó.`;
          let m; const cu = a.S.cells[x].raw; try { m = tinh(a, XL.shift(f, p.r - g.r, p.c - g.c)); } catch { m = undefined; } if (a.S.cells[x].raw !== cu) a.S.cells[x].raw = cu;
          if (!bang(v, m)) return `Ô ${x} đang ra ${typeof v === 'number' ? v.toLocaleString('vi-VN') : '"' + v + '"'}, chưa đúng. Bấm vào ô đó và xem công thức có chọn đúng ô không.`;
        } return true;
      }, lam(a, rg, f) { const g = pa(o1(rg)); lamO(a, rg, (x, c) => { const p = pa(x); c.raw = XL.shift(f, p.r - g.r, p.c - g.c); }); },
    },
    gt: { ok: (a, x, v) => bang(a.val(x), v) || `Ô ${x} cần ghi ${v}.`, lam: (a, x, v) => lamO(a, x, (_, c) => (c.raw = String(v))) },
    dd: { // định dạng: b đậm, nen có tô màu, giua căn giữa, mau đổi màu chữ, vien kẻ đủ bốn cạnh, so kiểu số
      ok(a, rg, k) { const T = { b: ['chưa in đậm', (s) => s.b], nen: ['chưa tô màu nền', (s) => s.fill && !/^#?fff(fff)?$/i.test(s.fill)], giua: ['chưa căn giữa', (s) => s.al === 'center'], mau: ['chưa đổi màu chữ', (s) => s.color], vien: ['chưa kẻ đủ khung', (s) => s.bt && s.bb && s.bl && s.br], so: ['chưa có dấu phân cách hàng nghìn', (s) => FMT.so.includes(s.fmt)], phantram: ['chưa hiện dạng phần trăm', (s) => s.fmt === 'percent'], to: ['chưa tăng cỡ chữ', (s) => s.size >= 14] }; for (const x of a.range(rg)) for (const q of k.split(' ')) if (!T[q][1](a.style(x))) return `Ô ${x} ${T[q][0]}.`; return true; },
      lam(a, rg, k) { const V = { b: { b: 1 }, nen: { fill: '#ffe3a3' }, giua: { al: 'center' }, mau: { color: '#c00000' }, vien: { bt: 1, bb: 1, bl: 1, br: 1 }, so: { fmt: 'number', dec: 0 }, phantram: { fmt: 'percent' }, to: { size: 16 } }; lamO(a, rg, (_, c) => k.split(' ').forEach((q) => Object.assign(c.s, V[q]))); },
    },
    gop: { ok: (a, rg) => a.merged(rg) || `Vùng ${rg} chưa gộp thành một ô.`, lam: (a, rg) => { const [p, q] = rg.split(':').map(pa); a.S.merges.push({ r1: p.r, c1: p.c, r2: q.r, c2: q.c }); } },
    bd: { ok: (a, loai) => { const c = a.S.charts; return !c.length ? 'Trang tính chưa có biểu đồ nào.' : !loai || c.some((x) => x.type === loai) || 'Loại biểu đồ chưa đúng.'; }, lam: (a, loai, rg) => { const [p, q] = rg.split(':').map(pa); a.S.charts.push({ type: loai || 'column', r1: p.r, c1: p.c, r2: q.r, c2: q.c, x: 420, y: 40, w: 400, h: 240, title: 'Biểu đồ', legend: true }); } },
    tenbd: { ok: (a) => a.S.charts.some((c) => c.title && !/^chart title$/i.test(c.title)) || 'Biểu đồ chưa có tên riêng.', lam: (a) => a.S.charts.forEach((c) => (c.title = M.bd || 'Biểu đồ của em')) },
    sx: { ok: (a, rg, giam) => { const v = a.range(rg).map((x) => a.val(x)); for (let i = 1; i < v.length; i++) { const d = typeof v[i] === 'number' ? v[i] - v[i - 1] : String(v[i]).localeCompare(String(v[i - 1]), 'vi'); if (giam ? d > 0 : d < 0) return `Vùng ${rg} chưa xếp ${giam ? 'từ lớn tới nhỏ' : 'từ nhỏ tới lớn'}.`; } return true; },
      lam: (a, rg, giam, vung) => { const [p, q] = vung.split(':').map(pa), k = pa(o1(rg)).c, H = []; for (let r = p.r; r <= q.r; r++) H.push({ r, k: a.val(XL.addr(r, k)), o: Array.from({ length: q.c - p.c + 1 }, (_, i) => a.S.cells[XL.addr(r, p.c + i)]) }); H.sort((x, y) => (typeof x.k === 'number' ? x.k - y.k : String(x.k).localeCompare(String(y.k), 'vi')) * (giam ? -1 : 1)); H.forEach((h, i) => h.o.forEach((o, j) => { const t = XL.addr(p.r + i, p.c + j); if (!o) delete a.S.cells[t]; else a.S.cells[t] = { raw: o.raw[0] === '=' ? XL.shift(o.raw, p.r + i - h.r, 0) : o.raw, s: o.s }; })); } },
    dk: { ok: (a, rg) => { const [p, q] = rg.split(':').map(pa); return a.S.cond.some((k) => k.r1 <= p.r && k.r2 >= q.r && k.c1 <= p.c && k.c2 >= q.c) || `Vùng ${rg} chưa có Conditional Formatting.`; }, lam: (a, rg, op, v) => { const [p, q] = rg.split(':').map(pa); a.S.cond.push({ r1: p.r, c1: p.c, r2: q.r, c2: q.c, op, v1: v, fill: '#ffc7ce', color: '#9c0006' }); } },
    loc: { ok: (a, cot, giu) => { const f = a.S.filter; if (!f) return 'Chưa bật Filter.'; if (!giu) return true; const an = f.bo[pa(cot + 1).c] || []; return (an.length > 0 && !an.map(chuan).includes(chuan(giu))) || `Cột ${cot} chưa lọc để chỉ còn "${giu}".`; }, lam: (a, cot, giu, vung) => { const [p, q] = vung.split(':').map(pa), c = pa(cot + 1).c, v = new Set(); for (let r = p.r + 1; r <= q.r; r++) v.add(String(a.val(XL.addr(r, c)))); a.S.filter = { r1: p.r, c1: p.c, r2: q.r, c2: q.c, bo: giu ? { [c]: [...v].filter((x) => x !== giu) } : {} }; } },
    kt: { ok: (a, rg, kieu) => { const [p, q] = rg.split(':').map(pa); return (a.S.valid || []).some((v) => v.kieu === kieu && v.r1 <= p.r && v.r2 >= q.r && v.c1 <= p.c && v.c2 >= q.c) || `Vùng ${rg} chưa có Data Validation kiểu ${kieu === 'list' ? 'List' : 'Whole number'}.`; }, lam: (a, rg, kieu, x) => { const [p, q] = rg.split(':').map(pa); (a.S.valid = a.S.valid || []).push({ r1: p.r, c1: p.c, r2: q.r, c2: q.c, kieu, ...(kieu === 'list' ? { ds: x } : { min: x[0], max: x[1] }) }); } },
    pv: { ok: (a, hang, gt) => (a.S.pivots || []).some((p) => p.hang === pa(hang + 1).c && p.gt === pa(gt + 1).c) || 'Chưa có PivotTable gom theo đúng cột.', lam: (a, hang, gt, vung, at) => { const [p, q] = vung.split(':').map(pa); window.__xl.loc.themPivot({ r1: p.r, c1: p.c, r2: q.r, c2: q.c }, pa(hang + 1).c, pa(gt + 1).c, 'sum', pa(at)); } },
    rong: { ok: (a, cot, w) => a.colW(cot) >= w || `Cột ${cot} còn hẹp, chữ bị che.`, lam: (a, cot, w) => (a.S.colW[XL.colIndex(cot)] = w) },
    // ---------- WORD ----------
    kc: { // kiểu chữ: dam nghieng gach, co:18, mau, phong
      ok(a, p, k) { if (!a.nodes(p).length) return `Không thấy chữ "${p}". Em có lỡ xoá hoặc sửa chữ đó không?`; for (const q of k.split(' ')) { const [t, v] = q.split(':'), T = { dam: ['chưa in đậm', (c) => a.bold(c)], nghieng: ['chưa in nghiêng', (c) => a.italic(c)], gach: ['chưa gạch chân', (c, e) => a.underline(c, e)], co: [`chưa có cỡ chữ ${v}`, (c) => a.pt(c) === +v], mau: ['chưa đổi màu', (c) => { const [r, g, b] = a.rgb(c.color); return Math.max(r, g, b) - Math.min(r, g, b) > 40; }], phong: [`chưa dùng phông ${v}`, (c) => c.fontFamily.toLowerCase().includes((v || '').toLowerCase().replace(/_/g, ' '))] }[t]; if (!a.all(p, T[1])) return `"${p}" ${T[0]}.`; } return true; },
      lam(a, p, k) { const css = {}; for (const q of k.split(' ')) { const [t, v] = q.split(':'); Object.assign(css, { dam: { fontWeight: 'bold' }, nghieng: { fontStyle: 'italic' }, gach: { textDecoration: 'underline' }, co: { fontSize: v + 'pt' }, mau: { color: '#c00000' }, phong: { fontFamily: (v || '').replace(/_/g, ' ') } }[t]); } boc(a, p, css); },
    },
    can: { ok: (a, p, v) => { const b = a.block(p); return !b ? `Không thấy đoạn "${p}".` : getComputedStyle(b).textAlign === v || `Đoạn "${p}" chưa ${{ center: 'căn giữa', right: 'căn phải', justify: 'căn đều hai bên' }[v]}.`; }, lam: (a, p, v) => (a.block(p).style.textAlign = v) },
    kieu: { ok: (a, p, v) => { const b = a.block(p); return (!!b && (v === 'title' ? b.classList.contains('title') : b.tagName === v)) || `"${p}" chưa dùng kiểu ${v === 'title' ? 'Title' : 'Heading ' + v[1]}.`; }, lam: (a, p, v) => { const b = a.block(p); if (v === 'title') return b.classList.add('title'); const n = document.createElement(v); n.innerHTML = b.innerHTML; b.replaceWith(n); } },
    cotitle: { ok: (a) => { const t = a.body.querySelector('.title'); return (!!t && t.innerText.trim().length >= 3) || 'Chưa có dòng nào dùng kiểu Title.'; }, lam: (a) => a.body.querySelector('p').classList.add('title') },
    ds: { ok: (a, L, so) => { for (const p of L) { const b = a.block(p); if (!b || b.tagName !== 'LI' || !b.closest(so ? 'ol' : 'ul')) return `"${p}" chưa nằm trong danh sách ${so ? 'đánh số' : 'gạch đầu dòng'}.`; } return true; }, lam: (a, L, so) => { const u = document.createElement(so ? 'ol' : 'ul'), B = L.map((p) => a.block(p)); B[0].before(u); B.forEach((b) => { const li = document.createElement('li'); li.innerHTML = b.innerHTML; u.append(li); b.remove(); }); } },
    bangW: { ok: (a, h, c) => { const t = a.body.querySelector('table'); return !t ? 'Chưa có bảng.' : (t.rows.length >= h && t.rows[0].cells.length >= c) || `Bảng cần ít nhất ${h} hàng và ${c} cột.`; }, lam: (a, h, c) => { const t = document.createElement('table'); for (let i = 0; i < h; i++) { const r = t.insertRow(); for (let j = 0; j < c; j++) r.insertCell().innerHTML = '<br>'; } const e = [...a.body.querySelectorAll('p')].find((p) => !p.textContent.trim()); e ? e.before(t) : a.body.append(t); } },
    ob: { ok: (a, i, L) => { const t = a.body.querySelector('table'), r = t && t.rows[i]; if (!r) return 'Chưa có bảng đủ hàng.'; const k = L.findIndex((x, j) => !r.cells[j] || chuan(r.cells[j].innerText) !== chuan(x)); return k < 0 || `Hàng ${i + 1}, cột ${k + 1} cần ghi "${L[k]}".`; }, lam: (a, i, L) => L.forEach((x, j) => (a.body.querySelector('table').rows[i].cells[j].textContent = x)) },
    dayb: { ok: (a, n) => { const t = a.body.querySelector('table'); if (!t) return 'Chưa có bảng.'; const d = [...t.rows].slice(1).filter((r) => [...r.cells].every((c) => c.innerText.trim())).length; return d >= n || `Mới có ${d} hàng điền đủ, cần ${n} hàng.`; }, lam: (a, n) => { [...a.body.querySelector('table').rows].slice(1, n + 1).forEach((r, i) => [...r.cells].forEach((c, j) => { if (!c.innerText.trim()) c.textContent = ((M.hang || [])[i] || [])[j] || (j ? 'Mẫu ' + (i + 1) : String(i + 1)); })); } },
    nenb: { ok: (a) => { const t = a.body.querySelector('table'); return (!!t && [...t.rows[0].cells].every((c) => a.bg(c) && a.bg(c).slice(0, 3).some((x) => x < 250))) || 'Hàng đầu của bảng chưa tô màu nền.'; }, lam: (a) => [...a.body.querySelector('table').rows[0].cells].forEach((c) => (c.style.backgroundColor = '#cfe3ff')) },
    anh: { ok: (a) => !!a.body.querySelector('img') || 'Chưa có hình ảnh nào.', lam: (a) => a.body.insertAdjacentHTML('beforeend', `<p style="text-align:center"><img src="${tranh(M.anh)}" style="width:${M.coanh || 60}%"></p>`) },
    hinh: { ok: (a, k) => !!a.body.querySelector('.shape' + (k ? `[data-shape="${k}"]` : '')) || 'Chưa có hình vẽ (Shapes)' + (k ? ' đúng loại.' : '.'), lam: (a, k) => a.body.insertAdjacentHTML('beforeend', `<p><span class="shape" contenteditable="false" data-shape="${k || 'star'}"><svg width="160" height="100" viewBox="0 0 160 100">${typeof SHAPES !== 'undefined' && SHAPES[k || 'star'] ? SHAPES[k || 'star'][1] : ''}</svg></span></p>`) },
    wa: { ok: (a, p) => { const w = a.body.querySelector('.wordart'); return !w ? 'Chưa có WordArt.' : chuan(w.innerText).includes(chuan(p)) || `WordArt cần ghi "${p}".`; }, lam: (a, p) => a.body.insertAdjacentHTML('afterbegin', `<p class="wordart">${p}</p>`) },
    trang: { ok: (a, k, v) => { const q = a.L[k]; return (v === undefined ? !!q : k === 'cols' ? +q === v : q === v) || { cols: `Văn bản chưa chia ${v} cột.`, orient: 'Trang chưa quay ngang.', margin: 'Lề trang chưa đúng.', pageBorder: 'Trang chưa có khung viền.', watermark: 'Chưa có hình mờ.', pageColor: 'Trang chưa có màu nền.' }[k]; }, lam: (a, k, v) => (a.L[k] = v ?? { pageBorder: '6px double #000', watermark: 'SAMPLE', pageColor: '#fff2cc' }[k]) },
    dautrang: { ok: (a, p) => chuan(document.querySelector('#hdr').innerText).includes(chuan(p)) || `Đầu trang (Header) cần ghi "${p}".`, lam: (a, p) => { const h = document.querySelector('#hdr'); h.hidden = false; h.textContent = p; } },
    sotrang: { ok: () => !!document.querySelector('#hdr .pgnum, #ftr .pgnum') || 'Chưa có số trang.', lam: () => { const f = document.querySelector('#ftr'); f.hidden = false; f.insertAdjacentHTML('beforeend', '<div class="pgnum" style="text-align:center">1</div>'); } },
    mucluc: { ok: (a) => (!!a.body.querySelector('.toc') && a.body.querySelector('.toc').innerText.trim().length > 10) || 'Chưa có mục lục, hoặc mục lục còn trống.', lam: (a) => a.body.insertAdjacentHTML('afterbegin', buildTOC()) },
    chu: { ok: (a, p) => chuan(a.text()).includes(chuan(p)) || `Chưa thấy dòng chữ "${p}".`, lam: (a, p) => a.body.insertAdjacentHTML('beforeend', `<p>${p}</p>`) },
    themdoan: { ok: (a, sau, n) => { const b = a.block(sau); let e = b && b.nextElementSibling, d = 0; while (e && !/^H\d$/.test(e.tagName) && !e.querySelector('table')) { d += e.innerText.trim().length; e = e.nextElementSibling; } return d >= n || `Dưới "${sau}" mới có ${d} chữ cái, em viết thêm nhé (cần khoảng ${n}).`; }, lam: (a, sau, n) => a.block(sau).insertAdjacentHTML('afterend', `<p>${(M.doan || {})[sau] || 'Nội dung em tự viết. '.repeat(Math.ceil(n / 20))}</p>`) },
    thaychu: { ok: (a, p, q) => (!chuan(a.text()).includes(chuan(p)) && (!q || chuan(a.text()).includes(chuan(q)))) || `Vẫn còn chữ "${p}".`, lam: (a, p, q) => (a.body.innerHTML = a.body.innerHTML.split(p).join(q || M.ten || 'Lê Thu Hà')) },
    tron: { ok: (a, L) => { const c = [...a.body.querySelectorAll('.mfield')].map((x) => x.dataset.f); const t = L.find((x) => !c.includes(x)); return !t || `Chưa chèn trường ${t}.`; }, lam: (a, L) => { window.MM.list = { name: 'MoiHop_PhuHuynh', cols: L, rows: [['Ông Nguyễn Văn Hùng', 'Nguyễn Gia Bảo', '6A3']] }; L.forEach((f, i) => a.block(['Kính gửi', 'phụ huynh em'][i]).insertAdjacentHTML('beforeend', `<span class="mfield" data-f="${f}">«${f}»</span>`)); } },
    mm: { ok: (_, k) => !!(window.MM && window.MM[k]) || { list: 'Chưa chọn danh sách người nhận.', previewed: 'Chưa bấm Preview Results.', merged: 'Chưa bấm Finish & Merge.' }[k], lam: (_, k) => { window.MM[k] = k === 'list' ? { name: 'MoiHop_PhuHuynh', cols: ['PhuHuynh', 'HocSinh', 'Lop'], rows: [['Ông Nguyễn Văn Hùng', 'Nguyễn Gia Bảo', '6A3']] } : true; } },
    // ---------- POWERPOINT (s: số thứ tự trang, tính từ 1) ----------
    st: { ok: (a, n) => a.P.slides.length >= n || `Mới có ${a.P.slides.length} trang, cần ${n} trang.`, lam: (a, n) => { while (a.P.slides.length < n) a.P.slides.push(makeSlide('titleContent', { title: (M.td || {})[a.P.slides.length + 1] || 'Trang ' + (a.P.slides.length + 1) })); } },
    td: { ok: (a, s, p) => { const t = a.title(s - 1); return p ? chuan(t).includes(chuan(p)) || `Tiêu đề trang ${s} cần có "${p}".` : t.length > 1 || `Trang ${s} chưa có tiêu đề.`; }, lam: (a, s, p) => { const e = a.els(s - 1, (x) => x.ph === 'title')[0]; e.html = (M.td || {})[s] || p || 'Tiêu đề của em'; } },
    phu: { ok: (a, s) => a.els(s - 1, (e) => e.ph === 'subtitle').some((e) => a.text(e).length >= 3) || `Dòng phụ đề ở trang ${s} còn trống.`, lam: (a, s) => (a.els(s - 1, (e) => e.ph === 'subtitle')[0].html = (M.phu || {})[s] || 'Nguyễn Minh An, lớp 6A') },
    y: { ok: (a, s, n) => { const e = a.els(s - 1, (x) => x.ph === 'body')[0], k = e ? a.lines(e).length : 0; return k >= n || `Trang ${s} mới có ${k} ý, cần ít nhất ${n} ý.`; }, lam: (a, s, n) => { const e = a.els(s - 1, (x) => x.ph === 'body')[0]; e.st.fontSize = 32; e.html = '<ul>' + Array.from({ length: Math.max(n, ((M.y || {})[s] || []).length) }, (_, i) => `<li>${((M.y || {})[s] || [])[i] || 'Ý thứ ' + (i + 1) + ' của em'}</li>`).join('') + '</ul>'; } },
    ngan: { ok: (a, n) => { const i = a.P.slides.findIndex((s) => s.els.some((e) => e.ph === 'body' && a.lines(e).length > n)); return i < 0 || `Trang ${i + 1} có quá ${n} ý. Người xem sẽ khó đọc.`; }, lam: (a, n) => a.P.slides.forEach((s) => s.els.forEach((e) => { if (e.ph === 'body' && a.lines(e).length > n) e.html = '<ul>' + a.lines(e).slice(0, n).map((x) => `<li>${x}</li>`).join('') + '</ul>'; })) },
    chude: { ok: (a) => a.P.theme !== 'office' || 'Bài vẫn đang dùng mẫu trắng mặc định.', lam: (a) => (a.P.theme = M.chude || 'green') },
    ap: { ok: (a, s) => (s ? a.els(s - 1, (e) => e.type === 'image').length > 0 : a.P.slides.some((x) => x.els.some((e) => e.type === 'image'))) || (s ? `Trang ${s} chưa có ảnh.` : 'Chưa có ảnh nào.'), lam: (a, s = 1) => { const t = a.P.slides[s - 1], bia = t.layout === 'title', im = { id: 'im' + Math.random(), type: 'image', src: tranh((M.ap || {})[s]), x: bia ? 285 : 540, y: bia ? 225 : 140, w: bia ? 390 : 360, h: bia ? 260 : 240, st: {}, anim: null }; for (const e of t.els) { if (bia && e.ph === 'title') Object.assign(e, { y: 30, h: 110 }); if (bia && e.ph === 'subtitle') Object.assign(e, { y: 145, h: 60 }); if (e.ph === 'body') e.w = 460; } t.els.push(im); } },
    hp: { ok: (a, s, n, p) => { const L = a.els(s - 1, (e) => e.type === 'shape'); return L.length < n ? `Trang ${s} mới có ${L.length} hình, cần ${n} hình.` : !p || L.filter((e) => a.text(e)).length >= n || `Có hình ở trang ${s} chưa ghi chữ.`; }, lam: (a, s, n, p) => { for (let i = 0; i < n; i++) oHinh(a, s, i, n, p ? ((M.hp || {})[s] || [])[i] || String(i + 1) : ''); } },
    hu: { ok: (a, s, n) => a.els(s - 1, (e) => !!e.anim || (a.P.slides[s - 1].anims || []).some((x) => x.el === e.id)).length >= (n || 1) || `Trang ${s} chưa có đủ hiệu ứng Animation.`, lam: (a, s, n) => a.els(s - 1).slice(0, n || 1).forEach((e) => (e.anim = 'fade')) },
    cs: { ok: (a) => { const i = a.P.slides.findIndex((s) => !s.transition || s.transition === 'none'); return i < 0 || `Trang ${i + 1} chưa có hiệu ứng chuyển trang.`; }, lam: (a) => a.P.slides.forEach((s) => (s.transition = 'fade')) },
    lk: { ok: (a, s, n) => { const c = a.els(s - 1, (e) => e.toi && a.P.slides.some((x) => x.id === e.toi)).length; return c >= n || `Trang ${s} mới có ${c} liên kết tới trang khác, cần ${n}.`; }, lam: (a, s, n) => { if (!a.els(s - 1, (e) => e.type === 'shape').length && n === 1) oHinh(a, s, 0, 1, (M.nut || {})[s] || 'Về bảng'); const L = a.els(s - 1, (e) => e.type === 'shape').length >= n ? a.els(s - 1, (e) => e.type === 'shape') : a.els(s - 1); L.slice(0, n).forEach((e, i) => (e.toi = a.P.slides[((M.toi || {})[s] || [])[i] - 1 || (n === 1 ? 0 : (s + i) % a.P.slides.length)].id)); } },
    gc: { ok: (a, s) => (a.P.slides[s - 1].notes || '').trim().length >= 10 || `Trang ${s} chưa có ghi chú cho người nói.`, lam: (a, s) => (a.P.slides[s - 1].notes = (M.gc || {})[s] || 'Nhớ chào khán giả và nói chậm.') },
    nen: { ok: (a, s) => !!a.P.slides[s - 1].bg || `Nền trang ${s} chưa đổi.`, lam: (a, s) => (a.P.slides[s - 1].bg = (M.nen || {})[s] || '#fff2cc') },
    chieu: { ok: (a) => !!a.played || 'Em chưa trình chiếu thử (F5).', lam: () => { played = true; } },
  };
  function boc(a, p, css) {
    const w = document.createTreeWalker(a.body, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode);
    const n = L.find((x) => x.data.includes(p)); if (!n) { a.nodes(p).forEach((e) => Object.assign(e.style, css)); return; }
    if (n.data === p && n.parentElement.tagName === 'SPAN') return Object.assign(n.parentElement.style, css);
    const r = document.createRange(); r.setStart(n, n.data.indexOf(p)); r.setEnd(n, n.data.indexOf(p) + p.length); const s = document.createElement('span'); Object.assign(s.style, css); r.surroundContents(s);
  }
  const bold = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<b class="ma">$1</b>');
  // dựng thành bài tập cho TaskRunner. b: [tên bước, việc cần làm, [gợi ý 1, gợi ý 2], việc…]
  const tao = (id, app, lv, title, mo, kn, chuyen, start, b) => ({ id, duan: true, app, lv, title, intro: mo, skills: kn, chuyen, start, tasks: b.map(([ten, viec, goi, ...o]) => ({ ten, text: bold(viec), hint: bold(goi[0]), goi: goi.map(bold), o, why: (a) => run(o, a), check: (a) => run(o, a) === true, lam: (a) => { M = MAU_ND[id] || {}; o.forEach(([k, ...x]) => LUAT[k].lam(a, ...x)); } })) });
  // bảng dữ liệu ghi gọn: mỗi dòng một hàng, cột cách nhau bằng dấu |
  const O = (s, extra = {}) => { const cells = {}; s.trim().split('\n').forEach((l, r) => l.split('|').forEach((v, c) => { if (v.trim()) cells[String.fromCharCode(65 + c) + (r + 1)] = v.trim(); })); return { cells, colW: { A: 150 }, ...extra }; };
  return { tao, O, LUAT };
})();

function DUAN_EXCEL() {
  const { tao, O } = DuAn, X = (...a) => tao(a[0], 'excel', ...a.slice(1));
  return [
    X('dx-tieu-vat', 1, 'Quản lý tiền tiêu vặt', 'Ghi các khoản đã tiêu và tính tổng bằng SUM.', ['SUM', 'Phép trừ', 'Định dạng số'], 'Mẹ cho em 200.000 đồng mỗi tuần. Hết tuần, em không nhớ tiền đi đâu. Bảng này sẽ trả lời giúp em.', O(`Tiền tiêu vặt trong tuần
Khoản|Số tiền
Ăn sáng|60000
Nước uống|25000
Bút, vở|32000
Gửi xe|10000
Tổng đã tiêu
Mẹ cho|200000
Còn lại`), [
      ['Tính tổng', 'Tính tổng các khoản đã tiêu ở ô **B7** bằng hàm **SUM**.', ['Hàm SUM cộng cả một vùng ô. Vùng cần cộng nằm ở đâu?', 'Bấm vào B7, gõ `=SUM(B3:B6)` rồi nhấn Enter.'], ['ct', 'B7', '=SUM(B3:B6)', 'SUM']],
      ['Còn lại bao nhiêu', 'Ở ô **B9**, lấy tiền mẹ cho trừ tổng đã tiêu.', ['Phép trừ dùng dấu -, và phải trừ hai Ô chứ không gõ số.', 'Bấm vào B9, gõ `=B8-B7`.'], ['ct', 'B9', '=B8-B7']],
      ['Số tiền dễ đọc', 'Chọn **B3:B9** và bật **Comma Style** để có dấu phân cách hàng nghìn.', ['Nút hình dấu phẩy nằm trong nhóm Number của thẻ Home.'], ['dd', 'B3:B9', 'so']],
      ['Làm nổi tiêu đề', 'In đậm và tô nền cho hàng **A2:B2**.', ['Chọn A2:B2, bấm Bold rồi Fill Color.'], ['dd', 'A2:B2', 'b nen']],
    ]),
    X('dx-bang-diem', 1, 'Bảng điểm học sinh', 'Tính trung bình bằng AVERAGE, xếp loại bằng IF.', ['AVERAGE', 'IF', 'Chép công thức'], 'Cô chủ nhiệm có điểm ba môn của năm bạn và cần kết quả trước giờ họp phụ huynh.', O(`Bảng điểm tổ 1
Họ tên|Toán|Văn|Anh|Trung bình|Kết quả
Minh An|8|7|9
Bảo Ngọc|9|9.5|10
Gia Huy|4|5|4.5
Thu Hà|6.5|7|6
Quốc Bảo|3|5|4`), [
      ['Trung bình của bạn đầu tiên', 'Ở ô **E3**, tính trung bình ba môn của Minh An bằng **AVERAGE**.', ['AVERAGE cộng các ô rồi chia cho số ô.', 'Gõ `=AVERAGE(B3:D3)`.'], ['ct', 'E3', '=AVERAGE(B3:D3)', 'AVERAGE']],
      ['Chép cho cả tổ', 'Chép công thức xuống tới **E7** bằng cách kéo chấm vuông ở góc ô E3.', ['Khi chép xuống, B3 tự đổi thành B4, B5… nên không cần gõ lại.'], ['ct', 'E3:E7', '=AVERAGE(B3:D3)', 'AVERAGE']],
      ['Xếp kết quả', 'Ở **F3:F7**, ghi `Đạt` nếu trung bình từ 5 trở lên, còn lại ghi `Chưa đạt`.', ['IF có ba phần: điều kiện, khi đúng, khi sai.', 'Gõ `=IF(E3>=5,"Đạt","Chưa đạt")` rồi kéo xuống.'], ['ct', 'F3:F7', '=IF(E3>=5,"Đạt","Chưa đạt")', 'IF']],
      ['Tô đỏ điểm thấp', 'Dùng **Conditional Formatting** cho **E3:E7**: điểm nhỏ hơn 5 có nền đỏ.', ['Home > Conditional Formatting > Less Than, nhập 5.'], ['dk', 'E3:E7', 'lt', 5]],
    ]),
    X('dx-tra-sua', 1, 'Quản lý quán trà sữa', 'Tính tiền từng món, doanh thu và vẽ biểu đồ.', ['Phép nhân', 'SUM', 'Biểu đồ'], 'Quán trà sữa của anh chị lớp 9 bán xong ngày đầu tiên. Em giúp quán biết mỗi món thu được bao nhiêu và món nào bán chạy nhất.', O(`Tên sản phẩm|Số lượng|Đơn giá|Thành tiền
Trà sữa truyền thống|10|25000
Trà đào|8|30000
Matcha latte|12|35000
Trà chanh|15|15000
Tổng doanh thu`, { colW: { A: 170 } }), [
      ['Tiền của món đầu tiên', 'Bấm vào ô **D2**, nhân số lượng với đơn giá.', ['Công thức bắt đầu bằng dấu =. Dấu nhân là dấu *.', 'Gõ `=B2*C2` rồi nhấn Enter.'], ['ct', 'D2', '=B2*C2']],
      ['Các món còn lại', 'Chép công thức ở D2 xuống **D3:D5**.', ['Kéo chấm vuông nhỏ ở góc dưới bên phải ô D2 xuống D5.'], ['ct', 'D2:D5', '=B2*C2']],
      ['Tổng doanh thu', 'Ở ô **D6**, tính tổng cột Thành tiền.', ['Bấm D6 rồi bấm AutoSum, hoặc gõ `=SUM(D2:D5)`.'], ['ct', 'D6', '=SUM(D2:D5)', 'SUM']],
      ['Trình bày', 'In đậm và tô nền **A1:D1**. Kẻ khung cho cả bảng **A1:D6**.', ['Nút Borders có lựa chọn All Borders.'], ['dd', 'A1:D1', 'b nen'], ['dd', 'A1:D6', 'vien']],
      ['Món nào bán chạy?', 'Vẽ **biểu đồ cột** cho tên món và thành tiền, rồi đặt tên cho biểu đồ.', ['Chọn A1:A5, giữ Ctrl và chọn D1:D5, hoặc chọn cả A1:D5. Sau đó Insert > Column Chart.', 'Bấm Chart Title ở thẻ Chart Design để đặt tên.'], ['bd', 'column', 'A1:D5'], ['tenbd']],
    ]),
    X('dx-tien-dien', 2, 'Tính tiền điện', 'Dùng IF để tính theo hai mức giá.', ['IF', 'Tham chiếu tuyệt đối', 'SUM'], 'Hoá đơn điện tính 50 số đầu theo giá thấp, phần vượt tính giá cao hơn. Đây là giá minh hoạ cho dễ tính.', O(`Hộ|Số cũ|Số mới|Đã dùng|Tiền điện||Giá 50 số đầu|2000
Nhà An|120|165||||Giá phần vượt|2500
Nhà Bình|300|390
Nhà Chi|80|130
Nhà Dũng|210|335
Tổng`), [
      ['Số điện đã dùng', 'Ở **D2:D5**, lấy số mới trừ số cũ.', ['Gõ `=C2-B2` rồi kéo xuống.'], ['ct', 'D2:D5', '=C2-B2']],
      ['Tiền điện hai mức', 'Ở **E2:E5**: dùng tới 50 số thì nhân giá ở **H1**, phần vượt nhân giá ở **H2**. Dùng dấu $ để khoá ô giá.', ['Nếu D2<=50 thì D2*H1, còn không thì 50*H1+(D2-50)*H2.', 'Gõ `=IF(D2<=50,D2*$H$1,50*$H$1+(D2-50)*$H$2)` rồi kéo xuống.'], ['ct', 'E2:E5', '=IF(D2<=50,D2*$H$1,50*$H$1+(D2-50)*$H$2)', 'IF']],
      ['Tổng cả khu', 'Tính tổng số điện ở **D6** và tổng tiền ở **E6**.', ['Dùng SUM cho từng cột.'], ['ct', 'D6:E6', '=SUM(D2:D5)', 'SUM']],
      ['Cảnh báo dùng nhiều', 'Tô màu ở **D2:D5** những nhà dùng trên 80 số bằng **Conditional Formatting**.', ['Highlight Cells > Greater Than, nhập 80.'], ['dk', 'D2:D5', 'gt', 80]],
    ]),
    X('dx-kho-hang', 2, 'Quản lý kho hàng', 'Tính tồn kho theo nhóm bằng SUMIF, COUNTIF.', ['SUMIF', 'COUNTIF', 'IF'], 'Kho dụng cụ của trường có nhiều món thuộc ba nhóm. Thầy phụ trách cần biết mỗi nhóm còn bao nhiêu.', O(`Mặt hàng|Nhóm|Nhập|Xuất|Còn lại|Ghi chú||Nhóm|Tổng còn|Số món
Bút bi|Văn phòng|200|150||||Văn phòng
Bóng đá|Thể thao|10|6||||Thể thao
Giấy A4|Văn phòng|80|75||||Vệ sinh
Vợt cầu lông|Thể thao|20|5
Chổi|Vệ sinh|30|12
Nước lau sàn|Vệ sinh|25|24`), [
      ['Còn lại', 'Ở **E2:E7**, lấy nhập trừ xuất.', ['Gõ `=C2-D2` rồi kéo xuống.'], ['ct', 'E2:E7', '=C2-D2']],
      ['Báo sắp hết', 'Ở **F2:F7**, ghi `Sắp hết` nếu còn dưới 10, còn lại ghi `Đủ`.', ['`=IF(E2<10,"Sắp hết","Đủ")`'], ['ct', 'F2:F7', '=IF(E2<10,"Sắp hết","Đủ")', 'IF']],
      ['Tổng theo nhóm', 'Ở **I2:I4**, cộng số còn lại của từng nhóm bằng **SUMIF**.', ['SUMIF(vùng nhóm, nhóm cần tìm, vùng cộng).', 'Gõ `=SUMIF($B$2:$B$7,H2,$E$2:$E$7)` rồi kéo xuống.'], ['ct', 'I2:I4', '=SUMIF($B$2:$B$7,H2,$E$2:$E$7)', 'SUMIF']],
      ['Đếm số món', 'Ở **J2:J4**, đếm mỗi nhóm có mấy món bằng **COUNTIF**.', ['`=COUNTIF($B$2:$B$7,H2)`'], ['ct', 'J2:J4', '=COUNTIF($B$2:$B$7,H2)', 'COUNTIF']],
    ]),
    X('dx-giai-bong-da', 2, 'Quản lý giải bóng đá', 'Tính điểm, xếp hạng bằng RANK và sắp xếp.', ['Công thức', 'RANK', 'Sort'], 'Giải bóng đá khối 7 đá xong vòng bảng. Thắng được 3 điểm, hoà 1 điểm. Đội nào vào chung kết?', O(`Đội|Thắng|Hoà|Thua|Điểm|Hạng
7A|2|1|1
7B|3|0|1
7C|0|2|2
7D|1|3|0
7E|3|1|0`, { colW: { A: 90 } }), [
      ['Tính điểm', 'Ở **E2:E6**, thắng nhân 3 cộng số trận hoà.', ['`=B2*3+C2`'], ['ct', 'E2:E6', '=B2*3+C2']],
      ['Xếp hạng', 'Ở **F2:F6**, dùng **RANK** để xếp hạng theo điểm. Khoá vùng điểm bằng dấu $.', ['RANK(ô của đội, cả vùng điểm).', '`=RANK(E2,$E$2:$E$6)`'], ['ct', 'F2:F6', '=RANK(E2,$E$2:$E$6)', 'RANK']],
      ['Sắp bảng', 'Sắp cả bảng theo **Điểm** từ cao xuống thấp.', ['Bấm vào một ô trong cột E, rồi Data > Sort Z to A.', 'Đừng chỉ chọn riêng cột E, nếu không điểm sẽ lệch khỏi tên đội.'], ['sx', 'E2:E6', 1, 'A2:F6'], ['ct', 'F2:F6', '=RANK(E2,$E$2:$E$6)']],
      ['Tô đội dẫn đầu', 'Tô nền và in đậm hàng của đội đứng đầu **A2:F2**.', ['Sau khi sắp, đội nhất nằm ở hàng 2.'], ['dd', 'A2:F2', 'b nen']],
    ]),
    X('dx-thu-vien', 2, 'Quản lý thư viện', 'Kiểm soát dữ liệu nhập và lọc sách đang mượn.', ['Data Validation', 'Filter', 'COUNTIF'], 'Mỗi bạn trực thư viện gõ một kiểu: "mượn", "Đã mượn", "đang mượn"... nên không đếm được. Em sẽ sửa tận gốc.', O(`Mã sách|Tên sách|Thể loại|Tình trạng||Số sách đang mượn
S01|Dế Mèn phiêu lưu ký|Truyện|Còn
S02|Khoa học vui|Khoa học|Đã mượn
S03|Toán học quanh ta|Khoa học|Còn
S04|Đất rừng phương Nam|Truyện|Đã mượn
S05|Lịch sử Việt Nam|Lịch sử|Đã mượn
S06|Kính vạn hoa|Truyện`, { colW: { A: 80, B: 180, F: 160 } }), [
      ['Chỉ cho chọn từ danh sách', 'Chọn **D2:D7**, đặt **Data Validation** kiểu **List** với hai giá trị `Còn, Đã mượn`.', ['Data > Data Validation. Ở ô Allow chọn List, ô Source gõ hai giá trị cách nhau bằng dấu phẩy.'], ['kt', 'D2:D7', 'list', ['Còn', 'Đã mượn']]],
      ['Điền ô còn thiếu', 'Kính vạn hoa còn trên kệ. Điền **D7** là `Còn`. Thử gõ một chữ khác xem Excel làm gì.', ['Bấm vào D7, dùng mũi tên bên phải ô để chọn.'], ['gt', 'D7', 'Còn']],
      ['Đếm sách đang mượn', 'Ở ô **F2**, đếm số sách `Đã mượn`.', ['`=COUNTIF(D2:D7,"Đã mượn")`'], ['ct', 'F2', '=COUNTIF(D2:D7,"Đã mượn")', 'COUNTIF']],
      ['Lọc', 'Bật **Filter** và chỉ hiện các sách `Đã mượn` ở cột D.', ['Bấm vào bảng, Data > Filter. Bấm mũi tên ở tiêu đề Tình trạng.', 'Bỏ dấu chọn ở "Còn" rồi bấm OK.'], ['loc', 'D', 'Đã mượn', 'A1:D7']],
    ]),
    X('dx-bang-luong', 3, 'Bảng lương nhân viên', 'Khoá ô bằng $ và tính lương thực nhận.', ['Tham chiếu tuyệt đối', 'ROUND', 'Định dạng'], 'Tiệm bánh có bốn nhân viên, cùng một mức lương giờ và cùng tỉ lệ bảo hiểm. Khi mức lương đổi, em chỉ muốn sửa một ô.', O(`Lương một giờ|30000
Bảo hiểm|8%
||||
Nhân viên|Số giờ|Lương|Bảo hiểm|Thực nhận
Lan|96
Hùng|120
Mai|80
Tú|104
Cộng`), [
      ['Lương theo giờ', 'Ở **C5:C8**, lấy số giờ nhân lương một giờ ở **B1**. Khoá B1 bằng dấu $.', ['Nếu không khoá, khi kéo xuống B1 sẽ thành B2, B3.', '`=B5*$B$1`. Nhấn F4 khi đang ở B1 để thêm dấu $.'], ['ct', 'C5:C8', '=B5*$B$1']],
      ['Tiền bảo hiểm', 'Ở **D5:D8**, lấy lương nhân tỉ lệ ở **B2**.', ['`=C5*$B$2`'], ['ct', 'D5:D8', '=C5*$B$2']],
      ['Thực nhận', 'Ở **E5:E8**, lấy lương trừ bảo hiểm.', ['`=C5-D5`'], ['ct', 'E5:E8', '=C5-D5']],
      ['Cộng từng cột', 'Ở **B9:E9**, tính tổng từng cột.', ['Viết `=SUM(B5:B8)` rồi kéo sang phải.'], ['ct', 'B9:E9', '=SUM(B5:B8)', 'SUM']],
      ['Trình bày', 'Cho **C5:E9** có dấu phân cách hàng nghìn, in đậm **A4:E4** và **A9:E9**.', ['Chọn vùng rồi bấm Comma Style.'], ['dd', 'C5:E9', 'so'], ['dd', 'A4:E4', 'b'], ['dd', 'A9:E9', 'b']],
    ]),
    X('dx-cua-hang-may-tinh', 3, 'Cửa hàng máy tính', 'Tra giá tự động bằng VLOOKUP.', ['VLOOKUP', 'IFERROR', 'SUM'], 'Nhân viên hay gõ nhầm giá. Em làm một hoá đơn: chỉ cần gõ mã hàng, tên và giá tự hiện.', O(`Mã|Tên hàng|Giá|SL|Thành tiền||Mã|Tên hàng|Giá
CH01|||2|||CH01|Chuột|150000
RA02|||1|||RA02|RAM 8 GB|650000
BP03|||3|||BP03|Bàn phím|320000
SS04|||1|||SS04|Ổ SSD 512 GB|1200000
Tổng cộng`, { colW: { A: 100, B: 130, H: 130 } }), [
      ['Tra tên hàng', 'Ở **B2:B5**, dùng **VLOOKUP** tìm mã trong bảng **G2:I5** và lấy cột thứ 2.', ['VLOOKUP(mã, bảng, cột lấy ra, FALSE). Khoá bảng bằng $.', '`=VLOOKUP(A2,$G$2:$I$5,2,FALSE)`'], ['ct', 'B2:B5', '=VLOOKUP(A2,$G$2:$I$5,2,FALSE)', 'VLOOKUP']],
      ['Tra giá', 'Ở **C2:C5**, làm tương tự nhưng lấy cột thứ 3.', ['Chép công thức cột B rồi đổi 2 thành 3.'], ['ct', 'C2:C5', '=VLOOKUP(A2,$G$2:$I$5,3,FALSE)', 'VLOOKUP']],
      ['Thành tiền', 'Ở **E2:E5**, lấy giá nhân số lượng.', ['`=C2*D2`'], ['ct', 'E2:E5', '=C2*D2']],
      ['Tổng cộng', 'Ở ô **E6**, tính tổng hoá đơn.', ['`=SUM(E2:E5)`'], ['ct', 'E6', '=SUM(E2:E5)', 'SUM']],
      ['Chặn số lượng sai', 'Đặt **Data Validation** cho **D2:D5**: chỉ nhận số nguyên từ 1 đến 100.', ['Allow chọn Whole number, Minimum 1, Maximum 100.'], ['kt', 'D2:D5', 'whole', [1, 100]]],
    ]),
    X('dx-dashboard', 3, 'Dashboard doanh thu', 'Gom số liệu bằng PivotTable rồi vẽ biểu đồ.', ['PivotTable', 'Biểu đồ', 'MAX'], 'Căng tin có danh sách bán hàng dài. Cô phụ trách chỉ muốn nhìn một trang và biết ngay nhóm nào bán tốt.', O(`Ngày|Nhóm|Món|Doanh thu
Thứ hai|Nước|Trà chanh|120000
Thứ hai|Bánh|Bánh mì|200000
Thứ ba|Nước|Nước suối|60000
Thứ ba|Trái cây|Cam|90000
Thứ tư|Bánh|Bánh bao|150000
Thứ tư|Nước|Sữa đậu|110000
Thứ năm|Trái cây|Dưa hấu|140000
Thứ năm|Bánh|Bánh mì|180000`, { colW: { A: 90, F: 120, G: 170 } }), [
      ['Gom theo nhóm', 'Tạo **PivotTable** từ bảng, gom theo **Nhóm**, tính tổng **Doanh thu**, đặt ở ô **F1**.', ['Bấm vào bảng, Insert > PivotTable. Rows chọn Nhóm, Values chọn Doanh thu.'], ['pv', 'B', 'D', 'A1:D9', 'F1']],
      ['Biểu đồ', 'Vẽ **biểu đồ tròn** từ ba nhóm trong PivotTable **F2:G4** và đặt tên.', ['Chọn đúng F2:G4, không chọn dòng Grand Total, rồi Insert > Pie Chart.'], ['bd', 'pie', 'F2:G4'], ['tenbd']],
      ['Doanh thu cao nhất', 'Ở ô **B11**, tìm khoản doanh thu lớn nhất bằng **MAX**. Ghi `Cao nhất` ở **A11**.', ['`=MAX(D2:D9)`'], ['gt', 'A11', 'Cao nhất'], ['ct', 'B11', '=MAX(D2:D9)', 'MAX']],
      ['Trình bày', 'Cho **D2:D9** có dấu phân cách hàng nghìn, in đậm và tô nền **A1:D1**.', ['Comma Style, Bold, Fill Color.'], ['dd', 'D2:D9', 'so'], ['dd', 'A1:D1', 'b nen']],
    ]),
    X('dx-gantt', 4, 'Kế hoạch dự án nhóm', 'Vẽ sơ đồ Gantt bằng công thức và tô màu tự động.', ['IF', 'AND', 'Conditional Formatting'], 'Nhóm em có tám ngày để làm báo tường. Sơ đồ Gantt cho thấy ai làm gì, vào ngày nào, việc nào chồng nhau.', O(`Việc|Bắt đầu|Số ngày|1|2|3|4|5|6|7|8
Chọn đề tài|1|1
Viết bài|2|3
Vẽ tranh|3|4
Dán và trang trí|6|2
Kiểm tra lại|8|1`, { colW: { A: 150, D: 36, E: 36, F: 36, G: 36, H: 36, I: 36, J: 36, K: 36 } }), [
      ['Một ô biết tự hỏi', 'Ở ô **D2**, ghi `x` nếu ngày ở **D1** nằm trong thời gian làm việc, còn lại để trống.', ['Ngày phải từ ngày bắt đầu, và trước ngày bắt đầu cộng số ngày.', '`=IF(AND(D$1>=$B2,D$1<$B2+$C2),"x","")`'], ['ct', 'D2', '=IF(AND(D$1>=$B2,D$1<$B2+$C2),"x","")', 'IF']],
      ['Phủ cả sơ đồ', 'Chép công thức ra **D2:K6**.', ['Kéo sang phải tới K2, rồi kéo cả hàng xuống K6.', 'Dấu $ đặt trước cột B, C và trước hàng 1 giúp công thức không bị lệch.'], ['ct', 'D2:K6', '=IF(AND(D$1>=$B2,D$1<$B2+$C2),"x","")', 'AND']],
      ['Tô màu tự động', 'Dùng **Conditional Formatting** cho **D2:K6**: ô có chữ `x` thì tô màu.', ['Highlight Cells > Text that Contains, nhập x.'], ['dk', 'D2:K6', 'text', 'x']],
      ['Tổng số ngày làm', 'Ghi `Tổng` ở **A7** và tính tổng số ngày ở **C7**.', ['`=SUM(C2:C6)`'], ['gt', 'A7', 'Tổng'], ['ct', 'C7', '=SUM(C2:C6)', 'SUM']],
    ]),
    X('dx-du-lich', 3, 'Kế hoạch ngân sách du lịch', 'So dự tính với thực chi, tính phần trăm.', ['Phần trăm', 'IF', 'Biểu đồ'], 'Lớp em đi tham quan một ngày. Em giữ quỹ và phải báo cáo: khoản nào tiêu quá dự tính?', O(`Khoản|Dự tính|Thực chi|Chênh lệch|Tỉ lệ|Nhận xét
Xe|2000000|2000000
Ăn trưa|1500000|1720000
Vé vào cổng|800000|760000
Nước uống|300000|350000
Tổng`), [
      ['Chênh lệch', 'Ở **D2:D5**, lấy thực chi trừ dự tính.', ['`=C2-B2`. Số dương nghĩa là tiêu quá.'], ['ct', 'D2:D5', '=C2-B2']],
      ['Tổng', 'Ở **B6:D6**, tính tổng từng cột.', ['`=SUM(B2:B5)` rồi kéo sang phải.'], ['ct', 'B6:D6', '=SUM(B2:B5)', 'SUM']],
      ['Tỉ lệ phần trăm', 'Ở **E2:E6**, lấy thực chi chia dự tính và hiện dạng phần trăm.', ['`=C2/B2`, sau đó bấm Percent Style.'], ['ct', 'E2:E6', '=C2/B2'], ['dd', 'E2:E6', 'phantram']],
      ['Nhận xét', 'Ở **F2:F5**, ghi `Vượt` nếu chênh lệch lớn hơn 0, còn lại ghi `Ổn`.', ['`=IF(D2>0,"Vượt","Ổn")`'], ['ct', 'F2:F5', '=IF(D2>0,"Vượt","Ổn")', 'IF']],
      ['Biểu đồ so sánh', 'Vẽ **biểu đồ cột** so dự tính và thực chi từ **A1:C5**, rồi đặt tên.', ['Chọn A1:C5 rồi Insert > Column Chart.'], ['bd', 'column', 'A1:C5'], ['tenbd']],
    ]),
    ...THEM_EXCEL(X, O),
  ].sort((a, b) => a.lv - b.lv);
}

function DUAN_WORD() {
  const { tao } = DuAn, W = (...a) => tao(a[0], 'word', ...a.slice(1)), P = (...l) => l.map((x) => `<p>${x || '<br>'}</p>`).join('');
  return [
    W('dw-thoi-khoa-bieu', 1, 'Thời khoá biểu', 'Tạo bảng, điền môn học, tô màu và kẻ khung.', ['Table', 'Shading', 'Center'], 'Đầu năm học, em cần một thời khoá biểu dán góc học tập. Bảng trong Word làm việc này rất nhanh.', P('THỜI KHOÁ BIỂU LỚP 6A', 'Áp dụng từ tuần 1', ''), [
      ['Tiêu đề', 'Định dạng `THỜI KHOÁ BIỂU LỚP 6A`: in đậm, cỡ **20**, căn giữa.', ['Bôi đen dòng chữ trước, rồi mới bấm nút.', 'Thẻ Home: Bold, ô Font Size gõ 20, nút Center.'], ['kc', 'THỜI KHOÁ BIỂU LỚP 6A', 'dam co:20'], ['can', 'THỜI KHOÁ BIỂU LỚP 6A', 'center']],
      ['Chèn bảng', 'Đặt con trỏ ở dòng trống cuối, chèn bảng **4 cột, 5 hàng**.', ['Insert > Table, rê chuột tới khi thấy 4x5.'], ['bangW', 5, 4]],
      ['Hàng tiêu đề', 'Ở hàng đầu, gõ: `Tiết`, `Thứ hai`, `Thứ ba`, `Thứ tư`.', ['Bấm vào ô đầu, gõ xong nhấn Tab để sang ô bên cạnh.'], ['ob', 0, ['Tiết', 'Thứ hai', 'Thứ ba', 'Thứ tư']]],
      ['Điền môn học', 'Điền đủ bốn hàng còn lại: cột Tiết ghi số, các cột khác ghi tên môn em học.', ['Không ô nào được để trống.'], ['dayb', 4]],
      ['Tô màu hàng đầu', 'Tô màu nền cho hàng tiêu đề của bảng.', ['Bấm vào từng ô của hàng đầu rồi bấm Shading, hoặc dùng Header Row ở thẻ Table Design.'], ['nenb']],
    ]),
    W('dw-don-xin-nghi', 1, 'Đơn xin nghỉ học', 'Viết đơn đúng mẫu: quốc hiệu, tiêu đề, chữ ký.', ['Căn lề', 'In đậm', 'Trình bày'], 'Một lá đơn trình bày đúng giúp thầy cô đọc nhanh và cho thấy em nghiêm túc.', P('CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'Độc lập - Tự do - Hạnh phúc', 'ĐƠN XIN NGHỈ HỌC', 'Kính gửi: Cô giáo chủ nhiệm lớp 6A', 'Em tên là: [họ và tên]', 'Hôm nay em bị sốt nên không thể đến lớp. Em xin phép cô cho em nghỉ học một ngày. Em hứa sẽ chép bài và làm bài tập đầy đủ. Em xin cảm ơn cô.', 'Người viết đơn'), [
      ['Quốc hiệu', 'Căn giữa hai dòng đầu và in đậm cả hai dòng.', ['Bôi đen cả hai dòng một lần cho nhanh.'], ['can', 'CỘNG HOÀ XÃ HỘI', 'center'], ['can', 'Độc lập - Tự do', 'center'], ['kc', 'CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'dam'], ['kc', 'Độc lập - Tự do - Hạnh phúc', 'dam']],
      ['Tên đơn', 'Định dạng `ĐƠN XIN NGHỈ HỌC`: in đậm, cỡ **18**, căn giữa.', ['Đây là dòng to nhất trong đơn.'], ['kc', 'ĐƠN XIN NGHỈ HỌC', 'dam co:18'], ['can', 'ĐƠN XIN NGHỈ HỌC', 'center']],
      ['Điền tên em', 'Thay `[họ và tên]` bằng tên của em.', ['Bôi đen cả dấu ngoặc vuông rồi gõ tên.'], ['thaychu', '[họ và tên]']],
      ['Đoạn lý do', 'Căn đều hai bên đoạn `Hôm nay em bị sốt`.', ['Nút Justify, hoặc Ctrl+J.'], ['can', 'Hôm nay em bị sốt', 'justify']],
      ['Chữ ký', 'Đưa `Người viết đơn` sang bên phải và in nghiêng.', ['Align Right là Ctrl+R, Italic là Ctrl+I.'], ['can', 'Người viết đơn', 'right'], ['kc', 'Người viết đơn', 'nghieng']],
    ]),
    W('dw-thiep-sinh-nhat', 1, 'Thiệp sinh nhật', 'Dùng WordArt, hình vẽ, ảnh và khung trang.', ['WordArt', 'Shapes', 'Pictures'], 'Sắp tới sinh nhật bạn thân. Một tấm thiệp tự làm luôn được giữ lâu hơn thiệp mua.', P('Chúc bạn tuổi mới thật nhiều niềm vui, học giỏi và luôn cười tươi.', 'Bạn của cậu', ''), [
      ['Chữ nghệ thuật', 'Chèn **WordArt** và sửa chữ thành `Chúc mừng sinh nhật`.', ['Insert > WordArt, rồi bấm vào chữ để gõ lại.'], ['wa', 'Chúc mừng sinh nhật']],
      ['Lời chúc', 'Lời chúc `Chúc bạn tuổi mới`: đổi màu chữ, cỡ **16**, căn giữa cả đoạn.', ['Bôi đen cả câu chúc.'], ['kc', 'Chúc bạn tuổi mới', 'co:16 mau'], ['can', 'Chúc bạn tuổi mới', 'center']],
      ['Hình trái tim', 'Chèn hình **Heart** từ **Shapes**.', ['Insert > Shapes > Heart.'], ['hinh', 'heart']],
      ['Thêm ảnh', 'Chèn một ảnh bất kì.', ['Insert > Pictures. Có sẵn vài ảnh trong Stock Images.'], ['anh']],
      ['Khung trang', 'Thêm khung viền cho cả trang.', ['Design > Page Borders.'], ['trang', 'pageBorder']],
    ]),
    W('dw-bao-tuong', 2, 'Báo tường 20/11', 'Chia cột, WordArt và ảnh như một tờ báo.', ['Columns', 'WordArt', 'Heading'], 'Lớp em thi báo tường mừng Ngày Nhà giáo Việt Nam. Bản in ra phải trông như tờ báo thật.', P('Lời ngỏ', 'Hai mươi tháng mười một lại về. Tập thể lớp 6A xin gửi tới thầy cô lời tri ân qua những trang viết nhỏ.', 'Kỉ niệm về cô', 'Em nhớ hôm trời mưa, cô che ô đưa từng bạn ra cổng. Áo cô ướt một bên vai mà cô vẫn cười.', 'Thầy dạy Tin', 'Thầy thường nói: máy tính không biết giận, sai thì mình sửa và chạy lại.', ''), [
      ['Tên tờ báo', 'Chèn **WordArt** ở đầu trang, ghi `Ơn thầy`.', ['Bấm vào đầu văn bản trước khi chèn.'], ['wa', 'Ơn thầy']],
      ['Tên từng bài', 'Áp dụng **Heading 1** cho `Lời ngỏ`, `Kỉ niệm về cô`, `Thầy dạy Tin`.', ['Bấm vào dòng rồi chọn Heading 1 trong nhóm Styles.'], ['kieu', 'Lời ngỏ', 'H1'], ['kieu', 'Kỉ niệm về cô', 'H1'], ['kieu', 'Thầy dạy Tin', 'H1']],
      ['Chia hai cột', 'Chia văn bản thành **hai cột**.', ['Layout > Columns > Two.'], ['trang', 'cols', 2]],
      ['Ảnh minh hoạ', 'Chèn một ảnh vào tờ báo.', ['Đặt con trỏ ở cuối một bài rồi chèn ảnh.'], ['anh']],
      ['Bài của em', 'Thêm bài `Điều em muốn nói` ở cuối và viết ít nhất hai câu dưới đó.', ['Gõ tên bài, nhấn Enter rồi viết tiếp.'], ['chu', 'Điều em muốn nói'], ['themdoan', 'Điều em muốn nói', 60]],
    ]),
    W('dw-cv', 2, 'CV cá nhân', 'Giới thiệu bản thân gọn trong một trang.', ['Title', 'Heading', 'Bullets', 'Table'], 'Câu lạc bộ Tin học tuyển thành viên và cần một bản giới thiệu ngắn.', P('Nguyễn Minh An', 'Học sinh lớp 7A, thích lập trình và vẽ', 'Kĩ năng', 'Lập trình Scratch', 'Gõ mười ngón', 'Làm bài trình chiếu', 'Thành tích', ''), [
      ['Tên của em', 'Đổi `Nguyễn Minh An` thành tên em, rồi áp dụng kiểu **Title** cho dòng đó.', ['Sửa tên trước. Sau đó bấm vào dòng và chọn Title.'], ['thaychu', 'Nguyễn Minh An'], ['cotitle']],
      ['Các mục', 'Áp dụng **Heading 1** cho `Kĩ năng` và `Thành tích`.', ['Dùng Styles, đừng tự phóng to chữ. Sau này đổi một chỗ là đổi hết.'], ['kieu', 'Kĩ năng', 'H1'], ['kieu', 'Thành tích', 'H1']],
      ['Danh sách kĩ năng', 'Chuyển ba kĩ năng thành danh sách gạch đầu dòng.', ['Bôi đen ba dòng rồi bấm Bullets.'], ['ds', ['Lập trình Scratch', 'Gõ mười ngón', 'Làm bài trình chiếu']]],
      ['Bảng thành tích', 'Dưới mục Thành tích, chèn bảng **2 cột, 3 hàng** có tiêu đề `Năm`, `Thành tích`, rồi điền hai hàng.', ['Mỗi hàng là một thành tích, nhỏ thôi cũng được.'], ['bangW', 3, 2], ['ob', 0, ['Năm', 'Thành tích']], ['dayb', 2]],
      ['Lề hẹp', 'Đặt lề trang **Narrow** để vừa một trang.', ['Layout > Margins > Narrow.'], ['trang', 'margin', 'narrow']],
    ]),
    W('dw-menu', 2, 'Menu quán ăn', 'Bảng giá có màu nền và chữ nổi bật.', ['Table', 'Page Color', 'Font'], 'Quán cơm nhà bạn Hà đang dùng thực đơn viết tay. Em thiết kế lại cho đẹp và dễ đọc.', P('QUÁN CƠM NHÀ HÀ', 'Mở cửa từ 10 giờ đến 20 giờ', '', 'Cảm ơn quý khách'), [
      ['Tên quán', '`QUÁN CƠM NHÀ HÀ`: in đậm, cỡ **28**, đổi màu, căn giữa.', ['Tên quán phải nhìn thấy từ xa.'], ['kc', 'QUÁN CƠM NHÀ HÀ', 'dam co:28 mau'], ['can', 'QUÁN CƠM NHÀ HÀ', 'center']],
      ['Bảng món', 'Ở dòng trống, chèn bảng **2 cột, 5 hàng**, hàng đầu ghi `Món`, `Giá`.', ['Insert > Table 2x5.'], ['bangW', 5, 2], ['ob', 0, ['Món', 'Giá']]],
      ['Điền món', 'Điền bốn món và giá.', ['Giá ghi đủ, ví dụ 35.000.'], ['dayb', 4]],
      ['Tô hàng đầu', 'Tô nền cho hàng đầu của bảng.', ['Dùng Shading.'], ['nenb']],
      ['Màu trang', 'Chọn một màu nền nhạt cho trang.', ['Design > Page Color. Nền nhạt thì chữ mới dễ đọc.'], ['trang', 'pageColor']],
    ]),
    W('dw-bao-cao', 3, 'Báo cáo thực hành', 'Heading, mục lục tự động, đầu trang và số trang.', ['Heading', 'Table of Contents', 'Header', 'Page Number'], 'Báo cáo dài mà không có mục lục thì rất khó tìm. Word làm mục lục giúp em, miễn là em dùng Heading.', P('Báo cáo thực hành: Cây đậu cần gì để lớn?', 'Mục đích', 'Tìm hiểu ánh sáng ảnh hưởng tới cây đậu như thế nào.', 'Cách làm', 'Trồng ba chậu đậu: một chậu ngoài nắng, một chậu trong nhà, một chậu trong tủ tối. Tưới nước như nhau trong bảy ngày.', 'Kết quả', 'Chậu ngoài nắng cao 12 cm, lá xanh. Chậu trong nhà cao 14 cm nhưng thân yếu. Chậu trong tủ có lá vàng.', 'Kết luận', ''), [
      ['Tên báo cáo', 'Áp dụng kiểu **Title** cho dòng đầu.', ['Bấm vào dòng rồi chọn Title.'], ['kieu', 'Báo cáo thực hành', 'title']],
      ['Bốn phần', 'Áp dụng **Heading 1** cho `Mục đích`, `Cách làm`, `Kết quả`, `Kết luận`.', ['Giữ Ctrl để chọn nhiều dòng, hoặc làm từng dòng.'], ['kieu', 'Mục đích', 'H1'], ['kieu', 'Cách làm', 'H1'], ['kieu', 'Kết quả', 'H1'], ['kieu', 'Kết luận', 'H1']],
      ['Viết kết luận', 'Viết ít nhất hai câu dưới `Kết luận`.', ['Trả lời câu hỏi ở tên báo cáo: cây đậu cần gì?'], ['themdoan', 'Kết luận', 60]],
      ['Đầu trang và số trang', 'Đầu trang ghi `Nhóm 2 lớp 7A`. Thêm số trang.', ['Insert > Header > Blank, rồi Insert > Page Number.'], ['dautrang', 'Nhóm 2 lớp 7A'], ['sotrang']],
      ['Mục lục', 'Chèn mục lục tự động ở gần đầu báo cáo.', ['References > Table of Contents > Automatic Table 1. Đặt con trỏ sau dòng tên báo cáo.'], ['mucluc']],
    ]),
    W('dw-tap-chi', 3, 'Tạp chí học sinh', 'Trang ngang ba cột, ảnh và chữ nghệ thuật.', ['Orientation', 'Columns', 'Pictures'], 'Câu lạc bộ Truyền thông ra số đầu tiên. Trang tạp chí cần nhiều cột và khoảng thở.', P('Câu chuyện bìa', 'Đội robot của trường vừa đem về huy chương bạc. Phía sau tấm huy chương là ba tháng sửa đi sửa lại một cánh tay gắp.', 'Mẹo học tập', 'Học 25 phút rồi nghỉ 5 phút. Bạn sẽ nhớ lâu hơn ngồi liền hai tiếng.', 'Góc sáng tạo', 'Chai nhựa cũ cắt đôi là có ngay hai chậu cây.', ''), [
      ['Trang nằm ngang', 'Đổi hướng giấy sang **Landscape**.', ['Layout > Orientation.'], ['trang', 'orient', 'landscape']],
      ['Tên tạp chí', 'Chèn **WordArt** ghi `Tuổi Xanh`.', ['Đặt con trỏ ở đầu văn bản.'], ['wa', 'Tuổi Xanh']],
      ['Tên bài', 'Áp dụng **Heading 2** cho `Câu chuyện bìa`, `Mẹo học tập`, `Góc sáng tạo`.', ['Heading 2 nhỏ hơn Heading 1 một bậc.'], ['kieu', 'Câu chuyện bìa', 'H2'], ['kieu', 'Mẹo học tập', 'H2'], ['kieu', 'Góc sáng tạo', 'H2']],
      ['Ba cột', 'Chia thành **ba cột**.', ['Layout > Columns > Three.'], ['trang', 'cols', 3]],
      ['Ảnh và nền', 'Chèn một ảnh và chọn màu nền trang.', ['Chọn màu nền thật nhạt.'], ['anh'], ['trang', 'pageColor']],
    ]),
    W('dw-chung-nhan', 2, 'Giấy chứng nhận', 'Trang ngang có khung, chữ trang trọng.', ['Page Borders', 'Font', 'Landscape'], 'Lớp em tổ chức cuộc thi gõ phím nhanh. Ban tổ chức cần mẫu giấy chứng nhận.', P('GIẤY CHỨNG NHẬN', 'Ban tổ chức chứng nhận em', 'Trần Bảo Ngọc', 'đã đạt giải Nhất cuộc thi Gõ phím nhanh', 'Trưởng ban tổ chức'), [
      ['Trang ngang có khung', 'Đổi sang **Landscape** và thêm **Page Borders**.', ['Layout > Orientation, rồi Design > Page Borders.'], ['trang', 'orient', 'landscape'], ['trang', 'pageBorder']],
      ['Tiêu đề', '`GIẤY CHỨNG NHẬN`: in đậm, cỡ **36**, đổi màu, căn giữa.', ['Gõ 36 vào ô Font Size rồi nhấn Enter.'], ['kc', 'GIẤY CHỨNG NHẬN', 'dam co:36 mau'], ['can', 'GIẤY CHỨNG NHẬN', 'center']],
      ['Tên người nhận', '`Trần Bảo Ngọc`: phông **Times New Roman**, cỡ **28**, in nghiêng, căn giữa.', ['Chọn phông ở ô Font.'], ['kc', 'Trần Bảo Ngọc', 'phong:times co:28 nghieng'], ['can', 'Trần Bảo Ngọc', 'center']],
      ['Các dòng còn lại', 'Căn giữa hai dòng nội dung, căn phải dòng `Trưởng ban tổ chức`.', ['Ctrl+E căn giữa, Ctrl+R căn phải.'], ['can', 'Ban tổ chức chứng nhận', 'center'], ['can', 'đã đạt giải Nhất', 'center'], ['can', 'Trưởng ban tổ chức', 'right']],
      ['Ngôi sao', 'Chèn một hình **ngôi sao**.', ['Insert > Shapes > Star: 5 Points.'], ['hinh', 'star']],
    ]),
    W('dw-thu-moi', 4, 'Thư mời hàng loạt', 'Một mẫu thư, nhiều người nhận, nhờ Mail Merge.', ['Mail Merge', 'Merge Field', 'Preview'], 'Lớp có 48 phụ huynh. Không ai muốn gõ 48 lá thư. Trộn thư giúp em chỉ viết một lần.', P('THƯ MỜI HỌP PHỤ HUYNH', 'Kính gửi: ', 'Trân trọng kính mời phụ huynh em: ', 'Tới dự buổi họp lúc 8 giờ sáng chủ nhật tại phòng học của lớp.'), [
      ['Tiêu đề', 'Dòng đầu in đậm, cỡ **18**, căn giữa.', ['Như các dự án trước.'], ['kc', 'THƯ MỜI HỌP PHỤ HUYNH', 'dam co:18'], ['can', 'THƯ MỜI HỌP PHỤ HUYNH', 'center']],
      ['Chọn danh sách', 'Ở thẻ **Mailings**, chọn danh sách có sẵn `MoiHop_PhuHuynh`.', ['Select Recipients > Use an Existing List.'], ['mm', 'list']],
      ['Chèn trường', 'Sau `Kính gửi:` chèn trường **PhuHuynh**. Sau `phụ huynh em:` chèn trường **HocSinh**.', ['Bấm vào cuối dòng trước, rồi Insert Merge Field.', 'Trường hiện trong dấu « ». Đừng tự gõ tay dấu đó.'], ['tron', ['PhuHuynh', 'HocSinh']]],
      ['Xem thử', 'Bấm **Preview Results** để xem thư của từng người.', ['Dùng hai mũi tên bên cạnh để xem người tiếp theo.'], ['mm', 'previewed']],
      ['Hoàn tất', 'Bấm **Finish & Merge** để tạo tất cả thư.', ['Chọn Edit Individual Documents.'], ['mm', 'merged']],
    ]),
    ...THEM_WORD(W, P),
  ].sort((a, b) => a.lv - b.lv);
}

function DUAN_PPT(makeSlide) {
  const { tao } = DuAn, S = makeSlide, Q = (...a) => tao(a[0], 'ppt', ...a.slice(1)), bai = (L, theme = 'office') => () => ({ theme, slides: L.map((x, i) => S(i ? 'titleContent' : 'title', x)) });
  const T = (title, subtitle) => ({ title, subtitle }), N = (title, body = '') => ({ title, body });
  const cuoi = [['Chuyển trang', 'Chọn một hiệu ứng ở thẻ **Transitions** và áp dụng cho mọi trang.', ['Chọn Fade rồi bấm Apply To All.'], ['cs']], ['Trình chiếu thử', 'Nhấn **F5** để xem bài từ đầu. Nhấn Esc để thoát.', ['Vừa xem vừa tự hỏi: chữ có đủ to không?'], ['chieu']]];
  return [
    Q('dp-ban-than', 1, 'Giới thiệu bản thân', 'Ba trang về em, có ảnh và chủ đề màu.', ['Title', 'New Slide', 'Theme'], 'Ngày đầu vào câu lạc bộ, mỗi bạn có một phút giới thiệu. Ba trang chiếu là vừa đủ.', bai([T('', '')]), [
      ['Trang mở đầu', 'Gõ `Xin chào, em là` và tên em vào tiêu đề. Dòng phụ ghi lớp của em.', ['Bấm vào chỗ "Click to add title".'], ['td', 1, 'Xin chào'], ['phu', 1]],
      ['Hai trang nữa', 'Thêm hai trang **Title and Content**.', ['Home > New Slide, hoặc Ctrl+M.'], ['st', 3]],
      ['Sở thích và ước mơ', 'Trang 2 có tiêu đề `Sở thích` và ít nhất 3 ý. Trang 3 có tiêu đề `Ước mơ` và ít nhất 2 ý.', ['Mỗi ý một dòng, ngắn thôi.'], ['td', 2, 'Sở thích'], ['y', 2, 3], ['td', 3, 'Ước mơ'], ['y', 3, 2]],
      ['Áo mới cho bài', 'Chọn một **Theme** và chèn một ảnh vào trang 2.', ['Theme ở thẻ Design, ảnh ở Insert > Pictures.'], ['chude'], ['ap', 2]],
      cuoi[1],
    ]),
    Q('dp-truong-em', 1, 'Giới thiệu trường em', 'Bốn trang có ảnh và hiệu ứng chuyển trang.', ['Pictures', 'Layout', 'Transitions'], 'Đoàn khách tới thăm trường và em được chọn giới thiệu.', bai([T('Trường em', 'Nơi em lớn lên mỗi ngày'), N('Lịch sử', 'Thành lập năm 1995\nHiện có 30 lớp')]), [
      ['Thêm trang', 'Thêm hai trang: `Phòng học` và `Hoạt động`.', ['Ctrl+M để thêm trang rồi gõ tiêu đề.'], ['st', 4], ['td', 3, 'Phòng học'], ['td', 4, 'Hoạt động']],
      ['Viết nội dung', 'Trang 3 và trang 4, mỗi trang ít nhất 3 ý.', ['Viết cụm từ, không viết cả đoạn văn.'], ['y', 3, 3], ['y', 4, 3]],
      ['Chèn ảnh', 'Chèn ảnh vào trang 1 và trang 3.', ['Kéo góc ảnh để đổi cỡ, đừng kéo cạnh vì ảnh sẽ méo.'], ['ap', 1], ['ap', 3]],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-danh-lam', 2, 'Danh lam thắng cảnh Việt Nam', 'Giới thiệu ba nơi em muốn tới.', ['Pictures', 'Animations', 'Notes'], 'Em là hướng dẫn viên nhí. Hãy làm khán giả muốn xách ba lô lên và đi.', bai([T('Việt Nam tươi đẹp', 'Ba nơi em muốn tới'), N('Vịnh Hạ Long'), N('Phố cổ Hội An'), N('Đồng bằng sông Cửu Long')]), [
      ['Nội dung ba nơi', 'Trang 2, 3, 4: mỗi nơi ít nhất 2 ý.', ['Ở đâu? Có gì đặc biệt?'], ['y', 2, 2], ['y', 3, 2], ['y', 4, 2]],
      ['Ảnh cho từng nơi', 'Chèn ảnh vào trang 2, 3 và 4.', ['Dùng ảnh có sẵn, hoặc ảnh trong máy của em.'], ['ap', 2], ['ap', 3], ['ap', 4]],
      ['Chủ đề và hiệu ứng', 'Chọn **Theme**. Ở trang 2, thêm **Animation** cho ảnh hoặc ô chữ.', ['Bấm chọn đối tượng trước, rồi vào thẻ Animations.'], ['chude'], ['hu', 2]],
      ['Lời thuyết minh', 'Viết ghi chú cho trang 2: điều em sẽ nói khi chiếu trang này.', ['Gõ vào ô "Click to add notes" bên dưới trang.'], ['gc', 2]],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-san-pham', 2, 'Giới thiệu sản phẩm', 'Thuyết trình về một món đồ em tự nghĩ ra.', ['Shapes', 'Bố cục', 'Transitions'], 'Em nghĩ ra một chiếc cặp biết nhắc mang sách. Làm sao để mọi người hiểu và muốn mua?', bai([T('Cặp Nhắc Bài', 'Không bao giờ quên sách nữa')]), [
      ['Bốn trang', 'Thêm ba trang: `Vấn đề`, `Giải pháp`, `Giá bán`.', ['Đây là thứ tự kể chuyện hay dùng khi giới thiệu sản phẩm.'], ['st', 4], ['td', 2, 'Vấn đề'], ['td', 3, 'Giải pháp'], ['td', 4, 'Giá bán']],
      ['Viết ngắn', 'Trang 2 và 3 có ít nhất 2 ý. Không trang nào quá 5 ý.', ['Mỗi ý khoảng bảy chữ.'], ['y', 2, 2], ['y', 3, 2], ['ngan', 5]],
      ['Hình khối', 'Ở trang 4, thêm hai hình có ghi chữ, mỗi hình là một gói giá.', ['Insert > Shapes. Bấm đúp vào hình để gõ chữ.'], ['hp', 4, 2, 1]],
      ['Hoàn thiện', 'Chọn **Theme** và chèn ảnh ở trang 1.', ['Trang đầu quyết định người xem có chú ý hay không.'], ['chude'], ['ap', 1]],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-o-chu', 3, 'Trò chơi ô chữ', 'Bấm ô nào mở câu hỏi đó, rồi quay lại bảng.', ['Shapes', 'Link to Slide', 'Bố cục'], 'Buổi sinh hoạt lớp cần một trò chơi. Bốn ô trên bảng, mỗi ô giấu một câu hỏi.', bai([T('Ô chữ bí mật', 'Chọn một ô để mở câu hỏi'), N('Câu 1', 'Thiết bị nào dùng để di chuyển con trỏ?'), N('Câu 2', 'Phím nào để xuống dòng?'), N('Câu 3', 'Biểu tượng thùng rác dùng để làm gì?'), N('Câu 4', 'Muốn lưu tệp thì nhấn tổ hợp phím nào?')]), [
      ['Bốn ô trên bảng', 'Ở trang 1, thêm bốn hình có ghi số 1, 2, 3, 4.', ['Vẽ một hình, gõ số, rồi Ctrl+C, Ctrl+V ba lần và sửa số.'], ['hp', 1, 4, 1]],
      ['Gắn liên kết', 'Gắn mỗi ô tới đúng trang câu hỏi bằng **Link to Slide**.', ['Bấm chọn ô, Insert > Link to Slide, chọn trang.'], ['lk', 1, 4]],
      ['Nút quay lại', 'Ở mỗi trang 2, 3, 4, 5, thêm một hình ghi `Về bảng` và gắn liên kết về trang 1.', ['Làm xong ở trang 2 rồi sao chép sang các trang khác, liên kết được giữ nguyên.'], ['lk', 2, 1], ['lk', 3, 1], ['lk', 4, 1], ['lk', 5, 1]],
      ['Trang trí', 'Chọn **Theme** cho cả bài.', ['Chọn mẫu có chữ rõ.'], ['chude']],
      ['Chơi thử', 'Nhấn **F5** và bấm thử từng ô.', ['Nếu bấm ra ngoài ô, máy sẽ chuyển sang trang kế tiếp.'], ['chieu']],
    ]),
    Q('dp-do-vui', 3, 'Đố vui có thưởng', 'Đáp án đúng, sai dẫn tới trang khác nhau.', ['Link to Slide', 'Animations', 'Shapes'], 'Người chơi bấm vào đáp án. Đúng thì sang trang chúc mừng, sai thì được thử lại.', bai([T('Đố vui Tin học', 'Bấm để bắt đầu'), { title: 'CPU được ví như gì của máy tính?', body: '' }, N('Đúng rồi!', 'CPU là bộ não của máy tính'), N('Chưa đúng', 'Em thử lại nhé')]), [
      ['Ba đáp án', 'Ở trang 2, thêm ba hình ghi ba đáp án: Bộ não, Trái tim, Đôi chân.', ['Mỗi hình là một đáp án.'], ['hp', 2, 3, 1]],
      ['Đường đi của đáp án', 'Gắn đáp án đúng tới trang 3, hai đáp án sai tới trang 4.', ['Chọn từng hình rồi Insert > Link to Slide.'], ['lk', 2, 3]],
      ['Thử lại', 'Ở trang 4, thêm hình `Thử lại` gắn liên kết về trang 2.', ['Người chơi không nên bị kẹt ở trang này.'], ['lk', 4, 1]],
      ['Chúc mừng', 'Ở trang 3, đổi nền và thêm **Animation** cho tiêu đề.', ['Design > Format Background. Sau đó chọn tiêu đề và vào thẻ Animations.'], ['nen', 3], ['hu', 3]],
      cuoi[1],
    ]),
    Q('dp-truyen-tranh', 3, 'Truyện tranh tương tác', 'Người đọc tự chọn cái kết.', ['Shapes', 'Link to Slide', 'Kể chuyện'], 'Bạn Tí nhặt được một chiếc ví. Trả lại hay giữ? Người đọc sẽ quyết định câu chuyện.', bai([T('Chiếc ví rơi', 'Truyện do em chọn cái kết'), N('Tí nhặt được một chiếc ví'), N('Tí trả lại chiếc ví'), N('Tí giữ chiếc ví')]), [
      ['Viết truyện', 'Trang 2, 3, 4: mỗi trang ít nhất 2 câu kể chuyện.', ['Trang 2 mở đầu, trang 3 và 4 là hai cái kết.'], ['y', 2, 2], ['y', 3, 2], ['y', 4, 2]],
      ['Hình cho truyện', 'Chèn ảnh vào trang 2.', ['Có thể dùng Shapes để vẽ nhân vật.'], ['ap', 2]],
      ['Hai lựa chọn', 'Ở trang 2, thêm hai hình: `Trả lại` và `Giữ lấy`, gắn liên kết tới trang 3 và trang 4.', ['Vẽ hình, gõ chữ, rồi Link to Slide.'], ['hp', 2, 2, 1], ['lk', 2, 2]],
      ['Đọc lại từ đầu', 'Ở trang 3 và 4, thêm hình `Đọc lại` gắn về trang 1.', ['Sao chép hình từ trang 3 sang trang 4.'], ['lk', 3, 1], ['lk', 4, 1]],
      cuoi[1],
    ]),
    Q('dp-an-toan', 2, 'An toàn Internet', 'Bài tuyên truyền ngắn, rõ, dễ nhớ.', ['Bố cục', 'Animations', 'Notes'], 'Tuần tới là tuần An toàn mạng. Em sẽ nói với các em lớp 3 trong năm phút.', bai([T('An toàn trên Internet', 'Năm phút để tự bảo vệ mình')]), [
      ['Ba lời khuyên', 'Thêm ba trang, mỗi trang có tiêu đề là một lời khuyên.', ['Ví dụ: Không cho ai mật khẩu.'], ['st', 4], ['td', 2], ['td', 3], ['td', 4]],
      ['Giải thích ngắn', 'Mỗi trang 2, 3, 4 có ít nhất 2 ý, không quá 4 ý.', ['Người nghe là các em nhỏ, dùng câu thật đơn giản.'], ['y', 2, 2], ['y', 3, 2], ['y', 4, 2], ['ngan', 4]],
      ['Hiện từng phần', 'Trang 2 có ít nhất hai đối tượng có **Animation**.', ['Chọn tiêu đề rồi chọn hiệu ứng, sau đó tới ô nội dung.'], ['hu', 2, 2]],
      ['Lời nói', 'Viết ghi chú cho trang 1 và trang 4.', ['Ghi chú chỉ người nói nhìn thấy.'], ['gc', 1], ['gc', 4]],
      ['Chủ đề', 'Chọn một **Theme** có chữ rõ trên nền.', ['Đứng xa màn hình vài bước để thử đọc.'], ['chude']],
      cuoi[1],
    ]),
    Q('dp-quang-cao', 3, 'Quảng cáo sản phẩm', 'Bài tự chạy như một đoạn phim ngắn.', ['Transitions', 'Animations', 'Format Background'], 'Quảng cáo ở sảnh trường chạy không có người nói. Hình và chuyển động phải tự kể chuyện.', bai([T('Nước ép Mặt Trời', 'Mát từ ngụm đầu tiên'), N('Cam tươi vắt mỗi sáng'), N('Chỉ 15.000 đồng')]), [
      ['Nền nổi bật', 'Đổi nền cả ba trang.', ['Design > Format Background, đổi xong bấm Apply to All cũng được.'], ['nen', 1], ['nen', 2], ['nen', 3]],
      ['Hình ảnh', 'Chèn ảnh vào trang 1 và trang 2.', ['Ảnh lớn hiệu quả hơn nhiều ảnh nhỏ.'], ['ap', 1], ['ap', 2]],
      ['Chuyển động', 'Mỗi trang có ít nhất một **Animation**.', ['Đừng dùng quá nhiều loại hiệu ứng trong một bài.'], ['hu', 1], ['hu', 2], ['hu', 3]],
      ['Lời kêu gọi', 'Trang 3 thêm một hình ghi lời kêu gọi, ví dụ `Ghé quầy số 2`.', ['Người xem cần biết phải làm gì tiếp theo.'], ['hp', 3, 1, 1]],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-khoi-nghiep', 4, 'Thuyết trình khởi nghiệp', 'Sáu trang đủ thuyết phục ban giám khảo.', ['Cấu trúc bài', 'Shapes', 'Notes', 'Transitions'], 'Cuộc thi Ý tưởng nhỏ cho mỗi nhóm ba phút. Ban giám khảo muốn biết: vấn đề gì, ai cần, làm thế nào.', bai([T('', '')]), [
      ['Tên dự án', 'Trang 1: tên dự án và tên nhóm.', ['Tên ngắn, dễ nhớ.'], ['td', 1], ['phu', 1]],
      ['Khung sáu trang', 'Thêm năm trang với tiêu đề: `Vấn đề`, `Giải pháp`, `Khách hàng`, `Chi phí`, `Kế hoạch`.', ['Gõ hết tiêu đề trước rồi mới viết nội dung.'], ['st', 6], ['td', 2, 'Vấn đề'], ['td', 3, 'Giải pháp'], ['td', 4, 'Khách hàng'], ['td', 5, 'Chi phí'], ['td', 6, 'Kế hoạch']],
      ['Nội dung', 'Trang 2 tới 5, mỗi trang ít nhất 2 ý. Không trang nào quá 5 ý.', ['Có con số cụ thể sẽ thuyết phục hơn.'], ['y', 2, 2], ['y', 3, 2], ['y', 4, 2], ['y', 5, 2], ['ngan', 5]],
      ['Sơ đồ kế hoạch', 'Ở trang 6, dùng ba hình có chữ để vẽ ba bước thực hiện.', ['Xếp ba hình thẳng hàng từ trái sang phải.'], ['hp', 6, 3, 1]],
      ['Tập nói', 'Viết ghi chú cho trang 1 và trang 3. Chọn **Theme**.', ['Ghi ý chính, đừng chép cả bài nói.'], ['gc', 1], ['gc', 3], ['chude']],
      cuoi[0], cuoi[1],
    ]),
    ...THEM_PPT(Q, T, N, bai, cuoi),
  ].sort((a, b) => a.lv - b.lv);
}
// ================= 30 dự án thêm ở 2.26: việc thật ở nhà, ở lớp, ở câu lạc bộ =================
function THEM_EXCEL(X, O) {
  return [
    X('dx-diem-danh', 1, 'Sổ điểm danh', 'Đếm buổi có mặt bằng COUNTIF.', ['COUNTIF', 'Căn giữa', 'Conditional Formatting'], 'Câu lạc bộ cờ vua ghi dấu x vào buổi có mặt. Cuối tuần, thầy muốn biết ai đi đủ.', O(`Họ tên|T2|T3|T4|T5|T6|Có mặt
Minh An|x|x|x|x|x
Bảo Ngọc|x||x|x|x
Gia Huy|x|x|||x
Thu Hà|x|x|x|x|
Quốc Bảo||x||x|`, { colW: { A: 130, B: 44, C: 44, D: 44, E: 44, F: 44 } }), [
      ['Đếm cho bạn đầu tiên', 'Ở ô **G2**, đếm số dấu `x` của Minh An bằng **COUNTIF**.', ['COUNTIF đếm những ô giống điều em đưa ra.', 'Gõ `=COUNTIF(B2:F2,"x")`.'], ['ct', 'G2', '=COUNTIF(B2:F2,"x")', 'COUNTIF']],
      ['Cả câu lạc bộ', 'Chép công thức xuống **G3:G6**.', ['Kéo chấm vuông ở góc ô G2.'], ['ct', 'G2:G6', '=COUNTIF(B2:F2,"x")', 'COUNTIF']],
      ['Dấu x nằm giữa ô', 'Căn giữa vùng **B1:G6**.', ['Chọn vùng rồi bấm Center ở thẻ Home.'], ['dd', 'B1:G6', 'giua']],
      ['Ai vắng nhiều?', 'Dùng **Conditional Formatting** tô màu **G2:G6** nếu nhỏ hơn 4 buổi.', ['Highlight Cells > Less Than, nhập 4.'], ['dk', 'G2:G6', 'lt', 4]],
      ['Trình bày', 'In đậm, tô nền **A1:G1** và kẻ khung **A1:G6**.', ['Bold, Fill Color, rồi Borders > All Borders.'], ['dd', 'A1:G1', 'b nen'], ['dd', 'A1:G6', 'vien']],
    ]),
    X('dx-thoi-tiet', 1, 'Nhật kí thời tiết', 'Tìm ngày nóng nhất và vẽ đường nhiệt độ.', ['MAX', 'MIN', 'AVERAGE', 'Biểu đồ đường'], 'Em đo nhiệt độ sân trường lúc 10 giờ mỗi ngày. Nhìn vào đường vẽ sẽ thấy tuần này nóng lên hay mát đi.', O(`Ngày|Nhiệt độ
Thứ hai|29
Thứ ba|31
Thứ tư|33
Thứ năm|34
Thứ sáu|30
Thứ bảy|28
Cao nhất
Thấp nhất
Trung bình`), [
      ['Ngày nóng nhất', 'Ở ô **B8**, tìm nhiệt độ cao nhất bằng **MAX**.', ['MAX nghĩa là lớn nhất. Gõ `=MAX(B2:B7)`.'], ['ct', 'B8', '=MAX(B2:B7)', 'MAX']],
      ['Ngày mát nhất', 'Ở ô **B9**, tìm nhiệt độ thấp nhất bằng **MIN**.', ['Giống MAX, chỉ đổi tên hàm.'], ['ct', 'B9', '=MIN(B2:B7)', 'MIN']],
      ['Trung bình cả tuần', 'Ở ô **B10**, tính trung bình bằng **AVERAGE**.', ['Cẩn thận: chỉ chọn B2:B7, đừng chọn cả B8, B9.'], ['ct', 'B10', '=AVERAGE(B2:B7)', 'AVERAGE']],
      ['Đường nhiệt độ', 'Vẽ **biểu đồ đường** từ **A1:B7** và đặt tên.', ['Chọn A1:B7, Insert > Line Chart.'], ['bd', 'line', 'A1:B7'], ['tenbd']],
      ['Làm nổi ba dòng cuối', 'In đậm và tô nền **A8:B10**.', ['Chọn vùng, Bold, Fill Color.'], ['dd', 'A8:B10', 'b nen']],
    ]),
    X('dx-nau-an', 1, 'Nấu ăn cho nhiều người', 'Đổi số người, nguyên liệu tự tính lại.', ['Tham chiếu tuyệt đối', 'Phép nhân'], 'Công thức phở cuốn viết cho một người. Hôm nay cả tổ sang nhà, em chỉ muốn sửa đúng một ô.', O(`Số người|6
Nguyên liệu|Cho 1 người|Cần mua|Đơn vị
Bánh phở|100||gam
Thịt bò|80||gam
Rau thơm|30||gam
Nước chấm|40||ml
Bánh đa nem|3||cái`), [
      ['Nguyên liệu đầu tiên', 'Ở ô **C3**, lấy lượng cho một người nhân số người ở **B1**. Khoá B1 bằng dấu $.', ['Nhấn F4 khi con trỏ đang ở B1 trong công thức để thêm dấu $.', 'Gõ `=B3*$B$1`.'], ['ct', 'C3', '=B3*$B$1']],
      ['Những thứ còn lại', 'Chép công thức xuống **C4:C7**.', ['Nhờ có $ nên B1 không bị trôi khi kéo.'], ['ct', 'C3:C7', '=B3*$B$1']],
      ['Khách tới thêm', 'Sửa số người ở **B1** thành `10` và xem cột C tự đổi.', ['Bấm vào B1, gõ 10, nhấn Enter.'], ['gt', 'B1', 10]],
      ['Ô cần sửa', 'Tô nền và in đậm **A1:B1** để ai cũng biết đó là ô được sửa.', ['Fill Color màu vàng nhạt là dễ thấy nhất.'], ['dd', 'A1:B1', 'b nen']],
    ]),
    X('dx-heo-dat', 2, 'Heo đất tiết kiệm', 'Theo dõi mục tiêu mua sách bằng phần trăm.', ['SUM', 'Phần trăm', 'IF'], 'Em muốn mua bộ sách 480.000 đồng. Mỗi tuần bỏ heo một ít, bảng này cho biết còn bao xa.', O(`Mục tiêu|480000
Tuần|Bỏ heo|Cộng dồn|Đã đạt|Lời nhắn
1|50000
2|70000
3|40000
4|90000
5|120000
6|110000`), [
      ['Tuần một', 'Ở ô **C3**, cộng dồn từ tuần 1 tới tuần đó: dùng **SUM** với ô đầu bị khoá.', ['Ô đầu đứng yên, ô cuối chạy theo.', 'Gõ `=SUM($B$3:B3)`.'], ['ct', 'C3', '=SUM($B$3:B3)', 'SUM']],
      ['Các tuần sau', 'Chép xuống **C4:C8**.', ['Kéo xong, bấm vào C5 để xem vùng cộng dài ra thế nào.'], ['ct', 'C3:C8', '=SUM($B$3:B3)', 'SUM']],
      ['Được mấy phần trăm', 'Ở **D3:D8**, lấy cộng dồn chia mục tiêu **B1**, hiện dạng phần trăm.', ['`=C3/$B$1`, rồi bấm Percent Style.'], ['ct', 'D3:D8', '=C3/$B$1'], ['dd', 'D3:D8', 'phantram']],
      ['Lời nhắn', 'Ở **E3:E8**, ghi `Mua được rồi` nếu cộng dồn đủ mục tiêu, còn lại ghi `Cố lên`.', ['`=IF(C3>=$B$1,"Mua được rồi","Cố lên")`'], ['ct', 'E3:E8', '=IF(C3>=$B$1,"Mua được rồi","Cố lên")', 'IF']],
      ['Biểu đồ', 'Vẽ **biểu đồ cột** từ **A2:B8** và đặt tên.', ['Chọn A2:B8 rồi Insert > Column Chart.'], ['bd', 'column', 'A2:B8'], ['tenbd']],
    ]),
    X('dx-khao-sat', 2, 'Khảo sát môn yêu thích', 'Đếm phiếu, tính phần trăm, vẽ biểu đồ tròn.', ['COUNTIF', 'Phần trăm', 'Biểu đồ tròn'], 'Mười bạn đã trả lời câu hỏi "Em thích môn nào nhất?". Em sẽ biến mười câu trả lời thành một hình dễ hiểu.', O(`Bạn|Chọn||Môn|Số phiếu|Tỉ lệ
An|Tin học||Tin học
Ngọc|Mĩ thuật||Mĩ thuật
Huy|Thể dục||Thể dục
Hà|Tin học||Âm nhạc
Bảo|Tin học||Tổng
Linh|Âm nhạc
Nam|Thể dục
Mai|Mĩ thuật
Tú|Tin học
Vy|Mĩ thuật`), [
      ['Đếm phiếu', 'Ở **E2:E5**, đếm số bạn chọn từng môn bằng **COUNTIF**. Khoá vùng **B2:B11**.', ['Điều cần đếm đã có ở cột D, không cần gõ lại tên môn.', '`=COUNTIF($B$2:$B$11,D2)`'], ['ct', 'E2:E5', '=COUNTIF($B$2:$B$11,D2)', 'COUNTIF']],
      ['Kiểm tra tổng', 'Ở ô **E6**, cộng số phiếu. Kết quả phải bằng số bạn.', ['`=SUM(E2:E5)`. Nếu không ra 10 thì có chỗ sai.'], ['ct', 'E6', '=SUM(E2:E5)', 'SUM']],
      ['Tỉ lệ', 'Ở **F2:F5**, lấy số phiếu chia tổng, hiện dạng phần trăm.', ['`=E2/$E$6`'], ['ct', 'F2:F5', '=E2/$E$6'], ['dd', 'F2:F5', 'phantram']],
      ['Biểu đồ tròn', 'Vẽ **biểu đồ tròn** từ **D2:E5** và đặt tên.', ['Biểu đồ tròn hợp khi muốn cho thấy từng phần của một tổng.'], ['bd', 'pie', 'D2:E5'], ['tenbd']],
    ]),
    X('dx-hoa-don', 2, 'Hoá đơn siêu thị', 'Giảm giá theo phần trăm và làm tròn tiền.', ['Phần trăm', 'ROUND', 'SUM'], 'Tờ hoá đơn dài ngoằng ghi "giảm 15%". Em tự tính lại để biết siêu thị tính có đúng không.', O(`Món|Giá|Số lượng|Giảm|Sau giảm|Phải trả
Sữa tươi|32500|4|10%
Bánh quy|27900|2|15%
Táo (kg)|64900|1.5|0%
Trứng (vỉ)|35700|1|5%
Nước rửa tay|48300|2|20%
Cộng`), [
      ['Tiền sau khi giảm', 'Ở **E2:E6**, tính giá × số lượng × (1 - phần trăm giảm).', ['Giảm 10% nghĩa là chỉ trả 90%, tức 1 - 10%.', '`=B2*C2*(1-D2)`'], ['ct', 'E2:E6', '=B2*C2*(1-D2)']],
      ['Làm tròn tới trăm đồng', 'Ở **F2:F6**, làm tròn cột E tới hàng trăm bằng **ROUND**.', ['ROUND(số, -2) làm tròn tới hàng trăm.', '`=ROUND(E2,-2)`'], ['ct', 'F2:F6', '=ROUND(E2,-2)', 'ROUND']],
      ['Cộng hoá đơn', 'Ở ô **F7**, tính tổng phải trả.', ['`=SUM(F2:F6)`'], ['ct', 'F7', '=SUM(F2:F6)', 'SUM']],
      ['Giống hoá đơn thật', 'Cho **E2:F7** có dấu phân cách hàng nghìn, in đậm **A7:F7**, kẻ khung **A1:F7**.', ['Comma Style, Bold, All Borders.'], ['dd', 'E2:F7', 'so'], ['dd', 'A7:F7', 'b'], ['dd', 'A1:F7', 'vien']],
    ]),
    X('dx-cham-trac-nghiem', 3, 'Máy chấm trắc nghiệm', 'So bài làm với đáp án, tính điểm, xếp hạng.', ['IF', 'SUM', 'RANK'], 'Cô có bài của bốn bạn và một hàng đáp án. Em làm bảng chấm xong trong chớp mắt.', O(`|Câu 1|Câu 2|Câu 3|Câu 4|Câu 5||Câu 1|Câu 2|Câu 3|Câu 4|Câu 5|Điểm|Hạng
Đáp án|A|C|B|D|A
Minh An|A|C|B|A|A
Bảo Ngọc|A|C|B|D|A
Gia Huy|B|C|D|D|C
Thu Hà|A|B|B|D|A`, { colW: { A: 90, B: 52, C: 52, D: 52, E: 52, F: 52, G: 16, H: 52, I: 52, J: 52, K: 52, L: 52 } }), [
      ['Chấm một ô', 'Ở ô **H3**, ghi `2` nếu **B3** giống đáp án **B2**, còn lại ghi `0`. Khoá hàng 2.', ['Chỉ khoá số hàng: B$2. Khi kéo sang phải, cột vẫn đổi.', '`=IF(B3=B$2,2,0)`'], ['ct', 'H3', '=IF(B3=B$2,2,0)', 'IF']],
      ['Chấm cả lớp', 'Chép công thức ra **H3:L6**.', ['Kéo sang phải tới L3, rồi kéo xuống L6.'], ['ct', 'H3:L6', '=IF(B3=B$2,2,0)', 'IF']],
      ['Cộng điểm', 'Ở **M3:M6**, cộng điểm năm câu.', ['`=SUM(H3:L3)`'], ['ct', 'M3:M6', '=SUM(H3:L3)', 'SUM']],
      ['Xếp hạng', 'Ở **N3:N6**, xếp hạng theo điểm bằng **RANK**.', ['RANK(điểm của bạn, cả cột điểm đã khoá).', '`=RANK(M3,$M$3:$M$6)`'], ['ct', 'N3:N6', '=RANK(M3,$M$3:$M$6)', 'RANK']],
      ['Câu nào sai?', 'Dùng **Conditional Formatting** tô màu những ô bằng 0 ở **H3:L6**.', ['Less Than 1 là đủ.'], ['dk', 'H3:L6', 'lt', 1]],
    ]),
    X('dx-hoi-thao', 3, 'Bảng tổng sắp hội thao', 'Tính huy chương và sắp xếp đội dẫn đầu.', ['Phép nhân nhiều cột', 'Sort', 'Biểu đồ cột'], 'Hội thao có năm lớp. Vàng 3 điểm, bạc 2 điểm, đồng 1 điểm. Loa trường đang chờ em đọc lớp nhất.', O(`Lớp|Vàng|Bạc|Đồng|Tổng điểm
6A|2|1|3
6B|4|2|1
7A|1|4|2
7B|3|3|4
8A|2|2|2`), [
      ['Điểm từng lớp', 'Ở **E2:E6**, tính vàng × 3 + bạc × 2 + đồng.', ['Nhân trước, cộng sau. Excel cũng làm đúng thứ tự đó.', '`=B2*3+C2*2+D2`'], ['ct', 'E2:E6', '=B2*3+C2*2+D2']],
      ['Lớp nhất lên đầu', 'Sắp xếp **A1:E6** theo **Tổng điểm** từ lớn tới nhỏ.', ['Bấm vào một ô ở cột E, Data > Sort Z to A.'], ['sx', 'E2:E6', 1, 'A2:E6']],
      ['Biểu đồ', 'Vẽ **biểu đồ cột** từ **A1:D6** để thấy số huy chương, rồi đặt tên.', ['Chọn A1:D6, Insert > Column Chart.'], ['bd', 'column', 'A1:D6'], ['tenbd']],
      ['Bục vinh danh', 'In đậm và tô nền hàng của lớp đứng nhất **A2:E2**.', ['Sau khi sắp xếp, lớp nhất nằm ở hàng 2.'], ['dd', 'A2:E2', 'b nen']],
    ]),
    X('dx-the-hoc-sinh', 4, 'Tra cứu thẻ học sinh', 'Gõ mã, thông tin hiện ra nhờ INDEX và MATCH.', ['MATCH', 'INDEX', 'Data Validation', 'IFERROR'], 'Thư viện cần một ô tra cứu: chọn mã thẻ, tên và lớp hiện ngay. VLOOKUP không tra ngược được, INDEX và MATCH thì được.', O(`Họ tên|Lớp|Mã thẻ|Sách đang mượn||Mã cần tìm|TV03
Minh An|6A|TV01|2||Nằm ở dòng
Bảo Ngọc|7B|TV02|0||Họ tên
Gia Huy|6A|TV03|1||Lớp
Thu Hà|8A|TV04|3||Sách đang mượn
Quốc Bảo|7A|TV05|1`, { colW: { A: 120, D: 130, F: 130, G: 110 } }), [
      ['Tìm dòng', 'Ở ô **G2**, dùng **MATCH** tìm mã ở **G1** nằm ở dòng thứ mấy trong **C2:C6**.', ['MATCH(cái cần tìm, vùng tìm, 0). Số 0 nghĩa là phải giống hệt.', '`=MATCH(G1,C2:C6,0)`'], ['ct', 'G2', '=MATCH(G1,C2:C6,0)', 'MATCH']],
      ['Lấy họ tên', 'Ở ô **G3**, dùng **INDEX** lấy tên ở **A2:A6**, đúng dòng vừa tìm.', ['`=INDEX(A2:A6,G2)`'], ['ct', 'G3', '=INDEX(A2:A6,G2)', 'INDEX']],
      ['Lớp và sách', 'Làm tương tự ở **G4** cho lớp và **G5** cho số sách.', ['Chỉ đổi vùng lấy: B2:B6 và D2:D6.'], ['ct', 'G4', '=INDEX(B2:B6,G2)', 'INDEX'], ['ct', 'G5', '=INDEX(D2:D6,G2)', 'INDEX']],
      ['Chọn thay vì gõ', 'Đặt **Data Validation** kiểu **List** cho **G1**, lấy danh sách mã thẻ.', ['Allow chọn List, Source gõ TV01,TV02,TV03,TV04,TV05.'], ['kt', 'G1:G1', 'list', ['TV01', 'TV02', 'TV03', 'TV04', 'TV05']]],
      ['Thử mã khác', 'Đổi **G1** thành `TV04` và xem cả thẻ đổi theo.', ['Bấm mũi tên ở ô G1 hoặc gõ TV04.'], ['gt', 'G1', 'TV04']],
      ['Trông như tấm thẻ', 'Kẻ khung **F1:G5** và tô nền **F1:F5**.', ['All Borders rồi Fill Color.'], ['dd', 'F1:G5', 'vien'], ['dd', 'F1:F5', 'nen']],
    ]),
    X('dx-hoi-cho', 4, 'Sổ bán hàng hội chợ', 'Cộng theo hai điều kiện bằng SUMIFS.', ['SUMIFS', 'COUNTIFS', 'Biểu đồ cột'], 'Hội chợ xuân có hai buổi và ba gian hàng. Ban tổ chức hỏi: gian nào bán tốt buổi sáng, gian nào buổi chiều?', O(`Buổi|Gian|Tiền||Gian|Sáng|Chiều|Cả ngày
Sáng|Trò chơi|150000||Trò chơi
Sáng|Đồ ăn|320000||Đồ ăn
Chiều|Đồ ăn|280000||Đồ thủ công
Sáng|Đồ thủ công|90000||Tổng
Chiều|Trò chơi|210000
Chiều|Đồ thủ công|170000
Sáng|Đồ ăn|180000
Chiều|Trò chơi|130000
Sáng|Trò chơi|70000`, { colW: { A: 70, B: 110, E: 110 } }), [
      ['Một ô trước đã', 'Ở ô **F2**, cộng tiền của gian **E2** trong buổi **F1** bằng **SUMIFS**.', ['SUMIFS(vùng cộng, vùng 1, điều kiện 1, vùng 2, điều kiện 2).', '`=SUMIFS($C$2:$C$10,$B$2:$B$10,$E2,$A$2:$A$10,F$1)`'], ['ct', 'F2', '=SUMIFS($C$2:$C$10,$B$2:$B$10,$E2,$A$2:$A$10,F$1)', 'SUMIFS']],
      ['Phủ cả bảng', 'Chép ra **F2:G4**.', ['$E2 giữ cột, F$1 giữ hàng, nên kéo hướng nào cũng đúng.'], ['ct', 'F2:G4', '=SUMIFS($C$2:$C$10,$B$2:$B$10,$E2,$A$2:$A$10,F$1)', 'SUMIFS']],
      ['Cả ngày và tổng', 'Cộng ngang ở **H2:H4**, cộng dọc ở **F5:H5**.', ['`=SUM(F2:G2)` và `=SUM(F2:F4)`'], ['ct', 'H2:H4', '=SUM(F2:G2)', 'SUM'], ['ct', 'F5:H5', '=SUM(F2:F4)', 'SUM']],
      ['So sánh hai buổi', 'Vẽ **biểu đồ cột** từ **E1:G4** và đặt tên.', ['Hai màu cột là hai buổi.'], ['bd', 'column', 'E1:G4'], ['tenbd']],
      ['Sẵn sàng nộp', 'Cho **F2:H5** có dấu phân cách hàng nghìn, in đậm và tô nền **E1:H1**.', ['Comma Style, Bold, Fill Color.'], ['dd', 'F2:H5', 'so'], ['dd', 'E1:H1', 'b nen']],
    ]),
  ];
}
function THEM_WORD(W, P) {
  return [
    W('dw-noi-quy', 1, 'Nội quy phòng máy', 'Danh sách đánh số rõ ràng, dán ở cửa phòng.', ['Numbering', 'Font Size', 'Page Borders'], 'Thầy dạy Tin nhờ em làm lại tờ nội quy. Ai đứng ngoài cửa cũng phải đọc được.', P('NỘI QUY PHÒNG MÁY', 'Rửa tay sạch trước khi vào phòng.', 'Không mang đồ ăn, nước uống vào phòng.', 'Ngồi đúng máy đã được phân.', 'Không tự ý cài phần mềm.', 'Tắt máy, xếp ghế trước khi ra về.'), [
      ['Tiêu đề to', '`NỘI QUY PHÒNG MÁY`: in đậm, cỡ **28**, đổi màu, căn giữa.', ['Cỡ 28 thì đứng cách ba mét vẫn đọc được.'], ['kc', 'NỘI QUY PHÒNG MÁY', 'dam co:28 mau'], ['can', 'NỘI QUY PHÒNG MÁY', 'center']],
      ['Đánh số', 'Chuyển năm điều thành **danh sách đánh số**.', ['Bôi đen năm dòng rồi bấm Numbering.'], ['ds', ['Rửa tay sạch', 'Không mang đồ ăn', 'Ngồi đúng máy', 'Không tự ý cài', 'Tắt máy, xếp ghế'], 1]],
      ['Điều quan trọng', 'In đậm và gạch chân cụm `Không tự ý cài phần mềm`.', ['Chỉ làm nổi một điều thôi. Nổi hết thì không còn gì nổi.'], ['kc', 'Không tự ý cài phần mềm', 'dam gach']],
      ['Khung trang', 'Thêm khung viền cho trang.', ['Design > Page Borders.'], ['trang', 'pageBorder']],
    ]),
    W('dw-cong-thuc', 1, 'Công thức món ăn', 'Nguyên liệu gạch đầu dòng, cách làm đánh số.', ['Bullets', 'Numbering', 'Pictures'], 'Bà dạy em làm trứng hấp. Em ghi lại để sau này không quên.', P('Trứng hấp của bà', 'Nguyên liệu', 'Ba quả trứng gà', 'Một bát nước ấm', 'Một thìa nước mắm', 'Cách làm', 'Đánh tan trứng với nước mắm.', 'Đổ nước ấm vào, khuấy nhẹ.', 'Hấp mười phút, lửa nhỏ.', ''), [
      ['Tên món', 'Áp dụng kiểu **Title** cho `Trứng hấp của bà`.', ['Bấm vào dòng rồi chọn Title trong nhóm Styles.'], ['kieu', 'Trứng hấp của bà', 'title']],
      ['Hai phần', 'Áp dụng **Heading 1** cho `Nguyên liệu` và `Cách làm`.', ['Làm từng dòng một.'], ['kieu', 'Nguyên liệu', 'H1'], ['kieu', 'Cách làm', 'H1']],
      ['Nguyên liệu', 'Chuyển ba nguyên liệu thành danh sách **gạch đầu dòng**.', ['Thứ tự không quan trọng nên dùng Bullets.'], ['ds', ['Ba quả trứng', 'Một bát nước', 'Một thìa nước mắm']]],
      ['Các bước', 'Chuyển ba bước thành danh sách **đánh số**.', ['Làm sai thứ tự là hỏng món, nên dùng Numbering.'], ['ds', ['Đánh tan trứng', 'Đổ nước ấm', 'Hấp mười phút'], 1]],
      ['Ảnh món ăn', 'Chèn một ảnh ở cuối.', ['Insert > Pictures, chọn ảnh Food trong Stock Images.'], ['anh']],
    ]),
    W('dw-tim-do', 1, 'Thông báo tìm đồ thất lạc', 'Một tờ giấy ngắn mà ai cũng dừng lại đọc.', ['Font', 'Highlight bằng màu', 'Pictures'], 'Chú mèo của bạn Ngọc đi lạc từ tối qua. Em giúp bạn làm tờ thông báo.', P('TÌM MÈO LẠC', 'Mèo vàng, mắt tròn, đeo vòng cổ xanh.', 'Lạc ở cổng trường chiều thứ ba.', 'Ai thấy xin báo cho bạn Ngọc lớp 6A hoặc bác bảo vệ.'), [
      ['Ba chữ gọi người', '`TÌM MÈO LẠC`: in đậm, cỡ **48**, đổi màu, căn giữa.', ['Gõ 48 vào ô Font Size rồi nhấn Enter.'], ['kc', 'TÌM MÈO LẠC', 'dam co:48 mau'], ['can', 'TÌM MÈO LẠC', 'center']],
      ['Đặc điểm', 'Dòng `Mèo vàng, mắt tròn`: cỡ **20**, căn giữa.', ['Người đọc cần biết mèo trông thế nào trước.'], ['kc', 'Mèo vàng, mắt tròn', 'co:20'], ['can', 'Mèo vàng, mắt tròn', 'center']],
      ['Ảnh chú mèo', 'Chèn ảnh chú mèo.', ['Stock Images có ảnh Cat.'], ['anh']],
      ['Liên hệ ai', 'In đậm `bạn Ngọc lớp 6A` và căn giữa dòng đó.', ['Đừng ghi địa chỉ nhà lên tờ giấy dán nơi công cộng.'], ['kc', 'bạn Ngọc lớp 6A', 'dam'], ['can', 'Ai thấy xin báo', 'center']],
    ]),
    W('dw-to-roi', 2, 'Tờ rơi câu lạc bộ', 'Trang ngang ba cột, gấp lại là thành tờ rơi.', ['Landscape', 'Columns', 'WordArt', 'Shapes'], 'Câu lạc bộ Robot mời thành viên mới. Tờ rơi gấp ba phần nên phải chia ba cột.', P('Chúng mình làm gì?', 'Lắp robot, lập trình và thi đấu cùng các trường bạn.', 'Sinh hoạt khi nào?', 'Chiều thứ tư và sáng thứ bảy, tại phòng Tin học.', 'Cần gì để tham gia?', 'Chỉ cần tò mò. Linh kiện câu lạc bộ cho mượn.'), [
      ['Nằm ngang, ba cột', 'Đổi sang **Landscape** và chia **ba cột**.', ['Layout > Orientation, rồi Layout > Columns > Three.'], ['trang', 'orient', 'landscape'], ['trang', 'cols', 3]],
      ['Tên câu lạc bộ', 'Chèn **WordArt** ghi `CLB Robot`.', ['Đặt con trỏ ở đầu văn bản trước khi chèn.'], ['wa', 'CLB Robot']],
      ['Ba câu hỏi', 'Áp dụng **Heading 1** cho ba câu hỏi.', ['Câu hỏi làm người đọc muốn xem câu trả lời.'], ['kieu', 'Chúng mình làm gì?', 'H1'], ['kieu', 'Sinh hoạt khi nào?', 'H1'], ['kieu', 'Cần gì để tham gia?', 'H1']],
      ['Hình và ảnh', 'Chèn một ảnh và một hình **ngôi sao**.', ['Insert > Pictures, Insert > Shapes.'], ['anh'], ['hinh', 'star']],
      ['Màu giấy', 'Chọn màu nền trang thật nhạt.', ['Design > Page Color.'], ['trang', 'pageColor']],
    ]),
    W('dw-nhat-ki-doc', 2, 'Nhật kí đọc sách', 'Bảng ghi sách đã đọc và điều em nhớ nhất.', ['Table', 'Shading', 'Title'], 'Thử thách tháng này: ba cuốn sách. Mỗi cuốn để lại một câu em nhớ.', P('Nhật kí đọc sách của em', 'Tháng này em đặt mục tiêu đọc ba cuốn.', '', 'Cuốn em thích nhất'), [
      ['Tên sổ', 'Áp dụng kiểu **Title** cho dòng đầu.', ['Nhóm Styles ở thẻ Home.'], ['kieu', 'Nhật kí đọc sách', 'title']],
      ['Kẻ bảng', 'Ở dòng trống, chèn bảng **3 cột, 4 hàng**. Hàng đầu ghi `Tên sách`, `Tác giả`, `Điều em nhớ`.', ['Insert > Table 3x4.'], ['bangW', 4, 3], ['ob', 0, ['Tên sách', 'Tác giả', 'Điều em nhớ']]],
      ['Ba cuốn sách', 'Điền ba cuốn em đã đọc hoặc muốn đọc.', ['Cột cuối viết ngắn, một ý là đủ.'], ['dayb', 3]],
      ['Tô hàng đầu', 'Tô nền cho hàng đầu.', ['Shading ở thẻ Table Design.'], ['nenb']],
      ['Cuốn thích nhất', 'Áp dụng **Heading 1** cho `Cuốn em thích nhất` và viết ít nhất hai câu dưới đó.', ['Vì sao em thích? Nhân vật nào?'], ['kieu', 'Cuốn em thích nhất', 'H1'], ['themdoan', 'Cuốn em thích nhất', 60]],
    ]),
    W('dw-huong-dan', 2, 'Hướng dẫn cho em nhỏ', 'Viết các bước để bạn lớp 3 tự làm được.', ['Heading', 'Numbering', 'Bold'], 'Em lớp 7 viết cho bạn lớp 3: cách tạo mật khẩu mạnh. Viết sao cho bạn ấy không phải hỏi lại.', P('Cách tạo mật khẩu mạnh', 'Chuẩn bị', 'Một tờ giấy nháp và một phút yên tĩnh.', 'Các bước', 'Nghĩ ra một câu em dễ nhớ.', 'Lấy chữ đầu của mỗi từ.', 'Thêm vài con số và một dấu đặc biệt.', 'Giữ kín, chỉ nói với bố mẹ.', 'Lưu ý'), [
      ['Tên bài', 'Áp dụng **Title** cho dòng đầu.', ['Chọn Title trong Styles.'], ['kieu', 'Cách tạo mật khẩu mạnh', 'title']],
      ['Ba phần', 'Áp dụng **Heading 1** cho `Chuẩn bị`, `Các bước`, `Lưu ý`.', ['Ba dòng ngắn đứng riêng một mình.'], ['kieu', 'Chuẩn bị', 'H1'], ['kieu', 'Các bước', 'H1'], ['kieu', 'Lưu ý', 'H1']],
      ['Bốn bước', 'Chuyển bốn bước thành danh sách **đánh số**.', ['Bôi đen bốn dòng dưới Các bước.'], ['ds', ['Nghĩ ra một câu', 'Lấy chữ đầu', 'Thêm vài con số', 'Giữ kín'], 1]],
      ['Chữ cần nhớ', 'In đậm và đổi màu cụm `Giữ kín`.', ['Chỉ bôi đen hai chữ đó.'], ['kc', 'Giữ kín', 'dam mau']],
      ['Viết lưu ý', 'Dưới `Lưu ý`, viết ít nhất hai câu.', ['Ví dụ: không dùng ngày sinh, không dùng chung một mật khẩu.'], ['themdoan', 'Lưu ý', 50]],
    ]),
    W('dw-de-cuong', 3, 'Đề cương ôn tập', 'Chia chương bằng Heading, có mục lục và số trang.', ['Heading 1, 2', 'Table of Contents', 'Page Number'], 'Sắp thi học kì. Một đề cương gọn giúp cả tổ ôn đúng chỗ.', P('Đề cương Tin học học kì 1', 'Chương 1. Máy tính và em', 'Phần cứng', 'CPU, RAM, ổ cứng, màn hình, bàn phím, chuột.', 'Phần mềm', 'Hệ điều hành quản lý máy. Phần mềm ứng dụng giúp em làm việc.', 'Chương 2. Mạng máy tính', 'Internet là gì?', 'Mạng của các mạng, nối máy tính trên toàn thế giới.', 'An toàn trên mạng', 'Giữ kín mật khẩu, không mở liên kết lạ.'), [
      ['Tên đề cương', 'Áp dụng **Title** cho dòng đầu.', ['Styles > Title.'], ['kieu', 'Đề cương Tin học', 'title']],
      ['Hai chương', 'Áp dụng **Heading 1** cho hai dòng `Chương 1` và `Chương 2`.', ['Chương là bậc lớn nhất.'], ['kieu', 'Chương 1. Máy tính', 'H1'], ['kieu', 'Chương 2. Mạng', 'H1']],
      ['Bốn mục nhỏ', 'Áp dụng **Heading 2** cho `Phần cứng`, `Phần mềm`, `Internet là gì?`, `An toàn trên mạng`.', ['Heading 2 nằm trong Heading 1.'], ['kieu', 'Phần cứng', 'H2'], ['kieu', 'Phần mềm', 'H2'], ['kieu', 'Internet là gì?', 'H2'], ['kieu', 'An toàn trên mạng', 'H2']],
      ['Số trang', 'Thêm số trang, đầu trang ghi `Tổ 1 lớp 6A`.', ['Insert > Page Number, Insert > Header.'], ['dautrang', 'Tổ 1 lớp 6A'], ['sotrang']],
      ['Mục lục', 'Chèn mục lục tự động.', ['References > Table of Contents. Có đủ Heading thì mục lục mới đầy.'], ['mucluc']],
    ]),
    W('dw-bien-ban', 3, 'Biên bản họp lớp', 'Văn bản trang trọng có bảng phân công.', ['Căn lề', 'Table', 'Numbering', 'Header'], 'Lớp họp chuẩn bị hội chợ xuân. Thư kí ghi lại để không ai quên việc của mình.', P('BIÊN BẢN HỌP LỚP', 'Lớp 7A, ngày 10 tháng 1', 'Nội dung đã thống nhất', 'Gian hàng bán nước chanh và bánh quy.', 'Mỗi tổ trực một tiếng.', 'Tiền lãi góp vào quỹ sách của lớp.', 'Phân công', '', 'Thư kí'), [
      ['Tên biên bản', '`BIÊN BẢN HỌP LỚP`: in đậm, cỡ **20**, căn giữa. Dòng ngày tháng căn giữa và in nghiêng.', ['Ctrl+E để căn giữa.'], ['kc', 'BIÊN BẢN HỌP LỚP', 'dam co:20'], ['can', 'BIÊN BẢN HỌP LỚP', 'center'], ['can', 'Lớp 7A, ngày 10', 'center'], ['kc', 'Lớp 7A, ngày 10 tháng 1', 'nghieng']],
      ['Ba điều thống nhất', 'Chuyển ba điều thành danh sách **đánh số**.', ['Người đọc sau này sẽ nói "theo điều 2".'], ['ds', ['Gian hàng bán', 'Mỗi tổ trực', 'Tiền lãi góp'], 1]],
      ['Bảng phân công', 'Dưới `Phân công`, chèn bảng **3 cột, 4 hàng**, hàng đầu ghi `Việc`, `Người làm`, `Hạn`. Điền ba việc.', ['Việc không có hạn thường bị quên.'], ['bangW', 4, 3], ['ob', 0, ['Việc', 'Người làm', 'Hạn']], ['dayb', 3]],
      ['Tô hàng đầu', 'Tô nền hàng đầu của bảng.', ['Shading.'], ['nenb']],
      ['Chữ kí và đầu trang', 'Căn phải dòng `Thư kí`. Đầu trang ghi `Lớp 7A`.', ['Align Right, rồi Insert > Header.'], ['can', 'Thư kí', 'right'], ['dautrang', 'Lớp 7A']],
    ]),
    W('dw-ban-tin', 3, 'Bản tin tháng của lớp', 'Hai cột, có ảnh, bảng lịch và đầu trang.', ['Columns', 'Table', 'Pictures', 'Header'], 'Mỗi tháng lớp em gửi phụ huynh một trang tin. Một trang thôi, nhưng phải có đủ chuyện vui và việc sắp tới.', P('Chuyện trong tháng', 'Đội văn nghệ vừa giành giải Nhì với tiết mục múa trống. Cả lớp đã tập suốt ba tuần.', 'Gương sáng', 'Bạn Gia Huy nhặt được chiếc điện thoại và trả lại cho bác bảo vệ.', 'Lịch tháng tới', ''), [
      ['Tên bản tin', 'Chèn **WordArt** ghi `Tin lớp 7A`.', ['Đặt con trỏ ở đầu văn bản.'], ['wa', 'Tin lớp 7A']],
      ['Ba chuyên mục', 'Áp dụng **Heading 1** cho ba chuyên mục.', ['Chuyện trong tháng, Gương sáng, Lịch tháng tới.'], ['kieu', 'Chuyện trong tháng', 'H1'], ['kieu', 'Gương sáng', 'H1'], ['kieu', 'Lịch tháng tới', 'H1']],
      ['Hai cột', 'Chia văn bản thành **hai cột**.', ['Layout > Columns > Two.'], ['trang', 'cols', 2]],
      ['Lịch', 'Dưới `Lịch tháng tới`, chèn bảng **2 cột, 4 hàng**, hàng đầu ghi `Ngày`, `Việc`. Điền ba việc.', ['Họp phụ huynh, thi giữa kì, tham quan...'], ['bangW', 4, 2], ['ob', 0, ['Ngày', 'Việc']], ['dayb', 3], ['nenb']],
      ['Ảnh và đầu trang', 'Chèn một ảnh. Đầu trang ghi `Bản tin tháng 1`.', ['Ảnh Festival trong Stock Images hợp với tin văn nghệ.'], ['anh'], ['dautrang', 'Bản tin tháng 1']],
    ]),
    W('dw-ki-yeu', 4, 'Cuốn kỉ yếu nhỏ', 'Tài liệu nhiều phần: bìa, mục lục, bảng, ảnh, khung.', ['Title', 'Heading', 'Table of Contents', 'Page Borders', 'Table'], 'Cuối năm, cả lớp muốn một cuốn kỉ yếu tự làm. Em là tổng biên tập.', P('Kỉ yếu lớp 9A', 'Bốn năm, một mái trường', 'Lời mở đầu', 'Những gương mặt', '', 'Chuyện còn nhớ', 'Lời hẹn'), [
      ['Trang bìa', 'Dòng đầu dùng **Title** và căn giữa. `Bốn năm, một mái trường`: in nghiêng, căn giữa.', ['Áp dụng kiểu trước, căn giữa sau.'], ['kieu', 'Kỉ yếu lớp 9A', 'title'], ['can', 'Kỉ yếu lớp 9A', 'center'], ['kc', 'Bốn năm, một mái trường', 'nghieng'], ['can', 'Bốn năm, một mái', 'center']],
      ['Bốn phần', 'Áp dụng **Heading 1** cho `Lời mở đầu`, `Những gương mặt`, `Chuyện còn nhớ`, `Lời hẹn`.', ['Mục lục sẽ lấy từ bốn dòng này.'], ['kieu', 'Lời mở đầu', 'H1'], ['kieu', 'Những gương mặt', 'H1'], ['kieu', 'Chuyện còn nhớ', 'H1'], ['kieu', 'Lời hẹn', 'H1']],
      ['Viết ba đoạn', 'Viết dưới `Lời mở đầu`, `Chuyện còn nhớ` và `Lời hẹn`, mỗi phần ít nhất hai câu.', ['Kể một chuyện thật, có tên người và nơi chốn.'], ['themdoan', 'Lời mở đầu', 60], ['themdoan', 'Chuyện còn nhớ', 60], ['themdoan', 'Lời hẹn', 60]],
      ['Bảng gương mặt', 'Dưới `Những gương mặt`, chèn bảng **3 cột, 5 hàng**, hàng đầu ghi `Tên`, `Biệt danh`, `Ước mơ`. Điền bốn bạn.', ['Hỏi bạn trước khi ghi biệt danh nhé.'], ['bangW', 5, 3], ['ob', 0, ['Tên', 'Biệt danh', 'Ước mơ']], ['dayb', 4], ['nenb']],
      ['Ảnh và khung', 'Chèn ảnh cả lớp và thêm khung trang.', ['Ảnh Friends trong Stock Images.'], ['anh'], ['trang', 'pageBorder']],
      ['Mục lục, số trang', 'Chèn mục lục tự động và số trang.', ['References > Table of Contents, Insert > Page Number.'], ['mucluc'], ['sotrang']],
    ]),
  ];
}
function THEM_PPT(Q, T, N, bai, cuoi) {
  return [
    Q('dp-thu-cung', 1, 'Thú cưng của em', 'Ba trang về một người bạn bốn chân.', ['Pictures', 'Theme', 'Bullets'], 'Giờ Tiếng Anh, mỗi bạn kể về một con vật mình yêu. Hình ảnh sẽ kể giúp em một nửa.', bai([T('', ''), N(''), N('')]), [
      ['Trang đầu', 'Trang 1: tiêu đề là tên thú cưng, dòng phụ ghi tên em. Chèn ảnh.', ['Chưa nuôi con gì thì kể về con vật em muốn nuôi.'], ['td', 1], ['phu', 1], ['ap', 1]],
      ['Bạn ấy thế nào', 'Trang 2 có tiêu đề `Tính cách` và ít nhất 3 ý.', ['Hay ngủ, sợ nước, thích cá...'], ['td', 2, 'Tính cách'], ['y', 2, 3]],
      ['Em chăm ra sao', 'Trang 3 có tiêu đề `Em chăm sóc` và ít nhất 3 ý.', ['Ăn, tắm, chơi, khám bệnh.'], ['td', 3, 'Em chăm sóc'], ['y', 3, 3]],
      ['Chọn áo', 'Chọn một **Theme**.', ['Thẻ Design.'], ['chude']],
      cuoi[1],
    ]),
    Q('dp-mon-an', 1, 'Món ngon quê em', 'Mời cả lớp nếm thử bằng mắt.', ['Pictures', 'Bố cục', 'Transitions'], 'Lớp có bạn từ nhiều vùng. Mỗi bạn giới thiệu một món quê mình.', bai([T('Món ngon quê em', ''), N('Nguyên liệu'), N('Cách ăn ngon nhất')]), [
      ['Món gì, của ai', 'Dòng phụ ở trang 1 ghi tên món và tên em. Chèn ảnh món ăn.', ['Ảnh Food trong Stock Images.'], ['phu', 1], ['ap', 1]],
      ['Nguyên liệu', 'Trang 2 có ít nhất 4 ý.', ['Mỗi nguyên liệu một dòng.'], ['y', 2, 4]],
      ['Cách ăn', 'Trang 3 có ít nhất 2 ý.', ['Ăn lúc nào? Chấm với gì?'], ['y', 3, 2]],
      ['Chủ đề', 'Chọn một **Theme** màu ấm.', ['Màu ấm như cam, đỏ làm người xem thấy đói.'], ['chude']],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-cam-on', 1, 'Lời cảm ơn thầy cô', 'Tấm thiệp biết chuyển động.', ['Animations', 'Format Background', 'Pictures'], 'Ngày 20 tháng 11, màn hình lớp sẽ chiếu lời cảm ơn của em.', bai([T('', ''), N('Em nhớ mãi')]), [
      ['Lời chào', 'Trang 1: tiêu đề có `Cảm ơn` và tên thầy hoặc cô. Dòng phụ ghi tên em.', ['Ví dụ: Cảm ơn cô Lan.'], ['td', 1, 'Cảm ơn'], ['phu', 1]],
      ['Kỉ niệm', 'Trang 2 có ít nhất 2 ý về điều em nhớ.', ['Một việc nhỏ, cụ thể, sẽ cảm động hơn lời khen chung chung.'], ['y', 2, 2]],
      ['Nền và ảnh', 'Đổi nền cả hai trang, chèn ảnh ở trang 2.', ['Ảnh Lotus hoặc Classroom trong Stock Images.'], ['nen', 1], ['nen', 2], ['ap', 2]],
      ['Chữ xuất hiện', 'Thêm **Animation** cho một đối tượng ở trang 1 và một ở trang 2.', ['Chọn đối tượng trước, rồi chọn hiệu ứng.'], ['hu', 1], ['hu', 2]],
      cuoi[1],
    ]),
    Q('dp-he-mat-troi', 2, 'Chuyến bay qua Hệ Mặt Trời', 'Mỗi trang là một hành tinh.', ['New Slide', 'Shapes', 'Transitions'], 'Em là cơ trưởng. Tàu sẽ dừng ở ba hành tinh, mỗi nơi một phút.', bai([T('Chuyến bay qua Hệ Mặt Trời', 'Mời hành khách thắt dây an toàn')], 'dark'), [
      ['Ba điểm dừng', 'Thêm ba trang: `Sao Hoả`, `Sao Mộc`, `Trái Đất`.', ['Ctrl+M để thêm trang.'], ['st', 4], ['td', 2, 'Sao Hoả'], ['td', 3, 'Sao Mộc'], ['td', 4, 'Trái Đất']],
      ['Thông tin', 'Trang 2, 3, 4 mỗi trang ít nhất 2 ý. Không trang nào quá 4 ý.', ['Màu gì? To hay nhỏ? Có gì lạ?'], ['y', 2, 2], ['y', 3, 2], ['y', 4, 2], ['ngan', 4]],
      ['Hình tròn hành tinh', 'Trang 2 và 3, mỗi trang thêm một hình có ghi tên hành tinh.', ['Insert > Shapes > Oval. Giữ Shift khi kéo để hình tròn đều.'], ['hp', 2, 1, 1], ['hp', 3, 1, 1]],
      ['Về nhà', 'Trang 4 chèn ảnh Trái Đất.', ['Ảnh Earth trong Stock Images.'], ['ap', 4]],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-phan-loai-rac', 2, 'Phân loại rác thật dễ', 'Ba thùng, ba màu, ai nhìn cũng nhớ.', ['Shapes', 'Màu sắc', 'Animations'], 'Trường đặt ba thùng rác mới nhưng nhiều bạn vẫn bỏ nhầm. Em làm bài chiếu ở sảnh.', bai([T('Phân loại rác thật dễ', 'Ba thùng, ba màu'), N('Rác nào vào thùng nào?'), N('Ba việc làm từ hôm nay')]), [
      ['Ảnh mở đầu', 'Chèn ảnh ở trang 1 và chọn một **Theme**.', ['Ảnh Recycling trong Stock Images.'], ['ap', 1], ['chude']],
      ['Ba thùng', 'Ở trang 2, thêm ba hình ghi tên ba loại rác, mỗi hình một màu.', ['Hữu cơ, tái chế, còn lại.'], ['hp', 2, 3, 1]],
      ['Giải thích', 'Trang 2 có ít nhất 3 ý: mỗi loại một ví dụ.', ['Vỏ chuối, chai nhựa, túi bẩn.'], ['y', 2, 3]],
      ['Việc làm ngay', 'Trang 3 có ít nhất 3 ý.', ['Bắt đầu bằng động từ: Mang, Rửa, Gấp.'], ['y', 3, 3]],
      ['Hiện lần lượt', 'Ở trang 2, ít nhất ba đối tượng có **Animation**.', ['Từng thùng hiện ra một, người xem kịp đọc.'], ['hu', 2, 3]],
      cuoi[1],
    ]),
    Q('dp-thoi-gian-bieu', 2, 'Một ngày của em', 'Vẽ dòng thời gian bằng hình khối.', ['Shapes', 'Căn hàng', 'Notes'], 'Một ngày có 24 giờ. Vẽ ra mới biết thời gian đi đâu.', bai([T('Một ngày của em', ''), N('Dòng thời gian'), N('Điều em muốn đổi')]), [
      ['Giới thiệu', 'Dòng phụ trang 1 ghi tên và lớp của em.', ['Bấm vào "Click to add subtitle".'], ['phu', 1]],
      ['Bốn mốc', 'Ở trang 2, vẽ bốn hình có chữ: sáng, trưa, chiều, tối làm gì.', ['Vẽ một hình, sao chép ba lần, kéo cho thẳng hàng.'], ['hp', 2, 4, 1]],
      ['Nói về từng mốc', 'Trang 2 có ít nhất 2 ý, và ghi chú điều em sẽ nói.', ['Ghi chú nằm dưới trang chiếu.'], ['y', 2, 2], ['gc', 2]],
      ['Điều muốn đổi', 'Trang 3 có ít nhất 2 ý.', ['Ngủ sớm hơn? Đọc sách thay vì xem điện thoại?'], ['y', 3, 2]],
      ['Chủ đề', 'Chọn một **Theme**.', ['Thẻ Design.'], ['chude']],
      cuoi[1],
    ]),
    Q('dp-album', 3, 'Album ảnh biết kể chuyện', 'Năm trang, ít chữ, nhiều hình.', ['Pictures', 'Transitions', 'Animations'], 'Lớp vừa đi tham quan. Album chiếu cuối năm phải làm mọi người nhớ lại và cười.', bai([T('Chuyến đi của chúng mình', 'Một ngày, năm khoảnh khắc')]), [
      ['Bốn khoảnh khắc', 'Thêm bốn trang, mỗi trang đặt một tiêu đề ngắn.', ['Tiêu đề như tên một cảnh phim.'], ['st', 5], ['td', 2], ['td', 3], ['td', 4], ['td', 5]],
      ['Ảnh cho từng trang', 'Chèn ảnh vào trang 2, 3, 4, 5.', ['Ảnh là nhân vật chính, hãy để ảnh to.'], ['ap', 2], ['ap', 3], ['ap', 4], ['ap', 5]],
      ['Một câu kể', 'Mỗi trang 2 tới 5 có ít nhất 1 ý, và không quá 2 ý.', ['Ít chữ thì mọi người nhìn ảnh.'], ['y', 2, 1], ['y', 3, 1], ['y', 4, 1], ['y', 5, 1], ['ngan', 2]],
      ['Chuyển động nhẹ', 'Trang 2 và 3 có **Animation** cho một đối tượng. Chọn **Theme**.', ['Fade là đủ. Hiệu ứng xoay tít dễ làm chóng mặt.'], ['hu', 2], ['hu', 3], ['chude']],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-ban-do', 3, 'Bản đồ bấm được', 'Bấm một miền, mở trang về miền đó.', ['Shapes', 'Link to Slide', 'Bố cục'], 'Giờ Địa lí, em làm một bản đồ ba miền. Người xem bấm vào đâu thì tới đó.', bai([T('Đi khắp ba miền', 'Bấm một miền để lên đường'), N('Miền Bắc'), N('Miền Trung'), N('Miền Nam')]), [
      ['Ba nút', 'Ở trang 1, thêm ba hình ghi `Bắc`, `Trung`, `Nam`.', ['Ba màu khác nhau cho dễ phân biệt.'], ['hp', 1, 3, 1]],
      ['Đường đi', 'Gắn ba nút tới trang 2, 3, 4 bằng **Link to Slide**.', ['Chọn từng hình, Insert > Link to Slide.'], ['lk', 1, 3]],
      ['Mỗi miền có gì', 'Trang 2, 3, 4 mỗi trang ít nhất 2 ý và một ảnh.', ['Một món ăn, một cảnh đẹp.'], ['y', 2, 2], ['y', 3, 2], ['y', 4, 2], ['ap', 2], ['ap', 3], ['ap', 4]],
      ['Nút về bản đồ', 'Trang 2, 3, 4 có một hình gắn liên kết về trang 1.', ['Làm ở trang 2 rồi sao chép.'], ['lk', 2, 1], ['lk', 3, 1], ['lk', 4, 1]],
      ['Chủ đề', 'Chọn một **Theme** rồi nhấn **F5** bấm thử cả ba nút.', ['Nút nào không chạy thì quay lại gắn liên kết.'], ['chude'], ['chieu']],
    ]),
    Q('dp-khoa-hoc', 3, 'Báo cáo thí nghiệm', 'Kể lại thí nghiệm theo đúng bốn bước khoa học.', ['Cấu trúc bài', 'Notes', 'Shapes'], 'Ba chậu đậu, bảy ngày. Em trình bày trước ban giám khảo hội thi Khoa học.', bai([T('Cây đậu cần gì để lớn?', ''), N('Câu hỏi và dự đoán'), N('Cách làm'), N('Kết quả'), N('Kết luận')]), [
      ['Trang bìa', 'Dòng phụ ghi tên nhóm. Chèn ảnh ở trang 1.', ['Ảnh Seedling trong Stock Images.'], ['phu', 1], ['ap', 1]],
      ['Câu hỏi, cách làm', 'Trang 2 và 3 mỗi trang ít nhất 2 ý.', ['Dự đoán sai cũng không sao, cứ ghi thật.'], ['y', 2, 2], ['y', 3, 2]],
      ['Kết quả bằng hình', 'Ở trang 4, thêm ba hình ghi số đo của ba chậu, và ít nhất 2 ý.', ['12 cm, 14 cm, 9 cm chẳng hạn.'], ['hp', 4, 3, 1], ['y', 4, 2]],
      ['Kết luận', 'Trang 5 có ít nhất 2 ý. Không trang nào quá 4 ý.', ['Trả lời đúng câu hỏi ở trang 2.'], ['y', 5, 2], ['ngan', 4]],
      ['Chuẩn bị nói', 'Viết ghi chú cho trang 3 và 4. Chọn **Theme**.', ['Ghi con số cần nhớ.'], ['gc', 3], ['gc', 4], ['chude']],
      cuoi[0], cuoi[1],
    ]),
    Q('dp-phieu-luu', 4, 'Trò chơi phiêu lưu', 'Sáu trang, hai ngã rẽ, một kho báu.', ['Link to Slide', 'Shapes', 'Animations', 'Format Background'], 'PowerPoint cũng làm được trò chơi. Người chơi chọn đường, chọn sai thì quay lại.', bai([T('Kho báu Đảo Rùa', 'Bấm để lên đường'), N('Ngã ba đầu tiên'), N('Hang tối'), N('Cây cầu treo'), N('Lạc đường!'), N('Kho báu!')]), [
      ['Kể chuyện', 'Trang 2, 3, 4 mỗi trang ít nhất 1 câu tả cảnh.', ['Người chơi nhìn thấy gì, nghe thấy gì?'], ['y', 2, 1], ['y', 3, 1], ['y', 4, 1]],
      ['Ngã ba', 'Ở trang 2, thêm hai hình: một dẫn tới trang 3, một dẫn tới trang 4.', ['Vẽ hình, gõ chữ, rồi Link to Slide.'], ['hp', 2, 2, 1], ['lk', 2, 2]],
      ['Hai cửa nữa', 'Trang 3 và trang 4, mỗi trang hai hình có liên kết: một đúng (trang 6), một sai (trang 5).', ['Sao chép hai hình từ trang 2 rồi đổi chữ, đổi liên kết.'], ['hp', 3, 2, 1], ['lk', 3, 2], ['hp', 4, 2, 1], ['lk', 4, 2]],
      ['Chơi lại', 'Trang 5 và 6 có hình gắn liên kết về trang 1.', ['Người chơi không bao giờ bị kẹt.'], ['lk', 5, 1], ['lk', 6, 1]],
      ['Không khí', 'Đổi nền trang 3, 5 và 6. Trang 6 chèn ảnh và thêm **Animation**.', ['Hang thì tối, kho báu thì sáng.'], ['nen', 3], ['nen', 5], ['nen', 6], ['ap', 6], ['hu', 6]],
      ['Chơi thử', 'Nhấn **F5** và thử mọi con đường.', ['Nhờ một bạn chơi thử mà không giải thích gì.'], ['chieu']],
    ]),
  ];
}
// Nội dung thật cho sản phẩm mẫu. y: ý từng trang, ap: tranh (key trong sample-images.js), hp: chữ trên hình, toi: trang đích của liên kết, hang: hàng của bảng Word, doan: đoạn viết thêm
const MAU_ND = {
  'dx-tra-sua': { bd: 'Doanh thu từng món' }, 'dx-dashboard': { bd: 'Doanh thu theo nhóm' }, 'dx-du-lich': { bd: 'Dự tính và thực chi' }, 'dx-thoi-tiet': { bd: 'Nhiệt độ trong tuần' }, 'dx-heo-dat': { bd: 'Heo đất lớn dần' }, 'dx-khao-sat': { bd: 'Môn học yêu thích' }, 'dx-hoi-thao': { bd: 'Huy chương từng lớp' }, 'dx-hoi-cho': { bd: 'Buổi sáng và buổi chiều' },
  'dw-thoi-khoa-bieu': { hang: [['1', 'Chào cờ', 'Toán', 'Tiếng Anh', 'Ngữ văn', 'Toán'], ['2', 'Toán', 'Ngữ văn', 'Tin học', 'Lịch sử', 'Mĩ thuật'], ['3', 'Ngữ văn', 'Khoa học', 'Thể dục', 'Tiếng Anh', 'Âm nhạc'], ['4', 'Tiếng Anh', 'Tin học', 'Toán', 'Khoa học', 'Sinh hoạt lớp'], ['5', 'Địa lí', 'Công nghệ', 'Ngữ văn', 'Toán', 'Thể dục']] },
  'dw-thiep-sinh-nhat': { anh: 'banhkem' }, 'dw-bao-tuong': { anh: 'lop', coanh: 80, doan: { 'Điều em muốn nói': 'Em cảm ơn thầy cô đã kiên nhẫn giảng lại bài cho em tới lần thứ ba. Sau này, dù đi đâu, em vẫn sẽ nhớ căn phòng có ô cửa sổ nhìn ra cây bàng.' } },
  'dw-cv': { ten: 'Lê Thu Hà', hang: [['2025', 'Giải Nhì Tin học trẻ cấp trường'], ['2026', 'Trưởng nhóm làm báo tường lớp 7A']] }, 'dw-menu': { hang: [['Cơm sườn nướng', '35.000'], ['Cơm gà luộc', '40.000'], ['Canh chua cá', '30.000'], ['Trà đá', '3.000']] },
  'dw-bao-cao': { doan: { 'Kết luận': 'Cây đậu cần ánh sáng để có lá xanh và thân khoẻ. Thiếu sáng, cây vẫn cao lên nhưng thân yếu và dễ đổ. Lần sau nhóm em sẽ thử thêm với lượng nước khác nhau.' } }, 'dw-tap-chi': { anh: 'robot', coanh: 80 },
  'dw-cong-thuc': { anh: 'doan' }, 'dw-tim-do': { anh: 'meo' }, 'dw-to-roi': { anh: 'robot', coanh: 80 },
  'dw-nhat-ki-doc': { hang: [['Dế Mèn phiêu lưu kí', 'Tô Hoài', 'Đi để biết mình còn nhỏ'], ['Góc sân và khoảng trời', 'Trần Đăng Khoa', 'Vườn nhà cũng là thơ'], ['Đất rừng phương Nam', 'Đoàn Giỏi', 'Rừng nuôi con người']], doan: { 'Cuốn em thích nhất': 'Em thích Dế Mèn vì lúc đầu chú rất kiêu căng, sau đó biết nhận lỗi. Em cũng từng như vậy với em trai mình.' } },
  'dw-huong-dan': { doan: { 'Lưu ý': 'Đừng dùng ngày sinh hay tên của em. Mỗi tài khoản nên có một mật khẩu riêng. Nếu lỡ cho ai biết, hãy đổi ngay.' } },
  'dw-bien-ban': { hang: [['Mua chanh và đường', 'Tổ 1', '15/1'], ['Làm bánh quy', 'Tổ 2', '17/1'], ['Trang trí gian hàng', 'Tổ 3', '18/1']] },
  'dw-ban-tin': { anh: 'sukien', coanh: 90, hang: [['6/2', 'Họp phụ huynh'], ['14/2', 'Thi giữa kì'], ['22/2', 'Tham quan bảo tàng']] },
  'dw-ki-yeu': { anh: 'banbe', hang: [['Minh An', 'An cờ vua', 'Kĩ sư phần mềm'], ['Bảo Ngọc', 'Ngọc mít ướt', 'Nhà văn'], ['Gia Huy', 'Huy chân dài', 'Cầu thủ'], ['Thu Hà', 'Hà chăm chỉ', 'Bác sĩ']], doan: { 'Lời mở đầu': 'Chúng mình vào lớp 6 với những chiếc cặp to hơn người. Bốn năm sau, cặp vẫn thế, chỉ có chúng mình lớn lên.', 'Chuyện còn nhớ': 'Hôm mất điện giữa giờ kiểm tra, cả lớp ngồi im trong tối rồi bật cười. Cô Lan thắp nến và kể chuyện cho tới lúc có đèn.', 'Lời hẹn': 'Mười năm nữa, hẹn gặp ở gốc bàng sân trường. Ai đến muộn phải hát một bài.' } },
  'dp-ban-than': { chude: 'sunset', td: { 1: 'Xin chào, em là Minh An' }, phu: { 1: 'Lớp 6A, câu lạc bộ Tin học' }, y: { 2: ['Lập trình trò chơi nhỏ', 'Đá bóng chiều thứ bảy', 'Chơi với mèo Mướp'], 3: ['Làm ra phần mềm giúp người già', 'Đi thăm vịnh Hạ Long cùng bố mẹ'] }, ap: { 2: 'meo' } },
  'dp-truong-em': { y: { 3: ['24 phòng học có quạt và máy chiếu', 'Hai phòng Tin học, 48 máy', 'Thư viện mở cả giờ ra chơi'], 4: ['Hội thao mỗi tháng ba', 'Câu lạc bộ Robot, Cờ vua, Múa', 'Ngày hội đọc sách'] }, ap: { 1: 'banbe', 3: 'lop' } },
  'dp-danh-lam': { chude: 'green', y: { 2: ['Hơn 1.900 đảo lớn nhỏ', 'Di sản thiên nhiên thế giới'], 3: ['Phố cổ bên sông Hoài', 'Đèn lồng sáng cả phố mỗi tối'], 4: ['Chợ nổi họp từ tờ mờ sáng', 'Vựa lúa lớn nhất cả nước'] }, ap: { 2: 'halong', 3: 'hoian', 4: 'ruong' }, gc: { 2: 'Hỏi cả lớp: ai đã từng đi thuyền ở Hạ Long?' } },
  'dp-san-pham': { chude: 'blue', y: { 2: ['Sáng nào cũng có bạn quên sách', 'Quên một lần là mất cả buổi học'], 3: ['Cặp đọc nhãn dán trên từng cuốn', 'Thiếu cuốn nào, đèn sáng cuốn đó'] }, hp: { 4: ['Cơ bản 250.000', 'Có đèn 320.000'] }, ap: { 1: 'cap' } },
  'dp-o-chu': { chude: 'dark', hp: { 1: ['1', '2', '3', '4'] }, toi: { 1: [2, 3, 4, 5] } }, 'dp-do-vui': { hp: { 2: ['Bộ não', 'Trái tim', 'Đôi chân'] }, toi: { 2: [3, 4, 4], 4: [2] }, nut: { 4: 'Thử lại' }, nen: { 3: '#d9f2d0' } },
  'dp-truyen-tranh': { y: { 2: ['Chiếc ví nằm giữa sân trường, không thấy ai quanh đó.', 'Bên trong có tiền và một tấm thẻ học sinh.'], 3: ['Chủ nhân là một em lớp 1 đang khóc ở cổng.', 'Em ấy ôm Tí thật chặt. Cả hai thành bạn.'], 4: ['Tối đó Tí không ngủ được.', 'Sáng hôm sau, Tí mang ví tới phòng bảo vệ.'] }, ap: { 2: 'banbe' }, hp: { 2: ['Trả lại', 'Giữ lấy'] }, toi: { 2: [3, 4] }, nut: { 3: 'Đọc lại', 4: 'Đọc lại' } },
  'dp-an-toan': { chude: 'blue', td: { 2: 'Giữ kín mật khẩu', 3: 'Không bấm liên kết lạ', 4: 'Có chuyện thì nói ngay' }, y: { 2: ['Chỉ bố mẹ được biết', 'Không dùng ngày sinh'], 3: ['Quà miễn phí thường là bẫy', 'Không chắc thì hỏi người lớn'], 4: ['Ai làm em sợ, hãy chụp lại', 'Kể cho bố mẹ hoặc thầy cô'] }, gc: { 1: 'Chào các em lớp 3, hỏi: ai đã từng lên mạng?', 4: 'Nhắc lại ba lời khuyên một lần nữa.' } },
  'dp-quang-cao': { nen: { 1: '#ffd27a', 2: '#ffe9b8', 3: '#ffb74d' }, ap: { 1: 'nuocep', 2: 'nuocep' }, hp: { 3: ['Ghé quầy số 2'] } },
  'dp-khoi-nghiep': { chude: 'green', td: { 1: 'Vườn Trên Mái' }, phu: { 1: 'Nhóm Mầm Xanh, lớp 7A' }, y: { 2: ['Căng tin mua rau từ xa', 'Mái nhà trường nóng và bỏ trống'], 3: ['Trồng rau trong thùng xốp cũ', 'Mỗi lớp chăm một luống'], 4: ['Căng tin trường', 'Phụ huynh đón con buổi chiều'], 5: ['Đất, hạt giống: 600.000 đồng', 'Thùng xốp xin miễn phí'] }, hp: { 6: ['Tuần 1: xin phép', 'Tuần 2: trồng', 'Tuần 6: thu hoạch'] }, gc: { 1: 'Giới thiệu tên từng bạn trong nhóm.', 3: 'Cho xem ảnh luống rau thử ở lớp.' } },
  'dp-thu-cung': { chude: 'wood', td: { 1: 'Mướp, cô mèo lười' }, phu: { 1: 'Nguyễn Minh An, lớp 6A' }, y: { 2: ['Ngủ mười sáu tiếng một ngày', 'Sợ máy hút bụi', 'Chỉ nghe lời lúc đói'], 3: ['Cho ăn sáng và tối', 'Chải lông mỗi cuối tuần', 'Đưa đi tiêm phòng hằng năm'] }, ap: { 1: 'meo' } },
  'dp-mon-an': { chude: 'sunset', phu: { 1: 'Bún bò Huế, Trần Bảo Ngọc' }, y: { 2: ['Bún sợi to', 'Bắp bò và giò heo', 'Sả, ớt, mắm ruốc', 'Rau sống, hoa chuối'], 3: ['Ăn thật nóng vào sáng sớm', 'Vắt thêm một miếng chanh'] }, ap: { 1: 'doan' } },
  'dp-cam-on': { td: { 1: 'Cảm ơn cô Lan' }, phu: { 1: 'Học trò nhỏ: Gia Huy' }, y: { 2: ['Cô ở lại giảng bài tới khi trời tối', 'Cô nhớ em bị dị ứng đậu phộng'] }, nen: { 1: '#ffe3ea', 2: '#fff6dc' }, ap: { 2: 'hoasen' } },
  'dp-he-mat-troi': { y: { 2: ['Đất có gỉ sắt nên màu đỏ', 'Có ngọn núi cao gấp đôi Everest'], 3: ['To nhất Hệ Mặt Trời', 'Vết Đỏ Lớn là một cơn bão'], 4: ['Nơi duy nhất ta biết có sự sống', 'Ba phần tư bề mặt là nước'] }, hp: { 2: ['Sao Hoả'], 3: ['Sao Mộc'] }, ap: { 4: 'traidat' } },
  'dp-phan-loai-rac': { chude: 'green', y: { 2: ['Vỏ chuối, lá cây: hữu cơ', 'Chai nhựa, giấy, lon: tái chế', 'Túi bẩn, khăn giấy: còn lại'], 3: ['Rửa hộp sữa trước khi bỏ', 'Gấp giấy cho gọn', 'Nhắc bạn bằng lời vui vẻ'] }, hp: { 2: ['Hữu cơ', 'Tái chế', 'Còn lại'] }, ap: { 1: 'rac' } },
  'dp-thoi-gian-bieu': { chude: 'blue', phu: { 1: 'Lê Thu Hà, lớp 7B' }, y: { 2: ['Học ở trường sáu tiếng', 'Chỉ có ba mươi phút vận động'], 3: ['Ngủ trước mười giờ tối', 'Đi bộ tới trường thay vì đi xe'] }, hp: { 2: ['Sáng: đi học', 'Trưa: nghỉ', 'Chiều: đá cầu', 'Tối: làm bài'] }, gc: { 2: 'Chỉ vào từng ô và kể một việc thật hôm qua.' } },
  'dp-album': { chude: 'wood', td: { 2: 'Xuất phát', 3: 'Ôi, biển!', 4: 'Bữa trưa ồn ào', 5: 'Trên đường về' }, y: { 2: ['Sáu giờ sáng, ai cũng tỉnh như sáo.'], 3: ['Huy là người đầu tiên bị ướt.'], 4: ['Mười hai bát phở, hết trong năm phút.'], 5: ['Cả xe ngủ, trừ bác tài.'] }, ap: { 2: 'banbe', 3: 'bien', 4: 'doan', 5: 'ruong' } },
  'dp-ban-do': { chude: 'green', y: { 2: ['Phở Hà Nội', 'Vịnh Hạ Long'], 3: ['Mì Quảng', 'Phố cổ Hội An'], 4: ['Hủ tiếu Mỹ Tho', 'Đồng lúa miền Tây'] }, ap: { 2: 'halong', 3: 'hoian', 4: 'ruong' }, hp: { 1: ['Bắc', 'Trung', 'Nam'] }, toi: { 1: [2, 3, 4] }, nut: { 2: 'Về bản đồ', 3: 'Về bản đồ', 4: 'Về bản đồ' } },
  'dp-khoa-hoc': { chude: 'green', phu: { 1: 'Nhóm Hạt Mầm, lớp 7A' }, y: { 2: ['Cây có cần ánh sáng không?', 'Chúng em đoán: cây trong tối sẽ chết'], 3: ['Ba chậu: nắng, trong nhà, tủ tối', 'Tưới như nhau trong bảy ngày'], 4: ['Chậu ngoài nắng có lá xanh nhất', 'Chậu trong tối lá vàng'], 5: ['Cây cần ánh sáng để khoẻ', 'Cây trong tối chưa chết, chúng em đoán sai'] }, hp: { 4: ['Nắng: 12 cm', 'Trong nhà: 14 cm', 'Tối: 9 cm'] }, ap: { 1: 'caydau' }, gc: { 3: 'Nói rõ vì sao tưới nước như nhau.', 4: 'Cho xem ba chậu cây thật.' } },
  'dp-phieu-luu': { chude: 'wood', y: { 2: ['Gió thổi từ hang đá. Xa xa có tiếng nước chảy.'], 3: ['Tối om. Có hai lối: một lối ẩm, một lối khô.'], 4: ['Cầu lắc lư. Bên trái có dây thừng, bên phải không.'] }, hp: { 2: ['Vào hang', 'Ra cầu treo'], 3: ['Lối khô', 'Lối ẩm'], 4: ['Bám dây', 'Chạy thật nhanh'] }, toi: { 2: [3, 4], 3: [6, 5], 4: [6, 5] }, nut: { 5: 'Thử lại', 6: 'Chơi lại' }, nen: { 3: '#d8d2e6', 5: '#f3d6d0', 6: '#ffe9a8' }, ap: { 6: 'cup' } },
};
if (typeof module !== 'undefined') module.exports = { DuAn, DUAN_EXCEL, DUAN_WORD, DUAN_PPT };
