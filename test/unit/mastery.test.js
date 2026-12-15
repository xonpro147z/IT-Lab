// Đỉnh cao tinh thông: máy GV quyết định độ cao, trạm nghỉ, dây bảo hiểm, câu sai quay lại, lên đỉnh theo mục tiêu %
const { test } = require('node:test'); const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path'); const { TeacherServer } = require('../../lan.js');
const qs = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'Câu ' + i, o: ['a', 'b'], a: 0 }));
function game(opts) {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'm')), () => {});
  const A = T.arenaCreate({ title: 't', qs, mode: 'mastery', dur: 5, ...opts }); const j = T.arenaJoin({ code: A.code, name: 'An', class: '7A' });
  T.arenaNext(); let seq = 0;
  const me = () => T.arenaStudentState(A.code, j.pid).me;
  const answer = (ok) => { const m = me(); T.arenaAnswer({ code: A.code, pid: j.pid, qi: ++seq, ans: { k: 'a', i: m.cur, a: ok ? 0 : 1 } }); return me(); };
  const act = (ans) => T.arenaAnswer({ code: A.code, pid: j.pid, qi: ++seq, ans }); const P = () => T.arena.players.get(j.pid);
  return { T, me, answer, act, P };
}
test('số câu theo GV chọn, đáp án không gửi xuống HS', () => {
  const G = game({ nq: 8 }); const m = G.me();
  assert.strictEqual(m.total, 8); assert.strictEqual(m.need, 8); assert.ok(m.q && m.q.a === undefined);
});
test('5 chặng: trạm nghỉ 20/40/60/80%, phải chọn vật phẩm trước khi trả lời tiếp; vật phẩm không tăng độ cao', () => {
  const G = game({ nq: 10 }); let m;
  m = G.answer(true); m = G.answer(true); assert.strictEqual(m.cp, 1); assert.ok(m.pend && m.pend.t === 'rest' && m.pend.opts.length === 3 && !m.pend.opts.includes('hint')); // GV chưa bật gợi ý
  const mast = m.mast; assert.strictEqual(G.act({ k: 'a', i: m.cur, a: 0 }).ok, false);
  for (const it of ['oxy', 'rope', 'compass', 'shield', 'gift', 'game']) { G.P().pend = { t: 'rest', opts: [it, it, it] }; G.act({ k: 'rest', c: 0 }); if (it === 'game') { assert.strictEqual(G.P().pend.t, 'game'); G.act({ k: 'game', r: 5 }); } }
  m = G.me(); assert.ok(!m.pend && m.mast === mast && m.rope && m.shield && m.boost === 3 && m.games === 1);
});
test('câu sai: quay lại sau 2 câu, −40 điểm (khiên chặn), dây leo giữ chuỗi; lưu riêng đúng lần đầu và làm lại', () => {
  const G = game({ nq: 10 }); let m = G.answer(true); const s0 = m.score;
  G.P().shield = 1; G.P().rope = 1; m = G.answer(false); assert.ok(m.last.shield && m.last.saved && m.score === s0 && m.last.retry);
  m = G.answer(false); assert.strictEqual(m.score, s0 - 40); const wrongQ = G.P().queue[2];
  m = G.answer(true); m = G.answer(true); if (G.P().pend) G.act({ k: 'rest', c: 0 }); m = G.me();
  assert.strictEqual(m.wrongN, 2); assert.strictEqual(m.firstN, m.retryN ? m.answered - m.retryN : m.answered); assert.ok(m.firstOk <= m.firstN);
});
test('gợi ý (khi GV cho phép) ẩn đúng 1 phương án sai, không bao giờ ẩn đáp án', () => {
  const q4 = Array.from({ length: 6 }, (_, i) => ({ id: 'q' + i, t: 'one', q: 'C' + i, o: ['a', 'b', 'c', 'd'], a: i % 4 }));
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'm')), () => {}); const A = T.arenaCreate({ title: 't', qs: q4, mode: 'mastery', hint: true });
  const j = T.arenaJoin({ code: A.code, name: 'An', class: '7A' }); T.arenaNext(); const P = T.arena.players.get(j.pid); P.hintN = 1; P.hideQ = P.qn;
  const m = T.arenaStudentState(A.code, j.pid).me; assert.strictEqual(m.q.hide.length, 1); assert.notStrictEqual(m.q.hide[0], q4[m.cur].a);
  T.arenaAnswer({ code: A.code, pid: j.pid, qi: 1, ans: { k: 'a', i: m.cur, a: q4[m.cur].a } }); assert.strictEqual(P.hintN, 0);
});
test('lên đỉnh khi đạt mục tiêu 60%: không mở trạm nghỉ ở bước cuối', () => {
  const G = game({ nq: 10, goal: 0.6 }); let m;
  for (let i = 0; i < 6; i++) { m = G.answer(true); if (m.pend) G.act({ k: 'rest', c: 0 }); if (G.P().pend) G.act({ k: 'game', r: 0 }); }
  m = G.me(); assert.ok(m.done && m.mast === 6 && m.need === 6 && m.cp === 4 && !m.pend);
});
test('GV chọn ngọn núi; giá trị lạ về Đỉnh Tuyết', () => {
  const T = new TeacherServer(fs.mkdtempSync(path.join(os.tmpdir(), 'm')), () => {});
  let A = T.arenaCreate({ title: 't', qs, mode: 'mastery', map: 'volcano' }); const j = T.arenaJoin({ code: A.code, name: 'An', class: '7A' });
  assert.strictEqual(T.arenaStudentState(A.code, j.pid).map, 'volcano');
  A = T.arenaCreate({ title: 't', qs, mode: 'mastery', map: '<x>' }); assert.strictEqual(T.arena.map, 'snow');
});
