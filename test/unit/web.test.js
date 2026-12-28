// Máy chủ web của lớp (web.js) và lớp nền tảng trình duyệt (src/web/ipc.js)
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), crypto = require('crypto');
const { TeacherServer } = require('../../lan'), { Accounts } = require('../../accounts'), { WebServer, ok404 } = require('../../web');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex'), hm = (k, m) => crypto.createHmac('sha256', k).update(m).digest('hex');
async function boot(port, opt) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'web-')), t = new TeacherServer(dir, () => {}); t.acc = new Accounts(dir, { cloudConf: { get: () => null } }); t.acc.save({ school: 'S', list: ['an', 'binh'].map((n, i) => ({ u: 'hs' + (i + 1), name: n, cls: '6A', pw: '123456' })) }); const w = new WebServer(t, { ver: '9', ...opt }); await w.start(port); return { t, w, dir, end: () => { w.stop(); clearTimeout(t.ta); } }; }
const rq = (w, p, { m = 'GET', b, h = {} } = {}) => new Promise((ok, no) => { const r = http.request({ host: '127.0.0.1', port: w.port, path: p, method: m, agent: false, headers: { ...(m === 'POST' ? { origin: `http://127.0.0.1:${w.port}` } : {}), host: `127.0.0.1:${w.port}`, ...h } }, (s) => { const L = []; s.on('data', (c) => L.push(c)); s.on('end', () => { const t = Buffer.concat(L); let j = null; try { j = JSON.parse(t); } catch {} ok({ s: s.statusCode, h: s.headers, t, j }); }); }); r.on('error', no); if (b) r.write(typeof b === 'string' ? b : JSON.stringify(b)); r.end(); });
const login = async (w, u, pw, n) => { n = n || (await rq(w, '/web/nonce')).j.n; return { n, ...(await rq(w, '/web/login', { m: 'POST', b: { u, n, p: hm(sha(`thl-acc:${u}:${pw}`), n + '|' + u) } })).j }; };

