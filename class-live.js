// Lớp học trực tiếp: tiết học có đồng hồ, chế độ của lớp, lệnh của thầy cô tới từng máy, điểm danh, bài đang giao.
// Lệnh chỉ ra từ tiến trình chính của app giáo viên (op, sau khi đăng nhập). Máy học sinh chỉ gọi được contact(): báo mình đang làm gì và nhận lệnh.
const path = require('path'), { readSafe, writeSafe } = require('./safefile'), { classKey } = require('./classkey');

// study, rooms: hai khoá có sẵn của đảo (rt-server.js ctl)
const MODES = {
  free: { n: 'Tự do', d: 'Học sinh dùng mọi phần của ứng dụng', study: false, rooms: false }, learn: { n: 'Giờ học', d: 'Đóng trò chơi, mở phần ôn luyện', study: true, rooms: false },
  exam: { n: 'Kiểm tra', d: 'Đóng trò chơi, chỉ làm bài được giao', study: true, rooms: true }, event: { n: 'Cuộc thi', d: 'Chỉ chơi phòng thầy cô mở', study: false, rooms: true },
  present: { n: 'Nghe giảng', d: 'Màn hình học sinh tạm dừng để nhìn lên bảng', study: true, rooms: false, eyes: true }, break: { n: 'Giải lao', d: 'Mở lại trò chơi trong giờ nghỉ', study: false, rooms: false },
};
const ACTS = {
  diemdanh: ['Điểm danh', 'learn'], khoidong: ['Khởi động', 'learn'], giang: ['Giảng bài', 'present'], chieu: ['Trình chiếu nội dung', 'present'], luyentap: ['Luyện tập', 'learn', 'practice'], thuchanh: ['Thực hành', 'learn'],
  trochoi: ['Trò chơi giáo dục', 'event'], kiemtra: ['Kiểm tra nhanh', 'exam', 'exam'], onsai: ['Ôn tập câu sai', 'learn', 'practice'], tongket: ['Tổng kết', 'present'], nghi: ['Nghỉ giải lao', 'break'],
};
const HOLD = 15000, LOST = 25000, OLD = 12 * 3600e3, KEEP = 10 * 60e3; // máy hỏi thăm giữ tối đa 15 giây; 25 giây không thấy là mất kết nối; lệnh quá 10 phút không giao nữa
const cut = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n), int = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : d);
const dayOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const GAMEPAGE = new Set(['world', 'arena']), SMS = ['note', 'praise', 'go', 'time', 'help'];

const cleanActs = (L) => (Array.isArray(L) ? L : []).filter((a) => a && Object.hasOwn(ACTS, a.t)).slice(0, 30).map((a) => ({ t: a.t, n: cut(a.n, 60) || ACTS[a.t][0], min: int(a.min, 1, 180, 5), set: cut(a.set, 60) || undefined }));
const left = (l, now) => Math.round(l.acts[l.i].min * 60 + (l.ext || 0) - (l.acc + (l.run ? now - l.t0 : 0)) / 1000);

class ClassLive {
  // roster(): tài khoản trên máy; results(): sổ điểm; sets(): kho đề; rt(): máy chủ đảo; ctl(k): khoá đang đặt
  constructor(dir, { roster = () => [], results = () => [], sets = () => [], rt = () => null, onEvent = () => {}, now = Date.now } = {}) {
    Object.assign(this, { roster, results, sets, rt, onEvent, now }); this.f = path.join(dir, 'class-live.json'); this.fa = path.join(dir, 'attendance.json');
    this.d = { plans: [], ls: {}, mode: {}, task: {}, hist: [], seat: {}, ...readSafe(this.f, {}) }; this.att = readSafe(this.fa, {}); this.P = new Map(); this.log = []; this.id = 0; this.rev = 1; this.tm = null;
    for (const [k, l] of Object.entries(this.d.ls)) if (now() - l.at > OLD) { delete this.d.ls[k]; delete this.d.mode[k]; delete this.d.task[k]; }
    if (Object.keys(this.d.ls).length) this.clock();
  }
  save() { writeSafe(this.f, this.d); }
  saveAtt() { clearTimeout(this.ta); this.ta = null; writeSafe(this.fa, this.att); }
  clock() { if (!this.tm) { this.tm = setInterval(() => this.tick(), 1000); this.tm.unref?.(); } }
  stop() { clearInterval(this.tm); this.tm = null; if (this.ta) this.saveAtt(); for (const p of this.P.values()) this.free(p); }
  nextId() { return (this.id = Math.max(this.now(), this.id + 1)); } // theo giờ nên mở lại app vẫn lớn hơn mã cũ: máy học sinh không tưởng lệnh mới là lệnh đã xem

