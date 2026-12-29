// Dữ liệu học tập của TỪNG học sinh trên máy dùng chung + đồng bộ qua Internet.
// Các phòng học vẫn ghi vào localStorage như cũ. Khi đổi người: cất dữ liệu của em trước vào tệp riêng (ic3/bags), lấy dữ liệu của em mới ra.
// "Túi" gửi lên mạng: { khoá: [giờ sửa, nội dung] }. Mỗi khoá tự ghi nhớ giờ sửa cuối cùng trong 'thl.bagmeta'.
import { mergeProf } from '../ic3/levels.js';

const LOOKS = 'thl.ic3.looks';
const NET = ['thl.progress', 'thl.space', 'thl.scratch', 'thl.net', 'thl.safe', 'thl.wiki', 'thl.career', 'thl.office.stars', 'thl.office.time', 'thl.office.mos', 'thl.type.pb', 'thl.type.hist', 'thl.pc.student', 'thl.last', 'thl.duan', 'thl.robot'];
const LOCAL = ['thl.simfs', 'thl.asm.saved', 'thl.student']; // riêng từng em nhưng chỉ để trên máy này (tệp Word/Excel lưu tạm có thể rất nặng)
const SLICE = ['thl.ic3.farm', 'thl.ic3.garden', 'thl.ic3.games', 'thl.xp.days', 'thl.xp.daily', 'thl.xp.week', 'thl.eco', 'thl.wardrobe', LOOKS]; // kho chung chia theo tài khoản: chỉ lấy phần của em
const UNION = new Set(NET.filter((k) => k !== 'thl.last' && k !== 'thl.office.mos' && k !== 'thl.type.hist')); // làm ở hai máy thì gộp, không bỏ bên nào
const CAP = 110000; // shortcut: quá 110 KB thì bỏ bớt khoá nặng nhất khi gửi lên mạng (vẫn còn trên máy), nâng khi thầy cô dùng gói Firebase trả phí

const J = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return s.length + '.' + h; };
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
// gộp hai bản: a mới hơn. Số lấy lớn hơn (thời gian làm bài thì lấy nhanh hơn), bảng thì gộp từng mục, còn lại theo bản mới
export function union(a, b, min) {
  if (b === undefined || b === null) return a; if (a === undefined || a === null) return b;
  if (typeof a === 'number' && typeof b === 'number') return min ? Math.min(a, b) : Math.max(a, b);
  if (isObj(a) && isObj(b)) {
    if (typeof a.score === 'number' && typeof b.score === 'number') return b.score > a.score ? b : a; // kết quả một bài: giữ nguyên cả bản điểm cao hơn
    const o = { ...b }; for (const k of Object.keys(a)) o[k] = union(a[k], b[k], min); return o;
  }
  return a;
}

