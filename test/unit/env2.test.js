const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), read = (f) => { const b = fs.readFileSync(W + 'models/environment/' + f + '.glb'); return [JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), b.length]; };
const parts = (G) => { const P = {}; for (const n of G.nodes) { const m = /^(.+)_(\d)$/.exec(n.name); if (m && n.mesh !== undefined) (P[m[1]] ||= [])[+m[2]] = G.meshes[n.mesh].primitives[0]; } return P; };
const src = fs.readFileSync(W + 'env2.js', 'utf8'), [T, tb] = read('trees'), [D, pb] = read('props'), trees = parts(T), props = parts(D), tri = (G, p) => G.accessors[p.indices].count / 3;
test('Cây: đủ loài, đủ biến thể, mức sau nhẹ hơn, có khối đổ bóng gọn', () => {
  const SP = eval('(' + src.match(/const SP = (\{[^}]+\})/)[1] + ')');
  for (const k in SP) for (let v = 0; v < SP[k]; v++) { const p = trees[k + v]; assert.ok(p && p.length === 5, k + v); const n = p.map((x) => tri(T, x)); assert.ok(n[0] > n[1] && n[1] > n[2] && n[2] > n[3], k + v + n); assert.ok(n[2] <= 540 && n[3] <= 170 && n[4] <= 380, k + v + n); }
});
test('Đạo cụ: ba mức, mức 0 không quá 5.500 tam giác', () => { for (const k in props) { const n = props[k].map((x) => tri(D, x)); assert.ok(n.length === 3 && n[0] >= n[1] && n[1] >= n[2] && n[0] <= 5500, k + n); } });
test('Mọi mô hình có pháp tuyến và màu đỉnh; tổng tệp dưới 12 MB', () => { for (const [G, P] of [[T, trees], [D, props]]) for (const k in P) for (const p of P[k]) for (const a of ['NORMAL', 'COLOR_0']) assert.ok(a in p.attributes, k); assert.ok(tb + pb < 12e6); });
test('Tên đạo cụ và cây env2.js gọi tới đều có trong GLB', () => { const have = { ...trees, ...props }; for (const n of ['hoa0', 'hoa1', 'hoa2', 'hoa3', 'bui0', 'bui1', 'bui2', 'bui3', 'khomho0', 'khomho1', 'cum0', 'cum1']) assert.ok(have[n], n); for (const m of src.slice(src.indexOf('const RUN')).matchAll(/put\('([a-z_0-9]+)'/g)) assert.ok(have[m[1]], m[1]); for (const n of eval(src.match(/const RUN = (\[[^\]]+\])/)[1])) assert.ok(have[n], n); });
test('Máy 2 GB không tải môi trường mới; mặc định tắt', () => { const k = fs.readFileSync(W + 'envkit.js', 'utf8'); assert.match(k, /ENV2 = !globalThis\.THL_TINY &&/); assert.match(k, /catch \{ return false; \}/); });
