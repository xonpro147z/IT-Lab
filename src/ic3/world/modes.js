// ⚔️ Đấu trường mở rộng: sảnh chọn chế độ, PHÒNG ĐẤU TỰ TẠO giữa các bạn (không cần thầy cô) và các trò LUYỆN MỘT MÌNH.
// Phòng tự tạo: máy bạn chủ phòng giữ luật chơi, phát trạng thái phòng qua kênh "gặp bạn bè" của Đảo (LAN máy thầy/ngang hàng/Internet);
// các bạn khác gửi đáp án bằng sự kiện. Chế độ: ⚡ Đấu nhanh · 🪢 Kéo co 2 đội · ⭐ Đua ngôi sao.
// Luyện một mình: 🧟 Chặn Zombie · 🚂 Đoàn tàu tri thức · 🖼️ Phòng tranh 3D.
import * as THREE from 'three';
import { createTug3D } from './tug3d.js';
import { createHackPlay, PW_WORDS } from './hack.js';
import { buildSources, openTopicPicker } from './topicpick.js';

const $ = (s, r = document) => r.querySelector(s);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// ---------- ngân hàng câu hỏi dạng chọn đáp án (dùng cho mọi chế độ mới) ----------
export function poolFrom(list) {
  const out = [];
  for (const q of list || []) {
    if (q.img || q.media) continue;
    if (q.t === 'one' && Array.isArray(q.o) && q.o.length >= 2) out.push({ q: q.q, o: q.o.slice(0, 4), a: q.a < 4 ? q.a : 0 });
    if (q.t === 'yesno' && Array.isArray(q.s)) q.s.forEach((s, i) => out.push({ q: 'Đúng hay sai? ' + s, o: ['Đúng', 'Sai'], a: q.a[i] ? 0 : 1 }));
  }
  return out.filter((q) => q.a < q.o.length);
}
export const MODES = {
  quick: { ic: '⚡', name: 'Đấu nhanh', d: 'Cùng một câu hỏi – ai đúng và nhanh hơn được nhiều điểm hơn. 2–8 bạn.', cap: 8, qs: 10, t: 15 },
  tug: { ic: '🪢', name: 'Kéo co 2 đội', d: 'Chia đội Xanh – Đỏ. Mỗi câu đúng kéo dây về phía đội mình, kéo qua vạch đích là thắng. 2–8 bạn.', cap: 8, qs: 14, t: 15 },
  hack: { ic: '💻', name: 'Hacker', d: 'Như Crypto Hack: tự trả lời theo tốc độ riêng, đúng thì mở ổ dữ liệu được ₿, nhân ₿ hoặc lượt HACK đoán mật khẩu để lấy ₿ của bạn. 2–8 bạn, 5 phút.', cap: 8, dur: 300 },
  star: { ic: '⭐', name: 'Đua ngôi sao', d: 'Solo 1 đấu 1: ai trả lời ĐÚNG trước giành ngôi sao trong ba lô. Nhiều sao hơn thắng!', cap: 2, qs: 12, t: 15, stars: 6 },
};
const TEAM = [{ n: 'Đội Xanh', c: '#0a84ff', e: '🔵' }, { n: 'Đội Đỏ', c: '#ff3b30', e: '🔴' }];
const OPT_C = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'];
const OPT_S = ['▲', '◆', '●', '■'];

