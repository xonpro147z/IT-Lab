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
const { nextRow, boards } = require('./rank');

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
const { cid: cidOf, classKey } = require('./classkey');
const normName = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 60);

// ======================= MÁY GIÁO VIÊN =======================
// ---------- các chế độ đấu trường kiểu trò chơi ----------
const SELF_MODES = ['hacker', 'cafe', 'mastery', 'tug']; // kéo co: mỗi em tự trả lời liên tục, không chờ GV chuyển câu (câu kéo thả không bị hết giờ giữa chừng)
const MODE_NAME = { classic: 'Cổ điển', team: 'Đấu đội', tug: 'Kéo co', hacker: 'Hacker', cafe: 'Quán cà phê', mastery: 'Đỉnh cao tinh thông' };
const TEAMS = [['Đội Đỏ', '#ff3b30'], ['Đội Xanh', '#0a84ff'], ['Đội Vàng', '#ffcc00'], ['Đội Lục', '#34c759']];
const HK_UP = { miner: { name: 'Máy đào ₿', cost: [300, 700, 1500] }, fw: { name: 'Tường lửa (bị lấy ít hơn)', cost: [400, 900] }, shield: { name: 'Khiên chặn 1 lần hack', cost: [600] } };
const HK_CD = 12000, HK_GUARD = 30000, HK_PICK = 20000, HK_STEAL = 0.2, HK_SAME = 2; // sai: khoá 12 s · bị hack: bảo vệ 30 s · 20 s chọn mật khẩu · lấy 20% · tối đa 2 lần liền cùng 1 bạn
// mật khẩu giả lập (trùng hack.js PW) – không liên quan tài khoản thật
const HK_PW = ['CÁ VOI', 'MÈO CON', 'TÊN LỬA', 'BÁNH MÌ', 'SAO BĂNG', 'RỒNG LỬA', 'CẦU VỒNG', 'ROBOT', 'XE TĂNG', 'HOA SEN', 'KIM CƯƠNG', 'CHUỐI'];
function hkPw(A, p) { if (!p.pw && Date.now() > p.pwDue) p.pw = p.pwOpts[crypto.randomInt(p.pwOpts.length)]; return !!p.pw; } // hết giờ chọn: tự chọn ngẫu nhiên
// khôi phục hệ thống khi bị hack: máy chủ ra đề + giữ đáp án, máy em chỉ gửi kết quả
const HK_GAMES = ['wire', 'mem', 'bin', 'fw', 'sym'];
function hkFix(g) {
  g = g || HK_GAMES[crypto.randomInt(HK_GAMES.length)];
  if (g === 'wire') { const r = shuffleA([0, 1, 2, 3]); return { g, d: { r }, a: [0, 1, 2, 3].map((i) => r.indexOf(i)).join('') }; } // trái i nối cổng phải có màu i
  if (g === 'mem') { const C = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let w = ''; for (let i = 0; i < 5; i++) w += C[crypto.randomInt(C.length)]; return { g, d: { w }, a: w }; }
  if (g === 'bin') { const v = shuffleA([...Array(15)].map((_, i) => i + 1)).slice(0, 4); return { g, d: { b: v.map((x) => x.toString(2).padStart(4, '0')) }, a: v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('') }; }
  if (g === 'fw') { const o = shuffleA([...Array(9)].map((_, i) => i)).slice(0, 3 + crypto.randomInt(2)).sort((a, b) => a - b); return { g, d: { o }, a: o.join(',') }; }
  const S = shuffleA(['◆', '▲', '●', '■', '★', '♥']), L = shuffleA('ABCDEGHKLMNT'.split('')).slice(0, 6), code = [...Array(4)].map(() => crypto.randomInt(6));
  return { g: 'sym', d: { t: S.map((x, i) => [x, L[i]]), c: code.map((i) => S[i]) }, a: code.map((i) => L[i]).join('') };
}
const CAFE = ['🥖 Bánh mì', '🍜 Phở', '🧋 Trà sữa', '🍊 Nước cam', '🍩 Bánh rán'];
const CAFE_UP = { stove: { name: 'Bếp to', cost: [40, 90, 180] }, sign: { name: 'Biển hiệu', cost: [60, 140, 280] }, table: { name: 'Thêm bàn', cost: [80, 200] }, decor: { name: 'Trang trí quán', cost: [50, 120, 250] }, menu: { name: 'Món mới', cost: [70, 160] } };
const CAFE_START = 3; // mở sẵn 3 món đầu, "Món mới" mở thêm Phở, Bánh rán
// khách hết kiên nhẫn thì bỏ đi (giảm độ hài lòng), chỗ trống có khách mới
function cafeTick(p) { const now = Date.now(); for (const c of p.cust) if (now > c.until) { p.left = (p.left || 0) + 1; p.cust = p.cust.filter((x) => x !== c).concat(newCust(p)); p.mood = { id: c.id, at: now, bad: 1 }; } }
const shuffleA = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function selfInit(A, p, restart) {
  if (p.order && !restart) return;
  p.order = shuffleA(A.qs.map((_, i) => i)); p.qp = 0; p.qn = 0; p.cur = -1; p.score = 0; p.correct = 0; p.answered = 0; p.streak = 0; p.pend = null; p.reward = null; p.last = null; p.lastSeq = p.lastSeq || 0;
  if (A.mode === 'mastery') { p.queue = p.order.slice(); p.mast = []; p.done = false; p.seenQ = {}; p.firstN = 0; p.firstOk = 0; p.wrongN = 0; p.retryN = 0; p.boost = 0; p.hintN = 0; p.shield = 0; p.games = 0; }
  if (A.mode === 'hacker') { p.pwOpts = shuffleA(HK_PW).slice(0, 5); p.pw = null; p.pwDue = Math.max(Date.now(), A.qStart || 0) + HK_PICK; p.tried = {}; p.up = { miner: 0, fw: 0 }; p.shield = 0; p.hint = 0; p.hacks = 0; p.hackFail = 0; p.hackCd = 0; p.hitAt = 0; p.lock = null; p.fixes = 0; p.tgt = null; p.tgtN = 0; }
  if (A.mode === 'cafe') { p.stock = { 0: 2, 1: 2, 2: 2 }; p.up = {}; p.served = 0; p.left = 0; p.revenue = 0; p.cust = [newCust(p), newCust(p), newCust(p)]; }
  if (A.phase === 'play') nextQ(A, p);
}
// 5 chặng (chân núi · rừng · vách đá · tuyết · đỉnh) → 4 trạm nghỉ ở 20/40/60/80% số câu cần nắm vững
function mastCp(A, p) { const need = Math.max(1, Math.ceil(A.qs.length * (A.goal || 1))); return Math.min(4, Math.floor((p.mast.length / need) * 5)); }
// vật phẩm trạm nghỉ: không cái nào làm tăng độ cao – chỉ điểm/hỗ trợ (độ cao = số câu nắm vững)
const MT_ITEMS = { oxy: 'Bình oxy: +150 điểm', rope: 'Dây leo: lần sai tới không mất chuỗi', compass: 'La bàn: 3 câu đúng tới ×2 điểm', hint: 'Gợi ý: câu chọn đáp án tới bớt 1 phương án sai', shield: 'Khiên: lần sai tới không bị trừ điểm', gift: 'Tiếp tế đồng đội: tặng Dây leo cho bạn đang thấp nhất', game: 'Mini game: thêm tới 200 điểm' };
const MT_GAMES = ['flip', 'circle', 'jump', 'seq', 'pack', 'react'];
function mtRest(A) { return shuffleA(Object.keys(MT_ITEMS).filter((k) => k !== 'hint' || A.hint)).slice(0, 3); }
function nextQ(A, p) {
  p.qn = (p.qn || 0) + 1;
  if (A.mode === 'mastery') { while (p.queue.length && p.mast.includes(p.queue[0])) p.queue.shift(); if (!p.queue.length || p.mast.length >= Math.ceil(A.qs.length * (A.goal || 1))) { p.done = true; p.doneAt = Date.now(); p.cur = -1; return; } p.cur = p.queue.shift(); return; }
  if (p.qp >= p.order.length) { p.order = shuffleA(p.order); p.qp = 0; } // hết câu thì xáo lại, chơi tiếp đến hết giờ
  p.cur = p.order[p.qp++];
}
let custId = 0;
function newCust(p) { const it = crypto.randomInt(CAFE_START + ((p.up && p.up.menu) || 0)), n = 1 + crypto.randomInt(3), pat = Math.round((22000 + crypto.randomInt(18000)) * (1 + 0.25 * ((p.up && p.up.decor) || 0))); return { id: ++custId, it, n, pay: n * (8 + crypto.randomInt(6)) + (it >= CAFE_START ? 6 * n : 0), kind: crypto.randomInt(8), pat, until: Date.now() + pat }; }
function chestReward(p) {
  const k = 1 + 0.25 * ((p.up && p.up.miner) || 0), r = Math.random(); // máy đào: ₿ mỗi gói nhiều hơn
  if (r < 0.3) return { t: 'add', v: Math.round(100 * k) }; if (r < 0.48) return { t: 'add', v: Math.round(250 * k) }; if (r < 0.56) return { t: 'add', v: Math.round(500 * k) };
  if (r < 0.64) return { t: 'mul', v: 2 }; if (r < 0.72) return { t: 'shield' }; if (r < 0.8) return { t: 'hint' }; return { t: 'hack' };
}
const HK_MUL_MAX = 1500; // nhân đôi có trần: không để 1 gói quyết định cả trận
function applyChest(p, r) {
  if (r.t === 'add') { p.score += r.v; return { txt: `+${r.v} ₿`, good: true, r }; }
  if (r.t === 'none') return { txt: '🕳️ Ổ trống – không có gì!', r };
  if (r.t === 'mul') { const g = Math.min(HK_MUL_MAX, Math.max(50, Math.round(p.score * (r.v - 1)))); p.score += g; return { txt: `×${r.v} – nhân ₿! (+${g})`, good: true, r }; }
  if (r.t === 'shield') { if (p.shield) { p.score += 150; return { txt: '🛡️ Đã có khiên – đổi thành +150 ₿', good: true, r }; } p.shield = 1; return { txt: '🛡️ Nhận KHIÊN: chặn 1 lần bị hack', good: true, r }; }
  if (r.t === 'hint') { p.hint = (p.hint || 0) + 1; return { txt: '🔎 Nhận BỘ GIẢI MÃ: lần hack tới loại bớt 1 mật khẩu sai', good: true, r }; }
  if (r.t === 'lose') { const n = Math.round(p.score * r.v); p.score -= n; return { txt: `💥 Virus! Mất ${n} ₿`, r }; }
  return { txt: '💻 HACK! Chọn một bạn để đoán mật khẩu…', good: true, r };
}
function assignTeams(A) { shuffleA([...A.players.values()]).forEach((p, i) => (p.team = i % A.nTeams)); A.teamsSet = true; }
// Kéo co: dây ∈ [-1, 1], dương = về Đội Đỏ (team 0). Mỗi câu đúng kéo 1/(TUG_GOAL × số người của đội):
// đội đông hay vắng đều công bằng; cả đội mỗi em đúng ~TUG_GOAL câu (đội kia không kéo lại) là kéo dây qua vạch thắng.
const TUG_GOAL = 6, TUG_INTRO = 12500; // ms màn giới thiệu (tug3d.js: 2 × 3,6 s lia máy + 1,2 s VS + 3,8 s đếm ngược)
function tugPull(A, p) {
  const n = [...A.players.values()].filter((x) => x.team === p.team).length;
  A.rope = Math.max(-1, Math.min(1, (A.rope || 0) + (p.team === 0 ? 1 : -1) / (TUG_GOAL * Math.max(3, n))));
  A.pulls[p.team] = (A.pulls[p.team] || 0) + 1; p.pulls = (p.pulls || 0) + 1;
}
// đáp án của học sinh ảo: đúng thì lấy đáp án thật, sai thì chọn lệch (hoặc bỏ trống)
function botAns(q, ok) { if (!q) return null; if (!ok) return q.t === 'one' || q.t === 'drop' ? (q.a + 1) % Math.max(2, (q.o || []).length) : null; if (q.t === 'order') return q.items.map((_, i) => i); if (q.t === 'hot') return { id: q.img ? 'box' : q.a }; return q.a; }
const tugWin = (A) => (A.rope > 0.001 ? 0 : A.rope < -0.001 ? 1 : null);
function teamStand(A) {
  if (!A.nTeams) return null;
  const T = TEAMS.slice(0, A.nTeams).map(([name, color], i) => ({ i, name, color, n: 0, sum: 0 }));
  for (const p of A.players.values()) if (p.team !== undefined && T[p.team]) { T[p.team].n++; T[p.team].sum += p.score; }
  return T.map((t) => ({ ...t, avg: t.n ? Math.round(t.sum / t.n) : 0 })).sort((a, b) => b.avg - a.avg);
}
function selfMe(A, p, rank, ranked) {
  const q = p.cur >= 0 && A.qs[p.cur] ? { ...A.qs[p.cur] } : null; if (q) delete q.a;
  const me = { pid: p.pid, score: p.score, rank, streak: p.streak, correct: p.correct, answered: p.answered || 0, cur: p.cur, qn: p.qn, q, last: p.last ? { ok: p.last.ok, qn: p.last.n, q: A.qs[p.last.qi], food: p.last.food, cp: p.last.cp, item: p.last.item, saved: p.last.saved, retry: p.last.retry, shield: p.last.shield } : null, reward: p.reward ? { ...p.reward, n: p.rewardN || 0 } : null, pend: null, team: p.team };
  if (A.mode === 'hacker') {
    hkPw(A, p); me.pw = p.pw; me.pwOpts = p.pw ? null : p.pwOpts; me.pwLeft = Math.max(0, p.pwDue - Date.now()); me.hint = p.hint || 0; me.hackFail = p.hackFail; me.fixes = p.fixes; me.lock = p.lock ? { g: p.lock.g, d: p.lock.d, n: p.fixN || 0 } : null; me.alert = p.alert && Date.now() - p.alert.at < 8000 ? p.alert.txt : null; me.cd = Math.max(0, p.hackCd - Date.now()); me.shield = !!p.shield; me.hacks = p.hacks; me.up = Object.entries(HK_UP).map(([k, u]) => { const lv = k === 'shield' ? p.shield : p.up[k] || 0; return { k, name: u.name, lv, cost: u.cost[lv] ?? null }; });
    if (p.pend) me.pend = p.pend.t === 'chest' ? { t: 'chest' } : p.pend.t === 'hack' ? { t: 'hack', list: ranked.filter((x) => x !== p).map((x) => ({ pid: x.pid, name: x.name, score: x.score, look: x.look, lock: Date.now() - x.hitAt < HK_GUARD ? 'guard' : p.tgt === x.pid && p.tgtN >= HK_SAME ? 'same' : x.score <= 0 ? 'empty' : '' })) } : { t: 'pw', tname: p.pend.tname, opts: p.pend.opts, tried: p.tried[p.pend.target] || [] };
  }
  if (A.mode === 'cafe') { cafeTick(p); const now = Date.now(), nM = CAFE_START + (p.up.menu || 0); me.stock = CAFE.map((n, i) => ({ n, c: p.stock[i] || 0, lock: i >= nM })); me.cust = p.cust.map((c) => ({ id: c.id, it: c.it, n: c.n, pay: Math.round(c.pay * (1 + 0.3 * (p.up.sign || 0))), kind: c.kind, item: CAFE[c.it], left: Math.max(0, c.until - now), pat: c.pat })); me.stats = { served: p.served, left: p.left, revenue: p.revenue, happy: p.served + p.left ? Math.round((p.served / (p.served + p.left)) * 100) : 100 }; me.mood = p.mood && now - p.mood.at < 2500 ? p.mood : null; me.up = Object.entries(CAFE_UP).map(([k, u]) => ({ k, name: u.name, lv: p.up[k] || 0, cost: u.cost[p.up[k] || 0] ?? null })); }
  if (A.mode === 'tug') { me.team = p.team; me.pulls = p.pulls || 0; }
  if (A.mode === 'mastery') { me.mast = p.mast.length; me.total = A.qs.length; me.need = Math.ceil(A.qs.length * (A.goal || 1)); me.done = !!p.done; me.cp = p.cp || 0; me.rope = !!p.rope; me.shield = !!p.shield; me.boost = p.boost || 0; me.hintN = p.hintN || 0; me.firstN = p.firstN; me.firstOk = p.firstOk; me.wrongN = p.wrongN; me.retryN = p.retryN; me.games = p.games; me.alert = p.alert && Date.now() - p.alert.at < 8000 ? p.alert.txt : null; me.pend = p.pend ? { ...p.pend, names: p.pend.opts ? p.pend.opts.map((k) => MT_ITEMS[k]) : undefined } : null;
    if (q && p.hintN > 0 && p.hideQ === p.qn && q.t === 'one' && q.o.length > 2) { const A0 = A.qs[p.cur].a, w = q.o.map((_, i) => i).filter((i) => i !== A0); q.hide = [w[(p.qn * 7) % w.length]]; } // bớt 1 phương án sai, không lộ đáp án
    me.retries = p.queue.filter((i) => !p.mast.includes(i)).length; }
  return me;
}

