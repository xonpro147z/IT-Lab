import { LIGHT2 } from './light2.js';
import { water2 } from './sea2.js';
import { MODEL_RIDES, MODEL_LIST, MODEL_SPEED, RIDE_ALIAS, modelRide, rideReady, ensureRide } from './rides3.js';
export { setRideEnv, setRideDay } from './rides2.js';
// IT Island – nhân vật dạng khối (kiểu đồ chơi lắp ghép): tóc, mặt, áo, quần, giày, mũ, phụ kiện, đồ sau lưng (cánh…),
// vòng hiệu ứng dưới chân và xe (xe đạp, ván trượt, xe hơi…).
import * as THREE from 'three';
import { SHOP, GIFT } from './eco-data.js';
import { soft, limb, hairGeo, sharedHair, featherWing, capeGeo, drawFace, BLINKS } from './figure.js';
import { env, dropEnv } from './rides2.js';
import { SMALL_RIDES } from './smallrides.js';
import { dressRide, farRide, farReady, driveRide } from './ridefx.js';
import { MASCOTS, buildMascot, mascotGeos, shirtGeo } from './mascot.js';
import { dressMascot } from './mascot-do.js';
import { plainKey, bakedMat, mergeColored } from './perf.js';
import { heroReady, heroJoints, buildHero, heroMotion, heroShoe } from './hero.js';

// ---------- danh mục đồ ----------
// Phần tử thứ 3 của mỗi món là điều kiện mở khoá: số = cấp IC3 (lấy từ XP ôn luyện),
// 'h5' = thu hoạch rau 5 lần ở Nông trại, 'f5' = cho thú ăn 5 lần.
// đồ chỉ có ở Cửa hàng ('$') hoặc thầy cô tặng ('!'): khai báo ở eco-data.js
const own = (c) => [...Object.entries(SHOP[c] || {}).map(([id, x]) => [id, x[1], '$']), ...Object.entries(GIFT[c] || {}).map(([id, n]) => [id, n, '!'])];
export const CATALOG = {
  animal: { label: 'Nhân vật', items: [['none', 'Bạn học sinh'], ...Object.entries(MASCOTS).map(([id, m]) => [id, m.n])] },
  wear: { label: 'Áo của thú bông', items: [['off', 'Không mặc'], ['on', 'Mặc áo (chọn ở mục Áo)']] },
  legw: { label: 'Quần của thú bông', items: [['off', 'Không mặc quần'], ['on', 'Mặc quần (chọn ở mục Quần)']] },
  feet: { label: 'Giày của thú bông', items: [['off', 'Chân trần'], ['on', 'Đi giày (chọn ở mục Giày)']] },
  skin: { label: 'Màu da', colors: ['#ffe0c2', '#f6c9a0', '#e8b07f', '#c98d5c', '#9a6440', '#6b4128'] },
  hair: { label: 'Kiểu tóc', items: [['none', 'Trọc'], ['short', 'Ngắn'], ['spiky', 'Dựng'], ['side', 'Mái lệch'], ['bob', 'Bob'], ['long', 'Dài'], ['pony', 'Đuôi ngựa'], ['buns', 'Búi đôi'], ['curly', 'Xoăn'], ['twintail', 'Hai bím'], ['braid', 'Tóc tết'], ['afro', 'Xù bông', 2], ['undercut', 'Undercut', 2], ['mohawk', 'Mohican', 3], ['pixie', 'Tóc tém', 3], ['buzz', 'Đầu đinh', 4], ['quiff', 'Tóc vuốt ngược', 6], ['wavy', 'Tóc dài gợn sóng', 7], ['hime', 'Tóc mái ngố', 9], ['highpony', 'Đuôi ngựa cao', 11], ['sidepony', 'Đuôi ngựa lệch', 14], ['manbun', 'Búi tóc nam', 16], ['longbraids', 'Hai bím dài', 19], ['spacebuns', 'Búi cao xinh xắn', 22], ['rocker', 'Tóc rock', 25]] },
  hairColor: { label: 'Màu tóc', colors: ['#1b1b1f', '#4a2f1f', '#8a5a2b', '#e8c46a', '#c0392b', '#ff7eb6', '#4f7cff', '#8e5cf7', '#2fbf71', '#f2f2f2', '#ff9a3c', '#40e0d0'] },
  face: { label: 'Khuôn mặt', items: [['smile', 'Cười'], ['grin', 'Cười tươi'], ['wink', 'Nháy mắt'], ['cool', 'Ngầu'], ['wow', 'Ngạc nhiên'], ['cat', 'Mèo con'], ['focus', 'Quyết tâm'], ['sleepy', 'Buồn ngủ'], ['tongue', 'Lè lưỡi'], ['star', 'Mắt sao', 2], ['heart', 'Mắt tim', 3], ['robot', 'Rô-bốt', 5]] },
  top: { label: 'Áo', items: [['tee', 'Áo thun'], ['uniform', 'Đồng phục'], ['polo', 'Áo polo'], ['hoodie', 'Áo hoodie'], ['jacket', 'Áo khoác'], ['jersey', 'Áo thể thao'], ['sweater', 'Áo len'], ['dress', 'Váy liền'], ['raincoat', 'Áo mưa'], ['overalls', 'Yếm nông dân', 'h5'], ['aodai', 'Áo dài', 2], ['chef', 'Đầu bếp', 2], ['doctor', 'Bác sĩ', 3], ['ninja', 'Ninja', 3], ['suit', 'Vest', 4], ['hero', 'Siêu anh hùng', 4], ['pirate', 'Cướp biển', 5], ['astro', 'Phi hành gia', 6], ['tank', 'Áo ba lỗ', 3], ['shirt', 'Sơ mi cà vạt', 7], ['blouse', 'Áo blouse thắt nơ', 8], ['tracksuit', 'Bộ thể thao sọc', 10], ['cardigan', 'Áo cardigan', 12], ['vest', 'Áo gi-lê', 15], ['yukata', 'Áo yukata', 18], ['princess', 'Váy công chúa', 21], ['tuxedo', 'Vest dạ hội', 26], ['knight', 'Giáp hiệp sĩ', 33], ['flannel', 'Sơ mi caro', 5], ['sailor', 'Đồng phục thuỷ thủ', 6], ['hawaii', 'Áo hoa Hawaii', 8], ['varsity', 'Áo khoác bóng chày', 9], ['puffer', 'Áo phao mùa đông', 11], ['cheongsam', 'Áo sườn xám', 14], ['gown', 'Đầm dạ hội', 24], ...own('top')] },
  topColor: { label: 'Màu áo', colors: ['#ffffff', '#1d1d1f', '#e53935', '#ff9800', '#ffd400', '#43a047', '#1e88e5', '#3949ab', '#8e24aa', '#ec407a', '#00acc1', '#795548', '#b2ff59', '#ffab91'] },
  print: { label: 'Hình in', items: [['none', 'Trơn'], ['ic3', 'Chữ IC3'], ['star', 'Ngôi sao'], ['heart', 'Trái tim'], ['bolt', 'Tia chớp'], ['stripe', 'Kẻ sọc'], ['pixel', 'Pixel'], ['flower', 'Bông hoa'], ['smile', 'Mặt cười'], ['wifi', 'Wi-Fi'], ['game', 'Tay cầm game'], ['cat', 'Mèo', 2], ['rocket', 'Tên lửa', 2], ['code', '</>', 3], ['owlt', 'Trà Sữa Cú'], ['turtleship', 'Rùa Giao Hàng'], ['robopizza', 'Pizza Robot'], ['dragonfc', 'Rồng Vàng FC'], ['byte', 'Tiệm Bánh Byte'], ['num7', 'Số 7'], ['num10', 'Số 10'], ['chick', 'Gà con', 'f5'], ['oword', 'Logo Word', 'boff-word-2'], ['oexcel', 'Logo Excel', 'boff-excel-2'], ['oppt', 'Logo PowerPoint', 'boff-ppt-2'], ['omos', 'Huy chương MOS', 'boff-gold'], ...own('print')] },
  bottom: { label: 'Quần / váy', items: [['pants', 'Quần dài'], ['shorts', 'Quần short'], ['skirt', 'Váy'], ['jeans', 'Quần jean'], ['cargo', 'Quần túi hộp'], ['tutu', 'Váy xoè', 2], ['pleated', 'Váy xếp ly', 4], ['joggers', 'Quần jogger', 6], ['longskirt', 'Chân váy dài', 13], ['mini', 'Váy chữ A', 3], ['checkskirt', 'Váy caro', 7], ['flare', 'Quần ống loe', 9], ...own('bottom')] },
  bottomColor: { label: 'Màu quần', colors: ['#1d1d1f', '#3c4a6b', '#2f5fb3', '#6d4c41', '#9e9e9e', '#ffffff', '#c62828', '#2e7d32', '#ec407a', '#f5deb3', '#7e57c2', '#ffcc80'] },
  shoes: { label: 'Giày', items: [['sneaker', 'Giày thể thao'], ['boot', 'Bốt'], ['sandal', 'Dép'], ['rain', 'Ủng đi mưa'], ['roller', 'Giày patin', 2], ['mary', 'Giày búp bê', 5], ['hightop', 'Giày cổ cao', 11], ['loafer', 'Giày lười', 17], ['glass', 'Giày pha lê', 30], ['slipper', 'Dép lê', 2], ['cleats', 'Giày đá bóng', 8], ['heels', 'Giày cao gót', 10], ...own('shoes')] },
  shoeColor: { label: 'Màu giày', colors: ['#ffffff', '#1d1d1f', '#e53935', '#1e88e5', '#ffd400', '#43a047', '#ff7eb6', '#8e24aa'] },
  hat: { label: 'Mũ', items: [['none', 'Không'], ['cap', 'Mũ lưỡi trai'], ['beanie', 'Mũ len'], ['nonla', 'Nón lá'], ['helmet', 'Mũ bảo hiểm'], ['phones', 'Tai nghe'], ['bunny', 'Tai thỏ'], ['cat', 'Tai mèo'], ['flower', 'Kẹp hoa'], ['party', 'Mũ sinh nhật'], ['santa', 'Mũ Noel'], ['straw', 'Mũ rơm', 'h3'], ['chefhat', 'Mũ đầu bếp', 2], ['wizard', 'Mũ phù thuỷ', 3], ['dino', 'Mũ khủng long', 3], ['grad', 'Mũ tốt nghiệp', 4], ['crown', 'Vương miện', 5], ['starcrown', '✦ Vương miện Tinh tú', 35], ['pirate', 'Mũ cướp biển', 5], ['viking', 'Mũ Viking', 6], ['headband', 'Băng đô', 3], ['bow', 'Nơ to', 5], ['beret', 'Mũ nồi', 8], ['sunhat', 'Mũ rộng vành', 10], ['cowboy', 'Mũ cao bồi', 13], ['tiara', 'Vương miện công chúa', 20], ['royal', 'Vương miện hoàng gia', 36], ['bucket', 'Mũ tai bèo', 3], ['bandana', 'Khăn bandana', 4], ['antlers', 'Sừng tuần lộc', 6], ['fox', 'Tai cáo', 9], ['catheadset', 'Tai nghe tai mèo', 12], ...own('hat')] },
  hatColor: { label: 'Màu mũ', colors: ['#e53935', '#1e88e5', '#ffd400', '#43a047', '#1d1d1f', '#ffffff', '#8e24aa', '#ff9800', '#ff7eb6', '#00acc1'] },
  acc: { label: 'Phụ kiện', items: [['none', 'Không'], ['glasses', 'Kính cận'], ['shades', 'Kính râm'], ['aviator', 'Kính phi công'], ['scarf', 'Khăn choàng'], ['bowtie', 'Nơ cổ'], ['necklace', 'Vòng cổ'], ['mask', 'Khẩu trang'], ['mustache', 'Ria mép'], ['heartglass', 'Kính trái tim', 2], ['starglass', 'Kính ngôi sao', 3], ['medal', 'Huy chương', 5], ['halo', 'Vầng sáng', 6], ['blush', 'Má hồng', 4], ['earring', 'Bông tai', 6], ['pearl', 'Vòng ngọc trai', 12], ['goggles', 'Kính bơi', 15], ['monocle', 'Kính một tròng', 23], ['freckles', 'Tàn nhang', 2], ['bandaid', 'Băng cá nhân', 3], ['vr', 'Kính thực tế ảo', 20], ...own('acc')] },
  back: { label: 'Sau lưng', items: [['none', 'Không'], ['bag', 'Ba lô'], ['basket', 'Gùi rau', 'h12'], ['guitar', 'Đàn guitar', 2], ['cape', 'Áo choàng', 2], ['butterfly', 'Cánh bướm', 2], ['fairy', 'Cánh tiên', 3], ['angel', 'Cánh thiên thần', 4], ['bat', 'Cánh dơi', 4], ['jetpack', 'Ba lô phản lực', 5], ['dragon', 'Cánh rồng', 6], ['rainbow', 'Cánh cầu vồng', 8], ['bee', 'Cánh ong', 3], ['teddy', 'Gấu bông đeo lưng', 4], ['shell', 'Mai rùa', 5], ['leaf', 'Cánh lá', 7], ['sword', 'Kiếm sau lưng', 9], ['swan', 'Cánh thiên nga', 10], ['phoenix', 'Cánh phượng hoàng', 12], ['crystal', 'Cánh pha lê', 15], ['mecha', 'Cánh máy', 18], ['neon', 'Cánh neon', 22], ['starwing', 'Cánh dải ngân hà', 28], ['seraph', '✦ Cánh Thần Hoàng Kim', 32], ['aurora', '✦ Cánh Cực Quang', 36], ['cosmos', '✦ Cánh Vũ Trụ', 40], ...own('back')] },
  backColor: { label: 'Màu cánh / áo choàng', colors: ['#ffffff', '#ff7eb6', '#8ecbff', '#b388ff', '#ffd54f', '#e53935', '#43a047', '#1d1d1f'] },
  aura: { label: 'Vòng hiệu ứng dưới chân', items: [['none', 'Không'], ['glow', 'Vòng sáng'], ['sparkle', 'Lấp lánh'], ['hearts', 'Trái tim', 2], ['leaves', 'Lá xanh', 2], ['bubbles', 'Bong bóng', 3], ['stars', 'Ngôi sao', 3], ['ice', 'Băng tuyết', 4], ['fire', 'Lửa', 5], ['electric', 'Tia điện', 6], ['rainbow', 'Cầu vồng', 7], ['galaxy', 'Thiên hà', 9], ['divine', '✦ Hào quang Thần thánh', 38], ...own('aura')] },
  auraColor: { label: 'Màu vòng sáng', colors: ['#ffe066', '#7cf7ff', '#ff7eb6', '#b388ff', '#69f0ae', '#ffffff'] },
  hand: { label: 'Cầm trên tay', items: [['none', 'Không'], ['book', 'Sách giáo khoa'], ['pencil', 'Bút chì'], ['ruler', 'Thước kẻ'], ['flag', 'Cờ đỏ sao vàng'], ['balloon', 'Bóng bay'], ['icecream', 'Kem ốc quế', 2], ['magnifier', 'Kính lúp', 3], ['tablet', 'Máy tính bảng', 4], ['racket', 'Vợt cầu lông', 4], ['mic', 'Micro', 5], ['laptop', 'Laptop', 6], ['torch', 'Ngọn đuốc', 7], ['wand', 'Đũa phép', 8], ['trophy', 'Cúp vàng', 10], ['umbrella', 'Ô dù', 9], ['bouquet', 'Bó hoa', 12], ['brush', 'Cọ vẽ', 14], ['gamepad', 'Tay cầm game', 16], ['globe', 'Quả địa cầu', 24], ['saber', 'Kiếm ánh sáng', 31], ['bubbletea', 'Trà sữa', 3], ['sparkler', 'Que pháo hoa', 6], ['camera', 'Máy ảnh', 7], ['skate', 'Ván trượt', 11], ['rod', 'Cần câu', 13], ['robot', 'Robot mini', 25], ['starstaff', '✦ Gậy Sao Băng', 34], ...own('hand')] },
  badge: { label: 'Bảng tên trên áo', items: [['on', 'Hiện bảng tên'], ['off', 'Ẩn bảng tên']] },
  walk: { label: 'Dáng đi', items: [['none', 'Tự nhiên'], ['tungtang', 'Tung tăng'], ...own('walk')] },
  bubble: { label: 'Bong bóng chat', items: [['none', 'Mặc định'], ...own('bubble')] },
  bframe: { label: 'Khung chat', items: [['none', 'Không khung'], ...own('bframe')] },
  dice: { label: 'Xúc xắc', items: [['none', 'Cổ điển'], ...own('dice')] },
  frame: { label: 'Khung hồ sơ', items: [['none', 'Không khung'], ...own('frame')] },
  ride: { label: 'Xe (bấm V để lên/xuống xe)', items: [['none', 'Không'], ['skate', 'Ván trượt'], ['bike', 'Xe đạp'], ['scooter', 'Xe trượt scooter', 2], ...MODEL_LIST, ['cloud', 'Mây bay', 6], ['ufo', 'Đĩa bay', 8]] },
  rideColor: { label: 'Màu xe', colors: ['#e53935', '#1e88e5', '#ffd400', '#43a047', '#ff7eb6', '#1d1d1f', '#ffffff', '#ff9800', '#8e24aa'] },
};
export const DEFAULT = { animal: 'none', wear: 'off', legw: 'off', feet: 'off', walk: 'none', bubble: 'none', bframe: 'none', dice: 'none', skin: '#f6c9a0', hair: 'short', hairColor: '#1b1b1f', face: 'smile', top: 'uniform', topColor: '#ffffff', print: 'none', bottom: 'pants', bottomColor: '#3c4a6b', shoes: 'sneaker', shoeColor: '#ffffff', hat: 'none', hatColor: '#e53935', acc: 'none', back: 'none', backColor: '#ffffff', aura: 'none', auraColor: '#ffe066', ride: 'none', rideColor: '#e53935', hand: 'none', badge: 'on', frame: 'none' };
export const RIDE_SPEED = { skate: 10.5, bike: 12, scooter: 12, cloud: 13, ufo: 15, ...MODEL_SPEED };

export function itemNeed(cat, id) {
  const it = (CATALOG[cat].items || []).find((x) => x[0] === id); const n = it && it[2];
  if (!n) return null; if (typeof n === 'number') return { lv: n };
  if (n === '$' || n === '!') return { own: n };
  if (n[0] === 'b') return { b: n.slice(1) }; // huy hiệu Office (lộ trình Đồng/Bạc/Vàng)
  return n[0] === 'h' ? { h: +n.slice(1) } : { f: +n.slice(1) };
}
export function itemLv(cat, id) { const n = itemNeed(cat, id); return n && n.lv ? n.lv : 1; }
// st = { lv, h (số lần thu hoạch), f (số lần cho thú ăn), inv (đồ đã mua hoặc được tặng) }. Đủ một trong hai: điều kiện cũ, hoặc đã sở hữu
export function unlocked(cat, id, st) { const n = itemNeed(cat, id); if (!n) return true; if (st.inv && st.inv.has(cat + ':' + id)) return true; if (n.own) return false; if (n.lv) return (st.lv || 1) >= n.lv; if (n.b) return !!(st.badges && st.badges[n.b]); if (n.h) return (st.h || 0) >= n.h; return (st.f || 0) >= n.f; }
const BADGE_TXT = { 'off-word-2': 'Huy hiệu Bạc Word', 'off-excel-2': 'Huy hiệu Bạc Excel', 'off-ppt-2': 'Huy hiệu Bạc PowerPoint', 'off-gold': 'Huy hiệu Vàng Office' };
export const needText = (n) => (n.own ? (n.own === '$' ? 'Có ở Cửa hàng' : 'Thầy cô tặng') : n.b ? BADGE_TXT[n.b] || 'Huy hiệu Office' : n.lv ? `Cấp ${n.lv}` : n.h ? `Thu hoạch ${n.h} lần` : `Cho thú ăn ${n.f} lần`);
export function randomLook() {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const o = {};
  for (const [k, c] of Object.entries(CATALOG)) o[k] = c.colors ? pick(c.colors) : pick(c.items.filter((x) => !x[2]))[0];
  o.ride = 'none'; o.badge = 'on'; o.walk = o.bubble = o.bframe = o.dice = 'none'; if (Math.random() < 0.6) o.hand = 'none';
  return o;
}
export function sanitize(look) {
  const o = { ...DEFAULT };
  if (look && typeof look === 'object') {
    // bản cũ để ba lô / áo choàng / cánh ở mục "Phụ kiện"
    if (['bag', 'cape', 'wings'].includes(look.acc) && !look.back) look = { ...look, back: look.acc === 'wings' ? 'angel' : look.acc, acc: 'none' };
    if (RIDE_ALIAS[look.ride]) look = { ...look, ride: RIDE_ALIAS[look.ride] };
    for (const [k, c] of Object.entries(CATALOG)) { const v = look[k]; if (c.colors ? c.colors.includes(v) : c.items.some((x) => x[0] === v)) o[k] = v; }
  }
  return o;
}

