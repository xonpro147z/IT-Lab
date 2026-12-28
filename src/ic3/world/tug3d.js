// Sân kéo co 3D "Bãi Dây Thừng" (dựng lại ở 2.20 trên showkit.js): đội Xanh bên trái, đội Đỏ bên phải, dây lệch theo lượt trả lời đúng.
// setRope(p): p ∈ [-1, 1], dương = dây lệch về đội Đỏ (phải). intro() chạy màn giới thiệu 2 đội + đếm ngược. Thắng thua do máy thầy cô (lan.js) quyết định, ở đây chỉ vẽ.
import { createShow, createCrowd, many, geoOf, tintMat, drawTex, bake, THREE, calm, tierNow } from './showkit.js';

const SIDES = [{ n: 'Đội Xanh', c: '#0a84ff', k: '#0866c6' }, { n: 'Đội Đỏ', c: '#ff3b30', k: '#c22a21' }];
const GOAL = 3.2, HY = 0.94, LAT = 0.22, CAP = 40, PAN = 3.6; // GOAL: từ giữa sân tới vạch thắng; HY, LAT: dây cao bao nhiêu và cách người bao nhiêu (khớp tay của figpull)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createTug3D(host, { tier = tierNow(), duo = false } = {}) {
  const S = createShow(host, { cls: 'tug3d', tier, light: 'day', eye: [0, 5, 20], at: [0, 1.2, 0], fov: 40, span: 22 }, build), introEl = document.createElement('div'); introEl.className = 't3-intro'; introEl.hidden = true; S.el.appendChild(introEl);
  let ok = false, teams = [[], []], crowd, fanM, rope, knot, line, mats, posts, drums, half = 13, SP = 0.85, me = null, key = '', ropeX = 0, ropeT = 0, effort = [0, 0], result = null, intro = null, focusT = 0, camK = '', vel = 0, cheer = [0, 0], t = 0;
  const O = new THREE.Object3D(), col = new THREE.Color(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function build() {
    const { sc } = S, M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, ...o }), flat = (w, h, m, x, y, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), m); q.position.set(x, y, z); q.receiveShadow = true; sc.add(q); return q; };
    const sea = flat(500, 260, M('#2f9fb0', { roughness: 0.4 }), 0, -1.4, -120), beach = new THREE.Mesh(new THREE.CylinderGeometry(46, 52, 2, 48), M('#eed9a6')); beach.position.y = -1.08; beach.scale.z = 0.72; beach.receiveShadow = true; sea.receiveShadow = false; flat(500, 200, sea.material, 0, -1.42, 90);
    const hexT = drawTex(512, 512, (g) => { g.fillStyle = '#8fce72'; g.fillRect(0, 0, 512, 512); g.lineWidth = 7; for (let i = -1; i < 5; i++) for (let j = -1; j < 7; j++) { const x = i * 148 + (j & 1 ? 74 : 0), y = j * 85.3; g.beginPath(); for (let a = 0; a < 7; a++) g.lineTo(x + Math.sin((a * Math.PI) / 3) * 80, y + Math.cos((a * Math.PI) / 3) * 55); g.fillStyle = (i + j) % 3 ? '#95d478' : '#86c769'; g.fill(); g.strokeStyle = '#7fbf63'; g.stroke(); } }, { repeat: [6, 4] });
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(41, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: hexT, roughness: 1 })); lawn.scale.z = 0.7; lawn.position.y = -0.04; lawn.receiveShadow = true; sc.add(lawn);
    // đường kéo: cát, thảm màu của mỗi đội từ vạch thắng trở ra
    const sand = flat(1, 5.6, M('#dcb978'), 0, 0, 0), pit = flat(GOAL * 2, 5.6, M('#c79a5c'), 0, 0.012, 0); mats = SIDES.map((s, i) => { const m = flat(1, 4.6, M(s.c, { emissive: s.c, emissiveIntensity: 0 }), 0, 0.012, 0); m.userData.s = i ? 1 : -1; return m; }); mats.sand = sand; pit.receiveShadow = true; flat(0.14, 5.6, M('#fffaf0'), 0, 0.024, 0);
    // vạch thắng: vạch sáng kẻ ngang sân, hai cọc cờ hai đầu
    posts = SIDES.map((s, i) => { const x = (i ? 1 : -1) * GOAL, m = M(s.c, { emissive: s.c, emissiveIntensity: 0.4 }), g = new THREE.Group(); g.position.x = x; const a = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 5.6).rotateX(-Math.PI / 2), m); a.position.y = 0.03; g.add(a); for (const z of [-2.8, 2.8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, z < 0 ? 2.7 : 0.9, 12), M('#0d3f45', { roughness: 0.5 })); p.position.set(0, z < 0 ? 1.35 : 0.45, z); p.castShadow = tier > 1; const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), m); b.position.set(0, z < 0 ? 2.8 : 1.0, z); g.add(p, b); } const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8, 8, 1).translate((i ? 1 : -1) * 0.7, 0, 0), M(s.c, { side: THREE.DoubleSide })); f.position.set(0, 2.2, -2.8); g.add(f); g.userData = { m, f }; sc.add(g); return g; });
    { const tx = drawTex(1024, 160, (g) => { g.fillStyle = '#0d3f45'; g.fillRect(0, 0, 1024, 160); g.fillStyle = SIDES[0].c; g.fillRect(0, 0, 90, 160); g.fillStyle = SIDES[1].c; g.fillRect(934, 0, 90, 160); g.fillStyle = '#ffc53d'; g.font = '900 104px Grandstander, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HỘI KÉO CO', 512, 88); }), b = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.5), new THREE.MeshBasicMaterial({ map: tx })); b.position.set(0, 5.15, -9.35); sc.add(b); const fr = new THREE.Mesh(new THREE.BoxGeometry(10, 1.8, 0.3), M('#ffc53d', { roughness: 0.5 })); fr.position.set(0, 5.15, -9.55); sc.add(fr); for (const x of [-4.4, 4.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 5, 14), M('#e2604a')); p.position.set(x, 2.5, -9.6); p.castShadow = tier > 1; sc.add(p); } }
    const L = []; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) L.push(['tiers', null, s * (8.2 + k * 6.2), -0.1, -6.2]); for (const [x, z, k] of [[-27, -6, 1.1], [27, -6, 1.2]]) L.push(['globe', null, x, 0, z, 0.4, k]); L.push(['shell', null, 0, -2.4, -44, 0.4, 1.15], ['beacon', null, 34, -1, -34, 0, 1.3]);
    if (tier) for (let i = 0; i < 16; i++) { const x = -34 + i * 4.6; if (Math.abs(x) > 3) L.push([i % 4 === 1 ? 'blossom' : 'tree', null, x, -0.1, -13.5 - ((i * 7) % 5) * 0.9, i, 1.1 + (i % 3) * 0.25]); } S.add(L, { lod: tier > 1 ? 0 : 1 }); S.add([[-40, 20, -80, 3], [18, 26, -100, 3.6], [58, 18, -70, 2.4]].map(([x, y, z, k]) => ['cloud', null, x, y, z, x, k]), { lod: 1, shadow: false });
    drums = [-1, 1].map((s) => { const d = bake([['drum']], { lod: tier > 1 ? 0 : 1 }); d.position.set(s * 2.1, 0, -7.4); sc.add(d); return d; });
    // cổ động viên mỗi bên mặc màu đội mình, đứng dậy hò reo khi đội đang thắng thế
    fanM = ['figbody', 'figarm', 'figup', 'fighead', 'fighair'].map((n) => many(sc, geoOf(n, 2), 144, tintMat())); let i = 0; const SK = ['#ffe0c2', '#f6c9a0', '#c98d5c'], step = tier > 1 ? 1 : tier ? 2 : 4; fanM.at = []; for (const s of [0, 1]) for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c += 1) { if ((c + r) % step) continue; fanM.at.push([(s ? 1 : -1) * (8.2 + k * 6.2) + (c - 3.5) * 0.72, 0.42 + 1.1 * r, -6.3 - 1.35 * r, s, i * 1.7]); const top = c % 3 ? SIDES[s].c : '#fffaf0'; [top, top, top, SK[(c + r) % 3], (c + k) % 2 ? '#1b1b1f' : '#5b3a1e'].forEach((v, j) => fanM[j].setColorAt(i, col.set(v))); i++; } for (const m of fanM) m.count = i;
    // dây thừng xoắn và nơ ở giữa
    rope = new THREE.Group(); sc.add(rope); const twist = drawTex(64, 64, (g) => { g.fillStyle = '#d2ab6c'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#a87f45'; g.lineWidth = 9; for (let k = -1; k < 3; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(64, k * 32 + 32); g.stroke(); } }, { repeat: [2, 60] }); line = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1, 12), new THREE.MeshStandardMaterial({ map: twist, roughness: 0.9 })); line.rotation.z = Math.PI / 2; line.position.y = HY; line.castShadow = tier > 1; rope.add(line);
    knot = new THREE.Group(); knot.position.y = HY; const bow = M('#ffc53d', { roughness: 0.5 }); knot.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), bow)); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 12), bow); w.rotation.z = (s * Math.PI) / 2; w.position.x = s * 0.27; const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.03), bow); tail.position.set(s * 0.1, -0.4, 0.08); tail.rotation.z = s * 0.22; knot.add(w, tail); } rope.add(knot);
    crowd = createCrowd(S, { real: [1, 5, 12][tier], names: true, tug: true }); crowd.tagOn = (id) => { const s = crowd.D.get(id); return !!s && s.no < 8 && (s.no % 2 === 0 || SP > 0.8); }; S.onFrame(frame); ok = true; key = ''; setTeams(...teams); fans(0);
  }
  function setTeams(L, R) {
    teams = [L, R]; if (!ok) return; const k = JSON.stringify([L.map((p) => p.id), R.map((p) => p.id)]); if (k === key) return; key = k; const n = Math.max(L.length, R.length, 1); SP = n > 14 ? 0.56 : 0.85; half = 1.4 + (Math.min(n, CAP) - 1) * SP + 1.4;
    // cả lớp đứng một hàng dọc theo dây; hai đội xen kẽ trong danh sách để đội nào cũng có nhân vật thật. Em luôn có mặt trên sân
    const show = teams.map((t0) => { const a = t0.slice(0, CAP), i = t0.findIndex((p) => p.me); if (i >= CAP) a[CAP - 1] = t0[i]; return a; }), all = []; for (let i = 0; i < CAP; i++) for (const s of [0, 1]) if (show[s][i]) all.push([show[s][i], s, i]); const m = all.find((x) => x[0].me); me = m ? m[0].id : null;
    crowd.set(all.map(([p]) => [p.id, p.name, p.look]), me); for (const [p, s, i] of all) { const d = crowd.D.get(p.id); Object.assign(d, { side: s, no: i, bx: (s ? 1 : -1) * (1.4 + i * SP), z: s ? LAT : -LAT, y: 0, face: s ? -Math.PI / 2 : Math.PI / 2, jig: Math.random() * 6 }); d.ry = d.face; d.x = d.bx + ropeX; d.to = [d.x, 0, d.z]; if (d.av) d.av.userData.grip = { x: -LAT / 0.62, y: HY / 0.62 }; }
    line.scale.y = 2 * half + 3; line.material.map.repeat.y = (2 * half + 3) * 2.2; const w = Math.max(9, half - GOAL + 0.8); for (const q of mats) { q.scale.x = w; q.position.x = q.userData.s * (GOAL + w / 2); } mats.sand.scale.x = 2 * (GOAL + w) + 1.6; camK = '';
  }
  function fans(time) { fanM.at.forEach(([x, y, z, s, ph], i) => { const k = result ? (result.win === s ? 1 : result.win === null ? 0.6 : 0) : cheer[s], j = calm() ? 0 : Math.abs(Math.sin(time * 6.5 + ph)) * 0.34 * k, up = k > 0.35 + ((i * 7) % 5) * 0.1; O.position.set(x, y + j, z); O.rotation.set(0, 0, 0); O.scale.setScalar(0.92); O.updateMatrix(); for (const n of [0, 3, 4]) fanM[n].setMatrixAt(i, O.matrix); fanM[up ? 2 : 1].setMatrixAt(i, O.matrix); O.scale.setScalar(0.001); O.updateMatrix(); fanM[up ? 1 : 2].setMatrixAt(i, O.matrix); }); for (const m of fanM) m.instanceMatrix.needsUpdate = true; }
  function dust(s) { if (!ok) return; for (const d of crowd.D.values()) if (d.side === s && d.no < 10) S.sparks(d.x + (s ? 0.35 : -0.35), 0.12, d.z, '#ecd2a0', 2); }
  function frame(dt, time) {
    t = time; const prev = ropeX; ropeX += (ropeT - ropeX) * (1 - Math.exp(-dt * 2.2)); vel += ((ropeX - prev) / Math.max(dt, 1e-3) - vel) * Math.min(1, dt * 8); rope.position.x = ropeX; if (intro) runIntro();
    for (let s = 0; s < 2; s++) { effort[s] = Math.max(0, effort[s] - dt * 0.6); const push = (s ? vel > 0.05 : vel < -0.05) ? 0.5 : 0, k = Math.min(1, effort[s] + push), lead = Math.max(0, (s ? 1 : -1) * ropeX) / GOAL; cheer[s] += (Math.max(k * 0.9, lead > 0.6 ? 0.7 : 0.12) - cheer[s]) * Math.min(1, dt * 3); mats[s].material.emissiveIntensity = k * 0.45; posts[s].userData.m.emissiveIntensity = 0.35 + (lead > 0.65 && !calm() ? 0.5 + Math.sin(t * 7) * 0.4 : 0); posts[s].userData.f.rotation.y = calm() ? 0 : Math.sin(t * 2.4 + s) * 0.28; effort['k' + s] = k; }
    for (const d of crowd.D.values()) {
      const k = effort['k' + d.side], s = d.side, w = result && result.win; d.x = d.bx + ropeX; d.to = [d.x, 0, d.z]; d.y = 0;
      if (result || (intro && intro.hi === s)) { d.pose = result ? (w === null ? 'clap' : w === s ? 'cheer' : 'sad') : 'cheer'; d.lean = (d.lean || 0) * (1 - Math.min(1, dt * 6)); if (result && !(w === null)) d.face = s ? -0.5 : 0.5; }
      else { d.pose = 'pull'; d.lean = 0.3 + k * 0.14 + (calm() ? 0 : Math.sin(t * (5 + k * 7) + d.jig) * (0.015 + k * 0.03)); d.face = s ? -Math.PI / 2 : Math.PI / 2; } if (d.av) d.av.userData.pullK = k;
    }
    crowd.update(dt); knot.rotation.x = calm() ? 0 : Math.sin(t * 6) * 0.12; const b = cheer[0] + cheer[1]; drums.forEach((d, i) => d.scale.setScalar(1 + (calm() ? 0 : Math.max(0, Math.sin(t * 9 + i * Math.PI)) * 0.05 * Math.min(1, b)))); fans(t); shoot();
  }
  // máy quay: thấy đủ hai đội; em vừa trả lời đúng thì lại gần em; kết quả thì về phía đội thắng
  function shoot() {
    if (intro) return; const d = me && crowd.D.get(me), near = d && !result && performance.now() < focusT, k = result ? 'end' : near ? 'me' : 'all' + (duo ? ropeT.toFixed(1) : ''); if (k === camK) return; camK = k; const w = 2 * (half + 0.6);
    if (near) return S.go([d.x + (d.side ? -2.6 : 2.6), 2.4, 6.2], [d.x, 1.1, 0], 0.8, { sw: 0.3 }); if (result) { const c = result.win === null ? 0 : (result.win ? 1 : -1) * Math.min(half * 0.5, 6); return duo ? S.go([c * 0.4, 2.3, 7.4], [c * 0.6 + ropeT * 0.6, 1.3, 0], 1.4, { wide: 7.5 }) : S.go([c * 0.55, 3.2, 11.5], [c, 1.7, -1.4], 1.8, { wide: 15 }); } duo ? S.go([ropeT * 0.6, 2.5, 8.8], [ropeT * 0.6, 1.55, 0], 1, { wide: 8.6, sw: 0.4 }) : S.go([0, 4.4, 17], [0, 2.3, -0.6], 1.6, { wide: w });
  }
  // ---------- màn giới thiệu: lia hàng đội Xanh → đội Đỏ → hai đội → 3, 2, 1, Kéo! (khoảng 12 giây, khớp giờ chờ của máy thầy cô) ----------
  function runIntro() {
    const q = (performance.now() - intro.t0) / 1000, step = q < PAN ? 0 : q < PAN * 2 ? 1 : q < PAN * 2 + 1.2 ? 2 : q < PAN * 2 + 5 ? 3 : 4, sfx = (n) => intro.sfx && intro.sfx(n);
    if (step !== intro.step) {
      intro.step = step; introEl.hidden = step === 4; introEl.className = 't3-intro s' + step;
      if (step < 2) { const L = teams[step], g = step ? 1 : -1, far = Math.max(3, half - 2.5); intro.hi = step; S.go([g * (far + 1.5), 2.7, 8.2], [g * far, 1.1, 0], 0.01); intro.pan = [[g * 4.2, 2.7, 8.2], [g * 3.2, 1.1, 0]]; introEl.innerHTML = `<div class="t3-team" style="--c:${SIDES[step].k}"><h2>${SIDES[step].n}</h2><small>${L.length} bạn</small><div class="t3-names">${L.map((p, i) => `<span style="animation-delay:${0.1 + i * (2.4 / Math.max(1, L.length))}s">${esc(p.name)}</span>`).join('')}</div></div>`; sfx('whoosh'); }
      if (step === 2) { intro.hi = -1; S.go([0, 4.4, 17], [0, 2.3, -0.6], 1.1, { wide: 2 * (half + 0.6) }); introEl.innerHTML = `<div class="t3-vs"><b style="--c:${SIDES[0].k}">${SIDES[0].n}</b><b style="--c:${SIDES[1].k}">${SIDES[1].n}</b></div>`; sfx('star'); }
      if (step === 3) intro.n = -1; if (step === 4) { const r = intro.res; intro = null; camK = duo ? '' : 'all'; r(); return; }
    }
    if (step < 2 && intro.pan && q - step * PAN > 0.05) { S.go(intro.pan[0], intro.pan[1], PAN * 0.9); intro.pan = null; }
    if (step === 3) { const n = Math.min(3, Math.floor(q - PAN * 2 - 1.2)); if (n !== intro.n) { intro.n = n; introEl.innerHTML = `<div class="t3-cnt">${['3', '2', '1', 'Kéo!'][n]}</div>`; sfx(n === 3 ? 'star' : 'pop'); if (n === 3) { effort[0] = effort[1] = 1; dust(0); dust(1); S.shake(0.2); } } }
  }
  return {
    el: S.el, show: S, setTeams, playing: () => !!intro, lift: (v, x) => S.lift(v, x), info: S.info,
    intro(sfx) { return new Promise((res) => { S.ready.then(() => { intro = { t0: performance.now(), step: -1, res, sfx, hi: -1 }; }, res); }); },
    skipIntro() { if (intro) { const r = intro.res; intro = null; introEl.hidden = true; camK = ''; r(); } },
    setRope(p) { const v = Math.max(-1, Math.min(1, +p || 0)) * GOAL; if (Math.abs(v - ropeT) > 0.01) { const s = v > ropeT ? 1 : 0; effort[s] = 1; dust(s); S.shake(0.08); } ropeT = v; },
    pull(s) { effort[s] = 1; dust(s); }, focusMe(ms = 1600) { focusT = performance.now() + ms; },
    end(win) { if (result) return; result = { win }; S.ready.then(() => { S.mood('win'); const x = win === null ? 0 : (win ? 1 : -1) * 5; S.party(x - 3, 6, 0, 60); S.party(x + 3, 6, 0, 60); }, () => {}); }, // win: 0 Xanh, 1 Đỏ, null hoà
    reset() { if (!result) return; result = null; camK = ''; S.mood('day'); },
    dispose() { S.dispose(); },
  };
}
