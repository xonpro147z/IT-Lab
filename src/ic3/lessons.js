import { ico } from '../ui/icons.js';
// Khu vực giáo viên – BÀI GIẢNG: tải sách / giáo án / phân phối chương trình lên → tự tách thành bài và trang chiếu;
// AI (Gemini) soạn hoặc chỉnh nội dung; thầy cô sửa tay; xuất bản → hiện ở mục Bài giảng của học sinh.
// Bài giảng lưu chung kho với đề (kind: 'lesson', qs: []) nên đi cùng đường LAN / Internet / ảnh như đề.
import { GROUPS, SUBJECTS, OTHER, subjOf, topicOf, isLesson, subjOptions, topicOptions, cover } from './subjects.js';
import { pdfPageImages } from './pdfimport.js';
import { parsePptx } from './pptx.js';
import { showLesson, lessonCSS, slideThumb } from './lessonview.js';

let C, lib = null, view = 'list', curId = null, saveTm = null;
const LF = { subject: '*' };
const rid = () => 'l' + Math.random().toString(16).slice(2, 10);
const pane = () => C.$('#pane');
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const KEY = 'thl.t.gemini';
export const aiKey = () => localStorage.getItem(KEY) || '';
export const setAiKey = (k) => localStorage.setItem(KEY, String(k || '').trim());
const lessons = () => lib.sets.filter(isLesson);
const cur = () => lib.sets.find((s) => s.id === curId);
const newLesson = (o) => ({ id: rid(), kind: 'lesson', title: 'Bài giảng mới', subject: LF.subject !== '*' && LF.subject !== 'other' ? LF.subject : '', topic: '', desc: '', published: false, qs: [], slides: [{ t: 'Bài giảng mới', pts: [] }], ...o });

export async function paneLessons(ctx) {
  C = ctx; lessonCSS(); lib = await C.T.lib();
  if (view === 'edit' && cur()) return drawEdit();
  view = 'list'; drawList();
}
export async function lessonsChanged(ids) { // như libChanged ở kho đề
  if (!C || !document.querySelector('#lsUp, #lsSave')) return;
  if (view === 'edit' && !ids.includes(curId)) return;
  if (view === 'edit') { clearTimeout(saveTm); C.toast('Bài giảng này vừa được cập nhật từ máy khác'); }
  lib = await C.T.lib(); if (view === 'edit' && cur()) return drawEdit(); view = 'list'; drawList();
}
function save(now) {
  const st = C.$('#lsSave'); if (st) { st.textContent = 'Đang lưu…'; st.className = 'savest'; }
  clearTimeout(saveTm);
  const go = async () => { const s = cur(); if (!s) return; await C.T.putSet(JSON.parse(JSON.stringify(s))); const e = C.$('#lsSave'); if (e) { e.textContent = '✓ Đã lưu'; e.className = 'savest ok'; } };
  if (now) return go(); saveTm = setTimeout(go, 700);
}

