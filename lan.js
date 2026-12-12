// IT Island – Kết nối mạng LAN phòng máy cho phần Ôn luyện IC3
// Máy giáo viên: chạy máy chủ HTTP nhận kết quả + phát tín hiệu UDP để máy học sinh tự tìm thấy.
// Máy học sinh: nghe tín hiệu, gửi kết quả; nếu chưa kết nối được thì xếp hàng chờ gửi lại.
const http = require('http');
const dgram = require('dgram');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { regrade, isOfficial, hideAnswers } = require('./grade');

const HTTP_PORT = 47123, UDP_PORT = 47124, MAGIC = 'TINHOCLAB-IC3';

function lanIPs() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push({ name, address: a.address, netmask: a.netmask });
  return out;
}
const broadcastOf = (ip, mask) => ip.split('.').map((p, i) => (+p | (~+mask.split('.')[i] & 255)) & 255).join('.');
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); const tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(v)); fs.renameSync(tmp, f); };
const weekKey = (t) => { const d = new Date(t); const day = (d.getDay() + 6) % 7; d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - day); return d.toISOString().slice(0, 10); };
const MEDIA_RE = /^[a-f0-9]{16}\.(png|jpg|gif|webp|mp4|webm|ogg)$/;
const MIME = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', ogg: 'video/ogg' };
// nhận dạng định dạng bằng chữ ký đầu tệp (không tin phần mở rộng)
function sniff(buf) {
  const h = buf.subarray(0, 16), a = (i, str) => h.toString('latin1', i, i + str.length) === str;
  if (h[0] === 0x89 && a(1, 'PNG')) return 'png';
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return 'jpg';
  if (a(0, 'GIF8')) return 'gif';
  if (a(0, 'RIFF') && a(8, 'WEBP')) return 'webp';
  if (a(4, 'ftyp')) return 'mp4';
  if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return 'webm';
  if (a(0, 'OggS')) return 'ogg';
  return null;
}
const kindOf = (f) => (/\.(mp4|webm|ogg)$/.test(f) ? 'video' : 'img');
// gom tên các tệp media được dùng trong đề / meme
function mediaRefs(o, out = new Set()) {
  if (!o || typeof o !== 'object') return out;
  if (Array.isArray(o)) { o.forEach((x) => mediaRefs(x, out)); return out; }
  if (typeof o.f === 'string' && MEDIA_RE.test(o.f)) out.add(o.f);
  for (const v of Object.values(o)) if (v && typeof v === 'object') mediaRefs(v, out);
  return out;
}
const normName = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 60);

// ======================= MÁY GIÁO VIÊN =======================
// ---------- các chế độ đấu trường kiểu trò chơi ----------
const SELF_MODES = ['hacker', 'cafe', 'mastery'];
const MODE_NAME = { classic: 'Cổ điển', team: 'Đấu đội', tug: 'Kéo co', hacker: 'Hacker', cafe: 'Quán cà phê', mastery: 'Đỉnh cao tinh thông' };
const TEAMS = [['Đội Đỏ', '#ff3b30'], ['Đội Xanh', '#0a84ff'], ['Đội Vàng', '#ffcc00'], ['Đội Lục', '#34c759']];
const PW = ['CÁ VOI', 'MÈO CON', 'TÊN LỬA', 'BÁNH MÌ', 'SAO BĂNG', 'RỒNG LỬA', 'CẦU VỒNG', 'ROBOT', 'XE TĂNG', 'HOA SEN', 'KIM CƯƠNG', 'CHUỐI'];
const CAFE = ['🥖 Bánh mì', '🍜 Phở', '🧋 Trà sữa', '🍊 Nước cam', '🍩 Bánh rán'];
const CAFE_UP = { stove: { name: 'Bếp to', cost: [40, 90, 180] }, sign: { name: 'Biển hiệu', cost: [60, 140, 280] }, table: { name: 'Thêm bàn', cost: [80, 200] } };
const shuffleA = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function selfInit(A, p, restart) {
  if (p.order && !restart) return;
  p.order = shuffleA(A.qs.map((_, i) => i)); p.qp = 0; p.qn = 0; p.cur = -1; p.score = 0; p.correct = 0; p.answered = 0; p.streak = 0; p.pend = null; p.reward = null; p.last = null; p.lastSeq = p.lastSeq || 0;
  if (A.mode === 'mastery') { p.queue = p.order.slice(); p.mast = []; p.done = false; }
  if (A.mode === 'hacker') { p.pwOpts = shuffleA(PW).slice(0, 6); p.pw = p.pwOpts[0]; p.pwPicked = false; p.tried = {}; } // như Crypto Hack: tự chọn mật khẩu trong 6 cái
  if (A.mode === 'cafe') { p.stock = {}; p.up = {}; p.cust = [newCust(p), newCust(p), newCust(p)]; }
  if (A.phase === 'play') nextQ(A, p);
}
function nextQ(A, p) {
  p.qn = (p.qn || 0) + 1;
  if (A.mode === 'mastery') { while (p.queue.length && p.mast.includes(p.queue[0])) p.queue.shift(); if (!p.queue.length) { p.done = true; p.doneAt = Date.now(); p.cur = -1; return; } p.cur = p.queue.shift(); return; }
  if (p.qp >= p.order.length) { p.order = shuffleA(p.order); p.qp = 0; } // hết câu thì xáo lại, chơi tiếp đến hết giờ
  p.cur = p.order[p.qp++];
}
let custId = 0;
function newCust(p) { const it = crypto.randomInt(CAFE.length), n = 1 + crypto.randomInt(3); return { id: ++custId, it, n, pay: n * (8 + crypto.randomInt(6)), face: ['🧑', '👩', '👨', '👧', '👦', '👵', '🧔', '👩‍🦱'][crypto.randomInt(8)] }; }
function chestReward(p) {
  const base = 10 + Math.round(p.score * 0.05), r = Math.random();
  if (r < 0.2) return { t: 'add', v: base + crypto.randomInt(10) }; if (r < 0.35) return { t: 'add', v: base * 2 + crypto.randomInt(20) };
  if (r < 0.45) return { t: 'add', v: base * 4 }; if (r < 0.55) return { t: 'mul', v: 2 }; if (r < 0.6) return { t: 'mul', v: 3 }; if (r < 0.75) return { t: 'none' }; return { t: 'hack' };
}
function applyChest(p, r) {
  if (r.t === 'add') { p.score += r.v; return { txt: `+${r.v} ₿`, good: true, r }; }
  if (r.t === 'none') return { txt: '🕳️ Ổ trống – không có gì!', r };
  if (r.t === 'mul') { const g = Math.max(10, Math.round(p.score * (r.v - 1))); p.score += g; return { txt: `×${r.v} – nhân ₿! (+${g})`, good: true, r }; }
  if (r.t === 'lose') { const n = Math.round(p.score * r.v); p.score -= n; return { txt: `💥 Virus! Mất ${n} ₿`, r }; }
  return { txt: '💻 HACK! Chọn một bạn để đoán mật khẩu…', good: true, r };
}
function assignTeams(A) { shuffleA([...A.players.values()]).forEach((p, i) => (p.team = i % A.nTeams)); A.teamsSet = true; }
function teamStand(A) {
  if (!A.nTeams) return null;
  const T = TEAMS.slice(0, A.nTeams).map(([name, color], i) => ({ i, name, color, n: 0, sum: 0 }));
  for (const p of A.players.values()) if (p.team !== undefined && T[p.team]) { T[p.team].n++; T[p.team].sum += p.score; }
  return T.map((t) => ({ ...t, avg: t.n ? Math.round(t.sum / t.n) : 0 })).sort((a, b) => b.avg - a.avg);
}
function selfMe(A, p, rank, ranked) {
  const q = p.cur >= 0 && A.qs[p.cur] ? { ...A.qs[p.cur] } : null; if (q) delete q.a;
  const me = { pid: p.pid, score: p.score, rank, streak: p.streak, correct: p.correct, answered: p.answered || 0, cur: p.cur, qn: p.qn, q, last: p.last ? { ok: p.last.ok, qn: p.last.n, q: A.qs[p.last.qi], food: p.last.food } : null, reward: p.reward ? { ...p.reward, n: p.rewardN || 0 } : null, pend: null, team: p.team };
  if (A.mode === 'hacker') {
    me.pw = p.pw; me.pwOpts = p.pwPicked ? null : p.pwOpts; me.alert = p.alert && Date.now() - p.alert.at < 8000 ? p.alert.txt : null;
    if (p.pend) me.pend = p.pend.t === 'chest' ? { t: 'chest' } : p.pend.t === 'hack' ? { t: 'hack', list: ranked.filter((x) => x !== p).slice(0, 8).map((x) => ({ pid: x.pid, name: x.name, score: x.score })) } : { t: 'pw', tname: p.pend.tname, opts: p.pend.opts };
  }
  if (A.mode === 'cafe') { me.stock = CAFE.map((n, i) => ({ n, c: p.stock[i] || 0 })); me.cust = p.cust.map((c) => ({ id: c.id, it: c.it, n: c.n, pay: Math.round(c.pay * (1 + 0.3 * (p.up.sign || 0))), face: c.face, item: CAFE[c.it] })); me.up = Object.entries(CAFE_UP).map(([k, u]) => ({ k, name: u.name, lv: p.up[k] || 0, cost: u.cost[p.up[k] || 0] ?? null })); }
  if (A.mode === 'mastery') { me.mast = p.mast.length; me.total = A.qs.length; me.done = !!p.done; }
  return me;
}