  // ---------- chế độ, tiết học ----------
  modeOf(k) { const R = this.rt(), c = R ? R.ctl(k) : null, m = this.d.mode[k]; if (m && Object.hasOwn(MODES, m.m) && this.now() - m.at < OLD && (!c || (c.study === MODES[m.m].study && c.rooms === MODES[m.m].rooms))) return m; return { m: c && c.study ? 'learn' : c && c.rooms ? 'event' : 'free', eyes: false }; } // khoá đổi ở trang Trò chơi nhiều người: theo khoá thật
  setMode(k, m, eyes) { const M = MODES[m], R = this.rt(); this.d.mode[k] = { m, eyes: eyes ?? !!M.eyes, at: this.now() }; if (R) R.teacher('ctl', { k, study: M.study, rooms: M.rooms, games: R.ctl(k).games }); this.bump(k); }
  enter(k) { // vào một hoạt động: đổi chế độ, giao đề đi kèm
    const l = this.d.ls[k], a = l.acts[l.i]; Object.assign(l, { t0: this.now(), acc: 0, ext: 0, run: true }); a.at = this.now(); this.setMode(k, ACTS[a.t][1]); if (a.set) this.assign(k, a.set, ACTS[a.t][2] || 'practice'); else delete this.d.task[k];
  }
  leave(l) { l.acts[l.i].used = (l.acts[l.i].used || 0) + Math.round((l.acc + (l.run ? this.now() - l.t0 : 0)) / 1000); }
  tick() { const L = Object.entries(this.d.ls); if (!L.length) { clearInterval(this.tm); this.tm = null; } for (const [k, l] of L) if (l.auto && l.run && left(l, this.now()) <= 0 && l.i < l.acts.length - 1) { this.leave(l); l.i++; this.enter(k); this.save(); } }
  assign(k, id, mode, to) { const s = this.sets().find((x) => x.id === id); if (!s) return null; const t = { id: this.nextId(), set: s.id, title: s.title, n: (s.qs || []).length, mode: mode === 'exam' ? 'exam' : 'practice', at: this.now(), to: Array.isArray(to) && to.length ? to : undefined }; this.d.task[k] = t; this.bump(k); return t; }
  // lượt đầu của mỗi em cho lần giao này. Bài ghi mã lần giao (r.task) thì chỉ theo mã; bài không có mã (máy bản cũ) mới xét giờ. Thứ tự theo giờ máy thầy cô nhận: đồng hồ máy học sinh hay sai
  doneOf(k) { const t = this.d.task[k], R = this.results(), key = t && t.id + '|' + R.length, c = this.dc || (this.dc = new Map()), h = c.get(k); if (t && h && h.key === key && h.R === R) return h.M; const M = new Map(), g = (r) => r.receivedAt || r.at; if (t) { for (const r of R) if (r.setId === t.set && r.u && (r.task ? r.task === t.id : r.at >= t.at && g(r) >= t.at)) { const o = M.get(r.u); if (!o || g(r) < g(o)) M.set(r.u, r); } c.set(k, { key, R, M }); } return M; }

