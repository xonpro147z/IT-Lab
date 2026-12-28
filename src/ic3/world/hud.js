// Giao diện khi đang chơi (2.13): thẻ của em, nhiệm vụ đang theo dõi, ô giờ/bạn/chuông/loa, bản đồ nhỏ, thanh dưới và bảng Thêm.
// Chỉ vẽ và gọi lại: mọi việc thật (đi tới, mở túi, lên xe…) nằm trong C.run do world.js đưa vào.
import { ico } from './ci.js';
const $ = (s, r = document) => r.querySelector(s), has = (s) => document.body.classList.contains(s);
const put = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; }; // nội dung không đổi thì không đụng DOM

// [việc, biểu tượng, tên, phím, mô tả]. Phím 'hk:' chỉ có tác dụng khi em bật Phím tắt nhanh, nên chỉ hiện lúc đó
export const DOCK = [['map', 'map', 'Bản đồ', 'M', 'Xem cả đảo, chọn nơi để đi tới'], ['quest', 'scroll', 'Nhiệm vụ', '', 'Bài thầy cô giao, việc hôm nay, việc trong tuần'], ['bag', 'bag', 'Túi đồ', 'hk:G', 'Nông sản, đồ đang mặc, sổ cá'], ['closet', 'shirt', 'Tủ đồ', 'hk:T', 'Thay đồ em đã có'], ['phone', 'phone', 'Điện thoại', '', 'Bảng tin và các ứng dụng'], ['people', 'people', 'Bạn bè', '', 'Các bạn đang ở trên đảo'], ['emote', 'smile', 'Biểu cảm', 'hk:1-6', 'Vẫy tay, nhảy, vỗ tay…'], ['ride', 'bike', 'Lên xe', 'Giữ V', 'Lên hoặc xuống xe'], ['more', 'menu', 'Thêm', '', 'Các chức năng khác']];
// điện thoại dựng đứng chỉ đủ chỗ cho năm nút ở thanh dưới: các nút còn lại và Cài đặt, Âm thanh chuyển vào bảng Thêm (lớp tall, ẩn ở màn rộng)
const TALL = [['closet', 'shirt', 'Tủ đồ', ''], ['people', 'people', 'Bạn bè', ''], ['emote', 'smile', 'Biểu cảm', ''], ['sound', 'sound', 'Tắt, bật tiếng', ''], ['settings', 'gear', 'Cài đặt', '']];
const upright = () => matchMedia('(max-width: 640px) and (orientation: portrait)').matches;
export const MORE = [['Đi tới', [['study', 'book', 'Ôn luyện', 'hk:O'], ['arena', 'swords', 'Đấu trường', 'hk:B'], ['board', 'trophy', 'Bảng vàng', 'hk:L'], ['farm', 'leaf', 'Nông trại', 'hk:N'], ['house', 'house', 'Nhà của em', ''], ['garage', 'car', 'Trạm xe', ''], ['shop', 'shop', 'Cửa hàng', '']]], ['Cùng bạn', [['chat', 'chat', 'Nói', 'hk:C'], ['hi5', 'hand', 'Đập tay', 'hk:F'], ['pet', 'paw', 'Thú cưng', ''], ['snow', 'snow', 'Ném tuyết', 'X'], ['snap', 'camera', 'Chụp ảnh', '']]], ['Khác', [['view', 'eye', 'Góc nhìn', 'P'], ['fw', 'spark', 'Pháo hoa', ''], ['help', 'help', 'Cách chơi', 'hk:H'], ['hide', 'star', 'Ẩn giao diện', ''], ['home', 'gate', 'Về trang chủ', '']]]];
export const keyOf = (k, hot) => (!k ? '' : k.startsWith('hk:') ? (hot ? k.slice(3) : '') : k);
// nhiệm vụ hiện trên màn hình: cái em ghim nếu còn dở, không thì cái gần xong nhất
export const trackOf = (list, id) => list.find((q) => q.id === id && !q.done) || list.filter((q) => !q.done).sort((a, b) => b.have / b.need - a.have / a.need)[0] || null;

