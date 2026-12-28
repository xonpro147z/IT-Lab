// Khu giáo viên – thẻ "Đấu trường": tạo phòng có mã, sảnh chờ, điều khiển từng câu, bảng xếp hạng, bục vinh quang.
import { ico } from '../ui/icons.js';
import { qText, answerText, TYPE_LABEL } from './qrender.js';
import { rankIcon } from './world/gamefx.js';
import { createTug3D } from './world/tug3d.js';
import { portrait, portraitURL } from './world/portrait.js';
import { onState, isMuted, setMuted, rankArrows, resetRanks } from './arena-fx.js';

const DOMS = ['Kiến thức cơ bản về công nghệ', 'Công dân số', 'Quản lí thông tin', 'Sáng tạo nội dung', 'Truyền thông', 'Cộng tác', 'An toàn và bảo mật'];
import { hub, nameOf, startWith } from './modes-hub.js';
import { FLOW, formName, ctlBar, bindCtl, teamLobby, bindTeams, playShell, playLive, endTop, report } from './flow-teacher.js';
import { five, fiveBody, fiveLive, fiveEnd, fiveLobby, bindFive, dropFive } from './play-teacher.js';
import { stageShow, dropShow, bellRing, bellBody, bellHud, bellSide, bellEnd, raceHud, raceSide, raceEnd, history } from './show-teacher.js';
let ST = null, timer = 0, lastPhaseKey = '', ctx = null;
import { createMountain } from './world/mountain.js';
let MT = null; // cảnh núi trên bảng giáo viên (giữ qua các lần cập nhật)
const UNIT = { hacker: '₿', cafe: '💰', mastery: 'điểm', bell: 'điểm', race: 'm', classic: 'điểm', team: 'điểm', tug: 'điểm' };

export function paneArena(c) {
  ctx = c; const { T } = c;
  clearInterval(timer);
  T.arena('state').then((s) => { ST = s; render(); });
  let half = false; timer = setInterval(async () => {
    if (!document.querySelector('#arenaPane')) { clearInterval(timer); dropFive(); return; }
    half = !half; if (half && !(ST && ST.mode === 'energy' && ST.phase === 'play')) return; // Đấu trường năng lượng hỏi máy chủ nhanh gấp đôi để nhân vật đi mượt
    if (ST && (ST.phase === 'question' || ST.phase === 'play')) { ST = await T.arena('state'); render(true); }
    else tickClock();
  }, 250);
}
export function onArenaEvent(s) { if (!document.querySelector('#arenaPane')) return; ST = s; render(true); }

function tickClock() { const el = document.querySelector('#arClock'); if (el && ST && ST.phase === 'play') { const s = Math.ceil(ST.endIn / 1000); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; return; } if (el && ST) el.textContent = ST.phase !== 'question' ? '' : ST.startIn > 0 ? 'Chuẩn bị…' : Math.ceil(ST.timeLeft / 1000) + ' s'; }

