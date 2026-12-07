// 💻 Hacker – lối chơi như Crypto Hack (Blooket): chọn mật khẩu bí mật → tự trả lời theo tốc độ riêng →
// đúng thì mở 1 trong 3 ổ dữ liệu (₿ · nhân ₿ · trống · lượt HACK) → HACK: chọn bạn, đoán 1 trong 3 mật khẩu,
// đúng lấy ₿ của bạn, sai thì loại được mật khẩu đó. Bị hack phải sửa máy (hạ nhiệt · nối cáp · tải tệp) mới chơi tiếp.
// Máy chủ phòng giữ ₿ và mật khẩu; file này lo giao diện và phần chơi trên máy mỗi bạn.

export const PW = [['CÁ VOI', '🐳'], ['MÈO CON', '🐱'], ['TÊN LỬA', '🚀'], ['BÁNH MÌ', '🥖'], ['SAO BĂNG', '🌠'], ['RỒNG LỬA', '🐉'], ['CẦU VỒNG', '🌈'], ['ROBOT', '🤖'], ['XE TĂNG', '🛡️'], ['HOA SEN', '🪷'], ['KIM CƯƠNG', '💎'], ['CHUỐI', '🍌']];
export const PW_WORDS = PW.map((p) => p[0]);
const icon = (w) => (PW.find((p) => p[0] === w) || ['', '🔑'])[1];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const OPT_C = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'], OPT_S = ['▲', '◆', '●', '■'];

// phần thưởng trong ổ dữ liệu
export function roll() {
  const r = Math.random();
  if (r < 0.45) return { t: 'add', v: [15, 20, 25, 30, 40, 50, 75, 100][Math.floor(Math.random() * 8)] };
  if (r < 0.55) return { t: 'mul', v: 2 }; if (r < 0.6) return { t: 'mul', v: 3 };
  if (r < 0.75) return { t: 'none' }; return { t: 'hack' };
}
const rwIcon = (r) => (r.t === 'add' ? '🪙' : r.t === 'mul' ? '⚡' : r.t === 'hack' ? '💻' : '🕳️');
const rwText = (r) => (r.t === 'add' ? `+${r.v} ₿` : r.t === 'mul' ? `×${r.v} ₿` : r.t === 'hack' ? 'HACK!' : 'Trống');

// ---------- bị hack: một nhiệm vụ sửa máy ngẫu nhiên; trả về hàm dừng ----------
export function repair(el, sfx, done) {
  const stop = []; [cool, cables, files][Math.floor(Math.random() * 3)](el, () => { stop.forEach((f) => f()); done(); }, sfx, stop);
  return () => stop.forEach((f) => f());
}
function cool(el, done, sfx, stop) { // nhấn quạt liên tục để hạ nhiệt độ xuống dưới 40°C
  let t = 96; el.innerHTML = `<h3>🌡️ Hạ nhiệt độ hệ thống</h3><p>Bấm quạt liên tục tới khi nhiệt độ dưới <b>40°C</b></p><div class="hk-therm"><i></i><b></b></div><button class="hk-fan">🌀 Bật quạt</button>`;
  const bar = el.querySelector('.hk-therm i'), tx = el.querySelector('.hk-therm b'), fan = el.querySelector('.hk-fan');
  const draw = () => { bar.style.width = t + '%'; bar.style.background = t > 70 ? '#ff3b30' : t > 45 ? '#ff9500' : '#34c759'; tx.textContent = Math.round(t) + '°C'; };
  const iv = setInterval(() => { t = Math.min(99, t + 1.2); draw(); }, 250); stop.push(() => clearInterval(iv));
  fan.onclick = () => { t -= 7; fan.classList.remove('spin'); void fan.offsetWidth; fan.classList.add('spin'); draw(); if (t <= 40) { clearInterval(iv); done(); } };
  draw();
}
function cables(el, done, sfx) { // nối dây cùng màu: bấm đầu dây trái rồi cổng phải
  const cs = ['#ff3b30', '#0a84ff', '#ffcc00', '#34c759'], R = shuffle([0, 1, 2, 3]); let sel = -1, left = 4;
  el.innerHTML = `<h3>🔌 Nối lại dây cáp</h3><p>Bấm một đầu dây bên trái, rồi bấm cổng <b>cùng màu</b> bên phải</p>
    <div class="hk-cab"><div>${cs.map((c, i) => `<button data-l="${i}" style="--c:${c}"></button>`).join('')}</div><div>${R.map((i) => `<button data-r="${i}" style="--c:${cs[i]}"></button>`).join('')}</div></div>`;
  el.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { el.querySelectorAll('[data-l]').forEach((x) => x.classList.remove('sel')); sel = +b.dataset.l; b.classList.add('sel'); }));
  el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => {
    if (sel < 0) return; const ok = +b.dataset.r === sel;
    if (ok) { b.classList.add('done'); el.querySelector(`[data-l="${sel}"]`).classList.add('done'); el.querySelector(`[data-l="${sel}"]`).disabled = b.disabled = true; sel = -1; if (--left === 0) done(); }
    else { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); }
  }));
}
function files(el, done, sfx) { // bấm từng tệp để tải lại lên máy
  const F = ['📄', '🖼️', '🎵', '📊', '📁', '🎬']; let left = F.length;
  el.innerHTML = `<h3>📤 Tải lại tệp bị mất</h3><p>Bấm vào từng tệp để tải lên lại</p><div class="hk-files">${F.map((f, i) => `<button data-f="${i}" style="left:${8 + ((i * 37) % 80)}%;top:${10 + ((i * 53) % 60)}%">${f}</button>`).join('')}</div><div class="hk-up"><i></i></div>`;
  const bar = el.querySelector('.hk-up i');
  el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { b.classList.add('go'); b.disabled = true; left--; bar.style.width = ((F.length - left) / F.length) * 100 + '%'; sfx('pop'); if (!left) setTimeout(done, 400); }));
}


