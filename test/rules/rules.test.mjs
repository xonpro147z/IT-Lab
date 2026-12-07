// Test phân quyền Firebase (GĐ1a – phiên học sinh). Chạy: cd test/rules && npm i && npm test  (cần Java 11+)
// Hai trường (main, s2), giáo viên gva, ba học sinh hs1 hs2 hs3, người lạ, người chưa đăng nhập.
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { ref, get, set, remove } from 'firebase/database';
const require = createRequire(import.meta.url);
const { sesKey, accHash } = require('../../accounts.js');
const { H } = require('../../teachers.js');

let env;
const db = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).database();
const R = (d, p) => ref(d, p);

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-itisland', database: { host: '127.0.0.1', port: 9000, rules: readFileSync(new URL('./database.rules.json', import.meta.url), 'utf8') } });
});
after(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.database();
    await set(R(d, '/'), {
      tch: { gva: { n: 'Cô A', r: 'teacher' }, adm: { n: 'Admin', r: 'admin' } },
      tpw: { gva: H('gva', 'gvpass'), adm: H('adm', 'admpass') },
      spw: { main: { hs1: sesKey('hs1', '123456'), hs2: sesKey('hs2', '111111') }, s2: { hs3: sesKey('hs3', '222222') } },
      sacc: { main: { hs1: { n: 'Em Một', c: '7A' }, hs2: { n: 'Em Hai', c: '7B' } }, s2: { hs3: { n: 'Em Ba', c: '7A' } } },
      prog: { main: { hs2: { p: '{"xp":5}', t: 1 } } },
      acc: { hs1: { h: accHash('hs1', '123456'), n: 'Em Một' } }, // nhánh cũ còn công khai tới 1.51
    });
  });
});
const teacherSession = async (uid, u = 'gva', pw = 'gvpass') => assertSucceeds(set(R(db(uid), `tses/${uid}`), { u, k: H(u, pw), t: 1 }));
const studentSession = (uid, u, pw, sid = 'main') => set(R(db(uid), `sses/${uid}`), { sid, u, k: sesKey(u, pw), t: 1 });

test('người chưa đăng nhập không đọc/ghi được gì', async () => {
  const d = db(null);
  for (const p of ['spw', 'sacc/main/hs1', 'prog/main/hs2', 'sses', 'tpw']) await assertFails(get(R(d, p)));
  await assertFails(set(R(d, 'sses/x'), { sid: 'main', u: 'hs1', k: sesKey('hs1', '123456') }));
});

test('khoá đăng nhập spw: không ai đọc được, kể cả giáo viên', async () => {
  await teacherSession('t1');
  for (const uid of ['t1', 'stranger']) { await assertFails(get(R(db(uid), 'spw/main/hs1'))); await assertFails(get(R(db(uid), 'spw'))); }
});

test('chỉ giáo viên ghi được spw, sacc', async () => {
  await assertFails(set(R(db('stranger'), 'spw/main/hs9'), sesKey('hs9', 'x')));
  await assertFails(set(R(db('stranger'), 'sacc/main/hs9'), { n: 'giả' }));
  await teacherSession('t1');
  await assertSucceeds(set(R(db('t1'), 'spw/main/hs9'), sesKey('hs9', 'x')));
  await assertSucceeds(set(R(db('t1'), 'sacc/main/hs9'), { n: 'Mới' }));
  await assertFails(set(R(db('t1'), 'spw/main/hs8'), 'ngắn')); // validate 64 ký tự
});

test('đăng nhập HS: đúng mật khẩu mới tạo được phiên', async () => {
  await assertSucceeds(studentSession('u1', 'hs1', '123456'));
  await assertFails(studentSession('u2', 'hs1', 'sai'));
  await assertFails(studentSession('u3', 'hs9', '123456')); // tài khoản không tồn tại
  await assertFails(studentSession('u4', 'hs3', '222222', 'main')); // đúng mật khẩu nhưng sai trường
});

test('không giả phiên bằng mã băm công khai ở acc/ (A1)', async () => {
  const d = db('evil');
  const h = (await get(R(d, 'acc/hs1'))).val().h; // nhánh cũ vẫn đọc được
  await assertFails(set(R(d, 'sses/evil'), { sid: 'main', u: 'hs1', k: h, t: 1 }));
});

test('không ghi phiên cho uid người khác', async () => {
  await assertFails(set(R(db('u1'), 'sses/u2'), { sid: 'main', u: 'hs1', k: sesKey('hs1', '123456'), t: 1 }));
  await assertFails(get(R(db('u1'), 'sses/u2')));
});

test('HS chỉ đọc/ghi hồ sơ và tiến độ của chính mình (A2)', async () => {
  await studentSession('u1', 'hs1', '123456');
  const d = db('u1');
  await assertSucceeds(get(R(d, 'sacc/main/hs1')));
  await assertFails(get(R(d, 'sacc/main/hs2')));
  await assertFails(get(R(d, 'sacc/main')));         // không đọc cả danh sách
  await assertFails(get(R(d, 'sacc/s2/hs3')));        // trường khác
  await assertFails(set(R(d, 'sacc/main/hs1'), { n: 'tự đổi tên' }));
  await assertSucceeds(set(R(d, 'prog/main/hs1'), { p: '{"xp":1}', t: 2 }));
  await assertFails(set(R(d, 'prog/main/hs2'), { p: '{"xp":999}', t: 2 }));
  await assertFails(get(R(d, 'prog/main/hs2')));
  await assertFails(remove(R(d, 'prog/main/hs2')));
});

test('đổi tài khoản trên cùng máy: mất quyền tài khoản trước', async () => {
  await studentSession('pc', 'hs1', '123456');
  await assertSucceeds(set(R(db('pc'), 'prog/main/hs1'), { p: '{}', t: 1 }));
  await assertSucceeds(studentSession('pc', 'hs2', '111111'));
  await assertFails(set(R(db('pc'), 'prog/main/hs1'), { p: '{}', t: 2 }));
  await assertSucceeds(get(R(db('pc'), 'prog/main/hs2')));
  await assertSucceeds(remove(R(db('pc'), 'sses/pc'))); // đăng xuất
  await assertFails(get(R(db('pc'), 'prog/main/hs2')));
});

test('giáo viên đọc được tiến độ HS, người lạ thì không', async () => {
  await teacherSession('t1');
  await assertSucceeds(get(R(db('t1'), 'prog/main/hs2')));
  await assertFails(get(R(db('stranger'), 'prog/main/hs2')));
  await assertFails(set(R(db('t2'), 'tses/t2'), { u: 'gva', k: H('gva', 'saimatkhau'), t: 1 })); // sai mật khẩu GV
});

test('kích thước tiến độ bị giới hạn', async () => {
  await studentSession('u1', 'hs1', '123456');
  await assertFails(set(R(db('u1'), 'prog/main/hs1'), { p: 'x'.repeat(70001), t: 1 }));
});