class TeacherServer {
  constructor(dataDir, onEvent) {
    this.dir = dataDir; this.onEvent = onEvent || (() => {});
    this.file = path.join(dataDir, 'results.json');
    this.results = readJSON(this.file, []);
    this.online = new Map(); // key -> {name, class, ip, activity, at}
    this.server = null; this.udp = null; this.beacon = null;
    this.cfg = readJSON(path.join(dataDir, 'teacher.json'), { room: 'Phòng máy', teacher: 'Giáo viên', autoStart: true }); // bật sẵn máy chủ lớp: đề xuất bản tới học sinh ngay
    this.setsFile = path.join(dataDir, 'sets.json');
    this.mediaDir = path.join(dataDir, 'media');
    this.lib = readJSON(this.setsFile, { sets: [], memes: { ok: [], no: [] } });
  }
  // ---------- đề do giáo viên soạn ----------
  saveLib() { writeJSON(this.setsFile, this.lib); }
  putSet(set) {
    if (!set || !set.id) return null;
    set.updated = Date.now();
    const i = this.lib.sets.findIndex((x) => x.id === set.id);
    if (i >= 0) this.lib.sets[i] = set; else this.lib.sets.unshift(set);
    this.saveLib(); this.gcMedia(); this.onEvent('sets', this.lib.sets.length);
    return set;
  }
  delSet(id) { this.lib.sets = this.lib.sets.filter((x) => x.id !== id); this.saveLib(); this.gcMedia(); return true; }
  setMemes(m) { this.lib.memes = { ok: Array.isArray(m?.ok) ? m.ok : [], no: Array.isArray(m?.no) ? m.no : [] }; this.saveLib(); this.gcMedia(); return this.lib.memes; }
  publicLib() { return { sets: this.lib.sets.filter((x) => x.published && ((x.qs && x.qs.length) || (x.kind === 'lesson' && x.slides && x.slides.length))), memes: this.lib.memes }; }
  saveMedia(buf) {
    buf = Buffer.from(buf);
    if (buf.length > 80 * 1024 * 1024) throw new Error('Tệp quá lớn (tối đa 80 MB)');
    const ext = sniff(buf); if (!ext) throw new Error('Chỉ hỗ trợ ảnh PNG/JPG/GIF/WEBP và video MP4/WEBM');
    const f = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16) + '.' + ext;
    fs.mkdirSync(this.mediaDir, { recursive: true });
    const p = path.join(this.mediaDir, f); if (!fs.existsSync(p)) fs.writeFileSync(p, buf);
    return { f, k: kindOf(f) };
  }
  gcMedia() { // xoá tệp không còn dùng (chừa tệp mới tải lên trong 6 giờ, có thể chưa lưu vào đề)
    try {
      const used = mediaRefs(this.lib);
      for (const f of fs.readdirSync(this.mediaDir)) { const p = path.join(this.mediaDir, f); if (!used.has(f) && Date.now() - fs.statSync(p).mtimeMs > 6 * 3600e3) fs.unlinkSync(p); }
    } catch {}
  }

  // ======================= ĐẤU TRƯỜNG (thi đấu trực tiếp) =======================
  // Chế độ: classic (cả lớp cùng câu, kiểu Kahoot) · team (đấu đội) · hacker · cafe · mastery (đỉnh cao tinh thông)
  // 3 chế độ cuối: mỗi em tự làm theo tốc độ riêng trong thời gian giới hạn
  arenaCreate({ title, qs, time, mode, dur, teams }) {
    if (!Array.isArray(qs) || !qs.length) throw new Error('Chưa có câu hỏi');
    let code; do { code = String(100000 + crypto.randomInt(900000)); } while (this.arena && this.arena.code === code);
    mode = ['classic', 'team', 'tug', 'hacker', 'cafe', 'mastery'].includes(mode) ? mode : 'classic';
    this.arena = { code, title: String(title || 'Đấu trường IC3').slice(0, 80), time: Math.max(5, Math.min(120, +time || 20)), qs: qs.slice(0, 60), qi: -1, phase: 'lobby', players: new Map(), qStart: 0, deadline: 0, created: Date.now(), saved: false,
      mode, self: SELF_MODES.includes(mode), dur: Math.max(1, Math.min(30, +dur || 5)), nTeams: mode === 'team' ? Math.max(2, Math.min(4, +teams || 2)) : mode === 'tug' ? 2 : 0, endAt: 0 };
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  arenaJoin(d, ip) {
    const A = this.arena; const name = normName(d.name), cls = normName(d.class).toUpperCase();
    if (!A || String(d.code || '').trim() !== A.code) return { ok: false, msg: 'Mã phòng không đúng hoặc phòng đã đóng.' };
    if (!name || !cls) return { ok: false, msg: 'Thiếu họ tên hoặc lớp.' };
    const key = name.toLowerCase() + '|' + cls;
    let p = [...A.players.values()].find((x) => x.key === key);
    if (!p) {
      if (A.phase === 'end') return { ok: false, msg: 'Trận đấu đã kết thúc.' };
      if (A.players.size >= 80) return { ok: false, msg: 'Phòng đã đủ người.' };
      p = { pid: crypto.randomUUID(), key, name, class: cls, look: d.look && typeof d.look === 'object' ? d.look : {}, score: 0, streak: 0, correct: 0, answers: {}, ip, seen: Date.now(), joined: Date.now() };
      A.players.set(p.pid, p);
      if (A.self) selfInit(A, p);
      if (A.nTeams && A.teamsSet) { const c = Array.from({ length: A.nTeams }, (_, i) => [...A.players.values()].filter((x) => x.team === i).length); p.team = c.indexOf(Math.min(...c)); }
    } else if (d.look && typeof d.look === 'object') p.look = d.look;
    p.seen = Date.now();
    this.onEvent('arena', this.arenaTeacherState());
    return { ok: true, pid: p.pid, code: A.code, title: A.title };
  }
  arenaGrade(q, a) {
    if (a === undefined || a === null) return false;
    try {
      switch (q.t) {
        case 'one': case 'drop': return a === q.a;
        case 'multi': return Array.isArray(a) && a.length === q.a.length && q.a.every((x) => a.includes(x));
        case 'yesno': return Array.isArray(a) && a.length === q.a.length && a.every((x, i) => x === q.a[i]);
        case 'match': return Array.isArray(a) && a.length === q.a.length && a.every((x, i) => q.R[x] !== undefined && String(q.R[x]).trim() === String(q.R[q.a[i]]).trim()); // vế phải trùng chữ coi như một
        case 'order': return Array.isArray(a) && a.length === q.items.length && a.every((x, i) => x === i);
        case 'hot': return !!a && a.id === (q.img ? 'box' : q.a);
      }
    } catch {}
    return false;
  }
  arenaAnswer(d) {
    const A = this.arena; if (!A || d.code !== A.code) return { ok: false, msg: 'Phòng đã đóng.' };
    const p = A.players.get(d.pid); if (!p) return { ok: false, kicked: true };
    if (A.self) { const r = this.selfAction(A, p, d); this.onEvent('arena', this.arenaTeacherState()); return r; }
    this.arenaTick();
    if (A.phase !== 'question' || +d.qi !== A.qi) return { ok: false, msg: 'Hết giờ trả lời câu này.' };
    if (p.answers[A.qi]) return { ok: true, dup: true };
    const now = Date.now(); if (now < A.qStart) return { ok: false, msg: 'Câu hỏi chưa bắt đầu.' };
    const q = A.qs[A.qi], ok = this.arenaGrade(q, d.ans);
    const el = Math.min(1, (now - A.qStart) / (A.time * 1000));
    p.streak = ok ? p.streak + 1 : 0;
    const pts = ok ? 500 + Math.round(500 * (1 - el)) + (p.streak >= 3 ? 100 : 0) : 0;
    p.answers[A.qi] = { ans: d.ans, ok, pts, t: now - A.qStart }; p.score += pts; if (ok) p.correct++; p.seen = now;
    this.arenaTick(); this.onEvent('arena', this.arenaTeacherState());
    return { ok: true };
  }
  // hành động trong các chế độ tự làm (trả lời, mở rương, hack, phục vụ khách, nâng cấp…)
  selfAction(A, p, d) { const prev = p.reward, r = this.selfAction0(A, p, d); if (p.reward !== prev && p.reward) p.rewardN = (p.rewardN || 0) + 1; return r; }
  selfAction0(A, p, d) {
    if (A.phase !== 'play') return { ok: false, msg: A.phase === 'lobby' ? 'Trận đấu chưa bắt đầu.' : 'Trận đấu đã kết thúc.' };
    const seq = +d.qi || 0; if (seq <= (p.lastSeq || 0)) return { ok: true, dup: true }; p.lastSeq = seq; p.seen = Date.now();
    const a = d.ans && typeof d.ans === 'object' ? d.ans : {};
    if (a.k === 'a') {
      if (p.pend && A.mode === 'hacker') return { ok: false, msg: 'Hãy chọn rương trước đã.' };
      if (p.done || p.cur < 0 || +a.i !== p.cur) return { ok: true, dup: true };
      const q = A.qs[p.cur], ok = this.arenaGrade(q, a.a); p.answered = (p.answered || 0) + 1;
      p.streak = ok ? p.streak + 1 : 0; if (ok) p.correct++;
      p.last = { ok, qi: p.cur, n: p.qn };
      if (A.mode === 'mastery') { if (ok) { if (!p.mast.includes(p.cur)) p.mast.push(p.cur); p.score += 100 + Math.min(5, p.streak) * 20; } else { p.queue.splice(Math.min(p.queue.length, 3), 0, p.cur); } }
      if (A.mode === 'hacker' && ok) p.pend = { t: 'chest', opts: [0, 1, 2].map(() => chestReward(p)) };
      if (A.mode === 'cafe' && ok) { const it = Math.floor(Math.random() * CAFE.length), g = 3 + 2 * (p.up.stove || 0); p.stock[it] = (p.stock[it] || 0) + g; p.last.food = { it, g }; }
      nextQ(A, p); return { ok: true };
    }
    if (A.mode === 'hacker') {
      if (a.k === 'setpw' && !p.pwPicked && p.pwOpts.includes(a.w)) { p.pw = a.w; p.pwPicked = true; return { ok: true }; }
      if (a.k === 'chest' && p.pend && p.pend.t === 'chest') { const opts = p.pend.opts, c = Math.max(0, Math.min(2, +a.c || 0)), r = opts[c]; p.pend = null; p.reward = { ...applyChest(p, r), all: opts.map((o) => ({ t: o.t, v: o.v })), pick: c }; /* như Blooket: lật cả 3 ổ cho em thấy */ if (r.t === 'hack') p.pend = { t: 'hack' }; return { ok: true }; }
      if (a.k === 'hack' && p.pend && p.pend.t === 'hack') { const T = A.players.get(a.p); if (!T || T === p) { p.pend = null; p.reward = { txt: 'Bỏ qua lượt hack.' }; return { ok: true }; } const tried = p.tried[T.pid] || [], opts = shuffleA([T.pw, ...shuffleA(PW.filter((w) => w !== T.pw && !tried.includes(w))).slice(0, 2)]); p.pend = { t: 'pw', target: T.pid, tname: T.name, opts }; return { ok: true }; }
      if (a.k === 'pw' && p.pend && p.pend.t === 'pw') { const T = A.players.get(p.pend.target); p.pend = null; if (T && a.w === T.pw) { const n = Math.min(T.score, Math.max(1, Math.round(T.score * (0.2 + Math.random() * 0.15)))); T.score -= n; p.score += n; p.reward = { txt: `💻 Hack thành công! Lấy được ${n} ₿ của ${T.name}.`, good: true }; T.alert = { txt: `⚠️ ${p.name} đã hack em và lấy mất ${n} ₿!`, at: Date.now() }; } else { if (T) (p.tried[T.pid] = p.tried[T.pid] || []).push(a.w); p.reward = { txt: `🔒 Sai mật khẩu – “${a.w}” không phải mật khẩu của ${T ? T.name : 'bạn ấy'}!` }; } return { ok: true }; }
    }
    if (A.mode === 'cafe') {
      if (a.k === 'serve') { const c = p.cust.find((x) => x.id === a.id); if (!c) return { ok: true }; if ((p.stock[c.it] || 0) < c.n) return { ok: false, msg: 'Chưa đủ món – trả lời đúng để có thêm món nhé!' }; p.stock[c.it] -= c.n; const pay = Math.round(c.pay * (1 + 0.3 * (p.up.sign || 0))); p.score += pay; p.reward = { txt: `☕ Phục vụ xong! +${pay} 💰`, good: true }; p.cust = p.cust.filter((x) => x !== c).concat(newCust(p)); return { ok: true }; }
      if (a.k === 'buy' && CAFE_UP[a.u]) { const lv = p.up[a.u] || 0, cost = CAFE_UP[a.u].cost[lv]; if (cost === undefined) return { ok: false, msg: 'Đã nâng cấp tối đa.' }; if (p.score < cost) return { ok: false, msg: 'Chưa đủ tiền.' }; p.score -= cost; p.up[a.u] = lv + 1; if (a.u === 'table') p.cust.push(newCust(p)); p.reward = { txt: `⬆️ Đã nâng cấp ${CAFE_UP[a.u].name}!`, good: true }; return { ok: true }; }
    }
    return { ok: true };
  }
  arenaTick() {
    const A = this.arena; if (!A) return;
    if (A.phase === 'play') { const ps = [...A.players.values()]; if (Date.now() > A.endAt || (A.mode === 'mastery' && ps.length && ps.every((p) => p.done))) this.arenaEnd(); return; }
    if (A.phase !== 'question') return;
    const active = [...A.players.values()].filter((p) => Date.now() - p.seen < 15000);
    const all = active.length > 0 && active.every((p) => p.answers[A.qi]);
    if (Date.now() > A.deadline || all) { A.phase = 'reveal'; A.revealAt = Date.now(); this.onEvent('arena', this.arenaTeacherState()); }
  }
  arenaNext() {
    const A = this.arena; if (!A) return null;
    if (A.self) { if (A.phase === 'lobby') { A.phase = 'play'; A.startAt = Date.now(); A.endAt = Date.now() + A.dur * 60000; for (const p of A.players.values()) selfInit(A, p, true); } else if (A.phase === 'play') return this.arenaEnd(); this.onEvent('arena', this.arenaTeacherState()); return this.arenaTeacherState(); }
    if (A.phase === 'lobby' && A.nTeams) assignTeams(A);
    this.arenaTick();
    if (A.phase === 'question') { A.phase = 'reveal'; A.revealAt = Date.now(); }
    else if (A.qi + 1 >= A.qs.length) return this.arenaEnd();
    else { A.qi++; A.phase = 'question'; A.qStart = Date.now() + (A.mode === 'tug' && A.qi === 0 ? 10500 : 3500) /* câu đầu kéo co: chờ màn giới thiệu 2 đội */; A.deadline = A.qStart + A.time * 1000 + 800; }
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  arenaEnd() {
    const A = this.arena; if (!A) return null;
    A.phase = 'end';
    if (!A.saved && (A.qi >= 0 || A.self)) {
      A.saved = true; const n = A.qi + 1;
      if (A.self) for (const p of A.players.values()) this.addResult({ id: `arena-${A.code}-${p.pid}`, name: p.name, class: p.class, school: '', level: 0, testId: 'ARENA-' + A.code, testTitle: `Đấu trường (${MODE_NAME[A.mode]}): ` + A.title, mode: 'arena', score: p.answered ? Math.round((p.correct / p.answered) * 1000) : 0, correct: p.correct, total: p.answered || 0, duration: Math.round((Date.now() - A.created) / 1000), xp: Math.min(60, p.correct * 3), domains: {}, qids: [], wrong: [], at: Date.now() }, p.ip);
      else for (const p of A.players.values()) this.addResult({ id: `arena-${A.code}-${p.pid}`, name: p.name, class: p.class, school: '', level: 0, testId: 'ARENA-' + A.code, testTitle: 'Đấu trường: ' + A.title, mode: 'arena', score: Math.round((p.correct / n) * 1000), correct: p.correct, total: n, duration: Math.round((Date.now() - A.created) / 1000), xp: Math.round(p.score / 50), domains: {}, qids: A.qs.slice(0, n).map((q) => q.id), wrong: A.qs.slice(0, n).filter((q, i) => !(p.answers[i] && p.answers[i].ok)).map((q) => q.id), at: Date.now() }, p.ip);
    }
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  arenaKick(pid) { if (this.arena) { this.arena.players.delete(pid); this.onEvent('arena', this.arenaTeacherState()); } return this.arenaTeacherState(); }
  arenaClose() { this.arena = null; this.onEvent('arena', null); return null; }
  arenaRanked() { const A = this.arena; return [...A.players.values()].sort((a, b) => (A.mode === 'mastery' ? (b.mast ? b.mast.length : 0) - (a.mast ? a.mast.length : 0) || (a.done && b.done ? a.doneAt - b.doneAt : 0) : 0) || b.score - a.score || a.joined - b.joined); }
  arenaDist() {
    const A = this.arena, q = A.qs[A.qi]; if (!q) return null;
    const ps = [...A.players.values()], ans = ps.filter((p) => p.answers[A.qi]);
    const d = { answered: ans.length, right: ans.filter((p) => p.answers[A.qi].ok).length, n: ps.length };
    if (q.t === 'one') d.opts = q.o.map((_, i) => ans.filter((p) => p.answers[A.qi].ans === i).length);
    return d;
  }
  arenaTeacherState() {
    const A = this.arena; if (!A) return null;
    this.arenaTick();
    const now = Date.now(), q = A.qs[A.qi] || null;
    return { code: A.code, title: A.title, phase: A.phase, qi: A.qi, total: A.qs.length, time: A.time, startIn: Math.max(0, A.qStart - now), timeLeft: Math.max(0, A.deadline - now), q, dist: q ? this.arenaDist() : null,
      cloud: this.cloudStatus ? this.cloudStatus() : null, mode: A.mode, self: A.self, endIn: A.phase === 'play' ? Math.max(0, A.endAt - now) : 0, dur: A.dur, teams: teamStand(A),
      players: this.arenaRanked().map((p, i) => ({ pid: p.pid, name: p.name, class: p.class, look: p.look, score: p.score, correct: p.correct, rank: i + 1, team: p.team, answeredN: p.answered || 0, mast: p.mast ? p.mast.length : 0, done: !!p.done, stock: p.stock ? Object.values(p.stock).reduce((a, b) => a + b, 0) : 0, online: now - p.seen < 15000, net: p.ip === 'internet' ? 'web' : 'lan', answered: !!p.answers[A.qi], last: p.answers[A.qi] || null })) };
  }
  arenaStudentState(code, pid) {
    const A = this.arena; if (!A || A.code !== String(code)) return { ok: false, closed: true, msg: 'Phòng đã đóng.' };
    const p = A.players.get(pid); if (!p) return { ok: false, kicked: true, msg: 'Em không còn trong phòng.' };
    p.seen = Date.now();
    const s = this.arenaPub(p); s.me = this.arenaMe(p); return s;
  }
  // phần trạng thái giống nhau cho mọi học sinh (dùng cho LAN và cho Firebase)
  arenaPub(meP) {
    const A = this.arena; this.arenaTick();
    const now = Date.now(), ranked = this.arenaRanked();
    const pub = (x, i) => ({ pid: x.pid, name: x.name, class: x.class, look: x.look, score: x.score, rank: i + 1, me: x === meP, team: x.team, mast: x.mast ? x.mast.length : undefined, done: x.done || undefined });
    const s = { ok: true, code: A.code, title: A.title, phase: A.phase, qi: A.qi, total: A.qs.length, time: A.time, startIn: Math.max(0, A.qStart - now), timeLeft: Math.max(0, A.deadline - now), n: ranked.length, mode: A.mode, self: A.self, endIn: A.phase === 'play' ? Math.max(0, A.endAt - now) : 0, teams: teamStand(A) };
    if (A.phase === 'play') s.top = ranked.slice(0, 12).map(pub);
    if (A.phase === 'lobby' || A.phase === 'end') s.players = ranked.slice(0, 80).map(pub);
    else if (!s.top) s.top = ranked.slice(0, 5).map(pub);
    if ((A.phase === 'question' && now >= A.qStart) || A.phase === 'reveal') { const q = { ...A.qs[A.qi] }; if (A.phase === 'question') delete q.a; s.q = q; }
    if (A.phase === 'question' && now < A.qStart) s.qType = A.qs[A.qi].t;
    if (A.phase === 'reveal') s.dist = this.arenaDist();
    if (A.mode === 'tug') s.roster = ranked.slice(0, 16).map((x) => ({ pid: x.pid, name: x.name, look: x.look, team: x.team })); // nhân vật 2 đội cho sân kéo co 3D
    return s;
  }
  arenaMe(p) {
    const A = this.arena, rank = this.arenaRanked().indexOf(p) + 1;
    if (A.self) return selfMe(A, p, rank, this.arenaRanked());
    return { pid: p.pid, score: p.score, rank, streak: p.streak, correct: p.correct, team: p.team, answered: !!p.answers[A.qi], last: A.phase === 'reveal' || A.phase === 'end' ? (p.answers[A.qi] ? { ok: p.answers[A.qi].ok, pts: p.answers[A.qi].pts } : { ok: false, pts: 0, none: true }) : null };
  }
  // ---------- IT Island: các bạn cùng lớp thấy nhau ----------
  worldSync(d) {
    if (!d || typeof d.id !== 'string' || !d.st) return { ok: false };
    const now = Date.now(), room = String(d.c || '').toUpperCase().slice(0, 12) || '?';
    this.world = this.world || new Map(); this.inbox = this.inbox || new Map();
    if (!this.world.has(room)) this.world.set(room, new Map());
    const R = this.world.get(room), id = d.id.slice(0, 40);
    const p = R.get(id) || { lv: 0 };
    p.n = String(d.n || '').slice(0, 50); p.st = d.st; p.t = now;
    if (d.L && typeof d.L === 'object') { p.L = d.L; p.lv = now; }
    R.set(id, p);
    for (const ev of Array.isArray(d.ev) ? d.ev.slice(0, 10) : []) {
      if (!ev || typeof ev.to !== 'string') continue;
      const q = this.inbox.get(ev.to) || []; q.push({ from: id, n: p.n, type: String(ev.type).slice(0, 12), data: ev.data, at: now }); this.inbox.set(ev.to, q.slice(-20));
    }
    const known = d.known || {}, players = [];
    for (const [oid, o] of R) {
      if (now - o.t > 10000) { R.delete(oid); continue; }
      if (oid === id || !o.L) continue;
      players.push({ id: oid, n: o.n, st: o.st, lv: o.lv, L: known[oid] === o.lv ? undefined : o.L });
    }
    const ev = (this.inbox.get(id) || []).filter((e) => now - e.at < 15000); this.inbox.delete(id);
    return { ok: true, via: 'lan', players, ev };
  }
  saveCfg() { writeJSON(path.join(this.dir, 'teacher.json'), this.cfg); }
  get running() { return !!this.server; }
  info() { return { running: this.running, port: HTTP_PORT, ips: lanIPs().map((x) => x.address), room: this.cfg.room, teacher: this.cfg.teacher, count: this.results.length, online: [...this.online.values()].filter((s) => Date.now() - s.at < 60000) }; }
  addResult(r, ip) {
    const rec = {
      id: r.id || crypto.randomUUID(), name: normName(r.name), class: normName(r.class).toUpperCase(), school: normName(r.school), level: +r.level === 0 ? 0 : +r.level || 1,
      testId: String(r.testId || ''), testTitle: String(r.testTitle || '').slice(0, 120), mode: String(r.mode || ''), domainId: r.domainId ?? null,
      score: Math.max(0, Math.min(1000, Math.round(+r.score || 0))), correct: +r.correct || 0, total: +r.total || 0, duration: +r.duration || 0, xp: +r.xp || 0,
      domains: r.domains && typeof r.domains === 'object' ? r.domains : {}, wrong: Array.isArray(r.wrong) ? r.wrong.slice(0, 200).map(String) : [], qids: Array.isArray(r.qids) ? r.qids.slice(0, 200).map(String) : [],
      at: +r.at || Date.now(), receivedAt: Date.now(), ip: ip || '',
      u: String(r.u || '').slice(0, 60), setId: String(r.setId || '').slice(0, 60), subject: String(r.subject || '').slice(0, 30), // để lọc theo tài khoản, xem lại bài làm
      ans: Array.isArray(r.ans) ? JSON.parse(JSON.stringify(r.ans.slice(0, 200))) : undefined,
    };
    if (!rec.name || !rec.class) return null;
    // không tin số liệu máy HS tự khai: kẹp trong giới hạn hợp lệ, đề có trên máy GV thì total ≤ số câu thật
    const set = rec.setId && this.lib && this.lib.sets ? this.lib.sets.find((x) => x.id === rec.setId) : null;
    const cl = (v, hi) => Math.max(0, Math.min(hi, Math.round(+v || 0)));
    rec.total = cl(rec.total, set && set.qs && set.qs.length ? set.qs.length : 500); rec.correct = cl(rec.correct, rec.total);
    const off = isOfficial(set), g = set && regrade(set, rec.qids, rec.ans, off); // đề của thầy cô: chấm lại bằng đáp án trên máy GV
    if (g) Object.assign(rec, { correct: g.correct, total: g.total, score: g.score, wrong: g.wrong, xp: g.xp, graded: 'host' });
    else if (off) Object.assign(rec, { correct: 0, score: 0, xp: 0 }); // đề chính thức mà không chấm được: không tin điểm máy HS
    rec.xp = cl(rec.xp, 1000); rec.duration = cl(rec.duration, 864e5); if (rec.at > Date.now() + 6e4) rec.at = Date.now();
    if (JSON.stringify(rec.domains).length > 5000) rec.domains = {};
    if (this.results.some((x) => x.id === rec.id)) return 'dup'; // gửi lại do mất mạng: bỏ qua bản trùng
    // chống bắn kết quả liên tục bằng id mới: cùng HS + cùng bài trong 5 giây coi là trùng
    const who = (rec.u || rec.name.toLowerCase()) + '|' + rec.class + '|' + rec.testId + '|' + rec.mode;
    if (this.results.some((x) => rec.receivedAt - x.receivedAt < 5000 && (x.u || x.name.toLowerCase()) + '|' + x.class + '|' + x.testId + '|' + x.mode === who)) return 'dup';
    // đề chính thức: chỉ báo điểm cho HS tối đa `tries` lần (mặc định 3) – chống dò đáp án bằng nộp thử
    // shortcut: tên/lớp do HS khai nên đổi tên vẫn nộp thêm được (GV thấy hết trong sổ), khi có phiên LAN theo tài khoản thì khoá theo u
    if (off && g) { const n = this.results.filter((x) => x.setId === rec.setId && x.graded && (x.u || x.name.toLowerCase()) + '|' + x.class === (rec.u || rec.name.toLowerCase()) + '|' + rec.class).length; rec.show = n < (+set.tries || 3); }
    this.results.push(rec); writeJSON(this.file, this.results);
    this.onEvent('result', rec);
    return rec;
  }
  leaderboard(cls, period, kind) {
    const wk = weekKey(Date.now());
    const map = new Map();
    if (kind === 'typing') { // xếp hạng gõ phím: tốc độ tốt nhất (từ/phút), cùng độ chính xác
      for (const r of this.results) { if (r.mode !== 'typing' || (cls && r.class !== cls) || (period === 'week' && weekKey(r.at) !== wk)) continue; const k = r.name.toLowerCase() + '|' + r.class, e = map.get(k); if (!e || r.score > e.wpm || (r.score === e.wpm && r.correct > e.acc)) map.set(k, { name: r.name, class: r.class, wpm: r.score, acc: r.correct, at: r.at }); }
      return [...map.values()].sort((a, b) => b.wpm - a.wpm || b.acc - a.acc).slice(0, 50);
    }
    for (const r of this.results) {
      if (r.mode === 'typing') continue; // kết quả gõ phím có bảng riêng
      if (cls && r.class !== cls) continue;
      if (period === 'week' && weekKey(r.at) !== wk) continue;
      const k = r.name.toLowerCase() + '|' + r.class;
      const e = map.get(k) || { name: r.name, class: r.class, xp: 0, tests: 0, best: 0 };
      e.xp += r.xp; e.tests++; e.best = Math.max(e.best, r.score); map.set(k, e);
    }
    return [...map.values()].sort((a, b) => b.xp - a.xp).slice(0, 50);
  }
  start() {
    if (this.server) return this.info();
    this.server = http.createServer((req, res) => this.handle(req, res));
    this.server.on('error', (e) => { this.onEvent('error', String(e.message)); this.stop(); });
    this.server.listen(HTTP_PORT, '0.0.0.0');
    // phát tín hiệu mỗi 2 giây để máy học sinh tự tìm thấy
    this.udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    this.udp.on('error', () => {});
    this.udp.bind(() => { try { this.udp.setBroadcast(true); } catch {} });
    const send = () => {
      const msg = Buffer.from(JSON.stringify({ magic: MAGIC, port: HTTP_PORT, room: this.cfg.room, teacher: this.cfg.teacher }));
      for (const ip of lanIPs()) { try { this.udp.send(msg, UDP_PORT, broadcastOf(ip.address, ip.netmask)); } catch {} }
      try { this.udp.send(msg, UDP_PORT, '255.255.255.255'); } catch {}
    };
    this.beacon = setInterval(send, 2000); send();
    this.cfg.autoStart = true; this.saveCfg();
    this.onEvent('state', this.info());
    return this.info();
  }
  stop(manual) {
    if (this.server) { try { this.server.close(); } catch {} this.server = null; }
    if (this.udp) { try { this.udp.close(); } catch {} this.udp = null; }
    clearInterval(this.beacon); this.beacon = null;
    if (manual) { this.cfg.autoStart = false; this.saveCfg(); }
    this.onEvent('state', this.info());
  }
  handle(req, res) {
    const ip = (req.socket.remoteAddress || '').replace('::ffff:', '');
    const json = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(v)); };
    const u = new URL(req.url, 'http://x');
    if (req.method === 'GET' && u.pathname === '/api/ping') return json(200, { ok: true, magic: MAGIC, room: this.cfg.room, teacher: this.cfg.teacher });
    if (req.method === 'GET' && u.pathname === '/api/sets') { const L = this.publicLib(); return json(200, { ok: true, ...L, sets: L.sets.map((x) => (isOfficial(x) ? hideAnswers(x) : x)) }); }
    if (req.method === 'GET' && u.pathname === '/api/cfg') return json(200, { ok: true, season: this.cfg.season || 'auto' });
    if (req.method === 'GET' && u.pathname.startsWith('/media/')) {
      const f = u.pathname.slice(7); const p = path.join(this.mediaDir, f);
      if (!MEDIA_RE.test(f) || !fs.existsSync(p)) return json(404, { ok: false });
      res.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()], 'Content-Length': fs.statSync(p).size });
      return fs.createReadStream(p).pipe(res);
    }
    if (req.method === 'GET' && u.pathname === '/api/arena/state') return json(200, this.arenaStudentState(u.searchParams.get('code'), u.searchParams.get('pid')));
    if (req.method === 'POST' && u.pathname === '/api/login') { let body = ''; req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); }); req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } json(200, this.acc ? this.acc.lanLogin(d) : { ok: false }); }); return; }
    if (req.method === 'POST' && (u.pathname === '/api/arena/join' || u.pathname === '/api/arena/answer')) {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 2e5) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } json(200, u.pathname.endsWith('join') ? this.arenaJoin(d, ip) : this.arenaAnswer(d)); });
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/world') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 3e4) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } json(200, this.worldSync(d)); });
      return;
    }
    if (req.method === 'GET' && u.pathname === '/api/leaderboard') return json(200, { ok: true, rows: this.leaderboard((u.searchParams.get('class') || '').toUpperCase(), u.searchParams.get('period'), u.searchParams.get('kind')) });
    if (req.method === 'POST' && (u.pathname === '/api/result' || u.pathname === '/api/hello')) {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => {
        let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); }
        const name = normName(d.name), cls = normName(d.class).toUpperCase();
        if (name && cls) { this.online.set(name.toLowerCase() + '|' + cls, { name, class: cls, ip, activity: String(d.activity || '').slice(0, 120), at: Date.now() }); this.onEvent('online', this.info().online); }
        if (u.pathname === '/api/hello') return json(200, { ok: true });
        const r = this.addResult(d, ip), x = typeof r === 'object' ? r : r === 'dup' ? this.results.find((y) => y.id === d.id) : null;
        json(r ? 200 : 400, { ok: !!r, g: x && x.graded && x.show !== false ? { correct: x.correct, total: x.total, score: x.score, xp: x.xp } : null });
      });
      return;
    }
    json(404, { ok: false });
  }
}