// ---------------- danh sách ----------------
function drawList() {
  const L = lessons(), sj = LF.subject === 'other' ? OTHER : SUBJECTS.find((x) => x.id === LF.subject);
  const shown = L.filter((s) => LF.subject === '*' || subjOf(s).id === LF.subject).sort((a, b) => (a.subject || '').localeCompare(b.subject || '') || (a.topic || '').localeCompare(b.topic || '') || (a.order ?? 0) - (b.order ?? 0) || (b.updated || 0) - (a.updated || 0));
  pane().innerHTML = `<div class="lib"><aside class="lib-side"><h2>Bài giảng</h2>
      <button data-sj="*" class="${LF.subject === '*' ? 'on' : ''}"><i>${ico('slides', 18)}</i>Tất cả<em>${L.length}</em></button>
      ${GROUPS.map((g) => `<div class="lib-grp">${g.n}</div>` + g.subs.map((x) => `<button data-sj="${x.id}" class="${LF.subject === x.id ? 'on' : ''}">${cover(x, "sm")}<span class="sjn">${x.n}<small>${x.k}</small></span><em>${L.filter((s) => subjOf(s).id === x.id).length || ''}</em></button>`).join('')).join('')}
      ${L.some((s) => subjOf(s) === OTHER) ? `<button data-sj="other" class="${LF.subject === 'other' ? 'on' : ''}"><i class="sjb" style="--c:#8e8e93">?</i>Chưa xếp môn<em>${L.filter((s) => subjOf(s) === OTHER).length}</em></button>` : ''}</aside>
    <section class="lib-main"><div class="lib-top"><h1 style="margin:0;flex:1">${sj ? sj.n + (sj.k ? ` <small class="muted">${sj.k}</small>` : '') : 'Tất cả bài giảng'}</h1><button class="btn ghost" id="lsNew">Bài giảng trống</button><button class="btn qzb" id="lsUp">Tải bài trình chiếu</button></div>
      ${C.syncBar()}<div class="ls-drop" id="lsDrop"><b>Kéo thả bài trình chiếu PowerPoint (.pptx) hoặc PDF vào đây</b><span class="muted">Giữ nguyên bố cục, màu sắc, <b>hiệu ứng xuất hiện</b> và <b>chuyển trang</b> của thầy cô · trình chiếu khung ngang 16:9</span><span id="lsProg" class="muted"></span></div>
      <div class="card lib-tbl">${shown.map((s) => { const x = subjOf(s), tp = topicOf(s); return `<div class="lib-row" data-id="${s.id}">${cover(x, "row")}
        <div class="lib-tt"><b>${C.esc(s.title)}</b>${s.published ? '<em class="pubtag">Đã xuất bản</em>' : '<em class="drafttag">Nháp</em>'}<small>${s.slides.length} trang · ${x.n}${tp ? ' · ' + C.esc(tp.n) : ''}</small></div>
        <span class="lib-at"></span><span class="lib-act"><button class="btn sm ghost" data-show title="Trình chiếu">${ico('play', 15)} Trình chiếu</button><button class="btn sm ghost" data-x title="Xoá" aria-label="Xoá">${ico('trash', 16)}</button></span></div>`; }).join('') || `<div class="lib-empty"><div class="emp">${ico('slides', 30)}</div><h3>Chưa có bài giảng${sj ? ' cho ' + C.esc(sj.n) : ''}</h3><p class="muted">Tải sách giáo khoa, giáo án hoặc file phân phối chương trình lên, hoặc tạo bài giảng trống.</p></div>`}</div></section></div>`;
  const P = pane(); C.syncBind(P);
  P.querySelectorAll('[data-sj]').forEach((b) => (b.onclick = () => { LF.subject = b.dataset.sj; drawList(); }));
  C.$('#lsNew').onclick = async () => { const s = newLesson(); lib.sets.unshift(s); await C.T.putSet(s); curId = s.id; view = 'edit'; drawEdit(); };
  const pick = () => { const i = h('<input type="file" accept=".pptx,.pdf">'); i.onchange = () => i.files[0] && importFile(i.files[0]); i.click(); };
  C.$('#lsUp').onclick = pick; const dz = C.$('#lsDrop'); dz.onclick = pick;
  dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('on'); }; dz.ondragleave = () => dz.classList.remove('on');
  dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('on'); const f = e.dataTransfer.files[0]; if (f) importFile(f); };
  P.querySelectorAll('.lib-row').forEach((row) => {
    const s = lib.sets.find((x) => x.id === row.dataset.id);
    row.onclick = (e) => { if (e.target.closest('button')) return; curId = s.id; view = 'edit'; drawEdit(); };
    row.querySelector('[data-show]').onclick = () => showLesson(s, lib.base);
    row.querySelector('[data-x]').onclick = async () => { if (!(await C.sure('Xoá bài giảng?', `“${s.title}” sẽ bị xoá khỏi máy và khỏi phần Bài giảng của học sinh.`, 'Xoá', true))) return; await C.T.delSet(s.id); lib.sets = lib.sets.filter((x) => x.id !== s.id); drawList(); };
  });
}

