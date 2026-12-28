// IT Island – chơi cùng nhau: thẻ người chơi, nắm tay đi theo nhau, nhảy đôi, xoa đầu, nhắn câu soạn sẵn, kết bạn, ném bóng tuyết.
// Mọi lời mời gửi qua social.send (LAN hoặc Internet); người nhận phải bấm Đồng ý. Không có ô gõ chữ tự do.
import { ico } from './ci.js';
import { CHAT } from './social.js';

export const MAX_HOLD = 6; // cả người dẫn
const GAP = 1.72;
// bạn thứ i (1..5) đứng cạnh người dẫn: 1 bên trái, 2 bên phải, 3 ngoài bạn 1… ; f = hướng nhìn của người dẫn
export function slotPos(x, z, f, i) { const s = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * GAP; return [x + Math.cos(f) * s, z - Math.sin(f) * s]; }
// tay nào đang nắm: hold1 = tay phải (−x), hold2 = tay trái (+x), hold3 = cả hai. i = 0 là người dẫn, n = số bạn đi cùng
export function holdPose(i, n) { const inner = i % 2 ? 1 : 2, outer = 3 - inner; const m = i ? inner + (i + 2 <= n ? outer : 0) : (n > 0 ? 2 : 0) + (n > 1 ? 1 : 0); return m ? 'hold' + m : 'idle'; }
// vận tốc ném để bóng rơi trúng (dx, dy, dz) sau t giây
export const throwVel = (dx, dy, dz, t, g = 14) => [dx / t, dy / t + (g * t) / 2, dz / t];

