const test = require('node:test'), assert = require('node:assert');
const m = require('../../teachers.js'), T = m.Teachers || m;
test('đề không chọn lớp → giao mọi lớp GV phụ trách; chỉ lớp mình phụ trách', () => {
  const t = Object.create(T.prototype); t.me = { r: 'teacher', cls: ['THCS An Lạc/7A1', 'THCS An Lạc/7A2'] };
  assert.deepStrictEqual(t.asgCls({ cls: [] }), ['THCS_AN_LAC_7A1', 'THCS_AN_LAC_7A2']);
  assert.deepStrictEqual(t.asgCls({ cls: ['THCS An Lạc/7A1', 'THCS X/9D'] }), ['THCS_AN_LAC_7A1']);
  t.me = { r: 'teacher', cls: [] }; assert.deepStrictEqual(t.asgCls({ cls: [] }), []);
});
