// Khung viết mã: soạn thảo, tệp, chạy, chấm bài, chạy từng bước và dự án từng bước. space.js gọi moBai()/dongBai().
import { TRACKS, LEVELS, CHALLENGES } from './challenges.js';
import { $, esc, toast, LS, prog, markDone, opt, setOpt, inline, md, norm, goiLoi, dongLoi } from './chung.js';
import { PyRunner } from './run/py.js'; import { CppRunner } from './run/cpp.js'; import { JsRunner } from './run/js.js'; import { SqlRunner } from './run/sql.js'; import { buildDoc } from './run/web.js';
import { mo as moTungBuoc } from './tung-buoc.js'; import { MAU } from './mau-lenh.js';
import { maBuoc, tepWeb, chamBuoc } from '../duan/ma.js';

const MAY = {}, TAO = { python: PyRunner, cpp: CppRunner, js: JsRunner, sql: SqlRunner };
export const may = (t) => (MAY[t] ||= new TAO[t]());
export let cur = null;
const codeKey = (k) => 'thl.space.code.' + k, T = (id) => TRACKS.find((t) => t.id === id), ic = (n, s = 17) => window.DS.icon(n, s);

// ---------- Monaco ----------
let monacoP = null;
function loadMonaco() {
  return (monacoP ||= new Promise((res, rej) => {
    const base = new URL('../vendor/monaco/vs', location.href).href; window.MonacoEnvironment = { getWorkerUrl: () => base + '/base/worker/workerMain.js' }; window.require.config({ paths: { vs: base } });
    window.require(['vs/editor/editor.main'], () => {
      const m = window.monaco;
      m.editor.defineTheme('sang', { base: 'vs', inherit: true, rules: [{ token: 'comment', foreground: '6b7280', fontStyle: 'italic' }, { token: 'keyword', foreground: '6d28d9' }, { token: 'string', foreground: '0a7a3a' }, { token: 'number', foreground: 'a35100' }], colors: { 'editor.background': '#ffffff', 'editor.lineHighlightBackground': '#f6f4ff', 'editorLineNumber.foreground': '#8b93a8', 'editorLineNumber.activeForeground': '#2a3556', 'editor.selectionBackground': '#d9d2ff' } });
      m.editor.defineTheme('toi', { base: 'vs-dark', inherit: true, rules: [{ token: 'comment', foreground: '8b98b8', fontStyle: 'italic' }, { token: 'keyword', foreground: 'c4a7ff' }, { token: 'string', foreground: '8fe3b0' }, { token: 'number', foreground: 'ffc98a' }], colors: { 'editor.background': '#141b30', 'editor.lineHighlightBackground': '#1b2340', 'editorLineNumber.foreground': '#7f89a6', 'editor.selectionBackground': '#3a3f75' } });
      for (const [t, l] of [['python', 'python'], ['cpp', 'cpp'], ['js', 'javascript'], ['sql', 'sql']]) m.languages.registerCompletionItemProvider(l, { provideCompletionItems: (md, p) => { const w = md.getWordUntilPosition(p), range = { startLineNumber: p.lineNumber, endLineNumber: p.lineNumber, startColumn: w.startColumn, endColumn: w.endColumn }; return { suggestions: MAU[t].map(([a, b, c]) => ({ label: b.split('\n')[0].slice(0, 40), detail: a, documentation: c, kind: m.languages.CompletionItemKind.Snippet, insertText: b, range })) }; } });
      res(m);
    }, rej);
  }));
}
addEventListener('thl-nen', (e) => window.monaco && window.monaco.editor.setTheme(e.detail === 'dark' ? 'toi' : 'sang'));

