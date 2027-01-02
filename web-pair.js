// Ghép điện thoại, máy tính bảng của thầy cô với app giáo viên. Mã 6 số hiện trên máy chính, thầy cô bấm Cho phép trên máy chính thì thiết bị mới dùng được.
// Thiết bị đã ghép chỉ gọi được các việc trong ALLOW, với đúng quyền của tài khoản đang mở trên máy chính. Máy chính đăng xuất là mọi thiết bị mất quyền.
const crypto = require('crypto'); const LIFE = 5 * 3600e3, CODE = 3 * 60e3;
// việc điều hành lớp. Không có: mật khẩu, tài khoản, xoá kết quả, mở tệp hay hộp thoại trên máy chính, cấu hình mạng
const any = () => true, ops = (...L) => (a) => L.includes(a && a.op);
const ALLOW = { 'ic3:t:hasPassword': any, 'ic3:t:acct:status': any, 'ic3:t:info': any, 'ic3:t:results': any, 'ic3:t:lib': any, 'ic3:t:live': any, 'ic3:t:rt': any, 'ic3:t:arena': any, 'ic3:t:help': any, 'ic3:t:sky': any, 'ic3:t:aud': any, 'ic3:t:film': any, 'ic3:t:acc:list': any, 'ic3:t:match': ops('list', 'get'), 'ic3:t:eco': ops('list', 'grant', 'undo', 'approve') };
const strip = (ch, r) => (ch === 'ic3:t:acc:list' && r && r.list ? { school: r.school, list: r.list.map(({ pw, h, dob, ...a }) => a) } : r); // mật khẩu, ngày sinh học sinh không rời máy chính
class Pair {
  // rpc(ch, args): gọi đúng hàm của app giáo viên · on(): thầy cô đã đăng nhập trên máy chính chưa · media: đường dẫn ảnh đề trên máy chính, đổi thành /media/
  constructor({ rpc, on = () => true, media = '', event = () => {}, rate = () => true, secure = () => false }) { Object.assign(this, { rpc, on, media, event, rate, secure, S: new Map(), W: new Map(), ev: new Set(), c: null }); this.t = setInterval(() => { for (const r of this.ev) r.write(': \n\n'); }, 20000); this.t.unref?.(); }
  code() { this.c = { c: String(crypto.randomInt(0, 1e6)).padStart(6, '0'), until: Date.now() + CODE, bad: 0 }; this.event(); return this.info(); }
  info() { const t = Date.now(); if (this.c && this.c.until < t) this.c = null; for (const [k, s] of this.S) if (s.exp < t) this.S.delete(k); for (const [k, w] of this.W) if (w.at < t - CODE) this.W.delete(k); return { code: this.c && this.c.c, until: this.c && this.c.until, wait: [...this.W].filter(([, w]) => !w.st).map(([id, w]) => ({ id, name: w.name, ip: w.ip })), dev: [...this.S.values()].map((s) => ({ id: s.id, name: s.name, ip: s.ip, at: s.at, seen: s.seen, exp: s.exp })) }; }
  answer(id, ok) { const w = this.W.get(id); if (w) w.st = ok ? 'ok' : 'no'; this.event(); return this.info(); }
  revoke(id) { for (const [k, s] of this.S) if (!id || s.id === id) { this.S.delete(k); for (const r of this.ev) if (r.sid === s.id) r.end(); } if (!id) this.W.clear(); this.event(); return this.info(); }
  tok(q) { return (/(?:^|;\s*)itgv=([\w-]{30,60})/.exec(q.headers.cookie || '') || [])[1]; }
  ses(q) { const s = this.S.get(this.tok(q)); if (!s || s.exp < Date.now()) return null; if (!this.on()) { this.revoke(); return null; } s.seen = Date.now(); return s; }
  cookieOk(q) { return !!this.ses(q); }
  push(type, data) { if (!this.ev.size) return; if (!this.on()) return void this.revoke(); const T = Date.now(); for (const r of this.ev) if (r.exp < T) r.end(); const s = `data: ${this.fix(JSON.stringify({ type, data }))}\n\n`; for (const r of this.ev) if (r.exp >= T) r.write(s); }
  fix(s) { return this.media ? s.split(JSON.stringify(this.media).slice(1, -1)).join('/media/') : s; }
  handle(q, s, u, { json, body, ip }) {
    const op = u.p.slice(7); if (op !== 'ev' && q.method !== 'POST') return json(405, { ok: false });
    if (op === 'pair') return body(500, (d) => {
      if (!this.rate('p' + ip, 6)) return json(200, { ok: false, msg: 'Thử quá nhiều lần. Chờ một phút.' }); if (!this.on()) return json(200, { ok: false, msg: 'Đăng nhập IT Island Giáo viên trên máy chính trước.' });
      this.info(); if (!this.c || String(d && d.code).replace(/\D/g, '') !== this.c.c) { if (this.c && ++this.c.bad >= 10) this.c = null; /* dò mã: bỏ mã này */ return json(200, { ok: false, msg: 'Mã không đúng hoặc đã hết hạn. Lấy mã mới trên máy chính.' }); }
      this.c = null; const id = crypto.randomBytes(8).toString('hex'), key = crypto.randomBytes(16).toString('hex'); this.W.set(id, { key, name: String((d && d.name) || 'Thiết bị').replace(/[<>&"]/g, '').slice(0, 40), ip, at: Date.now(), st: '' }); this.event(); json(200, { ok: true, id, key });
    });
    if (op === 'wait') return body(500, (d) => {
      const w = this.W.get(d && d.id); if (!w || w.key !== d.key) return json(200, { st: 'no' }); if (w.st !== 'ok') { if (w.st) this.W.delete(d.id); return json(200, { st: w.st || 'wait' }); }
      this.W.delete(d.id); const t = crypto.randomBytes(30).toString('base64url'), n = Date.now(); this.S.set(t, { id: crypto.randomBytes(6).toString('hex'), name: w.name, ip, at: n, seen: n, exp: n + LIFE }); this.event(); s.setHeader('Set-Cookie', `itgv=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${LIFE / 1000}${this.secure() ? '; Secure' : ''}`); json(200, { st: 'ok' });
    });
    const me = this.ses(q); if (!me) return json(401, { ok: false, auth: true, msg: 'Thiết bị chưa ghép nối hoặc đã hết hạn.' });
    if (op === 'me') return json(200, { ok: true, name: me.name, exp: me.exp }); if (op === 'bye') { this.revoke(me.id); return json(200, { ok: true }); }
    if (op === 'ev') { s.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); s.write('retry: 3000\n\n'); s.sid = me.id; s.exp = me.exp; this.ev.add(s); s.on('close', () => this.ev.delete(s)); return; }
    if (op === 'rpc') return body(2e5, async (d) => { const f = d && Object.hasOwn(ALLOW, d.ch) && ALLOW[d.ch], a = d && Array.isArray(d.a) ? d.a : []; if (!f || !f(a[0])) return json(200, { err: 'Việc này làm trên máy chính của thầy cô.' }); try { const r = strip(d.ch, await this.rpc(d.ch, a)), b = Buffer.from(this.fix(JSON.stringify({ r: r === undefined ? null : r }))); s.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); s.end(b); } catch (e) { json(200, { err: String(e.message || e) }); } });
    json(404, { ok: false });
  }
}
module.exports = { Pair, ALLOW };
