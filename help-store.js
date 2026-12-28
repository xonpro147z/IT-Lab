// Kho nội dung hỗ trợ hiểu bài, nằm trên máy thầy cô, tách khỏi câu hỏi: đề gốc và đáp án không bị đụng tới, và nội dung này không thể đi kèm khi câu hỏi được phát trong giờ thi.
// Chỉ mục đã duyệt, còn khớp với đề hiện tại, và không thuộc đề kiểm tra chính thức hay trận đang diễn ra mới được gửi xuống máy học sinh.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { readSafe, writeSafe } = require('./safefile'), { isOfficial } = require('./grade');
// đọc mô-đun dữ liệu của trang (ES module) trong tiến trình chính
const esm = (f) => { const N = []; const s = fs.readFileSync(path.join(__dirname, 'src', 'ic3', f), 'utf8').replace(/^export default /m, 'const _def = ').replace(/^export (const|function) (\w+)/gm, (_, k, n) => { N.push(n); return `${k} ${n}`; }); return new Function(`${s}\nreturn { ${/const _def = /.test(s) ? 'default: _def, ' : ''}${N.join(', ')} }`)(); };
let D = null; const data = () => D || (D = { bank: ['bank-l1.js', 'bank-l2.js'].flatMap((f) => esm(f).default), dec: esm('learn/decode.js'), seed: esm('learn/help-seed.js') });
const FIELDS = { en: 1200, easy: 600, short: 240, real: 600, ask: 300, h1: 400, h2: 400, why: 900, skill: 160, err: 240 }, NAMES = { en: 'Đề tiếng Anh gốc', easy: 'Bản dễ hiểu', short: 'Bản ngắn', real: 'Tình huống', ask: 'Đề đang hỏi gì', h1: 'Gợi ý 1', h2: 'Gợi ý 2', why: 'Vì sao đúng', skill: 'Kĩ năng', err: 'Lỗi hay nhầm', no: 'Phản hồi từng phương án', eq: 'Câu vận dụng' };
const CFG = { easy: 1, terms: 1, real: 1, pic: 1, scene: 1, read: 1, sim: 1, hint: 1, byte: 1, exam: 0 }, cut = (s, n) => (typeof s === 'string' ? s.replace(/\r/g, '').trim().slice(0, n) : '');
const sigOf = (q) => crypto.createHash('sha1').update(JSON.stringify([q.t, q.q, q.o, q.s, q.L, q.R, q.items, q.a])).digest('hex').slice(0, 10);
const parts = (q) => (q.o || q.s || q.L || []).length;

