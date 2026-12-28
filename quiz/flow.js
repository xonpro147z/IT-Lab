// Lõi "mỗi em một tiến độ" dùng cho chế độ Thông thường và Nhóm (từ 2.21). Chạy trên máy thầy cô, máy em chỉ gửi đáp án và xin dùng vật phẩm.
//  · Lượt chính: đủ mọi câu của đề. Câu phục hồi: câu sai quay lại một lần sau 3 câu, đúng được nửa điểm. Ôn lại: hết đề thì làm lại câu còn sai, tối đa 2 vòng, không tính điểm trò chơi.
//  · Điểm học tập (số câu đúng ngay lần đầu) tách khỏi điểm trò chơi (tốc độ, chuỗi, vật phẩm).
const { hideQ } = require('./hide'), { perm } = require('../grade');
const int = (v, a, b, d) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
// thiết lập thầy cô bật tắt. Thiếu thì lấy mặc định
const DEF = { speed: false, streak: true, items: true, redeem: true, review: true, explain: true, board: true, music: true, fx: true, mix: true, sec: 30 };
function opts(o = {}, d = DEF) { const r = {}; for (const k of Object.keys(d)) r[k] = k === 'sec' ? int(o.sec, 10, 180, d.sec) : o[k] === undefined ? d[k] : !!o[k]; return r; }
const ITEMS = { half: 'Kính lúp: bỏ bớt phương án sai', double: 'Nhân đôi: câu sau được gấp đôi điểm', shield: 'Khiên: sai một câu không mất chuỗi' };
const BASE = 1000, AGAIN = 500;
const sum = (o) => Object.values(o || {});
// mỗi câu em đã làm: f đúng ngay lần đầu, n số lần làm, ok đã làm đúng, t tổng ms, a đáp án gần nhất
function note(p, qi, ok, a, ms) { const H = (p.hist = p.hist || {}), h = H[qi]; if (!h) H[qi] = { f: ok, n: 1, ok, t: ms, a: a === undefined ? null : a, a1: a === undefined ? null : a }; else { h.n++; h.ok = h.ok || ok; h.t += ms; h.a = a === undefined ? null : a; } }
const stat = (p) => { const L = sum(p.hist); return { done: L.length, first: L.filter((h) => h.f).length, master: L.filter((h) => h.ok).length }; };

