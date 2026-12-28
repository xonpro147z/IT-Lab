// Sân Rung chuông vàng (2.20): sân khấu có màn LED và chuông, 48 bục có số, hai khán đài, sân cứu trợ, bục vinh danh. Dùng chung cho máy em và màn chiếu.
// Chỉ vẽ theo trạng thái từ máy thầy cô: ai còn trên sàn, ai được cứu trợ, ai rung chuông đều do quiz/bell.js quyết định.
import { createShow, createCrowd, createLed, many, geoOf, tintMat, drawTex, THREE, calm } from './showkit.js';

const Z0 = -15, C = { free: '#fff6e0', on: '#fff6e0', done: '#2fb3a3', fell: '#e2604a', out: '#6d8a90', me: '#ffc53d', back: '#ffc53d' }, COLS = 12, SX = 1.55, SZ = 1.95, PH = 0.54;
// 48 chỗ cố định (lớp trên 48 em: 80 chỗ), xếp từ giữa hàng đầu ra: lớp ít vẫn đứng gần nhau
const grid = (n) => { const big = n > 48, c = big ? 16 : COLS, r = big ? 5 : 4, sx = big ? 1.22 : SX, L = []; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) L.push({ x: (i - (c - 1) / 2) * sx, z: 3.6 - j * (big ? 1.7 : SZ), k: 1 + j * 0.62, w: Math.abs(i - (c - 1) / 2) + j * 2.6 }); return L.sort((a, b) => a.w - b.w || a.x - b.x); };
// 96 ghế: hai bên, mỗi bên 2 nhịp × 3 bậc × 8 ghế, bậc thấp gần sàn trước
const SEATS = (() => { const L = []; for (let t = 0; t < 3; t++) for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const a = s * 1.32, u = (i - 7.5) * 0.75, d = -1.35 * t - 0.15; L.push({ x: s * 13.2 - Math.sin(a) * -d * 0 + Math.cos(a) * u * 0 + s * (1.35 * t + 0.15), y: 0.52 + 1.1 * t, z: 1.2 + u, f: -s * 1.35, w: t * 3 + Math.abs(u) * 0.4 }); } return L.sort((a, b) => a.w - b.w); })();
const RES = [-10.2, 0.2, 7.8], GATE = [[13, 0, 12.5], [-13, 0, 12.5]];

