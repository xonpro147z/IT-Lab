// IT Island – bầu trời & thời tiết: sáng / trưa / chiều / hoàng hôn / tối theo giờ thật trên máy,
// nắng, nhiều mây, mưa, sương mù, giông; mặt biển có sóng, bọt sóng vỗ bờ cát, lấp lánh nắng; tia nắng ở bãi biển.
import * as THREE from 'three';
import { KARST, SNOW, groundMat } from './isle.js';
import { env2, GCOL } from './envkit.js';
import { LIGHT2 } from './light2.js';
import { water2, sky2, S } from './sea2.js';
import { createOcean } from './ocean2.js';
import { createSky2, sample2, feedSky, dev } from './sky2.js';
import { fall } from './seasons.js';

const KEYS = [ // giờ, trời phía trên, chân trời, ánh sáng trời, nắng, màu nắng
  [0, '#0b1026', '#1c2a4a', 0.35, 0.0, '#8fa8ff'],
  [4.8, '#141d40', '#2c3a66', 0.4, 0.0, '#8fa8ff'],
  [6.0, '#5b84c4', '#ffb38a', 0.8, 0.6, '#ffc58a'],
  [7.5, '#58b8ff', '#d3f0ff', 1.5, 1.5, '#fff4e4'],
  [12, '#45abff', '#c8ecff', 1.7, 1.95, '#fff8ea'],
  [15.5, '#57aeff', '#ffe9c4', 1.6, 1.85, '#ffecce'],
  [17.6, '#5a6fb8', '#ff9a5a', 1.05, 1.3, '#ffa860'],
  [18.6, '#3a3f80', '#ff7a5a', 0.7, 0.5, '#ff7a4c'],
  [19.6, '#121a3a', '#2a3260', 0.38, 0.0, '#8fa8ff'],
  [24, '#0b1026', '#1c2a4a', 0.35, 0.0, '#8fa8ff'],
];
export const SHOWS = [['rise', 'Xem mặt trời mọc', '🌄'], ['set', 'Xem mặt trời lặn', '🌇']]; // tua nhanh 1 giờ rưỡi trong ~45 giây
export const PHASES = [['dawn', 'Bình minh', '🌅', 5, 7], ['morning', 'Buổi sáng', '☀️', 7, 11], ['noon', 'Buổi trưa', '🌞', 11, 14], ['afternoon', 'Buổi chiều', '🌤️', 14, 17], ['sunset', 'Hoàng hôn', '🌇', 17, 19], ['night', 'Buổi tối', '🌙', 19, 29]];
export const WEATHER = { ...(sky2() ? { blue: ['Trời trong', '🌤️'] } : {}), clear: ['Nắng đẹp', '☀️'], rainbow: ['Cầu vồng', '🌈'], cloudy: ['Nhiều mây', '⛅'], ...(sky2() ? { overcast: ['Âm u', '☁️'], drizzle: ['Mưa nhỏ', '🌦️'], snow: ['Tuyết', '❄️'] } : {}), rain: ['Mưa', '🌧️'], fog: ['Sương mù', '🌫️'], storm: ['Giông', '⛈️'] };
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
function sample(h) {
  for (let i = 0; i < KEYS.length - 1; i++) { const a = KEYS[i], b = KEYS[i + 1]; if (h >= a[0] && h <= b[0]) { const t = (h - a[0]) / (b[0] - a[0]); return { top: lerpC(a[1], b[1], t), hor: lerpC(a[2], b[2], t), hemi: a[3] + (b[3] - a[3]) * t, sun: a[4] + (b[4] - a[4]) * t, sunCol: lerpC(a[5], b[5], t) }; } }
  return sample(0);
}
export const phaseOf = (h) => { const x = h < 5 ? h + 24 : h; return PHASES.find((p) => x >= p[3] && x < p[4]) || PHASES[5]; };
// thời tiết tự động: đổi mỗi 2 giờ, giống nhau trên mọi máy (dựa theo ngày giờ)
export function autoWeather(d = new Date()) {
  const slot = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() + Math.floor(d.getHours() / 2) * 0.01;
  let s = Math.floor(slot * 100) >>> 0; s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; const r = (s % 1000) / 1000;
  return r < 0.4 ? 'clear' : r < 0.47 ? 'rainbow' : r < 0.7 ? 'cloudy' : r < 0.85 ? 'rain' : r < 0.95 ? 'fog' : 'storm';
}

