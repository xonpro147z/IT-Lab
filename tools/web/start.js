// Chạy IT Island trên trình duyệt mà không cần Electron: npm run start:lan
// node tools/web/start.js [--port 3000] [--data thư-mục] [--demo số học sinh thử]
const path = require('path'), os = require('os'), fs = require('fs'), { TeacherServer } = require('../../lan'), { Accounts } = require('../../accounts'), { WebServer } = require('../../web');
const A = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, dir = path.resolve(A('data', process.env.THL_DATA || path.join(os.homedir(), '.it-island-web')));
fs.mkdirSync(dir, { recursive: true }); const t = new TeacherServer(dir, () => {}); t.acc = new Accounts(dir, { cloudConf: { get: () => null } });
const n = +A('demo', 0); if (n && !t.acc.list().list.length) t.acc.save({ school: 'Trường thử', list: Array.from({ length: Math.min(60, n) }, (_, i) => ({ u: 'hs' + (i + 1), name: 'Học Sinh ' + (i + 1), cls: '6A', pw: '123456' })) });
const w = new WebServer(t, { ver: require('../../package.json').version }); w.dev = process.argv.includes('--dev'); if (process.env.THL_HOSTS) w.c.hosts = process.env.THL_HOSTS.toLowerCase().split(',').map((x) => x.trim());
(async () => { const i = await w.start(+A('port', process.env.PORT || 0)); if (!i.on) { console.error('Chưa mở được máy chủ web: ' + i.err); process.exit(1); } if (process.argv.includes('--desktop')) t.start(); /* nhận cả app desktop ở cổng 47123 */ console.log(`IT Island đang chạy.\nHọc sinh mở: ${i.url}\nMáy này mở: http://localhost:${i.port}\nDữ liệu: ${dir}${n ? `\nTài khoản thử: hs1 đến hs${Math.min(60, n)}, mật khẩu 123456` : ''}`); if (process.send) process.send(i); })();
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { try { t.flushRes(); } catch {} process.exit(0); });
module.exports = { t, w };
