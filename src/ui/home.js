// Trang Khám phá của học sinh: bầu trời có Rùa Đồng cõng đảo (sáng/chiều/tối theo giờ thật), chuỗi 7 đèn lồng, việc hôm nay, 19 phòng học (lọc, tìm), lộ trình Office, mô hình 3D.
// Chỉ đọc dữ liệu đã có (hồ sơ IC3, THLXP, tiến độ các phòng, đề từ máy thầy cô) – không tạo dữ liệu mới ngoài 'thl.last' (phòng mở gần nhất).
import { levelInfo } from '../ic3/levels.js';
import { platesOf, plateNeed, PLATES } from '../ic3/world/turtle.js';
import { appIcon } from './appicons.js';
import { push } from './bag.js';
import { byteSVG } from '../ic3/learn/byte.js';
import { BADGES } from '../ic3/badges.js';

const $ = (id) => document.getElementById(id), { DS } = window; // Progress: biến toàn cục của common.js
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const ic = (n, s = 20) => `<span class="ds-ic">${DS.icon(n, s)}</span>`;
const nav = (h) => `data-nav="${esc(h)}" href="${esc(h)}"`;
const bar = (p, cls = '') => `<div class="ds-progress ${cls}"><i style="--v:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></div>`;
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const api = window.desktop && window.desktop.ic3;
const localDay = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const hour = new Date().getHours(), greet = hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
const WORLD = 'ic3/world/world.html';

$('brand').innerHTML = DS.logo(34) + '<span>IT Island</span>';
const key = (() => { try { return sessionStorage.getItem('thl.ic3.me'); } catch { return null; } })();
const me = key ? get('thl.ic3.profiles', {})[key] : null;
const quests = () => { const st = me && window.THLXP && THLXP.state && THLXP.state(); return st && st.quests && st.quests.length ? st.quests : null; };

// ---- tiến độ từng phòng: [đã xong, tổng] ----
const cnt = (k) => Object.keys(get(k, {}).done || {}).length;
const P = { pc: [Progress.doneCount('pc'), 4], space: [cnt('thl.space'), 43], scratch: [cnt('thl.scratch'), 11], net: [cnt('thl.net'), 9], w: [Progress.doneCount('word'), 17], x: [Progress.doneCount('excel'), 13], p: [Progress.doneCount('ppt'), 11] };
{ const sf = get('thl.safe', {}); P.safe = [Object.keys((sf.pass || {}).done || {}).length + ((sf.priv || {}).done ? 1 : 0) + Object.keys((sf.mail || {}).ans || {}).length + Object.keys((sf.cases || {}).ans || {}).length, 22]; }
{ const q = Progress.get('explore', 'quiz'); if (q) P.quiz = [q.score, q.max]; }
const DU = get('thl.duan', {}), RB = get('thl.robot', {}), duX = (...a) => Object.values(DU).filter((d) => d.fin && a.includes(d.app)).length, duDo = (...a) => Object.entries(DU).filter(([, d]) => !d.fin && d.x && a.includes(d.app)).sort((x, y) => y[1].at - x[1].at)[0];
const APPS = { python: 'space/space.html#/d/', web: 'space/space.html#/d/', cpp: 'space/space.html#/d/', word: 'office/word.html?ex=', excel: 'office/excel.html?ex=', ppt: 'office/powerpoint.html?ex=', scratch: 'scratch/scratch.html#du-an-' }, TENAPP = { python: 'Python', web: 'Web', cpp: 'C++', word: 'Word', excel: 'Excel', ppt: 'PowerPoint', scratch: 'Scratch' };
const tbw = Math.max(0, ...Object.values(get('thl.type.pb', {})).map((x) => (x && x.wpm) || 0));