async function render(soft) {
  const { esc, $, T, toast, sure } = ctx; const P = $('#pane'); if (!P) return;
  if (!ST) { dropTug(); dropShow(); dropFive(); return renderSetup(); }
  const bell = ST.mode === 'bell', race = ST.mode === 'race', stage3 = bell || race, key = [ST.phase, ST.qi, ST.paused ? 'p' : '', ST.back ? 'b' : '', bell ? ST.bell.used + '-' + ST.bell.back.length : '', ST.open ? 'o' : ''].join(':'), p5 = five(ST.mode), flow = FLOW.includes(ST.mode) || p5;
  // tránh vẽ lại toàn bộ khi chỉ đổi số liệu
  if (soft && key === lastPhaseKey && document.querySelector('#arenaPane')) return updateLive();
  lastPhaseKey = key;
  const players = ST.players || [];
  const head = `<div class="card arhead"><div><div class="arlbl">MÃ PHÒNG</div><div class="arcode">${ST.code.replace(/(\d{3})(\d{3})/, '$1 $2')}</div></div>
    <div class="arinfo"><b>${esc(ST.title)}</b><span>${nameOf(ST.mode)} · ${ST.total} câu · ${ST.form ? formName(ST.form) + ' · ' : ''}<span id="arDurT">${ST.self ? ST.dur + ' phút' : ST.time + ' giây/câu'}</span> · <span id="arN">${players.length}</span> học sinh</span>
    ${ST.phase === 'lobby' ? `<small>Học sinh đang ở trên đảo bấm Vào sân trong lời mời, hoặc đi tới Đấu trường rồi nhập mã phòng.${ST.pw ? ` Mật khẩu phòng: <b>${esc(ST.pw)}</b>` : ''}${ST.allow ? ` Chỉ ${ST.allow} em trong danh sách vào được.` : ''}</small>` : ''}
    <small class="arnet" id="arNet">${netLine()}</small></div>
    <div class="arbtns" id="arBtns"></div></div>`;
  let body = '';
  const note = ST.phase === 'end' || !(ST.paused || ST.back) ? '' : `<div class="card arpause" role="status"><b>${ST.back ? 'Trận đấu đã được mở lại' : 'Đang tạm dừng'}</b><span>${ST.back ? 'Máy vừa tắt giữa trận. Điểm và chỗ của các em còn nguyên, các em tự nối lại. Khi đủ lớp thì bấm Tiếp tục.' : 'Đồng hồ đứng yên, máy các em che câu hỏi và chưa nhận đáp án.'}</span></div>`;
  if (ST.phase === 'lobby') body = `<div class="card arlobby"><h3>Sảnh chờ <span class="muted" id="arWait">${players.length ? '' : '– đang chờ học sinh vào phòng…'}</span></h3><div class="argrid" id="arGrid">${players.map(pcard).join('')}</div></div>`;
  if (ST.phase === 'lobby' && stage3) body = bellBody(body);
  if (ST.phase === 'lobby' && (ST.mode === 'group' || (p5 && ST.teams && ST.teams.length))) body = '<div id="ftLobby"></div>'; if (ST.phase === 'lobby' && ST.mode === 'duel') body = `<div class="card pt-lob" id="ptLob" hidden></div>${body}`;
  if (ST.phase === 'question' || ST.phase === 'reveal') {
    const q = ST.q;
    body = `<div class="arq"><div class="card arqbox"><div class="arqtop"><span class="pill">Câu ${ST.qi + 1}/${ST.total}</span><span class="pill">${TYPE_LABEL[q.t]}</span><span class="arclock" id="arClock"></span></div>
      <div class="arqtext">${qText(q)}</div>
      ${q.t === 'one' ? `<div class="aropts">${q.o.map((o, i) => `<div class="aro c${i % 4} ${ST.phase === 'reveal' && q.a === i ? 'ok' : ''} ${ST.phase === 'reveal' && q.a !== i ? 'dim' : ''}"><b>${'ABCD'[i] || i + 1}</b>${esc(o)}<span class="arcnt" data-o="${i}"></span></div>`).join('')}</div>` : ''}
      ${ST.phase === 'reveal' ? `<div class="arans">✅ Đáp án: <b>${esc(answerText(q))}</b></div>` : ''}
      <div class="arprog"><i id="arBar"></i></div><div class="muted" id="arAnsN"></div>${ST.mode === 'tug' ? '<div id="arTug"></div>' : ''}</div>
      <div class="card arside">${stage3 ? '<div id="blSide"></div>' : '<h3>Bảng xếp hạng</h3><ol class="arrank" id="arRank"></ol>'}</div></div>`;
    if (stage3) body = bellBody(body);
  }
  if (ST.phase === 'play' && flow) body = `<div class="fl-clock"><span class="pill">${nameOf(ST.mode)}</span><span class="arclock" id="arClock"></span></div>` + (p5 ? fiveBody(ST) : playShell(ST));
  else if (ST.phase === 'play' && ST.mode === 'tug') {
    body = `<div class="card artug"><div id="arTug" class="play"></div><div class="tg-hud" id="tgHudT"></div></div>
      <div class="artcols"><div class="card arside" id="tgCol1"></div><div class="card arside" id="tgCol0"></div></div>
      <details class="card"><summary><b>Bảng chi tiết từng học sinh</b> <span class="muted">(đã làm, đúng, lượt kéo)</span></summary><div id="arPlay"></div></details>`;
  } else if (ST.phase === 'play') {
    body = `<div class="arq"><div class="card arqbox"><div class="arqtop"><span class="pill">${nameOf(ST.mode)}</span><span class="pill">Mỗi em tự làm theo tốc độ riêng</span><span class="arclock" id="arClock"></span></div>
      <div id="arPlay"></div></div><div class="card arside"><h3>${ST.teams ? 'Các đội' : 'Bảng xếp hạng'}</h3><ol class="arrank" id="arRank"></ol></div></div>`;
  }
  if (ST.phase === 'end' && flow) body = p5 ? fiveEnd(ST, esc) : endTop(ST, esc);
  else if (ST.phase === 'end' && ST.mode === 'tug') body = tugEndT(players);
  else if (ST.phase === 'end') {
    const top = players.slice(0, 3), TM = ST.teams, tie = TM && TM[1] && TM[0].avg === TM[1].avg;
    // chơi theo đội: bục là của cả đội (đội thắng ở giữa, kèm các thành viên), không vinh danh từng em
    const teamPod = TM ? `<div class="arpod">${[1, 0, 2].filter((i) => TM[i]).map((i) => { const mem = players.filter((p) => p.team === TM[i].i); return `<div class="pd p${i + 1} tpd" style="--c:${TM[i].color}"><div class="tav">${mem.slice(0, 5).map((p) => `<span title="${esc(p.name)}">${portrait(p.look, 40)}</span>`).join('')}</div><b style="color:${TM[i].color}">${tie ? '' : i === 0 ? '🏆 ' : ''}${esc(TM[i].name)}</b><span>${TM[i].avg} ${race ? "m" : "điểm"} TB · ${TM[i].n} em${mem[0] ? `<br>⭐ ${esc(mem[0].name)}` : ''}</span><div class="blk">${tie ? '=' : i + 1}</div></div>`; }).join('')}</div>` : '';
    body = `${bell ? bellEnd(ST, esc) : race ? raceEnd(ST, esc) : ''}<div class="card arend"><h3>${stage3 ? '' : '🏆 '}${TM ? (tie ? 'Hai đội hoà!' : esc(TM[0].name) + ' chiến thắng!') : 'Kết quả trận đấu'}</h3>${race ? '' : TM ? teamPod : bell ? '' : `<div class="arpod">${[1, 0, 2].filter((i) => top[i]).map((i) => `<div class="pd p${i + 1}"><div class="pav">${portrait(top[i].look, 64)}</div><b>${esc(top[i].name)}</b><span>${top[i].score} ${UNIT[ST.mode] || 'điểm'}</span><div class="blk">${i + 1}</div></div>`).join('')}</div>`}
      ${ST.teams ? `<div class="arteams">${ST.teams.map((t, i) => `<div class="arteam" style="--c:${t.color}"><b>${['🥇', '🥈', '🥉'][i] || i + 1} ${esc(t.name)}</b><span>${t.avg} ${ST.mode === "race" ? "m" : "điểm"} TB · ${t.n} em</span></div>`).join('')}</div>` : ''}
      <table class="tbl"><tr><th>Hạng</th><th>Học sinh</th><th>Lớp</th><th>Đúng</th><th>Điểm</th></tr>${players.map((p) => `<tr><td>${(!stage3 && ['🥇', '🥈', '🥉'][p.rank - 1]) || p.rank}</td><td>${esc(p.name)}${bell ? (ST.bell.win.includes(p.pid) ? ' <em class="pubtag">Rung chuông</em>' : p.late ? '' : ` <small class="muted">rời sàn ở câu ${p.outAt + 1}</small>`) : ''}</td><td>${esc(p.class)}</td><td>${p.correct}/${ST.self ? p.answeredN : ST.qi + 1}</td><td><b>${p.score}</b></td></tr>`).join('')}</table>
      <p class="muted" style="margin:10px 0 0">Kết quả đã được lưu vào thẻ "Kết quả" (chế độ Đấu trường).</p></div>`;
  }
  P.innerHTML = `<div id="arenaPane" class="${stage3 ? 'is-bell' : ''}">${head}${ctlBar(ST)}<div class="card arpause" id="arDisk" role="alert" hidden></div>${note}${body}${ST.phase === 'end' ? '<div id="frBox"></div>' : ''}</div>`;
  if (p5 && ST.phase === 'play') { const c5 = P.querySelector('.pt, .pt-duel'); if (c5) setTimeout(() => c5.isConnected && c5.scrollIntoView({ block: 'end' }), 80); }
  if (!$('#arTug')) dropTug(); if (!$('#blStage')) dropShow(); if (!p5 || !($('#ptStage') || $('#ptPairs'))) dropFive(); if ($('#blRing')) { $('#blRing').onclick = bellRing; }
  const set = (x) => { ST = x; render(true); }, pane = $('#arenaPane'); pane.dataset.self = ST.self ? '1' : ''; bindCtl(pane, ctx, set); if (p5) bindFive(pane, ctx, set, () => ST); if ($('#ftLobby')) bindTeams($('#ftLobby'), ctx, set);
  if (ST.phase === 'end') report($('#frBox'), ST.rid, ctx, { replay: again });
  const B = $('#arBtns');
  const btn = (t, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = t; b.onclick = fn; B.appendChild(b); return b; };
  const act = async (op, arg) => { ST = await T.arena(op, arg); render(); };
  if (ST.phase === 'lobby') { const b = btn('Bắt đầu', 'red', () => act('next')); b.id = 'arStart'; b.disabled = !ready(); }
  if (ST.phase === 'play' && !flow) btn('Kết thúc trận', 'ghost', () => act('next'));
  if (ST.phase !== 'end' && ST.phase !== 'lobby' && (ST.phase === 'question' || ST.paused || ST.phase === 'play')) btn(ST.paused ? 'Tiếp tục' : 'Tạm dừng', ST.paused ? 'red' : 'ghost', () => act('pause', !ST.paused));
  if (ST.phase === 'question' && !ST.paused) btn('Kết thúc câu này', 'ghost', () => act('next'));
  if (ST.phase === 'reveal' && !ST.paused) btn(ST.qi + 1 >= ST.total ? 'Xem kết quả' : 'Câu tiếp theo', 'red', () => act('next'));
  if (bell && ST.phase === 'reveal' && !ST.paused && ST.bell.rescues > ST.bell.used && players.some((p) => !p.alive)) {
    const n = ST.bell.rescues - ST.bell.used, go = async (how) => { const r = await T.arena('rescue', how); if (r && r.err) return toast(r.err, 4000); ST = r; render(); };
    btn(`Cứu trợ nửa trả lời tốt (${n})`, 'ghost', () => go('best')).title = 'Gọi nửa số em ở khán đài trả lời đúng nhiều nhất từ lúc rời sàn'; btn(`Cứu trợ cả khán đài (${n})`, 'ghost', () => go('all'));
  }
  if (ST.phase !== 'end' && ST.phase !== 'lobby') btn(flow ? 'Kết thúc' : 'Dừng trận', 'ghost', async () => { if (await sure(ST.mode === 'test' ? 'Kết thúc giờ kiểm tra?' : 'Dừng trận đấu?', ST.mode === 'test' ? 'Bài của mọi em được thu ngay, em chưa nộp cũng được chấm phần đã làm.' : 'Kết quả đến câu hiện tại sẽ được lưu.', flow ? 'Kết thúc' : 'Dừng')) act('end'); });
  if (ST.phase !== 'end') { const bb = btn('+10 học sinh ảo', 'ghost', () => act('bots', { n: 10, acc: 0.7 })); bb.title = 'Thêm 10 bạn ảo tự trả lời (đúng khoảng 70%) để thầy cô thử trò chơi một mình. Bạn ảo không được lưu vào kết quả.'; }
  if (ST.phase === 'end') btn('Trận mới', 'red', async () => { await T.arena('close'); ST = null; resetRanks(); onState(null); render(); });
  const mb = btn(isMuted() ? 'Bật nhạc' : 'Tắt nhạc', 'ghost', () => { setMuted(!isMuted()); mb.textContent = isMuted() ? 'Bật nhạc' : 'Tắt nhạc'; onState(ST); }); mb.title = 'Bật/tắt nhạc';
  const few = () => { try { return !!JSON.parse(localStorage.getItem('thl.ic3.prefs') || '{}').fewfx; } catch { return false; } }, fb = btn(few() ? 'Bật hiệu ứng' : 'Bớt hiệu ứng', 'ghost', () => { let p = {}; try { p = JSON.parse(localStorage.getItem('thl.ic3.prefs')) || {}; } catch {} p.fewfx = !few(); localStorage.setItem('thl.ic3.prefs', JSON.stringify(p)); fb.textContent = few() ? 'Bật hiệu ứng' : 'Bớt hiệu ứng'; }); fb.title = 'Bớt chuyển động và pháo giấy trên màn chiếu này';
  btn(document.fullscreenElement ? 'Thu nhỏ' : 'Trình chiếu', 'ghost', () => { if (document.fullscreenElement) { document.exitFullscreen(); document.body.classList.remove('arproj'); } else { document.documentElement.requestFullscreen().catch(() => {}); document.body.classList.add('arproj'); } setTimeout(render, 300); });
  btn('Đóng phòng', 'ghost', async () => { if (ST.phase === 'end' || await sure('Đóng phòng?', 'Học sinh trong phòng sẽ bị thoát ra.', 'Đóng phòng', true)) { await T.arena('close'); ST = null; resetRanks(); onState(null); document.body.classList.remove('arproj'); render(); } });
  P.querySelectorAll('[data-kick]').forEach((b) => (b.onclick = async (e) => { e.stopPropagation(); ST = await T.arena('kick', b.dataset.kick); toast('Đã mời học sinh ra khỏi phòng'); render(); }));
  updateLive();
}
// bảng ô chơi bằng màn chiếu thì không cần máy học sinh
const ready = () => !!ST.players.length || (ST.mode === 'grid' && ST.x && ST.x.scr);
const pcard = (p) => `<div class="arp ${p.online ? '' : 'off'}"><span class="pav">${portrait(p.look, 46)}</span><span><b>${ctx.esc(p.name)}</b><small>${ctx.esc(p.class)}${p.net === 'web' ? ' · 🌐' : ''}</small></span><button class="x" data-kick="${p.pid}" title="Mời ra khỏi phòng">×</button></div>`;
function netLine() {
  const c = ST && ST.cloud;
  if (!c || !c.on) return '🖧 Chỉ trong mạng LAN của phòng máy';
  if (c.ok) return `🖧 LAN + 🌐 Internet – học sinh ở nhà cũng vào được${c.players ? ` (${c.players} em qua Internet)` : ''}`;
  return '🖧 LAN · 🌐 ' + ctx.esc(c.msg || 'Đang nối Internet…');
}
function updateLive() {
  const { esc, $ } = ctx; onState(ST); if (!ST) return;
  { const o = document.querySelector('.fc-bar'), h = ctlBar(ST), foc = document.activeElement && o && o.contains(document.activeElement) ? [...o.querySelectorAll('button')].indexOf(document.activeElement) : -1; if (o && o.dataset.k !== h) { o.insertAdjacentHTML('afterend', h); const n = o.nextElementSibling; n.dataset.k = h; o.remove(); if (foc >= 0 && n.querySelectorAll('button')[foc]) n.querySelectorAll('button')[foc].focus(); } const dt = $('#arDurT'); if (dt) dt.textContent = ST.self ? Math.round(ST.dur * 10) / 10 + ' phút' : ST.time + ' giây/câu'; }
  { const d = $('#arDisk'); if (d) { d.hidden = !ST.disk; const h = ST.disk ? `<b>Không ghi được bản lưu trận đấu</b><span>${esc(ST.disk)}. Trận vẫn chạy, nhưng nếu máy tắt lúc này thì điểm từ giờ có thể mất. Thầy cô kiểm tra dung lượng ổ đĩa nhé.</span>` : ''; if (d.dataset.k !== h) { d.dataset.k = h; d.innerHTML = h; } } }
  const p5 = five(ST.mode); if (p5 && $('#ptLob')) { const l = $('#ptLob'), h = fiveLobby(ST, esc); if (l.dataset.k !== h && !(document.activeElement && l.contains(document.activeElement) && document.activeElement.matches('select'))) { l.dataset.k = h; l.innerHTML = h; l.hidden = !h; } }
  if (FLOW.includes(ST.mode) || p5) { const lb = $('#ftLobby'), ae = document.activeElement; if (lb && !(ae && lb.contains(ae) && ae.matches('input, select')) && !lb.querySelector('details[open]')) { const h = teamLobby(ST, esc); if (lb.dataset.k !== h) { lb.dataset.k = h; lb.innerHTML = h; } } const sb = $('#arStart'); if (sb) sb.disabled = !ready(); if (p5 && ST.phase !== 'lobby') { tickClock(); fiveLive(ST, ctx, (x) => { ST = x; render(true); }); } else if (ST.phase === 'play') { tickClock(); playLive(ST, esc); } if ($('#arN')) $('#arN').textContent = ST.players.length; if ($('#ftLobby') || ST.phase !== 'lobby') return; }
  const nl = $('#arNet'); if (nl) nl.innerHTML = netLine();
  const players = ST.players || [];
  const n = $('#arN'); if (n) n.textContent = players.length; { const b = $('#blStage'); if (b) stageShow(b, ST); }
  if (ST.phase === 'lobby') {
    const g = $('#arGrid'); if (g && g.children.length !== players.length) { g.innerHTML = players.map(pcard).join(''); g.querySelectorAll('[data-kick]').forEach((b) => (b.onclick = async () => { ST = await ctx.T.arena('kick', b.dataset.kick); render(); })); }
    const w = $('#arWait'); if (w) w.textContent = players.length ? '' : '– đang chờ học sinh vào phòng…';
    const s = $('#arStart'); if (s) s.disabled = !ready();
  }
  if (ST.phase === 'play' && ST.mode === 'tug') { tickClock(); const tg = $('#arTug'); if (tg) tug3(tg); tugLive(); }
  if (ST.phase === 'end' && ST.mode === 'tug') { const tg = $('#arTug'); if (tg) tug3(tg); }
  if (ST.phase === 'play') {
    tickClock();
    const pl = $('#arPlay'), tot = ST.total;
    const tbl = `<table class="tbl"><tr><th>#</th><th>Học sinh</th><th>Đã làm</th><th>Đúng</th><th>Chính xác</th>${ST.mode === 'cafe' ? '<th>Món trong kho</th><th>Khách đã phục vụ</th>' : ''}${ST.mode === 'hacker' ? '<th>Hack thành công / hỏng</th><th>Máy đào · Tường lửa</th>' : ''}<th>${UNIT[ST.mode]}</th></tr>${players.slice(0, 30).map((p) => `<tr><td>${p.rank}</td><td>${esc(p.name)}</td><td>${p.answeredN}</td><td>${p.correct}</td><td class="${p.answeredN >= 4 && p.correct / p.answeredN < 0.5 ? 'warn' : ''}">${p.answeredN ? Math.round((p.correct / p.answeredN) * 100) + '%' : '–'}</td>${ST.mode === 'cafe' ? `<td>${p.stock}</td><td>${p.served || 0}</td>` : ''}${ST.mode === 'hacker' ? `<td>${p.hacks || 0} / ${p.hackFail || 0}</td><td>${(p.up && p.up.miner) || 0} · ${(p.up && p.up.fw) || 0}</td>` : ''}<td><b>${p.score}</b></td></tr>`).join('')}</table>`;
    if (pl && ST.mode === 'mastery') { // cùng cảnh núi với máy học sinh, thấy cả lớp
      if (!pl.querySelector('.armt canvas') || !MT) { pl.innerHTML = '<div class="armt"><canvas></canvas></div><div id="arMtTbl"></div>'; MT = createMountain(pl.querySelector('canvas'), { map: ST.map }); }
      const need = ST.need || tot; MT.update({ climbers: players.map((p) => ({ pid: p.pid, name: p.name, t: (p.mast || 0) / need, done: p.done, pic: portraitURL(p.look) })) });
      const h = `<table class="tbl"><tr><th>#</th><th>Học sinh</th><th>Độ cao</th><th>Trạm</th><th>Đã làm</th><th>Sai</th><th>Làm lại</th><th>Đúng lần đầu</th><th>Tinh thông</th><th>Điểm</th></tr>${players.slice(0, 60).map((p) => `<tr><td>${p.rank}</td><td>${esc(p.name)}${p.done ? ' 🚩' : ''}</td><td><div class="arh"><i style="width:${Math.min(100, ((p.mast || 0) / need) * 100)}%"></i></div>${p.mast || 0}/${need}</td><td>${'⛺'.repeat(p.cp || 0) || '–'}</td><td>${p.answeredN}</td><td>${p.wrongN || 0}</td><td>${p.retryN || 0}</td><td class="${p.firstN >= 4 && p.firstOk / p.firstN < 0.5 ? 'warn' : ''}">${p.firstN ? Math.round((p.firstOk / p.firstN) * 100) + '%' : '–'}</td><td>${tot ? Math.round(((p.mast || 0) / tot) * 100) + '%' : '–'}</td><td><b>${p.score}</b></td></tr>`).join('')}</table>`;
      const t = $('#arMtTbl'); if (t && t.dataset.k !== h) { t.dataset.k = h; t.innerHTML = h; }
    } else if (pl) { MT = null; pl.innerHTML = tbl; }
    const r = $('#arRank'); if (r) r.innerHTML = ST.teams ? ST.teams.map((t) => `<li><span class="nm" style="color:${t.color}">● ${esc(t.name)}</span><b>${t.avg}</b></li>`).join('') : players.slice(0, 10).map((p) => `<li><span class="pav">${portrait(p.look, 30)}</span><span class="nm">${esc(p.name)}</span><b>${ST.mode === 'mastery' ? p.mast + '/' + tot : p.score}</b></li>`).join('');
  }
  if (ST.phase === 'question' || ST.phase === 'reveal') {
    tickClock();
    const d = ST.dist || { answered: 0, n: players.length };
    const a = $('#arAnsN'); if (a) a.textContent = `${d.answered}/${d.n} học sinh đã trả lời${ST.phase === 'reveal' ? ` · ${d.right} đúng` : ''}`;
    const bar = $('#arBar'); if (bar) bar.style.width = (ST.phase === 'reveal' ? 0 : Math.min(100, (ST.timeLeft / (ST.time * 1000)) * 100)) + '%';
    if (ST.phase === 'reveal' && d.opts) document.querySelectorAll('.arcnt').forEach((el) => (el.textContent = d.opts[+el.dataset.o] + ' người'));
    const tg = $('#arTug'); if (tg) tug3(tg); else dropTug();
    const sd = $('#blSide'); if (sd) { const rc = ST.mode === 'race'; rc ? raceHud(ST) : bellHud(ST); const h = (rc ? raceSide : bellSide)(ST, esc); if (sd.dataset.k !== h) { sd.dataset.k = h; sd.innerHTML = h; sd.querySelectorAll('[data-rev]').forEach((b) => (b.onclick = async () => { const r = await ctx.T.arena('revive', b.dataset.rev); if (r && r.err) return ctx.toast(r.err, 4000); ST = r; render(); })); } }
    const r = $('#arRank'); if (r && ST.teams && ST.phase === 'reveal') r.innerHTML = ST.teams.map((t) => `<li><span class="nm" style="color:${t.color}">● ${esc(t.name)} <small>(${t.n})</small></span><b>${t.avg}</b></li>`).join(''); else if (r) r.innerHTML = players.slice(0, 10).map((p) => `<li><span class="pav">${portrait(p.look, 30)}</span><span class="nm">${esc(p.name)}</span>${ST.phase === 'question' ? `<span class="st ${p.answered ? 'on' : ''}">${p.answered ? '✓' : '…'}</span>` : p.last ? `<span class="st ${p.last.ok ? 'ok' : 'no'}">${p.last.ok ? '+' + p.last.pts : '✗'}</span>` : '<span class="st no">–</span>'}<b>${p.score}</b></li>`).join('');
    if (r && !ST.teams && ST.phase === 'reveal') rankArrows(r, players, ST.qi);
  }
}

