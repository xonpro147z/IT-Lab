const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../src/ic3/world/board.js'), 'utf8').split('export function createBoard3D')[0].replace(/^import .*$/gm, '');
const load = () => import('data:text/javascript,' + encodeURIComponent(src));
test('cờ thám hiểm: đi, trượt, không vượt đích', async () => {
  const { walk, JUMP, LAST } = await load(); assert.deepEqual(walk(0, 3), [3, 3]); assert.deepEqual(walk(1, 3), [4, 9]); assert.deepEqual(walk(26, 2), [28, 21]); assert.deepEqual(walk(29, 6), [LAST, LAST]); assert.deepEqual(walk(5, 0), [5, 5]);
  for (const b of Object.values(JUMP)) assert.ok(!JUMP[b] && b > 0 && b < LAST); // không trượt dây chuyền
});
test('các ô không đè lên nhau', async () => { const { cellAt, LAST } = await load(); const p = Array.from({ length: LAST + 1 }, (_, i) => cellAt(i)); for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) > 1.6); });
