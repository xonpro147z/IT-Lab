// Robot phiêu lưu: em viết Python, robot làm theo. Python chạy thật trong worker (run/vet.js giữ luật), trang này chỉ diễn lại nhật ký.
import { MAN, CHUONG, LENH, dong, sao } from './man.js';
import { PyRunner } from '../space/run/py.js';
import { esc, inline, goiLoi, dongLoi } from '../space/chung.js';
import { byteSVG } from '../ic3/learn/byte.js';

const $ = (s, r = document) => r.querySelector(s), app = $('#app'), KEY = 'thl.robot', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, ma = (id, v) => { try { if (v === undefined) return localStorage.getItem('thl.robot.ma.' + id); localStorage.setItem('thl.robot.ma.' + id, v); return true; } catch { return null; } };
const SAO = (n, c = 3) => Array.from({ length: c }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join(''), nhe = () => document.documentElement.classList.contains('ds-lite') || matchMedia('(prefers-reduced-motion: reduce)').matches;
let py = null, cur = null, tm = 0;
const dem = () => ($('#tongSao').innerHTML = `<b>★</b> ${Object.values(get()).reduce((a, x) => a + (x.s || 0), 0)}/${MAN.length * 3}`);

// ---------- bản đồ các chương ----------
function nha() {
  dong2(); $('#ten').textContent = ''; dem(); const G = get(), sau = MAN.find((m) => !(G[m.id] || {}).s) || MAN[0], c0 = CHUONG.find((c) => c[0] === sau.c);
  app.className = 'nha'; app.innerHTML = `<section class="mo"><div><h1>Viết lệnh để robot tìm đường</h1><p>Mỗi màn dạy một ý của lập trình. Có nhiều cách giải, cách nào tới đích cũng được.</p><a class="btn pri" href="#/${sau.id}">${(G[MAN[0].id] || {}).s ? 'Chơi tiếp' : 'Bắt đầu'}: ${esc(sau.t)}</a></div><div class="canh" aria-hidden="true">${canh()}</div></section>
    <div class="chuong">${CHUONG.map((c, k) => { const L = MAN.filter((m) => m.c === c[0]); return `<section style="--c:${c[3]}" class="${c === c0 ? 'dang' : ''}"><header><h2>${c[1]}</h2><p>${c[2]}</p></header><ol>${L.map((m) => { const s = (G[m.id] || {}).s || 0; return `<li><a href="#/${m.id}" class="${s ? 'x' : ''} ${m === sau ? 'sau' : ''}"><b>${MAN.indexOf(m) + 1}</b><span>${esc(m.t)}</span><small aria-label="${s} sao">${SAO(s)}</small></a></li>`; }).join('')}</ol></section>`; }).join('')}</div>`;
}
const canh = () => { const m = ['####', 'S.o#', '#.x#', '##G.']; return banDo(m, 1, 150); };

// ---------- sa bàn: mỗi ô là một ảnh trực giao, ghép theo thứ tự xa trước gần sau ----------
const img = (n, c = '') => `<img src="hinh/${n}.webp" alt="" class="${c}" draggable="false">`;
function banDo(map, h, F) {
  const R = map.length, C = map[0].length, u = F * .3536, v = F * .1768, W = (R + C) * u, H = (R + C) * v + F * .62, o = [];
  const cho = (x, y) => `left:${(x - y) * u + R * u - F / 2}px;top:${(x + y + 1) * v + F * .5 - F * .682}px`;
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
    const c = map[y][x], z = (x + y) * 10, k = (n, l, d = '') => `<div class="o ${d}" data-o="${x},${y}" style="${cho(x, y)};width:${F}px;height:${F}px;z-index:${z + l}">${img(n)}</div>`;
    if (c === '#') { const g = (x * 7 + y * 13) % 9; o.push(k(g < 3 ? 'tuong2' : g < 5 ? 'tuong3' : 'tuong1', 1)); continue; } if (c === '~') { o.push(k('ho', 0)); continue; }
    o.push(k((x + y) % 2 ? 'san1' : 'san2', 0)); if (c === 'o') o.push(k('pin', 4, 'pin')); if (c === 'x') o.push(k('may0', 4, 'may')); if (c === 'n') o.push(k('nut0', 3, 'nut')); if (c === 'D') o.push(k('cua0', 6, 'cua')); if (c === 'G') o.push(k('co', 4, 'co')); if (c === 'S') o.push(`<div class="rb" style="${cho(x, y)};width:${F}px;height:${F}px;z-index:${z + 5}"><em></em>${img('robot' + h)}</div>`);
  }
  return `<div class="ban" data-r="${R}" data-f="${F}" style="width:${W}px;height:${H}px">${o.join('')}</div>`;
}
function datRobot(b, x, y, h, k) { const r = $('.rb', b), F = +b.dataset.f, R = +b.dataset.r, u = F * .3536, v = F * .1768; r.style.left = (x - y) * u + R * u - F / 2 + 'px'; r.style.top = (x + y + 1) * v + F * .5 - F * .682 + 'px'; r.style.zIndex = (x + y) * 10 + 5; $('img', r).src = `hinh/robot${h}.webp`; r.className = 'rb ' + (k || ''); }

