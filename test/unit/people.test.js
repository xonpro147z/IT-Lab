const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
// chỉ lấy phần hàm thuần (trước createPeople), bỏ import giao diện
const src = fs.readFileSync(path.join(__dirname, '../../src/ic3/world/people.js'), 'utf8').split('export function createPeople')[0].replace(/^import .*$/gm, '');
const load = () => import('data:text/javascript,' + encodeURIComponent(src));
test('chỗ đứng: không ai trùng chỗ, đứng ngang hàng với người dẫn', async () => {
  const { slotPos, MAX_HOLD } = await load(), f = 0.7, seen = new Set();
  for (let i = 1; i < MAX_HOLD; i++) { const [x, z] = slotPos(5, 9, f, i); assert.ok(Math.abs((x - 5) * Math.sin(f) + (z - 9) * Math.cos(f)) < 1e-9); seen.add(x.toFixed(3)); }
  assert.equal(seen.size, MAX_HOLD - 1);
});
test('tay nắm: hai bạn cạnh nhau luôn đưa tay về phía nhau', async () => {
  const { holdPose } = await load(), bits = (i, n) => +holdPose(i, n).slice(4) || 0;
  assert.equal(holdPose(0, 0), 'idle'); assert.equal(holdPose(0, 1), 'hold2'); assert.equal(holdPose(1, 1), 'hold1'); assert.equal(holdPose(0, 2), 'hold3');
  for (let n = 1; n <= 5; n++) for (let i = 1; i <= n; i++) { const inner = i <= 2 ? 0 : i - 2, right = i % 2; assert.ok(bits(i, n) & (right ? 1 : 2)); assert.ok(bits(inner, n) & (right ? 2 : 1)); }
});
test('ném tuyết: bóng tới đúng đích', async () => {
  const { throwVel } = await load(), [vx, vy, vz] = throwVel(6, -1, 8, 0.8, 14), t = 0.8;
  assert.ok(Math.abs(vx * t - 6) < 1e-9 && Math.abs(vy * t - 7 * t * t + 1) < 1e-9 && Math.abs(vz * t - 8) < 1e-9);
});
