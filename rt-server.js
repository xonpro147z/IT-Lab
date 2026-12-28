// Máy chủ thời gian thực trên máy giáo viên: phiên, phòng, trận, lời mời, quyền của thầy cô, số đo.
// Dùng chung cổng HTTP của lan.js (nâng cấp lên WebSocket ở /rt) nên phòng máy không phải mở thêm cổng nào.
// Mọi quyết định (điểm, thắng thua, đội, vị trí bóng) nằm ở đây; máy học sinh chỉ gửi ý định.
const crypto = require('crypto');
const { performance } = require('perf_hooks');
const ws = require('./ws');
const { GAMES, Ball, D, STEP } = require('./rt-match'), { Houses } = require('./rt-home');

const V = 1, GRACE = 30000, BEAT = 12000, INV_LIFE = 30000, INV_COOL = 10000, INV_NO = 60000, BLOCK = 600000, SOC_COOL = 10000;
const SOFT = 32 * 1024, HARD = 1024 * 1024; // hàng chờ của một máy yếu: quá SOFT thì bỏ ảnh chụp cũ, quá HARD thì ngắt để máy nối lại
const now = () => performance.timeOrigin + performance.now(); // đồng hồ không nhảy khi ai đó chỉnh giờ máy
const cut = (s, n) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, n), rid = (n = 6) => crypto.randomBytes(n).toString('base64url');
const SOC = ['hello', 'photo', 'dance', 'sit', 'go', 'up']; // chào, chụp chung, nhảy cùng, ngồi cùng, rủ tới một chỗ, lên cấp
const okLook = (L) => L && typeof L === 'object' && !Array.isArray(L) && JSON.stringify(L).length < 2000;

class RealtimeServer {
  // auth(req) trả { u, name, cls, k, guest } hoặc null. cfg: nơi lưu quyền lớp (teacher.cfg), save(): ghi lại
  constructor({ auth, cfg = {}, save = () => {}, onEvent = () => {}, clean = (_u, L) => L, home, rnd = Math.random }) {
    Object.assign(this, { auth, cfg, save, onEvent, clean, rnd }); this.salt = rid(12); this.boot = rid(6); this.ses = new Map(); this.rooms = new Map(); this.balls = new Map(); this.inv = new Map(); this.cool = new Map(); this.timer = null; this.acc = 0; this.n = 0; this.houses = new Houses(this, home);
    this.m = { in: 0, out: 0, inB: 0, outB: 0, snap: 0, drop: 0, bad: 0, tick: [], lag: [], back: [], conn: 0, dup: 0, t0: now() };
  }
  pid(u) { return crypto.createHash('sha1').update(this.salt + u).digest('base64url').slice(0, 10); } // mã công khai của học sinh: không lộ tên đăng nhập cho bạn cùng lớp

  // ---------- kết nối ----------
  upgrade(req, sock, head) {
    if (!/^\/rt(\?|$)/.test(req.url || '')) return ws.refuse(sock, 404, 'Not Found'); const a = this.auth(req); if (!a) return ws.refuse(sock, 401, 'Unauthorized'); if (this.ses.size >= 200 && !this.ses.has(a.u)) return ws.refuse(sock, 503, 'Full');
    const c = ws.upgrade(req, sock, head, 8192); if (!c) return; this.start(); let s = this.ses.get(a.u); const t = now();
    if (s && s.c) { this.m.dup++; const old = s.c; s.c = null; old.onclose = () => {}; old.send(JSON.stringify({ t: 'bye', why: 'dup' })); old.close(4001); } // một tài khoản một kết nối: máy vào sau được giữ
    if (!s || s.k !== a.k) { if (s) this.drop(s); s = { u: a.u, p: this.pid(a.u), block: new Map(), room: null, watch: null, field: -1, L: null, w: '' }; this.ses.set(a.u, s); } else if (s.dc) this.m.back.push(t - s.dc) > 200 && this.m.back.shift(); const homeBack = this.houses.M.has(s.p);
    Object.assign(s, { n: cut(a.name, 50), cls: a.cls, k: a.k, guest: !!a.guest, c, dc: 0, at: t, tok: 120, tokAt: t, cmd: 10, bad: 0, q: 0 }); this.m.conn++;
    c.onmessage = (x) => { if (s.c === c) this.recv(s, x); }; c.onclose = () => { this.m.inB += c.in; this.m.outB += c.out; c.in = c.out = 0; if (s.c === c) this.lost(s); };
    this.send(s, { t: 'wel', v: V, boot: this.boot, p: s.p, n: s.n, now: t, ctl: this.ctl(s.k), games: Object.fromEntries(Object.entries(GAMES).map(([k, g]) => [k, { n: g.name, max: g.max, min: g.min, bots: !!g.bots }])) });
    const R = s.room && this.rooms.get(s.room); if (R) { const x = R.seats.find((q) => q.p === s.p); if (x) { x.on = true; x.dc = 0; if (R.M) R.M.back(R.seats.indexOf(x)); this.state(R); } else s.room = null; } if (homeBack) this.houses.back(s); this.roster(s.k); this.list(s.k, s); if (this.arOk(s)) this.send(s, { t: 'ar', ...this.ar });
  }
  lost(s) { s.c = null; s.dc = now(); s.field = -1; this.houses.lost(s); const R = s.room && this.rooms.get(s.room), i = R ? R.seats.findIndex((q) => q.p === s.p) : -1; if (i >= 0) { if (R.M) R.M.hold.delete(s.p); R.seats[i].on = false; R.seats[i].dc = s.dc; if (R.M) R.M.gone(i); this.state(R); } if (s.watch) this.unwatch(s); for (const b of this.balls.values()) b.P.delete(s.p); this.roster(s.k); }
  drop(s) { this.houses.lost(s); if (s.watch) this.unwatch(s); if (s.room) this.leave(s, true); for (const [id, v] of this.inv) if (v.a === s || v.b === s) this.inv.delete(id); if (this.ses.get(s.u) === s) this.ses.delete(s.u); }
  send(s, o) { if (!s.c) return; this.m.out++; if (s.c.waiting > HARD) { this.m.drop++; return s.c.done(1013); } s.c.send(typeof o === 'string' ? o : JSON.stringify(o)); }
  // cùng một nội dung cho nhiều máy: dựng khung một lần. snap: ảnh chụp, máy nào đang nghẽn thì bỏ vì ảnh sau sẽ thay
  cast(list, o, snap) { const f = ws.frame(1, Buffer.from(JSON.stringify(o))); for (const s of list) { if (!s.c) continue; if (s.c.waiting > (snap ? SOFT : HARD)) { this.m.drop++; if (!snap) s.c.done(1013); continue; } this.m.out++; if (snap) this.m.snap++; s.c.sendFrame(f); } }
  inClass(k) { return [...this.ses.values()].filter((s) => s.k === k && s.c); }
  by(k, p) { for (const s of this.ses.values()) if (s.p === p && s.k === k) return s; return null; }

