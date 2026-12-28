// Ví IT Coin, kho đồ, huy hiệu của học sinh. Chạy trên máy thầy cô; đây là nơi DUY NHẤT quyết định số dư.
// Mọi thứ nằm trong một quyển sổ chỉ ghi thêm (economy/ledger.jsonl), mỗi dòng là một giao dịch trọn vẹn: tiền và đồ đi cùng một dòng nên không thể trừ tiền mà mất đồ.
// Số dư, kho đồ, lịch sử đều tính lại từ sổ khi mở ứng dụng. Không sửa, không xoá dòng cũ; làm nhầm thì ghi thêm dòng điều chỉnh.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { esm } = require('./rt-match'), { regrade } = require('./grade'), { classKey } = require('./classkey');
const D = esm('eco-data.js'), PET = esm('pet-data.js'), V = 1;
const rid = () => crypto.randomBytes(9).toString('base64url'), int = (v) => Number.isSafeInteger(v), cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n), plain = (s) => cut(s, 60).toLowerCase();
const day = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, week = (t) => { const d = new Date(t); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return day(d); };
let BANK = null; // ngân hàng câu IC3 có sẵn: máy thầy cô tự chấm lại, không tin điểm máy học sinh báo
const bank = () => BANK || (BANK = [1, 2].map((l) => new Function(fs.readFileSync(path.join(__dirname, 'src', 'ic3', `bank-l${l}.js`), 'utf8').replace(/^export default /m, 'return '))()));

// quyền sở hữu ghi theo từng giao dịch cấp đồ: hoàn tác một lần tặng chỉ thu lại phần do chính lần tặng đó cấp, không đụng món em đã mua
const own = (M, k, L) => { if (!k) return; const l = M.get(k) || []; if (L.k !== 'adj') M.set(k, [...l, L.i]); else { const r = l.filter((i) => i !== L.x); r.length ? M.set(k, r) : M.delete(k); } };

class Economy {
  // acc: danh sách tài khoản (accounts.js); cfg: nơi lưu trần Coin trò chơi; onTx(u, giao dịch[]): báo cho máy học sinh sau khi đã ghi xong xuống đĩa
  constructor({ dir, acc, cfg = {}, onTx = () => {}, now = Date.now, io = fs }) {
    Object.assign(this, { dir: path.join(dir, 'economy'), acc, cfg, onTx, now, io }); this.file = path.join(this.dir, 'ledger.jsonl'); this.q = []; this.busy = null; this.ls = new Map(); fs.mkdirSync(this.dir, { recursive: true }); this.load(); this.backup();
  }

