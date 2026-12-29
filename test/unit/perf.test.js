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
test('dò xong là đứng yên: chơi 10 phút không đổi mức thêm lần nào', () => { const g = createGov({ start: 1 }); run(g, heavy(35), 20); assert.ok(g.settled); assert.equal(run(g, heavy(35), 600), 0); });
test('đang chơi mà tụt hẳn thì mới hạ, mỗi lần một bậc, cách nhau ít nhất 20 giây', () => { const g = createGov({ start: 1 }); run(g, () => 12, 30); assert.equal(run(g, () => 30, 5), 1); assert.ok(run(g, () => 30, 15) === 0); });
test('máy khoẻ: đứng yên cả buổi, báo dư sức để lần sau thử đẹp hơn', () => { const g = createGov({ start: 2, best: 1 }); assert.equal(run(g, () => 5, 120), 0); assert.ok(g.settled && g.easy); });
test('màn hình 30 Hz: hạ hết cũng không nhanh hơn → trả lại hình đẹp và thôi chỉnh', () => { const g = createGov({ start: 1, best: 0 }); run(g, () => 33, 30); assert.ok(g.locked); assert.equal(g.level, 1); });
test('bỏ qua khung giật lẻ khi vừa mở lại cửa sổ', () => { const g = createGov({ start: 1, best: 0 }); for (let i = 0; i < 50; i++) g.tick(900); assert.equal(g.level, 1); });
test('màn 144 Hz không bị coi là hụt', () => { const g = createGov({ start: 2, best: 1 }); for (let i = 0; i < 3000; i++) g.tick(6.9); assert.ok(g.level <= 2); });
test('mức sau không bao giờ nặng hơn mức trước', () => { for (let i = 1; i < LEVELS.length; i++) for (const k of ['pr', 'post', 'det', 'far', 'npc']) assert.ok(LEVELS[i][k] <= LEVELS[i - 1][k], k + i); });
test('máy khoẻ luôn bắt đầu nét, máy yếu giữ mức nhẹ như cũ', () => {
  assert.equal(LEVELS[rangeOf('low', false, false)[0]].pr, 1); assert.equal(LEVELS[rangeOf('auto', false, false)[0]].pr, 1.5);
  assert.deepEqual(rangeOf('low', true, true), [6, 5]); assert.deepEqual(rangeOf('low', true, false), [5, 5]); assert.deepEqual(rangeOf('auto', true, false), [5, 4]); assert.deepEqual(rangeOf('auto', true, true), [6, 4]);
});
const { touchPr, createPace, floorOf } = await import('data:text/javascript;base64,' + (await readFile(new URL('../../src/ic3/world/perf.js', import.meta.url))).toString('base64'));
test('máy tính bảng, điện thoại chọn Đẹp: không kịp thì hạ tới khi mượt, khựng lẻ vì dịch shader không bị coi là yếu', () => {
  const [start, best] = rangeOf('high', false, false, true), g = createGov({ start, best }); run(g, (l) => [0, 0, 90, 60, 40, 24, 16, 14, 12][l], 60); assert.ok(g.level >= 5, 'iPad từng kẹt ở 11 hình/giây'); assert.equal(g.locked, false);
  const h = createGov({ start: 2, best: 2 }); for (let i = 0; i < 1200; i++) h.tick(i % 40 === 5 ? 200 : 16.7); assert.equal(h.level, 2);
  assert.equal(rangeOf('high', false, false)[1], 0, 'máy tính giữ như cũ');
});
test('độ nét màn cảm ứng: nét hơn mức gốc nhưng không quá 2 triệu điểm ảnh', () => {
  for (const [w, h, d] of [[1180, 820, 2], [1366, 1024, 2], [390, 844, 3], [360, 740, 3]]) for (const L of LEVELS) { const p = touchPr(L.pr, w, h, d); assert.ok(p >= Math.min(L.pr, Math.sqrt(2e6 / (w * h))) - 1e-9 && p <= d && p * p * w * h <= 2e6 + 1, `${w}x${h} ${L.pr} ${p}`); }
  assert.ok(touchPr(LEVELS[3].pr, 1180, 820, 2) > 1.3);
});
test('mọi loại màn hình 60 tới 240 Hz: máy khoẻ thì hình đẹp đứng yên, cả khi chơi lẫn khi đứng yên', () => {
  for (const hz of [60, 75, 85, 90, 100, 120, 144, 165, 240]) for (const slow of [false, true]) {
    const g = createGov({ start: 1, best: 0 }), pace = createPace(); let drew = 0;
    for (let i = 1; i < hz * 90; i++) { const ms = pace(i * 1000 / hz + Math.sin(i * 7.3) * 0.4, slow); if (ms === null) continue; if (drew++) g.tick(ms); assert.equal(g.level, 1, `${hz} Hz ${slow ? 'đứng yên' : 'chơi'}`); }
    const fps = drew / 90; assert.ok(slow ? fps >= 27 && fps <= 45 : fps >= 58 && fps <= 101, `${hz} Hz ${slow}: ${fps}`);
  }
});
test('màn 144 Hz mà máy chậm: không bỏ thêm khung, và vẫn nhận ra để hạ mức', () => {
  const g = createGov({ start: 1, worst: floorOf('high', false) }), pace = createPace(); let t = 0, drew = 0; for (let i = 0; i < 200; i++) pace((t += 6.94), false);
  for (let i = 0; i < 600; i++) { const ms = pace((t += 30), false); if (ms !== null) { drew++; g.tick(ms); } } assert.ok(drew > 590); assert.ok(g.level > 1 || g.locked);
});
test('chọn Đẹp: máy chậm cỡ nào cũng không bị hạ tới mờ hay mất bóng, và có báo là chậm', () => {
  for (const base of [35, 60, 120]) { const g = createGov({ start: 1, worst: floorOf('high', false) }); run(g, heavy(base), 90); const L = LEVELS[g.level]; assert.ok(L.pr >= 1 && L.sh > 0 && L.far === 1 && L.post > 0, `${base}: ${g.level}`); }
  const s = createGov({ start: 1, worst: 3 }); run(s, heavy(60), 60); assert.ok(s.slow); assert.ok(LEVELS[floorOf('high', true)].sh > 0); assert.equal(floorOf('auto', false), LEVELS.length - 1);
});
