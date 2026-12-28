// Ngân hàng câu hỏi (từ 2.19): đọc bảng Excel thành câu hỏi, báo lỗi theo đúng dòng và cột, tìm câu trùng, lọc theo chương trình, chủ đề, độ khó, khối.
// Thuần tính toán để kiểm thử bằng Node. Giao diện ở qbank-ui.js. Câu hỏi giữ đúng dạng đang dùng của editor.js, chỉ thêm: sj (chương trình), tp (chủ đề), lv (độ khó 1–3), gr (khối 3–12).
import { SUBJECTS, subjOf } from './subjects.js';
export const LEVELS = ['', 'Dễ', 'Vừa', 'Khó'];
export const norm = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
const L = 'ABCDEFGH', TN = { one: 'Một đáp án', multi: 'Nhiều đáp án', yesno: 'Đúng/Sai', match: 'Ghép nối', order: 'Sắp xếp', drop: 'Chọn từ' };
export const TYPE_NAMES = Object.values(TN), COLS = ['Câu hỏi', 'Dạng câu', ...[...L].map((c) => 'Đáp án ' + c), 'Đáp án đúng', 'Giải thích', 'Chương trình', 'Chủ đề', 'Độ khó', 'Khối lớp', 'Hình ảnh'];
// ---------- nhận cột ----------
const FIND = { q: /^(noi dung )?cau hoi$|^noi dung( cau hoi)?$|^question$/, t: /^(dang|loai)( cau)?( hoi)?$|^type$/, a: /^dap an dung$|^dap an$|^dung$|^correct( answer)?$|^answer$/, e: /giai thich|loi giai|explain/, sj: /^chuong trinh$|^mon( hoc)?$|^level$|^program$/, tp: /^chu de$|^topic$|^domain$/, lv: /^do kho$|^muc do$|^difficulty$/, gr: /^khoi( lop)?$|^lop$|^grade$/, im: /^(hinh )?anh$|^hinh( minh hoa)?$|^image$/ };
export function columns(head) {
  const H = head.map(norm), c = { o: [] }; H.forEach((h, i) => { const m = /^(?:dap an|phuong an|lua chon|option|y)? ?([a-h])$/.exec(h); if (m) c.o[m[1].charCodeAt(0) - 97] = i; });
  for (const [k, re] of Object.entries(FIND)) { const i = H.findIndex((h, j) => re.test(h) && !c.o.includes(j)); if (i >= 0) c[k] = i; }
  return c.q !== undefined && c.a !== undefined && c.o.filter((x) => x !== undefined).length >= 2 ? c : null;
}
// ---------- từng ô ----------
const TYPE = [[/^$|mot|1 dap|don|trac nghiem|one|single/, 'one'], [/nhieu|multi/, 'multi'], [/dung.*sai|co.*khong|true|yes/, 'yesno'], [/ghep|noi|match/, 'match'], [/sap xep|thu tu|order/, 'order'], [/chon tu|dien|tha xuong|drop/, 'drop']];
export function typeOf(v) { const s = norm(v); const x = Object.entries(TN).find(([, n]) => norm(n) === s); return x ? x[0] : (TYPE.find(([re]) => re.test(s)) || [])[1]; }
export function subjectOf(v) {
  const s = norm(v).replace(/\blop\b|\bcap do\b/g, ' ').replace(/ +/g, ' ').trim(); if (!s) return ''; const x = SUBJECTS.find((k) => norm(k.n) === s || k.id === s.replace(/ /g, '')); if (x) return x.id;
  let m = /spark.*?([123])/.exec(s); if (m) return 'spark' + m[1]; if ((m = /(?:ic3|gs6|level|lv|^l)\D*(?:6 ?)?(?:level|lv|l)? ?([123])$/.exec(s))) return 'gs' + m[1]; if ((m = /^(?:tin(?: hoc)?|khoi) ?(\d{1,2})$/.exec(s)) && SUBJECTS.some((k) => k.id === 'tin' + m[1])) return 'tin' + m[1]; return null;
}
export function topicIdOf(sj, v) { const s = norm(v); if (!s) return ''; const T = subjOf({ subject: sj }).topics; const x = T.find((t) => norm(t.n) === s || norm(t.id) === s || (/^\d$/.test(s) && t.id === 'd' + s)) || (s.length >= 5 ? T.filter((t) => norm(t.n).includes(s) || s.includes(norm(t.n).replace(/^[a-g] /, ''))) : [])[0]; return x ? x.id : null; }
export const levelOf = (v) => { const s = norm(v); if (!s) return 0; if (/^(1|de|nhan biet|easy)$/.test(s)) return 1; if (/^(2|vua|trung binh|thong hieu|medium)$/.test(s)) return 2; return /^(3|kho|van dung( cao)?|hard)$/.test(s) ? 3 : null; };
export const gradeOf = (v) => { const s = norm(v).replace(/^(khoi|lop) ?/, ''); if (!s) return 0; const n = +s; return Number.isInteger(n) && n >= 3 && n <= 12 ? n : null; };
const letters = (v) => { const s = String(v).trim().toUpperCase(); return /^[A-H](\s*[,;./ và&+]*\s*[A-H])*$/i.test(s) ? [...new Set(s.replace(/VÀ/g, ' ').match(/[A-H]/g))].map((c) => L.indexOf(c)) : /^\d(\s*[,;]\s*\d)*$/.test(s) ? [...new Set(s.match(/\d/g))].map((n) => +n - 1) : null; };
const tf = (v) => { const s = norm(v); return /^(d|dung|t|true|co|yes|1)$/.test(s) ? true : /^(s|sai|f|false|khong|no|0)$/.test(s) ? false : null; };
const BLANK = /_{3,}|…{2,}|\.{5,}/;
const colName = (i) => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };

