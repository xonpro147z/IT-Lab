// Luật trận đấu chạy trên máy giáo viên. Dùng lại đúng mg-logic.js mà máy học sinh dùng khi chơi một mình, nên hai bên tính như nhau.
// Mỗi trận: step(dt) bước cố định 1/60 giây, snap() ảnh chụp gọn để gửi, ev[] sự kiện chỉ phát một lần, over khi xong, result() kết quả.
const fs = require('fs'), path = require('path');
// mg-logic.js và mg-design.js là ES module không import gì; Node trong Electron 33 không require được nên bỏ chữ export rồi chạy
function esm(f) { const s = fs.readFileSync(path.join(__dirname, 'src', 'ic3', 'world', f), 'utf8'), names = [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]); for (const m of s.matchAll(/^export const \w+ = [\d.]+(?:, (\w+) = )/gm)) names.push(m[1]); return new Function(s.replace(/^export /gm, '') + `\nreturn { ${names.join(', ')} };`)(); }
const L = esm('mg-logic.js'), D = esm('mg-design.js');
const r2 = (v) => Math.round(v * 100) / 100, num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0);
const STEP = 1 / 60;

// hàng lệnh của một người: mỗi bước của máy chủ dùng đúng một lệnh, nên máy gửi dồn cũng không chạy nhanh hơn bạn
class Input {
  constructor(parse, idle) { this.parse = parse; this.idle = idle; this.q = []; this.ack = 0; this.seen = 0; this.last = idle; this.dry = 0; }
  push(q, list) { if (!Number.isInteger(q) || !Array.isArray(list) || !list.length || list.length > 12) return false; for (let i = 0; i < list.length; i++) { const n = q + i; if (n <= this.seen) continue; const v = this.parse(list[i]); if (!v) return false; this.seen = n; this.q.push([n, v]); } while (this.q.length > 12) { const [, a] = this.q.shift(), b = this.q[0][1]; for (const k of ['use', 'reset', 'dash']) if (a[k]) b[k] = true; } return true; }
  next() { const x = this.q.shift(); if (!x) { if (++this.dry > 30) this.last = this.idle; /* nửa giây không có lệnh: nhả phím, xe không tự chạy mãi khi rớt mạng */ const { use, reset, dash, ...hold } = this.last; return hold; } this.dry = 0; this.ack = x[0]; this.last = x[1]; return x[1]; }
  clear() { this.q = []; this.last = this.idle; }
}

class Base {
  constructor(seats, opt) { this.seats = seats; this.opt = opt; this.ev = []; this.over = false; this.t = 0; this.count = 3; this.go = false; this.hold = new Set(); this.holdT = 0; }
  // chờ mọi máy dựng xong sân (tối đa 15 giây) rồi mới đếm ngược, để máy yếu không xuất phát sau
  // đếm ngược chung: mọi máy xuất phát theo cùng một đồng hồ của máy chủ
  tick() { if (this.over) return; if (!this.go) { if (this.hold.size && (this.holdT += STEP) < 15) return; const b = Math.ceil(this.count); this.count -= STEP; if (this.count <= 0) { this.go = true; this.ev.push(['go']); } else if (Math.ceil(this.count) !== b) this.ev.push(['count', Math.ceil(this.count)]); return; } this.t += STEP; this.step(STEP); }
  did() { return true; } // có chơi thật không: xét theo luật từng trò, không theo tốc độ hay độ khéo
  input() { return false; } gone() {} back() {} humans() { return this.seats.filter((s) => s && !s.bot && !s.left); }
  places(score) { return score.map((_, i) => L.placeOf(score, i)); }
}

