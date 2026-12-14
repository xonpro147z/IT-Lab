// Kéo co tự làm: đúng thì kéo dây về đội mình (chia theo số người của đội), dây qua vạch thì kết thúc, cả lớp đều lên sân
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { TeacherServer } = require('../../lan.js');

test('kéo co: không chờ GV, đội đúng nhiều kéo thắng, roster đủ cả lớp', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tug-'));
  const T = new TeacherServer(dir, () => {});
  const qs = Array.from({ length: 5 }, (_, i) => ({ t: 'one', q: 'Câu ' + i, o: ['a', 'b'], a: 0 }));
  T.arenaCreate({ title: 'Kéo co', qs, mode: 'tug', dur: 5 });
  const pids = Array.from({ length: 48 }, (_, i) => T.arenaJoin({ code: T.arena.code, name: 'HS ' + i, class: '7A' }, 'ip').pid);
  T.arenaNext(); // bắt đầu: chia đội, vào chơi ngay
  const A = T.arena; assert.equal(A.phase, 'play');
  assert.equal(T.arenaAnswer({ code: A.code, pid: pids[0], qi: 999, ans: { k: 'a', i: A.players.get(pids[0]).cur, a: 0 } }).ok, false); // đang chiếu màn giới thiệu
  A.qStart = Date.now() - 1;
  const team = (k) => pids.filter((id) => A.players.get(id).team === k);
  assert.equal(team(0).length, 24); assert.equal(team(1).length, 24);
  let seq = 1; const ans = (id, right) => { const p = A.players.get(id); return T.arenaAnswer({ code: A.code, pid: id, qi: seq++, ans: { k: 'a', i: p.cur, a: right ? 0 : 1 } }); };
  ans(team(1)[0], false); assert.equal(A.rope, 0); // sai không kéo
  ans(team(0)[0], true); assert.ok(A.rope > 0 && A.rope < 0.01);
  const st = T.arenaStudentState(A.code, team(0)[0]);
  assert.equal(st.roster.length, 48); assert.equal(st.rp.reduce((a, b) => a + b, 0), 1); assert.equal(st.me.team, 0); assert.equal(st.me.pulls, 1);
  for (let r = 0; r < 6 && A.phase === 'play'; r++) for (const id of team(0)) if (A.phase === 'play') ans(id, true);
  assert.equal(A.phase, 'end'); assert.equal(A.win, 0); assert.ok(A.rope >= 1);
  assert.equal(T.arenaStudentState(A.code, team(1)[0]).win, 0);
});

test('học sinh ảo: tự chơi mọi chế độ, không lưu kết quả', () => {
  for (const mode of ['tug', 'classic', 'hacker', 'cafe', 'mastery']) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-'));
    const T = new TeacherServer(dir, () => {});
    const qs = [{ t: 'one', q: 'a', o: ['x', 'y'], a: 0 }, { t: 'order', q: 'b', items: ['1', '2', '3'] }, { t: 'match', q: 'c', L: ['a', 'b'], R: ['A', 'B'], a: [0, 1] }];
    T.arenaCreate({ title: 'Thử', qs, mode, dur: 5 }); T.arenaBots(12, 1); clearInterval(T.arena.botT);
    const A = T.arena; assert.equal(A.players.size, 12);
    T.arenaNext(); if (A.qStart > Date.now()) A.qStart = Date.now() - 1;
    for (let i = 0; i < 60 && A.phase !== 'end'; i++) { T.botTick(); if (!A.self && A.phase === 'reveal') T.arenaNext(); }
    const ps = [...A.players.values()];
    assert.ok(ps.some((p) => p.correct > 0), mode + ': bot có trả lời đúng');
    T.arenaEnd(); assert.equal(T.results.filter((r) => r.mode === 'arena').length, 0, mode + ': không lưu bot');
  }
});
