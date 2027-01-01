// Điện thoại đảo: Bảng tin (mạng xã hội của các bạn trên đảo), nhiệm vụ, nhà trò chơi, chỗ đang đông vui và các lối tắt.
// Bài đăng chỉ gồm câu có sẵn + hình nền + ảnh nhân vật, không nhập chữ tự do. Bài đi theo trạng thái của em (fp), mỗi máy tự lưu bài đã thấy.
export const CAPTIONS = ['Hôm nay mình học chăm lắm! 📚', 'Vừa qua một bài kiểm tra 🎉', 'Bộ đồ mới của mình nè ✨', 'Ai chơi cờ vua không? ♟️', 'Tìm bạn đánh Bài Màu 🃏', 'Đêm nay chơi Ma Sói nhé 🐺', 'Vườn hoa của mình nở rồi 🌷', 'Mình vừa gọi rồng phun lửa 🐉', 'Câu được cá to lắm! 🎣', 'Hoàng hôn trên biển đẹp ghê 🌇', 'Cảm ơn các bạn đã giúp mình 💖', 'Ai chỉ mình bài này với?', 'Cố lên cả lớp ơi! 💪', 'Mình lên cấp rồi! ⭐', 'Chạy xe quanh đảo mát quá 🚲', 'Chúc cả lớp một ngày vui 🌞'];
const BG = [['#7fd0ff', '#d8f3ff', '☁️'], ['#ffb3cf', '#fff0f6', '💗'], ['#ffd76a', '#fff6d8', '⭐'], ['#8fe0a2', '#e9fbe9', '🍀'], ['#b9a3ff', '#f1ebff', '🎈'], ['#ff9a6b', '#ffe6d6', '🌇']];
const KEY = 'thl.ic3.feed', DAY = 86400000, $ = (s, r = document) => r.querySelector(s);
export const okPost = (p) => Array.isArray(p) && typeof p[0] === 'string' && /^[a-z0-9]{4,14}$/.test(p[0]) && Number.isInteger(p[1]) && !!CAPTIONS[p[1]] && Number.isInteger(p[2]) && !!BG[p[2]] && Number.isFinite(p[3]) && Number.isInteger(p[4]) && p[4] >= 0;
const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'vừa xong' : m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : `${Math.floor(m / 1440)} ngày trước`; };
// bạn đang ở đâu / làm gì, để biết chỗ nào đông vui
const TRONG = { chua: ['chua', 'Chùa Sen'], vuon: ['chua', 'Hậu viên chùa'], quan: ['quan', 'Quán Rùa'], soi: ['soi', 'Làng Ma Sói'], rap: ['rap', 'Rạp phim'], chieu: ['rap', 'Phòng chiếu'] };
export function whereIs(st, zones, games) {
  if (Array.isArray(st.in) && Object.hasOwn(TRONG, st.in[0])) { const [z, n] = TRONG[st.in[0]]; return { z, t: st.tb && games[st.tb.g] ? `Chơi ${games[st.tb.g].name} ở ${n}` : `Đang ở ${n}` }; }
  if (st.tb && games[st.tb.g]) return { z: 'games', t: `Đang chơi ${games[st.tb.g].name}` }; if (st.rm) return { z: 'arena', t: 'Đang trong phòng Đấu trường' };
  let b = null, bd = 20; for (const [id, z] of Object.entries(zones)) { const d = Math.hypot(st.x - z.pos[0], st.z - z.pos[1]); if (d < bd) { bd = d; b = id; } } return b ? { z: b, t: `Đang ở ${zones[b].name}` } : { z: '', t: 'Đang dạo quanh đảo' };
}

