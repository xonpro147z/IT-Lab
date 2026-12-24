// Test phân quyền Firebase (GĐ1a – phiên học sinh). Chạy: cd test/rules && npm i && npm test  (cần Java 11+)
// Hai trường (main, s2), giáo viên gva, ba học sinh hs1 hs2 hs3, người lạ, người chưa đăng nhập.
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { ref, get, set, remove, serverTimestamp, query, orderByChild, equalTo } from 'firebase/database';
const require = createRequire(import.meta.url);
const { sesKey } = require('../../accounts.js');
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
      owner: { uid: 'ownerpc', u: 'adm' }, // chủ hệ thống: chỉ tạo được trong Firebase Console
      tch: { gva: { n: 'Cô A', r: 'teacher' }, gvb: { n: 'Thầy B', r: 'teacher' }, adm: { n: 'Admin', r: 'admin' } },
      tcls: { gva: { '7A': true }, gvb: { '7B': true } }, // cô A dạy 7A, thầy B dạy 7B
      tpw: { gva: H('gva', 'gvpass'), gvb: H('gvb', 'gvbpass'), adm: H('adm', 'admpass') },
      spw: { main: { hs1: sesKey('hs1', '123456'), hs2: sesKey('hs2', '111111') }, s2: { hs3: sesKey('hs3', '222222') } },
      sacc: { main: { hs1: { n: 'Em Một', c: '7A', k: '7A' }, hs2: { n: 'Em Hai', c: '7B', k: '7B' } }, s2: { hs3: { n: 'Em Ba', c: '7A', k: '7A' } } },
      asg: { main: { '7A': { d1: true } } },
      prog: { main: { hs2: { p: '{"xp":5}', t: 1 } } },
      res: { main: { hs2: { old: { s: 1, at: 1000, j: '{}' }, now: { s: 1, at: Date.now(), j: '{}' } } } },
      setsBy: { d1: 'gva' }, sets: { d1: '{"t":"Đề cô A"}' },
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
  await assertFails(set(R(db('t1'), 'spw/main/hs9'), sesKey('hs9', 'x'))); // chưa có hồ sơ lớp mình → chưa đặt mật khẩu được
  await assertSucceeds(set(R(db('t1'), 'sacc/main/hs9'), { n: 'Mới', c: '7A', k: '7A' }));
  await assertSucceeds(set(R(db('t1'), 'spw/main/hs9'), sesKey('hs9', 'x')));
  await assertFails(set(R(db('t1'), 'spw/main/hs8'), 'ngắn')); // validate 64 ký tự
});

test('đăng nhập HS: đúng mật khẩu mới tạo được phiên', async () => {
  await assertSucceeds(studentSession('u1', 'hs1', '123456'));
  await assertFails(studentSession('u2', 'hs1', 'sai'));
  await assertFails(studentSession('u3', 'hs9', '123456')); // tài khoản không tồn tại
  await assertFails(studentSession('u4', 'hs3', '222222', 'main')); // đúng mật khẩu nhưng sai trường
});

