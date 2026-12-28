// IT Island – sưu tập cá: 24 loài, mỗi loài có cỡ (cm), độ hiếm và một điều có thật để đọc. Hình vẽ bằng SVG.
// w: ao/biển · r: 1 thường, 2 hiếm, 3 rất hiếm · s: [nhỏ nhất, lớn nhất] cm · v: cách vẽ
export const FISH = {
  chep: { n: 'Cá chép', w: 'pond', r: 1, s: [20, 70], f: 'Có hai đôi râu quanh miệng để dò thức ăn dưới đáy.', v: { c: '#d99a3e', b: '#f6dfa6', h: 0.42, scale: 1, barb: 1 } },
  diec: { n: 'Cá diếc', w: 'pond', r: 1, s: [8, 25], f: 'Trông giống cá chép nhỏ nhưng không có râu.', v: { c: '#a9a06a', b: '#efe9c4', h: 0.46, scale: 1 } },
  rophi: { n: 'Cá rô phi', w: 'pond', r: 1, s: [12, 35], f: 'Ở nhiều loài rô phi, cá mẹ ấp trứng ngay trong miệng.', v: { c: '#7f8f9b', b: '#dfe6ea', h: 0.5, bars: '#5f6f7c', long: 1 } },
  rodong: { n: 'Cá rô đồng', w: 'pond', r: 1, s: [8, 20], f: 'Thở được không khí nên có thể lóc trên mặt đất ẩm để tìm vũng nước khác.', v: { c: '#7a7f45', b: '#d9d59a', h: 0.44, spot: '#33361c', long: 1, tail: 'round' } },
  trac: { n: 'Cá trắm cỏ', w: 'pond', r: 1, s: [30, 90], f: 'Đúng như tên gọi, thức ăn chính của cá trưởng thành là cỏ và cây dưới nước.', v: { c: '#8c9a62', b: '#f0edcf', h: 0.32, scale: 1 } },
  metrang: { n: 'Cá mè trắng', w: 'pond', r: 1, s: [20, 70], f: 'Lọc những sinh vật rất nhỏ trôi trong nước để ăn.', v: { c: '#b9c6cf', b: '#ffffff', h: 0.4 } },
  bong: { n: 'Cá bống', w: 'pond', r: 1, s: [5, 15], f: 'Nhiều loài cá bống có vây bụng dính thành giác để bám vào đá.', v: { c: '#b58a5a', b: '#ecd9b8', h: 0.28, spots: '#7a5632', tail: 'round' } },
  loc: { n: 'Cá lóc', w: 'pond', r: 2, s: [20, 70], f: 'Loài săn mồi, thỉnh thoảng phải ngoi lên đớp không khí.', v: { c: '#4e5a3a', b: '#e8e3c8', h: 0.26, bars: '#2e3722', long: 1, tail: 'round' } },
  tre: { n: 'Cá trê', w: 'pond', r: 2, s: [15, 45], f: 'Da trơn không vảy, quanh miệng có bốn đôi râu.', v: { c: '#5b5348', b: '#cfc4ad', h: 0.27, barb: 2, long: 1, tail: 'round' } },
  thaclac: { n: 'Cá thác lác', w: 'pond', r: 2, s: [15, 40], f: 'Thân dẹt như lưỡi dao, vây hậu môn chạy dài tới tận đuôi.', v: { c: '#a5a9ad', b: '#eef0f1', h: 0.42, knife: 1 } },
  sac: { n: 'Cá sặc rằn', w: 'pond', r: 2, s: [8, 20], f: 'Cá đực thổi bọt làm tổ nổi trên mặt nước để giữ trứng.', v: { c: '#8d8a5c', b: '#dcd7ac', h: 0.48, bars: '#4d4b2c', feeler: 1 } },
  vang: { n: 'Cá vàng', w: 'pond', r: 3, s: [5, 20], f: 'Được con người lai tạo từ họ hàng của cá diếc hơn 1000 năm trước ở Trung Quốc.', v: { c: '#ff8a1f', b: '#ffd27a', h: 0.52, tail: 'veil', scale: 1 } },
  nuc: { n: 'Cá nục', w: 'sea', r: 1, s: [15, 30], f: 'Bơi thành đàn lớn, cùng nhau đổi hướng rất nhanh.', v: { c: '#4f86a8', b: '#eef6f8', h: 0.27, line: '#d8c25a' } },
  bacma: { n: 'Cá bạc má', w: 'sea', r: 1, s: [15, 28], f: 'Vừa bơi vừa há miệng để lọc sinh vật phù du.', v: { c: '#3f8f86', b: '#f3f7f2', h: 0.32, dots: '#27645d' } },
  com: { n: 'Cá cơm', w: 'sea', r: 1, s: [5, 10], f: 'Nguyên liệu chính để làm nước mắm.', v: { c: '#9fb7c4', b: '#f4f8fa', h: 0.2, line: '#dfe8ec' } },
  chim: { n: 'Cá chim trắng', w: 'sea', r: 1, s: [15, 35], f: 'Thân dẹt và cao, nhìn ngang gần giống hình thoi.', v: { c: '#c3ccd4', b: '#ffffff', h: 0.66, sweep: 1 } },
  hong: { n: 'Cá hồng', w: 'sea', r: 1, s: [25, 70], f: 'Sống quanh rạn đá và rạn san hô, ăn cá nhỏ, tôm, cua.', v: { c: '#e0564a', b: '#f9c7b8', h: 0.42, scale: 1, long: 1 } },
  mu: { n: 'Cá mú', w: 'sea', r: 2, s: [25, 90], f: 'Ở nhiều loài cá mú, con cái lớn lên có thể đổi thành con đực.', v: { c: '#8a6a4c', b: '#d8bf9e', h: 0.42, spots: '#4c3726', long: 1, tail: 'round' } },
  thu: { n: 'Cá thu', w: 'sea', r: 2, s: [40, 110], f: 'Thân thon như con thoi nên bơi rất nhanh.', v: { c: '#3d6b8c', b: '#eef4f7', h: 0.24, bars: '#2a4c66', tail: 'moon' } },
  hai: { n: 'Cá hề', w: 'sea', r: 2, s: [6, 11], f: 'Sống an toàn giữa các xúc tu của hải quỳ nhờ lớp nhầy trên da.', v: { c: '#ff7a1a', b: '#ff9a45', h: 0.46, clown: 1, long: 1, tail: 'round' } },
  nocc: { n: 'Cá nóc', w: 'sea', r: 2, s: [10, 30], f: 'Phồng to khi sợ. Nhiều loài có chất độc rất mạnh, tuyệt đối không được ăn.', v: { c: '#c9a640', b: '#fffbe6', h: 0.66, spots: '#6d5316', spike: 1, tail: 'round' } },
  duoi: { n: 'Cá đuối', w: 'sea', r: 2, s: [40, 120], f: 'Bộ xương làm bằng sụn, không có xương cứng.', v: { c: '#7d6f63', b: '#cbbfb2', ray: 1 } },
  ngu: { n: 'Cá ngừ', w: 'sea', r: 3, s: [40, 120], f: 'Bơi gần như suốt đời, vì phải tiến tới thì nước mới chảy qua mang.', v: { c: '#2f4d7a', b: '#e9eff5', h: 0.36, tail: 'moon', finlet: '#f0c23a' } },
  ngua: { n: 'Cá ngựa', w: 'sea', r: 3, s: [6, 16], f: 'Cá bố mang trứng trong chiếc túi trước bụng cho tới khi trứng nở. Em đã thả bạn ấy về biển.', v: { c: '#e7a63c', b: '#f7d58c', horse: 1 } },
};
export const RARE = ['', 'Thường gặp', 'Hiếm', 'Rất hiếm'];
const WEIGHT = [0, 10, 4, 1];
// chọn loài và cỡ; fixed: loài đã định sẵn (cá chép, cá vàng của túi đồ). rnd: 0..1
export function rollFish(water, fixed, rnd = Math.random) {
  const pool = Object.keys(FISH).filter((k) => FISH[k].w === water); let id = fixed;
  if (!FISH[id]) { let r = rnd() * pool.reduce((a, k) => a + WEIGHT[FISH[k].r], 0); id = pool.find((k) => (r -= WEIGHT[FISH[k].r]) < 0) || pool[0]; }
  const [a, b] = FISH[id].s, cm = Math.round((a + (b - a) * ((rnd() + rnd() + rnd()) / 3)) * 10) / 10; return { id, cm };
}
// ghi vào sổ {loài: [số con, dài nhất]} → trả về sổ mới và đây có phải loài mới / kỷ lục không
export function logFish(book, { id, cm }) {
  const old = Array.isArray((book || {})[id]) ? book[id] : [0, 0]; return { book: { ...(book || {}), [id]: [old[0] + 1, Math.max(old[1], cm)] }, isNew: !old[0], best: !!old[0] && cm > old[1] };
}
export const countFish = (book) => Object.keys(book || {}).filter((k) => FISH[k]).length;