export function createBell3D(host, { view = 'stage', tier } = {}) {
  let G = grid(1), pods, nums, crowd, led, bell, clap, seats = [], me = null, st = '', ph = 'lobby', D = {}, ok = false, swing = 0, sw = 0, key = '', order = [], podKey = '', introT = 0, winT = -1, rung = false, onRing = null, resGlow = 0; const col = new THREE.Color(), O = new THREE.Object3D();
  const S = createShow(host, { cls: 'bell3d', light: 'day', tier, eye: [0, 10, 25], at: [0, 3.2, -5] }, build);
  function build() {
    const { sc } = S; S.add([['isle']]); S.add([['stageset', null, 0, 0, Z0], ['gantry', null, 0, 0.9, Z0 + 3.4, 0, 0.92], ['winpod', null, 5.9, 0.9, Z0 + 3.4, -0.3], ['drum', null, -5.4, 0.9, Z0 + 3.6, 0.3], ['drum', null, -7.0, 0.9, Z0 + 2.7, 0.3, 0.85], ['rescue', null, RES[0], 0, RES[2], 0.5]]);
    S.add([1, -1].flatMap((s) => [-1.8, 4.2].map((z) => ['tiers', null, s * 13.2, 0, z, -s * Math.PI / 2])));
    S.add([['shell', null, 2, -3.5, -78, 0.5, 2.1], ['beacon', null, 44, -2, -58, 0, 1.6], ...[[-46, 23, -90, 3], [30, 30, -110, 3.6], [64, 20, -70, 2.4], [-80, 26, -60, 3]].map(([x, y, z, k]) => ['cloud', null, x, y, z, x, k])], { lod: 1, shadow: false });
    const sea = new THREE.Mesh(new THREE.CircleGeometry(240, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f9fb0', roughness: 0.35 })); sea.position.y = -1.3; sc.add(sea);
    pods = many(sc, geoOf('pod', S.tier > 1 ? 0 : 1), 80, tintMat(), S.tier > 1); for (let i = 0; i < 80; i++) pods.setColorAt(i, col.set('#fff'));
    const atlas = drawTex(1024, 820, (g) => { g.fillStyle = '#fff3d9'; g.fillRect(0, 0, 1024, 820); g.fillStyle = '#0d3f45'; g.font = '900 72px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 80; i++) g.fillText(i + 1, (i % 10) * 102.4 + 51, ((i / 10) | 0) * 102.4 + 55); }); nums = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.7 })); nums.frustumCulled = false; sc.add(nums);
    bell = new THREE.Group(); bell.position.set(0, 4.14, Z0 + 3.4); bell.scale.setScalar(0.92); clap = S.add([['clapper']]); const bm = S.add([['bell']]); bell.add(bm, clap); sc.add(bell);
    led = createLed(S, 12.4, 4.6); led.mesh.position.set(0, 7.25, Z0 - 0.1); S.lamps([-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6].map((x, i) => [x, 9.8, Z0 + 0.8, x * 1.15, [2, -1, 3, -10, 3, -1, 2][i], i === 3 ? 1.7 : 2.1]));
    crowd = createCrowd(S, { names: view === 'stage' }); S.onFrame(frame); ok = true; layPods(); if (seats.length) { const s = [seats, me, st, ph, D]; seats = []; key = ''; order = []; setSeats(s[0], s[1], true); set(s[2], { phase: s[3], ...s[4] }); }
  }
  // chỗ của từng em: theo thứ tự vào phòng; trên máy em, em được đổi về giữa hàng đầu
  const slot = (id) => { const i = order.indexOf(id), m = me ? order.indexOf(me) : -1; return G[m < 0 ? i : i === m ? 0 : i === 0 ? m : i]; }, onPod = (id) => { const g = slot(id); return [g.x, PH * g.k, g.z]; };
  function layPods() {
    G = grid(order.length); const n = G.length; pods.count = n; const p = [], u = [], nn = [], ix = []; const byG = new Map(order.map((id, i) => [slot(id), i])); let free = order.length;
    G.forEach((g, i) => { O.position.set(g.x, 0, g.z); O.rotation.set(0, 0, 0); O.scale.set(1, g.k, 1); O.updateMatrix(); pods.setMatrixAt(i, O.matrix); g.i = i; const no = byG.has(g) ? byG.get(g) : free++, a = p.length / 3, y = 0.3 * g.k, h = 0.15 * g.k, c = no % 10, r = (no / 10) | 0; for (const [x, v, z] of [[-0.21, -h, 0.665], [0.21, -h, 0.665], [0.21, h, 0.628], [-0.21, h, 0.628]]) { p.push(g.x + x, y + v, g.z + z); nn.push(0, 0.12, 0.99); u.push((c + 0.5 + x * 2.1) / 10, 1 - (r + 0.52 - (v / h) * 0.36) * 0.125); } ix.push(a, a + 1, a + 2, a, a + 2, a + 3); });
    pods.instanceMatrix.needsUpdate = true; const q = nums.geometry; q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(ix);
  }
  function setSeats(L, mine = null, first) {
    if (!ok) { seats = L; me = mine; return; } const k = JSON.stringify([L.map((x) => x[0]), mine]), was = new Set(order); seats = L; me = mine; crowd.set(L, mine); order = crowd.order.slice(); if (k === key) return; key = k; layPods(); podKey = '';
    order.forEach((id, i) => { const s = crowd.D.get(id); if (s.fresh) { const g = GATE[i % 2]; if (!first || ph === 'lobby') crowd.at(id, [g[0] + Math.random(), 0, g[2] + Math.random() * 2 + (i % 12) * 0.5]); } s.place = ''; if (!was.has(id)) s.no = i; }); place(first && ph !== 'lobby');
  }
  // digits: mỗi em một chữ số, +2 còn trên sàn, +1 đã chốt
  function set(digits, o = {}) {
    const p0 = ph; st = digits || ''; ph = o.phase || 'lobby'; D = o; if (!ok) return; place(false); paint();
    const sk = [ph, D.qi, !!D.wait, (D.back || []).length].join(); if (sk !== S.shot) { S.shot = sk; shots(p0); } screen();
  }
  function place(snap) {
    const back = new Set(D.back || []), fell = new Set(D.fell || []); let k = 0; const win = ph === 'end' ? (D.win || []) : [], top = ph === 'end' ? (D.top || []) : [];
    order.forEach((id, i) => {
      const s = crowd.D.get(id), on = st[i] === undefined || !!(+st[i] & 2); s.on = on; s.done = !!(+st[i] & 1); s.fell = fell.has(id); s.back = back.has(id); const seat = on ? null : SEATS[k++ % SEATS.length], w = win.indexOf(id), tp = top.indexOf(id);
      const want = ph === 'end' && w >= 0 && w < 7 ? 'win' + w : ph === 'end' && w < 0 && tp >= 0 && tp < 3 && !win.length ? 'top' + tp : on ? 'pod' : 'seat' + k; if (s.place === want) return pose(s); const was = s.place; s.place = want; const [px, py, pz] = onPod(id);
      if (want.startsWith('win')) crowd.move(id, [w ? (w % 2 ? -1 : 1) * (1.5 + ((w - 1) >> 1) * 1.05) : 0, 0.9, Z0 + 5.6 + (w ? 0.35 : -0.4)], { via: [[px, 0, pz - 0.9], [0.6 * Math.sign(px || 1), 0, -5.2], [0, 0.9, -8]], face: 0, snap });
      else if (want.startsWith('top')) crowd.move(id, podium(tp), { via: [[px, 0, pz - 0.9], [0, 0, -5.2], [1, 0.9, -8]], face: -0.3, snap });
      else if (seat) { const e = Math.sign(seat.x); crowd.move(id, [seat.x, seat.y, seat.z], { via: was === 'pod' ? [[px + e * 0.7, 0, pz + 1], [e * 10.4, 0, seat.z]] : [], face: seat.f, snap }); }
      else crowd.move(id, [px, py, pz], { via: was.startsWith('seat') ? [[RES[0], 0.2, RES[2]], [px, 0, 5.4]] : was === '' && !snap ? [[Math.sign(px || 1) * 10.4, 0, 6.4], [px, 0, 5.6]] : [], face: 0, snap }); if (was.startsWith('seat') && on) resGlow = 4; pose(s);
    });
  }
  const podium = (i) => { const [x, y] = [[0, 1.15], [-1.65, 0.8], [1.65, 0.5]][i], a = -0.3; return [5.9 + Math.cos(a) * x, 0.9 + y, Z0 + 3.4 - Math.sin(a) * x]; };
  function pose(s) { const r = ph === 'reveal'; s.pose = s.place.startsWith('win') || s.place.startsWith('top') ? 'cheer' : ph === 'end' ? 'clap' : ph === 'lobby' ? (s.i % 5 === 0 ? 'wave' : 'idle') : r && s.back ? 'cheer' : r && s.fell ? 'sad' : r && s.on ? (D.all ? 'idle' : 'cheer') : r ? 'clap' : ph === 'question' && !s.done && s.on ? (s.i % 3 ? 'idle' : 'think') : 'idle'; }
  function paint() { const L = G.map((g) => ''); order.forEach((id) => { const s = crowd.D.get(id); L[slot(id).i] = !s.on ? (s.fell && ph === 'reveal' ? C.fell : C.out) : s.back && ph === 'reveal' ? C.back : s.done && ph === 'question' ? C.done : id === me ? C.me : C.on; }); const k = L.join(); if (k === podKey) return; podKey = k; L.forEach((c, i) => pods.setColorAt(i, col.set(c || '#e9dfc6'))); pods.instanceColor.needsUpdate = true; }
  // ---------- màn LED ----------
  function screen() {
    if (!led) return; const n = order.length, on = order.filter((id) => crowd.D.get(id).on).length, d = D, T = d.title || 'Rung chuông vàng';
    if (d.paused) return led.show('pause', (u) => { u.text('Tạm dừng', 620, 200, 1100, 150, { size: 110 }); u.text('Chờ thầy cô tiếp tục', 620, 320, 1100, 70, { size: 46, weight: 600, color: '#bfe3df' }); });
    if (ph === 'lobby') return led.show(['l', T, n].join('|'), (u) => { u.text('Rung chuông vàng', 620, 130, 1160, 150, { size: 124, color: '#ffc53d', weight: 900 }); u.text(T, 620, 262, 1100, 90, { size: 54 }); u.pill(`${n} bạn đã vào sân`, 620, 384, '#0b7f76', '#ffffff', 38); });
    if (ph === 'question' && d.wait) return led.show('w' + d.qi, (u) => { u.text(`Câu ${d.qi + 1}`, 620, 190, 1100, 200, { size: 170, color: '#ffc53d', weight: 900 }); u.text(d.last ? 'Câu cuối cùng' : 'Chuẩn bị', 620, 350, 1100, 80, { size: 54 }); });
    if (ph === 'question') { const left = d.left === undefined ? '' : Math.ceil(d.left); return led.show(['q', d.qi, left, on].join('|'), (u) => { u.pill(`Câu ${d.qi + 1}/${d.total}`, 130, 58, '#ffc53d', '#3b2600'); u.pill(`${on} bạn trên sàn`, 620, 58, '#0b7f76', '#ffffff'); if (left !== '') { u.g.fillStyle = left <= 5 ? '#e2604a' : '#fffaf0'; u.g.beginPath(); u.g.arc(1140, 66, 48, 0, 7); u.g.fill(); u.text(left, 1140, 70, 100, 80, { size: 54, color: left <= 5 ? '#fff' : '#0d3f45', weight: 900 }); u.bar(50, 420, 1140, 14, d.left / d.time, '#164a52', left <= 5 ? '#e2604a' : '#ffc53d'); } u.text(d.q || '', 620, 262, 1130, 270, { size: 66, min: 30 }); }); }
    if (ph === 'reveal') return led.show(['r', d.qi, d.ans, on, (d.back || []).length].join('|'), (u) => { u.pill('Đáp án', 620, 60, '#2fb3a3', '#06302c', 38); u.text(d.ans || '', 620, 205, 1130, 200, { size: 72, min: 30, color: '#ffe9a8' }); u.text((d.back || []).length ? `${d.back.length} bạn được cứu trợ, còn ${on} bạn trên sàn` : d.all ? 'Cả sàn cùng sai, không bạn nào phải rời sàn' : (d.fell || []).length ? `${d.fell.length} bạn về khán đài, còn ${on} bạn trên sàn` : `Cả ${on} bạn trên sàn ở lại`, 620, 380, 1130, 90, { size: 48 }); });
    if (ph === 'end') { const w = (d.win || []).map((id) => (crowd.D.get(id) || {}).name).filter(Boolean); return led.show(['e', w.join()].join('|'), (u) => { u.text(w.length ? 'Chúc mừng' : 'Kết thúc trận đấu', 620, 90, 1100, 100, { size: 72, color: '#ffffff' }); u.text(w.length === 1 ? w[0] : w.length ? `${w.length} bạn rung chuông vàng` : 'Hẹn các em trận sau', 620, 230, 1130, 170, { size: 116, color: '#ffc53d', weight: 900 }); if (w.length > 1) u.text(w.slice(0, 8).join(', ') + (w.length > 8 ? '…' : ''), 620, 380, 1130, 100, { size: 42, weight: 700 }); }, '#3d2a08'); }
  }
  // ---------- máy quay ----------
  const mine = () => me && order.includes(me), wide = { wide: 25 };
  function shots(p0) {
    crowd.tagOn = ph === 'question' && D.wait && D.qi === 0 ? () => false : null; S.follow(null); S.mood(ph === 'lobby' ? 'day' : ph === 'end' ? 'win' : ph === 'reveal' ? 'good' : 'ask'); const small = view === 'me'; S.lift(small && (ph === 'question' || ph === 'reveal') && !D.wait ? 0.24 : 0, small && ph === 'end' ? 0.12 : 0);
    if (ph === 'lobby') return S.go([0, 8.6, 24], [0, 3.4, -5], 1.6, wide);
    if (ph === 'question' && D.wait && D.qi === 0) { introT = 1; return S.play([[[3.4, 4.6, -5.6], [0, 3.5, Z0 + 3.4], 0.01, 1.4, { wide: 0 }], [[9, 5, 11.5], [0, 1.8, 0], 2.1, 0.2], [[0, 8.4, 21], [0, 3.8, -6], 2.0, 0]], wide); } // giới thiệu sân: chuông → các bục → toàn cảnh
    if (ph === 'question') { if (small && mine()) { const s = crowd.D.get(me), [x, y, z] = s.on ? onPod(me) : [s.to[0], s.to[1], s.to[2]]; return s.on ? S.go([x + 1.2, y + 2.6, z + 7.4], [x, y + 1.0, z - 1.6], 1.5) : S.go([x - Math.sign(x) * 6.6, y + 2.6, z + 3.4], [x, y + 0.9, z], 1.5); } return S.go([0, 7.6, 18.6], [0, 4.1, -7], 1.4, wide); }
    if (ph === 'reveal') { const s = mine() && crowd.D.get(me); if ((D.back || []).length) return S.play([[[-3.6, 3.6, 14.6], [RES[0] + 1.4, 1.3, RES[2] - 2], 0.9, 2.4, { wide: 0 }], [[0, 7, 19], [0, 1.6, -1], 1.4, 0]], wide); if (small && s && !s.on && s.fell) { S.go([0, 6, 15], [0, 1.2, 0], 0.8, wide); return S.follow(() => ({ p: new THREE.Vector3(s.x * 0.45, s.y + 3.4, s.z + 7.5), l: new THREE.Vector3(s.x, s.y + 0.9, s.z) })); } return S.go(small ? [0, 6.6, 16.5] : [4, 7, 18.6], [0, small ? 1.2 : 3.6, small ? 0 : -6], 1.5, wide); }
    if (ph === 'end') { winT = 0; rung = p0 === 'end'; const any = (D.win || []).length; if (!any) return S.go([3.2, 4.4, -1.5], [3.4, 2.4, Z0 + 3], 2); S.play([[[0, 4.6, 2.4], [0, 2.6, Z0 + 4], 1.6, 5.4], [[2.6, 4.6, 3.6], [0.4, 4.0, Z0 + 2], 2.2, 0]], { wide: 0 }); }
  }
  function ring() { sw = 0; swing = calm() ? 0.09 : 0.5; if (S.dead) return; S.shake(0.12); S.party(-4, 6, Z0 + 5, 60); S.party(4, 6, Z0 + 5, 60); if (onRing) onRing(); }
  function frame(dt, t) {
    crowd.update(dt); if (swing > 0.004) { sw += dt; swing *= Math.exp(-dt * 0.42); bell.rotation.x = Math.sin(sw * 3.3) * swing; clap.rotation.x = -Math.sin(sw * 3.3 - 0.8) * swing * 1.3; }
    if (resGlow > 0) { resGlow -= dt; if (!calm() && Math.random() < dt * 14) S.sparks(RES[0] + (Math.random() - 0.5) * 2, 0.4, RES[2], '#ffe08a', 2); }
    if (winT >= 0 && ph === 'end') { winT += dt; const w = (D.win || [])[0], s = w && crowd.D.get(w); if (!rung && s && (!s.go || calm()) && winT > (calm() ? 0.6 : 2)) { rung = true; ring(); } }
  }
  return { el: S.el, show: S, ready: S.ready, setSeats, set, ring, onRing: (f) => { onRing = f; }, pos: (id) => { const s = crowd && crowd.D.get(id); return s ? [s.x, s.y, s.z] : null; }, info: S.info, dispose: S.dispose };
}
