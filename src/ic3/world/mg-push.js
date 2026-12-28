// Đảo Phao Lăn: sàn nổi giữa biển. Luật ở mg-logic.js; đây là mặt nước, phao, hiệu ứng và bảng điểm.
import * as THREE from 'three';
import { PUSH } from './mg-design.js';
import { makePush, stepPush, nextRound, floorR, placeOf } from './mg-logic.js';
import { scene, bake, box, drawTex, puffs, confetti, LOW } from './minikit.js';
import { lerp, lerpA, SnapBuffer, Predictor } from './rt-logic.js';

const BOT = ['fox', 'panda', 'penguin'];
// ký hiệu riêng cho từng phao để không phải phân biệt chỉ bằng màu
export const MARK = ['<path d="M24 5l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 20l14-2z"/>', '<circle cx="24" cy="24" r="17"/>', '<rect x="8" y="8" width="32" height="32" rx="5"/>', '<path d="M24 5 44 41H4z"/>'], mark = (i) => `<svg viewBox="0 0 48 48" aria-hidden="true">${MARK[i]}</svg>`;

// biển của trò: sóng tính trong shader, bọt quanh sàn và gợn vòng khi có người rơi; cùng bảng màu với biển của đảo
function sea(low) {
  const U = { t: { value: 0 }, R: { value: 14 }, rip: { value: new THREE.Vector4(0, 0, -99, 0) }, sun: { value: new THREE.Vector3(-0.44, 0.81, 0.38).normalize() } };
  const m = new THREE.Mesh(new THREE.CircleGeometry(290, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t, R; uniform vec4 rip; uniform vec3 sun; varying vec3 w;
    float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
    float H(vec2 p){ return ns(p * 0.28 + t * 0.28) + 0.5 * ns(p * 0.62 - t * vec2(0.3, 0.42))${low ? '' : ' + 0.28 * ns(p * 1.5 + t * vec2(0.6, -0.35))'}; }
    void main(){ vec2 p = w.xz; float d = length(p), h = H(p), e = 0.35, fade = 1.0 / (1.0 + d * 0.02); vec3 n = normalize(vec3((h - H(p + vec2(e, 0))) * 0.55 * fade, e, (h - H(p + vec2(0, e))) * 0.55 * fade)), V = normalize(cameraPosition - w); float fr = pow(1.0 - max(dot(n, V), 0.0), 3.0);
      vec3 c = mix(vec3(0.16, 0.80, 0.80), vec3(0.03, 0.46, 0.74), smoothstep(R, R + 34.0, d)); c = mix(c, vec3(0.02, 0.30, 0.62), smoothstep(40.0, 170.0, d)); c += (h - 0.8) * 0.10; c = mix(c, vec3(0.72, 0.92, 1.0), fr * 0.62);
      vec3 hv = normalize(V + sun); c += vec3(1.0, 0.95, 0.8) * pow(max(dot(n, hv), 0.0), 240.0) * 1.3;
      float q = d - R - 0.4 + sin(atan(p.x, p.y) * 9.0 + t) * 0.12, foam = smoothstep(1.5, 0.0, abs(q - 0.5)) * 0.55 + smoothstep(0.24, 0.0, abs(q - 2.0 - 0.5 * sin(t * 0.9))) * 0.5; foam *= step(0.5, R) * (0.55 + 0.45 * ns(p * 2.2 + t * 0.5));
      float rt = t - rip.z, rd = length(p - rip.xy); if (rt < 2.6) for (int k = 0; k < 3; k++) foam += smoothstep(0.2, 0.0, abs(rd - (rt - float(k) * 0.32) * 3.4)) * step(float(k) * 0.32, rt) * (1.0 - rt / 2.6) * 0.8;
      foam += smoothstep(1.28, 1.5, h) * 0.4 * smoothstep(20.0, 60.0, d); c = mix(c, vec3(1.0), clamp(foam, 0.0, 0.9)); c = mix(c, vec3(0.79, 0.94, 1.0), smoothstep(120.0, 285.0, d)); gl_FragColor = vec4(c, 1.0); }` })); m.position.y = -1.5; return { m, U };
}
const deckTex = () => drawTex(1024, 1024, (g, w) => { // sàn gỗ nổi: ván toả tròn, vòng màu, vạch an toàn
  const c = w / 2; g.fillStyle = '#ffe6b8'; g.fillRect(0, 0, w, w); g.translate(c, c); for (let i = 0; i < 36; i++) { g.fillStyle = i % 2 ? '#fbdca6' : '#ffe9c2'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, c, (i / 36) * 6.2832, ((i + 1) / 36) * 6.2832); g.fill(); g.strokeStyle = 'rgba(166,107,62,.28)'; g.lineWidth = 3; g.stroke(); }
  for (const [r, l, k] of [[0.97, 26, '#ff8a65'], [0.86, 10, '#fffaf0'], [0.6, 14, '#5fc9bd'], [0.33, 10, '#fffaf0']]) { g.strokeStyle = k; g.lineWidth = l; g.beginPath(); g.arc(0, 0, c * r, 0, 7); g.stroke(); }
  g.setLineDash([34, 30]); g.strokeStyle = '#d8432f'; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, c * 0.9, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff8a65'; g.beginPath(); g.arc(0, 0, c * 0.19, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 - 1.5708, r = c * (i % 2 ? 0.06 : 0.14); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
});

// N: trận nhiều người { rt, seats, me } (me = -1 khi xem). Không có N: chơi một mình như trước, em là phao số 0
export function createPush(A, host, hud, N) {
  const mi = N ? N.me : 0, S = makePush(PUSH, undefined, N ? N.seats.length : 4), cam = () => S.P[mi] || { x: 0, z: 0, up: false, cd: 0 }, D = PUSH, low = LOW(), still = A.calm(), V = scene(host, { sky: ['#3f9df0', '#c9f0ff'], fog: [140, 400], sunDir: [-14, 26, 12], span: 21, hemi: 1.9, sun: 2.4 }), sc = V.sc, names = N ? N.seats.map((s, i) => (i === mi ? 'Em' : s.n + (s.bot ? ' (máy)' : ''))) : ['Em', ...D.bots.map((b) => b[0])], cols = [D.player, ...D.bots.map((b) => b[1])], O = new THREE.Object3D(), M = sea(low); sc.add(M.m);
  const deck = new THREE.Group(), top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 72, 1), [new THREE.MeshStandardMaterial({ color: '#d99a5a', roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: deckTex(), roughness: 0.75 }), new THREE.MeshStandardMaterial({ color: '#a66b3e' })]); top.position.y = -0.25; top.receiveShadow = true; deck.add(top); sc.add(deck);
  const rim = many2(28); function many2(n) { const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.42, 1, 5, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }), n); for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(i % 2 ? '#fffaf0' : '#ff7a5c')); m.castShadow = true; m.frustumCulled = false; sc.add(m); return m; }
  // xung quanh: đảo nhỏ, hải đăng, phao tiêu, mây
  const L = [['islet', null, -52, -1.3, -74, 0.4, 1.7], ['islet', null, 74, -1.3, -58, 2.2, 1.25], ['islet', null, 48, -1.3, 82, 3.6, 1.4], ['light', null, 26, -1.4, -96, 0, 1.9], ['light', null, -84, -1.4, 44, 0, 1.4]]; for (const [x, y, z, s] of [[-70, 44, -160, 3.4], [50, 52, -190, 4], [150, 46, -90, 3], [-150, 48, -40, 3.2]]) L.push(['cloud', null, x, y, z, x, s]); sc.add(bake(L, { shadow: false }));
  const buoys = Array.from({ length: 8 }, (_, i) => { const m = bake([['buoy']]), a = (i / 8) * 6.283 + 0.3; m.position.set(Math.sin(a) * 23, -1.4, Math.cos(a) * 23); sc.add(m); return m; });
  const K = S.P.map((p, i) => { const g = new THREE.Group(), a = V.avatar(i === mi ? A.look() : (N && N.seats[i].L) || { animal: BOT[(i + 2) % 3] }, names[i], 0.8), f = bake([['tube', cols[i]]]); f.scale.setScalar(1.06); g.add(a, f); const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: sign(i), depthTest: false, transparent: true })); tag.scale.set(1.1, 1.1, 1); tag.position.y = 3.5; g.add(tag); sc.add(g); return { g, a, f, tag, sq: 0, r: 0 }; });
  function sign(i) { return drawTex(96, 96, (g) => { g.translate(48, 48); g.fillStyle = '#0d3f45'; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill(); g.fillStyle = cols[i]; g.beginPath(); g.arc(0, 0, 39, 0, 7); g.fill(); g.fillStyle = '#fff'; g.scale(1.05, 1.05); g.translate(-24, -24); g.fill(new Path2D([/d="([^"]+)"/.exec(MARK[i])?.[1], 'M24 7a17 17 0 1 0 .01 0z', 'M8 8h32v32H8z'][i === 1 ? 1 : i === 2 ? 2 : 0])); }); }
  const drops = puffs(sc, 110, { g: 16 }), mist = puffs(sc, 50, { opacity: 0.6, drag: 1.5, grow: 1.4 }), paper = puffs(sc, 140, { geo: box(1, 0.1, 0.6), g: 6, drag: 1.2, spin: 5 }), arrow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: cols[Math.max(0, mi)] })); sc.add(arrow);
  hud.innerHTML = `<div class="ps-sc"></div><div class="ps-dash"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="27" class="v" pathLength="100"/></svg><b>Húc</b><kbd>Space</kbd></div><div class="rc-warn" role="status" hidden></div>`;
  const board = hud.querySelector('.ps-sc'), dash = hud.querySelector('.ps-dash'), arc = hud.querySelector('.v'), warnE = hud.querySelector('.rc-warn'); if (mi < 0) dash.hidden = true; let hk = '', zoom = 1.25, clock = 0, shake = 0, wait = 0, hit = false, over = false, hur = 0; const at = new THREE.Vector3(), aim = new THREE.Vector3(), pot = [];
  const draw = () => { const h = S.score.join() + S.round + S.P.map((p) => +p.up).join(''); if (h === hk) return; hk = h; board.innerHTML = names.map((n, i) => `<div class="${S.P[i].up ? '' : 'out'} ${i === mi ? 'you' : ''}" style="--c:${cols[i]}">${mark(i)}<b>${A.esc(n)}</b><strong>${S.score[i]}</strong></div>`).join(''); };
  const splash = (p) => { M.U.rip.value.set(p.x, p.z, clock, 0); for (let i = 0; i < 26; i++) { const a = i * 2.4, s = 1.5 + (i % 5) * 0.8; drops.emit(p.x, -1.2, p.z, Math.sin(a) * s, 5 + (i % 6), Math.cos(a) * s, 0.14 + (i % 3) * 0.06, 1.1, i % 3 ? '#ffffff' : '#bdf0ff'); } };
  const play = (E) => {
    for (const e of E) {
      const p = S.P[e[1]]; if (e[0] === 'hit') { K[e[1]].sq = K[e[2]].sq = 1; const q = S.P[e[2]]; for (let i = 0; i < 6; i++) mist.emit((p.x + q.x) / 2, 1, (p.z + q.z) / 2, (Math.random() - 0.5) * 5, 1 + Math.random() * 2, (Math.random() - 0.5) * 5, 0.2, 0.45); if (e[1] === mi || e[2] === mi) { A.sfx('kick'); A.sfx('bounce'); shake = 0.1; } }
      if (e[0] === 'dash') { if (e[1] === mi) { A.sfx('whoosh'); if (!N) hit = false; } for (let i = 0; i < 5; i++) mist.emit(p.x - Math.sin(p.a), 0.4, p.z - Math.cos(p.a), -Math.sin(p.a) * 3 + (Math.random() - 0.5) * 2, 1, -Math.cos(p.a) * 3 + (Math.random() - 0.5) * 2, 0.26, 0.5); }
      if (e[0] === 'fall') { pot.push([clock + 0.42, p]); shake = 0.1; }
      if (e[0] === 'round') { A.say(e[1] < 0 ? 'Hoà hiệp này!' : e[1] !== mi ? `${names[e[1]]} trụ lại!` : 'Em trụ lại!', 'pop'); wait = 2.4; if (e[1] === mi) { A.sfx('crowd'); confetti(paper, p.x, 2, p.z, 60); } }
      if (e[0] === 'next') { hit = false; A.say(`Hiệp ${e[1]}`, 'pop'); setTimeout(() => A.say(''), 900); }
    }
  };
  // ---------- nhiều người: máy chủ quyết định, phao của em đoán trước, phao bạn nội suy ----------
  const buf = N && new SnapBuffer(66), G = N && makePush(PUSH, undefined, N.seats.length), KEY = ['x', 'z', 'vx', 'vz', 'a', 'up', 'cd', 'dash', 'fell'], put = (p, r) => { KEY.forEach((k, i) => (p[k] = r[i])); p.up = !!r[5]; }, pr = N && mi >= 0 && new Predictor({ xz: () => [G.P[mi].x, G.P[mi].z], load: (d) => { put(G.P[mi], d.p[mi]); G.t = d.t; G.over = !!d.o; }, step: (v) => { S.P.forEach((p, i) => { if (i !== mi) for (const k of ['x', 'z', 'vx', 'vz', 'up']) G.P[i][k] = p[k]; }); const inp = []; inp[mi] = v; stepPush(G, 1 / 60, inp); } }); if (G) { G.ghost = true; G.me = mi; }
  const net = N && {
    snap(m, got) { const z = buf.last; if (z && z.d.r !== m.d.r) { buf.clear(); if (pr) pr.reset(); } if (!buf.push(m.n, m.d, got)) return; if (pr) pr.server(m.d, m.d.a[mi]); S.score = m.d.s; S.round = m.d.r; S.over = !!m.d.o; }, events: play, get miss() { return pr ? pr.miss : 0; }, buf,
    apply(dt) { buf.tune(dt); const q = buf.sample(N.rt.now()); if (!q) return; const [a, b, k] = q; S.t = lerp(a.t, b.t, k); S.P.forEach((p, i) => { const u = a.p[i], v = b.p[i]; if (i === mi && pr) { const [x, z] = pr.view(dt), g = G.P[mi]; for (const f of KEY) p[f] = g[f]; p.x = x; p.z = z; return; } put(p, v); if (!u[5] !== !v[5]) put(p, u); else if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 6) { p.x = lerp(u[0], v[0], k); p.z = lerp(u[1], v[1], k); p.a = lerpA(u[4], v[4], k); } }); },
  };
  return {
    S, net, after: true, press(c) { if (c === 'Space') hit = true; }, dispose() { V.dispose(); },
    step(dt) {
      if (N) { if (!pr) return; const m = G.P[mi], h = hit; if (m.cd <= 0 || !m.up) hit = false; if (m.up && !G.over) pr.input({ x: A.ax('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft'), z: A.ax('KeyS', 'ArrowDown', 'KeyW', 'ArrowUp'), dash: h }); const o = pr.flush(); if (o) { o.d = o.d.map((v) => [v.x, v.z, v.dash ? 1 : 0]); N.rt.put(o); } return; }
      if (over) return; const m = S.P[0]; stepPush(S, dt * (m.up || S.over ? 1 : 2), { x: A.ax('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft'), z: A.ax('KeyS', 'ArrowDown', 'KeyW', 'ArrowUp'), dash: hit }); if (m.cd <= 0 || !m.up) hit = false;
      play(S.ev);
      if (S.over && (wait -= dt) <= 0) { if (S.round < D.rounds) { nextRound(S); play([['next', S.round]]); } else end(); }
    },
    view(dt, st) {
      if (net) net.apply(dt); clock += dt; M.U.t.value = clock; const m = cam(), R = Math.max(0.01, floorR(S)), dn = S.t > D.roundSeconds, y0 = Math.sin(clock * 1.3) * 0.06, left = D.roundSeconds - S.t, warn = left < 10 && !S.over; if (warn && st === 'play' && Math.ceil(left) !== hur) { hur = Math.ceil(left); if (hur > 0 && hur < 6) A.sfx('hurry'); } M.U.R.value = R; deck.position.y = y0; deck.scale.set(R, 1, R); deck.rotation.set(Math.sin(clock * 0.9) * 0.008, 0, Math.cos(clock * 1.1) * 0.008);
      const seg = (6.283 * R) / 28; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; O.position.set(Math.sin(a) * (R + 0.18), y0 - 0.12, Math.cos(a) * (R + 0.18)); O.rotation.set(0, a + Math.PI / 2, 0); O.scale.set(1, 1, Math.max(0.05, seg / 1.84)); O.updateMatrix(); rim.setMatrixAt(i, O.matrix); } rim.instanceMatrix.needsUpdate = true; rim.material.emissive.set(warn && !still && Math.sin(clock * 8) > 0 ? '#c02a1a' : '#000000');
      while (pot.length && pot[0][0] < clock) { const [, p] = pot.shift(); splash(p); A.sfx('splash'); }
      S.P.forEach((p, i) => { const k = K[i], f = p.up ? 0 : S.t - p.fell, v = Math.hypot(p.vx, p.vz); // rơi: phao bập bềnh trên nước, bạn ngồi trong phao vẫy tay xem tiếp
        if (p.up) { k.g.position.set(p.x, y0, p.z); k.g.rotation.set(Math.min(0.3, v * 0.025), p.a, 0, 'YXZ'); k.r = 0; } else { const q = Math.min(1, f / 0.55), a = Math.atan2(p.x, p.z), o = Math.max(R + 3.2, 6) + Math.min(f, 3) * 0.7; k.r = o; const ex = Math.sin(a + i * 0.3) * o, ez = Math.cos(a + i * 0.3) * o; k.g.position.set(p.x + (ex - p.x) * q, q < 1 ? Math.sin(q * 3.14) * 1.4 - 2.1 * q : -2.1 + Math.sin(clock * 1.8 + i) * 0.14, p.z + (ez - p.z) * q); k.g.rotation.set(Math.sin(clock * 1.4 + i) * 0.08, p.a + clock * 0.25, Math.cos(clock * 1.2 + i) * 0.08, 'YXZ'); }
        k.sq = Math.max(0, k.sq - dt * 3.4); const w = Math.sin(k.sq * 9) * k.sq * 0.2; k.f.scale.set(1.06 + w, 1.06 - w, 1.06 + w); k.a.userData.speed = p.up ? Math.min(1.2, v / 7) : 0; k.a.userData.pose = S.over && p.up ? 'cheer' : p.up ? 'idle' : 'wave'; k.tag.visible = st !== 'intro' && i !== mi; });
      buoys.forEach((b, i) => { b.position.y = -1.4 + Math.sin(clock * 1.5 + i) * 0.2; b.rotation.z = Math.sin(clock * 1.1 + i * 2) * 0.12; }); drops.step(dt); mist.step(dt); paper.step(dt);
      if (st === 'intro') { const a = still ? 0.6 : clock * 0.12; V.cam.position.set(Math.sin(a) * 27, 12, Math.cos(a) * 27); V.cam.lookAt(0, 0, 0); arrow.visible = false; }
      else { shake = Math.max(0, shake - dt); const j = still || document.body.classList.contains('noshake') ? 0 : shake, q = Math.max(1, 1.5 / V.cam.aspect); aim.set(m.up ? m.x * 0.4 : 0, 0, m.up ? m.z * 0.35 : 0); at.lerp(aim, Math.min(1, dt * 3)); const z = (0.5 + 0.5 * Math.min(1, R / D.radius)) * q; zoom += (z - zoom) * Math.min(1, dt * 2); V.cam.position.set(at.x + (Math.random() - 0.5) * j * 2, 19 * zoom, at.z + 18 * zoom); V.cam.lookAt(at.x, 0, at.z + 2.2); arrow.visible = m.up; arrow.position.set(m.x, 3.5 + Math.sin(clock * 5) * 0.15, m.z); }
      V.step(dt); V.draw(at); draw(); if (st === 'play' || st === 'count') A.stat(`Hiệp ${S.round}/${D.rounds}   ${Math.max(0, Math.ceil(left))} giây`); arc.style.strokeDashoffset = (m.cd / D.dashCooldown) * 100; dash.classList.toggle('ok', m.up && m.cd <= 0);
      const w = st !== 'play' || S.over || mi < 0 ? '' : !m.up ? 'Em đang chờ hiệp sau. Xem các bạn chơi nhé!' : dn ? 'Sàn đang chìm!' : warn ? 'Sàn sắp chìm, vào giữa nhanh!' : ''; if (warnE.textContent !== w) { warnE.textContent = w; warnE.hidden = !w; }
    },
  };
  function end() { over = true; A.say(''); const o = [0, 1, 2, 3].sort((a, b) => S.score[b] - S.score[a] || a - b), pl = placeOf(S.score, 0), win = pl === 1 && S.score[0] > 0, tie = win && S.score.filter((v) => v === S.score[0]).length > 1, rec = A.save(S.score[0]) && S.score[0] > 0; if (win) confetti(paper, 0, 2, 0, 120);
    A.finish({ win, stars: S.score[0] > 0 ? Math.max(0, 4 - pl) : 0, rec, title: tie ? 'Em đồng hạng nhất!' : win ? 'Em vô địch!' : S.score[0] ? `Em đứng thứ ${pl}` : 'Thử lại nhé!', lines: `<p class="mn-big">${S.score[0]} <small>điểm</small></p><ol class="mn-r">${o.map((i) => `<li class="${i ? '' : 'you'}" value="${placeOf(S.score, i)}"><i style="background:${cols[i]}"></i><b>${A.esc(names[i])}</b><span>${S.score[i]} điểm</span></li>`).join('')}</ol>` }); }
}
