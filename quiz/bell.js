// Rung chuông vàng. Cả lớp cùng trả lời một câu, sai là rời sàn. Luật chạy trên máy thầy cô; máy em chỉ gửi đáp án.
//  · Mỗi em có 1–3 cơ hội (lives). Hết cơ hội thì sang khán đài, vẫn trả lời tiếp để học và để có tên trong lượt cứu trợ.
//  · Cả sàn cùng sai: không ai bị loại, tránh trận dừng sớm vì một câu quá khó.
//  · Máy em rớt mạng đúng lúc hết giờ: được bỏ qua tối đa 2 câu, không bị loại oan.
//  · Còn trên sàn khi hết câu hỏi thì được rung chuông.
const OFF = 8000, SPARE = 2, BADGE_MIN = 5, BADGE_Q = 10;
const on = (A) => [...A.players.values()].filter((p) => p.alive);
const int = (v, a, b, d) => (Number.isInteger(+v) && v !== null && v !== '' ? Math.max(a, Math.min(b, +v)) : d);

module.exports = {
  id: 'bell', name: 'Rung chuông vàng', intro: 8500,
  create(A, d) { A.bell = { lives: int(d.lives, 1, 3, 1), rescues: int(d.rescues, 0, 3, 1), used: 0, fell: [], back: [], spared: [], all: false, log: [] }; },
  // vào trước câu 1 thì có chỗ trên sàn; vào muộn ngồi khán đài, chờ cứu trợ hoặc thầy cô cho vào
  join(A, p) { p.alive = A.phase === 'lobby'; p.hearts = p.alive ? A.bell.lives : 0; p.side = 0; p.outAt = p.alive ? -1 : A.qi; p.late = !p.alive; p.spare = 0; },
  start(A) { for (const p of A.players.values()) { p.alive = true; p.hearts = A.bell.lives; p.outAt = -1; p.late = false; } A.bell.n0 = A.players.size; },
  // khán đài trả lời đúng: tính số câu đúng, không tính điểm thi
  points(A, p, pts) { if (p.alive) return pts; if (pts) p.side++; return 0; },
  // chạy đúng một lần khi hết giờ một câu
  reveal(A, now) {
    const B = A.bell, L = on(A), fell = [], spared = []; B.fell = []; B.back = []; B.spared = []; B.all = false;
    for (const p of L) { const x = p.answers[A.qi]; if (x && x.ok) { p.spare = 0; continue; } if (!x && !p.bot && now - p.seen > OFF && p.spare < SPARE) { p.spare++; spared.push(p); continue; } fell.push(p); }
    B.spared = spared.map((p) => p.pid);
    if (fell.length && fell.length === L.length) B.all = true;
    else for (const p of fell) { p.hearts--; if (p.hearts <= 0) { p.alive = false; p.outAt = A.qi; p.side = 0; B.fell.push(p.pid); } }
    B.log.push({ qi: A.qi, on: L.length, fell: B.fell.length, all: B.all || undefined });
  },
  over(A) { return A.qi >= 0 && !on(A).length; }, // chỉ khi các em trên sàn đã rời phòng hết
  rank: (a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || (a.alive ? 0 : b.outAt - a.outAt) || b.score - a.score || b.correct - a.correct || a.joined - b.joined,
  pub(A) { const B = A.bell, L = [...A.players.values()].slice(0, 80); return { bell: { on: on(A).length, n: A.players.size, lives: B.lives, left: B.rescues - B.used, fell: B.fell, back: B.back, all: B.all, last: A.qi === A.qs.length - 1 || undefined, win: A.phase === 'end' ? B.win : undefined }, seats: L.map((p) => [p.pid, p.name, p.look, p.class]), st: L.map((p) => (p.alive ? 2 : 0) + (p.answers[A.qi] ? 1 : 0)).join('') }; },
  me: (A, p) => ({ alive: !!p.alive, hearts: p.hearts, side: p.side, outAt: p.outAt, late: p.late || undefined, spared: A.bell.spared.includes(p.pid) || undefined, back: A.bell.back.includes(p.pid) || undefined, win: A.phase === 'end' ? !!p.alive : undefined }),
  row: (A, p) => ({ alive: !!p.alive, hearts: p.hearts, side: p.side, outAt: p.outAt, late: !!p.late }),
  end(A) { A.bell.win = A.bell.log.length ? on(A).map((p) => p.pid) : []; },
  win: (A, p) => A.bell.win.includes(p.pid),
  badge: (A, p, real) => (real >= BADGE_MIN && A.qi + 1 >= BADGE_Q && A.qi === A.qs.length - 1 && A.bell.win.includes(p.pid) && p.answers[A.qi] && p.answers[A.qi].ok ? 'bell' : undefined),
  ops: {
    // cứu trợ: how = 'all' gọi cả khán đài, 'best' gọi nửa số em trả lời đúng nhiều nhất từ lúc rời sàn (em bằng số câu đúng cuối danh sách cũng được gọi)
    rescue(A, how) {
      const B = A.bell; if (A.phase !== 'reveal') return 'Cứu trợ được sau khi hiện đáp án.'; if (B.used >= B.rescues) return 'Đã dùng hết lượt cứu trợ.';
      const L = [...A.players.values()].filter((p) => !p.alive).sort((a, b) => b.side - a.side); if (!L.length) return 'Khán đài đang trống.';
      let pick = L; if (how !== 'all') { const k = L[Math.ceil(L.length / 2) - 1].side; pick = L.filter((p) => p.side >= Math.max(1, k)); if (!pick.length) return 'Khán đài chưa có em nào trả lời đúng. Thầy cô có thể gọi cả khán đài.'; }
      B.used++; for (const p of pick) { p.alive = true; p.hearts = 1; p.outAt = -1; p.late = false; } B.back = pick.map((p) => p.pid); B.fell = B.fell.filter((x) => !B.back.includes(x)); B.log.push({ qi: A.qi, back: pick.length }); return '';
    },
    // thầy cô cho riêng một em vào lại (máy hỏng, vào muộn vì lý do chính đáng)
    revive(A, pid) { const p = A.players.get(String(pid)); if (!p) return 'Không thấy em này.'; if (A.phase === 'question') return 'Chờ hết câu này rồi cho em vào.'; if (p.alive) return ''; p.alive = true; p.hearts = 1; p.outAt = -1; p.late = false; A.bell.back = [...A.bell.back, p.pid]; A.bell.fell = A.bell.fell.filter((x) => x !== p.pid); return ''; },
  },
};
