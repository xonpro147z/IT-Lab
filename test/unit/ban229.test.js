// Bản 2.29: bàn Tỉ phú nhìn hình thoi hoặc từ trên xuống, chữ trên ô luôn thuận mắt người xem.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '../../src/ic3/world/', f), 'utf8');
test('Bàn Tỉ phú: ở cả hai góc nhìn, không ô nào có chữ bị ngược với người xem', () => {
  const s = read('tb3-ty.js'), cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b)), { frame } = new Function(`const HF = 0.86, U = (HF * 2) / 10.2; ${cut('export function spot', '// Hai kiểu nhìn').replace('export ', '')} ${cut("const VIEW = {", '// nền gạch')} return { frame };`)();
  for (const [view, eye] of [['thoi', Math.PI / 4], ['vuong', 0]]) for (let k = 0; k < 32; k++) { const F = frame(view, k); assert.ok(Math.cos(F.a - eye) > 0.7, `${view} ô ${k}`); assert.ok(Math.abs(F.x) < 0.86 && Math.abs(F.z) < 0.86); }
});
test('Bàn chơi: nút góc phải, thẻ người chơi và bảng xếp hạng đều có kiểu dáng; đồ ném chỉ là bốn thứ vui', () => {
  const css = read('place.css'); for (const c of ['nho', 'goc4', 't3-log', 'tb-sec', 'tb-rk', 'nem', 'ty-wheel']) assert.ok(css.includes('.' + c), c);
  assert.match(read('tb-fx.js'), /THROW = \[\['Tặng hoa'[^;]*'Ném giấy'[^;]*'Pháo giấy'[^;]*'Bom nước'/);
});
