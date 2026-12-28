const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../src/ic3/world/carousel.js'), 'utf8').split('export function createCarousel')[0].replace(/^import .*$/gm, '');
test('đu quay: xếp ghế gần nhau, không trùng, đầy thì báo hết chỗ', async () => {
  const { freeSeat, SEATS } = await import('data:text/javascript,' + encodeURIComponent(src));
  assert.equal(freeSeat(new Set(), 4), 4); assert.equal(freeSeat(new Set([4]), 4), 5); // cùng băng ghế trước
  assert.ok([2, 3, 6, 7].includes(freeSeat(new Set([4, 5]), 4)));
  const t = new Set(); for (let i = 0; i < SEATS; i++) { const s = freeSeat(t, 9); assert.ok(s >= 0 && !t.has(s)); t.add(s); } assert.equal(freeSeat(t, 9), -1);
  assert.ok(freeSeat(new Set(), NaN) >= 0);
});
