// Chấm lại ở máy GV phải khớp cách chấm của máy HS (src/ic3/qrender.js)
const { test } = require('node:test'); const assert = require('assert');
const { isCorrect, regrade } = require('../../grade.js');
const Q = [
  { id: 'a', t: 'one', o: ['x', 'y'], a: 1 }, { id: 'b', t: 'multi', o: ['p', 'q', 'r'], a: [0, 2], n: 2 },
  { id: 'c', t: 'yesno', s: ['s1', 's2'], a: [true, false] }, { id: 'd', t: 'match', L: ['l1', 'l2'], R: ['r1', 'r2'], a: [1, 0] },
  { id: 'e', t: 'order', items: ['1', '2', '3'] }, { id: 'f', t: 'drop', o: ['m', 'n'], a: 0 }, { id: 'g', t: 'hot', a: 'k' },
];
const CASES = [[1, 0, null], [[2, 0], [0, 1], [0]], [[true, false], [false, false], []], [[1, 0], [0, 1], [1, null], [1], []], [[0, 1, 2], [1, 0, 2], []], [0, 1], [{ id: 'k' }, { id: 'z' }]];
test('isCorrect khớp qrender.js', async () => {
  const qr = await import('../../src/ic3/qrender.js');
  Q.forEach((q, i) => CASES[i].forEach((a) => assert.strictEqual(isCorrect(q, a), qr.isCorrect(q, { ans: a }), q.t + ' ' + JSON.stringify(a))));
});
test('regrade: tính lại đúng/sai, bỏ câu lạ và câu lặp', () => {
  const g = regrade({ qs: Q }, ['a', 'b', 'a', 'zz', 'c'], [1, [0, 1], 1, 0, [true, false]]);
  assert.deepStrictEqual([g.correct, g.total, g.score, g.wrong], [2, 3, 667, ['b']]);
  assert.strictEqual(regrade({ qs: Q }, [], []), null);
});
test('máy chủ LAN dùng điểm chấm lại, không dùng điểm HS khai', () => {
  const os = require('os'), fs = require('fs'), path = require('path'); const { TeacherServer } = require('../../lan.js');
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'g')), () => {}); T.lib = { sets: [{ id: 's', qs: Q }], memes: [] };
  const r = T.addResult({ name: 'An', class: '7A', setId: 's', testId: 's', qids: ['a', 'f'], ans: [0, 0], correct: 2, total: 2, score: 1000, xp: 999 });
  assert.deepStrictEqual([r.correct, r.total, r.score, r.xp, r.graded], [1, 2, 500, 10, 'host']);
});
test('đề chính thức: giao xuống không kèm đáp án, máy GV vẫn chấm đúng', () => {
  const { hideAnswers, isOfficial } = require('../../grade.js');
  const set = { id: 'k', exam: true, practice: false, qs: [...Q, { id: 'h', t: 'hot', img: 'x.png', box: { x: 10, y: 10, w: 20, h: 20 } }] };
  assert.ok(isOfficial(set) && !isOfficial({ exam: true, practice: true }));
  const H = hideAnswers(set), json = JSON.stringify(H.qs);
  assert.ok(H.hidden && !/"a":|"box":|"e":/.test(json), json);
  const o = H.qs.find((q) => q.id === 'e'), back = ['1', '2', '3'].map((v) => o.items.indexOf(v)); // HS xếp đúng thứ tự gốc
  const g = regrade(set, ['a', 'e', 'h'], [1, back, { id: 'box', x: 50, y: 50 }], true);
  assert.deepStrictEqual([g.correct, g.total, g.wrong], [2, 3, ['h']]); // bấm ngoài vùng dù máy HS khai 'box'
  assert.strictEqual(regrade(set, ['h'], [{ id: null, x: 15, y: 25 }], true).correct, 1);
});
test('LAN: đề chính thức chỉ báo điểm tối đa 3 lần cho một HS', () => {
  const os = require('os'), fs = require('fs'), path = require('path'); const { TeacherServer } = require('../../lan.js');
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'o')), () => {}); T.lib = { sets: [{ id: 'k', exam: true, practice: false, qs: Q }], memes: [] };
  const shows = [0, 1, 2, 3].map((i) => { const r = T.addResult({ name: 'An', class: '7A', setId: 'k', testId: 'k' + i, qids: ['a'], ans: [1], score: 0 }); return [r.score, r.show]; });
  assert.deepStrictEqual(shows, [[1000, true], [1000, true], [1000, true], [1000, false]]);
});