  clock() { return now(); }
  tell(u, o) { const s = this.ses.get(u); if (s && s.c) this.send(s, o); } // tin riêng cho một em (số dư): không bao giờ phát cho cả lớp

  // ---------- nhận lệnh ----------
  recv(s, x) {
    const t = now(); this.m.in++; s.at = t; const el = (t - s.tokAt) / 1000; s.tok = Math.min(120, s.tok + el * 60); s.cmd = Math.min(10, s.cmd + el * 4); s.tokAt = t; if (s.tok < 1) { if (++s.bad > 400) s.c.close(1008); this.m.bad++; return; } s.tok--;
    let d; try { d = JSON.parse(x); } catch { d = null; } if (!d || typeof d !== 'object' || typeof d.t !== 'string') { this.m.bad++; if (++s.bad > 20) s.c.close(1008); return; }
    if (d.t === 'p') return this.send(s, { t: 'p', c: d.c, n: now() });
    if (d.t === 'i') { const R = s.room && this.rooms.get(s.room); if (!R || !R.M || R.ph !== 'play' || R.pause) return; const i = R.seats.findIndex((q) => q.p === s.p); if (i >= 0 && !R.M.input(i, d) && R.g !== 'ball') this.m.bad++; return; }
    if (d.t === 'b') { const b = s.field >= 0 && this.ball(s.k, s.field); if (b && !this.ctl(s.k).study) b.pos(s.p, d.x, d.z, t); return; }
    if (d.t === 'h') return this.houses.pos(s, d);
    if (d.t !== 'c' || typeof d.a !== 'string') { this.m.bad++; return; }
    if (d.a === 'hclose' || d.a === 'hleave') s.cmd++; /* rời nhà luôn được, không để nhà mở treo vì bấm nhanh */
    if (s.cmd < 1) return this.send(s, { t: 'r', i: d.i, ok: false, msg: 'Em bấm nhanh quá, chờ một chút nhé.' }); s.cmd--; const hm = Object.hasOwn(this.houses.cmd, d.a), f = hm ? this.houses.cmd[d.a] : Object.hasOwn(CMD, d.a) && CMD[d.a]; let r; try { r = f ? f.call(hm ? this.houses : this, s, d) : 'Lệnh không hợp lệ.'; } catch (e) { console.warn('Phòng chơi:', e); r = 'Lệnh lỗi.'; }
    this.send(s, typeof r === 'string' ? { t: 'r', i: d.i, ok: false, msg: r } : { t: 'r', i: d.i, ok: true, ...r });
  }

