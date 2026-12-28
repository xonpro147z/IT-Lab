// Đổi máy trong phòng không có Internet: hồ sơ, thú, nhà, trang phục đi theo em qua tủ hồ sơ trên máy thầy cô (HTTP thật trên 127.0.0.1, máy học sinh là mô phỏng)
const { test } = require('node:test'); const assert = require('assert'); const os = require('os'), fs = require('fs'), path = require('path'), http = require('http'), { pathToFileURL } = require('url');
const { TeacherServer, StudentClient } = require('../../lan.js'), { ProfStore } = require('../../profstore.js'), { fitProf } = require('../../accounts.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'prof-')), cp = (x) => JSON.parse(JSON.stringify(x));
const accs = [{ u: 'hs1', name: 'Em Một', cls: '7A', school: 'T', h: 'h1', created: 1 }, { u: 'hs2', name: 'Em Hai', cls: '7A', school: 'T', h: 'h2', created: 2 }];
async function host(dir = tmp()) {
  const T = new TeacherServer(dir, () => {}); T.acc = { list: () => ({ list: accs }), find: (u) => accs.find((a) => a.u === u), lanLogin: ({ u, h }) => { const a = accs.find((x) => x.u === u); return a && a.h === h ? { ok: true, name: a.name, cls: a.cls, school: a.school } : { ok: false, msg: 'Sai mật khẩu' }; } };
  const srv = http.createServer((q, r) => T.handle(q, r)); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); return { T, dir, srv, port: srv.address().port, end() { srv.close(); srv.closeAllConnections(); } };
}
// một "máy" học sinh: localStorage, sessionStorage và bản bag.js riêng; client là đúng StudentClient, không mở UDP
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
let nM = 0;
function client(H) { const c = Object.create(StudentClient.prototype); Object.assign(c, { dir: tmp(), outbox: [], onEvent() {}, cfg: {}, teacher: H && { host: '127.0.0.1', port: H.port, at: Date.now() } }); c.outboxFile = path.join(c.dir, 'outbox.json'); return c; }
async function machine(H) {
  const M = { ls: store(), ss: store(), c: client(H), bags: {}, ev: 0 };
  M.api = { prof: async (u, d) => { if (M.hold) await M.hold(d); if (!M.c.teacher) return { off: true }; const r = await M.c.prof(d); return r.ok || r.conflict ? r : { off: true }; }, accPull: async () => ({ off: true }), accPush: async () => false, bagSave: async (u, b) => ((M.bags[u] = cp(b)), true), bagLoad: async (u) => M.bags[u] || {} };
  M.on = () => { globalThis.localStorage = M.ls; globalThis.sessionStorage = M.ss; globalThis.window = { desktop: { ic3: M.api } }; }; M.on(); M.b = await import(pathToFileURL(path.join(__dirname, '../../src/ui/bag.js')).href + '?may=' + ++nM);
  M.P = (u = 'hs1') => JSON.parse(M.ls.getItem('thl.ic3.profiles') || '{}')[u]; M.set = (f, u = 'hs1') => { const P = JSON.parse(M.ls.getItem('thl.ic3.profiles') || '{}'); f((P[u] = P[u] || { u, xp: 0, st: {}, best: {}, badges: {} })); M.ls.setItem('thl.ic3.profiles', JSON.stringify(P)); };
  M.login = async (u = 'hs1') => { M.on(); M.c.cred = { u, h: accs.find((a) => a.u === u).h }; M.c.tok = null; await M.b.swapTo(u); M.ss.removeItem('thl.lan'); const r = await M.b.pull(u); M.set(() => {}, u); M.ss.setItem('thl.ic3.me', u); M.ss.setItem('thl.ic3.h', 'x'); return r; };
  M.out = async () => { M.on(); const r = await M.b.push(); for (const k of ['thl.ic3.me', 'thl.ic3.h', 'thl.lan']) M.ss.removeItem(k); return r; };
  return M;
}
const pet = (id, kind, name, m) => ({ id, kind, sp: kind, name, col: 0, per: 'x', love: 50, aff: 50, acc: {}, own: 'free', t: m, m, v: 2 });
test('đổi máy: XP, bé miễn phí, bố cục nhà, trang phục, nông trại theo em sang máy khác; máy cũ quay lại vẫn đúng', async () => {
  const H = await host(); try {
    const A = await machine(H), B = await machine(H); assert.equal(await A.login(), 'none');
    A.set((p) => { p.xp = 500; p.pets = [pet('f-1', 'cat', 'Mun', 10)]; p.petTeam = ['f-1']; p.petTeamT = 10; p.petAt = 10; p.home = { items: [{ i: 'a', t: 'bed', x: 1, z: 1, y: 0, r: 0 }], wall: 'mint' }; p.homeAt = 20; }); A.ls.setItem('thl.ic3.looks', JSON.stringify({ hs1: { animal: 'fox' }, hs2: { animal: 'cat' } })); A.ls.setItem('thl.ic3.farm', JSON.stringify({ hs1: { corn: 3 } }));
    assert.ok(await A.out()); assert.equal(await B.login(), 'ok'); const p = B.P(); assert.deepEqual([p.xp, p.pets[0].name, p.home.wall, p.home.items.length], [500, 'Mun', 'mint', 1]);
    assert.deepEqual(JSON.parse(B.ls.getItem('thl.ic3.looks')), { hs1: { animal: 'fox' } }, 'không kéo theo đồ của bạn khác'); assert.equal(JSON.parse(B.ls.getItem('thl.ic3.farm')).hs1.corn, 3);
    await new Promise((r) => setTimeout(r, 5)); B.set((q) => { q.xp = 500; q.home.wall = 'pink'; q.homeAt = 90; q.pets[0].name = 'Mun Mun'; q.pets[0].m = 90; q.petAt = 90; }); B.ls.setItem('thl.ic3.looks', JSON.stringify({ hs1: { animal: 'panda' } })); assert.ok(await B.out()); // chỉ đổi đồ, không thêm XP
    assert.equal(await A.login(), 'ok'); assert.deepEqual([A.P().home.wall, A.P().pets[0].name, A.P().pets.length], ['pink', 'Mun Mun', 1]); assert.equal(JSON.parse(A.ls.getItem('thl.ic3.looks')).hs1.animal, 'panda');
  } finally { H.end(); }
});
test('hai máy mở cùng tài khoản: ghi sau không đè mất của máy ghi trước; không đổi gì thì không gửi', async () => {
  const H = await host(); try {
    const A = await machine(H), B = await machine(H); await A.login(); A.set((p) => { p.xp = 100; }); await A.b.pushLan(); await B.login();
    B.on(); B.set((p) => { p.xp = 180; p.pets = [pet('f-b', 'fox', 'Cáo', 30)]; p.petAt = 30; }); assert.ok(await B.b.pushLan());
    A.on(); A.set((p) => { p.xp = 150; p.pets = [pet('f-a', 'cat', 'Mèo', 20)]; p.petAt = 20; p.arenaWins = [{ name: 'x', n: 3, t: 7 }]; }); assert.ok(await A.b.pushLan()); const r = H.T.profs().get('hs1');
    assert.equal(r.prof.xp, 180); assert.deepEqual(r.prof.pets.map((x) => x.name).sort(), ['Cáo', 'Mèo']); assert.equal(r.prof.arenaWins.length, 1); assert.deepEqual(A.P().pets.length, 2);
    const rev = r.rev; assert.ok(await A.b.pushLan()); assert.equal(H.T.profs().get('hs1').rev, rev); B.on(); assert.ok(await B.b.pushLan()); B.set((p) => { p.xp = 200; }); assert.ok(await B.b.pushLan()); assert.equal(B.P().pets.length, 2);
  } finally { H.end(); }
});
test('máy thầy cô tắt rồi mở lại: phiên cũ hết hạn vẫn gửi được, hồ sơ còn nguyên; tắt hẳn thì em chơi tiếp, có lại thì gửi bù', async () => {
  const H = await host(), A = await machine(H); await A.login(); A.set((p) => { p.xp = 40; }); assert.ok(await A.b.pushLan()); H.end(); A.c.teacher = null; A.set((p) => { p.xp = 70; }); assert.equal(await A.b.pushLan(), false); assert.equal(A.P().xp, 70);
  const H2 = await host(H.dir); try { A.c.teacher = { host: '127.0.0.1', port: H2.port, at: Date.now() }; assert.ok(await A.b.pushLan()); assert.equal(H2.T.profs().get('hs1').prof.xp, 70); } finally { H2.end(); }
});
test('đổi em giữa lúc chờ mạng: không ghi hồ sơ em trước vào máy của em sau', async () => {
  const H = await host(); try { const A = await machine(H); await A.login('hs1'); A.set((p) => { p.xp = 900; }); await A.out(); const B = await machine(H); let go; B.hold = (d) => (d.op === 'pull' && !go ? new Promise((r) => (go = r)) : null); const p = B.login('hs1'); while (!go) await new Promise((r) => setTimeout(r, 2)); await B.b.swapTo('hs2'); go(); await p; assert.ok(!(B.P('hs1') && B.P('hs1').xp)); } finally { H.end(); }
});
test('tủ hồ sơ: cần phiên, chỉ đọc hồ sơ của mình, dữ liệu lạ bị từ chối, tệp hỏng thì dùng bản trước, tài khoản cấp lại không nhận hồ sơ cũ', async () => {
  const H = await host(); try {
    const c = client(H); assert.ok((await c.prof({ op: 'pull' })).auth); c.cred = { u: 'hs1', h: 'h1' }; assert.ok((await c.prof({ op: 'push', base: 0, prof: { xp: 1, u: 'hs2' }, bag: {} })).ok); const d = client(H); d.cred = { u: 'hs2', h: 'h2' }; assert.ok((await d.prof({ op: 'pull' })).none);
    for (const x of [{ op: 'push', base: 0 }, { op: 'push', base: 0, prof: [] }, { op: 'xoa' }]) assert.ok(!(await d.prof(x)).ok);
    const S = new ProfStore(H.dir), r1 = S.get('hs1'); assert.ok(S.api('hs1', { op: 'push', base: r1.rev, bt: r1.t, prof: { xp: 2 } }, 1).ok); fs.writeFileSync(S.file('hs1'), '{"u":"hs1","re'); assert.equal(new ProfStore(H.dir).get('hs1').prof.xp, 1);
    const S2 = new ProfStore(H.dir); assert.ok(S2.api('hs1', { op: 'pull' }, 999).none); assert.ok(S2.api('hs1', { op: 'push', base: 0, prof: { xp: 5 } }, 999).ok); assert.equal(S2.api('hs1', { op: 'pull' }, 999).prof.xp, 5); assert.ok(!S2.api('hs1', { op: 'push', base: 0, prof: { pad: 'x'.repeat(5e5) } }, 1).ok);
  } finally { H.end(); }
});
test('bài chờ gửi của em trước không bị tính cho em sau trên máy dùng chung', async () => {
  const H = await host(); try {
    const c = client(null); c.cred = { u: 'hs1', h: 'h1' }; await c.submit({ name: 'Em Một', class: '7A', testId: 'B1', testTitle: 'Bài 1', mode: 'exam', correct: 5, total: 10 }); await c.submit({ name: 'Em Một', class: '7A', testId: 'B2', testTitle: 'Bài 2', mode: 'exam', correct: 5, total: 10 }); assert.equal(c.outbox.length, 2);
    c.cred = { u: 'hs2', h: 'h2' }; c.tok = null; c.teacher = { host: '127.0.0.1', port: H.port, at: Date.now() }; await c.submit({ name: 'Em Hai', class: '7A', testId: 'B3', mode: 'exam', correct: 1, total: 10 });
    assert.deepEqual(H.T.results.map((r) => r.u + r.testId), ['hs2B3']); assert.equal(c.outbox.length, 2, 'chưa có mã đăng nhập của em Một thì giữ lại');
    fs.writeFileSync(path.join(c.dir, 'login-cache.json'), JSON.stringify({ hs1: { u: 'hs1', h: 'h1' } })); await c.flush(); assert.deepEqual(H.T.results.map((r) => r.u + r.testId), ['hs2B3', 'hs1B1', 'hs1B2']); assert.equal(c.outbox.length, 0); assert.equal(c.cred.u, 'hs2');
    const old = await c.request0('POST', '/api/result', { u: 'hs1', name: 'Em Một', class: '7A', testId: 'B4' }, 4000, c.tok); assert.equal(old.ok, undefined, 'máy bản cũ gửi nhầm: không nhận, máy đó giữ bài lại');
  } finally { H.end(); }
});
test('hồ sơ quá dài gửi lên mạng: bỏ phần phụ, chuỗi luôn đọc lại được', () => {
  const L = Array.from({ length: 1500 }, (_, i) => ({ name: 'Bài kiểm tra số ' + i, score: 800, t: i })), s = fitProf({ xp: 9, passLog: L, home: { items: [], prev: 'x'.repeat(9000) } }); assert.ok(s.length <= 60000); const p = JSON.parse(s); assert.equal(p.xp, 9); assert.equal(p.passLog.at(-1).t, 1499); assert.throws(() => fitProf({ a: 'x'.repeat(70000) }));
});
