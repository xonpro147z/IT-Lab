// Kiến trúc mới (Architecture V2, thử nghiệm): công trình dựng bằng Blender (tools/blender-architecture), ghép từ mô-đun.
// Chỉ thay phần NHÌN. Va chạm, chỗ ngồi, bậc thang, điểm bấm E vẫn do school.js / map.js khai báo như cũ.
// Toàn bộ nằm trong một BatchedMesh (một lượt vẽ) + một khối gọn để đổ bóng; mỗi mô-đun tự đổi mức chi tiết theo khoảng cách,
// nội thất chỉ hiện khi em ở trong hoặc sát nhà, tầng trên và mái ẩn khi em ở bên trong.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { CUT, CUT_GLSL } from './envkit.js';
import { WET, S as SEAS } from './sea2.js';
import { LIGHT2 } from './light2.js';

const pref = () => { try { return !!JSON.parse(localStorage.getItem('thl.ic3.prefs')).arch2; } catch { return false; } };
export const ARCH2 = !globalThis.THL_TINY && !!(globalThis.THL_ARCH2 ?? pref());
const KIT = new Map(), BASE = new URL('./models/architecture/', import.meta.url).href; let DET = null; // tên → [mức 0, 1, 2]
const pack = (g) => { // màu 8 bit, mã chất liệu ở alpha, pháp tuyến 8 bit
  const n = g.attributes.normal, c = g.attributes.color, N = new Int8Array(n.count * 4), K = new Uint8Array(n.count * 4);
  for (let i = 0; i < n.count; i++) { N[i * 4] = Math.round(n.getX(i) * 127); N[i * 4 + 1] = Math.round(n.getY(i) * 127); N[i * 4 + 2] = Math.round(n.getZ(i) * 127); for (let k = 0; k < 3; k++) K[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, Math.max(0, c.getComponent(i, k)))) * 255); K[i * 4 + 3] = Math.floor(c.getW(i) * 32) * 8 + 4; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); o.setAttribute('color', new THREE.BufferAttribute(K, 4, true)); o.setIndex(g.index); o.computeBoundingSphere(); o.computeBoundingBox(); return o;
};
if (ARCH2) try {
  const img = new Image(); img.src = BASE + 'detail.webp';
  const [, ...G] = await Promise.all([img.decode(), ...['school', 'campus', 'town', 'farm', 'park'].map((f) => new GLTFLoader().loadAsync(BASE + f + '.glb'))]);
  for (const g of G) for (const o of g.scene.children) { const m = /^(.+)_(\d)$/.exec(o.name); if (m && o.geometry) { if (!KIT.has(m[1])) KIT.set(m[1], []); KIT.get(m[1])[+m[2]] = pack(o.geometry); } }
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0); const d = q.getImageData(0, 0, c.width, c.height).data, S = c.width;
  DET = new THREE.DataArrayTexture(new Uint8Array(d.buffer), S, S, c.height / S); DET.wrapS = DET.wrapT = THREE.RepeatWrapping; DET.minFilter = THREE.LinearMipmapLinearFilter; DET.magFilter = THREE.LinearFilter; DET.generateMipmaps = true; DET.anisotropy = globalThis.THL_LOW ? 1 : 4; DET.needsUpdate = true;
} catch (e) { console.warn('Không tải được kiến trúc mới, dùng công trình cũ', e); KIT.clear(); }
export const arch2 = () => KIT.size > 0;
export const archHas = (n) => KIT.has(n);
export const archNames = () => [...KIT.keys()];
export const archGeo = (n, l = 0) => { const a = KIT.get(n); return a[Math.min(l, a.length - 1)]; };

