// MÔ PHỎNG một trận Rung chuông vàng cả lớp trên MỘT máy. Mỗi học sinh là một bộ kết nối mạng riêng (vị trí trên đảo, WebSocket, phòng thi) chạy đúng mã máy chủ thật; không có đồ hoạ, không phải 48 máy tính thật.
// --mode race: cả lớp chạy Đua xe kiến thức (chia 4 đội), quãng đường được tính lại độc lập.
// node tools/quiz/load.js --n 48 --q 10 [--mode race] [--nokill] [--json tệp]
// Tự kiểm: ai còn trên sàn (tính độc lập với máy chủ), không lộ đáp án, tắt nóng máy thầy cô giữa câu rồi mở lại, kết quả và Coin chỉ ghi một lần.
const { fork } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const A = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--') ? true : +process.argv[i + 1] || process.argv[i + 1]; };
if (process.argv[2] === 'child') {
  require('../rt/server.js').boot(+process.argv[3], 64, process.argv[4]).then((S) => {
    const T = S.T; let c0 = process.cpuUsage(), t0 = Date.now(); if (T.arena) T.realtime();
    process.on('message', async ({ i, op, a }) => { let r = null;
      if (op === 'create') r = T.arenaCreate(a).code; if (op === 'next') r = T.arenaNext(); if (op === 'pause') r = T.arenaPause(a); if (op === 'op') r = T.arenaOp(...a); if (op === 'end') r = T.arenaEnd(); if (op === 'state') r = T.arenaTeacherState();
      if (op === 'cpu') { const c = process.cpuUsage(c0); r = { cpu: +(((c.user + c.system) / 1000 / (Date.now() - t0)) * 100).toFixed(1), mem: Math.round(process.memoryUsage().rss / 1048576) }; c0 = process.cpuUsage(); t0 = Date.now(); }
      if (op === 'done') { T.flushRes(); const E = T.economy(); r = { results: T.results.length, err: T.ecoErr, bal: E ? E.overview(() => true).map((x) => x.bal) : null }; } process.send({ i, r: r === undefined ? null : JSON.parse(JSON.stringify(r)) }); });
    process.on('disconnect', () => process.exit()); process.send({ up: S.port });
  });
} else main().catch((e) => { console.error(e); process.exit(2); });

