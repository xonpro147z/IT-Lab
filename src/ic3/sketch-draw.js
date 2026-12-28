// Bảng vẽ hiểu đề – phần hình: biến bảng (sketch-spec.js norm) thành các bước SVG kiểu vẽ tay. Không import gì để test chạy thẳng.
// Lớp: d = nét (vẽ dần), f = mảng màu hoặc chữ (hiện dần). Khung hình 1000 × 700.
export const W = 1000, H = 700;
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const r1 = (n) => Math.round(n * 10) / 10;
const D = (d, c = '') => `<path class="d ${c}" d="${d}"/>`, F = (d, c) => `<path class="f ${c}" d="${d}"/>`, FD = (d, f, c = '') => F(d, f) + D(d, c);
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`;
// khung hơi méo như vẽ tay
const quad = (x, y, w, h) => `M${r1(x + 1)} ${y}Q${r1(x + w / 2)} ${r1(y - 1.5)} ${x + w} ${r1(y + 1)}Q${r1(x + w + 1.5)} ${r1(y + h / 2)} ${r1(x + w - 1)} ${y + h}Q${r1(x + w / 2)} ${r1(y + h - 1.5)} ${x} ${r1(y + h - 1)}Q${r1(x + 1.5)} ${r1(y + h / 2)} ${r1(x + 1)} ${y}Z`;
const B = (x, y, w, h, f = 'pp', c = '') => FD(quad(x, y, w, h), f, c);

// ---------- chữ: ước bề rộng để chữ không bao giờ tràn khung (test/unit/sketch.test.js) ----------
export const wide = (t, z, ttl) => [...String(t)].reduce((n, c) => n + (/[mwMWƯƠ@]/.test(c) ? 0.72 : /[A-ZĐÀ-Ỹ]/.test(c) && c !== c.toLowerCase() ? 0.58 : /[iljtfr.,:;'!| ]/.test(c) ? 0.3 : 0.47), 0) * z * (ttl ? 1.13 : 1);
const lines = (t, w, z, ttl) => { const o = ['']; for (const x of String(t).split(' ')) { const n = o[o.length - 1] ? o[o.length - 1] + ' ' + x : x; if (o[o.length - 1] && wide(n, z, ttl) > w) o.push(x); else o[o.length - 1] = n; } return o; };
// chữ canh giữa quanh (x, y): thử cỡ to trước, nhỏ dần tới khi vừa số dòng
export function text(t, x, y, w, z, { max = 1, ttl = 0, c = '', min = 15 } = {}) {
  let L; for (; ; z--) { L = lines(t, w, z, ttl); if ((L.length <= max && L.every((l) => wide(l, z, ttl) <= w)) || z <= min) break; }
  if (L.length > max) L = [...L.slice(0, max - 1), L.slice(max - 1).join(' ')];
  const lh = z * 1.16, y0 = y - ((L.length - 1) * lh) / 2;
  return L.map((l, i) => { const over = wide(l, z, ttl) > w; return `<text class="f ${ttl ? 'ttl' : ''} ${c}" x="${x}" y="${r1(y0 + i * lh + z * 0.34)}" font-size="${z}"${over ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(l)}</text>`; }).join('');
}
const mark = (x, y, w, c, h = 40) => `<path class="d hl ${c}" style="stroke-width:${h}" d="M${r1(x - w / 2)} ${y + 2}Q${x} ${y - 5} ${r1(x + w / 2)} ${y + 2}"/>`;
// tiêu đề tô dạ quang: nền dài theo chữ
const head = (t, x, y, w, z, c) => { let k = z; while (wide(t, k, 1) > w && k > 16) k--; return mark(x, y, Math.min(w, wide(t, k, 1)) + 26, c, Math.round(k * 1.02)) + text(t, x, y, w, z, { ttl: 1 }); };

// ---------- kho hình 100 × 100 ----------
export const ICONS = {
  computer: B(8, 12, 84, 56, 'bl') + D('M42 68L38 84M58 68L62 84M26 85Q50 82 74 85M18 22H62'),
  laptop: B(18, 18, 64, 46, 'bl') + FD('M6 80L18 65H82L94 80Z', 'pp') + D('M42 74H58'),
  phone: FD('M32 6H68Q74 6 74 12V88Q74 94 68 94H32Q26 94 26 88V12Q26 6 32 6Z', 'pp') + B(32, 18, 36, 58, 'bl') + D('M45 85H55'),
  router: B(10, 56, 80, 26, 'gn') + D('M24 56L18 22M76 56L82 22M24 70h6M38 70h6M52 70h6') + D('M38 34Q50 24 62 34M44 44Q50 39 56 44', 'b'),
  cloud: FD('M22 74C2 73 1 46 22 45C20 20 47 13 58 30C73 14 98 25 92 47C106 50 101 75 82 74Z', 'bl', 'b'),
  web: B(6, 14, 88, 70, 'pp') + D('M6 32H94') + F(ring(16, 23, 3.5), 'rd') + F(ring(27, 23, 3.5), 'y') + F(ring(38, 23, 3.5), 'gn') + B(16, 42, 30, 28, 'bl') + D('M56 46H84M56 57H84M56 68H74'),
  mail: B(8, 22, 84, 56, 'pp') + D('M8 24L50 56L92 24M8 78L38 48M92 78L62 48'),
  chat: FD('M10 14H90Q95 14 95 20V60Q95 66 90 66H46L28 84V66H10Q5 66 5 60V20Q5 14 10 14Z', 'y') + D('M20 32H80M20 48H62'),
  file: FD('M22 6H62L80 24V94H22Z', 'pp') + D('M62 6V24H80M34 40H68M34 54H68M34 68H56'),
  folder: FD('M6 22H38L46 32H94V84H6Z', 'y') + D('M6 42H94'),
  trash: FD('M22 28H78L72 92H28Z', 'pp') + D('M14 28H86M38 28V16H62V28M40 42L42 80M50 42V80M60 42L58 80'),
  photo: B(8, 16, 84, 68, 'bl') + F(ring(70, 34, 8), 'y') + FD('M10 80L36 46L54 66L66 54L90 80Z', 'gn'),
  lock: FD('M20 46H80V90H20Z', 'y') + D('M32 46V30Q32 10 50 10Q68 10 68 30V46') + D(ring(50, 64, 6)) + D('M50 70V80'),
  key: FD(ring(28, 50, 18), 'y') + D('M46 50H92M78 50V66M90 50V62') + D(ring(28, 50, 6)),
  shield: FD('M50 6L88 20V48Q86 78 50 94Q14 78 12 48V20Z', 'gn', 'g') + D('M32 50L46 64L70 36', 'g'),
  virus: FD(ring(50, 50, 24), 'rd', 'r') + D('M50 26V8M50 74V92M26 50H8M74 50H92M33 33L20 20M67 33L80 20M33 67L20 80M67 67L80 80', 'r') + D('M40 46h2M58 46h2M40 60Q50 54 60 60', 'r'),
  thief: FD('M14 92Q16 62 50 62Q84 62 86 92Z', 'rd', 'r') + FD(ring(50, 36, 24), 'pp', 'r') + FD('M27 30H73V42H27Z', 'k') + D('M36 36h6M58 36h6', 'wht'),
  person: FD('M16 92Q18 62 50 62Q82 62 84 92Z', 'bl', 'b') + FD(ring(50, 36, 22), 'o') + D('M42 34h1M57 34h1M42 44Q50 51 58 44M29 28Q50 8 71 28'),
  group: FD('M4 86Q6 60 28 60Q50 60 52 86Z', 'gn') + FD(ring(28, 40, 15), 'o') + FD('M48 86Q50 60 72 60Q94 60 96 86Z', 'pk') + FD(ring(72, 40, 15), 'o'),
  shelf: D('M8 6Q10 50 8 96M92 6Q90 50 92 96') + D('M5 35H95M5 65H95M5 94H95') + B(14, 14, 20, 20, 'o') + B(38, 18, 16, 16, 'bl') + B(58, 10, 26, 24, 'gn') + B(14, 44, 28, 20, 'pk') + B(46, 48, 18, 16, 'y') + B(68, 42, 18, 22, 'o') + B(14, 74, 18, 19, 'y') + B(36, 70, 26, 23, 'bl') + B(66, 76, 20, 17, 'pk'),
  desk: B(3, 46, 94, 9, 'o') + D('M12 55V94M88 55V94') + B(60, 55, 24, 18, 'o') + D('M69 64H75') + B(14, 28, 24, 18, 'bl', 'b') + B(18, 16, 18, 12, 'y') + B(50, 22, 18, 24, 'pp') + D('M55 30H63M55 37H63', 'b'),
  book: FD('M50 20Q28 8 6 18V82Q28 72 50 84Z', 'y') + FD('M50 20Q72 8 94 18V82Q72 72 50 84Z', 'pp') + D('M16 34Q28 30 40 35M16 48Q28 44 40 49M60 35Q72 30 84 34M60 49Q72 44 84 48'),
  printer: B(24, 6, 52, 32, 'pp') + B(8, 36, 84, 34, 'bl') + B(24, 58, 52, 36, 'pp') + D('M34 70H66M34 81H58M78 46h4'),
  clay: FD('M12 72C2 46 24 26 44 36C62 18 98 34 90 66C86 88 24 90 12 72Z', 'o') + D('M34 52Q42 46 48 54M58 62Q68 58 74 66'),
  clock: FD(ring(50, 50, 42), 'pp') + D('M50 50V24M50 50L68 60M50 12V17M50 83V88M12 50H17M83 50H88'),
  search: FD(ring(42, 42, 30), 'bl', 'b') + D('M64 64L92 92', 'b') + D('M28 38Q32 26 44 25'),
  plug: B(28, 40, 44, 30, 'y') + D('M40 40V18M60 40V18M50 70Q50 88 72 88Q92 88 92 70'),
  money: B(6, 26, 88, 48, 'gn', 'g') + D(ring(50, 50, 14), 'g') + D('M16 38h6M78 62h6', 'g'),
  house: FD('M20 46V90H80V46Z', 'pp') + FD('M8 50L50 12L92 50Z', 'rd', 'r') + B(42, 60, 18, 30, 'o'),
  gear: FD('M44 6H56L59 19L69 23L80 16L88 24L81 35L85 45L97 47V57L85 60L81 69L88 80L80 88L69 81L59 85L56 97H44L41 85L31 81L20 88L12 80L19 69L15 60L3 57V47L15 45L19 35L12 24L20 16L31 23L41 19Z', 'bl') + FD(ring(50, 52, 15), 'pp'),
  ok: FD(ring(50, 50, 42), 'gn', 'g') + D('M28 52L44 68L74 34', 'g'),
  no: FD(ring(50, 50, 42), 'rd', 'r') + D('M34 34L66 66M66 34L34 66', 'r'),
};
// ảnh thật có sẵn trong app, đều cho phép dùng lại; ghi tác giả dưới bảng
export const PHOTOS = {
  ram: ['../pcbuild/tex/ram_ddr4.jpg', 1024 / 243, 'RAM: PantheraLeo1359531, CC BY 4.0'], hdd: ['../wiki/photos/hdd.jpg', 1000 / 871, 'HDD: Zzubnik, phạm vi công cộng'], ssd: ['../wiki/photos/ssd.jpg', 1000 / 562, 'SSD: 4300streetcar, CC BY 4.0'], usb: ['../wiki/photos/usb.jpg', 1000 / 752, 'USB: EU+Mexico, CC0'],
  switch: ['../wiki/photos/switch.jpg', 4 / 3, 'Tủ mạng: Dsimic, CC BY-SA 4.0'], server: ['../wiki/photos/racks.jpg', 1.5, 'Phòng máy chủ: Carl Lender, CC BY 2.0'],
};
const icon = (n, cx, cy, s) => `<g transform="translate(${r1(cx - s / 2)} ${r1(cy - s / 2)}) scale(${r1(s) / 100})" style="--w:${r1(320 / s)}">${ICONS[n] || ICONS.file}</g>`;
// hình của một ô: ảnh thầy cô dán → ảnh có sẵn → hình vẽ
function pic(o, cx, cy, w, h, tilt, base, root) {
  const P = PHOTOS[o.ic], href = o.im ? (base || '') + o.im.f : P ? root + P[0] : '';
  if (!href) return icon(o.ic, cx, cy, Math.min(w, h));
  let iw = w - 16, ih = h - 16; const k = o.im ? 0 : P[1]; if (k) { ih = Math.min(ih, iw / k); iw = ih * k; }
  const x = r1(cx - iw / 2), y = r1(cy - ih / 2); iw = r1(iw); ih = r1(ih);
  return `<g class="f" transform="rotate(${tilt} ${cx} ${cy})"><rect class="ph" x="${r1(x - 8)}" y="${r1(y - 8)}" width="${r1(iw + 16)}" height="${r1(ih + 16)}" rx="7"/><image href="${esc(href)}" x="${x}" y="${y}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid ${o.im ? 'meet' : 'slice'}"/></g>`;
}
const FILL = ['y', 'bl', 'pk', 'gn', 'o', 'y'], TONE = ['y2', 'c', 'pk2', 'gn2', 'o2'];
const sticky = (t, cx, cy, w, h, f = 'y') => B(r1(cx - w / 2), r1(cy - h / 2), w, h, f) + text(t, cx, cy, w - 26, 29, { max: 2 });
const arrow = (x1, y1, x2, y2, c = 'b', bend = 0) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + bend, a = Math.atan2(y2 - my, x2 - mx), p = (t) => `${r1(x2 - 17 * Math.cos(a + t))} ${r1(y2 - 17 * Math.sin(a + t))}`; return D(`M${r1(x1)} ${r1(y1)}Q${r1(mx)} ${r1(my)} ${r1(x2)} ${r1(y2)}`, c + ' w') + D(`M${p(0.5)}L${r1(x2)} ${r1(y2)}L${p(-0.5)}`, c + ' w'); };
const burst = (cx, cy, R) => { const p = []; for (let i = 0; i < 20; i++) { const a = (i * Math.PI) / 10 - Math.PI / 2, k = i % 2 ? R * 0.74 : R; p.push(`${r1(cx + k * 1.22 * Math.cos(a))} ${r1(cy + k * Math.sin(a))}`); } return FD('M' + p.join('L') + 'Z', 'y'); };

const KIND = {
  compare(bd, o) {
    const side = (s, cx, tone, tilt) => { const x = bd[s]; return head(`${x.name} = ${x.as}`, cx, 132, 300, 33, tone) + pic(x, cx, 258, 268, 190, tilt, o.base, o.root) + icon(x.pic, cx, 480, 210) + text(x.note, cx, 645, 316, 27, { max: 2 }); };
    return [
      head(bd.ttl, 500, 48, 900, 48, 'c') + side('A', 178, 'y2', -3), side('B', 822, 'pk2', 2),
      text(bd.ev, 500, 216, 290, 31, { max: 3, c: 'tr' }) + arrow(664, 372, 336, 372, 'r', -92) + arrow(336, 478, 664, 478, 'r', 88),
      burst(500, 425, 78) + text(bd.res, 500, 425, 128, 31, { ttl: 1, max: 2 }),
      sticky(bd.ask, 500, 618, 270, 88) + arrow(358, 620, 344, 620, 'g') + arrow(642, 620, 656, 620, 'g'),
    ];
  },
  path(bd, o) {
    const n = bd.stops.length, gap = 1000 / n, at = (i) => gap * (i + 0.5), w = Math.min(190, gap - 44), y = 208;
    const stop = (i) => pic(bd.stops[i], at(i), y, w, 150, i % 2 ? 2 : -2, o.base, o.root) + head(bd.stops[i].name, at(i), 318, gap - 26, 26, TONE[i % 5]);
    const mid = []; for (let i = 0; i < n; i++) { if (i && i < n - 1) mid.push(stop(i)); if (i) mid.push(arrow(at(i - 1) + w / 2 + 8, y, at(i) - w / 2 - 10, y)); }
    const m = bd.asks.length, cols = m === 2 || m === 4 ? 2 : 3, cw = cols === 2 ? 440 : 306, half = Math.ceil(m / 2);
    const card = (a, k) => { const row = Math.floor(k / cols), inRow = Math.min(cols, m - row * cols), cx = 500 + ((k % cols) - (inRow - 1) / 2) * (cw + 16), cy = (m <= cols ? 456 : 412) + row * 114; return B(r1(cx - cw / 2), cy - 50, cw, 100, FILL[a.at % 5]) + text(a.t, cx, cy - 25, cw - 24, 26, { ttl: 1 }) + text(a.a, cx, cy + 19, cw - 24, 24, { max: 2 }); };
    const C = bd.asks.map(card);
    return [head(bd.ttl, 500, 48, 900, 48, 'c') + stop(0) + stop(n - 1), mid.join(''), C.slice(0, half).join(''), C.slice(half).join(''), head(bd.tip, 270, 636, 400, 34, 'c') + arrow(90, 676, 450, 676, 'g', 6) + sticky(bd.ask, 735, 640, 430, 82)];
  },
  cause(bd, o) {
    const n = bd.nodes.length, gap = 1000 / n, w = gap - 52, at = (i) => gap * (i + 0.5);
    const node = (x, i) => (i ? arrow(at(i - 1) + w / 2 + 6, 300, at(i) - w / 2 - 8, 300, x.bad ? 'r' : 'b') : '') + B(r1(at(i) - w / 2), 110, r1(w), 400, x.bad ? 'rd' : 'pp', x.bad ? 'r' : '') + pic(x, at(i), 215, Math.min(w - 30, 230), 165, i % 2 ? 2 : -2, o.base, o.root) + head(x.name, at(i), 340, w - 30, 29, x.bad ? 'r2' : TONE[i % 5]) + text(x.note, at(i), 430, w - 26, 27, { max: 4 });
    const S = bd.nodes.map(node); S[0] = head(bd.ttl, 500, 48, 900, 48, 'c') + S[0];
    return [...S, sticky(bd.ask, 500, 604, 520, 94)];
  },
};
// bảng đã norm → [{ cap, svg }]. base: thư mục ảnh của đề; root: thư mục src/ic3/ tính từ trang đang mở
export function steps(bd, { base = '', root = '' } = {}) { return KIND[bd.k](bd, { base, root }).map((svg, i) => ({ cap: bd.caps[i], svg })); }
export const credits = (bd) => { const L = [...(bd.stops || bd.nodes || [bd.A, bd.B])].filter((x) => !x.im && PHOTOS[x.ic]).map((x) => PHOTOS[x.ic][2]); return L.length ? 'Ảnh: ' + [...new Set(L)].join(' · ') + ' (Wikimedia Commons)' : ''; };
