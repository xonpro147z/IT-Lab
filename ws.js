// WebSocket gọn (RFC 6455) viết trên net/http có sẵn: chỉ khung chữ, không nén. Dùng cho kênh thời gian thực trong LAN nên không cần thêm thư viện.
const crypto = require('crypto'), http = require('http');
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', accept = (k) => crypto.createHash('sha1').update(k + GUID).digest('base64');

// đóng một khung. mask: khung từ máy khách bắt buộc phải che
function frame(op, data, mask) {
  const n = data.length, h = n < 126 ? 2 : n < 65536 ? 4 : 10, b = Buffer.allocUnsafe(h + (mask ? 4 : 0) + n); b[0] = 0x80 | op; b[1] = (mask ? 0x80 : 0) | (n < 126 ? n : n < 65536 ? 126 : 127);
  if (h === 4) b.writeUInt16BE(n, 2); else if (h === 10) { b.writeUInt32BE(0, 2); b.writeUInt32BE(n, 6); }
  if (!mask) { data.copy(b, h); return b; } const m = crypto.randomBytes(4); m.copy(b, h); for (let i = 0; i < n; i++) b[h + 4 + i] = data[i] ^ m[i & 3]; return b;
}

class Conn {
  // client: phía máy khách. max: khung lớn nhất nhận vào
  constructor(sock, client, max) {
    this.s = sock; this.client = client; this.max = max; this.buf = Buffer.alloc(0); this.parts = null; this.open = true; this.in = this.out = 0; this.onmessage = this.onclose = () => {};
    sock.setNoDelay(true); sock.setTimeout(0); sock.on('data', (d) => this.feed(d)); sock.on('close', () => this.done(1006)); sock.on('error', () => this.done(1006)); sock.on('end', () => this.done(1006));
  }
  done(code) { if (!this.open) return; this.open = false; try { this.s.destroy(); } catch {} this.onclose(this.code || code); }
  get waiting() { return this.s.writableLength || 0; }
  write(op, data) { if (!this.open) return false; const f = frame(op, data, this.client); this.out += f.length; this.s.write(f); return true; }
  send(str) { return this.write(1, Buffer.from(str)); }
  // gửi cùng một chuỗi cho nhiều máy: khung chỉ dựng một lần (máy chủ không che khung)
  sendFrame(f) { if (!this.open) return false; this.out += f.length; this.s.write(f); return true; }
  close(code = 1000) { if (!this.open) return; const b = Buffer.alloc(2); b.writeUInt16BE(code); this.code = code; this.write(8, b); setTimeout(() => this.done(code), 200).unref?.(); }
  fail(code) { this.close(code); this.buf = Buffer.alloc(0); this.dead = true; }
  feed(d) {
    if (this.dead) return; this.in += d.length; this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    while (this.open && this.buf.length >= 2) {
      const b = this.buf, fin = b[0] & 0x80, op = b[0] & 15, masked = !!(b[1] & 0x80); let n = b[1] & 127, p = 2; if (b[0] & 0x70 || masked === this.client) return this.fail(1002);
      if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); p = 4; } else if (n === 127) { if (b.length < 10) return; if (b.readUInt32BE(2)) return this.fail(1009); n = b.readUInt32BE(6); p = 10; }
      if (n > this.max || (op > 7 && (n > 125 || !fin))) return this.fail(1009); const m = masked ? b.subarray(p, p + 4) : null; if (masked) p += 4; if (b.length < p + n) return;
      const data = Buffer.from(b.subarray(p, p + n)); if (m) for (let i = 0; i < n; i++) data[i] ^= m[i & 3]; this.buf = b.subarray(p + n);
      if (op === 8) { this.code = this.code || (n >= 2 ? data.readUInt16BE(0) : 1005); if (!this.dead) this.write(8, data.subarray(0, 2)); return this.done(this.code); }
      if (op === 9) { this.write(10, data); continue; } if (op === 10) continue; if (op > 2) return this.fail(1003);
      if (op === 0 ? !this.parts : this.parts) return this.fail(1002); if (!fin || op === 0) { this.parts = this.parts || []; this.parts.push(data); if (this.parts.reduce((a, x) => a + x.length, 0) > this.max) return this.fail(1009); if (!fin) continue; }
      const whole = this.parts ? Buffer.concat(this.parts) : data; this.parts = null; this.onmessage(whole.toString('utf8'));
    }
  }
}
const refuse = (sock, code, text) => { try { sock.end(`HTTP/1.1 ${code} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); } catch {} };
function upgrade(req, sock, head, max = 32768) {
  const k = req.headers['sec-websocket-key']; if (!k || String(req.headers.upgrade).toLowerCase() !== 'websocket' || req.headers['sec-websocket-version'] !== '13') { refuse(sock, 400, 'Bad Request'); return null; }
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept(k)}\r\n${/^thl(,|$)/.test(req.headers['sec-websocket-protocol'] || '') ? 'Sec-WebSocket-Protocol: thl\r\n' : ''}\r\n`); const c = new Conn(sock, false, max); if (head && head.length) setImmediate(() => c.feed(head)); return c;
}
function connect({ host, port, path = '/', headers = {}, timeout = 4000, max = 1 << 20 }) {
  return new Promise((ok, no) => {
    const key = crypto.randomBytes(16).toString('base64'), req = http.request({ host, port, path, timeout, agent: false, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': key, ...headers } });
    req.on('upgrade', (res, sock, head) => { if (res.headers['sec-websocket-accept'] !== accept(key)) { sock.destroy(); return no(new Error('bad accept')); } const c = new Conn(sock, true, max); ok(c); if (head.length) setImmediate(() => c.feed(head)); });
    req.on('response', (res) => { res.resume(); no(Object.assign(new Error('HTTP ' + res.statusCode), { status: res.statusCode })); }); req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', no); req.end();
  });
}
module.exports = { upgrade, connect, frame, refuse, Conn };