class Push extends Base {
  constructor(seats, opt, rnd) { super(seats, opt); this.S = L.makePush(D.PUSH, rnd, seats.length); this.wait = 0; this.every = 4; this.in = seats.map((s) => (s.bot ? null : new Input((v) => Array.isArray(v) && { x: num(v[0], -1, 1), z: num(v[1], -1, 1), dash: !!v[2] }, { x: 0, z: 0 }))); }
  input(i, m) { return !!this.in[i] && this.in[i].push(m.q, m.d); }
  did(i) { return (this.act?.[i] || 0) >= 30; } // tổng cộng nửa giây có đẩy hướng hoặc có lướt
  gone(i) { if (this.in[i]) this.in[i].clear(); }
  left(i) { const p = this.S.P[i]; if (p && p.up) { p.up = false; p.fell = this.S.t; this.ev.push(['fall', i, -1]); } }
  step(dt) {
    const S = this.S; if (S.over) { if ((this.wait -= dt) > 0) return; if (S.round >= D.PUSH.rounds || this.humans().length === 0) { this.over = true; return; } L.nextRound(S); this.seats.forEach((s, i) => { if (s.left) S.P[i].up = false; }); for (const q of this.in) if (q) q.clear(); this.ev.push(['next', S.round]); return; }
    const alive = S.P.some((p) => p.up && !this.seats[p.i].bot); L.stepPush(S, dt * (alive ? 1 : 2), S.P.map((p, i) => { if (!this.in[i]) return undefined; const v = this.in[i].next(); if (p.up && (Math.abs(v.x) + Math.abs(v.z) > 0.15 || v.dash)) { this.act = this.act || []; this.act[i] = (this.act[i] || 0) + (v.dash ? 10 : 1); } return v; }));
    for (const e of S.ev) { this.ev.push(e[0] === 'fall' ? ['fall', e[1], S.P[e[1]].by >= 0 && S.t - S.P[e[1]].byT < 3 ? S.P[e[1]].by : -1] : e[0] === 'hit' ? ['hit', e[1], e[2], r2(e[3])] : e); if (e[0] === 'round') this.wait = 2.4; }
  }
  snap() { const S = this.S; return { r: S.round, t: r2(S.t), o: S.over ? 1 : 0, s: S.score, p: S.P.map((p) => [r2(p.x), r2(p.z), r2(p.vx), r2(p.vz), r2(p.a), p.up ? 1 : 0, r2(p.cd), r2(p.dash), r2(p.fell)]), a: this.in.map((q) => (q ? q.ack : 0)) }; }
  result() { const s = this.S.score, pl = this.places(s); return { score: s, place: pl, win: s.map((v, i) => pl[i] === 1 && v > 0) }; }
}

class Race extends Base {
  constructor(seats, opt, rnd) { super(seats, opt); this.d = { ...D.RACE, cars: [...D.RACE.cars, ...D.RACE_MORE].slice(0, seats.length) }; this.S = L.makeRace(this.d, rnd); this.every = 4; this.end = 0; this.in = seats.map((s) => (s.bot ? null : new Input((v) => Array.isArray(v) && { th: num(v[0], -1, 1), st: num(v[1], -1, 1), use: !!v[2], reset: !!v[3] }, { th: 0, st: 0 }))); }
  input(i, m) { return !!this.in[i] && this.in[i].push(m.q, m.d); }
  did(i) { return this.S.cars[i].fin > 0 || (this.act?.[i] || 0) >= 120; } // về đích, hoặc cầm lái tổng cộng 2 giây
  gone(i) { if (this.in[i]) this.in[i].clear(); }
  left() {}
  step(dt) {
    const S = this.S; L.stepRace(S, dt, S.cars.map((c, i) => { if (!this.in[i]) return undefined; const v = this.in[i].next(); if (Math.abs(v.th) + Math.abs(v.st) > 0.1) { this.act = this.act || []; this.act[i] = (this.act[i] || 0) + 1; } return v; }));
    for (const e of S.ev) if (e[0] !== 'bump' || S.t - (this.bt || 0) > 0.25) { if (e[0] === 'bump') this.bt = S.t; this.ev.push(e.map((v) => (typeof v === 'number' && !Number.isInteger(v) ? r2(v) : v))); }
    // xong khi mọi người còn chơi đã về đích, hoặc 45 giây sau người đầu tiên, hoặc quá 6 phút
    const H = S.cars.filter((c) => !this.seats[c.i].bot && !this.seats[c.i].left); if (!this.end && S.place.length) this.end = S.t + 45; if (!H.length || H.every((c) => c.fin && S.t - c.fin > 1.8) || (this.end && S.t > this.end) || S.t > 360) this.over = true;
  }
  snap() { const S = this.S; return { t: r2(S.t), c: S.cars.map((c) => [r2(c.x), r2(c.z), r2(c.a), r2(c.va), r2(c.v), r2(c.sm), c.k, c.prog, c.item, r2(c.boost), r2(c.shield), r2(c.slow), r2(c.fin), c.drift ? 1 : 0, r2(c.wrong), r2(c.stuck)]), b: S.boxes.map((b) => (S.t > b.off ? 1 : 0)).join(''), u: S.bubbles.map((b) => [r2(b.x), r2(b.z), b.k]), a: this.in.map((q) => (q ? q.ack : 0)) }; }
  result() { const R = L.ranking(this.S), place = []; R.forEach((c, i) => (place[c.i] = i + 1)); return { score: this.S.cars.map((c) => r2(c.fin)), prog: this.S.cars.map((c) => c.prog), place, win: place.map((p, i) => p === 1 && this.S.cars[i].fin > 0) }; }
}

