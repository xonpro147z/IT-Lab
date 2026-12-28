// Kênh thời gian thực phía trang: nhận tin từ tiến trình chính (rt-client.js), giữ danh sách phòng, bạn trong lớp, quyền của thầy cô, và phát tin cho từng phần.
const mono = () => performance.timeOrigin + performance.now();
export const NET = { off: 'Chưa nối máy thầy cô', wait: 'Đang kết nối', ok: 'Đã kết nối', slow: 'Kết nối chậm', again: 'Đang kết nối lại', lost: 'Mất kết nối', dup: 'Tài khoản đang mở ở máy khác' };
export function createRT({ api, me, worldId }) {
  const on = new Map(), R = { st: 'off', rtt: 0, jit: 0, off: 0, ctl: null, p: '', games: {}, rooms: [], roster: [], room: null, watch: false, on(t, f) { (on.get(t) || on.set(t, new Set()).get(t)).add(f); return () => on.get(t).delete(f); } }; let skew = null, mine = false; // skew: giờ tiến trình chính trừ giờ trang; tin đi mất ít thời gian nhất cho số lớn nhất, sát thật nhất
  const emit = (t, m) => { for (const f of on.get(t) || []) try { f(m); } catch (e) { console.error('Kênh trực tiếp:', t, e); } };
  R.now = () => mono() + (skew || 0) + R.off; // giờ của máy thầy cô, ước lượng từ lượt đo nhanh nhất
  Object.defineProperty(R, 'up', { get: () => R.st === 'ok' || R.st === 'slow' }); // mất kết nối là hết quyền chơi chung, không giả vờ còn nối
  R.cmd = (a, d) => (api && api.rt ? api.rt('cmd', { a, d }).catch(() => ({ ok: false, msg: 'Lỗi kết nối.' })) : Promise.resolve({ ok: false, msg: 'Cần mở bằng ứng dụng IT Island.' }));
  R.put = (d) => { if (R.up && api.rtPut) api.rtPut(d); };
  R.why = (g) => (!R.ctl ? '' : R.ctl.study ? 'Thầy cô đang cho lớp học bài. Trò chơi sẽ mở lại sau nhé.' : g && R.ctl.games.includes(g) ? 'Thầy cô đang khoá trò này.' : ''); // áp dụng cho cả trò chơi một mình
  R.mate = (p) => R.roster.find((x) => x.p === p); R.byW = (w) => R.roster.find((x) => x.w === w);
  R.seat = () => (R.room ? R.room.seats.findIndex((s) => s.p === R.p) : -1);
  const net = (m) => { if (Number.isFinite(m.mn)) skew = skew === null ? m.mn - mono() : Math.max(skew, m.mn - mono()); const was = R.st; Object.assign(R, { st: m.st, rtt: m.rtt, jit: m.jit, off: m.off || 0, ctl: m.ctl }); if (was !== R.st) { if (!R.up) { R.roster = []; R.rooms = []; } emit('net', R.st); } emit('ctl', R.ctl); };
  async function hello() { const m = me(); if (!m) return; await R.cmd('me', { w: worldId(), L: m.look }); await R.cmd('sync'); emit('ready'); }
  function recv(m) {
    if (m.t === 'net') return net(m); if (m.t === 'wel') { R.p = m.p; R.games = m.games; R.ctl = m.ctl; if (m.re && !m.same && R.room) { R.room = null; emit('room', { r: null, why: 'boot' }); } emit('ctl', R.ctl); return hello(); }
    if (m.t === 'ctl') { R.ctl = m.ctl; return emit('ctl', R.ctl); } if (m.t === 'ls') { R.rooms = m.l; return emit('list'); } if (m.t === 'ro') { R.roster = m.l; return emit('list'); }
    if (m.t === 'rm') { const was = R.room; R.room = m.r; R.watch = !!m.r && !m.r.seats.some((s) => s.p === R.p && !s.left); return emit('room', { r: m.r, was, why: m.why }); }
    if (m.t === 'bye') return emit('bye', m.why); emit(m.t, m);
  }
  if (api && api.onRT) { api.onRT(recv); addEventListener('pagehide', () => { if (mine) api.rt('away'); }); }
  R.start = () => { if (!api || !api.rt) return; mine = true; const m = me(); api.rt('open', { n: m.name, c: m.class }).then((s) => s && net(s)).catch(() => {}); };
  R.stop = () => { mine = false; if (api && api.rt) api.rt('close'); };
  return R;
}
