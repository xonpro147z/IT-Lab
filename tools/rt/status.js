// Xem nhanh máy chủ thử (npm run rt:server) đang thế nào
require('http').get({ host: '127.0.0.1', port: (+process.argv[2] || 47199) + 1, path: '/metrics' }, (r) => { let s = ''; r.on('data', (c) => (s += c)); r.on('end', () => console.log(s)); }).on('error', () => { console.error('Chưa có máy chủ thử nào đang chạy. Mở bằng: npm run rt:server'); process.exit(1); });
