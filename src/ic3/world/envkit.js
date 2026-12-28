// Môi trường mới (Environment V2, thử nghiệm): cây, đá, đạo cụ dựng bằng Blender (tools/blender-environment).
// Mọi cây và đạo cụ nằm trong MỘT BatchedMesh: một lượt vẽ, card tự bỏ qua vật ngoài khung hình, mỗi vật tự đổi mức chi tiết theo khoảng cách.
// Gió chạy trong shader theo kênh alpha của màu đỉnh (0 = đứng yên), không có vòng lặp JavaScript nào cho từng lá.
// Tắt (mặc định) hoặc máy 2 GB: không tải gì, đảo dùng cây cũ.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';

const pref = () => { try { return !!JSON.parse(localStorage.getItem('thl.ic3.prefs')).env2; } catch { return false; } };
export const ENV2 = !globalThis.THL_TINY && !!(globalThis.THL_ENV2 ?? pref());
const KIT = new Map(); // tên → [mức 0, 1, 2, 3, khối đổ bóng]
const pack = (g) => { // pháp tuyến và màu nén 8 bit: nhẹ bộ nhớ card gần ba lần
  const n = g.attributes.normal, c = g.attributes.color, N = new Int8Array(n.count * 4), K = new Uint8Array(n.count * 4);
  for (let i = 0; i < n.count; i++) { N.set([n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 0].map(Math.round), i * 4); for (let k = 0; k < 4; k++) K[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, Math.max(0, c.getComponent(i, k)))) * 255); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); o.setAttribute('color', new THREE.BufferAttribute(K, 4, true)); o.setIndex(g.index); o.computeBoundingSphere(); o.computeBoundingBox(); return o;
};
if (ENV2) try {
  for (const g of await Promise.all(['trees', 'props'].map((f) => new GLTFLoader().loadAsync(new URL(`./models/environment/${f}.glb`, import.meta.url).href)))) for (const o of g.scene.children) { const m = /^(.+)_(\d)$/.exec(o.name); if (m && o.geometry) { if (!KIT.has(m[1])) KIT.set(m[1], []); KIT.get(m[1])[+m[2]] = pack(o.geometry); } }
} catch (e) { console.warn('Không tải được môi trường mới, dùng môi trường cũ', e); KIT.clear(); }
export const env2 = () => KIT.size > 0;
export const envNames = () => [...KIT.keys()];
export const envGeo = (name, lod = 0) => { const l = KIT.get(name); return l[Math.min(lod, l.length - 1, 3)]; };

// ---------- vật liệu chung ----------
export const WIND = { t: { value: 0 }, k: { value: 1 } };
// nhìn xuyên: cây, tường, mái nằm giữa camera và em thì thưa dần để luôn thấy nhân vật (uP: ngực nhân vật, uCut: bán kính, 0 = tắt)
export const CUT = { uP: { value: new THREE.Vector3() }, uCut: { value: 0 } };
export const CUT_GLSL = `uniform vec3 uP; uniform float uCut;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void cutAway(vec3 w, float ins) { if (uCut <= 0.0 || w.y < uP.y - 1.05) return; vec3 d = w - uP, r = cameraPosition - uP; float L = max(length(r), 0.001), t; r /= L; t = dot(d, r);
  if (L - t < 2.6 && t > 1.3 && length(d - r * t) < uCut + 0.6) discard; // sát ống kính thì bỏ hẳn, không để lại chấm lấm tấm khắp hình
  if (ins > 0.5) { if (d.y > -0.35 && dot(d.xz, normalize(r.xz + 0.0001)) > 0.3 && ign(gl_FragCoord.xy) > 0.12) discard; }
  else if (t > 1.3 && t < L && ign(gl_FragCoord.xy) < 0.92 - 0.92 * smoothstep(uCut * 0.5, uCut, length(d - r * t))) discard; }
`;
export const cutable = (m) => { m.onBeforeCompile = (h) => { Object.assign(h.uniforms, CUT); h.vertexShader = 'varying vec3 vWp;\n' + h.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;'); h.fragmentShader = 'varying vec3 vWp;\n' + CUT_GLSL + h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n cutAway(vWp, 0.0);'); }; m.customProgramCacheKey = () => 'cut'; return m; }; // biển chữ rời cũng thưa ra như tường
export const GLOW = { value: 0 }; // 0 ngày … 1 đêm: lồng đèn sáng
const SUN = { value: new THREE.Vector3(0.4, 0.8, 0.4) };
export const windVertex = (amp = '0.16') => `#include <begin_vertex>
  { mat4 wm = modelMatrix;
  #ifdef USE_BATCHING
    wm = wm * batchingMatrix;
  #endif
  #ifdef USE_INSTANCING
    wm = wm * instanceMatrix;
  #endif
    vec3 wp = (wm * vec4(position, 1.0)).xyz, o = wm[3].xyz; float w = color.a * color.a * uWk;
    float gust = 0.6 + 0.4 * sin(uW * 0.37 + o.x * 0.05 + o.z * 0.04), a = uW * 1.25 + o.x * 0.21 + o.z * 0.17;
    vec3 d = vec3(sin(a) * 0.75 + sin(uW * 2.9 + wp.x * 1.7 + wp.y * 1.3) * 0.28, sin(uW * 3.4 + wp.z * 2.1 + wp.x) * 0.22, cos(a * 0.83) * 0.45 + sin(uW * 2.5 + wp.z * 1.9 + wp.y) * 0.24);
    transformed += (transpose(mat3(wm)) * d) / dot(wm[0].xyz, wm[0].xyz) * ${amp} * w * gust; }`;