// ---- các khu và phòng: [ảnh bìa, đường dẫn, tên, mô tả, tiến độ | ghi chú, từ khoá tìm] ----
const ZONES = [
  ['hw', 'Phần cứng & mạng', '#ffd7bd', [
    ['pcbuild', 'pcbuild/pcbuild.html', 'Lắp ráp máy tính', 'Khám phá từng linh kiện rồi tự lắp cả bộ máy theo đúng thứ tự.', 'pc', 'cpu ram bo mach'],
    ['teardown', 'pcbuild/pcbuild.html#teardown', 'Tháo lắp 3D', 'Kéo linh kiện ra khỏi khe, xem X-quang, mặt cắt, bung rời.', 'Tự do', 'giai phau may tinh'],
    ['explore', 'explore/explore.html', 'Khám phá thiết bị', 'USB-C, HDMI, DisplayPort khác nhau ra sao? 169 mục và đố vui.', 'quiz', 'cong ket noi cap usb'],
    ['network', 'network/network.html', 'Phòng Mạng', 'Nối máy tính, switch, router rồi nhìn từng gói tin chạy.', 'net', 'internet wifi packet tracer'],
  ]],
  ['code', 'Lập trình', '#dcd2ff', [
    ['space', 'space/space.html', 'Phòng Lập trình', 'Python, web, C++, JavaScript và SQL với 43 thử thách và 34 dự án.', 'space', 'code vs code web'],
    ['scratch', 'scratch/scratch.html', 'Xưởng Scratch', '31 dự án có Byte hướng dẫn và 11 thử thách máy tự chấm.', 'scratch', 'keo tha khoi lenh'],
    ['python', 'space/space.html#/play/python', 'Sân chơi Python', 'Viết code tự do, vẽ hoa vẽ sao bằng chú rùa turtle.', 'Tự do', 'turtle'],
  ]],
  ['office', 'Tin học văn phòng', '#cbe0ff', [
    ['word', 'office/practice.html#word', 'Luyện tập Word', 'Dự án có tệp sẵn, chấm từng nhiệm vụ như thi MOS.', 'w', 'van ban mos'],
    ['excel', 'office/practice.html#excel', 'Luyện tập Excel', 'Hàm, định dạng, biểu đồ, chấm từng bước.', 'x', 'bang tinh ham mos'],
    ['ppt', 'office/practice.html#powerpoint', 'Luyện tập PowerPoint', 'Trang chiếu, hiệu ứng, bố cục, chấm từng bước.', 'p', 'trinh chieu slide mos'],
    ['office', 'office/index.html', 'Office tự do', 'Dùng Word, Excel, PowerPoint mô phỏng như Microsoft 365.', 'Tự do', 'word excel powerpoint'],
  ]],
  ['skill', 'Bàn phím', '#c3eee3', [
    ['keys', 'keys/keys.html', 'Phím tắt', '119 tổ hợp phím: tra cứu, luyện tập và kiểm tra.', '119 tổ hợp phím', 'ban phim ctrl shortcut'],
    ['typing', 'typing/typing.html', 'Luyện gõ', 'Telex, VNI cùng chú mèo gõ phím, đo tốc độ và độ chính xác.', tbw ? `Kỉ lục của em: ${tbw} WPM` : 'Chưa có kỉ lục', 'muoi ngon wpm telex vni'],
  ]],
  ['know', 'Kiến thức & an toàn số', '#ffd0e0', [
    ['wiki', 'wiki/wiki.html', 'Bách khoa Tin học', 'Vì sao máy tính dùng số 0 và 1? Bài viết ngắn, kèm câu hỏi.', '17 bài viết', 'wiki kien thuc'],
    ['ic3', 'ic3/ic3.html', 'Ôn luyện IC3', 'Ngân hàng câu hỏi Level 1–2, bài thầy cô giao và thi thử.', me ? `Đã trả lời ${(me.st && me.st.answered) || 0} câu` : 'Đăng nhập để lưu kết quả', 'cau hoi kiem tra de thi'],
    ['safety', 'safety/safety.html', 'An toàn số', 'Nhận diện thư lừa đảo, đặt mật khẩu mạnh, ứng xử trên mạng.', 'safe', 'mat khau lua dao rieng tu'],
  ]],
  ['career', 'Hướng nghiệp', '#ffe6a8', [
    ['career', 'career/career.html#map', 'Bản đồ nghề IT', '14 nghề trong ngành Tin học: một ngày làm việc, kỹ năng, ngành học.', '14 nghề', 'nghe nghiep'],
    ['quiz', 'career/career.html#quiz', 'Em hợp với nghề nào?', '12 câu hỏi sở thích, gợi ý 3 nghề phù hợp với em.', '12 câu', 'trac nghiem so thich'],
    ['me', 'career/career.html#me', 'Hồ sơ năng lực', 'Tổng hợp kết quả mọi phòng, huy hiệu và gợi ý luyện tiếp.', 'Mọi huy hiệu', 'thanh tich'],
  ]],
];
const zoneP = (z) => { let d = 0, t = 0; for (const r of z[3]) if (P[r[4]]) { d += Math.min(...P[r[4]]); t += P[r[4]][1]; } return t ? d / t : null; };

// ---- lời chào trên bầu trời + 4 nơi trên đảo (toạ độ % đo từ máy ảnh Blender, xem tools/blender-isle/home_scene.py) ----
function drawHello() {
  const c = (me && me.st && me.st.correct) || 0, n = platesOf(c), q = quests(), who = me ? me.name.trim().split(/\s+/).pop() : Progress.student().trim().split(/\s+/).pop();
  $('hello').innerHTML = `<h1>${greet}${who ? ', ' + esc(who) : ''}!</h1><p>${n >= PLATES ? 'Cả 36 tấm mai của Rùa Đồng đã sáng nhờ em.' : c ? `Rùa Đồng đang chờ em. Làm đúng thêm ${plateNeed(n + 1) - c} câu là sáng tấm mai thứ ${n + 1}.` : 'Rùa Đồng cõng cả hòn đảo bay qua biển mây. Mỗi câu em làm đúng giúp thắp sáng một tấm mai.'}</p>
    <div class="act"><a class="ds-btn lg go" ${nav(me ? WORLD : 'login.html')}>${ic('island', 20)}${me ? 'Vào đảo chơi' : 'Đăng nhập'}</a>${q ? `<span class="q">Nhiệm vụ hôm nay: ${q.filter((x) => x.done).length}/${q.length}</span>` : ''}</div>`;
  $('play').innerHTML = [
    ['turtle', 'Rùa Đồng', `${n}/${PLATES} tấm mai sáng`, 'Đến gặp Rùa Đồng'],
    ['arena', 'Đấu trường', 'Thi cùng cả lớp', 'Thầy cô mở phòng, cả lớp vào thi: kéo co, hacker, quán cà phê, leo núi tinh thông'],
    ['farm', 'Nông trại', 'Trồng cây, thu hoạch', 'Trồng cây, thu hoạch, chăm con vật'],
    ['house', 'Nhà của em', 'Phòng riêng, thú cưng', 'Trang trí phòng, chăm thú cưng'],
  ].map(([go, t, d, tip]) => `<a class="tag ${go}" ${nav(WORLD + '?go=' + go)} title="${tip}"><b>${t}</b><small>${d}</small></a>`).join('');
}

