// Nhãn "chưa lên mạng": đưa lên Firebase thành công → sync; đổi trường/lớp/mật khẩu → chưa sync lại; HS lỗi (lớp không thuộc GV) vẫn chưa sync
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path');
const { Accounts } = require('../../accounts.js');
class Fb { constructor() { this.uid = 'x'; } async signIn() {} async put(p) { if (p.includes('/bad')) throw new Error('403'); } async del() {} }
test('sync theo nội dung tài khoản', async () => {
  const A = new Accounts(fs.mkdtempSync(path.join(os.tmpdir(), 'as')), { cloudConf: { get: () => ({ k: 1 }) }, Fb });
  A.save({ school: 'THCS ABC', list: [{ u: 'ok1', name: 'Em Một', cls: '7A' }, { u: 'bad', name: 'Em Hai', cls: '7B' }] });
  assert.ok(A.list().list.every((a) => !a.sync));
  await A.publish(A.data.list);
  const L = Object.fromEntries(A.list().list.map((a) => [a.u, a.sync])); assert.deepStrictEqual(L, { ok1: true, bad: false });
  A.data.list[0].school = 'THCS An Lạc'; assert.strictEqual(A.list().list[0].sync, false);
  await A.publish(A.data.list); assert.strictEqual(A.list().list[0].sync, true);
  A.save({ school: 'THCS An Lạc', list: A.list().list }); assert.strictEqual(A.find('ok1').pub !== '', true); // lưu lại không mất dấu đã đồng bộ
});