// ---------------- tải bài trình chiếu lên ----------------
// .pptx: dựng lại từng slide (giữ hiệu ứng, chuyển trang); .pdf: mỗi trang một ảnh
async function importFile(f) {
  const prog = C.$('#lsProg'), name = f.name.replace(/\.[a-z0-9]+$/i, ''), ext = (f.name.match(/\.(\w+)$/) || [, ''])[1].toLowerCase();
  if (!['pptx', 'pdf'].includes(ext)) return C.toast(ext === 'ppt' ? 'Tệp .ppt đời cũ: mở bằng PowerPoint rồi “Lưu thành” .pptx' : 'Hãy chọn tệp PowerPoint (.pptx) hoặc PDF', 4500);
  const d = h(`<div class="ic3-modal"><div class="card qz-form"><h3>🎞️ Thêm bài giảng – “${C.esc(name)}”</h3>
    <label>Tên bài giảng<input class="field" id="rTitle" value="${C.esc(name)}"></label>
    <div class="qz-2"><label>Môn học<select class="field" id="rS"><option value="">— Chọn môn —</option>${subjOptions(LF.subject !== '*' ? LF.subject : '')}</select></label><label>Chủ đề<select class="field" id="rT"></select></label></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><span class="muted" id="rP" style="flex:1;align-self:center"></span><button class="btn ghost" data-c>Huỷ</button><button class="btn qzb" data-ok>Tạo bài giảng</button></div></div></div>`);
  document.body.appendChild(d);
  const sS = d.querySelector('#rS'), sT = d.querySelector('#rT'), P = d.querySelector('#rP');
  sS.onchange = () => (sT.innerHTML = topicOptions(sS.value, '')); sS.onchange();
  d.querySelector('[data-c]').onclick = () => d.remove();
  d.querySelector('[data-ok]').onclick = async () => {
    if (!SUBJECTS.some((x) => x.id === sS.value)) return C.toast('Hãy chọn môn học', 3000);
    d.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      const s = newLesson({ title: d.querySelector('#rTitle').value.trim() || name, subject: sS.value, topic: sT.value, slides: [], src: f.name });
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (ext === 'pptx') {
        P.textContent = 'Đang đọc PowerPoint…';
        const r = await C.T.pptxParts(bytes); if (!r.ok) throw new Error(r.msg);
        const deck = parsePptx(r.xml, r.media), map = {};
        for (const [k, m] of deck.media.entries()) { P.textContent = `Đang lưu ảnh ${k + 1}/${deck.media.length}…`; const x = await C.T.mediaFromUrl(r.media[m]); if (x.ok) map[m] = { f: x.f, k: x.k }; }
        const fix = (o) => { if (!o || typeof o !== 'object') return; for (const key of Object.keys(o)) { const v = o[key]; if (key === 'img' && typeof v === 'string') o[key] = map[v] || null; else if (typeof v === 'object') fix(v); } };
        s.pp = { w: deck.w, h: deck.h };
        s.slides = deck.slides.map((sl, i) => { fix(sl); const tt = sl.els.flatMap(function txt(e) { return e.k === 'grp' ? e.kids.flatMap(txt) : e.txt && e.layer === 's' ? [e.txt.paras.map((p) => p.runs.map((x) => x.t || '').join('')).join(' ')] : []; }).find((t) => t.trim()); return { t: (tt || `Trang ${i + 1}`).slice(0, 120), pts: [], pp: sl }; });
        const nAnim = deck.slides.reduce((a, x) => a + x.steps.length, 0), nTr = deck.slides.filter((x) => x.tr).length;
        C.toast(`✓ ${deck.slides.length} trang · ${nAnim} hiệu ứng · ${nTr} chuyển trang`, 4000);
      } else {
        const pages = await pdfPageImages(bytes.buffer, (i, n) => (P.textContent = `Đang chụp trang ${i}/${n}…`));
        for (const [i, pg] of pages.entries()) { P.textContent = `Đang lưu trang ${i + 1}/${pages.length}…`; const m = await C.T.mediaFromUrl(pg.img); if (!m.ok) throw new Error(m.msg); s.slides.push({ t: pg.t || `Trang ${i + 1}`, pts: [], img: { f: m.f, k: m.k }, full: true }); }
      }
      if (!s.slides.length) throw new Error('Tệp không có trang nào');
      lib.sets.unshift(s); await C.T.putSet(s); d.remove(); LF.subject = s.subject; curId = s.id; view = 'edit'; drawEdit();
    } catch (e) { d.querySelectorAll('button').forEach((b) => (b.disabled = false)); P.innerHTML = `<span style="color:#d70015">${C.esc(e.message || e)}</span>`; }
  };
}

