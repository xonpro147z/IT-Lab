const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), src = fs.readFileSync(W + 'lowfx.js', 'utf8'); let n = 0;
async function run(ram, cpu, quality) {
  Object.defineProperty(globalThis, 'navigator', { value: { deviceMemory: ram, hardwareConcurrency: cpu }, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => (quality === undefined ? null : JSON.stringify({ quality })) }, configurable: true });
  const m = await import('data:text/javascript,' + encodeURIComponent(src + '//' + n++)); assert.equal(globalThis.THL_LOW, m.LOW); assert.equal(globalThis.THL_TINY, m.TINY); return [m.LOW, m.TINY];
}
test('chọn mức máy theo RAM, nhân CPU và ý em chọn', async () => {
  assert.deepEqual(await run(8, 8), [false, false]); assert.deepEqual(await run(4, 8), [true, false]); assert.deepEqual(await run(8, 2), [true, true]);
  assert.deepEqual(await run(2, 2, 'high'), [false, false]); assert.deepEqual(await run(16, 16, 'low'), [true, false]); assert.deepEqual(await run(4, 8, 'low'), [true, true]); assert.deepEqual(await run(undefined, undefined), [false, false]);
});
test('world.js nạp lowfx.js trước mọi tệp khác', () => assert.match(fs.readFileSync(W + 'world.js', 'utf8').match(/^import .*$/m)[0], /lowfx\.js/));