// ---------- tệp ban đầu ----------
const DEF = { python: 'print("Xin chào!")\n', cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Xin chào!" << endl;\n    return 0;\n}\n', js: 'console.log("Xin chào!");\n', sql: 'SELECT * FROM hocsinh;\n' };
const SQL_MAU = "CREATE TABLE hocsinh (ten TEXT, lop TEXT, diem REAL);\nINSERT INTO hocsinh VALUES ('An','6A',8.5),('Bình','6B',6),('Chi','6A',9.5);\n";
function tepDau(c, track, pj) {
  if (track === 'web') return { 'index.html': '', 'style.css': '', 'script.js': '', ...(c ? c.files : pj ? { 'index.html': '<!DOCTYPE html>\n<html lang="vi">\n<head>\n  <meta charset="utf-8">\n  <title>Trang của em</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n\n  <script src="script.js"></script>\n</body>\n</html>\n' } : { 'index.html': '<!DOCTYPE html>\n<html>\n<head>\n  <title>Sân chơi</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Xin chào!</h1>\n  <script src="script.js"></script>\n</body>\n</html>\n', 'style.css': 'body {\n  font-family: system-ui, sans-serif;\n  padding: 24px;\n}\n', 'script.js': "console.log('Trang đã chạy');\n" }) };
  const o = { [T(track).file]: pj ? (track === 'cpp' ? '#include <iostream>\nusing namespace std;\n\nint main() {\n\n    return 0;\n}\n' : `# ${pj.t}\n`) : c ? c.starter ?? '' : DEF[track] };
  if (track === 'sql') o['dulieu.sql'] = c ? c.tests[0].in : SQL_MAU;
  return o;
}
const langOf = (n) => (/\.py$/.test(n) ? 'python' : /\.(cpp|h)$/.test(n) ? 'cpp' : /\.css$/.test(n) ? 'css' : /\.js$/.test(n) ? 'javascript' : /\.sql$/.test(n) ? 'sql' : /\.html$/.test(n) ? 'html' : 'plaintext');

// ---------- mở bài: c = thử thách, pj = dự án, cả hai trống = sân chơi ----------
export async function moBai({ c = null, pj = null, track }) {
  const key = c ? c.id : pj ? 'd-' + pj.id : 'play-' + track, isWeb = track === 'web', O = opt(), luu = LS.get(codeKey(key), null), files = { ...tepDau(c, track, pj), ...(luu || {}) }, names = Object.keys(files), ve = c && c.turtle, sample = c && !isWeb ? c.tests.filter((t) => t.out !== null).slice(0, 2) : [], phu = !c && !pj;
  if (c && track === 'sql') files['dulieu.sql'] = c.tests[0].in;
  $('#crumb').innerHTML = c ? `<a href="#/t/${track}">${T(track).name}</a> / <b>${esc(c.title)}</b>` : pj ? `<a href="../duan/duan.html#${track}">Dự án ${T(track).name}</a> / <b>${esc(pj.t)}</b>` : `Sân chơi / <b>${T(track).name}</b>`;
  $('#actions').innerHTML = `<button class="btn" id="bDay" aria-pressed="${O.day}" title="Chế độ Đầy đủ có thêm tệp, bài thử, danh sách lỗi">${O.day ? 'Đầy đủ' : 'Dễ'}</button>${c ? `<button class="btn" id="bHint">${ic('sparkle')}Gợi ý</button>` : ''}<button class="btn" id="bReset">${ic('edit')}Làm lại</button>${track === 'python' ? `<button class="btn" id="bBuoc">${ic('list')}Từng bước</button>` : ''}<button class="btn chay" id="bRun">${ic('play')}Chạy</button>${c ? '<button class="btn pri" id="bSubmit">Nộp bài</button>' : ''}`;
  const app = $('#app'), T0 = T(track);
  app.innerHTML = `<div class="ws ${O.day ? 'day' : 'de'} ${phu ? 'choi' : ''}" style="--left:${pj ? '37%' : c ? '34%' : '24%'}">
    <section class="pane trai" aria-label="${pj ? 'Hướng dẫn dự án' : c ? 'Đề bài' : 'Tệp và lệnh mẫu'}">
      <div class="tabs" id="tabTrai">${c ? '<button class="on" data-l="doc">Đề bài</button><button data-l="res">Kết quả</button>' : pj ? '<button class="on" data-l="doc">Hướng dẫn</button>' : '<button class="on" data-l="doc">Bắt đầu</button>'}<button data-l="mau">Lệnh hay dùng</button></div>
      <div class="scroll" id="left"></div></section>
    <div class="split" id="vsplit"></div>
    <section class="pane right" id="rightPane">
      <div class="pane"><div class="tabs" id="fileTabs"></div><div id="editor"><div class="loading">Đang mở trình soạn thảo…</div></div></div>
      <div class="hsplit" id="hsplit"></div>
      <div class="bottom" style="--side:${isWeb || track === 'sql' ? '0px' : ve || (phu && track === 'python') ? '42%' : '32%'}">
        <div class="pane"><div class="tabs" id="botTabs">${isWeb ? '<button class="on" data-b="preview">Xem trước</button><button data-b="console">Console</button>' : `<button class="on" data-b="term">Kết quả chạy</button>${track === 'python' ? '<button data-b="buoc">Từng bước</button>' : ''}`}<button data-b="loi" class="chi-day">Lỗi <span id="soLoi"></span></button><span class="sp"></span><button data-b="clear" title="Xoá chữ đã in">Xoá</button></div>
          ${isWeb ? '<iframe class="preview" id="preview" title="Trang của em" sandbox="allow-scripts allow-modals allow-forms"></iframe><div class="scroll out" id="console" hidden></div>' : '<div class="scroll out" id="term" role="log"><span class="s">Bấm Chạy (Ctrl+Enter) để chạy chương trình.</span></div><div class="scroll tb" id="buoc" hidden></div>'}<div class="scroll" id="loi" hidden></div></div>
        ${isWeb || track === 'sql' ? '<div></div>' : `<div class="pane"><div class="tabs" id="sideTabs"><button class="on" data-s="in">Dữ liệu vào</button>${track === 'python' ? '<button data-s="draw">Hình vẽ</button>' : ''}<button data-s="thu" class="chi-day">Bài thử</button></div>
          <textarea class="stdin" id="stdin" aria-label="Dữ liệu vào, mỗi dòng một giá trị" placeholder="Chương trình hỏi gì thì gõ câu trả lời ở đây, mỗi dòng một câu." spellcheck="false">${esc(LS.get(codeKey(key) + '.in', null) ?? (sample[0] ? sample[0].in : ''))}</textarea><div class="scroll" id="draw" hidden><canvas class="turtle" id="canvas" width="400" height="400"></canvas></div><div class="scroll" id="thu" hidden></div></div>`}
      </div></section></div>
  <div class="status"><span>${T0.name}${track === 'python' ? ' 3.13' : ''}</span><span id="stPos" class="chi-day">Dòng 1, cột 1</span><span class="grow"></span><span id="stSave" role="status">Đã lưu</span><span id="stRun"></span><button id="coN" title="Chữ nhỏ hơn" aria-label="Chữ nhỏ hơn">A−</button><button id="coT" title="Chữ to hơn" aria-label="Chữ to hơn">A+</button><button id="nen" title="Đổi nền sáng hoặc tối">Nền</button></div>`;
  dragSplit($('#vsplit'), 'x', (v) => $('.ws').style.setProperty('--left', v + 'px')); dragSplit($('#hsplit'), 'y', (v) => $('#rightPane').style.setProperty('--bottom', $('#rightPane').getBoundingClientRect().bottom - v + 'px'));
  const me = (cur = { c, pj, track, key, isWeb, models: {}, khoa: c && track === 'sql' ? ['dulieu.sql'] : [], t0: Date.now() }); traiDoc();
  const monaco = await loadMonaco(); if (cur !== me) return;
  $('#editor').innerHTML = ''; for (const n of names) taoModel(monaco, n, files[n]);
  const editor = (me.editor = monaco.editor.create($('#editor'), { model: me.models[names[0]], theme: window.Nen.dang() === 'dark' ? 'toi' : 'sang', fontFamily: "'JetBrains Mono', monospace", fontSize: O.co, lineHeight: Math.round(O.co * 1.6), minimap: { enabled: false }, automaticLayout: true, scrollBeyondLastLine: false, tabSize: track === 'python' || track === 'cpp' ? 4 : 2, insertSpaces: true, renderLineHighlight: 'line', contextmenu: false, padding: { top: 10 }, fixedOverflowWidgets: true, quickSuggestions: O.day, suggestOnTriggerCharacters: O.day, bracketPairColorization: { enabled: true }, guides: { indentation: true }, glyphMargin: false, ariaLabel: 'Trình soạn thảo mã' }));
  me.monaco = monaco; me.dongDau = editor.createDecorationsCollection([]); editor.focus(); veTep(); veLoi();
  me.nghe = [editor.onDidChangeCursorPosition((e) => ($('#stPos').textContent = `Dòng ${e.position.lineNumber}, cột ${e.position.column}`)), monaco.editor.onDidChangeMarkers(() => veLoi())];
  const K = monaco.KeyMod, C = monaco.KeyCode; editor.addCommand(K.CtrlCmd | C.Enter, () => $('#bRun').click()); editor.addCommand(K.CtrlCmd | K.Shift | C.Enter, () => ($('#bSubmit') || $('[data-da=kiem]'))?.click()); editor.addCommand(K.CtrlCmd | C.KeyS, () => toast(luuNgay() ? 'Đã lưu' : 'Chưa lưu được')); editor.addCommand(K.Shift | K.Alt | C.KeyF, dinhDang);
  noiNut(); if (isWeb) runWeb(false); if (track === 'python') may('python'); if (track === 'cpp') may('cpp').warm();
  if (pj && !luu) moDauDuAn(pj);
}
function taoModel(monaco, n, s) {
  const m = (cur.models[n] = monaco.editor.createModel(s, langOf(n), monaco.Uri.parse('file:///' + cur.key + '/' + n)));
  m.onDidChangeContent(() => { $('#stSave').textContent = 'Đang sửa…'; clearTimeout(cur.luuT); cur.luuT = setTimeout(luuNgay, 500); monaco.editor.setModelMarkers(m, 'run', []); boVet(); if (cur.isWeb) { clearTimeout(cur.xemT); cur.xemT = setTimeout(() => runWeb(false), 700); } });
}
export const files = () => Object.fromEntries(Object.entries(cur.models).map(([n, m]) => [n, m.getValue()]));
const chinh = () => T(cur.track).file, maChinh = () => cur.models[chinh()].getValue();
function luuNgay() { // lưu ngay; máy hết chỗ thì nói thật
  if (!cur || !Object.keys(cur.models).length) return true; clearTimeout(cur.luuT); const o = files(); for (const k of cur.khoa) delete o[k]; const ok = LS.set(codeKey(cur.key), o); if ($('#stdin')) LS.set(codeKey(cur.key) + '.in', $('#stdin').value);
  const s = $('#stSave'); if (s) { s.textContent = ok ? 'Đã lưu' : 'Chưa lưu được, máy hết chỗ'; s.classList.toggle('e', !ok); } return ok;
}
addEventListener('pagehide', luuNgay); document.addEventListener('visibilitychange', () => document.hidden && luuNgay());
export function dongBai() { if (!cur) return; luuNgay(); clearTimeout(cur.xemT); for (const r of Object.values(MAY)) r.stop(); (cur.nghe || []).forEach((d) => d.dispose()); Object.values(cur.models).forEach((m) => m.dispose()); if (cur.editor) cur.editor.dispose(); if (cur.vet) cur.vet.dung(); if (cur.webNghe) removeEventListener('message', cur.webNghe); cur = null; }

// ---------- khung trái ----------
function traiDoc() {
  const L = $('#left'), { c, pj, track, isWeb } = cur; L.className = 'scroll'; if (pj) return veDuAn();
  if (!c) { L.innerHTML = `<div class="files" id="fileList"></div><div class="doc"><p>Viết gì em thích. Mã tự lưu trên máy này.</p>${track === 'python' ? '<p>Muốn vẽ hình, dùng <code>turtle</code>. Muốn hiểu mã chạy thế nào, bấm <b>Từng bước</b>.</p>' : track === 'sql' ? '<p>Bảng dữ liệu nằm trong tệp <code>dulieu.sql</code>. Sửa tệp đó để có bảng của riêng em.</p>' : ''}<p><a href="../duan/duan.html#${track === 'js' || track === 'sql' ? 'web' : track}">Chọn một dự án có hướng dẫn từng bước</a></p></div>`; veTep(); return; }
  const mau = isWeb ? [] : c.tests.filter((t) => t.out !== null).slice(0, 2);
  L.innerHTML = `<div class="doc"><h1>${esc(c.title)}</h1><div class="meta">${T(track).name}, ${LEVELS[c.level].toLowerCase()}, ${c.tests.length} bài kiểm tra${prog().done[c.id] ? ', em đã làm xong' : ''}</div>${md(c.body)}${mau.length ? `<h3>Ví dụ</h3>${mau.map((t) => `<div class="ex">${track === 'sql' ? '' : `<div><small>Dữ liệu vào</small><pre>${esc(t.in) || '(trống)'}</pre></div>`}<div><small>Kết quả đúng</small><pre>${esc(t.out)}</pre></div></div>`).join('')}` : ''}${isWeb ? `<h3>Bài kiểm tra</h3><ul>${c.tests.map((t) => `<li>${esc(t.name)}</li>`).join('')}</ul>` : ''}<div id="hintBox"></div></div>`;
}
function traiMau() { $('#left').className = 'scroll'; $('#left').innerHTML = `<div class="doc maul"><p>Bấm vào một lệnh để chèn vào chỗ con trỏ.</p>${MAU[cur.track].map(([a, b, d], i) => `<button data-m="${i}"><b>${esc(a)}</b><span>${esc(d)}</span><pre>${esc(b)}</pre></button>`).join('')}</div>`; $('#left').querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const e = cur.editor, p = e.getPosition(), ind = ' '.repeat(Math.max(0, e.getModel().getLineFirstNonWhitespaceColumn(p.lineNumber) - 1) || (e.getModel().getLineContent(p.lineNumber).match(/^ */)[0].length)); e.executeEdits('mau', [{ range: new cur.monaco.Selection(p.lineNumber, p.column, p.lineNumber, p.column), text: MAU[cur.track][b.dataset.m][1].replace(/\n/g, '\n' + ind), forceMoveMarkers: true }]); e.focus(); })); }
function traiSang(k) { document.querySelectorAll('[data-l]').forEach((x) => x.classList.toggle('on', x.dataset.l === k)); if (k === 'doc') traiDoc(); else if (k === 'mau') traiMau(); else { $('#left').className = 'scroll'; $('#left').innerHTML = cur.ketQua || '<div class="doc"><p>Bấm Nộp bài để chấm.</p></div>'; } }

