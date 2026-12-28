// Tủ hồ sơ học sinh trên máy thầy cô (từ 2.18.7): em chuyển máy trong phòng, không cần Internet, vẫn còn XP, thú cưng, nhà, trang phục.
// Mỗi em một tệp profiles/<tên đăng nhập>.json, giữ thêm bản trước (.bak). Máy chủ chỉ cất và trả đúng phiên của em; việc gộp hai bản do máy em làm (src/ui/bag.js).
// rev tăng mỗi lần ghi. Máy gửi lên phải nói đang dựa trên rev nào; máy khác vừa ghi trước thì nhận lại bản mới để gộp rồi gửi lại, không đè mất.
const fs = require('fs'), path = require('path');
const MAX = 400000; // byte mỗi em; hồ sơ thật khoảng 20–60 KB
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

class ProfStore {
  constructor(dir) { this.dir = path.join(dir, 'profiles'); this.M = new Map(); }
  file(u) { return path.join(this.dir, String(u).toLowerCase().replace(/[^\w-]/g, '_') + '.json'); }
  read(f, u) { try { const r = JSON.parse(fs.readFileSync(f, 'utf8')); return r && r.u === u && r.rev > 0 && isObj(r.prof) ? r : null; } catch { return null; } }
  get(u) { // tệp chính hỏng (mất điện giữa chừng) thì lấy bản trước
    if (!this.M.has(u)) { const f = this.file(u), r = this.read(f, u) || this.read(f + '.bak', u); if (!r) return null; this.M.set(u, r); if (this.M.size > 300) this.M.delete(this.M.keys().next().value); }
    return this.M.get(u);
  }
  pub(r) { return { rev: r.rev, t: r.t, prof: r.prof, bag: r.bag }; }
  // op pull: rev đang có trùng thì khỏi gửi lại cả hồ sơ
  // c: lúc tài khoản được tạo. Tên đăng nhập xoá rồi cấp lại cho em khác thì không nhận hồ sơ của em cũ (tệp cũ cất riêng)
  api(u, d, c = 0) {
    const had = this.get(u), cur = had && had.c === c ? had : null;
    if (d.op === 'pull') return cur ? (d.rev === cur.rev && d.t === cur.t ? { ok: true, same: true, rev: cur.rev } : { ok: true, ...this.pub(cur) }) : { ok: true, none: true, rev: 0 };
    if (d.op !== 'push' || !isObj(d.prof) || !isObj(d.bag || {})) return { ok: false, msg: 'Dữ liệu hồ sơ không hợp lệ.' };
    if ((cur ? cur.rev : 0) !== d.base || (cur && cur.t !== d.bt)) return { ok: false, conflict: true, ...(cur ? this.pub(cur) : { rev: 0 }) };
    const r = { u, c, rev: (cur ? cur.rev : 0) + 1, t: Date.now(), prof: d.prof, bag: d.bag || {} }, s = JSON.stringify(r); if (s.length > MAX) return { ok: false, msg: 'Hồ sơ quá lớn.' };
    const f = this.file(u); fs.mkdirSync(this.dir, { recursive: true });
    const h = fs.openSync(f + '.tmp', 'w'); try { fs.writeSync(h, s); fs.fsyncSync(h); } finally { fs.closeSync(h); } // chắc chắn nằm trên đĩa rồi mới thay tệp cũ
    if (this.read(f, u)) fs.copyFileSync(f, f + (cur ? '.bak' : `.cu-${had ? had.c : 0}`)); fs.renameSync(f + '.tmp', f); this.M.set(u, r); return { ok: true, rev: r.rev, t: r.t };
  }
}
module.exports = { ProfStore, MAX };
