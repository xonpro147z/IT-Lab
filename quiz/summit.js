// Đường đua đỉnh núi: 700 m, 7 vùng. Câu đúng leo lên một bước, câu sai tụt một chút nhưng không bao giờ dưới trạm vừa qua.
//  · Vùng 2, 4, 5 rẽ hai đường: cầu treo (bước thường) hoặc dây leo (đúng ×1,25, sai tụt 3/4 bước).
//  · Đúng 3 câu liền: bệ nhảy, thêm nửa bước. Cửa vùng 4 và 6 có câu thử thách: đúng nhận vật phẩm, sai không tụt.
//  · Nhóm cuối bảng được tiếp tế một phao cứu hộ mỗi phút. Người đầu tiên lên đỉnh thì cả lớp còn 90 giây.
const P = require('./play'); const ZONES = ['Chân núi', 'Rừng xanh', 'Thác nước', 'Vách đá', 'Hang pha lê', 'Núi tuyết', 'Đỉnh núi'], LEN = 700, Z = 100, FORK = [1, 3, 4], GATE = [3, 5], HOLD = 1000, LAST = 90000, AID = 60000, MAX = 1.5;
const zone = (h) => Math.min(6, Math.floor(h / Z)), all = (A) => [...A.players.values()], order = (a, b) => (a.done && b.done ? a.doneAt - b.doneAt : (b.done ? 1 : 0) - (a.done ? 1 : 0)) || b.h - a.h || b.correct - a.correct || a.joined - b.joined;
function enter(A, p, z, now) { p.cp = z; if (FORK.includes(z)) { p.fork = now + 12000; p.way = 0; } else p.way = 0; if (GATE.includes(z)) p.gate = 1; }
module.exports = {
  id: 'summit', name: 'Đường đua đỉnh núi', self: true, keep: true, part: true, intro: 9000, ZONES, LEN, FORK,
  create(A, d) { A.opt = P.opts(d.opt); A.need = P.int(d.steps, 10, 24, 16); A.first = 0; },
  init(A, p) { P.init(A, p); p.h = 0; p.cp = 0; p.way = 0; p.fork = 0; p.gate = 0; p.fast = 0; p.it = { fast: 1, save: 0 }; p.aid = 0; p.slips = 0; if (A.phase === 'play') P.next(A, p, Date.now()); },
  act(A, p, a, now, grade) {
    if (p.done) return null; if (a.k === 'way') { if (!p.fork) return null; p.way = +a.w ? 1 : 0; p.fork = 0; return ''; } if (p.fork) return 'Em chọn đường trước nhé.';
    if (a.k === 'item') { if (a.t !== 'fast' || !A.opt.items) return 'Vật phẩm này tự dùng khi cần.'; if (!p.it.fast) return 'Em chưa có giày tăng tốc.'; if (p.fast) return 'Em đang dùng giày tăng tốc rồi.'; p.it.fast--; p.fast = 2; return ''; }
    if (!P.fits(p, a, now)) return null; const [ok, an] = grade(p.cur, a.a), step = LEN / A.need, gate = p.gate, was = p.h; P.mark(A, p, ok, an, now, HOLD); p.gate = 0;
    if (ok) {
      let k = 1; if (p.way) k *= 1.25; if (p.fast) { k *= 1.5; p.fast--; } k = Math.min(MAX, k); const pad = p.streak % 3 === 0; p.h = Math.min(LEN, p.h + step * (k + (pad ? 0.5 : 0))); let got = ''; if (gate && A.opt.items) { got = p.it.save ? 'fast' : 'save'; p.it[got] = Math.min(2, p.it[got] + 1); }
      P.event(p, pad ? 'pad' : 'up', { d: Math.round(p.h - was), got: got || undefined }); const z = zone(p.h); if (p.h >= LEN) { p.done = true; p.doneAt = now; p.cur = -1; if (!A.first) { A.first = now; A.endAt = Math.min(A.endAt, now + LAST); } P.event(p, 'top', { d: Math.round(p.h - was) }); } else if (z > p.cp) enter(A, p, z, now);
    } else if (gate) P.event(p, 'miss', { d: 0 }); else if (p.it.save && p.h > p.cp * Z) { p.it.save--; P.event(p, 'save', { d: 0 }); } else { p.h = Math.max(p.cp * Z, p.h - step * (p.way ? 0.75 : 0.25)); p.slips++; P.event(p, 'slip', { d: Math.round(p.h - was) }); }
    p.score = Math.round(p.h); if (!p.done) P.next(A, p, now + (ok ? 0 : HOLD)); return '';
  },
  tick(A, now) { if (A.phase !== 'play' || now < A.qStart) return; for (const p of A.players.values()) if (p.fork && now > p.fork) { p.fork = 0; p.way = 0; } if (!A.opt.items || now - (A.aidAt || A.qStart) < 5000) return; A.aidAt = now; const L = all(A).sort(order), n = Math.floor(L.length / 4); if (now - A.qStart > 45000 && n) for (const p of L.slice(-n)) if (!p.done && !p.it.save && now - p.aid > AID) { p.aid = now; p.it.save = 1; } },
  over: (A) => { const L = P.live(A); return L.length > 0 && L.every((p) => p.done); },
  rank: order, win: (A, p) => { const L = all(A).sort(order); return p.h > 0 && L[0] === p; },
  end(A) { all(A).sort(order).forEach((p) => { p.xt = p.done ? `Lên đỉnh sau ${Math.floor((p.doneAt - A.qStart) / 60000)} phút ${Math.round(((p.doneAt - A.qStart) % 60000) / 1000)} giây` : `${Math.round(p.h)} m, ${ZONES[zone(p.h)]}`; }); },
  me(A, p, rank) { return { ...P.view(A, p), rank, h: Math.round(p.h), z: zone(p.h), cp: p.cp, way: p.way, fork: p.fork ? Math.max(0, p.fork - (A.paused ? A.pauseAt : Date.now())) : 0, gate: !!p.gate, fast: p.fast, it: A.opt.items ? p.it : undefined, step: Math.round(LEN / A.need), done: p.done, win: A.phase === 'end' ? this.win(A, p) : undefined }; },
  pub(A) { const L = all(A).slice(0, 80); return { opt: A.opt, sm: { len: LEN, first: A.first ? 1 : 0 }, seats: P.seats(A), pos: L.map((p) => Math.round(p.h)), st: L.map((p) => (p.done ? 'd' : p.way ? 'v' : 'n')).join('') }; },
  tv(A) { return { len: LEN, zones: ZONES, first: A.first ? 1 : 0 }; }, row: (A, p) => ({ ...P.row(A, p), h: Math.round(p.h), way: p.way, slips: p.slips }),
  shift(A, d) { if (A.first) A.first += d; if (A.aidAt) A.aidAt += d; for (const p of all(A)) P.later(p, ['hold', 'fork', 'aid'], d); },
  bot: (A, p, right) => (p.fork ? { k: 'way', w: P.rnd() < 0.5 ? 1 : 0 } : p.cur >= 0 && P.rnd() < 0.4 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null),
};
