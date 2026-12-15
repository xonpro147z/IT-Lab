// Đỉnh cao tinh thông – 6 mini game ngắn ở trạm nghỉ (≤ 30 giây). Chỉ cho thêm điểm, không làm tăng độ cao.
// mtGame(el, g, done(r 0..1), sfx) → hàm dừng. Luôn có "Thử lại" và "Bỏ qua".
const NAME = { flip: '🃏 Lật thẻ ghi nhớ', circle: '⭕ Vẽ vòng tròn', jump: '🪨 Vượt chướng ngại', seq: '🎵 Ghi nhớ trình tự', pack: '🎒 Sắp xếp hành trang', react: '⚡ Phản xạ nhanh' };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function mtGame(el, g, done, sfx = () => {}) {
  let stop = [];
  const clear = () => { stop.forEach((f) => f()); stop = []; };
  const finish = (r) => { clear(); done(Math.max(0, Math.min(1, r))); };
  const start = () => {
    clear();
    el.innerHTML = `<div class="mg"><div class="mg-h"><b>${NAME[g]}</b><span class="mg-tip"></span><button class="btn ghost" data-re>↺ Thử lại</button><button class="btn ghost" data-skip>Bỏ qua ›</button></div><div class="mg-b"></div></div>`;
    el.querySelector('[data-re]').onclick = start; el.querySelector('[data-skip]').onclick = () => finish(0);
    const B = el.querySelector('.mg-b'), tip = (t) => (el.querySelector('.mg-tip').textContent = t);
    const after = (ms, f) => { const t = setTimeout(f, ms); stop.push(() => clearTimeout(t)); };
    GAMES[g](B, tip, finish, sfx, after, stop);
  };
  start();
  return clear;
}
const GAMES = {
  flip(B, tip, fin, sfx, after) { // 4 cặp đồ leo núi; càng ít lượt lật càng nhiều điểm
    const I = ['🧭', '🪢', '⛺', '🔦'], cards = shuffle([...I, ...I]); let open = [], moves = 0, got = 0;
    tip('Tìm 4 cặp giống nhau'); B.innerHTML = `<div class="mg-flip">${cards.map((c, i) => `<button data-i="${i}"><span>${c}</span></button>`).join('')}</div>`;
    B.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
      if (open.length === 2 || b.classList.contains('up')) return; b.classList.add('up'); open.push(b); sfx();
      if (open.length < 2) return; moves++;
      const [x, y] = open;
      if (cards[x.dataset.i] === cards[y.dataset.i]) { open = []; if (++got === 4) after(300, () => fin(1 - Math.max(0, moves - 4) / 12)); }
      else after(650, () => { x.classList.remove('up'); y.classList.remove('up'); open = []; });
    }));
  },
  circle(B, tip, fin) { // vẽ 1 vòng tròn liền nét: điểm theo độ đều bán kính và độ khép kín
    tip('Giữ chuột/ngón tay và vẽ 1 vòng tròn');
    B.innerHTML = '<canvas class="mg-cv" width="320" height="320"></canvas>'; const cv = B.querySelector('canvas'), g = cv.getContext('2d'); let pts = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 320, ((e.clientY - r.top) / r.height) * 320]; };
    g.strokeStyle = '#2f80ed'; g.lineWidth = 6; g.lineCap = 'round';
    cv.onpointerdown = (e) => { pts = [pos(e)]; cv.setPointerCapture(e.pointerId); g.clearRect(0, 0, 320, 320); };
    cv.onpointermove = (e) => { if (!pts) return; const p = pos(e), q = pts[pts.length - 1]; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); g.stroke(); pts.push(p); };
    cv.onpointerup = () => {
      if (!pts || pts.length < 20) { pts = null; return tip('Vẽ dài hơn – một vòng kín nhé'); }
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, rs = pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)), m = rs.reduce((a, b) => a + b, 0) / rs.length;
      const cvar = Math.sqrt(rs.reduce((s, r) => s + (r - m) ** 2, 0) / rs.length) / (m || 1), gap = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) / (m || 1);
      const r = m < 30 ? 0 : (1 - Math.min(1, cvar / 0.3)) * (gap > 0.6 ? 0.5 : 1); tip(`Độ tròn ${Math.round(r * 100)}%`); pts = null; setTimeout(() => fin(r), 700);
    };
  },
  jump(B, tip, fin, sfx, after, stop) { // nhảy qua 5 tảng đá: Space / bấm / chạm
    tip('Bấm Space, bấm chuột hoặc chạm để nhảy qua đá');
    B.innerHTML = '<canvas class="mg-cv wide" width="560" height="200"></canvas>'; const cv = B.querySelector('canvas'), g = cv.getContext('2d');
    let y = 0, vy = 0, rocks = [620, 900, 1160, 1450, 1700], hit = 0, passed = 0, raf = 0, last = performance.now(), dead = false;
    const jump = () => { if (y === 0) { vy = 520; sfx(); } };
    const key = (e) => { if (e.code === 'Space') { e.preventDefault(); jump(); } };
    cv.onpointerdown = jump; addEventListener('keydown', key); stop.push(() => { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', key); });
    const loop = (now) => {
      if (dead) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
      vy -= 1400 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0;
      rocks = rocks.map((x) => x - 260 * dt);
      for (let i = 0; i < rocks.length; i++) if (rocks[i] < 70 && rocks[i] > 30 && y < 34 && rocks[i] !== null) { hit++; rocks[i] = -999; }
      passed = rocks.filter((x) => x < 30).length;
      g.fillStyle = '#cfe9f5'; g.fillRect(0, 0, 560, 200); g.fillStyle = '#7bb36a'; g.fillRect(0, 160, 560, 40);
      g.fillStyle = '#e94f37'; g.fillRect(40, 130 - y, 28, 30); g.fillStyle = '#ffe0bd'; g.beginPath(); g.arc(54, 122 - y, 10, 0, 7); g.fill(); // người leo
      g.fillStyle = '#8a8f94'; rocks.forEach((x) => { if (x > -40 && x < 600) { g.beginPath(); g.moveTo(x - 18, 160); g.lineTo(x, 126); g.lineTo(x + 18, 160); g.fill(); } });
      g.fillStyle = '#123'; g.font = '700 16px system-ui'; g.fillText(`Vượt ${passed - hit}/5 · va ${hit}`, 12, 22);
      if (passed === 5) return fin((5 - hit) / 5);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  },
  seq(B, tip, fin, sfx, after) { // xem 5 ô sáng lần lượt rồi bấm lại đúng thứ tự
    const C = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71'], s = [...Array(5)].map(() => Math.floor(Math.random() * 4)); let k = 0, ok = 0, ready = false;
    tip('Xem thứ tự sáng…'); B.innerHTML = `<div class="mg-seq">${C.map((c, i) => `<button data-s="${i}" style="--c:${c}"></button>`).join('')}</div>`;
    const pads = B.querySelectorAll('[data-s]'), flash = (i) => { pads[i].classList.add('on'); sfx(); after(380, () => pads[i].classList.remove('on')); };
    s.forEach((i, n) => after(500 + n * 600, () => flash(i))); after(500 + s.length * 600, () => { ready = true; tip('Bấm lại đúng thứ tự'); });
    pads.forEach((b) => (b.onclick = () => { if (!ready) return; const i = +b.dataset.s; flash(i); if (i === s[k]) ok++; if (++k === s.length) after(400, () => fin(ok === s.length ? 1 : ok / s.length / 2)); }));
  },
  pack(B, tip, fin) { // chọn đúng 4 món cần mang khi leo núi
    const G = [['Dây leo', 1], ['Áo ấm', 1], ['Bình nước', 1], ['Đèn pin', 1], ['Tivi', 0], ['Bể cá', 0], ['Gối ôm to', 0], ['Đàn piano', 0]], pick = new Set();
    tip('Chọn đúng 4 món cần mang khi leo núi');
    B.innerHTML = `<div class="mg-pack">${shuffle(G).map(([n, y]) => `<button data-y="${y}">${n}</button>`).join('')}</div><button class="btn" data-ok disabled>Xếp vào ba lô ✓</button>`;
    const ok = B.querySelector('[data-ok]');
    B.querySelectorAll('[data-y]').forEach((b) => (b.onclick = () => { b.classList.toggle('sel') ? pick.add(b) : pick.delete(b); if (pick.size > 4) { const f = [...pick][0]; f.classList.remove('sel'); pick.delete(f); } ok.disabled = pick.size !== 4; }));
    ok.onclick = () => fin([...pick].filter((b) => b.dataset.y === '1').length / 4);
  },
  react(B, tip, fin, sfx, after) { // 3 lượt: chờ đèn xanh rồi bấm thật nhanh
    let n = 0, sum = 0, t0 = 0, state = 'wait';
    B.innerHTML = '<button class="mg-react">Bấm để bắt đầu</button>'; const b = B.querySelector('button'); tip('Đợi ô chuyển XANH rồi bấm ngay (3 lượt)');
    const round = () => { state = 'wait'; b.className = 'mg-react red'; b.textContent = 'Chờ…'; after(900 + Math.random() * 1800, () => { state = 'go'; t0 = performance.now(); b.className = 'mg-react green'; b.textContent = 'BẤM!'; }); };
    b.onclick = () => {
      if (state === 'go') { sum += Math.min(1200, performance.now() - t0); sfx(); if (++n === 3) { const avg = sum / 3; return fin(1 - Math.max(0, avg - 300) / 600); } round(); }
      else if (b.textContent === 'Bấm để bắt đầu') round(); else tip('Sớm quá! Đợi ô xanh nhé');
    };
  },
};
