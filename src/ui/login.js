// Đăng nhập học sinh: cửa đầu tiên khi mở IT Island. Kiểm tài khoản (máy thầy cô → Internet → bản nhớ trên máy), đổi dữ liệu trên máy sang em vừa vào,
// tải tiến độ mới nhất từ mạng về rồi mới mở trang chủ. login.html?out = đăng xuất (gửi dữ liệu lên mạng trước khi rời).
import { levelInfo, mergeProf } from '../ic3/levels.js';
import { swapTo, pull, push } from './bag.js';

const $ = (id) => document.getElementById(id), { DS } = window, box = $('box'), api = window.desktop && window.desktop.ic3, Q = new URLSearchParams(location.search);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const ini = (n) => esc(String(n || '?').trim().split(/\s+/).slice(-2).map((x) => x[0]).join('').toUpperCase());
const wait = (p, ms, d) => Promise.race([p, new Promise((r) => setTimeout(() => r(d), ms))]);
const NEXT = Q.get('go') === 'island' ? 'ic3/world/world.html' : 'index.html';

function steps(title, L) { // L: [[chữ, trạng thái ''|on|ok|no]]
  box.innerHTML = `<h1>${title}</h1><ol class="steps">${L.map(([t, s]) => `<li class="${s}"><i>${s === 'ok' ? DS.icon('check', 16) : s === 'no' ? '!' : ''}</i><span>${t}</span></li>`).join('')}</ol>`;
}

function form(user = '', msg = '') {
  const recent = Object.entries(get('thl.ic3.profiles', {})).filter(([k, p]) => p && p.u === k && !k.startsWith('g_')).sort((a, b) => (b[1].lastLogin || 0) - (a[1].lastLogin || 0)).slice(0, 4);
  box.innerHTML = `<div class="brand">${DS.logo(36)}IT Island<span class="net wait" id="lnet" role="status" hidden><i></i><span></span></span></div><h1>Chào em, mình lên đảo nào!</h1>
    <form id="f" style="display:contents"><label class="ds-field"><span>Tên đăng nhập</span><input class="ds-input" id="u" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ví dụ: 26alnvhung" value="${esc(user)}"></label>
    <label class="ds-field"><span>Mật khẩu</span><span class="pw"><input class="ds-input" id="p" type="password" maxlength="40"><button type="button" id="eye" aria-pressed="false">Hiện</button></span></label>
    <div class="ds-error" id="err" role="alert" ${msg ? '' : 'hidden'}>${esc(msg)}</div><div id="fix" hidden></div>
    <button class="ds-btn lg go" id="go" type="submit">Đăng nhập</button></form>
    ${recent.length ? `<div class="rec"><p>Các bạn đã dùng máy này</p>${recent.map(([k, p]) => `<button data-u="${esc(k)}"><span class="ds-avatar" style="--sz:34px">${ini(p.name)}</span><span>${esc(p.name)}<small>${p.class ? 'Lớp ' + esc(p.class) : esc(k)}</small></span></button>`).join('')}</div>` : ''}
    <p class="fine">Thầy cô cấp tài khoản cho em. Quên mật khẩu thì nhờ thầy cô đặt lại. Thầy cô đăng nhập ở ứng dụng IT Island Giáo viên.</p><p class="fine" id="guest" hidden>Máy đang không có mạng. <button class="link" id="gGo">Học không cần tài khoản</button> (kết quả chỉ lưu trên máy này)</p>`;
  $('eye').onclick = () => { const h = $('p').type === 'password'; $('p').type = h ? 'text' : 'password'; $('eye').textContent = h ? 'Ẩn' : 'Hiện'; $('eye').setAttribute('aria-pressed', h); $('p').focus(); };
  box.querySelectorAll('.rec button').forEach((b) => (b.onclick = () => { $('u').value = b.dataset.u; $('p').focus(); }));
  $('f').onsubmit = (e) => { e.preventDefault(); login(); };
  $('gGo').onclick = async () => { try { await swapTo('_khach'); sessionStorage.setItem('thl.guest', '1'); location.replace('index.html'); } catch (e) { fail(e.message); } };
  $(user ? 'p' : 'u').focus();
  netTick();
}
// đang nối tới đâu; mất mạng thì hỏi lại 5 giây một lần cho tới khi có
const NET = { online: 'Có Internet', lan: 'Nối máy thầy cô', offline: 'Không có mạng' }; let netT = 0;
async function netTick() {
  clearTimeout(netT); if (!api || !api.net) return; const n = await api.net().catch(() => ({ mode: 'offline' })), e = $('lnet'); if (!e || !n) return; // đã qua bước khác
  const t = NET[n.mode] || ''; if (e.lastChild.textContent !== t) { e.hidden = !t; e.className = 'net ' + n.mode; e.lastChild.textContent = t; } $('guest').hidden = n.mode !== 'offline'; netT = setTimeout(netTick, n.mode === 'offline' ? 5000 : 20000);
}
function fail(m) { const e = $('err'); if (!e) return form($('u') ? $('u').value : '', m); e.textContent = m; e.hidden = false; $('p').setAttribute('aria-invalid', true); }

