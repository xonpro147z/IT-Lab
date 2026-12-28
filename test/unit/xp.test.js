// XP & nhiệm vụ hằng ngày dùng chung (src/ui/xp.js): trần XP mỗi nguồn, nhận thưởng nhiệm vụ một lần, cộng vào hồ sơ trong bộ nhớ.
const { test } = require('node:test'); const assert = require('assert'); const fs = require('fs'), vm = require('vm'), path = require('path');
function env(meKey) {
  const mem = new Map(), ss = new Map(meKey ? [['thl.ic3.me', meKey]] : []);
  const ctx = { localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) }, sessionStorage: { getItem: (k) => ss.get(k) ?? null },
    document: { body: null }, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } }, Date, Math, JSON, Object, String, requestAnimationFrame: () => {}, setTimeout };
  ctx.window = ctx; ctx.window.dispatchEvent = () => {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../src/ui/xp.js'), 'utf8'), ctx);
  const prof = () => JSON.parse(mem.get('thl.ic3.profiles') || '{}');
  return { X: ctx.THLXP, mem, prof };
}
test('trần XP, nhiệm vụ, hồ sơ trong bộ nhớ', () => {
  const { X, mem, prof } = env('em');
  mem.set('thl.ic3.profiles', JSON.stringify({ em: { name: 'Em', xp: 100 } }));
  const me = { name: 'Em', xp: 100 };
  assert.strictEqual(X.award('typing', 50, null, me), 50); assert.strictEqual(X.award('typing', 50, null, me), 30); assert.strictEqual(X.award('typing', 50, null, me), 0); // trần 80/ngày
  assert.strictEqual(prof().em.xp, 180); assert.strictEqual(me.xp, 180);
  const st = X.state(); assert.strictEqual(st.quests.length, 8); assert.strictEqual(st.quests[0].id, 'quiz10');
  const before = prof().em.xp; for (let i = 0; i < 10; i++) X.bump('quiz', 1, me);
  assert.strictEqual(prof().em.xp, before + 20); assert.ok(X.state().quests[0].done);
  X.bump('quiz', 5, me); assert.strictEqual(prof().em.xp, before + 20); // không nhận thưởng hai lần
  assert.strictEqual(me.xp, prof().em.xp);
  assert.strictEqual(X.record('space', 'c1', 0, 10), 0); // dưới 30% không có XP
  assert.ok(X.record('space', 'c1', 10, 10) > 0);
});
test('chưa đăng nhập thì không cộng', () => { const { X } = env(null); assert.strictEqual(X.award('typing', 10), 0); assert.strictEqual(X.state(), null); });
test('nhiệm vụ tuần và mốc cả lớp: thưởng đúng một lần, sang tuần mới tính lại', () => {
  const { X, mem, prof } = env('em'); mem.set('thl.ic3.profiles', JSON.stringify({ em: { name: 'Em', xp: 0 } })); const me = { xp: 0 };
  X.bump('table', 1, me); X.bump('table', 1, me); assert.strictEqual(me.xp, 0); X.bump('table', 1, me); assert.strictEqual(me.xp, 40); X.bump('table', 1, me); assert.strictEqual(me.xp, 40);
  X.bump('keys', 1, me); X.bump('net', 1, me); assert.strictEqual(X.week().quests.find((q) => q.id === 'wskill').have, 2);
  const b = me.xp; assert.strictEqual(X.classGoal(499, me), 0); assert.strictEqual(X.classGoal(1600, me), 2); assert.strictEqual(me.xp, b + 50); assert.strictEqual(X.classGoal(1600, me), 0); assert.strictEqual(prof().em.xp, me.xp);
  const W = JSON.parse(mem.get('thl.xp.week')); W.em.w = '2000-1-3'; mem.set('thl.xp.week', JSON.stringify(W)); assert.strictEqual(X.week().goal, 0); assert.ok(X.week().quests.every((q) => !q.done && !q.have));
});