test('nhánh cũ acc/prof đã đóng (A1)', async () => {
  const d = db('evil');
  await assertFails(get(R(d, 'acc/hs1'))); await assertFails(set(R(d, 'acc/x'), { h: 'x' }));
  await assertFails(get(R(d, 'prof/hs1'))); await assertFails(set(R(d, 'prof/hs1'), { k: 'x', p: '{}' }));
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
  await assertSucceeds(set(R(d, 'prog/main/hs1'), { p: '{"xp":1}', d: '{"a":1}', t: 3 })); // túi dữ liệu theo tài khoản
  await assertFails(set(R(d, 'prog/main/hs1'), { p: '{}', d: 'x'.repeat(200001), t: 4 }));
  await assertFails(set(R(d, 'prog/main/hs1'), { p: '{}', d: 5, t: 4 }));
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

test('giáo viên đọc được tiến độ HS lớp mình, người lạ thì không', async () => {
  await teacherSession('t1', 'gvb', 'gvbpass'); // hs2 thuộc 7B của thầy B
  await assertSucceeds(get(R(db('t1'), 'prog/main/hs2')));
  await assertFails(get(R(db('stranger'), 'prog/main/hs2')));
  await assertFails(set(R(db('t2'), 'tses/t2'), { u: 'gva', k: H('gva', 'saimatkhau'), t: 1 })); // sai mật khẩu GV
});

test('bài làm ở nhà (res): HS chỉ thêm bài của mình, không sửa/xoá; GV lớp mình đọc được', async () => {
  await studentSession('u1', 'hs1', '123456');
  const d = db('u1'), rec = { s: 820, at: serverTimestamp(), j: '{"score":820}' };
  await assertSucceeds(set(R(d, 'res/main/hs1/k1'), rec));
  await assertFails(set(R(d, 'res/main/hs1/k1'), { ...rec, s: 1000 }));  // không sửa điểm đã nộp
  await assertFails(remove(R(d, 'res/main/hs1/k1')));
  await assertFails(set(R(d, 'res/main/hs2/k1'), rec));                  // không nộp hộ bạn
  await assertFails(set(R(d, 'res/main/hs1/k2'), { ...rec, s: 5000 }));  // điểm ngoài 0–1000
  await assertFails(set(R(d, 'res/main/hs1/k3'), { s: 1, at: serverTimestamp(), j: 'x'.repeat(40001) }));
  await assertFails(set(R(d, 'res/main/hs1/k4'), { ...rec, at: 5 }));    // không tự ghi lùi giờ
  await assertSucceeds(get(R(d, 'res/main/hs1')));
  await assertFails(get(R(d, 'res/main/hs2')));
  await studentSession('u2', 'hs2', '111111');
  await assertSucceeds(set(R(db('u2'), 'res/main/hs2/k1'), rec));
  await teacherSession('t1', 'gvb', 'gvbpass'); // hs2 thuộc 7B của thầy B
  await assertSucceeds(get(R(db('t1'), 'res/main/hs2')));
  await assertFails(get(R(db('t1'), 'res/main/hs1')));                   // không phải lớp mình
  await assertFails(get(R(db('stranger'), 'res/main/hs2')));
  await assertFails(remove(R(db('u2'), 'res/main/hs2/old')));           // HS không tự xoá
  await assertFails(remove(R(db('t1'), 'res/main/hs2/now')));           // GV chỉ dọn bài quá 1 năm
  await assertSucceeds(remove(R(db('t1'), 'res/main/hs2/old')));
});

test('kích thước tiến độ bị giới hạn', async () => {
  await studentSession('u1', 'hs1', '123456');
  await assertFails(set(R(db('u1'), 'prog/main/hs1'), { p: 'x'.repeat(70001), t: 1 }));
});

test('đề: GV khác không sửa/xoá/chiếm được đề của GV chủ', async () => {
  await teacherSession('ub', 'gvb', 'gvbpass'); const d = db('ub');
  await assertFails(set(R(d, 'sets/d1'), '{"t":"bị sửa"}'));
  await assertFails(remove(R(d, 'sets/d1')));
  await assertFails(set(R(d, 'setsBy/d1'), 'gvb'));
  await assertFails(remove(R(d, 'setsBy/d1')));
});
test('đề: GV tạo đề mới của mình, sửa và xoá được', async () => {
  await teacherSession('ub', 'gvb', 'gvbpass'); const d = db('ub');
  await assertFails(set(R(d, 'setsBy/d2'), 'gva')); // không ghi tên người khác
  await assertSucceeds(set(R(d, 'setsBy/d2'), 'gvb'));
  await assertSucceeds(set(R(d, 'sets/d2'), '{"t":"Đề thầy B"}'));
  await assertSucceeds(remove(R(d, 'sets/d2'))); await assertSucceeds(remove(R(d, 'setsBy/d2')));
});
test('đề: chủ đề và admin sửa được; HS/người lạ không ghi được', async () => {
  await teacherSession('ua'); await assertSucceeds(set(R(db('ua'), 'sets/d1'), '{"t":"sửa"}'));
  await teacherSession('ad', 'adm', 'admpass'); await assertSucceeds(set(R(db('ad'), 'sets/d1'), '{"t":"admin"}'));
  await studentSession('s1', 'hs1', '123456');
  await assertFails(set(R(db('s1'), 'sets/d1'), '{}')); await assertFails(set(R(db('s1'), 'setsBy/d9'), 'hs1'));
  await assertFails(set(R(db('evil'), 'sets/d1'), '{}'));
});

test('giao đề theo lớp: HS chỉ đọc đề giao cho đúng lớp mình', async () => {
  await studentSession('s1', 'hs1', '123456'); await studentSession('s2', 'hs2', '111111'); await studentSession('s3', 'hs3', '222222', 's2');
  await assertSucceeds(get(R(db('s1'), 'asg/main/7A'))); await assertSucceeds(get(R(db('s1'), 'sets/d1')));
  await assertFails(get(R(db('s2'), 'asg/main/7A'))); await assertFails(get(R(db('s2'), 'sets/d1')));
  await assertSucceeds(get(R(db('s2'), 'asg/main/7B')));
  await assertFails(get(R(db('s3'), 'asg/main/7A'))); await assertFails(get(R(db('s3'), 'sets/d1'))); // cùng tên lớp, khác trường
  await assertFails(get(R(db('s1'), 'sets'))); await assertFails(get(R(db('evil'), 'sets/d1'))); // không liệt kê/đọc lén
  await assertFails(set(R(db('s1'), 'asg/main/7A/d9'), true));
});
test('giao đề: chỉ GV chủ đề mới giao/thu hồi được', async () => {
  await teacherSession('ub', 'gvb', 'gvbpass'); await assertFails(set(R(db('ub'), 'asg/main/7B/d1'), true)); await assertFails(remove(R(db('ub'), 'asg/main/7A/d1')));
  await teacherSession('ua'); await assertFails(set(R(db('ua'), 'asg/main/7B/d1'), true)); /* 7B không phải lớp cô A */ await assertSucceeds(remove(R(db('ua'), 'asg/main/7A/d1'))); await assertSucceeds(set(R(db('ua'), 'asg/main/7A/d1'), true));
});

test('quản trị: chỉ admin khoá được GV; GV bị khoá mất quyền ghi', async () => {
  await teacherSession('ua'); await assertFails(set(R(db('ua'), 'tch/gvb/lk'), true)); // GV thường không khoá được ai
  await teacherSession('ad', 'adm', 'admpass'); await assertSucceeds(set(R(db('ad'), 'tch/gva/lk'), true));
  await assertFails(set(R(db('ua'), 'sets/d1'), '{"t":"sau khi bị khoá"}'));
  await assertFails(set(R(db('ua'), 'sacc/main/hs9'), { n: 'x' }));
  await assertSucceeds(set(R(db('ad'), 'tch/gva/lk'), null)); await assertSucceeds(set(R(db('ua'), 'sets/d1'), '{"t":"mở khoá rồi"}'));
});
test('quản trị: HS bị khoá không tạo được phiên đăng nhập', async () => {
  await teacherSession('ad', 'adm', 'admpass'); await assertSucceeds(set(R(db('ad'), 'sacc/main/hs1/lk'), true));
  await assertFails(studentSession('s1', 'hs1', '123456'));
  await assertSucceeds(set(R(db('ad'), 'sacc/main/hs1/lk'), null)); await assertSucceeds(studentSession('s1', 'hs1', '123456'));
});
test('quản trị: chỉ admin đọc danh sách HS/nhật ký; nhật ký chỉ thêm, đúng tên người ghi', async () => {
  await teacherSession('ua'); await teacherSession('ad', 'adm', 'admpass');
  await assertFails(get(R(db('ua'), 'sacc/main'))); await assertSucceeds(get(R(db('ad'), 'sacc/main')));
  await assertFails(get(R(db('ua'), 'log'))); await assertSucceeds(get(R(db('ad'), 'log')));
  await assertFails(set(R(db('ua'), 'log/x1'), { a: 'giả', by: 'adm', t: 1 })); // không ghi tên người khác
  await assertSucceeds(set(R(db('ua'), 'log/x1'), { a: 'giao bài', by: 'gva', t: 1 }));
  await assertFails(set(R(db('ua'), 'log/x1'), { a: 'sửa', by: 'gva', t: 2 })); await assertFails(set(R(db('ad'), 'log/x1'), null)); // không sửa/xoá
  await assertFails(set(R(db('stranger'), 'log/x2'), { a: 'x', by: 'stranger', t: 1 }));
});

// ---------- P0: ADMIN chính, phiên GV giả, phân quyền theo lớp ----------
test('không ai tự thành ADMIN đầu tiên; chỉ chủ hệ thống (đúng UID) tạo ADMIN chính', async () => {
  await env.withSecurityRulesDisabled(async (c) => { const d = c.database(); await set(R(d, 'tch'), null); await set(R(d, 'tpw'), null); }); // Firebase chưa có GV
  await assertFails(set(R(db('evil'), 'tch/evil'), { n: 'Hacker', r: 'admin' }));
  await assertFails(set(R(db('evil'), 'tch/adm'), { n: 'Hacker', r: 'admin' }));
  await assertFails(set(R(db('evil'), 'owner'), { uid: 'evil', u: 'evil' }));
  await assertSucceeds(set(R(db('ownerpc'), 'tch/adm'), { n: 'Admin', r: 'admin' }));
  await assertFails(set(R(db('ownerpc'), 'tch/khac'), { n: 'Khác', r: 'admin' })); // BOOT chỉ cho đúng tên ADMIN chính
});
test('ADMIN thường không cấp ADMIN, không khoá/xoá ADMIN chính; GV không tự nâng quyền', async () => {
  await env.withSecurityRulesDisabled(async (c) => { const d = c.database(); await set(R(d, 'tch/adm2'), { n: 'Phó', r: 'admin' }); await set(R(d, 'tpw/adm2'), H('adm2', 'pw2pw2')); });
  await teacherSession('a2', 'adm2', 'pw2pw2');
  await assertFails(set(R(db('a2'), 'tch/gva/r'), 'admin')); await assertFails(set(R(db('a2'), 'tch/adm/lk'), true)); await assertFails(remove(R(db('a2'), 'tch/adm')));
  await assertSucceeds(set(R(db('a2'), 'tch/gva/lk'), true)); // vẫn quản lý được GV thường
  await teacherSession('ua'); await assertFails(set(R(db('ua'), 'tch/gva/r'), 'admin')); await assertFails(set(R(db('ua'), 'tcls/gva/7B'), true));
});
test('không giả phiên GV: thiếu khoá, khoá rỗng, sai email Google', async () => {
  await env.withSecurityRulesDisabled(async (c) => { await set(R(c.database(), 'tch/gg'), { n: 'Chỉ Google', r: 'admin', g: 'gg@x.vn' }); }); // không có tpw/gg
  await assertFails(set(R(db('evil'), 'tses/evil'), { u: 'gg', t: 1 }));
  await assertFails(set(R(db('evil'), 'tses/evil'), { u: 'gg', k: null, t: 1 }));
  await assertFails(set(R(db('evil'), 'tses/evil'), { u: 'gva', k: 'sai', t: 1 }));
  await assertFails(set(R(env.authenticatedContext('evil', { email: 'khac@x.vn', email_verified: true }).database(), 'tses/evil'), { u: 'gg', g: 'khac@x.vn', t: 1 }));
  await assertSucceeds(set(R(env.authenticatedContext('real', { email: 'gg@x.vn', email_verified: true }).database(), 'tses/real'), { u: 'gg', g: 'gg@x.vn', t: 1 }));
});
test('GV A không đọc/sửa HS, mật khẩu, tiến độ, giao bài của lớp GV B', async () => {
  await teacherSession('ua'); const d = db('ua');
  await assertSucceeds(get(R(d, 'sacc/main/hs1'))); await assertFails(get(R(d, 'sacc/main/hs2'))); // hs2 lớp 7B
  await assertSucceeds(get(R(d, 'prog/main/hs1'))); await assertFails(get(R(d, 'prog/main/hs2')));
  await assertFails(set(R(d, 'spw/main/hs2'), sesKey('hs2', 'datlai'))); await assertFails(set(R(d, 'sacc/main/hs2'), { n: 'x', c: '7B', k: '7B' }));
  await assertFails(set(R(d, 'sacc/main/hs1'), { n: 'Em Một', c: '7B', k: '7B' })); // không chuyển HS sang lớp mình không dạy
  await assertFails(set(R(d, 'asg/main/7B/d1'), true)); await assertFails(get(R(d, 'asg/main/7B')));
  await assertFails(get(R(d, 'sacc/s2/hs3'))); // trường khác (tcls tính theo trường main)
});
test('đề riêng tư: GV khác không đọc được; chia sẻ (setsPub) thì đọc được', async () => {
  await teacherSession('ub', 'gvb', 'gvbpass'); await assertFails(get(R(db('ub'), 'sets/d1')));
  await teacherSession('ua'); await assertSucceeds(set(R(db('ua'), 'setsPub/d1'), true));
  await assertSucceeds(get(R(db('ub'), 'sets/d1'))); await assertFails(set(R(db('ub'), 'setsPub/d1'), null));
});
test('khoá tài khoản thu hồi cả phiên đang mở', async () => {
  await studentSession('s1', 'hs1', '123456'); await assertSucceeds(get(R(db('s1'), 'sacc/main/hs1')));
  await env.withSecurityRulesDisabled(async (c) => { await set(R(c.database(), 'sacc/main/hs1/lk'), true); });
  await assertFails(get(R(db('s1'), 'sacc/main/hs1'))); await assertFails(set(R(db('s1'), 'prog/main/hs1'), { p: '{}', t: 3 }));
});
test('danh bạ trường: GV thêm trường mới, không sửa/xoá trường đã có; HS/người lạ không ghi', async () => {
  await teacherSession('ua');
  await assertSucceeds(set(R(db('ua'), 'schools/THCS_LE_LOI'), { n: 'THCS Lê Lợi', q: 'Quận 3' }));
  await assertFails(set(R(db('ua'), 'schools/THCS_LE_LOI'), { n: 'THCS Lê Lợi', q: 'Quận 1' })); await assertFails(remove(R(db('ua'), 'schools/THCS_LE_LOI')));
  await assertFails(set(R(db('ua'), 'schools/X'), { n: 'X' })); // tên quá ngắn
  await assertSucceeds(set(R(db('ua'), 'schools/THCS_A'), { n: 'THCS A', q: 'Quận 1', a: '1 Lê Lợi, P. Bến Thành' })); await assertFails(set(R(db('ua'), 'schools/THCS_B'), { n: 'THCS B', a: 'x'.repeat(201) })); // địa chỉ ≤ 200 ký tự
  await studentSession('s1', 'hs1', '123456'); await assertFails(set(R(db('s1'), 'schools/HS'), { n: 'Trường HS' })); await assertSucceeds(get(R(db('s1'), 'schools')));
  await teacherSession('ad', 'adm', 'admpass'); await assertSucceeds(set(R(db('ad'), 'schools/THCS_LE_LOI'), { n: 'THCS Lê Lợi', q: 'Quận 1' })); await assertSucceeds(remove(R(db('ad'), 'schools/THCS_LE_LOI')));
});

test('bảng xếp hạng: chỉ đọc được trường mình, chỉ ghi dòng của mình với đúng tên/lớp/trường', async () => {
  const row = (n, c, s, x = 100, b = 40) => ({ n, c, s, x, b, wk: '2026-12-20', t: serverTimestamp() });
  await env.withSecurityRulesDisabled(async (c) => { const d = c.database();
    await set(R(d, 'sacc/main'), { hs1: { n: 'Em Một', c: '7A', k: 'A_7A', s: 'THCS A' }, hs2: { n: 'Em Hai', c: '7A', k: 'B_7A', s: 'THCS B' }, hs4: { n: 'Em Bốn', c: '7A', k: '7A', s: '' } });
    await set(R(d, 'spw/main/hs4'), sesKey('hs4', '444444')); await set(R(d, 'rank/main/hs2'), { n: 'Em Hai', c: '7A', s: 'THCS B', x: 5, b: 0, wk: 'w', t: 1 }); });
  await assertSucceeds(studentSession('u1', 'hs1', '123456')); await assertSucceeds(studentSession('u4', 'hs4', '444444')); const d = db('u1');
  const of = (x, s) => query(R(x, 'rank/main'), orderByChild('s'), equalTo(s));
  await assertSucceeds(set(R(d, 'rank/main/hs1'), row('Em Một', '7A', 'THCS A')));
  await assertSucceeds(get(of(d, 'THCS A')));
  await assertFails(get(of(d, 'THCS B'))); await assertFails(get(R(d, 'rank/main'))); await assertFails(get(R(d, 'rank/main/hs2'))); await assertFails(get(query(R(d, 'rank/main'), orderByChild('x'))));
  await assertFails(set(R(d, 'rank/main/hs2'), row('Em Hai', '7A', 'THCS B', 1))); // ghi hộ bạn
  await assertFails(set(R(d, 'rank/main/hs1'), row('Em Một', '7A', 'THCS B'))); // tự nhảy sang trường khác
  await assertFails(set(R(d, 'rank/main/hs1'), row('Tên Khác', '7A', 'THCS A'))); await assertFails(set(R(d, 'rank/main/hs1'), row('Em Một', '9C', 'THCS A')));
  await assertFails(set(R(d, 'rank/main/hs1'), row('Em Một', '7A', 'THCS A', 1e9))); await assertFails(remove(R(d, 'rank/main/hs1')));
  const e = db('u4'); await assertFails(get(of(e, ''))); await assertFails(get(R(e, 'rank/main'))); await assertFails(set(R(e, 'rank/main/hs4'), row('Em Bốn', '7A', ''))); // chưa được chỉ định trường
  await env.withSecurityRulesDisabled((c) => set(R(c.database(), 'sacc/main/hs1/lk'), true)); await assertFails(get(of(d, 'THCS A'))); // bị khoá
  await assertFails(get(R(db(null), 'rank/main')));
});
