// 🪢 Sân kéo co 3D dùng chính nhân vật của học sinh: đội Xanh bên trái, đội Đỏ bên phải.
// setRope(p): p ∈ [-1, 1], dương = dây lệch về đội Đỏ (phải). intro() chạy màn giới thiệu 2 đội + đếm ngược.
import * as THREE from 'three';
import { autoRes } from './perf.js';
import { makeAvatar, animate, disposeAvatar } from './avatar.js';

const SIDES = [{ n: 'ĐỘI XANH', c: '#0a84ff', e: '🔵' }, { n: 'ĐỘI ĐỎ', c: '#ff3b30', e: '🔴' }];
const GOAL = 3.2; // khoảng cách từ giữa sân tới vạch thắng

function labelTex(txt, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.font = '700 30px system-ui, sans-serif'; const w = Math.min(248, g.measureText(txt).width + 28);
  g.fillStyle = col; g.beginPath(); g.roundRect((256 - w) / 2, 8, w, 48, 24); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 33, 230);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function bannerTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#0a84ff'); gr.addColorStop(0.5, '#ffb300'); gr.addColorStop(1, '#ff3b30'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#fff'; g.font = '900 72px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🪢 ĐẤU TRƯỜNG KÉO CO', 512, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createTug3D(host, opt = {}) {
  const wrap = document.createElement('div'); wrap.className = 'tug3d'; host.appendChild(wrap);
  wrap.innerHTML = '<canvas></canvas><div class="t3-intro" hidden></div>';
  const cv = wrap.querySelector('canvas'), introEl = wrap.querySelector('.t3-intro');
  const rr = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); let sunOn = () => {}; const res = autoRes(rr, { max: 1.5, onShadow: (v) => sunOn(v) }); rr.outputColorSpace = THREE.SRGBColorSpace; rr.shadowMap.enabled = true;
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#9fd3ff'); sc.fog = new THREE.Fog('#9fd3ff', 28, 70);
  sc.add(new THREE.HemisphereLight('#ffffff', '#5d7a3a', 1.5));
  const sun = new THREE.DirectionalLight('#fff3dc', 1.6); sun.position.set(-6, 14, 9); sun.castShadow = true; sunOn = (v) => { sun.castShadow = v; }; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 8, bottom: -8 }); sc.add(sun);
  const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o });
  const add = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.receiveShadow = true; sc.add(m); return m; };
  // sân: cỏ, nền đất, hai thảm màu đội, vũng bùn giữa sân, vạch giữa và 2 vạch thắng
  const lawn = add(new THREE.PlaneGeometry(160, 90), M('#79b24a'), 0, 0, 0, -Math.PI / 2);
  const dirt = add(new THREE.PlaneGeometry(26, 6.5), M('#c9a46a'), 0, 0.01, 0, -Math.PI / 2);
  const mats = [add(new THREE.PlaneGeometry(10, 5.6), M('#2f6fd6', { roughness: 1 }), -8.2, 0.02, 0, -Math.PI / 2), add(new THREE.PlaneGeometry(10, 5.6), M('#d63a2f', { roughness: 1 }), 8.2, 0.02, 0, -Math.PI / 2)];
  const mud = add(new THREE.CircleGeometry(1.6, 40), M('#6b4a2b', { roughness: 0.35, metalness: 0.1 }), 0, 0.025, 0, -Math.PI / 2); mud.scale.set(1.3, 1, 1);
  add(new THREE.PlaneGeometry(0.12, 6.5), M('#ffffff'), 0, 0.03, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(0.16, 6.5), M('#0a84ff', { emissive: '#0a84ff', emissiveIntensity: 0.3 }), -GOAL, 0.03, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(0.16, 6.5), M('#ff3b30', { emissive: '#ff3b30', emissiveIntensity: 0.3 }), GOAL, 0.03, 0, -Math.PI / 2);
  // khán đài + băng rôn phía sau, cờ hai đội
  const stands = []; for (let r = 0; r < 3; r++) { const s = add(new THREE.BoxGeometry(30, 0.6, 1.4), M(['#e0e0e0', '#cfd8dc', '#b0bec5'][r]), 0, 0.3 + r * 0.6, -8.5 - r * 1.4); s.castShadow = true; stands.push(s); }
  const fans = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.16, 0.3, 3, 8), M('#ffffff'), 54); const tmp = new THREE.Object3D(), FC = ['#0a84ff', '#ff3b30', '#ffcc00', '#34c759', '#af52de', '#ff9500'];
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 14, 10), M('#ffffff'), 54);
  const fanPos = (k) => { for (let i = 0; i < 54; i++) { const r = i % 3; tmp.position.set((-13.5 + (i / 3 | 0) * 1.55 + (r % 2) * 0.6) * k, 0.9 + r * 0.6, -8.5 - r * 1.4); tmp.updateMatrix(); fans.setMatrixAt(i, tmp.matrix); fans.setColorAt(i, new THREE.Color(FC[i % 6])); tmp.position.y += 0.42; tmp.updateMatrix(); heads.setMatrixAt(i, tmp.matrix); heads.setColorAt(i, new THREE.Color(['#2a1c1a', '#5a3524', '#1b1b1f'][i % 3])); } fans.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; }; fanPos(1);
  sc.add(fans, heads);
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75), new THREE.MeshBasicMaterial({ map: bannerTex() })); ban.position.set(0, 3.6, -12.8); sc.add(ban);
  const flagG = [], flags = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 12.6, 0, -2.6); sc.add(g); flagG.push(g); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2), M('#eeeeee', { metalness: 0.5 })); pole.position.y = 2.1; g.add(pole);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1, 8, 1), M(s < 0 ? '#0a84ff' : '#ff3b30', { side: THREE.DoubleSide })); f.position.set(-s * 0.8, 3.6, 0); g.add(f); return f; });
  // cảnh vật từ bộ mô hình của đảo: tải nền, trận đấu không phải chờ
  if (!opt.lite) import('./isle.js').then(({ put, kmat, tex }) => {
    const gt = tex('grass_D.jpg'); gt.repeat.set(26, 15); lawn.material.map = gt; lawn.material.color.set('#c4f08a'); lawn.material.needsUpdate = true;
    for (const s of stands) { s.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(s.geometry.attributes.position.count * 3).fill(1), 3)); s.material = kmat('cream'); }
    let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const x = -39 + i * 3.1 + rnd() * 1.4; put(['tree0', 'tree1', 'tree2'][i % 3], sc, x, 0, -17 - rnd() * 7, rnd() * 6, 1 + rnd() * 0.4, i % 6 === 2 ? '!#ff9cc0' : i % 7 === 3 ? '!#f09a3e' : undefined); }
    for (const [n, x, z, s] of [['karst0', -30, -48, 1.1], ['karst1', 26, -52, 1.1], ['karst2', 2, -56, 1.3]]) put(n, sc, x, -2, z, x, s);
    for (const s of [-1, 1]) { put('gtower', sc, s * 8.6, 0, -13.4, 0, 0.62); for (let k = 0; k < 4; k++) { put('hedge', sc, s * (2.3 + k * 4.1), 0, 4.6); } put('palm' + (s < 0 ? 0 : 1), sc, s * 17, 0, -7, s, 1); }
    put('crest', sc, 0, 5.4, -12.7, 0, 0.62);
    for (let i = 0; i < 46; i++) { const x = -22 + rnd() * 44, z = rnd() < 0.5 ? -5 - rnd() * 2 : 5.3 + rnd() * 2; put(rnd() < 0.6 ? 'flower' : 'bush0', sc, x, 0, z, rnd() * 6, 0.5 + rnd() * 0.3); }
  }).catch(() => {}); // thiếu mô hình thì vẫn chơi với sân cũ
  // dây thừng + nơ đỏ ở giữa
  const rope = new THREE.Group(); sc.add(rope);
  const ropeM = M("#c8a165", { roughness: 0.8 }), RL = 22, HY = 0.94;
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, RL, 10), ropeM); line.rotation.z = Math.PI / 2; line.position.y = HY; line.castShadow = true; rope.add(line);
  const knot = new THREE.Group(); knot.position.y = HY; rope.add(knot);
  const bowM = M('#ff1744', { roughness: 0.5 });
  knot.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), bowM));
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 10), bowM); w.rotation.z = (s * Math.PI) / 2; w.position.x = s * 0.2; knot.add(w); const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.02), bowM); tail.position.set(s * 0.08, -0.3, 0); tail.rotation.z = s * 0.25; knot.add(tail); }
  // hai đội: mỗi đội 1 nhóm, cả nhóm trượt theo dây
  const teams = [new THREE.Group(), new THREE.Group()]; teams.forEach((g) => sc.add(g));
  let kids = [[], []], half = 13, meK = null, focusT = 0; const extra = [], fitN = [1, 1], SP = 0.85;
  function setTeams(L, R) {
    const key = JSON.stringify([L.map((p) => p.id), R.map((p) => p.id)]); if (key === setTeams.key) return; setTeams.key = key;
    for (const t of extra.splice(0)) { t.material.map.dispose(); t.material.dispose(); t.parent && t.parent.remove(t); }
    for (const side of kids) for (const k of side) { if (k.av) { const g = k.av.userData.ring; if (g) { g.parent && g.parent.remove(g); g.geometry.dispose(); g.material.dispose(); } k.av.parent && k.av.parent.remove(k.av); disposeAvatar(k.av); } if (k.tag) { k.tag.material.map.dispose(); k.tag.material.dispose(); k.tag.parent && k.tag.parent.remove(k.tag); } }
    // cả lớp đứng MỘT hàng dọc theo dây (không chồng lên nhau), sân và khán đài dài ra theo số người
    const cap = opt.lite ? 12 : 40; fitN[0] = Math.min(L.length, cap); fitN[1] = Math.min(R.length, cap); layout(Math.max(fitN[0], fitN[1])); meK = null;
    kids = [L, R].map((list, s) => { const sign = s ? 1 : -1, show = list.slice(0, cap); const mi = list.findIndex((p) => p.me); if (mi >= cap) show[cap - 1] = list[mi]; // em luôn có mặt trên sân
      const out = show.map((p, i) => {
        const x = sign * (1.4 + i * SP), z = i % 2 ? 0.1 : -0.1;
        const av = makeAvatar(p.look || {}, p.name);
        av.scale.setScalar(0.66); av.position.set(x, 0, z); av.rotation.y = -sign * Math.PI / 2; // nhìn vào giữa sân
        if (i < 10 || p.me) av.traverse((o) => { if (o.isMesh) o.castShadow = true; }); // bóng đổ cho 10 bạn đầu: đỡ nặng máy
        av.userData.pose = 'pull'; av.userData.grip = { x: (-sign * z) / 0.66, y: HY / 0.66 }; av.userData.speed = 0; av.userData.t = Math.random() * 3; teams[s].add(av);
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(p.me ? '⭐ Em' : String(p.name || '').trim().split(' ').pop(), p.me ? '#ff9500' : SIDES[s].c), depthTest: false }));
        tag.scale.set(p.me ? 1.3 : 1.05, p.me ? 0.33 : 0.27, 1); tag.position.set(x, p.me ? 2.25 : i % 2 ? 2.25 : 1.95, z); tag.renderOrder = p.me ? 2 : 1; teams[s].add(tag); // so le cao thấp: tên không đè nhau
        const k = { av, tag, p, s };
        if (p.me) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: '#ffcc00' })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.05, z); teams[s].add(ring); av.userData.ring = ring; meK = k; }
        return k;
      });
      if (list.length > show.length) { const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(`+${list.length - show.length} bạn`, SIDES[s].c), depthTest: false })); t.scale.set(1.6, 0.4, 1); t.position.set(sign * (1.4 + show.length * SP + 0.6), 1.2, 0); teams[s].add(t); extra.push(t); }
      return out; });
  }
  // sân dài theo đội đông nhất: nền đất, thảm, dây, khán đài, cờ, sương mù, vùng đổ bóng
  function layout(n) {
    half = 1.4 + Math.max(0, n - 1) * SP + 1.6; const k = Math.max(1, (half + 1) / 13);
    dirt.scale.x = k; stands.forEach((m) => (m.scale.x = k)); fanPos(k); flagG.forEach((g, i) => (g.position.x = (i ? 1 : -1) * 12.6 * k));
    const mw = Math.max(10, half + 0.8 - GOAL); mats.forEach((m, i) => { m.scale.x = mw / 10; m.position.x = (i ? 1 : -1) * (GOAL + mw / 2); });
    line.scale.y = Math.max(1, (2 * half + 6) / RL); sc.fog.near = 28 * k; sc.fog.far = 70 * k;
    Object.assign(sun.shadow.camera, { left: -14 * k, right: 14 * k }); sun.shadow.camera.updateProjectionMatrix();
  }
  // bụi tung khi đội dồn sức
  const dustM = new THREE.MeshBasicMaterial({ color: '#d7c19a', transparent: true, opacity: 0.6, depthWrite: false }), dust = [];
  function puff(s) { for (const k of kids[s].slice(0, 9)) for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), dustM.clone()); const w = new THREE.Vector3(); k.av.getWorldPosition(w); m.position.set(w.x + (s ? 0.3 : -0.3), 0.1, w.z + (Math.random() - 0.5) * 0.4); m.userData.v = new THREE.Vector3((s ? 1 : -1) * (0.5 + Math.random()), 0.8 + Math.random(), (Math.random() - 0.5) * 0.6); m.userData.t = 0; sc.add(m); dust.push(m); } }

  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const WIDE = { p: new THREE.Vector3(0, 3.4, 9), l: new THREE.Vector3(0, 1.1, 0) };
  let lift = 0, liftT = 0;
  // khoảng cách camera vừa đủ thấy cả 2 đội (đội đông thì lùi xa hơn)
  const fitD = () => Math.max(7, (half + GOAL * 0.6) / (Math.tan((cam.fov * Math.PI) / 360) * Math.max(0.8, cam.aspect)));
  const camP = WIDE.p.clone(), camL = WIDE.l.clone(); let camTo = WIDE, shake = 0;
  let ropeX = 0, ropeT = 0, effort = [0, 0], result = null, intro = null, raf, last = performance.now(), dead = false;
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame); res(now); const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
    if (cv.width !== Math.floor(w * rr.getPixelRatio()) || cv.height !== Math.floor(h * rr.getPixelRatio())) { rr.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    if (intro) runIntro(now);
    const prev = ropeX; ropeX += (ropeT - ropeX) * Math.min(1, dt * 2.2); const vel = (ropeX - prev) / Math.max(dt, 1e-3);
    rope.position.x = ropeX; teams[0].position.x = ropeX; teams[1].position.x = ropeX;
    for (let s = 0; s < 2; s++) {
      effort[s] = Math.max(0, effort[s] - dt * 0.7);
      const pulling = s ? vel > 0.05 : vel < -0.05; // đội đang thắng thế ngả mạnh hơn
      for (const k of kids[s]) { const u = k.av.userData; if (!result && !intro?.cheer) { u.pose = 'pull'; u.pullK = Math.min(1, effort[s] + (pulling ? 0.5 : 0)); } animate(k.av, dt); }
    }
    for (const m of dust) { m.userData.t += dt; m.position.addScaledVector(m.userData.v, dt); m.userData.v.y -= dt * 2; m.material.opacity = Math.max(0, 0.6 - m.userData.t); m.scale.setScalar(1 + m.userData.t * 2); if (m.userData.t > 0.8) { sc.remove(m); m.geometry.dispose(); m.material.dispose(); m.userData.gone = true; } }
    for (let i = dust.length - 1; i >= 0; i--) if (dust[i].userData.gone) dust.splice(i, 1);
    flags.forEach((f, i) => (f.rotation.y = Math.sin(now / 400 + i) * 0.25));
    knot.rotation.z = Math.sin(now / 160) * 0.06;
    const D = fitD(); WIDE.p.set(0, 1.4 + D * 0.17, D);
    const meX = meK ? teams[meK.s].position.x + meK.av.position.x : 0;
    if (!intro && !result && meK && now < focusT) camTo = { p: new THREE.Vector3(meX + (meK.s ? 2.2 : -2.2), 1.9, 4.2), l: new THREE.Vector3(meX * 0.7, 1.1, 0) }; // vừa trả lời đúng: máy quay lại gần em đang kéo
    else if (!intro) camTo = result ? { p: new THREE.Vector3(ropeX + Math.sin(now / 2200) * 4, 2.6, D * 0.75), l: new THREE.Vector3(ropeX, 1.1, 0) } : { p: new THREE.Vector3(ropeX * 0.5, WIDE.p.y, D), l: new THREE.Vector3(ropeX * 0.6, 1.1, 0) };
    lift += (liftT - lift) * Math.min(1, dt * 3); if (lift > 0.002) cam.setViewOffset(w, h, 0, h * lift, w, h); else cam.clearViewOffset();
    camP.lerp(camTo.p, Math.min(1, dt * (intro ? 3 : 1.6))); camL.lerp(camTo.l, Math.min(1, dt * (intro ? 3 : 1.6)));
    shake = Math.max(0, shake - dt * 1.5);
    cam.position.copy(camP).add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0)); cam.lookAt(camL);
    rr.render(sc, cam);
  }
  raf = requestAnimationFrame(frame);

  // ---------- màn giới thiệu: đội Xanh → đội Đỏ → VS → 3, 2, 1, KÉO! ----------
  // lia máy quay dọc hàng đội Xanh (từ cuối hàng vào giữa) → đội Đỏ → VS → 3, 2, 1, KÉO! (≈12 giây, khớp giờ chờ của máy GV)
  const PAN = 3.6;
  function runIntro(now) {
    const t = (now - intro.t0) / 1000, step = t < PAN ? 0 : t < PAN * 2 ? 1 : t < PAN * 2 + 1.2 ? 2 : t < PAN * 2 + 5 ? 3 : 4;
    if (step !== intro.step) {
      intro.step = step; introEl.hidden = step === 4; introEl.className = 't3-intro s' + step;
      if (step < 2) {
        const s = step, list = kids[s];
        list.forEach((k) => (k.av.userData.pose = 'cheer')); kids[1 - s].forEach((k) => (k.av.userData.pose = 'pull')); intro.cheer = true;
        introEl.innerHTML = `<div class="t3-team" style="--c:${SIDES[s].c}"><small>${s ? 'Bên phải' : 'Bên trái'} · ${list.length} bạn</small><h2>${SIDES[s].e} ${SIDES[s].n}</h2><div class="t3-names">${list.map((k, i) => `<span style="animation-delay:${0.1 + i * (2.6 / Math.max(1, list.length))}s">${esc(k.p.name)}</span>`).join('')}</div></div>`;
        intro.sfx && intro.sfx('whoosh');
      }
      if (step === 2) { camTo = WIDE; intro.cheer = false; introEl.innerHTML = `<div class="t3-vs"><b style="--c:${SIDES[0].c}">${SIDES[0].n}</b><i>VS</i><b style="--c:${SIDES[1].c}">${SIDES[1].n}</b></div>`; shake = 0.35; intro.sfx && intro.sfx('star'); }
      if (step === 3) intro.n = -1;
      if (step === 4) { const r = intro.res; intro = null; r(); return; }
    }
    if (step < 2) { // máy quay trượt từ đầu hàng vào giữa sân, thấp ngang mặt các bạn
      const sign = step ? 1 : -1, u = Math.min(1, (t - step * PAN) / (PAN * 0.9)), e = u * u * (3 - 2 * u), x = sign * (half - 0.4 - e * (half - 1.8)) + teams[step].position.x;
      camTo = { p: new THREE.Vector3(x + sign * 2.4, 2.7, 9.5), l: new THREE.Vector3(x - sign * 2.4, 1.0, 0) };
      if (t - step * PAN < 0.05) { camP.copy(camTo.p); camL.copy(camTo.l); } // vào cảnh: cắt thẳng tới đầu hàng
    }
    if (step === 3) { const n = Math.min(3, Math.floor(t - PAN * 2 - 1.2)); if (n !== intro.n) { intro.n = n; introEl.innerHTML = `<div class="t3-cnt" key="${n}">${['3', '2', '1', 'KÉO!'][n]}</div>`; intro.sfx && intro.sfx(n === 3 ? 'star' : 'pop'); if (n === 3) { effort = [1, 1]; puff(0); puff(1); shake = 0.25; } } }
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  return {
    el: wrap,
    setTeams,
    intro(sfx) { return new Promise((res) => { intro = { t0: performance.now(), step: -1, res, sfx }; }); },
    lift(v) { liftT = v; }, // đẩy khung hình lên khi bảng câu hỏi che nửa dưới
    skipIntro() { if (intro) { const r = intro.res; intro = null; introEl.hidden = true; camTo = WIDE; r(); } },
    setRope(p) { const v = Math.max(-1, Math.min(1, +p || 0)) * GOAL; if (Math.abs(v - ropeT) > 0.01) { const s = v > ropeT ? 1 : 0; effort[s] = 1; puff(s); shake = 0.12; } ropeT = v; },
    pull(s) { effort[s] = 1; puff(s); },
    focusMe(ms = 1600) { focusT = performance.now() + ms; },
    playing: () => !!intro,
    end(win) { // win: 0 | 1 | null (hoà)
      result = { win }; for (let s = 0; s < 2; s++) for (const k of kids[s]) k.av.userData.pose = win === null ? 'clap' : s === win ? 'cheer' : 'sad';
    },
    dispose() { dead = true; cancelAnimationFrame(raf); for (const side of kids) for (const k of side) disposeAvatar(k.av); rr.dispose(); wrap.remove(); },
  };
}
