// Biển mới: đo khoảng cách tới bờ một lần lúc vào đảo, rồi mọi thứ (màu theo độ sâu, bọt quanh cát, đá, chân cầu, biên độ sóng) đọc từ đó.
// Không vẽ lại cảnh để làm phản chiếu: màu trời tính thẳng trong shader. Chiều cao bơi, vùng bơi và điểm câu không đổi.
import * as THREE from 'three';
import { LIGHT2, K, lampU, L2_PARS } from './light2.js';
import { S, SEA, LOW, KIT, OUT, SKYU, SKY_GLSL, WAVE_GLSL, pick, waterTex, seaMat, WET } from './sea2.js';

// ---------- ảnh khoảng cách bờ và độ cao mái (nhìn thẳng từ trên xuống, chỉ chụp một lần) ----------
let SD = null; const SN = LOW ? 512 : 1024;
export const shoreAt = (x, z) => { if (!SD) return 48; const b = S.uBox.value, i = Math.floor(((x - b.x) / b.z + 0.5) * SN), j = Math.floor(((z - b.y) / b.z + 0.5) * SN); return i < 0 || j < 0 || i >= SN || j >= SN ? 48 : (SD[j * SN + i] / 255) * 48; };
export function edt(mask, n) { // khoảng cách Euclid tới ô mask gần nhất (Felzenszwalb, hai lượt)
  const D = new Float32Array(n * n), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  for (let i = 0; i < n * n; i++) D[i] = mask[i] ? 0 : 1e9;
  const pass = (o, st) => { for (let q = 0; q < n; q++) f[q] = D[o + q * st]; let k = 0; v[0] = 0; z[0] = -1e18; z[1] = 1e18; for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = 1e18; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; D[o + q * st] = (q - p) * (q - p) + f[p]; } };
  for (let i = 0; i < n; i++) pass(i, n); for (let j = 0; j < n; j++) pass(j * n, 1); for (let i = 0; i < n * n; i++) D[i] = Math.sqrt(D[i]); return D;
}
// bỏ các mảng nhỏ (phao, cọc cầu, đá lẻ): chúng chỉ có bọt sát chân, không tính là bờ
export function bigOnly(mask, n, min) { const out = new Uint8Array(n * n), seen = new Uint8Array(n * n), q = new Int32Array(n * n); for (let s = 0; s < n * n; s++) { if (!mask[s] || seen[s]) continue; let a = 0, b = 0; q[b++] = s; seen[s] = 1; while (a < b) { const p = q[a++], x = p % n; for (const t of [x ? p - 1 : -1, x < n - 1 ? p + 1 : -1, p - n, p + n]) if (t >= 0 && t < n * n && mask[t] && !seen[t]) { seen[t] = 1; q[b++] = t; } } if (b >= min) for (let i = 0; i < b; i++) out[q[i]] = 1; } return out; }
export function bakeMaps(renderer, scene, { land, roof, hide }) {
  const b = S.uBox.value, h = b.z / 2, cam = new THREE.OrthographicCamera(-h, h, h, -h, 0, 40); cam.up.set(0, 0, -1); const was = [], bg = scene.background, fog = scene.fog, rt0 = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate;
  scene.traverse((o) => { if (o.visible && (hide.includes(o) || o.isSprite || o.isPoints || o.isLine || (o.isMesh && [].concat(o.material).some((m) => m.transparent || m.depthWrite === false)))) { was.push(o); } }); was.forEach((o) => (o.visible = false));
  scene.background = null; scene.fog = null; renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  const shot = (y, n, frag) => { const rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); cam.position.set(b.x, y, b.y); cam.far = y + 40; cam.lookAt(b.x, y - 1, b.y); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvY = -mvPosition.z;').replace('void main', 'varying float vY;\nvoid main'); s.fragmentShader = 'varying float vY;\nvoid main(){ ' + frag + ' }'; }; m.customProgramCacheKey = () => frag;
    scene.overrideMaterial = m; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = null; m.dispose(); return rt; };
  try {
    // bờ: camera đặt ngay mặt nước, nhìn xuống. Thấy MẶT SAU của vật tức là đang ở trong lòng nó → chỗ đó là đất, đá hoặc cọc
    const rt = shot(SEA + 0.02, SN, 'gl_FragColor = vec4(gl_FrontFacing ? 0.0 : 1.0, 0.0, 0.0, 1.0);'), px = new Uint16Array(SN * SN * 4), mask = new Uint8Array(SN * SN); renderer.readRenderTargetPixels(rt, 0, 0, SN, SN, px); rt.dispose();
    for (let j = 0; j < SN; j++) for (let i = 0; i < SN; i++) { const x = b.x + ((i + 0.5) / SN - 0.5) * b.z, z = b.y + ((j + 0.5) / SN - 0.5) * b.z; mask[j * SN + i] = px[((SN - 1 - j) * SN + i) * 4] > 1000 || land(x, z) ? 1 : 0; }
    const m = b.z / SN, D = edt(bigOnly(mask, SN, 45 / (m * m)), SN), E = edt(mask, SN), F = edt(mask.map((v) => 1 - v), SN), K = new Uint8Array(SN * SN * 2); SD = new Uint8Array(SN * SN); for (let i = 0; i < SD.length; i++) { K[i * 2] = SD[i] = Math.min(255, (Math.max(0, D[i] - 0.5) * m * 255) / 48); K[i * 2 + 1] = F[i] * m > 3 ? 255 : Math.min(255, (Math.max(0, E[i] - 0.5) * m * 255) / 8); } // R: bờ lớn, 0–48 m · G: vật bất kỳ, 0–8 m; sâu trong đất liền R = 0, G = 1 (không vẽ bọt)
    const t = new THREE.DataTexture(K, SN, SN, THREE.RGFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; S.tShore.value = t;
    if (roof) { const y = 60, n = LOW ? 512 : 1024, r2 = shot(y, n, 'gl_FragColor = vec4(' + (y + 10).toFixed(1) + ' - vY, 0.0, 0.0, 1.0);'), q = new Uint16Array(n * n * 4), R = new Uint16Array(n * n); renderer.readRenderTargetPixels(r2, 0, 0, n, n, q); r2.dispose(); // lưu độ cao + 10 để 0 = không có gì
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) R[j * n + i] = q[((n - 1 - j) * n + i) * 4]; const tr = new THREE.DataTexture(R, n, n, THREE.RedFormat, THREE.HalfFloatType); tr.minFilter = tr.magFilter = THREE.NearestFilter; tr.needsUpdate = true; S.tRoof.value = tr; }
  } finally { scene.overrideMaterial = null; was.forEach((o) => (o.visible = true)); scene.background = bg; scene.fog = fog; renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need; renderer.setClearColor(cc, ca); renderer.setRenderTarget(rt0); }
}

