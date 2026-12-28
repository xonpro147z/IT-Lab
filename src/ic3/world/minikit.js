// Đồ dùng chung của các trò riêng trên đảo: mô hình Blender (tools/blender-architecture/mini.py), vật liệu, khung 3D, bầu trời, hạt hiệu ứng.
// Mô hình chỉ tải khi mở trò lần đầu; hình học gốc được giữ lại, mỗi ván chỉ gộp bản sao rồi trả bộ nhớ khi rời trò.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { stage } from './perf.js';
import { makeAvatar, animate, disposeAvatar } from './avatar.js';

export const LOW = () => !!globalThis.THL_LOW;
export const calm = () => document.body.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const KIT = new Map(), PEND = {};
export const loadMini = () => loadSet('mini');
export function loadSet(file) { // [tên → 3 mức]; tải hỏng thì lần mở sau thử lại
  return PEND[file] || (PEND[file] = new GLTFLoader().loadAsync(new URL(`./models/architecture/${file}.glb`, import.meta.url).href).then((g) => {
    for (const o of g.scene.children) { const m = /^(.+)_(\d)$/.exec(o.name); if (!m || !o.geometry) continue; const s = o.geometry, c = s.attributes.color, n = c.count, C = new Float32Array(n * 3), M = new Float32Array(n);
      for (let i = 0; i < n; i++) { C[i * 3] = c.getX(i); C[i * 3 + 1] = c.getY(i); C[i * 3 + 2] = c.getZ(i); M[i] = Math.floor(c.getW(i) * 31.875 + 0.01); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', s.attributes.position); q.setAttribute('normal', s.attributes.normal); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setAttribute('mt', new THREE.BufferAttribute(M, 1)); q.setIndex(s.index); if (!KIT.has(m[1])) KIT.set(m[1], []); KIT.get(m[1])[+m[2]] = q; } })
    .catch((e) => { delete PEND[file]; throw e; }));
}
export const geoOf = (name, lod = 0) => KIT.get(name)[Math.min(2, lod + (LOW() ? 1 : 0))];

// một vật liệu cho mọi mô hình: độ bóng và phần tự sáng lấy theo mã ở từng đỉnh (thứ tự MAT trong kit.py)
let MATL = null, TINT = null;
export const kitMat = () => MATL || (MATL = make(false));
export const tintMat = () => TINT || (TINT = make(true)); // bản vẽ gộp: màu từng bản chỉ nhuộm phần 'tint'
function make(tint) {
  const R = [0.42, 0.85, 0.7, 0.6, 0.85, 0.9, 0.85, 0.95, 0.12, 0.28, 0.5, 0.8, 0.26, 0.5, 0.3, 0.7];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, name: 'minikit' }); if (tint) m.customProgramCacheKey = () => 'minikit-tint'; m.onBeforeCompile = (h) => {
    h.vertexShader = 'attribute float mt; varying float vMt;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMt = mt;'); if (tint) h.vertexShader = h.vertexShader.replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\n if (mt > 11.5 && mt < 12.5) vColor.rgb *= instanceColor;\n#endif');
    h.fragmentShader = `varying float vMt; const float RG[16] = float[16](${R.map((v) => v.toFixed(2)).join()});\n` + h.fragmentShader.replace('#include <roughnessmap_fragment>', 'int mc = int(vMt + 0.5); float roughnessFactor = RG[mc];')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mc == 9 ? 0.25 : 0.0;').replace('#include <emissivemap_fragment>', 'if (mc == 10) totalEmissiveRadiance += diffuseColor.rgb * 0.75;')
      .replace('#include <opaque_fragment>', '{ float fr = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 4.0); outgoingLight += reflectedLight.indirectDiffuse * fr * (1.0 - roughnessFactor) * 0.9; }\n#include <opaque_fragment>');
  }; return m;
}
const col = new THREE.Color(), v = new THREE.Vector3();
// gộp nhiều khối tĩnh thành một lưới: [hình hoặc tên mô hình, màu (mô hình: màu phần 'tint'), x, y, z, xoay y, tỉ lệ, xoay x, mã chất liệu, xoay z]
export function bake(L, { lod = 0, shadow = true } = {}) {
  const o = new THREE.Object3D(), P = [], nm = new THREE.Matrix3(); let nv = 0, ni = 0;
  for (const it of L) { const g = typeof it[0] === 'string' ? geoOf(it[0], lod) : it[0]; P.push(g); nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), cl = new Float32Array(nv * 3), mt = new Float32Array(nv), ix = new Uint32Array(ni); let a = 0, b = 0;
  L.forEach(([src, c, x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, code = 0, rz = 0], k) => {
    const g = P[k], A = g.attributes, n = A.position.count, kit = typeof src === 'string'; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); nm.getNormalMatrix(o.matrix); if (c) col.set(c); else col.set('#ffffff');
    for (let i = 0; i < n; i++) { const j = (a + i) * 3; v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrix).toArray(pos, j); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(nor, j); const m = kit ? A.mt.getX(i) : code, t = !kit || m === 12; mt[a + i] = m; cl[j] = (kit ? A.color.getX(i) : 1) * (t ? col.r : 1); cl[j + 1] = (kit ? A.color.getY(i) : 1) * (t ? col.g : 1); cl[j + 2] = (kit ? A.color.getZ(i) : 1) * (t ? col.b : 1); }
    const m = g.index ? g.index.count : n; const flip = o.matrix.determinant() < 0; for (let i = 0; i < m; i++) { const q = flip ? i - (i % 3) + 2 - (i % 3) : i; ix[b + i] = a + (g.index ? g.index.getX(q) : q); } a += n; b += m; if (!kit) g.dispose();
  });
  const G = new THREE.BufferGeometry(); for (const [k, d, w] of [['position', pos, 3], ['normal', nor, 3], ['color', cl, 3], ['mt', mt, 1]]) G.setAttribute(k, new THREE.BufferAttribute(d, w)); G.setIndex(new THREE.BufferAttribute(ix, 1)); const m = new THREE.Mesh(G, kitMat()); m.castShadow = m.receiveShadow = shadow; return m;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), ball = (r) => new THREE.SphereGeometry(r, 14, 10), ring = (r, t, n = 28) => new THREE.TorusGeometry(r, t, 10, n).rotateX(Math.PI / 2);
