// Bảng vẽ hiểu đề: dữ liệu sạch, đủ hình, chữ không tràn, duyệt mới hiện, không lọt vào đấu trường và đề chính thức
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os'; import path from 'node:path';
const mod = async (p) => import('data:text/javascript;base64,' + (await readFile(new URL('../../src/ic3/' + p, import.meta.url))).toString('base64'));
const S = await mod('sketch-spec.js'), D = await mod('sketch-draw.js'), BANK = (await mod('sketch-bank.js')).default;
const Q = Object.fromEntries([...(await mod('bank-l1.js')).default, ...(await mod('bank-l2.js')).default].map((q) => [q.id, q]));
const require = createRequire(import.meta.url), copy = (x) => JSON.parse(JSON.stringify(x));
const texts = (svg) => [...svg.matchAll(/<text[^>]*?class="f ([^"]*)"[^>]*? x="([\d.]+)" y="([\d.]+)" font-size="(\d+)"( textLength="(\d+)")?[^>]*>([^<]*)</g)].map((m) => ({ ttl: /ttl/.test(m[1]), x: +m[2], y: +m[3], z: +m[4], w: m[6] ? +m[6] : D.wide(m[7].replace(/&#\d+;/g, '"'), +m[4], /ttl/.test(m[1])) }));

test('mọi tên hình đều có hình vẽ, mọi ảnh thật đều có tệp và ghi tác giả', () => {
  assert.deepEqual(Object.keys(D.ICONS).concat(Object.keys(D.PHOTOS)).filter((k) => !S.ICON[k]), []);
  for (const k of Object.keys(S.ICON)) assert.ok(D.ICONS[k] || D.PHOTOS[k], k);
  for (const [f, r, by] of Object.values(D.PHOTOS)) { assert.ok(existsSync(new URL('../../src/ic3/' + f, import.meta.url)), f); assert.ok(r > 0 && by.length > 5); }
});
test('bảng soạn sẵn: đúng khuôn, câu có thật, không lộ đáp án', () => {
  for (const [id, raw] of Object.entries(BANK)) { const r = S.norm(raw); assert.deepEqual(r.err, [], id); assert.ok(Q[id], id); assert.deepEqual(S.leak(Q[id], r.bd), [], id); assert.equal(D.steps(r.bd).length, S.stepsOf(r.bd)); }
});
test('chữ dài hết cỡ vẫn nằm trong khung 1000 × 700', () => {
  const t = (n) => 'Mạng Wi-Fi trường học của chúng em thường xuyên bị mất kết nối vào giờ thực hành '.repeat(4).slice(0, n);
  const base = { ttl: t(34), ask: t(46), short: t(140), caps: Array(5).fill(t(100)) };
  const L = [{ k: 'compare', A: { ic: 'ram', name: t(16), as: t(18), pic: 'desk', note: t(34) }, B: { ic: 'web', name: t(16), as: t(18), pic: 'shelf', note: t(34) }, ev: t(44), res: t(14) }];
  for (const n of [3, 4, 5]) for (const m of [2, 3, 5, 6]) L.push({ k: 'path', stops: Array(n).fill({ ic: 'server', name: t(20) }), asks: Array.from({ length: m }, (_, i) => ({ at: i % n, t: t(20), a: t(52) })), tip: t(40) });
  for (const n of [3, 4]) L.push({ k: 'cause', nodes: Array(n).fill({ ic: 'thief', name: t(18), note: t(56), bad: 1 }), caps: Array(n + 1).fill(t(100)) });
  for (const x of L) { const r = S.norm({ ...base, ...x }); assert.deepEqual(r.err, []); for (const s of D.steps(r.bd)) for (const c of texts(s.svg)) assert.ok(c.x - c.w / 2 >= -2 && c.x + c.w / 2 <= 1002 && c.y <= 700 && c.y > 10, x.k + JSON.stringify(c)); }
});
test('AI trả thiếu, trả sai, trả chữ lạ', () => {
  assert.equal(S.parse('không phải json').bd, null); assert.ok(S.norm(null).err.length); assert.ok(S.norm({ k: 'constructor' }).err.length);
  const c = copy(BANK['2-1-31']); c.caps.pop(); assert.match(S.norm(c).err.join(), /caps cần đúng 5/);
  const d = copy(BANK['2-1-31']); d.A.ic = '__proto__'; assert.match(S.norm(d).err.join(), /A\.ic/);
  const x = copy(BANK['2-1-31']); x.ttl = '<img src=x onerror=alert(1)>'; x.A.im = { f: '../../etc/a.png"onload=1' }; x.on = 1;
  const r = S.parse('```json\n' + JSON.stringify({ bd: x, say: 'xong' }) + '\n```'); assert.equal(r.err.length, 0); assert.equal(r.bd.on, undefined, 'AI không tự duyệt được'); assert.equal(r.bd.A.im, undefined);
  const svg = D.steps(r.bd).map((s) => s.svg).join(''); assert.ok(!/<img|onload/.test(svg));
  assert.equal(S.parse('{"say":"Không làm được"}').err.length, 0);
});
test('chưa duyệt, hoặc sửa đề sau khi duyệt, thì học sinh không thấy', () => {
  const q = copy(Q['2-1-31']); q.bd = S.norm(BANK['2-1-31']).bd; assert.equal(S.stateOf(q), 'wait'); assert.equal(S.usable(q), false);
  S.approve(q); assert.equal(S.usable(q), true); assert.equal(S.usable(copy(q)), true, 'qua LAN vẫn dùng được');
  q.o[0] = 'Màn hình to hơn'; assert.equal(S.stateOf(q), 'stale'); assert.equal(S.usable(q), false);
});
test('lời nhờ AI: có đề, có luật giấu đáp án, sửa bảng thì gửi bảng đang có', () => {
  const p = S.prompt(Q['2-1-31']); assert.ok(p.includes('20 thẻ trình duyệt') && p.includes('KHÔNG nói đáp án') && p.length < 20000);
  const e = S.prompt(Q['2-1-31'], { now: S.norm(BANK['2-1-31']).bd, ask: 'đổi cái kho thành cặp sách', bad: ['thiếu ttl'] }); assert.ok(e.includes('cặp sách') && e.includes('"as":"cái kho"') && e.includes('thiếu ttl') && !/"on":|"h":/.test(e));
  for (const q of Object.values(Q)) if (q.t !== 'hot') assert.ok(S.describe(q).length > 20);
});
test('không gửi bảng vẽ vào đấu trường và đề kiểm tra chính thức; kết quả ghi câu đã nhờ bảng', () => {
  const { hideAnswers } = require('../../grade.js'), q = { ...copy(Q['2-1-31']), bd: { on: 1 } };
  assert.equal(hideAnswers({ id: 's', qs: [q] }).qs[0].bd, undefined);
  const { TeacherServer } = require('../../lan.js'), T = new TeacherServer(mkdtempSync(path.join(os.tmpdir(), 'thl-sk-')));
  T.arenaCreate({ title: 'x', qs: [q], mode: 'classic' }); assert.equal(T.arena.qs[0].bd, undefined); assert.equal(T.arena.qs[0].id, q.id); clearInterval(T.arena.botT);
  T.addResult({ name: 'An', class: '5A', testId: 'L2-MOCK', mode: 'exam', score: 800, correct: 8, total: 10, qids: ['a'], hbq: ['2-1-31', 5] });
  assert.deepEqual(T.results.at(-1).hbq, ['2-1-31', '5']);
});
