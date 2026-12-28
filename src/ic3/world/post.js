// Hậu kỳ điện ảnh cho đảo: bóng khe kẽ (AO), quầng sáng, xoá phông nhẹ ở xa, chỉnh màu theo ngày/đêm.
// Vẽ cảnh một lần vào ảnh HDR rồi xử lý; máy yếu không tạo đối tượng này và vẽ thẳng ra màn hình như trước.
import * as THREE from 'three';
import { FullScreenQuad } from '../../vendor/three/postprocessing/Pass.js';
import { LIGHT2, gradeGLSL, gradeU, feedGrade, dev as LD, state as LS } from './light2.js';
import { S } from './sea2.js';
import { UnrealBloomPass } from '../../vendor/three/postprocessing/UnrealBloomPass.js';

// Trời, mây, hạt… là ShaderMaterial tự viết, xuất thẳng màu sRGB. Đổi về màu tuyến tính khi vẽ vào ảnh HDR; vẽ thẳng ra màn hình thì phép đổi triệt tiêu.
// Vật liệu tên …Linear (vòm trời) để nguyên: màu của nó vốn tuyến tính, khớp với màu sương.
let patched = false;
function patchShaders() {
  if (patched) return; patched = true;
  THREE.ShaderMaterial.prototype.onBeforeCompile = function (sh) {
    if (this.isRawShaderMaterial || /colorspace_fragment/.test(sh.fragmentShader) || /CubeUV|Gaussian|Linear$/.test(this.name) || !/gl_FragColor/.test(sh.fragmentShader)) return;
    const i = sh.fragmentShader.lastIndexOf('}'); sh.fragmentShader = sh.fragmentShader.slice(0, i) + '\n gl_FragColor = linearToOutputTexel(sRGBTransferEOTF(gl_FragColor));\n}';
  };
}
const own = (o) => { const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', ...o }); m.onBeforeCompile = () => {}; return m; };
const VIEWPOS = `uniform sampler2D tDepth; uniform mat4 uInv; varying vec2 vUv;
  vec3 vpos(vec2 uv){ vec2 s = vec2(textureSize(tDepth, 0)), t = floor(clamp(uv, 0.0, 0.9999) * s + 0.25); // bám đúng tâm điểm ảnh, lệch nửa điểm là pháp tuyến sai → vệt ngang; + 0.25 vì ảnh nửa cỡ rơi đúng ranh giới hai điểm
    vec4 p = uInv * vec4(vec3((t + 0.5) / s, texelFetch(tDepth, ivec2(t), 0).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;

export function createPost(renderer, scene, camera) {
  patchShaders();
  const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth });
  const aoRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), aoRT2 = aoRT.clone();
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.65, 1.05);
  for (const v of [bloom.materialHighPassFilter, bloom.compositeMaterial, bloom.blendMaterial, ...bloom.separableBlurMaterials]) if (v && v.isShaderMaterial) v.onBeforeCompile = () => {};
  // một điểm ảnh hỏng (NaN, vô cực) mà lọt vào quầng sáng thì loang đen cả màn: lọc ngay ở bước đầu. So bằng bit vì có card bỏ qua isnan
  { const m = bloom.materialHighPassFilter, a = 'vec4 texel = texture2D( tDiffuse, vUv );', f = m.fragmentShader.replace(a, a + ' uvec3 hb = floatBitsToUint(texel.rgb) & 0x7f800000u; if (any(equal(hb, uvec3(0x7f800000u)))) texel.rgb = vec3(0.0); texel.rgb = clamp(texel.rgb, 0.0, 200.0);'); if (f === m.fragmentShader) console.warn('post: không gắn được bộ lọc điểm ảnh hỏng'); m.fragmentShader = f; }
  const px = new THREE.Vector2(), uInv = { value: camera.projectionMatrixInverse };
  const ao = own({
    uniforms: { tDepth: { value: depth }, uInv, uProj: { value: camera.projectionMatrix }, uPx: { value: px }, uN: { value: 16 } },
    fragmentShader: VIEWPOS + `uniform mat4 uProj; uniform vec2 uPx; uniform float uN;
      void main(){ vec3 p = vpos(vUv); if (-p.z > 170.0) { gl_FragColor = vec4(1.0); return; }
        vec3 l = vpos(vUv - vec2(uPx.x, 0.0)), r = vpos(vUv + vec2(uPx.x, 0.0)), d = vpos(vUv - vec2(0.0, uPx.y)), u = vpos(vUv + vec2(0.0, uPx.y));
        vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p, dy = abs(d.z - p.z) < abs(u.z - p.z) ? p - d : u - p, n = normalize(cross(dx, dy));
        float ang = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum = 0.0;
        for (int i = 0; i < 16; i++) { if (float(i) >= uN) break; float f = (float(i) + 0.5) / uN, R = mix(0.12, 1.7, f * f), a = ang + float(i) * 2.39996;
          vec2 o = vec2(cos(a), sin(a)) * R * vec2(uProj[0][0], uProj[1][1]) * 0.5 / -p.z; vec3 q = vpos(vUv + o) - p; float L = length(q) + 1e-4;
          sum += max(0.0, dot(n, q / L) - 0.12) * smoothstep(2.6, 0.4, L); }
        float k = clamp(1.0 - sum / uN * 2.5, 0.0, 1.0); gl_FragColor = vec4(mix(k, 1.0, smoothstep(80.0, 160.0, -p.z))); }` });
  const blur = own({
    uniforms: { tDepth: { value: depth }, uInv, tAO: { value: aoRT.texture }, uDir: { value: new THREE.Vector2() } },
    fragmentShader: VIEWPOS + `uniform sampler2D tAO; uniform vec2 uDir;
      void main(){ float z = vpos(vUv).z, s = 0.0, w = 0.0; for (int i = -4; i <= 4; i++) { vec2 uv = vUv + uDir * float(i); float k = exp(-float(i * i) / 9.0) * exp(-abs(vpos(uv).z - z) * 1.6); s += texture2D(tAO, uv).r * k; w += k; } gl_FragColor = vec4(s / w); }` });
  const comp = own({
    uniforms: { tDepth: { value: depth }, uInv, tC: { value: rt.texture }, tAO: { value: aoRT.texture }, uPx: { value: px }, uFocus: { value: 48 }, uDof: { value: 1 }, uNight: { value: 0 }, uWarm: { value: 0 }, uT: { value: 0 } },
    fragmentShader: VIEWPOS + `uniform sampler2D tC, tAO; uniform vec2 uPx; uniform float uFocus, uDof, uNight, uWarm, uT;
      float coc(float z){ return uDof * (smoothstep(uFocus * 1.35, uFocus * 3.4, z) + 0.8 * smoothstep(uFocus * 0.5, uFocus * 0.15, z)); }
      void main(){ float z = -vpos(vUv).z, c = coc(z); vec3 col = texture2D(tC, vUv).rgb;
        if (c > 0.02) { float w = 1.0; for (int i = 1; i < 22; i++) { float r = sqrt(float(i) / 22.0) * 7.0 * c, a = float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPx; float k = step(0.02, coc(-vpos(uv).z)); col += min(texture2D(tC, uv).rgb, vec3(4.0)) * k; w += k; } col /= w; }
        float o = texture2D(tAO, vUv).r; col *= mix(vec3(0.62, 0.55, 0.72), vec3(1.0), o); // bóng khe nhạt, ngả tím
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, 1.08 - 0.08 * uNight); col *= 1.0 + 0.55 * uNight; col *= 1.16;
        col *= mix(vec3(0.985, 1.0, 1.035), vec3(1.01, 1.0, 0.99), smoothstep(0.05, 0.7, l)); // tối ngả lạnh, sáng ngả ấm
        col *= mix(vec3(1.0), vec3(1.07, 0.99, 0.92), uWarm * step(z, 400.0)); col = mix(col, col * vec3(0.86, 0.95, 1.18), uNight * 0.6);
        float m = max(col.r, max(col.g, col.b)); if (m > 0.7) col *= (0.7 + 0.3 * (1.0 - exp(-(m - 0.7) / 0.42))) / m; // vùng sáng nén mềm, không cháy trắng
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.06);
        vec2 v = vUv - 0.5; col *= 1.0 - (0.10 + 0.24 * uNight) * smoothstep(0.32, 0.86, length(v * vec2(1.05, 0.95)));
        col = mix(col * 12.92, 1.055 * pow(max(col, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
        col += (fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(col, 1.0); }` });
  // Ánh sáng và màu mới: vẫn đúng một pass gộp. Bóng khe chỉ tối phần không có nắng; khử răng cưa (mức không có MSAA) và làm nét dùng chung 4 điểm lân cận
  const comp2 = LIGHT2 ? own({
    uniforms: { ...comp.uniforms, ...gradeU(), sHor: S.sHor, uY: { value: new THREE.Vector4() }, uFx: { value: new THREE.Vector4(0.8, 0.22, 0, 0) }, uHz: { value: 0.16 } },
    fragmentShader: VIEWPOS + `uniform sampler2D tC, tAO; uniform vec2 uPx; uniform float uFocus, uDof, uNight, uT, uHz; uniform vec3 sHor; uniform vec4 uY, uFx; const vec3 Y = vec3(0.2126, 0.7152, 0.0722); ${gradeGLSL(!!globalThis.THL_STUDIO)}
      float coc(float z){ return uDof * 0.7 * (smoothstep(uFocus * 1.5, uFocus * 3.8, z) + 0.7 * (1.0 - smoothstep(uFocus * 0.15, uFocus * 0.45, z))); }
      vec3 T(vec2 uv){ return texture2D(tC, uv).rgb; } float L(vec3 c){ float l = dot(c, Y); return sqrt(l / (1.0 + l)); }
      void main(){ vec3 p = vpos(vUv); float z = -p.z, c = coc(z); vec3 col = T(vUv);
        if (c > 0.02) { float w = 1.0; for (int i = 1; i < 22; i++) { float r = sqrt(float(i) / 22.0) * 7.0 * c, a = float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPx; float k = step(0.02, coc(-vpos(uv).z)); col += min(T(uv), vec3(4.0)) * k; w += k; } col /= w; }
        else if (uFx.y + uFx.z > 0.0) { vec3 a = T(vUv + vec2(-0.6, -0.6) * uPx), b = T(vUv + vec2(0.6, -0.6) * uPx), d = T(vUv + vec2(-0.6, 0.6) * uPx), e = T(vUv + vec2(0.6, 0.6) * uPx); float la = L(a), lb = L(b), ld = L(d), le = L(e), lm = L(col), lo = min(lm, min(min(la, lb), min(ld, le))), hi = max(lm, max(max(la, lb), max(ld, le)));
          if (uFx.z > 0.0 && hi - lo > max(0.035, hi * 0.11)) { vec2 q = vec2(-((la + lb) - (ld + le)), (la + ld) - (lb + le)); float m = 1.0 / (min(abs(q.x), abs(q.y)) + max((la + lb + ld + le) * 0.03, 0.008)); q = clamp(q * m, -6.0, 6.0) * uPx; vec3 A = 0.5 * (T(vUv + q * -0.1667) + T(vUv + q * 0.1667)), B = A * 0.5 + 0.25 * (T(vUv - q * 0.5) + T(vUv + q * 0.5)); float lB = L(B); col = lB < lo || lB > hi ? A : B; }
          else if (z < 170.0) { vec3 mn = min(col, min(min(a, b), min(d, e))), mx = max(col, max(max(a, b), max(d, e))); col = clamp(col + (col - (a + b + d + e) * 0.25) * uFx.y * 4.0 * (1.0 - smoothstep(0.12, 0.4, hi - lo)), mn, mx); } } // kẹp trong khoảng lân cận nên không có viền trắng
        float l = dot(col, Y), o = (1.0 - texture2D(tAO, vUv).r) * uFx.x * (1.0 - 0.72 * smoothstep(0.35, 1.1, l)); col *= mix(vec3(1.0), vec3(0.36, 0.34, 0.42), o);
        if (z < 400.0) { float y = dot(uY, vec4(p, 1.0)); col = mix(col, sHor, uHz * (1.0 - smoothstep(14.0, 45.0, uY.w)) * (1.0 - smoothstep(260.0, 400.0, z)) * (1.0 - exp(-max(z - 45.0, 0.0) * 0.007)) * exp(-max(y, 0.0) * 0.07)); } // hơi ẩm là là mặt đất ở xa
        col = gradeCol(col); vec2 v = vUv - 0.5; col *= 1.0 - (0.07 + 0.1 * uNight) * smoothstep(0.35, 0.9, length(v * vec2(1.05, 0.95)));
        if (uFx.w > 0.5) { float hi = max(col.r, max(col.g, col.b)), lo = min(col.r, min(col.g, col.b)); if (lo > 0.955) col = vec3(1.0, 0.0, 0.1); else if (hi < 0.006) col = vec3(0.0, 0.2, 1.0); }
        col = mix(col * 12.92, 1.055 * pow(max(col, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col)); col += (fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(col, 1.0); }` }) : null;
  const quad = new FullScreenQuad(ao), size = new THREE.Vector2();
  const pass = (m, t) => { quad.material = m; renderer.setRenderTarget(t); quad.render(renderer); };
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  return {
    // 2: đầy đủ · 1: khử răng cưa 2 mẫu, bóng khe 8 mẫu, bỏ xoá phông · 0: chỉ chỉnh màu.
    // Mức nào cũng vẽ qua ảnh HDR: đổi giữa "vẽ thẳng" và "vẽ qua ảnh" bắt máy biên dịch lại mọi shader → đứng hình
    mode: 2, target: rt,
    set(m) { this.mode = m; ao.uniforms.uN.value = m < 2 ? 8 : 16; const n = [0, 2, 4][m];
      if (rt.samples !== n) { rt.samples = n; rt.dispose(); } },
    // st: trạng thái trời; focus: khoảng cách tới nhân vật; dof: 0 tắt xoá phông (bản đồ, chụp ảnh)
    render(st, focus, dof = 1) {
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) { rt.setSize(size.x, size.y); aoRT.setSize(size.x >> 1, size.y >> 1); aoRT2.setSize(size.x >> 1, size.y >> 1); bloom.setSize(size.x >> 1, size.y >> 1); px.set(1 / size.x, 1 / size.y); }
      const auto = renderer.info.autoReset; renderer.info.autoReset = false; renderer.info.reset();
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      if (this.mode) {
      pass(ao, aoRT);
      blur.uniforms.tAO.value = aoRT.texture; blur.uniforms.uDir.value.set(2 * px.x, 0); pass(blur, aoRT2);
      blur.uniforms.tAO.value = aoRT2.texture; blur.uniforms.uDir.value.set(0, 2 * px.y); pass(blur, aoRT);
      const nt = st.night || 0; if (LIGHT2) { bloom.strength = LD.bloom ?? 0.16 + 0.22 * nt; bloom.threshold = LD.thr ?? 1.5 - 0.66 * nt; bloom.highPassUniforms.smoothWidth.value = 0.2; /* trắng nhất dưới nắng trưa là 1,32 nên áo, tường, mây không loé */ } else { bloom.strength = 0.26 + 0.3 * nt; bloom.threshold = 1.05 - 0.3 * nt; } bloom.render(renderer, null, rt, 0, false);
      }
      const u = comp.uniforms; u.uFocus.value = focus; u.uDof.value = this.mode < 2 ? 0 : dof; u.tAO.value = this.mode ? aoRT.texture : white; u.uNight.value = st.night || 0; u.uWarm.value = st.warm || 0; u.uT.value = (u.uT.value + 1) % 61;
      if (LIGHT2) { const v = comp2.uniforms, e = camera.matrixWorld.elements; feedGrade(v, LS.boost); v.uY.value.set(e[1], e[5], e[9], e[13]); v.uFx.value.set(LD.ao ?? 0.8, LD.sharp ?? (renderer.getPixelRatio() < 1.4 ? 0.22 : 0.1), LD.aa ?? (this.mode ? 0 : 1), LD.clip ? 1 : 0); v.uHz.value = LD.haze ?? 0.16; }
      pass(LIGHT2 ? comp2 : comp, null); renderer.info.autoReset = auto;
    },
  };
}
