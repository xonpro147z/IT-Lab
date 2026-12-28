// Bảng vẽ hiểu đề – phần thầy cô: nhờ AI vẽ nháp, sửa bằng chat, đổi ảnh, duyệt. Chưa duyệt thì học sinh không thấy.
import { mount } from './sketch-view.js';
import { norm, prompt, parse, approve, stateOf, usable, hard, leak, hashQ, KINDS } from './sketch-spec.js';

export const STATE = { '': 'Vẽ bảng', wait: 'Bảng chờ duyệt', on: 'Bảng đã duyệt', stale: 'Đề đã đổi, duyệt lại bảng' };
export const sketchOn = () => localStorage.getItem('thl.t.aiSketch') !== '0';
const h = (t) => { const x = document.createElement('template'); x.innerHTML = t.trim(); return x.content.firstElementChild; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), copy = (x) => JSON.parse(JSON.stringify(x));

// nhờ AI vẽ (hoặc sửa bảng đang có: now + ask). Trả sai khuôn thì cho làm lại một lần kèm lỗi.
export async function makeBoard(T, key, q, o = {}) {
  let bad;
  for (let k = 0; k < 2; k++) {
    const r = await T.ai({ key, prompt: prompt(q, { ...o, bad }) }).catch((e) => ({ ok: false, msg: e.message }));
    if (!r.ok) return { ok: false, msg: r.msg || 'AI chưa trả lời, thử lại sau.' };
    const p = parse(r.text); if (!p.err.length) return { ok: true, bd: p.bd, say: p.say };
    bad = p.err.slice(0, 8); if (!k) await wait(1500);
  }
  return { ok: false, msg: 'AI trả về bảng chưa đúng khuôn. Thầy cô thử lại, hoặc nhắn rõ hơn.' };
}

// chạy ngầm: vẽ nháp cho câu dài chưa có bảng, mỗi lượt tối đa 12 câu để không hết lượt AI miễn phí.
// Mỗi lần ghi đều đọc lại kho đề và tìm câu theo mã, để không đè lên phần thầy cô vừa sửa.
export async function sketchAuto(T, key, getLib, max = 12, only) {
  let n = 0, msg = ''; const L = await getLib(), jobs = [];
  for (const s of [...L.sets].sort((a, b) => (b.published ? 1 : 0) - (a.published ? 1 : 0))) { if (only && s.id !== only) continue; if (s.exam && !s.practice) continue; for (const q of s.qs || []) if (!q.bd && hard(q)) jobs.push([s.id, q.id, hashQ(q), copy(q), s.grade]); }
  for (const [sid, qid, sig, q, grade] of jobs.slice(0, max)) {
    if (n || msg) await wait(4500); const r = await makeBoard(T, key, q, { grade }); if (!r.ok) { msg = r.msg; if (/khuôn/.test(msg)) continue; break; } // lỗi mạng, hết lượt: dừng, lần sau làm tiếp
    if (!r.bd) continue; const s = (await getLib()).sets.find((x) => x.id === sid), t = s && s.qs.find((x) => x.id === qid); if (!t || t.bd || hashQ(t) !== sig) continue;
    t.bd = r.bd; await T.putSet(copy(s)); n++;
  }
  return { n, left: Math.max(0, jobs.length - n), msg };
}

