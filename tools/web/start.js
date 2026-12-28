// Chạy IT Island trên trình duyệt mà không cần Electron: npm run start:lan
// node tools/web/start.js [--port 3000] [--data thư-mục] [--acc danh-sach.csv] [--demo số học sinh thử] [--desktop: nhận cả app desktop] [--dev]
// Biến môi trường khi đặt lên máy chủ: PORT, THL_DATA, THL_HOSTS (tên miền được phép, cách nhau dấu phẩy), THL_PROXY=1 (đứng sau máy chủ HTTPS)
const path = require('path'), os = require('os'), fs = require('fs'), { TeacherServer } = require('../../lan'), { Accounts } = require('../../accounts'), { WebServer } = require('../../web');
const A = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes('--' + k), dir = path.resolve(A('data', process.env.THL_DATA || path.join(os.homedir(), '.it-island-web')));
fs.mkdirSync(dir, { recursive: true }); const t = new TeacherServer(dir, () => {}); t.acc = new Accounts(dir, { cloudConf: { get: () => null } });
// danh sách học sinh: mỗi dòng "tên đăng nhập,họ tên,lớp,mật khẩu". Chạy lại với tệp mới thì thêm hoặc đổi mật khẩu, không xoá ai
const csv = A('acc', ''); if (csv) { const N = fs.readFileSync(csv, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.split(/[,;\t]/).map((x) => x.trim())).filter((c) => /^[a-z0-9]{3,40}$/i.test(c[0]) && c[3]).map(([u, name, cls, pw]) => ({ u: u.toLowerCase(), name, cls, pw })), O = t.acc.list(); if (!N.length) { console.error('Tệp danh sách không có dòng nào hợp lệ. Mỗi dòng cần: tên đăng nhập,họ tên,lớp,mật khẩu'); process.exit(1); } const r = t.acc.save({ school: O.school || A('truong', ''), list: [...O.list.filter((a) => !N.some((b) => b.u === a.u)), ...N] }); if (r && r.ok === false) { console.error(r.msg); process.exit(1); } console.log(`Đã nhận ${N.length} tài khoản từ ${path.basename(csv)}`); }
const n = +A('demo', 0); if (n && !t.acc.list().list.length) t.acc.save({ school: 'Trường thử', list: Array.from({ length: Math.min(60, n) }, (_, i) => ({ u: 'hs' + (i + 1), name: 'Học Sinh ' + (i + 1), cls: '6A', pw: '123456' })) });
const w = new WebServer(t, { ver: require('../../package.json').version }); w.dev = has('dev'); w.proxy = !!process.env.THL_PROXY; if (process.env.THL_HOSTS) w.c.hosts = process.env.THL_HOSTS.toLowerCase().split(',').map((x) => x.trim());
(async () => {
  const i = await w.start(+A('port', process.env.PORT || 0)); if (!i.on) { console.error('Chưa mở được máy chủ web: ' + i.err); process.exit(1); } if (has('desktop')) t.start();
  console.log(`IT Island đang chạy. Giữ cửa sổ này mở.\nHọc sinh mở: ${i.url}\nMáy này mở: ${i.secure ? 'https' : 'http'}://localhost:${i.port}\nDữ liệu: ${dir}\nTài khoản: ${t.acc.list().list.length}${n ? ` (thử: hs1 đến hs${Math.min(60, n)}, mật khẩu 123456)` : ''}`); if (process.send) process.send(i);
})();
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { try { t.flushRes(); } catch {} process.exit(0); });
module.exports = { t, w };
