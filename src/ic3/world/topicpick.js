// 📚 Chọn chủ đề cho Đấu trường (học sinh): Gợi ý → Nhóm nội dung / Khối lớp → thẻ chủ đề.
// Nguồn: đề thầy cô đã giao (có môn/chủ đề/khối) + ngân hàng IC3 có sẵn chia theo 7 chủ đề + ôn câu đã làm sai.
import L1 from '../bank-l1.js';
import L2 from '../bank-l2.js';
import { SUBJECTS } from '../subjects.js';

// nhóm nội dung (thứ tự hiện); kw: từ khoá tìm trong tên đề, tp: chủ đề IC3 (d1–d7) / Tin học 2018 (A–G)
export const GROUPS = [
  { id: 'coban', ic: '💻', n: 'Tin học cơ bản', d: 'Máy tính, phần cứng, phần mềm', tp: ['d1', 'A'], kw: /máy tính|phần cứng|phần mềm|cơ bản/ },
  { id: 'office', ic: '📝', n: 'Word · Excel · PowerPoint', d: 'Soạn thảo, bảng tính, trình chiếu', tp: ['d4', 'E'], kw: /word|excel|powerpoint|soạn thảo|bảng tính|trình chiếu|văn bản/ },
  { id: 'os', ic: '🗂️', n: 'Hệ điều hành & thao tác', d: 'Tệp, thư mục, tìm kiếm thông tin', tp: ['d3', 'C'], kw: /windows|hệ điều hành|thư mục|tệp|lưu trữ/ },
  { id: 'net', ic: '🌐', n: 'Internet & giao tiếp', d: 'Email, mạng, làm việc nhóm', tp: ['d5', 'd6', 'B'], kw: /internet|email|thư điện tử|mạng|cộng tác|truyền thông/ },
  { id: 'safe', ic: '🛡️', n: 'An toàn số & công dân số', d: 'Bảo mật, ứng xử trên mạng', tp: ['d2', 'd7', 'D'], kw: /an toàn|bảo mật|công dân số|đạo đức|lừa đảo|mật khẩu/ },
  { id: 'pc', ic: '🔧', n: 'Lắp ráp máy tính', d: 'Linh kiện, lắp đặt', tp: [], kw: /lắp ráp|linh kiện|mainboard|cpu|ram\b/ },
  { id: 'typing', ic: '⌨️', n: 'Luyện gõ bàn phím', d: 'Bàn phím, phím tắt', tp: [], kw: /gõ phím|bàn phím|phím tắt|gõ 10 ngón/ },
  { id: 'code', ic: '🧩', n: 'Lập trình', d: 'Thuật toán, Scratch, Python', tp: ['F'], kw: /lập trình|scratch|python|thuật toán|c\+\+/ },
  { id: 'mix', ic: '🎯', n: 'Ôn tập tổng hợp', d: 'Trộn nhiều chủ đề', tp: [], kw: /ôn tập|tổng hợp|kiểm tra|đề thi/ },
];
const IC3N = { d1: 'Kiến thức cơ bản về công nghệ', d2: 'Công dân số', d3: 'Quản lí thông tin', d4: 'Sáng tạo nội dung', d5: 'Truyền thông', d6: 'Cộng tác', d7: 'An toàn và bảo mật' };
const LV = ['Dễ', 'Trung bình', 'Khó'];
export const gradeOf = (cls) => { const m = String(cls || '').match(/^\D*(\d{1,2})/); const g = m ? +m[1] : 0; return g >= 1 && g <= 12 ? g : 0; };
const KW_ORDER = ['pc', 'typing', 'code', 'office', 'os', 'net', 'safe', 'coban', 'mix'].map((id) => GROUPS.find((g) => g.id === id)); // nhóm hẹp trước: "Lắp ráp máy tính" không rơi vào "Tin học cơ bản"
const groupOf = (topic, text) => { const t = String(text || '').toLowerCase(); return (KW_ORDER.find((g) => g.kw.test(t)) || GROUPS.find((g) => topic && g.tp.includes(topic)) || GROUPS.find((g) => g.id === 'mix')).id; };

