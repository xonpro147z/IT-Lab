// Ôn luyện IC3 GS6 – phần học sinh: đăng nhập, luyện tập, kiểm tra, thử thách, ôn câu sai, XP, huy hiệu, bảng xếp hạng
import L1 from './bank-l1.js';
import { BADGES } from './badges.js';
import { LV, LV_TITLE, levelInfo, track, keepXP, mergeProf } from './levels.js';
import L2 from './bank-l2.js';
import { pickQs, noteSeen, whoOf } from './pick.js';
import { SUBJECTS, GROUPS, OTHER, subjOf, isLesson, cover } from './subjects.js';
import { showLesson, lessonCSS } from './lessonview.js';
import { mount as mountSketch } from './sketch-view.js';
import { usable, norm, approve } from './sketch-spec.js';
import SKETCH from './sketch-bank.js';
import { mountDecoder, readText, byteSVG } from './learn/decoder.js';
import { plain as txt } from './qrender.js';
import LESSONS from './learn/lessons.js';
import { learn as learnEv, levelOf, next as nextLesson, backAfter, backDue, LEVELS as HLV } from './learn/adapt.js';
import { TYPE_LABEL, qText, renderQ, isAnswered, isCorrect, answerText, givenText, setToast, showMeme, hideMeme, pickMeme, mediaEl, fmt as rich } from './qrender.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// mở trong IT Island (khung nhúng) thì preload không chạy trong khung → dùng cầu nối của trang đảo
const DESK = window.desktop || (() => { try { return window.parent !== window ? window.parent.desktop : null; } catch { return null; } })();
const api = DESK && DESK.ic3;

export const DOMAINS = [
  { id: 1, name: 'Kiến thức cơ bản về công nghệ', icon: '💻', c: '#0a84ff' },
  { id: 2, name: 'Công dân số', icon: '🪪', c: '#ff9f0a' },
  { id: 3, name: 'Quản lí thông tin', icon: '🔎', c: '#30b0c7' },
  { id: 4, name: 'Sáng tạo nội dung', icon: '🎨', c: '#bf5af2' },
  { id: 5, name: 'Truyền thông', icon: '✉️', c: '#34c759' },
  { id: 6, name: 'Cộng tác', icon: '🤝', c: '#ff375f' },
  { id: 7, name: 'An toàn và bảo mật', icon: '🔐', c: '#5e5ce6' },
];
const BANK = { 1: L1, 2: L2 };
const QBY = Object.fromEntries([...L1, ...L2].map((q) => [q.id, q]));
for (const id in SKETCH) if (QBY[id]) { QBY[id].bd = norm(SKETCH[id]).bd; approve(QBY[id]); } // bảng vẽ hiểu đề soạn sẵn cho câu trong ngân hàng
const levelOfQ = (q) => +q.id[0];
const PASS = 700;

// ---------- cấp độ & huy hiệu ----------

