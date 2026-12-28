// Ánh sáng và màu mới (thử nghiệm). Phải nạp TRƯỚC khi vật liệu nào được dịch: tệp này đổi ba mẩu shader chung của three.js
// (sương, đầu ra, tone mapping) nên mọi vật liệu trên đảo tự nhận đèn đường, ánh sáng phòng và sương nhiều lớp mà không phải sửa từng cái.
// Tắt công tắc thì không mẩu nào bị đổi: đảo vẽ y như trước.
import * as THREE from 'three';
import { S, sky2, water2, LOW } from './sea2.js';

const pref = () => { try { return !!JSON.parse(localStorage.getItem('thl.ic3.prefs')).light2; } catch { return false; } };
export const LIGHT2 = !globalThis.THL_TINY && !!(globalThis.THL_LIGHT2 ?? pref());

// ---------- chỉnh màu: phơi sáng, tương phản, bão hoà, độ tươi, ấm lạnh, xanh tím, vùng sáng, vùng tối, gamma; tm: 0 cũ · 1 ACES · 2 AgX · 3 Neutral · 4 Đảo ----------
export const PRESETS = {
  natural: { ten: 'Tự nhiên', exp: 1.05, con: 1.03, sat: 0.97, vib: 0.06, temp: 0.05, tint: 0.03, hi: 0, sh: 0, gam: 1, tm: 3 },
  cozy: { ten: 'Ấm cúng', exp: 1.02, con: 1.05, sat: 0.98, vib: 0.06, temp: 0.36, tint: 0.02, hi: -0.02, sh: 0.02, gam: 1.02, tm: 3 },
  tropical: { ten: 'Nhiệt đới', exp: 1.04, con: 1.14, sat: 1.06, vib: 0.2, temp: 0.03, tint: -0.02, hi: 0, sh: 0, gam: 1, tm: 3 },
  cinematic: { ten: 'Điện ảnh', exp: 0.96, con: 1.26, sat: 0.92, vib: 0.1, temp: 0.06, tint: 0, hi: 0.02, sh: -0.03, gam: 1, tm: 3 },
  pastel: { ten: 'Phấn nhẹ', exp: 1.08, con: 0.92, sat: 0.84, vib: 0.05, temp: 0.04, tint: 0.03, hi: 0, sh: 0.05, gam: 1.06, tm: 3 },
  neutral: { ten: 'Mốc trung tính', exp: 1, con: 1, sat: 1, vib: 0, temp: 0, tint: 0, hi: 0, sh: 0, gam: 1, tm: 3 },
};
export const DEFAULT_PRESET = 'natural';
export const grade = { ...PRESETS[DEFAULT_PRESET] };
export const setPreset = (k) => Object.assign(grade, PRESETS[k]);
// cân bằng trắng: nhân theo kênh, giữ nguyên độ sáng của màu trắng
export const wbOf = ({ temp, tint }) => { const r = 1 + temp * 0.32 + tint * 0.12, g = 1 - tint * 0.2, b = 1 - temp * 0.42 + tint * 0.12, l = r * 0.2126 + g * 0.7152 + b * 0.0722; return [r / l, g / l, b / l]; };
// các đường nén vùng sáng để so sánh; máy học sinh chỉ dịch đúng một đường (all = false)
const TM = {
  0: 'float m = max(c.r, max(c.g, c.b)); if (m > 0.7) c *= (0.7 + 0.3 * (1.0 - exp(-(m - 0.7) / 0.42))) / m;',
  1: 'c /= 0.6; c = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.432951) + 0.238081); c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);',
  2: `{ c = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.088, 0.0433, 0.0113, 0.8956) * c; c = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859) * c;
    c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0); vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
    c = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405) * c; c = pow(max(c, 0.0), vec3(2.2)); c = clamp(mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187) * c, 0.0, 1.0); }`,
  3: '{ float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p > 0.76) { float d = 0.24, q = 1.0 - d * d / (p + d - 0.76); c *= q / p; float g = 1.0 - 1.0 / (0.15 * (p - q) + 1.0); c = mix(c, vec3(q), g); } }',
  // Đảo: bỏ lớp trắng mờ ở vùng tối như Neutral (72%), thẳng tới 0,6 rồi uốn dài (còn chi tiết tới 2,5 lần trắng); hai phần giữ sắc độ, một phần nén từng kênh nên màu rất sáng ngả dịu về trắng thay vì bệt như nhựa
  4: '{ float x = min(c.r, min(c.g, c.b)); c -= 0.72 * (x < 0.08 ? x - 6.25 * x * x : 0.04); float p = max(c.r, max(c.g, c.b)); const float k = 0.6; vec3 a = c; if (p > k) a = c * ((k + 0.4 * (1.0 - exp((k - p) * 2.1))) / p); vec3 b = mix(c, k + 0.4 * (1.0 - exp((k - c) * 2.1)), step(k, c)); c = mix(a, b, 0.35); }',
};
const f = (x) => (+x).toFixed(4), lit = (g) => { const w = wbOf(g); return { gA: `vec4(${f(g.exp)}, ${f(g.con)}, ${f(g.sat)}, ${f(g.vib)})`, gB: `vec4(${w.map(f).join()}, ${f(g.gam)})`, gC: `vec2(${f(g.hi)}, ${f(g.sh)})` }; };
export const gradeGLSL = (all, g) => { const k = g && lit(g), U = g ? '' : 'uniform vec4 gA, gB; uniform vec2 gC; uniform int gT;'; return `${U}
  vec3 gradeCol(vec3 c){ ${g ? `const vec4 gA = ${k.gA}, gB = ${k.gB}; const vec2 gC = ${k.gC};` : ''} c = max(c, 0.0) * gA.x * gB.rgb; ${g ? 'c *= 1.0 + (gA.y - 1.0) * 0.693 * log2(dot(c, vec3(0.2126, 0.7152, 0.0722)) / 0.18 + 0.01);' : 'c = 0.18 * pow(c / 0.18 + 1e-6, vec3(gA.y));'}
    ${all ? Object.entries(TM).map(([i, s]) => `if (gT == ${i}) { ${s} }`).join(' else ') : `{ ${TM[(g || grade).tm]} }`}
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), s = mx > 0.0 ? (mx - mn) / mx : 0.0; c = mix(vec3(l), c, gA.z + gA.w * (1.0 - s)); // độ tươi: chỉ đẩy màu còn nhạt
    ${g && !g.hi && !g.sh ? '' : 'c += gC.x * smoothstep(0.4, 1.0, l) + gC.y * (1.0 - smoothstep(0.0, 0.35, l));'} return ${g && g.gam === 1 ? 'clamp(c, 0.0, 1.0)' : 'pow(clamp(c, 0.0, 1.0), vec3(1.0 / gB.w))'}; }`; };