// ---------- vật liệu & hình khối ----------
const MATS = new Map();
// viền sáng nhẹ quanh người (ánh trời hắt vào mép): tách nhân vật khỏi nền, theo độ sáng thật của cảnh nên ban đêm không tự phát sáng
const RIM = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0) * reflectedLight.indirectDiffuse * 1.3 + reflectedLight.indirectDiffuse * diffuseColor.r * vec3(0.05, 0.02, 0.0);\n' + (LIGHT2 ? '#ifdef USE_FOG\noutgoingLight += diffuseColor.rgb * uL2[5].w * uL2[3].a * (0.3 + 0.7 * saturate(dot(normalize(vViewPosition), normal)));\n#endif\n' : '') + '#include <opaque_fragment>'); };
const rim = (m) => { if (!globalThis.THL_LOW) { m.onBeforeCompile = RIM; m.customProgramCacheKey = () => 'rim'; } return m; };
function mat(color, opt = {}) {
  const key = color + JSON.stringify(opt);
  if (!MATS.has(key)) { const m = rim(new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...opt })); if (opt.metalness >= 0.3) env(m, 0.8); if (Object.keys(opt).every((k) => k === 'roughness' || k === 'flatShading')) m.userData.plain = 'av'; MATS.set(key, m); }
  return MATS.get(key);
}
const GEO = new Map();
const geo = (k, make) => { if (!GEO.has(k)) GEO.set(k, make()); return GEO.get(k); };
function boxGeo(w, h, d) { return geo(w + ',' + h + ',' + d, () => soft(w, h, d, Math.min(w, h, d) < 0.12 ? 6 : 4.2, Math.max(w, h, d) < 0.2 ? 4 : undefined)); }
function box(w, h, d, m, x = 0, y = 0, z = 0, parent) {
  const g = new THREE.Mesh(boxGeo(w, h, d), m); g.position.set(x, y, z); g.castShadow = true; if (parent) parent.add(g); return g;
}
function part(geo, m, x, y, z, parent) { const g = new THREE.Mesh(geo, m); g.position.set(x, y, z); g.castShadow = true; parent.add(g); return g; }
const darker = (hex, k = 0.75) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
const lighter = (hex, k = 0.4) => { const c = new THREE.Color(hex); c.lerp(new THREE.Color('#ffffff'), k); return '#' + c.getHexString(); };
const canvasTex = (c, near = true) => { const t = new THREE.CanvasTexture(c); if (near) t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------- vẽ mặt và hình in bằng canvas ----------
const faceTex = (face, skin, shut) => cachedTex('face:' + face + skin + !!shut, (g) => drawFace(g, face, skin, shut), globalThis.THL_LOW ? 256 : 512);
function shirtTex(L) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(8, 8);
  const base = topBaseColor(L);
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  const ink = new THREE.Color(base).getHSL({}).l > 0.6 ? '#1d1d1f' : '#ffffff';
  const T = L.top;
  if (T === 'uniform') { g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(18, 0); g.lineTo(32, 16); g.lineTo(46, 0); g.lineTo(40, 0); g.lineTo(32, 9); g.lineTo(24, 0); g.fill(); g.beginPath(); g.moveTo(30, 14); g.lineTo(26, 34); g.lineTo(32, 30); g.lineTo(38, 34); g.lineTo(34, 14); g.fill(); g.fillStyle = '#ddd'; for (let y = 22; y < 60; y += 10) g.fillRect(31, y, 2, 2); }
  if (T === 'polo') { g.fillStyle = darker(base, 0.8); g.fillRect(22, 0, 20, 5); g.fillStyle = ink; g.fillRect(31, 6, 2, 2); g.fillRect(31, 12, 2, 2); }
  if (T === 'jacket') { g.fillStyle = '#f4f4f4'; g.fillRect(24, 0, 16, 64); g.fillStyle = darker(base, 0.8); g.fillRect(22, 0, 3, 64); g.fillRect(39, 0, 3, 64); }
  if (T === 'hoodie') { g.fillStyle = darker(base, 0.8); g.fillRect(16, 40, 32, 14); g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(28, 0); g.lineTo(27, 16); g.moveTo(36, 0); g.lineTo(37, 16); g.stroke(); }
  if (T === 'jersey') { g.fillStyle = ink; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('10', 32, 48); g.fillRect(0, 0, 64, 4); }
  if (T === 'sweater') { g.fillStyle = lighter(base, 0.5); for (let x = 0; x < 64; x += 8) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 4, 10); g.lineTo(x + 8, 16); g.lineTo(x + 4, 22); g.fill(); } g.fillStyle = darker(base, 0.8); g.fillRect(0, 56, 64, 8); }
  if (T === 'dress') { g.fillStyle = darker(base, 0.85); g.fillRect(0, 50, 64, 6); g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(8 + i * 10, 28 + (i % 2) * 10, 2.4, 0, 7); g.fill(); } }
  if (T === 'raincoat') { g.fillStyle = darker(base, 0.8); g.fillRect(30, 0, 4, 64); g.fillStyle = '#ffffff'; for (let y = 10; y < 60; y += 12) { g.beginPath(); g.arc(26, y, 2, 0, 7); g.arc(38, y, 2, 0, 7); g.fill(); } }
  if (T === 'overalls') { const d = L.bottomColor; g.fillStyle = d; g.fillRect(14, 22, 36, 42); g.fillRect(14, 0, 6, 24); g.fillRect(44, 0, 6, 24); g.fillStyle = '#ffd400'; g.beginPath(); g.arc(17, 24, 2.4, 0, 7); g.arc(47, 24, 2.4, 0, 7); g.fill(); g.fillStyle = darker(d, 0.8); g.fillRect(24, 34, 16, 10); }
  if (T === 'chef') { g.fillStyle = '#9e9e9e'; for (let y = 14; y < 60; y += 12) { g.beginPath(); g.arc(24, y, 2, 0, 7); g.arc(40, y, 2, 0, 7); g.fill(); } g.fillStyle = '#e53935'; g.fillRect(20, 0, 24, 6); }
  if (T === 'doctor') { g.fillStyle = L.topColor === '#ffffff' ? '#8ecbff' : L.topColor; g.beginPath(); g.moveTo(24, 0); g.lineTo(32, 26); g.lineTo(40, 0); g.fill(); g.strokeStyle = '#37474f'; g.lineWidth = 2; g.beginPath(); g.moveTo(22, 2); g.quadraticCurveTo(18, 30, 30, 34); g.stroke(); g.fillStyle = '#90a4ae'; g.beginPath(); g.arc(31, 35, 3, 0, 7); g.fill(); g.fillStyle = '#e53935'; g.fillRect(42, 30, 8, 3); g.fillRect(44.5, 27.5, 3, 8); }
  if (T === 'ninja') { g.fillStyle = L.topColor === '#1d1d1f' ? '#e53935' : L.topColor; g.fillRect(0, 44, 64, 7); g.fillStyle = '#37474f'; g.beginPath(); g.moveTo(20, 0); g.lineTo(32, 18); g.lineTo(44, 0); g.fill(); }
  if (T === 'hero') { g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(32, 12); g.lineTo(48, 22); g.lineTo(32, 42); g.lineTo(16, 22); g.closePath(); g.fill(); g.fillStyle = base; g.beginPath(); g.moveTo(35, 18); g.lineTo(27, 28); g.lineTo(32, 28); g.lineTo(29, 37); g.lineTo(38, 25); g.lineTo(33, 25); g.fill(); g.fillStyle = '#ffd400'; g.fillRect(0, 56, 64, 6); }
  if (T === 'pirate') { g.fillStyle = '#5d4037'; g.fillRect(0, 0, 18, 64); g.fillRect(46, 0, 18, 64); g.fillStyle = '#e53935'; g.fillRect(0, 46, 64, 8); g.fillStyle = '#ffd400'; g.fillRect(28, 46, 8, 8); }
  if (T === 'aodai') { g.fillStyle = darker(base, 0.85); g.beginPath(); g.moveTo(26, 0); g.lineTo(32, 8); g.lineTo(38, 0); g.fill(); g.fillStyle = '#ffd400'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(20 + i * 6, 30 + (i % 2) * 8, 2.4, 0, 7); g.fill(); } }
  if (T === 'suit') { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(22, 0); g.lineTo(32, 30); g.lineTo(42, 0); g.fill(); g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(30, 6); g.lineTo(34, 6); g.lineTo(35, 26); g.lineTo(32, 30); g.lineTo(29, 26); g.fill(); }
  if (T === 'astro') { g.fillStyle = '#1e88e5'; g.fillRect(18, 20, 28, 18); g.fillStyle = '#e53935'; g.fillRect(22, 24, 6, 4); g.fillStyle = '#ffd400'; g.fillRect(30, 24, 6, 4); g.fillStyle = '#43a047'; g.fillRect(38, 24, 4, 4); g.fillStyle = '#90a4ae'; g.fillRect(0, 50, 64, 4); }
  if (T === 'flannel') { g.fillStyle = darker(base, 0.55); g.globalAlpha = 0.55; for (let i = 4; i < 64; i += 16) { g.fillRect(i, 0, 6, 64); g.fillRect(0, i, 64, 6); } g.globalAlpha = 0.8; g.fillStyle = '#ffffff'; for (let i = 14; i < 64; i += 16) { g.fillRect(i, 0, 0.8, 64); g.fillRect(0, i, 64, 0.8); } g.globalAlpha = 1; }
  if (T === 'hawaii') for (let i = 0; i < 13; i++) { const x = (i * 23.7) % 62, y = (i * 37.3) % 62; g.fillStyle = '#2e7d32'; g.beginPath(); g.ellipse(x + 5, y + 4, 5, 1.8, 0.7, 0, 7); g.fill(); g.fillStyle = ['#ff7043', '#ffd400', '#ffffff', '#ff4081'][i % 4]; for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.1, 0, 7); g.fill(); } g.fillStyle = '#ffb300'; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
  if (T === 'bongda') { g.fillStyle = darker(base, 0.68); for (let x = 2; x < 64; x += 16) g.fillRect(x, 0, 8, 64); g.font = '900 26px Nunito, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = darker(base, 0.45); g.strokeText('8', 32, 46); g.fillStyle = '#fff'; g.fillText('8', 32, 46); }
  if (T === 'yem') { g.fillStyle = '#fff8ef'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8785a'; for (let y = 4; y < 64; y += 9) g.fillRect(0, y, 64, 3.4); g.fillStyle = '#4f7fb8'; g.fillRect(15, 26, 34, 38); g.fillRect(17, 0, 6, 28); g.fillRect(41, 0, 6, 28); g.fillStyle = '#3f689a'; g.fillRect(23, 34, 18, 12); g.fillStyle = '#ffd54f'; g.fillRect(18, 26, 4, 4); g.fillRect(42, 26, 4, 4); }
  if (T === 'dobien') { g.fillStyle = '#fff8ef'; g.fillRect(0, 0, 64, 64); g.fillStyle = base === '#ffffff' ? '#2f74d0' : base; for (let y = 3; y < 64; y += 10) g.fillRect(0, y, 64, 5); }
  if (T === 'giaohang') { g.fillStyle = '#2f8a5a'; g.fillRect(0, 0, 64, 24); g.fillStyle = '#ffe14d'; g.fillRect(0, 24, 64, 4); g.fillStyle = '#eaf6ec'; g.fillRect(0, 28, 64, 36); g.fillStyle = '#7ed957'; g.beginPath(); g.arc(46, 15, 3.4, 0, 7); g.fill(); g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(40, 17, 6, Math.PI, 0); g.fill(); g.fillStyle = '#2f8a5a'; g.font = '900 8px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText('RÙA GIAO', 32, 44); }
  if (T === 'phache') { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3f5f52'; g.fillRect(13, 20, 38, 44); g.fillRect(17, 0, 5, 22); g.fillRect(42, 0, 5, 22); g.fillStyle = '#55796a'; g.fillRect(20, 42, 24, 12); g.strokeStyle = '#ffe7b0'; g.lineWidth = 2; g.beginPath(); g.arc(32, 30, 5, 0, Math.PI); g.closePath(); g.stroke(); }
  if (T === 'cuuhoa') { g.fillStyle = '#3a3f4c'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffe14d'; g.fillRect(0, 26, 64, 5); g.fillRect(0, 50, 64, 5); g.fillStyle = '#d8dde6'; g.fillRect(0, 27.6, 64, 1.6); g.fillRect(0, 51.6, 64, 1.6); g.fillRect(30, 0, 4, 64); }
  if (T === 'phicong') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1f2a44'; g.fillRect(29, 6, 6, 34); g.fillStyle = '#e0b052'; g.fillRect(40, 16, 14, 2.4); g.beginPath(); g.arc(47, 17, 2.6, 0, 7); g.fill(); g.fillStyle = '#dfe4ee'; g.fillRect(12, 20, 12, 1.4); }
  if (T === 'satin') { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(14, 0, 7, 64); g.fillRect(44, 0, 4, 64); }
  if (T === 'hoaday') { for (const [x, y, c] of [[10, 12, '#ff6f91'], [30, 24, '#ffb02e'], [52, 14, '#ff6f91'], [18, 40, '#6fa8ff'], [44, 44, '#ff8fb0'], [30, 56, '#ffb02e']]) { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2, 0, 7); g.fill(); } } }
  if (T === 'yemtho') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffc2d4'; g.fillRect(14, 22, 36, 42); g.fillRect(17, 0, 6, 24); g.fillRect(41, 0, 6, 24); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 42, 8, 0, 7); g.ellipse(28, 31, 2.4, 6, -0.1, 0, 7); g.ellipse(36, 31, 2.4, 6, 0.1, 0, 7); g.fill(); g.fillStyle = '#3a2b2b'; g.fillRect(28.6, 40, 1.6, 2); g.fillRect(34, 40, 1.6, 2); }
  if (T === 'aolam') { g.fillStyle = '#8a9ab2'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#eef1f6'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 0); g.lineTo(40, 48); g.moveTo(48, 0); g.lineTo(26, 48); g.stroke(); g.fillStyle = '#eef1f6'; g.fillRect(0, 50, 64, 4); }
  if (PRINTABLE.includes(T)) drawPrint(g, L.print, base, ink);
  return canvasTex(c, false);
}
const PRINTABLE = ['tee', 'hoodie', 'jacket', 'jersey', 'polo', 'sweater', 'aoni'];
function drawPrint(g, p, base, ink) {
  g.fillStyle = ink; g.strokeStyle = ink; g.textAlign = 'center';
  if (p === 'ic3') { g.font = 'bold 20px sans-serif'; g.fillText('IC3', 32, 40); }
  if (p === 'star') { g.fillStyle = '#ffd400'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r); } g.fill(); }
  if (p === 'heart') { g.fillStyle = '#ff3b6b'; g.beginPath(); g.moveTo(32, 46); g.bezierCurveTo(14, 34, 20, 18, 32, 28); g.bezierCurveTo(44, 18, 50, 34, 32, 46); g.fill(); }
  if (p === 'bolt') { g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(36, 18); g.lineTo(24, 36); g.lineTo(32, 36); g.lineTo(28, 50); g.lineTo(42, 30); g.lineTo(33, 30); g.fill(); }
  if (p === 'stripe') { g.fillStyle = darker(base, 0.65); for (let y = 6; y < 64; y += 12) g.fillRect(0, y, 64, 5); }
  if (p === 'pixel') { const cols = ['#e53935', '#ffd400', '#43a047', '#1e88e5']; for (let i = 0; i < 16; i++) { g.fillStyle = cols[(i * 7) % 4]; g.fillRect(20 + (i % 4) * 6, 22 + Math.floor(i / 4) * 6, 6, 6); } }
  if (p === 'cat') { g.beginPath(); g.arc(32, 36, 10, 0, 7); g.moveTo(23, 30); g.lineTo(24, 20); g.lineTo(30, 27); g.moveTo(41, 30); g.lineTo(40, 20); g.lineTo(34, 27); g.fill(); g.fillStyle = base; g.fillRect(27, 34, 3, 3); g.fillRect(35, 34, 3, 3); }
  if (p === 'oword' || p === 'oexcel' || p === 'oppt') { const [c, l] = { oword: ['#185abd', 'W'], oexcel: ['#107c41', 'X'], oppt: ['#c43e1c', 'P'] }[p]; g.fillStyle = c; g.fillRect(21, 23, 22, 22); g.fillStyle = '#fff'; g.font = 'bold 17px sans-serif'; g.fillText(l, 32, 40); }
  if (p === 'omos') { g.fillStyle = '#1e88e5'; g.beginPath(); g.moveTo(26, 14); g.lineTo(32, 26); g.lineTo(38, 14); g.fill(); g.fillStyle = '#ffc107'; g.beginPath(); g.arc(32, 36, 11, 0, 7); g.fill(); g.fillStyle = '#b8860b'; g.font = 'bold 9px sans-serif'; g.fillText('MOS', 32, 39); }
  if (p === 'chip') { g.fillStyle = '#ffc53d'; for (let i = 0; i < 4; i++) { g.fillRect(24 + i * 5, 19, 2, 30); g.fillRect(17, 26 + i * 5, 30, 2); } g.fillStyle = '#0d3f45'; g.fillRect(21, 23, 22, 22); g.fillStyle = '#4fd6c0'; g.fillRect(27, 29, 10, 10); }
  if (p === 'turtle') { g.fillStyle = '#7ed957'; for (const [x, y, r] of [[32, 19, 5], [21, 27, 4], [43, 27, 4], [22, 43, 4], [42, 43, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#0b7f76'; g.beginPath(); g.arc(32, 35, 12, 0, 7); g.fill(); g.strokeStyle = '#a9ded6'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3; g.lineTo(32 + Math.cos(a) * 6, 35 + Math.sin(a) * 6); } g.stroke(); g.fillStyle = '#22180f'; g.fillRect(29.5, 17, 1.6, 1.6); g.fillRect(33, 17, 1.6, 1.6); }
  if (p === 'code') { g.font = 'bold 18px monospace'; g.fillText('</>', 32, 40); }
  if (p === 'flower') { const cs = ['#ff5a7a', '#ff8a3d']; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.fillStyle = cs[i % 2]; g.beginPath(); g.arc(32 + Math.cos(a) * 7, 34 + Math.sin(a) * 7, 5, 0, 7); g.fill(); } g.fillStyle = '#ffd400'; g.beginPath(); g.arc(32, 34, 4, 0, 7); g.fill(); }
  if (p === 'smile') { g.fillStyle = '#ffd400'; g.beginPath(); g.arc(32, 34, 12, 0, 7); g.fill(); g.fillStyle = '#1d1d1f'; g.fillRect(27, 29, 3, 4); g.fillRect(34, 29, 3, 4); g.lineWidth = 2; g.strokeStyle = '#1d1d1f'; g.beginPath(); g.arc(32, 35, 6, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  if (p === 'wifi') { g.lineWidth = 3; for (const r of [6, 11, 16]) { g.beginPath(); g.arc(32, 44, r, 1.25 * Math.PI, 1.75 * Math.PI); g.stroke(); } g.beginPath(); g.arc(32, 44, 2.5, 0, 7); g.fill(); }
  if (p === 'game') { g.beginPath(); g.roundRect ? g.roundRect(16, 28, 32, 14, 6) : g.rect(16, 28, 32, 14); g.fill(); g.fillStyle = base; g.fillRect(21, 34, 8, 2); g.fillRect(24, 31, 2, 8); g.beginPath(); g.arc(40, 33, 1.8, 0, 7); g.arc(43, 37, 1.8, 0, 7); g.fill(); }
  if (p === 'rocket') { g.fillStyle = '#eceff1'; g.beginPath(); g.moveTo(32, 18); g.quadraticCurveTo(40, 28, 37, 42); g.lineTo(27, 42); g.quadraticCurveTo(24, 28, 32, 18); g.fill(); g.fillStyle = '#1e88e5'; g.beginPath(); g.arc(32, 30, 3, 0, 7); g.fill(); g.fillStyle = '#ff7043'; g.beginPath(); g.moveTo(28, 42); g.lineTo(32, 52); g.lineTo(36, 42); g.fill(); }
  // thương hiệu riêng của đảo (tự nghĩ ra, không phải nhãn hiệu thật)
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, name = (t, c, y = 52) => { g.fillStyle = c; g.font = '900 8px Nunito, sans-serif'; g.fillText(t, 32, y); };
  if (p === 'owlt') { disc(32, 29, 13, '#8a5a35'); disc(27, 27, 5, '#fff'); disc(37, 27, 5, '#fff'); disc(27, 27, 2.2, '#22180f'); disc(37, 27, 2.2, '#22180f'); g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(29.5, 31); g.lineTo(34.5, 31); g.lineTo(32, 35.5); g.fill(); g.fillStyle = '#8a5a35'; g.beginPath(); g.moveTo(20, 22); g.lineTo(21, 12); g.lineTo(28, 18); g.moveTo(44, 22); g.lineTo(43, 12); g.lineTo(36, 18); g.fill(); name('TRÀ SỮA CÚ', ink); }
  if (p === 'turtleship') { disc(47, 31, 5, '#7ed957'); disc(48.5, 30, 1.2, '#1d1d1f'); g.fillStyle = '#7ed957'; g.fillRect(20, 36, 6, 6); g.fillRect(36, 36, 6, 6); g.fillStyle = '#2b8a45'; g.beginPath(); g.arc(31, 37, 14, Math.PI, 0); g.fill(); g.fillStyle = '#d79a5e'; g.fillRect(24, 13, 14, 11); g.fillStyle = '#fff1d6'; g.fillRect(29.5, 13, 3, 11); name('RÙA GIAO', ink); }
  if (p === 'robopizza') { g.fillStyle = '#ffcf3f'; g.beginPath(); g.moveTo(14, 20); g.quadraticCurveTo(32, 11, 50, 20); g.lineTo(32, 46); g.fill(); g.strokeStyle = '#c9773a'; g.lineWidth = 4; g.beginPath(); g.moveTo(14, 20); g.quadraticCurveTo(32, 11, 50, 20); g.stroke(); disc(26, 25, 4, '#fff'); disc(38, 25, 4, '#fff'); disc(26, 25, 1.8, '#1d1d1f'); disc(38, 25, 1.8, '#1d1d1f'); disc(32, 34, 3, '#e5484d'); name('ROBO PIZZA', ink, 55); }
  if (p === 'dragonfc') { g.fillStyle = '#e5484d'; g.beginPath(); g.moveTo(18, 13); g.lineTo(46, 13); g.lineTo(46, 30); g.quadraticCurveTo(45, 41, 32, 46); g.quadraticCurveTo(19, 41, 18, 30); g.fill(); disc(32, 28, 9, '#ffcf3f'); g.fillStyle = '#ff7a2f'; for (let k = 0; k < 5; k++) { const a = -2.6 + k * 0.52; g.beginPath(); g.moveTo(32 + Math.cos(a - 0.2) * 8, 28 + Math.sin(a - 0.2) * 8); g.lineTo(32 + Math.cos(a) * 14, 28 + Math.sin(a) * 14); g.lineTo(32 + Math.cos(a + 0.2) * 8, 28 + Math.sin(a + 0.2) * 8); g.fill(); } disc(29, 27, 1.6, '#1d1d1f'); disc(35, 27, 1.6, '#1d1d1f'); name('RỒNG FC', ink, 56); }
  if (p === 'byte') { disc(32, 28, 14, '#d79a5e'); for (const [x, y] of [[26, 23], [36, 21], [39, 31], [28, 34], [33, 28]]) { g.fillStyle = '#6b3f1f'; g.fillRect(x - 1.7, y - 1.7, 3.4, 3.4); } disc(45, 19, 5.5, base); name('BÁNH BYTE', ink); }
  if (p === 'num7' || p === 'num10') { g.font = '900 34px Nunito, sans-serif'; g.lineWidth = 3; g.strokeStyle = ink === '#ffffff' ? '#24406b' : '#ffffff'; g.strokeText(p.slice(3), 32, 45); g.fillStyle = ink; g.fillText(p.slice(3), 32, 45); }
  if (p === 'chick') { g.fillStyle = '#ffd400'; g.beginPath(); g.arc(32, 38, 10, 0, 7); g.arc(32, 26, 7, 0, 7); g.fill(); g.fillStyle = '#ff8a3d'; g.beginPath(); g.moveTo(38, 26); g.lineTo(44, 28); g.lineTo(38, 30); g.fill(); g.fillStyle = '#1d1d1f'; g.fillRect(33, 23, 2.5, 2.5); }
}
function topBaseColor(L) {
  if (L.top === 'uniform' || L.top === 'chef' || L.top === 'doctor') return '#ffffff';
  if (L.top === 'astro') return '#eceff1';
  if (L.top === 'ninja') return '#263238';
  if (L.top === 'pirate') return '#f5f0e6';
  if (L.top === 'tuxedo') return '#1d1d1f';
  if (L.top === 'knight') return '#b0bec5'; const F = { giaohang: '#2f8a5a', phache: '#fffaf0', cuuhoa: '#3a3f4c', phicong: '#ffffff', yemtho: '#ffc2d4', aolam: '#8a9ab2', yem: '#fff8ef' }[L.top]; if (F) return F;
  return L.topColor;
}

// ======================= DỰNG NHÂN VẬT =======================
// Kích thước (đơn vị ~ mét): chân 0–0.9, thân 0.9–1.85, đầu 1.85–2.65
// bảng tên học sinh (giống bảng tên may trên áo đồng phục): tên trường, họ tên, lớp
const BADGES = new Map();
function badgeTex({ name, cls, school }) {
  const sch = String(school || '').replace(/^(trường\s+)?(thcs|thpt|th|trung học cơ sở)\s+/i, '').trim().toUpperCase() || 'IT ISLAND', key = sch + '|' + name + '|' + cls;
  if (BADGES.has(key)) return BADGES.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#22237a'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242); g.lineWidth = 6; g.beginPath(); g.moveTo(10, 150); g.lineTo(502, 150); g.moveTo(388, 150); g.lineTo(388, 246); g.stroke();
  const fit = (t, font, max) => { let s = font; g.font = `900 ${s}px 'Times New Roman', Georgia, serif`; while (g.measureText(t).width > max && s > 14) { s -= 2; g.font = `900 ${s}px 'Times New Roman', Georgia, serif`; } };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#22237a'; fit('TRƯỜNG TRUNG HỌC CƠ SỞ', 30, 440); g.fillText('TRƯỜNG TRUNG HỌC CƠ SỞ', 256, 38);
  g.fillStyle = '#d32020'; fit(sch, 76, 470); g.fillText(sch, 256, 100);
  g.fillStyle = '#16883a'; g.font = '800 46px system-ui, sans-serif'; let s = 46; const nm = String(name || '').toUpperCase(); while (g.measureText(nm).width > 360 && s > 16) { s -= 2; g.font = `800 ${s}px system-ui, sans-serif`; } g.fillText(nm, 198, 200);
  g.fillText(String(cls || '').replace(/^Lớp\s*/i, '').toUpperCase(), 446, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; BADGES.set(key, t); return t;
}
// đồ cầm ở tay phải (gắn vào nhóm vai, bàn tay ở y = -0.93)
function handItem(id, arm, anim) {
  if (!id || id === 'none') return; const g = new THREE.Group(); g.position.set(0, -0.96, 0.2); arm.add(g); const M = (c, o) => mat(c, o);
  switch (id) {
    case 'starstaff': { part(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8), mat('#fff8e1', { metalness: 0.3, roughness: 0.3 }), 0, 0.35, 0, g); for (const yy of [-0.2, 0.9]) part(new THREE.TorusGeometry(0.06, 0.02, 6, 14).rotateX(Math.PI / 2), mat('#ffd54f', { metalness: 0.9 }), 0, yy, 0, g);
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ color: '#b3e5fc', emissive: '#40c4ff', emissiveIntensity: 1.1, transparent: true, opacity: 0.9, roughness: 0.05 })); orb.position.set(0, 1.2, 0); g.add(orb);
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: '#fff59d' })); g.add(st); const rg = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.012, 6, 30), new THREE.MeshBasicMaterial({ color: '#ffe082' })); rg.position.set(0, 1.2, 0); g.add(rg);
      anim.push((t) => { orb.rotation.y = t; rg.rotation.set(1.2 + Math.sin(t) * 0.3, t * 1.5, 0); st.position.set(Math.cos(t * 3) * 0.26, 1.2 + Math.sin(t * 3) * 0.12, Math.sin(t * 3) * 0.26); }); break; }
    case 'mouse': { const b = part(geo('mouseB', () => soft(0.2, 0.13, 0.34, 2.4)), M('#f4f6fb', { roughness: 0.35 }), 0, 0, 0.12, g); b.userData.x = 1; box(0.012, 0.03, 0.15, M('#aab4cc'), 0, 0.055, 0.2, g); part(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12).rotateZ(Math.PI / 2), M('#14a89a'), 0, 0.068, 0.2, g); const c = part(new THREE.TorusGeometry(0.2, 0.014, 6, 24, Math.PI * 1.2), M('#5d6b86'), 0, -0.14, 0.32, g); c.rotation.y = Math.PI / 2; break; }
    case 'lantern': { const st = part(new THREE.CylinderGeometry(0.02, 0.024, 0.9, 8), M('#8a5a2b'), 0, 0.05, 0.4, g); st.rotation.x = Math.PI / 2; const h = new THREE.Group(); h.position.set(0, 0.02, 0.84); g.add(h); box(0.012, 0.22, 0.012, M('#5d4037'), 0, -0.1, 0, h); const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.13 : 0.31, a = Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const q = part(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2 }).translate(0, 0, -0.05), new THREE.MeshStandardMaterial({ color: '#ff5a4a', emissive: '#ff7a1a', emissiveIntensity: 0.85, roughness: 0.5 }), 0, -0.48, 0, h); q.userData.noShadow = true; const rg = part(new THREE.TorusGeometry(0.34, 0.018, 8, 32), M('#ffc53d'), 0, -0.48, 0, h); rg.userData.noShadow = true; for (const x of [-0.08, 0, 0.08]) box(0.02, 0.2, 0.02, M('#ffc53d'), x, -0.9, 0, h); anim.push((t, u) => { h.rotation.x = Math.sin(t * 2.6) * 0.1 + Math.min(1, u.speed || 0) * 0.25; }); break; }
    case 'book': box(0.08, 0.5, 0.38, M('#1e5bb8'), 0, -0.05, 0.05, g); box(0.07, 0.46, 0.34, M('#fdfaf0'), 0.02, -0.05, 0.05, g); box(0.09, 0.14, 0.3, M('#ffd54f'), -0.005, 0.05, 0.05, g); break;
    case 'pencil': { const p = part(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 6), M('#ffc107'), 0, 0, 0.12, g); p.rotation.x = Math.PI / 2; const tip = part(new THREE.ConeGeometry(0.035, 0.1, 6), M('#e8c9a0'), 0, 0, 0.48, g); tip.rotation.x = Math.PI / 2; box(0.075, 0.075, 0.08, M('#ff8a80'), 0, 0, -0.22, g); break; }
    case 'ruler': box(0.02, 0.1, 0.9, M('#9be0ff', { transparent: true, opacity: 0.85 }), 0, 0, 0.3, g); break;
    case 'flag': { part(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), M('#e0e0e0'), 0, 0.45, 0, g); const f = box(0.02, 0.42, 0.62, M('#da251d'), 0, 0.88, 0.32, g); const st = part(new THREE.CircleGeometry(0.11, 5), M('#ffde00'), 0.012, 0.88, 0.32, g); st.rotation.y = Math.PI / 2; st.rotation.z = Math.PI / 2; anim.push((t) => { f.rotation.x = Math.sin(t * 4) * 0.08; }); break; }
    case 'balloon': { part(new THREE.CylinderGeometry(0.008, 0.008, 1.6, 4), M('#ffffff'), 0, 0.8, 0, g); const b = part(new THREE.SphereGeometry(0.32, 14, 10), M('#ff4f7b', { roughness: 0.3 }), 0, 1.75, 0, g); b.scale.y = 1.15; anim.push((t) => { b.position.x = Math.sin(t * 1.5) * 0.08; }); break; }
    case 'icecream': part(new THREE.ConeGeometry(0.11, 0.34, 10), M('#d9a05b'), 0, -0.05, 0.05, g).rotation.x = Math.PI; part(new THREE.SphereGeometry(0.13, 10, 8), M('#ff9ec7'), 0, 0.17, 0.05, g); part(new THREE.SphereGeometry(0.11, 10, 8), M('#fff3c4'), 0, 0.33, 0.05, g); break;
    case 'magnifier': { const r = part(new THREE.TorusGeometry(0.17, 0.03, 8, 20), M('#c9a227', { metalness: 0.6 }), 0, 0.38, 0.05, g); r.rotation.y = Math.PI / 2; const gl = part(new THREE.CircleGeometry(0.15, 18), M('#bfe9ff', { transparent: true, opacity: 0.5 }), 0, 0.38, 0.05, g); gl.rotation.y = Math.PI / 2; box(0.06, 0.3, 0.06, M('#5d4037'), 0, 0.06, 0.05, g); break; }
    case 'tablet': box(0.04, 0.42, 0.58, M('#1d1d1f'), 0, 0, 0.2, g); box(0.045, 0.36, 0.5, M('#3a8dff', { emissive: '#1e6be0', emissiveIntensity: 0.5 }), 0.003, 0, 0.2, g); break;
    case 'racket': { part(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), M('#263238'), 0, 0.15, 0, g); const h = part(new THREE.TorusGeometry(0.2, 0.025, 6, 20), M('#e53935'), 0, 0.62, 0, g); h.rotation.y = Math.PI / 2; h.scale.y = 1.25; const n = part(new THREE.CircleGeometry(0.19, 16), M('#ffffff', { transparent: true, opacity: 0.35 }), 0, 0.62, 0, g); n.rotation.y = Math.PI / 2; n.scale.y = 1.25; break; }
    case 'mic': part(new THREE.CylinderGeometry(0.05, 0.035, 0.36, 8), M('#212121'), 0, 0.1, 0.05, g); part(new THREE.SphereGeometry(0.09, 10, 8), M('#b0bec5', { metalness: 0.6 }), 0, 0.33, 0.05, g); break;
    case 'laptop': box(0.48, 0.04, 0.34, M('#b0bec5', { metalness: 0.5 }), 0, -0.05, 0.12, g).rotation.z = Math.PI / 2; break;
    case 'torch': { part(new THREE.CylinderGeometry(0.05, 0.035, 0.6, 6), M('#6d4c41'), 0, 0.15, 0, g); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 8), new THREE.MeshBasicMaterial({ color: '#ffb300', transparent: true, opacity: 0.9 })); fl.position.set(0, 0.6, 0); g.add(fl); anim.push((t) => { fl.scale.set(1, 0.85 + Math.sin(t * 18) * 0.15, 1); }); break; }
    case 'bubbletea': { part(new THREE.CylinderGeometry(0.11, 0.09, 0.32, 10), M('#d7b899', { transparent: true, opacity: 0.85 }), 0, 0.08, 0.06, g); for (let i = 0; i < 5; i++) part(new THREE.SphereGeometry(0.025, 5, 4), M('#3e2723'), -0.05 + (i % 3) * 0.05, -0.04, 0.06 + (i % 2) * 0.04, g); part(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 5), M('#ff4081'), 0.03, 0.3, 0.06, g); break; }
    case 'sparkler': { part(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 4), M('#9e9e9e'), 0, 0.2, 0.05, g); const sp = part(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: '#fff59d' }), 0, 0.52, 0.05, g); anim.push((t) => { const k = 0.7 + Math.random() * 0.8; sp.scale.setScalar(k); sp.rotation.y = t * 9; }); break; }
    case 'camera': { box(0.34, 0.22, 0.14, M('#37474f'), 0, 0.05, 0.12, g); part(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12).rotateX(Math.PI / 2), M('#90a4ae', { metalness: 0.6 }), 0, 0.05, 0.24, g); box(0.08, 0.05, 0.03, M('#ff5252'), 0.11, 0.18, 0.12, g); break; }
    case 'skate': { const d = box(0.26, 0.04, 0.85, M('#ff7043'), 0, -0.1, 0.1, g); d.rotation.x = 0.2; for (const z of [-0.25, 0.42]) for (const x of [-0.1, 0.1]) part(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8).rotateZ(Math.PI / 2), M('#fff59d'), x, -0.15 + z * 0.2, z, g); break; }
    case 'rod': { const r = part(new THREE.CylinderGeometry(0.015, 0.03, 1.8, 5), M('#5d4037'), 0, 0.7, 0.3, g); r.rotation.x = 0.6; part(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8).rotateZ(Math.PI / 2), M('#90a4ae'), 0.06, 0.05, 0.1, g); break; }
    case 'robot': { const bm = M('#90caf9'); box(0.24, 0.26, 0.2, bm, 0, 0.12, 0.1, g); box(0.2, 0.16, 0.18, bm, 0, 0.34, 0.1, g); for (const x of [-0.05, 0.05]) box(0.04, 0.04, 0.02, M('#00e5ff', { emissive: '#00e5ff', emissiveIntensity: 0.8 }), x, 0.35, 0.2, g); part(new THREE.SphereGeometry(0.03, 6, 4), M('#ff5252'), 0, 0.48, 0.1, g); break; }
    case 'umbrella': { part(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), M('#4a2c2a'), 0, 0.7, 0.05, g); part(new THREE.ConeGeometry(0.75, 0.35, 8, 1, true), M('#ff7eb6', { side: THREE.DoubleSide }), 0, 1.45, 0.05, g); break; }
    case 'bouquet': { part(new THREE.ConeGeometry(0.14, 0.4, 8), M('#fff3e0'), 0, -0.02, 0.06, g).rotation.x = Math.PI; for (let i = 0; i < 6; i++) { const a = i * 1.05; part(new THREE.SphereGeometry(0.08, 8, 6), M(['#ff4f8a', '#ffd400', '#ff7043', '#ba68c8'][i % 4]), Math.cos(a) * 0.1, 0.22 + (i % 2) * 0.05, 0.06 + Math.sin(a) * 0.1, g); } break; }
    case 'brush': part(new THREE.CylinderGeometry(0.025, 0.03, 0.55, 6), M('#ffb300'), 0, 0.15, 0.05, g); part(new THREE.ConeGeometry(0.05, 0.14, 6), M('#e53935'), 0, 0.48, 0.05, g); break;
    case 'gamepad': { box(0.36, 0.08, 0.2, M('#37474f'), 0, 0, 0.12, g); for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.06, 8, 6), M(s < 0 ? '#e53935' : '#1e88e5'), 0.12 * s, 0.05, 0.12, g); break; }
    case 'globe': { part(new THREE.CylinderGeometry(0.1, 0.12, 0.06, 10), M('#795548'), 0, -0.02, 0.06, g); const gl = part(new THREE.SphereGeometry(0.22, 14, 10), M('#1e88e5', { roughness: 0.5 }), 0, 0.26, 0.06, g); box(0.2, 0.12, 0.2, M('#43a047'), 0.06, 0.3, 0.1, g); anim.push((t) => { gl.rotation.y = t; }); break; }
    case 'saber': { part(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), M('#9e9e9e', { metalness: 0.7 }), 0, 0, 0.05, g); part(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), new THREE.MeshBasicMaterial({ color: '#4fc3f7' }), 0, 0.67, 0.05, g); break; }
    case 'wand': { part(new THREE.CylinderGeometry(0.02, 0.025, 0.6, 6), M('#4a2c2a'), 0, 0.2, 0.05, g); const st = part(new THREE.OctahedronGeometry(0.08, 0), M('#fff59d', { emissive: '#ffd54f', emissiveIntensity: 1 }), 0, 0.52, 0.05, g); anim.push((t) => { st.rotation.y = t * 3; }); break; }
    case 'trophy': part(new THREE.CylinderGeometry(0.16, 0.08, 0.26, 12), M('#ffc107', { metalness: 0.7, roughness: 0.3 }), 0, 0.22, 0.05, g); part(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 8), M('#ffc107', { metalness: 0.7 }), 0, 0.03, 0.05, g); box(0.2, 0.06, 0.2, M('#5d4037'), 0, -0.05, 0.05, g); break;
  }
}
let BLOB = null;
export const blobOn = (v) => { blobShadow(); BLOB.mat.visible = v; };
export function blobShadow(r = 0.78) {
  if (!BLOB) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.45, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    BLOB = { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }) }; BLOB.mat.visible = !!globalThis.THL_LOW;
  }
  const m = new THREE.Mesh(BLOB.geo, BLOB.mat); m.scale.setScalar(r * 2); m.position.y = 0.1; m.renderOrder = 1; m.userData.noMerge = true; return m;
}
// chân váy xếp nếp: gấu rộng, gợn sóng
const skirtGeo = (r0, r1, h) => geo(`skirt${r0},${r1},${h}`, () => { const g = new THREE.CylinderGeometry(r0, r1, h, 72, 6, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / h, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.055 * t * Math.sin(a * 14) + 0.05 * Math.sin(t * Math.PI); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k * 0.82); } g.computeVertexNormals(); return g; });
// fur: lông sợi thật, chỉ dùng cho nhân vật của em / thẻ người chơi / tủ đồ (các bạn khác vẽ gọn cho nhẹ)
// kind: 'old' | 'new' ép dùng bản cũ / mới (Phòng xem nhân vật); bình thường theo cài đặt
export function makeAvatar(lookIn, who, fur, kind) {
  const L = sanitize(lookIn);
  if (L.animal !== 'none') return makeMascot(L, fur);
  const HERO = kind !== 'old' && heroReady(); // nhân vật mới lo thân, đầu, tóc, tay, chân; đồ trang trí bên dưới gắn vào như cũ
  const root = new THREE.Group(); root.name = 'avatar';
  const body = new THREE.Group(); root.add(body);
  const skinM = mat(L.skin);
  const topBase = topBaseColor(L);
  const topM = mat(topBase);
  const SHORT = ['tee', 'uniform', 'jersey', 'polo', 'overalls', 'dress', 'tank', 'princess', 'hawaii', 'sailor', 'cheongsam', 'bongda', 'hoaday', 'satin', 'yemtho', 'yem', 'dobien', 'giaohang'];
  const sleeveM = SHORT.includes(L.top) ? null : L.top === 'doctor' ? mat('#ffffff') : topM;
  const bareLegs = ['chaybo', 'jeanngan', 'quanbong', 'shorts', 'skirt', 'tutu', 'pleated', 'longskirt', 'mini', 'checkskirt'].includes(L.bottom) || ['dress', 'princess', 'gown', 'cheongsam', 'hoaday', 'satin', 'yemtho'].includes(L.top);
  let legCol = L.top === 'yem' ? '#4f7fb8' : L.top === 'aolam' ? '#8a9ab2' : L.top === 'cuuhoa' ? '#3a3f4c' : L.top === 'astro' ? '#eceff1' : L.top === 'ninja' ? '#263238' : L.top === 'overalls' ? L.bottomColor : L.bottom === 'jeans' && L.bottomColor === '#1d1d1f' ? '#2b3550' : L.bottomColor;
  const botM = mat(legCol);
  const shoeM = mat({ dausua: '#ffb3c8', comnon: '#a9cf6a' }[L.shoes] || L.shoeColor), soleM = mat('#333333');
  const anim = []; // các hàm chuyển động riêng của món đồ: (t, u, dt)

  const cuff = (m, r, t, y, p) => part(geo('cuff' + r + ',' + t, () => new THREE.TorusGeometry(r, t, 8, 22).rotateX(Math.PI / 2)), m, 0, y, 0, p);
  const trunk = new THREE.Group(); trunk.scale.set(0.74, 1, HERO ? 0.98 : 0.88); body.add(trunk); // áo + phụ kiện trên thân: thon vai lại
  // chân (xoay quanh hông)
  const legs = [], knees = [];
  for (const s of [-1, 1]) {
    const top = new THREE.Group(); top.position.set(0.175 * s, 0.9, 0); body.add(top); legs.push(top);
    let hip = top; if (HERO) { const k = new THREE.Group(), r = new THREE.Group(); k.position.y = -0.4; r.position.y = 0.4; top.add(k); k.add(r); k.ref = r; knees.push(k); hip = r; } // giày, gấu quần đi theo cẳng chân
    if (!HERO) { if (bareLegs) part(geo('legS', () => limb(0.145, 0.108, 0.72, 0.012)), skinM, 0, 0.02, 0, hip); else part(geo('legP', () => limb(0.19, 0.155, 0.7)), botM, 0, 0.02, 0, hip); }
    if (!HERO && ['shorts', 'chaybo', 'jeanngan', 'quanbong'].includes(L.bottom) && L.top !== 'dress') part(geo('legH', () => limb(0.19, 0.2, 0.36)), botM, 0, 0.02, 0, hip);
    if (L.bottom === 'cargo' && !bareLegs) box(0.08, 0.24, 0.26, mat(darker(legCol, 0.8)), 0.2 * s, -0.38, 0, top);
    if (L.bottom === 'jeans' && !bareLegs) cuff(mat(lighter(legCol, 0.35)), 0.152, 0.03, -0.6, hip);
    if (HERO && heroShoe(L.shoes)) { if (L.shoes === 'hightop') part(geo('shaftH', () => limb(0.15, 0.14, 0.2)), shoeM, 0, -0.52, 0, hip); if (L.bottom === 'flare' && !bareLegs) part(geo('legF', () => limb(0.19, 0.29, 0.3)), botM, 0, -0.36, 0, hip); continue; }
    const sh = L.shoes === 'boot' ? 0.3 : L.shoes === 'rain' ? 0.42 : L.shoes === 'hightop' ? 0.34 : L.shoes === 'mary' || L.shoes === 'loafer' || L.shoes === 'heels' ? 0.13 : L.shoes === 'slipper' ? 0.07 : 0.16;
    const sM = L.shoes === 'glass' ? mat('#cdeeff', { transparent: true, opacity: 0.75, metalness: 0.3, roughness: 0.1, emissive: '#7fd4ff', emissiveIntensity: 0.25 }) : shoeM;
    part(geo('shoe' + (L.shoes === 'slipper' ? 1 : 0), () => soft(0.32, L.shoes === 'slipper' ? 0.12 : 0.23, 0.56, 2.7, undefined, (v) => { const f = v.z / 0.28; v.y += f < 0 ? 0 : -0.035 * f * (v.y > 0 ? 1 : 0); v.x *= 1 + 0.08 * f; if (v.y < -0.07) v.y = -0.07; })), L.shoes === 'sandal' || L.shoes === 'slipper' ? skinM : sM, 0, -0.67, 0.07, hip);
    if (sh > 0.25) part(geo('shaft' + sh, () => limb(0.18, 0.17, sh - 0.1)), sM, 0, -0.78 + sh, 0, hip);
    if (['sneaker', 'hightop', 'cleats', 'lightup'].includes(L.shoes)) { for (let i = 0; i < 3; i++) box(0.17, 0.025, 0.035, mat('#ffffff'), 0, -0.572 - i * 0.012, 0.09 + i * 0.065, hip); box(0.3, 0.1, 0.12, mat('#ffffff'), 0, -0.7, 0.3, hip); }
    if (L.shoes === 'slipper') box(0.4, 0.12, 0.18, sM, 0, -0.66, 0.18, hip);
    if (L.shoes === 'mary') box(0.34, 0.05, 0.07, mat(darker(L.shoeColor, 0.7)), 0, -0.575, 0.08, hip);
    if (L.shoes === 'hightop') cuff(mat('#ffffff'), 0.175, 0.03, -0.46, hip);
    if (L.shoes === 'loafer') box(0.2, 0.05, 0.06, mat('#c9a227', { metalness: 0.6 }), 0, -0.585, 0.17, hip);
    if (L.shoes === 'glass') part(new THREE.OctahedronGeometry(0.06, 0), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }), 0, -0.56, 0.22, hip);
    if (L.bottom === 'flare' && !bareLegs) part(geo('legF', () => limb(0.19, 0.29, 0.3)), botM, 0, -0.36, 0, hip);
    if (L.shoes === 'cleats') for (const zz of [-0.15, 0.1, 0.3]) box(0.08, 0.05, 0.08, mat('#ffffff'), 0, -0.8, zz, hip);
    if (L.shoes === 'heels') box(0.12, 0.16, 0.12, mat(darker(L.shoeColor, 0.7)), 0, -0.86, -0.18, hip);
    if (L.bottom === 'joggers' && !bareLegs) cuff(mat(darker(legCol, 0.75)), 0.145, 0.03, -0.62, hip);
    part(geo('sole', () => soft(0.335, 0.075, 0.57, 2.8)), L.shoes === 'lightup' ? mat('#7cf7ff', { emissive: '#19d3ff', emissiveIntensity: 1.1 }) : ['sneaker', 'hightop', 'roller'].includes(L.shoes) ? mat('#f4f4f4') : soleM, 0, -0.755, 0.07, hip);
    if (L.shoes === 'sandal') for (const z of [0.02, 0.2]) box(0.39, 0.13, 0.08, shoeM, 0, -0.655, z, hip);
    if (L.shoes === 'roller') for (const z of [-0.18, 0.04, 0.26]) part(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 8).rotateZ(Math.PI / 2), mat('#ffd400'), 0, -0.86, z, hip);
  }
  // thân
  const tex = shirtTex(L);
  const wrap = ['flannel', 'hawaii'].includes(L.top); // vải hoạ tiết phủ kín quanh thân
  const torsoMats = [topM, topM, topM, topM, rim(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })), topM];
  if (wrap) torsoMats.fill(torsoMats[4]);
  if (!HERO) part(geo('torso', () => soft(0.98, 1.02, 0.5, 3, undefined, (v) => { const k = v.y / 0.51; v.x *= k > 0 ? 1 - 0.1 * k ** 3 : 1 + 0.02 * k; })), torsoMats, 0, 1.375, 0, trunk);
  const skirt = (col, r0, r1, h, y) => part(skirtGeo(r0, r1, h), mat(col, { side: THREE.DoubleSide }), 0, y, 0, trunk);
  if (['dress', 'hoaday', 'satin', 'yemtho'].includes(L.top)) { skirt(L.top === 'hoaday' ? lighter(topBase, 0.5) : topBase, 0.5, 0.74, 0.62, 0.72); if (L.top === 'satin') for (const s of [-1, 1]) { const w = part(geo('noS', () => new THREE.SphereGeometry(0.11, 12, 8).scale(1.3, 0.8, 0.5)), mat(lighter(topBase, 0.3)), 0.13 * s, 1.02, 0.34, trunk); w.rotation.z = 0.3 * s; } }
  else if (L.top === 'aolam') skirt(topBase, 0.5, 0.64, 0.62, 0.7);
  else if (L.top === 'dobien') { part(geo('phaoN', () => new THREE.TorusGeometry(0.6, 0.15, 12, 36).rotateX(Math.PI / 2)), mat('#ff6f61'), 0, 1.0, 0, trunk); if (!HERO) part(geo('pelvis', () => soft(0.94, 0.34, 0.5, 3)), botM, 0, 0.9, 0, trunk); }
  else if (L.top === 'gown') { skirt(topBase, 0.5, 0.95, 1.0, 0.5); skirt(lighter(topBase), 0.51, 0.62, 0.18, 0.96); }
  else if (L.top === 'cheongsam') skirt(topBase, 0.5, 0.56, 0.7, 0.68);
  else if (L.bottom === 'mini') skirt(legCol, 0.5, 0.68, 0.42, 0.82);
  else if (L.bottom === 'checkskirt') { skirt(legCol, 0.5, 0.7, 0.46, 0.8); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; part(new THREE.BoxGeometry(0.05, 0.46, 0.05), mat(darker(legCol, 0.6)), Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6, trunk); } }
  else if (L.top === 'princess') { skirt(topBase, 0.5, 1.0, 0.85, 0.5); skirt(lighter(topBase), 0.52, 0.78, 0.22, 0.84); }
  else if (L.bottom === 'pleated') skirt(legCol, 0.5, 0.74, 0.5, 0.77);
  else if (L.bottom === 'longskirt') skirt(legCol, 0.5, 0.7, 0.88, 0.56);
  else if (L.bottom === 'skirt') skirt(legCol, 0.5, 0.68, 0.48, 0.78);
  else if (L.bottom === 'tutu') { skirt(legCol, 0.52, 0.9, 0.3, 0.84); skirt(lighter(legCol), 0.5, 0.82, 0.2, 0.74); }
  else if (!HERO) part(geo('pelvis', () => soft(0.94, 0.34, 0.5, 3)), botM, 0, 0.9, 0, trunk);
  if (L.top === 'aodai') { box(0.9, 0.7, 0.06, topM, 0, 0.55, 0.24, trunk); box(0.9, 0.7, 0.06, topM, 0, 0.55, -0.24, trunk); }
  if (L.top === 'doctor' || L.top === 'raincoat') { const cm = L.top === 'doctor' ? mat('#ffffff') : topM; box(1.02, 0.5, 0.54, cm, 0, 0.68, 0, trunk); }
  if ((L.top === 'hoodie' && !HERO) || L.top === 'raincoat') box(0.8, 0.34, 0.24, mat(darker(topBase, 0.85)), 0, 1.82, -0.32, trunk);
  if (L.top === 'suit') box(1.0, 0.25, 0.52, topM, 0, 0.92, 0, trunk);
  if ((L.top === 'polo' && !HERO) || L.top === 'chef') box(0.62, 0.1, 0.56, mat(L.top === 'chef' ? '#e53935' : darker(topBase, 0.8)), 0, 1.86, 0, trunk);
  if (L.top === 'hero') box(1.0, 0.12, 0.52, mat('#ffd400'), 0, 0.98, 0, trunk);
  if (L.top === 'sailor') { box(0.9, 0.22, 0.53, mat('#1e3a8a'), 0, 1.74, 0, trunk); for (const s of [-1, 1]) { const t = box(0.07, 0.3, 0.03, mat('#e53935'), 0.08 * s, 1.5, 0.27, trunk); t.rotation.z = 0.3 * s; } }
  if (L.top === 'varsity') { const wm = mat('#ffffff'); for (const s of [-1, 1]) box(0.06, 0.95, 0.03, wm, 0.03 * s, 1.375, 0.258, trunk); box(1.01, 0.08, 0.51, wm, 0, 0.94, 0, trunk); box(0.22, 0.24, 0.03, mat('#ffd400'), -0.25, 1.6, 0.27, trunk); }
  if (L.top === 'puffer') for (const yy of [1.05, 1.35, 1.65]) box(1.06, 0.14, 0.58, mat(lighter(topBase)), 0, yy, 0, trunk);
  if (L.top === 'cheongsam') { box(0.5, 0.12, 0.53, mat('#ffd400'), 0.14, 1.78, 0, trunk); for (const yy of [1.3, 1.5]) box(0.06, 0.06, 0.03, mat('#ffd400'), 0.24, yy, 0.27, trunk); }
  if (L.top === 'gown') for (let i = 0; i < 7; i++) part(new THREE.OctahedronGeometry(0.04, 0), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), -0.3 + i * 0.1, 1.82, 0.27, trunk);
  if (L.top === 'shirt' || L.top === 'tuxedo') { if (!HERO) box(0.62, 0.08, 0.54, mat('#ffffff'), 0, 1.86, 0, trunk); if (L.top === 'tuxedo') { box(0.36, 0.95, 0.03, mat('#ffffff'), 0, 1.375, 0.255, trunk); for (const s of [-1, 1]) box(0.16, 0.1, 0.04, mat('#1d1d1f'), 0.09 * s, 1.74, 0.275, trunk); } else box(0.12, 0.62, 0.03, mat('#c62828'), 0, 1.5, 0.258, trunk); }
  if (L.top === 'blouse') { if (!HERO) box(0.6, 0.08, 0.54, mat(lighter(topBase)), 0, 1.86, 0, trunk); for (const s of [-1, 1]) box(0.18, 0.12, 0.04, mat('#ff7eb6'), 0.1 * s, 1.74, 0.27, trunk); box(0.08, 0.08, 0.05, mat('#ff4f8a'), 0, 1.74, 0.28, trunk); }
  if (L.top === 'tracksuit') for (const s of [-1, 1]) box(0.06, 0.95, 0.52, mat('#ffffff'), 0.47 * s, 1.375, 0, trunk);
  if (L.top === 'cardigan' || L.top === 'vest') { const pm = mat(L.top === 'vest' ? darker(topBase, 0.65) : darker(topBase, 0.85)); for (const s of [-1, 1]) box(0.36, 0.95, 0.03, pm, 0.31 * s, 1.375, 0.255, trunk); for (const yy of [1.2, 1.4, 1.6]) box(0.05, 0.05, 0.03, mat('#f5f5f5'), 0.12, yy, 0.275, trunk); }
  if (L.top === 'yukata') { box(1.02, 0.2, 0.54, mat('#c62828'), 0, 1.1, 0, trunk); const c = box(0.09, 0.7, 0.03, mat('#ffffff'), -0.06, 1.55, 0.258, trunk); c.rotation.z = 0.45; }
  if (L.top === 'princess') { for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.26, 10, 8), mat(lighter(topBase)), 0.62 * s, 1.72, 0, trunk); box(0.3, 0.12, 0.04, mat('#ffd400'), 0, 1.15, 0.26, trunk); }
  if (L.top === 'knight') { const st = mat('#cfd8dc', { metalness: 0.7, roughness: 0.3 }); for (const s of [-1, 1]) box(0.5, 0.18, 0.56, st, 0.62 * s, 1.84, 0, trunk); box(0.34, 0.4, 0.03, mat('#1e5bb8'), 0, 1.45, 0.258, trunk); box(0.1, 0.3, 0.035, mat('#ffd400'), 0, 1.45, 0.27, trunk); box(0.24, 0.08, 0.035, mat('#ffd400'), 0, 1.5, 0.27, trunk); }
  // tay (xoay quanh vai)
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.4 * s, 1.69, 0); sh.scale.setScalar(0.92); body.add(sh); arms.push(sh); if (HERO) continue;
    if (sleeveM) { part(geo('slvL', () => limb(0.15, 0.13, 0.78)), sleeveM, 0, 0, 0, sh); cuff(L.top === 'astro' ? mat('#90a4ae') : L.top === 'doctor' ? mat('#e8eef2') : mat(darker(topBase, 0.86)), 0.118, 0.026, -0.78, sh); }