export function dress(m, { snow, amp } = {}) { // gắn gió, ánh sáng xuyên lá, tuyết vào một vật liệu
  m.onBeforeCompile = (h) => {
    h.uniforms.uW = WIND.t; h.uniforms.uWk = WIND.k; h.uniforms.uSunD = SUN; h.uniforms.uSnow = snow || { value: 0 }; h.uniforms.uNt = GLOW; Object.assign(h.uniforms, CUT);
    h.vertexShader = 'uniform float uW, uWk; varying float vLf, vGl; varying vec3 vWp;\n' + h.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = color.rgb * color.rgb * (vColor.rgb / max(color.rgb, vec3(0.002))); vLf = smoothstep(0.06, 0.14, color.a); vGl = step(0.012, color.a) * step(color.a, 0.055);').replace('#include <begin_vertex>', windVertex(amp)).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
        w = batchingMatrix * w;
      #endif
      #ifdef USE_INSTANCING
        w = instanceMatrix * w;
      #endif
      vWp = (modelMatrix * w).xyz; }`);
    h.fragmentShader = 'uniform vec3 uSunD; uniform float uSnow, uNt; varying float vLf, vGl; varying vec3 vWp;\n' + CUT_GLSL + h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n cutAway(vWp, 0.0);' + (LIGHT2 ? TAME('diffuseColor.rgb') : ''))
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (uSnow > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.82, 1.08), uSnow * 0.9 * smoothstep(0.25, 0.8, dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));')
      .replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition), S = normalize((viewMatrix * vec4(uSunD, 0.0)).xyz); float back = pow(saturate(dot(-V, normalize(S + normal * 0.35))), 2.5), rim = pow(1.0 - saturate(dot(V, normal)), 3.0);
        outgoingLight += diffuseColor.rgb * vLf * (reflectedLight.indirectDiffuse * 0.0 + ENVSUN * back * 0.55) + reflectedLight.indirectDiffuse * rim * 0.35 + vGl * vec3(1.0, 0.72, 0.34) * (0.25 + 1.9 * uNt); }
#include <opaque_fragment>`.replace('ENVSUN', '\n#if NUM_DIR_LIGHTS > 0\ndirectionalLights[0].color\n#else\nvec3(0.0)\n#endif\n'));
  }; m.customProgramCacheKey = () => 'env2' + (amp || ''); return m;
}
let MAT = null;
export const envMat = (snow) => MAT || (MAT = dress(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, name: 'env2' }), { snow }));