async function main() {
  const { Bot, zz } = require('../rt/bot.js'), race = A('mode', 'bell') === 'race', n = +A('n', 48), nq = +A('q', 10), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-')); let ch, port = 0, id = 0; const wait = new Map();
  const up = () => new Promise((ok) => { ch = fork(__filename, ['child', String(port), dir], { stdio: 'inherit' }); ch.on('message', (m) => { if (m.up) { port = m.up; ok(); } else { wait.get(m.i)(m.r); wait.delete(m.i); } }); }), ask = (op, a) => new Promise((ok) => { wait.set(++id, ok); ch.send({ i: id, op, a }); });
  const pc = (L, q) => { const s = [...L].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; }, bad = [];
  await up(); const QS = Array.from({ length: nq }, (_, i) => ({ id: 'c' + i, t: 'one', q: 'Câu thử ' + (i + 1), o: ['A', 'B', 'C', 'D'], a: (i * 7) % 4, e: 'LỜI GIẢI ' + i })), key = new Map(QS.map((q) => [q.id, q.a]));
  const B = Array.from({ length: n }, (_, i) => new Bot(i, { port })); await Promise.all(B.map(async (b, i) => { await zz(i * 20); await b.start(); }));
  const code = await ask('create', { title: 'Thử tải', mode: race ? 'race' : 'bell', teams: race ? 4 : 0, qs: QS, time: 12, lives: 1, rescues: 1 }); await zz(300); const inv = B.filter((b) => b.ar && b.ar.code === code).length;
  const ms = [], am = [], bytes = []; let again = 0, polls = 0, fails = 0, leaks = 0, back = []; const did = new Map(); // did: câu → Map(pid → đúng?)
  const get = (b, p) => new Promise((ok, no) => { const t = process.hrtime.bigint(), r = require('http').get({ host: '127.0.0.1', port, path: p, agent: false, timeout: 3000, headers: { 'x-thl-tok': b.tok || '' } }, (s) => { let x = ''; s.setEncoding('utf8'); s.on('data', (c) => (x += c)); s.on('end', () => { ms.push(Number(process.hrtime.bigint() - t) / 1e6); bytes.push(x.length); try { ok([JSON.parse(x), x]); } catch (e) { no(e); } }); }); r.on('timeout', () => r.destroy()); r.on('error', no); });
  const join = async (b) => { const r = await b.post('/api/arena/join', { code }); if (!r.ok) bad.push('không vào được: ' + r.msg); b.pid = r.pid; };
  await Promise.all(B.map(join)); if (new Set(B.map((b) => b.pid)).size !== n) bad.push('trùng chỗ ngồi');
  B.forEach((b, i) => (async () => {
    await zz((i * 500) / n); b.qi = -1; while (!b.fin) { const t0 = Date.now();
      try { const [s, raw] = await get(b, `/api/arena/state?code=${code}&pid=${b.pid}${b.rv ? '&rv=' + b.rv : ''}`); polls++; if (b.lost) { back.push(Date.now() - b.lost); b.lost = 0; } if (!s.ok) { bad.push(`em ${i}: ${s.msg}`); return; } b.rv = s.rv || b.rv; b.st = s;
        if (s.phase === 'question' && (raw.includes('LỜI GIẢI') || (s.q && s.q.a !== undefined) || (s.me.answered && s.me.last))) leaks++;
        if (s.phase === 'question' && s.q && !s.paused && (b.qi !== s.qi || (b.sentAt && !s.me.answered && Date.now() - b.sentAt > 1500))) { if (b.qi === s.qi) again++; else b.pick = Math.random() < 0.82; b.qi = s.qi; b.sentAt = 0; const ok = b.pick, ans = ok ? key.get(s.q.id) : (key.get(s.q.id) + 1) % 4, qi = s.qi; setTimeout(async () => { for (let k = 0; k < 40; k++) { const t = Date.now(); try { const r = await b.post('/api/arena/answer', { code, pid: b.pid, qi, ans }); if (r.auth) { const g = await b.post('/api/login', { u: 'thu' + i, h: 'h' + i }); b.tok = g.tok; continue; } if (r.ok) { am.push(Date.now() - t); if (!did.has(qi)) did.set(qi, new Map()); did.get(qi).set(b.pid, ok); b.sentAt = Date.now(); } if (r.ok || !r.paused) return; } catch {} await zz(500); } }, 300 + Math.random() * 5000); }
      } catch { fails++; b.lost = b.lost || Date.now(); } await zz(Math.max(20, 500 - (Date.now() - t0))); }
  })());
  await zz(1500); await ask('cpu'); let alive = new Set(B.map((b) => b.pid)), kill = 0, cpu = [], mem = 0, used = false;
  const run = new Map(B.map((b) => [b.pid, { m: 0, st: 0 }])); // Đua xe: quãng đường tối thiểu và tối đa em phải có
  for (let k = 0; k < nq; k++) {
    await ask('next'); if (k === 3 && !A('nokill')) { await zz(5500); ch.kill('SIGKILL'); await zz(3000); await up(); await zz(200); const s = await ask('state'); kill = 1; if (!s || !s.paused || s.qi !== 3 || s.players.length !== n) bad.push('mở lại mất trận'); await zz(3500); await ask('pause', false); await ask('cpu'); }
    let s; do { await zz(200); s = await ask('state'); } while (s.phase === 'question'); const c = await ask('cpu'); cpu.push(c.cpu); mem = Math.max(mem, c.mem);
    if (race) {
      const D = did.get(k) || new Map(); for (const p of s.players) { const q = run.get(p.pid), ok = !!D.get(p.pid), d = p.score - q.m; q.st = ok ? q.st + 1 : 0; const lo = 100 + Math.min(20, 5 * Math.max(0, q.st - 1)); if (ok ? d < lo || d > lo + 20 : d) bad.push(`câu ${k + 1}: ${p.name} chạy ${d} m, đúng=${ok}`); q.m = p.score; }
      await zz(700); const want = JSON.stringify(B[0].st.pos); if (B.some((b) => JSON.stringify(b.st.pos) !== want)) bad.push(`câu ${k + 1}: các máy thấy khác nhau`); if (B.some((b) => b.st.me.score !== run.get(b.pid).m)) bad.push(`câu ${k + 1}: có máy hiện sai quãng đường`); continue;
    }
    const D = did.get(k) || new Map(), right = [...alive].filter((p) => D.get(p)); if (right.length) alive = new Set(right); const got = new Set(s.players.filter((p) => p.alive).map((p) => p.pid)); if (got.size !== alive.size || [...alive].some((p) => !got.has(p))) bad.push(`câu ${k + 1}: trên sàn ${got.size}, tính lại ${alive.size}`);
    if (!used && alive.size < n * 0.35) { used = true; const r = await ask('op', ['rescue', 'all']); alive = new Set(r.players.map((p) => p.pid)); await zz(900); if (B.some((b) => !b.st.me.alive)) bad.push('cứu trợ chưa tới đủ máy'); } else await zz(700);
    if (B.some((b) => b.st.st !== B[0].st.st)) bad.push(`câu ${k + 1}: các máy thấy khác nhau`);
  }
  await ask('next'); await zz(1200); const e = await ask('state'), avg = (t) => { const M = e.players.filter((p) => p.team === t); return M.reduce((x, p) => x + run.get(p.pid).m, 0) / M.length; }, T = race ? [0, 1, 2, 3].map(avg) : [], topT = Math.max(...T), wt = T.filter((x) => x === topT).length === 1 ? T.indexOf(topT) : null; if (race) { if (e.race.win.team !== wt) bad.push('đội thắng sai'); alive = new Set(wt === null ? [] : e.players.filter((p) => p.team === wt).map((p) => p.pid)); }
  const win = race ? new Set(alive) : new Set(e.bell.win); if (win.size !== alive.size || [...alive].some((p) => !win.has(p))) bad.push('danh sách thắng sai'); if (B.some((b) => b.st.phase !== 'end' || !!b.st.me.win !== win.has(b.pid))) bad.push('có máy chưa thấy đúng kết quả');
  B.forEach((b) => (b.fin = true)); await zz(700); await ask('end'); await zz(800); const d1 = await ask('done'); ch.kill('SIGKILL'); await zz(300); await up(); await ask('end'); await zz(500); const d2 = await ask('done'); if (d1.results !== n || d2.results !== n) bad.push(`kết quả ghi ${d1.results}, ${d2.results}`); if (JSON.stringify(d1.bal) !== JSON.stringify(d2.bal)) bad.push('Coin đổi sau khi mở lại'); if (d1.bal && d1.bal.slice(0, n).some((x) => !x)) bad.push('có em chưa nhận Coin');
  if (leaks) bad.push(`lộ đáp án ${leaks} lần`); if (inv !== n) bad.push(`lời mời tới ${inv}/${n}`);
  const out = { loai: 'MÔ PHỎNG trên một máy', cheDo: race ? 'race' : 'bell', n, cau: nq, tatNong: kill, guiLaiSauKhiMat: again, loiMoi: inv, hoiTrangThai: polls, trangThaiMs: { p50: +pc(ms, 0.5).toFixed(1), p95: +pc(ms, 0.95).toFixed(1), p99: +pc(ms, 0.99).toFixed(1) }, dapAnMs: { n: am.length, p50: pc(am, 0.5), p95: pc(am, 0.95) }, moiLanKB: { tb: +(bytes.reduce((a, b) => a + b, 0) / bytes.length / 1024).toFixed(2), max: +(Math.max(...bytes) / 1024).toFixed(1) }, mayChuCPU: { tb: +(cpu.reduce((a, b) => a + b, 0) / cpu.length).toFixed(1), max: Math.max(...cpu) }, mayChuMB: mem, noiLaiMs: back.length ? { p50: pc(back, 0.5), max: Math.max(...back) } : null, thang: win.size, coin: d1.bal ? [Math.min(...d1.bal.slice(0, n)), Math.max(...d1.bal)] : d1.err || null, loi: bad };
  console.log(JSON.stringify(out, null, 1)); if (A('json')) fs.writeFileSync(A('json'), JSON.stringify(out, null, 1)); B.forEach((b) => { b.fin = true; b.stop(); }); fs.rmSync(dir, { recursive: true, force: true }); process.exit(bad.length ? 1 : 0);
}
