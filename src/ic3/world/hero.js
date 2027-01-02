// Nhân vật thế hệ mới: các bộ phận nặn trong Blender (models/hero/hero.glb, xem tools/blender-hero), ghép theo bộ đồ em chọn thành MỘT lưới có xương → mỗi nhân vật một lượt vẽ.
// Dùng chung khớp với nhân vật cũ (avatar.js) nên mũ, kính, cánh, đồ cầm tay, xe và mọi động tác vẫn chạy. Máy rất yếu hoặc chưa bật thì dùng nhân vật cũ.
import * as THREE from 'three';
import { load } from './assets.js';
import { hairGeo } from './figure.js';
import { LIGHT2 } from './light2.js';

let want = globalThis.THL_HERO; if (want === undefined) try { want = !!JSON.parse(localStorage.getItem('thl.ic3.prefs')).hero; } catch { want = false; }
const LIB = {}, BN = ['body', 'head', 'armR', 'elbowR', 'armL', 'elbowL', 'legR', 'kneeR', 'footR', 'legL', 'kneeL', 'footL', 'lidR', 'lidL'], BI = Object.fromEntries(BN.map((n, i) => [n, i]));
const FLIP = BN.map((n) => BI[/R$/.test(n) ? n.slice(0, -1) + 'L' : /L$/.test(n) ? n.slice(0, -1) + 'R' : n]);
let NM = null;
if (want && !globalThis.THL_TINY) {
  const [g, t] = await Promise.all([load('hero/hero.glb'), new THREE.TextureLoader().loadAsync(new URL('./models/hero/hero_n.webp', import.meta.url).href).catch(() => null)]);
  if (g && t) { t.flipY = false; t.anisotropy = 4; NM = t; g.scene.traverse((m) => { if (!m.isMesh) return; const k = m.name.match(/^(.+)_([012])$/), a = m.geometry.attributes; if (!k) return; const map = m.skeleton.bones.map((b) => BI[b.name] ?? 0); (LIB[k[1]] = LIB[k[1]] || [])[+k[2]] = { P: a.position, N: a.normal, U: a.uv, C: a.color, J: a.skinIndex, W: a.skinWeight, I: m.geometry.index, map }; }); }
}
export const heroReady = () => !!NM && !!LIB.head;
export const heroParts = () => LIB;

