// Khung sân khấu dùng chung cho các trò thi (Rung chuông vàng, Đua xe kiến thức): ánh sáng theo lúc, máy quay, màn LED, đèn rọi, đám đông, chữ nổi, pháo giấy.
// Dựng trên minikit.js nên dùng lại một bộ vẽ cho mọi trò, không tạo WebGLRenderer mới.
import * as THREE from 'three';
import { scene, loadSet, many, bake, geoOf, tintMat, puffs, confetti, drawTex } from './minikit.js';
import { autoRes } from './perf.js';
import { stillFx } from './gamefx.js';
import { makeAvatar, animate, disposeAvatar } from './avatar.js';

// giảm chuyển động do người dùng chọn (máy yếu vẫn được chuyển động nhẹ); hỏi lại mỗi 2 giây
let stillV = false, stillT = -1e9; export const calm = () => { const n = performance.now(); if (n - stillT > 2000) { stillT = n; stillV = stillFx(); } return stillV; };
export { bake, many, geoOf, tintMat, drawTex, THREE };
// mức hình: 0 máy rất yếu, 1 thấp, 2 đủ
export const tierNow = () => (globalThis.THL_TINY ? 0 : globalThis.THL_LOW ? 1 : 2);
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2), V3 = (a) => new THREE.Vector3(...a);
// mỗi lúc trong trận một bộ đèn: [trời trên, trời dưới, sáng đều, mặt đất hắt, nắng, đèn rọi, độ đậm đèn rọi]
const LIGHT = {
  day: ['#3aa6d8', '#ffe9c4', 1.75, '#d9c39a', ['#fff0d0', 2.5], '#ffe9a8', 0.0],
  ask: ['#0e4a5c', '#6fb8b0', 1.25, '#a99468', ['#ffeccc', 1.9], '#ffe7a3', 0.2],
  good: ['#16707a', '#bfe8c6', 1.6, '#cdbb8c', ['#fff3cf', 2.4], '#c9ffe6', 0.13],
  win: ['#d9743c', '#ffe2a0', 1.7, '#e2b873', ['#ffdc9a', 2.7], '#ffd257', 0.1],
};
const label = (txt, bg, fg) => { const t = drawTex(256, 64, (g) => { g.font = '800 34px Nunito, system-ui, sans-serif'; const w = Math.min(250, g.measureText(txt).width + 34); g.fillStyle = bg; g.beginPath(); g.roundRect((256 - w) / 2, 6, w, 52, 26); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 34, 226); }); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
export const shortName = (n) => String(n || '').trim().split(/\s+/).pop().slice(0, 12);

