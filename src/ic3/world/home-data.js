// Dữ liệu nhà riêng (từ 2.18): nội thất, luật đặt đồ, kiểu nhà, chuyển nhà cũ, gộp hai máy, phần gửi cho khách. Không import gì để máy giáo viên nạp được.
// me.home = { on, wall, floor (bản cũ đọc), v, items: [{ i, t, x, z, y, r, p?, w? }], prev: bố cục lần lưu trước, ext: ngoại thất, wm: chất liệu tường, open: cho cả lớp vào không }
//   i: mã món trong phòng, t: loại, r: hướng (mỗi nấc 45 độ), p: đặt trên món nào, w: treo tường nào ('b' tường sau, 'l' tường trái)
export const HOMEV = 2;
export const ROOM = { x: 6, z: 4.5, h: 4 };
export const DOOR = { x0: -6, x1: -4.7, z0: 2.5, z1: 4.1 }; // lối vào, luôn để trống
export const WIN = { z: -0.7, w: 2.6, y0: 1.2, y1: 3 }; // cửa sổ trên tường trái
export const ITEM_MAX = 90;
// n tên · c nhóm · k chỗ đặt (f sàn, r thảm, t trên mặt bàn, w tường, c trần) · s [rộng, cao, sâu] · lv cấp được tặng một cái (0 = chỉ mua) · top cao độ mặt đặt đồ · at vị trí mặc định
export const FURN = {
  bed: { n: 'Giường ngủ', c: 'ngu', k: 'f', s: [2.3, 1.3, 3.3], lv: 1, at: [4.6, -2.8, 0] },
  desk: { n: 'Bàn học', c: 'hoc', k: 'f', s: [2.3, 1.15, 1.1], lv: 1, top: 1.15, at: [-2.6, -3.85, 0] },
  chair: { n: 'Ghế học', c: 'hoc', k: 'f', s: [0.85, 1.6, 0.85], lv: 1, seat: 0.7, at: [-2.6, -2.75, 4] },
  lamp: { n: 'Đèn bàn', c: 'hoc', k: 't', s: [0.36, 0.75, 0.36], lv: 2, light: 1, on: 'desk', at: [-1.75, -3.95, 0] },
  rug: { n: 'Thảm tròn', c: 'khach', k: 'r', s: [3.2, 0.03, 3.2], lv: 2, at: [0.4, 0.4, 0] },
  plant: { n: 'Chậu cây', c: 'khach', k: 'f', s: [0.8, 1.5, 0.8], lv: 3, at: [-5.4, 1.8, 0] },
  shelf: { n: 'Tủ sách', c: 'hoc', k: 'f', s: [2.1, 2.6, 0.6], lv: 3, top: 2.6, at: [0.4, -4.15, 0] },
  pc: { n: 'Bộ máy tính', c: 'hoc', k: 't', s: [1.35, 0.85, 0.75], lv: 4, on: 'desk', at: [-2.75, -3.9, 0] },
  wardrobe: { n: 'Tủ quần áo', c: 'ngu', k: 'f', s: [1.7, 2.7, 0.75], lv: 4, at: [2.45, -4.08, 0] },
  sofa: { n: 'Ghế sofa', c: 'khach', k: 'f', s: [2.6, 1.15, 1.1], lv: 5, seat: 0.55, at: [1.6, 3.6, 4] },
  tv: { n: 'TV màn hình lớn', c: 'khach', k: 'f', s: [2, 1.75, 0.6], lv: 6, at: [1.6, 1, 0] },
  aquarium: { n: 'Bể cá', c: 'khach', k: 'f', s: [1.4, 1.5, 0.62], lv: 7, at: [-5.6, -3.3, 2] },
  piano: { n: 'Đàn piano', c: 'khach', k: 'f', s: [1.8, 1.45, 0.9], lv: 8, at: [5.4, 1.2, 6] },
  telescope: { n: 'Kính thiên văn', c: 'hoc', k: 'f', s: [0.95, 1.75, 0.95], lv: 9, at: [5.3, 3.8, 5] },
  arcade: { n: 'Máy game thùng', c: 'khach', k: 'f', s: [0.95, 2.1, 0.95], lv: 10, at: [3.6, 3.9, 4] },
  trophycase: { n: 'Tủ kính trưng bày', c: 'trung', k: 'f', s: [1.7, 2.3, 0.62], lv: 11, show: 1, at: [-0.9, 3.9, 4] },
  chandelier: { n: 'Đèn chùm pha lê', c: 'khach', k: 'c', s: [1.5, 1.1, 1.5], lv: 12, light: 2, at: [0, 0, 0] },
  laptop: { n: 'Laptop', c: 'hoc', k: 't', s: [0.62, 0.42, 0.5] },
  monitor: { n: 'Màn hình', c: 'hoc', k: 't', s: [0.9, 0.72, 0.3] },
  keymouse: { n: 'Bàn phím và chuột', c: 'hoc', k: 't', s: [0.95, 0.06, 0.3] },
  books: { n: 'Chồng sách', c: 'hoc', k: 't', s: [0.45, 0.32, 0.35] },
  note: { n: 'Bảng ghi chú', c: 'hoc', k: 'w', s: [1.3, 0.95, 0.08] },
  clock: { n: 'Đồng hồ treo', c: 'hoc', k: 'w', s: [0.7, 0.7, 0.1] },
  cube: { n: 'Giá sách ô vuông', c: 'hoc', k: 'f', s: [1.6, 1.6, 0.55], top: 1.6 },
  pillow: { n: 'Gối ôm', c: 'ngu', k: 'f', s: [0.6, 0.35, 0.6] },
  curtain: { n: 'Rèm cửa', c: 'ngu', k: 'w', s: [3.1, 2.3, 0.18], win: 1 },
  nightlamp: { n: 'Đèn ngủ mặt trăng', c: 'ngu', k: 't', s: [0.4, 0.5, 0.4], light: 1 },
  rugsq: { n: 'Thảm chữ nhật', c: 'khach', k: 'r', s: [3.4, 0.03, 2.2] },
  rugturtle: { n: 'Thảm mai rùa', c: 'khach', k: 'r', s: [3, 0.03, 3] },
  table: { n: 'Bàn trà', c: 'khach', k: 'f', s: [1.6, 0.6, 0.95], top: 0.6 },
  armchair: { n: 'Ghế bành', c: 'khach', k: 'f', s: [1.2, 1.15, 1.1], seat: 0.55 },
  beanbag: { n: 'Ghế lười', c: 'khach', k: 'f', s: [1.1, 0.8, 1.1], seat: 0.4 },
  floorlamp: { n: 'Đèn cây', c: 'khach', k: 'f', s: [0.6, 2.2, 0.6], light: 1 },
  painting: { n: 'Tranh phong cảnh', c: 'khach', k: 'w', s: [1.3, 0.9, 0.08] },
  wallshelf: { n: 'Kệ treo tường', c: 'khach', k: 'w', s: [1.4, 0.55, 0.35] },
  palm: { n: 'Cây cọ cảnh', c: 'khach', k: 'f', s: [1, 2.2, 1] },
  flowerpot: { n: 'Chậu hoa nhỏ', c: 'khach', k: 't', s: [0.32, 0.45, 0.32] },
  globe: { n: 'Quả địa cầu', c: 'hoc', k: 't', s: [0.42, 0.6, 0.42] },
  guitar: { n: 'Đàn guitar', c: 'khach', k: 'f', s: [0.6, 1.5, 0.5] },
  lantern: { n: 'Đèn lồng ông sao', c: 'khach', k: 'c', s: [0.9, 1.2, 0.9], light: 1 },
  led: { n: 'Dải đèn LED', c: 'khach', k: 'w', s: [2.6, 0.12, 0.08], light: 1 },
  petbed: { n: 'Giường thú cưng', c: 'thu', k: 'f', s: [1.2, 0.4, 1.1] },
  petbowl: { n: 'Bát ăn', c: 'thu', k: 'f', s: [0.7, 0.18, 0.36] },
  pettoy: { n: 'Bóng và xương', c: 'thu', k: 'f', s: [0.7, 0.3, 0.5] },
  pethouse: { n: 'Nhà thú cưng', c: 'thu', k: 'f', s: [1.4, 1.5, 1.4] },
  petmat: { n: 'Thảm nằm cho bé', c: 'thu', k: 'r', s: [1.5, 0.04, 1.1] },
  cattree: { n: 'Cây leo cho mèo', c: 'thu', k: 'f', s: [1.1, 2, 0.9] },
  postcpu: { n: 'Poster CPU', c: 'it', k: 'w', s: [0.9, 1.2, 0.05] },
  postnet: { n: 'Poster mạng Internet', c: 'it', k: 'w', s: [0.9, 1.2, 0.05] },
  postkey: { n: 'Poster phím tắt', c: 'it', k: 'w', s: [1.3, 0.9, 0.05] },
  modelcpu: { n: 'Mô hình CPU', c: 'it', k: 't', s: [0.5, 0.5, 0.35] },
  modelgpu: { n: 'Mô hình card đồ hoạ', c: 'it', k: 't', s: [0.85, 0.5, 0.35] },
  modelmobo: { n: 'Mô hình bo mạch chủ', c: 'it', k: 't', s: [0.7, 0.75, 0.35] },
};
export const GROUPS = { hoc: 'Góc học tập', ngu: 'Phòng ngủ', khach: 'Phòng khách', thu: 'Cho thú cưng', it: 'Góc tin học', trung: 'Trưng bày' };
export const WALLS = [['cream', 'Kem', '#f3e9d8'], ['mint', 'Bạc hà', '#d4f0e0'], ['sky', 'Xanh trời', '#d3e9fb'], ['pink', 'Hồng phấn', '#ffe0ea'], ['lav', 'Oải hương', '#e6ddff'], ['sun', 'Nắng vàng', '#fff1bf'], ['wood', 'Ốp gỗ', '#c49a6c'], ['night', 'Đêm sao', '#2c3459']];
export const WALLM = [['son', 'Sơn mịn'], ['soc', 'Giấy sọc'], ['cham', 'Giấy chấm bi'], ['go', 'Ốp gỗ'], ['gach', 'Gạch sơn']];
export const FLOORS = [['oak', 'Gỗ sồi', ['#c9935a', '#bf8a52', '#d29c62', '#c48e56']], ['walnut', 'Gỗ óc chó', ['#7a5136', '#6e4830', '#85593b', '#734c33']], ['tile', 'Gạch ca rô', null], ['carpet', 'Thảm xanh', ['#5c7fc4', '#5a7cc0', '#5f83c8', '#5a7cc0']], ['marble', 'Đá cẩm thạch', null]];
// ngoại thất. style '' = ngôi nhà gốc của tài khoản. Kiểu có own thì mua ở Cửa hàng (khoá home:<id>)
export const STYLES = { '': ['Nhà gốc của em', 0], tropic: ['Nhà nhiệt đới', 0], cottage: ['Nhà gỗ', 0], pastel: ['Nhà kẹo ngọt', 1], modern: ['Nhà hiện đại', 1], tech: ['Nhà công nghệ', 1], tree: ['Nhà trên cây', 1] };
export const EXT = {
  wall: ['Màu tường', ['', '#fff3dc', '#e8f1f8', '#fde2e4', '#d9f2dc', '#fff3b0', '#e4dbff', '#f3c9a0', '#9fd4e8', '#ffffff']],
  roof: ['Màu mái', ['', '#d0583c', '#3f6f9e', '#4f8f5b', '#8a5aa5', '#e0a13a', '#46505f', '#e07a9a', '#2fa39a']],
  door: ['Màu cửa chính', ['', '#8a5a34', '#d94f4f', '#2f7fc4', '#3f9a62', '#f0a92e', '#7a4fb0', '#ffffff']],
  win: ['Màu khung cửa sổ', ['', '#ffffff', '#8a5a34', '#3c4a63', '#f0a92e', '#e07a9a']],
  balcony: ['Ban công', ['Không', 'Gỗ', 'Sắt trắng']],
  fence: ['Hàng rào', ['Theo nhà', 'Gỗ trắng', 'Bờ giậu', 'Tre', 'Không có']],
  garden: ['Vườn trước', ['Theo nhà', 'Hoa hồng', 'Hướng dương', 'Vườn rau', 'Nấm và đá']],
  lamp: ['Đèn sân', ['Theo nhà', 'Đèn lồng', 'Đèn nấm', 'Đèn cột']],
  path: ['Lối đi', ['Theo nhà', 'Đá phiến', 'Gỗ tròn', 'Sỏi trắng']],
};
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const r2 = (v) => Math.round(v * 100) / 100;
const FIX = 0.02;

