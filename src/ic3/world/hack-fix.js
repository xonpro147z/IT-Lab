// Hacker – 5 thử thách khôi phục hệ thống. Đề + đáp án do máy chủ phòng giữ (lan.js hkFix); file này chỉ vẽ và gửi kết quả.
// fixGame(el, { g, d }, submit(v), sfx) → hàm dừng (gỡ timer)
const COL = [['#ff3b30', 'Đỏ'], ['#0a84ff', 'Xanh'], ['#ffcc00', 'Vàng'], ['#34c759', 'Lục']];
export function fixGame(el, L, submit, sfx) {
  const stop = [], d = L.d, send = (v) => { el.querySelectorAll('button,input').forEach((b) => (b.disabled = true)); submit(v); };
  if (L.g === 'wire') { // nối dây cùng màu: bấm đầu trái rồi cổng phải
    const pair = [], left = new Set([0, 1, 2, 3]); let sel = -1;
    el.innerHTML = `<h3>🔌 Nối dây mạng đúng màu</h3><p>Bấm đầu dây bên trái, rồi bấm cổng <b>cùng màu</b> bên phải</p><div class="hk-cab"><div>${COL.map(([c, n], i) => `<button data-l="${i}" style="--c:${c}" aria-label="${n}"></button>`).join('')}</div><div>${d.r.map((ci, j) => `<button data-r="${j}" style="--c:${COL[ci][0]}" aria-label="${COL[ci][1]}"></button>`).join('')}</div></div>`;
    el.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { el.querySelectorAll('[data-l]').forEach((x) => x.classList.remove('sel')); sel = +b.dataset.l; b.classList.add('sel'); }));
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => {
      if (sel < 0) return; const j = +b.dataset.r;
      if (d.r[j] !== sel) { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); return; }
      pair[sel] = j; b.classList.add('done'); b.disabled = true; const l = el.querySelector(`[data-l="${sel}"]`); l.classList.add('done'); l.disabled = true; left.delete(sel); sel = -1; sfx();
      if (!left.size) send(pair.join(''));
    }));
  } else if (L.g === 'mem') { // nhìn 3 giây rồi gõ lại
    el.innerHTML = `<h3>🧠 Ghi nhớ chuỗi ký tự</h3><p>Nhớ chuỗi này – sau 3 giây sẽ ẩn đi</p><div class="hk-code">${[...d.w].map((c) => `<i>${c}</i>`).join('')}</div><form class="hk-in" hidden><input maxlength="8" autocomplete="off" spellcheck="false" placeholder="Gõ lại chuỗi"><button class="btn">Gửi ✓</button></form>`;
    const f = el.querySelector('form'), inp = f.querySelector('input');
    const t = setTimeout(() => { el.querySelector('.hk-code').innerHTML = [...d.w].map(() => '<i>?</i>').join(''); f.hidden = false; el.querySelector('p').textContent = 'Gõ lại chuỗi vừa thấy (không phân biệt hoa thường)'; inp.focus(); }, 3000); stop.push(() => clearTimeout(t));
    f.onsubmit = (e) => { e.preventDefault(); if (inp.value.trim()) send(inp.value.trim().toUpperCase()); };
  } else if (L.g === 'bin') { // bấm theo thứ tự từ nhỏ đến lớn
    const pick = [];
    el.innerHTML = `<h3>🔢 Sắp xếp mã nhị phân</h3><p>Bấm các số từ <b>nhỏ</b> đến <b>lớn</b>. Mẹo: các bit có giá trị 8 · 4 · 2 · 1</p><div class="hk-bin">${d.b.map((x, i) => `<button data-b="${i}">${x}</button>`).join('')}</div><div class="hk-binout"></div><button class="btn ghost" data-undo>↺ Làm lại</button>`;
    const out = el.querySelector('.hk-binout'), draw = () => { out.innerHTML = pick.map((i) => `<i>${d.b[i]}</i>`).join(' < '); el.querySelectorAll('[data-b]').forEach((b) => (b.disabled = pick.includes(+b.dataset.b))); };
    el.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { pick.push(+b.dataset.b); sfx(); draw(); if (pick.length === d.b.length) send(pick.join('')); }));
    el.querySelector('[data-undo]').onclick = () => { pick.length = 0; draw(); };
  } else if (L.g === 'fw') { // đóng các cổng đang mở
    const open = new Set(d.o);
    el.innerHTML = `<h3>🧱 Khôi phục tường lửa</h3><p>Bấm vào mọi cổng <b style="color:#ff6b5e">đang MỞ</b> để đóng lại</p><div class="hk-fwg">${[...Array(9)].map((_, i) => `<button data-f="${i}" class="${open.has(i) ? 'op' : ''}">${open.has(i) ? '🔓' : '🔒'}<small>cổng ${(i + 1) * 1000 + 80}</small></button>`).join('')}</div>`;
    el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { const i = +b.dataset.f; if (!open.has(i)) return; open.delete(i); b.className = 'cl'; b.firstChild.textContent = '🔒'; sfx(); if (!open.size) send(d.o.join(',')); }));
  } else { // giải mã ký hiệu theo bảng
    let w = '';
    el.innerHTML = `<h3>🔐 Giải mã ký hiệu</h3><p>Dùng bảng quy đổi để đọc mã bên dưới</p><div class="hk-symt">${d.t.map(([s, l]) => `<span><b>${s}</b>=${l}</span>`).join('')}</div><div class="hk-code">${d.c.map((s) => `<i>${s}</i>`).join('')}</div><div class="hk-code ans"></div><div class="hk-keys">${d.t.map(([, l]) => l).sort().map((l) => `<button data-k="${l}">${l}</button>`).join('')}<button data-k="-">⌫</button></div>`;
    const a = el.querySelector('.ans'), draw = () => (a.innerHTML = [...d.c].map((_, i) => `<i>${w[i] || '_'}</i>`).join(''));
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { w = b.dataset.k === '-' ? w.slice(0, -1) : w + b.dataset.k; sfx(); draw(); if (w.length === d.c.length) send(w); }));
    draw();
  }
  return () => stop.forEach((f) => f());
}
