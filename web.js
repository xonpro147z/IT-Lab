// Máy chủ web của lớp: học sinh mở trình duyệt vào thẳng IT Island. Chạy trong app giáo viên (ic3main.js) hoặc riêng lẻ (tools/web/start.js).
// Cổng này tách khỏi cổng 47123 của app desktop, nhưng cùng một TeacherServer phía sau: web và desktop chung lớp, chung đảo, chung sổ điểm.
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const { lanIPs, MEDIA_RE } = require('./lan'), { classKey } = require('./classkey');
const ROOT = __dirname, PORT = 3000, MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', wasm: 'application/wasm', ktx2: 'image/ktx2', zip: 'application/zip', data: 'application/octet-stream', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8', whl: 'application/zip', xml: 'text/xml; charset=utf-8', pdf: 'application/pdf', map: 'application/json' };
// chỉ thư mục src/ và chỉ các loại tệp ở trên. Trang của giáo viên và nội dung chưa duyệt không đưa cho học sinh
const TEACHER = /^src\/ic3\/(teacher|play-teacher|arena-teacher|editor|lessons|modes-hub|heat-calc|hieu-calc|learn\/help-seed|pdfimport|pptx|bank-ui|qbank)/, HIDE = /(^|\/)studio\.(html|js)$|^src\/ds\/index\.html$|(^|\/)\.|architecture\/art\.glb$/;
const ok404 = (f, teacher) => /^src\/[\w@./+ -]+$/.test(f) && !f.includes('..') && !HIDE.test(f) && MIME[path.extname(f).slice(1).toLowerCase()] && (teacher || !TEACHER.test(f));
const hm = (k, m) => crypto.createHmac('sha256', k).update(m).digest('hex'), same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