export function fishSVG(id, hidden) {
  const v = FISH[id].v, c = hidden ? '#b9c3d3' : v.c, b = hidden ? '#c6cfdd' : v.b, on = (x) => (hidden ? '' : x), eye = (x, y, r = 5) => on(`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x - 1}" cy="${y}" r="${r * 0.6}" fill="#1b1b24"/>`);
  const wrap = (s) => `<svg viewBox="0 0 200 120" aria-hidden="true">${s}</svg>`;
  if (v.ray) return wrap(`<path d="M150 62q30 0 46 12" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M22 60Q52 12 92 14q34 4 62 46-28 42-62 46Q52 108 22 60z" fill="${c}"/><path d="M40 60q30-26 60-24 22 6 34 24-12 18-34 24-30 2-60-24z" fill="${b}" opacity=".45"/>${eye(52, 48)}${eye(52, 72)}`);
  if (v.horse) return wrap(`<path d="M84 22q22-14 32 6 4 12-4 20 14 14 6 34-8 18-24 16-14-4-8-16 8-6 12 2" fill="none" stroke="${c}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 26L62 34" stroke="${c}" stroke-width="9" stroke-linecap="round"/>${on(`<path d="M106 50q8 14 4 28" stroke="${b}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M128 52l12 8-10 10" fill="${b}"/><path d="M96 12l4-9 6 8 7-5 1 10z" fill="${b}"/>`)}${eye(98, 26, 4.5)}`);
  const h = 104 * v.h, y0 = 60 - h / 2, y1 = 60 + h / 2, body = v.knife ? `M18 56Q52 ${y0} 96 ${y0 + 4}q50 10 88 52-46 10-84 ${h * 0.35}Q42 ${y1} 18 56z` : `M18 61Q48 ${y0} 88 ${y0}q42 0 66 ${h * 0.4}v${h * 0.2}q-24 ${h * 0.4}-66 ${h * 0.4}Q48 ${y1} 18 61z`;
  const tail = v.knife ? '' : { round: 'M148 60q18-24 36-16 6 16 0 32-18 8-36-16z', moon: 'M150 60q20-8 34-40-8 40 0 80-14-32-34-40z', veil: 'M146 60q16-42 46-38-14 18-8 38-6 20 8 38-30 4-46-38z' }[v.tail] || 'M150 60q16-6 34-30-6 30 0 60-18-24-34-30z';
  const top = v.sweep ? `M80 ${y0 + 4}q24-26 54-28-14 20-12 40z` : v.long ? `M60 ${y0 + 6}q34-22 80-6l6 ${h * 0.25}z` : `M82 ${y0 + 3}q14-18 34-16-2 12 6 22z`, bot = v.sweep ? `M80 ${y1 - 4}q24 26 54 28-14-20-12-40z` : `M96 ${y1 - 4}q8 14 24 14-2-10 4-20z`, u = 'f' + id;
  const pat = on([v.scale && `<g stroke="#000" stroke-opacity=".13" stroke-width="2" fill="none">${[70, 86, 102, 118, 134].map((x) => [-0.22, 0, 0.22].map((k) => `<path d="M${x} ${60 + h * k - 6}q7 6 0 12"/>`).join('')).join('')}</g>`, v.bars && [66, 84, 102, 120, 138].map((x) => `<path d="M${x} ${y0 - 4}q7 ${h / 2} 0 ${h * 0.72}" stroke="${v.bars}" stroke-width="6" fill="none" opacity=".6"/>`).join(''),
    v.spots && [[62, -0.15], [80, 0.12], [96, -0.22], [112, 0.08], [128, -0.1], [88, -0.02], [140, 0.06]].map(([x, k]) => `<circle cx="${x}" cy="${60 + h * k}" r="5" fill="${v.spots}" opacity=".7"/>`).join(''), v.dots && [70, 84, 98, 112, 126].map((x) => `<circle cx="${x}" cy="${60 - h * 0.24}" r="3" fill="${v.dots}"/>`).join(''), v.line && `<path d="M44 58q50-8 108 2" stroke="${v.line}" stroke-width="4" fill="none"/>`,
    v.clown && [[52, 13], [94, 15], [140, 9]].map(([x, w]) => `<path d="M${x} ${y0 - 6}q-8 ${h / 2 + 6} 0 ${h + 12}" stroke="#26262e" stroke-width="${w + 5}" fill="none"/><path d="M${x} ${y0 - 6}q-8 ${h / 2 + 6} 0 ${h + 12}" stroke="#fff" stroke-width="${w}" fill="none"/>`).join(''), v.spot && `<circle cx="146" cy="60" r="6" fill="${v.spot}"/>`].filter(Boolean).join(''));
  const barb = v.barb ? [[-1, 12], [1, 14], ...(v.barb > 1 ? [[-1, 24], [1, 26]] : [])].map(([s, l], k) => `<path d="M${24 + k * 2} 66q-6 ${s * 4 + 6} ${-l * 0.5} ${l}" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('') : '';
  const spike = v.spike ? Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * 6.283, x = 86 + Math.cos(a) * 60, y = 60 + Math.sin(a) * h * 0.47; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l${(Math.cos(a) * 9).toFixed(0)} ${(Math.sin(a) * 9).toFixed(0)}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`; }).join('') : '';
  return wrap(`<defs><clipPath id="${u}"><path d="${body}"/></clipPath></defs>${spike}<path d="${tail}" fill="${c}"/><path d="${top}" fill="${c}" opacity=".85"/><path d="${bot}" fill="${c}" opacity=".85"/>${v.finlet ? on([122, 134, 146].map((x) => `<path d="M${x} ${y0 + 12}l8-7 1 9zM${x} ${y1 - 12}l8 7 1-9z" fill="${v.finlet}"/>`).join('')) : ''}${barb}<path d="${body}" fill="${c}"/><g clip-path="url(#${u})"><ellipse cx="78" cy="${y1 - h * 0.08}" rx="78" ry="${h * 0.36}" fill="${b}" opacity=".9"/>${pat}</g>${on(`<path d="M58 ${60 - h * 0.24}q9 ${h * 0.24} 0 ${h * 0.46}" stroke="#000" stroke-opacity=".25" stroke-width="2.5" fill="none"/>`)}<path d="M76 66q16-2 20 8-12 6-20-8z" fill="${c}" stroke="#000" stroke-opacity=".15"/>${v.feeler ? `<path d="M64 ${y1 - 8}q12 16 34 20" stroke="${c}" stroke-width="2.4" fill="none"/>` : ''}${eye(40, 60 - h * 0.1)}`);
}