  // ---------- máy học sinh ----------
  // w: người đã xác thực { u, name, cls, k }. b: máy em báo lên. Trả về ngay hoặc giữ tới khi có tin (res(o))
  contact(w, b, ip, res) {
    const t = this.now(); let p = this.P.get(w.u); if (!p) this.P.set(w.u, (p = { u: w.u, q: [], rev: 0 })); const dev = cut(b.dev, 24);
    if (p.dev && dev && p.dev !== dev && !b.first && t - p.at < LOST) return res({ ok: true, dup: true }); // tài khoản đang mở ở máy khác, máy vào sau được giữ
    const move = p.dev && dev !== p.dev, g = b.pg && typeof b.pg === 'object' ? { i: int(b.pg.i, 0, 999, 0), n: int(b.pg.n, 0, 999, 0), ok: int(b.pg.ok, 0, 999, 0), no: int(b.pg.no, 0, 999, 0), exam: !!b.pg.exam, done: !!b.pg.done, set: cut(b.pg.set, 60) } : null, help = !!b.help;
    if (move) this.free(p, { ok: true, dup: true }); const news = p.page !== b.page || p.act !== b.act || p.help !== help || move || t - (p.at || 0) > LOST;
    if (p.k && p.k !== w.k) p.q = []; /* chuyển lớp: bỏ lệnh của lớp cũ */ Object.assign(p, { name: w.name, cls: w.cls, k: w.k, ip, at: t, dev, host: cut(b.host, 40), page: cut(b.page, 20), act: cut(b.act, 120), pg: g, help, helpAt: help ? p.help ? p.helpAt : t : 0, ver: cut(b.ver, 12), old: false }); this.here(w, t);
    if (news) this.onEvent('live'); const ack = Math.min(+b.ack || 0, t + 864e5); if (ack > this.id) this.id = ack; /* giờ máy thầy cô bị chỉnh lùi: lệnh mới vẫn lớn hơn lệnh em đã xem */ if (ack) { for (const c of p.q) if (c.id <= ack) { const L = this.log.find((x) => x.id === c.id); if (L) L.got.add(p.u); } p.q = p.q.filter((c) => c.id > ack); }
    if (b.now) return res({ ok: true }); this.free(p); p.res = res; p.seen = +b.rev || 0; const have = Math.max(ack, +b.have || 0); if (p.q.some((c) => c.id > have) || p.seen !== this.revOf(p)) return this.free(p); p.th = setTimeout(() => this.free(p), HOLD); p.th.unref?.();
  }
  revOf(p) { return this.rev * 1000 + (p.rev % 1000); }
  free(p, o) { if (!p.res) return; const f = p.res; p.res = null; clearTimeout(p.th); const t = this.now(); p.q = p.q.filter((c) => t - c.id < KEEP); f(o || { ok: true, rev: this.revOf(p), st: this.stateFor(p), q: p.q }); }
  hello(w, act, ip) { const p = this.P.get(w.u), t = this.now(); if (p && p.dev && t - p.at < LOST) return; this.P.set(w.u, { ...(p || { q: [], rev: 0 }), u: w.u, name: w.name, cls: w.cls, k: w.k, ip, at: t, act: cut(act, 120), page: 'ic3', pg: null, dev: '', old: true }); this.here(w, t); } // máy còn bản cũ: thấy được, không nhận lệnh
  here(w, t) { const A = ((this.att[dayOf(t)] ||= {})[w.k] ||= {}); if (!A[w.u]) { A[w.u] = { s: 'co', at: t, auto: 1 }; if (!this.ta) { this.ta = setTimeout(() => this.saveAtt(), 2000); this.ta.unref?.(); } } }
  stateFor(p) { const t = this.now(), k = p.k, m = this.modeOf(k), l = this.d.ls[k], T = this.d.task[k], mine = T && (!T.to || T.to.includes(p.u)); return { m: m.m, mn: MODES[m.m].n, eyes: !!m.eyes, ls: l ? { n: l.acts[l.i].n, i: l.i + 1, c: l.acts.length, left: left(l, t), run: l.run } : null, task: mine ? { id: T.id, set: T.set, title: T.title, mode: T.mode, n: T.n, done: this.doneOf(k).has(p.u) } : null }; }
  bump(k) { this.rev++; for (const p of this.P.values()) if (p.res) this.free(p); this.onEvent('live'); }
  poke(u) { const p = this.P.get(u); if (p) { p.rev++; this.free(p); } }