// ---------- một màn ----------
let monP = null; const monaco = () => (monP ||= new Promise((ok, no) => { const base = new URL('../vendor/monaco/vs', location.href).href; window.MonacoEnvironment = { getWorkerUrl: () => base + '/base/worker/workerMain.js' }; window.require.config({ paths: { vs: base } }); window.require(['vs/editor/editor.main'], () => ok(window.monaco), no); }));
async function mo(m) {
  dong2(); const i = MAN.indexOf(m), c = CHUONG.find((x) => x[0] === m.c); $('#ten').textContent = `Màn ${i + 1}: ${m.t}`; dem(); app.className = 'choi'; app.style.setProperty('--c', c[3]);
  app.innerHTML = `<section class="san" aria-label="Sa bàn"><div class="khung"></div><div class="dk"><button class="btn chay" id="chay">Chạy</button><button class="btn" id="buoc">Từng việc</button><button class="btn" id="lai">Đặt lại</button><input type="range" id="tua" min="0" max="0" value="0" aria-label="Tua lại các việc robot đã làm" disabled><label>Tốc độ <select id="toc"><option value="620">Chậm</option><option value="340" selected>Vừa</option><option value="130">Nhanh</option></select></label></div><p id="viec" role="status" aria-live="polite"></p></section>
    <section class="viet"><div class="nhiem"><div class="by">${byteSVG('giang')}</div><div><b>${esc(m.noi)}</b><p>${inline(m.day)}</p><div id="goi"></div><div id="bao" role="status" aria-live="polite"></div></div></div>
      <div class="lenh" role="group" aria-label="Bấm để chèn lệnh">${LENH.filter(([t]) => dungLenh(m, t)).map(([t, d]) => `<button data-t="${esc(t)}" title="${esc(d.replace(/`/g, ''))}">${esc(t)}</button>`).join('')}${m.can ? KHOI.filter((k) => k[2].test(m.can.source)).map((k) => `<button class="k" data-t="${esc(k[1])}">${esc(k[0])}</button>`).join('') : ''}</div>
      <div id="ed"></div><div class="duoi"><button class="btn" id="bGoi">Gợi ý</button><button class="btn" id="bMa">Trở về mã đầu</button><span class="grow"></span>${i ? `<a class="btn" href="#/${MAN[i - 1].id}">Màn trước</a>` : ''}${MAN[i + 1] ? `<a class="btn" href="#/${MAN[i + 1].id}">Màn sau</a>` : ''}</div></section>`;
  const me = (cur = { m, i, lv: 0, k: 0, ops: [], r: null }); veBan(); addEventListener('resize', veBan);
  py ||= new PyRunner(); const M = await monaco(); if (cur !== me) return;
  me.ed = M.editor.create($('#ed'), { value: ma(m.id) ?? m.bat_dau ?? '', language: 'python', theme: Nen.dang() === 'dark' ? 'vs-dark' : 'vs', fontFamily: "'JetBrains Mono', monospace", fontSize: 16, lineHeight: 26, minimap: { enabled: false }, automaticLayout: true, scrollBeyondLastLine: false, tabSize: 4, contextmenu: false, quickSuggestions: false, padding: { top: 8 }, ariaLabel: 'Mã điều khiển robot' }); me.M = M; me.dau = me.ed.createDecorationsCollection([]); me.ed.focus();
  me.ed.onDidChangeModelContent(() => { ma(m.id, me.ed.getValue()); if (me.ops.length) datLai(); M.editor.setModelMarkers(me.ed.getModel(), 'r', []); $('#bao').innerHTML = ''; }); me.ed.addCommand(M.KeyMod.CtrlCmd | M.KeyCode.Enter, () => $('#chay').click());
  $('.lenh').onclick = (e) => { const t = e.target.dataset.t; if (!t) return; const p = me.ed.getPosition(), L = me.ed.getModel().getLineContent(p.lineNumber), cuoi = me.ed.getModel().getLineCount(), lui = L.match(/^ */)[0] + (/:\s*$/.test(L) ? '    ' : ''), dk = /_|\bso_/.test(t) && /trong|co_|dich|so_/.test(t); if (dk) me.ed.executeEdits('l', [{ range: new M.Range(p.lineNumber, p.column, p.lineNumber, p.column), text: t, forceMoveMarkers: true }]); else { const text = L.trim() ? '\n' + lui + t.replace(/\n/g, '\n' + lui) : t.replace(/\n/g, '\n' + L), col = L.trim() ? L.length + 1 : L.length + 1; me.ed.executeEdits('l', [{ range: new M.Range(p.lineNumber, col, p.lineNumber, col), text, forceMoveMarkers: true }]); const n = p.lineNumber + text.split('\n').length - 1; me.ed.setPosition({ lineNumber: n, column: me.ed.getModel().getLineMaxColumn(n) }); } me.ed.focus(); };
  $('#chay').onclick = () => (tm ? nghi() : chay(true)); $('#buoc').onclick = () => (cur.r && cur.k < cur.ops.length ? (nghi(), den(cur.k + 1)) : chay(false)); $('#lai').onclick = datLai; $('#tua').oninput = (e) => { nghi(); den(+e.target.value); };
  $('#bMa').onclick = async () => { if ((await Duan.hop('<h2>Trở về mã đầu?</h2><p>Mã em viết ở màn này sẽ được thay.</p>', [['Giữ mã của em', 'pri'], ['Trở về']])) === 1) me.ed.setValue(m.bat_dau || ''); };
  $('#bGoi').onclick = () => { me.lv++; const G = [...m.goi.map(inline), `Một cách giải. Em đọc hiểu rồi tự viết lại nhé.<pre>${esc(m.sol)}</pre>`]; $('#goi').innerHTML = G.slice(0, me.lv).map((g, k) => `<p class="g"><b>Gợi ý ${k + 1}</b> ${g}</p>`).join(''); if (me.lv >= G.length) { $('#bGoi').disabled = true; $('#bGoi').textContent = 'Đã hết gợi ý'; } };
}
const KHOI = [['Lặp số lần', 'for i in range(3):\n    di()', /for/], ['Lặp khi còn', 'while truoc_trong():\n    di()', /while/], ['Nếu', 'if co_pin():\n    nhat()', /if|else/], ['Hàm mới', 'def viec():\n    di()\n', /def/], ['Biến', 'buoc = 0', /\\\+=/]];
const dungLenh = (m, t) => { const n = t.split('(')[0], j = m.map.join(''), i = MAN.indexOf(m); return { di: 1, quay_trai: i > 0, quay_phai: i > 0, nhat: j.includes('o'), sua: j.includes('x'), bat: j.includes('n'), truoc_trong: i >= 10, trai_trong: i >= 11, phai_trong: i >= 11, co_pin: i >= 6 && j.includes('o'), co_may_hong: i >= 8 && j.includes('x'), tai_dich: i >= 11 && j.includes('G'), so_pin: i >= 15 && j.includes('o'), noi: !!m.noiDung }[n]; };
function veBan() { if (!cur || !$('.khung')) return; const k = $('.khung'), m = cur.m, R = m.map.length, C = m.map[0].length, F = Math.floor(Math.min((k.clientWidth - 20) / ((R + C) * .3536), (k.clientHeight - 10) / ((R + C) * .1768 + .62), 190)); k.innerHTML = banDo(m.map, m.h ?? 1, Math.max(40, F)); if (cur.k) den(cur.k); }
function datLai() { nghi(); if (!cur) return; cur.k = 0; cur.r = null; cur.ops = []; $('#tua').max = 0; $('#tua').value = 0; $('#tua').disabled = true; $('#viec').textContent = ''; $('#bao').innerHTML = ''; if (cur.dau) cur.dau.clear(); veBan(); }
const nghi = () => { clearTimeout(tm); tm = 0; const b = $('#chay'); if (b) b.textContent = 'Chạy'; };
async function chay(tu) {
  const me = cur; datLai(); if (!me.ed) return; const code = me.ed.getValue(), b = $('#chay'); b.disabled = $('#buoc').disabled = true; $('#viec').textContent = py.ready ? 'Robot đang đọc lệnh…' : 'Đang khởi động Python, lần đầu mất vài giây…';
  const r = await py.run(code, '', { trace: true, robot: { map: me.m.map, h: me.m.h ?? 1 }, timeoutMs: 10000 }); if (cur !== me) return; b.disabled = $('#buoc').disabled = false; $('#viec').textContent = '';
  me.r = r; me.code = code; me.ops = (r.robot && r.robot.ops) || []; $('#tua').max = me.ops.length; $('#tua').disabled = !me.ops.length; if (!me.ops.length) return ketLuan(); if (tu) dien(); else den(1);
}
function dien() { $('#chay').textContent = 'Tạm dừng'; const b = () => { if (!cur || cur.k >= cur.ops.length) return nghi(); den(cur.k + 1); tm = setTimeout(b, +$('#toc').value); }; tm = setTimeout(b, 60); }
// dựng lại sa bàn sau k việc: luôn tính từ đầu nên tua tới tua lui đều đúng
const VIEC = { di: 'đi một ô', quay: 'quay', nhat: 'nhặt pin', sua: 'sửa máy', bat: 'gạt công tắc', noi: 'nói', dung: 'bị chặn lại', hut: 'làm hụt' };
function den(k) {
  const me = cur, ban = $('.khung .ban'); k = Math.max(0, Math.min(k, me.ops.length)); const lui = k !== me.k + 1; me.k = k; $('#tua').value = k; const da = new Set(), sua = new Set(); let mo2 = false; for (const o of me.ops.slice(0, k)) { if (o[0] === 'nhat') da.add(o[1] + ',' + o[2]); if (o[0] === 'sua') sua.add(o[1] + ',' + o[2]); if (o[0] === 'bat') mo2 = o[5] === 'mo'; }
  ban.querySelectorAll('.pin').forEach((e) => e.classList.toggle('het', da.has(e.dataset.o))); ban.querySelectorAll('.may').forEach((e) => ($('img', e).src = `hinh/may${+sua.has(e.dataset.o)}.webp`)); ban.querySelectorAll('.nut').forEach((e) => ($('img', e).src = `hinh/nut${+mo2}.webp`)); ban.querySelectorAll('.cua').forEach((e) => ($('img', e).src = `hinh/cua${+mo2}.webp`));
  const o = k ? me.ops[k - 1] : null; ban.classList.toggle('nhanh', lui || nhe()); if (!o) { const y = me.m.map.findIndex((l) => l.includes('S')); datRobot(ban, me.m.map[y].indexOf('S'), y, me.m.h ?? 1); me.dau.clear(); $('#viec').textContent = ''; return; }
  datRobot(ban, o[1], o[2], o[3], o[0] === 'dung' || o[0] === 'hut' ? 'va' : ['nhat', 'sua', 'bat'].includes(o[0]) ? 'lam' : ''); ban.querySelectorAll('.noi').forEach((e) => e.remove()); if (o[0] === 'noi') $('.rb', ban).insertAdjacentHTML('beforeend', `<span class="noi">${esc(o[5])}</span>`);
  if (o[4]) me.dau.set([{ range: new me.M.Range(o[4], 1, o[4], 1), options: { isWholeLine: true, className: 'dg-sap' } }]);
  const s = me.r.trace && me.r.trace.s.find((x) => x[4] >= k), B = s ? (me.r.trace.p[s[1].at(-1)[2]] || []).filter(([, v]) => 'nsk'.includes(v[0])).slice(0, 4).map(([n, v]) => `${n} = ${v[0] === 's' ? '"' + v[1] + '"' : v[1]}`).join(', ') : ''; $('#viec').innerHTML = `Việc ${k}/${me.ops.length}, dòng ${o[4]}: robot ${VIEC[o[0]]}.${B ? ` <code>${esc(B)}</code>` : ''}`;
  if (k === me.ops.length) ketLuan();
}
async function ketLuan() {
  const me = cur, r = me.r, m = me.m, s = sao(m, me.code, r.robot), bao = $('#bao'); nghi();
  if (r.error && !s) { const l = dongLoi('python', r.error), h = goiLoi('python', r.error); bao.innerHTML = `<p class="l">${l ? `<b>Dòng ${l}.</b> ` : ''}${esc(h || r.error.split('\n').at(-1))}</p>`; if (l) me.M.editor.setModelMarkers(me.ed.getModel(), 'r', [{ startLineNumber: l, endLineNumber: l, startColumn: 1, endColumn: 200, message: h || 'Lỗi', severity: 8 }]); return; }
  if (!s) { bao.innerHTML = `<p class="l">${r.cut ? esc(r.cut) : !me.ops.length ? 'Robot chưa nhận được lệnh nào.' : r.robot.win ? `Robot cần nói đúng số bước. Em vừa cho robot nói ${esc((me.ops.filter((o) => o[0] === 'noi').at(-1) || [])[5] || 'chưa có gì')}.` : 'Robot đã làm hết lệnh nhưng ' + esc(r.robot.thieu.join(', ')) + '.'}</p>`; return; }
  $('.khung .ban').classList.add('thang'); const G = get(), cu = (G[m.id] || {}).s || 0; if (s > cu) { G[m.id] = { s, at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch {} } if (!cu) try { THLXP.record('space', 'robot-' + m.id, 1, 1); } catch {} dem(); if (me.baoRoi === s) { bao.innerHTML = '<p class="d">Robot tới đích!</p>'; return; } me.baoRoi = s;
  const sau = MAN[me.i + 1], q = await Duan.hop(`<div class="da-mo"><div><h2>Robot tới đích!</h2><p class="sao3">${SAO(s)}</p><p>${dong(me.code)} dòng lệnh, ${me.ops.length} việc.</p><p>${s === 3 ? 'Mã gọn và dùng đúng ý của màn này.' : dong(me.code) > dong(m.sol) + 2 ? `Muốn thêm sao, em thử viết gọn hơn: có cách chỉ ${dong(m.sol)} dòng.` : `Muốn thêm sao, em thử dùng ${CHUONG.find((x) => x[0] === m.c)[2].toLowerCase()}.`}</p></div><div data-byte="mung"></div></div>`, [['Thử cách khác'], [sau ? 'Màn tiếp theo' : 'Xem bản đồ', 'pri']]); if (q === 1) location.hash = sau ? '#/' + sau.id : '#/';
}
function dong2() { nghi(); removeEventListener('resize', veBan); if (cur && cur.ed) { cur.ed.getModel().dispose(); cur.ed.dispose(); } if (py) py.stop(); cur = null; }
const route = () => { const m = MAN.find((x) => x.id === location.hash.slice(2)); scrollTo(0, 0); m ? mo(m) : nha(); }; addEventListener('hashchange', route); addEventListener('thl-nen', (e) => window.monaco && window.monaco.editor.setTheme(e.detail === 'dark' ? 'vs-dark' : 'vs')); route();
window.__robot = { get cur() { return cur; }, MAN };