// một quả bóng của một lớp trên một sân. room = null: đá tự do như trước, ai chạm cũng được; có room: chỉ người trong trận mới chạm được
class Ball {
  constructor(f) { this.f = f; this.F = D.FIELDS[f]; this.B = { p: { x: 0, z: 0 }, v: { x: 0, z: 0 }, y: 2, vy: 0, cool: 0, in: 0, hit: 0 }; this.P = new Map(); this.M = { on: false, t: D.MATCH_SEC, a: 0, b: 0, end: 0 }; this.goalT = 0; this.ev = []; this.room = null; this.kicks = 0; this.reset(); }
  reset() { Object.assign(this.B, { p: { x: this.F.x, z: this.F.z }, v: { x: 0, z: 0 }, y: 2, vy: 0, in: 0, cool: 0 }); }
  // vị trí máy học sinh gửi lên: nhanh hơn 16 m/giây thì chỉ cho đi tới mức đó, dịch chuyển xa thì tính là đứng yên ở chỗ mới
  pos(id, x, z, now) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 400 || Math.abs(z) > 400) return false; const p = this.P.get(id); if (!p) { this.P.set(id, { id, x, z, vx: 0, vz: 0, at: now }); return true; }
    const dt = Math.max(0.016, (now - p.at) / 1000), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); p.at = now; if (d > 6 || dt > 0.6) { p.x = x; p.z = z; p.vx = p.vz = 0; p.jump = now; return true; }
    const m = Math.min(1, (16 * dt + 0.35) / (d || 1)); p.x += dx * m; p.z += dz * m; if (this.live && this.team && this.team.has(id)) this.act.set(id, (this.act.get(id) || 0) + d * m); const k = 0.6; p.vx += ((dx * m) / dt - p.vx) * k; p.vz += ((dz * m) / dt - p.vz) * k; return true;
  }
  tick(now) {
    const B = this.B, F = this.F, M = this.M, dt = STEP; for (const [id, p] of this.P) { if (now - p.at > 2000) this.P.delete(id); else if (now - p.at > 150) p.vx = p.vz = 0; }
    B.cool -= dt; const may = !this.room || (this.room.ph === 'play' && this.live);
    if (may) { // hai bạn chạm cùng lúc: bạn gần bóng hơn được tính, không phụ thuộc ai vào phòng trước
      const near = [...this.P.values()].filter((p) => now - (p.jump || -1e9) > 300 && (!this.room || this.team.has(p.id))).map((p) => [Math.hypot(p.x - B.p.x, p.z - B.p.z), p]).filter((q) => q[0] <= 0.95).sort((a, b) => a[0] - b[0]);
      for (const [, p] of near) if (L.kickBall(B, p.x, p.z, p.vx, p.vz)) { this.kicks++; if (this.act) this.act.set(p.id, 1e3); this.ev.push(['kick', p.id]); if (!this.room && !M.on) { Object.assign(M, { on: true, t: D.MATCH_SEC, a: 0, b: 0, end: 0 }); this.ev.push(['start']); } break; }
    }
    for (let k = 0; k < 2; k++) { const e = L.stepBall(B, F, L.BALL_STEP); if (e === 'post') this.ev.push(['post']); else if (e) { this.goalT = 2.2; if (M.on) { e > 0 ? M.a++ : M.b++; } this.ev.push(['goal', e, M.a, M.b]); } }
    if (B.hit) { this.ev.push(['net', r2(B.hit)]); B.hit = 0; }
    // bóng qua vạch trước khi hết giờ thì tính, vì bàn thắng được xét trước đồng hồ
    if (M.on) { M.t -= dt; if (M.t <= 0) { M.on = false; M.t = 0; M.end = 12; this.ev.push(['end', M.a, M.b]); } } else if (M.end > 0 && !this.room) { M.end -= dt; if (M.end <= 0) Object.assign(M, { t: D.MATCH_SEC, a: 0, b: 0, end: 0 }); }
    if (this.goalT > 0) { this.goalT -= dt; if (this.goalT <= 0) { this.reset(); if (this.room) this.ev.push(['kickoff']); } }
  }
  get idle() { const B = this.B; return !this.M.on && !this.goalT && this.M.end <= 0 && Math.hypot(B.v.x, B.v.z) < 0.01 && B.y < 0.4; }
  snap() { const B = this.B, M = this.M; return { f: this.f, b: [r2(B.p.x), r2(B.p.z), r2(B.y), r2(B.v.x), r2(B.v.z), r2(B.vy), B.in, r2(Math.max(0, B.cool))], m: [M.on ? 1 : 0, r2(M.t), M.a, M.b, M.end > 0 ? 1 : 0], p: [...this.P.values()].map((p) => [p.id, r2(p.x), r2(p.z)]), k: this.kicks, w: this.w || 0 /* số máy đang đứng gần sân */, rm: this.room ? this.room.id : '' }; }
}
class Football extends Base {
  constructor(seats, opt, rnd, ball) { super(seats, opt); this.ball = ball; this.every = 3; ball.team = new Map(seats.map((s) => [s.p, s.team])); ball.act = new Map(); ball.reset(); ball.goalT = 0; Object.assign(ball.M, { on: false, t: opt.sec || D.MATCH_SEC, a: 0, b: 0, end: 0 }); ball.live = false; }
  did(i) { return (this.ball.act.get(this.seats[i].p) || 0) >= 12; } // chạm bóng một lần, hoặc chạy tổng cộng 12 m trong trận (thủ môn, hậu vệ)
  tick() { const was = this.go; super.tick(); if (!was && this.go) { this.ball.live = true; this.ball.M.on = true; } }
  step() { if (!this.ball.M.on && this.ball.M.end > 0) { this.over = true; this.ball.live = false; } }
  left(i) { this.ball.team.delete(this.seats[i].p); if (!this.humans().length) this.over = true; }
  snap() { return { m: [this.ball.M.on ? 1 : 0, r2(this.ball.M.t), this.ball.M.a, this.ball.M.b] }; }
  // chỗ đứng khi giao bóng: đội đỏ nửa trái, đội xanh nửa phải
  spawn(i) { const F = this.ball.F, T = this.seats[i].team, L0 = this.seats.filter((s) => s.team === T), k = L0.indexOf(this.seats[i]); return [r2(F.x + (T ? 1 : -1) * F.w * (0.35 + (k % 2) * 0.3)), r2(F.z + (k - (L0.length - 1) / 2) * Math.min(3, (F.d * 1.6) / L0.length))]; }
  result() { const { a, b } = this.ball.M, w = a > b ? 0 : b > a ? 1 : -1; return { score: [a, b], team: true, place: this.seats.map((s) => (w < 0 || s.team === w ? 1 : 2)), win: this.seats.map((s) => s.team === w) }; }
}

