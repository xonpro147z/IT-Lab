// 🌷 Vườn hoa trước & sau Dãy B, Dãy C (Đảo Học đường): mỗi học sinh có bồn hoa riêng (lưu trên máy, như Nông trại).
// Trồng → tưới → lớn dần → nở. Có tưới thì lớn nhanh; quá hạn tưới vẫn lớn nhưng chậm (35%).
import * as THREE from 'three';
import { WINGS } from './school.js';
import { FLOWERS, DRY, WET_MS, grow, stageOf } from './garden-grow.js';
export { FLOWERS };

// toạ độ bồn: 3 bồn trước (phía sân trong) + 3 bồn sau (phía biển) mỗi dãy, chừa cầu thang 2 đầu và lối giữa x≈138
export const BEDS = WINGS.filter((w) => w.name === 'B' || w.name === 'C').flatMap((w) => {
  const xs = [w.x0 + 11, (w.x0 + w.x1) / 2 - (w.name === 'B' ? 6 : 0), w.x1 - 13];
  return [...xs.map((x) => ({ wing: w.name, side: 'trước', x, z: w.z1 + 2.9 })), ...xs.map((x) => ({ wing: w.name, side: 'sau', x, z: w.z0 - 5 }))];
});

const MATS = new Map(), GEOS = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o })); return MATS.get(k); };
const geo = (k, f) => { if (!GEOS.has(k)) GEOS.set(k, f()); return GEOS.get(k); };
const mk = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

// 4 cây hoa trong một bồn theo giai đoạn (dùng chung hình khối/vật liệu → nhẹ)
function plantMesh(f, stage, g) {
  const F = FLOWERS[f], grp = new THREE.Group(), spots = [[-0.75, -0.2], [-0.25, 0.22], [0.25, -0.18], [0.75, 0.2]];
  const stemG = geo('stem', () => new THREE.CylinderGeometry(0.025, 0.03, 1, 5)), leafG = geo('leaf', () => { const l = new THREE.SphereGeometry(0.12, 6, 4); l.scale(1, 0.25, 0.5); return l; });
  for (const [x, z] of spots) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = x * 7; grp.add(s);
    if (stage === 0) { mk(geo('sprout', () => new THREE.ConeGeometry(0.05, 0.14, 5)), mat('#5fbf4a'), 0, 0.07, 0, s); continue; }
    const k = stage === 2 ? 1 : 0.45 + g * 0.5, h = F.h * k;
    const st = mk(stemG, mat('#3f8a3a'), 0, h / 2, 0, s); st.scale.y = h;
    const lf = mk(leafG, mat('#4caf50'), 0.07, h * 0.35, 0, s); lf.rotation.z = -0.5;
    if (stage === 1) { mk(geo('bud', () => new THREE.SphereGeometry(0.06, 6, 4)), mat(g > 0.6 ? F.head : '#6dbb5a'), 0, h + 0.03, 0, s); continue; }
    if (f === 'sunflower') { const d = mk(geo('sunP', () => new THREE.CylinderGeometry(0.2, 0.2, 0.03, 12)), mat(F.head), 0, h, 0.03, s); d.rotation.x = 1.2; const c = mk(geo('sunC', () => new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10)), mat(F.core), 0, h + 0.005, 0.045, s); c.rotation.x = 1.2; }
    else if (f === 'daisy') { const d = mk(geo('daisyP', () => new THREE.CylinderGeometry(0.11, 0.11, 0.02, 10)), mat(F.head), 0, h, 0, s); d.rotation.x = 0.4; const c = mk(geo('daisyC', () => new THREE.SphereGeometry(0.045, 6, 4)), mat(F.core), 0, h + 0.03, 0.012, s); c.scale.y = 0.6; }
    else if (f === 'tulip') mk(geo('tulip', () => new THREE.CylinderGeometry(0.075, 0.045, 0.14, 6, 1, true)), mat(F.head, { side: THREE.DoubleSide }), 0, h + 0.06, 0, s);
    else if (f === 'rose') { const r = mk(geo('rose', () => new THREE.DodecahedronGeometry(0.075, 0)), mat(F.head), 0, h + 0.05, 0, s); r.scale.y = 0.8; }
    else for (let i = 0; i < 4; i++) mk(geo('lav', () => new THREE.SphereGeometry(0.035, 5, 3)), mat(F.head), 0, h - 0.02 + i * 0.06, 0, s);
  }
  return grp;
}

