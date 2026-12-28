// Mở nhiều học sinh mô phỏng nối vào một máy chủ đang chạy. Dùng để thử trên MẠNG LAN THỬ NGHIỆM của phòng máy, đừng chạy trong giờ học.
// node tools/rt/students.js --n 10 [--host 192.168.1.10] [--port 47199] [--khach]   --khach: vào ứng dụng giáo viên chưa nhập tài khoản học sinh nào
const { Bot, zz } = require('./bot.js'), A = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--') ? true : process.argv[i + 1]; };
(async () => {
  const n = Math.min(60, +A('n', 10)), host = String(A('host', '127.0.0.1')), port = +A('port', 47199), guest = !!A('khach', false); if (!/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(host)) { console.error('Chỉ chạy trong mạng LAN.'); process.exit(1); }
  const B = Array.from({ length: n }, (_, i) => new Bot(i, { host, port, guest })); for (const b of B) { b.start(); await zz(40); } await zz(2500); const up = B.filter((b) => b.c.st === 'ok' || b.c.st === 'slow').length; console.log(`${up}/${n} học sinh mô phỏng đã nối${up ? '' : '. ' + (B[0].c.err === 'HTTP 401' ? 'Máy này có danh sách tài khoản nên không nhận khách.' : 'Kiểm tra địa chỉ và cổng.')}`); if (!up) process.exit(1);
  // tự vào phòng đang chờ, tự sẵn sàng: thầy cô hoặc một máy thật mở phòng là có bạn chơi cùng
  setInterval(() => { for (const b of B) { if (b.room) { b.want = b.room.g; if (b.room.ph !== 'play' && !b.room.seats.find((s) => s.p === b.c.wel.p)?.ready) b.c.cmd('ready', { on: true }); if (b.room.g === 'ball' && !b.fd) { b.fd = true; b.c.cmd('field', { f: b.room.opt.f }); } } } }, 1000);
  setInterval(async () => { const b = B.find((x) => x.c.c && !x.room); if (!b) return; b.c.cmd("sync"); }, 4000); for (const b of B) { const on = b.on.bind(b); b.on = (m) => { on(m); if (m.t === 'ls' && !b.room) { const r = m.l.find((x) => x.ph !== 'play' && x.n < x.max); if (r) setTimeout(() => !b.room && b.c.cmd('join', { r: r.id }), Math.random() * 3000); } }; }
  process.on('SIGINT', () => { B.forEach((b) => b.stop()); setTimeout(() => process.exit(), 300); });
})();
