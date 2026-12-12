// Hacker: máy GV quyết định PIN, ổ dữ liệu, hack, nâng cấp – số ₿ không bao giờ âm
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
test('mỗi em có PIN 3 chữ số riêng, không thấy PIN bạn khác', () => {
  const G = game(); const ma = G.me(G.a);
  assert.match(ma.pw, /^\d{3}$/); assert.ok(!JSON.stringify(G.T.arenaStudentState(G.T.arena.code, G.a)).includes('"pw":"' + G.P(G.b).pw + '"') || G.P(G.b).pw === ma.pw);
});
test('hack: đoán đúng lấy ₿ (không âm), đoán sai bị khoá, bị hack xong được bảo vệ', () => {
  const G = game(); const A = G.P(G.a), B = G.P(G.b); B.score = 100;
  A.pend = { t: 'hack' }; G.act(G.a, { k: 'hack', p: G.b }); const opts = A.pend.opts;
  assert.ok(opts.length === 3 && opts.includes(B.pw) && opts.every((x) => /^\d{3}$/.test(x)));
  G.act(G.a, { k: 'pw', w: opts.find((x) => x !== B.pw) }); assert.ok(A.hackCd > Date.now() && A.reward.denied && B.score === 100);
  A.pend = { t: 'hack' }; G.act(G.a, { k: 'hack', p: G.b }); G.act(G.a, { k: 'pw', w: B.pw });
  assert.ok(A.reward.granted && B.score < 100 && B.score >= 0 && A.score === 100 - B.score);
  A.pend = { t: 'hack' }; const r = G.act(G.a, { k: 'hack', p: G.b }); assert.ok(r.ok === false && /bảo vệ/.test(r.msg)); // 30 giây bảo vệ
});
test('khiên chặn 1 lần hack; tường lửa thêm mã nhiễu; không mua khi thiếu ₿', () => {
  const G = game(); const A = G.P(G.a), B = G.P(G.b);
  assert.strictEqual(G.act(G.b, { k: 'buy', u: 'shield' }).ok, false);
  B.score = 500; G.act(G.b, { k: 'buy', u: 'shield' }); G.act(G.b, { k: 'buy', u: 'fw' }); assert.ok(B.shield && B.up.fw === 1 && B.score === 300);
  A.pend = { t: 'hack' }; G.act(G.a, { k: 'hack', p: G.b }); assert.strictEqual(A.pend.opts.length, 4);
  G.act(G.a, { k: 'pw', w: B.pw }); assert.ok(!B.shield && B.score === 300 && A.score === 0);
});
