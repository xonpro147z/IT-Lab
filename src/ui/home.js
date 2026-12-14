// Trang chủ: hồ sơ em đang đăng nhập (cấp, XP, chuỗi ngày), nhiệm vụ hôm nay, bài thầy cô giao, "tiếp tục" phòng đang học dở, bản đồ kỹ năng.
// Chỉ đọc dữ liệu đã có (hồ sơ IC3, THLXP, đề từ máy thầy cô) – không tạo dữ liệu mới ngoài 'thl.last' (phòng mở gần nhất).
import { levelInfo } from '../ic3/levels.js';
import { appIcon } from './appicons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const api = window.desktop && window.desktop.ic3;
const localDay = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const ring = (p, col, w = 9) => { const C = 2 * Math.PI * 42; return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#e6e1d3" stroke-width="${w}"/><circle cx="50" cy="50" r="42" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="${Math.max(0, Math.min(1, p)) * C} ${C}"/></svg>`; };
const hour = new Date().getHours(), greet = hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

// ---- hồ sơ ----
const key = (() => { try { return sessionStorage.getItem('thl.ic3.me'); } catch { return null; } })();
const me = key ? get('thl.ic3.profiles', {})[key] : null;
function drawMe() {
  const box = $('meBox');
  if (!me) {
    const n = (window.Progress && Progress.student()) || '';
    box.innerHTML = `<span class="lb">HỒ SƠ · HÔM NAY</span><p class="hello">${greet}${n ? ', ' + esc(n) : ''} 👋</p><h1>Sẵn sàng <mark>học</mark> chưa?</h1>
      <p class="login">Đăng nhập trên <b>IT Island</b> bằng tài khoản thầy cô cấp để lưu cấp độ, XP và nhận nhiệm vụ hằng ngày – làm bài ở mọi phòng đều được cộng XP.</p>
      <div class="chips"><a class="bb" data-nav="ic3/world/world.html">ĐĂNG NHẬP TRÊN ĐẢO ›</a></div>`;
    return;
  }
  const L = levelInfo(me.xp || 0), first = String(me.name || '').trim().split(/\s+/).pop();
  if (window.Progress && Progress.student() !== me.name) Progress.setStudent(me.name); // các phòng ghi tên đúng em đang đăng nhập
  box.innerHTML = `<span class="lb">HỒ SƠ · LỚP ${esc(me.class || '')}${me.school ? ' · ' + esc(me.school).toUpperCase() : ''}</span>
    <p class="hello">${greet} 👋</p><h1>${esc(first)}</h1>
    <div class="lvrow"><div class="ring">${ring(L.cur / L.need, '#2346ff')}<div><span><small>CẤP</small><b>${L.lv}</b></span></div></div>
      <div class="t"><span>${esc(L.title)}</span><div class="xbar"><i style="width:${(L.cur / L.need) * 100}%"></i></div><small>${L.max ? 'Đã đạt cấp cao nhất!' : `${L.cur}/${L.need} XP tới cấp ${L.lv + 1}`}</small></div></div>
    <div class="chips"><span>⭐ ${me.xp || 0} XP</span><span>🔥 ${me.streak || 0} ngày</span><span>✔ ${(me.st && me.st.answered) || 0} câu</span></div>`;
  const hd = $('studentName'); if (hd) { const c = document.createElement('span'); c.className = 'mechip'; c.innerHTML = `👤 ${esc(me.name)} · <b>Cấp ${L.lv}</b>`; hd.replaceWith(c); }
}

// ---- nhiệm vụ hôm nay (trên dải Vào đảo) ----
function drawQuests() {
  const st = me && window.THLXP && THLXP.state && THLXP.state(); if (!st || !st.quests) return;
  const done = st.quests.filter((q) => q.done).length, n = st.quests.length;
  $('qSum').innerHTML = `🎯 Nhiệm vụ hôm nay: <b>${done}/${n}</b>${done < n ? ` · còn ${n - done} việc, xong hết +${THLXP.BONUS} XP` : ' · 🎁 đã xong hết!'}<u><i style="width:${(done / n) * 100}%"></i></u>`;
}

// ---- việc của em: bài thầy cô giao (có hạn lên đầu) + tiếp tục phòng đang học ----
async function drawTodo() {
  const box = $('todoBox'), rows = [], today = localDay(), best = (me && me.best) || {};
  let sets = [];
  if (api && api.sets) try { sets = ((await Promise.race([api.sets(), new Promise((r) => setTimeout(() => r({ sets: [] }), 5000))])).sets || []).filter((s) => s.kind !== 'lesson'); } catch {}
  drawNotices(sets.filter((s) => s.kind === 'notice')); sets = sets.filter((s) => s.kind !== 'notice');
  const off = sets.filter((s) => s.kind === 'office'); if (api && api.sets) try { localStorage.setItem('thl.office.asg', JSON.stringify(off)); } catch {}
  const prog = get('thl.progress', {}), ofDone = (s) => [...(s.office || []), ...(s.officeCustom || []).map((d) => ({ app: d.app, id: 'c_' + String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 24) }))].every((x) => { const r = (prog[x.app] || {})[x.id]; return r && r.score === r.max; });
  const undone = (s) => (s.kind === 'office' ? !ofDone(s) : !(('T-' + s.id) in best));
  TODO = sets.filter(undone);
  sets.sort((a, b) => (+(!!b.due && undone(b)) - +(!!a.due && undone(a))) || (a.due && b.due ? a.due.localeCompare(b.due) : 0) || (b.updated || 0) - (a.updated || 0));
  for (const s of sets.filter(undone).slice(0, 3)) {
    const d = s.due ? Math.round((new Date(s.due) - new Date(today)) / 864e5) : null;
    const tag = d === null ? '<em>MỚI</em>' : d < 0 ? '<em class="late">QUÁ HẠN</em>' : `<em class="${d <= 2 ? 'soon' : ''}">⏰ ${d === 0 ? 'HÔM NAY' : d === 1 ? 'NGÀY MAI' : s.due.split('-').reverse().slice(0, 2).join('/')}</em>`;
    rows.push(s.kind === 'office' ? `<a class="todo-i" data-nav="office/practice.html#giao"><i>💼</i><span><b>${esc(s.title)}</b><small>Dự án Office thầy cô giao · ${(s.office || []).length + (s.officeCustom || []).length} dự án</small></span>${tag}</a>`
      : `<a class="todo-i" data-nav="ic3/ic3.html"><i>📝</i><span><b>${esc(s.title)}</b><small>Bài thầy cô giao · ${(s.qs || []).length} câu</small></span>${tag}</a>`);
  }
  const last = get('thl.last', null);
  if (last && last.href && Date.now() - last.at < 30 * 864e5) rows.push(`<a class="todo-i" data-nav="${esc(last.href)}"><i>↩︎</i><span><b>${esc(last.title)}</b><small>Học tiếp phòng mở gần nhất</small></span><em class="go">TIẾP TỤC ›</em></a>`);
  if (!rows.length) rows.push(`<p class="empty">Chưa có bài thầy cô giao. Chọn một phòng ở <b>Bản đồ kỹ năng</b> bên dưới để bắt đầu nhé!</p>`);
  box.innerHTML = `<span class="lb">VIỆC CỦA EM</span>${rows.join('')}`;
  drawPlan();
}
let TODO = [];

