// Giả lập đúng chuỗi sự kiện của bộ gõ tiếng Việt trên Windows (keyCode 231, không code) và macOS (code luôn là KeyA)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { createKeys, guess } = await import('data:text/javascript;base64,' + (await readFile(new URL('../../src/ic3/world/keys.js', import.meta.url))).toString('base64'));
function rig(os) {
  let t = 0, q = []; const log = [], K = createKeys({ now: () => t, later: (f, ms) => q.push([t + ms, f]), press: (c, o) => !o.repeat && log.push(c) });
  const wait = (ms) => { const end = t + ms; for (;;) { q.sort((a, b) => a[0] - b[0]); if (!q.length || q[0][0] > end) break; const [at, f] = q.shift(); t = at; f(); } t = end; };
  const ev = (key, code, keyCode, repeat) => ({ key, code, keyCode, repeat });
  const real = (k, repeat) => K.down(ev(k, 'Key' + k.toUpperCase(), k.toUpperCase().charCodeAt(0), repeat)), realUp = (k) => K.up(ev(k, 'Key' + k.toUpperCase(), k.toUpperCase().charCodeAt(0)));
  const ime = (bs, chars) => { for (let i = 0; i < bs; i++) { const b = ev('Backspace', 'Backspace', 8); K.down(b); K.up(b); } for (const c of chars) { const e = os === 'win' ? ev(c, '', 231) : ev(c, 'KeyA', c === 'a' ? 65 : 229); K.down(e); K.up(e); } wait(8); };
  return { K, log, wait, real, realUp, ime };
}
for (const os of ['win', 'mac']) {
  test(os + ': giữ W khi bật Telex → đi tiếp suốt, không rẽ trái, nhả là dừng', () => {
    const { K, log, wait, real, realUp, ime } = rig(os); ime(0, 'ư'); assert.ok(K.has('KeyW')); assert.ok(!K.has('KeyA'));
    wait(480); K.prune(); assert.ok(K.has('KeyW')); ime(1, 'w'); for (let i = 0; i < 30; i++) { wait(25); real('w', true); K.prune(); assert.ok(K.has('KeyW'), 'lần ' + i); assert.ok(!K.has('KeyA')); }
    realUp('w'); assert.ok(!K.has('KeyW')); assert.deepEqual(log, ['KeyW']);
  });
  test(os + ': đi chéo A + W, A + S, giữ cả hai', () => {
    const { K, wait, real, realUp, ime } = rig(os); real('a'); wait(200); ime(1, 'ă'); assert.ok(K.has('KeyA') && K.has('KeyW')); wait(30); ime(1, 'aw'); assert.ok(K.has('KeyA') && K.has('KeyW'));
    realUp('w'); assert.ok(K.has('KeyA') && !K.has('KeyW')); wait(50); K.clear(); real('a'); wait(80); ime(1, 'á'); assert.ok(K.has('KeyA') && K.has('KeyS')); wait(3000); K.prune(); 
    realUp('s'); assert.ok(K.has('KeyA') && !K.has('KeyS')); realUp('a'); assert.ok(!K.has('KeyA'));
  });
  test(os + ': bấm đôi D, A (đ, â) và đổi phím liên tục', () => {
    const { K, wait, real, realUp, ime } = rig(os); real('d'); wait(50); realUp('d'); wait(50); ime(1, 'đ'); assert.ok(K.has('KeyD') && !K.has('KeyA')); realUp('d'); assert.ok(!K.has('KeyD'));
    real('a'); realUp('a'); wait(40); ime(1, 'â'); assert.ok(K.has('KeyA')); realUp('a'); assert.ok(!K.has('KeyA')); ime(0, 'ư'); assert.ok(K.has('KeyW') && !K.has('KeyA')); realUp('w'); assert.ok(!K.has('KeyW'));
  });
}
test('bộ gõ giữ cả báo nhả phím: tự nhả theo giờ, không chạy mãi', () => { const { K, wait, ime } = rig('win'); ime(0, 'ư'); wait(850); K.prune(); assert.ok(K.has('KeyW')); wait(100); K.prune(); assert.ok(!K.has('KeyW')); });
test('IME hệ điều hành báo 229 nhưng vẫn có code thật', () => { const { K } = rig('win'); K.down({ key: 'Process', code: 'KeyW', keyCode: 229 }); assert.ok(K.has('KeyW')); K.up({ key: 'w', code: 'KeyW', keyCode: 87 }); assert.ok(!K.has('KeyW')); });
test('tắt bộ gõ: phím thường và mũi tên như cũ', () => { const { K, real, realUp } = rig('win'); real('w'); real('d'); assert.ok(K.has('KeyW') && K.has('KeyD')); realUp('w'); assert.ok(!K.has('KeyW') && K.has('KeyD')); K.down({ key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 }); assert.ok(K.has('ArrowUp')); });
test('đoán phím từ dấu', () => { for (const [a, b, c] of [['', 'ư', 'KeyW'], ['a', 'á', 'KeyS'], ['â', 'ấ', 'KeyS'], ['á', 'ấ', 'KeyA'], ['â', 'ă', 'KeyW'], ['á', 'ắ', 'KeyW'], ['ư', 'ứ', 'KeyS'], ['đ', 'dd', 'KeyD'], ['á', 'as', 'KeyS'], ['da', 'đa', 'KeyD']]) assert.equal(guess(a, b), c, a + '→' + b); });
test('UniKey dùng clipboard: xoá lùi + Ctrl+V để dán → đi đúng hướng, không tưởng là phím V', () => {
  const { K, log, wait, real, realUp } = rig('win'), paste = (bs, s) => { for (let i = 0; i < bs; i++) { K.down({ key: 'Backspace', code: 'Backspace', keyCode: 8 }); K.up({ key: 'Backspace', code: 'Backspace', keyCode: 8 }); }
    K.down({ key: 'Control', code: 'ControlLeft', keyCode: 17, ctrlKey: true }); K.down({ key: 'v', code: 'KeyV', keyCode: 86, ctrlKey: true }); K.paste(s); K.up({ key: 'v', code: 'KeyV', keyCode: 86, ctrlKey: true }); K.up({ key: 'Control', code: 'ControlLeft', keyCode: 17 }); wait(8); };
  paste(0, 'ư'); assert.ok(K.has('KeyW') && !K.has('KeyV')); wait(400); paste(1, 'w'); for (let i = 0; i < 20; i++) { wait(30); K.prune(); real('w', true); assert.ok(K.has('KeyW')); } realUp('w'); assert.ok(!K.has('KeyW'));
  real('a'); wait(100); paste(1, 'á'); assert.ok(K.has('KeyA') && K.has('KeyS') && !K.has('KeyV')); realUp('s'); realUp('a'); real('d'); realUp('d'); wait(30); paste(1, 'đ'); assert.ok(K.has('KeyD')); realUp('d'); assert.deepEqual(log, ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyD']);
});
