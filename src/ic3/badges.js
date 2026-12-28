// Huy hiệu tính ngay trên máy học sinh (có từ trước 2.17, giữ nguyên điều kiện). Phần Ôn luyện và Đảo cùng dùng.
const P = 700, all = (p, l) => [1, 2, 3, 4, 5, 6, 7].every((d) => (p.best[`L${l}-D${d}`] || 0) >= P);
export const BADGES = [
  { id: 'first', ic: '🎯', i: 'flag', name: 'Khởi đầu', desc: 'Hoàn thành bài đầu tiên', ok: (p) => p.st.tests >= 1 },
  { id: 'pass', ic: '✅', i: 'check', name: 'Vượt ngưỡng', desc: 'Đạt từ 700 điểm trong một bài kiểm tra', ok: (p) => p.st.passes >= 1 },
  { id: 'perfect', ic: '💯', i: 'star', name: 'Điểm tuyệt đối', desc: 'Đạt 1000/1000 điểm', ok: (p) => p.st.perfect >= 1 },
  { id: 'combo10', ic: '🔥', i: 'fire', name: 'Chuỗi lửa', desc: 'Đúng liên tiếp 10 câu', ok: (p) => p.st.maxCombo >= 10 },
  { id: 'streak3', ic: '📅', i: 'calendar', name: 'Chăm chỉ', desc: 'Học 3 ngày liên tiếp', ok: (p) => p.streak >= 3 },
  { id: 'streak7', ic: '🗓️', i: 'clock', name: 'Bền bỉ', desc: 'Học 7 ngày liên tiếp', ok: (p) => p.streak >= 7 },
  { id: 'q100', ic: '💪', i: 'muscle', name: 'Trăm câu', desc: 'Trả lời 100 câu hỏi', ok: (p) => p.st.answered >= 100 },
  { id: 'q300', ic: '🏋️', i: 'library', name: 'Không biết mệt', desc: 'Trả lời 300 câu hỏi', ok: (p) => p.st.answered >= 300 },
  { id: 'eagle', ic: '🦅', i: 'search', name: 'Mắt tinh', desc: 'Bấm đúng 15 câu trên hình', ok: (p) => p.st.hotOk >= 15 },
  { id: 'speed', ic: '⚡', i: 'bolt', name: 'Tia chớp', desc: 'Đạt 1500 điểm Thử thách 60 giây', ok: (p) => p.st.chBest >= 1500 },
  { id: 'fixer', ic: '🧠', i: 'gear', name: 'Sửa sai', desc: 'Ôn lại đúng 10 câu từng làm sai', ok: (p) => p.st.fixed >= 10 },
  { id: 'all1', ic: '🥉', i: 'bronze', name: 'Toàn tài Level 1', desc: 'Đạt từ 700 ở cả 7 chủ đề Level 1', ok: (p) => all(p, 1) },
  { id: 'all2', ic: '🥈', i: 'silver', name: 'Toàn tài Level 2', desc: 'Đạt từ 700 ở cả 7 chủ đề Level 2', ok: (p) => all(p, 2) },
  { id: 'mock', ic: '🏆', i: 'trophy', name: 'Sẵn sàng thi', desc: 'Đạt từ 700 trong bài thi thử', ok: (p) => (p.best['L1-MOCK'] || 0) >= P || (p.best['L2-MOCK'] || 0) >= P },
];