// ---------- sân kéo co 3D trên màn chiếu: nhân vật thật của học sinh, đội Xanh (team 1) trái – đội Đỏ (team 0) phải ----------
let T3 = null, T3intro = false;
function dropTug() { if (T3) { T3.dispose(); T3 = null; } T3intro = false; }
const TN = [['', 'Đội Đỏ', '#c22a21'], ['', 'Đội Xanh', '#0866c6']];
// kéo co (màn chiếu): thanh dây, số bạn và lượt kéo mỗi đội, ngôi sao từng đội
function tugLive() {
  const { esc, $ } = ctx, ps = ST.players || [], P = ST.pulls || [0, 0], r = ST.rope || 0, n = (k) => ps.filter((p) => p.team === k).length, pos = 50 + r * 50;
  const h = $('#tgHudT'); if (h) h.innerHTML = `<div class="tg-t b"><b>Đội Xanh</b><span>${n(1)} bạn · ${P[1]} lượt kéo</span></div>
    <div class="tg-meter"><i class="gl"></i><i class="gr"></i><i class="mid"></i><em style="left:${pos}%"></em><div class="tg-fill" style="left:${Math.min(50, pos)}%;width:${Math.abs(pos - 50)}%;background:${r > 0 ? '#ff3b30' : '#0a84ff'}"></div></div>
    <div class="tg-t r"><b>Đội Đỏ</b><span>${n(0)} bạn · ${P[0]} lượt kéo</span></div><div class="tg-clock"><span id="arClock"></span></div>`;
  for (const k of [0, 1]) { const c = $('#tgCol' + k); if (!c) continue; const L = ps.filter((p) => p.team === k).sort((a, b) => b.pulls - a.pulls);
    const html = `<h3 style="color:${TN[k][2]}">${TN[k][1]} <small class="muted">${L.length} bạn</small></h3><ol class="arrank tgr">${L.map((p, i) => `<li class="${p.online ? '' : 'off'}"><span class="pav">${portrait(p.look, 26)}</span><span class="nm">${i < 3 && p.pulls ? rankIcon(i + 1, 18) : ''}${esc(p.name)}</span><b>${p.pulls} lượt</b></li>`).join('')}</ol>`;
    if (c.dataset.k !== html) { c.dataset.k = html; c.innerHTML = html; } }
  const pl = $('#arPlay'); if (pl) pl.innerHTML = `<table class="tbl"><tr><th>#</th><th>Học sinh</th><th>Đội</th><th>Đã làm</th><th>Đúng</th><th>Lượt kéo</th><th>Điểm</th></tr>${ps.map((p) => `<tr><td>${p.rank}</td><td>${esc(p.name)}</td><td style="color:${TN[p.team] ? TN[p.team][2] : ''}">${TN[p.team] ? TN[p.team][1] : ''}</td><td>${p.answeredN}</td><td>${p.correct}</td><td>${p.pulls}</td><td>${p.score}</td></tr>`).join('')}</table>`;
}
// công bố kết quả kéo co trên màn chiếu: sân 3D đội thắng ăn mừng, tên đội thắng thật to, thống kê 2 đội, 3 ngôi sao mỗi đội
function tugEndT(ps) {
  const { esc } = ctx, w = ST.win ?? null, P = ST.pulls || [0, 0];
  const st = (k) => { const L = ps.filter((p) => p.team === k), a = L.reduce((x, p) => x + p.answeredN, 0), c = L.reduce((x, p) => x + p.correct, 0); return { L: L.sort((x, y) => y.pulls - x.pulls), acc: a ? Math.round((c / a) * 100) : 0, a }; };
  const S2 = [st(0), st(1)], order = w === 1 ? [1, 0] : [0, 1];
  const card = (k) => `<div class="tgc ${w === k ? 'won' : ''}" style="--c:${TN[k][2]}"><div class="tgc-h"><b>${TN[k][1]}</b><span>${w === k ? 'Chiến thắng' : w === null ? 'Hoà' : 'Về nhì'}</span></div>
    <div class="tgc-n"><span><b>${S2[k].L.length}</b>bạn</span><span><b>${P[k]}</b>lượt kéo</span><span><b>${S2[k].acc}%</b>trả lời đúng</span></div>
    <div class="tgc-star">${S2[k].L.slice(0, 3).filter((p) => p.pulls).map((p, i) => `<div><span class="pav">${portrait(p.look, 54)}</span><em>${rankIcon(i + 1, 24)}</em><b>${esc(p.name)}</b><small>${p.pulls} lượt kéo</small></div>`).join('') || '<p class="muted">Chưa có lượt kéo</p>'}</div>
    <div class="tgc-all">${S2[k].L.slice(3).map((p) => `<span>${esc(p.name)} <b>${p.pulls}</b></span>`).join('')}</div></div>`;
  return `<div class="card artug end" style="--c:${w === null ? '#ff9500' : TN[w][2]}"><div id="arTug" class="end"></div>
      <div class="tg-ban"><h1>${w === null ? 'Hai đội hoà nhau' : `${TN[w][1]} chiến thắng`}</h1><small>${esc(ST.title)}</small></div></div>
    <div class="tgcards">${order.map(card).join('')}</div>
    <details class="card"><summary><b>Bảng điểm từng học sinh</b> <span class="muted">· kết quả đã lưu vào thẻ "Kết quả"</span></summary><table class="tbl"><tr><th>Hạng</th><th>Học sinh</th><th>Lớp</th><th>Đội</th><th>Đúng</th><th>Lượt kéo</th><th>Điểm</th></tr>${ps.map((p) => `<tr><td>${p.rank}</td><td>${esc(p.name)}</td><td>${esc(p.class)}</td><td>${TN[p.team] ? TN[p.team][1] : ''}</td><td>${p.correct}/${p.answeredN}</td><td>${p.pulls}</td><td><b>${p.score}</b></td></tr>`).join('')}</table></details>`;
}
function tug3(tg) {
  if (!T3) T3 = createTug3D(document.createElement('div'));
  if (T3.el.parentNode !== tg) tg.appendChild(T3.el);
  const ps = ST.players || [], side = (i) => ps.filter((p) => p.team === i).map((p) => ({ id: p.pid, name: p.name, look: p.look }));
  T3.setTeams(side(1), side(0));
  if (ST.rope !== undefined) T3.setRope(ST.rope);
  else { const t = ST.teams || [], R = t.find((x) => x.i === 0) || { avg: 0 }, B = t.find((x) => x.i === 1) || { avg: 0 }; T3.setRope((R.avg - B.avg) / Math.max(600, R.avg + B.avg)); }
  if (ST.phase === 'end') T3.end(ST.win === null || ST.win === undefined ? null : ST.win ? 0 : 1);
  if (!T3intro && ((ST.phase === 'play' && ST.startIn > 2500) || (ST.phase === 'question' && ST.qi === 0 && ST.startIn > 6000))) { /* kéo co: màn lia máy quay giới thiệu 2 đội */ T3intro = true; tg.classList.add('big'); T3.intro(() => {}).then(() => tg.classList.remove('big')); }
}
function renderSetup() {
  hub(ctx, { created: (r) => { ST = r; lastPhaseKey = ''; render(); }, extra: (box) => { box.innerHTML = '<div class="card arhist" id="arHist"></div><div id="arRep"></div><div class="card arcloud" id="arCloud"></div>'; cloudCard(); history(ctx.$('#arHist'), ctx, (id) => { const b = ctx.$('#arRep'); report(b, id, ctx, { replay: again }).then(() => b.scrollIntoView({ block: 'start', behavior: 'smooth' })); }); } });
}
// giữ nguyên bộ câu hỏi, chọn chế độ khác
async function again(src) { if (ST) { await ctx.T.arena('close'); ST = null; resetRanks(); onState(null); document.body.classList.remove('arproj'); } startWith(src); render(); }

