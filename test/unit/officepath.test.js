// Lộ trình Office + biên dịch dự án AI (chỉ luật khai báo, bỏ luật lạ)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

function load(progress = {}, stars = {}) {
  const store = { 'thl.office.stars': JSON.stringify(stars) };
  const ctx = { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) }, window: {}, Progress: { get: (a, id) => (progress[a] || {})[id], student: () => '' }, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src/office/office-path.js'), 'utf8') + '\nthis.OfficeX = OfficeX;', ctx);
  return ctx.OfficeX;
}
const list = [...Array(10)].map((_, i) => ({ id: 'x' + i, tasks: [] })).concat([{ id: 'sp', speed: { par: 60 }, tasks: [] }]);

test('lộ trình: Đồng → Bạc cần sao tốc độ → Vàng cần MOS', () => {
  const done = (n) => ({ excel: Object.fromEntries([...Array(n)].map((_, i) => ['x' + i, { score: 5, max: 5 }])) });
  assert.strictEqual(load(done(2)).status('excel', list).tier, 0);
  assert.strictEqual(load(done(3)).status('excel', list).tier, 1);
  assert.strictEqual(load(done(9)).status('excel', list).tier, 1); // chưa có sao tốc độ
  assert.strictEqual(load(done(9), { sp: 2 }).status('excel', list).tier, 2);
  const X = load(done(9), { sp: 2 }); X.addMos({ app: 'excel', score: 720 }); assert.strictEqual(X.status('excel', list).tier, 3);
});

test('dự án AI: bỏ luật không có trong danh sách, giữ id an toàn', () => {
  const X = load();
  const ex = X.compile({ app: 'excel', id: 'ab<c>1', title: 'T', start: { cells: { A1: 'x', 'bad key': 'y' }, head: 'A1:B1' }, tasks: [{ text: '**a**<img>', r: { t: 'formula', c: 'B2', v: 'SUM' } }, { text: 'b', r: { t: 'eval', c: 'x' } }] });
  assert.strictEqual(ex.id, 'c_abc1');
  assert.strictEqual(ex.tasks.length, 1);
  assert.strictEqual(ex.tasks[0].text, '<b>a</b>&lt;img&gt;');
  assert.deepStrictEqual(Object.keys(ex.start.cells), ['A1']);
});
