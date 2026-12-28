// Tìm không dấu và lọc học sinh theo dữ liệu máy cũ báo lên. Giao diện nằm ở teacher-live.js (Lớp học trực tiếp).
export const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
export const keyOf = (s) => String(s.name).trim().toLowerCase() + '|' + s.class; // giống khoá trong lan.js
export const stateOf = (s, now = Date.now()) => (now - s.at > 35000 ? 'lost' : /^Đang làm/.test(s.activity || '') ? 'work' : 'on'); // máy học sinh báo 15 giây một lần
export function pickOnline(list, { q = '', cls = '', st = '' } = {}, now) {
  const k = plain(q.trim()); return list.filter((s) => (!cls || s.class === cls) && (!st || stateOf(s, now) === st) && (!k || plain(s.name + ' ' + s.class + ' ' + (s.ip || '')).includes(k))).sort((a, b) => a.class.localeCompare(b.class, 'vi', { numeric: true }) || a.name.trim().split(/\s+/).pop().localeCompare(b.name.trim().split(/\s+/).pop(), 'vi') || a.name.localeCompare(b.name, 'vi'));
}
export const absent = (accs, online, cls) => { const on = new Set(online.map(keyOf)); return accs.filter((a) => a.class === cls && !on.has(keyOf(a))); };