// o: { pool, myId, look(id), portrait(look,size), esc, send(msg), sfx(name), exit() }
export function createHackPlay(root, o) {
  const { esc } = o;
  root.innerHTML = `<div class="hk-top"><button class="md-btn" data-exit>← Rời phòng</button><b class="hk-logo">💻 HACKER</b><span class="hk-time"></span></div>
    <div class="hk-main"><aside class="hk-me"></aside><section class="hk-stage"><div class="hk-c"></div><div class="hk-rec" hidden></div></section><aside class="hk-board"><h4>🏆 Bảng ₿</h4><ol></ol></aside></div>`;
  const $ = (s) => root.querySelector(s), C = $('.hk-c'), REC = $('.hk-rec');
  root.querySelector('[data-exit]').onclick = () => o.exit();
  let stopRepair = () => {}, sub = 'pick', myPw = '', order = shuffle(o.pool.map((_, i) => i)), qp = 0, cur = null, wait = null, timer = 0, lastSc = null, rm = null;
  const later = (ms, fn) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  function view(html, cls = '') { C.className = 'hk-c ' + cls; C.innerHTML = html; }
  // ---------- 1. chọn mật khẩu ----------
  function pick() {
    sub = 'pick'; const opts = shuffle(PW).slice(0, 6);
    view(`<div class="hk-h"><small>BƯỚC 1</small><h2>Chọn mật khẩu bí mật của em</h2><p>Bạn khác phải đoán đúng mật khẩu này mới hack được em – đừng nói cho ai biết nhé!</p></div>
      <div class="hk-pws">${opts.map(([w, i]) => `<button data-w="${esc(w)}"><i>${i}</i><b>${esc(w)}</b></button>`).join('')}</div>`, 'in');
    C.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { myPw = b.dataset.w; o.send({ k: 'pw', w: myPw }); o.sfx('star'); drawMe(); next(); }));
  }
  // ---------- 2. câu hỏi ----------
  function next() {
    sub = 'q'; if (qp >= order.length) { order = shuffle(order); qp = 0; } cur = o.pool[order[qp++]];
    view(`<div class="hk-q">${esc(cur.q)}</div><div class="md-opts n${cur.o.length}">${cur.o.map((x, i) => `<button data-o="${i}" style="--c:${OPT_C[i]}"><i>${OPT_S[i]}</i>${esc(x)}</button>`).join('')}</div>`, 'in');
    C.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => answer(+b.dataset.o)));
  }
  function answer(i) {
    if (sub !== 'q') return; sub = 'fb'; const ok = i === cur.a;
    C.querySelectorAll('[data-o]').forEach((b) => { b.disabled = true; b.classList.add(+b.dataset.o === cur.a ? 'ok' : +b.dataset.o === i ? 'no' : 'dim'); });
    C.insertAdjacentHTML('beforeend', `<div class="hk-fb ${ok ? 'ok' : 'no'}">${ok ? '✅ Chính xác! Mở ổ dữ liệu…' : '❌ Chưa đúng – đáp án: <b>' + esc(cur.o[cur.a]) + '</b>'}</div>`);
    o.sfx(ok ? 'star' : 'pop'); later(ok ? 800 : 2000, ok ? chests : next);
  }
  // ---------- 3. mở 1 trong 3 ổ dữ liệu ----------
  function chests() {
    sub = 'chest'; const rw = [roll(), roll(), roll()];
    view(`<div class="hk-h"><h2>Chọn 1 ổ dữ liệu</h2><p>Bên trong có thể là ₿, bộ nhân ₿, ổ trống… hoặc một lượt <b>HACK</b>!</p></div>
      <div class="hk-drives">${rw.map((_, i) => `<button data-d="${i}"><div class="hk-card"><div class="f"><i>💾</i><b>Ổ ${'ABC'[i]}</b><span class="led"></span></div><div class="b"></div></div></button>`).join('')}</div>`, 'in');
    C.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => {
      if (sub !== 'chest') return; sub = 'open'; const k = +b.dataset.d, r = rw[k];
      C.querySelectorAll('[data-d]').forEach((x) => { const j = +x.dataset.d, rr = rw[j]; x.disabled = true; x.querySelector('.b').innerHTML = `<i>${rwIcon(rr)}</i><b>${rwText(rr)}</b>`; x.querySelector('.b').className = 'b t-' + rr.t; setTimeout(() => x.classList.add('flip', j === k ? 'mine' : 'other'), j === k ? 0 : 450); });
      if (r.t === 'add' || r.t === 'mul') o.send({ k: 'op', t: r.t, v: r.v });
      o.sfx(r.t === 'none' ? 'pop' : 'star');
      C.insertAdjacentHTML('beforeend', `<div class="hk-fb ${r.t === 'none' ? 'no' : 'ok'}">${r.t === 'add' ? `🪙 Nhận ${r.v} ₿!` : r.t === 'mul' ? `⚡ Nhân ${r.v} số ₿ của em!` : r.t === 'hack' ? '💻 Lượt HACK – chọn mục tiêu!' : '🕳️ Ổ trống trơn…'}</div>`);
      later(1700, r.t === 'hack' ? targets : next);
    }));
  }
  // ---------- 4. chọn bạn để hack ----------
  function targets() {
    sub = 'target'; const list = (rm ? rm.P : []).filter((p) => p[0] !== o.myId).sort((a, b) => b[2] - a[2]);
    view(`<div class="hk-h"><small>LƯỢT HACK</small><h2>Chọn máy muốn xâm nhập</h2><p>Bạn càng nhiều ₿ thì lấy được càng nhiều!</p></div>
      <div class="hk-tg">${list.map((p) => `<button data-p="${esc(p[0])}">${o.portrait(o.look(p[0]), 54)}<b>${esc(p[1])}</b><span>${p[2]} ₿</span></button>`).join('') || '<p>Chưa có bạn nào để hack.</p>'}</div>
      <button class="hk-skip">Bỏ qua ›</button>`, 'in');
    C.querySelector('.hk-skip').onclick = next;
    C.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { sub = 'wait'; connecting(b.querySelector('b').textContent); o.send({ k: 'hk', p: b.dataset.p }); }));
  }
  let connAt = 0; // giữ màn "đang xâm nhập" tối thiểu một lúc cho hồi hộp, kể cả khi chủ phòng trả lời ngay
  const after = (ms, fn) => setTimeout(fn, Math.max(0, ms - (Date.now() - connAt)));
  function connecting(name) { connAt = Date.now();
    view(`<div class="hk-term"><p>&gt; ping máy của <b>${esc(name)}</b>…</p><p>&gt; dò cổng 443… <i>mở</i></p><p>&gt; tải danh sách mật khẩu…</p><span class="hk-bar"><i></i></span></div>`, 'in');
    wait = setTimeout(() => { if (sub === 'wait') { o.sfx('pop'); next(); } }, 8000); // mất kết nối với chủ phòng
  }
  // ---------- 5. đoán mật khẩu ----------
  function guess(m) {
    clearTimeout(wait); if (!m.o) return next();
    sub = 'guess';
    view(`<div class="hk-h"><small>XÂM NHẬP MÁY CỦA</small><h2>${esc(m.nm)}</h2><p>Mật khẩu là gì? Chỉ 1 trong 3 là đúng.</p></div>
      <div class="hk-pws g">${m.o.map((w) => `<button data-w="${esc(w)}"><i>${icon(w)}</i><b>${esc(w)}</b></button>`).join('')}</div>`, 'in');
    C.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { if (sub !== 'guess') return; sub = 'wait'; C.querySelectorAll('[data-w]').forEach((x) => (x.disabled = true)); b.classList.add('pick'); connAt = Date.now(); C.insertAdjacentHTML('beforeend', '<div class="hk-fb wait">🔐 Đang thử mật khẩu…</div>'); wait = setTimeout(() => sub === 'wait' && next(), 8000); o.send({ k: 'hg', p: m.p, w: b.dataset.w }); }));
  }
  function result(m) {
    clearTimeout(wait); sub = 'res'; o.sfx(m.ok ? 'star' : 'pop');
    view(m.ok ? `<div class="hk-res ok"><i>🔓</i><h2>XÂM NHẬP THÀNH CÔNG!</h2><p>Em lấy được <b>${m.n} ₿</b> của ${esc(m.nm)}</p></div>`
      : `<div class="hk-res no"><i>🔒</i><h2>SAI MẬT KHẨU</h2><p><b>${icon(m.w)} ${esc(m.w)}</b> không phải mật khẩu của ${esc(m.nm)} – nhớ để lần sau loại trừ nhé!</p></div>`, 'in');
    later(2000, next);
  }
  // ---------- 6. bị hack: phải sửa máy rồi mới chơi tiếp ----------
  function hacked(m) {
    o.sfx('pop'); root.classList.add('glitch'); setTimeout(() => root.classList.remove('glitch'), 900);
    stopRepair();
    REC.hidden = false; REC.innerHTML = `<div class="hk-alert"><i>⚠️</i><div><b>MÁY EM BỊ HACK!</b><span>${esc(m.nm)} đã lấy mất ${m.n} ₿ – sửa máy để chơi tiếp</span></div></div><div class="hk-task"></div>`;
    stopRepair = repair(REC.querySelector('.hk-task'), o.sfx, () => { o.sfx('star'); REC.hidden = true; REC.innerHTML = ''; });
  }
  // ---------- khung bên trái (em) & bảng ₿ bên phải ----------
  function drawMe() {
    const me = rm && rm.P.find((p) => p[0] === o.myId), sc = me ? me[2] : 0, rank = rm ? rm.P.slice().sort((a, b) => b[2] - a[2]).findIndex((p) => p[0] === o.myId) + 1 : 1;
    if (lastSc !== null && sc !== lastSc) { const d = sc - lastSc, f = document.createElement('div'); f.className = 'hk-float ' + (d > 0 ? 'up' : 'down'); f.textContent = (d > 0 ? '+' : '') + d + ' ₿'; $('.hk-me').appendChild(f); setTimeout(() => f.remove(), 1400); }
    lastSc = sc;
    $('.hk-me').querySelector('.hk-mc') ? 0 : ($('.hk-me').innerHTML = `<div class="hk-mc"></div>`);
    $('.hk-mc').innerHTML = `${o.portrait(o.look(o.myId), 72)}<b class="nm">${esc(o.name)}</b><div class="hk-coin"><small>CRYPTO CỦA EM</small><b>${sc}</b><i>₿</i></div><div class="hk-rank">Hạng <b>${rank || '–'}</b>/${rm ? rm.P.length : 1}</div>
      <div class="hk-mypw"><small>🔑 MẬT KHẨU</small>${myPw ? `<b>${icon(myPw)} ${esc(myPw)}</b>` : '<em>chưa chọn</em>'}</div>`;
  }
  return {
    tick(r) {
      rm = r; const s = Math.max(0, r.e || 0); $('.hk-time').textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('.hk-time').classList.toggle('low', s <= 30);
      drawMe();
      $('.hk-board ol').innerHTML = r.P.slice().sort((a, b) => b[2] - a[2]).map((p, i) => `<li class="${p[0] === o.myId ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1}</span>${o.portrait(o.look(p[0]), 30)}<b>${esc(p[1])}</b><i>${p[2]}</i></li>`).join('');
    },
    onMsg(m) { if (m.t === 'o' && sub === 'wait') { clearTimeout(wait); after(1500, () => sub === 'wait' && guess(m)); } else if (m.t === 'r') { clearTimeout(wait); after(1000, () => result(m)); } else if (m.t === 'v') hacked(m); },
    start() { pick(); },
    dispose() { clearTimeout(timer); clearTimeout(wait); stopRepair(); root.innerHTML = ''; },
  };
}
