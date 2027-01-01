// 127 dự án có hướng dẫn: dữ liệu đủ và nhất quán; mã mẫu Python chạy thật bằng Pyodide. Scratch, web, C++, Office kiểm bằng tools/duan/*
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../../src'), nap = (f) => import('../../src/' + f);
test('dự án: đủ số lượng, mã không trùng, bước nào cũng có việc và gợi ý', async () => {
  const [{ PY }, { CPP }, web, { DU_AN }] = await Promise.all(['duan/kho-py.js', 'duan/kho-cpp.js', 'duan/kho-web.js', 'scratch/du-an.js'].map(nap)), WEB = Object.values(web).find(Array.isArray), O = require('../../src/office/exercises-duan.js'), of = [O.DUAN_WORD(), O.DUAN_EXCEL(), O.DUAN_PPT(() => ({}))];
  assert.deepEqual([PY, WEB, CPP, ...of, DU_AN].map((x) => x.length), [12, 12, 10, 20, 22, 20, 31]); assert.deepEqual([1, 2, 3, 4].map((c) => DU_AN.filter((d) => d.lv === c).length), [7, 8, 8, 8]);
  const id = [...PY, ...WEB, ...CPP, ...of.flat(), ...DU_AN].map((x) => x.id); assert.equal(new Set(id).size, 127);
  for (const p of [...PY, ...WEB, ...CPP]) for (const b of p.b) assert.ok(b.t && b.g && b.h.length, p.id); for (const d of DU_AN) for (const b of d.buoc) assert.ok(b.t && b.v && b.g && Object.keys(b.m).length, d.id);
});
test('Scratch: mọi khối đọc được, chỉ dùng nhân vật, hình, biến, danh sách, tin nhắn có trong dự án; so mã bắt được khối thiếu', async () => {
  const { DU_AN, maSau } = await nap('scratch/du-an.js'), { doc, dung, soMau, vetEm, duyet } = await nap('scratch/khoi.js'), { NEN, PHANG } = await nap('scratch/hinh.js');
  const em = (B) => { for (const b of Object.values(B)) { for (const k in b.fields) b.fields[k] = { value: b.fields[k][0] }; for (const k in b.inputs) { const v = b.inputs[k][1]; if (typeof v === 'string') b.inputs[k] = { block: v }; else { const m = 'm' + Math.random(); B[m] = { opcode: v[0] === 11 ? 'event_broadcast_menu' : 'math_number', shadow: true, inputs: {}, fields: { X: { value: v[1] } } }; b.inputs[k] = { block: m }; } } } return vetEm(B); };
  for (const d of DU_AN) {
    d.nen.forEach((n) => assert.ok(NEN[n], d.id + ' ' + n)); Object.values(d.nv).forEach((v) => v.h.split(',').forEach((h) => assert.ok(PHANG[h] || fs.existsSync(path.join(R, 'scratch/hinh', h + '.png')), d.id + ' thiếu hình ' + h)));
    const co = (o, l) => (n) => { assert.ok(o.includes(n), `${d.id}: chưa khai báo ${l} ${n}`); return n; }, ten = { bien: co(Object.keys(d.bien), 'biến'), ds: co(Object.keys(d.ds), 'danh sách'), tin: co(d.tin, 'tin nhắn') };
    d.buoc.forEach((b, i) => { for (const [k, m] of Object.entries(maSau(d, i))) { assert.ok(d.nv[k.split('#')[0]], d.id + ' ' + k); const L = doc(m), v = em(dung([L], ten)); assert.deepEqual(soMau([L], v), [], `${d.id} bước ${i + 1} ${k}`); assert.ok(soMau([L], []).length); } });
    d.buoc.forEach((b) => Object.values(b.m).forEach((m) => duyet(doc(m), (x) => x.k && ['cham', 'huongve', 'den', 'khoangcach'].includes(x.k) && x.a[0][0] !== '_' && assert.ok(d.nv[x.a[0]], d.id + ' không có nhân vật ' + x.a[0]))));
  }
});
test('Python: mã mẫu của từng bước đạt, mã của bước trước chưa đạt', async () => {
  const { PY } = await nap('duan/kho-py.js'), { maBuoc, chamBuoc } = await nap('duan/ma.js'), py = await require(path.join(R, 'vendor/pyodide/pyodide.js')).loadPyodide({ indexURL: path.join(R, 'vendor/pyodide/'), stdout: () => {}, stderr: () => {} });
  const chay = async (code, vao, pre) => { let out = '', i = 0; const L = vao.split('\n'); if (L.at(-1) === '') L.pop(); py.setStdout({ write: (b) => { out += new TextDecoder().decode(b); return b.length; } }); py.setStdin({ stdin: () => (i < L.length ? L[i++] : undefined), autoEOF: true }); py.runPython('import random, importlib; importlib.reload(random)\n' + (pre || '')); const ns = py.toPy({ __name__: '__main__' }); try { py.runPython(code, { globals: ns }); return { out, error: '' }; } catch (e) { return { out, error: e.message }; } };
  for (const p of PY) for (let k = 0; k < p.b.length; k++) { const r = await chamBuoc(p, k, maBuoc(p, k + 1), chay); assert.ok(r.every((x) => x.ok), `${p.id} bước ${k + 1}: ${JSON.stringify(r.filter((x) => !x.ok)).slice(0, 300)}`); assert.ok(!(await chamBuoc(p, k, k ? maBuoc(p, k) : '\n', chay)).every((x) => x.ok), `${p.id} bước ${k + 1}: mã cũ đã đạt`); }
});
