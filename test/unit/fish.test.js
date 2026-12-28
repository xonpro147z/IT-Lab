const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const load = () => import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(__dirname, '../../src/ic3/world/fish.js'), 'utf8')));
test('câu cá: đúng vùng nước, cỡ trong khoảng của loài, loài định sẵn được giữ', async () => {
  const { FISH, rollFish } = await load(); const seen = new Set();
  for (let i = 0; i < 6000; i++) for (const w of ['pond', 'sea']) { const r = rollFish(w), F = FISH[r.id]; assert.equal(F.w, w); assert.ok(r.cm >= F.s[0] && r.cm <= F.s[1]); seen.add(r.id); }
  assert.equal(seen.size, Object.keys(FISH).length); assert.equal(rollFish('pond', 'vang').id, 'vang');
  assert.ok(rollFish('sea', null, () => 0.999999).id); assert.ok(rollFish('sea', null, () => 0).id);
});
test('sổ cá: loài mới, kỷ lục, sổ hỏng vẫn chạy', async () => {
  const { logFish, countFish } = await load(); let r = logFish(undefined, { id: 'thu', cm: 50 }); assert.ok(r.isNew && !r.best);
  r = logFish(r.book, { id: 'thu', cm: 60 }); assert.ok(!r.isNew && r.best); r = logFish(r.book, { id: 'thu', cm: 40 }); assert.ok(!r.best); assert.deepEqual(r.book.thu, [3, 60]);
  assert.equal(countFish({ thu: [1, 2], xyz: [1, 1] }), 1); assert.ok(logFish({ thu: 5 }, { id: 'thu', cm: 9 }).isNew);
});
test('mọi loài đều vẽ được hình', async () => { const { FISH, fishSVG } = await load(); for (const k in FISH) for (const h of [false, true]) { const s = fishSVG(k, h); assert.ok(!/undefined|NaN/.test(s), k); } });
