// IT Island Giáo viên – tài khoản giáo viên đồng bộ qua Firebase (cùng dự án Firebase của trường).
//   tch/{u}   = { n: họ tên, r: 'admin' | 'teacher', at }   – mọi máy đã đăng nhập Firebase đều đọc được (không có mật khẩu)
//   tpw/{u}   = mã băm mật khẩu                               – KHÔNG ai đọc được, chỉ luật Firebase so khớp
//   tses/{uid}= { u, k, t }  đăng nhập = ghi được nút này (luật Firebase chỉ cho ghi khi k khớp tpw/{u})
// Tài khoản đầu tiên (khi tch còn trống) tự thành admin. Mất mạng: dùng lại lần đăng nhập đúng gần nhất trên máy này.
// Chưa cài Firebase: dùng mật khẩu máy giáo viên như trước, người đăng nhập được coi là admin của máy.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Fb, niceErr } = require('./cloud');
const { googleLogin } = require('./google');
const { cid } = require('./accounts');
/* đề kiểm tra chính thức (isOfficial trong grade.js) không đưa lên Firebase: chưa có máy chủ chấm để giấu đáp án, chỉ làm qua LAN */
const DENY_ADMIN = 'Firebase từ chối: chỉ chủ hệ thống (máy có UID ghi trong nút owner) mới cấp/sửa/xoá quyền quản trị; không ai sửa được tài khoản quản trị chính.';
const { parseCls } = require('./classkey');
const clsList = (v) => parseCls(v).slice(0, 60); // lớp phụ trách: "Trường/Lớp" (GV dạy nhiều trường)
const tclsOf = (cls) => { const o = {}; for (const c of clsList(cls)) { const k = cid(c); if (k) o[k] = true; } return Object.keys(o).length ? o : null; }; // classId → true, cho luật Firebase
const okMail = (g) => !g || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g);

const H = (u, pw) => crypto.createHash('sha256').update('thl-tch:' + u + ':' + pw).digest('hex');
const LH = (u, pw) => crypto.createHash('sha256').update('thl-tch-local:' + u + ':' + pw).digest('hex'); // bản lưu trên máy, khác bản trên mây
const MEDIA_RE = /[a-f0-9]{16}\.(?:png|jpg|gif|webp)/g;
const okU = (u) => /^[a-z0-9._]{3,40}$/.test(u);
const isNet = (e) => !e.status || e.status >= 500 || /fetch failed|timeout|ENOTFOUND|ECONN/i.test(e.message || '');
const isDenied = (e) => e.status === 401 || e.status === 403 || /Permission denied/i.test(e.message || '');

class Teachers {
  constructor(conf, store, T) { this.conf = conf; this.store = store; this.T = T; this.me = null; this._fb = null; this._k = ''; }
  fb() {
    const c = this.conf.get(); if (!c) return null;
    const k = c.apiKey + c.databaseURL; if (this._k !== k) { this._fb = new Fb(c, this.store); this._k = k; }
    return this._fb;
  }
  cache() { return (this.T.cfg.tcache = this.T.cfg.tcache || {}); }
  remember(u, pw, p) { this.cache()[u] = { k: LH(u, pw), n: p.n, r: p.r, cls: p.cls || [] }; this.T.saveCfg(); }

