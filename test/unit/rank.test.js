// Bảng xếp hạng: chỉ các bạn cùng trường; lớp trùng tên ở trường khác không lẫn; tuần mới tính lại từ 0; XP không lùi
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path');
const { nextRow, boards } = require('../../rank.js'); const { TeacherServer, weekKey } = require('../../lan.js'); const { Accounts } = require('../../accounts.js');
test('nextRow: mốc đầu tuần', () => {
  let r = nextRow(null, { x: 100, w: 30 }, 'w1'); assert.deepStrictEqual(r, { x: 100, b: 70, wk: 'w1' });
  r = nextRow(r, { x: 150, w: 0 }, 'w1'); assert.deepStrictEqual(r, { x: 150, b: 70, wk: 'w1' });
  r = nextRow(r, { x: 120, w: 0 }, 'w1'); assert.strictEqual(r.x, 150);
  r = nextRow(r, { x: 170, w: 999 }, 'w2'); assert.deepStrictEqual(r, { x: 170, b: 150, wk: 'w2' });
  assert.deepStrictEqual(nextRow(null, { x: 'abc', w: -5 }, 'w'), { x: 0, b: 0, wk: 'w' });
});
test('boards: hạng bằng nhau, em ngoài 10 bạn đầu vẫn thấy hạng mình, không lộ tên đăng nhập', () => {
  const rows = Array.from({ length: 14 }, (_, i) => ({ u: 'u' + i, n: 'Em ' + i, c: i % 2 ? '7a' : '7A', x: 200 - i * 10, b: 0, wk: 'w' })); rows[1].x = 200;
  const B = boards(rows, 'u13', 'w'); assert.strictEqual(B.cls.week.n, 14); assert.strictEqual(B.cls.week.sum, rows.reduce((q, r) => q + r.x, 0)); assert.deepStrictEqual(B.school.all.top.slice(0, 3).map((r) => r.r), [1, 1, 3]);
  assert.strictEqual(B.school.all.mine.r, 14); assert.ok(!JSON.stringify(B).includes('"u"')); assert.strictEqual(boards(rows, 'u13', 'w2').cls.week.n, 0);
});
test('LAN: hai trường cùng lớp 7A không thấy nhau; chưa ghi trường thì báo rõ', () => {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'rk')), () => {});
  T.acc = { list: () => ({ list: [{ u: 'a1', name: 'An', cls: '7A', school: 'THCS A' }, { u: 'a2', name: 'Bình', cls: '7B', school: 'thcs a' }, { u: 'b1', name: 'Chi', cls: '7A', school: 'THCS B' }] }) };
  T.rankSync({ u: 'a2', s: 'thcs a' }, { x: 50, w: 50 }); T.rankSync({ u: 'b1', s: 'THCS B' }, { x: 900, w: 900 });
  const r = T.rankSync({ u: 'a1', s: 'THCS A' }, { x: 80, w: 10 }); clearTimeout(T._kt);
  assert.deepStrictEqual(r.name && r.cls.all.top.map((x) => x.n), ['An']); assert.deepStrictEqual(r.school.all.top.map((x) => x.n), ['An', 'Bình']);
  assert.strictEqual(T.rankSync({ u: 'z', s: '' }, { x: 1 }).why, 'school');
  T.results = [{ name: 'An', class: '7A', school: 'THCS A', xp: 5, score: 1, at: Date.now() }, { name: 'Chi', class: '7A', school: 'THCS B', xp: 9, score: 1, at: Date.now() }];
  assert.deepStrictEqual(T.leaderboard('7A', 'all', '', 'THCS A').map((x) => x.name), ['An']);
});
test('Internet: trường lấy từ hồ sơ trên mạng; luật cũ thì báo "rules"; tài khoản khác bị từ chối', async () => {
  const db = { 'sacc/main/a1': { n: 'An', c: '7A', s: 'THCS A' } }, log = []; let deny = false;
  class Fb { constructor() { this.uid = 'x'; } async signIn() {} async get(p) { log.push(p); if (deny && p.startsWith('rank')) throw Object.assign(new Error('401'), { status: 401 }); if (p.includes('?')) return { a2: { n: 'Bình', c: '7A', s: 'THCS A', x: 500, b: 0, wk: weekKey(Date.now()) } }; return db[p] || null; } async put(p, v) { db[p] = v; } }
  const mk = () => { const A = new Accounts(fs.mkdtempSync(path.join(os.tmpdir(), 'rc')), { cloudConf: { get: () => ({ k: 1 }) }, Fb }); A.sess = 'a1'; return A; };
  const A = mk(), r = await A.rankSync('a1', { x: 120, w: 20 }); assert.strictEqual(r.name, 'THCS A'); assert.deepStrictEqual(r.cls.all.top.map((x) => [x.n, x.v, !!x.me]), [['Bình', 500, false], ['An', 120, true]]);
  assert.ok(log.some((p) => p.includes('equalTo=' + encodeURIComponent('"THCS A"')))); assert.strictEqual(db['rank/main/a1'].s, 'THCS A');
  const n = log.length; await A.rankSync('a1', { x: 130, w: 30 }); assert.strictEqual(log.length, n); assert.strictEqual(db['rank/main/a1'].x, 130); // trong 3 phút không tải lại cả bảng
  assert.strictEqual((await A.rankSync('a2', { x: 1 })).why, 'login'); deny = true; assert.strictEqual((await mk().rankSync('a1', { x: 1 })).why, 'rules');
  db['sacc/main/a1'].s = ''; deny = false; assert.strictEqual((await mk().rankSync('a1', { x: 1 })).why, 'school');
});
