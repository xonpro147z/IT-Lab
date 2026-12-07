// Hình nền pixel động (đảo nhỏ, biển, mây, sao, đom đóm) – vẽ ở độ phân giải rất thấp rồi phóng to,
// 12 khung/giây, tự dừng khi bị che/ẩn → gần như không tốn CPU/GPU trên máy yếu.
// Dùng: PixelBG.mount(elementChứa, { theme: 'auto' | 'day' | 'dusk' | 'night' })  → trả về hàm huỷ
(() => {
  const THEMES = {
    day: { sky: ['#5ec8f2', '#8bd8f5', '#b9e8f7', '#e2f6f8'], sea: ['#2f8fd0', '#2477b8', '#1b5f99'], far: '#7fb6cf', near: '#4f8f7a', isl: '#3f7a4f', sand: '#f3d79a', sun: '#fff6c8', cloud: '#ffffff', stars: 0, glow: '#fff6c8' },
    dusk: { sky: ['#2b1d57', '#5a2a77', '#a63f80', '#f07a6a', '#ffc27a'], sea: ['#6a3a7a', '#4a2a68', '#2c1d4f'], far: '#5b3a78', near: '#3d2760', isl: '#2b1d48', sand: '#7a4a6a', sun: '#ffd27a', cloud: '#f7a3a8', stars: 0.5, glow: '#ffd27a' },
    night: { sky: ['#070b24', '#0d1640', '#16245c', '#243a7a'], sea: ['#13234f', '#0d1a3e', '#08112b'], far: '#1a2a5a', near: '#121e45', isl: '#0c1533', sand: '#2a3560', sun: '#f4f1d0', cloud: '#2e3d75', stars: 1, glow: '#cfe0ff' },
  };
  const autoTheme = () => { const h = new Date().getHours(); return h >= 6 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night'; };
  // nhiễu 1 chiều đơn giản cho dáng núi
  const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  function mount(host, opt = {}) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cv = document.createElement('canvas');
    cv.className = 'pxbg';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;z-index:0;pointer-events:none;display:block';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.prepend(cv);
    const g = cv.getContext('2d');
    let th = THEMES[opt.theme && opt.theme !== 'auto' ? opt.theme : autoTheme()] || THEMES.night;
    let W = 0, H = 0, sea0 = 0, stars = [], clouds = [], flies = [], birds = [], layer = null, shoot = null, t = 0;
    function build() {
      const r = host.getBoundingClientRect(); if (!r.width || !r.height) return false;
      W = Math.max(120, Math.round(Math.min(320, r.width / 4))); H = Math.max(80, Math.round(W * r.height / r.width));
      cv.width = W; cv.height = H; sea0 = Math.round(H * 0.68);
      const R = rnd(7);
      stars = Array.from({ length: Math.round(W * H / 260 * th.stars) }, () => ({ x: (R() * W) | 0, y: (R() * sea0 * (opt.theme === 'dusk' || th === THEMES.dusk ? 0.4 : 0.8)) | 0, p: R() * 6.3, s: R() < 0.12 }));
      clouds = Array.from({ length: 5 }, (_, i) => ({ x: R() * W, y: 6 + R() * sea0 * 0.45, w: 14 + R() * 26, v: 0.6 + R() * 1.4 + i * 0.1 }));
      flies = Array.from({ length: Math.round(W / 18) }, () => ({ x: R() * W, y: sea0 - 4 - R() * H * 0.25, p: R() * 6.3, v: 0.4 + R() }));
      birds = Array.from({ length: 3 }, (_, i) => ({ x: -20 - i * 9, y: sea0 * 0.35 + i * 4, v: 4 + i * 0.4 }));
      // lớp tĩnh: trời + núi xa + đảo (vẽ một lần)
      layer = document.createElement('canvas'); layer.width = W; layer.height = H; const c = layer.getContext('2d');
      const band = Math.ceil(sea0 / th.sky.length);
      th.sky.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * band, W, band + 1); // dải màu + chấm chuyển (dither) như game 8-bit
        if (th.sky[i + 1]) { c.fillStyle = th.sky[i + 1]; for (let y = 0; y < 3; y++) for (let x = (y % 2); x < W; x += 2 + y) c.fillRect(x, (i + 1) * band - 3 + y, 1, 1); } });
      const ridge = (col, base, amp, seed, step) => { const r2 = rnd(seed); let y = base; c.fillStyle = col; for (let x = 0; x < W; x += step) { y += (r2() - 0.5) * amp; y = Math.max(base - amp * 2, Math.min(base + amp, y)); c.fillRect(x, Math.round(y), step, sea0 - Math.round(y)); } };
      ridge(th.far, sea0 - H * 0.14, 3, 11, 2); ridge(th.near, sea0 - H * 0.07, 2.4, 23, 1);
      // đảo nhỏ có cây dừa ở bên phải
      const ix = Math.round(W * 0.74), iw = Math.round(W * 0.16);
      c.fillStyle = th.sand; for (let k = 0; k < 4; k++) c.fillRect(ix - iw / 2 + k * 3, sea0 - 1 - k, iw - k * 6, 1 + k);
      c.fillStyle = th.isl; for (let k = 0; k < 3; k++) c.fillRect(ix - iw / 4 + k * 2, sea0 - 5 - k, iw / 2 - k * 4, 1);
      const px = ix + 3; c.fillStyle = '#6b4a2b'; for (let k = 0; k < 13; k++) c.fillRect(px + Math.round(Math.sin(k / 5) * 2), sea0 - 6 - k, 1, 1);
      c.fillStyle = th.isl; const top = sea0 - 19, lx = px + 1;
      [[-6, 1], [-5, 0], [-4, 0], [-3, -1], [-2, -1], [-1, 0], [0, -1], [1, -1], [2, 0], [3, 0], [4, 1], [5, 1], [6, 2], [-6, 2], [-1, 1], [1, 1], [-3, 1], [3, 1]].forEach(([dx, dy]) => c.fillRect(lx + dx, top + dy, 1, 1));
      // ngọn hải đăng nhỏ bên trái
      const hx = Math.round(W * 0.09); c.fillStyle = th.near; c.fillRect(hx - 5, sea0 - 3, 11, 3);
      for (let k = 0; k < 12; k++) { c.fillStyle = k % 4 < 2 ? '#e8e4f0' : '#d0485a'; c.fillRect(hx - 1 - (k < 6 ? 1 : 0), sea0 - 4 - k, k < 6 ? 4 : 3, 1); }
      c.fillStyle = '#3a3550'; c.fillRect(hx - 2, sea0 - 18, 5, 2);
      return true;
    }
    function frame() {
      if (!layer && !build()) return;
      g.drawImage(layer, 0, 0);
      // sao lấp lánh
      for (const s of stars) { const a = 0.5 + 0.5 * Math.sin(t * 2 + s.p); if (a < 0.25) continue; g.fillStyle = a > 0.8 ? '#ffffff' : '#9fb4ff'; g.fillRect(s.x, s.y, 1, 1); if (s.s && a > 0.9) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); } }
      // sao băng thỉnh thoảng
      if (th.stars && !shoot && Math.random() < 0.004) shoot = { x: W * (0.3 + Math.random() * 0.6), y: 4 + Math.random() * sea0 * 0.3, l: 0 };
      if (shoot) { shoot.l += 1; g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { g.globalAlpha = 1 - k / 6; g.fillRect(Math.round(shoot.x - shoot.l * 2 + k * 2), Math.round(shoot.y + shoot.l - k), 1, 1); } g.globalAlpha = 1; if (shoot.l > 18) shoot = null; }
      // mặt trời / trăng (khối tròn pixel) + phản chiếu trên biển
      const sx = Math.round(W * 0.25), sy = Math.round(sea0 * (th === THEMES.dusk ? 0.78 : 0.3)), sr = Math.max(5, Math.round(H * 0.06));
      g.fillStyle = th.sun; for (let y = -sr; y <= sr; y++) { const w = Math.round(Math.sqrt(sr * sr - y * y)); g.fillRect(sx - w, sy + y, w * 2 + 1, 1); }
      if (th === THEMES.night) { g.fillStyle = th.sky[Math.min(th.sky.length - 1, Math.floor((sy - 1) / Math.ceil(sea0 / th.sky.length)))]; for (let y = -sr; y <= sr; y++) { const w = Math.round(Math.sqrt(sr * sr - y * y)); g.fillRect(sx - w + Math.round(sr * 0.6), sy + y - 1, w * 2 + 1, 1); } } // trăng khuyết
      // mây trôi
      for (const c of clouds) { c.x += c.v / 12; if (c.x - c.w > W) c.x = -c.w * 2; g.fillStyle = th.cloud; const x = Math.round(c.x), y = Math.round(c.y), w = Math.round(c.w);
        g.fillRect(x, y, w, 3); g.fillRect(x + 3, y - 2, w - 8, 2); g.fillRect(x + w * 0.3, y - 4, w * 0.3, 2); g.globalAlpha = 0.35; g.fillRect(x + 2, y + 3, w - 4, 1); g.globalAlpha = 1; }
      // chim bay
      for (const b of birds) { b.x += b.v / 12; if (b.x > W + 30) { b.x = -40 - Math.random() * 120; b.y = sea0 * (0.2 + Math.random() * 0.3); } const f = Math.floor(t * 6 + b.v) % 2, x = Math.round(b.x), y = Math.round(b.y + Math.sin(t + b.v) * 2);
        g.fillStyle = th === THEMES.day ? '#2c3e50' : '#0a0a1a'; g.fillRect(x, y, 1, 1); g.fillRect(x - 1, y - f, 1, 1); g.fillRect(x + 1, y - f, 1, 1); g.fillRect(x - 2, y - 1 + f, 1, 1); g.fillRect(x + 2, y - 1 + f, 1, 1); }
      // biển: dải màu + vệt sóng lăn tăn + vệt sáng phản chiếu
      const sb = Math.ceil((H - sea0) / th.sea.length); th.sea.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, sea0 + i * sb, W, sb + 1); });
      g.fillStyle = 'rgba(255,255,255,.35)';
      for (let y = sea0 + 2, k = 0; y < H; y += 4, k++) { const sp = 30 + (k * 13) % 23, off = (t * (3 + k * 0.7) + k * 17) % sp; for (let x = -sp + off; x < W; x += sp) g.fillRect(Math.round(x + Math.sin(t + x) * 1.5), y, 2 + (k % 3), 1); }
      g.fillStyle = th.glow; for (let y = sea0 + 1, k = 0; y < H; y += 2, k++) { const w = Math.max(1, Math.round(sr * 1.2 - k * 0.6 + Math.sin(t * 3 + k) * 1.5)); g.globalAlpha = 0.55; g.fillRect(sx - w, y, w * 2, 1); } g.globalAlpha = 1;
      // đèn hải đăng nhấp nháy
      const hx = Math.round(W * 0.09), on = Math.sin(t * 2.2) > 0; g.fillStyle = on ? '#fff3a0' : '#8a7a40'; g.fillRect(hx - 1, sea0 - 17, 3, 1);
      if (on && th !== THEMES.day) { g.globalAlpha = 0.12; g.fillStyle = '#fff3a0'; for (let k = 1; k < 22; k++) g.fillRect(hx + 2 + k, sea0 - 17 - Math.round(k * 0.15), 1, 1 + Math.round(k * 0.3)); g.globalAlpha = 1; }
      // đom đóm / bụi sáng bay lơ lửng
      if (th !== THEMES.day) for (const f of flies) { f.x += Math.sin(t * f.v + f.p) * 0.15; f.y += Math.cos(t * f.v * 0.7 + f.p) * 0.1; const a = 0.5 + 0.5 * Math.sin(t * 3 * f.v + f.p); if (a < 0.3) continue; g.fillStyle = a > 0.75 ? '#fff6a8' : '#d8c75a'; g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); }
    }
    let alive = true, vis = true, timer = 0;
    const tick = () => { if (!alive) return; if (vis && !document.hidden) { t += 1 / 12; frame(); } timer = setTimeout(tick, reduce ? 1000 : 1000 / 12); };
    const io = new IntersectionObserver((es) => { vis = es[0].isIntersecting; }); io.observe(host);
    const ro = new ResizeObserver(() => { layer = null; }); ro.observe(host);
    tick();
    return { destroy() { alive = false; clearTimeout(timer); io.disconnect(); ro.disconnect(); cv.remove(); }, theme(n) { th = THEMES[n === 'auto' ? autoTheme() : n] || th; layer = null; } };
  }
  window.PixelBG = { mount };
})();