// ---------- hồ sơ học sinh (lưu trên máy) ----------
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const keyOf = (name, cls) => name.trim().toLowerCase() + '|' + cls.trim().toUpperCase();
let profiles = store.get('thl.ic3.profiles', {});
let me = null;
const newProfile = (name, cls, school) => ({ name, class: cls, school, xp: 0, streak: 0, lastDay: '', best: {}, wrong: {}, badges: {}, st: { answered: 0, correct: 0, tests: 0, perfect: 0, passes: 0, maxCombo: 0, hotOk: 0, chBest: 0, fixed: 0 }, created: Date.now() });
const save = () => { if (!me) return; const k = sessionStorage.getItem('thl.ic3.me') || keyOf(me.name, me.class); profiles = store.get('thl.ic3.profiles', {}); profiles[k] = keepXP(me, profiles[k]); store.set('thl.ic3.profiles', profiles); }; // ghi đúng hồ sơ đang đăng nhập (tài khoản = tên đăng nhập), đọc lại để không đè XP các phòng khác vừa cộng
const XP = () => window.THLXP; // hệ XP & nhiệm vụ dùng chung (src/ui/xp.js)
const today = () => new Date().toISOString().slice(0, 10);
function touchStreak() {
  const t = today(); if (me.lastDay === t) return;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  me.streak = me.lastDay === y ? me.streak + 1 : 1; me.lastDay = t;
}
function checkBadges() { const got = []; for (const b of BADGES) if (!me.badges[b.id] && b.ok(me)) { me.badges[b.id] = Date.now(); got.push(b); } return got; }
const color = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 70% 50%)`; };
const initials = (n) => n.trim().split(/\s+/).slice(-1)[0][0].toUpperCase();

// ---------- âm thanh ----------
let ac;
// theo đúng nút tắt tiếng của đảo; mở trong đảo thì theo cả mức lớp cho phép, đóng khung thì im
const loud = () => { const r = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }; return parent !== window ? r('thl.ic3.vol', 1) : r('thl.ic3.audio', {}).on === false || r('thl.ic3.mute', false) ? 0 : 1; };
function tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.18) {
  try {
    vol *= loud(); if (!(vol > 0.002)) return;
    ac = ac || new AudioContext(); const t0 = ac.currentTime;
    freqs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + i * gap); g.gain.exponentialRampToValueAtTime(vol, t0 + i * gap + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * gap + dur); o.connect(g); g.connect(ac.destination); o.start(t0 + i * gap); o.stop(t0 + i * gap + dur + 0.05); });
  } catch {}
}
const sfx = { ok: () => tone([660, 880]), no: () => tone([330, 294], 0.22, 'sine', 0.13, 0.1), combo: () => tone([523, 659, 784, 1046], 0.1, 'triangle', 0.07), level: () => tone([523, 659, 784, 1046, 1318], 0.18, 'triangle', 0.1, 0.2), tick: () => tone([880], 0.05, 'sine', 0, 0.05) };
export function ask(title, text, value = '', ph = '') {
  return new Promise((res) => {
    const d = document.createElement('div'); d.className = 'ic3-modal';
    d.innerHTML = `<div class="card"><h3>${esc(title)}</h3><p class="muted">${esc(text)}</p><input class="field" value="${esc(value)}" placeholder="${esc(ph)}"><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-v="0">Huỷ</button><button class="btn" data-v="1">Đồng ý</button></div></div>`;
    document.body.appendChild(d); const inp = d.querySelector('input'); inp.focus(); inp.select();
    const done = (ok) => { d.remove(); res(ok ? inp.value.trim() : null); };
    d.querySelectorAll('button').forEach((b) => (b.onclick = () => done(b.dataset.v === '1')));
    inp.onkeydown = (e) => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
  });
}
export function sure(title, text, okLabel = 'Đồng ý', danger = false) {
  return new Promise((res) => {
    const d = document.createElement('div'); d.className = 'ic3-modal';
    d.innerHTML = `<div class="card"><h3>${esc(title)}</h3><p class="muted">${esc(text)}</p><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-v="0">Huỷ</button><button class="btn ${danger ? 'red' : ''}" data-v="1">${esc(okLabel)}</button></div></div>`;
    document.body.appendChild(d);
    const done = (ok) => { d.remove(); document.removeEventListener('keydown', key, true); res(ok); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(true); } };
    document.addEventListener('keydown', key, true);
    d.onclick = (e) => { if (e.target === d) done(false); };
    d.querySelectorAll('button').forEach((b) => (b.onclick = () => done(b.dataset.v === '1')));
    d.querySelector('[data-v="1"]').focus();
  });
}
const localDay = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); // yyyy-mm-dd theo giờ máy
function toast(msg, ms = 2600) { const d = document.createElement('div'); d.textContent = msg; $('#toast').appendChild(d); setTimeout(() => d.remove(), ms); }
setToast(toast);
function floatXP(txt, el) { const r = (el || document.body).getBoundingClientRect(); const d = document.createElement('div'); d.className = 'xpfloat'; d.textContent = txt; d.style.left = r.left + r.width / 2 - 30 + 'px'; d.style.top = r.top + 10 + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1000); }

// ---------- kết nối máy giáo viên ----------
let net = { connected: false, pending: 0 };
function drawNet() {
  const b = $('#net');
  if (!api) { b.innerHTML = '<i></i>Chế độ một máy'; return; }
  b.className = 'net' + (net.connected ? ' on' : '');
  b.innerHTML = `<i></i>${net.connected ? `Đã kết nối: ${esc(net.teacher.teacher || 'Giáo viên')} · ${esc(net.teacher.room || '')}` : 'Chưa kết nối máy giáo viên'}${net.pending ? ` · ${net.pending} bài chờ gửi` : ''}`;
}
if (api) { api.status().then((s) => { net = s; drawNet(); }); api.onStudent((e) => { if (e.type === 'status') { const was = net.connected; net = e.data; drawNet(); if (!was && net.connected) toast('🟢 Đã kết nối với máy giáo viên'); } }); }
else drawNet();
$('#net').onclick = async () => {
  if (!api) return;
  const h = await ask('Kết nối máy giáo viên', 'Nhập địa chỉ IP hiện trên máy giáo viên (ví dụ 192.168.1.10). Để trống nếu muốn phần mềm tự tìm trong mạng LAN.', net.manualHost || '', '192.168.1.10');
  if (h === null) return; const ok = await api.setHost(h);
  toast(h ? (ok ? '🟢 Đã kết nối tới ' + h : '⚠️ Không kết nối được tới ' + h) : 'Đang tự tìm máy giáo viên trong mạng LAN…');
};
let activity = 'Đang ở trang chủ';
// ---------- đề của thầy cô (nhận qua LAN, lưu sẵn trên máy) ----------
let TS = { sets: [], memes: { ok: [], no: [], base: '' } }, tsSig = '', OFF = [], NOTI = [];
async function loadSets() {
  if (!api || !api.sets) return;
  try {
    const r = await api.sets(); TS = r;
    for (const st of r.sets) for (const q of st.qs || []) QBY[q.id] = { ...q, d: 0, _base: st.base, _set: st.id };
    const sig = JSON.stringify(r.sets.map((x) => [x.id, x.updated, (x.qs || []).length, (x.slides || []).length]));
    OFF = r.sets.filter((x) => x.kind === 'office'); NOTI = r.sets.filter((x) => x.kind === 'notice'); r.sets = r.sets.filter((x) => x.kind !== 'office' && x.kind !== 'notice'); // dự án Office: mở ở phòng Luyện tập Office
    try { localStorage.setItem('thl.office.asg', JSON.stringify(OFF)); } catch {}
    if (sig !== tsSig) { const first = !tsSig; tsSig = sig; if (me && app.querySelector('.hero, .h-top')) viewHome(); else if (me && app.querySelector('.sjhead')) viewSubject(); /* đề về muộn khi em đang mở trang sách */ if (!first && r.sets.length) toast('📚 Thầy cô vừa cập nhật đề mới'); }
  } catch {}
}
if (api) { loadSets().then(resumeDraft); setInterval(loadSets, 30000); api.onStudent((e) => { if (e.type === 'status' && e.data.connected) loadSets(); }); }
function setCards(list = TS.sets, head = '📚 Đề của thầy cô') {
  if (!list.length) return '';
  return `${head ? `<h2 class="h2">${head}</h2>` : ''}<div class="tsets">${list.map((x) => { const best = me.best['T-' + x.id]; const hasMedia = x.qs.some((q) => q.media || q.img); return `<div class="card tset"><div class="tsi">📝</div><div style="flex:1;min-width:0"><h3>${esc(x.title)}</h3><small>${x.qs.length} câu${x.exam && x.time ? ` · kiểm tra ${x.time} phút` : ''}${hasMedia ? ' · có hình ảnh' : ''}${x.memes && x.memes.ok.length + x.memes.no.length ? ' · 😂 có meme' : ''} · tốt nhất: ${best !== undefined ? best + '/1000' : 'chưa làm'}</small></div>
    <div class="acts">${x.practice ? `<button class="btn sm ghost" data-tp="${x.id}">📘 Luyện tập</button>` : ''}${x.exam ? `<button class="btn sm" data-tx="${x.id}">📝 Kiểm tra</button>` : ''}</div></div>`; }).join('')}</div>`;
}
function startSet(id, mode) {
  const x = TS.sets.find((y) => y.id === id); if (!x) return;
  const qs = (x.shuffle ? shuffle(x.qs) : x.qs).map((q) => ({ ...q, d: 0, _base: x.base, _set: x.id }));
  startQuiz({ key: 'T-' + x.id, title: x.title, mode, level: 0, domainId: null, qs, time: mode === 'exam' && x.time ? x.time * 60 : 0, set: x, task: liveTask && liveTask.set === x.id ? liveTask.id : undefined });
}
// meme: riêng của câu → của đề → meme chung
function memeFor(q, ok) { return pickMeme(q, ok, S && S.set, TS.memes, TS.sets); }
// ---------- lớp học trực tiếp: báo việc đang làm, nhận bài thầy cô giao, thêm giờ, tạm dừng ----------
let liveSig = ''; function report() { if (!api || !api.live) return; const ing = S && !S.done && document.querySelector('.player'), pg = ing ? { i: S.mode === 'exam' ? S.st.filter((x) => x.touched).length : S.checked.filter((x) => x !== undefined).length, n: S.qs.length, ok: S.checked.filter((x) => x === true).length, no: S.checked.filter((x) => x === false).length, exam: S.mode === 'exam', set: S.set ? S.set.id : '' } : null, k = JSON.stringify([activity, pg]); if (k !== liveSig) { liveSig = k; api.live('set', { act: activity, pg }); } }
setInterval(report, 1000);
async function openTask() { // #bai=<mã đề>&kieu=exam, hoặc #hoc=<mã bài học>
  { const l = new URLSearchParams(location.hash.slice(1)).get('hoc'); if (l && me) { history.replaceState(null, '', location.pathname + location.search); if (S && !S.done && S.mode === 'exam' && document.querySelector('.player')) return toast('Em nộp bài đang thi trước rồi vào bài học nhé.', 4500); return goLesson(l); } }
  const h = new URLSearchParams(location.hash.slice(1)), id = h.get('bai'); if (!id || !me) return; const kind = h.get('kieu') === 'exam' ? 'exam' : 'practice'; if (!TS.sets.some((x) => x.id === id)) await loadSets();
  const x = TS.sets.find((y) => y.id === id); if (!x) return; history.replaceState(null, '', location.pathname + location.search); if (S && !S.done && document.querySelector('.player')) { if (S.set && S.set.id === id) return; if (S.mode === 'exam') return toast('Em nộp bài đang thi trước, rồi bấm Vào làm bài ở thanh bên dưới nhé.', 5000); if (!(await sure('Chuyển sang bài thầy cô giao?', 'Bài luyện tập đang làm sẽ dừng lại ở đây.', 'Chuyển bài'))) return; }
  const d = store.get(DKEY(), null); if (kind === 'exam' && d && d.set === id) return resumeDraft(); startSet(id, kind);
}
window.addEventListener('hashchange', openTask);
let eyesAt = 0; if (api && api.onLive) api.onLive((e) => {
  if (e.type === 'cmd' && e.c.t === 'time' && S && !S.done && S.time) { S.time += e.c.min * 60; draft(); }
  if (e.type === 'state') { liveTask = (e.v.on && e.v.st && e.v.st.task) || null; const on = !!(e.v.on && e.v.st && e.v.st.eyes); if (on && !eyesAt) eyesAt = Date.now(); if (!on && eyesAt) { if (S && !S.done) { S.t0 += Date.now() - Math.max(eyesAt, S.t0); draft(); } eyesAt = 0; } } // lúc nhìn lên bảng không tính vào giờ làm bài
});
setInterval(() => { if (api && me) api.hello({ name: me.name, class: me.class, activity }); }, 15000);

// ================= ĐĂNG NHẬP =================
function viewLogin() {
  activity = '';
  $('#me').hidden = true;
  const recent = Object.values(profiles).sort((a, b) => (b.lastLogin || 0) - (a.lastLogin || 0)).slice(0, 8);
  app.innerHTML = `<div class="login"><div class="card">
    <h1>Xin chào! 👋</h1><p class="muted" style="margin:0">Nhập họ tên và lớp để bắt đầu. Thầy cô sẽ xem được kết quả luyện tập của em.</p>
    <label>Họ và tên</label><input class="field" id="lgName" placeholder="Ví dụ: Nguyễn Văn An" maxlength="50" autocomplete="off">
    <div class="row"><div><label>Trường (không bắt buộc)</label><input class="field" id="lgSchool" placeholder="THCS …" maxlength="50"></div><div><label>Lớp</label><input class="field" id="lgClass" placeholder="7A" maxlength="10" style="text-transform:uppercase"></div></div>
    <div style="margin-top:22px;display:flex;gap:10px"><button class="btn red" id="lgGo" style="flex:1">Bắt đầu ôn luyện ›</button></div>
    ${recent.length ? `<label>Hoặc chọn tên đã dùng trên máy này</label><div class="recent">${recent.map((p) => `<button data-k="${esc(keyOf(p.name, p.class))}"><span class="av" style="background:${color(p.name)}">${esc(initials(p.name))}</span>${esc(p.name)} · ${esc(p.class)}</button>`).join('')}</div>` : ''}
    <div class="netbox" id="lgNet">${api ? (net.connected ? `🟢 Đã kết nối máy giáo viên (${esc(net.teacher.room || '')})` : '🟠 Chưa thấy máy giáo viên. Em vẫn làm bài bình thường, kết quả sẽ tự gửi khi kết nối được.') : 'Đang chạy ở chế độ một máy.'}</div>
  </div></div>`;
  const go = (name, cls, school) => {
    name = name.trim().replace(/\s+/g, ' '); cls = cls.trim().toUpperCase();
    if (name.split(' ').length < 2) return toast('Hãy nhập đầy đủ họ và tên');
    if (!cls) return toast('Hãy nhập lớp');
    const lk = keyOf(name, cls), acc = Object.keys(profiles).find((x) => x !== lk && profiles[x].u === x && keyOf(profiles[x].name || '', profiles[x].class || '') === lk), k = acc || lk; // em đã có tài khoản → dùng hồ sơ tài khoản
    me = track(profiles[k] ? mergeProf(profiles[k], acc && profiles[lk]) : newProfile(name, cls, school));
    sessionStorage.setItem('thl.ic3.me', k);
    if (school) me.school = school;
    me.lastLogin = Date.now(); save();
    sessionStorage.setItem('thl.ic3.me', k);
    viewHome();
  };
  $('#lgGo').onclick = () => go($('#lgName').value, $('#lgClass').value, $('#lgSchool').value.trim());
  app.querySelectorAll('.recent button').forEach((b) => (b.onclick = () => { const p = profiles[b.dataset.k]; go(p.name, p.class, p.school); }));
  app.querySelectorAll('.field').forEach((f) => f.addEventListener('keydown', (e) => e.key === 'Enter' && $('#lgGo').click()));
  setTimeout(() => $('#lgName').focus(), 50);
}
function drawMe() {
  const b = $('#me'); b.hidden = false;
  const L = levelInfo(me.xp);
  b.innerHTML = `<span class="av" style="background:${color(me.name)}">${esc(initials(me.name))}</span>${esc(me.name)} · ${esc(me.class)} · Cấp ${L.lv}`;
  b.onclick = async () => { if (await sure('Đăng xuất?', 'Đăng xuất để bạn khác đăng nhập trên máy này.', 'Đăng xuất')) { if (new URLSearchParams(location.search).has('embed') && window.parent !== window) { parent.postMessage('ic3-logout', '*'); return; } location.href = '../login.html?out'; } };
}

// ================= TRANG CHÍNH =================
let curLevel = +(sessionStorage.getItem('thl.ic3.level') || 1), curSubj = sessionStorage.getItem('thl.ic3.subj') || '', curArea = sessionStorage.getItem('thl.ic3.area') || 'practice';
// môn mặc định theo lớp của em: 3–5 → IC3 Spark, 6–8 → IC3 GS6, 9–12 → Tin học
const subjForClass = (c) => { const g = parseInt(String(c || ''), 10); return g >= 3 && g <= 5 ? 'spark' + (g - 2) : g >= 6 && g <= 8 ? 'gs' + (g - 5) : g >= 9 && g <= 12 ? 'tin' + g : 'gs1'; };
const ring = (v, c, size = 64) => { const r = 26, C = 2 * Math.PI * r; return `<div class="ring"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#eee" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(v / 1000) * C} ${C}"/></svg><b>${v || '–'}</b></div>`; };
function viewHome() {
  setTimeout(() => (/^#(bai|hoc)=/.test(location.hash) ? openTask() : resumeDraft()), 60);
  activity = 'Đang ở trang chủ'; drawMe();
  const L = levelInfo(me.xp), C = 2 * Math.PI * 42;
  const wrongN = Object.keys(me.wrong).filter((id) => QBY[id]).length, nb = BADGES.filter((b) => me.badges[b.id]).length;
  const mine = SUBJECTS.find((x) => x.id === subjForClass(me.class)) || SUBJECTS[0];
  const cnt = (id, les) => TS.sets.filter((t) => subjOf(t).id === id && isLesson(t) === les).length;
  // đề thầy cô giao: đề có hạn mà em chưa làm lên đầu (hạn gần nhất trước), rồi tới đề mới nhất
  const today = localDay(), undone = (t) => !(('T-' + t.id) in (me.best || {}));
  const fresh = TS.sets.filter((t) => !isLesson(t)).sort((a, b) => (+(b.due && undone(b) && 1) || 0) - (+(a.due && undone(a) && 1) || 0) || (a.due && b.due && undone(a) ? a.due.localeCompare(b.due) : 0) || (b.updated || b.at || 0) - (a.updated || a.at || 0)).slice(0, 4);
  const dueTag = (t) => { if (!t.due) return ''; if (!undone(t)) return '<em class="due ok">✓ Đã làm</em>'; const d = Math.round((new Date(t.due) - new Date(today)) / 864e5); return d < 0 ? '<em class="due late">Quá hạn</em>' : `<em class="due ${d <= 2 ? 'soon' : ''}">⏰ ${d === 0 ? 'Hạn hôm nay' : d === 1 ? 'Hạn ngày mai' : 'Hạn ' + t.due.split('-').reverse().slice(0, 2).join('/')}</em>`; };
  const st = window.THLXP ? THLXP.state() : null, embed = new URLSearchParams(location.search).has('embed');
  const qd = st ? st.quests.filter((x) => x.done).length : 0;
  app.innerHTML = `<div class="wrap home2">
    <div class="h-top">
      <div class="card prof">
        <div class="lvl"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="#ffd60a" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(L.cur / L.need) * C} ${C}"/></svg><div><span>CẤP</span><b>${L.lv}</b></div></div>
        <div style="flex:1;position:relative;z-index:1;min-width:0"><h2>${esc(me.name)}</h2><div class="title">${esc(L.title)} · Lớp ${esc(me.class)}${me.school ? ' · ' + esc(me.school) : ''}</div>
          <div class="xpbar"><i style="width:${(L.cur / L.need) * 100}%"></i></div><div class="xpnext">${L.max ? 'Đã đạt cấp cao nhất!' : `${L.cur}/${L.need} XP tới Cấp ${L.lv + 1}`}</div>
          <div class="stats"><span>⭐ ${me.xp} XP</span><span>🔥 ${me.streak} ngày</span><span>🎖 ${nb}/${BADGES.length}</span><span>✔ ${me.st.answered} câu</span></div></div>
      </div>
      <div class="card daily">${st ? `<div class="dh"><b>🎯 Nhiệm vụ hôm nay</b><span>${qd}/${st.quests.length}</span></div>
        <div class="dlist">${st.quests.map((x) => `<button class="dq ${x.done ? 'done' : ''}" data-go="${x.go}" ${embed && x.go !== 'ic3' ? 'disabled' : ''}><i>${x.ic}</i><span><b>${esc(x.t)}</b><u><s style="width:${(x.have / x.need) * 100}%"></s></u></span><em>${x.done ? '✓' : `+${x.xp}`}</em></button>`).join('')}</div>
        <div class="dfoot">${st.bonus ? '🎁 Đã nhận thưởng cả ngày!' : `🎁 Xong cả ${st.quests.length} nhiệm vụ: +${THLXP.BONUS} XP`} · hôm nay +${st.xpToday} XP</div>` : '<p class="muted">Đang tải nhiệm vụ…</p>'}</div>
    </div>
    <div class="h-mid">
      <button class="card cont" data-sj="${mine.id}" style="--c:${mine.c}">${cover(mine, 'big')}<span><small>📖 TIẾP TỤC HỌC · LỚP ${esc(me.class)}</small><b>${esc(mine.n)}</b><em>${mine.k}${cnt(mine.id, false) ? ` · ${cnt(mine.id, false)} đề` : ''}${cnt(mine.id, true) ? ` · ${cnt(mine.id, true)} bài giảng` : ''}</em><i class="go">Vào học ›</i></span></button>
      ${NOTI.map((n) => `<div class="card noti">📌 <b>${esc(n.title)}</b><p>${esc(n.notice)}</p></div>`).join('')}<div class="card newsets"><h4>🆕 Đề mới của thầy cô</h4>${OFF.map((t) => `<button data-off="1"><b>💼 ${esc(t.title)}</b><small>Dự án Office · ${(t.office || []).length + (t.officeCustom || []).length} dự án ${dueTag(t)}</small><i>›</i></button>`).join('')}${fresh.length || OFF.length ? fresh.map((t) => `<button data-set="${esc(t.id)}"><b>${esc(t.title)}</b><small>${esc(subjOf(t).n)} · ${(t.qs || []).length} câu ${dueTag(t)}</small><i>›</i></button>`).join('') : '<p class="muted">Chưa có đề mới. Kết nối máy thầy cô để nhận đề.</p>'}</div>
      <div class="tiles">
        <button class="tile" id="qaWrong">${wrongN ? `<span class="pill">${wrongN}</span>` : ''}<i>🧠</i><b>Ôn câu sai</b><small>${wrongN ? `${wrongN} câu cần ôn` : 'Chưa có câu sai'}</small></button>
        <button class="tile" id="qaLb"><i>🏆</i><b>Bảng xếp hạng</b><small>So XP với lớp</small></button>
        <button class="tile" id="qaBadge"><i>🎖</i><b>Huy hiệu</b><small>${nb}/${BADGES.length} đã mở</small></button>
        ${embed ? '' : '<button class="tile" id="qaMore"><i>🚀</i><b>Kiếm thêm XP</b><small>Gõ phím, Lập trình, Văn phòng…</small></button>'}
      </div>
    </div>
    ${hocArea()}
    ${subjectArea()}
  </div>`;
  bindSubjectArea(); bindHoc();
  app.querySelector('.cont').onclick = () => { curSubj = mine.id; sessionStorage.setItem('thl.ic3.subj', curSubj); viewSubject(); };
  app.querySelectorAll('[data-off]').forEach((b) => (b.onclick = () => (location.href = '../office/practice.html#giao')));
  app.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => { const t = TS.sets.find((x) => x.id === b.dataset.set); if (!t) return; curSubj = subjOf(t).id; sessionStorage.setItem('thl.ic3.subj', curSubj); viewSubject(); }));
  app.querySelectorAll('.dq').forEach((b) => (b.onclick = () => { const g = b.dataset.go; if (g === 'ic3') { app.querySelector('.cont').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; } location.href = THLXP.link(g, 1); }));
  $('#qaWrong').onclick = () => startNotebook();
  $('#qaLb').onclick = () => viewLeaderboard();
  $('#qaBadge').onclick = () => viewBadges();
  if ($('#qaMore')) $('#qaMore').onclick = () => (location.href = '../index.html');
}
// ---- Ôn luyện / Bài giảng theo môn & chủ đề (đề, bài giảng đều do thầy cô tải lên) ----
// ---- Trang chủ: kệ sách các môn. Bấm một cuốn → trang riêng của môn (đề + bài giảng theo chủ đề) ----
let shelfTab = '';
function subjectArea() {
  const n = (id, les) => TS.sets.filter((t) => subjOf(t).id === id && isLesson(t) === les).length;
  const other = TS.sets.filter((t) => subjOf(t) === OTHER).length;
  const mine = subjForClass(me.class), myG = (GROUPS.find((g) => g.subs.some((x) => x.id === mine)) || GROUPS[1]).n;
  const tab = shelfTab || myG, G = GROUPS.find((g) => g.n === tab) || GROUPS[1];
  const book = (x) => { const a = n(x.id, false), b = n(x.id, true); return `<button data-sj="${x.id}" class="book ${x.id === mine ? 'mine' : ''}" style="--c:${x.c}">${cover(x)}${a + b ? `<i class="bk-n">${a + b}</i>` : ''}<b>${x.n}</b><small>${x.k}${a ? ` · ${a} đề` : ''}${b ? ` · ${b} bài giảng` : ''}</small></button>`; };
  return `<div class="shelf-h"><h2 class="h2">📚 Thư viện sách</h2><div class="shelf-tabs">${GROUPS.map((g) => `<button data-tab="${g.n}" class="${g.n === tab ? 'on' : ''}">${g.n}${g.n === myG ? ' <small>cấp của em</small>' : ''}</button>`).join('')}${other ? `<button data-tab="other" class="${tab === 'other' ? 'on' : ''}">Khác</button>` : ''}</div></div>
    <div class="sjtabs books shelf" id="sjTabs">${tab === 'other' ? book(OTHER) : G.subs.map(book).join('')}</div>`;
}
function bindSubjectArea() {
  app.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { shelfTab = b.dataset.tab; const box = app.querySelector('.shelf-h'); box.nextElementSibling.remove(); box.outerHTML = subjectArea(); bindSubjectArea(); }));
  $('#sjTabs').onclick = (e) => { const b = e.target.closest('[data-sj]'); if (!b) return; curSubj = b.dataset.sj; sessionStorage.setItem('thl.ic3.subj', curSubj); viewSubject(); };
}
// lịch sử làm đề của em (lưu trong hồ sơ, tối đa 40 lần gần nhất)
const tries = (id) => (me.hist || []).filter((h) => h.id === id);
function viewSubject() {
  const sj = SUBJECTS.find((x) => x.id === curSubj) || OTHER;
  activity = 'Đang xem ' + sj.n;
  const ALL = TS.sets.filter((t) => subjOf(t).id === sj.id), SETS = ALL.filter((x) => !isLesson(x)), LES = ALL.filter(isLesson);
  if (curArea === 'lessons' && !LES.length && SETS.length) curArea = 'practice';
  const list = curArea === 'lessons' ? LES : SETS;
  const card = (x) => {
    if (isLesson(x)) return `<div class="card tset les"><div class="tsi">🎞️</div><div style="flex:1;min-width:0"><h3>${esc(x.title)}</h3><small>${x.slides.length} trang${me.best['B-' + x.id] ? ' · ✓ đã học' : ''}</small></div><div class="acts"><button class="btn sm" data-ls="${x.id}">▶ Học bài</button></div></div>`;
    const T = tries(x.id), best = me.best['T-' + x.id];
    return `<div class="card tset"><div class="tsi">📝</div><div style="flex:1;min-width:0"><h3>${esc(x.title)}</h3><small>${x.qs.length} câu${x.exam && x.time ? ` · ${x.time} phút` : ''}${T.length ? ` · đã làm ${T.length} lần` : ' · chưa làm'}</small></div>
      <div class="acts">${best !== undefined ? `<button class="btn sm best" data-hi="${x.id}" title="Xem bài làm điểm cao nhất">🏆 ${best}/1000</button>` : ''}${T.length ? `<button class="btn sm ghost" data-hs="${x.id}">🕘 Lịch sử</button>` : ''}${x.practice ? `<button class="btn sm ghost" data-tp="${x.id}">📘 Luyện tập</button>` : ''}${x.exam ? `<button class="btn sm" data-tx="${x.id}">📝 Kiểm tra</button>` : ''}</div></div>`;
  };
  const topics = sj.topics.map((t) => ({ t, l: list.filter((x) => x.topic === t.id) })).filter((x) => x.l.length), loose = list.filter((x) => !sj.topics.some((t) => t.id === x.topic));
  app.innerHTML = `<div class="subjpage">
    <div class="sjhead" style="--c:${sj.c}"><button class="btn sm ghost" id="sjBack">‹ Kệ sách</button>${cover(sj, 'big')}<div><h1>${esc(sj.n)}</h1><p class="muted">${sj.k || ''}${sj.k ? ' · ' : ''}${SETS.length} đề ôn luyện · ${LES.length} bài giảng</p>
      <div class="area-seg"><button data-ar="practice" class="${curArea === 'practice' ? 'on' : ''}">📝 Ôn luyện (${SETS.length})</button><button data-ar="lessons" class="${curArea === 'lessons' ? 'on' : ''}">🎞️ Bài giảng (${LES.length})</button></div></div></div>
    ${bankBox(sj)}${list.length ? topics.map((x) => `<h3 class="tph">${esc(x.t.n)}</h3><div class="tsets">${x.l.map(card).join('')}</div>`).join('') + (loose.length ? `<h3 class="tph">${topics.length ? 'Tổng hợp' : ''}</h3><div class="tsets">${loose.map(card).join('')}</div>` : '')
      : `<div class="card sjempty"><div style="font-size:52px">${curArea === 'lessons' ? '🎞️' : '📝'}</div><h3>${curArea === 'lessons' ? 'Chưa có bài giảng' : 'Chưa có đề ôn luyện'}</h3><p class="muted">Khi thầy cô xuất bản, ${curArea === 'lessons' ? 'bài giảng' : 'đề'} sẽ tự hiện ở đây${sj.topics.length ? ', xếp theo từng chủ đề' : ''}.</p>${TS.cloudErr ? `<p class="muted">☁️ ${esc(TS.cloudErr)}</p>` : ''}</div>`}</div>`;
  $('#sjBack').onclick = () => viewHome();
  bindBank(sj);
  app.querySelectorAll('[data-ar]').forEach((b) => (b.onclick = () => { curArea = b.dataset.ar; sessionStorage.setItem('thl.ic3.area', curArea); viewSubject(); }));
  app.querySelectorAll('[data-tp]').forEach((b) => (b.onclick = () => startSet(b.dataset.tp, 'practice')));
  app.querySelectorAll('[data-tx]').forEach((b) => (b.onclick = () => startSet(b.dataset.tx, 'exam')));
  app.querySelectorAll('[data-hs]').forEach((b) => (b.onclick = () => viewHistory(b.dataset.hs)));
  app.querySelectorAll('[data-hi]').forEach((b) => (b.onclick = () => { const T = tries(b.dataset.hi); const h = T.reduce((m, x) => (!m || x.score > m.score ? x : m), null); h ? viewAttempt(h) : toast('Chưa lưu chi tiết bài làm điểm cao nhất'); }));
  app.querySelectorAll('[data-ls]').forEach((b) => (b.onclick = () => { const x = TS.sets.find((y) => y.id === b.dataset.ls); if (!x) return; lessonCSS(); activity = 'Đang học bài: ' + x.title; drawMe(); if (api && api.eco) api.eco({ op: 'open', id: x.id }).catch(() => {}); showLesson(x, x.base, { onDone: () => { if (!me.best['B-' + x.id]) { me.best['B-' + x.id] = 1; me.xp += 20; save(); toast('🎉 Học xong bài – +20 XP'); } if (api && api.eco) api.eco({ op: 'done', id: x.id }).then((r) => r.ok && (r.a ? toast(`🪙 Học xong bài: +${r.a} IT Coin`, 3500) : r.why && toast(r.why, 4500))).catch(() => {}); viewSubject(); } }); }));
}
// ---- Tự luyện với ngân hàng có sẵn (IC3 GS6 Level 1, 2) – không cần chờ thầy cô giao đề ----
const lvOf = (sj) => ({ gs1: 1, gs2: 2 }[sj.id] || 0);
function bankBox(sj) {
  const L = lvOf(sj); if (!L || curArea === 'lessons') return '';
  const b = (k) => (me.best || {})[`L${L}-${k}`], mock = b('MOCK');
  const weak = DOMAINS.filter((d) => b('D' + d.id) !== undefined).sort((x, y) => b('D' + x.id) - b('D' + y.id))[0];
  return `<section class="bank-box"><div class="bk-top"><button class="bk-mock" id="bkMock"><b>Thi thử IC3 GS6 Level ${L}</b><span>${MOCK_N} câu · 50 phút · chia đều 7 chủ đề · đạt từ ${PASS}</span><em>${mock === undefined ? 'Em chưa thi lần nào' : `Điểm cao nhất: ${mock}/1000`}</em></button>
      <button class="bk-chal" id="bkChal"><b>Thử thách 60 giây</b><span>Trả lời nhanh, giữ chuỗi đúng để nhân điểm</span><em>${me.st.chBest ? `Kỉ lục: ${me.st.chBest}` : 'Chưa có kỉ lục'}</em></button></div>
    <h3 class="tph">Luyện từng chủ đề <small>mỗi lượt 10 câu, ưu tiên câu em chưa gặp</small></h3>
    <div class="bk-doms">${DOMAINS.map((d) => { const v = b('D' + d.id); return `<button data-dom="${d.id}" style="--c:${d.c}"><i>${d.icon}</i><b>${d.name}</b><span class="bk-bar"><u style="width:${(v || 0) / 10}%"></u></span><small>${v === undefined ? 'Chưa luyện' : `Cao nhất ${v}/1000`}${weak && weak.id === d.id && v < PASS ? ' · nên ôn lại' : ''}</small></button>`; }).join('')}</div></section>${TS.sets.length ? '<h3 class="tph">Đề của thầy cô</h3>' : ''}`;
}
function bindBank(sj) {
  const L = lvOf(sj); if (!L || !$('#bkMock')) return; const go = (f) => () => { curLevel = L; sessionStorage.setItem('thl.ic3.level', L); f(); };
  $('#bkMock').onclick = go(startMock); $('#bkChal').onclick = go(viewChallenge);
  app.querySelectorAll('[data-dom]').forEach((x) => (x.onclick = go(() => startDomain(+x.dataset.dom, 'practice'))));
}
// danh sách các lần làm một đề
function viewHistory(id) {
  const x = TS.sets.find((y) => y.id === id), T = tries(id), best = Math.max(...T.map((h) => h.score));
  app.innerHTML = `<div class="subjpage"><div class="backrow"><button class="btn sm ghost" id="bk">‹ Quay lại</button><h2 class="h2" style="margin:0">🕘 Lịch sử: ${esc(x ? x.title : T[0].title)}</h2></div>
    <div class="card hist">${T.map((h, k) => `<div class="hrow ${h.score === best ? 'top' : ''}"><b>Lần ${T.length - k}</b><span>${new Date(h.t).toLocaleString('vi-VN')}</span><span>${h.mode === 'exam' ? 'Kiểm tra' : 'Luyện tập'}</span><span>${h.correct}/${h.total} câu · ${fmt(h.dur)}</span><em class="${h.score >= PASS ? 'ok' : 'no'}">${h.score}/1000${h.score === best ? ' 🏆' : ''}</em><button class="btn sm ghost" data-k="${k}">Xem lại</button></div>`).join('')}</div></div>`;
  $('#bk').onclick = () => viewSubject();
  app.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => viewAttempt(T[+b.dataset.k], () => viewHistory(id))));
}
// xem lại một lần làm: câu hỏi, em chọn gì, đáp án đúng
function viewAttempt(h, back = () => viewSubject()) {
  const x = TS.sets.find((y) => y.id === h.id), byId = new Map(((x && x.qs) || []).map((q) => [q.id, q]));
  app.innerHTML = `<div class="subjpage"><div class="backrow"><button class="btn sm ghost" id="bk">‹ Quay lại</button><h2 class="h2" style="margin:0">${esc(h.title)}</h2></div>
    <div class="card hsum"><b class="${h.score >= PASS ? 'ok' : 'no'}">${h.score}/1000</b><span>${h.correct}/${h.total} câu đúng · ${fmt(h.dur)} · ${new Date(h.t).toLocaleString('vi-VN')}</span></div>
    <div class="review">${h.a.map(([qid, a, ok], i) => { const q = byId.get(qid); if (!q) return `<div class="card rv"><div class="q">${i + 1}. (câu này thầy cô đã xoá khỏi đề)</div></div>`;
      return `<div class="card rv ${ok ? '' : 'no'}"><div class="q">${i + 1}. ${rich(q.q)}</div><div class="a">${ok ? '✅ Đúng' : '❌ Sai'}<br><b>Em chọn:</b> ${esc(givenText(q, a))}${ok ? '' : `<br><b>Đáp án đúng:</b> ${esc(answerText(q))}`}${q.e && !ok ? '<br><i>💡 ' + rich(q.e) + '</i>' : ''}</div></div>`; }).join('')}</div></div>`;
  $('#bk').onclick = back;
}
function startDomain(d, mode) {
  const dom = DOMAINS[d - 1];
  const qs = deal(BANK[curLevel].filter((q) => q.d === d), mode === 'exam' ? 0 : 10);
  startQuiz({ key: `L${curLevel}-D${d}`, title: `Chủ đề ${d}: ${dom.name} – Level ${curLevel}`, mode, level: curLevel, domainId: d, qs, time: mode === 'exam' ? qs.length * 90 : 0 });
}
// rút câu: chia đều 7 chủ đề, đủ dạng câu, ưu tiên câu chưa gặp và câu từng sai (pick.js)
function deal(pool, n) { const L = pickQs(pool, n, { who: whoOf(me), wrong: me.wrong }); noteSeen(whoOf(me), L); return L; }
const MOCK_N = 45; // như đề IC3 GS6 thật: 45 câu, 50 phút
function startMock() {
  const qs = deal(BANK[curLevel], MOCK_N);
  startQuiz({ key: `L${curLevel}-MOCK`, title: `Thi thử IC3 GS6 – Level ${curLevel}`, mode: 'exam', level: curLevel, domainId: null, qs, time: 50 * 60 });
}
function startNotebook() {
  const ids = Object.keys(me.wrong).filter((id) => QBY[id]);
  if (!ids.length) return toast('🎉 Sổ tay trống: em chưa có câu sai nào cần ôn!');
  startQuiz({ key: 'NOTEBOOK', title: `Ôn câu sai (${ids.length} câu)`, mode: 'review', level: 0, domainId: null, qs: shuffle(ids.map((id) => QBY[id])).slice(0, 20), time: 0 });
}

