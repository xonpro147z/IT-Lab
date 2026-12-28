// Nước và bầu trời mới (thử nghiệm) – phần dùng chung: công tắc, mô hình (tools/blender-sea), biến màu, ảnh vân nước.
// Nước (water2) và trời (sky2) bật tắt riêng: nước đọc màu trời từ S, bản trời nào cũng ghi vào S.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';

const pref = (k) => { try { return !!JSON.parse(localStorage.getItem('thl.ic3.prefs'))[k]; } catch { return false; } };
const wantW = !globalThis.THL_TINY && !!(globalThis.THL_WATER2 ?? pref('water2')), wantS = !globalThis.THL_TINY && !!(globalThis.THL_SKY2 ?? pref('sky2'));
export const KIT = new Map(); // tên → hình có màu đỉnh
if (wantW || wantS) try { const g = await new GLTFLoader().loadAsync(new URL('./models/sea/sea.glb', import.meta.url).href); g.scene.traverse((o) => { if (o.isMesh) KIT.set(o.name, o.geometry); }); } catch (e) { console.warn('Không tải được biển mới, dùng biển cũ', e); }
export const water2 = () => wantW && KIT.size > 0;
export const sky2 = () => wantS && KIT.size > 0;
export const SEA = -0.85, LOW = !!globalThis.THL_LOW;

const c = (h) => ({ value: new THREE.Color(h) }), n = (v) => ({ value: v }), v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
export const S = { // ShaderMaterial giữ nguyên tham chiếu tới từng { value } nên cập nhật một lần là mọi nơi đổi
  uTime: n(0), sTop: c('#4196da'), sMid: c('#88cdef'), sHor: c('#d3eee9'), sGlow: c('#fff2d5'), sSun: v3(0, 1, 0), sSunC: c('#fff1da'), sSunV: n(1), sMoon: v3(0, 1, 0), sMoonV: n(0), sDay: n(1), sNight: n(0),
  sLit: c('#fff8eb'), sDark: c('#a1bfd5'), wA: c('#a8f0e0'), wB: c('#4dd3c9'), wC: c('#2d9ec9'), wD: c('#206da2'), uRain: n(0), uWind: n(0.35), uWave: n(1), uFogN: n(80), uFogF: n(200), uAmb: n(1),
  tW: n(null), tShore: n(null), uBox: { value: new THREE.Vector3(20, -67, 500) }, tRoof: n(null),
};
export const pick = (...k) => Object.fromEntries(k.map((x) => [x, S[x]]));
export const WET = { value: 0 }; // độ ướt của mặt đất (isle.js, envkit.js, archkit.js đọc)

// R, G: độ nghiêng gợn · B: vân sáng dưới đáy · A: vân bọt. Lát kín, vẽ bằng công thức nên không cần tệp ảnh
export function waterTex() {
  if (S.tW.value) return S.tW.value;
  const N = 256, d = new Uint8Array(N * N * 4), T = Math.PI * 2; let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const W = Array.from({ length: 22 }, (_, i) => { const k = 2 + Math.floor(i * 0.55), a = r() * T; return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * T, 1 / (1 + k * 0.45)]; }), C = 9, P = Array.from({ length: C * C }, () => [r(), r()]);
  const g = Array.from({ length: 5 }, (_, o) => { const m = 6 << o; return [m, Array.from({ length: m * m }, r)]; }), vn = ([m, a], x, y) => { x *= m; y *= m; const i = Math.floor(x), j = Math.floor(y), f = x - i, q = y - j, u = f * f * (3 - 2 * f), v = q * q * (3 - 2 * q), h = (p, t) => a[(t % m) * m + (p % m)]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N; let nx = 0, ny = 0; for (const [a, b, p, w] of W) { const q = Math.cos((a * x + b * y) * T + p) * w; nx += a * q; ny += b * q; }
    const wx = x + Math.sin(y * T * 2) * 0.012, wy = y + Math.cos(x * T * 2) * 0.012, cx = Math.floor(wx * C), cy = Math.floor(wy * C); let d1 = 9, d2 = 9;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = P[((cy + v + C) % C) * C + ((cx + u + C) % C)], q = Math.hypot(cx + u + p[0] - wx * C, cy + v + p[1] - wy * C); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    let f = 0, w = 0.5; for (const o of g) { f += vn(o, x, y) * w; w *= 0.5; }
    const k = (j * N + i) * 4; d[k] = 128 + Math.max(-127, Math.min(127, nx * 11)); d[k + 1] = 128 + Math.max(-127, Math.min(127, ny * 11)); d[k + 2] = 255 * Math.max(0, 1 - (d2 - d1) * 2.6) ** 2; d[k + 3] = 255 * Math.min(1, f / 0.97);
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = LOW ? 1 : 2; t.needsUpdate = true; return (S.tW.value = t);
}

