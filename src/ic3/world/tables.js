// Bàn chơi chung của các bạn trên đảo (Bài Màu, Cờ vua, Tỉ phú Đảo, Cá ngựa, Caro, Ô ăn quan, Ma Sói). Trong Quán Rùa và Làng Ma Sói thì vẽ bằng bàn 3D (tb3d.js, pl-soi.js), nơi khác vẽ phẳng.
// Máy bạn chủ bàn giữ luật (tb-*.js) và phát phần ai cũng được thấy trong trạng thái (tb); phần riêng (bài trên tay, vai) gửi thẳng cho từng bạn.
// Bạn rời bàn, rớt mạng hay để quá giờ thì máy đi thay, bàn không bị kẹt.
import Cards from './tb-cards.js';
import Chess, { moves } from './tb-chess.js';
import Tycoon from './tb-tycoon.js';
import Wolf, { SAY } from './tb-wolf.js';
import Ludo from './tb-ludo.js';
import Caro from './tb-caro.js';
import Quan from './tb-quan.js';
import { createDraw, NUT } from './tb-view.js';

export const GAMES = { cards: Cards, chess: Chess, tycoon: Tycoon, ludo: Ludo, caro: Caro, quan: Quan, wolf: Wolf };
const $ = (s, r = document) => r.querySelector(s), cut = (s, n) => String(s || '').slice(0, n);

