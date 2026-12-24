// IT Island – Thi đấu qua Internet bằng Firebase Realtime Database (gói Spark miễn phí).
// Không dùng SDK: gọi REST API + luồng sự kiện (text/event-stream) từ tiến trình chính của Electron.
// Máy giáo viên vẫn là "trọng tài": chấm điểm, tính giờ. Firebase chỉ chuyển tin giữa các máy.
//
// Cấu trúc dữ liệu:
//   arena/{mã}/owner              uid của máy giáo viên
//   arena/{mã}/down/pub/{khoá}    trạng thái chung (chuỗi JSON) – học sinh đọc
//   arena/{mã}/down/me/{uid}      trạng thái riêng của từng học sinh (chuỗi JSON)
//   arena/{mã}/media/{tệp}        ảnh của câu hỏi (base64) – học sinh tải một lần khi vào phòng
//   arena/{mã}/up/join/{uid}      học sinh xin vào phòng
//   arena/{mã}/up/hb/{uid}        "em vẫn đang ở đây" (5 giây/lần)
//   arena/{mã}/up/ans/{câu}/{uid} câu trả lời (mỗi câu chỉ ghi được một lần)
const fs = require('fs');
const path = require('path');

const ID_URL = process.env.THL_FB_AUTH || 'https://identitytoolkit.googleapis.com';
const TOK_URL = process.env.THL_FB_TOKEN || 'https://securetoken.googleapis.com';
const ALLOW_HTTP = !!process.env.THL_FB_AUTH; // chỉ dùng khi chạy thử với máy chủ giả lập
const MEDIA_RE = /[a-f0-9]{16}\.(?:png|jpg|gif|webp)/g;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- cấu hình ----------
function parseConfig(text) {
  text = String(text || '').trim();
  let c = null;
  if (/^THL1\./.test(text)) { try { const o = JSON.parse(Buffer.from(text.slice(5), 'base64url').toString('utf8')); c = { apiKey: o.k, databaseURL: o.u, world: o.w !== 0, googleId: o.g, googleSecret: o.gs }; } catch {} }
  else {
    try { const o = JSON.parse(text); c = { apiKey: o.apiKey, databaseURL: o.databaseURL, world: o.world !== false, googleId: o.googleId, googleSecret: o.googleSecret }; } catch {
      const g = (k) => (text.match(new RegExp(k + '\\s*[:=]\\s*["\'`]([^"\'`]+)["\'`]')) || [])[1];
      c = { apiKey: g('apiKey'), databaseURL: g('databaseURL') };
    }
  }
  if (!c || !c.apiKey) throw new Error('Không thấy "apiKey" trong đoạn cấu hình.');
  if (!c.databaseURL) throw new Error('Không thấy "databaseURL". Hãy tạo Realtime Database trước rồi sao chép lại đoạn cấu hình.');
  c.apiKey = String(c.apiKey).trim(); c.databaseURL = String(c.databaseURL).trim().replace(/\/+$/, '');
  if (!/^[\w-]{20,60}$/.test(c.apiKey)) throw new Error('apiKey không hợp lệ.');
  const okUrl = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/i.test(c.databaseURL) || (ALLOW_HTTP && /^http:\/\/127\.0\.0\.1:\d+$/.test(c.databaseURL));
  if (!okUrl) throw new Error('databaseURL phải có dạng https://…firebaseio.com hoặc https://…firebasedatabase.app');
  if (!c.googleId || !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(String(c.googleId).trim())) { delete c.googleId; delete c.googleSecret; } // đăng nhập Google: OAuth client loại Desktop
  return c;
}
const shareCode = (c) => 'THL1.' + Buffer.from(JSON.stringify({ k: c.apiKey, u: c.databaseURL, w: c.world === false ? 0 : 1, ...(c.googleId ? { g: c.googleId, gs: c.googleSecret || '' } : {}) })).toString('base64url');