// danh sách nguồn câu hỏi (id ổn định để bạn vào phòng tìm lại được cùng nguồn)
export function buildSources(teacherSets, poolFrom, me) {
  const S = [];
  for (const st of teacherSets || []) {
    const pool = poolFrom(st.qs); if (pool.length < 4) continue;
    const sub = SUBJECTS.find((x) => x.id === st.subject), g = sub ? gradeOf(sub.k) : gradeOf(st.grade), tp = sub && sub.topics.find((t) => t.id === st.topic);
    S.push({ id: 'set:' + st.id, name: st.title, desc: [sub && sub.n, tp && tp.n].filter(Boolean).join(' · ') || st.desc || 'Đề của thầy cô', pool, g: g ? [g] : [], lv: sub && sub.id.startsWith('spark') ? 0 : 1, grp: groupOf(st.topic, st.title + ' ' + (tp ? tp.n : '')), teacher: true, at: st.updated || st.at || 0 });
  }
  for (const d of Object.keys(IC3N)) { // ngân hàng IC3 tự soạn: mỗi chủ đề gộp Level 1 + 2
    const pool = poolFrom([...L1, ...L2].filter((q) => q.d === +d.slice(1)));
    if (pool.length >= 4) S.push({ id: 'ic3:' + d, name: IC3N[d], desc: 'Ngân hàng IC3 GS6 · Level 1 + 2', pool, g: [6, 7], lv: 1, grp: groupOf(d, '') });
  }
  S.push({ id: 'l1', name: 'IC3 GS6 Level 1 – tổng hợp', desc: 'Cả 7 chủ đề, mức cơ bản', pool: poolFrom(L1), g: [6], lv: 0, grp: 'mix' });
  S.push({ id: 'l2', name: 'IC3 GS6 Level 2 – tổng hợp', desc: 'Cả 7 chủ đề, mức nâng cao hơn', pool: poolFrom(L2), g: [7], lv: 1, grp: 'mix' });
  S.push({ id: 'all', name: 'Trộn cả 2 Level', desc: 'Thử thách: câu hỏi ngẫu nhiên Level 1 + 2', pool: poolFrom([...L1, ...L2]), g: [6, 7, 8, 9], lv: 2, grp: 'mix' });
  const wrongIds = new Set(Object.keys((me && me.wrong) || {}));
  if (wrongIds.size) { // câu đã sai ở phần Ôn luyện (sổ tay câu sai)
    const pool = poolFrom([...L1, ...L2, ...(teacherSets || []).flatMap((s) => s.qs || [])].filter((q) => q && wrongIds.has(q.id)));
    if (pool.length >= 4) S.push({ id: 'wrong', name: 'Ôn lại câu em làm sai', desc: 'Lấy từ sổ tay câu sai của em', pool, g: [], lv: 1, grp: 'mix', wrong: true });
  }
  return S;
}

const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
export const markPlayed = (id) => store.set('thl.arena.recent', [id, ...store.get('thl.arena.recent', []).filter((x) => x !== id)].slice(0, 6));

// gợi ý: đúng khối → đề thầy cô mới nhất → ôn câu sai → chơi gần đây; tối đa 4
export function suggest(S, grade, recent = []) {
  const out = [], add = (s, why) => { if (s && !out.some((o) => o.s === s) && out.length < 4) out.push({ s, why }); };
  add(S.find((s) => s.wrong), 'Ôn từ câu em làm sai');
  S.filter((s) => s.teacher && (!grade || !s.g.length || s.g.includes(grade))).sort((a, b) => b.at - a.at).slice(0, 2).forEach((s) => add(s, grade ? `Thầy cô giao · hợp Khối ${grade}` : 'Thầy cô vừa giao'));
  recent.map((id) => S.find((s) => s.id === id)).forEach((s) => add(s, 'Chơi gần đây'));
  S.filter((s) => grade && s.g.includes(grade) && !s.teacher).sort((a, b) => a.lv - b.lv).forEach((s) => add(s, `Phù hợp Khối ${grade}`));
  S.filter((s) => !s.wrong).forEach((s) => add(s, 'Bắt đầu từ đây'));
  return out;
}

