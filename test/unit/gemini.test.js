// Gemini quá tải, hết lượt, mất mô hình, sai khoá
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { gemini, MODELS } = createRequire(import.meta.url)('../../gemini.js');
const N = MODELS.length;
const run = async (codes) => { let n = 0; globalThis.fetch = async () => { const s = codes[Math.min(n++, codes.length - 1)]; return { ok: s === 200, status: s, json: async () => (s === 200 ? { candidates: [{ content: { parts: [{ text: '{"ok":1}' }] } }] } : { error: { message: 'high demand' } }) }; }; return { r: await gemini('k', 'p', 1), n }; };
test('mô hình đầu quá tải thì mô hình sau trả lời', async () => { const { r, n } = await run([503, 200]); assert.equal(r.ok, true); assert.equal(n, 2); });
test('cả vòng quá tải thì chờ rồi thử lại, vẫn hỏng thì báo tiếng Việt', async () => {
  assert.equal((await run([...Array(N).fill(503), 200])).r.ok, true);
  const { r, n } = await run([503]); assert.equal(n, 2 * N); assert.match(r.msg, /quá tải/);
});
test('hết lượt hoặc không còn mô hình thì sang mô hình khác, sai khoá thì dừng ngay', async () => {
  assert.equal((await run([429, 404, 200])).r.ok, true); const q = await run([429]); assert.equal(q.n, N); assert.match(q.r.msg, /hết lượt/);
  const k = await run([403]); assert.equal(k.n, 1); assert.match(k.r.msg, /Khoá/);
});
