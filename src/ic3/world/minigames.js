// Ba trò riêng của đảo: Đường đua Bo Mạch, Phòng pha Ánh sáng, Đảo Phao Lăn. Tệp này là khung chung: mở, hướng dẫn, đếm ngược, tạm dừng, kết quả, rời trò.
// Luật ở mg-logic.js, số liệu ở mg-design.js, hình của từng trò ở mg-race.js, mg-push.js, mg-mix.js, đồ dùng chung ở minikit.js.
import * as THREE from 'three';
import { createKeys } from './keys.js';
import { RACE, MIX, PUSH } from './mg-design.js';
import { loadMini, calm } from './minikit.js';
import { createRace } from './mg-race.js';
import { createPush } from './mg-push.js';
import { createMix } from './mg-mix.js';

export const MINI = {
  race: { ic: 'kart', make: createRace, ...RACE, goal: 'Chạy 3 vòng, về đích sớm nhất có thể.', keys: [['W', 'Ga'], ['S', 'Phanh, giữ khi cua để trượt bánh'], ['A D', 'Rẽ trái, rẽ phải'], ['Space', 'Dùng vật phẩm'], ['R', 'Đưa xe về giữa đường']], pad: [['KeyW', 'Ga'], ['KeyS', 'Phanh'], ['Space', 'Vật phẩm'], ['KeyR', 'Về đường']], music: 'race', alt: 'Dùng phím mũi tên cũng được.' },
  push: { ic: 'float', make: createPush, ...PUSH, goal: 'Húc các bạn khỏi sàn. Người ở lại cuối cùng được 3 điểm, mỗi bạn em húc rơi được 1 điểm. Chơi 3 hiệp.', keys: [['W A S D', 'Lăn phao'], ['Space', 'Húc mạnh']], pad: [['Space', 'Húc']], music: 'plaza', alt: 'Dùng phím mũi tên cũng được.' },
  mix: { ic: 'rgb', make: createMix, ...MIX, goal: 'Chỉnh ba đèn Đỏ, Lục, Lam để màn chiếu giống màu mẫu. Có 5 màu.', keys: [['Kéo', 'Thanh trượt bằng chuột'], ['↑ ↓', 'Chọn đèn'], ['← →', 'Giảm, tăng độ sáng'], ['Enter', 'Chấm màu']], music: 'library', alt: 'Mỗi nấc là 17 đơn vị, từ 0 tới 255.' },
};

