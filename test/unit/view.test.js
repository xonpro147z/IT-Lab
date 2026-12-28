import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const V = await import('data:text/javascript;base64,' + (await readFile(new URL('../../src/ic3/world/view.js', import.meta.url))).toString('base64'));
const roll = (s, dy, n) => { for (let i = 0; i < n; i++) s = V.wheel(s, dy); return s; };
test('lăn vào gần: trên cao → thứ ba → thứ nhất; đẩy ra: ngược lại', () => {
  let s = { view: 'top', top: 14, d: 7, acc: 0 }; s = roll(s, -100, 3); assert.equal(s.view, 'top'); s = roll(s, -100, 5); assert.equal(s.view, 'third'); s = roll(s, -100, 14); assert.equal(s.view, 'first'); assert.equal(s.top, 12);
  s = roll(s, 100, 2); assert.equal(s.view, 'third'); s = roll(s, 100, 20); assert.equal(s.view, 'top');
});
test('lăn bình thường ở góc trên cao vẫn chỉ phóng to thu nhỏ', () => { const s = roll({ view: 'top', top: 48, d: 7, acc: 0 }, -100, 10); assert.equal(s.view, 'top'); assert.equal(s.top, 28); });
test('đổi vòng ba góc', () => assert.deepEqual(['top', 'third', 'first'].map(V.nextView), ['third', 'first', 'top']));
test('camera sau lưng: gặp tường thì tiến lại, gốc cây nhỏ và tường ở lầu khác thì không', () => {
  const look = { x: 0, y: 2, z: 0 }, dir = V.dirOf(0, 0.1), flat = () => 0; assert.equal(V.boomLength(look, dir, 7, [], flat), 7);
  const d = V.boomLength(look, dir, 7, [{ x: 0, z: 5, r: 1 }], flat); assert.ok(d > 3.5 && d < 4); assert.equal(V.boomLength(look, dir, 7, [{ x: 0, z: 5, r: 0.5 }], flat), 7);
  assert.equal(V.boomLength(look, dir, 7, [{ x: 0, z: 5, r: 0.3, y0: 4, y1: 8 }], flat), 7); assert.equal(V.boomLength(look, dir, 7, [{ x: 0, z: -5, r: 1 }], flat), 7);
});
test('camera không chui xuống đất', () => { const look = { x: 0, y: 2, z: 0 }, dir = V.dirOf(0, -0.2), d = V.boomLength(look, dir, 12, [], () => 0); assert.ok(look.y + dir[1] * d > 0.2); });
