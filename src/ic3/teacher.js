// Ôn luyện IC3 – khu vực giáo viên: bật máy chủ LAN, xem/lọc/xuất kết quả, học sinh đang online, thống kê câu hỏi
import L1 from './bank-l1.js';
import L2 from './bank-l2.js';
import { paneSets, libChanged, newSetUI, importUI, libFilter, aiAuto, aiAutoOn } from './editor.js';
import { GROUPS, cover } from './subjects.js';
import { paneLessons, lessonsChanged, aiKey, setAiKey } from './lessons.js';
import { schoolClassPicker, toRows, quanOptions, loadSchools, sameSchool, datalist, addrLink, schoolForm } from './schools.js';
import { ico } from '../ui/icons.js';
import { setToast, givenText, answerText } from './qrender.js';
import { paneArena, onArenaEvent, renderCloud } from './arena-teacher.js';
import { paneAccounts } from './teacher-accounts.js';
import { paneLive, paneLesson, paneAttend, homePanel } from './teacher-live.js';
import { paneWeb, webEvent } from './teacher-web.js';
import { paneHeat, pickHeat, heatNew, profile } from './teacher-heat.js';
import { topics, matrix, pickRuns } from './heat-calc.js';
import { paneStudio } from './teacher-studio.js';
import { paneHieu, pickLesson } from './teacher-hieu.js';
import { panePlay } from './teacher-play.js';
import { paneCoin } from './teacher-coin.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function sure(title, text, okLabel = 'Đồng ý', danger = false) {
  return new Promise((res) => {
    const d = document.createElement('div'); d.className = 'ic3-modal';
    d.innerHTML = `<div class="card" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><p class="muted">${esc(text)}</p><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-v="0">Huỷ</button><button class="btn ${danger ? 'red' : ''}" data-v="1">${esc(okLabel)}</button></div></div>`;
    document.body.appendChild(d);
    const done = (ok) => { d.remove(); document.removeEventListener('keydown', key, true); if (old && old.isConnected) old.focus({ preventScroll: true }); res(ok); };
    const old = document.activeElement, key = (e) => { if (e.isComposing) return; if (e.key === 'Escape') { e.stopPropagation(); done(false); } if (e.key === 'Enter' && !e.target.closest('.ic3-modal [data-v="0"]')) { e.preventDefault(); e.stopPropagation(); done(true); } if (e.key === 'Tab') { e.preventDefault(); const [a, b] = d.querySelectorAll('button'); (document.activeElement === b ? a : b).focus(); } };
    document.addEventListener('keydown', key, true);
    d.onclick = (e) => { if (e.target === d) done(false); };
    d.querySelectorAll('button').forEach((b) => (b.onclick = () => done(b.dataset.v === '1')));
    d.querySelector('[data-v="1"]').focus();
  });
}
const T = window.desktop && window.desktop.ic3 && window.desktop.ic3.t;
// [mã, tên, 3 màu mẫu]: màu thật nằm ở teacher-ui.css
const THEMES = [['d', 'Rùa Đồng', ['#123c40', '#0c7c6c', '#ffc53d']], ['a', 'Chàm', ['#ffffff', '#4f46e5', '#f4f5fb']], ['b', 'Tím', ['#2b1659', '#6d28d9', '#ff8a7a']], ['p', 'Hồng', ['#ffffff', '#c4206f', '#fdeef5']]];
const setTheme = (k) => { document.body.classList.remove(...THEMES.map(([x]) => 'th-' + x)); document.body.classList.add('th-' + k); };
setTheme((() => { try { const k = localStorage.getItem('thl.theme2'); return THEMES.some(([x]) => x === k) ? k : 'd'; } catch { return 'd'; } })());
const SKY = (() => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 5 && h < 16 ? 'sang' : h >= 16 && h < 18.5 ? 'chieu' : 'toi'; })(); // cùng bầu trời theo giờ với trang học sinh (src/ui/sky)
document.documentElement.dataset.sky = SKY;
const skyImg = (n, c = '') => `<img class="${c}" src="../ui/sky/${n}-${SKY}.webp" alt="">`;
const QBY = Object.fromEntries([...L1, ...L2].map((q) => [q.id, q]));
const DOMS = ['Kiến thức cơ bản về công nghệ', 'Công dân số', 'Quản lí thông tin', 'Sáng tạo nội dung', 'Truyền thông', 'Cộng tác', 'An toàn và bảo mật'];
const PASS = 700;
const color = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 70% 50%)`; };
function toast(msg, ms = 2600) { const d = document.createElement('div'); d.textContent = msg; $('#toast').appendChild(d); setTimeout(() => d.remove(), ms); }
setToast(toast);
const REMOTE = !!window.THL_EV; // mở trên thiết bị đã ghép nối (web-pair.js): việc chỉ máy chính làm được thì nói rõ, không im lặng
if (REMOTE) { let at = 0; addEventListener('unhandledrejection', (e) => { const m = String((e.reason && e.reason.message) || ''); if (/máy chính/.test(m) && Date.now() - at > 3000) { at = Date.now(); toast(m, 5000); } }); }
const lvName = (l) => (+l === 0 ? 'Đề GV' : 'L' + l);
async function loadCustomQs() { try { const L = await T.lib(); for (const st of L.sets) for (const q of st.qs) QBY[q.id] = { ...q, _set: st.title }; } catch {} }
const fmtT = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}'${String(s % 60).padStart(2, '0')}"`;
const dstr = (t) => new Date(t).toLocaleString('vi-VN');
const iso = (d) => d.toISOString().slice(0, 10);
const MODE = { exam: 'Kiểm tra', practice: 'Luyện tập', review: 'Ôn câu sai', challenge: 'Thử thách 60s', pcbuild: 'Thi lắp ráp PC', arena: 'Đấu trường', office: 'Office', baihoc: 'Bài học trải nghiệm' };