class CloudConfig {
  constructor(dir, bundled) { this.file = path.join(dir, 'cloud.json'); this.bundled = bundled; }
  get() {
    for (const [f, src] of [[this.file, 'user'], [this.bundled, 'bundle']]) {
      try { const c = parseConfig(fs.readFileSync(f, 'utf8')); return { ...c, src }; } catch {}
    }
    return null;
  }
  set(text) { const c = parseConfig(text); fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, JSON.stringify(c, null, 2)); return c; }
  clear() { try { fs.unlinkSync(this.file); } catch {} }
  info() { const c = this.get(); return c ? { on: true, src: c.src, host: c.databaseURL.replace(/^https?:\/\//, ''), share: shareCode(c), world: c.world !== false, google: !!c.googleId, googleId: c.googleId || '' } : { on: false }; }
  setGoogle(id, secret) { const c = this.get(); if (!c) throw new Error('Hãy cài kết nối Firebase trước.'); delete c.src; c.googleId = String(id || '').trim(); c.googleSecret = String(secret || '').trim(); const n = parseConfig(JSON.stringify(c)); if (id && !n.googleId) throw new Error('Client ID phải có dạng …apps.googleusercontent.com'); fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, JSON.stringify(n, null, 2)); return this.info(); }
  setWorld(on) { const c = this.get(); if (!c || c.src !== 'user') return this.info(); c.world = !!on; delete c.src; fs.writeFileSync(this.file, JSON.stringify(c, null, 2)); return this.info(); }
}

// ---------- lời báo lỗi dễ hiểu ----------
function niceErr(e) {
  const m = String((e && e.message) || e);
  if (/ADMIN_ONLY_OPERATION|OPERATION_NOT_ALLOWED/.test(m)) return 'Chưa bật đăng nhập "Ẩn danh" (Anonymous) trong Firebase Authentication.';
  if (/API_KEY_INVALID|API key not valid|INVALID_API_KEY/i.test(m)) return 'apiKey không đúng.';
  if (/Permission denied|permission_denied|401/i.test(m)) return 'Firebase từ chối truy cập – kiểm tra lại Quy tắc (Rules) của Realtime Database.';
  if (/404/.test(m)) return 'Không tìm thấy Realtime Database – kiểm tra databaseURL.';
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|aborted|timeout/i.test(m)) return 'Máy không vào được Internet hoặc mạng quá chậm.';
  return m.slice(0, 160);
}

