// 🌸 Vườn hoa Biển Xanh (sau Dãy B, C) – đồng cỏ hoa lộng gió để học sinh ra thư giãn.
// Cảm hứng game "Flower": cỏ cao lay theo gió, mảng hoa dại nhiều màu, cánh hoa bay theo gió, đom đóm buổi tối.
// Cỏ/hoa dại/cánh hoa đều tính chuyển động trên GPU (InstancedMesh + shader) → CPU gần như không tốn gì.
// Đi qua cỏ, cỏ và cánh hoa rẽ ra quanh nhân vật.
import * as THREE from 'three';
import { makeFountain, makeTree, pavingMat } from './nature.js';

const CX = 146, I = { x: 146, z: -226 }, R = 67, ZT = -249.2, X0 = 82, X1 = 210, ZB = -294;
const inMeadow = (x, z) => z < ZT && x > X0 && x < X1 && Math.hypot(x - I.x, z - I.z) < R;
const M = new Map(), mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!M.has(k)) M.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })); return M.get(k); };
const mk = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const noise = (x, z) => Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * 0.5 + Math.sin(z * 0.13 - x * 0.05) * 0.5; // mảng màu mềm

// gió chung cho cỏ + hoa dại: lệch theo bình phương độ cao, rẽ ra quanh người chơi
const WU = { uT: { value: 0 }, uP: { value: new THREE.Vector3(0, -99, 0) } };
function windy(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = WU.uT; s.uniforms.uP = WU.uP;
    s.vertexShader = 'uniform float uT; uniform vec3 uP;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      float hh = max(mvPosition.y, 0.0); vec2 wp = mvPosition.xz;
      float w = sin(uT * 1.25 + wp.x * 0.16 + wp.y * 0.07) * 0.55 + sin(uT * 2.9 + wp.x * 0.47 - wp.y * 0.31) * 0.2 + 0.4;
      vec2 off = vec2(w, w * 0.35) * hh * hh * 0.5;
      vec2 dp = wp - uP.xz; float dd = length(dp);
      off += dp / max(dd, 0.001) * max(0.0, 1.7 - dd) * hh * 0.85;
      mvPosition.xz += off; mvPosition.y -= dot(off, off) * 0.35;
      mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => 'thl-windy';
  return m;
}

