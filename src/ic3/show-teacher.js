// Khu giáo viên, phần của Rung chuông vàng và phần báo cáo chung cho các trận: sân khấu trên màn chiếu, danh sách trên sàn, cứu trợ, câu sai nhiều, xuất Excel, các trận đã chơi.
import { createBell3D } from './world/bell3d.js';
import { createRace3D, TEAM } from './world/race3d.js';
import { answerText, plain } from './qrender.js';
import { chime } from './arena-fx.js';
import { rankIcon } from './world/gamefx.js';
import { portrait } from './world/portrait.js';
import { ico } from '../ui/icons.js';

let B = null, kind = '';
export function dropShow() { if (B) { B.dispose(); B = null; } }
export function bellRing() { if (B && B.ring) B.ring(); }
// thứ tự chỗ ngồi giữ nguyên suốt trận, không nhảy theo bảng xếp hạng
export function stageShow(box, ST) {
  if (B && kind !== ST.mode) dropShow(); if (!B) { kind = ST.mode; B = (kind === 'race' ? createRace3D : createBell3D)(document.createElement('div'), kind === 'race' ? { map: ST.race && ST.race.map } : undefined); if (B.onRing) B.onRing(() => chime()); B.ready.catch(() => { box.innerHTML = '<p class="muted" style="padding:20px">Không tải được sân 3D. Trận đấu vẫn chạy bình thường.</p>'; }); }
  if (B.el.parentNode !== box) box.appendChild(B.el); const L = [...ST.players].sort((a, b) => (a.pid < b.pid ? -1 : 1)).slice(0, 80), q = ST.q, wait = ST.phase === 'question' && ST.startIn > 0; B.setSeats(L.map((p) => [p.pid, p.name, p.look, p.class, p.team]), null);
  const o = { phase: ST.phase, wait, qi: ST.qi, total: ST.total, title: ST.title, paused: ST.paused, time: ST.time, left: ST.phase === 'question' ? Math.min(ST.time, ST.timeLeft / 1000) : 0, last: ST.qi === ST.total - 1, q: q ? plain(q.q) : '', ans: q && ST.phase === 'reveal' ? answerText(q) : '', top: ST.phase === 'end' ? ST.players.slice(0, 3).map((p) => p.pid) : [] };
  if (kind === 'race') B.set(L.map((p) => p.score - (ST.phase === 'question' && p.answered && p.last ? p.last.pts : 0)), { ...o, max: ST.total * 140, teams: !!(ST.teams && ST.teams.length), left: wait ? 1 : 0 });
  else B.set(L.map((p) => (ST.phase === 'lobby' || p.alive ? 2 : 0) + (p.answered ? 1 : 0)).join(''), { ...o, fell: ST.bell.fell, back: ST.bell.back, all: ST.bell.all, win: ST.bell.win || [] });
}
export const bellBody = (q) => `<div class="card blt"><div id="blStage"></div><div class="blt-hud" id="blHud" role="status"></div></div>${q}`;
export function bellHud(ST) {
  const b = ST.bell, on = ST.players.filter((p) => p.alive).length, el = document.querySelector('#blHud'); if (!el) return; const names = (L) => L.map((id) => (ST.players.find((p) => p.pid === id) || {}).name).filter(Boolean).map((n) => n.split(' ').pop());
  const say = ST.phase !== 'reveal' ? '' : b.all ? 'Cả sàn cùng sai, không em nào phải rời sàn' : b.back.length ? `${b.back.length} em được cứu trợ` : b.fell.length ? `${b.fell.length} em rời sàn: ${names(b.fell).slice(0, 6).join(', ')}${b.fell.length > 6 ? '…' : ''}` : 'Không em nào rời sàn';
  const h = `<span><b>${on}</b> em trên sàn</span><span><b>${ST.players.length - on}</b> ở khán đài</span>${say ? `<span class="say"></span>` : ''}`; if (el.dataset.k !== h + say) { el.dataset.k = h + say; el.innerHTML = h; if (say) el.querySelector('.say').textContent = say; }
}
// cột bên: em trên sàn, em ở khán đài; thầy cô cho riêng một em vào lại được khi câu đã chốt
export function bellSide(ST, esc) {
  const on = ST.players.filter((p) => p.alive), out = ST.players.filter((p) => !p.alive), can = ST.phase === 'reveal';
  const row = (p) => `<li class="${p.online ? '' : 'off'}"><span class="pav">${portrait(p.look, 28)}</span><span class="nm">${esc(p.name)}${p.online ? '' : ' <small>mất mạng</small>'}</span>${p.alive && ST.bell.lives > 1 ? `<span class="hp">${p.hearts}/${ST.bell.lives}</span>` : ''}${p.alive ? (ST.phase === 'question' ? `<span class="st ${p.answered ? 'on' : ''}">${p.answered ? 'Đã chốt' : 'Đang nghĩ'}</span>` : `<b>${p.score}</b>`) : `<small>${p.late ? 'vào muộn' : 'câu ' + (p.outAt + 1)}, đúng ${p.side}</small>${can ? `<button class="btn sm ghost" data-rev="${esc(p.pid)}">Cho vào lại</button>` : ''}`}</li>`;
  return `<h3>Trên sàn <span class="muted">${on.length}</span></h3><ol class="arrank">${on.map(row).join('') || '<li class="muted">Chưa có em nào</li>'}</ol>${out.length ? `<h3 class="blt-out">Khán đài <span class="muted">${out.length}</span></h3><ol class="arrank">${out.map(row).join('')}</ol>` : ''}`;
}
export function bellEnd(ST, esc) {
  const w = ST.players.filter((p) => ST.bell.win.includes(p.pid));
  return `<div class="card blt end"><div id="blStage"></div><div class="blt-hud"><span class="say">${w.length ? (w.length === 1 ? `${esc(w[0].name)} rung được chuông vàng` : `${w.length} em rung được chuông vàng`) : 'Trận dừng trước khi có em rung chuông'}</span><button class="btn" id="blRing">Rung chuông</button></div></div>${w.length > 1 ? `<div class="card blt-win">${w.map((p) => `<span>${portrait(p.look, 40)}<b>${esc(p.name)}</b><small>${esc(p.class)}</small></span>`).join('')}</div>` : ''}`;
}
export async function saveMatch(T, id, toast) { const r = await T.match('xlsx', id); if (r.ok) toast('Đã lưu tệp Excel'); else if (!r.cancel) toast(r.msg || 'Chưa lưu được tệp', 5000); }
// các trận đã chơi: xem lại câu sai nhiều, xuất Excel
export async function history(box, { T, esc, toast }, see) {
  const L = await T.match('list'); if (!box.isConnected) return; if (!L.length) { box.hidden = true; return; }
  box.innerHTML = `<h3>Các trận đã chơi</h3><table class="tbl"><tr><th>Trận</th><th>Chế độ</th><th>Ngày</th><th>Học sinh</th><th>Số câu</th><th></th></tr>${L.slice(0, 12).map((m) => `<tr><td><b>${esc(m.title)}</b></td><td>${esc(m.name)}</td><td>${new Date(m.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td>${m.n}</td><td>${m.asked || ''}</td><td><div class="row"><button class="btn sm ghost" data-see="${m.id}">Xem báo cáo</button><button class="btn sm" data-xl="${m.id}">Xuất Excel</button></div></td></tr>`).join('')}</table>`;
  box.onclick = async (e) => { const x = e.target.closest('[data-xl]'), s = e.target.closest('[data-see]'); if (x) saveMatch(T, x.dataset.xl, toast); if (s) see(s.dataset.see); };
}
// ---------- Đua xe kiến thức ----------
export function raceHud(ST) { const el = document.querySelector('#blHud'); if (!el) return; const T = ST.teams, P = ST.players, h = ST.phase === 'lobby' ? '' : T && T.length ? T.map((t) => `<span class="rt" style="--c:${t.color}"><b>${t.avg}</b> m trung bình</span>`).join('') : P.slice(0, 3).map((p) => `<span>${rankIcon(p.rank, 24)} <i></i> <b>${p.score}</b> m</span>`).join(''); if (el.dataset.k !== h + P.slice(0, 3).map((p) => p.name)) { el.dataset.k = h + P.slice(0, 3).map((p) => p.name); el.innerHTML = h; el.querySelectorAll('i').forEach((e, i) => (e.textContent = P[i].name)); } }
export function raceSide(ST, esc) { return `<h3>Bảng xếp hạng</h3><ol class="arrank">${ST.players.map((p) => `<li class="${p.online ? '' : 'off'}">${rankIcon(p.rank, 22)}<span class="pav">${portrait(p.look, 28)}</span><span class="nm">${p.team !== undefined ? `<i class="tm" style="background:${TEAM[p.team][1]}" title="${TEAM[p.team][0]}"></i>` : ''}${esc(p.name)}${p.late ? ' <small>vào muộn</small>' : ''}</span>${ST.phase === 'question' ? `<span class="st ${p.answered ? 'on' : ''}">${p.answered ? 'Đã chốt' : 'Đang nghĩ'}</span>` : `<small>${p.last && p.last.ok ? '+' + p.last.pts : ''}</small><b>${p.score} m</b>`}</li>`).join('')}</ol>`; }
export function raceEnd(ST, esc) { const w = ST.race && ST.race.win, t = w && w.team !== undefined ? w.team : undefined, P = ST.players; return `<div class="card blt end"><div id="blStage"></div><div class="blt-hud"><span class="say">${t === null ? 'Các đội về đích cùng lúc' : t !== undefined ? `${TEAM[t][0]} về nhất` : P[0] && P[0].score ? `${esc(P[0].name)} về nhất` : 'Cuộc đua đã kết thúc'}</span></div></div>`; }