  // ---------- trang giáo viên ----------
  stat(p, done, t) { if (!p) return 'none'; if (t - p.at > LOST) return 'lost'; if (p.help) return 'help'; if (p.pg && !p.pg.done && p.page === 'ic3') return 'work'; if (done) return 'done'; if (p.old) return /^Đang làm/.test(p.act) ? 'work' : 'on'; return GAMEPAGE.has(p.page) ? 'play' : p.page === 'index' ? 'wait' : p.page === 'ic3' && !p.act.startsWith('Đang học') ? 'on' : 'learn'; }
  view(k0) {
    const t = this.now(), R = this.roster(), C = new Map(), add = (k, cls) => C.get(k) || C.set(k, { k, cls, on: 0, n: 0 }).get(k); for (const a of R) add(classKey(a.school, a.cls), a.cls).n++; for (const p of this.P.values()) if (t - p.at < LOST) add(p.k, p.cls).on++; for (const k of Object.keys(this.d.ls)) add(k, this.d.ls[k].cls); if (this.only) for (const x of [...C.keys()]) if (!this.only.has(x)) C.delete(x); // giáo viên được giao lớp nào thì thấy lớp đó
    const cs = [...C.values()].sort((a, b) => a.cls.localeCompare(b.cls, 'vi', { numeric: true })), k = C.has(k0) ? k0 : (cs.find((c) => this.d.ls[c.k]) || [...cs].sort((a, b) => b.on - a.on || b.n - a.n)[0] || {}).k; let cur = null;
    if (k) {
      const D = this.doneOf(k), T = this.d.task[k], l = this.d.ls[k], A = (this.att[dayOf(t)] || {})[k] || {}, U = new Map(); for (const a of R) if (classKey(a.school, a.cls) === k) U.set(a.u, { u: a.u, name: a.name, cls: a.cls }); for (const p of this.P.values()) if (p.k === k && !U.has(p.u)) U.set(p.u, { u: p.u, name: p.name, cls: p.cls, guest: true });
      const st = [...U.values()].map((x) => { const p = this.P.get(x.u), r = D.get(x.u); return { ...x, st: this.stat(p, !!r, t), ip: p ? p.ip : '', host: p ? p.host || '' : '', page: p ? p.page : '', act: p ? p.act : '', pg: p ? p.pg : null, seen: p ? t - p.at : null, helpAt: p && p.help ? p.helpAt : 0, old: !!(p && p.old), task: !!T && (!T.to || T.to.includes(x.u)), r: r ? { score: r.score, ok: r.correct, n: r.total, at: r.at, id: r.id } : null, att: A[x.u] || null }; });
      const on = st.filter((x) => !['none', 'lost'].includes(x.st)), as = T ? st.filter((x) => x.task && (x.st !== 'none' || x.r)) : [], dn = as.filter((x) => x.r), q = dn.reduce((s, x) => s + x.r.n, 0);
      cur = { k, cls: C.get(k).cls, mode: this.modeOf(k), lesson: l ? { ...l, left: left(l, t), total: l.acts.slice(l.i + 1).reduce((s, a) => s + a.min * 60, 0) + Math.max(0, left(l, t)) } : null, task: T ? { ...T, done: dn.length, of: as.length, acc: q ? Math.round((dn.reduce((s, x) => s + x.r.ok, 0) / q) * 100) : null } : null, st, on: on.length, seat: this.d.seat[k] || {} };
    }
    return { classes: cs, cur, plans: this.d.plans, modes: Object.fromEntries(Object.entries(MODES).map(([m, x]) => [m, [x.n, x.d]])), acts: ACTS, log: this.log.slice(-12).reverse().map((x) => ({ id: x.id, t: x.t, text: x.text, n: x.to.length, got: x.got.size })), hist: this.d.hist.slice(-20).reverse(), now: t };
  }
  send(us, c) { const o = { ...c, id: this.nextId() }, to = us.filter((u) => this.P.has(u) && !this.P.get(u).old), t = this.now(); for (const u of to) { const p = this.P.get(u); p.q.push(o); if (p.q.length > 20) p.q.shift(); } this.log.push({ id: o.id, t: o.t, text: o.text || '', to, got: new Set() }); if (this.log.length > 50) this.log.shift(); for (const u of to) this.poke(u); return { ok: true, id: o.id, n: to.filter((u) => t - this.P.get(u).at < LOST).length, wait: to.filter((u) => t - this.P.get(u).at >= LOST).length, miss: us.length - to.length }; }
  op(op, a = {}) {
    const k = String(a.k || ''), l = this.d.ls[k], no = (msg) => ({ ok: false, msg }), done = () => { this.save(); this.bump(k); return { ok: true, ...this.view(k) }; }, us = () => (Array.isArray(a.to) ? a.to.map(String).slice(0, 200) : [...this.P.values()].filter((p) => p.k === k).map((p) => p.u));
    if (op === 'state') return this.view(k);
    if (op === 'plan') { const acts = cleanActs(a.acts); if (!acts.length) return no('Tiết học cần ít nhất một hoạt động.'); const o = { id: cut(a.id, 40) || 'p' + this.nextId().toString(36), n: cut(a.n, 80) || 'Tiết học', min: int(a.min, 5, 300, 45), acts, at: this.now() }, i = this.d.plans.findIndex((x) => x.id === o.id); if (i < 0 && this.d.plans.length >= 200) return no('Đã có 200 mẫu. Xoá bớt mẫu cũ trước.'); if (i < 0) this.d.plans.push(o); else this.d.plans[i] = o; this.save(); return { ok: true, id: o.id, plans: this.d.plans }; }
    if (op === 'unplan') { this.d.plans = this.d.plans.filter((x) => x.id !== a.id); this.save(); return { ok: true, plans: this.d.plans }; }
    if (!k || k === '*') return no('Chọn một lớp trước.'); if (this.only && !this.only.has(k)) return no('Lớp này không thuộc phần thầy cô phụ trách.');
    if (op === 'start') { const acts = cleanActs(a.acts); if (!acts.length) return no('Tiết học cần ít nhất một hoạt động.'); if (l) return no('Lớp này đang có tiết học. Kết thúc tiết đang chạy trước.'); const c = this.view(k).cur; this.d.ls[k] = { n: cut(a.n, 80) || 'Tiết học', cls: (c && c.cls) || '', at: this.now(), acts, i: 0, auto: !!a.auto, was: this.modeOf(k) }; this.enter(k); this.clock(); return done(); }
    if (['next', 'prev', 'goto', 'hold', 'ext', 'auto', 'end'].includes(op) && !l) return no('Lớp này chưa có tiết học nào đang chạy.');
    if (op === 'next' || op === 'prev' || op === 'goto') { const i = op === 'goto' ? int(a.i, 0, l.acts.length - 1, l.i) : l.i + (op === 'next' ? 1 : -1); if (i < 0 || i >= l.acts.length) return no(i < 0 ? 'Đang ở hoạt động đầu tiên.' : 'Đây là hoạt động cuối. Bấm Kết thúc tiết học.'); if (i !== l.i) { this.leave(l); l.i = i; this.enter(k); } return done(); }
    if (op === 'hold') { const t = this.now(); if (a.on && l.run) { l.acc += t - l.t0; l.run = false; } else if (!a.on && !l.run) { l.t0 = t; l.run = true; } return done(); }
    if (op === 'ext') { l.ext = int((l.ext || 0) + int(a.min, -30, 60, 0) * 60, -7200, 7200, 0); return done(); }
    if (op === 'auto') { l.auto = !!a.on; return done(); }
    if (op === 'end') { this.leave(l); this.d.hist.push({ k, cls: l.cls, n: l.n, at: l.at, end: this.now(), acts: l.acts.map((x) => ({ n: x.n, min: x.min, used: x.used || 0 })) }); if (this.d.hist.length > 300) this.d.hist.shift(); delete this.d.ls[k]; delete this.d.task[k]; this.setMode(k, Object.hasOwn(MODES, l.was && l.was.m) ? l.was.m : 'free', false); return done(); }
    if (op === 'mode') { if (!Object.hasOwn(MODES, a.m)) return no('Chế độ không hợp lệ.'); this.setMode(k, a.m); return done(); }
    if (op === 'eyes') { const m = this.modeOf(k); this.setMode(k, m.m, !!a.on); return done(); }
    if (op === 'task') { const t = this.assign(k, String(a.set), a.mode, a.to); if (!t) return no('Không tìm thấy đề này.'); this.send(us(), { t: 'go', to: 'set', set: t.set, mode: t.mode, text: t.title }); return done(); }
    if (op === 'untask') { delete this.d.task[k]; return done(); }
    if (op === 'send') { const c = a.c || {}; if (!SMS.includes(c.t)) return no('Lệnh không hợp lệ.'); const L = us(); if (!L.length) return no('Chưa có học sinh nào để gửi.'); const text = cut(c.text, 200); if (['note', 'praise'].includes(c.t) && !text) return no('Nhập nội dung trước khi gửi.'); if (c.t === 'help') { for (const u of L) { const p = this.P.get(u); if (p) p.help = false; } } return this.send(L, { t: c.t, text, ...(c.t === 'go' ? { to: ['learn', 'world', 'arena', 'bai'].includes(c.to) ? c.to : 'learn', set: /^[a-z]{2,12}$/.test(c.set) ? c.set : '', code: cut(c.code, 12) } : c.t === 'time' ? { min: int(c.min, 1, 60, 5) } : {}) }); }
    if (op === 'att') { const D = /^\d{4}-\d\d-\d\d$/.test(a.day) ? a.day : dayOf(this.now()), A = ((this.att[D] ||= {})[k] ||= {}); for (const u of us()) { if (a.s === '') delete A[u]; else if (['co', 'vang', 'muon', 'phep'].includes(a.s)) A[u] = { s: a.s, at: (A[u] && A[u].at) || this.now() }; } this.saveAtt(); return { ok: true, ...this.view(k) }; }
    if (op === 'attlog') { const O = {}; for (const [D, x] of Object.entries(this.att)) if (x[k] && (!a.from || D >= a.from) && (!a.to2 || D <= a.to2)) O[D] = x[k]; return { ok: true, days: O }; }
    if (op === 'seat') { const S = {}; for (const [m, i] of Object.entries(a.seat && typeof a.seat === 'object' ? a.seat : {}).slice(0, 200)) S[cut(m, 60)] = int(i, 0, 199, 0); this.d.seat[k] = S; this.save(); return { ok: true }; }
    return no('Lệnh không hợp lệ.');
  }
}