// ---------- Firebase REST ----------
// Mỗi máy chỉ tạo tài khoản ẩn danh MỘT lần rồi dùng lại (Firebase giới hạn 100 tài khoản mới/giờ cho mỗi địa chỉ IP –
// cả trường thường dùng chung một IP).
class Fb {
  constructor(cfg, store) {
    this.cfg = cfg; this.store = store; this.tok = null; this.exp = 0; this.refresh = null; this.uid = null;
    if (store) try { const o = JSON.parse(fs.readFileSync(store, 'utf8')); if (o.k === cfg.apiKey && o.u === cfg.databaseURL) { this.refresh = o.r; this.uid = o.id; } } catch {}
  }
  save() { if (!this.store || !this.refresh) return; try { fs.mkdirSync(path.dirname(this.store), { recursive: true }); fs.writeFileSync(this.store, JSON.stringify({ k: this.cfg.apiKey, u: this.cfg.databaseURL, r: this.refresh, id: this.uid })); } catch {} }
  signIn() { // nhiều lệnh cùng lúc dùng chung một lần xin phiên
    if (this.tok && Date.now() < this.exp - 60000) return Promise.resolve(this.uid);
    return this._si || (this._si = this._signIn().finally(() => { this._si = null; }));
  }
  async _signIn() {
    const k = encodeURIComponent(this.cfg.apiKey);
    let r, j;
    if (this.refresh) {
      r = await fetch(`${TOK_URL}/v1/token?key=${k}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(this.refresh), signal: AbortSignal.timeout(10000) });
      j = await r.json().catch(() => ({}));
      if (r.ok) { this.tok = j.id_token; this.refresh = j.refresh_token; this.uid = j.user_id; this.exp = Date.now() + (+j.expires_in || 3600) * 1000; this.save(); return this.uid; }
      this.refresh = null;
    }
    r = await fetch(`${ID_URL}/v1/accounts:signUp?key=${k}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }), signal: AbortSignal.timeout(10000) });
    j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || 'Đăng nhập Firebase lỗi ' + r.status);
    this.tok = j.idToken; this.refresh = j.refreshToken; this.uid = j.localId; this.exp = Date.now() + (+j.expiresIn || 3600) * 1000; this.save();
    return this.uid;
  }
  url(p) { const [a, q] = String(p).split('?'); return `${this.cfg.databaseURL}/${a}.json?${q ? q + '&' : ''}auth=${encodeURIComponent(this.tok)}`; } // p có thể kèm truy vấn: 'res/main/u?orderBy=…'
  async req(method, p, body, timeout = 8000, retry = true) {
    await this.signIn();
    const r = await fetch(this.url(p), { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeout) });
    const t = await r.text();
    if (r.status === 401 && retry && /expired|invalid|auth/i.test(t) && !/Permission denied/i.test(t)) { this.tok = null; return this.req(method, p, body, timeout, false); }
    if (!r.ok) { const e = new Error(`${r.status} ${(t.match(/"error"\s*:\s*"([^"]+)"/) || [])[1] || t.slice(0, 100)}`); e.status = r.status; throw e; }
    return t ? JSON.parse(t) : null;
  }
  get(p, t) { return this.req('GET', p, undefined, t); }
  async shallow(p) { await this.signIn(); const r = await fetch(`${this.url(p)}&shallow=true`, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw Object.assign(new Error(String(r.status)), { status: r.status }); return r.json(); }
  put(p, v, t) { return this.req('PUT', p, v, t); }
  patch(p, v, t) { return this.req('PATCH', p, v, t); }
  del(p, t) { return this.req('DELETE', p, undefined, t); }

  // Luồng sự kiện: nhận toàn bộ dữ liệu ở lần đầu, sau đó chỉ nhận phần thay đổi.
  stream(p, onData, onState = () => {}) {
    const S = { closed: false, ctl: null, tree: null, alive: false, lastAt: 0 };
    const run = async () => {
      let wait = 800;
      while (!S.closed) {
        try {
          await this.signIn();
          S.ctl = new AbortController();
          const r = await fetch(this.url(p), { headers: { Accept: 'text/event-stream' }, signal: S.ctl.signal, redirect: 'follow' });
          if (!r.ok) { const t = await r.text().catch(() => ''); throw Object.assign(new Error(`${r.status} ${t.slice(0, 100)}`), { status: r.status }); }
          S.alive = true; S.lastAt = Date.now(); onState('open'); wait = 800;
          const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
          const dog = setInterval(() => { if (Date.now() - S.lastAt > 75000) S.ctl.abort(); }, 5000);
          try {
            for (;;) {
              const { value, done } = await rd.read(); if (done) break;
              S.lastAt = Date.now();
              buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
              let i;
              while ((i = buf.indexOf('\n\n')) >= 0) {
                const blk = buf.slice(0, i); buf = buf.slice(i + 2);
                const ev = (blk.match(/^event:\s*(.*)$/m) || [])[1], data = blk.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n');
                if (ev === 'put' || ev === 'patch') { const d = JSON.parse(data); S.tree = applyTree(S.tree, d.path, d.data, ev === 'patch'); onData(S.tree, d); }
                else if (ev === 'auth_revoked') { this.tok = null; S.ctl.abort(); }
                else if (ev === 'cancel') { onState('cancel', data); S.ctl.abort(); }
              }
            }
          } finally { clearInterval(dog); }
        } catch (e) {
          if (S.closed) break;
          S.err = e; if (e.status === 401) this.tok = null;
        }
        S.alive = false; if (S.closed) break;
        onState('down', S.err); await sleep(wait); wait = Math.min(wait * 2, 8000);
      }
    };
    run();
    return { get alive() { return S.alive; }, get lastAt() { return S.lastAt; }, get tree() { return S.tree; }, close() { S.closed = true; try { S.ctl && S.ctl.abort(); } catch {} } };
  }
}
function applyTree(root, p, data, patch) {
  const segs = String(p || '/').split('/').filter(Boolean);
  const set = (node, ks, v) => {
    if (!ks.length) return v;
    const o = node && typeof node === 'object' ? { ...node } : {};
    const r = set(o[ks[0]], ks.slice(1), v);
    if (r === null || r === undefined || (typeof r === 'object' && !Object.keys(r).length)) delete o[ks[0]]; else o[ks[0]] = r;
    return o;
  };
  if (!patch) return set(root, segs, data) ?? null;
  let t = root;
  for (const [k, v] of Object.entries(data || {})) t = set(t, segs.concat(k.split('/').filter(Boolean)), v);
  return t ?? null;
}