  // ---------- sổ ----------
  load() {
    this.W = new Map(); this.byU = new Map(); this.T = new Map(); this.warn = []; this.id = ''; this.len = 0; let raw = Buffer.alloc(0); try { raw = fs.readFileSync(this.file); } catch (e) { if (e.code !== 'ENOENT') throw e; } // không đọc được sổ thì dừng, tuyệt đối không mở sổ mới đè lên
    let at = 0, n = 0; while (at < raw.length) { const e = raw.indexOf(10, at); n++; if (e < 0) break; let L = null; try { L = JSON.parse(raw.toString('utf8', at, e)); } catch {} if (L && L.k === 'head') { if (L.v > V) throw new Error('Sổ Coin do bản mới hơn tạo. Hãy cập nhật ứng dụng giáo viên.'); this.id = L.id; } else if (!L || !this.ok(L)) this.warn.push(`dòng ${n}`); else this.apply(L); at = e + 1; }
    if (at < raw.length) { fs.writeFileSync(path.join(this.dir, `dong-dang-do-${Date.now()}.txt`), raw.subarray(at)); fs.truncateSync(this.file, at); } // mất điện giữa lúc ghi: dòng cuối dở dang chưa từng được báo thành công, cất riêng rồi bỏ
    this.len = at; if (!this.id) { this.id = rid(); const h = JSON.stringify({ k: 'head', v: V, id: this.id, t: this.now() }) + '\n'; if (at) this.warn.push('thiếu dòng đầu'); fs.appendFileSync(this.file, h); this.len += Buffer.byteLength(h); }
  }
  ok(L) { return typeof L.i === 'string' && typeof L.w === 'string' && typeof L.k === 'string' && int(L.a) && int(L.b) && L.b >= 0 && Number.isFinite(L.t) && !this.T.has(L.i); }
  apply(L) {
    let w = this.W.get(L.w); if (!w) { w = { w: L.w, u: L.u, n: '', bal: 0, in: 0, out: 0, inv: new Map(), bg: new Map(), ev: new Map(), tx: [], day: '', game: 0, wk: '', learn: new Set(), lessons: 0, at: 0 }; this.W.set(L.w, w); }
    const gap = L.b - w.bal - L.a; if (gap) { this.warn.push(`số dư lệch ở giao dịch ${L.i}`); if (gap > 0) w.in += gap; else w.out -= gap; } // một dòng trước đó bị hỏng: tin số dư đã ghi trong dòng này, không để em mất tiền hay âm tiền
    w.bal = L.b; if (L.a > 0) w.in += L.a; else w.out -= L.a; w.at = L.t; this.T.set(L.i, L); w.tx.push(L); if (L.e) w.ev.set(L.e, L.i);
    if (L.k === 'open') { w.n = L.n; w.cr = L.cr; const o = this.byU.get(L.u); if (!o || !o.includes(w)) this.byU.set(L.u, [...(o || []), w]); } own(w.inv, L.it, L); own(w.bg, L.bg, L); if (L.x) { const o = this.T.get(L.x); if (o) o.rev = L.i; w.ev.set('rev:' + L.x, L.i); }
    if (D.GAME.includes(L.s)) { const d = day(L.t); if (w.day < d) { w.day = d; w.game = 0; } if (w.day === d) w.game += L.a; } if (D.LEARN.includes(L.s) || L.s === 'again') { const k = week(L.t); if (w.wk < k) { w.wk = k; w.learn = new Set(); } if (w.wk === k) w.learn.add(String(L.e).replace(/^again:[^:]*:/, '').replace(/^(learn|room):/, '')); /* dòng cũ hơn (gộp từ máy khác) không xoá số đếm hiện tại */ if (L.s === 'lesson') w.lessons++; }
  }
  // Ghi một nhóm giao dịch: tính vào bộ nhớ ngay (lệnh sau thấy số dư mới), chỉ báo thành công khi đĩa đã nhận. Nhiều máy cùng lúc thì gộp một lần ghi.
  async flush() {
    await null; while (this.q.length) {
      const Q = this.q.splice(0), buf = Buffer.from(Q.flatMap((q) => q.L).map((x) => { const { rev, ...o } = x; return JSON.stringify(o) + '\n'; }).join('')); let fh = null;
      try { fh = await this.io.promises.open(this.file, 'a'); await fh.appendFile(buf); await fh.datasync(); await fh.close(); fh = null; this.len += buf.length; } catch (e) {
        if (fh) await fh.close().catch(() => {}); try { fs.truncateSync(this.file, this.len); } catch {} const rest = this.q.splice(0); try { this.load(); } catch (e2) { this.dead = 'Không đọc lại được sổ Coin sau khi ghi lỗi. Kiểm tra ổ đĩa rồi mở lại ứng dụng.'; console.error('Sổ Coin:', e2.message); } // đĩa đầy, lỗi ghi: trả bộ nhớ về đúng những gì đã nằm trên đĩa, mọi lệnh đang chờ đều báo thất bại
        for (const q of [...Q, ...rest]) q.no(Object.assign(new Error('Chưa ghi được sổ Coin. Kiểm tra dung lượng ổ đĩa của máy thầy cô.'), { io: true })); console.error('Sổ Coin:', e.message); continue; }
      for (const q of Q) { q.ok(q.L); const by = new Map(); for (const x of q.L) if (x.k !== 'open') by.set(x.u, [...(by.get(x.u) || []), x]); for (const [u, l] of by) try { this.onTx(u, l); } catch (e) { console.warn(e); } }
    }
    this.busy = null; // xoá ngay trong cùng lượt với lần thấy hàng đợi trống: để trễ một nhịp thì lệnh đến đúng lúc đó sẽ nằm chờ mãi
  }
  backup() { const f = path.join(this.dir, `sao-luu-${day(this.now())}.jsonl`); try { if (!fs.existsSync(f)) fs.copyFileSync(this.file, f); for (const x of fs.readdirSync(this.dir).filter((y) => /^sao-luu-/.test(y)).sort().slice(0, -14)) fs.unlinkSync(path.join(this.dir, x)); } catch {} } // mỗi ngày một bản, giữ 14 bản
  // đối chiếu: số dư = tổng nhận − tổng chi, tính lại từ từng dòng
  verify() { const bad = []; let n = 0; for (const w of this.W.values()) { let b = 0; for (const x of w.tx) { b += x.a; n++; if (x.b !== b || b < 0) bad.push(x.i); } if (b !== w.bal || w.bal !== w.in - w.out) bad.push(w.w); } return { wallets: this.W.size, tx: n, bad, warn: this.warn, sum: [...this.W.values()].reduce((a, w) => a + w.bal, 0) }; }

