// IT Island – nhà trong Chuồng thú: chuồng gà (sàn cao, cầu thang), chuồng thỏ (lồng lưới trên chân), chuồng bò (nhà kho mái gãy),
// chuồng heo (mái tôn, vũng bùn), chuồng cừu (mái che, rơm). Ván gỗ, mái ngói vẽ bằng canvas.
import * as THREE from 'three';

const TEX = new Map();
function tex(key, w, h, draw) {
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.set(key, t); return t;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
// ván gỗ ngang (1 ô ảnh = 1.2 m)
const planks = (col) => tex('pl' + col, 128, 128, (g, W, H) => {
  for (let i = 0; i < 6; i++) { g.fillStyle = shade(col, 0.9 + ((i * 37) % 7) * 0.025); g.fillRect(0, i * (H / 6), W, H / 6); g.fillStyle = shade(col, 0.62); g.fillRect(0, i * (H / 6), W, 2); }
  g.strokeStyle = shade(col, 0.7); g.lineWidth = 1; for (let i = 0; i < 14; i++) { const y = Math.random() * H, x = Math.random() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 + Math.random() * 20, y + (Math.random() - 0.5) * 2); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.fillStyle = shade(col, 0.6); g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, 3, 2, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = shade(col, 0.65); g.fillRect(((i * 53) % W), i * (H / 6), 2, H / 6); }
});
// ngói (1 ô ảnh = 1 m)
const shingles = (col) => tex('sh' + col, 128, 128, (g, W, H) => {
  g.fillStyle = shade(col, 0.8); g.fillRect(0, 0, W, H);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) { const x = c * 16 - (r % 2) * 8, y = r * 16; g.fillStyle = shade(col, 0.88 + ((r * 7 + c * 3) % 5) * 0.04); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y); g.lineTo(x + 16, y + 11); g.quadraticCurveTo(x + 8, y + 18, x, y + 11); g.closePath(); g.fill(); g.strokeStyle = shade(col, 0.6); g.stroke(); }
});
const tin = (col) => tex('tin' + col, 64, 64, (g, W, H) => { for (let x = 0; x < W; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, shade(col, 0.75)); gr.addColorStop(0.5, shade(col, 1.08)); gr.addColorStop(1, shade(col, 0.75)); g.fillStyle = gr; g.fillRect(x, 0, 8, H); } g.fillStyle = 'rgba(120,60,20,.25)'; for (let i = 0; i < 6; i++) g.fillRect(Math.random() * W, Math.random() * H, 6, 3); });
const mesh = tex('mesh', 64, 64, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = '#b0bec5'; g.lineWidth = 2; for (let i = 0; i <= W; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } });
const hay = tex('hay', 64, 64, (g, W, H) => { g.fillStyle = '#e8c46a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { g.strokeStyle = Math.random() < 0.5 ? '#c9a043' : '#f5dc8a'; g.lineWidth = 1; const x = Math.random() * W, y = Math.random() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 4); g.stroke(); } });

const MATS = new Map();
function texMat(t, rep, extra = {}) { const k = t.uuid + rep + JSON.stringify(extra); if (!MATS.has(k)) { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(1 / rep, 1 / rep); MATS.set(k, new THREE.MeshStandardMaterial({ map: tt, roughness: 0.85, ...extra })); } return MATS.get(k); }
const plain = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true, ...o })); return MATS.get(k); };
// hộp có toạ độ ảnh theo mét (để ván gỗ không bị kéo giãn)
function boxM(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  return g;
}
function add(parent, geo, m, x, y, z, ry = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
// mái 2 dốc (hình tam giác kéo dài), có mái hiên
function gable(parent, w, d, rh, y, m, oh = 0.35) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 - oh, -oh * 0.4); s.lineTo(0, rh); s.lineTo(w / 2 + oh, -oh * 0.4); s.lineTo(w / 2 + oh - 0.12, -oh * 0.4 - 0.1); s.lineTo(0, rh - 0.16); s.lineTo(-w / 2 - oh + 0.12, -oh * 0.4 - 0.1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d + oh * 2, bevelEnabled: false }); g.translate(0, 0, -(d + oh * 2) / 2);
  const o = add(parent, g, m, 0, y, 0); return o;
}
// đầu hồi (tường tam giác dưới mái)
function gableWall(parent, w, d, rh, y, m) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rh); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  return add(parent, g, m, 0, y, 0);
}
function windowAt(parent, x, y, z, ry, w = 0.8, h = 0.7) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  add(g, new THREE.BoxGeometry(w, h, 0.06), plain('#9fd6ff', { roughness: 0.2, emissive: '#2a5d80', emissiveIntensity: 0.15 }), 0, 0, 0);
  const tr = plain('#ffffff'); add(g, new THREE.BoxGeometry(w + 0.14, 0.08, 0.1), tr, 0, h / 2, 0); add(g, new THREE.BoxGeometry(w + 0.14, 0.08, 0.1), tr, 0, -h / 2, 0); add(g, new THREE.BoxGeometry(0.08, h, 0.1), tr, w / 2, 0, 0); add(g, new THREE.BoxGeometry(0.08, h, 0.1), tr, -w / 2, 0, 0); add(g, new THREE.BoxGeometry(0.05, h, 0.1), tr, 0, 0, 0); add(g, new THREE.BoxGeometry(w, 0.05, 0.1), tr, 0, 0, 0);
  add(g, new THREE.BoxGeometry(w + 0.3, 0.08, 0.2), tr, 0, -h / 2 - 0.06, 0.06);
  return g;
}
function door(parent, x, y, z, w, h, col, arch = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  add(g, boxM(w, h, 0.08), texMat(planks(col), 1.2), 0, h / 2, 0);
  const tr = plain('#ffffff'); add(g, new THREE.BoxGeometry(w + 0.16, 0.1, 0.12), tr, 0, h + 0.05, 0); add(g, new THREE.BoxGeometry(0.08, h, 0.12), tr, -w / 2 - 0.04, h / 2, 0); add(g, new THREE.BoxGeometry(0.08, h, 0.12), tr, w / 2 + 0.04, h / 2, 0);
  if (arch) { const L = Math.hypot(w, h); for (const s of [-1, 1]) { const b = add(g, new THREE.BoxGeometry(0.08, L, 0.1), tr, 0, h / 2, 0.03); b.rotation.z = s * Math.atan2(w, h); } }
  add(g, new THREE.SphereGeometry(0.05, 6, 4), plain('#ffd54f', { metalness: 0.6 }), w * 0.32, h * 0.5, 0.07);
  return g;
}

