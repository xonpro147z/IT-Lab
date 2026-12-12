// Quán cà phê – cảnh quán vẽ bằng Canvas 2D (hoạt hình 2D, không ảnh ngoài, chạy được máy 2GB).
// createCafe(canvas, { lite, onServe(id) }) → { update(me), destroy() }
// me: { cust: [{ id, it, n, kind, left, pat }], stock: [{ c, lock }], up: [{ k, lv }], mood }
const TAU = Math.PI * 2, W = 1200, H = 760;
const COLORS = ['#f2a65a', '#7cc6fe', '#b28dff', '#ff8fab', '#8bd17c', '#ffd166', '#5ec2b7', '#f4845f'];

// ---- món ăn vẽ tay (mỗi món một hình riêng, cùng phong cách) ----
export function drawFood(g, it, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s / 60, s / 60);
  if (it === 0) { // bánh mì
    g.fillStyle = '#d9913b'; g.beginPath(); g.ellipse(0, 4, 30, 13, -0.15, 0, TAU); g.fill();
    g.fillStyle = '#efb45c'; g.beginPath(); g.ellipse(-2, 0, 27, 9, -0.15, 0, TAU); g.fill();
    g.strokeStyle = '#b8732a'; g.lineWidth = 3; for (const d of [-14, -2, 10]) { g.beginPath(); g.moveTo(d - 4, -4); g.lineTo(d + 4, 4); g.stroke(); }
  } else if (it === 1) { // phở
    g.fillStyle = '#f7f7f2'; g.beginPath(); g.ellipse(0, -2, 30, 9, 0, 0, TAU); g.fill();
    g.fillStyle = '#e8c27a'; g.beginPath(); g.ellipse(0, -2, 25, 6, 0, 0, TAU); g.fill();
    g.strokeStyle = '#fff6dc'; g.lineWidth = 2; for (let i = -18; i < 18; i += 6) { g.beginPath(); g.moveTo(i, -4); g.quadraticCurveTo(i + 3, 0, i + 6, -4); g.stroke(); }
    g.fillStyle = '#5fbf5a'; g.beginPath(); g.arc(10, -4, 3, 0, TAU); g.arc(-8, -2, 2.5, 0, TAU); g.fill();
    g.fillStyle = '#e1e5ea'; g.beginPath(); g.moveTo(-30, -2); g.quadraticCurveTo(0, 32, 30, -2); g.fill(); g.fillStyle = '#5b8bd6'; g.fillRect(-20, 8, 40, 3);
  } else if (it === 2) { // trà sữa
    g.fillStyle = '#e9d3b4'; g.beginPath(); g.moveTo(-16, -22); g.lineTo(16, -22); g.lineTo(12, 22); g.lineTo(-12, 22); g.fill();
    g.fillStyle = '#4a2c1a'; for (const [bx, by] of [[-7, 15], [0, 17], [7, 14], [-3, 10], [5, 9]]) { g.beginPath(); g.arc(bx, by, 3, 0, TAU); g.fill(); }
    g.fillStyle = '#ffffff99'; g.fillRect(-18, -26, 36, 5); g.fillStyle = '#ff6b8b'; g.fillRect(4, -40, 4, 18);
  } else if (it === 3) { // nước cam
    g.fillStyle = '#ffffffaa'; g.beginPath(); g.moveTo(-14, -20); g.lineTo(14, -20); g.lineTo(11, 22); g.lineTo(-11, 22); g.fill();
    g.fillStyle = '#ffa31a'; g.beginPath(); g.moveTo(-13, -12); g.lineTo(13, -12); g.lineTo(11, 20); g.lineTo(-11, 20); g.fill();
    g.fillStyle = '#ffcd5a'; g.beginPath(); g.arc(14, -20, 9, 0, TAU); g.fill(); g.strokeStyle = '#f39200'; g.lineWidth = 1.5; for (let a = 0; a < TAU; a += TAU / 6) { g.beginPath(); g.moveTo(14, -20); g.lineTo(14 + Math.cos(a) * 8, -20 + Math.sin(a) * 8); g.stroke(); }
  } else { // bánh rán
    g.fillStyle = '#c9772e'; g.beginPath(); g.arc(-10, 4, 15, 0, TAU); g.arc(12, 6, 14, 0, TAU); g.fill();
    g.fillStyle = '#e39a4a'; g.beginPath(); g.arc(-13, 0, 6, 0, TAU); g.arc(9, 2, 5, 0, TAU); g.fill();
    g.fillStyle = '#fff4d6'; for (const [sx, sy] of [[-6, -6], [-16, 8], [14, -2], [6, 12], [18, 10]]) g.fillRect(sx, sy, 3, 1.5);
  }
  g.restore();
}