// ======================= MÁY GIÁO VIÊN =======================
class CloudTeacher {
  constructor(conf, teacher) {
    this.conf = conf; this.T = teacher; this.store = path.join(path.dirname(conf.file), 'cloud-auth.json'); this.st = { on: false };
    teacher.cloudStatus = () => this.status();
  }
  status() { return { ...this.st, players: this.uidPid ? new Set(this.uidPid.values()).size : 0 }; }
  setSt(s) { this.st = { ...this.st, ...s }; const A = this.T.arena; if (A) this.T.onEvent('arena', this.T.arenaTeacherState()); }
  async start() {
    this.stop(false);
    const cfg = this.conf.get(), A = this.T.arena;
    if (!cfg || !A) { this.st = { on: false }; return; }
    const code = A.code, fb = new Fb(cfg, this.store);
    Object.assign(this, { fb, code, uidPid: new Map(), errs: new Map(), joinSeen: new Map(), hbSeen: new Map(), done: new Set(), last: {}, busy: false, run: true });
    this.st = { on: true, ok: false, msg: 'Đang nối Firebase…' };
    try {
      await fb.signIn();
      await fb.put(`arena/${code}/owner`, fb.uid);
      await this.uploadMedia(A.qs);
      if (!this.run || this.code !== code) return;
      this.up = fb.stream(`arena/${code}/up`, (tree) => this.onUp(tree), (s, e) => this.setSt(s === 'open' ? { ok: true, msg: '' } : { ok: false, msg: 'Mất kết nối Internet, đang thử lại… ' + (e ? '(' + niceErr(e) + ')' : '') }));
      this.timer = setInterval(() => this.sync(), 400);
      this.setSt({ ok: true, msg: '' }); this.sync();
    } catch (e) { this.setSt({ ok: false, msg: niceErr(e) }); this.retry = setTimeout(() => this.run && this.T.arena && this.T.arena.code === code && this.start(), 8000); }
  }
  async uploadMedia(qs) {
    const names = [...new Set((JSON.stringify(qs).match(MEDIA_RE) || []))];
    let total = 0; const out = {};
    for (const n of names) {
      const f = path.join(this.T.mediaDir, n); if (!fs.existsSync(f)) continue;
      const sz = fs.statSync(f).size; if (sz > 600 * 1024 || total + sz > 6 * 1024 * 1024) continue;
      total += sz; out[n.replace('.', '_')] = fs.readFileSync(f).toString('base64');
    }
    if (Object.keys(out).length) await this.fb.put(`arena/${this.code}/media`, out, 60000);
  }
  onUp(tree) {
    const A = this.T.arena; if (!A || A.code !== this.code || !tree) return;
    for (const [uid, v] of Object.entries(tree.join || {})) {
      if (!v || this.joinSeen.get(uid) === v.d) continue;
      this.joinSeen.set(uid, v.d);
      let d; try { d = JSON.parse(v.d); } catch { continue; }
      const r = this.T.arenaJoin({ code: A.code, name: d.name, class: d.class, look: d.look }, 'internet');
      if (r.ok) { this.uidPid.set(uid, r.pid); this.errs.delete(uid); } else this.errs.set(uid, r.msg);
    }
    for (const [uid, t] of Object.entries(tree.hb || {})) {
      if (this.hbSeen.get(uid) === t) continue; this.hbSeen.set(uid, t);
      const p = A.players.get(this.uidPid.get(uid)); if (p) p.seen = Date.now();
    }
    for (const [qi, m] of Object.entries(tree.ans || {})) for (const [uid, v] of Object.entries(m || {})) {
      const k = qi + '/' + uid; if (this.done.has(k)) continue; this.done.add(k);
      const pid = this.uidPid.get(uid); if (!pid) continue;
      let ans; try { ans = JSON.parse(v.a); } catch { continue; }
      this.T.arenaAnswer({ code: A.code, pid, qi: +qi, ans });
    }
    this.sync();
  }
  async sync() {
    const A = this.T.arena; if (!this.run || !A || A.code !== this.code || this.busy) return;
    const pub = this.T.arenaPub(null), patch = {};
    const keys = new Set([...Object.keys(pub), ...Object.keys(this.last).filter((k) => k.startsWith('pub/')).map((k) => k.slice(4))]);
    for (const k of keys) {
      if (k === 'startIn' || k === 'timeLeft' || k === 'ok') continue;
      const s = pub[k] === undefined ? null : JSON.stringify(pub[k]);
      if (this.last['pub/' + k] !== s) patch['pub/' + k] = s;
    }
    if (Object.keys(patch).length) { patch['pub/startIn'] = String(pub.startIn); patch['pub/timeLeft'] = String(pub.timeLeft); }
    for (const uid of new Set([...this.uidPid.keys(), ...this.errs.keys()])) {
      const p = A.players.get(this.uidPid.get(uid));
      const me = p ? this.T.arenaMe(p) : this.errs.has(uid) ? { err: this.errs.get(uid) } : { kicked: true };
      const s = JSON.stringify(me); if (this.last['me/' + uid] !== s) patch['me/' + uid] = s;
    }
    if (!Object.keys(patch).length) return;
    this.busy = true;
    try { await this.fb.patch(`arena/${this.code}/down`, patch); Object.assign(this.last, patch); if (!this.st.ok && this.up && this.up.alive) this.setSt({ ok: true, msg: '' }); }
    catch (e) { if (this.st.ok) this.setSt({ ok: false, msg: 'Không gửi được lên Firebase: ' + niceErr(e) }); }
    finally { this.busy = false; }
  }
  stop(remove = true) {
    this.run = false; clearInterval(this.timer); clearTimeout(this.retry);
    if (this.up) this.up.close(); this.up = null;
    if (remove && this.fb && this.code) this.fb.del(`arena/${this.code}`).catch(() => {});
    this.st = { on: false };
  }
}