// ---------------- AI (Gemini) ----------------
const MODES = {
  make: 'Soạn đầy đủ nội dung bài giảng. Nếu có nội dung gốc thì dựa vào đó, bổ sung phần còn thiếu.',
  tidy: 'Viết lại nội dung gốc thành trang chiếu gọn gàng, dễ hiểu với học sinh lứa tuổi này; giữ đủ kiến thức, bỏ chữ thừa.',
  quiz: 'Chỉ soạn 1–2 trang "Câu hỏi củng cố" (4–6 câu hỏi ngắn, có gợi ý đáp án trong ngoặc) dựa trên nội dung bài.',
};
async function aiSlides(s, mode) {
  const subj = subjOf(s), tp = topicOf(s);
  const src = (s.slides || []).map((x) => `# ${x.t}\n${(x.pts || []).map((p) => '- ' + p).join('\n')}`).join('\n\n').slice(0, 15000);
  const prompt = `Bạn là giáo viên Tin học giỏi ở Việt Nam. Soạn bài giảng trình chiếu bằng tiếng Việt.
Môn: ${subj.n}${subj.k ? ` (${subj.k})` : ''}${subj.ic3 ? ' – theo chuẩn Certiport IC3 Digital Literacy GS6 (giáo trình IIG Việt Nam)' : ' – theo chương trình GDPT 2018, sách Tin học bộ Kết nối tri thức với cuộc sống'}.
Quan trọng: bám sát nội dung gốc nếu có (không bỏ ý, không thêm kiến thức ngoài chương trình, không bịa số liệu); dùng đúng thuật ngữ trong sách; mỗi trang một ý lớn, ý nhỏ ngắn gọn như slide giáo viên thật.
${tp ? `Chủ đề: ${tp.n}.\n` : ''}Tên bài: ${s.title}.
Nhiệm vụ: ${MODES[mode]}
Yêu cầu: đúng kiến thức, phù hợp lứa tuổi; ${mode === 'quiz' ? '' : '6–12 trang; trang đầu là "Mục tiêu bài học"; trang cuối là "Củng cố" có 2–4 câu hỏi; '}mỗi trang 2–6 ý ngắn (tối đa ~25 từ/ý), có ví dụ gần gũi với học sinh; được dùng **đậm** cho từ khoá; không dùng markdown khác.
${src.trim() ? `Nội dung gốc:\n"""\n${src}\n"""\n` : ''}Chỉ trả về JSON đúng dạng: {"slides":[{"t":"tiêu đề trang","pts":["ý 1","ý 2"]}]}`;
  const r = await C.T.ai({ key: aiKey(), prompt });
  if (!r.ok) return r;
  try {
    const j = JSON.parse(r.text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
    const slides = (j.slides || j).filter((x) => x && x.t).map((x) => ({ t: String(x.t).slice(0, 200), pts: (Array.isArray(x.pts) ? x.pts : []).map((p) => String(p).slice(0, 400)).filter(Boolean).slice(0, 10) }));
    return slides.length ? { ok: true, slides } : { ok: false, msg: 'AI trả về nội dung trống' };
  } catch { return { ok: false, msg: 'AI trả lời sai định dạng – thử lại' }; }
}
// AI viết lại chữ: giữ lại ảnh của trang cũ (gắn vào trang mới cùng thứ tự)
const keepImgs = (old, neu) => { const imgs = old.filter((x) => x.img).map((x) => x.img); return neu.map((x, i) => (imgs[i - 1] && i > 0 ? { ...x, img: imgs[i - 1] } : x)); };

// ---------------- soạn một bài ----------------
function drawEdit() {
  const s = cur(); if (!s) { view = 'list'; return drawList(); }
  const x = subjOf(s);
  pane().innerHTML = `<div class="wg"><header class="wg-top"><button class="wg-bk" id="bk" title="Về danh sách">←</button>${cover(x, "sm")}<input id="ttl" class="wg-ttl" value="${C.esc(s.title)}" placeholder="Tên bài giảng"><span class="savest ok" id="lsSave">✓ Đã lưu</span>
      ${s.pp ? '' : '<button class="btn ghost" id="ai">✨ AI soạn bài</button>'}<button class="btn ghost" id="show">▶ Trình chiếu</button><button class="btn ${s.published ? 'ghost pubon' : 'qzb'}" id="pub">${s.published ? '✓ Đã xuất bản' : '🚀 Xuất bản'}</button></header>
    <div class="ls-meta"><label>Môn học<select class="field" id="mS"><option value="">— Chọn môn —</option>${subjOptions(s.subject)}</select></label><label>Chủ đề<select class="field" id="mT">${topicOptions(s.subject, s.topic)}</select></label></div>
    <div class="ls-slides" id="sl"></div></div>`;
  const L = C.$('#sl');
  s.slides.forEach((sl, i) => L.appendChild(slideCard(s, sl, i)));
  L.appendChild(h('<button class="wg-addbig" id="add">＋ Thêm trang</button>'));
  C.$('#add').onclick = () => { s.slides.push({ t: 'Trang mới', pts: [] }); save(); drawEdit(); };
  C.$('#bk').onclick = () => { view = 'list'; drawList(); };
  C.$('#ttl').oninput = (e) => { s.title = e.target.value; if (s.slides[0] && s.slides.length === 1) s.slides[0].t = s.title; save(); };
  C.$('#mS').onchange = (e) => { s.subject = e.target.value; s.topic = ''; save(); drawEdit(); };
  C.$('#mT').onchange = (e) => { s.topic = e.target.value; save(); };
  C.$('#show').onclick = () => showLesson(s, lib.base);
  C.$('#pub').onclick = async () => {
    if (!s.published && !SUBJECTS.some((y) => y.id === s.subject)) return C.toast('Hãy chọn môn học trước khi xuất bản', 3500);
    s.published = !s.published; await save(true); drawEdit(); C.toast(s.published ? '🚀 Đã xuất bản – học sinh thấy bài này ở mục Bài giảng' : 'Đã huỷ xuất bản');
  };
  if (C.$('#ai')) C.$('#ai').onclick = () => aiModal(s);
}
function slideCard(s, sl, i) {
  if (sl.pp) { // slide PowerPoint: xem trước + thông tin hiệu ứng
    const el = h(`<div class="card ls-card pp"><div class="ls-no">${i + 1}</div><div class="ls-thw"></div><div class="ls-ed"><b>${C.esc(sl.t)}</b><small class="muted">${sl.pp.steps.length ? `✨ ${sl.pp.steps.length} lần bấm hiệu ứng` : 'Không có hiệu ứng'}${sl.pp.tr ? ` · chuyển trang: ${{ fade: 'mờ dần', push: 'đẩy', cover: 'phủ', wipe: 'quét', zoom: 'phóng to', flip: 'lật' }[sl.pp.tr.t] || sl.pp.tr.t}` : ''}</small><button class="btn sm ghost" data-pv>▶ Xem trang này</button></div>
      <div class="ls-ops"><button title="Lên" data-u>↑</button><button title="Xuống" data-d>↓</button><button title="Xoá trang" data-x>🗑</button></div></div>`);
    el.querySelector('.ls-thw').appendChild(slideThumb(sl, s, lib.base, 240));
    el.querySelector('[data-pv]').onclick = () => showLesson(s, lib.base, { start: i });
    const mv = (k) => { const j = i + k; if (j < 0 || j >= s.slides.length) return; [s.slides[i], s.slides[j]] = [s.slides[j], s.slides[i]]; save(); drawEdit(); };
    el.querySelector('[data-u]').onclick = () => mv(-1); el.querySelector('[data-d]').onclick = () => mv(1);
    el.querySelector('[data-x]').onclick = () => { if (s.slides.length < 2) return C.toast('Bài giảng cần ít nhất một trang'); s.slides.splice(i, 1); save(); drawEdit(); };
    return el;
  }
  if (sl.full && sl.img) { // trang gốc (ảnh nguyên trang)
    const el = h(`<div class="card ls-card full"><div class="ls-no">${i + 1}</div><div class="ls-ed"><img class="ls-full" src="${C.esc(lib.base + sl.img.f)}" alt=""><input class="field ls-t" value="${C.esc(sl.t)}" placeholder="Ghi chú trang (không bắt buộc)"></div><div></div>
      <div class="ls-ops"><button title="Lên" data-u>↑</button><button title="Xuống" data-d>↓</button><button title="Xoá trang" data-x>🗑</button></div></div>`);
    el.querySelector('.ls-t').oninput = (e) => { sl.t = e.target.value; save(); };
    const mv = (k) => { const j = i + k; if (j < 0 || j >= s.slides.length) return; [s.slides[i], s.slides[j]] = [s.slides[j], s.slides[i]]; save(); drawEdit(); };
    el.querySelector('[data-u]').onclick = () => mv(-1); el.querySelector('[data-d]').onclick = () => mv(1);
    el.querySelector('[data-x]').onclick = () => { if (s.slides.length < 2) return C.toast('Bài giảng cần ít nhất một trang'); s.slides.splice(i, 1); save(); drawEdit(); };
    return el;
  }
  const el = h(`<div class="card ls-card"><div class="ls-no">${i + 1}</div><div class="ls-ed"><input class="field ls-t" value="${C.esc(sl.t)}" placeholder="Tiêu đề trang">
    <textarea class="field ls-p" rows="${Math.max(3, (sl.pts || []).length + 1)}" placeholder="Mỗi dòng là một ý">${C.esc((sl.pts || []).join('\n'))}</textarea></div>
    <div class="ls-img">${sl.img ? `<img src="${C.esc(lib.base + sl.img.f)}" alt=""><button class="btn sm ghost" data-ri>Bỏ ảnh</button>` : '<button class="btn sm ghost" data-ai>🖼 Thêm ảnh</button>'}</div>
    <div class="ls-ops"><button title="Lên" data-u>↑</button><button title="Xuống" data-d>↓</button><button title="Xoá trang" data-x>🗑</button></div></div>`);
  el.querySelector('.ls-t').oninput = (e) => { sl.t = e.target.value; save(); };
  el.querySelector('.ls-p').oninput = (e) => { sl.pts = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); save(); };
  const mv = (k) => { const j = i + k; if (j < 0 || j >= s.slides.length) return; [s.slides[i], s.slides[j]] = [s.slides[j], s.slides[i]]; save(); drawEdit(); };
  el.querySelector('[data-u]').onclick = () => mv(-1); el.querySelector('[data-d]').onclick = () => mv(1);
  el.querySelector('[data-x]').onclick = () => { if (s.slides.length < 2) return C.toast('Bài giảng cần ít nhất một trang'); s.slides.splice(i, 1); save(); drawEdit(); };
  const ri = el.querySelector('[data-ri]'); if (ri) ri.onclick = () => { delete sl.img; save(); drawEdit(); };
  const ai = el.querySelector('[data-ai]'); if (ai) ai.onclick = () => { const f = h('<input type="file" accept="image/*">'); f.onchange = () => { const r = new FileReader(); r.onload = async () => { const m = await C.T.mediaFromUrl(r.result); if (!m.ok) return C.toast('⚠️ ' + m.msg); sl.img = { f: m.f, k: m.k }; save(); drawEdit(); }; r.readAsDataURL(f.files[0]); }; f.click(); };
  return el;
}
function aiModal(s) {
  if (!aiKey()) return C.toast('Chưa có khoá AI – vào Cài đặt › AI soạn bài giảng để dán khoá Gemini (miễn phí).', 5000);
  const d = h(`<div class="ic3-modal"><div class="card qz-form"><h3>✨ AI soạn bài giảng</h3>
    <label class="chk"><input type="radio" name="m" value="make" checked> Soạn đầy đủ bài (dựa trên tên bài và nội dung đang có)</label>
    <label class="chk"><input type="radio" name="m" value="tidy"> Viết lại gọn, dễ hiểu hơn cho học sinh</label>
    <label class="chk"><input type="radio" name="m" value="quiz"> Thêm trang câu hỏi củng cố cuối bài</label>
    <p class="muted" style="font-size:13px">Hai lựa chọn đầu sẽ thay chữ của các trang hiện có (ảnh được giữ lại). AI có thể sai – thầy cô đọc lại trước khi xuất bản.</p>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><span class="muted" id="aP" style="flex:1;align-self:center"></span><button class="btn ghost" data-c>Huỷ</button><button class="btn qzb" data-ok>Bắt đầu</button></div></div></div>`);
  document.body.appendChild(d);
  d.querySelector('[data-c]').onclick = () => d.remove();
  d.querySelector('[data-ok]').onclick = async () => {
    const mode = d.querySelector('[name=m]:checked').value; d.querySelectorAll('button').forEach((b) => (b.disabled = true)); d.querySelector('#aP').textContent = 'AI đang soạn… (10–30 giây)';
    const r = await aiSlides(s, mode); d.remove();
    if (!r.ok) return C.toast('⚠️ ' + r.msg, 5000);
    s.slides = mode === 'quiz' ? [...s.slides, ...r.slides] : keepImgs(s.slides, r.slides); await save(true); drawEdit(); C.toast('✨ Xong! Đọc lại và sửa nếu cần.');
  };
}