// ---------- kho vật: gom hết rồi dựng một lần ----------
export const DIST = [14, 32, 72]; // mét: đổi mức 0→1→2→3
export function createEnvBatch(mat, { q = 1, cast = true } = {}) {
  const L = []; let B = null, Z = null, G = null, S = null, cx = 1e9, cz = 1e9, cy = 1e9, forced = -1;
  const self = {
    list: L, get mesh() { return B; }, get count() { return L.length; },
    // far: xa hơn số mét này thì ẩn (đạo cụ nhỏ); 0 = luôn vẽ
    add(name, m, color, far = 0) { L.push({ name, m: m.clone(), color, far }); return L.length - 1; },
    build(parent) {
      const names = [...new Set(L.map((o) => o.name))]; let v = 0, ix = 0; G = new Map(); const lv = (n) => KIT.get(n).slice(0, 4), sh = (n) => KIT.get(n)[4] || envGeo(n, 1); for (const n of names) for (const g of lv(n)) { v += g.attributes.position.count; ix += g.index.count; }
      B = new THREE.BatchedMesh(L.length, v, ix, mat); B.sortObjects = false; for (const n of names) G.set(n, lv(n).map((g) => B.addGeometry(g)));
      const p = new THREE.Vector3(); S = L.map((o) => { const id = B.addInstance(G.get(o.name)[Math.min(2, G.get(o.name).length - 1)]); B.setMatrixAt(id, o.m); B.setColorAt(id, o.color || WHITE); p.setFromMatrixPosition(o.m); const l = G.get(o.name); return { id, x: p.x, y: p.y, z: p.z, l, lod: -1, on: true, far: o.far, k: o.far && o.far < 50 ? 0.45 : l.length < 4 ? 0.8 : 1 }; });
      if (cast) { // bóng đổ vẽ bằng khối gọn riêng (khoảng 330 tam giác một cây); lượt vẽ chính không vẽ khối này
        let a = 0, b = 0; for (const n of names) { a += sh(n).attributes.position.count; b += sh(n).index.count; } Z = new THREE.BatchedMesh(L.length, a, b, mat); Z.sortObjects = false; const H = new Map(names.map((n) => [n, Z.addGeometry(sh(n))])); for (const o of L) Z.setMatrixAt(Z.addInstance(H.get(o.name)), o.m);
        const cull = Z.onBeforeRender; Z.onBeforeRender = () => { Z._multiDrawCount = 0; }; Z.onBeforeShadow = (r, o, c, sc, g, m) => cull.call(Z, r, null, sc, g, m); Z.castShadow = true; Z.frustumCulled = false; Z.matrixAutoUpdate = false; Z.name = 'env2 bóng'; parent.add(Z); }
      B.castShadow = false; B.receiveShadow = true; B.frustumCulled = false; B.matrixAutoUpdate = false; B.name = 'env2'; B.userData.noMerge = true; parent.add(B); return B;
    },
    force(l) { forced = l; cx = 1e9; },
    update(c, on = 1) { // gọi mỗi khung; chỉ tính lại khi camera đã đi hơn 2 m
      if (!B || (Math.abs(c.x - cx) + Math.abs(c.z - cz) + Math.abs(c.y - cy) < 2)) return; cx = c.x; cz = c.z; cy = c.y;
      for (const s of S) { const d = Math.hypot(s.x - c.x, s.y + 2 - c.y, s.z - c.z) / (q * on * s.k); let l = forced >= 0 ? forced : d < DIST[0] * (s.lod === 0 ? 1.08 : 1) ? 0 : d < DIST[1] * (s.lod === 1 ? 1.06 : 1) ? 1 : d < DIST[2] * (s.lod === 2 ? 1.05 : 1) ? 2 : 3; l = Math.min(l, s.l.length - 1); if (globalThis.THL_LOW && l < 1) l = 1;
        if (l !== s.lod) { s.lod = l; B.setGeometryIdAt(s.id, s.l[l]); } const v = !s.far || d * s.k < s.far; if (v !== s.on) { s.on = v; B.setVisibleAt(s.id, v); } }
    },
    dispose() { if (B) { B.parent && B.parent.remove(B); B.dispose(); B = null; } if (Z) { Z.parent && Z.parent.remove(Z); Z.dispose(); Z = null; } },
  };
  return self;
}
const WHITE = new THREE.Color(1, 1, 1);
export function setSun(dir) { SUN.value.copy(dir).normalize(); }