export const gradeU = () => ({ gA: { value: new THREE.Vector4() }, gB: { value: new THREE.Vector4() }, gC: { value: new THREE.Vector2() }, gT: { value: 3 } });
export function feedGrade(u, boost) { const g = grade, w = wbOf(g); u.gA.value.set(g.exp * boost, g.con, g.sat, g.vib); u.gB.value.set(w[0], w[1], w[2], g.gam); u.gC.value.set(g.hi, g.sh); u.gT.value = g.tm; }

// ---------- số liệu ánh sáng gửi cho mọi vật liệu: mảng dùng chung nên cập nhật một lần ----------
// 0 hộp bản đồ đèn x z cỡ, độ sáng đèn · 1 phòng x0 z0 x1 z1 · 2 sàn, cao, độ vào phòng, sương gần · 3 đèn trần, bù sáng nhân vật · 4 sáng cửa sổ, viền · 5 cờ đang vẽ đảo (w) · 6 màu nắng, vách có cửa sổ (z)
export const K = new Float32Array(28), black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true; black.clone = () => black;
let LM = black; export const lampU = { value: black };
const PARS = `uniform vec4 uL2[7]; uniform sampler2D uLm;
  vec3 lampC(vec2 p){ vec3 c = textureLod(uLm, (p - uL2[0].xy) / uL2[0].z + 0.5, 0.0).rgb; return c * c * 2.0; }
  ${LOW ? 'vec3 lampAt(vec3 w, vec3 n){ return lampC(w.xz) * uL2[0].w * (0.62 + 0.4 * n.y) * exp(-max(w.y - 2.8, 0.0) * 0.3); }' : `vec3 lampAt(vec3 w, vec3 n){ vec3 c = lampC(w.xz), x = lampC(w.xz + vec2(1.4, 0.0)), z = lampC(w.xz + vec2(0.0, 1.4)); const vec3 L = vec3(0.4, 0.4, 0.2); vec2 g = vec2(dot(x - c, L), dot(z - c, L)) / max(dot(c, L), 0.02); // độ dốc của vệt sáng cho biết đèn ở phía nào
    vec3 d = normalize(vec3(g.x * 1.6, 0.55, g.y * 1.6)); return c * uL2[0].w * (0.35 + 0.85 * max(dot(n, d), 0.0)) * exp(-max(w.y - 2.8, 0.0) * 0.3); }`}
  float inRoom(vec3 w, vec3 n){ if (uL2[2].z < 0.004) return 0.0; vec2 a = uL2[1].xy, b = uL2[1].zw, m = (a + b) * 0.5; if (w.x < a.x - 0.6 || w.z < a.y - 0.6 || w.x > b.x + 0.6 || w.z > b.y + 0.9 || w.y < uL2[2].x - 0.6 || w.y > uL2[2].x + uL2[2].y) return 0.0;
    vec2 e = min(w.xz - a, b - w.xz); float edge = min(e.x, e.y); return uL2[2].z * (edge > 0.35 ? 1.0 : step(-0.05, dot(n.xz, m - w.xz))); } // sát tường: chỉ mặt quay vào trong mới là trong nhà
  vec3 roomAt(vec3 w, vec3 n){ vec2 a = uL2[1].xy, b = uL2[1].zw; float zw = w.z > uL2[6].w ? b.y : uL2[6].w, dz = min(w.z - a.y, abs(zw - w.z)), near = exp(-max(dz, 0.0) * 0.24), h = clamp((w.y - uL2[2].x) / uL2[2].y, 0.0, 1.0); vec2 q = abs(fract((w.xz - a) / vec2(4.0, 3.4)) - 0.5);
    vec3 c = uL2[3].rgb * (0.56 + 0.34 * n.y + 0.14 * h) * (1.12 - 0.34 * length(q) * (1.0 - h)); // dãy đèn trần
    c += uL2[4].rgb * near * (0.5 + 0.4 * abs(n.z) + 0.1 * n.y);
    vec3 s = vec3(0.34, 0.56, 0.75); float t = (zw - w.z) / s.z, y = w.y - uL2[2].x + t * s.y, x = fract((w.x + t * s.x) / 2.6); // nắng lọt cửa sổ: lần ngược tia nắng tới tường có cửa
    c += uL2[4].rgb * 2.6 * smoothstep(0.95, 1.15, y) * (1.0 - smoothstep(2.35, 2.6, y)) * smoothstep(0.16, 0.22, x) * (1.0 - smoothstep(0.78, 0.84, x)) * step(0.03, abs(x - 0.5)) * max(dot(n, s), 0.0); return c; }`;
