// Máy chủ lớp để thử, không cần mở ứng dụng giáo viên: đúng mã lan.js + rt-server.js, 60 tài khoản giả, thư mục dữ liệu tạm, chỉ nghe trên 127.0.0.1.
// node tools/rt/server.js [cổng]   Số đo: http://127.0.0.1:<cổng + 1>/metrics
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { TeacherServer } = require('../../lan.js');
function boot(port = 47199, n = 64, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rtsv'))) {
  const T = new TeacherServer(dir, () => {}), L = Array.from({ length: n }, (_, i) => ({ u: 'thu' + i, h: 'h' + i, name: 'Học sinh thử ' + (i + 1), cls: '7A1', school: 'Trường Thử' }));
  T.acc = { list: () => ({ list: L }), find: (u) => L.find((a) => a.u === u), lanLogin: ({ u, h }) => { const a = L.find((x) => x.u === u); return a && a.h === h ? { ok: true, name: a.name, cls: a.cls, school: a.school } : { ok: false }; } };
  const srv = http.createServer((q, r) => T.handle(q, r)); srv.on('upgrade', (q, s, h) => T.realtime().upgrade(q, s, h)); let c0 = process.cpuUsage(), t0 = process.hrtime.bigint();
  const metrics = (reset) => { const c = process.cpuUsage(c0), dt = Number(process.hrtime.bigint() - t0) / 1e3, m = T.realtime().metrics(reset); m.cpu = +(((c.user + c.system) / dt) * 100).toFixed(1); if (reset) { c0 = process.cpuUsage(); t0 = process.hrtime.bigint(); } return m; };
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok({ T, srv, port: srv.address().port, metrics, close() { if (T.rt) T.rt.stop(); srv.close(); srv.closeAllConnections(); } })));
}
module.exports = { boot };
if (require.main === module) boot(+process.argv[2] || 47199).then((S) => {
  if (process.send) { process.on('message', (m) => { const r = m.op === 'metrics' ? S.metrics(m.reset) : S.T.realtime().teacher(m.op, m.a); process.send({ i: m.i, r }); }); process.on('disconnect', () => process.exit()); process.send({ up: S.port }); return; }
  http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(q.url.startsWith('/metrics') ? S.metrics() : S.T.realtime().overview(), null, 1)); }).listen(S.port + 1, '127.0.0.1'); console.log(`Máy chủ thử: 127.0.0.1:${S.port}   số đo: npm run rt:status`);
});
