const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(W + f + '.js').toString('base64'));
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const full = (G, n, seed, each) => { const S = G.make(n, rnd(seed)); let k = 0; for (; k < 3000 && !G.end(S); k++) { const [i] = G.turn(S), m = G.bot(S, i); assert.ok(m && G.move(S, i, m), 'bạn ảo phải đi được ' + JSON.stringify(m)); if (each) each(S); assert.ok(JSON.stringify(G.pub(S)).length < 760, 'phần chung quá dài'); } assert.ok(G.end(S), 'ván phải kết thúc'); return S; };
test('Cá ngựa: bạn ảo chơi hết ván, không hai ngựa cùng phe một ô, đá ngựa thì về chuồng', async () => {
  const m = await load('tb-ludo'), G = m.default; for (let s = 1; s < 25; s++) full(G, 2 + (s % 3), s * 77, (S) => S.p.forEach((H, i) => { const L = H.filter((p) => p >= 0 && p < m.GOAL); assert.equal(new Set(L).size, L.length); H.forEach((p) => assert.ok(p >= -1 && p <= m.GOAL)); S.p.forEach((K, j) => j > i && K.forEach((b) => b >= 0 && b < 56 && H.forEach((a) => a >= 0 && a < 56 && assert.notEqual(m.cell(S.p.length, i, a), m.cell(S.p.length, j, b))))); }));
  const S = G.make(2, () => 0.3); S.t = 0; S.p = [[3, -1, -1, -1], [33, -1, -1, -1]]; assert.equal(m.cell(2, 1, 33), 5); assert.ok(G.move(S, 0, { a: 'r' })); assert.equal(S.d, 2); assert.equal(S.p[1][0], -1); assert.equal(S.l[1], 'x'); assert.equal(S.t, 1);
  const T = G.make(2, () => 0.99); T.t = 0; assert.ok(G.move(T, 0, { a: 'r' })); assert.equal(T.t, 0, 'được 6 thì gieo tiếp'); assert.equal(G.move(T, 1, { a: 'r' }), false);
});
test('Caro: thắng khi đủ năm quân liền, không đặt đè, bạn ảo chặn bốn quân', async () => {
  const m = await load('tb-caro'), G = m.default; for (let s = 1; s < 12; s++) { const S = full(G, 2, s * 31); if (S.w) { assert.ok(S.w.length >= 5); assert.ok(S.w.every((q) => S.b[q] === S.b[S.w[0]])); } }
  const S = G.make(2, () => 0.1); const a = S.f, b = 1 - a; for (const q of [48, 200, 49, 201, 50, 202]) assert.ok(G.move(S, G.turn(S)[0], { q })); assert.equal(G.move(S, a, { q: 48 }), false); assert.equal(G.move(S, b, { q: 1 }), false); G.move(S, a, { q: 51 }); assert.ok([47, 52].includes(G.bot(S, b).q)); G.move(S, b, { q: 0 }); G.move(S, a, { q: 52 }); assert.deepEqual(S.win, [a]); assert.deepEqual(S.w, [48, 49, 50, 51, 52]);
  assert.equal(m.line('x'.repeat(3) + '.'.repeat(11) + 'xx' + '.'.repeat(209), 0), null);
});
test('Ô ăn quan: tổng số quân luôn là 70, ăn đúng ô sau ô trống, hết dân thì gieo lại', async () => {
  const m = await load('tb-quan'), G = m.default, all = (S) => S.c.reduce((a, b) => a + b, 0) + (S.q[0] + S.q[1]) * m.QV + S.m[0] + S.m[1]; for (let s = 1; s < 30; s++) assert.equal(all(full(G, 2, s * 53, (S) => assert.equal(all(S), 70))), 70);
  const r = m.sow([0, 1, 0, 4, 0, 0, 0, 5, 5, 5, 5, 5], [1, 1], 1, 1); assert.deepEqual(r.st, [['l', 1, 1], ['d', 2], ['l', 3, 4], ['d', 4], ['d', 5], ['d', 6], ['d', 7], ['l', 8, 5], ['d', 9], ['d', 10], ['d', 11], ['d', 0], ['d', 1], ['l', 2, 1], ['d', 3], ['l', 4, 1], ['d', 5]]); assert.equal(r.got, 0);
  const e = m.sow([0, 1, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0], [1, 1], 1, 1); assert.equal(e.got, 0); const f = m.sow([0, 1, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0], [1, 1], 1, 1); assert.equal(f.got, 17); assert.equal(f.c[4], 0); assert.equal(f.q[1], 0); const h = m.sow([0, 1, 0, 0, 7, 2, 0, 0, 0, 0, 0, 0], [1, 1], 1, 1); assert.equal(h.got, 7); assert.equal(h.c[5], 2);
});
const read = (f) => fs.readFileSync(W + f, 'utf8');
test('Tết: chế độ tự bật quanh mùng Một các năm, không đè lên Giáng sinh và 20/11, không phát tiền hay điểm', async () => {
  const s = read('tet.js'), m = s.match(/const MUNG1 = (\{.*?\}), CON/)[1], f = s.match(/export function isTet\(d = new Date\(\)\) (\{.*\})/)[1]; const isTet = new Function('d', `const MUNG1=${m};${f.slice(1, -1)}`);
  for (const [d, v] of [[[2027, 1, 6], true], [[2027, 0, 17], true], [[2027, 0, 16], false], [[2027, 1, 16], true], [[2027, 1, 17], false], [[2026, 11, 25], false], [[2026, 10, 20], false], [[2028, 0, 26], true]]) assert.equal(isTet(new Date(...d)), v, d.join());
  assert.doesNotMatch(s, /addXP|wallet|coin/i); const t = fs.readFileSync(path.join(W, '../teacher.js'), 'utf8'); assert.match(t, /\['tet', /); assert.match(read('seasons.js'), /mode === 'tet'/);
});
test('Các nơi mới: không chat tự do, không mở trang ngoài, không dính tới Coin, dữ liệu phòng chiếu sai thì bỏ', async () => {
  for (const f of ['place.js', 'pl-chua.js', 'pl-vuon.js', 'pl-quan.js', 'pl-soi.js', 'pl-rap.js', 'pl-chieu.js', 'films.js', 'dests.js']) { const s = read(f); assert.doesNotMatch(s, /https?:\/\/(?!www\.w3\.org)|<textarea|getUserMedia|<iframe|addXP|wallet/, f); }
  const s = read('pl-rap.js'), L = (n) => s.match(new RegExp('^(?:export )?const ' + n + ' = .*', 'm'))[0].replace('export ', ''), { okSrc } = await load('xem');
  const g = new Function('FILMS', 'CAPS', 'GENRE', 'okSrc', L('whole') + '\n' + L('okInfo') + '\nreturn okInfo')(Array(6), [4, 8, 12, 16, 24], Array(7), okSrc), V = (o) => Object.assign([2, 1, 16, 0, 1, 1, 12.5, '', 0, 0, 0], o);
  assert.ok(g(V({}))); assert.ok(g(V({ 0: -1, 7: 'ydQw4w9WgXcQ' }))); for (const v of [null, V({ 0: 9 }), V({ 2: 999 }), V({ 0: '<b>' }), V({ 6: NaN }), V({ 0: -1 }), V({ 7: 'ydQw4w9WgXcQ' }), V({ 0: -1, 7: 'vhttp://a.vn/x.mp4' }), V({ 0: -1, 7: 'vhttps://a.vn/x.html' }), [2, 1, 16, 0, 1, 1, 1]]) assert.ok(!g(v), JSON.stringify(v));
});
test('Bàn chơi: người xem không nhận phần riêng và không đi được nước nào; bàn riêng sai mã bị mời ra', () => {
  const s = read('tables.js'); assert.match(s, /!joined \|\| joined\.seat < 0\) return/); assert.match(s, /joined && !joined\.w\) \{ const i = joined\.seat, need/); assert.match(s, /host\.pw && i < 0 && String\(d\.pw\) !== host\.pw/); assert.doesNotMatch(s.match(/function state\(\)[\s\S]*?\n  \}/)[0], /pw: host\.pw/);
});
