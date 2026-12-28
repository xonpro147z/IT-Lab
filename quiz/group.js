// Chế độ nhóm (2.21): 2 đến 12 đội, sáu cách thi. Đội đông hay ít đều so được với nhau:
//   sum    cộng điểm từng em, quy về cùng sĩ số (nhân với đội đông nhất chia cho số em của đội)
//   avg    điểm trung bình
//   relay  tiếp sức: cả đội một dãy câu, từng em lần lượt trả lời, hết giờ thì chuyền cho bạn sau
//   agree  thảo luận: quá nửa số em đang có mặt chọn giống nhau, hoặc đội trưởng chốt, thì tính là đáp án của đội
//   duel   từng cặp đội đấu nhau theo điểm trung bình
//   coop   cả lớp cùng đạt một mốc số câu đúng
// sum, avg, duel, coop dùng lõi flow.js. relay, agree mỗi đội một dãy câu nên số người không làm lợi cho đội nào.
const F = require('./flow'), { hideQ } = require('./hide'), { perm } = require('../grade');
const FORMS = { sum: 'Cộng điểm cả đội', avg: 'Điểm trung bình', relay: 'Trả lời tiếp sức', agree: 'Thảo luận, thống nhất', duel: 'Đối đầu từng cặp', coop: 'Hợp tác cả lớp' };
const PRE = [['Đội Đỏ', '#d8382b', 'fire'], ['Đội Xanh', '#1673d1', 'fish'], ['Đội Vàng', '#c98a00', 'star'], ['Đội Lục', '#2a8f4a', 'tree'], ['Đội Tím', '#7a4fd0', 'dragon'], ['Đội Cam', '#d9660f', 'sun'], ['Đội Hồng', '#cf3f86', 'heart'], ['Đội Ngọc', '#0b8a80', 'shell'], ['Đội Nâu', '#8a5a34', 'apple'], ['Đội Chàm', '#3f51b5', 'moon'], ['Đội Rêu', '#66781f', 'bolt'], ['Đội Than', '#4a5560', 'gear']];
const ICONS = PRE.map((x) => x[2]), clean = (s, n) => String(s || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, n), thread = (A) => A.form === 'relay' || A.form === 'agree';
const mem = (A, i) => [...A.players.values()].filter((p) => p.team === i), here = (A, i, now) => mem(A, i).filter((p) => p.bot || now - p.seen < 15000);
const least = (A) => { const c = A.td.map((_, i) => mem(A, i).length); return c.indexOf(Math.min(...c)); };
function deal(A, L) { L.forEach((p, i) => { const r = Math.floor(i / A.nTeams), k = i % A.nTeams; p.team = r % 2 ? A.nTeams - 1 - k : k; }); fixCap(A); } // rắn: đội nhận trước ở vòng này thì nhận sau ở vòng kế
function fixCap(A) { A.td.forEach((t, i) => { const M = mem(A, i); if (!M.some((p) => p.pid === t.cap)) t.cap = M.length ? M[0].pid : ''; }); }
function begin(A, i, now) { const T = A.th[i]; T.votes = {}; T.full = 0; T.at = now; T.n = (T.n || 0) + 1; T.cur = T.i < T.o.length ? T.o[T.i] : -1; if (T.cur < 0 && !T.done) { T.done = true; T.doneAt = now; } }
function settle(A, i, ok, an, now, who) {
  const T = A.th[i], ms = Math.max(0, now - T.at); T.streak = ok ? (T.streak || 0) + 1 : 0; const pts = ok ? 1000 + (A.opt.streak && T.streak >= 3 ? 100 : 0) : 0; T.score += pts; if (ok) T.right++; T.asked++;
  T.last = { ok, qi: T.cur, n: T.n, pts, who: who ? who.name : '' }; if (who) { F.note(who, T.cur, ok, an, ms); who.answered++; if (ok) { who.correct++; who.score += pts; } } T.i++; if (A.form === 'relay') T.turn++; begin(A, i, now);
}
// em đang đến lượt: bỏ qua em rớt mạng
function runner(A, i, now) { const M = mem(A, i).sort((a, b) => a.joined - b.joined); if (!M.length) return null; const T = A.th[i]; for (let k = 0; k < M.length; k++) { const p = M[(T.turn + k) % M.length]; if (p.bot || now - p.seen < 15000) { if (k && !A.paused) { T.turn += k; T.at = now; } return p; } } return M[T.turn % M.length]; }
const score = (A, i) => { const M = mem(A, i); if (thread(A)) return A.th ? A.th[i].score : 0; if (!M.length) return 0; const s = M.reduce((x, p) => x + p.score, 0); return Math.round(A.form === 'sum' ? (s * Math.max(...A.td.map((_, k) => mem(A, k).length))) / M.length : s / M.length); };
const prog = (A, i) => { if (thread(A)) return A.th ? A.th[i].i / A.qs.length : 0; const M = mem(A, i); return M.length ? M.reduce((x, p) => x + F.stat(p).done, 0) / (M.length * A.qs.length) : 0; };
const need = (A) => Math.max(1, Math.ceil(A.players.size * A.qs.length * A.goalK)), have = (A) => [...A.players.values()].reduce((x, p) => x + F.stat(p).master, 0);
const mkTd = (n, d) => PRE.slice(0, n).map((x, i) => { const t = (Array.isArray(d.td) && d.td[i]) || {}; return { name: clean(t.name, 24) || x[0], color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : x[1], icon: ICONS.includes(t.icon) ? t.icon : x[2], cap: '' }; });
module.exports = {
  mkTd, mem, here, least, fixCap, // trò chia đội trong Sân chơi dùng chung
  id: 'group', name: 'Nhóm', self: true, keep: true, intro: 5000, FORMS, ICONS, PRE, need, have,
  create(A, d) {
    A.opt = F.opts(d.opt); A.form = Object.hasOwn(FORMS, String(d.form)) ? d.form : 'avg'; let n = F.int(d.teams, 2, 12, 4); if (A.form === 'duel' && n % 2) n = Math.min(12, n + 1); A.nTeams = n; A.goalK = F.int(d.goalK, 40, 100, 70) / 100;
    A.td = mkTd(n, d);
  },
  join(A, p) { p.team = least(A); fixCap(A); },
  start(A) { fixCap(A); if (thread(A)) { const o = A.opt.mix ? perm(A.code, A.qs.length) : A.qs.map((_, i) => i); A.th = A.td.map(() => ({ o, i: 0, turn: 0, score: 0, right: 0, asked: 0, n: 0 })); A.td.forEach((_, i) => begin(A, i, Math.max(Date.now(), A.qStart || 0))); } }, // cùng thứ tự câu cho mọi đội
  init(A, p) { F.init(A, p); if (thread(A)) { p.cur = -1; p.stage = 'team'; } },
  act(A, p, a, now, grade) {
    if (!thread(A)) { if (a.k === 'item') return F.use(A, p, a.t); if (a.k !== 'a' || p.cur < 0 || +a.i !== p.cur || +a.n !== p.qn) return null; const [ok, an] = grade(p.cur, a.a); F.answer(A, p, ok, an, now); return ''; }
    const T = A.th[p.team]; if (!T || T.cur < 0 || +a.i !== T.cur || +a.n !== T.n || JSON.stringify(a.a === undefined ? null : a.a).length > 4000) return null;
    if (A.form === 'relay') { if (a.k !== 'a') return null; if (runner(A, p.team, now) !== p) return 'Chưa tới lượt em. Em cổ vũ bạn nhé.'; const [ok, an] = grade(T.cur, a.a); settle(A, p.team, ok, an, now, p); return ''; }
    if (a.k !== 'a' && a.k !== 'lock') return null; if (a.k === 'lock' && A.td[p.team].cap !== p.pid) return 'Chỉ đội trưởng được chốt.'; if (a.a !== undefined && a.a !== null) T.votes[p.pid] = a.a; this.tally(A, p.team, now, grade, a.k === 'lock' ? p : null); return '';
  },
  tally(A, i, now, grade, cap) {
    const T = A.th[i], H = here(A, i, now), C = new Map(); if (T.cur < 0) return; for (const [pid, v] of Object.entries(T.votes)) { const k = JSON.stringify(A.qs[T.cur].t === 'multi' && Array.isArray(v) ? [...v].sort() : v); C.set(k, [...(C.get(k) || []), pid]); }
    let win = null; if (cap) { if (T.votes[cap.pid] === undefined) return; win = T.votes[cap.pid]; } else { const b = [...C].sort((x, y) => y[1].length - x[1].length)[0]; if (!b) return; const all = H.length > 0 && H.every((p) => T.votes[p.pid] !== undefined); T.full = all ? T.full || now : 0; const cv = T.votes[A.td[i].cap]; if (b[1].filter((x) => H.some((p) => p.pid === x)).length * 2 > H.length) win = JSON.parse(b[0]); else if (all && now - T.full > 15000) win = cv === undefined ? JSON.parse(b[0]) : cv; else return; } // cả đội đã nêu ý kiến mà vẫn chia đều quá 15 giây: lấy ý đội trưởng, không để đội bị kẹt
    for (const p of mem(A, i)) if (T.votes[p.pid] !== undefined) { const [ok, an] = grade(T.cur, T.votes[p.pid]); F.note(p, T.cur, ok, an, Math.max(0, now - T.at)); p.answered++; if (ok) { p.correct++; p.score += 100; } } // đóng góp: phiếu của chính em có đúng không
    const [ok, an] = grade(T.cur, win); settle(A, i, ok, an, now, null);
  },
  tick(A, now) { if (!thread(A) || A.phase !== 'play') return; A.td.forEach((_, i) => { const T = A.th[i]; if (T.cur < 0) return; if (A.form === 'relay') { const r = runner(A, i, now); if (r && now - T.at > A.opt.sec * 1000) { T.turn++; T.at = now; T.pass = r.name; T.passAt = now; } } else this.tally(A, i, now, A._g); }); },
  over(A) { if (A.form === 'coop' && have(A) >= need(A)) return true; if (thread(A)) return A.td.every((_, i) => A.th[i].done || !mem(A, i).length); const L = [...A.players.values()].filter((p) => p.bot || Date.now() - p.seen < 60000); return L.length > 0 && L.every((p) => p.done); },
  teams(A) { return A.td.map((t, i) => { const M = mem(A, i); return { i, name: t.name, color: t.color, icon: t.icon, cap: t.cap, n: M.length, sum: M.reduce((x, p) => x + p.score, 0), avg: score(A, i), prog: Math.round(prog(A, i) * 100) / 100, right: thread(A) && A.th ? A.th[i].right : M.reduce((x, p) => x + F.stat(p).master, 0), at: thread(A) && A.th ? A.th[i].doneAt || 0 : 0 }; }).sort((a, b) => b.avg - a.avg || (thread(A) ? (a.at || Infinity) - (b.at || Infinity) : 0) || a.i - b.i); },
  end(A) { const T = this.teams(A).filter((t) => t.n); A.gw = A.form === 'coop' ? (have(A) >= need(A) ? T.map((t) => t.i) : []) : A.form === 'duel' ? A.td.map((_, i) => i).filter((i) => { const x = T.find((t) => t.i === i), y = T.find((t) => t.i === (i ^ 1)); return x && x.avg > 0 && (!y || x.avg >= y.avg); }) : T.length && T[0].avg > 0 ? T.filter((t) => t.avg === T[0].avg).map((t) => t.i) : []; },
  win: (A, p) => !!A.gw && A.gw.includes(p.team),
  me(A, p, rank) {
    const m = F.me(A, p, rank), now = Date.now(); m.cap = !!(A.td[p.team] && A.td[p.team].cap === p.pid); m.win = A.phase === 'end' ? this.win(A, p) : undefined; if (!thread(A) || !A.th) return m; const T = A.th[p.team]; if (!T) return m;
    const q = T.cur >= 0 ? hideQ(A, A.qs[T.cur]) : null; Object.assign(m, { q, cur: T.cur, qn: T.n, i: T.i, done: !!T.done, stage: T.done ? 'done' : 'team', inv: undefined, last: T.last ? { ok: T.last.ok, qn: T.last.n, pts: T.last.pts, who: T.last.who, q: A.opt.explain ? A.qs[T.last.qi] : undefined } : null });
    if (A.form === 'relay') { const r = T.cur >= 0 && runner(A, p.team, now), M = mem(A, p.team).sort((a, b) => a.joined - b.joined); m.turn = r ? { pid: r.pid, name: r.name, me: r === p, left: Math.max(0, T.at + A.opt.sec * 1000 - (A.paused ? A.pauseAt : now)) } : null; m.line = r ? M.map((_, k) => M[(M.indexOf(r) + k) % M.length]).slice(0, 5).map((x) => x.name) : []; }
    else m.votes = mem(A, p.team).map((x) => ({ n: x.name, me: x === p, cap: A.td[p.team].cap === x.pid, v: T.votes[x.pid] === undefined ? null : T.votes[x.pid], on: x.bot || now - x.seen < 15000 })); return m;
  },
  pub(A) { return { opt: A.opt, form: A.form, mute: A.mute || undefined, pairs: A.form === 'duel' || undefined, coop: A.form === 'coop' ? { have: have(A), need: need(A) } : undefined, gw: A.phase === 'end' ? A.gw : undefined }; },
  row(A, p) { const s = F.stat(p); return { first: s.first, master: s.master, prog: thread(A) ? undefined : Math.min(1, s.done / A.qs.length), cap: !!(A.td[p.team] && A.td[p.team].cap === p.pid) }; },
  // đồng hồ của lượt tiếp sức đứng yên khi tạm dừng
  shift(A, d) { for (const T of A.th || []) { T.at += d; if (T.full) T.full += d; } },
  ops: {
    // how: auto (theo thứ tự tên), random, balance (theo kết quả học tập đã có), clear: bỏ
    deal(A, how, S) {
      if (A.phase !== 'lobby') return 'Chia đội ở sảnh chờ, trước khi bắt đầu.'; const L = [...A.players.values()]; if (!L.length) return 'Chưa có em nào trong phòng.';
      if (how === 'random') { const k = perm(String(Math.random()), L.length); deal(A, k.map((i) => L[i])); return ''; }
      if (how === 'balance') { const sc = new Map(L.map((p) => [p, S ? S(p) : null])), known = L.filter((p) => sc.get(p) !== null); if (known.length < Math.max(2, L.length / 2)) return `Mới có kết quả học tập của ${known.length}/${L.length} em nên chưa chia cân bằng được. Thầy cô dùng chia ngẫu nhiên hoặc chia tay.`; const mid = known.reduce((x, p) => x + sc.get(p), 0) / known.length; deal(A, L.sort((a, b) => (sc.get(b) ?? mid) - (sc.get(a) ?? mid))); return ''; }
      deal(A, L.sort((a, b) => a.class.localeCompare(b.class, 'vi') || a.name.localeCompare(b.name, 'vi'))); return '';
    },
    move(A, { pid, i } = {}) { if (A.phase !== 'lobby') return 'Đổi đội ở sảnh chờ, trước khi bắt đầu.'; const p = A.players.get(String(pid)); if (!p || !A.td[+i]) return 'Không đổi được đội.'; p.team = +i; fixCap(A); return ''; },
    team(A, { i, name, color, icon, cap } = {}) { const t = A.td[+i]; if (!t) return 'Không thấy đội này.'; if (name !== undefined) t.name = clean(name, 24) || t.name; if (/^#[0-9a-f]{6}$/i.test(color)) t.color = color; if (ICONS.includes(icon)) t.icon = icon; if (cap !== undefined && mem(A, +i).some((p) => p.pid === cap)) t.cap = cap; return ''; },
  },
  bot(A, p, right) {
    if (!thread(A)) return p.cur >= 0 ? { k: 'a', i: p.cur, n: p.qn, a: right(p.cur) } : null; const T = A.th[p.team]; if (!T || T.cur < 0) return null;
    if (A.form === 'relay') return runner(A, p.team, Date.now()) === p ? { k: 'a', i: T.cur, n: T.n, a: right(T.cur) } : null; return T.votes[p.pid] === undefined ? { k: 'a', i: T.cur, n: T.n, a: right(T.cur) } : A.td[p.team].cap === p.pid && Object.keys(T.votes).length >= here(A, p.team, Date.now()).length ? { k: 'lock', i: T.cur, n: T.n } : null;
  },
};