// hạt bay trôi theo gió trong hộp cố định của vườn: cánh hoa (ban ngày) / đom đóm (ban đêm)
function floaters(n, o) {
  const r = rng(o.seed || 7), geo = new THREE.BufferGeometry(), sd = new Float32Array(n * 4), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { sd.set([r() * (X1 - X0), 0.3 + r() * o.h, ZB + r() * (ZT - ZB), 0.6 + r() * 0.8], i * 4); c.set(o.colors[i % o.colors.length]); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(sd, 4)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const U = { uT: WU.uT, uP: WU.uP, uX: { value: new THREE.Vector2(X0, X1 - X0) }, uSp: { value: o.speed }, uSz: { value: o.size }, uPR: { value: 1 }, uOp: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexColors: true, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec4 seed; uniform float uT, uSp, uSz, uPR; uniform vec2 uX; uniform vec3 uP; varying vec3 vC; varying float vA, vR;
      void main() { vC = color; float k = seed.w, id = seed.x * 0.37 + seed.z * 0.71;
        float u = mod(seed.x + uT * uSp * k, uX.y);
        vec3 p = vec3(uX.x + u, seed.y + sin(uT * 1.1 * k + id * 2.0) * 0.7, seed.z + sin(uT * 0.6 * k + id) * 1.6);
        vec2 d = p.xz - uP.xz; float dd = length(d), push = max(0.0, 3.2 - dd);
        p.xz += d / max(dd, 0.001) * push * 0.9; p.y += push * 0.5;   // cánh hoa xoáy lên khi em chạy qua
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float z = -mv.z;
        gl_PointSize = min(uSz * uPR * 600.0 / max(z, 0.1), 26.0 * uPR);
        vR = uT * k * 1.7 + id * 5.0; vA = smoothstep(0.0, 6.0, u) * smoothstep(uX.y, uX.y - 6.0, u) * smoothstep(1.2, 3.0, z); }`,
    fragmentShader: o.add
      ? `uniform float uOp; varying vec3 vC; varying float vA, vR; void main() { float d = length(gl_PointCoord - 0.5); float g = smoothstep(0.5, 0.0, d), a = (g * 0.55 + smoothstep(0.16, 0.0, d)) * vA * uOp * (0.55 + 0.45 * sin(vR * 2.3)); if (a < 0.01) discard; gl_FragColor = vec4(vC * a * 1.6, a); }`
      : `uniform float uOp; varying vec3 vC; varying float vA, vR; void main() { vec2 q = gl_PointCoord - 0.5; float cs = cos(vR), sn = sin(vR); q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
          float d = length(vec2(q.x * 2.3, q.y + q.x * q.x * 1.5)); float a = smoothstep(0.5, 0.38, d) * vA * uOp; if (a < 0.02) discard; gl_FragColor = vec4(vC * (0.85 + 0.3 * (0.5 - q.y)), a); }` });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false;
  return { pts, U };
}

export function buildBackGarden(root, W, opt = {}) {
  const GZ = opt.GZ, low = !!opt.low, tiny = !!opt.tiny, r = rng(4242), K = tiny ? 0.25 : low ? 0.45 : 1;
  const meadow = new THREE.Group(); root.add(meadow); let swing = null; const dense = []; // [InstancedMesh, số gốc] – máy giật thì vẽ bớt
  // ---- lưới ô 0.5 m: đánh dấu chỗ không mọc cỏ (lối đi, bồn, hồ, ghế...) ----
  const GW = Math.ceil((X1 - X0) * 2), GH = Math.ceil((ZT - ZB) * 2), block = new Uint8Array(GW * GH);
  const stamp = (x, z, rad) => { for (let gx = Math.floor((x - rad - X0) * 2); gx <= (x + rad - X0) * 2; gx++) for (let gz = Math.floor((z - rad - ZB) * 2); gz <= (z + rad - ZB) * 2; gz++) if (gx >= 0 && gz >= 0 && gx < GW && gz < GH && Math.hypot(X0 + gx / 2 - x, ZB + gz / 2 - z) <= rad) block[gz * GW + gx] = 1; };
  const free = (x, z) => { const gx = Math.floor((x - X0) * 2), gz = Math.floor((z - ZB) * 2); return gx >= 0 && gz >= 0 && gx < GW && gz < GH && !block[gz * GW + gx]; };
  for (const b of opt.beds || []) for (const dx of [-1.3, 0, 1.3]) stamp(b.x + dx, b.z, 1.6);

  // ---- nền đồng cỏ xanh mát (phủ lên nền đảo) ----
  {
    const g = new THREE.PlaneGeometry(X1 - X0, ZT - ZB + 3, Math.ceil((X1 - X0) / 1.5), Math.ceil((ZT - ZB + 3) / 1.5)).rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (ZT + 3 + ZB) / 2);
    const P = g.attributes.position, C = new Float32Array(P.count * 3), a = new THREE.Color('#4f8f45'), b = new THREE.Color('#7cb552'), c = new THREE.Color();
    for (let k = 0; k < P.count; k++) { c.copy(a).lerp(b, 0.5 + noise(P.getX(k), P.getZ(k)) * 0.5); c.toArray(C, k * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const ix = g.index.array, keep = [];
    const ok = (k) => P.getZ(k) < ZT + 2.4 && Math.hypot(P.getX(k) - I.x, P.getZ(k) - I.z) < R + 1.5;
    for (let t = 0; t < ix.length; t += 3) if (ok(ix[t]) && ok(ix[t + 1]) && ok(ix[t + 2])) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    g.setIndex(keep); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.position.y = 0.012; m.receiveShadow = true; root.add(m);
  }

  // ---- lối đi: dải đất mềm viền cỏ + đá bước (không dùng ảnh kéo giãn → không méo) ----
  const stones = [], lampsAt = [];
  function path(pts, w, y = 0.02, lampEvery = 0) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = curve.getLength(), N = Math.max(2, Math.ceil(L / 0.5));
    const pos = [], col = [], idx = [], dirt = new THREE.Color('#d8c29a'), dirt2 = new THREE.Color('#c4a978'), grass = new THREE.Color('#5f9c4a'), c = new THREE.Color();
    const across = [[-w / 2 - 0.6, grass], [-w / 2, dirt2], [0, dirt], [w / 2, dirt2], [w / 2 + 0.6, grass]];
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), nx = -t.z, nz = t.x;
      for (const [o, cc] of across) { pos.push(p.x + nx * o, 0, p.z + nz * o); c.copy(cc).offsetHSL(0, 0, (r() - 0.5) * 0.04); col.push(c.r, c.g, c.b); }
      for (let s = -w / 2; s <= w / 2; s += 0.5) stamp(p.x + nx * s, p.z + nz * s, 0.55);
      if (i < N) for (let k = 0; k < 4; k++) { const a = i * 5 + k; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
      if (i % 2 === 0) { const side = (i % 4 ? 1 : -1) * (0.15 + r() * 0.35) * w / 2; stones.push([p.x + nx * side, p.z + nz * side, 0.42 + r() * 0.2, r() * 6]); }
      if (lampEvery && i > 0 && i < N && i % Math.round(lampEvery * 2) === 0) for (const s of [-1, 1]) lampsAt.push([p.x + nx * s * (w / 2 + 0.9), p.z + nz * s * (w / 2 + 0.9)]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.y = y; m.receiveShadow = true; root.add(m);
    return curve;
  }
  const wave = (x) => GZ + Math.sin(((x - 86) / 120) * Math.PI * 3) * 0.55;
  const mainPts = []; for (let x = 86; x <= 206; x += 6) mainPts.push([x, wave(x)]);
  const main = path(mainPts, 2.6, 0.02, 7.5);
  path([[CX, -233], [CX, -246], [CX, GZ + 5]], 2.4, 0.021);                                          // lối từ khe giữa hai dãy
  path([[CX, GZ - 5], [CX - 4, -267], [CX + 3, -275], [CX, -282]], 2.2, 0.022, 6);                  // xuống Đài ngắm biển
  path([[108, wave(108)], [105, -266], [110, -271.5]], 1.8, 0.023);                                   // tới Hồ sen
  path([[184, wave(184)], [187, -266], [182, -270.5]], 1.8, 0.024);                                   // tới Giàn xích đu
  { const g = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.56, 0.1, 7), new THREE.MeshStandardMaterial({ roughness: 0.9 }), stones.length), o = new THREE.Object3D(), c = new THREE.Color();
    stones.forEach(([x, z, s, a], k) => { o.position.set(x, 0.05, z); o.rotation.set(0, a, 0); o.scale.set(s * 1.25, 1, s); o.updateMatrix(); g.setMatrixAt(k, o.matrix); g.setColorAt(k, c.set('#d9d3c7').offsetHSL(0, 0, (r() - 0.5) * 0.12)); });
    g.receiveShadow = true; root.add(g); }

  // ---- quảng trường đài phun nước + ghế đá ----
  const disc = new THREE.Mesh(new THREE.CircleGeometry(6.2, 40), pavingMat()); disc.rotation.x = -Math.PI / 2; disc.position.set(CX, 0.05, GZ); disc.receiveShadow = true; root.add(disc); stamp(CX, GZ, 7.4);
  const curb = new THREE.Mesh(new THREE.TorusGeometry(6.25, 0.14, 6, 48), mat('#cfc7b8')); curb.rotation.x = -Math.PI / 2; curb.position.set(CX, 0.06, GZ); root.add(curb);
  const F = makeFountain(); F.group.position.set(CX, 0, GZ); F.group.scale.setScalar(0.85); root.add(F.group); W.colliders.push({ x: CX, z: GZ, r: 2.6 });
  const stone = mat('#c9c2b6'), stoneD = mat('#9e9a92'), woodS = mat('#a8774b'), woodD = mat('#7a5233');
  const BS = new THREE.BoxGeometry(2.4, 0.16, 0.7), BL = new THREE.BoxGeometry(0.26, 0.44, 0.56), BB = new THREE.BoxGeometry(2.4, 0.5, 0.1);
  function bench(bx, bz, face, wood = false) {
    const b = new THREE.Group(); b.position.set(bx, 0, bz); b.rotation.y = face; root.add(b);
    mk(BS, wood ? woodS : stone, 0, 0.5, 0, b); for (const lx of [-0.9, 0.9]) mk(BL, wood ? woodD : stoneD, lx, 0.22, 0, b); if (wood) mk(BB, woodS, 0, 0.85, -0.32, b);
    W.colliders.push({ x: bx, z: bz, r: 0.7 }); stamp(bx, bz, 1.4);
    for (const lx of [-0.55, 0.55]) { const i = W.seats.length, sx = bx + Math.cos(face) * lx, sz = bz - Math.sin(face) * lx; W.seats.push({ i, x: sx, z: sz, y: 0.6, face, kind: 'bench' }); W.triggers.push({ id: 'seat', i, x: sx, z: sz, r: 1.1 }); }
  }
  for (const [dx, dz] of [[-3.4, -3.4], [3.4, 3.4], [-3.4, 3.4], [3.4, -3.4]]) bench(CX + dx * 1.3, GZ + dz * 1.3, Math.atan2(-dx, -dz));

  // ---- Hồ sen (tây) ----
  { const px = 112, pz = -276.5, pr = 4.3; stamp(px, pz, pr + 1.2); W.colliders.push({ x: px, z: pz, r: pr + 0.2 });
    const wtr = new THREE.Mesh(new THREE.CircleGeometry(pr, 40), new THREE.MeshStandardMaterial({ color: '#3f9bc4', roughness: 0.12, metalness: 0.15 })); wtr.rotation.x = -Math.PI / 2; wtr.position.set(px, 0.07, pz); root.add(wtr);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.42, 0), mat('#b9b2a5', { flatShading: true }), 30), o = new THREE.Object3D();
    for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2; o.position.set(px + Math.cos(a) * (pr + 0.15), 0.12, pz + Math.sin(a) * (pr + 0.15)); o.rotation.set(r(), r() * 6, r()); o.scale.set(1 + r() * 0.5, 0.55 + r() * 0.3, 1 + r() * 0.4); o.updateMatrix(); rocks.setMatrixAt(k, o.matrix); }
    rocks.castShadow = true; root.add(rocks);
    const pad = new THREE.CircleGeometry(0.5, 12, 0.35, Math.PI * 2 - 0.7).rotateX(-Math.PI / 2), padM = mat('#4f9a3c', { side: THREE.DoubleSide });
    for (let k = 0; k < 11; k++) { const a = r() * 6.28, d = 0.8 + r() * (pr - 1.4), p = mk(pad, padM, px + Math.cos(a) * d, 0.09, pz + Math.sin(a) * d, root); p.rotation.y = r() * 6; p.scale.setScalar(0.7 + r() * 0.7);
      if (k % 3 === 0) { const f = new THREE.Group(); f.position.set(p.position.x, 0.12, p.position.z); root.add(f); for (let q = 0; q < 6; q++) { const pt = mk(new THREE.ConeGeometry(0.09, 0.32, 4), mat(q % 2 ? '#ff9ec2' : '#ffc2d8'), Math.cos(q) * 0.08, 0.12, Math.sin(q) * 0.08, f); pt.rotation.set(Math.sin(q) * 0.5, 0, -Math.cos(q) * 0.5); } mk(new THREE.SphereGeometry(0.06, 6, 4), mat('#ffd54f'), 0, 0.14, 0, f); } }
    for (let k = 0; k < 8; k++) { const a = 2.2 + k * 0.18, x = px + Math.cos(a) * (pr + 0.6), z = pz + Math.sin(a) * (pr + 0.6); mk(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 4), mat('#6c8f3a'), x, 0.7, z, root); mk(new THREE.CapsuleGeometry(0.06, 0.22, 2, 6), mat('#7a4e2d'), x, 1.35, z, root); }
    bench(px + 6.2, pz + 1.5, Math.atan2(-6.2, -1.5), true);
    W.labels.push({ id: 'gardenPond', text: 'Hồ sen', icon: '🪷', pos: new THREE.Vector3(px, 3, pz) }); }

  // ---- Giàn hoa & xích đu (đông) ----
  { const gx = 182, gz = -275.5, g = new THREE.Group(); g.position.set(gx, 0, gz); root.add(g); stamp(gx, gz, 3.6);
    const post = new THREE.BoxGeometry(0.24, 3, 0.24), beam = new THREE.BoxGeometry(4.6, 0.2, 0.22), slat = new THREE.BoxGeometry(0.14, 0.14, 3.6);
    for (const sx of [-2, 2]) for (const sz of [-1.6, 1.6]) { mk(post, mat('#f1e7d6'), sx, 1.5, sz, g); W.colliders.push({ x: gx + sx, z: gz + sz, r: 0.3 }); }
    for (const sz of [-1.6, 1.6]) mk(beam, mat('#f1e7d6'), 0, 3.05, sz, g); for (let sx = -2; sx <= 2.01; sx += 0.5) mk(slat, mat('#f1e7d6'), sx, 3.2, 0, g);
    const vine = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), 70), o = new THREE.Object3D(), c = new THREE.Color();
    for (let k = 0; k < 70; k++) { const top = k < 46; o.position.set(top ? -2.2 + r() * 4.4 : (k % 2 ? 2 : -2) + (r() - 0.5) * 0.3, top ? 3.3 + r() * 0.2 : 0.6 + r() * 2.4, top ? -1.8 + r() * 3.6 : (r() < 0.5 ? -1.6 : 1.6)); o.scale.setScalar(0.7 + r() * 0.7); o.updateMatrix(); vine.setMatrixAt(k, o.matrix); vine.setColorAt(k, c.set(k % 3 ? '#5a9e44' : ['#d27bd9', '#ff8fb8', '#b18cff'][k % 9 % 3])); }
    vine.castShadow = true; g.add(vine);
    const sw = new THREE.Group(); sw.position.set(0, 2.95, 0); g.add(sw);   // xích đu treo
    for (const sx of [-0.95, 0.95]) mk(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 4), mat('#8d8d8d', { metalness: 0.6 }), sx, -1.2, 0, sw);
    mk(new THREE.BoxGeometry(2.1, 0.12, 0.7), woodS, 0, -2.42, 0, sw); mk(new THREE.BoxGeometry(2.1, 0.55, 0.08), woodS, 0, -2.12, -0.33, sw);
    for (const lx of [-0.5, 0.5]) { const i = W.seats.length; W.seats.push({ i, x: gx + lx, z: gz, y: 0.6, face: 0, kind: 'bench' }); W.triggers.push({ id: 'seat', i, x: gx + lx, z: gz, r: 1.1 }); }
    W.labels.push({ id: 'gardenSwing', text: 'Giàn hoa xích đu', icon: '🌺', pos: new THREE.Vector3(gx, 4.6, gz) });
    swing = sw; }

  // ---- Đài ngắm biển (nam) ----
  { const dx = CX, dz = -286.5; stamp(dx, dz, 5.4);
    const deck = mk(new THREE.CylinderGeometry(4.6, 4.7, 0.24, 28), woodS, dx, 0.12, dz, root); deck.receiveShadow = true;
    for (let k = -4; k <= 4; k++) mk(new THREE.BoxGeometry(0.03, 0.02, Math.sqrt(Math.max(0, 4.6 ** 2 - (k * 0.95) ** 2)) * 2 - 0.2), woodD, dx + k * 0.95, 0.245, dz, root);
    for (let k = 0; k < 13; k++) { const a = Math.PI * 1.08 + (k / 12) * Math.PI * 0.84, x = dx + Math.cos(a) * 4.45, z = dz + Math.sin(a) * 4.45; mk(new THREE.BoxGeometry(0.14, 1, 0.14), mat('#f1e7d6'), x, 0.7, z, root); W.colliders.push({ x, z, r: 0.35 }); }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.07, 5, 30, Math.PI * 0.84), mat('#f1e7d6')); rail.rotation.set(Math.PI / 2, 0, Math.PI * 1.08); rail.position.set(dx, 1.2, dz); root.add(rail);
    for (const ox of [-2.2, 2.2]) bench(dx + ox, dz - 1.6, Math.PI, true);
    const fr = new THREE.Group(); fr.position.set(dx, 0.24, dz + 2.6); root.add(fr);   // khung ảnh check-in
    for (const sx of [-1.1, 1.1]) mk(new THREE.BoxGeometry(0.16, 2.4, 0.16), woodD, sx, 1.2, 0, fr); mk(new THREE.BoxGeometry(2.4, 0.16, 0.16), woodD, 0, 2.4, 0, fr);
    for (let k = 0; k < 9; k++) mk(new THREE.IcosahedronGeometry(0.15, 0), mat(['#ff7eb6', '#ffd400', '#ffffff'][k % 3]), -1.1 + k * 0.275, 2.52, 0.05, fr);
    W.colliders.push({ x: dx - 1.1, z: dz + 2.6, r: 0.3 }, { x: dx + 1.1, z: dz + 2.6, r: 0.3 });
    W.labels.push({ id: 'gardenView', text: 'Đài ngắm biển', icon: '🌅', pos: new THREE.Vector3(dx, 3.4, dz) }); }

  // ---- cổng hoa hai đầu lối chính, đèn lồng, cây anh đào ----
  const COLS = ['#ff5a7a', '#ffd400', '#ffffff', '#b36bff', '#ff8a3d', '#ff8fb1'];
  for (const x of [87.5, 204.5]) {
    const g = new THREE.Group(); g.position.set(x, 0, wave(x)); g.rotation.y = Math.PI / 2; root.add(g);
    for (const s of [-1, 1]) { mk(new THREE.BoxGeometry(0.22, 2.8, 0.22), mat('#f4efe6'), s * 1.9, 1.4, 0, g); W.colliders.push({ x, z: wave(x) + s * 1.9, r: 0.3 }); }
    mk(new THREE.TorusGeometry(1.9, 0.16, 6, 18, Math.PI), mat('#4caf50', { flatShading: true }), 0, 2.8, 0, g).castShadow = true;
    for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; mk(new THREE.DodecahedronGeometry(0.2, 0), mat(COLS[k % COLS.length]), Math.cos(a) * 1.9, 2.8 + Math.sin(a) * 1.9, 0.08, g); }
  }
  const poleG = new THREE.CylinderGeometry(0.08, 0.11, 2.6, 6), lanG = new THREE.CylinderGeometry(0.19, 0.15, 0.36, 6), lanM = mat('#ffe9a8', { emissive: '#ffc35a', emissiveIntensity: 0.8 });
  for (const [x, z] of lampsAt) { if (Math.hypot(x - CX, z - GZ) < 8.5 || !free(x, z)) continue; mk(poleG, mat('#5d4330'), x, 1.3, z, root); mk(lanG, lanM, x, 2.75, z, root); W.lamps && W.lamps.push({ x, z, y: 2.75 }); W.colliders.push({ x, z, r: 0.3 }); stamp(x, z, 0.5); }
  for (let k = 0, n = 0; k < 400 && n < 14; k++) {   // cây anh đào rải quanh rìa đồng cỏ
    const a = Math.PI * (1.12 + r() * 0.76), d = R - 5 - r() * 10, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d;
    if (!inMeadow(x, z) || z > -263 || [0, 1, 2, 3, 4, 5, 6, 7].some((q) => !free(x + Math.cos(q * 0.785) * 3.6, z + Math.sin(q * 0.785) * 3.6)) || !free(x, z)) continue;
    const t = makeTree('cherry', 0.95 + r() * 0.3); t.position.set(x, 0, z); t.rotation.y = r() * 6; root.add(t); W.colliders.push({ x, z, r: 0.6 }); stamp(x, z, 1.2); n++;
  }

  // ---- cỏ cao lay gió (mỗi instance là 1 khóm 5 lá) ----
  const tuft = (() => {
    const pos = [], col = [], idx = [];
    for (let b = 0; b < 5; b++) { const a = (b / 5) * Math.PI * 2 + 0.3, ox = Math.cos(a) * 0.14, oz = Math.sin(a) * 0.14, h = 0.75 + (b % 3) * 0.15, wd = 0.07, lean = 0.12, ca = Math.cos(a + 1.6), sa = Math.sin(a + 1.6), v = pos.length / 3;
      for (const [y, w2, sh] of [[0, wd, 0.42], [h * 0.5, wd * 0.75, 0.7]]) for (const s of [-1, 1]) { pos.push(ox + ca * w2 * s + Math.cos(a) * lean * y, y, oz + sa * w2 * s + Math.sin(a) * lean * y); col.push(sh, sh, sh); }
      pos.push(ox + Math.cos(a) * lean * h * 1.3, h, oz + Math.sin(a) * lean * h * 1.3); col.push(1.05, 1.05, 1.05);
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); return g; })();   // pháp tuyến hướng lên → cả khóm sáng đều, mềm
  const place = (n, tries, fn) => { const out = []; for (let k = 0; k < tries && out.length < n; k++) { const x = X0 + r() * (X1 - X0), z = ZB + r() * (ZT - ZB); if (inMeadow(x, z) && free(x, z)) out.push(fn(x, z)); } return out; };
  {
    const P = place(Math.round(9000 * K), 60000, (x, z) => [x, z]);
    const g = new THREE.InstancedMesh(tuft, windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), P.length), o = new THREE.Object3D(), c = new THREE.Color();
    const A = new THREE.Color('#4f9f4c'), B = new THREE.Color('#b0d65e'), Bl = new THREE.Color('#3f9c88');
    P.forEach(([x, z], k) => { const s = 0.55 + r() * 0.55 + Math.max(0, noise(x * 0.7, z * 0.7)) * 0.4; o.position.set(x, 0, z); o.rotation.set(0, r() * 6.28, 0); o.scale.set(1 + r() * 0.3, s, 1 + r() * 0.3); o.updateMatrix(); g.setMatrixAt(k, o.matrix);
      const n = noise(x, z); g.setColorAt(k, c.copy(A).lerp(n > 0 ? B : Bl, Math.abs(n) * 0.9).offsetHSL(0, 0, (r() - 0.5) * 0.06)); });
    g.receiveShadow = !low; meadow.add(g); dense.push([g, g.count]);
  }
  // ---- hoa dại thành từng mảng màu ----
  {
    const PAL = [['#ff4f6d', '#ff7a8f'], ['#ffd23f', '#fff0a0'], ['#ffffff', '#ff9ec7'], ['#b57bff', '#d6b6ff'], ['#ff8a3d', '#ffb36b'], ['#5ec8ff', '#a8e4ff']];
    const P = place(Math.round(4200 * K), 40000, (x, z) => [x, z]), n = P.length, o = new THREE.Object3D(), c = new THREE.Color();
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.016, 1, 3).translate(0, 0.5, 0), windy(new THREE.MeshLambertMaterial({ color: '#4f8f3a' })), n);
    const head = new THREE.InstancedMesh(new THREE.ConeGeometry(0.15, 0.11, 6, 1, true).rotateX(Math.PI).translate(0, 0.03, 0), windy(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#222222' })), n);
    const eye = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 5, 3), windy(new THREE.MeshLambertMaterial({ color: '#ffcf33', emissive: '#553300' })), n);
    P.forEach(([x, z], k) => { const h = 0.5 + r() * 0.55, sc = 0.85 + r() * 0.7; o.rotation.set(0, r() * 6, 0); o.position.set(x, 0, z); o.scale.set(1, h, 1); o.updateMatrix(); stem.setMatrixAt(k, o.matrix);
      o.position.y = h; o.scale.setScalar(sc); o.updateMatrix(); head.setMatrixAt(k, o.matrix); o.position.y = h + 0.02; o.updateMatrix(); eye.setMatrixAt(k, o.matrix);
      const pi = Math.floor(((noise(x * 0.45 + 30, z * 0.45) + 1) / 2) * PAL.length * 0.999 + (r() < 0.15 ? r() * 3 : 0)) % PAL.length; head.setColorAt(k, c.set(PAL[pi][r() < 0.65 ? 0 : 1])); });
    meadow.add(stem, head, eye); for (const x of [stem, head, eye]) dense.push([x, x.count]);
  }
  // ---- viền hoa hai mép lối chính ----
  {
    const pts = []; for (let u = 0; u <= 1; u += 1 / 300) { const p = main.getPointAt(u), t = main.getTangentAt(u); if (Math.hypot(p.x - CX, p.z - GZ) < 7.6) continue; for (const s of [-1, 1]) pts.push([p.x - t.z * s * 1.95, p.z + t.x * s * 1.95]); }
    const fl = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), pts.length), lv = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 4), mat('#3f8a3a', { flatShading: true }), pts.length), o = new THREE.Object3D(), c = new THREE.Color();
    pts.forEach(([x, z], k) => { o.rotation.set(0, k, 0); o.scale.setScalar(1); o.position.set(x, 0.36, z); o.updateMatrix(); fl.setMatrixAt(k, o.matrix); fl.setColorAt(k, c.set(COLS[Math.floor(k / 6) % COLS.length])); o.position.y = 0.14; o.scale.set(1.1, 0.7, 1.1); o.updateMatrix(); lv.setMatrixAt(k, o.matrix); });
    root.add(fl, lv);
  }
  // ---- cánh hoa bay theo gió + đom đóm buổi tối ----
  const petals = floaters(Math.round(1500 * K), { h: 5, speed: 1.6, size: 0.3, colors: ['#ff8fb8', '#ffd1e3', '#ffb35c', '#ff6f8e', '#fff3a8', '#ffffff'] });
  const flies = floaters(Math.round(600 * K), { h: 2.6, speed: 0.25, size: 0.5, add: true, seed: 99, colors: ['#fff59d', '#e6ff8a', '#ffe082'] });
  meadow.add(petals.pts, flies.pts); for (const p of [petals.pts, flies.pts]) dense.push([p, p.geometry.attributes.position.count]);
  // ---- bướm ----
  const flyG = new THREE.PlaneGeometry(0.34, 0.26).translate(0.17, 0, 0).rotateX(-Math.PI / 2), bugs = [];
  for (let k = 0; k < (tiny ? 0 : low ? 6 : 14); k++) {
    const b = new THREE.Group(), m = mat(['#ffb300', '#4fc3f7', '#ff80ab', '#ffffff', '#b388ff'][k % 5], { side: THREE.DoubleSide, roughness: 0.5 });
    const wl = mk(flyG, m, 0, 0, 0, b), wr = mk(flyG, m, 0, 0, 0, b); wr.scale.x = -1; meadow.add(b);
    bugs.push({ b, wl, wr, cx: X0 + 12 + r() * (X1 - X0 - 24), cz: -258 - r() * 24, ph: r() * 9, sp: 0.25 + r() * 0.25, rad: 3 + r() * 5 });
  }

  let near = false;
  return {
    detail(k) { for (const [o, n] of dense) { const c = Math.max(1, Math.floor(n * k)); if (o.isInstancedMesh) o.count = c; else o.geometry.setDrawRange(0, c); } }, // k: 0..1
    update(dt, t) {
      const p = W.ppos; if (!p) return;
      const d = Math.hypot(p.x - CX, p.z + 268); near = d < 120; meadow.visible = near; if (!near) return;
      WU.uT.value = t; WU.uP.value.set(p.x, 0, p.z);
      const night = W.fireLight || 0; petals.U.uOp.value = 1 - night * 0.55; flies.U.uOp.value = night; flies.pts.visible = night > 0.05;
      const pr = Math.min(devicePixelRatio || 1, 2); petals.U.uPR.value = flies.U.uPR.value = pr;
      if (d < 50) F.update(dt, t);   // đài phun chỉ chạy khi em ở gần
      if (swing) swing.rotation.x = Math.sin(t * 1.3) * 0.06;
      for (const u of bugs) { const a = t * u.sp + u.ph; const x = u.cx + Math.sin(a) * u.rad, z = u.cz + Math.sin(a * 1.7) * u.rad * 0.6;
        u.b.position.set(x, 1.1 + Math.sin(a * 3.1) * 0.5, z); u.b.rotation.y = Math.atan2(Math.cos(a) * u.rad, Math.cos(a * 1.7) * u.rad) + Math.PI / 2; const f = Math.sin(t * 18 + u.ph) * 0.9; u.wl.rotation.z = f; u.wr.rotation.z = -f; }
    },
  };
}
