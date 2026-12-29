// Vết chạy từng bước và Robot phiêu lưu: chạy Python thật (Pyodide) trong Node
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '../../src'), src = fs.readFileSync(path.join(R, 'space/run/vet.js'), 'utf8'), { VET, ROBOT } = vm.runInNewContext(src + ';({ VET, ROBOT })');
let py; const nap = async () => (py ||= await require(path.join(R, 'vendor/pyodide/pyodide.js')).loadPyodide({ indexURL: path.join(R, 'vendor/pyodide/'), stdout: () => {}, stderr: () => {} }));
const LENH = JSON.parse(fs.readFileSync(path.join(R, 'space/run/py-worker.js'), 'utf8').match(/const LENH = (\[.*?\]);/)[1].replace(/'/g, '"'));
async function chay(code, man) { const p = await nap(); p.runPython(VET); const ns = p.toPy({ __name__: '__main__' }); if (man) { p.runPython(ROBOT); p.globals.get('_nap')(JSON.stringify({ map: man.map, h: man.h ?? 1 })); for (const k of LENH) ns.set(k, p.globals.get(k)); } const r = JSON.parse(p.globals.get('_chay')(code, ns, man ? 1 : 0)); if (man) r.robot = JSON.parse(p.globals.get('_ket')()); ns.destroy(); return r; }
const bien = (r, i) => Object.fromEntries(r.trace.p[r.trace.s[i][1].at(-1)[2]]);
test('vết chạy: biến đổi đúng theo từng dòng, điều kiện thật, giá trị cũ không bị sửa theo giá trị sau', async () => {
  const r = await chay('a = [3, 1]\nfor i in range(2):\n    if a[0] > a[1]:\n        a[0], a[1] = a[1], a[0]\nprint(a)');
  assert.deepEqual(r.trace.s.map((s) => s[0]), [1, 2, 3, 4, 2, 3, 2, 5, 0]); assert.deepEqual(r.trace.s.flatMap((s) => s[3]), [['a[0] > a[1]', true], ['a[0] > a[1]', false]]);
  assert.deepEqual(bien(r, 2).a[1].map((x) => x[1]), ['3', '1']); assert.deepEqual(bien(r, 4).a[1].map((x) => x[1]), ['1', '3']); assert.equal(r.trace.s.at(-1)[2], 7);
});
test('vết chạy: ngăn xếp của đệ quy và giá trị trả về', async () => { const r = await chay('def f(n):\n    if n < 2:\n        return 1\n    return n * f(n - 1)\nx = f(4)'); assert.equal(Math.max(...r.trace.s.map((s) => s[1].length)), 5); assert.deepEqual(r.trace.s.filter((s) => s[5] === 'r').map((s) => s[6][1]), ['1', '2', '6', '24']); assert.equal(bien(r, r.trace.s.length - 1).x[1], '24'); });
test('vết chạy: lặp vô hạn bị cắt, lỗi vẫn giữ vết tới dòng lỗi', async () => { const a = await chay('n = 0\nwhile True:\n    try:\n        n += 1\n    except Exception:\n        pass'); assert.ok(a.cut && a.trace.s.length === 3000); const b = await chay('a = 1\nb = a / 0'); assert.match(b.err, /line 2[\s\S]*ZeroDivisionError/); assert.equal(b.trace.s.length, 2); const c = await chay('if True\n  pass'); assert.match(c.err, /SyntaxError/); });
test('robot: lời giải mẫu qua mọi màn với ba sao; mã khởi đầu và mã rỗng thì chưa qua', async () => {
  const m = await import('../../src/robot/man.js'); assert.equal(m.MAN.length, 20); assert.equal(new Set(m.MAN.map((x) => x.id)).size, 20);
  for (const x of m.MAN) { const w = x.map[0].length; assert.ok(x.map.every((l) => l.length === w), x.id + ' lệch hàng'); const r = await chay(x.sol, x); assert.equal(r.err, null, x.id + ' ' + r.err); assert.equal(m.sao(x, x.sol, r.robot), 3, x.id + ' ' + r.robot.thieu); const o = await chay(x.bat_dau || 'pass', x); assert.equal(m.sao(x, x.bat_dau || 'pass', o.robot), 0, x.id); }
});
test('robot: đụng tường, nhặt hụt báo đúng dòng', async () => { const m = await import('../../src/robot/man.js'); const r = await chay('di()\nquay_trai()\ndi()', m.MAN[0]); assert.match(r.err, /line 3[\s\S]*phía trước là tường/); assert.equal(r.robot.ops.at(-1)[0], 'dung'); assert.equal(r.robot.ops.at(-1)[4], 3); assert.match((await chay('nhat()', m.MAN[0])).err, /không có viên pin/); });
