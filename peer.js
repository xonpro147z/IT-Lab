// IT Island – gặp nhau qua wifi KHÔNG cần máy giáo viên.
// Khi không tìm thấy máy giáo viên, máy học sinh mở Đảo đầu tiên trong mạng tự làm "máy chủ đảo":
//  • mỗi máy đang làm chủ phát tín hiệu UDP (cổng 47126) mỗi giây: { id, since }
//  • các máy khác nhận tín hiệu → gửi vị trí của mình tới máy chủ đó qua HTTP (cổng 47125)
//  • nếu lỡ có 2 máy cùng làm chủ, máy nhận làm chủ SAU sẽ tự nhường (so thời điểm `since`, rồi tới id)
//  • máy chủ tắt / rời đảo → sau ~5 giây các máy còn lại tự bầu máy mới
//  • có máy giáo viên trong mạng → mọi máy chuyển về máy giáo viên, máy chủ đảo tự tắt
const http = require('http');
const dgram = require('dgram');
const crypto = require('crypto');
const { lanIPs } = require('./lan');

const PEER_HTTP = 47125, PEER_UDP = 47126, MAGIC = 'TINHOCLAB-IC3-PEER';
const bcast = (ip, mask) => ip.split('.').map((p, i) => (+p | (~+mask.split('.')[i] & 255)) & 255).join('.');

class WorldPeer {
  constructor({ worldEngine, teacherOnline }) {
    this.engine = worldEngine; // đối tượng có worldSync(d) giống máy giáo viên
    this.teacherOnline = teacherOnline || (() => false);
    this.id = crypto.randomBytes(6).toString('hex');
    this.hosts = new Map(); // id → { host, port, since, at }
    this.server = null; this.since = 0; this.lastUse = 0; this.born = Date.now();
    this.sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    this.sock.on('error', () => {});
    this.sock.on('message', (msg, r) => {
      try { const d = JSON.parse(String(msg)); if (d.magic !== MAGIC || d.id === this.id) return; this.hosts.set(d.id, { host: r.address, port: d.port || PEER_HTTP, since: +d.since || 0, at: Date.now() }); } catch {}
    });
    try { this.sock.bind(PEER_UDP, () => { try { this.sock.setBroadcast(true); } catch {} }); } catch {}
    this.timer = setInterval(() => this.tick(), 1000);
  }
  get hosting() { return !!this.server; }
  better(a, b) { return a.since < b.since || (a.since === b.since && a.id < b.id); } // a được ưu tiên làm chủ hơn b
  leader() {
    let L = null;
    for (const [id, h] of this.hosts) { const c = { id, ...h }; if (!L || this.better(c, L)) L = c; }
    return L;
  }
  tick() {
    const now = Date.now();
    for (const [id, h] of this.hosts) if (now - h.at > 5000) this.hosts.delete(id);
    const active = now - this.lastUse < 30000; // chỉ tham gia khi đang mở IT Island
    if (!active || this.teacherOnline()) { if (this.hosting) this.stopHost(); return; }
    const L = this.leader();
    if (this.hosting) {
      if (L && this.better(L, { id: this.id, since: this.since })) this.stopHost(); // có máy làm chủ trước mình → nhường
      else this.beacon();
    } else if (!L && now - this.born > 3500 + (parseInt(this.id.slice(0, 2), 16) % 20) * 100) this.startHost();
  }
  startHost() {
    if (this.server) return;
    const srv = http.createServer((req, res) => {
      const json = (c, v) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(v)); };
      if (req.method === 'GET' && req.url === '/ping') return json(200, { ok: true, magic: MAGIC, id: this.id });
      if (req.method !== 'POST' || req.url !== '/world') return json(404, { ok: false });
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 200000) req.destroy(); });
      req.on('end', () => { let d; try { d = JSON.parse(body); } catch { return json(400, { ok: false }); } json(200, this.engine.worldSync(d)); });
    });
    srv.on('error', () => { this.stopHost(); this.born = Date.now() + 10000; }); // cổng bận → thôi làm chủ một lúc
    srv.listen(PEER_HTTP, '0.0.0.0');
    this.server = srv; this.since = Date.now(); this.beacon();
  }
  stopHost() { if (this.server) { try { this.server.close(); } catch {} } this.server = null; this.since = 0; }
  beacon() {
    const msg = Buffer.from(JSON.stringify({ magic: MAGIC, id: this.id, port: PEER_HTTP, since: this.since }));
    for (const ip of lanIPs()) { try { this.sock.send(msg, PEER_UDP, bcast(ip.address, ip.netmask)); } catch {} }
    try { this.sock.send(msg, PEER_UDP, '255.255.255.255'); } catch {}
  }
  // gọi từ IT Island khi không có máy giáo viên
  async sync(d) {
    this.lastUse = Date.now();
    if (this.hosting) { const r = this.engine.worldSync(d); return { ...r, via: 'lan', peer: 'host' }; }
    const L = this.leader();
    if (!L) return { ok: false, via: 'off', peer: 'search' };
    try { const r = await post(L.host, L.port, '/world', d, 2500); return { ...r, via: 'lan', peer: 'client' }; }
    catch { return { ok: false, via: 'off', peer: 'search' }; }
  }
  status() { return { hosting: this.hosting, leader: this.leader(), id: this.id }; }
  close() { clearInterval(this.timer); this.stopHost(); try { this.sock.close(); } catch {} }
}

function post(host, port, p, body, timeout) {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(JSON.stringify(body));
    const req = http.request({ host, port, path: p, method: 'POST', timeout, headers: { 'Content-Type': 'application/json', 'Content-Length': data.length } }, (res) => {
      let s = ''; res.on('data', (c) => (s += c)); res.on('end', () => { try { resolve(JSON.parse(s)); } catch { reject(new Error('bad')); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject); req.write(data); req.end();
  });
}

module.exports = { WorldPeer, PEER_HTTP, PEER_UDP };
