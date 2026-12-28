// Ba góc nhìn: trên cao (mặc định), thứ ba (sau lưng), thứ nhất (qua mắt). Phần tính toán để riêng cho dễ thử (test/unit/view.test.js).
// yaw dùng chung với cam.yaw của đảo: camera đứng về phía +yaw của nhân vật, nên "đi tới" là hướng −yaw.
export const VIEWS = { top: 'Trên cao', third: 'Thứ ba', first: 'Thứ nhất' };
const ORDER = ['top', 'third', 'first'];
export const nextView = (v) => ORDER[(ORDER.indexOf(v) + 1) % 3];
export const PITCH = { top: [0.62, 1.32], third: [-0.2, 1.2], first: [-1.25, 1.25] };
export const clampPitch = (v, p) => Math.max(PITCH[v][0], Math.min(PITCH[v][1], p));
export const DIST = [3.2, 12]; // góc thứ ba: gần nhất, xa nhất
// lăn chuột như Roblox: kéo gần mãi thì trên cao → thứ ba → thứ nhất, đẩy ra thì ngược lại. acc: phần lăn dư khi đã chạm mức, phải lăn thêm một đoạn mới đổi
export function wheel(s, dy) {
  const r = { ...s, d: s.view === 'top' ? s.top : s.d };
  if (s.view === 'top') { r.top = Math.max(12, Math.min(70, s.top + dy * 0.02)); r.acc = r.top === 12 && dy < 0 ? s.acc - dy : 0; if (r.acc > 400) { r.view = 'third'; r.d = 9; r.acc = 0; } }
  else if (s.view === 'third') { r.d = Math.max(DIST[0], Math.min(DIST[1], s.d + dy * 0.01)); const at = (r.d === DIST[0] && dy < 0) || (r.d === DIST[1] && dy > 0); r.acc = at ? s.acc + Math.abs(dy) : 0; if (r.acc > 400) { r.view = dy < 0 ? 'first' : 'top'; r.acc = 0; } }
  else { r.d = s.d; r.acc = dy > 0 ? s.acc + dy : 0; if (r.acc > 150) { r.view = 'third'; r.d = DIST[0] + 0.8; r.acc = 0; } }
  return r;
}
export const dirOf = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]; // từ nhân vật ra camera
// camera sau lưng bị vướng tường thì tiến lại gần. cols: các hình tròn chắn {x, z, r, y0, y1}; ground(x, z): độ cao mặt đất
export function boomLength(look, dir, want, cols, ground) {
  let best = want; const hx = dir[0], hz = dir[2], h2 = hx * hx + hz * hz;
  if (h2 > 1e-4) for (const c of cols) {
    if (c.y1 === undefined ? c.r < 0.9 : false) continue; // cột đèn, gốc cây nhỏ: bỏ qua, kéo camera vào vì chúng sẽ giật
    const R = c.r + 0.25, ox = c.x - look.x, oz = c.z - look.z; if (ox * ox + oz * oz < R * R || Math.abs(ox) > want + R || Math.abs(oz) > want + R) continue;
    const t = (ox * hx + oz * hz) / h2; if (t <= 0) continue; const px = ox - hx * t, pz = oz - hz * t, m = R * R - px * px - pz * pz; if (m <= 0) continue;
    const hit = t - Math.sqrt(m / h2); if (hit <= 0 || hit >= best) continue; const y = look.y + dir[1] * hit; if (c.y1 !== undefined ? y < c.y0 || y > c.y1 : y > 6) continue; best = hit;
  }
  for (let t = 0.5; t < best; t += 0.5) if (look.y + dir[1] * t < ground(look.x + hx * t, look.z + hz * t) + 0.3) { best = t; break; } // sườn đồi
  return Math.max(1.2, best);
}
