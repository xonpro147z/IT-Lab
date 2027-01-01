// Màn hình thầy cô và màn chiếu của năm trò Sân chơi 2.21.1: sân 3D toàn cảnh, bảng đội, 24 cặp kéo co trên một màn, nhập câu trả lời khi chơi bằng màn chiếu.
import { PLAY, RULE, CELL, ZONE } from './play-info.js';
import { MT, TITLE } from './mountains.js';
import { qText, answerText, plain } from './qrender.js';
import { ico as ci } from './world/ci.js';
import { rankIcon } from './world/gamefx.js';
import { portrait } from './world/portrait.js';

export const five = (m) => Object.hasOwn(PLAY, m);
const $ = (s) => document.querySelector(s), put = (el, h) => { if (el && el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = h; return true; } return false; }, sec = (ms) => Math.max(0, Math.ceil(ms / 1000));
let B = null, kind = '', box = null, watch = '', show1 = -1, T3 = null, ctx = null, setST = null, ST = null;
export function dropFive() { if (B) B.dispose(); if (T3) T3.dispose(); B = T3 = null; kind = ''; box = null; show1 = -1; watch = ''; }
const op = async (o, a) => { const r = await ctx.T.arena(o, a); if (r && r.err) ctx.toast(r.err, 4000); if (r) setST(r); };

export function fiveBody(s) {
  if (s.mode === 'duel') return s.phase === 'play' ? '<div class="card pt-duel"><div class="pt-dh" id="ptHud"></div><div class="pt-pairs" id="ptPairs"></div></div><div id="ptOne"></div>' : '';
  return `<div class="card pt m-${s.mode}"><div class="pt-st" id="ptStage"></div><div class="pt-hud" id="ptHud" role="status"></div><aside class="pt-side" id="ptSide"></aside><div class="pt-q" id="ptQ"></div></div>`;
}
export function fiveLive(s, c, set) {
  ST = s; ctx = c; setST = set; if (s.mode === 'duel') return duel(); const st = $('#ptStage'); if (!st) return; stage(st); ({ grid, summit, safe, energy, mastery, hacker })[s.mode]();
}
function stage(st) {
  if (kind !== ST.mode + ST.code) dropFive(); if (!B && !kind) {
    kind = ST.mode + ST.code; const k = kind, el = (box = document.createElement('div')); el.className = 'pt-in'; el.innerHTML = '<span class="p5-ld" role="status">Đang dựng sân</span>';
    const f = { mastery: () => import('./world/peak2d.js').then((m) => m.createPeak2D(el, { map: ST.map, view: 'stage' })), hacker: () => import('./world/hack2d.js').then((m) => m.createHack2D(el)), grid: () => import('./world/grid3d.js').then((m) => m.createGrid3D(el, { view: 'stage', onPick: (i) => op('pick', i) })), summit: () => import('./world/summit3d.js').then((m) => m.createSummit3D(el, { view: 'stage' })), safe: () => import('./world/vault3d.js').then((m) => m.createVault3D(el, { view: 'stage' })), energy: () => import('./world/energy2d.js').then((m) => m.createEnergy2D(el)) }[ST.mode];
    f().then((x) => { if (kind !== k) return x.dispose(); B = x; return x.ready.then(() => { const l = el.querySelector('.p5-ld'); if (l) l.remove(); }); }).catch(() => { el.innerHTML = '<p class="pt-err">Không tải được sân 3D. Trò chơi vẫn chạy bình thường.</p>'; });
  }
  if (box && box.parentNode !== st) st.appendChild(box);
}
const seats = () => [...ST.players].sort((a, b) => (a.pid < b.pid ? -1 : 1)).slice(0, 80), team = (i) => (ST.teams || []).find((t) => t.i === i) || {};
const board = (lab, n = 10, title = 'Bảng xếp hạng') => `<h3>${title}</h3><ol class="arrank">${ST.players.slice(0, n).map((p) => `<li class="${p.online ? '' : 'off'}">${rankIcon(p.rank, 22)}<span class="pav">${portrait(p.look, 28)}</span><span class="nm">${ctx.esc(p.name)}</span><b>${lab(p)}</b></li>`).join('')}</ol>`;
const teams = (lab) => `<ol class="pt-tm">${ST.teams.filter((t) => t.n).map((t) => `<li style="--c:${t.color}">${ci(t.icon, 30)}<b>${ctx.esc(t.name)}</b><strong>${lab(t)}</strong></li>`).join('')}</ol>`;
const clock = (ms) => (ST.paused ? 'tạm dừng' : `${sec(ms)} giây`);

