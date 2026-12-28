const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../../src/ic3/world/', f + '.js')).toString('base64'));
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

test('Đua xe: đường không tự chạm, linh kiện không nằm trên đường', async () => {
  const { RACE: D } = await load('mg-design'), { makeTrack } = await load('mg-logic'), T = makeTrack(D.track); assert.ok(T.len > 250 && T.len < 450);
  for (let i = 0; i < T.n; i++) for (let j = i + 40; j < T.n; j++) { if (i + T.n - j < 40) continue; assert.ok(Math.hypot(T.pts[i][0] - T.pts[j][0], T.pts[i][1] - T.pts[j][1]) > D.width + 3, `${i}-${j}`); }
  for (const [k, x, z, s] of D.props) { const d = Math.min(...T.pts.map((p) => Math.hypot(p[0] - x, p[1] - z))); assert.ok(d > D.width / 2 + 3, `${k} ${x},${z}: ${d.toFixed(1)}`); }
});
test('Đua xe: đủ vòng mới về đích, đứng yên hay cắt ngang không được tính', async () => {
  const { RACE: D } = await load('mg-design'), L = await load('mg-logic');
  for (let s = 1; s <= 8; s++) { const S = L.makeRace(D, seeded(s)); S.cars[0].fin = 0; let used = 0;
    while (S.place.filter((i) => i).length < 3) { L.stepRace(S, 1 / 60, { th: 0, st: 0 }); used += S.ev.filter((e) => e[0] === 'use').length; assert.ok(S.t < 240, 'bạn ảo phải về đích'); assert.ok(S.cars.every((c) => Number.isFinite(c.x + c.z + c.v))); }
    assert.ok(S.t > 50, `quá nhanh: ${S.t}`); assert.equal(S.cars[0].fin, 0); assert.ok(used > 3); assert.equal(L.ranking(S)[3].i, 0); }
  const S = L.makeRace(D, seeded(3)); S.cars[0].a += Math.PI; for (let k = 0; k < 3600; k++) L.stepRace(S, 1 / 60, { th: 1, st: 0 }); assert.equal(S.cars[0].fin, 0, 'chạy ngược không về đích');
});
test('Đua xe: người lái khá thắng được, đi chậm thì thua', async () => {
  const { RACE: D } = await load('mg-design'), L = await load('mg-logic'), run = (s, th) => { const S = L.makeRace(D, seeded(s)); while (!S.cars[0].fin && S.t < 300) { const c = S.cars[0], p = S.T.pts[(c.k + 14) % S.T.n], d = Math.atan2(p[0] - c.x, p[1] - c.z) - c.a; L.stepRace(S, 1 / 60, { th, st: Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 2.5)), use: !!c.item }); } return [S.place.indexOf(0), S.cars[0].fin]; };
  let win = 0, lose = 0; for (let s = 1; s <= 10; s++) { win += run(s, 1)[0] === 0; lose += run(s, 0.7)[0] !== 0; } assert.ok(win >= 6, 'thắng ' + win); assert.ok(lose >= 8, 'thua ' + lose);
});
test('Phao Lăn: hiệp nào cũng kết thúc, bạn ảo không tự lao xuống nước hàng loạt', async () => {
  const { PUSH: D } = await load('mg-design'), L = await load('mg-logic'); let t = 0, n = 0, self = 0;
  for (let s = 1; s <= 30; s++) { const S = L.makePush(D, seeded(s)); for (let r = 0; r < 3; r++) { while (!S.over) { L.stepPush(S, 1 / 60, { x: 0, z: 0, dash: false }); assert.ok(S.t < D.roundSeconds + 9); } t += S.t; n++; self += S.P.filter((p) => !p.up && p.by < 0).length; if (r < 2) L.nextRound(S); } assert.ok(S.score.reduce((a, b) => a + b) >= 6); }
  assert.ok(t / n > 6, 'trung bình ' + t / n); assert.ok(self < 25, 'tự rơi ' + self);
});
test('Pha màu: chấm điểm, mã màu và sao', async () => {
  const { MIX: D } = await load('mg-design'), L = await load('mg-logic');
  assert.equal(L.matchColor([255, 0, 0], [255, 0, 0]), 100); assert.equal(L.matchColor([0, 0, 0], [255, 255, 255]), 0); assert.ok(L.matchColor([0, 0, 0], [255, 0, 0]) < D.pass); assert.equal(L.hex([255, 136, 51]), '#FF8833'); assert.equal(L.starsOf(90, D.stars), 2);
  for (const [c] of D.rounds) assert.ok(c.every((v) => v % 17 === 0 && v <= 255));
});
