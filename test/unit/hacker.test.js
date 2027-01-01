// Hacker (quiz/hacker.js): máy thầy cô giữ mật khẩu, ổ dữ liệu, lượt hack và đề sửa máy
const { test } = require('node:test'), assert = require('assert'), os = require('os'), fs = require('fs'), path = require('path'), { TeacherServer } = require('../../lan.js'), H = require('../../quiz/hacker.js');
const qs = Array.from({ length: 6 }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'C' + i, o: ['a', 'b'], a: 0 }));
function game(opt = {}) {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'h')), () => {}), A = T.arenaCreate({ title: 't', qs, mode: 'hacker', dur: 5, opt: { explain: true }, ...opt }), J = ['An', 'Bình', 'Chi'].map((name) => T.arenaJoin({ code: A.code, name, class: '7A' }).pid);
  T.arenaNext(); T.arena.qStart = 0; let seq = 0; const act = (i, ans) => T.arenaAnswer({ code: A.code, pid: J[i], qi: ++seq, ans }), P = (i) => T.arena.players.get(J[i]), me = (i) => T.arenaStudentState(A.code, J[i]).me;
  return { T, J, act, P, me, ready() { for (const i of [0, 1, 2]) act(i, { k: 'setpw', w: P(i).pwOpts[0] }); }, answer(i, ok) { const m = me(i); return act(i, { k: 'a', i: m.cur, n: m.qn, a: m.q.o.indexOf(ok ? 'a' : 'b') }); } };
}
test('chọn một trong năm mật khẩu, không đổi được giữa trận, hết giờ máy chọn giúp, không lộ mật khẩu bạn khác', () => {
  const G = game(), m = G.me(0); assert.ok(!m.pw && m.pwOpts.length === 5 && m.pwLeft > 0 && !m.q); assert.strictEqual(G.act(0, { k: 'a', i: G.P(0).cur, n: 1, a: 0 }).ok, false);
  G.act(0, { k: 'setpw', w: 'LẠ' }); assert.ok(!G.P(0).pw); G.act(0, { k: 'setpw', w: m.pwOpts[2] }); G.act(0, { k: 'setpw', w: m.pwOpts[0] }); assert.strictEqual(G.me(0).pw, m.pwOpts[2]);
  G.P(1).pwDue = 1; assert.ok(G.P(1).pwOpts.includes(G.me(1).pw)); assert.ok(!('pw' in G.T.arenaStudentState(G.T.arena.code, G.J[0]).top[0]));
});
test('câu đúng mở ổ: cộng, nhân, trống; nội dung ổ chỉ hiện sau khi chọn', () => {
  const G = game(); G.ready(); G.answer(0, false); assert.ok(!G.P(0).pend && G.P(0).score === 0); G.P(0).hold = 0; G.answer(0, true); assert.deepStrictEqual(G.me(0).pend, { t: 'chest' }); assert.strictEqual(G.me(0).q, null);
  const B = (r, s) => { G.P(0).score = s; G.P(0).pend = { t: 'chest', opts: [r, r, r] }; G.act(0, { k: 'chest', c: 1 }); return G.P(0).score; };
  assert.strictEqual(B({ t: 'add', v: 50 }, 10), 60); assert.strictEqual(B({ t: 'mul', v: 3 }, 40), 120); assert.strictEqual(B({ t: 'none' }, 7), 7); assert.strictEqual(G.me(0).ev.all.length, 3);
  assert.strictEqual(H.GIFT.reduce((s, g) => s + g[0], 0), 74);
});
test('hack: ba mật khẩu một đúng; sai thì ghi vào sổ; đúng thì lấy 20% và bạn kia phải sửa máy', () => {
  const G = game(); G.ready(); G.P(1).score = 1000; G.P(0).pend = { t: 'hack' }; const L = G.me(0).pend.list; assert.ok(L.length === 2 && L.find((x) => x[0] === G.J[2])[2] === 'empty'); assert.strictEqual(G.act(0, { k: 'hack', p: G.J[2] }).ok, false);
  G.act(0, { k: 'hack', p: G.J[1] }); const O = G.P(0).pend.opts, pw = G.P(1).pw; assert.ok(O.length === 3 && new Set(O).size === 3 && O.includes(pw)); const bad = O.find((w) => w !== pw); G.act(0, { k: 'pw', w: bad }); assert.ok(G.P(1).score === 1000 && G.P(0).hackFail === 1 && G.me(0).ev.k === 'deny');
  G.P(0).pend = { t: 'hack' }; assert.strictEqual(G.me(0).pend.list.find((x) => x[0] === G.J[1])[3], 1); G.act(0, { k: 'hack', p: G.J[1] }); assert.deepStrictEqual(G.me(0).pend.no, [bad]); G.act(0, { k: 'pw', w: pw }); assert.ok(G.P(1).score === 800 && G.P(0).score === 200 && G.P(0).hacks === 1);
  const mb = G.me(1); assert.ok(mb.lock && !('a' in mb.lock) && !mb.q && mb.ev.k === 'hit' && mb.ev.d === -200); assert.strictEqual(G.act(1, { k: 'a', i: G.P(1).cur, n: G.P(1).qn, a: 0 }).ok, false);
  G.P(0).pend = { t: 'hack' }; assert.strictEqual(G.act(0, { k: 'hack', p: G.J[1] }).ok, false); if (G.P(1).lock.at) G.P(1).lock.at = 0; G.act(1, { k: 'fix', v: G.P(1).lock.a }); assert.ok(!G.P(1).lock && G.me(1).q);
});
test('bốn kiểu sửa máy: đề đúng định dạng; sai ba lần vẫn được chơi tiếp; tải tệp phải chờ đủ giờ', () => {
  for (let k = 0; k < 40; k++) { const w = H.fix('wire'), l = H.fix('light'), c = H.fix('cool'); assert.strictEqual([...w.a].map((x) => w.d.r[+x]).join(''), '0123'); assert.ok(l.d.s.length === 4 && l.d.s.every((x, i) => x >= 0 && x < 9 && x !== l.d.s[i - 1])); assert.ok(c.d.t >= 18 && c.d.t < 38 && c.d.from > c.d.t + 20); }
  const G = game(); G.ready(); const p = G.P(0); p.lock = H.fix('light'); for (let i = 0; i < 3; i++) G.act(0, { k: 'fix', v: 'x' }); assert.ok(!p.lock); p.lock = H.fix('load'); G.act(0, { k: 'fix', v: 'xong' }); assert.ok(p.lock); p.lock.at -= 5000; G.act(0, { k: 'fix', v: 'xong' }); assert.ok(!p.lock);
});
test('mốc ₿ thầy cô đặt: ai chạm mốc thì trận dừng; không đặt thì chơi tới hết giờ', () => {
  const G = game({ gold: 500 }); G.ready(); G.P(0).score = 480; G.P(0).pend = { t: 'chest', opts: Array(3).fill({ t: 'add', v: 30 }) }; G.act(0, { k: 'chest', c: 0 }); assert.strictEqual(G.T.arena.phase, 'end'); assert.ok(G.me(0).win);
  const F = game(); F.ready(); F.P(0).score = 1e6; F.T.arenaTick(); assert.strictEqual(F.T.arena.phase, 'play');
});