class WebServer {
  // teach(ch, args): gọi chức năng giáo viên thay cho thiết bị đã ghép nối; null khi chạy riêng lẻ
  constructor(teacher, { ver = '0', onEvent = () => {}, teach = null, on, media } = {}) { Object.assign(this, { t: teacher, ver, onEvent, teach, key: crypto.randomBytes(32), used: new Map(), hit: new Map(), seen: new Map(), tags: new Map(), gz: new Map(), gzN: 0, bytes: 0, reqs: 0, err: '' }); this.pair = teach && new (require('./web-pair').Pair)({ rpc: teach, on, media, event: () => this.onEvent('web', this.info()), rate: (k, n) => this.rate(k, n), secure: () => !!this.secure }); }
  get on() { return !!this.srv; }
  get c() { return this.t.cfg.web || (this.t.cfg.web = {}); }
  // mở cổng: bận thì thử cổng kế tiếp, tối đa mười cổng
  async start(port) {
    if (this.srv) return this.info(); const want = Math.min(65535, Math.max(1024, +port || this.c.port || PORT)); this.err = '';
    const H = [(q, s) => this.handle(q, s)], tls = this.tls(), mk = () => (tls ? https.createServer(tls, ...H) : http.createServer(...H));
    for (let k = 0; k < 10 && !this.srv; k++) { const s = mk(), p = want + k; const e = await new Promise((r) => { s.once('error', r); s.listen(p, '0.0.0.0', () => r(null)); }); if (!e) { s.removeAllListeners('error'); this.srv = s; this.port = p; } else { this.err = e.code === 'EADDRINUSE' ? `Cổng ${p} đang có phần mềm khác dùng.` : e.message; if (!['EADDRINUSE', 'EACCES'].includes(e.code)) break; } }
    if (!this.srv) { this.onEvent('web', this.info()); return this.info(); }
    this.moved = this.port !== want; this.err = ''; this.srv.on('error', (e) => { this.err = e.message; this.stop(); }); this.srv.on('upgrade', (q, s, h) => this.upgrade(q, s, h)); this.srv.keepAliveTimeout = 15000;
    this.secure = !!tls; this.ips = lanIPs().map((x) => x.address).join(); this.tick = setInterval(() => { const n = lanIPs().map((x) => x.address).join(); if (n !== this.ips) { this.ips = n; this.onEvent('web', this.info()); } const old = Date.now() - 120000; for (const M of [this.used, this.hit, this.seen]) for (const [k, v] of M) if ((v.at || v) < old) M.delete(k); }, 5000); this.tick.unref?.(); // máy đổi Wi-Fi, đổi địa chỉ: báo địa chỉ mới
    this.c.on = true; this.c.port = want; this.t.saveCfg(); this.onEvent('web', this.info()); return this.info();
  }
  stop(manual) { clearInterval(this.tick); if (this.srv) { try { this.srv.close(); this.srv.closeAllConnections?.(); } catch {} } this.srv = null; if (manual) { this.c.on = false; this.t.saveCfg(); } this.onEvent('web', this.info()); return this.info(); }
  // HTTPS khi thầy cô tự đặt chứng chỉ vào thư mục dữ liệu (docs/LAN_DEPLOYMENT_GUIDE.md)
  tls() { try { const d = path.join(this.t.dir, 'https'); return { cert: fs.readFileSync(path.join(d, 'cert.pem')), key: fs.readFileSync(path.join(d, 'key.pem')) }; } catch { return null; } }
  info() {
    const N = Date.now() - 45000, L = [...this.seen.values()].filter((x) => x.at > N), ips = lanIPs(), pick = ips.some((x) => x.address === this.c.ip) ? this.c.ip : (ips.find((x) => !/vir|vbox|vmnet|docker|br-|tailscale|zt|wsl|hyper/i.test(x.name)) || ips[0] || { address: '127.0.0.1' }).address, sch = this.secure ? 'https' : 'http';
    return { on: this.on, port: this.port || this.c.port || PORT, moved: !!this.moved, ip: pick, ips: ips.map((x) => ({ n: x.name, ip: x.address })), url: this.on ? `${sch}://${pick}:${this.port}` : '', secure: !!this.secure, lock: !!this.c.lock, err: this.err, dev: new Set(L.map((x) => x.d)).size, hs: new Set(L.filter((x) => x.u).map((x) => x.u)).size, mb: +(this.bytes / 1048576).toFixed(1), reqs: this.reqs, pair: this.pair ? this.pair.info() : null };
  }
  set(d) { if ('ip' in d) this.c.ip = String(d.ip || ''); if ('lock' in d) this.c.lock = !!d.lock; this.t.saveCfg(); this.onEvent('web', this.info()); return this.info(); }
  op(op, a) { if (op === 'start') return this.start(a && a.port); if (op === 'stop') { if (this.pair) this.pair.revoke(); return this.stop(true); } if (op === 'set') return this.set(a || {}); if (op === 'check') return this.check(); if (this.pair) { if (op === 'code') this.pair.code(); if (op === 'allow') this.pair.answer(a.id, true); if (op === 'deny') this.pair.answer(a.id, false); if (op === 'revoke') this.pair.revoke(a && a.id); } return this.info(); }
  // máy chủ tự gọi chính mình qua địa chỉ sẽ đưa cho học sinh: được là cổng đang mở. Máy khác vẫn có thể bị tường lửa chặn
  async check() { if (!this.on) return { ok: false, msg: 'Máy chủ web đang tắt.' }; const i = this.info(); return new Promise((r) => { const q = (this.secure ? https : http).get(i.url + '/api/ping', { timeout: 3000, rejectUnauthorized: false }, (s) => { s.resume(); r({ ok: s.statusCode === 200, dev: i.dev }); }); q.on('timeout', () => q.destroy(new Error('Hết thời gian chờ'))); q.on('error', (e) => r({ ok: false, msg: e.message })); }); }