// ================= HIỂN THỊ CÂU HỎI =================
// ================= LÀM BÀI =================
let S = null, timerIv = null, liveTask = null; // liveTask: bài thầy cô đang giao
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); // mã của một lượt làm bài: gửi lại bao nhiêu lần cũng là một bài
// ---------- bài kiểm tra đang làm dở: cất sau mỗi thao tác, tắt máy mở lại làm tiếp. Đồng hồ vẫn chạy theo giờ thật ----------
const DKEY = () => 'thl.ic3.nhap.' + (sessionStorage.getItem('thl.ic3.me') || (me ? keyOf(me.name, me.class) : ''));
function draft() { if (!S || S.mode !== 'exam' || S.done) return; store.set(DKEY(), { v: 1, rid: S.rid, task: S.task, key: S.key, title: S.title, level: S.level, domainId: S.domainId, time: S.time, set: S.set ? S.set.id : '', q: S.qs.map((q) => q.id), st: S.st.map(({ ans, perm, touched }) => ({ ans, perm, touched })), idx: S.idx, flags: [...S.flags], sk: [...S.sk], t0: S.t0, at: Date.now() }); }
const undraft = () => { try { localStorage.removeItem(DKEY()); } catch {} };
let asking = false;
async function resumeDraft() {
  const d = store.get(DKEY(), null); if (!d || !me || asking || S && !S.done && document.querySelector('.player')) return; if (Date.now() - d.at > 7 * 864e5) return undraft();
  const set = d.set ? TS.sets.find((x) => x.id === d.set) : null; if (d.set && !set) return; // đề của thầy cô chưa về máy: lát nữa hỏi lại
  const src = d.set ? new Map(set.qs.map((q) => [q.id, { ...q, d: 0, _base: set.base, _set: set.id }])) : new Map(Object.entries(QBY)), qs = d.q.map((id) => src.get(id)); if (!qs.length || qs.some((q) => !q)) return undraft();
  const cfg = { key: d.key, title: d.title, mode: 'exam', level: d.level, domainId: d.domainId, qs, time: d.time, task: d.task, ...(set ? { set } : {}) }, back = { rid: d.rid, st: d.st.map((x) => ({ ...x })), idx: Math.min(d.idx, qs.length - 1), flags: new Set(d.flags), sk: new Set(d.sk || []), t0: d.t0 };
  const left = d.time ? d.time - Math.floor((Date.now() - d.t0) / 1000) : 1, n = d.st.filter((x) => x.touched).length;
  if (left <= 0) { startQuiz(cfg, back); return; } // hết giờ trong lúc máy tắt: đồng hồ tự nộp phần đã làm
  asking = true; const go = await sure('Làm tiếp bài đang dở?', `“${d.title}”: em đã trả lời ${n}/${qs.length} câu${d.time ? `, còn ${fmt(left)}` : ''}.`, 'Làm tiếp'); asking = false;
  if (go) startQuiz(cfg, back); else if (await sure('Bỏ bài này?', 'Phần em đã làm sẽ không được lưu và không gửi cho thầy cô.', 'Bỏ bài', true)) undraft();
}
function startQuiz(cfg, back) { // back: bài thi đang làm dở, mở lại
  clearInterval(timerIv);
  S = { ...cfg, sk: new Set(), skOpen: false, skBig: false, st: cfg.qs.map(() => ({})), idx: 0, flags: new Set(), checked: [], t0: Date.now(), combo: 0, maxCombo: 0, xp: 0, rid: uid(), done: false, hl: {}, ...back };
  loadHelp(cfg.qs.map((q) => q.id));
  draft(); if (S.time) timerIv = setInterval(tickTimer, 1000);
  drawPlayer();
}
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function tickTimer() { if (eyesAt) return; /* đang nhìn lên bảng: đồng hồ dừng */
  const left = S.time - Math.floor((Date.now() - S.t0) / 1000);
  const t = $('#timer'); if (t) { t.textContent = '⏱ ' + fmt(Math.max(0, left)); t.classList.toggle('low', left <= 60); }
  if (left <= 0) { clearInterval(timerIv); toast('⏰ Hết giờ! Bài làm được nộp tự động.'); finishQuiz(); }
}
// ---------- bảng vẽ hiểu đề (sketch-*.js): ôn luyện xem thoải mái, bài kiểm tra tối đa SK_MAX câu mỗi lượt, đề chính thức và đấu trường không có ----------
const SK_MAX = 3;
let sketch = null;
// ---------- hiểu bài: nội dung hỗ trợ thầy cô đã duyệt, Byte, bài học trải nghiệm (thư mục learn/) ----------
let HELP = {}, HCFG = {}, dec = null; const LES_OF = Object.fromEntries(Object.entries(LESSONS).flatMap(([k, x]) => x.qs.map((q) => [q, k])));
async function loadHelp(ids) { if (!api || !api.help || !ids.length) return; const r = await api.help(ids).catch(() => null); if (!r) return; HCFG = r.cfg || {}; for (const id of ids) { if (r.H[id]) HELP[id] = r.H[id]; else delete HELP[id]; } if (S && document.querySelector('.player')) skButton(); }
const canAsk = () => !!(S && !(S.set && S.set.hidden) && (S.mode !== 'exam' || HCFG.exam === 1)); // đề chính thức không có; bài kiểm tra chỉ có khi thầy cô bật
const helpCfg = () => (S.mode === 'exam' ? { ...HCFG, scene: 0, sim: 0, hint: 0, real: 0 } : HCFG); // trong bài kiểm tra chỉ giúp đọc đề
const hl = (id) => ((S.hl = S.hl || {})[id] = S.hl[id] || { u: [], t: [] }), usedHelp = (id) => (k, t) => { if (!S) return; const x = hl(id); if (!x.u.includes(k)) x.u.push(k); if (t && !x.t.includes(t)) x.t.push(t); };
function closeDec() { if (dec) dec.stop(); dec = null; const P = $('.player'), H = $('.sk-host'); if (H && !S.skOpen) H.remove(); if (P && !S.skOpen) P.classList.remove('sk-on', 'sk-big'); }
function openDec(page = 'home', pick, retry) {
  const q = S.qs[S.idx], P = $('.player'); if (!P || !canAsk()) return; closeSketch(); closeDec(); const H = document.createElement('div'); H.className = 'sk-host'; P.appendChild(H); P.classList.add('sk-on'); const le = HELP[q.id] && HELP[q.id].les;
  dec = mountDecoder(H, { q, h: HELP[q.id], cfg: helpCfg(), page, pick, retry, read: readText(q, txt), use: usedHelp(q.id), sketch: skOf(q) ? () => { closeDec(); openSketch(); skButton(); } : null, scene: le ? async () => (await import('./learn/lesson.js')).openScene(LESSONS[le].scene) : null, sim: le ? async () => { const L = await import('./learn/lesson.js'), [e, t] = LESSONS[le].sim; const id = q.id; L.openLab(e, { task: t, mode: 'huongdan', onDone: (_e, _t, _m, ok) => { if (S) hl(id).m = ok ? 1 : 0; } }); } : null, close: () => { closeDec(); skButton(); } }); skButton(); if (matchMedia('(max-width: 1000px)').matches) { H.style.scrollMarginTop = '70px'; H.scrollIntoView({ block: 'start' }); } // xếp một cột: phần giải mã nằm dưới câu hỏi, kéo tới cho em thấy
}
// một câu tương đương: kiểm xem em đã hiểu hay chỉ nhớ đáp án
async function tryEq(q) { const L = await import('./learn/lesson.js'), F = L.sheet('Thử câu tương tự'), x = document.createElement('div'); x.className = 'lr-m'; F.body.appendChild(x); const s = S; L.askOne(x, HELP[q.id].eq, (ok) => { if (s) { s.hl = s.hl || {}; (s.hl[q.id] = s.hl[q.id] || { u: [], t: [] }).e = ok ? 1 : 0; } F.close(); }, { next: 'Quay lại bài' }); }
async function goLesson(id, prefer) {
  if (!LESSONS[id]) return; const L = await import('./learn/lesson.js'), who = me; me.hoc = me.hoc || {}; const log = { u: [], t: [] }; let n = 0, ok1 = 0;
  L.openLesson(id, { st: me.hoc[id], prefer, q: (x) => QBY[x] || null, level: () => me.hoc[id], onEvent: (_i, ev, ok) => { if (me !== who) return; const a = levelOf(me.hoc[id]); me.hoc[id] = learnEv(me.hoc[id], ev, ok, Date.now()); const b = levelOf(me.hoc[id]); if (b > a && b > (me.hoc[id].top || 0)) { me.hoc[id].top = b; me.xp += 10; toast(`Bài “${LESSONS[id].t}”: qua mức ${HLV[b - 1]}, +10 XP`, 3500); } if (ev === 'v' || ev === 's') { if (!log.u.includes(ev)) log.u.push(ev); if (ev === 's') log.m = ok ? 1 : log.m || 0; } else { n++; ok1 += ok ? 1 : 0; if (ev === 'a') log.e = ok ? 1 : 0; if (ev === 'o') log.f = ok ? 1 : 0; } save(); },
    onClose: () => { if (me !== who) return; if (api && n) api.submit({ id: uid(), name: me.name, class: me.class, school: me.school || '', level: 0, testId: 'BH-' + id, testTitle: 'Bài học: ' + LESSONS[id].t, mode: 'baihoc', total: n, correct: ok1, score: Math.round((ok1 / n) * 1000), duration: 0, xp: 0, u: me.u || undefined, hl: { ['BH-' + id]: log }, at: Date.now() }).catch(() => {}); if (app.querySelector('.hoc')) viewHome(); } });
}
function hocArea() { // ở trang chủ: tám bài học trải nghiệm, bài nên học xếp trước
  const w = {}; for (const id of Object.keys(me.wrong)) if (LES_OF[id]) w[LES_OF[id]] = (w[LES_OF[id]] || 0) + 1; const N = nextLesson(Object.keys(LESSONS), me.hoc || {}, w, Date.now()), b = backDue(me.back, Date.now()).filter((id) => QBY[id]).length;
  return `<section class="hoc"><h2>${byteSVG('vay')}<span>Học qua trải nghiệm</span>${b ? `<button type="button" class="p" data-back>Ôn ${b} câu tới hạn hôm nay</button>` : ''}<button type="button" data-lab>Phòng thực hành</button></h2><div class="hoc-g">${N.map((x) => `<button type="button" data-hoc="${x.id}" class="${x.due ? 'due' : ''}"><small>${LESSONS[x.id].top}</small><b>${esc(LESSONS[x.id].t)}</b><small>${esc(x.why)}</small><span class="hoc-l" role="img" aria-label="Đã qua ${x.l} trên 5 mức">${HLV.map((_, i) => `<i class="${i < x.l ? 'ok' : ''}"></i>`).join('')}</span></button>`).join('')}</div></section>`;
}
function bindHoc() { app.querySelectorAll('[data-hoc]').forEach((b) => (b.onclick = () => goLesson(b.dataset.hoc))); const l = app.querySelector('[data-lab]'); if (l) l.onclick = async () => (await import('./learn/lesson.js')).openLab(); const k = app.querySelector('[data-back]'); if (k) k.onclick = () => startQuiz({ key: 'NOTEBOOK', title: 'Ôn câu tới hạn', mode: 'review', level: 0, domainId: null, qs: shuffle(backDue(me.back, Date.now()).map((id) => QBY[id]).filter(Boolean)).slice(0, 20), time: 0 }); }
const skOf = (q) => !(S.set && S.set.hidden) && usable(q);
const skFree = (q) => S.mode !== 'exam' || S.sk.has(q.id);
const skLabel = (q) => (S.skOpen ? 'Đóng bảng vẽ' : skFree(q) ? (S.sk.has(q.id) ? 'Xem lại bảng vẽ' : 'Em chưa hiểu đề') : S.sk.size < SK_MAX ? `Em chưa hiểu đề (còn ${SK_MAX - S.sk.size} lần)` : 'Hết 3 lần xem bảng vẽ');
function closeSketch() { if (sketch) sketch.stop(); sketch = null; S.skOpen = false; const P = $('.player'), H = $('.sk-host'); if (H) H.remove(); if (P) P.classList.remove('sk-on', 'sk-big'); }
function openSketch(from = 0) {
  const q = S.qs[S.idx], P = $('.player'); if (!P || !skOf(q)) return false;
  if (!skFree(q) && S.sk.size >= SK_MAX) { toast('Em đã dùng hết 3 lần. Em thử đọc lại đề và tìm từ khoá nhé.'); return false; }
  S.sk.add(q.id); S.skOpen = true; draft(); let H = $('.sk-host'); if (!H) { H = document.createElement('div'); H.className = 'sk-host'; P.appendChild(H); } P.classList.add('sk-on');
  if (sketch) sketch.stop(); sketch = mountSketch(H, q.bd, { base: q._base, from, onBig: (b) => P.classList.toggle('sk-big', b) }); return true;
}
function skButton() {
  const b = $('#skAsk'), q = S.qs[S.idx]; if (!b) return; const D = canAsk(); b.hidden = !D && !skOf(q); if (b.hidden) return; if (!D) { b.textContent = skLabel(q); b.onclick = () => { if (S.skOpen) closeSketch(); else openSketch(); skButton(); }; return; }
  b.classList.add('byte-ask'); b.innerHTML = `${HCFG.byte === 0 ? '' : byteSVG('cho')}<span>${S.skOpen ? 'Đóng bảng vẽ' : dec ? 'Đóng trợ giúp' : 'Em chưa hiểu đề'}</span>`; b.onclick = () => { if (S.skOpen) closeSketch(); else if (dec) closeDec(); else openDec(); skButton(); };
}
function skShort(q) { // đề ngắn hiện trước khi ôn luyện; lúc kiểm tra thì hiện đề gốc
  const t = $('.qhead .qt'); if (!t || S.mode === 'exam' || !skOf(q) || !q.bd.short) return; const full = t.innerHTML; let short = true;
  const put = () => { t.innerHTML = short ? esc(q.bd.short) : full; const b = document.createElement('button'); b.type = 'button'; b.className = 'sk-full'; b.textContent = short ? 'Xem đề gốc' : 'Xem đề ngắn'; b.onclick = () => { short = !short; put(); }; t.appendChild(b); }; put();
}
function drawPlayer() {
  hideMeme(); if (sketch) sketch.stop(); sketch = null; S.skOpen = false; if (dec) dec.stop(); dec = null;
  const q = S.qs[S.idx], st = S.st[S.idx], exam = S.mode === 'exam';
  activity = `Đang làm: ${S.title} – câu ${S.idx + 1}/${S.qs.length}`;
  const answeredN = S.st.filter((s, i) => isAnswered(S.qs[i], s)).length;
  app.innerHTML = `<div class="player">
    <div class="pbar"><button class="btn sm ghost" id="quit">✕ Thoát</button><h2>${esc(S.title)}</h2>${!exam ? `<span class="combo" id="combo">${S.combo >= 2 ? `🔥 Combo x${S.combo}` : ''}</span><span class="timer">⭐ +${S.xp} XP</span>` : ''}${S.time ? `<span class="timer" id="timer">⏱ --:--</span>` : ''}</div>
    <div class="prog"><i style="width:${((exam ? answeredN : S.checked.filter(Boolean).length) / S.qs.length) * 100}%"></i></div>
    <div class="card qbox">
      <div class="qhead"><span class="num">${S.idx + 1}/${S.qs.length}</span><div class="qt">${qText(q)}</div>${exam ? `<button class="flag ${S.flags.has(S.idx) ? 'on' : ''}" id="flag" title="Đánh dấu để xem lại">🚩</button>` : ''}</div>
      <div class="qbody" id="qbody"></div>
      <div class="qfoot">${skOf(q) || !(S.set && S.set.hidden) ? '<button class="btn sk-ask" id="skAsk" hidden></button>' : ''}${exam ? `<button class="btn ghost" id="prev" ${S.idx ? '' : 'disabled'}>‹ Câu trước</button><span class="sp"></span><button class="btn ghost" id="next" ${S.idx < S.qs.length - 1 ? '' : 'disabled'}>Câu sau ›</button><button class="btn red" id="submit">Nộp bài</button>`
        : `<span class="muted" id="hint">${q.d ? `${DOMAINS[q.d - 1].icon} ${DOMAINS[q.d - 1].name}` : '📚 Đề của thầy cô'}</span><span class="sp"></span><span class="kb"><kbd>1</kbd>–<kbd>4</kbd> chọn · <kbd>Enter</kbd> kiểm tra / câu tiếp</span><button class="btn" id="check">Kiểm tra</button>`}</div>
    </div>
    <div class="side"><div class="card outline"><h4>Danh sách câu</h4><div class="qgrid">${S.qs.map((qq, i) => { const c = exam ? (isAnswered(qq, S.st[i]) && S.st[i].touched ? 'ans' : '') : S.checked[i] === undefined ? '' : S.checked[i] ? 'ok' : 'no'; return `<button data-i="${i}" class="${c} ${i === S.idx ? 'cur' : ''} ${S.flags.has(i) ? 'fl' : ''}">${i + 1}</button>`; }).join('')}</div>
      <div class="legend">${exam ? '<span>■ đã trả lời</span><span>🚩 đánh dấu</span>' : '<span style="color:#34c759">■ đúng</span><span style="color:#ff3b30">■ sai</span>'}</div></div>
      <div class="card outline tipc" id="tip"><h4>💡 Mẹo</h4><div class="muted" style="font-size:13.5px;line-height:1.5">${exam ? 'Bài kiểm tra chỉ chấm khi nộp. Đạt từ 700/1000 là vượt qua. Câu chưa chắc thì đánh dấu 🚩 để quay lại.' : 'Đọc kỹ những chữ được <b>in đậm</b>, <mark class="qhl">tô sáng</mark> hoặc tô màu – đó là ý quan trọng. Chọn xong bấm <b>Kiểm tra</b> để xem lời giải ở đây.'}</div></div>
    </div></div>`;
  const body = $('#qbody');
  body.appendChild(renderQ(q, st, () => { st.touched = true; if (exam) { refreshGrid(); draft(); } })); draft();
  if (S.checked[S.idx] !== undefined) { st.locked = true; st.reveal && st.reveal(); showFeedback(q, S.checked[S.idx]); swapToNext(); }
  skShort(q); skButton();
  if (S.time) tickTimer();
  $('#quit').onclick = async () => { if (await sure('Thoát bài làm?', 'Kết quả bài này sẽ không được lưu.', 'Thoát', true)) { S.done = true; undraft(); clearInterval(timerIv); hideMeme(); viewHome(); } };
  app.querySelectorAll('.qgrid button').forEach((b) => (b.onclick = () => { S.idx = +b.dataset.i; drawPlayer(); }));
  if (exam) {
    $('#prev').onclick = () => { S.idx--; drawPlayer(); };
    $('#next').onclick = () => { S.idx++; drawPlayer(); };
    $('#flag').onclick = () => { S.flags.has(S.idx) ? S.flags.delete(S.idx) : S.flags.add(S.idx); drawPlayer(); draft(); };
    $('#submit').onclick = async () => { const left = S.qs.filter((qq, i) => !(isAnswered(qq, S.st[i]) && S.st[i].touched)).length; if (await sure('Nộp bài?', left ? `Còn ${left} câu chưa trả lời. Em vẫn muốn nộp bài?` : 'Em đã trả lời hết. Nộp bài và xem kết quả nhé!', 'Nộp bài', true)) finishQuiz(); };
  } else $('#check').onclick = () => checkPractice();
}
function refreshGrid() { app.querySelectorAll('.qgrid button').forEach((b) => { const i = +b.dataset.i; b.classList.toggle('ans', isAnswered(S.qs[i], S.st[i]) && !!S.st[i].touched); }); const n = S.st.filter((s, i) => isAnswered(S.qs[i], s) && s.touched).length; $('.prog i').style.width = (n / S.qs.length) * 100 + '%'; }
function showFeedback(q, ok) {
  const b = $('#qbody'); b.insertAdjacentHTML('beforeend', `<div class="feedback ${ok ? 'ok' : 'no'}"><b>${ok ? '✅ Chính xác!' : '❌ Chưa đúng.'}</b> ${ok ? '' : `Đáp án đúng: <b>${esc(answerText(q))}</b>`}</div>`); b.scrollTop = b.scrollHeight;
  // lời giải / mẹo (thầy cô soạn hoặc AI viết sẵn trong đề) hiện ở thẻ bên phải
  const t = $('#tip'); if (t && !ok) { t.classList.add('on', 'no'); t.innerHTML = `<h4>${q.e ? '💡 Lời giải' : '💡 Mẹo'}</h4><div class="tipb">${q.e ? rich(q.e) : `Đáp án đúng là <b>${esc(answerText(q))}</b>. Hãy đọc lại câu hỏi, gạch chân từ khoá rồi so với từng phương án để thấy vì sao.`}</div>`; }
  const H = HELP[q.id]; if (t && H && canAsk() && (!ok || (S.hl && S.hl[q.id] && S.hl[q.id].u.length))) { t.classList.add('on'); t.innerHTML = `<h4>Vì sao?</h4><div class="tipb">${esc(H.why || txt(q.e || ''))}<div class="hlb">${H.eq && S.hl[q.id].e === undefined ? '<button type="button" data-eq>Thử câu tương tự</button>' : ''}${H.les ? `<button type="button" data-les>Học bài: ${esc(LESSONS[H.les].t)}</button>` : ''}</div></div>`; const e = t.querySelector('[data-eq]'), l = t.querySelector('[data-les]'); if (e) e.onclick = () => { e.remove(); tryEq(q); }; if (l) l.onclick = () => goLesson(H.les, q.id); } if (dec) { closeDec(); skButton(); }
}
// phím tắt khi làm bài: 1–9 chọn đáp án (câu một/nhiều đáp án), Enter = Kiểm tra / Câu tiếp
addEventListener('keydown', (e) => {
  if (!S || !document.querySelector('.player') || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || document.querySelector('.ic3-modal')) return;
  if (e.key === 'Enter') { const b = $('#check'); if (b) { e.preventDefault(); b.click(); } return; }
  const n = +e.key, q = S.qs[S.idx]; if (n >= 1 && n <= 9 && (q.t === 'one' || q.t === 'multi')) { const o = app.querySelectorAll('#qbody .opt')[n - 1]; if (o) { e.preventDefault(); o.click(); } }
});
function swapToNext() {
  const b = $('#check'); if (!b) return;
  const last = S.idx === S.qs.length - 1 || S.checked.filter((x) => x !== undefined).length === S.qs.length;
  b.textContent = last ? 'Xem kết quả ›' : 'Câu tiếp ›'; b.className = 'btn red';
  b.onclick = () => { if (last && S.checked.filter((x) => x !== undefined).length === S.qs.length) return finishQuiz(); const nx = S.qs.findIndex((_, i) => S.checked[i] === undefined && i > S.idx); S.idx = nx >= 0 ? nx : S.qs.findIndex((_, i) => S.checked[i] === undefined); drawPlayer(); };
}
function checkPractice() {
  const q = S.qs[S.idx], st = S.st[S.idx];
  if (!isAnswered(q, st) || (q.t !== 'order' && !st.touched && q.t !== 'hot')) return toast(q.t === 'multi' ? `Hãy chọn đủ ${q.n} đáp án` : 'Em hãy trả lời trước đã');
  if (q.t === 'hot' && !st.ans) return toast('Hãy bấm vào một vị trí trên hình');
  const ok = isCorrect(q, st), again = !!st.again;
  const x1 = hl(q.id); if (!again) { x1.f = ok ? 1 : 0; if (Number.isInteger(st.ans)) x1.a = st.ans; } else x1.s = ok ? 1 : 0;
  // có nội dung đã duyệt: nói về đúng phương án em chọn, chưa nêu đáp án, rồi cho chọn lại một lần
  if (!ok && !again && HELP[q.id] && canAsk()) {
    st.again = 1; S.combo = 0; me.wrong[q.id] = (me.wrong[q.id] || 0) + 1; me.back = backAfter(me.back, q.id, false, Date.now()); save(); sfx.no(); const L = q.t === 'one' || q.t === 'drop' ? [st.ans] : q.t === 'multi' ? st.ans.filter((i) => !q.a.includes(i)) : q.t === 'yesno' ? q.a.map((v, i) => (st.ans[i] === v ? -1 : i)).filter((i) => i >= 0) : q.t === 'match' ? q.a.map((v, i) => (st.ans[i] !== null && String(q.R[st.ans[i]]).trim() === String(q.R[v]).trim() ? -1 : i)).filter((i) => i >= 0) : [];
    openDec('sai', L, () => { closeDec(); skButton(); const o = $('#qbody .opt') || $('#qbody button,#qbody [tabindex]'); if (o) o.focus(); }); const B = $('#qbody'), w = $('.feedback.try'); if (w) w.remove(); B.insertAdjacentHTML('beforeend', '<div class="feedback try" role="status"><b>Chưa đúng.</b> Em xem lời giải thích rồi chọn lại nhé.</div>'); B.scrollTop = B.scrollHeight; const cb = $('#combo'); if (cb) cb.textContent = ''; return;
  }
  // câu có bảng vẽ: sai lần đầu thì xem bảng ở đúng chỗ cần xem rồi thử lại một lần. Câu vẫn vào sổ tay câu sai để ôn sau
  if (!ok && !again && skOf(q)) {
    st.again = 1; S.combo = 0; me.wrong[q.id] = (me.wrong[q.id] || 0) + 1; save(); sfx.no(); openSketch(norm(q.bd).bd.see); skButton();
    const B = $('#qbody'); B.insertAdjacentHTML('beforeend', '<div class="feedback try" role="status"><b>Chưa đúng.</b> Em xem chỗ đang được vẽ trên bảng rồi chọn lại nhé.</div>'); B.scrollTop = B.scrollHeight; const cb = $('#combo'); if (cb) cb.textContent = ''; return;
  }
  const old = $('.feedback.try'); if (old) old.remove();
  if (!again || !HELP[q.id]) me.back = backAfter(me.back, q.id, ok && !again, Date.now());
  S.checked[S.idx] = ok; st.locked = true; st.reveal && st.reveal();
  me.st.answered++;
  if (ok) {
    me.st.correct++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); if (q.t === 'hot') me.st.hotOk++;
    const gain = again ? 5 : 10 + (S.combo >= 3 ? 5 : 0) + (S.combo >= 6 ? 5 : 0); S.xp += gain;
    floatXP(`+${gain} XP`, $('#check')); S.combo >= 3 && S.combo % 3 === 0 ? sfx.combo() : sfx.ok();
    if (me.wrong[q.id] && !again) { delete me.wrong[q.id]; me.st.fixed++; toast('🧠 Đã xoá câu này khỏi sổ tay câu sai'); XP() && XP().bump('fix', 1, me); }
  } else { S.combo = 0; sfx.no(); if (!again) me.wrong[q.id] = (me.wrong[q.id] || 0) + 1; }
  XP() && XP().bump('quiz', 1, me);
  save();
  showFeedback(q, ok);
  const [ml, mb] = memeFor(q, ok); showMeme(ml, mb, ok, 0, null, true); // góc phải dưới, tắt khi sang câu khác
  const cb = $('#combo'); if (cb) cb.textContent = S.combo >= 2 ? `🔥 Combo x${S.combo}` : '';
  app.querySelector(`.qgrid button[data-i="${S.idx}"]`).classList.add(ok ? 'ok' : 'no');
  $('.prog i').style.width = (S.checked.filter((x) => x !== undefined).length / S.qs.length) * 100 + '%';
  app.querySelector('.timer:not(#timer)') && (app.querySelector('.timer:not(#timer)').textContent = `⭐ +${S.xp} XP`);
  swapToNext();
}

