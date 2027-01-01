// Đỉnh cao tinh thông (quiz/peak.js): máy thầy cô giữ độ cao, trạm nghỉ, câu quay lại và danh hiệu
const { test } = require('node:test'), assert = require('assert'), os = require('os'), fs = require('fs'), path = require('path'), { TeacherServer } = require('../../lan.js');
const Q = (n, f = {}) => Array.from({ length: n }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'Câu ' + i, o: ['a', 'b', 'c', 'd'], a: 0, ...f }));
function game(n, d = {}, names = ['An'], f) {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'm')), () => {}), A = T.arenaCreate({ title: 't', qs: Q(n, f), mode: 'mastery', dur: 20, opt: { explain: true }, ...d }), J = names.map((name) => T.arenaJoin({ code: A.code, name, class: '7A' }).pid); T.arenaNext(); T.arena.qStart = 0; let seq = 0;
  const act = (ans, i = 0) => T.arenaAnswer({ code: A.code, pid: J[i], qi: ++seq, ans }), P = (i = 0) => T.arena.players.get(J[i]), me = (i = 0) => T.arenaStudentState(A.code, J[i]).me, rest = (i = 0) => { for (let k = 0; k < 3 && P(i).pend; k++) act(P(i).pend.t === 'rest' ? { k: 'pick', c: 0 } : { k: 'game', r: 0 }, i); };
  const ans = (ok, i = 0) => { const m = me(i); P(i).hold = 0; act({ k: 'a', i: m.cur, n: m.qn, a: m.q.o.indexOf(ok ? 'a' : 'b') }, i); return me(i); };
  return { T, J, act, P, me, rest, ans };
}
test('trạm chia theo 3 hoặc 4 câu, trạm cuối là đỉnh; đáp án không gửi xuống; núi lạ thì về Fansipan', () => {
  for (const n of [1, 5, 10, 14, 30, 60]) { const G = game(n), c = G.T.arena.camps; assert.strictEqual(c[c.length - 1], n); assert.ok(c.every((x, i) => x > (c[i - 1] || 0))); if (n >= 10 && n <= 28) assert.ok(c.every((x, i) => x - (c[i - 1] || 0) >= 3 && x - (c[i - 1] || 0) <= 4)); }
  const G = game(10, { map: 'fuji' }); assert.ok(G.T.arenaStudentState(G.T.arena.code, G.J[0]).map === 'fuji' && G.me().q.a === undefined); assert.strictEqual(game(10, { map: '<x>' }).T.arena.map, 'fansipan');
});
test('câu sai không tụt độ cao và quay lại sau ba câu; đúng lần đầu và làm lại ghi riêng', () => {
  const G = game(10, { items: false }); let m = G.ans(true); assert.strictEqual(m.mast, 1); const bad = m.cur; m = G.ans(false); assert.ok(m.mast === 1 && m.back === 1 && m.ev.k === 'miss' && m.ev.d === 0); const seen = []; for (let i = 0; i < 4; i++) { seen.push(G.me().cur); G.ans(true); } assert.strictEqual(seen[3], bad); m = G.me(); assert.ok(m.retryN === 1 && m.wrongN === 1 && m.firstN === 5 && m.firstOk === 4);
});
test('qua chặng thì vào trạm nghỉ, chọn một trong ba; trò nhỏ tối đa 150 điểm; đồ không làm tăng độ cao', () => {
  const G = game(10); while (!G.P().pend) G.ans(true); const c = G.T.arena.camps[0]; assert.strictEqual(G.P().mast.length, c); assert.ok(G.me().clear === 1 && !G.me().q); assert.strictEqual(G.act({ k: 'a', i: 0, n: 1, a: 0 }).ok, false); G.act({ k: 'pick', c: 1 }); assert.strictEqual(G.me().ev.all.length, 3);
  G.P().pend = { t: 'game', g: 'circle' }; const s = G.P().score; G.act({ k: 'game', r: 9 }); assert.ok(G.P().score === s + 150 && G.P().circle === 100 && G.P().mast.length === c && G.me().q);
});
test('đồ hỗ trợ: kính lúp giấu hai phương án sai, thêm lượt giữ nguyên câu, nhân đôi chỉ dùng cho câu đúng', () => {
  const G = game(10, { items: false }); G.P().kit = { cut: 1, again: 1, twice: 1 }; G.act({ k: 'cut' }); let m = G.me(); assert.strictEqual(m.q.hide.length, 2); assert.ok(m.q.hide.every((i) => m.q.o[i] !== 'a')); const q = m.cur; m = G.ans(false); assert.ok(m.cur === q && m.again && m.wrongN === 0 && m.kit.again === 0 && m.kit.twice === 1); m = G.ans(true); assert.ok(m.score === 200 && m.kit.twice === 0);
});
test('từ lượt thứ ba được bỏ qua câu ghép nối, không bao giờ được bỏ qua câu chọn một đáp án', () => {
  const G = game(1, { items: false }, ['An'], { t: 'match', L: ['x', 'y'], R: ['1', '2'], a: [0, 1], o: undefined }), go = () => { const m = G.me(); G.P().hold = 0; G.act({ k: 'a', i: m.cur, n: m.qn, a: [0, 0] }); }; assert.ok(!G.me().pass); go(); go(); assert.ok(G.me().pass); G.act({ k: 'pass' }); assert.ok(G.P().done && !G.P().mast.length);
  const S = game(1, { items: false }); for (let i = 0; i < 4; i++) S.ans(false); assert.ok(!S.me().pass); S.act({ k: 'pass' }); assert.ok(!S.P().done);
});
test('đạt mốc là tinh thông, vẫn leo tiếp tới đỉnh; chặng cuối thưởng gấp đôi; có đủ danh hiệu', () => {
  const G = game(10, { goal: 0.8, items: false }); for (let i = 0; i < 8; i++) G.ans(true); let m = G.me(); assert.ok(m.top && !m.done && m.q); const s = m.score; assert.ok(m.last2); m = G.ans(false); assert.strictEqual(m.score, s - 50); while (!G.P().done) G.ans(true); assert.strictEqual(G.T.arena.phase, 'end'); m = G.me(); assert.ok(m.peak && m.win); assert.deepStrictEqual(Object.keys(G.T.arena.ttl).sort(), ['clear', 'fast', 'retry', 'score']);
});
test('lở tuyết rung cả lớp trừ người mở; phủi tuyết được 20 điểm, không đổi độ cao', () => {
  const G = game(10, {}, ['An', 'Bình']); let n = 0; while (!G.P(1).storm && n++ < 400) { G.T.arena.stormAt = 0; Object.assign(G.P(0), { pend: { t: 'rest' }, k: 0, done: false }); G.act({ k: 'pick', c: 0 }); G.P(0).pend = null; } assert.ok(G.P(1).storm && !G.P(0).storm); const s = G.P(1).score; G.act({ k: 'dig' }, 1); assert.ok(!G.P(1).storm && G.P(1).score === s + 20 && G.P(1).mast.length === 0);
});
