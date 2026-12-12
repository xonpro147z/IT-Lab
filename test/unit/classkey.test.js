// GV dạy nhiều trường: lớp = trường + lớp; 7A của hai trường là hai lớp khác nhau
const { test } = require('node:test'); const assert = require('assert');
const { cid, classKey, parseCls } = require('../../classkey.js'); const { Accounts } = require('../../accounts.js');
test('đọc "Lớp phụ trách" nhiều trường', () => {
  assert.deepStrictEqual(parseCls('THCS Lê Lợi: 7a, 7B; THCS Kim Đồng: 8C\n9A'), ['THCS Lê Lợi/7A', 'THCS Lê Lợi/7B', 'THCS Kim Đồng/8C', '9A']);
  assert.strictEqual(classKey('THCS  Lê Lợi ', '7a'), cid('thcs le loi/7A')); // không phân biệt dấu, hoa thường, khoảng trắng
  assert.notStrictEqual(classKey('THCS Lê Lợi', '7A'), classKey('THCS Kim Đồng', '7A'));
});
test('GV chỉ thấy HS đúng trường + lớp mình phụ trách', () => {
  const sc = { u: 'gv', cls: parseCls('THCS Lê Lợi: 7A; THCS Kim Đồng: 8C') };
  const ok = (school, cls) => Accounts.vis({ school, cls, t: 'khac' }, sc);
  assert.ok(ok('THCS Lê Lợi', '7A')); assert.ok(ok('thcs kim dong', '8C'));
  assert.ok(!ok('THCS Kim Đồng', '7A')); assert.ok(!ok('THCS Lê Lợi', '8C')); assert.ok(!ok('', '7A'));
});
