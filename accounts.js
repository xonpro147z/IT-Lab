// IT Island – tài khoản học sinh do giáo viên tạo.
// Máy giáo viên giữ danh sách (accounts.json, có cả mật khẩu để in phát cho học sinh).
// Học sinh đăng nhập lần lượt qua: máy này (nếu là máy giáo viên) → máy giáo viên trong mạng LAN →
// Firebase (đăng nhập tại nhà) → bộ nhớ đệm của lần đăng nhập đúng gần nhất (khi mất mạng).
// Lên mây chỉ có mã băm của mật khẩu, không có mật khẩu.
const fs = require('fs');
const { googleLogin, googleFb } = require('./google');
const { isXls, xlsRows } = require('./xlsread');
const path = require('path');
const crypto = require('crypto');

// khoá phiên HS (GĐ1a): khác mã băm cũ (công khai ở acc/) nên không suy ra được từ dữ liệu đọc được
const sesKey = (u, pw) => crypto.createHash('sha256').update('thl-sacc:' + String(u).toLowerCase() + ':' + String(pw)).digest('hex');
const SID = 'main'; // shortcut: một trường / dự án Firebase; GĐ1b đưa mã trường vào mã kết nối
// mã lớp làm khoá Firebase (classId): cùng quy tắc ở teachers.js khi giao đề
const { nextRow, boards } = require('./rank');
const { weekKey } = require('./lan');
const { cid, classKey } = require('./classkey'); // lớp = trường + lớp (GV dạy nhiều trường)
const accHash = (u, pw) => crypto.createHash('sha256').update('thl-acc:' + String(u).toLowerCase() + ':' + String(pw)).digest('hex');
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); const tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(v, null, 2)); fs.renameSync(tmp, f); }; // ghi qua tệp tạm: mất điện giữa chừng không hỏng danh sách tài khoản
const okUser = (u) => /^[a-z0-9]{3,40}$/.test(u);

