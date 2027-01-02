// 2.21.1: không mất lượt đã báo nhận khi tiến trình bị tắt nóng, chốt nốt kết quả nếu tắt giữa lúc kết thúc, không cộng hai lần
const { test } = require('node:test'), assert = require('assert'), os = require('os'), fs = require('fs'), path = require('path'), { TeacherServer } = require('../../lan.js'); const dirs = []; test.after(() => dirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));
const Q = (n) => Array.from({ length: n }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'Câu ' + i, o: ['a', 'b', 'c', 'd'], a: i % 4, e: '' })); let seq = 1;
function room(o, n = 2) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keep-')); dirs.push(dir); const T = new TeacherServer(dir, () => {}); T.arenaCreate({ title: 'x', dur: 10, qs: Q(6), ...o }); const P = Array.from({ length: n }, (_, i) => T.arenaJoin({ code: T.arena.code, name: 'Em ' + i, class: '7A' }).pid); T.arenaNext(); T.arena.qStart = Date.now() - 10; return { dir, T, P }; }
const ans = (T, pid, ok = true) => { const m = T.arenaStudentState(T.arena.code, pid).me, a = (T.arena.qs[m.cur] || {}).a; if (a === undefined) return { ok: false }; /* Hacker trúng rương được hack: đang chọn bạn, chưa có câu mới */ return T.arenaAnswer({ code: T.arena.code, pid, qi: ++seq, ans: { k: 'a', i: m.cur, n: m.qn, a: ok ? a : (a + 1) % 4 } }); };
const strip = (A) => JSON.stringify([...A.players.values()]);
for (const mode of ['solo', 'mastery', 'group', 'tug', 'hacker', 'cafe']) test(`${mode}: tắt nóng ngay sau khi báo nhận thì mở lại y nguyên`, () => {
  const X = room({ mode }); if (mode === 'hacker') for (const p of X.T.arena.players.values()) p.pw = p.pwOpts[0]; X.T.arenaKeep(true);
  for (let i = 0; i < 3; i++) for (const p of X.P) { ans(X.T, p, i !== 1); const q = X.T.arena.players.get(p); if (q.pend) { X.T.arenaAnswer({ code: X.T.arena.code, pid: p, qi: ++seq, ans: { k: 'chest', c: 0 } }); } }
  const Y = new TeacherServer(X.dir, () => {}); assert.ok(Y.arena && Y.arena.paused); assert.equal(strip(Y.arena), strip(X.T.arena)); assert.equal(Y.arena.rope, X.T.arena.rope);
});
test('dòng nhật ký ghi dở và dòng của ảnh chụp cũ thì bỏ, phần trước đó vẫn dùng được', () => {
  const X = room({ mode: 'solo' }); ans(X.T, X.P[0]); const want = strip(X.T.arena), f = path.join(X.dir, 'arena-live.log'); fs.appendFileSync(f, '{"id":"cũ","at":1,"P":[{"pid":"x"}]}\n{"id":"' + X.T.keep.id + '","at":2,"P":[{"pi'); assert.equal(strip(new TeacherServer(X.dir, () => {}).arena), want);
});
test('tắt đúng lúc đang chốt kết quả: mở lại tự chốt tiếp, sổ điểm và báo cáo chỉ có một bản', async () => {
  const X = room({ mode: 'solo' }); ans(X.T, X.P[0]); ans(X.T, X.P[1], false); assert.ok(X.T.keep.id && !X.T.keep.err && fs.statSync(X.T.keep.log).size > 0, 'nhật ký phải ghi được: ' + X.T.keep.err); X.T.keep.end('stop'); const Y = new TeacherServer(X.dir, () => {}); for (let i = 0; i < 100 && Y.arena.phase !== 'end'; i++) await new Promise((r) => setTimeout(r, 20)); assert.equal(Y.arena.phase, 'end'); assert.equal(Y.results.length, 2); assert.equal(fs.readdirSync(path.join(X.dir, 'matches')).length, 1); assert.ok(!fs.existsSync(path.join(X.dir, 'arena-live.json')));
  assert.equal(JSON.parse(fs.readFileSync(Y.file)).length, 2, 'sổ điểm đã nằm trên đĩa'); assert.equal(new TeacherServer(X.dir, () => {}).arena, null);
});
test('mời một em ra thì mở lại không thấy em đó; hết giờ thì không nhận đáp án muộn', () => {
  const X = room({ mode: 'solo' }); ans(X.T, X.P[0]); X.T.arenaKick(X.P[1]); assert.equal(new TeacherServer(X.dir, () => {}).arena.players.size, 1); X.T.arena.endAt = Date.now() - 1; const n = X.T.arena.players.get(X.P[0]).answered; assert.equal(ans(X.T, X.P[0]).ok, false); assert.equal(X.T.arena.players.get(X.P[0]).answered, n);
});
