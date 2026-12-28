// Luật trộn âm của đảo, thuần số liệu và phép tính (không đụng WebAudio) nên kiểm thử được bằng node.
export const BUSES = ['music', 'amb', 'weather', 'chr', 'veh', 'ui', 'mini', 'note', 'teacher'];
// thanh trượt trong Cài đặt → bus. weather đi theo Thiên nhiên, teacher đi theo Thông báo
export const SLIDERS = [['master', 'Âm lượng chung'], ['music', 'Nhạc nền'], ['amb', 'Thiên nhiên'], ['chr', 'Nhân vật'], ['veh', 'Xe'], ['ui', 'Nút bấm'], ['mini', 'Trò chơi'], ['note', 'Thông báo']];
const SRC = { weather: 'amb', teacher: 'note' };
export const PRESETS = {
  silent: ['Im lặng', { on: false }],
  study: ['Học tập', { on: true, master: 0.7, music: 0.2, amb: 0.35, chr: 0.35, veh: 0.3, ui: 0.5, mini: 0.5, note: 0.8 }],
  balanced: ['Cân bằng', { on: true, master: 1, music: 0.45, amb: 0.6, chr: 0.7, veh: 0.6, ui: 0.7, mini: 0.8, note: 0.85 }],
  fun: ['Giải trí', { on: true, master: 1, music: 0.65, amb: 0.75, chr: 0.9, veh: 0.85, ui: 0.85, mini: 1, note: 1 }],
  phone: ['Tai nghe', { on: true, master: 0.55, music: 0.4, amb: 0.65, chr: 0.65, veh: 0.55, ui: 0.55, mini: 0.7, note: 0.7 }],
};
const VOL = ['master', 'music', 'amb', 'chr', 'veh', 'ui', 'mini', 'note'], num = (v, d) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
// đọc thiết lập đã lưu: giữ nguyên lựa chọn cũ (kể cả đã tắt tiếng), thanh "Hiệu ứng" cũ chia đều cho các bus mới
export function readCfg(old, muted) {
  const o = old && typeof old === 'object' ? old : {}, s = num(o.sfx, 0.8), c = { on: o.on !== false && !muted, master: num(o.master, 1), music: num(o.music, 0.45), amb: num(o.amb, 0.6) };
  for (const k of ['chr', 'veh', 'ui', 'mini', 'note']) c[k] = num(o[k], s); c.track = typeof o.track === 'string' ? o.track : 'auto'; c.cap = !!o.cap; return c;
}
export const presetOf = (c) => Object.keys(PRESETS).find((k) => { const v = PRESETS[k][1]; return !v.on ? !c.on : c.on && VOL.every((x) => Math.abs(c[x] - v[x]) < 0.026); }) || 'custom';
// chế độ âm thanh thầy cô đặt cho lớp: hệ số nhân từng bus, bus không ghi = 0
export const CLASS = {
  free: ['Chơi tự do', 'Học sinh tự chỉnh âm thanh.', { music: 1, amb: 1, weather: 1, chr: 1, veh: 1, ui: 1, mini: 1, note: 1, teacher: 1 }],
  study: ['Giờ học', 'Nhạc và tiếng xe nhỏ lại, thông báo vẫn nghe.', { music: 0.35, amb: 0.5, weather: 0.5, chr: 0.4, veh: 0.3, ui: 0.6, mini: 0.4, note: 0.8, teacher: 1 }],
  quiet: ['Cả lớp im lặng', 'Chỉ còn tín hiệu của thầy cô.', { teacher: 1 }],
  event: ['Sự kiện', 'Nhạc lễ hội, thông báo rõ hơn.', { music: 1, amb: 0.6, weather: 0.6, chr: 0.7, veh: 0.6, ui: 1, mini: 1, note: 1, teacher: 1 }],
  phone: ['Đeo tai nghe', 'Giới hạn mức to nhất để bảo vệ tai.', { music: 1, amb: 1, weather: 1, chr: 1, veh: 1, ui: 1, mini: 1, note: 1, teacher: 1 }],
};
// lệnh từ máy thầy cô: { m: chế độ, max: mức to nhất 0..1 }. Sai dạng thì coi như không có lệnh
export function readClass(v) { return v && typeof v === 'object' && Object.hasOwn(CLASS, v.m) ? { m: v.m, max: Math.max(0.1, num(v.max, v.m === 'phone' ? 0.6 : 1)) } : null; }
// âm lượng thật của từng bus = em chọn × lớp cho phép. Lớp chỉ làm nhỏ đi, không bao giờ bật lại tiếng em đã tắt
export function gains(cfg, cls) {
  const lim = cls ? CLASS[cls.m][2] : CLASS.free[2], g = { master: cfg.on ? Math.min(cfg.master, cls ? cls.max : 1) : 0 }; let any = 0;
  for (const b of BUSES) { g[b] = cfg[SRC[b] || b] * (lim[b] || 0); any = Math.max(any, g[b]); } g.silent = g.master <= 0 || any <= 0; return g;
}
// chọn bài: đổi khu thì chờ 4 giây cho chắc và bài cũ phải chạy ít nhất 18 giây, đi sát ranh giới hai khu nhạc không nhảy qua lại. force: vào trò chơi, đổi ngay
export function director() {
  const D = { cur: null, want: null, at: 0, since: -1e9 };
  return { get cur() { return D.cur; }, pick(want, now, force) { if (want !== D.want) { D.want = want; D.at = now; } if (want === D.cur) return null; if (D.cur !== null && !force && (now - D.at < 4 || now - D.since < 18)) return null; D.cur = want; D.since = now; return want; }, reset() { D.cur = null; } };
}
// giới hạn số âm cùng lúc: đầy thì chỉ âm quan trọng hơn được chen, thay cho âm kém quan trọng và cũ nhất
export function admit(list, max, prio) { if (list.length < max) return -1; let k = 0; for (let i = 1; i < list.length; i++) if (list[i].prio < list[k].prio) k = i; return list[k].prio < prio ? k : null; }
// vòng tua máy theo tốc độ: 4 số, lên số thì tua tụt xuống rồi leo lại. Trả về tốc độ phát của mẫu tiếng máy
const GEAR = [0, 5, 10.5, 17, 26];
export function rpmOf(mps, ev) { const v = Math.abs(mps); if (ev) return 0.6 + v / 14; if (v < 0.4) return 1; let g = 0; while (g < 3 && v >= GEAR[g + 1]) g++; return 1.12 + g * 0.1 + 0.62 * Math.min(1, (v - GEAR[g]) / (GEAR[g + 1] - GEAR[g])); }
// chân chạm đất lúc chân vung tới hết tầm: pha π/2 + kπ của hoạt ảnh đi (avatar.js)
export const strideOf = (ph) => Math.floor((ph - Math.PI / 2) / Math.PI);
// giới hạn cứng cuối đường tiếng: dưới 0,7 giữ nguyên, trên đó uốn êm, không bao giờ quá 0,97
export const soft = (x) => { const a = Math.abs(x); return a < 0.7 ? x : Math.sign(x) * (0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); };