function grid() {
  const g = ST.x, U = team(g.turn), end = ST.phase === 'end'; if (B) { const can = g.scr && g.ph === 'pick' && !end ? g.c.map((c, i) => (c[0] === g.turn || (c[0] >= 0 && (c[1] === 'guard' || c[2] || !U.dare)) ? -1 : i)).filter((i) => i >= 0) : []; B.set(g, ST.teams, can, end ? ST.gw || [] : null); B.show.lift(g.ph === 'ask' && !end ? 0.1 : 0, 0.13); }
  const c = g.c[g.cell] || [-1, '']; put($('#ptHud'), end ? '' : ST.startIn > 0 ? `<b>Bắt đầu sau ${sec(ST.startIn)} giây</b>` : g.ph === 'pick' ? `<b style="--c:${U.color}"><i></i>${ctx.esc(U.name || '')} chọn đảo</b>${g.scr ? '<span>Bấm vào đảo trên sân</span>' : `<span>${clock(g.left)}</span>`}` : g.ph === 'ask' ? `<b style="--c:${U.color}"><i></i>Đảo ${g.cell + 1}${c[1] && c[1] !== 'guard' ? ', ' + CELL[c[1]][1].toLowerCase() : ''}</b><span>${g.scr ? `${Object.keys(g.tv || {}).length}/${ST.teams.length} đội đã nhập` : `${g.got[0]}/${g.got[1]} em đã trả lời, ${clock(g.left)}`}</span>` : g.res ? `<b style="--c:${g.res.to >= 0 ? team(g.res.to).color : '#8aa'}"><i></i>${g.res.to >= 0 ? `${ctx.esc(team(g.res.to).name || '')} chiếm đảo ${g.cell + 1}` : `Đảo ${g.cell + 1} ${g.res.was >= 0 ? 'giữ nguyên chủ' : 'vẫn trống'}`}</b>` : '');
  put($('#ptSide'), `<h3>${RULE[g.rule]}</h3>${teams((t) => (g.rule === 'points' ? t.pts : t.avg))}<p>Đã mở ${g.c.filter((x) => x[0] >= 0).length}/${g.c.length} đảo</p>`);
  const q = g.q, show = g.ph === 'show', T0 = [...ST.teams].sort((a, b) => a.i - b.i), one = q && q.t === 'one' && q.o.length <= 6;
  put($('#ptQ'), end || !q || (g.ph !== 'ask' && !show) ? '' : `<div class="pt-qb"><div class="arqtext">${qText({ ...q, _base: ST.base })}</div>${one ? `<div class="aropts">${q.o.map((o, i) => `<div class="aro c${i % 4} ${show ? (q.a === i ? 'ok' : 'dim') : ''}"><b>${'ABCDEF'[i]}</b>${ctx.esc(o)}</div>`).join('')}</div>` : ''}${show ? `<p class="pt-an">Đáp án: <b>${ctx.esc(answerText(q))}</b>${q.e ? `. ${ctx.esc(plain(q.e))}` : ''}${g.res && g.res.msg ? `<br>${ctx.esc(g.res.msg)}` : ''}</p>` : ''}
    ${g.scr ? (show ? '<button class="btn red" data-pt="skip">Lượt tiếp theo</button>' : `<div class="pt-in5">${T0.map((t) => `<div style="--c:${t.color}"><b>${ctx.esc(t.name)}${t.i === g.turn ? ' (tới lượt)' : ''}</b><span>${(one ? q.o.map((_, i) => ['ABCDEF'[i], i]) : [['Đúng', true], ['Chưa đúng', false]]).map(([n, v]) => `<button data-pt="enter" data-i="${t.i}" data-v="${v}" class="${picked[g.seq + '|' + t.i] === String(v) && g.tv && g.tv[t.i] !== undefined ? 'on' : ''}">${n}</button>`).join('')}</span></div>`).join('')}</div><button class="btn red" data-pt="settle" ${g.tv && g.tv[g.turn] !== undefined ? '' : 'disabled'}>Chốt và xem kết quả</button>`) : ''}</div>`);
}
const picked = {};
function summit() {
  const L = seats(), end = ST.phase === 'end'; if (B) { B.set(L.map((p) => [p.pid, p.name, p.look]), L.map((p) => p.h || 0), L.map((p) => (p.done ? 'd' : p.way ? 'v' : 'n')).join(''), null); B.show.lift(0, 0.13); if (end) B.end(); else if (watch) B.camera('all', ST.players[0] && ST.players[0].pid); else B.camera('all'); }
  const up = L.filter((p) => p.done).length; put($('#ptHud'), end ? '' : ST.startIn > 0 ? `<b>Xuất phát sau ${sec(ST.startIn)} giây</b>` : `<b>${up ? `${up} em đã lên đỉnh` : `Cao nhất ${ST.players[0] ? ST.players[0].h || 0 : 0} m`}</b>${ST.x && ST.x.first ? '<span>Đang trong 90 giây cuối</span>' : ''}<button data-pt="watch" aria-pressed="${!!watch}">${watch ? 'Xem toàn cảnh' : 'Theo em dẫn đầu'}</button>`);
  put($('#ptSide'), `<div class="pt-climb" role="img" aria-label="Vị trí cả lớp trên núi">${ZONE.map((z, i) => `<span style="bottom:${(i / 7) * 100}%"><b>${z}</b><em>${L.filter((p) => Math.min(6, Math.floor((p.h || 0) / 100)) === i).length || ''}</em></span>`).join('')}${ST.players.slice(0, 5).map((p, i) => `<u style="bottom:${((p.h || 0) / 700) * 100}%;right:${4 + i * 26}px" title="${ctx.esc(p.name)}">${portrait(p.look, 28)}</u>`).join('')}</div>${board((p) => (p.done ? 'Lên đỉnh' : (p.h || 0) + ' m'), 8)}`);
}
function safe() {
  const end = ST.phase === 'end', L = seats(); if (B) { B.set(L.map((p) => [p.pid, p.name, p.look, p.class, p.team]), null); B.show.lift(0, 0.13); if (end) B.end(ST.players.filter((p) => p.score === ST.players[0].score).map((p) => p.pid)); } const n = ST.players.reduce((a, p) => a + (p.open || 0), 0);
  put($('#ptHud'), end ? '' : ST.startIn > 0 ? `<b>Bắt đầu sau ${sec(ST.startIn)} giây</b>` : `<b>Cả lớp đã mở ${n} két</b><span>${ST.players.reduce((a, p) => a + p.score, 0)} pha lê</span>`); put($('#ptSide'), board((p) => p.score + ' pha lê'));
}
function energy() {
  const w = ST.x, end = ST.phase === 'end'; if (!w) return; if (B) { B.set(w, ST.teams, null, false); if (end) B.end(); } const mx = Math.max(1, ...ST.teams.map((t) => t.avg));
  put($('#ptHud'), end ? '' : ST.startIn > 0 ? `<b>Bắt đầu sau ${sec(ST.startIn)} giây</b>` : w.gold >= 0 ? `<b>Giờ vàng: tháp sáng cho điểm gấp ba</b><span>${clock(w.left)}</span>` : `<b>${w.st.filter((q) => q[0] >= 0).length}/9 tháp đã có chủ</b><span>${ST.players.reduce((a, p) => a + (p.shot || 0), 0)} lần bắn</span>`);
  put($('#ptSide'), `<h3>Các đội</h3><ol class="en-tm big">${ST.teams.filter((t) => t.n).map((t) => `<li style="--c:${t.color}">${ci(t.icon, 30)}<b>${ctx.esc(t.name)}</b><i><u style="width:${(t.avg / mx) * 100}%"></u></i><strong>${t.avg}</strong></li>`).join('')}</ol>${board((p) => `${p.took || 0} tháp`, 6, 'Chiếm nhiều tháp')}`);
}
const vn = (n) => (n || 0).toLocaleString('vi-VN');
function mastery() {
  const G = ST.x, L = seats(), end = ST.phase === 'end', M = MT[ST.map] || MT.fansipan; if (!G) return; if (B) { B.set(L.map((p) => [p.pid, p.name, p.look]), L.map((p) => p.mast || 0), G, null); if (end) B.end(); } const cap = ST.players.filter((p) => p.answeredN), acc = cap.length ? Math.round((cap.reduce((s, p) => s + p.correct / p.answeredN, 0) / cap.length) * 100) : 0;
  put($('#ptHud'), end ? '' : ST.startIn > 0 ? `<b>Xuất phát sau ${sec(ST.startIn)} giây</b><span>${M[0]}, cao ${vn(M[1])} m</span>` : `<b>${G.top} em đã tinh thông</b><span>${G.peak} em lên tới đỉnh ${M[0]}</span><span>Đúng ${acc}%</span><span>${G.retry} lượt làm lại</span>`);
  const N = Object.fromEntries(ST.players.map((p) => [p.pid, p])), T = G.ttl || {}; put($('#ptSide'), `${end ? `<ul class="pk-ttl">${Object.entries(TITLE).filter(([k]) => N[T[k]]).map(([k, [ic, n]]) => `<li>${ci(ic, 30)}<span><small>${n}</small><b>${ctx.esc(N[T[k]].name)}</b></span></li>`).join('')}</ul>` : ''}${board((p) => `${p.mast || 0}/${G.total}${p.peak ? ', tới đỉnh' : p.top ? ', tinh thông' : ''}`, 10)}`);
}
function hacker() {
  const G = ST.x, end = ST.phase === 'end', P0 = ST.players; if (!G) return; if (B) B.mood(P0.some((p) => p.fixing) ? 'hack' : ''); put($('#ptHud'), end ? '' : ST.startIn > 0 ? `<b>Bắt đầu sau ${sec(ST.startIn)} giây</b>` : `<b>${vn(P0.reduce((s, p) => s + (p.hacks || 0), 0))} lần đột nhập</b><span>${P0.filter((p) => p.fixing).length} em đang sửa máy</span>${G.need ? `<span>Mốc thắng ${vn(G.need)} ₿</span>` : ''}`);
  const top = P0.slice(0, 5), mx = Math.max(1, (top[0] || {}).score || 0); put($('#ptQ'), `<div class="ht-scr">${top.map((p, i) => `<div><span class="pav">${portrait(p.look, 40)}</span><b>${ctx.esc(p.name)}</b><i><u style="width:${Math.max(3, (p.score / mx) * 100)}%"></u></i><strong>${vn(p.score)} ₿</strong></div>`).join('')}<ul>${(G.news || []).slice(0, 3).map((x) => `<li><b>${ctx.esc(x.a)}</b> lấy ${vn(x.v)} ₿ của <b>${ctx.esc(x.b)}</b></li>`).join('') || '<li>Chưa ai đột nhập được máy nào</li>'}</ul></div>`);
  put($('#ptSide'), board((p) => vn(p.score) + ' ₿', 12));
}
// ---------- kéo co 1vs1: mọi cặp trên một màn ----------
const PH = { vs: 'Các cặp gặp nhau', pull: 'Đang kéo', gap: 'Bấm nhịp giữa hiệp', res: 'Kết quả trận' };
function duel() {
  const D = ST.x, by = Object.fromEntries(ST.players.map((p) => [p.pid, p])); if (!D || !D.pairs) return; if (ST.phase !== 'play') return;
  put($('#ptHud'), `<h3>Trận ${Math.max(1, D.m + 1)}/${D.of}${D.bo > 1 && D.h ? `, hiệp ${D.h}/${D.bo}` : ''}</h3><b>${ST.startIn > 0 ? `Bắt đầu sau ${sec(ST.startIn)} giây` : PH[D.ph] || 'Chuẩn bị'}</b><span>${ST.startIn > 0 ? '' : clock(D.left)}</span><span>${D.pairs.length} cặp</span><button class="btn sm ghost" data-pt="skip">Chuyển phần tiếp theo</button>`);
  const one = (id, s, c) => { const p = by[id]; return `<span class="${s ? 'b' : 'a'} ${c.out !== undefined && c.out === (s ? 0 : 1) ? 'won' : ''} ${c.off[s] ? 'off' : ''}">${p ? portrait(p.look, 34) : ci('robot', 30)}<b>${p ? ctx.esc(p.name) : 'Máy tập'}</b><em>${c.w[s] || 0}</em></span>`; };
  const N = D.pairs.length, el = $('#ptPairs'); el.style.setProperty('--n', N > 20 ? 6 : N > 12 ? 5 : N > 6 ? 4 : 3); if (el.children.length !== N) el.innerHTML = D.pairs.map((_, i) => `<button data-pt="one" data-i="${i}"></button>`).join('');
  D.pairs.forEach((c, i) => { const h = `${one(c.a, 0, c)}<i class="pt-rope"><u></u></i>${one(c.b, 1, c)}${c.tag === 'top' ? '<small>Nhánh chính</small>' : ''}`, b = el.children[i]; put(b, h); b.classList.toggle('done', c.done); b.querySelector('u').style.left = `${50 - c.r * 42}%`; b.setAttribute('aria-label', `${by[c.a] ? by[c.a].name : 'Máy tập'} gặp ${by[c.b] ? by[c.b].name : 'máy tập'}`); });
  if (show1 >= 0 && !D.pairs[show1]) show1 = -1; const O = $('#ptOne'); if (show1 < 0) { if (T3) { T3.dispose(); T3 = null; } put(O, ''); return; } const c = D.pairs[show1], a = by[c.a], b = by[c.b]; if (put(O, `<div class="pt-one" role="dialog" aria-modal="true" aria-label="Xem một cặp"><div class="pt-o3" id="ptO3"></div><div class="pt-on"><b>${ctx.esc(a ? a.name : '')}</b><b>${ctx.esc(b ? b.name : 'Máy tập')}</b></div><button class="btn" data-pt="shut">Đóng</button></div>`)) { if (T3) T3.dispose(); T3 = null; }
  if (!T3) import('./world/tug3d.js').then((m) => { if (T3 || show1 < 0 || !$('#ptO3')) return; T3 = m.createTug3D($('#ptO3'), { duo: true }); T3.setTeams([{ id: 'a' + c.a, name: a ? a.name : '', look: a && a.look }], [{ id: 'b' + (c.b || 'bot'), name: b ? b.name : 'Máy tập', look: b ? b.look : { skin: '#8fce72', topColor: '#0b7f76' } }]); }); else { T3.setRope(-c.r); if (c.out !== undefined && D.ph === 'res') T3.end(c.out === 0.5 ? null : c.out ? 0 : 1); else T3.reset(); }
}
// ghép cặp bằng tay ở sảnh chờ
export function fiveLobby(s, esc) {
  if (s.mode !== 'duel' || !s.x || s.x.fmt !== 'manual') return ''; const M = s.x.man || [], used = new Set(M.flat()), by = Object.fromEntries(s.players.map((p) => [p.pid, p])), rest = s.players.filter((p) => !used.has(p.pid)).sort((a, b) => a.name.localeCompare(b.name, 'vi')), opt = (sel) => `<option value="">Chọn một em</option>${rest.map((p) => `<option value="${p.pid}" ${sel === p.pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}`;
  return `<h3>Ghép cặp cho trận đầu</h3><p class="muted">Em chưa có cặp sẽ được máy ghép ngẫu nhiên. Từ trận thứ hai, máy ghép các em có thành tích gần nhau.</p><div class="pt-man">${M.map(([a, b]) => (by[a] && by[b] ? `<span>${portrait(by[a].look, 28)}${esc(by[a].name)} gặp ${esc(by[b].name)}${portrait(by[b].look, 28)}<button data-pt="unpair" data-i="${a}" aria-label="Bỏ cặp này">Bỏ</button></span>` : '')).join('')}</div>${rest.length > 1 ? `<div class="pt-mk"><select class="field" id="ptA" aria-label="Em thứ nhất">${opt()}</select><span>gặp</span><select class="field" id="ptB" aria-label="Em thứ hai">${opt()}</select><button class="btn" data-pt="pair">Ghép cặp</button></div>` : ''}`;
}
export function bindFive(root, c, set, get) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pt]'); if (!b) return; ctx = c; setST = set; ST = get(); const k = b.dataset.pt, i = b.dataset.i;
    if (k === 'watch') { watch = watch ? '' : '1'; fiveLive(ST, c, set); } if (k === 'one') { show1 = +i; duel(); } if (k === 'shut') { show1 = -1; duel(); } if (k === 'skip' || k === 'settle') op(k); if (k === 'unpair') op('pair', [i]);
    if (k === 'enter') { const v = b.dataset.v; picked[ST.x.seq + '|' + i] = v; op('enter', { i: +i, v: v === 'true' ? true : v === 'false' ? false : +v }); } if (k === 'pair') { const x = $('#ptA').value, y = $('#ptB').value; if (!x || !y || x === y) return c.toast('Chọn hai em khác nhau.'); op('pair', [x, y]); }
  });
}
export function fiveEnd(s, esc) {
  const W = s.gw || [], T = s.teams && s.teams.length ? s.teams.filter((t) => W.includes(t.i)) : null, top = s.players.slice(0, 3), unit = { mastery: (p) => `${p.mast || 0} câu nắm vững${p.peak ? ', tới đỉnh' : ''}`, hacker: (p) => `${vn(p.score)} ₿, ${p.hacks || 0} lần đột nhập`, duel: (p) => `${p.pts || 0} điểm, ${p.mw || 0} trận thắng`, summit: (p) => (p.done ? 'Lên đỉnh' : (p.h || 0) + ' m'), safe: (p) => `${p.score} pha lê, mở ${p.open || 0} két`, energy: (p) => `${p.score} điểm, chiếm ${p.took || 0} tháp`, grid: (p) => `${p.correct} câu đúng` }[s.mode];
  const pod = top.length ? `<div class="fe-top">${[1, 0, 2].filter((i) => top[i]).map((i) => `<div class="p${i + 1}">${portrait(top[i].look, 72)}<b>${esc(top[i].name)}</b><span>${unit(top[i])}</span><i>${i + 1}</i></div>`).join('')}</div>` : '';
  const h = T ? `<div class="card fe-team"><h3>${!T.length ? 'Chưa đội nào ghi điểm' : T.length > 1 ? `${T.map((t) => esc(t.name)).join(', ')} cùng về nhất` : `${esc(T[0].name)} chiến thắng`}</h3><ol class="pt-tm wide">${s.teams.filter((t) => t.n).map((t) => `<li class="${W.includes(t.i) ? 'win' : ''}" style="--c:${t.color}">${ci(t.icon, 34)}<b>${esc(t.name)}</b><strong>${s.mode === 'grid' ? `${t.cells} đảo, ${t.pts} điểm` : t.avg + ' điểm'}</strong></li>`).join('')}</ol></div>` : `<div class="card fe-team"><h3>Bục vinh danh</h3>${pod}</div>`;
  return (s.mode === 'duel' ? '' : fiveBody(s)) + h;
}
