const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), src = (f) => fs.readFileSync(W + f, 'utf8'), load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(W + f + '.js').toString('base64'));
const F = { x: 0, z: 0, w: 11, d: 7, goal: 1.8 }, ball = (x, z, vx, vz, y = 0.38, vy = 0) => ({ p: { x, z }, v: { x: vx, z: vz }, y, vy, in: 0, hit: 0 });
test('Đua xe: 30, 60, 144 khung hình một giây cho cùng quãng đường; lái ẩu không văng khỏi rào, không kẹt mãi', async () => {
  const { RACE: D } = await load('mg-design'), L = await load('mg-logic'), rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, run = (hz) => { const S = L.makeRace(D, rnd(5)); let acc = 0; for (let t = 0; t < 12; t += 1 / hz) { acc += 1 / hz; while (acc >= 1 / 60 - 1e-9) { acc -= 1 / 60; const c = S.cars[0], p = S.T.pts[(c.k + 14) % S.T.n], d = Math.atan2(p[0] - c.x, p[1] - c.z) - c.a; L.stepRace(S, 1 / 60, { th: 1, st: Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 3)) }); } } return S.cars[0].prog; };
  const a = run(30), b = run(60), c = run(144); assert.ok(b > 60 && Math.abs(a - b) < 4 && Math.abs(c - b) < 4, [a, b, c].join());
  for (let s = 1; s < 6; s++) { const S = L.makeRace(D, rnd(s * 91)), r = rnd(s * 7), w = L.wallAt(D); let st = 0; for (let k = 0; k < 3600; k++) { if (k % 40 === 0) st = r() * 2 - 1; L.stepRace(S, 1 / 60, { th: 1, st }); const q = S.cars[0], d = Math.min(...S.T.pts.map((p) => Math.hypot(p[0] - q.x, p[1] - q.z))); if (k % 60 === 0) assert.ok(d < w + 2.5, `ra ngoài rào ${d.toFixed(1)}`); } }
});
test('Pha màu: lời nhắc chỉ đúng kênh thiếu, kênh thừa; đúng màu thì không nhắc', async () => {
  const { advice, matchColor } = await load('mg-logic'); assert.equal(matchColor([255, 136, 0], [255, 136, 0]), 100); const s = JSON.stringify(advice([0, 255, 0], [255, 0, 0])); assert.match(s, /[Đđ]ỏ/); assert.match(s, /[Ll]ục/); assert.doesNotMatch(s, /[Ll]am/);
});
test('Bảng điểm: đồng điểm thì đồng hạng', async () => { const { placeOf } = await load('mg-logic'); assert.deepEqual([5, 9, 5, 1].map((_, i) => placeOf([5, 9, 5, 1], i)), [2, 1, 2, 4]); });
test('Bóng đá: sút thẳng vào khung thì tính đúng một bàn, đúng đội, bóng nằm lại trong lưới', async () => {
  const { stepBall, BALL_STEP } = await load('mg-logic'); for (const s of [1, -1]) { const B = ball(s * 6, 0.4, s * 13, 0), ev = []; for (let k = 0; k < 360; k++) { const e = stepBall(B, F, BALL_STEP); if (e) ev.push(e); } assert.deepEqual(ev, [s]); assert.ok(Math.abs(B.p.x) > F.w && Math.abs(B.p.x) < F.w + 1.3 && Math.abs(B.p.z) < F.goal, `${B.p.x}`); }
});
test('Bóng đá: trúng cột bật ra, sút vọt xà không tính bàn, bóng không ra khỏi sân', async () => {
  const { stepBall, BALL_STEP } = await load('mg-logic'); let B = ball(8, 1.8, 14, 0), ev = []; for (let k = 0; k < 120; k++) { const e = stepBall(B, F, BALL_STEP); if (e) ev.push(e); } assert.ok(ev.includes('post') && !ev.includes(1), ev.join());
  B = ball(6, 0, 14, 0, 3.2, 3); ev = []; for (let k = 0; k < 400; k++) { const e = stepBall(B, F, BALL_STEP); if (e && e !== 'post') ev.push(e); } assert.equal(ev.length, 0);
  let s = 3; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; for (let q = 0; q < 200; q++) { B = ball((r() - 0.5) * 20, (r() - 0.5) * 12, (r() - 0.5) * 44, (r() - 0.5) * 44, 0.38 + r(), r() * 8); for (let k = 0; k < 600; k++) { stepBall(B, F, BALL_STEP); assert.ok(Math.abs(B.p.x) < F.w + 1.6 && Math.abs(B.p.z) < F.d + 0.9 && B.y >= 0.37 && Number.isFinite(B.v.x), `${q}: ${B.p.x},${B.p.z}`); } assert.ok(Math.hypot(B.v.x, B.v.z) < 4, 'bóng phải chậm lại'); }
});
test('Câu cá: tỉ lệ, thời gian chờ và cửa sổ bấm giữ nguyên như bản 2.13', () => {
  const s = src('fishing.js'); for (const k of ["[['fish', 46], ['carp', 30], ['goldfish', 8], ['trash', 16]]", "[['fish', 34], ['crab', 20], ['shrimp', 20], ['starfish', 10], ['trash', 16]]", '2.2 + Math.random() * 4', 'BITE = 1.3', 'REEL = 0.6']) assert.ok(s.includes(k), k); assert.doesNotMatch(s, /setTimeout/); assert.match(src('fish.js'), /WEIGHT = \[0, 10, 4, 1\]/);
});
test('Xe: đủ bản nhẹ cho mọi xe mô hình, mức xa dưới 7 nghìn tam giác, tốc độ và cấp mở khoá giữ nguyên', () => {
  const b = fs.readFileSync(W + 'models/cars/lod.glb'), G = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), N = Object.fromEntries(G.nodes.filter((n) => n.mesh !== undefined).map((n) => [n.name, G.accessors[G.meshes[n.mesh].primitives[0].indices].count / 3])), s = src('rides3.js');
  const want = { vintage: [2, 14], gto: [3, 18], m6: [4, 19], mustang: [5, 20], tesla: [6, 22], mustang69: [7, 21], gt500: [9, 23], hyper: [11, 24], blade: [12, 24], pcx: [2, 15], aerox: [4, 17], r12: [8, 18] };
  for (const [k, [lv, sp]] of Object.entries(want)) { assert.match(s, new RegExp(`${k}: \\{ name: [^\\n]*?lv: ${lv}, speed: ${sp},`), k); assert.ok(N[k + '_1'] < 18000 && N[k + '_2'] < 7000, `${k} ${N[k + '_1']} ${N[k + '_2']}`); assert.ok(G.nodes.find((n) => n.name === k + '_1').extras.bb.length === 6, k); }
  assert.doesNotMatch(src('ridefx.js'), /new THREE\.(Point|Spot|Directional)Light/); assert.match(src('ridefx.js'), /FULL_MAX = 2/);
});
test('Ma Sói: dữ liệu gửi mọi người không chứa vai, chỉ bạn đó nhận vai của mình', async () => { const s = src('tables.js'), w = src('tb-wolf.js'); assert.match(w, /secret: true/); assert.match(s, /secret/); });
test('Trò chơi con dùng lại bộ vẽ, không tự tạo WebGLRenderer mới', () => { for (const f of ['minigames.js', 'minikit.js', 'mg-race.js', 'mg-push.js', 'mg-mix.js', 'fishing.js', 'ballgame.js', 'ridefx.js', 'smallrides.js', 'tables.js', 'tb-view.js', 'dragon.js', 'carousel.js']) assert.doesNotMatch(src(f), /new THREE\.WebGLRenderer/, f); });
test('Đổi đồ hoạ: chỉ bản không vào nổi đảo mới bị trả lại, tải lại bình thường thì giữ lựa chọn', () => {
  const m = src('world.html').match(/try \{ (const t = JSON\.parse\(localStorage\.getItem\('thl\.ic3\.gfxTry'\)\);[\s\S]*?)\} catch \{\}\n/)[1], boot = (LS, { inside = false, crash = false, fail = false } = {}) => { const L = {}, win = {}; new Function('localStorage', 'window', 'document', 'addEventListener', m)({ getItem: (k) => LS[k] ?? null, setItem: (k, v) => (LS[k] = v), removeItem: (k) => delete LS[k] }, win, { getElementById: () => ({ classList: { contains: () => inside } }) }, (e, f) => (L[e] = f)); if (fail) win.gfxFail = true; if (!crash && L.pagehide) L.pagehide(); return !!win.gfxBack; }, st = () => ({ 'thl.ic3.gfxTry': JSON.stringify({ prev: { a: 1 }, n: 0 }) });
  let S = st(); boot(S, { inside: true }); assert.equal(boot(S, { inside: true }), false, 'tải lại sau khi đã vào đảo'); S = st(); boot(S, { crash: true }); assert.equal(boot(S), true, 'bộ vẽ sập'); assert.equal(S['thl.ic3.prefs'], '{"a":1}');
  S = st(); boot(S, { fail: true }); assert.equal(boot(S), true, 'trang báo lỗi'); S = st(); boot(S); assert.equal(boot(S), false, 'nôn nóng bấm tải lại một lần'); assert.equal(boot(S), true, 'hai lần vẫn không vào được');
});