  // ---------- ví ----------
  // ví gắn với tài khoản (tên đăng nhập + lúc tạo). Xoá tài khoản rồi tạo lại cho em khác thì là ví mới; tạo lại đúng họ tên cũ thì nhận lại ví cũ. Sửa họ tên thì ví đi theo tài khoản (thêm dòng open mới cho cùng ví)
  wal(u, L) { const a = this.acc && this.acc.find(u); if (!a) return null; const O = this.byU.get(a.u) || []; let w = O.find((x) => x.cr && x.cr === a.created) || O.findLast((x) => x.n === plain(a.name)); if (!L) return w || null; if (w && w.cr === (a.created || 0) && w.n === plain(a.name)) return w; const x = { i: rid(), w: w ? w.w : rid(), u: a.u, k: 'open', a: 0, b: w ? w.bal : 0, t: this.now(), n: plain(a.name), cr: a.created || 0 }; L.push(x); this.apply(x); return this.W.get(x.w); }
  tx(w, k, o) { const a = o.a || 0; if (!int(a) || w.bal + a < 0) throw new Error('Số Coin không hợp lệ'); return { i: rid(), w: w.w, u: w.u, k, a, b: w.bal + a, t: this.now(), ...o }; }
  // Tính vào bộ nhớ ngay (lệnh sau thấy số dư mới), chỉ báo thành công khi đĩa đã nhận. Nhiều máy cùng lúc thì gộp một lần ghi.
  // chạy một nhóm lệnh rồi ghi một lần. f(add) thêm giao dịch; ví mới mở cũng nằm trong nhóm
  run(u, f) { if (this.dead) return Promise.resolve({ ok: false, msg: this.dead, io: true }); const L = [], w = this.wal(u, L); if (!w) return Promise.resolve({ ok: false, msg: 'Tài khoản này không có trong danh sách của thầy cô.' }); const add = (k, o) => { const x = this.tx(w, k, o); this.apply(x); L.push(x); return x; }; let r; try { r = f(w, add) || { ok: true }; } catch (e) { if (L.length) this.write(L.splice(0)).catch(() => {}); return Promise.reject(e); } if (!L.length) return this.busy ? this.busy.then(() => this.run(u, f)) : Promise.resolve(r); /* câu trả lời 'đã có rồi' có thể dựa trên dòng chưa xuống đĩa: chờ ghi xong rồi xét lại */ return this.write(L.splice(0)).then(() => r, (e) => ({ ok: false, msg: e.message, io: true })); }
  write(L) { return new Promise((ok, no) => { if (this.dead) return no(Object.assign(new Error(this.dead), { io: true })); this.q.push({ L, ok, no }); if (!this.busy) this.busy = this.flush(); }); }
  cap() { const c = this.cfg.eco && this.cfg.eco.cap; return int(c) ? c : D.CAP; }
  view(u) { const w = this.wal(u); return { ok: true, on: true, bal: w ? w.bal : 0, in: w ? w.in : 0, out: w ? w.out : 0, inv: w ? [...w.inv.keys()] : [], qty: w ? Object.fromEntries([...w.inv].filter(([k]) => D.multi(k)).map(([k, l]) => [k, l.length])) : {}, bg: w ? Object.fromEntries([...w.bg].map(([k, l]) => [k, this.T.get(l[0]).t])) : {}, tx: w ? w.tx.filter((x) => x.k !== 'open' && x.s !== 'again').slice(-60).reverse().map((x) => this.pub(x)) : [], game: w && w.day === day(this.now()) ? w.game : 0, cap: this.cap(), wk: w && w.wk === week(this.now()) ? w.learn.size : 0, wkd: !!(w && w.ev.has('week:' + week(this.now()))), t: this.now() }; }
  pub(x) { return { i: x.i, k: x.k, s: x.s, a: x.a, b: x.b, t: x.t, r: x.r, it: x.it, bg: x.bg, by: x.by ? 'Thầy cô' : undefined, rev: x.rev ? 1 : undefined }; }