export function createMini(C) {
  const { esc, audio, ico, store } = C; let N = null; /* trận nhiều người đang chơi hoặc đang xem */ let ui = null, R = null, raf = 0, game = '', st = '', token = 0, last = 0, acc = 0, cd = 0, said = 9, net = 0;
  const pads = new Set(), $ = (s) => ui && ui.querySelector(s); // pads: nút ảo trên màn cảm ứng, dùng chung mã phím với bàn phím
  // st: load → intro → count → play → over; pause đứng giữa count / play
  const held = createKeys({ press: (c, { repeat }) => { if (repeat) return; if (c === 'Escape' || c === 'KeyP') return esc_(c); if (st === 'play' && R && R.press) R.press(c); } });
  const typing = (e) => e.target.closest && e.target.closest('input:not([type=range])');
  const kd = (e) => { if (!ui || typing(e)) return; if (st === 'play' && R && R.key && R.key(e)) { e.preventDefault(); e.stopPropagation(); return; } if (/^(Space|Arrow)/.test(e.code) && (st === 'play' || st === 'count') && !(R && R.dom)) e.preventDefault(); if (e.code === 'Escape') e.stopPropagation(); held.down(e); }, ku = (e) => ui && held.up(e), kp = (e) => ui && held.paste(e.clipboardData && e.clipboardData.getData('text'));
  const away = () => { held.clear(); pads.clear(); if (!N && (st === 'play' || st === 'count')) pause(); }, vis = () => document.hidden && away();
  function esc_(c) { if (N) return st === 'over' ? quit() : st === 'ask' ? stay() : ask(); if (st === 'pause') return resume(); if (st === 'play' || st === 'count') return pause(); if (c === 'Escape') close(); }
  const api = { // đưa cho từng trò
    esc, ico, audio, held, look: () => C.look(), calm, $, sfx: (n) => audio && audio.sfx(n), beep: (f, d = 0.12) => audio && audio.tone([f], d, 'triangle'),
    ax: (a, b, c, d) => { const on = (k) => held.has(k) || pads.has(k); return (on(a) || on(b) ? 1 : 0) - (on(c) || on(d) ? 1 : 0); }, say: (t, k = '') => { const e = $('.mn-cd'); if (e) { e.textContent = t; e.className = k ? 'mn-cd zo' : 'mn-cd'; /* tên 'pop' trùng khung biểu cảm của đảo, làm hiện một tấm trắng che đường đua */ } }, stat: (t) => { const e = $('.mn-st'); if (e && e.textContent !== t) e.textContent = t; },
    best: () => (store.get('thl.ic3.mini', {})[C.key()] || {})[game], save(v, low) { const all = store.get('thl.ic3.mini', {}), k = C.key(), o = (all[k] = all[k] || {}), rec = o[game] === undefined || (low ? v < o[game] : v > o[game]); if (rec) { o[game] = v; store.set('thl.ic3.mini', all); } return rec; }, finish: (r) => result(r),
  };
  const BEST = { race: (v) => `${v.toFixed(1)} giây`, push: (v) => `${v} điểm`, mix: (v) => `giống ${v}%` };

  // trận nhiều người: r là phòng từ máy chủ, quit() rời trận, lobby() về phòng chờ
  function openNet(r, H) { const i = r.seats.findIndex((s) => s.p === H.rt.p && !s.left); open(r.g, { ...H, id: r.id, no: r.no, seats: r.seats.map((s) => ({ ...s, L: s.L || (H.lookOf && H.lookOf(s)) })), me: i, go: false }); }
  function open(g, net_) {
    if (!MINI[g]) return; const no = !net_ && C.why && C.why(g); if (no) return C.toast(no); close(true); N = net_ || null; game = g; ui = document.createElement('div'); ui.className = 'ov tb-ov mn-ov g-' + g; ui.hidden = true; document.body.appendChild(ui); ui.hidden = false; ui.addEventListener('click', click);
    addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('paste', kp); addEventListener('blur', away); document.addEventListener('visibilitychange', vis); net = setInterval(watchNet, 1000); C.lock(true); prepare(true);
  }
  function close(quiet) {
    token++; stop(); st = ''; N = null; if (!ui) return; removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('paste', kp); removeEventListener('blur', away); document.removeEventListener('visibilitychange', vis); clearInterval(net);
    ui.hidden = true; ui.remove(); ui = null; held.clear(); if (!quiet) C.lock(false);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; const r = R; R = null; if (r) r.dispose(); }
  // dựng cảnh một lần; đảo mạng LAN chậm thì chữ báo đang tải vẫn hiện, bấm Rời trò chơi lúc nào cũng được
  async function prepare(first) {
    const my = ++token, G = MINI[game]; stop(); st = 'load'; held.clear(); ui.innerHTML = `<header><button class="btn ghost sm" data-a="x">Rời trò chơi</button><b>${ico(G.ic, 28)} ${G.name}</b><span class="mn-net" hidden></span><span class="mn-st"></span></header><main class="mn-main"><div class="mn-w"></div><div class="mn-hud"></div><div class="mn-cd" aria-live="assertive"></div><div class="mn-pane">${panel(`<p class="mn-wait">Đang chuẩn bị sân chơi…</p>`)}</div></main>`;
    try { await loadMini(); } catch (e) { console.warn('Trò chơi:', e); if (my !== token) return; $('.mn-pane').innerHTML = panel(`${ico(G.ic, 72)}<h2>Chưa tải được trò chơi</h2><p>Em bấm Thử lại, vẫn lỗi thì báo thầy cô.</p><div class="tb-b"><button class="btn" data-a="redo">Thử lại</button></div>`); return; }
    if (my !== token) return; $('.mn-hud').innerHTML = ''; R = G.make(api, $('.mn-w'), $('.mn-hud'), N || undefined); last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); if (G.pad && !(N && N.me < 0)) touchPad(G); if (N) return netBegin(); if (first) intro(); else begin();
  }
  const panel = (h, cls = '') => `<div class="mn-card ${cls}">${h}</div>`, show = (h, cls) => { $('.mn-pane').innerHTML = panel(h, cls); $('.mn-pane').hidden = false; ui.classList.add('has-pane'); const f = $('.mn-pane .btn'); if (f) f.focus({ preventScroll: true }); }, hide = () => { $('.mn-pane').hidden = true; ui.classList.remove('has-pane'); };
  const keysOf = (G) => `<dl class="mn-keys">${G.keys.map(([k, t]) => `<div><dt>${k.split(' ').map((x) => `<kbd>${x}</kbd>`).join('')}</dt><dd>${t}</dd></div>`).join('')}</dl><p class="mn-alt">${G.alt} Bấm <kbd>P</kbd> hoặc <kbd>Esc</kbd> để tạm dừng.</p>`;
  // màn cảm ứng: cần ảo bên trái, nút hành động bên phải. Chỉ hiện khi máy có cảm ứng, chuột và bàn phím vẫn như cũ
  function touchPad(G) {
    const m = $('.mn-main'), old = $('.mn-pad'); if (old) old.remove(); pads.clear(); const d = document.createElement('div'); d.className = 'mn-pad'; d.innerHTML = `<div class="st" role="group" aria-label="Cần điều khiển"><i></i></div><div class="bt">${G.pad.map(([k, t]) => `<button type="button" data-snd="off" data-p="${k}">${t}</button>`).join('')}</div>`; m.appendChild(d);
    if (!matchMedia('(any-pointer: coarse)').matches) { d.hidden = true; m.addEventListener('touchstart', () => (d.hidden = false), { once: true, passive: true }); }
    const s = d.querySelector('.st'), n = s.firstChild; let id = null; const off = () => { id = null; n.style.transform = ''; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) pads.delete(k); };
    const mv = (e) => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R, l = Math.max(1, Math.hypot(x, y)); n.style.transform = `translate(${(x / l) * R * 0.6}px,${(y / l) * R * 0.6}px)`; for (const [k, on] of [['KeyA', x < -0.28], ['KeyD', x > 0.28], ['KeyW', y < -0.28], ['KeyS', y > 0.28]]) on ? pads.add(k) : pads.delete(k); };
    s.onpointerdown = (e) => { id = e.pointerId; s.setPointerCapture(id); mv(e); e.preventDefault(); }; s.onpointermove = mv; s.onpointerup = s.onpointercancel = off;
    for (const b of d.querySelectorAll('[data-p]')) { const k = b.dataset.p; b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); pads.add(k); b.classList.add('on'); if (st === 'play' && R && R.press) R.press(k); }; b.onpointerup = b.onpointercancel = () => { pads.delete(k); b.classList.remove('on'); }; }
  }
  // nhiều người: mọi máy dựng xong sân thì máy chủ mới đếm ngược; không ai tạm dừng được cả trận
  function netBegin() { hide(); head(N.me < 0 ? 'Thôi xem' : 'Rời trận'); st = R.dom ? 'play' : 'wait'; if (N.me < 0) ui.classList.add('spec'); api.say(R.dom ? '' : 'Chờ các bạn'); N.rt.cmd('loaded'); N.rt.cmd('sync'); }
  function netSnap(m) { if (!N || !R || !R.net || m.r !== N.id || m.no !== N.no) return; R.net.snap(m, performance.now()); N.got = performance.now(); N.pz = m.pz; if (m.go && st === 'wait') { st = 'play'; api.say(''); } const e = $('.mn-cd'); if (m.pz) api.say('Thầy cô tạm dừng'); else if (e && e.textContent === 'Thầy cô tạm dừng') api.say(''); }
  function netEvents(m) { if (!N || !R || !R.net || m.r !== N.id || m.no !== N.no) return; const L = []; for (const e of m.l) { if (e[0] === 'count') { if (!R.dom) { api.say(e[1], 'pop'); api.sfx('count'); } if (R.light) R.light(e[1]); } else if (e[0] === 'go') { if (st === 'wait') st = 'play'; if (R.light) R.light(0); if (!R.dom) { api.say('Chạy!', 'pop'); api.sfx('go'); const r = R; setTimeout(() => R === r && $('.mn-cd') && $('.mn-cd').textContent === 'Chạy!' && api.say(''), 600); } } else L.push(e); } if (L.length) R.net.events(L); }
  // kết quả do máy chủ chốt; mã trận dùng để chỉ cộng thưởng một lần dù có tải lại trang
  function netOver(r) {
    if (!N || r.id !== N.id || !r.res || st === 'over') return; const Z = r.res, i = Z.who.findIndex((s) => s.p === N.rt.p), me = i >= 0, early = Z.how; st = 'over'; api.say(''); head('Rời phòng'); const xp = N.pay(r), F = { race: (v) => (v ? v.toFixed(1) + ' giây' : 'chưa về đích'), push: (v) => v + ' điểm', mix: (v) => v + ' điểm' }[r.g], T = Z.teams, tn = ['Đỏ', 'Xanh dương', 'Vàng', 'Xanh lá'], pl = me ? Z.place[i] : 0; api.sfx(!me || early ? 'pop' : Z.win[i] ? 'victory' : 'success');
    const o = Z.who.map((s, k) => [s, k]).sort((a, b) => (Z.solo || Z.place)[a[1]] - (Z.solo || Z.place)[b[1]]), top = o.slice(0, 8); if (me && !top.some((x) => x[1] === i)) top.push(o.find((x) => x[1] === i));
    show(`${me && !early ? `<div class="mn-s" role="img" aria-label="${Math.max(0, 4 - pl)} trên 3 sao">${[0, 1, 2].map((k) => `<span class="${k < 4 - pl ? 'on' : ''}" style="--i:${k}">${STAR}</span>`).join('')}</div>` : ''}<h2>${early === 'gv' ? 'Thầy cô đã kết thúc trận' : early ? 'Trận bị dừng' : !me ? 'Trận đấu kết thúc' : T ? (Z.win[i] ? 'Đội em thắng rồi!' : `Đội em đứng thứ ${pl}`) : pl === 1 && Z.win[i] ? 'Em về nhất!' : `Em đứng thứ ${pl}`}</h2>${early ? '<p>Điểm dưới đây để xem lại, trận này không tính thắng thua.</p>' : ''}${T ? `<ol class="mx-tm">${T.map((v, k) => [k, v]).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li class="t${k} ${me && Z.who[i].team === k ? 'you' : ''}"><b>Đội ${tn[k]}</b><span>${v}</span></li>`).join('')}</ol>` : ''}<ol class="mn-r">${top.map(([s, k]) => `<li class="${k === i ? 'you' : ''}" value="${(Z.solo || Z.place)[k]}"><b>${esc(s.n)}${s.bot ? ' (máy)' : s.left ? ' (đã rời)' : ''}</b><span>${F(Z.score[k])}</span></li>`).join('')}</ol>${me && r.g === 'mix' && Z.dc[i] ? `<p>Em mất kết nối ở ${Z.dc[i]} câu. Các câu đó không tính là sai.</p>` : ''}<p class="mn-xp">${xp ? `<b>+${xp} XP</b>` : ''}</p><div class="tb-b"><button class="btn" data-a="lobby">Về phòng chờ</button><button class="btn ghost" data-a="x">${me ? 'Rời phòng' : 'Thôi xem'}</button></div>`, 'over');
  }
  function ask() { if (st === 'ask') return; const was = st; st = 'ask'; held.clear(); show(`<h2>${N.me < 0 ? 'Thôi xem trận này?' : 'Rời trận đang chơi?'}</h2>${N.me < 0 ? '' : '<p>Các bạn vẫn chơi tiếp. Rời giữa chừng thì trận này không được thưởng.</p>'}<div class="mn-menu"><button class="btn" data-a="stay">${N.me < 0 ? 'Xem tiếp' : 'Chơi tiếp'}</button><button class="btn ghost" data-a="quit">${N.me < 0 ? 'Thôi xem' : 'Rời trận'}</button></div>`, 'pause'); ui.dataset.was = was; }
  function head(t) { const b = $('header .btn'); if (b) b.textContent = t; }
  function intro() { st = 'intro'; const G = MINI[game], b = api.best(); head('Rời trò chơi'); show(`${ico(G.ic, 84)}<h2>${G.name}</h2><p class="mn-goal">${G.goal}</p>${R.extra || ''}${keysOf(G)}<div class="tb-b"><button class="btn" data-a="go">Bắt đầu</button>${C.together && C.together() ? '<button class="btn green" data-a="with">Chơi cùng bạn</button>' : ''}</div>${b !== undefined ? `<p class="mn-best">Kỷ lục của em: <b>${BEST[game](b)}</b></p>` : ''}`, 'intro'); }
  function begin() { hide(); head('Tạm dừng'); held.clear(); if (R.dom) { st = 'play'; if (R.start) R.start(); return; } st = 'count'; cd = 3.4; said = 9; }
  function pause() { if (N) return; if (st !== 'play' && st !== 'count') return; ui.dataset.was = st; st = 'pause'; held.clear(); head('Rời trò chơi'); show(`<h2>Tạm dừng</h2><div class="mn-menu"><button class="btn" data-a="on">Chơi tiếp</button><button class="btn ghost" data-a="again">Chơi lại từ đầu</button><button class="btn ghost" data-a="x">Rời trò chơi</button></div><details><summary>Xem lại cách chơi</summary>${keysOf(MINI[game])}</details>`, 'pause'); }
  function resume() { if (st !== 'pause') return; hide(); head('Tạm dừng'); st = ui.dataset.was || 'play'; last = performance.now(); acc = 0; }
  // mất mạng giữa ván: trò vẫn chơi được trên máy, chỉ tạm dừng và báo rõ; world.js tự nối lại
  function watchNet() { if (N) { const e = $('.mn-net'), s = N.rt.st, t = { again: 'Đang kết nối lại', lost: 'Mất kết nối', slow: 'Kết nối chậm', off: 'Mất kết nối', wait: 'Đang kết nối' }[s] || ''; if (e) { e.hidden = !t; e.textContent = t; } return; } const o = document.getElementById('netOv'), off = !!o && !o.hidden, e = $('.mn-net'); if (!e) return; if (off && e.hidden) { e.textContent = 'Mất kết nối'; pause(); } e.hidden = !off; }
  function result({ win, title, lines, stars, rec }) {
    st = 'over'; api.sfx(win ? 'victory' : stars ? 'success' : 'lose'); head('Rời trò chơi'); const xp = C.onEnd(win, MINI[game].name) || 0; // cộng thưởng đúng một lần, tại đây
    show(`${stars === undefined ? '' : `<div class="mn-s" role="img" aria-label="${stars} trên 3 sao">${[0, 1, 2].map((k) => `<span class="${k < stars ? 'on' : ''}" style="--i:${k}">${STAR}</span>`).join('')}</div>`}<h2>${title}</h2>${lines}<p class="mn-xp">${rec ? '<em>Kỷ lục mới</em>' : ''}${xp ? `<b>+${xp} XP</b>` : ''}</p><div class="tb-b"><button class="btn" data-a="again">Chơi lại</button><button class="btn ghost" data-a="x">Rời trò chơi</button></div>`, 'over');
  }
  const stay = () => { hide(); st = ui.dataset.was || 'play'; last = performance.now(); acc = 0; }, quit = () => { const f = N && N.quit; close(); if (f) f(); };
  function click(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const a = b.dataset.a;
    if (N) { if (a === 'stay') return stay(); if (a === 'quit') return quit(); if (a === 'lobby') { const f = N.lobby; close(); return f(); } if (a === 'x') return st === 'over' || st === 'load' ? quit() : st === 'ask' ? stay() : ask(); if (R && R.click && st === 'play') R.click(b); return; }
    if (a === 'x') return st === 'play' || st === 'count' ? pause() : close(); if (a === 'go') return begin(); if (a === 'with') { const g = game; close(); return C.playWith(g); } if (a === 'on') return resume(); if (a === 'again') return prepare(false); if (a === 'redo') return prepare(true); if (R && R.click && st === 'play') R.click(b);
  }
  // luật chạy bước cố định 1/60 giây nên máy nhanh hay chậm đều chơi như nhau; khựng quá 1/4 giây thì bỏ phần dư chứ không tua nhanh
  function frame(now) {
    if (!R) return; raf = requestAnimationFrame(frame); const dt = Math.max(0, Math.min(0.25, (now - last) / 1000)), r = R; last = now; held.prune();
    if (st === 'count') { cd -= dt; const n = Math.ceil(cd - 0.4); if (n !== said) { said = n; api.say(n > 0 ? n : 'Chạy!', 'pop'); api.sfx(n > 0 ? 'count' : 'go'); if (r.light) r.light(n); } if (cd <= 0.4) { st = 'play'; acc = 0; setTimeout(() => R === r && $('.mn-cd') && $('.mn-cd').textContent === 'Chạy!' && api.say(''), 600); } }
    if (N && !r.dom && st === 'play' && !N.pz) { const q = now - (N.got || now) > 1200; if (q !== !!N.quiet) { N.quiet = q; api.say(q ? 'Đang chờ máy thầy cô' : ''); } if (q) { if (r.view) r.view(dt, 'play'); return; } } // quá 1,2 giây không có tin: dừng đoán, nói rõ là đang chờ
    if (N && !N.rt.up && st === 'play') { if (r.view) r.view(dt, 'play'); return; } // mất kết nối: đứng chờ, không chơi tiếp một mình như thể còn mạng
    if ((st === 'play' || (st === 'over' && r.after && !N)) && r.step && !(N && (N.pz || N.me < 0) && !r.dom)) { acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; r.step(1 / 60); if (R !== r) return; } }
    if (st !== 'pause' && r.view) r.view(dt, N && (st === 'wait' || st === 'ask') ? 'play' : st);
  }
  return { open, close, pause, openNet, netSnap, netEvents, netOver, get net() { return N; }, get game() { return game; }, get isOpen() { return !!ui; }, sound: () => (st === 'play' && R && R.sound ? R.sound() : null), scene: () => (st === 'load' || st === 'intro' || st === 'over' ? 'loading' : MINI[game] ? MINI[game].music : ''), _run: () => R, _st: () => st, _tick(n, see = true) { for (let i = 0; i < n && st === 'play' && R; i++) R.step(1 / 60); if (see && R && R.view) R.view(1 / 60, st); } };
}
const STAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l6 13 14 2-10 10 2.5 14L24 36l-12.5 7L14 29 4 19l14-2z" fill="currentColor" stroke="#8a5a00" stroke-width="2.5" stroke-linejoin="round"/></svg>';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), ball = (r) => new THREE.SphereGeometry(r, 14, 10);
// ---------- ba cổng vào trên đảo (kiểu dáng do Antigravity đề xuất) ----------
export function buildGates({ root, mesh, mat, col, label, zones }, W) {
  const MODEL = { race: 'cong_dua', mix: 'cong_mau', push: 'cong_phao' }; // kiến trúc mới
  const make = (id, ry, f) => { const [x, z] = zones[id].pos, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); if (W.arch) W.arch.at(MODEL[id], x, 0, z, ry); else f((G, c, X = 0, Y = 0, Z = 0) => mesh(G, mat(c), X, Y, Z, g)); for (const s of [-1, 1]) col(x + Math.cos(ry) * s * 2.6, z - Math.sin(ry) * s * 2.6, 0.9); W.triggers.push({ id, x: x + Math.sin(ry) * 1.2, z: z + Math.cos(ry) * 1.2, r: 2.6 }); label(id, zones[id].name, zones[id].icon, x, 7.4, z); }, face = (id) => Math.atan2(-zones[id].pos[0], -zones[id].pos[1]);
  make('race', face('race'), (a) => { a(new THREE.TorusGeometry(2.6, 0.42, 12, 28, Math.PI), '#ffcf3f', 0, 2.2); for (const s of [-1, 1]) { a(cyl(0.42, 0.42, 2.2), '#ffcf3f', s * 2.6, 1.1); a(box(1.7, 0.7, 1.7), '#7a6bf0', s * 2.6, 0.35); for (let k = -1; k < 2; k++) a(box(0.25, 0.2, 2.1), '#ffd966', s * 2.6 + k * 0.5, 0.2); a(ball(0.24), k2(s), s * 1.85, 4.4, 0.3); } for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) a(box(0.6, 0.6, 0.16), (i + j) % 2 ? '#ffffff' : '#39406b', (i - 2.5) * 0.6, 5.3 + j * 0.6); });
  make('mix', face('mix'), (a) => { ['#ff5a66', '#4fcf7a', '#4b8dff'].forEach((c, i) => { a(new THREE.TorusGeometry(2.9 - i * 0.42, 0.22, 10, 28, Math.PI), c, 0, 1.7); for (const s of [-1, 1]) a(cyl(0.22, 0.22, 1.7), c, s * (2.9 - i * 0.42), 0.85); a(ball(0.5), c, (i - 1) * 1.15, i === 1 ? 5.2 : 5); }); a(box(6.6, 0.16, 1.4), '#ffffff', 0, 0.06); });
  make('push', face('push'), (a) => { a(new THREE.TorusGeometry(2.2, 0.55, 12, 32), '#3fd0bd', 0, 2.6); for (let i = 0; i < 6; i++) { const q = (i / 6) * 6.283 + 0.5; a(ball(0.36), '#ffffff', Math.sin(q) * 2.2, 2.6 + Math.cos(q) * 2.2, 0.42); } for (const s of [-1, 1]) { a(cyl(0.32, 0.5, 1.6), '#ffffff', s * 3.1, 0.8); a(ball(0.75), '#ff9a3d', s * 3.1, 2.1); } a(cyl(3.6, 3.7, 0.14, 36), '#8fdcff', 0, 0.06); });
}
const k2 = (s) => (s < 0 ? '#ff6b8b' : '#63d2ff');
