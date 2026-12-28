// Lõi các môi trường thực hành: mỗi môi trường là một máy trạng thái thuần (init, act, check). Không đụng tới tệp, thư hay mạng thật.
// act trả về trạng thái mới hoặc { err }. check nhìn kết quả cuối, không bắt một chuỗi thao tác duy nhất.
const C = (s) => structuredClone(s), no = (err) => ({ err });
const G = (ok, t, h) => ({ ok: !!ok, t, h }); // một mục tiêu: đạt chưa, mô tả, gợi ý việc làm tiếp

// ---------- Email ----------
export const PEOPLE = { em: ['Em', 'em@truong.vn'], hoa: ['Cô Hoa', 'hoa@truong.vn'], nam: ['Thầy Nam', 'nam@truong.vn'], bich: ['Cô Bích (mẹ An)', 'bich@thu.vn'], dung: ['Chú Dũng (bố Bình)', 'dung@thu.vn'], lan: ['Cô Lan (mẹ Chi)', 'lan@thu.vn'] };
const PH = ['bich', 'dung', 'lan'];
export const inbox = (s, p) => s.sent.filter((m) => m.from !== p && [...m.to, ...m.cc, ...m.bcc].includes(p)).map((m) => ({ ...m, bcc: undefined, kin: m.bcc.includes(p) }));
export const sees = (m, p) => [...m.to, ...m.cc].filter((x) => x !== p); // địa chỉ người khác mà p đọc được trong thư
const blank = (o) => ({ to: [], cc: [], bcc: [], sub: '', att: false, ...o });
const mail = {
  n: 'Hộp thư', les: 'email', init: (t) => ({ me: 'em', d: blank(), sent: t === 'traloi' ? [{ id: 1, from: 'hoa', to: ['em', 'nam'], cc: PH, bcc: [], sub: 'Lịch họp nhóm chiều thứ Sáu', att: false }] : [], k: 1 }),
  act(s0, a) {
    const s = C(s0), d = s.d;
    if (a.t === 'add') { if (!PEOPLE[a.p] || !['to', 'cc', 'bcc'].includes(a.f)) return no('Không có người này'); for (const f of ['to', 'cc', 'bcc']) d[f] = d[f].filter((x) => x !== a.p); d[a.f].push(a.p); return s; }
    if (a.t === 'rm') { for (const f of ['to', 'cc', 'bcc']) d[f] = d[f].filter((x) => x !== a.p); return s; }
    if (a.t === 'sub') { d.sub = String(a.v).slice(0, 120); return s; } if (a.t === 'att') { d.att = !d.att; return s; }
    if (a.t === 'reply' || a.t === 'fwd') { const m = s.sent.find((x) => x.id === a.id); if (!m) return no('Không thấy thư'); s.d = a.t === 'fwd' ? blank({ sub: 'Fwd: ' + m.sub, re: m.id, att: m.att }) : blank({ to: [m.from], cc: a.all ? [...m.to, ...m.cc].filter((x) => x !== s.me && x !== m.from) : [], sub: 'Re: ' + m.sub, re: m.id }); return s; }
    if (a.t === 'send') { if (!d.to.length && !d.cc.length && !d.bcc.length) return no('Thư chưa có người nhận'); s.sent.push({ ...d, id: ++s.k, from: s.me }); s.d = blank(); return s; }
    if (a.t === 'as') { s.me = PEOPLE[a.p] ? a.p : s.me; return s; }
    return no('Không làm được');
  },
  tasks: [
    { id: 'kin', t: 'Gửi thông báo họp cho cô Bích, chú Dũng và cô Lan. Không ai được thấy địa chỉ email của người khác.', check(s) { const M = s.sent.filter((m) => m.from === 'em'), got = (p) => M.some((m) => [...m.to, ...m.cc, ...m.bcc].includes(p)), leak = M.some((m) => PH.some((p) => [...m.to, ...m.cc, ...m.bcc].includes(p) && sees(m, p).some((x) => PH.includes(x)))); return [G(M.length, 'Đã gửi thư', 'Chọn người nhận rồi bấm Gửi.'), G(PH.every(got), 'Cả ba phụ huynh đều nhận được', 'Còn người chưa có trong thư nào.'), G(M.length && !leak, 'Không ai thấy địa chỉ của phụ huynh khác', 'Đổi sang hộp thư của một phụ huynh và xem dòng người nhận.')]; } },
    { id: 'nop', t: 'Nộp bài cho cô Hoa, có tệp đính kèm và tiêu đề rõ ràng. Để thầy Nam cùng biết và cô Hoa cũng thấy điều đó.', check(s) { const m = s.sent.filter((x) => x.from === 'em' && x.to.includes('hoa')).pop() || blank(); return [G(m.to.includes('hoa'), 'Cô Hoa là người nhận chính', 'Đặt cô Hoa ở ô To.'), G(m.cc.includes('nam'), 'Thầy Nam nhận bản sao mà ai cũng thấy', 'Ô nào để người khác cùng biết và không giấu ai?'), G(m.att, 'Có tệp đính kèm', 'Bấm nút Đính kèm trước khi gửi.'), G(m.sub.trim().split(/\s+/).filter(Boolean).length >= 3, 'Tiêu đề nói rõ nội dung (từ 3 chữ)', 'Người đọc chỉ nhìn tiêu đề có biết thư nói gì không?')]; } },
    { id: 'traloi', t: 'Cô Hoa gửi lịch họp cho nhiều người. Em bận chuyện riêng, hãy xin phép riêng cô, đừng để người khác nhận.', check(s) { const m = s.sent.filter((x) => x.from === 'em').pop(); return [G(m && [...m.to, ...m.cc, ...m.bcc].includes('hoa'), 'Cô Hoa nhận được', 'Mở thư của cô rồi chọn một nút trả lời.'), G(m && [...m.to, ...m.cc, ...m.bcc].every((x) => x === 'hoa'), 'Không ai khác nhận thư này', 'Nhìn ô người nhận trước khi gửi: có thừa ai không?')]; } },
  ],
};

