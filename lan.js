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
const { Keeper } = require('./quiz/keep'), QE = require('./quiz/engine'), { note, stat } = require('./quiz/flow'), { remix } = require('./quiz/hide'), { makeReport } = require('./quiz/report'); // luật từng chế độ, giấu đáp án, cất trận

const { readSafe, writeSafe, Ledger } = require('./safefile');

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
const cryptoHash = (s) => crypto.createHash('sha1').update(s).digest('base64url').slice(0, 12);
const kindOf = (f) => (/\.(mp4|webm|ogg)$/.test(f) ? 'video' : 'img');
// gom tên các tệp media được dùng trong đề / meme
function mediaRefs(o, out = new Set()) {
  if (!o || typeof o !== 'object') return out;
  if (Array.isArray(o)) { o.forEach((x) => mediaRefs(x, out)); return out; }
  if (typeof o.f === 'string' && MEDIA_RE.test(o.f)) out.add(o.f);
  for (const v of Object.values(o)) if (v && typeof v === 'object') mediaRefs(v, out);
  return out;
}
// { mã câu: { a: lựa chọn đầu, f: đúng ngay lần đầu, s: đúng sau hỗ trợ, u: [đã dùng], t: [thuật ngữ], e: câu vận dụng, m: thực hành } }
const cleanHl = (h) => { if (!h || typeof h !== 'object' || Array.isArray(h)) return undefined; const O = {}; for (const [id, x] of Object.entries(h).slice(0, 200)) { if (!x || typeof x !== 'object') continue; const b = (v) => (v === 1 || v === 0 ? v : undefined), l = (v, n) => (Array.isArray(v) ? [...new Set(v.map((y) => String(y).slice(0, 16)))].slice(0, n) : undefined); O[String(id).slice(0, 60)] = { a: Number.isInteger(x.a) ? x.a : undefined, f: b(x.f), s: b(x.s), u: l(x.u, 12), t: l(x.t, 12), e: b(x.e), m: b(x.m) }; } return Object.keys(O).length ? O : undefined; };
const { cid: cidOf, classKey } = require('./classkey');
const normName = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 60);

// ======================= MÁY GIÁO VIÊN =======================
// ---------- các chế độ đấu trường kiểu trò chơi ----------
const SELF_MODES = ['hacker', 'cafe', 'mastery', 'tug', ...Object.values(QE.MODES).filter((m) => m.self).map((m) => m.id)]; // kéo co: mỗi em tự trả lời liên tục, không chờ GV chuyển câu (câu kéo thả không bị hết giờ giữa chừng)
const MODE_NAME = { classic: 'Cổ điển', team: 'Đấu đội', tug: 'Kéo co', hacker: 'Hacker', cafe: 'Quán cà phê', mastery: 'Đỉnh cao tinh thông', ...Object.fromEntries(Object.values(QE.MODES).map((m) => [m.id, m.name])) };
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
  const M = QE.mode(A); if (M && M.init) { if (p.o && !restart) return; M.init(A, p); return; }
  if (p.order && !restart) return;
  p.order = shuffleA(A.qs.map((_, i) => i)); p.qp = 0; p.qn = 0; p.cur = -1; p.score = 0; p.correct = 0; p.answered = 0; p.streak = 0; p.pend = null; p.reward = null; p.last = null; p.lastSeq = p.lastSeq || 0; p.hist = {};
  if (A.mode === 'mastery') { p.tryN = {}; p.peak = false; p.queue = p.order.slice(); p.mast = []; p.done = false; p.seenQ = {}; p.firstN = 0; p.firstOk = 0; p.wrongN = 0; p.retryN = 0; p.boost = 0; p.hintN = 0; p.shield = 0; p.games = 0; }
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
  p.qn = (p.qn || 0) + 1; p.qAt = Math.max(Date.now(), A.qStart || 0);
  if (A.mode === 'mastery') { while (p.queue.length && p.mast.includes(p.queue[0])) p.queue.shift(); if (!p.queue.length || p.mast.length >= Math.ceil(A.qs.length * (A.goal || 1))) { p.done = true; p.peak = p.mast.length >= Math.ceil(A.qs.length * (A.goal || 1)); p.doneAt = Date.now(); p.cur = -1; return; } p.cur = p.queue.shift(); return; }
  if (p.qp >= p.order.length) { p.order = shuffleA(p.order); p.qp = 0; } // hết câu thì xáo lại, chơi tiếp đến hết giờ
  p.cur = p.order[p.qp++];
}
let custId = Date.now(); // mở lại trận cũ không trùng mã khách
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
// đội đông hay ít đều công bằng vì tổng sức của cả đội như nhau; cả đội mỗi em đúng ~TUG_GOAL câu (đội kia không kéo lại) là kéo dây qua vạch thắng.
const TUG_GOAL = 6, TUG_INTRO = 12500; // ms màn giới thiệu (tug3d.js: 2 × 3,6 s lia máy + 1,2 s VS + 3,8 s đếm ngược)
function tugPull(A, p) {
  const now = Date.now(), N = [0, 0]; for (const x of A.players.values()) if (x === p || x.bot || now - x.seen < 20000) N[x.team] = (N[x.team] || 0) + 1; // em rớt mạng lâu không kéo nên không tính
  const least = Math.max(1, Math.min(N[0] || 1, N[1] || 1)); // đội quá ít người: mỗi lượt nhẹ bớt như nhau cho cả hai đội, trận không kết thúc sau vài câu
  A.rope = Math.max(-1, Math.min(1, (A.rope || 0) + (p.team === 0 ? 1 : -1) / (TUG_GOAL * N[p.team] * Math.max(1, 3 / least))));
  A.pulls[p.team] = (A.pulls[p.team] || 0) + 1; p.pulls = (p.pulls || 0) + 1;
}
// đáp án của học sinh ảo: đúng thì lấy đáp án thật, sai thì chọn lệch (hoặc bỏ trống)
function botAns(q, ok) { if (!q) return null; if (!ok) return q.t === 'one' || q.t === 'drop' ? (q.a + 1) % Math.max(2, (q.o || []).length) : null; if (q.t === 'order') return q.items.map((_, i) => i); if (q.t === 'hot') return q.img ? { id: 'box', x: q.box.x + q.box.w / 2, y: q.box.y + q.box.h / 2 } : { id: q.a }; return q.a; }
const tugWin = (A) => (A.rope > 0.001 ? 0 : A.rope < -0.001 ? 1 : null);
function teamStand(A) {
  if (!A.nTeams) return null; { const M = QE.hook(A); if (M.teams) return M.teams(A); }
  const T = TEAMS.slice(0, A.nTeams).map(([name, color], i) => ({ i, name, color, n: 0, sum: 0 }));
  for (const p of A.players.values()) if (p.team !== undefined && T[p.team]) { T[p.team].n++; T[p.team].sum += p.score; }
  return T.map((t) => ({ ...t, avg: t.n ? Math.round(t.sum / t.n) : 0 })).sort((a, b) => b.avg - a.avg);
}
function selfMe(A, p, rank, ranked) {
  const q = p.cur >= 0 && A.qs[p.cur] ? QE.hideQ(A, A.qs[p.cur]) : null;
  const me = { pid: p.pid, score: p.score, rank, streak: p.streak, correct: p.correct, answered: p.answered || 0, cur: p.cur, qn: p.qn, q, last: p.last ? { ok: p.last.ok, qn: p.last.n, q: A.qs[p.last.qi], food: p.last.food, cp: p.last.cp, item: p.last.item, saved: p.last.saved, retry: p.last.retry, drop: p.last.drop, shield: p.last.shield } : null, reward: p.reward ? { ...p.reward, n: p.rewardN || 0 } : null, pend: null, team: p.team };
  if (A.mode === 'hacker') {
    hkPw(A, p); me.pw = p.pw; me.pwOpts = p.pw ? null : p.pwOpts; me.pwLeft = Math.max(0, p.pwDue - Date.now()); me.hint = p.hint || 0; me.hackFail = p.hackFail; me.fixes = p.fixes; me.lock = p.lock ? { g: p.lock.g, d: p.lock.d, n: p.fixN || 0 } : null; me.alert = p.alert && Date.now() - p.alert.at < 8000 ? p.alert.txt : null; me.cd = Math.max(0, p.hackCd - Date.now()); me.shield = !!p.shield; me.hacks = p.hacks; me.up = Object.entries(HK_UP).map(([k, u]) => { const lv = k === 'shield' ? p.shield : p.up[k] || 0; return { k, name: u.name, lv, cost: u.cost[lv] ?? null }; });
    if (p.pend) me.pend = p.pend.t === 'chest' ? { t: 'chest' } : p.pend.t === 'hack' ? { t: 'hack', list: ranked.filter((x) => x !== p).map((x) => ({ pid: x.pid, name: x.name, score: x.score, look: x.look, lock: Date.now() - x.hitAt < HK_GUARD ? 'guard' : p.tgt === x.pid && p.tgtN >= HK_SAME ? 'same' : x.score <= 0 ? 'empty' : '' })) } : { t: 'pw', tname: p.pend.tname, opts: p.pend.opts, tried: p.tried[p.pend.target] || [] };
  }
  if (A.mode === 'cafe') { if (!A.paused) cafeTick(p); const now = Date.now(), nM = CAFE_START + (p.up.menu || 0); me.stock = CAFE.map((n, i) => ({ n, c: p.stock[i] || 0, lock: i >= nM })); me.cust = p.cust.map((c) => ({ id: c.id, it: c.it, n: c.n, pay: Math.round(c.pay * (1 + 0.3 * (p.up.sign || 0))), kind: c.kind, item: CAFE[c.it], left: Math.max(0, c.until - now), pat: c.pat })); me.stats = { served: p.served, left: p.left, revenue: p.revenue, happy: p.served + p.left ? Math.round((p.served / (p.served + p.left)) * 100) : 100 }; me.mood = p.mood && now - p.mood.at < 2500 ? p.mood : null; me.up = Object.entries(CAFE_UP).map(([k, u]) => ({ k, name: u.name, lv: p.up[k] || 0, cost: u.cost[p.up[k] || 0] ?? null })); }
  if (A.mode === 'tug') { me.team = p.team; me.pulls = p.pulls || 0; }
  if (A.mode === 'mastery') { me.mast = p.mast.length; me.total = A.qs.length; me.need = Math.ceil(A.qs.length * (A.goal || 1)); me.done = !!p.done; me.peak = !!p.peak; me.tries = A.tries || undefined; me.cp = p.cp || 0; me.rope = !!p.rope; me.shield = !!p.shield; me.boost = p.boost || 0; me.hintN = p.hintN || 0; me.firstN = p.firstN; me.firstOk = p.firstOk; me.wrongN = p.wrongN; me.retryN = p.retryN; me.games = p.games; me.alert = p.alert && Date.now() - p.alert.at < 8000 ? p.alert.txt : null; me.pend = p.pend ? { ...p.pend, names: p.pend.opts ? p.pend.opts.map((k) => MT_ITEMS[k]) : undefined } : null;
    if (q && p.hintN > 0 && p.hideQ === p.qn && q.t === 'one' && q.o.length > 2) { const A0 = A.qs[p.cur].a, w = q.o.map((_, i) => i).filter((i) => i !== A0); q.hide = [w[(p.qn * 7) % w.length]]; } // bớt 1 phương án sai, không lộ đáp án
    me.retries = p.queue.filter((i) => !p.mast.includes(i)).length; }
  return me;
}