// ======================= MÁY HỌC SINH =======================
class CloudStudent {
  constructor(conf, dir) { this.conf = conf; this.dir = dir; this.s = null; this.store = path.join(dir, 'cloud-auth.json'); }
  close() {
    const s = this.s; this.s = null; if (!s) return;
    clearInterval(s.hb); if (s.stream) s.stream.close();
  }
  async join(d) {
    const cfg = this.conf.get(); if (!cfg) return { ok: false, nocfg: true, msg: 'Máy này chưa cài kết nối Internet.' };
    const code = String(d.code || '').trim(), body = { d: JSON.stringify({ name: d.name, class: d.class, look: d.look || {} }) };
    // đổi trang phục khi đang ở trong phòng: chỉ cần gửi lại
    if (this.s && this.s.code === code && this.s.me) { this.s.fb.put(`arena/${code}/up/join/${this.s.uid}`, body).catch(() => {}); return { ok: true, pid: this.s.me.pid, code, title: this.s.title, base: this.s.base }; }
    this.close();
    const fb = new Fb(cfg, this.store);
    try {
      const uid = await fb.signIn();
      const phase = await fb.get(`arena/${code}/down/pub/phase`);
      if (phase === null) return { ok: false, msg: 'Không tìm thấy phòng ' + code + ' trên Internet. Kiểm tra lại mã phòng.' };
      const s = this.s = { fb, uid, code, recvAt: Date.now(), title: '', me: null, base: '' };
      await fb.put(`arena/${code}/up/join/${uid}`, body);
      let gotTree = false;
      s.stream = fb.stream(`arena/${code}/down`, (tree, ev) => {
        if (tree && tree.pub && (ev.path === '/' || ev.path.startsWith('/pub') || (ev.data && typeof ev.data === 'object' && Object.keys(ev.data).some((k) => k.startsWith('pub'))))) s.recvAt = Date.now();
        if (tree) gotTree = true; else if (gotTree) s.closed = true;
      });
      const t0 = Date.now(); let me = null;
      while (Date.now() - t0 < 12000) {
        const v = s.stream.tree && s.stream.tree.me && s.stream.tree.me[uid];
        if (v) { me = JSON.parse(v); break; }
        await sleep(150); if (this.s !== s) return { ok: false, msg: 'Đã huỷ.' };
      }
      if (!me) { this.close(); return { ok: false, net: true, msg: 'Máy giáo viên chưa phản hồi. Thầy cô cần mở phòng trên máy có Internet.' }; }
      if (me.err || me.kicked) { this.close(); return { ok: false, msg: me.err || 'Em không vào được phòng này.' }; }
      s.me = me; s.title = JSON.parse((s.stream.tree.pub || {}).title || '""');
      s.base = await this.fetchMedia(fb, code).catch(() => '');
      s.hb = setInterval(() => fb.put(`arena/${code}/up/hb/${uid}`, Date.now()).catch(() => {}), 5000);
      return { ok: true, pid: me.pid, code, title: s.title, base: s.base, via: 'internet' };
    } catch (e) { this.close(); return { ok: false, net: true, msg: niceErr(e) }; }
  }
  async fetchMedia(fb, code) {
    const m = await fb.get(`arena/${code}/media`, 60000); if (!m) return '';
    const dir = path.join(this.dir, 'arena-media'); fs.mkdirSync(dir, { recursive: true });
    for (const [k, b64] of Object.entries(m)) { const n = k.replace('_', '.'); if (/^[a-f0-9]{16}\.(png|jpg|gif|webp)$/.test(n)) fs.writeFileSync(path.join(dir, n), Buffer.from(b64, 'base64')); }
    return require('url').pathToFileURL(dir).href + '/';
  }
  state(code) {
    const s = this.s;
    if (!s || s.code !== String(code)) return { ok: false, closed: true, msg: 'Phòng đã đóng.' };
    if (s.closed) { this.close(); return { ok: false, closed: true, msg: 'Thầy cô đã đóng phòng.' }; }
    const tree = s.stream.tree;
    if (!s.stream.alive && Date.now() - s.stream.lastAt > 4000) return { ok: false, net: true, msg: 'Mất kết nối Internet…' };
    if (!tree || !tree.pub) return { ok: false, net: true, msg: 'Đang tải…' };
    const meRaw = tree.me && tree.me[s.uid]; const me = meRaw ? JSON.parse(meRaw) : null;
    if (!me || me.kicked || me.err) { this.close(); return { ok: false, kicked: true, msg: me && me.err ? me.err : 'Em không còn trong phòng.' }; }
    s.me = me;
    const st = { ok: true, base: s.base, via: 'internet' };
    for (const [k, v] of Object.entries(tree.pub)) { try { st[k] = JSON.parse(v); } catch {} }
    const el = Date.now() - s.recvAt;
    st.startIn = Math.max(0, (+st.startIn || 0) - el); st.timeLeft = Math.max(0, (+st.timeLeft || 0) - el);
    // câu hỏi được gửi xuống ngay khi đến giờ; nếu chưa tới thì vẫn đếm ngược
    if (st.phase === 'question' && st.startIn > 0) delete st.q;
    for (const k of ['players', 'top']) if (Array.isArray(st[k])) st[k] = st[k].map((x) => ({ ...x, me: x.pid === me.pid }));
    st.me = me;
    return st;
  }
  async answer(d) {
    const s = this.s; if (!s || s.code !== String(d.code)) return { ok: false, msg: 'Phòng đã đóng.' };
    try { await s.fb.put(`arena/${s.code}/up/ans/${+d.qi}/${s.uid}`, { a: JSON.stringify(d.ans === undefined ? null : d.ans) }, 6000); return { ok: true }; }
    catch (e) { if (e.status === 401) return { ok: true, dup: true }; return { ok: false, net: true, msg: 'Mất kết nối, đang thử lại…' }; }
  }
}