const Z = { SKIN: 0, TOP: 1, TRIM: 2, BOT: 3, BOTD: 4, SHOE: 5, SOLE: 6, ACC: 7, HAIR: 8, RED: 9, WHITE: 10, INK: 11, GOLD: 12, EYEW: 13, IRO: 14, IRI: 15, PUP: 16, LASH: 17, LID: 18, GLINT: 19, BROW: 20 };
const ROUGH = [0.58, 0.8, 0.72, 0.82, 0.84, 0.5, 0.74, 0.6, 0.44, 0.7, 0.55, 0.4, 0.26, 0.16, 0.12, 0.1, 0.08, 0.5, 0.58, 0.1, 0.6]; // theo bảng vật liệu của Antigravity
const COLLAR = ['uniform', 'polo', 'shirt', 'flannel', 'hawaii', 'blouse', 'suit', 'tuxedo', 'doctor', 'giaohang', 'phicong', 'bongda', 'hoaday'], SHORT = ['tee', 'uniform', 'jersey', 'polo', 'overalls', 'dress', 'princess', 'hawaii', 'sailor', 'cheongsam', 'bongda', 'hoaday', 'satin', 'yemtho', 'yem', 'giaohang', 'aolam'], BARE = ['dress', 'tank', 'princess', 'cheongsam', 'dobien'], SKIRTS = ['skirt', 'tutu', 'pleated', 'longskirt', 'mini', 'checkskirt'], GOWN = ['dress', 'princess', 'gown', 'cheongsam', 'hoaday', 'satin', 'yemtho'];
const HAIR3 = { side: ['hair_side', 1], short: ['hair_side', -1], bob: ['hair_bob', 1], pony: ['hair_pony', 1] }, SHUT = { sleepy: 3, star: 3, heart: 3, robot: 3, wink: 1, tongue: 1 }; // mặt nào vẽ mắt bằng nét thay cho mắt khối: 1 = một bên, 3 = cả hai
export const heroShoe = (id) => id === 'sneaker' || id === 'hightop';
// danh sách bộ phận của một bộ đồ: [tên, có soi gương sang bên kia không, chiều]
function pick(L, hatted) {
  const o = [['head'], ['brow']], shut = SHUT[L.face] || 0; if (!(shut & 2)) o.push(['eye', 0, 1]); if (!(shut & 1)) o.push(['eye', 0, -1]);
  const h = !hatted && HAIR3[L.hair]; if (h) o.push([h[0], 0, h[1]]);
  o.push([L.top === 'hoodie' ? 'torso_hoodie' : COLLAR.includes(L.top) ? 'torso_shirt' : 'torso_tee']); if (L.top === 'uniform') o.push(['scarf']);
  if (BARE.includes(L.top)) o.push(['arm', 1]); else if (SHORT.includes(L.top)) o.push(['sleeve_short', 1], ['arm', 1]); else o.push(['sleeve_long', 1], ['hand', 1]);
  const bare = SKIRTS.includes(L.bottom) || GOWN.includes(L.top); if (bare) o.push(['leg', 1]); else { o.push(['pelvis']); if (['shorts', 'chaybo', 'jeanngan', 'quanbong'].includes(L.bottom) && !['yem', 'aolam'].includes(L.top)) o.push(['shorts', 1], ['leg', 1]); else o.push(['pants', 1]); }
  if (heroShoe(L.shoes)) o.push(['shoe', 1]); if (L.back === 'bag') o.push(['backpack']); return o;
}
const c0 = new THREE.Color();
function palette(L, topBase, legCol) {
  const dk = (h, k) => '#' + c0.set(h).multiplyScalar(k).getHexString(), lum = (h) => c0.set(h).getHSL({}).l, white = L.shoeColor === '#ffffff', C = [];
  C[Z.SKIN] = C[Z.LID] = L.skin; C[Z.TOP] = topBase; C[Z.TRIM] = lum(topBase) > 0.9 ? '#d3ddee' : dk(topBase, 0.8); C[Z.BOT] = legCol; C[Z.BOTD] = L.back === 'bag' ? (L.backColor === '#ffffff' ? '#2f4a86' : L.backColor) : dk(legCol, 0.7); C[Z.SHOE] = L.shoeColor; C[Z.SOLE] = '#f3f0ea'; C[Z.ACC] = white ? '#3f86e8' : lum(L.shoeColor) > 0.5 ? '#ffffff' : '#ffcf4a'; C[Z.HAIR] = L.hairColor === '#1b1b1f' ? '#2b2329' : L.hairColor; if (L.back === 'bag') C[Z.ACC] = '#4fa3f0'; C[Z.RED] = '#d8242f'; C[Z.WHITE] = '#fbfbfb'; C[Z.INK] = '#24252c'; C[Z.GOLD] = '#e0aa3a';
  C[Z.EYEW] = '#fdfcfa'; C[Z.IRO] = '#3b1c10'; C[Z.IRI] = '#8f5530'; C[Z.PUP] = '#100806'; C[Z.LASH] = '#2b1a16'; C[Z.GLINT] = '#ffffff'; C[Z.BROW] = lum(L.hairColor) > 0.6 ? dk(L.hairColor, 0.55) : lum(L.hairColor) < 0.12 ? '#2a1d19' : dk(L.hairColor, 0.8); return C.map((h) => c0.set(h).toArray().map((v) => Math.round(Math.sqrt(Math.min(1, v)) * 255)));
}
const BROW = { cool: [-0.018, -0.16], focus: [-0.02, -0.22], wow: [0.035, 0.08], grin: [0.012, 0.05], star: [0.02, 0.05], heart: [0.02, 0.05], sleepy: [0.004, 0.12], sad: [0.012, 0.24] };
// ghép một mức chi tiết
function assemble(L, lod, hatted, pal) {
  const S = pick(L, hatted).flatMap(([n, both, sg = 1]) => { const p = LIB[n] && LIB[n][lod]; return p ? (both ? [[n, p, 1], [n, p, -1]] : [[n, p, sg]]) : []; });
  let nv = 0, ni = 0; for (const [, p] of S) { nv += p.P.count; ni += p.I.count; } const old = L.hair !== 'none' && !(HAIR3[L.hair] && !hatted) ? hairGeo(L.hair, hatted) : null; if (old) { nv += old.attributes.position.count; ni += old.index.count; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), C = new Uint8Array(nv * 4), M = new Uint8Array(nv * 4), D = new Float32Array(nv * 2), J = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), wrap = ['flannel', 'hawaii'].includes(L.top); let v = 0, q = 0;
  for (const [n, p, sg] of S) {
    const torso = n.startsWith('torso'), hd = n === 'head', [by, ba] = n === 'brow' ? BROW[L.face] || [0, 0] : [0, 0];
    for (let i = 0; i < p.P.count; i++) {
      let x = p.P.getX(i), y = p.P.getY(i); const z = p.P.getZ(i), nx = p.N.getX(i) * sg, ny = p.N.getY(i), nz = p.N.getZ(i), k = v + i; let zone = Math.round(p.C.getX(i) * 32); const ao = Math.min(1.5, p.C.getY(i) * 1.6);
      if (n === 'brow') { zone = Z.BROW; if (by || ba) { const s = Math.sign(x), dx = Math.abs(x) - 0.17; y += by + dx * ba; x = s * (dx + 0.17); } }
      P.set([x * sg, y, z], k * 3); N.set([nx * 127, ny * 127, nz * 127, 0], k * 4); if (p.U) U.set([Math.min(1, Math.max(0, p.U.getX(i))) * 65535, Math.min(1, Math.max(0, p.U.getY(i))) * 65535], k * 2); /* chỉ mức 0 có normal map */ C.set(pal[zone] || pal[0], k * 4); C[k * 4 + 3] = 255;
      let dm = 0; if (hd && zone === Z.SKIN) { D.set([Math.max(0.004, Math.min(0.496, x / 0.902 / 2 + 0.25)), (y - 2.282) / 0.88 + 0.5], k * 2); dm = Math.min(1, Math.max(0, (nz - 0.12) * 5)); } else if (torso && zone === Z.TOP) { D.set([0.75 + Math.max(-0.245, Math.min(0.245, x / 1.45)), (y - 0.865) / 1.02], k * 2); dm = wrap ? 1 : Math.min(1, Math.max(0, (nz - 0.3) * 6)); }
      M.set([ROUGH[zone] * 255, dm * 255, zone === Z.GLINT ? 255 : 0, Math.min(255, ao * 170)], k * 4);
      for (let c = 0; c < 4; c++) { const j = p.map[p.J.getComponent(i, c)]; J[k * 4 + c] = sg < 0 ? FLIP[j] : j; W[k * 4 + c] = Math.round(p.W.getComponent(i, c) * 255); } const e = 255 - W[k * 4] - W[k * 4 + 1] - W[k * 4 + 2] - W[k * 4 + 3]; W[k * 4] += e;
    }
    for (let i = 0; i < p.I.count; i += 3) { const a = p.I.getX(i), b = p.I.getX(i + 1), c = p.I.getX(i + 2); I[q++] = v + a; I[q++] = v + (sg < 0 ? c : b); I[q++] = v + (sg < 0 ? b : c); } v += p.P.count;
  }
  if (old) { const a = old.attributes; for (let i = 0; i < a.position.count; i++) { const k = v + i; P.set([a.position.getX(i) * 1.1, 1.82 + a.position.getY(i) * 1.1, a.position.getZ(i) * 1.1], k * 3); N.set([a.normal.getX(i) * 127, a.normal.getY(i) * 127, a.normal.getZ(i) * 127, 0], k * 4); U.set([0, 0], k * 2); C.set(pal[Z.HAIR], k * 4); M.set([ROUGH[Z.HAIR] * 255, 0, 0, Math.min(255, a.color.getX(i) * 170)], k * 4); J[k * 4] = BI.head; W[k * 4] = 255; } for (let i = 0; i < old.index.count; i++) I[q++] = v + old.index.getX(i); }
  const g = new THREE.BufferGeometry(), set = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); set('position', P, 3); set('normal', N, 4, true); set('uv', U, 2, true); set('color', C, 4, true); set('aM', M, 4, true); set('aD', D, 2); set('skinIndex', J, 4); set('skinWeight', W, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0), 2.2); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2.9, 1)); return g;
}
// ---------- nét vẽ trên mặt: miệng, má, mắt cười / sao / tim / rô-bốt (toạ độ 64×64 như bản cũ) ----------
export function heroFace(g, face, mood) {
  const S = g.canvas.height; g.save(); g.clearRect(0, 0, S, S); g.scale(S / 64, S / 64); g.lineCap = g.lineJoin = 'round'; const f = mood || face, INK = '#2b1a16', LIP = '#8a3630';
  const cv = (w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); p.length === 6 ? g.quadraticCurveTo(...p.slice(2)) : g.bezierCurveTo(...p.slice(2)); g.stroke(); }, el = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const cheeks = (a = 0.42) => { for (const x of [14.5, 49.5]) { const r = g.createRadialGradient(x, 46, 0, x, 46, 6.5); r.addColorStop(0, `rgba(255,96,96,${a})`); r.addColorStop(1, 'rgba(255,96,96,0)'); g.fillStyle = r; g.fillRect(x - 8, 38, 16, 16); } }, smile = (w = 4.6, d = 3.4, y = 49.4) => { cv(1.25, LIP, 32 - w, y, 32, y + d, 32 + w, y); cv(0.8, 'rgba(120,50,40,.45)', 32 - w - 0.6, y - 0.8, 32 - w - 0.2, y + 0.1, 32 - w + 0.4, y + 0.4); cv(0.8, 'rgba(120,50,40,.45)', 32 + w + 0.6, y - 0.8, 32 + w + 0.2, y + 0.1, 32 + w - 0.4, y + 0.4); };
  const open = (w, h, y = 48.2) => { g.save(); g.beginPath(); g.moveTo(32 - w, y); g.quadraticCurveTo(32, y + 1.4, 32 + w, y); g.bezierCurveTo(32 + w * 0.9, y + h * 1.3, 32 - w * 0.9, y + h * 1.3, 32 - w, y); g.closePath(); g.fillStyle = '#6e1b28'; g.fill(); g.strokeStyle = LIP; g.lineWidth = 0.9; g.stroke(); g.clip(); el(32, y + h * 1.05, w * 0.7, h * 0.42, '#ff7a86'); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(32 - w * 0.86, y - 1.4, w * 1.72, 3.5, 1.2); g.fill(); g.restore(); };
  const happy = (s, k = 1) => { const x = 32 + s * 11.2; cv(1.7, INK, x - 5, 37, x, 37 - 8 * k, x + 5, 37); }, shape = (x, y, r, c, star) => { g.fillStyle = c; g.beginPath(); if (star) for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.48 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } else { g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y, x - r * 0.9, y - r * 1.2, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.9, y - r * 1.2, x + r * 1.6, y, x, y + r); } g.closePath(); g.fill(); };
  if (face === 'robot') { g.fillStyle = '#17232b'; g.beginPath(); g.roundRect(9, 25, 46, 30, 9); g.fill(); g.fillStyle = '#5ff5e6'; for (const x of [16, 37]) { g.beginPath(); g.roundRect(x, 32, 11, 8, 3); g.fill(); } g.beginPath(); g.roundRect(24, 47, 16, 2.4, 1.2); g.fill(); g.restore(); return; }
  if (face === 'star' || face === 'heart') for (const s of [-1, 1]) { shape(32 + s * 11.2, 35, 7, face === 'star' ? '#ffb300' : '#ff2f62', face === 'star'); el(32 + s * 11.2 - 1.8, 32.6, 1.1, 1.4, 'rgba(255,255,255,.9)'); }
  if (face === 'sleepy') for (const s of [-1, 1]) cv(1.5, INK, 32 + s * 11.2 - 5, 36, 32 + s * 11.2, 40, 32 + s * 11.2 + 5, 36);
  if (face === 'wink' || face === 'tongue') happy(1);
  if (f === 'sad') { cv(1.3, LIP, 28.4, 52, 32, 48.6, 35.6, 52); cheeks(0.2); } else if (f === 'cool') cv(1.4, LIP, 28, 50.6, 33, 52, 37.4, 48.8); else if (f === 'focus') cv(1.4, LIP, 28.6, 50.4, 32, 49.7, 35.4, 50.4); else if (f === 'wow') { el(32, 51, 2.5, 3.2, '#6e1b28'); el(32, 52.6, 1.5, 1.1, '#ff7a86'); cheeks(); } else if (f === 'sleepy') { el(32, 50, 1.9, 1.4, '#6e1b28'); cheeks(); }
  else if (f === 'cat') { cv(1.2, LIP, 27, 48.6, 29.6, 52.2, 32, 49); cv(1.2, LIP, 32, 49, 34.4, 52.2, 37, 48.6); cheeks(); for (const s of [-1, 1]) for (const d of [0, 3]) cv(0.7, 'rgba(70,44,38,.55)', 32 + s * 19, 45 + d, 32 + s * 23, 44 + d * 1.3, 32 + s * 27, 43.6 + d * 1.6); }
  else if (['grin', 'star', 'heart', 'wink'].includes(f)) { open(5.4, 5); cheeks(); } else if (f === 'tongue') { open(4.8, 4.6); el(33.6, 54, 2.4, 2.8, '#ff7a86'); cheeks(); } else { smile(); cheeks(); }
  g.restore();
}
// ánh sáng riêng cho nhân vật (light2): da xuyên sáng nhẹ ở ranh sáng tối, bù sáng theo hướng camera để mặt luôn rõ, viền lấy màu trời và nắng, dải bóng trên tóc. Không thêm đèn nào.
const HERO2 = `{ vec3 V = normalize(vViewPosition); float nv = saturate(dot(V, normal)), sk = 1.0 - step(0.012, abs(vM.x - 0.58)), hr = 1.0 - step(0.012, abs(vM.x - 0.44)); vec3 al = diffuseColor.rgb, up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, SC = vec3(0.0), SD = up;
  #if NUM_DIR_LIGHTS > 0
    SC = directionalLights[0].color; SD = directionalLights[0].direction;
  #endif
  float nl = dot(normal, SD), fl = 0.13, rk = 0.0, rm = pow(1.0 - nv, 3.0), rs = 0.5; vec3 la = vec3(0.0);
  #ifdef USE_FOG
    if (uL2[5].w > 0.5) { vec3 lw = cameraPosition - vViewPosition * mat3(viewMatrix), ln = normalize(normal * mat3(viewMatrix)); fl = uL2[3].a; rs = uL2[4].a; rk = inRoom(lw, ln); if (rk > 0.0) outgoingLight = mix(outgoingLight, al * roomAt(lw, ln) + totalEmissiveRadiance, rk); if (uL2[0].w > 0.01) la = lampAt(lw, ln) * (1.0 - rk); }
  #endif
  outgoingLight += al * SC * RECIPROCAL_PI * (1.0 - rk) * smoothstep(-0.5, 0.08, nl) * (1.0 - smoothstep(0.08, 0.6, nl)) * mix(vec3(0.07), vec3(0.24, 0.1, 0.06), sk);
  outgoingLight += al * (fl * (0.3 + 0.7 * nv) * mix(vec3(1.0), vec3(1.12, 1.02, 0.95), sk) + la * mix(1.0, 1.25, sk));
  outgoingLight += rm * rs * (reflectedLight.indirectDiffuse * 1.5 + SC * 0.07 * saturate(0.35 - dot(V, SD)) * (1.0 - rk) + la * 0.35);
  if (hr > 0.5) { float b = dot(normal, normalize(V * 0.75 + up * 0.8)); outgoingLight += (al * 0.6 + 0.05) * smoothstep(0.93, 0.985, b) * (0.35 + 0.16 * dot(SC, vec3(0.333))); } }
`;
const VS = 'attribute vec4 aM; attribute vec2 aD; varying vec4 vM; varying vec2 vD;\n', FS = 'uniform sampler2D uDecal; varying vec4 vM; varying vec2 vD;\n';
function material(decal, nm) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); if (nm) { m.normalMap = NM; m.normalScale.set(0.85, 0.85); }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDecal = { value: decal }; sh.vertexShader = VS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM; vD = aD;');
    sh.fragmentShader = (LIGHT2 ? '#define L2_OWN\n' : '') + FS + sh.fragmentShader.replace('#include <color_fragment>', 'vec4 dt = texture2D(uDecal, vD); vec3 hc = mix(vColor.rgb * vColor.rgb, dt.rgb, dt.a * vM.y); float ao = max(vM.w, 0.02) * 1.5; diffuseColor.rgb = hc * pow(vec3(ao), vec3(0.75, 1.0, 1.1)' + (LIGHT2 ? ' * 0.6' : '') + ');')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.x;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(vM.z * 0.75);')
      .replace('#include <opaque_fragment>', (LIGHT2 ? HERO2 : 'float rm = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0); outgoingLight += rm * reflectedLight.indirectDiffuse * 1.1;\n') + '#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'hero'; m.userData.hero = decal; return m;
}
// khớp phụ: khuỷu, gối, cổ chân, mí mắt; ref = nhóm có gốc toạ độ trùng khớp cha để đồ cũ gắn vào không phải đổi số
const joint = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const r = new THREE.Group(); r.position.set(-x, -y, -z); g.add(r); g.ref = r; return g; };
export function heroJoints(legs, arms, neck, knees) {
  return { knees, elbows: arms.map((a, i) => joint(a, (i ? 0.01 : -0.01) / 0.92, -0.42 / 0.92, 0)), lids: [-1, 1].map((s) => joint(neck, 0.158 * s, 0.42 - 0.045 + 0.134, 0.349)) };
}
// levels: [[mức, khoảng cách], …]; trả về nhóm LOD đã gắn xương. Gọi khi nhân vật còn đứng ở gốc, chưa xoay khớp nào.
export function buildHero(root, L, { body, neck, legs, arms, J, topBase, legCol, shirt, hatted, levels }) {
  const feet = J.knees.map((k) => joint(k, 0, -0.34, 0)); J.feet = feet; const bones = [body, neck, arms[1], J.elbows[1], arms[0], J.elbows[0], legs[1], J.knees[1], feet[1], legs[0], J.knees[0], feet[0], J.lids[1], J.lids[0]];
  const size = levels[0][0] ? 256 : 512, c = document.createElement('canvas'); c.width = size * 2; c.height = size; const g = c.getContext('2d'); heroFace(g, L.face); if (shirt) g.drawImage(shirt, size, 0, size, size); const decal = new THREE.CanvasTexture(c); decal.colorSpace = THREE.SRGBColorSpace; decal.anisotropy = 4;
  root.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones), pal = palette(L, topBase, legCol), lod = new THREE.LOD(), id = new THREE.Matrix4(); lod.name = 'hero';
  for (const [k, d] of levels) { const m = new THREE.SkinnedMesh(assemble(L, k, hatted, pal), material(decal, !k)); m.bind(sk, id); m.boundingSphere = m.geometry.boundingSphere; m.boundingBox = m.geometry.boundingBox; m.castShadow = true; m.receiveShadow = !k; lod.addLevel(m, d, 0.08); }
  root.add(lod); let mood = ''; lod.userData.mood = (n) => { if (n === mood || L.face === 'robot') return; mood = n; heroFace(g, L.face, n); decal.needsUpdate = true; }; lod.userData.dispose = () => { sk.dispose(); decal.dispose(); }; return lod;
}
// ---------- động tác phụ: gập khuỷu, gối, cổ chân, chớp mắt, nhìn quanh. Chạy sau khi animate() đã đặt vai và hông. ----------
const ELB = { sit: 0.85, dance: 0.8, wave: 0.1, cheer: 0.35, clap: 0.35, fish: 0.5, swim: 0.3, throw: 0.5, highfive: 0.2, heart: 0.5 }, MOOD = { cheer: 'grin', dance: 'grin', heart: 'grin', highfive: 'grin', clap: 'grin', duo: 'grin', wave: 'grin', sad: 'sad', pull: 'focus' };
export function heroMotion(u, dt) {
  const J = u.J, t = u.t, p = u.pose, R = u.ride, sp = Math.min(1.2, u.speed), c = Math.cos(u.ph || 0), mode = R && p === 'idle' ? R.userData.mode : '', walk = !mode && (p === 'idle' || p.startsWith('hold')) && !u.fly;
  u.legs.forEach((h, i) => { let k = 0.04; const a = h.rotation.x, s = i ? 1 : -1; if (walk) k = 0.06 + sp * 0.95 * Math.max(0, s * c); else if (mode === 'bike') k = 1.2 + a * 0.35; else if (mode === 'sit' || mode === 'sitHigh') k = 0.45; else if (p === 'sit' || p === 'piano') k = 1.38; else if (p === 'pat' || p === 'feed') k = i ? 1.15 : 1.45; else if (p === 'dance' || p === 'duo') k = Math.abs(a) * 1.4 + 0.1; else if (p === 'swim') k = 0.35; else if (u.fly) k = 0.5; else if (p === 'cheer') k = 0.25;
    J.knees[i].rotation.x = k; J.feet[i].rotation.x = walk ? Math.max(-0.5, Math.min(0.45, -(a + k) * 0.45)) : p === 'sit' || p === 'piano' ? 0.07 : 0; });
  const held = mode || p === 'pull' || p.startsWith('hold') || p === 'piano' || p === 'pat' || p === 'feed' || p === 'headpat';
  u.arms.forEach((a, i) => { const fwd = Math.max(0, -a.rotation.x); J.elbows[i].rotation.set(held ? 0 : walk ? -0.16 - sp * (0.35 + fwd * 0.7) : -(ELB[p] ?? 0.15), 0, p === 'heart' ? (i ? 1 : -1) * -0.75 : 0); });
  if (walk && sp < 0.05) { u.neck.rotation.y = Math.sin(t * 0.37) * 0.16 * Math.max(0, Math.sin(t * 0.21)); u.neck.rotation.z = Math.sin(t * 0.8) * 0.025; u.arms[0].rotation.z -= 0.03 + Math.sin(t * 2) * 0.012; u.arms[1].rotation.z += 0.03 + Math.sin(t * 2) * 0.012; } else if (walk) u.body.rotation.z = Math.sin(u.ph) * 0.035 * sp;
  u.bk = (u.bk ?? 2) - dt; if (u.bk < -0.16) u.bk = 1.8 + Math.random() * 4; const s = u.bk < 0 ? Math.sin((-u.bk / 0.16) * Math.PI) : 0, open = p === 'sad' ? 0.35 : u.L.face === 'cool' ? 0.32 : 0.03; J.lids.forEach((l) => { const k = Math.max(open, s); if (k < 0.06) l.scale.setScalar(0.001); else l.scale.set(1, k, 1); }); if (p === 'wave') u.arms[1].rotation.z += 0.38; // tay vẫy dang ra khỏi đầu
  if (u.own) u.lod.userData.mood(MOOD[p] || '');
}