class TeacherServer {
  constructor(dataDir, onEvent) {
    this.dir = dataDir; this.onEvent = onEvent || (() => {}); process.on('exit', () => { if (this._rt) this.flushRes(); });
    this.file = path.join(dataDir, 'results.json');
    this.book = new Ledger(this.file); this.results = this.book.load();
    this.online = new Map(); // key -> {name, class, ip, activity, at}
    this.server = null; this.udp = null; this.beacon = null;
    this.cfg = readJSON(path.join(dataDir, 'teacher.json'), { room: 'Phòng máy', teacher: 'Giáo viên', autoStart: true }); // bật sẵn máy chủ lớp: đề xuất bản tới học sinh ngay
    this.setsFile = path.join(dataDir, 'sets.json');
    this.mediaDir = path.join(dataDir, 'media');
    this.lib = readSafe(this.setsFile, { sets: [], memes: { ok: [], no: [] } });
    this.keep = new Keeper(path.join(dataDir, 'arena-live.json')); try { this.arena = QE.thaw(this.keep.load()); } catch {} if (!this.arena) this.arena = null; else { this.arenaGrader(this.arena); const A = this.arena; if (A.endWhy) setTimeout(() => this.arena === A && this.arenaEnd(A.endWhy), 0); /* máy tắt đúng lúc đang chốt kết quả: chốt tiếp */ } // trận dở khi máy tắt đột ngột
  }
  // ---------- đề do giáo viên soạn ----------
  saveLib() { writeSafe(this.setsFile, this.lib); }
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
  arenaCreate(d) {
    const { title, qs, time, dur, teams, nq, goal, map, hint, setId } = d; let { mode } = d;
    if (!Array.isArray(qs) || !qs.length) throw new Error('Chưa có câu hỏi');
    let code; do { code = String(100000 + crypto.randomInt(900000)); } while (this.arena && this.arena.code === code);
    mode = Object.hasOwn(MODE_NAME, String(mode)) ? mode : 'classic'; if (this.arena) clearInterval(this.arena.botT);
    this.arena = { code, title: String(title || 'Đấu trường IC3').slice(0, 80), time: Math.max(5, Math.min(120, +time || 20)), pw: String(d.pw || '').trim().slice(0, 20), allow: Array.isArray(d.allow) && d.allow.length ? d.allow.slice(0, 200).map((u) => String(u).toLowerCase()) : null, noLate: d.late === false, tn: d.tn && typeof d.tn === 'object' ? Object.fromEntries(Object.entries(d.tn).slice(0, 80).map(([k, v]) => [String(k), String(v).slice(0, 80)])) : {}, /* mã câu → tên chủ đề, cho báo cáo */ tries: Math.max(0, Math.min(10, Math.round(+d.tries) || 0)), items: d.items !== false, qs: qs.slice(0, mode === 'mastery' && +nq > 0 ? Math.min(60, +nq) : 60).map(({ bd, ...q }) => q) /* bảng vẽ hiểu đề chỉ dành cho ôn luyện */, qi: -1, phase: 'lobby', players: new Map(), qStart: 0, deadline: 0, created: Date.now(), saved: false,
      mode, self: SELF_MODES.includes(mode), dur: Math.max(1, Math.min((QE.MODES[mode] || {}).keep ? 180 : 60, +dur || 5)), nTeams: mode === 'team' || (mode === 'race' && +teams >= 2) ? Math.max(2, Math.min(4, +teams || 2)) : mode === 'tug' ? 2 : 0, endAt: 0, goal: +goal >= 0.5 && +goal <= 1 ? Math.round(+goal * 100) / 100 : 1, hint: !!hint, setId: typeof setId === 'string' ? setId.slice(0, 80) : '', /* máy HS tự lấy meme của bộ đề này */ map: ['snow', 'volcano', 'jungle'].includes(map) ? map : 'snow', rope: 0, pulls: [0, 0], cls: Array.isArray(d.cls) ? d.cls.slice(0, 20).map(String) : [] };
    const M = QE.hook(this.arena); if (M.create) M.create(this.arena, d); this.arenaGrader(this.arena); this.arenaKeep(true); this.arenaCall();
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  issueTok(u, a) { this.toks = this.toks || new Map(); const tok = crypto.randomBytes(18).toString('base64url'); this.toks.set(tok, { u, name: normName(a.name), cls: normName(a.cls).toUpperCase(), k: classKey(a.school, a.cls), s: normName(a.school), exp: Date.now() + 12 * 3600e3 }); if (this.toks.size > 2000) this.toks.delete(this.toks.keys().next().value); return tok; }
  sesOf(req) { const t = req.headers && req.headers['x-thl-tok']; const s = t && this.toks && this.toks.get(String(t)); if (!s) return null; if (s.exp < Date.now()) { this.toks.delete(String(t)); return null; } if (this.acc && this.acc.find) { const a = this.acc.find(s.u); if (!a || classKey(a.school, a.cls) !== s.k) { this.toks.delete(String(t)); return null; } } /* bị xoá hoặc đã chuyển lớp: đăng nhập lại để nhận đúng lớp mới */ return s; } // tài khoản bị xoá: phiên mất hiệu lực
  arenaJoin(d, ip) {
    const A = this.arena; const name = normName(d.name), cls = normName(d.class).toUpperCase();
    if (!A || String(d.code || '').trim() !== A.code) return { ok: false, msg: 'Mã phòng không đúng hoặc phòng đã đóng.' };
    if (!name || !cls) return { ok: false, msg: 'Thiếu họ tên hoặc lớp.' };
    const key = d.u ? 'u:' + d.u : name.toLowerCase() + '|' + cls; // có phiên: vào lại đúng người, không ai mạo danh bằng tên
    let p = [...A.players.values()].find((x) => x.key === key);
    if (!p) {
      if (A.phase === 'end') return { ok: false, msg: 'Trận đấu đã kết thúc.' };
      if (ip !== 'bot') {
        if (A.lock) return { ok: false, msg: 'Thầy cô đã khoá phòng.' }; if (A.noLate && A.phase !== 'lobby') return { ok: false, msg: 'Hoạt động đã bắt đầu, thầy cô không nhận thêm người vào muộn.' };
        if (A.allow && !(d.u && A.allow.includes(String(d.u).toLowerCase()))) return { ok: false, msg: 'Em không có tên trong danh sách của phòng này.' };
        if (A.pw && String(d.pw || '').trim() !== A.pw) return { ok: false, needPw: true, msg: d.pw ? 'Mật khẩu phòng chưa đúng.' : 'Phòng này cần mật khẩu. Em hỏi thầy cô nhé.' };
      }
      if (A.players.size >= 80) return { ok: false, msg: 'Phòng đã đủ người.' };
      p = { pid: crypto.randomUUID(), key, name, class: cls, look: d.look && typeof d.look === 'object' ? d.look : {}, u: d.u, score: 0, streak: 0, correct: 0, answers: {}, ip, seen: Date.now(), joined: Date.now() };
      A.players.set(p.pid, p); { const M = QE.hook(A); if (M.join) M.join(A, p); }
      if (A.self) selfInit(A, p);
      if (A.nTeams && A.teamsSet) { const c = Array.from({ length: A.nTeams }, (_, i) => [...A.players.values()].filter((x) => x.team === i).length); p.team = c.indexOf(Math.min(...c)); }
    } else if (d.look && typeof d.look === 'object') p.look = d.look;
    p.seen = Date.now(); this.arenaKeep();
    this.onEvent('arena', this.arenaTeacherState());
    return { ok: true, pid: p.pid, code: A.code, title: A.title };
  }
  arenaGrade(q, a) { return QE.gradeQ(q, a); }
  // một chỗ chấm duy nhất cho các chế độ tự làm: đổi thứ tự đã xáo về gốc rồi chấm. Trả [đúng, đáp án gốc]
  arenaGrader(A) { A._g = (qi, a) => { const q = A.qs[qi], an = QE.unmix(A, q, a); return [this.arenaGrade(q, an), an]; }; }
  // kết quả học tập gần đây của em (0..1), để chia nhóm cân bằng. Chưa có bài nào thì null
  arenaStrength(p) { const L = this.results.filter((x) => (p.u ? x.u === p.u : x.name.toLowerCase() === p.name.toLowerCase() && x.class === p.class) && x.total >= 3).slice(-20); return L.length ? L.reduce((a, x) => a + x.correct, 0) / L.reduce((a, x) => a + x.total, 0) : null; }
  arenaAnswer(d) {
    const A = this.arena; if (!A || d.code !== A.code) return { ok: false, msg: 'Phòng đã đóng.' };
    const p = A.players.get(d.pid); if (!p) return { ok: false, kicked: true };
    if (A.paused) return { ok: false, paused: true, msg: 'Thầy cô đang tạm dừng. Đợi một chút nhé.' };
    if (A.self) this.arenaTick(); // hết giờ thì chốt trước, không nhận đáp án muộn
    if (A.self) { const r = this.selfAction(A, p, d); this.onEvent('arena', this.arenaTeacherState()); return r; }
    this.arenaTick();
    if (A.phase !== 'question' || +d.qi !== A.qi) return { ok: false, msg: 'Hết giờ trả lời câu này.' };
    if (p.answers[A.qi]) return { ok: true, dup: true };
    const now = Date.now(); if (now < A.qStart) return { ok: false, msg: 'Câu hỏi chưa bắt đầu.' };
    const q = A.qs[A.qi], an = p.bot ? d.ans : QE.unmix(A, q, d.ans), ok = this.arenaGrade(q, an);
    const el = Math.min(1, (now - A.qStart) / (A.time * 1000));
    p.streak = ok ? p.streak + 1 : 0;
    let pts = ok ? 500 + Math.round(500 * (1 - el)) + (p.streak >= 3 ? 100 : 0) : 0; { const M = QE.hook(A); if (M.points) pts = M.points(A, p, pts); }
    p.answers[A.qi] = { ans: an === undefined ? null : an, ok, pts, t: now - A.qStart }; p.score += pts; if (ok) p.correct++; p.seen = now;
    this.arenaTick(); this.arenaKeep(); this.onEvent('arena', this.arenaTeacherState());
    return { ok: true };
  }
  // hành động trong các chế độ tự làm (trả lời, mở rương, hack, phục vụ khách, nâng cấp…)
  selfAction(A, p, d) { const prev = p.reward, r = this.selfAction0(A, p, d); if (p.reward !== prev && p.reward) p.rewardN = (p.rewardN || 0) + 1; if (!d.ans || d.ans.k !== 'go') this.arenaKeep(); /* bước đi không cần cất */ return r; }
  selfAction0(A, p, d) {
    if (A.phase !== 'play') return { ok: false, msg: A.phase === 'lobby' ? 'Trận đấu chưa bắt đầu.' : 'Trận đấu đã kết thúc.' };
    if (A.qStart && Date.now() < A.qStart) return { ok: false, msg: 'Chuẩn bị, sắp bắt đầu.' };
    const seq = +d.qi || 0; if (seq <= (p.lastSeq || 0)) return { ok: true, dup: true }; p.lastSeq = seq; p.seen = Date.now();
    const a = d.ans && typeof d.ans === 'object' ? d.ans : {};
    { const M = QE.mode(A); if (M && M.act) { const e = M.act(A, p, a, Date.now(), A._g); this.arenaTick(); return e ? { ok: false, msg: e } : { ok: true, dup: e === null || undefined }; } }
    if (a.k === 'a') {
      if (A.mode === 'hacker' && !hkPw(A, p)) return { ok: false, msg: 'Chọn mật khẩu bí mật trước đã.' };
      if (A.mode === 'hacker' && p.lock) return { ok: false, msg: 'Máy em đang bị hack – khôi phục hệ thống trước đã.' };
      if (p.pend && A.mode === 'hacker') return { ok: false, msg: 'Hãy chọn gói dữ liệu trước đã.' };
      if (p.pend && A.mode === 'mastery') return { ok: false, msg: 'Chọn vật phẩm ở trạm nghỉ trước đã.' };
      if (p.done || p.cur < 0 || +a.i !== p.cur) return { ok: true, dup: true };
      const q = A.qs[p.cur], an = p.bot ? a.a : QE.unmix(A, q, a.a), ok = this.arenaGrade(q, an); note(p, p.cur, ok, an, Math.max(0, Math.min(6e5, Date.now() - (p.qAt || Date.now())))); p.answered = (p.answered || 0) + 1;
      p.streak = ok ? p.streak + 1 : 0; if (ok) p.correct++;
      p.last = { ok, qi: p.cur, n: p.qn };
      if (A.mode === 'mastery') {
        const first = !p.seenQ[p.cur]; p.seenQ[p.cur] = 1; if (first) { p.firstN++; if (ok) p.firstOk++; } else p.retryN++; // chính xác lần đầu ≠ thành thạo sau ôn
        if (p.hideQ === p.qn) { p.hintN--; p.hideQ = 0; }
        if (ok) {
          if (!p.mast.includes(p.cur)) p.mast.push(p.cur); p.score += (100 + Math.min(5, p.streak) * 20) * (p.boost > 0 ? 2 : 1); if (p.boost > 0) p.boost--;
          const cp = mastCp(A, p); if (cp > (p.cp || 0)) { p.cp = cp; p.score += 150; p.last.cp = cp; if (A.items && p.mast.length < Math.ceil(A.qs.length * (A.goal || 1))) p.pend = { t: 'rest', opts: mtRest(A) }; } // tới trạm nghỉ: chọn 1/3 vật phẩm
        } else {
          p.wrongN++;
          if (p.shield) { p.shield = 0; p.last.shield = 1; } else p.score = Math.max(0, p.score - 40);
          if (p.rope) { p.rope = 0; p.last.saved = 1; p.streak = p.streakKeep || 0; } // dây leo: không mất chuỗi
          p.tryN[p.cur] = (p.tryN[p.cur] || 0) + 1; if (A.tries && p.tryN[p.cur] >= A.tries) p.last.drop = 1; // hết lượt luyện câu này: đi tiếp, không kẹt
          else { p.queue.splice(Math.min(p.queue.length, 2), 0, p.cur); p.last.retry = 1; } // câu sai quay lại sau 2 câu để học lại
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
    const A = this.arena; if (!A || A.paused) return;
    if (A.phase === 'play') { const ps = [...A.players.values()], M = QE.hook(A); if (M.tick) M.tick(A, Date.now()); if (Date.now() > A.endAt || (M.over && M.self && Date.now() > A.qStart && M.over(A)) || (A.mode === 'mastery' && ps.length && ps.every((p) => p.done)) || (A.mode === 'tug' && Math.abs(A.rope) >= 1)) this.arenaEnd(); return; }
    if (A.phase !== 'question') return;
    const active = [...A.players.values()].filter((p) => Date.now() - p.seen < 15000);
    const all = active.length > 0 && active.every((p) => p.answers[A.qi]);
    if (Date.now() > A.deadline || all) { this.arenaReveal(); this.onEvent('arena', this.arenaTeacherState()); }
  }
  // hết giờ một câu: chỗ duy nhất chuyển sang hiện đáp án, luật của chế độ chạy đúng một lần
  arenaReveal() { const A = this.arena; if (!A || A.phase !== 'question') return; A.phase = 'reveal'; A.revealAt = Date.now(); const M = QE.hook(A); if (M.reveal) M.reveal(A, A.revealAt); this.arenaKeep(true); }
  // tạm dừng: đồng hồ của câu đứng yên, máy chủ không nhận đáp án
  arenaPause(on) {
    const A = this.arena; if (!A || !['question', 'reveal', 'play'].includes(A.phase) || !!A.paused === !!on) return this.arenaTeacherState();
    if (on) { this.arenaTick(); if (A.phase === 'end') return this.arenaTeacherState(); A.paused = true; A.pauseAt = Date.now(); }
    else { const d = Date.now() - A.pauseAt; for (const k of ['qStart', 'deadline', 'endAt']) if (A[k]) A[k] += d; for (const p of A.players.values()) { for (const k of ['pwDue', 'hackCd', 'hitAt', 'doneAt']) if (p[k]) p[k] += d; for (const c of p.cust || []) c.until += d; p.seen = Math.max(p.seen, Date.now() - 5000); if (p.qAt) p.qAt += d; if (p.atT) p.atT += d; } { const M = QE.hook(A); if (M.shift) M.shift(A, d); } A.paused = false; A.pauseAt = 0; A.back = false; }
    this.arenaKeep(true); this.onEvent('arena', this.arenaTeacherState()); return this.arenaTeacherState();
  }
  arenaNow() { const A = this.arena; return A && A.paused ? A.pauseAt : Date.now(); }
  // lệnh riêng của chế độ (cứu trợ, cho vào lại…)
  arenaOp(op, arg) { const A = this.arena, f = A && QE.hook(A).ops; if (!f || !Object.hasOwn(f, op)) return { ...this.arenaTeacherState(), err: 'Chế độ này không có lệnh đó.' }; const err = f[op](A, arg, (p) => this.arenaStrength(p)); this.arenaKeep(true); this.onEvent('arena', this.arenaTeacherState()); return { ...this.arenaTeacherState(), err: err || undefined }; }
  // điều khiển chung cho mọi chế độ
  arenaCtl(op, arg) {
    const A = this.arena; if (!A) return null; let err = ''; const now = Date.now();
    if (op === 'lock') A.lock = !!arg; else if (op === 'late') A.noLate = !arg; else if (op === 'mute') A.mute = !!arg;
    else if (op === 'items') { if (A.opt && 'items' in A.opt) A.opt.items = !!arg; else A.items = !!arg; }
    else if (op === 'call') this.arenaCall();
    else if (op === 'time') { const s = Math.max(-1800, Math.min(1800, Math.round(+arg) || 0)) * 1000, t = this.arenaNow(); if (A.phase === 'play') { A.endAt = Math.max(t + 5000, A.endAt + s); if (A.log) A.log.push({ t: now, u: '', n: '', e: 'time', x: s / 1000 }); } else if (A.phase === 'question') A.deadline = Math.max(t + 2000, A.deadline + s); else if (A.phase === 'lobby') { if (A.self) A.dur = Math.max(1, Math.min(180, A.dur + s / 60000)); else A.time = Math.max(5, Math.min(120, A.time + s / 1000)); } else err = 'Lúc này không đổi thời gian được.'; }
    else err = 'Không có lệnh này.';
    this.arenaKeep(true); this.onEvent('arena', this.arenaTeacherState()); return { ...this.arenaTeacherState(), err: err || undefined };
  }
  // cất trận đang chơi (chế độ cả lớp cùng câu): now: chụp lại cả trận; không có now: ghi thêm phần vừa đổi. Gọi trước khi trả lời máy em
  arenaKeep(now) {
    const A = this.arena; if (A && A.phase === 'end') return; if (!A) return this.keep.clear(); // hết trận: arenaEnd dọn sau khi kết quả đã nằm trên đĩa
    if (now) this.keep.snap(A, QE.freeze); else this.keep.add(A, QE.freeze);
  }
  // gọi các em đang ở trên đảo (đúng lớp thầy cô chọn) vào sân, khỏi gõ mã. Em đang mở đảo thấy lời mời ngay
  arenaCall() { const A = this.arena; if (A && this.rt) this.rt.arena(A.phase === 'end' ? null : { code: A.code, title: A.title, mode: A.mode, pw: A.pw ? 1 : undefined }, A.cls); }
  arenaNext() {
    const A = this.arena; if (!A) return null;
    if (A.paused) return this.arenaPause(false); // đang tạm dừng: bấm tiếp là chạy lại, không nhảy câu
    if (A.self) { if (A.phase === 'lobby') { const M = QE.hook(A); if (A.nTeams && !M.teams) assignTeams(A); A.phase = 'play'; A.startAt = Date.now(); A.qStart = A.mode === 'tug' ? Date.now() + TUG_INTRO : M.self ? Date.now() + M.intro : 0; if (M.self && M.start) M.start(A, (p) => this.arenaStrength(p)); /* kéo co: chờ màn lia máy quay giới thiệu 2 đội */ A.endAt = Math.max(Date.now(), A.qStart) + A.dur * 60000; for (const p of A.players.values()) selfInit(A, p, true); } else if (A.phase === 'play') return this.arenaEnd('stop'); this.arenaKeep(true); this.onEvent('arena', this.arenaTeacherState()); return this.arenaTeacherState(); }
    const M = QE.hook(A); if (A.phase === 'end') return this.arenaTeacherState(); if (A.phase === 'lobby') { if (A.nTeams) assignTeams(A); if (M.start) M.start(A); }
    this.arenaTick();
    if (A.phase === 'question') this.arenaReveal();
    else if (A.qi + 1 >= A.qs.length || (M.over && M.over(A))) return this.arenaEnd();
    else { A.qi++; A.phase = 'question'; A.qStart = Date.now() + (A.qi === 0 && M.intro ? M.intro : 3500) /* câu đầu: chờ máy quay giới thiệu sân */; A.deadline = A.qStart + A.time * 1000 + 800; this.arenaKeep(true); }
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  arenaEnd(why = 'auto') {
    const A = this.arena; if (!A) return null;
    if (A.phase === 'end') return this.arenaTeacherState(); this.keep.end(why); if (A.paused) { A.paused = false; A.pauseAt = 0; } if (A.phase === 'question') this.arenaReveal(); /* dừng giữa câu: vẫn tính câu đang hỏi theo đúng luật */
    A.phase = 'end'; A.endedAt = Date.now(); clearInterval(A.botT); { const M = QE.hook(A); if (M.end) M.end(A, why); } this.arenaCall(); if (A.mode === 'tug') A.win = tugWin(A);
    if (!A.saved && (A.qi >= 0 || A.self)) {
      A.saved = true; const n = A.qi + 1;
      if (A.self && QE.mode(A)) { const M = QE.mode(A); for (const p of A.players.values()) if (!p.bot && p.hist) { const S = stat(p), k = M.exam ? p.correct : S.first, of = A.form === 'relay' ? S.done : A.qs.length; if (!of) continue; this.addResult({ id: `arena-${A.code}-${p.pid}`, u: p.u, name: p.name, class: p.class, school: '', level: 0, testId: 'ARENA-' + A.code, testTitle: M.name + ': ' + A.title, mode: M.exam ? 'exam' : 'arena', score: Math.round((k / of) * 1000), correct: k, total: of, duration: Math.round(((p.doneAt || Date.now()) - (A.startAt || A.created)) / 1000), xp: M.exam ? 0 : Math.min(60, p.correct * 3), domains: {}, qids: A.qs.map((q) => q.id), wrong: A.qs.filter((q, i) => !(p.hist[i] && (M.exam ? p.hist[i].ok : p.hist[i].f))).map((q) => q.id), at: Date.now() }, p.ip); } }
      else if (A.self) { for (const p of A.players.values()) if (!p.bot) this.addResult({ id: `arena-${A.code}-${p.pid}`, u: p.u, name: p.name, class: p.class, school: '', level: 0, testId: 'ARENA-' + A.code, testTitle: `Đấu trường (${MODE_NAME[A.mode]}): ` + A.title, mode: 'arena', score: p.answered ? Math.round((p.correct / p.answered) * 1000) : 0, correct: p.correct, total: p.answered || 0, duration: Math.round((Date.now() - A.created) / 1000), xp: Math.min(60, p.correct * 3), domains: {}, qids: [], wrong: [], at: Date.now() }, p.ip); }
      else { for (const p of A.players.values()) if (!p.bot) this.addResult({ id: `arena-${A.code}-${p.pid}`, u: p.u, name: p.name, class: p.class, school: '', level: 0, testId: 'ARENA-' + A.code, testTitle: (QE.mode(A) ? QE.mode(A).name : 'Đấu trường') + ': ' + A.title, mode: 'arena', score: Math.round((p.correct / n) * 1000), correct: p.correct, total: n, duration: Math.round((Date.now() - A.created) / 1000), xp: Math.round(p.score / 50), domains: {}, qids: A.qs.slice(0, n).map((q) => q.id), wrong: A.qs.slice(0, n).filter((q, i) => !(p.answers[i] && p.answers[i].ok)).map((q) => q.id), at: Date.now() }, p.ip); }
    }
    if (A.saved && !A.rep) { A.rep = true; try { const R = makeReport(A, this.arenaRanked(), MODE_NAME[A.mode]); fs.mkdirSync(path.join(this.dir, 'matches'), { recursive: true }); writeJSON(path.join(this.dir, 'matches', `${A.created}-${A.code}.json`), R); } catch (e) { console.error('Báo cáo trận:', e); } }
    const done = () => (this.arena === A || !this.arena) && this.keep.clear(); if (A.saved) this.flushRes(); // sổ điểm xuống đĩa rồi mới bỏ bản cất
    if (!A.paid && A.saved) { A.paid = true; Promise.resolve(this.arenaPay(A)).then(done, done); } else done();
    this.onEvent('arena', this.arenaTeacherState());
    return this.arenaTeacherState();
  }
  // tham gia thật: trả lời từ 3 câu (hoặc từ nửa số câu nếu trận ngắn)
  arenaPay(A) {
    const asked = A.self ? 6 : A.qi + 1, need = Math.max(1, Math.min(3, Math.ceil(asked / 2))), n = (p) => (A.self ? p.answered || 0 : Object.keys(p.answers).length), P = this.arenaRanked().filter((p) => p.u && n(p) >= need), E = P.length && this.economy(); if (!E) return;
    const real = P.length, M = QE.hook(A), win = (p) => (M.win ? M.win(A, p) : A.mode === 'tug' ? p.team === A.win : p === P[0] && p.correct > 0 && this.arenaRanked()[0] === p);
    return E.match(`arena-${A.code}-${A.created}`, QE.mode(A) ? QE.mode(A).name : 'Đấu trường', P.map((p) => ({ u: p.u, win: win(p), badge: M.badge ? M.badge(A, p, real) : real >= 3 && p === P[0] && win(p) ? 'champion' : undefined }))).catch((e) => console.error('Thưởng Đấu trường:', e));
  }
  arenaKick(pid) { if (this.arena) { this.arena.players.delete(pid); this.arenaKeep(true); this.onEvent('arena', this.arenaTeacherState()); } return this.arenaTeacherState(); }
  arenaClose() { if (this.arena) clearInterval(this.arena.botT); this.arena = null; this.arenaKeep(); if (this.rt) this.rt.arena(null); this.onEvent('arena', null); return null; }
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
    const A = this.arena; if (!A || A.phase === 'end' || A.paused) return; const now = Date.now();
    for (const p of A.players.values()) {
      if (!p.bot) continue; p.seen = now; if (Math.random() > 0.3) continue; // mỗi giây ~30% bot hành động: nhịp như người thật
      if (A.self && A.phase === 'play') {
        let ans; const M = QE.mode(A);
        if (M && M.bot) { if (now < A.qStart) continue; ans = M.bot(A, p, (qi) => remix(A, A.qs[qi], botAns(A.qs[qi], Math.random() < A.botAcc))); if (ans) this.arenaAnswer({ code: A.code, pid: p.pid, qi: (p.lastSeq || 0) + 1, ans }); continue; }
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
  arenaRanked() { const A = this.arena, M = QE.hook(A); if (M.rank) return [...A.players.values()].sort((a, b) => M.rank(a, b, A)); return [...A.players.values()].sort((a, b) => (A.mode === 'mastery' ? (b.mast ? b.mast.length : 0) - (a.mast ? a.mast.length : 0) || (a.done && b.done ? a.doneAt - b.doneAt : 0) : 0) || b.score - a.score || a.joined - b.joined); }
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
    const now = this.arenaNow(), at = Date.now(), q = A.qs[A.qi] || null, M = QE.hook(A);
    return { code: A.code, title: A.title, phase: A.phase, qi: A.qi, total: A.qs.length, time: A.time, startIn: Math.max(0, A.qStart - now), timeLeft: Math.max(0, A.deadline - now), q, dist: q ? this.arenaDist() : null,
      cloud: this.cloudStatus ? this.cloudStatus() : null, mode: A.mode, self: A.self, need: A.mode === 'mastery' ? Math.ceil(A.qs.length * (A.goal || 1)) : undefined, map: A.map, endIn: A.phase === 'play' ? Math.max(0, A.endAt - now) : 0, dur: A.dur, teams: teamStand(A), paused: !!A.paused, back: !!A.back, bell: A.bell, race: A.race, opt: A.opt, form: A.form, gw: A.gw, x: M.tv ? M.tv(A) : undefined, coop: A.form === 'coop' ? { have: M.have(A), need: M.need(A) } : undefined, scale: A.scale, open: !!A.open, lock: !!A.lock, late: !A.noLate, mute: !!A.mute, items: A.opt && 'items' in A.opt ? A.opt.items : A.items, pw: A.pw || undefined, allow: A.allow ? A.allow.length : 0, setId: A.setId, tries: A.tries, goal: A.goal, log: A.log ? A.log.slice(-60) : undefined, disk: this.keep.err || undefined, elapsed: A.startAt ? Math.max(0, (A.phase === 'end' ? A.endedAt || now : now) - A.startAt) : 0, rid: A.phase === 'end' ? `${A.created}-${A.code}` : undefined,
      players: this.arenaRanked().map((p, i) => ({ pid: p.pid, name: p.name, class: p.class, look: p.look, score: p.score, correct: p.correct, rank: i + 1, team: p.team, answeredN: p.answered || 0, mast: p.mast ? p.mast.length : 0, done: !!p.done, wrongN: p.wrongN, retryN: p.retryN, firstN: p.firstN, firstOk: p.firstOk, games: p.games, hacks: p.hacks, hackFail: p.hackFail, up: p.up, served: p.served, cp: p.cp, stock: p.stock ? Object.values(p.stock).reduce((a, b) => a + b, 0) : 0, ...(M.row ? M.row(A, p) : null), online: at - p.seen < 15000, net: p.ip === 'internet' ? 'web' : 'lan', answered: !!p.answers[A.qi], last: p.answers[A.qi] || null, pulls: p.pulls || 0 })), rope: A.mode === 'tug' ? A.rope : undefined, pulls: A.pulls, win: A.phase === 'end' ? A.win : undefined };
  }
  arenaStudentState(code, pid, rv, need) {
    const A = this.arena; if (!A || A.code !== String(code)) return { ok: false, closed: true, msg: 'Phòng đã đóng.' };
    const p = A.players.get(pid); if (!p) return { ok: false, kicked: true, msg: 'Em không còn trong phòng.' };
    p.seen = Date.now();
    const s = this.arenaPub(p); s.me = this.arenaMe(p); if (need) { const M = QE.hook(A); if (M.paper) s.paper = M.paper(A, p); }
    if (s.seats) { const v = cryptoHash(JSON.stringify(s.seats)); if (rv === v) delete s.seats; else s.rv = v; } // danh sách chỗ ngồi (có ngoại hình) chỉ gửi lại khi đổi
    return s;
  }
  // câu chưa hết giờ thì điểm và thứ hạng của câu đó chưa hiện: điểm nhảy lên là lộ đáp án
  arenaSc() { const A = this.arena, h = A.phase === 'question'; return (p) => (h && p.answers[A.qi] ? p.score - p.answers[A.qi].pts : p.score); }
  arenaShown() { const A = this.arena; if (A.phase !== 'question') return this.arenaRanked(); const sc = this.arenaSc(), R = QE.hook(A).rank; if (R) return [...A.players.values()].map((p) => ({ p, v: { ...p, score: sc(p), correct: p.correct - (p.answers[A.qi] && p.answers[A.qi].ok ? 1 : 0) } })).sort((a, b) => R(a.v, b.v, A)).map((x) => x.p); return [...A.players.values()].sort((a, b) => sc(b) - sc(a) || a.joined - b.joined); }
  // phần trạng thái giống nhau cho mọi học sinh (dùng cho LAN và cho Firebase)
  arenaPub(meP) {
    const A = this.arena; this.arenaTick();
    const now = this.arenaNow(), sc = this.arenaSc(), ranked = this.arenaShown();
    const pub = (x, i) => ({ pid: x.pid, name: x.name, class: x.class, look: x.look, score: sc(x), rank: i + 1, me: x === meP, team: x.team, mast: x.mast ? x.mast.length : undefined, done: (A.mode === 'mastery' ? x.peak : x.done) || undefined });
    const s = { ok: true, code: A.code, title: A.title, setId: A.setId, phase: A.phase, qi: A.qi, total: A.qs.length, time: A.time, startIn: Math.max(0, A.qStart - now), timeLeft: Math.max(0, A.deadline - now), n: ranked.length, mode: A.mode, self: A.self, need: A.mode === 'mastery' ? Math.ceil(A.qs.length * (A.goal || 1)) : undefined, map: A.map, endIn: A.phase === 'play' ? Math.max(0, A.endAt - now) : 0, teams: A.phase === 'question' ? undefined : teamStand(A), paused: A.paused || undefined, mute: A.mute || undefined };
    { const M = QE.hook(A); if (M.pub) Object.assign(s, M.pub(A, meP)); }
    if (A.phase === 'play') s.top = ranked.slice(0, 12).map(pub);
    if (A.phase === 'lobby' || A.phase === 'end') s.players = ranked.slice(0, 80).map(pub);
    else if (!s.top) s.top = ranked.slice(0, 5).map(pub);
    if ((A.phase === 'question' && now >= A.qStart) || A.phase === 'reveal') s.q = A.phase === 'question' ? QE.hideQ(A, A.qs[A.qi]) : A.qs[A.qi];
    if (A.phase === 'question' && now < A.qStart) s.qType = A.qs[A.qi].t;
    if (A.phase === 'reveal') s.dist = this.arenaDist();
    if (A.mode === 'tug') { const all = [...A.players.values()].slice(0, 80); s.roster = all.map((x) => ({ pid: x.pid, name: x.name, look: x.look, team: x.team })); s.rp = all.map((x) => x.pulls || 0); /* danh sách theo thứ tự vào phòng (ít đổi) + mảng lượt kéo riêng: qua Firebase chỉ gửi lại mảng số nhỏ */ s.rope = Math.round(A.rope * 1000) / 1000; s.pulls = A.pulls; s.win = A.phase === 'end' ? A.win : undefined; } // cả lớp trên sân kéo co
    if (QE.hook(A).hide) { delete s.top; if (s.players) s.players = s.players.map(({ pid, name, class: c, look, me }) => ({ pid, name, class: c, look, me })); } else if (A.opt && A.opt.board === false && A.phase !== 'end') delete s.top;
    return s;
  }
  arenaMe(p) {
    const A = this.arena, rank = this.arenaShown().indexOf(p) + 1, x = A.phase === 'question' && p.answers[A.qi], M = QE.hook(A);
    if (A.self && M.me) return M.me(A, p, rank);
    if (A.self) return selfMe(A, p, rank, this.arenaRanked());
    return { pid: p.pid, score: this.arenaSc()(p), rank, streak: x ? undefined : p.streak, correct: p.correct - (x && x.ok ? 1 : 0), ...(M.me ? M.me(A, p) : null), team: p.team, answered: !!p.answers[A.qi], last: A.phase === 'reveal' || A.phase === 'end' ? (p.answers[A.qi] ? { ok: p.answers[A.qi].ok, pts: p.answers[A.qi].pts } : { ok: false, pts: 0, none: true }) : null };
  }
  // ---------- IT Island: các bạn cùng lớp thấy nhau ----------
  // máy có danh sách tài khoản thì bắt buộc phiên đăng nhập; máy chưa nhập tài khoản nào thì khách vào bằng tên tự khai (như các API khác)
  rtAuth(req) {
    const s = this.sesOf(req); if (s) return { u: 'u:' + s.u, name: s.name, cls: s.cls, k: s.k }; if (this.acc && this.acc.list().list.length) return null;
    try { const g = JSON.parse(Buffer.from(String(req.headers['x-thl-guest'] || ''), 'base64url').toString('utf8')); const n = normName(g.n), c = normName(g.c).toUpperCase().slice(0, 12); return /^[\w-]{12,40}$/.test(g.g) && n && c ? { u: 'g:' + g.g, name: n, cls: c, k: classKey('', c), guest: true } : null; } catch { return null; }
  }
  profs() { if (!this._profs) { const { ProfStore } = require('./profstore'); this._profs = new ProfStore(this.dir); } return this._profs; }
  help() { if (!this._help) { const { HelpStore } = require('./help-store'); this._help = new HelpStore(this.dir, { sets: () => this.lib.sets, busy: () => { const A = this.arena; if (!A || A.phase === 'end') return []; const s = A.setId && this.lib.sets.find((x) => x.id === A.setId); return [...(A.qs || []), ...((s && s.qs) || [])].map((q) => q.id); } }); } return this._help; } // nội dung hỗ trợ hiểu bài đã duyệt
  live() { if (!this._live) { const { ClassLive } = require('./class-live'); this._live = new ClassLive(this.dir, { roster: () => (this.acc ? this.acc.list(this.scope && this.scope()).list : []), results: () => this.results, sets: () => this.lib.sets, rt: () => this.realtime(), onEvent: (t) => this.onEvent(t) }); } return this._live; } // lớp học trực tiếp: tiết học, lệnh, điểm danh
  realtime() { if (!this.rt) { const { RealtimeServer } = require('./rt-server'); this.rt = new RealtimeServer({ auth: (q) => this.rtAuth(q), cfg: this.cfg, save: () => this.saveCfg(), clean: (u, L) => { const E = u.startsWith('u:') && this.economy(); return E ? E.clean(u.slice(2), L) : L; }, home: (u) => { const E = u.startsWith('u:') && this.economy(), v = u.slice(2); return E ? { count: (k) => E.count(v, k), ...E.pubShow(v) } : null; }, onEvent: (t, d) => { if (t === 'match') this.ecoMatch(d); this.onEvent('rt', { type: t, ...d, who: undefined }); } }); if (this.arena && this.arena.phase !== 'end') this.arenaCall(); } return this.rt; }
  // ---------- IT Coin (eco.js) ----------
  // chỉ mở sổ khi máy này có danh sách tài khoản; sổ hỏng thì báo lỗi, không tự tạo sổ mới
  economy() {
    if (this.eco || this.ecoErr || !this.acc || !this.acc.list().list.length) return this.eco || null;
    try { const { Economy } = require('./eco'); this.eco = new Economy({ dir: this.dir, acc: this.acc, cfg: this.cfg, onTx: (u, L) => { if (this.rt) this.rt.tell('u:' + u, { t: 'eco', bal: L[L.length - 1].b, x: L.filter((x) => x.s !== 'again').map((x) => this.eco.pub(x)) }); this.onEvent('eco', { u }); } }); } catch (e) { this.ecoErr = e.message; console.error('Sổ Coin:', e); }
    return this.eco || null;
  }
  ecoMatch(d) {
    const E = !d.how && this.economy(), P = d.who.filter((p) => p.u.startsWith('u:')); if (!E || !P.length) return; const NAME = { ball: 'Bóng đá', push: 'Đẩy bóng', race: 'Đua xe', mix: 'Pha màu RGB' };
    E.match(d.mid, NAME[d.g] || 'Trò chơi cùng bạn', P.map((p) => ({ u: p.u.slice(2), win: p.win && d.who.length > 1, badge: d.g === 'mix' && p.ok >= 5 && p.sim >= 95 ? 'rgb' : undefined }))).catch((e) => console.error('Thưởng trận:', e));
  }
  async ecoApi(ses, d) {
    const E = this.economy(); if (!E) return { ok: false, off: true, msg: this.ecoErr || 'Máy thầy cô chưa mở ví.' }; const u = ses.u;
    if (d.op === 'view') return E.view(u);
    if (d.op === 'buy') { const r = await E.buy(u, d.key, d.price, d.req); return { ...r, view: E.view(u) }; }
    if (d.op === 'open' || d.op === 'done') { const s = this.publicLib().sets.find((x) => x.id === d.id && x.kind === 'lesson' && (!Array.isArray(x.cls) || !x.cls.length || x.cls.map(cidOf).includes(ses.k))); return s ? E.lesson(u, s, d.op) : { ok: false, msg: 'Không thấy bài giảng này trên máy thầy cô.' }; }
    return { ok: false, msg: 'Lệnh không hợp lệ.' };
  }
  worldSync(d) {
    if (!d || typeof d.id !== 'string' || !d.st) return { ok: false };
    const now = Date.now(), room = d.k || String(d.c || '').toUpperCase().slice(0, 12) || '?'; // k: khoá trường + lớp lấy từ phiên
    this.world = this.world || new Map(); this.inbox = this.inbox || new Map();
    if (!this.world.has(room)) this.world.set(room, new Map());
    const R = this.world.get(room), id = d.id.slice(0, 40);
    const p = R.get(id) || { lv: 0 }; if (p.u && p.u !== d.u && now - p.t < 10000) return { ok: false, via: 'lan', taken: true }; p.u = d.u; // mã này đang của tài khoản khác: không cho đóng giả
    p.n = String(d.n || '').slice(0, 50); p.st = d.st; p.t = now;
    if (d.L && typeof d.L === 'object') { const E = d.u && this.economy && this.economy(); p.L = E ? E.clean(d.u, d.L) : d.L; p.lv = now; }
    R.set(id, p);
    for (const ev of Array.isArray(d.ev) ? d.ev.slice(0, 10) : []) {
      if (!ev || typeof ev.to !== 'string') continue;
      const to = room + '|' + ev.to, q = this.inbox.get(to) || []; q.push({ from: id, n: p.n, type: String(ev.type).slice(0, 12), data: ev.data, i: typeof ev.i === 'string' ? ev.i.slice(0, 16) : undefined, at: now }); this.inbox.set(to, q.slice(-20));
    }
    const known = d.known || {}, players = [];
    for (const [oid, o] of R) {
      if (now - o.t > 10000) { R.delete(oid); continue; }
      if (oid === id || !o.L) continue;
      players.push({ id: oid, n: o.n, st: o.st, lv: o.lv, L: known[oid] === o.lv ? undefined : o.L });
    }
    const ev = (this.inbox.get(room + '|' + id) || []).filter((e) => now - e.at < 15000); this.inbox.delete(room + '|' + id); if (now - (this.inboxAt || 0) > 30000) { this.inboxAt = now; for (const [k, q] of this.inbox) if (now - q[q.length - 1].at > 15000) this.inbox.delete(k); } // thư gửi cho bạn đã rời không nằm lại mãi
    return { ok: true, via: 'lan', players, ev };
  }
  saveCfg() { writeJSON(path.join(this.dir, 'teacher.json'), this.cfg); }
  get running() { return !!this.server; }
  info() { return { running: this.running, port: HTTP_PORT, ips: lanIPs().map((x) => x.address), room: this.cfg.room, teacher: this.cfg.teacher, count: this.results.length, online: [...this.online.values()].filter((s) => Date.now() - s.at < 60000) }; }
  // sổ điểm: mỗi bài ghi ngay vào nhật ký TRƯỚC khi báo đã nhận (addResult), tệp chính gom sau để cả lớp nộp cùng lúc không làm treo máy GV
  saveRes() { if (this._rt) return; this._rt = setTimeout(() => this.flushRes(), 1500); }
  flushRes() { clearTimeout(this._rt); this._rt = null; try { this.book.pack(this.results); } catch (e) { console.error('Chưa gom được sổ điểm (bài vẫn còn trong nhật ký):', e.message); this._rt = setTimeout(() => this.flushRes(), 15000); this._rt.unref?.(); } }
  delResults(ids) { const s = new Set(ids); this.results = this.results.filter((r) => !s.has(r.id)); this.flushRes(); return this.results.length; }
  addResult(r, ip) {
    const rec = {
      id: r.id || crypto.randomUUID(), name: normName(r.name), class: normName(r.class).toUpperCase(), school: normName(r.school), level: +r.level === 0 ? 0 : +r.level || 1,
      testId: String(r.testId || ''), testTitle: String(r.testTitle || '').slice(0, 120), mode: String(r.mode || ''), domainId: r.domainId ?? null,
      score: Math.max(0, Math.min(1000, Math.round(+r.score || 0))), correct: +r.correct || 0, total: +r.total || 0, duration: +r.duration || 0, xp: +r.xp || 0,
      domains: r.domains && typeof r.domains === 'object' ? r.domains : {}, wrong: Array.isArray(r.wrong) ? r.wrong.slice(0, 500).map(String) : [], qids: Array.isArray(r.qids) ? r.qids.slice(0, 500).map(String) : [],
      at: +r.at || Date.now(), receivedAt: Date.now(), ip: ip || '',
      u: String(r.u || '').slice(0, 60), setId: String(r.setId || '').slice(0, 60), subject: String(r.subject || '').slice(0, 30), // để lọc theo tài khoản, xem lại bài làm
      ans: Array.isArray(r.ans) ? JSON.parse(JSON.stringify(r.ans.slice(0, 500))) : undefined,
      task: +r.task || undefined, // lần giao bài ở Lớp học trực tiếp
      hl: cleanHl(r.hl), // cách em tìm hiểu từng câu: lần đầu, sau hỗ trợ, đã xem gì
      hbq: Array.isArray(r.hbq) && r.hbq.length ? r.hbq.slice(0, 200).map((x) => String(x).slice(0, 60)) : undefined, // câu em đã nhờ bảng vẽ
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
    const pay = (dup) => { const E = rec.u && this.economy(); return E ? E.result(rec, set, dup) : null; }; // gửi lại vẫn gọi: sổ tự bỏ phần đã thưởng, phần lỡ mất vì lỗi ghi thì được bù
    if (this.results.some((x) => x.id === rec.id)) { Promise.resolve(pay(true)).catch(() => {}); return 'dup'; } // gửi lại do mất mạng: bỏ qua bản trùng
    // chống bắn kết quả liên tục bằng id mới: cùng HS + cùng bài LÀM XONG trong 5 giây coi là trùng. So giờ làm chứ không so giờ nhận: máy vừa có mạng lại gửi bù nhiều lượt liền nhau, lượt nào cũng là bài thật
    const who = (rec.u || rec.name.toLowerCase()) + '|' + rec.class + '|' + rec.testId + '|' + rec.mode;
    if (ip === 'cloud') rec.via = 'home'; // bài làm ở nhà, kéo về từ mạng
    if (ip !== 'cloud' && this.results.some((x) => Math.abs(rec.at - x.at) < 5000 && rec.receivedAt - x.receivedAt < 60000 && (x.u || x.name.toLowerCase()) + '|' + x.class + '|' + x.testId + '|' + x.mode === who)) return 'dup';
    // đề chính thức: chỉ báo điểm cho HS tối đa `tries` lần (mặc định 3) – chống dò đáp án bằng nộp thử
    // shortcut: tên/lớp do HS khai nên đổi tên vẫn nộp thêm được (GV thấy hết trong sổ), khi có phiên LAN theo tài khoản thì khoá theo u
    if (off && g) { const n = this.results.filter((x) => x.setId === rec.setId && x.graded && (x.u || x.name.toLowerCase()) + '|' + x.class === (rec.u || rec.name.toLowerCase()) + '|' + rec.class).length; rec.show = n < (+set.tries || 3); }
    this.book.add(rec); this.results.push(rec); this.saveRes(); // ghi không được thì ném lỗi: máy em giữ bài lại gửi sau
    this.onEvent('result', rec); if (this._live && rec.u) this._live.poke(rec.u); const p = pay(); if (p) { p.catch((e) => console.error('Thưởng bài:', e)); (this.paid = this.paid || new WeakMap()).set(rec, p); }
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
    this.server.on('upgrade', (req, sock, head) => this.realtime().upgrade(req, sock, head)); // trò chơi nhiều người: cùng cổng, xem rt-server.js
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
    if (this.rt) { this.rt.stop(); this.rt = null; } if (this._live) { this._live.stop(); this._live = null; }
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
    const PROTECT = ['/api/sets', '/api/result', '/api/arena/join', '/api/world', '/api/rank', '/api/live', '/api/help'];
    if (needAuth && PROTECT.includes(u.pathname)) return json(401, { ok: false, auth: true, msg: 'Phiên đăng nhập LAN không hợp lệ – hãy đăng nhập lại.' });
    if (req.method === 'GET' && u.pathname === '/api/sets') { const L = this.publicLib(), my = ses && ses.k; return json(200, { ok: true, ...L, sets: L.sets.filter((x) => (!this.arena || this.arena.phase === 'end' || !this.arena.setId || x.id !== this.arena.setId) /* đang thi bằng đề này: không phát bản ôn luyện có đáp án */ && (!my || !Array.isArray(x.cls) || !x.cls.length || x.cls.map(cidOf).includes(my))).map((x) => (isOfficial(x) ? hideAnswers(x) : x)) }); } // chỉ đề giao cho lớp em (đề không chọn lớp: cả phòng)
    if (req.method === 'GET' && u.pathname === '/api/cfg') return json(200, { ok: true, season: this.cfg.season || 'auto', sky: this.cfg.sky || null, aud: this.cfg.aud || null });
    if (req.method === 'GET' && u.pathname.startsWith('/media/')) {
      const f = u.pathname.slice(7); const p = path.join(this.mediaDir, f);
      if (!MEDIA_RE.test(f) || !fs.existsSync(p)) return json(404, { ok: false });
      res.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()], 'Content-Length': fs.statSync(p).size });
      return fs.createReadStream(p).pipe(res);
    }
    if (req.method === 'GET' && u.pathname === '/api/arena/state') return json(200, this.arenaStudentState(u.searchParams.get('code'), u.searchParams.get('pid'), u.searchParams.get('rv'), u.searchParams.get('need')));
    if (req.method === 'POST' && u.pathname === '/api/login') { let body = ''; req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); }); req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } const r = this.acc ? this.acc.lanLogin(d) : { ok: false }; if (r.ok) r.tok = this.issueTok(String(d.u).toLowerCase(), r); json(200, r); }); return; }
    if (req.method === 'POST' && (u.pathname === '/api/arena/join' || u.pathname === '/api/arena/answer')) {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 2e5) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } if (d) { delete d.u; if (ses) Object.assign(d, { name: ses.name, class: ses.cls, u: ses.u }); } if (u.pathname.endsWith('join')) return json(200, this.arenaJoin(d, ip)); const p = d && this.arena && this.arena.players.get(d.pid); if (p && p.u && d.u !== p.u) return json(200, { ok: false, auth: !d.u, msg: 'Em cần đăng nhập lại để trả lời.' }); /* mã người chơi ai cũng thấy trong bảng xếp hạng: phải đúng phiên của em đó */ json(200, this.arenaAnswer(d)); }); // danh tính lấy từ phiên, không từ máy HS
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/world') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 3e4) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } if (d) { d.k = ses ? ses.k : undefined; d.u = ses ? ses.u : undefined; if (ses) { d.c = ses.cls; d.n = ses.name; } } json(200, this.worldSync(d)); }); // chỉ vào đảo của lớp mình
      return;
    }
    // tủ hồ sơ: chỉ đọc, ghi đúng hồ sơ của phiên đang đăng nhập (profstore.js)
    if (req.method === 'POST' && u.pathname === '/api/prof') {
      let body = ''; if (!ses) return json(401, { ok: false, auth: true, msg: 'Em cần đăng nhập lại.' });
      req.setEncoding('utf8'); req.on('data', (c) => { body += c; if (body.length > 5e5) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { d = null; } if (!d || typeof d !== 'object') return json(400, { ok: false }); const a = this.acc && this.acc.find && this.acc.find(ses.u); try { json(200, this.profs().api(ses.u, d, (a && a.created) || 0)); } catch (e) { console.error('Tủ hồ sơ:', e); json(500, { ok: false, msg: 'Máy thầy cô không ghi được hồ sơ (đĩa đầy?).' }); } });
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/eco') {
      let body = ''; if (!ses) return json(401, { ok: false, auth: true, msg: 'Em cần đăng nhập lại.' });
      req.on('data', (c) => { body += c; if (body.length > 1000) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { d = null; } if (!d || typeof d !== 'object') return json(400, { ok: false }); this.ecoApi(ses, d).then((r) => json(200, r), (e) => { console.error('Sổ Coin:', e); json(500, { ok: false, msg: 'Máy thầy cô gặp lỗi khi ghi sổ.' }); }); });
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/rank') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } json(200, ses && d ? this.rankSync(ses, d) : { ok: false }); });
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/help') {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 20000) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { d = null; } if (!d || !Array.isArray(d.ids)) return json(400, { ok: false }); try { json(200, this.help().pub(d.ids)); } catch (e) { console.error('Kho hỗ trợ:', e); json(500, { ok: false }); } });
      return;
    }
    // máy học sinh báo mình đang làm gì và chờ lệnh của thầy cô (giữ tối đa 15 giây)
    if (req.method === 'POST' && u.pathname === '/api/live') {
      let body = ''; req.setEncoding('utf8'); req.on('data', (c) => { body += c; if (body.length > 4000) req.destroy(); });
      req.on('end', () => {
        let d; try { d = JSON.parse(body); } catch { d = null; } if (!d || typeof d !== 'object') return json(400, { ok: false });
        const name = ses ? ses.name : normName(d.name), cls = ses ? ses.cls : normName(d.class).toUpperCase(); if (!name || !cls) return json(400, { ok: false });
        const key = name.toLowerCase() + '|' + cls, was = this.online.get(key); this.online.set(key, { name, class: cls, ip, activity: String(d.act || '').slice(0, 120), at: Date.now() }); if (!was) this.onEvent('online', this.info().online);
        let end = false; this.live().contact({ u: ses ? ses.u : 'g:' + name, name, cls, k: ses ? ses.k : classKey('', cls) }, d, ip, (o) => { if (!end) { end = true; json(200, o); } });
      });
      return;
    }
    // có phiên: chỉ xem được bảng của đúng lớp, đúng trường mình
    if (req.method === 'GET' && u.pathname === '/api/leaderboard') return json(200, { ok: true, rows: this.leaderboard(ses ? ses.cls : (u.searchParams.get('class') || '').toUpperCase(), u.searchParams.get('period'), u.searchParams.get('kind'), ses ? ses.s : '') });
    if (req.method === 'POST' && (u.pathname === '/api/result' || u.pathname === '/api/hello')) {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => {
        let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); }
        if (ses && d && u.pathname === '/api/result' && d.u && String(d.u).toLowerCase() !== ses.u) return json(200, { who: true }); // bài của em khác còn chờ trên máy dùng chung: không tính nhầm cho em này. Không có trường ok: máy bản cũ giữ bài lại chờ đúng em
        if (ses && d) Object.assign(d, { name: ses.name, class: ses.cls, u: ses.u, school: ses.s || d.school }); // không tin tên/lớp máy HS khai
        const name = normName(d.name), cls = normName(d.class).toUpperCase();
        if (name && cls) { this.online.set(name.toLowerCase() + '|' + cls, { name, class: cls, ip, activity: String(d.activity || '').slice(0, 120), at: Date.now() }); this.onEvent('online', this.info().online); }
        if (u.pathname === '/api/hello') { if (name && cls) this.live().hello({ u: ses ? ses.u : 'g:' + name, name, cls, k: ses ? ses.k : classKey('', cls) }, d.activity, ip); return json(200, { ok: true }); }
        let r; try { r = this.addResult(d, ip); } catch (e) { console.error('Không ghi được sổ điểm:', e); this.onEvent('error', 'Máy này không ghi được sổ điểm (ổ đĩa đầy?). Bài của học sinh vẫn giữ ở máy các em.'); return json(500, { ok: false, io: true }); } const x = typeof r === 'object' ? r : r === 'dup' ? this.results.find((y) => y.id === d.id) : null;
        const out = { ok: !!r, g: x && x.graded && x.show !== false ? { correct: x.correct, total: x.total, score: x.score, xp: x.xp } : null }, pay = r && typeof r === 'object' && this.paid && this.paid.get(r);
        if (!pay) return json(r ? 200 : 400, out); pay.then((e) => json(200, { ...out, eco: e && e.ok && r.show !== false ? { a: e.a, why: e.why } : undefined }), () => json(200, out)); // ghi sổ Coin xong mới trả lời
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
    this.outbox = readSafe(this.outboxFile, []);
    this.cfg = readJSON(path.join(dataDir, 'client.json'), { manualHost: '' });
    this.teacher = null; // {host, port, room, teacher, at}
    this.sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    this.sock.on('error', () => {});
    this.sock.on('message', (msg, rinfo) => {
      try { const d = JSON.parse(String(msg)); if (d.magic !== MAGIC) return; const was = this.teacher && this.teacher.host; if (this.cfg.manualHost && was === this.cfg.manualHost && rinfo.address !== was && Date.now() - this.teacher.at < 20000) return; /* đã chọn máy thầy cô bằng tay: máy khác phát tín hiệu không giành được */ this.teacher = { host: rinfo.address, port: d.port || HTTP_PORT, room: d.room, teacher: d.teacher, at: Date.now() }; if (was !== rinfo.address) { this.emit(); this.flush(); } else this.teacher.at = Date.now(); } catch {}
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
    if (r && r.auth && this.cred && p !== '/api/login') { const cr = this.cred, l = await this.request0('POST', '/api/login', cr, timeout).catch(() => null); if (l && l.tok && this.cred === cr) { /* em vừa đăng xuất trong lúc chờ thì bỏ */ this.tok = l.tok; return this.request0(method, p, body, timeout); } }
    return r;
  }
  request0(method, p, body, timeout = 4000, tok = this.tok) {
    return new Promise((resolve, reject) => {
      if (!this.teacher) return reject(new Error('Chưa kết nối máy giáo viên'));
      const data = body ? Buffer.from(JSON.stringify(body)) : null;
      const req = http.request({ host: this.teacher.host, port: this.teacher.port, path: p, method, timeout, headers: { ...(data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {}), ...(tok ? { 'x-thl-tok': tok } : {}) } }, (res) => {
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
    result.id = result.id || crypto.randomUUID(); if (!result.u && this.cred) result.u = String(this.cred.u).toLowerCase(); // ghi rõ bài của ai: máy dùng chung, em sau đăng nhập không nhận nhầm
    this.outbox.push(result); if (this.outbox.length > 500) this.outbox.splice(0, this.outbox.length - 500); // shortcut: chỉ giữ 500 bài chờ gửi mới nhất – máy để lâu không gặp máy GV mất bài cũ nhất (bài đã có bản trên mạng nếu em đăng nhập)
    writeSafe(this.outboxFile, this.outbox);
    await this.flush();
    return { sent: !this.outbox.some((r) => r.id === result.id), g: (this.graded || {})[result.id] || null, eco: (this.coin || {})[result.id] || null, status: this.status() };
  }
  async flush() {
    if (!this.teacher || !this.outbox.length || this.flushing) return;
    this.flushing = true;
    try {
      const me = this.cred && String(this.cred.u).toLowerCase(), toks = new Map();
      for (const r of [...this.outbox]) {
        const u = r.u && String(r.u).toLowerCase(); let tok; // bài của em đã rời máy: mượn phiên riêng của đúng em đó (mã băm đã lưu lúc em đăng nhập), không có thì chờ em quay lại
        if (u && u !== me) { if (!toks.has(u)) { const c = readJSON(path.join(this.dir, 'login-cache.json'), {})[u], l = c && c.h ? await this.request0('POST', '/api/login', { u, h: c.h }) : null; toks.set(u, l && l.tok); } tok = toks.get(u); if (!tok) continue; }
        const res = tok ? await this.request0('POST', '/api/result', r, 4000, tok) : await this.request('POST', '/api/result', r);
        if (res.ok !== true) { if (res.auth && !tok) break; continue; } // chỉ bỏ khỏi hàng chờ khi máy thầy cô nhận thật: hết phiên, không ghi được, bài của em khác đều giữ lại
        if (res.g) (this.graded = this.graded || {})[r.id] = res.g; if (res.eco) (this.coin = this.coin || {})[r.id] = res.eco;
        this.outbox = this.outbox.filter((x) => x !== r); writeSafe(this.outboxFile, this.outbox);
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
  // nội dung hỗ trợ cho các câu sắp làm: hỏi máy thầy cô, cất lại để dùng khi không có mạng. Câu bị thu hồi thì xoá khỏi bản cất
  async help(ids) {
    const f = path.join(this.dir, 'help-cache.json'), C = readJSON(f, { cfg: null, H: {} }), L = [...new Set((Array.isArray(ids) ? ids : []).map(String))].slice(0, 200); let block = [];
    if (this.teacher && L.length) try { const r = await this.request('POST', '/api/help', { ids: L }, 6000); if (r && r.ok) { C.cfg = r.cfg; for (const id of L) if (r.H[id]) C.H[id] = r.H[id]; else if (!(r.no || []).includes(id)) delete C.H[id]; block = r.no || []; writeJSON(f, C); } } catch {}
    const H = {}; for (const id of L) if (C.H[id] && !block.includes(id)) H[id] = C.H[id]; return { cfg: C.cfg, H, block };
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
  async arenaState(code, pid, rv, need) { try { return { ...(await this.request('GET', `/api/arena/state?code=${encodeURIComponent(code)}&pid=${encodeURIComponent(pid)}${rv ? '&rv=' + encodeURIComponent(rv) : ''}${need ? '&need=1' : ''}`, null, 3000)), base: this.arenaBase() }; } catch { return { ok: false, net: true, msg: 'Mất kết nối máy giáo viên…' }; } }
  async arenaAnswer(d) { try { return await this.request('POST', '/api/arena/answer', d, 4000); } catch { return { ok: false, net: true, msg: 'Mất kết nối, đang thử lại…' }; } }
  async worldSync(d) { try { return await this.request('POST', '/api/world', d, 2500); } catch { return { ok: false, via: 'off' }; } }
  rankSync(d) { return this.request('POST', '/api/rank', d); }
  prof(d) { return this.request('POST', '/api/prof', d, 6000); }
  // chờ 8 giây; không rõ kết quả thì xem lại ví, không tự gửi lại lệnh mua
  async eco(d) { try { return await this.request('POST', '/api/eco', d, 8000); } catch { return { ok: false, net: true, msg: 'Chưa nối được máy thầy cô.' }; } }
  async hello(p) { try { await this.request('POST', '/api/hello', p, 2500); } catch {} }
  async leaderboard(cls, period, kind) { const r = await this.request('GET', `/api/leaderboard?class=${encodeURIComponent(cls || '')}&period=${period || 'all'}&kind=${kind || 'xp'}`); return r.rows || []; }
}

module.exports = { TeacherServer, StudentClient, lanIPs, MEDIA_RE, HTTP_PORT, UDP_PORT, weekKey, sniff, hkFix };
