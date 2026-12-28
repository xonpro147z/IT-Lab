// Ngân hàng câu hỏi (giao diện): xem mọi câu của các đề và câu có sẵn, lọc, tìm câu trùng, xếp loại, tạo đề, nhập và xuất Excel.
// Dữ liệu vẫn nằm trong các đề (lib.sets), không có kho thứ hai. Phần tính toán ở qbank.js. editor.js truyền vào X = { C, lib, h, rid, qModal, problems, newSet, saveUrl, saveFile, openSet, back, preview }.
import { SUBJECTS, GROUPS, subjOf, isLesson } from './subjects.js';
import { csvRows } from './pdfimport.js';
import { LEVELS, TYPE_NAMES, typeOf, readBank, makeIndex, markDup, metaOf, filterBank, fullKey, keyOf, bankSheets, templateSheets } from './qbank.js';
import L1 from './bank-l1.js';
import L2 from './bank-l2.js';

const PAGE = 60, F = { text: '', set: '', sj: '', tp: '', lv: '', gr: '', t: '', dup: false }; let X, sel = new Set(), shown = PAGE, IM = null;
const HAVE = [{ id: 'B:L1', title: 'Có sẵn: IC3 GS6 Level 1', subject: 'gs1', fixed: true, qs: L1 }, { id: 'B:L2', title: 'Có sẵn: IC3 GS6 Level 2', subject: 'gs2', fixed: true, qs: L2 }];
const TY = Object.fromEntries(TYPE_NAMES.map((n) => [typeOf(n), n])); TY.hot = 'Bấm vào hình';
const mySets = () => X.lib().sets.filter((s) => !isLesson(s) && s.kind !== 'office' && s.kind !== 'notice');
const all = () => [...mySets(), ...HAVE].flatMap((set) => set.qs.map((q, i) => ({ q, set, i, k: set.id + '|' + q.id })));
const opt = (v, n, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${n}</option>`;
const sjOpts = (cur) => GROUPS.map((g) => `<optgroup label="${g.n}">${g.subs.map((s) => opt(s.id, `${s.n} (${s.k})`, cur)).join('')}</optgroup>`).join('');
const metaLine = (m) => [m.sj && subjOf({ subject: m.sj }).n, m.tp && (subjOf({ subject: m.sj }).topics.find((t) => t.id === m.tp) || {}).n, LEVELS[m.lv], m.gr && 'Khối ' + m.gr].filter(Boolean).map(X.C.esc).join(', ');

// ---------- phần xếp loại trong khung sửa câu hỏi (editor.js gọi) ----------
export function metaFields(q, set, h) {
  const own = { sj: q.sj || '', tp: q.tp || '', lv: q.lv || '', gr: q.gr || '' }, base = subjOf(set), sj = own.sj || (base.id === 'other' ? '' : base.id);
  const el = h(`<div class="qb-meta"><label>Chương trình<select class="field mini" data-m="sj">${opt('', base.id === 'other' ? 'Chưa xếp' : `Theo đề: ${base.n}`, own.sj)}${sjOpts(own.sj)}</select></label><label>Chủ đề<select class="field mini" data-m="tp">${opt('', own.sj || !set.topic ? 'Chưa xếp' : 'Theo đề', own.tp)}${subjOf({ subject: sj }).topics.map((t) => opt(t.id, t.n, own.tp)).join('')}</select></label><label>Độ khó<select class="field mini" data-m="lv">${opt('', 'Chưa xếp', own.lv)}${[1, 2, 3].map((k) => opt(k, LEVELS[k], own.lv)).join('')}</select></label><label>Khối<select class="field mini" data-m="gr">${opt('', 'Theo chương trình', own.gr)}${[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => opt(k, 'Khối ' + k, own.gr)).join('')}</select></label></div>`);
  el.onchange = (e) => { const k = e.target.dataset.m, v = e.target.value; if (v) q[k] = k === 'lv' || k === 'gr' ? +v : v; else delete q[k]; if (k === 'sj') { delete q.tp; el.replaceWith(metaFields(q, set, h)); } }; return el;
}

// ---------- trang ngân hàng ----------
export function drawBank(x) {
  X = x; const { C } = X, P = C.$('#pane'), esc = C.esc, S = mySets(); if (F.set && ![...S, ...HAVE].some((s) => s.id === F.set)) F.set = '';
  P.innerHTML = `<div class="qb"><div class="qb-top"><button class="btn sm ghost" id="qbBack">Danh sách đề</button><h1>Ngân hàng câu hỏi</h1><span class="grow"></span><button class="btn ghost" id="qbTpl">Tải tệp Excel mẫu</button><button class="btn qzb" id="qbImp">Nhập từ Excel</button></div>
    <div class="card qb-f"><input class="field" data-f="text" placeholder="Tìm trong câu hỏi và đáp án" aria-label="Tìm câu hỏi" value="${esc(F.text)}">
      <select class="field" data-f="sj" aria-label="Chương trình">${opt('', 'Mọi chương trình', F.sj)}${sjOpts(F.sj)}</select><select class="field" data-f="tp" aria-label="Chủ đề">${opt('', 'Mọi chủ đề', F.tp)}${F.sj ? subjOf({ subject: F.sj }).topics.map((t) => opt(t.id, t.n, F.tp)).join('') : ''}${opt('-', 'Chưa xếp chủ đề', F.tp)}</select>
      <select class="field" data-f="lv" aria-label="Độ khó">${opt('', 'Mọi độ khó', F.lv)}${[1, 2, 3].map((k) => opt(k, LEVELS[k], F.lv)).join('')}${opt('-', 'Chưa xếp độ khó', F.lv)}</select><select class="field" data-f="gr" aria-label="Khối lớp">${opt('', 'Mọi khối', F.gr)}${[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => opt(k, 'Khối ' + k, F.gr)).join('')}</select>
      <select class="field" data-f="t" aria-label="Dạng câu">${opt('', 'Mọi dạng câu', F.t)}${Object.entries(TY).map(([k, n]) => opt(k, n, F.t)).join('')}</select><select class="field" data-f="set" aria-label="Đề">${opt('', 'Mọi đề', F.set)}${[...S, ...HAVE].map((s) => opt(esc(s.id), esc(s.title), esc(F.set))).join('')}</select><label class="chk"><input type="checkbox" id="qbDup" ${F.dup ? 'checked' : ''}> Chỉ câu bị trùng</label></div>
    <div class="qb-bar" id="qbBar"></div><div class="card qb-list" id="qbList"></div></div>`;
  const list = () => {
    const pool = all(); let L = filterBank(pool, F);
    if (F.dup) { const n = new Map(); for (const p of pool) { const k = fullKey(p.q); n.set(k, (n.get(k) || 0) + 1); } L = L.filter((p) => n.get(fullKey(p.q)) > 1).sort((a, b) => (keyOf(a.q) < keyOf(b.q) ? -1 : keyOf(a.q) > keyOf(b.q) ? 1 : 0)); }
    const live = new Set(pool.map((p) => p.k)); for (const k of sel) if (!live.has(k)) sel.delete(k); return { pool, L };
  };
  const draw = () => {
    const { pool, L } = list(), box = C.$('#qbList'), picked = pool.filter((p) => sel.has(p.k)), edit = picked.filter((p) => !p.set.fixed);
    C.$('#qbBar').innerHTML = `<label class="chk"><input type="checkbox" id="qbAll" ${L.length && L.every((p) => sel.has(p.k)) ? 'checked' : ''}> Chọn ${L.length} câu đang lọc</label><span class="muted">${sel.size ? `Đang chọn ${sel.size} câu` : `Tổng ${pool.length} câu`}</span><span class="grow"></span>${sel.size ? `<button class="btn sm ghost" id="qbTag" ${edit.length ? '' : 'disabled title="Câu có sẵn trong phần mềm đã được xếp loại"'}>Xếp loại</button><button class="btn sm ghost" id="qbDel" ${edit.length ? '' : 'disabled title="Không xoá được câu có sẵn"'}>Xoá</button><button class="btn sm ghost" id="qbXls">Xuất Excel</button><button class="btn sm qzb" id="qbMk">Tạo đề từ ${sel.size} câu</button>` : ''}`;
    box.innerHTML = L.slice(0, shown).map((p) => { const bad = p.set.fixed ? [] : X.problems(p.q); return `<div class="qb-row" data-k="${esc(p.k)}"><input type="checkbox" aria-label="Chọn câu này" ${sel.has(p.k) ? 'checked' : ''}><div class="qb-q"><b>${esc(p.q.q)}</b><small>${TY[p.q.t] || ''}${metaLine(metaOf(p.q, p.set)) ? `, ${metaLine(metaOf(p.q, p.set))}` : ''}</small><small class="muted">${esc(p.set.title)}</small>${bad.length ? `<small class="warnline">${bad.map(esc).join('. ')}</small>` : ''}</div>${p.q.media || p.q.img ? '<span class="pill">Có hình</span>' : ''}<button class="btn sm ghost" data-ed>${p.set.fixed ? 'Xem' : 'Sửa'}</button></div>`; }).join('') || `<div class="lib-empty"><h3>Không có câu nào khớp</h3><p class="muted">Bỏ bớt điều kiện lọc, hoặc nhập thêm câu hỏi từ Excel.</p></div>`;
    if (L.length > shown) { const b = X.h(`<button class="btn ghost qb-more">Xem thêm ${Math.min(PAGE, L.length - shown)} câu</button>`); b.onclick = () => { shown += PAGE; draw(); }; box.appendChild(b); }
    C.$('#qbAll').onchange = (e) => { for (const p of L) e.target.checked ? sel.add(p.k) : sel.delete(p.k); draw(); };
    box.onclick = (e) => {
      const row = e.target.closest('.qb-row'); if (!row) return; const p = L.find((y) => y.k === row.dataset.k); if (e.target.matches('input')) { e.target.checked ? sel.add(p.k) : sel.delete(p.k); return draw(); }
      if (e.target.closest('[data-ed]')) { if (p.set.fixed) return X.preview({ ...p.set, qs: [p.q] }, 0); X.qModal(p.set, p.i, null, async (q) => { const i = p.set.qs.findIndex((y) => y.id === p.q.id); if (i < 0) return; p.set.qs[i] = q; await C.T.putSet(JSON.parse(JSON.stringify(p.set))); draw(); C.toast('Đã lưu câu hỏi'); }); }
    };
    const on = (id, f) => { const b = C.$(id); if (b) b.onclick = f; };
    on('#qbMk', async () => { const s = X.newSet('Đề từ ngân hàng ' + new Date().toLocaleDateString('vi-VN'), picked.map((p) => copyQ(p.q, p.set))), one = new Set(picked.map((p) => metaOf(p.q, p.set).sj)); if (one.size === 1) s.subject = [...one][0]; sel.clear(); await X.openSet(s, true); C.toast(`Đã tạo đề ${s.qs.length} câu`); });
    on('#qbXls', () => saveXls(picked)); on('#qbTag', () => tagModal(edit, draw));
    on('#qbDel', async () => { if (!(await C.sure(`Xoá ${edit.length} câu hỏi?`, `Các câu này sẽ bị xoá khỏi ${new Set(edit.map((p) => p.set.id)).size} đề.${edit.length < picked.length ? ' Câu có sẵn trong phần mềm được giữ lại.' : ''} Kết quả học sinh đã làm vẫn được giữ.`, 'Xoá', true))) return; await change(edit, (s, ids) => { s.qs = s.qs.filter((q) => !ids.has(q.id)); }); sel.clear(); draw(); });
  };
  P.querySelectorAll('[data-f]').forEach((e) => { const go = () => { F[e.dataset.f] = e.value; shown = PAGE; if (e.dataset.f === 'sj') { F.tp = ''; return drawBank(X); } draw(); }; if (e.tagName === 'INPUT') e.oninput = () => { clearTimeout(drawBank.t); drawBank.t = setTimeout(go, 200); }; else e.onchange = go; });
  C.$('#qbDup').onchange = (e) => { F.dup = e.target.checked; shown = PAGE; draw(); }; C.$('#qbBack').onclick = X.back; C.$('#qbTpl').onclick = () => template(C); C.$('#qbImp').onclick = () => pickExcel(X); draw();
}
// câu chép sang đề khác: giữ xếp loại của đề gốc trên chính câu đó
function copyQ(q, set) { const n = JSON.parse(JSON.stringify(q)), m = metaOf(q, set); n.id = X.rid('g'); delete n.dom; for (const k of ['sj', 'tp', 'lv', 'gr']) if (m[k]) n[k] = m[k]; return n; }
async function change(L, fn) { const by = new Map(); for (const p of L) { if (!by.has(p.set)) by.set(p.set, new Set()); by.get(p.set).add(p.q.id); } for (const [s, ids] of by) { fn(s, ids); await X.C.T.putSet(JSON.parse(JSON.stringify(s))); } }
async function saveXls(L) { const { C } = X, ok = L.filter((p) => p.q.t !== 'hot'), r = await C.T.bank('write', { name: 'Ngan hang cau hoi.xlsx', sheets: bankSheets(ok) }); if (r.ok) C.toast(`Đã xuất ${ok.length} câu${ok.length < L.length ? `. ${L.length - ok.length} câu bấm vào hình không xuất được sang Excel` : ''}`, 5000); else if (!r.cancel) C.toast(r.msg || 'Chưa lưu được tệp', 5000); }
export async function template(C) { const r = await C.T.bank('write', { name: 'Mau nhap cau hoi.xlsx', sheets: templateSheets() }); if (r.ok) C.toast('Đã lưu tệp mẫu. Thầy cô điền vào trang "Câu hỏi" rồi bấm Nhập từ Excel.', 5000); else if (!r.cancel) C.toast(r.msg || 'Chưa lưu được tệp', 5000); }
function tagModal(L, done) {
  const { C } = X, q = {}, d = X.h(`<div class="qb-dlg"><div class="card" role="dialog" aria-label="Xếp loại câu hỏi"><h3>Xếp loại ${L.length} câu</h3><p class="muted">Ô để trống thì giữ nguyên như cũ.</p><div data-m></div><div class="row end"><button class="btn ghost" data-x>Huỷ</button><button class="btn qzb" data-ok>Lưu</button></div></div></div>`); d.querySelector('[data-m]').appendChild(metaFields(q, {}, X.h)); document.body.appendChild(d);
  d.querySelector('[data-x]').onclick = () => d.remove(); d.querySelector('[data-ok]').onclick = async () => { d.remove(); if (!Object.keys(q).length) return; await change(L, (s, ids) => { for (const y of s.qs) if (ids.has(y.id)) { if (q.sj && q.sj !== y.sj) delete y.tp; Object.assign(y, q); } }); done(); C.toast(`Đã xếp loại ${L.length} câu`); };
}

// ---------- nhập Excel ----------
export function pickExcel(x) { X = x; const i = Object.assign(document.createElement('input'), { type: 'file', multiple: true, accept: '.xlsx,.xlsm,.csv,.png,.jpg,.jpeg,.gif,.webp' }); i.onchange = () => i.files.length && importFiles(X, [...i.files]); i.click(); }
// trả false nếu tệp không theo mẫu ngân hàng, để editor.js dùng bộ nhận dạng cũ
export async function importFiles(x, files, quiet) {
  X = x; const { C } = X, f = files.find((y) => /\.(xlsx|xlsm|csv)$/i.test(y.name)); if (!f) { C.toast('Chọn một tệp Excel, có thể kèm các tệp ảnh', 5000); return false; } let rows, img = {};
  if (/\.csv$/i.test(f.name)) rows = csvRows((await f.text()).replace(/^\ufeff/, '')).map((c, i) => ({ n: i + 1, c })); else { const r = await C.T.bank('read', { bytes: new Uint8Array(await f.arrayBuffer()) }); if (!r.ok) { if (!quiet) C.toast('Không đọc được tệp: ' + r.msg, 6000); return false; } rows = r.rows; img = r.img || {}; }
  const R = readBank(rows, { img, files: new Map(files.filter((y) => y.type.startsWith('image/')).map((y) => [y.name.toLowerCase(), y])) });
  if (!R || !R.length) { if (!quiet) C.toast(R ? 'Tệp chưa có câu hỏi nào dưới dòng tiêu đề' : 'Tệp này không có dòng tiêu đề theo mẫu. Thầy cô bấm Tải tệp Excel mẫu, hoặc dùng mục Nhập từ tệp để máy tự nhận dạng.', 7000); return false; }
  IM = { name: f.name.replace(/\.[a-z]+$/i, ''), rows: R, tab: 'all', to: '' }; check(true); drawImport(); return true;
}
function check(first) { const ix = makeIndex(all().map((p) => ({ q: p.q, ref: { set: p.set.title } }))); for (const r of IM.rows) r.dup = null; markDup(IM.rows.filter((r) => !r.err.length), ix); if (first) for (const r of IM.rows) r.use = !r.err.length && !(r.dup && r.dup.kind === 'same'); }
const TABS = [['all', 'Tất cả', () => true], ['err', 'Có lỗi', (r) => r.err.length], ['dup', 'Trùng', (r) => r.dup], ['warn', 'Cần xem lại', (r) => r.warn.length && !r.err.length]];
const dupText = (d) => `${d.kind === 'same' ? 'Trùng hẳn' : 'Cùng câu hỏi, khác đáp án'} với ${d.ref.set ? `câu trong "${d.ref.set}"` : `dòng ${d.ref.line}`}`;
function ansOf(q) { const A = 'ABCDEFGH'; return q.t === 'multi' ? (q.a || []).map((i) => A[i]).join(', ') : q.t === 'yesno' ? (q.a || []).map((v) => (v ? 'Đ' : 'S')).join(', ') : q.t === 'match' ? 'Theo cặp' : q.t === 'order' ? 'Theo thứ tự' : A[q.a] || ''; }
function drawImport() {
  const { C } = X, esc = C.esc, R = IM.rows, n = (f) => R.filter(f).length, tab = TABS.find((t) => t[0] === IM.tab), use = n((r) => r.use), pics = IM.urls || (IM.urls = new Map());
  const src = (r) => { if (!r.pic) return ''; if (typeof r.pic === 'string') return r.pic; if (!pics.has(r.pic)) pics.set(r.pic, URL.createObjectURL(r.pic)); return pics.get(r.pic); };
  C.$('#pane').innerHTML = `<div class="qb"><div class="qb-top"><button class="btn sm ghost" id="imBack">Ngân hàng câu hỏi</button><h1>Xem trước khi nhập</h1></div>
    <div class="sumrow">${[['Dòng đọc được', R.length], ['Sẽ nhập', use], ['Có lỗi', n((r) => r.err.length)], ['Trùng', n((r) => r.dup)]].map(([a, b]) => `<div class="card sum"><b>${b}</b><span>${a}</span></div>`).join('')}</div>
    <div class="card qb-to"><label>Nhập vào<select class="field" id="imTo">${opt('', 'Đề mới', IM.to)}${mySets().map((s) => opt(esc(s.id), esc(s.title), esc(IM.to))).join('')}</select></label>${IM.to ? '' : `<label>Tên đề<input class="field" id="imName" value="${esc(IM.name)}"></label>`}<span class="grow"></span><button class="btn qzb" id="imGo" ${use ? '' : 'disabled'}>Nhập ${use} câu</button></div>
    <div class="lib-tabs">${TABS.map(([k, t, f]) => `<button data-t="${k}" class="${IM.tab === k ? 'on' : ''}">${t} (${n(f)})</button>`).join('')}</div>
    <div class="card qb-tw"><table class="tbl qb-im"><tr><th></th><th>Dòng</th><th>Câu hỏi</th><th>Đáp án</th><th>Xếp loại</th><th></th></tr>${R.map((r, i) => (!tab[2](r) ? '' : `<tr class="${r.err.length ? 'bad' : r.dup ? 'dup' : ''}" data-i="${i}"><td><input type="checkbox" aria-label="Nhập dòng ${r.n}" ${r.use ? 'checked' : ''} ${r.err.length ? 'disabled' : ''}></td><td>${r.n}</td><td><b>${esc(r.q.q) || '<i>(chưa có nội dung)</i>'}</b>${src(r) ? `<img src="${esc(src(r))}" alt="Hình của dòng ${r.n}">` : ''}<small>${esc((r.q.o || r.q.s || r.q.items || (r.q.L || []).map((l, k) => `${l} = ${r.q.R[k]}`)).map((o, k) => `${'ABCDEFGH'[k]}. ${o}`).join('   '))}</small>${r.err.map((e) => `<em class="e">${e.col ? `Ô ${e.col}${r.n}: ` : ''}${esc(e.m)}</em>`).join('')}${r.dup ? `<em class="d">${esc(dupText(r.dup))}</em>` : ''}${r.warn.map((w) => `<em class="w">${esc(w)}</em>`).join('')}</td><td>${TY[r.q.t] || ''}<small>${r.err.length ? '' : esc(ansOf(r.q))}</small></td><td>${metaLine(metaOf(r.q, {})) || '<span class="muted">Chưa xếp</span>'}</td><td><button class="btn sm ghost" data-ed>Sửa</button></td></tr>`)).join('')}</table></div></div>`;
  C.$('#imBack').onclick = async () => { if (await C.sure('Bỏ lần nhập này?', 'Các câu trong tệp chưa được lưu.', 'Bỏ')) { close(); drawBank(X); } }; C.$('#imTo').onchange = (e) => { IM.to = e.target.value; drawImport(); }; const nm = C.$('#imName'); if (nm) nm.oninput = () => { IM.name = nm.value; };
  C.$('#pane').querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { IM.tab = b.dataset.t; drawImport(); }));
  C.$('#pane .qb-im').onclick = (e) => { const tr = e.target.closest('[data-i]'); if (!tr) return; const r = R[+tr.dataset.i]; if (e.target.matches('input')) { r.use = e.target.checked; const y = scrollY; drawImport(); scrollTo(0, y); } else if (e.target.closest('[data-ed]')) fixRow(r); };
  C.$('#imGo').onclick = save;
}
function close() { for (const u of (IM.urls || new Map()).values()) URL.revokeObjectURL(u); IM = null; }
// sửa ngay câu lỗi: đưa câu về dạng khung sửa đọc được, lưu xong thì kiểm tra lại cả câu trùng
function fixRow(r) {
  const lost = r.err.some((e) => e.k === 'a'), q = JSON.parse(JSON.stringify(r.q)), pad = (a, n) => { a = a || []; while (a.length < n) a.push(''); return a; }; if (['one', 'multi', 'drop'].includes(q.t)) { q.o = pad(q.o, 2); if (q.t === 'multi') { q.a = Array.isArray(q.a) && !lost ? q.a : []; q.n = q.a.length; } else q.a = lost ? -1 : q.a || 0; /* chưa rõ đáp án: không tích sẵn ô nào */ } if (q.t === 'yesno') { q.s = pad(q.s, 1); q.a = q.s.map((_, i) => !!(q.a || [])[i]); } if (q.t === 'order') q.items = pad(q.items, 2); if (q.t === 'match') { q.L = pad(q.L, 2); q.R = pad(q.R, 2); q.a = q.L.map((_, i) => i); }
  X.qModal({ title: IM.name, qs: [] }, -1, q, (n) => { const p = X.problems(n); r.q = n; r.err = p.map((m) => ({ col: '', m })); r.warn = []; if (n.media) r.pic = null; check(); r.use = !p.length; const y = scrollY; drawImport(); scrollTo(0, y); });
}
async function save() {
  const { C } = X, L = IM.rows.filter((r) => r.use && !r.err.length), b = C.$('#imGo'); if (!L.length) return; b.disabled = true; const qs = []; let miss = 0;
  for (const [i, r] of L.entries()) { b.textContent = `Đang lưu ${i + 1}/${L.length}`; const q = { e: '', ...r.q, id: X.rid('g') }; if (r.pic) { const m = typeof r.pic === 'string' ? await X.saveUrl(r.pic) : await X.saveFile(r.pic); if (m) q.media = m; else miss++; } qs.push(q); }
  const old = IM.to && X.lib().sets.find((s) => s.id === IM.to), s = old || X.newSet((IM.name || '').trim() || 'Đề nhập từ Excel'); s.qs = [...s.qs, ...qs]; if (!old) { const sj = new Set(qs.map((q) => q.sj || '')); if (sj.size === 1) s.subject = [...sj][0]; } close(); await X.openSet(s, !old); C.toast(`Đã nhập ${qs.length} câu${miss ? `. ${miss} ảnh chưa lưu được, thầy cô thêm lại trong đề` : ''}`, 5000);
}
