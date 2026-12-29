// Excel: Lọc (AutoFilter), Kiểm tra dữ liệu (Data Validation) và PivotTable. Nạp sau excel-pro.js, chỉ thêm vào ribbon và gọi lại hàm có sẵn.
function xlKiem(r, c, val) { // false: giá trị bị Data Validation từ chối
  const q = (S.valid || []).find((v) => r >= v.r1 && r <= v.r2 && c >= v.c1 && c <= v.c2); if (!q || val === '' || val[0] === '=') return true;
  const x = literal(val), ok = q.kieu === 'list' ? q.ds.some((d) => d.toLowerCase() === String(val).trim().toLowerCase()) : typeof x === 'number' && (q.kieu !== 'whole' || Number.isInteger(x)) && x >= q.min && x <= q.max;
  if (!ok) setTimeout(() => modal(`<h3>Microsoft Excel</h3><p>This value doesn't match the data validation restrictions defined for this cell.</p><p style="color:#605e5c">${q.kieu === 'list' ? 'Giá trị được phép: ' + escapeHtml(q.ds.join(', ')) : `Chỉ nhận số từ ${q.min} đến ${q.max}.`}</p>`, [['OK', 'primary']]), 0);
  return ok;
}
(() => {
  const one = (n) => n.r1 === n.r2 && n.c1 === n.c2, vung = () => { const n = norm(sel); return one(n) ? dataRegion() : n; }, ten = (n) => `${addr(n.r1, n.c1)}:${addr(n.r2, n.c2)}`;
  const chu = (r, c) => { const v = getVal(r, c); return v === '' ? '(Blanks)' : fmt(v, (cell(r, c) || { s: {} }).s); };
  // ----- Lọc -----
  function apLoc() {
    const f = S.filter; $$('.locnut', grid).forEach((b) => b.remove()); $$('tr.loc-an', grid).forEach((t) => t.classList.remove('loc-an')); const nut = $('#btnLoc'); if (nut) nut.classList.toggle('on', !!f); if (!f) return;
    for (let r = f.r1 + 1; r <= f.r2; r++) if (Object.entries(f.bo).some(([c, L]) => L.includes(chu(r, +c)))) grid.tBodies[0].rows[r].classList.add('loc-an');
    for (let c = f.c1; c <= f.c2; c++) { const b = document.createElement('button'); b.className = 'locnut' + ((f.bo[c] || []).length ? ' co' : ''); b.title = 'Filter'; b.setAttribute('aria-label', 'Lọc cột ' + chu(f.r1, c)); b.innerHTML = '<svg viewBox="0 0 10 6" width="9"><path d="M0 0h10L5 6z" fill="currentColor"/></svg>'; b.onmousedown = (e) => e.stopPropagation(); b.onclick = (e) => { e.stopPropagation(); bang(c, b); }; td(f.r1, c).append(b); }
  }
  const _ra = renderAll; renderAll = function () { _ra(); apLoc(); };
  function bat() { snapshot(); if (S.filter) S.filter = null; else { const n = dataRegion(); if (n.r1 === n.r2) return toast('Bấm vào một ô trong bảng dữ liệu trước nhé.', 'warn'); S.filter = { ...n, bo: {} }; } renderAll(); }
  async function bang(c) {
    const f = S.filter, co = [...new Set(Array.from({ length: f.r2 - f.r1 }, (_, i) => chu(f.r1 + 1 + i, c)))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })), bo = f.bo[c] || [];
    const p = modal(`<h3>Filter: ${escapeHtml(chu(f.r1, c))}</h3><label class="locd"><input type="checkbox" class="locall" ${bo.length ? '' : 'checked'}> (Select All)</label><div class="locl">${co.map((x, i) => `<label class="locd"><input type="checkbox" data-k="${i}" ${bo.includes(x) ? '' : 'checked'}> ${escapeHtml(x)}</label>`).join('')}</div>`, [['Cancel'], ['OK', 'primary']]);
    const box = $$('.modal').pop(), o = $$('[data-k]', box), all = $('.locall', box); all.onchange = () => o.forEach((x) => (x.checked = all.checked)); const r = await p; if (r.i !== 1) return;
    const an = co.filter((_, i) => !o[i].checked); if (an.length === co.length) return toast('Chọn ít nhất một mục để hiện.', 'warn'); snapshot(); if (an.length) S.filter.bo[c] = an; else delete S.filter.bo[c]; renderAll();
  }
  // ----- Kiểm tra dữ liệu -----
  async function kiemTra() {
    const n = norm(sel), cu = (S.valid || []).find((v) => v.r1 === n.r1 && v.c1 === n.c1) || {};
    const p = modal(`<h3>Data Validation: ${ten(n)}</h3><p>Allow: <select class="rs vk" style="height:28px"><option value="any">Any value</option><option value="whole" ${cu.kieu === 'whole' ? 'selected' : ''}>Whole number</option><option value="decimal" ${cu.kieu === 'decimal' ? 'selected' : ''}>Decimal</option><option value="list" ${cu.kieu === 'list' ? 'selected' : ''}>List</option></select></p>
      <p class="vs">Minimum: <input class="rs vmin" type="number" value="${cu.min ?? 0}" style="width:80px;height:28px"> Maximum: <input class="rs vmax" type="number" value="${cu.max ?? 10}" style="width:80px;height:28px"></p><p class="vl">Source (ngăn cách bằng dấu phẩy):<br><input class="rs vds" value="${escapeHtml((cu.ds || []).join(', '))}" style="width:100%;height:28px" placeholder="Còn, Đã mượn"></p>`, [['Cancel'], ['OK', 'primary']]);
    const box = $$('.modal').pop(), k = $('.vk', box), ve = () => { $('.vs', box).hidden = !['whole', 'decimal'].includes(k.value); $('.vl', box).hidden = k.value !== 'list'; }; k.onchange = ve; ve();
    const lay = { min: $('.vmin', box), max: $('.vmax', box), ds: $('.vds', box) }, r = await p; if (r.i !== 1) return;
    datKiem(n, k.value, { min: +lay.min.value, max: +lay.max.value, ds: lay.ds.value.split(/[,;]/).map((x) => x.trim()).filter(Boolean) });
  }
  function datKiem(n, kieu, o) { snapshot(); S.valid = (S.valid || []).filter((v) => v.r2 < n.r1 || v.r1 > n.r2 || v.c2 < n.c1 || v.c1 > n.c2); if (kieu !== 'any') S.valid.push({ ...n, kieu, ...(kieu === 'list' ? { ds: o.ds } : { min: o.min, max: o.max }) }); drawSel(); }
  // ô có danh sách: mũi tên chọn nhanh khi đứng ở ô đó
  const _ds = drawSel; drawSel = function () {
    _ds(); $('#vnut')?.remove(); if (editing) return; const q = (S.valid || []).find((v) => v.kieu === 'list' && act.r >= v.r1 && act.r <= v.r2 && act.c >= v.c1 && act.c <= v.c2); if (!q) return;
    const b = document.createElement('button'), k = cellRect(act.r, act.c); b.id = 'vnut'; b.title = 'Chọn từ danh sách'; b.textContent = '▾'; Object.assign(b.style, { left: k.x + k.w + 'px', top: k.y + 'px', height: k.h + 'px' }); b.onmousedown = (e) => { e.stopPropagation(); e.preventDefault(); };
    b.onclick = (e) => { e.stopPropagation(); dropdown(b, q.ds.map((x) => `<div class="it" data-v="${escapeHtml(x)}">${escapeHtml(x)}</div>`).join(''), (v) => { snapshot(); setRaw(act.r, act.c, v); renderAll(); drawSel(); }); }; inner.append(b);
  };
  // ----- PivotTable: gom nhóm một cột, tính tổng hoặc đếm một cột -----
  function tinhPivot(p) {
    const g = new Map(); for (let r = p.r1 + 1; r <= p.r2; r++) { const k = chu(r, p.hang), v = getVal(r, p.gt); if (!g.has(k)) g.set(k, []); g.get(k).push(v); }
    const f = { sum: (L) => L.reduce((a, x) => a + (typeof x === 'number' ? x : 0), 0), count: (L) => L.filter((x) => x !== '').length, avg: (L) => { const n = L.filter((x) => typeof x === 'number'); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0; } }[p.tinh], T = [...g].sort((a, b) => a[0].localeCompare(b[0], 'vi', { numeric: true })).map(([k, L]) => [k, f(L)]);
    return [['Row Labels', { sum: 'Sum of ', count: 'Count of ', avg: 'Average of ' }[p.tinh] + chu(p.r1, p.gt)], ...T, ['Grand Total', f([...g.values()].flat())]];
  }
  function vePivot(p) { for (let i = 0; i < (p.dai || 0); i++) for (const d of [0, 1]) delete S.cells[addr(p.r + i, p.c + d)]; const T = tinhPivot(p); T.forEach((h, i) => h.forEach((v, j) => { setRaw(p.r + i, p.c + j, String(v)); setStyle(p.r + i, p.c + j, i === 0 || i === T.length - 1 ? { b: 1, fill: '#d9e1f2' } : { b: null, fill: null }); })); p.dai = T.length; }
  async function pivot() {
    const n = vung(); if (n.r2 - n.r1 < 1 || n.c2 === n.c1) return toast('Bấm vào một ô trong bảng dữ liệu trước, bảng cần có hàng tiêu đề.', 'warn');
    const o = (so) => Array.from({ length: n.c2 - n.c1 + 1 }, (_, i) => n.c1 + i).map((c) => `<option value="${c}" ${so && typeof getVal(n.r1 + 1, c) === 'number' ? 'selected' : ''}>${escapeHtml(chu(n.r1, c))}</option>`).join('');
    const r = await modal(`<h3>PivotTable from ${ten(n)}</h3><p>Rows (gom nhóm theo): <select class="rs" style="height:28px">${o()}</select></p><p>Values (tính trên cột): <select class="rs" style="height:28px">${o(1)}</select></p><p>Summarize by: <select class="rs" style="height:28px"><option value="sum">Sum</option><option value="count">Count</option><option value="avg">Average</option></select></p><p>Location (ô đặt bảng): <input class="rs" value="${addr(n.r1, Math.min(COLS - 2, n.c2 + 2))}" style="width:80px;height:28px"></p>`, [['Cancel'], ['OK', 'primary']]);
    if (r.i !== 1) return; const at = parseAddr(String(r.v[3]).toUpperCase()); if (!at) return toast('Ô đặt bảng chưa đúng, ví dụ F2.', 'err'); themPivot(n, +r.v[0], +r.v[1], r.v[2], at);
  }
  function themPivot(n, hang, gt, tinh, at) {
    const p = { ...n, hang, gt, tinh, r: at.r, c: at.c }, T = tinhPivot(p); for (let i = 0; i < T.length; i++) for (const d of [0, 1]) if ((cell(at.r + i, at.c + d) || { raw: '' }).raw !== '') { toast('Chỗ đặt bảng đang có dữ liệu. Chọn ô trống khác nhé.', 'err'); return false; }
    snapshot(); (S.pivots = S.pivots || []).push(p); vePivot(p); renderAll(); select(at.r, at.c); return true;
  }
  const lamMoi = () => { if (!(S.pivots || []).length) return toast('Trang tính chưa có PivotTable nào.', 'warn'); snapshot(); S.pivots.forEach(vePivot); renderAll(); toast('Đã tính lại PivotTable.', 'ok'); };
  PRO.addGroups('data', PRO.grp('Filter', PRO.big('btnLoc', 'filter', 'Filter', 'Filter')) + PRO.grp('Data Tools', PRO.big('btnKiem', 'datavalid', 'Data<br>Validation', 'Data Validation') + PRO.big('btnRef', 'refresh', 'Refresh<br>All', 'Refresh All')));
  PRO.addGroups('insert', PRO.grp('PivotTables', PRO.big('btnPivot', 'pivot', 'PivotTable', 'PivotTable')), { prepend: true });
  $('#btnLoc').onclick = bat; $('#btnKiem').onclick = kiemTra; $('#btnRef').onclick = lamMoi; $('#btnPivot').onclick = pivot;
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); if (editing) commitEdit(); bat(); } });
  document.head.insertAdjacentHTML('beforeend', '<style>tr.loc-an{display:none}.locnut{position:absolute;right:1px;bottom:1px;width:17px;height:16px;padding:0;border:1px solid #ababab;background:#fff;color:#444;cursor:pointer;display:grid;place-items:center}.locnut.co{background:#107c41;color:#fff}#grid td:has(.locnut){position:relative;padding-right:19px}.locd{display:flex;gap:8px;padding:4px 2px;font-size:14px}.locl{max-height:240px;overflow:auto;border:1px solid #ddd;padding:4px 8px;margin-top:6px}#vnut{position:absolute;z-index:6;width:20px;border:1px solid #ababab;background:#f3f2f1;cursor:pointer;padding:0}</style>');
  window.__xl.loc = { bat, datKiem, themPivot, tinhPivot, lamMoi };
})();
