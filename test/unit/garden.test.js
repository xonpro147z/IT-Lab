// Vườn hoa: tưới thì lớn nhanh, đất khô lớn 35%; giai đoạn mới trồng → đang lớn → nở.
// Đấu trường: chọn chủ đề – nhóm nội dung, khối lớp của học sinh, gợi ý.
const { test } = require('node:test'); const assert = require('assert');
test('hoa lớn theo tưới nước', async () => {
  const { grow, stageOf, FLOWERS, WET_MS } = await import('../../src/ic3/world/garden-grow.js');
  const T = FLOWERS.daisy.time * 1000, t0 = 1e12;
  const wetP = { f: 'daisy', g: 0, lt: t0, wu: t0 + WET_MS }, dryP = { f: 'daisy', g: 0, lt: t0, wu: 0 };
  assert.strictEqual(grow(wetP, t0 + T), 1); assert.strictEqual(stageOf(grow(wetP, t0 + T)), 2);
  assert.ok(Math.abs(grow(dryP, t0 + T) - 0.35) < 1e-9); assert.strictEqual(stageOf(grow(dryP, t0 + T)), 1);
  assert.strictEqual(stageOf(grow(dryP, t0 + 1000)), 0);
  const part = { f: 'daisy', g: 0, lt: t0, wu: t0 + T / 2 }; // nửa thời gian ẩm, nửa khô
  assert.ok(Math.abs(grow(part, t0 + T) - (0.5 + 0.5 * 0.35)) < 1e-9);
  assert.strictEqual(grow({ f: 'daisy', g: 0.5, lt: t0, wu: t0 - 5 }, t0), 0.5); // tưới cũ không làm lùi
});
test('chọn chủ đề Đấu trường', async () => {
  const { buildSources, suggest, gradeOf } = await import('../../src/ic3/world/topicpick.js');
  assert.deepStrictEqual(['7A1', '7.1', 'Lớp 8B', '', 'ABC'].map(gradeOf), [7, 7, 8, 0, 0]);
  const pool = (qs) => (qs || []).map((q) => ({ q: q.q, o: q.o, a: q.a })).filter((q) => q.o);
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ id: 'x' + i, q: 'q' + i, o: ['a', 'b'], a: 0 }));
  const S = buildSources([{ id: 'a', title: 'Bài 3: Lắp ráp máy tính', subject: 'tin6', qs: mk(5) }, { id: 'b', title: 'Kiểm tra Excel', subject: 'tin7', topic: 'E', qs: mk(6), updated: 9 }, { id: 'c', title: 'Ít câu', qs: mk(2) }], pool, { class: '7A1', wrong: {} });
  const by = Object.fromEntries(S.map((s) => [s.id, s]));
  assert.strictEqual(by['set:a'].grp, 'pc'); assert.strictEqual(by['set:b'].grp, 'office'); assert.ok(!by['set:c']); // < 4 câu thì bỏ
  assert.deepStrictEqual(by['set:b'].g, [7]);
  const sg = suggest(S, 7, []); assert.ok(sg.length <= 4 && sg[0].s.id === 'set:b'); // đề thầy cô giao đúng khối lên đầu
  assert.ok(!S.some((s) => s.id === 'wrong')); // chưa có câu sai → không có thẻ ôn câu sai
});