// ---- thông báo thầy cô ghim (đề loại 'notice' – đi cùng đường giao đề LAN/Internet) ----
function drawNotices(L) {
  const hid = get('thl.notice.hide', {}), today = localDay();
  const show = L.filter((n) => n.notice && !hid[n.id + ':' + (n.updated || 0)] && (!n.due || n.due >= today)).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 3);
  $('noticeBox').innerHTML = show.map((n) => `<div class="notice"><i>📌</i><div><b>${esc(n.title)}</b><p>${esc(n.notice)}</p><small>${esc(n.byName || 'Thầy cô')}${n.updated ? ' · ' + new Date(n.updated).toLocaleDateString('vi-VN') : ''}</small></div><button data-hide="${esc(n.id + ':' + (n.updated || 0))}" title="Đã đọc">✕</button></div>`).join('');
  $('noticeBox').querySelectorAll('[data-hide]').forEach((b) => (b.onclick = () => { const h = get('thl.notice.hide', {}); h[b.dataset.hide] = 1; localStorage.setItem('thl.notice.hide', JSON.stringify(h)); b.closest('.notice').remove(); }));
}

// ---- một việc nên làm nhất hôm nay: bài sắp hết hạn → nhiệm vụ còn thiếu → khu kỹ năng yếu nhất ----
function drawPlan() {
  const box = $('planBox'), today = localDay(); let p = null;
  const due = TODO.filter((s) => s.due).sort((a, b) => a.due.localeCompare(b.due))[0] || TODO[0];
  if (due) { const d = due.due ? Math.round((new Date(due.due) - new Date(today)) / 864e5) : null; p = { ic: due.kind === 'office' ? '💼' : '📝', t: due.title, why: d === null ? 'Bài thầy cô mới giao' : d < 0 ? 'Bài đã quá hạn – làm ngay nhé!' : d === 0 ? 'Hết hạn HÔM NAY' : `Còn ${d} ngày là hết hạn`, nav: due.kind === 'office' ? 'office/practice.html#giao' : 'ic3/ic3.html', hot: d !== null && d <= 1 }; }
  const st = !p && me && window.THLXP && THLXP.state && THLXP.state();
  const q = st && st.quests && st.quests.find((x) => !x.done && x.go && THLXP.link(x.go, 0));
  if (!p && q) p = { ic: q.ic || '🎯', t: q.t, why: `Nhiệm vụ hôm nay (${q.have}/${q.need}) · +${q.xp} XP`, nav: THLXP.link(q.go, 0) };
  if (!p) { const P = window.HOMEP || {}, Z = [['Phần cứng & mạng', 'pcbuild/pcbuild.html', ['Pc', 'Net', 'Q']], ['Lập trình', 'space/space.html', ['Space', 'Scratch']], ['An toàn số', 'safety/safety.html', ['Safe']], ['Văn phòng', 'office/practice.html#word', ['W', 'X', 'P']]];
    const r = Z.map(([n, nav, ids]) => { let d = 0, t = 0; for (const id of ids) if (P[id]) { d += Math.min(P[id][0], P[id][1]); t += P[id][1]; } return [n, nav, t ? d / t : 1]; }).sort((a, b) => a[2] - b[2])[0];
    p = { ic: '🧭', t: `Khu ${r[0]}`, why: `Khu em làm ít nhất (${Math.round(r[2] * 100)}%) – thử thêm một bài nhé`, nav: r[1] }; }
  box.innerHTML = `<span class="lb">HÔM NAY EM NÊN LÀM</span><a class="plan-i ${p.hot ? 'hot' : ''}" data-nav="${esc(p.nav)}"><i>${p.ic}</i><span><b>${esc(p.t)}</b><small>${esc(p.why)}</small></span><em>LÀM NGAY ›</em></a>`;
}