// host: phần tử chứa. build(show) chạy khi mô hình đã tải xong
export function createShow(host, { cls = '', fov = 38, light = 'day', sets = ['show', 'mini'], tier = tierNow(), eye = [0, 9, 22], at = [0, 2, 0], span = 22, lights = null, fog = [60, 230], wide = false } = {}, build) {
  const LT = lights ? { ...LIGHT, ...lights } : LIGHT; // wide: sân rộng, bóng đổ đi theo điểm đang nhìn
  const el = document.createElement('div'); el.className = 'sh3 ' + cls; host.appendChild(el);
  const V = scene(el, { sky: LT[light].slice(0, 2), fog, sunDir: [-13, 24, 15], span, shadow: tier > 0 }), { sc, cam, sun, r } = V, hemi = sc.children.find((o) => o.isHemisphereLight), dome = sc.userData.dome.material.uniforms; cam.fov = fov; cam.updateProjectionMatrix();
  const res = autoRes(r, { max: tier > 1 ? 1.5 : 1, low: tier < 2, onShadow: (v) => { sun.castShadow = v && tier > 1; } }), F = [], T = { set: null, k: 1 }, c = new THREE.Color();
  // ---------- máy quay ----------
  const P = V3(eye), L = V3(at), A = { p: P.clone(), l: L.clone() }, B = { p: P.clone(), l: L.clone() }; let ct = 1, cd = 1, lift = 0, liftT = 0, side = 0, sideT = 0, shake = 0, follow = null, sway = 1, fitW = 0;
  // go(điểm đặt máy, điểm nhìn, giây). wide: bề ngang tối thiểu phải thấy (mét) ở điểm nhìn, màn hẹp thì lùi máy
  function go(p, l, sec = 1.4, { wide = 0, sw = 1 } = {}) { A.p.copy(P); A.l.copy(L); B.p.set(...p); B.l.set(...l); fitW = wide; sway = sw; ct = 0; cd = calm() ? 0.01 : Math.max(0.01, sec); }
  const seq = { L: [], t: 0 }; // chuỗi cảnh: [[p, l, giây chuyển, giây dừng], …]
  function play(L0, o) { seq.L = L0.slice(); seq.t = 0; seq.o = o; nextShot(); }
  function nextShot() { const s = seq.L.shift(); if (!s) return; go(s[0], s[1], s[2], { ...seq.o, ...s[4] }); seq.t = s[2] + (s[3] || 0); }
  // ---------- đèn ----------
  const cur = { a: new THREE.Color(), b: new THREE.Color(), g: new THREE.Color(), s: new THREE.Color(), m: new THREE.Color(), h: 0, i: 0, o: 0 }, lit = (n, k) => { const q = LT[n]; cur.a.lerp(c.set(q[0]).convertLinearToSRGB(), k); cur.b.lerp(c.set(q[1]).convertLinearToSRGB(), k); cur.g.lerp(c.set(q[3]), k); cur.s.lerp(c.set(q[4][0]), k); cur.m.lerp(c.set(q[5]), k); cur.h += (q[2] - cur.h) * k; cur.i += (q[4][1] - cur.i) * k; cur.o += (q[6] - cur.o) * k; };
  let mood = light; lit(light, 1);
  let beams = null, beamAt = []; const O = new THREE.Object3D();
  function lamps(list) { if (tier < 2) return; beamAt = list; const cone = new THREE.ConeGeometry(1, 1, 24, 1, true).translate(0, -0.5, 0), y = cone.attributes.position, k = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) k.fill(y.getY(i) > -0.5 ? 1 : 0, i * 3, i * 3 + 3); cone.setAttribute('color', new THREE.BufferAttribute(k, 3)); /* sáng ở đèn, tắt dần về phía sàn */ beams = many(sc, cone, list.length, new THREE.MeshBasicMaterial({ color: '#fff', vertexColors: true, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); beams.renderOrder = 5; }
  // ---------- hạt ----------
  let paper = null, spark = null; const bits = () => { if (!paper) { paper = puffs(sc, tier > 1 ? 180 : 70, { geo: new THREE.BoxGeometry(1, 0.1, 0.6), g: 6, drag: 1.1, spin: 5 }); spark = puffs(sc, tier > 1 ? 90 : 30, { geo: new THREE.OctahedronGeometry(1), g: 7 }); } };
  const S = {
    el, sc, cam, tier, V, go, play, shake: (v = 0.25) => { if (!calm()) shake = v; }, mood: (n) => { mood = n; }, lamps, onFrame: (f) => F.push(f), follow: (f) => { follow = f; }, lift: (v, x = 0) => { liftT = v; sideT = x; },
    party(x, y, z, n = 70) { bits(); confetti(paper, x, y, z, calm() ? 12 : n); }, sparks(x, y, z, col, n = 14) { if (calm()) return; bits(); for (let i = 0; i < n; i++) spark.emit(x, y, z, (Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6, 0.09, 0.7, col); },
    add(L0, o) { const m = bake(L0, o); sc.add(m); return m; }, info: () => ({ calls: r.info.render.calls, tris: r.info.render.triangles, geo: r.info.memory.geometries, tex: r.info.memory.textures, pr: r.getPixelRatio(), ms: +avg.toFixed(1), tier }), ready: null, dead: false,
    step(dt, skip) { frame(last + dt * 1000, skip ? 2 : 1); }, dispose() { S.dead = true; cancelAnimationFrame(raf); for (const f of S.off) f(); V.dispose(); el.remove(); }, off: [],
  };
  let raf = 0, last = performance.now(), avg = 16.7, clock = 0; const look = new THREE.Vector3(), eyeP = new THREE.Vector3();
  function frame(now, manual) {
    if (S.dead) return; if (!manual) { raf = requestAnimationFrame(frame); if (S.fix) return; res(now); } const raw = now - last, rt = Math.min(1, Math.max(0, raw / 1000)), dt = Math.min(0.1, rt); last = now; if (raw > 0 && raw < 1000) avg += (raw - avg) * 0.05; clock += dt;
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    lit(mood, 1 - Math.exp(-dt * 2.2)); dome.a.value.copy(cur.a); dome.b.value.copy(cur.b); sc.fog.color.copy(c.copy(cur.b).convertSRGBToLinear()); sc.background.copy(sc.fog.color); hemi.intensity = cur.h; hemi.groundColor.copy(cur.g); sun.intensity = cur.i; sun.color.copy(cur.s);
    if (beams) { beams.material.color.copy(cur.m); beams.material.opacity = cur.o; const s = calm() ? 0 : 1; beamAt.forEach(([x, y, z, tx, tz, R], i) => { const q = tx + Math.sin(clock * 0.5 + i * 1.7) * 1.6 * s, u = tz + Math.cos(clock * 0.43 + i) * 1.2 * s; O.position.set(x, y, z); O.scale.set(1, 1, 1); O.lookAt(q, 0, u); O.rotateX(-Math.PI / 2); const d = Math.hypot(q - x, y, u - z); O.scale.set(R, d, R); O.updateMatrix(); beams.setMatrixAt(i, O.matrix); }); beams.instanceMatrix.needsUpdate = true; }
    for (const f of F) f(dt, clock); if (paper) { paper.step(dt); spark.step(dt); } V.step(dt);
    if (seq.t > 0) { seq.t -= rt; if (seq.t <= 0) nextShot(); }
    if (ct < 1) { ct = Math.min(1, ct + rt / cd); const k = ease(ct); P.lerpVectors(A.p, B.p, k); L.lerpVectors(A.l, B.l, k); }
    if (follow) { const q = follow(dt); if (q) { const k = 1 - Math.exp(-dt * 5); P.lerp(q.p, k); L.lerp(q.l, k); ct = 1; } }
    eyeP.copy(P); look.copy(L); if (fitW) { const need = fitW / 2 / (Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), d = eyeP.distanceTo(look); if (need > d) eyeP.sub(look).multiplyScalar(need / d).add(look); }
    if (!calm()) { eyeP.x += Math.sin(clock * 0.23) * 0.35 * sway; eyeP.y += Math.sin(clock * 0.31) * 0.12 * sway; if (shake > 0.002) { eyeP.x += (Math.random() - 0.5) * shake; eyeP.y += (Math.random() - 0.5) * shake; shake *= Math.exp(-dt * 6); } }
    lift += (liftT - lift) * (1 - Math.exp(-dt * 4)); side += (sideT - side) * (1 - Math.exp(-dt * 4)); if (lift > 0.002 || side > 0.002) cam.setViewOffset(w, h, w * side, h * lift, w, h); else if (cam.view) cam.clearViewOffset();
    cam.position.copy(eyeP); cam.lookAt(look); if (manual !== 2) V.draw(wide ? look.clone() : new THREE.Vector3(look.x * 0.5, 0, look.z * 0.5));
  }
  S.ready = Promise.all(sets.map(loadSet)).then(() => { if (S.dead) return; build(S); last = performance.now(); raf = requestAnimationFrame(frame); }); return S;
}

// ---------- đám đông: vài bạn đầu là nhân vật thật, còn lại là hình vẽ gộp (4 lượt vẽ cho cả lớp) ----------
const K = 0.62, UNI = ['uniform', 'chef', 'doctor'];
export function createCrowd(S, { real = [0, 4, 10][S.tier], names = false, max = 80, parent = S.sc, drive = false, tug = false } = {}) {
  const M = [drive ? 'figseat' : 'figbody', tug ? 'figpull' : 'figarm', 'figup', 'fighead', 'fighair'].map((n) => many(S.sc, geoOf(n, S.tier > 1 ? 0 : 1), max, tintMat(), S.tier > 1)), [body, arm, up, head, hair] = M, O = new THREE.Object3D(), col = new THREE.Color(), D = new Map(); let order = [], key = '', me = null, t = 0;
  for (const m of M) { m.count = 0; for (let i = 0; i < max; i++) m.setColorAt(i, col.set('#fff')); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc53d' })); ring.visible = false; S.sc.add(ring);
  const drop = (s) => { if (s.av) { parent.remove(s.av); disposeAvatar(s.av); s.av = null; } if (s.tag) { S.sc.remove(s.tag); s.tag.material.map.dispose(); s.tag.material.dispose(); s.tag = null; } };
  const put = (m, i, s, y, k = 1, rx = 0) => { O.position.set(s.x, y, s.z); O.rotation.set(rx - (s.lean || 0), s.ry, 0, 'YXZ'); O.scale.setScalar(k); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  S.off.push(() => { for (const s of D.values()) drop(s); });
  return {
    D, get order() { return order; }, get me() { return me; },
    set(list, mine) { // list: [[mã, tên, bộ đồ]]
      const k = JSON.stringify([list, mine]); if (k === key) return false; key = k; me = mine; list = list.slice(0, max); const ids = new Set(list.map((x) => x[0])); for (const [id, s] of D) if (!ids.has(id)) { drop(s); D.delete(id); } order = list.map((x) => x[0]);
      const mi = order.indexOf(mine), want = new Set(order.filter((_, i) => i < real - (mi >= real ? 1 : 0))); if (mine) want.add(mine);
      list.forEach(([id, name, look], i) => {
        let s = D.get(id); const L = look || {}, lk = JSON.stringify(L); if (s && s.lk !== lk) { drop(s); s.lk = lk; } if (!s) D.set(id, (s = { id, lk, x: 0, y: 0, z: 0, ry: 0, to: null, via: [], pose: 'idle', face: 0, fresh: true, seed: Math.random() * 6 })); s.i = i; s.name = name; s.look = L;
        if (want.has(id) && !s.av) { s.av = makeAvatar({ ...L, ride: 'none', aura: 'none' }, name); s.av.scale.setScalar(K); parent.add(s.av); } else if (!want.has(id) && s.av) drop(s);
        if ((names || id === mine) && !s.tag) { s.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: id === mine ? label('Em', '#ffc53d', '#3b2600') : label(shortName(name), 'rgba(13,63,69,.94)', '#ffffff'), depthTest: false })); { const k = list.length > 24 && id !== mine ? 1.25 : 1.7; s.tag.scale.set(k, k / 4, 1); } s.tag.renderOrder = id === mine ? 8 : 7; S.sc.add(s.tag); }
        const top = UNI.includes(L.top) ? '#ffffff' : L.topColor || '#4a90d9'; for (const [m, v] of [[body, top], [arm, top], [up, top], [head, L.skin || '#f6c9a0'], [hair, L.hairColor || '#1b1b1f']]) m.setColorAt(i, col.set(v));
      }); for (const m of M) { m.count = order.length; m.instanceColor.needsUpdate = true; } return true;
    },
    // đưa một bạn tới chỗ mới. via: các điểm phải đi qua; snap: đặt thẳng, không đi
    move(id, to, { via = [], face = 0, snap = false } = {}) { const s = D.get(id); if (!s) return; s.face = face; s.via = snap || calm() ? [] : via.map((v) => v.slice()); s.to = to; if (snap || calm()) { [s.x, s.y, s.z] = to; s.ry = face; } s.fresh = false; },
    at(id, p) { const s = D.get(id); if (s) [s.x, s.y, s.z] = p; }, pose(id, p) { const s = D.get(id); if (s) s.pose = p; }, hide(id, v) { const s = D.get(id); if (s) s.hid = v; }, tagOn: null,
    update(dt) {
      t += dt; const still = calm(); let i = -1; ring.visible = false;
      for (const id of order) {
        const s = D.get(id); i++; const g = s.via[0] || s.to || [s.x, s.y, s.z], dx = g[0] - s.x, dz = g[2] - s.z, d = Math.hypot(dx, dz), go = d > 0.04;
        if (go) { const v = Math.min(d, dt * (3.6 + Math.min(5, d * 0.35))); s.x += (dx / d) * v; s.z += (dz / d) * v; s.y += (g[1] - s.y) * Math.min(1, v / d + dt * 3); if (d - v < 0.25 && s.via.length) s.via.shift(); } else if (s.via.length) s.via.shift(); else s.y += (g[1] - s.y) * Math.min(1, dt * 10);
        let a = (go ? Math.atan2(dx, dz) : s.face) - s.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); s.ry += a * Math.min(1, dt * 10); s.go = go; const jump = !go && s.pose === 'cheer' && !still ? Math.abs(Math.sin(t * 5.5 + s.seed)) * 0.26 : go ? Math.abs(Math.sin(t * 12 + s.seed)) * 0.07 : 0, high = !go && (s.pose === 'cheer' || s.pose === 'clap');
        if (s.av) { const u = s.av.userData; s.av.visible = !s.hid; u.speed = go ? 1 : 0; u.pose = go ? 'idle' : s.pose; s.av.position.set(s.x, s.y, s.z); s.av.rotation.y = s.ry; animate(s.av, dt); for (const m of M) put(m, i, s, -60, 0.001); }
        else { const h = s.hid ? 0.001 : 1, y = s.y + jump, nod = s.pose === 'sad' && !go ? 0.16 : 0; put(body, i, s, y, h); put(arm, i, s, y, high || s.hid || drive ? 0.001 : 1); put(up, i, s, y, high && !s.hid ? 1 : 0.001); put(head, i, s, y, h, nod); put(hair, i, s, y, h, nod); }
        if (s.tag) { s.tag.visible = !s.hid && (id === me || !this.tagOn || this.tagOn(id)); s.tag.position.set(s.x, s.y + (id === me ? 2.35 : 2.12) + jump, s.z); } if (id === me && !s.hid) { ring.visible = true; ring.position.set(s.x, s.y + 0.05, s.z); }
      }
      for (const m of M) m.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------- màn LED: vẽ lại bằng canvas chỉ khi nội dung đổi ----------
export function createLed(S, w, h, pw = 1240) {
  const c = document.createElement('canvas'); c.width = S.tier ? pw : pw / 2; c.height = Math.round((c.width * h) / w); const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); S.sc.add(m); let key = null; const W = pw, H = (pw * h) / w, F = 'Nunito, system-ui, sans-serif';
  const U = {
    // chữ tự xuống dòng và tự thu nhỏ cho vừa khung
    text(s, x, y, bw, bh, { size = 64, min = 26, weight = 800, color = '#ffffff', align = 'center' } = {}) { let L, z = size; for (; z >= min; z -= 3) { g.font = `${weight} ${z}px ${F}`; L = []; let q = ''; for (const word of String(s).replace(/\s+/g, ' ').split(' ')) { const n = q ? q + ' ' + word : word; if (g.measureText(n).width > bw && q) { L.push(q); q = word; } else q = n; } L.push(q); if (L.length * z * 1.22 <= bh && L.every((l) => g.measureText(l).width <= bw)) break; } const lh = Math.max(min, z) * 1.22, n = Math.max(1, Math.floor(bh / lh)); if (L.length > n) { L = L.slice(0, n); L[n - 1] = L[n - 1].replace(/.{2}$/, '') + '…'; } g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; L.forEach((l, i) => g.fillText(l, x, y + (i - (L.length - 1) / 2) * lh)); },
    pill(s, x, y, bg, fg, size = 34) { g.font = `800 ${size}px ${F}`; const w0 = g.measureText(s).width + size * 1.3; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w0 / 2, y - size * 0.86, w0, size * 1.72, size); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + 2); },
    bar(x, y, w0, h0, k, bg, fg) { g.fillStyle = bg; g.beginPath(); g.roundRect(x, y, w0, h0, h0 / 2); g.fill(); if (k > 0.01) { g.fillStyle = fg; g.beginPath(); g.roundRect(x, y, Math.max(h0, w0 * k), h0, h0 / 2); g.fill(); } }, W, H, g,
  };
  return { mesh: m, show(k, f, bg = '#0a3138') { if (k === key) return; key = k; g.setTransform(c.width / W, 0, 0, c.width / W, 0, 0); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = 0.07; g.strokeStyle = '#fff'; g.lineWidth = 5; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { g.beginPath(); for (let a = 0; a < 7; a++) g.lineTo(i * 156 + (j % 2) * 78 + Math.sin((a * Math.PI) / 3) * 88, j * 136 + Math.cos((a * Math.PI) / 3) * 88); g.stroke(); } g.restore(); f(U); t.needsUpdate = true; } };
}
