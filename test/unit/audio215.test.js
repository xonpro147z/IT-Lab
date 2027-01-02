const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../'), W = ROOT + 'src/ic3/world/', src = (f) => fs.readFileSync(W + f, 'utf8'), load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(W + f + '.js').toString('base64'));
test('Âm thanh: nâng cấp giữ nguyên lựa chọn cũ, kể cả đã tắt tiếng; dữ liệu hỏng không làm hỏng', async () => {
  const { readCfg } = await load('audio-mix'); const a = readCfg({ on: true, music: 0.2, sfx: 0.5, amb: 0.1, track: 'canon' }, false);
  assert.deepEqual([a.on, a.master, a.music, a.amb, a.chr, a.veh, a.ui, a.mini, a.note, a.track], [true, 1, 0.2, 0.1, 0.5, 0.5, 0.5, 0.5, 0.5, 'canon']);
  assert.equal(readCfg({ on: true }, true).on, false, 'cờ mute cũ'); assert.equal(readCfg({ on: false }, false).on, false); for (const bad of [null, 5, 'x', { music: 'a', sfx: NaN, master: 9 }]) { const c = readCfg(bad); for (const k of ['master', 'music', 'amb', 'chr', 'ui']) assert.ok(c[k] >= 0 && c[k] <= 1, k); }
});
test('Âm thanh lớp: chỉ làm nhỏ đi, không bật lại tiếng em đã tắt, rời lớp trả đúng mức cũ', async () => {
  const { readCfg, readClass, gains, CLASS, BUSES } = await load('audio-mix'), cfg = readCfg({ on: true, music: 0.5, sfx: 0.8, amb: 0.6 }), free = gains(cfg, null);
  for (const m of Object.keys(CLASS)) for (const max of [0.1, 0.5, 1, 5, -3, NaN]) { const c = readClass({ m, max }), g = gains(cfg, c); for (const b of ['master', ...BUSES]) assert.ok(g[b] <= free[b] + 1e-9, `${m} ${b}`); assert.equal(gains({ ...cfg, on: false }, c).silent, true, 'em tắt thì vẫn tắt'); assert.equal(gains({ ...cfg, on: false }, c).master, 0); }
  const q = gains(cfg, readClass({ m: 'quiet' })); for (const b of BUSES) assert.equal(q[b] > 0, b === 'teacher'); assert.deepEqual(gains(cfg, null), free); for (const v of [null, undefined, 'quiet', { m: '__proto__' }, { m: 'x' }]) assert.equal(readClass(v), null);
});
test('Nhạc: đi qua đi lại ranh giới hai khu trong 60 giây không đổi bài liên tục; vào trò chơi thì đổi ngay', async () => {
  const { director } = await load('audio-mix'), D = director(); let n = 0; assert.equal(D.pick('main', 0, false), 'main'); for (let t = 0.1; t < 60; t += 0.1) if (D.pick(Math.floor(t / 2) % 2 ? 'plaza' : 'main', t, false)) n++; assert.equal(n, 0);
  assert.equal(D.pick('beach', 61, false), null); assert.equal(D.pick('beach', 66, false), 'beach'); assert.equal(D.pick('race', 66.1, true), 'race'); assert.equal(D.pick('race', 67, true), null);
});
test('Giới hạn số âm: đầy thì chỉ âm quan trọng hơn được vào, thay âm kém quan trọng và cũ nhất', async () => { const { admit } = await load('audio-mix'), L = [{ prio: 2 }, { prio: 1 }, { prio: 1 }, { prio: 4 }]; assert.equal(admit(L, 5, 0), -1); assert.equal(admit(L, 4, 3), 1); assert.equal(admit(L, 4, 1), null); });
test('Bước chân khớp hoạt ảnh: mỗi nửa chu kỳ chân đúng một bước, không phụ thuộc số khung hình', async () => {
  const { strideOf } = await load('audio-mix'), run = (hz) => { let ph = 0, k = strideOf(0), n = 0; for (let i = 0; i < hz * 20; i++) { ph += (5 + 4.5) / hz; const q = strideOf(ph); if (q !== k) { n++; k = q; } } return n; }; const want = Math.round((9.5 * 20) / Math.PI); for (const hz of [15, 30, 60, 144]) assert.ok(Math.abs(run(hz) - want) <= 1, hz + ' ' + run(hz)); assert.notEqual(strideOf(Math.PI / 2 - 0.01), strideOf(Math.PI / 2 + 0.01), 'chạm đất lúc chân vung hết tầm (avatar.js: sin(ph))');
});
test('Tiếng máy: đứng yên giữ vòng tua thấp, lên số thì tua tụt, không bao giờ rít quá cao', async () => { const { rpmOf } = await load('audio-mix'); assert.equal(rpmOf(0), 1); assert.ok(rpmOf(4.9) > rpmOf(5.1), 'lên số'); for (let v = 0; v < 60; v += 0.5) { assert.ok(rpmOf(v) >= 1 && rpmOf(v) <= 2.1, v); assert.equal(rpmOf(v), rpmOf(-v)); } });
test('Giới hạn cứng: không mẫu nào vượt 0,97, tín hiệu nhỏ giữ nguyên', async () => { const { soft } = await load('audio-mix'); for (let x = -8; x <= 8; x += 0.01) assert.ok(Math.abs(soft(x)) <= 0.9701); assert.equal(soft(0.5), 0.5); assert.ok(soft(0.9) > soft(0.8)); });
test('Kho mẫu: danh sách khớp tệp thật, nhẹ hơn 4 MB, mọi tệp có trong bảng nguồn', async () => {
  const { LOOPS, SHOTS, NOTES } = await load('audio-list'), have = new Set(fs.readdirSync(W + 'audio')), want = [...Object.keys(LOOPS), ...Object.entries(SHOTS).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => k + i)), ...Object.entries(NOTES).flatMap(([k, L]) => L.map((m) => `i-${k}-${m}`))].map((x) => x + '.ogg');
  for (const f of want) assert.ok(have.has(f), 'thiếu ' + f); assert.equal(have.size, want.length); assert.ok([...have].reduce((a, f) => a + fs.statSync(W + 'audio/' + f).size, 0) < 4e6); const c = fs.readFileSync(ROOT + 'docs/AUDIO_CREDITS.md', 'utf8'); for (const k of [...Object.keys(LOOPS), ...Object.keys(SHOTS), ...Object.keys(NOTES)]) assert.ok(c.includes('`' + k + '`'), 'chưa ghi nguồn ' + k);
});
test('Một AudioContext cho cả đảo; không tải âm từ Internet; mỗi tên hiệu ứng được gọi đều tồn tại', () => {
  const files = fs.readdirSync(W).filter((f) => f.endsWith('.js')), all = files.map((f) => [f, src(f)]); assert.deepEqual(all.filter(([, s]) => /new \(?(window\.)?(webkit)?AudioContext/.test(s)).map(([f]) => f), ['audio.js']);
  const a = src('audio.js'); assert.doesNotMatch(a + src('audio-bank.js') + src('audio-music.js'), /https?:/); const fx = a.slice(a.indexOf('  const FX = {'), a.indexOf('  // nhóm và mức ưu tiên')), names = new Set([...fx.matchAll(/(?:^|[\s,{])(\w+): (?:\(o, t|sting\()/g)].map((m) => m[1])); names.add('teacher'); for (const m of src('audio-ban.js').matchAll(/\b(b[A-Z]\w*): \(o, t/g)) names.add(m[1]);
  for (const [f, s] of all) if (!/^audio/.test(f)) for (const m of s.matchAll(/(?:audio|A|C\.audio|api)\.sfx\('(\w+)'/g)) assert.ok(names.has(m[1]), `${f}: ${m[1]}`);
});
test('Lệnh âm thanh của lớp đi qua kiểm tra quyền giáo viên, chỉ nhận giá trị hợp lệ', () => { const m = fs.readFileSync(ROOT + 'ic3main.js', 'utf8'), h = m.slice(m.indexOf("'ic3:t:aud'"), m.indexOf("'ic3:t:setMemes'")); assert.match(h, /guard\(\)/); assert.match(h, /\['study', 'quiet', 'event', 'phone'\]\.includes/); assert.match(fs.readFileSync(ROOT + 'lan.js', 'utf8'), /aud: this\.cfg\.aud \|\| null/); });
test('Studio âm thanh không có đường dẫn từ giao diện học sinh', () => { for (const f of ['world.js', 'hud.js', 'settings.js', 'world.html']) assert.doesNotMatch(src(f), /audio-studio/); });
test('Lệnh âm thanh lớp: máy học sinh đọc được qua HTTP thật; chưa đặt thì null', async () => {
  const { TeacherServer } = require('../../lan.js'), http = require('http'), os = require('os'), T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'aud')), () => {}), srv = http.createServer((q, r) => T.handle(q, r)); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const get = async () => (await fetch(`http://127.0.0.1:${srv.address().port}/api/cfg`)).json(), { readClass } = await load('audio-mix'); try { assert.equal((await get()).aud, null); T.cfg.aud = { m: 'phone', max: 0.4 }; assert.deepEqual(readClass((await get()).aud), { m: 'phone', max: 0.4 }); } finally { srv.close(); srv.closeAllConnections(); }
});
test('Chữ đếm ngược không dùng tên lớp .pop của đảo', () => { assert.doesNotMatch(src('mini.css'), /\.mn-cd\.pop/); assert.match(src('minigames.js'), /'mn-cd zo'/); });