// cát dốc xuống nước: sẫm và bóng dần chỗ sóng liếm tới, viền ướt nhấp nhô theo nhịp sóng
function wetSand() { // cùng chất cát với mặt đất nên không lộ chỗ nối
  const m = groundMat(), was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (h, r) => { was.call(m, h, r); h.uniforms.uTime = S.uTime; h.uniforms.tW = S.tW; h.uniforms.sHor = S.sHor;
    h.fragmentShader = 'uniform float uTime; uniform sampler2D tW; uniform vec3 sHor; float sWet = 0.0;\n' + h.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
      { vec4 g = texture2D(tW, vGw.xz * 0.23), g2 = texture2D(tW, vGw.zx * 0.041); float e = -0.42 + 0.1 * sin(uTime * 0.55 + vGw.z * 0.35) + (g2.a - 0.5) * 0.34; sWet = 1.0 - smoothstep(e - 0.1, e + 0.22, vGw.y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.52, 0.42), sWet * smoothstep(-1.45, -0.8, vGw.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.88), (1.0 - smoothstep(0.0, 0.035, abs(vGw.y - e - 0.17))) * smoothstep(0.4, 0.65, g.a) * 0.45); } // rìa bọt khô để lại`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, sHor, sWet * 0.3 * pow(1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0), 2.0));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => key + 'uot'; return m;
}

