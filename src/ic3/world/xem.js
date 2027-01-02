// Chiếu phim từ liên kết: YouTube (khung nhúng chính thức của YouTube) hoặc tệp video https. Khung nằm dưới lớp 3D, màn chiếu trong cảnh là ô trong suốt.
// Mạng chỉ gửi mã nguồn phim ('y' + 11 ký tự, hoặc 'v' + địa chỉ tệp); máy nhận kiểm lại mã trước khi mở.
const YT = /^[\w-]{11}$/, FILE = /\.(mp4|webm|ogv|m4v|mov)$/i, HOST = /^(www\.|m\.|music\.)?(youtube\.com|youtube-nocookie\.com)$/i;
export const MAXLEN = 300;
// chữ người chơi dán vào → mã nguồn phim, '' nếu không dùng được
export function parseLink(s) {
  s = String(s || '').trim(); if (!s || s.length > 600) return ''; if (!/^https?:\/\//i.test(s)) { if (/^[a-z][\w+.-]*:/i.test(s)) return ''; s = 'https://' + s; }
  let u; try { u = new URL(s); } catch { return ''; }
  let id = ''; if (/^youtu\.be$/i.test(u.hostname)) id = u.pathname.split('/')[1] || ''; else if (HOST.test(u.hostname)) { const p = u.pathname.split('/'); id = u.searchParams.get('v') || (['embed', 'shorts', 'live', 'v'].includes(p[1]) ? p[2] : '') || ''; } if (id) return YT.test(id) ? 'y' + id : '';
  const v = 'v' + u.href; return okSrc(v) ? v : '';
}
export function okSrc(c) { if (typeof c !== 'string' || c.length > MAXLEN) return false; if (c[0] === 'y') return YT.test(c.slice(1)); if (c[0] !== 'v') return false; try { const u = new URL(c.slice(1)); return u.protocol === 'https:' && !u.username && !u.password && FILE.test(u.pathname); } catch { return false; } }
const tenTep = (c) => { let n = c.split('?')[0].split('#')[0].split('/').pop(); try { n = decodeURIComponent(n); } catch { /* tên có dấu % lẻ: để nguyên */ } return n.replace(/\.\w+$/, '').slice(0, 80); };
export const thumb = (c) => (c && c[0] === 'y' ? `https://i.ytimg.com/vi/${c.slice(1)}/mqdefault.jpg` : '');
const WHY = { 2: 'Liên kết phim chưa đúng.', 5: 'Máy này chưa phát được phim đó.', 100: 'Phim này không còn nữa hoặc đang để riêng tư.', 101: 'Chủ phim không cho chiếu ở ngoài YouTube. Chọn phim khác nhé.', 150: 'Chủ phim không cho chiếu ở ngoài YouTube. Chọn phim khác nhé.', 153: 'YouTube chưa nhận ra ứng dụng nên không cho phát. Thầy cô cập nhật bản mới nhé.' };

// st: 0 chưa sẵn sàng, 1 đang chạy, 2 dừng, 3 đang tải, 4 hết phim
export function createPlayer(box, src, { at = 0, vol = 1 } = {}) {
  const P = { src, st: 0, t: at, dur: 0, title: '', err: '', alive: true }, t0 = performance.now(); let lastV = -1, seekAt = -9e9;
  if (src[0] === 'y') {
    const f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'Phim YouTube';
    f.src = `https://www.youtube-nocookie.com/embed/${src.slice(1)}?enablejsapi=1&autoplay=1&controls=0&rel=0&playsinline=1&iv_load_policy=3&start=${Math.max(0, Math.floor(at))}${/^http/.test(location.origin) ? '&origin=' + encodeURIComponent(location.origin) : ''}`;
    const post = (o) => { if (f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), 'https://www.youtube-nocookie.com'); }, cmd = (func, ...args) => post({ event: 'command', func, args }); let tries = 0, clk = 0; f.onload = () => setTimeout(() => { if (P.st || P.err || !P.alive) return; P.blind = true; P.st = 1; clk = performance.now(); }, 7000); // khung đã mở mà không báo giờ: vẫn để xem, tự đếm giờ
    const hi = setInterval(() => { if (P.st || P.err || ++tries > 40) return clearInterval(hi); post({ event: 'listening' }); }, 400);
    const on = (e) => { if (e.source !== f.contentWindow || e.origin !== 'https://www.youtube-nocookie.com') return; let d; try { d = JSON.parse(e.data); } catch { return; } if (P.blind && d.info && Number.isInteger(d.info.playerState)) P.blind = false; if (d.event === 'onError') { P.err = WHY[d.info] || 'Chưa phát được phim này.'; return; } if (d.event === 'onReady' && !P.st) P.st = 2; const i = d.info; if (!i || typeof i !== 'object') return; if (Number.isFinite(i.currentTime)) P.t = i.currentTime; if (Number.isFinite(i.duration) && i.duration > 0) P.dur = i.duration; if (i.videoData && typeof i.videoData.title === 'string') P.title = i.videoData.title.slice(0, 120); if (i.videoData && i.videoData.isLive) P.live = true; if (Number.isInteger(i.playerState)) P.st = { 1: 1, 2: 2, 3: 3, 0: 4, 5: 2, '-1': 2 }[i.playerState] ?? P.st; };
    addEventListener('message', on); box.appendChild(f);
    P.clock = () => { if (!P.blind) return; const n = performance.now(); if (P.st === 1) P.t += (n - clk) / 1000; clk = n; }; Object.assign(P, { play: () => { cmd('playVideo'); if (P.blind) P.st = 1; }, pause: () => { cmd('pauseVideo'); if (P.blind) P.st = 2; }, to: (t) => cmd('seekTo', t, true), loud: (v) => cmd('setVolume', Math.round(v * 100)), end: () => { clearInterval(hi); removeEventListener('message', on); f.remove(); } });
  } else {
    const v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.src = src.slice(1); if (at > 0) v.addEventListener('loadedmetadata', () => (v.currentTime = at), { once: true }); P.title = tenTep(src);
    const s = () => { P.t = v.currentTime; if (Number.isFinite(v.duration)) P.dur = v.duration; P.st = v.ended ? 4 : v.readyState < 2 ? (P.st ? 3 : 0) : v.paused ? 2 : 1; }; for (const e of ['timeupdate', 'play', 'pause', 'ended', 'waiting', 'playing', 'loadeddata', 'seeked']) v.addEventListener(e, s); v.addEventListener('error', () => (P.err = 'Máy này chưa mở được tệp video đó.')); box.appendChild(v);
    Object.assign(P, { play: () => v.play().catch((e) => { if (e.name === 'NotAllowedError') P.tap = true; }), pause: () => v.pause(), to: (t) => (v.currentTime = t), loud: (x) => (v.volume = x), end: () => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } });
  }
  P.loud(vol);
  // giữ máy này đúng nhịp: on đang chiếu, pos giây của phòng, own = chính chủ phòng (không tự tua)
  P.keep = (on, pos, own, v) => { const now = performance.now(); if (P.clock) P.clock(); if (!P.st && !P.err && now - t0 > 15000) P.err = 'Chưa nối được tới nơi chứa phim. Mạng của trường có thể đang chặn.'; if (!P.st || P.err) return; if (Math.abs(v - lastV) > 0.02 || (v !== lastV && (v === 0 || v === 1))) { lastV = v; P.loud(v); } if (now - (P.ck || 0) < 500) return; P.ck = now;
    // lệch giờ thì tua trước rồi mới chạy; đang tải (3) thì chờ, kẻo huỷ phần vừa tải; hết phim sớm vài giây thì thôi, chủ tua ngược thì theo
    const off = own || P.live ? 0 : Math.abs(P.t - pos); if (off > (on ? (P.st === 4 ? 3 : 1.6) : 0.8) && P.st !== 3 && now - seekAt > (on ? 4000 : 1500)) { seekAt = now; P.t = pos; P.to(pos); if (on && P.st === 4) P.play(); }
    if (on && P.st === 2) { P.play(); P.stuck = (P.stuck || 0) + 1; } else if (P.st === 1) P.stuck = 0; if (!on && P.st === 1) P.pause(); };
  P.seek = (t) => { seekAt = performance.now(); P.t = t; P.to(t); }; P.free = () => { P.alive = false; P.end(); }; return P;
}
