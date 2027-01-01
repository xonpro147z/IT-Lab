// Đua xe kiến thức. Cả lớp trả lời cùng một câu lúc xe đang chạy đều; hết giờ thì xe trả lời đúng tăng tốc. Không ai phải vừa lái vừa đọc đề.
//  · Quãng đường = điểm. Đúng được 100 m, nhanh thêm tối đa 20 m, đúng liên tiếp thêm tối đa 20 m. Sai hoặc bỏ trống thì không được tăng tốc.
//  · Một câu đúng dù chậm (100 m) luôn hơn mọi phần thưởng của một câu (40 m): kiến thức quyết định, không phải tốc độ bấm.
//  · Đồng đội: so trung bình quãng đường của các em trong đội, đội đông hay ít đều công bằng.
const BASE = 100, FAST = 20, STREAK = 20, MAX = BASE + FAST + STREAK;
const shown = (A, p) => p.score - (A.phase === 'question' && p.answers[A.qi] ? p.answers[A.qi].pts : 0);
module.exports = {
  id: 'race', name: 'Đua xe kiến thức', MAX, intro: 8500,
  create(A, d = {}) { const m = d.opt && d.opt.map; A.race = { win: null, best: 0, map: typeof m === 'string' && /^[a-z]{2,12}$/.test(m) ? m : 'bay' }; },
  join(A, p) { p.late = A.phase !== 'lobby' || undefined; },
  start(A) { for (const p of A.players.values()) p.late = undefined; },
  points(A, p, pts) { if (!pts) return 0; const quick = Math.max(0, Math.min(1, (pts - (p.streak >= 3 ? 100 : 0) - 500) / 500)); return BASE + Math.round(FAST * quick) + Math.min(STREAK, 5 * Math.max(0, p.streak - 1)); },
  reveal(A) { A.race.best = Math.max(0, ...[...A.players.values()].map((p) => (p.answers[A.qi] ? p.answers[A.qi].pts : 0))); },
  // pos: quãng đường đã công bố, cùng thứ tự với seats
  pub(A) { const L = [...A.players.values()].slice(0, 80); return { race: { map: A.race.map, max: A.qs.length * MAX, last: A.qi === A.qs.length - 1 || undefined, win: A.phase === 'end' ? A.race.win : undefined }, seats: L.map((p) => [p.pid, p.name, p.look, p.class, p.team]), pos: L.map((p) => shown(A, p)), st: L.map((p) => 2 + (p.answers[A.qi] ? 1 : 0)).join('') }; },
  me: (A, p) => ({ late: p.late, win: A.phase === 'end' ? module.exports.win(A, p) : undefined }),
  row: (A, p) => ({ late: !!p.late }),
  end(A) {
    const L = [...A.players.values()]; if (A.nTeams) { const T = Array.from({ length: A.nTeams }, (_, i) => { const M = L.filter((p) => p.team === i); return M.length ? M.reduce((s, p) => s + p.score, 0) / M.length : 0; }), top = Math.max(...T), W = T.map((v, i) => [v, i]).filter(([v]) => v === top && v > 0); A.race.win = W.length === 1 ? { team: W[0][1] } : { team: null }; return; }
    const top = Math.max(0, ...L.map((p) => p.score)); A.race.win = { pids: top ? L.filter((p) => p.score === top).map((p) => p.pid) : [] };
  },
  win: (A, p) => !!A.race.win && (A.nTeams ? A.race.win.team !== null && p.team === A.race.win.team : A.race.win.pids.includes(p.pid)),
};
