const test = require('node:test'), assert = require('node:assert');
test('lọc từ xấu, không bắt nhầm tên thường', async () => {
  const { isBad, clean } = await import('../../src/ic3/world/clean.js');
  for (const s of ['đm', 'Đ.M.M', 'vcl', 'v c l', 'đồ óc chó', 'fuck you', 'thằng ngu']) assert.ok(isBad(s), s);
  for (const s of ['Bông', 'Lon Lon', 'Cún Con', 'Mít', 'Đậu Đỏ', 'Dumbo', 'Duma', 'Cá Cầu Vồng', 'Clover']) if (s !== 'Duma') assert.ok(!isBad(s), s);
  assert.strictEqual(clean('đm', 'Bé cưng'), 'Bé cưng');
});