  // ---------- thưởng ----------
  earn(w, add, s, e, r, o) { if (w.ev.has(e)) return null; let a = D.RATES[s][0]; if (D.GAME.includes(s)) { const g = w.day === day(this.now()) ? w.game : 0; a = Math.max(0, Math.min(a, this.cap() - g)); } return add('earn', { s, e, a, r: cut(r, 80), ...o }); }
  badge(w, add, id) { if (!w.bg.has(id) && !w.ev.has('bg:' + id)) add('badge', { s: 'badge', e: 'bg:' + id, bg: id, r: D.BADGES[id][0] }); }
  // một lần học được xác nhận. Lần đầu có Coin; học lại trong tuần khác vẫn được đếm cho nhiệm vụ tuần
  learn(w, add, s, ref, title, dup) { const wk = week(this.now()); if (!this.earn(w, add, s, s === 'room' ? 'room:' + ref : 'learn:' + ref, title)) { const x = this.T.get(w.ev.get((s === 'room' ? 'room:' : 'learn:') + ref)), e = `again:${wk}:${ref}`; if (dup || (x && week(x.t) === wk) || w.ev.has(e)) return; /* dup: máy em gửi lại bài cũ, không phải học lại */ add('earn', { s: 'again', e, a: 0, r: cut(title, 80) }); } if (w.wk === wk && w.learn.size >= D.WEEK_NEED) this.earn(w, add, 'week', 'week:' + wk, D.RATES.week[1]); }
  // kết quả đã được máy thầy cô chấm lại (lan.js addResult gọi). Trả null nếu bài không đủ điều kiện
  result(rec, set, dup) {
    if (!rec || !rec.u) return null; let ref, s, g, need, dom = ''; if (set && rec.graded === 'host') { if (!Array.isArray(set.qs) || set.kind === 'lesson') return null; ref = 'set:' + set.id; s = set.due ? 'task' : 'quiz'; g = rec; need = Math.ceil(set.qs.length * 0.8); }
    else { const m = /^L([12])-(?:D([1-7])|MOCK)$/.exec(rec.testId); if (!m || !Array.isArray(rec.ans) || !['practice', 'exam'].includes(rec.mode)) return null; dom = m[2]; const Q = bank()[m[1] - 1].filter((q) => !m[2] || q.d === +m[2]); g = regrade({ id: rec.testId, qs: Q }, rec.qids, rec.ans, false); if (!g) return null; ref = 'bank:' + rec.testId; s = 'quiz'; need = m[2] ? Math.min(10, Q.length) : 40; }
    if (g.total < need || g.score < D.PASS_HALF) return Promise.resolve({ ok: true, a: 0, why: g.total < need ? 'Làm đủ cả bài thì được Coin.' : 'Đúng từ một nửa số câu thì được Coin. Em làm lại nhé.' });
    return this.run(rec.u, (w, add) => { const b0 = w.bal; this.learn(w, add, s, ref, rec.testTitle || (set && set.title), dup); if (g.score === 1000) this.earn(w, add, 'full', 'full:' + ref, rec.testTitle); if (dom === '2' && g.score >= 700) this.badge(w, add, 'citizen'); return { ok: true, a: w.bal - b0, why: w.bal > b0 ? '' : 'Bài này em đã nhận Coin rồi.' }; });
  }
  // bài giảng: máy thầy cô tự bấm giờ từ lúc em mở tới lúc em học xong
  lesson(u, set, op) { const k = u + '|' + set.id, t = this.now(), need = Math.min(600, Math.max(45, ((set.slides && set.slides.length) || 1) * 5)); if (op === 'open') { if (!this.ls.has(k)) this.ls.set(k, t); if (this.ls.size > 5000) this.ls.delete(this.ls.keys().next().value); return Promise.resolve({ ok: true, need }); } const s = this.ls.get(k), left = s === undefined ? need : need - Math.floor((t - s) / 1000); if (left > 0) return Promise.resolve({ ok: true, a: 0, why: `Bài này cần xem khoảng ${need} giây mới được Coin. Em xem lại thêm nhé.` }); this.ls.delete(k); return this.run(u, (w, add) => { const b0 = w.bal; this.learn(w, add, 'lesson', 'ls:' + set.id, set.title); if (w.lessons >= 5) this.badge(w, add, 'explorer'); return { ok: true, a: w.bal - b0 }; }); }
  // trận nhiều người đã xong bình thường. P: [{ u, win, badge }]. Thắng máy (chỉ có một bạn thật) thì tính là tham gia
  match(id, name, P) { const real = P.length > 1; return Promise.all(P.map((p) => this.run(p.u, (w, add) => { this.earn(w, add, p.win && real ? 'win' : 'join', 'm:' + id, name); if (p.badge) this.badge(w, add, p.badge); }))); }

