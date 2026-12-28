// Phần tính toán thuần của kênh thời gian thực trên máy học sinh (kiểm thử được bằng Node): đồng hồ, bộ đệm ảnh chụp, đoán trước và sửa lại.
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
// Bộ đệm ảnh chụp: vẽ trễ một chút so với máy chủ để luôn có hai ảnh mà nội suy; giữ tối đa 24 ảnh nên máy yếu không phình bộ nhớ.
export class SnapBuffer {
  constructor(every = 66) { this.L = []; this.every = every; this.delay = every * 1.6; this.gap = every; this.at = 0; }
  push(n, d, got) { const z = this.L[this.L.length - 1]; if (z && n <= z.n) return false; if (this.at) { const j = Math.abs(got - this.at - (z ? n - z.n : this.every)); this.gap += (j - this.gap) * (j > this.gap ? 0.3 : 0.03); } this.at = got; this.L.push({ n, d }); if (this.L.length > 24) this.L.shift(); return true; }
  // độ trễ tự chỉnh theo độ rung của mạng: mạng tốt khoảng 100 ms, rung nhiều thì tới 250 ms
  tune(dt) { const w = Math.max(this.every * 1.5, Math.min(250, this.every + this.gap * 1.6 + 8)); this.delay += (w - this.delay) * Math.min(1, dt * (w > this.delay ? 4 : 0.4)); }
  // [ảnh trước, ảnh sau, tỉ lệ]; hết ảnh mới thì giữ ảnh cuối, late = đã thiếu bao nhiêu ms
  at_(t) { const L = this.L; if (!L.length) return null; let i = L.length - 1; while (i > 0 && L[i].n > t) i--; const a = L[i], b = L[i + 1]; if (!b) return [a.d, a.d, 0, Math.max(0, t - a.n)]; return [a.d, b.d, Math.max(0, Math.min(1, (t - a.n) / (b.n - a.n))), 0]; }
  sample(now) { return this.at_(now - this.delay); }
  get last() { return this.L[this.L.length - 1] || null; }
  clear() { this.L = []; this.at = 0; }
}
// Đoán trước nhân vật của mình. step(input): chạy luật một bước trên bản riêng; load(d): đặt bản riêng về đúng trạng thái máy chủ; xz(): vị trí hiện tại
export class Predictor {
  constructor({ step, load, xz }) { Object.assign(this, { step, load, xz }); this.q = 0; this.pend = []; this.ex = this.ez = 0; this.out = []; this.miss = 0; }
  input(v) { this.q++; this.pend.push([this.q, v]); if (this.pend.length > 90) this.pend.shift(); this.out.push(v); this.step(v); } // tối đa 1,5 giây chưa được xác nhận
  // gom hai bước vào một tin: 30 tin mỗi giây
  flush(n = 2) { if (this.out.length < n) return null; const d = this.out; this.out = []; return { t: 'i', q: this.q - d.length + 1, d }; }
  server(d, ack) { const [x, z] = this.xz(); this.load(d); this.pend = this.pend.filter((p) => p[0] > ack); for (const p of this.pend) this.step(p[1]); const [a, b] = this.xz(); this.miss = Math.hypot(x - a, z - b); this.ex += x - a; this.ez += z - b; if (Math.hypot(this.ex, this.ez) > 5) this.ex = this.ez = 0; } // lệch nhỏ thì trượt về dần, lệch quá 5 m thì về ngay
  view(dt) { const k = Math.exp(-dt * 10); this.ex *= k; this.ez *= k; const [x, z] = this.xz(); return [x + this.ex, z + this.ez]; }
  reset() { this.pend = []; this.out = []; this.ex = this.ez = 0; }
}
// Bóng: chạy tiếp từ ảnh chụp mới nhất tới lúc này (tối đa 250 ms) bằng đúng luật của máy chủ, cộng cú chạm của em mà máy chủ chưa kịp trả lời
export function ballNow(L, F, snap, n, now, kicks) {
  const [x, z, y, vx, vz, vy, inn, cool] = snap.b, B = { p: { x, z }, v: { x: vx, z: vz }, y, vy, in: inn, hit: 0, cool }; const T = Math.max(0, Math.min(0.25, (now - n) / 1000)); let t = 0; const K = kicks.filter((k) => k.kc === snap.k && now - k.t < 300); // máy chủ đã ghi nhận cú chạm (số cú tăng) thì thôi, không cộng hai lần
  while (t + L.BALL_STEP <= T) { while (K.length && K[0].t <= n + t * 1000) { const k = K.shift(); B.cool = 0; L.kickBall(B, B.p.x - k.dx, B.p.z - k.dz, k.vx, k.vz); } B.cool -= L.BALL_STEP; L.stepBall(B, F, L.BALL_STEP); t += L.BALL_STEP; } return B;
}