export function createPhone(C) {
  const { esc, ico, store, social, toast, portrait, zones, games } = C; let el = null, app = 'home', draft = null, seenT = 0, unread = 0;
  const db = () => { const all = store.get(KEY, {}), k = C.key(), v = all[k] && Array.isArray(all[k].mine) ? all[k] : { mine: [], seen: [], liked: {} }; return v; };
  const save = (v) => { const all = store.get(KEY, {}); all[C.key()] = v; store.set(KEY, all); };
  // trạng thái gửi đi: 3 bài mới nhất trong ngày
  const state = () => { const L = db().mine.filter((p) => Date.now() - p.t < DAY).slice(0, 3); return L.length ? L.map((p) => [p.id, p.c, p.b, p.t, p.l.length]) : undefined; };
  function ingest() { // gom bài của các bạn đang trên đảo
    const v = db(); let ch = false;
    for (const o of social.others()) for (const p of Array.isArray(o.st.fp) ? o.st.fp.slice(0, 3) : []) {
      if (!okPost(p) || p[3] > Date.now() + 3600000) continue; const id = o.id + ':' + p[0], old = v.seen.find((q) => q.id === id);
      if (old) { if (old.l !== p[4]) { old.l = p[4]; ch = true; } } else { v.seen.unshift({ id, n: String(o.n).slice(0, 40), k: String(o.c || '').slice(0, 12), L: o.L, c: p[1], b: p[2], t: p[3], l: p[4] }); ch = true; if (app !== 'feed' || !el) unread++; }
    }
    if (ch) { v.seen = v.seen.sort((a, b) => b.t - a.t).slice(0, 40); save(v); badge(); if (el && app === 'feed' && !draft) render(); }
  }
  const badge = () => { const b = $('#act_phone .n'); if (b) b.textContent = unread ? Math.min(9, unread) : ''; };
  function post() { const v = db(), last = v.mine[0]; if (last && Date.now() - last.t < 60000) return toast('Mỗi phút đăng được một bài thôi nhé'); v.mine.unshift({ id: Date.now().toString(36), ...draft, t: Date.now(), l: [] }); v.mine = v.mine.slice(0, 20); save(v); draft = null; toast('Đã đăng lên Bảng tin'); render(); }
  function onEvent(ev) { if (ev.type !== 'lk') return false; const v = db(), p = ev.data && v.mine.find((q) => q.id === ev.data.p); if (p && p.l.length < 60 && !p.l.includes(ev.from)) { p.l.push(ev.from); save(v); toast(`💖 ${ev.n || 'Một bạn'} thích bài của em`); if (el && app === 'feed' && !draft) render(); } return true; }

  const card = (p, L, name, cls, mine, liked, on) => `<article class="fd"><header>${portrait(L, 40)}<span><b>${esc(name)}</b><small>${esc(cls ? 'Lớp ' + cls + ' · ' : '')}${ago(p.t)}</small></span>${mine ? `<button class="fd-x" data-del="${p.id}" aria-label="Xoá bài này">✕</button>` : ''}</header><div class="fd-i" style="--a:${BG[p.b][0]};--b:${BG[p.b][1]}"><i>${BG[p.b][2]}</i><i>${BG[p.b][2]}</i><i>${BG[p.b][2]}</i>${portrait(L, 150)}</div><p>${esc(CAPTIONS[p.c])}</p><footer>${mine ? `<span>💖 ${p.l.length} lượt thích</span>` : `<button data-like="${esc(p.id)}" class="${liked ? 'on' : ''}" ${liked || !on ? 'disabled' : ''}>💖 ${liked ? 'Đã thích' : 'Thích'} · ${p.l}</button>${on ? '' : '<small>Bạn đã rời đảo</small>'}`}</footer></article>`;
  const quest = (x) => `<div class="pq ${x.done ? 'done' : ''}"><i>${ico(x.ic, 34)}</i><span><b>${esc(x.t)}</b><small>${x.done ? 'Đã xong' : `${x.have}/${x.need}`} · +${x.xp} XP</small><u><s style="width:${(x.have / x.need) * 100}%"></s></u></span>${x.done ? '' : `<button data-q="${x.id}">Đi làm</button>`}</div>`;
  const people = () => social.others().map((o) => ({ o, w: whereIs(o.st, zones, games) }));
  const VIEW = {
    home() {
      const k = C.clock(), app1 = ([k, i, t], n) => `<button data-app="${k}" style="--i:${n}"><i>${ico(i, 54)}</i><span>${t}</span>${k === 'feed' && unread ? `<em aria-label="${unread} bài mới">${Math.min(9, unread)}</em>` : ''}</button>`;
      return `<div class="ph-wall ${k.part}" aria-hidden="true"><img src="../../ui/sky/may1-${k.part}.webp" alt=""><img src="../../ui/sky/dao-${k.part}.webp" alt=""></div><div class="ph-hi"><b>${k.clock}</b><span>${ico(k.icon, 24)}${esc(k.weather)}</span><small>Chào ${esc(C.getMe().name.split(' ').pop())}! ${social.count ? `${social.count} bạn đang trên đảo` : 'Chưa có bạn nào trên đảo'}</small></div>
        <div class="ph-apps">${[['feed', 'chat', 'Bảng tin'], ['quest', 'scroll', 'Nhiệm vụ'], ['games', 'dice', 'Trò chơi'], ['!play', 'ball', 'Chơi cùng bạn'], ['places', 'pin', 'Đi chơi'], ['!closet', 'shirt', 'Tủ đồ'], ['!bag', 'bag', 'Túi đồ'], ['!pet', 'paw', 'Thú cưng'], ['!myhome', 'house', 'Nhà của tôi'], ['!album', 'letter', 'Album'], ['!board', 'trophy', 'Bảng vàng'], ['!study', 'book', 'Ôn luyện'], ['!me', 'medal', 'Hồ sơ'], ['!settings', 'gear', 'Cài đặt']].map(app1).join('')}</div>
        <div class="ph-dock">${[['!friends', 'people', 'Bạn bè'], ['!map', 'map', 'Bản đồ'], ['!camera', 'camera', 'Chụp ảnh']].map((a, i) => app1(a, 12 + i)).join('')}</div>`;
    },
    feed() {
      const v = db(), me = C.getMe(); if (draft) return `<h3>Bài mới</h3><div class="fd-i" style="--a:${BG[draft.b][0]};--b:${BG[draft.b][1]}"><i>${BG[draft.b][2]}</i><i>${BG[draft.b][2]}</i><i>${BG[draft.b][2]}</i>${portrait(C.look(), 150)}</div><div class="fd-bg">${BG.map((b, i) => `<button data-bg="${i}" class="${draft.b === i ? 'on' : ''}" style="--a:${b[0]};--b:${b[1]}" aria-label="Hình nền ${i + 1}">${b[2]}</button>`).join('')}</div><div class="fd-c">${CAPTIONS.map((c, i) => `<button data-cap="${i}" class="${draft.c === i ? 'on' : ''}">${esc(c)}</button>`).join('')}</div><div class="fd-go"><button class="btn ghost sm" data-cancel>Huỷ</button><button class="btn sm" data-post>Đăng bài</button></div>`;
      const L = [...v.mine.map((p) => ({ p, mine: 1 })), ...v.seen.map((p) => ({ p }))].sort((a, b) => b.p.t - a.p.t).slice(0, 30);
      return `<button class="btn fd-new" data-new>Đăng bài mới</button>${L.map(({ p, mine }) => (mine ? card(p, C.look(), me.name + ' (em)', me.class, 1) : card(p, p.L || {}, p.n, p.k, 0, v.liked[p.id], !!social.get(p.id.split(':')[0])))).join('') || '<p class="ph-no">Chưa có bài nào. Em đăng bài đầu tiên nhé!</p>'}`;
    },
    quest() {
      const D = window.THLXP && THLXP.state(), W = window.THLXP && THLXP.week(), G = C.goal(); if (!D) return '<p class="ph-no">Em đăng nhập để nhận nhiệm vụ nhé.</p>';
      const top = THLXP.GOALS.find(([g]) => !G || G.sum < g) || THLXP.GOALS[THLXP.GOALS.length - 1];
      return `<div class="pg"><h3>Cả lớp cùng góp tuần này</h3>${G ? `<b>${G.sum} / ${top[0]} XP</b><u><s style="width:${Math.min(100, (G.sum / top[0]) * 100)}%"></s></u><p>${G.sum >= top[0] ? 'Lớp em đã đạt mốc cao nhất tuần này!' : `Chạm mốc, mỗi bạn có góp XP nhận +${top[1]} XP.`} ${G.n} bạn đã góp.</p>` : '<p>Cần nối máy thầy cô hoặc Internet để xem điểm chung của lớp.</p>'}</div><h3>Trong tuần</h3>${W.quests.map(quest).join('')}<h3>Hôm nay</h3>${D.quests.map(quest).join('')}`;
    },
    games: () => `<button class="btn fd-new" data-app="!play">Chơi cùng bạn</button><button class="btn ghost fd-new" data-app="!hub">Mở Nhà trò chơi</button>${C.rooms().map((r) => `<button class="pl" data-join="${esc(r.id)}" ${r.tb.ph !== 'lb' ? 'disabled' : ''}><i>${ico(games[r.tb.g].ic, 34)}</i><span><b>${games[r.tb.g].name}</b><small>Bàn của ${esc(r.h)} · ${r.tb.P.length} người${r.tb.ph !== 'lb' ? ' · đang chơi' : ''}</small></span>${r.tb.ph === 'lb' ? '<em>Vào chơi</em>' : ''}</button>`).join('') || '<p class="ph-no">Chưa có bàn nào đang chờ. Em mở một bàn rồi rủ các bạn vào nhé.</p>'}`,
    places() { const Q = people(), n = (id) => Q.filter((q) => q.w.z === id).length; return `${Q.length ? `<h3>Các bạn đang ở đâu</h3>${Q.slice(0, 12).map(({ o, w }) => `<div class="pl"><i>${portrait(o.L, 36)}</i><span><b>${esc(o.n)}</b><small>${esc(w.t)}</small></span><button data-near="${esc(o.id)}">Đến chỗ bạn</button></div>`).join('')}` : ''}<h3>Chỗ chơi</h3>${Object.entries(zones).map(([id, z]) => ({ id, z, k: n(id) })).sort((a, b) => b.k - a.k).map(({ id, z, k }) => `<button class="pl" data-zone="${id}"><i>${ico(z.icon, 30)}</i><span><b>${z.name}</b><small>${k ? `${k} bạn đang ở đây` : 'Chưa có ai'}</small></span><em>Đi tới</em></button>`).join('')}`; },
  };
  const TITLE = { feed: 'Bảng tin Đảo', quest: 'Nhiệm vụ', games: 'Trò chơi', places: 'Đi chơi' };
  function render() { if (!el) return; const m = $('.ph-m', el), y = m && el.dataset.app === app ? m.scrollTop : 0, d = new Date(); el.dataset.app = app; if (app === 'feed') { unread = 0; badge(); }
    const move = el.dataset.was !== undefined && el.dataset.was !== app ? (app === 'home' ? 'back' : 'fwd') : ''; el.dataset.was = app;
    el.innerHTML = `<div class="phone ${app === 'home' ? 'is-home' : ''}" role="dialog" aria-modal="true" aria-label="Điện thoại đảo"><div class="ph-t"><b>${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</b><i></i><span>${social.via === 'lan' ? 'Phòng máy' : social.via === 'internet' ? 'Internet' : 'Một mình'}</span></div>${app === 'home' ? '' : `<div class="ph-h"><button data-app="home" aria-label="Về màn hình chính">‹</button><b>${TITLE[app]}</b></div>`}<div class="ph-m ${move}">${VIEW[app]()}</div><button class="ph-x" ${app === 'home' ? 'data-close' : 'data-app="home"'} aria-label="${app === 'home' ? 'Cất điện thoại' : 'Về màn hình chính'}"><u></u>${app === 'home' ? 'Cất điện thoại' : 'Về màn hình chính'}</button></div>`; $('.ph-m', el).scrollTop = y; }
  function open(a = 'home') { if (!C.getMe()) return; app = a; draft = null; if (!el) { el = document.createElement('div'); el.className = 'ov ph-ov'; el.hidden = true; document.body.appendChild(el); el.hidden = false; el.addEventListener('click', click); } if (a === 'quest') C.refreshGoal(render); render(); const f = $('.ph-m button', el); if (f) f.focus(); }
  function close() { if (!el) return; el.hidden = true; el.remove(); el = null; }
  function click(e) {
    if (e.target === el) return close(); const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if ('close' in d) return close(); if (d.app) { if (d.app[0] === '!') { close(); return C.run(d.app.slice(1)); } return open(d.app); }
    if ('new' in d) draft = { c: 0, b: 0 }; else if ('cancel' in d) draft = null; else if ('post' in d) return post(); else if (d.bg) draft.b = +d.bg; else if (d.cap) draft.c = +d.cap;
    else if (d.del) { if (!d.sure) { d.sure = 1; b.textContent = 'Xoá?'; return; } const v = db(); v.mine = v.mine.filter((p) => p.id !== d.del); save(v); }
    else if (d.like) { const [u, id] = d.like.split(':'), v = db(); if (v.liked[d.like] || !social.get(u)) return; social.send(u, 'lk', { p: id }); v.liked[d.like] = 1; const K = Object.keys(v.liked); for (const k of K.slice(0, -80)) delete v.liked[k]; save(v); }
    else if (d.join) { close(); return C.join(d.join); } else if (d.zone) { close(); return C.goTo(d.zone); } else if (d.near) { const o = social.get(d.near); close(); return o ? C.walkTo(o.av.position.x + 1.5, o.av.position.z + 1.5) : toast('Bạn vừa rời đảo'); }
    else if (d.q) { close(); return C.quest(d.q); }
    render();
  }
  return { open, close, badge, state, onEvent, ingest, get isOpen() { return !!el; } };
}