// ---------- hình học ----------
// khung chiếm chỗ của một món trên mặt sàn: tâm, nửa kích thước, hướng
export function boxOf(it) { const [w, , d] = FURN[it.t].s, a = (it.r || 0) * Math.PI / 4; return { x: it.x, z: it.z, w: w / 2 - FIX, d: d / 2 - FIX, c: Math.cos(a), s: Math.sin(a) }; }
export function corners(b) { return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + i * b.w * b.c + j * b.d * b.s, b.z - i * b.w * b.s + j * b.d * b.c]); }
export function overlap(a, b) { // hai hình chữ nhật xoay bất kỳ (trục tách)
  const A = corners(a), B = corners(b); for (const q of [a, b]) for (const [ux, uz] of [[q.c, -q.s], [q.s, q.c]]) { const p = (L) => L.map(([x, z]) => x * ux + z * uz), pa = p(A), pb = p(B); if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false; } return true;
}
export function pointIn(b, x, z, m = 0) { const dx = x - b.x, dz = z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c; return Math.abs(u) <= b.w + m && Math.abs(v) <= b.d + m; }
const wallBox = (it) => { const [w, h] = FURN[it.t].s, u = it.w === 'l' ? it.z : it.x; return [u - w / 2, u + w / 2, it.y - h / 2, it.y + h / 2]; }, hit4 = (a, b) => a[0] < b[1] - FIX && b[0] < a[1] - FIX && a[2] < b[3] - FIX && b[2] < a[3] - FIX;
// món này đặt ở đây được không. Trả '' là được, còn lại là lý do để hiện cho em
export function why(it, items) {
  const F = FURN[it.t]; if (!F) return 'Không có món này'; const rest = items.filter((o) => o.i !== it.i);
  if (F.k === 'w') {
    if (!['b', 'l'].includes(it.w)) return 'Món này treo trên tường'; const b = wallBox(it), L = it.w === 'l' ? ROOM.z : ROOM.x; if (b[0] < -L || b[1] > L || b[2] < 0.25 || b[3] > ROOM.h - 0.05) return 'Vượt ra ngoài bức tường';
    if (it.w === 'l') { const o = hit4(b, [WIN.z - WIN.w / 2, WIN.z + WIN.w / 2, WIN.y0, WIN.y1]); if (F.win && !(o && Math.abs(it.z - WIN.z) < 0.3)) return 'Rèm phải treo ở cửa sổ'; if (o && !F.win) return 'Che mất cửa sổ'; if (hit4(b, [DOOR.z0, DOOR.z1, 0, 2.6])) return 'Che mất cửa ra vào'; } else if (F.win) return 'Rèm phải treo ở cửa sổ';
    for (const o of rest) { const G = FURN[o.t]; if (G.k === 'w' && o.w === it.w && hit4(b, wallBox(o))) return `Chồng lên ${G.n}`; if (G.k === 'f' && G.s[1] > b[2] + 0.1) { const c = corners(boxOf(o)), u = c.map((q) => (it.w === 'l' ? q[1] : q[0])), near = Math.min(...c.map((q) => (it.w === 'l' ? q[0] + ROOM.x : q[1] + ROOM.z))); if (near < 0.4 && Math.min(...u) < b[1] && Math.max(...u) > b[0]) return `${G.n} che mất`; } }
    return '';
  }
  const b = boxOf(it), cs = corners(b); if (cs.some(([x, z]) => Math.abs(x) > ROOM.x + FIX || Math.abs(z) > ROOM.z + FIX)) return 'Ra ngoài căn phòng'; if (F.k === 'c') return rest.some((o) => FURN[o.t].k === 'c' && overlap(b, boxOf(o))) ? 'Chồng lên đèn khác' : '';
  if (F.k === 't') { const p = rest.find((o) => o.i === it.p); if (!p || !FURN[p.t].top) return 'Món này đặt trên mặt bàn hoặc mặt tủ'; const q = boxOf(p); if (!cs.every(([x, z]) => pointIn(q, x, z, 0.06))) return 'Lọt ra ngoài mặt bàn'; const o = rest.find((s) => s.p === it.p && overlap(b, boxOf(s))); return o ? `Chồng lên ${FURN[o.t].n}` : ''; }
  if (F.k === 'r') { const o = rest.find((s) => FURN[s.t].k === 'r' && overlap(b, boxOf(s))); return o ? `Chồng lên ${FURN[o.t].n}` : ''; }
  if (overlap(b, { x: (DOOR.x0 + DOOR.x1) / 2, z: (DOOR.z0 + DOOR.z1) / 2, w: (DOOR.x1 - DOOR.x0) / 2, d: (DOOR.z1 - DOOR.z0) / 2, c: 1, s: 0 })) return 'Chắn lối ra vào';
  const o = rest.find((s) => FURN[s.t].k === 'f' && overlap(b, boxOf(s))); return o ? `Chồng lên ${FURN[o.t].n}` : '';
}
// cao độ và chỗ bám đúng theo loại
export function settle(it, items) { const F = FURN[it.t]; if (F.k === 't') { const p = items.filter((o) => o.i !== it.i && FURN[o.t].top && pointIn(boxOf(o), it.x, it.z, 0.05)).sort((a, b) => FURN[b.t].top - FURN[a.t].top)[0]; if (p) { it.p = p.i; it.y = FURN[p.t].top; } else { delete it.p; it.y = 0; } } else if (F.k === 'w') { it.y = num(it.y, F.s[1] / 2 + 0.3, ROOM.h - F.s[1] / 2 - 0.1, 2); if (it.w === 'l') { it.x = -ROOM.x; it.r = 2; } else { it.w = 'b'; it.z = -ROOM.z; it.r = 0; } } else it.y = F.k === 'c' ? ROOM.h : 0; it.x = r2(it.x); it.z = r2(it.z); it.y = r2(it.y); return it; }
// em có tất cả bao nhiêu cái loại này: một cái tặng theo cấp + số đã mua trong sổ của thầy cô
export const ownN = (t, lv, qty) => (Object.hasOwn(FURN, t) && FURN[t].lv && lv >= FURN[t].lv ? 1 : 0) + ((qty && qty['furn:' + t]) || 0);
export const usedN = (items, t) => items.filter((o) => o.t === t).length;

