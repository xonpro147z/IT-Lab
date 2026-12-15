// Hacker: máy GV giữ mật khẩu giả lập, ổ dữ liệu, hack, nâng cấp – số ₿ không bao giờ âm
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path'); const { TeacherServer } = require('../../lan.js');
const qs = Array.from({ length: 6 }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'C' + i, o: ['a', 'b'], a: 0 }));
function game() {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'h')), () => {});
  const A = T.arenaCreate({ title: 't', qs, mode: 'hacker', dur: 5 });
  const a = T.arenaJoin({ code: A.code, name: 'An', class: '7A' }), b = T.arenaJoin({ code: A.code, name: 'Bình', class: '7A' });
  T.arenaNext(); let seq = 0;
  const act = (pid, ans) => T.arenaAnswer({ code: A.code, pid, qi: ++seq, ans });
  const P = (pid) => T.arena.players.get(pid), me = (pid) => T.arenaStudentState(A.code, pid).me;
  return { T, a: a.pid, b: b.pid, act, P, me };
}
test('chọn 1 trong 5 mật khẩu giả lập; chưa chọn thì chưa được trả lời; hết giờ tự chọn; không lộ mật khẩu bạn khác', () => {
  const G = game(); const ma = G.me(G.a);
  assert.ok(!ma.pw && ma.pwOpts.length === 5 && ma.pwLeft > 0);
  assert.strictEqual(G.act(G.a, { k: 'a', i: G.P(G.a).cur, a: 0 }).ok, false);
  G.act(G.a, { k: 'setpw', w: 'KHÔNG CÓ' }); assert.ok(!G.P(G.a).pw);
  G.act(G.a, { k: 'setpw', w: ma.pwOpts[2] }); assert.strictEqual(G.me(G.a).pw, ma.pwOpts[2]);
  G.act(G.a, { k: 'setpw', w: ma.pwOpts[0] }); assert.strictEqual(G.P(G.a).pw, ma.pwOpts[2]); // không đổi giữa trận
  G.P(G.b).pwDue = 0; assert.ok(G.P(G.b).pwOpts.includes(G.me(G.b).pw));
  assert.ok(!JSON.stringify(G.T.arenaStudentState(G.T.arena.code, G.a)).includes(G.P(G.b).pw) || G.P(G.b).pw === G.P(G.a).pw || ma.pwOpts.includes(G.P(G.b).pw));
});
function ready(G) { for (const id of [G.a, G.b]) G.P(id).pwDue = 0, G.me(id); }
test('hack: 3 mật khẩu, sai mất lượt + ghi nhớ, đúng lấy 20%, nạn nhân phải khôi phục hệ thống, bảo vệ 30 s', () => {
  const G = game(); ready(G); const A = G.P(G.a), B = G.P(G.b); B.score = 1000;
  A.pend = { t: 'hack' }; G.act(G.a, { k: 'hack', p: G.b }); const opts = A.pend.opts;
  assert.ok(opts.length === 3 && opts.includes(B.pw));
  const bad = opts.find((x) => x !== B.pw); G.act(G.a, { k: 'pw', w: bad });
  assert.ok(!A.pend && A.hackCd > Date.now() && A.reward.denied && B.score === 1000 && A.tried[G.b].includes(bad));
  A.pend = { t: 'hack' }; G.act(G.a, { k: 'hack', p: G.b }); assert.ok(!A.pend.opts.includes(bad)); // đã sai thì không hiện lại
  assert.deepStrictEqual(G.me(G.a).pend.tried, [bad]);
  G.act(G.a, { k: 'pw', w: B.pw }); assert.ok(A.reward.granted && B.score === 800 && A.score === 200);
  const mb = G.me(G.b); assert.ok(mb.lock && mb.lock.g && !('a' in mb.lock));
  assert.strictEqual(G.act(G.b, { k: 'a', i: B.cur, a: 0 }).ok, false); // bị khoá tới khi khôi phục
  G.act(G.b, { k: 'fix', v: 'sai' }); assert.ok(B.lock && B.fixN === 1);
  G.act(G.b, { k: 'fix', v: B.lock.a }); assert.ok(!B.lock && B.fixes === 1);
  A.pend = { t: 'hack' }; const r = G.act(G.a, { k: 'hack', p: G.b }); assert.ok(r.ok === false && /bảo vệ/.test(r.msg));
});
test('không hack 1 bạn quá 2 lần liền; bộ giải mã còn 2 lựa chọn; khiên chặn; nhân đôi có trần', () => {
  const G = game(); ready(G); const A = G.P(G.a), B = G.P(G.b); B.score = 500;
  for (let k = 0; k < 2; k++) { A.pend = { t: 'hack' }; G.act(G.a, { k: 'hack', p: G.b }); G.act(G.a, { k: 'pw', w: A.pend.opts.find((x) => x !== B.pw) }); }
  A.pend = { t: 'hack' }; assert.ok(/bạn khác/.test(G.act(G.a, { k: 'hack', p: G.b }).msg));
  A.tgt = null; A.hint = 1; G.act(G.a, { k: 'hack', p: G.b }); assert.strictEqual(A.pend.opts.length, 2);
  B.shield = 1; G.act(G.a, { k: 'pw', w: B.pw }); assert.ok(!B.shield && B.score === 500 && !B.lock);
  A.score = 100000; A.pend = { t: 'chest', opts: [{ t: 'mul', v: 2 }, { t: 'mul', v: 2 }, { t: 'mul', v: 2 }] }; G.act(G.a, { k: 'chest', c: 0 }); assert.strictEqual(A.score, 101500);
});
test('mini game khôi phục: đề hợp lệ, đáp án đúng định dạng', () => {
  const G = game(); ready(G); const B = G.P(G.b);
  for (const g of ['wire', 'mem', 'bin', 'fw', 'sym']) for (let k = 0; k < 20; k++) {
    B.score = 50; G.P(G.a).pend = { t: 'hack' }; B.hitAt = 0; G.P(G.a).tgt = null; G.act(G.a, { k: 'hack', p: G.b }); G.act(G.a, { k: 'pw', w: B.pw });
    if (!B.lock) continue; const L = B.lock;
    if (L.g === 'wire') assert.strictEqual([...L.a].map((c, i) => L.d.r[+c]).join(''), '0123');
    if (L.g === 'bin') { const v = [...L.a].map((c) => parseInt(L.d.b[+c], 2)); assert.ok(v.every((x, i) => !i || x > v[i - 1])); }
    if (L.g === 'sym') assert.strictEqual(L.d.c.map((x) => L.d.t.find((t) => t[0] === x)[1]).join(''), L.a);
    if (L.g === 'fw') assert.strictEqual(L.d.o.join(','), L.a);
    G.act(G.b, { k: 'fix', v: L.a }); assert.ok(!B.lock); G.P(G.a).hackCd = 0;
  }
});