  // ---------- phòng ----------
  ctl(k) { const c = (this.cfg.rt || {})[k], a = (this.cfg.rt || {})['*']; const x = c && c.at > a?.at ? c : a || c; return x && Date.now() - x.at < 12 * 3600e3 ? { rooms: !!x.rooms, games: x.games || [], study: !!x.study } : { rooms: false, games: [], study: false }; } // rooms, games: đang khoá. Quá 12 giờ tự mở để sáng hôm sau không bị khoá nhầm
  blocked(k, g) { const c = this.ctl(k); return c.study ? 'Thầy cô đang cho lớp học bài. Chờ thầy cô mở lại nhé.' : c.games.includes(g) ? 'Thầy cô đang khoá trò này.' : ''; }
  open(k, g, host, o = {}) { const G = GAMES[g], R = { id: rid(5), k, g, host: host ? host.p : '', by: host ? '' : 'gv', name: cut(o.name, 40) || (host ? `${G.name} của ${host.n.split(' ').pop()}` : `${G.name} cả lớp`), max: G.max, ph: 'lb', seats: [], spec: new Set(), M: null, pause: false, no: 0, at: now(), opt: {}, paid: null }; this.setOpt(R, o); this.rooms.set(R.id, R); return R; }
  setOpt(R, o) {
    const i = (v, a, b, d) => (Number.isInteger(+v) && v !== null && v !== '' ? Math.max(a, Math.min(b, +v)) : d), P = R.opt; if (R.g === 'ball') { P.f = i(o.f, 0, D.FIELDS.length - 1, P.f ?? 0); R.max = D.FIELDS[P.f].max * 2; P.sec = i(o.sec, 60, 600, P.sec ?? D.MATCH_SEC); }
    if (R.g === 'race') R.max = i(o.max, 2, 8, P.max ?? 4), (P.max = R.max); if (R.g === 'mix') { P.n = i(o.n, 1, 20, P.n ?? 5); P.sec = i(o.sec, 10, 120, P.sec ?? 40); P.lv = i(o.lv, 0, 2, P.lv ?? 1); const T = i(o.teams, 0, 4, P.teams ?? 0); P.teams = T === 1 || T === 3 ? 2 : T; }
  }
  teamsOf(R) { return R.g === 'mix' ? R.opt.teams : GAMES[R.g].teams || 0; }
  least(R) { const n = this.teamsOf(R); if (!n) return 0; const c = Array(n).fill(0); for (const s of R.seats) if (!s.left) c[s.team]++; return c.indexOf(Math.min(...c)); }
  sit(R, s) {
    let x = R.seats.find((q) => q.p === s.p); if (!x) { x = { p: s.p, n: s.n, L: s.L, team: this.least(R), ready: false, on: !!s.c, dc: s.c ? 0 : now() }; R.seats.push(x); if (R.M && R.M.add) R.M.add(); } else Object.assign(x, { on: !!s.c, left: false, dc: 0 }); if (s.room && s.room !== R.id) this.leave(s, true); if (s.watch) this.unwatch(s); s.room = R.id; return x;
  }
  leave(s, quiet) {
    const R = this.rooms.get(s.room); s.room = null; if (!R) return; const i = R.seats.findIndex((q) => q.p === s.p); if (i < 0) return; const x = R.seats[i];
    if (R.M && R.ph === 'play') { x.left = true; x.on = false; R.M.gone(i); R.M.left(i); } else R.seats.splice(i, 1);
    if (R.host === s.p) { const h = R.seats.find((q) => !q.bot && !q.left && q.on) || R.seats.find((q) => !q.bot && !q.left); R.host = h ? h.p : ''; if (h) h.ready = false; }
    if (!quiet) this.send(s, { t: 'rm', r: null }); // báo trước khi đóng phòng: người rời cuối cùng cũng phải biết mình đã ra
    if (!R.seats.some((q) => !q.bot && !q.left) && (!R.by || R.ph === 'over')) return this.close(R); this.state(R);
  }
  close(R, why) { this.freeBall(R); this.rooms.delete(R.id); const L = this.aud(R); for (const s of L) { if (s.room === R.id) s.room = null; if (s.watch === R.id) s.watch = null; } this.cast(L, { t: 'rm', r: null, why }); for (const s of this.ses.values()) if (s.room === R.id) s.room = null; for (const [id, v] of this.inv) if (v.r === R.id) this.endInv(id, 'gone'); this.list(R.k); }
  freeBall(R) { if (R.g !== 'ball') return; const b = this.balls.get(R.k + '|' + R.opt.f); if (b && b.room === R) { b.room = null; b.live = false; b.team = null; b.reset(); Object.assign(b.M, { on: false, t: D.MATCH_SEC, a: 0, b: 0, end: 0 }); } }
  aud(R) { return [...this.ses.values()].filter((s) => s.c && (s.room === R.id || s.watch === R.id)); }
  unwatch(s) { const R = this.rooms.get(s.watch); s.watch = null; if (R) { R.spec.delete(s.p); this.state(R); } }
  pub(R) { return { id: R.id, g: R.g, name: R.name, host: R.host, by: R.by, ph: R.ph, max: R.max, opt: R.opt, pause: R.pause, no: R.no, tn: this.teamsOf(R), spec: R.spec.size, seats: R.seats.map((s) => ({ p: s.p, n: s.n, L: (R.seats.length <= 12 && s.L) || undefined /* phòng cả lớp không gửi 48 bộ ngoại hình */, team: s.team, ready: !!s.ready, on: s.bot ? true : !!s.on, bot: s.bot ? 1 : undefined, left: s.left ? 1 : undefined })), res: R.res || undefined, sp: R.g === 'ball' && R.M ? R.seats.map((_, i) => R.M.spawn(i)) : undefined }; }
  state(R, go) { if (R.seats.length > 12 && !go) { (this.dirtyM = this.dirtyM || new Set()).add(R); return; } this.cast(this.aud(R), { t: 'rm', r: this.pub(R) }); if (R.M && R.ph === 'play') this.snap(R, true); this.list(R.k); }
  // gộp các lần đổi trong 200 ms: cả lớp vào phòng cùng lúc không tạo bão tin nhắn
  list(k, only) { if (only) return this.send(only, this.listOf(k)); this.dirty = this.dirty || new Set(); this.dirty.add(k); }
  roster(k) { this.dirtyR = this.dirtyR || new Set(); this.dirtyR.add(k); }
  listOf(k) { return { t: 'ls', l: [...this.rooms.values()].filter((R) => R.k === k).map((R) => ({ id: R.id, g: R.g, name: R.name, ph: R.ph, n: R.seats.filter((s) => !s.left).length, max: R.max, spec: R.spec.size, by: R.by, f: R.opt.f })) }; }
  rosterOf(k) { return { t: 'ro', l: this.inClass(k).map((s) => ({ p: s.p, n: s.n, w: s.w || undefined, g: s.room && this.rooms.get(s.room) ? this.rooms.get(s.room).g : undefined, st: s.room && this.rooms.get(s.room) ? this.rooms.get(s.room).ph : undefined, h: ((q) => (q && q.open && !q.lock ? 1 : undefined))(this.houses.M.get(s.p)) })) }; }
  begin(R) {
    const G = GAMES[R.g]; R.seats = R.seats.filter((s) => !s.left && (s.bot || s.on)); const H = R.seats.filter((s) => !s.bot); if (R.seats.length < G.min || !H.length) return `Cần ít nhất ${G.min} người chơi.`;
    const T = this.teamsOf(R); if (T && R.g === 'ball' && [0, 1].some((t) => !R.seats.some((s) => s.team === t))) return 'Mỗi đội cần ít nhất một bạn.'; let b = null;
    if (R.g === 'ball') { b = this.ball(R.k, R.opt.f); if (b.room && b.room !== R) return 'Sân này đang có trận khác. Chờ xong hoặc chọn sân còn lại nhé.'; b.room = R; }
    R.M = new G.make(R.seats, R.opt, this.rnd, b); R.ph = 'play'; R.pause = false; R.res = null; R.no++; R.mid = rid(8); R.f = 0; R.dead = 0; if (R.g === 'push' || R.g === 'race') for (const s of H) R.M.hold.add(s.p); this.start(); this.state(R); return {};
  }
  // xong trận. how: '' bình thường, 'gv' thầy cô kết thúc sớm (vẫn hiện điểm nhưng không tính thắng thua, không thưởng)
  finish(R, how = '') { if (R.ph !== 'play') return; if (R.g === 'mix' && how && R.M.ph === 'ask') R.M.r--; const r = R.M.result(), qs = R.M.Q && R.M.Q.length, did = R.seats.map((s, i) => !s.bot && R.M.did(i)); this.events(R); R.res = { id: R.mid, how, ...r, who: R.seats.map((s) => ({ p: s.p, n: s.n, team: s.team, bot: s.bot ? 1 : undefined, left: s.left ? 1 : undefined })), /* thứ tự ghế lúc kết thúc: sau đó có bạn rời thì kết quả vẫn đúng tên */ pay: how ? [] : R.seats.filter((s, i) => !s.left && did[i]).map((s) => s.p) }; /* ngồi yên suốt trận: vẫn có tên trong kết quả nhưng không có thưởng */ R.ph = 'over'; this.freeBall(R); R.M = null; for (const s of R.seats) s.ready = false; this.state(R); this.onEvent('match', { id: R.id, k: R.k, g: R.g, how, mid: R.mid, n: qs, who: how ? [] : R.seats.map((s, i) => { const o = this.by(R.k, s.p); return s.bot || s.left || !did[i] ? null : { ok: r.done && r.done[i], sim: r.avg && r.avg[i], u: o && o.u, win: !!r.win[i], score: r.score[i] }; }).filter((x) => x && x.u) }); if (how) R.seats = R.seats.filter((s) => !s.left); }
  events(R) { const M = R.M; if (!M || !M.ev.length) return; const L0 = M.ev.splice(0); this.cast(this.aud(R), { t: 'e', r: R.id, no: R.no, l: L0 }); if (R.g === 'mix') this.snap(R, true); }
  snap(R, full) { const M = R.M; if (!M || (!M.every && !full)) return; const o = { t: 's', r: R.id, no: R.no, n: now(), go: M.go ? 1 : 0, ct: M.go ? 0 : +M.count.toFixed(2), hd: M.go ? 0 : M.hold.size, pz: R.pause ? 1 : 0, d: M.snap() }, L0 = this.aud(R); if (R.g !== 'mix') return this.cast(L0, o, !full); for (const s of L0) { const i = R.seats.findIndex((q) => q.p === s.p); this.send(s, { ...o, me: M.own(i) }); } }

