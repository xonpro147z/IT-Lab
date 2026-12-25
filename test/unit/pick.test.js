// Chia đề: đều chủ đề, đủ dạng, tránh câu vừa gặp, đáp án đúng rải đều các ô
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const mod = async (p) => import('data:text/javascript;base64,' + (await readFile(new URL('../../src/ic3/' + p, import.meta.url))).toString('base64'));
const box = new Map(); globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
const { pickQs, mixOptions, poolFrom, noteSeen, quota } = await mod('pick.js');
const L1 = (await mod('bank-l1.js')).default, L2 = (await mod('bank-l2.js')).default;
const count = (L, f) => L.reduce((o, q) => ({ ...o, [f(q)]: (o[f(q)] || 0) + 1 }), {});

test('thi thử 45 câu: mỗi chủ đề 6–7 câu, đủ 6 dạng, không trùng câu, không có hai câu liền cùng chủ đề', () => {
  for (const B of [L1, L2]) for (let i = 0; i < 20; i++) {
    const Q = pickQs(B, 45), d = count(Q, (q) => q.d);
    assert.equal(Q.length, 45); assert.equal(new Set(Q.map((q) => q.id)).size, 45);
    assert.equal(Object.keys(d).length, 7); assert.ok(Object.values(d).every((n) => n === 6 || n === 7), JSON.stringify(d));
    assert.equal(new Set(Q.map((q) => q.t)).size, 6); assert.ok(Q.every((q, j) => !j || q.d !== Q[j - 1].d));
  }
});
test('lượt sau ưu tiên câu chưa gặp, và câu từng sai quay lại sớm', () => {
  const D = L1.filter((q) => q.d === 3), a = pickQs(D, 6, { who: 'em' }); noteSeen('em', a);
  const b = pickQs(D, 6, { who: 'em' }); assert.equal(b.filter((q) => a.includes(q)).length, 0);
  let n = 0; for (let i = 0; i < 40; i++) if (pickQs(D, 3, { who: 'khac', wrong: { [D[0].id]: 2 } }).includes(D[0])) n++; assert.ok(n >= 30, 'chỉ ' + n);
});
test('nhóm thiếu câu thì chủ đề khác bù', () => { assert.deepEqual(quota([2, 10, 10], 12).sort((x, y) => x - y), [2, 5, 5]); assert.equal(quota([1, 1], 9).length, 2); });
test('câu trong trò chơi: đáp án đúng giữ nguyên nội dung và rải đều 4 ô', () => {
  const P = poolFrom([...L1, ...L2]), right = new Map(P.map((q) => [q.q, q.o[q.a]])), at = [0, 0, 0, 0];
  assert.ok(P.length > 250); assert.equal(new Set(P.map((q) => q.k)).size, 5);
  for (let i = 0; i < 20; i++) for (const q of mixOptions(P)) { assert.equal(q.o[q.a], right.get(q.q)); assert.equal(new Set(q.o).size, q.o.length); if (q.o.length === 4) at[q.a]++; }
  const s = at.reduce((x, y) => x + y); assert.ok(at.every((n) => n / s > 0.22 && n / s < 0.28), at.join());
});
test('ván 10 câu không bị câu Đúng/Sai lấn át, không lặp câu gốc', () => {
  const P = poolFrom(L1); let yn = 0; for (let i = 0; i < 50; i++) { const Q = pickQs(P, 10); yn += Q.filter((q) => q.k === 'yn').length; assert.equal(new Set(Q.map((q) => q.id)).size, 10); }
  assert.ok(yn / 500 < 0.4, yn);
});
test('câu 5 phương án mà đáp án đúng ở ô thứ 5 vẫn giữ đúng đáp án', () => { const [q] = poolFrom([{ id: 'x', t: 'one', q: '?', o: ['a', 'b', 'c', 'd', 'e'], a: 4 }]); assert.equal(q.o.length, 4); assert.equal(q.o[q.a], 'e'); });
test('đề của thầy cô không có chủ đề, câu hỏng: không văng lỗi', () => { assert.equal(poolFrom([null, { t: 'one', q: 'x' }, { t: 'match', L: ['a'] }, { t: 'hot' }]).length, 0); assert.equal(pickQs([], 10).length, 0); assert.equal(pickQs([{ t: 'one' }, { t: 'one' }], 5).length, 2); });
test('ngân hàng: mã không trùng, đáp án hợp lệ', () => {
  const all = [...L1, ...L2]; assert.equal(new Set(all.map((q) => q.id)).size, all.length);
  for (const q of all) { if (q.t === 'one') assert.ok(q.o[q.a], q.id); if (q.t === 'multi') assert.ok(q.a.length === q.n && q.a.every((i) => q.o[i]), q.id); if (q.t === 'yesno') assert.equal(q.s.length, q.a.length, q.id); if (q.t === 'match') assert.ok(q.a.length === q.L.length && q.a.every((i) => q.R[i]), q.id); }
});
