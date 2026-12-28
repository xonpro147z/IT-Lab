// Đỉnh cao tinh thông – cảnh núi phong cách tranh phẳng (Canvas 2D, không thư viện, chạy được máy 2GB).
// Cả ngọn núi luôn nằm trọn trong khung: thấy mọi bạn đang leo, như bản đồ chinh phục.
// createMountain(canvas, { lite, padRight: () => px che bên phải }) → { update({ climbers }), celebrate(kind), destroy() }
// climber: { pid, name, t (0..1), me, done, hue }
const TAU = Math.PI * 2;
const W = 1600, H = 900, PEAK = { x: 800, y: 120 }, FOOT = 900;

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296; }
export const hueOf = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
// nửa bề rộng sườn núi ở độ cao y (vai núi hơi phình như núi thật)
const half = (y) => 980 * Math.pow(Math.max(0, (y - PEAK.y) / (FOOT - PEAK.y)), 0.9);

// đường mòn zíc zắc: càng lên càng hẹp
const PTS = [[860, 860], [430, 775], [1150, 655], [560, 545], [1000, 445], [690, 350], [880, 262], [800, 150]];
const LEN = [0]; for (let i = 1; i < PTS.length; i++) LEN.push(LEN[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
const at = (t) => { const d = Math.max(0, Math.min(1, t)) * LEN[LEN.length - 1]; let i = 1; while (i < LEN.length - 1 && LEN[i] < d) i++; const k = (d - LEN[i - 1]) / (LEN[i] - LEN[i - 1] || 1); return { x: PTS[i - 1][0] + (PTS[i][0] - PTS[i - 1][0]) * k, y: PTS[i - 1][1] + (PTS[i][1] - PTS[i - 1][1]) * k }; };

// 3 ngọn núi ở 3 nơi khác nhau: cùng đường mòn/luật, khác cảnh vật
export const MAPS = {
  snow: { name: 'Đỉnh Tuyết', place: 'Dãy Himalaya', sky: ['#8ccfe6', '#bfe3ee', '#e6f4f4'], sun: ['#ffe58a', '#fff1b3'], far: ['#a9cdd8', '#9cc2ce', '#eef7f9'], face: ['#7fb3bd', '#5f93a1'], cap: ['#f3fafc', '#d3e6ee'], patch: 'rgba(255,255,255,.85)', pine: ['#5b8f99', '#4d7f8b', '#41717e', '#36626f'], fog: '230,244,246' },
  volcano: { name: 'Núi Lửa', place: 'Đảo Lửa Thái Bình Dương', sky: ['#f6a96b', '#f8c99a', '#fde8d0'], sun: ['#ffd27a', '#ffe9b0'], far: ['#c98f7a', '#b77d6a', '#e9c4b2'], face: ['#7a5b56', '#5a4240'], cap: ['#3c2b2a', '#2c201f'], patch: 'rgba(255,120,40,.85)', pine: ['#6b4e45', '#5a4039', '#4a332e', '#3b2824'], fog: '250,220,200' },
  jungle: { name: 'Fansipan', place: 'Hoàng Liên Sơn, Lào Cai', sky: ['#7cc7f0', '#b8e3f5', '#effaf2'], sun: ['#fff1a0', '#fffbe0'], far: ['#8fc3a8', '#7fb59a', '#d9efe3'], face: ['#5fa66e', '#468a57'], cap: ['#9aa6a0', '#7d8a84'], patch: 'rgba(210,240,200,.6)', pine: ['#4f9a5f', '#3f8a50', '#317a43', '#256a37'], fog: '235,248,240' },
};
function scenery(lite) {
  const r = rng(11), patches = [], pines = [], far = [];
  for (let i = 0; i < (lite ? 14 : 26); i++) { const y = 390 + r() * 380, x = PEAK.x + (r() * 2 - 1) * half(y) * 0.8; patches.push({ x, y, w: 14 + r() * 26, h: 4 + r() * 5 }); } // mảng tuyết trên sườn
  for (let row = 0; row < 4; row++) for (let x = -40; x < W + 40; x += lite ? 34 : 20) pines.push({ x: x + r() * 18, y: 760 + row * 38 + r() * 14, s: 26 + row * 7 + r() * 10, row }); // rừng thông chân núi
  for (const [cx, w, h] of [[150, 520, 330], [1460, 560, 360], [420, 420, 230], [1220, 460, 250]]) far.push({ cx, w, h });
  const clouds = [[230, 300, 1.2], [1330, 250, 1.4], [1040, 170, 0.8], [380, 470, 0.9], [1450, 520, 1]].slice(0, lite ? 3 : 5).map(([x, y, s]) => ({ x, y, s, v: 6 + r() * 8 }));
  return { patches, pines, far, clouds };
}

export function createMountain(cv, opt = {}) {
  const M = MAPS[opt.map] || MAPS.snow, kind = MAPS[opt.map] ? opt.map : 'snow';
  const lite = !!opt.lite || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = cv.getContext('2d'), sc = scenery(lite), CPS = [0.2, 0.4, 0.6, 0.8], STAGE = ['Khu rừng', 'Vách đá', 'Vùng tuyết', 'Đỉnh núi'];
  let vw = 0, vh = 0, raf = 0, last = performance.now(), dead = false, gate = 0;
  const C = new Map(), parts = []; let banner = null;
  const ro = new ResizeObserver(fit); ro.observe(cv.parentElement || cv);
  function fit() {
    const r = (cv.parentElement || cv).getBoundingClientRect(), dpr = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1);
    vw = Math.max(200, r.width); vh = Math.max(160, r.height); cv.width = vw * dpr; cv.height = vh * dpr; cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    const pr = opt.padRight ? opt.padRight() : 0, pl = opt.padLeft ? opt.padLeft() : 0, k = Math.max((vw - pr - pl) / W, vh / H), ox = pl + (vw - pr - pl - W * k) / 2, oy = Math.min(0, vh - H * k); // phủ kín khung, đỉnh núi ở giữa
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
  }
  fit();

  function update(st) {
    const seen = new Set();
    for (const p of st.climbers || []) {
      seen.add(p.pid); let c = C.get(p.pid);
      if (!c) { c = { pid: p.pid, t: p.t, shown: p.t, hop: 0, hue: p.hue ?? hueOf(p.pid) }; C.set(p.pid, c); }
      if (p.t > c.t + 1e-6) { c.hop = 1; if (p.me) burst(at(p.t), c.hue, 12); }
      Object.assign(c, { t: p.t, name: p.name, me: !!p.me, done: p.done }); if (p.pic && p.pic !== c.src) { c.src = p.pic; c.img = new Image(); c.img.src = p.pic; }
    }
    for (const id of [...C.keys()]) if (!seen.has(id)) C.delete(id);
  }
  function burst(p, hue, n) { if (lite) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 80 + Math.random() * 160; parts.push({ x: p.x, y: p.y - 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150, life: 1, hue: hue + Math.random() * 80, s: 5 + Math.random() * 6 }); } }
  function celebrate(kind) {
    banner = { txt: kind === 'peak' ? 'ĐÃ CHINH PHỤC ĐỈNH NÚI!' : kind, t: 0, peak: kind === 'peak' };
    if (kind === 'peak' && !lite) for (let i = 0; i < 6; i++) setTimeout(() => !dead && burst({ x: PEAK.x + (Math.random() - 0.5) * 500, y: PEAK.y + 40 + Math.random() * 150 }, Math.random() * 360, 40), i * 280);
  }

  // ---------- vẽ (toạ độ thế giới 1600×900) ----------
  function sky(now) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, M.sky[0]); gr.addColorStop(0.55, M.sky[1]); gr.addColorStop(1, M.sky[2]);
    g.fillStyle = gr; g.fillRect(-W, -H, W * 3, H * 3);
    const sx = PEAK.x - 40, sy = 70, glow = g.createRadialGradient(sx, sy, 60, sx, sy, 520); // mặt trời toả nắng sau đỉnh
    glow.addColorStop(0, 'rgba(255,235,150,.85)'); glow.addColorStop(0.35, 'rgba(255,240,190,.35)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(sx - 600, sy - 600, 1200, 1200);
    if (!lite) { g.save(); g.translate(sx, sy); g.rotate(now / 40000); g.fillStyle = 'rgba(255,245,200,.18)'; for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); g.beginPath(); g.moveTo(0, 0); g.lineTo(700, -40); g.lineTo(700, 40); g.fill(); } g.restore(); }
    g.fillStyle = M.sun[0]; g.beginPath(); g.arc(sx, sy, 105, 0, TAU); g.fill(); g.fillStyle = M.sun[1]; g.beginPath(); g.arc(sx, sy, 80, 0, TAU); g.fill();
  }
  function farHills() {
    for (const f of sc.far) {
      const top = FOOT - f.h - 260;
      g.fillStyle = M.far[0]; g.beginPath(); g.moveTo(f.cx - f.w, FOOT); g.lineTo(f.cx, top); g.lineTo(f.cx + f.w, FOOT); g.fill();
      g.fillStyle = M.far[1]; g.beginPath(); g.moveTo(f.cx, top); g.lineTo(f.cx + f.w, FOOT); g.lineTo(f.cx + f.w * 0.15, FOOT); g.fill();
      if (kind === 'volcano') continue; g.fillStyle = M.far[2]; g.beginPath(); g.moveTo(f.cx, top); g.lineTo(f.cx - f.w * 0.16, top + 80); g.lineTo(f.cx - f.w * 0.05, top + 65); g.lineTo(f.cx + f.w * 0.05, top + 90); g.lineTo(f.cx + f.w * 0.17, top + 78); g.fill();
    }
  }
  function cloud(x, y, s, a) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, 120 * s, 26 * s, 0, 0, TAU); g.ellipse(x - 50 * s, y - 14 * s, 55 * s, 30 * s, 0, 0, TAU); g.ellipse(x + 30 * s, y - 24 * s, 62 * s, 38 * s, 0, 0, TAU); g.fill(); }
  function mountain() {
    const ridge = (y) => PEAK.x + 15 + (y - PEAK.y) * 0.13 + Math.sin(y * 0.05) * 14; // sống núi chia mặt nắng / mặt khuất
    g.fillStyle = M.face[0]; g.beginPath(); g.moveTo(PEAK.x, PEAK.y); for (let y = PEAK.y; y <= FOOT + 10; y += 20) g.lineTo(PEAK.x - half(y) - Math.sin(y * 0.035) * 10, y); g.lineTo(ridge(FOOT + 10), FOOT + 10); for (let y = FOOT; y >= PEAK.y; y -= 30) g.lineTo(ridge(y), y); g.fill();
    g.fillStyle = M.face[1]; g.beginPath(); g.moveTo(PEAK.x, PEAK.y); for (let y = PEAK.y; y <= FOOT + 10; y += 30) g.lineTo(ridge(y), y); for (let y = FOOT + 10; y >= PEAK.y; y -= 20) g.lineTo(PEAK.x + half(y) + Math.sin(y * 0.035 + 1) * 10, y); g.fill();
    // mũ tuyết + bóng xanh nhạt bên khuất
    const SN = 330, snowEdge = (x) => SN + Math.sin(x * 0.045) * 16 + Math.cos(x * 0.021) * 12;
    if (kind === 'jungle') terraces(); g.fillStyle = M.cap[0]; g.beginPath(); g.moveTo(PEAK.x, PEAK.y);
    for (let y = PEAK.y; y <= SN; y += 10) g.lineTo(PEAK.x - half(y) - 3, y);
    for (let x = PEAK.x - half(SN); x <= PEAK.x + half(SN); x += 12) g.lineTo(x, Math.min(snowEdge(x), SN + 26));
    for (let y = SN; y >= PEAK.y; y -= 10) g.lineTo(PEAK.x + half(y) + 3, y); g.fill();
    g.fillStyle = M.cap[1]; g.beginPath(); g.moveTo(PEAK.x, PEAK.y); for (let y = PEAK.y; y <= SN + 16; y += 12) g.lineTo(ridge(y), y); for (let y = SN + 10; y >= PEAK.y; y -= 10) g.lineTo(PEAK.x + half(y) + 3, y); g.fill();
    g.fillStyle = M.patch; for (const p of sc.patches) { g.beginPath(); if (kind === 'volcano') g.ellipse(p.x, p.y, p.h * 0.9, p.w * 0.9, 0.15, 0, TAU); else g.ellipse(p.x, p.y, p.w, p.h, 0, 0, TAU); g.fill(); } // núi lửa: vệt dung nham dọc sườn
    if (kind === 'volcano') crater(performance.now()); if (kind === 'jungle') summitMark();
  }
  function forest() {
    for (const p of sc.pines) { g.fillStyle = M.pine[p.row]; g.beginPath();
      if (kind === 'jungle') { g.arc(p.x, p.y - p.s * 0.7, p.s * 0.55, 0, TAU); g.arc(p.x - p.s * 0.35, p.y - p.s * 0.4, p.s * 0.4, 0, TAU); g.arc(p.x + p.s * 0.35, p.y - p.s * 0.4, p.s * 0.4, 0, TAU); } // cây lá rộng
      else if (kind === 'volcano') { g.rect(p.x - 2, p.y - p.s * 1.3, 4, p.s * 1.3); g.rect(p.x - p.s * 0.3, p.y - p.s * 0.9, p.s * 0.3, 3); g.rect(p.x, p.y - p.s * 1.1, p.s * 0.28, 3); } // cây cháy trơ cành
      else { g.moveTo(p.x, p.y - p.s * 1.6); g.lineTo(p.x - p.s * 0.45, p.y); g.lineTo(p.x + p.s * 0.45, p.y); }
      g.fill(); }
    const fog = g.createLinearGradient(0, 700, 0, 900); fog.addColorStop(0, `rgba(${M.fog},0)`); fog.addColorStop(0.55, `rgba(${M.fog},.55)`); fog.addColorStop(1, `rgba(${M.fog},.85)`);
    g.fillStyle = fog; g.fillRect(-W, 700, W * 3, 400);
  }
  // miệng núi lửa đỏ rực + khói bốc lên
  function crater(now) {
    const gl = g.createRadialGradient(PEAK.x, PEAK.y + 6, 4, PEAK.x, PEAK.y + 6, 90); gl.addColorStop(0, 'rgba(255,200,60,.95)'); gl.addColorStop(0.4, 'rgba(255,90,20,.6)'); gl.addColorStop(1, 'rgba(255,60,0,0)');
    g.fillStyle = gl; g.beginPath(); g.ellipse(PEAK.x, PEAK.y + 8, 90, 34, 0, 0, TAU); g.fill();
    g.fillStyle = '#ff7a1a'; g.beginPath(); g.ellipse(PEAK.x, PEAK.y + 8, 44, 10, 0, 0, TAU); g.fill();
    for (let i = 0; i < (lite ? 3 : 6); i++) { const k = ((now / 4000 + i / 6) % 1), r = 20 + k * 70; g.fillStyle = `rgba(90,80,80,${0.45 * (1 - k)})`; g.beginPath(); g.arc(PEAK.x + Math.sin(i * 2 + k * 3) * 30 * k, PEAK.y - 20 - k * 260, r, 0, TAU); g.fill(); }
  }
  // Fansipan: chóp inox hình tháp trên đỉnh + ruộng bậc thang dưới chân
  function summitMark() { g.fillStyle = '#e8eef2'; g.beginPath(); g.moveTo(PEAK.x - 26, PEAK.y + 30); g.lineTo(PEAK.x, PEAK.y - 34); g.lineTo(PEAK.x + 26, PEAK.y + 30); g.fill(); g.fillStyle = '#b8c4cc'; g.beginPath(); g.moveTo(PEAK.x, PEAK.y - 34); g.lineTo(PEAK.x + 26, PEAK.y + 30); g.lineTo(PEAK.x + 4, PEAK.y + 30); g.fill(); }
  function terraces() { g.strokeStyle = 'rgba(200,230,120,.55)'; g.lineWidth = 6; for (let y = 600; y < 860; y += 26) { g.beginPath(); for (let x = PEAK.x - half(y) * 0.95; x <= PEAK.x + half(y) * 0.95; x += 30) g.lineTo(x, y + Math.sin(x * 0.01 + y) * 10); g.stroke(); } }
  function trail() {
    g.setLineDash([22, 18]); g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.95)';
    g.beginPath(); PTS.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]);
    CPS.forEach((t, i) => cave(at(t), i)); flag(at(1)); const f = at(0); sign({ x: f.x + 120, y: f.y + 10 }, 'Chân núi');
  }
  function cave(p, i) {
    const x = p.x, y = p.y + 6;
    g.fillStyle = 'rgba(30,50,60,.18)'; g.beginPath(); g.ellipse(x, y + 6, 70, 13, 0, 0, TAU); g.fill();
    g.fillStyle = '#9aa3a8'; g.beginPath(); g.moveTo(x - 58, y); g.quadraticCurveTo(x - 60, y - 70, x, y - 72); g.quadraticCurveTo(x + 60, y - 70, x + 58, y); g.fill(); // vòm đá
    g.fillStyle = '#c3cacd'; g.beginPath(); g.moveTo(x - 58, y); g.quadraticCurveTo(x - 60, y - 70, x, y - 72); g.quadraticCurveTo(x - 30, y - 50, x - 30, y); g.fill();
    g.fillStyle = '#4a5358'; g.beginPath(); g.moveTo(x - 28, y); g.quadraticCurveTo(x - 28, y - 42, x, y - 44); g.quadraticCurveTo(x + 28, y - 42, x + 28, y); g.fill(); // cửa hang
    g.fillStyle = '#f4f8fa'; g.beginPath(); g.ellipse(x - 8, y - 70, 34, 7, 0, 0, TAU); g.fill();
    g.save(); g.translate(x - 66, y - 4); g.rotate(-0.35); g.fillStyle = '#3b3b3b'; g.fillRect(0, -16, 34, 12); g.fillStyle = '#ffb020'; for (let s = 0; s < 34; s += 12) g.fillRect(s, -16, 6, 12); g.fillStyle = '#6b5a45'; g.fillRect(4, -4, 4, 14); g.fillRect(26, -4, 4, 14); g.restore(); // rào chắn
    sign({ x: x + 80, y: y - 16 }, `⛺ ${i + 1} · ${STAGE[i]}`);
  }
  function sign(p, txt) {
    g.font = '800 20px Georgia,serif'; const w = g.measureText(txt).width + 34, h = 38, x = p.x - w / 2, y = p.y - h - 20;
    g.fillStyle = '#6e4a2a'; g.fillRect(p.x - 4, y + h - 2, 8, 24);
    g.fillStyle = '#c47a3d'; g.beginPath(); g.moveTo(x + 10, y); g.lineTo(x + w - 10, y); g.lineTo(x + w, y + h / 2); g.lineTo(x + w - 10, y + h); g.lineTo(x + 10, y + h); g.lineTo(x, y + h / 2); g.fill();
    g.strokeStyle = '#7a4b25'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff4dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, p.x, y + h / 2 + 1);
  }
  function flag(p) { const w = Math.sin(performance.now() / 280) * 5; g.fillStyle = '#6b5236'; g.fillRect(p.x - 3, p.y - 95, 6, 95); g.fillStyle = '#ff5a5f'; g.beginPath(); g.moveTo(p.x + 3, p.y - 95); g.quadraticCurveTo(p.x + 35, p.y - 88 + w, p.x + 64, p.y - 80); g.lineTo(p.x + 3, p.y - 62); g.fill(); }
  // nhân vật: thân tròn trắng, mắt to, mũ bảo hiểm màu riêng + phụ kiện (hào quang, gai, sọc) theo id
  function climber(c, now) {
    const p = at(c.shown), s = c.me ? 30 : 25, kind = Math.floor(c.hue / 90);
    const moving = Math.abs(c.t - c.shown) > 0.002, hop = c.hop > 0 ? Math.sin((1 - c.hop) * Math.PI) * 40 : 0, bob = moving ? Math.abs(Math.sin(now / 85)) * 6 : 0;
    const x = p.x, y = p.y - hop - bob;
    g.fillStyle = 'rgba(20,40,50,.22)'; g.beginPath(); g.ellipse(x, p.y + 4, s * 0.95, s * 0.3, 0, 0, TAU); g.fill();
    if (c.me && !c.img) { g.strokeStyle = '#ffd34d'; g.lineWidth = 5; g.beginPath(); g.arc(x, y - s * 0.95, s * 1.25, 0, TAU); g.stroke(); }
    const pic = c.img && c.img.complete && c.img.naturalWidth; if (pic) { // nhân vật của chính em, trong phù hiệu tròn viền màu riêng
      const r = s * 1.12, cy = y - s * 1.05; g.fillStyle = '#eaf6ff'; g.beginPath(); g.arc(x, cy, r, 0, TAU); g.fill(); g.save(); g.clip(); g.drawImage(c.img, x - r, cy - r, r * 2, r * 2); g.restore(); g.strokeStyle = c.me ? '#ffb52b' : `hsl(${c.hue},62%,42%)`; g.lineWidth = c.me ? 6 : 4; g.beginPath(); g.arc(x, cy, r, 0, TAU); g.stroke();
    } else {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y - s * 0.8, s * 1.02, s * 0.92, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#1f2430'; g.beginPath(); g.ellipse(x - s * 0.3, y - s * 0.62, s * 0.11, s * 0.16, 0, 0, TAU); g.ellipse(x + s * 0.3, y - s * 0.62, s * 0.11, s * 0.16, 0, 0, TAU); g.fill();
    g.fillStyle = `hsl(${c.hue},78%,56%)`; g.beginPath(); g.ellipse(x, y - s * 1.02, s * 1.04, s * 0.78, 0, Math.PI, 0); g.fill(); // mũ
    g.fillStyle = `hsl(${c.hue},70%,42%)`; g.fillRect(x - s * 1.04, y - s * 1.06, s * 2.08, s * 0.16);
    if (kind === 0) { g.strokeStyle = '#ffd84d'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - s * 2.05, s * 0.6, s * 0.17, 0, 0, TAU); g.stroke(); }
    if (kind === 1) { g.fillStyle = '#fff'; for (const d of [-0.5, 0, 0.5]) { const b = y - s * 1.65 + Math.abs(d) * s * 0.3; g.beginPath(); g.moveTo(x + d * s - s * 0.13, b); g.lineTo(x + d * s, b - s * 0.4); g.lineTo(x + d * s + s * 0.13, b); g.fill(); } }
    if (kind === 2) { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x - s * 0.12, y - s * 1.8, s * 0.24, s * 0.75); }
    }
    if (c.done) { g.fillStyle = '#ffd34d'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.18 : s * 0.4; g.lineTo(x + s * 1.1 + Math.cos(a) * r, y - s * 1.9 + Math.sin(a) * r); } g.fill(); }
    if (c.me || C.size <= 16) { // đông người thì chỉ ghi tên em, tránh chữ chồng chữ
      const lab = c.me ? 'Em' : String(c.name || '').split(' ').pop(); g.font = `${c.me ? 800 : 700} 18px Inter,system-ui,sans-serif`; const w = g.measureText(lab).width + 16;
      g.fillStyle = c.me ? '#ff8a00' : 'rgba(25,40,55,.7)'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y + 8, w, 26, 13) : g.rect(x - w / 2, y + 8, w, 26); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, x, y + 22);
    }
  }
  function particles(dt) {
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.vy += 380 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt * 0.9; if (q.life <= 0) { parts.splice(i, 1); continue; } g.globalAlpha = q.life; g.fillStyle = `hsl(${q.hue},90%,60%)`; g.fillRect(q.x, q.y, q.s, q.s * 0.6); }
    g.globalAlpha = 1;
  }
  function drawBanner(dt) {
    if (!banner) return; banner.t += dt; if (banner.t > 3.2) { banner = null; return; }
    const a = Math.min(1, banner.t * 3, (3.2 - banner.t) * 2), dpr = cv.width / vw; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = a;
    const fs = Math.round(Math.min(34, 16 + vw / 40)); g.font = `900 ${fs}px Inter,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(banner.txt).width + 48, y = vh * 0.32 - (1 - Math.min(1, banner.t * 3)) * 30, cx = (vw - (opt.padRight ? opt.padRight() : 0)) / 2;
    g.fillStyle = banner.peak ? '#ff8a00' : '#2b6cb0'; g.beginPath(); g.roundRect ? g.roundRect(cx - w / 2, y - fs, w, fs * 2, 16) : g.rect(cx - w / 2, y - fs, w, fs * 2); g.fill();
    g.fillStyle = '#fff'; g.fillText(banner.txt, cx, y + 1); g.restore();
  }
  function frame(now) {
    if (dead || !cv.isConnected) return destroy(); // rời màn hình: tự dọn vòng lặp
    raf = requestAnimationFrame(frame);
    if (!cv.offsetWidth || (lite && now - gate < 33)) return; gate = now; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const c of C.values()) { c.shown += (c.t - c.shown) * Math.min(1, dt * 2.5); if (c.hop > 0) c.hop = Math.max(0, c.hop - dt * 2.2); }
    if (!lite) for (const c of sc.clouds) c.x = ((c.x + c.v * dt + 200) % (W + 400)) - 200;
    sky(now); sc.clouds.slice(0, 3).forEach((c) => cloud(c.x, c.y, c.s, 0.9)); farHills(); mountain(); forest(); trail();
    [...C.values()].sort((a, b) => (a.me ? 1 : 0) - (b.me ? 1 : 0) || at(a.shown).y - at(b.shown).y).forEach((c) => climber(c, now));
    sc.clouds.slice(3).forEach((c) => cloud(c.x, c.y, c.s, 0.75)); particles(dt); drawBanner(dt);
  }
  function destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); }
  raf = requestAnimationFrame(frame);
  return { update, celebrate, destroy, refit: fit, map: kind };
}
