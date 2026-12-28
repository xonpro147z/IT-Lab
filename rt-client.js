// Kết nối thời gian thực của máy học sinh, chạy ở tiến trình chính: một kết nối cho mọi trò, giữ nguyên khi trang được tải lại, mã phiên không lộ ra trang web.
const crypto = require('crypto');
const ws = require('./ws');
const { performance } = require('perf_hooks');
const now = () => performance.timeOrigin + performance.now();
// st: off (không có máy thầy cô), wait (đang kết nối), ok, slow, again (đang kết nối lại), lost (mất kết nối quá 30 giây, vẫn thử tiếp), dup (tài khoản vào ở máy khác)
class RtClient {
  // target() → { host, port } hoặc null; login() → lấy phiên mới; headers() → tiêu đề xác thực; on(msg): chuyển cho trang
  constructor({ target, login, headers, on }) { Object.assign(this, { target, login, headers, on }); this.want = false; this.c = null; this.st = 'off'; this.try = 0; this.wait = new Map(); this.i = 0; this.rtts = []; this.off = 0; this.ctl = null; this.wel = null; this.lostAt = 0; this.n = { again: 0, dc: 0 }; this.jit = 0; }
  set(st) { if (st === this.st) return; this.st = st; this.on({ t: 'net', ...this.status() }); }
  status() { return { mn: now(), st: this.st, rtt: Math.round(this.rtt || 0), jit: Math.round(this.jit), off: this.off, ctl: this.st === 'off' ? null : this.ctl, again: this.n.again, up: !!this.c }; }
  open() { clearTimeout(this.awayT); if (this.want && this.c) { this.on({ t: 'net', ...this.status() }); if (this.wel) this.on(this.wel); return this.status(); } if (!this.want) { this.want = true; this.try = 0; this.lostAt = 0; this.st = 'wait'; this.go(); } return this.status(); }
  // trang vừa đóng hoặc tải lại: chờ 15 giây rồi mới rời phòng, để bấm tải lại không mất chỗ
  away() { clearTimeout(this.awayT); this.awayT = setTimeout(() => this.close(), 15000); }
  close() { clearTimeout(this.awayT); this.want = false; clearTimeout(this.reT); clearInterval(this.beatT); this.fail('Đã rời.'); const c = this.c; this.c = null; this.wel = null; this.ctl = null; if (c) { c.onclose = () => {}; if (c.open) c.close(1000); } this.set('off'); }
  async go() {
    if (!this.want || this.c || this.busy) return; const T = this.target(); if (!T) { if (!this.lostAt || Date.now() - this.lostAt > 30000) { this.set('off'); } return this.again(2000); } this.busy = true;
    let c = null; try { const at = () => ws.connect({ host: T.host, port: T.port, path: '/rt?v=1', headers: this.headers() }); try { c = await at(); } catch (e) { if (e.status !== 401 || !(await this.login())) throw e; c = await at(); } } catch (e) { this.err = String(e.message || e); } this.busy = false;
    if (!this.want) { if (c) c.close(); return; } if (!c) { if (this.err === 'HTTP 404' || this.err === 'HTTP 401') this.set('off'); /* máy thầy cô bản cũ, hoặc chưa đăng nhập */ else if (this.lostAt && Date.now() - this.lostAt > 30000) this.set('lost'); else if (this.st === 'off') this.set('wait'); return this.again(); }
    if (this.lostAt) this.n.again++; this.c = c; this.try = 0; this.lostAt = 0; this.seen = now(); this.rtts = []; this.best = []; this.pend = 0; c.onmessage = (x) => this.recv(c, x); c.onclose = (code) => this.down(c, code); this.set('ok');
    for (let k = 0; k < 5; k++) setTimeout(() => this.ping(), k * 120); clearInterval(this.beatT); this.beatT = setInterval(() => { const quiet = now() - this.seen; if (quiet > 7000) return c.done(1006); if (this.pend && now() - this.pend > 1500) this.set('slow'); this.ping(); }, 1500);
  }
  ping() { if (!this.c) return; if (!this.pend) this.pend = now(); this.c.send(JSON.stringify({ t: 'p', c: now() })); }
  // chờ tăng dần, cộng phần ngẫu nhiên để 48 máy không cùng gõ cửa một lúc khi máy thầy cô mở lại
  again(ms) { clearTimeout(this.reT); if (!this.want) return; const d = ms || Math.min(3000, 300 * 2 ** this.try++) * (0.6 + Math.random() * 0.8); this.reT = setTimeout(() => this.go(), d); }
  down(c, code) { if (this.c !== c) return; this.c = null; clearInterval(this.beatT); this.fail('Mất kết nối.'); this.n.dc++; if (!this.want) return; if (this.dup) { this.dup = false; this.want = false; return this.set('dup'); } this.lostAt = Date.now(); this.set('again'); this.again(); }
  fail(msg) { for (const w of this.wait.values()) { clearTimeout(w.t); w.ok({ ok: false, net: true, msg }); } this.wait.clear(); }
  recv(c, x) {
    if (this.c !== c) return; this.seen = now(); let d; try { d = JSON.parse(x); } catch { return; }
    if (d.t === 'p') { const t = now(), r = Math.max(0, t - d.c); this.pend = 0; if (this.rtt) this.jit += (Math.abs(r - this.rtts[this.rtts.length - 1] || 0) - this.jit) * 0.2; this.rtts.push(r); if (this.rtts.length > 9) this.rtts.shift(); this.rtt = [...this.rtts].sort((a, b) => a - b)[this.rtts.length >> 1]; this.best.push([r, d.n - (d.c + t) / 2]); if (this.best.length > 20) this.best.shift(); this.off = this.best.reduce((a, b) => (b[0] < a[0] ? b : a))[1]; const st = this.rtt > 150 ? 'slow' : 'ok'; if (st !== this.st) this.set(st); else if (Date.now() - (this.told || 0) > 2500) { this.told = Date.now(); this.on({ t: 'net', ...this.status() }); } return; }
    if (d.t === 'r') { const w = this.wait.get(d.i); if (w) { this.wait.delete(d.i); clearTimeout(w.t); w.ok(d); } return; }
    if (d.t === 'bye') { if (d.why === 'dup') this.dup = true; this.on(d); return; } if (d.t === 'wel') { d.re = !!this.wel; d.same = !!this.wel && this.wel.boot === d.boot; this.wel = d; this.ctl = d.ctl; } if (d.t === 'ctl') this.ctl = d.ctl; this.on(d);
  }
  cmd(a, d) { return new Promise((ok) => { if (!this.c) return ok({ ok: false, net: true, msg: 'Chưa nối được máy thầy cô.' }); const i = ++this.i, t = setTimeout(() => { this.wait.delete(i); ok({ ok: false, net: true, msg: 'Mạng chậm quá, em thử lại nhé.' }); }, 6000); this.wait.set(i, { ok, t }); this.c.send(JSON.stringify({ ...d, t: 'c', a, i })); }); }
  // gửi điều khiển: máy đang nghẽn thì bỏ, lệnh sau đã đủ mới
  put(d) { if (this.c && this.c.waiting < 16384 && d && (d.t === 'i' || d.t === 'b' || d.t === 'h')) this.c.send(JSON.stringify(d)); }
}
// nối với StudentClient của lan.js
function rtOf(student, on) {
  const guest = { g: crypto.randomBytes(12).toString('base64url') }; const C = new RtClient({ on, target: () => (student.teacher && Date.now() - student.teacher.at < 20000 ? student.teacher : null), headers: () => (student.tok ? { 'x-thl-tok': student.tok } : { 'x-thl-guest': Buffer.from(JSON.stringify(guest)).toString('base64url') }), login: async () => { if (!student.cred) return false; const cr = student.cred, l = await student.request0('POST', '/api/login', cr).catch(() => null); if (!l || !l.tok || student.cred !== cr) return false; student.tok = l.tok; return true; } });
  C.who = (n, c) => { guest.n = String(n || '').slice(0, 50); guest.c = String(c || '').slice(0, 12); }; return C;
}
module.exports = { RtClient, rtOf, now };