export const L2_PARS = PARS;
export const onIsland = (draw) => { K[23] = 1; try { draw(); } finally { K[23] = 0; } };
if (LIGHT2) {
  const C = THREE.ShaderChunk, g0 = gradeGLSL(false, grade); // máy không hậu kỳ: chỉnh màu ngay trong vật liệu, số viết thẳng vào shader
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', g0 + '\nvec3 CustomToneMapping( vec3 color ) { return gradeCol(color * toneMappingExposure); }');
  if (!/gradeCol/.test(C.tonemapping_pars_fragment)) console.warn('light2: không gắn được tone mapping');
  // sương: xa thì giảm bão hoà và tương phản trước, sau mới hoà vào chân trời
  C.fog_fragment = `#ifdef USE_FOG
    if (uL2[5].w < 0.5) { gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth)); } else { float d2 = vFogDepth, ff = smoothstep(fogNear, fogFar, d2), ae = (1.0 - exp(-max(d2 - 14.0, 0.0) * 0.0105)) * smoothstep(90.0, 30.0, cameraPosition.y); vec3 fc = fogColor;
      #ifdef TONE_MAPPING
        fc = uL2[5].rgb; // tính một lần mỗi khung ở gradeFog, không tính lại ở từng điểm ảnh
      #endif
      float lf = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor.rgb = mix(mix(gl_FragColor.rgb, vec3(lf), ae * 0.16), fc, max(ff, ae * 0.1)); }
  #endif`;
  // uL2[5].w = 1 chỉ trong lúc vẽ cảnh đảo (onIsland). Tủ đồ và trò chơi nhỏ, nhất là Phòng pha Ánh sáng, dùng chung mẩu shader này nhưng màu phải y nguyên
  C.fog_pars_fragment += `\n#ifdef USE_FOG\n${PARS}\n#endif\n`;
  C.opaque_fragment = `#if defined( USE_FOG ) && ( defined( LAMBERT ) || defined( STANDARD ) || defined( PHONG ) || defined( TOON ) ) && ! defined( L2_OWN )
    if (uL2[5].w > 0.5 && (uL2[0].w > 0.01 || uL2[2].z > 0.004)) { vec3 lw = cameraPosition - vViewPosition * mat3(viewMatrix), ln = normalize(normal * mat3(viewMatrix)); float rk = inRoom(lw, ln);
      if (rk > 0.0) outgoingLight = mix(outgoingLight, diffuseColor.rgb * roomAt(lw, ln) + totalEmissiveRadiance, rk);
      if (uL2[0].w > 0.01) outgoingLight += diffuseColor.rgb * lampAt(lw, ln) * (1.0 - rk); }
  #endif\n` + C.opaque_fragment;
  for (const k of ['lambert', 'phong', 'standard', 'toon', 'physical', 'basic', 'points', 'sprite', 'dashed', 'matcap']) Object.assign(THREE.ShaderLib[k].uniforms, { uL2: { value: K }, uLm: { value: black } });
}