export function createHud(C) {
  const { esc, portrait } = C, dock = $('#hudDock'), more = $('#hudMore'), hot = () => C.prefs().hotkeys; let lastLv = 0, lastXp = -1, news = [], seen = 0, told = '';
  const btn = ([id, ic, name, key, tip], cls = '') => { const k = keyOf(key, hot()); return `<button data-run="${id}" ${cls.includes('tall') ? '' : `id="act_${id}"`} class="${cls}" ${cls ? 'role="menuitem"' : ''} data-tip="${esc(tip || name)}" ${k ? `data-key="${k}"` : ''}><i>${ico(ic, cls ? 34 : 42)}</i><span>${name}</span>${k ? `<kbd>${k}</kbd>` : ''}<b class="n"></b></button>`; };

  // ---------- thẻ của em: vành mai rùa sáng dần theo XP ----------
  function me(p, L, look) {
    const el = $('#hudMe'), short = p.name.trim().split(/\s+/).slice(-2).join(' ');
    put(el, `<span class="g-ring"><i></i><span class="av">${portrait(look, 60)}</span><b>${L.lv}</b></span><span class="tx"><strong>${esc(short)}</strong><small>${esc(L.title)}</small><small class="xp">${L.max ? 'Cấp cao nhất' : `${L.cur}/${L.need} XP`}</small></span>`);
    el.style.setProperty('--p', L.max ? 1 : L.cur / L.need); el.dataset.tip = `${p.name}, lớp ${p.class}`; el.setAttribute('aria-label', `Hồ sơ của ${p.name}, cấp ${L.lv}, ${L.cur} trên ${L.need} XP`);
    if (lastXp >= 0 && p.xp > lastXp) { el.classList.remove('up'); void el.offsetWidth; el.classList.add('up'); }
    if (lastLv && L.lv > lastLv) C.cheer(`Lên cấp ${L.lv}!`, `Danh hiệu mới: ${L.title}`, 'trophy'); lastLv = L.lv; lastXp = p.xp;
  }
  // ---------- nhiệm vụ đang theo dõi ----------
  function quest(st, week, ready) {
    const el = $('#hudQuest'), P = C.prefs(), all = st ? [...st.quests, ...week] : [], q = trackOf(all, P.track), min = P.questMin ?? upright(), nd = st ? st.quests.filter((x) => x.done).length : 0;
    el.classList.toggle('min', !!min);
    put(el, `<header><button data-q="open"><b>${st ? `Hôm nay ${nd}/${st.quests.length}` : 'Nhiệm vụ'}</b>${ready ? `<em data-tip="Có thưởng chờ em nhận">${ready} thưởng</em>` : ''}</button><button data-q="min" aria-expanded="${!min}" aria-label="${min ? 'Mở' : 'Thu gọn'} nhiệm vụ"><span></span></button></header>${q ? `<div class="bd"><strong>${esc(q.t)}</strong><div class="g-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${q.need}" aria-valuenow="${q.have}"><i style="width:${(q.have / q.need) * 100}%"></i></div><p><span>${q.have}/${q.need}, +${q.xp} XP</span><button class="btn sm" data-q="go" data-id="${esc(q.id)}">${q.go === 'island' || q.go === 'ic3' ? 'Dẫn em tới' : 'Mở phòng'}</button></p></div>` : `<div class="bd"><strong>${st ? 'Em đã xong hết việc hôm nay!' : 'Đăng nhập để nhận nhiệm vụ'}</strong></div>`}`);
  }
  $('#hudQuest').onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; const k = b.dataset.q; if (k === 'min') { C.setPref('questMin', !$('#hudQuest').classList.contains('min')); C.redraw(); } else if (k === 'go') C.goQuest(b.dataset.id); else C.run.quest(); };

  // ---------- hàng ô phía trên ----------
  function sky(l, night) { const w = l.weather.toLowerCase(), i = /mưa|giông/.test(w) ? 'rain' : /tuyết/.test(w) ? 'snow' : /mây|âm u|sương/.test(w) ? 'cloud' : night ? 'moon' : 'sun', el = $('#hudSky'); if (put(el, `${ico(i, 28)}<b>${l.clock}</b><span>${esc(l.weather)}</span>`)) el.dataset.tip = `${l.phase}, ${w}. Bấm để đổi giờ và thời tiết`; }
  function net(s) { const el = $('#hudNet'); put(el, `<i class="dot ${s.on ? 'on' : s.lost ? 'lost' : ''}"></i>${ico('people', 28)}<b>${s.n}</b><span>${s.lost ? 'Mất mạng' : 'bạn trên đảo'}</span>`); el.dataset.tip = s.text; el.setAttribute('aria-label', `${s.n} bạn trên đảo. ${s.text}`); }
  function sound(on) { const el = $('#bSound'); put(el, ico(on ? 'sound' : 'mute', 28)); el.dataset.tip = on ? 'Tắt tiếng' : 'Bật tiếng'; el.setAttribute('aria-label', el.dataset.tip); el.setAttribute('aria-pressed', !on); }
  $('#bSet').innerHTML = ico('gear', 28); $('#bSet').setAttribute('aria-label', 'Cài đặt'); $('#bSet').onclick = () => C.run.settings(); $('#hudSky').onclick = () => C.run.settings('sky'); $('#hudNet').onclick = () => C.run.people(); $('#bSound').onclick = () => C.run.sound(); $('#hudMe').onclick = () => C.run.me();

  // ---------- chuông: lời nhắn thầy cô luôn đứng trước, thông báo trò chơi xếp sau ----------
  const log = []; const bell = () => { const n = news.length + log.filter((x) => x.t > seen).length; put($('#bBell'), `${ico('bell', 28)}<b class="n">${n ? Math.min(9, n) : ''}</b>`); $('#bBell').setAttribute('aria-label', `Thông báo${n ? `, ${n} mới` : ''}`); };
  const ago = (t) => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? 'vừa xong' : m < 60 ? `${m} phút trước` : `${Math.floor(m / 60)} giờ trước`; };
  function openBell() {
    seen = Date.now(); bell();
    C.modal(`<header class="g-h"><h2>Thông báo</h2><button class="pc-x" data-x aria-label="Đóng">×</button></header><div class="g-scroll">${news.length ? `<h3>Từ thầy cô</h3>${news.map((n) => `<article class="g-note top">${ico('teacher', 40)}<div><b>${esc(n.title)}</b><p>${esc(n.notice)}</p><small>${esc(n.byName || 'Thầy cô')}</small></div></article>`).join('')}` : ''}<h3>Trên đảo</h3>${log.length ? log.slice().reverse().map((x) => `<article class="g-note">${ico(x.i, 30)}<div><b>${esc(x.m)}</b><small>${ago(x.t)}</small></div></article>`).join('') : '<p class="g-empty">Chưa có gì mới. Em đi chơi một vòng nhé.</p>'}</div>`, 'dlg wide g-left');
  }
  $('#bBell').onclick = openBell;
  // lời nhắn mới của thầy cô: dải riêng ở trên cùng, đứng yên tới khi em bấm Đã đọc
  function notices(list) {
    const hid = C.store.get('thl.notice.hide', {}); news = list.filter((n) => !hid[n.id + ':' + (n.updated || 0)]); bell(); const n = news[0], el = $('#hudNews'), id = n && n.id + ':' + n.updated; if (n && C.busy() && id !== told) toast(`🔔 ${n.byName || 'Thầy cô'} nhắn cả lớp: ${n.title}`, 7000); if (n) told = id; el.hidden = !n || has('hud-off'); if (!n) return;
    put(el, `${ico('teacher', 40)}<div><small>${esc(n.byName || 'Thầy cô')} nhắn cả lớp</small><b>${esc(n.title)}</b><p>${esc(n.notice)}</p></div><button class="btn sm">Đã đọc</button>`); document.body.style.setProperty('--news', el.offsetHeight + 'px');
    $('button', el).onclick = () => { const h = C.store.get('thl.notice.hide', {}); h[n.id + ':' + (n.updated || 0)] = 1; C.store.set('thl.notice.hide', h); el._h = ''; notices(list); C.refocus(); };
  }

  // ---------- thông báo nhanh: tối đa 3 dòng, có biểu tượng ----------
  function toast(msg, ms = 2600) {
    const m = /^\s*((?:\p{Extended_Pictographic}|\p{Emoji_Component}|\u200d|\ufe0f)+)\s*/u.exec(msg), e = m && !/^\d/.test(m[1]) ? m[1] : '', s = e ? ico(e, 30) : '', t = e ? msg.slice(m[0].length) : msg, box = $('#toast');
    const d = document.createElement('div'); d.innerHTML = s || ''; d.append(Object.assign(document.createElement('span'), { textContent: t })); box.appendChild(d); while (box.childElementCount > 3) box.firstElementChild.remove(); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 160); }, ms);
    log.push({ m: t, t: Date.now(), i: s.startsWith('<svg') ? e : 'bell' }); if (log.length > 20) log.shift(); bell();
  }

  // ---------- thanh dưới + bảng Thêm ----------
  function acts(s) { // s: { riding, view, viewName, snow, fw }
    const D = DOCK.map((d) => (d[0] === 'ride' && s.riding ? ['ride', 'bike', 'Xuống xe', d[3], d[4]] : d));
    if (put(dock, D.map((d) => btn(d)).join(''))) { $('#act_more').setAttribute('aria-haspopup', 'menu'); $('#act_more').setAttribute('aria-expanded', 'false'); } $('#act_ride').classList.toggle('on', s.riding);
    put(more, `<section class="tall"><h3>Của em</h3><div>${TALL.map((d) => btn(d, 'm tall')).join('')}</div></section>` + MORE.map(([t, L]) => `<section><h3>${t}</h3><div>${L.filter(([id]) => (id !== 'snow' || s.snow) && (id !== 'fw' || s.fw)).map((d) => btn(d[0] === 'view' ? ['view', 'eye', `Góc nhìn: ${s.viewName}`, 'P'] : d, 'm')).join('')}</div></section>`).join(''));
  }
  const openMore = (v) => { more.hidden = !v; const b = $('#act_more'); if (b) b.setAttribute('aria-expanded', v); if (v) { $('#pop').hidden = true; if (b && b.matches(':focus-visible')) $('button', more).focus(); } };
  dock.onclick = more.onclick = (e) => { const b = e.target.closest('[data-run]'); if (!b) return; const k = b.dataset.run; if (k === 'more') return openMore(more.hidden); const kb = b.matches(':focus-visible'); openMore(false); if (k === 'hide') mode('off'); else C.run[k](); if (!kb && !C.busy()) C.refocus(); };
  addEventListener('pointerdown', (e) => { if (!more.hidden && !e.target.closest('#hudMore,#act_more')) openMore(false); });
  const count = (id, n) => { const b = $(`#act_${id} .n`); if (b) b.textContent = n ? Math.min(99, n) : ''; };

  // ---------- đầy đủ / gọn / ẩn hẳn (để chụp màn hình) ----------
  function mode(m) { const off = m === 'off'; if (!off && (C.prefs().hud || 'full') !== m) C.setPref('hud', m); document.body.classList.toggle('hud-off', off); document.body.classList.toggle('hud-min', (off ? C.prefs().hud : m) === 'min'); $('#hudShow').hidden = !off; if (off) toast('Bấm Esc hoặc nút ở góc để hiện lại giao diện', 3000); }
  $('#hudShow').onclick = () => { mode(C.prefs().hud || 'full'); C.refocus(); };
  const show = (on) => { for (const s of ['#hudMe', '#hudQuest', '#hudTop', '#hudMap', '#hudDock']) $(s).hidden = !on; if (!on) { more.hidden = true; $('#hudNews').hidden = true; } else if (news.length) $('#hudNews').hidden = false; };
  bell();
  return { me, quest, sky, net, sound, toast, notices, acts, count, mode, show, openBell, esc: () => { if (has('hud-off')) { mode(C.prefs().hud || 'full'); return true; } if (!more.hidden) { openMore(false); return true; } return false; } };
}