test('web: chỉ phục vụ tệp của app học sinh, không lộ tệp trên máy thầy cô', async () => {
  for (const f of ['src/login.html', 'src/ic3/world/world.js', 'src/ic3/ic3.html']) assert.ok(ok404(f), f);
  for (const f of ['package.json', 'main.js', 'cloud.json', '.env', 'src/../cloud.json', 'src/.env', 'src/ic3/teacher.js', 'src/ic3/teacher.html', 'src/ic3/teacher-studio.js', 'src/ic3/learn/help-seed.js', 'src/ic3/world/studio.html', 'src/x.pem']) assert.ok(!ok404(f), f);
  const { w, end } = await boot(3401); try {
    for (const p of ['/cloud.json', '/src/..%2fcloud.json', '/src/%2e%2e/package.json', '/package.json', '/api/login', '/web/t/rpc', '/src/ic3/teacher.html', '/media/../teacher.json']) { const r = await rq(w, p); assert.ok(r.s === 404 || r.s === 405, `${p} → ${r.s}`); }
    assert.equal((await rq(w, '/src/login.html')).s, 200); assert.equal((await rq(w, '/')).h.location, '/src/login.html');
  } finally { end(); }
});
test('web: chặn tên máy lạ (DNS rebinding) và lệnh từ trang khác', async () => {
  const { w, end } = await boot(3411); try {
    assert.equal((await rq(w, '/', { h: { host: 'evil.example.com' } })).s, 403); assert.equal((await rq(w, '/web/login', { m: 'POST', b: {}, h: { origin: 'http://evil.example.com' } })).s, 403); assert.equal((await rq(w, '/web/login', { m: 'POST', b: {}, h: { origin: 'null' } })).s, 403);
    w.c.hosts = ['lop.example.vn']; assert.equal((await rq(w, '/', { h: { host: 'lop.example.vn' } })).s, 302);
  } finally { end(); }
});
test('web: đăng nhập không gửi mật khẩu, chữ kí dùng một lần, thử nhiều lần thì bị chặn', async () => {
  const { w, end } = await boot(3421); try {
    const a = await login(w, 'hs1', '123456'); assert.ok(a.ok && a.tok); assert.equal((await rq(w, '/web/me', { h: { 'x-thl-tok': a.tok } })).j.u, 'hs1'); assert.equal((await login(w, 'hs1', '123456', a.n)).ok, false, 'dùng lại chữ kí'); assert.equal((await login(w, 'hs1', 'sai')).msg, (await login(w, 'khongco', 'x')).msg, 'không nói tên nào có thật');
    let last; for (let i = 0; i < 14; i++) last = await login(w, 'hs1', 'sai'); assert.match(last.msg, /Chờ một phút/); assert.ok((await login(w, 'hs2', '123456')).ok, 'bạn khác không bị vạ lây'); w.proxy = true; const n9 = (await rq(w, '/web/nonce')).j.n; assert.ok((await rq(w, '/web/login', { m: 'POST', h: { 'x-forwarded-for': '10.0.0.9' }, b: { u: 'hs1', n: n9, p: hm(sha('thl-acc:hs1:123456'), n9 + '|hs1') } })).j.ok, 'phá tên của bạn từ máy khác không khoá được bạn'); w.proxy = false;
    for (const b of ['null', '[]', '{"u":{}}', '{"u":1,"n":{},"p":[]}', '{']) assert.ok((await rq(w, '/web/login', { m: 'POST', b })).s < 500, b);
    await rq(w, '/web/logout', { m: 'POST', b: {}, h: { 'x-thl-tok': a.tok } }); assert.equal((await rq(w, '/web/me', { h: { 'x-thl-tok': a.tok } })).s, 401);
  } finally { end(); }
});
test('web: khoá phòng chỉ chặn em mới', async () => { const { w, end } = await boot(3431); try { assert.ok((await login(w, 'hs1', '123456')).ok); w.set({ lock: true }); assert.ok((await login(w, 'hs1', '123456')).ok); assert.match((await login(w, 'hs2', '123456')).msg, /khoá phòng/); } finally { end(); } });
test('web: cổng bận thì lùi sang cổng kế, tệp không đổi thì không tải lại, video tải từng khúc', async () => {
  const s = http.createServer(); await new Promise((r) => s.listen(3441, '0.0.0.0', r)); const { w, end } = await boot(3441); try {
    assert.equal(w.port, 3442); assert.ok(w.info().moved); const a = await rq(w, '/src/web/icon-192.png'); assert.equal(a.s, 200); assert.equal((await rq(w, '/src/web/icon-192.png', { h: { 'if-none-match': a.h.etag } })).s, 304); const c = await rq(w, '/src/web/icon-192.png', { h: { range: 'bytes=0-9' } }); assert.equal(c.s, 206); assert.equal(c.t.length, 10);
    const h = (await rq(w, '/src/login.html')).t.toString(); assert.match(h, /web\/platform\.js/); assert.match(h, /connect-src 'self'/); const p = (await rq(w, '/web/platform.js')).t.toString(); new Function(p); assert.ok(!/accounts\.json|teacher\.json/.test(p));
  } finally { end(); s.close(); }
});
test('web: SHA-256 và HMAC thuần JS khớp với Node', () => {
  const s = fs.readFileSync(path.join(__dirname, '../../src/web/ipc.js'), 'utf8'), a = s.indexOf('const enc'), b = s.indexOf('// kho nhỏ'), { sha256, hex, hmac, accHash } = new Function(s.slice(a, b) + 'return { sha256, hex, hmac, accHash }')();
  for (const n of [0, 1, 55, 56, 63, 64, 65, 1000]) { const x = 'ă'.repeat(n); assert.equal(hex(sha256(new TextEncoder().encode(x))), sha(x)); assert.equal(hmac('k' + n, x), hm('k' + n, x)); } assert.equal(hmac('d'.repeat(80), 'x'), hm('d'.repeat(80), 'x')); assert.equal(accHash('HS1', 'mậtkhẩu'), sha('thl-acc:hs1:mậtkhẩu'));
});
test('ghép nối: phải có mã, phải được máy chính cho phép, đăng xuất là mất quyền', async () => {
  let on = true; const calls = [], { w, end } = await boot(3451, { media: 'file:///C:/may/media/', on: () => on, teach: async (ch, a) => { calls.push(ch); return ch === 'ic3:t:acc:list' ? { school: '', list: [{ u: 'hs1', name: 'An', pw: '123456', h: 'x', dob: '2015-01-01' }] } : { base: 'file:///C:/may/media/', a }; } });
  try {
    const P = w.pair, post = (p, b, h) => rq(w, '/web/t/' + p, { m: 'POST', b, h }); assert.equal((await post('rpc', { ch: 'ic3:t:info', a: [] })).s, 401); assert.equal((await post('pair', { code: '000000' })).j.ok, false);
    const { code } = P.code(), r = (await post('pair', { code, name: '<b>iPad' })).j; assert.ok(r.ok); assert.equal((await post('pair', { code })).j.ok, false, 'mã dùng một lần'); assert.equal((await post('wait', r)).j.st, 'wait'); assert.equal(P.info().wait[0].name, 'biPad'); P.answer(r.id, true); assert.equal((await post('wait', { id: r.id, key: 'sai' })).j.st, 'no');
    const k = await post('wait', r), cookie = k.h['set-cookie'][0]; assert.match(cookie, /HttpOnly; SameSite=Strict/); const h = { cookie: cookie.split(';')[0] };
    assert.deepEqual((await post('rpc', { ch: 'ic3:t:acc:list', a: [] }, h)).j.r.list, [{ u: 'hs1', name: 'An' }], 'mật khẩu, ngày sinh không rời máy chính'); assert.equal((await post('rpc', { ch: 'ic3:t:lib', a: [] }, h)).j.r.base, '/media/');
    for (const ch of ['ic3:t:acc:save', 'ic3:t:setPassword', 'ic3:t:delete', 'ic3:t:web', 'ic3:t:acct:add', 'constructor', '__proto__']) { const n = calls.length; assert.ok((await post('rpc', { ch, a: [{}] }, h)).j.err, ch); assert.equal(calls.length, n); } assert.ok((await post('rpc', { ch: 'ic3:t:eco', a: [{ op: 'cap' }] }, h)).j.err); assert.ok((await post('rpc', { ch: 'ic3:t:eco', a: [{ op: 'list' }] }, h)).j.r);
    assert.equal((await rq(w, '/src/ic3/teacher.html', { h })).s, 200);
    let ev = ''; const es = http.get({ host: '127.0.0.1', port: w.port, path: '/web/t/ev', agent: false, headers: { host: `127.0.0.1:${w.port}`, ...h } }, (r) => { r.on('data', (c) => (ev += c)); r.on('end', () => (ev += 'HẾT')); }); es.on('error', () => {}); await new Promise((r) => setTimeout(r, 150)); P.push('state', { a: 'file:///C:/may/media/x.png' }); await new Promise((r) => setTimeout(r, 80)); assert.match(ev, /"\/media\/x\.png"/); on = false; P.push('state', { bimat: 1 }); await new Promise((r) => setTimeout(r, 80)); assert.ok(!/bimat/.test(ev) && /HẾT$/.test(ev), 'máy chính đăng xuất thì luồng sự kiện đóng'); on = true; assert.equal((await post('rpc', { ch: 'ic3:t:info', a: [] }, h)).s, 401); on = false; assert.equal((await rq(w, '/src/ic3/teacher.html', { h })).s, 404); on = true; assert.equal((await post('rpc', { ch: 'ic3:t:info', a: [] }, h)).s, 401, 'đăng nhập lại cũng phải ghép lại');
    P.code(); for (let i = 0; i < 10; i++) { w.hit.clear(); await post('pair', { code: 'x' }); } assert.equal(P.info().code, null, 'dò mã thì huỷ mã');
  } finally { end(); clearInterval(w.pair.t); }
});
test('bộ cài Giáo viên chứa đủ phòng học và tệp máy chủ web', () => { const c = require('../../build/teacher.config.js'), F = c.files || require('../../package.json').build.files; for (const f of ['web.js', 'web-pair.js', 'live-client.js', 'rt-client.js', 'preload.js', 'src/**/*']) assert.ok(F.includes(f), f); assert.ok(!F.some((x) => /^!src\/vendor/.test(x))); });
test('web: mô hình 3D gửi bản nén, giải ra đúng từng byte, nhiều máy xin cùng lúc chỉ nén một lần', async () => {
  const zlib = require('zlib'), f = 'src/ic3/world/models/architecture/school.glb', raw = fs.readFileSync(path.join(__dirname, '../..', f)), { w, end } = await boot(3491); try {
    const get = (h) => new Promise((ok, no) => http.get({ host: '127.0.0.1', port: w.port, path: '/' + f, agent: false, headers: { host: `127.0.0.1:${w.port}`, ...h } }, (r) => { const b = []; r.on('data', (c) => b.push(c)); r.on('end', () => ok({ s: r.statusCode, h: r.headers, b: Buffer.concat(b) })); }).on('error', no));
    let n = 0; const gz = zlib.gzip; zlib.gzip = (...a) => { n++; return gz(...a); }; const L = await Promise.all(Array.from({ length: 12 }, () => get({ 'accept-encoding': 'gzip' }))).finally(() => (zlib.gzip = gz));
    assert.deepEqual(L.map((r) => r.s), Array(12).fill(200)); assert.equal(n, 1); for (const r of L) { assert.equal(r.h['content-encoding'], 'gzip'); assert.ok(r.b.length < raw.length / 2); assert.ok(zlib.gunzipSync(r.b).equals(raw)); }
    assert.ok((await get({})).b.equals(raw), 'máy không nhận nén vẫn được bản gốc'); assert.equal((await get({ 'accept-encoding': 'gzip', 'if-none-match': L[0].h.etag })).s, 304);
  } finally { end(); }
});