let typingRes = [], info = null, results = [], page = 'home', sub = {}, newIds = new Set(), ME = null;
const F = { sch: '', cls: '', level: '', test: '', mode: '', from: iso(new Date(Date.now() - 6 * 864e5)), to: iso(new Date()), min: 0, best: false, q: '' };
const ICON = {
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  studio: '<path d="M4 20h5L20 9l-5-5L4 15z"/><path d="m13 6 5 5"/>',
  class: '<path d="M3 5h18v11H3zM8 20h8M12 16v4"/><path d="m9 10.500 2 2 4-4"/>',
  lessons: '<path d="M3 4h18v12H3zM12 16v4M8 20h8"/><path d="m10 8 4 2-4 2z"/>',
  library: '<path d="M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM8 8h6M8 12h6M18 8h2v12"/>',
  reports: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  students: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.6.2 4.4 2 4.9 5"/>',
  arena: '<path d="M5 19c1-4 3.5-8 9-12l4-1-1 4c-4 5.5-8 8-12 9z"/><path d="M9 15l-3-3M14 7l3 3"/>',
  admin: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const PAGES = [['home', 'Tổng quan'], ['class', 'Lớp học'], ['library', 'Đề ôn luyện'], ['studio', 'Xưởng câu hỏi'], ['lessons', 'Bài giảng'], ['arena', 'Tổ chức trò chơi'], ['students', 'Học sinh'], ['reports', 'Báo cáo'], ['admin', 'Quản trị', true], ['settings', 'Cài đặt']];
const NAV = [['', ['home', 'class']], ['Dạy học', ['library', 'studio', 'lessons', 'arena']], ['Theo dõi', ['students', 'reports']], ['Hệ thống', ['admin', 'settings']]];
const DESC = { studio: 'Viết lại đề cho dễ hiểu, thêm gợi ý và phản hồi, duyệt rồi mới tới học sinh.', class: 'Theo dõi từng máy, điều khiển tiết học và điểm danh.', reports: 'Điểm, tiến độ và những em cần kèm thêm.', students: 'Tài khoản đăng nhập và khen thưởng.', arena: 'Mở phòng, học sinh nhập mã để cùng thi.', admin: 'Tài khoản giáo viên, trường, lớp và kết nối của toàn hệ thống.', settings: 'Mật khẩu, giao diện, AI và dữ liệu trên máy này.' };

if (!T) app.innerHTML = '<div class="tw"><div class="card" style="padding:30px">Khu vực giáo viên chỉ dùng được trong ứng dụng IT Island Giáo viên trên máy tính.</div></div>';
else lock();

// ======================= ĐĂNG NHẬP =======================
// Có Firebase: tài khoản giáo viên của trường (lần đầu: tạo tài khoản admin). Chưa có: mật khẩu riêng của máy này.
async function lock(useLocal) {
  $('#rail').hidden = true; document.body.classList.add('qz-login');
  const st = await T.acct.status(); if (st.me) return main(st.me);
  const cloud = st.cloud && !useLocal && !st.denied; // Firebase chưa có luật mới → vào bằng mật khẩu máy để lấy luật trong Quản trị
  const shell = (inner) => `<div class="qzl"><div class="qzl-art" aria-hidden="true">${skyImg('may2', 'c1')}${skyImg('may1', 'c2')}${skyImg('dao', 'isl')}</div>
      <div class="qzl-form"><div class="qzl-card"><div class="qzl-logo"><img src="../../build/icon-teacher.png" alt=""><b>IT Island<small>Giáo viên</small></b></div>${inner}</div><div class="qzl-st"><span id="qzlNet"><i></i>Đang kiểm tra kết nối…</span><span id="qzlVer"></span></div></div></div>`;
  const msg = (t, ok) => { const m = $('#pwmsg'); m.textContent = t; m.className = 'pwmsg ' + (ok ? 'ok' : 'no'); };
  if (cloud && st.boot) {
    app.innerHTML = shell(`<h2>Thiết lập tài khoản quản trị</h2><p class="muted">Trường chưa có tài khoản giáo viên nào. Tài khoản đầu tiên sẽ là <b>quản trị viên (admin)</b>: tạo tài khoản cho các thầy cô khác, đổi chủ đề Đảo theo mùa…</p>
      <div class="card" style="padding:12px 14px;margin:8px 0;background:${st.owner && st.owner.mine ? '#ecfdf3' : '#fff8e6'}">${st.owner && st.owner.mine ? `Máy này là máy của <b>chủ hệ thống</b>. Tên đăng nhập quản trị chính: <b>${esc(st.owner.u)}</b>.` : `<b>Bước bảo mật (chỉ chủ hệ thống làm, 1 lần):</b> để không ai tự nhận làm quản trị, vào <b>Firebase Console › Realtime Database › Data</b>, bấm <b>+</b> ở gốc, thêm nút <code>owner</code> có 2 mục:<br><code>uid</code> = <code id="myUid">${esc(st.uid || '')}</code> <button class="linkbtn" id="cpUid">Sao chép</button><br><code>u</code> = tên đăng nhập quản trị chính bạn muốn (vd <code>admin</code>)<br>rồi quay lại đây tạo tài khoản với đúng tên đó.`}</div>
      <label>Họ và tên<input class="field" id="bn" placeholder="Nguyễn Văn A"></label><label>Tên đăng nhập<input class="field" id="bu" placeholder="vd: thaya (chữ thường, không dấu)"></label>
      <label>Mật khẩu<input class="field" type="password" id="bp" placeholder="Ít nhất 6 ký tự"></label><label>Nhập lại mật khẩu<input class="field" type="password" id="bp2"></label>
      <div class="pwmsg" id="pwmsg"></div><button class="btn qzb" id="go">Tạo tài khoản admin</button><div class="qzl-or"><span>hoặc</span></div><button class="btn gbtn" id="gg">${ico('google', 20)} Đăng nhập bằng Google</button>${st.has ? '<button class="linkbtn" id="loc">Dùng mật khẩu cũ của máy này</button>' : ''}`);
    if (st.owner && st.owner.u) $('#bu').value = st.owner.u;
    if ($('#cpUid')) $('#cpUid').onclick = () => { navigator.clipboard.writeText($('#myUid').textContent); msg('Đã sao chép UID', true); };
    $('#go').onclick = async () => { if ($('#bp').value !== $('#bp2').value) return msg('Hai mật khẩu chưa khớp'); $('#go').disabled = true; const r = await T.acct.boot({ u: $('#bu').value, n: $('#bn').value, pw: $('#bp').value }); $('#go').disabled = false; r.ok ? main(r.me) : msg(r.msg); };
  } else if (cloud) {
    app.innerHTML = shell(`<h2>Đăng nhập</h2><p class="muted">Dùng tài khoản giáo viên do quản trị viên của trường cấp.${st.offline ? '<br><b>Đang mất mạng</b> – chỉ đăng nhập được tài khoản đã dùng trên máy này.' : ''}</p>
      <label>Tên đăng nhập<input class="field" id="lu" autocomplete="username"></label><label>Mật khẩu<input class="field" type="password" id="lp" autocomplete="current-password"></label>
      <div class="pwmsg" id="pwmsg"></div><button class="btn qzb" id="go">Đăng nhập</button><div class="qzl-or"><span>hoặc</span></div><button class="btn gbtn" id="gg">${ico('google', 20)} Đăng nhập bằng Google</button><p class="qzl-help">Quên mật khẩu? Nhờ quản trị viên của trường đặt lại.</p><button class="linkbtn" id="loc">Chưa có tài khoản? Dùng mật khẩu riêng của máy này</button>`);
    const go = async () => { $('#go').disabled = true; const r = await T.acct.login($('#lu').value, $('#lp').value); $('#go').disabled = false; r.ok ? main(r.me) : (msg(r.msg), $('#lp').select()); };
    $('#go').onclick = go; app.querySelectorAll('input').forEach((i) => (i.onkeydown = (e) => { if (e.key === 'Enter') go(); })); $('#lu').focus();
  } else {
    const has = st.has;
    app.innerHTML = shell(`<h2>${has ? 'Mở khoá' : 'Tạo mật khẩu giáo viên'}</h2><p class="muted">${has ? 'Nhập mật khẩu giáo viên của máy này.' : 'Lần đầu sử dụng: đặt mật khẩu để học sinh không vào được.'}${st.denied ? '<br><small style="color:#b25000">Firebase của trường chưa có luật mới cho tài khoản giáo viên. Vào bằng mật khẩu máy, rồi mở <b>Quản trị → Kết nối Internet</b> để sao chép luật mới dán vào Firebase.</small>' : ''}${st.cloud ? '' : '<br><small>Muốn dùng <b>tài khoản giáo viên</b> cho cả trường: sau khi vào, mở <b>Quản trị → Kết nối Internet</b>.</small>'}</p>
      <label>Mật khẩu<input class="field" type="password" id="pw"></label>${has ? '' : '<label>Nhập lại mật khẩu<input class="field" type="password" id="pw2"></label>'}
      <div class="pwmsg" id="pwmsg"></div><button class="btn qzb" id="go">${has ? 'Mở khoá' : 'Tạo mật khẩu'}</button><div class="qzl-or"><span>hoặc</span></div><button class="btn gbtn" id="gg">${ico('google', 20)} Đăng nhập bằng Google</button>${has ? '<button class="linkbtn" id="forgot">Quên mật khẩu?</button>' : ''}${st.cloud && !st.denied ? '<button class="linkbtn" id="cl">‹ Đăng nhập bằng tài khoản giáo viên</button>' : ''}`);
    const go = async () => {
      const p = $('#pw').value; if (p.length < 4) return msg('Mật khẩu cần ít nhất 4 ký tự');
      if (!has && p !== $('#pw2').value) return msg('Hai mật khẩu chưa khớp');
      if (await T.login(p)) { if (!has) await showRecovery(true); main(); } else { msg('Sai mật khẩu, thầy/cô thử lại nhé'); $('#pw').value = ''; $('#pw').focus(); }
    };
    $('#go').onclick = go; app.querySelectorAll('input').forEach((i) => (i.onkeydown = (e) => { if (e.key === 'Enter') go(); })); $('#pw').focus();
    const f = $('#forgot'); if (f) f.onclick = () => forgot(st.rec);
    const c = $('#cl'); if (c) c.onclick = () => lock(false);
  }
  const l = $('#loc'); if (l) l.onclick = () => lock(true);
  // chưa bật Google trên máy này: dán mã kết nối của trường (quản trị viên gửi) ngay tại đây rồi đăng nhập luôn
  const gg = $('#gg'); if (gg && !st.google) gg.onclick = () => {
    const d = document.createElement('div'); d.className = 'ic3-modal';
    d.innerHTML = `<div class="card qz-form"><h3>${ico('google', 22)} Đăng nhập bằng Google</h3><p class="muted" style="font-size:13.5px">Dán <b>mã kết nối của trường</b> (bắt đầu bằng <code>THL1.</code>) do quản trị viên gửi. Chỉ cần làm một lần trên máy này.</p>
      <textarea class="field" id="gcode" rows="3" placeholder="THL1.…"></textarea><div class="pwmsg" id="gmsg"></div>
      <p class="muted" style="font-size:12.5px">Thầy cô là quản trị viên và chưa có mã? Vào bằng mật khẩu máy › <b>Quản trị › Kết nối Internet</b> để cài Firebase và bật Google (làm một lần cho cả trường).</p>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" data-c>Huỷ</button><button class="btn qzb" data-ok>Tiếp tục với Google</button></div></div>`;
    document.body.appendChild(d); d.querySelector('[data-c]').onclick = () => d.remove();
    d.querySelector('[data-ok]').onclick = async () => {
      const m = d.querySelector('#gmsg'), r0 = await window.desktop.ic3.cloudSet(d.querySelector('#gcode').value.trim()).catch((e) => ({ ok: false, msg: e.message }));
      if (r0 && r0.ok === false) { m.textContent = r0.msg || 'Mã không hợp lệ'; return; }
      const inf = await window.desktop.ic3.cloudInfo(); if (!inf.google) { m.textContent = 'Mã này chưa bật đăng nhập Google – nhờ quản trị viên bật rồi gửi mã mới.'; return; }
      m.textContent = 'Đang mở trình duyệt… chọn tài khoản Google của thầy cô'; const r = await T.acct.google(); if (r.ok) { d.remove(); main(r.me); } else m.textContent = r.msg;
    };
  };
  else if (gg) gg.onclick = async () => { gg.disabled = true; gg.lastChild.textContent = ' Đang mở trình duyệt…'; const r = await T.acct.google(); gg.disabled = false; gg.lastChild.textContent = ' Đăng nhập bằng Google'; r.ok ? main(r.me) : msg(r.msg); };
  loginDeco();
}
// trang đăng nhập: nút hiện/ẩn mật khẩu, trạng thái mạng, phiên bản
function loginDeco() {
  app.querySelectorAll('.qzl-card input[type=password]').forEach((i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pw-eye'; b.title = 'Hiện/ẩn mật khẩu'; b.setAttribute('aria-label', 'Hiện mật khẩu'); b.innerHTML = ico('eye', 18); b.onclick = () => { const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.classList.toggle('on', show); b.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); i.focus(); }; i.after(b); i.parentElement.classList.add('pw-wrap'); });
  const ic3 = window.desktop && window.desktop.ic3, n = $('#qzlNet'), v = $('#qzlVer');
  if (window.desktop && window.desktop.version) window.desktop.version().then((x) => { if (v && x) v.textContent = 'Phiên bản ' + x; }).catch(() => {});
  if (n) (ic3 && ic3.net ? ic3.net() : Promise.resolve({ mode: navigator.onLine ? 'online' : 'offline' })).then((r) => { const m = (r && r.mode) || 'offline'; n.className = m; n.lastChild.textContent = m === 'online' ? 'Đã kết nối máy chủ trường' : m === 'lan' ? 'Đã kết nối mạng LAN của lớp' : 'Đang mất mạng – chỉ vào được tài khoản đã dùng trên máy này'; }).catch(() => {});
}
// Hiện mã khôi phục (chỉ hiện một lần) để lấy lại mật khẩu khi quên
async function showRecovery(first) {
  const code = await T.newRecovery(); if (!code) return;
  await new Promise((res) => {
    const d = document.createElement('div'); d.className = 'ic3-modal';
    d.innerHTML = `<div class="card"><h3>Mã khôi phục mật khẩu</h3><p class="muted">${first ? 'Đã tạo mật khẩu. ' : ''}Thầy/cô hãy ghi lại mã này ở nơi an toàn. Khi quên mật khẩu, dùng mã này để đặt mật khẩu mới. Mã chỉ hiện <b>một lần</b>.</p>
      <div class="reccode">${code}</div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-c>Sao chép</button><button class="btn" data-ok>Tôi đã ghi lại</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector('[data-c]').onclick = () => { navigator.clipboard.writeText(code); toast('Đã sao chép mã'); };
    d.querySelector('[data-ok]').onclick = () => { d.remove(); res(); };
  });
}
async function forgot(rec) {
  const d = document.createElement('div'); d.className = 'ic3-modal';
  if (!rec) {
    const p = await T.dataPath();
    d.innerHTML = `<div class="card"><h3>Quên mật khẩu</h3><p class="muted">Máy này chưa có mã khôi phục. Để đặt lại, thầy/cô đóng ứng dụng, mở tệp sau bằng Notepad và xoá dòng <code>"pass":"…"</code> (kết quả học sinh và đề đã soạn không bị mất):</p>
      <code class="pathbox">${esc(p)}</code><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-open>Mở thư mục</button><button class="btn" data-x>Đóng</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector('[data-open]').onclick = () => T.openData();
    d.querySelector('[data-x]').onclick = () => d.remove();
    return;
  }
  d.innerHTML = `<div class="card"><h3>Đặt lại mật khẩu</h3><p class="muted">Nhập mã khôi phục (dạng XXXX-XXXX) được cấp khi tạo mật khẩu.</p>
    <input class="field" id="rc" placeholder="Mã khôi phục" style="text-transform:uppercase"><input class="field" type="password" id="rn" placeholder="Mật khẩu mới" style="margin-top:8px"><input class="field" type="password" id="rn2" placeholder="Nhập lại mật khẩu mới" style="margin-top:8px">
    <div class="pwmsg" id="rmsg"></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="btn ghost" data-x>Huỷ</button><button class="btn red" data-ok>Đặt lại</button></div></div>`;
  document.body.appendChild(d);
  const m = (t) => { const e = d.querySelector('#rmsg'); e.textContent = t; e.className = 'pwmsg no'; };
  d.querySelector('[data-x]').onclick = () => d.remove();
  d.querySelector('[data-ok]').onclick = async () => {
    if (d.querySelector('#rn').value !== d.querySelector('#rn2').value) return m('Hai mật khẩu chưa khớp');
    const r = await T.recover({ code: d.querySelector('#rc').value, next: d.querySelector('#rn').value });
    if (!r.ok) return m(r.msg);
    d.remove(); toast('Đã đặt mật khẩu mới'); await showRecovery(false); main();
  };
  d.querySelector('#rc').focus();
}

async function main(me) {
  ME = me || (await T.acct.status()).me || { n: 'Giáo viên', r: 'admin', local: true };
  document.body.classList.remove('qz-login');
  libSt = T.libSync ? await T.libSync().catch(() => null) : null;
  if (T.pullHome) T.pullHome().then((r) => { if (r && r.n) { toast(`Nhận ${r.n} bài học sinh làm ở nhà`); T.results().then((all) => { results = all.filter((x) => x.mode !== 'typing'); typingRes = all.filter((x) => x.mode === 'typing'); draw(); }); } }).catch(() => {});
  info = await T.info(); { const all = await T.results(); results = all.filter((r) => r.mode !== 'typing'); typingRes = all.filter((r) => r.mode === 'typing'); } await loadCustomQs();
  if (!main.bound) {
    main.bound = true;
    setTimeout(() => aiAuto(T, toast), 8000); // AI tự viết lời giải cho câu chưa có (chạy ngầm, cần khoá Gemini)
    T.onEvent((e) => {
      if (!ME) return;
      if (e.type === 'result' && e.data && e.data.mode === 'typing') { typingRes.push(e.data); return; } // điểm gõ phím: Bảng vàng + cột Gõ phím ở Lớp của tôi
      if (e.type === 'result') { results.push(e.data); newIds.add(e.data.id); if (e.data.mode !== 'arena' && e.data.via !== 'home') toast(`${e.data.name} (${e.data.class}) vừa nộp: ${e.data.score}/1000`); if (page === 'reports') { if (sub.reports === 'heat') heatNew(); else draw(); } if (page === 'home') homeFeed(); }
      if (e.type === 'arena') { onArenaEvent(e.data); return; }
      if (e.type === 'web') return webEvent(e.data, { toast, go });
      if (e.type === 'online') { info.online = e.data; drawRail(); }
      if (e.type === 'state') { info = e.data; drawRail(); drawTop(); }
      if (e.type === 'lib') { const was = libSt; libSt = e.data; libChanged(e.data.ids, page === 'library'); if (page === 'lessons') lessonsChanged(e.data.ids); if (page === 'home' && !e.data.busy) { homeSets(); homeTodo(); }
        if (was && was.busy && !e.data.busy && e.data.ids.length) toast(`Đã tải ${e.data.ids.length} đề, bài giảng của thầy cô về máy này`, 5000); return; }
      if (e.type === 'error') toast(e.data);
    });
    setInterval(async () => { if (!ME) return; info = await T.info(); drawRail(); }, 10000);
  }
  draw();
}
async function logout() { await T.acct.logout(); ME = null; lock(); }
function drawRail() {
  const r = $('#rail'); r.hidden = false; const adm = ME.r === 'admin';
  const vis = new Map(PAGES.filter(([, , a]) => !a || adm).map((x) => [x[0], x[1]])), n = info.online.length;
  r.innerHTML = `<div class="rl-logo"><img src="../../build/icon-teacher.png" alt=""><b>IT Island<small>Giáo viên</small></b></div>
    <button class="rl-new" data-new title="Tạo đề mới">${ico('plus', 20, 2.2)}<span>Tạo đề mới</span></button>
    <nav aria-label="Điều hướng chính">${NAV.map(([g, L]) => `${g ? `<p>${g}</p>` : ''}${L.filter((k) => vis.has(k)).map((k) => `<button data-p="${k}" class="${page === k ? 'on' : ''}" ${page === k ? 'aria-current="page"' : ''} title="${vis.get(k)}">${svg(k)}<span>${vis.get(k)}</span>${k === 'class' && n ? `<em title="${n} em đang kết nối">${n}</em>` : ''}</button>`).join('')}`).join('')}</nav>
    <div class="rl-bot"><button class="rl-srv ${info.running ? 'on' : ''}" data-srv title="Máy chủ lớp"><i></i><span>${info.running ? `Máy chủ lớp đang bật<small>${esc((info.ips || [])[0] || 'chưa thấy mạng')}</small>` : 'Máy chủ lớp đang tắt<small>Bấm để bật</small>'}</span></button>
      <div class="rl-me"><span class="av" style="background:${color(ME.n)}">${esc((ME.n.trim().split(/\s+/).pop()[0] || 'G').toUpperCase())}</span><span class="nm"><b>${esc(ME.n)}</b><small>${ME.r === 'admin' ? 'Quản trị viên' : 'Giáo viên'}${ME.offline ? ', ngoại tuyến' : ME.local ? ', máy này' : ''}</small></span><button title="Đăng xuất" aria-label="Đăng xuất" data-out>${svg('out')}</button></div></div>`;
  r.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => go(b.dataset.p)));
  r.querySelector('[data-out]').onclick = logout;
  r.querySelector('[data-srv]').onclick = () => go('home');
  r.querySelector('[data-new]').onclick = () => { go('library'); setTimeout(() => newSetUI(), 0); };
}
function go(p, s) { page = p; if (s) sub[p] = s; draw(); const f = app.firstElementChild; if (f) { f.classList.remove('pgin'); void f.offsetWidth; f.classList.add('pgin'); } } // hiệu ứng chuyển trang
// thanh tab con trong một trang
function subtabs(p, list) { const cur = sub[p] && list.some(([k]) => k === sub[p]) ? sub[p] : (sub[p] = list[0][0]); return `<div class="qz-sub ${p === 'admin' ? 'side' : ''}" role="tablist">${list.map(([k, n, g]) => `${g ? `<p>${g}</p>` : ''}<button role="tab" aria-selected="${k === cur}" data-s="${k}" class="${k === cur ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
function bindSub(p) { app.querySelectorAll('.qz-sub [data-s]').forEach((b) => (b.onclick = () => go(p, b.dataset.s))); }

function drawTop() {
  const top = $('#topcard'); if (!top) return;
  const on = info.running, ips = (info.ips || []).map((x) => `<code>${x}</code>`).join('');
  top.innerHTML = `<div class="srv-h"><span class="srv-dot ${on ? 'on' : ''}"></span><div><h3>${on ? 'Máy chủ lớp đang bật' : 'Máy chủ lớp đang tắt'}</h3><p>${on ? 'Máy học sinh cùng mạng tự kết nối. Máy nào không tự thấy thì nhập địa chỉ bên dưới.' : 'Bật để học sinh gửi bài, vào Đấu trường và nhận đề. Lần sau mở phần mềm sẽ tự bật.'}</p></div><button class="switch ${on ? 'on' : ''}" id="sw" role="switch" aria-checked="${!!on}" aria-label="Bật hoặc tắt máy chủ lớp"></button></div>
    ${on ? `<div class="ips">${ips || '<span class="muted">Không tìm thấy địa chỉ mạng. Kiểm tra dây mạng hoặc Wi-Fi.</span>'}</div>` : ''}
    <div class="srv-f"><label>Tên phòng<input class="field" id="room" value="${esc(info.room)}" placeholder="Phòng máy 1"></label><label>Tên giáo viên<input class="field" id="tname" value="${esc(info.teacher)}" placeholder="Học sinh sẽ thấy tên này"></label><button class="btn sm ghost" id="saveRoom">Lưu</button></div>${REMOTE ? '' : '<p class="srv-web"><button class="btn sm" id="toWeb">Khởi động website lớp học</button> Học sinh vào đảo IC3 bằng trình duyệt, không cần cài ứng dụng.</p>'}`; { const b = $('#toWeb'); if (b) b.onclick = async () => { const i = await T.web('state'); go('class', 'web'); if (!i.on) T.web('start'); }; }
  $('#sw').onclick = async () => { info = info.running ? (await T.stop(), await T.info()) : await T.start(); drawRail(); drawTop(); };
  $('#saveRoom').onclick = async () => { info = await T.setRoom({ room: $('#room').value, name: $('#tname').value }); toast('Đã lưu. Máy học sinh sẽ thấy tên mới.'); };
}

function draw() {
  if (!ME) return;
  if (page === 'admin' && ME.r !== 'admin') page = 'home';
  drawRail();
  const title = (PAGES.find(([k]) => k === page) || [])[1];
  const head = () => `<header class="qz-head"><h1>${title}</h1><p>${DESC[page] || ''}</p></header>`;
  const C = { T, toast, sure, esc, $, ME, syncBar, syncBind, showResults: (n, c) => { Object.assign(F, { q: n, cls: c, from: '2020-01-01', to: iso(new Date()), rk: 'all', best: false }); go('reports', 'results'); }, go, color, results: () => results, detail, given: givenText, q: (id) => QBY[id], doms: DOMS, heat: (set, cls) => { pickHeat(set, cls); go('reports', 'heat'); }, weakTopics }; C.profile = (s) => profile(C, s);
  if (page === 'home') return pageHome(C);
  if (page === 'library') { app.innerHTML = `<div class="qz-page wide" id="pane"></div>`; return paneSets({ ...C, go }); }
  if (page === 'lessons') { app.innerHTML = `<div class="qz-page wide" id="pane"></div>`; return paneLessons({ ...C, go }); }
  if (page === 'reports') {
    app.innerHTML = `<div class="qz-page">${head()}${subtabs('reports', [['results', 'Kết quả làm bài'], ['heat', 'Phân tích câu hỏi'], ['hieu', 'Khả năng hiểu bài'], ['ic3', 'Báo cáo Tin học'], ['class', 'Lớp của tôi'], ['stats', 'Thống kê'], ['lb', 'Xếp hạng XP']])}<div id="pane"></div></div>`; bindSub('reports');
    { const P = { results: paneResults, heat: () => paneHeat(C), hieu: () => paneHieu(C), ic3: paneIc3, class: paneClass, stats: paneStats, lb: paneLb }; (P[sub.reports] || paneResults)(); } return;
  }
  if (page === 'students') {
    app.innerHTML = `<div class="qz-page">${head()}${subtabs('students', [['accounts', 'Tài khoản học sinh'], ['coin', 'Khen thưởng']])}<div id="pane"></div></div>`; bindSub('students'); if (sub.students === 'coin') return paneCoin({ ...C, $, T, esc, toast, sure });
    return paneAccounts(C);
  }
  if (page === 'studio') { app.innerHTML = `<div class="qz-page cl">${head()}<div id="pane"></div></div>`; return paneStudio(C); }
  if (page === 'class') {
    app.innerHTML = `<div class="qz-page cl">${head()}${subtabs('class', [['live', 'Trực tiếp'], ['lesson', 'Tiết học'], ['attend', 'Điểm danh'], ...(REMOTE ? [] : [['web', 'Website lớp học']]), ['play', 'Trò chơi trên đảo'], ['sky', 'Trời, nhạc trên đảo']])}<div id="pane"></div></div>`; bindSub('class');
    return ({ live: paneLive, lesson: paneLesson, attend: paneAttend, web: paneWeb, play: panePlay, sky: () => { $('#pane').innerHTML = ''; skyCard(); } })[sub.class](C);
  }
  if (page === 'arena') { app.innerHTML = `<div class="qz-page">${head()}<div id="pane"></div></div>`; return paneArena({ ...C, L1, L2 }); }
  if (page === 'admin') {
    app.innerHTML = `<div class="qz-page">${head()}<div class="adm">${subtabs('admin', [['overview', 'Tổng quan'], ['teachers', 'Giáo viên', 'Người dùng'], ['studs', 'Học sinh'], ['schools', 'Trường học'], ['log', 'Nhật ký'], ['cloud', 'Kết nối Internet', 'Kết nối và đảo'], ['server', 'Máy chủ lớp'], ['season', 'Chủ đề theo mùa']])}<div id="pane"></div></div></div>`; bindSub('admin');
    return ({ schools: paneSchools, overview: paneOverview, studs: paneStuds, log: paneLog, teachers: paneTeachers, season: paneSeason, cloud: () => { $('#pane').innerHTML = '<div class="card arcloud" id="arCloud"></div>'; renderCloud(C); }, server: () => { $('#pane').innerHTML = '<div class="card srvcard" id="topcard"></div>'; drawTop(); } })[sub.admin]();
  }
  if (page === 'settings') { app.innerHTML = `<div class="qz-page">${head()}<div id="pane"></div></div>`; return paneSettings(); }
}

// ======================= TRANG CHỦ =======================
// chủ đề còn yếu của một lớp trong 7 ngày: lượt đầu của mỗi em, đủ 10 lượt trả lời, dưới 60% đúng
function weakTopics(cls) { const L = results.filter((r) => r.class === cls && r.at > Date.now() - 7 * 864e5 && Array.isArray(r.qids) && r.qids.length && r.mode !== 'arena'), G = new Map(); for (const r of L) (G.get(r.testId) || G.set(r.testId, []).get(r.testId)).push(r); const cols = [...G.values()].flatMap((g) => matrix(pickRuns(g), [...new Set(g.flatMap((r) => r.qids))].map((id) => QBY[id]).filter(Boolean).map((q) => (q.topic || !q.d ? q : { ...q, topic: DOMS[q.d - 1] }))).cols); return topics(cols).filter((t) => t.n >= 10 && t.p < 0.6 && t.k !== 'Chưa xếp chủ đề').slice(0, 3); }
const feed = () => `<div class="hm-h"><h3>Bài vừa nộp</h3><button class="lnk" data-a="rep">Tất cả kết quả</button></div>${results.length ? `<ul>${results.slice().sort((a, b) => b.at - a.at).slice(0, 6).map((x) => `<li data-id="${esc(x.id)}" tabindex="0" role="button"><span class="av" style="background:${color(x.name)}">${esc((x.name.trim().split(/\s+/).pop()[0] || '?').toUpperCase())}</span><span class="t"><b>${esc(x.name)}</b><small>${esc(x.class)}, ${esc(x.testTitle || MODE[x.mode] || '')}</small></span><time>${agoT(x.at)}</time><span class="sc ${x.score >= PASS ? 'p' : x.score >= 500 ? 'm' : 'f'}">${x.score}</span></li>`).join('')}</ul>` : '<p class="muted">Khi học sinh nộp bài, kết quả hiện ngay ở đây.</p>'}`;
function homeFeed() { const b = $('.hm-feed'); if (!b) return; b.innerHTML = feed(); b.querySelector('[data-a="rep"]').onclick = () => go('reports'); b.querySelectorAll('[data-id]').forEach((li) => { li.onclick = () => detail(results.find((x) => x.id === li.dataset.id)); li.onkeydown = (e) => { if (e.key === 'Enter') li.click(); }; }); }
function pageHome(C) {
  const h = new Date().getHours(), hi = h < 11 ? 'Chào buổi sáng' : h < 13 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tr = results.filter((x) => x.at >= today.getTime()), avg = tr.length ? Math.round(tr.reduce((s, x) => s + x.score, 0) / tr.length) : 0;
  const who = /giáo viên|quản trị|admin/i.test(ME.n) || !ME.n.trim() ? 'thầy cô' : ME.n.trim(), on = info.online, wk = [...Array(7)].map((_, i) => { const a = today.getTime() - (6 - i) * 864e5, L = results.filter((x) => x.at >= a && x.at < a + 864e5); return { d: new Date(a), n: L.length }; }), top = Math.max(1, ...wk.map((x) => x.n));
  const week = results.filter((x) => x.at >= today.getTime() - 6 * 864e5), act = new Set(week.map((x) => x.name.toLowerCase() + '|' + x.class)).size;
  app.innerHTML = `<div class="qz-page hm"><header class="hm-top"><div class="hm-sky" aria-hidden="true">${skyImg('may2', 'c1')}${skyImg('dao', 'isl')}${skyImg('may1', 'c2')}</div><div class="hm-hi"><p>${new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>${hi}, ${esc(who)}</h1>
        <p class="hm-sum">${tr.length ? `Hôm nay lớp đã nộp <b>${tr.length} bài</b>, điểm trung bình <b>${avg}</b>.` : 'Hôm nay chưa có bài nào được nộp.'} ${on.length ? `<b>${on.length} em</b> đang kết nối.` : ''}</p></div></header>
    <div class="hm-acts">${[['lesson', 'clock', 'Bắt đầu tiết học', 'Theo mẫu có đồng hồ'], ['call', 'bell', 'Mời cả lớp', 'Gọi các em về phần học'], ['task', 'doc', 'Giao bài tập', 'Luyện tập cho cả lớp'], ['exam', 'shield', 'Bắt đầu kiểm tra', 'Chấm khi nộp bài'], ['play', 'swords', 'Tạo trò chơi', 'Cả lớp cùng thi'], ['find', 'book', 'Mở ngân hàng đề', 'Tìm và soạn đề'], ['up', 'upload', 'Nhập đề từ tệp', 'PDF, Word, Excel'], ['rep', 'chart', 'Xem báo cáo', 'Điểm và tiến độ']].map(([k, i, t, d]) => `<button data-a="${k}"><i>${ico(i, 22)}</i><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>
    <div id="hmLive" class="hm-live"></div>
    <div class="hm-cols"><div>
        <section class="card srvcard" id="topcard"></section>
        <section class="card hm-feed"></section>
      </div><div>
        <section class="card hm-todo" id="hmTodo"><h3>Việc cần làm</h3><div class="sk h40"></div></section>
        <section class="card hm-week"><div class="hm-h"><h3>7 ngày qua</h3><span>${week.length} bài, ${act} em</span></div><div class="wkb" role="img" aria-label="Số bài nộp mỗi ngày: ${wk.map((x) => x.d.getDate() + '/' + (x.d.getMonth() + 1) + ' ' + x.n).join(', ')}">${wk.map((x, i) => `<div class="${i === 6 ? 'td' : ''}"><b>${x.n || ''}</b><i style="height:${Math.max(3, Math.round((x.n / top) * 84))}px"></i><span>${i === 6 ? 'Nay' : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.d.getDay()]}</span></div>`).join('')}</div></section>
        <section class="card hm-sets"><div class="hm-h"><h3>Đề mới sửa</h3><button class="lnk" data-a="find">Mở kho đề</button></div><div id="hmSets"><div class="sk h40"></div></div></section>
      </div></div>
    <section class="hm-shelf"><div class="hm-h"><h3>Tìm đề theo môn</h3><form class="hm-q" id="hf"><input class="field" id="hq" placeholder="Hoặc gõ tên đề…" aria-label="Tìm đề theo tên"><button class="btn sm" id="hgo">Tìm</button></form></div>${GROUPS.map((g) => `<h4>${g.n}</h4><div class="shelf-row">${g.subs.map((s) => `<button class="book" data-sj="${s.id}">${cover(s)}<b>${s.n}</b><small>${s.k}</small></button>`).join('')}</div>`).join('')}</section></div>`;
  drawTop(); homeTodo(); homeSets();
  homeFeed(); const quick = homePanel(C, $('#hmLive')); app.querySelectorAll('.hm-acts button').forEach((b) => { if (['lesson', 'call', 'task', 'exam'].includes(b.dataset.a)) b.onclick = () => quick(b.dataset.a); });
  const toLib = (o) => { go('library'); setTimeout(() => libFilter(o), 0); };
  app.querySelectorAll('[data-a="rep"]').forEach((b) => (b.onclick = () => go('reports')));
  app.querySelectorAll('[data-a="find"]').forEach((b) => (b.onclick = () => toLib({ q: $('#hq').value })));
  app.querySelector('[data-a="up"]').onclick = () => { go('library'); setTimeout(() => importUI(), 0); };
  app.querySelector('[data-a="play"]').onclick = () => go('arena');
  $('#hf').onsubmit = (e) => { e.preventDefault(); toLib({ q: $('#hq').value }); };
  app.querySelectorAll('[data-sj]').forEach((b) => (b.onclick = () => toLib({ subject: b.dataset.sj })));
}

// "Việc cần làm" ở trang chủ: gom các việc dở dang để giáo viên/quản trị viên không phải đi tìm
const agoT = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút' : m < 1440 ? Math.round(m / 60) + ' giờ' : new Date(t).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' }); };
// Kho đề đã khớp với mạng chưa: hiện ngay đầu Đề ôn luyện và Bài giảng để giáo viên biết trước khi rời máy
let libSt = null;
const SYNC_OFF = { local: 'Đang dùng mật khẩu riêng của máy này nên đề chỉ nằm trên máy này. Đăng nhập bằng tài khoản giáo viên để mở đề ở máy khác.', offline: 'Đang ngoại tuyến: đề mới sửa chưa lên mạng. Khi có Internet, thầy cô đăng xuất rồi đăng nhập lại.', nocloud: 'Máy này chưa cài kết nối Internet nên đề chỉ nằm trên máy này. Cài ở Quản trị, mục Kết nối Internet.' };
function syncBar() {
  const s = libSt; if (!s) return '';
  const bad = s.off || s.err.length, t = s.off ? SYNC_OFF[s.off] : s.busy ? 'Đang đồng bộ kho đề…' : s.err.length ? 'Chưa đồng bộ hết: ' + s.err.slice(0, 2).join('; ') : s.at ? 'Kho đề đã lưu trên mạng. Đăng nhập tài khoản này ở máy khác sẽ thấy đủ đề, kể cả bản nháp.' : 'Chưa đồng bộ kho đề.';
  const more = !s.off && !s.busy ? [s.big.length ? `Có video hoặc ảnh lớn hơn 600 KB, chỉ xem được ở máy đã soạn: ${s.big.slice(0, 3).join(', ')}${s.big.length > 3 ? '…' : ''}.` : '', s.other ? `${s.other} đề trên máy này thuộc tài khoản khác.` : ''].filter(Boolean).join(' ') : '';
  return `<div class="syncbar ${bad ? 'bad' : s.busy ? 'busy' : ''}" role="status">${ico(bad ? 'bell' : s.busy ? 'refresh' : 'wifi', 17)}<span>${esc(t)}${more ? `<small>${esc(more)}</small>` : ''}</span>${s.off || s.busy ? '' : '<button class="btn sm ghost" data-sync>Đồng bộ ngay</button>'}</div>`;
}
const syncBind = (P) => { const b = P.querySelector('[data-sync]'); if (b) b.onclick = () => T.libSync(true); };
async function homeSets() {
  const L = ((await T.lib().catch(() => null)) || {}).sets || [], box = $('#hmSets'); if (!box) return;
  const S = L.filter((x) => x.kind !== 'lesson' && x.kind !== 'notice' && (x.qs || []).length).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 4);
  box.innerHTML = S.length ? S.map((x) => `<button data-t="${esc(x.title)}">${ico('doc', 18)}<span><b>${esc(x.title)}</b><small>${x.qs.length} câu, ${x.published ? 'đã xuất bản' : 'bản nháp'}</small></span></button>`).join('') : '<p class="muted">Chưa có đề nào có câu hỏi. Bấm Tạo đề để bắt đầu.</p>';
  box.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { go('library'); setTimeout(() => libFilter({ q: b.dataset.t }), 0); }));
}
async function homeTodo() {
  const box = $('#hmTodo'); if (!box) return; const T0 = [], cloud = !ME.local, admin = ME.r === 'admin';
  const safe = (p) => Promise.resolve().then(() => p).catch(() => null);
  const [acc, lb, tl, st, sl] = await Promise.all([safe(T.accList()), safe(T.lib()), cloud && admin ? safe(T.acct.list()) : null, cloud && admin ? safe(T.acct.stats()) : null, cloud ? safe(loadSchools(T)) : null]);
  if (acc && cloud) { const n = acc.list.filter((a) => !a.sync).length; if (n) T0.push([`${n} học sinh chưa lên mạng – các em chưa đăng nhập được tại nhà`, 'Đồng bộ', () => go('students', 'accounts')]); }
  if (st && st.reqs > 0) T0.push([`${st.reqs} giáo viên đang chờ duyệt`, 'Duyệt', () => go('admin', 'teachers')]);
  if (Array.isArray(tl)) { const L = tl.filter((t) => t.r !== 'admin' && !(t.cls || []).length); if (L.length) T0.push([`${L.length} giáo viên chưa được gán trường/lớp: ${L.slice(0, 3).map((t) => t.n).join(', ')}`, 'Gán lớp', () => go('admin', 'teachers')]); }
  if (admin && Array.isArray(sl) && !sl.length) T0.push(['Danh bạ trường còn trống – thêm trường để gán cho giáo viên, học sinh', 'Thêm trường', () => go('admin', 'schools')]);
  if (cloud && !admin && !(ME.cls || []).length) T0.push(['Thầy cô chưa được gán lớp – nhờ quản trị viên gán để thấy học sinh, điểm', '', null]);
  if (libSt && !libSt.busy && (libSt.off === 'local' || libSt.off === 'offline' || libSt.err.length)) T0.unshift([libSt.off === 'local' ? 'Đề chỉ nằm trên máy này vì đang dùng mật khẩu riêng của máy' : libSt.off ? 'Đang ngoại tuyến, đề mới sửa chưa lên mạng' : 'Kho đề chưa đồng bộ hết lên mạng', 'Xem', () => go('library')]);
  if (lb && lb.sets) { const n = lb.sets.filter((x) => !x.published && !(x.qs || []).length && x.kind !== 'lesson').length; if (n) T0.push([`${n} bản nháp đề còn trống`, 'Dọn dẹp', () => go('library')]); }
  if (!$('#hmTodo')) return;
  box.innerHTML = '<h3>Việc cần làm</h3>' + (T0.length ? T0.map(([t, b], i) => `<button data-t="${i}"><span class="dot"></span><span>${esc(t)}</span>${b ? `<em>${esc(b)}</em>` : ''}</button>`).join('') : '<button disabled><span class="dot ok"></span><span>Không còn việc nào. Mọi thứ đã sẵn sàng.</span></button>');
  box.querySelectorAll('[data-t]').forEach((b) => { const f = T0[+b.dataset.t][2]; if (f) b.onclick = f; });
}

// ======================= QUẢN TRỊ: GIÁO VIÊN =======================
// ---------- Quản trị: tổng quan, khoá HS, nhật ký (luật Firebase chỉ cho admin đọc các nhánh này) ----------
const noCloud = (P) => { // đang dùng mật khẩu riêng của máy (chế độ một máy) → chưa có quyền trên Firebase
  P.innerHTML = `<div class="card qz-empty"><div class="emp">${ico('wifi', 30)}</div><h3>Thầy cô đang dùng mật khẩu riêng của máy này</h3><p class="muted">Tổng quan, Học sinh, Nhật ký đọc từ Firebase của trường nên cần <b>đăng nhập bằng tài khoản quản trị</b> (tên + mật khẩu tạo ở lần thiết lập đầu, hoặc Google).<br>Chưa có Firebase? Vào tab <b>Kết nối Internet</b> để dán mã kết nối trước.</p><button class="btn qzb" id="ncLogin">Đăng xuất và đăng nhập tài khoản quản trị</button></div>`;
  $('#ncLogin').onclick = logout;
};
// ---------- Quản trị: danh bạ trường (tìm, thêm kèm quận/huyện, nhập từ Excel, xoá) ----------
async function paneSchools() {
  const P = $('#pane'); if (ME.local) return noCloud(P);
  let L = await loadSchools(T, true);
  P.innerHTML = `<div class="card" style="padding:16px">
    <div class="sch-bar"><input class="field" id="scQ" placeholder="Tìm theo tên trường hoặc địa chỉ…"><select class="field" id="scF" title="Lọc theo quận/huyện">${quanOptions().replace('— Quận/huyện (cũ) —', 'Lọc: tất cả quận/huyện')}</select><button class="btn qzb" id="scAdd">Thêm trường</button><button class="btn ghost" id="scImp" title="Cột A = Tên trường, cột B = Quận/huyện, cột C = Địa chỉ">Nhập từ Excel</button><input type="file" id="scFile" accept=".xlsx,.xls,.csv" hidden></div>
    <p class="muted" style="font-size:12px;margin:8px 0 0">Trường thêm ở đây sẽ hiện trong ô <b>Gán trường</b> khi sửa tài khoản giáo viên và trong <b>Danh bạ trường</b> của mọi giáo viên. Nhập Excel: cột A = Tên trường, B = Quận/huyện, C = Địa chỉ. Quận/huyện là đơn vị cũ (trước 1/7/2025) để dễ tìm.</p>
    <div id="scList" style="margin-top:12px"></div></div>`;
  const reload = async () => { L = await loadSchools(T, true); draw(); };
  const draw = () => { const q = $('#scQ').value.trim().toLowerCase(), f = $('#scF').value, R = L.filter((x) => (!f || x.q === f) && (!q || (x.n + ' ' + (x.q || '') + ' ' + (x.a || '')).toLowerCase().includes(q)));
    $('#scList').innerHTML = !L.length ? '<div class="sch-empty"><b>Danh bạ chưa có trường nào</b><span>Bấm <b>Thêm trường</b> hoặc <b>Nhập từ Excel</b> để bắt đầu.</span></div>'
      : R.length ? `<p class="muted" style="margin:0 0 6px">${R.length === L.length ? L.length + ' trường' : R.length + '/' + L.length + ' trường'}</p><table class="tbl"><tr><th>Trường</th><th>Quận/huyện</th><th>Địa chỉ</th><th></th></tr>${R.slice(0, 300).map((x) => `<tr><td><b>${esc(x.n)}</b></td><td>${esc(x.q || '')}</td><td>${addrLink(x, esc)}</td><td class="acts"><button class="btn sm ghost" data-ed="${esc(x.n)}">Sửa</button><button class="btn sm ghost" data-del="${esc(x.n)}" style="color:#d70015">Xoá</button></td></tr>`).join('')}</table>` : '<p class="muted">Không có trường nào khớp.</p>';
    $('#scList').querySelectorAll('[data-ed]').forEach((b) => (b.onclick = async () => { if (await schoolForm(T, esc, L.find((s) => s.n === b.dataset.ed), L)) { await reload(); toast('Đã lưu'); } }));
    $('#scList').querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { if (!(await sure(`Xoá trường ${b.dataset.del} khỏi danh bạ?`, 'Tài khoản giáo viên, học sinh đã ghi trường này vẫn giữ nguyên.'))) return; await T.acct.delSchool(b.dataset.del); reload(); })); };
  $('#scQ').oninput = draw; $('#scF').onchange = draw; draw();
  $('#scAdd').onclick = async () => { if (await schoolForm(T, esc, null, L)) { await reload(); toast('Đã thêm trường'); } };
  $('#scImp').onclick = () => $('#scFile').click();
  $('#scFile').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; let rows = [];
    if (/\.csv$/i.test(f.name)) rows = (await f.text()).split(/\r?\n/).map((l) => (l.match(/("([^"]|"")*"|[^,;\t]*)(?=[,;\t]|$)/g) || []).filter((x, i, A) => !(x === '' && A[i - 1] !== undefined && A[i - 1] !== '')).map((x) => x.replace(/^"|"$/g, '').replace(/""/g, '"'))); // CSV có ngoặc kép (tên trường chứa dấu phẩy)
    else { const r = await T.readSheet(new Uint8Array(await f.arrayBuffer())); if (!r.ok) return toast(r.msg || 'Không đọc được tệp'); rows = r.rows; }
    const items = rows.map((r) => ({ n: String(r[0] || '').trim(), q: String(r[1] || '').trim(), a: String(r[2] || '').trim() })).filter((x) => x.n.length >= 3 && !/^t[eê]n|^tr[uư][oờ]ng$/i.test(x.n));
    if (!items.length) return toast('Tệp không có dòng nào (cột A = Tên trường).'); if (!(await sure(`Nhập ${items.length} trường vào danh bạ?`, 'Trường trùng tên sẽ được cập nhật quận/huyện.'))) return;
    const r = await T.acct.importSchools(items); if (r && r.ok === false) return toast(r.msg); L = await loadSchools(T, true); draw(); toast(`Đã nhập ${r.n} trường`); };
}
async function paneOverview() {
  const P = $('#pane'); if (ME.local) return noCloud(P); P.innerHTML = '<div class="sk-page"><div class="sk h80"></div><div class="sk h200"></div></div>';
  const s = await T.acct.stats(); if (!s || s.ok === false) return (P.innerHTML = `<div class="card" style="padding:20px">${esc((s && s.msg) || 'Không tải được số liệu (kiểm tra mạng hoặc dán lại luật Firebase mới).')}</div>`);
  const K = (n, l) => `<div><b>${n}</b><span>${l}</span></div>`, W = [[s.reqs, 'giáo viên chờ duyệt', 'Duyệt', 'teachers'], [s.tLocked, 'giáo viên đang bị khoá', 'Xem', 'teachers'], [s.sLocked, 'học sinh đang bị khoá', 'Xem', 'studs']].filter((x) => x[0] > 0);
  P.innerHTML = `${W.length ? `<div class="card adm-w">${W.map(([n, l, b, to]) => `<button data-to="${to}"><span class="dot"></span><span><b>${n}</b> ${l}</span><em>${b}</em></button>`).join('')}</div>` : ''}
    <div class="card adm-k"><h3>Người dùng</h3><div>${K(s.students, 'học sinh')}${K(s.classes, 'lớp có học sinh')}${K(s.teachers, 'giáo viên')}${K(s.admins, 'quản trị viên')}</div><h3>Hoạt động</h3><div>${K(s.online, 'em trên Đảo 2 phút qua')}${K(s.sets, 'đề đã xuất bản')}${K(s.assigned, 'lượt giao bài cho lớp')}</div></div>
    <div class="card" style="padding:16px 20px"><b>Firebase gói miễn phí (Spark)</b><p class="muted" style="margin:6px 0 0">Giới hạn: 100 kết nối cùng lúc, 1 GB dữ liệu, 10 GB tải xuống/tháng. Mức dùng thật xem ở <b>Firebase Console → Realtime Database → Usage</b> (phần mềm không đọc được số này bằng tài khoản thường). Tại trường nên tổ chức Đấu trường qua <b>LAN</b> để không tốn hạn mức.</p></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost" id="pvS">Xem thử giao diện học sinh</button><span class="muted" style="align-self:center;font-size:13px">mở cửa sổ học sinh trên máy này – không đổi quyền tài khoản</span></div>`;
  P.querySelectorAll('[data-to]').forEach((b) => (b.onclick = () => go('admin', b.dataset.to)));
  $('#pvS').onclick = () => (T.preview ? T.preview('student') : toast('Hãy mở phần mềm IT Island (bản học sinh) để xem thử.'));
}
async function paneStuds() {
  const P = $('#pane'); if (ME.local) return noCloud(P);
  P.innerHTML = '<div class="card" style="padding:16px"><input class="field" id="sq" placeholder="Tìm theo tên đăng nhập, họ tên hoặc lớp…" style="max-width:360px"><div id="sl" style="margin-top:12px"><div class="sk h200"></div></div></div>';
  const load = async () => { const L = await T.acct.students($('#sq').value); if (!Array.isArray(L)) return ($('#sl').textContent = (L && L.msg) || 'Không tải được.');
    $('#sl').innerHTML = L.length ? `<table class="tbl"><tr><th>Học sinh</th><th>Tên đăng nhập</th><th>Lớp</th><th>Trạng thái</th><th></th></tr>${L.map((x) => `<tr><td>${esc(x.n || '')}</td><td><code>${esc(x.u)}</code></td><td>${esc(x.c || '')}</td><td>${x.lk ? '<span class="rolep lk">Đã khoá</span>' : '<span class="muted">hoạt động</span>'}</td><td><button class="btn sm ghost" data-u="${esc(x.u)}" data-on="${x.lk ? '' : '1'}">${x.lk ? 'Mở khoá' : 'Khoá'}</button></td></tr>`).join('')}</table>` : '<p class="muted">Không có học sinh nào khớp.</p>';
    $('#sl').querySelectorAll('[data-u]').forEach((b) => (b.onclick = async () => { const r = await T.acct.slock(b.dataset.u, !!b.dataset.on); if (r && r.ok === false) return toast(r.msg); load(); })); };
  let tm; $('#sq').oninput = () => { clearTimeout(tm); tm = setTimeout(load, 300); }; load();
}
async function paneLog() {
  const P = $('#pane'); if (ME.local) return noCloud(P); P.innerHTML = '<div class="sk-page"><div class="sk h80"></div><div class="sk h200"></div></div>';
  const L = await T.acct.logs(); if (!Array.isArray(L)) return (P.innerHTML = `<div class="card" style="padding:20px">${esc((L && L.msg) || 'Không tải được.')}</div>`);
  P.innerHTML = `<div class="card" style="padding:16px">${L.length ? `<table class="tbl"><tr><th>Thời gian</th><th>Người làm</th><th>Việc</th><th>Chi tiết</th></tr>${L.map((x) => `<tr><td>${new Date(x.t).toLocaleString('vi-VN')}</td><td><code>${esc(x.by)}</code></td><td><b>${esc(x.a)}</b></td><td>${esc(x.d || '')}</td></tr>`).join('')}</table>` : '<p class="muted">Chưa có hoạt động nào được ghi.</p>'}<p class="muted" style="font-size:12px">Nhật ký chỉ thêm, không sửa/xoá được; ghi: duyệt/khoá/sửa/xoá tài khoản, giao bài, đưa tài khoản học sinh lên mạng.</p></div>`;
}
// ["Trường/7A","Trường/7B"] → "Trường: 7A, 7B" (giống classkey.js showCls)
// ô "Lớp phụ trách" trong bảng: chọn trường ▾ → hiện các lớp GV đó quản lý ở trường ấy
const clsCell = (t) => { const R = toRows(t.cls); if (R.length === 1) return `${R[0].s ? `<b>${esc(R[0].s)}</b>: ` : ''}${esc(R[0].c)}`; return `<select class="field mini clsSel" onchange="this.nextElementSibling.textContent=this.value">${R.map((r) => `<option value="${esc(r.c)}">${esc(r.s || '(không ghi trường)')}</option>`).join('')}</select><span class="clsOut">${esc(R[0].c)}</span>`; };
const clsShow = (L) => { const g = new Map(); for (const x of L || []) { const i = String(x).lastIndexOf('/'), sc = i >= 0 ? x.slice(0, i) : '', c = i >= 0 ? x.slice(i + 1) : x; if (!g.has(sc)) g.set(sc, []); g.get(sc).push(c); } return [...g].map(([sc, c]) => (sc ? sc + ': ' : '') + c.join(', ')).join('; '); };
async function paneTeachers() {
  const P = $('#pane'); P.innerHTML = '<div class="sk-page"><div class="sk h40"></div><div class="sk h200"></div></div>'; const st = await T.acct.status();
  if (!st.cloud || ME.local) { P.innerHTML = `<div class="card qz-empty"><div class="emp">${ico('wifi', 30)}</div><h3>Chưa dùng tài khoản giáo viên</h3><p class="muted">Tài khoản giáo viên dùng chung cho cả trường được lưu trên Firebase. Hãy cài ở thẻ <b>Kết nối Internet</b> (nhớ dán lại luật mới), rồi đăng xuất và đăng nhập lại để tạo tài khoản quản trị đầu tiên.</p><button class="btn qzb" id="toCloud">Mở Kết nối Internet</button></div>`; $('#toCloud').onclick = () => go('admin', 'cloud'); return; }
  const list = await T.acct.list(), reqs = [].concat(await T.acct.reqs().catch(() => []) || []).filter((q) => q && q.k); /* không phải admin / chưa có luật mới → rỗng */
  P.innerHTML = `${reqs.length ? `<div class="card treqs"><b>${reqs.length} giáo viên xin vào trường (đăng nhập bằng Google)</b>${reqs.map((q) => `<div class="treq"><span class="av sm" style="background:${color(q.n)}">${esc(String(q.n).split(/\s+/).pop()[0])}</span><span><b>${esc(q.n)}</b><small class="muted"> ${esc(q.g)}</small></span><span style="flex:1"></span><button class="btn sm" data-ok="${esc(q.k)}">Duyệt</button><button class="btn sm ghost" data-no="${esc(q.k)}">Từ chối</button></div>`).join('')}</div>` : ''}<div class="card qz-tbl"><div class="qz-tbar"><b>${list.length} tài khoản</b><span style="flex:1"></span><button class="btn qzb" id="tAdd">Thêm giáo viên</button></div>
    <table class="tbl tbl-tch"><tr><th>Giáo viên</th><th>Tên đăng nhập</th><th>Quyền</th><th>Lớp phụ trách</th><th>Ngày tạo</th><th></th></tr>${list.map((t) => `<tr><td><span class="av sm" style="background:${color(t.n)}">${esc((t.n.split(/\s+/).pop()[0] || "?").toUpperCase())}</span> <b>${esc(t.n)}</b>${t.u === ME.u ? ' <small class="muted">(bạn)</small>' : ''}</td><td><code>${esc(t.u)}</code>${t.g ? `<br><small class="muted">${ico("google", 12)} ${esc(t.g)}</small>` : ""}</td>
      <td><span class="rolep ${t.r}">${t.r === 'admin' ? 'Quản trị' : 'Giáo viên'}</span>${t.lk ? ' <span class="rolep lk">Đã khoá</span>' : ''}</td><td>${t.r === 'admin' ? '<small class="muted">toàn trường</small>' : (t.cls || []).length ? clsCell(t) : '<small style="color:#b25000">chưa giao lớp</small>'}</td><td>${t.at ? new Date(t.at).toLocaleDateString('vi-VN') : ''}</td>
      <td class="acts"><button class="btn sm ghost" data-e="${esc(t.u)}">Sửa</button>${t.u === ME.u ? '' : `<button class="btn sm ghost" data-lk="${esc(t.u)}" data-on="${t.lk ? '' : '1'}">${t.lk ? 'Mở khoá' : 'Khoá'}</button><button class="btn sm ghost" data-x="${esc(t.u)}" style="color:#d70015">Xoá</button>`}</td></tr>`).join('')}</table></div>
    <p class="muted" style="font-size:13px">Giáo viên đăng nhập phần mềm <b>IT Island Giáo viên</b> trên bất kì máy nào có Internet bằng tài khoản này. Quản trị viên thêm/xoá giáo viên, đổi chủ đề Đảo theo mùa.</p>`;
  P.querySelectorAll('[data-lk]').forEach((b) => (b.onclick = async () => { if (b.dataset.on && !(await sure(`Khoá tài khoản ${b.dataset.lk}? Giáo viên này sẽ mất mọi quyền cho tới khi được mở khoá.`))) return; const r = await T.acct.lock(b.dataset.lk, !!b.dataset.on); if (r && r.ok === false) return toast(r.msg); paneTeachers(); }));
  const form = (t) => {
    const d = document.createElement('div'); d.className = 'ic3-modal';
    d.innerHTML = `<div class="card qz-form"><h3>${t ? 'Sửa tài khoản' : 'Thêm giáo viên'}</h3>
      <label>Họ và tên<input class="field" id="fn" value="${esc(t ? t.n : '')}"></label><label>Tên đăng nhập<input class="field" id="fu" value="${esc(t ? t.u : '')}" ${t ? 'disabled' : ''} placeholder="chữ thường, không dấu"></label>
      <label>${t ? 'Mật khẩu mới <small class="muted">(để trống nếu không đổi)</small>' : 'Mật khẩu <small class="muted">(để trống nếu chỉ đăng nhập bằng Google)</small>'}<input class="field" id="fp" type="text" placeholder="Ít nhất 6 ký tự"></label>
      <div class="flab">Trường &amp; lớp phụ trách <small class="muted">(chọn trường quản trị viên đã thêm, rồi gõ các lớp – giáo viên chỉ thấy học sinh, điểm của các lớp này)</small><div id="fcPick"></div></div>
      <label>Email Google <small class="muted">(để đăng nhập bằng Google – không bắt buộc)</small><input class="field" id="fg" type="email" value="${esc(t ? t.g || '' : '')}" placeholder="ten@gmail.com"></label>
      <label>Quyền<select class="field" id="fr"><option value="teacher">Giáo viên</option><option value="admin" ${t && t.r === 'admin' ? 'selected' : ''}>Quản trị viên (admin)</option></select></label>
      <div class="pwmsg" id="fm"></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-c>Huỷ</button><button class="btn qzb" data-ok>${t ? 'Lưu' : 'Tạo tài khoản'}</button></div></div>`;
    document.body.appendChild(d);
    const readCls = schoolClassPicker(T, esc, d.querySelector('#fcPick'), t ? t.cls : []);
    d.querySelector('[data-c]').onclick = () => d.remove();
    d.querySelector('[data-ok]').onclick = async () => {
      const v = (k) => d.querySelector('#' + k).value, cls = (await readCls)();
      const r = t ? await T.acct.update({ u: t.u, n: v('fn'), r: v('fr'), pw: v('fp'), g: v('fg'), cls }) : await T.acct.add({ u: v('fu'), n: v('fn'), pw: v('fp'), r: v('fr'), g: v('fg'), cls });
      if (!r.ok) { const m = d.querySelector('#fm'); m.textContent = r.msg; m.className = 'pwmsg no'; return; }
      d.remove(); toast(t ? 'Đã lưu' : `Đã tạo tài khoản ${v('fu')}`); paneTeachers();
    };
    d.querySelector('#fn').focus();
  };
  $('#tAdd').onclick = () => form(null);
  P.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => form(list.find((t) => t.u === b.dataset.e))));
  P.querySelectorAll('[data-ok],[data-no]').forEach((b) => (b.onclick = async () => { const ok = b.dataset.ok !== undefined, r = await T.acct.approve(ok ? b.dataset.ok : b.dataset.no, ok); if (!r.ok) return toast(r.msg || 'Không được'); toast(ok ? `Đã duyệt – tên đăng nhập ${r.u}. Nhớ giao lớp phụ trách.` : 'Đã từ chối'); paneTeachers(); }));
  P.querySelectorAll('[data-x]').forEach((b) => (b.onclick = async () => { if (!(await sure('Xoá tài khoản?', `Giáo viên “${b.dataset.x}” sẽ không đăng nhập được nữa. Đề và kết quả đã có vẫn giữ nguyên.`, 'Xoá', true))) return; const r = await T.acct.remove(b.dataset.x); r.ok ? paneTeachers() : toast(r.msg); }));
}

// ======================= QUẢN TRỊ: CHỦ ĐỀ THEO MÙA =======================
async function paneSeason() {
  const r = await T.season(); const cur = r.season || 'auto';
  const OPT = [['auto', 'calendar', 'Tự động theo ngày', '20/11: Ngày Nhà giáo (15–21/11) · Giáng sinh (10–31/12) · Tết (từ 20 ngày trước tới mùng 11) · bình thường các ngày khác'], ['xmas', 'leaf', 'Giáng sinh', 'Tuyết rơi, cây thông đèn nhấp nháy, nhạc Giáng sinh, ông già Noel'], ['tet', 'gift', 'Tết Nguyên đán', 'Cổng chào, mai đào, đèn lồng, múa lân, ông đồ cho chữ và nhạc xuân'], ['teacher', 'cap', 'Ngày Nhà giáo 20/11', 'Băng rôn tri ân, hoa, bảng gửi lời chúc thầy cô, pháo giấy'], ['none', 'sun', 'Bình thường', 'Tắt trang trí theo mùa']];
  $('#pane').innerHTML = `<div class="qz-season">${OPT.map(([k, ic, n, d]) => `<button data-k="${k}" class="${cur === k ? 'on' : ''}"><i>${ico(ic, 26)}</i><b>${n}</b><small>${d}</small>${cur === k ? '<em>Đang dùng</em>' : ''}</button>`).join('')}</div>
    <p class="muted" style="font-size:13px">Áp dụng cho máy học sinh trong mạng LAN của máy này${ME.local || ME.offline ? '' : ' và mọi máy học sinh dùng Internet của trường'}. Học sinh thấy thay đổi khi mở lại IT Island.</p>`;
  $('#pane').querySelectorAll('[data-k]').forEach((b) => (b.onclick = async () => { const x = await T.season(b.dataset.k); x.ok ? (toast('Đã đổi chủ đề Đảo'), paneSeason()) : toast(x.msg); }));
}

// ---------- kết quả ----------
function filtered() {
  const from = new Date(F.from + 'T00:00:00').getTime(), to = new Date(F.to + 'T23:59:59').getTime();
  let r = results.filter((x) => (!F.sch || (x.school || '') === F.sch) && (!F.cls || x.class === F.cls) && (!F.level || String(x.level) === F.level) && (!F.test || x.testId === F.test) && (!F.mode || x.mode === F.mode) && x.at >= from && x.at <= to && x.score >= F.min && (!F.q || x.name.toLowerCase().includes(F.q.toLowerCase())));
  if (F.best) { const m = new Map(); for (const x of r) { const k = x.name.toLowerCase() + '|' + x.class + '|' + x.testId; if (!m.has(k) || m.get(k).score < x.score) m.set(k, x); } r = [...m.values()]; }
  return r.sort((a, b) => b.at - a.at);
}
// chọn nhanh khoảng ngày cho báo cáo
function quickRange() {
  const R = [['today', 'Hôm nay'], ['7', '7 ngày'], ['30', '30 ngày'], ['month', 'Tháng này'], ['hk1', 'Học kỳ I'], ['hk2', 'Học kỳ II'], ['all', 'Tất cả']];
  return `<div class="qrange">${R.map(([k, n]) => `<button class="${F.rk === k ? 'on' : ''}" data-rk="${k}">${n}</button>`).join('')}</div>`;
}
function bindQuick(redraw) {
  document.querySelectorAll('[data-rk]').forEach((b) => (b.onclick = () => {
    const now = new Date(), y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1, k = b.dataset.rk;
    const [a, z] = k === 'today' ? [now, now] : k === '7' ? [new Date(Date.now() - 6 * 864e5), now] : k === '30' ? [new Date(Date.now() - 29 * 864e5), now] : k === 'month' ? [new Date(now.getFullYear(), now.getMonth(), 1), now]
      : k === 'hk1' ? [new Date(y, 8, 1), new Date(y + 1, 0, 15)] : k === 'hk2' ? [new Date(y + 1, 0, 16), new Date(y + 1, 4, 31)] : [new Date(2020, 0, 1), now];
    Object.assign(F, { from: iso(a), to: iso(z), rk: k }); redraw();
  }));
}
function paneResults() {
  const classes = [...new Set(results.map((x) => x.class))].sort();
  const tests = [...new Map(results.map((x) => [x.testId, x.testTitle.replace(/ \(\d+ điểm\)$/, '')])).entries()].sort();
  const r = filtered();
  const students = new Set(r.map((x) => x.name.toLowerCase() + '|' + x.class)).size;
  const rs = r.filter((x) => x.mode !== 'challenge');
  const avg = rs.length ? Math.round(rs.reduce((s, x) => s + x.score, 0) / rs.length) : 0;
  const passRate = rs.length ? Math.round((rs.filter((x) => x.score >= PASS).length / rs.length) * 100) : 0;
  const schools = [...new Set(results.map((x) => x.school || ''))].filter(Boolean).sort();
  // số lần làm của từng em với từng đề (để đánh "Lần 1, 2…" và đánh dấu lần điểm cao nhất)
  const att = new Map(), best = new Map(); for (const x of results.slice().sort((a, b) => a.at - b.at)) { const k = x.name.toLowerCase() + '|' + x.class + '|' + x.testId; att.set(x.id, (att.get(k) || 0) + 1); att.set(k, (att.get(k) || 0) + 1); if (!best.has(k) || best.get(k).score < x.score) best.set(k, x); }
  const bestIds = new Set([...best.values()].map((x) => x.id));
  $('#pane').innerHTML = `${quickRange()}<div class="card filters">
      ${schools.length > 1 ? `<label>Trường<select id="fSch"><option value="">Tất cả</option>${schools.map((c) => `<option ${F.sch === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>` : ''}
      <label>Lớp<select id="fCls"><option value="">Tất cả</option>${classes.map((c) => `<option ${F.cls === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Cấp độ<select id="fLv"><option value="">Tất cả</option><option value="1" ${F.level === '1' ? 'selected' : ''}>Level 1</option><option value="2" ${F.level === '2' ? 'selected' : ''}>Level 2</option><option value="0" ${F.level === '0' ? 'selected' : ''}>Đề của GV</option></select></label>
      <label>Bài thi<select id="fTest" style="max-width:260px"><option value="">Tất cả</option>${tests.map(([id, t]) => `<option value="${esc(id)}" ${F.test === id ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>Chế độ<select id="fMode"><option value="">Tất cả</option>${Object.entries(MODE).map(([k, v]) => `<option value="${k}" ${F.mode === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Từ ngày<input type="date" id="fFrom" value="${F.from}"></label><label>Đến ngày<input type="date" id="fTo" value="${F.to}"></label>
      <label>Điểm tối thiểu<input type="number" id="fMin" value="${F.min}" min="0" max="1000" step="50" style="min-width:90px;width:90px"></label>
      <label>Tìm tên<input id="fQ" value="${esc(F.q)}" placeholder="Nguyễn…"></label>
      <label class="chk"><input type="checkbox" id="fBest" ${F.best ? 'checked' : ''}> Chỉ điểm cao nhất mỗi em</label>
      <span style="flex:1"></span><button class="btn sm ghost" id="fReset">Đặt lại</button><button class="btn sm" id="exp">Xuất Excel</button>
    </div>
    <div class="sumrow"><div class="card sum"><b>${r.length}</b><span>lượt làm bài</span></div><div class="card sum"><b>${students}</b><span>học sinh</span></div><div class="card sum"><b>${avg}</b><span>điểm TB (không tính thử thách)</span></div><div class="card sum"><b>${passRate}%</b><span>tỉ lệ đạt (≥ 700)</span></div></div>
    <div class="card tblwrap"><table class="tbl"><thead><tr><th>STT</th><th>Tên</th><th>Lớp</th><th>Trường</th><th>Cấp độ</th><th>Bài thi</th><th>Chế độ</th><th>Điểm</th><th>Lần</th><th>Đúng</th><th>Thời gian</th><th>Nộp bài</th></tr></thead>
    <tbody>${r.map((x, i) => `<tr data-id="${x.id}" class="${newIds.has(x.id) ? 'new' : ''}"><td>${i + 1}</td><td><b>${esc(x.name)}</b>${x.via === 'home' ? ' <small class="tagh">ở nhà</small>' : ''}</td><td>${esc(x.class)}</td><td>${esc(x.school)}</td><td>${lvName(x.level)}</td><td>${esc(x.testTitle)}</td><td>${MODE[x.mode] || esc(x.mode)}</td><td><span class="sc ${x.score >= PASS ? 'p' : x.score >= 500 ? 'm' : 'f'}">${x.score}</span>${bestIds.has(x.id) && (att.get(x.name.toLowerCase() + '|' + x.class + '|' + x.testId) || 0) > 1 ? ' <small class="tagb" title="Điểm cao nhất của em ở đề này">cao nhất</small>' : ''}</td><td>${att.get(x.id) || 1}/${att.get(x.name.toLowerCase() + '|' + x.class + '|' + x.testId) || 1}</td><td>${x.correct}/${x.total}</td><td>${fmtT(x.duration)}</td><td>${dstr(x.at)}</td></tr>`).join('') || '<tr><td colspan="12" class="muted" style="text-align:center;padding:40px">Chưa có kết quả nào trong khoảng thời gian này.</td></tr>'}</tbody></table></div>`;
  newIds.clear();
  const bind = (id, k, num) => ($('#' + id).onchange = (e) => { F[k] = e.target.type === 'checkbox' ? e.target.checked : num ? +e.target.value : e.target.value; paneResults(); });
  if ($('#fSch')) bind('fSch', 'sch'); bindQuick(paneResults); bind('fCls', 'cls'); bind('fLv', 'level'); bind('fTest', 'test'); bind('fMode', 'mode'); bind('fFrom', 'from'); bind('fTo', 'to'); bind('fMin', 'min', true); bind('fBest', 'best');
  $('#fQ').oninput = (e) => { F.q = e.target.value; clearTimeout(window.__fq); window.__fq = setTimeout(() => { paneResults(); const i = $('#fQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
  $('#fReset').onclick = () => { Object.assign(F, { sch: '', cls: '', level: '', test: '', mode: '', from: iso(new Date(Date.now() - 6 * 864e5)), to: iso(new Date()), min: 0, best: false, q: '' }); paneResults(); };
  $('#exp').onclick = () => exportCsv(r);
  app.querySelectorAll('.tbl tr[data-id]').forEach((tr) => (tr.onclick = () => detail(results.find((x) => x.id === tr.dataset.id))));
}
// 🔔 Cần chú ý: em lâu không làm bài / chưa làm bài nào / điểm gần đây thấp – và xuất báo cáo lớp ra Excel (CSV)
async function watchCard(r, hard) {
  const box = $('#watch'); if (!box) return;
  let acc = []; try { acc = (await T.accList()).list || []; } catch {}
  const key = (n, c) => String(n || '').trim().toLowerCase() + '|' + String(c || '').trim().toUpperCase(), now = Date.now(), DAY = 864e5;
  const st = new Map();
  for (const x of results) { const k = key(x.name, x.class), e = st.get(k) || { name: x.name, cls: x.class, school: x.school || '', n: 0, s: 0, hi: 0, last: 0, recent: [] }; e.n++; e.s += x.score; e.hi = Math.max(e.hi, x.score); e.last = Math.max(e.last, x.at); if (now - x.at < 14 * DAY) e.recent.push(x.score); st.set(k, e); }
  for (const a of acc) { const k = key(a.name, a.cls); if (!st.has(k)) st.set(k, { name: a.name, cls: a.cls, school: a.school || '', n: 0, s: 0, hi: 0, last: 0, recent: [] }); }
  const all = [...st.values()].filter((e) => !F.cls || e.cls === F.cls).sort((a, b) => a.cls.localeCompare(b.cls) || a.name.localeCompare(b.name, 'vi'));
  const never = all.filter((e) => !e.n), idle = all.filter((e) => e.n && now - e.last > 7 * DAY), low = all.filter((e) => e.recent.length >= 2 && e.recent.reduce((a, b) => a + b, 0) / e.recent.length < 500);
  const chip = (e, why) => `<span class="wchip" title="${esc(e.school)}"><b>${esc(e.name)}</b> <i>${esc(e.cls)}</i>${why ? ' · ' + why : ''}</span>`;
  const grp = (t, list, why) => list.length ? `<div class="wgrp"><h4>${t} <span>${list.length}</span></h4><div>${list.slice(0, 40).map((e) => chip(e, why(e))).join('')}${list.length > 40 ? `<span class="muted">… và ${list.length - 40} em nữa</span>` : ''}</div></div>` : '';
  box.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1">Học sinh cần chú ý${F.cls ? ' · lớp ' + esc(F.cls) : ''}</h3><button class="btn sm ghost" id="wExp">Xuất báo cáo lớp (Excel)</button></div>
    ${never.length + idle.length + low.length ? grp('Chưa làm bài nào', never, () => '') + grp('Hơn 7 ngày không làm bài', idle, (e) => Math.floor((now - e.last) / DAY) + ' ngày') + grp('Điểm 2 tuần gần đây dưới 500', low, (e) => 'TB ' + Math.round(e.recent.reduce((a, b) => a + b, 0) / e.recent.length)) : '<p class="muted" style="margin:6px 0 0">Không có em nào cần chú ý.</p>'}`;
  $('#wExp').onclick = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`, fmtD = (t) => (t ? new Date(t).toLocaleDateString('vi-VN') : '');
    const rows = [['BÁO CÁO LỚP', F.cls || 'Tất cả', 'Từ', F.from, 'Đến', F.to], [], ['STT', 'Họ tên', 'Lớp', 'Trường', 'Số lượt làm bài', 'Điểm TB (/1000)', 'Cao nhất', 'Lần làm cuối', 'Số ngày chưa làm', 'Ghi chú'],
      ...all.map((e, i) => [i + 1, e.name, e.cls, e.school, e.n, e.n ? Math.round(e.s / e.n) : '', e.hi || '', fmtD(e.last), e.last ? Math.floor((now - e.last) / DAY) : '', !e.n ? 'Chưa làm bài nào' : now - e.last > 7 * DAY ? 'Lâu không làm bài' : low.includes(e) ? 'Điểm gần đây thấp' : '']),
      [], ['CÂU HAY SAI NHẤT', 'Số lần sai', 'Số lượt', 'Tỉ lệ sai'], ...hard.map((h) => [h.q.q, h.w, h.n, Math.round(h.p * 100) + '%'])];
    T.exportCsv(`BaoCaoLop_${F.cls || 'TatCa'}_${F.from}_${F.to}.csv`, rows.map((row) => row.map(q).join(',')).join('\r\n')).then((p) => p && toast('Đã xuất: ' + p, 4000));
  };
}
function exportCsv(r) {
  const head = ['STT', 'Họ tên', 'Lớp', 'Trường', 'Cấp độ', 'Bài thi', 'Chế độ', 'Điểm (/1000)', 'Số câu đúng', 'Tổng số câu', 'Đạt', 'Thời gian (giây)', 'XP', ...DOMS.map((d, i) => `CĐ${i + 1} ${d}`), 'Nộp bài'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = r.map((x, i) => [i + 1, x.name, x.class, x.school, +x.level === 0 ? 'Đề giáo viên' : 'Level ' + x.level, x.testTitle, MODE[x.mode] || x.mode, x.score, x.correct, x.total, x.mode === 'challenge' ? '' : x.score >= PASS ? 'Đạt' : 'Chưa đạt', x.duration, x.xp, ...DOMS.map((_, d) => (x.domains[d + 1] ? `${x.domains[d + 1][0]}/${x.domains[d + 1][1]}` : '')), dstr(x.at)]);
  const csv = [head, ...rows].map((row) => row.map(q).join(',')).join('\r\n');
  T.exportCsv(`KetQua_IC3_${F.cls || 'TatCa'}_${F.from}_${F.to}.csv`, csv).then((p) => p && toast('Đã xuất: ' + p, 4000));
}
function detail(x) {
  const d = document.createElement('div'); d.className = 'ic3-modal detail';
  const pc = x.mode === 'pcbuild' || x.mode === 'office';
  const wrong = pc ? [] : (x.wrong || []).map((id) => QBY[id]).filter(Boolean);
  d.innerHTML = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(x.name)} · ${esc(x.class)}</h3><button class="btn sm ghost" data-x>Đóng</button></div>
    <p class="muted">${esc(x.testTitle)} · ${MODE[x.mode] || ''} · ${dstr(x.at)} · máy ${esc(x.ip)}</p>
    <div class="sumrow"><div class="card sum"><b>${x.score}</b><span>điểm /1000</span></div><div class="card sum"><b>${x.correct}/${x.total}</b><span>${pc ? 'tiêu chí đạt' : 'câu đúng'}</span></div><div class="card sum"><b>${fmtT(x.duration)}</b><span>thời gian</span></div><div class="card sum"><b>+${x.xp}</b><span>XP</span></div></div>
    <div class="bars">${DOMS.map((n, i) => x.domains[i + 1] ? (() => { const [c, t] = x.domains[i + 1]; const p = Math.round((c / t) * 100); return `<div class="br"><span>${i + 1}. ${n}</span><div class="bt"><i style="width:${p}%;background:${p > 80 ? '#2a9d62' : p > 50 ? '#e9a820' : '#d6453a'}"></i></div><b>${c}/${t}</b></div>`; })() : '').join('')}</div>
    ${pc ? ((x.wrong || []).length ? `<h4>${x.mode === 'office' ? 'Nhiệm vụ chưa làm được' : 'Lỗi trong khi lắp'} (${x.wrong.length})</h4><ol style="font-size:14px;line-height:1.6">${x.wrong.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : '<p>Không mắc lỗi nào.</p>') : wrong.length ? `<h4>Câu làm sai (${wrong.length})</h4><ol style="font-size:14px;line-height:1.6">${wrong.map((q) => `<li>${esc(q.q)} <span class="muted">– ${q._set ? esc(q._set) : `CĐ${q.d}, ${q.id[0] === '1' ? 'Level 1' : 'Level 2'}`}</span></li>`).join('')}</ol>` : '<p>Không có câu sai.</p>'}
    ${(x.hbq || []).length ? `<h4>Câu em nhờ bảng vẽ vì chưa hiểu đề (${x.hbq.length})</h4><ol style="font-size:14px;line-height:1.6">${x.hbq.map((id) => { const q = QBY[id], sai = (x.wrong || []).includes(id); return q ? `<li>${esc(q.q)} <span class="muted">– ${sai ? 'xem bảng rồi vẫn sai' : 'xem bảng rồi làm đúng'}</span></li>` : ''; }).join('')}</ol>` : ''}
    ${x.ans && x.qids ? `<h4>Bài làm chi tiết</h4><div class="adet">${x.qids.map((id, i) => { const q = QBY[id]; if (!q) return ''; const ok = !(x.wrong || []).includes(id); return `<div class="ad ${ok ? 'ok' : 'no'}"><b>${i + 1}. ${esc(q.q)}</b><span>${ok ? 'Đúng.' : 'Sai.'} Em chọn: ${esc(givenText(q, x.ans[i]))}</span>${ok ? '' : `<span class="muted">Đáp án đúng: ${esc(answerText(q))}</span>`}</div>`; }).join('')}</div>` : ''}
    <div style="margin-top:14px"><button class="btn sm ghost" data-del style="color:#d70015">Xoá kết quả này</button></div></div>`;
  document.body.appendChild(d); d.tabIndex = -1; d.focus(); d.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); d.remove(); } };
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-x]')) d.remove(); };
  d.querySelector('[data-del]').onclick = async () => { if (!(await sure('Xoá kết quả này?', 'Kết quả sẽ bị xoá vĩnh viễn khỏi máy giáo viên.', 'Xoá', true))) return; await T.del([x.id]); results = results.filter((r) => r.id !== x.id); d.remove(); draw(); };
}

// ---------- online ----------
// giờ và thời tiết trên đảo trong tiết học: máy học sinh trong mạng LAN tự nhận trong khoảng 20 giây
async function skyCard() {
  if (!T.sky || !$('#pane')) return; const r = await T.sky().catch(() => null); if (!r || !$('#pane') || $('#skyC')) return; const cur = r.sky || {};
  const HR = [['', 'Học sinh tự chọn'], ['dawn', 'Bình minh'], ['morning', 'Buổi sáng'], ['noon', 'Buổi trưa'], ['afternoon', 'Buổi chiều'], ['sunset', 'Hoàng hôn'], ['night', 'Buổi tối']], WT = [['', 'Học sinh tự chọn'], ['clear', 'Nắng đẹp'], ['cloudy', 'Nhiều mây'], ['rain', 'Mưa'], ['fog', 'Sương mù']], op = (L, v) => L.map(([k, n]) => `<option value="${k}" ${k === (v || '') ? 'selected' : ''}>${n}</option>`).join('');
  $('#pane').insertAdjacentHTML('beforeend', `<div class="card" id="skyC" style="margin-top:12px"><h3>Bầu trời trên đảo trong tiết học</h3><div class="filters"><label>Thời gian<select id="skT">${op(HR, cur.time)}</select></label><label>Thời tiết<select id="skW">${op(WT, cur.weather)}</select></label></div><p class="muted" style="font-size:13px">Áp dụng cho máy học sinh đang nối mạng LAN với máy này, sau khoảng 20 giây. Hết tiết, chọn lại “Học sinh tự chọn”.</p></div>`);
  let was = [$('#skT').value, $('#skW').value]; $('#skT').onchange = $('#skW').onchange = async () => { if (!(await sure('Đổi bầu trời cho cả lớp?', `Áp dụng cho mọi máy học sinh đang nối với máy này (${info.online.length} em đang online).`, 'Đổi cho cả lớp'))) { [$('#skT').value, $('#skW').value] = was; return; } was = [$('#skT').value, $('#skW').value]; const x = await T.sky({ time: $('#skT').value, weather: $('#skW').value }); toast(x && x.ok ? 'Đã đặt bầu trời cho cả lớp' : 'Chưa lưu được'); };
  audCard().then(filmCard);
}
// Rạp phim: học sinh được dán liên kết YouTube hay không. Tắt thì phòng đang chiếu từ liên kết cũng đóng, hoạt hình có sẵn vẫn xem được
async function filmCard() {
  if (!T.film || $('#filmC')) return; const r = await T.film().catch(() => null); if (!r || !$('#pane') || $('#filmC')) return; let on = r.film;
  $('#pane').insertAdjacentHTML('beforeend', `<div class="card" id="filmC" style="margin-top:12px"><h3>Rạp phim trên đảo</h3><div class="aud-m" role="radiogroup" aria-label="Chiếu phim từ liên kết">${[[1, 'Cho dán liên kết', 'Học sinh tự chọn video YouTube hoặc tệp video để xem chung'], [0, 'Chỉ hoạt hình có sẵn', 'Không mở liên kết ngoài, phòng đang chiếu từ liên kết sẽ đóng']].map(([k, n, d]) => `<button type="button" role="radio" data-f="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div><p class="muted" style="font-size:13px">Máy học sinh đang nối với máy này nhận sau khoảng 10 giây.</p></div>`);
  const L = document.querySelectorAll('#filmC [data-f]'), paint = () => L.forEach((b) => { const a = +b.dataset.f === on; b.classList.toggle('on', a); b.setAttribute('aria-checked', a); }); paint();
  L.forEach((b) => (b.onclick = async () => { const x = await T.film(+b.dataset.f).catch(() => null); if (!x || !x.ok) return toast('Chưa lưu được'); on = x.film; paint(); toast(on ? 'Học sinh được dán liên kết phim' : 'Chỉ còn hoạt hình có sẵn'); }));
}
// âm thanh trên đảo cho cả lớp. Chỉ làm nhỏ đi hoặc tắt trong ứng dụng, không đụng tới loa của máy và không bật lại tiếng em đã tắt
async function audCard() {
  if (!T.aud || $('#audC')) return; const r = await T.aud().catch(() => null); if (!r || !$('#pane') || $('#audC')) return; let cur = r.aud || { m: '', max: 1 };
  const MD = [['', 'Chơi tự do', 'Học sinh tự chỉnh âm thanh'], ['study', 'Giờ học', 'Nhạc nền, tiếng xe nhỏ lại'], ['quiet', 'Cả lớp im lặng', 'Tắt mọi tiếng, chỉ còn tín hiệu của thầy cô'], ['event', 'Sự kiện', 'Nhạc lễ hội, thông báo rõ hơn'], ['phone', 'Đeo tai nghe', 'Giới hạn mức to nhất để bảo vệ tai']];
  $('#pane').insertAdjacentHTML('beforeend', `<div class="card" id="audC" style="margin-top:12px"><h3>Âm thanh trên đảo trong tiết học</h3><div class="aud-m" role="radiogroup" aria-label="Chế độ âm thanh">${MD.map(([k, n, d]) => `<button type="button" role="radio" data-m="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div><label class="aud-x">Mức to nhất <input type="range" id="auX" min="10" max="100" step="5" value="${Math.round((cur.max || 1) * 100)}"><output id="auO"></output></label><p class="muted" style="font-size:13px">Máy học sinh đang nối LAN với máy này nhận sau khoảng 5 giây. Em nào đã tự tắt tiếng thì vẫn tắt. Rời lớp là âm thanh trở lại như em đã chọn.</p></div>`);
  const paint = () => { document.querySelectorAll('#audC [data-m]').forEach((b) => { const on = b.dataset.m === (cur.m || ''); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); $('#auO').textContent = $('#auX').value + '%'; $('#auX').disabled = !cur.m || cur.m === 'quiet'; };
  const send = async (v, name) => { const x = await T.aud(v).catch(() => null); if (!x || !x.ok) { toast('Chưa lưu được'); return; } cur = x.aud || { m: '', max: 1 }; paint(); toast(`Âm thanh lớp: ${name}`); };
  document.querySelectorAll('#audC [data-m]').forEach((b) => (b.onclick = async () => { const [m, name] = MD.find((q) => q[0] === b.dataset.m); if (m === (cur.m || '')) return; if (!(await sure(`Đặt âm thanh lớp: ${name}?`, `Áp dụng cho mọi máy học sinh đang nối với máy này (${info.online.length} em đang online).`, 'Đặt cho cả lớp'))) return; if (m === 'phone' && +$('#auX').value > 60) $('#auX').value = 60; send(m ? { m, max: +$('#auX').value / 100 } : null, name); }));
  $('#auX').oninput = () => ($('#auO').textContent = $('#auX').value + '%'); $('#auX').onchange = () => cur.m && send({ m: cur.m, max: +$('#auX').value / 100 }, `to nhất ${$('#auX').value}%`); paint();
}

// Office: mỗi dự án bao nhiêu em làm, điểm TB, thời gian TB; nhiệm vụ học sinh hay kẹt nhất
function officeCard(all) {
  const r = all.filter((x) => x.mode === 'office'); if (!r.length) return '';
  const P = new Map(), W = new Map(), last = new Map();
  for (const x of r) {
    const e = P.get(x.testTitle) || { n: 0, s: 0, t: 0, st: new Set(), mos: String(x.testId || '').startsWith('mos-') }; e.n++; e.s += x.score; e.t += x.duration || 0; e.st.add(x.name + '|' + x.class); P.set(x.testTitle, e);
    for (const w of x.wrong || []) { const k = x.testTitle + ' › ' + w, f = W.get(k) || { n: 0, who: new Set() }; f.n++; f.who.add(x.name); W.set(k, f); }
    const k = x.name + '|' + x.class; if (!last.has(k) || last.get(k).at < x.at) last.set(k, x);
  }
  const mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const stuck = [...last.values()].filter((x) => x.score < 1000 && (x.wrong || []).length).sort((a, b) => a.class.localeCompare(b.class) || a.name.localeCompare(b.name, 'vi')).slice(0, 40);
  return `<div class="card" style="padding:18px 20px;margin-top:16px"><h3 style="margin:0 0 10px">Office – dự án &amp; thi thử MOS</h3>
    <div class="grid2"><div><table class="tbl"><tr><th>Dự án</th><th>HS</th><th>Lượt</th><th>TB /1000</th><th>TG TB</th></tr>${[...P.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 20).map(([k, e]) => `<tr><td>${esc(k)}</td><td>${e.st.size}</td><td>${e.n}</td><td>${Math.round(e.s / e.n)}</td><td>${mm(e.t / e.n)}</td></tr>`).join('')}</table></div>
    <div><h4 style="margin:0 0 6px">Nhiệm vụ hay kẹt nhất</h4><table class="tbl"><tr><th>Nhiệm vụ</th><th>Lần sai</th><th>Số em</th></tr>${[...W.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10).map(([k, f]) => `<tr><td style="font-size:13px">${esc(k)}</td><td>${f.n}</td><td>${f.who.size}</td></tr>`).join('')}</table></div></div>
    ${stuck.length ? `<h4 style="margin:14px 0 6px">Em đang kẹt (lần nộp gần nhất chưa trọn)</h4><div>${stuck.map((x) => `<span class="wchip" title="${esc((x.wrong || []).join('\n'))}"><b>${esc(x.name)}</b> <i>${esc(x.class)}</i> · ${esc(x.testTitle.replace(/^(Word|Excel|PowerPoint): /, ''))} · kẹt ${x.wrong.length} nhiệm vụ · ${mm(x.duration || 0)}</span>`).join('')}</div>` : ''}</div>`;
}
// ---------- thống kê ----------
function paneStats() {
  const r = filtered().filter((x) => x.mode !== 'challenge');
  const group = (key) => { const m = new Map(); for (const x of r) { const k = key(x) || '—'; const e = m.get(k) || { n: 0, s: 0, pass: 0, st: new Set(), hi: 0 }; e.n++; e.s += x.score; if (x.score >= PASS) e.pass++; e.st.add(x.name.toLowerCase() + '|' + x.class); e.hi = Math.max(e.hi, x.score); m.set(k, e); } return [...m.entries()]; };
  const row = ([k, e]) => `<tr><td><b>${esc(k)}</b></td><td>${e.st.size}</td><td>${e.n}</td><td>${Math.round(e.s / e.n)}</td><td>${e.hi}</td><td>${Math.round((e.pass / e.n) * 100)}%</td></tr>`;
  const head = (t) => `<tr><th>${t}</th><th>Học sinh</th><th>Lượt</th><th>TB</th><th>Cao nhất</th><th>Đạt</th></tr>`;
  const days = group((x) => iso(new Date(x.at))).sort((a, b) => a[0].localeCompare(b[0])), maxN = Math.max(1, ...days.map(([, e]) => e.n));
  const byTest = group((x) => x.testTitle.replace(/ \(\d+ điểm\)$/, '')).sort((a, b) => b[1].n - a[1].n).slice(0, 15);
  const dom = DOMS.map(() => [0, 0]); for (const x of r) for (const [k, v] of Object.entries(x.domains || {})) { if (!dom[k - 1]) continue; dom[k - 1][0] += v[0]; dom[k - 1][1] += v[1]; }
  const qs = new Map(); for (const x of r) { for (const id of x.qids || []) { const e = qs.get(id) || [0, 0]; e[1]++; qs.set(id, e); } for (const id of x.wrong || []) { const e = qs.get(id) || [0, 0]; e[0]++; qs.set(id, e); } }
  const hard = [...qs.entries()].filter(([id, [, n]]) => QBY[id] && n >= 2).map(([id, [w, n]]) => ({ q: QBY[id], w, n, p: w / n })).sort((a, b) => b.p - a.p || b.n - a.n).slice(0, 15);
  const schools = [...new Set(results.map((x) => x.school || ''))].filter(Boolean).sort();
  $('#pane').innerHTML = `${quickRange()}<div class="card filters">${schools.length > 1 ? `<label>Trường<select id="sSch"><option value="">Tất cả</option>${schools.map((c) => `<option ${F.sch === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>` : ''}
      <label>Từ ngày<input type="date" id="sFrom" value="${F.from}"></label><label>Đến ngày<input type="date" id="sTo" value="${F.to}"></label><span class="muted" style="align-self:center">${r.length} lượt làm bài${F.cls ? ' · lớp ' + esc(F.cls) : ''}</span></div>
  <div class="card" style="padding:16px 20px;margin-bottom:16px"><h3 style="margin:0 0 10px">Theo ngày</h3>${days.length ? `<div class="daychart">${days.map(([d, e]) => `<div class="dc" title="${d}: ${e.n} lượt · TB ${Math.round(e.s / e.n)}"><i style="height:${(e.n / maxN) * 100}%;background:${e.s / e.n >= PASS ? '#2a9d62' : e.s / e.n >= 500 ? '#e9a820' : '#d6453a'}"></i><b>${e.n}</b><span>${d.slice(8)}/${d.slice(5, 7)}</span></div>`).join('')}</div><p class="muted" style="font-size:12px;margin:6px 0 0">Cột = số lượt làm bài; màu = điểm trung bình (xanh ≥ ${PASS}, vàng ≥ 500, đỏ &lt; 500)</p>` : '<p class="muted">Chưa có dữ liệu.</p>'}</div>
  <div class="grid2"><div class="card"><h3>Theo trường</h3><table class="tbl">${head('Trường')}${group((x) => x.school).sort().map(row).join('')}</table></div>
    <div class="card"><h3>Theo lớp</h3><table class="tbl">${head('Lớp')}${group((x) => x.class).sort().map(row).join('')}</table></div></div>
  <div class="grid2" style="margin-top:16px"><div class="card"><h3>Theo đề</h3><table class="tbl">${head('Đề')}${byTest.map(row).join('')}</table></div>
    <div class="card"><h3>Tỉ lệ đúng theo chủ đề IC3</h3><div class="bars">${DOMS.map((n, i) => { const [c, t] = dom[i]; const p = t ? Math.round((c / t) * 100) : 0; return `<div class="br"><span>${i + 1}. ${n}</span><div class="bt"><i style="width:${p}%;background:${p > 80 ? '#2a9d62' : p > 50 ? '#e9a820' : '#d6453a'}"></i></div><b>${t ? p + '%' : '—'}</b></div>`; }).join('')}</div></div></div>
  ${officeCard(filtered())}
  <div class="card" id="watch" style="padding:18px 20px;margin-top:16px"><h3 style="margin:0 0 6px">Học sinh cần chú ý</h3><p class="muted" style="margin:0">Đang xem danh sách tài khoản…</p></div>
  ${hard.length ? `<div class="card" style="padding:18px 20px;margin-top:16px"><h3 style="margin:0 0 10px">15 câu học sinh hay sai nhất <span class="muted" style="font-size:13px;font-weight:500">– nên giảng lại</span></h3><table class="tbl"><tr><th>Câu hỏi</th><th>Sai / lượt</th><th>Tỉ lệ sai</th></tr>${hard.map((h) => `<tr><td>${esc(h.q.q)}</td><td>${h.w}/${h.n}</td><td>${Math.round(h.p * 100)}%</td></tr>`).join('')}</table></div>` : ''}`;
  bindQuick(paneStats);
  watchCard(r, hard);
  const b = (id, k) => { const e = $('#' + id); if (e) e.onchange = (ev) => { F[k] = ev.target.value; F.rk = ''; paneStats(); }; };
  b('sSch', 'sch'); b('sFrom', 'from'); b('sTo', 'to');
}

// ---------- Báo cáo Tin học: chỉ bài Ôn luyện IC3 (kiểm tra, luyện tập, ôn câu sai, đề thầy cô) – mỗi em một dòng ----------
const isIc3 = (x) => !['office', 'pcbuild', 'arena', 'typing', 'challenge', 'baihoc'].includes(x.mode);
async function paneIc3() {
  const key = (n, c) => String(n || '').trim().toLowerCase() + '|' + String(c || '').trim().toUpperCase(), now = Date.now(), DAY = 864e5;
  const from = new Date(F.from + 'T00:00:00').getTime(), to = new Date(F.to + 'T23:59:59').getTime();
  let acc = []; try { acc = (await T.accList()).list || []; } catch {}
  const classes = [...new Set([...results.filter(isIc3).map((x) => x.class), ...acc.map((a) => a.cls)].filter(Boolean))].sort();
  if (!F.cls && classes.length) F.cls = classes[0];
  const st = new Map(), mk = (name, cls, school) => ({ name, cls, school: school || '', L: [], dom: DOMS.map(() => [0, 0]), exam: 0 });
  for (const a of acc) if (a.cls === F.cls) st.set(key(a.name, a.cls), mk(a.name, a.cls, a.school));
  const R = results.filter((x) => isIc3(x) && x.class === F.cls && x.at >= from && x.at <= to).sort((a, b) => a.at - b.at);
  const cdom = DOMS.map(() => [0, 0]);
  for (const x of R) {
    const k = key(x.name, x.class); if (!st.has(k)) st.set(k, mk(x.name, x.class, x.school)); const e = st.get(k);
    e.L.push(x); if (x.mode === 'exam') e.exam++;
    for (const [d, v] of Object.entries(x.domains || {})) { const i = d - 1; if (!e.dom[i]) continue; e.dom[i][0] += v[0]; e.dom[i][1] += v[1]; cdom[i][0] += v[0]; cdom[i][1] += v[1]; }
  }
  const all = [...st.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const avg = (L) => (L.length ? Math.round(L.reduce((a, b) => a + b.score, 0) / L.length) : null);
  const trend = (e) => { if (e.L.length < 4) return null; const n = Math.min(3, Math.floor(e.L.length / 2)); return avg(e.L.slice(-n)) - avg(e.L.slice(0, n)); };
  const weak = (e) => { let b = null; e.dom.forEach(([c, t], i) => { if (t >= 3 && (!b || c / t < b.p)) b = { i, p: c / t }; }); return b && b.p < 0.8 ? b : null; };
  const status = (e) => { const a = avg(e.L), last = e.L.length ? e.L[e.L.length - 1].at : 0; return !e.L.length ? ['never', 'Chưa làm bài'] : now - last > 7 * DAY ? ['idle', `${Math.floor((now - last) / DAY)} ngày chưa làm`] : a < 500 ? ['low', 'Cần kèm thêm'] : a < PASS ? ['mid', 'Gần đạt'] : ['ok', 'Đạt']; };
  const done = all.filter((e) => e.L.length), cAvg = avg(R), pass = R.length ? Math.round((R.filter((x) => x.score >= PASS).length / R.length) * 100) : 0;
  const cnt = (f) => all.filter((e) => status(e)[0] === f).length;
  const dp = cdom.map(([c, t]) => (t ? Math.round((c / t) * 100) : null)), wi = dp.reduce((b, p, i) => (p !== null && (b < 0 || p < dp[b]) ? i : b), -1);
  const col = (p) => (p === null ? '#c7c7cc' : p >= 80 ? '#2a9d62' : p >= 50 ? '#e9a820' : '#d6453a');
  $('#pane').innerHTML = `${quickRange()}<div class="card filters"><label>Lớp<select id="iCls">${classes.map((c) => `<option ${c === F.cls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Từ ngày<input type="date" id="iFrom" value="${F.from}"></label><label>Đến ngày<input type="date" id="iTo" value="${F.to}"></label><span class="grow"></span><button class="btn sm" id="iExp">Xuất báo cáo Tin học (Excel)</button></div>
    <div class="ckpi"><div><b>${done.length}/${all.length}</b><span>em đã làm bài</span></div><div><b>${R.length}</b><span>lượt làm bài</span></div><div class="${cAvg >= PASS ? 'ok' : 'idle'}"><b>${cAvg ?? '—'}</b><span>điểm TB (/1000)</span></div><div class="ok"><b>${pass}%</b><span>lượt đạt từ ${PASS}</span></div><div class="never"><b>${cnt('never') + cnt('idle') + cnt('low')}</b><span>em cần chú ý</span></div></div>
    <div class="card" style="padding:16px 20px;margin-bottom:14px"><h3 style="margin:0 0 10px">Tỉ lệ đúng theo chủ đề – lớp ${esc(F.cls || '')}${wi >= 0 ? ` <span class="muted" style="font-size:13px;font-weight:500">· yếu nhất: <b style="color:#c4001a">${DOMS[wi]}</b> – nên ôn lại cả lớp</span>` : ''}</h3>
      <div class="bars">${DOMS.map((n, i) => `<div class="br"><span>${i + 1}. ${n}</span><div class="bt"><i style="width:${dp[i] || 0}%;background:${col(dp[i])}"></i></div><b>${dp[i] === null ? '—' : dp[i] + '%'}</b></div>`).join('')}</div></div>
    <div class="card" style="padding:0;overflow:auto"><table class="tbl cls"><tr><th>#</th><th>Học sinh</th><th>Lượt</th><th>Kiểm tra</th><th>Điểm TB</th><th>Cao nhất</th><th>Gần nhất</th><th>Tiến bộ</th><th>Chủ đề yếu</th><th>Lần cuối</th><th>Tình trạng</th></tr>
      ${all.map((e, i) => { const [f, t] = status(e), a = avg(e.L), tr = trend(e), w = weak(e), last = e.L[e.L.length - 1];
        return `<tr><td>${i + 1}</td><td><a href="#" data-who="${esc(e.name)}"><b>${esc(e.name)}</b></a></td><td>${e.L.length || '—'}</td><td>${e.exam || '—'}</td><td class="${a >= PASS ? 'g' : ''}">${a ?? '—'}</td><td>${e.L.length ? Math.max(...e.L.map((x) => x.score)) : '—'}</td><td>${last ? last.score : '—'}</td>
          <td>${tr === null ? '<span class="muted">—</span>' : `<span style="color:${tr > 0 ? '#1f8a3b' : tr < 0 ? '#c4001a' : '#6e6e73'};font-weight:700">${tr > 0 ? '▲ +' : tr < 0 ? '▼ ' : ''}${tr}</span>`}</td>
          <td>${w ? `${w.i + 1}. ${DOMS[w.i]} <span class="muted">(${Math.round(w.p * 100)}%)</span>` : '<span class="muted">—</span>'}</td><td>${last ? new Date(last.at).toLocaleDateString('vi-VN') : '—'}</td><td><span class="cflag ${f === 'mid' ? 'idle' : f}">${t}</span></td></tr>`; }).join('') || '<tr><td colspan="11" class="muted">Chưa có học sinh nào trong lớp này.</td></tr>'}</table></div>
    <p class="muted" style="font-size:12.5px">Chỉ gồm bài Ôn luyện IC3 (luyện tập, kiểm tra, ôn câu sai, đề thầy cô giao) – không gồm Office, lắp máy, Đấu trường, gõ phím. "Tiến bộ" = điểm TB 3 bài gần nhất trừ 3 bài đầu tiên (cần ít nhất 4 bài). "Chủ đề yếu" = chủ đề em đúng dưới 80% (ít nhất 3 câu). Bấm tên một em để xem từng bài.</p>`;
  bindQuick(paneIc3);
  $('#iCls').onchange = (ev) => { F.cls = ev.target.value; paneIc3(); };
  $('#iFrom').onchange = (ev) => { F.from = ev.target.value; F.rk = ''; paneIc3(); };
  $('#iTo').onchange = (ev) => { F.to = ev.target.value; F.rk = ''; paneIc3(); };
  $('#pane').querySelectorAll('[data-who]').forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); F.q = a.dataset.who; go('reports', 'results'); }));
  $('#iExp').onclick = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['BÁO CÁO TÌNH HÌNH LÀM BÀI TIN HỌC (IC3)', 'Lớp ' + F.cls, 'Từ', F.from, 'Đến', F.to], ['Số em đã làm', `${done.length}/${all.length}`, 'Lượt làm bài', R.length, 'Điểm TB lớp', cAvg ?? '', 'Tỉ lệ lượt đạt', pass + '%'], [],
      ['STT', 'Họ tên', 'Lớp', 'Trường', 'Số lượt', 'Số bài kiểm tra', 'Điểm TB (/1000)', 'Cao nhất', 'Gần nhất', 'Tiến bộ', 'Chủ đề yếu nhất', 'Lần làm cuối', 'Tình trạng', ...DOMS.map((d, i) => `CĐ${i + 1} đúng %`)],
      ...all.map((e, i) => { const w = weak(e), last = e.L[e.L.length - 1]; return [i + 1, e.name, e.cls, e.school, e.L.length, e.exam, avg(e.L) ?? '', e.L.length ? Math.max(...e.L.map((x) => x.score)) : '', last ? last.score : '', trend(e) ?? '', w ? DOMS[w.i] : '', last ? new Date(last.at).toLocaleDateString('vi-VN') : '', status(e)[1], ...e.dom.map(([c, t]) => (t ? Math.round((c / t) * 100) : ''))]; }),
      [], ['TỈ LỆ ĐÚNG THEO CHỦ ĐỀ (CẢ LỚP)'], ...DOMS.map((d, i) => [`${i + 1}. ${d}`, dp[i] === null ? '' : dp[i] + '%'])];
    T.exportCsv(`BaoCaoTinHoc_${F.cls}_${F.from}_${F.to}.csv`, rows.map((r) => r.map(q).join(',')).join('\r\n')).then((p) => p && toast('Đã xuất: ' + p, 4000));
  };
}
// ---------- Lớp của tôi: mỗi em một dòng, gộp mọi phòng (Ôn luyện, Office, gõ phím, lắp máy, Đấu trường) ----------
async function paneClass() {
  const key = (n, c) => String(n || '').trim().toLowerCase() + '|' + String(c || '').trim().toUpperCase(), now = Date.now(), DAY = 864e5;
  const from = new Date(F.from + 'T00:00:00').getTime(), to = new Date(F.to + 'T23:59:59').getTime();
  let acc = []; try { acc = (await T.accList()).list || []; } catch {}
  const classes = [...new Set([...results.map((x) => x.class), ...acc.map((a) => a.cls)].filter(Boolean))].sort();
  if (!F.cls && classes.length) F.cls = classes[0];
  const st = new Map(), mk = (name, cls, school) => ({ name, cls, school: school || '', ic3: [], off: new Map(), mos: 0, wpm: 0, pc: 0, arena: 0, last: 0, n: 0, stuck: [] });
  for (const a of acc) if (a.cls === F.cls) st.set(key(a.name, a.cls), mk(a.name, a.cls, a.school));
  for (const x of [...results, ...typingRes]) {
    if (x.class !== F.cls || x.at < from || x.at > to) continue;
    const k = key(x.name, x.class); if (!st.has(k)) st.set(k, mk(x.name, x.class, x.school)); const e = st.get(k);
    e.n++; e.last = Math.max(e.last, x.at);
    if (x.mode === 'office') { if (String(x.testId).startsWith('mos-')) e.mos = Math.max(e.mos, x.score); else { const o = e.off.get(x.testId) || 0; e.off.set(x.testId, Math.max(o, x.score)); if (x.score < 1000 && (x.wrong || []).length) e.stuck.push(x.testTitle); } }
    else if (x.mode === 'typing') e.wpm = Math.max(e.wpm, x.score);
    else if (x.mode === 'pcbuild') e.pc = Math.max(e.pc, x.score);
    else if (x.mode === 'arena') e.arena++;
    else if (x.mode !== 'challenge') e.ic3.push(x.score);
  }
  const all = [...st.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const avg = (L) => (L.length ? Math.round(L.reduce((a, b) => a + b, 0) / L.length) : null);
  const offDone = (e) => [...e.off.values()].filter((v) => v >= 1000).length;
  const flag = (e) => (!e.n ? ['never', 'Chưa làm gì'] : now - e.last > 7 * DAY ? ['idle', `${Math.floor((now - e.last) / DAY)} ngày chưa làm`] : avg(e.ic3) !== null && avg(e.ic3) < 500 ? ['low', 'Điểm IC3 thấp'] : e.stuck.length ? ['stuck', 'Kẹt dự án Office'] : ['ok', 'Ổn']);
  const cnt = (f) => all.filter((e) => flag(e)[0] === f).length;
  const cell = (v, good) => (v === null || v === 0 || v === '' ? '<td class="muted">—</td>' : `<td class="${good ? 'g' : ''}">${v}</td>`);
  $('#pane').innerHTML = `${quickRange()}<div class="card filters"><label>Lớp<select id="cCls">${classes.map((c) => `<option ${c === F.cls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Từ ngày<input type="date" id="cFrom" value="${F.from}"></label><label>Đến ngày<input type="date" id="cTo" value="${F.to}"></label><span class="grow"></span><button class="btn sm" id="cExp">Xuất Excel cả lớp</button></div>
    <div class="ckpi"><div><b>${all.length}</b><span>học sinh</span></div><div class="ok"><b>${cnt('ok')}</b><span>đang ổn</span></div><div class="never"><b>${cnt('never')}</b><span>chưa làm gì</span></div><div class="idle"><b>${cnt('idle')}</b><span>&gt;7 ngày nghỉ</span></div><div class="low"><b>${cnt('low') + cnt('stuck')}</b><span>cần kèm thêm</span></div></div>
    <div class="card" style="padding:0;overflow:auto"><table class="tbl cls"><tr><th>#</th><th>Học sinh</th><th>Lượt</th><th>IC3 TB</th><th>Office xong</th><th>MOS</th><th>Gõ phím</th><th>Lắp máy</th><th>Đấu trường</th><th>Lần cuối</th><th>Tình trạng</th></tr>
      ${all.map((e, i) => { const [f, t] = flag(e), a = avg(e.ic3); return `<tr><td>${i + 1}</td><td><a href="#" data-who="${esc(e.name)}"><b>${esc(e.name)}</b></a></td><td>${e.n}</td>${cell(a, a >= 700)}${cell(e.off.size ? `${offDone(e)}/${e.off.size}` : '', e.off.size && offDone(e) === e.off.size)}${cell(e.mos, e.mos >= 700)}${cell(e.wpm ? e.wpm + ' từ/ph' : '')}${cell(e.pc)}${cell(e.arena)}<td>${e.last ? new Date(e.last).toLocaleDateString('vi-VN') : '—'}</td><td><span class="cflag ${f}" title="${esc(e.stuck.join('\n'))}">${t}</span></td></tr>`; }).join('') || '<tr><td colspan="11" class="muted">Chưa có học sinh nào trong lớp này.</td></tr>'}</table></div>
    <p class="muted" style="font-size:12.5px">Bấm tên một em để xem từng bài em đã làm. Dữ liệu gồm bài nộp qua mạng LAN và Internet trong khoảng ngày đã chọn; "Office xong" = số dự án đạt trọn điểm / số dự án đã nộp.</p>`;
  bindQuick(paneClass);
  $('#cCls').onchange = (ev) => { F.cls = ev.target.value; paneClass(); };
  $('#cFrom').onchange = (ev) => { F.from = ev.target.value; F.rk = ''; paneClass(); };
  $('#cTo').onchange = (ev) => { F.to = ev.target.value; F.rk = ''; paneClass(); };
  $('#pane').querySelectorAll('[data-who]').forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); Object.assign(F, { q: a.dataset.who }); sub.reports = 'results'; go('reports', 'results'); }));
  $('#cExp').onclick = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['BÁO CÁO TỔNG HỢP LỚP', F.cls, 'Từ', F.from, 'Đến', F.to], [], ['STT', 'Họ tên', 'Lớp', 'Trường', 'Số lượt nộp bài', 'IC3 điểm TB (/1000)', 'Số bài IC3', 'Dự án Office đạt trọn', 'Dự án Office đã nộp', 'Thi thử MOS cao nhất', 'Gõ phím (từ/phút)', 'Lắp máy cao nhất', 'Số trận Đấu trường', 'Lần làm cuối', 'Tình trạng', 'Dự án Office còn kẹt'],
      ...all.map((e, i) => [i + 1, e.name, e.cls, e.school, e.n, avg(e.ic3) ?? '', e.ic3.length, offDone(e), e.off.size, e.mos || '', e.wpm || '', e.pc || '', e.arena || '', e.last ? new Date(e.last).toLocaleDateString('vi-VN') : '', flag(e)[1], e.stuck.join('; ')])];
    T.exportCsv(`TongHopLop_${F.cls}_${F.from}_${F.to}.csv`, '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n')).then((p) => p && toast('Đã xuất: ' + p, 4000));
  };
}
// ---------- xếp hạng ----------
function paneLb() {
  const classes = [...new Set(results.map((x) => x.class))].sort();
  const cls = F.lbCls ?? classes[0] ?? '';
  const m = new Map(); for (const x of results) { if (cls && x.class !== cls) continue; const k = x.name.toLowerCase(); const e = m.get(k) || { name: x.name, xp: 0, n: 0, best: 0 }; e.xp += x.xp; e.n++; e.best = Math.max(e.best, x.score); m.set(k, e); }
  const rows = [...m.values()].sort((a, b) => b.xp - a.xp);
  $('#pane').innerHTML = `<div class="card filters"><label>Lớp<select id="lbC">${classes.map((c) => `<option ${c === cls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
    <div class="card" style="padding:6px 12px;margin-top:12px"><table class="lb"><tr><th>Hạng</th><th>Học sinh</th><th>Tổng XP</th><th>Số lượt</th><th>Điểm cao nhất</th></tr>${rows.map((x, i) => `<tr><td class="rk">${`<span class="rkn r${i + 1}">${i + 1}</span>`}</td><td>${esc(x.name)}</td><td><b>${x.xp}</b></td><td>${x.n}</td><td>${x.best}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Chưa có dữ liệu</td></tr>'}</table></div>`;
  const s = $('#lbC'); if (s) s.onchange = (e) => { F.lbCls = e.target.value; paneLb(); };
}

// ---------- cài đặt ----------
function paneSettings() {
  $('#pane').innerHTML = `<div class="grid2"><div class="card"><h3>Đổi mật khẩu ${ME.local ? 'giáo viên của máy này' : 'tài khoản ' + esc(ME.u)}</h3>
    <input class="field" type="password" id="o" placeholder="Mật khẩu hiện tại"><input class="field" type="password" id="n" placeholder="Mật khẩu mới (ít nhất 4 ký tự)" style="margin-top:8px"><input class="field" type="password" id="n2" placeholder="Nhập lại mật khẩu mới" style="margin-top:8px">
    <div class="pwmsg" id="cpmsg"></div><button class="btn sm" id="cp" style="margin-top:8px">Đổi mật khẩu</button>
    <h3 style="margin-top:22px">AI soạn bài giảng</h3><p class="muted" style="font-size:13.5px">Dán khoá Google Gemini (miễn phí) để AI soạn / chỉnh nội dung bài giảng. Lấy khoá tại <a href="https://aistudio.google.com/apikey" target="_blank">aistudio.google.com/apikey</a> → <b>Create API key</b>.</p>
    <input class="field" id="aik" type="password" placeholder="AIza…" value="${esc(aiKey())}"><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" id="aiSave">Lưu khoá</button><button class="btn sm ghost" id="aiTest">Thử AI</button><span class="pwmsg" id="aim"></span></div>
    <label class="chk" style="display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-size:13.5px"><input type="checkbox" id="aiAuto" ${aiAutoOn() ? 'checked' : ''}><span><b>AI tự viết lời giải cho câu hỏi</b> – chạy ngầm khi mở app và khi xuất bản đề, chỉ viết cho câu chưa có. Học sinh làm <b>sai</b> câu nào sẽ thấy lời giải câu đó (học sinh không sửa được).</span></label>
    <label class="chk" style="display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-size:13.5px"><input type="checkbox" id="aiSk" ${localStorage.getItem('thl.t.aiSketch') !== '0' ? 'checked' : ''}><span><b>AI tự vẽ bảng cho câu dài</b> – vẽ nháp tình huống trong đề thành hình để học sinh dễ hiểu. Học sinh chỉ thấy bảng thầy cô đã duyệt. Nội dung câu hỏi được gửi tới Google Gemini.</span></label>
    <h3 style="margin-top:22px">GIF / meme từ GIPHY</h3><p class="muted" style="font-size:13.5px">Dán khoá GIPHY (miễn phí) để tìm GIF cho câu hỏi và gợi ý meme. Lấy khoá tại <a href="https://developers.giphy.com/dashboard/" target="_blank">developers.giphy.com</a> → <b>Create an App</b> → <b>API</b>.</p>
    <input class="field" id="gpk" type="password" placeholder="Khoá GIPHY" value="${esc(localStorage.getItem('thl.giphy') || '')}"><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" id="gpSave">Lưu khoá</button><span class="pwmsg" id="gpm"></span></div>
    ${ME.local ? '<h3 style="margin-top:22px">Mã khôi phục</h3><p class="muted" style="font-size:13.5px">Dùng khi quên mật khẩu. Tạo mã mới sẽ làm mã cũ hết hiệu lực.</p><button class="btn sm ghost" id="rec">Tạo mã khôi phục mới</button>' : ''}</div>
    <div class="card"><h3>Giao diện</h3><p class="muted" style="font-size:13.5px">Bộ màu của app trên máy này.</p><div class="th-pick">${THEMES.map(([k, n, c]) => `<button data-th="${k}" class="${document.body.classList.contains('th-' + k) ? 'on' : ''}"><i>${c.map((x) => `<b style="background:${x}"></b>`).join('')}</i>${n}</button>`).join('')}</div>
    <h3 style="margin-top:20px">Nhập kết quả từ tệp</h3><p class="muted" style="font-size:13.5px">Dùng khi không có mạng LAN: trên máy học sinh, các bài chưa gửi được có thể xuất ra tệp .json để nhập vào đây.</p><button class="btn sm ghost" id="imp">Chọn tệp kết quả…</button>
    <h3 style="margin-top:20px">Dữ liệu</h3><p class="muted" style="font-size:13.5px">Đang lưu ${results.length} kết quả trên máy này.</p><button class="btn sm ghost" id="clr" style="color:#d70015">Xoá ${filtered().length} kết quả đang lọc ở Báo cáo</button></div></div>`;
  document.querySelectorAll('[data-th]').forEach((b) => (b.onclick = () => { setTheme(b.dataset.th); try { localStorage.setItem('thl.theme2', b.dataset.th); } catch {} document.querySelectorAll('[data-th]').forEach((x) => x.classList.toggle('on', x === b)); }));
  $('#gpSave').onclick = () => { localStorage.setItem('thl.giphy', $('#gpk').value.trim()); const m = $('#gpm'); m.textContent = 'Đã lưu'; m.className = 'pwmsg ok'; };
  $('#aiAuto').onchange = (e) => localStorage.setItem('thl.t.aiAuto', e.target.checked ? '1' : '0');
  $('#aiSk').onchange = (e) => localStorage.setItem('thl.t.aiSketch', e.target.checked ? '1' : '0');
  $('#aiSave').onclick = () => { setAiKey($('#aik').value); setTimeout(() => aiAuto(T, toast), 500); const m = $('#aim'); m.textContent = 'Đã lưu'; m.className = 'pwmsg ok'; };
  $('#aiTest').onclick = async () => { const m = $('#aim'); m.textContent = 'Đang thử…'; m.className = 'pwmsg'; const r = await T.ai({ key: $('#aik').value, prompt: 'Trả về JSON {"ok":true}' }); m.textContent = r.ok ? 'AI hoạt động' : r.msg; m.className = 'pwmsg ' + (r.ok ? 'ok' : 'no'); };
  const cpm = (t, ok) => { const m = $('#cpmsg'); m.textContent = t; m.className = 'pwmsg ' + (ok ? 'ok' : 'no'); };
  $('#cp').onclick = async () => {
    if (!$('#o').value) return cpm('Hãy nhập mật khẩu hiện tại');
    if ($('#n').value.length < 4) return cpm('Mật khẩu mới cần ít nhất 4 ký tự');
    if ($('#n').value !== $('#n2').value) return cpm('Hai ô mật khẩu mới chưa khớp');
    const r = ME.local ? await T.setPassword({ old: $('#o').value, next: $('#n').value }) : await T.acct.changePw($('#o').value, $('#n').value);
    if (r.ok) { ['o', 'n', 'n2'].forEach((k) => ($('#' + k).value = '')); cpm('Đã đổi mật khẩu. Lần sau mở khoá bằng mật khẩu mới.', true); toast('Đã đổi mật khẩu'); } else cpm(r.msg);
  };
  if ($('#rec')) $('#rec').onclick = () => showRecovery(false);
  $('#imp').onclick = async () => { const n = await T.importFiles(); results = (await T.results()).filter((r) => r.mode !== 'typing'); toast(`Đã nhập ${n} kết quả`); draw(); };
  $('#clr').onclick = async () => { const ids = filtered().map((x) => x.id); if (!ids.length || !(await sure('Xoá kết quả đang lọc?', `Xoá vĩnh viễn ${ids.length} kết quả. Không thể hoàn tác.`, 'Xoá', true))) return; await T.del(ids); results = (await T.results()).filter((r) => r.mode !== 'typing'); draw(); };
}
