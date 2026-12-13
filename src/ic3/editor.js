// Khu vực giáo viên – SOẠN ĐỀ: danh sách đề, trình soạn câu hỏi (6 dạng), ảnh/GIF/video, meme, nhập PDF/Word, xem thử
import { renderQ, isAnswered, isCorrect, mediaEl, showMeme, TYPE_LABEL, qText, fmt, plain, answerText, QCOL } from './qrender.js';
import { extractPdf, extractDocx, extractText, extractHtml, csvRows, parseRows, rowsToText, parseQuestions } from './pdfimport.js';
import { SUBJECTS, GROUPS, OTHER, subjOf, topicOf, isLesson, subjOptions, topicOptions, cover } from './subjects.js';
import L1 from './bank-l1.js';
import L2 from './bank-l2.js';

let C; // ngữ cảnh từ teacher.js: { T, toast, sure, esc, $ }
let lib = null, view = 'list', editId = null, openQ = -1, saveTm = null, importState = null;
const rid = (p) => p + Math.random().toString(16).slice(2, 10);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const TYPES = [['one', '◉ Một đáp án'], ['multi', '☑ Nhiều đáp án'], ['yesno', '✓✗ Đúng / Sai'], ['match', '⇄ Ghép nối kéo thả'], ['order', '↕ Sắp xếp thứ tự'], ['hot', '🎯 Bấm vào hình'], ['drop', '▾ Chọn từ thả xuống']];
const TNAME = Object.fromEntries(TYPES);
const pane = () => C.$('#pane');

export async function paneSets(ctx) {
  C = ctx;
  if (!lib) lib = await C.T.lib();
  if (view === 'edit' && lib.sets.find((s) => s.id === editId)) return drawEdit();
  if (view === 'import') return drawImport();
  if (view === 'memes') return drawMemes();
  view = 'list'; drawList();
}

// ================= LƯU =================
function cur() { return lib.sets.find((s) => s.id === editId); }
function touch(now) {
  const st = C.$('#saveSt'); if (st) { st.textContent = 'Đang lưu…'; st.className = 'savest'; }
  clearTimeout(saveTm);
  const go = async () => { const s = cur(); if (!s) return; await C.T.putSet(JSON.parse(JSON.stringify(s))); const e = C.$('#saveSt'); if (e) { e.textContent = '✓ Đã lưu'; e.className = 'savest ok'; } };
  if (now) return go(); saveTm = setTimeout(go, 600);
  clearTimeout(aiTm); aiTm = setTimeout(() => aiAuto(C.T, C.toast, true), 30000); // vừa sửa đề → 30 giây sau AI viết lời giải cho câu mới
}
function newSet(title, qs = []) { return { id: rid('s'), title: title || 'Đề mới', subject: '', topic: '', grade: '', desc: '', practice: true, exam: true, time: 15, shuffle: true, published: false, memes: { ok: [], no: [] }, qs, updated: Date.now() }; }
function blankQ(t) {
  const q = { id: rid('g'), t, q: '', e: '' };
  if (t === 'one') Object.assign(q, { o: ['', '', '', ''], a: 0 });
  if (t === 'drop') Object.assign(q, { q: 'Câu có chỗ trống ____ để chọn từ.', o: ['', '', '', ''], a: 0 });
  if (t === 'multi') Object.assign(q, { o: ['', '', '', ''], a: [0, 1], n: 2 });
  if (t === 'yesno') Object.assign(q, { s: ['', ''], a: [true, false] });
  if (t === 'match') Object.assign(q, { L: ['', '', ''], R: ['', '', ''], a: [0, 1, 2] });
  if (t === 'order') Object.assign(q, { items: ['', '', ''] });
  if (t === 'hot') Object.assign(q, { img: null, box: null, a: 'box' });
  return q;
}
// đổi dạng câu: giữ lại nội dung dùng được
function convertQ(q, t) {
  const n = blankQ(t); n.id = q.id; n.q = q.q; n.e = q.e; if (q.media) n.media = q.media; if (q.okm) n.okm = q.okm; if (q.nom) n.nom = q.nom;
  const texts = q.o || q.s || q.items || q.L || [];
  if (t === 'drop') { n.q = q.q || n.q; if (texts.length >= 2) n.o = texts.slice(); n.a = Array.isArray(q.a) ? q.a[0] || 0 : typeof q.a === 'number' ? q.a : 0; }
  if (t === 'one' || t === 'multi') { if (texts.length >= 2) n.o = texts.slice(); if (t === 'one') n.a = Array.isArray(q.a) ? q.a[0] || 0 : typeof q.a === 'number' ? q.a : 0; else { n.a = Array.isArray(q.a) ? q.a.slice() : typeof q.a === 'number' ? [q.a] : [0]; n.n = n.a.length; } }
  if (t === 'yesno' && texts.length) { n.s = texts.slice(); n.a = n.s.map(() => true); }
  if (t === 'order' && texts.length >= 2) n.items = texts.slice();
  if (t === 'match' && texts.length >= 2) { n.L = texts.slice(); n.R = q.R ? q.R.slice() : texts.map(() => ''); n.a = n.L.map((_, i) => i); }
  if (t === 'hot' && q.media && q.media.k === 'img') { n.img = q.media; delete n.media; }
  return n;
}
export function problems(q) {
  const p = [], empty = (a) => !a || a.some((x) => !String(x).trim());
  if (!String(q.q || '').trim()) p.push('Chưa có nội dung câu hỏi');
  if (q.t === 'drop' && !/_{3,}|…{2,}|\.{5,}/.test(q.q || '')) p.push('Câu hỏi cần có chỗ trống “____” để đặt ô thả xuống');
  if (q.t === 'one' || q.t === 'multi' || q.t === 'drop') { if (q.o.length < 2) p.push('Cần ít nhất 2 phương án'); if (empty(q.o)) p.push('Có phương án đang trống'); }
  if (q.t === 'multi' && q.a.length < 2) p.push('Dạng nhiều đáp án cần ít nhất 2 đáp án đúng');
  if (q.t === 'yesno') { if (!q.s.length) p.push('Cần ít nhất 1 ý'); if (empty(q.s)) p.push('Có ý đang trống'); }
  if (q.t === 'match') { if (q.L.length < 2) p.push('Cần ít nhất 2 cặp'); if (empty(q.L) || empty(q.R)) p.push('Có ô ghép đang trống'); } // vế phải được trùng nhau: nhiều mục cùng một đáp án (vd: Hệ thống / Ứng dụng)
  if (q.t === 'order') { if (q.items.length < 2) p.push('Cần ít nhất 2 bước'); if (empty(q.items)) p.push('Có bước đang trống'); }
  if (q.t === 'hot') { if (!q.img) p.push('Chưa có ảnh'); else if (!q.box || q.box.w < 1) p.push('Chưa khoanh vùng đúng trên ảnh'); }
  return p;
}