  // ---------- bóng tự do trên sân ----------
  ball(k, f) { const id = k + '|' + f; let b = this.balls.get(id); if (!b) this.balls.set(id, (b = new Ball(f))); return b; }

  // ---------- lời mời ----------
  endInv(id, why) { const v = this.inv.get(id); if (!v) return; this.inv.delete(id); this.send(v.b, { t: 'ivx', id, why }); if (why !== 'cancel') this.send(v.a, { t: 'ivr', id, p: v.b.p, n: v.b.n, ok: why === 'yes', why }); }

  // ---------- vòng lặp ----------
  start() { if (this.timer) return; this.last = now(); this.acc = 0; this.timer = setInterval(() => this.loop(), 8); }
  stop() { clearInterval(this.timer); this.timer = null; for (const s of this.ses.values()) if (s.c) { s.c.onclose = () => {}; s.c.send(JSON.stringify({ t: 'bye', why: 'stop' })); s.c.close(1001); } this.ses.clear(); this.rooms.clear(); this.balls.clear(); this.inv.clear(); }
  loop() {
    const t = now(), el = t - this.last; this.last = t; this.m.lag.push(Math.max(0, el - 8)) > 2000 && this.m.lag.shift(); this.acc = Math.min(0.25, this.acc + el / 1000); if (this.acc < STEP) return; const a = performance.now(); // máy đứng hình quá 1/4 giây: bỏ phần dư, không tua nhanh
    while (this.acc >= STEP) { this.acc -= STEP; this.step(t); } this.m.tick.push(performance.now() - a) > 2000 && this.m.tick.shift();
  }
  step(t) {
    this.n++;
    for (const R of this.rooms.values()) { if (R.ph !== 'play' || R.pause) continue; const M = R.M; try { M.tick(); } catch (e) { console.error('Trận lỗi:', e); this.finish(R, 'err'); continue; } this.events(R); if (M.every && ++R.f % M.every === 0) this.snap(R); if (M.over) this.finish(R); }
    for (const b of this.balls.values()) { const L0 = this.watchers(b); b.w = L0.length; if (!L0.length && !b.room) { if (!b.idle) { b.reset(); Object.assign(b.M, { on: false, t: D.MATCH_SEC, a: 0, b: 0, end: 0 }); } continue; } if (b.room && b.room.pause) continue; b.tick(t); if (b.ev.length) this.cast(L0, { t: 'be', f: b.f, l: b.ev.splice(0) }); const still = b.idle && !b.P.size; if (this.n % (still ? 60 : 3) === 0) this.cast(L0, { t: 'bs', n: now(), d: b.snap() }, true); }
    if (this.n % 12 === 0) { for (const R of this.dirtyM || []) if (this.rooms.has(R.id)) this.state(R, true); if (this.dirtyM) this.dirtyM.clear(); for (const k of this.dirty || []) this.cast(this.inClass(k), this.listOf(k)); for (const k of this.dirtyR || []) this.cast(this.inClass(k), this.rosterOf(k)); if (this.dirty) this.dirty.clear(); if (this.dirtyR) this.dirtyR.clear(); }
    if (this.n % 12 === 6) this.houses.tick(); if (this.n % 60 === 0) this.second(t);
  }
  watchers(b) { const k = this.keyOf(b); return [...this.ses.values()].filter((s) => s.c && s.k === k && s.field === b.f); }
  keyOf(b) { if (b.key === undefined) for (const [id, x] of this.balls) if (x === b) b.key = id.slice(0, id.lastIndexOf('|')); return b.key; }
  second(t) {
    this.houses.second();
    for (const s of [...this.ses.values()]) { if (s.c && t - s.at > BEAT) { s.c.done(1001); } else if (!s.c && t - s.dc > GRACE) this.drop(s); }
    for (const [id, v] of this.inv) if (t - v.t > INV_LIFE) this.endInv(id, 'late'); for (const [k, e] of this.cool) if (e < t) this.cool.delete(k);
    for (const R of [...this.rooms.values()]) { const on = R.seats.some((s) => !s.bot && s.on && !s.left); if (on) R.dead = 0; else { R.dead = R.dead || t; if (t - R.dead > (R.by ? 600000 : GRACE)) this.close(R, 'empty'); } if (R.ph === 'play' && (R.g === 'mix' ? !R.pause : R.pause && this.n % 300 === 0)) this.snap(R, true); }
    if (!this.ses.size && !this.rooms.size) { clearInterval(this.timer); this.timer = null; }
  }