export function createCafe(cv, opt = {}) {
  const lite = !!opt.lite || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = cv.getContext('2d');
  let vw = 0, vh = 0, k = 1, ox = 0, oy = 0, raf = 0, dead = false, gate = 0, last = performance.now(), ME = null;
  const slots = new Map(), coins = []; // id khách → vị trí đang vẽ
  const ro = new ResizeObserver(fit); ro.observe(cv.parentElement || cv);
  function fit() {
    const r = (cv.parentElement || cv).getBoundingClientRect(), dpr = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1);
    vw = Math.max(200, r.width); vh = Math.max(160, r.height); cv.width = vw * dpr; cv.height = vh * dpr; cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    k = Math.min(vw / W, vh / H); ox = (vw - W * k) / 2; oy = (vh - H * k) / 2; g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
  }
  fit();
  const seatX = (i, n) => 160 + (i + 0.5) * ((W - 320) / Math.max(3, n));
  cv.onclick = (e) => { // bấm vào khách để phục vụ
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - ox) / k, y = (e.clientY - r.top - oy) / k;
    for (const s of slots.values()) if (!s.leaving && Math.abs(x - s.x) < 85 && y > 150 && y < 470) return opt.onServe && opt.onServe(s.id);
  };
  cv.style.cursor = 'pointer';

  function update(me) {
    ME = me; const n = me.cust.length, now = performance.now();
    me.cust.forEach((c, i) => { let s = slots.get(c.id); if (!s) { s = { id: c.id, x: -120, born: now }; slots.set(c.id, s); } Object.assign(s, { c, tx: seatX(i, n), leaving: false, recv: now }); });
    for (const s of slots.values()) if (!me.cust.some((c) => c.id === s.id) && !s.leaving) {
      s.leaving = true; s.tx = W + 160; const m = me.mood && me.mood.id === s.id ? me.mood : null; s.happy = m ? !m.bad : true;
      if (m && m.pay) for (let i = 0; i < (lite ? 1 : 6); i++) coins.push({ x: s.x, y: 260, vx: (Math.random() - 0.5) * 120, vy: -220 - Math.random() * 120, life: 1, txt: i ? '' : `+${m.pay}` });
    }
  }
  // ---- cảnh quán ----
  function room(now) {
    g.fillStyle = '#fbefe6'; g.fillRect(0, 0, W, 470); // tường
    g.fillStyle = '#f3dccb'; for (let x = 0; x < W; x += 60) for (let y = 0; y < 470; y += 60) if (((x + y) / 60) % 2) g.fillRect(x, y, 60, 60);
    g.fillStyle = '#4e5d7a'; g.fillRect(330, 40, 540, 230); g.fillStyle = '#cfeff7'; g.fillRect(345, 55, 510, 200); // cửa kính
    g.fillStyle = '#e8f8fb'; g.beginPath(); g.ellipse(470 + Math.sin(now / 3000) * 20, 120, 60, 18, 0, 0, TAU); g.ellipse(700, 170, 80, 20, 0, 0, TAU); g.fill();
    g.fillStyle = '#9fd4a0'; g.fillRect(345, 215, 510, 40);
    g.fillStyle = '#4e5d7a'; g.fillRect(596, 55, 8, 200);
    // đồng hồ + bảng menu
    g.fillStyle = '#2f4f8f'; g.beginPath(); g.arc(150, 120, 62, 0, TAU); g.fill(); g.fillStyle = '#dce9ff'; g.beginPath(); g.arc(150, 120, 50, 0, TAU); g.fill();
    g.strokeStyle = '#2f4f8f'; g.lineWidth = 6; g.lineCap = 'round'; const a = now / 6000; g.beginPath(); g.moveTo(150, 120); g.lineTo(150 + Math.cos(a) * 34, 120 + Math.sin(a) * 34); g.moveTo(150, 120); g.lineTo(150 + Math.cos(a / 12) * 22, 120 + Math.sin(a / 12) * 22); g.stroke();
    g.fillStyle = '#3b3f4a'; g.fillRect(950, 50, 190, 230); g.fillStyle = '#f7f3ea'; g.fillRect(962, 62, 166, 206);
    g.fillStyle = '#3b3f4a'; g.font = '900 26px Inter,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('MENU', 1045, 96);
    (ME ? ME.stock : []).forEach((f, i) => { const y = 120 + i * 30; g.globalAlpha = f.lock ? 0.3 : 1; drawFood(g, i, 990, y + 4, 26); g.fillStyle = '#555'; g.fillRect(1010, y, 90, 5); g.globalAlpha = 1; if (f.lock) { g.fillStyle = '#888'; g.font = '700 14px Inter,system-ui'; g.fillText('🔒', 1110, y + 8); } });
    // tầng mái hiên (biển hiệu nâng cấp)
    const sign = ME ? (ME.up.find((u) => u.k === 'sign') || {}).lv || 0 : 0;
    for (let x = 0; x < W; x += 80) { g.fillStyle = (x / 80) % 2 ? '#fff' : ['#e85d5d', '#ef8a3a', '#e8b13a', '#5a9ee8'][sign]; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 80, 0); g.lineTo(x + 80, 22); g.quadraticCurveTo(x + 40, 42, x, 22); g.fill(); }
    const decor = ME ? (ME.up.find((u) => u.k === 'decor') || {}).lv || 0 : 0; // trang trí: chậu cây, đèn
    if (decor >= 1) plant(55, 440); if (decor >= 2) plant(1150, 440); if (decor >= 3) for (let x = 120; x < W; x += 160) { g.fillStyle = '#ffd96a'; g.beginPath(); g.arc(x, 300, 9 + Math.sin(now / 400 + x) * 1.5, 0, TAU); g.fill(); g.strokeStyle = '#7a6a50'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 291); g.lineTo(x, 40); g.stroke(); }
  }
  function plant(x, y) { g.fillStyle = '#c96f3c'; g.fillRect(x - 22, y - 50, 44, 50); g.fillStyle = '#3f9b54'; for (const [dx, dy, r] of [[0, -80, 26], [-20, -62, 18], [20, -64, 20]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill(); } }
  function counter() {
    g.fillStyle = '#d6524b'; g.fillRect(0, 440, W, 40); g.fillStyle = '#b8403a'; g.fillRect(0, 480, W, H - 480);
    g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 3; for (let x = 30; x < W; x += 70) { g.beginPath(); g.moveTo(x, 500); g.lineTo(x + 30, 520); g.lineTo(x - 10, 545); g.stroke(); }
    // đĩa món trên quầy: đếm tồn kho
    (ME ? ME.stock : []).forEach((f, i) => {
      const x = 150 + i * 225, y = 610;
      g.fillStyle = '#7d828c'; g.beginPath(); g.ellipse(x, y + 6, 78, 70, 0, 0, TAU); g.fill();
      g.fillStyle = f.lock ? '#9aa0a8' : '#ffffff'; g.beginPath(); g.ellipse(x, y, 76, 68, 0, 0, TAU); g.fill();
      g.strokeStyle = f.lock ? '#868b93' : '#5bb7c9'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, 66, 58, 0, 0, TAU); g.stroke();
      if (f.lock) { g.fillStyle = '#5c6169'; g.font = '800 22px Inter,system-ui'; g.textAlign = 'center'; g.fillText('🔒 Món mới', x, y + 8); return; }
      g.globalAlpha = f.c ? 1 : 0.3; drawFood(g, i, x, y, 72); g.globalAlpha = 1;
      g.fillStyle = f.c ? '#1b9aaa' : '#c0392b'; g.beginPath(); g.roundRect ? g.roundRect(x + 30, y + 30, 46, 34, 10) : g.rect(x + 30, y + 30, 46, 34); g.fill();
      g.fillStyle = '#fff'; g.font = '900 22px Inter,system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.c, x + 53, y + 48);
    });
  }
  // khách: khối tròn màu, mắt, miệng theo tâm trạng, bong bóng gọi món, vòng kiên nhẫn
  function customer(s, now) {
    const c = s.c, col = COLORS[c.kind % COLORS.length], x = s.x, bob = Math.abs(Math.sin(now / 160 + s.id)) * (Math.abs(s.tx - s.x) > 4 ? 10 : 2), y = 350 - bob;
    const left = s.leaving ? 0 : Math.max(0, c.left - (now - s.recv)), frac = c.pat ? left / c.pat : 1, mood = s.leaving ? (s.happy ? 2 : -1) : frac > 0.5 ? 1 : frac > 0.25 ? 0 : -1;
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(x, 445, 70, 12, 0, 0, TAU); g.fill();
    g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(x - 75, y - 85, 150, 160, 34) : g.rect(x - 75, y - 85, 150, 160); g.fill();
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x - 30, y - 50, 30, 18, -0.4, 0, TAU); g.fill();
    if (c.kind % 3 === 0) { g.fillStyle = '#3b3f4a'; g.fillRect(x - 55, y - 105, 110, 24); g.fillRect(x - 35, y - 140, 70, 40); } // mũ
    if (c.kind % 3 === 1) { g.fillStyle = '#ff5a7a'; g.beginPath(); g.arc(x + 45, y - 82, 16, 0, TAU); g.fill(); } // nơ
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 28, y - 20, 18, 0, TAU); g.arc(x + 28, y - 20, 18, 0, TAU); g.fill();
    g.fillStyle = '#23262f'; g.beginPath(); g.arc(x - 26, y - 18, 8, 0, TAU); g.arc(x + 30, y - 18, 8, 0, TAU); g.fill();
    g.strokeStyle = '#23262f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
    if (mood >= 1) g.arc(x, y + 18, 20, 0.15 * Math.PI, 0.85 * Math.PI); else if (mood === 0) { g.moveTo(x - 16, y + 30); g.lineTo(x + 16, y + 30); } else { g.arc(x, y + 44, 18, 1.15 * Math.PI, 1.85 * Math.PI); }
    g.stroke();
    if (mood < 0 && !s.leaving) { g.strokeStyle = '#23262f'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 44, y - 46); g.lineTo(x - 14, y - 38); g.moveTo(x + 44, y - 46); g.lineTo(x + 14, y - 38); g.stroke(); }
    if (s.leaving) return;
    // bong bóng gọi món + vòng kiên nhẫn
    const bx = x + 70, by = y - 120; g.fillStyle = '#fff'; g.strokeStyle = '#1b9aaa'; g.lineWidth = 5;
    g.beginPath(); g.roundRect ? g.roundRect(bx - 10, by - 36, 130, 72, 22) : g.rect(bx - 10, by - 36, 130, 72); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(bx + 4, by + 30); g.lineTo(bx - 14, by + 52); g.lineTo(bx + 26, by + 34); g.fill();
    drawFood(g, c.it, bx + 32, by, 52); g.fillStyle = '#23262f'; g.font = '900 28px Inter,system-ui'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('×' + c.n, bx + 64, by + 2);
    g.lineWidth = 9; g.strokeStyle = '#e5e7eb'; g.beginPath(); g.arc(x, y - 150, 20, 0, TAU); g.stroke();
    g.strokeStyle = frac > 0.5 ? '#34c759' : frac > 0.25 ? '#ffb020' : '#ff3b30'; g.beginPath(); g.arc(x, y - 150, 20, -Math.PI / 2, -Math.PI / 2 + TAU * frac); g.stroke();
    const ok = ME && ME.stock[c.it] && ME.stock[c.it].c >= c.n; // đủ món: viền sáng gợi ý bấm
    if (ok) { g.strokeStyle = `rgba(52,199,89,${0.5 + Math.sin(now / 200) * 0.3})`; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(x - 82, y - 92, 164, 174, 38) : g.rect(x - 82, y - 92, 164, 174); g.stroke(); }
  }
  function drawCoins(dt) {
    for (let i = coins.length - 1; i >= 0; i--) { const q = coins[i]; q.vy += 500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt * 0.8; if (q.life <= 0) { coins.splice(i, 1); continue; }
      g.globalAlpha = q.life; if (q.txt) { g.fillStyle = '#1b8a3a'; g.font = '900 34px Inter,system-ui'; g.textAlign = 'center'; g.fillText(q.txt, q.x, q.y - 40); }
      g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(q.x, q.y, 12, 0, TAU); g.fill(); g.fillStyle = '#e8a90c'; g.fillRect(q.x - 3, q.y - 7, 6, 14); g.globalAlpha = 1; }
  }
  function frame(now) {
    if (dead || !cv.isConnected) return destroy(); // rời màn hình: tự dọn
    raf = requestAnimationFrame(frame); if (lite && now - gate < 33) return; gate = now; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const s of [...slots.values()]) { s.x += (s.tx - s.x) * Math.min(1, dt * (s.leaving ? 2 : 3)); if (s.leaving && s.x > W + 100) slots.delete(s.id); }
    g.clearRect(-W, -H, W * 3, H * 3); room(now); [...slots.values()].forEach((s) => customer(s, now)); counter(); drawCoins(dt);
  }
  function destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); }
  raf = requestAnimationFrame(frame);
  return { update, destroy };
}