// ---------- Quản lí tệp ----------
const dir = (id, name, parent) => ({ id, name, parent, dir: true }), file = (id, name, parent) => ({ id, name, parent });
export const kids = (s, p) => s.N.filter((n) => n.parent === p).sort((a, b) => (b.dir ? 1 : 0) - (a.dir ? 1 : 0) || a.name.localeCompare(b.name, 'vi'));
const under = (s, id, top) => { for (let n = s.N.find((x) => x.id === id); n; n = s.N.find((x) => x.id === n.parent)) if (n.id === top) return true; return false; };
const free = (s, p, name, skip) => !s.N.some((n) => n.parent === p && n.id !== skip && n.name.toLowerCase() === name.toLowerCase());
const uniq = (s, p, name) => { if (free(s, p, name)) return name; const i = name.lastIndexOf('.'), a = i > 0 ? name.slice(0, i) : name, e = i > 0 ? name.slice(i) : ''; for (let k = 2; ; k++) if (free(s, p, `${a} (${k})${e}`)) return `${a} (${k})${e}`; };
const at = (s, pid, name) => s.N.find((n) => n.parent === pid && n.name.toLowerCase() === name.toLowerCase());
const files = {
  n: 'Quản lí tệp', les: 'tep', init: (t) => ({ cur: 'tai', k: 0, clip: null, N: [dir('goc', 'Tài liệu của em', null), dir('tai', 'Tải xuống', 'goc'), dir('toan', 'Toán', 'goc'), dir('van', 'Ngữ văn', 'goc'), dir('rac', 'Thùng rác', null), file('f1', 'bao-cao.docx', 'tai'), file('f2', 'anh-lop.jpg', 'tai'), file('f3', 'bai-hat.mp3', 'tai'), file('f4', 'de-cuong.docx', 'van'), ...(t === 'cuu' ? [{ ...file('f5', 'bai tap moi (2).docx', 'rac'), from: 'toan' }] : [])] }),
  act(s0, a) {
    const s = C(s0), n = a.id && s.N.find((x) => x.id === a.id), sys = (x) => ['goc', 'rac'].includes(x.id);
    if (a.t === 'open') { if (!n || !n.dir) return no('Tệp này chỉ xem trước, không mở phần mềm thật.'); s.cur = n.id; return s; }
    if (a.t === 'mkdir') { if (s.cur === 'rac') return no('Không tạo thư mục trong Thùng rác được.'); s.N.push(dir('d' + ++s.k, uniq(s, s.cur, 'Thư mục mới'), s.cur)); return s; }
    if (a.t === 'ren') { const v = String(a.v || '').trim(); if (!n || sys(n) || n.parent === 'rac') return no('Không đổi tên mục này được.'); if (!v || /[\\/:*?"<>|]/.test(v)) return no('Tên không được trống và không chứa \\ / : * ? " < > |'); if (!free(s, n.parent, v, n.id)) return no('Trong thư mục này đã có mục trùng tên.'); n.name = v.slice(0, 80); return s; }
    if (a.t === 'copy' || a.t === 'cut') { if (!n || sys(n) || n.parent === 'rac') return no('Chọn một tệp hoặc thư mục trước.'); s.clip = { id: n.id, cut: a.t === 'cut' }; return s; }
    if (a.t === 'paste') { const x = s.clip && s.N.find((y) => y.id === s.clip.id); if (!x || x.parent === 'rac') return no('Chưa có gì để dán.'); if (s.cur === 'rac') return no('Không dán vào Thùng rác được.'); if (x.dir && under(s, s.cur, x.id)) return no('Không dán thư mục vào chính nó được.'); if (s.clip.cut) { if (x.parent !== s.cur) { x.name = uniq(s, s.cur, x.name); x.parent = s.cur; } s.clip = null; } else { const cp = (y, p, nm) => { const id = 'c' + ++s.k, sub = s.N.filter((z) => z.parent === y.id); s.N.push({ ...y, id, parent: p, name: nm, goc: y.goc || y.id }); for (const z of sub) cp(z, id, z.name); }; cp(x, s.cur, uniq(s, s.cur, x.name)); } return s; }
    if (a.t === 'del') { if (!n || sys(n)) return no('Không xoá mục này được.'); if (n.parent === 'rac') { const go = (y) => { s.N.filter((z) => z.parent === y.id).forEach(go); s.N = s.N.filter((z) => z.id !== y.id); }; go(n); return s; } if (under(s, s.cur, n.id)) s.cur = n.parent; n.from = n.parent; n.parent = 'rac'; return s; }
    if (a.t === 'back') { if (!n || n.parent !== 'rac') return no('Mục này không ở trong Thùng rác.'); const p = s.N.some((x) => x.id === n.from && x.parent !== 'rac') ? n.from : 'goc'; n.name = uniq(s, p, n.name); n.parent = p; delete n.from; return s; }
    return no('Không làm được');
  },
  tasks: [
    { id: 'doi', t: 'Tệp bao-cao.docx đang nằm trong Tải xuống. Chuyển nó sang thư mục Toán, đừng để lại bản nào ở Tải xuống.', check: (s) => [G(at(s, 'toan', 'bao-cao.docx'), 'Tệp có trong thư mục Toán', 'Chọn tệp, bấm Cắt hoặc Sao chép, rồi mở Toán và Dán.'), G(!s.N.some((n) => n.parent === 'tai' && n.name.startsWith('bao-cao')), 'Tải xuống không còn tệp này', 'Tải xuống vẫn còn một bản. Sao chép và cắt khác nhau ở đâu?')] },
    { id: 'chep', t: 'Tạo thư mục tên “Tin học” trong Tài liệu của em. Chép anh-lop.jpg vào đó nhưng vẫn giữ bản ở Tải xuống.', check(s) { const d = at(s, 'goc', 'Tin học'); return [G(d && d.dir, 'Có thư mục “Tin học” trong Tài liệu của em', 'Mở Tài liệu của em, tạo thư mục mới rồi đổi tên.'), G(d && at(s, d.id, 'anh-lop.jpg'), 'Trong đó có anh-lop.jpg', 'Sao chép ảnh rồi mở thư mục Tin học và Dán.'), G(at(s, 'tai', 'anh-lop.jpg'), 'Bản ở Tải xuống vẫn còn', 'Bản gốc đã đi mất. Thử Hoàn tác và dùng Sao chép.')]; } },
    { id: 'cuu', t: 'Bài tập Toán bị xoá nhầm. Lấy lại nó, rồi đổi tên thành Toan_5A_Tuan5.docx cho dễ tìm.', check(s) { const n = s.N.find((x) => x.id === 'f5'); return [G(n && n.parent !== 'rac', 'Tệp đã ra khỏi Thùng rác', 'Mở Thùng rác, chọn tệp rồi bấm Khôi phục.'), G(n && n.parent === 'toan', 'Tệp nằm trong thư mục Toán', 'Khôi phục đưa tệp về chỗ cũ. Kiểm tra xem nó đang ở đâu.'), G(n && n.parent !== 'rac' && n.name.toLowerCase() === 'toan_5a_tuan5.docx', 'Tên mới đúng yêu cầu, còn đuôi .docx', 'Đổi tên và giữ nguyên phần .docx ở cuối.')]; } },
  ],
};

// ---------- Bảng tính ----------
export const shift = (f, dr, dc) => (typeof f === 'string' && f[0] === '=' ? f.replace(/("[^"]*")|(\$?)([A-Z]{1,2})(\$?)(\d+)(?![\d(A-Z])/gi, (m, str, a, c, b, r) => { if (str) return str; let n = 0; for (const ch of c.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; if (!a) n += dc; const R = b ? +r : +r + dr; if (n < 1 || R < 1) return '#REF!'; let s = ''; while (n) { const k = (n - 1) % 26; s = String.fromCharCode(65 + k) + s; n = (n - 1 - k) / 26; } return `${a}${s}${b}${R}`; }) : f);
const COLS = 'ABCDEF'.split(''), rc = (a) => { const m = /^([A-F])(\d{1,2})$/.exec(a || ''); return m ? [+m[2], COLS.indexOf(m[1])] : null; };
// tính một ô: số, chữ, công thức với + - * / ( ), so sánh không cần; SUM AVERAGE MAX MIN COUNT IF thì IF không có ở mức này
export function value(s, a, seen = []) {
  const raw = s.V[a]; if (raw === undefined || raw === '') return ''; if (typeof raw !== 'string' || raw[0] !== '=') { const n = Number(String(raw).replace(',', '.')); return String(raw).trim() !== '' && Number.isFinite(n) ? n : raw; } if (seen.includes(a)) return '#LỖI vòng'; const T = raw.slice(1).toUpperCase().replace(/;/g, ',').match(/[A-Z]+(?=\()|\$?[A-F]\$?\d+(?::\$?[A-F]\$?\d+)?|\d+(?:\.\d+)?|[-+*/(),]|\S/g) || []; let i = 0; const S = [...seen, a];
  const cells = (t) => { const [x, y] = t.replace(/\$/g, '').split(':').map(rc); if (!x) throw '#REF!'; if (!y) return [t.replace(/\$/g, '')]; const L = []; for (let r = Math.min(x[0], y[0]); r <= Math.max(x[0], y[0]); r++) for (let c = Math.min(x[1], y[1]); c <= Math.max(x[1], y[1]); c++) L.push(COLS[c] + r); return L; };
  const num = (v) => { if (typeof v === 'string' && v[0] === '#') throw v; if (v === '') return 0; if (typeof v !== 'number') throw '#VALUE!'; return v; };
  const F = { SUM: (L) => L.reduce((p, x) => p + x, 0), AVERAGE: (L) => { if (!L.length) throw '#DIV/0!'; return L.reduce((p, x) => p + x, 0) / L.length; }, MAX: (L) => (L.length ? Math.max(...L) : 0), MIN: (L) => (L.length ? Math.min(...L) : 0), COUNT: (L) => L.length };
  const atom = () => { const t = T[i++]; if (t === undefined) throw '#LỖI thiếu'; if (t === '-') return -atom(); if (t === '+') return atom(); if (t === '(') { const v = expr(); if (T[i++] !== ')') throw '#LỖI ngoặc'; return v; } if (/^\d/.test(t)) return +t; if (/^[A-Z]+$/.test(t) && T[i] === '(') { if (!Object.hasOwn(F, t)) throw '#NAME?'; i++; const L = []; while (T[i] !== ')') { if (T[i] === undefined) throw '#LỖI ngoặc'; if (T[i] === ',') { i++; continue; } if (/^\$?[A-F]\$?\d/.test(T[i]) && [',', ')'].includes(T[i + 1])) { for (const c of cells(T[i++])) { const v = value(s, c, S); if (typeof v === 'string' && v[0] === '#') throw v; if (typeof v === 'number') L.push(v); } } else L.push(num(expr())); } i++; return F[t](L); } if (/^\$?[A-F]\$?\d+$/.test(t)) return num(value(s, cells(t)[0], S)); throw '#NAME?'; };
  const term = () => { let v = atom(); while (T[i] === '*' || T[i] === '/') { const o = T[i++], w = atom(); if (o === '/' && w === 0) throw '#DIV/0!'; v = o === '*' ? v * w : v / w; } return v; }; const expr = () => { let v = term(); while (T[i] === '+' || T[i] === '-') v = T[i++] === '+' ? v + term() : v - term(); return v; };
  try { const v = expr(); if (i < T.length) throw '#LỖI cú pháp'; return Math.round(v * 1e9) / 1e9; } catch (e) { if (typeof e === 'string') return e; return '#LỖI'; }
}
const T1 = { A1: 'Món', B1: 'Số lượng', C1: 'Đơn giá', D1: 'Thành tiền', A2: 'Vở', B2: '5', C2: '8000', A3: 'Bút', B3: '10', C3: '5000', A4: 'Thước', B4: '3', C4: '7000', A5: 'Tẩy', B5: '4', C5: '3000' };
const T2 = { ...T1, D1: 'Sau giảm giá', F1: 'Còn trả', F2: '0.9' }, T3 = { A1: 'Tên', B1: 'Lớp', C1: 'Điểm', A2: 'An', B2: '7A', C2: '8', A3: 'Bình', B3: '7B', C3: '6', A4: 'Chi', B4: '7A', C4: '10', A5: 'Dũng', B5: '7C', C5: '7', A6: 'Giang', B6: '7A', C6: '9', E1: 'Tổng', E2: 'Trung bình', E3: 'Cao nhất' };
const uses = (s, a, re) => typeof s.V[a] === 'string' && s.V[a][0] === '=' && re.test(s.V[a].toUpperCase());
const sheet = {
  n: 'Bảng tính', les: 'congthuc', cols: COLS, rows: 8, init: (t) => ({ V: { ...(t === 'khoa' ? T2 : t === 'ham' || t === 'loc' ? T3 : T1) }, hide: [] }),
  act(s0, a) {
    const s = C(s0);
    if (a.t === 'set') { if (!rc(a.c)) return no('Không có ô này'); const v = String(a.v ?? '').slice(0, 80); if (v === '') delete s.V[a.c]; else s.V[a.c] = v; return s; }
    if (a.t === 'fill') { const x = rc(a.c), y = rc(a.to); if (!x || !y) return no('Không có ô này'); if (s.V[a.c] === undefined) return no('Ô đầu đang trống, chưa có gì để kéo.'); for (let r = Math.min(x[0], y[0]); r <= Math.max(x[0], y[0]); r++) for (let c = Math.min(x[1], y[1]); c <= Math.max(x[1], y[1]); c++) if (r !== x[0] || c !== x[1]) s.V[COLS[c] + r] = shift(s.V[a.c], r - x[0], c - x[1]); return s; }
    if (a.t === 'filter') { const c = a.col; s.hide = []; if (a.v) for (let r = 2; r <= sheet.rows; r++) if (s.V['A' + r] !== undefined && String(value(s, c + r)) !== String(a.v)) s.hide.push(r); s.f = a.v ? { col: c, v: a.v } : null; return s; }
    if (a.t === 'sort') { let n = 2; while (s.V['A' + n] !== undefined) n++; const R = []; for (let r = 2; r < n; r++) R.push('ABC'.split('').map((c) => s.V[c + r])); const j = 'ABC'.indexOf(a.col); if (j < 0) return no('Cột này không xếp được'); const k = (x) => (Number.isFinite(+x) ? +x : x); R.sort((x, y) => { const p = k(x[j]), q = k(y[j]); return (typeof p === 'number' && typeof q === 'number' ? p - q : String(p).localeCompare(String(q), 'vi')) * (a.desc ? -1 : 1); }); R.forEach((L, i) => L.forEach((v, c) => { if (v === undefined) delete s.V['ABC'[c] + (i + 2)]; else s.V['ABC'[c] + (i + 2)] = v; })); return s; }
    return no('Không làm được');
  },
  tasks: [
    { id: 'keo', t: 'Tính cột Thành tiền = Số lượng × Đơn giá cho cả bốn món. Dùng công thức để đổi số lượng thì tiền tự đổi.', check: (s) => { const R = [2, 3, 4, 5], ex = { 2: 40000, 3: 50000, 4: 21000, 5: 12000 }; const alt = C(s); alt.V.B3 = '20'; return [G(value(s, 'D2') === 40000, 'D2 ra 40000', 'Bấm ô D2 rồi gõ =B2*C2'), G(R.every((r) => value(s, 'D' + r) === ex[r]), 'Cả bốn dòng đều đúng', 'Chọn D2, bấm Kéo công thức xuống tới dòng 5.'), G(R.every((r) => uses(s, 'D' + r, /[A-F]\$?\d/)) && value(alt, 'D3') === 100000, 'Dùng công thức, không gõ sẵn số', 'Nếu đổi số bút thành 20, ô D3 có tự đổi không?')]; } },
    { id: 'khoa', t: 'Cửa hàng chỉ thu 90% giá (ô F2 = 0.9). Tính cột Sau giảm giá = Số lượng × Đơn giá × F2 cho bốn món, bằng cách viết một công thức rồi kéo.', check: (s) => { const R = [2, 3, 4, 5], ex = { 2: 36000, 3: 45000, 4: 18900, 5: 10800 }, alt = C(s); alt.V.F2 = '0.5'; return [G(value(s, 'D2') === 36000, 'D2 ra 36000', 'Gõ công thức dùng B2, C2 và F2.'), G(R.every((r) => value(s, 'D' + r) === ex[r]), 'Cả bốn dòng đều đúng', 'Dòng dưới ra 0? Nhìn công thức ở D3 xem nó đang lấy ô F nào.'), G(R.every((r) => uses(s, 'D' + r, /\$?F\$?2(?!\d)/)) && value(alt, 'D5') === 6000, 'Mọi dòng cùng dùng ô F2', 'Dấu $ giữ một ô đứng yên khi kéo: $F$2.')]; } },
    { id: 'ham', t: 'Điền F1, F2, F3 bằng hàm: tổng điểm, điểm trung bình và điểm cao nhất của năm bạn.', check: (s) => [G(value(s, 'F1') === 40 && uses(s, 'F1', /SUM|\+/), 'F1 là tổng, bằng 40', 'Hàm tính tổng là SUM. Vùng điểm là C2:C6.'), G(value(s, 'F2') === 8 && uses(s, 'F2', /AVERAGE|\//), 'F2 là trung bình, bằng 8', 'Hàm tính trung bình là AVERAGE.'), G(value(s, 'F3') === 10 && uses(s, 'F3', /MAX/), 'F3 là cao nhất, bằng 10', 'Hàm tìm số lớn nhất là MAX.')] },
    { id: 'loc', t: 'Xếp điểm từ cao xuống thấp, rồi chỉ hiện học sinh lớp 7A. Không xoá dòng nào.', check: (s) => { const D = [2, 3, 4, 5, 6].map((r) => value(s, 'C' + r)), on = [2, 3, 4, 5, 6].filter((r) => !s.hide.includes(r)); return [G(D.every((x, i) => !i || D[i - 1] >= x), 'Điểm xếp từ cao xuống thấp', 'Chọn cột Điểm rồi bấm xếp giảm dần.'), G(on.length === 3 && on.every((r) => value(s, 'B' + r) === '7A'), 'Chỉ còn hiện lớp 7A', 'Dùng bộ lọc ở cột Lớp.'), G(['An', 'Bình', 'Chi', 'Dũng', 'Giang'].every((n) => [2, 3, 4, 5, 6].some((r) => s.V['A' + r] === n)), 'Đủ năm bạn trong dữ liệu', 'Có dòng bị mất. Lọc chỉ ẩn đi, không cần xoá.')]; } },
  ],
};

// ---------- Đám mây ----------
export const DEV = { truong: 'Máy ở trường', nha: 'Máy ở nhà', dt: 'Điện thoại' };
// đồng bộ mọi máy đang có mạng: bản mới lên mây, bản mây về máy; hai bên cùng sửa khi mất mạng thì giữ cả hai
function settle(s) {
  for (let pass = 0; pass < 2; pass++) for (const d of Object.keys(DEV)) {
    const D = s.D[d]; if (!D.net) continue; for (const [n, f] of Object.entries(D.sync)) { const c = s.cloud[n]; if (f.del) { if (c && c.v === f.base) { s.bin[n] = c; delete s.cloud[n]; } delete D.sync[n]; continue; } if (f.dirty) { if (c && c.v !== f.base) { const m = n.replace(/(\.\w+)?$/, ` (bản của ${DEV[d]})$1`); s.cloud[m] = { v: ++s.k, text: f.text }; delete D.sync[n]; } else { s.cloud[n] = { v: ++s.k, text: f.text }; D.sync[n] = { text: f.text, base: s.k }; } } }
    for (const n of Object.keys(D.sync)) if (!s.cloud[n]) delete D.sync[n]; for (const [n, c] of Object.entries(s.cloud)) if (!D.sync[n] || D.sync[n].base !== c.v) D.sync[n] = { text: c.text, base: c.v };
  } return s;
}
const cloud = {
  n: 'Lưu trữ đám mây', les: 'may', init: (t) => settle({ k: 1, cloud: { 'ke-hoach.docx': { v: 1, text: 'Kế hoạch nhóm' } }, bin: {}, D: Object.fromEntries(Object.keys(DEV).map((d) => [d, { net: true, sync: {}, loc: d === 'truong' && t !== 'matmang' ? { 'bai-van.docx': 'Mở bài' } : {} }])) }),
  act(s0, a) {
    const s = C(s0), D = s.D[a.d]; if (['net', 'up', 'edit', 'del', 'editloc'].includes(a.t) && !D) return no('Không có máy này');
    if (a.t === 'net') { D.net = !D.net; return settle(s); } if (a.t === 'up') { if (!(a.n in D.loc)) return no('Không thấy tệp'); if (D.sync[a.n]) return no('Thư mục đồng bộ đã có tệp trùng tên.'); D.sync[a.n] = { text: D.loc[a.n], dirty: true, base: 0 }; delete D.loc[a.n]; return settle(s); }
    if (a.t === 'edit') { const f = D.sync[a.n]; if (!f || f.del) return no('Máy này chưa có tệp đó.'); f.text += ' + sửa ở ' + DEV[a.d].toLowerCase(); f.dirty = true; return settle(s); } if (a.t === 'del') { const f = D.sync[a.n]; if (!f) return no('Không thấy tệp'); f.del = true; f.dirty = false; return settle(s); }
    if (a.t === 'back') { if (!s.bin[a.n]) return no('Không có trong Thùng rác đám mây'); s.cloud[a.n] = { v: ++s.k, text: s.bin[a.n].text }; delete s.bin[a.n]; return settle(s); } return no('Không làm được');
  },
  tasks: [
    { id: 'mang', t: 'Bài văn đang nằm riêng trong ổ cứng máy trường. Làm sao để tối nay mở tiếp được trên máy ở nhà?', check: (s) => [G(s.cloud['bai-van.docx'], 'Bài văn đã lên đám mây', 'Đưa tệp vào thư mục đồng bộ của máy trường. Máy phải có mạng.'), G(s.D.nha.sync['bai-van.docx'], 'Máy ở nhà thấy bài văn', 'Máy ở nhà đã bật mạng chưa?')] },
    { id: 'matmang', t: 'Máy trường mất mạng. Em vẫn sửa ke-hoach.docx ở đó. Hãy làm cho điện thoại cuối cùng thấy đúng bản đã sửa.', check: (s) => { const f = s.D.dt.sync['ke-hoach.docx'], ed = s.log && s.log.off; return [G(ed, 'Đã sửa ở máy trường lúc mất mạng', 'Tắt mạng máy trường trước, rồi bấm Sửa.'), G(ed && f && /máy ở trường/.test(f.text), 'Điện thoại thấy bản đã sửa', 'Bản sửa còn nằm ở máy trường. Khi nào nó mới lên mây được?')]; } },
    { id: 'xoa', t: 'Xoá ke-hoach.docx trên điện thoại rồi nhìn hai máy kia. Sau đó cứu tệp về cho cả ba.', check: (s) => [G(s.log && s.log.del, 'Đã xoá thử và thấy điều xảy ra', 'Bấm Xoá trên điện thoại.'), G(s.log && s.log.del && Object.values(s.D).every((d) => d.sync['ke-hoach.docx']), 'Cả ba máy có lại tệp', 'Tìm trong Thùng rác của đám mây.')] },
  ],
};
{ const a0 = cloud.act; cloud.act = (s, a) => { const r = a0(s, a); if (!r.err) { if (a.t === 'edit' && a.d === 'truong' && !s.D.truong.net) r.log = { ...r.log, off: true }; if (a.t === 'del') r.log = { ...r.log, del: true }; } return r; }; } // nhớ việc đã thử để nhiệm vụ quan sát chấm được

// ---------- Quyền chia sẻ ----------
export const ROLE = { none: 'Chưa chia sẻ', view: 'Người xem', comment: 'Người nhận xét', edit: 'Người chỉnh sửa' };
export const WHO = { co: 'Cô Hoa', nam: 'Nam', mai: 'Mai', la: 'Người lạ có đường liên kết' };
const RK = { none: 0, view: 1, comment: 2, edit: 3 };
export const roleOf = (s, p) => (p === 'la' ? s.link : RK[s.link] > RK[s.R[p]] ? s.link : s.R[p]);
const share = {
  n: 'Quyền chia sẻ', les: 'chiase', init: () => ({ R: { co: 'none', nam: 'none', mai: 'none' }, link: 'none', doc: ['Trường em có một cây phượng.'], sug: [], cmt: [], ver: [], log: {} }),
  act(s0, a) {
    const s = C(s0), r = a.p && (a.p === 'em' ? 'edit' : roleOf(s, a.p)); if (a.t === 'role') { if (!RK.hasOwnProperty(a.r) || !(a.p in s.R)) return no('Không đổi được'); s.R[a.p] = a.r; return s; } if (a.t === 'link') { s.link = RK[a.r] === undefined ? 'none' : a.r; return s; }
    if (['view', 'comment', 'edit', 'sug'].includes(a.t) && !RK[r]) return no(`${WHO[a.p]} chưa có quyền nên không mở được tài liệu.`); const who = a.p === 'em' ? 'em' : WHO[a.p];
    if (a.t === 'view') { s.log[a.p + '.view'] = 1; return s; } if (a.t === 'comment') { if (RK[r] < 2) return no(`${who} chỉ được xem. Nút Nhận xét không bấm được.`); s.cmt.push(`${who}: Nên tả thêm màu hoa.`); s.log[a.p + '.comment'] = 1; return s; }
    if (a.t === 'edit') { if (RK[r] < 3) return no(`${who} không gõ được vào bài. Quyền hiện tại: ${ROLE[r]}.`); s.ver.push([...s.doc]); s.doc.push(`Câu do ${who} thêm.`); s.log[a.p + '.edit'] = 1; return s; } if (a.t === 'sug') { if (RK[r] < 2) return no(`${who} chỉ được xem nên không đề xuất được.`); s.sug.push({ who, text: `Câu ${who} đề xuất.` }); return s; }
    if (a.t === 'yes' || a.t === 'no') { const x = s.sug.shift(); if (!x) return no('Không có đề xuất nào đang chờ.'); if (a.t === 'yes') { s.ver.push([...s.doc]); s.doc.push(x.text); s.log.yes = 1; } return s; } if (a.t === 'back') { if (!s.ver.length) return no('Chưa có bản cũ nào.'); s.doc = s.ver.pop(); return s; } return no('Không làm được');
  },
  tasks: [
    { id: 'du', t: 'Cho cô Hoa chỉ đọc, Nam góp ý được nhưng không sửa được, Mai sửa được. Người lạ không mở được.', check: (s) => [G(roleOf(s, 'co') === 'view', 'Cô Hoa đọc được, không làm gì thêm', 'Chọn quyền vừa đủ để đọc.'), G(roleOf(s, 'nam') === 'comment', 'Nam góp ý được, không sửa được', 'Có một quyền nằm giữa xem và sửa.'), G(roleOf(s, 'mai') === 'edit', 'Mai sửa được', 'Mai cần quyền cao hơn Nam.'), G(s.link === 'none', 'Người có đường liên kết không mở được', 'Tắt chia sẻ bằng đường liên kết.')] },
    { id: 'dexuat', t: 'Mai có quyền sửa nhưng muốn em xem trước. Để Mai góp một câu mà bài chỉ đổi khi em đồng ý.', check: (s) => [G(roleOf(s, 'mai') !== 'none', 'Mai mở được tài liệu', 'Chia sẻ cho Mai trước.'), G(s.log.yes, 'Câu của Mai vào bài sau khi em chấp nhận', 'Dùng Đề xuất dưới tên Mai, rồi bấm Chấp nhận dưới tên em.'), G(!s.log['mai.edit'], 'Mai không sửa thẳng vào bài', 'Mai đã sửa thẳng. Hoàn tác rồi thử Đề xuất.')] },
  ],
};

// ---------- RAM và ổ lưu trữ ----------
export const APPS = { word: ['Soạn thảo', 1], web: ['20 thẻ trình duyệt', 2.5], game: ['Trò chơi', 3], nhac: ['Nghe nhạc', 0.5] };
export const usedRam = (s) => (s.on ? 1 + s.app.reduce((n, a) => n + APPS[a][1], 0) : 0);
const ram = {
  n: 'RAM và ổ lưu trữ', les: 'ram', init: (t) => ({ on: true, ram: 4, app: t === 'luu' ? ['word'] : [], text: '', disk: '', log: {} }),
  act(s0, a) {
    const s = C(s0); if (!s.on && !['on', 'ram'].includes(a.t)) return no('Máy đang tắt.');
    if (a.t === 'open') { if (!APPS[a.a] || s.app.includes(a.a)) return no('Đã mở rồi.'); s.app.push(a.a); if (a.a === 'word') s.text = s.disk; return s; } if (a.t === 'close') { if (!s.app.includes(a.a)) return no('Chưa mở.'); s.app = s.app.filter((x) => x !== a.a); if (a.a === 'word') s.text = ''; return s; }
    if (a.t === 'type') { if (!s.app.includes('word')) return no('Mở phần mềm Soạn thảo trước.'); s.text = String(a.v ?? s.text + (s.text ? ' ' : '') + 'Câu ' + (s.text.split('Câu').length)).slice(0, 300); return s; } if (a.t === 'save') { if (!s.app.includes('word')) return no('Chưa có gì để lưu.'); s.disk = s.text; return s; }
    if (a.t === 'off') { if (s.text && s.text !== s.disk) s.log.lost = 1; if (s.disk && s.text) s.log.cut = 1; s.on = false; s.app = []; s.text = ''; return s; } if (a.t === 'on') { if (s.on) return no('Máy đang chạy.'); s.on = true; return s; } if (a.t === 'ram') { if (s.on) return no('Phải tắt máy trước khi lắp RAM.'); s.ram = s.ram >= 16 ? 4 : s.ram * 2; return s; } return no('Không làm được');
  },
  tasks: [
    { id: 'luu', t: 'Gõ vài câu, làm cho máy tắt rồi mở lại. Bài phải còn nguyên khi em mở Soạn thảo lần nữa.', check: (s) => [G(s.disk, 'Bài đã nằm trong ổ lưu trữ', 'Gõ vài câu rồi bấm Lưu. Nhìn xem chữ đi đâu.'), G(s.log.cut, 'Đã thử tắt máy sau khi lưu', 'Bấm Tắt máy để thử.'), G(s.on && s.app.includes('word') && s.text && s.text === s.disk && s.log.cut, 'Mở lại vẫn thấy bài', 'Bật máy rồi mở Soạn thảo.')] },
    { id: 'du', t: 'Mở cùng lúc Soạn thảo, 20 thẻ trình duyệt và Trò chơi mà máy không bị chậm.', check: (s) => [G(['word', 'web', 'game'].every((a) => s.app.includes(a)), 'Ba chương trình đang mở', 'Mở đủ ba chương trình.'), G(['word', 'web', 'game'].every((a) => s.app.includes(a)) && usedRam(s) <= s.ram, 'RAM đủ chỗ, máy không chậm', 'Cộng thử xem cần mấy GB. Muốn lắp thêm RAM thì phải tắt máy.')] },
  ],
};

// ---------- Nhập và xuất ----------
export const DV = { phim: ['Bàn phím', 'in', 'chữ'], chuot: ['Chuột', 'in', 'cú bấm'], mic: ['Micro', 'in', 'giọng nói'], cam: ['Webcam', 'in', 'hình ảnh'], quet: ['Máy quét', 'in', 'trang giấy'], man: ['Màn hình', 'out', 'hình ảnh'], inn: ['Máy in', 'out', 'trang giấy'], loa: ['Loa', 'out', 'âm thanh'], cham: ['Màn hình cảm ứng', 'both', 'hình ảnh và cú chạm'] };
const io = {
  n: 'Nhập và xuất', les: 'io', init: () => ({ put: {}, seen: [] }), act(s0, a) { const s = C(s0); if (!DV[a.v]) return no('Không có thiết bị này'); if (a.t === 'run') { if (!s.seen.includes(a.v)) s.seen.push(a.v); s.last = a.v; return s; } if (a.t === 'put') { if (!['in', 'out', 'both', ''].includes(a.b)) return no('Không có nhóm này'); if (a.b) s.put[a.v] = a.b; else delete s.put[a.v]; return s; } return no('Không làm được'); },
  tasks: [{ id: 'xep', t: 'Cho từng thiết bị chạy thử, nhìn hướng đi của dữ liệu, rồi xếp cả chín thiết bị vào đúng nhóm.', check: (s) => { const w = Object.keys(DV).filter((v) => s.put[v] && s.put[v] !== DV[v][1]); return [G(Object.keys(DV).every((v) => s.put[v]), 'Đã xếp đủ chín thiết bị', 'Còn thiết bị chưa có nhóm.'), G(Object.keys(s.put).length && !w.length, 'Không thiết bị nào nằm sai nhóm', w.length ? `Cho chạy lại: ${w.map((v) => DV[v][0]).join(', ')}. Dữ liệu đi hướng nào?` : 'Bấm Chạy thử để xem hướng đi.')]; } }],
};
export const SIMS = { mail, files, sheet, cloud, share, ram, io };
