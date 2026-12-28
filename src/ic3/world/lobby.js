// Chơi cùng bạn: sảnh, phòng chờ, lời mời, xem trận, rủ bạn, và các lệnh của thầy cô trên máy học sinh.
// Mọi quyết định nằm ở máy thầy cô (rt-server.js); tệp này chỉ hiển thị và gửi lệnh. Không có ô nhập chữ tự do.
import { FLOW_INV } from './flow-client.js';
import { PLAY_INV } from './play-client.js';
import { NET } from './rt.js';
export const PLAY = { ball: ['ball', 'Bóng đá', 'Hai đội, 1 đến 6 bạn mỗi đội'], push: ['float', 'Đảo Phao Lăn', '2 đến 4 bạn, chơi 3 hiệp'], race: ['kart', 'Đường đua Bo Mạch', '2 đến 8 xe, chạy 3 vòng'], mix: ['rgb', 'Thi pha màu', 'Từ 1 bạn tới cả lớp'] };
const TEAM = ['Đỏ', 'Xanh dương', 'Vàng', 'Xanh lá'], BALL_TEAM = ['Đỏ', 'Xanh'], LV = ['Dễ', 'Vừa', 'Khó'], FIELD = ['Sân bóng mini (tối đa 3 đấu 3)', 'Sân bóng đá (tối đa 6 đấu 6)'];
const ASK = { dance: 'nhảy cùng', sit: 'ngồi cùng', photo: 'chụp ảnh chung' }, $ = (s, r = document) => r.querySelector(s);