export const SKY_GLSL = `uniform vec3 sTop, sMid, sHor, sGlow, sSun, sSunC, sMoon; uniform float sSunV, sMoonV, sNight;
  vec3 skyCol(vec3 d){ float h = max(d.y, 0.0); vec3 c = mix(sHor, sMid, smoothstep(0.0, 0.26, h)); c = mix(c, sTop, smoothstep(0.1, 0.8, h));
    vec2 a = normalize(d.xz + 1e-4), b = normalize(sSun.xz + 1e-4); float low = 1.0 - smoothstep(0.05, 0.55, abs(sSun.y)), az = max(dot(a, b), 0.0), s = max(dot(d, sSun), 0.0);
    c = mix(c, sGlow, (pow(az, 4.0) * pow(1.0 - clamp(h * 1.7, 0.0, 1.0), 3.0) * low * 0.75 + pow(s, 7.0) * 0.32) * sSunV); return c + vec3(0.42, 0.5, 0.72) * pow(max(dot(d, sMoon), 0.0), 40.0) * 0.16 * sMoonV; }`;
export const SKYU = () => pick('sTop', 'sMid', 'sHor', 'sGlow', 'sSun', 'sSunC', 'sMoon', 'sSunV', 'sMoonV', 'sNight');
// sóng: bốn hướng, bốn nhịp không chia hết cho nhau → không lặp; ngoài khơi có đợt mạnh đợt nhẹ. waveAt() là bản cho thuyền
const WV = [[0.052, 0.031, 0.62, 0.2], [-0.041, 0.083, 0.81, 0.13], [0.145, -0.061, 1.23, 0.075], [0.09, 0.21, 1.71, 0.04]];
export const WAVE_GLSL = `uniform float uTime, uWave, uWind; uniform sampler2D tShore; uniform vec3 uBox;
  float shoreD(vec2 p){ return texture2D(tShore, (p - uBox.xy) / uBox.z + 0.5).r * 48.0; } // mét tới bờ gần nhất
  vec3 wave(vec2 p){ float g = 0.72 + 0.4 * sin(p.x * 0.013 + uTime * 0.11) * sin(p.y * 0.017 - uTime * 0.07); vec3 r = vec3(0.0); float a;
    ${WV.map(([x, z, w, a]) => `a = p.x * ${x.toFixed(4)} + p.y * ${z.toFixed(4)} + uTime * ${w.toFixed(3)}; r += vec3(cos(a) * ${(x * a).toFixed(5)}, sin(a) * ${a.toFixed(3)}, cos(a) * ${(z * a).toFixed(5)});`).join('\n    ')}
    return r * g * uWave * (0.75 + uWind * 0.8); }`;
export const waveAt = (x, z, t) => { let y = 0; for (const [a, b, w, k] of WV) y += Math.sin(a * x + b * z + t * w) * k; return y * (0.72 + 0.4 * Math.sin(x * 0.013 + t * 0.11) * Math.sin(z * 0.017 - t * 0.07)) * S.uWave.value * (0.75 + S.uWind.value * 0.8); };
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'; // tone mapping chỉ có tác dụng khi vẽ thẳng ra màn hình

// ---------- vật liệu mô hình biển: màu đỉnh, bơi uốn mình / vỗ cánh / rong đưa tính trên card đồ hoạ ----------
export const seaMat = (kind = '', o = {}) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, name: 'bien2', ...o }), K = (m.userData.k = { uK: { value: new THREE.Vector4(1, 1, 1, 1) } });
  const V = { swim: 'transformed.x += sin(position.z * uK.x - uTime * uK.y + iPh) * uK.z * (1.0 - smoothstep(-uK.w, uK.w, position.z));', whale: 'transformed.y += sin(position.z * uK.x + uTime * uK.y + iPh) * uK.z * (1.0 - smoothstep(-uK.w, uK.w, position.z));', flap: 'transformed.y += abs(position.x) * sin(uTime * uK.y + iPh) * uK.z * (0.35 + 0.65 * smoothstep(-0.3, 0.5, sin(uTime * 0.31 + iPh * 2.0)));', weed: 'transformed.xz += vec2(sin(uTime * 1.1 + iPh), cos(uTime * 0.9 + iPh)) * position.y * position.y * 0.16;' }[kind];
  m.onBeforeCompile = (h) => { h.uniforms.uTime = S.uTime; h.uniforms.uWet = WET; h.uniforms.uK = K.uK; if (V) h.vertexShader = 'uniform float uTime; uniform vec4 uK;\n' + h.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float iPh = 0.0;
    #ifdef USE_INSTANCING
      iPh = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
    #endif
    ${V}`); };
  m.customProgramCacheKey = () => 'bien2' + kind; return m; };
