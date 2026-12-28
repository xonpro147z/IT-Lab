// Nước, trời, thời tiết mới (2.11.0): phần tính toán chạy được không cần card đồ hoạ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world'), src = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const pull = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b)); // cắt hàm thuần ra khỏi tệp có three.js

test('khoảng cách tới bờ đúng như đo tay, mảng nhỏ (phao, cọc) không tính là bờ', () => {
  const s = src('ocean2.js'), edt = new Function(pull(s, 'export function edt', '// bỏ các mảng nhỏ').replace('export ', '') + 'return edt')(), big = new Function(pull(s, 'export function bigOnly', 'export function bakeMaps').replace('export ', '') + 'return bigOnly')();
  const n = 48, m = new Uint8Array(n * n), P = []; for (let y = 5; y < 13; y++) for (let x = 4; x < 12; x++) { m[y * n + x] = 1; P.push([x, y]); } m[30 * n + 40] = 1;
  const b = big(m, n, 10); assert.equal(b[30 * n + 40], 0); assert.equal(b.reduce((a, v) => a + v, 0), 64);
  const D = edt(b, n); for (let y = 0; y < n; y += 3) for (let x = 0; x < n; x += 3) assert.ok(Math.abs(D[y * n + x] - Math.min(...P.map(([a, c]) => Math.hypot(a - x, c - y)))) < 1e-3, `${x},${y}`);
});
test('bảng màu trời: đủ 24 giờ, giờ tăng dần, đủ cột, đêm vẫn đủ sáng', () => {
  const s = src('sky2.js'), K = eval(s.slice(s.indexOf('const K = [') + 10, s.indexOf('].map((r) =>') + 1)); assert.equal(K[0][0], 0); assert.ok(K.at(-1)[0] < 24);
  K.forEach((r, i) => { assert.equal(r.length, 15); r.slice(1, 12).forEach((c) => assert.match(c, /^#[0-9a-f]{6}$/i)); if (i) assert.ok(r[0] > K[i - 1][0]); assert.ok(r[13] >= 0.5); });
});
test('nước mới và trời mới là hai công tắc riêng, mặc định tắt, máy 2 GB không tải', () => {
  const s = src('sea2.js'); assert.match(s, /wantW = !globalThis\.THL_TINY && .*water2/); assert.match(s, /wantS = !globalThis\.THL_TINY && .*sky2/); assert.match(s, /if \(wantW \|\| wantS\) try/);
  const w = src('world.js'); assert.match(src('settings.js'), /water2: \['Biển và nước mới'/); assert.match(src('settings.js'), /sky2: \['Bầu trời, thời tiết mới'/); assert.ok(!/water2: true|sky2: true/.test(w));
});
test('mọi mô hình mã nguồn gọi tới đều có trong sea.glb', () => {
  const b = fs.readFileSync(path.join(W, 'models/sea/sea.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), have = new Set(j.nodes.map((n) => n.name)); for (const n of ['dolphin', 'whale', 'turtle', 'gull', 'crab', 'koi', 'weed', 'castle', 'bucket', 'rescue', 'sign', 'surf0', 'surf1', 'drift', 'shell', 'conch', 'star0', 'star1', 'lounge0', 'lounge1', 'towel0', 'towel1', ...[0, 1, 2, 3, 4].map((i) => 'fish' + i), ...[0, 1, 2, 3, 4, 5].flatMap((i) => ['coral' + i, 'cloud' + i, 'cloud' + i + 'L']), ...[0, 1, 2].map((i) => 'rock' + i), ...[0, 1, 2, 3].map((i) => 'umb' + i)]) assert.ok(have.has(n), n);
});
test('chiều cao bơi, vùng bơi và tỉ lệ câu cá không đổi; biển không gửi gì qua mạng', () => {
  assert.match(src('world.js'), /const SWIM_Y = -1\.05/); assert.match(src('map.js'), /W\.swim = \{ a: Math\.PI, da: 0\.6, r0: ISLAND_R - 3, r1: ISLAND_R \+ 16 \}/); for (const f of ['sea2.js', 'ocean2.js', 'sky2.js', 'sealife2.js']) assert.ok(!/desktop|fetch\(|worldSync|social/.test(src(f)), f);
});
test('giáo viên chọn bầu trời: máy học sinh đọc được qua HTTP thật; chưa chọn thì không khoá', async () => {
  const { TeacherServer } = require('../../lan.js'), http = require('http'), os = require('os'), T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'sky')), () => {}), srv = http.createServer((q, r) => T.handle(q, r)); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const get = async () => (await fetch(`http://127.0.0.1:${srv.address().port}/api/cfg`)).json();
  try { assert.equal((await get()).sky, null); T.cfg.sky = { time: 'sunset', weather: 'rain' }; assert.deepEqual((await get()).sky, { time: 'sunset', weather: 'rain' }); } finally { srv.close(); srv.closeAllConnections(); }
});
