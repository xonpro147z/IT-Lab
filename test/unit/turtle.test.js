const test = require('node:test'), assert = require('node:assert');
test('Rùa Đồng: mốc tấm mai và giai đoạn', async () => {
  const { platesOf, plateNeed, PLATES, stageOf, STAGES } = await import('../../src/ic3/world/turtle.js');
  assert.deepEqual([0, 9, 10, 20, 21, 989, 990, 99999].map(platesOf), [0, 0, 1, 1, 2, 35, 36, 36]);
  for (let n = 1; n <= PLATES; n++) { assert.equal(platesOf(plateNeed(n)), n); assert.equal(platesOf(plateNeed(n) - 1), n - 1); }
  assert.deepEqual([0, 5, 6, 16, 28, 35, 36].map(stageOf), [0, 0, 1, 2, 3, 3, 4]); assert.equal(STAGES[4][0], PLATES);
});
