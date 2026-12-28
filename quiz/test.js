// Chế độ kiểm tra (2.21): đề giao đủ một lượt, em tự chuyển câu, bài lưu trên máy thầy cô sau mỗi câu. Chấm bằng cùng hàm gradeQ với mọi chế độ khác, chỉ chấm khi nộp hoặc hết giờ.
// Trong lúc làm bài máy em không nhận điểm, thứ hạng, đáp án của ai. Kết quả hiện tới đâu do thầy cô chọn: none, score, answers.
const F = require('./flow'), { hideQ } = require('./hide'), { perm } = require('../grade');
const LOG = { join: 'Vào phòng thi', back: 'Nối lại', lost: 'Mất kết nối', blur: 'Rời cửa sổ làm bài', focus: 'Quay lại cửa sổ', submit: 'Nộp bài', auto: 'Hết giờ, máy tự nộp', stop: 'Thầy cô kết thúc, máy tự nộp', start: 'Bắt đầu làm bài', time: 'Thầy cô đổi thời gian', reopen: 'Thầy cô cho làm tiếp' };
const log = (A, p, e, x) => { if (A.log.length < 4000) A.log.push({ t: Date.now(), u: p ? p.pid : '', n: p ? p.name : '', e, x }); };
const spend = (p, now) => { if (p.at >= 0 && p.atT) p.tq[p.at] = Math.min(36e5, (p.tq[p.at] || 0) + Math.max(0, now - p.atT)); p.atT = now; };
const count = (p) => Object.values(p.ans || {}).filter((x) => x.a !== null).length;
function close(A, p, why, grade, now = Date.now()) {
  if (p.sub || !p.ans) return; if (p.atT) spend(p, now); p.sub = now; p.how = why; p.done = true; p.doneAt = now; p.atT = 0; p.hist = {}; p.correct = 0; p.answered = count(p);
  A.qs.forEach((_, i) => { const x = p.ans[i]; if (!x || x.a === null) return; const [ok, an] = grade(i, x.a); if (ok) p.correct++; F.note(p, i, ok, an, p.tq[i] || 0); });
  p.score = Math.round((p.correct / A.qs.length) * A.scale * 100) / 100; log(A, p, why === 'self' ? 'submit' : why);
}
module.exports = {
  id: 'test', name: 'Kiểm tra', self: true, keep: true, intro: 3000, exam: true, LOG, close,
  create(A, d) { const o = d.opt || {}; A.opt = { mixQ: o.mixQ !== false, mixA: o.mixA !== false, show: ['none', 'score', 'answers'].includes(o.show) ? o.show : 'none', early: o.early !== false, watch: o.watch !== false }; A.scale = +o.scale === 100 ? 100 : 10; A.log = []; A.open = false; },
  join(A, p) { log(A, p, 'join'); },
  init(A, p) { p.o = A.opt.mixQ ? perm(A.code + '|' + p.pid, A.qs.length) : A.qs.map((_, i) => i); p.ans = {}; p.flag = []; p.tq = {}; p.at = -1; p.atT = 0; p.sub = 0; p.done = false; p.cur = -1; p.score = 0; p.correct = 0; p.answered = 0; p.away = 0; p.hist = {}; p.lastSeq = 0; },
  start(A) { log(A, null, 'start'); },
  // k: at (đang xem câu i), save, flag, submit, ev
  act(A, p, a, now) {
    if (a.k === 'ev') { if (['blur', 'focus'].includes(a.e) && A.opt.watch && !p.sub) { if (a.e === 'blur') p.away++; log(A, p, a.e); } return ''; }
    if (p.sub) return a.k === 'submit' ? '' : 'Em đã nộp bài.'; const i = +a.i, okI = Number.isInteger(i) && i >= 0 && i < A.qs.length;
    if (a.k === 'at' && okI) { spend(p, now); p.at = i; return ''; }
    if (a.k === 'flag' && okI) { p.flag = p.flag.filter((x) => x !== i); if (a.v) p.flag.push(i); return ''; }
    if (a.k === 'save' && okI) { const s = JSON.stringify(a.a === undefined ? null : a.a); if (s.length > 4000) return 'Đáp án quá dài.'; if (p.ans[i] && (+a.v || 0) < p.ans[i].v) return null; /* gói cũ tới muộn */ p.ans[i] = { a: JSON.parse(s), v: +a.v || 0 }; p.answered = count(p); return ''; }
    if (a.k === 'submit') { if (!A.opt.early && A.endAt - now > 60000) return 'Thầy cô chưa cho nộp bài sớm.'; close(A, p, 'self', A._g, now); return ''; }
    return null;
  },
  // rớt mạng quá 15 giây và lúc nối lại đều ghi nhật ký
  tick(A, now) { for (const p of A.players.values()) { if (p.bot || p.sub) continue; const off = now - p.seen > 15000; if (off !== !!p.off) { p.off = off; log(A, p, off ? 'lost' : 'back'); } } },
  over: (A) => { const L = [...A.players.values()]; return L.length > 0 && L.every((p) => p.sub); },
  end(A, why) { for (const p of A.players.values()) close(A, p, why || 'auto', A._g); },
  me(A, p) {
    const end = A.phase === 'end', m = { pid: p.pid, sub: p.sub || undefined, how: p.how, done: !!p.sub, total: A.qs.length, answered: p.answered || 0, sv: Object.fromEntries(Object.entries(p.ans || {}).map(([k, x]) => [k, x.v])), flag: p.flag, scale: A.scale };
    if (end || A.open) { if (p.sub && (A.opt.show !== 'none' || A.open)) Object.assign(m, { score: p.score, correct: p.correct }); } return m;
  },
  // đề giao xuống một lần khi máy em hỏi (paper). Hết giờ mà thầy cô cho xem đáp án thì gửi bản đủ
  paper(A, p) { if (A.phase === 'lobby') return undefined; const key = (A.phase === 'end') && (A.open || A.opt.show === 'answers'); return { o: p.o, qs: A.qs.map((q) => (key ? q : hideQ(A, q))), key: key || undefined, ans: Object.fromEntries(Object.entries(p.ans || {}).map(([k, x]) => [k, key && p.hist[k] ? p.hist[k].a : x.a])) /* xem đáp án: đề ở thứ tự gốc nên bài làm cũng đổi về thứ tự gốc */, ok: key ? A.qs.map((_, i) => !!(p.hist[i] && p.hist[i].ok)) : undefined, flag: p.flag }; },
  pub: (A) => ({ opt: { mixA: A.opt.mixA, early: A.opt.early, watch: A.opt.watch, show: A.open ? 'answers' : A.opt.show }, scale: A.scale, quiet: true, mute: true }),
  hide: true, // không gửi bảng xếp hạng cho máy em
  rank: (a, b) => b.score - a.score || (a.sub || Infinity) - (b.sub || Infinity) || a.joined - b.joined,
  row: (A, p) => ({ sub: p.sub || 0, how: p.how, away: p.away || 0, prog: (p.answered || 0) / A.qs.length, flagN: (p.flag || []).length }),
  win: () => false,
  ops: {
    open(A) { if (A.phase !== 'end') return 'Kết thúc bài kiểm tra rồi mới công bố đáp án.'; A.open = true; return ''; },
    reopen(A, pid) { const p = A.players.get(String(pid)); if (!p || A.phase !== 'play' || !p.sub) return 'Không mở lại được bài của em này.'; p.sub = 0; p.done = false; p.how = ''; p.hist = {}; p.score = p.correct = 0; log(A, p, 'reopen'); return ''; },
  },
  bot: (A, p, right) => { if (p.sub) return null; const i = p.o.find((x) => !p.ans[x]); return i === undefined ? (A.opt.early ? { k: 'submit' } : null) : { k: 'save', i, a: right(i, true), v: 1 }; },
};
