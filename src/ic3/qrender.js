// Hiển thị & chấm câu hỏi – dùng chung cho học sinh (ic3.js) và giáo viên xem trước (editor.js)
import { SCENES } from './scenes.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let toast = (m) => console.log(m);

// Định dạng chữ trong đề (thầy cô dùng thanh công cụ khi soạn): **đậm**, *nghiêng*, ==tô sáng==, {đỏ}chữ màu{/}
// Luôn thoát HTML trước rồi mới thay → học sinh không thể bị chèn mã lạ.
export const QCOL = { 'đỏ': '#e11d48', 'xanh': '#2563eb', 'lá': '#16a34a', 'cam': '#ea580c', 'tím': '#9333ea' };
const RE_C = /\{(đỏ|xanh|lá|cam|tím)\}([\s\S]*?)\{\/\}/g, RE_B = /\*\*(.+?)\*\*/g, RE_I = /(^|[\s(“"'])\*(?=\S)([^*\n]+?)(?<=\S)\*(?=$|[\s.,;:!?)”"'])/g, RE_H = /==(.+?)==/g;
export function fmt(t) { return esc(t).replace(RE_C, (m, c, x) => `<span class="qc" style="color:${QCOL[c]}">${x}</span>`).replace(RE_B, '<b>$1</b>').replace(RE_I, '$1<i>$2</i>').replace(RE_H, '<mark class="qhl">$1</mark>'); }
export function plain(t) { return String(t ?? '').replace(RE_C, '$2').replace(RE_B, '$1').replace(RE_I, '$1$2').replace(RE_H, '$1'); }
// ảnh to xem toàn màn hình (bấm ra ngoài hoặc Esc để đóng)
export function lightbox(m, base) {
  const d = document.createElement('div'); d.className = 'qlight';
  const el = mediaEl(m, base, { controls: true, autoplay: m.k === 'video' }); d.appendChild(el); d.insertAdjacentHTML('beforeend', '<button class="qlx" title="Đóng (Esc)">✕</button>');
  const close = () => { removeEventListener('keydown', key, true); d.remove(); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  d.onclick = (e) => { if (e.target !== el) close(); }; addEventListener('keydown', key, true); document.body.appendChild(d);
}
export function setToast(fn) { toast = fn; }

// Ảnh / GIF / video (m = {f, k}; base = thư mục chứa tệp)
export function mediaEl(m, base, { controls = false, cls = '', autoplay = false, loop = false } = {}) {
  const src = (base || '') + m.f;
  let el;
  if (m.k === 'video') { el = document.createElement('video'); el.src = src; el.controls = controls; el.playsInline = true; el.preload = 'auto'; if (autoplay) el.autoplay = true; if (loop) el.loop = true; }
  else { el = document.createElement('img'); el.src = src; el.alt = ''; el.draggable = false; }
  if (cls) el.className = cls;
  return el;
}

// chọn meme cho câu q → [danh sách, thư mục]. Thường: riêng của câu → của đề → meme chung.
// Đề bật "Meme ngẫu nhiên": bốc 1 meme bất kì trong cả kho (chung + mọi đề + từng câu), tránh lặp lại meme vừa hiện.
let lastMeme = '';
export function pickMeme(q, ok, set, common, sets = []) {
  const k = ok ? 'ok' : 'no', own = ok ? q.okm : q.nom;
  if (set && set.memeRandom) {
    const pool = [], add = (m, b) => m && m.f && pool.push([m, b]);
    ((common && common[k]) || []).forEach((m) => add(m, common.base));
    for (const x of [set, ...sets]) { ((x.memes && x.memes[k]) || []).forEach((m) => add(m, x.base)); (x.qs || []).forEach((y) => add(ok ? y.okm : y.nom, y._base || x.base)); }
    const fresh = pool.filter(([m]) => m.f !== lastMeme), pk = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    if (pk) { lastMeme = pk[0].f; return [[pk[0]], pk[1]]; }
  }
  if (own) return [[own], q._base || (set && set.base)];
  const sl = set && set.memes && set.memes[k]; if (sl && sl.length) return [sl, set.base];
  return [(common && common[k]) || [], common && common.base];
}
// Meme hiện lên khi làm đúng / sai. list = [{f,k}], base = thư mục
let memeEl = null;
// corner = true: thẻ nhỏ góc phải dưới, không che bài; ở yên tới khi gọi hideMeme() (sang câu tiếp)
export function hideMeme() { if (memeEl) { const d = memeEl; memeEl = null; d.classList.add('out'); setTimeout(() => d.remove(), 220); } }
export function showMeme(list, base, ok, ms = 3500, tag, corner = false) {
  if (!list || !list.length) return false;
  if (memeEl) memeEl.remove();
  const m = list[Math.floor(Math.random() * list.length)];
  const d = document.createElement('div'); d.className = 'meme ' + (ok ? 'ok' : 'no') + (corner ? ' corner' : '');
  const card = document.createElement('div'); card.className = 'mcard';
  const el = mediaEl(m, base, { autoplay: true });
  card.appendChild(el); card.insertAdjacentHTML('beforeend', `<div class="mtag">${tag || (ok ? '🎉 Chính xác!' : '😅 Sai rồi!')}</div>`);
  d.appendChild(card); document.body.appendChild(d); memeEl = d;
  let tm;
  const close = () => { clearTimeout(tm); d.classList.add('out'); setTimeout(() => d.remove(), 220); if (memeEl === d) memeEl = null; };
  d.onclick = close;
  if (corner) { if (m.k === 'video') { el.loop = true; el.muted = true; el.play().catch(() => {}); } return true; }
  if (m.k === 'video') { el.onended = close; tm = setTimeout(close, 15000); el.play().catch(() => { el.muted = true; el.play().catch(() => {}); }); }
  else tm = setTimeout(close, ms);
  return true;
}

export const TYPE_LABEL = { one: 'Chọn 1 đáp án', multi: 'Chọn nhiều đáp án', yesno: 'Chọn Đúng hoặc Sai cho từng ý', match: 'Kéo thả để ghép nối', order: 'Kéo thả để sắp xếp thứ tự', hot: 'Bấm vào vị trí đúng trên hình', drop: 'Chọn từ thích hợp trong ô thả xuống' };
export function qText(q) { return fmt(q.q).replace(/\n/g, '<br>').replace(/\((Chọn \d)\)/, '<em>($1)</em>'); }
export function renderQ(q, st, onChange) {
  // st: trạng thái lưu cho câu (perm, ans)
  const box = document.createElement('div');
  box.innerHTML = `<div class="qtype">${TYPE_LABEL[q.t]}</div>`;
  let fig = null; // ảnh/video nằm cạnh câu hỏi, bấm vào để phóng to
  if (q.media && q.media.f) { fig = document.createElement('figure'); fig.className = 'qfig'; fig.appendChild(mediaEl(q.media, q._base, { controls: q.media.k === 'video', cls: 'qmedia' })); fig.insertAdjacentHTML('beforeend', '<figcaption>🔍 Bấm để xem to</figcaption>'); fig.onclick = (e) => { if (e.target.tagName !== 'VIDEO') lightbox(q.media, q._base); }; fig.title = 'Bấm để xem to'; }
  const ch = () => onChange && onChange();
  if (q.t === 'one' || q.t === 'multi') {
    st.perm = st.perm || shuffle(q.o.map((_, i) => i).filter((i) => !(q.hide && q.hide.includes(i)))); // hide: phương án đã bỏ bớt bằng vật phẩm
    if (st.ans === undefined) st.ans = q.t === 'one' ? null : [];
    const wrap = document.createElement('div'); wrap.className = 'opts';
    st.perm.forEach((oi, k) => {
      const b = document.createElement('button'); b.className = 'opt' + (q.t === 'one' ? ' radio' : ''); b.dataset.oi = oi;
      b.innerHTML = `<span class="mk"></span><span>${fmt(q.o[oi])}</span>`;
      b.onclick = () => { if (st.locked) return; if (q.t === 'one') st.ans = oi; else { const s = new Set(st.ans); s.has(oi) ? s.delete(oi) : s.size < q.n ? s.add(oi) : toast(`Chỉ chọn ${q.n} đáp án`); st.ans = [...s]; } paint(); ch(); };
      wrap.appendChild(b);
    });
    const paint = () => wrap.querySelectorAll('.opt').forEach((b) => { const oi = +b.dataset.oi; const on = q.t === 'one' ? st.ans === oi : st.ans.includes(oi); b.classList.toggle('sel', on); b.querySelector('.mk').textContent = on ? '✓' : ''; });
    st.reveal = () => wrap.querySelectorAll('.opt').forEach((b) => { const oi = +b.dataset.oi; const correct = q.t === 'one' ? q.a === oi : q.a.includes(oi); const chosen = q.t === 'one' ? st.ans === oi : st.ans.includes(oi); b.classList.toggle('right', correct); b.classList.toggle('wrong', chosen && !correct); b.classList.remove('sel'); });
    paint(); box.appendChild(wrap);
  }
  if (q.t === 'drop') { // câu có chỗ trống: chọn từ trong danh sách thả xuống
    st.perm = st.perm || shuffle(q.o.map((_, i) => i)); if (st.ans === undefined) st.ans = null;
    const p = document.createElement('div'); p.className = 'dropq';
    const parts = plain(q.q).split(/_{3,}|…{2,}|\.{5,}/);
    const sel = document.createElement('select'); sel.className = 'dropsel'; sel.innerHTML = '<option value="">— chọn —</option>' + st.perm.map((oi) => `<option value="${oi}">${esc(q.o[oi])}</option>`).join('');
    if (st.ans !== null) sel.value = String(st.ans);
    sel.onchange = () => { if (st.locked) { sel.value = st.ans === null ? '' : String(st.ans); return; } st.ans = sel.value === '' ? null : +sel.value; st.touched = true; ch(); };
    if (parts.length > 1) { p.append(document.createTextNode(parts[0].replace(/^.*?[:：]\s*["“]?/, '').trim() || '')); p.append(' ', sel, ' ', document.createTextNode(parts.slice(1).join(' ').trim())); } else p.append(sel);
    st.reveal = () => { sel.disabled = true; sel.classList.add(st.ans === q.a ? 'right' : 'wrong'); if (st.ans !== q.a) p.insertAdjacentHTML('beforeend', `<div style="color:#1f8a3b;margin-top:8px;font-size:14px">✓ Đáp án: <b>${esc(q.o[q.a])}</b></div>`); };
    box.appendChild(p);
  }
  if (q.t === 'yesno') {
    if (!st.ans) st.ans = q.s.map(() => null);
    const tb = document.createElement('table'); tb.className = 'yn'; const lab = q.lab || ['Đúng', 'Sai'], sh = q.lab ? lab : ['Đ', 'S'];
    tb.innerHTML = `<tr><th></th><th class="c">${esc(lab[0])}</th><th class="c">${esc(lab[1])}</th></tr>` + q.s.map((s, i) => `<tr><td>${fmt(s)}</td><td class="c"><button class="ynb" data-i="${i}" data-v="1">${esc(sh[0])}</button></td><td class="c"><button class="ynb" data-i="${i}" data-v="0">${esc(sh[1])}</button></td></tr>`).join('');
    const paint = () => tb.querySelectorAll('.ynb').forEach((b) => b.classList.toggle('sel', st.ans[+b.dataset.i] === (b.dataset.v === '1')));
    tb.querySelectorAll('.ynb').forEach((b) => (b.onclick = () => { if (st.locked) return; st.ans[+b.dataset.i] = b.dataset.v === '1'; paint(); ch(); }));
    st.reveal = () => tb.querySelectorAll('.ynb').forEach((b) => { const i = +b.dataset.i, v = b.dataset.v === '1'; b.classList.remove('sel'); if (q.a[i] === v) b.classList.add('right'); else if (st.ans[i] === v) b.classList.add('wrong'); });
    paint(); box.appendChild(tb);
  }
  if (q.t === 'match') { // ghép nối: kéo thẻ, hoặc bấm thẻ rồi bấm ô (hay ngược lại). Ô đã có thẻ thì đổi chỗ, không kẹt
    if (!st.ans) st.ans = q.L.map(() => null);
    // vế phải trùng chữ → gộp thành một thẻ dùng nhiều lần (ghép nhiều mục vào cùng một nhóm)
    const txt = (i) => String(q.R[i]).trim(), uniq = q.R.map((_, i) => i).filter((i) => q.R.findIndex((x) => String(x).trim() === txt(i)) === i), reuse = uniq.length < q.L.length;
    st.rperm = st.rperm || shuffle(uniq);
    const wrap = document.createElement('div'); wrap.className = 'gn'; let cam = null, oDang = null, keo = null; // cam: thẻ đang cầm { ri, from }, oDang: ô đang chờ thẻ
    const dat = (li, ri, from) => { const cu = st.ans[li]; if (from === li) { cam = oDang = null; return draw(); } if (from !== null) st.ans[from] = reuse ? null : cu; st.ans[li] = ri; cam = oDang = null; draw(); ch(); };
    const bo = (from) => { if (from !== null) { st.ans[from] = null; ch(); } cam = oDang = null; draw(); };
    const the = (ri, from) => `<button type="button" class="gn-the${cam && cam.ri === ri && cam.from === from ? ' cam' : ''}" data-ri="${ri}"${from === null ? '' : ` data-tu="${from}"`}${st.locked ? ' disabled' : ''}>${esc(q.R[ri])}</button>`;
    const draw = () => {
      const con = st.rperm.filter((ri) => reuse || !st.ans.includes(ri)), het = !st.ans.includes(null);
      wrap.innerHTML = `<div class="gn-trai">${q.L.map((l, li) => {
        const ri = st.ans[li], dung = st.revealed && ri !== null && txt(ri) === txt(q.a[li]); // đấu trường giấu q.a khi đang làm: chỉ so khi đã hiện đáp án
        return `<div class="gn-hang${ri === null ? '' : ' co'}${st.revealed ? (dung ? ' right' : ' wrong') : ''}" data-li="${li}"><span class="gn-l">${esc(l)}</span><span class="gn-noi" aria-hidden="true"></span>${ri === null ? `<button type="button" class="gn-o${oDang === li ? ' cho' : ''}"${st.locked ? ' disabled' : ''} aria-label="Ô ghép với ${esc(l)}">${oDang === li ? 'Chọn một thẻ' : cam ? 'Đặt vào đây' : ''}</button>` : the(ri, li)}${st.revealed && !dung ? `<small class="gn-da">Đúng là: ${esc(q.R[q.a[li]])}</small>` : ''}</div>`; }).join('')}</div>
        ${st.revealed ? '' : `<div class="gn-kho" data-kho><p>${cam ? 'Bấm vào ô muốn ghép' : het && !reuse ? 'Đã ghép hết. Muốn sửa, bấm một thẻ rồi bấm ô khác.' : reuse ? 'Kéo thẻ vào ô, hoặc bấm thẻ rồi bấm ô. Mỗi thẻ dùng được nhiều lần.' : 'Kéo thẻ vào ô, hoặc bấm thẻ rồi bấm ô.'}</p><div>${con.map((ri) => the(ri, null)).join('')}</div>${cam && cam.from !== null ? '<button type="button" class="gn-bo">Bỏ thẻ này ra</button>' : ''}</div>`}`;
    };
    const so = (v) => (v === undefined ? null : +v);
    wrap.onclick = (e) => {
      if (st.locked) return; const t = e.target.closest('.gn-the'), h = e.target.closest('.gn-hang'), li = h ? +h.dataset.li : null; if (keo && keo.xong) return;
      if (e.target.closest('.gn-bo')) return bo(cam.from);
      if (h && cam) return dat(li, cam.ri, cam.from);
      if (t && li === null && oDang !== null) return dat(oDang, +t.dataset.ri, null);
      if (t) { const c = { ri: +t.dataset.ri, from: so(t.dataset.tu) }; cam = cam && cam.ri === c.ri && cam.from === c.from ? null : c; oDang = null; return draw(); }
      if (h) { oDang = oDang === li ? null : li; return draw(); }
      if (cam && cam.from !== null && e.target.closest('[data-kho]')) bo(cam.from);
    };
    wrap.onpointerdown = (e) => {
      const t = e.target.closest('.gn-the'); if (!t || st.locked || e.button) return; const r = t.getBoundingClientRect(), K = (keo = { ri: +t.dataset.ri, from: so(t.dataset.tu), x: e.clientX, y: e.clientY, bay: null, xong: false });
      const di = (v) => { if (!K.bay && Math.hypot(v.clientX - K.x, v.clientY - K.y) < 7) return; if (!K.bay) { K.bay = t.cloneNode(true); K.bay.className = 'gn-the gn-bay'; K.bay.style.width = r.width + 'px'; (wrap.closest('dialog') || document.body).appendChild(K.bay); t.classList.add('di'); } K.bay.style.transform = `translate(${v.clientX - (K.x - r.left)}px, ${v.clientY - (K.y - r.top)}px) rotate(-2deg)`; const d = duoi(v); wrap.querySelectorAll('.over').forEach((x) => x.classList.remove('over')); if (d) d.classList.add('over'); };
      const duoi = (v) => { const d = document.elementFromPoint(v.clientX, v.clientY), h = d && d.closest('.gn-hang, [data-kho]'); return h && wrap.contains(h) ? h : null; };
      const tha = (v) => { removeEventListener('pointermove', di); removeEventListener('pointerup', tha); removeEventListener('pointercancel', tha); if (!K.bay) return; K.bay.remove(); K.xong = true; setTimeout(() => (K.xong = false)); const d = v.type === 'pointerup' ? duoi(v) : null; if (st.locked) return; if (d && d.dataset.li !== undefined) dat(+d.dataset.li, K.ri, K.from); else if (d && K.from !== null) bo(K.from); else draw(); };
      addEventListener('pointermove', di); addEventListener('pointerup', tha); addEventListener('pointercancel', tha);
    };
    st.reveal = () => { st.revealed = true; cam = oDang = null; draw(); };
    draw(); box.appendChild(wrap);
  }
  if (q.t === 'order') {
    if (!st.ans) { let p; do { p = shuffle(q.items.map((_, i) => i)); } while (p.every((x, i) => x === i)); st.ans = p; }
    const list = document.createElement('div'); list.className = 'order';
    let dragI = null;
    const draw = () => {
      list.innerHTML = '';
      st.ans.forEach((ii, pos) => {
        const it = document.createElement('div'); it.className = 'oitem'; it.draggable = !st.locked;
        it.innerHTML = `<span class="n">${pos + 1}</span><span>${esc(q.items[ii])}</span><span class="mv"><button data-d="-1">▲</button><button data-d="1">▼</button></span>`;
        if (st.revealed) it.classList.add(ii === pos ? 'right' : 'wrong');
        it.ondragstart = () => { dragI = pos; it.classList.add('drag'); }; it.ondragend = () => it.classList.remove('drag');
        it.ondragover = (e) => e.preventDefault();
        it.ondrop = (e) => { e.preventDefault(); if (dragI === null || st.locked) return; const a = st.ans.slice(); const [x] = a.splice(dragI, 1); a.splice(pos, 0, x); st.ans = a; dragI = null; draw(); ch(); };
        it.querySelectorAll('button').forEach((b) => (b.onclick = () => { if (st.locked) return; const t = pos + +b.dataset.d; if (t < 0 || t >= st.ans.length) return; const a = st.ans.slice(); [a[pos], a[t]] = [a[t], a[pos]]; st.ans = a; draw(); ch(); }));
        list.appendChild(it);
      });
      if (st.revealed && !st.ans.every((x, i) => x === i)) list.insertAdjacentHTML('beforeend', `<div class="muted" style="font-size:14px;margin-top:6px">Thứ tự đúng: ${q.items.map((s, i) => `${i + 1}. ${esc(s)}`).join(' → ')}</div>`);
    };
    st.reveal = () => { st.revealed = true; st.locked = true; draw(); };
    draw(); box.appendChild(list);
  }
  if (q.t === 'hot' && q.img) { // vùng bấm trên ảnh do giáo viên tự chọn (toạ độ %)
    const h = document.createElement('div'); h.className = 'hot himg';
    h.appendChild(mediaEl(q.img, q._base, { cls: 'hotimg' }));
    const B = q.box || { x: 0, y: 0, w: 0, h: 0 };
    const pin = () => { h.querySelectorAll('.pin').forEach((p) => p.remove()); if (st.ans) { const p = document.createElement('div'); p.className = 'pin'; p.style.left = st.ans.x + '%'; p.style.top = st.ans.y + '%'; h.appendChild(p); } };
    h.onclick = (e) => {
      if (st.locked) return;
      const r = h.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100;
      st.ans = { id: x >= B.x && x <= B.x + B.w && y >= B.y && y <= B.y + B.h ? 'box' : null, x, y }; pin(); ch();
    };
    st.reveal = () => { const z = document.createElement('div'); z.className = 'zone'; Object.assign(z.style, { left: B.x + '%', top: B.y + '%', width: B.w + '%', height: B.h + '%' }); h.appendChild(z); };
    pin(); box.appendChild(h);
  } else if (q.t === 'hot') {
    const sc = SCENES[q.scene];
    const h = document.createElement('div'); h.className = 'hot'; h.innerHTML = sc.svg;
    const pin = () => { h.querySelectorAll('.pin').forEach((p) => p.remove()); if (st.ans) { const p = document.createElement('div'); p.className = 'pin'; p.style.left = (st.ans.x / 800) * 100 + '%'; p.style.top = (st.ans.y / 460) * 100 + '%'; h.appendChild(p); } };
    h.onclick = (e) => {
      if (st.locked) return;
      const r = h.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 800, y = ((e.clientY - r.top) / r.height) * 460;
      const hit = sc.regions.find((g) => x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h);
      st.ans = { id: hit ? hit.id : null, x, y }; pin(); ch();
    };
    st.reveal = () => { const g = sc.regions.find((r) => r.id === q.a); const z = document.createElement('div'); z.className = 'zone'; Object.assign(z.style, { left: (g.x / 800) * 100 + '%', top: (g.y / 460) * 100 + '%', width: (g.w / 800) * 100 + '%', height: (g.h / 460) * 100 + '%' }); h.appendChild(z); };
    pin(); box.appendChild(h);
  }
  if (fig) { const main = document.createElement('div'); main.className = 'qmain'; while (box.firstChild) main.appendChild(box.firstChild); box.className = 'qsplit'; box.append(main, fig); }
  return box;
}
export function isAnswered(q, st) {
  if (st.ans === undefined || st.ans === null) return false;
  if (q.t === 'multi') return st.ans.length === q.n;
  if (q.t === 'drop') return st.ans !== null;
  if (q.t === 'yesno' || q.t === 'match') return st.ans.every((x) => x !== null);
  if (q.t === 'order') return !!st.touched || true;
  return true;
}
export function isCorrect(q, st) {
  const a = st.ans; if (a === undefined || a === null) return false;
  switch (q.t) {
    case 'one': case 'drop': return a === q.a;
    case 'multi': return a.length === q.a.length && q.a.every((x) => a.includes(x));
    case 'yesno': return a.length === q.a.length && a.every((x, i) => x === q.a[i]);
    case 'match': return a.length === q.L.length && a.every((x, i) => x !== null && String(q.R[x]).trim() === String(q.R[q.a[i]]).trim()); // so theo chữ: vế phải trùng nhau vẫn đúng
    case 'order': return a.length === q.items.length && a.every((x, i) => x === i);
    case 'hot': return a.id === (q.img ? 'box' : q.a);
  }
  return false;
}


// câu trả lời của học sinh dạng chữ (xem lại lịch sử bài làm)
export function givenText(q, a) { return plain(givenText0(q, a)); }
function givenText0(q, a) {
  const E = '(bỏ trống)';
  if (a === undefined || a === null || (Array.isArray(a) && !a.length)) return E;
  switch (q.t) {
    case 'one': case 'drop': return q.o[a] ?? E;
    case 'multi': return a.map((i) => q.o[i]).join('; ');
    case 'yesno': return a.map((v) => (v === true ? (q.lab || ['Đúng'])[0] : v === false ? (q.lab || [0, 'Sai'])[1] : '—')).join(' – ');
    case 'match': return q.L.map((l, i) => `${l} → ${a[i] !== null && a[i] !== undefined ? q.R[a[i]] : '?'}`).join('; ');
    case 'order': return a.map((i) => q.items[i]).join(' → ');
    case 'hot': return a && a.id ? 'Đã bấm một vị trí trên hình' : E;
  }
  return E;
}
export function answerText(q) { return plain(answerText0(q)); }
function answerText0(q) {
  switch (q.t) {
    case 'one': case 'drop': return q.o[q.a];
    case 'multi': return q.a.map((i) => q.o[i]).join('; ');
    case 'yesno': return q.s.map((s, i) => `${q.a[i] ? (q.lab || ['Đúng'])[0] : (q.lab || [0, 'Sai'])[1]}`).join(' – ');
    case 'match': return q.L.map((l, i) => `${l} → ${q.R[q.a[i]]}`).join('; ');
    case 'order': return q.items.join(' → ');
    case 'hot': return 'Vị trí được tô xanh trên hình (xem lại trong chế độ luyện tập)';
  }
}

// 🪢 Kéo co: dây lệch về đội đang thắng. teams = [{ i, name, color, avg, n }] (đội 0 = Đỏ bên phải, đội 1 = Xanh bên trái)
export function tugHTML(teams) {
  if (!teams) return '';
  const R = teams.find((t) => t.i === 0) || { avg: 0, n: 0, name: 'Đội Đỏ' }, B = teams.find((t) => t.i === 1) || { avg: 0, n: 0, name: 'Đội Xanh' };
  const p = Math.max(-1, Math.min(1, (R.avg - B.avg) / Math.max(600, R.avg + B.avg)));
  const kids = (n, c) => Array.from({ length: Math.max(1, Math.min(4, n || 1)) }, () => `<i style="--c:${c}"></i>`).join('');
  return `<div class="tug"><div class="tug-sc b"><b>🔵 ${esc(B.name)}</b><span>${B.avg}</span></div>
    <div class="tug-field"><div class="tug-mid"></div><div class="tug-rope" style="--p:${p.toFixed(3)}"><span class="tug-kids b">${kids(B.n, '#0a84ff')}</span><span class="tug-line"></span><span class="tug-knot">🎀</span><span class="tug-line"></span><span class="tug-kids r">${kids(R.n, '#ff3b30')}</span></div></div>
    <div class="tug-sc r"><b>${esc(R.name)} 🔴</b><span>${R.avg}</span></div></div>`;
}
