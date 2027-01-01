// Chấm lại bài ở máy giáo viên (LAN host): không tin điểm máy HS tự khai.
// Logic isCorrect phải giống src/ic3/qrender.js – test/unit/grade.test.js so khớp hai bản.
const PASS = 700;
function isCorrect(q, a) {
  if (a === undefined || a === null) return false;
  try {
    switch (q.t) {
      case 'one': case 'drop': return a === q.a;
      case 'multi': return a.length === q.a.length && q.a.every((x) => a.includes(x));
      case 'yesno': return a.length === q.a.length && a.every((x, i) => x === q.a[i]);
      case 'match': return a.length === q.L.length && a.every((x, i) => x !== null && String(q.R[x]).trim() === String(q.R[q.a[i]]).trim());
      case 'order': return a.length === q.items.length && a.every((x, i) => x === i);
      case 'hot': { const B = q.box; if (q.img && B && typeof a.x === 'number') return a.x >= B.x && a.x <= B.x + B.w && a.y >= B.y && a.y <= B.y + B.h; return a.id === (q.img ? 'box' : q.a); } // ảnh: kiểm toạ độ bấm, không tin 'box' máy HS báo
    }
  } catch {}
  return false;
}
// Đề kiểm tra chính thức (chỉ bật Kiểm tra, tắt Luyện tập): máy HS không nhận đáp án
const isOfficial = (s) => !!(s && s.exam && !s.practice);
// hoán vị cố định theo id (máy GV chấm lại được mà không cần lưu): câu 'order' giao xuống đã xáo
function perm(seed, n) {
  let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const p = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  return p;
}
function hideAnswers(set) {
  const qs = set.qs.map((q) => { const { a, e, box, bd, ...r } = q; if (q.t === 'order' && Array.isArray(q.items)) r.items = perm(set.id + '|' + q.id, q.items.length).map((k) => q.items[k]); return r; });
  return { ...set, qs, hidden: true };
}
// set: đề trên máy GV; qids/ans: thứ tự câu HS đã làm. Trả null nếu không chấm lại được.
function regrade(set, qids, ans, hidden) {
  if (!set || !Array.isArray(set.qs) || !Array.isArray(qids) || !Array.isArray(ans) || !qids.length) return null;
  const byId = new Map(set.qs.map((q) => [String(q.id), q])), seen = new Set(), wrong = [];
  let correct = 0, total = 0;
  qids.forEach((id, i) => { const q = byId.get(String(id)); if (!q || seen.has(q)) return; seen.add(q); total++; let a = ans[i]; if (hidden && q.t === 'order' && Array.isArray(a)) { const p = perm(set.id + '|' + q.id, q.items.length); a = a.map((x) => p[x]); }
    if (isCorrect(q, a)) correct++; else wrong.push(String(id)); });
  if (!total) return null;
  const score = Math.round((correct / total) * 1000);
  return { correct, total, score, wrong, xp: correct * 10 + (score >= PASS ? 50 : 0) + (score === 1000 ? 100 : 0) };
}
module.exports = { perm, isCorrect, regrade, isOfficial, hideAnswers, PASS };
