const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const load = () => import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(__dirname, '../../src/ic3/heat-calc.js'), 'utf8')));
const Q = [{ id: 'a', t: 'one', o: ['1', '2', '3'], a: 0, topic: 'X' }, { id: 'b', t: 'one', o: ['1', '2'], a: 1, topic: 'Y' }, { id: 'c', t: 'multi', o: ['1', '2'], a: [0], topic: 'Y' }];
const r = (u, ans, wrong, o) => ({ u, name: u, class: '5A', at: 1, score: 500, qids: ['a', 'b', 'c'], ans, wrong, ...o });
test('bảng nhiệt: đúng, sai, bỏ trống, câu không có trong lượt làm', async () => {
  const H = await load(), m = H.matrix([r('1', [0, 1, [0]], []), r('2', [2, null, []], ['a', 'b', 'c']), r('3', [2, 0, [1]], ['a', 'b', 'c']), { ...r('4', [1], ['a']), qids: ['a'] }], Q);
  assert.deepEqual(m.rows.map((x) => x.c), [[1, 1, 1], [0, -1, -1], [0, 0, 0], [0, null, null]]); assert.deepEqual([m.cols[0].n, m.cols[0].ok, m.cols[0].top, m.cols[0].D], [4, 1, 2, [1, 1, 2]]); assert.deepEqual([m.cols[1].n, m.cols[1].skip, m.cols[1].no], [3, 1, 1]); assert.equal(m.cols[2].D[0], 0, 'câu nhiều đáp án không tính vào phân bố một lựa chọn');
  assert.deepEqual(H.weak(m.cols).map((c) => c.q.id), ['a', 'b', 'c']); assert.deepEqual(H.topics(m.cols).map((t) => [t.k, t.q]), [['X', 1], ['Y', 2]]);
});
test('chọn lượt: đầu, gần nhất, cao nhất; làm lại không làm méo lượt đầu', async () => { const H = await load(), L = [r('1', [], [], { at: 5, score: 900 }), r('1', [], [], { at: 1, score: 400 }), r('1', [], [], { at: 9, score: 700 })]; assert.deepEqual(['first', 'last', 'best'].map((h) => H.pickRuns(L, h)[0].score), [400, 700, 900]); });
test('ít hơn 3 em làm thì chưa kết luận câu khó', async () => { const H = await load(); assert.equal(H.weak(H.matrix([r('1', [1, 0, [1]], ['a', 'b', 'c'])], Q).cols).length, 0); });
