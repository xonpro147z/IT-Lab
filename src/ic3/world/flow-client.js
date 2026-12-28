// Màn hình học sinh của Thông thường, Nhóm và Kiểm tra (từ 2.21). arena-client.js giữ phần nối máy thầy cô; tệp này chỉ vẽ theo trạng thái nhận được và gửi thao tác.
// Kiểm tra: bài làm nằm ở máy thầy cô, máy em giữ thêm một bản nháp để gửi lại những câu chưa tới nơi (rớt mạng, máy thầy cô tắt mở lại).
import { renderQ, qText, isAnswered, answerText, givenText, plain, TYPE_LABEL } from '../qrender.js';
import { ico } from './ci.js';
import { confetti, rankIcon } from './gamefx.js';

const $ = (s) => document.querySelector(s), MODES = { solo: 'Thông thường', group: 'Nhóm', test: 'Kiểm tra' };
export const FLOW_NAME = MODES;
export const FLOW_INV = { solo: ['star', MODES.solo], group: ['people', 'Thi đấu theo nhóm'], test: ['clock', 'Bài kiểm tra'], mastery: ['flag', 'Đỉnh cao tinh thông'], hacker: ['robot', 'Hacker'], cafe: ['coin', 'Quán cà phê'], team: ['people', 'Đấu đội'], classic: ['bolt', 'Cổ điển'] };
const ITEM = { half: ['search', 'Kính lúp', 'Bỏ bớt phương án sai'], double: ['bolt', 'Nhân đôi', 'Câu này đúng thì gấp đôi điểm'], shield: ['shield', 'Khiên', 'Tự giữ chuỗi khi em sai một câu'] };
const FORM = { sum: 'Cộng điểm cả đội', avg: 'Điểm trung bình', relay: 'Tiếp sức', agree: 'Thảo luận, thống nhất', duel: 'Đối đầu từng cặp', coop: 'Hợp tác cả lớp' };
const KIND = { again: 'Câu phục hồi, đúng được nửa điểm', review: 'Ôn lại câu sai, không tính điểm' };
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const put = (el, h) => { if (el && el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = h; return true; } return false; };
const num = (n) => String(n).replace('.', ',');

