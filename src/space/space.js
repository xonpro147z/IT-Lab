// Phòng Lập trình: trang chính, danh sách thử thách, điều hướng. Khung viết mã ở ide.js.
import { TRACKS, LEVELS, CHALLENGES, byId } from './challenges.js';
import { appIcon } from '../ui/appicons.js';
import { $, esc, prog } from './chung.js';
import { moBai, dongBai, may, cur } from './ide.js';

const app = $('#app'), ic = (n, s = 18) => DS.icon(n, s), KHO = { python: () => import('../duan/kho-py.js').then((m) => m.PY), cpp: () => import('../duan/kho-cpp.js').then((m) => m.CPP), web: () => import('../duan/kho-web.js').then((m) => m.WEB) };
const FACTS = ['Python được đặt tên theo một chương trình hài của Anh, không phải theo con trăn.', 'Năm 1947, người ta tìm thấy một con bướm đêm kẹt trong máy tính Mark II và dán nó vào sổ, ghi là "bug".', 'Trang web đầu tiên trên thế giới ra đời năm 1991 và đến nay vẫn còn xem được.', 'C++ được dùng để viết nhiều trò chơi lớn và cả trình duyệt web em đang dùng.', 'Ada Lovelace viết thuật toán cho máy tính từ năm 1843, khi chưa có máy tính điện.', 'Lập trình viên giỏi không nhớ hết mọi lệnh. Họ biết cách tìm và thử lại khi sai.', 'Chú rùa turtle trong Python bắt nguồn từ ngôn ngữ Logo dạy trẻ em lập trình từ năm 1967.'];
const LVC = { 1: 'de', 2: 'vua', 3: 'kho' }, lvTag = (l) => `<span class="lvchip ${LVC[l]}">${LEVELS[l]}</span>`, cua = (t) => CHALLENGES.filter((c) => c.track === t);
function nav(o) { const p = prog(); return `<nav class="nav" aria-label="Phòng Lập trình"><a href="#/" class="${o === 'home' ? 'on' : ''}">${ic('home')}<span>Bắt đầu</span></a><a href="../duan/duan.html#python">${ic('rocket')}<span>Dự án</span><small>34</small></a><a href="../robot/robot.html">${ic('map')}<span>Robot phiêu lưu</span><small>20 màn</small></a><h2>Thử thách</h2>${TRACKS.map((t) => `<a href="#/t/${t.id}" class="${o === t.id ? 'on' : ''}">${appIcon(t.id, 20)}<span>${t.name}</span><small>${cua(t.id).filter((c) => p.done[c.id]).length}/${cua(t.id).length}</small></a>`).join('')}<h2>Sân chơi</h2>${TRACKS.map((t) => `<a href="#/play/${t.id}">${appIcon(t.id, 20)}<span>${t.name}</span></a>`).join('')}</nav>`; }
function home() {
  $('#crumb').innerHTML = $('#actions').innerHTML = ''; const p = prog(), D = Duan.get(), dang = Object.entries(D).filter(([, v]) => ['python', 'cpp', 'web'].includes(v.app) && !v.fin).sort((a, b) => b[1].at - a[1].at)[0], next = CHALLENGES.find((c) => !p.done[c.id] && p.tries[c.id]) || CHALLENGES.find((c) => !p.done[c.id]), ngay = Math.floor(Date.now() / 864e5), con = CHALLENGES.filter((c) => !p.done[c.id]), daily = (con.length ? con : CHALLENGES)[ngay % (con.length || CHALLENGES.length)], chay = CHALLENGES.filter((c) => p.done[c.id]).length;
  app.innerHTML = `<div class="docs">${nav('home')}<main class="page">
    <section class="hero"><div><h1>Viết mã, bấm chạy, thấy ngay kết quả</h1><p>Năm ngôn ngữ, chạy trên máy của em, không cần mạng.</p><div class="hcta">${dang ? `<a class="btn pri big" href="#/d/${dang[0]}">Làm tiếp: ${esc(dang[1].ten)}</a>` : next ? `<a class="btn pri big" href="#/c/${next.id}">${p.tries[next.id] ? 'Làm tiếp' : 'Bắt đầu'}: ${esc(next.title)}</a>` : ''}<a class="btn big" href="#/play/python">Mở sân chơi</a></div></div>
      <div class="mhinh" id="mhinh"><div class="thanh"><i></i><i></i><i></i><span>main.py</span></div><pre id="mhMa"></pre><p id="mhKe"></p></div></section>
    <section class="hai"><a class="oduan" href="../duan/duan.html#python"><img src="../ui/sky/khu-duan.webp" alt=""><div><h2>Làm một sản phẩm thật</h2><p>34 dự án có Byte hướng dẫn từng bước: máy tính bỏ túi, trò đoán số, website bán trà sữa…</p><span class="btn">Chọn dự án</span></div></a><a class="orobot" href="../robot/robot.html"><img src="../ui/sky/khu-lab.webp" alt=""><div><h2>Robot phiêu lưu</h2><p>Viết lệnh để robot nhặt pin, mở cửa, sửa máy. 20 màn, từ dễ tới khó.</p><span class="btn">Vào chơi</span></div></a></section>
    <h2>Thử thách theo ngôn ngữ</h2><p class="nho">Em đã xong ${chay}/${CHALLENGES.length} thử thách.</p>
    <div class="ngon">${TRACKS.map((t) => { const L = cua(t.id), d = L.filter((c) => p.done[c.id]).length; return `<a href="#/t/${t.id}">${appIcon(t.id, 46)}<div><b>${t.name}</b><span>${esc(t.desc)}</span></div><div class="tdo"><i style="width:${(d / L.length) * 100}%"></i></div><small>${d}/${L.length}</small></a>`; }).join('')}</div>
    <section class="hai cuoi"><a class="nay" href="#/c/${daily.id}">${appIcon(daily.track, 44)}<div><small>Thử thách hôm nay</small><b>${esc(daily.title)}</b>${lvTag(daily.level)}</div></a><div class="biet"><b>Em có biết?</b><p>${esc(FACTS[ngay % FACTS.length])}</p></div></section></main></div>`; dienMa();
}
// màn hình nhỏ ở đầu trang: diễn lại đúng thứ tự chạy của đoạn mã (mỗi dòng: [dòng, biến, chữ đã in])
let tm = 0;
function dienMa() {
  clearInterval(tm); const MA = ['tong = 0', 'for i in range(1, 4):', '    tong = tong + i', '    print(i, tong)'], S = [[1, 'tong = 0', ''], [2, 'i = 1', ''], [3, 'tong = 1', ''], [4, 'in ra 1 1', '1 1'], [2, 'i = 2', '1 1'], [3, 'tong = 3', '1 1'], [4, 'in ra 2 3', '1 1\n2 3'], [2, 'i = 3', '1 1\n2 3'], [3, 'tong = 6', '1 1\n2 3'], [4, 'in ra 3 6', '1 1\n2 3\n3 6']]; let k = document.documentElement.classList.contains('ds-lite') || matchMedia('(prefers-reduced-motion: reduce)').matches ? S.length - 1 : 0;
  const ve = () => { const a = $('#mhMa'); if (!a) return clearInterval(tm); const [d, v, o] = S[k]; a.innerHTML = MA.map((l, i) => `<span class="${i + 1 === d ? 'on' : ''}"><i>${i + 1}</i>${esc(l)}</span>`).join('') + `<samp>${esc(o)}</samp>`; $('#mhKe').textContent = `Dòng ${d}: ${v}`; }; ve(); if (k) return; tm = setInterval(() => { k = (k + 1) % S.length; ve(); }, 1300);
}
function trackPage(id) {
  const t = TRACKS.find((x) => x.id === id); if (!t) return home(); $('#crumb').innerHTML = `<b>${t.name}</b>`; $('#actions').innerHTML = ''; const L = cua(id), p = prog();
  app.innerHTML = `<div class="docs">${nav(id)}<main class="page"><header class="dau">${appIcon(id, 64)}<div><h1>${t.name}</h1><p>${esc(t.desc)}</p></div><a class="btn" href="#/play/${id}">Mở sân chơi</a>${KHO[id] ? `<a class="btn pri" href="../duan/duan.html#${id}">Dự án ${t.name}</a>` : ''}</header>${[1, 2, 3].map((l) => { const x = L.filter((c) => c.level === l); return x.length ? `<h2>${LEVELS[l]} <small>${x.filter((c) => p.done[c.id]).length}/${x.length}</small></h2><ol class="ds">${x.map((c) => `<li><a href="#/c/${c.id}" class="${p.done[c.id] ? 'x' : ''}"><span class="tr">${p.done[c.id] ? ic('check', 16) : L.indexOf(c) + 1}</span><b>${esc(c.title)}</b>${c.turtle ? '<small>vẽ hình</small>' : ''}<small>${p.done[c.id] ? 'Đã xong' : p.tries[c.id] ? `Đã thử ${p.tries[c.id]} lần` : ''}</small></a></li>`).join('')}</ol>` : ''; }).join('')}</main></div>`;
}
async function route() {
  dongBai(); clearInterval(tm); const h = decodeURIComponent(location.hash.slice(1) || '/'), [, k, a] = h.split('/'); window.scrollTo(0, 0); document.body.classList.toggle('wsmode', ['c', 'play', 'd'].includes(k));
  if (k === 'c' && byId(a)) return moBai({ c: byId(a), track: byId(a).track }); if (k === 'play' && TRACKS.some((t) => t.id === a)) return moBai({ track: a });
  if (k === 'd') { const t = { py: 'python', cp: 'cpp', we: 'web' }[a.slice(0, 2)], pj = t && (await KHO[t]()).find((x) => x.id === a); if (decodeURIComponent(location.hash.slice(1)) !== h) return; if (pj) return moBai({ pj, track: t }); document.body.classList.remove('wsmode'); }
  if (k === 't') return trackPage(a); home();
}
addEventListener('hashchange', route); route();
window.__space = { CHALLENGES, may, get cur() { return cur; } };
