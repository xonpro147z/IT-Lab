// Ánh sáng và màu mới (2.12.0): phần toán và cách gắn, chạy không cần card đồ hoạ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world'), src = (f) => fs.readFileSync(path.join(W, f), 'utf8'), L = src('light2.js');
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const PRESETS = new Function(cut(L, 'const PRESETS', '\nexport const DEFAULT_PRESET').replace('export ', '') + ';return PRESETS')(), wbOf = new Function(cut(L, 'const wbOf', '\n') + ';return wbOf')();
// bản JS của đường Neutral trong shader, để kiểm tính chất chứ không kiểm từng chữ
const neutral = (c) => { const x = Math.min(...c), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c = c.map((v) => v - o); const p = Math.max(...c); if (p <= 0.76) return c; const q = 1 - 0.24 ** 2 / (p + 0.24 - 0.76), g = 1 - 1 / (0.15 * (p - q) + 1); return c.map((v) => (v * q) / p).map((v) => v + (q - v) * g); };

test('công tắc riêng, mặc định tắt, máy 2 GB không bao giờ bật; tắt thì không sửa mẩu shader nào', () => {
  assert.match(L, /LIGHT2 = !globalThis\.THL_TINY && !!\(globalThis\.THL_LIGHT2 \?\? pref\(\)\)/); const w = src('world.js'); assert.match(src('settings.js'), /light2: \['Ánh sáng và màu mới'/); assert.ok(!/light2: true/.test(w));
  const at = L.indexOf('if (LIGHT2) {'); for (const m of L.matchAll(/C\.(\w+) (\+?=)/g)) assert.ok(m.index > at, m[0]);
  assert.ok(w.indexOf("from './light2.js'") < w.indexOf("from './map.js'"), 'phải nạp trước khi dựng đảo');
});
test('sáu bộ màu, đủ thông số, chỉ dùng một đường tone mapping', () => {
  assert.deepEqual(Object.keys(PRESETS), ['natural', 'cozy', 'tropical', 'cinematic', 'pastel', 'neutral']); for (const [k, p] of Object.entries(PRESETS)) { for (const f of ['exp', 'con', 'sat', 'vib', 'temp', 'tint', 'hi', 'sh', 'gam', 'tm']) assert.ok(Number.isFinite(p[f]), k + '.' + f); assert.equal(p.tm, 3); }
  const n = PRESETS.neutral; assert.deepEqual([n.exp, n.con, n.sat, n.vib, n.temp, n.tint, n.hi, n.sh, n.gam], [1, 1, 1, 0, 0, 0, 0, 0, 1]);
});
test('cân bằng trắng giữ nguyên độ sáng của màu trắng', () => { for (const [temp, tint] of [[0, 0], [0.5, 0], [-0.5, 0.3], [0.2, -0.4]]) { const [r, g, b] = wbOf({ temp, tint }); assert.ok(Math.abs(r * 0.2126 + g * 0.7152 + b * 0.0722 - 1) < 1e-9); } assert.ok(wbOf({ temp: 0.4, tint: 0 })[0] > wbOf({ temp: 0.4, tint: 0 })[2]); });
test('nén vùng sáng: tăng đều, không vượt 1, áo trắng dưới nắng trưa (1,32) chưa cháy', () => { let p = -1; for (let v = 0; v < 6; v += 0.05) { const o = neutral([v, v, v])[0]; assert.ok(o >= p - 1e-9 && o >= 0 && o <= 1, v); p = o; } assert.ok(neutral([1.32, 1.32, 1.32])[0] < 0.955); assert.ok(L.includes('d * d / (p + d - 0.76)')); });
test('trò chơi nhỏ dùng chung mẩu shader nhưng màu không bị đụng: mọi phần mới đều nằm sau cờ đang vẽ đảo', () => {
  assert.match(L, /if \(uL2\[5\]\.w < 0\.5\) \{ gl_FragColor\.rgb = mix\(gl_FragColor\.rgb, fogColor, smoothstep\(fogNear, fogFar, vFogDepth\)\); \}/); assert.match(L, /if \(uL2\[5\]\.w > 0\.5 && \([^{]+\{ vec3 lw/); assert.match(src('hero.js'), /if \(uL2\[5\]\.w > 0\.5\) \{ vec3 lw/); assert.match(src('avatar.js'), /uL2\[5\]\.w \* uL2\[3\]\.a/);
  assert.match(L, /K\[23\] = 1; try \{ draw\(\); \} finally \{ K\[23\] = 0; \}/); assert.match(src('mg-mix.js'), /toneMapping = THREE\.NoToneMapping/);
});
test('không thêm đèn thật và không thêm lượt vẽ toàn màn hình', () => { assert.ok(!/PointLight|SpotLight|WebGLRenderTarget/.test(L)); const p = src('post.js'); assert.equal((p.match(/pass\(/g) || []).length, 4); });
