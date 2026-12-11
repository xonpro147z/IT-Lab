// Kiểm tra máy chủ LAN không tin số liệu máy HS tự khai. Chạy: node --test test/unit/*.test.js
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path');
const { TeacherServer } = require('../../lan.js');
const host = () => { const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'lan')), () => {}); T.lib = { sets: [{ id: 's1', qs: [1, 2, 3] }], memes: [] }; return T; };
test('kẹp điểm/XP/số câu khai khống', () => {
  const r = host().addResult({ name: 'An', class: '7a', setId: 's1', testId: 's1', total: 99, correct: 999, xp: 1e9, score: 5000 });
  assert.deepStrictEqual([r.total, r.correct, r.xp, r.score, r.class], [3, 3, 1000, 1000, '7A']);
});
test('chống gửi trùng: cùng id, hoặc cùng HS + cùng bài trong 5 giây', () => {
  const T = host();
  const a = T.addResult({ id: 'x1', name: 'An', class: '7A', testId: 's1' });
  assert.strictEqual(T.addResult({ id: 'x1', name: 'An', class: '7A', testId: 's1' }), 'dup');
  assert.strictEqual(T.addResult({ name: 'An', class: '7A', testId: 's1' }), 'dup');
  assert.ok(a && T.addResult({ name: 'Bình', class: '7A', testId: 's1' }).name === 'Bình');
  assert.ok(T.addResult({ name: 'An', class: '7A', testId: 's2' }));
});
test('thiếu tên hoặc lớp bị từ chối', () => { assert.strictEqual(host().addResult({ name: '', class: '7A' }), null); });
