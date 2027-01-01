// Các trò thi có sân 3D riêng trên máy học sinh (Rung chuông vàng, Đua xe kiến thức): thanh trên cùng, bảng đáp án, bảng kết quả. arena-client.js giữ phần nối máy thầy cô và khung câu hỏi.
// Tệp này chỉ vẽ theo trạng thái máy thầy cô gửi xuống.
import { createBell3D } from './bell3d.js';
import { createRace3D, PAINT, TEAM } from './race3d.js';
import { answerText, plain } from '../qrender.js';
import { ico } from './ci.js';
import { rankIcon } from './gamefx.js';

const KART = 'thl.ic3.kart', $ = (s) => document.querySelector(s);
export const kartColor = () => { const c = localStorage.getItem(KART); return PAINT.includes(c) ? c : null; };
export function createShowView(C, fx) {
  const { esc } = C; let B = null, mode = '', seats = [], S = null, miniT = 0, teams = null, host = null, seen = '';
  const nm = (id) => (seats.find((x) => x[0] === id) || [, ''])[1], list = (L) => L.map((id) => esc(nm(id))).filter(Boolean);
  const M = {
    bell: {
      make: (h) => { const b = createBell3D(h, { view: 'me' }); b.onRing(() => C.sfx('goldBell')); return b; },
      set(s, w) { B.setSeats(seats, s.me.pid); B.set(s.st, { phase: s.phase, wait: w, qi: s.qi, total: s.total, last: s.bell.last, title: s.title, paused: s.paused, fell: s.bell.fell, back: s.bell.back, all: s.bell.all, win: s.bell.win || [], top: s.phase === 'end' ? s.players.slice(0, 3).map((p) => p.pid) : [], q: s.q ? plain(s.q.q) : '', time: s.time, ans: s.phase === 'reveal' && s.q ? answerText(s.q) : '' }); },
      strip: (s) => `<span class="big"><b>${s.bell.on}</b>/${s.bell.n} bạn trên sàn</span>${s.phase === 'end' ? '' : `<span>${s.me.alive ? (s.bell.last ? 'Câu cuối, trả lời đúng để rung chuông' : 'Em đang trên sàn thi') : s.me.late ? 'Em vào muộn, đang ngồi khán đài' : `Em ở khán đài${s.me.side ? `, đúng thêm ${s.me.side} câu` : ''}`}</span>`}${s.bell.lives > 1 && s.me.alive ? `<span class="sx-h" aria-label="Còn ${s.me.hearts} cơ hội">${Array.from({ length: s.bell.lives }, (_, i) => `<i class="${i < s.me.hearts ? 'on' : ''}"></i>`).join('')}</span>` : ''}${s.phase !== 'end' && !s.me.alive && s.bell.left > 0 ? '<span>Cứ trả lời tiếp, thầy cô có thể cứu trợ</span>' : ''}`,
      say(s) {
        const L = s.me.last || {}, m = s.me, b = s.bell; if (m.back) return fx.info({ title: 'Em được cứu trợ', note: 'Mời em trở lại sàn thi', icon: 'help' }); if (b.all && !L.ok && m.alive) return fx.info({ title: 'Cả sàn cùng sai', note: 'Câu này khó, không bạn nào phải rời sàn', icon: 'shield', sound: 'notify' }); if (m.spared) return fx.info({ title: 'Máy em vừa rớt mạng', note: 'Câu này được bỏ qua, em vẫn ở trên sàn', icon: 'shield', sound: 'notify' });
        if (L.ok) return fx.correct({ gain: m.alive && L.pts ? `+${L.pts}` : '', streak: m.streak, note: m.alive ? 'Em ở lại sàn thi' : 'Được tính cho lượt cứu trợ' }); fx.wrong({ title: L.none ? 'Hết giờ' : 'Chưa đúng', out: b.fell.includes(m.pid), note: b.fell.includes(m.pid) ? 'Em về khán đài, trả lời tiếp để chờ cứu trợ' : m.alive ? `Em còn ${m.hearts} cơ hội` : 'Xem lại đáp án bên dưới nhé' });
      },
      foot: (s) => { const names = list(s.bell.back); return `<span>Còn <b>${s.bell.on}</b> bạn trên sàn</span>${names.length ? `<span>Cứu trợ: ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` và ${names.length - 5} bạn nữa` : ''}</span>` : s.bell.fell.length ? `<span>${s.bell.fell.length} bạn về khán đài</span>` : ''}`; },
      key: (s) => s.bell.back.join() + s.bell.fell.length, win: (s) => !!s.me.win,
      end(s) { const w = s.bell.win || [], n = list(w), m = s.me; return { title: m.win ? 'Em đã rung chuông vàng' : n.length ? `${n.length === 1 ? n[0] : n.length + ' bạn'} rung chuông vàng` : 'Trận đấu đã kết thúc', note: !m.win && m.outAt >= 0 && !m.late ? `Em ở trên sàn tới câu ${m.outAt + 1}.` : '', tag: (p) => (w.includes(p.pid) ? 'Rung chuông' : ''), unit: 'điểm', act: m.win ? '<button class="btn red" id="sxAct">Rung chuông</button>' : '' }; },
      act: () => B.ring(),
    },
    race: {
      make: (h, s) => { const b = createRace3D(h, { view: 'me', map: s.race.map }), c = document.createElement('canvas'); c.width = c.height = 220; c.className = 'sx-map'; c.setAttribute('aria-hidden', 'true'); h.appendChild(c); b.map = c; return b; },
      set(s, w) { if (s.teams) teams = s.teams; B.setSeats(seats, s.me.pid); B.set(s.pos, { phase: s.phase, wait: w, qi: s.qi, max: s.race.max, teams: s.me.team !== undefined, paused: s.paused, left: w ? 1 : 0, top: s.phase === 'end' ? s.players.slice(0, 3).map((p) => p.pid) : [] }); },
      strip: (s) => `<span class="big"><b>${s.me.score}</b> m</span><span>Hạng <b>${s.me.rank}</b>/${s.n}</span>${s.me.team !== undefined ? `<span class="sx-tm" style="--c:${TEAM[s.me.team][1]}">${TEAM[s.me.team][0]}</span>` : ''}${s.me.late ? '<span>Em vào muộn, xe xuất phát từ cuối đoàn</span>' : s.race.last && s.phase !== 'end' ? '<span>Câu cuối trước vạch đích</span>' : ''}`,
      say(s) { const L = s.me.last || {}; if (L.ok) return fx.correct({ gain: `+${L.pts} m`, streak: s.me.streak, note: 'Tăng tốc!' }); fx.wrong({ title: L.none ? 'Hết giờ' : 'Chưa đúng', note: 'Câu này xe chưa được tăng tốc' }); },
      foot: (s) => (s.teams ? s.teams.map((t) => `<span class="sx-tm" style="--c:${t.color}">${esc(t.name)} ${t.avg} m</span>`).join('') : (s.top || []).slice(0, 3).map((p) => `<span>${rankIcon(p.rank, 20)}${esc(p.me ? 'Em' : p.name)} ${p.score} m</span>`).join('')),
      key: () => '', win: (s) => !!s.me.win,
      end(s) { const t = s.teams && s.race.win ? s.race.win.team : undefined, m = s.me; return { title: t === null ? 'Các đội về đích cùng lúc' : t !== undefined ? `${TEAM[t][0]} về nhất` : m.win ? 'Em về nhất' : s.players[0] && s.players[0].score ? `${esc(s.players[0].name)} về nhất` : 'Cuộc đua đã kết thúc', note: `Xe em chạy được ${m.score} m.${t !== undefined && t !== null ? (m.team === t ? ' Đội em thắng rồi!' : ' Đội em đã rất cố gắng.') : ''}`, tag: () => '', unit: 'm', act: '' }; },
    },
  };
  const is = (m) => !!M[m];
  function apply(s, waiting) {
    if (s.seats) seats = s.seats; const first = !B; if (B && mode !== s.mode) close(); S = s; mode = s.mode;
    if (!B) { host = document.createElement('div'); host.className = 'ar-stage'; $('#arenaUI').prepend(host); B = M[mode].make(host, s); document.body.classList.add('showon'); seen = ''; const wait = document.createElement('div'); wait.className = 'sx-load'; wait.textContent = 'Đang dựng sân thi đấu'; host.appendChild(wait); B.ready.then(() => wait.remove()).catch(() => { wait.textContent = 'Không tải được sân 3D, em vẫn thi bình thường'; }); }
    M[mode].set(s, waiting); const b = $('#sxBar'); const h = `<div class="sx-l"><b>${s.phase === 'lobby' ? esc(s.title) : s.phase === 'end' ? 'Kết quả' : `Câu ${Math.max(1, s.qi + 1)}/${s.total}`}</b></div>${s.phase === 'lobby' ? `<span>Mã phòng ${s.code}</span><span>${s.n} bạn đã vào sân</span>` : M[mode].strip(s)}`; if (b && b.dataset.k !== h) { b.dataset.k = h; b.querySelector('.sx-in').innerHTML = h; }
    if (first && s.phase === 'end') seen = 'end';
  }
  function close() { if (!B) return; B.dispose(); if (host) host.remove(); B = host = null; seats = []; S = null; mode = ''; teams = null; fx.clear(); document.body.classList.remove('showon'); }
  return {
    is, apply, close, on: () => !!B, win: (s) => M[s.mode].win(s), key: (s) => M[s.mode].key(s), say: (s) => M[s.mode].say(s), info: () => (B ? B.info() : null), get stage() { return B; },
    update(dt) { if (B && B.map && (miniT -= dt) < 0) { miniT = 0.1; if (B.show.V) B.mini(B.map); } },
    barHTML: `<div class="sx-bar" id="sxBar"><div class="sx-in"></div><button class="btn sm ghost" id="sxOut">Rời phòng</button></div>`,
    // sảnh chờ: Đua xe được chọn màu xe
    lobbyHTML: (s) => (s.mode === 'race' ? `<div class="sx-lob"><b>Chọn màu xe của em</b><div class="sx-cols" role="radiogroup" aria-label="Màu xe">${PAINT.map((c, i) => `<button role="radio" data-kart="${c}" aria-checked="${kartColor() === c}" aria-label="${['Đỏ cam', 'Vàng', 'Xanh ngọc', 'Xanh dương', 'Tím', 'Hồng', 'Xanh lá', 'Trắng'][i]}" style="--c:${c}"></button>`).join('')}</div><p>Chờ thầy cô bắt đầu. Chơi theo đội thì xe mang màu của đội.</p></div>` : '<div class="sx-lob"><b>Em đã vào sân</b><p>Chờ thầy cô bắt đầu trận đấu.</p></div>'),
    bindLobby(save) { document.querySelectorAll('[data-kart]').forEach((b) => (b.onclick = () => { localStorage.setItem(KART, b.dataset.kart); document.querySelectorAll('[data-kart]').forEach((x) => x.setAttribute('aria-checked', x === b)); C.sfx('equip'); save(); })); },
    revealHTML: (s) => `<div class="sx-rev"><div class="sx-ans"><span>Đáp án</span><b>${esc(answerText(s.q))}</b>${s.q.e ? `<p>${esc(plain(s.q.e))}</p>` : ''}</div><div class="sx-foot">${s.dist ? `<span>${s.dist.right}/${s.dist.n} bạn trả lời đúng</span>` : ''}${M[s.mode].foot(s)}</div></div>`,
    endHTML(s, o) { const e = M[s.mode].end(s), m = s.me; return `<div class="sx-end"><h3>${e.title}</h3>${e.act}<p>Em đúng <b>${m.correct}/${s.qi + 1}</b> câu, hạng <b>${m.rank}/${s.n}</b>. ${e.note}</p>${fx.rewards(o)}<ol>${s.players.slice(0, 20).map((p) => `<li class="${p.me ? 'me' : ''}">${rankIcon(p.rank)}${C.portrait(p.look, 28)}<span>${esc(p.name)}</span>${e.tag(p) ? `<em>${e.tag(p)}</em>` : `<small>${p.score} ${e.unit}</small>`}</li>`).join('')}</ol><button class="btn ghost" id="arOut">Rời đấu trường</button></div>`; },
    endTitle: (s) => M[s.mode].end(s).title.replace(/&amp;/g, '&'), bindEnd() { const b = $('#sxAct'); if (b) b.onclick = () => M[mode].act(); },
  };
}