// ======================= IT ISLAND QUA INTERNET =======================
// Mỗi lớp chia thành nhiều "đảo" nhỏ (tối đa 12 bạn) để tiết kiệm dung lượng miễn phí của Firebase.
//   world/{lớp}/{đảo}/p/{uid}       { s: trạng thái (chuỗi JSON), l: bộ đồ (chuỗi JSON), t: giờ máy chủ }
//   world/{lớp}/{đảo}/ev/{uid}/{id} { s: sự kiện (đập tay, quà), from: uid }
const SHARD_MAX = 12;
class CloudWorld {
  constructor(conf, dir) { this.conf = conf; this.store = path.join(dir, 'cloud-auth.json'); this.s = null; this.joining = null; }
  roomKey(c) { return 'c' + String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); }
  enabled() { const c = this.conf.get(); return !!(c && c.world !== false); }
  async join(room, minShard = 1) {
    const cfg = this.conf.get(); const fb = new Fb(cfg, this.store); await fb.signIn();
    const base = `world/${room}`;
    const shards = Object.keys((await fb.shallow(base).catch(() => null)) || {}).map((k) => +k.slice(1)).filter((n) => n > 0).sort((a, b) => a - b);
    let shard = 0;
    for (const n of shards) {
      if (n < minShard) continue;
      const p = (await fb.get(`${base}/s${n}/p`).catch(() => null)) || {};
      const ts = Object.values(p).map((x) => (x && x.t) || 0), top = Math.max(0, ...ts);
      const fresh = Object.entries(p).filter(([uid, x]) => uid === fb.uid || (x && x.t > top - 30000)).length;
      if (Object.keys(p).includes(fb.uid) || fresh < SHARD_MAX) { shard = n; break; }
    }
    if (!shard) shard = Math.max(minShard, (shards[shards.length - 1] || 0) + 1);
    const path0 = `${base}/s${shard}`, s = { fb, room, shard, path0, uid: fb.uid, lastS: '', lastAt: 0, lastL: '', done: new Set(), joinedAt: Date.now(), checked: 0 };
    s.stream = fb.stream(path0, () => {});
    return s;
  }
  async sync(d) {
    if (!this.enabled()) return { ok: false, via: 'off' };
    const room = this.roomKey(d.c);
    try {
      if (!this.s || this.s.room !== room) { if (this.s) this.leave(); this.joining = this.joining || this.join(room); this.s = await this.joining; this.joining = null; }
      const s = this.s, fb = s.fb, now = Date.now();
      // gửi trạng thái của mình: chỉ khi thay đổi (≥ 0,8 giây) hoặc 6 giây một lần
      const st = JSON.stringify({ n: d.n, st: d.st });
      const moved = st !== s.lastS;
      if ((moved && now - s.lastAt > 800) || now - s.lastAt > 6000) {
        const body = { s: st, t: { '.sv': 'timestamp' } };
        if (!s.sentJ) { body.j = { '.sv': 'timestamp' }; s.sentJ = true; }
        if (d.L) { const l = JSON.stringify(d.L); if (l !== s.lastL) { body.l = l; s.lastL = l; } }
        s.lastS = st; s.lastAt = now; s.pending = fb.patch(`${s.path0}/p/${s.uid}`, body).catch(() => { s.lastAt = 0; });
      }
      for (const ev of Array.isArray(d.ev) ? d.ev.slice(0, 5) : []) {
        if (!ev || typeof ev.to !== 'string' || !/^[\w-]{3,128}$/.test(ev.to)) continue;
        fb.put(`${s.path0}/ev/${ev.to}/${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, { from: s.uid, s: JSON.stringify({ type: String(ev.type).slice(0, 12), data: ev.data, n: d.n }) }).catch(() => {});
      }
      const tree = s.stream.tree || {}, P = tree.p || {};
      if (!s.stream.alive && now - s.stream.lastAt > 8000) return { ok: false, via: 'internet' };
      const top = Math.max(0, ...Object.values(P).map((x) => (x && x.t) || 0));
      // nhiều bạn vào cùng lúc có thể làm đảo quá 12 người: bạn vào sau chuyển sang đảo kế tiếp
      if (now - s.joinedAt > 2500 && now - s.checked > 4000 && P[s.uid]) {
        s.checked = now;
        const fresh = Object.entries(P).filter(([, x]) => x && x.t > top - 30000).sort((a, b) => (a[1].j || a[1].t) - (b[1].j || b[1].t) || (a[0] < b[0] ? -1 : 1));
        if (fresh.findIndex(([uid]) => uid === s.uid) >= SHARD_MAX) { const min = s.shard + 1; this.leave(); this.s = await this.join(room, min); return { ok: true, via: 'internet', players: [], ev: [], island: this.s.shard }; }
      }
      const players = [];
      for (const [uid, x] of Object.entries(P)) {
        if (uid === s.uid || !x || !x.s) continue;
        if (x.t < top - 60000) { fb.del(`${s.path0}/p/${uid}`).catch(() => {}); continue; } // dọn bạn đã thoát lâu
        if (x.t < top - 20000) continue;
        let o, L; try { o = JSON.parse(x.s); L = x.l ? JSON.parse(x.l) : null; } catch { continue; }
        const lv = x.l ? x.l.length + ':' + (x.l.charCodeAt(x.l.length >> 1) || 0) : 0;
        players.push({ id: uid, n: String(o.n || '').slice(0, 50), st: o.st, lv, L: d.known && d.known[uid] === lv ? undefined : L });
      }
      const ev = [];
      for (const [id, x] of Object.entries((tree.ev || {})[s.uid] || {})) {
        if (s.done.has(id)) continue; s.done.add(id);
        try { const o = JSON.parse(x.s); ev.push({ from: x.from, n: o.n, type: o.type, data: o.data }); } catch {}
        fb.del(`${s.path0}/ev/${s.uid}/${id}`).catch(() => {});
      }
      return { ok: true, via: 'internet', players, ev, island: s.shard };
    } catch (e) { this.joining = null; this.leave(); return { ok: false, via: 'internet', msg: niceErr(e) }; }
  }
  leave() { const s = this.s; this.s = null; if (!s) return; s.left = true; s.stream.close(); Promise.resolve(s.pending).finally(() => s.fb.del(`${s.path0}/p/${s.uid}`).catch(() => {})); }
}

// Kiểm tra cấu hình: đăng nhập ẩn danh + thử ghi/đọc/xoá một phòng nháp
async function testConfig(cfg, store) {
  const fb = new Fb(cfg, store), code = 'test' + Math.floor(Math.random() * 1e6);
  try {
    await fb.signIn();
    await fb.put(`arena/${code}/owner`, fb.uid);
    await fb.patch(`arena/${code}/down`, { 'pub/phase': '"test"' });
    const v = await fb.get(`arena/${code}/down/pub/phase`);
    await fb.del(`arena/${code}`);
    if (v !== '"test"') throw new Error('Đọc lại dữ liệu không khớp.');
    return { ok: true };
  } catch (e) { return { ok: false, msg: niceErr(e) }; }
}

const RULES = {
  rules: {
    world: {
      $room: {
        '.read': 'auth != null',
        $shard: {
          p: { $uid: {
            '.write': 'auth != null && (auth.uid === $uid || (!newData.exists() && data.child(\'t\').val() < now - 60000))',
            '.validate': '!newData.exists() || (newData.child(\'s\').isString() && newData.child(\'s\').val().length < 1500 && (!newData.child(\'l\').exists() || newData.child(\'l\').val().length < 2000))',
          } },
          ev: { $to: { $id: {
            '.write': 'auth != null && ((!data.exists() && newData.child(\'from\').val() === auth.uid && newData.child(\'s\').val().length < 600) || (auth.uid === $to && !newData.exists()))',
          } } },
        },
      },
    },
    // tài khoản học sinh (chỉ có mã băm mật khẩu) và tiến độ để chơi tiếp ở nhà
    // tiến độ học sinh đăng nhập bằng Google: chỉ chính em đọc / ghi
    gprof: { $uid: { '.read': 'auth != null && auth.uid === $uid', '.write': 'auth != null && auth.uid === $uid', '.validate': 'newData.child(\'p\').isString() && newData.child(\'p\').val().length < 70000' } },
    arena: {
      $code: {
        '.write': "auth != null && data.child('owner').val() === auth.uid",
        owner: { '.write': 'auth != null && !data.exists() && newData.val() === auth.uid' },
        down: { '.read': 'auth != null' },
        media: { '.read': 'auth != null' },
        up: {
          '.read': "auth != null && root.child('arena/' + $code + '/owner').val() === auth.uid",
          join: { $uid: { '.write': 'auth != null && auth.uid === $uid && newData.child(\'d\').isString() && newData.child(\'d\').val().length < 4000' } },
          hb: { $uid: { '.write': 'auth != null && auth.uid === $uid && newData.isNumber()' } },
          ans: { $qi: { $uid: { '.write': 'auth != null && auth.uid === $uid && !data.exists() && newData.child(\'a\').isString() && newData.child(\'a\').val().length < 4000' } } },
        },
      },
    },
  },
};

module.exports = { CloudConfig, CloudTeacher, CloudStudent, CloudWorld, Fb, parseConfig, shareCode, testConfig, niceErr, applyTree, RULES };