export const flat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
export function drawTex(w, h, f, { repeat, srgb = true } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } t.anisotropy = LOW() ? 1 : 4; return t; }

// khung 3D của một ván. Bộ vẽ dùng lại qua mọi lần mở (perf.js), chỉ cảnh là mới.
export function scene(host, { sky = ['#4fb4f2', '#c9efff'], fog = [90, 260], sunDir = [-14, 26, 12], span = 26, tone = true, hemi = 1.7, sun: sunK = 2.3, shadow = true } = {}) {
  const slot = document.createElement('canvas'); slot.className = 'mn-cv'; host.appendChild(slot); const r = stage(THREE, 'mini', slot), cv = r.domElement; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = tone ? THREE.NeutralToneMapping : THREE.NoToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = shadow && !LOW(); r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio || 1, LOW() ? 1 : 1.5));
  const sc = new THREE.Scene(); sc.background = new THREE.Color(sky[1]); if (fog) sc.fog = new THREE.Fog(sky[1], ...fog); sc.add(new THREE.HemisphereLight('#f4fbff', '#c9d6a8', hemi)); const sun = new THREE.DirectionalLight('#fff0d4', sunK), dir = new THREE.Vector3(...sunDir); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: 90 }); sc.add(sun, sun.target);
  if (sky.length > 1 && fog) { const d = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(sky[0]).convertLinearToSRGB() }, b: { value: new THREE.Color(sky[1]).convertLinearToSRGB() } }, vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 a, b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(0.02, 0.55, h)), 1.0); }' })); d.renderOrder = -1; d.frustumCulled = false; sc.add(d); sc.userData.dome = d; }
  const cam = new THREE.PerspectiveCamera(52, 1, 0.1, 700), avs = [];
  return { sc, cam, sun, cv, r, avatar(L, name, s) { const a = makeAvatar({ ...L, ride: 'none', aura: 'none', back: 'none' }, { name }); a.scale.setScalar(s); avs.push(a); return a; }, step(dt) { for (const a of avs) if (a.visible) animate(a, dt); },
    draw(at) { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const pr = r.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { r.setSize(w, h, false); } if (Math.abs(cam.aspect - w / h) > 1e-4) { cam.aspect = w / h; cam.updateProjectionMatrix(); } /* bộ vẽ dùng chung có thể đã đúng cỡ từ cảnh trước */ if (sc.userData.dome) sc.userData.dome.position.copy(cam.position); sun.target.position.copy(at); sun.position.copy(at).add(dir); r.render(sc, cam); },
    dispose() { avs.forEach((a) => { if (a.parent) a.parent.remove(a); disposeAvatar(a); }); sc.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.userData.kit) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m === MATL || m === TINT) continue; for (const k of ['map', 'emissiveMap', 'normalMap']) if (m[k]) m[k].dispose(); m.dispose(); } }); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } r.renderLists.dispose(); if (host.contains(cv)) cv.remove(); /* cảnh sau có thể đã mượn thẻ canvas này */ } };
}
// nhiều bản của một mô hình trong một lượt vẽ
export function many(sc, geo, n, mat = kitMat(), shadow = false) { const m = new THREE.InstancedMesh(typeof geo === 'string' ? geoOf(geo) : geo, mat, n); if (typeof geo === 'string') m.userData.kit = true; m.frustumCulled = false; m.castShadow = shadow; sc.add(m); return m; }

