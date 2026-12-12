// Đỉnh cao tinh thông: máy GV quyết định độ cao, trạm nghỉ, dây bảo hiểm, câu sai quay lại, lên đỉnh theo mục tiêu %
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path'); const { TeacherServer } = require('../../lan.js');
const qs = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'Câu ' + i, o: ['a', 'b'], a: 0 }));
function game(opts) {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'm')), () => {});
  const A = T.arenaCreate({ title: 't', qs, mode: 'mastery', dur: 5, ...opts }); const j = T.arenaJoin({ code: A.code, name: 'An', class: '7A' });
  T.arenaNext(); let seq = 0;
  const me = () => T.arenaStudentState(A.code, j.pid).me;
  const answer = (ok) => { const m = me(); T.arenaAnswer({ code: A.code, pid: j.pid, qi: ++seq, ans: { k: 'a', i: m.cur, a: ok ? 0 : 1 } }); return me(); };
  return { T, me, answer };
}
test('số câu theo GV chọn, đáp án không gửi xuống HS', () => {
  const G = game({ nq: 8 }); const m = G.me();
  assert.strictEqual(m.total, 8); assert.strictEqual(m.need, 8); assert.ok(m.q && m.q.a === undefined);
});
test('trạm nghỉ, dây bảo hiểm, câu sai quay lại', () => {
  const G = game({ nq: 8 }); let m;
  m = G.answer(true); m = G.answer(true); assert.strictEqual(m.cp, 1); // 2/8 = 25% → trạm 1
  m = G.answer(true); assert.ok(m.rope && m.last.item === 'rope'); // 3 đúng liền
  const before = m.streak; m = G.answer(false); assert.ok(m.last.saved && !m.rope && m.streak === before && m.retries >= 1 && m.last.retry);
});
test('lên đỉnh khi đạt mục tiêu 60%', () => {
  const G = game({ nq: 10, goal: 0.6 }); let m;
  for (let i = 0; i < 6; i++) m = G.answer(true);
  assert.ok(m.done && m.mast === 6 && m.need === 6 && m.cp === 3);
});
test('GV chọn ngọn núi; giá trị lạ về Đỉnh Tuyết', () => {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'm')), () => {});
  let A = T.arenaCreate({ title: 't', qs, mode: 'mastery', map: 'volcano' }); const j = T.arenaJoin({ code: A.code, name: 'An', class: '7A' });
  assert.strictEqual(T.arenaStudentState(A.code, j.pid).map, 'volcano');
  A = T.arenaCreate({ title: 't', qs, mode: 'mastery', map: '<x>' }); assert.strictEqual(T.arena.map, 'snow');
});
