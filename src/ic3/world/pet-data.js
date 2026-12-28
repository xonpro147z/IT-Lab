// Dữ liệu thú cưng (từ 2.18): loài, tính cách, cấp thân thiết, chuyển hồ sơ cũ, gộp hai máy. Không import gì để máy giáo viên và bài kiểm thử nạp được.
// me.pets = [{ id, sp, kind, name, col, per, love, aff, acc: { hd, eye, neck, back }, own: 'free'|'coin', t, m, v }]
//   id: mã riêng của bé, không bao giờ dùng vị trí trong mảng để nhận ra bé. kind: loài thật; sp: loài mà bản cũ (đến 2.17) đọc được.
//   love: 0–100 cho bản cũ đọc; aff: điểm thân thiết thật, chỉ tăng. m: lúc sửa gần nhất, dùng khi gộp hai máy.
// me.petTeam = [mã bé đang đi theo] (tối đa 2), me.petOn = chỉ số tương ứng cho bản cũ, me.petGone = { mã: lúc trả } để bé đã trả không quay lại khi gộp.
export const PETV = 2;
export const TEAM_MAX = 2;
export const FREE_MAX = 2;
// src: b = thú bông nặn riêng (plush.glb), q = Quaternius, v = Vuena, p = mảnh trong life.glb · h = chiều cao (m) · lv = cấp để nhận nuôi miễn phí · gait = kiểu đi
export const PETS = [
  { id: 'shiba', name: 'Cún Shiba', icon: '🐕', lv: 1, src: 'b', h: 0.95, voice: 'bark', food: 'Xúc xích', gait: 'trot', per: 'Trung thành', d: 'Vẫy đuôi tít mỗi khi gặp chủ, mê nhặt bóng.' },
  { id: 'cat', name: 'Mèo con', icon: '🐈', lv: 1, src: 'b', h: 0.88, voice: 'meow', food: 'Cá nướng', gait: 'trot', per: 'Điệu đà', d: 'Thích được gãi cằm, ngủ cuộn tròn như cuộn len.' },
  { id: 'rabbit', name: 'Thỏ tai dài', icon: '🐇', lv: 1, src: 'b', h: 1.0, voice: 'squeak', food: 'Cà rốt', gait: 'hop', per: 'Nhút nhát', d: 'Nhảy lóc cóc, hai tai dài vểnh lên khi nghe gọi.' },
  { id: 'fox', name: 'Cáo nhỏ', icon: '🦊', lv: 2, src: 'b', h: 0.95, voice: 'yip', food: 'Đùi gà', gait: 'trot', per: 'Lanh lợi', d: 'Đuôi bông xù, hay rình rồi vồ lá rơi.' },
  { id: 'husky', name: 'Chó Husky', icon: '🐕‍🦺', lv: 2, src: 'b', h: 1.05, voice: 'bark', food: 'Xúc xích', gait: 'trot', per: 'Hiếu động', d: 'Mắt xanh, thích chạy nhảy cả ngày.' },
  { id: 'turtle', name: 'Rùa đồng', icon: '🐢', lv: 2, src: 'b', h: 0.72, voice: 'hum', food: 'Lá sen', gait: 'slow', per: 'Điềm tĩnh', d: 'Đi chậm mà chắc, giật mình là rụt đầu vào mai.' },
  { id: 'owl', name: 'Cú mèo', icon: '🦉', lv: 3, file: 'v_owl', src: 'v', h: 0.75, voice: 'hoot', food: 'Hạt dẻ', fly: true, per: 'Thông thái', d: 'Bay theo chủ, đêm về mắt sáng long lanh.' },
  { id: 'penguin', name: 'Chim cánh cụt', icon: '🐧', lv: 3, src: 'b', h: 0.98, voice: 'quack', food: 'Cá tươi', gait: 'waddle', per: 'Ngộ nghĩnh', d: 'Đi lạch bạch, vỗ cánh khi vui.' },
  { id: 'panda', name: 'Gấu trúc', icon: '🐼', lv: 4, src: 'b', h: 1.05, voice: 'hum', food: 'Lá tre', gait: 'lumber', per: 'Háu ăn', d: 'Ngồi bệt ăn tre cả buổi, lăn tròn khi chơi.' },
  { id: 'wolf', name: 'Sói xám', icon: '🐺', lv: 4, src: 'b', h: 1.15, voice: 'howl', food: 'Thịt nướng', gait: 'trot', per: 'Dũng cảm', d: 'Ngửa cổ tru dài mỗi khi vui.' },
  { id: 'capy', name: 'Capybara', icon: '🦫', lv: 5, src: 'b', h: 0.98, voice: 'squeak', food: 'Dưa hấu', gait: 'lumber', per: 'Thư thái', d: 'Bình thản với mọi chuyện, thích ngồi cạnh bạn bè.' },
  { id: 'deer', name: 'Nai con', icon: '🦌', lv: 5, src: 'b', h: 1.1, voice: 'bleat', food: 'Cỏ non', gait: 'trot', per: 'Dịu dàng', d: 'Hiền lành, chân thon chạy rất nhanh.' },
  { id: 'slime', name: 'Slime thạch', icon: '🟢', lv: 5, src: 'p', voice: 'bloop', food: 'Kẹo dẻo', fan: 1, per: 'Vui tính', d: 'Cục thạch biết nhún nhảy, lắc là rung rinh.' },
  { id: 'alpaca', name: 'Lạc đà Alpaca', icon: '🦙', lv: 6, src: 'b', h: 1.25, voice: 'hum', food: 'Cỏ khô', gait: 'trot', per: 'Kiêu kỳ', d: 'Lông xù mềm, ngân nga khi vui.' },
  { id: 'donkey', name: 'Lừa con', icon: '🫏', lv: 6, src: 'b', h: 1.15, voice: 'neigh', food: 'Cà rốt', gait: 'trot', per: 'Chăm chỉ', d: 'Chăm chỉ, thích cà rốt.' },
  { id: 'cloud', name: 'Cừu mây', icon: '☁️', lv: 6, src: 'p', voice: 'chime', food: 'Giọt sương', fan: 1, per: 'Mơ mộng', d: 'Lông là mây thật, lơ lửng trên không.' },
  { id: 'pony', name: 'Ngựa Pony', icon: '🐴', lv: 7, src: 'b', h: 1.2, voice: 'neigh', food: 'Táo đỏ', gait: 'trot', per: 'Nhanh nhẹn', d: 'Ngựa nhỏ, phi nước đại cùng chủ.' },
  { id: 'robot', name: 'Robot mini', icon: '🤖', lv: 7, src: 'p', voice: 'beep', food: 'Pin sạc', fan: 1, per: 'Thông minh', d: 'Chạy bằng bánh xe, đèn mắt đổi nét mặt, thích quét đồ vật.' },
  { id: 'kitsune', name: 'Hồ ly pha lê', icon: '🔷', lv: 8, src: 'b', mesh: 'fox', h: 1.0, voice: 'yip', food: 'Ngọc sương', fan: 'crystal', gait: 'trot', per: 'Bí ẩn', d: 'Bộ lông pha lê phát sáng xanh băng.' },
  { id: 'ghost', name: 'Ma nhỏ hiền', icon: '👻', lv: 8, src: 'p', voice: 'whoo', food: 'Kẹo mút', fan: 1, per: 'Tinh nghịch', d: 'Phát sáng mờ mờ, chỉ thích doạ cho vui.' },
  { id: 'dino', name: 'Khủng long con', icon: '🦕', lv: 9, src: 'b', h: 1.12, voice: 'growl', food: 'Dương xỉ', gait: 'waddle', per: 'Oai vệ', d: 'Giậm chân gầm nhẹ, đuôi to giữ thăng bằng.' },
  { id: 'unicorn', name: 'Kỳ lân', icon: '🦄', lv: 10, src: 'p', voice: 'neigh', food: 'Kẹo cầu vồng', fan: 1, per: 'Lộng lẫy', d: 'Sừng vàng lấp lánh, bờm cầu vồng.' },
  { id: 'spirit', name: 'Hươu ánh trăng', icon: '🌙', lv: 11, src: 'b', mesh: 'deer', h: 1.2, voice: 'chime', food: 'Hoa đêm', fan: 'spirit', gait: 'trot', per: 'Trầm lặng', d: 'Toả ánh bạc dịu, gạc lấp lánh như sao.' },
  { id: 'dragon', name: 'Rồng con', icon: '🐉', lv: 12, src: 'p', voice: 'growl', food: 'Ớt đỏ', fan: 1, per: 'Kiêu hãnh', d: 'Bay vỗ cánh, thỉnh thoảng phun lửa nhỏ.' },
  { id: 'shadow', name: 'Sói bóng đêm', icon: '🌑', lv: 13, src: 'b', mesh: 'wolf', h: 1.2, voice: 'howl', food: 'Bánh trăng', fan: 'shadow', gait: 'trot', per: 'Kín đáo', d: 'Bộ lông tím than, mắt rực như sao băng.' },
  { id: 'phoenix', name: 'Phượng hoàng', icon: '🔥', lv: 14, file: 'v_owl', src: 'v', h: 0.9, voice: 'tweet', food: 'Quả mặt trời', fly: true, fan: 'fire', per: 'Rực rỡ', d: 'Bộ lông lửa rực rỡ, toả sáng cả bầu trời đêm.' },
];
const OLD = { dog: 'shiba', bunny: 'rabbit', hamster: 'cat', duck: 'owl', parrot: 'owl' }; // tên loài trước 2.0
// bản 2.17 không biết 6 loài mới: ghi kèm một loài gần giống để em mở bằng bản cũ vẫn thấy một bé, loài thật nằm ở kind
const LEGACY = { rabbit: 'cat', turtle: 'cat', penguin: 'owl', panda: 'shiba', capy: 'shiba', dino: 'dragon' };
export const petInfo = (id) => PETS.find((p) => p.id === (OLD[id] || id)) || PETS[0];
export const knownPet = (id) => PETS.some((p) => p.id === id);
// phụ kiện: chỗ đeo
export const ACC = { bow: 'neck', bell: 'neck', scarf: 'neck', party: 'hd', flower: 'hd', cap: 'hd', nonla: 'hd', phones: 'hd', crown: 'hd', glasses: 'eye', pack: 'back', cape: 'back' };
export const SLOT_NAME = { hd: 'Đầu', eye: 'Mắt', neck: 'Cổ', back: 'Lưng' };
export const COLS = [['Gốc', '#ffffff'], ['Mật ong', '#ffdca8'], ['Trời xanh', '#c4e0ff'], ['Hoa đào', '#ffc9da'], ['Oải hương', '#d6c8ff'], ['Bạc hà', '#c3f0d2']];
export const canWear = (kind) => petInfo(kind).src === 'b';

