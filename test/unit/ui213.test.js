const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), src = (f) => fs.readFileSync(W + f, 'utf8');
const load = (f, stub = '') => import('data:text/javascript,' + encodeURIComponent(stub + src(f).replace(/^import .*$/gm, '')));
const ICO = 'const ico = (n) => `<i>${n}</i>`;';
test('mức đồ hoạ: khớp ngược đúng tên, máy yếu dùng "auto", tự chọn theo máy, tập lẻ là tuỳ chỉnh', async () => {
  const S = await load('settings.js');
  for (const weak of [false, true]) for (const k of Object.keys(S.PRESETS)) assert.equal(S.matchPreset({ ...S.valuesOf(k, weak) }, weak), k, k);
  assert.equal(S.valuesOf('smooth', true).quality, 'auto'); assert.equal(S.matchPreset({}), 'default'); assert.equal(S.matchPreset({ water2: true }), 'custom');
  assert.deepEqual([S.autoFor(true, true), S.autoFor(true, false), S.autoFor(false, false)], ['tiny', 'smooth', 'balanced']);
  for (const [, , v] of Object.values(S.PRESETS)) for (const f of S.FLAGS) assert.equal(typeof v[f], 'boolean'); // không mức nào bỏ sót công tắc
});
test('bản đồ: ghim quan trọng thắng, ghim bắt buộc luôn hiện, bạn đứng gần gộp thành một', async () => {
  const M = await load('mapui.js', ICO), p = (x, pri, must) => ({ x, y: 0, r: 19, w: 60, pri, must });
  const a = M.declutter([p(0, 10), p(10, 50), p(300, 1)]); assert.deepEqual(a.map((q) => q.pin), [false, true, true]);
  assert.ok(M.declutter([p(0, 50), p(5, 1, true)])[1].pin);
  const G = M.cluster([{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 200, y: 0 }]); assert.deepEqual(G.map((g) => g.list.length), [2, 1]);
});
test('HUD: theo dõi việc em ghim, không thì việc gần xong nhất; phím chữ chỉ hiện khi bật phím tắt nhanh', async () => {
  const H = await load('hud.js', ICO), L = [{ id: 'a', have: 1, need: 4 }, { id: 'b', have: 3, need: 4 }, { id: 'c', have: 4, need: 4, done: true }];
  assert.equal(H.trackOf(L).id, 'b'); assert.equal(H.trackOf(L, 'a').id, 'a'); assert.equal(H.trackOf(L, 'c').id, 'b'); assert.equal(H.trackOf([]), null);
  assert.equal(H.keyOf('hk:O', false), ''); assert.equal(H.keyOf('hk:O', true), 'O'); assert.equal(H.keyOf('M'), 'M');
});
test('ảnh biểu tượng khớp danh sách tên; phím đi lại không bị chặn khi bộ gõ đang ghép chữ ngoài ô nhập', () => {
  const n = /const CLAY = '([^']+)'/.exec(src('ci.js'))[1].split(' ').length, b = fs.readFileSync(path.join(W, '../../ui/icons.webp')); assert.equal(b.toString('latin1', 8, 12), 'WEBP');
  const i = b.indexOf('VP8X'), dim = i > 0 ? [1 + b.readUIntLE(i + 12, 3), 1 + b.readUIntLE(i + 15, 3)] : null; if (dim) assert.deepEqual(dim, [1120, Math.ceil(n / 10) * 112]);
  assert.match(src('world.js'), /e\.isComposing && typing\(e\)/);
});
test('Đang online của giáo viên: tìm không dấu, lọc trạng thái, em chưa vào', async () => {
  const O = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(W, '../teacher-online.js'), 'utf8'))), t = 1e6;
  const L = [{ name: 'Trần Ánh', class: '7A2', at: t, ip: '1' }, { name: 'Lê Đức', class: '7A1', at: t - 5e4, ip: '2' }, { name: 'Võ Bình', class: '7A1', at: t, ip: '3', activity: 'Đang làm: Đề 1 – câu 2/9' }];
  assert.deepEqual(L.map((s) => O.stateOf(s, t)), ['on', 'lost', 'work']);
  assert.deepEqual(O.pickOnline(L, {}, t).map((s) => s.name), ['Võ Bình', 'Lê Đức', 'Trần Ánh']); assert.equal(O.pickOnline(L, { q: 'duc' }, t).length, 1); assert.equal(O.pickOnline(L, { st: 'work' }, t)[0].name, 'Võ Bình');
  assert.deepEqual(O.absent([{ name: 'LÊ ĐỨC', class: '7A1' }, { name: 'Bùi An', class: '7A1' }], L, '7A1').map((a) => a.name), ['Bùi An']);
});
