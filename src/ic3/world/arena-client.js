// IT Island – Đấu trường phía học sinh: nhập mã, sảnh chờ (thấy nhân vật các bạn), trả lời câu hỏi, xếp hạng, bục vinh quang
import { renderQ, qText, isAnswered, answerText, TYPE_LABEL, setToast, pickMeme, showMeme, hideMeme } from '../qrender.js';
import { createTug3D } from './tug3d.js';
import { PW } from './hack.js';
import { fixGame } from './hack-fix.js';
import { mtGame } from './mt-games.js';
import { createGameFx, confetti, rankIcon } from './gamefx.js';
import { createMountain, hueOf } from './mountain.js';
import { ico } from './ci.js';
import { createCafe } from './cafe.js';
import { createShowView, kartColor } from './show-client.js';
import { portraitURL } from './portrait.js';
import { createFlowView, FLOW_NAME } from './flow-client.js';
import { createPlayView, PLAY_NAME } from './play-client.js';
const HK_LOCK = { guard: '🛡️ vừa bị hack', same: '⛔ đã hack 2 lần liền', empty: 'chưa có ₿' };
const pwIc = (w) => (PW.find((x) => x[0] === w) || ['', '🔑'])[1];

const $ = (s, r = document) => r.querySelector(s);
const SKEY = 'thl.ic3.arena';