// ---- chuỗi 7 ngày: ngày nào có XP thì tô màu ----
function drawWeek() {
  const box = $('weekBox'), H = (window.THLXP && THLXP.days && THLXP.days()) || {}, DN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const key = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { n: DN[d.getDay()], x: H[key(d)] || 0, today: i === 6 }; });
  const streak = (() => { let n = 0; for (let i = 6; i >= 0; i--) { if (days[i].x) n++; else if (!days[i].today) break; } return n; })();
  box.innerHTML = `<span class="lb">CHUỖI 7 NGÀY</span><div class="wk">${days.map((d) => `<div class="${d.x ? 'on' : ''} ${d.today ? 'td' : ''}"><i>${d.x ? '🔥' : '·'}</i><b>${d.n}</b><small>${d.x ? d.x + ' XP' : ''}</small></div>`).join('')}</div>
    <p class="wkt">${me ? (streak ? `Em đã học <b>${streak} ngày liền</b>${days[6].x ? '' : ' – học hôm nay để giữ chuỗi!'}` : 'Hôm nay làm một bài bất kì để bắt đầu chuỗi 🔥') : 'Đăng nhập trên đảo để lưu chuỗi ngày học.'}</p>`;
}

// ---- lộ trình Office: huy hiệu Đồng/Bạc/Vàng + điểm thi thử MOS cao nhất ----
function drawOffice() {
  const b = (me && me.badges) || {}, mos = get('thl.office.mos', []), A = [['word', 'Word', 'office/practice.html#word'], ['excel', 'Excel', 'office/practice.html#excel'], ['ppt', 'PowerPoint', 'office/practice.html#powerpoint']];
  const tier = (a) => (b[`off-${a}-3`] ? 3 : b[`off-${a}-2`] ? 2 : b[`off-${a}-1`] ? 1 : 0);
  $('offBox').innerHTML = `<span class="lb">LỘ TRÌNH OFFICE</span>${A.map(([a, n, nav]) => { const t = tier(a), best = Math.max(0, ...mos.filter((x) => x.app === a).map((x) => x.score));
    return `<a class="offr" data-nav="${nav}">${appIcon(a, 30)}<span><b>${n}</b><small>${['Chưa có huy hiệu', '🥉 Đồng', '🥈 Bạc', '🥇 Vàng'][t]}</small></span><span class="md">${[1, 2, 3].map((k) => `<i class="${k <= t ? 'on' : ''}">${['🥉', '🥈', '🥇'][k - 1]}</i>`).join('')}</span><em>${best ? `MOS ${best}` : 'MOS —'}</em></a>`; }).join('')}`;
}
drawWeek(); drawOffice();