// ---------- thân thiết ----------
export const AFF = [0, 60, 160, 320, 560, 900, 1400, 2100, 3000, 4200];
export const AFF_NAME = ['Mới quen', 'Bạn chơi', 'Bạn thân', 'Thân thiết', 'Tin cậy', 'Gắn bó', 'Tri kỷ', 'Đồng đội vàng', 'Không rời', 'Bạn trọn đời'];
export const AFF_GIFT = ['', 'Biết ngồi và ngủ theo lời gọi', 'Đổi được màu lông', 'Động tác riêng của loài', 'Dấu chân lấp lánh', 'Biết nhảy ăn mừng cùng em', 'Khung tên trái tim', 'Vệt sao khi chạy', 'Vòng sáng quanh bé', 'Huy hiệu Người chăm sóc vàng'];
export const affLv = (p) => { const a = p.aff || 0; let l = 0; while (l + 1 < AFF.length && a >= AFF[l + 1]) l++; return { lv: l + 1, name: AFF_NAME[l], cur: a - AFF[l], need: l + 1 < AFF.length ? AFF[l + 1] - AFF[l] : 0 }; };
// điểm cho từng việc và số lần tính mỗi ngày. Không có việc nào trừ điểm, vắng bao lâu cũng giữ nguyên
export const CARE = { pet: [3, 8], feed: [6, 4], play: [6, 6], walk: [4, 6], photo: [5, 2], learn: [12, 5], quest: [10, 3] };
export function addAff(p, kind, day) { const c = Object.hasOwn(CARE, kind) && CARE[kind]; if (!p || !c) return 0; if (!p.day || p.day.d !== day) p.day = { d: day }; if ((p.day[kind] || 0) >= c[1]) return 0; p.day[kind] = (p.day[kind] || 0) + 1; p.aff = (p.aff || 0) + c[0]; p.love = Math.min(100, Math.max(p.love || 0, p.aff)); return c[0]; }