// ---------------- Thi qua Internet (Firebase) ----------------
const IC = () => window.desktop && window.desktop.ic3;
export function renderCloud(c) { ctx = c; cloudCard(); } // dùng ở Quản trị → Kết nối Internet
async function cloudCard() {
  const { $, esc, toast } = ctx, box = $('#arCloud'); if (!box || !IC()) return;
  const info = await IC().cloudInfo();
  if (info.on) {
    box.innerHTML = `<div class="arcl-h"><span class="arcl-ico">${ico('globe', 26)}</span><div><h3>Thi qua Internet: <span class="okc">đã bật</span></h3>
      <p class="muted">Mỗi phòng thầy cô tạo sẽ mở cả trong mạng LAN lẫn qua Internet (Firebase: <code>${esc(info.host)}</code>). Học sinh ở nhà nhập cùng mã phòng là vào được.</p></div></div>
      ${info.src === 'user' ? `<div class="arcl-share"><b>Mã kết nối cho máy học sinh</b> <small class="muted">(mỗi máy học sinh chỉ cần dán một lần: IT Island → Đấu trường → "🌐 Cài kết nối Internet")</small>
      <div class="arcl-code"><input class="field" readonly value="${esc(info.share)}" id="arShare"><button class="btn" id="arCopy">Sao chép</button></div></div>` : '<p class="muted">Kết nối đã được cài sẵn trong bản cài IT Island này – máy học sinh không cần làm gì thêm.</p>'}
      ${info.src === 'user' ? `<label class="arcl-w"><input type="checkbox" id="arWorld" ${info.world ? 'checked' : ''}> Cho học sinh ở nhà <b>gặp nhau trên IT Island</b> qua Internet <small class="muted">(mỗi đảo tối đa 12 bạn; tắt nếu muốn tiết kiệm dung lượng miễn phí – sau khi đổi, gửi lại mã kết nối mới cho học sinh)</small></label>` : ''}
      <div class="arcl-btns"><button class="btn ghost" id="arTest">Kiểm tra kết nối</button>${info.src === 'user' ? '<button class="btn ghost" id="arOff">Tắt thi qua Internet</button>' : ''}</div>
      <details class="arcl-guide" open><summary><b>Luật bảo mật Firebase</b> – dán lại mỗi khi cập nhật phần mềm</summary><p class="muted">Firebase Console › Realtime Database › thẻ <b>Rules</b> › xoá hết › dán đoạn dưới › <b>Publish</b>.</p><div class="arcl-code"><textarea class="field" readonly id="arRules2" rows="3"></textarea><button class="btn" id="arCopyRules2">Sao chép luật</button></div></details>
      ${info.src === 'user' ? `<div class="arcl-g"><h3><span class="gbadge">G</span> Đăng nhập bằng Google <span class="${info.google ? 'okc' : 'muted'}" style="font-weight:600">${info.google ? '– đã bật' : '– chưa bật'}</span></h3>
        <p class="muted">Cho giáo viên và học sinh đăng nhập bằng tài khoản Google. Học sinh dùng Google sẽ được lưu tiến độ để <b>học và làm bài ở nhà</b>; tài khoản thầy cô cấp vẫn dùng bình thường.</p>
        <details class="arcl-guide"><summary>Hướng dẫn 4 bước (khoảng 10 phút)</summary><ol>
          <li>Firebase › <b>Authentication › Sign-in method</b> › <b>Add new provider › Google</b> › bật <b>Enable</b> › Save.</li>
          <li>Vào <b>console.cloud.google.com</b> (chọn đúng dự án Firebase) › <b>APIs &amp; Services › OAuth consent screen</b>: chọn <b>External</b>, đặt tên app, email hỗ trợ › lưu, rồi bấm <b>Publish app</b> (để mọi tài khoản Google đều vào được).</li>
          <li><b>APIs &amp; Services › Credentials › Create credentials › OAuth client ID</b> › Application type: <b>Desktop app</b> › Create › sao chép <b>Client ID</b> và <b>Client secret</b> dán vào hai ô dưới.</li>
          <li>Quay lại Firebase › Authentication › Sign-in method › <b>Google</b> › mục <b>Safelist client IDs from external projects</b> › dán Client ID › Save. Sau đó sao chép lại <b>Quy tắc</b> (ở mục Firebase phía trên) dán vào Realtime Database › Rules › Publish, rồi phát lại <b>mã kết nối</b> mới cho máy học sinh.</li>
        </ol></details>
        <div class="arcl-code"><input class="field" id="gId" placeholder="Client ID: …apps.googleusercontent.com" value="${esc(info.googleId || '')}"><input class="field" id="gSec" type="password" placeholder="Client secret: GOCSPX-…"><button class="btn" id="gSave">Lưu</button></div>
        <p class="muted" style="font-size:12.5px">Giáo viên đăng nhập bằng Google: quản trị viên gắn <b>email Google</b> cho từng tài khoản ở Quản trị › Giáo viên.</p></div>` : ''}`;
    $('#arCopy') && ($('#arCopy').onclick = () => { navigator.clipboard.writeText(info.share); toast('Đã sao chép mã kết nối'); });
    $('#arTest').onclick = async () => { $('#arTest').disabled = true; const r = await IC().cloudTest(); $('#arTest').disabled = false; toast(r.ok ? 'Kết nối Firebase tốt' : r.msg); };
    if ($('#arRules2')) { IC().cloudRules().then((r) => { const t = $('#arRules2'); if (t) t.value = r; }); $('#arCopyRules2').onclick = () => { navigator.clipboard.writeText($('#arRules2').value); toast('Đã sao chép luật – dán vào Firebase › Rules › Publish'); }; }
    $('#arOff') && ($('#arOff').onclick = async () => { await IC().cloudClear(); cloudCard(); });
    $('#gSave') && ($('#gSave').onclick = async () => { const r = await IC().cloudGoogle($('#gId').value, $('#gSec').value); if (!r.ok) return toast(r.msg, 4000); toast(r.google ? '✅ Đã bật đăng nhập Google – nhớ phát lại mã kết nối mới cho học sinh' : 'Đã tắt đăng nhập Google', 4500); cloudCard(); });
    $('#arWorld') && ($('#arWorld').onchange = async (e) => { await IC().cloudWorld(e.target.checked); cloudCard(); toast(e.target.checked ? 'Đã bật gặp nhau qua Internet' : 'Đã tắt gặp nhau qua Internet'); });
    return;
  }
  box.innerHTML = `<div class="arcl-h"><span class="arcl-ico">${ico('globe', 26)}</span><div><h3>Thi qua Internet <span class="muted" style="font-weight:600">– miễn phí, không bắt buộc</span></h3>
    <p class="muted">Hiện Đấu trường chỉ chạy trong mạng LAN của phòng máy. Muốn học sinh ở nhà cũng vào thi được, thầy cô tạo một dự án <b>Firebase</b> (gói Spark miễn phí, không cần thẻ) rồi dán đoạn cấu hình vào đây.</p></div></div>
    <details class="arcl-guide"><summary>Hướng dẫn 5 bước (khoảng 10 phút)</summary><ol>
      <li>Vào <b>console.firebase.google.com</b> bằng tài khoản Google → <b>Tạo dự án</b> (có thể tắt Google Analytics).</li>
      <li>Menu <b>Build → Authentication</b> → <b>Get started</b> → thẻ <b>Sign-in method</b> → bật <b>Anonymous</b> (Ẩn danh).</li>
      <li>Menu <b>Build → Realtime Database</b> → <b>Create database</b> → chọn vị trí <b>Singapore</b> → chọn <b>Start in locked mode</b>.</li>
      <li>Thẻ <b>Rules</b> của Realtime Database → xoá hết, dán đoạn quy tắc bên dưới → <b>Publish</b>.<div class="arcl-code"><textarea class="field" readonly id="arRules" rows="3"></textarea><button class="btn" id="arCopyRules">Sao chép quy tắc</button></div></li>
      <li>Biểu tượng ⚙️ <b>Project settings</b> → mục <b>Your apps</b> → bấm biểu tượng <b>&lt;/&gt;</b> (Web) → đặt tên bất kì → <b>Register app</b> → sao chép cả đoạn <code>const firebaseConfig = {…}</code> và dán vào ô dưới.</li>
    </ol></details>
    <textarea class="field" id="arCfg" rows="5" placeholder="const firebaseConfig = {&#10;  apiKey: &quot;…&quot;,&#10;  databaseURL: &quot;https://…firebasedatabase.app&quot;,&#10;  …&#10;};"></textarea>
    <div class="arcl-btns"><button class="btn red" id="arSave">Lưu và kiểm tra</button><span class="err" id="arCfgErr"></span></div>`;
  IC().cloudRules().then((r) => { const t = $('#arRules'); if (t) t.value = r; });
  $('#arCopyRules').onclick = () => { navigator.clipboard.writeText($('#arRules').value); toast('Đã sao chép quy tắc'); };
  $('#arSave').onclick = async () => {
    const b = $('#arSave'); b.disabled = true; b.textContent = 'Đang kiểm tra…'; $('#arCfgErr').textContent = '';
    const r = await IC().cloudSet($('#arCfg').value);
    b.disabled = false; b.textContent = 'Lưu và kiểm tra';
    if (!r.ok) { $('#arCfgErr').textContent = r.msg; return; }
    toast('✅ Đã bật thi qua Internet'); cloudCard();
  };
}
// thoát toàn màn hình bằng Esc → hiện lại thanh bên
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('arproj'); });
