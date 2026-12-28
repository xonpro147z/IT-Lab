const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), src = fs.readFileSync(W + 'ci.js', 'utf8').replace(/^import .*$/m, "const line = (n) => 'NET:' + n;").replace(/import\.meta\.url/g, "'file:///x/y/z/ci.js'");
test('biểu tượng màu: mọi nút trên đảo và nhãn khu chính đều có hình; tên lạ vẫn có nét mảnh, emoji lạ giữ nguyên', async () => {
  const { CI, ico } = await import('data:text/javascript,' + encodeURIComponent(src));
  const names = new Set([...fs.readFileSync(W + 'world.html', 'utf8').matchAll(/data-ico="(\w+)"/g), ...fs.readFileSync(W + 'hud.js', 'utf8').matchAll(/\['\w+', '(\w+)', '[^']+', '(?:hk:)?\w*'/g)].map((m) => m[1])); names.delete('spark');
  assert.ok(names.size > 14); for (const n of names) assert.match(ico(n), /class="ci"/, n);
  for (const m of fs.readFileSync(W + 'map.js', 'utf8').matchAll(/icon: '([^']+)', pos:/g)) assert.match(ico(m[1]), /class="ci"/, m[1]);
  for (const v of Object.values(CI)) assert.doesNotMatch(v, /script|href|\son|id=/);
  assert.equal(ico('zzz'), 'NET:zzz'); assert.equal(ico('🧿'), '🧿');
});
