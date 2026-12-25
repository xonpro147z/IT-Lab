// 🧟 Chặn Zombie (luyện một mình) – kiểu làn đường Plants vs. Zombies + nâng cấp kiểu Tower Defense. Tự vẽ, không dùng ảnh/emoji cho nhân vật.
// 4 làn = 4 phương án A–D. Đúng: cả hàng phòng thủ bắn (làn được chọn bắn đôi), +năng lượng. Sai/hết giờ: zombie lao lên, căn cứ mất máu.
// Bảng câu hỏi + đáp án là HTML cố định phía trên (tự xuống dòng, không cắt chữ); chiến trường là 1 canvas, sprite vẽ sẵn 1 lần (atlas).
// zombieGame({ shell, C, shuffle, esc }, src) – shell = soloShell(...) của modes.js
import { createKeys } from './keys.js';
const L = ['A', 'B', 'C', 'D'], BASE_X = 0.17, WAVES = 5;
// loại zombie: tốc độ (bề ngang sân/giây), máu, sát thương căn cứ – hình dáng khác hẳn nhau, không liên quan đáp án
const ZT = { walk: { spd: 0.024, hp: 2, dmg: 10, s: 1, name: 'Zombie thường' }, fast: { spd: 0.048, hp: 1, dmg: 8, s: 0.88, name: 'Zombie nhanh' }, tank: { spd: 0.014, hp: 5, dmg: 15, s: 1.08, name: 'Zombie giáp' }, boss: { spd: 0.011, hp: 3, dmg: 40, s: 1.5, name: 'Trùm Virus' } };
const UP = { power: { n: 'Tăng sức mạnh', d: 'Mỗi phát bắn +1 sát thương', c: [30, 60, 90] }, shield: { n: 'Khiên căn cứ', d: 'Chặn 30 sát thương', c: [25] }, slow: { n: 'Làm chậm', d: 'Zombie chậm 50% trong 15 giây', c: [20] }, heal: { n: 'Hồi phục', d: '+30 máu căn cứ', c: [30] }, robot: { n: 'Robot phòng thủ', d: 'Tự bắn mỗi 3 giây ở mọi làn', c: [60] } };
const WAVE = (n) => { const k = ['walk', 'walk', 'walk']; if (n >= 2) k.push('fast', 'fast'); if (n >= 3) k.push('tank', 'walk'); if (n >= 4) k.push('fast', 'tank', 'walk'); if (n >= 5) k.push('tank', 'fast'); return k; };

