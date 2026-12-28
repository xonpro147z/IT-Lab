// Máy yếu hay mạnh. Phải là import ĐẦU TIÊN của world.js: isle.js dựng cây ngay lúc nạp nên cần biết trước.
let Q; try { Q = JSON.parse(localStorage.getItem('thl.ic3.prefs')).quality; } catch {}
const ram = navigator.deviceMemory || 8, cpu = navigator.hardwareConcurrency || 8;
export const WEAK = ram <= 4 || cpu <= 4; // máy yếu thật, khác với máy khoẻ mà em chọn "Nhẹ"
// máy yếu hoặc em chọn "Nhẹ": tắt hậu kỳ, bóng đổ nhẹ, cỏ thưa hơn; chọn "Cao" thì luôn dùng đồ hoạ đầy đủ
export const LOW = globalThis.THL_LOW = Q === 'low' || (Q !== 'high' && WEAK);
export const BARE = ram <= 2 || cpu <= 2; // không bao giờ chạy nổi hình mới, dù em chọn mức nào
// 2 GB RAM / 2 nhân: thêm 30 khung/giây, tô màu đơn giản, sương gần, độ phân giải thấp hơn
export const TINY = globalThis.THL_TINY = LOW && (BARE || (WEAK && Q === 'low'));
