// Dự án: tiến độ từng bước, bản nháp tự lưu và khung hướng dẫn của Byte. Script thường, dùng chung cho Lập trình, Office, Scratch, Thư viện dự án, Trang chủ.
(function () {
  if (window.Duan) return;
  const GOC = new URL('..', document.currentScript.src).href, KEY = 'thl.duan';
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ai = () => { try { return sessionStorage.getItem('thl.ic3.me') || 'khach'; } catch { return 'khach'; } };
  // ----- tiến độ: { id: { s: bước đang làm, x: số bước đã xong, n: tổng, at, fin: lúc hoàn thành, h: lượt gợi ý, g: giây đã làm } } -----
  function ghi(id, o) {
    const T = get(), c = T[id] || {}; T[id] = { ...c, ...o, at: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(T)); return true; } catch { return false; }
  }
  // ----- bản nháp trong IndexedDB: giữ bản mới nhất và bản ngay trước đó. put trả về false nếu chưa chắc đã lưu -----
  const db = new Promise((ok) => { try { const r = indexedDB.open('thl-nhap', 1); r.onupgradeneeded = () => r.result.createObjectStore('n'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
  const viec = async (mode, f) => { const d = await db; if (!d) return { ok: false }; return new Promise((ok) => { try { const t = d.transaction('n', mode); let v; const q = f(t.objectStore('n')); if (q) q.onsuccess = () => (v = q.result); t.oncomplete = () => ok({ ok: true, v }); t.onerror = t.onabort = () => ok({ ok: false }); } catch { ok({ ok: false }); } }); };
  const Nhap = {
    khoa: (k) => ai() + '|' + k,
    async get(k) { const r = await viec('readonly', (s) => s.get(Nhap.khoa(k))); return r.v || null; },
    async put(k, d) { return (await viec('readwrite', (s) => { const kh = Nhap.khoa(k), q = s.get(kh); q.onsuccess = () => { const c = q.result; s.put({ d, at: Date.now(), truoc: c ? { d: c.d, at: c.at } : null }, kh); }; })).ok; },
    async del(k) { return (await viec('readwrite', (s) => { s.delete(Nhap.khoa(k)); })).ok; },
  };
  let byte = null; const taiByte = () => (byte ||= import(GOC + 'ic3/learn/byte.js'));
  const css = (f) => { if (!document.querySelector(`link[href="${GOC + f}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = GOC + f; document.head.append(l); } };
  const SAO = (n) => `<span class="da-sao" role="img" aria-label="Độ khó ${n} trên 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;
  // khung hướng dẫn một bước. o: { ten, viec (html), i, n, xong:[bool], loi, ok, goi:[html đã mở], conGoi, nut:[[mã, chữ, kiểu]], dang }
  function khung(el, o) {
    css('duan/duan.css'); css('ui/byte.css'); el.classList.add('da-khung');
    el.innerHTML = `<div class="da-tien" role="group" aria-label="Các bước">${o.xong.map((x, k) => `<button data-buoc="${k}" class="${x ? 'x' : ''} ${k === o.i ? 'on' : ''}" aria-label="Bước ${k + 1}${x ? ', đã xong' : ''}" ${k === o.i ? 'aria-current="step"' : ''}>${x ? '✓' : k + 1}</button>`).join('<i></i>')}</div>
      <div class="da-than"><div class="da-byte"></div><div class="da-noi"><h3>${esc(o.ten)}</h3><div class="da-viec">${o.viec}</div>
        ${(o.goi || []).map((g, k) => `<div class="da-goi"><b>Gợi ý ${k + 1}</b> ${g}</div>`).join('')}
        <div class="da-bao ${o.ok ? 'ok' : o.loi ? 'loi' : ''}" role="status" aria-live="polite">${o.ok ? esc(o.ok) : o.loi ? o.loi : ''}</div></div>
      <div class="da-nut">${o.nut.map(([k, t, c, d]) => `<button data-da="${k}" class="${c || ''}" ${d ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div></div>`;
    taiByte().then((m) => { const b = el.querySelector('.da-byte'); if (b) b.innerHTML = m.byteSVG(o.dang || (o.ok ? 'mung' : o.loi ? 'khich' : 'cho')); }).catch(() => {});
  }
  // hộp thoại chung (mở đầu dự án, hoàn thành)
  function hop(html, nut = [['Đóng', 'pri']]) {
    css('duan/duan.css'); css('ui/byte.css');
    return new Promise((ok) => {
      const truoc = document.activeElement, d = document.createElement('dialog'); d.className = 'da-hop'; d.innerHTML = `<div class="da-hop-t">${html}</div><div class="da-hop-n">${nut.map(([t, c], i) => `<button data-i="${i}" class="${c || ''}">${esc(t)}</button>`).join('')}</div>`;
      document.body.append(d); d.addEventListener('keydown', (e) => e.stopPropagation()); d.addEventListener('close', () => { d.remove(); if (truoc && truoc.focus) truoc.focus(); ok(+d.returnValue || 0); });
      d.querySelectorAll('.da-hop-n button').forEach((b) => (b.onclick = () => d.close(b.dataset.i))); d.addEventListener('cancel', () => (d.returnValue = '0')); d.showModal();
      taiByte().then((m) => d.querySelectorAll('[data-byte]').forEach((b) => (b.innerHTML = m.byteSVG(b.dataset.byte)))).catch(() => {});
    });
  }
  const APP = { python: ['Python', 'space/space.html#/d/', '#5d34cc'], web: ['Web', 'space/space.html#/d/', '#5d34cc'], cpp: ['C++', 'space/space.html#/d/', '#5d34cc'], word: ['Word', 'office/word.html?ex=', '#1d56ab'], excel: ['Excel', 'office/excel.html?ex=', '#17794a'], ppt: ['PowerPoint', 'office/powerpoint.html?ex=', '#ad3d0e'], scratch: ['Scratch', 'scratch/scratch.html#du-an-', '#a35100'] };
  const moDau = (p, mau) => hop(`<div class="da-mo"><div><p class="da-app">${APP[p.app][0]} ${SAO(p.lv)}</p><h2>${esc(p.title || p.t)}</h2><p class="da-chuyen">${esc(p.chuyen)}</p><p class="da-kn">${(p.skills || p.kn).map((k) => `<span>${esc(k)}</span>`).join('')}</p></div><div data-byte="vay"></div></div>${mau ? `<h3>Sản phẩm sau khi làm xong</h3><div class="da-mau">${mau}</div>` : ''}`, [['Bắt đầu làm', 'pri']]);
  // hoàn thành: ghi một lần, trả về true nếu là lần đầu
  function xong(id) { const c = get()[id] || {}; ghi(id, { fin: c.fin || Date.now() }); return !c.fin; }
  window.Duan = { KEY, GOC, APP, get, ghi, xong, Nhap, khung, hop, moDau, esc, SAO, css, taiByte, link: (p) => GOC + APP[p.app][1] + p.id, kho: () => GOC + 'duan/duan.html' };
})();