function init(A, p) {
  p.o = A.opt.mix ? perm(A.code + '|' + p.pid, A.qs.length) : A.qs.map((_, i) => i); p.i = 0; p.stage = 'main'; p.redo = []; p.wrong = []; p.round = 0; p.hist = {}; p.inv = { half: 0, double: 0, shield: 0 }; p.dbl = 0; p.hid = null; p.cur = -1; p.kind = 'main'; p.qn = 0; p.got = 0;
  p.score = 0; p.correct = 0; p.answered = 0; p.streak = 0; p.best = 0; p.done = false; p.last = null; p.lastSeq = p.lastSeq || 0; if (A.phase === 'play') serve(A, p);
}
function serve(A, p, now = Date.now()) {
  p.qn++; p.hid = null; p.qAt = Math.max(now, A.qStart || 0); p.kind = 'main';
  if (p.stage === 'main') {
    const due = p.redo.findIndex((r) => r.at <= p.i || p.i >= p.o.length); if (due >= 0) { p.cur = p.redo.splice(due, 1)[0].qi; p.kind = 'again'; return; }
    if (p.i < p.o.length) { p.cur = p.o[p.i++]; return; }
    p.stage = 'review'; p.wrong = [];
  }
  if (p.stage === 'review') {
    if (!p.wrong.length && A.opt.review && p.round < 2) { p.wrong = p.o.filter((q) => p.hist[q] && !p.hist[q].ok); p.round++; }
    if (p.wrong.length) { p.cur = p.wrong.shift(); p.kind = 'review'; return; }
  }
  p.stage = 'done'; p.done = true; p.doneAt = now; p.cur = -1;
}
function answer(A, p, ok, an, now) {
  const qi = p.cur, ms = Math.max(0, Math.min(6e5, now - p.qAt)), first = p.kind === 'main'; note(p, qi, ok, an, ms); let pts = 0;
  if (p.kind !== 'review') {
    p.answered++; if (ok) { p.correct++; p.streak++; p.best = Math.max(p.best, p.streak); } else if (p.inv.shield && p.streak) { p.inv.shield--; p.kept = 1; } else p.streak = 0;
    if (ok) { pts = p.kind === 'again' ? AGAIN : A.opt.speed ? 600 + Math.round(400 * (1 - Math.min(1, ms / (A.opt.sec * 1000)))) : BASE; if (A.opt.streak && p.streak >= 3) pts += 100; if (p.dbl) pts *= 2; } if (p.dbl) p.dbl = 0;
    if (!ok && first && A.opt.redeem) p.redo.push({ qi, at: p.i + 3 });
  }
  p.score += pts; let item = '';
  if (ok && A.opt.items && p.kind !== 'review' && p.streak > 0 && p.streak % 3 === 0 && sum(p.inv).reduce((a, b) => a + b, 0) < 3) { item = Object.keys(ITEMS)[(p.got++ + p.o[0]) % 3]; p.inv[item]++; }
  p.last = { ok, qi, n: p.qn, pts, kind: p.kind, item: item || undefined, kept: p.kept || undefined, back: (!ok && first && A.opt.redeem) || undefined }; p.kept = 0; serve(A, p, now); p.qAt += ok ? 1000 : A.opt.explain ? 10000 : 2500; // thời gian xem phản hồi và lời giải không tính vào tốc độ
}
function use(A, p, t) {
  if (!A.opt.items) return 'Thầy cô đang tắt vật phẩm.'; if (!Object.hasOwn(ITEMS, t) || !p.inv[t]) return 'Em chưa có vật phẩm này.'; if (p.cur < 0 || p.kind === 'review') return 'Lúc này chưa dùng được.';
  if (t === 'half') { const q = A.qs[p.cur]; if (!(q.t === 'one' && q.o.length > 2)) return 'Kính lúp chỉ dùng cho câu chọn một đáp án.'; if (p.hid) return 'Câu này đã bớt phương án rồi.'; const w = perm(p.pid + p.qn, q.o.length).filter((i) => i !== q.a); p.hid = w.slice(0, Math.floor(w.length / 2) || 1); p.inv.half--; }
  if (t === 'double') { if (p.dbl) return 'Em đang dùng Nhân đôi rồi.'; p.dbl = 1; p.inv.double--; }
  if (t === 'shield') return 'Khiên tự bảo vệ khi em trả lời sai.'; return '';
}
// phần riêng của em gửi xuống. Câu đang hỏi không kèm đáp án
function me(A, p, rank) {
  const q = p.cur >= 0 && A.qs[p.cur] ? hideQ(A, A.qs[p.cur]) : null; if (q && p.hid) q.hide = p.hid; const s = stat(p), L = p.last;
  return { pid: p.pid, score: p.score, rank: A.opt.board ? rank : undefined, streak: p.streak, best: p.best, correct: p.correct, answered: p.answered, cur: p.cur, qn: p.qn, q, kind: p.kind, i: Math.min(p.i, p.o ? p.o.length : 0), total: A.qs.length, stage: p.stage, done: !!p.done, first: s.first, master: s.master, left: p.stage === 'review' ? p.wrong.length + (p.kind === 'review' && p.cur >= 0 ? 1 : 0) : undefined, inv: A.opt.items ? p.inv : undefined, dbl: p.dbl || undefined, team: p.team,
    last: L ? { ok: L.ok, qn: L.n, pts: L.pts, kind: L.kind, item: L.item, kept: L.kept, back: L.back, q: A.opt.explain ? A.qs[L.qi] : undefined } : null };
}
module.exports = { int, opts, DEF, ITEMS, note, stat, init, serve, answer, use, me };