// máy chưa biết máy thầy cô / Internet của trường: làm một lần
function fixNet() {
  const d = $('fix'); if (!d.hidden) return; d.hidden = false;
  d.innerHTML = `<label class="ds-field"><span>Mã kết nối của trường (bắt đầu bằng THL1.)</span><textarea class="ds-input" id="code" placeholder="Thầy cô lấy ở Quản trị, mục Kết nối Internet"></textarea></label><label class="ds-field" style="margin-top:10px"><span>Hoặc địa chỉ máy thầy cô</span><input class="ds-input" id="host" placeholder="Ví dụ: 192.168.1.10"></label><button class="ds-btn secondary" type="button" id="save" style="margin-top:10px">Lưu và đăng nhập lại</button>`;
  $('save').onclick = async () => {
    const c = $('code').value.trim(), h = $('host').value.trim(); if (!c && !h) return fail('Dán mã kết nối hoặc nhập địa chỉ máy thầy cô.');
    if (c) { const r = await api.cloudSet(c).catch((e) => ({ ok: false, msg: e.message })); if (r && r.ok === false) return fail('Mã kết nối không đúng. ' + (r.msg || '')); }
    if (h) await api.setHost(h).catch(() => {});
    login();
  };
}

async function login() {
  const u = $('u').value.trim().toLowerCase(), pw = $('p').value; if (!u) { $('u').focus(); return fail('Em nhập tên đăng nhập nhé.'); } if (!pw) { $('p').focus(); return fail('Em nhập mật khẩu nhé.'); }
  if (!api || !api.accLogin) return fail('Hãy mở bằng ứng dụng IT Island.');
  $('go').disabled = true; $('go').textContent = 'Đang kiểm tra…'; $('err').hidden = true;
  const r = await api.accLogin(u, pw).catch((e) => ({ ok: false, msg: e.message }));
  if (!r || !r.ok) { $('go').disabled = false; $('go').textContent = 'Đăng nhập'; fail((r && r.msg) || 'Chưa đăng nhập được. Em thử lại nhé.'); if (/Chưa kết nối/.test((r && r.msg) || '')) fixNet(); return; }
  const a = r.acc, hi = 'Chào ' + esc(a.name.trim().split(/\s+/).pop()) + '!'; let got = 'off', acc = 'Đúng tài khoản' + [a.cls && ', lớp ' + a.cls, a.school && ', ' + a.school].filter(Boolean).map(esc).join('');
  steps(hi, [[acc, 'ok'], ['Đang tải dữ liệu của em về máy', 'on'], ['Mở trang chủ', '']]);
  try { await swapTo(a.u); } catch (e) { return form(a.u, e.message); }
  // hồ sơ cũ (đăng nhập bằng họ tên + lớp trước đây) gộp vào tài khoản
  let P = get('thl.ic3.profiles', {}); const old = P[a.name.trim().toLowerCase() + '|' + String(a.cls || '').trim().toUpperCase()];
  if (old) { P[a.u] = P[a.u] ? mergeProf(P[a.u], old) : { ...old }; set('thl.ic3.profiles', P); const L = get('thl.ic3.looks', {}), ok = a.name.trim().toLowerCase() + '|' + String(a.cls || '').trim().toUpperCase(); if (L[ok] && !L[a.u]) { L[a.u] = L[ok]; set('thl.ic3.looks', L); } }
  sessionStorage.removeItem('thl.pulled'); sessionStorage.removeItem('thl.lan'); got = await wait(pull(a.u), 12000, 'off');
  P = get('thl.ic3.profiles', {}); const D0 = { xp: 0, streak: 0, lastDay: '', best: {}, wrong: {}, badges: {}, created: Date.now() }, S0 = { answered: 0, correct: 0, tests: 0, perfect: 0, passes: 0, maxCombo: 0, hotOk: 0, chBest: 0, fixed: 0 };
  const m = P[a.u] || {}, p = { ...D0, ...m, st: { ...S0, ...m.st } }; // hồ sơ tải về thiếu mục nào thì bù mục đó
  P[a.u] = Object.assign(p, { u: a.u, name: a.name, class: a.cls || p.class || '', school: a.school || p.school || '', lastLogin: Date.now() }); set('thl.ic3.profiles', P);
  sessionStorage.removeItem('thl.guest'); sessionStorage.setItem('thl.ic3.me', a.u); sessionStorage.setItem('thl.ic3.h', r.h);
  const lv = `cấp ${levelInfo(p.xp || 0).lv}, ${p.xp || 0} XP`;
  steps(hi, [[acc, 'ok'], got === 'ok' ? ['Đã tải dữ liệu mới nhất: ' + lv, 'ok'] : got === 'none' ? ['Tài khoản mới, bắt đầu từ hôm nay', 'ok'] : ['Chưa nối được máy thầy cô hay Internet, dùng dữ liệu trên máy này: ' + lv, 'no'], ['Mở trang chủ', 'on']]);
  setTimeout(() => location.replace(NEXT), got === 'off' ? 1600 : 900);
}

(async () => {
  const me = sessionStorage.getItem('thl.ic3.me');
  if (Q.has('out') && me) {
    steps('Hẹn gặp lại em!', [['Đang lưu dữ liệu của em', 'on']]); await wait(push(), 8000, false).catch(() => {});
  }
  const why = sessionStorage.getItem('thl.outmsg') || ''; // đảo đưa em về đây: nói rõ vì sao
  for (const k of ['thl.ic3.me', 'thl.ic3.h', 'thl.pulled', 'thl.lan', 'thl.guest', 'thl.outmsg']) sessionStorage.removeItem(k);
  if (api && api.accOut) api.accOut().catch(() => {});
  form(Q.get('u') || '', why);
})();
