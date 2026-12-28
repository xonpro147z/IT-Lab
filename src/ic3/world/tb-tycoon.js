// Tỉ phú Đảo: đi vòng quanh 24 ô, mua địa danh Việt Nam, nâng cấp, thu tiền ghé thăm. Hết 20 vòng ai giàu nhất thì thắng.
// ô: ['p' địa danh, tên, giá, nhóm màu] | ['g'] xuất phát | ['c'] thẻ cơ hội | ['j'] kẹt mạng | ['f'] công viên | ['k'] về kẹt mạng
export const T = [['g', 'Xuất phát'], ['p', 'Hồ Gươm', 60, 0], ['p', 'Phố cổ Hà Nội', 80, 0], ['c', 'Cơ hội'], ['p', 'Vịnh Hạ Long', 100, 1], ['p', 'Sa Pa', 120, 1], ['j', 'Kẹt mạng'],
  ['p', 'Cố đô Huế', 140, 2], ['c', 'Cơ hội'], ['p', 'Phong Nha', 150, 2], ['p', 'Ga tàu Bắc Nam', 160, 7], ['p', 'Cầu Rồng', 180, 3], ['f', 'Công viên'], ['p', 'Hội An', 200, 3], ['p', 'Nha Trang', 210, 4], ['c', 'Cơ hội'], ['p', 'Đà Lạt', 220, 4], ['p', 'Sân bay', 230, 7],
  ['k', 'Mất sóng'], ['p', 'Chợ Bến Thành', 260, 5], ['p', 'Địa đạo Củ Chi', 270, 5], ['c', 'Cơ hội'], ['p', 'Cần Thơ', 300, 6], ['p', 'Phú Quốc', 340, 6]];
