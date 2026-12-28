// Thú bông (từ 2.18): mảnh nặn bằng Blender (tools/blender-pets → models/pets/plush.glb), ghép bằng khớp quay và cử động bằng công thức.
// Mọi bé cùng loài dùng chung hình; cùng màu lông thì dùng chung vật liệu. Mức 0 cho bé của mình ở gần, mức 1 cho bé khác và máy yếu, mức "far" là một khối duy nhất.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { petInfo, COLS, ACC } from './pet-data.js';

const BASE = new URL('./models/pets/', import.meta.url).href, KIT = new Map(), JO = new Map(); let AT = null, pend = null;
export const plushReady = () => !!AT;
export function ensurePlush() {
  return (pend ||= Promise.all([new GLTFLoader().loadAsync(BASE + 'plush.glb'), fetch(BASE + 'plush.json').then((r) => r.json())]).then(([g, j]) => {
    for (const o of g.scene.children) { const m = /^(\w+?)_j_(\w+)$/.exec(o.name); if (m) { if (!JO.has(m[1])) JO.set(m[1], {}); JO.get(m[1])[m[2]] = o.position.clone(); } else if (o.geometry) { o.geometry.computeBoundingSphere(); KIT.set(o.name, o.geometry); } } AT = j.at; return true;
  }).catch((e) => { console.warn('Không tải được mô hình thú bông', e); pend = null; return false; }));
}
// ---------- vật liệu ----------
const MATS = new Map(), low = () => !!globalThis.THL_LOW;
const FAN = { spirit: { color: '#dfe8ff', emissive: '#9fc0ff', k: 0.32, rough: 0.4 }, crystal: { color: '#8fcfff', emissive: '#3aa0ff', k: 0.42, rough: 0.25 }, shadow: { color: '#4a3c78', emissive: '#4a2c8a', k: 0.3 } };
function matOf(col, fan) {
  const key = col + '|' + (fan || ''); if (MATS.has(key)) return MATS.get(key); const F = FAN[fan]; let m;
  if (low()) m = new THREE.MeshLambertMaterial({ vertexColors: true }); else { m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: F && F.rough || 0.82 });
    m.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <opaque_fragment>', 'float fz = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6); outgoingLight += diffuseColor.rgb * fz * 0.38;\n#include <opaque_fragment>'); }; } // viền lông tơ bắt sáng như vải nhung
  m.color.set((COLS[col] || COLS[0])[1]).multiplyScalar(1.12); if (F) { m.color.multiply(new THREE.Color(F.color)).multiplyScalar(1.25); m.emissive = new THREE.Color(F.emissive); m.emissiveIntensity = F.k; } m.name = 'plush'; MATS.set(key, m); return m;
}
let EYE = null, EYE2 = null; const eyeMat = (fan) => (fan === 'shadow' ? (EYE2 ||= new THREE.MeshBasicMaterial({ vertexColors: true, color: '#ffb8ff' })) : (EYE ||= low() ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#222222' }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12 })));

// ---------- dựng ----------
export function makePlush(kind, { col = 0, acc = {}, lod = low() ? 1 : 0 } = {}) {
  const I = petInfo(kind), sp = I.mesh || I.id, J = JO.get(sp), k = I.h / AT[sp].h, m = matOf(col, I.fan), g = new THREE.Group(), near = new THREE.Group(), rig = new THREE.Group(), body = new THREE.Group(); g.add(near); near.add(rig); rig.add(body); near.scale.setScalar(k);
  const parts = [], jt = (p, v, sx = 1) => { const j = new THREE.Group(); j.position.set(v.x * sx, v.y, v.z); j.userData.base = j.position.clone(); p.add(j); return j; }, geo = (n, l) => KIT.get(`${sp}_${n}_${l}`) || KIT.get(`${sp}_${n}_0`);
  const mesh = (p, n, sx = 1, mt = m) => { const o = new THREE.Mesh(geo(n, lod), mt); o.scale.x = sx; o.castShadow = true; o.userData.keep = o.userData.kit = true; o.userData.part = n; p.add(o); parts.push(o); return o; };
  mesh(body, 'body'); const U = { id: I.id, info: I, voice: I.voice, plush: sp, body, rig, near, parts, legs: [], arms: [], ears: [], tail: null, head: null, h: I.h, air: 0, t: Math.random() * 10, lod, mat: m, k, s: null, blink: 2, acc: [], gait: I.gait || 'trot' };
  for (const n of ['legf', 'legb']) if (J[n]) for (const s of [1, -1]) { const j = jt(body, J[n], s); mesh(j, n, s); j.userData.f = n === 'legf'; j.userData.s = s; U.legs.push(j); }
  if (J.arm) for (const s of [1, -1]) { const j = jt(body, J.arm, s); mesh(j, 'arm', s); j.userData.s = s; U.arms.push(j); }
  if (J.tail) { U.tail = jt(body, J.tail); mesh(U.tail, 'tail'); }
  U.head = jt(body, J.head); mesh(U.head, 'head'); U.eye = mesh(U.head, 'eye', 1, eyeMat(I.fan)); U.shut = mesh(U.head, 'shut', 1, eyeMat(I.fan)); U.shut.visible = false; U.eye.castShadow = U.shut.castShadow = false; const ey = AT[sp].eye; U.eyeY = ey[1];
  if (J.ear) for (const s of [1, -1]) { const j = jt(U.head, J.ear, s); mesh(j, 'ear', s); j.userData.s = s; U.ears.push(j); }
  const far = new THREE.Mesh(KIT.get(sp + '_far'), m); far.scale.setScalar(k); far.visible = false; far.userData.keep = far.userData.kit = true; g.add(far); U.far = far;
  g.userData.pet = U; dress(g, acc); return g;
}
export function dress(g, acc = {}) {
  const U = g.userData.pet, A = AT[U.plush]; for (const o of U.acc) o.removeFromParent(); U.acc = [];
  for (const [slot, id] of Object.entries(acc)) { if (ACC[id] !== slot || !KIT.has(`acc_${id}_0`)) continue; const o = new THREE.Mesh(KIT.get(`acc_${id}_${U.lod ? 1 : 0}`), matOf(0, '')); o.userData = { keep: true, kit: true, acc: id }; o.castShadow = true;
    if (slot === 'hd') { o.position.fromArray(A.hd); o.scale.setScalar(A.hr); if (U.plush === 'rabbit' && id !== 'crown') for (const e of U.ears) e.userData.lie = 1; U.head.add(o); } else if (slot === 'eye') { o.position.set(0, A.eye[1], A.eye[2] + 0.02); o.scale.setScalar(A.er); U.head.add(o); } else if (slot === 'neck') { o.position.fromArray(A.neck); o.scale.setScalar(A.nr); if (!A.two) o.rotation.x = 0.35; U.body.add(o); } else { o.position.fromArray(A.back); if (!A.two && id === 'pack') o.rotation.x = 0.1; U.body.add(o); } U.acc.push(o); }
  if (!Object.values(acc).some((a) => ACC[a] === 'hd')) for (const e of U.ears) e.userData.lie = 0;
}
// lod: 0 gần, 1 vừa, 2 xa (một khối)
export function plushLod(g, lod) { const U = g.userData.pet; if (U.lod === lod) return; const f = lod === 2; U.near.visible = !f; U.far.visible = f; if (!f && U.geoLod !== lod) { for (const o of U.parts) { const q = KIT.get(`${U.plush}_${o.userData.part}_${lod}`); if (q) o.geometry = q; } for (const o of U.acc) o.geometry = KIT.get(`acc_${o.userData.acc}_${lod}`); U.geoLod = lod; } U.lod = lod; }

// ---------- cử động ----------
// Mỗi trạng thái cho một bộ số đích; giá trị thật trôi dần về đích nên chuyển từ dáng này sang dáng khác không bị giật.
const KEYS = ['y', 'z', 'px', 'ry', 'rz', 'hx', 'hy', 'hz', 'hd', 'lf', 'lb', 'sp', 'ar', 'az', 'tx', 'ty', 'ex', 'ez', 'sq', 'shut'];
const sn = Math.sin, ab = Math.abs, PI = Math.PI, TW = { shiba: 1, husky: 1, wolf: 0.6, fox: 0.5 };
export function animPlush(g, dt, v, act, T = 0) {
  const U = g.userData.pet; U.t += dt; if (U.lod === 2) { U.far.position.y = v > 0.1 ? ab(sn(U.t * 9)) * 0.06 : 0; U.far.rotation.z = v > 0.1 ? sn(U.t * 9) * 0.05 : 0; return; }
  const t = U.t, K = U.plush, G = U.gait, two = !!U.arms.length && !U.legs.some((l) => l.userData.f), run = v > 3, mv = Math.min(1, v / 1.2), fast = Math.min(1, v / 5), D = { y: 0, z: 0, px: 0, ry: 0, rz: 0, hx: 0, hy: 0, hz: 0, hd: 0, lf: 0, lb: 0, sp: 0, ar: 0, az: 0, tx: 0, ty: 0, ex: 0, ez: 0, sq: 1, shut: 0 }; let phase = 0, amp = 0, wag = 5, wagA = 0.15;
  const sit = (deep = 1) => { if (two) { D.y = -0.05; D.lb = -1.25; D.px = -0.08; } else if (K === 'turtle') { D.y = -0.07; D.sp = 0.5; } else { D.px = -0.52 * deep; D.y = -0.05; D.z = 0.02; D.lf = 0.5 * deep; D.lb = -1.0 * deep; D.hx = 0.42 * deep; } };
  if (v > 0.12 && !['sleep', 'sit'].includes(act)) { // đi, chạy: mỗi loài một nhịp
    if (G === 'hop') { const w = run ? 11 : 8.5, h = Math.max(0, sn(t * w)); D.y = h * (0.1 + fast * 0.14); D.px = -sn(t * w + 0.9) * 0.22; D.lf = -sn(t * w + 0.7) * 0.9; D.lb = sn(t * w + 0.7) * 1.0; D.ex = -0.35 - h * 0.35; D.sq = 0.95 + h * 0.08; }
    else if (G === 'waddle') { const w = 7 + fast * 6; D.rz = sn(t * w) * 0.13; D.y = ab(sn(t * w)) * 0.025; phase = t * w; amp = 0.6; D.ar = K === 'dino' ? sn(t * w) * 0.3 : -0.3 * fast; D.az = K === 'penguin' ? 0.35 + fast * 0.5 : 0; D.px = K === 'dino' ? 0.12 + fast * 0.1 : 0.05; D.ty = sn(t * w) * 0.25; }
    else if (G === 'slow') { const w = 6; phase = t * w; amp = 0.5; D.y = ab(sn(t * w)) * 0.012; D.hx = sn(t * w * 0.5) * 0.08; D.rz = sn(t * w) * 0.04; }
    else { const w = (G === 'lumber' ? 7.5 : 10) + fast * 5; phase = t * w; amp = (G === 'lumber' ? 0.5 : 0.62) + fast * 0.35; D.y = ab(sn(t * w)) * (0.015 + fast * 0.04); D.rz = G === 'lumber' ? sn(t * w) * 0.06 : 0; D.hx = sn(t * w * 2) * 0.04 - fast * 0.08; if (run) D.px = sn(t * w) * 0.09; D.ex = -fast * 0.4; D.tx = -fast * 0.5; }
    wag = 9; wagA = 0.2;
  } else if (act === 'sit') { sit(); D.hy = sn(t * 0.5) * 0.35; wag = 6; wagA = 0.3; if (K === 'cat' && (t % 9) < 2.2) { D.hx = 0.75; D.hy = 0.5; D.lf = 0.1 + sn(t * 7) * 0.25; } } // mèo liếm chân
  else if (act === 'sleep') { const b = sn(t * 1.6) * 0.012; D.shut = 1; D.sq = 1 + b; if (two) { D.px = 0.1; D.y = -0.07; D.lb = -1.3; D.hx = 0.5; D.ar = -0.2; } else if (K === 'turtle') { D.y = -0.09; D.hd = -0.2; D.sp = 0.7; } else { D.y = -0.15; D.lf = -1.35; D.lb = 1.25; D.hd = -0.1; D.hx = 0.32; D.hz = 0.12; if (K === 'cat' || K === 'fox') { D.hy = 1.05; D.ry = 0.4; D.ty = -1.3; D.lf = -1.0; } if (K === 'panda') { D.rz = 0.25; } } D.ex = -0.25; wagA = 0; }
  else if (act === 'feed') { D.hx = 0.55 + ab(sn(T * 9)) * 0.22; if (two) { D.px = 0.25; D.ar = -0.9; } else if (K === 'panda') { sit(); D.hx = 0.2 + ab(sn(T * 8)) * 0.2; D.lf = -0.9 + sn(T * 8) * 0.2; } else { D.px = 0.1; D.lf = -0.12; } wag = 11; wagA = 0.45; }
  else if (act === 'pet') { D.shut = 1; D.hz = sn(T * 3) * 0.14; D.hx = -0.12; D.y = ab(sn(T * 5)) * 0.015; wag = 16; wagA = 0.55; D.ex = -0.3; if (K === 'cat') { D.px = -0.05; D.rz = sn(T * 2.4) * 0.1; D.tx = 0.5; } if (K === 'capy') { sit(0.8); D.hx = 0.05; } if (two) D.az = 0.5 + sn(T * 12) * 0.25; }
  else if (act === 'play') { const k = Math.min(1, T / 1.2), j = sn(k * PI); D.y = j * 0.42; D.sq = 1 + j * 0.06; D.lf = -0.7 * j; D.lb = 0.7 * j; D.hx = -0.2 * j; D.ex = -0.5 * j; D.az = 1.6 * j; wag = 16; wagA = 0.5; if (K === 'panda') { D.y = 0.05; U.roll = k * PI * 2; } else if (K === 'fox' || K === 'cat') D.px = -0.5 * sn(k * PI * 2); else if (K === 'penguin') D.rz = sn(k * PI * 6) * 0.3; else U.spin = k * PI * 2; }
  else if (act === 'cheer') { const h = ab(sn(T * 7)); D.y = h * 0.16; D.hx = -0.2; D.az = 1.4 + sn(T * 14) * 0.3; D.lf = -0.6 * h; D.shut = 1; wag = 16; wagA = 0.6; }
  else if (act === 'wake') { const k = Math.min(1, T / 1.6), j = sn(k * PI); D.px = 0.34 * j; D.lf = -0.75 * j; D.y = -0.04 * j; D.hx = -0.45 * j; D.shut = k < 0.35 ? 1 : 0; D.tx = 0.4 * j; D.az = 1.1 * j; } // vươn vai
  else if (act === 'look') { D.hy = sn(T * 2.2) * 0.75; D.hx = -0.08; D.ex = 0.1; wag = 6; }
  else if (act === 'special') { // mỗi loài một động tác riêng
    const j = sn(Math.min(1, T / 2.2) * PI);
    if (K === 'wolf') { D.hx = -0.85 * j; D.px = -0.12 * j; D.shut = j > 0.4 ? 1 : 0; } else if (K === 'dino') { D.y = ab(sn(T * 7)) * 0.05; D.hx = -0.35 * j; D.ar = -1.2 * j; D.rz = sn(T * 7) * 0.08; } else if (K === 'rabbit') { D.px = -0.75 * j; D.lb = -0.5 * j; D.lf = -0.3 * j; D.hx = 0.45 * j; D.ex = 0.15; D.hy = sn(T * 5) * 0.4 * j; }
    else if (K === 'penguin') { D.az = 1.5 * j + sn(T * 18) * 0.5 * j; D.y = ab(sn(T * 9)) * 0.05; } else if (K === 'turtle') { D.hd = -0.22 * j; D.y = -0.07 * j; D.sp = 0.6 * j; } else if (K === 'fox') { D.px = 0.3 * sn(Math.min(1, T / 1.2) * PI); D.lf = -0.5 * j; D.y = T > 1.2 ? sn(Math.min(1, (T - 1.2) / 0.7) * PI) * 0.3 : -0.03; wag = 18; } else if (K === 'cat') { D.px = 0.32 * j; D.lf = -0.8 * j; D.hx = -0.35 * j; D.tx = 0.6 * j; }
    else if (K === 'capy') { sit(); D.shut = 1; D.hx = 0.1; D.ez = sn(T * 20) * 0.3 * j; } else if (K === 'panda') { D.y = 0.05 * j; U.roll = Math.min(1, T / 2) * PI * 2; } else { D.ry = sn(T * 6) * 0.15; wag = 20; wagA = 0.8; D.px = 0.28 * j; D.lf = -0.6 * j; }
  } else { // đứng: thở, chớp mắt, thỉnh thoảng nhìn quanh
    D.sq = 1 + sn(t * 2.2) * 0.012; D.hx = sn(t * 1.1) * 0.03; const q = t % 11; if (q > 7 && q < 9.6) D.hy = sn(((q - 7) / 2.6) * PI * 2) * 0.55; if (two) D.az = 0.12; if (K === 'turtle' && q > 10) D.hd = -0.06; wagA = TW[K] ? 0.35 : 0.14; wag = 3 + (TW[K] || 0) * 5;
  }
  const S = (U.s ||= { ...D }), a = Math.min(1, dt * 11); for (const k of KEYS) S[k] += (D[k] - S[k]) * (v > 0.12 && (k === 'y' || k === 'px' || k === 'rz' || k === 'lf' || k === 'lb') && G === 'hop' ? Math.min(1, dt * 26) : a);
  if (act !== 'play' && act !== 'special') U.spin = U.roll = 0; const B = U.body, R = U.rig;
  R.position.set(0, S.y + (U.roll ? 0.34 : 0), S.z); R.rotation.set(0, S.ry + (U.spin || 0), U.roll ? U.roll : 0); B.position.set(0, U.roll ? -0.34 : 0, 0); B.rotation.set(S.px, 0, S.rz); B.scale.set(2 - S.sq, S.sq, 2 - S.sq);
  U.legs.forEach((l, i) => { const f = l.userData.f, s = l.userData.s, ph = phase + ((f ? 0 : PI) + (s > 0 ? 0 : PI)); l.rotation.x = (f ? S.lf : S.lb) + sn(ph) * amp * mv; l.rotation.z = S.sp * s; l.position.y = l.userData.base.y + Math.max(0, sn(ph + PI / 2)) * amp * mv * 0.05; });
  U.arms.forEach((l) => { l.rotation.x = S.ar; l.rotation.z = l.userData.s * S.az; });
  if (U.tail) { U.tail.rotation.x = -S.tx + (S.px < 0 ? -S.px * 0.6 : 0); U.tail.rotation.y = S.ty + sn(t * wag) * wagA; }
  U.head.position.copy(U.head.userData.base); U.head.position.z += S.hd; U.head.position.y += S.hd * 0.25; U.head.rotation.set(S.hx, S.hy, S.hz);
  U.ears.forEach((e) => { const s = e.userData.s, tw = sn(t * 23 + s) * Math.max(0, sn(t * 0.7 + s * 1.7) - 0.93) * 3; e.rotation.x = S.ex + tw * 0.3 - (e.userData.lie ? 1.15 : 0); e.rotation.z = (S.ez + tw * 0.3) * -s; });
  U.blink -= dt; if (U.blink < -0.13) U.blink = 1.8 + Math.random() * 3.5; const shut = S.shut > 0.5; U.shut.visible = shut; U.eye.visible = !shut; const bl = U.blink < 0 ? 0.12 : 1; U.eye.scale.y = bl; U.eye.position.y = U.eyeY * (1 - bl);
}