// ---- hồ sơ + chuỗi 7 ngày: 7 đèn lồng, ngày nào có XP thì sáng ----
const LANTERN = '<svg viewBox="0 0 60 92" aria-hidden="true"><path class="day" d="M30 0v14"/><rect class="nap" x="20" y="13" width="20" height="6" rx="2"/><ellipse class="than" cx="30" cy="40" rx="27" ry="22"/><path class="gan" d="M30 18v44M30 18c-13 6-13 38 0 44M30 18c13 6 13 38 0 44M30 18c-30 8-30 36 0 44M30 18c30 8 30 36 0 44"/><rect class="nap" x="21" y="60" width="18" height="5" rx="2"/><path class="tua" d="M30 65v8M26 73l-2 17M30 73v19M34 73l2 17"/></svg>';
function drawMe() {
  const H = (window.THLXP && THLXP.days && THLXP.days()) || {}, DN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], dk = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { n: DN[d.getDay()], x: H[dk(d)] || 0, today: i === 6 }; });
  let streak = 0; for (let i = 6; i >= 0; i--) { if (days[i].x) streak++; else if (!days[i].today) break; }
  $('weekBox').innerHTML = `<p>${streak ? `Em đã học <b>${streak} ngày liền</b>${days[6].x ? '.' : '. Học một bài hôm nay để thắp thêm đèn nhé.'}` : 'Mỗi ngày học một bài là thắp sáng một chiếc đèn lồng.'}</p>
    <div class="rope"><svg viewBox="0 0 700 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 3 Q350 62 700 3" /></svg>${days.map((d, i) => `<div class="den ${d.x ? 'on' : ''} ${d.today ? 'td' : ''}" style="--y:${[7, 18, 25, 28, 25, 18, 7][i]}px" title="${d.x ? d.x + ' XP' : 'Chưa học'}">${LANTERN}<span>${d.today ? 'Hôm nay' : d.n}</span></div>`).join('')}</div>`;
  if (!me) {
    const n = Progress.student();
    $('meBox').innerHTML = `<h3>${n ? esc(n) + ', sẵn sàng học chưa?' : 'Sẵn sàng học chưa?'}</h3><p>Em đang học không cần tài khoản. Đăng nhập để lưu cấp độ, XP và nhận nhiệm vụ mỗi ngày. Làm bài ở phòng nào cũng được cộng XP.</p><a class="ds-btn primary" ${nav('login.html')}>${ic('user', 18)}Đăng nhập</a>`;
    return;
  }
  const L = levelInfo(me.xp || 0), pc = L.max ? 100 : Math.round((L.cur / L.need) * 100);
  if (Progress.student() !== me.name) Progress.setStudent(me.name); // các phòng ghi tên đúng em đang đăng nhập
  $('meBox').innerHTML = `<div><h3>${esc(me.name)}</h3><p>${[me.class && 'Lớp ' + me.class, me.school].filter(Boolean).map(esc).join(', ')}</p></div>
    <div class="lv"><div class="ds-ring" style="--v:${pc}" data-label="${L.lv}" role="img" aria-label="Cấp ${L.lv}"></div><div><b>Cấp ${L.lv} · ${esc(L.title)}</b>${bar(pc / 100)}<span class="ds-caption ds-num">${L.max ? 'Đã đạt cấp cao nhất' : `${L.cur}/${L.need} XP tới cấp ${L.lv + 1}`} · tổng ${me.xp || 0} XP</span></div></div>${(() => { const c = get('thl.eco', {})[key]; return `${c && c.t ? `<a class="xu" ${nav(WORLD)}><i></i><b class="ds-num">${(+c.bal || 0).toLocaleString('vi')}</b> IT Coin</a>` : ''}`; })()}`;
  $('who').innerHTML = `<span class="mechip"><span class="ds-avatar" style="--sz:36px">${esc(me.name.trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase())}</span><span>${esc(me.name.trim().split(/\s+/).pop())}<small>Cấp ${L.lv}</small></span></span>`;
}