// ---------- chuyển hồ sơ cũ, giữ dạng đọc được cho bản cũ ----------
const str = (v, n) => String(v ?? '').slice(0, n), num = (v, d) => (Number.isFinite(v) ? v : d);
// trả true nếu có thay đổi. Chạy lại bao nhiêu lần cũng ra cùng kết quả; hai máy cùng chuyển một hồ sơ cũ thì ra cùng mã
export function fixPets(me) {
  if (!me) return false; const was = JSON.stringify([me.pets, me.petOn, me.petTeam]), seen = new Set(); if (!Array.isArray(me.pets)) me.pets = []; if (!me.petGone || typeof me.petGone !== 'object') me.petGone = {};
  const fresh = me.pets.some((p) => p && !p.id);
  me.pets = me.pets.filter((p) => p && typeof p === 'object').map((p) => {
    const kind = knownPet(p.kind) ? p.kind : petInfo(p.sp).id; let id = typeof p.id === 'string' && p.id ? p.id : `o-${kind}-${num(p.t, 0)}`; for (let k = 2; seen.has(id); k++) id = `${id.replace(/~\d+$/, '')}~${k}`; seen.add(id);
    const love = Math.max(0, Math.min(100, num(p.love, 50))), acc = {}; for (const [s, a] of Object.entries(p.acc || {})) if (ACC[a] === s) acc[s] = a;
    return { ...p, id, kind, sp: LEGACY[kind] || kind, name: str(p.name, 16) || petInfo(kind).name, col: num(p.col, 0) % COLS.length, per: petInfo(kind).per, love, aff: Math.max(num(p.aff, 0), love), acc, own: p.own === 'coin' ? 'coin' : 'free', t: num(p.t, 0), m: num(p.m, num(p.t, 0)), v: PETV };
  });
  // đội hình: petTeam là chính. petOn khác với lần ghi trước nghĩa là em vừa chơi bằng bản cũ → tin petOn
  const on = Array.isArray(me.petOn) ? me.petOn.filter((i) => Number.isInteger(i) && me.pets[i]) : null, edited = on && me.petOnV !== undefined && me.petOnV !== JSON.stringify(me.petOn);
  if (!Array.isArray(me.petTeam) || edited || (fresh && !me.petTeam)) me.petTeam = (on || me.pets.map((_, i) => i)).map((i) => me.pets[i].id);
  me.petTeam = [...new Set(me.petTeam)].filter((id) => seen.has(id)).slice(0, TEAM_MAX); me.petOn = me.petTeam.map((id) => me.pets.findIndex((p) => p.id === id)); me.petOnV = JSON.stringify(me.petOn);
  return was !== JSON.stringify([me.pets, me.petOn, me.petTeam]);
}
export const petOf = (me, id) => (me.pets || []).find((p) => p.id === id);
export const freeLeft = (me) => Math.max(0, FREE_MAX - (me.pets || []).filter((p) => p.own !== 'coin').length);
export function newPet(kind, name, own, now) { return { id: own === 'coin' ? 'c-' + kind : `f-${kind}-${now}`, kind, sp: LEGACY[kind] || kind, name: str(name, 16) || petInfo(kind).name, col: 0, per: petInfo(kind).per, love: 50, aff: 50, acc: {}, own, t: now, m: now, v: PETV }; }
// bé đã mua có trong sổ của thầy cô mà hồ sơ trên máy này chưa có (đổi máy, mất hồ sơ): đón về lại. Trả danh sách bé vừa về
export function syncOwned(me, inv, now) { const add = []; for (const k of inv || []) { const m = /^pet:(\w+)$/.exec(k); if (m && knownPet(m[1]) && !me.pets.some((p) => p.id === 'c-' + m[1])) { const p = newPet(m[1], '', 'coin', now); me.pets.push(p); add.push(p); } } if (add.length) fixPets(me); return add; }

