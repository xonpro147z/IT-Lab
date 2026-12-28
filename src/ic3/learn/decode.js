// Giải mã đề bài: tìm từ dễ đọc sót, số đáp án, thuật ngữ. Chỉ nhìn phần câu hỏi, không nhìn phương án, nên không làm lộ đáp án.
// Không import gì để chạy được trong phép thử; danh sách thuật ngữ do nơi gọi đưa vào.
const B = '(?<![\\p{L}\\p{N}])', E = '(?![\\p{L}\\p{N}])';
const rx = (s, f = 'giu') => new RegExp(B + s + E, f);
// [loại, mẫu, lời nhắc]. Xếp cụm dài trước để không bị cụm ngắn ăn mất
const MARK = [
  ['no', '(?:ngoại trừ|không phải(?: là)?|không nên|không được|không thuộc)', 'Câu hỏi ngược: tìm điều KHÔNG đúng với phần còn lại.'],
  ['no', 'KHÔNG', 'Có chữ KHÔNG viết hoa. Đọc chậm lại: đề đang hỏi điều ngược với bình thường.', 'gu'],
  ['best', '(?:đúng nhất|phù hợp nhất|tốt nhất|hợp nhất|rõ ràng nhất|đáng tin nhất|nhanh nhất|giúp nhiều nhất|lớn nhất|mạnh nhất|nhỏ nhất)', 'Có thể vài phương án nghe đều được. Hãy so sánh rồi chọn cái hơn hẳn.'],
  ['order', '(?:đầu tiên|trước tiên|cuối cùng|việc cần làm ngay|nên làm gì trước|từ nhỏ đến lớn|từ lớn đến nhỏ|theo thứ tự(?: hợp lý)?|thứ tự)', 'Thứ tự là điều quan trọng ở câu này.'],
  ['all', '(?:tất cả|luôn luôn|không bao giờ|chắc chắn)', 'Từ chỉ mức tuyệt đối. Hãy thử nghĩ xem có trường hợp nào khác không.'],
  ['only', '(?:chỉ)', 'Chữ “chỉ” thu hẹp yêu cầu. Phương án làm nhiều hơn mức cần là chưa đúng.'],
];
const NUM = { một: 1, hai: 2, ba: 3, bốn: 4 };
export function decode(q, terms = []) {
  const t = String(q.q || ''), M = [], used = (a, b) => M.some((m) => a < m.b && b > m.a), add = (k, a, w, tip) => { if (!used(a, a + w.length)) M.push({ k, a, b: a + w.length, w, tip }); };
  for (const m of t.matchAll(/\(?chọn\s+(\d|hai|ba|bốn)\)?/giu)) { const n = NUM[m[1].toLowerCase()] || +m[1]; add('num', m.index, m[0], `Phải chọn đủ ${n} phương án. Thiếu một là chưa đúng.`); }
  for (const [k, s, tip, f] of MARK) for (const m of t.matchAll(rx(s, f))) add(k, m.index, m[0], tip);
  const T = []; for (const x of terms) for (const w of x[2]) { const m = rx(w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), /^[A-Z]{2,}$/.test(w) ? 'gu' : 'giu').exec(t); if (m) { if (!T.some((y) => y.id === x[0])) T.push({ id: x[0], a: m.index, b: m.index + m[0].length, w: m[0] }); break; } }
  const n = q.t === 'multi' ? q.n || (Array.isArray(q.a) ? q.a.length : 2) : 1;
  const act = { one: 'Chọn 1 phương án.', drop: 'Chọn 1 phương án.', multi: `Chọn đúng ${n} phương án.`, yesno: `Xét từng ý riêng, ý nào cũng phải trả lời Đúng hoặc Sai${q.s ? ` (${q.s.length} ý)` : ''}.`, match: 'Ghép mỗi mục bên trái với một mục bên phải.', order: 'Xếp các bước vào đúng thứ tự.', hot: 'Bấm vào một chỗ trên hình.' }[q.t] || '';
  // tách bối cảnh và yêu cầu: câu cuối có dấu hỏi hoặc câu mệnh lệnh cuối là yêu cầu
  const S = t.replace(/\s+/g, ' ').trim().match(/[^.?!:]+(?:[.?!:]+[”"')]*|$)(?:\s*\(chọn[^)]*\))?/giu) || [t]; const L = S.map((s) => s.trim()).filter(Boolean); let i = L.length - 1; for (let j = L.length - 1; j >= 0; j--) if (/\?/.test(L[j])) { i = j; break; }
  return { marks: M.sort((a, b) => a.a - b.a), terms: T, act, n, ask: L[i] || t, ctx: L.filter((_, j) => j !== i).join(' '), neg: M.some((m) => m.k === 'no') };
}
const words = (s) => new Set(String(s).toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]{2,}/gu) || []);
const STOP = new Set('các của và là cho khi một những được không em để với có thì vào trong trên này đó hoặc nào gì như từ ở ra lại cả'.split(' '));
export function overlap(text, opt) { const A = words(text), o = [...words(opt)].filter((w) => !STOP.has(w)); return o.length ? o.filter((w) => A.has(w)).length / o.length : 0; }
const rights = (q) => (q.t === 'one' || q.t === 'drop' ? [q.o[q.a]] : q.t === 'multi' ? q.a.map((i) => q.o[i]) : []);
const DEF = /(là gì|để làm gì|nghĩa là gì|khác nhau|khác chế độ|có nghĩa|làm gì\?|ý nghĩa|chức năng|đặc điểm|gọi là gì|dùng để)/iu;
// thẻ thuật ngữ này có nói thay đáp án không: câu hỏi thẳng nghĩa của từ, câu ghép nối có từ đó ở cột trái, hoặc lời giải thích trùng ý phương án đúng
export function termLeaks(q, x) {
  const own = x[2].some((w) => rx(w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).test(q.q));
  if (own && DEF.test(q.q)) return true; const R = rights(q), txt = x[3] + ' ' + x[4]; const best = Math.max(0, ...R.map((r) => overlap(txt, r))), other = Math.max(0, ...(q.o || []).filter((o) => !R.includes(o)).map((o) => overlap(txt, o)));
  if (best >= 0.5 && best > other) return true;
  if (q.t === 'match' || q.t === 'yesno') { const L = (q.t === 'match' ? q.L : q.s).join(' | '); if (x[2].some((w) => rx(w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).test(L))) return q.t === 'match' || overlap(txt, L) >= 0.35; }
  return false;
}
// lời gợi ý có nhắc nguyên phương án đúng mà không nhắc phương án sai nào không
export function tells(q, text) { if (!text) return false; const R = rights(q); if (!R.length) return false; const t = String(text).toLowerCase(), hit = (o) => { const s = String(o).toLowerCase().trim(); return s.length > 1 && rx(s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).test(t); }; return R.some(hit) && !(q.o || []).filter((o) => !R.includes(o)).some(hit); }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// đề có đánh dấu: từ dễ đọc sót gạch chân đậm, thuật ngữ thành nút bấm
export function markup(q, D, withTerms = true) {
  const t = String(q.q || ''), L = [...D.marks.map((m) => ({ ...m, h: `<mark class="dm dm-${m.k}" title="${esc(m.tip)}">${esc(m.w)}</mark>` })), ...(withTerms ? D.terms : []).filter((x) => !D.marks.some((m) => x.a < m.b && x.b > m.a)).map((x) => ({ ...x, h: `<button type="button" class="dt" data-term="${x.id}">${esc(x.w)}</button>` }))].sort((a, b) => a.a - b.a); let o = '', p = 0; for (const x of L) { if (x.a < p) continue; o += esc(t.slice(p, x.a)) + x.h; p = x.b; } return (o + esc(t.slice(p))).replace(/\n/g, '<br>');
}