  // ---------- cửa hàng ----------
  // nội thất mua được nhiều cái: mỗi lần bấm có mã riêng (req), gửi lại cùng mã thì không trừ thêm
  buy(u, key, seen, req) {
    const p = D.priceOf(key), many = D.multi(key), e = many ? 'buy:' + req : undefined; if (many && (typeof req !== 'string' || !/^[\w-]{8,40}$/.test(req))) return Promise.resolve({ ok: false, msg: 'Lệnh mua thiếu mã, em thử lại nhé.' }); if (!p) return Promise.resolve({ ok: false, msg: 'Món này không bán.' });
    return this.run(u, (w, add) => { if (many ? w.ev.has(e) : w.inv.has(key)) return { ok: true, had: true, msg: many ? 'Lần mua này đã xong rồi.' : 'Em đã có món này rồi, không trừ thêm Coin.' }; if (many && (w.inv.get(key) || []).length >= D.MULTI_MAX) return { ok: false, msg: `Mỗi loại nội thất có tối đa ${D.MULTI_MAX} cái.` }; if (seen !== p) return { ok: false, price: p, msg: 'Giá vừa đổi. Em xem lại giá rồi mua nhé.' }; if (w.bal < p) return { ok: false, short: p - w.bal, msg: `Em còn thiếu ${p - w.bal} Coin.` }; add('buy', { s: 'shop', it: key, a: -p, r: key, e }); return { ok: true }; });
  }
  // số lượng đang sở hữu theo sổ, dùng cho nội thất và thú cưng
  pubShow(u) { const w = this.wal(u); return w ? { bg: [...w.bg.keys()], rooms: w.tx.filter((x) => x.s === 'room' && !x.rev).slice(-6).reverse().map((x) => cut(x.r, 60)) } : { bg: [], rooms: [] }; } // danh hiệu và bài đã duyệt: phần khách thăm nhà được thấy
  count(u, key) { const w = this.wal(u); return w ? (w.inv.get(key) || []).length : 0; }
  // bỏ đồ của Cửa hàng mà em chưa có khỏi ngoại hình gửi cho bạn khác
  clean(u, L) { if (!L || typeof L !== 'object') return L; let w; for (const c of Object.keys(D.SHOP)) if (D.needOwn(c, L[c])) { if (w === undefined) w = this.wal(u); if (!w || !w.inv.has(c + ':' + L[c])) L[c] = D.NO_ITEM[c] || 'none'; } if (L.pt !== undefined) { const w2 = this.wal(u); L.pt = PET.cleanPub(L.pt, (k) => !!w2 && w2.inv.has(k)); if (!L.pt.length) delete L.pt; } return L; }

