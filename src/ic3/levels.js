// Cấp độ học sinh (dùng chung Ôn luyện & Đảo): 40 cấp. 15 cấp đầu giữ nguyên mốc cũ (không ai bị tụt cấp),
// từ cấp 16 mỗi cấp cần thêm 1.800 → 6.600 XP.
export const LV = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200];
for (let i = LV.length; i < 40; i++) LV.push(LV[i - 1] + 1600 + (i - 14) * 200);
export const LV_TITLE = ['Người mới', 'Tập sự số', 'Nhà khám phá', 'Thám tử thông tin', 'Công dân số', 'Chiến binh bảo mật', 'Nhà sáng tạo', 'Đội trưởng cộng tác', 'Chuyên gia nhí', 'Cao thủ IC3',
  'Bậc thầy IC3', 'Huyền thoại số', 'Siêu sao IC3', 'Đại sứ số', 'Vô địch IC3', 'Hiệp sĩ dữ liệu', 'Phù thuỷ phím tắt', 'Thợ lắp máy tài ba', 'Lập trình viên tí hon', 'Nhà thiết kế số',
  'Thuyền trưởng Internet', 'Hộ vệ mạng', 'Kiến trúc sư số', 'Nhà khoa học máy tính', 'Kỹ sư phần mềm', 'Chuyên gia AI nhí', 'Tổng chỉ huy số', 'Đại kiện tướng', 'Nhà phát minh', 'Ngôi sao IT Island',
  'Thần đồng công nghệ', 'Bậc thầy thuật toán', 'Giáo sư tí hon', 'Đại sư số', 'Hiền triết công nghệ', 'Chúa tể dữ liệu', 'Huyền thoại IT Island', 'Siêu anh hùng số', 'Thiên tài số', 'Truyền kỳ IT Island'];
export const levelInfo = (xp) => { let l = 0; while (l + 1 < LV.length && xp >= LV[l + 1]) l++; const next = LV[l + 1] ?? LV[l] + 8000; const max = l + 1 >= LV.length; return { lv: l + 1, title: LV_TITLE[l], cur: max ? next - LV[l] : xp - LV[l], need: next - LV[l], max }; };