// ---- bản đồ kỹ năng: 6 khu, vòng % lấy từ tiến độ các phòng (index.html ghi vào window.HOMEP) ----
function drawSkills() {
  const P = window.HOMEP || {}, sum = (...ids) => { let d = 0, t = 0; for (const id of ids) if (P[id]) { d += Math.min(P[id][0], P[id][1]); t += P[id][1]; } return t ? d / t : null; };
  const S = [
    ['s1', '--yellow', '#ffd400', '01 · PHẦN CỨNG & MẠNG', 'Lắp máy, khám phá, mạng', sum('Pc', 'Net', 'Q')],
    ['s2', '--blue', '#2346ff', '02 · LẬP TRÌNH', 'Space code, Scratch', sum('Space', 'Scratch')],
    ['s3', '--green', '#19a55a', '03 · KỸ NĂNG', 'Phím tắt, luyện gõ', null],
    ['s4', '--pink', '#e0287d', '04 · KIẾN THỨC & AN TOÀN', 'Bách khoa, IC3, an toàn số', sum('Safe')],
    ['s5', '--orange', '#ff7a1a', '05 · VĂN PHÒNG', 'Word, Excel, PowerPoint', sum('W', 'X', 'P')],
    ['s6', '--green', '#19a55a', '06 · HƯỚNG NGHIỆP', 'Nghề IT, trắc nghiệm sở thích', null],
  ];
  $('skills').innerHTML = S.map(([id, v, col, lb, d, p]) => `<a class="sk" href="#${id}" style="--sc:var(${v})"><span class="lb">${lb.split(' · ')[0]}</span><h3>${lb.split(' · ')[1]}</h3><p>${d}</p><span class="pr">${ring(p || 0, col, 12)}<b>${p === null ? '—' : Math.round(p * 100) + '%'}</b></span></a>`).join('');
}

// nhớ phòng vừa mở để hiện "Tiếp tục"
document.addEventListener('click', (e) => {
  const a = e.target.closest('.card[data-nav]'); if (!a) return;
  const t = a.querySelector('h3'); try { localStorage.setItem('thl.last', JSON.stringify({ href: a.dataset.nav, title: t ? t.textContent : 'Phòng học', at: Date.now() })); } catch {}
}, true);

