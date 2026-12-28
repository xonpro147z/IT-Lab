// Thăm nhà bạn, phía học sinh: gửi nhà mình lên máy thầy cô, mời, nhận lời, vào xem, về. Mọi quyền do rt-home.js trên máy thầy cô quyết định.
import { ico } from './ci.js';
import { fixHome, packItems, unpackItems } from './home-data.js';
import { pubPets, petOf } from './pet-data.js';
const WHY = { kick: 'Chủ nhà mời khách về. Hẹn em lần sau nhé.', close: 'Chủ nhà vừa đóng cửa.', owner: 'Chủ nhà mất kết nối nên cuộc thăm kết thúc.', gv: 'Thầy cô vừa tạm khoá thăm nhà.' }, NO = { no: 'hẹn em lúc khác', late: 'chưa trả lời', gone: 'đang bận hoặc vừa rời lớp' };

export function createVisit(C) { // C: { rt, esc, toast, audio, getMe, lv, openHome(visit), openMine(), wallet() }
  const { rt, esc, toast, audio } = C; let home = null, inHouse = '', guests = [], st = { open: false, lock: false }, ask = null, waitP = new Map();
  const el = Object.assign(document.createElement('div'), { className: 'duobar hm-ask', hidden: true }); el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'Lời mời thăm nhà'); document.body.appendChild(el);
  // phần gửi đi: bố cục, màu, thú, số thành tích. Không có điểm, số dư, lịch sử
  function pack() { const me = C.getMe(), h = me.home, W = C.wallet(); return { items: packItems(h.items), wall: h.wall, wm: h.wm, floor: h.floor, ext: h.ext, show: { lv: C.lv(), pass: (me.passLog || []).length, arena: (me.arenaWins || []).length, photo: h.photo !== false, pets: pubPets(me) } }; }
  async function publish(on = !!home && !home.visit) { const me = C.getMe(); if (!rt.up || !me) return; if (fixHome(me)) C.save(); const r = await rt.cmd('hset', { d: pack(), on, open: !!me.home.open }); if (!r.ok && on && r.msg && !publish.told) { publish.told = 1; } st.why = r.ok ? '' : r.msg; if (home && !home.visit) home.redraw(); }
  const why = () => (!rt.up ? 'Vào mạng lớp khi máy thầy cô đang mở để đón khách và sang nhà bạn.' : rt.why('home') || st.why || '');
  // ---------- mục Khách trong nhà mình ----------
  function guestsTab() {
    const me = C.getMe(), h = me.home, w = why(), inside = guests.filter((g) => g.p !== rt.p), L = rt.roster.filter((x) => x.p !== rt.p), op = (k, on, t, d) => `<label class="hm-op"><input type="checkbox" data-ho="${k}" ${on ? 'checked' : ''}><span>${t}<small>${d}</small></span></label>`;
    return `${w ? `<p class="pt-note">${esc(w)}</p>` : ''}${op('open', h.open, 'Mở cửa cho cả lớp', 'Bạn cùng lớp vào được mà không cần mời')}${op('lock', st.lock, 'Khoá cửa', 'Khách đang ở trong vẫn ở lại, không ai vào thêm')}${op('photo', h.photo !== false, 'Cho khách chụp ảnh', 'Ảnh chỉ nằm trong Album của người chụp')}
      <p class="pt-note">Khách chỉ đi xem và chơi với thú cưng. Khách không dời được đồ, không thấy điểm hay ví của em.</p>
      ${inside.length ? `<h3>Khách trong nhà</h3>${inside.map((g) => `<div class="hm-gr"><b>${esc(g.n)}</b><button class="btn sm ghost" data-hv="kick" data-p="${g.p}">Mời về</button></div>`).join('')}<button class="btn ghost" data-hv="all">Mời tất cả khách về</button>` : ''}
      <h3>Mời bạn cùng lớp</h3>${w ? '' : L.some((x) => !inside.some((g) => g.p === x.p)) ? L.filter((x) => !inside.some((g) => g.p === x.p)).map((x) => `<div class="hm-gr"><b>${esc(x.n)}</b>${x.h ? `<button class="btn sm ghost" data-hv="go" data-p="${x.p}">Sang chơi</button>` : ''}<button class="btn sm" data-hv="${waitP.has(x.p) ? 'cancel' : 'inv'}" data-p="${x.p}">${waitP.has(x.p) ? 'Huỷ lời mời' : 'Mời'}</button></div>`).join('') : `<p class="pt-note">${L.length ? 'Các bạn đang chơi đều ở trong nhà em rồi.' : 'Chưa có bạn nào trong lớp đang ở trên đảo.'}</p>`}`;
  }
  async function onGuest(d) { const run = async (a, x) => { const r = await rt.cmd(a, x); if (!r.ok) toast(r.msg || 'Chưa làm được, em thử lại nhé.'); return r.ok; };
    if (d.hv === 'inv') { if (await run('hinv', { p: d.p })) { waitP.set(d.p, 1); audio.sfx('pop'); } } else if (d.hv === 'cancel') { waitP.delete(d.p); await run('hinvx', { p: d.p }); } else if (d.hv === 'kick') await run('hkick', { p: d.p }); else if (d.hv === 'all') await run('hkick', { all: true }); else if (d.hv === 'go') return go(d.p); if (home) home.redraw(); }
  async function toggle(k, v) { const me = C.getMe(); if (k === 'lock') { const r = await rt.cmd('hlock', { on: v }); if (!r.ok) toast(r.msg); st.lock = r.ok && v; } else { me.home[k] = v; me.homeAt = Date.now(); C.save(); await publish(); } if (home) home.redraw(); }
  document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.ho; if (k) toggle(k, e.target.checked); });
  async function go(p) { const r = await rt.cmd('hgo', { o: p }); if (!r.ok) toast(r.msg); return r.ok; }

  // ---------- lời mời đến ----------
  function drawAsk() { el.hidden = !ask; if (ask) el.innerHTML = `<p><b>${esc(ask.n)}</b> mời em sang thăm nhà</p><div><button data-a="yes" class="ok">${ico('house', 22)}Sang chơi</button><button data-a="no">Để sau</button></div>`; }
  el.onclick = async (e) => { const b = e.target.closest('[data-a]'); if (!b || !ask) return; const a = ask; ask = null; drawAsk(); const r = await rt.cmd('hans', { o: a.o, ok: b.dataset.a === 'yes' }); if (!r.ok && b.dataset.a === 'yes') toast(r.msg); };
  rt.on('hiv', (m) => { if (C.busy()) return rt.cmd('hans', { o: m.o, ok: false }); ask = m; drawAsk(); audio.sfx('notify'); clearTimeout(drawAsk.t); drawAsk.t = setTimeout(() => { ask = null; drawAsk(); }, 28000); });
  rt.on('hivx', (m) => { if (ask && ask.o === m.o) { ask = null; drawAsk(); } });
  rt.on('hivr', (m) => { waitP.delete(m.p); toast(m.ok ? `${m.n} đang sang nhà em` : `${m.n} ${NO[m.why] || 'chưa sang được'}`); if (home) home.redraw(); });
  // ---------- trong nhà ----------
  rt.on('hin', (m) => { if (home) { home.leaving = true; home.close(); } const d = { ...m.d, items: unpackItems(m.d.items) }, s = m.d.show; inHouse = m.o; C.openHome({ p: m.o, n: m.n, L: m.L, d, show: { ...s, pets: (s.pets || []).map((q) => [q[0], q[1], q[2], C.accOf(q[3])]) } }); if (home) home.setMates(guests.length && guests.o === m.o ? guests : []); toast(`Em đang ở nhà ${m.n}`); });
  rt.on('hs', (m) => { guests = m.l; guests.o = m.o; if (m.o === rt.p) { st = { ...st, open: m.open, lock: m.lock }; if (m.off && home && !home.visit) toast(WHY.gv); } if (home && (home.visit ? m.o === inHouse : m.o === rt.p)) { home.setMates(m.l); if (!home.visit) home.redraw(); } });
  rt.on('hd', (m) => { if (home && home.visit && m.o === inHouse) home.remake({ ...m.d, items: unpackItems(m.d.items) }); });
  rt.on('hh', (m) => home && home.pos(m.l)); rt.on('he', (m) => home && home.emo(m.p, m.e)); rt.on('hp', (m) => { if (!home) return; home.petted(m.i); if (!home.visit) { const g = guests.find((x) => x.p === m.p), me = C.getMe(), p = petOf(me, me.petTeam[m.i]); if (g && p) toast(`${g.n} đang vuốt ve ${p.name}`, 1800); } });
  rt.on('hout', (m) => { if (home && home.visit) { home.leaving = true; home.close(); } inHouse = ''; toast(WHY[m.why] || 'Cuộc thăm nhà đã kết thúc.', 4000); });
  rt.on('ready', () => { const me = C.getMe(); if (me && ((me.home && me.home.open) || (home && !home.visit))) publish(); }); rt.on('ctl', () => home && !home.visit && home.redraw()); rt.on('list', () => home && !home.visit && home.redraw());
  let lostT = 0; rt.on('net', () => { clearTimeout(lostT); if (!rt.up && home && home.visit) lostT = setTimeout(() => { if (!rt.up && home && home.visit) { home.leaving = true; home.close(); toast('Mất kết nối với máy thầy cô nên em về đảo.'); } }, 4000); });
  return { guestsTab, onGuest, publish, go, get home() { return home; },
    attach(h) { home = h; if (!h.visit) { publish(true); setTimeout(() => home === h && h.setMates(guests.o === rt.p ? guests : []), 0); } },
    detach(h) { if (home !== h) return; home = null; if (h.visit) { inHouse = ''; if (!h.leaving) rt.cmd('hleave'); } else { const me = C.getMe(); rt.cmd(me.home.open || guests.some((g) => g.p !== rt.p) ? 'hleave' : 'hclose'); } } };
}