// ---- việc của em: bài thầy cô giao (có hạn lên đầu) + tiếp tục phòng đang học ----
let TODO = [];
async function drawTodo(lai) {
  const box = $('todoBox'), rows = [], today = localDay(), best = (me && me.best) || {}; let sets = lai || null, cho = null;
  if (!lai && api && api.sets) { cho = api.sets().then((r) => (r && r.sets) || null, () => null); sets = await Promise.race([cho, new Promise((r) => setTimeout(() => r(null), 5000))]); }
  const moi = !!sets; if (!sets && cho) cho.then((L) => L && drawTodo(L)); // mạng chậm: tạm dùng bài đã nhận lần trước, có bản mới thì vẽ lại
  sets = (sets || get('thl.office.asg', [])).filter((s) => s.kind !== 'lesson');
  drawNotices(sets.filter((s) => s.kind === 'notice')); sets = sets.filter((s) => s.kind !== 'notice');
  const off = sets.filter((s) => s.kind === 'office'); if (moi) try { localStorage.setItem('thl.office.asg', JSON.stringify(off)); } catch {}
  const prog = get('thl.progress', {}), ofDone = (s) => [...(s.office || []), ...(s.officeCustom || []).map((d) => ({ app: d.app, id: 'c_' + String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 24) }))].every((x) => { const r = (prog[x.app] || {})[x.id]; return r && r.score === r.max; });
  const undone = (s) => (s.kind === 'office' ? !ofDone(s) : !(('T-' + s.id) in best));
  TODO = sets.filter(undone);
  sets.sort((a, b) => (+(!!b.due && undone(b)) - +(!!a.due && undone(a))) || (a.due && b.due ? a.due.localeCompare(b.due) : 0) || (b.updated || 0) - (a.updated || 0));
  for (const s of sets.filter(undone).slice(0, 3)) {
    const d = s.due ? Math.round((new Date(s.due) - new Date(today)) / 864e5) : null, of = s.kind === 'office';
    const tag = d === null ? '<span class="ds-badge primary">Mới</span>' : d < 0 ? '<span class="ds-badge danger">Quá hạn</span>' : `<span class="ds-badge ${d <= 2 ? 'warn' : ''}">${d === 0 ? 'Hạn hôm nay' : d === 1 ? 'Hạn ngày mai' : 'Hạn ' + s.due.split('-').reverse().slice(0, 2).join('/')}</span>`;
    rows.push(`<a class="todo-i" ${nav(of ? 'office/practice.html#giao' : 'ic3/ic3.html')}>${ic(of ? 'briefcase' : 'edit')}<span class="t"><b>${esc(s.title)}</b><small>${of ? `Dự án Office thầy cô giao, ${(s.office || []).length + (s.officeCustom || []).length} dự án` : `Bài thầy cô giao, ${(s.qs || []).length} câu`}</small></span>${tag}</a>`);
  }
  const dd = duDo(...Object.keys(APPS)), last = get('thl.last', null);
  if (dd) rows.push(`<a class="todo-i" ${nav(APPS[dd[1].app] + dd[0])}>${ic('rocket')}<span class="t"><b>${esc(dd[1].ten || 'Dự án đang làm')}</b><small>Dự án ${TENAPP[dd[1].app]}, xong ${dd[1].x} trên ${dd[1].n} bước</small></span><span class="ds-badge">Làm tiếp</span></a>`);
  if (last && last.href && Date.now() - last.at < 30 * 864e5) rows.push(`<a class="todo-i" ${nav(last.href)}>${ic('clock')}<span class="t"><b>${esc(last.title)}</b><small>Phòng em mở gần nhất</small></span><span class="ds-badge">Học tiếp</span></a>`);
  const q = quests(); box.classList.toggle('hai', !!q);
  box.innerHTML = `<div><h3>Việc của em</h3>${rows.join('') || '<p class="ds-muted">Chưa có bài thầy cô giao. Chọn một hòn đảo bên dưới để bắt đầu nhé.</p>'}</div>${q ? `<div><h3>Nhiệm vụ hôm nay</h3><ul class="nv">${q.map((x) => `<li class="${x.done ? 'x' : ''}"><i>${DS.icon(x.done ? 'check' : 'target', 16)}</i>${x.go && THLXP.link(x.go, 0) ? `<a ${nav(THLXP.link(x.go, 0))}>${esc(x.t)}</a>` : `<span>${esc(x.t)}</span>`}<small class="ds-num">${x.have}/${x.need}</small></li>`).join('')}</ul></div>` : ''}`;
  drawPlan();
}

// ---- thông báo thầy cô ghim (đề loại 'notice' – đi cùng đường giao đề LAN/Internet) ----
function drawNotices(L) {
  const hid = get('thl.notice.hide', {}), today = localDay();
  const show = L.filter((n) => n.notice && !hid[n.id + ':' + (n.updated || 0)] && (!n.due || n.due >= today)).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 3);
  $('noticeBox').innerHTML = show.map((n) => `<div class="notice">${ic('bell')}<div><b>${esc(n.title)}</b><p>${esc(n.notice)}</p><small>${esc(n.byName || 'Thầy cô')}${n.updated ? ' · ' + new Date(n.updated).toLocaleDateString('vi-VN') : ''}</small></div><button data-hide="${esc(n.id + ':' + (n.updated || 0))}" class="ds-btn ghost icon sm" aria-label="Đã đọc, ẩn thông báo">${ic('x', 16)}</button></div>`).join('');
  $('noticeBox').querySelectorAll('[data-hide]').forEach((b) => (b.onclick = () => { const h = get('thl.notice.hide', {}); h[b.dataset.hide] = 1; localStorage.setItem('thl.notice.hide', JSON.stringify(h)); b.closest('.notice').remove(); }));
}

// ---- một việc nên làm nhất hôm nay: bài sắp hết hạn → nhiệm vụ còn thiếu → khu làm ít nhất ----
function drawPlan() {
  const today = localDay(); let p = null;
  const due = TODO.filter((s) => s.due).sort((a, b) => a.due.localeCompare(b.due))[0] || TODO[0];
  if (due) { const d = due.due ? Math.round((new Date(due.due) - new Date(today)) / 864e5) : null; p = { ic: due.kind === 'office' ? 'briefcase' : 'edit', t: due.title, why: d === null ? 'Bài thầy cô mới giao' : d < 0 ? 'Bài đã quá hạn, làm ngay nhé' : d === 0 ? 'Hết hạn hôm nay' : `Còn ${d} ngày là hết hạn`, nav: due.kind === 'office' ? 'office/practice.html#giao' : 'ic3/ic3.html', hot: d !== null && d <= 1 }; }
  const dd = !p && duDo(...Object.keys(APPS)); if (dd) p = { t: `Làm tiếp ${dd[1].ten || 'dự án đang dở'}`, why: `Còn ${dd[1].n - dd[1].x} bước là xong sản phẩm`, nav: APPS[dd[1].app] + dd[0] };
  const q = !p && (quests() || []).find((x) => !x.done && x.go && THLXP.link(x.go, 0));
  if (q) p = { ic: 'target', t: q.t, why: `Nhiệm vụ hôm nay (${q.have}/${q.need}) · +${q.xp} XP`, nav: THLXP.link(q.go, 0) };
  if (!p) p = Object.keys(DU).length ? { t: 'Chọn một dự án mới', why: 'Thư viện có 127 dự án, từ dễ đến khó', nav: 'duan/duan.html' } : { t: 'Dạy mèo Scratch bước đi', why: 'Dự án đầu tiên, chỉ có 4 bước', nav: 'scratch/scratch.html#du-an-sc-biet-di' };
  $('planBox').innerHTML = `<div class="byte">${byteSVG(p.hot ? 'chi' : 'vay')}<a class="plan ${p.hot ? 'hot' : ''}" ${nav(p.nav)}><span class="t"><small>Byte gợi ý việc tiếp theo</small><b>${esc(p.t)}</b><small>${esc(p.why)}</small></span><span class="ds-btn light">Làm ngay</span></a></div>`;
}

