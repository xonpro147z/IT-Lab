// Tên đăng nhập học sinh: 26 + viết tắt tên trường + chữ đầu họ & tên đệm + tên đầy đủ, không dấu, chữ thường.
// Ví dụ: Ngô Văn Hưng, trường THCS An Lạc → 26alnvhung. Trùng tên thì thêm số: 26alnvhung2.
export const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const PREFIX = /^(truong\s+)?(thcs|thpt|th|tieu hoc|trung hoc co so|trung hoc pho thong|ptdtbt|ptdtnt|pt|thcs va thpt|mam non|mn)\s+/;
export function schoolCode(school) { let s = plain(school); for (let k = 0; k < 3; k++) s = s.replace(PREFIX, ''); return s.split(' ').filter(Boolean).map((w) => (/^\d+$/.test(w) ? w : w[0])).join(''); }
export function makeUser(name, school, year = '26') { const w = plain(name).split(' ').filter(Boolean); if (!w.length) return ''; const last = w.pop(); return (year + schoolCode(school) + w.map((x) => x[0]).join('') + last).replace(/[^a-z0-9]/g, ''); }
export function uniqueUser(base, taken) { let u = base, i = 2; while (taken.has(u)) u = base + i++; taken.add(u); return u; }

// tự kiểm tra theo ví dụ của thầy cô
console.assert(makeUser('Ngô Văn Hưng', 'THCS An Lạc') === '26alnvhung', 'makeUser ' + makeUser('Ngô Văn Hưng', 'THCS An Lạc'));
console.assert(makeUser('Đặng Thị Ngọc Ánh', 'Trường THCS Lê Lợi') === '26lldtnanh', 'makeUser 2');
console.assert(uniqueUser('26alnvhung', new Set(['26alnvhung'])) === '26alnvhung2', 'unique');
