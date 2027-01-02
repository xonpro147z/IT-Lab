// Nối phần Ôn luyện IC3 (giao diện) với kết nối LAN (lan.js)
const { app, ipcMain, BrowserWindow, dialog, shell, net } = require('electron');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { TeacherServer, StudentClient, lanIPs } = require('./lan');
const { WorldPeer } = require('./peer');
const { rtOf } = require('./rt-client');
const { CloudConfig, CloudTeacher, CloudStudent, CloudWorld, testConfig, parseConfig, niceErr, RULES, Fb } = require('./cloud');
const { Accounts, readXlsx, sheetRows, xlsxFull, cid, classKey } = require('./accounts');
const { Teachers, TEACHER_RULES, cloudSets } = require('./teachers');

let accounts, tch, me = null, teacher, student, authed = false, cloudConf, cloudT, cloudS, cloudW, via = null, viaCode = null;
// ---- đọc .docx (zip) không cần thư viện ngoài ----
function unzipEntry(buf, want) {
  const zlib = require('zlib');
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Tệp Word bị hỏng');
  let p = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    if (name === want) { const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28); const data = buf.subarray(start, start + csize); return method === 8 ? zlib.inflateRawSync(data) : data; }
    p += 46 + nl + xl + cl;
  }
  return null;
}
// mọi tệp trong một tệp zip (dùng cho PowerPoint: dựng lại slide có hiệu ứng)
function zipEntries(buf) {
  const zlib = require('zlib'), out = [];
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Tệp bị hỏng hoặc không phải PowerPoint (.pptx)');
  let p = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), data = buf.subarray(start, start + csize);
    out.push({ name, get: () => (method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data)) });
    p += 46 + nl + xl + cl;
  }
  return out;
}
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', mp4: 'video/mp4', m4v: 'video/mp4', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav' };
// ---- đọc .docx: đoạn văn theo đúng thứ tự, bảng (mỗi hàng = 1 dòng, ô cách bằng " ‖ "),
// số/chữ tự đánh của Word (Câu 1:, A.…), ảnh chèn trong đề; chữ đậm/gạch chân/tô màu = đánh dấu đáp án ----
const XDEC = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const ROMAN = (n) => [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
const FMT = { decimal: (n) => String(n), upperLetter: (n) => String.fromCharCode(64 + ((n - 1) % 26) + 1), lowerLetter: (n) => String.fromCharCode(96 + ((n - 1) % 26) + 1), upperRoman: ROMAN, lowerRoman: (n) => ROMAN(n).toLowerCase() };
function docxNumbering(buf) {
  const x = unzipEntry(buf, 'word/numbering.xml'); if (!x) return null;
  const s = x.toString('utf8'), abs = {}, num = {};
  for (const m of s.matchAll(/<w:abstractNum\b[^>]*w:abstractNumId="(\d+)"[\s\S]*?<\/w:abstractNum>/g)) {
    const lv = {}; for (const l of m[0].matchAll(/<w:lvl\b[^>]*w:ilvl="(\d+)"[\s\S]*?<\/w:lvl>/g)) lv[l[1]] = { fmt: (l[0].match(/<w:numFmt w:val="(\w+)"/) || [])[1] || 'decimal', text: XDEC((l[0].match(/<w:lvlText w:val="([^"]*)"/) || [])[1] || '') };
    abs[m[1]] = lv;
  }
  for (const m of s.matchAll(/<w:num\b[^>]*w:numId="(\d+)"[^>]*>[\s\S]*?<w:abstractNumId w:val="(\d+)"/g)) num[m[1]] = abs[m[2]];
  return num;
}
function runsOf(xml, rels, buf) {
  const spans = [], imgs = [];
  for (const rm of xml.matchAll(/<w:r[ >][\s\S]*?<\/w:r>/g)) {
    const r = rm[0]; const pr = (r.match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0];
    const on = (tag) => { const m = pr.match(new RegExp(`<w:${tag}(?:\\s+w:val="([^"]*)")?\\s*/>`)); return !!m && !/^(0|false|none)$/i.test(m[1] || ''); };
    const col = (pr.match(/<w:color w:val="([0-9A-Fa-f]{6})"/) || [])[1];
    const colored = col && !/^(000000|auto)$/i.test(col) && (() => { const v = parseInt(col, 16), R = v >> 16, G = (v >> 8) & 255, B = v & 255; return Math.max(R, G, B) - Math.min(R, G, B) > 60; })();
    const mark = on('b') || on('u') || /<w:highlight /.test(pr) || /<w:shd [^>]*w:fill="(?!auto|FFFFFF)[0-9A-Fa-f]{6}"/.test(pr) || colored;
    for (const tm of r.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g)) spans.push({ s: tm[1] !== undefined ? XDEC(tm[1]) : ' ', b: mark });
    for (const im of r.matchAll(/r:embed="([^"]+)"/g)) { const t = rels[im[1]]; if (!t) continue; const d = unzipEntry(buf, 'word/' + t.replace(/^\/?word\//, '')); if (d && d.length < 3e6 && /\.(png|jpe?g|gif|webp)$/i.test(t)) imgs.push(`data:image/${/\.jpe?g$/i.test(t) ? 'jpeg' : t.split('.').pop().toLowerCase()};base64,${d.toString('base64')}`); }
  }
  return { spans, imgs };
}
function readDocx(buf) {
  const xml = unzipEntry(buf, 'word/document.xml'); if (!xml) throw new Error('Không phải tệp Word (.docx)');
  const s = xml.toString('utf8'), NUM = docxNumbering(buf), cnt = {}, rels = {};
  const rx = unzipEntry(buf, 'word/_rels/document.xml.rels'); if (rx) for (const m of rx.toString('utf8').matchAll(/<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)) rels[m[1]] = m[2];
  const SNUM = {}, st = unzipEntry(buf, 'word/styles.xml'); // đánh số gắn vào kiểu đoạn (List Number…)
  if (st) for (const m of st.toString('utf8').matchAll(/<w:style\b[^>]*w:styleId="([^"]+)"[\s\S]*?<\/w:style>/g)) { const n = m[0].match(/<w:numPr>[\s\S]*?<\/w:numPr>/); if (n) SNUM[m[1]] = n; }
  const paras = [];
  const para = (p) => {
    const { spans, imgs } = runsOf(p, rels, buf);
    const np = p.match(/<w:numPr>[\s\S]*?<\/w:numPr>/) || SNUM[(p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1]], lv = np && (np[0].match(/<w:ilvl w:val="(\d+)"/) || [, '0'])[1], id = np && (np[0].match(/<w:numId w:val="(\d+)"/) || [])[1];
    if (id && id !== '0' && NUM && NUM[id]) { // số tự đánh của Word: tính lại "Câu 3:", "B." … như người đọc thấy
      const c = (cnt[id] = cnt[id] || []), L = +lv; c[L] = (c[L] || 0) + 1; c.length = L + 1;
      const def = NUM[id][lv] || { fmt: 'decimal', text: '%1.' };
      if (def.fmt !== 'bullet' && def.fmt !== 'none') { const pre = def.text.replace(/%(\d)/g, (_, k) => { const f = (NUM[id][String(k - 1)] || def).fmt; return (FMT[f] || FMT.decimal)(c[k - 1] || 1); }); if (pre) spans.unshift({ s: pre + ' ', b: false }); }
    }
    if (spans.length) paras.push(spans);
    for (const img of imgs) paras.push({ img });
  };
  for (const m of s.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>/g)) {
    if (!m[0].startsWith('<w:tbl>')) { para(m[0]); continue; }
    for (const tr of m[0].matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)) { // bảng: một hàng = một dòng, các ô nối bằng ‖
      const row = [];
      for (const tc of tr[0].matchAll(/<w:tc[ >][\s\S]*?<\/w:tc>/g)) { const cell = []; for (const p of tc[0].matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)) { const { spans } = runsOf(p[0], rels, buf); if (cell.length && spans.length) cell.push({ s: ' ', b: false }); cell.push(...spans); } if (row.length) row.push({ s: ' ‖ ', b: false }); row.push(...cell); }
      if (row.some((x) => x.s.trim() && x.s !== ' ‖ ')) paras.push(row);
    }
  }
  return paras;
}
// ---- PowerPoint (.pptx): chữ trên từng trang chiếu theo thứ tự ----
function readPptx(buf) {
  const paras = [], starts = [];
  for (let i = 1; i < 500; i++) {
    const x = unzipEntry(buf, `ppt/slides/slide${i}.xml`); if (!x) break; starts.push(paras.length); // chỗ bắt đầu mỗi trang chiếu (Bài giảng giữ nguyên từng trang)
    for (const p of x.toString('utf8').matchAll(/<a:p>[\s\S]*?<\/a:p>/g)) { const spans = [...p[0].matchAll(/<a:r>([\s\S]*?)<\/a:r>/g)].map((r) => ({ s: XDEC((r[1].match(/<a:t>([\s\S]*?)<\/a:t>/) || [])[1] || ''), b: /<a:rPr[^>]*\bb="1"/.test(r[1]) || /<a:rPr[^>]*\bu="sng"/.test(r[1]) })); if (spans.some((x) => x.s.trim())) paras.push(spans); }
  }
  if (!paras.length) throw new Error('Không đọc được chữ trong tệp PowerPoint');
  paras.starts = starts; return paras;
}
const newCode = () => Array.from(crypto.randomBytes(8), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('').replace(/(.{4})(.{4})/, '$1-$2');
const fileURL = (d) => pathToFileURL(d).href + '/';
const broadcast = (ch, d) => BrowserWindow.getAllWindows().forEach((w) => !w.isDestroyed() && w.webContents.send(ch, d));
const hash = (s) => crypto.createHash('sha256').update('thl-ic3:' + s).digest('hex');

const RPC = new Map(), reg = (ch, f) => { RPC.set(ch, f); ipcMain.handle(ch, f); }; let web = null;
function init({ teacher: teacherApp } = {}) {
  const dir = path.join(app.getPath('userData'), 'ic3');
  teacher = new TeacherServer(dir, (type, d) => { broadcast('ic3:teacher', { type, data: d }); if (web && web.pair) web.pair.push(type, d); });
  student = new StudentClient(dir, (type, d) => broadcast('ic3:student', { type, data: d }));
  if (teacherApp && !teacher.cfg.auto2) { teacher.cfg.autoStart = true; teacher.cfg.auto2 = 1; teacher.saveCfg(); } // 1.47: mặc định bật máy chủ lớp (trước đây tắt nên học sinh không nhận được đề)
  if (teacherApp && teacher.cfg.autoStart) teacher.start(); // máy chủ lớp chỉ chạy trong bản Giáo viên
  cloudConf = new CloudConfig(dir, path.join(__dirname, 'cloud.json'));
  cloudT = new CloudTeacher(cloudConf, teacher);
  cloudS = new CloudStudent(cloudConf, dir);
  cloudW = new CloudWorld(cloudConf, dir);
  accounts = new Accounts(dir, { cloudConf, Fb, student }); teacher.acc = accounts;
  tch = new Teachers(cloudConf, path.join(dir, 'cloud-auth.json'), teacher);

  // website lớp học (web.js): cùng dữ liệu, cùng phòng với app desktop. Mỗi việc của trang giáo viên đăng kí qua reg() để thiết bị đã ghép nối gọi được đúng hàm này
  if (teacherApp) { web = new (require('./web').WebServer)(teacher, { ver: app.getVersion(), onEvent: (type, d) => broadcast('ic3:teacher', { type, data: d }), teach: (ch, a) => { const f = RPC.get(ch); if (!f) throw new Error('Không có việc này.'); return f(null, ...a); }, on: () => authed, media: fileURL(teacher.mediaDir) }); if (teacher.cfg.web && teacher.cfg.web.on) { if (!teacher.running) teacher.start(); web.start(); } }
  // ----- học sinh -----
  ipcMain.handle('ic3:status', () => student.status());
  ipcMain.handle('ic3:acc:who', () => ({ u: (student.cred && student.cred.u) || accounts.sess || null })); // tài khoản đã xác thực trong lần chạy này
  // Trạng thái mạng thật: LAN = đang nối máy giáo viên; ONLINE = đọc được Firebase; còn lại OFFLINE (Đảo bị khoá)
  let netC = { at: 0, v: 'offline' }, netP = null;
  ipcMain.handle('ic3:net', () => {
    if (student.status().connected) return { mode: 'lan' };
    if (Date.now() - netC.at < (netC.v === 'offline' ? 1500 : 8000)) return { mode: netC.v, why: netC.why };
    return netP || (netP = netAsk().finally(() => { netP = null; }));
  });
  const netAsk = async () => {
    let v = 'offline'; const fb = accounts.fbc();
    // máy chủ Firebase trả lời (kể cả lỗi quyền 401/403) = có mạng thật; chỉ lỗi mạng/hết giờ mới là Offline
    if (fb) { try { await Promise.race([fb.get(`sses/${fb.uid || 'x'}`, 5000), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 7000))]); v = 'online'; } catch (e) { if (e && e.status) v = 'online'; else netC.why = String((e && e.message) || e).slice(0, 80); } }
    else netC.why = 'máy chưa có cấu hình Firebase (cloud.json)';
    if (v === 'offline' && peer && peer.leader() && !peer.hosting) v = 'lan'; // đang chơi đảo LAN do máy bạn khác giữ khi máy GV vừa rời
    netC = { at: Date.now(), v, why: v === 'offline' ? netC.why : '' }; return { mode: v, why: netC.why };
  };
  // trò chơi nhiều người qua máy thầy cô: một kết nối nằm ở đây, trang chỉ gửi lệnh và nhận tin
  const rt = rtOf(student, (m) => broadcast('ic3:rt', m));
  ipcMain.handle('ic3:rt', (_e, op, d) => { if (op === 'open') { rt.who(d && d.n, d && d.c); return rt.open(); } if (op === 'away') return rt.away(); if (op === 'close') return rt.close(); if (op === 'cmd' && d && typeof d.a === 'string') return rt.cmd(d.a, d.d && typeof d.d === 'object' ? d.d : {}); return rt.status(); });
  ipcMain.on('ic3:rt:put', (_e, d) => rt.put(d));
  // lớp học trực tiếp: một kết nối nằm ở đây nên trang nào của ứng dụng cũng nhận được lệnh của thầy cô
  const lc = teacherApp ? null : new (require('./class-live').LiveClient)(student, (v) => broadcast('ic3:live', v), require('os').hostname(), app.getVersion());
  ipcMain.handle('ic3:help', (_e, ids) => student.help(ids));
  ipcMain.handle('ic3:live', (_e, op, d) => { if (!lc) return null; if (op === 'page') lc.set({ page: String(d || '').slice(0, 20), act: '', pg: null }); if (op === 'set' && d) lc.set({ act: String(d.act || '').slice(0, 120), pg: d.pg || null }); if (op === 'help') { lc.set({ help: !!d }); lc.say(); } if (op === 'seen') lc.seen(+d || 0); return lc.view(); });
  let curCls = ''; // lớp HS đang đăng nhập: chọn đề được giao + tách cache khi đổi tài khoản
  ipcMain.handle('ic3:acc:out', () => { rt.close(); /* đổi tài khoản: rời phòng, bỏ kết nối của em vừa rời */ accounts.gen = (accounts.gen || 0) + 1; accounts.sess = accounts.sessP = null; student.tok = student.cred = null; curCls = ''; }); // đăng xuất: máy không giữ quyền của em vừa rời
  ipcMain.handle('ic3:acc:login', async (_e, { u, pw }) => { curCls = ''; rt.close(); const r = await accounts.login(u, pw); if (r && r.ok && r.acc) curCls = classKey(r.acc.school, r.acc.cls || ''); /* khoá lớp gồm cả trường */ return r; });
  ipcMain.handle('ic3:acc:google', () => accounts.google());
  ipcMain.handle('ic3:acc:pull', (_e, u) => accounts.profPull(String(u || '').toLowerCase()));
  ipcMain.handle('ic3:acc:push', (_e, { u, h, prof, look, bag }) => accounts.profPush(String(u || '').toLowerCase(), h, prof, look, bag));
  // tủ hồ sơ trên máy thầy cô trong phòng: cần phiên của em. off = chưa nối được
  ipcMain.handle('ic3:prof', async (_e, u, d) => { const c = student.cred; if (!c || String(c.u).toLowerCase() !== String(u || '').toLowerCase() || !student.status().connected) return { off: true }; try { const r = await student.prof(d); return r && (r.ok || r.conflict) ? r : { off: true, msg: r && r.msg }; } catch { return { off: true }; } });
  ipcMain.handle('ic3:bag:save', (_e, { u, bag }) => accounts.bagSave(u, bag));
  ipcMain.handle('ic3:bag:load', (_e, u) => accounts.bagLoad(u));
  // nộp bài: gửi máy GV qua LAN; không gặp máy GV (ở nhà, mất mạng LAN) thì lưu thêm lên mạng để GV vẫn thấy điểm – bản LAN gửi sau trùng id sẽ bị bỏ
  ipcMain.handle('ic3:submit', async (_e, r) => { const who = accounts.sess, own = String(r.u || (student.cred && student.cred.u) || who || '').toLowerCase(), x = await student.submit(r); if (!x.sent && who && who === accounts.sess && who === own) x.cloud = await accounts.resPush(who, { ...r, u: who }); return x; }); // chốt chủ bài trước khi chờ mạng: em khác đăng nhập giữa chừng không nhận nhầm bài
  ipcMain.handle('ic3:eco', async (_e, d) => { if (!student.cred && !student.tok) return { ok: false, net: true, msg: 'Em cần đăng nhập tài khoản của thầy cô.' }; const r = await student.eco(d); return { ...r, u: student.cred && String(student.cred.u).toLowerCase() }; }); // u: tài khoản đang mở, trang so lại để không hiện nhầm ví
  ipcMain.handle('ic3:hello', (_e, p) => { if (lc) lc.guest = student.cred ? null : { name: String(p.name || ''), class: String(p.class || '') }; return student.hello(p); });
  ipcMain.handle('ic3:leaderboard', async (_e, { cls, period, kind }) => { try { return { ok: true, rows: await student.leaderboard(cls, period, kind) }; } catch (e) { return { ok: false, error: String(e.message) }; } });
  ipcMain.handle('ic3:rank', (_e, { u, x, w }) => accounts.rankSync(String(u || '').toLowerCase(), { x, w }).catch(() => ({ ok: false, why: 'net' })));
  ipcMain.handle('ic3:sets', async () => {
    const r = await student.fetchSets();
    const sets = r.sets.map((x) => ({ ...x, base: fileURL(r.dir) }));
    let memes = { ...r.memes, base: fileURL(r.dir) };
    // máy này cũng là máy giáo viên: dùng luôn đề của mình (không cần mạng)
    // Internet chậm thì dùng bản đã lưu, không bắt học sinh chờ 20 giây
    const cached = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, `cloud-sets-${cid(curCls) || '_'}.json`), 'utf8')); } catch { return []; } };
    if (cloudConf.get() && accounts.sessP) await Promise.race([accounts.sessP, new Promise((ok) => setTimeout(ok, 6000))]); // chờ phiên mạng vừa mở lúc đăng nhập
    if (cloudConf.get()) for (const x of await Promise.race([cloudSets(cloudConf, path.join(dir, 'cloud-auth.json'), dir, curCls), new Promise((ok) => setTimeout(() => ok(cached()), cached().length ? 4000 : 15000))])) if (!sets.some((y) => y.id === x.id)) sets.push({ ...x, base: fileURL(r.dir) });
    const own = teacher.publicLib();
    // bản Giáo viên cài trên chính máy này (thư mục dữ liệu riêng): đọc thẳng đề đã xuất bản, không cần mạng
    if (!teacherApp) { try { const td = path.join(app.getPath('appData'), 'TinHocLab Giáo viên', 'ic3'), L = JSON.parse(fs.readFileSync(path.join(td, 'sets.json'), 'utf8'));
      for (const x of L.sets || []) if (x.published && ((x.qs && x.qs.length) || (x.kind === 'lesson' && x.slides && x.slides.length || (x.kind === 'office' && ((x.office || []).length || (x.officeCustom || []).length)) || (x.kind === 'notice' && !!x.notice))) && !sets.some((y) => y.id === x.id)) sets.push({ ...x, base: fileURL(path.join(td, 'media')), own: true });
    } catch {} }
    for (const x of own.sets) { const i = sets.findIndex((y) => y.id === x.id); const v = { ...x, base: fileURL(teacher.mediaDir), own: true }; if (i >= 0) sets[i] = v; else sets.push(v); }
    if (!(memes.ok.length || memes.no.length) && (own.memes.ok.length || own.memes.no.length)) memes = { ...own.memes, base: fileURL(teacher.mediaDir) };
    return { sets, memes, fresh: r.fresh, from: r.from || '', cloudErr: cloudConf.get() ? accounts.sessErr || cloudSets.err || '' : '' };
  });
  // chủ đề theo mùa do admin chọn: máy giáo viên trong LAN → Firebase → tự động theo ngày
  ipcMain.handle('ic3:season', async () => {
    if (student.status().connected) { try { const r = await student.request('GET', '/api/cfg', null, 3000); if (r && r.ok) return r.season || 'auto'; } catch {} }
    if (cloudConf.get()) { const c = await tch.getCfg(); if (c && c.season) return c.season; }
    return 'auto';
  });
  // giờ và thời tiết do thầy cô cố định trong tiết học: chỉ đi qua mạng LAN của lớp, không dùng Firebase
  ipcMain.handle('ic3:sky', async () => { if (!student.status().connected) return null; try { const r = await student.request('GET', '/api/cfg', null, 3000); return (r && r.ok && r.sky) || null; } catch { return undefined; } });
  // chế độ âm thanh của lớp: null = không có lệnh hoặc đã rời lớp (máy trả thiết lập riêng của em), undefined = mạng chập chờn, giữ nguyên
  ipcMain.handle('ic3:aud', async () => { if (!student.status().connected) return null; try { const r = await student.request('GET', '/api/cfg', null, 3000); return (r && r.ok && r.aud) || null; } catch { return undefined; } });
  ipcMain.handle('ic3:film', async () => { if (!student.status().connected) return 'on'; try { const r = await student.request('GET', '/api/cfg', null, 3000); return (r && r.ok && r.film) || 'on'; } catch { return undefined; } });
  ipcMain.handle('ic3:setHost', (_e, host) => student.setManualHost(host));
  // ----- đấu trường (học sinh) -----
  // Đấu trường: ưu tiên mạng LAN của phòng máy; không có thì đi qua Internet (Firebase)
  ipcMain.handle('ic3:arena:join', async (_e, d) => {
    const code = String(d.code || '').trim(), hasCloud = !!cloudConf.get();
    if (viaCode === code && via) return via === 'cloud' ? cloudS.join(d) : student.arenaJoin(d);
    const lan = () => student.arenaJoin(d), web = () => cloudS.join(d);
    const lanFirst = !hasCloud || student.status().connected;
    const a = await (lanFirst ? lan() : web());
    if (a.ok) { via = lanFirst ? 'lan' : 'cloud'; viaCode = code; return a; }
    if (!hasCloud) return a;
    const b = await (lanFirst ? web() : lan());
    if (b.ok) { via = lanFirst ? 'cloud' : 'lan'; viaCode = code; return b; }
    const web1 = lanFirst ? b : a, lan1 = lanFirst ? a : b;
    if (lan1.needPw) return lan1; return lan1.net ? web1 : web1.net ? lan1 : web1; // cả hai đều không vào được: báo lỗi có ích nhất
  });
  ipcMain.handle('ic3:arena:state', (_e, { code, pid, rv, need }) => (via === 'cloud' && viaCode === String(code) ? cloudS.state(code) : student.arenaState(code, pid, rv, need)));
  ipcMain.handle('ic3:arena:answer', (_e, d) => (via === 'cloud' && viaCode === String(d.code) ? cloudS.answer(d) : student.arenaAnswer(d)));
  // cài kết nối Internet (dùng chung cho máy giáo viên và học sinh)
  ipcMain.handle('ic3:cloud:info', () => cloudConf.info());
  ipcMain.handle('ic3:cloud:set', async (_e, text) => {
    let c; try { c = parseConfig(text); } catch (e) { return { ok: false, msg: e.message }; }
    const t = await testConfig(c, path.join(dir, 'cloud-auth.json')); if (!t.ok) return t;
    cloudConf.set(JSON.stringify(c)); return { ok: true, ...cloudConf.info() };
  });
  ipcMain.handle('ic3:cloud:test', async () => { const c = cloudConf.get(); return c ? testConfig(c, path.join(dir, 'cloud-auth.json')) : { ok: false, msg: 'Chưa cài.' }; });
  ipcMain.handle('ic3:cloud:clear', () => { cloudConf.clear(); return cloudConf.info(); });
  ipcMain.handle('ic3:cloud:rules', () => JSON.stringify({ rules: { ...RULES.rules, ...TEACHER_RULES } }, null, 2));
  ipcMain.handle('ic3:cloud:world', (_e, on) => cloudConf.setWorld(on));
  ipcMain.handle('ic3:cloud:google', (_e, { id, secret }) => { try { return { ok: true, ...cloudConf.setGoogle(id, secret) }; } catch (e) { return { ok: false, msg: e.message }; } });
  // Đảo IC3: thấy các bạn cùng lớp – ưu tiên LAN, không có thì qua Internet (nếu thầy cô bật)
  let peer = null;
  ipcMain.handle('ic3:world:sync', async (_e, d) => {
    if (student.status().connected) { const r = await student.worldSync(d); if (r && r.ok) { if (cloudW.s) cloudW.leave(); return r; } }
    // không có máy giáo viên → các máy cùng wifi tự bầu một máy học sinh làm chủ đảo
    if (!peer) peer = new WorldPeer({ worldEngine: { worldSync: TeacherServer.prototype.worldSync }, teacherOnline: () => student.status().connected });
    const pr = await peer.sync(d); if (pr && pr.ok) { if (cloudW.s) cloudW.leave(); return pr; }
    if (cloudConf.get()) return cloudW.sync(d);
    return pr || { ok: false, via: 'off' };
  });

  // ----- giáo viên -----
  reg('ic3:t:hasPassword', () => ({ has: !!teacher.cfg.pass, rec: !!teacher.cfg.rec }));
  reg('ic3:t:login', (_e, pass) => {
    if (!teacherApp) return false;
    pass = String(pass || '');
    if (!teacher.cfg.pass) { if (pass.length < 4) return false; teacher.cfg.pass = hash(pass); teacher.saveCfg(); authed = true; }
    else authed = teacher.cfg.pass === hash(pass);
    me = authed ? { u: 'may-nay', n: teacher.cfg.teacher || 'Giáo viên', r: 'admin', local: true } : null; return authed;
  });
  reg('ic3:t:setPassword', (_e, { old, next }) => {
    next = String(next || '');
    if (next.length < 4) return { ok: false, msg: 'Mật khẩu mới cần ít nhất 4 ký tự' };
    if (teacher.cfg.pass && teacher.cfg.pass !== hash(String(old || ''))) return { ok: false, msg: 'Mật khẩu hiện tại không đúng' };
    teacher.cfg.pass = hash(next); teacher.saveCfg(); return { ok: true };
  });
  reg('ic3:t:newRecovery', () => { if (!authed) return null; const c = newCode(); teacher.cfg.rec = hash(c.replace('-', '')); teacher.saveCfg(); return c; });
  reg('ic3:t:recover', (_e, { code, next }) => {
    const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!teacher.cfg.rec || teacher.cfg.rec !== hash(c)) return { ok: false, msg: 'Mã khôi phục không đúng' };
    if (String(next || '').length < 4) return { ok: false, msg: 'Mật khẩu mới cần ít nhất 4 ký tự' };
    teacher.cfg.pass = hash(String(next)); teacher.saveCfg(); authed = true; me = { u: 'may-nay', n: teacher.cfg.teacher || 'Giáo viên', r: 'admin', local: true }; return { ok: true };
  });
  reg('ic3:t:openData', () => shell.openPath(dir));
  reg('ic3:t:dataPath', () => path.join(dir, 'teacher.json'));
  // ----- soạn đề -----
  const guard = () => { if (!authed) throw new Error('Chưa đăng nhập giáo viên'); };
  reg('ic3:t:lib', () => { guard(); const F = teacher.cfg.libFrom || {}; return { ...teacher.lib, sets: teacher.lib.sets.filter((x) => !F[x.id] || (me && F[x.id] === me.u)), base: fileURL(teacher.mediaDir) }; }); // đề tải về của tài khoản nào chỉ tài khoản đó thấy
  tch.onLib = (ids) => broadcast('ic3:teacher', { type: 'lib', data: { ids, ...tch.libState() } });
  const syncLib = (full) => { if (full && tch.me && !tch.me.local) { teacher.cfg.libUser = tch.me.u; teacher.saveCfg(); } return tch.sync(full); };
  reg('ic3:t:libSync', (_e, go) => { guard(); return go ? syncLib(true) : tch.libState(); });
  reg('ic3:t:putSet', (_e, set) => { guard(); if (set && !set.by && me && !me.local) set.by = me.u; const r = teacher.putSet(set); syncLib(); return r; });
  reg('ic3:t:cloudPub', async (_e, id) => { guard(); const s = teacher.lib.sets.find((x) => x.id === id); if (!s) return { ok: false };
    try { if (tch._p) { tch._now = true; try { await tch._p; } finally { tch._now = false; } } const d = (tch.res || {})[id]; return d && d.t === s.updated ? d.r : await tch.publish(s, teacher.mediaDir); } catch (e) { return { ok: false, msg: niceErr ? niceErr(e) : e.message }; } });
  reg('ic3:t:delSet', (_e, id) => { guard(); tch.dropSet(id); const r = teacher.delSet(id); syncLib(); return r; });
  // ----- tài khoản giáo viên / quản trị -----
  const asAdmin = (fn) => async (_e, a) => { guard(); try { return await fn(a); } catch (e) { return { ok: false, msg: e.message }; } };
  reg('ic3:t:acct:status', async () => ({ ...(teacherApp ? await tch.status() : { cloud: false }), has: !!teacher.cfg.pass, rec: !!teacher.cfg.rec, me }));
  // đăng nhập có Internet: tải kho đề của tài khoản về máy này rồi đưa lên những gì máy này có mà mạng chưa có
  reg('ic3:t:acct:login', async (_e, { u, pw }) => { if (!teacherApp) return { ok: false }; const r = await tch.login(u, pw); if (r.ok) { me = r.me; authed = true; syncLib(true); } return r; });
  reg('ic3:t:acct:google', async () => { if (!teacherApp) return { ok: false }; const r = await tch.loginGoogle(dir); if (r.ok) { me = r.me; authed = true; syncLib(true); } return r; });
  reg('ic3:t:acct:boot', async (_e, d) => { if (!teacherApp) return { ok: false }; const r = await tch.bootstrap(d); if (r.ok) { me = r.me; authed = true; } return r; });
  setInterval(() => { if (tch._full && !tch._p) syncLib(true); }, 120000); // lượt trước rớt mạng giữa chừng: tự thử lại
  reg('ic3:t:acct:logout', async () => { await flush(); tch._now = false; tch.logout(); me = null; authed = false; return true; });
  reg('ic3:t:acct:list', asAdmin(() => tch.list()));
  reg('ic3:t:acct:add', asAdmin((d) => tch.add(d)));
  reg('ic3:t:acct:update', asAdmin((d) => tch.update(d.u, d)));
  reg('ic3:t:acct:remove', asAdmin((u) => tch.remove(u)));
  reg('ic3:t:acct:reqs', asAdmin(() => tch.reqs()));
  reg('ic3:t:acct:approve', asAdmin(({ k, ok }) => tch.approve(k, ok)));
  reg('ic3:t:acct:pw', asAdmin((d) => tch.changePw(d.old, d.next)));
  reg('ic3:t:acct:stats', asAdmin(() => tch.stats()));
  reg('ic3:t:acct:lock', asAdmin(({ u, on }) => tch.lock(u, on)));
  reg('ic3:t:acct:students', asAdmin((q) => tch.students(q)));
  reg('ic3:t:acct:slock', asAdmin(({ u, on }) => tch.lockStudent(u, on)));
  reg('ic3:t:acct:logs', asAdmin(() => tch.logs()));
  reg('ic3:t:schools', async () => { guard(); return tch.schools(); });
  reg('ic3:t:school:add', async (_e, d) => { guard(); return tch.addSchool(d); });
  reg('ic3:t:school:import', asAdmin((rows) => tch.importSchools(rows)));
  reg('ic3:t:school:del', asAdmin((n) => tch.delSchool(n)));
  reg('ic3:t:school:edit', asAdmin((d) => tch.editSchool(d)));
  // chủ đề theo mùa của Đảo: lưu trên máy (học sinh trong LAN) và trên Firebase (cả trường)
  reg('ic3:t:season', asAdmin(async (season) => {
    if (season !== undefined) {
      if (!me || me.r !== 'admin') return { ok: false, msg: 'Chỉ admin đổi được chủ đề.' };
      teacher.cfg.season = String(season); teacher.saveCfg();
      if (tch.fb() && !me.local && !me.offline) await tch.setCfg({ season: teacher.cfg.season }).catch(() => {});
    }
    return { ok: true, season: teacher.cfg.season || 'auto' };
  }));
  reg('ic3:t:sky', (_e, v) => { guard(); if (v !== undefined) { teacher.cfg.sky = v && (v.time || v.weather) ? { time: /^[a-z]{3,9}$/.test(v.time) ? v.time : '', weather: /^[a-z]{3,9}$/.test(v.weather) ? v.weather : '' } : null; teacher.saveCfg(); } return { ok: true, sky: teacher.cfg.sky || null }; });
  // âm thanh của cả lớp: cùng đường với bầu trời (tài khoản giáo viên đã đăng nhập → LAN của lớp). max là phần trăm 10–100
  reg('ic3:t:aud', (_e, v) => { guard(); if (v !== undefined) { teacher.cfg.aud = v && ['study', 'quiet', 'event', 'phone'].includes(v.m) ? { m: v.m, max: Math.max(0.1, Math.min(1, Number(v.max) || 1)) } : null; teacher.saveCfg(); } return { ok: true, aud: teacher.cfg.aud || null }; });
  reg('ic3:t:film', (_e, v) => { guard(); if (v === 0 || v === 1) { teacher.cfg.film = v; teacher.saveCfg(); } return { ok: true, film: teacher.cfg.film === 0 ? 0 : 1 }; }); // cho học sinh chiếu phim từ liên kết
  // điều khiển trò chơi nhiều người của lớp: chỉ chạy trong ứng dụng giáo viên đã đăng nhập, học sinh không có đường gọi
  teacher.scope = () => scope();
  reg('ic3:t:live', (_e, op, arg) => { guard(); if (!teacher.running && !['plan', 'unplan', 'state'].includes(op)) return { ok: false, msg: 'Máy chủ lớp đang tắt. Bật ở Trang chủ trước.' }; const sc = scope(), lv = teacher.live(); lv.only = sc.all ? null : new Set(accounts.list(sc).list.map((a) => classKey(a.school, a.cls))); const r = lv.op(String(op), arg || {}); return op === 'state' ? { ...r, off: !teacher.running } : r; });
  reg('ic3:t:rt', (_e, { op, arg } = {}) => { guard(); if (!teacher.running) return { off: true }; return teacher.realtime().teacher(String(op), arg || {}); });
  reg('ic3:t:setMemes', (_e, m) => { guard(); return teacher.setMemes(m); });
  reg('ic3:t:saveMedia', (_e, bytes) => { guard(); try { return { ok: true, ...teacher.saveMedia(Buffer.from(bytes)) }; } catch (e) { return { ok: false, msg: e.message }; } });
  reg('ic3:t:mediaFromUrl', async (_e, url) => {
    guard();
    try {
      url = String(url || '').trim();
      if (url.startsWith('data:')) { const m = url.match(/^data:[^;,]*(;base64)?,(.*)$/s); if (!m) throw new Error('Dữ liệu ảnh không hợp lệ'); return { ok: true, ...teacher.saveMedia(m[1] ? Buffer.from(m[2], 'base64') : Buffer.from(decodeURIComponent(m[2]))) }; }
      if (!/^https?:\/\//i.test(url)) throw new Error('Đường dẫn phải bắt đầu bằng http:// hoặc https://');
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 30000);
      const r = await net.fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 TinHocLab' } }); clearTimeout(to);
      if (!r.ok) throw new Error('Không tải được (mã ' + r.status + ')');
      const len = +r.headers.get('content-length') || 0; if (len > 80 * 1024 * 1024) throw new Error('Tệp quá lớn (tối đa 80 MB)');
      return { ok: true, ...teacher.saveMedia(Buffer.from(await r.arrayBuffer())) };
    } catch (e) { return { ok: false, msg: e.name === 'AbortError' ? 'Tải quá lâu, hãy thử lại' : e.message }; }
  });
  reg('ic3:t:readDocx', (_e, bytes) => { try { return { ok: true, paras: readDocx(Buffer.from(bytes)) }; } catch (e) { return { ok: false, msg: e.message }; } });
  // AI soạn bài giảng (Google Gemini, khoá của thầy cô dán trong Cài đặt). Chạy ở tiến trình chính để khỏi vướng CSP của trang.
  // GIPHY: tìm GIF (chạy ở main vì trang bị CSP chặn gọi ra ngoài); q rỗng = GIF thịnh hành
  reg('ic3:t:giphy', async (_e, { key, q }) => {
    guard();
    try {
      if (!key) throw new Error('Chưa có khoá GIPHY');
      const u = 'https://api.giphy.com/v1/gifs/' + (q ? 'search?q=' + encodeURIComponent(q) + '&lang=vi&' : 'trending?') + 'limit=30&rating=g&api_key=' + encodeURIComponent(key);
      const r = await net.fetch(u); const j = await r.json();
      if (!r.ok) throw new Error((j.meta && j.meta.msg) || 'Lỗi ' + r.status);
      return { ok: true, list: (j.data || []).map((g) => ({ id: g.id, t: g.title, thumb: (g.images.fixed_width_small || g.images.fixed_width).url, url: (g.images.downsized_medium || g.images.downsized || g.images.original).url })) };
    } catch (e) { return { ok: false, msg: e.message }; }
  });
  reg('ic3:t:ai', async (_e, { key, prompt }) => {
    if (!key) return { ok: false, msg: 'Chưa có khoá Gemini – vào Cài đặt › AI soạn bài giảng để dán khoá.' };
    return require('./gemini').gemini(key, prompt);
  });
  // PowerPoint → PDF để giữ nguyên thiết kế từng slide trong Bài giảng: thử LibreOffice, Keynote, PowerPoint có sẵn trên máy
  reg('ic3:t:pptxToPdf', async (_e, bytes) => {
    const os = require('os'), { execFile } = require('child_process');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'thl-ppt-')), src = path.join(tmp, 'slides.pptx'), out = path.join(tmp, 'slides.pdf');
    fs.writeFileSync(src, Buffer.from(bytes));
    const run = (cmd, args) => new Promise((res) => execFile(cmd, args, { timeout: 150000, windowsHide: true }, () => res(fs.existsSync(out) && fs.statSync(out).size > 0)));
    const q = (p) => p.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const tries = process.platform === 'darwin' ? [
      ['/Applications/LibreOffice.app/Contents/MacOS/soffice', ['--headless', '--convert-to', 'pdf', '--outdir', tmp, src]],
      ['osascript', ['-e', `tell application "Keynote"\nset d to open POSIX file "${q(src)}"\nexport d to POSIX file "${q(out)}" as PDF\nclose d saving no\nend tell`]],
      ['osascript', ['-e', `tell application "Microsoft PowerPoint"\nopen POSIX file "${q(src)}"\nsave active presentation in (POSIX file "${q(out)}") as save as PDF\nclose active presentation saving no\nend tell`]],
    ] : process.platform === 'win32' ? [
      ['powershell', ['-NoProfile', '-Command', `$a=New-Object -ComObject PowerPoint.Application;$p=$a.Presentations.Open('${src}',$true,$false,$false);$p.SaveAs('${out}',32);$p.Close()`]],
      ['soffice', ['--headless', '--convert-to', 'pdf', '--outdir', tmp, src]],
    ] : [['soffice', ['--headless', '--convert-to', 'pdf', '--outdir', tmp, src]], ['libreoffice', ['--headless', '--convert-to', 'pdf', '--outdir', tmp, src]]];
    try {
      for (const [cmd, args] of tries) { if (cmd.startsWith('/') && !fs.existsSync(cmd)) continue; if (await run(cmd, args)) return { ok: true, pdf: fs.readFileSync(out) }; }
      return { ok: false, msg: 'Máy này chưa chuyển được PowerPoint sang ảnh (cần Keynote, PowerPoint hoặc LibreOffice). Cách nhanh: mở bài trong PowerPoint › Tệp › Xuất › PDF rồi kéo tệp PDF vào đây.' };
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  });
  // các phần XML + ảnh của tệp PowerPoint: trang giáo viên tự dựng lại slide (giữ hiệu ứng, chuyển trang)
  reg('ic3:t:pptxParts', (_e, bytes) => {
    try {
      const xml = {}, media = {};
      for (const en of zipEntries(Buffer.from(bytes))) {
        if (!en.name.startsWith('ppt/')) continue;
        if (/\.(xml|rels)$/i.test(en.name)) xml[en.name] = en.get().toString('utf8');
        else { const ext = (en.name.split('.').pop() || '').toLowerCase(); if (MIME[ext]) { const d = en.get(); if (d.length < 25e6) media[en.name] = `data:${MIME[ext]};base64,${d.toString('base64')}`; } }
      }
      if (!xml['ppt/presentation.xml']) return { ok: false, msg: 'Không phải tệp PowerPoint (.pptx)' };
      return { ok: true, xml, media };
    } catch (e) { return { ok: false, msg: e.message }; }
  });
  reg('ic3:t:readPptx', (_e, bytes) => { try { const p = readPptx(Buffer.from(bytes)); return { ok: true, paras: p, starts: p.starts }; } catch (e) { return { ok: false, msg: e.message }; } });
  reg('ic3:t:readSheet', (_e, bytes) => { try { return { ok: true, rows: sheetRows(Buffer.from(bytes), unzipEntry) }; } catch (e) { return { ok: false, msg: e.message }; } });
  reg('ic3:t:sample', async (_e, kind) => {
    const src = path.join(__dirname, 'src', 'ic3', 'mau', kind === 'docx' ? 'Mau-de-IC3.docx' : 'Mau-de-IC3.pdf');
    const r = await dialog.showSaveDialog({ defaultPath: path.basename(src) });
    if (r.canceled || !r.filePath) return false; fs.copyFileSync(src, r.filePath); shell.showItemInFolder(r.filePath); return r.filePath;
  });
  reg('ic3:t:info', () => teacher.info());
  // tài khoản học sinh
  // phạm vi học sinh của giáo viên đang đăng nhập (quản trị viên / chế độ một máy: toàn trường)
  const scope = () => (!me || me.local || me.r === 'admin' ? { all: true } : { u: me.u, cls: me.cls || [] });
  reg('ic3:t:acc:list', () => { guard(); const r = accounts.list(scope()); return r && r.list ? { ...r, list: r.list.map((a) => ({ ...a, k: require('./classkey').classKey(a.school, a.cls) })) } : r; });
  reg('ic3:t:acc:save', (_e, d) => { guard(); return accounts.save(d, scope()); });
  reg('ic3:t:acc:readXlsx', (_e, bytes) => { guard(); try { return { ok: true, rows: readXlsx(Buffer.from(bytes), unzipEntry) }; } catch (e) { return { ok: false, msg: e.message }; } });
  reg('ic3:t:acc:publish', async () => { guard(); try { const L = accounts.list(scope()).list; tch.log('đưa TK HS lên mạng', `${L.length} tài khoản`); return await accounts.publish(L); } catch (e) { return { ok: false, msg: niceErr ? niceErr(e) : e.message }; } });
  // IT Coin: mọi lệnh đều cần thầy cô đăng nhập và chỉ chạm được học sinh mình phụ trách
  reg('ic3:t:eco', async (_e, { op, arg = {} }) => {
    guard(); const E = teacher.economy(); if (!E) return { ok: false, msg: teacher.ecoErr || 'Thêm tài khoản học sinh trước, ví sẽ tự mở.' };
    const sc = scope(), may = (u) => { const a = accounts.find(u); return !!a && Accounts.vis(a, sc); }, by = (me && me.u) || 'may-nay', all = () => { if (!sc.all) throw new Error('Chỉ quản trị viên làm được việc này.'); };
    if (op === 'list') return { ok: true, list: E.overview(may), cap: E.cap(), claims: E.claims(teacher.results, may), hist: E.history(may), check: sc.all ? E.verify() : undefined };
    if (op === 'grant') { const r = await E.grant(arg, by, may); if (r.done && r.done.length) tch.log('tặng thưởng', `${r.done.length} em: ${arg.a || 0} Coin ${arg.bg || ''} ${arg.it || ''}`); return r; }
    if (op === 'undo') return E.undo(arg.i, arg.r, by, may);
    if (op === 'approve') return E.approve(arg.list, teacher.results, by, may);
    if (op === 'cap') { all(); const c = Math.round(+arg.cap); if (!(c >= 0 && c <= 200)) return { ok: false, msg: 'Trần từ 0 đến 200 Coin.' }; teacher.cfg.eco = { ...(teacher.cfg.eco || {}), cap: c }; teacher.saveCfg(); return { ok: true, cap: c }; }
    if (op === 'migrate') { all(); return { ok: true, ...(await E.migrate({ dry: arg.dry !== false })) }; }
    if (op === 'export') { all(); const r = await dialog.showSaveDialog({ defaultPath: `so-coin-${new Date().toISOString().slice(0, 10)}.jsonl` }); if (r.canceled || !r.filePath) return { ok: false }; fs.copyFileSync(E.file, r.filePath); return { ok: true }; }
    if (op === 'pick') { all(); const r = await dialog.showOpenDialog({ filters: [{ name: 'Sổ Coin', extensions: ['jsonl'] }], properties: ['openFile'] }); if (r.canceled || !r.filePaths[0]) return { ok: false }; ecoPick = fs.readFileSync(r.filePaths[0], 'utf8'); return E.merge(ecoPick, { dry: true }); }
    if (op === 'merge') { all(); if (!ecoPick) return { ok: false, msg: 'Chọn tệp sổ trước.' }; const t = ecoPick; ecoPick = null; return E.merge(t, { dry: false }); }
    return { ok: false, msg: 'Lệnh không hợp lệ.' };
  }); let ecoPick = null;
  // ----- đấu trường (giáo viên) -----
  reg('ic3:t:arena', (_e, { op, arg }) => {
    guard();
    if (op === 'create') { if (!teacher.running) teacher.start(); const r = teacher.arenaCreate(arg); if (r.mode !== 'test' && !r.pw && !r.allow) cloudT.start(); /* phòng kiểm tra, phòng có mật khẩu hoặc danh sách: chỉ trong mạng LAN, không gửi gì lên Internet */ return teacher.arenaTeacherState() || r; }
    if (op === 'state') return teacher.arenaTeacherState();
    if (op === 'next') return teacher.arenaNext();
    if (op === 'end') return teacher.arenaEnd();
    if (op === 'kick') return teacher.arenaKick(arg);
    if (op === 'bots') return teacher.arenaBots(arg && arg.n, arg && arg.acc);
    if (op === 'close') { cloudT.stop(); return teacher.arenaClose(); }
    if (op === 'pause') return teacher.arenaPause(!!arg);
    if (['rescue', 'revive', 'deal', 'move', 'team', 'open', 'reopen', 'pick', 'enter', 'settle', 'skip', 'pair'].includes(op)) return teacher.arenaOp(op, arg);
    if (['lock', 'late', 'mute', 'items', 'call', 'time'].includes(op)) return teacher.arenaCtl(op, arg);
    return null;
  });
  // báo cáo các trận đã chơi: xem lại, xuất Excel
  const mdir = path.join(dir, 'matches'), readM = (id) => { if (!/^\d{10,16}-\d{6}$/.test(String(id))) return null; try { return JSON.parse(fs.readFileSync(path.join(mdir, id + '.json'), 'utf8')); } catch { return null; } };
  const saveXlsx = async (name, sheets) => { const r = await dialog.showSaveDialog({ defaultPath: name.replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 120), filters: [{ name: 'Excel', extensions: ['xlsx'] }] }); if (r.canceled || !r.filePath) return { ok: false, cancel: true }; try { fs.writeFileSync(r.filePath, require('./xlsxwrite').writeXlsx(sheets)); return { ok: true, path: r.filePath }; } catch (e) { return { ok: false, msg: e.code === 'EBUSY' || e.code === 'EPERM' ? 'Tệp này đang mở trong Excel. Đóng tệp rồi xuất lại.' : e.message }; } };
  reg('ic3:t:match', async (_e, { op, id, opt } = {}) => {
    guard(); const RP = require('./quiz/report');
    if (op === 'list') { let L = []; try { L = fs.readdirSync(mdir); } catch {} return L.filter((f) => /^\d+-\d{6}\.json$/.test(f)).sort().reverse().slice(0, 60).map((f) => { const R = readM(f.slice(0, -5)); return R && { id: f.slice(0, -5), title: R.title, name: R.name, at: R.at, n: R.players.length, asked: R.asked, mode: R.mode, cls: R.cls, setId: R.setId, redo: !!(R.raw && R.raw.length), win: R.players.filter((p) => p.win).length }; }).filter(Boolean); }
    const R = readM(id); if (!R) return { ok: false, msg: 'Không thấy báo cáo của trận này.' };
    const runs = () => { if (!R.setId) return null; let L = []; try { L = fs.readdirSync(mdir); } catch {} return RP.progress(L.filter((f) => /^\d+-\d{6}\.json$/.test(f)).sort().slice(-200).map((f) => readM(f.slice(0, -5))).filter((x) => x && x.setId === R.setId && (!R.cls || !x.cls || x.cls.some((c) => R.cls.includes(c)))).slice(-12)); };
    if (op === 'get') { const { raw, ...r } = R; return { ok: true, R: r, hard: RP.hardest(R), canRedo: !!(raw && raw.length), prog: runs() }; }
    if (op === 'redo') return { ok: true, qs: RP.redo(R, opt || {}), title: R.title, setId: R.setId, cls: R.cls };
    if (op === 'replay') return { ok: true, qs: R.raw || [], title: R.title, setId: R.setId, tn: Object.fromEntries((R.qs || []).filter((q) => q.tp).map((q) => [q.id, q.tp])) };
    if (op === 'xlsx') return saveXlsx(`${R.name} - ${R.title} - ${new Date(R.at).toISOString().slice(0, 10)}.xlsx`, RP.sheets(R, runs()));
    return { ok: false };
  });
  // ngân hàng câu hỏi: đọc Excel kèm số dòng và ảnh, ghi Excel (tệp mẫu, xuất câu hỏi)
  reg('ic3:t:bank', async (_e, { op, bytes, name, sheets } = {}) => {
    guard();
    if (op === 'read') { try { const b = Buffer.from(bytes); if (b.length > 60e6) throw new Error('Tệp quá lớn (tối đa 60 MB)'); return { ok: true, ...xlsxFull(b, unzipEntry) }; } catch (e) { return { ok: false, msg: e.message }; } }
    if (op === 'write') return saveXlsx(String(name || 'cau-hoi.xlsx'), sheets);
    return { ok: false };
  });
  reg('ic3:t:help', (_e, op, arg) => { guard(); return teacher.help().op(String(op), arg || {}); });
  reg('ic3:t:saveText', async (_e, name, text) => { guard(); const r = await dialog.showSaveDialog({ defaultPath: String(name || 'noi-dung.json').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 120), filters: [{ name: 'JSON', extensions: ['json'] }] }); if (r.canceled || !r.filePath) return { ok: false, cancel: true }; try { fs.writeFileSync(r.filePath, String(text)); return { ok: true, path: r.filePath }; } catch (e) { return { ok: false, msg: e.message }; } });
  reg('ic3:t:pdf', async (e, name) => { // trang đang mở thành PDF khổ A4 ngang, kiểu in ở teacher-live.css
    guard(); const r = await dialog.showSaveDialog({ defaultPath: String(name || 'bao-cao.pdf').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 120), filters: [{ name: 'PDF', extensions: ['pdf'] }] }); if (r.canceled || !r.filePath) return { ok: false, cancel: true };
    try { fs.writeFileSync(r.filePath, await e.sender.printToPDF({ pageSize: 'A4', landscape: true, printBackground: true, margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 } })); return { ok: true, path: r.filePath }; } catch (x) { return { ok: false, msg: x.code === 'EBUSY' || x.code === 'EPERM' ? 'Tệp này đang mở. Đóng tệp rồi thử lại.' : x.message }; }
  });
  reg('ic3:t:web', (_e, op, a) => { guard(); if (op === 'start' && !teacher.running) teacher.start(); /* giao bài, chế độ lớp và đảo cần máy chủ lớp */ return web ? web.op(String(op), a || {}) : { on: false, err: 'Chỉ có ở app giáo viên.' }; });
  reg('ic3:t:start', () => teacher.start());
  reg('ic3:t:stop', () => teacher.stop(true));
  reg('ic3:t:setRoom', (_e, { room, name }) => { teacher.cfg.room = String(room || 'Phòng máy').slice(0, 40); teacher.cfg.teacher = String(name || 'Giáo viên').slice(0, 40); teacher.saveCfg(); return teacher.info(); });
  // GV: kéo bài HS làm ở nhà (Firebase res/) về sổ điểm trên máy – 2 phút/lần khi đã đăng nhập GV trên mạng, và khi mở trang kết quả
  const sinceF = path.join(dir, 'res-since.json'); let pulling = null;
  const pullHome = () => pulling || (pulling = (async () => {
    try {
      if (!tch || !tch.me || tch.me.local || !cloudConf.get()) return { ok: false, n: 0 };
      const users = accounts.list(scope()).list.map((a) => a.u).filter(Boolean); if (!users.length) return { ok: true, n: 0 };
      let since = {}; try { since = JSON.parse(fs.readFileSync(sinceF, 'utf8')); } catch {}
      const r = await tch.pullRes(users, since); let n = 0;
      for (const x of r.rows) { const a = teacher.addResult(x, 'cloud'); if (a && typeof a === 'object') n++; }
      fs.writeFileSync(sinceF, JSON.stringify(r.since));
      const cf = path.join(dir, 'res-clean.txt'); let last = 0; try { last = +fs.readFileSync(cf, 'utf8') || 0; } catch {}
      if (r.ok && Date.now() - last > 864e5) { fs.writeFileSync(cf, String(Date.now())); tch.cleanRes(users).catch(() => {}); } // dọn 1 lần/ngày, không chờ
      return { ok: r.ok, n, msg: r.msg };
    } catch (e) { return { ok: false, n: 0, msg: e.message }; } finally { pulling = null; }
  })());
  setInterval(pullHome, 120000);
  reg('ic3:t:pullHome', () => pullHome());
  reg('ic3:t:results', () => { // giáo viên chỉ xem kết quả của học sinh mình phụ trách
    const sc = scope(); if (sc.all) return teacher.results;
    const mine = accounts.list(sc).list, us = new Set(mine.map((a) => a.u)), cl = new Set([...(sc.cls || []), ...mine.map((a) => a.cls)].map((x) => String(x).toUpperCase()));
    return teacher.results.filter((r) => (r.u && us.has(r.u)) || cl.has(String(r.class || '').toUpperCase()));
  });
  reg('ic3:t:delete', (_e, ids) => teacher.delResults(ids));
  reg('ic3:t:export', async (_e, { name, csv }) => {
    const r = await dialog.showSaveDialog({ defaultPath: name, filters: [{ name: 'Excel (CSV)', extensions: ['csv'] }] });
    if (r.canceled || !r.filePath) return false;
    fs.writeFileSync(r.filePath, '﻿' + csv, 'utf8'); // BOM để Excel đọc đúng tiếng Việt
    return r.filePath;
  });
  reg('ic3:t:import', async () => { // nhập kết quả từ máy khác (khi không có mạng LAN)
    const r = await dialog.showOpenDialog({ filters: [{ name: 'Kết quả IC3', extensions: ['json'] }], properties: ['openFile', 'multiSelections'] });
    if (r.canceled) return 0; let n = 0;
    for (const f of r.filePaths) { try { const arr = JSON.parse(fs.readFileSync(f, 'utf8')); for (const x of Array.isArray(arr) ? arr : [arr]) { const res = teacher.addResult(x, 'file'); if (res && res !== 'dup') n++; } } catch {} }
    return n;
  });
  ipcMain.handle('ic3:exportOutbox', async (_e, items) => {
    const r = await dialog.showSaveDialog({ defaultPath: 'ket-qua-ic3.json', filters: [{ name: 'Kết quả IC3', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return false; fs.writeFileSync(r.filePath, JSON.stringify(items)); return r.filePath;
  });
  ipcMain.handle('ic3:ips', () => lanIPs().map((x) => x.address));
}
// Cho các phần khác (Thư viện linh kiện) biết giáo viên đã đăng nhập chưa – không thay đổi cách đăng nhập hiện có
const isTeacher = () => authed;
// thoát ứng dụng khi đề vừa sửa chưa lên mạng xong: chờ tối đa 10 giây
const flush = () => { if (!tch || !tch._p) return null; tch._now = true; return Promise.race([tch._p, new Promise((r) => setTimeout(r, 10000))]).catch(() => {}); };
module.exports = { init, flush, readDocx, readPptx, isTeacher };
