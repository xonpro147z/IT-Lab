const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { esm } = require('../../help-store'), { ClassLive } = require('../../class-live');
const { hieu, weeks } = esm('hieu-calc.js'), T0 = new Date(2026, 11, 28, 9).getTime(), R = (u, hl, d = 0) => ({ u, name: u, class: '6A', at: T0 + d * 864e5, hl });
test('hiểu bài: đếm đúng lượt, tách bài học khỏi câu gốc, không bịa khi thiếu dữ liệu', () => {
  const z = hieu([]); assert.equal(z.n, 0); assert.deepEqual(z.T.f, [0, 0]);
  const h = hieu([R('a', { q1: { f: 0, a: 2, s: 1, u: ['sai'], t: ['ram', 'ram2'], e: 1 }, q2: { f: 1, u: [], t: [] }, 'BH-email': { f: 1, m: 1, e: 0, u: ['v', 's'], t: [] } })], (id) => (id === 'q1' ? 'Phần cứng' : ''));
  assert.deepEqual([h.T.f, h.T.s, h.T.m, h.T.e, h.T.o], [[1, 2], [1, 1], [1, 1], [1, 2], [1, 1]]); assert.deepEqual(h.qs.map((q) => q.id), ['q1', 'q2']); assert.deepEqual(h.qs[0].A, { 2: 1 }); assert.deepEqual(h.people[0].sign, [], 'một hai lượt thì chưa nêu dấu hiệu'); assert.deepEqual(h.topics, [], 'chủ đề dưới 5 lượt thì chưa xếp');
});
test('dấu hiệu: mỗi loại cần đủ bằng chứng của đúng loại đó', () => {
  const S = (x) => hieu([R('a', Object.fromEntries([1, 2, 3].map((i) => ['q' + i, { u: [], t: [], ...x }])))]).people[0].sign.map((s) => s[0]);
  assert.deepEqual(S({ f: 0, s: 1, u: ['ask', 'sai'] }), ['doc']); assert.deepEqual(S({ f: 0, s: 1, u: ['scene', 'sai'] }), [], 'đã xem hoạt cảnh thì không quy về đọc đề'); assert.deepEqual(S({ f: 0, s: 0, u: ['sai'] }), ['kt']); assert.deepEqual(S({ f: 1, t: ['a', 'b'] }), ['tu']); assert.deepEqual(S({ f: 1, e: 0 }), ['vd']); assert.deepEqual(S({ f: 1, m: 0 }), ['th']); assert.deepEqual(S({ f: 1, e: 1, m: 1 }), []);
});
test('tiến bộ theo tuần: Chủ nhật thuộc tuần cũ, thứ Hai mở tuần mới', () => { const w = weeks([R('a', { q: { f: 0 } }, -1), R('a', { q: { f: 1 } }, 0), R('b', { q: { f: 1 } }, 6), R('b', { q: { u: ['ask'] } }, 6)]); assert.deepEqual(w.map((x) => [x.p, x.n]), [[0, 1], [1, 2]]); });
test('đổi máy: giữ lượt học mới nhất và mức cao nhất của từng bài', () => {
  const s = fs.readFileSync(path.join(__dirname, '../../src/ic3/levels.js'), 'utf8'), i = s.indexOf('export function mergeProf'), f = new Function('mergePets', 'mergeHome', s.slice(i, s.indexOf('\n}', i) + 2).replace('export ', '') + '\nreturn mergeProf')(() => {}, () => {});
  const a = f({ hoc: { ram: { at: 1, top: 4, v: 1 } }, back: { q: { due: 5 } } }, { hoc: { ram: { at: 2, top: 2, v: 1, s: 1 }, io: { at: 1 } }, back: { q: { due: 9 }, z: { due: 1 } } }); assert.equal(a.hoc.ram.s, 1); assert.equal(a.hoc.ram.top, 4); assert.ok(a.hoc.io); assert.equal(a.back.q.due, 9); assert.ok(a.back.z); assert.equal(f({ xp: 1 }, { xp: 2 }).hoc, undefined);
});
test('trình làm bài: đề chính thức và đấu trường không gọi được trợ giúp; kiểm tra chỉ có phần đọc đề', () => {
  const s = fs.readFileSync(path.join(__dirname, '../../src/ic3/ic3.js'), 'utf8'), line = (k) => s.split('\n').find((l) => l.startsWith(k)); const run = (S, HCFG) => new Function('S', 'HCFG', `${line('const canAsk')}\n${line('const helpCfg')}\nreturn [canAsk(), helpCfg()]`)(S, HCFG);
  assert.equal(run({ mode: 'practice', set: { hidden: 1 } }, { exam: 1 })[0], false); assert.equal(run({ mode: 'exam' }, { exam: 0 })[0], false); assert.equal(run({ mode: 'exam' }, {})[0], false); const [ok, c] = run({ mode: 'exam' }, { exam: 1, hint: 1, scene: 1, sim: 1, real: 1, easy: 1 }); assert.equal(ok, true); assert.deepEqual([c.hint, c.scene, c.sim, c.real, c.easy], [0, 0, 0, 0, 1]); assert.equal(run({ mode: 'practice' }, {})[0], true);

});
test('kiểu dáng Byte và phòng thực hành không đè lên lớp có sẵn của ứng dụng', () => { const c = fs.readFileSync(path.join(__dirname, '../../src/ic3/learn/learn.css'), 'utf8').replace(/\/\*[^]*?\*\//g, ''); for (const k of ['dc', 'sm', 'cl', 'fm', 'chip', 'bt', 'dq', 'rm', 'by']) assert.ok(!new RegExp(`(^|[},\\n])\\s*\\.${k}[ ,.{:]`).test(c), '.' + k); });