const slots = (bd) => (bd.k === 'compare' ? [bd.A, bd.B] : bd.stops || bd.nodes);
// X: { C, T, key(), list() các câu của đề, i, grade, base, pick() chọn ảnh, save() lưu đề, done() vẽ lại trang }
export function boardModal(X) {
  const { C } = X, d = h('<div class="ic3-modal skm-wrap"><div class="skm card" role="dialog" aria-label="Bảng vẽ hiểu đề" tabindex="-1"></div></div>'), M = d.firstChild;
  let i = X.i, view = null, undo = [], busy = false, log = [], alive = true; document.body.appendChild(d);
  const q = () => X.list()[i], say = (t, me) => { log.push([t, me]); chat(); };
  const chat = () => { const L = M.querySelector('.skm-log'); if (!L) return; L.replaceChildren(...log.map(([t, me]) => { const p = document.createElement('p'); p.textContent = t; if (me) p.className = 'u'; return p; })); L.scrollTop = 1e6; };
  const close = () => { alive = false; if (view) view.stop(); d.remove(); X.done(); };
  const put = (bd, step) => { const c = q(); undo.push(c.bd ? copy(c.bd) : null); c.bd = bd; delete c.bd.on; X.save(); draw(step); };
  async function ask(text) {
    if (busy) return; const c = q(), id = c.id, now = c.bd ? copy(c.bd) : null, step = view ? view.step() : undefined; busy = true; draw(step);
    const r = await makeBoard(X.T, X.key(), c, { grade: X.grade, ...(now && text ? { now, ask: text } : {}) }); busy = false; if (!alive) return;
    if (!q() || q().id !== id) return draw(); // thầy cô đã sang câu khác
    if (!r.ok) { say(r.msg); return draw(step); }
    if (!r.bd) { say(r.say || 'AI chưa làm được yêu cầu này.'); return draw(step); }
    const was = usable(c); put(r.bd, text ? step : undefined); say((r.say || (text ? 'Đã sửa bảng.' : 'Đã vẽ xong bản nháp.')) + (was ? ' Bảng về trạng thái chờ duyệt.' : ''));
  }
  function draw(step) {
    if (view) view.stop(); view = null; const c = q(), n = X.list().length, st = stateOf(c), bd = c.bd && !norm(c.bd).err.length ? c.bd : null, lk = bd ? leak(c, bd) : [], old = M.querySelector('textarea'), typed = old ? old.value : '', key = X.key();
    M.innerHTML = `<header><div><small>Câu ${i + 1}/${n}</small><h3></h3></div><button class="btn sm ghost" data-p ${i ? '' : 'disabled'}>Câu trước</button><button class="btn sm ghost" data-n ${i < n - 1 ? '' : 'disabled'}>Câu sau</button><button class="btn sm ghost" data-x>Đóng</button></header>
      <div class="skm-l">${bd ? '<div class="skm-bd"></div>' : `<div class="skm-none"><b>${busy ? 'AI đang vẽ, thầy cô chờ chút…' : 'Câu này chưa có bảng vẽ'}</b><p>AI đọc đề rồi vẽ tình huống thành hình cho học sinh dễ hiểu, không nói đáp án.</p>${busy ? '' : '<button class="btn qzb" data-mk>AI vẽ bảng cho câu này</button>'}</div>`}</div>
      <div class="skm-r"><h4>Sửa bảng cùng AI</h4><div class="skm-log" aria-live="polite"></div>${bd ? `<div class="skm-chips"><button data-c="Viết lời dễ hơn cho học sinh nhỏ hơn">Viết lời dễ hơn</button><button data-c="Đổi sang cách so sánh khác gần gũi hơn với học sinh">Đổi cách so sánh</button><button data-c="Đổi sang khuôn khác phù hợp hơn">Đổi khuôn hình</button></div>
        <form><textarea rows="2" aria-label="Yêu cầu sửa bảng" placeholder="Nhắn điều muốn đổi, ví dụ: đổi cái kho thành cặp sách"></textarea><div><button class="btn sm" ${busy ? 'disabled' : ''}>${busy ? 'AI đang sửa…' : 'Gửi'}</button><button type="button" class="btn sm ghost" data-u ${undo.length && !busy ? '' : 'disabled'}>Hoàn tác</button></div></form>
        <div class="skm-img"><b>Ảnh</b></div>
        <label class="skm-short">Đề ngắn học sinh thấy trước<textarea rows="2" data-short></textarea></label>` : ''}
      ${!key ? '<p class="warnline">Chưa có khoá Gemini. Thầy cô vào Cài đặt › AI soạn bài giảng để dán khoá (miễn phí).</p>' : ''}
      ${lk.length ? '<p class="warnline skm-leak"></p>' : ''}
      ${bd ? `<div class="skm-ok"><span class="skst ${st}">${STATE[st]}</span><button class="btn ${st === 'on' ? 'ghost' : 'qzb'}" data-ok ${busy ? 'disabled' : ''}>${st === 'on' ? 'Bỏ duyệt' : 'Duyệt cho học sinh xem'}</button></div><button class="btn sm ghost skm-del" data-del>Xoá bảng này</button>` : ''}</div>`;
    const $ = (s) => M.querySelector(s); $('h3').textContent = c.q || '';
    if (lk.length) $('.skm-leak').textContent = `Bảng có nhắc đúng chữ của đáp án: “${lk[0]}”. Thầy cô xem lại trước khi duyệt.`;
    if (!log.length) log.push([bd ? `Khuôn: ${KINDS[bd.k]}. Thầy cô nhắn điều muốn đổi, AI chỉ sửa phần đó.` : 'Khi có bảng, thầy cô nhắn ở đây để sửa.']); chat();
    if (bd) {
      view = mount($('.skm-bd'), bd, { base: X.base, manual: true, from: step });
      const ta = $('form textarea'); ta.value = typed; $('form').onsubmit = (e) => { e.preventDefault(); const t = ta.value.trim(); if (!t || busy) return ta.focus(); ta.value = ''; say(t, 1); ask(t); };
      ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); } };
      M.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { if (busy) return; say(b.textContent, 1); ask(b.dataset.c); }));
      $('[data-u]').onclick = () => { const p = undo.pop(); if (p) c.bd = p; else delete c.bd; X.save(); say('Đã đưa bảng về như trước lần sửa cuối.'); draw(view.step()); };
      slots(bd).forEach((x, k) => { const b = h('<button class="btn sm ghost"></button>'); b.textContent = x.im ? `Bỏ ảnh: ${x.name}` : `Đổi ảnh: ${x.name}`; b.onclick = async () => { if (busy) return; const nb = copy(c.bd), t = slots(nb)[k]; if (t.im) delete t.im; else { const m = (await X.pick())[0]; if (!m || !alive || q() !== c) return; t.im = { f: m.f, k: 'img' }; } const keep = norm(nb); if (keep.err.length || (t.im && !slots(keep.bd)[k].im)) return C.toast('Ảnh này chưa dùng được, thầy cô chọn ảnh PNG, JPG, GIF hoặc WEBP'); put(keep.bd, view.step()); }; $('.skm-img').appendChild(b); });
      const sh = $('[data-short]'); sh.value = bd.short || ''; sh.onchange = () => { const nb = norm({ ...c.bd, short: sh.value }).bd; put(nb, view.step()); };
      $('[data-ok]').onclick = () => { approve(c, stateOf(c) !== 'on'); X.save(); draw(view.step()); };
      $('[data-del]').onclick = async () => { if (await C.sure('Xoá bảng vẽ?', 'Học sinh sẽ không còn thấy bảng của câu này.', 'Xoá', true)) { delete c.bd; undo = []; log = []; X.save(); draw(); } };
    } else if (!busy) $('[data-mk]').onclick = () => ask('');
    const go = (k) => { if (busy) return C.toast('AI đang làm câu này, thầy cô chờ chút nhé'); i = k; undo = []; log = []; draw(); };
    $('[data-p]').onclick = () => go(i - 1); $('[data-n]').onclick = () => go(i + 1); $('[data-x]').onclick = close;
  }
  d.onkeydown = (e) => { if (e.key === 'Escape' && !/TEXTAREA/.test(e.target.tagName)) { e.stopPropagation(); close(); } };
  draw(); M.focus(); if (X.start && !q().bd) ask('');
}