// ---------- tệp ----------
const themDuoc = () => !cur.c && !cur.pj && ['python', 'cpp'].includes(cur.track);
function veTep() {
  const N = Object.keys(cur.models), dang = cur.editor && N.find((n) => cur.models[n] === cur.editor.getModel()); if (!$('#fileTabs')) return;
  $('#fileTabs').innerHTML = N.map((n) => `<button data-f="${esc(n)}" class="${n === dang ? 'on' : ''}">${esc(n)}</button>`).join('');
  if ($('#fileList')) $('#fileList').innerHTML = `${N.map((n) => `<div class="${n === dang ? 'on' : ''}"><a data-f="${esc(n)}" href="#">${ic('doc', 15)}${esc(n)}</a>${themDuoc() && n !== chinh() ? `<button data-ten="${esc(n)}" title="Đổi tên" aria-label="Đổi tên ${esc(n)}">${ic('edit', 14)}</button><button data-xoa="${esc(n)}" title="Xoá tệp" aria-label="Xoá tệp ${esc(n)}">${ic('trash', 14)}</button>` : ''}</div>`).join('')}${themDuoc() ? `<button class="chi-day themt" id="themT">${ic('plus', 15)}Thêm tệp</button>` : ''}`;
}
function moTep(n) { if (!cur.models[n]) return; cur.editor.setModel(cur.models[n]); cur.editor.updateOptions({ readOnly: cur.khoa.includes(n) }); veTep(); cur.editor.focus(); }
async function tenTep(cu = '') { // hỏi tên, trả về tên hợp lệ hoặc ''
  const p = Duan.hop(`<h2>${cu ? 'Đổi tên tệp' : 'Thêm tệp'}</h2><p>${cur.track === 'python' ? 'Tên có đuôi .py. Ở main.py em viết <code>import ten_tep</code> để dùng.' : 'Tên có đuôi .h hoặc .cpp.'}</p><p><input id="tenT" value="${esc(cu)}" placeholder="${cur.track === 'python' ? 'tien_ich.py' : 'tienich.h'}" style="width:100%;padding:11px;font:16px var(--font-mono);border:1px solid #a9c4bf;border-radius:10px"></p>`, [['Huỷ'], ['Xong', 'pri']]), i = document.getElementById('tenT'); i.focus(); i.onkeydown = (e) => e.key === 'Enter' && document.querySelector('.da-hop .pri').click(); let v = ''; i.oninput = () => (v = i.value.trim()); v = i.value.trim();
  if ((await p) !== 1) return ''; if (!(cur.track === 'python' ? /^[a-z_]\w*\.py$/i : /^\w+\.(h|cpp)$/i).test(v)) { toast('Tên tệp chưa đúng. Chỉ dùng chữ không dấu, số và dấu gạch dưới.'); return ''; } if (cur.models[v]) { toast('Đã có tệp tên này.'); return ''; } return v;
}