export function createSky({ scene, W, sun, hemi, renderer, ISLAND_R, mat, store }) {
  const cfg = Object.assign({ time: 'real', weather: 'auto' }, store.get('thl.ic3.sky', {}));
  const save = () => store.set('thl.ic3.sky', cfg);
  const V2 = sky2(), WA = water2(); // trời mới, nước mới: bật riêng từng cái
  const U = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunVis: { value: 1 }, uMoon: { value: new THREE.Vector3() }, uMoonVis: { value: 0 } };
  // ---------- vòm trời ----------
  const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({ name: 'SkyLinear',
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uTop, uHor, uSun, uSunCol, uMoon; uniform float uSunVis, uMoonVis; varying vec3 vD;
      void main(){ float h = vD.y; vec3 c = mix(uHor, uTop, pow(clamp(h,0.0,1.0),0.55)); if(h<0.0) c = mix(uHor, uHor*0.8, clamp(-h*4.0,0.0,1.0));
        float s = max(dot(vD, uSun), 0.0); c += uSunCol*(pow(s,900.0)*2.5 + pow(s,12.0)*0.35)*uSunVis;
        float low = 1.0 - smoothstep(0.0, 0.35, abs(uSun.y)); vec2 hd = normalize(vD.xz + 1e-4), sd = normalize(uSun.xz + 1e-4); float az = max(dot(hd, sd), 0.0);
        c += vec3(1.0,0.45,0.18) * pow(az, 5.0) * pow(1.0 - clamp(abs(h)*2.2, 0.0, 1.0), 3.0) * low * 0.75 * uSunVis; // ráng chiều / ráng sáng ở chân trời
        float m = max(dot(vD, uMoon), 0.0); c += vec3(0.85,0.9,1.0)*(smoothstep(0.9993,0.9996,m)*1.2 + pow(m,60.0)*0.12)*uMoonVis;
        gl_FragColor = vec4(c,1.0); }`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  // ---------- đĩa mặt trời & mặt trăng (thấy rõ lúc mọc / lặn) ----------
  const discTex = (inner, outer) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.22, inner); gr.addColorStop(0.3, outer); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex('#fffbe8', 'rgba(255,200,120,0.45)'), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  const moonDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(235,240,255,1)'); gr.addColorStop(0.38, 'rgba(225,232,255,1)'); gr.addColorStop(0.45, 'rgba(180,200,255,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(160,170,200,0.55)'; for (const [x, y, r] of [[52, 54, 7], [74, 70, 5], [60, 78, 4], [72, 50, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, depthWrite: false, fog: false }));
  for (const d of [sunDisc, moonDisc]) { d.renderOrder = -9; d.frustumCulled = false; scene.add(d); }
  // ---------- cầu vồng (sau mưa / trời có cầu vồng), luôn ở phía đối diện mặt trời ----------
  const rainbow = new THREE.Mesh(new THREE.RingGeometry(150, 172, 96, 1, 0, Math.PI), new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vR; void main(){ vR = (length(position.xy) - 150.0) / 22.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uA; varying float vR; vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }
      void main(){ float t = clamp(vR,0.0,1.0); vec3 c = hue(0.78 - t*0.78); float e = smoothstep(0.0,0.12,t)*smoothstep(1.0,0.82,t); gl_FragColor = vec4(c*e*uA*0.55, 1.0); }`,
  }));
  rainbow.renderOrder = -8; rainbow.frustumCulled = false; scene.add(rainbow);
  // ---------- sao ----------
  const starG = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 900; i++) { const u = Math.random(), v = Math.random() * 0.9 + 0.08, th = u * Math.PI * 2, ph = Math.acos(1 - v); sp.push(Math.sin(ph) * Math.cos(th) * 400, Math.cos(ph) * 400, Math.sin(ph) * Math.sin(th) * 400); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.frustumCulled = false; scene.add(stars);
  // ---------- mây ----------
  const puff = document.createElement('canvas'); puff.width = puff.height = 128; { const g = puff.getContext('2d'); for (let k = 0; k < 26; k++) { const a = k * 2.4, q = Math.sqrt(k / 26) * 34, x = 64 + Math.cos(a) * q, y = 66 + Math.sin(a) * q * 0.7, r = 26 - q * 0.3, gr = g.createRadialGradient(x, y - 4, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,0.32)`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } }
  const cloudM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(puff), transparent: true, depthWrite: false, opacity: 0.95 }); // mây mềm: thẻ ảnh luôn quay về camera
  const clouds = [];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(); const n = 3 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) { const m = new THREE.Sprite(cloudM), s = 15 + Math.random() * 12; m.position.set(k * 6 - n * 3, Math.random() * 2, (Math.random() - 0.5) * 6); m.scale.set(s, s * 0.62, 1); g.add(m); }
    const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 120; g.position.set(Math.cos(a) * r, 92 + Math.random() * 22, Math.sin(a) * r); /* cao hơn tầm camera isometric */ g.userData.v = 0.6 + Math.random() * 0.8; scene.add(g); clouds.push(g);
  }
  // ---------- mặt biển có sóng ----------
  const WU = { uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFogNear: { value: 80 }, uFogFar: { value: 190 }, uDay: { value: 1 }, uRain: { value: 0 }, uR: { value: ISLAND_R }, uMoon: { value: new THREE.Vector3() }, uNight: { value: 0 } };
  const waterGeo = new THREE.RingGeometry(ISLAND_R - 2, 580, 200, 48); waterGeo.rotateX(-Math.PI / 2); // đủ xa để phủ cả đảo Học đường (tâm cách gốc ~270, bán kính 72) + tầm nhìn
  const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
    uniforms: WU, transparent: false,
    vertexShader: `uniform float uTime; varying vec3 vW; varying float vH;
      float wave(vec2 p){ return sin(p.x*0.18+uTime*1.3)*0.18 + sin(p.y*0.23-uTime*1.1)*0.14 + sin((p.x+p.y)*0.41+uTime*2.1)*0.06; }
      void main(){ vec3 p = position; float h = wave(p.xz); p.y += h; vH = h; vec4 w = modelMatrix*vec4(p,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime, uFogNear, uFogFar, uDay, uRain, uR, uNight; uniform vec3 uSunDir, uSunCol, uSky, uFog, uMoon; varying vec3 vW; varying float vH;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float rm = length(vW.xz); { float ba = abs(atan(vW.z, -vW.x)); rm -= 7.6*smoothstep(0.60, 0.66, ba); } // mép nước nằm ngoài vành mai rùa, trừ bãi biển
        float r = min(rm, min(length(vW.xz - vec2(140.0,-140.0)), length(vW.xz - vec2(146.0,-226.0))) + uR - 72.0);${globalThis.THL_LOW ? '' : KARST.map(([, x, z, , , kr]) => `
        r = min(r, length(vW.xz - vec2(${x.toFixed(1)},${z.toFixed(1)}))*1.6 + uR - ${(kr * 1.6).toFixed(1)});`).join('')}
        // pháp tuyến gợn sóng nhỏ
        vec2 q = vW.xz*0.35; float e = 0.5;
        float n0 = noise(q + uTime*0.35) + noise(q*2.3 - uTime*0.5)*0.5;
        float nx = noise(q + vec2(e,0.0) + uTime*0.35) + noise((q+vec2(e,0.0))*2.3 - uTime*0.5)*0.5;
        float nz = noise(q + vec2(0.0,e) + uTime*0.35) + noise((q+vec2(0.0,e))*2.3 - uTime*0.5)*0.5;
        vec3 N = normalize(vec3((n0-nx)*1.4, 1.0, (n0-nz)*1.4));
        vec3 V = normalize(cameraPosition - vW);
        float shallow = smoothstep(uR+34.0, uR+1.0, r + (noise(vW.xz*0.06)-0.5)*16.0);
        vec3 deep = mix(vec3(0.05,0.46,0.80), vec3(0.02,0.07,0.16), uNight);
        vec3 shal = mix(vec3(0.24,0.86,0.90), vec3(0.05,0.18,0.25), uNight);
        vec3 col = mix(deep, shal, shallow);
        ${globalThis.THL_LOW ? '' : `{ vec2 cp = vW.xz*0.30 + N.xz*1.5, ci = floor(cp), cf = fract(cp); float c1 = 8.0, c2 = 8.0; for (int j=-1;j<=1;j++) for (int k=-1;k<=1;k++) { vec2 g = vec2(float(j),float(k)), o = vec2(hash(ci+g), hash(ci+g+57.0)); o = 0.5 + 0.4*sin(uTime*0.8 + 6.28*o); float cd = length(g+o-cf); if (cd<c1) { c2=c1; c1=cd; } else if (cd<c2) c2=cd; }
          col += vec3(0.5,0.8,0.68)*pow(1.0-smoothstep(0.0,0.34,c2-c1),2.0)*0.30*shallow*uDay; }`}
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        col = mix(col, uSky, fres*0.55);
        // nắng lấp lánh
        vec3 H = normalize(uSunDir + V); float spec = pow(max(dot(N, H), 0.0), 220.0);
        float glit = step(0.86, noise(vW.xz*3.0 + uTime*2.0)) * pow(max(dot(N,H),0.0), 40.0);
        col += uSunCol*(spec*2.2 + glit*1.4)*uDay*(1.0-uRain*0.8);
        vec3 Hm = normalize(uMoon + V); col += vec3(0.7,0.8,1.0)*pow(max(dot(N,Hm),0.0),300.0)*1.5*uNight;
        // bọt sóng quanh đảo, lan ra rồi rút vào
        float d = r - (uR + 1.2); float tide = 1.2 + sin(uTime*0.9 + noise(vW.xz*0.08)*6.0)*0.9;
        float foam = smoothstep(tide+0.9, tide, d) * smoothstep(-0.5, 0.3, d);
        foam += smoothstep(0.35, 0.0, abs(d - tide - 1.6 - sin(uTime*0.9)*0.6)) * 0.6 * noise(vW.xz*0.9 + uTime);
        foam *= 0.55 + 0.45*noise(vW.xz*1.2 - uTime*0.3);
        col = mix(col, vec3(0.95,0.98,1.0)*(1.0-uNight*0.65), clamp(foam,0.0,1.0));
        // mưa: vòng gợn
        if(uRain>0.01){ vec2 g = floor(vW.xz*0.8); float ph = fract(uTime*1.3 + hash(g)); float ring = abs(length(fract(vW.xz*0.8)-0.5) - ph*0.5); col += vec3(0.6)*smoothstep(0.03,0.0,ring)*(1.0-ph)*uRain*0.5; }
        float fd = length(cameraPosition - vW); float fogF = smoothstep(uFogNear, uFogFar, fd);
        gl_FragColor = vec4(mix(col, uFog, fogF), 1.0);
      }`,
  }));
  water.position.y = -0.85; scene.add(water);
  if (W.water) W.water.visible = false;
  const ocean = WA ? createOcean({ scene, R: ISLAND_R, clear: ISLAND_R - 6 }) : null; if (WA) { scene.remove(water); waterGeo.dispose(); }
  const sk2 = V2 ? createSky2({ scene, store }) : null; if (V2) for (const o of [dome, sunDisc, stars, ...clouds]) scene.remove(o);
  // ---------- bãi cát dốc xuống biển + sóng vỗ bờ ----------
  const a0 = Math.PI * 0.8, a1 = Math.PI * 1.2;
  {
    const g = new THREE.BufferGeometry(), pos = [], idx = [], SEG = 40, ROWS = 6;
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= ROWS; j++) { const a = a0 + ((a1 - a0) * i) / SEG, lip = WA && j === 1, rr = lip ? ISLAND_R + 1.3 : ISLAND_R - 1 + j * 2.2, y = lip ? -0.03 : -Math.pow(j / ROWS, 1.3) * 1.8 + 0.02; /* lip: trùm lên mép nắp đảo màu cỏ */ pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); }
    for (let i = 0; i < SEG; i++) for (let j = 0; j < ROWS; j++) { const k = i * (ROWS + 1) + j; if (WA) idx.push(k, k + ROWS + 1, k + 1, k + 1, k + ROWS + 1, k + ROWS + 2); else /* bản cũ úp mặt xuống nên không thấy dốc cát */ idx.push(k, k + 1, k + ROWS + 1, k + 1, k + ROWS + 2, k + ROWS + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (WA) { const n = pos.length / 3, c = new THREE.Color(env2() ? GCOL.SAND : '#ffe7b0'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(new Float32Array(n).fill(9), 1)); g.setAttribute('aMix', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0, 1]).flat(), 3)); }
    const sand = new THREE.Mesh(g, WA ? wetSand() : mat('#f3dfae')); sand.receiveShadow = true; scene.add(sand);
    // dải bọt sóng chạy lên xuống bờ cát
    const fg = new THREE.PlaneGeometry(1, 1, 40, 1); const fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const u = fp.getX(i) + 0.5, v = fp.getY(i) + 0.5, a = a0 + (a1 - a0) * u; fp.setXYZ(i, a, v, 0); }
    const FU = { uTime: WU.uTime, uR: { value: ISLAND_R }, uNight: WU.uNight };
    const foam = new THREE.Mesh(fg, new THREE.ShaderMaterial({
      uniforms: FU, transparent: true, depthWrite: false,
      vertexShader: `uniform float uTime, uR; varying vec2 vUv; varying float vA;
        void main(){ float a = position.x; float v = position.y; float wav = sin(uTime*0.8 + a*7.0)*0.25 + sin(uTime*0.8)*0.8;
          float rr = uR + 5.0 - wav*2.0 + v*2.6; float y = -pow(clamp((rr-uR+1.0)/13.2,0.0,1.0),1.3)*1.8 + 0.06;
          vUv = vec2(a*8.0, v); vA = 0.6 + 0.4*sin(uTime*0.8 + 1.5);
          gl_Position = projectionMatrix*viewMatrix*vec4(cos(a)*rr, y, sin(a)*rr, 1.0); }`,
      fragmentShader: `uniform float uTime, uNight; varying vec2 vUv; varying float vA;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        void main(){ float edge = smoothstep(0.0,0.25,vUv.y)*smoothstep(1.0,0.55,vUv.y); float lace = 0.6 + 0.4*sin(vUv.x*9.0 + uTime*1.5 + hash(floor(vUv*vec2(20.0,4.0)))*3.0);
          gl_FragColor = vec4(vec3(1.0)*(1.0-uNight*0.6), edge*lace*0.8*vA); }`,
    }));
    foam.frustumCulled = false; foam.renderOrder = 1; if (!WA) scene.add(foam);
  }
  // ---------- tia nắng chiếu xuống bãi biển ----------
  const rayTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,250,220,0)'); gr.addColorStop(0.35, 'rgba(255,245,200,.55)'); gr.addColorStop(1, 'rgba(255,245,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
  const rays = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4 + Math.random() * 5, 40), new THREE.MeshBasicMaterial({ map: rayTex, color: '#fff3c4', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide, fog: false }));
    const a = Math.PI * 0.84 + (i / 8) * 0.32, rr = ISLAND_R - 6 + Math.random() * 18; m.position.set(Math.cos(a) * rr, 15, Math.sin(a) * rr); m.userData.ph = Math.random() * 6; scene.add(m); rays.push(m);
  }
  // ---------- mưa ----------
  const RN = 2200, rg = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6), rs = new Float32Array(RN * 2);
  for (let i = 0; i < RN; i++) { const x = (Math.random() - 0.5) * 70, z = (Math.random() - 0.5) * 70, y = Math.random() * 34, s = Math.random(); rp.set([x, y, z, x, y, z], i * 6); rs[i * 2] = 0; rs[i * 2 + 1] = 1; }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('aTop', new THREE.BufferAttribute(rs, 1));
  const RU = { uTime: { value: 0 }, uC: { value: new THREE.Vector3() }, uAmt: { value: 0 }, uWind: { value: 0.3 } };
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
    uniforms: RU, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uWind; uniform vec3 uC; attribute float aTop; varying float vA;
      void main(){ vec3 p = position; float y = mod(p.y - uTime*26.0, 34.0); vec2 q = uC.xz + mod(p.xz - uC.xz + 35.0, 70.0) - 35.0; /* toạ độ thế giới, cuộn vòng quanh điểm nhìn: mưa không bám theo người */ vec3 w = vec3(q.x - uWind*y*0.3, y + aTop*1.6, q.y); w.x += aTop*uWind*0.3; vA = aTop;
        gl_Position = projectionMatrix*viewMatrix*vec4(w,1.0); }`,
    fragmentShader: 'uniform float uAmt; varying float vA; void main(){ gl_FragColor = vec4(0.8,0.86,0.97, (0.3+vA*0.5)*uAmt); }',
  }));
  rain.frustumCulled = false; if (!V2) scene.add(rain);
  let snowFall = null, snowPts = null; if (V2) { snowFall = fall(scene, globalThis.THL_LOW ? 900 : 2400, { box: 60, h: 20, size: 0.3, maxPx: 10, speed: 1.3, sway: 0.6, map: discTex('rgba(255,255,255,1)', 'rgba(255,255,255,.5)'), colors: ['#ffffff'], opacity: 0.95 }); snowPts = scene.children[scene.children.length - 1]; }
  // ---------- đom đóm ban đêm ----------
  const FF = 140, fgeo = new THREE.BufferGeometry(), fpos = [], fph = [];
  for (let i = 0; i < FF; i++) { const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * (ISLAND_R - 18); fpos.push(Math.cos(a) * r, 0.6 + Math.random() * 2.5, Math.sin(a) * r); fph.push(Math.random() * 6.28); }
  fgeo.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fgeo.setAttribute('aPh', new THREE.Float32BufferAttribute(fph, 1));
  const FFU = { uTime: WU.uTime, uAmt: { value: 0 } };
  const flies = new THREE.Points(fgeo, new THREE.ShaderMaterial({
    uniforms: FFU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime; attribute float aPh; varying float vA; void main(){ vec3 p = position + vec3(sin(uTime*0.5+aPh)*1.5, sin(uTime*0.8+aPh*2.0)*0.6, cos(uTime*0.4+aPh)*1.5); vA = 0.5+0.5*sin(uTime*3.0+aPh*5.0); vec4 mv = modelViewMatrix*vec4(p,1.0); gl_PointSize = 6.0*(20.0/-mv.z)+1.5; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: 'uniform float uAmt; varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d)*vA*uAmt; if(a<0.02) discard; gl_FragColor = vec4(0.85,1.0,0.45,a); }',
  }));
  flies.frustumCulled = false; scene.add(flies);
  // ---------- quầng sáng dưới đèn đường (ban đêm) ----------
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,140,.9)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const lampGlowM = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const haloM = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  for (const l of W.lamps || []) { const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), lampGlowM); p.rotation.x = -Math.PI / 2; p.position.set(l.x, 0.07, l.z); scene.add(p); const s = new THREE.Sprite(haloM); s.scale.set(2.6, 2.6, 1); s.position.set(l.x, l.y ?? 3.1, l.z); scene.add(s); }
  const lampM = mat('#fff3b0', { emissive: '#ffd54f', emissiveIntensity: 0.6 });
  const groundM = mat('#8fd46a'), baseGround = new THREE.Color('#8fd46a');

  // ---------- trạng thái ----------
  const st = { rain: 0, fog: 0, cloud: 0, storm: 0, snow: 0, day: 1, night: 0, flash: 0, hour: 12, weather: 'clear', nextBolt: 6 };
  const hourNow = () => { const t = lock && lock.time ? lock.time : cfg.time; if (typeof t === 'number') return t; return hourOf(t); };
  const hourOf = (time) => { if (time === 'rise' || time === 'set') { const k = ((performance.now() / 1000) % 45) / 45; return time === 'rise' ? 5.3 + k * 2.2 : 16.9 + k * 2.3; } if (time !== 'real') return { dawn: 6, morning: 9, noon: 12.5, afternoon: 15.5, sunset: 18, night: 21.5 }[time] ?? 12; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
  const weatherNow = () => { const w = lock && lock.weather ? lock.weather : cfg.weather; return w === 'auto' || !WX[w] ? autoWeather() : w; };
  //          mưa, sương, mây, giông, tuyết
  const WX = { blue: [0, 0, 0, 0, 0], clear: [0, 0, 0.1, 0, 0], rainbow: [0, 0, 0.1, 0, 0], cloudy: [0, 0, 0.6, 0, 0], overcast: [0, 0, 1, 0, 0], drizzle: [0.35, 0, 0.8, 0, 0], rain: [1, 0, 1, 0, 0], fog: [0, 1, 0.5, 0, 0], storm: [1, 0, 1, 1, 0], snow: [0, 0.15, 0.7, 0, 1] }, WK = ['rain', 'fog', 'cloud', 'storm', 'snow'];
  let onThunder = null, snap = true, lock = null, warm = 4, snowBase = 0; // lock: thầy cô chọn giờ, thời tiết cho cả lớp

  function update(dt, time, focus) {
    const h = hourNow(); st.hour = h; st.weather = weatherNow();
    const w = st.weather, k = snap ? 1 : Math.min(1, dt * 0.5); snap = false; WK.forEach((x, i) => { st[x] += ((dev[x] ?? WX[w][i]) - st[x]) * k; }); if (dev.cloud !== undefined) st.cloud = dev.cloud;
    const p2 = V2 || WA ? sample2(h) : null, s = V2 ? { top: p2.top, hor: p2.hor, hemi: p2.hemi * 1.28, sun: p2.sun * 1.34, sunCol: p2.sunCol } : sample(h);
    // mặt trời đi từ đông (6h) qua đỉnh (12h) tới tây (18h); trăng ngược lại
    const ang = ((h - 6) / 12) * Math.PI, sunDir = new THREE.Vector3(Math.cos(ang) * 0.9, Math.sin(ang), 0.35).normalize();
    const moonA = ((h - 18 + (h < 6 ? 24 : 0)) / 12) * Math.PI, moonDir = new THREE.Vector3(Math.cos(moonA) * 0.8, Math.max(0.15, Math.sin(moonA)), -0.4).normalize();
    st.day = THREE.MathUtils.clamp(sunDir.y * 3 + 0.2, 0, 1); st.night = THREE.MathUtils.clamp(1 - st.day * 1.6, 0, 1);
    // màu trời theo thời tiết
    const gray = new THREE.Color('#8a96a3').multiplyScalar(0.35 + st.day * 0.75), fogC = new THREE.Color('#cfd8dc').multiplyScalar(0.3 + st.day * 0.7);
    const top = s.top.clone().lerp(gray, st.cloud * 0.55 + st.rain * 0.3).lerp(fogC, st.fog * 0.7), hor = s.hor.clone().lerp(gray, st.cloud * 0.45 + st.rain * 0.35).lerp(fogC, st.fog * 0.85);
    if (st.flash > 0) { top.lerp(new THREE.Color('#ffffff'), st.flash * 0.6); hor.lerp(new THREE.Color('#ffffff'), st.flash * 0.6); }
    U.uTop.value.copy(top); U.uHor.value.copy(hor); U.uSun.value.copy(sunDir); U.uSunCol.value.copy(s.sunCol); U.uSunVis.value = Math.max(0, 1 - st.cloud * 0.9 - st.fog) * (sunDir.y > -0.1 ? 1 : 0);
    U.uMoon.value.copy(moonDir); U.uMoonVis.value = st.night * (1 - st.cloud * 0.8);
    // đĩa mặt trời to hơn và đỏ cam khi sát chân trời
    const lowSun = 1 - THREE.MathUtils.clamp(sunDir.y / 0.35, 0, 1);
    sunDisc.position.copy(focus).addScaledVector(sunDir, 380); sunDisc.scale.setScalar(70 + lowSun * 45); sunDisc.material.color.copy(new THREE.Color('#ffffff').lerp(new THREE.Color('#ff7a3c'), lowSun * 0.75)); sunDisc.material.opacity = U.uSunVis.value * THREE.MathUtils.clamp((sunDir.y + 0.08) / 0.08, 0, 1); sunDisc.visible = sunDisc.material.opacity > 0.01;
    moonDisc.position.copy(focus).addScaledVector(moonDir, 380); moonDisc.scale.setScalar(34); moonDisc.material.opacity = U.uMoonVis.value; moonDisc.visible = moonDisc.material.opacity > 0.02;
    // cầu vồng: trời "cầu vồng" (hoặc vừa tạnh mưa) và mặt trời không quá cao
    const rbWant = (w === 'rainbow' ? 1 : 0) * THREE.MathUtils.clamp(st.day * 1.5, 0, 1) * (1 - st.rain) * (1 - st.fog) * (sunDir.y < 0.75 ? 1 : 0.4);
    st.rb = (st.rb || 0) + (rbWant - (st.rb || 0)) * Math.min(1, dt * 0.6);
    rainbow.visible = st.rb > 0.01; if (rainbow.visible) { const anti = new THREE.Vector3(-sunDir.x, 0, -sunDir.z).normalize(); rainbow.position.copy(focus).addScaledVector(anti, 240).setY(-20 - sunDir.y * 60); rainbow.lookAt(focus.x, rainbow.position.y, focus.z); rainbow.material.uniforms.uA.value = st.rb; }
    dome.position.copy(focus); stars.position.copy(focus); stars.material.opacity = st.night * (1 - st.cloud) * 0.9;
    scene.fog.color.copy(hor); scene.fog.near = THREE.MathUtils.lerp(THREE.MathUtils.lerp(80, 45, st.rain), 24, st.fog); scene.fog.far = THREE.MathUtils.lerp(THREE.MathUtils.lerp(200, 150, st.rain), 115, st.fog); /* vẫn thấy rõ quanh nhân vật dù camera kéo xa (trước: sương 4–44 m → trắng xoá) */
    { const k = globalThis.THL_FAR || 1; scene.fog.near *= k; scene.fog.far *= k; } /* mức đồ hoạ thấp: sương gần hơn → vẽ ít vật ở xa (perf.js) */
    if (p2) feedSky(st, time, p2, sunDir, moonDir, scene.fog, U.uSunVis.value, V2 ? null : { top, hor }); if (V2) { scene.fog.color.copy(S.sHor.value); hor.copy(S.sHor.value); top.copy(S.sTop.value); st.haze = p2.haze; }
    // ánh sáng: ban ngày là nắng, ban đêm là trăng (xanh nhạt)
    const dim = 1 - st.cloud * 0.3 - st.rain * 0.45;
    hemi.intensity = (s.hemi * (1 - st.rain * 0.42 - st.cloud * 0.1) + st.flash * (V2 ? 0.8 : 2.5)); // trời mới: chớp dịu, không loé trắng màn hình
    hemi.color.copy(new THREE.Color('#ffffff').lerp(s.sunCol, 0.35 * (1 - st.night)).lerp(new THREE.Color('#9db4ff'), st.night * 0.7).lerp(new THREE.Color('#9aa6b2'), st.rain * 0.5));
    hemi.groundColor.copy(new THREE.Color('#d8d6da') /* nắng hắt sáng: mặt khuất không tối */.multiplyScalar(0.4 + st.day * 0.6));
    const useSun = sunDir.y > 0.02, dir = useSun ? sunDir : moonDir;
    sun.intensity = useSun ? s.sun * dim * (1 - st.fog * 0.5) : 0.35 * (1 - st.cloud * 0.6);
    sun.color.copy(useSun ? s.sunCol : new THREE.Color('#9fb7ff'));
    sun.position.set(focus.x + dir.x * 60, Math.max(8, dir.y * 60), focus.z + dir.z * 60); sun.target.position.set(focus.x, 0, focus.z);
    renderer.toneMappingExposure = 1;
    // nước
    WU.uTime.value = time; WU.uSunDir.value.copy(sunDir); WU.uSunCol.value.copy(s.sunCol); WU.uSky.value.copy(hor.clone().lerp(top, 0.4)); WU.uFog.value.copy(hor); WU.uFogNear.value = scene.fog.near; WU.uFogFar.value = scene.fog.far; WU.uDay.value = st.day * U.uSunVis.value; WU.uRain.value = st.rain; WU.uMoon.value.copy(moonDir); WU.uNight.value = st.night;
    if (ocean) ocean.update(focus);
    if (sk2) { sk2.update(dt, st, focus, warm > 0); sk2.PR(renderer.getPixelRatio()); snowPts.visible = warm > 0 || (st.snow > 0.03 && !snowBase); if (snowPts.visible) { snowPts.material.uniforms.uOp.value = 0.95 * st.snow; snowFall(dt, time, focus.x, focus.z, renderer.getPixelRatio()); } SNOW.value = Math.max(snowBase, st.snow * 0.9); if (warm > 0) warm--; }
    // mây trôi
    cloudM.color.copy(new THREE.Color('#ffffff').lerp(new THREE.Color('#6f7a86'), st.rain * 0.8 + st.storm * 0.2).multiplyScalar(0.35 + st.day * 0.65));
    cloudM.opacity = 0.35 + st.cloud * 0.6;
    if (!V2) clouds.forEach((c, i) => { c.position.x += c.userData.v * dt * (1 + st.storm * 3); if (c.position.x > 180) c.position.x = -180; c.visible = i < 4 + st.cloud * 12; c.position.y = 48 - st.rain * 12 + (i % 4) * 4; });
    // tia nắng: sáng hoặc chiều, trời quang
    const rayV = V2 ? 0 : Math.min(1, st.day * 1.2) * (1 - st.cloud * 0.8) * (1 - st.rain) * (1 - st.fog) * 0.9;
    rays.forEach((r) => { r.material.opacity = rayV * (0.45 + 0.55 * Math.sin(time * 0.5 + r.userData.ph) ** 2); r.lookAt(focus.x, r.position.y, focus.z); r.rotateZ(-Math.atan2(sunDir.x * 0.8, Math.max(0.3, sunDir.y)) * 0.6); r.visible = rayV > 0.01; });
    // mưa, chớp
    RU.uTime.value = time; RU.uC.value.set(focus.x, 0, focus.z); RU.uAmt.value = st.rain; RU.uWind.value = 0.3 + st.storm * 1.2; rain.visible = !V2 && st.rain > 0.02;
    groundM.color.copy(baseGround).multiplyScalar(1 - st.rain * 0.3);
    if (st.storm > 0.6) { st.nextBolt -= dt; if (st.nextBolt <= 0) { st.nextBolt = 6 + Math.random() * 12; st.flash = 1; if (onThunder) setTimeout(onThunder, 400 + Math.random() * 1200); } }
    st.flash = Math.max(0, st.flash - dt * 4);
    // đèn & đom đóm
    const lampOn = THREE.MathUtils.clamp(st.night * 1.3 + st.rain * 0.4 + st.fog * 0.4, 0, 1);
    lampM.emissiveIntensity = 0.3 + lampOn * 2.2; const gk = (globalThis.THL_LOW ? 1 : 0.32) * (LIGHT2 ? 0.4 : 1); /* đã có quầng sáng hậu kỳ thì vẽ quầng giả nhạt đi */ lampGlowM.opacity = lampOn * 0.55 * gk; haloM.opacity = lampOn * 0.8 * gk;
    FFU.uAmt.value = st.night * (1 - st.rain);
    return st;
  }
  const label = () => { const p = phaseOf(st.hour), w = WEATHER[st.weather]; const hh = Math.floor(st.hour), mm = Math.floor((st.hour - hh) * 60); return { clock: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, phase: p[1], icon: st.night > 0.6 && st.weather === 'clear' ? '🌙' : w[1], weather: w[0] }; };
  return { update, label, get cfg() { return cfg; }, ocean, sk2, dev, get lock() { return lock; }, setLock(v) { if (JSON.stringify(v) !== JSON.stringify(lock)) { lock = v; snap = !V2; } }, set snowBase(v) { snowBase = v; SNOW.value = v; }, set(k, v) { cfg[k] = v; save(); snap = !V2 || k === 'time'; /* trời mới: thời tiết chuyển dần */ }, jump() { snap = true; warm = 2; }, get st() { return st; }, set onThunder(f) { onThunder = f; } };
}
