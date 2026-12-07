// Trình chiếu bài giảng (dùng chung: học sinh xem, giáo viên xem thử) – khung NGANG 16:9.
// Ba loại trang: slide PowerPoint dựng lại (có hiệu ứng từng đối tượng + chuyển trang), ảnh nguyên trang, trang chữ.
// Bấm chuột / → / Space: hiệu ứng tiếp theo rồi sang trang; ←: trang trước; Esc: đóng; F: toàn màn hình.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const src = (img, base) => (img && img.f ? base + img.f : img || '');

// ---------- dựng một slide PowerPoint ----------
const FONT = (f) => `"${f}", ${/times|cambria|georgia/i.test(f) ? 'Georgia, "Times New Roman", serif' : '"Helvetica Neue", "Segoe UI", Arial, sans-serif'}`;
function boxCss(e) {
  const tf = [e.rot ? `rotate(${e.rot}deg)` : '', e.fh ? 'scaleX(-1)' : '', e.fv ? 'scaleY(-1)' : ''].join(' ').trim();
  return `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;${tf ? `transform:${tf};` : ''}`;
}
const radius = (e) => (e.geom === 'ellipse' ? 'border-radius:50%;' : /roundRect|round\dRect|snipRoundRect/.test(e.geom || '') ? `border-radius:${Math.min(e.w, e.h) * 0.17}px;` : '');
const fillCss = (f, base) => (!f ? '' : f.c ? `background:${f.c};` : f.g ? `background:${f.g};` : f.img ? `background:url('${src(f.img, base)}') center/cover;` : '');
function textHtml(t) {
  if (!t) return '';
  const j = { t: 'flex-start', ctr: 'center', b: 'flex-end' }[t.anchor] || 'flex-start';
  return `<div class="pp-tx" style="justify-content:${j};padding:${t.ins[1]}px ${t.ins[2]}px ${t.ins[3]}px ${t.ins[0]}px;${t.wrap ? '' : 'white-space:nowrap;'}">${t.paras.map((p, i) => {
    const al = { l: 'left', ctr: 'center', r: 'right', just: 'justify', dist: 'justify' }[p.al] || 'left';
    const sz0 = p.runs.length && p.runs[0].sz ? p.runs[0].sz : p.esz || 18;
    return `<div class="pp-p" data-p="${i}" style="text-align:${al};margin:${p.sb}px 0 ${p.sa}px ${p.ml}px;text-indent:${p.bu ? 0 : p.ind}px;line-height:${(p.lh || 1) * 1.17};${p.runs.length ? '' : `min-height:${sz0 * 1.17}px;`}">${p.bu ? `<span class="pp-bu" style="margin-left:${p.ind}px;width:${Math.max(0, -p.ind)}px;color:${p.buc || (p.runs[0] && p.runs[0].c) || '#000'};font-size:${sz0}px">${esc(p.bu)}</span>` : ''}${p.runs.map((r) => (r.br ? '<br>' : `<span style="font-size:${r.sz}px;color:${r.c};font-family:${esc(FONT(r.f))};${r.b ? 'font-weight:700;' : ''}${r.i ? 'font-style:italic;' : ''}${r.u || r.s ? `text-decoration:${r.u ? 'underline' : ''} ${r.s ? 'line-through' : ''};` : ''}${r.cap === 'all' ? 'text-transform:uppercase;' : ''}${r.bl ? `vertical-align:${r.bl > 0 ? 'super' : 'sub'};font-size:${r.sz * 0.65}px;` : ''}">${esc(r.t)}</span>`)).join('')}</div>`;
  }).join('')}</div>`;
}
function elHtml(e, base) {
  if (e.k === 'grp') return `<div class="pp-g" data-id="${e.layer === 's' ? e.id : ''}">${e.kids.map((k) => elHtml(k, base)).join('')}</div>`;
  const id = e.layer === 's' ? `data-id="${e.id}"` : '';
  if (e.k === 'pic') {
    const c = e.crop; let bg = `background:url('${src(e.img, base)}') center/100% 100% no-repeat;`;
    if (c) { const sw = 100 / Math.max(1, 100 - c[0] - c[2]), sh = 100 / Math.max(1, 100 - c[1] - c[3]); bg = `background:url('${src(e.img, base)}') no-repeat;background-size:${sw * 100}% ${sh * 100}%;background-position:${c[0] + c[2] ? (c[0] / (c[0] + c[2])) * 100 : 0}% ${c[1] + c[3] ? (c[1] / (c[1] + c[3])) * 100 : 0}%;`; }
    return `<div class="pp-e" ${id} style="${boxCss(e)}${bg}${radius(e)}"></div>`;
  }
  if (e.k === 'line') { const len = Math.hypot(e.w, e.h) || 1, ang = (Math.atan2(e.fv ? -e.h : e.h, e.fh ? -e.w : e.w) * 180) / Math.PI; return `<div class="pp-e" ${id} style="left:${e.x + (e.fh ? e.w : 0)}px;top:${e.y + (e.fv ? e.h : 0)}px;width:${len}px;height:0;border-top:${Math.max(0.75, e.line.w)}px solid ${e.line.c};transform-origin:0 0;transform:rotate(${ang}deg)"></div>`; }
  if (e.k === 'tbl') return `<div class="pp-e" ${id} style="${boxCss(e)}"><table class="pp-tb">${e.rows.map((r) => `<tr style="height:${r.h}px">${r.cells.map((c) => `<td colspan="${c.span}" rowspan="${c.rs}" style="${fillCss(c.fill, base)}">${textHtml(c.txt)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  return `<div class="pp-e" ${id} style="${boxCss(e)}${fillCss(e.fill, base)}${e.line ? `box-shadow:inset 0 0 0 ${Math.max(0.75, e.line.w)}px ${e.line.c};` : ''}${radius(e)}">${textHtml(e.txt)}</div>`;
}
export function ppStage(sl, W, H, base) {
  const st = document.createElement('div'); st.className = 'pp-stage';
  st.style.cssText = `width:${W}px;height:${H}px;${fillCss(sl.pp.bg, base) || 'background:#fff;'}`;
  st.innerHTML = sl.pp.els.map((e) => elHtml(e, base)).join('');
  return st;
}

// ---------- hiệu ứng từng đối tượng ----------
const FLY = { 1: [0, -1], 4: [0, 1], 8: [-1, 0], 2: [1, 0], 9: [-1, -1], 3: [1, -1], 12: [-1, 1], 6: [1, 1] };
function kf(fx, W, H) {
  const id = fx.pid, sub = fx.sub;
  if (fx.cls === 'emph') return id === 8 ? [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }] : [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.5 }, { transform: 'scale(1)' }];
  let k;
  if (id === 1) k = [{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }];
  else if ([2, 7].includes(id)) { const [dx, dy] = FLY[sub] || [0, 1]; k = [{ transform: `translate(${dx * W}px,${dy * H}px)`, opacity: 1 }, { transform: 'translate(0,0)', opacity: 1 }]; }
  else if ([22, 18, 14, 3, 5, 12, 20].includes(id)) { const from = { 1: 'inset(0 0 100% 0)', 4: 'inset(100% 0 0 0)', 8: 'inset(0 100% 0 0)', 2: 'inset(0 0 0 100%)' }[sub] || 'inset(0 100% 0 0)'; k = [{ clipPath: from, opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1 }]; }
  else if ([16, 17].includes(id)) k = [{ clipPath: 'inset(0 50% 0 50%)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1 }];
  else if ([23, 53, 49, 31, 55].includes(id)) k = [{ transform: 'scale(0.05)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }];
  else if (id === 26) k = [{ transform: `translateY(${-H * 0.5}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.55 }, { transform: 'translateY(-30px)', offset: 0.72 }, { transform: 'translateY(0)', offset: 0.86 }, { transform: 'translateY(-8px)', offset: 0.93 }, { transform: 'translateY(0)', opacity: 1 }];
  else if ([21, 6, 8, 4, 13].includes(id)) k = [{ clipPath: 'circle(0% at 50% 50%)', opacity: 1 }, { clipPath: 'circle(75% at 50% 50%)', opacity: 1 }];
  else if ([37, 42].includes(id)) k = [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }];
  else if (id === 47) k = [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }];
  else k = [{ opacity: 0 }, { opacity: 1 }];
  if (fx.cls !== 'exit') return k;
  // thoát: chạy ngược hiệu ứng vào, kết thúc ẩn hẳn
  const r = [...k].reverse().map((x) => { const y = { ...x }; if (y.offset !== undefined) y.offset = 1 - y.offset; return y; });
  r[r.length - 1] = { ...r[r.length - 1], opacity: 0 };
  return r;
}
// trình phát một slide: ẩn các đối tượng chờ xuất hiện, mỗi lần gọi next() chạy một nhóm hiệu ứng
function player(stage, sl, W, H, all) {
  const steps = sl.pp.steps || [], tgt = (fx) => { const e = stage.querySelector(`[data-id="${fx.id}"]`); if (!e) return null; return fx.p === null || fx.p === undefined ? e : e.querySelector(`[data-p="${fx.p}"]`) || e; };
  const first = new Map(); steps.flat().forEach((fx) => { const k = fx.id + ':' + fx.p; if (!first.has(k)) first.set(k, fx); });
  for (const [, fx] of first) if (fx.cls === 'entr') { const e = tgt(fx); if (e) e.style.opacity = '0'; }
  let k = 0, timers = [];
  const final = (e, fx) => { if (fx.cls === 'exit') e.style.opacity = '0'; else if (fx.cls === 'entr') e.style.opacity = '1'; };
  const run = (step, instant) => {
    let end = 0;
    for (const fx of step) {
      const e = tgt(fx); if (!e) continue;
      if (instant) { final(e, fx); continue; }
      const a = e.animate(kf(fx, W, H), { duration: Math.max(1, fx.dur), delay: fx.delay, easing: fx.pid === 26 ? 'linear' : 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      a.onfinish = () => { final(e, fx); a.cancel(); };
      end = Math.max(end, fx.delay + fx.dur);
    }
    return end;
  };
  const api = {
    next(instant) { if (k >= steps.length) return false; const end = run(steps[k++], instant); if (k < steps.length && steps[k].auto) timers.push(setTimeout(() => api.next(), end + 30)); return true; },
    all() { while (k < steps.length) run(steps[k++], true); },
    stop() { timers.forEach(clearTimeout); timers = []; },
  };
  if (all) api.all(); else if (steps[0] && steps[0].auto) timers.push(setTimeout(() => api.next(), 350));
  return api;
}

// ---------- trang chữ / ảnh ----------
function plainCard(s, base) {
  const d = document.createElement('div');
  if (s.full && s.img) { d.className = 'lsv-plain full'; d.innerHTML = `<img src="${esc(src(s.img, base))}" alt="">`; return d; }
  d.className = 'lsv-plain' + (s.img ? ' has-img' : '');
  d.innerHTML = `<h2>${fmt(s.t)}</h2><div class="lsv-body">${s.pts && s.pts.length ? `<ul>${s.pts.map((p) => `<li>${fmt(p)}</li>`).join('')}</ul>` : ''}${s.img ? `<img src="${esc(src(s.img, base))}" alt="">` : ''}</div>`;
  return d;
}
// ảnh nhỏ của một trang (thanh trang, trình soạn)
export function slideThumb(s, les, base, w = 160) {
  const wrap = document.createElement('div'); wrap.className = 'lsv-th';
  const W = (les.pp && les.pp.w) || 960, H = (les.pp && les.pp.h) || 540;
  wrap.style.cssText = `width:${w}px;height:${(w * H) / W}px`;
  if (s.pp) { const st = ppStage(s, W, H, base); st.style.transform = `scale(${w / W})`; wrap.appendChild(st); }
  else { const c = plainCard(s, base); c.style.cssText += `;width:960px;height:${(960 * H) / W}px;transform:scale(${w / 960})`; wrap.appendChild(c); }
  return wrap;
}

export function showLesson(les, base = '', { start = 0, onDone } = {}) {
  const S = les.slides || []; if (!S.length) return;
  const W = (les.pp && les.pp.w) || 960, H = (les.pp && les.pp.h) || 540;
  let i = Math.max(0, Math.min(S.length - 1, start)), cur = null, ply = null, advT = 0;
  const d = document.createElement('div'); d.className = 'lsv';
  d.innerHTML = `<div class="lsv-top"><b>${esc(les.title)}</b><span class="lsv-n"></span><button class="lsv-b" data-fs title="Toàn màn hình (F)">⛶</button><button class="lsv-b" data-x title="Đóng (Esc)">✕</button></div>
    <div class="lsv-stage"><button class="lsv-nav prev" title="Trang trước (←)">‹</button><div class="lsv-view"></div><button class="lsv-nav next" title="Tiếp (→ / Space / bấm chuột)">›</button></div><div class="lsv-dots"></div>`;
  document.body.appendChild(d);
  const view = d.querySelector('.lsv-view'), dots = d.querySelector('.lsv-dots');
  dots.innerHTML = S.map((_, k) => `<i data-k="${k}"></i>`).join('');
  const fit = () => { const r = view.getBoundingClientRect(), sc = Math.min(r.width / W, r.height / H); view.querySelectorAll('.lsv-slide').forEach((x) => { x.style.width = W * sc + 'px'; x.style.height = H * sc + 'px'; const st = x.firstElementChild; if (st) st.style.transform = `scale(${st.classList.contains('pp-stage') ? sc : (W * sc) / 960})`; }); };
  const make = (s, all) => {
    const box = document.createElement('div'); box.className = 'lsv-slide';
    if (s.pp) { const st = ppStage(s, W, H, base); box.appendChild(st); box._ply = player(st, s, W, H, all); }
    else { const c = plainCard(s, base); c.style.width = '960px'; c.style.height = (960 * H) / W + 'px'; box.appendChild(c); }
    return box;
  };
  const P = 'perspective(1600px) ';
  const TR = { // hiệu ứng chuyển trang (giống PowerPoint)
    fade: [[{ opacity: 1 }, { opacity: 0 }], [{ opacity: 0 }, { opacity: 1 }]],
    push: (x) => [[{ transform: 'translateX(0)' }, { transform: `translateX(${-x * 100}%)` }], [{ transform: `translateX(${x * 100}%)` }, { transform: 'translateX(0)' }]],
    cover: (x) => [null, [{ transform: `translateX(${x * 100}%)` }, { transform: 'translateX(0)' }]],
    wipe: (x) => [null, [{ clipPath: x > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }]],
    zoom: [[{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.15)' }], [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)' }]],
    flip: (x) => [[{ transform: P + 'rotateY(0)' }, { transform: P + `rotateY(${-x * 90}deg)`, opacity: 1, offset: 0.5 }, { transform: P + `rotateY(${-x * 90}deg)`, opacity: 0 }], [{ transform: P + `rotateY(${x * 90}deg)`, opacity: 0 }, { transform: P + `rotateY(${x * 90}deg)`, opacity: 1, offset: 0.5 }, { transform: P + 'rotateY(0)' }]],
  };
  const show = (k, back) => {
    clearTimeout(advT); if (ply) ply.stop();
    const s = S[k], old = cur, box = make(s, back); view.appendChild(box); cur = box; ply = box._ply || null; fit();
    const tr = s.pp && s.pp.tr ? s.pp.tr : { t: back ? 'fade' : 'push', d: 'l', dur: 450 }, x = back ? -1 : tr.d === 'r' ? -1 : 1, spec = typeof TR[tr.t] === 'function' ? TR[tr.t](x) : TR[tr.t] || TR.fade;
    const dur = old ? Math.min(tr.dur || 600, 1500) : 0;
    if (old && spec[0]) old.animate(spec[0], { duration: dur, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    if (old) { box.animate(spec[1], { duration: dur, easing: 'cubic-bezier(.4,0,.2,1)' }); setTimeout(() => old.remove(), dur + 20); }
    i = k; d.querySelector('.lsv-n').textContent = `${i + 1} / ${S.length}`;
    dots.querySelectorAll('i').forEach((y, j) => y.classList.toggle('on', j === i));
    d.querySelector('.prev').disabled = i === 0;
    if (s.pp && s.pp.tr && typeof s.pp.tr.adv === 'number' && !back) advT = setTimeout(() => { if (ply) ply.all(); go(1); }, s.pp.tr.adv + 200);
  };
  const go = (dirn) => {
    if (dirn > 0) { if (ply && ply.next()) return; if (i >= S.length - 1) return close(true); show(i + 1); }
    else if (i > 0) show(i - 1, true);
  };
  const close = (done) => { clearTimeout(advT); if (ply) ply.stop(); removeEventListener('keydown', key, true); removeEventListener('resize', fit); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); d.remove(); if (done && onDone) onDone(); };
  const key = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (['ArrowRight', ' ', 'PageDown', 'Enter', 'ArrowDown'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); go(1); }
    else if (['ArrowLeft', 'PageUp', 'ArrowUp', 'Backspace'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); go(-1); }
    else if (e.key === 'f' || e.key === 'F') d.querySelector('[data-fs]').click();
  };
  addEventListener('keydown', key, true); addEventListener('resize', fit);
  d.querySelector('.prev').onclick = () => go(-1); d.querySelector('.next').onclick = () => go(1); d.querySelector('[data-x]').onclick = () => close();
  d.querySelector('[data-fs]').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen(); if (p) p.then(() => setTimeout(fit, 120)).catch(() => {}); };
  view.onclick = () => go(1);
  dots.onclick = (e) => { const k = e.target.dataset.k; if (k !== undefined) show(+k, +k < i); };
  show(i);
  requestAnimationFrame(fit);
}

