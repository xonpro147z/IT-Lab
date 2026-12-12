import { loadSchools, datalist, openSchoolBook } from './schools.js';
// 👥 Tab Tài khoản của giáo viên: nhập danh sách học sinh từ Excel, tự tạo tên đăng nhập, chia theo lớp.
import { makeUser, uniqueUser } from './accname.js';

let D = { school: '', list: [] }, cls = '*', q = '', showPw = false;
const byClass = (list) => { const m = new Map(); for (const a of list) { const k = a.cls || '—'; if (!m.has(k)) m.set(k, []); m.get(k).push(a); } return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'vi', { numeric: true })); };
const lastName = (n) => String(n).trim().split(/\s+/).pop();
const sortVN = (a, b) => lastName(a.name).localeCompare(lastName(b.name), 'vi') || a.name.localeCompare(b.name, 'vi');

export async function paneAccounts({ T, toast, sure, esc, $, ME, showResults }) {
  const pane = $('#pane');
  try { D = await T.accList(); } catch (e) { pane.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  const save = async (list, msg) => { const r = await T.accSave({ school: D.school, list }); D = await T.accList(); draw(); if (msg) toast(msg); return r; };
  function draw() {
    const groups = byClass(D.list), ql = q.toLowerCase();
    const shown = groups.filter(([c]) => cls === '*' || c === cls).map(([c, l]) => [c, l.filter((a) => !ql || a.name.toLowerCase().includes(ql) || a.u.includes(ql)).sort(sortVN)]).filter(([, l]) => l.length);
    pane.innerHTML = `<div class="acc">
      <div class="card acc-head"><div class="acc-hl"><div class="acc-ic">👥</div><div><h2>Tài khoản học sinh</h2>${ME && ME.r !== 'admin' && !ME.local ? `<p class="scopep">👩‍🏫 Thầy cô đang xem học sinh mình phụ trách${(ME.cls || []).length ? ': lớp <b>' + esc(ME.cls.join(', ')) + '</b>' : ' (chưa được giao lớp – học sinh thầy cô tự thêm sẽ hiện ở đây)'}</p>` : ''}<p class="muted">Chỉ học sinh có tài khoản do thầy cô tạo mới vào được IT Island – ở trường hay ở nhà đều đăng nhập bằng tài khoản này.</p></div></div>
        <div class="acc-stats"><div><b>${D.list.length}</b><span>học sinh</span></div><div><b>${groups.length}</b><span>lớp</span></div></div></div>
      <div class="card acc-bar">
        <label class="acc-school">🏫 Trường <input id="accSchool" class="field" list="schList" placeholder="🔎 Gõ để tìm trường, vd: THCS An Lạc" value="${esc(D.school || '')}"></label><button class="btn sm ghost" id="accBook" title="Xem tên trường, quận, địa chỉ">🏫 Danh bạ</button>
        <button class="btn red" id="accImport">📥 Nhập từ Excel</button><button class="btn" id="accAdd">➕ Thêm học sinh</button>
        <button class="btn ghost" id="accExport">🖨️ Xuất danh sách</button><button class="btn ghost" id="accCloud" title="Đưa tài khoản lên mạng để học sinh đăng nhập tại nhà">☁️ Đồng bộ lên mạng</button>
        <input type="file" id="accFile" accept=".xlsx,.xls" hidden></div>
      <div class="acc-tip">📄 Dùng thẳng <b>danh sách lớp</b> của trường (.xls hoặc .xlsx): cột <b>Họ và tên</b> · <b>Ngày sinh</b> · <b>Lớp</b> (không có cột Lớp thì lấy từ tiêu đề “DANH SÁCH HỌC SINH LỚP 7.8”). Mật khẩu = <b>ngày sinh</b> viết liền (vd 08022014), không có ngày sinh thì 123456; có cột <b>Mật khẩu</b> thì dùng cột đó. Tên đăng nhập tự tạo: <code>26</code> + chữ đầu tên trường + chữ đầu họ, tên đệm + tên. Ví dụ <b>Ngô Văn Hưng</b>, THCS An Lạc → <code>26alnvhung</code>.</div>
      ${D.list.length ? `<div class="acc-filter"><div class="acc-chips"><button data-c="*" class="${cls === '*' ? 'on' : ''}">Tất cả <span>${D.list.length}</span></button>${groups.map(([c, l]) => `<button data-c="${esc(c)}" class="${cls === c ? 'on' : ''}">Lớp ${esc(c)} <span>${l.length}</span></button>`).join('')}</div>
        <input id="accQ" class="field" placeholder="🔎 Tìm tên hoặc tên đăng nhập…" value="${esc(q)}"><label class="acc-pw"><input type="checkbox" id="accPw" ${showPw ? 'checked' : ''}> Hiện mật khẩu</label></div>
      ${shown.map(([c, l]) => `<div class="card acc-cls"><div class="acc-ch"><h3>Lớp ${esc(c)}</h3><span class="muted">${l.length} học sinh</span><button class="btn sm ghost" data-delcls="${esc(c)}">🗑️ Xoá cả lớp</button></div>
        <table class="acc-t"><thead><tr><th>#</th><th>Họ và tên</th><th>Ngày sinh</th><th>Tên đăng nhập</th><th>Mật khẩu</th><th></th></tr></thead><tbody>${l.map((a, i) => `<tr><td>${i + 1}</td><td><b>${esc(a.name)}</b><small>${esc(a.school || '')}</small></td><td>${esc(a.dob || '')}</td><td><code class="acc-u" data-copy="${esc(a.u)}" title="Bấm để sao chép">${esc(a.u)}</code></td><td><code>${showPw ? esc(a.pw) : '••••••'}</code></td>
          <td class="acc-act">${showResults ? `<button class="btn sm ghost" data-res="${esc(a.name)}|${esc(a.cls)}" title="Điểm và bài làm của em">📊</button>` : ''}<button class="btn sm ghost" data-reset="${esc(a.u)}" title="Đặt lại mật khẩu 123456">🔄</button><button class="btn sm ghost" data-del="${esc(a.u)}" title="Xoá">🗑️</button></td></tr>`).join('')}</tbody></table></div>`).join('') || '<div class="card muted">Không tìm thấy học sinh nào.</div>'}`
      : `<div class="card acc-empty"><div class="big">📋</div><h3>Chưa có tài khoản nào</h3><p class="muted">Bấm <b>Nhập từ Excel</b> để tạo tài khoản cho cả lớp trong một lần.</p></div>`}</div>`;
    $('#accBook').onclick = () => openSchoolBook(T, esc);
    loadSchools(T).then((L) => { if (!document.getElementById('schList')) document.body.insertAdjacentHTML('beforeend', datalist(L)); }); // tên trường lấy từ danh bạ để khớp lớp phụ trách của GV
    $('#accSchool').onchange = async (e) => { D.school = e.target.value.trim(); await T.accSave({ school: D.school, list: D.list }); toast('Đã lưu tên trường'); };
    $('#accImport').onclick = () => { if (!$('#accSchool').value.trim()) { toast('Hãy nhập tên trường trước (dùng để tạo tên đăng nhập)'); $('#accSchool').focus(); return; } $('#accFile').click(); };
    $('#accFile').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const r = await T.accReadXlsx(new Uint8Array(await f.arrayBuffer())); e.target.value = ''; if (!r.ok) return toast('❌ ' + r.msg); if (!r.rows.length) return toast('Không thấy học sinh nào trong tệp (cần cột Họ và tên, Lớp)'); preview(r.rows); };
    $('#accAdd').onclick = addOne; $('#accExport').onclick = exportList;
    $('#accCloud').onclick = async () => { const r = await T.accPublish(); toast(r.ok && r.fail && r.fail.length ? `☁️ Đã đưa ${r.sent} tài khoản lên mạng. ${r.fail.length} em không đưa được (lớp không thuộc thầy cô phụ trách – nhờ quản trị viên thêm lớp vào "Lớp phụ trách"): ${r.fail.slice(0, 8).join(', ')}${r.fail.length > 8 ? '…' : ''}` : r.ok ? '☁️ Đã đưa tài khoản lên mạng – học sinh đăng nhập được tại nhà' : '⚠️ Chưa cấu hình Internet (Cài đặt → Thi đấu qua Internet) ' + (r.msg || '')); };
    pane.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { cls = b.dataset.c; draw(); }));
    const qi = $('#accQ'); if (qi) qi.oninput = (e) => { q = e.target.value; const pos = e.target.selectionStart; draw(); const n = $('#accQ'); n.focus(); n.setSelectionRange(pos, pos); };
    const pw = $('#accPw'); if (pw) pw.onchange = (e) => { showPw = e.target.checked; draw(); };
    pane.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.copy); toast('Đã sao chép ' + b.dataset.copy); }));
    pane.querySelectorAll('[data-reset]').forEach((b) => (b.onclick = async () => { if (!(await sure('Đặt lại mật khẩu của ' + b.dataset.reset + ' thành 123456?'))) return; save(D.list.map((a) => (a.u === b.dataset.reset ? { ...a, pw: '123456' } : a)), 'Đã đặt lại mật khẩu 123456'); }));
    pane.querySelectorAll('[data-res]').forEach((b) => (b.onclick = () => { const [n, c] = b.dataset.res.split('|'); showResults(n, c); }));
    pane.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { if (!(await sure('Xoá tài khoản ' + b.dataset.del + '? Học sinh sẽ không đăng nhập được nữa.'))) return; save(D.list.filter((a) => a.u !== b.dataset.del), 'Đã xoá'); }));
    pane.querySelectorAll('[data-delcls]').forEach((b) => (b.onclick = async () => { if (!(await sure('Xoá toàn bộ tài khoản lớp ' + b.dataset.delcls + '?'))) return; cls = '*'; save(D.list.filter((a) => (a.cls || '—') !== b.dataset.delcls), 'Đã xoá lớp ' + b.dataset.delcls); }));
  }
  // xem trước khi nhập: tên đăng nhập tự tạo, đánh dấu trùng
  function preview(rows) {
    const taken = new Set(D.list.map((a) => a.u)), exist = new Set(D.list.map((a) => a.name.toLowerCase() + '|' + a.cls));
    const items = rows.map((r) => { const dup = exist.has(r.name.toLowerCase() + '|' + r.cls); const school = r.school || D.school; return { ...r, school, dup, u: dup ? '' : uniqueUser(makeUser(r.name, school), taken) }; });
    const n = items.filter((x) => !x.dup).length;
    const ov = document.createElement('div'); ov.className = 'acc-modal'; ov.innerHTML = `<div class="acc-mp"><h2>📥 Xem trước ${rows.length} học sinh</h2><p class="muted">Kiểm tra lại tên đăng nhập trước khi tạo. Mật khẩu là <b>ngày sinh</b> viết liền (không có ngày sinh: <b>123456</b>).</p>
      <div class="acc-pv"><table class="acc-t"><thead><tr><th>Họ và tên</th><th>Lớp</th><th>Tên đăng nhập</th><th>Mật khẩu</th></tr></thead><tbody>${items.map((x) => `<tr class="${x.dup ? 'dup' : ''}"><td>${esc(x.name)}</td><td>${esc(x.cls)}</td><td>${x.dup ? '<i>đã có – bỏ qua</i>' : `<code>${esc(x.u)}</code>`}</td><td><code>${esc(x.pw || '123456')}</code></td></tr>`).join('')}</tbody></table></div>
      <div class="acc-mb"><button class="btn ghost" data-no>Huỷ</button><button class="btn red" data-yes ${n ? '' : 'disabled'}>✅ Tạo ${n} tài khoản</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector('[data-no]').onclick = () => ov.remove();
    ov.querySelector('[data-yes]').onclick = async () => { ov.remove(); const add = items.filter((x) => !x.dup).map(({ u, name, cls: c, school, pw }) => ({ u, name, cls: c, school, pw })); await save([...D.list, ...add], `🎉 Đã tạo ${add.length} tài khoản`); };
  }
  function addOne() {
    const ov = document.createElement('div'); ov.className = 'acc-modal'; ov.innerHTML = `<div class="acc-mp sm"><h2>➕ Thêm học sinh</h2>
      <label>Họ và tên</label><input class="field" id="a1n" placeholder="Ngô Văn Hưng"><div class="acc-2"><div><label>Lớp</label><input class="field" id="a1c" placeholder="7A" style="text-transform:uppercase"></div><div><label>Mật khẩu</label><input class="field" id="a1p" placeholder="123456"></div></div>
      <p class="muted">Tên đăng nhập: <code id="a1u">…</code></p><div class="acc-mb"><button class="btn ghost" data-no>Huỷ</button><button class="btn red" data-yes>Thêm</button></div></div>`;
    document.body.appendChild(ov); const g = (id) => ov.querySelector('#' + id);
    const taken = () => new Set(D.list.map((a) => a.u)), gen = () => uniqueUser(makeUser(g('a1n').value, D.school), taken());
    g('a1n').oninput = () => (g('a1u').textContent = g('a1n').value.trim() ? gen() : '…'); g('a1n').focus();
    ov.querySelector('[data-no]').onclick = () => ov.remove();
    ov.querySelector('[data-yes]').onclick = async () => { const name = g('a1n').value.trim().replace(/\s+/g, ' '), c = g('a1c').value.trim().toUpperCase(); if (name.split(' ').length < 2) return toast('Nhập đầy đủ họ và tên'); if (!c) return toast('Nhập lớp'); if (!D.school) return toast('Nhập tên trường ở thanh trên trước'); ov.remove(); const u = gen(); await save([...D.list, { u, name, cls: c, school: D.school, pw: g('a1p').value.trim() }], 'Đã thêm ' + u); };
  }
  async function exportList() {
    const rows = [['Lớp', 'Họ và tên', 'Tên đăng nhập', 'Mật khẩu', 'Trường'], ...[...D.list].sort((a, b) => a.cls.localeCompare(b.cls, 'vi', { numeric: true }) || sortVN(a, b)).map((a) => [a.cls, a.name, a.u, a.pw, a.school])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    if (await T.export({ name: 'tai-khoan-hoc-sinh.csv', csv })) toast('Đã xuất danh sách – mở bằng Excel để in phát cho học sinh');
  }
  draw();
}
