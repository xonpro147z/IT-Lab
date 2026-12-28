// Câu cá: ném cần → chờ → cá cắn → kéo → xem cá. Tỉ lệ ra cá, thời gian chờ và cửa sổ bấm E giữ nguyên như bản cũ,
// chỉ phần nhìn là mới. Mọi mốc thời gian chạy theo đồng hồ của ván nên đứng dậy giữa chừng không để lại việc treo.
import * as THREE from 'three';
import { rollFish, FISH, RARE } from './fish.js';

export const CATCH = {
  pond: [['fish', 46], ['carp', 30], ['goldfish', 8], ['trash', 16]],
  sea: [['fish', 34], ['crab', 20], ['shrimp', 20], ['starfish', 10], ['trash', 16]],
};
export const pickW = (list) => { const tot = list.reduce((a, b) => a + b[1], 0); let r = Math.random() * tot; for (const [k, w] of list) { r -= w; if (r <= 0) return k; } return list[0][0]; };
export const CAST = 0.95, BITE = 1.3, REEL = 0.6, SHOW = 1.5; // giây

const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
export function createFishing(C, A) {
  const { scene, P, audio, W } = C, V = () => new THREE.Vector3(), tip = V(), hand = V(), from = V(), a = V(), b = V(); let S = null;
  const say = (f) => { A.fs = f; A.t = 0; C.refreshPrompt(); draw(); };
  const pan = Object.assign(document.createElement('div'), { className: 'g-play fish hud', hidden: true }); document.body.appendChild(pan);
  const TXT = { cast: ['Ném cần', 'Phao đang bay ra xa'], wait: ['Chờ cá cắn', 'Nhìn phao thật kĩ, phao chìm mới bấm'], bite: ['Cá cắn câu!', 'Bấm E thật nhanh!'], reel: ['Đang kéo', 'Giữ chắc cần nhé'], show: ['Câu được rồi!', ''], miss: ['Cá chạy mất rồi', 'Lần sau bấm E ngay khi phao chìm'], idle: ['Sẵn sàng', 'Bấm E để ném cần'] };
  function draw() {
    if (!S) { pan.hidden = true; return; } const k = A.fs === 'idle' && S.miss ? 'miss' : A.fs, [t, d] = TXT[k], g = S.got, i = ['cast', 'wait', 'bite', 'reel', 'show'].indexOf(A.fs), F = g && g.id && FISH[g.id];
    pan.dataset.s = k; pan.innerHTML = `<header>${C.ico('rod', 24)}<b>${A.spot.water === 'sea' ? 'Câu cá biển' : 'Câu cá ở ao'}</b></header><ol>${['Ném', 'Chờ', 'Cắn', 'Kéo', 'Xem cá'].map((s, j) => `<li class="${j === i ? 'on' : j < i ? 'ok' : ''}">${s}</li>`).join('')}</ol><h4>${t}</h4>${d ? `<p>${d}</p>` : ''}${A.fs === 'bite' ? '<div class="tm"><i></i></div>' : ''}${g ? `<div class="got">${F ? C.fishSVG(g.id) : C.ico(g.icon, 46)}<div><b>${g.name}</b><small>${F ? `${String(g.cm).replace('.', ',')} cm, ${RARE[F.r].toLowerCase()}` : g.note}</small></div></div>` : ''}<footer><span>Lượt này <b>${S.n}</b></span><span>Sổ cá <b>${C.fishCount()}/${Object.keys(FISH).length}</b></span></footer>`;
  }
  function build() { // cần bốn đốt để cong được, máy câu, phao, dây 16 điểm, vòng sóng, bóng cá dưới nước, cá nhảy, giọt nước
    const wood = M('#c98d4e'), cork = M('#e8c48c'), dark = M('#2c4a5c', { metalness: 0.3 }), red = M('#ef5b48'), white = M('#fffaf0'), g = new THREE.Group(), seg = [], add = (geo, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    g.position.set(0, -0.86, 0.06); g.rotation.x = 1.0; let p = g; add(new THREE.CylinderGeometry(0.045, 0.05, 0.46, 10), cork, g, 0, 0.02, 0);
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.5 : 0.22; p.add(s); add(new THREE.CylinderGeometry(0.03 - (i + 1) * 0.0045, 0.03 - i * 0.0045, 0.52, 8), i === 4 ? red : wood, s, 0, 0.25, 0); add(new THREE.TorusGeometry(0.035, 0.008, 6, 12).rotateX(Math.PI / 2), dark, s, 0, 0.48, -0.03); seg.push(s); p = s; }
    const T = new THREE.Object3D(); T.position.y = 0.5; p.add(T); const reel = add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 16).rotateZ(Math.PI / 2), dark, g, 0, 0.16, -0.12), crank = new THREE.Group(); crank.position.set(0.06, 0.16, -0.12); g.add(crank); add(new THREE.BoxGeometry(0.02, 0.14, 0.025), white, crank, 0, 0.05, 0); add(new THREE.SphereGeometry(0.03, 10, 8), red, crank, 0.03, 0.12, 0);
    const bob = new THREE.Group(); add(new THREE.SphereGeometry(0.15, 18, 10, 0, 6.2832, 0, Math.PI / 2), red, bob); add(new THREE.SphereGeometry(0.15, 18, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2), white, bob); add(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6), white, bob, 0, 0.22, 0); add(new THREE.SphereGeometry(0.035, 10, 8), red, bob, 0, 0.35, 0);
    const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); line.frustumCulled = false;
    const RG = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), rip = Array.from({ length: 4 }, () => { const o = new THREE.Mesh(RG, new THREE.MeshBasicMaterial({ color: '#f2fffd', transparent: true, opacity: 0, depthWrite: false })); o.visible = false; o.userData.t = 9; o.renderOrder = 4; scene.add(o); return o; });
    const fish = new THREE.Group(), skin = M('#ffffff', { roughness: 0.32 }), belly = M('#ffffff', { roughness: 0.4 }); { const o = add(new THREE.SphereGeometry(0.5, 22, 14), skin, fish); o.scale.set(0.42, 0.62, 1); const u = add(new THREE.SphereGeometry(0.48, 18, 10), belly, fish, 0, -0.06, 0.02); u.scale.set(0.41, 0.56, 0.96); const tl = new THREE.Group(); tl.position.z = -0.44; fish.add(tl); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(-0.2, 0.12, -0.42, 0.38); sh.quadraticCurveTo(-0.3, 0, -0.42, -0.38); sh.quadraticCurveTo(-0.2, -0.12, 0, 0); const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }).rotateY(-Math.PI / 2); fg.translate(0.015, 0, 0); add(fg, skin, tl); const fin = add(new THREE.ConeGeometry(0.22, 0.32, 4), skin, fish, 0, 0.34, -0.05); fin.scale.x = 0.16; fin.rotation.x = -0.6; for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(0.075, 12, 10), white, fish, s * 0.165, 0.1, 0.3); add(new THREE.SphereGeometry(0.045, 10, 8), dark, e, s * 0.045, 0, 0.015); } fish.userData = { skin, belly, tl }; }
    fish.visible = false; const shade = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2).scale(0.42, 1, 1), new THREE.MeshBasicMaterial({ color: '#0b3b46', transparent: true, opacity: 0, depthWrite: false })); shade.renderOrder = 3;
    const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 1), new THREE.MeshBasicMaterial({ color: '#eafcff' }), 16); drops.visible = false; drops.frustumCulled = false; drops.userData.t = 9;
    scene.add(bob, line, fish, shade, drops); C.player().userData.arms[1].add(g); return { rod: g, seg, T, crank, bob, line, rip, fish, shade, drops, bend: 0, n: 0, got: null, at: V() };
  }
  function ripple(k = 1, at = S.at) { const o = S.rip.find((q) => q.userData.t > 1.4) || S.rip[0]; o.userData.t = 0; o.userData.k = k; o.position.set(at.x, at.y + 0.03, at.z); o.visible = true; }
  const dm = new THREE.Matrix4();
  function splash(at, k = 1) { S.drops.userData = { t: 0, k, x: at.x, y: at.y, z: at.z }; S.drops.visible = true; ripple(1.5 * k, at); audio.sfx(k < 1 ? 'plop' : 'splash', at, 20); }
  function start(spot) {
    P.target = null; P.vel.set(0, 0, 0); A.mode = 'fish'; A.spot = spot; P.pos.set(spot.x, 0, spot.z); P.face = spot.face; C.setPose('fish'); S = build(); pan.hidden = false; cast();
  }
  function cast() {
    const s = A.spot, d = s.water === 'sea' ? 5 : 3.2; S.at.set(s.x + Math.sin(s.face) * d, s.water === 'sea' ? -0.8 : 0.08, s.z + Math.cos(s.face) * d);
    A.wait = 2.2 + Math.random() * 4; S.miss = false; S.got = null; S.item = null; S.fish.visible = false; S.bob.visible = S.line.visible = true; S.side = Math.random() < 0.5 ? -1 : 1; S.flew = S.fell = false; C.setPose('fish'); say('cast');
  }
  function reel() {
    if (A.mode !== 'fish' || A.fs !== 'bite') return false; S.item = pickW(CATCH[A.spot.water]); from.copy(S.bob.position); splash(S.at, 1.2); audio.sfx('reel'); say('reel'); return true;
  }
  function land() { // trao đúng một lần, ngay khi kéo xong
    const item = S.item; S.item = null; if (!item) return; S.n++;
    if (item === 'trash') { S.got = { icon: 'leaf', name: 'Chiếc dép cũ', note: 'Nhặt rác giúp nước sạch hơn' }; audio.sfx('coin'); }
    else {
      C.farm.give(item); const it = C.ITEMS[item], sp = { carp: 'chep', goldfish: 'vang' }[item];
      if (sp || item === 'fish') { const f = rollFish(A.spot.water, sp), F = FISH[f.id]; S.got = { ...f, name: F.n }; S.fish.userData.skin.color.set(F.v.c); S.fish.userData.belly.color.set(F.v.b); const k = 0.55 + Math.min(1, f.cm / 90) * 0.75; S.fish.scale.set(k * 0.9, k * (0.55 + F.v.h || 1), k); S.fish.visible = true; C.onFish(f); } else S.got = { icon: it.icon, name: it.name, note: 'Đã cất vào túi đồ' };
      audio.sfx('success'); C.setPose('fish');
    }
    splash(S.at, 1); S.bob.visible = S.line.visible = false; C.markDaily && C.markDaily('play'); C.drawBag && C.drawBag();
  }
  function end() {
    if (!S) return; const s = S; S = null; pan.hidden = true; const u = C.player().userData; u.rodK = 0; if (s.rod.parent) s.rod.parent.remove(s.rod); scene.remove(s.bob, s.line, s.fish, s.shade, s.drops, ...s.rip);
    const G = new Set(), Q = new Set(); for (const o of [s.rod, s.bob, s.line, s.fish, s.shade, s.drops, ...s.rip]) o.traverse((m) => { if (m.geometry) G.add(m.geometry); if (m.material) Q.add(m.material); }); s.drops.dispose(); G.forEach((x) => x.dispose()); Q.forEach((x) => x.dispose());
  }
  const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  function update(dt, t) {
    if (!S) return; A.t += dt; const u = C.player().userData, y = S.at.y; let bend = 0.05, sag = 0.5, rodK = 0; const bp = S.bob.position;
    S.T.getWorldPosition(tip);
    if (A.fs === 'cast') { // vung ra sau rồi quật tới, phao bay theo cung
      const k = A.t / CAST; rodK = k < 0.42 ? 1.5 * sm(k / 0.42) : 1.5 - 1.95 * sm((k - 0.42) / 0.2) + 0.45 * sm((k - 0.7) / 0.3); bend = k < 0.42 ? -0.12 * sm(k / 0.42) : 0.26 * (1 - sm((k - 0.55) / 0.35)); sag = 0.15;
      if (k < 0.52) bp.copy(tip).y -= 0.35; else { if (!S.flew) { S.flew = true; from.copy(bp); audio.sfx('cast'); } const q = Math.min(1, (k - 0.52) / 0.48); bp.lerpVectors(from, S.at, q); bp.y += Math.sin(q * Math.PI) * 1.3; }
      if (k >= 1) { bp.copy(S.at); splash(S.at, 0.7); say('wait'); }
    } else if (A.fs === 'wait') {
      bp.set(S.at.x, y + Math.sin(t * 2) * 0.03, S.at.z); S.bob.rotation.set(Math.sin(t * 1.7) * 0.12, 0, Math.cos(t * 1.3) * 0.12); S.rp = (S.rp || 0) + dt; if (S.rp > 1.6) { S.rp = 0; ripple(0.7); }
      const left = A.wait - A.t; if (left < 1.9) { const k = sm(1 - left / 1.9), an = t * 1.1 * S.side, r = 2.1 * (1 - k) + 0.1; S.shade.position.set(S.at.x + Math.sin(an) * r, y - 0.05, S.at.z + Math.cos(an) * r); S.shade.rotation.y = an + (S.side * Math.PI) / 2; S.shade.material.opacity = 0.42 * k; } // bóng cá lượn lại gần
      if (A.t > A.wait) { audio.sfx('bite', S.at, 20); ripple(1.3); say('bite'); }
    } else if (A.fs === 'bite') { bend = 0.17 + Math.sin(t * 30) * 0.03; if ((S.tn = (S.tn || 0) - dt) <= 0) { S.tn = 0.45; audio.sfx('tension'); } sag = 0.06; bp.y = y - 0.16 - Math.abs(Math.sin(t * 18)) * 0.13; S.rp = (S.rp || 0) + dt; if (S.rp > 0.28) { S.rp = 0; ripple(1.1); } if (A.t > BITE) { S.miss = true; S.bob.visible = S.line.visible = false; S.shade.material.opacity = 0; say('idle'); } }
    else if (A.fs === 'reel') { const k = Math.min(1, A.t / REEL); bend = 0.3; sag = 0; rodK = 0.55 * sm(k * 1.6); S.crank.rotation.x -= dt * 16; hand.set(P.pos.x + Math.sin(P.face) * 1.1, 1.3 + (P.y || 0), P.pos.z + Math.cos(P.face) * 1.1); bp.lerpVectors(from, hand, k * k * 0.55); bp.y += Math.sin(k * 2.6) * 0.2; S.shade.material.opacity = 0; if (k >= 1) { land(); say('show'); } }
    else if (A.fs === 'show') { rodK = 0.35; const k = Math.min(1, A.t / 0.75); if (S.fish.visible) { hand.set(P.pos.x + Math.sin(P.face) * 1.0 - Math.cos(P.face) * 0.75, 1.55 + (P.y || 0), P.pos.z + Math.cos(P.face) * 1.0 + Math.sin(P.face) * 0.75); const f = S.fish; f.position.lerpVectors(S.at, hand, sm(k)); f.position.y += Math.sin(k * Math.PI) * 1.7; f.rotation.set(k < 1 ? 0.9 - k * 1.6 : -0.15, k < 1 ? P.face + Math.PI : f.rotation.y + dt * 2.4, 0); f.userData.tl.rotation.y = Math.sin(t * (k < 1 ? 26 : 12)) * 0.5; } if (A.t > SHOW) say('idle'); }
    else { S.fish.position.y += Math.sin(t * 2) * 0.0008; if (S.fish.visible) { S.fish.rotation.y += dt * 1.4; if (A.t > 3) S.fish.visible = false; } }
    u.rodK = rodK; S.bend += (bend - S.bend) * Math.min(1, dt * 14); S.seg.forEach((s, i) => (s.rotation.x = S.bend * (0.4 + i * 0.35)));
    if (S.line.visible) { const L = S.line.geometry.attributes.position; a.copy(tip); b.copy(bp); b.y += 0.36; for (let i = 0; i < 16; i++) { const k = i / 15; L.setXYZ(i, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * sag, a.z + (b.z - a.z) * k); } L.needsUpdate = true; }
    for (const o of S.rip) { const q = o.userData; if (q.t > 1.4) { o.visible = false; continue; } q.t += dt; const k = q.t / 1.4; o.scale.setScalar(0.2 + k * 1.1 * q.k); o.material.opacity = 0.75 * (1 - k); }
    const D = S.drops.userData; if (D.t < 0.8) { D.t += dt; for (let i = 0; i < 16; i++) { const an = i * 2.4, sp = (0.7 + (i % 5) * 0.22) * D.k, q = D.t; dm.makeScale(1 - q, 1.3 - q, 1 - q); dm.setPosition(D.x + Math.sin(an) * sp * q, Math.max(D.y - 0.1, D.y + (2.2 + (i % 4) * 0.5) * D.k * q - 5 * q * q), D.z + Math.cos(an) * sp * q); S.drops.setMatrixAt(i, dm); } S.drops.instanceMatrix.needsUpdate = true; } else S.drops.visible = false;
  }
  return { start, cast, reel, end, update, draw, get S() { return S; } };
}