  // ---------- quyền của thầy cô (gọi trong tiến trình chính của app giáo viên, sau khi đã đăng nhập) ----------
  overview() {
    const C = {}; for (const s of this.ses.values()) { const c = (C[s.k] = C[s.k] || { k: s.k, cls: s.cls, on: 0, play: 0, L: [], ctl: this.ctl(s.k) }); if (s.c) c.on++; const R = s.room && this.rooms.get(s.room); if (R && R.ph === 'play') c.play++; c.L.push({ p: s.p, n: s.n, on: !!s.c, r: s.room || s.watch || '' }); }
    return { classes: Object.values(C), rooms: [...this.rooms.values()].map((R) => ({ ...this.pub(R), k: R.k, seats: R.seats.map((s) => ({ p: s.p, n: s.n, team: s.team, on: s.bot ? true : !!s.on, bot: !!s.bot, left: !!s.left, ready: !!s.ready })), live: this.liveOf(R) })) };
  }
  liveOf(R) { const M = R.M; if (!M) return R.res ? { score: R.res.score, teams: R.res.teams } : null; if (R.g === 'ball') { const m = M.ball.M; return { score: [m.a, m.b], left: Math.ceil(m.t) }; } if (R.g === 'mix') return { r: M.r + 1, n: M.Q.length, done: M.snap().done, teams: M.teams() }; if (R.g === 'push') return { r: M.S.round, n: 3, score: M.S.score }; return { t: Math.round(M.t) }; }
  // Đấu trường, Rung chuông vàng vừa mở phòng: báo cho các em đang ở trên đảo. L: khoá lớp, trống = cả phòng
  arOk(s) { return !!this.ar && (!this.arL.length || this.arL.includes(s.k)); }
  arena(info, L = []) { const old = this.ar; this.ar = info || null; if (info) this.arL = L; if (!info && !old) return; for (const s of this.ses.values()) if (s.c && (!this.arL.length || this.arL.includes(s.k))) this.send(s, { t: 'ar', ...(info || {}), off: info ? undefined : 1 }); }
  teacher(op, a = {}) {
    const R = a.r && this.rooms.get(a.r), all = (k) => [...this.ses.values()].filter((s) => s.c && (k === '*' || s.k === k)), keys = (k) => (k === '*' ? [...new Set([...this.ses.values()].map((s) => s.k))] : [k]);
    if (op === 'state') return this.overview();
    if (op === 'ctl') { const g = (Array.isArray(a.games) ? a.games : []).filter((x) => x === 'home' || Object.hasOwn(GAMES, x)); this.cfg.rt = { ...(this.cfg.rt || {}), [a.k || '*']: { rooms: !!a.rooms, games: g, study: !!a.study, at: Date.now() } }; if ((a.k || '*') === '*') this.cfg.rt = { '*': this.cfg.rt['*'] }; this.save(); for (const s of all('*')) this.send(s, { t: 'ctl', ctl: this.ctl(s.k) }); if (a.study || g.includes('home')) this.houses.closeAll(a.k || '*', 'gv'); if (a.study || g.length) for (const q of [...this.rooms.values()]) if (this.blocked(q.k, q.g)) { this.finish(q, 'gv'); if (this.ctl(q.k).study || q.ph === 'lb') this.close(q, 'gv'); } return this.overview(); }
    if (op === 'summon') { for (const s of all(a.k || '*')) this.send(s, { t: 'call' }); return { n: all(a.k || '*').length }; }
    if (op === 'end') { if (R) R.ph === 'play' ? this.finish(R, 'gv') : this.close(R, 'gv'); return this.overview(); }
    if (op === 'close') { if (R) { this.finish(R, 'gv'); this.close(R, 'gv'); } return this.overview(); }
    if (op === 'endAll') { for (const q of [...this.rooms.values()]) if (keys(a.k || '*').includes(q.k)) { this.finish(q, 'gv'); this.close(q, 'gv'); } return this.overview(); }
    if (op === 'pause') { if (R && R.ph === 'play') { R.pause = !!a.on; this.state(R); } return this.overview(); }
    if (op === 'team') { if (R && R.ph !== 'play') { const x = R.seats.find((s) => s.p === a.p), n = this.teamsOf(R); if (x && n && Number.isInteger(a.team) && a.team >= 0 && a.team < n) x.team = a.team; if (a.auto && n) { const q = R.seats.map((s) => [this.rnd(), s]).sort((u, v) => u[0] - v[0]); q.forEach(([, s], i) => (s.team = i % n)); } this.state(R); } return this.overview(); }
    if (op === 'kick') { if (R) { const s = this.by(R.k, a.p); if (s && s.room === R.id) this.leave(s); } return this.overview(); }
    if (op === 'start') { if (!R) return { ok: false, msg: 'Phòng đã đóng.' }; if (R.ph === 'play') return { ok: false, msg: 'Trận đang diễn ra.' }; const r = this.begin(R); return typeof r === 'string' ? { ok: false, msg: r } : { ok: true, ...this.overview() }; }
    if (op === 'open') { // thầy cô mở cuộc thi và đưa cả lớp vào; em nào vào sau vẫn thấy phòng trong danh sách
      const k = String(a.k || ''); if (!Object.hasOwn(GAMES, a.g) || !k || k === '*') return { ok: false, msg: 'Chọn trò và lớp trước.' }; const q = this.open(k, a.g, null, a); const L0 = all(k).filter((s) => !(s.room && this.rooms.get(s.room) && this.rooms.get(s.room).ph === 'play')).slice(0, a.pull === false ? 0 : q.max); for (const s of L0) { this.sit(q, s); q.seats[q.seats.length - 1].ready = true; } this.teacher('team', { r: q.id, auto: true }); this.state(q); return { ok: true, id: q.id, ...this.overview() };
    } return { ok: false, msg: 'Lệnh không hợp lệ.' };
  }
  // số đo cho công cụ kiểm thử; không có tên hay mã đăng nhập
  metrics(reset) {
    const m = this.m, el = (now() - m.t0) / 1000, P = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(2) : 0; }, W = [...this.ses.values()].filter((s) => s.c); let i = m.inB, o = m.outB; for (const s of W) { i += s.c.in; o += s.c.out; }
    const r = { sec: +el.toFixed(1), clients: W.length, sessions: this.ses.size, rooms: this.rooms.size, playing: [...this.rooms.values()].filter((q) => q.ph === 'play').length, inMsg: Math.round(m.in / el), outMsg: Math.round(m.out / el), snap: Math.round(m.snap / el), inKB: +(i / 1024 / el).toFixed(1), outKB: +(o / 1024 / el).toFixed(1), tick: [P(m.tick, 0.5), P(m.tick, 0.95), P(m.tick, 0.99)], lag: [P(m.lag, 0.5), P(m.lag, 0.95), P(m.lag, 0.99)], queue: Math.max(0, ...W.map((s) => s.c.waiting)), dropped: m.drop, bad: m.bad, dup: m.dup, back: [P(m.back, 0.5), P(m.back, 0.95)], mem: +(process.memoryUsage().rss / 1048576).toFixed(0), heap: +(process.memoryUsage().heapUsed / 1048576).toFixed(1) };
    if (reset) { for (const s of W) s.c.in = s.c.out = 0; this.m = { ...m, in: 0, out: 0, inB: 0, outB: 0, snap: 0, drop: 0, bad: 0, tick: [], lag: [], back: [], conn: 0, dup: 0, t0: now() }; } return r;
  }
}