export function createFlowView(C, fx, H) {
  // H: send(ans) → trả lời của máy thầy cô, paper() → đề, leave(), end() → { left ms }, meme(q, ok), code() → khoá bản nháp
  const { esc } = C; let S = null, F = null, X = null;
  const is = (m) => Object.hasOwn(MODES, m), stop = () => { if (F) clearTimeout(F.t); F = null; if (X) X.off(); X = null; S = null; };
  const teamOf = (i) => (S.teams || []).find((t) => t.i === i), quiet = () => S.opt && S.opt.fx === false;
  const kahoot = (q) => q.t === 'one' && q.o.length <= 4;

  // ---------- Thông thường và Nhóm ----------
  function shell(M) {
    M.innerHTML = `<div class="fw m-${S.mode}"><header class="fw-top"><div class="fw-me" id="fwMe"></div><div class="fw-ck" id="fwCk" role="timer"></div><button class="btn sm ghost" id="fwOut">Rời phòng</button></header>
      <div class="fw-body"><main class="fw-main"><div id="fwNote"></div><div id="fwQ" class="fw-q"></div><div id="fwIt" class="fw-it"></div></main><aside class="fw-side" id="fwSide"></aside></div><div class="fw-pg" id="fwPg" role="img"></div></div>`;
    $('#fwOut').onclick = H.leave; F = { key: '', qn: -1, last: null, st: null, busy: false, until: 0, t: 0, vote: null, go: false };
  }
  function side() {
    if (S.mode === 'group') {
      const T = S.teams || [], top = Math.max(1, ...T.map((t) => t.avg)), my = S.me.team, foe = S.pairs ? my ^ 1 : -1, row = (t) => `<li class="${t.i === my ? 'me' : ''}" style="--c:${t.color}">${ico(t.icon, 30)}<div><b>${esc(t.name)}</b><i><u style="width:${Math.max(3, (t.avg / top) * 100)}%"></u></i></div><strong>${t.avg}</strong></li>`, L = S.pairs ? T.filter((t) => t.i === my || t.i === foe) : T.filter((t) => t.n);
      const c = S.coop ? `<div class="fw-coop"><b>${S.coop.have}/${S.coop.need} câu đúng</b><i><u style="width:${Math.min(100, (S.coop.have / S.coop.need) * 100)}%"></u></i><small>Cả lớp cùng thắng khi đầy thanh</small></div>` : '';
      return `<h3>${S.pairs ? 'Cặp đấu của em' : S.coop ? 'Mốc của cả lớp' : 'Các đội'}</h3>${c}<ol class="fw-tm">${L.map(row).join('')}</ol>${S.pairs && L.length < 2 ? '<p>Đội em không có đối thủ, cố đạt điểm thật cao nhé.</p>' : ''}`;
    }
    return S.top ? `<h3>Bảng xếp hạng</h3><ol class="fw-rk">${S.top.slice(0, 8).map((p) => `<li class="${p.me ? 'me' : ''}">${rankIcon(p.rank, 24)}${C.portrait(p.look, 32)}<span>${esc(p.me ? 'Em' : p.name)}</span><b>${p.score}</b></li>`).join('')}</ol>${S.me.rank > 8 ? `<p>Em đang ở hạng ${S.me.rank}/${S.n}</p>` : ''}` : '';
  }
  // một câu hỏi. lock: đang chờ (chưa tới lượt, đã bỏ phiếu)
  function question(q, o) {
    const B = $('#fwQ'), st = {}; F.st = st; const k = kahoot(q), qq = { ...q, _base: S.base };
    B.className = 'fw-q ar-q show' + (k ? ' kahoot' : ''); B.innerHTML = `<div class="top"><span class="pill">${o.n}</span><span class="pill">${TYPE_LABEL[q.t]}</span>${o.tag ? `<span class="pill hot">${o.tag}</span>` : ''}<span class="fw-sec" id="fwSec"></span></div><div class="qt">${qText(qq)}</div><div id="fwA"></div><div class="send" id="fwS">${k && !o.vote ? '<span class="muted">Bấm vào một đáp án để chốt</span>' : `<button class="btn red" id="fwOk" disabled>${o.vote ? 'Gửi ý kiến' : 'Chốt đáp án'}</button>`}</div>`;
    const go = async (extra) => { if (F.busy || !F.st || F.st !== st) return; F.busy = true; st.locked = true; const r = await H.send({ k: 'a', i: S.me.cur, n: S.me.qn, a: st.ans, ...extra }); if (!F) return; F.busy = false; if (!r || r.ok === false) { st.locked = false; if (F.st === st) lockUI(false); } else if (o.vote) { st.locked = false; F.vote = JSON.stringify(st.ans); F.voteAt = performance.now(); const b = $('#fwOk'); if (b) { b.disabled = true; b.textContent = 'Đã gửi, em đổi ý thì chọn lại'; } } else { lockUI(true); F.sent = [S.me.qn, performance.now()]; } };
    const box = renderQ(qq, st, () => { if (o.off) return; if (k && !o.vote) { lockUI(true); go(); } else { const b = $('#fwOk'); if (b) { b.disabled = !isAnswered(q, st) || (o.vote && F.vote === JSON.stringify(st.ans)); if (o.vote && !b.disabled) b.textContent = 'Gửi ý kiến'; } } });
    const t = box.querySelector('.qtype'); if (t) t.remove(); $('#fwA').appendChild(box); const b = $('#fwOk'); if (b) { b.onclick = () => go(); if (q.t === 'order') b.disabled = false; } if (o.off) { st.locked = true; lockUI(true); $('#fwS').innerHTML = ''; }
  }
  const lockUI = (on) => document.querySelectorAll('#fwA button, #fwOk, #fwA select').forEach((b) => { b.disabled = on; });
  function feedback(L) {
    const team = S.form === 'relay' || S.form === 'agree', ex = L.q && !L.ok, wait = ex && !team; F.until = performance.now() + (wait ? 9e8 : L.ok ? 1100 : 2600); F.st = null;
    const note = [L.item ? `Em nhận được ${ITEM[L.item][1]}` : '', L.kept ? 'Khiên đã giữ chuỗi cho em' : '', L.back ? 'Câu này sẽ quay lại sau 3 câu để em gỡ điểm' : '', team && L.who ? `${esc(L.who)} vừa trả lời cho đội` : ''].filter(Boolean);
    const B = $('#fwQ'); B.className = 'fw-q fw-fb ' + (L.ok ? 'ok' : 'no'); B.innerHTML = `<div class="fw-big">${ico(L.ok ? 'check' : 'cross', 66)}<b>${L.ok ? 'Chính xác' : 'Chưa đúng'}</b>${L.pts ? `<em>+${L.pts}</em>` : ''}</div>${note.map((x) => `<p>${x}</p>`).join('')}${ex ? `<div class="fw-ans"><small>${esc(plain(L.q.q))}</small><p>Đáp án đúng: <b>${esc(answerText(L.q))}</b></p>${L.q.e ? `<p>${esc(plain(L.q.e))}</p>` : ''}</div>` : ''}${wait ? '<button class="btn red" id="fwNx">Câu tiếp theo</button>' : ''}`;
    if (!quiet()) { C.sfx(L.ok ? (S.me.streak >= 3 ? 'combo' : 'right') : 'wrong'); B.classList.add('pop'); if (L.ok && S.me.streak >= 5 && S.me.streak % 5 === 0) confetti(); } if (L.q || L.ok) H.meme(L.q, L.ok);
    const b = $('#fwNx'); if (b) { b.onclick = () => { F.until = 0; draw(); }; b.focus(); } else { clearTimeout(F.t); F.t = setTimeout(() => F && S && draw(), F.until - performance.now() + 30); }
  }
  function play(M) {
    if (!M.querySelector('.fw')) shell(M); const m = S.me, now = performance.now(), team = S.form === 'relay' || S.form === 'agree', T = S.mode === 'group' ? teamOf(m.team) : null;
    put($('#fwMe'), `${T ? `<span class="fw-team" style="--c:${T.color}">${ico(T.icon, 28)}${esc(T.name)}${m.cap ? ', em là đội trưởng' : ''}</span>` : C.portrait(C.look, 40)}<span><b>${team && T ? T.avg : m.score}</b> điểm${team ? ' của đội' : ''}</span>${m.rank && S.mode === 'solo' ? `<span>Hạng <b>${m.rank}</b>/${S.n}</span>` : ''}${m.streak >= 2 && !team ? `<span class="fw-st">${ico('fire', 24)}<b>${m.streak}</b> câu liền</span>` : ''}`);
    const sd = side(); $('#fwSide').hidden = !sd; put($('#fwSide'), sd); const k = Math.round((Math.max(0, m.i - (m.cur >= 0 && m.kind === 'main' && !team ? 1 : 0)) / m.total) * 100), pg = $('#fwPg'); pg.setAttribute('aria-label', `Đã làm ${k}% số câu`); put(pg, `<i style="width:${k}%"></i>`);
    if (F.last === null) F.last = m.last ? m.last.qn : 0; else if (m.last && m.last.qn < F.last) F.last = m.last.qn; /* máy thầy cô mở lại từ bản lưu trước đó vài giây */ else if (m.last && m.last.qn > F.last) { F.last = m.last.qn; F.vote = null; feedback(m.last); return extra(m, team); }
    // đáp án đã nhận nhưng chưa kịp ghi thì máy thầy cô tắt: mở lại câu cho em chọn lại, không để em kẹt
    if (F.sent && F.sent[0] === m.qn && now - F.sent[1] > 2500) { F.sent = null; F.key = ''; } const mine = m.votes && m.votes.find((x) => x.me); if (F.vote && mine && mine.v === null && !F.busy && now - (F.voteAt || 0) > 2500) { F.vote = null; const b = $('#fwOk'); if (b) { b.disabled = false; b.textContent = 'Gửi ý kiến'; } }
    if (now < F.until) return extra(m, team); const turn = S.form === 'relay' ? !!(m.turn && m.turn.me) : true;
    if (S.startIn > 0) { F.key = 'wait'; const B = $('#fwQ'); B.className = 'fw-q fw-fb'; put(B, `<div class="fw-big"><b>${T ? `Em ở ${esc(T.name)}` : 'Chuẩn bị'}</b></div><p>${S.mode === 'group' ? FORM[S.form] + '. ' : ''}${S.total} câu, ${team ? (S.form === 'relay' ? 'từng bạn trong đội lần lượt trả lời.' : 'cả đội cùng chọn một đáp án.') : 'em tự làm theo tốc độ của mình.'}</p>`); return; }
    if (m.done || !m.q) { if (F.key !== 'done') { F.key = 'done'; F.st = null; if (!quiet()) C.sfx('achieve'); } const B = $('#fwQ'); B.className = 'fw-q fw-fb'; put(B, team ? `<div class="fw-big">${ico('flag', 60)}<b>Đội em đã làm hết câu</b></div><p>Chờ các đội khác về đích nhé.</p>` : `<div class="fw-big">${ico('flag', 60)}<b>Em đã làm xong</b></div><div class="fw-sum"><span><b>${m.first}/${m.total}</b>đúng ngay lần đầu</span><span><b>${m.master}/${m.total}</b>thành thạo sau luyện</span><span><b>${m.best}</b>chuỗi dài nhất</span></div><p>Chờ các bạn khác và thầy cô nhé.</p>`); return extra(m, team); }
    const key = m.qn + '|' + turn; if (F.key !== key) { F.key = key; F.vote = null; $('#fwQ').dataset.k = ''; question(m.q, { n: team ? `Câu ${m.i + 1}/${m.total}` : m.kind === 'review' ? `Còn ${m.left} câu ôn` : `Câu ${m.i}/${m.total}`, tag: KIND[m.kind] || '', off: !turn, vote: S.form === 'agree' }); if (S.form === 'relay' && turn && !quiet()) C.sfx('turn'); }
    if (m.q.hide) document.querySelectorAll('#fwA .opt').forEach((b) => { if (m.q.hide.includes(+b.dataset.oi) && !b.hidden) b.hidden = true; });
    extra(m, team);
  }
  // hàng dưới khung câu: vật phẩm, lượt tiếp sức, ý kiến của đội
  function extra(m, team) {
    let h = ''; const on = m.q && performance.now() >= F.until;
    if (m.inv && on && m.kind !== 'review') h = Object.entries(ITEM).map(([k, [ic, n, d]]) => { const c = m.inv[k] || 0, act = k === 'double' && m.dbl, can = c > 0 && k !== 'shield' && !act && !(k === 'half' && (m.q.hide || m.q.t !== 'one' || m.q.o.length < 3)); return `<button data-it="${k}" ${can ? '' : 'disabled'} class="${act ? 'on' : c ? 'has' : ''}" title="${d}">${ico(ic, 30)}<span><b>${n}</b><small>${act ? 'Đang dùng cho câu này' : c ? d : 'Đúng 3 câu liền để nhận'}</small></span><em>${c}</em></button>`; }).join('');
    if (S.form === 'relay' && m.turn) h = `<div class="fw-turn ${m.turn.me ? 'me' : ''}"><b>${m.turn.me ? 'Tới lượt em' : `${esc(m.turn.name)} đang trả lời`}</b><span id="fwTL"></span><small>${m.line && m.line.length > 1 ? `Tiếp theo: ${m.line.slice(1).map(esc).join(', ')}` : ''}</small></div>`;
    if (S.form === 'agree' && m.votes && on) { const V = m.votes, G = V.filter((x) => x.v !== null).length, q = m.q; h = `<div class="fw-vote"><b>${G}/${V.length} bạn đã nêu ý kiến</b><small>Hơn nửa đội chọn giống nhau là chốt${m.cap ? '. Em là đội trưởng, em có thể chốt sớm bằng ý kiến của mình' : ''}</small><ul>${V.map((x) => `<li class="${x.on ? '' : 'off'}"><span>${esc(x.me ? 'Em' : x.n)}${x.cap ? ' (đội trưởng)' : ''}</span><b>${x.v === null ? '…' : esc(givenText(q, x.v))}</b></li>`).join('')}</ul>${m.cap ? `<button class="btn" id="fwLock" ${V.some((x) => x.me && x.v !== null) ? '' : 'disabled'}>Chốt đáp án của đội</button>` : ''}</div>`; }
    if (put($('#fwIt'), h)) { document.querySelectorAll('[data-it]').forEach((b) => { b.onclick = async () => { b.disabled = true; const r = await H.send({ k: 'item', t: b.dataset.it }); if (r && r.ok !== false && !quiet()) C.sfx('equip'); }; }); const l = $('#fwLock'); if (l) l.onclick = () => { l.disabled = true; H.send({ k: 'lock', i: m.cur, n: m.qn }); }; }
    if (m.turn) F.tl = performance.now() + m.turn.left;
  }
  function podium(L, lab) { return `<div class="fw-pod">${[1, 0, 2].filter((i) => L[i]).map((i) => `<div class="p${i + 1}">${C.portrait(L[i].look, i ? 62 : 80)}<b>${esc(L[i].me ? 'Em' : L[i].name)}</b><span>${lab(L[i])}</span><i>${i + 1}</i></div>`).join('')}</div>`; }
  function endGame(M, o) {
    const m = S.me, W = S.gw || [], T = S.mode === 'group' ? teamOf(m.team) : null, win = T ? W.includes(m.team) : m.rank === 1 && m.score > 0, me = `<div class="fw-sum"><span><b>${m.first}/${m.total}</b>đúng ngay lần đầu</span><span><b>${m.master}/${m.total}</b>thành thạo sau luyện</span><span><b>${m.score}</b>điểm trò chơi</span></div>`;
    let h; if (T) { const L = S.players.filter((p) => p.team === m.team).sort((a, b) => b.score - a.score), best = L[0]; const t = S.form === 'coop' ? (win ? 'Cả lớp đã cùng đạt mốc' : 'Cả lớp gần tới mốc rồi') : win ? (W.length > 1 && S.form !== 'duel' ? 'Đội em đồng hạng nhất' : 'Đội em chiến thắng') : !W.length ? 'Chưa đội nào ghi điểm' : S.form === 'duel' ? 'Đội bạn thắng cặp đấu này' : `${W.map((i) => esc((teamOf(i) || {}).name || '')).join(', ')} về nhất`;
      h = `<h2>${t}</h2><div class="fw-mates" style="--c:${T.color}"><header>${ico(T.icon, 40)}<b>${esc(T.name)}</b><strong>${T.avg} điểm</strong></header><div>${L.slice(0, 16).map((p) => `<span>${C.portrait(p.look, 44)}<small>${esc(p.me ? 'Em' : p.name)}</small></span>`).join('')}</div>${best && best.score > 0 ? `<p>Đóng góp nổi bật: ${esc(best.me ? 'chính là em' : best.name)}</p>` : ''}</div>${me}<ol class="fw-tm">${S.teams.filter((x) => x.n).map((x) => `<li class="${x.i === m.team ? 'me' : ''}" style="--c:${x.color}">${ico(x.icon, 28)}<div><b>${esc(x.name)}</b></div><strong>${x.avg}</strong></li>`).join('')}</ol>`;
    } else h = `<h2>Bục vinh danh</h2>${podium(S.players, (p) => p.score + ' điểm')}<p class="fw-c">Em xếp hạng <b>${m.rank || S.players.findIndex((p) => p.me) + 1}/${S.n}</b></p>${me}`;
    M.innerHTML = `<div class="fw m-${S.mode} fin"><div class="fw-end">${h}${fx.rewards(o)}<button class="btn red" id="arOut">Rời đấu trường</button></div></div>`; $('#arOut').onclick = H.leave; if (win && !quiet()) { C.sfx('victory'); confetti(); }
  }

  // ---------- Kiểm tra ----------
  const DK = () => 'thl.ic3.bai.' + H.code();
  async function exam(M) {
    if (X && X.M === M && X.root.isConnected) { X.sync(); return; } if (X && X.wait) return; X = { wait: true, off() {} };
    M.innerHTML = '<div class="fw m-test"><div class="ex-load" role="status">Đang nhận đề</div></div>'; const p = await H.paper(); if (!S || S.phase !== 'play') { X = null; return; } if (!p) { X = null; return; } // lượt hỏi sau sẽ thử lại
    let D = {}; try { D = JSON.parse(localStorage.getItem(DK())) || {}; } catch {} const Q = p.qs, st = Q.map((q, i) => { const d = (D.a || {})[i], srv = S.me.sv[i] || 0; const s = { v: srv, ans: p.ans[i] === undefined || p.ans[i] === null ? undefined : p.ans[i], got: srv > 0 && p.ans[i] !== null }; if (d) { if (d.perm) s.perm = d.perm; if (d.rperm) s.rperm = d.rperm; if (d.v && d.v >= srv) { s.v = d.v; s.ans = d.a === null ? undefined : d.a; s.got = !!d.g; } } if (q.o && !s.perm && !S.opt.mixA) s.perm = q.o.map((_, k) => k); return s; });
    const flag = new Set(p.flag || []), jobs = []; let at = Math.max(0, Math.min(Q.length - 1, D.at || 0)), run = false, dead = false, ask = false;
    const keep = () => { try { localStorage.setItem(DK(), JSON.stringify({ at, a: Object.fromEntries(st.map((s, i) => [i, { v: s.v, a: s.ans === undefined ? null : s.ans, g: s.got, perm: s.perm, rperm: s.rperm }]).filter(([, x]) => x.v || x.perm)) })); } catch {} };
    // gửi lần lượt từng việc: hai gói đi cùng lúc có thể tới ngược thứ tự và gói cũ bị bỏ
    const push = (a) => { const k = jobs.findIndex((x, n) => n > 0 && x.k === a.k && (a.k === 'at' || ((a.k === 'save' || a.k === 'flag') && x.i === a.i))); if (k > 0) jobs.splice(k, 1); /* bản mới của cùng câu thay bản đang chờ, không bỏ câu nào */ jobs.push(a); pump(); }, pump = async () => { if (run || dead) return; run = true; while (jobs.length && !dead) { const a = jobs[0], r = await H.send(a, true); if (r && (r.net || r.paused)) { await new Promise((k) => setTimeout(k, 1200)); continue; } jobs.shift(); if (r && r.ok === false && r.msg && a.k === 'submit') C.toast(r.msg); } run = false; if (!dead) sync(); };
    const save = (i) => push({ k: 'save', i, a: st[i].got ? st[i].ans : null, v: st[i].v });
    M.innerHTML = `<div class="fw m-test"><header class="ex-top"><div><b>${esc(S.title)}</b><small>${esc(C.me.name)}, lớp ${esc(C.me.class)}</small></div><div class="ex-ck" id="fwCk" role="timer" aria-label="Thời gian còn lại"></div><div class="ex-sv" id="exSv" role="status"></div><button class="btn red" id="exSub">Nộp bài</button></header>
      <div class="ex-body"><main class="ex-main"><div class="ex-q" id="exQ"></div><div class="ex-nav"><button class="btn ghost" id="exPrev">Câu trước</button><label class="ex-fl"><input type="checkbox" id="exFl"><span>Đánh dấu để xem lại</span></label><button class="btn" id="exNext">Câu sau</button></div></main><aside class="ex-side"><h3>Danh sách câu</h3><div class="ex-grid" id="exG"></div><ul class="ex-key"><li class="d">Đã trả lời</li><li>Chưa trả lời</li><li class="f">Đánh dấu xem lại</li></ul></aside></div></div>`;
    const root = M.querySelector('.fw'), ord = p.o;
    const grid = () => put($('#exG'), ord.map((qi, k) => `<button data-at="${k}" class="${st[qi].got ? 'd' : ''} ${flag.has(qi) ? 'f' : ''} ${k === at ? 'on' : ''}" aria-label="Câu ${k + 1}, ${st[qi].got ? 'đã trả lời' : 'chưa trả lời'}${flag.has(qi) ? ', đã đánh dấu' : ''}" ${k === at ? 'aria-current="true"' : ''}>${k + 1}</button>`).join(''));
    const show = (k) => { at = Math.max(0, Math.min(ord.length - 1, k)); const qi = ord[at], q = { ...Q[qi], _base: S.base }, s = st[qi], B = $('#exQ'); s.locked = false; const ans = s.ans, done = s.got;
      B.innerHTML = `<div class="ex-n"><b>Câu ${at + 1}</b><span>trên ${ord.length}, ${TYPE_LABEL[q.t].toLowerCase()}</span></div><div class="qt">${qText(q)}</div>`; const chg = () => { s.v++; s.got = isAnswered(q, s); save(qi); keep(); grid(); sync(); const o = $('#exKeep'); if (o) o.remove(); };
      const box = renderQ(q, s, chg), t = box.querySelector('.qtype'); if (t) t.remove(); B.appendChild(box); if (ans === undefined && !done && q.t === 'order') { B.insertAdjacentHTML('beforeend', '<button class="btn ghost" id="exKeep">Giữ thứ tự này</button>'); $('#exKeep').onclick = chg; }
      $('#exPrev').disabled = at === 0; $('#exNext').disabled = at === ord.length - 1; $('#exFl').checked = flag.has(qi); B.scrollTop = 0; push({ k: 'at', i: qi }); keep(); grid(); };
    // so với số bản máy thầy cô đang giữ: câu nào thiếu thì gửi lại
    const sync = () => { if (dead || !S.me) return; const m = S.me; if (m.sub) { submitted(M); return; } const miss = st.map((s, i) => i).filter((i) => (m.sv[i] || 0) < st[i].v); if (!run && !jobs.length) miss.forEach(save); const e = $('#exSv'); put(e, miss.length || H.lost() ? (H.lost() ? 'Mất kết nối, bài vẫn được giữ trên máy em' : 'Đang lưu') : 'Đã lưu trên máy thầy cô'); if (e) e.classList.toggle('bad', H.lost()); const b = $('#exSub'); if (b) { const early = S.opt.early || H.left() < 60000; b.disabled = ask || !early; b.title = early ? '' : 'Thầy cô cho nộp bài trong phút cuối'; } };
    const away = () => { if (S && S.opt && S.opt.watch && !dead) push({ k: 'ev', e: 'blur' }); }, back = () => { if (S && S.opt && S.opt.watch && !dead) push({ k: 'ev', e: 'focus' }); }; addEventListener('blur', away); addEventListener('focus', back);
    X = { M, root, sync, off() { dead = true; removeEventListener('blur', away); removeEventListener('focus', back); } };
    root.onclick = (e) => { const g = e.target.closest('[data-at]'); if (g) return show(+g.dataset.at); const id = (e.target.closest('button') || {}).id; if (id === 'exPrev') show(at - 1); if (id === 'exNext') show(at + 1); if (id === 'exSub') confirmSub(); if (id === 'exNo') { ask = false; $('#exAsk').remove(); sync(); $('#exSub').focus(); } if (id === 'exYes') { e.target.disabled = true; push({ k: 'submit' }); } };
    $('#exFl').onchange = (e) => { const qi = ord[at]; e.target.checked ? flag.add(qi) : flag.delete(qi); push({ k: 'flag', i: qi, v: e.target.checked ? 1 : 0 }); grid(); };
    const confirmSub = () => { ask = true; const no = ord.map((qi, k) => [qi, k]).filter(([qi]) => !st[qi].got).map(([, k]) => k + 1), fl = ord.map((qi, k) => [qi, k]).filter(([qi]) => flag.has(qi)).map(([, k]) => k + 1); root.insertAdjacentHTML('beforeend', `<div class="ex-ask" id="exAsk" role="dialog" aria-modal="true" aria-label="Nộp bài"><div><h2>Nộp bài?</h2><p>${no.length ? `Còn <b>${no.length} câu chưa trả lời</b>: ${no.slice(0, 12).join(', ')}${no.length > 12 ? '…' : ''}.` : 'Em đã trả lời hết các câu.'}${fl.length ? ` Câu đánh dấu xem lại: ${fl.slice(0, 12).join(', ')}.` : ''}</p><p>Nộp rồi thì không sửa được nữa.</p><div><button class="btn ghost" id="exNo">Làm tiếp</button><button class="btn red" id="exYes">Nộp bài</button></div></div></div>`); $('#exNo').focus(); };
    show(at); sync();
  }
  function submitted(M) { if (X) X.off(); X = { M, root: M, off() {}, sync() { if (S.me.sub) return; X = null; M.innerHTML = ''; exam(M); } }; try { localStorage.removeItem(DK()); } catch {} M.innerHTML = `<div class="fw m-test"><div class="ex-done"><h2>Đã nộp bài</h2><p>Em trả lời ${S.me.answered}/${S.me.total} câu. Bài đã được lưu trên máy thầy cô.</p><p>Em ngồi tại chỗ, chờ thầy cô kết thúc giờ kiểm tra nhé.</p></div></div>`; X.root = M.firstElementChild; }
  async function endExam(M) {
    if (X) X.off(); X = null; try { localStorage.removeItem(DK()); } catch {} const m = S.me, s = S.opt.show, pt = s !== 'none' && m.score !== undefined;
    M.innerHTML = `<div class="fw m-test"><div class="ex-done"><h2>${pt ? 'Kết quả của em' : 'Đã hết giờ kiểm tra'}</h2>${pt ? `<div class="ex-pt"><b>${num(m.score)}</b><span>/${m.scale}</span></div><p>Đúng ${m.correct}/${m.total} câu.</p>` : `<p>Bài của em đã được nộp với ${m.answered}/${m.total} câu trả lời. Thầy cô sẽ công bố điểm sau.</p>`}<div id="exRv"></div><button class="btn" id="arOut">Rời phòng</button></div></div>`; $('#arOut').onclick = H.leave;
    if (s !== 'answers') return; const p = await H.paper(), B = $('#exRv'); if (!p || !p.key || !B) return; B.innerHTML = `<h3>Bài làm và đáp án</h3><ol class="ex-rv">${p.o.map((qi, k) => { const q = p.qs[qi], a = p.ans[qi]; return `<li class="${p.ok[qi] ? 'ok' : 'no'}"><div><b>Câu ${k + 1}</b><span>${p.ok[qi] ? 'Đúng' : a === undefined || a === null ? 'Bỏ trống' : 'Sai'}</span></div><p>${qText(q)}</p>${p.ok[qi] ? '' : `<p>Em trả lời: ${esc(givenText(q, a))}</p>`}<p>Đáp án: <b>${esc(answerText(q))}</b></p>${q.e ? `<p class="e">${esc(plain(q.e))}</p>` : ''}</li>`; }).join('')}</ol>`;
  }

  let M0 = null; const draw = () => { if (!M0 || !S) return; if (S.mode === 'test') exam(M0); else play(M0); };
  return {
    is, close: stop, busy: () => !!X && !X.wait, name: (m) => MODES[m],
    render(s, M) { S = s; M0 = M; if (S.phase === 'play') draw(); },
    end(s, M, o) { S = s; M0 = M; if (F) clearTimeout(F.t); F = null; s.mode === 'test' ? endExam(M) : endGame(M, o); },
    win: (s) => (s.mode === 'group' ? !!s.gw && s.gw.includes(s.me.team) : s.mode === 'solo' && s.me.rank === 1 && s.me.score > 0),
    lobby(s) { const t = s.mode === 'group' && (s.teams || []).find((x) => x.i === s.me.team); return s.mode === 'test' ? `Bài kiểm tra ${s.total} câu. Em ngồi đúng chỗ và chờ thầy cô phát đề.` : t ? `${FORM[s.form]}. Em ở <b style="color:${t.color}">${esc(t.name)}</b> cùng ${t.n - 1} bạn${s.me.cap ? ', em là đội trưởng' : ''}.` : `Đã có ${s.n} bạn trong sảnh. Chờ thầy cô bắt đầu nhé.`; },
    // mỗi khung hình: đồng hồ
    tick(now, end) {
      if (!S || S.phase !== 'play') return; const c = $('#fwCk'), left = end - now, t = mmss(left); if (c && c.textContent !== t) { c.textContent = t; c.classList.toggle('low', left < 60000); if (S.mode === 'test' && c.dataset.w !== '1' && left < 300000 && left > 295000) { c.dataset.w = '1'; C.toast('Còn 5 phút.'); } }
      if (!F) return; const e = $('#fwTL'); if (e && F.tl) { const x = `còn ${Math.max(0, Math.ceil((F.tl - now) / 1000))} giây`; if (e.textContent !== x) e.textContent = x; }
    },
  };
}
