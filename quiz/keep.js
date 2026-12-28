// Cất trận đang chơi (từ 2.21.1): ảnh chụp cả trận (arena-live.json) + nhật ký nối đuôi (arena-live.log).
// Mỗi lượt đã nhận được ghi phần THAY ĐỔI vào nhật ký trước khi trả lời máy em, nên tắt nóng tiến trình không mất lượt nào đã báo nhận.
// Mất điện: dữ liệu còn phải qua bộ đệm của hệ điều hành, tệp được đẩy xuống đĩa mỗi giây một lần nên mất tối đa khoảng 1 giây.
// Ghi trạng thái sau khi chấm chứ không phát lại lệnh: luật có số ngẫu nhiên, đồng hồ và lượt tự chuyển nên phát lại sẽ ra kết quả khác.
const fs = require('fs'), path = require('path');
const BIG = 3 * 1048576;
// phần của trận đổi theo thời gian: bỏ đề, tên chủ đề (không đổi) và nhật ký phiên thi (ghi riêng phần mới)
const small = (A) => { const { botT, players, _g, tmp, qs, tn, log, ...r } = A; void botT, players, _g, tmp, qs, tn, log; return r; };
// p.e và A.tmp là phần tạm (vị trí, đạn đang bay), đổi hàng chục lần mỗi giây nên không cất: mở lại thì trò dựng lại bằng móc back(A)
const bare = (p) => { const { e, ...r } = p; void e; return r; };
class Keeper {
  constructor(file) { this.file = file; this.log = file.replace(/\.json$/, '.log'); this.last = new Map(); this.fd = null; this.id = ''; this.err = ''; }
  snap(A, freeze) {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true }); this.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const s = freeze(A, Date.now(), this.id), t = this.file + '.tmp', f = fs.openSync(t, 'w'); try { fs.writeSync(f, s); fs.fsyncSync(f); } finally { fs.closeSync(f); } fs.renameSync(t, this.file);
      if (this.fd === null) this.fd = fs.openSync(this.log, 'w'); fs.ftruncateSync(this.fd, 0); // không mở kiểu 'a': Windows không cho cắt ngắn tệp mở nối đuôi. Dòng cũ mang mã ảnh cũ: tắt máy đúng lúc này thì lúc mở lại tự bỏ qua
      this.size = 0; this.a = JSON.stringify(small(A)); this.nlog = A.log ? A.log.length : 0; this.last = new Map([...A.players.values()].map((p) => [p.pid, JSON.stringify(bare(p))])); this.err = '';
    } catch (e) { this.err = e.message; this.id = ''; }
  }
  add(A, freeze) {
    if (!this.id || this.size > BIG || this.last.size > A.players.size) return this.snap(A, freeze); // chưa có ảnh, nhật ký dài, hoặc có em bị mời ra: chụp lại
    const P = []; for (const p of A.players.values()) { const s = JSON.stringify(bare(p)); if (this.last.get(p.pid) !== s) { this.last.set(p.pid, s); P.push(s); } }
    const a = JSON.stringify(small(A)), L = A.log ? A.log.slice(this.nlog) : []; if (!P.length && a === this.a && !L.length) return; this.nlog += L.length;
    this.put(`{"id":"${this.id}","at":${Date.now()}${a === this.a ? '' : ',"A":' + a}${L.length ? ',"L":' + JSON.stringify(L) : ''},"P":[${P.join()}]}\n`); this.a = a;
  }
  end(why) { if (this.id) this.put(`{"id":"${this.id}","at":${Date.now()},"end":${JSON.stringify(why)},"P":[]}\n`); }
  put(s) { try { this.size += fs.writeSync(this.fd, s, this.size); this.err = ''; } catch (e) { this.err = e.message; this.id = ''; return; } if (!this.sync) { this.sync = setTimeout(() => { this.sync = null; if (this.fd !== null) fs.fdatasync(this.fd, () => {}); }, 1000); this.sync.unref?.(); } }
  clear() { clearTimeout(this.sync); this.sync = null; if (this.fd !== null) { try { fs.closeSync(this.fd); } catch {} this.fd = null; } this.id = ''; this.last = new Map(); for (const f of [this.file, this.log]) try { fs.unlinkSync(f); } catch {} }
  // ảnh chụp + các dòng nhật ký cùng mã. Dòng cuối ghi dở thì bỏ
  load() {
    const d = JSON.parse(fs.readFileSync(this.file, 'utf8')); let T = ''; try { T = fs.readFileSync(this.log, 'utf8'); } catch {} const M = new Map(d.P.map((p) => [p.pid, p]));
    for (const l of T.split('\n')) { if (!l) continue; let x; try { x = JSON.parse(l); } catch { break; } if (x.id !== d.id) continue; if (x.A) d.A = { ...x.A, qs: d.A.qs, tn: d.A.tn, log: d.A.log }; if (x.L) d.A.log = [...(d.A.log || []), ...x.L]; for (const p of x.P) M.set(p.pid, p); d.at = x.at; if (x.end) d.A.endWhy = x.end; }
    d.P = [...M.values()]; return d;
  }
}
module.exports = { Keeper, bare };
