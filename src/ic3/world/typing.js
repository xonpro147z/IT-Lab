// Luyện gõ phím 60 giây (Phòng tin học): gõ đúng từng từ, bấm Space để sang từ tiếp theo.
// Gõ tiếng Việt bằng Telex/VNI như bình thường (ô gõ nhận chữ có dấu), hoặc chọn chế độ "không dấu".
// Kết quả: số TỪ ĐÚNG mỗi phút + độ chính xác → lên Bảng vàng gõ phím của lớp.
import { Cat, CATS } from '../../typing/cat.js';
const SENTENCES = [
  'Máy tính gồm phần cứng và phần mềm làm việc cùng nhau', 'Bộ xử lí trung tâm được ví như bộ não của máy tính', 'Bộ nhớ RAM chỉ lưu dữ liệu tạm thời khi máy đang chạy',
  'Em nên đặt mật khẩu mạnh gồm chữ hoa chữ thường số và kí hiệu', 'Không chia sẻ mật khẩu của mình cho bất kì ai', 'Hãy sao lưu dữ liệu quan trọng lên đám mây',
  'Nhấn tổ hợp phím Ctrl và S để lưu tài liệu', 'Thư điện tử lạ có thể chứa phần mềm độc hại', 'Trình duyệt web giúp em truy cập các trang thông tin trên mạng',
  'Tệp hình ảnh thường có đuôi là jpg hoặc png', 'Bảng tính giúp em tính toán và vẽ biểu đồ nhanh chóng', 'Bài trình chiếu nên có ít chữ và nhiều hình ảnh minh hoạ',
  'Mạng không dây cần được bảo vệ bằng mật khẩu', 'Phần mềm diệt virus cần được cập nhật thường xuyên', 'Em nên tắt máy tính đúng cách sau khi sử dụng',
  'Trí tuệ nhân tạo giúp máy tính học hỏi từ dữ liệu', 'Thông tin cá nhân không nên đăng công khai trên mạng xã hội', 'Ổ cứng là nơi lưu trữ lâu dài các tệp và chương trình',
  'Bàn phím và chuột là các thiết bị nhập dữ liệu', 'Màn hình và máy in là các thiết bị xuất dữ liệu', 'Hãy ngồi thẳng lưng và giữ khoảng cách hợp lí với màn hình',
  'Công dân số cần cư xử lịch sự và tôn trọng người khác trên mạng', 'Tìm kiếm thông tin cần chọn từ khoá ngắn gọn và chính xác', 'Thư mục giúp sắp xếp các tệp tin gọn gàng dễ tìm',
  'Phiên bản mới của phần mềm thường sửa lỗi và thêm tính năng', 'Điện toán đám mây cho phép làm việc ở bất cứ đâu có mạng', 'Xác thực hai lớp giúp tài khoản an toàn hơn',
];
const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFC');
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createTyping(box, { best = null, onDone, tone } = {}) {
  let mode = 'vi', T = 60, words = [], i = 0, res = [], start = 0, timer = null, done = false, cat = null;
  // chú mèo gõ phím (dùng chung với phòng Gõ phím): chọn màu lông, lưu theo máy
  const catId = () => { try { return JSON.parse(localStorage.getItem('thl.type.cfg') || '{}').cat || 'orange'; } catch { return 'orange'; } };
  const setCat = (id) => { try { const c = JSON.parse(localStorage.getItem('thl.type.cfg') || '{}'); c.cat = id; localStorage.setItem('thl.type.cfg', JSON.stringify(c)); } catch {} };
  function mountCat() {
    if (cat) cat.destroy(); const host = box.querySelector('#tyCat'); if (!host) return;
    const def = CATS.find((c) => c.id === catId()) || CATS[1]; cat = new Cat(host); cat.build(def);
    box.querySelector('.tystage').style.background = def.bg;
    box.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { setCat(b.dataset.cat); box.querySelectorAll('[data-cat]').forEach((x) => x.classList.toggle('on', x === b)); mountCat(); box.querySelector('#tyIn')?.focus(); }));
  }
  function setup() {
    clearInterval(timer); done = false; i = 0; res = []; start = 0;
    words = shuffle(SENTENCES).join(' ').split(/\s+/).map((w) => (mode === 'vi' ? w : strip(w)).toLowerCase());
    box.innerHTML = `<div class="typ withcat"><div class="tycat"><div class="tystage"><div class="tybadge">⌨️ <span id="tyKeys">Gõ phím để mèo gõ cùng em</span></div><div id="tyCat"></div></div>
      <div class="tychips">${CATS.map((c) => `<button data-cat="${c.id}" class="${c.id === catId() ? 'on' : ''}" title="${c.name}" style="background:${c.body};box-shadow:inset 0 0 0 3px ${c.bg}"></button>`).join('')}</div></div><div class="tymain">
      <div class="tyhead"><div class="tymodes"><button data-m="vi" class="${mode === 'vi' ? 'on' : ''}">Tiếng Việt có dấu</button><button data-m="en" class="${mode === 'en' ? 'on' : ''}">Không dấu</button></div>
        <div class="tystat"><span>⏱ <b id="tyT">${T}</b>s</span><span>⚡ <b id="tyW">0</b> từ/phút</span><span>🎯 <b id="tyA">100</b>%</span>${best ? `<span class="muted">Kỷ lục: <b>${best.wpm}</b> từ/phút</span>` : ''}</div></div>
      <div class="tywords" id="tyWords"></div>
      <input class="tyin" id="tyIn" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Bấm vào đây và bắt đầu gõ… (Space để sang từ tiếp theo)">
      <p class="tyhelp">${mode === 'vi' ? 'Gõ có dấu bằng <b>Telex</b> hoặc <b>VNI</b> như bình thường (vd: <code>tieengs</code> → tiếng).' : 'Gõ chữ không dấu – nên tắt bộ gõ tiếng Việt.'} Đồng hồ chạy khi em gõ chữ đầu tiên · Esc để làm lại.</p></div></div></div>`;
    box.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { mode = b.dataset.m; setup(); }));
    mountCat(); paint(); const inp = box.querySelector('#tyIn'); inp.oninput = onInput; inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); setup(); return; } if (cat) cat.press(e.code); const k = box.querySelector('#tyKeys'); if (k && e.key.length <= 9) { const ks = (k.dataset.k ? k.dataset.k.split('\u0001') : []).concat(e.key === ' ' ? '␣' : e.key).slice(-4); k.dataset.k = ks.join('\u0001'); k.innerHTML = ks.map((x) => `<b>${esc(x)}</b>`).join(''); } };
    inp.addEventListener('compositionend', onInput); setTimeout(() => inp.focus(), 50);
  }
  function paint() {
    const w = box.querySelector('#tyWords'); if (!w) return;
    const from = Math.max(0, i - 8), to = Math.min(words.length, i + 34);
    w.innerHTML = words.slice(from, to).map((x, k) => { const n = from + k; const cl = n < i ? (res[n] ? 'ok' : 'no') : n === i ? 'cur' : ''; return `<span class="${cl}">${esc(x)}</span>`; }).join(' ');
  }
  function stats() {
    const t = start ? Math.max(1, (performance.now() - start) / 1000) : 1, ok = res.filter(Boolean).length;
    const wpm = Math.round((ok / Math.max(10, Math.min(t, T))) * 60), acc = res.length ? Math.round((ok / res.length) * 100) : 100;
    return { wpm, acc, ok, total: res.length };
  }
  function onInput(e) {
    if (done) return; const inp = box.querySelector('#tyIn'); if (e && e.isComposing) return;
    if (!start && inp.value.trim()) { start = performance.now(); timer = setInterval(tick, 200); }
    let v = inp.value.normalize('NFC');
    if (/\s/.test(v)) {
      const parts = v.split(/\s+/); const last = parts.pop();
      for (const p of parts) { if (!p) continue; res[i] = p.toLowerCase() === words[i]; if (!res[i] && cat) cat.react('oops'); if (tone) tone(res[i] ? [880] : [220], 0.03); i++; }
      inp.value = last; paint(); const s = stats(); box.querySelector('#tyW').textContent = s.wpm; box.querySelector('#tyA').textContent = s.acc;
    }
    const cur = box.querySelector('.tywords .cur'); if (cur) cur.classList.toggle('bad', !!inp.value && !words[i].startsWith(inp.value.toLowerCase().normalize('NFC')));
  }
  function tick() {
    const left = Math.max(0, T - (performance.now() - start) / 1000); const el = box.querySelector('#tyT'); if (el) el.textContent = Math.ceil(left);
    if (left <= 0) finish();
  }
  function finish() {
    clearInterval(timer); done = true; const s = stats(); s.mode = mode;
    const rec = !best || s.wpm > best.wpm;
    if (cat) cat.react(s.acc >= 85 ? 'happy' : 'oops');
    box.querySelector('.tymain').innerHTML = `<div class="tyres"><div style="font-size:56px">${s.wpm >= 30 ? '🏆' : s.wpm >= 15 ? '⭐' : '💪'}</div><h3>${s.wpm} từ/phút</h3>
      <p>Đúng <b>${s.ok}</b>/${s.total} từ · chính xác <b>${s.acc}%</b> · ${mode === 'vi' ? 'tiếng Việt có dấu' : 'không dấu'}</p>
      ${rec && s.wpm > 0 ? '<p class="tyrec">🎉 Kỷ lục mới của em! Đã gửi lên Bảng vàng gõ phím.</p>' : best ? `<p class="muted">Kỷ lục của em: ${best.wpm} từ/phút</p>` : ''}
      <button class="btn red" id="tyAgain">Gõ lại</button></div>`;
    box.querySelector('#tyAgain').onclick = setup;
    if (s.total) onDone && onDone(s, rec);
  }
  setup();
  return { close: () => { clearInterval(timer); done = true; if (cat) { cat.destroy(); cat = null; } } };
}