export function createPeople(C) {
  const { THREE, scene, P, social, esc, toast, audio } = C, $ = (s) => document.querySelector(s);
  let lead = null, mates = [], slot = 0, total = 0, stuck = 0, ask = null, pend = null, card = null, sent = {}, inv = 0, busyT = 0, barKey = '';
  const npcOf = (id) => { const m = /^npc(\d+)$/.exec(id || ''); return m && C.npcs() ? C.npcs().get(+m[1]) : null; };
  // gộp bạn thật và nhân vật máy về một dạng
  function who(id) {
    const n = npcOf(id); if (n) return { id, n: n.name, c: n.cls, av: n.av, L: n.av.userData.L, npc: n };
    const o = social.get(id); return o ? { id, n: o.n, c: o.c || C.me().class, av: o.av, L: o.L, st: o.st } : null;
  }
  const all = () => [...social.list().map((o) => o.id), ...(C.npcs() ? C.npcs().list.map((n) => 'npc' + n.i) : [])].map(who).filter(Boolean);
  const dist = (o) => Math.hypot(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z);
  const faceTo = (o) => { P.face = Math.atan2(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z); };
  const close = () => { $('#ovModal').hidden = true; C.refocus(); };

  // ---------- nắm tay ----------
  const holding = () => !!lead || mates.length > 0;
  function reslot() { mates.forEach((id, k) => { if (!npcOf(id)) social.send(id, 'slot', { i: k + 1, n: mates.length }); }); }
  function letGo(id) { const n = npcOf(id); if (n) { n.hold = null; n.y = 0; n.wait = 2; n.av.userData.pose = 'idle'; } else social.send(id, 'bye'); }
  function release(quiet) {
    if (!holding()) return; if (lead) { social.send(lead, 'bye'); P.vel.set(0, 0, 0); } mates.forEach(letGo); lead = null; mates = []; slot = total = off = 0; clearTimeout(inv); for (const k in sent) if (k.endsWith('hold')) delete sent[k]; /* lời mời cũ hết hiệu lực */ if (!quiet) toast('Đã buông tay'); bar();
  }
  function drop(id) { if (id === lead) { lead = null; slot = total = 0; toast('Bạn dẫn đường đã buông tay'); } else if (mates.includes(id)) { mates = mates.filter((x) => x !== id); reslot(); } bar(); }
  function join(id) { // một bạn đồng ý nắm tay em
    if (lead || mates.includes(id) || mates.length >= MAX_HOLD - 1) { if (!mates.includes(id)) letGo(id); return; }
    if (C.riding()) C.toggleRide(false); mates.push(id); reslot(); audio.sfx('heart'); C.markDaily('hi5'); bar();
  }
  function invite(o) {
    if (lead) return toast('Em đang đi theo bạn khác. Buông tay trước rồi hãy mời nhé');
    if (mates.includes(o.id)) return; if (mates.length >= MAX_HOLD - 1) return toast(`Đủ ${MAX_HOLD} bạn rồi`);
    if (o.npc) { if (!['walk'].includes(o.npc.kind) || o.npc.camp !== undefined) return toast(`${o.n} đang bận, thử một bạn đang đi dạo nhé`); return (inv = setTimeout(() => join(o.id), 500)); }
    request(o, 'hold', 'nắm tay');
  }
  function request(o, k, txt) { if (Date.now() - (sent[o.id + k] || 0) < 8000) return toast(`Đang chờ ${o.n} trả lời…`); sent[o.id + k] = Date.now(); social.send(o.id, 'ask', { k }); toast(`Đã rủ ${o.n} ${txt}. Chờ bạn đồng ý nhé`); }

  // ---------- nhảy đôi, xoa đầu, đập tay ----------
  function duo(o) { faceTo(o); const d = dist(o); if (!holding() && d > 0.1 && d < 4) { const a = P.face; P.pos.x = o.av.position.x - Math.sin(a) * 1.75; P.pos.z = o.av.position.z - Math.cos(a) * 1.75; C.collide(P.pos); } C.pose('duo', 6500, 'dance'); if (o.npc) npcDo(o.npc, 'duo', 6.5); }
  function npcDo(n, pose, t) { n.face = Math.atan2(P.pos.x - n.x, P.pos.z - n.z); n.av.userData.pose = pose; n.poseT = t; n.talkT = t; }
  const ACT = {
    hold: invite,
    hi5(o) { faceTo(o); C.pose('highfive', 1600); if (o.npc) npcDo(o.npc, 'highfive', 1.6); else social.send(o.id, 'hi5'); toast(`Em đập tay với ${o.n}!`); C.markDaily('hi5'); },
    duo(o) { if (o.npc) { if (o.npc.kind !== 'walk') return toast(`${o.n} đang bận, thử một bạn đang đi dạo nhé`); duo(o); } else if (mates.includes(o.id) || o.id === lead) { social.send(o.id, 'yes', { k: 'duo' }); duo(o); } else request(o, 'duo', 'nhảy đôi'); },
    pat(o) { faceTo(o); C.pose('headpat', 2200, 'pop'); if (o.npc) { npcDo(o.npc, 'heart', 2.2); C.bubble(o.av, 'Hihi, cảm ơn bạn!'); } else social.send(o.id, 'pat'); },
  };
  // đứng xa thì tự đi lại gần rồi mới làm
  function act(k, id) {
    const o = who(id); if (!o) return toast('Bạn ấy vừa rời đảo'); close(); if (C.arena.active()) return;
    if (dist(o) <= 3 || (k === 'hold' && !o.npc && dist(o) < 12)) return ACT[k](o);
    if (lead) return toast('Em đang nắm tay đi theo bạn khác');
    const a = Math.atan2(P.pos.x - o.av.position.x, P.pos.z - o.av.position.z); if (C.walkTo(o.av.position.x + Math.sin(a) * 1.7, o.av.position.z + Math.cos(a) * 1.7, null) !== false) pend = { k, id, t: 12 };
  }

  // ---------- thanh nắm tay + lời mời ----------
  const el = Object.assign(document.createElement('div'), { className: 'duobar', hidden: true }); el.setAttribute('role', 'toolbar'); el.setAttribute('aria-label', 'Chơi cùng bạn'); document.body.appendChild(el);
  function bar() {
    const L = lead && who(lead), key = ask ? 'a' + ask.id + ask.k : holding() ? 'h' + lead + mates.length : ''; if (key === barKey) return; barKey = key; el.hidden = !key; if (!key) return;
    if (ask) el.innerHTML = `<p><b>${esc(ask.n)}</b> rủ em ${ask.k === 'duo' ? 'nhảy đôi' : 'nắm tay đi chơi'}</p><div><button data-a="yes" class="ok">Đồng ý<kbd>Y</kbd></button><button data-a="no">Để sau<kbd>N</kbd></button></div>`;
    else el.innerHTML = `<p>${L ? `Em đang đi theo <b>${esc(L.n)}</b>` : `Em đang dẫn <b>${mates.length}</b> bạn`}</p><div><button data-a="bye" class="go">Buông tay<kbd>G</kbd></button><button data-a="hi5">${ico('hand', 20)}Đập tay<kbd>1</kbd></button><button data-a="duo">${ico('sound', 20)}Nhảy đôi<kbd>2</kbd></button><button data-a="pat">${ico('smile', 20)}Xoa đầu<kbd>3</kbd></button>${L ? '' : `<button data-a="more">${ico('people', 20)}Mời thêm ${mates.length + 1}/${MAX_HOLD}<kbd>4</kbd></button>`}</div>`;
  }
  function answer(ok) {
    const a = ask; ask = null; bar(); if (!a) return; const o = who(a.id); if (!ok || !o) return social.send(a.id, 'no', { k: a.k });
    if (a.k === 'hold') { release(true); lead = a.id; slot = 1; total = 1; stuck = 0; if (C.riding()) C.toggleRide(false); P.path = null; audio.sfx('heart'); C.markDaily('hi5'); }
    social.send(a.id, 'yes', { k: a.k }); if (a.k === 'duo') { faceTo(o); C.pose('duo', 6500, 'dance'); } bar();
  }
  function barAct(a) {
    if (a === 'yes' || a === 'no') return answer(a === 'yes'); if (a === 'bye') return release(); if (a === 'more') return list();
    const id = lead || mates[0]; if (id && who(id)) ACT[a](who(id));
  }
  el.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { barAct(b.dataset.a); C.refocus(); } };
  // trả về true nếu phím đã được dùng (thanh đang mở thì được ưu tiên hơn phím tắt khác)
  function key(c) {
    if (ask) { if (c === 'KeyY' || c === 'KeyN') { answer(c === 'KeyY'); return true; } return false; }
    if (holding()) { const a = { KeyG: 'bye', Digit1: 'hi5', Digit2: 'duo', Digit3: 'pat', Digit4: lead ? null : 'more' }[c]; if (a) { barAct(a); return true; } }
    if (c === 'KeyX' && C.snowy()) { snow(); return true; } return false;
  }
  function onEvent(ev, o) {
    const n = (o && o.n) || ev.n || 'Một bạn', d = ev.data || {}, id = ev.from; if (!o && ev.type !== 'bye' && ev.type !== 'no') return ['ask', 'yes', 'slot', 'pat', 'msg', 'fr'].includes(ev.type); // người lạ không có trên đảo: bỏ qua
    if (ev.type === 'ask' && o && ['hold', 'duo'].includes(d.k)) { if (ask || C.arena.active()) social.send(id, 'no', { k: d.k }); else { ask = { id, k: d.k, n, t: 15 }; audio.sfx('pop'); bar(); } return true; }
    // chỉ nhận lời đồng ý khi chính em đã mời (trong 25 giây) hoặc đang nắm tay bạn ấy
    if (ev.type === 'yes') { const known = Date.now() - (sent[id + d.k] || 0) < 25000; delete sent[id + d.k]; if (d.k === 'hold') { if (known) join(id); else social.send(id, 'bye'); } else if (d.k === 'duo' && o && (known || mates.includes(id) || id === lead)) duo(who(id)); return true; }
    if (ev.type === 'no') { delete sent[id + d.k]; toast(`${n} hẹn em lúc khác nhé`); return true; }
    if (ev.type === 'slot') { if (id === lead) { slot = Math.max(1, Math.min(MAX_HOLD - 1, d.i | 0)); total = Math.max(slot, Math.min(MAX_HOLD - 1, d.n | 0)); } return true; }
    if (ev.type === 'bye') { drop(id); return true; }
    if (ev.type === 'pat') { toast(`${n} xoa đầu em`); C.pose('heart', 2000); return true; }
    if (ev.type === 'msg') { const t = CHAT[d.i]; if (t) { audio.sfx('pop'); if (o) C.bubble(o.av, t); toast(`${n} nhắn riêng: ${t}`, 5000); } return true; }
    if (ev.type === 'fr' && o) { befriend(who(id), true); return true; }
    return false;
  }

  // ---------- bạn bè (lưu trong hồ sơ của em) ----------
  const friends = () => (Array.isArray(C.me().fr) ? C.me().fr : []);
  const isFr = (o) => friends().some((f) => f.n === o.n && f.c === o.c);
  function befriend(o, incoming) {
    if (isFr(o)) return; C.saveFriend([...friends(), { n: o.n, c: o.c }].slice(-60)); toast(incoming ? `${o.n} đã kết bạn với em` : `Đã kết bạn với ${o.n}`); if (!incoming) social.send(o.id, 'fr');
  }

  // ---------- thẻ người chơi ----------
  function open(id) {
    const o = who(id); if (!o) return; const i = (o.st && Array.isArray(o.st.i) && o.st.i) || null, fr = isFr(o);
    const st = (ic, v, t) => `<div>${ico(ic, 26)}<b>${v}</b><small>${t}</small></div>`, num = (k) => (i && Number.isFinite(+i[k]) ? Math.max(0, Math.round(+i[k])) : '–');
    C.modal(`<header><h2>Thẻ người chơi</h2><button class="pc-x" data-k="x" aria-label="Đóng">×</button></header>
      <div class="pc-top"><div class="pc-3d"><canvas></canvas></div><div class="pc-id"><h3>${esc(o.n)}</h3><p>${esc(o.c || '')}</p><p class="on">${o.npc ? 'Nhân vật máy trên đảo' : 'Đang ở trên đảo'}</p><p class="far">${ico('pin', 18)}cách em ${Math.round(dist(o))} m</p></div></div>
      ${o.npc ? '' : `<div class="pc-st">${st('star', num(0), 'Cấp')}${st('leaf', num(1), 'Lần thu hoạch')}${st('fish', i && i.length > 4 ? num(4) + '/' + C.fishN : '–', 'Loài cá')}${st('calendar', i ? num(3) + ' phút' : '–', 'Đã ở đảo')}</div>`}
      <div class="pc-act"><button data-k="hold" class="main">${ico('people', 24)}Nắm tay</button><button data-k="hi5">${ico('hand', 24)}Đập tay</button><button data-k="duo">${ico('sound', 24)}Nhảy đôi</button><button data-k="pat">${ico('smile', 24)}Xoa đầu</button></div>
      <div class="pc-act two">${o.npc ? `<button data-k="talk">${ico('chat', 22)}Trò chuyện</button>` : `<button data-k="msg">${ico('chat', 22)}Nhắn tin</button><button data-k="fr" ${fr ? 'disabled' : ''}>${ico('person', 22)}${fr ? 'Đã là bạn bè' : 'Kết bạn'}</button>`}</div>
      <div class="pc-msg" hidden>${CHAT.map((t, k) => `<button data-m="${k}">${esc(t)}</button>`).join('')}</div>
      <button class="pc-all" data-k="all">Danh sách bạn trên đảo</button>`, 'pcard');
    const pane = $('#ovModal .pcard'); figure(pane, o.L, { name: o.n, cls: o.c });
    pane.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.k;
      if (b.dataset.m) { social.send(id, 'msg', { i: +b.dataset.m }); toast(`Đã nhắn ${o.n}`); return close(); }
      if (k === 'x') close(); else if (k === 'all') list(); else if (k === 'msg') { const m = pane.querySelector('.pc-msg'); m.hidden = !m.hidden; } else if (k === 'fr') { befriend(o); b.disabled = true; } else if (k === 'talk') { close(); C.npcs().talk(o.npc.i); } else if (ACT[k]) act(k, id);
    };
    pane.querySelector('.pc-x').focus();
  }
  // nhân vật 3D xoay được trong một cửa sổ (thẻ của bạn, hồ sơ của em); cả hai dùng chung một renderer
  function figure(pane, L, who) {
    const fr = pane.querySelector('.pc-3d'); if (fr) fr.dataset.frame = L.frame || 'none'; const r = C.stage(THREE, 'pcard', pane.querySelector('canvas')), cv = r.domElement, s = new THREE.Scene(), cm = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
    r.outputColorSpace = THREE.SRGBColorSpace; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(220, 270, false); cm.aspect = 220 / 270; cm.position.set(0, 1.95, 8.5); cm.lookAt(0, 1.62, 0); cm.updateProjectionMatrix();
    s.add(new THREE.HemisphereLight('#ffffff', '#d9cbbd', 1.9)); const d = new THREE.DirectionalLight('#fff4e0', 2); d.position.set(3, 6, 6); s.add(d);
    const av = C.makeAvatar({ ...L, ride: 'none', aura: 'none' }, who, true); av.userData.pose = 'wave'; s.add(av); if (card) endCard(); card = { r, s, cm, av, rot: 0.25, t: 0, pane };
    let dg = null; cv.onpointerdown = (e) => { dg = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (dg !== null && card) { card.rot += (e.clientX - dg) * 0.012; dg = e.clientX; } }; cv.onpointerup = () => (dg = null);
  }
  function endCard() { card.s.remove(card.av); C.disposeAvatar(card.av); card = null; }

  // ---------- danh sách ----------
  function list(tab = 'here') {
    const on = social.list().map((o) => who(o.id)).filter(Boolean).sort((a, b) => dist(a) - dist(b)), npc = all().filter((o) => o.npc && ['walk', 'foot'].includes(o.npc.kind)).sort((a, b) => dist(a) - dist(b)).slice(0, 8), fr = friends();
    const row = (o) => `<button class="pl-r" data-id="${esc(o.id)}">${C.portrait(o.L, 48)}<span><b>${esc(o.n)}</b><small>${esc(o.c || '')} · cách ${Math.round(dist(o))} m</small></span></button>`;
    const body = tab === 'here' ? `${on.length ? on.map(row).join('') : '<p class="pl-0">Chưa có bạn nào trong lớp lên đảo. Rủ các bạn đăng nhập cùng lúc nhé.</p>'}<h4>Nhân vật máy gần em</h4>${npc.map(row).join('')}`
      : fr.length ? fr.map((f) => { const o = on.find((x) => x.n === f.n && x.c === f.c); return o ? row(o) : `<div class="pl-r off"><i>${esc(f.n.trim().split(/\s+/).pop()[0] || '?')}</i><span><b>${esc(f.n)}</b><small>${esc(f.c || '')} · chưa lên đảo</small></span></div>`; }).join('') : '<p class="pl-0">Bấm vào một bạn trên đảo rồi chọn Kết bạn để thêm vào đây.</p>';
    C.modal(`<header><h2>Bạn trên đảo</h2><button class="pc-x" data-x aria-label="Đóng">×</button></header><div class="pl-tab"><button data-t="here" class="${tab === 'here' ? 'on' : ''}">Trên đảo ${on.length}</button><button data-t="fr" class="${tab === 'fr' ? 'on' : ''}">Bạn bè ${fr.length}</button></div><div class="pl">${body}</div>`, 'pcard plist');
    $('#ovModal .plist').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) list(b.dataset.t); else if (b.dataset.id) open(b.dataset.id); else close(); };
  }
  // người nằm dưới con trỏ (ray), gần camera nhất
  const v = new THREE.Vector3();
  function pick(ray, max = 60) { let best = null, bd = max; for (const o of all()) { if (!o.av.visible) continue; const s = o.av.scale.x; for (const y of [0.7, 1.5, 2.4]) { v.copy(o.av.position); v.y += y * s; const d = v.distanceTo(ray.origin); if (d < bd && ray.distanceSqToPoint(v) < 0.36) { bd = d; best = o; } } } return best; }

  // ---------- bóng tuyết ----------
  const G = 14, balls = [], bits = []; let ballM = null, bitM = null, snowN = 0, lastSnow = null, cool = 0, off = 0, full = false; const M4 = new THREE.Matrix4(), seatV = new THREE.Vector3();
  function pool() { if (ballM) return; const g = new THREE.IcosahedronGeometry(1, 1), m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }); ballM = new THREE.InstancedMesh(g, m, 24); bitM = new THREE.InstancedMesh(g, m, 120); for (const x of [ballM, bitM]) { x.frustumCulled = false; x.count = 0; scene.add(x); } }
  function fly(q, from) { pool(); if (balls.length < 24) balls.push({ p: new THREE.Vector3(q[1], q[2], q[3]), v: new THREE.Vector3(q[4], q[5], q[6]), from, t: 0 }); }
  function snow() {
    if (cool > 0 || lead || C.riding() || C.arena.active()) return; cool = 0.7; let aim = null, bd = 24;
    for (const o of all()) { if (!o.av.visible) continue; const d = dist(o), a = Math.atan2(o.av.position.x - P.pos.x, o.av.position.z - P.pos.z) - P.face; if (d < bd && Math.cos(a) > 0.8) { bd = d; aim = o; } }
    if (aim) faceTo(aim); const d = aim ? bd : 11, t = 0.35 + d * 0.045, x = P.pos.x + Math.sin(P.face) * 0.7, z = P.pos.z + Math.cos(P.face) * 0.7, y = P.y + 2.3, r = (k) => Math.round(k * 100) / 100;
    const tx = aim ? aim.av.position.x - x : Math.sin(P.face) * d, tz = aim ? aim.av.position.z - z : Math.cos(P.face) * d, ty = aim ? aim.av.position.y + 1.6 - y : -y + P.y;
    lastSnow = [++snowN, x, y, z, ...throwVel(tx, ty, tz, t, G)].map(r); C.pose('throw', 450, 'pop'); busyT = 0.45; setTimeout(() => fly(lastSnow, 'me'), 170);
  }
  function burst(p) { for (let k = 0; k < 12 && bits.length < 120; k++) bits.push({ p: p.clone(), v: new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 4, (Math.random() - 0.5) * 5), t: 0 }); audio.sfx('pop', p); }
  function snowTick(dt) {
    if (!ballM) return;
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i]; b.t += dt; b.v.y -= G * dt; b.p.addScaledVector(b.v, dt); let hit = b.t > 4 || (b.v.y < 0 && b.p.y < C.ground(b.p.x, b.p.z) + 0.1);
      if (!hit && b.from !== 'me' && b.t > 0.1 && Math.hypot(b.p.x - P.pos.x, b.p.z - P.pos.z) < 0.8 && b.p.y > P.y && b.p.y < P.y + 3) { hit = true; toast('Trúng một quả bóng tuyết!', 1600); }
      if (!hit) for (const o of all()) { if (o.id === b.from || !o.av.visible) continue; const a = o.av.position; if (Math.hypot(b.p.x - a.x, b.p.z - a.z) < 0.8 && b.p.y > a.y && b.p.y < a.y + 3) { hit = true; if (o.npc && b.from === 'me' && ['walk', 'foot'].includes(o.npc.kind)) { npcDo(o.npc, 'cheer', 1.4); if (Math.random() < 0.5) C.bubble(o.av, 'Haha, trúng rồi!'); } break; } }
      if (hit) { burst(b.p); balls.splice(i, 1); }
    }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.v.y -= 12 * dt; b.p.addScaledVector(b.v, dt); if (b.t > 0.6) bits.splice(i, 1); }
    const put = (m, l, r) => { m.count = l.length; l.forEach((b, k) => m.setMatrixAt(k, M4.makeScale(r(b), r(b), r(b)).setPosition(b.p))); m.instanceMatrix.needsUpdate = true; }; put(ballM, balls, () => 0.17); put(bitM, bits, (b) => 0.075 * (1 - b.t / 0.6));
  }

  // chạy sau bước di chuyển, trước khi cử động nhân vật
  function update(dt, av) {
    if (card) { if ($('#ovModal').hidden || !document.contains(card.pane)) endCard(); else { card.t += dt; if (card.t > 2.6) card.av.userData.pose = 'idle'; card.av.rotation.y = card.rot; C.animate(card.av, dt); card.r.render(card.s, card.cm); } }
    cool -= dt; snowTick(dt); if (busyT > 0) { busyT -= dt; av.userData.throwK = 1 - Math.max(0, busyT) / 0.45; }
    if (ask && (ask.t -= dt) <= 0) { ask = null; bar(); }
    if (pend) { const o = who(pend.id); if ((pend.t -= dt) <= 0 || !o) pend = null; else if (dist(o) < 2.9) { const k = pend.k; pend = null; P.path = null; P.vel.set(0, 0, 0); ACT[k](o); } else if (!P.path) pend = null; }
    if (!holding()) return;
    if (C.arena.active() || (C.busy() && C.spin() < 0)) { release(true); return; }
    const gone = mates.filter((id) => !who(id)); if (gone.length) { mates = mates.filter((id) => who(id)); reslot(); bar(); }
    if (P.emote && P.emote.pose === 'duo') return; // đang nhảy đôi: đứng tại chỗ, quay mặt vào nhau
    if (lead) {
      const o = who(lead); if (!o) { drop(lead); return; }
      if (unsure(o.st && o.st.h !== 2, dt)) { release(true); toast('Mất liên lạc với bạn dẫn đường'); return; }
      const cr = seatOf(o.st); if (cr < 0) full = false; if (cr >= 0) { if (C.spin() < 0 && !full) { C.ride(cr); full = C.spin() < 0; } if (C.spin() >= 0) return; } else if (C.spin() >= 0) C.standUp(); // bạn dẫn lên đu quay thì lên cùng, xuống thì xuống
      const f = o.av.rotation.y, [x, z] = slotPos(o.av.position.x, o.av.position.z, f, slot), dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > 26) { release(true); toast('Bạn dẫn đường đi xa quá nên em buông tay'); return; }
      const s = Math.min(d, Math.min(14, d * 9) * dt); if (d > 0.02) { P.pos.x += (dx / d) * s; P.pos.z += (dz / d) * s; C.collide(P.pos); }
      stuck = d > 3 ? stuck + dt : 0; if (stuck > 2.5) { stuck = 0; P.pos.set(x, P.pos.y, z); } // kẹt sau tường: đưa tới cạnh bạn
      P.face = f; av.position.x = P.pos.x; av.position.z = P.pos.z; av.rotation.y = f; const u = av.userData, m = o.av.userData.mps || 0; u.mps = m; u.speed = Math.min(1.4, m / 7.2);
      if (!P.emote) u.pose = holdPose(slot, total);
    } else if (mates.length) {
      for (const id of [...mates]) { const o = who(id); if (o && !o.npc) { lost[id] = o.st.h === 1 ? 0 : (lost[id] || 0) + dt; if (lost[id] > 8) { delete lost[id]; drop(id); letGo(id); } } }
      if (C.spin() >= 0) { const used = taken(); used.add(C.spin()); for (const id of mates) { const n = npcOf(id); if (!n) continue; const k = C.freeSeat(used, C.spin()); if (k < 0) { n.hold = null; continue; } used.add(k); const s = C.seat(k); s.at(seatV); n.hold = { at: [seatV.x, seatV.z], f: s.face, y: seatV.y - 0.86, mps: 0, pose: 'sit', snap: true }; } return; }
      if (!P.emote && !C.riding()) av.userData.pose = holdPose(0, mates.length); if (C.riding()) { release(true); return; }
      mates.forEach((id, k) => { const n = npcOf(id); if (n) n.hold = { at: slotPos(P.pos.x, P.pos.z, P.face, k + 1), f: P.face, y: P.ground, mps: av.userData.mps, pose: holdPose(k + 1, mates.length) }; });
    }
  }
  // máy em vẽ bạn đang nắm tay em ngay cạnh em, không đợi mạng
  const seatOf = (st) => (st && Number.isInteger(st.cr) && st.cr >= 0 && st.cr < 16 ? st.cr : -1);
  const taken = () => { const s = new Set(); for (const p of social.list()) { const k = seatOf(social.get(p.id).st); if (k >= 0) s.add(k); } return s; };
  const lost = {}; const unsure = (bad, dt) => { off = bad ? off + dt : 0; return off > 8; }; // gói tin rơi mất: quá 8 giây hai bên không khớp thì buông
  const place = (id) => { const o = social.get(id), cr = o ? seatOf(o.st) : -1; if (cr >= 0) { const s = C.seat(cr); s.at(seatV); return [seatV.x, seatV.z, seatV.y - 0.86, s.face]; } if (C.spin() >= 0) return null; const k = mates.indexOf(id); return k < 0 ? null : slotPos(P.pos.x, P.pos.z, P.face, k + 1); };
  return { with: (av) => [lead, ...mates, ask && ask.id].some((id) => { const o = id && who(id); return !!o && o.av === av; }), figure, open, list, update, onEvent, key, pick, place, release, act, snow, fly, led: () => !!lead, taken, state: () => ({ sb: lastSnow || undefined, h: lead ? 1 : mates.length ? 2 : undefined, cr: C.spin() >= 0 ? C.spin() : undefined }), dbg: () => ({ lead, mates, slot, total, ask }) };
}