  // ---------- an toàn ----------
  // Host phải là địa chỉ IP, localhost hoặc tên đã cho phép (chặn DNS rebinding); lệnh ghi phải từ chính trang này
  hostOk(q) { const h = String(q.headers.host || '').replace(/:\d+$/, '').toLowerCase(); return /^(\d{1,3}\.){3}\d{1,3}$|^localhost$|^\[[\da-f:]+\]$|^[\w-]+(\.local)?$/.test(h) || (this.c.hosts || []).includes(h); }
  originOk(q) { const o = q.headers.origin; if (!o) return q.method === 'GET' || q.method === 'HEAD'; try { return new URL(o).host === q.headers.host; } catch { return false; } }
  // n lần trong một phút cho mỗi khoá
  rate(k, n) { const m = Math.floor(Date.now() / 60000), x = this.hit.get(k); if (!x || x.m !== m) { this.hit.set(k, { m, n: 1, at: Date.now() }); return true; } x.at = Date.now(); return ++x.n <= n; }
  nonce() { const a = `${Date.now().toString(36)}.${crypto.randomBytes(12).toString('hex')}`; return `${a}.${hm(this.key, a).slice(0, 32)}`; }
  nonceOk(n) { const m = /^([a-z0-9]+)\.([a-f0-9]{24})\.([a-f0-9]{32})$/.exec(String(n || '')); if (!m || !same(hm(this.key, m[1] + '.' + m[2]).slice(0, 32), m[3]) || Math.abs(Date.now() - parseInt(m[1], 36)) > 60000 || this.used.has(m[2])) return false; this.used.set(m[2], Date.now()); return true; }
  login(d, ip) {
    const u = String((d && d.u) || '').toLowerCase(); if (!this.rate('i' + ip, 90) || !this.rate('u' + u + ip, 12) || !this.rate('U' + u, 60)) return { ok: false, msg: 'Em thử nhiều lần quá. Chờ một phút rồi thử lại nhé.' };
    if (!this.nonceOk(d && d.n)) return { ok: false, msg: 'Lượt đăng nhập đã hết hạn. Em bấm Đăng nhập lại nhé.' };
    const a = this.t.acc && this.t.acc.find(u); if (!a || !a.h || !same(hm(a.h, d.n + '|' + u), d.p)) return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu' }; // không nói tên nào có thật
    if (this.c.lock && ![...(this.t.toks || new Map()).values()].some((s) => s.u === u)) return { ok: false, msg: 'Thầy cô đang khoá phòng học. Em chờ thầy cô mở nhé.' }; // em đang học bị rớt mạng vẫn vào lại được
    return { ok: true, name: a.name, cls: a.cls, school: a.school, tok: this.t.issueTok(u, a) };
  }
  upgrade(q, sock, head) {
    const no = (c) => { try { sock.end(`HTTP/1.1 ${c}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); } catch {} }; sock.on('error', () => {});
    if (!this.hostOk(q) || !q.headers.origin || !this.originOk(q)) return no('403 Forbidden'); delete q.headers['x-thl-tok']; delete q.headers['x-thl-guest'];
    const p = String(q.headers['sec-websocket-protocol'] || '').split(',').map((x) => x.trim()); if (p[0] !== 'thl') return no('400 Bad Request'); if (/^t\./.test(p[1])) q.headers['x-thl-tok'] = p[1].slice(2); else if (/^g\./.test(p[1])) q.headers['x-thl-guest'] = p[1].slice(2);
    this.t.realtime().upgrade(q, sock, head);
  }

  // ---------- phục vụ ----------
  handle(q, s) {
    this.reqs++; const ip = ((this.proxy && String(q.headers['x-forwarded-for'] || '').split(',').pop().trim()) || q.socket.remoteAddress || '').replace('::ffff:', '') /* proxy: đứng sau máy chủ HTTPS, lấy địa chỉ do chính proxy đó ghi */, json = (c, v) => { s.writeHead(c, { 'Content-Type': MIME.json, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); s.end(JSON.stringify(v)); };
    if (!this.hostOk(q) || !this.originOk(q)) return json(403, { ok: false }); let u; try { u = new URL(q.url, 'http://x'); u.p = decodeURIComponent(u.pathname); } catch { return json(400, { ok: false }); }
    const ses = this.t.sesOf(q), d = ip + '|' + String(q.headers['user-agent'] || '').slice(0, 60); if (this.seen.size < 2000 || ses) this.seen.set(d + (ses ? ses.u : ''), { d, u: ses && ses.u, at: Date.now() });
    const body = (max, f) => { let b = ''; q.setEncoding('utf8'); q.on('data', (c) => { b += c; if (b.length > max) q.destroy(); }); q.on('end', async () => { let v; try { v = JSON.parse(b); } catch { return json(400, { ok: false }); } try { await f(v); } catch (e) { console.error('web', e); if (!s.headersSent) json(500, { ok: false }); } }); }; // lỗi ở một yêu cầu không được làm tắt app của thầy cô
    if (u.p === '/web/nonce') return json(200, { ok: true, n: this.nonce() });
    if (u.p === '/web/me') return ses ? json(200, { ok: true, u: ses.u }) : json(401, { ok: false, auth: true });
    if (u.p === '/web/login' && q.method === 'POST') return body(2000, (v) => json(200, this.login(v, ip)));
    if (u.p === '/web/logout' && q.method === 'POST') { const k = q.headers['x-thl-tok']; if (k && this.t.toks) this.t.toks.delete(String(k)); return json(200, { ok: true }); }
    if (u.p.startsWith('/web/t/')) return this.pair ? this.pair.handle(q, s, u, { json, body, ip }) : json(404, { ok: false });
    if (u.p === '/api/login') return json(404, { ok: false }); // cách đăng nhập của app desktop gửi mã băm: không mở trên cổng web
    if (u.p.startsWith('/api/')) return this.t.handle(q, s);
    if (q.method !== 'GET' && q.method !== 'HEAD') return json(405, { ok: false });
    if (u.p.startsWith('/media/')) { const f = u.p.slice(7); return MEDIA_RE.test(f) ? this.file(q, s, path.join(this.t.mediaDir, f), 'media/' + f) : json(404, { ok: false }); }
    const GO = { '/': '/src/login.html', '/play': '/src/login.html', '/classroom': '/src/index.html', '/island': '/src/login.html?go=island', '/teacher': '/src/web/teacher.html', '/presentation': '/src/web/present.html' };
    if (GO[u.p]) { s.writeHead(302, { Location: GO[u.p], 'Cache-Control': 'no-store' }); return s.end(); }
    if (u.p === '/web/platform.js') return this.text(q, s, 'platform', MIME.js, () => this.platform());
    if (u.p === '/build/icon-teacher.png') return this.file(q, s, path.join(ROOT, 'build/icon-teacher.png'), 'build/icon-teacher.png');
    if (u.p === '/favicon.ico') u.p = '/src/web/icon-192.png';
    if (u.p === '/manifest.webmanifest' || u.p === '/sw.js') u.p = '/src/web' + u.p;
    const f = u.p.slice(1), T = this.pair && this.pair.cookieOk(q); if (!ok404(f, T)) return json(404, { ok: false });
    if (f.endsWith('.html')) return this.text(q, s, f, MIME.html, () => this.page(f)); return this.file(q, s, path.join(ROOT, f), f);
  }
  headers(x) { return { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Cache-Control': 'no-cache', ...(this.secure ? { 'Cross-Origin-Opener-Policy': 'same-origin' } : {}), 'X-Frame-Options': 'SAMEORIGIN', ...x }; }
  // trang của desktop dùng lại nguyên vẹn: chỉ thêm lớp nền tảng, khung nhìn cho điện thoại, và cho phép WebSocket trong chính sách bảo mật
  page(f) {
    let h = fs.readFileSync(path.join(ROOT, f), 'utf8'); const up = '../'.repeat(f.split('/').length - 1), isle = f.endsWith('world/world.html');
    h = h.replace(/(http-equiv="Content-Security-Policy" content=")([^"]*)"/, (_, a, c) => `${a}${c.replace(/ file:| http:/g, '').replace(/;?\s*(connect-src|object-src|base-uri|form-action)[^;]*/g, '')}; connect-src 'self' data: blob: ws: wss:; object-src 'none'; base-uri 'self'; form-action 'self'"`);
    if (!/name="viewport"/.test(h)) h = h.replace(/<meta charset[^>]*>/i, (m) => m + '\n<meta name="viewport" content="width=device-width, initial-scale=1">'); h = h.replace(/(name="viewport" content="[^"]*)"/, '$1, viewport-fit=cover"');
    // phòng mô phỏng phần mềm máy tính (Word, bàn phím, sơ đồ mạng…) cần màn hình rộng: màn hẹp thì hiện nguyên khung 1024 và cho phóng to bằng hai ngón, thay vì cắt mất nút
    const wide = /^src\/(office\/|keys\/|network\/|explore\/|pcbuild\/|scratch\/|space\/)/.test(f) ? `<script>if (Math.min(screen.width, innerWidth) < 900) { document.querySelector('meta[name=viewport]').content = 'width=1024, viewport-fit=cover'; addEventListener('load', () => { try { if (sessionStorage.getItem('web.wide')) return; sessionStorage.setItem('web.wide', 1); } catch {} const b = document.createElement('button'); b.className = 'web-wide'; b.textContent = 'Phòng này vẽ cho màn hình máy tính. Em xoay ngang máy và chụm hai ngón để phóng to. Bấm để đóng.'; b.onclick = () => b.remove(); document.body.append(b); }); }</script>` : '';
    return h.replace(/<\/title>/i, (m) => `${m}\n<link rel="manifest" href="${up}manifest.webmanifest"><meta name="theme-color" content="#0d3f45"><link rel="apple-touch-icon" href="${up}src/web/icon-192.png"><script src="${up}web/platform.js"></script>${wide}`).replace(/<\/head>/i, (m) => `<link rel="stylesheet" href="${up}src/web/web.css">${isle ? `<link rel="stylesheet" href="${up}src/web/touch.css">` : ''}` + m).replace(/<\/body>/i, (m) => (isle ? `<script type="module" src="${up}src/web/touch.js"></script>` : '') + m); // sau importmap: Firefox và Safari khoá importmap ngay khi gặp mô-đun đầu tiên
  }
  // một tệp duy nhất: lớp nền tảng + ba tệp dùng chung với desktop, không sửa chữ nào của chúng
  platform() {
    const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), wrap = (f) => `function (module, exports, require) {\n${R(f)}\n}`;
    return `// IT Island ${this.ver}, lớp nền tảng cho trình duyệt (ghép tự động ở web.js)\n${R('src/web/http.js')}\n(() => { if (window.top !== window || window.desktop) return; // khung con dùng của trang mẹ, như trên desktop\nconst VER = ${JSON.stringify(this.ver)}, TEACH = /\\/(teacher|present)\\.html$/.test(location.pathname) ? async (ch, a) => { if (ch === 'ic3:t:acct:logout') { await fetch('/web/t/bye', { method: 'POST', body: '{}' }); location.href = '/teacher'; return true; } const r = await fetch('/web/t/rpc', { method: 'POST', body: JSON.stringify({ ch, a }) }), j = await r.json(); if (j.auth) { if (!location.pathname.includes('/web/')) location.href = '/teacher'; throw new Error(j.msg); } if (j.err) throw new Error(j.err); return j.r; } : null, MOD = { rt: ${wrap('rt-client.js')}, live: ${wrap('live-client.js')} };\n${R('src/web/ipc.js')}\n((require, process) => {\n${R('preload.js')}\n})(() => ({ ipcRenderer, contextBridge: { exposeInMainWorld: (k, v) => { window[k] = v; } } }), { platform: /Mac|iPhone|iPad/.test(navigator.platform) ? 'darwin' : /Win/.test(navigator.platform) ? 'win32' : 'linux' });\nif (TEACH) { const go = () => { const e = new EventSource('/web/t/ev'); e.onmessage = (m) => emit('ic3:teacher', JSON.parse(m.data)); }; window.THL_EV = go; if (!location.pathname.includes('/web/')) go(); }\nif ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});\n})();\n`;
  }
  // nội dung chữ dựng một lần rồi giữ trong bộ nhớ, kèm bản nén
  text(q, s, k, type, make) { let x = this.gz.get(k); if (!x || this.dev) { let raw; try { raw = Buffer.from(make()); } catch { s.writeHead(404); return s.end(); } x = { raw, gz: zlib.gzipSync(raw), tag: `"${crypto.createHash('sha1').update(raw).digest('base64url').slice(0, 16)}"` }; this.gz.set(k, x); } this.reply(q, s, x, type); }
  reply(q, s, x, type) { if (q.headers['if-none-match'] === x.tag) { s.writeHead(304, this.headers({ ETag: x.tag })); return s.end(); } const z = x.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || ''), b = z ? x.gz : x.raw; this.bytes += b.length; s.writeHead(200, this.headers({ 'Content-Type': type, 'Content-Length': b.length, ETag: x.tag, Vary: 'Accept-Encoding', ...(z ? { 'Content-Encoding': 'gzip' } : {}) })); s.end(q.method === 'HEAD' ? undefined : b); }
  // mô hình 3D nén còn khoảng một nửa. Nén một lần ở luồng phụ rồi giữ trong RAM (cả bộ khoảng 60 MB), 48 máy vào cùng lúc vẫn chỉ nén một lần
  async model(q, s, abs, tag, type) {
    let p = this.gz.get(tag); if (!p) { p = fs.promises.readFile(abs).then((raw) => new Promise((ok, no) => zlib.gzip(raw, { level: 6 }, (e, gz) => (e ? no(e) : ok({ gz, raw: null, tag }))))); this.gz.set(tag, p); p.catch(() => this.gz.delete(tag)); }
    try { const x = await p; this.reply(q, s, x, type || 'model/gltf-binary'); } catch { if (!s.headersSent) s.writeHead(500); s.end(); }
  }
  // Thẻ ETag theo nội dung: bản cập nhật chỉ khiến máy học sinh tải lại đúng tệp đã đổi. Tệp lớn đọc thẳng từ đĩa, không nằm trong RAM máy thầy cô
  file(q, s, abs, k) {
    const ext = path.extname(k).slice(1).toLowerCase(), type = MIME[ext]; if (/^(js|mjs|css|json|svg|txt|md|xml|gltf|map)$/.test(ext)) { let st; try { st = fs.statSync(abs); } catch { s.writeHead(404); return s.end(); } if (st.size < 3e6) return this.text(q, s, k, type, () => fs.readFileSync(abs)); }
    fs.stat(abs, (e, st) => {
      if (e || !st.isFile()) { s.writeHead(404); return s.end(); }
      const go = (tag) => {
        if (q.headers['if-none-match'] === tag) { s.writeHead(304, this.headers({ ETag: tag })); return s.end(); } if (ext === 'glb' && !q.headers.range && /\bgzip\b/.test(q.headers['accept-encoding'] || '')) return this.model(q, s, abs, tag, type); const r = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''); let a = 0, b = st.size - 1, code = 200;
        if (r && (r[1] || r[2])) { a = r[1] ? +r[1] : Math.max(0, st.size - +r[2]); b = r[1] && r[2] ? Math.min(+r[2], b) : b; if (a > b) { s.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return s.end(); } code = 206; } // Safari cần tải từng khúc mới phát được video
        this.bytes += b - a + 1; s.writeHead(code, this.headers({ 'Content-Type': type || 'application/octet-stream', 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes', ETag: tag, ...(code === 206 ? { 'Content-Range': `bytes ${a}-${b}/${st.size}` } : {}) })); if (q.method === 'HEAD' || !st.size) return s.end(); const f = fs.createReadStream(abs, { start: a, end: b }); f.on('error', () => s.destroy()); s.on('close', () => f.destroy()); f.pipe(s);
      };
      const tk = `${k}|${st.size}|${+st.mtimeMs}`, t = this.tags.get(tk); if (t) return go(t); const h = crypto.createHash('sha1'); fs.createReadStream(abs).on('data', (c) => h.update(c)).on('error', () => s.destroy()).on('end', () => { const g = `"${h.digest('base64url').slice(0, 16)}"`; this.tags.set(tk, g); go(g); });
    });
  }
}
module.exports = { WebServer, ok404, PORT };
