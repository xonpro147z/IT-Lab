// Chấm lại bài ở máy giáo viên (LAN host): không tin điểm máy HS tự khai.
// Logic isCorrect phải giống src/ic3/qrender.js – test/unit/grade.test.js so khớp hai bản.
const PASS = 700;
function isCorrect(q, a) {
  if (a === undefined || a === null) return false;
  try {
    switch (q.t) {
      case 'one': case 'drop': return a === q.a;
      case 'multi': return a.length === q.a.length && q.a.every((x) => a.includes(x));
      case 'yesno': return a.every((x, i) => x === q.a[i]);
      case 'match': return a.every((x, i) => x !== null && String(q.R[x]).trim() === String(q.R[q.a[i]]).trim());
      case 'order': return a.every((x, i) => x === i);
      case 'hot': return a.id === (q.img ? 'box' : q.a); // shortcut: ảnh có vùng 'box' do máy HS báo, chưa kiểm toạ độ
    }
  } catch {}
  return false;
}
// set: đề trên máy GV; qids/ans: thứ tự câu HS đã làm. Trả null nếu không chấm lại được.
function regrade(set, qids, ans) {
  if (!set || !Array.isArray(set.qs) || !Array.isArray(qids) || !Array.isArray(ans) || !qids.length) return null;
  const byId = new Map(set.qs.map((q) => [String(q.id), q])), seen = new Set(), wrong = [];
  let correct = 0, total = 0;
  qids.forEach((id, i) => { const q = byId.get(String(id)); if (!q || seen.has(q)) return; seen.add(q); total++; if (isCorrect(q, ans[i])) correct++; else wrong.push(String(id)); });
  if (!total) return null;
  const score = Math.round((correct / total) * 1000);
  return { correct, total, score, wrong, xp: correct * 10 + (score >= PASS ? 50 : 0) + (score === 1000 ? 100 : 0) };
}
module.exports = { isCorrect, regrade, PASS };
