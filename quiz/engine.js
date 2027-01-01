// Bộ máy trò chơi câu hỏi dùng chung (từ 2.19), chạy trên máy thầy cô. lan.js giữ phòng, kết nối, đồng hồ; tệp này giữ phần chung cho mọi chế độ:
//   hideQ, gradeQ   giao câu xuống không kèm đáp án, chấm lại trên máy thầy cô
//   MODES           mỗi chế độ là một mô-đun có các móc bên dưới; thêm chế độ mới = thêm một tệp trong quiz/ và khai báo ở đây
//   freeze, thaw    cất trận đang chơi xuống đĩa, mở lại sau khi máy tắt đột ngột
// Chế độ tự làm (self: true) có thêm: init(A, p), act(A, p, a, now, grade) trả '' là xong, chuỗi là lý do từ chối, null là gói thừa; me(A, p, hạng) trả nguyên phần của em, tick(A, now), teams(A), paper(A, p), bot(A, p, right), tv(A) dữ liệu riêng cho màn hình thầy cô, keep: cho làm bài tới 180 phút
// Móc của một chế độ (đều không bắt buộc): intro (ms chờ trước câu 1 để máy quay giới thiệu), create(A, d), join(A, p), start(A), points(A, p, pts), reveal(A, now), over(A), rank(a, b, A), pub(A, meP), me(A, p), row(A, p), end(A), win(A, p), badge(A, p), ops: { tên(A, arg) }
const { isCorrect } = require('./../grade');
const MODES = { bell: require('./bell'), race: require('./race'), solo: require('./solo'), test: require('./test'), group: require('./group'), grid: require('./grid'), duel: require('./duel'), summit: require('./summit'), safe: require('./safe'), energy: require('./energy'), hacker: require('./hacker'), mastery: require('./peak') };
const mode = (A) => MODES[A && A.mode] || null;
const NONE = {};
const hook = (A) => mode(A) || NONE;

const { hideQ, unmix } = require('./hide'), { bare } = require('./keep');
function gradeQ(q, a) {
  if (a === undefined || a === null) return false;
  if (['multi', 'yesno', 'match', 'order'].includes(q.t) && (!Array.isArray(a) || a.length !== (q.t === 'order' ? q.items : q.a).length || new Set(q.t === 'multi' || q.t === 'order' ? a : [0]).size !== (q.t === 'multi' || q.t === 'order' ? a.length : 1))) return false; // thiếu ý, thừa ý, chọn trùng
  if (q.t === 'match' && !a.every((x) => q.R[x] !== undefined)) return false;
  if (q.t === 'hot' && q.img && !(typeof a.x === 'number' && typeof a.y === 'number')) return false; // ảnh: phải có toạ độ bấm, không tin máy em tự báo trúng
  return isCorrect(q, a);
}

// ---------- cất trận ----------
const LIVE = 3 * 3600e3;
// v: 2 từ 2.26.0, vì ba trò dựng lại đổi dữ liệu trận; trận dở của bản cũ không mở lại
function freeze(A, now = Date.now(), id = '') { const { botT, players, _g, tmp, ...r } = A; void botT, _g, tmp; return JSON.stringify({ v: 2, id, at: now, A: r, P: [...players.values()].map(bare) }); }
// trả trận ở trạng thái tạm dừng đúng lúc máy tắt, để thầy cô bấm Tiếp tục khi lớp đã nối lại
function thaw(s, now = Date.now()) {
  const d = typeof s === 'string' ? JSON.parse(s) : s; if (!d || d.v !== 2 || !d.A || !Array.isArray(d.P) || now - d.at > LIVE || d.at > now + 6e4 || d.A.phase === 'end' || !Array.isArray(d.A.qs)) return null;
  const A = d.A; A.players = new Map(d.P.map((p) => [p.pid, p])); if (A.phase !== 'lobby') { if (!A.paused) { A.paused = true; A.pauseAt = d.at; } A.back = true; } if (hook(A).back) hook(A).back(A); return A;
}
module.exports = { MODES, mode, hook, hideQ, unmix, gradeQ, freeze, thaw };
