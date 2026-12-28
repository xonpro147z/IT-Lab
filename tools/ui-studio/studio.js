// Nối các nút của studio với những khung chạy ĐÚNG mã giao diện thật (src/), không phải bản vẽ lại.
const $ = (s) => document.querySelector(s);
const W = 'src/ic3/world/world.html', G = 'src/ic3/teacher.html', c = (s) => (d) => d.querySelector(s)?.click(), app = (a) => (d) => { d.querySelector('#act_phone').click(); d.querySelector(`[data-app="${a}"]`).click(); };
const gv = (p, s) => (d) => { d.querySelector(`#rail [data-p=${p}]`)?.click(); if (s) setTimeout(() => d.querySelector(`[data-s=${s}]`)?.click(), 300); };
export const SCREENS = { // tên: [nhóm, trang, việc bấm khi đã mở xong]
  'Thành phần': ['Hệ thống thiết kế', 'tools/ui-studio/kit.html'],
  'HUD': ['Đảo', W], 'Bảng Thêm': ['Đảo', W, c('#act_more')], 'Hồ sơ': ['Đảo', W, c('#hudMe')], 'Tủ đồ': ['Đảo', W, c('#act_closet')], 'Túi đồ': ['Đảo', W, c('#act_bag')], 'Bản đồ': ['Đảo', W, c('#act_map')], 'Nhiệm vụ': ['Đảo', W, c('#act_quest')], 'Bảng vàng': ['Đảo', W, app('!board')], 'Cài đặt': ['Đảo', W, c('#bSet')], 'Thông báo': ['Đảo', W, c('#bBell')], 'Trợ giúp': ['Đảo', W, c('#act_help')],
  'Điện thoại': ['Điện thoại', W, c('#act_phone')], 'Tin lớp': ['Điện thoại', W, app('feed')], 'Địa điểm': ['Điện thoại', W, app('places')],
  'Màn chờ': ['Trước khi vào đảo', W, null, { hold: 1 }], 'Màn chờ bị lỗi': ['Trước khi vào đảo', W, (d) => d.defaultView.dispatchEvent(new ErrorEvent('error', { message: 'thử lỗi' })), { hold: 1 }], 'Đăng nhập': ['Trước khi vào đảo', 'src/login.html'], 'Trang chủ': ['Trước khi vào đảo', 'src/index.html'],
  'GV Hôm nay': ['Giáo viên', G], 'GV Đang online': ['Giáo viên', G, gv('students', 'online')], 'GV Tài khoản': ['Giáo viên', G, gv('students')], 'GV Báo cáo': ['Giáo viên', G, gv('reports')], 'GV Đề': ['Giáo viên', G, gv('library')], 'GV Trò chơi': ['Giáo viên', G, gv('arena')], 'GV Cài đặt': ['Giáo viên', G, gv('settings')],
};
export const SIZES = { '1024 × 768': [1024, 768], '1280 × 720': [1280, 720], '1366 × 768': [1366, 768], '1440 × 900': [1440, 900], '1920 × 1080': [1920, 1080], '2560 × 1440': [2560, 1440], '1366 × 768, Windows 125%': [1093, 614], '1366 × 768, Windows 150%': [911, 512] };
const st = { s: 'HUD', z: '1366 × 768', o: { n: 12 } };
const seg = (id, L, on, f) => { const e = $(id); e.innerHTML = L.map(([v, t]) => `<button aria-pressed="${v === on()}" data-v="${v}">${t}</button>`).join(''); e.onclick = (x) => { const b = x.target.closest('button'); if (b) { f(b.dataset.v); all(); } }; };
const flag = (k, v) => { if (st.o[k] === v) delete st.o[k]; else st.o[k] = v; };
export function urlOf(page, o) { return `/${page}?studio=${encodeURIComponent(JSON.stringify(o))}`; }
export async function ready(w, hold) { // đảo dựng cảnh mất một lúc, chờ màn chờ biến mất
  for (let i = 0; i < 240; i++) { const d = w.document; if (d && d.readyState === 'complete' && (hold || !d.querySelector('#loading') || d.querySelector('#loading.done'))) return true; await new Promise((r) => setTimeout(r, 500)); } return false;
}
let turn = 0;
async function show() {
  const [, page, act, ex] = SCREENS[st.s], [w, h] = SIZES[st.z], f = document.createElement('iframe'), my = ++turn; f.width = w; f.height = h; f.title = st.s; $('#box').replaceChildren(f); fit();
  $('#st').textContent = 'Đang mở…'; f.src = urlOf(page, { ...st.o, ...ex }); await new Promise((r) => (f.onload = r)); const ok = await ready(f.contentWindow, ex && ex.hold); if (my !== turn) return;
  if (act) { await new Promise((r) => setTimeout(r, 600)); act(f.contentDocument); }
  await new Promise((r) => setTimeout(r, 900)); if (my !== turn) return; const D = f.contentDocument.documentElement; $('#st').textContent = !ok ? 'Mở quá lâu, xem Console' : D.scrollWidth > w ? `Tràn ngang ${D.scrollWidth - w} px` : 'Không tràn ngang';
}
function fit() { const f = $('#box iframe'); if (!f) return; const k = Math.min(1, $('#box').clientWidth / f.width, $('#box').clientHeight / f.height); f.style.transform = `scale(${k})`; $('#sc').textContent = `Đang xem ở ${Math.round(k * 100)}%`; }
function all(go = true) {
  const GR = {}; for (const [k, v] of Object.entries(SCREENS)) (GR[v[0]] ||= []).push(k);
  $('#nav').innerHTML = Object.entries(GR).map(([g, L]) => `<h2>${g}</h2>${L.map((k) => `<button aria-current="${k === st.s}" data-k="${k}">${k}</button>`).join('')}`).join('');
  seg('#size', Object.keys(SIZES).map((k) => [k, k]), () => st.z, (v) => (st.z = v));
  seg('#state', [['night', 'Ban đêm'], ['rain', 'Mưa'], ['48', '48 bạn'], ['long', 'Tên rất dài'], ['xp', 'XP rất lớn'], ['off', 'Mất mạng'], ['calm', 'Giảm chuyển động'], ['sharp', 'Tương phản cao'], ['z13', 'Chữ rất lớn'], ['min', 'HUD gọn'], ['high', 'Đồ hoạ đẹp']], () => null, (v) => ({ night: () => flag('time', 'night'), rain: () => flag('weather', 'rain'), 48: () => (st.o.n = st.o.n === 48 ? 12 : 48), long: () => flag('long', 1), xp: () => flag('xp', 9876543), off: () => flag('net', 'offline'), calm: () => flag('calm', 1), sharp: () => flag('sharp', 1), z13: () => flag('zoom', 1.3), min: () => flag('hud', 'min'), high: () => flag('q', 'high') })[v]());
  const on = { night: st.o.time, rain: st.o.weather, 48: st.o.n === 48, long: st.o.long, xp: st.o.xp, off: st.o.net, calm: st.o.calm, sharp: st.o.sharp, z13: st.o.zoom, min: st.o.hud, high: st.o.q }; $('#state').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', !!on[b.dataset.v]));
  if (go) show();
}
if ($('#nav')) { $('#nav').onclick = (e) => { const b = e.target.closest('button'); if (b) { st.s = b.dataset.k; all(); } }; $('#again').onclick = show; addEventListener('resize', fit); st.s = 'Thành phần'; all(); }
