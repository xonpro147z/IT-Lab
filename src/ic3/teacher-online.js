// Trang "Đang online" của giáo viên: xem cả lớp một lượt, tìm, lọc, chọn nhiều em. Chỉ đọc dữ liệu máy chủ lớp đang có, không gửi gì tới máy học sinh.
const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
export const keyOf = (s) => String(s.name).trim().toLowerCase() + '|' + s.class; // giống khoá trong lan.js
export const stateOf = (s, now = Date.now()) => (now - s.at > 35000 ? 'lost' : /^Đang làm/.test(s.activity || '') ? 'work' : 'on'); // máy học sinh báo 15 giây một lần
export function pickOnline(list, { q = '', cls = '', st = '' } = {}, now) {
  const k = plain(q.trim()); return list.filter((s) => (!cls || s.class === cls) && (!st || stateOf(s, now) === st) && (!k || plain(s.name + ' ' + s.class + ' ' + (s.ip || '')).includes(k))).sort((a, b) => a.class.localeCompare(b.class, 'vi', { numeric: true }) || a.name.trim().split(/\s+/).pop().localeCompare(b.name.trim().split(/\s+/).pop(), 'vi') || a.name.localeCompare(b.name, 'vi'));
}
export const absent = (accs, online, cls) => { const on = new Set(online.map(keyOf)); return accs.filter((a) => a.class === cls && !on.has(keyOf(a))); };