else { const bare = L.top === 'dress' || L.top === 'tank'; part(geo('armS', () => limb(0.115, 0.088, 0.82, 0.008)), skinM, 0, bare ? 0.02 : 0, 0, sh); if (!bare) { part(geo('slvS', () => limb(0.152, 0.17, 0.32)), topM, 0, 0, 0, sh); cuff(mat(darker(topBase, 0.86)), 0.16, 0.016, -0.32, sh); } }
    if (L.top === 'astro') cuff(mat('#1e88e5'), 0.17, 0.03, -0.2, sh);
    if (L.top === 'hero') part(geo('glove', () => limb(0.16, 0.13, 0.2)), mat('#ffd400'), 0, -0.6, 0, sh);
    const hm = L.top === 'ninja' ? mat('#263238') : skinM; part(geo('palm', () => soft(0.2, 0.26, 0.24, 2.4)), hm, 0, -0.92, 0.01, sh); part(geo('thumb', () => soft(0.09, 0.17, 0.1, 2.2)), hm, -0.07 * s, -0.88, 0.11, sh).rotation.x = -0.5; // bàn tay + ngón cái
  }
  // đầu
  const neck = new THREE.Group(); neck.position.set(0, 1.82, 0); neck.scale.setScalar(1.1); body.add(neck); if (!HERO) part(geo('neck', () => new THREE.CylinderGeometry(0.12, 0.14, 0.24, 16)), skinM, 0, 0, 0, neck);
  let head = neck; if (!HERO) {
  const fm = rim(new THREE.MeshStandardMaterial({ map: faceTex(L.face, L.skin), roughness: 0.72 }));
  head = part(geo('head', () => soft(0.82, 0.8, 0.8, 2.35, globalThis.THL_LOW ? 8 : 16, (v) => { const k = Math.max(0, -v.y / 0.4); v.x *= 1 - 0.13 * k * k; v.z *= 1 - 0.05 * k; })), [skinM, skinM, skinM, skinM, fm, skinM], 0, 0.42, 0, neck);
  part(geo('nose', () => soft(0.075, 0.06, 0.07, 2.1, 4)), skinM, 0, 0.36, 0.405, neck);
  for (const s of [-1, 1]) { const e = part(geo('ear', () => soft(0.09, 0.2, 0.15, 2.2, 6)), skinM, 0.41 * s, 0.38, -0.02, neck); e.rotation.z = -0.12 * s; }
  if (BLINKS.includes(L.face)) { let nx = 1 + Math.random() * 4, on = true; const a = fm.map, b = faceTex(L.face, L.skin, true); anim.push((t, u, dt) => { nx -= dt || 0; if (nx < 0) { on = !on; fm.map = on ? a : b; nx = on ? 2 + Math.random() * 4 : 0.13; } }); }
  }
  const J = HERO ? heroJoints(legs, arms, neck, knees) : null;
  if (L.top === 'astro') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.25, roughness: 0.1 })); h.position.y = 0.42; neck.add(h); }
  if (L.top === 'ninja') box(0.88, 0.34, 0.86, mat('#263238'), 0, 0.2, 0.0, neck);
  if (!HERO) addHair(neck, L);
  const hatG = new THREE.Group(); hatG.position.y = -0.09; neck.add(hatG); addHat(hatG, L, anim);
  if (HERO) { const f = new THREE.Group(); f.position.set(0, -0.045, 0.022); neck.add(f); addAcc(trunk, f, L, anim); } else addAcc(trunk, neck, L, anim);
  if (!HERO || L.back !== 'bag') addBack(body, L, anim);
  const aura = L.aura !== 'none' ? makeAura(L.aura, L.auraColor) : null;
  if (aura) root.add(aura);

  root.traverse((o) => { if (o.isMesh && !o.userData.noShadow) o.castShadow = true; });
  handItem(L.hand, HERO ? J.elbows[1].ref : arms[1], anim);
  if (L.badge !== 'off' && who && who.name) { const t = badgeTex(who), m = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.23), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); m.position.set(HERO ? -0.27 : 0.2, HERO ? 1.32 : 1.56, HERO ? 0.262 : 0.262); if (HERO) { m.rotation.y = -0.34; m.scale.set(0.84, 0.72, 1); } trunk.add(m); }
  const u0 = root.userData = { L, body, legs, arms, neck, head, anim, aura, t: Math.random() * 10, speed: 0, pose: 'idle', ride: null, baseY: 0 };
  if (HERO) { // em nhìn gần: đủ ba mức; các bạn khác bắt đầu từ mức vừa để 48 bạn vẫn nhẹ
    const low = globalThis.THL_LOW, far = low ? 9 : 20, tex = L.top === 'uniform' || L.top === 'tee' && L.print === 'none' ? null : shirtTex(L); u0.lod = buildHero(root, L, { body, neck, legs, arms, J, topBase, legCol, shirt: tex && tex.image, hatted: COVER.includes(L.hat), levels: fur && !low ? [[0, 0], [1, 13], [2, 42]] : [[1, 0], [2, far]] }); u0.J = J; u0.own = !!fur; u0.joints = [...J.knees, ...J.feet, ...J.elbows, ...J.lids]; if (tex) tex.dispose();
  }
  bake(root);
  root.add(blobShadow()); /* chỉ hiện khi bóng thật đang tắt (blobOn) */
  return root;
}
function makeMascot(L, fur) {
  const root = new THREE.Group(); root.name = 'avatar'; const body = new THREE.Group(); root.add(body); const anim = [];
  const { legs, arms, neck, head } = buildMascot(L.animal, body, fur && !globalThis.THL_LOW);
  if (L.wear === 'on' || L.legw === 'on' || L.feet === 'on') dressMascot(L, { body, legs, arms }, { part, mat, geo, darker, lighter, base: topBaseColor(L), shirt() { part(geo('mShirt', shirtGeo), rim(new THREE.MeshStandardMaterial({ map: shirtTex(L), roughness: 0.85, side: THREE.DoubleSide })), 0, 0, 0, body); } });
  // mũ, kính, đồ đeo làm cho đầu và thân người: nới ra cho vừa đầu to, thân tròn
  const fit = (p, k, x, y, z) => { const g = new THREE.Group(); g.scale.setScalar(k); g.position.set(x, y, z); p.add(g); return g; };
  addHat(fit(neck, 1.14, 0, -0.02, -0.02), L, anim);
  const chest = fit(body, 1, 0, -0.06, 0.02); chest.scale.set(0.98, 1, 1.45); addAcc(chest, fit(neck, 1.26, 0, -0.1, 0.02), L, anim);
  addBack(fit(body, 1, 0, -0.1, -0.2), L, anim);
  const aura = L.aura !== 'none' ? makeAura(L.aura, L.auraColor) : null; if (aura) root.add(aura);
  root.traverse((o) => { if (o.isMesh && !o.userData.noShadow) o.castShadow = true; });
  handItem(L.hand, fit(arms[1], 1, 0.22, 0.03, 0.06), anim);
  root.userData = { L, body, legs, arms, neck, head, anim, aura, wide: true, t: Math.random() * 10, speed: 0, pose: 'idle', ride: null, baseY: 0 };
  bake(root); root.add(blobShadow()); return root;
}
// Mỗi nhân vật có 25–40 khối nhỏ. Khối một màu gắn cùng một khớp (đầu, thân, tay, chân) thì gộp lại: còn khoảng 10 lượt vẽ.
// Khối nào đồ trang trí tự làm chuyển động (cánh, tua mũ…) thì chạy thử hoạt hình để phát hiện và để nguyên.
function bake(root) {
  const u = root.userData, joints = new Set([u.body, ...u.legs, ...u.arms, u.neck, root, ...(u.joints || [])]), all = [], moved = new Set();
  root.traverse((o) => { o.updateMatrix(); all.push([o, o.matrix.clone(), o.visible, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  if (u.anim.length) {
    for (const [t, fly] of [[0.37, 0], [1.9, 1], [5.3, 0]]) { for (const f of u.anim) f(t, { ...u, fly, speed: 1, mps: 5 }, 0); for (const [o, m, v] of all) { o.updateMatrix(); if (o.visible !== v || !o.matrix.equals(m)) moved.add(o); } }
    for (const [o, , v, p, q, s] of all) if (moved.has(o)) { o.visible = v; o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
  }
  root.updateMatrixWorld(true); const by = new Map(), inv = new THREE.Matrix4();
  for (const [o] of all) {
    if (!o.isMesh || !o.visible || Array.isArray(o.material) || !plainKey(o.material) || o.children.length || o.userData.keep) continue;
    let j = o; while (j && !joints.has(j) && !moved.has(j)) j = j.parent; if (!j || (moved.has(j) && !joints.has(j))) continue;
    const k = j.uuid + plainKey(o.material) + (o.castShadow ? 's' : 'n'); if (!by.has(k)) by.set(k, { j, m: o.material, cast: o.castShadow, l: [] }); by.get(k).l.push(o);
  }
  for (const { j, m, cast, l } of by.values()) {
    if (l.length < 2) continue; inv.copy(j.matrixWorld).invert();
    const mm = new THREE.Mesh(mergeColored(THREE, l.map((o) => [o.geometry, inv.clone().multiply(o.matrixWorld), o.material.color])), bakedMat(m)); mm.castShadow = cast; if (!cast) mm.userData.noShadow = true; l.forEach((o) => o.parent.remove(o)); j.add(mm);
  }
}

const COVER = ['nonla', 'wizard', 'beanie', 'helmet', 'dino', 'viking', 'santa', 'chefhat', 'pirate', 'straw', 'cowboy', 'sunhat', 'beret', 'cap', 'bucket', 'propeller', 'turtlecap', 'thuythu', 'kysu'];
function addHair(neck, L) {
  if (L.hair === 'none') return;
  part(hairGeo(L.hair, COVER.includes(L.hat)), mat(L.hairColor, { vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }), 0, 0, 0, neck);
  const tie = (c, x, y, z, r, rx, rz = 0) => { const t = part(geo('tie' + r, () => new THREE.TorusGeometry(r, 0.035, 8, 20)), mat(c), x, y + 0.42, z, neck); t.rotation.set(rx, 0, rz); };
  if (L.hair === 'twintail') for (const s of [-1, 1]) tie('#ff7eb6', 0.44 * s, 0.26, -0.13, 0.085, 0);
  if (L.hair === 'highpony') tie('#ff4f8a', 0, 0.52, -0.33, 0.09, 0);
  if (L.hair === 'pony') tie('#ff4f8a', 0, 0.28, -0.5, 0.09, 0);
  if (L.hair === 'longbraids') for (const s of [-1, 1]) tie('#ff7eb6', 0.43 * s, -1.08, 0.15, 0.06, Math.PI / 2);
  if (L.hair === 'braid') tie('#ff4f8a', 0, -0.95, -0.43, 0.07, Math.PI / 2);
}

function addHat(neck, L, anim) {
  const m = mat(L.hatColor), y = 0.42;
  const cone = (r, h, seg, col, py, rz = 0) => { const c = part(new THREE.ConeGeometry(r, h, seg), col, 0, py, 0, neck); c.rotation.z = rz; return c; };
  const cyl = (r0, r1, h, seg, col, px, py, pz) => part(new THREE.CylinderGeometry(r0, r1, h, seg), col, px, py, pz, neck);
  switch (L.hat) {
    case 'cap': { const dome = geo('capDome', () => soft(1.0, 0.94, 0.98, 2.3, undefined, (v) => { if (v.y < 0) v.y *= 0.06; })); part(dome, m, 0, y + 0.3, -0.01, neck);
      part(geo('capBrim', () => soft(0.78, 0.05, 0.56, 2.6, 9, (v) => { v.y -= v.x * v.x * 0.38; })), mat(darker(L.hatColor, 0.86)), 0, y + 0.33, 0.55, neck); part(new THREE.SphereGeometry(0.05, 16, 12), mat(darker(L.hatColor, 0.86)), 0, y + 0.77, 0, neck); part(geo('capPat', () => soft(0.26, 0.2, 0.05, 2.4)), mat('#ffffff'), 0, y + 0.52, 0.4, neck).rotation.x = -0.42; break; }
    case 'beanie': { part(geo('beanie', () => soft(1.0, 1.0, 0.98, 2.2, 16, (v) => { if (v.y < 0) v.y *= 0.08; const k = 1 + 0.02 * Math.sin(Math.atan2(v.z, v.x) * 26); v.x *= k; v.z *= k; })), m, 0, y + 0.3, -0.01, neck); part(geo('beanieB', () => new THREE.TorusGeometry(0.44, 0.085, 10, 40).rotateX(Math.PI / 2).scale(1.05, 1.15, 1.03)), mat(darker(L.hatColor, 0.82)), 0, y + 0.31, -0.01, neck); part(new THREE.IcosahedronGeometry(0.13, 3), mat('#ffffff', { roughness: 1 }), 0, y + 0.86, 0, neck); break; }
    case 'thuythu': { part(geo('thuyB', () => new THREE.CylinderGeometry(0.47, 0.44, 0.2, 36).scale(1.04, 1, 1.04)), mat('#21407a'), 0, y + 0.36, -0.01, neck); part(geo('thuyT', () => new THREE.SphereGeometry(0.62, 32, 16).scale(1, 0.34, 1)), mat('#ffffff'), 0, y + 0.56, -0.02, neck); part(geo('thuyV', () => soft(0.7, 0.05, 0.4, 2.4, 9, (v) => { v.y -= v.x * v.x * 0.3; })), mat('#1a2c52'), 0, y + 0.29, 0.5, neck).rotation.x = 0.16; part(new THREE.SphereGeometry(0.06, 14, 10), mat('#ffcf4d', { metalness: 0.4, roughness: 0.3 }), 0, y + 0.4, 0.46, neck); break; }
    case 'kysu': { part(geo('kysuD', () => new THREE.SphereGeometry(0.52, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.02, 1, 1.04)), mat('#ffc53d', { roughness: 0.4 }), 0, y + 0.26, -0.01, neck); part(geo('kysuV', () => new THREE.CylinderGeometry(0.62, 0.64, 0.05, 36).scale(1, 1, 1.06)), mat('#f0b02e'), 0, y + 0.27, 0.03, neck); part(geo('kysuG', () => new THREE.TorusGeometry(0.52, 0.05, 8, 26, Math.PI).rotateY(Math.PI / 2)), mat('#f0b02e'), 0, y + 0.27, 0, neck); part(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 20).rotateX(Math.PI / 2), mat('#4a5568'), 0, y + 0.5, 0.48, neck); part(new THREE.CircleGeometry(0.09, 20), mat('#fff6cf', { emissive: '#ffe08a', emissiveIntensity: 0.9 }), 0, y + 0.5, 0.545, neck); break; }
    case 'propeller': { part(geo('capDome', () => soft(1.0, 0.94, 0.98, 2.3, undefined, (v) => { if (v.y < 0) v.y *= 0.06; })), m, 0, y + 0.3, -0.01, neck); part(geo('beanieB', () => new THREE.TorusGeometry(0.44, 0.085, 10, 40).rotateX(Math.PI / 2).scale(1.05, 1.15, 1.03)), mat('#ffc53d'), 0, y + 0.31, -0.01, neck); cyl(0.03, 0.03, 0.2, 10, mat('#5d6b86'), 0, y + 0.86, 0);
      const pr = new THREE.Group(); pr.position.set(0, y + 0.96, 0); neck.add(pr); for (const s of [-1, 1]) { const b = part(geo('blade', () => soft(0.42, 0.04, 0.17, 2.2, 8)), mat(s < 0 ? '#e53935' : '#1e88e5'), 0.23 * s, 0, 0, pr); b.rotation.x = 0.35 * s; } part(new THREE.SphereGeometry(0.06, 14, 10), mat('#ffc53d'), 0, 0, 0, pr); anim.push((t, u, dt) => { pr.rotation.y += (dt || 0) * (1.2 + Math.min(1.4, u.speed || 0) * 16); }); break; }
    case 'turtlecap': { const g = mat('#2f9e62'), l = mat('#a6d85a'); part(geo('capDome', () => soft(1.0, 0.94, 0.98, 2.3, undefined, (v) => { if (v.y < 0) v.y *= 0.06; })), g, 0, y + 0.3, -0.01, neck); part(geo('beanieB', () => new THREE.TorusGeometry(0.44, 0.085, 10, 40).rotateX(Math.PI / 2).scale(1.05, 1.15, 1.03)), mat('#ffe3a0'), 0, y + 0.31, -0.01, neck);
      const hex = geo('hexT', () => new THREE.CylinderGeometry(0.15, 0.17, 0.05, 6)); part(hex, l, 0, y + 0.77, 0, neck); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, h = part(hex, l, Math.sin(a) * 0.35, y + 0.62, Math.cos(a) * 0.34, neck); h.rotation.set(Math.cos(a) * 0.8, 0, -Math.sin(a) * 0.8); } break; }
    case 'nonla': cone(1.0, 0.62, 36, mat('#e9d59a'), y + 0.66); box(0.06, 0.5, 0.06, mat('#c0392b'), -0.4, y + 0.1, 0.1, neck); box(0.06, 0.5, 0.06, mat('#c0392b'), 0.4, y + 0.1, 0.1, neck); break;
    case 'helmet': { const h = part(new THREE.SphereGeometry(0.62, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, y + 0.12, 0, neck); h.scale.set(1, 0.95, 1.05); box(0.9, 0.06, 0.3, mat('#1d1d1f'), 0, y + 0.22, 0.52, neck); box(0.08, 0.5, 0.06, mat('#1d1d1f'), -0.42, y - 0.06, 0.1, neck); box(0.08, 0.5, 0.06, mat('#1d1d1f'), 0.42, y - 0.06, 0.1, neck); box(0.5, 0.06, 0.6, mat('#ffffff'), 0, y + 0.72, 0, neck); break; }
    case 'phones': { part(geo('phoneBand', () => new THREE.TorusGeometry(0.5, 0.045, 10, 36, Math.PI)), m, 0, y + 0.08, 0, neck); for (const s of [-1, 1]) { part(geo('cup', () => soft(0.16, 0.36, 0.34, 2.8)), m, 0.5 * s, y + 0.06, 0, neck); part(geo('cupIn', () => soft(0.12, 0.3, 0.28, 2.6)), mat('#26282e'), 0.44 * s, y + 0.06, 0, neck); } break; }
    case 'bunny': { const w = mat('#ffffff'), p = mat('#ffb3c7'); for (const s of [-1, 1]) { const e = box(0.18, 0.62, 0.12, w, 0.22 * s, y + 0.74, 0, neck); e.rotation.z = -0.14 * s; box(0.08, 0.4, 0.04, p, 0.22 * s, y + 0.74, 0.07, neck).rotation.z = -0.14 * s; } break; }
    case 'cat': for (const s of [-1, 1]) { const e = part(new THREE.ConeGeometry(0.17, 0.34, 20), m, 0.28 * s, y + 0.58, 0, neck); e.rotation.y = Math.PI / 4; part(new THREE.ConeGeometry(0.1, 0.22, 20), mat('#ffb3c7'), 0.28 * s, y + 0.56, 0.06, neck).rotation.y = Math.PI / 4; } break;
    case 'flower': for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const pt = part(geo('petal', () => soft(0.13, 0.13, 0.05, 2.1, 5)), m, 0.27 + Math.cos(a) * 0.09, y + 0.37 + Math.sin(a) * 0.09, 0.4, neck); pt.rotation.y = 0.5; } part(new THREE.SphereGeometry(0.05, 16, 12), mat('#ffd400'), 0.29, y + 0.37, 0.44, neck); break;
    case 'party': { const c = cone(0.32, 0.7, 36, m, y + 0.78, 0.12); for (let i = 0; i < 3; i++) part(new THREE.TorusGeometry(0.24 - i * 0.07, 0.03, 4, 12), mat('#ffffff'), 0.02 + i * 0.03, y + 0.6 + i * 0.16, 0, neck).rotation.x = Math.PI / 2; part(new THREE.SphereGeometry(0.1, 16, 12), mat('#ffd400'), 0.08, y + 1.14, 0, neck); c.userData.x = 1; break; }
    case 'santa': { cone(0.46, 0.8, 36, mat('#e53935'), y + 0.86, -0.35); cyl(0.5, 0.5, 0.16, 40, mat('#ffffff'), 0, y + 0.44, 0); part(new THREE.SphereGeometry(0.13, 16, 12), mat('#ffffff'), -0.32, y + 1.12, 0, neck); break; }
    case 'straw': { cyl(0.95, 0.95, 0.05, 40, mat('#e8c46a'), 0, y + 0.44, 0); cyl(0.44, 0.48, 0.32, 40, mat('#e8c46a'), 0, y + 0.62, 0); cyl(0.49, 0.49, 0.1, 40, m, 0, y + 0.5, 0); break; }
    case 'chefhat': { cyl(0.44, 0.44, 0.3, 40, mat('#ffffff'), 0, y + 0.56, 0); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; part(new THREE.SphereGeometry(0.26, 16, 12), mat('#ffffff'), Math.cos(a) * 0.22, y + 0.86, Math.sin(a) * 0.22, neck); } part(new THREE.SphereGeometry(0.3, 16, 12), mat('#ffffff'), 0, y + 0.95, 0, neck); break; }
    case 'wizard': { cone(0.5, 1.1, 36, m, y + 0.95, 0.15); cyl(0.75, 0.75, 0.06, 40, m, 0, y + 0.42, 0); box(0.12, 0.12, 0.04, mat('#ffd400'), 0.1, y + 0.8, 0.36, neck); break; }
    case 'dino': { const g = mat(L.hatColor === '#ffffff' ? '#43a047' : L.hatColor); box(0.98, 0.56, 0.98, g, 0, y + 0.44, -0.04, neck); box(0.98, 0.12, 0.3, g, 0, y + 0.18, 0.4, neck); for (let i = 0; i < 4; i++) part(new THREE.ConeGeometry(0.12, 0.26, 4), mat('#ffd400'), 0, y + 0.8 - i * 0.12, 0.2 - i * 0.24, neck); for (const s of [-1, 1]) box(0.14, 0.1, 0.06, mat('#ffffff'), 0.25 * s, y + 0.24, 0.53, neck); break; }
    case 'grad': { box(0.9, 0.22, 0.9, mat('#1d1d1f'), 0, y + 0.5, 0, neck); const b = box(1.2, 0.06, 1.2, mat('#1d1d1f'), 0, y + 0.64, 0, neck); b.rotation.y = Math.PI / 4; const tassel = new THREE.Group(); tassel.position.set(0, y + 0.68, 0); neck.add(tassel); box(0.04, 0.04, 0.6, mat('#ffd400'), 0, 0, 0.3, tassel); box(0.08, 0.3, 0.08, mat('#ffd400'), 0, -0.15, 0.6, tassel); anim.push((t) => { tassel.rotation.y = Math.sin(t * 2) * 0.3; }); break; }
    case 'starcrown': { // vương miện tinh tú: vàng + ngọc phát sáng + ngôi sao xoay phía trên
      const gd = mat('#ffcf33', { metalness: 0.35, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.35 }); box(0.9, 0.2, 0.88, gd, 0, y + 0.52, 0, neck); box(0.94, 0.05, 0.92, mat('#fff8e1', { metalness: 0.6 }), 0, y + 0.43, 0, neck);
      for (const [x, z, h] of [[-0.37, 0.37, 0.3], [0, 0.39, 0.44], [0.37, 0.37, 0.3], [-0.37, -0.37, 0.3], [0.37, -0.37, 0.3], [0, -0.39, 0.36], [-0.39, 0, 0.36], [0.39, 0, 0.36]]) { const sp = part(new THREE.ConeGeometry(0.09, h, 4), gd, x, y + 0.62 + h / 2, z, neck); sp.rotation.y = Math.PI / 4; }
      const gem = (c, x, z) => part(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.1 }), x, y + 0.53, z, neck);
      gem('#e53935', 0, 0.45); gem('#2979ff', -0.3, 0.45); gem('#00e676', 0.3, 0.45); gem('#e040fb', 0, -0.45); gem('#2979ff', 0.46, 0); gem('#e040fb', -0.46, 0);
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: '#fff59d', emissive: '#ffd400', emissiveIntensity: 1.2 })); st.scale.set(1, 1.5, 0.4); neck.add(st);
      anim.push((t) => { st.position.set(0, y + 1.25 + Math.sin(t * 2) * 0.06, 0); st.rotation.y = t * 1.8; }); break; }
    case 'crown': { const g = mat('#ffcc00', { metalness: 0.5, roughness: 0.35 }); box(0.86, 0.16, 0.84, g, 0, y + 0.52, 0, neck); for (const [x, z] of [[-0.36, 0.36], [0, 0.36], [0.36, 0.36], [-0.36, -0.36], [0.36, -0.36]]) box(0.14, 0.22, 0.14, g, x, y + 0.68, z, neck); box(0.12, 0.12, 0.04, mat('#e53935'), 0, y + 0.52, 0.43, neck); break; }
    case 'pirate': { const k = mat('#1d1d1f'); box(0.96, 0.36, 0.92, k, 0, y + 0.5, 0, neck); const br = box(1.5, 0.3, 0.5, k, 0, y + 0.66, 0, neck); br.rotation.x = -0.25; box(0.2, 0.2, 0.04, mat('#ffffff'), 0, y + 0.62, 0.48, neck); break; }
    case 'bucket': cyl(0.46, 0.46, 0.3, 40, m, 0, y + 0.5, 0); cyl(0.62, 0.66, 0.05, 40, m, 0, y + 0.37, 0); break;
    case 'bandana': { part(geo('bandana', () => soft(0.99, 0.94, 0.97, 2.3, undefined, (v) => { if (v.y < 0) v.y *= 0.05; })), m, 0, y + 0.29, -0.01, neck); const k = box(0.16, 0.26, 0.06, m, 0.1, y + 0.24, -0.47, neck); k.rotation.z = 0.5; for (let i = 0; i < 6; i++) box(0.05, 0.05, 0.02, mat('#ffffff'), -0.3 + i * 0.12, y + 0.4, 0.475 - Math.abs(i - 2.5) ** 2 * 0.022, neck); break; }
    case 'antlers': { const b = mat('#8d6e63'); for (const s of [-1, 1]) { const a = box(0.07, 0.5, 0.07, b, 0.26 * s, y + 0.7, 0, neck); a.rotation.z = -0.35 * s; for (const [dx, dy] of [[0.12, 0.78], [0.18, 0.62]]) { const t = box(0.05, 0.2, 0.05, b, (0.26 + dx) * s, y + dy, 0, neck); t.rotation.z = -1.0 * s; } } part(new THREE.SphereGeometry(0.08, 16, 12), mat('#e53935', { emissive: '#e53935', emissiveIntensity: 0.4 }), 0, y - 0.04, 0.47, neck); break; }
    case 'fox': for (const s of [-1, 1]) { const e = cone(0.2, 0.42, 20, m, y + 0.62); e.position.x = 0.28 * s; e.rotation.z = -0.25 * s; const i = cone(0.12, 0.27, 20, mat('#ffffff'), y + 0.6); i.position.set(0.28 * s, y + 0.6, 0.07); i.rotation.z = -0.25 * s; } break;
    case 'catheadset': { const k = mat('#f8bbd0'); box(0.1, 0.12, 0.9, k, 0, y + 0.5, 0, neck).rotation.z = Math.PI / 2; for (const s of [-1, 1]) { cyl(0.2, 0.2, 0.12, 40, k, 0.48 * s, y + 0.06, 0).rotation.z = Math.PI / 2; const e = cone(0.14, 0.26, 20, mat('#ff80ab'), y + 0.66); e.position.x = 0.26 * s; } break; }
    case 'headband': part(geo('hband', () => new THREE.TorusGeometry(0.455, 0.045, 8, 40).rotateX(Math.PI / 2).scale(1, 1.6, 0.97)), m, 0, y + 0.3, 0, neck); break;
    case 'bow': { for (const s of [-1, 1]) { const w = box(0.26, 0.22, 0.08, m, 0.16 * s, y + 0.62, -0.1, neck); w.rotation.z = 0.3 * s; } box(0.1, 0.12, 0.1, mat(darker(L.hatColor, 0.75)), 0, y + 0.62, -0.1, neck); break; }
    case 'beret': { const b = part(geo('beret', () => soft(1.12, 0.3, 1.08, 2.2, 10)), m, 0.08, y + 0.47, -0.03, neck); b.rotation.z = -0.2; part(new THREE.CylinderGeometry(0.02, 0.03, 0.1, 24), m, 0.11, y + 0.64, -0.03, neck); break; }
    case 'sunhat': cyl(0.95, 0.95, 0.04, 40, m, 0, y + 0.44, 0); cyl(0.46, 0.48, 0.3, 40, m, 0, y + 0.6, 0); cyl(0.49, 0.49, 0.08, 40, mat('#ff7eb6'), 0, y + 0.5, 0); break;
    case 'cowboy': { const br = cyl(0.85, 0.85, 0.05, 40, m, 0, y + 0.46, 0); br.scale.z = 0.8; cyl(0.4, 0.46, 0.36, 40, m, 0, y + 0.66, 0); cyl(0.47, 0.47, 0.07, 40, mat(darker(L.hatColor, 0.6)), 0, y + 0.52, 0); break; }
    case 'tiara': case 'royal': { const g = mat(L.hat === 'royal' ? '#ffcc00' : '#e0e0f0', { metalness: 0.7, roughness: 0.25 }); const big = L.hat === 'royal'; cyl(0.47, 0.47, big ? 0.16 : 0.06, 40, g, 0, y + 0.48, 0); for (let i = 0; i < (big ? 8 : 5); i++) { const a = big ? (i / 8) * Math.PI * 2 : (i - 2) * 0.35 + Math.PI / 2; const sp = part(new THREE.ConeGeometry(0.06, big ? 0.24 : 0.16 + (i === 2 ? 0.1 : 0), 4), g, Math.cos(a) * 0.45, y + (big ? 0.66 : 0.58), Math.sin(a) * 0.45, neck); sp.userData.k = 1; } part(new THREE.OctahedronGeometry(0.07, 0), mat(big ? '#e53935' : '#7fd4ff', { emissive: big ? '#e53935' : '#7fd4ff', emissiveIntensity: 0.5 }), 0, y + 0.52, 0.48, neck); if (big) part(new THREE.SphereGeometry(0.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#b71c1c'), 0, y + 0.52, 0, neck); break; }
    case 'viking': { const s = mat('#9aa0a6', { metalness: 0.5, roughness: 0.4 }); const h = part(new THREE.SphereGeometry(0.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), s, 0, y + 0.18, 0, neck); h.scale.y = 1; box(1.0, 0.14, 0.98, mat('#8d6e63'), 0, y + 0.22, 0, neck); for (const sd of [-1, 1]) { const hn = part(new THREE.ConeGeometry(0.12, 0.6, 6), mat('#fff8e1'), 0.62 * sd, y + 0.6, 0, neck); hn.rotation.z = -0.9 * sd; } break; }
  }
}

function addAcc(body, head, L, anim) {
  const neck = new THREE.Group(); head.add(neck); // kính, má hồng… thu lại theo khuôn mặt tròn
  if (['glasses', 'shades', 'aviator', 'heartglass', 'starglass', 'vr', 'goggles', 'blush', 'freckles', 'bandaid', 'roundglass', 'pixelglass'].includes(L.acc)) { neck.scale.x = 0.84; neck.position.z = ['blush', 'freckles', 'bandaid'].includes(L.acc) ? -0.065 : 0; }
  const y = 0.42;
  switch (L.acc) {
    case 'glasses': { const k = mat('#1d1d1f'); box(0.26, 0.04, 0.04, k, -0.2, y + 0.12, 0.42, neck); box(0.26, 0.04, 0.04, k, 0.2, y + 0.12, 0.42, neck); box(0.26, 0.04, 0.04, k, -0.2, y - 0.06, 0.42, neck); box(0.26, 0.04, 0.04, k, 0.2, y - 0.06, 0.42, neck); for (const x of [-0.33, -0.07, 0.07, 0.33]) box(0.04, 0.2, 0.04, k, x, y + 0.03, 0.42, neck); break; }
    case 'shades': case 'aviator': { // kính râm thật: mắt kính bo tròn, tròng đen ánh xanh, vệt phản chiếu, gọng & càng kính ra tai
      const av = L.acc === 'aviator', c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
      const lens = (cx) => { g.beginPath(); if (av) { g.moveTo(cx - 46, 22); g.quadraticCurveTo(cx, 8, cx + 46, 20); g.quadraticCurveTo(cx + 52, 62, cx + 14, 82); g.quadraticCurveTo(cx - 30, 92, cx - 46, 56); g.closePath(); } else { g.moveTo(cx - 50, 18); g.lineTo(cx + 50, 18); g.quadraticCurveTo(cx + 54, 62, cx + 30, 78); g.lineTo(cx - 32, 78); g.quadraticCurveTo(cx - 54, 62, cx - 50, 18); g.closePath(); } };
      for (const cx of [70, 186]) {
        lens(cx); const gr = g.createLinearGradient(0, 10, 0, 90); gr.addColorStop(0, av ? '#3a2a12' : '#0b0f14'); gr.addColorStop(0.55, av ? '#5b3f1c' : '#1b2833'); gr.addColorStop(1, av ? '#8a6a3a' : '#33506a'); g.fillStyle = gr; g.fill();
        g.lineWidth = av ? 4 : 9; g.strokeStyle = av ? '#d4af37' : '#111111'; g.stroke();
        g.save(); lens(cx); g.clip(); g.fillStyle = 'rgba(255,255,255,0.32)'; g.beginPath(); g.moveTo(cx - 40, 70); g.lineTo(cx - 18, 70); g.lineTo(cx + 26, 18); g.lineTo(cx + 6, 18); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(cx + 14, 18, 8, 60); g.restore();
      }
      g.strokeStyle = av ? '#d4af37' : '#111111'; g.lineWidth = av ? 4 : 8; g.beginPath(); g.moveTo(118, av ? 24 : 26); g.quadraticCurveTo(128, av ? 16 : 22, 138, av ? 24 : 26); g.stroke(); if (av) { g.beginPath(); g.moveTo(24, 22); g.lineTo(232, 22); g.stroke(); }
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.345), new THREE.MeshBasicMaterial({ map: canvasTex(c, false), transparent: true })); p.position.set(0, y + 0.05, 0.43); p.userData.noShadow = true; neck.add(p);
      const fm = mat(av ? '#d4af37' : '#111111', { metalness: av ? 0.7 : 0.1, roughness: 0.3 });
      for (const sd of [-1, 1]) { box(0.035, 0.05, 0.46, fm, sd * 0.425, y + 0.13, 0.2, neck); box(0.04, 0.09, 0.05, fm, sd * 0.425, y + 0.08, -0.04, neck); } // càng kính vòng ra sau tai
      break;
    }
    case 'roundglass': { const k = mat(L.hatColor === '#ffffff' ? '#8a5a2b' : L.hatColor, { metalness: 0.2, roughness: 0.35 }); for (const s of [-1, 1]) { const r = part(new THREE.TorusGeometry(0.15, 0.026, 10, 28), k, 0.2 * s, y + 0.03, 0.44, neck); r.userData.noShadow = true; box(0.03, 0.03, 0.44, k, 0.4 * s, y + 0.08, 0.2, neck); } box(0.1, 0.03, 0.03, k, 0, y + 0.06, 0.45, neck); break; }
    case 'pixelglass': { const k = mat('#15151b'), w = mat('#ffffff'); box(0.86, 0.06, 0.05, k, 0, y + 0.14, 0.45, neck); for (const s of [-1, 1]) { box(0.32, 0.12, 0.05, k, 0.21 * s, y + 0.06, 0.45, neck); box(0.2, 0.06, 0.05, k, 0.21 * s, y - 0.02, 0.45, neck); box(0.05, 0.05, 0.012, w, 0.13 * s + 0.02, y + 0.08, 0.478, neck); box(0.05, 0.05, 0.012, w, 0.13 * s + 0.07, y + 0.03, 0.478, neck); box(0.03, 0.05, 0.44, k, 0.42 * s, y + 0.13, 0.22, neck); } break; }
    case 'heartglass': case 'starglass': {
      const c = document.createElement('canvas'); c.width = 128; c.height = 48; const g = c.getContext('2d');
      g.fillStyle = L.acc === 'heartglass' ? '#ff3b6b' : '#ffcc00';
      const heart = (x) => { g.beginPath(); g.moveTo(x, 42); g.bezierCurveTo(x - 30, 22, x - 18, -4, x, 14); g.bezierCurveTo(x + 18, -4, x + 30, 22, x, 42); g.fill(); };
      const star = (x) => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 10 : 23, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, 26 + Math.sin(a) * r); } g.fill(); };
      (L.acc === 'heartglass' ? heart : star)(34); (L.acc === 'heartglass' ? heart : star)(94); g.fillRect(52, 18, 24, 5);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshBasicMaterial({ map: canvasTex(c, false), transparent: true })); p.position.set(0, y + 0.06, 0.43); p.userData.noShadow = true; neck.add(p); break;
    }
    case 'khansoc': case 'khantam': case 'chuong': { const tam = L.acc === 'khantam', ch = L.acc === 'chuong', c = L.hatColor, M = ch ? mat('#c9423a') : mat(c); part(geo('kq' + ch, () => new THREE.TorusGeometry(0.3, ch ? 0.045 : 0.09, 12, 36).rotateX(Math.PI / 2).scale(1.08, 1, 0.84)), M, 0, 1.83, 0, body); if (ch) { const g = mat('#e3b04a', { metalness: 0.45, roughness: 0.3 }); part(geo('kqC', () => new THREE.SphereGeometry(0.105, 18, 14)), g, 0, 1.72, 0.32, body); part(geo('kqV', () => new THREE.TorusGeometry(0.105, 0.016, 8, 24).rotateX(Math.PI / 2)), mat('#a9762a'), 0, 1.71, 0.32, body); part(geo('kqL', () => new THREE.SphereGeometry(0.03, 8, 6)), mat('#5a3c14'), 0, 1.64, 0.35, body); } else if (tam) { const s = new THREE.Shape(); s.moveTo(-0.36, 0); s.quadraticCurveTo(0, 0.1, 0.36, 0); s.lineTo(0, -0.42); s.closePath(); part(geo('kqT', () => new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.012, bevelSegments: 2 })), M, 0, 1.8, 0.3, body).rotation.x = -0.12; for (const [dx, dy] of [[-0.12, -0.08], [0.12, -0.08], [0, -0.2]]) part(geo('kqd', () => new THREE.SphereGeometry(0.028, 8, 6)), mat('#ffffff'), dx, 1.79 + dy, 0.35, body); } else { const d = box(0.2, 0.52, 0.08, M, 0.22, 1.55, 0.31, body); d.rotation.z = -0.08; for (const k of [0, 1, 2]) box(0.206, 0.06, 0.086, mat('#ffffff'), 0.215 + k * 0.006, 1.68 - k * 0.14, 0.312, body); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; part(geo('kqs', () => new THREE.TorusGeometry(0.093, 0.022, 8, 16)), mat('#ffffff'), Math.sin(a) * 0.324, 1.83, Math.cos(a) * 0.252, body).rotation.y = a + Math.PI / 2; } } break; }
    case 'scarf': box(1.0, 0.18, 0.56, mat(L.hatColor), 0, 1.84, 0, body); box(0.22, 0.5, 0.08, mat(L.hatColor), 0.24, 1.55, 0.28, body); break;
    case 'bowtie': { const r = mat('#e53935'); box(0.2, 0.18, 0.06, r, -0.12, 1.76, 0.27, body).rotation.z = 0.3; box(0.2, 0.18, 0.06, r, 0.12, 1.76, 0.27, body).rotation.z = -0.3; box(0.08, 0.08, 0.08, r, 0, 1.76, 0.28, body); break; }
    case 'necklace': { const gld = mat('#ffcc00', { metalness: 0.6, roughness: 0.3 }); for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; box(0.07, 0.07, 0.07, gld, Math.sin(a) * 0.32, 1.78 - Math.cos(a) * 0.14, 0.27, body); } box(0.14, 0.14, 0.06, mat('#40e0d0'), 0, 1.6, 0.28, body); break; }
    case 'mask': part(geo('mask', () => soft(0.72, 0.36, 0.5, 2.6, 9)), mat('#e3f2fd'), 0, y - 0.17, 0.2, neck); for (const s of [-1, 1]) { const e = part(geo('maskE', () => new THREE.TorusGeometry(0.15, 0.012, 6, 20, Math.PI)), mat('#ffffff'), 0.4 * s, y - 0.1, 0.12, neck); e.rotation.y = Math.PI / 2; } break;
    case 'mustache': { const k = mat(L.hairColor); box(0.2, 0.08, 0.05, k, -0.11, y - 0.08, 0.42, neck).rotation.z = 0.25; box(0.2, 0.08, 0.05, k, 0.11, y - 0.08, 0.42, neck).rotation.z = -0.25; break; }
    case 'medal': { box(0.06, 0.4, 0.04, mat('#1e88e5'), -0.12, 1.62, 0.26, body).rotation.z = 0.35; box(0.06, 0.4, 0.04, mat('#e53935'), 0.12, 1.62, 0.26, body).rotation.z = -0.35; const md = part(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 24), mat('#ffcc00', { metalness: 0.6, roughness: 0.3 }), 0, 1.4, 0.28, body); md.rotation.x = Math.PI / 2; break; }
    case 'freckles': for (const s of [-1, 1]) for (const [dx, dy] of [[0.24, -0.04], [0.31, -0.08], [0.27, -0.12], [0.35, -0.02]]) box(0.03, 0.03, 0.02, mat('#a1665e'), dx * s, y + dy, 0.425, neck); break;
    case 'bandaid': { const b = box(0.22, 0.07, 0.02, mat('#f5c99c'), 0.26, y - 0.04, 0.425, neck); b.rotation.z = 0.4; break; }
    case 'vr': { box(0.82, 0.3, 0.2, mat('#eceff1'), 0, y + 0.06, 0.48, neck); box(0.7, 0.18, 0.02, mat('#263238', { emissive: '#00b8d4', emissiveIntensity: 0.6 }), 0, y + 0.06, 0.59, neck); box(0.9, 0.08, 0.9, mat('#37474f'), 0, y + 0.06, 0, neck); break; }
    case 'blush': for (const s of [-1, 1]) box(0.14, 0.07, 0.02, mat('#ff8fb0'), 0.28 * s, y - 0.08, 0.42, neck); break;
    case 'earring': for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.05, 16, 12), mat('#ffcc00', { metalness: 0.7, roughness: 0.25 }), 0.46 * s, y - 0.22, 0.04, neck); break;
    case 'pearl': { const pm = mat('#fbf8f0', { roughness: 0.25 }); for (let i = 0; i < 9; i++) { const a = -1.0 + i * 0.25; part(new THREE.SphereGeometry(0.05, 16, 12), pm, Math.sin(a) * 0.32, 1.8 - Math.cos(a) * 0.14, 0.27, body); } break; }
    case 'goggles': { box(0.9, 0.06, 0.88, mat('#1d1d1f'), 0, y + 0.3, 0, neck); for (const s of [-1, 1]) { box(0.28, 0.2, 0.06, mat('#29b6f6', { metalness: 0.3, roughness: 0.2 }), 0.2 * s, y + 0.3, 0.44, neck); } break; }
    case 'monocle': { const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 16), mat('#ffcc00', { metalness: 0.7 })); r.position.set(0.2, y + 0.04, 0.43); neck.add(r); box(0.015, 0.4, 0.015, mat('#ffcc00'), 0.3, y - 0.18, 0.43, neck); break; }
    case 'halo': { const h = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 20), new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffcc00', emissiveIntensity: 0.8 })); h.rotation.x = Math.PI / 2; h.position.set(0, y + 0.85, 0); neck.add(h); anim.push((t) => { h.position.y = y + 0.85 + Math.sin(t * 2) * 0.04; }); break; }
  }
}