export const CARDS = [['Em sao lưu bài đầy đủ, không mất gì cả', 80], ['Bấm nhầm liên kết lạ, phải quét virus', -60], ['Đạt giải Tin học trẻ', 150], ['Sửa máy in giúp cô giáo', 60], ['Mua ổ cứng mới', -80], ['Quên mật khẩu, đứng ở Kẹt mạng một lượt', 'j'], ['Gió thuận, bay thẳng về Xuất phát', 'g'], ['Sinh nhật em, mỗi bạn tặng 20 xu', 'b'], ['Làm trang web cho lớp', 100], ['Để quên bình nước, làm ướt bàn phím', -40]];
export const ROUNDS = 20, RATE = [1, 3, 6, 10];
export const rent = (S, k) => { const [, , p, g] = T[k], o = S.o[k], both = T.every((q, i) => q[0] !== 'p' || q[3] !== g || S.o[i] === o); return Math.round(p * 0.12 * RATE[S.lv[k]] * (both && !S.lv[k] ? 2 : 1)); };
export const wealth = (S, i) => (S.out[i] ? 0 : S.m[i] + T.reduce((a, q, k) => a + (S.o[k] === i ? q[2] + (S.lv[k] * q[2]) / 2 : 0), 0));
const next = (S) => {
  S.ph = 'r'; S.tk++; const alive = S.m.map((_, i) => i).filter((i) => !S.out[i]); if (alive.length < 2) { S.win = alive; return; }
  for (let g = 0; g < 60; g++) { S.t++; if (S.t >= S.m.length) { S.t = 0; S.rd++; if (S.rd > ROUNDS) { const W = S.m.map((_, i) => wealth(S, i)), hi = Math.max(...W); S.win = W.map((v, i) => (v === hi ? i : -1)).filter((i) => i >= 0); return; } } if (S.out[S.t]) continue; if (S.j[S.t]) { S.j[S.t] = 0; S.l = [S.t, 'z']; continue; } return; }
};
function pay(S, i, n, to = -1) { // thiếu tiền thì bán dần địa danh với nửa giá; hết sạch thì rời bàn
  while (S.m[i] < n) { let k = -1; for (let q = 0; q < T.length; q++) if (S.o[q] === i && (k < 0 || T[q][2] < T[k][2])) k = q; if (k < 0) break; S.m[i] += Math.round((T[k][2] + (S.lv[k] * T[k][2]) / 2) / 2); S.o[k] = -1; S.lv[k] = 0; }
  const p = Math.min(n, S.m[i]); S.m[i] -= p; if (to >= 0) S.m[to] += p; if (p < n) S.out[i] = 1;
}
function land(S, i) {
  const k = S.pos[i], q = T[k];
  if (q[0] === 'k') { S.pos[i] = 6; S.j[i] = 1; S.l = [i, 'k']; return next(S); }
  if (q[0] === 'c') { const c = Math.floor(S.rnd() * CARDS.length), v = CARDS[c][1]; S.l = [i, 'c', c]; if (v === 'j') { S.pos[i] = 6; S.j[i] = 1; } else if (v === 'g') { S.pos[i] = 0; S.m[i] += 150; } else if (v === 'b') S.m.forEach((_, p) => p !== i && !S.out[p] && pay(S, p, Math.min(20, S.m[p]), i)); else if (v > 0) S.m[i] += v; else pay(S, i, -v); return next(S); }
  if (q[0] !== 'p') return next(S);
  if (S.o[k] < 0) { if (S.m[i] >= q[2]) { S.ph = 'b'; S.tk++; return; } return next(S); }
  if (S.o[k] === i) { if (S.lv[k] < 3 && q[3] < 7 && S.m[i] >= q[2] / 2) { S.ph = 'u'; S.tk++; return; } return next(S); }
  const r = rent(S, k); S.l = [i, 'r', r, S.o[k]]; pay(S, i, r, S.o[k]); next(S);
}
export default {
  ic: 'city', name: 'Tỉ phú Đảo', d: 'Tung xúc xắc đi quanh Việt Nam, mua địa danh, xây thêm và thu xu ghé thăm. Sau 20 vòng ai giàu nhất thắng.', min: 2, max: 6, sec: 25,
  make: (n, rnd = Math.random) => ({ rnd, pos: Array(n).fill(0), m: Array(n).fill(900), j: Array(n).fill(0), out: Array(n).fill(0), o: Array(24).fill(-1), lv: Array(24).fill(0), t: 0, rd: 1, ph: 'r', d: [1, 1], l: [-1, ''], tk: 0, win: null }),
  turn: (S) => (S.win ? [] : [S.t]), end: (S) => S.win,
  move(S, i, m) {
    if (S.win || i !== S.t || !m) return false; const k = S.pos[i], q = T[k];
    if (S.ph === 'r') { if (m.a !== 'r') return false; S.d = [1 + Math.floor(S.rnd() * 6), 1 + Math.floor(S.rnd() * 6)]; const to = k + S.d[0] + S.d[1]; if (to >= 24) S.m[i] += 150; S.pos[i] = to % 24; S.l = [i, 'm']; land(S, i); return true; }
    if (m.a !== 'y' && m.a !== 'n') return false;
    if (m.a === 'y') { if (S.ph === 'b') { S.m[i] -= q[2]; S.o[k] = i; S.l = [i, 'b', k]; } else { S.m[i] -= q[2] / 2; S.lv[k]++; S.l = [i, 'u', k]; } }
    next(S); return true;
  },
  bot(S, i) { if (S.ph === 'r') return { a: 'r' }; const c = T[S.pos[i]][2] * (S.ph === 'b' ? 1 : 0.5); return { a: S.m[i] - c > 120 ? 'y' : 'n' }; },
  pub: (S) => ({ t: S.t, ph: S.ph, d: S.d, p: S.pos, m: S.m, j: S.j, x: S.out, o: S.o.map((v) => (v < 0 ? '-' : v)).join(''), v: S.lv.join(''), r: S.rd, l: S.l, e: S.win || undefined, k: S.tk }),
  priv: () => null,
};