export function createArena(C) {
  // meme đúng/sai giống phần ôn luyện: lấy bộ đề + meme chung từ máy em (1 lần), tìm theo mã đề GV gửi kèm
  let TSP = null, memeT = 0;
  async function meme(q, ok, corner) {
    try {
      const T = await (TSP = TSP || (C.api && C.api.sets ? C.api.sets().catch(() => null) : Promise.resolve(null))); if (!T || !S) return;
      const set = (T.sets || []).find((x) => x.id === S.setId), oq = (set && q && (set.qs || []).find((x) => x.id === q.id)) || {};
      const [l, b] = pickMeme(oq, ok, set, T.memes, T.sets || []);
      if (corner) { if (showMeme(l, b, ok, 0, null, true)) { clearTimeout(memeT); memeT = setTimeout(hideMeme, 2400); } } else showMeme(l, b, ok, 3500);
    } catch {}
  }
  const { THREE, esc } = C;
  setToast(C.toast);
  let S = null;            // trạng thái mới nhất từ máy giáo viên
  let sess = null;         // { code, pid }
  let active = false, pollT = 0, polling = false, netFail = 0;
  let qKey = '', qSt = null, sending = false, endShown = false, xpGiven = false, lastPhase = '';
  let tLocal = { start: 0, dead: 0, end: 0 };
  const UNIT = { hacker: '₿', cafe: '💰' }, MODE_NAME = { classic: '⚡ Cổ điển', team: '🤝 Đấu đội', hacker: '💻 Hacker', cafe: '☕ Quán cà phê', mastery: '🏔️ Đỉnh cao tinh thông', tug: '🪢 Kéo co', bell: 'Rung chuông vàng', race: 'Đua xe kiến thức', ...FLOW_NAME, ...PLAY_NAME };
  let SP = { qn: -1, rewardN: -1, alert: '', lastQn: -1, fbUntil: 0, pendKey: '', sideKey: '', st: null, seq: 0 };
  const others = new Map(); // pid -> { av, look }
  const ui = $('#arenaUI'), fx = createGameFx({ sfx: (k) => C.sfx(k), host: () => ui }), SV = createShowView(C, fx);
  const HOOK = {
    leave: () => askLeave(), lost: () => netFail > 0, left: () => tLocal.end - performance.now(), code: () => (sess ? sess.code + '.' + sess.pid : ''), meme: (q, ok) => meme(q, ok, true), send: (a, quiet) => act(a, quiet),
    paper: async () => { if (!sess) return null; const s = await C.api.arenaState(sess.code, sess.pid, seatV, 1); return s && s.ok ? s.paper || null : null; },
  };
  // học theo luồng (Thông thường, Nhóm, Kiểm tra) và năm trò Sân chơi có cùng cách gọi
  const F1 = createFlowView(C, fx, HOOK), F2 = createPlayView(C, fx, HOOK), side = (m) => (F2.is(m) ? F2 : F1), FL = { is: (m) => F1.is(m) || F2.is(m), close: () => { F1.close(); F2.close(); }, render: (s, M) => side(s.mode).render(s, M), end: (s, M, o) => side(s.mode).end(s, M, o), win: (s) => side(s.mode).win(s), lobby: (s) => side(s.mode).lobby(s), tick: (a, b) => side(S.mode).tick(a, b), cert: (s) => (s.mode === 'solo' || F2.is(s.mode)) && side(s.mode).win(s) };
  const lookNow = () => (kartColor() ? { ...C.look, rideColor: kartColor() } : C.look);
  let lostAt = 0, seatV = '', seatL = null;
  // thưởng của một trận chỉ nhận một lần, kể cả khi tải lại trang ở màn kết quả
  const PAID = 'thl.ic3.arPaid', payKey = () => `${sess.code}-${sess.pid}`;
  const paid = () => { try { return (JSON.parse(localStorage.getItem(PAID)) || []).includes(payKey()); } catch { return false; } };
  const markPaid = () => { let L = []; try { L = JSON.parse(localStorage.getItem(PAID)) || []; } catch {} localStorage.setItem(PAID, JSON.stringify([...L, payKey()].slice(-30))); };

  // ---------- nhập mã ----------
  function openJoin() {
    if (!C.api) { C.modal('<div class="big">⚔️</div><h2>Đấu trường</h2><p class="muted">Đấu trường cần chạy trong ứng dụng IT Island, nối mạng LAN với máy giáo viên hoặc có kết nối Internet.</p><button class="btn" data-x>Đóng</button>'); return; }
    const box = C.modal(`<div class="big">⚔️</div><h2>Vào Đấu trường</h2><p class="muted" style="margin:0">Nhập <b>mã phòng 6 số</b> thầy cô đưa cho em.</p>
      <div class="codein">${Array.from({ length: 6 }, (_, i) => `<input maxlength="1" inputmode="numeric" data-i="${i}">`).join('')}</div>
      <div class="err" id="arErr"></div><div class="muted" id="arNet" style="font-size:13px;margin-bottom:12px"></div>
      <div style="display:flex;gap:10px;justify-content:center"><button class="btn ghost" data-x>Để sau</button><button class="btn red" id="arGo">Vào phòng ›</button></div>`);
    const ins = [...box.querySelectorAll('.codein input')];
    ins.forEach((inp, i) => {
      inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && ins[i + 1]) ins[i + 1].focus(); if (ins.every((x) => x.value)) $('#arGo').focus(); };
      inp.onkeydown = (e) => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); if (e.key === 'Enter') $('#arGo').click(); };
      inp.onpaste = (e) => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (t.length) { e.preventDefault(); t.split('').forEach((c, k) => (ins[k].value = c)); ins[Math.min(5, t.length)].focus(); } };
    });
    setTimeout(() => ins[0].focus(), 50);
    Promise.all([C.api.status(), C.api.cloudInfo ? C.api.cloudInfo() : { on: false }]).then(([s, c]) => {
      const n = $('#arNet'); if (!n) return;
      const lan = s.connected ? `🟢 Đã nối máy giáo viên${s.teacher && s.teacher.room ? ' – ' + esc(s.teacher.room) : ''}` : c.on ? '' : '🟠 Chưa thấy máy giáo viên trong mạng LAN – hãy báo thầy cô bật máy chủ.';
      n.innerHTML = [lan, c.on ? '🌐 Có thể vào phòng qua Internet' : ''].filter(Boolean).join('<br>') + `<br><a href="#" id="arCloudSet" style="color:#0a66c2">${c.on ? '⚙️ Đổi kết nối Internet' : '🌐 Cài kết nối Internet (thi ở nhà)'}</a>`;
      $('#arCloudSet').onclick = (e) => { e.preventDefault(); cloudSetup(); };
    });
    $('#arGo').onclick = async () => {
      const code = ins.map((x) => x.value).join('');
      if (code.length !== 6) { $('#arErr').textContent = 'Mã phòng gồm 6 chữ số.'; return; }
      $('#arGo').disabled = true; $('#arErr').textContent = '';
      const r = await joinReq(code);
      $('#arGo') && ($('#arGo').disabled = false);
      if (!r.ok) { $('#arErr').textContent = r.msg || 'Không vào được phòng.'; C.tone([220, 165], 0.15, 'square', 0.1, 0.06); return; }
      $('#ovModal').hidden = true;
      joined(r);
    };
  }
  // phòng có mật khẩu: hỏi một lần, sai thì hỏi lại. Bấm Để sau thì thôi
  async function joinReq(code) {
    const req = (pw) => C.api.arenaJoin({ code, name: C.me.name, class: C.me.class, look: lookNow(), pw }); let r = await req();
    while (r.needPw) { const pw = await askPw(r.msg); if (!pw) return { ok: false, msg: 'Phòng này cần mật khẩu.' }; r = await req(pw); } return r;
  }
  const askPw = (msg) => new Promise((done) => {
    const d = document.createElement('dialog'); d.className = 'ar-pw'; d.innerHTML = `<form method="dialog"><h2>Mật khẩu phòng</h2><p>${esc(msg)}</p><input maxlength="20" autocomplete="off" aria-label="Mật khẩu phòng"><div><button type="button" class="btn ghost" data-n>Để sau</button><button class="btn red">Vào phòng</button></div></form>`; document.body.appendChild(d); let v = '';
    d.querySelector('form').onsubmit = () => { v = d.querySelector('input').value.trim(); }; d.querySelector('[data-n]').onclick = () => d.close(); d.onclose = () => { d.remove(); done(v); }; d.showModal();
  });
  function joined(r) { sess = { code: r.code, pid: r.pid }; sessionStorage.setItem(SKEY, JSON.stringify(sess)); enter(); C.tone([523, 659, 784, 1046], 0.1, 'triangle', 0.07); }
  // thầy cô mời lớp vào phòng: bấm một nút là vào, không phải gõ mã
  async function joinCode(code) { if (active || !C.api) return { ok: false }; const r = await joinReq(code); if (r.ok && !active) joined(r); return r; }
  function cloudSetup() {
    const box = C.modal(`<div class="big">🌐</div><h2>Kết nối Internet</h2><p class="muted" style="margin:0 0 12px">Dán <b>mã kết nối</b> thầy cô gửi (bắt đầu bằng <code>THL1.</code>). Mỗi máy chỉ cần làm một lần.</p>
      <textarea id="arCloudIn" rows="3" style="width:100%;box-sizing:border-box;border:2px solid #d2d2d7;border-radius:12px;padding:10px;font:13px ui-monospace,Menlo,monospace" placeholder="THL1.…"></textarea>
      <div class="err" id="arCloudErr"></div>
      <div style="display:flex;gap:10px;justify-content:center"><button class="btn ghost" id="arCloudBack">‹ Quay lại</button><button class="btn red" id="arCloudOk">Lưu</button></div>`);
    setTimeout(() => box.querySelector('#arCloudIn').focus(), 50);
    $('#arCloudBack').onclick = () => openJoin();
    $('#arCloudOk').onclick = async () => {
      const b = $('#arCloudOk'); b.disabled = true; b.textContent = 'Đang kiểm tra…';
      const r = await C.api.cloudSet($('#arCloudIn').value);
      if (!$('#arCloudOk')) return; b.disabled = false; b.textContent = 'Lưu';
      if (!r.ok) { $('#arCloudErr').textContent = r.msg; return; }
      C.tone([523, 784], 0.1, 'triangle', 0.07); openJoin();
    };
  }
  function resume() {
    try { sess = JSON.parse(sessionStorage.getItem(SKEY)); } catch { sess = null; }
    if (sess && C.api) C.api.arenaState(sess.code, sess.pid).then((s) => { if (s.ok) { enter(); apply(s); } else { sess = null; sessionStorage.removeItem(SKEY); } });
  }

  // ---------- vào / ra đấu trường ----------
  function enter() {
    active = true; lostAt = 0; seatV = ''; seatL = null; endShown = false; xpGiven = false; qKey = ''; lastPhase = ''; SP = { qn: -1, rewardN: -1, alert: '', lastQn: -1, fbUntil: 0, pendKey: '', sideKey: '', st: null, seq: 0 };
    const A = C.W.arena; const g = A.gateA;
    C.P.pos.set(A.x + Math.cos(g) * 6, 0, A.z + Math.sin(g) * 6); C.P.face = Math.atan2(-Math.cos(g), -Math.sin(g)); C.P.target = null;
    C.P.bounds = { x: A.x, z: A.z, r: A.R - 0.6 };
    C.cam.dist = 30; C.cam.pitch = 0.95; C.cam.focus = new THREE.Vector3(A.x, 0, A.z);
    C.showHUD(false);
    ui.hidden = false; ui.innerHTML = '<div class="ar-bar" id="arBar"></div><div id="arMain"></div>';
    poll();
  }
  let leftCode = '';
  function leave(msg) {
    leftCode = sess ? sess.code : '';
    SV.close(); FL.close(); active = false; S = null; sess = null; sessionStorage.removeItem(SKEY);
    for (const o of others.values()) { C.scene.remove(o.av); C.disposeAvatar(o.av); } others.clear();
    const A = C.W.arena, g = A.gateA;
    C.P.bounds = null; C.P.lock = false; C.P.baseY = 0; C.P.pos.set(A.x + Math.cos(g) * (A.R + 4.5), 0, A.z + Math.sin(g) * (A.R + 4.5)); C.P.face = Math.atan2(Math.cos(g), Math.sin(g));
    C.cam.focus = null; C.cam.dist = 26; C.cam.pitch = 0.82;
    if (C.player) C.player.userData.pose = 'idle';
    ui.hidden = true; ui.innerHTML = ''; C.showHUD(true);
    if (msg) C.toast(msg, 3500);
  }
  async function poll() {
    if (!active || polling || !sess) return; polling = true;
    const s = await C.api.arenaState(sess.code, sess.pid, seatV); polling = false;
    if (!active) return;
    if (!s.ok) {
      if (s.net) { const now = performance.now(); if (!netFail++) lostAt = now; if (now - lostAt > 240e3) leave('Mất kết nối với phòng thi đấu.'); else { bar(true); cover(now - lostAt > 4000 ? 'lost' : S && S.paused ? 'pause' : ''); } return; }
      leave(s.kicked ? 'Em đã được mời ra khỏi phòng.' : 'Thầy cô đã đóng phòng thi đấu.'); return;
    }
    netFail = 0; apply(s);
  }
  function apply(s) {
    if (s.roster && s.rp) s.roster = s.roster.map((p, i) => ({ ...p, pulls: s.rp[i] || 0 })); // kéo co: ghép lượt kéo vào danh sách
    S = s; const now = performance.now(); if (s.rv) { seatV = s.rv; seatL = s.seats; } else if (F2.is(s.mode) && seatL) s.seats = seatL; // danh sách chỗ chỉ gửi khi đổi, có thể đã tới từ lúc ở sảnh
    tLocal = { start: now + s.startIn, dead: now + s.timeLeft, end: now + (s.endIn || 0) };
    if (SV.is(S.mode)) SV.apply(S, waiting());
    // máy thầy cô tắt ngay sau khi nhận: câu trả lời chưa kịp ghi xuống đĩa, máy em gửi lại
    if (S.phase === 'question' && !S.paused && qSt && qSt.sent && qKey === 'q' + S.qi && !S.me.answered && now - qSt.at > 1500) { qSt.sent = false; send(); }
    syncOthers(); bar(); render(); cover(S.paused ? 'pause' : '');
  }
  // tấm che khung câu hỏi khi thầy cô tạm dừng hoặc máy thầy cô đang mở lại: đồng hồ trên máy thầy cô đứng yên, em không mất giờ
  const waiting = () => S.phase === 'question' && performance.now() < tLocal.start;
  function cover(kind) {
    let c = $('#arCover'); if (!kind) { if (c) c.remove(); return; } if (!c) { c = document.createElement('div'); c.id = 'arCover'; c.setAttribute('role', 'status'); ui.appendChild(c); } if (c.dataset.k === kind) return; c.dataset.k = kind;
    c.innerHTML = kind === 'pause' ? '<b>Thầy cô đang tạm dừng</b><p>Đồng hồ đã dừng lại. Em chờ một chút nhé.</p>' : '<b>Đang nối lại với máy thầy cô</b><p>Em cứ để nguyên màn hình này. Chỗ của em và số điểm vẫn được giữ.</p>';
  }

  // ---------- nhân vật các bạn ----------
  function syncOthers() {
    const A = C.W.arena; const list = S.players || null;
    if (SV.is(S.mode) || (FL.is(S.mode) && S.phase !== 'lobby')) return; // có sân 3D riêng: các bạn đứng ở đó
    if (S.phase === 'lobby' && list) {
      const ids = new Set(list.filter((p) => !p.me).map((p) => p.pid));
      for (const [pid, o] of others) if (!ids.has(pid)) { C.scene.remove(o.av); C.disposeAvatar(o.av); others.delete(pid); }
      list.filter((p) => !p.me).forEach((p, i) => {
        let o = others.get(p.pid);
        const lk = JSON.stringify(p.look || {});
        if (o && o.lk !== lk) { C.scene.remove(o.av); C.disposeAvatar(o.av); o = null; }
        if (!o) { const av = C.makeAvatar(p.look); av.userData.pose = Math.random() < 0.4 ? 'wave' : 'idle'; C.scene.add(av); o = { av, lk, name: p.name }; others.set(p.pid, o); }
        const spot = C.W.arenaSpots[(i + 3) % C.W.arenaSpots.length];
        o.av.position.copy(spot); o.av.rotation.y = Math.atan2(A.x - spot.x, A.z - spot.z);
        C.tagFor(o.av, `${esc(p.name)}<small>${esc(p.class)}</small>`);
      });
    }
    if (S.phase === 'end' && S.players && !endShown) podium();
  }
  function podium() {
    endShown = true;
    // chơi theo đội (kéo co, đấu đội): cả đội thắng đứng lên bục (2 bạn mỗi bậc, bạn điểm cao nhất ở giữa), không xếp hạng từng em
    const win = S.mode === 'tug' ? (S.win ?? null) : S.teams && S.teams.length && !(S.teams[1] && S.teams[0].avg === S.teams[1].avg) ? S.teams[0].i : null;
    const top = S.teams ? (win === null ? [] : (S.mode === 'tug' && S.roster ? S.roster.filter((p) => p.team === win).sort((a, b) => b.pulls - a.pulls).map((x) => S.players.find((y) => y.pid === x.pid) || x) : S.players.filter((p) => p.team === win)).slice(0, 6)) : S.players.slice(0, 3), topIds = new Set(top.map((p) => p.pid));
    if (S.me && topIds.has(S.me.pid)) setTimeout(confetti, 600); // em lên bục: pháo giấy
    // các bạn còn lại đứng thành hai hàng hai bên bục, nhìn về phía bục
    const A = C.W.arena, g = A.gateA, pd0 = C.W.podium[0];
    const fwd = new THREE.Vector3(Math.cos(g), 0, Math.sin(g)), side = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const rest = S.players.filter((p) => !topIds.has(p.pid));
    rest.forEach((p, k) => {
      const s2 = k % 2 ? 1 : -1, row = Math.floor(k / 2), col = row % 3, ln = Math.floor(row / 3);
      const pos = new THREE.Vector3(pd0.x, 0, pd0.z).addScaledVector(side, s2 * (4.6 + col * 1.5)).addScaledVector(fwd, 1.2 + ln * 1.6);
      if (p.me) { C.P.pos.set(pos.x, 0, pos.z); C.P.lock = true; C.P.face = Math.atan2(pd0.x - pos.x, pd0.z - pos.z); C.player.userData.pose = 'wave'; return; }
      const o = others.get(p.pid); if (!o) return;
      o.av.position.copy(pos); o.av.rotation.y = Math.atan2(pd0.x - pos.x, pd0.z - pos.z); o.av.userData.pose = 'wave';
    });
    top.forEach((p, k) => {
      const i = S.teams ? Math.floor(k / 2) : k, p0 = C.W.podium[i], off = S.teams ? (k % 2 ? 0.55 : -0.55) : 0;
      const pos = { x: p0.x + side.x * off, y: p0.y, z: p0.z + side.z * off };
      if (p.me) { C.P.pos.set(pos.x, 0, pos.z); C.P.baseY = pos.y; C.P.lock = true; C.P.face = Math.atan2(Math.cos(C.W.arena.gateA), Math.sin(C.W.arena.gateA)); C.player.userData.pose = 'cheer'; }
      else { let o = others.get(p.pid); if (!o) { const av = C.makeAvatar(p.look); C.scene.add(av); o = { av, lk: JSON.stringify(p.look || {}) }; others.set(p.pid, o); } o.av.position.set(pos.x, pos.y, pos.z); o.av.rotation.y = Math.atan2(Math.cos(C.W.arena.gateA), Math.sin(C.W.arena.gateA)); o.av.userData.pose = 'cheer'; C.tagFor(o.av, `${['🥇', '🥈', '🥉'][i]} ${esc(p.name)}<small>${p.score} điểm</small>`); }
    });
    const pd = C.W.podium[0]; C.cam.focus = new THREE.Vector3(pd.x, 0, pd.z); C.cam.dist = 17; C.cam.pitch = 0.45;
    // tính góc nhìn thẳng vào bục từ phía cổng
    C.cam.yaw = Math.atan2(Math.cos(g), Math.sin(g));
    confetti();
  }

  // ---------- giao diện ----------
  function bar(lost) {
    const b = $('#arBar'); if (!b || !S) return;
    if (SV.is(S.mode)) { b.hidden = true; if (!$('#sxBar')) { b.insertAdjacentHTML('afterend', SV.barHTML); $('#sxOut').onclick = askLeave; } $('#sxBar').classList.toggle('lost', !!lost); return; }
    b.hidden = FL.is(S.mode) && S.phase !== 'lobby'; if (b.hidden) { const f = $('#arMain .fw'); if (f) f.classList.toggle('lost', !!lost); return; }
    b.innerHTML = `<div><small>MÃ PHÒNG</small><span class="code">${S.code}</span></div><div><b>${esc(S.title)}</b><small>${S.n} người chơi${S.phase !== 'lobby' && !S.self ? ` · Câu ${Math.max(1, S.qi + 1)}/${S.total}` : ''}${S.phase === 'play' ? ' · ⏱ <span id="arEnd"></span>' : ''}</small></div>
      ${S.mode && S.mode !== 'classic' ? `<div><small>CHẾ ĐỘ</small><b>${MODE_NAME[S.mode]}</b>${S.me && S.me.team !== undefined && S.teams ? `<small style="color:${(S.teams.find((t) => t.i === S.me.team) || {}).color}">● ${esc((S.teams.find((t) => t.i === S.me.team) || {}).name || '')}</small>` : ''}</div>` : ''}
      ${S.phase !== 'lobby' ? `<div><small>${S.mode === 'hacker' ? 'CRYPTO CỦA EM' : S.mode === 'cafe' ? 'TIỀN CỦA QUÁN' : 'ĐIỂM CỦA EM'}</small><b style="font-size:20px">${S.me.score} ${UNIT[S.mode] || ''}</b> <small>hạng ${S.me.rank}/${S.n}${S.me.streak >= 2 ? ` · 🔥 ${S.me.streak}` : ''}</small></div>` : ''}
      ${lost ? '<span style="color:#ffb3ad">⚠ đang kết nối lại…</span>' : ''}<button class="btn sm" id="arLeave">Rời phòng</button>`;
    $('#arLeave').onclick = askLeave;
  }
  const askLeave = () => { if (!S) return; if (S.phase === 'end' || S.phase === 'lobby' || confirm('Rời phòng giữa trận? Em vẫn có thể vào lại bằng mã cũ.')) leave(); };
  // ---------- sân kéo co 3D: đội Xanh (team 1) trái – đội Đỏ (team 0) phải ----------
  let T3 = null, T3i = false;
  function render() { render0(); tugSync(); }
  function tugSync() {
    const box = S && S.mode === 'tug' ? document.querySelector('#arMain .ar-tug3') : null;
    if (!box) { if (T3 && (!S || S.mode !== 'tug' || S.phase === 'lobby' || !active)) { T3.dispose(); T3 = null; T3i = false; } return; }
    if (!T3) T3 = createTug3D(document.createElement('div'));
    if (T3.el.parentNode !== box) box.appendChild(T3.el);
    const ros = S.roster || S.top || [], side = (i) => ros.filter((p) => p.team === i).map((p) => ({ id: p.pid, name: p.name, look: p.look, me: p.pid === (S.me && S.me.pid) }));
    T3.setTeams(side(1), side(0));
    if (S.rope !== undefined) T3.setRope(S.rope);
    else { const t = S.teams || [], R = t.find((x) => x.i === 0) || { avg: 0 }, B = t.find((x) => x.i === 1) || { avg: 0 }; T3.setRope((R.avg - B.avg) / Math.max(600, R.avg + B.avg)); }
    const host = document.querySelector('.ar-self.m-tug'); if (S.phase === 'end') { T3.lift(0, 0.13); T3.end(S.win === null || S.win === undefined ? null : S.win ? 0 : 1); }
    if (S.phase === 'play') { T3.lift(host && host.classList.contains('intro') ? 0 : 0.12); // khung câu hỏi che phần dưới: đẩy sân lên
      if (!T3i) { T3i = true; if (S.startIn > 2500 && host) { host.classList.add('intro'); T3.intro((n) => C.tone(n === 'pop' ? [660] : n === 'whoosh' ? [392, 523] : [523, 784], 0.08, 'triangle', 0, 0.06)).then(() => { host.classList.remove('intro'); teamBanner(); }); } else teamBanner(); } }
    if (!T3i && S.phase === 'question' && S.qi === 0 && S.startIn > 6000) { T3i = true; box.classList.add('big'); T3.intro((n) => C.tone(n === 'pop' ? [660] : [523, 784], 0.08, 'triangle', 0, 0.06)).then(() => box.classList.remove('big')); }
  }
  // XP của trận, một công thức cho mọi chế độ hỏi từng câu; Đua xe tính theo số câu đúng vì điểm là mét
  const xpOf = () => (S.self ? Math.min(60, S.me.correct * 3) : S.mode === 'race' ? S.me.correct * 15 : Math.round(S.me.score / 50));
  function render0() {
    const M = $('#arMain'); if (!M) return;
    const ph = S.phase, now = performance.now();
    C.P.lock = ph === 'question' || ph === 'reveal' || ph === 'end' || ph === 'play';
    if (ph === 'play') { if (FL.is(S.mode)) { lastPhase = 'play'; return FL.render(S, M); } return renderSelf(); }
    const show = SV.is(S.mode); if (show && ph === 'lobby') { if (lastPhase !== 'lobby') { lastPhase = 'lobby'; M.innerHTML = SV.lobbyHTML(S); SV.bindLobby(() => C.api.arenaJoin({ code: sess.code, name: C.me.name, class: C.me.class, look: lookNow() })); } return; }
    if (ph === 'lobby') {
      if (lastPhase !== 'lobby') { M.innerHTML = '<div class="ar-wait"><span style="font-size:26px">⏳</span><span id="arWaitTx"></span><span class="dots"><i></i><i></i><i></i></span></div>'; if (C.player) C.player.userData.pose = 'idle'; C.P.baseY = 0; }
      if (FL.is(S.mode)) $('#arWaitTx').innerHTML = FL.lobby(S); else $('#arWaitTx').textContent = `${S.mode && S.mode !== 'classic' ? MODE_NAME[S.mode] + ' · ' : ''}Đã có ${S.n} bạn trong sảnh. Chờ thầy cô bắt đầu… (em có thể đi dạo trong đấu trường)`;
    }
    if (ph === 'question') {
      const key = 'q' + S.qi;
      if (show && now < tLocal.start) { if (lastPhase !== 'count' + S.qi) { lastPhase = 'count' + S.qi; M.innerHTML = ''; fx.clear(); } return; }
      if (now < tLocal.start) { if (lastPhase !== 'count' + S.qi) { lastPhase = 'count' + S.qi; M.innerHTML = `${S.mode === 'tug' ? '<div class="ar-tug3"></div>' : ''}<div class="ar-count"><div><span>Câu ${S.qi + 1}/${S.total} · ${TYPE_LABEL[S.qType] || ''}</span><b id="arCnt">3</b><span>Chuẩn bị…</span></div></div>`; C.tone([660], 0.08, 'square', 0, 0.06); } return;
      }
      if (S.me.answered && qKey === key && qSt && qSt.sent) { /* giữ màn hình "đã gửi" */ }
      else if (qKey !== key && S.q) {
        qKey = key; qSt = {}; const q = { ...S.q }; if (q.media || q.img) q._base = S.base;
        const kahoot = q.t === 'one' && q.o.length <= 4;
        M.innerHTML = `<div class="ar-q ${kahoot ? 'kahoot' : ''} ${show ? 'show' : ''}"><div class="top"><span class="pill">Câu ${S.qi + 1}/${S.total}</span><span class="pill">${TYPE_LABEL[q.t]}</span><span class="clock" id="arClock">${S.time}</span></div>
          <div class="tbar"><i id="arT" style="width:100%"></i></div>${S.mode === 'tug' ? '<div class="ar-tug3"></div>' : ''}<div class="qt">${qText(q)}</div><div id="arQ"></div>
          <div class="send" id="arSend">${kahoot ? '<span class="muted">Bấm vào một đáp án để chốt</span>' : '<button class="btn red" id="arOk" disabled>Chốt đáp án ✓</button>'}</div></div>`;
        const box = renderQ(q, qSt, () => { if (kahoot) send(); else $('#arOk').disabled = !isAnswered(q, qSt); });
        box.querySelector('.qtype') && box.querySelector('.qtype').remove();
        $('#arQ').appendChild(box);
        if (!kahoot) $('#arOk').onclick = send;
        if (S.me.answered) sentView();
      }
    }
    if (ph === 'reveal' && show) { // vẽ lại khi có cứu trợ
      const k = 'reveal' + S.qi + '|' + SV.key(S); if (lastPhase === k) return; const fresh = !lastPhase.startsWith('reveal' + S.qi + '|'); lastPhase = k; qKey = '';
      if (fresh) meme(S.q, !!(S.me.last && S.me.last.ok), true); if (fresh || S.me.back) SV.say(S); M.innerHTML = SV.revealHTML(S); return;
    }
    if (ph === 'reveal' && lastPhase !== 'reveal' + S.qi) {
      lastPhase = 'reveal' + S.qi; qKey = '';
      const L = S.me.last || { ok: false, pts: 0, none: true };
      if (C.player) C.player.userData.pose = L.ok ? 'cheer' : 'sad'; meme(S.q, L.ok, false);
      L.ok ? C.tone([523, 659, 784, 1046], 0.1, 'triangle', 0.08) : C.tone([300, 220], 0.2, 'sawtooth', 0.14, 0.05);
      M.innerHTML = `<div class="ar-res ${L.ok ? 'ok' : 'no'}">${S.mode === 'tug' ? '<div class="ar-tug3"></div>' : ''}<div class="big">${ico(L.ok ? 'check' : L.none ? 'clock' : 'cross', 44)} ${L.ok ? 'Chính xác' : L.none ? 'Hết giờ' : 'Chưa đúng'}</div>
        <div class="pts">${L.ok ? '+' + L.pts : '+0'}</div>${S.me.streak >= 3 ? `<div>${ico('fire', 22)} Đúng ${S.me.streak} câu liền, được thưởng thêm</div>` : ''}
        <div class="ans">Đáp án: ${esc(answerText(S.q))}</div>
        <div class="muted">Em đang hạng <b>${S.me.rank}</b>/${S.n} với <b>${S.me.score}</b> điểm${S.dist ? ` · ${S.dist.right}/${S.dist.n} bạn trả lời đúng` : ''}</div>
        <ol>${(S.top || []).map((p) => `<li class="${p.me ? 'me' : ''}"><span class="rk">${rankIcon(p.rank, 24)}</span>${C.portrait(p.look, 28)}<span>${esc(p.name)}</span><b>${p.score}</b></li>`).join('')}</ol>
        <p class="muted" style="margin:10px 0 0;font-size:13px">Chờ thầy cô chuyển câu tiếp theo…</p></div>`;
    }
    if (ph === 'end' && S.mode === 'test') { const k = 'end' + S.opt.show; if (lastPhase !== k) { if (!paid()) { markPaid(); C.done(); } lastPhase = k; FL.end(S, M); } return; }
    if (ph === 'end' && lastPhase !== 'end') {
      lastPhase = 'end';
      const had = paid(); if (!xpGiven && !had) { xpGiven = true; markPaid(); const xp = xpOf(); C.addXP(xp); C.done(); if ((show ? SV.win(S) : FL.is(S.mode) ? FL.cert(S) : S.me.rank === 1) && S.n >= 2 && C.arenaWin) C.arenaWin(show || F2.is(S.mode) ? `${MODE_NAME[S.mode]}: ${S.title}` : S.title, S.n, S.mode); }
      if (FL.is(S.mode)) { FL.end(S, M, { xp: had ? 0 : Math.max(15, xpOf()), had, cert: FL.cert(S) && S.n >= 2 }); return; }
      if (show) { const win = SV.win(S); if (!had) win ? fx.victory({ title: SV.endTitle(S), note: 'Bằng khen sẽ được treo trong nhà của em' }) : fx.defeat({ title: SV.endTitle(S), note: 'Cảm ơn em đã thi đấu hết mình' }); M.innerHTML = SV.endHTML(S, { xp: had ? 0 : Math.max(15, xpOf()), had, cert: win && S.n >= 2 }); SV.bindEnd(); $('#arOut').onclick = () => leave(); return; }
      if (!had) { const won = S.mode === 'tug' ? S.win === S.me.team : S.teams ? S.teams[0].i === S.me.team : S.me.rank === 1; won ? fx.victory({ title: S.teams || S.mode === 'tug' ? 'Đội em chiến thắng' : 'Em đứng đầu' }) : fx.defeat({ title: 'Hoàn thành trận đấu', note: 'Cảm ơn em đã thi đấu hết mình' }); }
      if (S.mode === 'tug') { tugEnd(); return; }
      if (S.teams) { // kết quả theo đội
        const t0 = S.teams[0], tie = S.teams[1] && t0.avg === S.teams[1].avg, mine = S.teams.find((t) => t.i === S.me.team);
        M.innerHTML = `<div class="ar-end tend"><h3>${tie ? '🤝 Hai đội hoà!' : `🏆 <span style="color:${t0.color}">${esc(t0.name)}</span> chiến thắng!`}</h3>
          <p style="margin:0 0 10px">${mine ? (tie ? 'Trận đấu ngang tài ngang sức!' : mine.i === t0.i ? '🎉 Đội em thắng rồi! Cả đội lên bục nhé!' : '💪 Đội em đã cố gắng hết sức – lần sau phục thù!') : ''} · em đúng ${S.me.correct}/${S.self ? S.me.answered : S.qi + 1} câu<br><span class="muted">+${Math.round(S.me.score / 50)} XP cho nhân vật</span></p>
          <div class="tcols">${S.teams.map((t, k) => { const mem = S.players.filter((p) => p.team === t.i); return `<div class="tcol ${!tie && k === 0 ? 'win' : ''}" style="--c:${t.color}"><div class="th"><b>${!tie && k === 0 ? '🏆 ' : ''}${esc(t.name)}</b><span>${t.avg} điểm TB · ${t.n} em</span></div>${mem.slice(0, 12).map((p, j) => `<div class="tm ${p.me ? 'me' : ''}">${C.portrait(p.look, 24)}<span>${esc(p.name)}</span>${j === 0 && p.score > 0 ? '<em>⭐ MVP</em>' : ''}<b>${p.score}</b></div>`).join('')}${mem.length > 12 ? `<div class="muted" style="font-size:12px">+${mem.length - 12} bạn</div>` : ''}</div>`; }).join('')}</div>
          <button class="btn red" id="arOut" style="width:100%;margin-top:12px">Rời đấu trường</button></div>`;
        $('#arOut').onclick = () => leave(); return;
      }
      M.innerHTML = `<div class="ar-end"><h3>🏆 Kết thúc trận đấu!</h3><p style="margin:0 0 6px">Em xếp hạng <b>${S.me.rank}/${S.n}</b> · ${S.me.correct}/${S.self ? S.me.answered : S.qi + 1} câu đúng · <b>${S.me.score}</b> ${UNIT[S.mode] || 'điểm'}<br>${S.mode === 'hacker' ? hkEnd(S.me) : S.mode === 'mastery' ? mtEnd(S.me) : ''}<span class="muted">+${Math.max(15, xpOf())} XP cho nhân vật</span></p>${S.teams ? `<div class="sp-teams">${S.teams.map((t, i) => `<span style="border-color:${t.color}">${['🥇', '🥈', '🥉'][i] || i + 1} ${esc(t.name)} · ${t.avg}</span>`).join('')}</div>` : ''}
        <ol style="list-style:none;padding:0;margin:0">${S.players.slice(0, 20).map((p) => `<li style="display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid #f2f2f2;${p.me ? 'background:#fff8e1;border-radius:8px' : ''}"><b style="width:26px;text-align:center">${rankIcon(p.rank, 24)}</b>${C.portrait(p.look, 26)}<span style="flex:1">${esc(p.name)}</span><b>${S.mode === 'mastery' ? (p.mast || 0) + '/' + S.total + (p.done ? ' 🚩' : '') : p.score + ' ' + (UNIT[S.mode] || '')}</b></li>`).join('')}</ol>
        <button class="btn red" id="arOut" style="width:100%;margin-top:12px">Rời đấu trường</button></div>`;
      $('#arOut').onclick = () => leave();
    }
    if (ph !== 'question' && !ph.startsWith('count')) { if (!lastPhase.startsWith('reveal') && !lastPhase.startsWith('end')) lastPhase = ph; }
  }
  // ======= các chế độ tự làm: Hacker · Quán cà phê · Đỉnh cao tinh thông =======
  async function act(ans, quiet) {
    SP.seq = Math.max(Date.now(), SP.seq + 1);
    const r = await C.api.arenaAnswer({ code: sess.code, pid: sess.pid, qi: SP.seq, ans });
    if (r && r.ok === false && r.msg && !quiet) C.toast(r.msg);
    pollT = 0; poll(); return r;
  }
  function renderSelf() {
    const M = $('#arMain'); if (!M) return; const me = S.me, now = performance.now();
    if (!M.querySelector('.ar-self')) { M.innerHTML = `<div class="ar-self m-${S.mode}"><div class="sp-top" id="spTop"></div><div class="sp-body"><div class="sp-q" id="spQ"></div><div class="sp-side" id="spSide"></div></div></div>`; SP.qn = -1; SP.pendKey = ''; SP.sideKey = ''; }
    if (S.mode === 'cafe' && !M.querySelector('.cf-view')) { // cảnh quán Canvas 2D: bấm vào khách để phục vụ
      const v = document.createElement('div'); v.className = 'cf-view'; v.innerHTML = '<canvas></canvas><button class="cf-shopbtn" id="cfShopBtn">🛒 Cửa hàng & nâng cấp</button><div class="cf-shop" id="cfShop" hidden></div><ol class="cf-lb" id="cfLb"></ol>';
      M.querySelector('.sp-body').prepend(v); SP.cf = createCafe(v.querySelector('canvas'), { lite: !!globalThis.THL_TINY, onServe: (id) => act({ k: 'serve', id }) });
      v.querySelector('#cfShopBtn').onclick = () => { const sh = v.querySelector('#cfShop'); sh.hidden = !sh.hidden; };
    }
    if (S.mode === 'mastery' && !M.querySelector('.mt-view')) { // cảnh leo núi Canvas 2D (tự dọn khi rời màn hình)
      const v = document.createElement('div'); v.className = 'mt-view'; v.innerHTML = '<canvas></canvas><div class="mt-hud" id="mtHud"></div><div class="mt-lb" id="mtLb"></div><button class="mt-go" id="mtGo">Tiếp tục leo ›</button>';
      const hide = () => { v.classList.remove('show'); clearTimeout(SP.mtT); SP.mt && SP.mt.refit(); }; SP.mtHide = hide; v.querySelector('#mtGo').onclick = hide;
      M.querySelector('.sp-body').prepend(v); SP.mt = createMountain(v.querySelector('canvas'), { map: S.map, lite: !!globalThis.THL_TINY, padRight: () => (v.classList.contains('show') ? v.querySelector('.mt-lb').offsetWidth : 0), padLeft: () => (v.classList.contains('show') ? 0 : Math.min(860, (M.querySelector('.sp-q') || v).offsetWidth * 0.62)) }); /* nền: đẩy núi sang phải, chừa chỗ bảng câu hỏi */ SP.mtCp = me.cp || 0; SP.mtDone = !!me.peak;
    }
    if (S.mode === 'tug' && !M.querySelector('.tg-view')) { // sân kéo co 3D cả lớp + đồng hồ dây ở trên, câu hỏi bên dưới
      const v = document.createElement('div'); v.className = 'tg-view'; v.innerHTML = '<div class="ar-tug3"></div><div class="tg-hud" id="tgHud"></div><div class="tg-mini" id="tgMini" title="Ngôi sao mỗi đội"></div>';
      M.querySelector('.sp-body').prepend(v);
    }
    if (S.mode === 'tug') tugHud();
    // dòng trên: thông tin riêng từng chế độ
    const top = $('#spTop');
    if (S.mode === 'hacker') top.innerHTML = `<span>&gt; MẬT KHẨU: <b class="hk-pwme">${me.pw ? pwIc(me.pw) + ' ' + esc(me.pw) : '---'}</b> <small>(giữ bí mật!)</small></span>${me.lock ? '<span class="hk-tag red">⚠️ BỊ HACK</span>' : ''}${me.hint ? `<span class="hk-tag">🔎 BỘ GIẢI MÃ ×${me.hint}</span>` : ''}${me.shield ? '<span class="hk-tag">🛡️ KHIÊN</span>' : ''}${me.cd ? `<span class="hk-tag red">⏳ KHOÁ HACK ${Math.ceil(me.cd / 1000)}s</span>` : ''}<span>₿ <b>${me.score}</b> · hạng ${me.rank}/${S.n} · hack thành công ${me.hacks || 0}</span>`;
    if (S.mode === 'cafe') {
      const st = me.stats || {}; top.innerHTML = `<span>☕ <b>${me.score} 💰</b></span><span>Doanh thu ${st.revenue || 0}</span><span>Khách đã phục vụ <b>${st.served || 0}</b></span><span>Hài lòng <b>${st.happy ?? 100}%</b></span><span>hạng ${me.rank}/${S.n}</span>`;
      if (SP.cf) SP.cf.update(me);
      const sh = $('#cfShop'); if (sh) { const h = `<h4>🛒 Cửa hàng</h4>${me.up.map((u) => `<button class="up" data-up="${u.k}" ${u.cost === null || me.score < u.cost ? 'disabled' : ''}><b>${esc(u.name)}</b><small>cấp ${u.lv}</small><span>${u.cost === null ? 'TỐI ĐA' : u.cost + ' 💰'}</span></button>`).join('')}<p class="muted">Bếp to: nhập nhiều hàng hơn · Biển hiệu: khách trả nhiều hơn · Thêm bàn: thêm khách · Trang trí: khách kiên nhẫn hơn · Món mới: mở Phở, Bánh rán</p>`; if (sh.dataset.k !== h) { sh.dataset.k = h; sh.innerHTML = h; sh.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { b.disabled = true; act({ k: 'buy', u: b.dataset.up }); })); } }
      const lb = $('#cfLb'); if (lb) { const h = (S.top || []).slice(0, 5).map((p) => `<li class="${p.me ? 'me' : ''}"><span>${p.rank}. ${esc(p.me ? 'Em' : p.name)}</span><b>${p.score}</b></li>`).join(''); if (lb.dataset.k !== h) { lb.dataset.k = h; lb.innerHTML = h; } }
    }
    if (S.mode === 'tug') top.innerHTML = `<span class="tg-badge" style="--c:${me.team === 1 ? '#0a84ff' : '#ff3b30'}">${me.team === 1 ? 'Đội Xanh' : 'Đội Đỏ'}</span><span>Đúng <b>${me.correct}</b>/${me.answered} câu</span><span>${me.streak >= 2 ? `🔥 chuỗi ${me.streak}` : ''}</span><span>⭐ <b>${me.score}</b> điểm</span>`;
    if (S.mode === 'mastery') {
      const need = me.need || S.need || me.total, pct = Math.min(100, (me.mast / need) * 100);
      top.innerHTML = `<span>🏔️ <b>${me.mast}/${need}</b> câu nắm vững</span><div class="mt-bar"><i style="width:${pct}%"></i>${[20, 40, 60, 80].map((c, k) => `<em class="${me.cp > k ? 'on' : ''}" style="left:${c}%">⛺</em>`).join('')}<em class="${me.peak ? 'on' : ''}" style="left:100%">🚩</em></div>${me.rope ? '<span class="mt-item" title="Sai 1 câu không mất chuỗi">🪢 Dây leo</span>' : ''}${me.shield ? '<span class="mt-item" title="Sai 1 câu không bị trừ điểm">🛡️ Khiên</span>' : ''}${me.boost ? `<span class="mt-item">🧭 ×2 điểm · ${me.boost} câu</span>` : ''}${me.hintN ? `<span class="mt-item">💡 Gợi ý ×${me.hintN}</span>` : ''}${me.retries ? `<span class="mt-item re">🔁 ${me.retries} câu cần làm lại</span>` : ''}<span>${me.score} điểm · hạng ${me.rank}/${S.n}</span>`;
      const others = (S.top || []).filter((p) => !p.me).map((p) => ({ pid: p.pid, name: p.name, t: (p.mast || 0) / need, done: p.done, hue: hueOf(p.pid), pic: portraitURL(p.look) }));
      if (SP.mt) SP.mt.update({ climbers: [...others, { pid: me.pid, name: 'Em', t: me.mast / need, me: true, done: me.peak, hue: hueOf(me.pid), pic: portraitURL(C.look) }] });
      // bản đồ núi chỉ hiện sau mỗi 3 câu (và khi tới trạm/lên đỉnh) để em biết mình đang ở đâu
      const mv = $('.mt-view'), showMap = (ms) => { if (!mv) return; mv.classList.add('show'); SP.mt && SP.mt.refit(); clearTimeout(SP.mtT); SP.mtT = setTimeout(() => SP.mtHide && SP.mtHide(), ms); };
      if (me.answered !== SP.mtAns) { const first = SP.mtAns === undefined; SP.mtAns = me.answered; if (!first && me.answered % 3 === 0) setTimeout(() => showMap(3500), 900); }
      if (SP.mt && (me.cp || 0) > SP.mtCp) showMap(4000);
      if (SP.mt && me.peak && !SP.mtDone) showMap(6000);
      if (SP.mt && (me.cp || 0) > SP.mtCp) { SP.mtCp = me.cp; SP.mt.celebrate(`⛺ TRẠM ${me.cp} · +150 điểm`); C.tone([523, 659, 784], 0.1, 'triangle', 0.07); }
      if (SP.mt && me.peak && !SP.mtDone) { SP.mtDone = true; SP.mt.celebrate('peak'); confetti && confetti(); C.tone([523, 659, 784, 1047], 0.12, 'triangle', 0.08); }
      const hud = $('#mtHud'); if (hud) { const h = `<div class="c1"><b>${me.mast}</b>/${need}<span>đã nắm vững</span></div><div class="c2"><b>${me.retries || 0}</b><span>câu cần làm lại</span></div>`; if (hud.dataset.k !== h) { hud.dataset.k = h; hud.innerHTML = h; } }
      const lb = $('#mtLb'); if (lb) { // bảng xếp hạng theo bậc: Vàng (≥75%), Bạc (≥40%), Đồng
        const row = (p) => `<li class="${p.me ? 'me' : ''}"><i style="background:hsl(${hueOf(p.pid)},78%,56%)"></i><span>${esc(p.me ? 'Em' : p.name)}</span><b>${p.score}</b></li>`, f = (p) => (p.mast || 0) / need;
        const T = [['Vàng', 'au', (p) => p.done || f(p) >= 0.75], ['Bạc', 'ag', (p) => !p.done && f(p) >= 0.4 && f(p) < 0.75], ['Đồng', 'cu', (p) => !p.done && f(p) < 0.4]];
        const h = T.map(([n, c, ok]) => { const L = (S.top || []).filter(ok); return L.length ? `<h5 class="${c}">Hạng ${n}</h5><ol>${L.map(row).join('')}</ol>` : ''; }).join('');
        if (lb.dataset.k !== h) { lb.dataset.k = h; lb.innerHTML = h; }
      }
    }
    if (me.reward && me.reward.n !== SP.rewardN && me.reward.all && SP.rewardN >= -1) { // lật 3 ổ dữ liệu: ổ em chọn + 2 ổ còn lại
      const lab = (o) => (o.t === 'add' ? `+${o.v} ₿` : o.t === 'mul' ? `×${o.v} ₿` : o.t === 'hack' ? 'HACK' : o.t === 'shield' ? 'Khiên' : o.t === 'hint' ? 'Bộ giải mã' : '🕳️ Trống');
      $('#spQ').innerHTML = `<div class="hk-dark"><div class="hk-h"><h2>${esc(me.reward.txt)}</h2></div><div class="hk-drives rev">${me.reward.all.map((o, i) => `<button class="${i === me.reward.pick ? 'pick' : 'dim'} t-${o.t}" disabled><span style="font-size:40px">${{ hack: '💻', none: '🕳️', mul: '✖️', shield: '🛡️', hint: '🔎' }[o.t] || '₿'}</span><b>${lab(o)}</b></button>`).join('')}</div></div>`;
      SP.fbUntil = now + 1600; SP.pendKey = ''; SP.qn = -1;
    }
    if (me.reward && me.reward.n !== SP.rewardN && (me.reward.granted || me.reward.denied) && SP.rewardN >= 0) accessFx(!!me.reward.granted);
    if (me.reward && me.reward.n !== SP.rewardN) { if (S.mode === 'hacker') hkLog(me.reward.txt); if (SP.rewardN >= 0 || me.reward.n === 1) { C.toast(me.reward.txt, 2600); me.reward.good ? C.tone([660, 880, 1175], 0.08, 'triangle', 0.07) : C.tone([300, 200], 0.15, 'sawtooth', 0.1, 0.05); } SP.rewardN = me.reward.n; }
    if (me.alert && me.alert !== SP.alert) { SP.alert = me.alert; if (S.mode === 'hacker') { C.tone([220, 180, 140], 0.15, 'square', 0.1, 0.05); hackedView(me.alert); } else { C.toast(me.alert, 3500); C.tone([660, 880], 0.08, 'triangle', 0.06); } }
    const Q = $('#spQ');
    // phản hồi câu vừa trả lời
    if (me.last && me.last.qn !== SP.lastQn) {
      const first = SP.lastQn === -1 && SP.qn === -1; SP.lastQn = me.last.qn;
      if (!first) {
        SP.fbUntil = now + (me.last.ok ? 900 : 2200); meme(me.last.q, me.last.ok, true); /* chơi nhanh: meme nhỏ ở góc, tự tắt */
        const mt = S.mode === 'mastery' ? (me.last.saved ? '<div>🪢 Dây bảo hiểm đã giữ chuỗi đúng cho em!</div>' : '') + (me.last.retry ? '<div class="muted">🔁 Câu này sẽ quay lại sau 2 câu – đọc kỹ đáp án để làm lại nhé.</div>' : me.last.drop ? '<div class="muted">Em đã dùng hết lượt luyện của câu này. Đọc kỹ đáp án rồi đi tiếp nhé.</div>' : '') + (me.last.shield ? '<div>🛡️ Khiên đã giữ điểm cho em.</div>' : '') : '';
        const extra = mt + (me.last.ok && me.last.food ? `<div style="font-size:18px">📦 Nhập hàng: +${me.last.food.g} mỗi món đang bán</div>` : '');
        Q.innerHTML = `<div class="sp-fb ${me.last.ok ? 'ok' : 'no'}"><div class="big">${me.last.ok ? (S.mode === 'tug' ? ico('check', 40) + ' Chính xác, đội em kéo dây' : S.mode === 'mastery' ? ico('check', 40) + ' Chính xác, leo lên 1 bậc' : ico('check', 40) + ' Chính xác') : ico('cross', 40) + ' Chưa đúng'}</div>${extra}${me.last.ok ? '' : `${S.mode === 'mastery' && !me.last.shield ? '<div class="muted">−40 điểm (độ cao không giảm)</div>' : ''}<div class="ans">Đáp án: <b>${esc(answerText(me.last.q))}</b></div>`}</div>`;
        me.last.ok ? C.tone([523, 784], 0.08, 'triangle', 0.07) : C.tone([300, 220], 0.15, 'sawtooth', 0.1, 0.05);
        if (S.mode === 'tug' && me.last.ok) { const v = $('.tg-view'); if (v) { v.classList.remove('pulse'); void v.offsetWidth; v.classList.add('pulse'); const f = document.createElement('b'); f.className = 'tg-plus'; f.textContent = '+1 lượt kéo'; v.appendChild(f); setTimeout(() => f.remove(), 1300); } if (T3) { T3.pull(me.team === 1 ? 0 : 1); T3.focusMe(1600); } }
        if (S.mode === 'hacker') hkLog(me.last.ok ? 'giải mã khối dữ liệu … OK → mở ổ ₿' : 'lỗi xác thực câu trả lời … thử lại');
        SP.qn = -1; SP.pendKey = '';
      }
    }
    if (S.mode === 'hacker' && me.pwOpts) { // chọn mật khẩu bí mật trước khi chơi
      if (SP.pendKey !== 'pw') { SP.pendKey = 'pw'; SP.qn = -1; Q.innerHTML = `<div class="hk-dark"><div class="hk-h"><small>BƯỚC 1 · CÒN <b id="hkPwT">${Math.ceil(me.pwLeft / 1000)}</b> GIÂY (hết giờ sẽ tự chọn)</small><h2>Chọn mật khẩu bí mật của em</h2><p>Mật khẩu giả lập trong trò chơi – không phải mật khẩu tài khoản. Bạn khác phải đoán đúng mới hack được em.</p></div>
<ol class="hk-rules"><li>Trả lời đúng → chọn 1 trong 3 <b>gói dữ liệu</b>: ₿, nhân đôi, khiên, bộ giải mã hoặc lượt <b>HACK</b>.</li><li>HACK: chọn 1 bạn, đoán 1 trong 3 mật khẩu. Đúng lấy 20% ₿ của bạn, sai mất lượt.</li><li>Bị hack: làm 1 thử thách ngắn để khôi phục hệ thống. Nhiều ₿ nhất khi hết giờ là thắng.</li></ol><div class="hk-pws">${me.pwOpts.map((w) => `<button data-sw="${esc(w)}"><i>${pwIc(w)}</i><b>${esc(w)}</b></button>`).join('')}</div></div>`; Q.querySelectorAll('[data-sw]').forEach((b) => (b.onclick = () => { Q.querySelectorAll('[data-sw]').forEach((x) => (x.disabled = true)); b.classList.add('pick'); act({ k: 'setpw', w: b.dataset.sw }); })); }
      else { const t = $('#hkPwT'); if (t) t.textContent = Math.ceil(me.pwLeft / 1000); }
    } else if (S.mode === 'hacker' && me.lock) {
      const k = 'lock' + JSON.stringify(me.lock);
      if (SP.pendKey !== k) { SP.pendKey = k; SP.qn = -1; if (SP.fixStop) SP.fixStop(); Q.innerHTML = `<div class="hk-dark hk-fixw"><div class="hk-alert"><i>⚠️</i><div><b>HỆ THỐNG BỊ XÂM NHẬP</b><span>Hoàn thành thử thách để khôi phục${me.lock.n ? ` · lần thử ${me.lock.n + 1}/3` : ''}</span></div></div><div class="hk-task"></div></div>`; SP.fixStop = fixGame(Q.querySelector('.hk-task'), me.lock, (v) => act({ k: 'fix', v }), () => C.tone([520], 0.06, 'triangle', 0, 0.05)); }
    } else if (S.mode === 'mastery' && !SP.guideDone && !me.answered) { // hướng dẫn ngắn + đếm ngược trước khi leo
      if (!SP.guideAt) { SP.guideAt = now + 9000; Q.innerHTML = `<div class="mt-guide"><h2>Đỉnh cao tinh thông</h2><div class="mt-stages">${['Chân núi', 'Khu rừng', 'Vách đá', 'Vùng tuyết', 'Đỉnh núi'].map((n, i) => `<span class="st${i}"><b>${i + 1}</b>${n}</span>`).join('<i></i>')}</div><ol><li>Mỗi câu <b>đúng</b> = leo lên 1 bậc. Độ cao chỉ tăng khi em nắm vững kiến thức.</li><li>Câu <b>sai</b> sẽ quay lại sau 2 câu để em làm lại – không bị tụt độ cao, chỉ −40 điểm.</li><li>5 chặng: chân núi → rừng → vách đá → tuyết → đỉnh. Mỗi trạm nghỉ chọn 1 trong 3 vật phẩm bí ẩn.</li><li>Lên đỉnh khi nắm vững <b>${Math.round(((me.need || 1) / (me.total || 1)) * 100)}%</b> số câu. Không cần vội – chậm mà chắc vẫn lên đỉnh!</li></ol><div class="mt-cnt">Bắt đầu sau <b id="mtCnt">9</b> giây</div><button class="btn red" id="mtStart">Bắt đầu leo ›</button></div>`; $('#mtStart').onclick = () => (SP.guideAt = now); }
      const left = Math.ceil((SP.guideAt - now) / 1000), c = $('#mtCnt'); if (c) c.textContent = Math.max(0, left);
      if (left <= 0) { SP.guideDone = true; SP.qn = -1; }
      else { clearTimeout(SP.guideT); SP.guideT = setTimeout(() => S && render(), 500); }
    } else if (S.mode === 'mastery' && me.pend && now >= SP.fbUntil) {
      const k = 'mt' + JSON.stringify(me.pend);
      if (SP.pendKey !== k) {
        SP.pendKey = k; SP.qn = -1; if (SP.mgStop) SP.mgStop();
        if (me.pend.t === 'rest') { Q.innerHTML = `<div class="mt-rest"><div class="mt-camp" aria-hidden="true"><i class="tent"></i><i class="fire"></i><i class="tent t2"></i></div><small>⛺ TRẠM NGHỈ ${me.cp}/4</small><h2>Chọn 1 trong 3 ba lô bí ẩn</h2><p>Vật phẩm giúp em ghi điểm hoặc hỗ trợ bạn – độ cao chỉ tăng khi trả lời đúng.</p><div class="mt-bags">${[0, 1, 2].map((i) => `<button data-c="${i}"><span class="bag"></span><b>Ba lô ${'ABC'[i]}</b></button>`).join('')}</div></div>`; Q.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { Q.querySelectorAll('[data-c]').forEach((x) => (x.disabled = true)); b.classList.add('open'); act({ k: 'rest', c: +b.dataset.c }); })); }
        if (me.pend.t === 'game') { Q.innerHTML = '<div class="mt-mg"></div>'; SP.mgStop = mtGame(Q.querySelector('.mt-mg'), me.pend.g, (r) => { SP.mgStop = null; act({ k: 'game', r }); }, () => C.tone([660], 0.05, 'triangle', 0, 0.04)); }
      }
    } else if (now >= SP.fbUntil) {
      if (SP.fixStop) { SP.fixStop(); SP.fixStop = null; }
      if (me.pend) {
        const k = me.pend.t === 'hack' ? 'hack' : JSON.stringify(me.pend); // điểm/thứ hạng đổi liên tục: giữ nguyên nút, chỉ cập nhật số và trạng thái
        if (k === 'hack' && SP.pendKey === 'hack') me.pend.list.forEach((x) => { const e = Q.querySelector(`[data-p="${x.pid}"]`); if (!e) return; e.querySelector('span').textContent = x.score + ' ₿'; e.disabled = !!x.lock; const sm = e.querySelector('small'); if (sm) sm.textContent = x.lock ? HK_LOCK[x.lock] : ''; });
        if (k !== SP.pendKey) {
          SP.pendKey = k; SP.qn = -1;
          if (me.pend.t === 'chest') { Q.innerHTML = `<div class="hk-dark"><div class="hk-h"><h2>Chọn 1 ổ dữ liệu</h2><p>+100 / +250 / +500 ₿, nhân đôi, khiên, bộ giải mã… hoặc một lượt <b>HACK</b>!</p></div><div class="hk-drives">${[0, 1, 2].map((i) => `<button data-c="${i}"><div class="hk-card"><div class="f"><i>💾</i><b>Ổ ${'ABC'[i]}</b><span class="led"></span></div></div></button>`).join('')}</div></div>`; Q.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { Q.querySelectorAll('[data-c]').forEach((x) => (x.disabled = true)); b.classList.add('open'); act({ k: 'chest', c: +b.dataset.c }); })); }
          if (me.pend.t === 'hack') { Q.innerHTML = `<div class="hk-dark"><div class="hk-h"><small>LƯỢT HACK</small><h2>Chọn máy muốn xâm nhập</h2></div><div class="hk-tg">${me.pend.list.map((x) => `<button data-p="${x.pid}" ${x.lock ? 'disabled' : ''}><i class="hk-av" style="background:hsl(${hueOf(x.pid)},70%,45%)">${esc((x.name || '?').trim().split(/\s+/).pop()[0] || '?')}</i><b>${esc(x.name)}</b><span>${x.score} ₿</span><small>${x.lock ? HK_LOCK[x.lock] : ''}</small></button>`).join('') || '<p>Chưa có bạn nào để hack.</p>'}</div><button class="hk-skip" data-p="">Bỏ qua ›</button></div>`; Q.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => act({ k: 'hack', p: b.dataset.p }))); }
          if (me.pend.t === 'pw') { Q.innerHTML = `<div class="hk-dark"><div class="hk-h"><small>XÂM NHẬP MÁY CỦA</small><h2>${esc(me.pend.tname)}</h2><p>&gt; Quét được ${me.pend.opts.length} mật khẩu khả nghi. Chỉ 1 cái đúng – chọn sai sẽ mất lượt.</p>${me.pend.tried && me.pend.tried.length ? `<p class="hk-tried">&gt; Đã thử sai: ${me.pend.tried.map((w) => `<s>${esc(w)}</s>`).join(' ')}</p>` : ''}</div><div class="hk-pws g">${me.pend.opts.map((w) => `<button data-w="${esc(w)}"><i>${pwIc(w)}</i><b>${esc(w)}</b></button>`).join('')}</div></div>`; Q.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => act({ k: 'pw', w: b.dataset.w }))); }
        }
      } else if (me.done) { if (SP.qn !== -2) { SP.qn = -2; Q.innerHTML = me.peak ? `<div class="sp-fb ok"><div class="big">${ico('flag', 44)} Em đã lên tới đỉnh</div><div>Em nắm vững ${me.mast}/${me.total} câu, đúng ngay lần đầu ${me.firstOk} câu. Chờ các bạn khác nhé!</div></div>` : `<div class="sp-fb"><div class="big">${ico('flag', 44)} Em đã đi hết chặng luyện tập</div><div>Em nắm vững ${me.mast}/${me.total} câu, còn thiếu ${me.need - me.mast} câu nữa là tới đỉnh. Thầy cô sẽ giúp em ôn lại những câu này.</div></div>`; C.tone([523, 659, 784, 1046, 1318], 0.12, 'triangle', 0.09); } }
      else if (me.q && me.qn !== SP.qn) {
        SP.qn = me.qn; SP.pendKey = ''; const q = { ...me.q }; if (q.media || q.img) q._base = S.base; const st = (SP.st = {}); const kahoot = q.t === 'one' && q.o.length <= 4;
        Q.innerHTML = `<div class="ar-q ${kahoot ? 'kahoot' : ''}"><div class="top"><span class="pill">${TYPE_LABEL[q.t]}</span><span class="pill">Đã làm ${me.answered} · đúng ${me.correct}</span></div><div class="qt">${qText(q)}</div><div id="spQB"></div><div class="send" id="spSend">${kahoot ? '<span class="muted">Bấm vào một đáp án</span>' : '<button class="btn red" id="spOk" disabled>Chốt đáp án ✓</button>'}</div></div>`;
        const cur = me.cur, go = () => { if (st.sent) return; st.sent = true; st.locked = true; act({ k: 'a', i: cur, a: st.ans }); };
        const box = renderQ(q, st, () => { if (kahoot) go(); else $('#spOk').disabled = !isAnswered(q, st); });
        box.querySelector('.qtype') && box.querySelector('.qtype').remove(); $('#spQB').appendChild(box); if (!kahoot) $('#spOk').onclick = go;
        (q.hide || []).forEach((i) => { const b = box.querySelector(`.opt[data-oi="${i}"]`); if (b) { b.disabled = true; b.classList.add('hid'); b.title = 'Gợi ý: phương án này sai'; } });
      }
    }
    // cột phải
    const side = $('#spSide'); let html = '';
    if (S.mode === 'cafe') {
      html = ''; // cảnh quán + cửa hàng nằm trong .cf-view
    } else if (S.mode === 'hacker') {
      html = `<h4>&gt; NÂNG CẤP</h4>${me.up.map((u) => `<button class="up" data-up="${u.k}" ${u.cost === null || me.score < u.cost ? 'disabled' : ''}><b>${esc(u.name)}</b> <small>${u.k === 'shield' ? (u.lv ? 'đang có' : '') : 'cấp ' + u.lv}</small><span>${u.cost === null ? (u.k === 'shield' ? '✓' : 'TỐI ĐA') : u.cost + ' ₿'}</span></button>`).join('')}
        <h4>&gt; BẢNG XẾP HẠNG</h4><ol class="sp-rank">${(S.top || []).map((p) => `<li class="${p.me ? 'me' : ''}"><span>${p.rank}. ${esc(p.me ? 'Em' : p.name)}</span><b>${p.score} ₿</b></li>`).join('')}</ol>
        <h4>&gt; NHẬT KÝ</h4><div class="hk-log">${(SP.log || []).map((l) => `<div>&gt; ${esc(l.txt)}</div>`).join('')}</div>`;
    } else if (S.mode === 'tug') {
      html = [0, 1].map((k) => { const ros = (S.roster || []).filter((p) => p.team === k).sort((a, b) => b.pulls - a.pulls), c = k ? '#0a84ff' : '#ff3b30';
        return `<h4 style="color:${c}">${k ? 'Đội Xanh' : 'Đội Đỏ'}, ${ros.length} bạn</h4><ol class="sp-rank tg-rank">${ros.slice(0, 6).map((p, i) => `<li class="${p.pid === me.pid ? 'me' : ''}"><span>${esc(p.pid === me.pid ? 'Em' : p.name)}</span><b>${p.pulls} lượt</b></li>`).join('')}</ol>`; }).join('');
    } else if (S.mode !== 'mastery') {
      html = `<h4>${S.teams ? 'Các đội' : 'Bảng xếp hạng'}</h4><ol class="sp-rank">${(S.teams ? S.teams.map((t) => `<li><span style="color:${t.color}">● ${esc(t.name)}</span><b>${t.avg}</b></li>`) : (S.top || []).map((p) => `<li class="${p.me ? 'me' : ''}"><span>${p.rank}. ${esc(p.name)}</span><b>${S.mode === 'mastery' ? (p.mast || 0) + '/' + S.total + (p.done ? ' 🚩' : '') : p.score + ' ' + (UNIT[S.mode] || '')}</b></li>`)).join('')}</ol>`;
    }
    if (html !== SP.sideKey) {
      SP.sideKey = html; side.innerHTML = html;
      side.querySelectorAll('[data-sv]').forEach((b) => (b.onclick = () => { b.disabled = true; act({ k: 'serve', id: +b.dataset.sv }); }));
      side.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { b.disabled = true; act({ k: 'buy', u: b.dataset.up }); }));
    }
  }
  // bảng tổng kết kéo co: đội thắng, dây lúc kết thúc, cả 2 đội (đủ mọi bạn, ngôi sao mỗi đội), thành tích của em; thu gọn để xem bục
  function tugEnd() {
    const M = $('#arMain'), w = S.win, me = S.me, ros = S.roster || [], P = S.pulls || [0, 0], r = S.rope || 0;
    const TN = [['Đội Đỏ', '#c22a21'], ['Đội Xanh', '#0866c6']], won = w !== null && w === me.team, xp = Math.min(60, me.correct * 3);
    const col = (k) => { const L = ros.filter((p) => p.team === k).sort((a, b) => b.pulls - a.pulls);
      return `<div class="tg-col ${w === k ? 'won' : ''}" style="--c:${TN[k][1]}"><div class="th"><b>${TN[k][0]}</b><span>${L.length} bạn, ${P[k]} lượt kéo</span></div>
        <ol>${L.map((p, i) => `<li class="${p.pid === me.pid ? 'me' : ''}">${i < 3 && p.pulls ? rankIcon(i + 1, 20) : `<i>${i + 1}</i>`}${C.portrait(p.look, 26)}<span>${esc(p.pid === me.pid ? 'Em' : p.name)}</span><b>${p.pulls} lượt</b></li>`).join('')}</ol></div>`; };
    M.innerHTML = `<div class="ar-tug3 full"></div><div class="sx-end tgend"><h3>${w === null ? 'Hai đội hoà nhau' : `${TN[w][0]} chiến thắng`}</h3>
      <p>${w === null ? 'Ngang tài ngang sức.' : won ? 'Đội em thắng rồi, cả đội giỏi lắm!' : 'Đội em đã kéo hết sức. Trận sau mình cố tiếp nhé.'} Em kéo được <b>${me.pulls || 0}</b> lượt, đúng <b>${me.correct}/${me.answered}</b> câu.</p>${fx.rewards({ xp })}
      <div class="tg-cols">${(w === 1 ? [1, 0] : [0, 1]).map(col).join('')}</div><button class="btn ghost" id="arOut">Rời đấu trường</button></div>`;
    $('#arOut').onclick = () => leave();
  }
  // em thuộc đội nào (sau màn giới thiệu, hoặc ngay khi vào muộn)
  function teamBanner() {
    const host = document.querySelector('.ar-self.m-tug'); if (!host || !S || !S.me) return;
    const mine = S.me.team === 1 ? ['Đội Xanh', '#0866c6', 'bên trái'] : ['Đội Đỏ', '#c22a21', 'bên phải'];
    const o = document.createElement('div'); o.className = 'tg-intro'; o.style.setProperty('--c', mine[1]);
    o.innerHTML = `<div><small>Em thuộc</small><b>${mine[0]}</b><span>Đội em ở ${mine[2]}. Mỗi câu đúng kéo dây về phía đội em, cứ làm liên tục không cần chờ.</span></div>`;
    host.appendChild(o); setTimeout(() => o.classList.add('out'), 2600); setTimeout(() => o.remove(), 3200);
    C.tone([523, 659, 784], 0.1, 'triangle', 0.07);
  }
  // thanh dây 2D trên sân 3D: dễ đọc ai đang thắng thế dù máy yếu
  function tugHud() {
    const h = $('#tgHud'); if (!h || !S) return; const ros = S.roster || [], P = S.pulls || [0, 0], n = (k) => ros.filter((p) => p.team === k).length, r = S.rope || 0;
    const k = `${r}|${P}|${n(0)}|${n(1)}|${S.me.pulls}`; if (h.dataset.k === k) return; h.dataset.k = k;
    const pos = 50 + r * 50, lead = r > 0.02 ? 0 : r < -0.02 ? 1 : null;
    h.innerHTML = `<div class="tg-t b ${lead === 1 ? 'lead' : ''}"><b>Đội Xanh</b><span>${n(1)} bạn · ${P[1]} lượt kéo</span></div>
      <div class="tg-meter"><i class="gl"></i><i class="gr"></i><i class="mid"></i><em style="left:${pos}%"></em><div class="tg-fill" style="left:${Math.min(50, pos)}%;width:${Math.abs(pos - 50)}%;background:${r > 0 ? '#ff3b30' : '#0a84ff'}"></div></div>
      <div class="tg-t r ${lead === 0 ? 'lead' : ''}"><b>Đội Đỏ</b><span>${n(0)} bạn · ${P[0]} lượt kéo</span></div>
      <div class="tg-me">Em đã kéo <b>${S.me.pulls || 0}</b> lần</div>`;
    const mini = $('#tgMini'); if (mini) { const mt = ros.filter((p) => p.team === S.me.team).sort((a, b) => b.pulls - a.pulls), rk = mt.findIndex((p) => p.pid === S.me.pid) + 1, top = (k) => ros.filter((p) => p.team === k).sort((a, b) => b.pulls - a.pulls)[0];
      mini.innerHTML = `<div class="r"><span>Em</span><b>hạng ${rk || '–'}/${mt.length} đội</b></div>${[1, 0].map((k) => { const t = top(k); return t && t.pulls ? `<div class="r" style="--c:${k ? '#0a84ff' : '#ff3b30'}"><span>${esc(t.pid === S.me.pid ? 'Em' : t.name.split(' ').pop())}</span><b>${t.pulls} lượt</b></div>` : ''; }).join('')}`; }
  }
  // hiệu ứng ACCESS GRANTED / DENIED phủ lên màn chơi
  function accessFx(ok) {
    const host = document.querySelector('.ar-self'); if (!host) return;
    const o = document.createElement('div'); o.className = 'hk-access ' + (ok ? 'ok' : 'no'); o.innerHTML = `<div><small>&gt; ${ok ? 'decrypt --force … 100%' : 'auth --pin … FAIL'}</small><b>ACCESS ${ok ? 'GRANTED' : 'DENIED'}</b></div>`;
    host.appendChild(o); setTimeout(() => o.remove(), 1500);
  }
  // nhật ký dòng lệnh bên phải (chữ hiện dần)
  function mtEnd(m) {
    const fa = m.firstN ? Math.round((m.firstOk / m.firstN) * 100) : 0, ms = Math.round((m.mast / (m.total || 1)) * 100);
    return `<span class="hk-endst mt-endst">${m.peak ? '🚩 Đã chinh phục đỉnh!' : `⛺ Dừng ở trạm ${m.cp || 0}/4`} · Tinh thông <b>${ms}%</b> (${m.mast}/${m.total} câu)<br>🎯 Đúng ngay lần đầu ${fa}% · 🔁 Làm lại ${m.retryN || 0} câu · ❌ Sai ${m.wrongN || 0} lần · 🎮 Mini game ${m.games || 0}</span><br>`;
  }
  function hkEnd(m) {
    const acc = m.answered ? Math.round((m.correct / m.answered) * 100) : 0;
    const badge = m.hacks >= 3 ? '🕶️ Hacker bậc thầy' : m.rank === 1 ? '👑 Vua Crypto' : !m.fixes ? '🧱 Bức tường thép (chưa bị hack lần nào)' : acc >= 80 ? '🎯 Xạ thủ kiến thức' : '💪 Chiến binh bền bỉ';
    return `<span class="hk-endst">🎯 Chính xác ${acc}% · 💻 Giải mã thành công ${m.hacks || 0}/${(m.hacks || 0) + (m.hackFail || 0)} · 🛠️ Khôi phục hệ thống ${m.fixes || 0} lần<br>Thành tích: <b>${badge}</b></span><br>`;
  }
  function hkLog(txt) { SP.log = [...(SP.log || []), { txt, at: Date.now() }].slice(-7); }
  // bị hack: che màn chơi bằng một nhiệm vụ sửa máy (như Crypto Hack)
  function hackedView(txt) {
    const host = document.querySelector('.ar-self'); if (!host) return C.toast(txt, 4500);
    const o = document.createElement('div'); o.className = 'hk-rec ar-rec'; o.innerHTML = `<div class="hk-alert"><i>⚠️</i><div><b>MÁY EM BỊ HACK!</b><span>${esc(txt.replace(/^⚠️\s*/, ''))} – khôi phục hệ thống để chơi tiếp</span></div></div><div class="hk-task"></div>`;
    o.querySelector('.hk-task').remove(); host.appendChild(o); setTimeout(() => o.remove(), 2200);
  }
  async function send() {
    if (sending || !S || !qSt || qSt.sent) return;
    sending = true; qSt.locked = true;
    const r = await C.api.arenaAnswer({ code: sess.code, pid: sess.pid, qi: S.qi, ans: qSt.ans });
    sending = false;
    if (r.ok) { qSt.sent = true; qSt.at = performance.now(); sentView(); C.tone([880, 1175], 0.08, 'triangle', 0.06, 0.08); }
    else { qSt.locked = false; C.toast(r.msg || 'Chưa gửi được đáp án, thử lại nhé.'); }
  }
  function sentView() { const s = $('#arSend'); if (s) s.innerHTML = '<div class="sent" style="flex:1">✅ Đã chốt đáp án! Chờ các bạn khác…</div>'; document.querySelectorAll('#arQ button').forEach((b) => (b.disabled = true)); }

  // ---------- mỗi khung hình ----------
  function update(dt) {
    for (const o of others.values()) C.animate(o.av, dt);
    if (!active) return; SV.update(dt);
    pollT += dt;
    const fast = S && (S.phase === 'question' || S.phase === 'reveal' || S.phase === 'play');
    if (pollT > (S && S.phase === 'play' && F2.is(S.mode) ? F2.hz(S.mode) : fast ? 0.5 : 0.9)) { pollT = 0; poll(); }
    if (!S || S.paused) return;
    const now = performance.now(); if (FL.is(S.mode)) return FL.tick(now, tLocal.end);
    if (S.phase === 'play') { const e = $('#arEnd'); if (e) { const sLeft = Math.max(0, Math.ceil((tLocal.end - now) / 1000)); e.textContent = `${Math.floor(sLeft / 60)}:${String(sLeft % 60).padStart(2, '0')}`; } }
    if (S.phase === 'question') {
      if (now < tLocal.start) { const c = $('#arCnt'); const n = Math.ceil((tLocal.start - now) / 1000); if (SV.is(S.mode)) { if (n <= 3) fx.count(n, `Câu ${S.qi + 1}/${S.total}`); } else if (c && c.textContent !== String(n)) { c.textContent = n; C.tone([n > 1 ? 660 : 990], 0.08, 'square', 0, 0.06); } }
      else {
        if (lastPhase.startsWith('count')) { lastPhase = 'q' + S.qi; if (SV.is(S.mode)) { fx.count(0); SV.apply(S, false); } render(); }
        const left = Math.max(0, tLocal.dead - now - 800), tot = S.time * 1000;
        const ck = $('#arClock'); if (ck) ck.textContent = Math.ceil(left / 1000);
        const tb = $('#arT'); if (tb) tb.style.width = Math.max(0, (left / tot) * 100) + '%';
      }
    }
  }
  return {
    openJoin, joinCode, resume, update,
    quiet: () => (!active || !S ? '' : S.mute || S.quiet ? 'all' : S.opt && S.opt.music === false ? 'music' : ''), covers: () => active && (SV.on() || (S && FL.is(S.mode) && S.phase !== 'lobby') || !!document.querySelector('#arenaUI .tug3d')), stage: () => SV.info() || F2.info() || (T3 ? T3.info() : null), active: () => active, left: (code) => leftCode === String(code), // em vừa tự rời phòng này: không mời lại ngay
    blocking: () => active && S && (S.phase === 'question' || S.phase === 'reveal' || S.phase === 'play'),
    escape() {},
    lookChanged() { if (active && sess) C.api.arenaJoin({ code: sess.code, name: C.me.name, class: C.me.class, look: lookNow() }); },
  };
}
