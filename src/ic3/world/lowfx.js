// Máy yếu hay mạnh. Phải là import ĐẦU TIÊN của world.js: isle.js dựng cây ngay lúc nạp nên cần biết trước.
let Q; try { Q = JSON.parse(localStorage.getItem('thl.ic3.prefs')).quality; } catch {}
export const TOUCH = navigator.maxTouchPoints > 1 && matchMedia('(pointer: coarse)').matches;
// Safari trên iPad, iPhone luôn báo 4 nhân cho mọi đời máy (chống theo dõi), nên không dùng số nhân để coi máy Apple là yếu; bộ điều tốc tự hạ nếu máy không kịp
const APPLE = TOUCH && /Mac|iPad|iPhone/.test(navigator.platform), ram = navigator.deviceMemory || 8, cpu = APPLE ? 8 : navigator.hardwareConcurrency || 8;
export const WEAK = ram <= 4 || cpu <= 4; // máy yếu thật, khác với máy khoẻ mà em chọn "Nhẹ"
// máy yếu hoặc em chọn "Nhẹ": tắt hậu kỳ, bóng đổ nhẹ, cỏ thưa hơn; chọn "Cao" thì luôn dùng đồ hoạ đầy đủ
export const LOW = globalThis.THL_LOW = Q === 'low' || (Q !== 'high' && WEAK);
export const BARE = ram <= 2 || cpu <= 2; // không bao giờ chạy nổi hình mới, dù em chọn mức nào
// 2 GB RAM / 2 nhân: thêm 30 khung/giây, tô màu đơn giản, sương gần, độ phân giải thấp hơn
export const TINY = globalThis.THL_TINY = LOW && (BARE || (WEAK && Q === 'low'));
