// Cấp độ học sinh (dùng chung Ôn luyện & Đảo): 40 cấp. 15 cấp đầu giữ nguyên mốc cũ (không ai bị tụt cấp),
// từ cấp 16 mỗi cấp cần thêm 1.800 → 6.600 XP.
import { mergePets } from './world/pet-data.js';
import { mergeHome } from './world/home-data.js';
export const LV = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200];
for (let i = LV.length; i < 40; i++) LV.push(LV[i - 1] + 1600 + (i - 14) * 200);
export const LV_TITLE = ['Người mới', 'Tập sự số', 'Nhà khám phá', 'Thám tử thông tin', 'Công dân số', 'Chiến binh bảo mật', 'Nhà sáng tạo', 'Đội trưởng cộng tác', 'Chuyên gia nhí', 'Cao thủ IC3',
  'Bậc thầy IC3', 'Huyền thoại số', 'Siêu sao IC3', 'Đại sứ số', 'Vô địch IC3', 'Hiệp sĩ dữ liệu', 'Phù thuỷ phím tắt', 'Thợ lắp máy tài ba', 'Lập trình viên tí hon', 'Nhà thiết kế số',
  'Thuyền trưởng Internet', 'Hộ vệ mạng', 'Kiến trúc sư số', 'Nhà khoa học máy tính', 'Kỹ sư phần mềm', 'Chuyên gia AI nhí', 'Tổng chỉ huy số', 'Đại kiện tướng', 'Nhà phát minh', 'Ngôi sao IT Island',
  'Thần đồng công nghệ', 'Bậc thầy thuật toán', 'Giáo sư tí hon', 'Đại sư số', 'Hiền triết công nghệ', 'Chúa tể dữ liệu', 'Huyền thoại IT Island', 'Siêu anh hùng số', 'Thiên tài số', 'Truyền kỳ IT Island'];
export const levelInfo = (xp) => { let l = 0; while (l + 1 < LV.length && xp >= LV[l + 1]) l++; const next = LV[l + 1] ?? LV[l] + 8000; const max = l + 1 >= LV.length; return { lv: l + 1, title: LV_TITLE[l], cur: max ? next - LV[l] : xp - LV[l], need: next - LV[l], max }; };

// Hồ sơ học sinh có thể đang mở ở 2 nơi cùng lúc (đảo + khung Ôn luyện, mỗi nơi giữ một bản trong bộ nhớ).
// Khi lưu: cộng phần XP mình vừa kiếm thêm vào XP đang lưu, thay vì ghi đè → không nơi nào làm mất XP của nơi kia.
export function track(me) { if (me) Object.defineProperty(me, '_b', { value: me.xp || 0, writable: true, configurable: true, enumerable: false }); return me; }
const PETF = ['pets', 'petOn', 'petOnV', 'petTeam', 'petTeamT', 'petGone', 'petAt'];
export function keepXP(me, cur) {
  // thú và nhà: bản nào sửa sau thì giữ, để bản cũ còn mở ở khung khác không đè mất
  if (cur && cur !== me) { if ((cur.petAt || 0) > (me.petAt || 0)) for (const k of PETF) me[k] = cur[k]; if ((cur.homeAt || 0) > (me.homeAt || 0)) { me.home = cur.home; me.homeAt = cur.homeAt; } }
  if (cur && cur !== me) me.xp = typeof me._b === 'number' ? (cur.xp || 0) + Math.max(0, (me.xp || 0) - me._b) : Math.max(me.xp || 0, cur.xp || 0);
  return track(me);
}
// gộp hai hồ sơ của cùng một em (hồ sơ cũ "họ tên|lớp" và hồ sơ tài khoản): lấy giá trị lớn hơn, không mất gì
export function mergeProf(a, b) {
  if (!b || a === b) return a;
  a.xp = Math.max(a.xp || 0, b.xp || 0); a.streak = Math.max(a.streak || 0, b.streak || 0);
  a.st = a.st || {}; for (const [k, v] of Object.entries(b.st || {})) if (typeof v === 'number') a.st[k] = Math.max(a.st[k] || 0, v);
  a.best = a.best || {}; for (const [k, v] of Object.entries(b.best || {})) a.best[k] = Math.max(a.best[k] || 0, v || 0);
  a.badges = { ...(b.badges || {}), ...(a.badges || {}) };
  mergePets(a, b); a.petAt = Math.max(a.petAt || 0, b.petAt || 0); mergeHome(a, b);
  for (const k of ['passLog', 'arenaWins']) if (Array.isArray(b[k])) { const seen = new Set((a[k] || []).map((x) => x.t)); const L = [...(a[k] || []), ...b[k].filter((x) => x && !seen.has(x.t))].sort((x, y) => x.t - y.t); if (L.length) a[k] = L; } // bằng khen ở hai máy đều được giữ
  // bài học trải nghiệm và lịch ôn: mỗi bài lấy lượt học gần nhất, câu tới hạn lấy lịch mới nhất. Đổi máy không mất tiến độ
  for (const [id, x] of Object.entries(b.hoc || {})) { const y = (a.hoc = a.hoc || {})[id]; if (!y || (x.at || 0) > (y.at || 0)) a.hoc[id] = { ...x, top: Math.max(x.top || 0, (y && y.top) || 0) }; }
  for (const [id, x] of Object.entries(b.back || {})) { const y = (a.back = a.back || {})[id]; if (!y || x.due > y.due) a.back[id] = x; }
  return a;
}