// ---------- sprite: vẽ 1 lần vào canvas nhỏ, sau đó chỉ drawImage ----------
function mk(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function zombieSprite(type, fr) { // 120×150, chân ở (60,146), quay mặt sang trái
  const sw = [0.35, 0.1, -0.35, 0.1][fr];
  return mk(120, 150, (g) => {
    const skin = { walk: '#8bc34a', fast: '#aed581', tank: '#7cb342', boss: '#9575cd' }[type], shirt = { walk: '#5c6bc0', fast: '#ff7043', tank: '#78909c', boss: '#4527a0' }[type];
    g.lineCap = 'round'; g.strokeStyle = '#2e3b2a'; g.lineWidth = 3;
    const leg = (x, a) => { g.save(); g.translate(x, 104); g.rotate(a); g.fillStyle = type === 'tank' ? '#546e7a' : '#5d4037'; rr(g, -7, 0, 14, 36, 6); g.fillStyle = '#3e2723'; rr(g, -12, 32, 22, 9, 4); g.restore(); };
    leg(68, -sw); leg(52, sw);
    g.fillStyle = shirt; rr(g, 34, 62, 52, 48, 14); // thân
    if (type === 'walk') { g.fillStyle = '#3949ab'; g.beginPath(); g.moveTo(34, 100); g.lineTo(44, 110); g.lineTo(54, 100); g.lineTo(64, 110); g.lineTo(74, 100); g.lineTo(86, 110); g.lineTo(86, 96); g.lineTo(34, 96); g.fill(); } // áo rách
    if (type === 'tank') { g.fillStyle = '#b0bec5'; rr(g, 38, 66, 44, 34, 8); g.fillStyle = '#90a4ae'; for (let i = 0; i < 3; i++) rr(g, 44 + i * 12, 72, 6, 22, 3); } // giáp ngực
    if (type === 'boss') { g.fillStyle = '#ffca28'; g.font = '900 22px system-ui'; g.textAlign = 'center'; g.fillText('BUG', 60, 94); }
    g.fillStyle = skin; const arm = (y, a) => { g.save(); g.translate(40, y); g.rotate(a); rr(g, -38, -6, 40, 13, 6); g.restore(); };
    arm(72, 0.12 + sw * 0.25); arm(84, -0.05 - sw * 0.25); // hai tay giơ về phía trước
    g.fillStyle = skin; g.beginPath(); g.arc(60, 40, 28, 0, 7); g.fill(); // đầu
    g.fillStyle = '#fff'; g.beginPath(); g.arc(46, 36, 9, 0, 7); g.arc(66, 38, 6, 0, 7); g.fill();
    g.fillStyle = '#c62828'; g.beginPath(); g.arc(44, 37, 4, 0, 7); g.arc(65, 39, 3, 0, 7); g.fill();
    g.fillStyle = '#33691e'; rr(g, 40, 52, 24, 6, 3); g.fillStyle = '#fff'; g.fillRect(44, 52, 4, 4); g.fillRect(54, 52, 4, 4); // miệng
    if (type === 'fast') { g.fillStyle = '#f4511e'; g.beginPath(); g.ellipse(60, 18, 30, 10, 0, Math.PI, 0); g.fill(); rr(g, 20, 16, 24, 6, 3); } // mũ lưỡi trai
    if (type === 'tank') { g.fillStyle = '#90a4ae'; g.beginPath(); g.ellipse(60, 22, 32, 24, 0, Math.PI, 0); g.fill(); g.fillStyle = '#607d8b'; rr(g, 26, 18, 68, 8, 4); } // mũ sắt
    if (type === 'boss') { g.fillStyle = '#ffca28'; g.beginPath(); g.moveTo(36, 16); g.lineTo(42, 0); g.lineTo(52, 12); g.lineTo(60, -2); g.lineTo(68, 12); g.lineTo(78, 0); g.lineTo(84, 16); g.fill(); } // vương miện
  });
}
function kidSprite(fire) { // học sinh IT-Lab cầm laptop bắn "gói dữ liệu", 110×130 quay sang phải
  return mk(110, 130, (g) => {
    g.fillStyle = '#37474f'; rr(g, 38, 92, 13, 34, 5); rr(g, 56, 92, 13, 34, 5); // chân
    g.fillStyle = '#1e88e5'; rr(g, 30, 52, 48, 46, 14); g.fillStyle = '#fff'; g.font = '800 12px system-ui'; g.textAlign = 'center'; g.fillText('IT', 54, 80); // áo IT-Lab
    g.fillStyle = '#ffcc80'; g.beginPath(); g.arc(54, 32, 22, 0, 7); g.fill(); g.fillStyle = '#4e342e'; g.beginPath(); g.ellipse(54, 16, 23, 9, 0, Math.PI, 0); g.fill(); g.fillRect(31, 14, 46, 5); // đầu, tóc
    g.fillStyle = '#263238'; g.beginPath(); g.arc(61, 32, 3, 0, 7); g.arc(70, 32, 3, 0, 7); g.fill();
    g.save(); g.translate(fire ? 70 : 66, 66); g.rotate(fire ? -0.25 : 0); g.fillStyle = '#455a64'; rr(g, 0, 0, 34, 22, 3); g.fillStyle = fire ? '#80deea' : '#4fc3f7'; rr(g, 3, 3, 28, 15, 2); g.restore(); // laptop
    g.fillStyle = '#ffcc80'; rr(g, 60, 70, 16, 9, 4);
    if (fire) { g.fillStyle = 'rgba(128,222,234,.7)'; g.beginPath(); g.arc(104, 72, 8, 0, 7); g.fill(); }
  });
}
function robotSprite() { return mk(80, 80, (g) => { g.fillStyle = '#b0bec5'; rr(g, 14, 26, 52, 40, 10); g.fillStyle = '#546e7a'; rr(g, 20, 34, 40, 16, 6); g.fillStyle = '#76ff03'; g.beginPath(); g.arc(32, 42, 5, 0, 7); g.arc(48, 42, 5, 0, 7); g.fill(); g.strokeStyle = '#78909c'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 26); g.lineTo(40, 10); g.stroke(); g.fillStyle = '#ff5252'; g.beginPath(); g.arc(40, 8, 5, 0, 7); g.fill(); g.fillStyle = '#607d8b'; rr(g, 18, 66, 16, 10, 4); rr(g, 46, 66, 16, 10, 4); }); }
let ATLAS = null; // dùng chung giữa các lần chơi
function atlas() { if (!ATLAS) { ATLAS = { z: {}, kid: [kidSprite(0), kidSprite(1)], robot: robotSprite() }; for (const t in ZT) ATLAS.z[t] = [0, 1, 2, 3].map((f) => zombieSprite(t, f)); } return ATLAS; }

