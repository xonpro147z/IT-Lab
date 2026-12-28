// UI Preview Studio – CHỈ dùng khi phát triển, không nằm trong bộ cài và không có nút nào trong app dẫn tới đây.
// Chạy: node tools/ui-studio/serve.js   rồi mở http://127.0.0.1:8790
// Trang nào mở kèm ?studio=… thì được chèn mock.js: dữ liệu giả, bộ nhớ tạm trong RAM, không đụng dữ liệu thật và không gọi mạng.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), PORT = +process.env.PORT || 8790;
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', wasm: 'application/wasm', glb: 'model/gltf-binary' };
const OK = /^(src|tools\/ui-studio|build)\//; // chỉ phục vụ mã giao diện; cloud.json, .env… không đọc được
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'); let p = decodeURIComponent(u.pathname).slice(1) || 'tools/ui-studio/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT + path.sep) || !OK.test(path.relative(ROOT, f).replace(/\\/g, '/'))) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, b) => {
    if (e) { r.writeHead(404); return r.end(); }
    if (/\.html$/.test(f) && u.searchParams.has('studio')) b = Buffer.from(b.toString().replace(/<head>/i, '<head><script src="/tools/ui-studio/mock.js"></script>').replace(/"hold"/.test(u.searchParams.get('studio')) ? '<script type="module" src="world.js"></script>' : /$^/, "<script>addEventListener('load', () => ldStep(3, 'Đang nạp cảnh quanh em…'))</script>"));
    r.writeHead(200, { 'content-type': T[path.extname(f).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`UI Studio: http://127.0.0.1:${PORT}`));