// ---------- đồ sau lưng: ba lô, đàn, áo choàng, các loại cánh, ba lô phản lực ----------
// cánh = bay được (vỗ cánh khi nhảy, giữ Space để lượn); cánh hiếm (PRO) vỗ được nhiều lần hơn → bay cao hơn
export const WINGS = ['butterfly', 'fairy', 'angel', 'bat', 'dragon', 'rainbow', 'bee', 'leaf', 'swan', 'phoenix', 'crystal', 'mecha', 'neon', 'starwing', 'seraph', 'aurora', 'cosmos'];
export const WING_PRO = ['dragon', 'rainbow', 'phoenix', 'crystal', 'mecha', 'neon', 'starwing', 'seraph', 'aurora', 'cosmos'];
function wingShape(kind) {
  const s = new THREE.Shape();
  if (kind === 'leaf') { s.moveTo(0, 0); s.bezierCurveTo(0.4, 0.75, 1.2, 0.75, 1.55, 0.2); s.bezierCurveTo(1.1, -0.35, 0.4, -0.35, 0, 0); }
  else if (kind === 'crystal') { s.moveTo(0, 0); s.lineTo(0.5, 0.9); s.lineTo(1.0, 0.6); s.lineTo(1.5, 0.95); s.lineTo(1.3, 0.2); s.lineTo(1.0, -0.2); s.lineTo(0.6, -0.65); s.lineTo(0.35, -0.2); s.lineTo(0, 0); }
  else if (kind === 'butterfly' || kind === 'fairy' || kind === 'bee' || kind === 'neon' || kind === 'aurora') { s.moveTo(0, 0); s.bezierCurveTo(0.3, 0.9, 1.3, 1.1, 1.15, 0.35); s.bezierCurveTo(1.1, 0.05, 0.6, 0, 0, 0); s.bezierCurveTo(0.5, -0.1, 0.95, -0.4, 0.75, -0.75); s.bezierCurveTo(0.5, -0.95, 0.15, -0.5, 0, 0); }
  else if (kind === 'bat' || kind === 'dragon' || kind === 'mecha') { s.moveTo(0, 0); s.lineTo(0.35, 0.55); s.lineTo(1.6, 0.75); s.lineTo(1.45, 0.25); s.lineTo(1.15, 0.05); s.lineTo(1.05, -0.35); s.lineTo(0.7, -0.15); s.lineTo(0.45, -0.5); s.lineTo(0.2, -0.2); s.lineTo(0, 0); }
  else { s.moveTo(0, 0); s.bezierCurveTo(0.2, 0.7, 1.2, 1.1, 1.6, 0.9); s.bezierCurveTo(1.4, 0.5, 1.2, 0.1, 0.9, -0.5); s.bezierCurveTo(0.6, -0.4, 0.3, -0.3, 0, 0); }
  return s;
}
function wingTex(kind, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const lin = (stops, x1 = 128, y1 = 128) => { const gr = g.createLinearGradient(0, 0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); };
  if (kind === 'seraph') { lin(['#fffdf0', '#ffe082', '#ffb300', '#ff8f00'], 128, 0);  g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 14; i++) g.fillRect((i * 37) % 128, (i * 61) % 128, 2, 2); }
  else if (kind === 'aurora') { lin(['#00e5ff', '#69f0ae', '#b388ff', '#ff80ab'], 128, 40); g.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#00e5ff'; g.beginPath(); g.ellipse(20 + i * 20, 64, 6, 70, 0.3, 0, 7); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(2, 2, 124, 124); }
  else if (kind === 'cosmos') { lin(['#05001a', '#311b92', '#880e4f']); const nb = g.createRadialGradient(80, 50, 4, 80, 50, 60); nb.addColorStop(0, 'rgba(255,128,171,.85)'); nb.addColorStop(1, 'rgba(255,128,171,0)'); g.fillStyle = nb; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 90; i++) { g.fillStyle = ['#ffffff', '#ffd54f', '#80d8ff'][i % 3]; const r = i % 11 ? 1 : 2.5; const h = (k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return (v - Math.floor(v)) * 128; }; g.beginPath(); g.arc(h(1), h(2), r, 0, 7); g.fill(); } g.strokeStyle = 'rgba(179,136,255,.9)'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 124); }
  else if (kind === 'rainbow') { const cs = ['#ff5252', '#ff9800', '#ffd400', '#69f0ae', '#40c4ff', '#7c4dff']; cs.forEach((x, i) => { g.fillStyle = x; g.fillRect(0, i * 22, 128, 22); }); }
  else if (kind === 'phoenix') { const gr = g.createLinearGradient(0, 128, 128, 0); gr.addColorStop(0, '#ffeb3b'); gr.addColorStop(0.5, '#ff6d00'); gr.addColorStop(1, '#d50000'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);  }
  else if (kind === 'swan') { g.fillStyle = '#fbfbff'; g.fillRect(0, 0, 128, 128);  }
  else if (kind === 'starwing') { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#1a1a5e'); gr.addColorStop(1, '#6a1b9a'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 60; i++) { g.fillStyle = i % 5 ? '#ffffff' : '#ffd54f'; g.fillRect((i * 53) % 128, (i * 97) % 128, i % 7 ? 2 : 4, i % 7 ? 2 : 4); } }
  else if (kind === 'crystal') { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#e1f5fe'); gr.addColorStop(0.5, '#80deea'); gr.addColorStop(1, '#b388ff'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 64); g.lineTo(128, i * 26); g.stroke(); } }
  else if (kind === 'leaf') { g.fillStyle = col === '#ffffff' ? '#66bb6a' : col; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#2e7d32'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke(); g.lineWidth = 2; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(i * 18, 64); g.lineTo(i * 18 + 14, 30); g.moveTo(i * 18, 64); g.lineTo(i * 18 + 14, 98); g.stroke(); } }
  else if (kind === 'bee') { g.fillStyle = 'rgba(225,245,255,1)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#90a4ae'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, 64); g.lineTo(128, i * 32); g.stroke(); } }
  else if (kind === 'neon') { g.fillStyle = '#120024'; g.fillRect(0, 0, 128, 128); g.lineWidth = 6; g.strokeStyle = col === '#ffffff' ? '#00e5ff' : col; g.strokeRect(5, 5, 118, 118); g.strokeStyle = '#ff4081'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 64); g.lineTo(128, 16 + i * 32); g.stroke(); } }
  else if (kind === 'mecha') { g.fillStyle = '#90a4ae'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#607d8b'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32 + 14, 128, 4); g.fillStyle = '#00e5ff'; for (let i = 0; i < 4; i++) g.fillRect(10 + i * 30, 0, 4, 128); }
  else if (kind === 'butterfly') { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = darker(col, 0.55); g.lineWidth = 6; g.strokeStyle = '#1d1d1f'; g.strokeRect(3, 3, 122, 122); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffffff' : darker(col, 0.6); g.beginPath(); g.arc(20 + i * 18, 30 + (i % 3) * 30, 9, 0, 7); g.fill(); } }
  else if (kind === 'angel') { g.fillStyle = col; g.fillRect(0, 0, 128, 128);  }
  else { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.strokeStyle = darker(col, 0.6); g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, 64); g.lineTo(128, i * 32); g.stroke(); } }
  const t = canvasTex(c, false); return t;
}
function addBack(body, L, anim) {
  const col = L.backColor;
  switch (L.back) {
    case 'bag': box(0.8, 0.8, 0.32, mat(darker(L.topColor === '#ffffff' ? '#1e88e5' : L.topColor, 0.6)), 0, 1.35, -0.42, body); box(0.6, 0.3, 0.08, mat('#ffd400'), 0, 1.2, -0.6, body); return;
    case 'basket': { const w = mat('#c79058'); part(new THREE.CylinderGeometry(0.42, 0.3, 0.9, 24), w, 0, 1.45, -0.6, body); for (const [x, c] of [[-0.15, '#ff7043'], [0.12, '#66bb6a'], [0, '#ffd400']]) part(new THREE.SphereGeometry(0.16, 16, 12), mat(c), x, 1.95, -0.6, body); return; }
    case 'guitar': { const g = new THREE.Group(); g.position.set(0, 1.3, -0.4); g.rotation.z = 0.6; body.add(g); part(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24).rotateX(Math.PI / 2), mat(col === '#ffffff' ? '#e65100' : col), 0, -0.2, 0, g); part(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 24).rotateX(Math.PI / 2), mat(col === '#ffffff' ? '#e65100' : col), 0, 0.2, 0, g); box(0.1, 0.9, 0.08, mat('#5d4037'), 0, 0.75, 0, g); box(0.18, 0.2, 0.08, mat('#3e2723'), 0, 1.25, 0, g); return; }
    case 'cape': { const g = new THREE.Group(); g.position.set(0, 1.85, -0.27); body.add(g); const c = part(geo('cape', capeGeo), mat(col === '#ffffff' ? '#c62828' : col, { side: THREE.DoubleSide, roughness: 0.85 }), 0, -0.79, -0.06, g); c.userData.noShadow = false; anim.push((t, u) => { g.rotation.x = 0.08 + Math.min(1, u.speed) * 0.5 + Math.sin(t * 6) * 0.04 * (0.3 + u.speed); }); return; }
    case 'jetpack': {
      const s = mat('#b0bec5', { metalness: 0.6, roughness: 0.35 }), r = mat(col === '#ffffff' ? '#e53935' : col);
      for (const x of [-0.24, 0.24]) { part(new THREE.CylinderGeometry(0.19, 0.19, 0.8, 24), s, x, 1.4, -0.45, body); part(new THREE.ConeGeometry(0.19, 0.25, 10), r, x, 1.92, -0.45, body); part(new THREE.CylinderGeometry(0.12, 0.16, 0.14, 24), mat('#37474f'), x, 0.94, -0.45, body); }
      const fl = []; for (const x of [-0.24, 0.24]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 8), new THREE.MeshBasicMaterial({ color: '#ffb300', transparent: true, opacity: 0.85 })); f.rotation.x = Math.PI; f.position.set(x, 0.58, -0.45); f.userData.noShadow = true; body.add(f); fl.push(f); }
      anim.push((t, u) => { const on = u.fly ? 1 : 0; fl.forEach((f, i) => { f.visible = on > 0; f.scale.set(1, 0.7 + Math.sin(t * 40 + i) * 0.3, 1); }); }); return;
    }
    case 'teddy': { const b = mat(col === '#ffffff' ? '#a1887f' : col), g = new THREE.Group(); g.position.set(0, 1.45, -0.5); body.add(g); part(new THREE.SphereGeometry(0.32, 16, 12), b, 0, 0, 0, g); part(new THREE.SphereGeometry(0.24, 16, 12), b, 0, 0.42, 0.02, g); for (const s of [-1, 1]) { part(new THREE.SphereGeometry(0.09, 16, 12), b, 0.17 * s, 0.62, 0, g); part(new THREE.SphereGeometry(0.11, 16, 12), b, 0.3 * s, 0.05, 0.12, g); } part(new THREE.SphereGeometry(0.08, 16, 12), mat('#d7ccc8'), 0, 0.38, -0.2, g); return; }
    case 'shell': { const g = new THREE.Group(); g.position.set(0, 1.35, -0.4); g.rotation.x = -Math.PI / 2; body.add(g); const sh = part(new THREE.SphereGeometry(0.62, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#558b2f', { flatShading: true }), 0, 0, 0, g); sh.scale.set(1, 0.55, 1.15); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; part(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 6), mat('#8bc34a'), Math.cos(a) * 0.33, 0.28, Math.sin(a) * 0.38, g); } return; }
    case 'satchel': { const c = mat(col === '#ffffff' ? '#c0563b' : col, { roughness: 0.75 }), d = mat(darker(col === '#ffffff' ? '#c0563b' : col, 0.72)), g = new THREE.Group(); g.position.set(0, 1.36, -0.46); body.add(g); part(geo('satB', () => soft(0.82, 0.66, 0.3, 5)), c, 0, 0, 0, g); part(geo('satF', () => soft(0.84, 0.4, 0.06, 5)), d, 0, 0.13, -0.16, g); for (const s of [-1, 1]) { box(0.08, 0.34, 0.03, mat('#f2d9a0'), 0.22 * s, 0.02, -0.2, g); box(0.11, 0.08, 0.03, mat('#ffc53d', { metalness: 0.5 }), 0.22 * s, -0.1, -0.215, g); } part(new THREE.TorusGeometry(0.12, 0.03, 8, 18, Math.PI), d, 0, 0.32, 0, g); return; }
    case 'turtlepack': { const g = new THREE.Group(); g.position.set(0, 1.36, -0.42); body.add(g); const sk = mat('#8fdc5f'), sh = mat('#2f9e62'), lt = mat('#a6d85a'); const s0 = part(new THREE.SphereGeometry(0.46, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), sh, 0, 0, 0, g); s0.rotation.x = -Math.PI / 2; s0.scale.set(1, 0.72, 1.08); const rim = part(new THREE.TorusGeometry(0.45, 0.055, 10, 32), mat('#ffe3a0'), 0, 0, 0, g); rim.scale.set(1, 1.08, 1); const hx = geo('hexP', () => new THREE.CylinderGeometry(0.13, 0.15, 0.05, 6).rotateX(-Math.PI / 2)); part(hx, lt, 0, 0, -0.32, g); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, h = part(hx, lt, Math.sin(a) * 0.27, Math.cos(a) * 0.29, -0.23, g); h.rotation.set(-Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0); }
      const hd = new THREE.Group(); hd.position.set(0, 0.62, -0.05); g.add(hd); part(new THREE.SphereGeometry(0.18, 18, 14), sk, 0, 0, 0, hd); for (const s of [-1, 1]) { part(new THREE.SphereGeometry(0.03, 10, 8), mat('#22180f'), 0.08 * s, 0.04, -0.155, hd); part(new THREE.SphereGeometry(0.1, 14, 10), sk, 0.42 * s, 0.24, 0, g); part(new THREE.SphereGeometry(0.1, 14, 10), sk, 0.38 * s, -0.36, 0, g); } anim.push((t) => { hd.rotation.z = Math.sin(t * 2.2) * 0.14; }); return; }
    case 'sword': { const g = new THREE.Group(); g.position.set(0, 1.45, -0.34); g.rotation.z = 0.7; body.add(g); box(0.1, 1.3, 0.04, mat('#cfd8dc', { metalness: 0.8, roughness: 0.2 }), 0, 0.2, 0, g); box(0.42, 0.08, 0.1, mat('#ffd54f', { metalness: 0.6 }), 0, -0.47, 0, g); box(0.08, 0.32, 0.08, mat('#5d4037'), 0, -0.68, 0, g); return; }
    case 'none': return;
  }
  // các loại cánh
  const kind = L.back, big = kind === 'cosmos' ? 1.55 : kind === 'seraph' ? 1.45 : kind === 'aurora' ? 1.25 : kind === 'dragon' || kind === 'phoenix' || kind === 'starwing' ? 1.35 : kind === 'angel' || kind === 'rainbow' || kind === 'swan' || kind === 'mecha' ? 1.15 : kind === 'bee' ? 0.6 : 0.95;
  const color = kind === 'dragon' ? (col === '#ffffff' ? '#43a047' : col) : kind === 'bat' ? (col === '#ffffff' ? '#3a2a4a' : col) : col;
  const op = kind === 'fairy' || kind === 'bee' ? 0.55 : kind === 'crystal' ? 0.72 : kind === 'aurora' ? 0.85 : 1;
  const m = new THREE.MeshStandardMaterial({ map: wingTex(kind, color), side: THREE.DoubleSide, transparent: op < 1, opacity: op, roughness: 0.6, emissive: kind === 'fairy' || kind === 'angel' ? new THREE.Color(color) : kind === 'phoenix' ? new THREE.Color('#ff6d00') : kind === 'neon' ? new THREE.Color('#ff4081') : kind === 'crystal' ? new THREE.Color('#80deea') : kind === 'starwing' ? new THREE.Color('#3949ab') : new THREE.Color('#000'), emissiveIntensity: kind === 'fairy' ? 0.35 : kind === 'angel' ? 0.12 : 0 });
  const SUPER = ['seraph', 'aurora', 'cosmos'].includes(kind); // đồ cấp siêu cao: tự phát sáng theo hoa văn
  if (SUPER) { m.emissiveMap = m.map; m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = kind === 'cosmos' ? 0.9 : 0.55; m.roughness = 0.35; }
  const FEATHER = ['angel', 'swan', 'seraph', 'phoenix', 'rainbow'].includes(kind); if (FEATHER) { m.vertexColors = true; m.emissiveIntensity *= 0.7; if (kind === 'phoenix') m.emissiveIntensity = 0.25; }
  const wgeo = FEATHER ? featherWing() : new THREE.ShapeGeometry(wingShape(kind), 10);
  // chuẩn hoá UV cho texture
  wgeo.computeBoundingBox(); const bb = wgeo.boundingBox, uv = wgeo.attributes.uv, pos = wgeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  const wings = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(0.12 * s, 1.55, -0.3); body.add(piv);
    const w = new THREE.Mesh(wgeo, m); w.scale.set(big * s, big, 1); w.castShadow = true; piv.add(w);
    if (kind === 'dragon' || kind === 'bat') { box(0.08, 0.08, 1.6 * big, mat(darker(color, 0.5)), 0.8 * big * s, 0.62 * big, 0, piv).rotation.set(0, Math.PI / 2, -0.15 * s); }
    wings.push([piv, s]);
    if (kind === 'seraph') { const w2 = new THREE.Mesh(wgeo, m); w2.scale.set(big * 0.62 * s, big * 0.62, 1); w2.position.set(0, -0.55, 0.04); w2.rotation.z = -0.35 * s; piv.add(w2); } // đôi cánh thứ hai
  }
  if (kind === 'aurora') { m.map.wrapS = THREE.RepeatWrapping; m.map.needsUpdate = true; }
  if (kind === 'aurora') anim.push((t) => { m.emissiveIntensity = 0.45 + Math.sin(t * 2.2) * 0.25; m.map.offset.x = (t * 0.05) % 1; });
  if (kind === 'cosmos') { // các hành tinh nhỏ bay vòng sau lưng
    const orb = new THREE.Group(); orb.position.set(0, 1.55, -0.55); body.add(orb);
    const pl = [['#ffd54f', 0.13, 0.95], ['#40c4ff', 0.09, 1.25], ['#ff80ab', 0.07, 0.7]].map(([c, r, d], i) => { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8 })); p.userData = { d, sp: 0.8 + i * 0.45, ph: i * 2.1 }; orb.add(p); return p; });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 6, 28), new THREE.MeshBasicMaterial({ color: '#ffe082' })); ring.rotation.x = 1.2; pl[0].add(ring);
    anim.push((t) => { for (const p of pl) { const a = t * p.userData.sp + p.userData.ph; p.position.set(Math.cos(a) * p.userData.d, Math.sin(a * 1.3) * 0.35 + 0.2, Math.sin(a) * 0.3 - 0.1); } });
  }
  const speedF = kind === 'bee' ? 22 : kind === 'butterfly' || kind === 'fairy' || kind === 'neon' ? 9 : kind === 'bat' ? 7 : 3.5, amp = kind === 'dragon' ? 0.35 : 0.28;
  anim.push((t, u) => { const f = u.fly ? 2.2 : 1; for (const [piv, s] of wings) piv.rotation.y = (0.45 + Math.sin(t * speedF * f) * amp * f) * s; });
}

