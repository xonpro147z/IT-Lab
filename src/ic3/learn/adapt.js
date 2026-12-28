// Luyện tập thích ứng: năm mức cho mỗi bài học và lịch ôn giãn cách. Không import gì để chạy được trong phép thử.
// Trạng thái một bài: { v: đã xem hoạt cảnh, s: thực hành đạt, p: câu dự đoán đúng, a: câu vận dụng đúng, o: câu IC3 gốc đúng ngay lần đầu, box, due }
export const LEVELS = ['Khám phá', 'Thực hành', 'Giải thích và dự đoán', 'Vận dụng', 'Chinh phục câu gốc'], GAP = [1, 3, 7, 16, 35];
export const DAY = 864e5;
const KEY = ['v', 's', 'p', 'a', 'o'];
export const levelOf = (x) => { let n = 0; for (const k of KEY) { if (!x || !x[k]) break; n++; } return n; }; // số mức đã qua, 0 đến 5
// ôn giãn cách: đúng thì lần sau xa hơn, sai thì mai gặp lại
export function space(x, ok, now) { const box = ok ? Math.min((x && x.box ? x.box : 0) + 1, GAP.length) : 0; return { ...x, box, due: now + (ok ? GAP[box - 1] : 1) * DAY }; }
export function learn(x, ev, ok, now) { // ev: v s p a o
  let r = { ...x, [ev]: ok ? 1 : (x && x[ev]) || 0, at: now }; if (ev === 'o') { if (!ok) r.o = 0; r = space(r, ok, now); } else if (ev === 'a' && !ok) r = { ...r, due: now + DAY }; return r;
}
export const due = (x, now) => !!(x && x.due && x.due <= now);
// gợi ý giảm dần khi em đã vững
export const support = (x) => ((x && x.box) >= 3 ? 'it' : (x && x.box) >= 1 ? 'vua' : 'du');
// việc nên làm tiếp: ôn tới hạn, rồi bài đang dở, rồi chủ đề hay sai, rồi bài mới. wrong: { bài: số câu sai }
export function next(ids, st, wrong, now) {
  return ids.map((id) => { const x = st[id], l = levelOf(x), w = wrong[id] || 0; return { id, l, due: due(x, now), why: due(x, now) ? 'Tới lịch ôn lại' : l > 0 && l < 5 ? `Đang ở mức ${l + 1}` : w ? `Có ${w} câu cần xem lại` : l === 5 ? 'Đã chinh phục' : 'Bài mới', k: (due(x, now) ? 1000 : 0) + (l > 0 && l < 5 ? 500 : 0) + (l < 5 ? w * 10 : 0) + (l === 0 ? 5 : 0) }; }).sort((a, b) => b.k - a.k);
}
// câu làm sai quay lại theo lịch. back: { mã câu: { box, due } }
export function backAfter(back, id, ok, now) { const o = { ...back }; if (!o[id] && ok) return o; o[id] = space(o[id], ok, now); if (ok && o[id].box >= 3) delete o[id]; return o; }
export const backDue = (back, now) => Object.keys(back || {}).filter((id) => back[id].due <= now);
