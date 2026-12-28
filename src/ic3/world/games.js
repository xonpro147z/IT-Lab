// IT Island – các trò chơi pixel trên máy tính ở Phòng tin học: Rắn săn mồi, Phá gạch, Chim vượt ống, Xếp gạch, Bắn phi thuyền.
// Màn hình 160×120 điểm ảnh, phóng to kiểu pixel. Phím: mũi tên / W A S D, Space; Esc để thoát.
import { createKeys } from './keys.js';
export const GAMES = [
  { id: 'snake', name: 'Rắn săn mồi', icon: '🐍', help: 'Mũi tên để đổi hướng, ăn táo để dài ra' },
  { id: 'breakout', name: 'Phá gạch', icon: '🧱', help: '← → điều khiển thanh đỡ, Space để thả bóng' },
  { id: 'flappy', name: 'Chim vượt ống', icon: '🐤', help: 'Space hoặc ↑ để vỗ cánh' },
  { id: 'tetris', name: 'Xếp gạch', icon: '🟦', help: '← → di chuyển, ↑ xoay, ↓ rơi nhanh, Space thả' },
  { id: 'invaders', name: 'Bắn phi thuyền', icon: '👾', help: '← → di chuyển, Space để bắn' },
];
const PAL = { bg: '#0f1226', fg: '#e8f1ff', a: '#ff5c8a', b: '#5cf2a4', c: '#ffd25c', d: '#5ca8ff', e: '#b388ff', g: '#2a2f55' };
// phông chữ pixel 3×5
const FONT = { '0': '7557', '1': '2262', '2': '6247', '3': '6616', '4': '5571', '5': '7616', '6': '3757', '7': '7111', '8': '7577', '9': '7574', ':': '0202', ' ': '0000' };
function drawNum(g, str, x, y, col, s = 1) {
  g.fillStyle = col; for (const ch of String(str)) { const f = FONT[ch] || FONT[' ']; for (let r = 0; r < 4; r++) { const v = parseInt(f[r], 16); for (let c = 0; c < 3; c++) if (v & (4 >> c)) g.fillRect(x + c * s, y + r * s + (r === 3 ? s : 0), s, r === 1 || r === 2 ? s : s); } x += 4 * s; }
}
export function createGames(box, { tone, store, key, onExit }) {
  const all = store.get('thl.ic3.games', {}); const hs = all[key] || {}; const saveHS = () => { all[key] = hs; store.set('thl.ic3.games', all); };
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120; cv.className = 'pix';
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  let G = null, raf = 0, keys = new Set(), last = 0, pressed = new Set();
  const beep = (f, d = 0.06, t = 'square') => tone && tone([f], d, t, 0, 0.06);
  function menu() {
    stop();
    box.innerHTML = `<div class="gmenu">${GAMES.map((x) => `<button data-g="${x.id}"><i>${x.icon}</i><b>${x.name}</b><small>Kỷ lục: ${hs[x.id] || 0}</small></button>`).join('')}</div>`;
    box.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => start(b.dataset.g)));
  }
  function start(id) {
    stop(); const info = GAMES.find((x) => x.id === id);
    box.innerHTML = `<div class="gwrap"><div class="ghead"><button class="btn sm ghost" id="gBack">‹ Danh sách</button><b>${info.icon} ${info.name}</b><span id="gScore">Điểm 0 · Kỷ lục ${hs[id] || 0}</span></div><div class="gscreen"></div><p class="muted ghelp">${info.help} · <kbd>P</kbd> tạm dừng · <kbd>Esc</kbd> thoát</p></div>`;
    box.querySelector('.gscreen').appendChild(cv); box.querySelector('#gBack').onclick = menu;
    G = MAKE[id](); G.id = id; G.score = 0; G.over = false; G.paused = false; last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function stop() { cancelAnimationFrame(raf); G = null; }
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!G) return; KS.prune();
    if (!G.over && !G.paused) G.step(dt);
    g.fillStyle = PAL.bg; g.fillRect(0, 0, 160, 120); G.draw();
    drawNum(g, G.score, 3, 3, PAL.fg);
    if (G.paused) banner('TẠM DỪNG', 'Bấm P để chơi tiếp');
    if (G.over) banner('KẾT THÚC', 'Bấm Space để chơi lại');
    pressed.clear();
    const el = box.querySelector('#gScore'); if (el) el.textContent = `Điểm ${G.score} · Kỷ lục ${Math.max(hs[G.id] || 0, G.score)}`;
  }
  function banner(t, s) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 44, 160, 32); g.fillStyle = PAL.c; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillText(t, 80, 57); g.fillStyle = PAL.fg; g.font = '7px monospace'; g.fillText(s, 80, 69); g.textAlign = 'left'; }
  function gameOver() { if (G.over) return; G.over = true; beep(196, 0.25, 'sawtooth'); if (G.score > (hs[G.id] || 0)) { hs[G.id] = G.score; saveHS(); setTimeout(() => beep(1046, 0.15), 250); } }
  const K = (...c) => c.some((x) => keys.has(x)), P = (...c) => c.some((x) => pressed.has(x));
  function onKey(e) {
    if (!box.isConnected) return detach();
    if (e.type === 'keydown') {
      if (e.code === 'Escape') { if (G) { menu(); } else onExit && onExit(); e.preventDefault(); e.stopPropagation(); return; }
      if (!G) return;
      e.preventDefault(); e.stopPropagation(); KS.down(e);
      if (e.code === 'KeyP') G.paused = !G.paused;
      if (G.over && e.code === 'Space') start(G.id);
    } else { KS.up(e); }
  }
  const KS = createKeys({ press: (c, { repeat }) => { if (!repeat) pressed.add(c); keys.add(c); }, release: (c) => keys.delete(c) }); // chịu được Telex
  const away = () => { KS.clear(); keys.clear(); if (G && !G.over) G.paused = true; }; // đổi cửa sổ khi đang giữ phím: nhả hết và tạm dừng
  addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true); addEventListener('blur', away);
  function detach() { stop(); removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true); removeEventListener('blur', away); }
  const rnd = (n) => Math.floor(Math.random() * n);
  const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], UP = ['ArrowUp', 'KeyW'], DOWN = ['ArrowDown', 'KeyS'];

  const MAKE = {
    // ---------- Rắn săn mồi ----------
    snake() {
      const C = 5, CW = 32, CH = 22, oy = 10; let body = [[10, 11], [9, 11], [8, 11]], dir = [1, 0], nd = [1, 0], t = 0, food = null;
      const place = () => { do food = [rnd(CW), rnd(CH)]; while (body.some((b) => b[0] === food[0] && b[1] === food[1])); }; place();
      return {
        step(dt) {
          if (P(...LEFT) && dir[0] !== 1) nd = [-1, 0]; if (P(...RIGHT) && dir[0] !== -1) nd = [1, 0]; if (P(...UP) && dir[1] !== 1) nd = [0, -1]; if (P(...DOWN) && dir[1] !== -1) nd = [0, 1];
          t += dt; const sp = Math.max(0.06, 0.14 - this.score * 0.002); if (t < sp) return; t = 0; dir = nd;
          const h = [body[0][0] + dir[0], body[0][1] + dir[1]];
          if (h[0] < 0 || h[1] < 0 || h[0] >= CW || h[1] >= CH || body.some((b) => b[0] === h[0] && b[1] === h[1])) return gameOver();
          body.unshift(h); if (h[0] === food[0] && h[1] === food[1]) { this.score++; beep(880); place(); } else body.pop();
        },
        draw() { g.fillStyle = PAL.g; g.fillRect(0, oy, 160, CH * C); g.fillStyle = PAL.a; g.fillRect(food[0] * C + 1, oy + food[1] * C + 1, 3, 3); g.fillStyle = '#7ddc5a'; g.fillRect(food[0] * C + 2, oy + food[1] * C, 1, 1); body.forEach((b, i) => { g.fillStyle = i ? PAL.b : PAL.c; g.fillRect(b[0] * C, oy + b[1] * C, C - 1, C - 1); }); },
      };
    },
    // ---------- Phá gạch ----------
    breakout() {
      const bricks = []; const cols = [PAL.a, PAL.c, PAL.b, PAL.d, PAL.e];
      const build = () => { for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) bricks.push({ x: 5 + c * 15, y: 16 + r * 6, a: 1, col: cols[r] }); }; build();
      let px = 68, ball = { x: 80, y: 100, vx: 0, vy: 0, stuck: true }, lives = 3;
      return {
        step(dt) {
          if (K(...LEFT)) px -= 110 * dt; if (K(...RIGHT)) px += 110 * dt; px = Math.max(0, Math.min(136, px));
          if (ball.stuck) { ball.x = px + 12; ball.y = 106; if (P('Space', ...UP)) { ball.stuck = false; ball.vx = 50; ball.vy = -80; } return; }
          ball.x += ball.vx * dt; ball.y += ball.vy * dt;
          if (ball.x < 1 || ball.x > 158) { ball.vx *= -1; ball.x = Math.max(1, Math.min(158, ball.x)); beep(440, 0.02); } if (ball.y < 10) { ball.vy = Math.abs(ball.vy); beep(440, 0.02); }
          if (ball.y > 108 && ball.y < 112 && ball.x > px - 2 && ball.x < px + 26 && ball.vy > 0) { ball.vy = -Math.abs(ball.vy) * 1.02; ball.vx = ((ball.x - px - 12) / 12) * 90; beep(523, 0.03); }
          if (ball.y > 122) { lives--; beep(150, 0.2, 'sawtooth'); if (lives <= 0) return gameOver(); ball.stuck = true; }
          for (const b of bricks) if (b.a && ball.x > b.x && ball.x < b.x + 14 && ball.y > b.y && ball.y < b.y + 5) { b.a = 0; ball.vy *= -1; this.score += 10; beep(660 + (b.y % 30) * 10, 0.04); break; }
          if (bricks.every((b) => !b.a)) { bricks.length = 0; build(); ball.stuck = true; beep(1046, 0.2); }
        },
        draw() { for (const b of bricks) if (b.a) { g.fillStyle = b.col; g.fillRect(b.x, b.y, 14, 5); } g.fillStyle = PAL.d; g.fillRect(px, 110, 24, 3); g.fillStyle = PAL.fg; g.fillRect(ball.x - 1, ball.y - 1, 2, 2); for (let i = 0; i < lives; i++) { g.fillStyle = PAL.a; g.fillRect(150 - i * 5, 3, 3, 3); } },
      };
    },
    // ---------- Chim vượt ống ----------
    flappy() {
      let y = 60, vy = 0, pipes = [], t = 1, started = false;
      return {
        step(dt) {
          if (P('Space', ...UP)) { vy = -95; started = true; beep(700, 0.03); }
          if (!started) { y = 60 + Math.sin(performance.now() / 200) * 3; return; }
          vy += 260 * dt; y += vy * dt; t -= dt;
          if (t <= 0) { t = 1.5; pipes.push({ x: 165, gap: 30 + rnd(50), s: 0 }); }
          for (const p of pipes) { p.x -= 55 * dt; if (!p.s && p.x < 36) { p.s = 1; this.score++; beep(988, 0.05); } if (p.x < 44 && p.x > 26 && (y < p.gap - 18 || y > p.gap + 18)) return gameOver(); }
          pipes = pipes.filter((p) => p.x > -20); if (y > 116 || y < 0) gameOver();
        },
        draw() { g.fillStyle = '#163a5f'; g.fillRect(0, 0, 160, 120); g.fillStyle = '#2b6e3f'; g.fillRect(0, 112, 160, 8); for (const p of pipes) { g.fillStyle = PAL.b; g.fillRect(p.x, 0, 14, p.gap - 18); g.fillRect(p.x, p.gap + 18, 14, 120); g.fillStyle = '#3ad17e'; g.fillRect(p.x - 2, p.gap - 22, 18, 4); g.fillRect(p.x - 2, p.gap + 18, 18, 4); } g.fillStyle = PAL.c; g.fillRect(34, y - 3, 7, 6); g.fillStyle = '#ff8a3d'; g.fillRect(41, y - 1, 3, 2); g.fillStyle = '#000'; g.fillRect(38, y - 2, 1, 1); if (!started) { g.fillStyle = PAL.fg; g.font = '7px monospace'; g.fillText('Bấm Space để bay', 48, 90); } },
      };
    },
    // ---------- Xếp gạch ----------
    tetris() {
      const CW = 10, CH = 20, C = 5, ox = 55, oy = 10; const B = Array.from({ length: CH }, () => Array(CW).fill(0));
      const SH = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 0]]]; const COL = [PAL.d, PAL.c, PAL.e, PAL.a, '#ff9f43', PAL.b, '#5cf2f2'];
      let cur, t = 0, lines = 0; const fits = (m, x, y) => m.every((row, r) => row.every((v, c) => !v || (x + c >= 0 && x + c < CW && y + r < CH && (y + r < 0 || !B[y + r][x + c]))));
      const spawn = () => { const k = rnd(7); cur = { m: SH[k], k, x: 3, y: -1 }; if (!fits(cur.m, cur.x, cur.y + 1)) gameOver(); }; spawn();
      const lock = () => { cur.m.forEach((row, r) => row.forEach((v, c) => { if (v && cur.y + r >= 0) B[cur.y + r][cur.x + c] = cur.k + 1; })); let n = 0; for (let r = CH - 1; r >= 0; r--) if (B[r].every(Boolean)) { B.splice(r, 1); B.unshift(Array(CW).fill(0)); n++; r++; } if (n) { lines += n; this_.score += [0, 40, 100, 300, 1200][n]; beep(880 + n * 120, 0.1); } else beep(220, 0.03); spawn(); };
      let this_;
      return this_ = {
        step(dt) {
          if (P(...LEFT) && fits(cur.m, cur.x - 1, cur.y)) cur.x--; if (P(...RIGHT) && fits(cur.m, cur.x + 1, cur.y)) cur.x++;
          if (P(...UP)) { const r = cur.m[0].map((_, i) => cur.m.map((row) => row[i]).reverse()); if (fits(r, cur.x, cur.y)) cur.m = r; else if (fits(r, cur.x - 1, cur.y)) { cur.m = r; cur.x--; } }
          if (P('Space')) { while (fits(cur.m, cur.x, cur.y + 1)) cur.y++; lock(); return; }
          t += dt * (K(...DOWN) ? 8 : 1); const sp = Math.max(0.12, 0.6 - lines * 0.02); if (t < sp) return; t = 0;
          if (fits(cur.m, cur.x, cur.y + 1)) cur.y++; else lock();
        },
        draw() { g.fillStyle = PAL.g; g.fillRect(ox, oy, CW * C, CH * C); B.forEach((row, r) => row.forEach((v, c) => { if (v) { g.fillStyle = COL[v - 1]; g.fillRect(ox + c * C, oy + r * C, C - 1, C - 1); } })); if (cur) cur.m.forEach((row, r) => row.forEach((v, c) => { if (v && cur.y + r >= 0) { g.fillStyle = COL[cur.k]; g.fillRect(ox + (cur.x + c) * C, oy + (cur.y + r) * C, C - 1, C - 1); } })); g.fillStyle = PAL.fg; g.font = '7px monospace'; g.fillText('Hàng: ' + lines, 112, 20); },
      };
    },
    // ---------- Bắn phi thuyền ----------
    invaders() {
      let px = 76, shots = [], bombs = [], fleet = [], dx = 12, t = 0, cool = 0, wave = 1;
      const build = () => { fleet = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) fleet.push({ x: 20 + c * 15, y: 14 + r * 10, a: 1, r }); }; build();
      const alien = (x, y, r, f) => { g.fillStyle = [PAL.a, PAL.e, PAL.d, PAL.b][r]; const p = f ? ['01110', '11111', '10101', '01010'] : ['01110', '11111', '10101', '10001']; p.forEach((row, i) => [...row].forEach((v, j) => { if (v === '1') g.fillRect(x + j, y + i, 1, 1); })); };
      return {
        step(dt) {
          if (K(...LEFT)) px -= 90 * dt; if (K(...RIGHT)) px += 90 * dt; px = Math.max(2, Math.min(150, px)); cool -= dt;
          if (K('Space') && cool <= 0) { shots.push({ x: px + 4, y: 104 }); cool = 0.35; beep(1200, 0.03); }
          shots.forEach((s) => (s.y -= 140 * dt)); bombs.forEach((b) => (b.y += 60 * dt));
          t += dt; const alive = fleet.filter((f) => f.a);
          if (t > Math.max(0.15, 0.6 - (32 - alive.length) * 0.015 - wave * 0.04)) { t = 0; const edge = alive.some((f) => f.x + dx > 152 || f.x + dx < 2); if (edge) { dx = -dx; fleet.forEach((f) => (f.y += 4)); } else fleet.forEach((f) => (f.x += dx / 3)); beep(110, 0.03, 'triangle'); if (alive.length && Math.random() < 0.5) { const s = alive[rnd(alive.length)]; bombs.push({ x: s.x + 2, y: s.y + 5 }); } }
          for (const s of shots) for (const f of fleet) if (f.a && s.y > f.y && s.y < f.y + 5 && s.x >= f.x && s.x <= f.x + 5) { f.a = 0; s.y = -9; this.score += 10 * (4 - f.r); beep(330, 0.06, 'sawtooth'); }
          shots = shots.filter((s) => s.y > 0); bombs = bombs.filter((b) => b.y < 120);
          if (bombs.some((b) => b.y > 104 && b.y < 112 && b.x > px && b.x < px + 9) || alive.some((f) => f.y > 98)) return gameOver();
          if (!alive.length) { wave++; build(); beep(1046, 0.2); }
        },
        draw() { const f = Math.floor(performance.now() / 400) % 2; for (const a of fleet) if (a.a) alien(a.x, a.y, a.r, f); g.fillStyle = PAL.b; g.fillRect(px, 108, 9, 3); g.fillRect(px + 3, 105, 3, 3); g.fillStyle = PAL.c; shots.forEach((s) => g.fillRect(s.x, s.y, 1, 3)); g.fillStyle = PAL.a; bombs.forEach((b) => g.fillRect(b.x, b.y, 1, 3)); for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect((i * 53) % 160, (i * 37 + Math.floor(performance.now() / 50)) % 120, 1, 1); } },
      };
    },
  };
  menu();
  return { menu, close: detach };
}