export function createLobby(C) {
  const { rt, esc, ico, toast, portrait, audio, minis } = C; let ui = null, key = '', view = '', busy = false, inv = null, invT = 0, asked = new Map(), seenRes = '', lv = 0, studied = null, open_ = '';
  const lookOf = (s) => { if (s.p === rt.p) return C.look(); if (s.L) return s.L; const m = rt.mate(s.p), o = m && m.w && C.social.get(m.w); return o ? o.L : { animal: ['fox', 'panda', 'rabbit', 'bear', 'pig', 'cat', 'penguin', 'dog'][s.n.length % 8] }; };
  const say = (r) => { if (!r.ok) toast(r.msg || 'Chưa làm được, em thử lại nhé.'); return r.ok; };
  const run = async (a, d) => { if (busy) return false; busy = true; const r = await rt.cmd(a, d); busy = false; key = ''; draw(); return say(r) && r; };

  // ---------- cửa sổ ----------
  function show(v) { view = v; if (!ui) { ui = document.createElement('div'); ui.className = 'ov tb-ov lb-ov'; ui.hidden = true; document.body.appendChild(ui); ui.hidden = false; ui.addEventListener('click', click); ui.addEventListener('change', change); } key = ''; C.lock(true); draw(); }
  function hide() { if (!ui) return; ui.hidden = true; ui.remove(); ui = null; view = ''; key = ''; if (!minis.isOpen) C.lock(false); }
  function hub(g) { if (minis.net) minis.close(); const w = rt.why(g); if (w) return toast(w); if (rt.room) return rt.room.ph === 'play' ? play(rt.room) : show('room'); open_ = g || ''; show('hub'); }
  const netTag = () => `<span class="lb-net ${rt.st}" role="status"><i></i>${NET[rt.st]}</span>`;
  function draw() {
    if (!ui) return; if (view === 'room' && !rt.room) return hide(); const R = rt.room, k = JSON.stringify([view, rt.st, rt.ctl, view === 'hub' ? [rt.rooms, rt.roster, open_] : [R, rt.roster.map((x) => [x.p, x.g, x.st])], busy]); if (k === key) return; key = k;
    const a = document.activeElement, f = a && ui.contains(a) ? a.dataset.f || (a.dataset.a ? a.dataset.a + (a.dataset.v || '') : '') : '', sc = ui.querySelector('.lb-mates'), y = sc ? sc.scrollTop : 0;
    ui.innerHTML = `<header><button class="btn ghost sm" data-a="${view === 'room' ? 'leave' : 'x'}">${view === 'room' ? 'Rời phòng' : 'Đóng'}</button><b>${ico('people', 28)} ${view === 'room' ? esc(R.name) : 'Chơi cùng bạn'}</b>${netTag()}</header><main class="lb">${view === 'room' ? room(R) : lobby()}</main>`;
    const s2 = ui.querySelector('.lb-mates'); if (s2) s2.scrollTop = y; if (f) { const b = [...ui.querySelectorAll('[data-f],[data-a]')].find((e) => (e.dataset.f || e.dataset.a + (e.dataset.v || '')) === f); if (b) b.focus({ preventScroll: true }); }
  }
  function off() { return `<section class="lb-off">${ico('teacher', 84)}<h2>${rt.st === 'dup' ? 'Tài khoản của em đang mở ở máy khác' : rt.st === 'wait' || rt.st === 'again' ? 'Đang kết nối với máy thầy cô' : 'Chưa nối được máy thầy cô'}</h2><p>${rt.st === 'dup' ? 'Mỗi tài khoản chỉ chơi được trên một máy.' : 'Chơi cùng bạn cần máy thầy cô đang mở trong phòng máy. Em vẫn chơi được với bạn ảo.'}</p><div class="tb-b">${rt.st === 'dup' ? '<button class="btn" data-a="here">Chơi ở máy này</button>' : ''}</div></section>`; }
  function lobby() {
    if (!rt.up) return off(); const L = rt.rooms, lock = rt.ctl && rt.ctl.rooms;
    return `<section class="lb-main"><h3>Phòng đang mở</h3>${L.length ? `<div class="lb-rooms">${L.map((r) => { const P = PLAY[r.g], wait = r.ph !== 'play', late = r.g === 'mix', full = r.n >= r.max; return `<article>${ico(P[0], 44)}<div><b>${esc(r.name)}</b><small>${P[1]}, ${r.n}/${r.max} bạn${r.ph === 'play' ? ', đang chơi' : ''}${r.spec ? `, ${r.spec} bạn xem` : ''}</small></div>${wait || late ? `<button class="btn sm" data-a="join" data-v="${esc(r.id)}" ${full ? 'disabled' : ''}>${full ? 'Đủ người' : 'Vào phòng'}</button>` : `<button class="btn ghost sm" data-a="watch" data-v="${esc(r.id)}">Xem</button>`}</article>`; }).join('')}</div>` : `<p class="lb-no">Chưa có phòng nào. ${lock ? '' : 'Em mở phòng đầu tiên nhé!'}</p>`}
      <h3>Mở phòng mới</h3>${lock ? '<p class="lb-no">Thầy cô đang khoá tạo phòng.</p>' : `<div class="lb-new">${Object.entries(PLAY).map(([k, p]) => `<button data-a="new" data-v="${k}" class="${open_ === k ? 'on' : ''}" ${rt.why(k) ? 'disabled' : ''}>${ico(p[0], 52)}<b>${p[1]}</b><small>${rt.why(k) ? 'Thầy cô đang khoá' : p[2]}</small></button>`).join('')}</div>`}</section>${mates()}`;
  }
  function mates() {
    const R = rt.room, L = rt.roster.filter((m) => m.p !== rt.p && !(R && R.seats.some((s) => s.p === m.p && !s.left))), can = R && R.ph !== 'play' && R.seats.filter((s) => !s.left).length < R.max && !rt.watch;
    return `<aside class="lb-side"><h3>Bạn đang có mặt <span>${L.length}</span></h3><div class="lb-mates">${L.map((m) => `<div class="lb-m">${portrait(lookOf({ ...m, L: null }), 40)}<span><b>${esc(m.n)}</b><small>${m.g ? (m.st === 'play' ? 'Đang chơi ' : 'Trong phòng ') + PLAY[m.g][1] : 'Đang dạo đảo'}</small></span>${can ? `<button class="btn sm" data-a="inv" data-v="${esc(m.p)}" ${m.st === 'play' ? 'disabled' : ''}>Mời</button>` : `<button class="btn ghost sm" data-a="soc" data-v="${esc(m.p)}">Rủ</button>`}</div>`).join('') || `<p class="lb-no">${R ? 'Các bạn trong lớp đều đã ở đây hoặc chưa mở đảo.' : 'Chưa có bạn nào khác trong lớp đang mở đảo.'}</p>`}</div></aside>`;
  }
  const seat = (s, R, H) => `<div class="lb-s ${s.on ? '' : 'dc'} ${s.p === rt.p ? 'you' : ''}">${s.bot ? `<i class="lb-bot">${ico('robot', 44)}</i>` : portrait(lookOf(s), 56)}<span><b>${esc(s.n)}${s.p === rt.p ? ' (em)' : ''}</b><small>${!s.on ? 'Mất kết nối, đang chờ' : s.bot ? 'Máy chơi thay' : s.p === R.host ? 'Chủ phòng' : s.ready || R.by ? 'Sẵn sàng' : 'Chưa sẵn sàng'}</small></span>${s.on && (s.bot || s.ready || s.p === R.host || R.by) ? ico('check', 24) : ''}${H && !s.bot && s.p !== rt.p ? `<button class="lb-k" data-a="kick" data-v="${esc(s.p)}" aria-label="Mời ${esc(s.n)} ra khỏi phòng">✕</button>` : ''}</div>`;
  const sel = (k, v, L, dis) => `<select data-o="${k}" data-f="o${k}" ${dis ? 'disabled' : ''}>${L.map(([a, t]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  function room(R) {
    if (!rt.up) return off(); const H = R.host === rt.p, S = R.seats.filter((s) => !s.left), me = S.find((s) => s.p === rt.p), P = PLAY[R.g], T = R.tn, tn = R.g === 'ball' ? BALL_TEAM : TEAM, o = R.opt, G = rt.games[R.g] || {}, wait = S.filter((s) => !s.bot && s.p !== R.host && s.on && !s.ready).length, min = G.min || 1, d = !H;
    const opt = R.g === 'ball' ? `<label>Sân${sel('f', o.f, FIELD.map((t, i) => [i, t]), d)}</label><label>Thời gian${sel('sec', o.sec, [[60, '1 phút'], [120, '2 phút'], [180, '3 phút'], [300, '5 phút']], d)}</label>` : R.g === 'race' ? `<label>Số xe${sel('max', o.max, [2, 3, 4, 5, 6, 7, 8].map((n) => [n, n + ' xe']), d)}</label>` : R.g === 'mix' ? `<label>Số câu${sel('n', o.n, [3, 5, 8, 10, 15].map((n) => [n, n + ' câu']), d)}</label><label>Mỗi câu${sel('sec', o.sec, [20, 30, 40, 60, 90].map((n) => [n, n + ' giây']), d)}</label><label>Độ khó${sel('lv', o.lv, LV.map((t, i) => [i, t]), d)}</label><label>Chia đội${sel('teams', o.teams, [[0, 'Cá nhân'], [2, '2 đội'], [4, '4 đội']], d)}</label>` : '';
    const Z = R.ph === 'over' && R.res, res = Z ? `<div class="lb-res"><b>${Z.how ? 'Trận trước dừng sớm' : 'Trận vừa rồi'}</b><span>${R.g === 'ball' ? `Đỏ ${Z.score[0]} : ${Z.score[1]} Xanh` : Z.who.map((s, i) => [s, (Z.solo || Z.place)[i]]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([s, p]) => `${p}. ${esc(s.n)}`).join('   ')}</span></div>` : '';
    return `<section class="lb-main"><div class="lb-top">${ico(P[0], 64)}<div><h2>${P[1]}</h2><p>${S.length}/${R.max} người${R.spec ? `, ${R.spec} bạn xem` : ''}</p></div>${opt ? `<div class="lb-opt">${opt}</div>` : ''}</div>${res}
      ${T ? `<div class="lb-teams n${T}">${Array.from({ length: T }, (_, t) => `<div class="lb-t t${R.g === 'ball' && t ? 1 : t}"><h3>Đội ${tn[t]} <span>${S.filter((s) => s.team === t).length}</span></h3>${S.filter((s) => s.team === t).map((s) => seat(s, R, H)).join('')}${me && me.team !== t && !R.by ? `<button class="btn ghost sm" data-a="team" data-v="${t}">Vào đội này</button>` : ''}</div>`).join('')}</div>` : `<div class="lb-seats">${S.map((s) => seat(s, R, H)).join('')}${R.max <= 8 ? Array.from({ length: R.max - S.length }, () => '<div class="lb-s free">Chỗ trống</div>').join('') : ''}</div>`}
      <div class="lb-go">${R.by ? '<p>Chờ thầy cô bắt đầu.</p>' : H ? `${G.bots ? `<button class="btn ghost" data-a="bot" ${S.length >= R.max ? 'disabled' : ''}>Thêm bạn ảo</button>${S.some((s) => s.bot) ? '<button class="btn ghost" data-a="nobot">Bớt bạn ảo</button>' : ''}` : ''}<button class="btn" data-a="start" ${S.length < min || wait ? 'disabled' : ''}>Bắt đầu</button><p>${S.length < min ? `Cần ít nhất ${min} người chơi.` : wait ? `Còn ${wait} bạn chưa sẵn sàng.` : 'Mọi người đã sẵn sàng.'}</p>` : `<button class="btn ${me && me.ready ? 'ghost' : ''}" data-a="ready">${me && me.ready ? 'Khoan đã' : 'Sẵn sàng'}</button><p>${me && me.ready ? 'Chờ chủ phòng bắt đầu.' : 'Bấm Sẵn sàng khi em muốn chơi.'}</p>`}</div></section>${mates()}`;
  }
  async function click(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const a = b.dataset.a, v = b.dataset.v; audio && audio.sfx('click');
    if (a === 'x') return hide(); if (a === 'here') { rt.stop(); return setTimeout(rt.start, 200); } if (a === 'leave') { await run('leave'); return hide(); }
    if (a === 'new') return run('create', { g: v }); if (a === 'join') return run('join', { r: v }); if (a === 'watch') return watch(v); if (a === 'team') return run('team', { team: +v }); if (a === 'bot') return run('bot', {}); if (a === 'nobot') return run('bot', { off: 1 }); if (a === 'kick') return run('kick', { p: v });
    if (a === 'ready') { const me = rt.room.seats.find((s) => s.p === rt.p); return run('ready', { on: !me.ready }); } if (a === 'start') return run('start'); if (a === 'inv') { if (await run('inv', { p: v })) toast('Đã gửi lời mời. Chờ bạn trả lời nhé'); return; } if (a === 'soc') return social(v);
  }
  function change(e) { const k = e.target.dataset.o; if (k) run('opt', { o: { [k]: +e.target.value } }); }
  async function watch(id) { const r = await run('watch', { r: id }); if (r) hide(); }

  // ---------- rủ bạn ----------
  function social(p) {
    const m = rt.mate(p); if (!m) return toast('Bạn vừa rời đảo'); hide(); /* hộp thoại nằm dưới lớp sảnh nên phải đóng sảnh trước */ const box = C.modal(`<header class="g-h">${portrait(lookOf({ ...m, L: null }), 56)}<div><h2>${esc(m.n)}</h2><p>Bạn sẽ được hỏi trước, bạn có quyền từ chối.</p></div></header><div class="lb-soc">${[['hello', 'hand', 'Chào bạn'], ['dance', 'sound', 'Nhảy cùng'], ['sit', 'people', 'Ngồi cùng'], ['photo', 'camera', 'Chụp ảnh chung'], ['go', 'map', 'Rủ tới chỗ em']].map(([k, i, t]) => `<button data-k="${k}">${ico(i, 40)}<b>${t}</b></button>`).join('')}</div><div class="foot"><button class="btn ghost" data-block>Tạm không nhận lời rủ của bạn này</button><button class="btn" data-x>Đóng</button></div>`);
    const close = () => ($('#ovModal').hidden = true); box.querySelector('[data-block]').onclick = async () => { close(); if (say(await rt.cmd('block', { p }))) toast(`Trong 10 phút em sẽ không nhận lời mời của ${m.n}`); };
    box.querySelectorAll('[data-k]').forEach((b) => (b.onclick = async () => { const k = b.dataset.k; close(); const z = k === 'go' ? C.where() : undefined; if (k === 'go' && !z) return toast('Em đứng ở một chỗ chơi trên đảo rồi rủ bạn nhé'); if (!say(await rt.cmd('soc', { k, p, z }))) return; if (k === 'hello') { hide(); C.emote('wave', 2200); return toast(`Em đã chào ${m.n}`); } asked.set(p + k, Date.now()); toast(`Đã rủ ${m.n}. Chờ bạn trả lời nhé`); }));
  }
  const near = (w) => { const o = C.social.get(w); if (o) C.walkTo(o.av.position.x + 1.4, o.av.position.z + 1.4); };
  function together(k, w) { if (minis.isOpen) return; hide(); if (k === 'dance') { near(w); C.emote('dance', 9000); } if (k === 'sit') C.sit(w); if (k === 'photo') { near(w); C.emote('wave', 6000); setTimeout(() => { if (!minis.isOpen && !rtPlaying()) C.selfie(); }, 1800); } }
  function onSoc(m) {
    if (m.k === 'up') { const o = C.social.get(m.w); if (o) { C.sparkle(o.av.position); C.bubble(o.av, `Lên cấp ${m.v}!`); } return toast(`${m.n} vừa lên cấp ${m.v}`); }
    if (m.k === 'hello') { const o = C.social.get(m.w); if (o) C.bubble(o.av, 'Chào bạn!'); audio && audio.sfx('pop'); return toast(`${m.n} chào em`); }
    if (m.yes) { const t = asked.get(m.p + m.k); if (!t || Date.now() - t > 40000) return; asked.delete(m.p + m.k); toast(`${m.n} đồng ý`); return together(m.k, m.w); }
    card(m.k === 'go' ? `rủ em tới ${esc(C.zone(m.z) || 'chỗ bạn')}` : `rủ em ${ASK[m.k]}`, m, 20, () => { if (m.k === 'go') { hide(); return C.goTo(m.z); } rt.cmd('soc', { k: m.k, p: m.p, yes: 1 }).then((r) => r.ok && together(m.k, m.w)); }, () => {});
  }

  // ---------- thẻ lời mời ----------
  function card(txt, m, sec, yes, no, block) {
    drop(); inv = Object.assign(document.createElement('div'), { className: 'lb-inv' }); inv.setAttribute('role', 'alertdialog'); inv.setAttribute('aria-label', 'Lời mời'); inv.dataset.id = m.id || '';
    inv.innerHTML = `${portrait(lookOf({ p: m.p, n: m.n }), 56)}<p><b>${esc(m.n)}</b> ${txt}</p><div><button class="btn sm" data-y>Đồng ý</button><button class="btn ghost sm" data-n>Để sau</button>${block ? '<button class="lb-bl" data-b>Chặn 10 phút</button>' : ''}</div><u style="animation-duration:${sec}s"></u>`;
    document.body.appendChild(inv); audio && audio.sfx('pop'); invT = setTimeout(drop, sec * 1000); const w = (f) => () => { drop(); f && f(); }; inv.querySelector('[data-y]').onclick = w(yes); inv.querySelector('[data-n]').onclick = w(no); if (block) inv.querySelector('[data-b]').onclick = w(block);
  }
  function drop() { clearTimeout(invT); if (inv) inv.remove(); inv = null; }
  const rtPlaying = () => !!(rt.room && rt.room.ph === 'play' && !rt.watch);

  // ---------- vào trận ----------
  // mã trận đã nhận thưởng được ghi trước khi cộng, nên tải lại trang hay nối lại cũng không cộng lần hai
  function pay(r) { const Z = r.res, i = Z ? Z.who.findIndex((s) => s.p === rt.p) : -1; if (i < 0 || !Z.pay.includes(rt.p)) return 0; const all = C.store.get('thl.ic3.paid', {}), k = C.key(), L = Array.isArray(all[k]) ? all[k] : []; if (L.includes(Z.id)) return 0; all[k] = [...L, Z.id].slice(-80); C.store.set('thl.ic3.paid', all); if (!(C.store.get('thl.ic3.paid', {})[k] || []).includes(Z.id)) return 0; return C.onEnd(!!Z.win[i], PLAY[r.g][1]) || 0; }
  function play(r, fresh) {
    $('#ovModal').hidden = true; if (r.g === 'ball') { hide(); const i = r.seats.findIndex((s) => s.p === rt.p), F = C.fields[r.opt.f]; if (fresh && i >= 0 && r.sp) { C.teleport(r.sp[i][0], r.sp[i][1], r.seats[i].team ? -Math.PI / 2 : Math.PI / 2); toast(`Em ở đội ${BALL_TEAM[r.seats[i].team]}. ${r.seats[i].team ? 'Sút sang trái' : 'Sút sang phải'} bảng tỉ số để ghi bàn!`, 6000); } else if (i < 0) C.walkTo(F.x, F.z + F.d + 2.5); return; }
    if (minis.net && minis.net.id === r.id && minis.net.no === r.no) return; hide(); minis.openNet(r, { rt, lookOf, pay, quit: () => rt.cmd('leave'), lobby: () => (rt.watch ? rt.cmd('leave').then(() => hub()) : rt.room ? show('room') : hub()) });
  }
  function ballOver(r) { const Z = r.res, i = Z.who.findIndex((s) => s.p === rt.p); if (i < 0) return; const xp = pay(r), d = Z.score, w = Z.win[i], tie = d[0] === d[1]; audio && audio.sfx(Z.how ? 'pop' : w ? 'victory' : 'success'); const box = C.modal(`<div class="lb-fin">${ico(w && !Z.how ? 'trophy' : 'ball', 88)}<h2>${Z.how ? 'Thầy cô đã kết thúc trận' : tie ? 'Hai đội hoà nhau!' : w ? 'Đội em thắng rồi!' : 'Đội bạn thắng'}</h2><p class="lb-sc"><b class="r">Đỏ</b><strong>${d[0]} : ${d[1]}</strong><b class="b">Xanh</b></p>${xp ? `<p class="mn-xp"><b>+${xp} XP</b></p>` : ''}<div class="tb-b"><button class="btn" data-l>Về phòng chờ</button><button class="btn ghost" data-q>Rời phòng</button></div></div>`); const close = () => ($('#ovModal').hidden = true); box.querySelector('[data-l]').onclick = () => { close(); if (rt.room) show('room'); }; box.querySelector('[data-q]').onclick = () => { close(); rt.cmd('leave'); }; }

  rt.on('room', ({ r, was, why }) => {
    if (!r) { if (minis.net) minis.close(); if (view === 'room') hide(); if (was || why) { if (why === 'gv') toast('Thầy cô đã đóng phòng này'); else if (why === 'boot') toast('Máy thầy cô vừa mở lại nên trận cũ đã dừng', 6000); else if (why === 'empty') toast('Phòng đã đóng'); } return; }
    const fresh = !was || was.id !== r.id || was.no !== r.no || was.ph !== r.ph;
    if (r.ph === 'play') { if (fresh || (r.g !== 'ball' && !minis.net)) play(r, !!was && was.id === r.id && was.ph !== 'play'); }
    else if (r.ph === 'over' && r.res) { if (minis.net && minis.net.id === r.id && minis.net.no === r.no) { seenRes = r.res.id; minis.netOver(r); } else if (seenRes !== r.res.id) { seenRes = r.res.id; if (r.g === 'ball' && was && was.ph === 'play') ballOver(r); else { const xp = pay(r); if (xp) toast(`Trận vừa rồi đã xong, em được +${xp} XP`); if (!rt.watch) show('room'); else rt.cmd('leave'); } } }
    else if (!was || was.id !== r.id) { if (minis.isOpen) minis.close(); C.quitTables(); if (r.by) { audio && audio.sfx('teacher'); toast('Thầy cô mời cả lớp vào cuộc thi', 4500); } show('room'); }
    draw();
  });
  rt.on('s', (m) => minis.netSnap(m)); rt.on('e', (m) => minis.netEvents(m)); rt.on('list', draw); rt.on('soc', onSoc);
  rt.on('iv', (m) => card(`mời em chơi <b>${PLAY[m.g][1]}</b>`, m, m.s, async () => { const r = await rt.cmd('ans', { id: m.id, ok: true }); say(r); }, () => rt.cmd('ans', { id: m.id, ok: false }), () => rt.cmd('ans', { id: m.id, ok: false, block: true })));
  rt.on('ivx', (m) => { if (inv && inv.dataset.id === m.id) { drop(); if (m.why === 'cancel') toast('Bạn đã huỷ lời mời'); } }); rt.on('ivr', (m) => toast(m.ok ? `${m.n} đã vào phòng` : m.why === 'late' ? `${m.n} chưa trả lời` : m.why === 'no' ? `${m.n} hẹn em lúc khác nhé` : `${m.n} không vào được phòng`));
  rt.on('call', () => { if (minis.isOpen && !minis.net) minis.close(); C.quitTables(); hide(); audio && audio.sfx('teacher'); toast('Thầy cô gọi cả lớp ra quảng trường', 6000); if (!rtPlaying()) C.plaza(); });
  // phòng thi vừa mở cho lớp em: một nút là vào sân, không phải gõ mã. Đang ở trong phòng rồi thì bỏ qua.
  let arT = 0; const onAr = (m) => {
    const old = document.getElementById('arInv'); if (old) old.remove(); clearTimeout(arT); if (m.off || !m.code) return; if (C.arena.active()) { arT = setTimeout(onAr, 1500, m); return; } /* còn ở màn kết quả trận trước: rời ra là thấy lời mời */ if (C.arena.left(m.code)) return; audio && audio.sfx('teacher');
    const e = Object.assign(document.createElement('div'), { id: 'arInv', className: 'lb-inv ar' }); e.setAttribute('role', 'alertdialog'); e.setAttribute('aria-label', 'Thầy cô mời vào phòng thi'); const NM = { bell: ['bell', 'Rung chuông vàng'], race: ['car', 'Đua xe kiến thức'], tug: ['rope', 'Kéo co'], ...FLOW_INV }[m.mode] || ['swords', 'Đấu trường'];
    e.innerHTML = `${ico(NM[0], 48)}<p>Thầy cô mời cả lớp vào <b>${NM[1]}</b><br>${esc(m.title || '')}</p><div><button class="btn sm" data-y>Vào sân</button><button class="btn ghost sm" data-n>Để sau</button></div>`; document.body.appendChild(e);
    e.querySelector('[data-n]').onclick = () => e.remove(); e.querySelector('[data-y]').onclick = async (ev) => { ev.target.disabled = true; if (minis.isOpen) minis.close(); C.quitTables(); hide(); const r = await C.arena.joinCode(m.code); if (r.ok) e.remove(); else { ev.target.disabled = false; toast(r.msg || 'Chưa vào được phòng, em thử lại nhé.'); } };
  }; rt.on('ar', onAr);
  rt.on('bye', (why) => { if (why === 'dup') toast('Tài khoản của em vừa mở ở máy khác. Máy này dừng chơi chung.', 7000); });
  let wasNet = ''; rt.on('net', (st) => { draw(); if (wasNet && rtLost(wasNet) && rt.up) toast('Đã kết nối lại'); wasNet = st; tag(); }); const rtLost = (s) => s === 'again' || s === 'lost';
  // nhãn mạng khi đang ở trong phòng mà cửa sổ sảnh không mở (đang đá bóng ngoài sân)
  function tag() { let e = $('#lbTag'); const on = !!rt.room && !ui && !minis.isOpen && rt.st !== 'ok'; if (!on) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'lbTag'; document.body.appendChild(e); } e.innerHTML = netTag(); }
  // chế độ học và khoá trò: áp dụng cả cho trò chơi một mình; tải lại trang vẫn giữ vì lệnh nằm ở máy thầy cô
  function ctl() { const c = rt.ctl, on = !!(c && c.study); let b = $('#lbStudy'); if (on && !b) { b = Object.assign(document.createElement('div'), { id: 'lbStudy' }); b.setAttribute('role', 'status'); b.innerHTML = `${ico('book', 26)}<span>Lớp đang học bài. Trò chơi tạm khoá.</span><button class="btn sm">Mở bài học</button>`; b.querySelector('button').onclick = () => C.study(); document.body.appendChild(b); } if (!on && b) b.remove(); if (studied === false && on) { audio && audio.sfx('teacher'); C.study(); } if (studied && !on) toast('Thầy cô đã mở lại trò chơi'); if (c || rt.st === 'off') studied = on; if (minis.isOpen && !minis.net && rt.why(minis.game)) { minis.close(); toast(rt.why(minis.game) || 'Thầy cô đang khoá trò này.'); } if (on) { C.quitTables(); hide(); } draw(); }
  rt.on('ctl', ctl);
  return { hub, show, get isOpen() { return !!ui; }, together: () => rt.up && !rt.watch, playWith: (g) => hub(g), watch, _view: () => view,
    tick() { tag(); const n = C.level(); if (lv && n > lv && rt.up) rt.cmd('soc', { k: 'up', v: n }); lv = n; } };
}