// ---- bảng xếp hạng: chỉ các bạn cùng trường / cùng lớp theo tài khoản thầy cô cấp (rank.js; Firebase hoặc máy thầy cô) ----
let RK = null, rkScope = 'cls', rkTime = 'week';
const RK_WHY = {
  login: 'Em đăng xuất rồi đăng nhập lại để xem bảng xếp hạng nhé.', school: 'Tài khoản của em chưa được ghi trường học. Nhờ thầy cô bổ sung trường để vào bảng xếp hạng.',
  net: 'Bảng xếp hạng cần nối máy thầy cô hoặc Internet. Khi có mạng, em mở lại trang này nhé.', rules: 'Bảng xếp hạng qua Internet chưa được bật. Nhờ thầy cô cập nhật Quy tắc Firebase, hoặc mở máy chủ lớp.',
};
async function loadRank() {
  if (!me || !api || !api.rank) return;
  $('xephang').hidden = false; $('rkBox').innerHTML = '<p class="rk-msg">Đang tải bảng xếp hạng…</p>';
  const H = (window.THLXP && THLXP.days()) || {}, d = new Date(), back = (d.getDay() + 6) % 7; let w = 0; // XP trên máy này từ thứ Hai: chỉ dùng cho lần đầu lên bảng
  for (let i = 0; i <= back; i++) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i); w += H[x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate()] || 0; }
  RK = await api.rank({ u: me.u, x: me.xp || 0, w }).catch(() => ({ ok: false, why: 'net' })); drawRank();
}
function drawRank() {
  const box = $('rkBox'); document.querySelector('.rkt').hidden = !RK.ok;
  $('rkSub').textContent = RK.ok ? (rkScope === 'cls' ? `Lớp ${me.class}, ${RK.name}` : RK.name) : 'Chỉ có các bạn cùng trường với em.';
  if (!RK.ok) { box.innerHTML = `<p class="rk-msg">${RK_WHY[RK.why] || RK_WHY.net}</p>`; return; }
  const B = RK[rkScope][rkTime], ini = (n) => esc(n.trim().split(/\s+/).slice(-2).map((x) => x[0]).join('').toUpperCase()), sub = (r) => (rkScope === 'school' ? `<small>Lớp ${esc(r.c)}</small>` : '');
  if (!B.n) { box.innerHTML = `<p class="rk-msg">${rkTime === 'week' ? 'Tuần này chưa bạn nào có XP. Làm một bài để đứng đầu bảng nhé.' : 'Chưa bạn nào có XP. Làm một bài để đứng đầu bảng nhé.'}</p>`; return; }
  const row = (r) => `<li class="${r.me ? 'em' : ''}"><i>${r.r}</i><span class="ds-avatar" style="--sz:34px">${ini(r.n)}</span><span class="t">${esc(r.n)}${r.me ? ' (em)' : ''}${sub(r)}</span><b class="ds-num">${r.v} XP</b></li>`;
  const top = B.top.slice(0, 3), rest = B.top.slice(3);
  box.innerHTML = `<ol class="podium">${top.map((r, i) => `<li class="p${i + 1} ${r.me ? 'em' : ''}"><span class="ds-avatar">${ini(r.n)}</span><img src="ui/sky/may1-sang.webp" alt=""><i>${r.r}</i><span class="t">${esc(r.n)}${r.me ? ' (em)' : ''}${sub(r)}</span><b class="ds-num">${r.v} XP</b></li>`).join('')}</ol>
    <div class="rk-r">${rest.length || B.mine ? `<ol>${rest.map(row).join('')}${B.mine ? '<li class="gap" aria-hidden="true"></li>' + row(B.mine) : ''}</ol>` : ''}<p>${B.top.some((r) => r.me) || B.mine ? `${B.n} bạn đã có XP${rkTime === 'week' ? ' tuần này' : ''}.` : 'Em chưa có XP tuần này. Làm một bài để lên bảng nhé.'}</p></div>`;
}
document.querySelector('.rkt').onclick = (e) => { const b = e.target.closest('[data-rk]'); if (!b || !RK) return; const k = b.dataset.rk; if (k === 'cls' || k === 'school') rkScope = k; else rkTime = k; b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); drawRank(); };

