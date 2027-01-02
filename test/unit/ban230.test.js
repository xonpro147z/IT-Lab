// Bản 2.30: tiếng riêng cho bàn chơi.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), read = (f) => fs.readFileSync(W + f, 'utf8'), load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(W + f).toString('base64'));
test('Mọi tiếng bàn chơi được gọi đều có thật, và không tiếng nào làm ra mà bỏ quên', async () => {
  const { banFx, BAN_KIND, BAN_CAP } = await load('audio-ban.js'), have = new Set(Object.keys(banFx({ ctx: () => null }))), used = new Set();
  for (const f of ['tb3-ty.js', 'tb3-bai.js', 'tb3-quan.js', 'tb3d.js', 'tb-ngoi.js', 'tables.js', 'pl-quan.js']) for (const m of read(f).matchAll(/'(b[A-Z][a-zA-Z0-9]*)'/g)) used.add(m[1]);
  assert.deepEqual([...used].filter((n) => !have.has(n)), []); assert.deepEqual([...have].filter((n) => !used.has(n)), []); for (const n of [...Object.keys(BAN_KIND), ...Object.keys(BAN_CAP)]) assert.ok(have.has(n), n);
});
test('Vòng quay: nấc kêu thưa dần, nấc cuối trùng lúc vòng dừng, khớp hoạt ảnh trong CSS', async () => {
  const { wheelTicks } = await load('audio-ban.js'), L = wheelTicks(); assert.ok(L.length > 15 && L.length < 60, L.length); for (let i = 1; i < L.length; i++) assert.ok(L[i] - L[i - 1] >= 0.03); assert.ok(L.at(-1) <= 2.2 && L.at(-1) > 1.6); assert.ok(L.at(-1) - L.at(-2) > L[1] - L[0]); assert.match(read('place.css'), /twQuay 2\.2s cubic-bezier\(\.12, \.7, \.12, 1\)/);
});
test('Mỗi trò trên bàn có nhạc nền riêng, có thật trong danh sách bài', () => { const m = read('audio-music.js'), L = [...read('pl-quan.js').match(/const NHAC = \{[^}]*\}/)[0].matchAll(/(\w+): '(ban_\w+)'/g)]; assert.deepEqual(L.map((x) => x[1]).sort(), ['cards', 'caro', 'chess', 'ludo', 'quan', 'tycoon']); for (const [, , t] of L) assert.ok(m.includes(`  ${t}: { name:`), t); });