// ---------- nối nút ----------
function noiNut() {
  $('#fileTabs').onclick = (e) => { const b = e.target.closest('[data-f]'); if (b) moTep(b.dataset.f); };
  $('.trai').onclick = async (e) => {
    const l = e.target.closest('[data-l]'), f = e.target.closest('[data-f]'), x = e.target.closest('[data-xoa]'), t = e.target.closest('[data-ten]'); if (l) return traiSang(l.dataset.l); if (f) { e.preventDefault(); return moTep(f.dataset.f); }
    if (e.target.closest('#themT')) { const n = await tenTep(); if (n) { taoModel(cur.monaco, n, ''); moTep(n); luuNgay(); } }
    if (t) { const n = await tenTep(t.dataset.ten); if (n) { taoModel(cur.monaco, n, cur.models[t.dataset.ten].getValue()); moTep(n); cur.models[t.dataset.ten].dispose(); delete cur.models[t.dataset.ten]; veTep(); luuNgay(); } }
    if (x && (await Duan.hop(`<h2>Xoá tệp ${esc(x.dataset.xoa)}?</h2><p>Mã trong tệp này sẽ mất.</p>`, [['Giữ lại', 'pri'], ['Xoá tệp']])) === 1) { moTep(chinh()); cur.models[x.dataset.xoa].dispose(); delete cur.models[x.dataset.xoa]; veTep(); luuNgay(); }
  };
  $('#botTabs').onclick = (e) => { const b = e.target.closest('[data-b]'); if (!b) return; if (b.dataset.b === 'clear') { if (cur.isWeb) $('#console').innerHTML = ''; else $('#term').innerHTML = ''; return; } duoi(b.dataset.b); if (b.dataset.b === 'buoc' && !cur.vet) tungBuoc(); };
  if ($('#sideTabs')) $('#sideTabs').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) ben(b.dataset.s); };
  $('#bRun').onclick = () => (cur.dangChay ? cur.dangChay.stop() : cur.isWeb ? runWeb(true) : runCode()); if ($('#bBuoc')) $('#bBuoc').onclick = () => tungBuoc(); if ($('#bSubmit')) $('#bSubmit').onclick = submit;
  $('#bReset').onclick = async () => { if ((await Duan.hop('<h2>Trở về mã ban đầu?</h2><p>Nếu đổi ý, em nhấn Ctrl+Z trong ô soạn thảo để lấy lại.</p>', [['Giữ mã của em', 'pri'], ['Làm lại']])) !== 1) return; const s = tepDau(cur.c, cur.track, cur.pj); for (const [n, m] of Object.entries(cur.models)) if (n in s) { m.pushStackElement(); m.pushEditOperations([], [{ range: m.getFullModelRange(), text: s[n] }], () => null); m.pushStackElement(); } toast('Đã đặt lại mã'); };
  if ($('#bHint')) $('#bHint').onclick = () => { traiSang('doc'); $('#hintBox').innerHTML = `<div class="hintbox"><b>Gợi ý</b><pre>${esc(cur.c.hint || 'Đọc kỹ ví dụ và thử từng bước nhỏ.')}</pre></div>`; $('#hintBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
  $('#bDay').onclick = () => { const v = !opt().day; setOpt({ day: v }); $('.ws').classList.toggle('day', v); $('.ws').classList.toggle('de', !v); $('#bDay').textContent = v ? 'Đầy đủ' : 'Dễ'; $('#bDay').setAttribute('aria-pressed', v); cur.editor.updateOptions({ quickSuggestions: v, suggestOnTriggerCharacters: v }); if (!v) { if (!$('#loi').hidden) duoi(cur.isWeb ? 'preview' : 'term'); if ($('#thu') && !$('#thu').hidden) ben('in'); } };
  const co = (d) => { const v = Math.max(11, Math.min(26, opt().co + d)); setOpt({ co: v }); cur.editor.updateOptions({ fontSize: v, lineHeight: Math.round(v * 1.6) }); }; $('#coN').onclick = () => co(-1); $('#coT').onclick = () => co(1); $('#nen').onclick = () => window.Nen.dat(window.Nen.dang() === 'dark' ? 'light' : 'dark');
}
function duoi(k) { $('.ws').classList.toggle('xem', k === 'buoc'); $('#botTabs').querySelectorAll('[data-b]:not([data-b=clear])').forEach((x) => x.classList.toggle('on', x.dataset.b === k)); for (const n of ['preview', 'console', 'term', 'buoc', 'loi']) if ($('#' + n)) $('#' + n).hidden = n !== k; }
function ben(k) { $('#sideTabs').querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x.dataset.s === k)); $('#stdin').hidden = k !== 'in'; $('#draw').hidden = k !== 'draw'; $('#thu').hidden = k !== 'thu'; if (k === 'thu') veThu(); }
function dragSplit(el, axis, apply) { el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); el.classList.add('drag'); const mv = (ev) => apply(axis === 'x' ? Math.max(220, Math.min(innerWidth - 360, ev.clientX)) : Math.max(150, Math.min(innerHeight - 120, ev.clientY))), up = () => { el.classList.remove('drag'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); }; }
function dinhDang() { // gọn mã: JS/HTML/CSS dùng bộ có sẵn; C++ thụt lề theo ngoặc nhọn; Python chỉ bỏ dấu cách thừa vì thụt lề là ý của em
  const e = cur.editor, m = e.getModel(); if (['javascript', 'html', 'css'].includes(m.getLanguageId())) return e.getAction('editor.action.formatDocument').run(); let s = m.getValue().split('\n').map((l) => l.replace(/\t/g, '    ').replace(/\s+$/, ''));
  if (m.getLanguageId() === 'cpp') { let d = 0; s = s.map((l) => { const t = l.trim(), k = t.replace(/"(\\.|[^"])*"|'(\\.|[^'])*'|\/\/.*/g, ''), dong = (k.match(/^[}\s]*/)[0].match(/}/g) || []).length, r = t ? ' '.repeat(Math.max(0, d - dong - (/^(public|private|protected)\s*:/.test(t) ? 1 : 0)) * 4) + (t[0] === '#' ? '' : '') + t : ''; d = Math.max(0, d + (k.match(/{/g) || []).length - (k.match(/}/g) || []).length); return r; }); }
  m.pushEditOperations([], [{ range: m.getFullModelRange(), text: s.join('\n').replace(/\n{4,}/g, '\n\n\n') }], () => null);
}
function veLoi() { if (!$('#loi') || !cur || !cur.monaco) return; const L = cur.monaco.editor.getModelMarkers({}).filter((k) => Object.values(cur.models).some((m) => m.uri.toString() === k.resource.toString()) && k.severity >= 4); $('#soLoi').textContent = L.length || ''; $('#loi').innerHTML = L.length ? L.map((k, i) => `<button class="loi-i" data-i="${i}"><b>${esc(k.resource.path.split('/').pop())}, dòng ${k.startLineNumber}</b><span>${esc(k.message)}</span></button>`).join('') : '<div class="doc"><p>Chưa thấy lỗi nào. Lỗi khi chạy cũng hiện ở đây.</p></div>'; $('#loi').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const k = L[b.dataset.i]; moTep(k.resource.path.split('/').pop()); cur.editor.revealLineInCenter(k.startLineNumber); cur.editor.setPosition({ lineNumber: k.startLineNumber, column: k.startColumn }); })); }