// C: { scene, W, store, toast, modal, esc, audio, emote, addXP }
export function createGarden(C) {
  const { scene, W, store } = C, root = new THREE.Group(); scene.add(root);
  let key = null, S = null;
  const save = () => { if (!key) return; const all = store.get('thl.ic3.garden', {}); all[key] = S; store.set('thl.ic3.garden', all); };
  const wood = mat('#9a6a43'), woodD = mat('#7a5233'), soilM = mat('#5b4030', { roughness: 1 }), wetM = mat('#3b281c', { roughness: 0.45 });
  const V = BEDS.map((b, i) => {
    const g = new THREE.Group(); g.position.set(b.x, 0, b.z); root.add(g);
    mk(geo('box', () => new THREE.BoxGeometry(2.6, 0.42, 1.25)), wood, 0, 0.21, 0, g).castShadow = true;
    mk(geo('rim', () => new THREE.BoxGeometry(2.72, 0.07, 1.37)), woodD, 0, 0.44, 0, g);
    const soil = mk(geo('soil', () => new THREE.BoxGeometry(2.4, 0.04, 1.05)), soilM, 0, 0.43, 0, g);
    mk(geo('sign', () => new THREE.BoxGeometry(0.34, 0.22, 0.03)), mat('#fff3d6'), 1.05, 0.62, b.side === 'trước' ? 0.66 : -0.66, g); mk(geo('post', () => new THREE.BoxGeometry(0.04, 0.3, 0.04)), woodD, 1.05, 0.45, b.side === 'trước' ? 0.66 : -0.66, g)
    const plants = new THREE.Group(); plants.position.y = 0.45; g.add(plants);
    if (b.side === 'sau') for (const dx of [-1.95, 1.95]) { const hd = mk(geo('hedge', () => new THREE.SphereGeometry(0.55, 7, 5)), mat('#4f9a45', { flatShading: true }), dx, 0.35, 0, g); hd.scale.set(1, 0.75, 1); hd.castShadow = true; } // khóm cây xanh hai bên: vườn nhỏ phía biển
    for (const dx of b.side === 'sau' ? [-1.95, -0.65, 0.65, 1.95] : [-0.65, 0.65]) W.colliders.push({ x: b.x + dx, z: b.z, r: 0.7 });
    W.triggers.push({ id: 'garden', i, x: b.x, z: b.z + (b.side === 'trước' ? 1.4 : -1.4), r: 1.9, get pr() { return promptOf(i); }, fn: () => act(i) });
    return { g, soil, plants, stage: -2, f: null, drops: [] };
  });
  for (const w of ['B', 'C']) for (const side of ['trước', 'sau']) { const b = BEDS.find((x) => x.wing === w && x.side === side); W.labels.push({ id: 'garden' + w + side, text: `Vườn hoa ${side} Dãy ${w}`, icon: '🌷', pos: new THREE.Vector3(b.x, 2.4, b.z) }); }

  function setUser(k) { key = k; const all = store.get('thl.ic3.garden', {}); S = all[k] && Array.isArray(all[k].beds) && all[k].beds.length === BEDS.length ? all[k] : { beds: BEDS.map(() => null), bloom: 0 }; refresh(true); }
  const prog = (i, now = Date.now()) => { const p = S && S.beds[i]; return p ? grow(p, now) : 0; };
  const wet = (i, now = Date.now()) => { const p = S && S.beds[i]; return !!p && (p.wu || 0) > now; };
  function refresh(force) {
    if (!S) return;
    const now = Date.now();
    V.forEach((v, i) => {
      const p = S.beds[i], g = p ? prog(i, now) : 0, st = p ? stageOf(g) : -1, look = p ? st + ':' + (st === 1 ? Math.round(g * 4) : 0) : '';
      v.soil.material = wet(i, now) ? wetM : soilM;
      if (p && st === 2 && !p.done) { p.done = 1; S.bloom = (S.bloom || 0) + 1; save(); C.toast && C.toast(`🌸 ${FLOWERS[p.f].icon} ${FLOWERS[p.f].name} ở vườn Dãy ${BEDS[i].wing} đã nở!`, 3500); C.addXP && C.addXP(5); }
      if (!force && look === v.look && v.f === (p && p.f)) return;
      v.plants.clear(); if (p) v.plants.add(plantMesh(p.f, st, g));
      v.look = look; v.f = p && p.f;
    });
  }
  function promptOf(i) {
    const b = BEDS[i], p = S && S.beds[i], t = `Bồn hoa ${b.side} Dãy ${b.wing}`;
    if (!p) return { ic: '🌱', t, s: 'Bồn trống – chọn hạt giống để trồng hoa', b: 'Trồng hoa', green: true };
    const F = FLOWERS[p.f], g = prog(i), st = stageOf(g);
    if (st === 2) return { ic: F.icon, t, s: `${F.name} đã nở rực rỡ! 🌸`, b: 'Trồng loại khác' };
    const left = Math.ceil(((1 - g) * F.time) / (wet(i) ? 1 : DRY)), stTxt = st === 0 ? 'Mới trồng' : 'Đang lớn';
    return { ic: F.icon, t, s: `${F.name} · ${stTxt} ${Math.round(g * 100)}% · ${wet(i) ? '💧 đất còn ẩm' : '🌵 đất khô, lớn chậm'} · còn ~${left} giây`, b: wet(i) ? '' : 'Tưới nước 💧', green: true };
  }
  function plant(i, f) { const now = Date.now(); S.beds[i] = { f, g: 0, lt: now, wu: 0, at: now }; save(); refresh(true); C.audio && C.audio.sfx && C.audio.sfx('plant'); }
  function water(i) {
    const p = S.beds[i], now = Date.now(); if (!p || stageOf(prog(i, now)) === 2 || (p.wu || 0) > now) return false;
    p.g = prog(i, now); p.lt = now; p.wu = now + WET_MS; save(); refresh(true);
    C.audio && C.audio.sfx && C.audio.sfx('water'); splash(i); return true;
  }
  // giọt nước rơi xuống bồn khi tưới
  const dropG = geo('drop', () => new THREE.SphereGeometry(0.05, 5, 4)), dropM = new THREE.MeshBasicMaterial({ color: '#4fc3f7', transparent: true, opacity: 0.9 });
  function splash(i) { const v = V[i]; for (let k = 0; k < 14; k++) { const d = mk(dropG, dropM, (Math.random() - 0.5) * 2.2, 1.3 + Math.random() * 0.8, (Math.random() - 0.5) * 0.9, v.g); d.userData.v = 0; v.drops.push(d); } }
  function act(i) {
    if (!S) return;
    const p = S.beds[i];
    if (p && stageOf(prog(i)) < 2) { if (water(i)) { C.emote && C.emote('clap', 900); C.toast('💧 Đã tưới! Đất ẩm giúp hoa lớn nhanh gấp gần 3 lần trong 3 phút.'); } return; }
    const box = C.modal(`<div class="big">🌷</div><h2>Trồng hoa – bồn ${BEDS[i].side} Dãy ${BEDS[i].wing}</h2><p class="muted" style="margin:0 0 12px">Chọn hạt giống. Nhớ tưới nước để hoa lớn nhanh và nở đẹp!</p>
      <div class="seeds">${Object.entries(FLOWERS).map(([k, f]) => `<button data-f="${k}"><i>${f.icon}</i><b>${f.name}</b><small>~${f.time} giây khi được tưới</small></button>`).join('')}</div>
      <button class="btn ghost" data-x style="margin-top:14px">Để sau</button>`);
    box.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { plant(i, b.dataset.f); document.getElementById('ovModal').hidden = true; const F = FLOWERS[b.dataset.f]; C.toast(`🌱 Đã trồng ${F.icon} ${F.name}. Bấm E để tưới nước nhé!`); }));
  }
  function update(dt, t) {
    if (S && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) refresh(false);
    for (const v of V) for (let k = v.drops.length - 1; k >= 0; k--) { const d = v.drops[k]; d.userData.v += 9.8 * dt; d.position.y -= d.userData.v * dt; if (d.position.y < 0.47) { v.g.remove(d); v.drops.splice(k, 1); } }
  }
  return { setUser, update, plant, water, act, promptOf, get state() { return S; } };
}