export function makeBag(ls, now = Date.now) {
  const meta = () => J(ls.getItem('thl.bagmeta'), {}), setMeta = (m) => ls.setItem('thl.bagmeta', JSON.stringify(m));
  const read = (k, u) => { if (!SLICE.includes(k)) return ls.getItem(k); const v = J(ls.getItem(k), {})[u]; return v === undefined ? null : JSON.stringify(v); };
  const write = (k, u, s) => { if (!SLICE.includes(k)) return ls.setItem(k, s); const all = J(ls.getItem(k), {}); all[u] = J(s, null); ls.setItem(k, JSON.stringify(all)); };
  // túi hiện tại của em u; khoá nào đổi nội dung so với lần trước thì đóng giờ mới
  function collect(u, keys = [...NET, ...SLICE]) {
    const m = meta(), out = {};
    for (const k of keys) { const s = read(k, u); if (s === null) continue; const h = hash(s); if (!m[k] || m[k][0] !== h) m[k] = [h, now()]; out[k] = [m[k][1], s]; }
    setMeta(m); return out;
  }
  const trim = (bag) => { const o = {}; let n = 0; for (const [k, v] of Object.entries(bag).sort((a, b) => a[1][1].length - b[1][1].length)) { n += v[1].length + k.length + 20; if (n > CAP) break; o[k] = v; } return o; };
  // nhận túi từ nơi khác (mạng hoặc tệp trên máy); trả về số khoá đã đổi
  function apply(u, bag) {
    const m = meta(), old = !m[LOOKS]; let n = 0; collect(u); Object.assign(m, meta()); if (old && m[LOOKS]) m[LOOKS][1] = 1; // trang phục có trên máy từ trước khi biết ghi giờ: nhường bản có giờ
    for (const [k, v] of Object.entries(bag || {})) {
      if (![...NET, ...SLICE, ...LOCAL].includes(k) || !Array.isArray(v) || typeof v[1] !== 'string') continue;
      const mine = read(k, u); if (mine === v[1]) continue;
      if (mine === null) { if (m[k] && m[k][1] >= v[0]) continue; write(k, u, v[1]); m[k] = [hash(v[1]), v[0]]; n++; continue; } // em đã tự xoá kết quả sau đó thì thôi
      const newer = v[0] > m[k][1];
      let s = newer ? v[1] : mine, t = Math.max(v[0], m[k][1]);
      if (UNION.has(k)) { s = JSON.stringify(newer ? union(J(v[1], null), J(mine, null), k === 'thl.office.time') : union(J(mine, null), J(v[1], null), k === 'thl.office.time')); if (s !== v[1] && s !== mine) t = now(); }
      if (s !== mine) { write(k, u, s); n++; } m[k] = [hash(s), t];
    }
    setMeta(m); return n;
  }
  const clear = () => { for (const k of [...NET, ...LOCAL, 'thl.bagmeta']) ls.removeItem(k); };
  // đổi người dùng máy. io.save(u, túi) phải thành công rồi mới xoá, tránh mất dữ liệu khi đĩa đầy
  async function swap(u, io) {
    const own = ls.getItem('thl.owner'); if (own === u) return;
    const all = [...NET, ...SLICE, ...LOCAL];
    if (own || all.some((k) => NET.includes(k) && ls.getItem(k) !== null)) {
      // máy chưa từng chia theo em: chỉ có một tài khoản thì kết quả cũ là của em đó, nhiều hơn thì cất riêng vì không biết của ai
      const acc = Object.entries(J(ls.getItem('thl.ic3.profiles'), {})).filter(([k, p]) => p && p.u === k).map(([k]) => k);
      if (!own && (acc.length === 0 || (acc.length === 1 && acc[0] === u))) { ls.setItem('thl.owner', u); return; }
      const who = own || '_truoc'; if (!(await io.save(who, collect(who, all)))) throw new Error('Không cất được dữ liệu của bạn trước. Kiểm tra dung lượng ổ đĩa rồi thử lại.');
      clear();
    }
    ls.setItem('thl.owner', u); apply(u, await io.load(u));
  }
  return { collect, trim, apply, swap };
}