// làm sạch và kiểm một mục. err: không nhận; warn: nhận nhưng thầy cô nên xem
function check(q, raw) {
  const err = [], warn = [], h = {}, { tells } = data().dec; if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { err: ['Không có phần nội dung hỗ trợ'], warn, h };
  for (const [k, n] of Object.entries(FIELDS)) { if (raw[k] !== undefined && raw[k] !== null && typeof raw[k] !== 'string') err.push(`${NAMES[k]}: phải là chữ`); const v = cut(raw[k], n); if (v) h[k] = v; if (typeof raw[k] === 'string' && raw[k].trim().length > n) warn.push(`${NAMES[k]}: dài quá, đã cắt còn ${n} kí tự`); }
  if (Number.isInteger(raw.lv) && raw.lv >= 1 && raw.lv <= 3) h.lv = raw.lv; if (typeof raw.les === 'string' && /^[a-z]{0,12}$/.test(raw.les)) h.les = raw.les;
  if (raw.no !== undefined && raw.no !== null) { if (!Array.isArray(raw.no)) err.push(`${NAMES.no}: phải là danh sách`); else if (raw.no.length) { if (raw.no.length !== parts(q)) err.push(`${NAMES.no}: có ${raw.no.length} mục, câu này có ${parts(q)} phương án`); else { h.no = raw.no.map((x) => cut(x, 400) || null); if (q.o) h.no.forEach((x, i) => { const ok = Array.isArray(q.a) ? q.a.includes(i) : q.a === i; if (!ok && !x) warn.push(`Phương án ${'ABCDEFGH'[i]} chưa có phản hồi riêng`); if (ok) h.no[i] = null; }); } } }
  if (raw.eq !== undefined && raw.eq !== null) { const e = raw.eq, o = e && Array.isArray(e.o) ? e.o.map((x) => cut(x, 200)) : []; if (!e || !cut(e.q, 500) || o.length < 2 || o.length > 6 || o.some((x) => !x)) err.push(`${NAMES.eq}: cần câu hỏi và từ 2 đến 6 phương án`); else if (!Number.isInteger(e.a) || e.a < 0 || e.a >= o.length) err.push(`${NAMES.eq}: số thứ tự đáp án không nằm trong các phương án`); else if (new Set(o.map((x) => x.toLowerCase())).size !== o.length) err.push(`${NAMES.eq}: có hai phương án giống nhau`); else { h.eq = { q: cut(e.q, 500), o, a: e.a, e: cut(e.e, 500) }; if (h.eq.q.toLowerCase() === String(q.q).trim().toLowerCase()) err.push(`${NAMES.eq}: trùng y câu gốc`); } }
  if (!err.length && !Object.keys(h).some((k) => !['lv', 'les'].includes(k))) err.push('Mục này trống');
  for (const k of ['easy', 'short', 'real', 'ask', 'h1', 'h2']) if (tells(q, h[k])) warn.push(`${NAMES[k]}: có nhắc nguyên phương án đúng, dễ lộ đáp án`);
  (h.no || []).forEach((x, i) => { if (x && tells(q, x)) warn.push(`Phản hồi phương án ${'ABCDEFGH'[i]}: có nhắc phương án đúng`); }); if (h.en) warn.push('Có đề tiếng Anh: chỉ giữ nếu thầy cô có bản gốc để đối chiếu, AI không được tự viết'); if (!h.easy && !h.h1 && !h.why) warn.push('Chưa có bản dễ hiểu, gợi ý hay lời giải'); return { err, warn, h };
}