drawMe(); drawQuests(); drawSkills(); drawTodo();

// ---- biểu tượng ứng dụng + "mồi tò mò" trên từng thẻ phòng ----
function decorateCards() {
  const sp = get('thl.space', { done: {} }), b = (me && me.badges) || {};
  const medal = (a) => (b[`off-${a}-3`] ? '🥇 Em đã đạt Vàng' : b[`off-${a}-2`] ? '🥈 Bạc – còn 1 bậc lên Vàng' : b[`off-${a}-1`] ? '🥉 Đồng – thử lên Bạc nhé' : '');
  const tbw = Math.max(0, ...Object.values(get('thl.type.pb', {})).map((x) => (x && x.wpm) || 0));
  const M = [
    ['pcbuild/pcbuild.html#teardown', 'teardown', '🔧 Kéo từng linh kiện ra xem bên trong máy'],
    ['pcbuild/pcbuild.html', 'pcbuild', '⏱ Thử lắp đủ một bộ máy dưới 3 phút'],
    ['explore/', 'explore', '🔍 USB-C, HDMI, DisplayPort khác nhau ra sao?'],
    ['network/', 'network', '📡 Nhìn tận mắt gói tin chạy qua router'],
    ['space/space.html#/play', 'python', '🐢 Vẽ hoa, vẽ sao bằng chú rùa turtle'],
    ['space/', ['python', 'web', 'cpp'], (sp.done && Object.keys(sp.done).length) ? `✅ Đã giải ${Object.keys(sp.done).length} thử thách – giải tiếp nào!` : '🚀 Bài đầu tiên chỉ cần 1 dòng code'],
    ['scratch/', 'scratch', '🤖 Bấm Kiểm tra – máy tự chạy và chấm'],
    ['keys/', 'keys', '⚡ Mẹo: Ctrl+Shift+T mở lại tab vừa lỡ đóng'],
    ['typing/', 'typing', tbw ? `🐱 Kỷ lục của em: ${tbw} WPM` : '🐱 Chú mèo gõ phím cùng em'],
    ['wiki/', 'wiki', '📚 Vì sao máy tính dùng số 0 và 1?'],
    ['ic3/world/', 'island', '🦋 Cấp 40 mở khoá Cánh Vũ Trụ'],
    ['safety/', 'safety', '🕵️ Em có nhận ra thư lừa đảo không?'],
    ['office/index.html', 'office', '💼 Word, Excel, PowerPoint ngay trong máy'],
    ['office/practice.html#word', 'word', medal('word') || '✉️ Làm giấy khen bằng Trộn thư'],
    ['office/practice.html#excel', 'excel', medal('excel') || '📊 XLOOKUP, SUMIF và biểu đồ'],
    ['office/practice.html#powerpoint', 'ppt', medal('ppt') || '🏆 Thi thử MOS 50 phút'],
    ['career/career.html#map', 'career', '🧭 14 nghề IT – một ngày làm việc ra sao?'],
    ['career/career.html#quiz', 'quiz', '🎯 12 câu hỏi tìm nghề hợp với em'],
    ['career/career.html#me', 'profile', '🏅 Mọi huy hiệu của em ở một chỗ'],
  ];
  document.querySelectorAll('.card[data-nav]').forEach((c) => {
    if (c.querySelector('.apic')) return;
    const m = M.find(([k]) => c.dataset.nav.startsWith(k)); if (!m) return;
    const ids = Array.isArray(m[1]) ? m[1] : [m[1]];
    c.insertAdjacentHTML('afterbegin', `<i class="apic ${ids.length > 1 ? 'multi' : ''}">${ids.map((i) => appIcon(i, ids.length > 1 ? 30 : 42)).join('')}</i>`);
    const ft = c.querySelector('.ft'); if (ft) ft.insertAdjacentHTML('beforebegin', `<em class="hook">${esc(m[2])}</em>`);
  });
}
decorateCards();