// pha màu cả lớp. Mọi máy cùng một màu mẫu; máy chủ chấm và tính giờ. Đúng màu là chính: điểm giờ (tối đa 50) luôn nhỏ hơn điểm của một nấc sai (khoảng 80)
class Mix extends Base {
  constructor(seats, opt, rnd = Math.random) {
    super(seats, opt); this.every = 0; const n = opt.n, step = [255, 85, 17][opt.lv] || 85, L0 = new Set(), name = new Map(D.MIX.rounds.map(([c, t]) => [c.join(), t])); this.Q = [];
    const pool = opt.lv === 0 ? [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [0, 255, 255], [255, 0, 255], [255, 255, 255]].sort(() => rnd() - 0.5) : [];
    for (let guard = 0; this.Q.length < n && guard < 5000; guard++) { const c = pool.length ? pool.pop() : [0, 1, 2].map(() => Math.floor(rnd() * (255 / (opt.lv === 0 ? 85 : step) + 1)) * (opt.lv === 0 ? 85 : step)); if (L0.has(c.join()) || c.every((v) => v === 0)) continue; L0.add(c.join()); this.Q.push([c, name.get(c.join()) || `Màu số ${this.Q.length + 1}`]); }
    this.r = -1; this.ph = 'wait'; this.left_ = 0; this.A = seats.map(() => []);
  }
  did(i) { const L = this.A[i].filter((x) => x && !x.dc), n = L.filter((x) => !x.none).length; return n > 0 && n * 2 >= L.length; } // trả lời từ một nửa số câu em có mặt, đúng hay sai đều tính
  add() { this.A.push([]); } // vào muộn: chơi từ câu hiện tại, các câu trước không tính là sai
  step(dt) {
    if (this.ph === 'wait') return this.ask(); this.left_ -= dt;
    if (this.ph === 'ask') { const H = this.seats.filter((s) => s.on && !s.left); if (this.left_ <= 0 || (H.length && this.seats.every((s, i) => !s.on || s.left || this.A[i][this.r]))) this.show(); }
    else if (this.left_ <= 0) this.r + 1 < this.Q.length ? this.ask() : (this.over = true);
  }
  ask() { this.r++; this.ph = 'ask'; this.left_ = this.opt.sec; this.ev.push(['ask', this.r]); }
  show() { this.ph = 'show'; this.left_ = 6; this.seats.forEach((s, i) => { if (!this.A[i][this.r]) this.A[i][this.r] = s.on && !s.left ? { p: 0, s: 0, none: 1 } : { dc: 1 }; }); this.ev.push(['show', this.r]); }
  answer(i, c) { if (this.ph !== 'ask' || this.A[i][this.r] || !Array.isArray(c) || c.length !== 3 || !c.every((v) => Number.isInteger(v) && v >= 0 && v <= 255)) return false; const p = L.matchColor(c, this.Q[this.r][0]); this.A[i][this.r] = { p, c, s: p * 10 + (p >= D.MIX.pass ? Math.round((50 * Math.max(0, this.left_)) / this.opt.sec) : 0) }; return true; }
  total(i) { return this.A[i].reduce((a, x) => a + ((x && x.s) || 0), 0); }
  // đội tính trung bình mỗi câu trên số bạn có mặt, nên đội đông hay vắng đều công bằng
  teams() { const n = this.opt.teams; if (!n) return null; return Array.from({ length: n }, (_, t) => { let s = 0; for (let r = 0; r <= this.r; r++) { const v = this.seats.map((x, i) => (x.team === t ? this.A[i][r] : null)).filter((x) => x && !x.dc); if (v.length) s += v.reduce((a, x) => a + (x.s || 0), 0) / v.length; } return Math.round(s); }); }
  snap() { const [c, t] = this.Q[Math.max(0, this.r)]; return { r: this.r, n: this.Q.length, ph: this.ph, l: r2(Math.max(0, this.left_)), sec: this.opt.sec, q: this.r < 0 ? null : [c, t], done: this.r < 0 ? 0 : this.A.filter((a) => a[this.r] && !a[this.r].none && !a[this.r].dc).length, tm: this.ph === 'ask' ? undefined : this.teams() }; }
  // phần riêng của từng em; bảng xếp hạng chỉ gửi khi đã chấm xong câu
  own(i) { const a = this.A[i] && this.A[i][this.r]; return { a: a ? { ...a } : null, s: i >= 0 ? this.total(i) : 0, top: this.ph === 'ask' ? undefined : this.top(5) }; }
  top(n) { return this.seats.map((s, i) => [i, this.total(i)]).filter(([i]) => !this.seats[i].left).sort((a, b) => b[1] - a[1]).slice(0, n).map(([i, v]) => [this.seats[i].n, v, this.seats[i].team]); }
  left() {}
  result() { const s = this.seats.map((_, i) => this.total(i)), T = this.teams(), pl = this.places(s), w = T ? Math.max(...T) : 0; return { score: s, teams: T, place: T ? this.seats.map((x) => L.placeOf(T, x.team)) : pl, solo: pl, win: this.seats.map((x, i) => (T ? T[x.team] === w && w > 0 : pl[i] <= Math.max(1, Math.ceil(s.length * 0.1)) && s[i] > 0)), done: this.A.map((a) => a.filter((x) => x && !x.dc && !x.none).length), dc: this.A.map((a) => a.filter((x) => x && x.dc).length), avg: this.A.map((a) => { const v = a.filter((x) => x && !x.dc); return v.length ? Math.round(v.reduce((q, x) => q + x.p, 0) / v.length) : 0; }) }; }
}

const GAMES = {
  ball: { name: 'Bóng đá', make: Football, min: 2, max: 12, teams: 2 },
  push: { name: 'Đảo Phao Lăn', make: Push, min: 2, max: 4, bots: true },
  race: { name: 'Đường đua Bo Mạch', make: Race, min: 2, max: 8, bots: true },
  mix: { name: 'Thi pha màu', make: Mix, min: 1, max: 60, late: true },
};
module.exports = { esm, GAMES, Ball, Push, Race, Football, Mix, Input, L, D, STEP };