class HelpStore {
  // sets(): đề của thầy cô · busy(): mã câu của trận đang diễn ra
  constructor(dir, { sets = () => [], busy = () => [], now = Date.now } = {}) {
    Object.assign(this, { sets, busy, now }); this.f = path.join(dir, 'help.json'); this.d = { it: {}, cfg: {}, seen: 0, ...readSafe(this.f, {}) }; const { seed } = data(); let add = 0;
    for (const [id, x] of Object.entries(seed.default)) if (!this.d.it[id] && !(this.d.gone || {})[id]) { const q = data().bank.find((y) => y.id === id); if (!q) continue; const { mau, ...h } = x; this.d.it[id] = { st: 'cho', h: check(q, h).h, sig: sigOf(q), by: 'Soạn sẵn trong ứng dụng', at: now(), hist: [], mau: mau ? 1 : undefined }; add++; } if (add) this.save();
  }
  save() { writeSafe(this.f, this.d); }
  q(id) { for (const s of this.sets()) { const q = (s.qs || []).find((x) => x.id === id); if (q) return q; } return data().bank.find((x) => x.id === id) || null; }
  cfg() { return { ...CFG, ...this.d.cfg }; }
  stale(id) { const x = this.d.it[id], q = this.q(id); return !q || !x || x.sig !== sigOf(q); }
  flagOf(id) { const x = this.d.flag || {}; return id in x ? x[id] : data().seed.FLAGS[id] || ''; }
  // danh sách cho Xưởng: ngân hàng có sẵn và mọi câu của thầy cô
  list() { const L = [], seen = new Set(), put = (q, src, sid) => { if (seen.has(q.id)) return; seen.add(q.id); const x = this.d.it[q.id]; L.push({ q, src, sid, flag: this.flagOf(q.id), it: x ? { st: x.st, h: x.h, by: x.by, at: x.at, mau: x.mau, n: x.hist.length, stale: x.sig !== sigOf(q), warn: check(q, x.h).warn } : null }); }; for (const s of this.sets()) if (!s.kind) for (const q of s.qs || []) put(q, s.title, s.id); for (const q of data().bank) put(q, `Ngân hàng IC3 Level ${q.id[0]}`, 'L' + q.id[0]); return L; }
  put(id, raw, by, st = 'cho') { const q = this.q(id); if (!q) return { ok: false, msg: 'Không tìm thấy câu này.' }; const c = check(q, raw); if (c.err.length) return { ok: false, msg: c.err.join('. '), ...c }; const o = this.d.it[id]; if (o && JSON.stringify(o.h) === JSON.stringify(c.h) && o.sig === sigOf(q)) return { ok: true, same: true, ...c }; const hist = o ? [{ at: o.at, by: o.by, h: o.h, st: o.st }, ...o.hist].slice(0, 12) : []; this.d.it[id] = { st, h: c.h, sig: sigOf(q), by: cut(by, 60) || 'Thầy cô', at: this.now(), hist, mau: o ? o.mau : undefined }; return { ok: true, ...c }; }
  op(op, a = {}) {
    const no = (msg) => ({ ok: false, msg }), ids = Array.isArray(a.ids) ? a.ids.map(String) : [];
    if (op === 'list') return { ok: true, L: this.list(), cfg: this.cfg() };
    if (op === 'put') { const r = this.put(String(a.id), a.h, a.by); if (r.ok && !r.same) this.save(); return r; }
    if (op === 'st') { if (!['cho', 'duyet', 'bo'].includes(a.st)) return no('Trạng thái không hợp lệ.'); let n = 0, skip = 0; for (const id of ids) { const x = this.d.it[id]; if (!x) continue; if (a.st === 'duyet' && this.stale(id)) { skip++; continue; } x.st = a.st; x.ok = a.st === 'duyet' ? this.now() : undefined; n++; } this.save(); return { ok: true, n, skip }; }
    if (op === 'hist') { const x = this.d.it[a.id]; return x ? { ok: true, hist: x.hist } : no('Câu này chưa có nội dung.'); }
    if (op === 'back') { const x = this.d.it[a.id], h = x && x.hist[+a.i]; if (!h) return no('Không thấy bản cũ này.'); const r = this.put(a.id, h.h, `Khôi phục bản ${new Date(h.at).toLocaleString('vi-VN')}`); if (r.ok) this.save(); return r; }
    if (op === 'flag') { (this.d.flag = this.d.flag || {})[String(a.id)] = cut(a.text, 400); this.save(); return { ok: true }; }
    if (op === 'cfg') { for (const k of Object.keys(CFG)) if (k in (a.cfg || {})) this.d.cfg[k] = a.cfg[k] ? 1 : 0; this.save(); return { ok: true, cfg: this.cfg() }; }
    if (op === 'export') return { ok: true, json: { format: 'it-island-help', v: 1, at: new Date(this.now()).toISOString(), items: ids.map((id) => ({ id, q: this.q(id) })).filter((x) => x.q).map(({ id, q }) => { const { q: de, t, o, s, L, R, items, a: dapan } = q, x = this.d.it[id]; return { id, sig: sigOf(q), goc: { t, q: de, o, s, L, R, items, a: dapan }, giup: x ? x.h : {} }; }) } };
    if (op === 'check' || op === 'import') return this.imp(a.json, op === 'import', a.by, a.only);
    if (op === 'undo') { if (!this.d.last) return no('Không có lượt nhập nào để hoàn tác.'); for (const [id, x] of Object.entries(this.d.last)) if (x) this.d.it[id] = x; else delete this.d.it[id]; const n = Object.keys(this.d.last).length; delete this.d.last; this.save(); return { ok: true, n }; }
    return no('Lệnh không hợp lệ.');
  }
  // json: chữ hoặc đối tượng. Kiểm hết trước, chỉ ghi các câu hợp lệ; cất bản cũ để hoàn tác cả lượt
  imp(json, go, by, only) {
    let j = json; if (typeof j === 'string') { if (j.length > 2e7) return { ok: false, msg: 'Tệp quá lớn.' }; const s = j.replace(/^\ufeff/, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''); try { j = JSON.parse(s); } catch (e) { const m = /position (\d+)/.exec(e.message), p = m ? +m[1] : -1; return { ok: false, msg: `Không đọc được JSON${p >= 0 ? `, lỗi ở dòng ${s.slice(0, p).split('\n').length}` : ''}. Thường do AI viết dở hoặc thừa chữ. Nhờ AI gửi lại trọn vẹn.` }; } }
    const L = Array.isArray(j) ? j : j && Array.isArray(j.items) ? j.items : null; if (!L) return { ok: false, msg: 'Tệp không đúng mẫu: cần có danh sách "items".' }; if (j.format && j.format !== 'it-island-help') return { ok: false, msg: 'Tệp này không phải nội dung hỗ trợ của IT Island.' }; if (j.v > 1) return { ok: false, msg: 'Tệp thuộc phiên bản mới hơn. Hãy cập nhật IT Island.' };
    const seen = new Set(), rep = L.slice(0, 2000).map((x, i) => { const id = x && typeof x === 'object' ? String(x.id || '') : '', r = { i: i + 1, id, err: [], warn: [] }; if (!id) { r.err.push('Thiếu mã câu'); return r; } if (seen.has(id)) { r.err.push('Mã câu bị lặp trong tệp'); return r; } seen.add(id); const q = this.q(id); if (!q) { r.err.push('Không có câu nào mang mã này'); return r; } r.q = q.q; if (x.goc && x.goc.a !== undefined && JSON.stringify(x.goc.a) !== JSON.stringify(q.a)) r.err.push('Đáp án gốc trong tệp đã bị đổi. Không nhận câu này'); if (x.goc && x.goc.q !== undefined && String(x.goc.q).trim() !== String(q.q).trim()) r.err.push('Đề gốc trong tệp đã bị đổi'); if (x.sig && x.sig !== sigOf(q)) r.err.push('Câu hỏi đã được sửa sau khi xuất tệp. Xuất lại rồi làm lại câu này'); const c = check(q, x.giup); r.err.push(...c.err); r.warn = c.warn; const o = this.d.it[id]; r.st = !o ? 'mới' : JSON.stringify(o.h) === JSON.stringify(c.h) ? 'không đổi' : 'thay bản cũ'; r.h = c.h; return r; });
    const good = rep.filter((r) => !r.err.length && r.st !== 'không đổi' && (!Array.isArray(only) || only.includes(r.id))); if (go && good.length) { this.d.last = {}; for (const r of good) { const o = this.d.it[r.id]; this.d.last[r.id] = o ? structuredClone(o) : null; this.put(r.id, r.h, by || 'Nhập từ AI'); } this.save(); }
    return { ok: true, rep, good: good.length, bad: rep.filter((r) => r.err.length).length, done: !!go };
  }
  // gửi xuống máy học sinh. Đề kiểm tra chính thức và trận đang diễn ra: không gửi gì, kể cả gợi ý
  pub(ids) {
    const no = new Set(this.busy()); for (const s of this.sets()) if (isOfficial(s)) for (const q of s.qs || []) no.add(q.id); const H = {}; for (const id of (Array.isArray(ids) ? ids : []).slice(0, 200).map(String)) { const x = this.d.it[id]; if (x && x.st === 'duyet' && !no.has(id) && !this.stale(id)) H[id] = x.h; } return { ok: true, cfg: this.cfg(), H, no: ids.filter((id) => no.has(String(id))) };
  }
}
module.exports = { HelpStore, check, sigOf, esm };