// ---------- gộp hai máy ----------
// bé nào chỉ có ở một bên thì giữ; có ở cả hai thì tên, màu, phụ kiện theo bên sửa sau, thân thiết lấy số lớn hơn
export function mergePets(a, b) {
  fixPets(a); const B = { pets: (b && b.pets) || [], petOn: b && b.petOn, petOnV: b && b.petOnV, petTeam: b && b.petTeam, petGone: (b && b.petGone) || {}, petTeamT: (b && b.petTeamT) || 0 }; fixPets(B);
  const gone = { ...B.petGone, ...a.petGone }, M = new Map(a.pets.map((p) => [p.id, p])); for (const p of B.pets) { const o = M.get(p.id); if (!o) { M.set(p.id, p); continue; } const n = p.m > o.m ? { ...o, ...p } : { ...p, ...o }; n.aff = Math.max(o.aff, p.aff); n.love = Math.max(o.love, p.love); M.set(p.id, n); }
  a.petGone = gone; a.pets = [...M.values()].filter((p) => !(gone[p.id] >= p.m)); if ((B.petTeamT || 0) > (a.petTeamT || 0)) { a.petTeam = B.petTeam; a.petTeamT = B.petTeamT; } if (!a.petTeam.length && !a.petTeamT) a.petTeam = B.petTeam; a.petOnV = JSON.stringify(a.petOn); fixPets(a); return a;
}
// phần gửi cho bạn khác nhìn thấy: loài, tên, màu, phụ kiện. Không gửi thân thiết hay lịch sử chăm sóc
export const pubPets = (me) => (me.petTeam || []).map((id) => petOf(me, id)).filter(Boolean).map((p) => [p.kind, p.name, p.col || 0, Object.values(p.acc || {}).join('.')]);
export function cleanPub(L, has) { return (Array.isArray(L) ? L : []).slice(0, TEAM_MAX).filter((x) => Array.isArray(x) && knownPet(x[0])).map((x) => [x[0], str(x[1], 16), num(x[2], 0) % COLS.length | 0, str(x[3], 60).split('.').filter((a) => ACC[a] && (!has || has('pacc:' + a))).slice(0, 4).join('.')]); }
