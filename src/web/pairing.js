// Ghép thiết bị của thầy cô với máy chính: nhập mã 6 số, rồi thầy cô bấm Cho phép trên máy chính.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const post = (p, b) => fetch('/web/t/' + p, { method: 'POST', body: JSON.stringify(b || {}) }).then((r) => r.json());
const dev = () => { const u = navigator.userAgent; return (/iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Điện thoại Android' : 'Máy tính bảng Android') : /Windows/.test(u) ? 'Máy Windows' : /Mac/.test(u) ? 'Máy Mac' : 'Máy tính'); };
export async function paired(app) {
  if ((await post('me').catch(() => ({}))).ok) return;
  await new Promise((done) => {
    app.innerHTML = `<form class="pair"><img src="icon-192.png" alt=""><h1>Ghép với máy của thầy cô</h1><p>Trên máy chính, mở Lớp học, Website lớp học, bấm Lấy mã ghép nối.</p><input id="code" inputmode="numeric" autocomplete="off" maxlength="7" aria-label="Mã 6 số" placeholder="000000"><button class="b">Ghép nối</button><p class="er" role="alert"></p></form>`;
    const f = app.firstChild, er = f.querySelector('.er'), b = f.querySelector('button'), i = f.querySelector('input'); i.focus();
    f.onsubmit = async (e) => {
      e.preventDefault(); b.disabled = true; er.textContent = ''; const r = await post('pair', { code: i.value, name: dev() }).catch(() => ({ msg: 'Chưa nối được máy chính. Kiểm tra Wi-Fi.' })); if (!r.ok) { er.textContent = r.msg; b.disabled = false; return i.select(); }
      b.textContent = 'Chờ thầy cô bấm Cho phép…'; let st = 'wait'; while (st === 'wait') { await new Promise((k) => setTimeout(k, 1200)); st = (await post('wait', { id: r.id, key: r.key }).catch(() => ({ st: 'wait' }))).st; }
      if (st === 'ok') return done(); er.textContent = 'Máy chính chưa cho phép hoặc mã đã hết hạn. Lấy mã mới rồi thử lại.'; b.disabled = false; b.textContent = 'Ghép nối'; i.value = '';
    };
  });
}
export const unpair = () => post('bye').then(() => location.reload());