export function createTables(C) {
  const { esc, toast, modal, social, ico } = C;
  let wasMy = false, host = null, joined = null, ui = null, key = '', priv = null, privAt = 0, sel = -1, paid = new Set(), say = -1, cell = -1, up = null, seenAt = 0, lastTick = 0, flat = false, goc = 'thoi';
  const me = () => C.getMe() || {}, isBot = (i) => !!host.P[i].bot;

  // ---------- chủ bàn ----------
  function open(g, o = {}) { const no = C.why && C.why(); if (no) return toast(no); joined = null; priv = null; host = { b: o.b, pw: o.pw ? String(1000 + Math.floor(Math.random() * 9000)) : '', g, c: String(1000 + Math.floor(Math.random() * 9000)), ph: 'lb', P: [{ id: me().id, n: cut(me().name || 'Em', 22) }], S: null, opt: Object.fromEntries((GAMES[g].opts || []).map(([k, , v]) => [k, v.length === 3 ? v[1][0] : v[0][0]])), sent: [], pv: [], gid: '', tk: -1, dl: 0, botAt: 0 }; show(); }
  function addBot() { const G = GAMES[host.g]; if (host.ph !== 'lb' || host.P.length >= G.max) return; const k = host.P.filter((p) => p.bot).length + 1; host.P.push({ id: 'bot:' + k, n: `Bạn ảo ${k}`, bot: 1 }); key = ''; }
  function start() {
    const G = GAMES[host.g]; if (host.P.length < G.min) return toast(`Cần ít nhất ${G.min} người. Bấm "Thêm bạn ảo" nếu chưa đủ bạn.`);
    host.S = G.make(host.P.length, Math.random, Date.now(), host.opt); host.P.forEach((p) => (p.late = 0)); host.ph = 'play'; host.gid = Date.now().toString(36); host.sent = []; host.pv = host.P.map(() => 0); host.tk = -1; key = ''; push();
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
    if (host.tk !== S.tk) { const w = G.wait ? G.wait(S) : 0; host.tk = S.tk; host.dl = now + w + G.sec * 1000; host.botAt = now + w + 900 + Math.random() * 1200; }
    if (isBot(i) ? now >= host.botAt : now >= host.dl) { const p = host.P[i], late = !p.bot, m = late && G.late ? G.late(S, i) : G.bot(S, i); if (m) doMove(i, m); if (late && ++p.late >= 3 && i) { p.bot = 1; toast(`${p.n} ba lần hết giờ, máy chơi thay.`); } } // hết giờ ba lần liền thì máy chơi thay, bàn không phải chờ
  }
  function state() {
    if (!host) return undefined; const G = GAMES[host.g], play = host.ph !== 'lb';
    const o = { b: host.b, k: host.pw ? 1 : undefined, c: host.c, g: host.g, ph: host.ph, i: host.gid, P: host.P.map((p) => (p.bot ? [0, cut(p.n, 14), 1] : [p.id, cut(p.n, 14)])), s: play ? G.pub(host.S, Date.now()) : undefined, o: play || !G.opts ? undefined : host.opt, pv: play ? host.pv : undefined, d: play && !G.tick ? Math.max(0, Math.ceil((host.dl - Date.now()) / 1000)) : undefined };
    if (JSON.stringify(o).length > 1050) o.P = o.P.map((p) => [0, p[1], p[2]]); // Firebase nhận tối đa 1500 ký tự mỗi em: bàn đông thì bỏ mã người chơi (ảnh đại diện thành thú chung)
    return o;
  }

  // ---------- người vào bàn ----------
  function join(hid, pw = '') { const no = C.why && C.why(); if (no) return toast(no); const o = social.get(hid), tb = o && o.st && o.st.tb; if (!valid(tb) || tb.ph !== 'lb') return toast('Bàn này đã bắt đầu hoặc đã đóng.'); if (tb.P.length >= GAMES[tb.g].max) return toast('Bàn đã đủ người.'); host = null; priv = null; if (tb.k && !/^\d{4}$/.test(pw)) return askPw(hid); joined = { hid, c: tb.c, seat: -1, at: Date.now() }; social.send(hid, 'tj', { c: tb.c, n: me().name, pw }); show(); }
  function askPw(hid) { const box = modal('<h2>Bàn riêng</h2><p>Nhập mã bốn số mà bạn chủ bàn đưa cho em.</p><input class="inp" inputmode="numeric" maxlength="4" aria-label="Mã bàn"><div class="foot"><button class="btn ghost" data-x>Thôi</button><button class="btn" data-ok>Vào bàn</button></div>', 'dlg'), e = box.querySelector('input'), go = () => { if (/^\d{4}$/.test(e.value.trim())) { close(); join(hid, e.value.trim()); } else toast('Mã bàn gồm bốn chữ số.'); }; box.querySelector('[data-ok]').onclick = go; e.onkeydown = (k) => k.key === 'Enter' && go(); e.focus(); }
  // xem bàn khác chơi: chỉ thấy phần ai cũng được thấy, không có ghế nên không đi được nước nào
  function watch(hid) { const no = C.why && C.why(); if (no) return toast(no); const o = social.get(hid), tb = o && o.st && o.st.tb; if (!valid(tb)) return toast('Bàn này đã đóng.'); if (host || joined) leave(); joined = { hid, c: tb.c, seat: -1, at: Date.now(), w: 1 }; priv = null; show(); }
  const safe = (v) => !/[<>&\\]/.test(JSON.stringify(v) || ''); // dữ liệu từ máy bạn được vẽ thẳng ra giao diện: có ký tự HTML thì bỏ
  const valid = (t) => !!(t && typeof t.g === 'string' && Object.hasOwn(GAMES, t.g) && safe(t.s) && ['lb', 'play', 'end'].includes(t.ph) && (t.b === undefined || /^(q\d{1,2}|soi)$/.test(t.b)) && Array.isArray(t.P) && t.P.length <= 12 && t.P.every((p) => Array.isArray(p)) && (t.o === undefined || (t.o && typeof t.o === 'object')) && (t.ph === 'lb' || (t.s && typeof t.s === 'object')));
  const rooms = () => social.others().filter((o) => valid(o.st.tb)).map((o) => ({ id: o.id, h: o.n, tb: o.st.tb }));
  function view() { if (host) return state(); if (!joined) return null; const o = social.get(joined.hid), t = o && o.st && o.st.tb; return valid(t) && t.c === joined.c ? t : null; }
  function act(m) { if (host) { if (!doMove(0, m)) return; host.P[0].late = 0; } else if (!joined || joined.seat < 0) return; else social.send(joined.hid, 'tm', { c: joined.c, m }); sel = -1; up = null; cell = -1; key = ''; }
  // Mở bàn ngoài quán thì không có cảnh 3D để diễn lại, nên đọc việc vừa xảy ra rồi phát tiếng. Trong quán, bàn 3D tự phát đúng lúc quân chạm.
  const TY_ = { m: 'bBuoc', $: 'bTien', '+': 'bThu', O: 'bMua', v: 'bBan', e: 'bSap', q: 'bDat', o: 'bDienMat', w: 'bNguoc', l: 'bHoi', h: 'bKhien', s: 'bDo', V: 'bCup', x: 'bPhaSan', t: 'bThue', A: 'bThan', j: 'bNguoc', a: 'bBay', d: 'bGieo' }, BAI_ = { p: 'bDanh', d: 'bChia', D: 'bChia', E: 'bTrung', R: 'bNguoc', S: 'bBang', T: 'bDon', b: 'bChuoi', B: 'bTruot', G: 'bQua', '+': 'bDon2', k: 'bBom', K: 'bNo', Z: 'bSet', 1: 'bMotLa' }, MOT = { chess: 'bQuan', caro: 'bCaro', quan: 'bBoc', ludo: 'bGieo' };
  let nghe = ''; function tieng() {
    const t = view(); if (!C.audio || !t || !t.s || t.g === 'wolf') return; const k = t.i + '|' + (t.s.k ?? [t.s.b, t.s.l, t.s.t, t.s.ph].join()); if (k === nghe) return; const first = !nghe || nghe.split('|')[0] !== String(t.i); nghe = k; if (first || t.ph === 'lb' || (C.d3 && C.d3(t))) return;
    const M = t.g === 'tycoon' ? TY_ : t.g === 'cards' ? BAI_ : null; if (!M) return void C.audio.sfx(MOT[t.g] || 'click'); (t.s.f || []).map((e) => (t.g === 'tycoon' && 'bu'.includes(e[0]) ? (e[3] === 4 ? 'bKhach' : e[3] ? 'bXay' : 'bMua') : M[e[0]])).filter(Boolean).slice(0, 4).forEach((n, i) => setTimeout(() => C.audio.sfx(n), i * 420));
  }
  function leave() { if (joined && !joined.w) social.send(joined.hid, 'tl', { c: joined.c }); if (host) host.P.forEach((p, i) => { if (i && !p.bot) social.send(p.id, 'tk', { c: host.c }); }); host = joined = priv = null; if (ui) { ui.hidden = true; ui.remove(); ui = null; } C.lock(false); }
  function onEvent(ev) {
    const d = ev.data || {}; if (!/^t[jmlqspk]$/.test(ev.type)) return false;
    if (host && d.c === host.c) {
      const i = host.P.findIndex((p) => p.id === ev.from);
      if (ev.type === 'tj' && host.ph === 'lb') { if (host.pw && i < 0 && String(d.pw) !== host.pw) { social.send(ev.from, 'tk', { c: host.c, r: 'pw' }); return true; } if (i < 0 && host.P.length < GAMES[host.g].max) { host.P.push({ id: ev.from, n: cut(d.n || ev.n || 'Bạn', 22) }); C.audio && C.audio.sfx('join'); toast(`${d.n || 'Một bạn'} đã ngồi vào bàn!`); } const k = host.P.findIndex((p) => p.id === ev.from); if (k > 0) seats(); key = ''; }
      if (ev.type === 'tm' && i > 0 && !host.P[i].bot && doMove(i, d.m)) host.P[i].late = 0;
      if (ev.type === 'tq' && i > 0) { social.send(ev.from, 'ts', { c: host.c, i }); if (host.S) push(i); }
      if (ev.type === 'tl' && i > 0) { toast(`${host.P[i].n} đã rời bàn.`); if (host.ph === 'lb') { host.P.splice(i, 1); seats(); } else host.P[i].bot = 1; key = ''; }
    }
    if (joined && ev.from === joined.hid && d.c === joined.c) {
      if (ev.type === 'ts') { joined.seat = d.i | 0; key = ''; }
      if (ev.type === 'tp' && safe(d.d)) { joined.seat = d.i | 0; if (d.g !== joined.g) { joined.g = d.g; priv = null; } if (!priv || d.v >= priv.v) { priv = { v: d.v, d: d.d }; key = ''; } }
      if (ev.type === 'tk') { toast(d.r === 'pw' ? 'Mã bàn chưa đúng, em hỏi lại bạn nhé.' : 'Chủ bàn đã dọn bàn.'); joined = null; leave(); }
    }
    return true;
  }
  const seats = () => host.P.forEach((p, i) => { if (i && !p.bot) social.send(p.id, 'ts', { c: host.c, i }); }); // có người ra: số ghế đổi

  // ---------- sảnh ----------
  function hub() {
    const no = C.why && C.why(); if (no) return toast(no);
    const R = rooms(), box = modal(`<header class="g-h hub-h">${ico('dice', 52)}<div><h2>Nhà trò chơi</h2><p>Chơi cùng bạn trên đảo hoặc với bạn ảo.</p></div></header><div class="hub">
      ${C.playWith ? `<button class="hub-room lb-hub" data-with><i>${ico('people', 44)}</i><span><b>Chơi cùng bạn trong lớp</b><small>Bóng đá, Phao Lăn, Đường đua, Thi pha màu</small></span><em>Mở ›</em></button>` : ''}
      ${R.length ? `<h3 class="tb-h">Bàn đang chờ</h3><div class="hub-rooms">${R.map((r) => `<button class="hub-room" data-j="${esc(r.id)}" ${r.tb.ph !== 'lb' ? 'data-see="1"' : ''}><i>${ico(GAMES[r.tb.g].ic, 38)}</i><span><b>${GAMES[r.tb.g].name} · ${esc(r.h)}</b><small>${r.tb.P.length}/${GAMES[r.tb.g].max} người${r.tb.ph !== 'lb' ? ' · đang chơi' : ''}</small></span><em>${r.tb.ph === 'lb' ? 'Vào ›' : 'Xem ›'}</em></button>`).join('')}</div>` : ''}
      <h3 class="tb-h">Mở bàn mới</h3><div class="hub-new">${Object.entries(GAMES).map(([k, g]) => `<button data-g="${k}"><i>${ico(g.ic, 40)}</i><b>${g.name}</b><small>${g.d}</small></button>`).join('')}</div>
      <h3 class="tb-h">Chơi một mình</h3><div class="hub-new">${Object.entries(C.mini).map(([k, g]) => `<button data-mini="${k}"><i>${ico(g.ic, 40)}</i><b>${g.name}</b><small>${g.tagline}</small></button>`).join('')}</div>
      </div><div class="foot"><button class="btn ghost" data-x>Để sau</button></div>`, 'dlg wide');
    const wb = box.querySelector('[data-with]'); if (wb) wb.onclick = () => { close(); C.playWith(); };
    box.querySelectorAll('[data-mini]').forEach((b) => (b.onclick = () => { close(); C.openMini(b.dataset.mini); }));
    box.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { close(); b.dataset.see ? watch(b.dataset.j) : join(b.dataset.j); })); box.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { close(); open(b.dataset.g); }));
  }
  // bàn 3D đang diễn lại nước vừa rồi: nút bấm chờ, số tiền và lời dẫn lấy theo cảnh đang diễn
  let anim = {}, held = 0;
  const show3 = (o) => { const a = JSON.stringify(anim); anim = o ? { ...anim, ...o } : {}; if (JSON.stringify(anim) !== a) { key = ''; lastTick = 0; } };
  // giữ nút xúc xắc để lấy lực, thả ra thì gieo. Lực chỉ đổi cách bay, số ra do luật
  const power = () => { const k = ((Date.now() - held) / 900) % 2; return Math.round((k > 1 ? 2 - k : k) * 9); };
  function grip(on) { if (on) { held = Date.now(); if (ui) ui.classList.add('dang-giu'); return; } if (!held) return; const p = power(); held = 0; if (ui) ui.classList.remove('dang-giu'); act({ a: 'r', p }); }
  const close = () => ($('#ovModal').hidden = true);

  // ---------- giao diện ----------
  const d3 = (t) => !!(C.d3 && t && t.b && C.d3(t) && !flat); // đang ngồi trong quán hoặc làng: cảnh 3D vẽ bàn, ở đây chỉ còn nút bấm
  function show() { if (!ui) { ui = document.createElement('div'); ui.className = 'ov tb-ov'; ui.hidden = true; document.body.appendChild(ui); ui.hidden = false; ui.addEventListener('click', click); ui.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-hold]'); if (!b) return; grip(true); addEventListener('pointerup', () => grip(false), { once: true }); addEventListener('pointercancel', () => grip(false), { once: true }); }); } anim = {}; key = ''; sel = -1; seenAt = Date.now(); C.lock(true); }
  const look = (t, i) => { const p = t.P[i], id = p[0]; if (host ? i === 0 : joined && i === joined.seat) return C.look(); const o = social.get(i === 0 && joined ? joined.hid : id); return o ? o.L : { animal: ['fox', 'panda', 'rabbit', 'bear', 'pig', 'cat', 'penguin', 'dog'][i % 8] }; };
  const seat = () => (host ? 0 : joined ? joined.seat : -1), mine = (i) => i === seat();
  const V = createDraw({ esc, portrait: C.portrait, lookOf: (t, i) => look(t, i), seatOf: seat, get st() { return { sel, say, look: cell, up, hold: !!anim.hold && !flat, shown: flat ? null : anim }; } }), { face, nm, chip } = V;
  // đồng hồ cập nhật riêng, không vẽ lại cả bàn mỗi giây
  const clock = (t) => { const e = $('.tb-t', ui), v = t.g === 'wolf' ? t.s && t.s.s : t.d, u = ui.querySelector('.tb-sec'); if (u && v !== undefined && u.textContent !== String(v)) { u.textContent = v; u.classList.toggle('hot', v < 6); if (v > 0 && v < 6 && t.ph === 'play' && t.g !== 'wolf' && t.s && t.s.t === seat() && C.audio) C.audio.sfx('bGiuc', null, 0, v); } if (!e || v === undefined) return; const x = v + ' giây'; if (e.textContent !== x) { e.textContent = x; e.classList.toggle('hot', v < 6); } };
  function render(t) {
    const G = GAMES[t.g], was = V.before(ui), D = d3(t), W = joined && joined.w; let body; ui.classList.toggle('d3', D); ui.classList.toggle('see', !!W);
    if (t.ph === 'lb') body = `<div class="tb-lb">${ico(G.ic, 84)}<h2>${G.name}</h2><p>${G.d}</p>${G.opts ? `<div class="tb-opt">${G.opts.map(([k, name, V2]) => { const O = host ? host.opt : t.o || {}; return `<div><span>${name}</span>${host ? V2.map(([v, x]) => `<button data-opt="${k}:${v}" aria-pressed="${O[k] === v}">${x}</button>`).join('') : `<b>${(V2.find(([v]) => v === O[k]) || V2[0])[1]}</b>`}</div>`; }).join('')}</div>` : ''}<div class="tb-ps">${t.P.map((p, i) => chip(t, i, false, i ? (p[2] ? 'Bạn ảo' : 'Đã sẵn sàng') : 'Chủ bàn')).join('')}</div>${host && host.pw ? `<p class="tb-pw">Mã bàn riêng: <b>${host.pw}</b></p>` : ''}${W ? (t.P.length < G.max ? '<div class="tb-b"><button class="btn" data-a="in">Vào bàn cùng chơi</button></div>' : '<p class="muted">Bàn đã đủ người, em xem nhé.</p>') : host ? `<div class="tb-b">${t.P.length < G.max ? '<button class="btn ghost" data-a="bot">Thêm bạn ảo</button>' : ''}<button class="btn" data-a="start">Bắt đầu</button></div><p class="muted">${host.pw ? 'Chỉ bạn nào có mã mới vào được.' : 'Các bạn khác sẽ thấy bàn của em và vào chơi cùng.'}</p>` : '<p class="muted">Chờ chủ bàn bắt đầu…</p>'}</div>`;
    else body = (D && V.HUD[t.g] ? V.HUD : V.DRAW)[t.g](t, t.s, priv && priv.d);
    const E = t.s && t.s.e, won = E && E.includes(seat());
    if (t.ph === 'end' && E) body += `<div class="tb-end"><div>${ico(won ? 'trophy' : 'medal', 84)}<h2>${E.length === t.P.length ? 'Hoà nhau!' : won ? 'Em thắng rồi!' : E.length > 1 ? 'Phe thắng cuộc' : `${nm(t, E[0])} thắng!`}</h2>${V.RANK[t.g] ? V.RANK[t.g](t, t.s) : `<div class="tb-ps">${E.map((i) => face(t, i, 64)).join('')}</div>`}<div class="tb-b">${host ? '<button class="btn" data-a="again">Chơi ván nữa</button>' : ''}<button class="btn ghost" data-a="leave">${W ? 'Thôi xem' : 'Rời bàn'}</button></div></div></div>`;
    const B3 = (a, n, x) => `<button class="nut" data-a="${a}" aria-label="${n}" title="${n}">${NUT[x]}</button>`, nho = D && t.ph !== 'lb' && t.g !== 'wolf'; ui.innerHTML = nho ? `<header class="nho">${t.g === 'tycoon' ? B3('goc', 'Đổi góc nhìn', 'goc') : ''}${C.audio ? B3('loa', C.audio.cfg && C.audio.cfg.on ? 'Tắt âm thanh' : 'Bật âm thanh', C.audio.cfg && C.audio.cfg.on ? 'loa' : 'cam') : ''}${B3('flat', 'Bàn phẳng', 'phang')}${B3('leave', W ? 'Thôi xem' : 'Rời bàn', 'ra')}</header><main class="tb-${t.g}">${body}</main>` : `<header><button class="btn ghost sm" data-a="leave">${W ? 'Thôi xem' : 'Rời bàn'}</button><b>${ico(G.ic, 28)} ${G.name}${W ? ' (đang xem)' : ''}</b>${t.ph !== 'lb' && t.g !== 'wolf' && C.d3 && t.b && C.d3(t) ? `<button class="btn ghost sm" data-a="flat">${flat ? 'Bàn 3D' : 'Bàn phẳng'}</button>` : ''}${t.d !== undefined && t.ph === 'play' ? '<span class="tb-t"></span>' : ''}</header><main class="tb-${t.g}">${body}</main>`;
    const log = $('.tb-say', ui); if (log) log.scrollTop = 1e6; V.after(ui, t, was);
  }
  // bấm một ô bàn cờ vua (cả bàn phẳng lẫn bàn 3D)
  function square(t, q) { const s = t.s, my = mine(s.t === 'w' ? s.w : 1 - s.w), p = s.b[q]; if (!my || t.ph !== 'play') return; if (p !== '.' && (p === p.toUpperCase()) === (s.t === 'w')) sel = sel === q ? -1 : q; else if (sel >= 0) { if (s.b[sel].toLowerCase() === 'p' && (q < 8 || q > 55) && moves({ b: s.b, t: s.t, cs: s.cs, ep: s.ep, half: 0 }).some((m) => m[0] === sel && m[1] === q)) { up = [sel, q]; key = ''; return; } return act({ f: sel, t: q }); } up = null; key = ''; return; }
  function target(t, i) { if (say >= 0 && t.s.ph !== 'n') { act({ a: 'c', k: say, i }); say = -1; } else act({ a: t.s.ph === 'n' ? 'n' : 'v', i }); }
  function click(e) {
    const b = e.target.closest('button'), ch = !b && e.target.closest('.tb-p[data-seat]'); if (ch && api.onSeat) return api.onSeat(+ch.dataset.seat, e); if (!b || b.disabled) return; if ('hold' in b.dataset) { if (!e.detail) act({ a: 'r', p: 5 }); return; } if (b.dataset.opt && host) { const [k, v] = b.dataset.opt.split(':'); host.opt[k] = v; key = ''; return; } const a = b.dataset.a, t = view();
    if (a === 'leave') { if (t && t.ph === 'play' && !(joined && joined.w) && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để rời'; return; } return leave(); }
    if (a === 'flat') { flat = !flat; key = ''; return; } if (a === 'goc') { goc = goc === 'thoi' ? 'vuong' : 'thoi'; C.audio && C.audio.sfx('bGoc'); return; } if (a === 'loa') { C.audio.set('on', !C.audio.cfg.on); key = ''; return; } if (a === 'in') { const h = joined.hid; joined = null; return join(h); } if (a === 'bot') return addBot(); if (a === 'start') return start(); if (a === 'again') { host.ph = 'lb'; host.S = null; priv = null; key = ''; return; }
    if (a === 'resign') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Chắc chắn đầu hàng?'; return; } return act({ a: 'x' }); }
    if (b.dataset.m) return act(JSON.parse(b.dataset.m)); if (b.dataset.s) { sel = +b.dataset.s; key = ''; return; }
    if (b.dataset.q && t) return square(t, +b.dataset.q); if (b.dataset.caro && t) return act({ q: +b.dataset.caro });
    if (b.dataset.up && up) return act({ f: up[0], t: up[1], p: b.dataset.up }); if (b.dataset.cell) { cell = cell === +b.dataset.cell ? -1 : +b.dataset.cell; key = ''; return; }
    if (b.dataset.c) { const k = +b.dataset.c; if (SAY[k].includes('{x}')) say = say === k ? -1 : k; else { act({ a: 'c', k }); say = -1; } key = ''; return; }
    if (b.dataset.w && t) target(t, +b.dataset.w);
  }
  function update(now = Date.now()) {
    if (!host && !joined) return; if (now - lastTick < 200) return; lastTick = now; hostTick(now); const t = view();
    if (!t) { if (joined && now - seenAt > 20000) { toast('Mất kết nối với bàn chơi.'); joined = null; leave(); } return; } seenAt = now;
    if (joined && !joined.w && joined.seat < 0 && t.ph !== 'lb' && now - joined.at > 5000) { joined.w = 1; toast('Ván đã bắt đầu rồi, em xem trước nhé.'); key = ''; }
    if (joined && !joined.w) { const i = joined.seat, need = i < 0 || (t.pv && (!priv || priv.v !== t.pv[i] || joined.g !== t.i)); if (!need) privAt = now; else if (now - privAt > 2500) { privAt = now; social.send(joined.hid, 'tq', { c: joined.c }); } }
    const k = JSON.stringify([{ ...t, d: 0, s: t.s && { ...t.s, s: 0 } }, priv, sel, say, cell, up, seat(), flat, anim, C.d3 ? C.d3(t) : 0]); if (k !== key) try { const foc = document.activeElement && ui.contains(document.activeElement) ? [...ui.querySelectorAll('button')].indexOf(document.activeElement) : -1; key = k; render(t); if (foc >= 0) { const f = ui.querySelectorAll('button')[foc]; if (f) f.focus(); } } catch (e) { console.warn('Bàn chơi:', e); if (joined) { toast('Bàn chơi này gửi dữ liệu lỗi.'); return leave(); } }
    tieng(); if (ui) clock(t); const my = t.ph === 'play' && t.s && seat() >= 0 && t.s.t === seat() && !(anim && anim.hold); if (my && !wasMy && ui) C.audio && C.audio.sfx('turn'); wasMy = my; // lượt em cũng luôn hiện bằng chữ trên bàn
    if (t.ph === 'end' && t.i && !paid.has(t.i) && seat() >= 0) { paid.add(t.i); const w = (t.s.e || []).includes(seat()); if (!(t.s.r === 'x' && !w && (t.s.n || 0) < 10)) C.onEnd(w, GAMES[t.g].name); /* đầu hàng khi mới đi vài nước thì chưa tính là một ván */ C.audio && C.audio.sfx(w ? 'victory' : 'lose'); }
  }
  const api = { onSeat: null, show: show3, grip, get held() { return held; }, foe(i) { const t = view(), H = String((priv && priv.d) || '').match(/../g) || []; if (!t || t.g !== 'cards' || sel < 0 || !H[sel] || H[sel][1] !== 'G' || i === seat()) return false; act({ a: 'p', k: sel, to: i }); return true; }, hub, join, watch, rooms, state, view, seat, act, leave, square: (q) => { const t = view(); if (t) square(t, q); }, wolf: () => { const t = view(); return t && t.g === 'wolf' && t.s ? V.wfInfo(t, t.s, priv && priv.d) : null; }, target: (i) => { const t = view(); if (t && t.g === 'wolf' && t.ph === 'play') target(t, i); }, pick: (v) => { sel = v; key = ''; }, get xem() { return cell; }, get goc() { return goc; }, peek: (k) => { cell = cell === k ? -1 : k; key = ''; }, get sel() { return sel; }, get priv() { return priv && priv.d; }, get watching() { return !!(joined && joined.w); }, get tag() { return host ? host.b || '' : ''; }, set tag(v) { if (host) host.b = v; }, look: (t, i) => look(t, i), get flat() { return flat; }, quit: () => { if (host || joined) leave(); }, onEvent, update, open, _open: open, _bot: addBot, _start: start, _host: () => host, get busy() { return !!(host || joined); } };
  return api;
}
