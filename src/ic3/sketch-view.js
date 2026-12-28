// Bảng vẽ hiểu đề – trình diễn: bảng tự vẽ từng nét, dừng cho em đọc, rồi vẽ tiếp tới hết. Dùng cho cả học sinh và phần duyệt của thầy cô.
import { steps, credits, W, H } from './sketch-draw.js';
import { norm } from './sketch-spec.js';

const NS = 'http://www.w3.org/2000/svg', ROOT = new URL('./', import.meta.url).href;
const h = (t) => { const x = document.createElement('template'); x.innerHTML = t.trim(); return x.content.firstElementChild; };
if (!document.querySelector('link[data-sketch]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'sketch.css'; l.dataset.sketch = '1'; document.head.appendChild(l); }

// opt: base thư mục ảnh của đề · from bước bắt đầu · manual: thầy cô bấm từng bước, vẽ xong ngay · onBig(phóng to?)
export function mount(box, raw, opt = {}) {
  const bd = norm(raw).bd, S = steps(bd, { base: opt.base, root: ROOT }), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = h(`<div class="sk"><div class="sk-bar"><b>Bảng vẽ</b>${opt.manual ? '' : `<button type="button" data-k="pen" aria-pressed="false">Bút của em</button><button type="button" data-k="undo">Xoá nét</button><button type="button" data-k="hold">Tạm dừng</button><button type="button" data-k="again">Vẽ lại</button>${opt.onBig ? '<button type="button" data-k="big">Phóng to</button>' : ''}`}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img"><g class="sk-ai"></g><g class="sk-me"></g><g class="sk-pen" visibility="hidden"><path d="M0 0L6 -16L28 -38L38 -28L16 -6Z" fill="#f2a33a" stroke="#2b2d42" stroke-width="2"/><path d="M0 0L6 -16L16 -6Z" fill="#2b2d42"/></g></svg>
    <p class="sk-cap" aria-live="polite"></p><p class="sk-cr"></p>${opt.manual ? '<div class="sk-steps"></div>' : ''}</div>`);
  box.replaceChildren(el);
  const q = (s) => el.querySelector(s), svg = q('svg'), ai = q('.sk-ai'), mine = q('.sk-me'), pen = q('.sk-pen'), btn = (k) => q(`[data-k="${k}"]`);
  q('.sk-cr').textContent = credits(bd);
  let run = 0, k = 0, hold = false;

  function show(n) { // vẽ xong ngay tới bước n (thầy cô)
    run++; k = Math.max(0, Math.min(S.length - 1, n)); ai.innerHTML = S.slice(0, k + 1).map((s) => s.svg).join(''); q('.sk-cap').textContent = S[k].cap; svg.setAttribute('aria-label', S[k].cap);
    q('.sk-steps').innerHTML = S.map((_, i) => `<button type="button" data-s="${i}" class="${i === k ? 'on' : ''}" aria-pressed="${i === k}">Bước ${i + 1}</button>`).join('');
  }
  function play(n = 0) {
    const id = ++run; k = Math.max(0, Math.min(S.length - 1, n)); hold = false; btn('hold').hidden = false; btn('hold').textContent = 'Tạm dừng';
    ai.innerHTML = S.slice(0, k).map((s) => s.svg).join(''); q('.sk-cap').textContent = S[k].cap; svg.setAttribute('aria-label', S[k].cap);
    const g = document.createElementNS(NS, 'g'); g.innerHTML = S[k].svg; ai.appendChild(g); pen.setAttribute('visibility', 'hidden');
    const inv = svg.getScreenCTM() && svg.getScreenCTM().inverse();
    const L = calm || !inv ? [] : [...g.querySelectorAll('.d, .f')].map((e) => {
      const line = e.classList.contains('d'), len = line ? e.getTotalLength() : 0, m = line && inv.multiply(e.getScreenCTM()), real = len * (line ? Math.hypot(m.a, m.b) : 0);
      if (line) { e.style.strokeDasharray = len; e.style.strokeDashoffset = len; } e.style.opacity = 0;
      return { e, line, len, m, t: line ? Math.min(620, Math.max(45, real * 0.95)) : 110 };
    });
    // thời gian đọc: khoảng 0,38 giây mỗi từ, tính cả lúc đang vẽ; vẽ lâu rồi thì vẫn dừng thêm 1,4 giây
    const rest = Math.max(1400, Math.max(3200, S[k].cap.split(' ').length * 380) - L.reduce((s, x) => s + x.t, 0));
    let i = 0, t0 = performance.now(), last = t0;
    const tick = (now) => {
      if (id !== run || !el.isConnected) return; requestAnimationFrame(tick);
      if (hold) { t0 += now - last; last = now; return; } last = now;
      let o = L[i]; while (o) { // nhiều nét ngắn trong một khung hình thì vẽ hết, máy yếu không bị chậm lại
        const p = Math.max(0, Math.min(1, (now - t0) / o.t)); o.e.style.opacity = o.line ? 1 : p;
        if (o.line) { o.e.style.strokeDashoffset = o.len * (1 - p); if (p < 1) { const a = o.e.getPointAtLength(o.len * p), b = new DOMPoint(a.x, a.y).matrixTransform(o.m); pen.setAttribute('visibility', 'visible'); pen.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`); } }
        if (p < 1) return; if (o.line) o.e.style.strokeDasharray = 'none'; t0 += o.t; o = L[++i];
      }
      pen.setAttribute('visibility', 'hidden');
      if (now - t0 < rest) return;
      if (k < S.length - 1) play(k + 1); else { run++; btn('hold').hidden = true; if (opt.onEnd) opt.onEnd(); }
    };
    requestAnimationFrame(tick);
  }

  if (opt.manual) q('.sk-steps').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { show(+b.dataset.s); if (opt.onStep) opt.onStep(k); } };
  else {
    let on = false, cur = null; const at = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return p.x.toFixed(1) + ' ' + p.y.toFixed(1); };
    btn('pen').onclick = () => { on = !on; svg.classList.toggle('draw', on); btn('pen').classList.toggle('on', on); btn('pen').setAttribute('aria-pressed', on); };
    btn('undo').onclick = () => mine.lastChild && mine.lastChild.remove();
    btn('again').onclick = () => play(0);
    btn('hold').onclick = () => { hold = !hold; btn('hold').textContent = hold ? 'Vẽ tiếp' : 'Tạm dừng'; };
    if (opt.onBig) btn('big').onclick = () => { const b = btn('big').classList.toggle('on'); btn('big').textContent = b ? 'Thu nhỏ' : 'Phóng to'; opt.onBig(b); };
    svg.onpointerdown = (e) => { if (!on) return; svg.setPointerCapture(e.pointerId); cur = document.createElementNS(NS, 'path'); cur.setAttribute('class', 'me'); cur.setAttribute('d', 'M' + at(e) + 'l0.1 0'); mine.appendChild(cur); };
    svg.onpointermove = (e) => { if (cur) cur.setAttribute('d', cur.getAttribute('d') + 'L' + at(e)); };
    svg.onpointerup = svg.onpointercancel = () => (cur = null);
  }
  if (opt.manual) show(opt.from ?? S.length - 1); else play(opt.from || 0);
  return { el, play, show, step: () => k, stop: () => { run++; } };
}