class TeacherServer {
  constructor(dataDir, onEvent) {
    this.dir = dataDir; this.onEvent = onEvent || (() => {}); process.on('exit', () => { if (this._rt) this.flushRes(); });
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
  publicLib() { const F = this.cfg.libFrom || {}; return { sets: this.lib.sets.filter((x) => (!F[x.id] || F[x.id] === this.cfg.libUser) && x.published && /* đề tải về của giáo viên khác dùng chung máy: không phát cho lớp này */ ((x.qs && x.qs.length) || (x.kind === 'lesson' && x.slides && x.slides.length || (x.kind === 'office' && ((x.office || []).length || (x.officeCustom || []).length)) || (x.kind === 'notice' && !!x.notice)))), memes: this.lib.memes }; }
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
  arenaCreate({ title, qs, time, mode, dur, teams, nq, goal, map, hint, setId }) {
    if (!Array.isArray(qs) || !qs.length) throw new Error('Chưa có câu hỏi');
    let code; do { code = String(100000 + crypto.randomInt(900000)); } while (this.arena && this.arena.code === code);
    mode = ['classic', 'team', 'tug', 'hacker', 'cafe', 'mastery'].includes(mode) ? mode : 'classic';
    this.arena = { code, title: String(title || 'Đấu trường IC3').slice(0, 80), time: Math.max(5, Math.min(120, +time || 20)), qs: qs.slice(0, mode === 'mastery' && +nq > 0 ? Math.min(60, +nq) : 60), qi: -1, phase: 'lobby', players: new Map(), qStart: 0, deadline: 0, created: Date.now(), saved: false,
      mode, self: SELF_MODES.includes(mode), dur: Math.max(1, Math.min(30, +dur || 5)), nTeams: mode === 'team' ? Math.max(2, Math.min(4, +teams || 2)) : mode === 'tug' ? 2 : 0, endAt: 0, goal: [0.6, 0.8, 0.9, 1].includes(+goal) ? +goal : 1, hint: !!hint, setId: typeof setId === 'string' ? setId.slice(0, 80) : '', /* máy HS tự lấy meme của bộ đề này */ map: ['snow', 'volcano', 'jungle'].includes(map) ? map : 'snow', rope: 0, pulls: [0, 0] };
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  issueTok(u, a) { this.toks = this.toks || new Map(); const tok = crypto.randomBytes(18).toString('base64url'); this.toks.set(tok, { u, name: normName(a.name), cls: normName(a.cls).toUpperCase(), k: classKey(a.school, a.cls), s: normName(a.school), exp: Date.now() + 12 * 3600e3 }); if (this.toks.size > 2000) this.toks.delete(this.toks.keys().next().value); return tok; }
  sesOf(req) { const t = req.headers && req.headers['x-thl-tok']; const s = t && this.toks && this.toks.get(String(t)); if (!s) return null; if (s.exp < Date.now()) { this.toks.delete(String(t)); return null; } if (this.acc && this.acc.find && !this.acc.find(s.u)) { this.toks.delete(String(t)); return null; } return s; } // tài khoản bị xoá: phiên mất hiệu lực
  arenaJoin(d, ip) {
    const A = this.arena; const name = normName(d.name), cls = normName(d.class).toUpperCase();
    if (!A || String(d.code || '').trim() !== A.code) return { ok: false, msg: 'Mã phòng không đúng hoặc phòng đã đóng.' };
    if (!name || !cls) return { ok: false, msg: 'Thiếu họ tên hoặc lớp.' };
    const key = d.u ? 'u:' + d.u : name.toLowerCase() + '|' + cls; // có phiên: vào lại đúng người, không ai mạo danh bằng tên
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
    if (A.qStart && Date.now() < A.qStart) return { ok: false, msg: 'Chuẩn bị… sắp bắt đầu kéo!' };
    const seq = +d.qi || 0; if (seq <= (p.lastSeq || 0)) return { ok: true, dup: true }; p.lastSeq = seq; p.seen = Date.now();
    const a = d.ans && typeof d.ans === 'object' ? d.ans : {};
    if (a.k === 'a') {
      if (A.mode === 'hacker' && !hkPw(A, p)) return { ok: false, msg: 'Chọn mật khẩu bí mật trước đã.' };
      if (A.mode === 'hacker' && p.lock) return { ok: false, msg: 'Máy em đang bị hack – khôi phục hệ thống trước đã.' };
      if (p.pend && A.mode === 'hacker') return { ok: false, msg: 'Hãy chọn gói dữ liệu trước đã.' };
      if (p.pend && A.mode === 'mastery') return { ok: false, msg: 'Chọn vật phẩm ở trạm nghỉ trước đã.' };
      if (p.done || p.cur < 0 || +a.i !== p.cur) return { ok: true, dup: true };
      const q = A.qs[p.cur], ok = this.arenaGrade(q, a.a); p.answered = (p.answered || 0) + 1;
      p.streak = ok ? p.streak + 1 : 0; if (ok) p.correct++;
      p.last = { ok, qi: p.cur, n: p.qn };
      if (A.mode === 'mastery') {
        const first = !p.seenQ[p.cur]; p.seenQ[p.cur] = 1; if (first) { p.firstN++; if (ok) p.firstOk++; } else p.retryN++; // chính xác lần đầu ≠ thành thạo sau ôn
        if (p.hideQ === p.qn) { p.hintN--; p.hideQ = 0; }
        if (ok) {
          if (!p.mast.includes(p.cur)) p.mast.push(p.cur); p.score += (100 + Math.min(5, p.streak) * 20) * (p.boost > 0 ? 2 : 1); if (p.boost > 0) p.boost--;
          const cp = mastCp(A, p); if (cp > (p.cp || 0)) { p.cp = cp; p.score += 150; p.last.cp = cp; if (p.mast.length < Math.ceil(A.qs.length * (A.goal || 1))) p.pend = { t: 'rest', opts: mtRest(A) }; } // tới trạm nghỉ: chọn 1/3 vật phẩm
        } else {
          p.wrongN++;
          if (p.shield) { p.shield = 0; p.last.shield = 1; } else p.score = Math.max(0, p.score - 40);
          if (p.rope) { p.rope = 0; p.last.saved = 1; p.streak = p.streakKeep || 0; } // dây leo: không mất chuỗi
          p.queue.splice(Math.min(p.queue.length, 2), 0, p.cur); p.last.retry = 1; // câu sai quay lại sau 2 câu để học lại
        }
        p.streakKeep = p.streak;
      }
      if (A.mode === 'tug' && ok) { p.score += 100 + Math.min(5, p.streak - 1) * 10; tugPull(A, p); p.last.pull = 1; }
      if (A.mode === 'hacker' && ok) p.pend = { t: 'chest', opts: [0, 1, 2].map(() => chestReward(p)) };
      if (A.mode === 'cafe' && ok) { const nM = CAFE_START + (p.up.menu || 0), g = 1 + (p.up.stove || 0); for (let i = 0; i < nM; i++) p.stock[i] = Math.min(20, (p.stock[i] || 0) + g); p.last.food = { all: nM, g }; } // nhập hàng: mọi món đang bán
      nextQ(A, p); if (A.mode === 'mastery' && p.hintN > 0) p.hideQ = p.qn; return { ok: true };
    }
    if (A.mode === 'hacker') {
      const now = Date.now();
      if (a.k === 'setpw') { if (!p.pw && p.pwOpts.includes(a.w)) p.pw = a.w; return { ok: true }; }
      if (a.k === 'fix' && p.lock) {
        if (String(a.v) === p.lock.a || (p.fixN || 0) >= 2) { p.lock = null; p.fixN = 0; p.fixes++; p.reward = { txt: '✅ Đã khôi phục hệ thống – chơi tiếp!', good: true }; } // sai 3 lần: vẫn cho chơi tiếp, không kẹt
        else { p.fixN = (p.fixN || 0) + 1; p.lock = hkFix(p.lock.g); p.reward = { txt: '❌ Chưa đúng – thử lại bài mới cùng loại' }; }
        return { ok: true };
      }
      if (p.lock) return { ok: false, msg: 'Máy em đang bị hack – khôi phục hệ thống trước đã.' };
      if (a.k === 'chest' && p.pend && p.pend.t === 'chest') {
        const opts = p.pend.opts, c = Math.max(0, Math.min(2, +a.c || 0)), r = opts[c]; p.pend = null;
        if (r.t === 'hack' && now < p.hackCd) { const v = 10 + Math.round(p.score * 0.03); p.score += v; p.reward = { txt: `⏳ Hệ thống hack đang khoá ${Math.ceil((p.hackCd - now) / 1000)} giây – đổi thành +${v} ₿`, good: true, all: opts.map((o) => ({ t: o.t, v: o.v })), pick: c }; return { ok: true }; }
        p.reward = { ...applyChest(p, r), all: opts.map((o) => ({ t: o.t, v: o.v })), pick: c }; if (r.t === 'hack') p.pend = { t: 'hack' }; return { ok: true };
      }
      if (a.k === 'hack' && p.pend && p.pend.t === 'hack') {
        const T = A.players.get(a.p); if (!T || T === p) { p.pend = null; p.reward = { txt: 'Bỏ qua lượt hack.' }; return { ok: true }; }
        if (now - T.hitAt < HK_GUARD) return { ok: false, msg: `Máy của ${T.name} vừa bị hack – đang được bảo vệ, chọn bạn khác nhé.` };
        if (p.tgt === T.pid && p.tgtN >= HK_SAME) return { ok: false, msg: `Em vừa hack ${T.name} ${HK_SAME} lần liền – chọn bạn khác nhé.` };
        if (T.score <= 0) return { ok: false, msg: `${T.name} chưa có ₿ – chọn bạn khác nhé.` };
        hkPw(A, T); const tried = p.tried[T.pid] || [], pool = shuffleA(HK_PW.filter((w) => w !== T.pw && !tried.includes(w))).slice(0, p.hint ? 1 : 2); // bộ giải mã: còn 2 lựa chọn
        if (p.hint) p.hint--; if (p.tgt === T.pid) p.tgtN++; else { p.tgt = T.pid; p.tgtN = 1; }
        p.pend = { t: 'pw', target: T.pid, tname: T.name, opts: shuffleA([T.pw, ...pool]) }; return { ok: true };
      }
      if (a.k === 'pw' && p.pend && p.pend.t === 'pw') {
        const T = A.players.get(p.pend.target), opts = p.pend.opts; p.pend = null; if (!T || !opts.includes(a.w)) return { ok: true };
        if (a.w !== T.pw) { (p.tried[T.pid] = p.tried[T.pid] || []).push(a.w); p.hackFail++; p.hackCd = now + HK_CD; p.reward = { txt: `ACCESS DENIED – "${a.w}" sai, mất lượt. Khoá hack ${HK_CD / 1000} giây.`, denied: true }; return { ok: true }; }
        if (T.shield) { T.shield = 0; T.hitAt = now; p.reward = { txt: `ACCESS GRANTED… nhưng 🛡️ khiên của ${T.name} đã chặn lại!` }; T.alert = { txt: `🛡️ Khiên đã chặn ${p.name} hack máy em!`, at: now, safe: true }; return { ok: true }; }
        const n = Math.min(T.score, Math.max(1, Math.round(T.score * (HK_STEAL - 0.05 * (T.up.fw || 0))))); T.score = Math.max(0, T.score - n); p.score += n; p.hacks++; T.hitAt = now; T.lock = hkFix(); T.fixN = 0; // bị hack: khôi phục hệ thống rồi chơi tiếp
        p.reward = { txt: `ACCESS GRANTED – lấy được ${n} ₿ của ${T.name}.`, good: true, granted: true }; T.alert = { txt: `⚠️ ${p.name} đã hack em và lấy mất ${n} ₿!`, at: now }; return { ok: true };
      }
      if (a.k === 'buy' && HK_UP[a.u]) {
        const lv = a.u === 'shield' ? p.shield : p.up[a.u] || 0, cost = HK_UP[a.u].cost[lv]; if (cost === undefined) return { ok: false, msg: a.u === 'shield' ? 'Em đang có khiên rồi.' : 'Đã nâng cấp tối đa.' };
        if (p.score < cost) return { ok: false, msg: 'Chưa đủ ₿.' }; p.score -= cost; if (a.u === 'shield') p.shield = 1; else p.up[a.u] = lv + 1; return { ok: true };
      }
    }
    if (A.mode === 'mastery' && p.pend) {
      if (a.k === 'rest' && p.pend.t === 'rest') {
        const it = p.pend.opts[Math.max(0, Math.min(2, +a.c || 0))]; p.pend = null; p.reward = { txt: '🎒 ' + MT_ITEMS[it], good: true, it };
        if (it === 'oxy') p.score += 150; if (it === 'rope') p.rope = 1; if (it === 'compass') p.boost = 3; if (it === 'hint') { p.hintN++; p.hideQ = p.qn; } /* áp dụng từ câu sắp hiện (đang ở trạm nghỉ nên chưa hiện) */ if (it === 'shield') p.shield = 1;
        if (it === 'game') p.pend = { t: 'game', g: MT_GAMES[crypto.randomInt(MT_GAMES.length)] };
        if (it === 'gift') { const T = [...A.players.values()].filter((x) => x !== p && !x.done && x.mast && !x.rope).sort((x, y) => x.mast.length - y.mast.length)[0]; if (T) { T.rope = 1; T.alert = { txt: `🎁 ${p.name} tặng em Dây leo!`, at: Date.now() }; p.score += 50; p.reward.txt += ` → đã tặng ${T.name} (+50)`; } else { p.score += 100; p.reward.txt = '🎁 Không có bạn cần tiếp tế – đổi thành +100 điểm'; } }
        return { ok: true };
      }
      if (a.k === 'game' && p.pend.t === 'game') { const r = Math.max(0, Math.min(1, +a.r || 0)), v = Math.round(200 * r); p.pend = null; p.score += v; p.games++; p.reward = { txt: v ? `🎮 Mini game: +${v} điểm` : '🎮 Bỏ qua mini game', good: !!v }; return { ok: true }; } // shortcut: điểm mini game do máy em tự báo (≤200, không ảnh hưởng độ cao), muốn chặt hơn thì chấm ở máy GV
    }
    if (A.mode === 'cafe') {
      cafeTick(p);
      if (a.k === 'serve') {
        const c = p.cust.find((x) => x.id === a.id); if (!c) return { ok: true }; if ((p.stock[c.it] || 0) < c.n) return { ok: false, msg: 'Chưa đủ món – trả lời đúng để nhập thêm hàng nhé!' };
        const fast = c.until - Date.now() > c.pat * 0.6, pay = Math.round(c.pay * (1 + 0.3 * (p.up.sign || 0)) * (fast ? 1.2 : 1)); // phục vụ nhanh: khách boa 20%
        p.stock[c.it] -= c.n; p.score += pay; p.revenue += pay; p.served++; p.reward = { txt: `☕ Phục vụ xong! +${pay} 💰${fast ? ' (có tiền boa)' : ''}`, good: true }; p.mood = { id: c.id, at: Date.now(), pay };
        p.cust = p.cust.filter((x) => x !== c).concat(newCust(p)); return { ok: true };
      }
      if (a.k === 'buy' && CAFE_UP[a.u]) { const lv = p.up[a.u] || 0, cost = CAFE_UP[a.u].cost[lv]; if (cost === undefined) return { ok: false, msg: 'Đã nâng cấp tối đa.' }; if (p.score < cost) return { ok: false, msg: 'Chưa đủ tiền.' }; p.score -= cost; p.up[a.u] = lv + 1; if (a.u === 'table') p.cust.push(newCust(p)); p.reward = { txt: a.u === 'menu' ? `🍽️ Mở món mới: ${CAFE[CAFE_START + lv]}!` : `⬆️ Đã nâng cấp ${CAFE_UP[a.u].name}!`, good: true }; if (a.u === 'menu') p.stock[CAFE_START + lv] = 2; return { ok: true }; }
    }
    return { ok: true };
  }
  arenaTick() {
    const A = this.arena; if (!A) return;
    if (A.phase === 'play') { const ps = [...A.players.values()]; if (Date.now() > A.endAt || (A.mode === 'mastery' && ps.length && ps.every((p) => p.done)) || (A.mode === 'tug' && Math.abs(A.rope) >= 1)) this.arenaEnd(); return; }
    if (A.phase !== 'question') return;
    const active = [...A.players.values()].filter((p) => Date.now() - p.seen < 15000);
    const all = active.length > 0 && active.every((p) => p.answers[A.qi]);
    if (Date.now() > A.deadline || all) { A.phase = 'reveal'; A.revealAt = Date.now(); this.onEvent('arena', this.arenaTeacherState()); }
  }
  arenaNext() {
    const A = this.arena; if (!A) return null;
    if (A.self) { if (A.phase === 'lobby') { if (A.nTeams) assignTeams(A); A.phase = 'play'; A.startAt = Date.now(); A.qStart = A.mode === 'tug' ? Date.now() + TUG_INTRO : 0; /* kéo co: chờ màn lia máy quay giới thiệu 2 đội */ A.endAt = Math.max(Date.now(), A.qStart) + A.dur * 60000; for (const p of A.players.values()) selfInit(A, p, true); } else if (A.phase === 'play') return this.arenaEnd(); this.onEvent('arena', this.arenaTeacherState()); return this.arenaTeacherState(); }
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
    A.phase = 'end'; if (A.mode === 'tug') A.win = tugWin(A);
    if (!A.saved && (A.qi >= 0 || A.self)) {
      A.saved = true; const n = A.qi + 1;
      if (A.self) for (const p of A.players.values()) if (!p.bot) this.addResult({ id: `arena-${A.code}-${p.pid}`, name: p.name, class: p.class, school: '', level: 0, testId: 'ARENA-' + A.code, testTitle: `Đấu trường (${MODE_NAME[A.mode]}): ` + A.title, mode: 'arena', score: p.answered ? Math.round((p.correct / p.answered) * 1000) : 0, correct: p.correct, total: p.answered || 0, duration: Math.round((Date.now() - A.created) / 1000), xp: Math.min(60, p.correct * 3), domains: {}, qids: [], wrong: [], at: Date.now() }, p.ip);
      else for (const p of A.players.values()) if (!p.bot) this.addResult({ id: `arena-${A.code}-${p.pid}`, name: p.name, class: p.class, school: '', level: 0, testId: 'ARENA-' + A.code, testTitle: 'Đấu trường: ' + A.title, mode: 'arena', score: Math.round((p.correct / n) * 1000), correct: p.correct, total: n, duration: Math.round((Date.now() - A.created) / 1000), xp: Math.round(p.score / 50), domains: {}, qids: A.qs.slice(0, n).map((q) => q.id), wrong: A.qs.slice(0, n).filter((q, i) => !(p.answers[i] && p.answers[i].ok)).map((q) => q.id), at: Date.now() }, p.ip);
    }
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  arenaKick(pid) { if (this.arena) { this.arena.players.delete(pid); this.onEvent('arena', this.arenaTeacherState()); } return this.arenaTeacherState(); }
  arenaClose() { if (this.arena) clearInterval(this.arena.botT); this.arena = null; this.onEvent('arena', null); return null; }
  // 🤖 học sinh ảo để giáo viên tự thử trò chơi một mình: tự trả lời (đúng ~acc), không lưu vào kết quả
  arenaBots(n = 10, acc = 0.7) {
    const A = this.arena; if (!A || A.phase === 'end') return this.arenaTeacherState();
    const have = [...A.players.values()].filter((p) => p.bot).length;
    for (let i = 0; i < Math.min(+n || 10, 80 - A.players.size); i++) {
      const k = have + i + 1, r = this.arenaJoin({ code: A.code, name: `🤖 Bot ${k}`, class: 'BOT', look: { skin: ['#ffe0c2', '#f6c9a0', '#e8b07f', '#c98d5c', '#9a6440'][k % 5], topColor: ['#ff9500', '#34c759', '#af52de', '#0a84ff', '#ff2d55', '#ffcc00'][k % 6], hairColor: ['#1b1b1f', '#5b3a1e', '#8d5524'][k % 3] } }, 'bot');
      const p = r.ok && A.players.get(r.pid); if (p) p.bot = true;
    }
    A.botAcc = Math.max(0, Math.min(1, +acc || 0.7)); clearInterval(A.botT); A.botT = setInterval(() => this.botTick(), 1000);
    this.onEvent('arena', this.arenaTeacherState()); return this.arenaTeacherState();
  }
  botTick() {
    const A = this.arena; if (!A || A.phase === 'end') return; const now = Date.now();
    for (const p of A.players.values()) {
      if (!p.bot) continue; p.seen = now; if (Math.random() > 0.3) continue; // mỗi giây ~30% bot hành động: nhịp như người thật
      if (A.self && A.phase === 'play') {
        let ans;
        if (A.mode === 'hacker' && !p.pw) ans = { k: 'setpw', w: p.pwOpts[0] };
        else if (p.lock) ans = { k: 'fix', v: p.lock.a };
        else if (p.pend && p.pend.t === 'rest') ans = { k: 'rest', c: crypto.randomInt(3) };
        else if (p.pend && p.pend.t === 'game') ans = { k: 'game', r: Math.random() };
        else if (p.pend) ans = p.pend.t === 'chest' ? { k: 'chest', c: crypto.randomInt(3) } : p.pend.t === 'hack' ? { k: 'hack', p: (shuffleA([...A.players.values()].filter((x) => x !== p && x.score > 0 && now - x.hitAt >= HK_GUARD && !(p.tgt === x.pid && p.tgtN >= HK_SAME)))[0] || {}).pid } : { k: 'pw', w: p.pend.opts[crypto.randomInt(p.pend.opts.length)] };
        else if (A.mode === 'cafe' && p.cust && p.cust.some((c) => (p.stock[c.it] || 0) >= c.n)) ans = { k: 'serve', id: p.cust.find((c) => (p.stock[c.it] || 0) >= c.n).id };
        else if (p.cur >= 0) ans = { k: 'a', i: p.cur, a: botAns(A.qs[p.cur], Math.random() < A.botAcc) };
        if (ans) this.arenaAnswer({ code: A.code, pid: p.pid, qi: (p.lastSeq || 0) + 1, ans });
      } else if (A.phase === 'question' && now >= A.qStart && !p.answers[A.qi]) this.arenaAnswer({ code: A.code, pid: p.pid, qi: A.qi, ans: botAns(A.qs[A.qi], Math.random() < A.botAcc) });
    }
  }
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
      cloud: this.cloudStatus ? this.cloudStatus() : null, mode: A.mode, self: A.self, need: A.mode === 'mastery' ? Math.ceil(A.qs.length * (A.goal || 1)) : undefined, map: A.map, endIn: A.phase === 'play' ? Math.max(0, A.endAt - now) : 0, dur: A.dur, teams: teamStand(A),
      players: this.arenaRanked().map((p, i) => ({ pid: p.pid, name: p.name, class: p.class, look: p.look, score: p.score, correct: p.correct, rank: i + 1, team: p.team, answeredN: p.answered || 0, mast: p.mast ? p.mast.length : 0, done: !!p.done, wrongN: p.wrongN, retryN: p.retryN, firstN: p.firstN, firstOk: p.firstOk, games: p.games, hacks: p.hacks, hackFail: p.hackFail, up: p.up, served: p.served, cp: p.cp, stock: p.stock ? Object.values(p.stock).reduce((a, b) => a + b, 0) : 0, online: now - p.seen < 15000, net: p.ip === 'internet' ? 'web' : 'lan', answered: !!p.answers[A.qi], last: p.answers[A.qi] || null, pulls: p.pulls || 0 })), rope: A.mode === 'tug' ? A.rope : undefined, pulls: A.pulls, win: A.phase === 'end' ? A.win : undefined };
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
    const s = { ok: true, code: A.code, title: A.title, setId: A.setId, phase: A.phase, qi: A.qi, total: A.qs.length, time: A.time, startIn: Math.max(0, A.qStart - now), timeLeft: Math.max(0, A.deadline - now), n: ranked.length, mode: A.mode, self: A.self, need: A.mode === 'mastery' ? Math.ceil(A.qs.length * (A.goal || 1)) : undefined, map: A.map, endIn: A.phase === 'play' ? Math.max(0, A.endAt - now) : 0, teams: teamStand(A) };
    if (A.phase === 'play') s.top = ranked.slice(0, 12).map(pub);
    if (A.phase === 'lobby' || A.phase === 'end') s.players = ranked.slice(0, 80).map(pub);
    else if (!s.top) s.top = ranked.slice(0, 5).map(pub);
    if ((A.phase === 'question' && now >= A.qStart) || A.phase === 'reveal') { const q = { ...A.qs[A.qi] }; if (A.phase === 'question') delete q.a; s.q = q; }
    if (A.phase === 'question' && now < A.qStart) s.qType = A.qs[A.qi].t;
    if (A.phase === 'reveal') s.dist = this.arenaDist();
    if (A.mode === 'tug') { const all = [...A.players.values()].slice(0, 80); s.roster = all.map((x) => ({ pid: x.pid, name: x.name, look: x.look, team: x.team })); s.rp = all.map((x) => x.pulls || 0); /* danh sách theo thứ tự vào phòng (ít đổi) + mảng lượt kéo riêng: qua Firebase chỉ gửi lại mảng số nhỏ */ s.rope = Math.round(A.rope * 1000) / 1000; s.pulls = A.pulls; s.win = A.phase === 'end' ? A.win : undefined; } // cả lớp trên sân kéo co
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
  // ghi sổ điểm gộp (tối đa 1,5 giây/lần): cả lớp nộp cùng lúc không làm treo máy GV; thoát app thì ghi ngay
  saveRes() { if (this._rt) return; this._rt = setTimeout(() => this.flushRes(), 1500); }
  flushRes() { clearTimeout(this._rt); this._rt = null; try { writeJSON(this.file, this.results); } catch {} }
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
    if (ip === 'cloud') rec.via = 'home'; // bài làm ở nhà, kéo về từ mạng
    if (ip !== 'cloud' && this.results.some((x) => rec.receivedAt - x.receivedAt < 5000 && (x.u || x.name.toLowerCase()) + '|' + x.class + '|' + x.testId + '|' + x.mode === who)) return 'dup';
    // đề chính thức: chỉ báo điểm cho HS tối đa `tries` lần (mặc định 3) – chống dò đáp án bằng nộp thử
    // shortcut: tên/lớp do HS khai nên đổi tên vẫn nộp thêm được (GV thấy hết trong sổ), khi có phiên LAN theo tài khoản thì khoá theo u
    if (off && g) { const n = this.results.filter((x) => x.setId === rec.setId && x.graded && (x.u || x.name.toLowerCase()) + '|' + x.class === (rec.u || rec.name.toLowerCase()) + '|' + rec.class).length; rec.show = n < (+set.tries || 3); }
    this.results.push(rec); this.saveRes();
    this.onEvent('result', rec);
    return rec;
  }
  // xếp hạng trường/lớp qua LAN: em gửi XP của mình, nhận bảng của các bạn CÙNG TRƯỜNG trong danh sách tài khoản máy GV
  rankSync(ses, d) {
    if (!cidOf(ses.s)) return { ok: false, why: 'school' };
    const f = path.join(this.dir, 'rank.json'), wk = weekKey(Date.now()); this.rank = this.rank || readJSON(f, {});
    this.rank[ses.u] = nextRow(this.rank[ses.u], d, wk);
    if (!this._kt) this._kt = setTimeout(() => { this._kt = null; try { writeJSON(f, this.rank); } catch {} }, 1500);
    const rows = this.acc.list().list.filter((a) => cidOf(a.school) === cidOf(ses.s) && this.rank[a.u]).map((a) => ({ u: a.u, n: a.name, c: a.cls, ...this.rank[a.u] }));
    return { ok: true, name: ses.s, ...boards(rows, ses.u, wk) };
  }
  leaderboard(cls, period, kind, school) {
    const wk = weekKey(Date.now());
    const map = new Map(), results = school ? this.results.filter((r) => !r.school || cidOf(r.school) === cidOf(school)) : this.results; // hai trường cùng có lớp 7A thì không trộn
    if (kind === 'typing') { // xếp hạng gõ phím: tốc độ tốt nhất (từ/phút), cùng độ chính xác
      for (const r of results) { if (r.mode !== 'typing' || (cls && r.class !== cls) || (period === 'week' && weekKey(r.at) !== wk)) continue; const k = r.name.toLowerCase() + '|' + r.class, e = map.get(k); if (!e || r.score > e.wpm || (r.score === e.wpm && r.correct > e.acc)) map.set(k, { name: r.name, class: r.class, wpm: r.score, acc: r.correct, at: r.at }); }
      return [...map.values()].sort((a, b) => b.wpm - a.wpm || b.acc - a.acc).slice(0, 50);
    }
    if (String(kind || '').startsWith('mos-')) { // thi thử MOS Office: điểm cao nhất mỗi em
      for (const r of results) { if (r.mode !== 'office' || r.testId !== kind || (cls && r.class !== cls) || (period === 'week' && weekKey(r.at) !== wk)) continue; const k = r.name.toLowerCase() + '|' + r.class, e = map.get(k); if (!e || r.score > e.best) map.set(k, { name: r.name, class: r.class, best: r.score }); }
      return [...map.values()].sort((a, b) => b.best - a.best).slice(0, 50);
    }
    for (const r of results) {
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
    // phiên LAN: máy GV cấp mã phiên sau khi kiểm tài khoản; có tài khoản HS trên máy GV thì mọi API ghi/đọc đề đều phải có phiên
    const ses = this.sesOf(req), needAuth = !ses && this.acc && this.acc.list().list.length > 0;
    const PROTECT = ['/api/sets', '/api/result', '/api/arena/join', '/api/world', '/api/rank'];
    if (needAuth && PROTECT.includes(u.pathname)) return json(401, { ok: false, auth: true, msg: 'Phiên đăng nhập LAN không hợp lệ – hãy đăng nhập lại.' });
    if (req.method === 'GET' && u.pathname === '/api/sets') { const L = this.publicLib(), my = ses && ses.k; return json(200, { ok: true, ...L, sets: L.sets.filter((x) => !my || !Array.isArray(x.cls) || !x.cls.length || x.cls.map(cidOf).includes(my)).map((x) => (isOfficial(x) ? hideAnswers(x) : x)) }); } // chỉ đề giao cho lớp em (đề không chọn lớp: cả phòng)
    if (req.method === 'GET' && u.pathname === '/api/cfg') return json(200, { ok: true, season: this.cfg.season || 'auto' });
    if (req.method === 'GET' && u.pathname.startsWith('/media/')) {
      const f = u.pathname.slice(7); const p = path.join(this.mediaDir, f);
      if (!MEDIA_RE.test(f) || !fs.existsSync(p)) return json(404, { ok: false });
      res.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()], 'Content-Length': fs.statSync(p).size });
      return fs.createReadStream(p).pipe(res);
    }
    if (req.method === 'GET' && u.pathname === '/api/arena/state') return json(200, this.arenaStudentState(u.searchParams.get('code'), u.searchParams.get('pid')));
    if (req.method === 'POST' && u.pathname === '/api/login') { let body = ''; req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); }); req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } const r = this.acc ? this.acc.lanLogin(d) : { ok: false }; if (r.ok) r.tok = this.issueTok(String(d.u).toLowerCase(), r); json(200, r); }); return; }
    if (req.method === 'POST' && (u.pathname === '/api/arena/join' || u.pathname === '/api/arena/answer')) {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 2e5) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } if (ses && d) Object.assign(d, { name: ses.name, class: ses.cls, u: ses.u }); json(200, u.pathname.endsWith('join') ? this.arenaJoin(d, ip) : this.arenaAnswer(d)); }); // danh tính lấy từ phiên, không từ máy HS
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/world') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 3e4) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } if (ses && d) d.c = ses.cls; json(200, this.worldSync(d)); }); // chỉ vào đảo của lớp mình
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/rank') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } json(200, ses && d ? this.rankSync(ses, d) : { ok: false }); });
      return;
    }
    // có phiên: chỉ xem được bảng của đúng lớp, đúng trường mình
    if (req.method === 'GET' && u.pathname === '/api/leaderboard') return json(200, { ok: true, rows: this.leaderboard(ses ? ses.cls : (u.searchParams.get('class') || '').toUpperCase(), u.searchParams.get('period'), u.searchParams.get('kind'), ses ? ses.s : '') });
    if (req.method === 'POST' && (u.pathname === '/api/result' || u.pathname === '/api/hello')) {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => {
        let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); }
        if (ses && d) Object.assign(d, { name: ses.name, class: ses.cls, u: ses.u, school: ses.s || d.school }); // không tin tên/lớp máy HS khai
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
  // máy GV trả 401 (chưa có/hết phiên): đăng nhập lại bằng tài khoản em vừa dùng (u + mã băm) rồi thử lại 1 lần
  async request(method, p, body, timeout = 4000) {
    const r = await this.request0(method, p, body, timeout);
    if (r && r.auth && this.cred && p !== '/api/login') { const l = await this.request0('POST', '/api/login', this.cred, timeout).catch(() => null); if (l && l.tok) { this.tok = l.tok; return this.request0(method, p, body, timeout); } }
    return r;
  }
  request0(method, p, body, timeout = 4000) {
    return new Promise((resolve, reject) => {
      if (!this.teacher) return reject(new Error('Chưa kết nối máy giáo viên'));
      const data = body ? Buffer.from(JSON.stringify(body)) : null;
      const req = http.request({ host: this.teacher.host, port: this.teacher.port, path: p, method, timeout, headers: { ...(data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {}), ...(this.tok ? { 'x-thl-tok': this.tok } : {}) } }, (res) => {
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
    this.outbox.push(result); if (this.outbox.length > 500) this.outbox.splice(0, this.outbox.length - 500); // shortcut: chỉ giữ 500 bài chờ gửi mới nhất – máy để lâu không gặp máy GV mất bài cũ nhất (bài đã có bản trên mạng nếu em đăng nhập)
    writeJSON(this.outboxFile, this.outbox);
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
  rankSync(d) { return this.request('POST', '/api/rank', d); }
  async hello(p) { try { await this.request('POST', '/api/hello', p, 2500); } catch {} }
  async leaderboard(cls, period, kind) { const r = await this.request('GET', `/api/leaderboard?class=${encodeURIComponent(cls || '')}&period=${period || 'all'}&kind=${kind || 'xp'}`); return r.rows || []; }
}

module.exports = { TeacherServer, StudentClient, lanIPs, HTTP_PORT, UDP_PORT, weekKey, sniff, hkFix };