// rows: [{ n: số dòng trong Excel, c: [ô] }], img: { dòng: dataURL }, files: Map(tên tệp thường → dataURL/tệp). Trả null nếu bảng không có dòng tiêu đề đúng mẫu (khi đó dùng bộ nhận dạng cũ)
export function readBank(rows, { img = {}, files = new Map() } = {}) {
  let c = null, hi = rows.slice(0, 15).findIndex((r) => (c = columns(r.c))); if (hi < 0) return null; const out = [];
  for (const { n, c: R } of rows.slice(hi + 1)) {
    const g = (k) => (c[k] === undefined ? '' : String(R[c[k]] ?? '').trim()), err = [], warn = [], at = (k, m) => err.push({ k, col: k === 'o' ? '' : c[k] === undefined ? '' : colName(c[k]), m });
    if (!g('q') && !c.o.some((i) => R[i]) && !g('a')) continue; // dòng trống hoặc chỉ có ghi chú
    const q = { q: g('q') }, t = typeOf(g('t')), o0 = Array.from(c.o, (i) => (i === undefined ? '' : String(R[i] ?? '').trim())); let last = o0.length; while (last && !o0[last - 1]) last--; const o = o0.slice(0, last), hole = o.findIndex((x) => !x);
    if (!q.q) at('q', 'Chưa có nội dung câu hỏi'); if (!t) at('t', `Không hiểu dạng câu "${g('t')}". Dùng một trong: ${TYPE_NAMES.join(', ')}`);
    if (hole >= 0) err.push({ col: colName(c.o[hole] ?? 0), m: `Đáp án ${L[hole]} bị bỏ trống ở giữa` }); if (o.length < (t === 'yesno' ? 1 : 2)) err.push({ col: colName(c.o[o.length] ?? c.o.find((x) => x !== undefined)), m: t === 'yesno' ? 'Cần ít nhất 1 ý' : 'Cần ít nhất 2 đáp án' });
    const raw = g('a'), T = t || 'one'; q.t = T; const inR = (a) => a.every((i) => i >= 0 && i < o.length), same = o.findIndex((x, i) => x && o.findIndex((y) => norm(y) === norm(x) && y.trim() === x.trim()) < i);
    if (['one', 'multi', 'drop'].includes(T) && same >= 0) err.push({ col: colName(c.o[same]), m: `Đáp án ${L[same]} trùng với đáp án khác` });
    if (T === 'one' || T === 'multi' || T === 'drop') {
      let a = raw ? letters(raw) : null; if (raw && (!a || !inR(a))) { const k = o.findIndex((x) => norm(x) === norm(raw) && norm(raw)); if (k >= 0) a = [k]; }
      if (!raw) at('a', 'Chưa ghi đáp án đúng'); else if (!a) at('a', `Không hiểu "${raw}". Ghi chữ cái, ví dụ B hoặc A, C`); else if (!inR(a)) at('a', `Đáp án "${raw}" không có trong ${o.length} đáp án của câu`);
      else if (T === 'multi' && a.length < 2) at('a', 'Dạng nhiều đáp án cần ít nhất 2 đáp án đúng'); else if (T === 'multi' && a.length === o.length) warn.push('Mọi đáp án đều đúng');
      a = a || [0]; q.o = o; if (T === 'multi' || (a.length > 1 && T === 'one' && !g('t'))) { q.t = 'multi'; q.a = [...a].sort((x, y) => x - y); q.n = a.length; } else { if (a.length > 1) at('a', 'Dạng này chỉ có một đáp án đúng'); q.a = a[0]; }
      if (T === 'drop' && q.q && !BLANK.test(q.q)) at('q', 'Câu chọn từ cần chỗ trống ____ trong câu hỏi');
    } else if (T === 'yesno') {
      const a = raw.split(/[,;\/|]+|\s+(?=[ĐđSsTtFfCcKk])/).map((x) => x.trim().replace(/^[a-hA-H1-8]\s*[-:.)]\s*/, '')).filter(Boolean).map(tf); q.s = o; q.a = a.map(Boolean);
      if (!raw) at('a', 'Chưa ghi Đúng/Sai cho từng ý, ví dụ Đ, S, Đ'); else if (a.includes(null)) at('a', `Không hiểu "${raw}". Ghi Đ hoặc S cho từng ý, ví dụ Đ, S, Đ`); else if (a.length !== o.length) at('a', `Có ${o.length} ý nhưng ghi ${a.length} kết quả`);
    } else if (T === 'match') {
      const P = o.map((x) => x.split(/\s*(?:=>|→|=|\|)\s*/)); const k = P.findIndex((x) => x.length !== 2 || !x[0] || !x[1]); q.L = P.map((x) => x[0]); q.R = P.map((x) => x[1] || ''); q.a = P.map((_, i) => i); if (k >= 0 && o[k]) err.push({ col: colName(c.o[k]), m: `Cặp ${L[k]} cần dạng: vế trái = vế phải` });
    } else { q.items = o; if (raw && letters(raw)) { const a = letters(raw); if (a.length === o.length && inR(a)) q.items = a.map((i) => o[i]); else at('a', `Thứ tự "${raw}" chưa đủ ${o.length} bước. Để trống nếu các bước đã xếp đúng thứ tự`); } }
    if (g('e')) q.e = g('e'); const sj = subjectOf(g('sj')); if (sj) q.sj = sj; else if (sj === null) at('sj', `Không có chương trình "${g('sj')}"`);
    if (g('tp')) { const tp = topicIdOf(q.sj, g('tp')); if (tp) q.tp = tp; else warn.push(q.sj ? `Chủ đề "${g('tp')}" không có trong chương trình này, câu sẽ chưa xếp chủ đề` : 'Có chủ đề nhưng chưa ghi chương trình'); }
    const lv = levelOf(g('lv')), gr = gradeOf(g('gr')); if (lv) q.lv = lv; else if (lv === null) at('lv', `Độ khó "${g('lv')}" không hợp lệ. Dùng Dễ, Vừa, Khó`); if (gr) q.gr = gr; else if (gr === null) at('gr', `Khối "${g('gr')}" không hợp lệ. Dùng số từ 3 đến 12`);
    const im = g('im'); let pic = img[n] || null; if (im && !pic) { const f = files.get(im.split(/[\\/]/).pop().toLowerCase()); if (f) pic = f; else err.push({ col: colName(c.im), m: `Chưa có tệp ảnh "${im}". Chọn kèm ảnh khi nhập, hoặc chèn ảnh thẳng vào dòng này trong Excel`, soft: true }); }
    out.push({ n, q, err: err.filter((x) => !x.soft), warn: [...warn, ...err.filter((x) => x.soft).map((x) => x.m)], pic });
  }
  return out;
}