// ---------- chạy ----------
const inRa = (html) => { const t = $('#term'); if (!t) return; t.insertAdjacentHTML('beforeend', html); t.scrollTop = t.scrollHeight; };
const tepPhu = () => { const o = files(); delete o[chinh()]; return Object.keys(o).length && ['python', 'cpp'].includes(cur.track) ? o : undefined; };
const vaoNay = () => (cur.track === 'sql' ? cur.models['dulieu.sql'].getValue() : $('#stdin') ? $('#stdin').value : '');
function batDau(r, nhan) { cur.dangChay = r; const b = $('#bRun'); b.innerHTML = ic('pause') + 'Dừng'; b.classList.add('dung'); $('#stRun').textContent = nhan || 'Đang chạy'; for (const i of ['#bSubmit', '#bBuoc']) if ($(i)) $(i).disabled = true; }
function ketThuc() { if (!cur) return; cur.dangChay = null; const b = $('#bRun'); b.innerHTML = ic('play') + 'Chạy'; b.classList.remove('dung'); $('#stRun').textContent = ''; for (const i of ['#bSubmit', '#bBuoc']) if ($(i)) $(i).disabled = false; }
async function runCode() {
  const me = cur, r = may(cur.track); boVet(); duoi('term'); $('#term').innerHTML = ''; batDau(r); luuNgay();
  const cham = setTimeout(() => { if (!r.ready) inRa(`<span class="s">${cur.track === 'cpp' ? 'Đang chuẩn bị trình biên dịch C++' : 'Đang khởi động Python'}, lần đầu mất vài giây…\n</span>`); }, 400);
  const k = await r.run(maChinh(), vaoNay(), { timeoutMs: 10000, tep: tepPhu(), onOut: (t, l) => cur === me && inRa(l === 'err' ? `<span class="e">${esc(t)}</span>` : l === 'warn' ? `<span class="s">${esc(t)}</span>` : esc(t)) });
  clearTimeout(cham); if (cur !== me) return; ketThuc();
  if (k.tables) inRa(k.tables.map(bangHtml).join('') || `<span class="s">Câu lệnh chạy xong, không trả về hàng nào.${k.changed ? ` Đã thay đổi ${k.changed} hàng.` : ''}\n</span>`);
  if (k.error) baoLoi(k); inRa(`<span class="s">\n[${k.ok ? 'Chạy xong' : 'Đã dừng'} sau ${k.ms} ms]</span>`); if (k.turtle) veRua(k.turtle); return k;
}
const bangHtml = (t) => `<table class="bangq"><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((x) => `<td>${x === null ? '<i>NULL</i>' : esc(x)}</td>`).join('')}</tr>`).join('')}</table>${t.n > t.rows.length ? `<span class="s">Chỉ hiện ${t.rows.length}/${t.n} hàng.\n</span>` : ''}`;
function baoLoi(k) {
  inRa(`<span class="e">${esc((k.out && !k.out.endsWith('\n') ? '\n' : '') + k.error)}\n</span>`); const h = goiLoi(cur.track, k.error), ln = dongLoi(cur.track, k.error, k); if (h) inRa(`<span class="h">${ln ? `<b>Dòng ${ln}.</b> ` : ''}${esc(h)}</span>`);
  if (ln) { const m = cur.models[chinh()]; if (ln <= m.getLineCount()) { cur.monaco.editor.setModelMarkers(m, 'run', [{ startLineNumber: ln, endLineNumber: ln, startColumn: 1, endColumn: m.getLineMaxColumn(ln), message: h || k.error.split('\n').filter(Boolean).at(-1), severity: cur.monaco.MarkerSeverity.Error }]); if (cur.editor.getModel() === m) cur.editor.revealLineInCenterIfOutsideViewport(ln); } }
}
// ---------- từng bước ----------
function boVet() { if (cur && cur.vet) { cur.vet.dung(); cur.vet = null; cur.dongDau.clear(); $('#buoc').innerHTML = '<div class="doc"><p>Mã đã thay đổi. Bấm Từng bước để ghi lại.</p></div>'; } }
async function tungBuoc() {
  if (cur.dangChay) return; const me = cur, r = may('python'), ma = maChinh(); duoi('buoc'); $('#buoc').innerHTML = '<div class="doc"><p>Đang chạy và ghi lại từng bước…</p></div>'; batDau(r, 'Đang ghi từng bước'); luuNgay(); moTep(chinh());
  const k = await r.run(ma, vaoNay(), { timeoutMs: 12000, trace: true, tep: tepPhu() }); if (cur !== me) return; ketThuc();
  if (!k.trace) { duoi('term'); $('#term').innerHTML = ''; baoLoi(k); return; } if (k.error) { $('#term').innerHTML = esc(k.out); baoLoi(k); cur.monaco.editor.setModelMarkers(cur.models[chinh()], 'run', []); } if (k.turtle) veRua(k.turtle);
  cur.vet = moTungBuoc($('#buoc'), { trace: k.trace, cut: k.cut, out: k.out, ma, loi: !!k.error, dong: (sap, vua, loi) => { const D = []; if (vua && vua !== sap) D.push({ range: new me.monaco.Range(vua, 1, vua, 1), options: { isWholeLine: true, className: 'dg-vua' } }); if (sap) { D.push({ range: new me.monaco.Range(sap, 1, sap, 1), options: { isWholeLine: true, className: loi ? 'dg-loi' : 'dg-sap', linesDecorationsClassName: 'dg-mui' } }); me.editor.revealLineInCenterIfOutsideViewport(sap); } me.dongDau.set(D); } });
}
// ---------- bài thử của em ----------
function veThu() {
  const k = codeKey(cur.key) + '.thu', L = LS.get(k, [{ v: '', r: '' }]), H = $('#thu'); H.innerHTML = `<div class="doc thu">${L.map((t, i) => `<div data-i="${i}"><b>Bài thử ${i + 1}</b><textarea data-k="v" aria-label="Dữ liệu vào ${i + 1}" placeholder="Dữ liệu vào">${esc(t.v)}</textarea><textarea data-k="r" aria-label="Kết quả mong muốn ${i + 1}" placeholder="Kết quả em mong muốn">${esc(t.r)}</textarea><p></p></div>`).join('')}<button class="btn" id="thuT">${ic('plus', 15)}Thêm</button> <button class="btn pri" id="thuC">Chạy tất cả</button></div>`;
  H.oninput = (e) => { L[e.target.closest('[data-i]').dataset.i][e.target.dataset.k] = e.target.value; LS.set(k, L); }; $('#thuT').onclick = () => { L.push({ v: '', r: '' }); LS.set(k, L); veThu(); };
  $('#thuC').onclick = async () => { const me = cur, r = may(cur.track); batDau(r); for (let i = 0; i < L.length; i++) { const x = await r.run(maChinh(), L[i].v, { timeoutMs: 6000, tep: tepPhu() }); if (cur !== me) return; const ok = !x.error && norm(x.out) === norm(L[i].r), p = H.querySelector(`[data-i="${i}"] p`); p.className = ok ? 'ok' : 'e'; p.textContent = ok ? 'Đúng như mong muốn' : x.error ? x.error.split('\n').at(-1) : 'Chương trình in ra: ' + (norm(x.out) || '(trống)'); if (x.stopped) break; } ketThuc(); };
}
// ---------- hình vẽ của rùa ----------
function veRua(ops) {
  const cv = $('#canvas'); if (!cv) return; ben('draw'); const box = $('#draw').getBoundingClientRect(), dpr = devicePixelRatio || 1, W = Math.max(160, box.width - 20), H = Math.max(160, box.height - 20);
  cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = (ops.filter((o) => o[0] === 'bg').pop() || [0, '#fff'])[1]; g.fillRect(0, 0, W, H);
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0; const add = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const o of ops) { if (o[0] === 'line') { add(o[1], o[2]); add(o[3], o[4]); } else if (o[0] === 'fill') o[1].forEach(([x, y]) => add(x, y)); else if (o[0] === 'dot' || o[0] === 'text') add(o[1], o[2]); }
  const k = Math.min(1.5, (W - 30) / Math.max(1, x1 - x0), (H - 30) / Math.max(1, y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; g.setTransform(dpr * k, 0, 0, -dpr * k, dpr * (W / 2 - cx * k), dpr * (H / 2 + cy * k)); g.lineCap = g.lineJoin = 'round';
  for (const o of ops) {
    if (o[0] === 'fill') { g.fillStyle = o[2]; g.beginPath(); o[1].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
    else if (o[0] === 'line') { g.strokeStyle = o[5]; g.lineWidth = o[6] / Math.max(k, .5); g.beginPath(); g.moveTo(o[1], o[2]); g.lineTo(o[3], o[4]); g.stroke(); }
    else if (o[0] === 'dot') { g.fillStyle = o[4]; g.beginPath(); g.arc(o[1], o[2], o[3] / 2 / Math.max(k, .5), 0, Math.PI * 2); g.fill(); }
    else if (o[0] === 'text') { g.save(); g.translate(o[1], o[2]); g.scale(1 / k, -1 / k); g.fillStyle = o[4]; g.font = '14px sans-serif'; g.textAlign = o[5]; g.fillText(o[3], 0, 0); g.restore(); }
  }
}
// ---------- trang web ----------
function runWeb(manual, tests) {
  const fr = $('#preview'), con = $('#console'); if (!fr) return; if (manual) { con.innerHTML = ''; luuNgay(); }
  return new Promise((ok) => {
    if (cur.webNghe) removeEventListener('message', cur.webNghe);
    cur.webNghe = (e) => { if (e.source !== fr.contentWindow || !e.data || e.data.thl !== 'web') return; if (e.data.type === 'tests') return ok(e.data.results); con.insertAdjacentHTML('beforeend', `<div class="${e.data.type === 'error' ? 'e' : ''}">${esc(e.data.text)}</div>`); if (e.data.type === 'error') { const h = goiLoi('js', e.data.text); if (h) con.insertAdjacentHTML('beforeend', `<div class="h">${esc(h)}</div>`); $('#botTabs [data-b=console]').textContent = 'Console (có lỗi)'; } };
    $('#botTabs [data-b=console]').textContent = 'Console'; addEventListener('message', cur.webNghe); fr.srcdoc = buildDoc(files(), tests);
    if (!tests) ok(null); else setTimeout(() => ok(tests.map(() => ({ ok: false, msg: 'Trang chưa trả lời. Có thể JavaScript bị lỗi, em xem ở Console.' }))), 7000);
  });
}
// ---------- nộp thử thách ----------
async function submit() {
  const c = cur.c, me = cur, b = $('#bSubmit'); if (!c || cur.dangChay) return; b.textContent = 'Đang chấm…'; luuNgay(); let R = [];
  if (cur.isWeb) { const x = await runWeb(true, c.tests); R = c.tests.map((t, i) => ({ name: t.name, ok: !!(x[i] && x[i].ok), msg: x[i] && x[i].msg })); }
  else {
    const r = may(cur.track), ma = maChinh(), nM = c.tests.filter((t) => t.out !== null).slice(0, 2).length, sql = cur.track === 'sql'; batDau(r, 'Đang chấm');
    for (let i = 0; i < c.tests.length; i++) {
      const t = c.tests[i], k = await r.run(ma, t.in, { timeoutMs: 6000 }); if (cur !== me) return; let ok, msg = '';
      if (k.error) { ok = false; msg = k.timeout ? 'Quá thời gian, có thể lặp vô hạn.' : goiLoi(cur.track, k.error) || k.error.split('\n').filter(Boolean).at(-1); if (!i) { duoi('term'); $('#term').innerHTML = ''; baoLoi(k); } }
      else if (c.check) { const ops = k.turtle || []; try { const v = new Function('ops', c.check)(ops); ok = v === true; msg = ok ? '' : String(v); } catch (e) { ok = false; msg = e.message; } if (k.turtle) veRua(k.turtle); }
      else { ok = norm(k.out) === norm(t.out); if (!ok) msg = 'Kết quả chưa đúng.'; }
      R.push({ name: c.check ? 'Kiểm tra hình vẽ' : i < nM ? `Ví dụ ${i + 1}` : `Bài kiểm tra ẩn ${i + 1}`, ok, msg, show: !c.check && i < nM ? { in: sql ? null : t.in, want: t.out, got: k.out } : null });
      if (k.stopped || (k.error && !i)) { for (let j = i + 1; j < c.tests.length; j++) R.push({ name: j < nM ? `Ví dụ ${j + 1}` : `Bài kiểm tra ẩn ${j + 1}`, ok: false, msg: 'Chưa chạy vì bài trước bị lỗi.' }); break; }
    } ketThuc();
  }
  if (cur !== me) return; b.textContent = 'Nộp bài'; const pass = R.filter((r) => r.ok).length, all = R.length, xong = pass === all, truoc = !!prog().done[c.id]; markDone(c.id, pass, all);
  const L = CHALLENGES.filter((x) => x.track === c.track), sau = L.slice(L.indexOf(c) + 1).find((x) => !prog().done[x.id]);
  cur.ketQua = `<div class="summary ${xong ? 'ok' : 'bad'}"><b>${xong ? 'Hoàn thành!' : 'Chưa đạt'}</b> Qua ${pass}/${all} bài kiểm tra.${xong && !truoc ? ' Tuyệt vời!' : ''}</div><div class="tests">${R.map((r) => `<div class="test ${r.ok ? 'ok' : 'bad'}"><div class="hd"><span class="ic">${ic(r.ok ? 'check' : 'x', 16)}</span><b>${esc(r.name)}</b></div>${r.msg && !r.ok ? `<div class="msg">${esc(r.msg)}</div>` : ''}${r.show && !r.ok ? `<div class="ex">${r.show.in === null ? '' : `<div><small>Dữ liệu vào</small><pre>${esc(r.show.in)}</pre></div>`}<div><small>Kết quả đúng</small><pre>${esc(r.show.want)}</pre></div><div><small>Của em</small><pre>${esc(r.show.got)}</pre></div></div>` : ''}</div>`).join('')}</div><div class="doc">${xong ? (sau ? `<a class="btn pri" href="#/c/${sau.id}">Thử thách tiếp: ${esc(sau.title)}</a>` : `Em đã đi hết thử thách ${esc(T(c.track).name)}!`) : '<p>Sửa mã rồi nộp lại. Bí quá thì bấm Gợi ý.</p>'}</div>`; traiSang('res');
}

// ================= DỰ ÁN TỪNG BƯỚC =================
const tt = () => ({ s: 0, d: [], ...(Duan.get()[cur.pj.id] || {}) });
function ghiTT(o) { const p = cur.pj, c = tt(); Duan.ghi(p.id, { app: p.app, ten: p.t, n: p.b.length, g: (c.g || 0) + Math.min(600, Math.floor((Date.now() - cur.t0) / 1000)), ...o, ...(o.d ? { x: o.d.filter(Boolean).length } : {}) }); cur.t0 = Date.now(); }
async function moDauDuAn(p) {
  const web = p.app === 'web'; const xong = Duan.moDau(p, web ? '<iframe id="daM" title="Sản phẩm mẫu" sandbox="allow-scripts allow-modals allow-forms"></iframe>' : '<pre id="daM">Đang chạy sản phẩm mẫu…</pre>'); mauVao(p); await xong; if (cur) cur.editor && cur.editor.focus();
}
async function mauVao(p) { const n = p.b.length; if (p.app === 'web') { const f = document.getElementById('daM'); if (f) f.srcdoc = buildDoc(tepWeb(p, n)); return; } const r = await may(p.app).run(maBuoc(p, n), p.vao || '', { timeoutMs: 20000, pre: p.pre }), e = document.getElementById('daM'); if (e) e.textContent = r.error ? 'Chưa chạy được sản phẩm mẫu trên máy này.' : r.out; }
// gợi ý sau cùng: khung mã có chỗ trống, rồi mới tới mã đủ
function maThem(p, i) { const f = (s) => { const a = maBuoc({ ma: s }, i).split('\n'), b = maBuoc({ ma: s }, i + 1).split('\n'), cu = a.map((x) => x.trim()); return b.filter((l) => l.trim() && !(cu.includes(l.trim()) && cu.splice(cu.indexOf(l.trim()), 1))); }; return p.app === 'web' ? Object.entries(p.web).map(([n, s]) => [n, f(s)]).filter((x) => x[1].length) : [['', f(p.ma)]]; }
const troong = (l, k) => (k % 2 ? l.replace(/\(([^()]{3,})\)/, '(___)').replace(/^(\s*[\w.]+\s*=\s*)(.{3,})$/, '$1___') : l);
function goiMa(p, i, du) { return maThem(p, i).map(([n, L]) => `${n ? `<b>${esc(n)}</b>` : ''}<pre>${esc(L.map((l, k) => (du ? l : troong(l, k))).join('\n'))}</pre>`).join(''); }
function veDuAn() {
  const p = cur.pj, c = tt(), i = Math.min(c.s, p.b.length - 1), b = p.b[i], d = p.b.map((_, k) => !!(c.d || [])[k]), lv = cur.lv ??= 0, G = [...b.h.map(inline), 'Khung mã của bước này. Em điền vào chỗ <code>___</code>.' + goiMa(p, i, false), 'Mã đầy đủ của bước này. Đọc hiểu rồi tự gõ lại nhé.' + goiMa(p, i, true)], het = d.every(Boolean);
  const K = $('#left'); K.className = 'scroll'; Duan.khung(K, { ten: `Bước ${i + 1}: ${b.t}`, viec: inline(b.g), i, xong: d, goi: G.slice(0, lv), loi: cur.loi || '', ok: cur.dung || '', dang: cur.dang, nut: [...(d[i] ? [[het ? 'nop' : 'tiep', het ? 'Hoàn thành dự án' : 'Bước tiếp theo', 'pri']] : [['kiem', 'Kiểm tra bước này', 'pri']]), ['goi', lv < G.length ? 'Gợi ý' : 'Đã hết gợi ý', '', lv >= G.length], ['mau', 'Xem sản phẩm mẫu']] });
  K.onclick = (e) => { const s = e.target.closest('[data-buoc]'), n = e.target.closest('[data-da]'); if (s) return sangBuoc(+s.dataset.buoc); if (!n) return; const k = n.dataset.da; if (k === 'tiep') sangBuoc(d.findIndex((x, j) => !x && j > i) >= 0 ? d.findIndex((x, j) => !x && j > i) : d.findIndex((x) => !x)); if (k === 'goi') { cur.lv++; cur.dang = 'giang'; ghiTT({ h: (c.h || 0) + 1 }); veDuAn(); K.scrollTop = K.scrollHeight; } if (k === 'kiem') kiemBuoc(); if (k === 'mau') moDauDuAn(p); if (k === 'nop') nopDuAn(); };
}
function sangBuoc(i) { cur.lv = 0; cur.loi = cur.dung = cur.dang = ''; ghiTT({ s: i }); veDuAn(); $('#left').scrollTop = 0; }
async function chamThu(i) { // trả về '' nếu đạt, hoặc html nói rõ chỗ chưa đạt
  const p = cur.pj, b = p.b[i];
  if (p.app === 'web') { const R = await runWeb(true, b.js.map(([name, js]) => ({ name, js }))), k = R.findIndex((r) => !r.ok); return k < 0 ? '' : `${esc(b.js[k][0])}: ${esc(R[k].msg || 'chưa đạt.')}`; }
  const r = may(p.app), me = cur; batDau(r, 'Đang kiểm tra'); const R = await chamBuoc(p, i, maChinh(), (ma, vao, pre) => r.run(ma, vao, { timeoutMs: 8000, pre })); if (cur !== me) return null; ketThuc(); const x = R.find((q) => !q.ok); if (!x) return '';
  if (x.loi) { const h = goiLoi(p.app, x.loi), ln = dongLoi(p.app, x.loi, x); duoi('term'); $('#term').innerHTML = ''; baoLoi({ out: x.ra, error: x.loi }); return `Chương trình bị lỗi${ln ? ` ở dòng ${ln}` : ''}. ${esc(h || x.loi.split('\n').filter(Boolean).at(-1))}`; }
  if (x.cau) return 'Kết quả có thể đã đúng, nhưng bước này luyện một cách viết riêng. Em đọc lại yêu cầu và dùng đúng cách đó nhé.';
  return `${x.vao ? `Khi nhập:<pre>${esc(x.vao)}</pre>` : ''}${x.du ? `Chương trình không nên in <code>${esc(x.du)}</code>.` : `Cần thấy <code>${esc(x.thieu)}</code>${x.can && x.can.length > 1 && x.can[0] !== x.thieu ? ' sau các dòng trước đó' : ''}.`} Chương trình của em in ra:<pre>${esc(x.ra.trim() || '(chưa in gì)')}</pre>`;
}
async function kiemBuoc() {
  if (cur.dangChay) return; const me = cur, i = Math.min(tt().s, cur.pj.b.length - 1); luuNgay(); const loi = await chamThu(i); if (cur !== me || loi === null) return;
  if (loi) { cur.sai = (cur.sai || 0) + 1; cur.loi = loi + (cur.sai >= 3 && !cur.lv ? '<p>Em thử bấm Gợi ý xem sao.</p>' : ''); cur.dung = cur.dang = ''; } else { cur.sai = 0; const d = cur.pj.b.map((_, k) => !!(tt().d || [])[k]); d[i] = true; ghiTT({ d }); cur.loi = cur.dang = ''; cur.dung = d.every(Boolean) ? 'Đúng rồi! Em đã xong mọi bước.' : ['Đúng rồi!', 'Chạy chuẩn rồi!', 'Em làm được rồi!', 'Gọn gàng lắm!'][i % 4]; }
  veDuAn();
}
async function nopDuAn() {
  const p = cur.pj, me = cur, loi = await chamThu(p.b.length - 1); if (cur !== me || loi === null) return; if (loi) { const d = p.b.map(() => true); d[p.b.length - 1] = false; ghiTT({ d, s: p.b.length - 1 }); cur.loi = 'Bước cuối trước đó đã đúng, giờ có chỗ thay đổi. ' + loi; cur.dung = ''; return veDuAn(); }
  ghiTT({}); const moi = Duan.xong(p.id); if (moi) try { THLXP.record('space', p.id, 1, 1); } catch {}
  const r = await Duan.hop(`<div class="da-mo"><div><h2>${moi ? 'Em đã hoàn thành dự án!' : 'Dự án vẫn chạy đúng'}</h2><p>${esc(p.t)}, khoảng ${Math.max(1, Math.round((tt().g || 0) / 60))} phút làm bài.</p><p>Em vừa luyện: ${p.kn.map(esc).join(', ')}.</p><p>Sản phẩm đã nằm trong Góc của em. Bây giờ em có thể thêm ý tưởng riêng vào chương trình.</p></div><div data-byte="mung"></div></div>`, [['Tự làm thêm'], ['Chọn dự án khác', 'pri']]); if (r === 1) location.href = '../duan/duan.html#' + p.app;
}
