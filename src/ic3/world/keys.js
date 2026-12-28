// Đọc phím di chuyển, chịu được bộ gõ tiếng Việt (UniKey, EVKey, OpenKey, GoTiengViet…).
// Bộ gõ nuốt phím thật rồi bơm vào: vài phím xoá lùi + chữ mới, mỗi chữ kèm luôn một cú NHẢ PHÍM GIẢ. Ví dụ giữ W: "ư" ↓↑, ⌫ "w" ↓↑…
//   • UniKey bật “dùng clipboard”: ⌫ rồi Ctrl+V (hoặc Shift+Insert) để DÁN chữ → đừng tưởng là em bấm phím V; chữ dán vào đọc ở sự kiện paste.
//   • Windows: chữ bơm vào có keyCode 231, không có code.  • macOS: chữ bơm vào luôn mang code KeyA dù là "ư" hay "đ".
// Cách xử lý: bỏ qua cú nhả giả, chỉ nhả khi phím thật được nhả; và so dòng chữ trước–sau để biết em vừa bấm phím nào
// ("a" thành "á" nghĩa là phím S, "a" thành "ă" là phím W, "d" thành "đ" là phím D).
const CODE = { 87: 'KeyW', 65: 'KeyA', 83: 'KeyS', 68: 'KeyD', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: 'Space', 69: 'KeyE', 13: 'Enter', 16: 'ShiftLeft', 27: 'Escape', 77: 'KeyM', 81: 'KeyQ', 82: 'KeyR', 86: 'KeyV' };
const n = (s, re) => (s.normalize('NFD').match(re) || []).length;
// phím Telex nào sinh ra dấu nào; thanh sắc xét trước vì "ấ" có thể gồm cả mũ lẫn sắc
const MARKS = [['KeyS', (s) => n(s, /\u0301/g)], ['KeyW', (s) => n(s, /[\u0306\u031b]/g)], ['KeyD', (s) => n(s, /đ/g)], ['KeyA', (s) => n(s, /a[\u0300-\u036f]*\u0302/g)], ['KeyE', (s) => n(s, /e[\u0300-\u036f]*\u0302/g)], ['KeyR', (s) => n(s, /\u0309/g)]];
export function guess(before, after) {
  for (const [c, f] of MARKS) if (f(after) > f(before)) return c;   // dấu mới xuất hiện
  for (const [c, f] of MARKS) if (f(after) < f(before)) return c;   // bấm lần nữa để bỏ dấu: "ư" + w → "w"
  const l = after.normalize('NFD').replace(/đ/g, 'd').match(/[a-z](?=[^a-z]*$)/); return l ? 'Key' + l[0].toUpperCase() : '';
}

// press(code, {repeat, e}) gọi khi có phím xuống; release(code) khi nhả thật
export function createKeys({ press = () => {}, release = () => {}, now = () => performance.now(), later = setTimeout } = {}) {
  const held = new Map(); // code → { t, soft (do bộ gõ bơm vào), rep }
  let text = '', old = '', burst = -1, inj = false, tick = 0, sure = false; const fake = new Map(), combo = new Set();
  const set = (c, soft, e) => { const was = held.get(c); held.set(c, { t: now(), soft, rep: !!was }); press(c, { repeat: !!was || !!(e && e.repeat), e }); };
  const settle = () => { if (burst < 0) return; burst = -1; tick++; const had = inj; inj = false; if (had) { const c = guess(old, text); if (c) set(c, true, null); } text = text.slice(-12); };
  const open = () => { if (burst < 0) old = text; burst = now(); const k = ++tick; later(() => { if (k === tick) settle(); }, 6); };
  const prune = () => { if (sure) return; const t = now(); for (const [c, v] of held) if (v.soft && t - v.t > (v.rep ? 250 : 900)) { held.delete(c); release(c); } };
  const raw = (e) => (e.code || '') + '|' + String(e.key || '').toLowerCase();
  return {
    has: (c) => held.has(c), clear: () => { held.clear(); fake.clear(); text = old = ''; burst = -1; inj = false; tick++; }, settle,
    down(e) {
      prune();
      const k = String(e.key || '').toLowerCase(), letter = /^\p{L}$/u.test(k), code = e.code && e.code !== 'Unidentified' ? e.code : '';
      if (/^(control|alt|altgraph|meta|capslock)$/.test(k)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) { combo.add(code); if (burst >= 0) open(); return; } // phím tắt, hoặc cú dán của bộ gõ
      if (k === 'backspace') { open(); text = text.slice(0, -1); return; }
      const bad = letter && (/[^a-z]/.test(k) || e.keyCode === 231 || (!code && !CODE[e.keyCode]) || (code === 'KeyA' && !'aq'.includes(k)) || (burst >= 0 && now() - burst < 25));
      if (bad) { open(); inj = true; text += k; fake.set(raw(e), now()); return; }
      if (k !== 'shift') settle(); const c = code || CODE[e.keyCode] || (k.length === 1 && letter ? 'Key' + k.toUpperCase() : ''); if (!c) return;
      if (letter) text = (text + k).slice(-12); else if (!/^Shift/.test(c)) text = '';
      set(c, false, e);
    },
    paste(s) { s = String(s || '').normalize('NFC').toLowerCase(); if (!/^\p{L}{1,8}$/u.test(s)) return; open(); inj = true; text += s; },
    up(e) {
      if (e.key === 'Backspace') return; // phím xoá lùi bộ gõ bơm vào
      if (/^(Control|Alt|AltGraph|CapsLock)$/.test(e.key) || combo.delete(e.code)) return;
      const r = raw(e), f = fake.get(r); if (f !== undefined) { fake.delete(r); if (now() - f < 60) return; } // cú nhả giả của bộ gõ
      settle(); if (e.key === 'Meta') { const l = [...held.keys()]; held.clear(); l.forEach(release); return; } // macOS không báo nhả phím khác khi đang giữ ⌘
      const code = e.code && e.code !== 'Unidentified' ? e.code : CODE[e.keyCode]; if (!code) return;
      const h = held.get(code); if (h) { if (h.soft) sure = true; held.delete(code); }
      else if (/^Key/.test(code)) for (const [c, v] of held) if (v.soft) { held.delete(c); release(c); } // đoán nhầm phím: đừng để nhân vật chạy mãi
      release(code);
    },
    // Máy nào chưa thấy báo nhả phím thật cho phím do bộ gõ bơm thì tự nhả theo giờ; thấy một lần rồi thì tin hẳn vào nó
    prune,
  };
}