// ======================= MÁY HỌC SINH =======================
class StudentClient {
  constructor(dataDir, onEvent) {
    this.dir = dataDir; this.onEvent = onEvent || (() => {});
    this.outboxFile = path.join(dataDir, 'outbox.json');
    this.outbox = readJSON(this.outboxFile, []);
    this.cfg = readJSON(path.join(dataDir, 'client.json'), { manualHost: '' });
    this.teacher = null; // {host, port, room, teacher, at}
    this.sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    this.sock.on('error', () => {});
    this.sock.on('message', (msg, rinfo) => {
      try { const d = JSON.parse(String(msg)); if (d.magic !== MAGIC) return; const was = this.teacher && this.teacher.host; this.teacher = { host: rinfo.address, port: d.port || HTTP_PORT, room: d.room, teacher: d.teacher, at: Date.now() }; if (was !== rinfo.address) { this.emit(); this.flush(); } else this.teacher.at = Date.now(); } catch {}
    });
    try { this.sock.bind(UDP_PORT); } catch {}
    this.timer = setInterval(() => { this.checkAlive(); this.flush(); }, 15000);
    if (this.cfg.manualHost) this.tryHost(this.cfg.manualHost);
  }
  status() { return { connected: !!(this.teacher && Date.now() - this.teacher.at < 20000), teacher: this.teacher, pending: this.outbox.length, manualHost: this.cfg.manualHost }; }
  emit() { this.onEvent('status', this.status()); }
  request(method, p, body, timeout = 4000) {
    return new Promise((resolve, reject) => {
      if (!this.teacher) return reject(new Error('Chưa kết nối máy giáo viên'));
      const data = body ? Buffer.from(JSON.stringify(body)) : null;
      const req = http.request({ host: this.teacher.host, port: this.teacher.port, path: p, method, timeout, headers: data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {} }, (res) => {
        let s = ''; res.on('data', (c) => (s += c)); res.on('end', () => { try { resolve(JSON.parse(s)); } catch { reject(new Error('Phản hồi lỗi')); } });
      });
      req.on('timeout', () => req.destroy(new Error('Hết thời gian chờ')));
      req.on('error', reject);
      if (data) req.write(data); req.end();
    });
  }
  async tryHost(host) {
    const prev = this.teacher;
    this.teacher = { host, port: HTTP_PORT, at: Date.now() };
    try { const r = await this.request('GET', '/api/ping'); if (r.magic !== MAGIC) throw new Error('x'); this.teacher = { host, port: HTTP_PORT, room: r.room, teacher: r.teacher, at: Date.now() }; this.emit(); this.flush(); return true; }
    catch { this.teacher = prev; if (prev) this.emit(); return false; }
  }
  async setManualHost(host) { this.cfg.manualHost = String(host || '').trim(); writeJSON(path.join(this.dir, 'client.json'), this.cfg); return this.cfg.manualHost ? this.tryHost(this.cfg.manualHost) : (this.emit(), true); }
  async checkAlive() {
    if (!this.teacher) { this.tryHost(this.cfg.manualHost || '127.0.0.1'); return; } // máy giáo viên chạy trên chính máy này cũng nhận được
    try { await this.request('GET', '/api/ping', null, 3000); this.teacher.at = Date.now(); } catch { if (Date.now() - this.teacher.at > 20000) { this.teacher = null; } }
    this.emit();
  }
  async submit(result) {
    result.id = result.id || crypto.randomUUID();
    this.outbox.push(result); writeJSON(this.outboxFile, this.outbox);
    await this.flush();
    return { sent: !this.outbox.some((r) => r.id === result.id), g: (this.graded || {})[result.id] || null, status: this.status() };
  }
  async flush() {
    if (!this.teacher || !this.outbox.length || this.flushing) return;
    this.flushing = true;
    try {
      while (this.outbox.length) {
        const r = this.outbox[0];
        const res = await this.request('POST', '/api/result', r);
        if (!res.ok && res.ok !== false) break;
        if (res.g) (this.graded = this.graded || {})[r.id] = res.g;
        this.outbox.shift(); writeJSON(this.outboxFile, this.outbox);
      }
    } catch { /* mất kết nối: giữ lại để gửi sau */ }
    this.flushing = false; this.emit();
  }
  async fetchSets() {
    const cacheFile = path.join(this.dir, 'sets-cache.json'), mdir = path.join(this.dir, 'media-cache');
    let lib = readJSON(cacheFile, null), fresh = false;
    if (this.teacher) {
      try {
        const r = await this.request('GET', '/api/sets', null, 10000);
        if (r.ok) {
          fs.mkdirSync(mdir, { recursive: true });
          for (const f of mediaRefs(r)) { const p = path.join(mdir, f); if (!fs.existsSync(p)) await this.download('/media/' + f, p).catch(() => {}); }
          lib = { sets: r.sets || [], memes: r.memes || { ok: [], no: [] }, at: Date.now(), from: this.teacher.teacher || '' };
          writeJSON(cacheFile, lib); fresh = true;
        }
      } catch {}
    }
    return { ...(lib || { sets: [], memes: { ok: [], no: [] } }), fresh, dir: mdir };
  }
  download(p, dest) {
    return new Promise((resolve, reject) => {
      const req = http.get({ host: this.teacher.host, port: this.teacher.port, path: p, timeout: 30000 }, (res) => {
        if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
        const tmp = dest + '.part', out = fs.createWriteStream(tmp);
        res.pipe(out); out.on('finish', () => { out.close(() => { fs.renameSync(tmp, dest); resolve(); }); }); out.on('error', reject);
      });
      req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject);
    });
  }
  // ----- đấu trường -----
  arenaBase() { return this.teacher ? `http://${this.teacher.host}:${this.teacher.port}/media/` : ''; }
  async arenaJoin(d) { try { return { ...(await this.request('POST', '/api/arena/join', d, 5000)), base: this.arenaBase() }; } catch (e) { return { ok: false, msg: this.teacher ? 'Không kết nối được máy giáo viên.' : 'Chưa kết nối máy giáo viên. Hãy kiểm tra mạng LAN của phòng máy.', net: true }; } }
  async arenaState(code, pid) { try { return { ...(await this.request('GET', `/api/arena/state?code=${encodeURIComponent(code)}&pid=${encodeURIComponent(pid)}`, null, 3000)), base: this.arenaBase() }; } catch { return { ok: false, net: true, msg: 'Mất kết nối máy giáo viên…' }; } }
  async arenaAnswer(d) { try { return await this.request('POST', '/api/arena/answer', d, 4000); } catch { return { ok: false, net: true, msg: 'Mất kết nối, đang thử lại…' }; } }
  async worldSync(d) { try { return await this.request('POST', '/api/world', d, 2500); } catch { return { ok: false, via: 'off' }; } }
  async hello(p) { try { await this.request('POST', '/api/hello', p, 2500); } catch {} }
  async leaderboard(cls, period, kind) { const r = await this.request('GET', `/api/leaderboard?class=${encodeURIComponent(cls || '')}&period=${period || 'all'}&kind=${kind || 'xp'}`); return r.rows || []; }
}

module.exports = { TeacherServer, StudentClient, lanIPs, HTTP_PORT, UDP_PORT, weekKey, sniff };