// ---------- câu trùng ----------
const parts = (q) => (q.o || q.s || q.items || (q.L || []).map((l, i) => l + '=' + ((q.R || [])[(q.a || [])[i]] || '')) || []).map(norm);
export const keyOf = (q) => norm(q.q); export const fullKey = (q) => keyOf(q) + '|' + parts(q).sort().join('|');
// kind: 'same' trùng hẳn (nội dung và các đáp án), 'like' cùng câu hỏi nhưng đáp án khác
export function makeIndex(items) { const F = new Map(), Q = new Map(); const add = (q, ref) => { const k = keyOf(q); if (!k) return; const f = fullKey(q); if (!F.has(f)) F.set(f, ref); if (!Q.has(k)) Q.set(k, ref); }; for (const x of items) add(x.q, x.ref); return { add, find(q) { const f = F.get(fullKey(q)); if (f !== undefined) return { kind: 'same', ref: f }; const k = keyOf(q), r = k ? Q.get(k) : undefined; return r !== undefined ? { kind: 'like', ref: r } : null; } }; }
export function markDup(items, index) { for (const it of items) { it.dup = index.find(it.q); index.add(it.q, { line: it.n }); } return items; }

// ---------- lọc ----------
export const metaOf = (q, set = {}) => { const sj = q.sj || set.subject || '', S = SUBJECTS.find((x) => x.id === sj), g = S && /Khối (\d+)/.exec(S.k); return { sj, tp: q.tp || (q.sj && q.sj !== set.subject ? '' : set.topic) || (q.d && S && S.ic3 ? 'd' + q.d : '') || '', lv: q.lv || 0, gr: q.gr || (g ? +g[1] : gradeOf(String(set.grade || '').replace(/\D.*$/, '')) || 0) }; };
export function filterBank(pool, f) { const s = norm(f.text); return pool.filter(({ q, set }) => { const m = metaOf(q, set); return (!f.set || (set && set.id === f.set)) && (!f.sj || m.sj === f.sj) && (!f.tp || (f.tp === '-' ? !m.tp : m.tp === f.tp)) && (!f.lv || (f.lv === '-' ? !m.lv : m.lv === +f.lv)) && (!f.gr || m.gr === +f.gr) && (!f.t || q.t === f.t) && (!s || norm(q.q + ' ' + parts(q).join(' ')).includes(s)); }); }

