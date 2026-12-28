// Báo cáo một trận: dữ liệu gọn để lưu lại, xem lại và xuất Excel. Chỉ nằm trên máy thầy cô.
const cut = (s, n = 400) => String(s === undefined || s === null ? '' : s).replace(/\*\*|==|\{(đỏ|xanh|lá|cam|tím)\}|\{\/\}/g, '').slice(0, n);
// đáp án dạng chữ (cùng nghĩa với answerText, givenText của src/ic3/qrender.js)
function text(q, a) {
  if (a === undefined || a === null || (Array.isArray(a) && !a.length)) return '';
  const yn = (v) => (v === true ? (q.lab || ['Đúng'])[0] : v === false ? (q.lab || [0, 'Sai'])[1] : '–');
  try {
    switch (q.t) {
      case 'one': case 'drop': return cut(q.o[a]);
      case 'multi': return cut(a.map((i) => q.o[i]).join('; '));
      case 'yesno': return a.map(yn).join(', ');
      case 'match': return cut(q.L.map((l, i) => `${l} → ${a[i] === null || a[i] === undefined ? '?' : q.R[a[i]]}`).join('; '));
      case 'order': return cut(a.map((i) => q.items[i]).join(' → '));
      case 'hot': return typeof a === 'string' ? 'Vùng đúng trên hình' : a.id ? 'Bấm trúng một vùng' : 'Bấm ngoài vùng';
    }
  } catch {}
  return '';
}
const right = (q) => (q.t === 'order' ? text(q, q.items.map((_, i) => i)) : q.t === 'hot' ? 'Vùng đúng trên hình' : text(q, q.a));
// bài làm của em ở câu k, cùng một dạng cho mọi chế độ. ok: đúng ngay lần đầu, m: đã làm đúng (kể cả sau khi luyện lại), n: số lần làm
const cell = (q, h, x) => (h ? { ok: !!h.f, m: !!h.ok, n: h.n, t: Math.round(h.t / 100) / 10, s: text(q, h.a1) } : x ? { ok: !!x.ok, m: !!x.ok, n: 1, t: Math.round(x.t / 100) / 10, s: text(q, x.ans) } : null);
const r1 = (x) => Math.round(x * 10) / 10;
function makeReport(A, ranked, modeName) {
  const P = ranked.filter((p) => !p.bot), n = A.self ? (P.some((p) => p.hist && Object.keys(p.hist).length) ? A.qs.length : 0) : A.qi + 1, qs = A.qs.slice(0, n), tn = A.tn || {}, exam = A.mode === 'test', relay = A.form === 'relay' || !!require('./engine').hook(A).part; // tiếp sức và năm trò Sân chơi 2.21.1: mỗi em chỉ gặp một phần đề, câu chưa gặp không phải bỏ trống
  const rows = P.map((p) => qs.map((q, k) => cell(q, p.hist && p.hist[k], p.answers && p.answers[k])));
  // chủ đề của lớp: tỉ lệ đúng ngay lần đầu. Dưới 2 câu thì chưa đủ để nói là yếu
  const topicsOf = (R) => { const T = new Map(); R.forEach((a) => a.forEach((x, k) => { const t = tn[qs[k].id]; if (!t || (relay && !x)) return; const v = T.get(t) || { tp: t, of: 0, ok: 0 }; v.of++; if (x && x.ok) v.ok++; T.set(t, v); })); return [...T.values()].sort((a, b) => a.ok / a.of - b.ok / b.of); };
  return {
    v: 2, code: A.code, title: A.title, mode: A.mode, form: A.form, part: relay || undefined, name: modeName, at: A.created, end: Date.now(), time: A.time, dur: A.self ? A.dur : undefined, total: A.qs.length, asked: n, setId: A.setId || '', cls: [...new Set(P.map((p) => p.class))].sort(), scale: A.scale, self: !!A.self,
    players: P.map((p, i) => {
      const a = rows[i], did = a.filter(Boolean), own = relay ? did.length : n, ok = did.filter((x) => x.ok).length, m = did.filter((x) => x.m).length, weak = topicsOf([a]).filter((t) => t.of >= 2 && t.ok / t.of < 0.6).slice(0, 3).map((t) => t.tp);
      return { u: p.u || '', name: p.name, cls: p.class, rank: i + 1, score: p.score, correct: p.correct, answered: A.self ? p.answered || 0 : Object.keys(p.answers).length, win: p.alive === undefined ? undefined : !!p.alive, outAt: p.outAt === undefined || p.alive ? undefined : p.outAt + 1, late: p.late || undefined, team: p.team,
        first: ok, of: own, wrong: did.length - ok, blank: own - did.length, master: m, sec: r1(did.reduce((s, x) => s + x.t, 0)), study: own ? (exam ? p.score : r1((ok / own) * 10)) : null, weak, xt: p.xt, how: p.how, away: p.away || undefined, a };
    }),
    topics: topicsOf(rows), teams: A.td ? require('./engine').hook(A).teams(A).map(({ cap, ...t }) => ({ ...t, capName: (P.find((p) => p.pid === cap) || {}).name || '', win: !!(A.gw && A.gw.includes(t.i)) })) : undefined, coop: A.form === 'coop' ? { have: require('./group').have(A), need: require('./group').need(A) } : undefined,
    log: A.log ? A.log.map((x) => ({ t: x.t, n: x.n, e: x.e, x: x.x })) : undefined, raw: qs,
    qs: qs.map((q, k) => { const L = rows.map((a) => a[k]).filter(Boolean), w = new Map(); for (const x of L) if (!x.ok) { const s = x.s || '(không rõ)'; w.set(s, (w.get(s) || 0) + 1); } return { id: q.id, t: q.t, tp: tn[q.id] || '', q: cut(q.q, 600), a: right(q), e: cut(q.e, 400), n: L.length, right: L.filter((x) => x.ok).length, later: L.filter((x) => x.m && !x.ok).length, miss: relay ? 0 : P.length - L.length, wrong: [...w].sort((a, b) => b[1] - a[1]).slice(0, 3), sec: L.length ? r1(L.reduce((s, x) => s + x.t, 0) / L.length) : 0 }; }),
  };
}
// câu nhiều em sai nhất: tính cả em bỏ trống, câu dưới 3 em làm thì chưa đủ để kết luận nhưng vẫn liệt kê
const hardest = (R) => R.qs.map((q, i) => ({ ...q, i: i + 1, bad: q.n - q.right + q.miss, of: q.n + q.miss })).filter((q) => q.of && q.bad).sort((a, b) => b.bad / b.of - a.bad / a.of || b.bad - a.bad);
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 1000 : 0);
// câu cần ôn: của một em (u hoặc tên) hoặc của cả lớp (từ `at` phần lớp sai trở lên). Trả câu gốc để dựng đề mới
function redo(R, { who = '', at = 0.4 } = {}) {
  const raw = R.raw || []; if (!raw.length) return []; if (who) { const p = R.players.find((x) => (x.u || x.name + '|' + x.cls) === who); return p ? raw.filter((_, k) => !(p.a[k] ? p.a[k].ok : R.part || R.form === 'relay')) : []; }
  return hardest(R).filter((q) => q.bad / q.of >= at).map((q) => raw[q.i - 1]);
}
// tiến độ qua các lần làm cùng một bộ đề, cũ trước mới sau
function progress(L) {
  const S = L.filter((R) => R.asked).sort((a, b) => a.at - b.at), W = new Map(); S.forEach((R, i) => R.players.forEach((p) => { const k = p.u || p.name + '|' + p.cls; const w = W.get(k) || { name: p.name, cls: p.cls, v: S.map(() => null) }; w.v[i] = pct(p.first === undefined ? p.correct : p.first, p.of ?? R.asked); W.set(k, w); }));
  const mean = (R) => { const v = R.players.map((p) => pct(p.first === undefined ? p.correct : p.first, p.of ?? R.asked)); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 1000) / 1000 : 0; };
  return { runs: S.map((R) => ({ at: R.at, name: R.name, n: R.players.length, mean: mean(R) })), who: [...W.values()].sort((a, b) => a.cls.localeCompare(b.cls, 'vi') || a.name.localeCompare(b.name, 'vi')) };
}
const LOGN = () => require('./test').LOG, mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
// các trang tính cho xlsxwrite.js
function sheets(R, prog) {
  const bell = R.mode === 'bell', exam = R.mode === 'test', d = (t) => new Date(t).toLocaleString('vi-VN'), H = hardest(R), more = R.v >= 2 && R.asked, xt = R.players.some((p) => p.xt), team = R.teams && ((i) => (R.teams.find((t) => t.i === i) || {}).name || '');
  const S = [{ name: 'Kết quả', cols: [7, 28, 10, 18, 11, 11, 11, 11, ...(bell ? [22] : []), ...(more ? [13, 13, 10, 10, 13, 14, 40] : []), ...(team ? [18] : []), ...(exam ? [24, 14] : []), ...(xt ? [34] : [])], head: 4, freeze: 1, rows: [[{ v: `${R.name}: ${R.title}`, s: 'title' }], [{ v: `Phòng ${R.code}, ${d(R.at)}. ${R.asked ? `${R.self ? 'Đề' : 'Đã hỏi'} ${R.self ? R.asked : R.asked + '/' + R.total} câu, ` : ''}${R.players.length} học sinh.${more ? ' Đúng lần đầu là điểm học tập; điểm trò chơi có thêm tốc độ, chuỗi và vật phẩm.' : ''}${R.part ? ' Trò này chỉ tính những câu em đã trả lời.' : ''}`, s: 'note' }], [],
    ['Hạng', 'Họ và tên', 'Lớp', 'Tên đăng nhập', 'Đúng', 'Đã trả lời', 'Tỉ lệ đúng', exam ? `Điểm (thang ${R.scale})` : 'Điểm trò chơi', ...(bell ? ['Rung chuông vàng'] : []), ...(more ? ['Đúng lần đầu', 'Thành thạo', 'Sai', 'Bỏ trống', 'Thời gian', 'Điểm học tập', 'Chủ đề còn yếu'] : []), ...(team ? ['Đội'] : []), ...(exam ? ['Nộp bài', 'Rời cửa sổ'] : []), ...(xt ? ['Trong trò chơi'] : [])],
    ...R.players.map((p) => [p.rank, p.name, p.cls, p.u, p.correct, p.answered, { v: pct(p.correct, R.self ? p.answered : R.asked || p.answered), s: 'pct' }, p.score, ...(bell ? [p.win ? 'Trụ lại tới cuối' : p.late ? 'Vào muộn, ở khán đài' : `Rời sàn ở câu ${p.outAt}`] : []),
      ...(more ? [{ v: pct(p.first, p.of ?? R.asked), s: 'pct' }, { v: pct(p.master, p.of ?? R.asked), s: 'pct' }, p.wrong, p.blank, mmss(p.sec), p.study, p.weak.join(', ')] : []), ...(team ? [team(p.team)] : []), ...(exam ? [{ self: 'Tự nộp', auto: 'Hết giờ, tự nộp', stop: 'Thầy cô kết thúc' }[p.how] || '', p.away || 0] : []), ...(xt ? [p.xt || ''] : [])])] }];
  if (R.teams) S.push({ name: 'Các đội', cols: [22, 10, 14, 16, 16, 24, 14], head: 1, freeze: 1, rows: [['Đội', 'Số em', 'Điểm đội', 'Tổng điểm các em', 'Câu đúng', 'Đội trưởng', 'Kết quả'], ...R.teams.filter((t) => t.n).map((t) => [t.name, t.n, t.avg, t.sum, t.right, t.capName, t.win ? (R.form === 'coop' ? 'Đạt mốc' : 'Thắng') : ''])] });
  if (R.qs.length) {
    S.push({ name: 'Câu sai nhiều', cols: [7, 60, 34, 12, 12, 12, 50], head: 1, freeze: 1, rows: [['Câu', 'Nội dung', 'Đáp án đúng', 'Sai', 'Bỏ trống', 'Tỉ lệ chưa đúng', 'Các em hay chọn nhầm'], ...H.map((q) => [q.i, q.q, q.a, q.n - q.right, q.miss, { v: pct(q.bad, q.of), s: 'pct' }, q.wrong.map(([s, n]) => `${s} (${n} em)`).join('\n')])] });
    S.push({ name: 'Từng câu', cols: [7, 60, 34, 12, 12, 12, 16, 50, 16, 34], head: 1, freeze: 1, rows: [['Câu', 'Nội dung', 'Đáp án đúng', 'Đúng', 'Sai', 'Bỏ trống', 'Trung bình (giây)', 'Giải thích', 'Đúng sau luyện', 'Chủ đề'], ...R.qs.map((q, i) => [i + 1, q.q, q.a, q.right, q.n - q.right, q.miss, q.sec, q.e, q.later || 0, q.tp || ''])] });
    if (R.topics && R.topics.length) S.push({ name: 'Theo chủ đề', cols: [50, 14, 14, 16], head: 1, freeze: 1, rows: [['Chủ đề', 'Lượt làm', 'Đúng lần đầu', 'Tỉ lệ'], ...R.topics.map((t) => [t.tp, t.of, t.ok, { v: pct(t.ok, t.of), s: 'pct' }])] });
    S.push({ name: 'Bài làm', cols: [28, 10, ...R.qs.map(() => 22)], head: 1, freeze: 1, rows: [['Họ và tên', 'Lớp', ...R.qs.map((_, i) => `Câu ${i + 1}`)], ...R.players.map((p) => [p.name, p.cls, ...p.a.map((x) => (x ? { v: x.ok ? 'Đúng' : (x.m ? `Đúng ở lần ${x.n}, lần đầu: ` : 'Sai: ') + (x.s || '?'), s: x.ok || x.m ? 'ok' : 'no' } : ''))])] });
  }
  if (prog && prog.runs.length > 1) S.push({ name: 'Tiến độ', cols: [28, 10, ...prog.runs.map(() => 18)], head: 1, freeze: 1, rows: [['Họ và tên', 'Lớp', ...prog.runs.map((r) => `${new Date(r.at).toLocaleDateString('vi-VN')} ${r.name}`)], ['Cả lớp', '', ...prog.runs.map((r) => ({ v: r.mean, s: 'pct' }))], ...prog.who.map((w) => [w.name, w.cls, ...w.v.map((v) => (v === null ? '' : { v, s: 'pct' }))])] });
  if (R.log) S.push({ name: 'Nhật ký', cols: [22, 28, 40], head: 1, freeze: 1, rows: [['Thời điểm', 'Học sinh', 'Sự kiện'], ...R.log.map((x) => [d(x.t), x.n || '', (LOGN()[x.e] || x.e) + (x.e === 'time' ? ` (${x.x > 0 ? '+' : ''}${Math.round(x.x / 6) / 10} phút)` : '')])] });
  return S;
}
module.exports = { makeReport, hardest, sheets, text, right, redo, progress };
