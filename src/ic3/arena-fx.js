// Hiệu ứng màn chiếu Đấu trường: nhạc nền sảnh chờ, tiếng tích tắc 5 giây cuối, chuông đáp án, kèn chiến thắng, pháo giấy.
// Âm thanh tổng hợp bằng WebAudio (không cần tệp nhạc). Bật/tắt lưu ở localStorage.
let ac = null, loop = null, muted = localStorage.getItem('thl.arMute') === '1';
const ctx = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem('thl.arMute', m ? '1' : '0'); if (m) stopLoop(); }

function note(f, t0, dur, type = 'triangle', vol = 0.12) {
  const a = ctx(), o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}
const F = (n) => 440 * 2 ** ((n - 69) / 12); // số nốt MIDI → tần số
function seq(notes, step, type, vol) { if (muted) return; const t = ctx().currentTime + 0.05; notes.forEach((n, i) => n && note(F(n), t + i * step, step * 1.8, type, vol)); }

// nhạc sảnh chờ: vòng lặp 8 nhịp vui tươi
function startLoop() {
  if (muted || loop) return;
  const bass = [48, 0, 55, 0, 53, 0, 55, 0], mel = [72, 76, 79, 76, 77, 74, 79, 0];
  let i = 0;
  loop = setInterval(() => { const t = ctx().currentTime + 0.02; if (bass[i % 8]) note(F(bass[i % 8]), t, 0.3, 'sine', 0.1); if (mel[i % 8] && (i >> 3) % 2) note(F(mel[i % 8]), t, 0.22, 'square', 0.03); i++; }, 260);
}
function stopLoop() { clearInterval(loop); loop = null; }

let lastPhase = '', lastTick = -1;
// gọi mỗi lần trạng thái phòng thay đổi
export function onState(ST) {
  if (!ST) { stopLoop(); lastPhase = ''; return; }
  const k = ST.phase + ':' + ST.qi;
  if (k !== lastPhase) {
    lastPhase = k;
    if (ST.phase === 'lobby') startLoop(); else stopLoop();
    if (ST.phase === 'question') seq([67, 72], 0.09, 'triangle', 0.1);
    if (ST.phase === 'reveal' && !(ST.bell && ST.bell.fell.length)) seq([72, 76, 79, 84], 0.08, 'triangle', 0.12); else if (ST.phase === 'reveal') seq([67, 64, 60], 0.14, 'triangle', 0.1);
    if (ST.phase === 'end') { seq([67, 72, 76, 79, 0, 76, 79, 84, 84, 84], 0.12, 'square', 0.06); confetti(); }
  }
  if (ST.phase === 'question' && !muted) { const s = Math.ceil((ST.timeLeft || 0) / 1000); if (s <= 5 && s > 0 && s !== lastTick) { lastTick = s; seq([s === 1 ? 84 : 79], 0.05, 'sine', 0.08); } }
}

// ba hồi chuông vàng trên màn chiếu
export function chime() { if (muted) return; const t = ctx().currentTime + 0.02; for (let k = 0; k < 3; k++) for (const [n, v] of [[55, 0.16], [67, 0.08], [71, 0.05], [79, 0.04]]) note(F(n), t + k * 1.1, 2.6, 'sine', v); }
// pháo giấy rơi trên toàn màn hình ~4 giây
export function confetti() {
  try { const p = JSON.parse(localStorage.getItem('thl.ic3.prefs')) || {}; if (p.calm || p.fewfx) return; } catch {} if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999'; document.body.appendChild(c);
  const W = (c.width = innerWidth), H = (c.height = innerHeight), g = c.getContext('2d'), C = ['#ff3b30', '#ffcc00', '#34c759', '#007aff', '#af52de', '#ff9500'];
  const P = Array.from({ length: 180 }, () => ({ x: Math.random() * W, y: -Math.random() * H * 0.6, v: 2 + Math.random() * 4, s: 6 + Math.random() * 7, r: Math.random() * 6, w: (Math.random() - 0.5) * 0.2, c: C[(Math.random() * C.length) | 0] }));
  const t0 = performance.now();
  const step = (t) => {
    g.clearRect(0, 0, W, H); const k = t - t0;
    for (const p of P) { p.y += p.v; p.x += Math.sin((p.y + p.r * 50) / 40) * 1.2; p.r += p.w; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - (k - 3000) / 1000); g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
    if (k < 4000) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

// mũi tên lên/xuống hạng giữa các câu
const prevRank = new Map(), diff = new Map(); let rankQi = -1;
export function rankArrows(list, players, qi) {
  if (qi !== rankQi) { rankQi = qi; diff.clear(); for (const p of players) { if (prevRank.has(p.pid)) diff.set(p.pid, prevRank.get(p.pid) - p.rank); prevRank.set(p.pid, p.rank); } }
  [...list.children].forEach((li, i) => { const d = players[i] && diff.get(players[i].pid); if (!d || li.querySelector('.rk')) return; li.insertAdjacentHTML('beforeend', `<span class="rk ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</span>`); });
}
export function resetRanks() { prevRank.clear(); diff.clear(); rankQi = -1; }