// ---------- bản đồ đèn: mọi đèn đường và biển hiệu gộp vào một ảnh nhìn từ trên xuống; bao nhiêu đèn cũng chỉ tốn một lần đọc ảnh ----------
// L: [x, z, màu, bán kính, độ sáng]
export function bakeLamps(L, box, N = LOW ? 256 : 512) {
  const A = new Float32Array(N * N * 3), c = new THREE.Color(), px = box.z / N;
  for (const [x, z, h, r, k] of L) { c.set(h); const u = ((x - box.x) / box.z + 0.5) * N, v = ((z - box.y) / box.z + 0.5) * N, q = r / px; for (let j = Math.max(0, Math.floor(v - q)); j <= Math.min(N - 1, v + q); j++) for (let i = Math.max(0, Math.floor(u - q)); i <= Math.min(N - 1, u + q); i++) { const d = Math.hypot(i + 0.5 - u, j + 0.5 - v) / q; if (d >= 1) continue; const w = (1 - d * d) ** 2 * k * (0.35 + 0.65 / (1 + d * d * 7)), o = (j * N + i) * 3; A[o] += c.r * w; A[o + 1] += c.g * w; A[o + 2] += c.b * w; } }
  const D = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { for (let k = 0; k < 3; k++) D[i * 4 + k] = Math.min(255, Math.sqrt(Math.min(2, A[i * 3 + k]) / 2) * 255); D[i * 4 + 3] = 255; }
  // thay ruột ảnh 1×1 mà mọi vật liệu đang trỏ tới
  black.image = { data: D, width: N, height: N }; black.minFilter = black.magFilter = THREE.LinearFilter; black.dispose(); black.needsUpdate = true; K.set([box.x, box.y, box.z], 0); LM = black; return D;
}