// ======================= VÒNG HIỆU ỨNG DƯỚI CHÂN =======================
const AURA = {
  glow: { ring: 'glow', part: 'dot', n: 10, speed: 0.35, h: 1.6, size: 26, swirl: 0, add: true },
  sparkle: { ring: 'dots', part: 'spark', n: 16, speed: 0.45, h: 2.2, size: 30, swirl: 1, add: true, cols: ['#ffffff', '#fff59d', '#80deea'] },
  hearts: { ring: 'hearts', part: 'heart', n: 12, speed: 0.3, h: 2.6, size: 38, swirl: 0.5, cols: ['#ff3b6b', '#ff7eb6', '#ff8a80'] },
  leaves: { ring: 'leaf', part: 'leaf', n: 14, speed: 0.25, h: 2.4, size: 36, swirl: 2, cols: ['#43a047', '#7cb342', '#c0ca33'] },
  bubbles: { ring: 'water', part: 'bubble', n: 16, speed: 0.3, h: 3, size: 34, swirl: 0.3, cols: ['#b3e5fc', '#e1f5fe', '#80d8ff'] },
  stars: { ring: 'stars', part: 'star', n: 14, speed: 0.4, h: 2.8, size: 36, swirl: 1.5, cols: ['#ffd400', '#ffe066', '#ffffff'], add: true },
  ice: { ring: 'ice', part: 'snow', n: 18, speed: -0.25, h: 3, size: 32, swirl: 0.8, cols: ['#ffffff', '#b3e5fc', '#81d4fa'], add: true },
  fire: { ring: 'fire', part: 'flame', n: 26, speed: 0.9, h: 1.8, size: 44, swirl: 0.2, cols: ['#ff6d00', '#ffab00', '#ff3d00'], add: true },
  electric: { ring: 'electric', part: 'spark', n: 20, speed: 1.2, h: 2.4, size: 30, swirl: 4, cols: ['#40c4ff', '#ffffff', '#b388ff'], add: true },
  rainbow: { ring: 'rainbow', part: 'star', n: 18, speed: 0.4, h: 2.6, size: 32, swirl: 1.2, cols: ['#ff5252', '#ffd400', '#69f0ae', '#40c4ff', '#b388ff'], add: true },
  divine: { ring: 'rainbow', part: 'spark', n: 36, speed: 0.55, h: 3.8, size: 36, swirl: 2.6, cols: ['#ffd54f', '#ffffff', '#ff80ab', '#80d8ff'], add: true },
  pixels: { ring: 'pixels', part: 'pixel', n: 18, speed: 0.35, h: 2.4, size: 24, swirl: 0.6, cols: ['#4fd6c0', '#ffc53d', '#ff6f5b', '#54a8ff'] },
  notes: { ring: 'notes', part: 'note', n: 14, speed: 0.32, h: 2.8, size: 40, swirl: 1.4, cols: ['#ff85ab', '#ffc53d', '#54c0ff', '#a58aff'] },
  galaxy: { ring: 'galaxy', part: 'star', n: 30, speed: 0.2, h: 3.2, size: 28, swirl: 3, cols: ['#ffffff', '#b388ff', '#82b1ff', '#ff80ab'], add: true },
};
const TEXC = new Map();
function cachedTex(key, draw, size = 128) { if (TEXC.has(key)) return TEXC.get(key); const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = canvasTex(c, false); TEXC.set(key, t); return t; }
function ringTex(kind, col) {
  return cachedTex('ring:' + kind + col, (g, S) => {
    const cx = S / 2, R = S / 2;
    const rg = (stops) => { const gr = g.createRadialGradient(cx, cx, R * 0.5, cx, cx, R); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, S, S); };
    const ring = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cx, r, 0, 7); g.stroke(); };
    const around = (n, r, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; fn(cx + Math.cos(a) * r, cx + Math.sin(a) * r, a); } };
    const c = new THREE.Color(col), rgba = (a) => `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},${a})`;
    if (kind === 'glow') { rg([[0, 'rgba(0,0,0,0)'], [0.55, rgba(0.9)], [1, 'rgba(0,0,0,0)']]); }
    else if (kind === 'dots') { rg([[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(255,255,255,.4)'], [1, 'rgba(0,0,0,0)']]); g.fillStyle = '#fff'; around(16, R * 0.78, (x, y) => { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }); }
    else if (kind === 'hearts') { rg([[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(255,90,130,.45)'], [1, 'rgba(0,0,0,0)']]); g.fillStyle = '#ff3b6b'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; around(10, R * 0.8, (x, y) => g.fillText('♥', x, y)); }
    else if (kind === 'leaf') { ring(R * 0.8, 6, 'rgba(76,175,80,.75)'); g.fillStyle = '#7cb342'; around(12, R * 0.8, (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 9, 4, 0, 0, 7); g.fill(); g.restore(); }); }
    else if (kind === 'pixels') { const cs = ['#4fd6c0', '#ffc53d', '#ff6f5b', '#54a8ff']; for (let i = 0; i < 44; i++) { const a = i * 2.4, r = R * (0.62 + (i % 5) * 0.07); g.fillStyle = cs[i % 4]; g.fillRect(Math.round((cx + Math.cos(a) * r) / 5) * 5, Math.round((cx + Math.sin(a) * r) / 5) * 5, 5, 5); } }
    else if (kind === 'notes') { for (let i = 0; i < 5; i++) ring(R * (0.62 + i * 0.07), 1.6, 'rgba(255,255,255,.75)'); g.fillStyle = '#ffc53d'; around(9, R * 0.76, (x, y) => { g.beginPath(); g.ellipse(x, y, 5, 3.6, -0.4, 0, 7); g.fill(); }); }
    else if (kind === 'water') { rg([[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(79,195,247,.7)'], [0.8, 'rgba(225,245,254,.6)'], [1, 'rgba(0,0,0,0)']]); }
    else if (kind === 'stars') { rg([[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(255,212,0,.5)'], [1, 'rgba(0,0,0,0)']]); g.fillStyle = '#fff59d'; g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; around(12, R * 0.8, (x, y) => g.fillText('★', x, y)); }
    else if (kind === 'ice') { rg([[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(129,212,250,.7)'], [1, 'rgba(0,0,0,0)']]); g.strokeStyle = '#ffffff'; g.lineWidth = 2; around(8, R * 0.78, (x, y, a) => { g.beginPath(); for (let k = 0; k < 3; k++) { const b = a + (k * Math.PI) / 3; g.moveTo(x - Math.cos(b) * 6, y - Math.sin(b) * 6); g.lineTo(x + Math.cos(b) * 6, y + Math.sin(b) * 6); } g.stroke(); }); }
    else if (kind === 'fire') { rg([[0, 'rgba(0,0,0,0)'], [0.5, 'rgba(255,61,0,.85)'], [0.75, 'rgba(255,171,0,.8)'], [1, 'rgba(0,0,0,0)']]); }
    else if (kind === 'electric') { ring(R * 0.8, 3, 'rgba(64,196,255,.9)'); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = R * (0.8 + (i % 2 ? 0.08 : -0.08)); g.lineTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r); } g.stroke(); }
    else if (kind === 'rainbow') { ['#ff5252', '#ff9800', '#ffd400', '#69f0ae', '#40c4ff', '#7c4dff'].forEach((x, i) => ring(R * (0.62 + i * 0.06), 5, x)); }
    else if (kind === 'galaxy') { const gr = g.createRadialGradient(cx, cx, 0, cx, cx, R); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(124,77,255,.55)'); gr.addColorStop(0.75, 'rgba(41,121,255,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(255,128,171,.8)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 1.6 + k * 2.1, r = R * (0.35 + (i / 60) * 0.55); g.lineTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r); } g.stroke(); } g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const a = Math.random() * 7, r = R * (0.3 + Math.random() * 0.6); g.fillRect(cx + Math.cos(a) * r, cx + Math.sin(a) * r, 2, 2); } }
  }, 128);
}
function partTex(kind) {
  return cachedTex('p:' + kind, (g, S) => {
    const c = S / 2; g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    if (kind === 'dot' || kind === 'flame') { const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(kind === 'flame' ? 0.4 : 0.3, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    if (kind === 'spark') { g.beginPath(); g.moveTo(c, 2); g.quadraticCurveTo(c, c, S - 2, c); g.quadraticCurveTo(c, c, c, S - 2); g.quadraticCurveTo(c, c, 2, c); g.quadraticCurveTo(c, c, c, 2); g.fill(); }
    if (kind === 'heart') { g.beginPath(); g.moveTo(c, S * 0.85); g.bezierCurveTo(S * 0.05, S * 0.5, S * 0.2, S * 0.08, c, S * 0.3); g.bezierCurveTo(S * 0.8, S * 0.08, S * 0.95, S * 0.5, c, S * 0.85); g.fill(); }
    if (kind === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? S * 0.2 : S * 0.47, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill(); }
    if (kind === 'leaf') { g.beginPath(); g.ellipse(c, c, S * 0.44, S * 0.2, Math.PI / 4, 0, 7); g.fill(); }
    if (kind === 'bubble') { g.lineWidth = S * 0.08; g.beginPath(); g.arc(c, c, S * 0.4, 0, 7); g.stroke(); g.globalAlpha = 0.3; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(c - S * 0.14, c - S * 0.14, S * 0.08, 0, 7); g.fill(); }
    if (kind === 'pixel') g.fillRect(S * 0.2, S * 0.2, S * 0.6, S * 0.6);
    if (kind === 'note') { g.beginPath(); g.ellipse(S * 0.36, S * 0.76, S * 0.19, S * 0.14, -0.4, 0, 7); g.fill(); g.fillRect(S * 0.49, S * 0.14, S * 0.07, S * 0.62); g.beginPath(); g.moveTo(S * 0.52, S * 0.14); g.quadraticCurveTo(S * 0.6, S * 0.34, S * 0.8, S * 0.4); g.quadraticCurveTo(S * 0.74, S * 0.26, S * 0.56, S * 0.36); g.fill(); }
    if (kind === 'snow') { g.lineWidth = S * 0.07; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; g.beginPath(); g.moveTo(c - Math.cos(a) * S * 0.42, c - Math.sin(a) * S * 0.42); g.lineTo(c + Math.cos(a) * S * 0.42, c + Math.sin(a) * S * 0.42); g.stroke(); } }
  }, 64);
}
const PMAT = new Map(); // vật liệu hạt dùng chung theo loại – chỉ cần cập nhật thời gian một lần
export const auraClock = { value: 0 };
function partMat(kind, cfg) {
  const k = kind; if (PMAT.has(k)) return PMAT.get(k);
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: auraClock, uMap: { value: partTex(cfg.part) }, uH: { value: cfg.h }, uSpeed: { value: cfg.speed }, uSize: { value: cfg.size }, uSwirl: { value: cfg.swirl } },
    vertexShader: `attribute float aSeed; attribute float aPhase; attribute vec3 aCol; uniform float uTime, uH, uSpeed, uSize, uSwirl; varying float vA; varying vec3 vC;
      void main(){ float life = fract(uTime*abs(uSpeed) + aPhase); float y = uSpeed < 0.0 ? (1.0-life)*uH : life*uH; float ang = aSeed*6.2831 + uSwirl*life*3.0 + uTime*0.4;
        float r = 0.5 + 0.55*fract(aSeed*7.13); vec3 p = vec3(cos(ang)*r, y + 0.05, sin(ang)*r); vA = sin(3.1416*life); vC = aCol;
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_PointSize = uSize*(0.6+0.7*fract(aSeed*3.7))*(1.0-0.35*life)*(10.0/-mv.z); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; varying vec3 vC; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); float a = t.a*vA; if(a<0.03) discard; gl_FragColor = vec4(t.rgb*vC, a); }`,
    transparent: true, depthWrite: false, blending: cfg.add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  PMAT.set(k, m); return m;
}
export function makeAura(kind, col = '#ffe066') {
  const cfg = AURA[kind]; if (!cfg) return null;
  const g = new THREE.Group(); g.name = 'aura';
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: ringTex(cfg.ring, col), transparent: true, depthWrite: false, blending: cfg.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.renderOrder = 2; ring.userData.noShadow = true; g.add(ring);
  const n = cfg.n, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = new Float32Array(n), ph = new Float32Array(n), cl = new Float32Array(n * 3);
  const cols = (cfg.cols || [col]).map((x) => new THREE.Color(x));
  for (let i = 0; i < n; i++) { seed[i] = Math.random(); ph[i] = i / n + Math.random() * 0.05; const cc = cols[i % cols.length]; cl.set([cc.r, cc.g, cc.b], i * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1)); geo.setAttribute('aCol', new THREE.BufferAttribute(cl, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 3);
  const pts = new THREE.Points(geo, partMat(kind + (cfg.cols ? '' : col), cfg)); pts.renderOrder = 3; pts.frustumCulled = true; g.add(pts);
  g.userData.ring = ring; g.userData.spin = kind === 'galaxy' ? 0.8 : kind === 'electric' ? 2.5 : kind === 'fire' ? 0 : 0.6;
  g.userData.pulse = kind === 'glow' || kind === 'fire' || kind === 'electric';
  return g;
}

// ======================= XE =======================
function wheel(r, w, col, x, y, z, parent) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); part(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), mat('#263238'), 0, 0, 0, g); part(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 8).rotateZ(Math.PI / 2), mat(col), 0, 0, 0, g); box(w + 0.03, r * 1.6, 0.06, mat('#cfd8dc'), 0, 0, 0, g); g.userData.r = r; return g; }
// Trả về nhóm xe + thông số: seat (độ cao mông/đứng), mode: 'stand' | 'bike' | 'sit'
export function makeRide(kind, col, far = false) { // far: xe của bạn khác, dùng bản nhẹ (ridefx.js)
  const g = new THREE.Group(); g.name = 'ride';
  const c = mat(col), dk = mat(darker(col, 0.6)), metal = mat('#b0bec5', { metalness: 0.6, roughness: 0.35 }), wheels = [];
  let seat = 0, mode = 'stand', float = false;
  const model = !!MODEL_RIDES[kind], use = (m) => { g.traverse((o) => { if (o.isMesh && !o.userData.noShadow) o.castShadow = true; }); if (!far) dressRide(g, m.bb, !!MODEL_RIDES[kind].moto); }, mr = model && (far ? farRide(g, kind, col) : modelRide(g, kind, col, wheels));
  if (mr) { seat = mr.seat; mode = mr.mode; g.userData.rider = mr.rider; use(mr); }
  const small = SMALL_RIDES[kind] && SMALL_RIDES[kind](g, col, wheels); if (small) { seat = small.seat; mode = small.mode; g.userData.fork = small.fork; g.userData.pedal = small.pedal; dressRide(g, small.bb, true); if (kind === 'skate') g.userData.lampOf = null; }
  if (kind === 'cloud') { const w = mat('#ffffff', { roughness: 1 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; part(new THREE.IcosahedronGeometry(0.42 + (i % 2) * 0.1, 1), w, Math.cos(a) * 0.55, 0.35, Math.sin(a) * 0.7, g); } part(new THREE.IcosahedronGeometry(0.6, 1), w, 0, 0.45, 0, g); seat = 0.75; float = true; }
  if (kind === 'ufo') {
    part(new THREE.CylinderGeometry(0.6, 1.5, 0.35, 20), metal, 0, 0.5, 0, g); part(new THREE.CylinderGeometry(1.5, 0.9, 0.2, 20), c, 0, 0.25, 0, g);
    const dome = part(new THREE.SphereGeometry(0.85, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b3e5fc', transparent: true, opacity: 0.3, roughness: 0.05 }), 0, 0.66, 0, g); dome.userData.noShadow = true;
    const lights = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; lights.push(part(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd400' : '#40c4ff' }), Math.cos(a) * 1.3, 0.36, Math.sin(a) * 1.3, g)); }
    g.userData.lights = lights; seat = 0.68; float = true;
  }
  g.traverse((o) => { if (o.isMesh && !o.userData.noShadow) o.castShadow = true; });
  Object.assign(g.userData, { kind, seat, mode, wheels, float });
  // xe mô hình thật chưa tải: trả về nhóm rỗng, tải xong tự lắp mô hình vào (g.userData.pending → g)
  if (model && !mr) g.userData.pending = (far ? farReady() : ensureRide(kind)).then(() => {
    const r = far ? farRide(g, kind, col) : modelRide(g, kind, col, wheels); if (r) { Object.assign(g.userData, { seat: r.seat, mode: r.mode, rider: r.rider }); use(r); }
    delete g.userData.pending; return g;
  });
  return g;
}
function fit(u) { const D = u.ride.userData, rd = D.rider, k = rd ? rd.k : 1; if (rd) { u.body.scale.setScalar(k); u.body.position.x = rd.x; u.body.position.z = rd.z; } u.baseY = D.seat - (D.mode === 'stand' ? 0 : 0.9 * k); }
// Lên / xuống xe (dùng cho cả người chơi và bạn bè)
export function setRiding(av, on, far = false) {
  const u = av.userData;
  if (u.ride) { av.remove(u.ride); u.ride.traverse((o) => { if (!o.isMesh) return; if (!o.userData.keep && !SHARED_GEO().has(o.geometry)) o.geometry.dispose(); for (const m of [].concat(o.material)) if (m.userData.own) dropEnv(m); }); u.ride = null; }
  u.baseY = 0; u.body.scale.setScalar(1); u.body.position.x = u.body.position.z = 0;
  if (on && u.L.ride !== 'none') { u.ride = makeRide(u.L.ride, u.L.rideColor, far); av.add(u.ride); u.steer = u.lean = u.brk = 0; u.ry0 = u.v0 = undefined;
    const pend = u.ride.userData.pending; if (pend) { const r0 = u.ride; pend.then(() => { if (u.ride === r0) fit(u); }); } fit(u); } /* tải xong mô hình: ngồi lại cho đúng chỗ */
  u.hopT = 0.42;
  return !!u.ride;
}

// ======================= CHUYỂN ĐỘNG =======================
// u.speed: 0..1 (tốc độ đi), u.mps: m/giây thật, u.pose: idle/wave/cheer/sad/dance/clap/heart/highfive, u.fly: đang bay
const BARS = { bike: { w: 0.32, y: 1.4, z: 0.64 }, scooter: { w: 0.35, y: 1.73, z: 0.83 } };
const SOLE = 0.105; // đế giày cao hơn gốc nhân vật chừng này
// đưa hai bàn tay tới đúng sợi dây: u.grip = { x, y } là vị trí dây trong hệ toạ độ nhân vật (dây chạy dọc trục z)
const REACH = 0.92 * 0.92, DOWN = new THREE.Vector3(0, -1, 0), vS = new THREE.Vector3(), vD = new THREE.Vector3(), qB = new THREE.Quaternion(); // vai → lòng bàn tay
// có z (tay lái xe): hai tay với tới hai đầu tay lái cách nhau 2w
function grab(u, G, st = 0) {
  qB.copy(u.body.quaternion).invert();
  u.arms.forEach((arm, i) => {
    vS.copy(arm.position).applyQuaternion(u.body.quaternion).add(u.body.position);
    if (G.w) vD.set(Math.cos(st) * (i ? G.w : -G.w) - vS.x, G.y - vS.y, G.z - Math.sin(st) * (i ? G.w : -G.w) - vS.z);
    else { vD.set(G.x + (i ? 0.03 : -0.03) - vS.x, G.y - vS.y, 0); const l = vD.length(); if (l > REACH * 0.98) vD.multiplyScalar((REACH * 0.98) / l);
    vD.z = Math.sqrt(REACH * REACH - vD.lengthSq()); }
    arm.quaternion.setFromUnitVectors(DOWN, vD.normalize().applyQuaternion(qB));
  });
}
// tay với tới điểm cho trước trong thế giới (bàn chơi, bốc sỏi). goals: [tay phải, tay trái]. far: tay được kéo dài tối đa bao nhiêu lần
const vA = new THREE.Vector3(), qW = new THREE.Quaternion();
export function reach(av, goals, far = 1.75, lean = true) {
  const u = av.userData; if (!u.armL) { u.armL = u.arms.map((a) => { const b = new THREE.Box3(), m = new THREE.Box3(); a.updateWorldMatrix(true, true); const inv = a.matrixWorld.clone().invert(); a.traverse((o) => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(m.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld.clone().premultiply(inv))); } }); return Math.max(0.3, -b.min.y); }); u.armS = u.arms.map((a) => a.scale.y); }
  // với xa quá tầm tay thì chồm người tới
  if (lean) { let d = 0; goals.forEach((g, i) => { vS.copy(u.arms[i].position).applyMatrix4(u.body.matrixWorld); d = Math.max(d, g ? vS.distanceTo(g) / (u.armL[i] * u.armS[i]) - 1.35 : 0); }); u.lean = (u.lean || 0) + (Math.min(1, d * 0.9) - (u.lean || 0)) * 0.16; u.body.rotation.x += u.lean * 0.34; u.body.position.z = u.lean * 0.55; u.neck.rotation.x += u.lean * 0.12; }
  u.body.updateWorldMatrix(true, false); u.body.getWorldQuaternion(qW).invert(); const ws = u.body.getWorldScale(vA).y;
  u.arms.forEach((a, i) => { const g = goals[i]; if (!g) return void (a.scale.y = u.armS[i]); vS.copy(a.position).applyMatrix4(u.body.matrixWorld); vD.copy(g).sub(vS); const k = vD.length() / (u.armL[i] * u.armS[i] * ws); a.scale.y = u.armS[i] * Math.max(0.72, Math.min(far, k)); a.quaternion.setFromUnitVectors(DOWN, vD.normalize().applyQuaternion(qW)); });
}
export function animate(av, dt) {
  const u = av.userData; u.t += dt; const t = u.t;
  const sp = u.speed, R = u.ride;
  u.ph = (u.ph || 0) + dt * (sp > 0.05 ? 5 + 4.5 * Math.min(1.6, sp) : 9); // nhịp chân theo tốc độ: chạy nhanh thì bước nhanh, đỡ trượt chân
  const WK = R ? '' : u.L.walk, sw = Math.sin(u.ph) * (WK === 'oaive' ? 0.95 : WK === 'ronren' ? 0.5 : 0.75) * Math.min(1, sp);
  const [l0, l1] = u.legs, [a0, a1] = u.arms;
  l0.rotation.set(sw, 0, 0); l1.rotation.set(-sw, 0, 0); u.neck.rotation.set(0, 0, 0); u.body.rotation.set(0, 0, 0);
  let by = 0;
  const pose = u.pose;
  if (R) driveRide(av, dt);
  if (R && pose === 'idle') {
    const m = R.userData.mode;
    if (m === 'bike') { const c = t * (4 + (u.mps || 0) * 0.9) * (sp > 0.05 ? 1 : 0); l0.rotation.x = -1.0 + Math.sin(c) * 0.5; l1.rotation.x = -1.0 - Math.sin(c) * 0.5; a0.rotation.set(-1.25, 0, 0.1); a1.rotation.set(-1.25, 0, -0.1); u.body.rotation.x = 0.18; if (R.userData.pedal) R.userData.pedal.rotation.x = c; }
    else if (m === 'sit' || m === 'sitHigh') { l0.rotation.x = l1.rotation.x = m === 'sit' ? -1.45 : -1.05; l0.rotation.z = 0.12; l1.rotation.z = -0.12; a0.rotation.set(-1.1, 0, 0.15); a1.rotation.set(-1.1, 0, -0.15); }
    else { l0.rotation.set(0, 0, 0.12); l1.rotation.set(0, 0, -0.12); a0.rotation.set(0, 0, -0.5 - sp * 0.3); a1.rotation.set(0, 0, 0.5 + sp * 0.3); u.body.rotation.x = sp * 0.15; }
    for (const w of R.userData.wheels) w.rotation.x += ((u.mps || 0) * dt) / w.userData.r;
    if (R.userData.float) { R.position.y = Math.sin(t * 2) * 0.12; by = R.position.y; R.rotation.z = Math.sin(t * 1.3) * 0.04 + (u.lean || 0) * 0.8; }
    if (R.userData.leanK) { u.body.rotation.z = u.lean; u.body.position.x = ((R.userData.rider || {}).x || 0) - Math.sin(u.lean) * u.baseY; }
    if (R.userData.lights) R.userData.lights.forEach((l, i) => (l.visible = Math.floor(t * 6 + i) % 2 === 0));
  } else if (pose === 'cheer') { const a = -2.6 + Math.sin(t * 10) * 0.3; a0.rotation.set(a, 0, -0.3); a1.rotation.set(a, 0, 0.3); by = Math.abs(Math.sin(t * 6)) * 0.35; }
  else if (pose === 'wave') { a1.rotation.set(-2.7, 0, 0.3 + Math.sin(t * 8) * 0.4); a0.rotation.set(0, 0, 0); }
  else if (pose === 'sad') { a0.rotation.set(0.15, 0, 0); a1.rotation.set(0.15, 0, 0); u.neck.rotation.x = 0.35; }
  else if (pose === 'dance') { const b = Math.sin(t * 8); u.body.rotation.y = b * 0.4; u.body.rotation.z = Math.sin(t * 4) * 0.12; a0.rotation.set(-1.6 + b * 0.8, 0, -0.4); a1.rotation.set(-1.6 - b * 0.8, 0, 0.4); l0.rotation.x = Math.max(0, b) * 0.6; l1.rotation.x = Math.max(0, -b) * 0.6; by = Math.abs(Math.sin(t * 8)) * 0.18; u.neck.rotation.z = b * 0.15; }
  else if (pose === 'clap') { const c = Math.abs(Math.sin(t * 10)); a0.rotation.set(-1.4, 0, -0.6 + c * 0.6); a1.rotation.set(-1.4, 0, 0.6 - c * 0.6); }
  // biểu cảm mua ở Cửa hàng
  else if (pose === 'bow') { const k = Math.min(1, Math.max(0, Math.sin(t * 2.2) * 1.6)); u.body.rotation.x = k * 0.75; u.neck.rotation.x = k * 0.3; a0.rotation.set(-k * 0.55, 0, 0.12); a1.rotation.set(-k * 0.55, 0, -0.12); l0.rotation.x = l1.rotation.x = -k * 0.75; by = -k * 0.04; }
  else if (pose === 'think') { a1.rotation.set(-2.05, 0, -0.42); a0.rotation.set(-0.75, 0, 0.5); u.neck.rotation.z = 0.12 + Math.sin(t * 1.6) * 0.07; u.neck.rotation.x = -0.1; }
  else if (pose === 'jump') { const k = Math.abs(Math.sin(t * 4.2)); by = k * 0.75; a0.rotation.set(-2.7 * k - 0.2, 0, -0.35); a1.rotation.set(-2.7 * k - 0.2, 0, 0.35); l0.rotation.x = -0.7 * k; l1.rotation.x = 0.5 * k; }
  else if (pose === 'spin') { u.body.rotation.y = t * 7; a0.rotation.set(0, 0, -1.45); a1.rotation.set(0, 0, 1.45); l0.rotation.x = -0.5; by = 0.05 + Math.abs(Math.sin(t * 3.5)) * 0.08; }
  else if (pose === 'robotd') { const q = Math.floor(t * 3) % 4, e = Math.min(1, ((t * 3) % 1) * 3), P4 = [[-1.57, 0, 0.35], [0, -1.57, -0.35], [-1.57, -1.57, 0], [-2.6, 0, 0.5]], A = P4[(q + 3) % 4], B = P4[q], v = (i) => A[i] + (B[i] - A[i]) * e; a0.rotation.set(v(0), 0, -0.1); a1.rotation.set(v(1), 0, 0.1); u.body.rotation.y = v(2); u.neck.rotation.y = -v(2) * 1.6; l0.rotation.x = q % 2 ? -0.35 * e : 0; }
  else if (pose === 'heart') { a0.rotation.set(-2.9, 0, 0.55); a1.rotation.set(-2.9, 0, -0.55); u.neck.rotation.z = Math.sin(t * 3) * 0.12; by = Math.sin(t * 4) * 0.04; }
  else if (pose === 'highfive') { a1.rotation.set(-2.3, 0, -0.1); a0.rotation.set(0, 0, 0); by = Math.abs(Math.sin(t * 5)) * 0.08; }
  else if (pose === 'duo') { // nhảy đôi: hai bạn quay mặt vào nhau, nắm hai tay, nhún theo đồng hồ chung nên luôn khớp nhịp
    const c = Date.now() / 1000, b = Math.sin(c * 5.2); u.body.rotation.z = b * 0.14; u.body.rotation.y = Math.sin(c * 2.6) * 0.18; a0.rotation.set(-1.35 + b * 0.22, 0, 0.05); a1.rotation.set(-1.35 - b * 0.22, 0, -0.05); l0.rotation.x = Math.max(0, b) * -0.55; l1.rotation.x = Math.max(0, -b) * -0.55; by = Math.abs(b) * 0.12; u.neck.rotation.z = -b * 0.14; }
  else if (pose === 'headpat') { a1.rotation.set(-1.95, 0, -0.1 + Math.sin(t * 9) * 0.16); a0.rotation.set(0, 0, 0); u.body.rotation.x = 0.08; }
  else if (pose === 'pat' || pose === 'feed') { // ngồi xổm cạnh thú cưng: vuốt ve (tay xoa đều) hoặc chìa thức ăn
    l0.rotation.x = -1.25; l1.rotation.x = 0.35; by = -0.42; u.body.rotation.x = 0.28; u.neck.rotation.x = 0.25;
    if (pose === 'pat') { a1.rotation.set(-1.05 + Math.sin(t * 7) * 0.22, 0, -0.15); a0.rotation.set(-0.35, 0, 0.1); } else { a1.rotation.set(-1.35, 0, -0.1); a0.rotation.set(-0.3, 0, 0.1); } }
  else if (pose === 'throw') { const k = Math.min(1, u.throwK || 0); a1.rotation.set(k < 0.4 ? -2.9 * (k / 0.4) : -2.9 + ((k - 0.4) / 0.6) * 3.1, 0, -0.1); a0.rotation.set(-0.5, 0, 0.2); u.body.rotation.y = k < 0.4 ? -0.35 * (k / 0.4) : -0.35 + ((k - 0.4) / 0.6) * 0.6; }
  else if (pose === 'pull') { // kéo co: ngả người ra sau, hai tay nắm dây phía trước, chân trụ; u.pullK (0..1) = đang dồn sức
    const k = u.pullK || 0, j = Math.sin(t * 13) * (0.03 + k * 0.05);
    u.body.rotation.set(-0.32 - k * 0.22 + j, 0.32, 0); a0.rotation.set(-1.05 - k * 0.12 + j, 0, 0.2); a1.rotation.set(-1.05 - k * 0.12 - j, 0, -0.2);
    l0.rotation.x = -0.55 - k * 0.2; l1.rotation.x = 0.35 + k * 0.1; u.neck.rotation.x = 0.22; const b = u.body.rotation.x; by = 0.79 * Math.max(Math.cos(b + l0.rotation.x), Math.cos(b + l1.rotation.x)) - 0.9 * Math.cos(b) + SOLE; } // hạ người vừa đủ để chân trụ chạm đất
  else if (pose === 'sit') { l0.rotation.x = l1.rotation.x = -1.45; a0.rotation.set(-0.4, 0, 0); a1.rotation.set(-0.4, 0, 0); }
  else if (pose === 'shoot') { a0.rotation.set(-2.7, 0, 0.25); a1.rotation.set(-2.7, 0, -0.25); by = 0.15; }
  else if (pose === 'swim') { const k = t * (sp > 0.05 ? 7 : 3.5); a0.rotation.set(-1.4 + Math.sin(k) * 1.3, 0, -0.5); a1.rotation.set(-1.4 - Math.sin(k) * 1.3, 0, 0.5); l0.rotation.set(Math.sin(k * 1.6) * 0.5, 0, 0.1); l1.rotation.set(-Math.sin(k * 1.6) * 0.5, 0, -0.1); u.body.rotation.x = sp > 0.05 ? 0.35 : 0.1; by = Math.sin(t * 2.4) * 0.05 - (water2() ? 0.8 : 0); /* nước mới trong suốt: hạ phần nhìn cho nước ngang ngực, toạ độ bơi giữ nguyên */ }
  else if (pose === 'fish') { const k = u.rodK || 0; a1.rotation.set(-0.9 - k, 0, 0.1); a0.rotation.set(-0.75 - k * 0.55, 0, -0.42); u.body.rotation.x = -0.05 - k * 0.12; } // rodK: vung cần (+ ra sau, - ra trước)
  else if (pose === 'piano') { l0.rotation.x = l1.rotation.x = -1.45; const k = Math.sin(t * 14); a0.rotation.set(-1.2 + k * 0.08, 0, 0.15); a1.rotation.set(-1.2 - k * 0.08, 0, -0.15); }
  else { a0.rotation.set(-sw, 0, 0); a1.rotation.set(sw, 0, 0); if (pose.startsWith('hold')) { const h = +pose[4], z = u.wide ? 0.44 : 0.72; if (h & 1) a0.rotation.set(0.06, 0, -z); if (h & 2) a1.rotation.set(0.06, 0, z); } by = sp > 0.05 ? Math.abs(Math.sin(u.ph)) * 0.06 : Math.sin(t * 2) * 0.015; if (u.fly) { a0.rotation.set(0.3, 0, -0.5); a1.rotation.set(0.3, 0, 0.5); l0.rotation.x = 0.25; l1.rotation.x = 0.15; } }
  if (u.kickT > 0) { u.kickT -= dt; if (!R && pose === 'idle') { const q = 1 - Math.max(0, u.kickT) / 0.34, k = q < 0.25 ? -q * 2.4 : Math.sin(((q - 0.25) / 0.75) * Math.PI) * 1.35 - 0.6 * (1 - (q - 0.25) / 0.75) * (q < 0.4 ? 1 : 0); l1.rotation.x = -k; a0.rotation.x = -k * 0.7; a1.rotation.x = k * 0.5; u.body.rotation.x = -0.1 * k; } } // cú đá bóng
  // dáng đi: chỉ đổi cách bước, không đổi tốc độ
  if (pose === 'idle' && !u.fly && WK && WK !== 'none') { const m = Math.min(1, sp * 2), s1 = Math.sin(u.ph); if (WK === 'tungtang') { by += Math.abs(s1) * 0.2 * m; u.body.rotation.z += Math.sin(u.ph) * 0.1 * m; a0.rotation.z -= 0.55 * m; a1.rotation.z += 0.55 * m; u.neck.rotation.z = -Math.sin(u.ph) * 0.1 * m; } else if (WK === 'oaive') { u.body.rotation.x -= 0.1; u.body.rotation.y = s1 * 0.16 * m; a0.rotation.z -= 0.28; a1.rotation.z += 0.28; u.neck.rotation.x = -0.06; } else if (WK === 'ronren') { u.body.rotation.x += 0.24 * m; a0.rotation.set(-1.15 + s1 * 0.14, 0, 0.1); a1.rotation.set(-1.15 - s1 * 0.14, 0, -0.1); if (m < 0.1) { a0.rotation.set(0, 0, 0); a1.rotation.set(0, 0, 0); } by += Math.max(0, Math.sin(u.ph * 2)) * 0.05 * m; u.neck.rotation.x = -0.14 * m; } }
  if (u.J) heroMotion(u, dt);
  if (u.wide) { if (a0.rotation.x < -1.7) a0.rotation.z -= 0.5; if (a1.rotation.x < -1.7) a1.rotation.z += 0.5; } // đầu to: giơ tay thì dang ra cho khỏi xuyên qua đầu
  u.body.position.y = u.baseY + by - (R || pose === 'sit' || pose === 'piano' ? 0 : SOLE); // đang ngồi / trên xe: chỗ ngồi đã canh sẵn
  if (pose === 'pull' && u.grip) grab(u, u.grip); else if (R && pose === 'idle' && BARS[R.userData.kind]) grab(u, BARS[R.userData.kind], u.steer || 0);
  if (u.hopT > 0) { u.hopT -= dt; const k = 1 - Math.max(0, u.hopT) / 0.42; u.body.position.y += Math.sin(k * Math.PI) * 0.5; if (R && !R.userData.pending) R.scale.setScalar(0.72 + 0.28 * Math.min(1, k * 1.5)); if (u.hopT <= 0 && R) R.scale.setScalar(1); } // nhún người khi lên, xuống xe
  for (const f of u.anim) f(t, u, dt);
  if (u.aura) { const r = u.aura.userData.ring; r.rotation.z += dt * u.aura.userData.spin; if (u.aura.userData.pulse) r.scale.setScalar(1 + Math.sin(t * (u.L.aura === 'electric' ? 25 : 5)) * 0.05); u.aura.position.y = -(av.position.y - (u.groundY || 0)); }
}
export function disposeAvatar(av) {
  if (av.userData.lod) av.userData.lod.userData.dispose();
  const shared = SHARED_GEO(), tex = new Set(TEXC.values());
  av.traverse((o) => {
    if (!o.isMesh && !o.isPoints) return;
    if (o.isInstancedMesh) o.dispose(); if (o.userData.keep) return;
    if (!shared.has(o.geometry)) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    ms.forEach((m) => { if (m.map && !tex.has(m.map)) { m.map.dispose(); m.dispose(); } else if (m.userData.hero) m.dispose(); });
  });
}
const SHARED_GEO = () => new Set([...GEO.values(), ...sharedHair(), ...mascotGeos()]);
