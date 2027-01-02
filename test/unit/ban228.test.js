const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '../../src/ic3/world/'), D0 = path.join(__dirname, '../../' + (fs.existsSync(path.join(__dirname, '../../src/ic3/eco-data.js')) ? 'src/ic3/eco-data.js' : 'src/ic3/world/eco-data.js')), read = (f) => fs.readFileSync(W + f, 'utf8'), load = (f) => import('data:text/javascript;base64,' + fs.readFileSync(W + f).toString('base64'));
test('Liên kết phim: nhận đủ kiểu liên kết YouTube và tệp video https, bỏ mọi thứ khác', async () => {
  const { parseLink, okSrc } = await load('xem.js'), id = 'dQw4w9WgXcQ';
  for (const u of [`https://www.youtube.com/watch?v=${id}&t=30`, `youtu.be/${id}?si=abc`, `https://m.youtube.com/watch?app=desktop&v=${id}`, `https://youtube.com/shorts/${id}`, `https://www.youtube.com/live/${id}`, `https://www.youtube.com/embed/${id}`]) assert.equal(parseLink(u), 'y' + id, u);
  assert.equal(parseLink('https://a.vn/phim/bai-1.mp4?x=1'), 'vhttps://a.vn/phim/bai-1.mp4?x=1');
  for (const u of ['', 'phim hay', 'javascript:alert(1)', 'file:///etc/passwd.mp4', 'http://a.vn/x.mp4', 'https://u:p@a.vn/x.mp4', 'https://a.vn/x.html', 'https://youtube.com.xau.vn/watch?v=' + id, 'https://www.youtube.com/watch?v=ngan', 'https://a.vn/' + 'x'.repeat(400) + '.mp4']) assert.equal(parseLink(u), '', u);
  for (const c of [null, 5, 'x', 'y' + id + '"', 'vhttps://a.vn/a']) assert.equal(okSrc(c), false);
});
test('Khung YouTube: chỉ địa chỉ nhúng của YouTube được thêm Referer và được mở trong khung con', () => {
  const { isEmbed, inEmbed } = require('../../yt-embed.js'), b = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'; assert.ok(isEmbed(b + '?enablejsapi=1')); for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://xau.vn/embed/dQw4w9WgXcQ', 'http://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com.xau.vn/embed/dQw4w9WgXcQ', '', null]) assert.ok(!isEmbed(u), u);
  assert.ok(inEmbed({ url: '', parent: { url: b, parent: { url: 'file:///world.html' } } })); assert.ok(!inEmbed({ url: '', parent: { url: 'file:///world.html' } })); assert.ok(!inEmbed(null));
  const h = read('world.html'); assert.match(h, /frame-src 'self' https:\/\/www\.youtube-nocookie\.com;?/); assert.ok(JSON.parse(fs.readFileSync(path.join(__dirname, '../../package.json'))).build.files.includes('yt-embed.js'));
});
test('Hộp chọn trong quán, chùa, rạp nằm trên cảnh 3D', () => { const s = read('place.css'), z = (r) => +s.match(r)[1], top = Math.max(z(/\.pl-ov \{[^}]*z-index: (\d+)/), 62); assert.ok(z(/body\.in-place #ovModal \{[^}]*z-index: (\d+)/) > top); assert.ok(z(/body\.in-place #toast \{[^}]*z-index: (\d+)/) > top); });
test('Cửa hàng: món mới nào cũng có trong danh mục nhân vật, có giá nguyên dương, máy chủ biết phải mua mới được dùng', async () => {
  const D = await import('data:text/javascript;base64,' + fs.readFileSync(D0).toString('base64')), a = read('avatar.js'); for (const c of ['walk', 'bubble', 'bframe', 'dice', 'top', 'bottom', 'shoes', 'hat', 'acc']) for (const [k, x] of Object.entries(D.SHOP[c] || {})) { const v = D.priceOf(c + ':' + k); assert.ok(Number.isInteger(v) && v > 0, c + k); assert.ok(D.needOwn(c, k), c + ':' + k); assert.ok(a.includes(`own('${c}')`) || a.includes(`'${k}'`), c + ':' + k); }
  for (const k of Object.keys(D.SHOP.bubble)) assert.match(read('game.css'), new RegExp('\\.sb-' + k + '\\b')); for (const k of Object.keys(D.SHOP.bframe)) assert.match(read('game.css'), new RegExp('\\.sf-' + k + '\\b')); for (const k of Object.keys(D.SHOP.dice)) assert.match(read('tb3-kit.js'), new RegExp(k + ': \\['));
});
test('Ô ăn quan: ván mới không báo nhầm là vừa gieo lại dân', async () => { const S = (await load('tb-quan.js')).default.make(2, () => 0.3); assert.equal(S.b, -1); });
test('Chiếu phim chung: lệch giờ thì tua một lần, đang tải thì chờ, hết phim mà chủ tua ngược thì theo, kéo âm lượng về 0 là tắt hẳn', async () => {
  const { createPlayer } = await load('xem.js'), L = [], old = {}, el = { set src(v) {}, addEventListener(n, f) { el['on_' + n] = f; }, play() { L.push('chạy'); el.paused = false; return Promise.resolve(); }, pause() { L.push('dừng'); el.paused = true; }, set currentTime(t) { L.push('tua ' + t); el.at = t; }, get currentTime() { return el.at; }, set volume(v) { L.push('loa ' + v); }, at: 0, paused: true, readyState: 4, duration: 100, removeAttribute() {}, load() {}, remove() {} };
  let t = 1e5; for (const [k, v] of Object.entries({ performance: { now: () => t }, document: { createElement: () => el } })) { old[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); }
  try {
    const P = createPlayer({ appendChild() {} }, 'vhttps://a.vn/bai%zz.mp4'), run = (on, pos, v = 0.5) => { t += 600; L.length = 0; P.keep(on, pos, false, v); return L.filter((x) => !/loa 0.5/.test(x)).join(); }; assert.equal(P.title, 'bai%zz'); el.on_loadeddata();
    t += 5000; assert.equal(run(true, 30), 'tua 30,chạy'); el.on_playing(); assert.equal(P.st, 1); assert.equal(run(true, 31), ''); assert.equal(run(true, 31, 0.01), 'loa 0.01'); assert.equal(run(true, 31, 0), 'loa 0');
    t += 5000; el.readyState = 1; el.on_waiting(); assert.equal(P.st, 3); assert.equal(run(true, 60), ''); el.readyState = 4; el.ended = true; el.on_ended(); assert.equal(run(true, 32), ''); assert.equal(run(true, 5), 'tua 5,chạy'); el.ended = false; el.on_playing(); assert.equal(run(false, 5), 'dừng');
  } finally { for (const k in old) old[k] ? Object.defineProperty(globalThis, k, old[k]) : delete globalThis[k]; }
});