export function zombieGame({ shell: sh, C, shuffle, deal, note, esc, meme = () => {} }, src) {
  const pool = src.pool.filter((q) => q.o && q.o.length >= 2 && q.o.length <= 4);
  if (pool.length < 3) { sh.close(); return C.toast('Bộ câu hỏi này chưa đủ câu 2–4 đáp án cho Chặn Zombie.'); }
  const A = atlas(), low = !!(globalThis.THL_LOW || globalThis.THL_TINY);
  sh.body.innerHTML = `<div class="zd noq"><div class="zd-q"><div class="zd-qh"><span class="zd-qn"></span><span class="zd-read"></span></div><div class="zd-qt"></div><div class="zd-tb"><i></i></div><div class="zd-opts"></div></div>
    <div class="zd-hud"><span class="zd-hp"><b>Căn cứ</b><i><u></u></i><em></em></span><span class="zd-wave"></span><span class="zd-en"></span><span class="zd-sc"></span><span class="zd-fx"></span></div>
    <div class="zd-field"><canvas></canvas><div class="zd-ov"></div></div></div>`;
  const $ = (s) => sh.body.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), ov = $('.zd-ov');
  const S = { hp: 100, shield: 0, power: 1, robot: 0, slowT: 0, energy: 0, score: 0, wave: 0, phase: 'guide', streak: 0, ok: 0, n: 0, res: new Map(), review: false };
  let zs = [], shots = [], puffs = [], spawnQ = [], spawnT = 0, robotT = 0, fireT = [0, 0, 0, 0], shake = 0;
  let qTok = 0, deck = deal(pool), qi = -1, q = null, qState = null, timers = [], raf = 0, last = performance.now(), gate = 0, W = 0, H = 0, bg = null, dpr = 1;
  const later = (ms, f) => { const t = setTimeout(f, ms); timers.push(t); };
  // ---------- câu hỏi ----------
  function nextQ() {
    if (S.phase !== 'wave' && !S.review) return;
    qTok++; if (S.review && S.n >= S.reviewEnd) return results();
    qi++; if (qi >= deck.length) { deck = deal(pool); qi = 0; }
    q = deck[qi]; S.n++; $('.zd').classList.remove('noq');
    const len = (q.q + q.o.join(' ')).length, read = Math.max(3, Math.min(10, len / 18)); // câu dài: được đọc lâu hơn, zombie đi chậm trong lúc đọc
    qState = { done: false, readUntil: performance.now() + read * 1000, until: performance.now() + (read + 20) * 1000 };
    $('.zd-qn').textContent = S.review ? `Ôn tập · câu ${S.n}` : `Câu ${S.n}`;
    $('.zd-qt').textContent = q.q;
    $('.zd-opts').innerHTML = q.o.map((o, i) => `<button data-o="${i}"><b>${L[i]}</b><span>${esc(o)}</span></button>`).join('');
    sh.body.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => answer(+b.dataset.o)));
  }
  function answer(i) {
    if (!q || !qState || qState.done || (S.phase !== 'wave' && !S.review) || i >= q.o.length) return;
    qState.done = true; const ok = i === q.a; // mỗi câu chỉ tính 1 lần
    if (!S.res.has(q)) { S.res.set(q, { ok, pick: i }); note(q, ok); } if (ok) S.ok++; meme(ok);
    sh.body.querySelectorAll('[data-o]').forEach((b) => { const k = +b.dataset.o; b.disabled = true; b.classList.toggle('good', k === q.a); b.classList.toggle('bad', k === i && !ok); });
    if (ok) {
      S.streak++; const e = 10 + Math.min(10, S.streak * 2); S.energy += e; S.score += 100 + S.streak * 10; say(`✔ Chính xác! +${e} ⚡`, 'ok'); C.audio && C.audio.sfx('star');
      for (let l = 0; l < 4; l++) fire(l, l === i ? 2 : 1); // cả hàng bắn, làn em chọn bắn đôi
      const boss = zs.find((z) => z.t === 'boss' && !z.dead); if (boss) { boss.hp--; boss.hit = 0.3; if (boss.hp <= 0) kill(boss); else say(`Trùm Virus còn ${boss.hp} câu đúng nữa!`, 'ok'); }
    } else {
      S.streak = 0; say(i < 0 ? '⏰ Hết giờ! Zombie lao lên' : '✘ Chưa đúng – zombie lao lên!', 'bad'); C.audio && C.audio.sfx('pop');
      if (!S.review) { zs.forEach((z) => !z.dead && (z.x -= 0.06)); hurt(5); }
    }
    const t = qTok; later(ok ? 1100 : 2200, () => t === qTok && nextQ()); // đợt mới đã ra câu khác thì bỏ
  }
  function say(t, k) { const fx = $('.zd-fx'); fx.textContent = t; fx.className = 'zd-fx ' + k; clearTimeout(say.t); say.t = setTimeout(() => (fx.textContent = ''), 1800); }
  function hurt(d) { const a = Math.min(S.shield, d); S.shield -= a; S.hp = Math.max(0, S.hp - (d - a)); if (d - a > 0) shake = 0.35; if (S.hp <= 0 && S.phase === 'wave') lose(); }
  // ---------- chiến đấu ----------
  function fire(l, mult) { fireT[l] = 0.25; shots.push({ l, x: BASE_X + 0.03, d: S.power * mult, big: mult > 1 }); }
  function kill(z) { z.dead = true; z.deadT = 0; S.score += z.t === 'boss' ? 500 : 50; puffs.push({ l: z.l, x: z.x, t: 0 }); }
  function startWave() {
    S.wave++; S.phase = 'wave'; ov.innerHTML = ''; ov.className = 'zd-ov';
    spawnQ = shuffle(WAVE(S.wave)); if (S.wave === 3 || S.wave === 5) spawnQ.push('boss'); spawnT = 2;
    say(S.wave === 3 || S.wave === 5 ? `Đợt ${S.wave}: có TRÙM VIRUS – cần chuỗi câu đúng!` : `Đợt ${S.wave} bắt đầu!`, 'ok'); nextQ();
  }
  function spawn(t) { const T = ZT[t]; zs.push({ t, l: Math.floor(Math.random() * 4), x: 1.04, hp: T.hp, max: T.hp, fr: Math.random() * 4, hit: 0, dead: false }); }
  function endWave() {
    S.phase = 'break'; q = null; qState = null; $('.zd').classList.add('noq'); $('.zd-opts').innerHTML = ''; $('.zd-qt').textContent = ''; $('.zd-qn').textContent = ''; $('.zd-read').textContent = ''; $('.zd-tb i').style.width = '0';
    if (S.wave >= WAVES) return win();
    shop();
  }
  function shop() {
    const lv = (k) => (k === 'power' ? S.power - 1 : k === 'robot' ? S.robot : 0);
    ov.className = 'zd-ov show'; ov.innerHTML = `<div class="zd-card"><h2>🛠️ Nghỉ giữa đợt ${S.wave}/${WAVES}</h2><p>Dùng ⚡ <b>${S.energy}</b> năng lượng để nâng cấp phòng thủ.</p><div class="zd-shop">${Object.entries(UP).map(([k, u]) => { const c = u.c[lv(k)]; return `<button data-u="${k}" ${c === undefined || S.energy < c ? 'disabled' : ''}><b>${u.n}</b><small>${u.d}</small><span>${c === undefined ? 'TỐI ĐA' : c + ' ⚡'}</span></button>`; }).join('')}</div><button class="btn red" data-go>Bắt đầu đợt ${S.wave + 1} ›</button></div>`;
    ov.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => { const k = b.dataset.u, c = UP[k].c[lv(k)]; if (c === undefined || S.energy < c) return; S.energy -= c; if (k === 'power') S.power++; if (k === 'shield') S.shield += 30; if (k === 'slow') S.slowT = 15; if (k === 'heal') S.hp = Math.min(100, S.hp + 30); if (k === 'robot') S.robot = 1; C.audio && C.audio.sfx('pop'); shop(); }));
    ov.querySelector('[data-go]').onclick = startWave;
  }
  function win() { S.phase = 'end'; results('🏆 Chiến thắng! Căn cứ IT-Lab an toàn'); }
  function lose() {
    S.phase = 'lost'; q = null; zs = []; shots = [];
    ov.className = 'zd-ov show'; ov.innerHTML = `<div class="zd-card"><h2>💥 Căn cứ đã thất thủ ở đợt ${S.wave}</h2><p>Em có thể ôn tiếp các câu hỏi (không còn zombie) hoặc xem kết quả ngay.</p><div class="zd-row"><button class="btn" data-rv>📘 Tiếp tục ôn tập</button><button class="btn red" data-end>Xem kết quả</button></div></div>`;
    ov.querySelector('[data-rv]').onclick = () => { S.review = true; S.reviewEnd = S.n + Math.min(10, pool.length); ov.className = 'zd-ov'; ov.innerHTML = ''; nextQ(); };
    ov.querySelector('[data-end]').onclick = () => results();
  }
  function results(title) {
    S.phase = 'end'; q = null; const R = [...S.res.entries()], n = R.length, ok = R.filter(([, r]) => r.ok).length, xp = Math.max(5, ok * 8); C.addXP(xp);
    ov.className = 'zd-ov show'; ov.innerHTML = `<div class="zd-card wide"><h2>${title || (S.review ? '📘 Kết thúc ôn tập' : '💥 Căn cứ đã thất thủ')}</h2>
      <div class="zd-stats"><span><b>${ok}/${n}</b>câu đúng</span><span><b>${n ? Math.round((ok / n) * 100) : 0}%</b>chính xác</span><span><b>${Math.min(S.wave, WAVES)}/${WAVES}</b>đợt</span><span><b>${S.score}</b>điểm</span><span><b>+${xp}</b>XP</span></div>
      ${R.some(([, r]) => !r.ok) ? `<h3>Ôn lại các câu sai</h3><ol class="zd-wrong">${R.filter(([, r]) => !r.ok).map(([qq, r]) => `<li><p>${esc(qq.q)}</p><span>Đáp án đúng: <b>${L[qq.a]}. ${esc(qq.o[qq.a])}</b>${r.pick >= 0 ? ` · em chọn ${L[r.pick]}` : ' · hết giờ'}</span></li>`).join('')}</ol>` : '<p>Không sai câu nào – tuyệt vời! 🌟</p>'}
      <button class="btn red" data-x>Xong</button></div>`;
    ov.querySelector('[data-x]').onclick = sh.close;
  }
  // ---------- vẽ ----------
  function fit() {
    const r = cv.parentElement.getBoundingClientRect(); dpr = Math.min(low ? 1 : 1.5, devicePixelRatio || 1); W = Math.max(300, r.width); H = Math.max(200, r.height);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    bg = mk(cv.width, cv.height, (b) => { // nền sân trường: vẽ lại chỉ khi đổi cỡ
      b.scale(dpr, dpr); const top = H * 0.1, lh = (H - top - H * 0.06) / 4;
      b.fillStyle = '#9ccc65'; b.fillRect(0, 0, W, H); b.fillStyle = '#7cb342'; b.fillRect(0, 0, W, top); // dải cây phía trên
      for (let x = 20; x < W; x += 70) { b.fillStyle = '#6d4c41'; b.fillRect(x + 8, top * 0.45, 6, top * 0.55); b.fillStyle = x % 140 ? '#558b2f' : '#689f38'; b.beginPath(); b.arc(x + 11, top * 0.4, top * 0.38, 0, 7); b.fill(); }
      for (let l = 0; l < 4; l++) for (let c = 0; c < 12; c++) { b.fillStyle = (l + c) % 2 ? '#8bc34a' : '#9ccc65'; b.fillRect(W * BASE_X + c * (W * (1 - BASE_X)) / 12, top + l * lh, W * (1 - BASE_X) / 12 + 1, lh); } // ô cỏ caro như sân PvZ
      b.fillStyle = '#c5a46d'; b.fillRect(0, H - H * 0.06, W, H * 0.06); for (let x = 10; x < W; x += 34) { b.fillStyle = ['#ff8a80', '#fff176', '#ce93d8'][(x / 34) % 3 | 0]; b.beginPath(); b.arc(x, H - H * 0.03, 5, 0, 7); b.fill(); } // luống hoa
      b.fillStyle = '#eceff1'; b.fillRect(0, top, W * 0.11, H - top); b.fillStyle = '#1e88e5'; b.fillRect(0, top, W * 0.11, lh * 0.35); b.fillStyle = '#fff'; b.font = `900 ${Math.max(11, lh * 0.18)}px system-ui`; b.textAlign = 'center'; b.fillText('IT-LAB', W * 0.055, top + lh * 0.24); // căn cứ
      for (let l = 0; l < 4; l++) { b.fillStyle = '#90caf9'; b.fillRect(W * 0.02, top + l * lh + lh * 0.45, W * 0.07, lh * 0.3); b.strokeStyle = '#607d8b'; b.lineWidth = 2; b.strokeRect(W * 0.02, top + l * lh + lh * 0.45, W * 0.07, lh * 0.3); }
      b.fillStyle = '#8d6e63'; for (let y = top; y < H - H * 0.06; y += 16) b.fillRect(W * (BASE_X - 0.012), y, 7, 12); // hàng rào
      b.textAlign = 'center'; for (let l = 0; l < 4; l++) { const cy = top + l * lh + lh * 0.6; b.fillStyle = ['#e53935', '#1e88e5', '#fbc02d', '#43a047'][l]; b.beginPath(); b.arc(W * 0.055, cy, Math.min(16, lh * 0.2), 0, 7); b.fill(); b.fillStyle = '#fff'; b.font = `900 ${Math.min(17, lh * 0.22)}px system-ui`; b.fillText(L[l], W * 0.055, cy + 6); } // chữ làn trên cửa sổ căn cứ, cùng màu nút đáp án
    });
  }
  const ro = new ResizeObserver(fit); ro.observe(cv.parentElement); fit();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (low && now - gate < 33) return; gate = now; const dt = Math.min(0.05, (now - last) / 1000); last = now; // máy yếu: 30 khung/giây
    const top = H * 0.1, lh = (H - top - H * 0.06) / 4, ly = (l) => top + l * lh + lh * 0.92;
    if (S.phase === 'wave') {
      const reading = qState && now < qState.readUntil, k = (S.slowT > 0 ? 0.5 : 1) * (reading ? 0.35 : 1);
      S.slowT = Math.max(0, S.slowT - dt);
      if (spawnQ.length && (spawnT -= dt) <= 0) { spawn(spawnQ.shift()); spawnT = Math.max(2.2, 4.2 - S.wave * 0.35); }
      for (const z of zs) { if (z.dead) continue; z.x -= ZT[z.t].spd * k * dt; z.fr += dt * (z.t === 'fast' ? 9 : 5); z.hit = Math.max(0, z.hit - dt); if (z.x <= BASE_X) { kill(z); S.score -= z.t === 'boss' ? 500 : 50; hurt(ZT[z.t].dmg); } }
      if (S.robot && (robotT += dt) > 3) { robotT = 0; for (let l = 0; l < 4; l++) shots.push({ l, x: 0.1, d: 1, rb: true }); }
      if (qState && !qState.done) { const left = Math.max(0, qState.until - now); $('.zd-tb i').style.width = (reading ? 100 : (left / 20000) * 100) + '%'; $('.zd-read').textContent = reading ? '📖 Đọc kỹ câu hỏi – zombie đang đi chậm' : `⏱ ${Math.ceil(left / 1000)} giây`; if (!left) answer(-1); }
      if (!spawnQ.length && zs.every((z) => z.dead && z.deadT > 0.6) && S.phase === 'wave') { zs = []; endWave(); }
    }
    for (const s of shots) { s.x += dt * 1.1; const z = zs.filter((v) => !v.dead && v.l === s.l && v.x > s.x - 0.02 && v.x < s.x + 0.03).sort((a, b) => a.x - b.x)[0];
      if (z) { s.gone = true; if (z.t === 'boss') { z.hit = 0.15; puffs.push({ l: z.l, x: z.x, t: 0, block: true }); } else { z.hp -= s.d; z.hit = 0.25; z.x = Math.min(1.04, z.x + 0.03 * s.d); if (z.hp <= 0) kill(z); } } // đẩy lùi
      if (s.x > 1.05) s.gone = true; }
    shots = shots.filter((s) => !s.gone); zs.forEach((z) => z.dead && (z.deadT += dt)); puffs.forEach((p) => (p.t += dt)); puffs = puffs.filter((p) => p.t < 0.6);
    // vẽ
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, shake > 0 ? (Math.random() - 0.5) * 8 : 0, 0); shake = Math.max(0, shake - dt); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const zh = lh * 1.3;
    for (let l = 0; l < 4; l++) { fireT[l] = Math.max(0, fireT[l] - dt); const kh = lh * 0.95; g.drawImage(A.kid[fireT[l] > 0 ? 1 : 0], W * 0.115, ly(l) - kh, kh * 0.85, kh); if (S.robot) g.drawImage(A.robot, W * 0.06, ly(l) - lh * 0.55, lh * 0.55, lh * 0.55); }
    if (S.shield > 0) { g.fillStyle = 'rgba(79,195,247,.22)'; g.fillRect(W * (BASE_X - 0.02), top, 10, lh * 4); }
    for (const s of shots) { const y = ly(s.l) - lh * 0.45, r = s.big ? 9 : 6; g.fillStyle = s.rb ? '#76ff03' : '#4fc3f7'; g.fillRect(s.x * W - r, y - r, r * 2, r * 2); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(s.x * W - r / 2, y - r / 2, r, r); }
    for (const z of zs.slice().sort((a, b) => a.l - b.l)) {
      const T = ZT[z.t], h = zh * T.s, w = h * 0.8, x = z.x * W - w / 2, y = ly(z.l) - h, a = z.dead ? Math.max(0, 1 - z.deadT / 0.6) : 1;
      if (a <= 0) continue; g.globalAlpha = a * 0.25; g.fillStyle = '#000'; g.beginPath(); g.ellipse(z.x * W, ly(z.l) - 2, w * 0.35, 5, 0, 0, 7); g.fill(); g.globalAlpha = a; // bóng dưới chân
      const sc = z.dead ? 1 - z.deadT * 0.6 : 1; g.drawImage(A.z[z.t][Math.floor(z.fr) % 4], x + (w * (1 - sc)) / 2 + (z.hit > 0 ? 4 : 0), y + h * (1 - sc), w * sc, h * sc);
      if (z.hit > 0 && !z.dead) { g.globalAlpha = z.hit * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x + w * 0.5, y + h * 0.3, h * 0.2, 0, 7); g.fill(); } // chớp trắng khi trúng đòn
      g.globalAlpha = 1;
      if (!z.dead && z.max > 1) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + w * 0.15, y - 6, w * 0.7, 5); g.fillStyle = z.t === 'boss' ? '#ffca28' : '#ef5350'; g.fillRect(x + w * 0.15, y - 6, w * 0.7 * (z.hp / z.max), 5); }
    }
    for (const p of puffs) { g.globalAlpha = 1 - p.t / 0.6; g.fillStyle = p.block ? '#ffca28' : '#eceff1'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(p.x * W + Math.cos(i * 1.3) * p.t * 60, ly(p.l) - lh * 0.5 + Math.sin(i * 1.3) * p.t * 40, 10 * (1 - p.t), 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (S.slowT > 0) { g.fillStyle = 'rgba(129,212,250,.15)'; g.fillRect(W * BASE_X, top, W, lh * 4); }
    // HUD (chỉ đổi chữ khi giá trị đổi)
    const hud = `${S.hp}|${S.shield}|${S.wave}|${S.energy}|${S.score}|${S.phase}`;
    if (hud !== frame.k) { frame.k = hud; $('.zd-hp u').style.width = S.hp + '%'; $('.zd-hp em').textContent = `${S.hp}/100${S.shield ? ` · 🛡️ ${S.shield}` : ''}`; $('.zd-wave').innerHTML = `Đợt <b>${Math.max(1, S.wave)}/${WAVES}</b>`; $('.zd-en').innerHTML = `⚡ <b>${S.energy}</b>`; $('.zd-sc').innerHTML = `⭐ <b>${S.score}</b>`; sh.stat.textContent = S.review ? 'Ôn tập' : ''; }
  }
  // hướng dẫn + đếm ngược
  ov.className = 'zd-ov show'; ov.innerHTML = `<div class="zd-card"><h2>🧟 Chặn Zombie – bảo vệ IT-Lab!</h2><ol><li>4 làn A–D ứng với 4 đáp án. Chọn bằng chuột, chạm, phím <b>A–D</b> hoặc <b>1–4</b>.</li><li>Đúng: cả hàng phòng thủ bắn đẩy lùi zombie (làn em chọn bắn đôi), nhận ⚡ năng lượng.</li><li>Sai hoặc hết giờ: zombie lao lên, căn cứ mất máu. Câu dài: zombie đi chậm trong lúc em đọc.</li><li>${WAVES} đợt. Nghỉ giữa đợt dùng ⚡ để nâng cấp. Trùm Virus chỉ gục khi em trả lời đúng liên tiếp 3 câu.</li></ol><div class="zd-types">${Object.keys(ZT).map((t) => `<span><img src="${A.z[t][0].toDataURL()}" alt=""><small>${ZT[t].name}</small></span>`).join('')}</div><button class="btn red" data-go>Sẵn sàng ›</button></div>`;
  ov.querySelector('[data-go]').onclick = () => { let n = 3; ov.innerHTML = `<div class="zd-cnt">${n}</div>`; const tick = () => { n--; if (n > 0) { ov.innerHTML = `<div class="zd-cnt">${n}</div>`; later(800, tick); } else startWave(); }; later(800, tick); };
  const KS = createKeys({ press: (c, { repeat }) => { const i = ['KeyA', 'KeyB', 'KeyC', 'KeyD'].indexOf(c), j = /^(Digit|Numpad)[1-4]$/.test(c) ? +c.slice(-1) - 1 : -1; if (!repeat && (i >= 0 || j >= 0)) answer(i >= 0 ? i : j); } });
  const onKey = (e) => { if (!(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) KS.down(e); }, offKey = (e) => KS.up(e);
  addEventListener('keydown', onKey); addEventListener('keyup', offKey);
  raf = requestAnimationFrame(frame);
  sh.o._stop = () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey); removeEventListener('keyup', offKey); timers.forEach(clearTimeout); clearTimeout(say.t); };
  return S; // để kiểm thử
}