// ======================= CÁC KIỂU CHUỒNG =======================
// trả về Group, mặt trước (+z) hướng ra cổng
export function penHouse(kind) {
  const G = new THREE.Group();
  if (kind === 'chicken') {
    // chuồng gà sàn cao, mái ngói đỏ, cầu thang có nẹp, ổ rơm, cửa sổ tròn
    const w = 3.2, d = 2.4, hh = 1.7, lift = 0.7, wallM = texMat(planks('#f2c38b'), 1.2);
    for (const [x, z] of [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]]) add(G, new THREE.BoxGeometry(0.18, lift, 0.18), plain('#8d6e63'), x, lift / 2, z);
    add(G, boxM(w + 0.2, 0.15, d + 0.2), texMat(planks('#a1785a'), 1.2), 0, lift, 0);
    add(G, boxM(w, hh, d), wallM, 0, lift + hh / 2, 0);
    gableWall(G, w, d, 1.0, lift + hh, wallM);
    gable(G, w, d, 1.15, lift + hh, texMat(shingles('#c62828'), 1));
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) add(G, new THREE.BoxGeometry(0.12, hh, 0.12), plain('#ffffff'), x, lift + hh / 2, z);
    door(G, 0.65, lift, d / 2 + 0.02, 0.7, 1.0, '#c62828', false);
    const rw = add(G, new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), plain('#9fd6ff', { roughness: 0.2 }), -0.7, lift + 1.1, d / 2 + 0.03); rw.rotation.x = Math.PI / 2;
    const rr = add(G, new THREE.TorusGeometry(0.3, 0.05, 6, 16), plain('#ffffff'), -0.7, lift + 1.1, d / 2 + 0.05);
    // cầu thang cho gà
    const ramp = new THREE.Group(); ramp.position.set(0.65, 0, d / 2 + 0.9); ramp.rotation.x = -0.55; G.add(ramp); add(ramp, boxM(0.7, 0.06, 1.7), texMat(planks('#a1785a'), 1.2), 0, 0.42, 0); for (let i = 0; i < 5; i++) add(ramp, new THREE.BoxGeometry(0.7, 0.05, 0.05), plain('#6d4c41'), 0, 0.47, -0.7 + i * 0.35);
    // ổ đẻ có rơm bên hông
    add(G, boxM(0.8, 0.6, 1.6), texMat(planks('#e0a96d'), 1.2), w / 2 + 0.4, lift + 0.5, 0); const lid = add(G, boxM(0.95, 0.06, 1.75), texMat(shingles('#c62828'), 1), w / 2 + 0.45, lift + 0.86, 0); lid.rotation.z = -0.3;
    add(G, new THREE.BoxGeometry(0.6, 0.12, 1.4), texMat(hay, 0.6), w / 2 + 0.4, lift + 0.82, 0);
    add(G, new THREE.ConeGeometry(0.12, 0.35, 4), plain('#ffd54f', { metalness: 0.4 }), 0, lift + hh + 1.3, 0); // chóp
  }
  else if (kind === 'rabbit') {
    // lồng thỏ: hộp gỗ trên 4 chân, mặt trước lưới thép, mái dốc một phía bằng ngói xanh, có ngăn ngủ
    const w = 3.4, d = 1.6, hh = 1.2, lift = 0.75;
    for (const [x, z] of [[-1.55, -0.65], [1.55, -0.65], [-1.55, 0.65], [1.55, 0.65]]) add(G, new THREE.BoxGeometry(0.16, lift + hh, 0.16), plain('#8d6e63'), x, (lift + hh) / 2, z);
    add(G, boxM(w, 0.12, d), texMat(planks('#bcaaa4'), 1.2), 0, lift, 0);
    add(G, boxM(w, hh, 0.08), texMat(planks('#d7ccc8'), 1.2), 0, lift + hh / 2, -d / 2);
    for (const s of [-1, 1]) add(G, boxM(0.08, hh, d), texMat(planks('#d7ccc8'), 1.2), (s * w) / 2, lift + hh / 2, 0);
    add(G, boxM(1.1, hh, d - 0.1), texMat(planks('#bcaaa4'), 1.2), -w / 2 + 0.6, lift + hh / 2, 0.02); // ngăn ngủ
    const ho = add(G, new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14), plain('#3e2723'), -w / 2 + 1.16, lift + 0.4, 0.3); ho.rotation.z = Math.PI / 2;
    const net = new THREE.MeshStandardMaterial({ map: (() => { const t = mesh.clone(); t.needsUpdate = true; t.repeat.set(w / 0.5, hh / 0.5); return t; })(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
    add(G, new THREE.PlaneGeometry(w - 1.15, hh), net, 0.55, lift + hh / 2, d / 2);
    for (const x of [-w / 2 + 1.15, w / 2]) add(G, new THREE.BoxGeometry(0.1, hh, 0.1), plain('#ffffff'), x, lift + hh / 2, d / 2);
    add(G, new THREE.BoxGeometry(w - 1.1, 0.1, 0.1), plain('#ffffff'), 0.55, lift + hh, d / 2); add(G, new THREE.BoxGeometry(w - 1.1, 0.1, 0.1), plain('#ffffff'), 0.55, lift + 0.05, d / 2);
    const roof = add(G, boxM(w + 0.5, 0.1, d + 0.6), texMat(shingles('#2e7d8c'), 1), 0, lift + hh + 0.22, 0); roof.rotation.x = 0.25;
    // cà rốt trang trí
    const c = add(G, new THREE.ConeGeometry(0.14, 0.5, 6), plain('#ff7043'), w / 2 - 0.3, lift + hh + 0.55, d / 2 + 0.1); c.rotation.x = Math.PI; for (let i = 0; i < 3; i++) add(G, new THREE.BoxGeometry(0.05, 0.2, 0.05), plain('#43a047'), w / 2 - 0.3 + (i - 1) * 0.05, lift + hh + 0.88, d / 2 + 0.1).rotation.z = (i - 1) * 0.4;
    // bậc lên xuống
    const ramp = new THREE.Group(); ramp.position.set(1.0, 0, d / 2 + 0.65); ramp.rotation.x = -0.65; G.add(ramp); add(ramp, boxM(0.6, 0.06, 1.3), texMat(planks('#a1785a'), 1.2), 0, 0.42, 0);
  }
  else if (kind === 'cow') {
    // nhà kho mái gãy (kiểu Mỹ) màu đỏ, nẹp trắng, cửa chữ X, cửa sổ kho rơm
    const w = 4.4, d = 3.2, hh = 2.4, wallM = texMat(planks('#b3261e'), 1.2);
    add(G, boxM(w, hh, d), wallM, 0, hh / 2, 0);
    const s = new THREE.Shape(); const hw = w / 2 + 0.25; s.moveTo(-hw, 0); s.lineTo(-hw + 0.5, 1.0); s.lineTo(0, 1.7); s.lineTo(hw - 0.5, 1.0); s.lineTo(hw, 0); s.lineTo(hw - 0.12, -0.1); s.lineTo(hw - 0.6, 0.9); s.lineTo(0, 1.55); s.lineTo(-hw + 0.6, 0.9); s.lineTo(-hw + 0.12, -0.1); s.closePath();
    const rg = new THREE.ExtrudeGeometry(s, { depth: d + 0.5, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.5) / 2); add(G, rg, texMat(shingles('#5d4037'), 1), 0, hh, 0);
    const ws = new THREE.Shape(); ws.moveTo(-w / 2, 0); ws.lineTo(-w / 2 + 0.45, 0.95); ws.lineTo(0, 1.6); ws.lineTo(w / 2 - 0.45, 0.95); ws.lineTo(w / 2, 0); ws.closePath(); const wg = new THREE.ExtrudeGeometry(ws, { depth: d, bevelEnabled: false }); wg.translate(0, 0, -d / 2); add(G, wg, wallM, 0, hh, 0);
    const tr = plain('#ffffff'); for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) add(G, new THREE.BoxGeometry(0.14, hh, 0.14), tr, x, hh / 2, z);
    door(G, 0, 0, d / 2 + 0.03, 1.7, 1.9, '#b3261e', true);
    windowAt(G, 0, hh + 0.75, d / 2 + 0.03, 0, 0.7, 0.6);
    windowAt(G, w / 2 + 0.03, 1.4, 0, Math.PI / 2, 0.8, 0.6);
    add(G, new THREE.ConeGeometry(0.1, 0.5, 4), plain('#ffd54f', { metalness: 0.4 }), 0, hh + 1.9, 0);
  }
  else if (kind === 'pig') {
    // chuồng heo thấp, mái tôn gợn sóng, vách ván, vũng bùn phía trước
    const w = 3.6, d = 2.2, hh = 1.3;
    for (const [x, z] of [[-1.7, -1], [1.7, -1], [-1.7, 1], [1.7, 1]]) add(G, new THREE.BoxGeometry(0.15, hh + 0.4, 0.15), plain('#795548'), x, (hh + 0.4) / 2, z);
    add(G, boxM(w, hh * 0.75, 0.08), texMat(planks('#c8a27a'), 1.2), 0, hh * 0.375, -d / 2);
    for (const s2 of [-1, 1]) add(G, boxM(0.08, hh * 0.75, d), texMat(planks('#c8a27a'), 1.2), (s2 * w) / 2, hh * 0.375, 0);
    const roof = add(G, boxM(w + 0.6, 0.06, d + 0.6), texMat(tin('#9eb1bb'), 0.5, { metalness: 0.45, roughness: 0.45 }), 0, hh + 0.35, 0); roof.rotation.x = 0.18;
    add(G, boxM(1.6, 0.18, 0.5), texMat(planks('#8d6e63'), 1.2), 0.7, 0.09, -0.4); // máng
    const mud = add(G, new THREE.CircleGeometry(1.3, 16), plain('#6d4c41', { roughness: 0.25, metalness: 0.1 }), -0.8, 0.07, d / 2 + 1.2); mud.rotation.x = -Math.PI / 2; mud.scale.set(1.3, 1, 1);
  }
  else if (kind === 'sheep') {
    // mái che trên cột, đống rơm vuông
    const w = 3.8, d = 2.6, hh = 2.0;
    for (const [x, z] of [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1.2], [1.8, 1.2]]) add(G, new THREE.CylinderGeometry(0.1, 0.12, hh, 8), plain('#8d6e63'), x, hh / 2, z);
    add(G, boxM(w, hh * 0.6, 0.08), texMat(planks('#e0e0e0'), 1.2), 0, hh * 0.3, -d / 2);
    gable(G, w, d, 1.0, hh, texMat(shingles('#455a64'), 1), 0.3);
    gableWall(G, w, 0.1, 0.9, hh, texMat(planks('#e0e0e0'), 1.2)).position.z = -d / 2;
    for (const [x, y, z] of [[-1.0, 0.3, -0.6], [-0.2, 0.3, -0.6], [-0.6, 0.85, -0.6], [1.1, 0.3, 0.2]]) add(G, boxM(0.8, 0.55, 0.55), texMat(hay, 0.6), x, y, z);
  }
  return G;
}