// ================= KẾT QUẢ =================
async function finishQuiz() {
  if (!S || S.done) return; S.done = true; // hết giờ đúng lúc em bấm Nộp: chỉ nộp và cộng XP một lần
  clearInterval(timerIv); hideMeme();
  const exam = S.mode === 'exam', dur = Math.round((Date.now() - S.t0) / 1000);
  // đề kiểm tra chính thức: máy em không có đáp án, máy giáo viên chấm rồi báo điểm
  const hidden = !!(S.set && S.set.hidden); let G = null, sentH = null, coinH = null;
  if (hidden) {
    const r = api ? await api.submit({ id: S.rid, task: S.task, name: me.name, class: me.class, school: me.school || '', level: S.level, testId: S.key, testTitle: S.title, mode: S.mode, domainId: S.domainId, total: S.qs.length, duration: dur, hbq: [...S.sk], qids: S.qs.map((q) => q.id), ans: S.qs.map((q, i) => (S.st[i] ? S.st[i].ans ?? null : null)), setId: S.set.id, subject: S.set.subject, u: me.u || undefined, at: Date.now() }).catch(() => null) : null;
    G = r && r.g; coinH = r && r.eco; sentH = !!(r && r.sent); const cl = !!(r && !r.sent && r.cloud);
    if (r) undraft(); if (!G) { toast(sentH ? 'Đã nộp bài. Em đã hết lượt xem điểm – thầy cô sẽ công bố kết quả.' : cl ? 'Đã nộp qua mạng – thầy cô sẽ thấy bài và chấm điểm.' : 'Đã lưu bài làm – bài sẽ tự gửi và được chấm khi kết nối lại máy giáo viên.', 5000); return S.set ? viewSubject() : viewHome(); }
  }
  undraft();
  const res = hidden ? S.qs.map(() => null) : S.qs.map((q, i) => (exam ? isCorrect(q, S.st[i]) : !!S.checked[i]));
  const correct = hidden ? G.correct : res.filter(Boolean).length, total = hidden ? G.total : S.qs.length;
  const score = hidden ? G.score : Math.round((correct / total) * 1000);
  const doms = {}; S.qs.forEach((q, i) => { doms[q.d] = doms[q.d] || [0, 0]; doms[q.d][1]++; if (res[i]) doms[q.d][0]++; });
  const L0 = levelInfo(me.xp).lv;
  if (exam) {
    me.st.answered += total; me.st.correct += correct;
    if (!hidden) S.qs.forEach((q, i) => { if (!res[i]) me.wrong[q.id] = (me.wrong[q.id] || 0) + 1; else if (q.t === 'hot') me.st.hotOk++; });
    S.xp = hidden ? G.xp : correct * 10 + (score >= PASS ? 50 : 0) + (score === 1000 ? 100 : 0);
    let c = 0; res.forEach((r) => { c = r ? c + 1 : 0; S.maxCombo = Math.max(S.maxCombo, c); });
  }
  const due = S.set && S.set.due; if (due && !(me.dueDone = me.dueDone || {})[S.set.id] && localDay() <= due) { me.dueDone[S.set.id] = 1; S.xp += 30; setTimeout(() => toast('⏰ Làm bài đúng hạn thầy cô giao: +30 XP!', 4000), 600); } // thưởng 1 lần mỗi đề
  me.xp += S.xp; me.st.tests++; if (score === 1000) me.st.perfect++; if (exam && score >= PASS) { me.st.passes++; (me.passLog = me.passLog || []).push({ name: S.title || 'Bài kiểm tra', score, t: Date.now() }); } // bằng khen treo trong Nhà của em
  me.st.maxCombo = Math.max(me.st.maxCombo, S.maxCombo);
  if (S.key !== 'NOTEBOOK') me.best[S.key] = Math.max(me.best[S.key] || 0, score);
  const ansOf = (i) => (S.st[i] ? S.st[i].ans ?? null : null);
  if (S.set) { me.hist = [{ id: S.set.id, title: S.title, mode: S.mode, score, correct, total, dur, t: Date.now(), a: S.qs.map((q, i) => [q.id, ansOf(i), res[i] ? 1 : 0]) }, ...(me.hist || [])].slice(0, 30); } // lịch sử từng lần làm đề của thầy cô
  // điểm bài KIỂM TRA cao nhất trong ngày (dùng để mở khoá trò chơi ở Phòng tin học trên IT Island)
  if (exam && total >= 5) { const d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; me.examDay = me.examDay || {}; me.examDay[k] = Math.max(me.examDay[k] || 0, score); for (const x of Object.keys(me.examDay)) if (x < k && Object.keys(me.examDay).length > 30) delete me.examDay[x]; }
  if (exam && XP()) { XP().bump('quiz', total, me); XP().bump('exam', 1, me); }
  touchStreak();
  const newBadges = checkBadges(); save();
  const L1v = levelInfo(me.xp).lv;
  // gửi kết quả cho giáo viên
  let sent = hidden ? sentH : null, coinR = hidden ? coinH : null;
  if (api && !hidden) { try { const r = await api.submit({ id: S.rid, task: S.task, name: me.name, class: me.class, school: me.school || '', level: S.level, testId: S.key, testTitle: S.title, mode: S.mode, domainId: S.domainId, score, correct, total, duration: dur, xp: S.xp, domains: doms, hl: S.hl, hbq: [...S.sk], qids: S.qs.map((q) => q.id), ans: S.qs.map((q, i) => ansOf(i)), /* máy thầy cô chấm lại để tính Coin */ setId: S.set ? S.set.id : undefined, subject: S.set ? S.set.subject : undefined, u: me.u || undefined, wrong: S.qs.filter((q, i) => !res[i]).map((q) => q.id), at: Date.now() }); sent = r.sent ? true : r.cloud ? 'cloud' : false; coinR = r.eco; } catch { sent = false; } }
  if (L1v > L0) { sfx.level(); setTimeout(() => toast(`🎉 Lên cấp ${L1v}: ${levelInfo(me.xp).title}!`, 3500), 600); } else if (score >= PASS) sfx.combo();
  newBadges.forEach((b, i) => setTimeout(() => toast(`${b.ic} Mở khoá huy hiệu: ${b.name}`, 3500), 1200 + i * 700));
  viewResult({ score, correct, total, dur, doms, res, sent, newBadges, lvUp: L1v > L0, hidden, eco: coinR });
  if (exam) { const [ml, mb] = memeFor({}, score >= PASS); setTimeout(() => showMeme(ml, mb, score >= PASS, 4500, score >= PASS ? '🎉 Đạt rồi! ' + score + '/1000' : '💪 Cố lên lần sau nhé!'), 400); }
}
function gaugeSVG(score) {
  const a = Math.PI * (1 - score / 1000), x = 150 + 120 * Math.cos(a), y = 150 - 120 * Math.sin(a);
  return `<svg viewBox="0 0 300 175"><path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="#e5e5ea" stroke-width="18" stroke-linecap="round"/>${score ? `<path d="M30 150 A120 120 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${score >= PASS ? '#34c759' : score >= 500 ? '#ff9f0a' : '#ff3b30'}" stroke-width="18" stroke-linecap="round"/>` : ''}<text x="30" y="172" font-size="13" text-anchor="middle" fill="#6e6e73">0</text><text x="270" y="172" font-size="13" text-anchor="middle" fill="#6e6e73">1000</text></svg>`;
}
function viewResult(R) {
  activity = `Vừa xong: ${S.title} – ${R.score}/1000`;
  const pass = R.score >= PASS;
  const dotC = (c, t) => { const p = t ? c / t : 0; return p > 0.8 ? '#34c759' : p > 0.5 ? '#ffcc00' : '#ff3b30'; };
  app.innerHTML = `<div class="result">
    <div class="backrow"><button class="btn sm ghost" id="home">‹ Trang chủ</button><h2 class="h2" style="margin:0">${esc(S.title)}</h2></div>
    <div class="card rcard">
      <div class="rinfo"><div style="font-size:15px;color:var(--ink3);margin-bottom:12px">${esc(me.name)} · ${esc(me.class)}</div><dl>
        <div><dt>Chế độ</dt><dd>${S.mode === 'exam' ? 'Kiểm tra' : S.mode === 'review' ? 'Ôn câu sai' : 'Luyện tập'}</dd></div><div><dt>Thời gian</dt><dd>${fmt(R.dur)}${S.time ? ' / ' + fmt(S.time) : ''}</dd></div>
        <div><dt>Số câu đúng</dt><dd>${R.correct}/${R.total}</dd></div><div><dt>Cần đạt</dt><dd>${Math.ceil(R.total * 0.7)}/${R.total}</dd></div>
        <div><dt>Gửi giáo viên</dt><dd>${!api ? '—' : R.sent === 'cloud' ? '☁️ Đã gửi qua mạng' : R.sent ? '🟢 Đã gửi' : '🟠 Chờ gửi khi kết nối'}</dd></div><div><dt>Ngày nộp</dt><dd>${new Date().toLocaleString('vi-VN')}</dd></div>
      </dl></div>
      <div class="gauge">${gaugeSVG(R.score)}<div style="margin-top:-118px"><div class="st ${pass ? 'pass' : 'fail'}">${pass ? 'Đạt' : 'Chưa đạt'}</div><div class="sc">${R.score}</div><div class="muted">${pass ? (R.score === 1000 ? 'Hoàn hảo! 🌟' : 'Làm tốt lắm! 🎉') : 'Đừng bỏ cuộc! 💪'}</div></div></div>
      ${!DOMAINS.some((d) => R.doms[d.id]) ? `<div class="doms"><b>📚 Đề của thầy cô</b><div class="muted" style="margin-top:8px;font-size:14px">Đúng ${R.correct}/${R.total} câu. Bấm “Xem lại bài làm” để xem đáp án và lời giải từng câu.</div></div>` : ''}<div class="doms" ${DOMAINS.some((d) => R.doms[d.id]) ? '' : 'hidden'}><b>Theo chủ đề</b>${DOMAINS.filter((d) => R.doms[d.id]).map((d) => `<div class="drow"><i class="dot" style="background:${dotC(...R.doms[d.id])}"></i><span>${d.name}</span><b>${R.doms[d.id][0]}/${R.doms[d.id][1]}</b></div>`).join('')}
        <div class="legend"><span style="color:#ff3b30">● 0–50%</span><span style="color:#d4a700">● 51–80%</span><span style="color:#34c759">● 81–100%</span></div></div>
    </div>
    <div class="rewards">
      <div class="card reward"><span class="ic">⭐</span><div><b>+${S.xp} XP</b><span class="muted">${R.lvUp ? `Lên cấp ${levelInfo(me.xp).lv}!` : `Cấp ${levelInfo(me.xp).lv} · ${levelInfo(me.xp).title}`}</span></div></div>
      ${R.eco && (R.eco.a || R.eco.why) ? `<div class="card reward"><span class="ic">🪙</span><div><b>${R.eco.a ? `+${R.eco.a} IT Coin` : 'IT Coin'}</b><span class="muted">${esc(R.eco.why || 'Đã vào ví của em')}</span></div></div>` : ''}
      <div class="card reward"><span class="ic">🔥</span><div><b>${me.streak} ngày</b><span class="muted">học liên tiếp</span></div></div>
      ${R.newBadges.map((b) => `<div class="card reward"><span class="ic">${b.ic}</span><div><b>${b.name}</b><span class="muted">Huy hiệu mới!</span></div></div>`).join('')}
    </div>
    <div style="display:flex;gap:10px;margin-top:20px"><button class="btn red" id="again">↻ Làm lại</button>${R.hidden ? '<span class="muted" style="align-self:center">🔒 Đề kiểm tra chính thức – đáp án do thầy cô công bố</span>' : '<button class="btn ghost" id="toggleRv">📋 Xem lại bài làm</button>'}${!R.hidden && R.res.some((r) => !r) ? '<button class="btn ghost" id="wrongNow">🧠 Ôn ngay các câu sai</button>' : ''}</div>
    <div class="review" id="rv" hidden>${R.hidden ? '' : S.qs.map((q, i) => `<div class="card rv ${R.res[i] ? '' : 'no'}"><div class="q">${i + 1}. ${rich(q.q)}</div><div class="a">${R.res[i] ? '✅ Đúng' : '❌ Sai'} · <b>Đáp án:</b> ${esc(answerText(q))}${q.e && !R.res[i] ? '<br>💡 ' + rich(q.e) : ''}</div></div>`).join('')}</div>
  </div>`;
  $('#home').onclick = () => (S.set || S.level ? viewSubject() : viewHome());
  $('#again').onclick = () => (/-MOCK$/.test(S.key) ? startMock() : /^L\d-D\d$/.test(S.key) ? startDomain(S.domainId, S.mode) : startQuiz({ ...S, qs: shuffle(S.qs) })); // ngân hàng có sẵn: rút câu mới
  if ($('#toggleRv')) $('#toggleRv').onclick = () => { $('#rv').hidden = !$('#rv').hidden; };
  const w = $('#wrongNow'); if (w) w.onclick = () => startQuiz({ key: 'NOTEBOOK', title: 'Ôn các câu vừa làm sai', mode: 'review', level: 0, domainId: null, qs: S.qs.filter((_, i) => !R.res[i]), time: 0 });
}
// ================= THỬ THÁCH 60 GIÂY =================
function viewChallenge() {
  const pool = pickQs(BANK[curLevel].filter((q) => q.t === 'one' || q.t === 'yesno' || q.t === 'hot' || q.t === 'multi' || q.t === 'drop'), 0, { who: whoOf(me), wrong: me.wrong });
  const C = { left: 60, pts: 0, combo: 0, maxCombo: 0, answered: 0, correct: 0, i: 0, t0: Date.now() };
  activity = 'Đang chơi Thử thách 60 giây';
  app.innerHTML = `<div class="chal"><div class="chalbar"><button class="btn sm ghost" id="quit">✕</button><div class="bigtime" id="ct">60</div><div style="flex:1"><div class="prog"><i id="cbar" style="width:100%"></i></div></div><div class="score" id="cs">0</div></div>
    <div class="card qbox" style="min-height:auto"><div class="qhead"><span class="num" id="cc">x1</span><div class="qt" id="cq"></div></div><div class="qbody" id="cb"></div><div class="qfoot"><span class="combo" id="ccombo"></span><span class="sp"></span><button class="btn red" id="cgo">Trả lời ›</button></div></div></div>`;
  let st, q;
  const next = () => { q = pool[C.i++ % pool.length]; st = {}; $('#cq').innerHTML = qText(q); const b = $('#cb'); b.innerHTML = ''; b.appendChild(renderQ(q, st, () => { st.touched = true; if (q.t === 'one' || q.t === 'hot') answer(); })); };
  const mult = () => 1 + Math.floor(C.combo / 3) * 0.5;
  const answer = () => {
    if (!isAnswered(q, st) || (q.t === 'hot' && !st.ans)) return toast('Hãy trả lời trước');
    const ok = isCorrect(q, st); C.answered++;
    if (ok) { C.correct++; C.combo++; C.maxCombo = Math.max(C.maxCombo, C.combo); const g = Math.round(100 * mult()); C.pts += g; floatXP('+' + g, $('#cs')); C.combo % 3 === 0 ? sfx.combo() : sfx.ok(); }
    else { C.combo = 0; sfx.no(); C.left = Math.max(0, C.left - 3); floatXP('−3 giây', $('#ct')); }
    $('#cs').textContent = C.pts; $('#cc').textContent = 'x' + mult(); $('#ccombo').textContent = C.combo >= 2 ? `🔥 Combo ${C.combo}` : '';
    next();
  };
  $('#cgo').onclick = answer;
  $('#quit').onclick = () => { clearInterval(iv); viewHome(); };
  const iv = setInterval(() => {
    C.left -= 1; $('#ct').textContent = Math.max(0, C.left); $('#cbar').style.width = (Math.max(0, C.left) / 60) * 100 + '%';
    if (C.left <= 10 && C.left > 0) sfx.tick();
    if (C.left <= 0) { clearInterval(iv); endChallenge(C); }
  }, 1000);
  next();
}
async function endChallenge(C) {
  const xp = Math.round(C.pts / 20);
  const best = C.pts > me.st.chBest; me.st.chBest = Math.max(me.st.chBest, C.pts);
  me.xp += xp; me.st.answered += C.answered; me.st.correct += C.correct; me.st.maxCombo = Math.max(me.st.maxCombo, C.maxCombo); touchStreak();
  const nb = checkBadges(); save();
  if (api && C.answered) api.submit({ name: me.name, class: me.class, school: me.school || '', level: curLevel, testId: `L${curLevel}-CHAL`, testTitle: `Thử thách 60 giây – Level ${curLevel} (${C.pts} điểm)`, mode: 'challenge', score: C.answered ? Math.round((C.correct / C.answered) * 1000) : 0, correct: C.correct, total: C.answered, duration: 60, xp, domains: {}, qids: [], wrong: [], at: Date.now() }).catch(() => {});
  sfx.level(); nb.forEach((b, i) => setTimeout(() => toast(`${b.ic} Mở khoá huy hiệu: ${b.name}`, 3500), 800 + i * 700));
  app.innerHTML = `<div class="chal" style="text-align:center"><div class="card" style="padding:40px"><div style="font-size:60px">${best ? '🏆' : '⚡'}</div><h2 class="h2">${best ? 'Kỷ lục mới!' : 'Hết giờ!'}</h2>
    <div class="score" style="font-size:64px">${C.pts}</div><p class="muted">Đúng ${C.correct}/${C.answered} câu · combo cao nhất ${C.maxCombo} · kỷ lục ${me.st.chBest}</p><p><b>+${xp} XP</b></p>
    <div style="display:flex;gap:10px;justify-content:center;margin-top:18px"><button class="btn red" id="re">Chơi lại</button><button class="btn ghost" id="hm">Trang chủ</button></div></div></div>`;
  $('#re').onclick = () => viewChallenge(); $('#hm').onclick = () => viewHome();
}

