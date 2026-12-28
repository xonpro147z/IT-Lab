// Đấu trường năng lượng: nhìn từ trên xuống, cả lớp trên một hòn đảo. Trả lời đúng được năng lượng, năng lượng dùng để thi triển kỹ năng.
// Máy thầy cô giữ vị trí, đạn, tim và điểm. Máy em chỉ gửi "muốn đi tới đây", "dùng kỹ năng này", rồi vẽ mượt giữa hai lần nhận.
//  · Đọc câu hỏi thì đứng yên trong bong bóng, không ai chạm được, nhưng cũng không chiếm trạm, không nhận điểm trạm. Bỏ câu thì 8 giây sau mới mở câu mới.
//  · Hạ gục chỉ là về vạch xuất phát 4 giây. Mọi điểm đều cần năng lượng, mà năng lượng chỉ đến từ câu đúng.
const P = require('./play'), G = require('./group'); const W = 34, H = 22, R = 0.7, V = 5.2, DT = 50, HP = 3, EN = 10;
const SK = { ball: [2, 900], shield: [2, 9000], heal: [3, 10000], fast: [1, 7000], blink: [2, 6000], wave: [3, 9000], help: [2, 8000], cap: [3, 1500] }; // [năng lượng, hồi chiêu ms]
const ROCK = [[-20, 0, 2.2], [20, 0, 2.2], [-11, -14, 1.8], [11, -14, 1.8], [-11, 14, 1.8], [11, 14, 1.8], [0, -17, 1.6], [0, 17, 1.6], [-26, -12, 1.7], [26, -12, 1.7], [-26, 12, 1.7], [26, 12, 1.7]], STN = [[0, 0], [-19, -9], [19, -9], [-19, 9], [19, 9]], SPA = [[-29, 0], [29, 0]], MOAT = [6, 8.6], BR = 2.1;
const r1 = (x) => Math.round(x * 10) / 10, all = (A) => [...A.players.values()], foe = (A, a, b) => a !== b && (!A.nTeams || a.team !== b.team);
// chỗ đứng được: trong đảo hình bầu dục, không trong hào nước (trừ bốn cây cầu), không trong đá
function free(x, y) { if ((x / W) ** 2 + (y / H) ** 2 > 1) return false; const d = Math.hypot(x, y); if (d > MOAT[0] && d < MOAT[1] && Math.abs(x) > BR && Math.abs(y) > BR) return false; for (const [a, b, r] of ROCK) if ((x - a) ** 2 + (y - b) ** 2 < (r + R) ** 2) return false; return true; }
function spawn(A, p) { const L = A.nTeams ? all(A).filter((x) => x.team === p.team) : all(A), i = Math.max(0, L.indexOf(p)), n = A.nTeams || 1, a0 = A.nTeams ? (p.team / n) * Math.PI * 2 + Math.PI / 4 : 0, a = A.nTeams ? a0 + ((i % 4) - 1.5) * 0.13 : ((i * 0.618034) % 1) * Math.PI * 2; let k = 0.9 - (A.nTeams ? Math.floor(i / 4) % 3 : i % 3) * 0.07; for (; k > 0.4; k -= 0.02) if (free(Math.cos(a) * W * k, Math.sin(a) * H * k)) break; return [Math.cos(a) * W * k, Math.sin(a) * H * k]; }
function born(A, p, now) { const [x, y] = spawn(A, p); Object.assign(p.e, { x, y, tx: null, ty: null, hp: HP, dead: 0, safe: now + 5000, sh: 0, sp: 0, ask: 0, kx: 0, ky: 0 }); }
const busy = (p) => p.e.ask || p.e.dead, tough = (p, now) => p.e.ask || p.e.dead || now < p.e.safe || now < p.e.sh;
function fx(A, k, x, y, o) { const E = A.tmp; E.ev.push({ i: ++E.evn, k, x: r1(x), y: r1(y), ...o }); if (E.ev.length > 40) E.ev.splice(0, E.ev.length - 40); }
function move(p, dx, dy) { const e = p.e; if (free(e.x + dx, e.y + dy)) { e.x += dx; e.y += dy; return true; } if (dx && free(e.x + dx, e.y)) { e.x += dx; return true; } if (dy && free(e.x, e.y + dy)) { e.y += dy; return true; } return false; }
function hit(A, by, p, now, n) { const e = p.e; if (tough(p, now)) { fx(A, 'block', e.x, e.y); return; } e.hp -= n; by.score += 5; by.hits++; fx(A, 'hit', e.x, e.y, { p: p.pid }); if (e.hp > 0) return; e.dead = now + 4000; e.tx = null; by.ko++; if (now - (by.koAt[p.pid] || -1e9) > 30000) { by.score += 15; by.koAt[p.pid] = now; } p.fell++; fx(A, 'ko', e.x, e.y, { p: p.pid }); }
function step(A, now) {
  const E = A.en, L = all(A), s = DT / 1000;
  for (const p of L) {
    const e = p.e; if (e.dead) { if (now >= e.dead) born(A, p, now); continue; } if (e.ask) { if (now - e.ask > 25000) shutQ(p, now, 8000); continue; } if (e.kx || e.ky) { move(p, e.kx * s, e.ky * s); e.kx *= 0.82; e.ky *= 0.82; if (Math.abs(e.kx) + Math.abs(e.ky) < 0.3) e.kx = e.ky = 0; }
    if (e.tx !== null) { const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy), v = V * (now < e.sp ? 1.6 : 1) * s; if (d <= v) { move(p, dx, dy); e.tx = null; } else { e.a = Math.atan2(dx, dy); if (!move(p, (dx / d) * v, (dy / d) * v)) e.tx = null; } }
    for (const [x, y] of SPA) if (e.hp < HP && (e.x - x) ** 2 + (e.y - y) ** 2 < 6.5 && now - (e.spa || 0) > 5000) { if (e.spaIn) { e.hp++; fx(A, 'heal', e.x, e.y); } e.spaIn = 1; e.spa = now; }
  }
  for (const b of A.tmp.b) { b.x += b.vx * s; b.y += b.vy * s; b.t -= DT; const by = A.players.get(b.p); if (b.t <= 0 || !by || ROCK.some(([x, y, r]) => (b.x - x) ** 2 + (b.y - y) ** 2 < r * r)) { b.t = 0; fx(A, 'pop', b.x, b.y); continue; } for (const p of L) if (foe(A, by, p) && !p.e.dead && (p.e.x - b.x) ** 2 + (p.e.y - b.y) ** 2 < 1.1) { hit(A, by, p, now, 1); b.t = 0; break; } } A.tmp.b = A.tmp.b.filter((b) => b.t > 0);
  for (const q of E.st) { if (q.o === '') continue; if (now > q.end) { q.o = ''; continue; } if (now < q.pay) continue; q.pay = now + 5000; const own = A.nTeams ? L.filter((p) => 't' + p.team === q.o && !p.e.ask) : [A.players.get(q.o)].filter((p) => p && !p.e.ask); for (const p of own) if (!A.nTeams || p.pid === q.by) p.score += 3; if (A.nTeams) E.bonus[+q.o.slice(1)] += 1; }
}
function shutQ(p, now, wait) { p.e.ask = 0; p.e.safe = now + 2000; p.e.qcd = now + wait; }
module.exports = {
  id: 'energy', name: 'Đấu trường năng lượng', self: true, keep: true, part: true, intro: 7000, SK, MAP: { W, H, ROCK, STN, SPA, MOAT, BR }, free, HP, EN,
  create(A, d) { A.opt = P.opts(d.opt); A.opt.sec = 25; const n = P.int(d.teams, 0, 6, 0); A.nTeams = n >= 2 ? n : 0; if (A.nTeams) A.td = G.mkTd(n, d); A.tmp = { b: [], ev: [], evn: 0, bn: 0 }; A.en = { t: 0, st: STN.map(() => ({ o: '', by: '', end: 0, pay: 0 })), bonus: Array(6).fill(0) }; },
  join(A, p) { if (A.nTeams) { p.team = G.least(A); G.fixCap(A); } },
  back(A) { A.tmp = { b: [], ev: [], evn: 0, bn: 0 }; for (const p of A.players.values()) { p.e = { a: 0 }; born(A, p, A.pauseAt || Date.now()); } },
  init(A, p) { P.init(A, p); p.en = 3; p.ko = 0; p.koAt = {}; p.fell = 0; p.hits = 0; p.cd = {}; p.e = { x: 0, y: 0, a: 0 }; born(A, p, Math.max(Date.now(), A.qStart || 0)); },
  start(A) { A.en.t = A.qStart; },
  act(A, p, a, now, grade) {
    const e = p.e; this.tick(A, now); if (a.k === 'go') { if (busy(p)) return null; if (a.x === null || a.x === undefined) { e.tx = null; return ''; } const x = +a.x, y = +a.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return null; e.tx = Math.max(-W, Math.min(W, x)); e.ty = Math.max(-H, Math.min(H, y)); return ''; }
    if (a.k === 'ask') { if (busy(p)) return null; if (now < (e.qcd || 0)) return `Chờ ${Math.ceil((e.qcd - now) / 1000)} giây nữa mới mở câu mới.`; e.ask = now; e.tx = null; p.hold = 0; P.next(A, p, now); return ''; }
    if (a.k === 'close') { if (!e.ask) return null; shutQ(p, now, 8000); return ''; }
    if (a.k === 'a') { if (!e.ask || !P.fits(p, a, now)) return null; const [ok, an] = grade(p.cur, a.a); P.mark(A, p, ok, an, now); if (ok) { p.score += 15; const g = p.streak >= 3 ? 4 : 3; p.en = Math.min(EN, p.en + g); P.event(p, 'charge', { g }); } shutQ(p, now, 3000); return ''; }
    if (a.k !== 'cast' || !Object.hasOwn(SK, String(a.s))) return null; if (busy(p)) return null; const [c, cd] = SK[a.s]; if (p.en < c) return 'Em chưa đủ năng lượng. Mở câu hỏi để nạp thêm.'; if (now < (p.cd[a.s] || 0)) return null;
    let x = Number.isFinite(+a.x) && a.x !== null ? +a.x - e.x : Math.sin(e.a), y = Number.isFinite(+a.y) && a.y !== null ? +a.y - e.y : Math.cos(e.a); const d = Math.hypot(x, y) || 1; x /= d; y /= d;
    if (a.s === 'ball') { if (A.tmp.b.filter((b) => b.p === p.pid).length >= 2) return null; A.tmp.b.push({ i: ++A.tmp.bn, p: p.pid, x: e.x + x, y: e.y + y, vx: x * 15, vy: y * 15, t: 1000 }); e.a = Math.atan2(x, y); e.safe = 0; }
    if (a.s === 'shield') e.sh = now + 4000; if (a.s === 'heal') { if (e.hp >= HP) return 'Em đang đủ tim.'; e.hp++; fx(A, 'heal', e.x, e.y); } if (a.s === 'fast') e.sp = now + 4000;
    if (a.s === 'blink') { let k = Math.min(6, Math.max(2, d)); for (; k > 0.5; k -= 0.5) if (free(e.x + x * k, e.y + y * k)) break; if (k <= 0.5) return 'Hướng này không dịch chuyển được.'; fx(A, 'blink', e.x, e.y, { x2: r1(e.x + x * k), y2: r1(e.y + y * k) }); e.x += x * k; e.y += y * k; e.tx = null; }
    if (a.s === 'wave') { fx(A, 'wave', e.x, e.y); e.safe = 0; for (const q of A.players.values()) { const u = q.e.x - e.x, v = q.e.y - e.y, m = Math.hypot(u, v) || 1; if (foe(A, p, q) && !tough(q, now) && m < 5.5) { q.e.kx = (u / m) * 16; q.e.ky = (v / m) * 16; q.e.tx = null; p.score += 2; } } }
    if (a.s === 'help') { const q = A.nTeams ? all(A).filter((q) => q !== p && q.team === p.team && !q.e.dead && Math.hypot(q.e.x - e.x, q.e.y - e.y) < 9).sort((m, n) => m.e.hp - n.e.hp)[0] : null; if (!q) return A.nTeams ? 'Chưa có bạn cùng đội ở gần.' : 'Kỹ năng này dùng khi chơi theo đội.'; q.e.hp = Math.min(HP, q.e.hp + 1); q.e.sh = Math.max(q.e.sh, now + 2000); p.score += 5; fx(A, 'help', e.x, e.y, { x2: r1(q.e.x), y2: r1(q.e.y) }); }
    if (a.s === 'cap') { const i = STN.findIndex(([u, v]) => Math.hypot(u - e.x, v - e.y) < 3.6); if (i < 0) return 'Em đứng sát trạm năng lượng rồi kích hoạt.'; const q = A.en.st[i], o = A.nTeams ? 't' + p.team : p.pid; if (q.o === o && q.end - now > 15000) return 'Trạm này đang là của em.'; Object.assign(q, { o, by: p.pid, end: now + 45000, pay: now + 5000 }); p.score += 5; e.safe = 0; fx(A, 'cap', ...STN[i], { p: p.pid }); }
    p.en -= c; p.cd[a.s] = now + cd; return '';
  },
  // mô phỏng theo bước cố định 50 ms, chạy bù khi có máy hỏi; nghỉ quá 1 giây thì bỏ phần thừa
  tick(A, now) { const E = A.en; if (A.phase !== 'play' || now < A.qStart || !E.t) return; if (now - E.t > 1000) E.t = now - 1000; while (E.t + DT <= now) { E.t += DT; step(A, E.t); } },
  over: () => false,
  teams(A) { if (!A.nTeams) return null; return A.td.map((t, i) => { const M = G.mem(A, i), s = M.reduce((x, p) => x + p.score, 0); return { i, name: t.name, color: t.color, icon: t.icon, cap: t.cap, n: M.length, sum: s, avg: M.length ? Math.round(s / M.length) + A.en.bonus[i] : 0, right: M.reduce((x, p) => x + p.correct, 0), prog: 0 }; }).sort((a, b) => b.avg - a.avg || b.right - a.right || a.i - b.i); },
  rank: (a, b) => b.score - a.score || b.correct - a.correct || a.joined - b.joined,
  end(A) { if (A.nTeams) { const T = this.teams(A).filter((t) => t.n); A.gw = T.length && T[0].avg > 0 ? T.filter((t) => t.avg === T[0].avg).map((t) => t.i) : []; } else { const L = all(A).sort(this.rank); A.top1 = L.length && L[0].score > 0 ? L.filter((p) => p.score === L[0].score && p.correct === L[0].correct).map((p) => p.pid) : []; } for (const p of all(A)) p.xt = `${p.ko} lần hạ, ${p.hits} lần trúng`; },
  win: (A, p) => (A.nTeams ? !!A.gw && A.gw.includes(p.team) : !!A.top1 && A.top1.includes(p.pid)),
  me(A, p, rank) { const now = A.paused ? A.pauseAt : Date.now(), e = p.e, m = P.view(A, p); if (!e.ask) m.q = null; return { ...m, rank, en: p.en, enMax: EN, ask: e.ask ? Math.max(0, 25000 - (now - e.ask)) : 0, qcd: Math.max(0, (e.qcd || 0) - now), cd: Object.fromEntries(Object.entries(p.cd).map(([k, t]) => [k, Math.max(0, t - now)]).filter(([, t]) => t)), dead: e.dead ? Math.max(0, e.dead - now) : 0, ko: p.ko, win: A.phase === 'end' ? this.win(A, p) : undefined }; },
  // vị trí mọi người: mỗi em một mảng số nhỏ, cùng thứ tự với seats. cờ: 1 đang đọc, 2 gục, 4 khiên, 8 chạy nhanh, 16 vừa hồi sinh
  world(A) { const E = A.en, T = A.tmp, now = A.paused ? A.pauseAt : Date.now(), key = E.t + '|' + T.evn + '|' + A.players.size; if (T.key === key) return T.w; const L = all(A).slice(0, 80), o = { t: E.t, p: L.map((p) => { const e = p.e; return [r1(e.x), r1(e.y), r1(e.a || 0), e.hp, (e.ask ? 1 : 0) | (e.dead ? 2 : 0) | (now < e.sh ? 4 : 0) | (now < e.sp ? 8 : 0) | (now < e.safe ? 16 : 0), p.score]; }), b: T.b.map((b) => [b.i, r1(b.x), r1(b.y), r1(b.vx), r1(b.vy), L.findIndex((p) => p.pid === b.p)]), ev: T.ev.slice(-16), st: E.st.map((q) => [q.o, Math.max(0, Math.round((q.end - now) / 1000))]) }; T.key = key; T.w = o; return o; },
  pub(A) { return { opt: A.opt, w: A.phase === 'lobby' ? undefined : this.world(A), seats: P.seats(A), gw: A.phase === 'end' ? A.gw : undefined }; }, tv(A) { return A.phase === 'lobby' ? undefined : { ...this.world(A), seats: P.seats(A) }; }, row: (A, p) => ({ ...P.row(A, p), en: p.en, ko: p.ko, ask: !!p.e.ask }),
  shift(A, d) { const E = A.en; if (E.t) E.t += d; for (const q of E.st) P.later(q, ['end', 'pay'], d); for (const p of all(A)) { P.later(p.e, ['dead', 'safe', 'sh', 'sp', 'ask', 'qcd', 'spa'], d); P.later(p, ['hold'], d); for (const k in p.cd) p.cd[k] += d; } },
  bot(A, p, right) {
    const e = p.e, now = Date.now(); if (e.dead) return null; if (e.ask) return { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) }; if (p.en < 3 && now > (e.qcd || 0)) return { k: 'ask' }; const F = all(A).filter((q) => foe(A, p, q) && !tough(q, now) && Math.hypot(q.e.x - e.x, q.e.y - e.y) < 11), s = STN.findIndex(([x, y]) => Math.hypot(x - e.x, y - e.y) < 3.4), o = A.nTeams ? 't' + p.team : p.pid;
    if (s >= 0 && p.en >= 3 && A.en.st[s].o !== o) return { k: 'cast', s: 'cap' }; if (F.length && p.en >= 2 && P.rnd() < 0.6) { const q = F[Math.floor(P.rnd() * F.length)]; return { k: 'cast', s: 'ball', x: q.e.x, y: q.e.y }; } const T = P.rnd() < 0.6 ? STN[Math.floor(P.rnd() * 5)] : [(P.rnd() - 0.5) * W * 1.4, (P.rnd() - 0.5) * H * 1.4]; return { k: 'go', x: T[0], y: T[1] };
  },
  ops: G.ops,
};
