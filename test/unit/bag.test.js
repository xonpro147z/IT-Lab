// Túi dữ liệu học sinh: đổi người trên máy chung không lẫn kết quả; hai máy cùng học thì gộp, không mất bên nào
const { test } = require('node:test'); const assert = require('assert'); const os = require('os'), fs = require('fs'), path = require('path');
const { Accounts } = require('../../accounts.js');
const LS = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const S = JSON.stringify, prog = (o) => S(Object.fromEntries(Object.entries(o).map(([a, x]) => [a, { b1: { score: x, max: 10 } }])));
const io = () => { const d = {}; return { d, save: async (u, b) => ((d[u] = S(b)), true), load: async (u) => (d[u] ? JSON.parse(d[u]) : {}) }; };
let M; test.before(async () => { M = await import('../../src/ui/bag.js'); });
test('đổi người: mỗi em một bộ kết quả, quay lại vẫn còn', async () => {
  const ls = LS(), D = io(), B = M.makeBag(ls);
  await B.swap('a', D); ls.setItem('thl.progress', prog({ word: 5 })); ls.setItem('thl.simfs', '{"x":1}'); ls.setItem('thl.ic3.farm', S({ a: { h: 1 }, b: { h: 9 } }));
  await B.swap('b', D); assert.strictEqual(ls.getItem('thl.progress'), null); assert.strictEqual(ls.getItem('thl.simfs'), null); ls.setItem('thl.progress', prog({ excel: 7 }));
  await B.swap('a', D); assert.strictEqual(ls.getItem('thl.progress'), prog({ word: 5 })); assert.strictEqual(ls.getItem('thl.simfs'), '{"x":1}'); assert.strictEqual(JSON.parse(ls.getItem('thl.ic3.farm')).b.h, 9);
});
test('không cất được (đĩa đầy) thì không xoá dữ liệu bạn trước', async () => {
  const ls = LS({ 'thl.owner': 'a', 'thl.progress': prog({ word: 5 }) }); await assert.rejects(M.makeBag(ls).swap('b', { save: async () => false, load: async () => ({}) }));
  assert.strictEqual(ls.getItem('thl.progress'), prog({ word: 5 })); assert.strictEqual(ls.getItem('thl.owner'), 'a');
});
test('máy cũ chưa chia theo em: một tài khoản thì giữ cho em đó, nhiều tài khoản thì cất riêng', async () => {
  const one = LS({ 'thl.progress': prog({ word: 5 }), 'thl.ic3.profiles': S({ a: { u: 'a' } }) }); await M.makeBag(one).swap('a', io()); assert.ok(one.getItem('thl.progress'));
  const two = LS({ 'thl.progress': prog({ word: 5 }), 'thl.ic3.profiles': S({ a: { u: 'a' }, b: { u: 'b' } }) }), D = io(); await M.makeBag(two).swap('a', D); assert.strictEqual(two.getItem('thl.progress'), null); assert.ok(D.d._truoc);
});
test('học ở hai máy: gộp kết quả; Nông trại lấy bản mới hơn', () => {
  let t = 100; const now = () => t, A = LS(), H = LS(), a = M.makeBag(A, now), h = M.makeBag(H, now);
  A.setItem('thl.progress', prog({ word: 9, excel: 3 })); A.setItem('thl.office.time', S({ w1: 50 })); A.setItem('thl.ic3.farm', S({ u: { c: 5 } })); const bagA = a.collect('u'); t = 200;
  H.setItem('thl.progress', prog({ word: 4, excel: 8, ppt: 2 })); H.setItem('thl.office.time', S({ w1: 70 })); H.setItem('thl.ic3.farm', S({ u: { c: 1 } })); h.collect('u');
  h.apply('u', bagA); const p = JSON.parse(H.getItem('thl.progress')); assert.deepStrictEqual([p.word.b1.score, p.excel.b1.score, p.ppt.b1.score], [9, 8, 2]);
  assert.strictEqual(JSON.parse(H.getItem('thl.office.time')).w1, 50); assert.strictEqual(JSON.parse(H.getItem('thl.ic3.farm')).u.c, 1);
  a.apply('u', h.collect('u')); assert.deepStrictEqual(JSON.parse(A.getItem('thl.progress')), p); assert.strictEqual(JSON.parse(A.getItem('thl.ic3.farm')).u.c, 1); assert.strictEqual(h.apply('u', a.collect('u')), 0);
});
test('túi quá nặng: bỏ khoá nặng, giữ khoá nhẹ; khoá lạ từ mạng bị bỏ qua', () => {
  const ls = LS({ 'thl.space': 'x'.repeat(200000), 'thl.net': '{"done":{}}' }), b = M.makeBag(ls); assert.deepStrictEqual(Object.keys(b.trim(b.collect('u'))), ['thl.net']);
  b.apply('u', { 'thl.ic3.profiles': [9e15, '{}'], 'thl.net': 'hỏng' }); assert.strictEqual(ls.getItem('thl.ic3.profiles'), null);
});
test('accounts: đăng nhập qua máy GV vẫn chờ phiên mạng để tải; lưu túi vào tệp; gửi không kèm túi thì không xoá túi cũ', async () => {
  const db = { 'prog/main/a': { p: '{"xp":7}', d: '{"thl.net":[1,"{}"]}' } };
  class Fb { constructor() { this.uid = 'x'; } async signIn() {} async get(p) { return db[p] || null; } async put(p, v) { db[p] = v; } async patch(p, v) { db[p] = { ...db[p], ...v }; } }
  const A = new Accounts(fs.mkdtempSync(path.join(os.tmpdir(), 'bg')), { cloudConf: { get: () => ({ k: 1 }) }, Fb });
  A.sessP = new Promise((ok) => setTimeout(() => { A.sess = 'a'; ok(); }, 50)); const r = await A.profPull('a'); assert.strictEqual(r.prof.xp, 7); assert.ok(r.bag['thl.net']);
  await A.profPush('a', 'h', { xp: 8 }, null); assert.ok(db['prog/main/a'].d); assert.ok((await A.profPull('b')).off);
  assert.ok(A.bagSave('../../x', { k: [1, 'v'] })); assert.deepStrictEqual(A.bagLoad('../../x'), { k: [1, 'v'] }); assert.ok(fs.readdirSync(path.join(A.dir, 'bags')).every((f) => f.endsWith('.json')));
});