// ================= BẢNG XẾP HẠNG & HUY HIỆU =================
async function viewLeaderboard(period = 'week') {
  activity = 'Đang xem bảng xếp hạng';
  app.innerHTML = `<div class="wrap"><div class="backrow"><button class="btn sm ghost" id="home">‹ Trang chủ</button><h2 class="h2" style="margin:0">🏆 Bảng xếp hạng lớp ${esc(me.class)}</h2></div>
    <div class="seg" style="margin-top:0"><button data-p="week" class="${period === 'week' ? 'on' : ''}">Tuần này</button><button data-p="all" class="${period === 'all' ? 'on' : ''}">Mọi lúc</button></div><div id="lbBody" class="muted">Đang tải…</div></div>`;
  $('#home').onclick = () => viewHome();
  app.querySelectorAll('.seg button').forEach((b) => (b.onclick = () => viewLeaderboard(b.dataset.p)));
  let rows, note = '';
  const r = api ? await api.leaderboard(me.class, period) : { ok: false };
  if (r.ok) rows = r.rows;
  else { rows = Object.values(profiles).filter((p) => p.class === me.class).map((p) => ({ name: p.name, class: p.class, xp: p.xp, tests: p.st.tests, best: Math.max(0, ...Object.values(p.best)) })).sort((a, b) => b.xp - a.xp); note = 'Chưa kết nối máy giáo viên: đang hiển thị các bạn đã dùng máy này (tính tổng XP mọi lúc).'; }
  const meRow = (x) => x.name.toLowerCase() === me.name.toLowerCase();
  const top = rows.slice(0, 3);
  $('#lbBody').innerHTML = rows.length ? `${note ? `<p class="muted">${note}</p>` : ''}
    <div class="podium">${[1, 0, 2].filter((i) => top[i]).map((i) => `<div class="p${i + 1}"><div style="font-size:30px">${['🥇', '🥈', '🥉'][i]}</div><b>${esc(top[i].name)}</b><span>${top[i].xp} XP</span></div>`).join('')}</div>
    <div class="card" style="padding:6px 10px"><table class="lb"><tr><th>Hạng</th><th>Học sinh</th><th>XP</th><th>Số bài</th><th>Điểm cao nhất</th></tr>${rows.map((x, i) => `<tr class="${meRow(x) ? 'mine' : ''}"><td class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</td><td>${esc(x.name)}</td><td><b>${x.xp}</b></td><td>${x.tests}</td><td>${x.best}</td></tr>`).join('')}</table></div>`
    : '<div class="card" style="padding:30px;text-align:center">Chưa có ai trong bảng xếp hạng. Hãy làm bài đầu tiên nhé! 🚀</div>';
}
function viewBadges() {
  activity = 'Đang xem huy hiệu';
  app.innerHTML = `<div class="wrap"><div class="backrow"><button class="btn sm ghost" id="home">‹ Trang chủ</button><h2 class="h2" style="margin:0">🎖 Huy hiệu của em (${BADGES.filter((b) => me.badges[b.id]).length}/${BADGES.length})</h2></div>
    <div class="badgegrid">${BADGES.map((b) => `<div class="card badge ${me.badges[b.id] ? 'got' : ''}"><div class="ic">${b.ic}</div><b>${b.name}</b><span>${b.desc}</span>${me.badges[b.id] ? `<div class="muted" style="font-size:11px;margin-top:6px">${new Date(me.badges[b.id]).toLocaleDateString('vi-VN')}</div>` : ''}</div>`).join('')}</div></div>`;
  $('#home').onclick = () => viewHome();
}

