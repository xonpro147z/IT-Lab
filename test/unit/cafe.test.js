// Quán cà phê: máy GV quyết định kho, khách, tiền – không phục vụ khi thiếu món, khách hết kiên nhẫn bỏ đi
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path'); const { TeacherServer } = require('../../lan.js');
const qs = Array.from({ length: 6 }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'C' + i, o: ['a', 'b'], a: 0 }));
function game() {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'c')), () => {});
  const A = T.arenaCreate({ title: 't', qs, mode: 'cafe', dur: 5 }); const j = T.arenaJoin({ code: A.code, name: 'An', class: '7A' });
  T.arenaNext(); let seq = 0; const act = (ans) => T.arenaAnswer({ code: A.code, pid: j.pid, qi: ++seq, ans });
  return { T, P: () => T.arena.players.get(j.pid), me: () => T.arenaStudentState(A.code, j.pid).me, act };
}
test('trả lời đúng: nhập hàng mọi món đang bán; khách chỉ gọi món đã mở', () => {
  const G = game(); const m = G.me(); assert.deepStrictEqual(m.stock.map((x) => x.lock), [false, false, false, true, true]);
  assert.ok(m.cust.every((c) => c.it < 3 && c.left > 0));
  G.act({ k: 'a', i: m.cur, a: 0 }); assert.deepStrictEqual(G.me().stock.slice(0, 3).map((x) => x.c), [3, 3, 3]);
});
test('phục vụ: thiếu món bị từ chối; đủ món nhận tiền, cập nhật thống kê', () => {
  const G = game(); const P = G.P(); const c = P.cust[0]; P.stock[c.it] = 0;
  assert.strictEqual(G.act({ k: 'serve', id: c.id }).ok, false);
  P.stock[c.it] = 5; G.act({ k: 'serve', id: c.id }); const m = G.me();
  assert.ok(m.score > 0 && m.stats.served === 1 && m.stats.revenue === m.score && P.stock[c.it] === 5 - c.n);
});
test('khách hết kiên nhẫn bỏ đi, độ hài lòng giảm; mở món mới', () => {
  const G = game(); const P = G.P(); P.cust[0].until = Date.now() - 1; const m = G.me();
  assert.ok(m.stats.left === 1 && m.stats.happy === 0 && m.cust.length === 3);
  P.score = 100; G.act({ k: 'buy', u: 'menu' }); assert.ok(!G.me().stock[3].lock && P.score === 30);
});