  // ---------- thầy cô ----------
  // tặng cho nhiều em. id là mã đợt: gửi lại cùng mã thì em nào nhận rồi được bỏ qua, chỉ làm phần còn thiếu. may(u): em này có thuộc lớp mình dạy không
  async grant({ id, users, a = 0, bg, it, r }, by, may) {
    if (typeof id !== 'string' || !/^[\w-]{8,40}$/.test(id) || !Array.isArray(users) || !users.length || users.length > 300) return { ok: false, msg: 'Chọn học sinh trước.' }; if (!int(a) || a < 0 || a > D.GIVE_MAX) return { ok: false, msg: `Số Coin từ 0 đến ${D.GIVE_MAX}.` }; if (bg && !Object.hasOwn(D.BADGES, bg)) return { ok: false, msg: 'Không có huy hiệu này.' }; if (it && !D.priceOf(it) && !D.isGift(it)) return { ok: false, msg: 'Món này không tặng được.' }; if (!a && !bg && !it) return { ok: false, msg: 'Chọn Coin, huy hiệu hoặc món đồ để tặng.' }; r = cut(r, 100); if (!r) return { ok: false, msg: 'Ghi lý do khen thưởng.' };
    const out = { ok: true, id, done: [], had: [], fail: [] };
    await Promise.all([...new Set(users.map(String))].map(async (u) => { if (!may(u)) return out.fail.push([u, 'không thuộc lớp thầy cô phụ trách']); const x = await this.run(u, (w, add) => { if (w.ev.has('gv:' + id)) return { ok: true, had: true }; const dup = [bg && w.bg.has(bg) && 'đã có huy hiệu này', it && !D.multi(it) && w.inv.has(it) && 'đã có món này'].filter(Boolean); if (dup.length && !a) return { ok: true, had: true }; add('gift', { s: 'gv', e: 'gv:' + id, a, bg: bg && !w.bg.has(bg) ? bg : undefined, it: it && (D.multi(it) || !w.inv.has(it)) ? it : undefined, r, by, g: id }); }).catch((e) => ({ ok: false, msg: e.message })); x.ok ? (x.had ? out.had : out.done).push(u) : out.fail.push([u, x.msg]); }));
    return out;
  }
  // hoàn tác một lần tặng: thêm dòng điều chỉnh có lý do. Em đã tiêu một phần thì chỉ lấy lại phần còn, không để số dư âm
  undo(i, r, by, may) { const x = this.T.get(String(i)); r = cut(r, 100); if (!x || x.k !== 'gift') return Promise.resolve({ ok: false, msg: 'Chỉ hoàn tác được lần thầy cô tặng.' }); if (!may(x.u)) return Promise.resolve({ ok: false, msg: 'Em này không thuộc lớp thầy cô phụ trách.' }); if (!r) return Promise.resolve({ ok: false, msg: 'Ghi lý do hoàn tác.' }); const w = this.W.get(x.w); if (w.ev.has('rev:' + x.i)) return Promise.resolve({ ok: false, msg: 'Lần tặng này đã hoàn tác rồi.' }); const a = Math.min(x.a, w.bal), t = this.tx(w, 'adj', { s: 'gv', a: -a, it: x.it, bg: x.bg, x: x.i, r, by }); this.apply(t); return this.write([t]).then(() => ({ ok: true, back: a, lost: x.a - a }), (e) => ({ ok: false, msg: e.message })); }
  // bài thực hành (Word, Excel, lắp máy…) do máy học sinh tự chấm nên không tự cộng: chờ thầy cô duyệt
  claims(results, may) { const M = new Map(), from = this.now() - 21 * 864e5; for (const r of results) { if (!r.u || !['office', 'pcbuild'].includes(r.mode) || r.score < 700 || r.at < from || !may(r.u)) continue; const w = this.wal(r.u); if (w && w.ev.has('room:' + r.testId)) continue; const k = r.u + '|' + r.testId, o = M.get(k); if (!o || r.score > o.score) M.set(k, { u: r.u, name: r.name, cls: r.class, ref: r.testId, title: r.testTitle, score: r.score, at: r.at }); } return [...M.values()].sort((a, b) => b.at - a.at).slice(0, 300); }
  async approve(list, results, by, may) { const C = new Map(this.claims(results, may).map((c) => [c.u + '|' + c.ref, c])), out = { ok: true, done: 0, skip: 0, fail: 0 }; await Promise.all((Array.isArray(list) ? list : []).slice(0, 300).map(async ([u, ref]) => { const c = C.get(u + '|' + ref); if (!c) return out.skip++; const x = await this.run(u, (w, add) => { this.learn(w, (k, o) => add(k, { ...o, by }), 'room', c.ref, c.title); const m = /^mos-(word|excel|ppt)$/.exec(c.ref); if (c.score >= 800) { if (m) this.badge(w, add, m[1]); else if (/^pc/i.test(c.ref)) this.badge(w, add, 'tech'); } }); x.ok ? out.done++ : out.fail++; })); return out; }
  history(may, n = 200) { const L = []; for (const x of [...this.T.values()].reverse()) { if (!['gift', 'adj'].includes(x.k) || !may(x.u)) continue; L.push({ ...x, name: (this.acc.find(x.u) || {}).name || x.u }); if (L.length >= n) break; } return L; }
  overview(may) { return this.acc.list().list.filter((a) => may(a.u)).map((a) => { const w = this.wal(a.u); return { u: a.u, name: a.name, cls: a.cls, k: classKey(a.school, a.cls), bal: w ? w.bal : 0, in: w ? w.in : 0, bg: w ? w.bg.size : 0, inv: w ? w.inv.size : 0 }; }); }

