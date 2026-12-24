// Chạy thật cả đường đi của đề: máy nhà → Firebase (giả lập, đúng Quy tắc) → máy trường → học sinh.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const DB = 'http://127.0.0.1:9000', b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
// máy cấp phiên ẩn danh giả: token không ký, máy giả lập Firebase chấp nhận
let n = 0; const tok = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, aud: 'demo-itisland', iss: 'https://securetoken.google.com/demo-itisland', iat: 1, exp: 4e9, auth_time: 1, firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
const srv = http.createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { const uid = (b.match(/refresh_token=(\w+)/) || [])[1] || 'uid' + ++n; s.setHeader('content-type', 'application/json'); s.end(JSON.stringify({ idToken: tok(uid), id_token: tok(uid), refreshToken: uid, refresh_token: uid, localId: uid, user_id: uid, expiresIn: '3600', expires_in: '3600' })); }); });
const f0 = globalThis.fetch; globalThis.fetch = (u, o) => f0(String(u).startsWith(DB) && !String(u).includes('ns=') ? u + (String(u).includes('?') ? '&' : '?') + 'ns=demo-libsync' : u, o); // ứng dụng gọi đúng cơ sở dữ liệu giả lập
let L, T;
const admin = (m, p, v) => fetch(`${DB}/${p}.json?ns=demo-libsync`, { method: m, headers: { Authorization: 'Bearer owner' }, body: v === undefined ? undefined : JSON.stringify(v) }).then((r) => r.json());
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'thl-'));
function may() { // một máy cài bản Giáo viên
  const dir = tmp(), S = new L.TeacherServer(dir, () => {}); const conf = { get: () => ({ apiKey: 'demo', databaseURL: DB }) };
  return { dir, S, t: new T.Teachers(conf, path.join(dir, 'a.json'), S), conf };
}
const vao = async (m, u, pw = 'matkhau1') => { const r = await m.t.login(u, pw); assert.equal(r.ok, true, r.msg); m.S.cfg.libUser = u; return m.t.sync(true); };
const de = (id, o = {}) => ({ id, title: 'Đề ' + id, qs: [{ id: 'q1', t: 'one', q: 'Câu 1', o: ['a', 'b'], a: 0 }], practice: true, exam: true, published: false, cls: [], ...o });
const co = (m) => m.S.lib.sets.map((x) => x.id).sort();
const hs = async (u) => { const { Fb } = require('../../cloud.js'), A = require('../../accounts.js'); const dir = tmp(), f = path.join(dir, 'h.json'), conf = { get: () => ({ apiKey: 'demo', databaseURL: DB }) }, fb = new Fb(conf.get(), f); await fb.signIn(); await fb.put(`sses/${fb.uid}`, { sid: 'main', u, k: SK[u], t: 1 }); return { fb, get: (cls) => T.cloudSets(conf, f, dir, cls) }; };
const SK = { hs1: 'a'.repeat(64), hs2: 'b'.repeat(64) };
before(async () => {
  await new Promise((r) => srv.listen(0, r)); srv.unref(); const base = `http://127.0.0.1:${srv.address().port}`;
  process.env.THL_FB_AUTH = base; process.env.THL_FB_TOKEN = base; L = require('../../lan.js'); T = require('../../teachers.js');
  const { RULES } = require('../../cloud.js'); const r = await fetch(`${DB}/.settings/rules.json?ns=demo-libsync`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify({ rules: { ...RULES.rules, ...T.TEACHER_RULES } }) }); assert.equal(r.status, 200, await r.text());
  const gv = (n, r, cls) => ({ n, r, at: 1, ...(cls ? { cls } : {}) });
  await admin('PUT', '', { tch: { lan: gv('Cô Lan', 'teacher', ['THCS A/7A']), nam: gv('Thầy Nam', 'teacher', ['THCS A/8B']), sep: gv('Quản trị', 'admin') }, tcls: { lan: { THCS_A_7A: true }, nam: { THCS_A_8B: true } }, tpw: { lan: T.H('lan', 'matkhau1'), nam: T.H('nam', 'matkhau1'), sep: T.H('sep', 'matkhau1') },
    sacc: { main: { hs1: { n: 'An', c: '7A', s: 'THCS A', k: 'THCS_A_7A' }, hs2: { n: 'Bình', c: '8B', s: 'THCS A', k: 'THCS_A_8B' } } }, spw: { main: SK } });
});
test('soạn ở nhà → máy trường thấy đủ (cả nháp, ảnh) → học sinh đúng lớp nhận đề', async () => {
  const nha = may(), truong = may(); await vao(nha, 'lan');
  fs.mkdirSync(nha.S.mediaDir, { recursive: true }); fs.writeFileSync(path.join(nha.S.mediaDir, '0123456789abcdef.png'), 'anh');
  nha.S.putSet(de('s1', { published: true, qs: [{ id: 'q', t: 'one', q: 'x', img: { f: '0123456789abcdef.png', k: 'img' }, o: ['a', 'b'], a: 0 }] })); nha.S.putSet(de('s2')); nha.S.putSet(de('s3', { published: true, practice: false })); nha.S.putSet(de('s4', { qs: [] })); nha.S.putSet({ id: 'b1', title: 'Bài giảng', kind: 'lesson', qs: [], slides: [{ x: 1 }], published: true });
  const st = await nha.t.sync(); assert.deepEqual(st.err, []);
  await vao(truong, 'lan'); assert.deepEqual(co(truong), ['b1', 's1', 's2', 's3']); // s4 là nháp trống
  assert.equal(fs.readFileSync(path.join(truong.S.mediaDir, '0123456789abcdef.png'), 'utf8'), 'anh');
  assert.deepEqual(truong.S.publicLib().sets.map((x) => x.id).sort(), ['b1', 's1', 's3']); // máy trường phát lại cho phòng máy
  const a = await hs('hs1'), b = await hs('hs2');
  assert.deepEqual((await a.get('THCS A/7A')).map((x) => x.id).sort(), ['b1', 's1']); // không có nháp, không có bài kiểm tra chỉ làm ở lớp
  assert.equal((await b.get('THCS A/8B')).length, 0);
  for (const id of ['s2', 's3', 'idx_lan']) await assert.rejects(a.fb.get('sets/' + id), /401|Permission/); // đọc thẳng cũng bị chặn
});
test('sửa ở trường → về nhà thấy bản mới; sửa cả hai máy → giữ cả hai; xoá → máy kia cũng xoá', async () => {
  const nha = may(), truong = may(); await vao(nha, 'nam'); nha.S.putSet(de('n1')); nha.S.putSet(de('n2')); await nha.t.sync(); await vao(truong, 'nam');
  truong.S.putSet({ ...truong.S.lib.sets.find((x) => x.id === 'n1'), title: 'Sửa ở trường' }); await truong.t.sync(); await vao(nha, 'nam');
  assert.equal(nha.S.lib.sets.find((x) => x.id === 'n1').title, 'Sửa ở trường');
  truong.S.putSet({ ...truong.S.lib.sets.find((x) => x.id === 'n1'), title: 'Bản trường' }); await truong.t.sync();
  nha.S.putSet({ ...nha.S.lib.sets.find((x) => x.id === 'n1'), title: 'Bản nhà' }); await nha.t.sync(); // không đè bản trường
  assert.deepEqual(nha.S.lib.sets.map((x) => x.title).sort(), ['Bản nhà (bản trên máy này)', 'Bản trường', 'Đề n2'].sort());
  nha.t.dropSet('n2'); nha.S.delSet('n2'); await nha.t.sync(); await vao(truong, 'nam');
  assert.ok(!co(truong).includes('n2')); assert.equal(truong.S.lib.sets.length, 2);
  const lan2 = await nha.t.sync(true); assert.deepEqual(lan2.err, []); assert.ok(!co(nha).includes('n2')); // không sống lại
});
test('hai giáo viên dùng chung máy trường: không thấy, không phát, không chiếm đề của nhau', async () => {
  const m = may(); await vao(m, 'lan'); const cuaLan = co(m); assert.ok(cuaLan.length); m.t.logout(); await vao(m, 'nam');
  assert.ok(cuaLan.every((id) => m.S.cfg.libFrom[id] === 'lan')); assert.ok(!m.S.publicLib().sets.some((x) => cuaLan.includes(x.id)));
  m.t.logout(); await vao(m, 'sep'); const by = await admin('GET', 'setsBy'); for (const id of cuaLan) assert.equal(by[id], 'lan');
});
test('quản trị viên: có danh sách lớp để giao; bỏ chọn lớp thì thu hồi; không chọn thì báo rõ', async () => {
  const m = may(); await vao(m, 'sep'); assert.deepEqual(m.t.me.all, ['THCS A/7A', 'THCS A/8B']); const b = await hs('hs2'), has = async () => (await b.get('THCS A/8B')).some((x) => x.id === 'q1');
  m.S.putSet(de('q1', { published: true })); await m.t.sync(); assert.match(m.t.res.q1.r.msg, /Chưa chọn lớp/); assert.equal(await has(), false);
  m.S.putSet(de('q1', { published: true, cls: ['THCS A/8B'] })); await m.t.sync(); assert.equal(await has(), true);
  m.S.putSet(de('q1', { published: true, cls: ['THCS A/7A'] })); await m.t.sync(); assert.equal(await has(), false);
});
test('đăng nhập lần sau không tải lại đề không đổi (giữ hạn mức miễn phí)', async () => {
  const m = may(); await vao(m, 'lan'); const get = m.t.fb().get, seen = []; m.t.fb().get = function (p, t) { seen.push(p); return get.call(this, p, t); };
  await m.t.sync(true); assert.deepEqual(seen.filter((p) => p.startsWith('sets/') && !p.includes('idx_')), []);
});
test('rớt mạng khi đang đưa lên: không mất đề, lần sau đưa tiếp', async () => {
  const m = may(); await vao(m, 'nam'); m.S.putSet(de('r1')); const fb = m.t.fb(), put = fb.put; fb.put = () => Promise.reject(new TypeError('fetch failed'));
  const s = await m.t.sync(); assert.match(s.err[0], /Internet/); fb.put = put; const s2 = await m.t.sync(true); assert.deepEqual(s2.err, []);
  const k = may(); await vao(k, 'nam'); assert.ok(co(k).includes('r1'));
});
test('đề đã đăng bằng bản cũ (chưa có mục lục) → máy trường bản mới vẫn tải về', async () => {
  await admin('PUT', 'setsBy/cu1', 'nam'); await admin('PUT', 'sets/cu1', JSON.stringify(de('cu1', { published: true, updated: 5, by: 'nam', byName: 'Thầy Nam' })));
  const k = may(); await vao(k, 'nam'); assert.ok(co(k).includes('cu1'));
});