// ---------- phía máy học sinh (tiến trình chính): một kết nối cho cả ứng dụng, trang nào cũng nhận được ----------
class LiveClient {
  constructor(student, emit, host, ver) { Object.assign(this, { student, emit, info: { page: '', act: '', pg: null, help: false }, dev: Math.random().toString(36).slice(2, 12), host, ver, ack: 0, rev: 0, box: [], st: null, who: null, on: false, off: false }); this.loop(); }
  me() { const c = this.student.cred; return c ? String(c.u).toLowerCase() : this.guest && this.guest.name ? 'g:' + this.guest.name : null; }
  body(x) { return { ...this.info, dev: this.dev, host: this.host, ver: this.ver, ack: this.ack, have: this.box.reduce((m, c) => Math.max(m, c.id), this.ack), rev: this.rev, ...(this.guest || {}), ...x }; }
  set(x) { const o = JSON.stringify(this.info); Object.assign(this.info, x); if (o !== JSON.stringify(this.info)) this.ping(); }
  ping() { if (!this.t) this.t = setTimeout(() => { this.t = null; if (this.on) this.student.request('POST', '/api/live', this.body({ now: 1 }), 4000).catch(() => {}); }, 350); } // gộp thay đổi trong 0,35 giây
  seen(id) { if (id > this.ack) this.ack = id; this.box = this.box.filter((c) => c.id > this.ack); this.ping(); }
  view() { return { on: this.on, dup: !!this.dup, st: this.st, at: this.at, q: this.box, help: this.info.help }; }
  say() { this.emit(this.view()); }
  async loop() {
    const zz = (ms) => new Promise((r) => { const t = setTimeout(r, ms); t.unref?.(); }); let got = 0;
    while (!this.off) {
      const me = this.me(); if (me !== this.who) { this.who = me; Object.assign(this, { on: false, dup: false, st: null, box: [], rev: 0, first: true }); this.info.help = false; this.say(); }
      if (!me || !this.student.status().connected) { if (this.on) { this.on = false; this.say(); } await zz(1200); continue; }
      try {
        const r = await this.student.request('POST', '/api/live', this.body(this.first ? { first: 1 } : {}), 22000); if (me !== this.me()) continue; if (!r || !r.ok) throw new Error('x'); this.first = false;
        if (r.dup) { if (!this.dup) { this.dup = true; this.on = false; this.st = null; this.say(); } await zz(20000); continue; }
        const was = JSON.stringify([this.on, this.rev, this.box.length]); this.on = true; this.dup = false; this.rev = r.rev; this.st = r.st; this.at = Date.now(); for (const c of r.q || []) if (c.id > this.ack && !this.box.some((x) => x.id === c.id)) { this.box.push(c); if (c.t === 'help') this.info.help = false; }
        if (was !== JSON.stringify([this.on, this.rev, this.box.length])) this.say();
        const t = Date.now(); if (t - got < 100) await zz(100); got = t;
      } catch { if (this.on) { this.on = false; this.say(); } await zz(1500 + Math.random() * 1500); }
    }
  }
}
module.exports = { ClassLive, LiveClient, MODES, ACTS, left, dayOf };