export function openTopicPicker({ modal, esc, sources: S, me, title, onPick, onBack }) {
  const grade = gradeOf(me && me.class), PAGE = 6;
  let view = { grp: '', g: 0, lv: -1, q: '', n: PAGE };
  const fav = () => store.get('thl.arena.fav', []), recent = () => store.get('thl.arena.recent', []);
  const card = (s, why) => `<div class="tp-card" data-id="${esc(s.id)}"><div class="tp-top"><i>${(GROUPS.find((g) => g.id === s.grp) || GROUPS[8]).ic}</i><button class="tp-fav ${fav().includes(s.id) ? 'on' : ''}" data-fav="${esc(s.id)}" title="Yêu thích" aria-label="Yêu thích">★</button></div>
    ${why ? `<em class="tp-why">${esc(why)}</em>` : ''}<b>${esc(s.name)}</b><small>${esc(s.desc)}</small>
    <div class="tp-meta"><span class="lv${s.lv}">${LV[s.lv]}</span>${s.g.length ? `<span>Khối ${s.g.length > 2 ? s.g[0] + '–' + s.g[s.g.length - 1] : s.g.join(', ')}</span>` : ''}<span>${s.pool.length} câu · ~${Math.max(2, Math.round(Math.min(s.pool.length, 12) * 15 / 60))} phút</span></div>
    <button class="btn tp-go" data-play="${esc(s.id)}">▶ Chơi ngay</button></div>`;
  const filt = () => S.filter((s) => (!view.grp || s.grp === view.grp) && (!view.g || s.g.includes(view.g)) && (view.lv < 0 || s.lv === view.lv) && (!view.q || (s.name + ' ' + s.desc).toLowerCase().includes(view.q.toLowerCase())));
  const grades = [...new Set(S.flatMap((s) => s.g))].sort((a, b) => a - b);
  function draw() {
    const home = !view.grp && !view.g && !view.q, L = filt(), favs = fav().map((id) => S.find((s) => s.id === id)).filter(Boolean);
    const body = home
      ? `<h3 class="tp-h">✨ Gợi ý cho em${grade ? ` <small>– lớp ${esc(me.class)} (Khối ${grade})</small>` : ''}</h3><div class="tp-grid">${suggest(S, grade, recent()).map((x) => card(x.s, x.why)).join('')}</div>
        ${favs.length ? `<h3 class="tp-h">★ Yêu thích</h3><div class="tp-grid">${favs.slice(0, 3).map((s) => card(s)).join('')}</div>` : ''}
        <h3 class="tp-h">📂 Chọn theo nội dung</h3><div class="tp-groups">${GROUPS.map((g) => { const n = S.filter((s) => s.grp === g.id).length; return n ? `<button data-grp="${g.id}"><i>${g.ic}</i><b>${g.n}</b><small>${g.d}</small><em>${n} chủ đề</em></button>` : ''; }).join('')}</div>
        ${grades.length ? `<h3 class="tp-h">🎒 Chọn theo khối lớp</h3><div class="tp-grades">${grades.map((g) => `<button data-g="${g}" class="${g === grade ? 'me' : ''}">Khối ${g}${g === grade ? '<small>lớp em</small>' : ''}</button>`).join('')}</div>` : ''}`
      : `<div class="tp-bar"><button class="btn ghost sm" data-home>‹ Tất cả nhóm</button><b>${esc(view.q ? `Kết quả cho “${view.q}”` : view.grp ? GROUPS.find((g) => g.id === view.grp).n : 'Khối ' + view.g)}</b></div>
        <div class="tp-filters">${grades.length ? `<select class="field" data-fg><option value="0">Mọi khối</option>${grades.map((g) => `<option value="${g}" ${view.g === g ? 'selected' : ''}>Khối ${g}</option>`).join('')}</select>` : ''}
          <div class="tp-chips">${[-1, 0, 1, 2].map((l) => `<button data-lv="${l}" class="${view.lv === l ? 'on' : ''}">${l < 0 ? 'Mọi mức' : LV[l]}</button>`).join('')}</div></div>
        ${L.length ? `<div class="tp-grid">${L.slice(0, view.n).map((s) => card(s)).join('')}</div>${L.length > view.n ? `<button class="btn ghost tp-more" data-more>Xem thêm ${L.length - view.n} chủ đề</button>` : ''}` : '<p class="muted tp-empty">Không có chủ đề nào khớp. Thử bỏ bớt bộ lọc nhé.</p>'}`;
    const box = modal(`<div class="tp-head"><h2>${esc(title)}</h2><input class="field tp-q" placeholder="🔎 Tìm chủ đề, vd: Excel, mật khẩu…" value="${esc(view.q)}"></div><div class="tp-body">${body}</div>
      <div class="foot"><button class="btn ghost" data-back>‹ Quay lại Đấu trường</button></div>`, 'dlg wide tp');
    const $$ = (s, f) => box.querySelectorAll(s).forEach(f);
    const q = box.querySelector('.tp-q'); let tm = 0;
    q.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { view = { ...view, q: q.value.trim(), n: PAGE }; draw(); const n = box.ownerDocument.querySelector('.tp-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
    box.querySelector('[data-back]').onclick = onBack;
    $$('[data-home]', (b) => (b.onclick = () => { view = { grp: '', g: 0, lv: -1, q: '', n: PAGE }; draw(); }));
    $$('[data-grp]', (b) => (b.onclick = () => { view = { ...view, grp: b.dataset.grp, n: PAGE }; draw(); }));
    $$('[data-g]', (b) => (b.onclick = () => { view = { ...view, g: +b.dataset.g, n: PAGE }; draw(); }));
    $$('[data-fg]', (s) => (s.onchange = () => { view = { ...view, g: +s.value, n: PAGE }; draw(); }));
    $$('[data-lv]', (b) => (b.onclick = () => { view = { ...view, lv: +b.dataset.lv, n: PAGE }; draw(); }));
    $$('[data-more]', (b) => (b.onclick = () => { view = { ...view, n: view.n + PAGE }; draw(); }));
    $$('[data-fav]', (b) => (b.onclick = (e) => { e.stopPropagation(); const f = fav(), id = b.dataset.fav; store.set('thl.arena.fav', f.includes(id) ? f.filter((x) => x !== id) : [id, ...f]); draw(); }));
    $$("[data-play]", (b) => (b.onclick = () => { const s = S.find((x) => x.id === b.dataset.play); markPlayed(s.id); onPick(s); }));
  }
  draw();
}
