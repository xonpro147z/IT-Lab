const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { readSafe, writeSafe, Ledger } = require('../../safefile'), { TeacherServer, StudentClient } = require('../../lan');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'so-'));
const kq = (o) => ({ id: 'r' + Math.random().toString(36).slice(2), name: 'An', class: '5A', testId: 'T1', mode: 'exam', score: 700, total: 10, correct: 7, at: Date.now(), ...o });
const mo = (d) => { const s = new TeacherServer(d, () => {}); clearTimeout(s._rt); return s; };
test('sổ điểm: bài đã nhận còn nguyên dù chưa kịp gom, dòng ghi dở không làm hỏng dòng sau', () => {
  const f = path.join(tmp(), 'results.json'), a = new Ledger(f); a.load(); a.add({ id: '1' }); a.add({ id: '2' }); fs.appendFileSync(a.log, '\n{"id":"3","na');
  const b = new Ledger(f), L = b.load(); assert.deepEqual(L.map((x) => x.id), ['1', '2']); b.add({ id: '4' }); assert.deepEqual(new Ledger(f).load().map((x) => x.id), ['1', '2', '4']);
  b.pack([...L, { id: '4' }]); assert.ok(!fs.existsSync(b.log)); assert.equal(new Ledger(f).load().length, 3);
});
test('tắt nóng giữa lúc đã gom xong mà chưa xoá nhật ký: không nhân đôi', () => { const f = path.join(tmp(), 'results.json'), a = new Ledger(f); a.load(); a.add({ id: '1' }); fs.writeFileSync(f, '[{"id":"1"}]'); assert.equal(new Ledger(f).load().length, 1); });
test('tệp hỏng: lấy bản dự phòng, giữ lại bản hỏng, không coi như trống', () => { const d = tmp(), f = path.join(d, 'sets.json'); writeSafe(f, [1]); writeSafe(f, [1, 2]); fs.writeFileSync(f, '[1,2'); assert.deepEqual(readSafe(f, []), [1]); assert.ok(fs.readdirSync(d).some((x) => x.includes('.hong-'))); assert.deepEqual(readSafe(path.join(d, 'khac.json'), 'moi'), 'moi'); });
test('máy thầy cô: bài báo đã nhận có ngay trên đĩa', () => { const d = tmp(), s = mo(d), r = kq(); s.addResult(r, 'lan'); clearTimeout(s._rt); s._rt = null; assert.ok(new Ledger(path.join(d, 'results.json')).load().some((x) => x.id === r.id)); });
test('hai lượt làm cách nhau 30 phút gửi bù cùng lúc: nhận đủ hai; bấm nộp hai lần liền thì chỉ một', () => {
  const s = mo(tmp()), t = Date.now(); s.addResult(kq({ at: t - 18e5 }), 'lan'); s.addResult(kq({ at: t, score: 900 }), 'lan'); assert.equal(s.results.length, 2); assert.equal(s.addResult(kq({ at: t + 800, score: 900 }), 'lan'), 'dup'); clearTimeout(s._rt); s._rt = null;
});
test('đề 250 câu không bị cắt còn 200', () => { const s = mo(tmp()), q = Array.from({ length: 250 }, (_, i) => 'q' + i); s.addResult(kq({ qids: q, total: 250 }), 'lan'); clearTimeout(s._rt); s._rt = null; assert.equal(s.results[0].qids.length, 250); });
test('máy học sinh chỉ bỏ bài khỏi hàng chờ khi máy thầy cô nhận thật', async () => {
  const c = Object.create(StudentClient.prototype), d = tmp(); Object.assign(c, { dir: d, outboxFile: path.join(d, 'outbox.json'), outbox: [{ id: 'a' }, { id: 'b' }], teacher: {}, emit() {} });
  for (const r of [{ ok: false, auth: true }, { ok: false, io: true }, { who: true }]) { c.request = async () => r; await c.flush(); assert.equal(c.outbox.length, 2, JSON.stringify(r)); }
  c.request = async () => ({ ok: true }); await c.flush(); assert.equal(c.outbox.length, 0);
});
test('học sinh chuyển lớp: phiên LAN cũ mất hiệu lực', () => { const s = mo(tmp()), a = { u: 'hs1', name: 'An', cls: '6A', school: '' }; s.acc = { find: () => a, list: () => ({ list: [a] }) }; const t = s.issueTok('hs1', a), rq = { headers: { 'x-thl-tok': t } }; assert.equal(s.sesOf(rq).cls, '6A'); a.cls = '6B'; assert.equal(s.sesOf(rq), null); });