// ---------- đọc tệp Excel (.xlsx) không cần thư viện: lấy trang tính đầu tiên ----------
// mọi hàng của trang tính đầu tiên (mảng chuỗi) – dùng cho nhập tài khoản và nhập đề từ Excel
// n: số thứ tự hàng đúng như trong Excel (để báo lỗi từng dòng); img: ảnh chèn trong trang, theo hàng chứa góc trên trái của ảnh
function xlsxFull(buf, unzipEntry) {
  const dec = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
  const txt = (p) => { const b = unzipEntry(buf, p); return b ? b.toString('utf8') : ''; }, rels = (p) => { const k = p.lastIndexOf('/'), o = {}; for (const m of txt(`${p.slice(0, k)}/_rels/${p.slice(k + 1)}.rels`).matchAll(/<Relationship\b[^>]*>/g)) { const g = (a) => (m[0].match(new RegExp(`\\b${a}="([^"]*)"`)) || [])[1] || ''; const t = g('Target'), P = t.startsWith('/') ? [] : p.slice(0, k).split('/'); for (const x of t.split('/')) if (x === '..') P.pop(); else if (x && x !== '.') P.push(x); o[g('Id')] = { t: g('Type'), p: P.join('/') }; } return o; };
  const strs = [...txt('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => dec([...m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join('')));
  // trang tính đứng đầu trong Excel, không phải tệp sheet1.xml (đổi thứ tự trang thì hai cái khác nhau)
  const id = (txt('xl/workbook.xml').match(/<sheet\b[^>]*\br:id="([^"]+)"/) || [])[1], first = id && (rels('xl/workbook.xml')[id] || {}).p, file = first && unzipEntry(buf, first) ? first : 'xl/worksheets/sheet1.xml', sh = txt(file); if (!sh) throw new Error('Không phải tệp Excel (.xlsx)');
  const rows = []; let last = 0;
  for (const rm of sh.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row = [], n = +((rm[1].match(/\br="(\d+)"/) || [])[1] || last + 1); last = n;
    for (const cm of (rm[2] || '').matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attr = cm[1], body = cm[2] || '', ref = (attr.match(/r="([A-Z]+)\d+"/) || [])[1]; if (!ref) continue;
      const col = [...ref].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1, t = (attr.match(/\bt="(\w+)"/) || [])[1]; if (col > 200) continue;
      let v = ''; const vm = body.match(/<v>([\s\S]*?)<\/v>/);
      if (t === 's' && vm) v = strs[+vm[1]] || ''; else if (t === 'inlineStr') v = dec([...body.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join('')); else if (vm) v = dec(vm[1]);
      row[col] = String(v).trim();
    }
    if (row.some((x) => x)) rows.push({ n, c: Array.from(row, (x) => x || '') });
  }
  const img = {};
  try { for (const R of Object.values(rels(file))) if (/\/drawing$/.test(R.t)) { const D = rels(R.p); for (const m of txt(R.p).matchAll(/<(?:\w+:)?(?:one|two)CellAnchor[\s\S]*?<\/(?:\w+:)?(?:one|two)CellAnchor>/g)) { const r = +((m[0].match(/<(?:\w+:)?from>[\s\S]*?<(?:\w+:)?row>(\d+)</) || [])[1] ?? -1) + 1, e = (m[0].match(/r:embed="([^"]+)"/) || [])[1], p = e && D[e] && D[e].p, b = r > 0 && p && /\.(png|jpe?g|gif|webp)$/i.test(p) ? unzipEntry(buf, p) : null; if (b && b.length < 8e6 && !img[r]) img[r] = `data:image/${/\.jpe?g$/i.test(p) ? 'jpeg' : p.split('.').pop().toLowerCase()};base64,${b.toString('base64')}`; } } } catch {}
  return { rows, img };
}
const xlsxRows = (buf, unzipEntry) => xlsxFull(buf, unzipEntry).rows.map((r) => r.c);
// mọi loại bảng tính: .xlsx hoặc .xls (Excel 97–2003)
const sheetRows = (buf, unzipEntry) => (isXls(buf) ? xlsRows(buf) : xlsxRows(buf, unzipEntry));
// ngày sinh: số sê-ri Excel (41678) hoặc chữ "8/2/2014" → "08/02/2014"
function dob(v) {
  v = String(v || '').trim(); if (!v) return '';
  if (/^\d{4,6}(\.\d+)?$/.test(v)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 864e5); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; }
  const m = v.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/); if (!m) return v;
  return `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3].length === 2 ? '20' + m[3] : m[3]}`;
}
function readXlsx(buf, unzipEntry) {
  const rows = sheetRows(buf, unzipEntry);
  // tìm dòng tiêu đề (bỏ qua các dòng tên trường, quốc hiệu, tiêu đề danh sách ở trên): cần cột Họ tên + Lớp (hoặc Ngày sinh)
  const low = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  let hi = rows.findIndex((r) => r.some((c) => /ho.*ten|^ten|hoten/.test(low(c))) && r.some((c) => /lop|ngay ?sinh/.test(low(c))));
  let col = { name: 0, cls: 1, school: 2, pw: 3, dob: -1 };
  if (hi >= 0) { const h = rows[hi].map(low); const f = (re) => h.findIndex((c) => re.test(c)); col = { name: f(/ho.*ten|^ten|hoten/), cls: f(/^lop|lop$/), school: f(/truong/), pw: f(/mat ?khau|^mk$|pass/), dob: f(/ngay ?sinh|ns$/) }; }
  // không có cột Lớp → lấy lớp trong tiêu đề "DANH SÁCH HỌC SINH LỚP 7.8 - 2026-2027"
  const title = rows.slice(0, Math.max(0, hi)).map((r) => r.join(' ')).join(' '), tcls = ((title.match(/l[ớo]p\s+([0-9]{1,2}(?:[.\/\-]?[0-9A-Za-z]{1,3})?)/i) || [])[1] || '').toUpperCase();
  return rows.slice(hi + 1).map((r) => {
    const d = col.dob >= 0 ? dob(r[col.dob]) : '';
    return { name: (r[col.name] || '').replace(/\s+/g, ' ').trim(), cls: (col.cls >= 0 ? r[col.cls] || '' : tcls).toUpperCase().trim() || tcls, school: col.school >= 0 ? (r[col.school] || '').trim() : '', dob: d,
      pw: (col.pw >= 0 ? (r[col.pw] || '').trim() : '') || d.replace(/\//g, '') }; // không có cột mật khẩu → mật khẩu là ngày sinh (vd 08022014)
  }).filter((r) => r.name && /\s/.test(r.name));
}

// hồ sơ gửi lên mạng tối đa 60.000 ký tự. Cắt ngang chuỗi JSON thì lần sau đọc không được: bỏ bớt phần phụ, vẫn dài thì thôi không gửi, bản trên mạng còn nguyên
function fitProf(p, max = 60000) {
  let s = JSON.stringify(p); if (s.length <= max) return s; p = { ...p }; if (p.home) p.home = { ...p.home, prev: undefined };
  for (const n of [200, 60, 20]) { for (const k of ['passLog', 'arenaWins']) if (Array.isArray(p[k])) p[k] = p[k].slice(-n); s = JSON.stringify(p); if (s.length <= max) return s; }
  throw new Error('Hồ sơ quá dài');
}

const sigOf = (a) => [a.name, a.cls, a.school, a.h].join('|'); // đổi tên/lớp/trường/mật khẩu → cần đưa lên mạng lại
class Accounts {
  constructor(dir, { cloudConf, Fb, student }) {
    this.file = path.join(dir, 'accounts.json'); this.cache = path.join(dir, 'login-cache.json'); this.dir = dir;
    this.cloudConf = cloudConf; this.Fb = Fb; this.student = student; this.fb = null;
    this.data = require('./safefile').readSafe(this.file, { school: '', list: [] });
  }
  // giáo viên chỉ thấy học sinh mình phụ trách: do mình tạo (t) hoặc thuộc lớp mình dạy; quản trị viên thấy cả trường
  static vis(a, sc) { return !sc || sc.all || a.t === sc.u || (sc.cls || []).map(cid).includes(classKey(a.school, a.cls)); }
  list(sc) { const L = sc && !sc.all ? this.data.list.filter((a) => Accounts.vis(a, sc)) : this.data.list; return { ...this.data, list: L.map((a) => ({ ...a, sync: a.pub === sigOf(a) })) }; }
  find(u) { return this.data.list.find((a) => a.u === String(u || '').toLowerCase()); }
  // giáo viên lưu cả danh sách (thêm / sửa / xoá); mật khẩu trống → 123456
  save({ school, list }, sc) {
    const old = new Map(this.data.list.map((a) => [a.u, a])), seen = new Set(), out = [];
    // tài khoản của giáo viên khác (không nằm trong phạm vi) giữ nguyên, không bị xoá khi giáo viên này lưu
    const keep = sc && !sc.all ? this.data.list.filter((a) => !Accounts.vis(a, sc)) : [];
    for (const a of keep) seen.add(a.u);
    for (const a of list || []) {
      const u = String(a.u || '').toLowerCase(); if (!okUser(u) || seen.has(u)) continue; seen.add(u);
      const pw = String(a.pw || '').trim() || '123456';
      out.push({ u, name: String(a.name || '').slice(0, 60), cls: String(a.cls || '').toUpperCase().slice(0, 12), school: String(a.school || school || '').slice(0, 60), pw, h: accHash(u, pw), dob: String(a.dob || (old.get(u) || {}).dob || '').slice(0, 12), t: a.t || (old.get(u) || {}).t || (sc && sc.u) || '', created: (old.get(u) || {}).created || Date.now(), pub: (old.get(u) || {}).pub || '' });
    }
    const removed = [...old.keys()].filter((u) => !seen.has(u));
    this.data = { school: String(school || this.data.school || '').slice(0, 60), list: [...keep, ...out] }; require('./safefile').writeSafe(this.file, this.data, 2);
    this.publish(out, removed).catch(() => {});
    return { ok: true, n: out.length };
  }
  fbc() { const c = this.cloudConf.get(); if (!c) return null; const k = c.apiKey + c.databaseURL; if (!this.fb || this._k !== k) { this.fb = new this.Fb(c, path.join(this.dir, 'cloud-auth.json')); this._k = k; } return this.fb; } // get() trả đối tượng mới mỗi lần: so nội dung, không thì mỗi lệnh lại xin phiên mới
  async publish(list, removed = []) { // đưa mã băm lên mây để học sinh đăng nhập được tại nhà
    const fb = this.fbc(); if (!fb) return { ok: false }; const uid = await fb.signIn();
    const fail = [], ok = new Set();
    for (const a of list) { // hồ sơ (có lớp) trước, khoá đăng nhập sau: luật chỉ cho GV đặt mật khẩu HS thuộc lớp mình phụ trách
      try { await fb.put(`sacc/${SID}/${a.u}`, { n: a.name, c: a.cls, k: classKey(a.school, a.cls), s: a.school, at: Date.now() }); await fb.put(`spw/${SID}/${a.u}`, sesKey(a.u, a.pw)); ok.add(a.u); } catch { fail.push(a.u); }
    }
    if (ok.size) { for (const x of this.data.list) if (ok.has(x.u)) x.pub = sigOf(x); require('./safefile').writeSafe(this.file, this.data, 2); }
    for (const u of removed) { await fb.del(`rank/${SID}/${u}`).catch(() => {}); await fb.del(`spw/${SID}/${u}`).catch(() => {}); await fb.del(`sacc/${SID}/${u}`).catch(() => {}); }
    return { ok: true, sent: list.length - fail.length, fail }; // fail: HS lớp không thuộc GV này (hoặc luật cũ)
  }
  // ---------- học sinh đăng nhập ----------
  async login(u, pw) {
    u = String(u || '').trim().toLowerCase(); if (!okUser(u)) return { ok: false, msg: 'Tên đăng nhập không hợp lệ' };
    const gen = (this.gen = (this.gen || 0) + 1); this.sess = null; if (this.student) { this.student.tok = null; this.student.cred = null; } // đổi tài khoản: bỏ phiên cũ (cả phiên LAN), không ghi tiến độ nhầm người
    this.sessP = null; this.sessErr = '';
    // đăng nhập qua máy GV/LAN/máy này vẫn mở thêm phiên trên mạng (chạy ngầm) – không có phiên này HS không đọc được đề giao qua Internet
    const cloudSess = () => { const fb = this.fbc(); if (!fb) return; this.sessP = (async () => { try { await fb.signIn(); await fb.put(`sses/${fb.uid}`, { sid: SID, u, k: sesKey(u, pw), t: Date.now() }, 8000); if (gen !== this.gen) return; /* em khác đã đăng nhập trong lúc chờ mạng */ this.sess = u; this.sessErr = ''; } catch (e) { if (gen !== this.gen) return; this.sessErr = e.status ? 'Tài khoản này chưa được thầy cô đưa lên mạng (hoặc đã đổi mật khẩu)' : 'Không kết nối được Internet'; } })(); };
    const h = accHash(u, pw), good = (a, via) => { const acc = { u, name: a.name, cls: a.cls, school: a.school }; if (this.student) this.student.cred = { u, h }; const c = readJSON(this.cache, {}); c[u] = { ...acc, h }; writeJSON(this.cache, c); if (via !== 'cloud') cloudSess(); return { ok: true, acc, h, via }; };
    const mine = this.find(u); if (mine) return mine.h === h ? good(mine, 'local') : { ok: false, msg: 'Sai mật khẩu' };
    let reached = false;
    if (this.student && this.student.status().connected) {
      try { const r = await this.student.request('POST', '/api/login', { u, h }, 3000); reached = true; if (r.ok) { this.student.tok = r.tok || null; return good(r, 'lan'); } if (r.msg) return { ok: false, msg: r.msg }; } catch {}
    }
    const fb = this.fbc();
    if (fb) { // phiên được luật xác minh: ghi được sses nghĩa là mật khẩu đúng
      try { await fb.signIn(); await fb.put(`sses/${fb.uid}`, { sid: SID, u, k: sesKey(u, pw), t: Date.now() }, 5000); const a = (await fb.get(`sacc/${SID}/${u}`, 5000)) || {}; this.sess = u; return good({ name: a.n, cls: a.c, school: a.s }, 'cloud'); }
      catch (e) { if (e.status) reached = true; } } // 401/403: luật từ chối = sai tên hoặc mật khẩu
    const c = readJSON(this.cache, {})[u]; if (c && c.h === h) { cloudSess(); return { ok: true, acc: { u, name: c.name, cls: c.cls, school: c.school }, h, via: 'cache' }; }
    return { ok: false, msg: reached ? 'Sai tên đăng nhập hoặc mật khẩu (chưa có tài khoản thì nhờ thầy cô tạo)' : 'Chưa kết nối được máy giáo viên hoặc Internet để kiểm tra tài khoản' };
  }
  lanLogin({ u, h }) { const a = this.find(u); if (!a) return { ok: false }; return a.h === h ? { ok: true, name: a.name, cls: a.cls, school: a.school } : { ok: false, msg: 'Sai mật khẩu' }; }
  // ---------- đồng bộ tiến độ học sinh (chơi ở trường rồi về nhà chơi tiếp) ----------
  // ---------- học sinh đăng nhập bằng Google (tự học ở nhà, tiến độ lưu theo tài khoản Google) ----------
  async google() {
    const c = this.cloudConf.get(); if (!c) return { ok: false, msg: 'Máy này chưa cài kết nối Internet – nhờ thầy cô cài mã kết nối, hoặc dùng tài khoản thầy cô cấp.' };
    try { const g = await googleLogin(c, this.dir); return { ok: true, acc: { u: 'g_' + g.uid, name: g.name, email: g.email, cls: '', school: '' }, h: 'google', via: 'google' }; }
    catch (e) { return { ok: false, msg: e.message }; }
  }
  // ---------- bảng xếp hạng trong trường / lớp ----------
  // Trường, lớp lấy từ hồ sơ thầy cô đưa lên mạng (sacc); luật Firebase chỉ cho đọc các dòng cùng trường. Không có mạng thì hỏi máy GV qua LAN.
  async rankSync(u, d) {
    const lanOn = this.student && this.student.status().connected;
    if (!u || (this.sess !== u && !(this.student && this.student.cred && this.student.cred.u === u))) return { ok: false, why: 'login' };
    const lan = lanOn ? this.student.rankSync(d).catch(() => null) : null; let why = 'net'; // luôn gửi máy GV khi có nối: hôm sau mất Internet bảng vẫn đủ
    if (this.sessP) await Promise.race([this.sessP, new Promise((ok) => setTimeout(ok, 6000))]);
    const fb = this.fbc();
    if (fb && this.sess === u) {
      try {
        const wk = weekKey(Date.now()); let C = this.rk && this.rk.u === u && Date.now() - this.rk.at < 180000 ? this.rk : null; // 3 phút tải lại cả bảng một lần (giữ trong hạn mức miễn phí)
        if (!C) {
          const a = (await fb.get(`sacc/${SID}/${u}`)) || {}; if (!a.s) return { ok: false, why: 'school' };
          const own = await fb.get(`rank/${SID}/${u}`);
          C = { u, a, at: Date.now(), rows: null, own };
        }
        const row = nextRow(C.own, d, wk);
        if (!C.own || ['x', 'b', 'wk'].some((k) => C.own[k] !== row[k]) || ['n', 'c', 's'].some((k) => C.own[k] !== C.a[k])) { C.own = { n: C.a.n, c: C.a.c, s: C.a.s, ...row }; await fb.put(`rank/${SID}/${u}`, { ...C.own, t: { '.sv': 'timestamp' } }); }
        if (!C.rows) C.rows = (await fb.get(`rank/${SID}?orderBy="s"&equalTo=${encodeURIComponent(JSON.stringify(C.a.s))}`, 15000)) || {};
        C.rows[u] = C.own; this.rk = C;
        return { ok: true, via: 'cloud', name: C.a.s, ...boards(Object.entries(C.rows).map(([k, r]) => ({ ...r, u: k })), u, wk) };
      } catch (e) { why = e.status === 401 || e.status === 403 ? 'rules' : 'net'; }
    }
    const r = lan && (await lan); return r && (r.ok || r.why) ? { via: 'lan', ...r } : { ok: false, why };
  }
  gfb(u) { const c = this.cloudConf.get(); if (!c || !/^g_\w+$/.test(u)) return null; const fb = googleFb(c, this.dir, u.slice(2)); return fb.refresh ? fb : null; } // chưa có phiên thì thôi, không tạo tài khoản ẩn danh
  async profPull(u) { const g = this.gfb(u); if (g) { try { const r = await g.get(`gprof/${u.slice(2)}`, 6000); return r && r.p ? { prof: JSON.parse(r.p), look: r.l ? JSON.parse(r.l) : null, t: r.t } : null; } catch { return null; } } if (u.startsWith('g_')) return null; const fb = this.fbc(); if (!fb) return { off: true };
    if (this.sessP) await Promise.race([this.sessP, new Promise((ok) => setTimeout(ok, 8000))]); // đăng nhập qua máy GV: chờ phiên trên mạng mở xong mới đọc được
    if (this.sess !== u) return { off: true };
    try { await fb.signIn(); const r = await fb.get(`prog/${SID}/${u}`, 10000); return r && r.p ? { prof: JSON.parse(r.p), look: r.l ? JSON.parse(r.l) : null, bag: r.d ? JSON.parse(r.d) : null, t: r.t } : null; } catch { return { off: true }; } }
  // dữ liệu các phòng học của từng em trên máy dùng chung (src/ui/bag.js)
  bagFile(u) { return path.join(this.dir, 'bags', String(u).toLowerCase().replace(/[^\w.-]/g, '_') + '.json'); }
  bagSave(u, bag) { try { fs.mkdirSync(path.join(this.dir, 'bags'), { recursive: true }); const f = this.bagFile(u); fs.writeFileSync(f + '.tmp', JSON.stringify(bag)); fs.renameSync(f + '.tmp', f); return true; } catch { return false; } }
  bagLoad(u) { return readJSON(this.bagFile(u), {}); }
  // bài làm ở nhà: không gửi được về máy GV qua LAN → lưu lên mạng để GV lớp mình thấy (máy GV vẫn chấm lại khi nhận)
  async resPush(u, rec) { if (!u || u.startsWith('g_') || this.sess !== u) return false; const fb = this.fbc(); if (!fb) return false; try { await fb.signIn(); const j = JSON.stringify(rec); if (j.length >= 40000) return false; await fb.put(`res/${SID}/${u}/${Date.now().toString(36)}_${String(rec.id).replace(/[^\w-]/g, '').slice(0, 40)}`, { s: Math.max(0, Math.min(1000, Math.round(+rec.score || 0))), at: { '.sv': 'timestamp' }, j }, 8000); return true; } catch { return false; } } // at = giờ máy chủ: máy HS sai đồng hồ vẫn không lọt bài khi GV kéo theo mốc 'at'
  async profPush(u, h, prof, look, bag) { const g = this.gfb(u); if (g) { try { await g.put(`gprof/${u.slice(2)}`, { p: fitProf(prof), l: look ? JSON.stringify(look) : '', t: Date.now() }, 6000); return true; } catch { return false; } } if (u.startsWith('g_')) return false; const fb = this.fbc(); if (!fb) return false; try { await fb.signIn(); if (this.sess !== u) return false; await fb.patch(`prog/${SID}/${u}`, { p: fitProf(prof), l: look ? JSON.stringify(look) : '', t: Date.now(), ...(bag ? { d: JSON.stringify(bag) } : {}) }, 10000); return true; } catch { return false; } }
}

module.exports = { fitProf, cid, classKey, Accounts, readXlsx, xlsxRows, xlsxFull, sheetRows, accHash, sesKey };

// tự kiểm tra: băm ổn định, không phân biệt hoa thường tên đăng nhập
console.assert(accHash('26ALnvhung', '123456') === accHash('26alnvhung', '123456') && accHash('a', '1') !== accHash('a', '2'), 'accHash');