// hạt: bụi, tia sáng, giọt nước, giấy màu. Một InstancedMesh cho mỗi loại, hết đời thì dùng lại chỗ cũ
export function puffs(sc, n, { geo, color = '#ffffff', opacity = 1, g = 0, drag = 0, grow = 0, spin = 0 } = {}) {
  const N = calm() ? Math.ceil(n / 4) : LOW() ? Math.ceil(n / 2) : n, m = many(sc, geo || new THREE.IcosahedronGeometry(1, 1), N, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })), O = new THREE.Object3D(), D = Array.from({ length: N }, () => ({ t: 1, l: 1, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, s: 1, r: 0 })); let at = 0; O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < N; i++) { m.setMatrixAt(i, O.matrix); m.setColorAt(i, col.set(color)); }
  return { emit(x, y, z, a, b, c, s = 0.3, l = 0.8, cl) { const p = D[at]; Object.assign(p, { t: 0, l, x, y, z, a, b, c, s, r: Math.random() * 6 }); if (cl) { m.setColorAt(at, col.set(cl)); m.instanceColor.needsUpdate = true; } at = (at + 1) % N; },
    step(dt) { let live = 0; for (let i = 0; i < N; i++) { const p = D[i]; if (p.t >= p.l) { if (p.on) { p.on = 0; O.scale.setScalar(0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); live++; } continue; } p.on = 1; live++; p.t += dt; const f = Math.exp(-drag * dt); p.a *= f; p.c *= f; p.b = p.b * f - g * dt; p.x += p.a * dt; p.y += p.b * dt; p.z += p.c * dt; const k = p.t / p.l; O.position.set(p.x, p.y, p.z); O.rotation.set(p.r + spin * p.t, p.r * 2 + spin * p.t * 0.7, 0); O.scale.setScalar(Math.max(0, p.s * (1 + grow * k) * (k > 0.6 ? (1 - k) / 0.4 : 1))); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } if (live) m.instanceMatrix.needsUpdate = true; } };
}
export const PAPER = ['#ffc53d', '#ff8f7d', '#3fd0bd', '#54a8ff', '#c7b3ff'];
export function confetti(p, x, y, z, n = 70) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 5; p.emit(x, y, z, Math.sin(a) * s, 5 + Math.random() * 7, Math.cos(a) * s, 0.16 + Math.random() * 0.12, 1.8 + Math.random(), PAPER[i % 5]); } }