  async status() {
    const fb = this.fb(); if (!fb) return { cloud: false, me: this.me };
    const google = !!this.conf.get().googleId;
    try { const t = await fb.shallow('tch'); const own = !t ? await fb.get('owner').catch(() => null) : null; return { cloud: true, google, boot: !t, uid: !t ? fb.uid : undefined, owner: own ? { u: own.u, mine: own.uid === fb.uid } : null, me: this.me }; }
    catch (e) { return { cloud: true, google, offline: isNet(e), denied: isDenied(e), msg: niceErr(e), me: this.me }; } // denied: Firebase chưa có luật mới
  }
  async login(u, pw) {
    u = String(u || '').trim().toLowerCase(); pw = String(pw || '');
    if (!okU(u) || !pw) return { ok: false, msg: 'Nhập tên đăng nhập và mật khẩu' };
    const fb = this.fb(); if (!fb) return { ok: false, msg: 'Máy này chưa cài kết nối Internet (Firebase).' };
    try {
      await fb.signIn();
      await fb.put(`tses/${fb.uid}`, { u, k: H(u, pw), t: { '.sv': 'timestamp' } });
      const p = await fb.get(`tch/${u}`); if (!p) { await fb.del(`tses/${fb.uid}`).catch(() => {}); return { ok: false, msg: 'Tài khoản đã bị xoá.' }; }
      if (p.lk) { await fb.del(`tses/${fb.uid}`).catch(() => {}); return { ok: false, msg: 'Tài khoản đã bị quản trị viên khoá.' }; }
      this.me = { u, n: p.n, r: p.r === 'admin' ? 'admin' : 'teacher', cls: clsList(p.cls) }; this.remember(u, pw, this.me);
      return { ok: true, me: this.me };
    } catch (e) {
      if (isDenied(e)) return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu.' };
      const c = this.cache()[u]; // mất mạng: dùng lần đăng nhập đúng gần nhất
      if (isNet(e) && c && c.k === LH(u, pw)) { this.me = { u, n: c.n, r: c.r, cls: c.cls || [], offline: true }; return { ok: true, me: this.me }; }
      return { ok: false, msg: isNet(e) ? 'Không kết nối được Internet – máy này chưa từng đăng nhập tài khoản này.' : niceErr(e) };
    }
  }
  // tạo tài khoản admin đầu tiên của trường (chỉ được khi chưa có tài khoản giáo viên nào)
  async bootstrap({ u, n, pw }) {
    u = String(u || '').trim().toLowerCase(); n = String(n || '').trim().slice(0, 60); pw = String(pw || '');
    if (!okU(u)) return { ok: false, msg: 'Tên đăng nhập 3–40 ký tự: chữ thường không dấu, số, dấu chấm.' };
    if (!n) return { ok: false, msg: 'Nhập họ tên.' }; if (pw.length < 6) return { ok: false, msg: 'Mật khẩu cần ít nhất 6 ký tự.' };
    const fb = this.fb(); if (!fb) return { ok: false, msg: 'Chưa cài Firebase.' };
    // ADMIN chính chỉ tạo được từ máy có UID khớp nút owner (chủ hệ thống tự tạo trong Firebase Console)
    await fb.signIn(); const own = await fb.get('owner').catch(() => null);
    if (!own || own.uid !== fb.uid) return { ok: false, msg: `Máy này chưa được xác nhận là máy của chủ hệ thống. Vào Firebase Console › Realtime Database › Data, thêm nút owner gồm uid = "${fb.uid}" và u = "${u}" rồi bấm lại.` };
    if (own.u !== u) return { ok: false, msg: `Tên đăng nhập quản trị chính phải là "${own.u}" (đúng như nút owner trong Firebase).` };
    try { await fb.patch('', { [`tpw/${u}`]: H(u, pw), [`tch/${u}`]: { n, r: 'admin', at: Date.now() } }); }
    catch (e) { return { ok: false, msg: isDenied(e) ? 'Trường đã có tài khoản quản trị, hoặc chưa cập nhật luật Firebase (xem mục Quản trị → Internet).' : niceErr(e) }; }
    return this.login(u, pw);
  }
  // đăng nhập bằng Google: email phải trùng email quản trị viên gắn cho tài khoản (tch/{u}/g). Trường chưa có ai → thành admin.
  async loginGoogle(dir) {
    const c = this.conf.get(); if (!c) return { ok: false, msg: 'Máy này chưa cài kết nối Internet (Firebase).' };
    let g; try { g = await googleLogin(c, dir); } catch (e) { return { ok: false, msg: e.message }; }
    const fb = g.fb;
    try {
      const all = (await fb.get('tch')) || {};
      let u = Object.keys(all).find((k) => String(all[k].g || '').toLowerCase() === g.email);
      if (!u && !Object.keys(all).length) {
        u = g.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 36); if (u.length < 3) u += '.gv';
        all[u] = { n: g.name, r: 'admin', g: g.email, at: Date.now() }; await fb.put(`tch/${u}`, all[u]);
      }
      if (!u) { // chưa có tài khoản: gửi yêu cầu để quản trị viên duyệt một chạm
        try { await fb.put(`treq/${fb.uid}`, { g: g.email, n: g.name || g.email, at: Date.now() }); return { ok: false, pending: true, msg: `Đã gửi yêu cầu cho quản trị viên của trường. Khi được duyệt, thầy cô bấm lại "Đăng nhập bằng Google" bằng ${g.email} là vào được.` }; }
        catch { return { ok: false, msg: `Email ${g.email} chưa được gắn với tài khoản giáo viên nào – nhờ quản trị viên thêm email này ở Quản trị › Giáo viên (hoặc cập nhật Quy tắc Firebase để giáo viên tự gửi yêu cầu).` }; }
      }
      await fb.put(`tses/${fb.uid}`, { u, g: g.email, t: { '.sv': 'timestamp' } });
      this._fb = fb; this._k = c.apiKey + c.databaseURL;
      if (all[u].lk) { await fb.del(`tses/${fb.uid}`).catch(() => {}); return { ok: false, msg: 'Tài khoản đã bị quản trị viên khoá.' }; }
      this.me = { u, n: all[u].n || g.name, r: all[u].r === 'admin' ? 'admin' : 'teacher', g: g.email, cls: clsList(all[u].cls) };
      return { ok: true, me: this.me };
    } catch (e) { return { ok: false, msg: isDenied(e) ? 'Firebase chưa có quy tắc mới cho đăng nhập Google – vào Quản trị › Kết nối Internet, sao chép lại Quy tắc và dán vào Firebase.' : niceErr(e) }; }
  }
  logout() { const fb = this.fb(); if (fb && this.me && !this.me.local) fb.del(`tses/${fb.uid}`).catch(() => {}); this.me = null; this._k = ''; /* lần sau dùng lại tài khoản ẩn danh của máy */ }
  admin() { if (!this.me || this.me.r !== 'admin') throw new Error('Chỉ tài khoản quản trị (admin) làm được việc này.'); return this.fb(); }

  async list() {
    const fb = this.fb(); if (!fb || !this.me || this.me.local) return [];
    const t = (await fb.get('tch')) || {};
    if (this.me.r === 'admin') { const tc = (await fb.get('tcls').catch(() => null)) || {}, up = {}; for (const [u, p] of Object.entries(t)) { const want = tclsOf(p.cls); if (JSON.stringify(tc[u] || null) !== JSON.stringify(want)) up[`tcls/${u}`] = want; } if (Object.keys(up).length) await fb.patch('', up).catch(() => {}); } // GV cũ: đồng bộ lớp phụ trách sang tcls cho luật
    return Object.entries(t).map(([u, p]) => ({ u, n: p.n, r: p.r, at: p.at, g: p.g || '', cls: clsList(p.cls), lk: !!p.lk })).sort((a, b) => (a.r === b.r ? a.n.localeCompare(b.n, 'vi') : a.r === 'admin' ? -1 : 1));
  }
  async add({ u, n, pw, r, g, cls }) {
    const fb = this.admin(); u = String(u || '').trim().toLowerCase(); n = String(n || '').trim().slice(0, 60); pw = String(pw || ''); g = String(g || '').trim().toLowerCase();
    if (!okU(u)) return { ok: false, msg: 'Tên đăng nhập 3–40 ký tự: chữ thường không dấu, số, dấu chấm.' };
    if (!okMail(g)) return { ok: false, msg: 'Email Google không hợp lệ.' };
    if (!n) return { ok: false, msg: 'Nhập họ tên.' }; if (pw.length < 6 && !(g && !pw)) return { ok: false, msg: g ? 'Mật khẩu cần ít nhất 6 ký tự (hoặc để trống: chỉ đăng nhập bằng Google).' : 'Mật khẩu cần ít nhất 6 ký tự.' };
    if (await fb.get(`tch/${u}`)) return { ok: false, msg: 'Tên đăng nhập đã có người dùng.' };
    try { await fb.patch('', { ...(pw ? { [`tpw/${u}`]: H(u, pw) } : {}), [`tch/${u}`]: { n, r: r === 'admin' ? 'admin' : 'teacher', at: Date.now(), ...(g ? { g } : {}), cls: clsList(cls) }, [`tcls/${u}`]: tclsOf(cls) }); }
    catch (e) { return { ok: false, msg: isDenied(e) ? DENY_ADMIN : niceErr(e) }; }
    await this.log('thêm GV', `${u}${r === 'admin' ? ' (admin)' : ''}`); return { ok: true };
  }
  async update(u, { n, r, pw, g, cls }) {
    const fb = this.admin(); const p = await fb.get(`tch/${u}`); if (!p) return { ok: false, msg: 'Không thấy tài khoản.' };
    if (u === this.me.u && r && r !== 'admin') return { ok: false, msg: 'Không tự bỏ quyền admin của chính mình được.' };
    const up = {};
    if (n) up[`tch/${u}/n`] = String(n).trim().slice(0, 60);
    if (r) up[`tch/${u}/r`] = r === 'admin' ? 'admin' : 'teacher';
    if (cls !== undefined) { up[`tch/${u}/cls`] = clsList(cls); up[`tcls/${u}`] = tclsOf(cls); }
    if (g !== undefined) { g = String(g).trim().toLowerCase(); if (!okMail(g)) return { ok: false, msg: 'Email Google không hợp lệ.' }; up[`tch/${u}/g`] = g || null; }
    if (pw) { if (String(pw).length < 6) return { ok: false, msg: 'Mật khẩu cần ít nhất 6 ký tự.' }; up[`tpw/${u}`] = H(u, String(pw)); }
    if (Object.keys(up).length) try { await fb.patch('', up); } catch (e) { return { ok: false, msg: isDenied(e) ? DENY_ADMIN : niceErr(e) }; }
    await this.log('sửa GV', `${u}${r ? ' → ' + r : ''}`);
    return { ok: true };
  }
  // yêu cầu tham gia từ giáo viên đăng nhập Google lần đầu
  async reqs() { const fb = this.admin(); const t = (await fb.get('treq')) || {}; return Object.entries(t).map(([k, v]) => ({ k, ...v })).sort((a, b) => b.at - a.at); }
  async approve(k, ok) {
    const fb = this.admin(); const q = await fb.get(`treq/${k}`); if (!q) return { ok: false, msg: 'Yêu cầu không còn.' };
    if (!ok) { await fb.del(`treq/${k}`); await this.log('từ chối GV', q.g); return { ok: true }; }
    const all = (await fb.get('tch')) || {}; let u = String(q.g).split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 36); if (u.length < 3) u += '.gv';
    for (let i = 2; all[u]; i++) u = u.replace(/\d*$/, '') + i; // trùng tên đăng nhập thì thêm số
    await fb.patch('', { [`tch/${u}`]: { n: String(q.n || u).slice(0, 60), r: 'teacher', g: String(q.g).toLowerCase(), at: Date.now(), cls: [] }, [`treq/${k}`]: null });
    await this.log('duyệt GV', `${u} (${q.g})`);
    return { ok: true, u };
  }
  // ---- Tổng quan quản trị: đếm từ Firebase (chỉ admin đọc được theo luật), không tải dữ liệu bài làm ----
  async stats() {
    const fb = this.admin(), [tch, sacc, setsBy, asg, treq] = await Promise.all(['tch', 'sacc/main', 'setsBy', 'asg/main', 'treq'].map((k) => fb.get(k, 20000).catch(() => null)));
    const T = Object.values(tch || {}), S = Object.values(sacc || {}), now = Date.now(); let online = 0;
    // đảo chia phòng theo lớp (cloud.js roomKey): chỉ đọc phòng của các lớp đã có HS. shortcut: lớp chưa có tài khoản HS thì không đếm
    const rooms = [...new Set(S.map((x) => 'c' + String(x.c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)))];
    const world = Object.fromEntries(await Promise.all(rooms.map(async (r) => [r, await fb.get(`world/${r}`, 15000).catch(() => null)])));
    for (const room of Object.values(world || {})) for (const isl of Object.values(room || {})) for (const p of Object.values((isl && isl.p) || {})) if (p && now - (+p.t || 0) < 120000) online++; // có mặt trên đảo trong 2 phút
    const cls = new Set(S.map((x) => x.k).filter(Boolean));
    return { teachers: T.filter((x) => x.r !== 'admin').length, admins: T.filter((x) => x.r === 'admin').length, tLocked: T.filter((x) => x.lk).length, students: S.length, sLocked: S.filter((x) => x.lk).length, classes: cls.size, sets: Object.keys(setsBy || {}).length, assigned: Object.values(asg || {}).reduce((n, c) => n + Object.keys(c || {}).length, 0), reqs: Object.keys(treq || {}).length, online };
  }
  async lock(u, on) { // khoá/mở tài khoản giáo viên: luật coi GV bị khoá như không có quyền
    const fb = this.admin(); if (u === this.me.u) return { ok: false, msg: 'Không tự khoá tài khoản đang dùng được.' };
    await fb.put(`tch/${u}/lk`, on ? true : null); await this.log(on ? 'khoá GV' : 'mở khoá GV', u); return { ok: true };
  }
  // ---- danh bạ trường (tìm kiếm, thêm mới, ADMIN nhập hàng loạt từ Excel) ----
  async schools() { const fb = this.fb(); if (!fb || !this.me || this.me.local) return Object.values(this.localSchools || {}); const S = (await fb.get('schools', 20000).catch(() => null)) || {}; return Object.values(S).filter((x) => x && x.n).sort((a, b) => a.n.localeCompare(b.n, 'vi')); }
  async addSchool({ n, q, a }) {
    n = String(n || '').trim().replace(/\s+/g, ' ').slice(0, 100); q = String(q || '').trim().slice(0, 60); a = String(a || '').trim().replace(/\s+/g, ' ').slice(0, 200); if (n.length < 3) return { ok: false, msg: 'Tên trường quá ngắn.' };
    const fb = this.fb(); if (!fb || !this.me || this.me.local) { (this.localSchools = this.localSchools || {})[cid(n)] = { n, q, a }; return { ok: true, local: true }; }
    const k = cid(n); if (await fb.get(`schools/${k}`).catch(() => null)) return { ok: true, exists: true };
    try { await fb.put(`schools/${k}`, { n, ...(q ? { q } : {}), ...(a ? { a } : {}), by: this.me.u, at: Date.now() }); } catch (e) { return { ok: false, msg: isDenied(e) ? 'Firebase từ chối (cần dán luật mới).' : niceErr(e) }; }
    await this.log('thêm trường', `${n}${q ? ' – ' + q : ''}`); return { ok: true };
  }
  async importSchools(rows) { const fb = this.admin(); const up = {}; for (const r of rows || []) { const n = String(r.n || '').trim().replace(/\s+/g, ' ').slice(0, 100); if (n.length >= 3) up[`schools/${cid(n)}`] = { n, ...(r.q ? { q: String(r.q).trim().slice(0, 60) } : {}), ...(r.a ? { a: String(r.a).trim().slice(0, 200) } : {}), by: this.me.u, at: Date.now() }; } if (Object.keys(up).length) await fb.patch('', up); await this.log('nhập DS trường', `${Object.keys(up).length} trường`); return { ok: true, n: Object.keys(up).length }; }
  async editSchool({ n, q, a }) { const fb = this.admin(), k = cid(n), cur = await fb.get(`schools/${k}`); if (!cur) return { ok: false, msg: 'Không thấy trường.' }; await fb.put(`schools/${k}`, { ...cur, q: String(q || '').trim().slice(0, 60), a: String(a || '').trim().replace(/\s+/g, ' ').slice(0, 200) }); await this.log('sửa trường', n); return { ok: true }; }
  async delSchool(n) { const fb = this.admin(); await fb.del(`schools/${cid(n)}`); await this.log('xoá trường', n); return { ok: true }; }
  async students(q) { const fb = this.admin(); const S = (await fb.get('sacc/main', 20000)) || {}; q = String(q || '').toLowerCase(); return Object.entries(S).filter(([u, x]) => !q || (u + ' ' + (x.n || '') + ' ' + (x.c || '')).toLowerCase().includes(q)).slice(0, 200).map(([u, x]) => ({ u, n: x.n, c: x.c, lk: !!x.lk })); }
  async lockStudent(u, on) { const fb = this.admin(); await fb.put(`sacc/main/${u}/lk`, on ? true : null); await this.log(on ? 'khoá HS' : 'mở khoá HS', u); return { ok: true }; }
  // nhật ký: chỉ thêm, không sửa/xoá (luật), chỉ admin đọc
  async log(a, d) { const fb = this.fb(); if (!fb || !this.me || this.me.local) return; await fb.put(`log/${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`, { a: String(a).slice(0, 40), d: String(d || '').slice(0, 200), by: this.me.u, t: { '.sv': 'timestamp' } }).catch(() => {}); }
  async logs() { const fb = this.admin(); const L = (await fb.get('log', 20000)) || {}; return Object.values(L).sort((a, b) => b.t - a.t).slice(0, 200); }
  async remove(u) {
    const fb = this.admin(); if (u === this.me.u) return { ok: false, msg: 'Không tự xoá tài khoản đang dùng được.' };
    await fb.patch('', { [`tch/${u}`]: null, [`tpw/${u}`]: null }); await this.log('xoá GV', u); return { ok: true };
  }
  async changePw(old, next) {
    const fb = this.fb(); if (!fb || !this.me || this.me.local) return { ok: false, msg: 'Chưa đăng nhập tài khoản giáo viên.' };
    if (String(next || '').length < 6) return { ok: false, msg: 'Mật khẩu mới cần ít nhất 6 ký tự.' };
    const u = this.me.u;
    try { await fb.put(`tses/${fb.uid}`, { u, k: H(u, String(old || '')), t: { '.sv': 'timestamp' } }); } catch (e) { return { ok: false, msg: isDenied(e) ? 'Mật khẩu hiện tại không đúng.' : niceErr(e) }; }
    await fb.put(`tpw/${u}`, H(u, String(next)));
    await fb.put(`tses/${fb.uid}`, { u, k: H(u, String(next)), t: { '.sv': 'timestamp' } });
    this.remember(u, String(next), this.me); return { ok: true };
  }
  // đề đã xuất bản → lên Firebase để học sinh ở nhà cũng ôn được; huỷ xuất bản/xoá → gỡ xuống
  // lấy bài HS làm ở nhà (res/main/{u}) mới hơn mốc 'since' của từng em; trả về danh sách bản ghi kết quả
  async pullRes(users, since = {}) {
    const fb = this.fb(); if (!fb || !this.me || this.me.local) return { ok: false, rows: [], since };
    // theo mốc 'at' (giờ máy chủ), lấy cả mốc cũ: bài trùng mã bị addResult bỏ – không lọt bài cùng mili-giây
    const rows = [], next = { ...since }, q = (t) => `?orderBy=%22at%22&startAt=${t}&limitToFirst=300`;
    for (const u of users) {
      if (!/^[a-z0-9_.-]{1,60}$/.test(u)) continue;
      const t0 = +since[u] || 0;
      try {
        const R = (await fb.get(`res/main/${u}${q(t0)}`, 15000)) || {};
        for (const v of Object.values(R)) { try { rows.push({ ...JSON.parse(v.j), u }); } catch {} if (+v.at > (+next[u] || 0)) next[u] = +v.at; }
      } catch (e) { if (e.status === 401 || e.status === 403) continue; return { ok: false, rows, since: next, msg: e.message }; } // em chưa có tài khoản trên mạng: bỏ qua
    }
    return { ok: true, rows, since: next };
  }
  // dọn bài ở nhà quá 1 năm (luật chỉ cho GV lớp đó xoá bài cũ hơn 365 ngày) – giữ Firebase gói miễn phí gọn
  async cleanRes(users) {
    const fb = this.fb(); if (!fb || !this.me || this.me.local) return 0;
    const cut = Date.now() - 366 * 864e5; let n = 0;
    for (const u of users) {
      if (!/^[a-z0-9_.-]{1,60}$/.test(u)) continue;
      try { const R = (await fb.get(`res/main/${u}?orderBy=%22at%22&endAt=${cut}&limitToFirst=200`, 15000)) || {}; for (const k of Object.keys(R)) { await fb.del(`res/main/${u}/${k}`, 8000); n++; } } catch {}
    }
    return n;
  }
  myCls() { return [...new Set(((this.me && this.me.cls) || []).map(cid).filter(Boolean))]; }
  asgCls(set) { const mine = this.myCls(), want = Array.isArray(set.cls) && set.cls.length ? set.cls.map(cid) : mine; return [...new Set(want)].filter((c) => c && (this.me.r === 'admin' || mine.includes(c))); } // lớp GV chọn trong đề (đề không chọn lớp = mọi lớp mình phụ trách, giống mạng LAN), chỉ lớp đang phụ trách
  async publish(set, mediaDir) {
    const fb = this.fb(); if (!fb) return { ok: false, msg: 'Máy này chưa cài kết nối Internet (Cài đặt › Thi đấu qua Internet).' };
    if (!this.me || this.me.local || this.me.offline) return { ok: false, msg: 'Thầy cô đang đăng nhập không có Internet – đăng nhập lại khi có mạng, đề sẽ tự lên.' };
    if (!set || !set.id) return { ok: false };
    const key = String(set.id).replace(/[.#$\[\]/]/g, '_');
    if (!set.published || set.exam && !set.practice || !((set.qs && set.qs.length) || (set.kind === 'lesson' && set.slides && set.slides.length || (set.kind === 'office' && ((set.office || []).length || (set.officeCustom || []).length)) || (set.kind === 'notice' && !!set.notice)))) { for (const c of this.myCls()) await fb.del(`asg/main/${c}/${key}`).catch(() => {}); await fb.del(`sets/${key}`).then(() => fb.del(`setsBy/${key}`)).catch(() => {}); return { ok: false, msg: set.published && set.exam && !set.practice ? 'Bài kiểm tra chỉ làm ở lớp – muốn học sinh làm ở nhà thì bật thêm “Ôn luyện”.' : '' }; } // đề hoặc bài giảng
    const up = (this.T.cfg.smediaUp = this.T.cfg.smediaUp || {});
    for (const f of new Set(JSON.stringify(set).match(MEDIA_RE) || [])) {
      if (up[f]) continue; const p = path.join(mediaDir, f); if (!fs.existsSync(p) || fs.statSync(p).size > 600 * 1024) continue;
      await fb.put(`smedia/${f.replace('.', '_')}`, fs.readFileSync(p).toString('base64'), 60000); up[f] = 1;
    }
    this.T.saveCfg();
    await fb.put(`setsBy/${key}`, this.me.u);
    await fb.put(`sets/${key}`, JSON.stringify({ ...set, by: this.me.u, byName: this.me.n }), 60000);
    await (set.shared ? fb.put(`setsPub/${key}`, true) : fb.del(`setsPub/${key}`)).catch(() => {}); // kho chung hoặc riêng tư
    const cls = this.asgCls(set); for (const c of cls) await fb.put(`asg/main/${c}/${key}`, true); for (const c of this.myCls()) if (!this.asgCls(set).includes(c)) await fb.del(`asg/main/${c}/${key}`).catch(() => {}); // bỏ chọn lớp = thu hồi await this.log('giao bài', `${set.title || key} → ${this.asgCls(set).join(', ')}`); // shortcut: giao cho mọi lớp GV phụ trách (set.cls nếu có); chưa có UI chọn lớp
    return cls.length ? { ok: true, cls } : { ok: false, msg: 'Thầy cô chưa được giao lớp nào trên mạng – nhờ quản trị viên ghi “Lớp phụ trách”, rồi đăng nhập lại.' };
  }
  // cài đặt chung cả trường (chủ đề theo mùa…): ai cũng đọc, admin mới ghi
  async getCfg() { const fb = this.fb(); if (!fb) return null; try { return await fb.get('cfg'); } catch { return null; } }
  async setCfg(patch) { const fb = this.admin(); await fb.patch('cfg', patch); return fb.get('cfg'); }
}

// Luật Firebase cho phần trên (gộp vào RULES trong cloud.js)
const WHO = "root.child('tses/' + auth.uid + '/u').val()";
// có phiên GV rồi mới ghép đường dẫn: 'tch/' + null làm lỗi cả biểu thức (kể cả vế || phía sau) → HS bị chặn đọc hồ sơ của mình
const HAS_T = "root.child('tses/' + auth.uid + '/u').isString()";
const IS_T = `auth != null && ${HAS_T} && root.child('tch/' + ${WHO}).exists() && !root.child('tch/' + ${WHO} + '/lk').exists()`; // bị khoá = mất quyền GV
const IS_A = `auth != null && ${HAS_T} && root.child('tch/' + ${WHO} + '/r').val() === 'admin' && !root.child('tch/' + ${WHO} + '/lk').exists()`;
// HS đang có phiên hợp lệ đúng trường $sid và đúng tên $u
const SELF = "auth != null && root.child('sses/' + auth.uid + '/u').val() === $u && root.child('sses/' + auth.uid + '/sid').val() === $sid && !root.child('sacc/' + $sid + '/' + $u + '/lk').exists()"; // HS bị khoá mất quyền ngay cả phiên cũ
const SU = "auth != null && root.child('sses/' + auth.uid + '/u').isString() && root.child('sses/' + auth.uid + '/sid').isString()", SS = "root.child('sses/' + auth.uid + '/sid').val()", SN = "root.child('sses/' + auth.uid + '/u').val()";
// Chủ hệ thống: owner = { uid, u } chỉ tạo được trong Firebase Console (luật chặn mọi ghi từ app) → không ai tự nhận làm ADMIN đầu tiên
const OWNER = "auth != null && root.child('owner/uid').val() === auth.uid";
const MAINU = "root.child('owner/u').val()";
const BOOT = `${OWNER} && $u === ${MAINU}`; // chủ hệ thống (đúng UID) luôn tạo lại được tài khoản ADMIN chính + mật khẩu
// GV phụ trách lớp c: tcls/{GV}/{classId} do ADMIN ghi (đồng bộ từ "Lớp phụ trách"); kiểm isString trước khi ghép đường dẫn
// shortcut: mỗi dự án Firebase một trường ('main'); tcls chưa có trường riêng → GV chỉ có quyền trong trường main, khi nhiều trường thì thêm tcls/{GV}/{sid}/{classId}
const TC = (c) => `${IS_T} && $sid === 'main' && root.child('tcls/' + ${WHO} + '/' + ${c}).exists()`;
const KOF = (node) => `${node}.child('k').isString()`;
const MYSTU = (node) => `(${IS_A}) || (${KOF(node)} && ${TC(node + ".child('k').val()")})`; // HS (node sacc) thuộc lớp mình phụ trách
const SACC = "root.child('sacc/' + $sid + '/' + $u)";
const TEACHER_RULES = {
  owner: { '.read': 'auth != null', '.write': false },
  tch: { '.read': 'auth != null', $u: { '.write': `(${BOOT}) || ((${IS_A}) && $u !== ${MAINU} && ((!data.exists() || data.child('r').val() !== 'admin') && (!newData.exists() || newData.child('r').val() !== 'admin') || ${OWNER}))` } }, // chỉ chủ hệ thống cấp/sửa/xoá ADMIN; không ai đụng ADMIN chính
  tpw: { $u: { '.write': `(${BOOT}) || ((${IS_A}) && $u !== ${MAINU} && (root.child('tch/' + $u + '/r').val() !== 'admin' || ${OWNER})) || (${IS_T} && ${WHO} === $u)` } },
  tcls: { $t: { '.read': `(${IS_A}) || (${IS_T} && ${WHO} === $t)`, '.write': IS_A } },
  tses: { $uid: { '.read': 'auth != null && auth.uid === $uid', '.write': "auth != null && auth.uid === $uid && (!newData.exists() || (newData.child('u').isString() && ((newData.child('k').isString() && newData.child('k').val() === root.child('tpw/' + newData.child('u').val()).val()) || (auth.token.email_verified === true && newData.child('g').isString() && newData.child('g').val() === auth.token.email && root.child('tch/' + newData.child('u').val() + '/g').val() === auth.token.email))))" } }, // khoá k phải là chuỗi: GV chỉ dùng Google (không có tpw) không bị giả phiên bằng k rỗng
  cfg: { '.read': 'auth != null', '.write': IS_A },
  // danh bạ trường: mọi GV thêm được trường mới (không sửa/xoá trường đã có), ADMIN sửa/xoá
  schools: { '.read': 'auth != null', $k: { '.write': `(${IS_A}) || (${IS_T} && !data.exists())`, '.validate': "!newData.exists() || (newData.child('n').isString() && newData.child('n').val().length >= 3 && newData.child('n').val().length <= 100 && (!newData.child('q').exists() || (newData.child('q').isString() && newData.child('q').val().length <= 60)) && (!newData.child('a').exists() || (newData.child('a').isString() && newData.child('a').val().length <= 200)))" } },
  // yêu cầu tham gia: mỗi tài khoản Google chỉ ghi được yêu cầu của chính mình, đúng email đã xác minh
  treq: { '.read': IS_A, $uid: { '.write': `(${IS_A}) || (auth != null && auth.uid === $uid && (!newData.exists() || (auth.token.email_verified == true && newData.child('g').val() === auth.token.email)))` } },
  // ---- phiên học sinh do luật xác minh; GV chỉ làm việc với HS thuộc lớp mình phụ trách ----
  spw: { $sid: { $u: { '.write': MYSTU(SACC), '.validate': '!newData.exists() || (newData.isString() && newData.val().length === 64)' } } }, // đặt lại mật khẩu: chỉ HS lớp mình (tạo sacc trước, spw sau)
  sses: { $uid: { '.read': 'auth != null && auth.uid === $uid', '.write': `auth != null && auth.uid === $uid && (!newData.exists() || (newData.child('k').isString() && newData.child('k').val() === root.child('spw/' + newData.child('sid').val() + '/' + newData.child('u').val()).val() && !root.child('sacc/' + newData.child('sid').val() + '/' + newData.child('u').val() + '/lk').exists()))` } },
  log: { '.read': IS_A, $id: { '.write': `(${IS_T}) && !data.exists()`, '.validate': `newData.child('by').val() === ${WHO} && newData.child('a').isString() && newData.child('a').val().length <= 40 && newData.child('t').isNumber()` } }, // nhật ký chỉ thêm
  sacc: { $sid: { '.read': IS_A, $u: { '.read': `(${SELF}) || ${MYSTU('data')}`, '.write': `(${IS_A}) || ((!data.exists() || (${KOF('data')} && ${TC("data.child('k').val()")})) && (!newData.exists() || (${KOF('newData')} && ${TC("newData.child('k').val()")})))` } } },
  // res/{sid}/{u}/{id}: bài HS làm ở NHÀ (không gặp máy GV qua LAN) – chỉ thêm, không sửa/xoá; GV lớp mình đọc rồi chấm lại trên máy GV
  res: { $sid: { $u: { '.read': `(${SELF}) || ${MYSTU(SACC)}`, '.indexOn': ['at'], $id: { '.write': `((${SELF}) && !data.exists()) || (${MYSTU(SACC)} && !newData.exists() && data.child('at').val() < now - 31536000000)`, '.validate': "newData.child('s').isNumber() && newData.child('s').val() >= 0 && newData.child('s').val() <= 1000 && newData.child('at').val() === now && newData.child('j').isString() && newData.child('j').val().length < 40000 && $id.length <= 64" } } } },
  prog: { $sid: { $u: { '.read': `(${SELF}) || ${MYSTU(SACC)}`, '.write': SELF, '.validate': "!newData.exists() || (newData.child('p').isString() && newData.child('p').val().length < 70000)" } } }, // tiến độ TỰ LUYỆN do máy HS ghi – không phải điểm chính thức
  // đề: riêng tư mặc định; setsPub/{id} = chia sẻ cho mọi GV (kho chung); setsBy/{id} = chủ đề
  setsBy: { '.read': 'auth != null', $id: { '.write': `(${IS_A}) || (${IS_T} && (!data.exists() || data.val() === ${WHO}) && (!newData.exists() || newData.val() === ${WHO}))` } },
  setsPub: { '.read': 'auth != null', $id: { '.write': `(${IS_A}) || (${IS_T} && root.child('setsBy/' + $id).val() === ${WHO})` } },
  // asg/{sid}/{classId}/{setId}: giao cho đúng lớp; GV chỉ giao/xem lớp mình phụ trách
  asg: { $sid: { '.read': IS_A, $c: { '.read': `(${IS_A}) || (${TC('$c')}) || (${SU} && root.child('sacc/' + ${SS} + '/' + ${SN} + '/k').val() === $c && ${SS} === $sid)`, $id: { '.write': `(${IS_A}) || (${TC('$c')} && root.child('setsBy/' + $id).val() === ${WHO})` } } } },
  sets: { $id: { '.read': `(${IS_A}) || (${IS_T} && (root.child('setsBy/' + $id).val() === ${WHO} || root.child('setsPub/' + $id).exists())) || (${SU} && root.child('sacc/' + ${SS} + '/' + ${SN} + '/k').isString() && root.child('asg/' + ${SS} + '/' + root.child('sacc/' + ${SS} + '/' + ${SN} + '/k').val() + '/' + $id).exists())`, '.write': `(${IS_A}) || (${IS_T} && root.child('setsBy/' + $id).val() === ${WHO})`, '.validate': '!newData.exists() || (newData.isString() && newData.val().length < 400000)' } },
  smedia: { '.read': 'auth != null', $f: { '.write': IS_T, '.validate': '!newData.exists() || (newData.isString() && newData.val().length < 900000)' } },
};

// máy học sinh: lấy đề đã xuất bản trên Firebase (khi không có máy giáo viên trong mạng LAN)
async function cloudSets(conf, store, dir, cls) {
  const c = conf.get(); if (!c) return [];
  const fb = new Fb(c, store), mdir = path.join(dir, 'media-cache'), cacheF = path.join(dir, `cloud-sets-${cid(cls) || '_'}.json`);
  try {
    const ck = cid(cls); if (!ck) throw new Error('no class'); // chưa đăng nhập HS online: dùng bản đã lưu
    const out = [];
    const ids = Object.keys((await fb.get(`asg/main/${ck}`, 20000)) || {});
    const vals = await Promise.all(ids.map((id) => fb.get(`sets/${id}`, 20000).catch(() => null))); // song song: 20 đề không phải chờ 20 lượt
    for (const v of vals) { try { const s = v && JSON.parse(v); if (s && s.id && Array.isArray(s.qs)) out.push(s); } catch {} }
    cloudSets.err = ids.length ? '' : 'Lớp ' + cls + ' chưa được giao đề nào trên mạng';
    fs.mkdirSync(mdir, { recursive: true });
    for (const f of new Set(JSON.stringify(out).match(MEDIA_RE) || [])) {
      const p = path.join(mdir, f); if (fs.existsSync(p)) continue;
      const b = await fb.get(`smedia/${f.replace('.', '_')}`, 30000).catch(() => null); if (b) fs.writeFileSync(p, Buffer.from(b, 'base64'));
    }
    fs.writeFileSync(cacheF, JSON.stringify(out)); return out;
  } catch (e) {
    cloudSets.err = e.message === 'no class' ? 'Chưa đăng nhập tài khoản học sinh' : e.status === 401 || e.status === 403 ? 'Máy chưa mở được phiên trên mạng cho tài khoản này – thầy cô kiểm tra đã “Đưa tài khoản lên mạng” và dán Quy tắc mới chưa' : 'Không tải được đề trên mạng (' + (e.message || 'mất mạng') + ')';
    try { return JSON.parse(fs.readFileSync(cacheF, 'utf8')); } catch { return []; }
  }
}

module.exports = { Teachers, TEACHER_RULES, H, cloudSets };