export const LSV_CSS = `
.lsv { position: fixed; inset: 0; z-index: 9000; background: #0b0d14; color: #fff; display: flex; flex-direction: column; font-family: var(--sf, -apple-system, system-ui, sans-serif); animation: lsvIn .25s ease-out; }
@keyframes lsvIn { from { opacity: 0; } }
.lsv-top { display: flex; align-items: center; gap: 12px; padding: 10px 16px; } .lsv-top b { font-size: 15px; flex: 1; opacity: .85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lsv-n { font-variant-numeric: tabular-nums; opacity: .7; font-size: 14px; }
.lsv-b { border: 0; width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,.12); color: #fff; font-size: 15px; cursor: pointer; } .lsv-b:hover { background: rgba(255,255,255,.22); }
.lsv-stage { flex: 1; display: flex; align-items: center; gap: 10px; padding: 0 10px; min-height: 0; }
.lsv-view { flex: 1; height: 100%; position: relative; display: grid; place-items: center; overflow: hidden; cursor: pointer; }
.lsv-slide { position: absolute; overflow: hidden; border-radius: 6px; box-shadow: 0 20px 60px rgba(0,0,0,.5); background: #fff; }
.lsv-slide > * { transform-origin: 0 0; }
.lsv-nav { flex: none; width: 46px; height: 46px; border-radius: 50%; border: 1px solid rgba(255,255,255,.25); background: rgba(255,255,255,.1); color: #fff; font-size: 26px; cursor: pointer; } .lsv-nav:disabled { opacity: .2; cursor: default; }
.lsv-dots { display: flex; gap: 6px; justify-content: center; padding: 10px; flex-wrap: wrap; } .lsv-dots i { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.28); cursor: pointer; transition: all .2s; } .lsv-dots i.on { background: #fff; width: 22px; border-radius: 6px; }
.pp-stage { position: absolute; left: 0; top: 0; overflow: hidden; color: #000; } .pp-e, .pp-g { position: absolute; box-sizing: border-box; } .pp-g { inset: 0; }
.pp-tx { position: absolute; inset: 0; display: flex; flex-direction: column; box-sizing: border-box; overflow-wrap: break-word; }
.pp-p { white-space: pre-wrap; } .pp-bu { display: inline-block; text-indent: 0; }
.pp-tb { width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed; } .pp-tb td { border: 1px solid rgba(0,0,0,.35); position: relative; vertical-align: top; padding: 0; }
.pp-tb td .pp-tx { position: relative; inset: auto; }
.lsv-plain { position: absolute; left: 0; top: 0; background: #fff; color: #1d1d1f; padding: 44px 56px; box-sizing: border-box; display: flex; flex-direction: column; }
.lsv-plain h2 { margin: 0 0 22px; font-size: 40px; line-height: 1.15; color: #0a3d91; } .lsv-plain .lsv-body { display: flex; gap: 30px; flex: 1; min-height: 0; }
.lsv-plain ul { flex: 1; margin: 0; padding-left: 1.2em; font-size: 26px; line-height: 1.5; } .lsv-plain li { margin: .35em 0; } .lsv-plain li::marker { color: #0a84ff; }
.lsv-plain .lsv-body img { max-width: 46%; max-height: 100%; object-fit: contain; border-radius: 14px; align-self: center; }
.lsv-plain.full { padding: 0; background: #000; } .lsv-plain.full img { width: 100%; height: 100%; object-fit: contain; }
.lsv-th { position: relative; overflow: hidden; border-radius: 6px; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.15); flex: none; } .lsv-th > * { transform-origin: 0 0; position: absolute; left: 0; top: 0; }
`;
export function lessonCSS() { if (document.getElementById('lsvcss')) return; const st = document.createElement('style'); st.id = 'lsvcss'; st.textContent = LSV_CSS; document.head.appendChild(st); }
