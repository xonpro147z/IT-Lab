// Xưởng Scratch: 31 dự án có Byte hướng dẫn, 11 thử thách chấm tự động và chỗ tự do sáng tạo. Mỗi dự án có bản nháp riêng.
import { CHALLENGES, LEVELS, byId } from './challenges.js';
import { DU_AN, CAP, duAn, maSau } from './du-an.js';
import { doc, veKhoi, tenKhoi, nhom, duyet, NHOM } from './khoi.js';
import { biaDuAn } from './bia.js';
import { datVm, dungDuAn, chamBuoc, env, snapshot, restore, sleep } from './may.js';

const $ = (s, r = document) => r.querySelector(s), esc = Duan.esc, inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const PKEY = 'thl.scratch', docJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const prog = docJ(PKEY, { done: {} });
let vm, macDinh = null, cur = null, ban = false, hen = 0, choLuu = null, xemMau = false; // cur: { loai: 'da'|'tt'|'td', khoa, d, i, lv, loi, ok, dang }

// ---------- bản nháp ----------
const gio = (t) => new Date(t).toLocaleTimeString('vi', { hour: '2-digit', minute: '2-digit' });
const setSave = (t, xau) => { $('#save').textContent = t; $('#save').classList.toggle('xau', !!xau); };
async function luu() { // trả về true khi bản nháp chắc chắn đã nằm trên máy
  clearTimeout(hen); if (choLuu) await choLuu; if (!cur || !cur.doi || xemMau) return true; const c = cur; c.doi = false;
  choLuu = (async () => { let ok = false; try { ok = await Duan.Nhap.put(c.khoa, await (await vm.saveProjectSb3()).arrayBuffer()); } catch (e) { console.warn(e); } if (!ok) c.doi = true; if (cur === c) setSave(ok ? 'Đã lưu lúc ' + gio(Date.now()) : 'CHƯA LƯU ĐƯỢC. Hãy vào Tệp, chọn Lưu về máy tính', !ok); return ok; })();
  const ok = await choLuu; choLuu = null; return ok;
}
async function banCu() { return new Promise((ok) => { try { const r = indexedDB.open('thl-scratch', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onerror = () => ok(null); r.onsuccess = () => { const q = r.result.transaction('p').objectStore('p').get('cur'); q.onsuccess = () => ok(q.result ? q.result.buf : null); q.onerror = () => ok(null); }; } catch { ok(null); } }); }
async function nap(data) { ban = true; try { vm.stopAll(); await vm.loadProject(data); await sleep(60); } finally { setTimeout(() => (ban = false), 400); } }

// ---------- trang chọn ----------
function danhSach() {
  const G = Duan.get(), tiep = DU_AN.filter((d) => G[d.id] && !G[d.id].fin).sort((a, b) => G[b.id].at - G[a.id].at)[0] || DU_AN.find((d) => !(G[d.id] || {}).fin) || DU_AN[0], g = G[tiep.id] || {}, xong = DU_AN.filter((d) => (G[d.id] || {}).fin).length;
  $('#list').innerHTML = `<div class="tr"><section class="mo"><a class="to" href="#du-an-${tiep.id}" tabindex="-1" aria-hidden="true">${biaDuAn(tiep)}</a><div><h1>Kéo khối, ghép lệnh, làm trò chơi của riêng em</h1><p>Mỗi dự án có sản phẩm mẫu chạy được và Byte đi cùng từng bước. Em đã xong ${xong} trên ${DU_AN.length} dự án.</p><p class="nu"><a class="btn pri" href="#du-an-${tiep.id}">${g.x ? `Làm tiếp: ${esc(tiep.t)}, bước ${g.x + 1}` : `Bắt đầu: ${esc(tiep.t)}`}</a><a class="btn" href="#tu-do">Tự do sáng tạo</a></p></div></section>
    ${Object.entries(CAP).map(([k, t]) => { const L = DU_AN.filter((d) => d.lv === +k); return `<section class="cap"><header><h2>Cấp ${k}: ${t}</h2><p>${L.filter((d) => (G[d.id] || {}).fin).length}/${L.length} dự án</p></header><ul class="luoi">${L.map((d) => { const p = G[d.id] || {}; return `<li><a href="#du-an-${d.id}">${biaDuAn(d)}<b>${esc(d.t)}</b><small>${p.fin ? '<em class="ok">Đã xong</em>' : p.x ? `Bước ${p.x}/${d.buoc.length}` : esc(d.kn.join(', '))}</small>${p.x && !p.fin ? `<i style="--p:${p.x / d.buoc.length}"></i>` : ''}</a></li>`; }).join('')}</ul></section>`; }).join('')}
    <section class="cap"><header><h2>Thử thách</h2><p>Tự làm rồi để máy chạy thử và chấm. ${CHALLENGES.filter((c) => prog.done[c.id]).length}/${CHALLENGES.length}</p></header><ul class="thu">${CHALLENGES.map((c) => `<li><a href="#${c.id}" class="${prog.done[c.id] ? 'x' : ''}"><b>${esc(c.title)}</b><small>${prog.done[c.id] ? 'Đã đạt' : esc(LEVELS[c.level])}</small></a></li>`).join('')}</ul></section></div>`;
  $('#list').hidden = false; $('#list').scrollTop = 0; $('#crumb').textContent = ''; ['bNew', 'bSide'].forEach((i) => ($('#' + i).hidden = true)); setSave(''); $('#side').hidden = true; $('#mau').hidden = true;
}

// ---------- mở một mục ----------
async function route() {
  const h = decodeURIComponent(location.hash.slice(1)); if (!(await luu()) && !(await Duan.hop('<h2>Bài chưa lưu được</h2><p>Máy này không ghi được bản nháp. Hãy vào Tệp, chọn Lưu về máy tính trước khi rời đi.</p>', [['Ở lại', 'pri'], ['Vẫn rời đi']]))) return cur && history.replaceState(null, '', '#' + cur.khoaUrl);
  const d = h.startsWith('du-an-') ? duAn(h.slice(6)) : null, c = byId(h); if (vm) vm.stopAll(); xemMau = false; $('#mau').hidden = true;
  if (!d && !c && h !== 'tu-do') { cur = null; return danhSach(); }
  cur = d ? { loai: 'da', khoa: 'scratch|' + d.id, d, lv: 0 } : c ? { loai: 'tt', khoa: 'scratch|' + c.id, c } : { loai: 'td', khoa: 'scratch|tu-do' }; cur.khoaUrl = h; $('#list').hidden = true; $('#crumb').textContent = d ? d.t : c ? c.title : 'Tự do sáng tạo'; $('#bNew').hidden = false; $('#bSide').hidden = h === 'tu-do';
  if (!vm) return; const me = cur; $('#boot').classList.remove('gone'); let n = await Duan.Nhap.get(cur.khoa), moi = !n; if (!n && !d) { const b = h === 'tu-do' && (await banCu()); if (b) n = { d: b }; } if (cur !== me) return;
  try { await nap(n ? n.d : d ? await dungDuAn(d, -1) : macDinh); setSave(n && n.at ? 'Mở bản lưu lúc ' + gio(n.at) : ''); }
  catch (e) { console.warn(e); if (n && n.truoc) { await nap(n.truoc.d); setSave('Bản mới nhất bị hỏng, đã mở bản lưu lúc ' + gio(n.truoc.at), true); } else { await nap(d ? await dungDuAn(d, -1) : macDinh); setSave('Bản nháp không đọc được, đã mở lại từ đầu', true); } }
  if (cur !== me) return; $('#boot').classList.add('gone'); if (d) { const g = Duan.get()[d.id] || {}; cur.i = Math.min(g.x || 0, d.buoc.length - 1); chonNv(); } side(h !== 'tu-do'); if (d && moi && !(Duan.get()[d.id] || {}).at) moDau();
}
const nutCo = (i) => document.querySelectorAll('#scratch-root [class*="stage-header_stage-size-toggle-group"] button')[i];
function side(on) { $('#side').hidden = !on; const b = nutCo(on && innerWidth < 1500 ? 0 : 1); if (b) b.click(); dispatchEvent(new Event('resize')); if (on) cur.loai === 'da' ? ve() : veThu(); }
const chonNv = (ten) => { const t = vm.runtime.targets.find((x) => x.isOriginal && !x.isStage && x.sprite.name === (ten || Object.keys(cur.d.buoc[cur.i].m)[0].split('#')[0])); if (t) vm.setEditingTarget(t.id); };

// ---------- dự án có hướng dẫn ----------
async function moDau() { const d = cur.d; if ((await Duan.moDau({ ...d, chuyen: d.chuyen }, `<div class="da-bia">${biaDuAn(d)}</div><p>Bấm Bắt đầu làm. Muốn chơi thử sản phẩm hoàn chỉnh, chọn Xem sản phẩm mẫu trong bảng hướng dẫn.</p>`)) >= 0) Duan.ghi(d.id, { app: 'scratch', ten: d.t, n: d.buoc.length }); }
async function chayMau() { // nạp bản hoàn chỉnh vào chính Scratch này để chơi thử, xong thì trả lại bài của em
  if (!(await luu())) return; const me = cur; xemMau = true; $('#side').hidden = true; $('#mau').hidden = false; const P = new Set(); Object.values(maSau(cur.d, 9)).forEach((m) => duyet(doc(m), (b) => (b.k === 'phim' || b.k === 'khiphim') && P.add({ 'left arrow': 'trái', 'right arrow': 'phải', 'up arrow': 'lên', 'down arrow': 'xuống', space: 'phím trắng' }[b.a[0]] || b.a[0]))); $('#mauT').textContent = P.size ? 'Phím dùng: ' + [...P].join(', ') + '. ' : 'Thử bấm vào các nhân vật. '; me.giu = await (await vm.saveProjectSb3()).arrayBuffer();
  await nap(await dungDuAn(cur.d, cur.d.buoc.length - 1)); if (cur !== me) return; const b = nutCo(1); if (b) b.click(); vm.greenFlag();
}
$('#mauCo').onclick = () => vm.greenFlag(); $('#mauX').onclick = async () => { $('#mau').hidden = true; await nap(cur.giu); xemMau = false; chonNv(); side(true); };
const daXong = (d) => { const x = (Duan.get()[d.id] || {}).x || 0; return d.buoc.map((_, k) => k < x); };
function goiY() { // 3 tầng: lời gợi ý, nhóm khối cần tìm, hình khối ghép sẵn (khối mới có viền)
  const { d, i } = cur, b = d.buoc[i], T = maSau(d, i - 1), nh = new Map(); Object.entries(b.m).forEach(([n, m]) => { const cu = JSON.stringify(T[n] ? doc(T[n]) : ''); duyet(doc(m), (x) => { if (x.k && !cu.includes(JSON.stringify([x.k, x.a]).slice(1, -1).replace(/^("[^"]+"),/, '"k":$1,"a":'))) nh.set(nhom(x.k)[0], nhom(x.k)[1]); }); });
  return [inline(b.g), `Tìm khối trong nhóm ${[...nh].map(([t, c]) => `<span class="nh" style="--k:${c}">${t}</span>`).join(' ')}. Chọn đúng nhân vật ${[...new Set(Object.keys(b.m).map((n) => n.split('#')[0]))].map((n) => `<b>${esc(n)}</b>`).join(' và ')} trước khi ghép.`, `Ghép như hình, khối có viền vàng là khối mới.${Object.entries(b.m).map(([n, m]) => `<p class="nvt">${esc(n.split('#')[0])}</p>${veKhoi(doc(m), T[n] ? doc(T[n]) : [])}`).join('')}`];
}
function ve() {
  const { d, i, lv } = cur, b = d.buoc[i], X = daXong(d), G = goiY(), het = X.every(Boolean), el = $('#side');
  Duan.khung(el, { ten: `Bước ${i + 1}: ${b.t}`, viec: `<p>${inline(b.v)}</p>`, i, xong: X, goi: G.slice(0, lv), loi: cur.loi || '', ok: cur.ok || '', dang: cur.dang, nut: [...(X[i] ? [[het ? 'nop' : 'tiep', het ? 'Hoàn thành dự án' : 'Bước tiếp theo', 'pri']] : [['kiem', cur.cham ? 'Đang chạy thử…' : 'Kiểm tra bước này', 'pri', cur.cham]]), ['goi', lv < G.length ? 'Gợi ý' : 'Đã hết gợi ý', '', lv >= G.length], ['mau', 'Xem sản phẩm mẫu']] });
  el.onclick = async (e) => { const s = e.target.closest('[data-buoc]'), n = e.target.closest('[data-da]'); if (s) return +s.dataset.buoc <= (Duan.get()[d.id]?.x || 0) ? sang(+s.dataset.buoc) : DS.toast('Em làm xong bước trước rồi mình qua bước này nhé.'); if (!n) return; const k = n.dataset.da;
    if (k === 'goi') { cur.lv++; cur.dang = 'giang'; Duan.ghi(d.id, { h: ((Duan.get()[d.id] || {}).h || 0) + 1 }); ve(); if (cur.lv > 1) chiNhom(); const g = el.querySelectorAll('.da-goi'); g[g.length - 1].scrollIntoView({ block: 'nearest' }); } if (k === 'mau') chayMau(); if (k === 'tiep') sang(X.findIndex((x) => !x)); if (k === 'kiem') kiem(); if (k === 'nop') nop(); };
}
function sang(i) { Object.assign(cur, { i, lv: 0, loi: '', ok: '', dang: '' }); chonNv(); ve(); }
// làm sáng nhóm khối cần dùng trong bảng khối của Scratch
function chiNhom(ten) { document.querySelectorAll('.chi').forEach((x) => x.classList.remove('chi')); const T = ten ? [ten] : [...$('#side').querySelectorAll('.nh')].map((x) => x.textContent); document.querySelectorAll('.scratchCategoryMenuItem').forEach((x) => T.includes(x.textContent.trim()) && x.classList.add('chi')); setTimeout(() => document.querySelectorAll('.chi').forEach((x) => x.classList.remove('chi')), 9000); }
async function kiem() {
  if (cur.cham) return; const me = cur, { d, i } = cur; me.cham = true; me.loi = ''; ve(); let r; ban = true; try { r = await chamBuoc(d, i); } catch (e) { r = { ok: false, sai: ['dự án không chạy được: ' + e.message], thieu: [], chuaCo: [] }; } finally { me.cham = false; setTimeout(() => (ban = false), 300); } window.__scratch.last = r; if (cur !== me) return;
  if (r.ok) { const x = Math.max((Duan.get()[d.id] || {}).x || 0, i + 1); Duan.ghi(d.id, { x, s: x, n: d.buoc.length, app: 'scratch', ten: d.t }); me.loi = ''; me.dang = ''; me.ok = r.chay ? 'Đúng rồi! Byte đã chạy thử và thấy kết quả như mong muốn.' : 'Đủ khối rồi! Em bấm lá cờ xem kết quả nhé.'; me.doi = true; luu(); try { THLXP.beep && THLXP.beep('ok'); } catch {} return ve(); }
  me.ok = ''; me.dang = ''; if (r.chuaCo.length) me.loi = `Không thấy nhân vật ${esc(r.chuaCo.join(', '))}. Có thể nhân vật đã bị xóa hoặc đổi tên.`;
  else if (r.thieu.length) { const t = r.thieu[0], mu = t.b === t.mu; me.loi = `Nhân vật <b>${esc(t.nv)}</b> ${mu ? 'chưa có đoạn mã bắt đầu bằng' : `chưa có đủ khối trong đoạn <span class="nh" style="--k:${nhom(t.mu.k)[1]}">${esc(tenKhoi(t.mu))}</span>. Còn thiếu`} <span class="nh" style="--k:${nhom(t.b.k)[1]}">${esc(tenKhoi(t.b))}</span>, ở nhóm ${nhom(t.b.k)[0]}.${r.thieu.length > 1 ? ` Còn ${r.thieu.length - 1} khối nữa.` : ''}`; chonNv(t.nv); }
  else me.loi = `Đủ khối rồi nhưng khi chạy thử thì ${esc(r.sai[0])}. Em xem lại con số, thứ tự khối và khối nào nằm trong khối nào.`;
  ve(); if (r.thieu.length) chiNhom(nhom(r.thieu[0].b.k)[0]);
}
async function nop() { const d = cur.d, moi = Duan.xong(d.id); if (moi) try { THLXP.record('scratch', d.id, 1, 1); } catch {} await luu(); const sau = DU_AN[DU_AN.indexOf(d) + 1], q = await Duan.hop(`<div class="da-mo"><div><h2>Em đã làm xong ${esc(d.t)}!</h2><p>Dự án đã nằm trong Góc của em. Thử biến nó thành của riêng em: đổi nhân vật, thêm âm thanh, thêm luật chơi mới.</p></div><div data-byte="mung"></div></div>`, [['Sửa tiếp cho đẹp hơn'], ['Góc của em'], ...(sau ? [['Dự án tiếp theo', 'pri']] : [])]); if (q === 1) location.href = Duan.kho() + '#cua-em'; if (q === 2) location.hash = 'du-an-' + sau.id; }

// ---------- thử thách ----------
function veThu(items) {
  const c = cur.c, ok = items && items.every((x) => x.ok), el = $('#side'); el.className = 'da-khung'; el.innerHTML = `<div class="tt"><h3>${esc(c.title)}</h3><div class="than">${c.body}</div><details><summary>Gợi ý</summary><p>${esc(c.hint)}</p></details><div class="kq" role="status">${items ? `<p class="${ok ? 'ok' : 'bad'}"><b>${ok ? 'Đạt rồi, giỏi lắm!' : `Đạt ${items.filter((x) => x.ok).length} trên ${items.length} yêu cầu`}</b></p><ul>${items.map((x) => `<li class="${x.ok ? 'ok' : 'bad'}">${esc(x.name)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</li>`).join('')}</ul>` : ''}</div><button class="pri" id="bCheck">Chạy thử và chấm</button></div>`; $('#bCheck').onclick = check;
}
async function check() {
  if (!cur || !cur.c || !vm || cur.cham) return; const me = cur; me.cham = true; $('#bCheck').disabled = true; $('#bCheck').textContent = 'Đang chạy thử…'; const s = snapshot(); let items; ban = true; try { items = await me.c.check(env); } catch (e) { items = [{ name: 'Không chạy được dự án', ok: false, note: e.message }]; } finally { restore(s); me.cham = false; setTimeout(() => (ban = false), 300); }
  if (items.every((x) => x.ok)) { prog.done[me.c.id] = Date.now(); try { localStorage.setItem(PKEY, JSON.stringify(prog)); THLXP.record('scratch', me.c.id, 1, 1); } catch {} } window.__scratch.last = { id: me.c.id, ok: items.every((x) => x.ok), items }; if (cur === me) veThu(items);
}

// ---------- khởi động ----------
$('#bSide').onclick = () => side($('#side').hidden);
$('#bNew').onclick = async () => { if (!cur || (await Duan.hop('<h2>Làm lại từ đầu?</h2><p>Mã hiện tại của mục này sẽ được thay bằng bản khởi đầu. Muốn giữ, hãy vào Tệp, chọn Lưu về máy tính trước.</p>', [['Giữ lại', 'pri'], ['Làm lại']])) !== 1) return; await Duan.Nhap.del(cur.khoa); if (cur.d) { const g = Duan.get()[cur.d.id]; if (g && !g.fin) Duan.ghi(cur.d.id, { x: 0, s: 0 }); } cur.doi = false; await nap(cur.d ? await dungDuAn(cur.d, -1) : macDinh); if (cur.d) sang(0); };
addEventListener('hashchange', route); addEventListener('thl-logo', () => (location.hash = '#/')); document.addEventListener('visibilitychange', () => document.hidden && luu());
// rời trang bằng nút: lưu xong mới đi
document.addEventListener('click', async (e) => { const a = e.target.closest('[data-nav]'); if (!a || !cur || !cur.doi || xemMau) return; e.preventDefault(); e.stopImmediatePropagation(); if ((await luu()) || (await Duan.hop('<h2>Bài chưa lưu được</h2><p>Hãy vào Tệp, chọn Lưu về máy tính trước khi rời đi.</p>', [['Ở lại', 'pri'], ['Vẫn rời đi']])) === 1) { cur.doi = false; a.click(); } }, true);
addEventListener('beforeunload', (e) => { if (cur && cur.doi && !xemMau) { luu(); if (!window.desktop) e.preventDefault(); } });
window.__scratch = { env, check, dungDuAn, chamBuoc, nap, DU_AN, get cur() { return cur; }, get vm() { return vm; } };
if (!location.hash && window.__hash0) history.replaceState(null, '', location.pathname + location.search + window.__hash0);
const laList = () => { const h = location.hash.slice(1); return !h.startsWith('du-an-') && h !== 'tu-do' && !byId(h); }; if (laList()) danhSach();
(async () => {
  vm = window.vm || (await new Promise((ok) => addEventListener('thl-vm', (e) => ok(e.detail), { once: true }))); datVm(vm); for (let i = 0; i < 200 && !vm.runtime.targets.some((t) => !t.isStage); i++) await sleep(100);
  macDinh = await (await vm.saveProjectSb3()).arrayBuffer(); vm.on('PROJECT_CHANGED', () => { if (ban || xemMau || !cur || cur.cham) return; cur.doi = true; setSave('Đang lưu…'); clearTimeout(hen); hen = setTimeout(luu, 900); }); $('#boot').classList.add('gone'); if (!laList()) route();
})();