// ---------- lưu, chuyển đổi ----------
// lọc một bố cục: bỏ món lạ, số hỏng, món quá số đang có, món đặt sai luật. n(t): số tối đa của mỗi loại
export function cleanItems(L, n) {
  const out = [], cnt = {}, ids = new Set(); const src = (Array.isArray(L) ? L : []).slice(0, ITEM_MAX * 2).filter((o) => o && Object.hasOwn(FURN, o.t) && typeof o.i === 'string' && o.i.length <= 12); src.sort((a, b) => (FURN[a.t].k === 't') - (FURN[b.t].k === 't')); // bàn trước, đồ trên bàn sau
  for (const o of src) { if (out.length >= ITEM_MAX || ids.has(o.i)) continue; if (n && (cnt[o.t] || 0) >= n(o.t)) continue; const it = { i: o.i, t: o.t, x: r2(num(o.x, -ROOM.x, ROOM.x, 0)), z: r2(num(o.z, -ROOM.z, ROOM.z, 0)), y: r2(num(o.y, 0, ROOM.h, 0)), r: num(o.r, 0, 7, 0) | 0 }; if (o.p) it.p = String(o.p).slice(0, 12); if (o.w) it.w = o.w === 'l' ? 'l' : 'b'; settle(it, out); if (why(it, out)) continue; ids.add(it.i); cnt[it.t] = (cnt[it.t] || 0) + 1; out.push(it); } return out;
}
export function cleanExt(e, has) { const o = {}; e = e && typeof e === 'object' ? e : {}; o.style = Object.hasOwn(STYLES, e.style) && (!STYLES[e.style][1] || !has || has('home:' + e.style)) ? e.style : ''; for (const [k, [, L]] of Object.entries(EXT)) o[k] = Number.isInteger(e[k]) && e[k] >= 0 && e[k] < L.length ? e[k] : 0; return o; }
export const LEGACY = Object.keys(FURN).filter((t) => FURN[t].at && t !== 'chair');
export function defItem(t, items, id) { const F = FURN[t], a = F.at || [0, 0, 0]; const it = { i: id, t, x: a[0], z: a[1], y: 0, r: a[2] }; if (F.k === 'w') { it.w = 'b'; it.y = 2.4; } return settle(it, items); }
// nhà cũ chỉ ghi món nào đang bày (on). Dựng thành bố cục có toạ độ, giữ on cho bản cũ đọc. Trả true nếu có thay đổi
export function fixHome(me) {
  if (!me) return false; const was = JSON.stringify(me.home), h = (me.home = Object.assign({ on: { bed: true, desk: true }, wall: 'cream', floor: 'oak' }, me.home || {})); if (!h.on || typeof h.on !== 'object') h.on = {};
  if (!Array.isArray(h.items)) { h.items = []; for (const t of ['desk', 'chair', ...LEGACY.filter((x) => x !== 'desk')]) if (h.on[t] || (t === 'chair' && h.on.desk)) { const it = defItem(t, h.items, 'g-' + t); if (!why(it, h.items)) h.items.push(it); } }
  else if (h.onV !== undefined && h.onV !== onKey(h.on)) { for (const t of LEGACY) { const has = h.items.some((o) => o.t === t); if (h.on[t] && !has) { const it = defItem(t, h.items, 'g-' + t); if (!why(it, h.items)) h.items.push(it); } else if (!h.on[t] && has) { const gone = h.items.filter((o) => o.t === t).map((o) => o.i); h.items = h.items.filter((o) => o.t !== t && !gone.includes(o.p)); } } } // em vừa bày biện bằng bản cũ
  h.v = HOMEV; h.ext = cleanExt(h.ext); if (!WALLM.some((m) => m[0] === h.wm)) h.wm = h.wall === 'wood' ? 'go' : 'son'; syncOn(h); return was !== JSON.stringify(h);
}
const onKey = (on) => LEGACY.filter((t) => on[t]).join();
export function syncOn(h) { h.on = Object.fromEntries(LEGACY.map((t) => [t, h.items.some((o) => o.t === t)])); h.onV = onKey(h.on); return h; }
// hai máy: nhà sửa sau thắng cả bố cục (trộn từng món sẽ ra căn phòng chồng chéo); bố cục bên kia cất ở prev để khôi phục được
export function mergeHome(a, b) { if (!b || !b.home) return a; if (!a.home) { a.home = b.home; a.homeAt = b.homeAt || 0; return a; } if ((b.homeAt || 0) > (a.homeAt || 0)) { const old = a.home.items; a.home = b.home; a.homeAt = b.homeAt; if (Array.isArray(old) && !Array.isArray(a.home.prev)) a.home.prev = old; } return a; }
// phần khách được thấy: bố cục, màu, thú, thành tích được phép. Không có điểm, số dư, giao dịch, bằng khen kèm điểm
export function pubHome(h, extra) { return { v: HOMEV, items: h.items, wall: h.wall, wm: h.wm, floor: h.floor, ext: h.ext, ...extra }; }
export function cleanHome(d, n, has) { d = d && typeof d === 'object' ? d : {}; return { v: HOMEV, items: cleanItems(d.items, n), wall: WALLS.some((w) => w[0] === d.wall) ? d.wall : 'cream', wm: WALLM.some((w) => w[0] === d.wm) ? d.wm : 'son', floor: FLOORS.some((f) => f[0] === d.floor) ? d.floor : 'oak', ext: cleanExt(d.ext, has) }; }
// dạng gọn để gửi qua mạng: mỗi món một mảng ngắn, cả nhà 90 món dưới 4 KB
export const packItems = (L) => L.map((o) => [o.i, o.t, o.x, o.z, o.y, o.r, o.p || 0, o.w || 0]);
export const unpackItems = (L) => (Array.isArray(L) ? L : []).slice(0, ITEM_MAX * 2).filter(Array.isArray).map(([i, t, x, z, y, r, p, w]) => ({ i, t, x, z, y, r, ...(p ? { p } : {}), ...(w ? { w } : {}) }));
