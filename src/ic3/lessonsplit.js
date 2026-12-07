// Tách sách / giáo án / phân phối chương trình (đã đọc thành các dòng {t, b, h?, img?}) thành các BÀI GIẢNG, mỗi bài nhiều trang chiếu.
// Không cần mạng: dựa vào đề mục ("Bài 1", "Chủ đề A", "1.", "a)"…), chữ đậm / chữ to, và bảng PPCT ("Tiết | Tên bài").
import { CELL } from './pdfimport.js';

const LESSON_RE = /^(?:bài(?:\s*học)?|tiết|lesson|unit|tuần)\s*(?:\d{1,3}|[ivx]{1,5})\b/i;
const GROUP_RE = /^(?:chủ\s*đề|chương|phần|module|mô\s*đun)\s*(?:\d{1,2}|[a-g]|[ivx]{1,4})\b/i;
const SUB_RE = /^(?:\d{1,2}(?:\.\d{1,2})*|[ivx]{1,4}|[a-zđ])\s*[.)]\s+\S/i;
const BULLET_RE = /^[-–•●○◦▪■+*✓✔➢►]\s*/;
const MAX_PTS = 7;

const isBold = (L) => { const n = [...L.t].filter((ch, i) => /\p{L}/u.test(ch) && L.b && L.b[i]).length, all = [...L.t].filter((ch) => /\p{L}/u.test(ch)).length; return all > 0 && n / all > 0.8; };
const clean = (t) => t.replace(BULLET_RE, '').trim();
const ends = (t) => /[.!?:;…)"”]$/.test(t);

// PPCT dạng bảng: mỗi hàng có ô "Bài n…" → danh sách tên bài (gộp hàng trùng bài, đếm số tiết)
function fromTable(lines) {
  const rows = lines.filter((L) => L.t.includes(CELL)).map((L) => L.t.split(CELL).map((x) => x.trim()));
  const out = [];
  for (const r of rows) {
    const cell = r.find((x) => LESSON_RE.test(x)) || r.filter((x) => x.length > 12 && !/^\d+$/.test(x)).sort((a, b) => b.length - a.length)[0];
    if (!cell || /^(tên bài|nội dung|bài học)$/i.test(cell)) continue;
    const last = out[out.length - 1];
    if (last && last.title === cell) { last.periods++; continue; }
    const grp = r.find((x) => GROUP_RE.test(x));
    out.push({ title: cell, periods: 1, group: grp || '', slides: [] });
  }
  return out;
}

export function splitLessons(ex, fallbackTitle = 'Bài giảng') {
  const lines = (ex.lines || []).filter((L) => L.img || (L.t && L.t.trim()));
  // bỏ số trang và dòng đầu/chân trang lặp lại
  const cnt = new Map(); for (const L of lines) if (L.t && L.t.length < 80) cnt.set(L.t, (cnt.get(L.t) || 0) + 1);
  const keep = lines.filter((L) => L.img || (!/^\d{1,3}$/.test(L.t.trim()) && !(cnt.get(L.t) >= 4 && !LESSON_RE.test(L.t))));
  // phân phối chương trình (phần lớn là bảng có tên bài) → khung bài giảng, chờ AI / thầy cô soạn nội dung
  const tblRows = keep.filter((L) => L.t && L.t.includes(CELL));
  if (tblRows.length >= 3 && tblRows.filter((L) => L.t.split(CELL).some((x) => LESSON_RE.test(x.trim()))).length >= 3 && tblRows.length >= keep.length * 0.4) return { kind: 'ppct', lessons: fromTable(keep) };

  const hs = keep.filter((L) => L.h).map((L) => L.h).sort((a, b) => a - b), body = hs.length ? hs[hs.length >> 1] : 0;
  const big = (L) => body && L.h >= body * 1.2;
  const head = (L) => L.t && L.t.length <= 110 && (isBold(L) || big(L)) && !BULLET_RE.test(L.t);
  // trình chiếu PowerPoint: giữ nguyên mỗi trang chiếu một slide, dòng đầu là tiêu đề
  if (ex.starts && ex.starts.length) {
    const slides = ex.starts.map((st, i) => (ex.lines || []).slice(st, ex.starts[i + 1] ?? undefined).filter((L) => L.t && L.t.trim())).filter((a) => a.length).map((a) => ({ t: a[0].t, pts: a.slice(1).map((L) => clean(L.t)).filter(Boolean) }));
    return { kind: 'slides', lessons: [{ title: fallbackTitle, group: '', slides }] };
  }
  const hasLesson = keep.some((L) => L.t && LESSON_RE.test(L.t));
  const level1 = hasLesson ? (L) => LESSON_RE.test(L.t) : keep.some((L) => L.t && GROUP_RE.test(L.t)) ? (L) => GROUP_RE.test(L.t) : (L) => big(L) && L.h >= body * 1.45;
  const lessons = []; let les = null, sl = null, group = '';
  const newLesson = (title) => { les = { title, group, slides: [] }; lessons.push(les); sl = null; };
  const newSlide = (t) => { if (!les) newLesson(fallbackTitle); sl = { t, pts: [] }; les.slides.push(sl); };
  for (const L of keep) {
    if (L.img) { if (!sl) newSlide(les ? les.title : fallbackTitle); if (sl.img) newSlide(sl.t + ' (tiếp)'); sl.img = L.img; continue; }
    const t = L.t.trim();
    if (hasLesson && GROUP_RE.test(t) && !LESSON_RE.test(t) && t.length <= 120) { group = t; continue; } // "Chủ đề A…" chỉ là nhóm, bài mới là "Bài n"
    if (level1(L) && t.length <= 140) { newLesson(t); continue; }
    if ((SUB_RE.test(t) && (head(L) || (t.length < 70 && !/^[a-zđ]\s*[.)]/i.test(t) && !ends(t)))) || (head(L) && t.length < 90 && !ends(t))) { newSlide(t.replace(/[:：]$/, '')); continue; }
    if (!sl) newSlide(les ? les.title : fallbackTitle);
    const p = clean(t), last = sl.pts.length - 1;
    // dòng bị xuống dòng giữa câu (PDF) → nối vào ý trước
    if (last >= 0 && !BULLET_RE.test(t) && !SUB_RE.test(t) && !ends(sl.pts[last]) && /^[\p{Ll}\d(“"]/u.test(p)) { sl.pts[last] += ' ' + p; continue; }
    if (sl.pts.length >= MAX_PTS) { newSlide(sl.t.replace(/ \(tiếp\)$/, '') + ' (tiếp)'); }
    sl.pts.push(p);
  }
  // đề mục không có nội dung bên dưới → thành một ý của trang trước (không làm mất chữ)
  for (const x of lessons) x.slides = x.slides.reduce((acc, s) => { if (s.pts.length || s.img || !acc.length) acc.push(s); else acc[acc.length - 1].pts.push(s.t); return acc; }, []).filter((s) => s.pts.length || s.img);
  return { kind: 'book', lessons: lessons.filter((x) => x.slides.length || lessons.length === 1) };
}