// ---------- xuất ----------
const ansCell = (q) => (q.t === 'one' || q.t === 'drop' ? L[q.a] : q.t === 'multi' ? q.a.map((i) => L[i]).join(', ') : q.t === 'yesno' ? q.a.map((x) => (x ? 'Đ' : 'S')).join(', ') : '');
export function toRow(q, set) { const m = metaOf(q, set), S = SUBJECTS.find((x) => x.id === m.sj), T = S && S.topics.find((x) => x.id === m.tp), o = q.o || q.s || q.items || (q.L || []).map((l, i) => `${l} = ${q.R[q.a[i]]}`); return [q.q, TN[q.t] || '', ...[...L].map((_, i) => (o && o[i]) || ''), ansCell(q), q.e || '', S ? S.n : '', T ? T.n : '', LEVELS[m.lv], m.gr || '', (q.media && q.media.f) || '']; }
const W = [52, 15, ...[...L].map(() => 22), 13, 40, 24, 30, 10, 10, 20], NREQ = new Set([0, 2, 3, 10]);
const lists = (n) => [{ col: 1, from: 2, to: n, items: TYPE_NAMES }, { col: 12, from: 2, to: n, ref: `'Danh mục'!$A$2:$A$${SUBJECTS.length + 1}` }, { col: 14, from: 2, to: n, items: LEVELS.slice(1) }, { col: 15, from: 2, to: n, items: ['3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] }];
const catalog = () => { const ic = SUBJECTS.find((s) => s.ic3).topics, tin = SUBJECTS.find((s) => s.id === 'tin6').topics; return { name: 'Danh mục', cols: [30, 12, 44, 58], head: 1, freeze: 1, rows: [['Chương trình', 'Khối', 'Chủ đề của IC3 GS6', 'Chủ đề của Tin học'], ...SUBJECTS.map((s, i) => [s.n, s.k, (ic[i] || {}).n || '', (tin[i] || {}).n || ''])] }; };
export function bankSheets(items) { return [{ name: 'Câu hỏi', cols: W, head: 1, freeze: 1, rows: [COLS.map((v, i) => ({ v, s: NREQ.has(i) ? 'req' : 'head' })), ...items.filter((x) => TN[x.q.t]).map((x) => toRow(x.q, x.set))], lists: lists(Math.max(500, items.length + 200)) }, catalog()]; }
export function templateSheets() {
  const E = [
    ['Thiết bị nào dưới đây dùng để nhập dữ liệu vào máy tính?', 'Một đáp án', 'Màn hình', 'Bàn phím', 'Loa', 'Máy in', '', '', '', '', 'B', 'Bàn phím đưa dữ liệu vào máy tính. Ba thiết bị còn lại đưa dữ liệu ra.', 'IC3 GS6 Level 1', 'Kiến thức cơ bản về công nghệ', 'Dễ', 6, ''],
    ['Những việc nào giúp bảo vệ tài khoản trực tuyến?', 'Nhiều đáp án', 'Đặt mật khẩu dài', 'Cho bạn mượn mật khẩu', 'Bật xác minh hai bước', 'Dùng một mật khẩu cho mọi nơi', '', '', '', '', 'A, C', '', 'IC3 GS6 Level 2', 'An toàn và bảo mật', 'Vừa', 7, ''],
    ['Mỗi ý sau đúng hay sai?', 'Đúng/Sai', 'RAM mất dữ liệu khi tắt máy', 'Ổ cứng là thiết bị nhập', 'CPU xử lí dữ liệu', '', '', '', '', '', 'Đ, S, Đ', '', 'IC3 GS6 Level 1', 'Kiến thức cơ bản về công nghệ', 'Vừa', 6, ''],
    ['Ghép phím tắt với tác dụng.', 'Ghép nối', 'Ctrl + C = Sao chép', 'Ctrl + V = Dán', 'Ctrl + Z = Hoàn tác', '', '', '', '', '', '', 'Cột Đáp án đúng để trống với câu ghép nối.', 'Tin học 6', '', 'Dễ', 6, ''],
    ['Sắp xếp các bước gửi thư điện tử.', 'Sắp xếp', 'Mở hộp thư', 'Bấm Soạn thư', 'Nhập địa chỉ người nhận', 'Bấm Gửi', '', '', '', '', '', 'Ghi các bước theo đúng thứ tự, máy sẽ tự xáo cho học sinh.', 'IC3 GS6 Level 3', 'Truyền thông', 'Dễ', 8, ''],
    ['Phần mềm dùng để tính toán trên bảng tính là ____.', 'Chọn từ', 'Word', 'Excel', 'Paint', '', '', '', '', '', 'B', '', 'Tin học 7', '', 'Dễ', 7, ''],
  ];
  const G = [['Cách điền tệp câu hỏi'], [''], ['Điền từ dòng 2 của trang "Câu hỏi". Sáu dòng có sẵn là ví dụ cho sáu dạng câu, thầy cô xoá đi rồi điền câu của mình.'], ['Cột tiêu đề màu cam là bắt buộc: Câu hỏi, ít nhất hai đáp án, Đáp án đúng (câu ghép nối và sắp xếp được để trống).'], ['Đáp án đúng: ghi chữ cái, ví dụ B. Nhiều đáp án: A, C. Đúng/Sai: ghi lần lượt cho từng ý, ví dụ Đ, S, Đ.'], ['Ghép nối: mỗi ô ghi "vế trái = vế phải". Sắp xếp: ghi các bước theo đúng thứ tự.'], ['Chương trình, Chủ đề: lấy đúng tên ở trang "Danh mục". Độ khó: Dễ, Vừa, Khó. Khối lớp: số từ 3 đến 12.'], ['Hình ảnh, cách 1: chèn ảnh thẳng vào dòng của câu (Chèn, Hình ảnh, Đặt trên ô).'], ['Hình ảnh, cách 2: ghi tên tệp, ví dụ chuot.png, rồi chọn tệp ảnh cùng lúc với tệp Excel khi nhập.'], ['Không đổi tên các cột. Có thể đổi thứ tự cột hoặc bỏ cột không dùng.']];
  return [{ name: 'Câu hỏi', cols: W, head: 1, freeze: 1, rows: [COLS.map((v, i) => ({ v, s: NREQ.has(i) ? 'req' : 'head' })), ...E], lists: lists(500) }, catalog(), { name: 'Hướng dẫn', cols: [120], rows: G.map((r, i) => (i ? r : [{ v: r[0], s: 'title' }])) }];
}