// ---- phòng học: lọc theo khu, tìm không dấu ----
let zone = 'all';
function drawRooms() {
  const room = ([img, href, t, d, p], c) => { const g = P[p], full = g && g[0] >= g[1]; return `<a class="room" ${nav(href)}><div class="art" style="--c:${c}"><img src="ds/shots/${img}.jpg" alt="" loading="lazy"></div><div class="tx"><h4>${t}</h4><p>${d}</p><div class="pg">${g ? `${bar(g[0] / g[1], full ? 'ok' : '')}<span class="ds-num ${full ? 'done' : ''}">${full ? 'Đã xong' : g[0] + '/' + g[1]}</span>` : `<span>${p === 'quiz' ? 'Chưa làm đố vui' : esc(p)}</span>`}</div></div></a>`; };
  $('zones').innerHTML = ZONES.map((z) => `<button data-z="${z[0]}" aria-pressed="false">${z[1]}</button>`).join('');
  $('rooms').innerHTML = ZONES.map((z) => `<section class="zone" data-zone="${z[0]}"><header><h3>${z[1]}</h3></header>${z[0] === 'office' ? officeRow() : ''}<div class="rg">${z[3].map((r) => room(r, z[2])).join('')}</div></section>`).join('');
  $('zones').onclick = $('allZones').onclick = (e) => { const b = e.target.closest('[data-z]'); if (b) { zone = b.dataset.z === zone ? 'all' : b.dataset.z; filter(); } };
}
function filter() {
  const words = plain($('find').value).split(/\s+/).filter(Boolean); let any = false;
  if (words.length) zone = 'all';
  document.querySelectorAll('.zone').forEach((s, i) => { const z = ZONES[i]; let n = 0;
    s.querySelectorAll('.room').forEach((el, k) => { const r = z[3][k], hit = words.every((w) => plain([z[1], r[2], r[3], r[5]].join(' ')).includes(w)); el.hidden = !hit; if (hit) n++; });
    s.hidden = !n || (zone !== 'all' && zone !== z[0]); if (!s.hidden) any = true; const o = s.querySelector('.offs'); if (o) o.hidden = !!words.length; });
  document.querySelectorAll('button[data-z]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.z === zone)); $('none').hidden = any;
}
$('find').oninput = () => { filter(); if ($('find').value.trim()) $('hoc').scrollIntoView(); };
$('clearFind').onclick = () => { $('find').value = ''; filter(); };

// lộ trình Office: huy chương Đồng/Bạc/Vàng + điểm thi thử MOS cao nhất
function officeRow() {
  const b = (me && me.badges) || {}, mos = get('thl.office.mos', []);
  return `<div class="offs">${[['word', 'Word', '#word'], ['excel', 'Excel', '#excel'], ['ppt', 'PowerPoint', '#powerpoint']].map(([a, n, h]) => { const t = [3, 2, 1].find((k) => b[`off-${a}-${k}`]) || 0, best = Math.max(0, ...mos.filter((x) => x.app === a).map((x) => x.score));
    return `<a class="offr" ${nav('office/practice.html' + h)}>${appIcon(a, 30)}<span class="t"><b>Lộ trình ${n}</b><small>${['Chưa có huy chương', 'Huy chương Đồng', 'Huy chương Bạc', 'Huy chương Vàng'][t]}${best ? ` · MOS ${best}` : ''}</small></span><span class="md" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${k <= t ? 'on' : ''}">${DS.icon('medal', 14)}</i>`).join('')}</span></a>`; }).join('')}</div>`;
}

// ---- chín hòn đảo: [mã, ảnh, tên, mô tả, đường dẫn, đã xong, tổng, việc tiếp theo, đường dẫn việc đó] ----
function drawIsles() {
  const viec = (apps, id, ten) => { const d = duDo(...apps); return d ? [`Làm tiếp: ${d[1].ten || 'dự án đang dở'}`, APPS[d[1].app] + d[0]] : DU[id] && DU[id].fin ? ['Chọn dự án tiếp theo', 'duan/duan.html#' + apps[0]] : [`Bắt đầu: ${ten}`, APPS[apps[0]] + id]; };
  const sao = Object.values(RB).reduce((a, x) => a + (x.s ? 1 : 0), 0), dung = (me && me.st && me.st.correct) || 0, hh = me ? BADGES.filter((b) => (me.badges || {})[b.id]).length : 0, sum = (L) => L.reduce((a, k) => a + Math.min(...P[k]), 0);
  const D = [
    ['ic3', 'ic3', 'Đảo IC3', 'Bài học và câu hỏi thi quốc tế', 'ic3/ic3.html', platesOf(dung), PLATES, 'Ôn một lượt 10 câu', 'ic3/ic3.html', 'tấm mai'],
    ['lab', 'lab', 'Phòng Lập trình', 'Python, C++, web, SQL và robot phiêu lưu', 'space/space.html', duX('python', 'cpp', 'web') + cnt('thl.space') + sao, 97, ...viec(['python', 'web', 'cpp'], 'py-may-tinh-bo-tui', 'Máy tính bỏ túi'), 'bài'],
    ['office', 'office', 'Học viện Office', 'Word, Excel, PowerPoint qua sản phẩm thật', 'office/practice.html', duX('word', 'excel', 'ppt'), 32, ...viec(['word', 'excel', 'ppt'], 'dw-thoi-khoa-bieu', 'Thời khoá biểu'), 'dự án'],
    ['scratch', 'code', 'Xưởng Scratch', 'Kéo khối làm trò chơi, phim hoạt hình', 'scratch/scratch.html', duX('scratch'), 31, ...viec(['scratch'], 'sc-biet-di', 'Nhân vật biết đi'), 'dự án'],
    ['hw', 'hw', 'Xưởng Phần cứng', 'Lắp máy tính và nối mạng 3D', 'pcbuild/pcbuild.html', sum(['pc', 'net']), 13, 'Lắp một bộ máy', 'pcbuild/pcbuild.html#practice', 'bài'],
    ['arcade', 'arcade', 'Khu trò chơi', 'Thi cùng cả lớp trên Đảo 3D', WORLD + '?go=arena', null, 0, 'Vào Đấu trường', WORLD + '?go=arena', ''],
    ['know', 'know', 'Thư viện', 'Bách khoa Tin học và an toàn số', 'wiki/wiki.html', Math.min(...P.safe), 22, 'Đọc một bài ngắn', 'wiki/wiki.html', 'bài an toàn số'],
    ['cup', 'cup', 'Tháp Thành tích', 'Huy hiệu và hồ sơ năng lực', 'career/career.html#me', hh, BADGES.length, 'Xem hồ sơ của em', 'career/career.html#me', 'huy hiệu'],
    ['desk', 'desk', 'Góc của em', 'Mọi sản phẩm em đã làm ra', 'duan/duan.html#cua-em', null, 0, duX(...Object.keys(APPS)) ? `Xem ${duX(...Object.keys(APPS))} sản phẩm` : 'Bày sản phẩm đầu tiên', 'duan/duan.html#cua-em', ''],
  ];
  $('dao9').innerHTML = D.map(([id, img, t, d, href, x, n, v, vh, dv]) => `<li class="d-${id}"><a class="anh" ${nav(href)} tabindex="-1" aria-hidden="true"><img src="ui/sky/khu-${img}.webp" alt="" loading="lazy" width="440" height="440"></a><div><h3><a ${nav(href)}>${t}</a></h3><p>${d}</p>${n && x !== null ? `<div class="tdo" role="img" aria-label="${x} trên ${n} ${dv}"><i style="--v:${Math.min(100, (x / n) * 100)}%"></i></div><small>${x}/${n} ${dv}</small>` : ''}<a class="di" ${nav(vh)}>${esc(v)}</a></div></li>`).join('');
}
// ---- thử thách trong ngày (cả trường cùng một bài, chọn theo ngày), sản phẩm và huy hiệu gần đây ----
const THU = [['Robot vượt màn Hành lang dài', 'robot/robot.html#/r04', () => RB.r04], ['Viết chương trình kiểm tra chẵn lẻ', 'space/space.html#/c/py-chan-le', () => 'py-chan-le'], ['Cho Mèo nhảy múa trong Scratch', 'scratch/scratch.html#sc-nhay-mua', () => 'sc-nhay-mua'], ['Tìm số nguyên tố', 'space/space.html#/c/py-so-nguyen-to', () => 'py-so-nguyen-to'], ['Robot nhặt pin có điều kiện', 'robot/robot.html#/r08', () => RB.r08], ['Đếm từ trong một câu bằng JavaScript', 'space/space.html#/c/js-dem-tu', () => 'js-dem-tu'], ['Đếm ngược trong Scratch', 'scratch/scratch.html#sc-dem-nguoc', () => 'sc-dem-nguoc'], ['Xếp hạng học sinh bằng SQL', 'space/space.html#/c/sql-sap-xep', () => 'sql-sap-xep'], ['Robot mở cửa bằng công tắc', 'robot/robot.html#/r10', () => RB.r10], ['Tính tổng các chữ số bằng C++', 'space/space.html#/c/cpp-tong-chu-so', () => 'cpp-tong-chu-so'], ['Làm thẻ giới thiệu bằng HTML', 'space/space.html#/c/web-the-card', () => 'web-the-card']];
function drawRecent() {
  const [t, h, f] = THU[Math.floor(Date.parse(localDay()) / 864e5) % THU.length], r = f(), xong = typeof r === 'string' ? (get('thl.space', {}).done || {})[r] || (get('thl.scratch', {}).done || {})[r] : r && r.s, G = Object.entries(DU).filter(([, d]) => d.x || d.fin).sort((a, b) => b[1].at - a[1].at).slice(0, 4), H = me ? BADGES.filter((b) => (me.badges || {})[b.id]).sort((a, b) => me.badges[b.id] - me.badges[a.id]).slice(0, 3) : [];
  $('ganBox').innerHTML = `<div class="tt"><h2>Thử thách hôm nay</h2><p>${esc(t)}</p><a class="ds-btn lg go" ${nav(h)}>${xong ? 'Đã đạt, làm lại' : 'Nhận thử thách'}</a></div><div class="gd"><h2>Sản phẩm gần đây</h2>${G.length ? `<ul>${G.map(([id, d]) => `<li><a ${nav(APPS[d.app] + id)}><b>${esc(d.ten || TENAPP[d.app])}</b><small>${TENAPP[d.app]}, ${d.fin ? 'đã xong' : `bước ${d.x}/${d.n}`}</small></a></li>`).join('')}</ul>` : '<p>Dự án em làm sẽ hiện ở đây để mở lại cho nhanh.</p>'}<a class="di" ${nav('duan/duan.html')}>Mở thư viện 127 dự án</a></div><div class="hh"><h2>Huy hiệu mới</h2>${H.length ? `<ul>${H.map((b) => `<li><i>${DS.icon('medal', 26)}</i><span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></span></li>`).join('')}</ul>` : `<p>${me ? 'Huy hiệu đầu tiên là Khởi đầu: hoàn thành một bài ôn luyện IC3.' : 'Đăng nhập để giữ huy hiệu và cấp độ của em.'}</p>`}</div>`;
}
$('btnNen').onclick = async () => {
  const t = Nen.chon(), n = document.documentElement.classList.contains('ds-lite');
  await DS.dialog({ title: 'Giao diện', body: `<fieldset class="nenf"><legend>Màu nền</legend>${[['light', 'Sáng'], ['dark', 'Tối'], ['tu-dong', 'Theo máy']].map(([k, l]) => `<label><input type="radio" name="nen" value="${k}" ${t === k ? 'checked' : ''}> ${l}</label>`).join('')}</fieldset><label class="nenf"><input type="checkbox" id="nhe" ${n ? 'checked' : ''}> Chế độ nhẹ cho máy yếu: tắt chuyển động và bóng đổ</label>`, actions: [['Xong', null, 'primary']] });
};
document.addEventListener('change', (e) => { if (e.target.name === 'nen') { Nen.dat(e.target.value); const h = new Date().getHours() + new Date().getMinutes() / 60; document.documentElement.dataset.sky = Nen.dang() === 'dark' ? 'toi' : h >= 5 && h < 16 ? 'sang' : h >= 16 && h < 18.5 ? 'chieu' : 'toi'; document.querySelectorAll('[data-img]').forEach((x) => (x.src = `ui/sky/${x.dataset.img}-${document.documentElement.dataset.sky}.webp`)); } if (e.target.id === 'nhe') Nen.datNhe(e.target.checked); });
drawHello(); drawMe(); drawIsles(); drawRecent(); drawRooms(); drawTodo(); loadRank();
if (me) { setTimeout(push, 1500); setInterval(push, 60000); } // vừa học xong một phòng quay về: gửi tiến độ mới lên mạng
$('btnOut').onclick = () => { location.href = me ? 'login.html?out' : 'login.html'; };

// nhớ phòng vừa mở để hiện "Học tiếp"
document.addEventListener('click', (e) => { const a = e.target.closest('.room[data-nav]'); if (a) try { localStorage.setItem('thl.last', JSON.stringify({ href: a.dataset.nav, title: a.querySelector('h4').textContent, at: Date.now() })); } catch {} }, true);

// ---- tên học sinh khi chưa đăng nhập, phiên bản, cập nhật, xoá kết quả ----
if ($('studentName')) { $('studentName').value = Progress.student(); $('studentName').oninput = () => Progress.setStudent($('studentName').value); }
if (window.desktop) window.desktop.version().then((v) => { $('ver').textContent = v; });
{ const b = $('btnUpdate'), b2 = $('btnUpdate2');
  if (!window.desktop || !window.desktop.update) b.hidden = b2.hidden = true;
  else {
    b.onclick = b2.onclick = () => { b.classList.add('busy'); window.desktop.update.check().finally(() => b.classList.remove('busy')); };
    const mark = (s) => { const on = ['downloading', 'ready', 'manual'].includes(s.phase); $('updDot').className = on ? 'on' : ''; b.title = on ? 'Có phiên bản mới ' + (s.version || '') : 'Kiểm tra phiên bản mới và kiến thức mới'; };
    window.desktop.update.state().then(mark); window.desktop.update.onState(mark);
  } }
$('reset').onclick = async () => { if (await DS.dialog({ title: 'Xoá kết quả trên máy này?', body: '<p class="ds-muted">Mọi kết quả bài tập đã lưu trên máy này sẽ mất và không lấy lại được. Cấp độ và XP trong tài khoản vẫn giữ nguyên.</p>', actions: [['Giữ lại', false, 'secondary'], ['Xoá kết quả', true, 'danger']] })) { Progress.reset(); try { localStorage.removeItem('thl.space'); localStorage.removeItem('thl.scratch'); } catch {} location.reload(); } };

// ---- mạng: đã chạm máy thầy cô / Internet thật. Mất mạng chỉ khoá đảo, mọi phòng học vẫn dùng được ----
{ const pill = $('netPill'), OFF = 'IT Island cần kết nối mạng. Các phòng học vẫn dùng được khi không có mạng.', L = { online: 'Có Internet', lan: 'Nối máy thầy cô', offline: 'Không có mạng' }; let mode = 'wait';
  const isle = (a) => a && a.dataset.nav.startsWith(WORLD);
  const off = sessionStorage.getItem('thl.offmsg'); if (off) { sessionStorage.removeItem('thl.offmsg'); setTimeout(() => DS.toast(off, 'danger', 7000), 400); }
  // chặn trước motion.js (capture) để không chuyển trang khi đảo đang khoá
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-nav]'); if (mode === 'offline' && isle(a)) { e.preventDefault(); e.stopImmediatePropagation(); DS.toast(OFF, 'danger', 6000); } }, true);
  if (!api || !api.net) pill.hidden = true;
  else (async function tick() { const n = await api.net().catch((e) => ({ mode: 'offline', why: e.message })); mode = n.mode; pill.className = 'net ' + mode; pill.lastElementChild.textContent = L[mode] || 'Đang kiểm tra kết nối…'; pill.title = n.why ? 'Lý do: ' + n.why : ''; document.querySelectorAll('[data-nav]').forEach((a) => { if (isle(a)) { a.classList.toggle('lock', mode === 'offline'); a.title = mode === 'offline' ? OFF : ''; } }); setTimeout(tick, mode === 'offline' ? 6000 : 20000); })();
}

// mô hình 3D nặng: chỉ nạp three.js khi em bấm xem
$('load3d').onclick = () => { const b = $('hero3d'); b.classList.add('live'); b.querySelector('canvas').hidden = b.querySelector('.ctl').hidden = false; import('./hero3d.js'); };
DS.hydrate();
