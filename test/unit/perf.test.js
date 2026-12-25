import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { LEVELS, rangeOf, createGov } = await import('data:text/javascript;base64,' + (await readFile(new URL('../../src/ic3/world/perf.js', import.meta.url))).toString('base64'));

// máy giả: mỗi mức tốn cost[lv] ms, màn hình 60 Hz (đồng bộ dọc: 16,7 hoặc 33,3 ms)
const run = (gov, cost, sec) => { let t = 0, changes = 0; while (t < sec * 1000) { const ms = Math.max(1, Math.ceil(cost(gov.level) / 16.7 - 0.02)) * 16.7; t += ms; if (gov.tick(ms) !== null) changes++; } return changes; };
const heavy = (base) => (lv) => base * [1.5, 1.2, 1, 0.8, 0.6, 0.45, 0.35, 0.27, 0.2][lv];

test('chọn "Đẹp" mà máy không kịp thì vẫn tự hạ tới khi đủ 60 hình/giây', () => {
  for (const base of [18, 25, 35, 60]) for (const pref of ['high', 'auto', 'low']) {
    const [start, best] = rangeOf(pref, false, false), g = createGov({ start, best }); run(g, heavy(base), 20);
    assert.ok(heavy(base)(g.level) <= 16.7, `${pref} ${base} ms: mức ${g.level}`);
  }
});
test('không nhấp nháy: ở lâu thì số lần đổi mức rất ít', () => { const g = createGov({ start: 1, best: 0 }); assert.ok(run(g, heavy(25), 600) <= 9); });
test('máy khoẻ được nâng tới trần, không vượt trần', () => { const [s, b] = rangeOf('auto', false, false), g = createGov({ start: s, best: b }); run(g, () => 5, 120); assert.equal(g.level, b); });
test('màn hình 30 Hz: hạ hết cũng không nhanh hơn → trả lại hình đẹp và thôi chỉnh', () => { const g = createGov({ start: 1, best: 0 }); run(g, () => 33, 30); assert.ok(g.locked); assert.equal(g.level, 1); });
test('bỏ qua khung giật lẻ khi vừa mở lại cửa sổ', () => { const g = createGov({ start: 1, best: 0 }); for (let i = 0; i < 50; i++) g.tick(900); assert.equal(g.level, 1); });
test('màn 144 Hz không bị coi là hụt', () => { const g = createGov({ start: 2, best: 1 }); for (let i = 0; i < 3000; i++) g.tick(6.9); assert.ok(g.level <= 2); });
test('mức sau không bao giờ nặng hơn mức trước', () => { for (let i = 1; i < LEVELS.length; i++) for (const k of ['pr', 'post', 'det', 'far', 'npc']) assert.ok(LEVELS[i][k] <= LEVELS[i - 1][k], k + i); });
test('đang xoay camera hay đang đi thì không nâng mức, đứng yên mới nâng', () => { const g = createGov({ start: 3, best: 1 }); for (let i = 0; i < 2000; i++) g.tick(16.7, true); assert.equal(g.level, 3); for (let i = 0; i < 60; i++) g.tick(16.7); assert.equal(g.level, 2); });