export function createModes(C) {
  const { esc, toast, modal, social } = C;
  let host = null;      // phòng em đang làm chủ (đầy đủ đáp án)
  let joined = null;    // { hid, code } phòng của bạn khác mà em tham gia
  let lastRm = null, ui = null, uiKey = '', xpDone = '', myAns = null, joinAt = 0;
  const myId = () => (C.getMe() || {}).id;
  const meName = () => (C.getMe() || {}).name || 'Em';

  // ---------- nguồn câu hỏi ----------
  let teacherSets = [];
  async function loadSets() { try { const r = C.api && C.api.sets ? await C.api.sets() : null; teacherSets = (r && r.sets) || []; } catch { teacherSets = []; } }
  const sources = () => buildSources(teacherSets, poolFrom, C.getMe());

  // ======================= SẢNH CHỌN CHẾ ĐỘ =======================
  async function openHub() {
    await loadSets();
    const rooms = social.rooms().filter((r) => r.rm && r.rm.ph === 'lb');
    const box = modal(`<div class="big">⚔️</div><h2>Đấu trường</h2>
      <div class="hub">
        <button class="hub-card teacher" data-h="teacher"><i>🏫</i><b>Phòng của thầy cô</b><small>Nhập mã 6 số thầy cô đưa – nhiều chế độ: Cổ điển, Đấu đội, Kéo co, Hacker, Quán cà phê…</small></button>
        <div class="hub-sec"><h3>👥 Đấu với bạn <small>– tự tạo phòng, không cần thầy cô</small></h3>
          <div class="hub-rooms">${rooms.length ? rooms.map((r) => `<button class="hub-room" data-j="${esc(r.id)}"><i>${MODES[r.rm.m] ? MODES[r.rm.m].ic : '⚔️'}</i><span><b>${esc(MODES[r.rm.m] ? MODES[r.rm.m].name : '')} · ${esc(r.rm.h)}</b><small>${esc(r.rm.t)} · ${r.rm.P.length}/${r.rm.cap} bạn</small></span><em>Vào ›</em></button>`).join('') : `<p class="muted" style="margin:4px 0">Chưa có phòng nào đang mở${social.via === 'off' ? ' (chưa kết nối được với các bạn – cần cùng mạng LAN hoặc Internet)' : ''}.</p>`}</div>
          <div class="hub-new">${Object.entries(MODES).map(([k, m]) => `<button data-new="${k}"><i>${m.ic}</i><b>Tạo phòng ${m.name}</b><small>${m.d}</small></button>`).join('')}</div></div>
        <div class="hub-sec"><h3>🎮 Luyện một mình</h3><div class="hub-new">
          <button data-solo="zombie"><i>🧟</i><b>Chặn Zombie</b><small>Zombie giơ bảng đáp án tiến vào hàng rào – bắn đúng zombie mang đáp án đúng!</small></button>
          <button data-solo="train"><i>🚂</i><b>Đoàn tàu tri thức</b><small>Kéo các toa vào đường ray sao cho nhãn trái của toa khớp đáp án của toa trước.</small></button>
          <button data-solo="gallery"><i>🖼️</i><b>Phòng tranh 3D</b><small>Dạo bước trong phòng triển lãm – mỗi bức tranh giấu một câu hỏi.</small></button></div></div>
      </div><div class="foot"><button class="btn ghost" data-x>Để sau</button></div>`, 'dlg wide');
    box.querySelector('[data-h="teacher"]').onclick = () => C.openTeacher();
    box.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => joinRoom(b.dataset.j)));
    box.querySelectorAll('[data-new]').forEach((b) => (b.onclick = () => newRoom(b.dataset.new)));
    box.querySelectorAll('[data-solo]').forEach((b) => (b.onclick = () => pickSource((src) => SOLO[b.dataset.solo](src), `${b.querySelector('i').textContent} ${b.querySelector('b').textContent}`)));
  }
  function pickSource(cb, title) {
    openTopicPicker({ modal, esc, sources: sources(), me: C.getMe(), title, onBack: openHub, onPick: (src) => { $('#ovModal').hidden = true; cb(src); } });
  }

  // ======================= PHÒNG TỰ TẠO (chủ phòng) =======================
  function newRoom(mode) {
    if (social.via === 'off') toast('📡 Chưa thấy kết nối với các bạn – phòng vẫn mở, các bạn cùng mạng LAN (hoặc Internet đã cài) sẽ thấy khi kết nối được.', 5000);
    pickSource((src) => {
      const M = MODES[mode], order = shuffle(src.pool.map((_, i) => i)).slice(0, M.qs);
      host = { code: String(1000 + Math.floor(Math.random() * 9000)), mode, src, order, title: src.name, ph: 'lb', k: -1, P: new Map(), ans: new Map(), qAt: 0, dl: 0, revAt: 0, rope: 0, stars: M.stars || 0, w: '' };
      host.P.set(myId(), { id: myId(), n: meName(), sc: 0, tm: 0, st: 0 });
      joined = null; showUI(); toast(`${M.ic} Đã mở phòng ${M.name} – mã ${host.code}. Các bạn vào Đấu trường để thấy phòng của em!`, 5000);
    }, `${MODES[mode].ic} Tạo phòng ${MODES[mode].name}`);
  }
  // 🤖 bạn ảo: chủ phòng thêm để chơi thử một mình – tự trả lời (đúng ~70%), Hacker thì tự kiếm ₿; chạy ngay trên máy chủ phòng
  const isBot = (id) => String(id).startsWith('bot:');
  function addBot() {
    if (!host || host.ph !== 'lb') return; const M = MODES[host.mode]; if (host.P.size >= M.cap) return toast('Phòng đã đủ người.');
    const k = [...host.P.keys()].filter(isBot).length + 1, id = 'bot:' + k;
    host.P.set(id, { id, n: `🤖 Bạn ảo ${k}`, sc: 0, tm: host.P.size % 2, st: 0, pw: PW_WORDS[Math.floor(Math.random() * PW_WORDS.length)], tried: {} });
    C.audio && C.audio.sfx('join');
  }
  function botTick(now) {
    for (const p of host.P.values()) {
      if (!isBot(p.id)) continue;
      if (host.ph === 'q' && now >= host.qAt && !host.ans.has(p.id)) { if (!p.at) p.at = host.qAt + 1500 + Math.random() * MODES[host.mode].t * 600; if (now >= p.at) { const a = q().a; hostAnswer(p.id, host.k, Math.random() < 0.7 ? a : (a + 1) % q().o.length); } }
      if (host.ph === 'play' && now >= (p.at || 0)) { p.sc += 10 + Math.floor(Math.random() * 30); p.at = now + 3000 + Math.random() * 3000; }
    }
  }
  function hostStart() {
    if (host.P.size < 2) return toast('👥 Cần ít nhất 2 bạn trong phòng mới bắt đầu được.');
    if (host.mode === 'tug') shuffle([...host.P.values()]).forEach((p, i) => (p.tm = i % 2));
    for (const p of host.P.values()) { p.sc = 0; p.st = 0; }
    host.rope = 0; host.stars = MODES[host.mode].stars || 0; host.k = -1; host.w = '';
    if (host.mode === 'hack') { for (const p of host.P.values()) { p.pw = isBot(p.id) ? p.pw : ''; p.tried = {}; p.at = 0; } host.ph = 'play'; host.g = Date.now(); host.endAt = host.g + MODES.hack.dur * 1000; return; }
    nextQ();
  }
  function nextQ() {
    const M = MODES[host.mode];
    if (host.k + 1 >= host.order.length || (host.mode === 'star' && host.stars <= 0) || (host.mode === 'tug' && Math.abs(host.rope) >= 1)) return endGame();
    host.k++; host.ph = 'q'; host.ans = new Map(); for (const p of host.P.values()) p.at = 0; host.qAt = Date.now() + (host.mode === 'tug' && host.k === 0 ? 9800 : 2500) /* câu đầu kéo co chờ màn giới thiệu 2 đội */; host.dl = host.qAt + M.t * 1000; host.win = null;
  }
  function q() { return host.src.pool[host.order[host.k]]; }
  function hostAnswer(id, k, i) {
    if (!host || host.ph !== 'q' || k !== host.k || host.ans.has(id) || Date.now() < host.qAt) return;
    const p = host.P.get(id); if (!p) return;
    const ok = +i === q().a, t = Date.now() - host.qAt; host.ans.set(id, { i: +i, ok, t });
    if (host.mode === 'quick' && ok) p.sc += 500 + Math.round(500 * Math.max(0, 1 - t / (MODES.quick.t * 1000)));
    if (host.mode === 'tug' && ok) p.sc += 100;
    if (host.mode === 'star' && ok && !host.win) { host.win = id; p.st++; p.sc += 100; host.stars--; reveal(); }
  }
  function reveal() {
    if (host.ph !== 'q') return;
    if (host.mode === 'tug') { // kéo dây: tỉ lệ đúng của đội Đỏ trừ đội Xanh
      const fr = [0, 1].map((tm) => { const ps = [...host.P.values()].filter((p) => p.tm === tm); return ps.length ? ps.filter((p) => (host.ans.get(p.id) || {}).ok).length / ps.length : 0; });
      host.rope = Math.max(-1, Math.min(1, host.rope + (fr[1] - fr[0]) * 0.34));
    }
    host.ph = 'rv'; host.revAt = Date.now();
  }
  function endGame() {
    host.ph = 'end'; const ps = [...host.P.values()];
    if (host.mode === 'tug') host.w = host.rope > 0.001 ? '1' : host.rope < -0.001 ? '0' : '';
    else { const best = ps.slice().sort((a, b) => (host.mode === 'star' ? b.st - a.st : 0) || b.sc - a.sc)[0]; const tie = ps.filter((p) => (host.mode === 'star' ? p.st === best.st : p.sc === best.sc)).length > 1; host.w = tie ? '' : best.id; }
  }
  function hostTick() {
    if (!host) return;
    const now = Date.now(); botTick(now);
    if (host.ph === 'play' && now > host.endAt) return endGame();
    if (host.ph === 'q') { const all = host.ans.size >= host.P.size; if (now > host.dl || all) reveal(); }
    else if (host.ph === 'rv' && now - host.revAt > 3200) nextQ();
  }
  // trạng thái phòng phát cho mọi người (gọn để vừa giới hạn Internet)
  function hostState() {
    if (!host) return undefined;
    if (host.mode === 'hack' && host.ph === 'play') return { c: host.code, m: 'hack', t: cut(host.title, 40), h: cut(meName(), 24), cap: MODES.hack.cap, ph: 'play', k: 0, N: 0, g: host.g, sid: host.src.id, e: Math.max(0, Math.ceil((host.endAt - Date.now()) / 1000)), P: [...host.P.values()].map((p) => [p.id, cut(p.n, 22), p.sc, 0, 0, p.pw ? 1 : 0]) };
    const M = MODES[host.mode], cur = host.k >= 0 && host.mode !== 'hack' ? q() : null, showQ = (host.ph === 'q' && Date.now() >= host.qAt) || host.ph === 'rv';
    return { c: host.code, m: host.mode, t: cut(host.title, 40), h: cut(meName(), 24), cap: M.cap, ph: host.ph, k: host.k, N: host.order.length,
      q: showQ && cur ? [cut(cur.q, 220), cur.o.map((o) => cut(o, 60))] : undefined, a: host.ph === 'rv' ? cur.a : undefined,
      e: host.ph === 'q' ? Math.max(0, Math.ceil((host.dl - Date.now()) / 1000)) : 0, s0: host.ph === 'q' ? Math.max(0, Math.ceil((host.qAt - Date.now()) / 1000)) : 0,
      P: [...host.P.values()].map((p) => [p.id, cut(p.n, 22), p.sc, p.tm, p.st, host.ans.has(p.id) ? (host.ph === 'rv' ? (host.ans.get(p.id).ok ? 2 : 1) : 3) : 0]),
      r: host.mode === 'tug' ? Math.round(host.rope * 100) / 100 : undefined, s: host.mode === 'star' ? host.stars : undefined, wn: host.ph === 'rv' && host.mode === 'star' ? host.win || '' : undefined, w: host.ph === 'end' ? host.w : undefined };
  }
  function closeRoom() { host = null; joined = null; hideUI(); }

  // ======================= PHÒNG CỦA BẠN (người tham gia) =======================
  function joinRoom(hid) {
    const o = social.get(hid); if (!o || !o.st || !o.st.rm) return toast('Phòng không còn mở.');
    const rm = o.st.rm; if (rm.P.length >= rm.cap) return toast('Phòng đã đủ người.');
    host = null; joined = { hid, code: rm.c }; joinAt = Date.now(); social.send(hid, 'rj', { c: rm.c, n: meName() });
    $('#ovModal').hidden = true; showUI(); toast(`${MODES[rm.m].ic} Đang vào phòng của ${rm.h}…`);
  }
  function leave() {
    if (joined) social.send(joined.hid, 'rl', { c: joined.code });
    if (host) for (const p of host.P.values()) if (p.id !== myId()) social.send(p.id, 'rk', { c: host.code });
    closeRoom();
  }
  function onEvent(ev) {
    const d = ev.data || {};
    if (ev.type === 'rj' && host && d.c === host.code) {
      if (!host.P.has(ev.from) && host.ph === 'lb' && host.P.size < MODES[host.mode].cap) { host.P.set(ev.from, { id: ev.from, n: cut(d.n || ev.n || 'Bạn', 30), sc: 0, tm: host.P.size % 2, st: 0 }); C.audio && C.audio.sfx('join'); toast(`👋 ${d.n || 'Một bạn'} đã vào phòng!`); }
      return true;
    }
    if (ev.type === 'rl' && host && d.c === host.code) { const p = host.P.get(ev.from); host.P.delete(ev.from); if (p) toast(`🚪 ${p.n} đã rời phòng.`); return true; }
    if (ev.type === 'ra' && host && d.c === host.code) { hostAnswer(ev.from, +d.k, +d.i); return true; }
    if (ev.type === 'rh' && host && d.c === host.code) { hostHack(ev.from, d); return true; }
    if (ev.type === 'rhx' && joined && d.c === joined.code) { if (HK) HK.onMsg(d); return true; }
    if (ev.type === 'rk' && joined && d.c === joined.code) { toast('🚪 Chủ phòng đã đóng phòng.'); closeRoom(); return true; }
    return false;
  }
  // ---------- 💻 Hacker: chủ phòng giữ ₿ & mật khẩu, xử lý mở ổ dữ liệu và hack ----------
  function hostHack(id, m) {
    const p = host && host.P.get(id); if (!p || host.ph !== 'play') return;
    const reply = (to, msg) => (to === myId() ? HK && HK.onMsg(msg) : isBot(to) ? null : social.send(to, 'rhx', { c: host.code, ...msg }));
    if (m.k === 'pw' && PW_WORDS.includes(m.w) && !p.pw) p.pw = m.w;
    if (m.k === 'op' && m.t === 'add') p.sc += Math.max(0, Math.min(100, Math.round(+m.v) || 0));
    if (m.k === 'op' && m.t === 'mul' && (+m.v === 2 || +m.v === 3)) p.sc = Math.max(p.sc + 10, p.sc * m.v); // ×₿ khi còn 0 ₿ vẫn được chút ít
    if (m.k === 'hk') {
      const T = host.P.get(m.p); if (!T || T === p) return reply(id, { t: 'o', o: null });
      if (!T.pw) T.pw = PW_WORDS[Math.floor(Math.random() * PW_WORDS.length)]; // bạn chưa chọn kịp thì máy chọn hộ
      const tried = p.tried[T.id] || [], fake = shuffle(PW_WORDS.filter((w) => w !== T.pw && !tried.includes(w))).slice(0, 2);
      reply(id, { t: 'o', p: T.id, nm: T.n, o: shuffle([T.pw, ...fake]) });
    }
    if (m.k === 'hg') {
      const T = host.P.get(m.p); if (!T || T === p) return reply(id, { t: 'r', ok: 0, w: m.w, nm: '?' });
      if (m.w === T.pw) { const n = Math.min(T.sc, Math.max(1, Math.round(T.sc * (0.2 + Math.random() * 0.15)))); T.sc -= n; p.sc += n; reply(id, { t: 'r', ok: 1, n, nm: T.n }); reply(T.id, { t: 'v', n, nm: p.n }); }
      else { (p.tried[T.id] = p.tried[T.id] || []).push(m.w); reply(id, { t: 'r', ok: 0, w: m.w, nm: T.n }); }
    }
  }
  let HK = null, hkGame = 0, hkKey = '';
  function hackSend(m) { if (host) hostHack(myId(), m); else if (joined) social.send(joined.hid, 'rh', { c: joined.code, ...m }); }
  function hackTick(rm) {
    if (!HK || hkGame !== rm.g) {
      if (HK) HK.dispose(); hkGame = rm.g; hkKey = '';
      const S = sources(), src = (host && host.src) || S.find((x) => x.id === rm.sid) || S.find((x) => x.id === 'all');
      const L = $('.md-layer', ui); L.innerHTML = '<div class="hk"></div>'; ui.dataset.ph = 'play'; ui.classList.add('hkmode');
      HK = createHackPlay(L.firstChild, { pool: src.pool, myId: myId(), name: meName(), look: lookOf, portrait: C.portrait, esc, send: hackSend, sfx: (n) => C.audio && C.audio.sfx(n), exit: () => { if (confirm('Rời phòng giữa trận?')) leave(); } });
      HK.start();
    }
    const k = JSON.stringify([rm.e, rm.P]); if (k !== hkKey) { hkKey = k; HK.tick(rm); }
  }
  function dropHack() { if (HK) { HK.dispose(); HK = null; hkGame = 0; } if (ui) ui.classList.remove('hkmode'); }
  function answer(i) {
    const rm = room(); if (!rm || rm.ph !== 'q' || !rm.q || myAns === rm.k) return;
    myAns = rm.k; C.audio && C.audio.sfx('pop');
    if (host) hostAnswer(myId(), rm.k, i); else social.send(joined.hid, 'ra', { c: joined.code, k: rm.k, i });
    uiKey = ''; myPick = i;
  }
  let myPick = -1;
  function room() { if (host) return hostState(); if (!joined) return null; const o = social.get(joined.hid); return o && o.st && o.st.rm && o.st.rm.c === joined.code ? o.st.rm : null; }

  // ======================= GIAO DIỆN PHÒNG =======================
  function showUI() {
    if (!ui) { ui = document.createElement('div'); ui.className = 'md-ov'; ui.innerHTML = '<div class="md-stage"></div><div class="md-layer"></div>'; document.body.appendChild(ui); }
    ui.hidden = false; uiKey = ''; C.lock(true);
  }
  function hideUI() { if (ui) ui.hidden = true; C.lock(false); myAns = null; drop3D(); dropHack(); }
  // ---------- sân kéo co 3D (giữ nguyên qua các lần vẽ lại giao diện) ----------
  let T3 = null;
  function drop3D() { if (T3) { T3.dispose(); T3 = null; } if (ui) ui.classList.remove('tug3', 'intro'); }
  function sync3D(rm) {
    if (rm.m !== 'tug' || rm.ph === 'lb') return drop3D();
    if (!T3) {
      T3 = createTug3D($('.md-stage', ui)); ui.classList.add('tug3');
      if (rm.k === 0 && rm.s0 > 4) { ui.classList.add('intro'); T3.intro((n) => C.audio && C.audio.sfx(n)).then(() => { if (ui) ui.classList.remove('intro'); if (T3) T3.lift(0.2); }); }
    }
    const mk = (tm) => rm.P.filter((p) => p[3] === tm).map((p) => ({ id: p[0], name: p[1], look: lookOf(p[0]) }));
    T3.setTeams(mk(0), mk(1)); T3.setRope(rm.r || 0); T3.lift(rm.ph === 'end' || ui.classList.contains('intro') ? 0 : 0.2);
    if (rm.ph === 'end') T3.end(rm.w === '' ? null : +rm.w);
  }
  const lookOf = (id) => { if (id === myId()) return C.look(); if (isBot(id)) { const k = +String(id).slice(4); return { skin: ['#ffe0c2', '#f6c9a0', '#e8b07f', '#c98d5c', '#9a6440'][k % 5], topColor: ['#ff9500', '#34c759', '#af52de', '#0a84ff', '#ff2d55'][k % 5], hairColor: ['#1b1b1f', '#5b3a1e', '#8d5524'][k % 3] }; } return (social.get(id) || {}).L || {}; };
  function update(dt) {
    hostTick();
    if (!ui || ui.hidden || (!host && !joined)) return;
    const rm = room();
    if (joined && !rm) { if (Date.now() - joinAt > 8000) { toast('📡 Mất kết nối với phòng.'); closeRoom(); } return; }
    if (joined && rm.ph !== 'lb' && !rm.P.some((p) => p[0] === myId())) { if (Date.now() - joinAt > 6000) { toast('Phòng đã bắt đầu hoặc đầy – em chưa vào được.'); closeRoom(); } return; }
    if (rm.m === 'hack' && rm.ph === 'play') { uiKey = ''; return hackTick(rm); }
    dropHack();
    if (rm.k !== lastRm) { lastRm = rm.k; myAns = null; myPick = -1; }
    const key = JSON.stringify([rm.ph, rm.k, rm.e, rm.s0, rm.P, rm.r, rm.s, rm.a, rm.wn, rm.w, myAns]);
    if (key === uiKey) return; uiKey = key;
    render(rm);
    if (rm.ph === 'end' && xpDone !== rm.c + ':' + rm.N + ':' + (rm.P.map((p) => p[2]).join())) { xpDone = rm.c + ':' + rm.N + ':' + (rm.P.map((p) => p[2]).join()); const won = winnerIsMe(rm); C.addXP(won ? 40 : 15); if (won) C.onWin && C.onWin(MODES[rm.m].name + ' – phòng của ' + rm.h, rm.P.length); }
  }
  function winnerIsMe(rm) { const me = rm.P.find((p) => p[0] === myId()); if (!me) return false; return rm.m === 'tug' ? rm.w !== '' && +rm.w === me[3] : rm.w === myId(); }
  function render(rm) {
    const M = MODES[rm.m], me = rm.P.find((p) => p[0] === myId()), isHost = !!host;
    const top = `<div class="md-top ${rm.m}"><button class="md-btn" id="mdExit">← Rời phòng</button><b class="md-title">${M.ic} ${esc(M.name)} <small>· ${esc(rm.t)} · mã ${rm.c}</small></b>
      ${rm.ph !== 'lb' && rm.ph !== 'end' ? `<span class="md-clock">⏰ ${rm.ph === 'q' ? (rm.s0 ? 'Chuẩn bị ' + rm.s0 : rm.e + 's') : '…'}</span><span class="md-n">Câu ${rm.k + 1}/${rm.N}</span>` : ''}</div>`;
    let body = '';
    if (rm.ph === 'lb') {
      body = `<div class="md-lobby"><h2>${M.ic} Phòng ${esc(M.name)}</h2><p class="muted">${esc(M.d)}</p><p>Mã phòng <b class="md-code">${rm.c}</b> · ${rm.P.length}/${rm.cap} bạn</p>
        <div class="md-ppl">${rm.P.map((p) => `<div class="md-pp ${rm.m === 'tug' ? 't' + p[3] : ''}">${C.portrait(lookOf(p[0]), 64)}<b>${esc(p[1])}</b>${p[0] === (host ? myId() : joined.hid) ? '<small>👑 Chủ phòng</small>' : ''}</div>`).join('')}</div>
        ${isHost ? `<div class="md-hb"><button class="btn ghost" id="mdBot" ${rm.P.length >= rm.cap ? 'disabled' : ''} title="Bạn ảo tự trả lời – để chơi thử khi chỉ có một mình">🤖 Thêm bạn ảo</button><button class="btn red big-btn" id="mdStart" ${rm.P.length < 2 ? 'disabled' : ''}>Bắt đầu ▶</button></div><p class="muted">${rm.P.length < 2 ? 'Chờ bạn vào phòng… (bạn bè vào Đấu trường → “Đấu với bạn” sẽ thấy phòng này)' : 'Đủ người rồi, bấm Bắt đầu!'}</p>` : '<p class="muted">⏳ Chờ chủ phòng bắt đầu…</p>'}</div>`;
    } else if (rm.ph === 'end') {
      const rank = rm.P.slice().sort((a, b) => (rm.m === 'star' ? b[4] - a[4] : 0) || b[2] - a[2]);
      const title = rm.m === 'tug' ? (rm.w === '' ? '🤝 Hoà!' : `${TEAM[+rm.w].e} ${TEAM[+rm.w].n} thắng!`) : rm.w ? `🏆 ${esc((rm.P.find((p) => p[0] === rm.w) || [])[1] || '')} thắng!` : '🤝 Hoà!';
      body = `<div class="md-end"><h2>${title}</h2><p>${winnerIsMe(rm) ? '🎉 Em đã chiến thắng! +40 XP' : 'Cố lên lần sau nhé! +15 XP'}</p>
        <ol>${rank.map((p, i) => `<li class="${p[0] === myId() ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1}</span>${C.portrait(lookOf(p[0]), 36)}<b>${esc(p[1])}</b>${rm.m === 'tug' ? `<em style="color:${TEAM[p[3]].c}">${TEAM[p[3]].n}</em>` : ''}<i>${rm.m === 'star' ? p[4] + ' ⭐' : p[2] + (rm.m === 'hack' ? ' ₿' : ' điểm')}</i></li>`).join('')}</ol>
        ${isHost ? '<button class="btn red" id="mdAgain">Chơi lại 🔁</button>' : '<p class="muted">Chờ chủ phòng mở ván mới, hoặc rời phòng.</p>'}</div>`;
    } else {
      const qv = rm.q ? `<div class="md-q">${esc(rm.q[0])}</div><div class="md-opts n${rm.q[1].length}">${rm.q[1].map((o, i) => { const cls = rm.ph === 'rv' ? (i === rm.a ? 'ok' : myPick === i ? 'no' : 'dim') : myAns !== null ? (myPick === i ? 'pick' : 'dim') : '';
        return `<button data-o="${i}" class="${cls}" style="--c:${OPT_C[i]}" ${rm.ph !== 'q' || myAns !== null ? 'disabled' : ''}><i>${OPT_S[i]}</i>${esc(o)}</button>`; }).join('')}</div>` : `<div class="md-ready"><b>${rm.s0 || ''}</b><span>Chuẩn bị câu ${rm.k + 1}…</span></div>`;
      const fb = rm.ph === 'rv' && me ? `<div class="md-fb ${me[5] === 2 ? 'ok' : 'no'}">${me[5] === 2 ? (rm.m === 'star' && rm.wn === myId() ? '⭐ Em giành được ngôi sao!' : '🎉 Chính xác!') : me[5] === 1 ? '😢 Chưa đúng' : '⏰ Hết giờ'}${rm.m === 'star' && rm.wn && rm.wn !== myId() ? ` · ${esc((rm.P.find((p) => p[0] === rm.wn) || [])[1] || '')} giành sao` : ''}</div>` : myAns !== null ? '<div class="md-fb wait">✓ Đã chốt – chờ các bạn…</div>' : '';
      if (rm.m === 'tug') {
        const T = [0, 1].map((i) => rm.P.filter((p) => p[3] === i)), sc = T.map((t) => t.reduce((s, p) => s + p[2], 0));
        const ok = T.map((t) => t.filter((p) => p[5] === 2).length), pct = Math.round(50 + (rm.r || 0) * 50);
        body = `<div class="md-tug"><div class="md-tsc"><span class="b"><i>🔵</i><span><small>ĐỘI XANH · ${T[0].length} bạn</small><b>${sc[0]}</b></span>${rm.ph === 'rv' ? `<em>+${ok[0]} đúng</em>` : ''}</span>
            <div class="md-meter"><i style="width:${100 - pct}%"></i><b style="left:${100 - pct}%">🎀</b></div>
            <span class="r">${rm.ph === 'rv' ? `<em>+${ok[1]} đúng</em>` : ''}<span><small>ĐỘI ĐỎ · ${T[1].length} bạn</small><b>${sc[1]}</b></span><i>🔴</i></span></div>
          <div class="md-panel" style="--tc:${me ? TEAM[me[3]].c : '#888'}"><div class="md-mine">Em ở <b>${me ? TEAM[me[3]].e + ' ' + TEAM[me[3]].n : ''}</b> – trả lời đúng để kéo dây về phía đội mình!</div>${qv}${fb}</div></div>`;
      } else if (rm.m === 'star') {
        const [a, b] = [rm.P.find((p) => p[0] === myId()) || rm.P[0], rm.P.find((p) => p[0] !== myId()) || rm.P[1]];
        body = `<div class="md-star"><div class="md-pl l">${C.portrait(lookOf(a[0]), 80)}<b>${esc(a[1])}</b><span>${'⭐'.repeat(a[4]) || '–'}</span></div>
          <div class="md-mid2"><div class="md-pack">🎒<i>${'⭐'.repeat(rm.s || 0)}</i></div><p>còn <b>${rm.s}</b> sao</p>${qv}${fb}</div>
          <div class="md-pl r">${b ? C.portrait(lookOf(b[0]), 80) + `<b>${esc(b[1])}</b><span>${'⭐'.repeat(b[4]) || '–'}</span>` : ''}</div></div>`;
      } else {
        const rank = rm.P.slice().sort((x, y) => y[2] - x[2]);
        body = `<div class="md-quick"><div class="md-main">${qv}${fb}</div><ol class="md-rank">${rank.map((p, i) => `<li class="${p[0] === myId() ? 'me' : ''}"><span>${i + 1}</span>${C.portrait(lookOf(p[0]), 30)}<b>${esc(p[1])}</b>${p[5] === 3 ? '<small>✓</small>' : p[5] === 2 ? '<small>🎉</small>' : ''}<i>${p[2]}</i></li>`).join('')}</ol></div>`;
      }
    }
    ui.dataset.ph = rm.ph; $('.md-layer', ui).innerHTML = top + `<div class="md-body">${body}</div>`; sync3D(rm);
    $('#mdExit', ui).onclick = () => { if (rm.ph === 'lb' || rm.ph === 'end' || confirm('Rời phòng giữa trận?')) leave(); };
    const st = $('#mdStart', ui); if (st) st.onclick = hostStart;
    const bt = $('#mdBot', ui); if (bt) bt.onclick = addBot;
    const ag = $('#mdAgain', ui); if (ag) ag.onclick = () => { host.order = shuffle(host.src.pool.map((_, i) => i)).slice(0, MODES[host.mode].qs); host.ph = 'lb'; uiKey = ''; };
    ui.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => answer(+b.dataset.o)));
  }
  window.addEventListener('keydown', (e) => { if (!ui || ui.hidden || !(host || joined)) return; const k = '1234'.indexOf(e.key); if (k >= 0) answer(k); });

  // ======================= LUYỆN MỘT MÌNH =======================
  const SOLO = { zombie: (s) => zombie(s), train: (s) => train(s), gallery: (s) => gallery(s) };
  function soloShell(cls, title) {
    const o = document.createElement('div'); o.className = 'md-ov solo ' + cls; document.body.appendChild(o); C.lock(true);
    o.innerHTML = `<div class="md-top"><button class="md-btn" data-exit>← Thoát</button><b class="md-title">${title}</b><span class="md-stat"></span></div><div class="md-body"></div>`;
    const close = () => { o.remove(); C.lock(false); o._stop && o._stop(); };
    o.querySelector('[data-exit]').onclick = close; return { o, body: o.querySelector('.md-body'), stat: o.querySelector('.md-stat'), close };
  }
  function finish(sh, ok, total, xpEach) {
    const xp = Math.max(5, ok * xpEach); C.addXP(xp); C.audio && C.audio.sfx(ok >= total / 2 ? 'star' : 'pop');
    const d = document.createElement('div'); d.className = 'md-done'; d.innerHTML = `<div><div class="big">${ok >= total * 0.8 ? '🏆' : ok >= total / 2 ? '🎉' : '💪'}</div><h2>${ok}/${total} câu đúng</h2><p>+${xp} XP</p><button class="btn red">Xong</button></div>`;
    sh.o.appendChild(d); d.querySelector('button').onclick = sh.close;
  }

  // ---------- 🧟 Chặn Zombie: 4 làn A–D, zombie giơ bảng đáp án; bắn trúng zombie mang đáp án đúng ----------
  function zombie(src) {
    const sh = soloShell('zb', '🧟 Chặn Zombie'), list = shuffle(src.pool.filter((q) => q.o.length === 4)).slice(0, 10);
    if (list.length < 3) { sh.close(); return toast('Bộ câu hỏi này chưa đủ câu 4 đáp án cho Chặn Zombie.'); }
    sh.body.innerHTML = '<div class="zb-q"><small></small><b></b></div><canvas class="zb-cv"></canvas>';
    const cv = sh.body.querySelector('canvas'), g = cv.getContext('2d'), qEl = sh.body.querySelector('.zb-q b'), qN = sh.body.querySelector('.zb-q small');
    let qi = -1, zs = [], lane = 1, shots = [], hearts = 3, ok = 0, speed = 34, alive = true, t0 = performance.now(), flash = 0, msg = '', msgT = 0, fx = [];
    const L = ['A', 'B', 'C', 'D'];
    function wave() {
      qi++; if (qi >= list.length || hearts <= 0) { alive = false; return finish(sh, ok, list.length, 8); }
      const q = list[qi]; qEl.textContent = q.q; qN.textContent = `CÂU ${qi + 1}/${list.length}`;
      zs = q.o.map((o, i) => ({ lane: i, x: 0.6 + Math.random() * 0.08, txt: o, good: i === q.a, hp: 1, wob: Math.random() * 6 })); speed = 0.045 + qi * 0.005; // tỉ lệ bề ngang màn hình / giây
    }
    function shoot(l) { if (!alive) return; lane = l; shots.push({ lane: l, x: 0.12 }); C.audio && C.audio.sfx('whoosh'); }
    const onKey = (e) => { const i = 'abcd'.indexOf(e.key.toLowerCase()), j = '1234'.indexOf(e.key); if (i >= 0 || j >= 0) shoot(i >= 0 ? i : j); if (e.key === 'ArrowUp') lane = Math.max(0, lane - 1); if (e.key === 'ArrowDown') lane = Math.min(3, lane + 1); if (e.key === ' ') shoot(lane); };
    window.addEventListener('keydown', onKey);
    cv.onpointerdown = (e) => { const r = cv.getBoundingClientRect(); shoot(Math.max(0, Math.min(3, Math.floor(((e.clientY - r.top) / r.height) * 4)))); };
    let last = performance.now(), raf;
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const W = (cv.width = cv.clientWidth * devicePixelRatio), H = (cv.height = cv.clientHeight * devicePixelRatio), lh = H / 4, s = devicePixelRatio;
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#7cb342' : '#689f38'; g.fillRect(0, i * lh, W, lh); g.fillStyle = 'rgba(255,255,255,.18)'; g.font = `800 ${lh * 0.35}px system-ui`; g.fillText(L[i], W * 0.17, i * lh + lh * 0.62); }
      g.fillStyle = '#8d6e63'; for (let y = 0; y < H; y += 26 * s) { g.fillRect(W * 0.12, y, 12 * s, 22 * s); } // hàng rào
      g.font = `${lh * 0.55}px system-ui, "Apple Color Emoji"`; g.textBaseline = 'middle'; g.fillText('🧒', W * 0.02, lane * lh + lh / 2); g.font = `${lh * 0.35}px system-ui, "Apple Color Emoji"`; g.fillText('🔫', W * 0.065, lane * lh + lh * 0.55);
      if (alive) {
        for (const z of zs) { if (z.hp <= 0) continue; z.x -= speed * dt; z.wob += dt * 6;
          if (z.x < 0.15) { z.hp = 0; if (z.good) { hearts--; flash = 0.6; msg = '💔 Zombie mang đáp án đúng đã vượt rào!'; msgT = 2; zs.forEach((k) => (k.hp = 0)); setTimeout(wave, 900); } } }
        for (const b of shots) { b.x += dt * 1.6; const z = zs.find((k) => k.hp > 0 && k.lane === b.lane && Math.abs(k.x - b.x) < 0.04); if (z) { b.dead = true; z.hp = 0; fx.push({ x: z.x, lane: z.lane, t: 0, good: z.good });
            if (z.good) { ok++; msg = '🎯 Chính xác! +1 ⭐'; msgT = 1.6; C.audio && C.audio.sfx('star'); zs.forEach((k) => (k.hp = 0)); setTimeout(wave, 700); } else { msg = '❌ Sai rồi – zombie này giơ đáp án sai'; msgT = 1.6; C.audio && C.audio.sfx('pop'); } } if (b.x > 1.1) b.dead = true; }
        shots = shots.filter((b) => !b.dead);
      }
      for (const z of zs) { if (z.hp <= 0) continue; const x = z.x * W, y = z.lane * lh + lh / 2 + Math.sin(z.wob) * 3 * s;
        g.font = `${lh * 0.62}px system-ui, "Apple Color Emoji"`; g.fillText('🧟', x, y);
        const bw = Math.min(W * 0.3, 40 * s + g.measureText(z.txt).width), bx = x + lh * 0.55; g.font = `700 ${Math.min(lh * 0.2, 22 * s)}px system-ui`; const tw = g.measureText(z.txt).width + 70 * s;
        g.fillStyle = '#f5e6c4'; g.strokeStyle = '#8d6e63'; g.lineWidth = 3 * s; g.beginPath(); g.roundRect(bx, y - lh * 0.28, Math.min(tw, W * 0.42), lh * 0.56, 10 * s); g.fill(); g.stroke();
        g.fillStyle = '#5d4037'; g.beginPath(); g.arc(bx + 24 * s, y, 16 * s, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `800 ${16 * s}px system-ui`; g.textAlign = 'center'; g.fillText(L[z.lane], bx + 24 * s, y + 1); g.textAlign = 'left';
        g.fillStyle = '#3e2723'; g.font = `700 ${Math.min(lh * 0.2, 22 * s)}px system-ui`; g.fillText(cut(z.txt, 34), bx + 48 * s, y + 1); }
      g.fillStyle = '#4fc3f7'; for (const b of shots) { g.beginPath(); g.arc(b.x * W, b.lane * lh + lh / 2, 7 * s, 0, 7); g.fill(); }
      for (const f of fx) { f.t += dt; g.globalAlpha = Math.max(0, 1 - f.t * 1.5); g.font = `${lh * 0.5}px system-ui, "Apple Color Emoji"`; g.fillText(f.good ? '💥' : '💨', f.x * W, f.lane * lh + lh / 2 - f.t * 40 * s); g.globalAlpha = 1; } fx = fx.filter((f) => f.t < 0.7);
      if (flash > 0) { flash -= dt; g.fillStyle = `rgba(255,0,0,${flash * 0.4})`; g.fillRect(0, 0, W, H); }
      if (msgT > 0) { msgT -= dt; g.font = `800 ${24 * s}px system-ui`; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(W / 2 - 300 * s, 14 * s, 600 * s, 44 * s); g.fillStyle = '#fff'; g.fillText(msg, W / 2, 37 * s); g.textAlign = 'left'; }
      sh.stat.innerHTML = `${'❤️'.repeat(Math.max(0, hearts))}${'🖤'.repeat(3 - Math.max(0, hearts))} · ⭐ ${ok}`;
      if (alive && hearts <= 0) { alive = false; setTimeout(() => finish(sh, ok, list.length, 8), 600); }
    }
    raf = requestAnimationFrame(frame); wave();
    sh.o._stop = () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); };
  }

  // ---------- 🚂 Đoàn tàu tri thức: nhãn trái của toa = đáp án câu hỏi trên toa trước ----------
  function train(src) {
    const sh = soloShell('tr', '🚂 Đoàn tàu tri thức'), N = 5, qs = shuffle(src.pool.filter((q) => q.o.length >= 3)).slice(0, N);
    if (qs.length < N) { sh.close(); return toast('Bộ câu hỏi này chưa đủ câu cho Đoàn tàu.'); }
    // toa i (1..N): nhãn trái = đáp án câu i-1 (trên đầu máy / toa trước), bên phải = câu i (toa cuối: cờ đích)
    const cars = qs.map((q, i) => ({ id: i, left: qs[i].o[qs[i].a], right: i + 1 < N ? qs[i + 1].q : '🏁 Về đích!' }));
    const decoy = { id: 'x', left: qs[0].o[(qs[0].a + 1) % qs[0].o.length], right: 'Toa lạc đường 🙈' };
    const slots = Array(N).fill(null); let tray = shuffle([...cars, decoy]), checked = false;
    sh.body.innerHTML = `<div class="tr-tip">🚂 Kéo <b>toa</b> từ kho thả vào đường ray sao cho <b>nhãn trái</b> của toa khớp <b>đáp án</b> câu hỏi trên toa trước. Có 1 toa lạc đường!</div>
      <div class="tr-rail"><div class="tr-loco"><span class="tr-smoke">💨</span><b>🚂</b><p>${esc(qs[0].q)}</p></div><div class="tr-slots"></div></div>
      <div class="tr-ctl"><button class="btn ghost" id="trReset">🔀 Làm lại</button><button class="btn red" id="trCheck">✅ Kiểm tra</button></div><div class="tr-tray"></div>`;
    const card = (c) => `<div class="tr-car" data-c="${c.id}"><span class="tl">${esc(c.left)}</span><span class="tq">${esc(c.right)}</span><i class="w1"></i><i class="w2"></i></div>`;
    function draw() {
      sh.body.querySelector('.tr-slots').innerHTML = slots.map((c, i) => `<div class="tr-slot ${checked ? (c && c.id === i ? 'ok' : 'no') : ''}" data-s="${i}">${c ? card(c) : `<b>${i + 1}</b>`}</div>`).join('');
      sh.body.querySelector('.tr-tray').innerHTML = tray.map(card).join('') || '<span class="muted">Kho trống – bấm Kiểm tra!</span>';
      sh.stat.textContent = `${slots.filter(Boolean).length}/${N} toa`;
      sh.body.querySelectorAll('.tr-car').forEach((el) => (el.onpointerdown = drag));
    }
    const find = (id) => [...cars, decoy].find((c) => String(c.id) === id);
    function drag(e) {
      e.preventDefault(); const el = e.currentTarget, c = find(el.dataset.c), r = el.getBoundingClientRect(), gh = el.cloneNode(true); checked = false;
      gh.classList.add('ghost'); Object.assign(gh.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', zIndex: 99, pointerEvents: 'none' }); document.body.appendChild(gh); el.style.opacity = 0.3;
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (ev) => { gh.style.left = ev.clientX - ox + 'px'; gh.style.top = ev.clientY - oy + 'px'; };
      const up = (ev) => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); gh.remove();
        const t = document.elementFromPoint(ev.clientX, ev.clientY), sl = t && t.closest('.tr-slot'), toTray = t && t.closest('.tr-tray');
        const from = slots.indexOf(c);
        if (sl) { const i = +sl.dataset.s, prev = slots[i]; if (from >= 0) slots[from] = prev; else { tray = tray.filter((x) => x !== c); if (prev) tray.push(prev); } slots[i] = c; C.audio && C.audio.sfx('pop'); }
        else if (toTray && from >= 0) { slots[from] = null; tray.push(c); }
        draw(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    sh.body.querySelector('#trReset').onclick = () => { for (let i = 0; i < N; i++) if (slots[i]) { tray.push(slots[i]); slots[i] = null; } tray = shuffle(tray); checked = false; draw(); };
    sh.body.querySelector('#trCheck').onclick = () => { if (slots.some((s) => !s)) return toast('🚃 Hãy xếp đủ ' + N + ' toa lên đường ray.'); checked = true; draw(); const ok = slots.filter((c, i) => c.id === i).length;
      if (ok === N) { sh.body.querySelector('.tr-rail').classList.add('go'); C.audio && C.audio.sfx('star'); setTimeout(() => finish(sh, ok, N, 10), 1800); } else toast(`🔍 ${ok}/${N} toa đúng chỗ – sửa các toa đỏ rồi kiểm tra lại!`); };
    draw();
  }

  // ---------- 🖼️ Phòng tranh 3D: dạo hành lang, mỗi bức tranh là một câu hỏi ----------
  function gallery(src) {
    const sh = soloShell('gl', '🖼️ Phòng tranh 3D'), qs = shuffle(src.pool).slice(0, 8);
    sh.body.innerHTML = '<canvas class="gl-cv"></canvas><canvas class="gl-map" width="160" height="200"></canvas><div class="gl-hint">⬆️⬇️⬅️➡️ / W A S D để đi · kéo chuột để nhìn · tới gần bức tranh bấm <b>E</b> hoặc chạm vào tranh</div><div class="gl-pad"><button data-k="f">⬆️</button><button data-k="auto">🚶 Tự đi</button><button data-k="b">⬇️</button></div><div class="gl-ask" hidden></div>';
    const cv = sh.body.querySelector('.gl-cv'), rr = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); rr.setPixelRatio(Math.min(devicePixelRatio, 1.5)); rr.outputColorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#e9e4da'); sc.fog = new THREE.Fog('#e9e4da', 18, 60);
    sc.add(new THREE.HemisphereLight('#ffffff', '#b8ab96', 1.6)); const dl = new THREE.DirectionalLight('#fff6e6', 1.2); dl.position.set(3, 8, 4); sc.add(dl);
    const LEN = 6 * Math.ceil(qs.length / 2) + 10, Wd = 7;
    const mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wd, LEN), mat('#efece6')); floor.rotation.x = -Math.PI / 2; floor.position.z = -LEN / 2 + 3; sc.add(floor);
    const grid = new THREE.GridHelper(LEN, LEN / 1.5, '#d8d2c6', '#d8d2c6'); grid.scale.x = Wd / LEN; grid.position.set(0, 0.01, -LEN / 2 + 3); sc.add(grid);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, LEN), mat(s < 0 ? '#efe7d6' : '#dfe8d6')); w.position.set(s * Wd / 2, 2, -LEN / 2 + 3); sc.add(w); const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, LEN), mat('#555049')); b.position.set(s * (Wd / 2 - 0.05), 0.1, -LEN / 2 + 3); sc.add(b); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(Wd, LEN), mat('#f7f5f0')); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4, -LEN / 2 + 3); sc.add(ceil);
    for (const z of [-LEN + 3, 3]) { const w = new THREE.Mesh(new THREE.BoxGeometry(Wd, 4, 0.2), mat('#e3dccb')); w.position.set(0, 2, z); sc.add(w); }
    // tranh phong cảnh vẽ bằng canvas (núi, biển, rừng, hoàng hôn…)
    function paint(k) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 340; const g = c.getContext('2d'), R = (a, b) => a + ((Math.sin(k * 97.3 + a * 13.1) + 1) / 2) * (b - a);
      const sky = [['#1e3c72', '#f7b267'], ['#87cefa', '#e0f7ff'], ['#ff9a8b', '#ffd3a5'], ['#2c3e50', '#fd746c'], ['#a1c4fd', '#c2e9fb'], ['#355c7d', '#c06c84']][k % 6];
      let gr = g.createLinearGradient(0, 0, 0, 340); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 340);
      g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(R(80, 430), R(60, 140), R(18, 34), 0, 7); g.fill();
      for (let l = 0; l < 3; l++) { g.fillStyle = ['#3d5a80', '#5b7553', '#2f4f3a'][l]; g.globalAlpha = 0.55 + l * 0.2; g.beginPath(); g.moveTo(0, 340); let x = 0; while (x <= 512) { g.lineTo(x, 170 + l * 45 - Math.abs(Math.sin(x * 0.012 * (l + 1) + k * 3 + l)) * (90 - l * 25)); x += 16; } g.lineTo(512, 340); g.fill(); }
      g.globalAlpha = 1; if (k % 3 === 1) { g.fillStyle = '#2d7fb8'; g.fillRect(0, 280, 512, 60); g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 20; i++) g.fillRect(R(0, 500) + i * 7 % 500, 290 + (i % 4) * 12, 30, 2); }
      if (k % 3 === 2) { g.fillStyle = '#1f3d2a'; for (let i = 0; i < 14; i++) { const x = i * 40 + R(0, 20), h = 50 + (i * 37 % 40); g.beginPath(); g.moveTo(x, 340); g.lineTo(x + 15, 340 - h); g.lineTo(x + 30, 340); g.fill(); } }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    const label = (txt) => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#333'; g.textAlign = 'center'; g.font = 'italic 34px Georgia, serif'; g.fillText(txt, 256, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const NAMES = ['Núi rừng Tây Bắc', 'Vịnh biển xanh', 'Rừng thông', 'Hoàng hôn', 'Bầu trời mùa hạ', 'Thung lũng tím', 'Đồi chè', 'Bến sông quê'];
    const frames = qs.map((q, i) => { const side = i % 2 ? 1 : -1, z = -2 - Math.floor(i / 2) * 6, g = new THREE.Group(); g.position.set(side * (Wd / 2 - 0.12), 2.1, z); g.rotation.y = -side * Math.PI / 2; sc.add(g);
      const fm = mat('#c47a2c', { roughness: 0.5 }); const f = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.85, 0.12), fm); g.add(f);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.55), new THREE.MeshBasicMaterial({ map: paint(i) })); pic.position.z = 0.07; g.add(pic);
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshBasicMaterial({ map: label(NAMES[i % NAMES.length]) })); lb.position.set(0, -1.25, 0.03); g.add(lb);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), mat('#ffd54f', { emissive: '#ffb300', emissiveIntensity: 0.6 })); star.position.set(0, 1.2, 0.1); star.visible = false; g.add(star);
      return { q, i, g, fm, pic, star, done: null, x: side * (Wd / 2 - 1.2), z }; });
    for (let i = 0; i < Math.ceil(LEN / 8); i++) { const p = new THREE.Group(); p.position.set(Wd / 2 - 0.7, 0, -4 - i * 8); sc.add(p); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 12), mat('#f4f1ea')); pot.position.y = 0.25; p.add(pot); for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.4, 4), mat('#5d9b3f')); l.position.y = 1; l.rotation.set(Math.cos(k) * 0.6, 0, Math.sin(k * 2) * 0.6); p.add(l); } }
    const cam = new THREE.PerspectiveCamera(65, 1, 0.05, 100); const P = { x: 0, z: 1.5, yaw: 0, pitch: 0 }, keys = new Set(); let auto = false, asking = null, ok = 0, done = 0;
    const onKey = (e) => { if (asking) return; keys.add(e.key.toLowerCase()); if (e.key.toLowerCase() === 'e') { const f = nearF(); if (f) ask(f); } }, offKey = (e) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', offKey);
    let drag = null; cv.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); P.yaw -= dx * 0.004; P.pitch = Math.max(-0.5, Math.min(0.5, P.pitch - dy * 0.003)); drag.x = e.clientX; drag.y = e.clientY; };
    cv.onpointerup = (e) => { const m = drag ? drag.m : 99; drag = null; if (m > 6) return; const r = cv.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam); const h = ray.intersectObjects(frames.map((f) => f.pic))[0]; if (h && h.distance < 7) ask(frames.find((f) => f.pic === h.object)); };
    sh.body.querySelectorAll('.gl-pad [data-k]').forEach((b) => { const k = b.dataset.k; if (k === 'auto') b.onclick = () => { auto = !auto; b.classList.toggle('on', auto); }; else { b.onpointerdown = () => keys.add(k === 'f' ? 'arrowup' : 'arrowdown'); b.onpointerup = b.onpointerleave = () => { keys.delete('arrowup'); keys.delete('arrowdown'); }; } });
    const nearF = () => frames.filter((f) => !f.done && Math.hypot(f.x - P.x, f.z - P.z) < 2.6).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    const askEl = sh.body.querySelector('.gl-ask');
    function ask(f) { if (!f || f.done) return; asking = f; keys.clear(); auto = false;
      askEl.hidden = false; askEl.innerHTML = `<div class="gl-card"><small>🖼️ ${esc(NAMES[f.i % NAMES.length])}</small><h3>${esc(f.q.q)}</h3><div class="md-opts n${f.q.o.length}">${f.q.o.map((o, i) => `<button data-o="${i}" style="--c:${OPT_C[i]}"><i>${OPT_S[i]}</i>${esc(o)}</button>`).join('')}</div><button class="btn ghost" data-close>Để sau</button></div>`;
      askEl.querySelector('[data-close]').onclick = () => { askEl.hidden = true; asking = null; };
      askEl.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { const i = +b.dataset.o, good = i === f.q.a; f.done = good ? 'ok' : 'no'; done++; if (good) ok++;
        askEl.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; x.classList.add(+x.dataset.o === f.q.a ? 'ok' : +x.dataset.o === i ? 'no' : 'dim'); });
        f.fm.color.set(good ? '#d4a62a' : '#9e9e9e'); f.fm.metalness = good ? 0.6 : 0; f.star.visible = good; C.audio && C.audio.sfx(good ? 'star' : 'pop');
        setTimeout(() => { askEl.hidden = true; asking = null; if (done >= frames.length) finish(sh, ok, frames.length, 8); }, 1300); })); }
    const mp = sh.body.querySelector('.gl-map').getContext('2d');
    let raf, last = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * rr.getPixelRatio())) { rr.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      if (!asking) {
        if (keys.has('arrowleft') || keys.has('a')) P.yaw += dt * 1.8; if (keys.has('arrowright') || keys.has('d')) P.yaw -= dt * 1.8;
        let mv = (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
        if (auto) { const f = frames.find((x) => !x.done), turn = (want) => { P.yaw += Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw)) * Math.min(1, dt * 4); return Math.abs(Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw))); };
          if (!f) auto = false; else { const d = P.z - f.z; if (Math.abs(d) > 0.25) { turn(d > 0 ? 0 : Math.PI); mv = 1; } else { mv = 0; if (turn(f.x < 0 ? Math.PI / 2 : -Math.PI / 2) < 0.05) ask(f); } } }
        P.x = Math.max(-Wd / 2 + 0.6, Math.min(Wd / 2 - 0.6, P.x - Math.sin(P.yaw) * mv * dt * 3)); P.z = Math.max(-LEN + 3.6, Math.min(2.4, P.z - Math.cos(P.yaw) * mv * dt * 3));
      }
      for (const f of frames) if (f.star.visible) f.star.rotation.y += dt * 2;
      cam.position.set(P.x, 1.65, P.z); cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); rr.render(sc, cam);
      // bản đồ nhỏ
      mp.clearRect(0, 0, 160, 200); mp.fillStyle = 'rgba(40,44,52,.75)'; mp.fillRect(0, 0, 160, 200); const k = 180 / LEN, X = (x) => 80 + x * k * 2.2, Z = (z) => 10 + (3 - z) * k;
      mp.fillStyle = '#9e9e9e'; mp.fillRect(X(-Wd / 2), Z(3), Wd * k * 2.2, LEN * k);
      for (const f of frames) { mp.fillStyle = f.done === 'ok' ? '#ffd54f' : f.done ? '#757575' : '#c47a2c'; mp.fillRect(X(f.x > 0 ? Wd / 2 - 0.4 : -Wd / 2), Z(f.z) - 4, 6, 8); }
      mp.fillStyle = '#6c63ff'; mp.beginPath(); mp.arc(X(P.x), Z(P.z), 6, 0, 7); mp.fill(); mp.strokeStyle = '#fff'; mp.lineWidth = 2; mp.stroke();
      const nf = nearF(); sh.stat.textContent = `🖼️ ${done}/${frames.length} tranh · ⭐ ${ok}${nf && !asking ? ' · bấm E để xem tranh' : ''}`;
    }
    raf = requestAnimationFrame(frame);
    sh.o._stop = () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', offKey); rr.dispose(); };
  }

  return { openHub, update, onEvent, hostState, get _t3() { return T3; }, get busy() { return !!(host || joined); } };
}
