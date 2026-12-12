// API LAN: máy GV cấp phiên sau khi kiểm tài khoản; không tin tên/lớp máy HS khai; từ chối phiên giả
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path'), http = require('http');
const { TeacherServer } = require('../../lan.js');
const accs = [{ u: 'hs1', h: 'H1', name: 'Em Một', cls: '7A' }, { u: 'hs2', h: 'H2', name: 'Em Hai', cls: '7B' }];
function host() {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'la')), () => {});
  T.acc = { list: () => ({ list: accs }), find: (u) => accs.find((a) => a.u === u), lanLogin: ({ u, h }) => { const a = accs.find((x) => x.u === u); return a && a.h === h ? { ok: true, name: a.name, cls: a.cls } : { ok: false } } };
  const Q = [{ id: 'q', t: 'one', o: ['x', 'y'], a: 0 }]; T.lib = { sets: [{ id: 's7a', title: 'A', cls: ['7A'], published: true, qs: Q }, { id: 's7b', title: 'B', cls: ['7B'], published: true, qs: Q }, { id: 'all', title: 'Chung', published: true, qs: Q }], memes: [] };
  const srv = http.createServer((q, r) => T.handle(q, r)); return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ T, srv, port: srv.address().port })));
}
const call = (port, method, p, body, tok) => new Promise((ok, no) => { const data = body ? JSON.stringify(body) : null; const r = http.request({ host: '127.0.0.1', port, path: p, method, headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(tok ? { 'x-thl-tok': tok } : {}) } }, (res) => { let s = ''; res.on('data', (c) => (s += c)); res.on('end', () => ok({ code: res.statusCode, j: JSON.parse(s) })); }); r.on('error', no); if (data) r.write(data); r.end(); });
test('không phiên / phiên giả bị từ chối; sai mật khẩu không có phiên', async () => {
  const { srv, port } = await host();
  try {
    assert.strictEqual((await call(port, 'GET', '/api/sets')).code, 401);
    assert.strictEqual((await call(port, 'POST', '/api/result', { name: 'Em Một', class: '7A', testId: 'x' }, 'gia-mao')).code, 401);
    const bad = await call(port, 'POST', '/api/login', { u: 'hs1', h: 'sai' }); assert.ok(!bad.j.ok && !bad.j.tok);
  } finally { srv.close(); }
});
test('có phiên: chỉ thấy đề lớp mình; tên/lớp kết quả lấy từ phiên, không từ máy HS', async () => {
  const { T, srv, port } = await host();
  try {
    const tok = (await call(port, 'POST', '/api/login', { u: 'hs1', h: 'H1' })).j.tok; assert.ok(tok);
    const sets = (await call(port, 'GET', '/api/sets', null, tok)).j.sets.map((x) => x.id).sort(); assert.deepStrictEqual(sets, ['all', 's7a']);
    await call(port, 'POST', '/api/result', { name: 'Em Hai', class: '7B', testId: 't1', score: 10 }, tok);
    const r = T.results[T.results.length - 1]; assert.deepStrictEqual([r.name, r.class, r.u], ['Em Một', '7A', 'hs1']);
  } finally { srv.close(); }
});
test('Đấu trường: vào lại theo tài khoản, không ai mạo danh bằng cách gõ trùng tên', async () => {
  const { T, srv, port } = await host();
  try {
    const A = T.arenaCreate({ title: 't', qs: [{ id: 'q', t: 'one', q: 'c', o: ['a', 'b'], a: 0 }], mode: 'classic' });
    const t1 = (await call(port, 'POST', '/api/login', { u: 'hs1', h: 'H1' })).j.tok, t2 = (await call(port, 'POST', '/api/login', { u: 'hs2', h: 'H2' })).j.tok;
    const a = (await call(port, 'POST', '/api/arena/join', { code: A.code, name: 'x', class: 'y' }, t1)).j;
    const b = (await call(port, 'POST', '/api/arena/join', { code: A.code, name: 'Em Một', class: '7A' }, t2)).j; // HS2 gõ tên HS1
    assert.ok(a.pid && b.pid && a.pid !== b.pid); assert.strictEqual(T.arena.players.get(b.pid).name, 'Em Hai');
  } finally { srv.close(); }
});
test('48 học sinh cùng vào một phòng qua LAN (không giới hạn 12)', async () => {
  const { T, srv, port } = await host();
  try {
    const A = T.arenaCreate({ title: 't', qs: [{ id: 'q', t: 'one', q: 'c', o: ['a', 'b'], a: 0 }], mode: 'mastery' });
    T.acc = null; // lớp chưa dùng tài khoản: vẫn chơi bằng tên + lớp
    const r = await Promise.all(Array.from({ length: 48 }, (_, i) => call(port, 'POST', '/api/arena/join', { code: A.code, name: 'HS ' + i, class: '7A' })));
    assert.ok(r.every((x) => x.j.ok !== false && x.j.pid)); assert.strictEqual(T.arena.players.size, 48);
  } finally { srv.close(); }
});