const FOG = 'float fd = distance(cameraPosition, vW); float ff = smoothstep(uFogN * 1.2, uFogF * 1.55, fd);';
const RIPPLE = 'float rip(vec2 p){ vec2 g = floor(p); float h = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5), ph = fract(uTime * 1.25 + h); vec2 o = 0.3 + 0.4 * vec2(fract(h * 17.0), fract(h * 53.0)); return (1.0 - smoothstep(0.0, 0.045, abs(length(p - g - o) - ph * 0.28))) * (1.0 - ph); }';
export function createOcean({ scene, R, clear }) { // clear: bán kính phía trong đảo chính không có biển
  waterTex(); if (!S.tShore.value) { const t = new THREE.DataTexture(new Uint8Array([255, 255]), 1, 1, THREE.RGFormat); t.needsUpdate = true; S.tShore.value = t; }
  // lưới tròn, ô nhỏ ở gần và to dần ra xa, đi theo điểm nhìn
  const A = LOW ? 64 : 112, B = LOW ? 26 : 58, P = [0, 0, 0], I = []; for (let j = 1; j <= B; j++) { const r = 560 * Math.pow(j / B, 2.3) + j * 0.5; for (let i = 0; i < A; i++) { const a = ((i + (j % 2) * 0.5) / A) * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let i = 0; i < A; i++) I.push(0, 1 + ((i + 1) % A), 1 + i); for (let j = 1; j < B; j++) for (let i = 0; i < A; i++) { const a = 1 + (j - 1) * A + i, b = 1 + (j - 1) * A + ((i + 1) % A), c = a + A, d = b + A; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ name: 'bien', transparent: !LOW, depthWrite: true, uniforms: { ...SKYU(), ...pick('uTime', 'uWave', 'uWind', 'tShore', 'uBox', 'tW', 'wA', 'wB', 'wC', 'wD', 'sLit', 'uRain', 'sDay', 'uFogN', 'uFogF', 'uAmb'), uC: { value: new THREE.Vector2() }, uOn: { value: new THREE.Vector4(1, 1, 1, 1) }, ...(LIGHT2 ? { uL2: { value: K }, uLm: lampU } : {}) },
    vertexShader: `uniform vec2 uC; varying vec3 vW, vN; varying float vH; ${WAVE_GLSL}
      void main(){ vec3 p = position; p.xz += uC; float d = shoreD(p.xz), q = distance(p.xz, cameraPosition.xz), k = smoothstep(1.0, 26.0, d) * (1.0 - smoothstep(40.0, 170.0, q)); vec3 w = wave(p.xz) * k; vH = w.y; vN = vec3(-w.x, 1.0, -w.z);
        p.y = ${SEA.toFixed(2)} + w.y + sin(uTime * 0.55 + p.x * 0.02) * 0.05 * (1.0 - smoothstep(3.0, 20.0, d)); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D tW, tShore; uniform vec3 uBox, wA, wB, wC, wD, sLit; uniform vec4 uOn; uniform float uTime, uRain, sDay, uFogN, uFogF, uWind, uAmb; varying vec3 vW, vN; varying float vH; ${LIGHT2 ? L2_PARS : ''} ${SKY_GLSL} ${RIPPLE}
      void main(){ vec2 w = vW.xz; vec2 sh = texture2D(tShore, (w - uBox.xy) / uBox.z + 0.5).rg; float d = sh.r * 48.0, dn = min(d, sh.g * 8.0), t = uTime;
        float dist = distance(cameraPosition, vW); vec3 V = (cameraPosition - vW) / dist;
        vec4 a = texture2D(tW, w * 0.043 + vec2(0.011, 0.007) * t), b = texture2D(tW, w.yx * 0.017 - vec2(0.004, 0.006) * t); vec2 n = (a.xy - 0.5) * 0.9 + (b.xy - 0.5) * 0.8;
        ${LOW ? '' : 'if (uOn.x > 0.5) { vec4 e = texture2D(tW, w * 0.137 + vec2(-0.021, 0.016) * t); n += (e.xy - 0.5) * 0.75 * (1.0 - smoothstep(20.0, 90.0, dist)); }'}
        vec3 N = normalize(vec3(vN.x * 1.5 + n.x * (0.42 + uWind * 0.3), 1.0, vN.z * 1.5 + n.y * (0.42 + uWind * 0.3)));
        // màu theo độ sâu, ranh giới uốn lượn theo vân lớn để không thành vành tròn đều
        float z = d + (b.a - 0.5) * 9.0 * smoothstep(1.0, 8.0, d); vec3 c = mix(wA, wB, smoothstep(0.5, 7.0, z)); c = mix(c, wC, smoothstep(6.0, 21.0, z)); c = mix(c, wD, smoothstep(19.0, 46.0, z)); c *= 0.94 + 0.12 * b.a;
        c += (wB - c) * clamp(vH * 1.1, 0.0, 0.32); // lưng sóng mỏng, ánh sáng xuyên qua
        ${LOW ? '' : `float shal = (1.0 - smoothstep(2.0, 17.0, d)) * uOn.x; if (shal > 0.01 && dist < 95.0) { float lod = clamp(log2(dist * 0.06), 0.0, 6.0), k1 = textureLod(tW, w * 0.105 + n * 0.06 + t * 0.012, lod).b, k2 = textureLod(tW, w * 0.083 - n * 0.05 - t * 0.015 + 0.4, lod).b; c += (vec3(0.55, 0.6, 0.42) * sDay * sSunV + 0.05 * sMoonV) * min(k1, k2) * shal * 1.5 * (1.0 - smoothstep(45.0, 95.0, dist)); }`}
        float nv = max(dot(N, V), 0.0), fr = 0.03 + 0.75 * pow(1.0 - nv, 4.0); vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y); vec3 sk = skyCol(normalize(Rf)); c = mix(c, sk, fr * 0.82 * uOn.y);
        // vệt nắng / vệt trăng: lõi mềm cộng hạt lấp lánh cắt gọn cho hợp nét hoạt hình
        vec3 Ns = normalize(vec3(N.x * 1.1, 1.0, N.z * 1.1)), H = normalize(sSun + V); float lowS = 1.0 - smoothstep(0.08, 0.6, sSun.y), hs = max(dot(Ns, H), 0.0), path = pow(hs, mix(180.0, 46.0, lowS)), gl = smoothstep(0.62, 0.8, path * (0.45 + a.a));
        c += mix(sSunC, sGlow, lowS) * (path * mix(0.22, 0.62, lowS) + gl * mix(0.75, 0.85, lowS)) * sSunV * smoothstep(-0.06, 0.06, sSun.y) * (1.0 - uRain) * uOn.z;
        float hm = pow(max(dot(Ns, normalize(sMoon + V)), 0.0), 110.0); c += vec3(0.62, 0.74, 1.0) * (hm * 0.3 + smoothstep(0.6, 0.8, hm * (0.45 + a.a)) * 0.5) * sMoonV * uOn.z;
        ${LIGHT2 ? 'if (uL2[0].w > 0.01) { vec2 dv = -normalize(V.xz + 1e-4), jt = n * 5.0; vec3 g = lampC(w + dv * 2.0 + jt) + lampC(w + dv * 6.0 + jt) * 0.8 + lampC(w + dv * 11.0 + jt) * 0.55; c += g * uL2[0].w * (0.1 + 0.9 * fr) * (0.5 + 0.9 * smoothstep(0.45, 0.7, a.a)); } // đèn bờ kéo vệt trên mặt nước' : ''}
        // bọt: viền sát bờ, những đợt sóng nhỏ chạy vào, đầu sóng bạc ngoài khơi khi có gió
        float fn = texture2D(tW, w * 0.19 + vec2(sin(t * 0.13), t * 0.01)).a, wob = (b.a - 0.5) * 5.0, tide = 0.75 + 0.35 * sin(t * 0.8 + w.x * 0.11 + w.y * 0.13); float fo = (1.0 - smoothstep(tide - 0.25, tide + 0.55, d + (fn - 0.5) * 1.5)); fo = max(fo, (1.0 - smoothstep(0.12, 0.62 + tide * 0.3, dn + (fn - 0.5) * 0.9)));
        float ph = fract((d + wob) * 0.16 + t * 0.085), ln = smoothstep(0.0, 0.05, ph) * (1.0 - smoothstep(0.05, 0.34, ph)) * (1.0 - smoothstep(2.0, 9.5, d)) * smoothstep(0.35, 0.62, b.a + 0.14); fo = max(fo, ln * smoothstep(0.34, 0.66, fn + ln * 0.22) * 0.92);
        fo = max(fo, smoothstep(0.17, 0.34, vH * (0.7 + uWind) * (0.45 + fn)) * smoothstep(0.42, 0.72, fn) * 0.85 * smoothstep(14.0, 30.0, d)); fo *= uOn.w * smoothstep(${(clear + 4).toFixed(1)}, ${(clear + 7).toFixed(1)}, length(w)) * (1.0 - smoothstep(0.3, 0.6, sh.g) * (1.0 - smoothstep(0.02, 0.05, sh.r)));
        vec3 fc = mix(sLit, vec3(1.0), 0.45) * mix(0.26, 0.97, clamp(sDay + sSunV * 0.2 * step(0.0, sSun.y), 0.0, 1.0)); c = mix(c, fc, clamp(fo, 0.0, 1.0));
        if (uRain > 0.01 && dist < 60.0) c += (0.10 + 0.25 * sDay) * (rip(w * 0.9) + rip(w * 1.37 + 7.3)) * uRain * (1.0 - smoothstep(25.0, 60.0, dist));
        ${FOG} c = mix(c, sHor, ff); float al = ${LOW ? '1.0' : 'mix(0.4, 1.0, smoothstep(0.0, 15.0, d)); al = clamp(max(al, max(fo, fr * 1.15)) + ff, 0.0, 1.0)'}; gl_FragColor = vec4(c, al); if (dot(w, w) < ${(clear * clear).toFixed(1)}) discard; ${OUT} }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = LOW ? 80 : -4; /* máy yếu: nước đặc, vẽ sau đảo để khỏi tô phần bị che */ mesh.name = 'bien2'; mesh.matrixAutoUpdate = false; scene.add(mesh);
  return { mesh, mat: m, update(look) { m.uniforms.uC.value.set(Math.round(look.x / 4) * 4, Math.round(look.z / 4) * 4); } };
}

// ---------- đáy biển vùng nông (máy yếu không có: nước đặc) ----------
export const bedY = (d) => SEA - 0.4 - d * 0.13;
export function buildSeabed(scene, land) {
  const C = 3, b = S.uBox.value, n = Math.floor(b.z / C), id = new Int32Array(n * n).fill(-1), P = [], K = [], I = [], dp = new THREE.Color('#5fa6a0'), sd = new THREE.Color('#f7e3b4'), c = new THREE.Color(), D = (i, j) => shoreAt(b.x - b.z / 2 + i * C, b.y - b.z / 2 + j * C);
  const vtx = (i, j) => { const k = j * n + i; if (id[k] < 0) { const x = b.x - b.z / 2 + i * C, z = b.y - b.z / 2 + j * C, d = shoreAt(x, z), h = Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.sin(z * 0.19); id[k] = P.length / 3; P.push(x, bedY(d) + h * 0.16 * Math.min(1, d / 6), z); c.copy(sd).lerp(dp, Math.min(1, d / 26)).multiplyScalar(0.95 + h * 0.07); K.push(c.r, c.g, c.b); } return id[k]; };
  const cells = new Map(); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const q = [D(i, j), D(i + 1, j), D(i, j + 1), D(i + 1, j + 1)], lo = Math.min(...q), hi = Math.max(...q); if (hi <= 0 || lo > 18) continue; const a = vtx(i, j), e = vtx(i + 1, j), f = vtx(i, j + 1), h = vtx(i + 1, j + 1), k = (i >> 4) + ',' + (j >> 4); (cells.get(k) || cells.set(k, []).get(k)).push(a, f, e, e, f, h); I.push(a, f, e, e, f, h); }
  const all = new THREE.BufferGeometry(), pos = new THREE.Float32BufferAttribute(P, 3), col = new THREE.Float32BufferAttribute(K, 3); all.setAttribute('position', pos); all.setIndex(I); all.computeVertexNormals(); const mat = new THREE.MeshLambertMaterial({ vertexColors: true, name: 'day bien' });
  for (const L of cells.values()) { const g = new THREE.BufferGeometry(), v = new THREE.Vector3(), box = new THREE.Box3(); g.setAttribute('position', pos); g.setAttribute('normal', all.attributes.normal); g.setAttribute('color', col); g.setIndex(L); for (const k of L) box.expandByPoint(v.fromBufferAttribute(pos, k)); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.name = 'day bien'; scene.add(m); } // chia ô 48 m, dùng chung một bộ đỉnh
}

// ---------- hồ, suối, bể đài phun ----------
// aFlow: xy hướng chảy, z độ dốc (0 êm, 1 đổ thác). hits: [x, z, bán kính] chỗ nước rơi xuống → vòng sóng và bọt
export function inlandMat({ hits = [], a = 0.82, tint = 0.5, foam = 1, flow = false } = {}) {
  waterTex(); const H = Array.from({ length: 3 }, (_, i) => new THREE.Vector3(...(hits[i] || [0, 0, 0]))), col = new THREE.Color();
  return new THREE.ShaderMaterial({ name: 'nuoc ngot', transparent: true, side: flow ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...SKYU(), ...pick('uTime', 'tW', 'wA', 'wB', 'wC', 'sLit', 'sDay', 'uRain', 'uFogN', 'uFogF'), uH: { value: H } },
    vertexShader: `${flow ? 'attribute vec3 aFlow; attribute float aSide; varying float vL;' : ''} varying vec3 vW, vF; varying float vS; void main(){ ${flow ? 'vL = uv.y * 6.0;' : ''} vF = ${flow ? 'aFlow' : 'vec3(0.0)'}; vS = ${flow ? 'aSide' : '0.0'}; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tW; uniform vec3 wA, wB, wC, sLit, uH[3]; uniform float uTime, sDay, uRain, uFogN, uFogF; varying vec3 vW, vF; varying float vS; ${flow ? 'varying float vL;' : ''} ${SKY_GLSL} ${RIPPLE}
      void main(){ vec2 w = vW.xz; float t = uTime; vec3 V = normalize(cameraPosition - vW); vec2 n; float fo = 0.0, bk;
        ${flow ? `float sp = 0.5 + vF.z * 1.6, p0 = fract(t * 0.5), p1 = fract(t * 0.5 + 0.5); vec4 a = texture2D(tW, w * 0.16 - vF.xy * p0 * sp * 0.3), b = texture2D(tW, w * 0.16 + 0.5 - vF.xy * p1 * sp * 0.3); vec4 q = mix(a, b, abs(p0 * 2.0 - 1.0)); n = (q.xy - 0.5) * (0.5 + vF.z); bk = q.a; // hai pha chảy nối nhau nên không thấy chỗ lặp
        float fall = smoothstep(0.25, 0.8, vF.z), st = texture2D(tW, vec2(vS * 0.42, vL * 0.07 - t * 0.55)).a * 0.6 + texture2D(tW, vec2(vS * 0.9 + 0.3, vL * 0.13 - t * 0.9)).a * 0.4;
        fo = mix(smoothstep(0.62, 0.8, bk + abs(vS) * 0.2), smoothstep(0.42, 0.7, st), fall); float ed = (1.0 - smoothstep(0.7, 1.0, abs(vS) + (st - 0.5) * 0.9 * fall));`
    : `vec4 a = texture2D(tW, w * 0.11 + t * 0.008), b = texture2D(tW, w.yx * 0.07 - t * 0.006); n = (a.xy - 0.5) * 0.28 + (b.xy - 0.5) * 0.22; bk = b.a;`}
        for (int i = 0; i < 3; i++) if (uH[i].z > 0.0) { vec2 o = w - uH[i].xy; float r = length(o), R = uH[i].z, k = (1.0 - smoothstep(R * 0.6, R * 2.6, r)), s = sin(r * 7.0 - t * 6.0); n += o / max(r, 0.01) * s * 0.3 * k; fo = max(fo, (1.0 - smoothstep(R * 0.35, R * 1.15, r + (texture2D(tW, w * 0.35 - o * 0.1 * fract(t)).a - 0.5) * R * 1.4)) * 0.95); fo = max(fo, smoothstep(0.86, 0.97, s) * k * 0.4); }
        vec3 N = normalize(vec3(n.x, 1.0, n.y)); vec3 c = mix(wB, wC, ${tint.toFixed(2)} * (0.7 + 0.5 * bk)); c = mix(c, wA, 0.12 + 0.3 * texture2D(tW, w * 0.13 + n * 0.1 + t * 0.01).b * texture2D(tW, w * 0.09 - n * 0.1 - t * 0.012).b + 0.3 * smoothstep(0.55, 0.75, bk));
        float fr = 0.05 + 0.7 * pow(1.0 - max(dot(N, V), 0.0), 3.5); vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y); c = mix(c, skyCol(normalize(Rf)), fr * 0.85);
        float hs = pow(max(dot(normalize(vec3(N.x, 0.6, N.z)), normalize(sSun + V)), 0.0), 120.0); c += sSunC * smoothstep(0.35, 0.6, hs) * 0.6 * sSunV * (1.0 - uRain);
        c = mix(c, mix(sLit, vec3(1.0), 0.45) * mix(0.42, 0.97, sDay), clamp(fo * ${foam.toFixed(2)}, 0.0, 1.0)); if (uRain > 0.01) c += (0.1 + 0.22 * sDay) * (rip(w * 1.5) + rip(w * 2.1 + 3.7)) * uRain;
        ${FOG} c = mix(c, sHor, ff); gl_FragColor = vec4(c, clamp(max(${a.toFixed(2)} + fr * 0.4, fo), 0.0, 1.0)${flow ? ' * mix(1.0, ed, max(fall, 0.35)) * (1.0 - fall * 0.7)' : ''}); ${OUT} }` });
}

// ---------- gợn, giọt bắn, vệt sau thuyền: mỗi loại một lượt vẽ, tính trên card đồ hoạ ----------
export function createFx(scene) {
  const N = 40, base = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), rg = new THREE.InstancedBufferGeometry(); rg.index = base.index; rg.setAttribute('position', base.attributes.position); const ra = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4), rb = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); rg.setAttribute('aA', ra); rg.setAttribute('aB', rb); rg.instanceCount = N;
  const U = { ...pick('uTime', 'tW', 'sLit', 'sDay', 'tShore', 'uBox', 'uWave', 'uWind') }, white = 'mix(sLit, vec3(1.0), 0.5) * mix(0.45, 1.0, sDay)';
  const rings = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute vec4 aA; attribute vec2 aB; varying vec2 vP; varying float vK; uniform float uTime; void main(){ vK = (uTime - aA.w) / aB.y; vP = position.xz; float s = aB.x * (0.35 + sqrt(clamp(vK, 0.0, 1.0)) * 2.4); if (vK < 0.0 || vK > 1.0) s = 0.0; gl_Position = projectionMatrix * viewMatrix * vec4(aA.xyz + position * s, 1.0); }`,
    fragmentShader: `uniform sampler2D tW; uniform vec3 sLit; uniform float sDay; varying vec2 vP; varying float vK; void main(){ float r = length(vP), f = texture2D(tW, vP * 0.35 + vK * 0.05).a, w = mix(0.22, 0.05, vK), a = (1.0 - smoothstep(0.0, w, abs(r - 0.86 + w))) + 0.6 * (1.0 - smoothstep(0.0, w * 0.7, abs(r - 0.5))) * (1.0 - vK); a *= smoothstep(0.2 + vK * 0.4, 0.75, f + 0.32) * (1.0 - vK) * 0.95; gl_FragColor = vec4(${white}, a); ${OUT} }` })); rings.frustumCulled = false; rings.renderOrder = 2; rings.name = 'gon nuoc'; scene.add(rings);
  const M = 160, dg = new THREE.BufferGeometry(), p0 = new THREE.BufferAttribute(new Float32Array(M * 3), 3), v0 = new THREE.BufferAttribute(new Float32Array(M * 4).fill(-99), 4); dg.setAttribute('position', p0); dg.setAttribute('aV', v0);
  const drops = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute vec4 aV; uniform float uTime; varying float vA; void main(){ float t = uTime - aV.w; vec3 p = position + aV.xyz * t - vec3(0.0, 5.2 * t * t, 0.0); vA = step(0.0, t) * step(${(SEA - 0.05).toFixed(2)}, p.y) * step(t, 1.6); vec4 m = viewMatrix * vec4(p, 1.0); gl_PointSize = vA * clamp(projectionMatrix[1][1] * 42.0 / -m.z, 1.5, 13.0); gl_Position = vA > 0.0 ? projectionMatrix * m : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform vec3 sLit; uniform float sDay; void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; gl_FragColor = vec4(${white}, 0.9 * (1.0 - smoothstep(0.3, 0.5, r))); ${OUT} }` })); drops.frustumCulled = false; drops.renderOrder = 2; drops.name = 'giot nuoc'; scene.add(drops);
  // vệt chữ V: 14 chỗ, đặt theo thuyền và người bơi
  const W = 14, wg = new THREE.PlaneGeometry(1, 1, 2, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.5), wake = new THREE.InstancedMesh(wg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `varying vec2 vU; varying vec3 vW; ${WAVE_GLSL} void main(){ vU = vec2(position.x * 2.0, -position.z); vec4 w = instanceMatrix * vec4(position, 1.0); w.y += wave(w.xz).y * smoothstep(1.0, 26.0, shoreD(w.xz)); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tW; uniform vec3 sLit; uniform float sDay, uTime; varying vec2 vU; varying vec3 vW; void main(){ float x = abs(vU.x), k = vU.y, e = 0.16 + k * 0.72, f = texture2D(tW, vW.xz * 0.21).a, a = (1.0 - smoothstep(0.0, 0.15 + k * 0.1, abs(x - e))) + (1.0 - smoothstep(0.0, 0.32, x)) * (1.0 - k) * 0.8; a *= smoothstep(0.3 + k * 0.3, 0.7, f + 0.2) * (1.0 - k) * smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.9, 1.0, x)); gl_FragColor = vec4(${white}, a * 0.9); ${OUT} }` }), W);
  const O = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < W; i++) wake.setMatrixAt(i, zero); wake.frustumCulled = false; wake.renderOrder = 1; wake.name = 'vet nuoc'; scene.add(wake); let ri = 0, di = 0;
  return {
    ring(x, z, s = 1, life = 1.6, y = SEA + 0.07) { ra.setXYZW(ri, x, y, z, S.uTime.value); rb.setXY(ri, s, life); ra.needsUpdate = rb.needsUpdate = true; ri = (ri + 1) % N; },
    splash(x, z, s = 1, n = 16) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.7 + Math.random() * 1.3) * s; p0.setXYZ(di, x + Math.cos(a) * 0.25 * s, SEA, z + Math.sin(a) * 0.25 * s); v0.setXYZW(di, Math.cos(a) * v, (2.2 + Math.random() * 2.2) * Math.sqrt(s), Math.sin(a) * v, S.uTime.value); di = (di + 1) % M; } p0.needsUpdate = v0.needsUpdate = true; },
    wake(i, x, z, ry, w, len) { if (!(len > 0)) wake.setMatrixAt(i, zero); else { O.position.set(x, SEA + 0.07, z); O.rotation.set(0, ry, 0); O.scale.set(w, 1, len); O.updateMatrix(); wake.setMatrixAt(i, O.matrix); } wake.instanceMatrix.needsUpdate = true; },
    show(v) { rings.visible = drops.visible = wake.visible = v; }, SLOTS: W,
  };
}

// ---------- đài phun nước: tia nước tính trên card, không tốn CPU ----------
export function fountainJets(scale = 1) {
  const N = LOW ? 260 : 620, P = new Float32Array(N * 3), A = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const k = i % 9, a = k ? ((k - 1) / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.07 : Math.random() * 6.28, sp = k ? 1.42 + Math.random() * 0.2 : Math.random() * 0.36, r = k ? 1.2 : 0; P.set([Math.cos(a) * r, k ? 1.88 : 2.75, Math.sin(a) * r], i * 3); A.set([Math.cos(a) * sp, k ? 1.6 + Math.random() * 0.15 : 4.2 + Math.random() * 0.5, Math.sin(a) * sp, Math.random()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.BufferAttribute(A, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 4);
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pick('uTime', 'sLit', 'sDay', 'sSunC', 'sSunV'), vertexShader: `attribute vec4 aV; uniform float uTime; varying float vA, vG; void main(){ float mid = step(2.5, position.y), life = mid > 0.5 ? 1.02 : 0.87, t = fract(uTime / life * 0.9 + aV.w) * life; vec3 q = position + aV.xyz * t - vec3(0.0, 4.9 * t * t, 0.0); vA = smoothstep(0.0, 0.05, t) * step(0.56, q.y); vG = fract(aV.w * 91.0 + uTime * 0.7); vec4 m = modelViewMatrix * vec4(q, 1.0); gl_PointSize = clamp(projectionMatrix[1][1] * (30.0 + 26.0 * t) / -m.z, 1.2, 12.0); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec3 sLit, sSunC; uniform float sDay, sSunV; varying float vA, vG; void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5 || vA < 0.5) discard; gl_FragColor = vec4(mix(vec3(0.72, 0.9, 1.0), vec3(1.0), 0.5) * mix(0.45, 1.0, sDay) + sSunC * step(0.93, vG) * 0.6 * sSunV, 0.72 * (1.0 - smoothstep(0.15, 0.5, r))); ${OUT} }` })); p.renderOrder = 3; p.name = 'tia nuoc'; return p;
}