// ================= MEDIA: dán / kéo thả / chọn tệp / link =================
async function bytesOf(file) { return new Uint8Array(await file.arrayBuffer()); }
async function saveFile(file) { if (file.size > 80 * 1024 * 1024) return C.toast('Tệp quá lớn (tối đa 80 MB)'); const r = await C.T.saveMedia(await bytesOf(file)); if (!r.ok) C.toast('⚠️ ' + r.msg); return r.ok ? { f: r.f, k: r.k } : null; }
async function saveUrl(u) { const r = await C.T.mediaFromUrl(u); if (!r.ok) C.toast('⚠️ ' + r.msg); return r.ok ? { f: r.f, k: r.k } : null; }
// lấy media từ dữ liệu dán/kéo thả: ưu tiên link gốc (giữ được ảnh động GIF), sau đó tới tệp
async function fromTransfer(dt) {
  const html = dt.getData('text/html'), uri = (dt.getData('text/uri-list') || '').split('\n').find((x) => x && !x.startsWith('#')), txt = dt.getData('text/plain');
  const src = (html.match(/<img[^>]+src="([^"]+)"/i) || [])[1];
  const files = [...(dt.files || [])].filter((f) => /^(image|video)\//.test(f.type));
  const isGif = (u) => /\.gif(\?|$)|giphy|tenor/i.test(u || '');
  if (src && /^https?:/i.test(src) && (isGif(src) || !files.length)) return [await saveUrl(src.replace(/&amp;/g, '&'))];
  if (files.length) { const out = []; for (const f of files) out.push(await saveFile(f)); return out; }
  if (src) return [await saveUrl(src)];
  const u = uri || (/^(https?:|data:image)/i.test((txt || '').trim()) ? txt.trim() : '');
  if (u) return [await saveUrl(u)];
  return [];
}
// ---------- bảng "Thêm hình ảnh": Dán / Tải lên · Dán liên kết · GIPHY ----------
export const giphyKey = () => localStorage.getItem('thl.giphy') || '';
export function pickMedia(o = {}) {
  return new Promise((res) => {
    const d = h(`<div class="ic3-modal pkm"><div class="card"><div class="pk-h"><h3>🖼️ Thêm hình ảnh</h3><span style="flex:1"></span><button class="btn sm" data-done hidden>Xong</button><button class="wg-x" data-x>✕</button></div>
      <div class="pk-tabs"><button data-t="up" class="on">📋 Dán / Tải lên</button><button data-t="ln">🔗 Dán liên kết</button><button data-t="gf">🔍 Tìm GIF (GIPHY)</button></div>
      <div class="pk-b" data-p="up"><div class="pk-drop" tabindex="0"><div style="font-size:44px">📋</div><b>Nhấn <kbd>${navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'}</kbd>+<kbd>V</kbd> để dán ảnh vừa sao chép</b><span class="muted">Ảnh chép từ Google (chuột phải → Sao chép hình ảnh), ảnh chụp màn hình, GIF động… hoặc kéo thả ảnh vào đây</span><button class="btn" data-f>📁 Chọn ảnh từ máy</button></div></div>
      <div class="pk-b" data-p="ln" hidden><p class="muted">Trên Google Ảnh: chuột phải vào ảnh → <b>Sao chép địa chỉ hình ảnh</b>, rồi dán vào ô dưới. GIF nên dùng cách này để giữ chuyển động.</p><input class="field" id="pkU" placeholder="https://…/anh.gif"><div style="text-align:right;margin-top:12px"><button class="btn" data-l>Thêm ảnh</button></div></div>
      <div class="pk-b" data-p="gf" hidden><div class="pk-gq"><input class="field" id="pkQ" placeholder="Tìm GIF: vỗ tay, chúc mừng, buồn, oops…"><button class="btn" data-q>Tìm</button></div><div class="pk-key" ${giphyKey() ? 'hidden' : ''}><p class="muted">Cần khoá GIPHY miễn phí: vào <a href="https://developers.giphy.com/dashboard/" target="_blank">developers.giphy.com</a> → <b>Create an App</b> → chọn <b>API</b> → chép khoá.</p><div class="pk-gq"><input class="field" id="pkK" placeholder="Dán khoá GIPHY"><button class="btn sm" data-k>Lưu khoá</button></div></div><div class="pk-grid" id="pkG"></div></div>
      <div class="pk-busy" hidden>Đang tải ảnh…</div></div></div>`);
    document.body.appendChild(d);
    const inp = h(`<input type="file" hidden ${o.multiple ? 'multiple' : ''} accept="${o.imgOnly ? 'image/*' : 'image/*,video/mp4,video/webm'}">`); d.appendChild(inp);
    const picked = []; // chế độ nhiều ảnh (meme): chọn liên tiếp nhiều GIF rồi bấm Xong
    const close = (list) => { list = [...picked, ...(list || [])]; document.removeEventListener('paste', onPaste, true); d.remove(); res((list || []).filter(Boolean)); };
    const busy = (b) => (d.querySelector('.pk-busy').hidden = !b);
    const run = async (fn) => { busy(true); const l = await fn(); busy(false); if (l.filter(Boolean).length) close(l); };
    const onPaste = (e) => { if (e.target.closest && e.target.closest('input')) return; e.preventDefault(); e.stopPropagation(); run(() => fromTransfer(e.clipboardData)); };
    document.addEventListener('paste', onPaste, true);
    const tab = (t) => { d.querySelectorAll('.pk-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t)); d.querySelectorAll('.pk-b').forEach((b) => (b.hidden = b.dataset.p !== t)); if (t === 'gf' && giphyKey() && !d.querySelector('#pkG').childElementCount) gif(d.querySelector('#pkQ').value.trim()); if (t === 'ln') d.querySelector('#pkU').focus(); };
    d.querySelector('.pk-tabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) tab(b.dataset.t); };
    d.querySelector('[data-x]').onclick = () => close([]); d.querySelector('[data-done]').onclick = () => close([]);
    d.onclick = (e) => { if (e.target === d) close([]); };
    d.querySelector('[data-f]').onclick = () => inp.click();
    inp.onchange = () => run(async () => { const out = []; for (const f of inp.files) out.push(await saveFile(f)); return out; });
    const dz = d.querySelector('.pk-drop'); dz.focus();
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over');
    dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('over'); run(() => fromTransfer(e.dataTransfer)); };
    const addLink = () => { const u = d.querySelector('#pkU').value.trim(); if (u) run(async () => [await saveUrl(u)]); };
    d.querySelector('[data-l]').onclick = addLink; d.querySelector('#pkU').onkeydown = (e) => { if (e.key === 'Enter') addLink(); };
    const gif = async (q) => {
      const G = d.querySelector('#pkG'); G.innerHTML = '<p class="muted">Đang tìm…</p>';
      const r = await C.T.giphy({ key: giphyKey(), q });
      if (!r.ok) { G.innerHTML = `<p class="muted">⚠️ ${C.esc(r.msg)}</p>`; if (/key|403|401|khoá/i.test(r.msg)) d.querySelector('.pk-key').hidden = false; return; }
      G.innerHTML = r.list.map((g, i) => `<button data-g="${i}" title="${C.esc(g.t)}"><img src="${C.esc(g.thumb)}" loading="lazy"></button>`).join('') || '<p class="muted">Không tìm thấy GIF nào.</p>';
      G.onclick = async (e) => {
        const b = e.target.closest('[data-g]'); if (!b || b.classList.contains('got')) return;
        if (!o.multiple) return run(async () => [await saveUrl(r.list[+b.dataset.g].url)]);
        busy(true); const m = await saveUrl(r.list[+b.dataset.g].url); busy(false);
        if (m) { picked.push(m); b.classList.add('got'); const x = d.querySelector('[data-done]'); x.hidden = false; x.textContent = `✓ Xong (${picked.length})`; }
      };
    };
    d.querySelector('[data-q]').onclick = () => gif(d.querySelector('#pkQ').value.trim()); d.querySelector('#pkQ').onkeydown = (e) => { if (e.key === 'Enter') gif(e.target.value.trim()); };
    d.querySelector('[data-k]').onclick = () => { const k = d.querySelector('#pkK').value.trim(); if (!k) return; localStorage.setItem('thl.giphy', k); d.querySelector('.pk-key').hidden = true; gif(d.querySelector('#pkQ').value.trim()); };
    if (o.q) d.querySelector('#pkQ').value = o.q;
    if (o.tab) tab(o.tab);
  });
}
// Ô nhận media. opts: {value, onSet(m), onClear(), imgOnly, multiple, label, small}
function mediaSlot(o) {
  const el = h(`<div class="mslot ${o.small ? 'small' : ''}" tabindex="0"></div>`);
  const busy = (b) => el.classList.toggle('busy', b);
  const take = async (list) => {
    list = list.filter(Boolean);
    if (o.imgOnly) { const bad = list.filter((m) => m.k !== 'img'); if (bad.length) C.toast('Ô này chỉ nhận ảnh (PNG/JPG/GIF)'); list = list.filter((m) => m.k === 'img'); }
    if (list.length) o.multiple ? list.forEach((m) => o.onSet(m)) : o.onSet(list[0]);
  };
  const draw = () => {
    el.innerHTML = '';
    if (o.value && !o.multiple) {
      const pv = h('<div class="mprev"></div>'); pv.appendChild(mediaEl(o.value, lib.base, { controls: o.value.k === 'video' }));
      pv.appendChild(h(`<button class="mx" title="Bỏ">✕</button>`)); pv.querySelector('.mx').onclick = (e) => { e.stopPropagation(); o.onClear(); };
      el.appendChild(pv); return;
    }
    el.appendChild(h(`<div class="mdrop"><div class="mic">${o.small ? '＋' : '🖼️'}</div>${o.small ? '' : `<div><b>${o.label || 'Thêm ảnh / GIF / video'}</b><div class="muted">Bấm để dán ảnh (⌘V), chọn ảnh từ máy, dán link hoặc tìm GIF – hoặc kéo thả ảnh vào đây.</div><div class="mbtns"><button class="btn sm" data-m>＋ Thêm hình ảnh</button><button class="btn sm ghost" data-g>🔍 GIF</button></div></div>`}</div>`));
    const open = async (tab) => take(await pickMedia({ imgOnly: o.imgOnly, multiple: o.multiple, tab }));
    el.querySelectorAll('[data-m],[data-g]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); open(b.dataset.g !== undefined ? 'gf' : 'up'); }));
    el.onclick = () => open('up'); // bấm ô → hiện bảng Thêm hình ảnh
  };
  el.ondragover = (e) => { e.preventDefault(); el.classList.add('over'); };
  el.ondragleave = () => el.classList.remove('over');
  el.ondrop = async (e) => { e.preventDefault(); el.classList.remove('over'); busy(true); take(await fromTransfer(e.dataTransfer)); busy(false); };
  el.onpaste = async (e) => { e.preventDefault(); e.stopPropagation(); busy(true); take(await fromTransfer(e.clipboardData)); busy(false); };
  draw();
  return el;
}
function memeRow(list, onChange, label) {
  const row = h(`<div class="mrow2"><div class="mlabel">${label}<button class="btn sm ghost" data-gs title="Gợi ý GIF vui từ GIPHY">✨ Gợi ý GIPHY</button></div><div class="mthumbs"></div></div>`);
  row.querySelector('[data-gs]').onclick = async () => { const l = await pickMedia({ multiple: true, imgOnly: true, tab: 'gf', q: /sai/.test(label) ? 'oops fail' : 'congratulations yes' }); if (l.length) { list.push(...l); onChange(); draw(); } };
  const th = row.querySelector('.mthumbs');
  const draw = () => {
    th.innerHTML = '';
    list.forEach((m, i) => { const t = h('<div class="mthumb"></div>'); t.appendChild(mediaEl(m, lib.base, {})); if (m.k === 'video') t.insertAdjacentHTML('beforeend', '<span class="vbadge">▶</span>'); const x = h('<button class="mx">✕</button>'); x.onclick = () => { list.splice(i, 1); onChange(); draw(); }; t.appendChild(x); t.onclick = (e) => { if (e.target !== x) showMeme([m], lib.base, label.includes('đúng')); }; th.appendChild(t); });
    th.appendChild(mediaSlot({ small: true, multiple: true, onSet: (m) => { list.push(m); onChange(); draw(); } }));
  };
  draw(); return row;
}

// ================= THƯ VIỆN (kiểu Wayground) =================
const LF = { q: '', subject: '*', st: 'all' };
const ago = (t) => { const m = Math.round((Date.now() - (t || 0)) / 60000); return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút trước' : m < 1440 ? Math.round(m / 60) + ' giờ trước' : Math.round(m / 1440) + ' ngày trước'; };
const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
export function libFilter(o) { Object.assign(LF, { q: '', subject: '*', st: 'all' }, o); view = 'list'; if (lib) drawList(); }
export function newSetUI() { if (!lib) return setTimeout(newSetUI, 50); createSet(); }
export function importUI() { if (!lib) return setTimeout(importUI, 50); view = 'import'; importState = null; drawImport(); }
async function createSet() {
  const s = newSet('Đề mới ' + new Date().toLocaleDateString('vi-VN'), []); s.subject = LF.subject !== '*' && LF.subject !== 'other' ? LF.subject : '';
  lib.sets.unshift(s); await C.T.putSet(s); view = 'edit'; editId = s.id; drawEdit(); typeDrawer(s);
}
function drawList() {
  const S = lib.sets.filter((s) => !isLesson(s)), sj = LF.subject === 'other' ? OTHER : SUBJECTS.find((x) => x.id === LF.subject);
  const inSj = S.filter((s) => LF.subject === '*' || subjOf(s).id === LF.subject), nq = norm(LF.q);
  const shown = inSj.filter((s) => (LF.st === 'all' || (LF.st === 'pub') === !!s.published) && (!nq || norm(s.title).includes(nq))).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const cnt = (f) => inSj.filter(f).length, empties = S.filter((s) => !s.published && !s.qs.length && s.id !== editId);
  pane().innerHTML = `<div class="lib"><aside class="lib-side"><h2>Thư viện</h2>
      <button data-sj="*" class="${LF.subject === '*' ? 'on' : ''}"><i>📚</i>Tất cả đề<em>${S.length}</em></button>
      ${GROUPS.map((g) => `<div class="lib-grp">${g.n}</div>` + g.subs.map((x) => `<button data-sj="${x.id}" class="${LF.subject === x.id ? 'on' : ''}">${cover(x, "sm")}<span class="sjn">${x.n}<small>${x.k}</small></span><em>${S.filter((s) => subjOf(s).id === x.id).length || ''}</em></button>`).join('')).join('')}
      ${S.some((s) => subjOf(s) === OTHER) ? `<button data-sj="other" class="${LF.subject === 'other' ? 'on' : ''}"><i class="sjb" style="--c:#8e8e93">?</i>Chưa xếp môn<em>${S.filter((s) => subjOf(s) === OTHER).length}</em></button>` : ''}
      <hr><button id="imp"><i>📄</i>Nhập từ tệp (PDF, Word, Excel…)</button><button id="mm"><i>😂</i>Meme chung</button></aside>
    <section class="lib-main"><div class="lib-top"><div class="lib-search">🔍<input id="lq" placeholder="Tìm kiếm theo tên đề" value="${C.esc(LF.q)}"></div><button class="btn qzb" id="nw">＋ Tạo đề mới</button></div>
      <h1>${sj ? sj.n + (sj.k ? ` <small class="muted">${sj.k}</small>` : '') : 'Được tạo bởi tôi'}</h1>
      <div class="lib-tabs">${[['all', 'Tất cả', cnt(() => true)], ['pub', 'Đã xuất bản', cnt((s) => s.published)], ['draft', 'Bản nháp', cnt((s) => !s.published)]].map(([k, n, c]) => `<button data-st="${k}" class="${LF.st === k ? 'on' : ''}">${n} (${c})</button>`).join('')}</div>
      ${empties.length ? `<div class="lib-clean"><span>🧹 Có <b>${empties.length}</b> bản nháp trống (chưa có câu hỏi)</span><button class="btn sm ghost" id="libClean">Xoá bản nháp trống</button></div>` : ''}
      <div class="card lib-tbl"><div class="lib-hd"><span>Chi tiết đề</span><span>Cập nhật</span><span></span></div>
      ${shown.map((s) => { const x = subjOf(s), bad = s.qs.filter((q) => problems(q).length).length; return `<div class="lib-row" data-id="${s.id}">${cover(x, "row")}
        <div class="lib-tt"><b>${C.esc(s.title)}</b>${s.published ? '<em class="pubtag">ĐÃ XUẤT BẢN</em>' : '<em class="drafttag">NHÁP</em>'}<small>📝 ${s.qs.length} câu · ${x.n}${topicOf(s) ? ' · ' + C.esc(topicOf(s).n) : ''}${s.grade ? ' · ' + C.esc(s.grade) : ''}${s.byName ? ' · ' + C.esc(s.byName) : ''}${bad ? ` · <span class="warnline">⚠ ${bad} câu cần sửa</span>` : ''}</small></div>
        <span class="lib-at">${ago(s.updated)}</span>
        <span class="lib-act"><button class="btn sm ghost" data-play title="Tổ chức trò chơi với đề này">▶ Chơi</button><button class="btn sm ghost" data-pv title="Xem thử">👁</button><button class="btn sm ghost" data-d title="Nhân bản">⧉</button><button class="btn sm ghost" data-x title="Xoá">🗑</button></span></div>`; }).join('') || `<div class="lib-empty"><div style="font-size:44px">${sj ? sj.ic : '📚'}</div><h3>${S.length ? 'Không có đề nào khớp' : 'Chưa có đề nào'}</h3><p class="muted">Tạo đề mới hoặc nhập nhanh từ PDF/Word. Đề <b>xuất bản</b> sẽ hiện trong phần Ôn luyện của học sinh, đúng tab môn.</p><button class="btn qzb" data-nw2>＋ Tạo đề mới</button></div>`}</div>
      <p class="muted" style="font-size:13px">Mẫu soạn đề để nhập nhanh: <a href="#" data-sample="pdf">tải mẫu PDF</a> · <a href="#" data-sample="docx">tải mẫu Word</a></p></section></div>`;
  const P = pane();
  P.querySelectorAll('[data-sj]').forEach((b) => (b.onclick = () => { LF.subject = b.dataset.sj; drawList(); }));
  P.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { LF.st = b.dataset.st; drawList(); }));
  const q = C.$('#lq'); q.oninput = () => { LF.q = q.value; clearTimeout(drawList.t); drawList.t = setTimeout(() => { drawList(); const n = C.$('#lq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  const lc = C.$('#libClean'); if (lc) lc.onclick = async () => { if (!(await C.sure(`Xoá ${empties.length} bản nháp trống?`, 'Chỉ xoá đề chưa xuất bản và chưa có câu hỏi nào.', 'Xoá', true))) return; for (const s of empties) await C.T.delSet(s.id); lib.sets = lib.sets.filter((s) => !empties.includes(s)); drawList(); C.toast('Đã dọn ' + empties.length + ' bản nháp trống'); };
  C.$('#nw').onclick = createSet; const n2 = P.querySelector('[data-nw2]'); if (n2) n2.onclick = createSet;
  C.$('#imp').onclick = () => { view = 'import'; importState = null; drawImport(); };
  C.$('#mm').onclick = () => { view = 'memes'; drawMemes(); };
  P.querySelectorAll('[data-sample]').forEach((b) => (b.onclick = async (e) => { e.preventDefault(); const p = await C.T.sample(b.dataset.sample); if (p) C.toast('Đã lưu: ' + p, 4000); }));
  P.querySelectorAll('.lib-row').forEach((row) => {
    const s = lib.sets.find((x) => x.id === row.dataset.id);
    row.onclick = (e) => { if (e.target.closest('button')) return; view = 'edit'; editId = s.id; drawEdit(); };
    row.querySelector('[data-pv]').onclick = () => (s.qs.length ? preview(s, 0) : C.toast('Đề chưa có câu nào'));
    row.querySelector('[data-play]').onclick = () => { if (!s.qs.length) return C.toast('Đề chưa có câu nào'); window.__arenaPick = s.id; C.go && C.go('arena'); };
    row.querySelector('[data-d]').onclick = async () => { const n = JSON.parse(JSON.stringify(s)); n.id = rid('s'); n.title = s.title + ' (bản sao)'; n.published = false; n.qs.forEach((x) => (x.id = rid('g'))); lib.sets.unshift(n); await C.T.putSet(n); drawList(); };
    row.querySelector('[data-x]').onclick = async () => { if (!(await C.sure('Xoá đề này?', `“${s.title}” (${s.qs.length} câu) sẽ bị xoá. Kết quả học sinh đã làm vẫn được giữ.`, 'Xoá', true))) return; await C.T.delSet(s.id); lib.sets = lib.sets.filter((x) => x.id !== s.id); drawList(); };
  });
}

// ================= MEME CHUNG =================
function drawMemes() {
  pane().innerHTML = '';
  const save = () => C.T.setMemes(lib.memes);
  const card = h(`<div class="card edcard"><div class="edtop"><button class="btn sm ghost" id="bk">‹ Danh sách đề</button><h3 style="margin:0">😂 Meme chung</h3></div>
    <p class="muted" style="font-size:13.5px">Meme hiện lên mỗi khi học sinh trả lời đúng hoặc sai ở chế độ luyện tập – áp dụng cho <b>tất cả</b> bài IC3 có sẵn và các đề của thầy cô (đề nào có meme riêng thì dùng meme riêng). Nhận ảnh, GIF động và video ngắn (MP4/WEBM). Bấm vào ảnh nhỏ để xem thử.</p></div>`);
  card.appendChild(memeRow(lib.memes.ok, save, '🎉 Khi làm đúng'));
  card.appendChild(memeRow(lib.memes.no, save, '😅 Khi làm sai'));
  card.appendChild(h(`<p class="muted" style="font-size:12.5px;margin-top:14px">Lưu ý bản quyền: ảnh/GIF lấy từ Internet nên chỉ dùng trong lớp học; tránh nội dung không phù hợp với học sinh.</p>`));
  pane().appendChild(card);
  C.$('#bk').onclick = () => { view = 'list'; drawList(); };
}

// ================= TRÌNH SOẠN ĐỀ (kiểu Wayground) =================
const TLABEL = { one: 'NHIỀU LỰA CHỌN', multi: 'NHIỀU ĐÁP ÁN', yesno: 'ĐÚNG HAY SAI', drop: 'THẢ XUỐNG', match: 'GHÉP ĐÔI', order: 'SẮP XẾP LẠI', hot: 'ĐIỂM ĐÁNH DẤU' };
const TGROUPS = [
  ['Cơ bản', [['one', '☑️', 'Nhiều lựa chọn'], ['multi', '✅', 'Nhiều đáp án'], ['yesno', '⚖️', 'Đúng hay sai'], ['drop', '🔽', 'Thả xuống'], [null, '✏️', 'Điền vào chỗ trống'], [null, '💬', 'Câu hỏi mở'], [null, '📊', 'Khảo sát']]],
  ['Tương tác & cấp độ cao hơn', [['match', '🔗', 'Ghép đôi'], ['order', '🔢', 'Sắp xếp lại'], [null, '🗂️', 'Phân loại'], [null, '🎙️', 'Trả lời audio']]],
  ['Học tập trực quan', [['hot', '🎯', 'Điểm đánh dấu'], [null, '🖌️', 'Vẽ']]],
];
function drawEdit() {
  const s = cur(); if (!s) { view = 'list'; return drawList(); }
  const x = subjOf(s);
  pane().innerHTML = `<div class="wg"><header class="wg-top"><button class="wg-bk" id="bk" title="Về Thư viện">←</button>${cover(x, "sm")}<input id="ttl" class="wg-ttl" value="${C.esc(s.title)}" placeholder="Tên đề"><span class="savest ok" id="saveSt">✓ Đã lưu</span><span style="flex:1"></span>
      <button class="btn ghost" id="set">⚙️ Cài đặt</button><button class="btn ghost" id="pv">👁 Xem trước</button><button class="btn ${s.published ? 'ghost pubon' : 'qzb'}" id="pub">${s.published ? '✓ Đã xuất bản' : '🚀 Xuất bản'}</button></header>
    <div class="wg-body"><section class="wg-main"><div class="wg-sum"><b>${s.qs.length} câu hỏi</b><span>·</span><span>${x.n}</span>${s.exam ? `<span>·</span><span>Kiểm tra ${s.time ? s.time + ' phút' : 'không giới hạn'}</span>` : ''}<span style="flex:1"></span>${s.qs.some((q) => !q.e && q.t !== 'hot') ? `<button class="btn sm ghost" id="aiAll" title="AI đọc từng câu và viết lời giải + mẹo cho các câu chưa có">✨ AI viết lời giải (${s.qs.filter((q) => !q.e && q.t !== 'hot').length})</button>` : ''}<button class="btn sm ghost" id="tgAns" title=""Ẩn đáp án khi chiếu đề cho học sinh xem">${hideAns ? '👁 Hiện đáp án' : '🙈 Ẩn đáp án'}</button><button class="btn qzb" id="addq">＋ Tạo câu hỏi</button></div>
      <div class="wg-list" id="wgl"></div>
      <button class="wg-addbig" id="addq2">＋ Tạo câu hỏi</button></section>
      <aside class="wg-bank"><h3>Tìm câu hỏi</h3><p class="muted">Lấy câu có sẵn từ ngân hàng IC3 và các đề khác của thầy cô.</p><div class="lib-search">🔍<input id="bq" placeholder="Tìm câu hỏi về bất kỳ chủ đề nào"></div><div id="bres"></div></aside></div></div>`;
  const L = C.$('#wgl'); L.classList.toggle('hideans', hideAns);
  C.$('#tgAns').onclick = (e) => { hideAns = !hideAns; L.classList.toggle('hideans', hideAns); e.target.textContent = hideAns ? '👁 Hiện đáp án' : '🙈 Ẩn đáp án'; };
  s.qs.forEach((q, i) => L.appendChild(qCard(s, q, i)));
  if (!s.qs.length) L.innerHTML = `<div class="wg-empty"><div style="font-size:46px">📝</div><h3>Đề chưa có câu hỏi</h3><p class="muted">Bấm <b>Tạo câu hỏi</b> để chọn dạng câu, hoặc lấy câu có sẵn ở khung <b>Tìm câu hỏi</b> bên phải.</p></div>`;
  C.$('#bk').onclick = () => { touch(true); view = 'list'; drawList(); };
  C.$('#ttl').oninput = (e) => { s.title = e.target.value; touch(); };
  C.$('#set').onclick = () => settingsModal(s);
  const ai = C.$('#aiAll'); if (ai) ai.onclick = () => { ai.disabled = true; aiFillSet(s); };
  C.$('#pv').onclick = () => (s.qs.length ? preview(s, 0) : C.toast('Đề chưa có câu nào'));
  C.$('#addq').onclick = C.$('#addq2').onclick = () => typeDrawer(s);
  C.$('#pub').onclick = async () => {
    if (s.published) { if (!(await C.sure('Huỷ xuất bản?', 'Học sinh sẽ không còn thấy đề này trong phần Ôn luyện.', 'Huỷ xuất bản', true))) return; s.published = false; touch(true); return drawEdit(); }
    if (!s.qs.length) return C.toast('Đề chưa có câu nào');
    const bad = s.qs.findIndex((q) => problems(q).length); if (bad >= 0) { C.toast(`Câu ${bad + 1}: ${problems(s.qs[bad])[0]}`); return qModal(s, bad); }
    settingsModal(s, true);
  };
  bankSearch(s);
  if (openQ >= 0) { const k = openQ; openQ = -1; qModal(s, k); }
}
let hideAns = false; // ẩn đáp án khi chiếu danh sách câu cho cả lớp
function qCard(s, q, i) {
  const p = problems(q), one = q.t !== 'multi';
  const opts = (q.t === 'one' || q.t === 'multi' || q.t === 'drop') ? q.o.map((o, k) => { const on = one ? q.a === k : q.a.includes(k); return `<span class="${on ? 'ok' : ''}"><i>${on ? '✓' : ''}</i>${C.esc(o) || '<em class="muted">(trống)</em>'}</span>`; }).join('')
    : q.t === 'yesno' ? q.s.map((x, k) => `<span class="${q.a[k] ? 'ok' : 'no'}"><i>${q.a[k] ? 'Đ' : 'S'}</i>${C.esc(x)}</span>`).join('')
    : q.t === 'match' ? q.L.map((l, k) => `<span class="ok"><i>⇄</i>${C.esc(l)} → ${C.esc(q.R[q.a[k]] || '')}</span>`).join('')
    : q.t === 'order' ? q.items.map((x, k) => `<span class="ok"><i>${k + 1}</i>${C.esc(x)}</span>`).join('') : `<span class="ok"><i>🎯</i>${q.box ? 'Đã khoanh vùng đúng trên ảnh' : 'Chưa khoanh vùng'}</span>`;
  const el = h(`<div class="wg-q" data-i="${i}"><div class="wg-qh"><b>${String(i + 1).padStart(2, '0')}</b><span class="tlab t-${q.t}">${TLABEL[q.t]}</span>${q.e ? `<span class="muted">· ${q.eAI ? '✨ AI đã viết lời giải' : 'có lời giải'}</span>` : ''}<span style="flex:1"></span>
      <span class="wg-ic"><button data-a="up" title="Lên" ${i ? '' : 'disabled'}>▲</button><button data-a="dn" title="Xuống" ${i < s.qs.length - 1 ? '' : 'disabled'}>▼</button><button data-a="cp" title="Nhân bản">⧉</button><button data-a="rm" title="Xoá">🗑</button></span><button class="btn sm ghost" data-a="ed">✏️ Chỉnh sửa</button></div>
    <div class="wg-qb">${q.media || q.img ? '<div class="wg-thumb"></div>' : ''}<div class="wg-qt">${fmt(q.q) || '<em class="muted">(chưa có nội dung câu hỏi)</em>'}</div></div>
    <div class="wg-qo t-${q.t} ${q.t === 'one' || q.t === 'multi' || q.t === 'drop' ? 'grid' : ''}">${opts}</div>${p.length ? `<div class="warnline">⚠ ${p.map(C.esc).join(' · ')}</div>` : ''}</div>`);
  const th = el.querySelector('.wg-thumb'); if (th) th.appendChild(mediaEl(q.media || q.img, lib.base, {}));
  el.onclick = (e) => {
    const a = (e.target.closest('[data-a]') || {}).dataset?.a;
    if (a === 'up') { [s.qs[i - 1], s.qs[i]] = [s.qs[i], s.qs[i - 1]]; touch(); return drawEdit(); }
    if (a === 'dn') { [s.qs[i + 1], s.qs[i]] = [s.qs[i], s.qs[i + 1]]; touch(); return drawEdit(); }
    if (a === 'cp') { const n = JSON.parse(JSON.stringify(q)); n.id = rid('g'); s.qs.splice(i + 1, 0, n); touch(); return drawEdit(); }
    if (a === 'rm') return C.sure('Xoá câu này?', `Câu ${i + 1}: ${q.q || '(chưa có nội dung)'}`, 'Xoá', true).then((ok) => { if (ok) { s.qs.splice(i, 1); touch(); drawEdit(); } });
    qModal(s, i);
  };
  return el;
}
// ngăn kéo "Tạo câu hỏi mới": chọn dạng câu theo nhóm như Wayground
function typeDrawer(s) {
  const d = h(`<div class="wg-drw"><div class="wg-dp"><div class="wg-dh"><h2>Tạo câu hỏi mới</h2><button class="wg-x" data-x>✕</button></div>
    <div class="wg-dsec"><h4>⚡ Tạo nhanh</h4><div class="wg-chips"><button data-imp>📄 Nhập nhiều câu từ tệp</button><button data-bank>🔍 Lấy câu từ ngân hàng IC3</button></div></div>
    ${TGROUPS.map(([g, list]) => `<div class="wg-dsec"><h4>${g}</h4><div class="wg-types">${list.map(([t, ic, n]) => `<button ${t ? `data-t="${t}"` : 'disabled'}><i>${ic}</i>${n}${t ? '' : '<em>Sắp có</em>'}</button>`).join('')}</div></div>`).join('')}</div></div>`);
  document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('in'));
  const close = () => { d.classList.remove('in'); setTimeout(() => d.remove(), 250); };
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-x]')) close(); };
  d.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { close(); qModal(s, -1, blankQ(b.dataset.t)); }));
  d.querySelector('[data-imp]').onclick = () => { close(); view = 'import'; importState = null; drawImport(); };
  d.querySelector('[data-bank]').onclick = () => { close(); const i = C.$('#bq'); i && i.focus(); };
}
// ---------- định dạng chữ: thanh công cụ + phím tắt (Ctrl/⌘+B, Ctrl/⌘+I) cho mọi ô chữ trong hộp soạn ----------
const FMTBAR = `<div class="fmtbar" title="Bôi đen chữ rồi bấm nút"><button data-w="**" title="In đậm (Ctrl+B)"><b>B</b></button><button data-w="*" title="In nghiêng (Ctrl+I)"><i>I</i></button><button data-w="==" title="Tô sáng (highlight)" class="hl"><mark>H</mark></button><span class="sep"></span>${Object.entries(QCOL).map(([n, c]) => `<button data-c="${n}" title="Chữ màu ${n}" class="dot" style="--c:${c}"></button>`).join('')}<span class="sep"></span><button data-clr title="Bỏ định dạng">⌫</button></div>`;
function wrapSel(ta, a, b = a) {
  const s0 = ta.selectionStart, s1 = ta.selectionEnd, v = ta.value, sel = v.slice(s0, s1) || 'chữ';
  ta.value = v.slice(0, s0) + a + sel + b + v.slice(s1); ta.focus(); ta.setSelectionRange(s0 + a.length, s0 + a.length + sel.length); ta.dispatchEvent(new Event('input'));
}
function fmtTools(root) {
  let last = root.querySelector('.qzm-q');
  root.addEventListener('focusin', (e) => { if (e.target.tagName === 'TEXTAREA') last = e.target; });
  root.addEventListener('keydown', (e) => { if (e.target.tagName !== 'TEXTAREA' || !(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); if (k === 'b' || k === 'i') { e.preventDefault(); wrapSel(e.target, k === 'b' ? '**' : '*'); } });
  root.querySelectorAll('.fmtbar button').forEach((b) => { b.onmousedown = (e) => e.preventDefault(); b.onclick = () => {
    const ta = last; if (!ta) return;
    if (b.dataset.w) wrapSel(ta, b.dataset.w); else if (b.dataset.c) wrapSel(ta, `{${b.dataset.c}}`, '{/}');
    else { const s0 = ta.selectionStart, s1 = ta.selectionEnd; if (s0 === s1) ta.value = plain(ta.value); else ta.value = ta.value.slice(0, s0) + plain(ta.value.slice(s0, s1)) + ta.value.slice(s1); ta.dispatchEvent(new Event('input')); }
  }; });
}
// ---------- AI (Gemini, khoá thầy cô dán ở Cài đặt) viết lời giải / mẹo cho câu hỏi ----------
const aiKey = () => localStorage.getItem('thl.t.gemini') || '';
function qBrief(q) {
  const o = q.o ? q.o.map((x, k) => `${String.fromCharCode(65 + k)}. ${plain(x)}`).join('\n') : q.s ? q.s.map((x, k) => `${k + 1}) ${plain(x)}`).join('\n') : q.L ? q.L.map((x, k) => `${plain(x)} ↔ ${plain(q.R[q.a[k]])}`).join('\n') : q.items ? q.items.map(plain).join(' → ') : '';
  return `Câu hỏi: ${plain(q.q)}\n${o}\nĐáp án đúng: ${plain(answerText(q) || '')}`;
}
export async function aiExplain(qs, T = C.T) {   // trả về mảng lời giải cùng thứ tự; gửi theo nhóm 8 câu cho đỡ tốn lượt
  if (!aiKey()) return { ok: false, msg: 'Chưa có khoá AI – vào Cài đặt › AI soạn bài giảng để dán khoá Gemini (miễn phí).' };
  const out = [];
  for (let i = 0; i < qs.length; i += 8) {
    if (i) await new Promise((r) => setTimeout(r, 4500)); // gói miễn phí giới hạn số lượt/phút
    const part = qs.slice(i, i + 8);
    const prompt = `Bạn là giáo viên Tin học THCS ở Việt Nam, giải thích cho học sinh 11–15 tuổi.
Lời giải này chỉ hiện cho học sinh VỪA TRẢ LỜI SAI câu đó. Với MỖI câu dưới đây, viết lời giải ngắn (2–4 câu, tối đa ~70 từ) bằng tiếng Việt, giọng nhẹ nhàng khích lệ: vì sao đáp án đúng là đúng, chỉ ra chỗ dễ nhầm của các phương án sai, kết thúc bằng 1 mẹo nhớ ngắn bắt đầu bằng "Mẹo:".
Được dùng **chữ đậm** cho từ khoá quan trọng. Không lặp lại đề, không bịa kiến thức ngoài câu hỏi.
${part.map((q, k) => `### Câu ${k + 1}\n${qBrief(q)}`).join('\n\n')}
Chỉ trả về JSON: {"e":["lời giải câu 1","lời giải câu 2",...]} đúng ${part.length} phần tử.`;
    const r = await T.ai({ key: aiKey(), prompt });
    if (!r.ok) return { ok: false, msg: r.msg, done: out };
    try { const j = JSON.parse(r.text.replace(/^```(?:json)?\s*|\s*```$/g, '')); const e = Array.isArray(j.e) ? j.e : []; part.forEach((_, k) => out.push(String(e[k] || '').slice(0, 700))); }
    catch { return { ok: false, msg: 'AI trả lời sai định dạng – thử lại', done: out }; }
  }
  return { ok: true, list: out };
}
async function aiFillSet(s, only) {
  const idx = (only || s.qs.map((_, i) => i)).filter((i) => !s.qs[i].e && s.qs[i].t !== 'hot');
  if (!idx.length) return C.toast('Mọi câu đều đã có lời giải ✓');
  C.toast(`✨ AI đang viết lời giải cho ${idx.length} câu…`, 8000);
  const r = await aiExplain(idx.map((i) => s.qs[i]));
  const list = r.ok ? r.list : r.done || [];
  list.forEach((e, k) => { if (e) Object.assign(s.qs[idx[k]], { e, eAI: 1 }); });
  if (list.length) touch(true);
  C.toast(r.ok ? `✓ AI đã viết lời giải cho ${list.filter(Boolean).length} câu – thầy cô xem lại trong từng câu nhé.` : '⚠️ ' + r.msg, 6000);
  if (view === 'edit') drawEdit();
}

// AI TỰ ĐỘNG: chạy ngầm trên máy giáo viên (khi mở app, khi xuất bản, khi vừa thêm/sửa câu) – viết lời giải cho mọi câu
// chưa có trong các đề, lưu vào đề → học sinh nhận cùng đề, chỉ thấy khi trả lời SAI. Thầy cô không phải bấm gì.
export const aiAutoOn = () => localStorage.getItem('thl.t.aiAuto') !== '0';
let aiBusy = false, aiTm = null;
export async function aiAuto(T, toast, quiet) {
  if (aiBusy || !aiAutoOn() || !aiKey()) return; aiBusy = true;
  try {
    const L = lib || (await T.lib()); let done = 0, left = 120; // mỗi lượt tối đa 120 câu để không hết lượt AI miễn phí
    const sets = [...L.sets].sort((a, b) => (b.published ? 1 : 0) - (a.published ? 1 : 0));
    for (const s of sets) {
      const idx = s.qs.map((q, i) => i).filter((i) => !s.qs[i].e && s.qs[i].t !== 'hot' && !problems(s.qs[i]).length).slice(0, left);
      if (!idx.length) continue;
      if (!done && !quiet) toast(`✨ AI đang tự viết lời giải cho các câu chưa có (đề “${s.title}”)…`, 5000);
      const r = await aiExplain(idx.map((i) => s.qs[i]), T); const list = r.ok ? r.list : r.done || [];
      let n = 0; list.forEach((e, k) => { if (e && !s.qs[idx[k]].e) { Object.assign(s.qs[idx[k]], { e, eAI: 1 }); n++; } });
      if (n) { await T.putSet(JSON.parse(JSON.stringify(s))); done += n; left -= n; }
      if (!r.ok || left <= 0) break;
    }
    if (done) { toast(`✨ AI đã viết lời giải cho ${done} câu – học sinh làm sai sẽ thấy lời giải.`, 5000); if (view === 'edit' && C && C.$('#wgl')) drawEdit(); }
  } finally { aiBusy = false; }
}

// ---------- hộp soạn một câu (kiểu Quizizz): sửa trên bản sao, bấm Lưu mới ghi vào đề ----------
const OPTC = ['#2d70ae', '#2e9da6', '#efa929', '#d5546d', '#9a4292', '#5bb75b', '#e26c3c', '#7d5ba6'];
function qModal(s, i, fresh) {
  let q = JSON.parse(JSON.stringify(fresh || s.qs[i]));
  const d = h(`<div class="qzm-wrap"><div class="qzm"></div></div>`); document.body.appendChild(d);
  const M = d.firstChild, isNew = i < 0;
  const draw = () => {
    const p = problems(q), choice = q.t === 'one' || q.t === 'multi' || q.t === 'drop';
    M.innerHTML = `<div class="qzm-top"><select class="field" id="qt">${Object.entries(TLABEL).map(([t, n]) => `<option value="${t}" ${q.t === t ? 'selected' : ''}>${n[0] + n.slice(1).toLowerCase()}</option>`).join('')}</select>
        ${q.t === 'multi' ? '<span class="qzm-tip">Tích ✓ mọi đáp án đúng</span>' : choice ? '<span class="qzm-tip">Bấm ✓ để chọn đáp án đúng</span>' : ''}<span style="flex:1"></span>
        <button class="btn ghost" data-pv>👁 Xem thử</button><button class="btn qzb" data-save>💾 Lưu câu hỏi</button><button class="wg-x" data-x title="Đóng không lưu">✕</button></div>
      <div class="qzm-body"><div class="qzm-qrow"><div class="qzm-media"></div><div class="qzm-qcol">${FMTBAR}<textarea class="qzm-q" placeholder="Nhập câu hỏi ở đây${q.t === 'drop' ? ' – viết ____ ở chỗ cần chọn từ' : ''}">${C.esc(q.q)}</textarea><div class="fmtprev" ${/\*|==|\{/.test(q.q || '') ? '' : 'hidden'}></div></div></div>
        <div class="qzm-ans"></div>
        <details class="qzm-more" ${q.e || q.okm || q.nom ? 'open' : ''}><summary>💡 Lời giải / mẹo & meme riêng (không bắt buộc)</summary><div class="aiq"><button class="btn sm ghost" data-ai>✨ AI viết lời giải</button><span class="muted">AI đọc đề, viết lời giải + mẹo nhớ; học sinh thấy sau khi chọn đáp án.</span></div><textarea class="field" id="qe" rows="3" placeholder="Vì sao đáp án này đúng? (hiện sau khi học sinh trả lời)">${C.esc(q.e || '')}</textarea><div class="mm2"></div></details></div>
      <div class="qzm-foot">${p.length ? `<span class="warnline">⚠ ${p.map(C.esc).join(' · ')}</span>` : '<span class="okline">✓ Câu hợp lệ</span>'}</div>`;
    M.querySelector('#qt').onchange = (e) => { q = convertQ(q, e.target.value); draw(); };
    const pv = M.querySelector('.fmtprev'), showPv = () => { pv.hidden = !/\*|==|\{/.test(q.q || ''); pv.innerHTML = '<small>Học sinh sẽ thấy:</small> ' + fmt(q.q || '').replace(/\n/g, '<br>'); };
    M.querySelector('.qzm-q').oninput = (e) => { q.q = e.target.value; foot(); showPv(); }; showPv(); fmtTools(M);
    M.querySelector('[data-ai]').onclick = async (e) => { const b = e.target; if (problems(q).length) return C.toast('Hoàn thiện câu hỏi (đáp án đúng…) trước khi nhờ AI'); b.disabled = true; b.textContent = '✨ AI đang viết…'; const r = await aiExplain([q]); b.disabled = false; b.textContent = '✨ AI viết lời giải'; if (!r.ok || !r.list[0]) return C.toast('⚠️ ' + (r.msg || 'AI chưa trả lời – thử lại')); q.e = r.list[0]; q.eAI = 1; M.querySelector('#qe').value = q.e; };
    M.querySelector('#qe').oninput = (e) => { q.e = e.target.value; delete q.eAI; };
    if (q.t !== 'hot') M.querySelector('.qzm-media').appendChild(mediaSlot({ small: !q.media, value: q.media, label: 'Ảnh / video', onSet: (m) => { q.media = m; draw(); }, onClear: () => { delete q.media; draw(); } }));
    const A = M.querySelector('.qzm-ans');
    if (choice) {
      const one = q.t !== 'multi';
      A.className = 'qzm-ans opts n' + q.o.length;
      q.o.forEach((o, k) => {
        const on = one ? q.a === k : q.a.includes(k);
        const c = h(`<div class="qzo ${on ? 'on' : ''}" style="--c:${OPTC[k % OPTC.length]}"><div class="qzo-top">${q.o.length > 2 ? '<button class="qzo-del" title="Xoá phương án">🗑</button>' : '<span></span>'}<button class="qzo-ok ${one ? 'one' : ''}" title="Đáp án đúng">✓</button></div><textarea placeholder="Nhập đáp án ở đây">${C.esc(o)}</textarea></div>`);
        c.querySelector('textarea').oninput = (e) => { q.o[k] = e.target.value; foot(); };
        c.querySelector('.qzo-ok').onclick = () => { if (one) q.a = k; else { const st = new Set(q.a); st.has(k) ? st.delete(k) : st.add(k); q.a = [...st].sort(); q.n = q.a.length; } draw(); };
        const del = c.querySelector('.qzo-del'); if (del) del.onclick = () => { q.o.splice(k, 1); if (one) q.a = q.a === k ? 0 : q.a > k ? q.a - 1 : q.a; else { q.a = q.a.filter((x) => x !== k).map((x) => (x > k ? x - 1 : x)); q.n = q.a.length; } draw(); };
        A.appendChild(c);
      });
      if (q.o.length < 8) { const b = h('<button class="qzo-add" title="Thêm phương án">＋</button>'); b.onclick = () => { q.o.push(''); draw(); }; A.appendChild(b); }
    } else { A.className = 'qzm-ans other'; A.appendChild(answerEditor(q, foot, draw)); }
    const mm2 = M.querySelector('.mm2');
    [['okm', '🎉 Meme khi làm đúng'], ['nom', '😅 Meme khi làm sai']].forEach(([k, l]) => { const w = h(`<div><span class="lbl">${l}</span></div>`); w.appendChild(mediaSlot({ small: !q[k], value: q[k], label: l, onSet: (m) => { q[k] = m; draw(); }, onClear: () => { delete q[k]; draw(); } })); mm2.appendChild(w); });
    M.querySelector('[data-x]').onclick = () => d.remove();
    M.querySelector('[data-pv]').onclick = () => preview({ ...s, qs: [q] }, 0);
    M.querySelector('[data-save]').onclick = () => { if (isNew) s.qs.push(q); else s.qs[i] = q; touch(); d.remove(); drawEdit(); if (isNew) setTimeout(() => { const el = pane().querySelector(`.wg-q[data-i="${s.qs.length - 1}"]`); el && el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50); };
    const ta = M.querySelector('.qzm-q'); if (!q.q) ta.focus();
  };
  const foot = () => { const p = problems(q), f = M.querySelector('.qzm-foot'); if (f) f.innerHTML = p.length ? `<span class="warnline">⚠ ${p.map(C.esc).join(' · ')}</span>` : '<span class="okline">✓ Câu hợp lệ</span>'; };
  draw();
}
// ---------- cài đặt đề (tên, môn, lớp, chế độ làm bài, meme riêng); publish=true: bấm Xuất bản ----------
function settingsModal(s, publish) {
  const d = h(`<div class="ic3-modal"><div class="card qz-form wide"><h3>${publish ? '🚀 Xuất bản đề' : '⚙️ Cài đặt đề'}</h3>
    <label>Tên đề<input class="field" id="sT" value="${C.esc(s.title)}"></label>
    <div class="qz-2"><label>Môn học<select class="field" id="sS"><option value="">— Chọn môn —</option>${subjOptions(s.subject)}</select></label>
      <label>Chủ đề<select class="field" id="sTp">${topicOptions(s.subject, s.topic)}</select></label></div>
    <label>Lớp <small class="muted">(không bắt buộc)</small><input class="field" id="sG" value="${C.esc(s.grade || '')}" placeholder="vd: 7A"></label>
    <label>Mô tả <small class="muted">(không bắt buộc)</small><input class="field" id="sD" value="${C.esc(s.desc || '')}"></label>
    <div class="asgbox"><b>Giao cho lớp</b> <small class="muted">(chọn lớp cụ thể – học sinh ở nhà chỉ thấy đề khi đã giao cho lớp em)</small><div>${((C.ME && C.ME.cls) || []).map((c) => `<label class="chk" style="display:inline-flex;margin-right:14px"><input type="checkbox" class="asgc" value="${C.esc(c)}" ${(s.cls || []).includes(c) ? 'checked' : ''}> ${C.esc(c)}</label>`).join('') || '<span class="muted">Thầy cô chưa được phân công lớp nào – nhờ quản trị viên thêm ở Quản trị › Giáo viên › Lớp phụ trách.</span>'}</div>
      <label class="chk"><input type="checkbox" id="oSh" ${s.shared ? 'checked' : ''}> Chia sẻ đề vào <b>kho chung</b> cho giáo viên khác dùng <small class="muted">(mặc định riêng tư)</small></label></div>
    <label class="chk"><input type="checkbox" id="oP" ${s.practice ? 'checked' : ''}> Cho làm <b>Luyện tập</b> (chấm từng câu, có meme)</label>
    <label class="chk"><input type="checkbox" id="oE" ${s.exam ? 'checked' : ''}> Cho làm <b>Kiểm tra</b>, thời gian <input class="field mini" id="oT" type="number" min="0" max="180" value="${s.time || 0}"> phút (0 = không giới hạn)</label>
    <div class="muted" style="font-size:13px;margin:-4px 0 6px 26px">🔒 Chỉ bật Kiểm tra (tắt Luyện tập) = <b>đề kiểm tra chính thức</b>: máy HS không nhận đáp án, máy giáo viên chấm qua mạng LAN, mỗi em xem điểm tối đa 3 lần; đề này không đưa lên Internet.</div>
    <label class="chk"><input type="checkbox" id="oS" ${s.shuffle ? 'checked' : ''}> Trộn thứ tự câu</label>
    <details class="memebox"><summary>😂 Meme riêng của đề <span class="muted">(${s.memes.ok.length + s.memes.no.length}) – để trống thì dùng Meme chung</span></summary></details>
    ${publish ? '<p class="muted" style="font-size:13px">Sau khi xuất bản, đề hiện trong phần <b>Ôn luyện</b> của học sinh (đúng tab môn) qua mạng LAN, và qua Internet nếu trường đã cài.</p>' : ''}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-c>Huỷ</button><button class="btn qzb" data-ok>${publish ? '🚀 Xuất bản' : 'Lưu'}</button></div></div></div>`);
  document.body.appendChild(d);
  const mb = d.querySelector('.memebox'); mb.appendChild(memeRow(s.memes.ok, () => touch(), '🎉 Khi làm đúng')); mb.appendChild(memeRow(s.memes.no, () => touch(), '😅 Khi làm sai'));
  d.querySelector('[data-c]').onclick = () => d.remove();
  d.querySelector('#sS').onchange = (e) => (d.querySelector('#sTp').innerHTML = topicOptions(e.target.value, ''));
  d.querySelector('[data-ok]').onclick = () => {
    const v = (k) => d.querySelector('#' + k);
    if (publish && !SUBJECTS.some((x) => x.id === v('sS').value)) return C.toast('Hãy chọn môn học để đề hiện đúng chỗ trong phần Ôn luyện của học sinh', 4000);
    s.title = v('sT').value.trim() || s.title; s.subject = v('sS').value; s.topic = v('sTp').value; s.grade = v('sG').value.trim(); s.desc = v('sD').value.trim();
    s.cls = [...document.querySelectorAll('.asgc:checked')].map((x) => x.value); s.shared = !!(v('oSh') && v('oSh').checked);
    s.practice = v('oP').checked; s.exam = v('oE').checked; if (!s.practice && !s.exam) s.practice = true;
    s.time = Math.max(0, Math.min(180, +v('oT').value || 0)); s.shuffle = v('oS').checked;
    if (publish) { s.published = true; setTimeout(() => aiAuto(C.T, C.toast), 1500); }
    const saved = touch(true); d.remove(); drawEdit();
    if (publish || s.published) Promise.resolve(saved).then(async () => { // báo rõ đề đã lên cơ sở dữ liệu chưa → học sinh làm ở nhà bất cứ lúc nào
      const r = C.T.cloudPub ? await C.T.cloudPub(s.id).catch(() => null) : null;
      C.toast(r && r.ok ? `🚀 Đã xuất bản & đưa lên mạng cho lớp ${r.cls.map((c) => c.replace(/_/g, ' ')).join(', ')} – học sinh làm ở trường hoặc ở nhà bất cứ lúc nào.` : `🚀 Đã xuất bản cho học sinh ở trường.${r && r.msg ? ' ⚠️ Chưa lên mạng: ' + r.msg : ''}`, 9000);
    });
  };
}
// ---------- tìm câu hỏi có sẵn: ngân hàng IC3 + các đề khác ----------
let BANK = null;
function bankSearch(s) {
  if (!BANK) BANK = [...L1.map((q) => ({ q, src: 'IC3 Level 1' })), ...L2.map((q) => ({ q, src: 'IC3 Level 2' }))];
  const inp = C.$('#bq'), out = C.$('#bres');
  const run = () => {
    const t = norm(inp.value.trim()), others = lib.sets.filter((x) => x.id !== s.id && !isLesson(x)).flatMap((x) => x.qs.map((q) => ({ q, src: x.title })));
    if (!t) { out.innerHTML = `<div class="wg-bempty"><div style="font-size:40px">🔎</div><p>Gõ từ khoá, ví dụ: <a href="#" data-k="mật khẩu">mật khẩu</a>, <a href="#" data-k="Excel">Excel</a>, <a href="#" data-k="email">email</a></p></div>`; out.querySelectorAll('[data-k]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); inp.value = a.dataset.k; run(); })); return; }
    const res = [...others, ...BANK].filter((x) => norm(x.q.q + ' ' + (x.q.o || x.q.s || x.q.items || x.q.L || []).join(' ')).includes(t) && !x.q.media && !x.q.img).slice(0, 40);
    out.innerHTML = res.length ? res.map((x, k) => `<div class="wg-bq"><small><span class="tlab t-${x.q.t}">${TLABEL[x.q.t] || x.q.t}</span> ${C.esc(x.src)}</small><p>${C.esc(x.q.q)}</p><button class="btn sm ghost" data-k="${k}">＋ Thêm vào đề</button></div>`).join('') : '<p class="muted">Không thấy câu nào.</p>';
    out.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const n = JSON.parse(JSON.stringify(res[+b.dataset.k].q)); n.id = rid('g'); delete n.dom; s.qs.push(n); touch(); b.textContent = '✓ Đã thêm'; b.disabled = true; const L = C.$('#wgl'); if (L) { if (s.qs.length === 1) L.innerHTML = ''; L.appendChild(qCard(s, n, s.qs.length - 1)); C.$('.wg-sum b').textContent = s.qs.length + ' câu hỏi'; } }));
  };
  inp.oninput = () => { clearTimeout(run.t); run.t = setTimeout(run, 200); }; run();
}
function answerEditor(q, changed, redraw) {
  const box = h('<div class="ansed"></div>');
  const rows = (title, arr, render, addLabel, onAdd, max = 8) => {
    box.appendChild(h(`<span class="lbl">${title}</span>`));
    arr.forEach((_, k) => box.appendChild(render(k)));
    if (arr.length < max) { const b = h(`<button class="btn sm ghost addrow">＋ ${addLabel}</button>`); b.onclick = () => { onAdd(); changed(); redraw(); }; box.appendChild(b); }
  };
  const del = (fn) => { const b = h('<button class="rx" title="Xoá dòng">✕</button>'); b.onclick = () => { fn(); changed(); redraw(); }; return b; };
  if (q.t === 'one' || q.t === 'multi' || q.t === 'drop') {
    rows(q.t === 'drop' ? 'Các từ trong ô thả xuống – bấm vòng tròn để chọn từ đúng (viết ____ trong câu hỏi ở chỗ cần điền)' : q.t === 'one' ? 'Phương án – bấm vòng tròn để chọn đáp án đúng' : 'Phương án – tích các đáp án đúng (học sinh phải chọn đủ)', q.o, (k) => {
      const one = q.t !== 'multi', on = one ? q.a === k : q.a.includes(k);
      const r = h(`<div class="arow"><button class="pick ${one ? 'one' : q.t} ${on ? 'on' : ''}">${on ? '✓' : ''}</button><span class="let">${String.fromCharCode(65 + k)}</span><input class="field" value="${C.esc(q.o[k])}" placeholder="Phương án ${String.fromCharCode(65 + k)}"></div>`);
      r.querySelector('.pick').onclick = () => { if (one) q.a = k; else { const s = new Set(q.a); s.has(k) ? s.delete(k) : s.add(k); q.a = [...s].sort(); q.n = q.a.length; } changed(); redraw(); };
      r.querySelector('input').oninput = (e) => { q.o[k] = e.target.value; changed(); };
      if (q.o.length > 2) r.appendChild(del(() => { q.o.splice(k, 1); if (one) q.a = q.a === k ? 0 : q.a > k ? q.a - 1 : q.a; else { q.a = q.a.filter((x) => x !== k).map((x) => (x > k ? x - 1 : x)); q.n = q.a.length; } }));
      return r;
    }, 'Thêm phương án', () => q.o.push(''));
  }
  if (q.t === 'yesno') rows('Các ý – chọn Đúng hoặc Sai cho từng ý', q.s, (k) => {
    const r = h(`<div class="arow"><span class="let">${String.fromCharCode(97 + k)})</span><input class="field" value="${C.esc(q.s[k])}" placeholder="Nội dung ý ${String.fromCharCode(97 + k)}"><div class="tf"><button class="${q.a[k] ? 'on y' : ''}">Đúng</button><button class="${!q.a[k] ? 'on n' : ''}">Sai</button></div></div>`);
    r.querySelector('input').oninput = (e) => { q.s[k] = e.target.value; changed(); };
    const [by, bn] = r.querySelectorAll('.tf button'); by.onclick = () => { q.a[k] = true; changed(); redraw(); }; bn.onclick = () => { q.a[k] = false; changed(); redraw(); };
    if (q.s.length > 1) r.appendChild(del(() => { q.s.splice(k, 1); q.a.splice(k, 1); }));
    return r;
  }, 'Thêm ý', () => { q.s.push(''); q.a.push(true); });
  if (q.t === 'match') rows('Các cặp ghép đúng – học sinh sẽ thấy vế phải bị xáo trộn để kéo thả', q.L, (k) => {
    const r = h(`<div class="arow"><input class="field" value="${C.esc(q.L[k])}" placeholder="Vế trái ${k + 1}"><span class="arr">⇄</span><input class="field" value="${C.esc(q.R[q.a[k]] ?? '')}" placeholder="Vế phải ${k + 1}"></div>`);
    const [l, rr] = r.querySelectorAll('input'); l.oninput = (e) => { q.L[k] = e.target.value; changed(); }; rr.oninput = (e) => { q.R[q.a[k]] = e.target.value; changed(); };
    if (q.L.length > 2) r.appendChild(del(() => { const ri = q.a[k]; q.L.splice(k, 1); q.R.splice(ri, 1); q.a.splice(k, 1); q.a = q.a.map((x) => (x > ri ? x - 1 : x)); }));
    return r;
  }, 'Thêm cặp', () => { q.L.push(''); q.R.push(''); q.a.push(q.R.length - 1); });
  if (q.t === 'order') rows('Các bước – nhập theo ĐÚNG thứ tự, học sinh sẽ thấy bị xáo trộn', q.items, (k) => {
    const r = h(`<div class="arow"><span class="let">${k + 1}</span><input class="field" value="${C.esc(q.items[k])}" placeholder="Bước ${k + 1}"><span class="mvb"><button ${k ? '' : 'disabled'}>▲</button><button ${k < q.items.length - 1 ? '' : 'disabled'}>▼</button></span></div>`);
    r.querySelector('input').oninput = (e) => { q.items[k] = e.target.value; changed(); };
    const [u, d] = r.querySelectorAll('.mvb button'); u.onclick = () => { [q.items[k - 1], q.items[k]] = [q.items[k], q.items[k - 1]]; changed(); redraw(); }; d.onclick = () => { [q.items[k + 1], q.items[k]] = [q.items[k], q.items[k + 1]]; changed(); redraw(); };
    if (q.items.length > 2) r.appendChild(del(() => q.items.splice(k, 1)));
    return r;
  }, 'Thêm bước', () => q.items.push(''), 10);
  if (q.t === 'hot') {
    box.appendChild(h(`<span class="lbl">Ảnh và vùng đúng – ${q.img ? '<b>kéo chuột trên ảnh</b> để khoanh vùng học sinh cần bấm' : 'thêm ảnh chụp màn hình (dán Ctrl+V, kéo thả hoặc chọn tệp)'}</span>`));
    if (!q.img) box.appendChild(mediaSlot({ imgOnly: true, label: 'Thêm ảnh chụp màn hình', onSet: (m) => { q.img = m; q.box = null; changed(); redraw(); } }));
    else {
      const wrap = h('<div class="hoted"></div>'); const im = mediaEl(q.img, lib.base, {}); wrap.appendChild(im);
      const bx = h('<div class="hbox"></div>'); wrap.appendChild(bx);
      const show = () => { if (!q.box) { bx.hidden = true; return; } bx.hidden = false; Object.assign(bx.style, { left: q.box.x + '%', top: q.box.y + '%', width: q.box.w + '%', height: q.box.h + '%' }); };
      let st = null;
      const pt = (e) => { const r = wrap.getBoundingClientRect(); return { x: Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)) }; };
      wrap.onpointerdown = (e) => { e.preventDefault(); st = pt(e); wrap.setPointerCapture(e.pointerId); q.box = { x: st.x, y: st.y, w: 0, h: 0 }; show(); };
      wrap.onpointermove = (e) => { if (!st) return; const p = pt(e); q.box = { x: Math.min(st.x, p.x), y: Math.min(st.y, p.y), w: Math.abs(p.x - st.x), h: Math.abs(p.y - st.y) }; show(); };
      wrap.onpointerup = () => { if (!st) return; st = null; if (q.box.w < 1 || q.box.h < 1) { q.box = null; C.toast('Hãy kéo chuột để vẽ một khung'); } else { for (const k in q.box) q.box[k] = Math.round(q.box[k] * 10) / 10; } changed(); redraw(); };
      show(); box.appendChild(wrap);
      const b = h('<button class="btn sm ghost addrow">🔄 Đổi ảnh khác</button>'); b.onclick = () => { q.img = null; q.box = null; changed(); redraw(); }; box.appendChild(b);
    }
  }
  return box;
}

// ================= XEM THỬ (như học sinh) =================
function preview(s, start) {
  let i = start, st = {};
  const d = h(`<div class="ic3-modal pvw"><div class="card"><div class="pvtop"><b>👁 Xem thử: ${C.esc(s.title)}</b><span class="muted" id="pvn"></span><span style="flex:1"></span><button class="btn sm ghost" data-x>Đóng</button></div><div class="qbox"><div class="qhead"><span class="num" id="pvi"></span><div class="qt" id="pvq"></div></div><div class="qbody" id="pvb"></div>
    <div class="qfoot"><button class="btn ghost" data-p>‹ Câu trước</button><span class="sp"></span><button class="btn" data-c>Kiểm tra</button><button class="btn ghost" data-n>Câu sau ›</button></div></div></div></div>`);
  document.body.appendChild(d);
  const draw = () => {
    const q = { ...s.qs[i], _base: lib.base }; st = {};
    d.querySelector('#pvi').textContent = `${i + 1}/${s.qs.length}`; d.querySelector('#pvq').innerHTML = qText(q);
    const b = d.querySelector('#pvb'); b.innerHTML = '';
    const p = problems(q); if (p.length) { b.innerHTML = `<div class="feedback no">⚠ Câu này chưa hoàn chỉnh: ${p.map(C.esc).join(' · ')}</div>`; return; }
    b.appendChild(renderQ(q, st, () => (st.touched = true)));
  };
  d.querySelector('[data-p]').onclick = () => { if (i > 0) { i--; draw(); } };
  d.querySelector('[data-n]').onclick = () => { if (i < s.qs.length - 1) { i++; draw(); } };
  d.querySelector('[data-x]').onclick = () => d.remove();
  d.querySelector('[data-c]').onclick = () => {
    const q = s.qs[i]; if (st.locked || problems(q).length) return;
    if (!isAnswered(q, st) || (q.t === 'hot' && !st.ans)) return C.toast('Hãy trả lời trước đã');
    const ok = isCorrect(q, st); st.locked = true; st.reveal && st.reveal();
    d.querySelector('#pvb').insertAdjacentHTML('beforeend', `<div class="feedback ${ok ? 'ok' : 'no'}"><b>${ok ? '✅ Chính xác!' : '❌ Chưa đúng.'}</b> ${C.esc(q.e || '')}</div>`);
    const own = ok ? q.okm : q.nom; const list = own ? [own] : (ok ? s.memes.ok : s.memes.no).length ? (ok ? s.memes.ok : s.memes.no) : ok ? lib.memes.ok : lib.memes.no;
    showMeme(list, lib.base, ok);
  };
  draw();
}

// ================= NHẬP TỪ PDF / WORD =================
function drawImport() {
  pane().innerHTML = '';
  if (importState && importState.res) return drawReview();
  const c = h(`<div class="card edcard"><div class="edtop"><button class="btn sm ghost" id="bk">‹ Danh sách đề</button><h3 style="margin:0">📄 Nhập đề từ tệp</h3></div>
    <div class="impdrop" id="drop" tabindex="0"><div style="font-size:46px">📄</div><b>Kéo thả tệp đề vào đây</b><div class="muted" style="font-size:12px">PDF · Word · Excel/CSV · PowerPoint · TXT · HTML</div><div class="muted">hoặc</div><button class="btn red" id="pick">Chọn tệp…</button><input type="file" id="fi" hidden accept=".pdf,.docx,.dotx,.pptx,.xlsx,.xlsm,.csv,.tsv,.txt,.md,.rtf,.html,.htm,.doc,.xls,.ppt"><div class="muted" id="prog"></div></div>
    <details class="howto"><summary>Cách viết đề để ứng dụng tự nhận dạng tốt nhất</summary><div class="howgrid">
      <div><b>Mỗi câu</b> bắt đầu bằng <code>Câu 1:</code>, <code>Câu 2.</code>…</div>
      <div><b>Một / nhiều đáp án</b>: phương án <code>A.</code> <code>B.</code> <code>C.</code>… (có thể nhiều phương án trên một dòng). Đáp án ghi <code>Đáp án: B</code> hoặc <code>Đáp án: A, C</code>, hoặc <b>in đậm</b> phương án đúng.</div>
      <div><b>Đúng/Sai</b>: các ý <code>a)</code> <code>b)</code> <code>c)</code>, đáp án <code>Đáp án: a-Đ, b-S, c-Đ</code> hoặc cuối ý ghi <code>(Đ)</code> / <code>(S)</code>.</div>
      <div><b>Ghép nối</b>: mỗi dòng <code>Vế trái = Vế phải</code>; hoặc cột <code>1. 2. 3.</code> và cột <code>a. b. c.</code> kèm <code>Đáp án: 1-b, 2-c, 3-a</code>.</div>
      <div><b>Đánh dấu đáp án bằng màu</b>: tô <b style="color:#d70015">màu đỏ</b> (hoặc in đậm) phương án đúng – như các bộ đề IC3 thường dùng. Bảng 2 cột <code>Ý | ĐÚNG/SAI</code> hoặc <code>Ý | CÓ/KHÔNG</code> → câu Đúng/Sai; bảng <code>Bước 1 | …</code> → sắp xếp; bảng <code>Mô tả | Đáp án</code> → ghép nối kéo thả; câu có chỗ trống <code>____</code> → chọn từ thả xuống. Ảnh trong đề được cắt kèm câu hỏi.</div>
      <div><b>Sắp xếp</b>: ghi “Sắp xếp…” trong câu hỏi, liệt kê các bước theo đúng thứ tự (hoặc ghi <code>Đáp án: 3, 1, 2</code>).</div>
      <div><b>Bảng đáp án cuối đề</b> kiểu <code>ĐÁP ÁN: 1.B 2.C 3.A</code> cũng được. Có thể ghi rõ dạng câu bằng nhãn <code>[Nhiều đáp án]</code> <code>[Đúng/Sai]</code> <code>[Ghép nối]</code> <code>[Sắp xếp]</code>. Dòng <code>Giải thích:</code> là tuỳ chọn.</div>
    </div><p class="muted" style="font-size:13px">PDF dạng ảnh chụp/scan không đọc được chữ. Word tự đánh số (danh sách tự động) có thể mất số “Câu 1” – khi đó hãy Lưu thành PDF rồi nhập. Câu “bấm vào hình” và ảnh minh hoạ thêm sau trong trình soạn đề.</p>
    <div style="display:flex;gap:8px"><button class="btn sm ghost" data-sample="pdf">⬇ Tải mẫu PDF</button><button class="btn sm ghost" data-sample="docx">⬇ Tải mẫu Word</button></div></details>
    <details class="howto"><summary>Hoặc dán văn bản đề trực tiếp</summary><textarea class="field" id="txt" rows="8" placeholder="Câu 1: …&#10;A. …&#10;B. …&#10;Đáp án: B"></textarea><button class="btn sm" id="ptxt" style="margin-top:8px">Nhận dạng văn bản</button></details></div>`);
  pane().appendChild(c);
  C.$('#bk').onclick = () => { view = 'list'; drawList(); };
  c.querySelectorAll('[data-sample]').forEach((b) => (b.onclick = async () => { const p = await C.T.sample(b.dataset.sample); if (p) C.toast('Đã lưu: ' + p, 4000); }));
  const drop = C.$('#drop'), fi = C.$('#fi');
  C.$('#pick').onclick = () => fi.click();
  fi.onchange = () => fi.files[0] && readFile(fi.files[0]);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) readFile(f); };
  C.$('#ptxt').onclick = () => { const t = C.$('#txt').value; if (!t.trim()) return C.toast('Hãy dán nội dung đề'); finishImport(extractText(t), 'Đề dán từ văn bản'); };
}
// đọc mọi loại tệp → { ex: {lines…} } hoặc { rows: [[ô…]] } (bảng tính); ném lỗi kèm lời nhắc dễ hiểu. Dùng chung cho Bài giảng
export async function readAny(f, onProg = () => {}, T = C.T) {
  const ext = (f.name.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
  const bytes = async () => new Uint8Array(await f.arrayBuffer());
  if (ext === 'pdf') return { ex: await extractPdf(await f.arrayBuffer(), (p, n) => onProg(`Đang đọc trang ${p}/${n}…`)) };
  if (ext === 'docx' || ext === 'dotx') { const r = await T.readDocx(await bytes()); if (!r.ok) throw new Error(r.msg); return { ex: extractDocx(r.paras) }; }
  if (ext === 'pptx') { const r = await T.readPptx(await bytes()); if (!r.ok) throw new Error(r.msg); const ex = extractDocx(r.paras); ex.starts = r.starts; return { ex }; }
  if (ext === 'xlsx' || ext === 'xlsm') { const r = await T.readSheet(await bytes()); if (!r.ok) throw new Error(r.msg); return { rows: r.rows }; }
  if (ext === 'csv' || ext === 'tsv') { const t = await f.text(); return { rows: ext === 'tsv' ? t.split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')) : csvRows(t) }; }
  if (ext === 'html' || ext === 'htm') return { ex: extractHtml(await f.text()) };
  if (['txt', 'md', 'rtf', 'json'].includes(ext) || f.type.startsWith('text/')) return { ex: extractText(ext === 'rtf' ? (await f.text()).replace(/\\par[d]?/g, '\n').replace(/\{\\[^{}]*\}|\\[a-z]+-?\d* ?|[{}]/g, '') : await f.text()) };
  if (ext === 'xls') { const r = await T.readSheet(await bytes()); if (!r.ok) throw new Error(r.msg); return { rows: r.rows }; }
  if (['doc', 'ppt'].includes(ext)) throw new Error(`Tệp .${ext} là định dạng Office cũ – hãy mở bằng Word/Excel/PowerPoint rồi “Lưu thành” .${ext}x hoặc PDF`);
  if (f.type.startsWith('image/')) throw new Error('Ảnh chụp chưa đọc được chữ (cần OCR). Hãy dùng tệp Word/PDF gốc, hoặc dán chữ vào ô bên dưới');
  throw new Error('Không nhận dạng được loại tệp này');
}
async function readFile(f) {
  const prog = C.$('#prog'), name = f.name.replace(/\.[a-z0-9]+$/i, '');
  try {
    prog.textContent = 'Đang đọc tệp…';
    const r = await readAny(f, (t) => (prog.textContent = t));
    if (r.rows) { const pre = parseRows(r.rows); return pre ? finishImport(null, name, pre) : finishImport(rowsToText(r.rows), name); } // bảng đúng mẫu → mỗi hàng 1 câu
    if (r.ex.scanned) { prog.innerHTML = '<span style="color:#d70015">PDF này là ảnh chụp/scan nên không đọc được chữ. Hãy dùng tệp Word gốc hoặc PDF xuất từ Word.</span>'; return; }
    finishImport(r.ex, name);
  } catch (e) { prog.innerHTML = `<span style="color:#d70015">Không đọc được tệp: ${C.esc(e.message || e)}</span>`; }
}
function finishImport(ex, name, pre) {
  const res = pre || parseQuestions(ex);
  if (!res.length) { C.toast('Không tìm thấy câu hỏi nào. Đề cần có câu hỏi và các phương án A, B, C…', 5000); return; }
  importState = { name, res: res.map((r) => ({ ...r, use: !r.skip })) };
  drawReview();
}
function ansSummary(q) {
  if (q.t === 'one') return String.fromCharCode(65 + q.a);
  if (q.t === 'drop') return '▾ ' + (q.o[q.a] || '');
  if (q.t === 'multi') return q.a.map((x) => String.fromCharCode(65 + x)).join(', ');
  if (q.t === 'yesno') return q.a.map((v, k) => `${String.fromCharCode(97 + k)}-${v ? (q.lab ? 'Có' : 'Đ') : q.lab ? 'Không' : 'S'}`).join(' ');
  if (q.t === 'match') return q.L.map((l, k) => `${l} → ${q.R[q.a[k]]}`).join('; ');
  if (q.t === 'order') return q.items.join(' → ');
  return '';
}
function drawReview() {
  pane().innerHTML = '';
  const R = importState.res, ok = R.filter((r) => !r.skip), warnN = ok.filter((r) => r.warn.length).length;
  const byT = {}; ok.forEach((r) => (byT[r.q.t] = (byT[r.q.t] || 0) + 1));
  const c = h(`<div class="card edcard"><div class="edtop"><button class="btn sm ghost" id="bk">‹ Chọn tệp khác</button><h3 style="margin:0">Kết quả nhận dạng</h3></div>
    <div class="sumrow">${[['Nhận được', ok.length + ' câu'], ...Object.entries(byT).map(([t, n]) => [TNAME[t], n]), ['Cần kiểm tra', warnN], ['Bỏ qua', R.length - ok.length]].map(([a, b]) => `<div class="card sum"><b>${b}</b><span>${a}</span></div>`).join('')}</div>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="lbl" style="margin:0">Tên đề</span><input class="field" id="nm" value="${C.esc(importState.name)}" style="max-width:380px"><span style="flex:1"></span><button class="btn red" id="mk">Tạo đề ›</button></div></div>`);
  pane().appendChild(c);
  const tb = h(`<div class="card" style="padding:6px 14px;margin-top:14px"><table class="tbl rvw"><tr><th></th><th>Câu</th><th>Dạng</th><th>Nội dung</th><th>Đáp án nhận được</th></tr></table></div>`);
  const t = tb.querySelector('table');
  R.forEach((r, k) => {
    const tr = h(r.skip ? `<tr class="skip"><td></td><td>${r.num}</td><td>—</td><td>${C.esc(r.q || '')}</td><td class="muted">⏭ ${C.esc(r.why)}</td></tr>`
      : `<tr class="${r.warn.length ? 'warn' : ''}"><td><input type="checkbox" ${r.use ? 'checked' : ''}></td><td>${r.num}</td><td><span class="tbadge t-${r.q.t}">${TNAME[r.q.t]}</span></td><td>${C.esc(r.q.q)}${r.q._img ? `<div><img src="${r.q._img}" style="max-height:70px;max-width:220px;border-radius:6px;margin-top:4px;border:1px solid #ddd"></div>` : ''}${r.q.o ? `<div class="muted" style="font-size:12.5px">${r.q.o.map((o, i) => String.fromCharCode(65 + i) + '. ' + C.esc(o)).join(' · ')}</div>` : r.q.s ? `<div class="muted" style="font-size:12.5px">${r.q.s.map((o, i) => String.fromCharCode(97 + i) + ') ' + C.esc(o)).join(' · ')}</div>` : ''}${r.warn.length ? `<div class="warnline">⚠ ${r.warn.map(C.esc).join(' · ')}</div>` : ''}</td><td>${C.esc(ansSummary(r.q))}</td></tr>`);
    const cb = tr.querySelector('input'); if (cb) cb.onchange = () => { r.use = cb.checked; C.$('#mk').textContent = `Tạo đề (${R.filter((x) => x.use).length} câu) ›`; };
    t.appendChild(tr);
  });
  pane().appendChild(tb);
  C.$('#mk').textContent = `Tạo đề (${R.filter((x) => x.use).length} câu) ›`;
  C.$('#bk').onclick = () => { importState = null; drawImport(); };
  C.$('#mk').onclick = async () => {
    const qs = R.filter((r) => r.use).map((r) => ({ id: rid('g'), ...r.q }));
    if (!qs.length) return C.toast('Hãy chọn ít nhất một câu');
    // lưu ảnh minh hoạ cắt từ PDF vào thư viện media
    for (const q of qs) if (q._img) { const m = await saveUrl(q._img); if (m) q.media = m; delete q._img; }
    const s = newSet(C.$('#nm').value.trim() || importState.name, qs);
    lib.sets.unshift(s); await C.T.putSet(s); importState = null;
    view = 'edit'; editId = s.id; openQ = qs.findIndex((q) => problems(q).length); drawEdit();
    C.toast(`✅ Đã tạo đề ${qs.length} câu. Thầy/cô xem lại, thêm ảnh/meme rồi bật “Phát cho học sinh”.`, 5000);
  };
}