const ST = { on: 'Đang mở', work: 'Đang làm bài', lost: 'Mất tín hiệu' };
const V = { q: '', cls: '', st: '', sel: new Set(), accs: null, view: (() => { try { return localStorage.getItem('thl.gv.onview') || 'grid'; } catch { return 'grid'; } })() };
let C = null;
export function paneOnline(ctx) {
  C = ctx; const { $, T } = C;
  $('#pane').innerHTML = `<div class="on-page"><div class="card on-bar"><input class="field" type="search" id="onQ" placeholder="Tìm tên, lớp, địa chỉ" aria-label="Tìm học sinh đang online" value="${C.esc(V.q)}"><select class="field" id="onC" aria-label="Lọc theo lớp"></select>
    <div class="qrange" id="onS" role="radiogroup" aria-label="Lọc theo trạng thái"></div><span class="grow"></span><div class="qrange" id="onV" role="radiogroup" aria-label="Kiểu xem"><button role="radio" data-v="grid">Lưới</button><button role="radio" data-v="list">Danh sách</button></div></div>
    <div class="on-pick"><label class="chk"><input type="checkbox" id="onAll"> Chọn tất cả đang hiện</label><span id="onN" role="status"></span><span class="grow"></span><button class="btn sm ghost" id="onCopy">Chép tên</button><button class="btn sm ghost" id="onCsv">Xuất Excel</button></div>
    <div id="onL"></div><div id="onAbs"></div></div>`;
  $('#onQ').oninput = (e) => { V.q = e.target.value; refreshOnline(); }; $('#onC').onchange = (e) => { V.cls = e.target.value; refreshOnline(); };
  $('#onS').onclick = (e) => { const b = e.target.closest('button'); if (b) { V.st = b.dataset.s; refreshOnline(); $(`#onS [data-s="${V.st}"]`).focus(); } };
  $('#onV').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; V.view = b.dataset.v; try { localStorage.setItem('thl.gv.onview', V.view); } catch {} refreshOnline(); };
  $('#onAll').onchange = (e) => { for (const s of shown()) e.target.checked ? V.sel.add(keyOf(s)) : V.sel.delete(keyOf(s)); refreshOnline(); };
  $('#onL').onclick = (e) => { const r = e.target.closest('[data-k]'); if (!r) return; const s = C.online().find((x) => keyOf(x) === r.dataset.k); if (e.target.closest('[data-res]')) return s && C.showResults(s.name, s.class); };
  $('#onL').onchange = (e) => { const r = e.target.closest('[data-k]'); if (!r) return; e.target.checked ? V.sel.add(r.dataset.k) : V.sel.delete(r.dataset.k); refreshOnline(); };
  $('#onCopy').onclick = () => { const L = chosen(); navigator.clipboard.writeText(L.map((s) => `${s.name}\t${s.class}`).join('\n')).then(() => C.toast(`Đã chép tên ${L.length} em`), () => C.toast('Chưa chép được')); };
  $('#onCsv').onclick = () => { const L = chosen(), q = (v) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`; T.exportCsv(`DangOnline_${V.cls || 'TatCa'}.csv`, [['Họ tên', 'Lớp', 'Trạng thái', 'Đang làm gì', 'Địa chỉ máy', 'Bài hôm nay', 'Điểm gần nhất'], ...L.map((s) => { const t = today(s); return [s.name, s.class, ST[stateOf(s)], s.activity, s.ip, t.n, t.last]; })].map((r) => r.map(q).join(',')).join('\r\n')).then((p) => p && C.toast('Đã xuất: ' + p, 4000)); };
  V.html = ''; refreshOnline(); // danh sách tài khoản để biết em nào chưa vào; máy không có thì bỏ qua
  T.accList().then((D) => { V.accs = (D && D.list) || []; refreshOnline(); }).catch(() => {});
}
const shown = () => pickOnline(C.online(), V), chosen = () => { const L = shown(), S = L.filter((s) => V.sel.has(keyOf(s))); return S.length ? S : L; };
const today = (s) => { const d = new Date().setHours(0, 0, 0, 0), R = C.results().filter((r) => r.at >= d && keyOf(r) === keyOf(s)).sort((a, b) => b.at - a.at); return { n: R.length, last: R.length ? R[0].score : '' }; };
// gọi lại mỗi khi có tin mới: chỉ thay phần danh sách nên ô tìm và lựa chọn không bị mất
export function refreshOnline() {
  if (!C || !C.$('#onL')) return false; const { $, esc, color } = C, all = C.online(), L = shown(), now = Date.now(), cls = [...new Set(all.map((s) => s.class))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })); if (V.cls && !cls.includes(V.cls)) cls.push(V.cls);
  const keys = new Set(all.map(keyOf)); for (const k of V.sel) if (!keys.has(k)) V.sel.delete(k);
  const n = (k) => pickOnline(all, { q: V.q, cls: V.cls, st: k }, now).length, put = (id, h) => { const e = $(id); if (e.__h !== h) { e.__h = h; e.innerHTML = h; } };
  put('#onC', `<option value="">Tất cả lớp (${all.length})</option>${cls.map((c) => `<option ${c === V.cls ? 'selected' : ''} value="${esc(c)}">${esc(c)} (${all.filter((s) => s.class === c).length})</option>`).join('')}`);
  put('#onS', [['', 'Tất cả'], ...Object.entries(ST)].map(([k, t]) => `<button role="radio" data-s="${k}" aria-checked="${V.st === k}" class="${V.st === k ? 'on' : ''}">${t} ${n(k)}</button>`).join(''));
  $('#onV').querySelectorAll('button').forEach((b) => { const on = b.dataset.v === V.view; b.className = on ? 'on' : ''; b.setAttribute('aria-checked', on); });
  const sel = L.filter((s) => V.sel.has(keyOf(s))).length, a = $('#onAll'); a.checked = !!L.length && sel === L.length; a.indeterminate = sel > 0 && sel < L.length; a.disabled = !L.length; $('#onN').textContent = sel ? `Đã chọn ${sel} trong ${L.length} em` : `${L.length} em`; $('#onCopy').disabled = $('#onCsv').disabled = !L.length;
  const row = (s) => { const k = esc(keyOf(s)), st = stateOf(s, now), t = today(s), ck = `<input type="checkbox" aria-label="Chọn ${esc(s.name)}" ${V.sel.has(keyOf(s)) ? 'checked' : ''}>`, av = `<span class="av" style="background:${color(s.name)}">${esc(s.name.trim().split(' ').pop()[0])}</span>`, day = t.n ? `${t.n} bài hôm nay, gần nhất ${t.last}/1000` : 'Chưa nộp bài hôm nay', tag = `<em class="on-st ${st}">${ST[st]}</em>`, act = esc(s.activity || 'Chưa báo đang làm gì');
    return V.view === 'list' ? `<tr data-k="${k}"><td>${ck}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.class)}</td><td>${tag}</td><td class="on-act" title="${act}">${act}</td><td>${t.n || 0}</td><td>${t.n ? t.last : 'Chưa có'}</td><td>${esc(s.ip)}</td><td><button class="btn sm ghost" data-res>Xem bài</button></td></tr>`
      : `<div class="card on-c ${st}" data-k="${k}"><label>${ck}${av}<span><b title="${esc(s.name)}">${esc(s.name)}</b><small>${esc(s.class)} ${tag}</small></span></label><p title="${act}">${act}</p><small>${day}</small><footer><small>${esc(s.ip)}</small><button class="btn sm ghost" data-res>Xem bài</button></footer></div>`; };
  const f = document.activeElement, fk = f && f.closest && f.closest('#onL [data-k]') ? [f.closest('[data-k]').dataset.k, f.matches('input') ? 'input' : '[data-res]'] : null;
  put('#onL', L.length ? (V.view === 'list' ? `<div class="card tblwrap"><table class="tbl"><thead><tr><th></th><th>Họ tên</th><th>Lớp</th><th>Trạng thái</th><th>Đang làm gì</th><th>Bài hôm nay</th><th>Điểm gần nhất</th><th>Địa chỉ máy</th><th></th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>` : `<div class="on-g">${L.map(row).join('')}</div>`)
    : `<div class="card on-none">${all.length ? 'Không có em nào khớp. Thử xoá ô tìm hoặc bỏ bộ lọc.' : C.running() ? 'Chưa có học sinh nào kết nối vào máy này qua mạng LAN của lớp. Học sinh ở nhà không hiện ở đây, xem điểm của các em ở Báo cáo.' : 'Máy chủ lớp đang tắt. Vào Trang chủ và bật máy chủ lớp để thấy học sinh online.'}</div>`);
  if (fk) { const r = [...$('#onL').querySelectorAll('[data-k]')].find((x) => x.dataset.k === fk[0]), b = r && r.querySelector(fk[1]); if (b && b !== document.activeElement) b.focus({ preventScroll: true }); }
  const ab = V.cls && V.accs ? absent(V.accs, all, V.cls) : []; put('#onAbs', !V.accs || !V.accs.length ? '' : V.cls ? `<div class="card on-ab"><h3>${ab.length ? `${ab.length} em lớp ${esc(V.cls)} chưa vào` : `Cả lớp ${esc(V.cls)} đã vào đủ`}</h3>${ab.length ? `<p>${ab.map((x) => esc(x.name)).join(', ')}</p>` : ''}</div>` : '<p class="muted on-tip">Chọn một lớp để xem em nào chưa vào.</p>');
  return true;
}