// lệnh của học sinh: trả chuỗi = lý do từ chối, trả object = thành công
const mine = (S, s) => (s.room ? S.rooms.get(s.room) : null), hosted = (S, s) => { const R = mine(S, s); return R && R.host === s.p && R.ph !== 'play' ? R : null; };
const CMD = {
  me(s, d) { if (typeof d.w === 'string' && /^[a-z0-9]{4,14}$/i.test(d.w)) s.w = d.w; if (okLook(d.L)) { s.L = d.L = this.clean(s.u, d.L); const R = mine(this, s), x = R && R.seats.find((q) => q.p === s.p); if (x && !x.L) { x.L = d.L; this.state(R); } } this.roster(s.k); return {}; },
  sync(s) { const R = mine(this, s) || this.rooms.get(s.watch); this.send(s, { t: 'ctl', ctl: this.ctl(s.k) }); this.send(s, this.listOf(s.k)); this.send(s, this.rosterOf(s.k)); this.send(s, { t: 'rm', r: R ? this.pub(R) : null, w: !!s.watch || undefined }); if (R && R.M) this.snap(R, true); return {}; },
  field(s, d) { const f = Number.isInteger(d.f) && d.f >= 0 && d.f < D.FIELDS.length ? d.f : -1; if (s.field >= 0 && s.field !== f) { const o = this.balls.get(s.k + '|' + s.field); if (o) o.P.delete(s.p); } s.field = f; if (f >= 0) { const b = this.ball(s.k, f); b.w = this.watchers(b).length; this.send(s, { t: 'bs', n: now(), d: b.snap() }); } return {}; },
  create(s, d) { if (!Object.hasOwn(GAMES, d.g)) return 'Không có trò này.'; const b = this.blocked(s.k, d.g) || (this.ctl(s.k).rooms ? 'Thầy cô đang khoá tạo phòng.' : ''); if (b) return b; const old = mine(this, s); if (old && old.ph === 'play') return 'Em đang trong một trận.'; if ([...this.rooms.values()].filter((R) => R.k === s.k).length >= 30) return 'Lớp đang mở nhiều phòng quá.'; const R = this.open(s.k, d.g, s, d); this.sit(R, s); this.state(R); this.roster(s.k); return { r: R.id }; },
  join(s, d) { const R = this.rooms.get(String(d.r)); if (!R || R.k !== s.k) return 'Phòng này đã đóng.'; const b = this.blocked(s.k, R.g); if (b) return b; const cur = mine(this, s); if (cur === R && R.seats.some((q) => q.p === s.p && !q.left)) return { r: R.id }; if (cur && cur.ph === 'play') return 'Em đang trong một trận.'; const late = R.ph === 'play' && GAMES[R.g].late; if (R.ph === 'play' && !late) return 'Trận đã bắt đầu. Em có thể xem.'; if (R.seats.filter((q) => !q.left).length >= R.max) return 'Phòng đã đủ người.'; this.sit(R, s); this.state(R); this.roster(s.k); return { r: R.id }; },
  leave(s) { if (s.watch) { this.unwatch(s); this.send(s, { t: 'rm', r: null }); } else if (s.room) this.leave(s); this.roster(s.k); return {}; },
  watch(s, d) { const R = this.rooms.get(String(d.r)); if (!R || R.k !== s.k) return 'Phòng này đã đóng.'; if (R.ph !== 'play') return 'Trận chưa bắt đầu.'; if (this.blocked(s.k, R.g)) return this.blocked(s.k, R.g); if (mine(this, s)) return 'Em đang ở trong một phòng.'; if (R.spec.size >= 40) return 'Khán đài đã đầy.'; if (s.watch) this.unwatch(s); s.watch = R.id; R.spec.add(s.p); this.state(R); return { r: R.id, w: true }; },
  ready(s, d) { const R = mine(this, s); if (!R || R.ph === 'play') return 'Chưa sẵn sàng được lúc này.'; const x = R.seats.find((q) => q.p === s.p); x.ready = !!d.on; this.state(R); return {}; },
  loaded(s) { const R = mine(this, s); if (R && R.M) R.M.hold.delete(s.p); return {}; },
  team(s, d) { const R = mine(this, s), n = R && this.teamsOf(R); if (!n || R.ph === 'play') return 'Không đổi đội được lúc này.'; if (R.by) return 'Thầy cô đã chia đội.'; if (!Number.isInteger(d.team) || d.team < 0 || d.team >= n) return 'Không có đội này.'; const x = R.seats.find((q) => q.p === s.p), cap = Math.ceil(R.max / n); if (x.team !== d.team && R.seats.filter((q) => q.team === d.team).length >= cap) return 'Đội này đã đủ người.'; x.team = d.team; x.ready = false; this.state(R); return {}; },
  opt(s, d) { const R = hosted(this, s); if (!R) return 'Chỉ chủ phòng đổi được.'; const o = d.o && typeof d.o === 'object' ? { ...d.o } : {}, f = Number.isInteger(o.f) && D.FIELDS[o.f]; if ((f && R.g === 'ball' && R.seats.length > f.max * 2) || (R.g === 'race' && +o.max < R.seats.length)) return 'Phòng đang đông hơn số chỗ đó.'; this.setOpt(R, o); const n = this.teamsOf(R); R.seats.forEach((q, i) => { if (!n) q.team = 0; else if (q.team >= n) q.team = i % n; if (!q.bot) q.ready = false; }); this.state(R); return {}; },
  bot(s, d) { const R = hosted(this, s); if (!R) return 'Chỉ chủ phòng thêm được.'; if (!GAMES[R.g].bots) return 'Trò này không có bạn ảo.'; if (d.off) { const i = R.seats.findLastIndex((q) => q.bot); if (i >= 0) R.seats.splice(i, 1); } else { if (R.seats.length >= R.max) return 'Phòng đã đủ người.'; const k = R.seats.filter((q) => q.bot).length + 1; R.seats.push({ p: 'bot' + k, n: `Bạn ảo ${k}`, bot: 1, on: true, ready: true, team: 0 }); } this.state(R); return {}; },
  start(s) { const R = hosted(this, s); if (!R) return 'Chỉ chủ phòng bắt đầu được.'; const b = this.blocked(s.k, R.g); if (b) return b; const w = R.seats.filter((q) => !q.bot && q.p !== s.p && q.on && !q.ready); if (w.length) return `Chờ ${w[0].n} sẵn sàng.`; return this.begin(R); },
  kick(s, d) { const R = hosted(this, s), o = R && this.by(R.k, String(d.p)); if (!o || o === s || o.room !== R.id) return 'Không mời bạn này ra được.'; this.leave(o); return {}; },
  inv(s, d) {
    const R = mine(this, s), o = this.by(s.k, String(d.p)), t = now(), key = s.p + '>' + d.p; if (!R || R.ph === 'play') return 'Mở phòng trước rồi mời bạn nhé.'; if (!o || !o.c || o === s) return 'Bạn này không có mặt trong lớp.'; const oR = mine(this, o); if (oR === R) return 'Bạn đã ở trong phòng.'; if (oR && oR.ph === 'play') return `${o.n} đang trong một trận.`; if ((o.block.get(s.p) || 0) > t) return `${o.n} đang không nhận lời mời.`; const c = this.cool.get(key) || 0; if (c > t) return `Chờ ${Math.ceil((c - t) / 1000)} giây rồi mời lại nhé.`; if (R.seats.length >= R.max) return 'Phòng đã đủ người.';
    this.cool.set(key, t + INV_COOL); const id = rid(5); this.inv.set(id, { a: s, b: o, r: R.id, t }); this.send(o, { t: 'iv', id, p: s.p, n: s.n, g: R.g, name: R.name, s: INV_LIFE / 1000 }); return { id };
  },
  invx(s, d) { const v = this.inv.get(String(d.id)); if (v && v.a === s) this.endInv(String(d.id), 'cancel'); return {}; },
  ans(s, d) { const id = String(d.id), v = this.inv.get(id); if (!v || v.b !== s) return 'Lời mời đã hết hạn.'; if (d.block) s.block.set(v.a.p, now() + BLOCK); if (!d.ok) { this.cool.set(v.a.p + '>' + s.p, now() + INV_NO); this.endInv(id, 'no'); return {}; } const r = CMD.join.call(this, s, { r: v.r }); this.endInv(id, typeof r === 'string' ? 'gone' : 'yes'); return r; },
  color(s, d) { const R = mine(this, s); if (!R || R.g !== 'mix' || !R.M || R.pause) return 'Chưa tới lúc chấm màu.'; const i = R.seats.findIndex((q) => q.p === s.p); if (!R.M.answer(i, d.c)) return 'Câu này đã chấm hoặc hết giờ.'; const o = this.aud(R).find((q) => q === s); if (o) this.send(s, { t: 's', r: R.id, no: R.no, n: now(), go: 1, ct: 0, pz: 0, d: R.M.snap(), me: R.M.own(i) }); return {}; },
  // tương tác vui: người nhận tự quyết định, không ai bị kéo đi. Lên cấp: tối đa một lần mỗi 10 giây cho mỗi em
  soc(s, d) { if (!SOC.includes(d.k)) return 'Không có biểu cảm này.'; const t = now(), up = d.k === 'up', key = 's>' + s.p + (up ? '^' : '>' + d.p + d.k); if ((this.cool.get(key) || 0) > t) return up ? {} : 'Chờ một chút rồi rủ lại nhé.'; const m = { t: 'soc', k: d.k, p: s.p, n: s.n, w: s.w, v: up ? Math.max(1, Math.min(999, d.v | 0)) : undefined, z: typeof d.z === 'string' ? cut(d.z, 16) : undefined, yes: d.yes ? 1 : undefined }; if (up) { this.cool.set(key, t + SOC_COOL); this.cast(this.inClass(s.k).filter((o) => o !== s && !((o.block.get(s.p) || 0) > t)), m); return {}; } const o = this.by(s.k, String(d.p)); if (!o || !o.c || o === s) return 'Bạn vừa rời đảo.'; if ((o.block.get(s.p) || 0) > t) return `${o.n} đang không nhận lời rủ.`; this.cool.set(key, t + (d.yes ? 1000 : 5000)); this.send(o, m); return {}; },
  block(s, d) { const o = this.by(s.k, String(d.p)); if (o) d.off ? s.block.delete(o.p) : s.block.set(o.p, now() + BLOCK); return {}; },
};
module.exports = { RealtimeServer, now, V, GRACE };
