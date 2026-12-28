const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { ClassLive } = require('../../class-live');
const R = Array.from({ length: 48 }, (_, i) => ({ u: 'hs' + (i + 1), name: 'Em ' + (i + 1), cls: '5A', school: '' })), S = [{ id: 's1', title: 'Đề 1', qs: Array(10).fill({}) }];
function lop(o = {}) {
  const dir = o.dir || fs.mkdtempSync(path.join(os.tmpdir(), 'lop-')), C = { t: o.t || 1.8e12, res: o.res || [], ctl: { study: false, rooms: false, games: ['ball'] } };
  const L = new ClassLive(dir, { roster: () => R, results: () => C.res, sets: () => S, rt: () => ({ ctl: () => C.ctl, teacher: (_op, a) => { C.ctl = { study: a.study, rooms: a.rooms, games: a.games }; } }), now: () => C.t }); L.stop(); clearInterval(L.tm);
  const vao = (i, b = {}) => { let got = null; L.contact({ u: 'hs' + i, name: 'Em ' + i, cls: '5A', k: '5A' }, { dev: 'm' + i, page: 'ic3', act: '', ...b }, '10.0.0.' + i, (x) => { got = x; }); return { get tin() { return got; } }; };
  return { L, C, dir, vao, op: (n, a) => L.op(n, { k: '5A', ...a }), em: (i) => L.view('5A').cur.st.find((x) => x.u === 'hs' + i) };
}
test('trạng thái từng em: chưa vào, đang mở, đang làm, chơi, cần hỗ trợ, mất kết nối', () => {
  const X = lop(); X.vao(1); X.vao(2, { pg: { i: 3, n: 10, ok: 2, no: 1 } }); X.vao(3, { page: 'world' }); X.vao(4, { help: true }); X.vao(5, { page: 'typing' }); X.vao(6, { page: 'index' });
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((i) => X.em(i).st), ['on', 'work', 'play', 'help', 'learn', 'wait', 'none']); X.C.t += 26000; assert.equal(X.em(1).st, 'lost'); assert.equal(X.L.view('5A').cur.on, 0);
});
test('lệnh: máy đang chờ nhận ngay, xác nhận xong không giao lại, nối lại vẫn nhận đủ', () => {
  const X = lop(); const a = X.vao(1), r0 = a.tin; assert.ok(r0.st); const b = X.vao(1, { rev: r0.rev }); assert.equal(b.tin, null, 'không có gì mới thì giữ kết nối'); X.op('send', { to: ['hs1'], c: { t: 'note', text: 'Nhìn lên bảng' } }); assert.equal(b.tin.q[0].text, 'Nhìn lên bảng');
  X.C.t += 60000; X.op('send', { to: ['hs1'], c: { t: 'praise', text: 'Tốt lắm' } }); const c = X.vao(1, { rev: 1 }); assert.deepEqual(c.tin.q.map((q) => q.t), ['note', 'praise']); const id = c.tin.q[1].id; const d = X.vao(1, { rev: c.tin.rev, ack: id }); assert.equal(d.tin, null); assert.deepEqual(X.L.view('5A').log.map((x) => [x.n, x.got]), [[1, 1], [1, 1]]);
});
test('lệnh quá 10 phút không giao cho máy vừa nối lại', () => { const X = lop(); X.vao(1); X.op('send', { to: ['hs1'], c: { t: 'note', text: 'cũ' } }); X.C.t += 11 * 60e3; assert.equal(X.vao(1, { rev: 1 }).tin.q.length, 0); });
test('tiết học: đồng hồ, tạm dừng, thêm giờ, chuyển, tự chuyển, kết thúc trả lại chế độ cũ', () => {
  const X = lop(), acts = [{ t: 'khoidong', min: 5 }, { t: 'giang', min: 8 }, { t: 'trochoi', min: 10 }, { t: 'nghi', min: 5 }]; assert.equal(X.op('start', { n: 'Bài 1', acts }).ok, true); assert.equal(X.op('start', { acts }).ok, false, 'không chạy chồng hai tiết'); const ls = () => X.L.view('5A').cur.lesson;
  assert.equal(ls().left, 300); X.C.t += 60000; assert.equal(ls().left, 240); X.op('hold', { on: true }); X.C.t += 600000; assert.equal(ls().left, 240); X.op('hold', { on: false }); X.op('ext', { min: 2 }); assert.equal(ls().left, 360);
  X.op('next'); assert.equal(X.L.modeOf('5A').m, 'present'); assert.equal(X.L.modeOf('5A').eyes, true); assert.equal(X.C.ctl.study, true); X.op('auto', { on: true }); X.C.t += 8 * 60e3 + 1000; X.L.tick(); assert.equal(ls().i, 2); assert.deepEqual([X.C.ctl.rooms, X.C.ctl.study, X.L.modeOf('5A').eyes], [true, false, false]); assert.deepEqual(X.C.ctl.games, ['ball'], 'khoá riêng từng trò giữ nguyên');
  X.op('goto', { i: 3 }); assert.equal(X.op('next').ok, false); X.op('end'); assert.equal(X.L.view('5A').cur.lesson, null); assert.equal(X.L.modeOf('5A').m, 'free'); assert.equal(X.L.view('5A').hist[0].acts[0].used, 60);
});
test('tắt nóng máy thầy cô: mở lại vẫn đúng tiết học, bài giao, thời gian; quá 12 giờ thì bỏ', () => {
  const X = lop(); X.vao(1); X.op('start', { n: 'Bài 1', acts: [{ t: 'kiemtra', min: 10, set: 's1' }] }); const Y = lop({ dir: X.dir, t: X.C.t + 90000 }); const c = Y.L.view('5A').cur; assert.equal(c.lesson.left, 510); assert.equal(c.task.title, 'Đề 1'); const Z = lop({ dir: X.dir, t: X.C.t + 13 * 3600e3 }); assert.equal(Z.L.view('5A').cur.lesson, null);
});
test('giao bài: chỉ tính lượt đầu sau khi giao, em được giao mới có', () => {
  const X = lop(); X.vao(1); X.vao(2); X.C.res.push({ id: 'cũ', u: 'hs1', setId: 's1', at: X.C.t - 1000, score: 1000, correct: 10, total: 10 }); X.C.t += 10; X.op('task', { set: 's1', mode: 'exam', to: ['hs1'] }); X.C.t += 1000; assert.equal(X.L.view('5A').cur.task.done, 0);
  X.C.res.push({ id: 'a', u: 'hs1', setId: 's1', at: X.C.t, score: 600, correct: 6, total: 10 }, { id: 'b', u: 'hs1', setId: 's1', at: X.C.t + 500, score: 1000, correct: 10, total: 10 }); const T = X.L.view('5A').cur.task; assert.deepEqual([T.done, T.of, T.acc], [1, 1, 60]); assert.equal(X.em(1).st, 'done'); assert.equal(X.vao(2, { rev: 1 }).tin.st.task, null); assert.equal(X.op('task', { set: 'khong-co' }).ok, false);
});
test('một tài khoản hai máy: máy vào sau được giữ, máy cũ được báo; mã máy lạ không cướp', () => {
  const X = lop(), a = X.vao(1, { first: 1 }), a2 = X.vao(1, { rev: a.tin.rev }); const b = X.vao(1, { dev: 'khac' }); assert.equal(b.tin.dup, true); const c = X.vao(1, { dev: 'khac', first: 1 }); assert.equal(a2.tin.dup, true); assert.ok(c.tin.st);
});
test('điểm danh tự ghi khi em nối máy, thầy cô sửa được và không bị ghi đè', () => { const X = lop(); X.vao(1); assert.equal(X.em(1).att.s, 'co'); X.op('att', { to: ['hs1', 'hs2'], s: 'muon' }); X.vao(1); assert.equal(X.em(1).att.s, 'muon'); assert.equal(X.em(2).att.s, 'muon'); X.op('att', { to: ['hs2'], s: '' }); assert.equal(X.em(2).att, null); });
test('dữ liệu xấu từ máy học sinh không làm hỏng máy thầy cô', () => { const X = lop(); X.vao(1, { page: '<b>'.repeat(99), act: { x: 1 }, pg: { i: 'abc', n: -5, ok: 1e9 }, ack: 'x', rev: null }); const e = X.em(1); assert.ok(e.page.length <= 20); assert.deepEqual([e.pg.i, e.pg.n, e.pg.ok], [0, 0, 999]); assert.equal(X.op('send', { c: { t: 'eval', text: 'x' } }).ok, false); assert.equal(X.op('send', { c: { t: 'note', text: ' ' } }).ok, false); });
test('mẫu tiết học: lưu, sửa, xoá; hoạt động lạ bị bỏ', () => { const X = lop(); assert.equal(X.L.op('plan', { n: 'x', acts: [{ t: 'la' }] }).ok, false); const p = X.L.op('plan', { n: 'Tiết 45', min: 45, acts: [{ t: 'giang', min: 999 }, { t: 'la' }] }); assert.deepEqual(p.plans[0].acts, [{ t: 'giang', n: 'Giảng bài', min: 180, set: undefined }]); X.L.op('plan', { id: p.id, n: 'Đổi tên', acts: [{ t: 'nghi', min: 5 }] }); assert.equal(X.L.d.plans.length, 1); assert.equal(X.L.op('unplan', { id: p.id }).plans.length, 0); });
test('đồng hồ máy học sinh chậm: bài có mã lần giao vẫn được tính; bài của lần giao trước gửi muộn thì không', () => {
  const X = lop(); X.vao(1); X.vao(2); X.op('task', { set: 's1' }); const id = X.L.view('5A').cur.task.id, k = { setId: 's1', score: 500, correct: 5, total: 10 };
  X.C.res.push({ ...k, id: 'a', u: 'hs1', at: X.C.t - 36e5, receivedAt: X.C.t + 5, task: id }, { ...k, id: 'b', u: 'hs2', at: X.C.t + 9, receivedAt: X.C.t + 9, task: id - 7 }); assert.equal(X.L.view('5A').cur.task.done, 1); assert.equal(X.em(1).st, 'done');
});
test('giáo viên chỉ thấy và chỉ điều khiển lớp mình phụ trách', () => { const X = lop(); X.vao(1); X.L.only = new Set(['6B']); assert.equal(X.L.view('5A').cur, null); assert.equal(X.op('mode', { m: 'exam' }).ok, false); assert.equal(X.L.op('mode', { k: '*', m: 'exam' }).ok, false); X.L.only = null; assert.equal(X.op('mode', { m: 'exam' }).ok, true); });
test('giờ máy thầy cô bị chỉnh lùi: lệnh mới vẫn tới', () => { const X = lop(); X.vao(1); X.op('send', { to: ['hs1'], c: { t: 'note', text: 'a' } }); const id = X.vao(1, { rev: 1 }).tin.q[0].id; const Y = lop({ t: X.C.t - 36e5 }); Y.vao(1, { ack: id }); Y.op('send', { to: ['hs1'], c: { t: 'note', text: 'b' } }); assert.equal(Y.vao(1, { ack: id, rev: 1 }).tin.q.length, 1); });