// ---------- chạy bên trong IT Island (khung nhúng) ----------
const EMBED = new URLSearchParams(location.search).has('embed') && window.parent !== window;
if (EMBED) {
  document.body.classList.add('embed');
  const b = document.querySelector('#top [data-nav="../index.html"]'); if (b) { b.removeAttribute('data-nav'); b.textContent = '‹ Về IT Island'; b.onclick = () => parent.postMessage('ic3-close', '*'); }
  const t = document.querySelector('#top [data-nav="teacher.html"]'); if (t) t.hidden = true;
}
// ---------- khởi động ----------
const k = sessionStorage.getItem('thl.ic3.me');
if (k && profiles[k]) { me = track(profiles[k]); viewHome(); } else viewLogin();
// đảo mở lại khung Ôn luyện: đọc lại hồ sơ mới nhất (XP vừa kiếm ở đảo) thay vì dùng bản cũ trong bộ nhớ
function reload() { profiles = store.get('thl.ic3.profiles', {}); const kk = sessionStorage.getItem('thl.ic3.me'); if (kk && profiles[kk]) { me = track(profiles[kk]); viewHome(); } else viewLogin(); }
window.__ic3 = { reload, get me() { return me; }, get S() { return S; }, startQuiz, viewHome, DOMAINS, BANK };
addEventListener('thl-prof', (e) => { const u = e.detail.u; if (me && u === sessionStorage.getItem('thl.ic3.me')) { profiles = store.get('thl.ic3.profiles', {}); if (profiles[u]) me = track(profiles[u]); } }); // vừa gộp hồ sơ từ máy khác