// ---------- mặt trời, bầu trời, mặt đất, phòng: gọi mỗi khung sau sky.update ----------
export const dev = {}; // Visual Studio ghi đè: sun, hemi, fill, rim, lamp, ao, bloom, thr, warm
const cs = new THREE.Color(), cg = new THREE.Color(), t1 = new THREE.Color(), WH = new THREE.Color('#ffffff'), GRASS = new THREE.Color('#cdbf98'), SANDC = new THREE.Color('#f0cf9a'), SNOWC = new THREE.Color('#e8f0fa'), MOON = new THREE.Color('#b9c8f5'), BULB = new THREE.Color('#ffd9a0'), CEIL = new THREE.Color('#fff3df');
const lum = (c) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; let room = 0, first = true; export const state = { boost: 1, room: 0 };
// cùng công thức với gradeCol bản viết thẳng số, dùng cho màu sương trên máy không hậu kỳ (vào và ra đều là màu màn hình)
export function gradeFog(col, boost, g = grade) {
  const w = wbOf(g), Y = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; let c = [col.r, col.g, col.b].map((v, i) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * boost * g.exp * w[i]);
  const k = 1 + (g.con - 1) * 0.693 * Math.log2(Y(c) / 0.18 + 0.01); c = c.map((v) => v * k); const x = Math.min(...c), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c = c.map((v) => v - o); const p = Math.max(...c);
  if (p > 0.76) { const q = 1 - 0.0576 / (p + 0.24 - 0.76), m = 1 - 1 / (0.15 * (p - q) + 1); c = c.map((v) => v * q / p * (1 - m) + q * m); }
  const l = Y(c), mx = Math.max(...c), s = mx > 0 ? (mx - Math.min(...c)) / mx : 0, a = g.sat + g.vib * (1 - s); return c.map((v) => { v = Math.min(1, Math.max(0, l + (v - l) * a)); return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055; });
}
export function updateLight(dt, st, { sun, hemi, fog, look, box, floor, height, snow = 0 }) {
  const day = st.day, night = st.night, cl = Math.max(0, st.cloud - 0.1), wet = st.rain, sunUp = st.hour > 5.6 && st.hour < 18.4, fed = sky2() || water2();
  // trời rọi xuống: lấy đúng màu trời lúc đó, pha trắng để không nhuộm xanh; đất hắt lên: cỏ hoặc cát tuỳ chỗ đứng, theo màu nắng
  cs.copy(fed ? S.sMid.value : fog.color); cs.multiplyScalar(0.78 / Math.max(0.12, lum(cs))).lerp(WH, 0.74); if (night > 0) cs.lerp(MOON, night * 0.55);
  cg.copy(look.x < -62 ? SANDC : GRASS).lerp(SNOWC, snow * 0.8); if (sunUp) cg.lerp(t1.copy(cg).multiply(sun.color), 0.6); cg.lerp(cs, 0.12 + night * 0.4);
  hemi.color.copy(cs); hemi.groundColor.copy(cg); const warmth = Math.max(0, 1 - Math.abs(st.hour - 17.6) / 1.7, 1 - Math.abs(st.hour - 6.3) / 1.3);
  hemi.intensity = dev.hemi ?? (1.28 * day + 0.98 * night * (1 - day) + 0.72 * (1 - night) * (1 - day)) * (1 + cl * 0.16) * (1 - wet * 0.2) + st.flash * 0.6 + warmth * 0.34;
  const S0 = sunUp ? (2.85 * Math.min(1, day * 1.15) + 0.8 * warmth) * (1 - cl * 0.42) * (1 - wet * 0.5) * (1 - st.fog * 0.5) : 0.72 * (1 - cl * 0.5); sun.intensity = dev.sun ?? S0; if (!sunUp) sun.color.copy(MOON);
  const kin = box ? 1 : 0; room += (kin - room) * (first ? 1 : 1 - Math.exp(-dt * 4.5)); first = false; if (box) { K.set([box.x0, box.z0, box.x1, box.z1], 4); K[8] = floor; K[9] = height; } K[10] = room < 0.004 ? 0 : room; state.room = room;
  t1.copy(CEIL).lerp(BULB, night * 0.45).multiplyScalar(0.4 + 0.12 * night + wet * 0.05); K.set([t1.r, t1.g, t1.b, dev.fill ?? 0.13 + 0.17 * night + 0.05 * wet + 0.07 * warmth], 12);
  t1.copy(cs).lerp(sunUp ? sun.color : cs, 0.5).multiplyScalar(0.7 * day * (1 - cl * 0.35) * (1 - wet * 0.4) + 0.05 * night); K.set([t1.r, t1.g, t1.b, dev.rim ?? 0.5 + 0.2 * night + 0.3 * warmth], 16);
  K[3] = (dev.lamp ?? 1) * 0.31 * Math.min(1, Math.max(0, night * 1.3 + wet * 0.3 + st.fog * 0.25 + Math.max(0, warmth - 0.75) * 0.8)); K.set([sun.color.r * sun.intensity, sun.color.g * sun.intensity, sun.color.b * sun.intensity, box ? box.zw ?? box.z1 : K[27]], 24);
  state.boost = 1 + night * 0.16 + wet * 0.1 + 0.03 * warmth; state.warm = warmth; if (LOW) K.set(gradeFog(fog.color, state.boost), 20);
}
