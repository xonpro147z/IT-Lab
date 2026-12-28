// Kiến trúc mới – đồ trên hai quảng trường: biểu tượng công nghệ, tháp đồng hồ, bảng tin điện tử, chữ nổi chụp ảnh, cột chỉ đường.
import * as THREE from 'three';
import { cutable } from './envkit.js';

const DAY = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export function buildPlaza2(W, { col, wallCol, zones, school }) {
  const A = W.arch, face = (x, z, cx = 0, cz = 0) => Math.atan2(cx - x, cz - z), P = [], UV = [], ix = [], m4 = new THREE.Matrix4(), v = new THREE.Vector3();
  A.at('be_phun', 0, 0, 0); A.at('bieu_tuong', 0, 0, 0);
  // chữ: mọi mặt chữ dùng chung một ảnh, một lượt vẽ
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 832; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const quad = (x, y, z, ry, w, h, dz, [u0, v0, u1, v1]) => { for (const s of [0, Math.PI]) { m4.makeRotationY(ry + s).setPosition(x, y, z); const n = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(((a + (s ? -dz[0] : dz[0]) * 2) * w) / 2, (b * h) / 2, dz[1]).applyMatrix4(m4); P.push(v.x, v.y, v.z); UV.push((a < 0 ? u0 : u1) / 1024, 1 - (b < 0 ? v1 : v0) / 832); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); } };
  const boards = [[6.8, 18.8, face(6.8, 18.8)], [111, -91.9, face(111, -91.9, school.x, school.z)]];
  for (const [x, z, ry] of boards) { A.at('bang_tin', x, 0, z, ry); quad(x, 2.25, z, ry, 3.3, 1.8, [0, 0.19], [0, 0, 1024, 560]); const c = Math.cos(ry) * 1.5, s = -Math.sin(ry) * 1.5; wallCol(x - c, z - s, x + c, z + s, 0.45); }
  for (const [x, z, ry] of [[-5.1, -14.1, face(-5.1, -14.1)], [94.6, -107.4, face(94.6, -107.4, school.x, school.z)]]) { A.at('dong_ho', x, 0, z, ry); col(x, z, 0.8); }
  { const x = 15.4, z = 7.2, ry = face(x, z), c = Math.cos(ry) * 3.6, s = -Math.sin(ry) * 3.6; A.at('chu', x, 0, z, ry, { s: 0.85 }); wallCol(x - c, z - s, x + c, z + s, 0.55); }
  // cột chỉ đường: mỗi cánh quay đúng về nơi cần tới
  const [px, pz] = [6.6, -4.6]; A.at('bien_chi', px, 0, pz); col(px, pz, 0.4); const T = [['Thư viện', zones.study.pos, '#3f8ee6'], ['Đấu trường', zones.arena.pos, '#ff7a62'], ['Trường học', [school.x, school.z], '#58b368'], ['Nông trại', zones.farm.pos, '#8b6cf0']];
  T.forEach(([, [tx, tz], c], i) => { const ry = Math.atan2(-(tz - pz), tx - px), y = 2.9 - i * 0.44; A.at('bien_canh', px, y, pz, ry, { tint: c }); quad(px, y, pz, ry, 1.3, 0.3, [0.52, 0.062], [(i % 2) * 512, 568 + (i >> 1) * 130, (i % 2) * 512 + 512, 568 + (i >> 1) * 130 + 118]); });
  T.forEach(([t, , c], i) => { const x = (i % 2) * 512, y = 568 + (i >> 1) * 130; g.fillStyle = c; g.fillRect(x, y, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 78px Nunito, system-ui, sans-serif'; g.fillText(t, x + 256, y + 62); });
  let shown = ''; const board = () => { const d = new Date(), h = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); if (h === shown) return; shown = h; const q = g.createLinearGradient(0, 0, 1024, 560); q.addColorStop(0, '#1d2d6b'); q.addColorStop(1, '#4b37a8'); g.fillStyle = q; g.fillRect(0, 0, 1024, 560); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd45c'; g.font = '800 64px Nunito, system-ui, sans-serif'; g.fillText('IT ISLAND', 512, 84); g.fillStyle = '#fff'; g.font = '900 210px Nunito, system-ui, sans-serif'; g.fillText(h, 512, 268); g.font = '700 58px Nunito, system-ui, sans-serif'; g.fillStyle = '#a9e4ff'; g.fillText(`${DAY[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`, 512, 430); ['#ff7a62', '#ffc93c', '#58d38a', '#6fd0ff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 256, 520, 256, 40); }); tex.needsUpdate = true; };
  board(); let at = 0; W.updaters.push((t) => { if (t - at > 5) { at = t; board(); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(ix); const m = new THREE.Mesh(geo, cutable(new THREE.MeshBasicMaterial({ map: tex }))); m.name = 'chữ quảng trường'; m.userData.noMerge = true; W.arch.signs = m; return m;
}