// ---------- nối với ứng dụng ----------
const api = () => window.desktop && window.desktop.ic3;
const get = (k, d) => J(localStorage.getItem(k), d), set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const bag = () => makeBag(localStorage);
export const swapTo = (u) => bag().swap(u, { save: (w, b) => api().bagSave(w, b), load: (w) => api().bagLoad(w) });
// gộp một bản hồ sơ từ nơi khác vào máy này
function absorb(u, r) {
  if ((localStorage.getItem('thl.owner') || u) !== u) return; // máy vừa đổi sang em khác trong lúc chờ mạng
  if (r.prof) { const P = get('thl.ic3.profiles', {}), mine = P[u]; let p = r.prof; if (mine) p = (mine.xp || 0) >= (p.xp || 0) ? mergeProf(mine, p) : mergeProf(p, mine); P[u] = p; set('thl.ic3.profiles', P);
    if (r.look && !(r.bag && r.bag[LOOKS]) && (!mine || p === r.prof || !get(LOOKS, {})[u])) { const L = get(LOOKS, {}); L[u] = r.look; set(LOOKS, L); } } // bản gửi từ 2.18.6 trở về trước chưa ghi giờ sửa trang phục
  bag().apply(u, r.bag); if (globalThis.dispatchEvent) dispatchEvent(new CustomEvent('thl-prof', { detail: { u } })); // trang đang giữ hồ sơ trong bộ nhớ đọc lại
}
// ----- tủ hồ sơ trên máy thầy cô (mạng LAN, không cần Internet). Phiên này đang dựa trên bản rev nào thì nhớ ở 'thl.lan' -----
const lanAt = (u) => { const S = J(sessionStorage.getItem('thl.lan'), null); return S && S.u === u ? S : null; }, lanSet = (S) => sessionStorage.setItem('thl.lan', JSON.stringify(S));
const lan = async (u, d) => { const a = api(); return a && a.prof ? a.prof(u, d).catch(() => ({ off: true })) : { off: true }; };
async function pullLan(u) {
  const S = lanAt(u), r = await lan(u, { op: 'pull', rev: S && S.rev, t: S && S.t }); if (!r || r.off || !r.ok) return 'off';
  if (r.same) return 'ok'; if (r.prof) absorb(u, r); lanSet({ u, rev: r.rev, t: r.t, h: '' }); return r.prof ? 'ok' : 'none';
}
let lanP = null;
export function pushLan() { return (lanP = lanP || pushLan0().catch(() => false).finally(() => (lanP = null))); }
async function pushLan0() {
  const u = sessionStorage.getItem('thl.ic3.me'); if (!u) return false; if (!lanAt(u) && (await pullLan(u)) === 'off') return false;
  for (let k = 0; k < 4; k++) {
    if (sessionStorage.getItem('thl.ic3.me') !== u) return false; const S = lanAt(u), prof = get('thl.ic3.profiles', {})[u]; if (!S || !prof) return false;
    const b = bag(), bg = b.trim(b.collect(u)), h = hash(JSON.stringify([prof, bg])); if (h === S.h) return true; // không có gì mới
    const r = await lan(u, { op: 'push', base: S.rev, bt: S.t, prof, bag: bg }); if (!r || r.off) return false;
    if (r.ok) { lanSet({ u, rev: r.rev, t: r.t, h }); return true; }
    if (!r.conflict) return false; absorb(u, r); lanSet({ u, rev: r.rev, t: r.t, h: '' }); // máy khác vừa ghi: gộp rồi gửi lại
  }
  return false;
}
// tải từ máy thầy cô và từ Internet rồi gộp vào máy → 'ok' đã tải, 'none' chưa nơi nào có, 'off' không tới được đâu
export async function pull(u) {
  const a = await pullLan(u), c = pullCloud(u), b = a === 'off' ? await c : await Promise.race([c, new Promise((ok) => setTimeout(() => ok('off'), 5000))]); // đã có bản trong phòng thì không bắt em chờ Internet chậm
  return a === 'ok' || b === 'ok' ? 'ok' : a === 'off' && b === 'off' ? 'off' : 'none';
}
async function pullCloud(u) {
  const r = await api().accPull(u).catch(() => ({ off: true })); if (r && r.off) return 'off';
  absorb(u, r || {}); sessionStorage.setItem('thl.pulled', u); return r && r.prof ? 'ok' : 'none';
}
// gửi dữ liệu mới nhất. Nơi nào chưa tải về lần nào trong phiên này thì phải tải và gộp trước, không ghi đè bản mới hơn ở máy khác
export async function push() {
  const u = sessionStorage.getItem('thl.ic3.me'), h = sessionStorage.getItem('thl.ic3.h'), a = api(); if (!u || !h || !a || !a.accPush) return false;
  const L = pushLan(), cloud = async () => {
    if (sessionStorage.getItem('thl.pulled') !== u && (await pullCloud(u)) === 'off') return false;
    const b = bag(), p = get('thl.ic3.profiles', {})[u]; if (!p) return false;
    return a.accPush({ u, h, prof: p, look: get(LOOKS, {})[u] || null, bag: b.trim(b.collect(u)) }).catch(() => false);
  };
  const [x, y] = await Promise.all([L, cloud()]); return x || y;
}
// mọi trang có em đăng nhập: 10 giây xem lại một lần, có thay đổi thì cất vào tủ hồ sơ (rẻ, không dùng Internet)
export function keepLan() { if (keepLan.t || !api() || !api().prof) return; keepLan.t = setInterval(pushLan, 10000); }