  // ---------- chuyển đổi và gộp sổ ----------
  // Bản 1: mở ví 0 Coin cho tài khoản đang có. Đồ mở bằng cấp độ, Nông trại, huy hiệu cũ vẫn tính theo điều kiện cũ nên không phải chuyển gì. Chạy lại không tạo thêm
  async migrate({ dry = true } = {}) { const A = this.acc.list().list, miss = A.filter((a) => !this.wal(a.u)); if (dry) return { dry, version: V, accounts: A.length, open: miss.length, have: A.length - miss.length }; for (const a of miss) { const L = []; this.wal(a.u, L); if (L.length) await this.write(L); } return { dry, version: V, accounts: A.length, open: miss.length, have: A.length - miss.length }; }
  // gộp sổ từ máy thầy cô khác. Giao dịch đã có thì bỏ qua; cùng một phần thưởng nhận ở hai máy thì chỉ tính một lần, trừ khi em đã tiêu số đó
  async merge(text, { dry = true } = {}) {
    const out = { dry, add: 0, same: 0, twice: 0, bad: 0, who: 0 }, L = []; const src = []; for (const l of String(text).split('\n')) { if (!l) continue; let x; try { x = JSON.parse(l); } catch { out.bad++; continue; } if (x.k === 'head') { if (x.id === this.id) return { ok: false, msg: 'Đây là sổ của chính máy này.' }; continue; } if (typeof x.i !== 'string' || typeof x.w !== 'string' || !int(x.a) || !Number.isFinite(x.t)) { out.bad++; continue; } src.push(x); }
    if (!src.length) return { ok: false, msg: 'Tệp này không phải sổ Coin.' }; while (this.busy) await this.busy; const keep = new Set(), G = new Map(); for (const x of src) G.set(x.w, [...(G.get(x.w) || []), x]);
    for (const list of G.values()) { const o = list.find((x) => x.k === 'open'); let w = this.W.get(list[0].w) || (o && this.byU.get(o.u) || []).find((y) => y.n === o.n) || null; if (!w && o) { const t = { ...o, b: 0 }; L.push(t); this.apply(t); w = this.W.get(o.w); } if (!w) { out.who++; continue; }
      const N = list.filter((x) => { if (x.k === 'open') return false; if (this.T.has(x.i)) { out.same++; return false; } return true; }); let spare = w.bal + N.reduce((a, x) => a + x.a, 0); for (const x of N) if (x.a >= 0 && x.k !== 'buy' && x.e && w.ev.has(x.e) && spare - x.a >= 0) { spare -= x.a; keep.add(x.i); out.twice++; } const R = N.filter((x) => !keep.has(x.i)).sort((a, b) => (b.a > 0) - (a.a > 0) || a.t - b.t); // cộng trước, trừ sau: không lúc nào âm
      for (const x of R) { if (x.it && x.k === 'buy' && w.inv.has(x.it)) out.dupItem = (out.dupItem || 0) + 1; const t = { ...x, w: w.w, u: w.u, b: w.bal + x.a, m: 1 }; delete t.rev; if (t.b < 0) { out.bad++; continue; } this.apply(t); L.push(t); out.add++; } }
    if (dry) { this.load(); return { ok: true, ...out }; } if (L.length) await this.write(L); return { ok: true, ...out };
  }
}
module.exports = { Economy, D, day, week, V };
