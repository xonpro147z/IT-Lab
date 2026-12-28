const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const load = () => import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../../src/ic3/world/phone.js')).toString('base64'));
test('Bảng tin: bài lạ từ máy khác bị loại', async () => {
  const { okPost, CAPTIONS } = await load(); assert.ok(okPost(['my34hfpm', 0, 5, 1, 0])); assert.ok(CAPTIONS.length >= 12);
  for (const p of [null, 'x', ['<img>', 0, 0, 1, 0], ['my34hfpm', '<b>', 0, 1, 0], ['my34hfpm', 999, 0, 1, 0], ['my34hfpm', 0, 9, 1, 0], ['my34hfpm', 0, 0, 'x', 0], ['my34hfpm', 0, 0, 1, -1]]) assert.ok(!okPost(p), JSON.stringify(p));
});
test('Biết bạn đang ở đâu', async () => {
  const { whereIs } = await load(), Z = { farm: { name: 'Nông trại', pos: [60, 4] }, games: { name: 'Nhà trò chơi', pos: [-31, 11] } }, G = { chess: { name: 'Cờ vua' } };
  assert.equal(whereIs({ x: 58, z: 0 }, Z, G).z, 'farm'); assert.equal(whereIs({ x: 0, z: 0, tb: { g: 'chess' } }, Z, G).z, 'games'); assert.equal(whereIs({ x: 0, z: 90 }, Z, G).z, '');
});