// ---------- vật liệu chung: một shader cho vữa, gỗ, ngói, gạch, đá, kính, kim loại… chọn theo mã ở alpha ----------
const U = { uDet: { value: null }, uNt: { value: 0 }, uIn: { value: new THREE.Vector4() }, uTint: { value: new THREE.Color(1, 1, 1) } };
//              vân, số lần lặp mỗi mét, độ đậm, độ gồ ghề   (theo thứ tự MAT trong kit.py)
const M = [[0, .3, .5, 0], [0, .42, .9, .15], [1, .9, 1, .5], [2, .42, 1.15, 1.6], [3, .8, 1, .9], [4, .55, 1, .9], [5, .5, 1, .8], [6, .9, .8, .3], [0, .3, 0, 0], [0, .5, .3, 0], [0, .3, 0, 0], [0, 1.4, 1.6, 1.4], [0, .42, .9, .15], [2, .42, 1.15, 1.6], [0, .3, 0, 0], [7, .5, 1, .35]];
// light2: mỗi chất liệu một độ bóng riêng (sơn, vữa, gỗ, ngói, gạch, đá, lát, vải, kính, kim loại, đèn, lá, sơn màu, ngói màu, màn hình, sàn) và một độ tập trung của vệt nắng; phản chiếu đúng màu trời lúc đó
const GLOSS = [.16, .03, .13, .34, .04, .07, .05, 0, .9, .85, 0, .1, .14, .34, .5, .3], SHARP = [28, 8, 22, 60, 8, 14, 10, 4, 90, 50, 4, 12, 28, 60, 80, 70];
const OWN = `{ vec3 V = normalize(cameraPosition - vWp), r = reflect(-V, wn), SC = vec3(0.0), Sd = vec3(0.0, 1.0, 0.0); float fr = pow(1.0 - saturate(dot(V, wn)), 4.0), rk = inRoom(vWp, wn), gl = GL[mt];
        #if NUM_DIR_LIGHTS > 0
          SC = directionalLights[0].color; Sd = inverseTransformDirection(directionalLights[0].direction, viewMatrix);
        #endif
        vec3 sky = mix(sHor, mix(sMid, sTop, smoothstep(0.2, 0.8, r.y)), smoothstep(-0.05, 0.3, r.y)); sky = mix(sky * vec3(0.42, 0.46, 0.4), sky, smoothstep(-0.25, 0.02, r.y)); float mac = sin(vWp.x * 0.7 + sin(vWp.y * 1.3) * 1.1) * sin(vWp.z * 0.63 + vWp.y * 0.9); // loang rất nhẹ cho mảng tường lớn khỏi phẳng như nhựa
        if (mt == 0 || mt == 1 || mt == 12) outgoingLight *= 1.0 + 0.045 * mac;
        if (rk > 0.0) outgoingLight = mix(outgoingLight, diffuseColor.rgb * roomAt(vWp, wn), rk); else if (vFl > 0.5) outgoingLight = diffuseColor.rgb * (uL2[3].rgb * (0.6 + 0.3 * wn.y) + uL2[4].rgb * 0.35); // nội thất phòng khác nhìn qua cửa
        if (mt == 8) { vec3 g = mix(outgoingLight * 0.6, sky * 0.9 + sLit * smoothstep(0.35, 0.8, 0.5 + 0.5 * sin(r.x * 5.0 + r.y * 3.0 + vWp.x * 0.13) * sin(r.z * 4.0 - r.y * 5.0 + vWp.z * 0.11)) * 0.22 * smoothstep(-0.1, 0.3, r.y), 0.38 + 0.55 * fr); float lt = fract(sin(floor(vWp.x / 2.4) * 12.9 + floor(vWp.y / 3.6) * 78.2 + floor(vWp.z / 2.4) * 37.7) * 437.5); outgoingLight = mix(g, mix(vec3(1.0, 0.6, 0.24), vec3(1.0, 0.8, 0.52), fract(lt * 7.0)) * (0.65 + 0.5 * fract(lt * 13.0)), uNt * step(0.32, lt) * 0.9 * (1.0 - rk)); }
        else if (mt == 10) outgoingLight = diffuseColor.rgb * (0.9 + 1.7 * uNt + 0.5 * rk);
        else if (mt == 14) outgoingLight = diffuseColor.rgb * 0.95 + sky * fr * 0.25 * (1.0 - rk);
        else { vec3 env = rk > 0.0 ? mix(sky, uL2[3].rgb * 1.5, rk) : sky; outgoingLight += env * gl * (0.05 + 0.95 * fr) * (mt == 9 ? diffuseColor.rgb * 1.3 + 0.25 : vec3(1.0)); float lit = saturate(dot(reflectedLight.directDiffuse, vec3(4.0))); outgoingLight += SC * gl * 0.32 * lit * (1.0 - rk) * pow(saturate(dot(wn, normalize(V + Sd))), SH[mt]); }
        if (uL2[0].w > 0.01 && mt != 10) outgoingLight += diffuseColor.rgb * lampAt(vWp, wn) * (1.0 - rk); }
#include <opaque_fragment>`;
function dress(m, tint) {
  const low = !!globalThis.THL_LOW; m.onBeforeCompile = (h) => {
    U.uDet.value = DET; Object.assign(h.uniforms, U, CUT, { uSnow: SNOW.v, uWet: WET, sTop: SEAS.sTop, sMid: SEAS.sMid, sHor: SEAS.sHor, sLit: SEAS.sLit, uTint: { value: tint || U.uTint.value } });
    h.vertexShader = 'uniform vec3 uTint; varying vec3 vLp, vLn, vWp; flat varying float vMt, vFl;\n' + h.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vMt = floor(color.a * 31.875 + 0.01); vFl = 1.0; { vec3 tc = uTint;
      #ifdef USE_BATCHING_COLOR
        { int j = int(getIndirectIndex(gl_DrawID)), sz = textureSize(batchingColorTexture, 0).x; vec4 q = texelFetch(batchingColorTexture, ivec2(j % sz, j / sz), 0); tc = q.rgb; vFl = q.a; }
      #endif
      vColor.rgb = color.rgb * color.rgb; if (vMt == 12.0 || vMt == 13.0) vColor.rgb *= tc; vColor.a = 1.0; } vLp = position; vLn = normal;`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
        w = batchingMatrix * w;
      #endif
      vWp = (modelMatrix * w).xyz; }`);
    h.fragmentShader = `${LIGHT2 ? `#define L2_OWN
uniform vec3 sTop, sMid, sHor, sLit; const float GL[16] = float[16](${GLOSS.map((v) => v.toFixed(2)).join()}); const float SH[16] = float[16](${SHARP.map((v) => v.toFixed(1)).join()});` : ''} uniform highp sampler2DArray uDet; uniform float uNt, uSnow, uWet; uniform vec4 uIn; varying vec3 vLp, vLn, vWp; flat varying float vMt, vFl; float dH = 0.0; ${CUT_GLSL}
      const vec4 MT[16] = vec4[16](${M.map((v) => `vec4(${v.map((x) => x.toFixed(3)).join()})`).join()});\n` + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      int mt = int(vMt + 0.5); { bool ib = uIn.z > uIn.x && vWp.x > uIn.x && vWp.z > uIn.y && vWp.x < uIn.z && vWp.z < uIn.w;
        if (ib && mt == 8 && vFl > 0.5 && ign(gl_FragCoord.xy) > 0.16) discard; // ở trong nhà: kính trong suốt, nhìn được ra ngoài
        cutAway(vWp, vFl > 0.5 && ib ? 1.0 : 0.0);
        vec4 k = MT[mt]; vec3 n = normalize(vLn), a = abs(n); vec2 uv;
        if (k.x == 2.0) { vec3 t = a.y > 0.97 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(n.z, 0.0, -n.x)); uv = vec2(dot(vLp, t), dot(vLp, cross(n, t))); } else uv = a.y > max(a.x, a.z) ? vLp.xz : a.x > a.z ? vLp.zy : vLp.xy;
        if (k.z > 0.0) { vec2 s = texture(uDet, vec3(uv * k.y, k.x)).rg; diffuseColor.rgb *= max(vec3(0.0), 1.0 + (s.r - 0.5) * 2.0 * k.z); dH = s.g * k.w; } }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <normal_fragment_maps>', low ? '' : `if (dH > 0.0) { vec3 q = -vViewPosition; float far = length(fwidth(vLp)), kk = 0.03 * (1.0 - smoothstep(0.012, 0.09, far)); if (kk > 0.0005) { vec3 sx = dFdx(q), sy = dFdy(q), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(dH) * R1 + dFdy(dH) * R2) * kk); } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 wn = inverseTransformDirection(normal, viewMatrix); if (uWet > 0.0 && mt != 8 && uIn.z <= uIn.x) diffuseColor.rgb *= 1.0 - uWet * 0.24 * smoothstep(-0.2, 0.7, wn.y); if (uSnow > 0.0 && mt != 8 && uIn.z <= uIn.x) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.82, 1.08), uSnow * 0.92 * smoothstep(0.3, 0.8, wn.y));`)
      .replace('#include <opaque_fragment>', LIGHT2 ? OWN : `{ vec3 V = normalize(cameraPosition - vWp); float fr = pow(1.0 - saturate(dot(V, wn)), 3.0), day = 1.0 - uNt * 0.85;
        if (mt == 8) { vec3 r = reflect(-V, wn); float cl = smoothstep(0.35, 0.75, 0.5 + 0.5 * sin(r.x * 5.0 + r.y * 3.0 + vWp.x * 0.13) * sin(r.z * 4.0 - r.y * 5.0 + vWp.z * 0.11)); vec3 sky = mix(vec3(0.62, 0.83, 0.93), vec3(0.16, 0.45, 0.84), smoothstep(-0.05, 0.75, r.y)); sky = mix(sky, vec3(0.95, 0.98, 1.0), cl * 0.38 * smoothstep(-0.1, 0.3, r.y)); outgoingLight = mix(outgoingLight * 0.7, sky * 0.95 * day, 0.42 + 0.5 * fr); float lit = step(0.32, fract(sin(floor(vWp.x / 2.4) * 12.9 + floor(vWp.y / 3.6) * 78.2 + floor(vWp.z / 2.4) * 37.7) * 437.5)); outgoingLight = mix(outgoingLight, vec3(1.0, 0.62, 0.22) * 0.95, uNt * lit * 0.88); }
        else if (mt == 10) outgoingLight = diffuseColor.rgb * (0.85 + 1.5 * uNt);
        else { outgoingLight += reflectedLight.indirectDiffuse * fr * (mt == 9 ? 0.9 : 0.3); if (mt == 9 || mt == 3 || mt == 13) { vec3 r = reflect(-V, wn); outgoingLight += diffuseColor.rgb * pow(saturate(r.y * 0.6 + 0.4), 8.0) * (mt == 9 ? 0.8 : 0.22) * day; } } }
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'arch2' + low; return m;
}
export const SNOW = { v: { value: 0 } }; // isle.js gán biến tuyết chung vào đây
let MATL = null; const tints = new Map();
export const archMat = () => MATL || (MATL = dress(new THREE.MeshLambertMaterial({ vertexColors: true, name: 'arch2' })));
const tintMat = (c) => { if (!tints.has(c)) tints.set(c, dress(new THREE.MeshLambertMaterial({ vertexColors: true, name: 'arch2' }), new THREE.Color(c))); return tints.get(c); };
// một công trình rời (nhà riêng của em, trưng bày trong xưởng xem thử)
export function archMesh(name, tint, lod = globalThis.THL_LOW ? 1 : 0) { const o = new THREE.Mesh(archGeo(name, lod), tint ? tintMat(tint) : archMat()); o.castShadow = o.receiveShadow = true; o.userData.keep = o.userData.noMerge = true; return o; }
// khối chuyển động được (đu quay, xích đu, bập bênh): tự đổi mức chi tiết theo khoảng cách tới camera
const PV = new THREE.Vector3();
export function archMove(name, tint) { const o = archMesh(name, tint, 1); o.onBeforeRender = (r, s, cam) => { const d = PV.setFromMatrixPosition(o.matrixWorld).distanceTo(cam.position) * (globalThis.THL_LOW ? 3 : 1), g = archGeo(name, d < 22 ? 0 : d < 55 ? 1 : 2); if (o.geometry !== g) o.geometry = g; }; return o; }

// ---------- kho mô-đun của cả đảo ----------
const DIST = [20, 52], WHITE = new THREE.Color(1, 1, 1);
export function createArch() {
  const L = [], c0 = new THREE.Color(), GR = new Map(); let B = null, Z = null, S = null, cx = 1e9, cy = 0, cz = 0, inner = null, dirty = true, foot = null, lastOn = 0; const W2 = [];
  const m4 = (x, y, z, ry, s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  const self = {
    list: L, get mesh() { return B; },
    // grp: nhóm ẩn / hiện chung ('A2' tầng 3 dãy A, 'Amai' mái dãy A); int: đồ trong nhà (không đổ bóng, chỉ hiện khi ở gần)
    add(name, m, { tint, grp = '', int = false } = {}) { if (!KIT.has(name)) throw new Error('thiếu mô hình ' + name); L.push({ name, m, tint, grp, int }); },
    at(name, x, y, z, ry = 0, o = {}) { self.add(name, m4(x, y, z, ry, o.s || 1), o); },
    build(parent) {
      const names = [...new Set(L.map((o) => o.name))]; let v = 0, ix = 0, zv = 0, zi = 0; const out = new Set(L.filter((o) => !o.int).map((o) => o.name));
      for (const n of names) { for (const g of KIT.get(n)) { v += g.attributes.position.count; ix += g.index.count; } if (out.has(n)) { const g = archGeo(n, 2); zv += g.attributes.position.count; zi += g.index.count; } }
      B = new THREE.BatchedMesh(L.length, v, ix, archMat()); B.sortObjects = false; const G = new Map(names.map((n) => [n, KIT.get(n).map((g) => B.addGeometry(g))])), H = new Map();
      const nz = L.filter((o) => !o.int).length; Z = new THREE.BatchedMesh(nz, zv, zi, archMat()); Z.sortObjects = false; for (const n of out) H.set(n, Z.addGeometry(archGeo(n, 2)));
      const bs = new THREE.Sphere(); S = L.map((o) => { const id = B.addInstance(G.get(o.name)[2]); B.setMatrixAt(id, o.m); B.setColorAt(id, o.tint ? c0.set(o.tint) : WHITE); bs.copy(archGeo(o.name).boundingSphere).applyMatrix4(o.m); let z = -1; if (!o.int) { z = Z.addInstance(H.get(o.name)); Z.setMatrixAt(z, o.m); } else B._colorsTexture.image.data[id * 4 + 3] = 0; return { id, z, l: G.get(o.name), c: bs.center.clone(), r: bs.radius, lod: 2, on: true, grp: o.grp, int: o.int }; }); B._colorsTexture.needsUpdate = true;
      const cull = Z.onBeforeRender; Z.onBeforeRender = () => { Z._multiDrawCount = 0; }; Z.onBeforeShadow = (r, o, c, sc, g, m) => cull.call(Z, r, null, sc, g, m); Z.castShadow = true; Z.frustumCulled = false; Z.matrixAutoUpdate = false; Z.name = 'arch2 bóng'; parent.add(Z);
      B.castShadow = false; B.receiveShadow = true; B.frustumCulled = false; B.matrixAutoUpdate = false; B.name = 'arch2'; B.userData.noMerge = Z.userData.noMerge = true; parent.add(B); return B;
    },
    covers(x, z) { // có nằm trong lòng một công trình không (đo theo khung thật của từng mô hình)
      if (!foot) foot = L.filter((o) => !o.int && !/^(san|tr_|be_phun|bridge|cong$|bien|ben_cau|cot_co|rong|goal$|cot_ro|den_san|bang_ti|tower|swing|slide|see|sandbox|o_bien)/.test(o.name)).map((o) => { const g = archGeo(o.name).boundingBox; return { i: o.m.clone().invert().elements, g, r: o.name === 'arena' ? 19 : 0 }; });
      if (W2.some((w) => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1)) return true;
      return foot.some(({ i, g, r }) => { const u = i[0] * x + i[8] * z + i[12], v = i[2] * x + i[10] * z + i[14]; return r ? Math.hypot(u, v) < r : u > g.min.x && u < g.max.x && v > g.min.z && v < g.max.z; });
    }, rect(b) { W2.push(b); },
    hide(grp, h) { if (!!GR.get(grp) !== h) { GR.set(grp, h); dirty = true; } }, // ẩn cả nhóm (cả bóng đổ)
    show(set) { const k = set.join(); if (k !== inner) { inner = k; self.ints = new Set(set); dirty = true; } }, ints: new Set(), // những nhóm được hiện nội thất
    night(n) { U.uNt.value = n; }, box(b) { b ? U.uIn.value.set(b.x0 - 0.6, b.z0 - 0.6, b.x1 + 0.6, b.z1 + 0.9) : U.uIn.value.set(0, 0, 0, 0); },
    update(c, on = 1) {
      const lv = on + (globalThis.THL_LOW ? 10 : 0); if (lv !== lastOn) { lastOn = lv; dirty = true; } // đổi mức đồ hoạ lúc đứng yên cũng tính lại
      if (!B || (!dirty && Math.abs(c.x - cx) + Math.abs(c.z - cz) + Math.abs(c.y - cy) < 1.5)) return; cx = c.x; cz = c.z; cy = c.y; dirty = false; const low = globalThis.THL_LOW ? 0.3 : 1;
      for (const s of S) {
        const hid = !!GR.get(s.grp), v = !hid && (!s.int || self.ints.has(s.grp)); if (v !== s.on) { s.on = v; B.setVisibleAt(s.id, v); } if (s.z >= 0 && hid !== s.hz) { s.hz = hid; Z.setVisibleAt(s.z, !hid); } if (!v) continue;
        const d = Math.max(0, Math.hypot(s.c.x - c.x, s.c.y - c.y, s.c.z - c.z) - s.r * 0.6) / (on * low * (s.int ? 0.75 : 1)); let l = d < DIST[0] * (s.lod === 0 ? 1.08 : 1) ? 0 : d < DIST[1] * (s.lod === 1 ? 1.05 : 1) ? 1 : 2;
        if (self.forced >= 0) l = self.forced; if (l !== s.lod) { s.lod = l; B.setGeometryIdAt(s.id, s.l[l]); }
      }
    }, forced: -1, touch() { dirty = true; },
  };
  return self;
}
