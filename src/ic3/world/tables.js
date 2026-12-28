// Nhà trò chơi: bàn chơi chung của các bạn trên đảo (Bài Màu, Cờ vua, Tỉ phú Đảo, Ma Sói).
// Máy bạn chủ bàn giữ luật (tb-*.js) và phát phần ai cũng được thấy trong trạng thái (tb); phần riêng (bài trên tay, vai) gửi thẳng cho từng bạn.
// Bạn rời bàn, rớt mạng hay để quá giờ thì máy đi thay, bàn không bị kẹt.
import Cards from './tb-cards.js';
import Chess, { moves } from './tb-chess.js';
import Tycoon from './tb-tycoon.js';
import Wolf, { SAY } from './tb-wolf.js';
import { createDraw } from './tb-view.js';

export const GAMES = { cards: Cards, chess: Chess, tycoon: Tycoon, wolf: Wolf };
const $ = (s, r = document) => r.querySelector(s), cut = (s, n) => String(s || '').slice(0, n);

export function createTables(C) {
  const { esc, toast, modal, social, ico } = C;
  let wasMy = false, host = null, joined = null, ui = null, key = '', priv = null, privAt = 0, sel = -1, paid = new Set(), say = -1, cell = -1, up = null, seenAt = 0, lastTick = 0;
  const me = () => C.getMe() || {}, isBot = (i) => !!host.P[i].bot;

  // ---------- chủ bàn ----------
  function open(g) { const no = C.why && C.why(); if (no) return toast(no); joined = null; priv = null; host = { g, c: String(1000 + Math.floor(Math.random() * 9000)), ph: 'lb', P: [{ id: me().id, n: cut(me().name || 'Em', 22) }], S: null, sent: [], pv: [], gid: '', tk: -1, dl: 0, botAt: 0 }; show(); }
  function addBot() { const G = GAMES[host.g]; if (host.ph !== 'lb' || host.P.length >= G.max) return; const k = host.P.filter((p) => p.bot).length + 1; host.P.push({ id: 'bot:' + k, n: `Bạn ảo ${k}`, bot: 1 }); key = ''; }
  function start() {
    const G = GAMES[host.g]; if (host.P.length < G.min) return toast(`Cần ít nhất ${G.min} người. Bấm "Thêm bạn ảo" nếu chưa đủ bạn.`);
    host.S = G.make(host.P.length, Math.random, Date.now()); host.ph = 'play'; host.gid = Date.now().toString(36); host.sent = []; host.pv = host.P.map(() => 0); host.tk = -1; key = ''; push();
  }
  // gửi phần riêng khi có thay đổi; máy bạn thấy số bản lệch với pv thì xin lại (tq)
  function push(force = -1) {
    const G = GAMES[host.g], N = host.P.map((p, i) => (p.bot ? null : JSON.stringify(G.priv(host.S, i)))), all = G.secret && N.some((s, i) => s !== null && s !== host.sent[i]); // trò giấu vai: tăng số bản của MỌI người cùng lúc, nếu không ai cũng đoán được bạn nào vừa hành động trong đêm
    host.P.forEach((p, i) => {
      if (p.bot) return; const s = N[i], d = JSON.parse(s); if (host.sent[i] === s && force !== i && !all) return; if (host.sent[i] !== s || all) host.pv[i]++; host.sent[i] = s;
      if (i === 0) priv = { v: host.pv[0], d }; else social.send(p.id, 'tp', { c: host.c, i, v: host.pv[i], d, g: host.gid });
    });
  }
  function doMove(i, m) { const G = GAMES[host.g]; if (host.ph !== 'play' || !G.move(host.S, i, m, Date.now())) return false; push(); if (G.end(host.S)) host.ph = 'end'; return true; }
  function hostTick(now) {
    if (!host || host.ph !== 'play') return; const G = GAMES[host.g], S = host.S;
    host.P.forEach((p, i) => { if (i && !p.bot) { if (social.get(p.id)) p.gone = 0; else if (!p.gone) p.gone = now; else if (now - p.gone > 20000) { p.bot = 1; toast(`${p.n} mất kết nối, máy đi thay.`); } } });
    if (G.tick) { G.tick(S, now, isBot); push(); if (G.end(S)) host.ph = 'end'; return; }
    const [i] = G.turn(S); if (i === undefined) { if (G.end(S)) host.ph = 'end'; return; }
    if (host.tk !== S.tk) { host.tk = S.tk; host.dl = now + G.sec * 1000; host.botAt = now + 900 + Math.random() * 1200; }
    if (isBot(i) ? now >= host.botAt : now >= host.dl) { const m = G.bot(S, i); if (m) doMove(i, m); }
  }
  function state() {
    if (!host) return undefined; const G = GAMES[host.g], play = host.ph !== 'lb';
    const o = { c: host.c, g: host.g, ph: host.ph, i: host.gid, P: host.P.map((p) => (p.bot ? [0, cut(p.n, 14), 1] : [p.id, cut(p.n, 14)])), s: play ? G.pub(host.S, Date.now()) : undefined, pv: play ? host.pv : undefined, d: play && !G.tick ? Math.max(0, Math.ceil((host.dl - Date.now()) / 1000)) : undefined };
    if (JSON.stringify(o).length > 1050) o.P = o.P.map((p) => [0, p[1], p[2]]); // Firebase nhận tối đa 1500 ký tự mỗi em: bàn đông thì bỏ mã người chơi (ảnh đại diện thành thú chung)
    return o;
  }

  // ---------- người vào bàn ----------
  function join(hid) { const no = C.why && C.why(); if (no) return toast(no); const o = social.get(hid), tb = o && o.st && o.st.tb; if (!valid(tb) || tb.ph !== 'lb') return toast('Bàn này đã bắt đầu hoặc đã đóng.'); if (tb.P.length >= GAMES[tb.g].max) return toast('Bàn đã đủ người.'); host = null; priv = null; joined = { hid, c: tb.c, seat: -1, at: Date.now() }; social.send(hid, 'tj', { c: tb.c, n: me().name }); show(); }
  const safe = (v) => !/[<>&\\]/.test(JSON.stringify(v) || ''); // dữ liệu từ máy bạn được vẽ thẳng ra giao diện: có ký tự HTML thì bỏ
  const valid = (t) => !!(t && typeof t.g === 'string' && Object.hasOwn(GAMES, t.g) && safe(t.s) && ['lb', 'play', 'end'].includes(t.ph) && Array.isArray(t.P) && t.P.length <= 12 && t.P.every((p) => Array.isArray(p)) && (t.ph === 'lb' || (t.s && typeof t.s === 'object')));
  const rooms = () => social.others().filter((o) => valid(o.st.tb)).map((o) => ({ id: o.id, h: o.n, tb: o.st.tb }));
  function view() { if (host) return state(); if (!joined) return null; const o = social.get(joined.hid), t = o && o.st && o.st.tb; return valid(t) && t.c === joined.c ? t : null; }
  function act(m) { if (host) { if (!doMove(0, m)) return; } else if (joined && joined.seat >= 0) social.send(joined.hid, 'tm', { c: joined.c, m }); C.audio && C.audio.sfx(moveSnd((host || view() || {}).g)); sel = -1; up = null; key = ''; }
  const moveSnd = (g) => ({ chess: 'piece', tycoon: 'dice', cards: 'card' }[g] || 'click');
  function leave() { if (joined) social.send(joined.hid, 'tl', { c: joined.c }); if (host) host.P.forEach((p, i) => { if (i && !p.bot) social.send(p.id, 'tk', { c: host.c }); }); host = joined = priv = null; if (ui) { ui.hidden = true; ui.remove(); ui = null; } C.lock(false); }
  function onEvent(ev) {
    const d = ev.data || {}; if (!/^t[jmlqspk]$/.test(ev.type)) return false;
    if (host && d.c === host.c) {
      const i = host.P.findIndex((p) => p.id === ev.from);
      if (ev.type === 'tj' && host.ph === 'lb') { if (i < 0 && host.P.length < GAMES[host.g].max) { host.P.push({ id: ev.from, n: cut(d.n || ev.n || 'Bạn', 22) }); C.audio && C.audio.sfx('join'); toast(`${d.n || 'Một bạn'} đã ngồi vào bàn!`); } const k = host.P.findIndex((p) => p.id === ev.from); if (k > 0) seats(); key = ''; }
      if (ev.type === 'tm' && i > 0 && !host.P[i].bot) doMove(i, d.m);
      if (ev.type === 'tq' && i > 0) { social.send(ev.from, 'ts', { c: host.c, i }); if (host.S) push(i); }
      if (ev.type === 'tl' && i > 0) { toast(`${host.P[i].n} đã rời bàn.`); if (host.ph === 'lb') { host.P.splice(i, 1); seats(); } else host.P[i].bot = 1; key = ''; }
    }
    if (joined && ev.from === joined.hid && d.c === joined.c) {
      if (ev.type === 'ts') { joined.seat = d.i | 0; key = ''; }
      if (ev.type === 'tp' && safe(d.d)) { joined.seat = d.i | 0; if (d.g !== joined.g) { joined.g = d.g; priv = null; } if (!priv || d.v >= priv.v) { priv = { v: d.v, d: d.d }; key = ''; } }
      if (ev.type === 'tk') { toast('Chủ bàn đã dọn bàn.'); joined = null; leave(); }
    }
    return true;
  }
  const seats = () => host.P.forEach((p, i) => { if (i && !p.bot) social.send(p.id, 'ts', { c: host.c, i }); }); // có người ra: số ghế đổi

  // ---------- sảnh ----------
  function hub() {
    const no = C.why && C.why(); if (no) return toast(no);
    const R = rooms(), box = modal(`<header class="g-h hub-h">${ico('dice', 52)}<div><h2>Nhà trò chơi</h2><p>Chơi cùng bạn trên đảo hoặc với bạn ảo.</p></div></header><div class="hub">
      ${C.playWith ? `<button class="hub-room lb-hub" data-with><i>${ico('people', 44)}</i><span><b>Chơi cùng bạn trong lớp</b><small>Bóng đá, Phao Lăn, Đường đua, Thi pha màu</small></span><em>Mở ›</em></button>` : ''}
      ${R.length ? `<h3 class="tb-h">Bàn đang chờ</h3><div class="hub-rooms">${R.map((r) => `<button class="hub-room" data-j="${esc(r.id)}" ${r.tb.ph !== 'lb' ? 'disabled' : ''}><i>${ico(GAMES[r.tb.g].ic, 38)}</i><span><b>${GAMES[r.tb.g].name} · ${esc(r.h)}</b><small>${r.tb.P.length}/${GAMES[r.tb.g].max} người${r.tb.ph !== 'lb' ? ' · đang chơi' : ''}</small></span><em>${r.tb.ph === 'lb' ? 'Vào ›' : ''}</em></button>`).join('')}</div>` : ''}
      <h3 class="tb-h">Mở bàn mới</h3><div class="hub-new">${Object.entries(GAMES).map(([k, g]) => `<button data-g="${k}"><i>${ico(g.ic, 40)}</i><b>${g.name}</b><small>${g.d}</small></button>`).join('')}</div>
      <h3 class="tb-h">Chơi một mình</h3><div class="hub-new">${Object.entries(C.mini).map(([k, g]) => `<button data-mini="${k}"><i>${ico(g.ic, 40)}</i><b>${g.name}</b><small>${g.tagline}</small></button>`).join('')}</div>
      </div><div class="foot"><button class="btn ghost" data-x>Để sau</button></div>`, 'dlg wide');
    const wb = box.querySelector('[data-with]'); if (wb) wb.onclick = () => { close(); C.playWith(); };
    box.querySelectorAll('[data-mini]').forEach((b) => (b.onclick = () => { close(); C.openMini(b.dataset.mini); }));
    box.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { close(); join(b.dataset.j); })); box.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { close(); open(b.dataset.g); }));
  }
  const close = () => ($('#ovModal').hidden = true);

  // ---------- giao diện ----------
  function show() { if (!ui) { ui = document.createElement('div'); ui.className = 'ov tb-ov'; ui.hidden = true; document.body.appendChild(ui); ui.hidden = false; ui.addEventListener('click', click); } key = ''; sel = -1; seenAt = Date.now(); C.lock(true); }
  const look = (t, i) => { const p = t.P[i], id = p[0]; if (host ? i === 0 : joined && i === joined.seat) return C.look(); const o = social.get(i === 0 && joined ? joined.hid : id); return o ? o.L : { animal: ['fox', 'panda', 'rabbit', 'bear', 'pig', 'cat', 'penguin', 'dog'][i % 8] }; };
  const seat = () => (host ? 0 : joined ? joined.seat : -1), mine = (i) => i === seat();
  const V = createDraw({ esc, portrait: C.portrait, lookOf: (t, i) => look(t, i), seatOf: seat, get st() { return { sel, say, look: cell, up }; } }), { face, nm, chip } = V;
  // đồng hồ cập nhật riêng, không vẽ lại cả bàn mỗi giây
  const clock = (t) => { const e = $('.tb-t', ui), v = t.g === 'wolf' ? t.s && t.s.s : t.d; if (!e || v === undefined) return; const x = v + ' giây'; if (e.textContent !== x) { e.textContent = x; e.classList.toggle('hot', v < 6); } };
  function render(t) {
    const G = GAMES[t.g], was = V.before(ui); let body;
    if (t.ph === 'lb') body = `<div class="tb-lb">${ico(G.ic, 84)}<h2>${G.name}</h2><p>${G.d}</p><div class="tb-ps">${t.P.map((p, i) => chip(t, i, false, i ? (p[2] ? 'Bạn ảo' : 'Đã sẵn sàng') : 'Chủ bàn')).join('')}</div>${host ? `<div class="tb-b">${t.P.length < G.max ? '<button class="btn ghost" data-a="bot">Thêm bạn ảo</button>' : ''}<button class="btn" data-a="start">Bắt đầu</button></div><p class="muted">Các bạn khác mở Nhà trò chơi sẽ thấy bàn của em.</p>` : '<p class="muted">Chờ chủ bàn bắt đầu…</p>'}</div>`;
    else body = V.DRAW[t.g](t, t.s, priv && priv.d);
    const E = t.s && t.s.e, won = E && E.includes(seat());
    if (t.ph === 'end' && E) body += `<div class="tb-end"><div>${ico(won ? 'trophy' : 'medal', 84)}<h2>${E.length === t.P.length ? 'Hoà nhau!' : won ? 'Em thắng rồi!' : E.length > 1 ? 'Phe thắng cuộc' : `${nm(t, E[0])} thắng!`}</h2><div class="tb-ps">${E.map((i) => face(t, i, 64)).join('')}</div><div class="tb-b">${host ? '<button class="btn" data-a="again">Chơi ván nữa</button>' : ''}<button class="btn ghost" data-a="leave">Rời bàn</button></div></div></div>`;
    ui.innerHTML = `<header><button class="btn ghost sm" data-a="leave">Rời bàn</button><b>${ico(G.ic, 28)} ${G.name}</b>${t.d !== undefined && t.ph === 'play' ? '<span class="tb-t"></span>' : ''}</header><main class="tb-${t.g}">${body}</main>`;
    const log = $('.tb-say', ui); if (log) log.scrollTop = 1e6; V.after(ui, t, was);
  }
  function click(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const a = b.dataset.a, t = view();
    if (a === 'leave') { if (t && t.ph === 'play' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để rời'; return; } return leave(); }
    if (a === 'bot') return addBot(); if (a === 'start') return start(); if (a === 'again') { host.ph = 'lb'; host.S = null; priv = null; key = ''; return; }
    if (a === 'resign') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Chắc chắn đầu hàng?'; return; } return act({ a: 'x' }); }
    if (b.dataset.m) return act(JSON.parse(b.dataset.m)); if (b.dataset.s) { sel = +b.dataset.s; key = ''; return; }
    if (b.dataset.q && t) { const q = +b.dataset.q, s = t.s, my = mine(s.t === 'w' ? s.w : 1 - s.w), p = s.b[q]; if (!my || t.ph !== 'play') return; if (p !== '.' && (p === p.toUpperCase()) === (s.t === 'w')) sel = sel === q ? -1 : q; else if (sel >= 0) { if (s.b[sel].toLowerCase() === 'p' && (q < 8 || q > 55) && moves({ b: s.b, t: s.t, cs: s.cs, ep: s.ep, half: 0 }).some((m) => m[0] === sel && m[1] === q)) { up = [sel, q]; key = ''; return; } return act({ f: sel, t: q }); } up = null; key = ''; return; }
    if (b.dataset.up && up) return act({ f: up[0], t: up[1], p: b.dataset.up }); if (b.dataset.cell) { cell = cell === +b.dataset.cell ? -1 : +b.dataset.cell; key = ''; return; }
    if (b.dataset.c) { const k = +b.dataset.c; if (SAY[k].includes('{x}')) say = say === k ? -1 : k; else { act({ a: 'c', k }); say = -1; } key = ''; return; }
    if (b.dataset.w && t) { const i = +b.dataset.w; if (say >= 0 && t.s.ph !== 'n') { act({ a: 'c', k: say, i }); say = -1; } else act({ a: t.s.ph === 'n' ? 'n' : 'v', i }); }
  }
  function update(now = Date.now()) {
    if (!host && !joined) return; if (now - lastTick < 200) return; lastTick = now; hostTick(now); const t = view();
    if (!t) { if (joined && now - seenAt > 20000) { toast('Mất kết nối với bàn chơi.'); joined = null; leave(); } return; } seenAt = now;
    if (joined) { const i = joined.seat, need = i < 0 || (t.pv && (!priv || priv.v !== t.pv[i] || joined.g !== t.i)); if (!need) privAt = now; else if (now - privAt > 2500) { privAt = now; social.send(joined.hid, 'tq', { c: joined.c }); } }
    const k = JSON.stringify([{ ...t, d: 0, s: t.s && { ...t.s, s: 0 } }, priv, sel, say, cell, up, seat()]); if (k !== key) try { const foc = document.activeElement && ui.contains(document.activeElement) ? [...ui.querySelectorAll('button')].indexOf(document.activeElement) : -1; key = k; render(t); if (foc >= 0) { const f = ui.querySelectorAll('button')[foc]; if (f) f.focus(); } } catch (e) { console.warn('Bàn chơi:', e); if (joined) { toast('Bàn chơi này gửi dữ liệu lỗi.'); return leave(); } }
    if (ui) clock(t); const my = t.ph === 'play' && t.s && seat() >= 0 && t.s.t === seat(); if (my && !wasMy && ui) C.audio && C.audio.sfx('turn'); wasMy = my; // lượt em cũng luôn hiện bằng chữ trên bàn
    if (t.ph === 'end' && t.i && !paid.has(t.i) && seat() >= 0) { paid.add(t.i); const w = (t.s.e || []).includes(seat()); if (!(t.s.r === 'x' && !w && (t.s.n || 0) < 10)) C.onEnd(w, GAMES[t.g].name); /* đầu hàng khi mới đi vài nước thì chưa tính là một ván */ C.audio && C.audio.sfx(w ? 'victory' : 'lose'); }
  }
  return { hub, join, rooms, state, quit: () => { if (host || joined) leave(); }, onEvent, update, _open: open, _bot: addBot, _start: start, get busy() { return !!(host || joined); } };
}