// ---------- mặt đất: trộn cỏ / đất / đá / cát theo độ cao của từng vân nên mép chuyển tự nhiên ----------
// aRoad: mét tới mép đường. aMix: đá, đất, cát (0..1). uInfo: R bóng tiếp xúc, G lá rụng, B sắc lá, A cỏ.
import { WET } from './sea2.js';
import { LIGHT2 } from './light2.js';
export const GCOL = { G1: '#72ad52', G2: '#9ac865', G3: '#4f9a4c', DRY: '#c6cc6c', ROCK: '#bfb09a', ROCK2: '#9d8f80', DIRT: '#b98a5c', SAND: '#f6dfae', WET: '#a98f6c', BANK: '#8aa257' };
export const TAME = (v) => `{ float q = dot(${v}, vec3(0.2126, 0.7152, 0.0722)); float gk = smoothstep(0.0, 0.12, ${v}.g - max(${v}.r, ${v}.b)); ${v} = mix(${v}, mix(vec3(q), ${v}, 0.9) * vec3(1.05, 0.97, 1.0), gk); }`; // light2: xanh lá bớt gắt, chỉ tác động vào màu xanh lá
let GT = null; const white = () => { const t = new THREE.DataTexture(new Uint8Array([255, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; };
export function groundMat2(snow, city = false) { // city: đường vòng thành đường nhựa có vạch, đi kèm kiến trúc mới
  if (!GT) { const L = new THREE.TextureLoader(); GT = ['a', 'b'].map((k) => { const t = L.load(new URL(`./models/environment/ground_${k}.webp`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = globalThis.THL_LOW ? 1 : 8; return t; }); }
  const low = !!globalThis.THL_LOW, m = new THREE.MeshLambertMaterial({ vertexColors: true, name: 'dat2' }), U = (m.userData.U = { uGa: { value: GT[0] }, uGb: { value: GT[1] }, uInfo: { value: white() }, uBox: { value: new THREE.Vector3(0, 0, 1) }, uSnow: snow, uWet: WET });
  m.onBeforeCompile = (h) => { Object.assign(h.uniforms, U);
    h.vertexShader = 'attribute float aRoad; attribute vec3 aMix; varying float vRoad; varying vec3 vGw, vMix;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad; vMix = aMix; vGw = (modelMatrix * vec4(position, 1.0)).xyz;');
    h.fragmentShader = `uniform sampler2D uGa, uGb, uInfo; uniform vec3 uBox; uniform float uSnow, uWet; varying float vRoad; varying vec3 vGw, vMix; float gH = 0.0;
      float gn(vec2 p) { return sin(p.x + sin(p.y * 0.77) * 1.7) * sin(p.y * 0.91 + sin(p.x * 0.63) * 1.9); }
      float h1(vec2 p) { return fract(sin(dot(p, vec2(12.7, 78.2))) * 437.5); }
` + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 w = vGw.xz; float m1 = gn(w * 0.21), m2 = gn(w * 0.53 + 3.0), m0 = gn(w * 0.071 + 1.0); vec3 a = texture2D(uGa, w * 0.19).rgb; ${low ? '' : 'a = mix(a, texture2D(uGa, mat2(0.8, -0.6, 0.6, 0.8) * w * 0.083 + 0.37).rgb, 0.38 + 0.12 * m1);'}
        vec3 b = texture2D(uGb, w * 0.16).rgb; ${low ? '' : 'b.r = mix(b.r, texture2D(uGb, vec2((vGw.x + vGw.z) * 0.13, vGw.y * 0.17)).r, smoothstep(0.35, 0.8, vMix.x));'}
        vec4 inf = texture2D(uInfo, (w - uBox.xy) / uBox.z + 0.5); vec3 base = diffuseColor.rgb;
        vec3 grass = base * mix(vec3(0.58, 0.72, 0.62), vec3(1.26, 1.2, 0.94), smoothstep(0.3, 0.86, a.r)) * (1.0 + 0.1 * m1 + 0.06 * m2) * mix(vec3(0.86, 0.95, 0.84), vec3(1.1, 1.05, 0.9), 0.5 + 0.5 * m0); grass = mix(grass, grass * vec3(1.16, 1.06, 0.78), smoothstep(0.35, 0.9, m1 * m2 + 0.35) * 0.55);
        vec3 soil = vec3(0.485, 0.254, 0.107) * mix(0.62, 1.5, a.g); float worn = smoothstep(1.15, 0.0, vRoad) * (0.5 + 0.22 * m2) + smoothstep(0.62, 0.95, gn(w * 0.13 + 9.0)) * 0.42;
        float ws = smoothstep(0.42, 0.62, max(vMix.y, worn) + (a.g - a.r) * 0.55); vec3 c = mix(grass, soil, ws); gH = mix(a.r, a.g * 0.8, ws); ${LIGHT2 ? TAME('c') : ''}
        float wr = smoothstep(0.42, 0.6, vMix.x + (b.r - 0.5) * 0.5); c = mix(c, base * mix(0.5, 1.5, b.r), wr); gH = mix(gH, b.r * 2.2, wr);
        float wd = smoothstep(0.4, 0.6, vMix.z + (a.b - a.r) * 0.45); c = mix(c, base * mix(0.74, 1.3, a.b), wd); gH = mix(gH, a.b * 0.7, wd);
        float lt = smoothstep(0.5, 0.72, inf.g * 0.8 + b.b * 0.45) * step(0.12, b.b) * (1.0 - wr) * step(0.02, inf.g); c = mix(c, mix(mix(vec3(0.42, 0.19, 0.05), vec3(0.6, 0.36, 0.08), b.b), mix(vec3(0.86, 0.26, 0.42), vec3(0.82, 0.12, 0.05), step(0.85, inf.b)), step(0.4, inf.b)) * (0.6 + 0.6 * b.b), lt * 0.92); gH += lt * 0.35;
        if (vRoad < 0.75) { vec2 gx = dFdx(w), gy = dFdy(w); float rx = dFdx(vRoad), ry = dFdy(vRoad), dt = gx.x * gy.y - gx.y * gy.x; vec2 n = normalize(vec2(rx * gy.y - ry * gx.y, ry * gx.x - rx * gy.x) / (abs(dt) < 1e-9 ? 1e-9 : dt) + 1e-6); float along = abs(dot(n, normalize(w))) > 0.985 ? atan(w.y, w.x) * length(w) : dot(w, vec2(-n.y, n.x));
          vec2 q = w / 1.02; float aa = fwidth(q.x) + fwidth(q.y) + 0.015, row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 id = vec2(floor(q.x), row), f = abs(fract(q) - 0.5); float big = h1(id + 5.0), e = length(max(f - 0.3, 0.0)) - 0.145, tone = h1(id), fade = 1.0 - smoothstep(0.25, 0.9, aa);
          vec3 slab = tone < 0.45 ? vec3(0.80, 0.655, 0.475) : tone < 0.8 ? vec3(0.88, 0.755, 0.585) : vec3(0.70, 0.555, 0.415); slab *= mix(0.78, 1.24, b.g) * (0.95 + 0.1 * big); float jt = smoothstep(-0.01, 0.03 + aa * 0.5, e) * fade; vec3 pv = mix(slab, mix(soil * 0.9, grass * 0.8, step(0.45, a.r + 0.12 * m2)), jt); float ph = mix(1.35 - smoothstep(-0.07, 0.03, e) * 0.5, 0.35, jt) + b.g * 0.25;
          float cs = fract(along / 0.92), ce = max(abs(cs - 0.5) - 0.44, abs(vRoad + 0.17) - 0.155); vec3 cb = vec3(0.93, 0.86, 0.74) * mix(0.8, 1.2, b.g) * (0.93 + 0.12 * h1(vec2(floor(along / 0.92), 3.0))); float ca = fwidth(vRoad) + 0.02, inC = smoothstep(ca, -ca, abs(vRoad + 0.17) - 0.19); pv = mix(pv, mix(cb, soil * 0.75, smoothstep(-0.01, 0.03 + ca, ce) * fade), inC); ph = mix(ph, 1.9 - smoothstep(-0.08, 0.03, ce) * 0.8, inC);
          ${city ? `{ float R = length(w), rr = R - 42.0; if (abs(rr) < 2.9 && vGw.y > -0.5 && w.x + w.y * -1.0 < 80.0) { // đảo chính: mặt nhựa, vạch giữa đứt quãng, vạch mép, bảy lối sang đường
              vec3 as = vec3(0.115, 0.125, 0.155) * (0.8 + 0.4 * b.g + 0.12 * m2); float wa = 0.02 + fwidth(rr), ln = (1.0 - smoothstep(0.0, wa, abs(rr) - 0.05)) * step(0.5, fract(atan(w.y, w.x) * 42.0 / 3.2)), ed = (1.0 - smoothstep(0.0, wa, abs(abs(rr) - 2.0) - 0.035)); float zb = 0.0;
              const vec2 X[7] = vec2[7](vec2(0.0, 1.0), vec2(0.999, 0.04), vec2(0.0, -1.0), vec2(-0.998, 0.064), vec2(-0.757, -0.653), vec2(0.707, -0.707), vec2(0.6, 0.8)); for (int i = 0; i < 7; i++) { float s = dot(w, vec2(-X[i].y, X[i].x)), f0 = dot(w, X[i]); if (f0 > 0.0 && abs(s) < 1.7) { ln = 0.0; zb = max(zb, (1.0 - smoothstep(1.5, 1.55, abs(s))) * smoothstep(0.02, 0.1, abs(fract(rr / 0.86) - 0.5) - 0.2) * step(abs(rr), 2.05)); } }
              vec3 paint = mix(as, vec3(0.86, 0.84, 0.78) * (0.8 + 0.3 * b.g), max(max(ed, zb) * 0.92, 0.0)); paint = mix(paint, vec3(0.95, 0.62, 0.12), ln * 0.92); float inA = 1.0 - smoothstep(-0.02, 0.02, abs(rr) - 2.22); pv = mix(pv, paint, inA); ph = mix(ph, 0.4 + b.g * 0.5, inA); } }` : ''}
          float on = smoothstep(0.05, -0.02, vRoad); c *= mix(1.0, 0.72, (1.0 - smoothstep(0.0, 0.34, vRoad)) * (1.0 - on)); c = mix(c, pv, on); gH = mix(gH, ph, on); }
        c *= mix(vec3(0.52, 0.58, 0.72), vec3(1.0), inf.r); if (uWet > 0.0) c *= 1.0 - uWet * (0.2 + 0.26 * (1.0 - smoothstep(0.3, 0.9, gH))); diffuseColor.rgb = c; }`)
      .replace('#include <opaque_fragment>', `if (uWet > 0.02) { // vũng nước nông chỗ trũng, soi màu trời
        vec3 V = normalize(cameraPosition - vGw); float pd = smoothstep(0.5, 0.78, gn(vGw.xz * 0.37 + 2.0) * 0.5 + 0.5 - gH * 0.16 + 0.12) * uWet * (1.0 - smoothstep(-0.1, 0.4, vRoad)), fr = 0.12 + 0.6 * pow(1.0 - max(V.y, 0.0), 3.0); outgoingLight = mix(outgoingLight, fogColor * 0.92, pd * fr); }
#include <opaque_fragment>`)
      .replace('#include <normal_fragment_maps>', low ? '' : `{ float far = fwidth(vGw.x) + fwidth(vGw.z), k = 0.055 * (1.0 - smoothstep(0.015, 0.11, far)); if (k > 0.001) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1); vec3 g = sign(dt) * (dFdx(gH) * R1 + dFdy(gH) * R2) * k; normal = normalize(abs(dt) * normal + g); } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uSnow > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.82, 1.08), uSnow * (0.94 - 0.5 * smoothstep(0.35, -0.25, vRoad)) * smoothstep(0.25, 0.8, dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));`); };
  m.customProgramCacheKey = () => 'dat2' + low + city; return m;
}
// ảnh màu nền (cỏ mọc lên lấy đúng màu chỗ đứng) và khai báo mặt đất cho env2.js
export function addGround(W, mesh, box, o) {
  const N = 160, D = new Uint8Array(N * N * 4).fill(255), P = mesh.geometry.attributes.position, C = mesh.geometry.attributes.color, c = new THREE.Color(); for (let i = 0; i < N * N; i++) D.set([140, 190, 95, 255], i * 4);
  for (let k = 0; k < P.count; k++) { const i = Math.floor(((P.getX(k) - box.x) / box.s + 0.5) * N), j = Math.floor(((P.getZ(k) - box.z) / box.s + 0.5) * N); if (i < 0 || j < 0 || i >= N || j >= N) continue; c.setRGB(C.getX(k), C.getY(k), C.getZ(k)).convertLinearToSRGB(); D.set([c.r * 255, c.g * 255, c.b * 255, 255], (j * N + i) * 4); }
  const t = new THREE.DataTexture(D, N, N); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; (W.grounds || (W.grounds = [])).push({ mesh, box, colTex: t, ...o });
}
