// Mô phỏng cân bằng IT Coin bằng đúng mã đang chạy thật (eco.js), thời gian giả. ĐÂY LÀ SỐ MÔ PHỎNG, không phải số đo ở lớp học.
// npm run eco:sim [-- --runs 40 --json tệp]
const fs = require('fs'), os = require('os'), path = require('path'), { Economy, D } = require('../../eco');
const A = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, RUNS = +A('runs', 40), DAY = 864e5, T0 = new Date(2026, 8, 7, 8).getTime();
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
// Giả định mỗi tuần: ls bài giảng, qz bài ôn mới, ts bài thầy cô giao, gv xác suất được khen 20 Coin, gm số trận trò chơi, full xác suất đúng hết; from: tuần bắt đầu vào lớp
const P = {
  'Học 1 buổi mỗi tuần': { ls: 1, qz: 1, ts: 0.5, gv: 0.2, gm: 3, full: 0.1 },
  'Học 2 buổi mỗi tuần': { ls: 2, qz: 1.5, ts: 1, gv: 0.3, gm: 5, full: 0.15 },
  'Hoàn thành bài đều': { ls: 2, qz: 2, ts: 1, gv: 0.5, gm: 4, full: 0.35 },
  'Ít chơi trò chơi': { ls: 2, qz: 1.5, ts: 1, gv: 0.3, gm: 0.5, full: 0.15 },
  'Chỉ chơi trò chơi': { ls: 0, qz: 0, ts: 0, gv: 0, gm: 25, full: 0 },
  'Vào lớp từ tuần 9': { ls: 2, qz: 1.5, ts: 1, gv: 0.3, gm: 5, full: 0.15, from: 8 },
};
const WK = [1, 4, 8, 16, 32], GOAL = { 'món nhỏ (60)': 60, 'mũ (150)': 150, 'xe đạp, scooter (600)': 600, 'xe máy (1.000)': 1000, 'ô tô (2.000)': 2000 }, n = (x) => Math.floor(x) + (rnd() < x % 1 ? 1 : 0);
const total = [...Object.values(D.PRICES).flatMap(Object.values), ...Object.values(D.SHOP).flatMap((o) => Object.values(o).map((x) => x[0]))], ALL = total.reduce((a, b) => a + b, 0);
(async () => {
  const out = {}; for (const [name, p] of Object.entries(P)) {
    const U = Array.from({ length: RUNS }, (_, i) => ({ u: 'sv' + i, name: 'Em ' + i, cls: 'X', school: '', created: i + 1 })), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecosim-')); let t = T0; const E = new Economy({ dir, acc: { list: () => ({ list: U }), find: (u) => U.find((x) => x.u === u) }, now: () => t, io: { promises: { open: async () => ({ appendFile: async () => {}, datasync: async () => {}, close: async () => {} }) } } }); // không cần ghi đĩa khi mô phỏng
    const at = {}, first = Object.fromEntries(Object.keys(GOAL).map((k) => [k, []])); let id = 0;
    for (let w = 0; w < 32; w++) { for (const { u } of U) { if (w < (p.from || 0)) continue; const set = (due) => ({ id: 's' + ++id, title: 'Bài', due, qs: Array(10).fill({}) }), jobs = [];
      for (let i = n(p.ls); i--;) jobs.push(async () => { const s = { id: 'l' + ++id, title: 'Bài giảng', slides: Array(12).fill({}) }; await E.lesson(u, s, 'open'); t += 7e4; await E.lesson(u, s, 'done'); });
      for (let i = n(p.qz); i--;) jobs.push(() => E.result({ u, graded: 'host', total: 10, score: rnd() < p.full ? 1000 : 800 }, set())); for (let i = n(p.ts); i--;) jobs.push(() => E.result({ u, graded: 'host', total: 10, score: rnd() < p.full ? 1000 : 800 }, set('2030-01-01'))); if (rnd() < p.gv) jobs.push(() => E.grant({ id: 'dot-sim-' + ++id, users: [u], a: 20, r: 'x' }, 'gv', () => true));
      for (let i = n(p.gm); i--;) jobs.push(() => E.match('m' + ++id, 'x', [{ u, win: rnd() < 0.4 }, { u: 'khach' }])); const t1 = T0 + w * 7 * DAY; let i = 0; for (const j of jobs) { t = t1 + (i++ % 5) * DAY + i * 9e4; await j(); }
      const b = E.view(u).in; for (const [k, v] of Object.entries(GOAL)) if (b >= v && !first[k].some((x) => x[0] === u)) first[k].push([u, w + 1 - (p.from || 0)]); }
      if (WK.includes(w + 1)) { const W = U.map((x) => E.wal(x.u)).filter(Boolean), g = W.reduce((a, x) => a + x.tx.filter((y) => D.GAME.includes(y.s)).reduce((q, y) => q + y.a, 0), 0), s = W.reduce((a, x) => a + x.in, 0); at[w + 1] = { avg: Math.round(s / RUNS), game: s ? Math.round((g / s) * 100) : 0, share: Math.round((s / RUNS / ALL) * 100) }; } }
    out[name] = { at, first: Object.fromEntries(Object.entries(first).map(([k, v]) => [k, v.length < RUNS / 2 ? null : v.map((x) => x[1]).sort((a, b) => a - b)[Math.floor(RUNS / 2)]])), ok: !E.verify().bad.length }; fs.rmSync(dir, { recursive: true }); }
  console.log(`Số MÔ PHỎNG, ${RUNS} học sinh giả mỗi nhóm. Cả cửa hàng: ${total.length} món, ${ALL.toLocaleString('vi-VN')} Coin.\n`);
  console.log('| Nhóm học sinh | ' + WK.map((w) => `Tuần ${w}`).join(' | ') + ' | Từ trò chơi (tuần 16) | Mua được (tuần 32) |\n|---|' + '---|'.repeat(WK.length + 2)); for (const [k, o] of Object.entries(out)) console.log(`| ${k} | ${WK.map((w) => o.at[w].avg.toLocaleString('vi-VN')).join(' | ')} | ${o.at[16].game}% | ${o.at[32].share}% |`);
  console.log('\n| Tuần học đầu tiên đủ Coin (trung vị) | ' + Object.keys(GOAL).join(' | ') + ' |\n|---|' + '---|'.repeat(5)); for (const [k, o] of Object.entries(out)) console.log(`| ${k} | ${Object.values(o.first).map((x) => (x === null ? 'chưa đủ sau 32 tuần' : x)).join(' | ')} |`);
  const f = A('json'); if (f) fs.writeFileSync(f, JSON.stringify(out, null, 1)); if (Object.values(out).some((o) => !o.ok)) process.exit(1);
})();
