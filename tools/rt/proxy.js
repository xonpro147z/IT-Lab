// Đường mạng giả nằm giữa máy học sinh thử và máy chủ: thêm trễ, độ rung, ngắt. TCP giữ thứ tự nên gói sau không vượt gói trước.
const net = require('net');
function proxy(to, o = {}) {
  const S = new Set(), srv = net.createServer((a) => {
    if (o.down) return a.destroy(); const b = net.connect(to, '127.0.0.1'); a.setNoDelay(true); b.setNoDelay(true); const pr = { a, b }; S.add(pr); const end = () => { S.delete(pr); a.destroy(); b.destroy(); }; for (const x of [a, b]) { x.on('error', () => {}); x.on('close', () => setTimeout(end, o.down ? 0 : (o.lat || 0) + (o.jit || 0) + 30)); } // chờ phần đang trễ tới nơi rồi mới đóng đầu kia
    const pipe = (x, y) => { let at = 0; x.on('data', (d) => { if (o.down) return; const t = Date.now(), w = Math.max(at, t + (o.lat || 0) / 2 + Math.random() * (o.jit || 0)); at = w; setTimeout(() => { if (!o.down && !y.destroyed) y.write(d); }, w - t); }); }; pipe(a, b); pipe(b, a);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ port: srv.address().port, o, cut() { o.down = true; for (const p of S) { p.a.destroy(); p.b.destroy(); } }, silent() { o.down = true; }, up() { o.down = false; }, close() { srv.close(); for (const p of S) p.a.destroy(); } })));
}
module.exports = { proxy };
