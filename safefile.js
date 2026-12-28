// Đọc, ghi các tệp không được phép mất: sổ điểm, kho đề, bài chờ gửi, danh sách tài khoản.
// Tệp hỏng thì KHÔNG coi như trống (lần ghi sau sẽ xoá sạch dữ liệu cũ): cất bản hỏng sang tên khác rồi lấy bản .bak.
const fs = require('fs'), path = require('path');
const parse = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
function readSafe(f, d) {
  let e1; try { return parse(f); } catch (e) { e1 = e; }
  if (e1.code && e1.code !== 'ENOENT') throw e1; // ổ đĩa lỗi, bị khoá: dừng hẳn còn hơn chạy với dữ liệu trống
  const bad = e1.code !== 'ENOENT'; if (bad) { try { fs.copyFileSync(f, `${f}.hong-${Date.now()}`); } catch {} console.error('Tệp hỏng, lấy bản dự phòng:', f); }
  try { return parse(f + '.bak'); } catch { return d; }
}
// ghi tệp tạm, ép xuống đĩa, giữ bản trước làm .bak rồi mới thay
function writeSafe(f, v, sp) {
  fs.mkdirSync(path.dirname(f), { recursive: true }); const t = f + '.tmp', h = fs.openSync(t, 'w');
  try { fs.writeSync(h, JSON.stringify(v, null, sp)); fs.fsyncSync(h); } finally { fs.closeSync(h); }
  try { fs.renameSync(f, f + '.bak'); } catch (e) { if (e.code !== 'ENOENT') throw e; } fs.renameSync(t, f);
}
// Sổ có nhật ký: thêm một dòng là ghi ngay (rồi mới báo "đã nhận"), gom vào tệp chính sau. Tắt nóng lúc nào cũng không mất dòng đã báo.
class Ledger {
  constructor(file) { this.file = file; this.log = file.replace(/\.json$/, '') + '.log'; this.fd = null; }
  load() {
    const L = readSafe(this.file, []), have = new Set(L.map((r) => r.id)); let T = ''; try { T = fs.readFileSync(this.log, 'utf8'); } catch {}
    for (const l of T.split('\n')) { if (!l) continue; let x; try { x = JSON.parse(l); } catch { continue; /* dòng cuối ghi dở */ } if (x && x.id && !have.has(x.id)) { have.add(x.id); L.push(x); } } return L;
  }
  add(r) { if (this.fd === null) { fs.mkdirSync(path.dirname(this.log), { recursive: true }); this.fd = fs.openSync(this.log, 'a'); } fs.writeSync(this.fd, '\n' + JSON.stringify(r)); /* xuống dòng trước: dòng ghi dở của lần tắt nóng không dính vào dòng mới */ if (!this.tm) { this.tm = setTimeout(() => { this.tm = null; if (this.fd !== null) fs.fsync(this.fd, () => {}); }, 300); this.tm.unref?.(); } }
  // gom cả sổ vào tệp chính xong mới bỏ nhật ký
  pack(L) { writeSafe(this.file, L); if (this.fd !== null) { fs.closeSync(this.fd); this.fd = null; } try { fs.unlinkSync(this.log); } catch {} }
}
module.exports = { readSafe, writeSafe, Ledger };
