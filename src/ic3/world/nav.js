// Tìm đường đi (A*) trên lưới 1 m – để bấm chuột đi tới đâu nhân vật cũng tự vòng qua nhà, cây, hàng rào.
// Vùng đi được: các đảo (hình tròn), cầu (đoạn thẳng có bề rộng), cổng
// vùng tắm biển (hình quạt ngoài bờ cát)
export function inSwim(S, x, z) { const r = Math.hypot(x, z); if (r < S.r0 || r > S.r1) return false; const d = Math.atan2(Math.sin(Math.atan2(z, x) - S.a), Math.cos(Math.atan2(z, x) - S.a)); return Math.abs(d) < S.da; }
export const seabed = (r, R) => { const d = Math.max(0, r - (R - 1)); return -Math.pow(Math.min(1, d / 13.2), 1.3) * 1.8 - Math.max(0, d - 13.2) * 0.05; };
export function walkable(W, x, z, m = 2.6, sw = 0) { // sw: thu hẹp cầu (xe rộng hơn người)
  if (W.swim && inSwim(W.swim, x, z)) return true;
  for (const I of W.islands) if (Math.hypot(x - I.x, z - I.z) < I.r - m) return true;
  for (const s of W.segs) { const [ax, az] = s.a, [bx, bz] = s.b, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < s.w - sw) return true; }
  return false;
}
export function createNav(W, R, pad = 0.65, opt = {}) {
  const S = 1;
  const G = opt.region; // lưới riêng cho một vùng (vd. các lầu của trường)
  const minX = G ? G.x0 - 2 : Math.min(...W.islands.map((I) => I.x - I.r)), maxX = G ? G.x1 + 2 : Math.max(...W.islands.map((I) => I.x + I.r)), minZ = G ? G.z0 - 2 : Math.min(...W.islands.map((I) => I.z - I.r)), maxZ = G ? G.z1 + 2 : Math.max(...W.islands.map((I) => I.z + I.r));
  const N = Math.ceil(Math.max(maxX - minX, maxZ - minZ) / S) + 1, offX = -minX, offZ = -minZ;
  const blocked = new Uint8Array(N * N);
  const idx = (i, j) => j * N + i;
  const toCell = (x, z) => [Math.round((x + offX) / S), Math.round((z + offZ) / S)];
  const toWorld = (i, j) => [i * S - offX, j * S - offZ];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [x, z] = toWorld(i, j); if (G ? x < G.x0 || x > G.x1 || z < G.z0 || z > G.z1 : !walkable(W, x, z)) blocked[idx(i, j)] = 1; }
  for (const c of W.colliders) {
    if (opt.filter ? !opt.filter(c) : c.y0 !== undefined && c.y0 > 0.5) continue; // mặc định: chỉ vật cản ở mặt đất
    const r = c.r + (c.soft ? 0.2 : pad), [ci, cj] = toCell(c.x, c.z), k = Math.ceil(r / S) + 1;
    for (let j = cj - k; j <= cj + k; j++) for (let i = ci - k; i <= ci + k; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const [x, z] = toWorld(i, j); if (Math.hypot(x - c.x, z - c.z) < r) blocked[idx(i, j)] = 1;
    }
  }
  const free = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !blocked[idx(i, j)];
  function nearestFree(i, j) {
    if (free(i, j)) return [i, j];
    for (let r = 1; r < 10; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; if (free(i + di, j + dj)) return [i + di, j + dj]; }
    return null;
  }
  // đường thẳng giữa hai điểm có đi qua ô bị chặn không
  function clear(x0, z0, x1, z1) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / (S * 0.4));
    for (let k = 0; k <= n; k++) { const [i, j] = toCell(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n); if (!free(i, j)) return false; }
    return true;
  }
  const g = new Float32Array(N * N), came = new Int32Array(N * N), stamp = new Uint32Array(N * N), closedS = new Uint32Array(N * N); let run = 0;
  function find(fx, fz, tx, tz) {
    if (clear(fx, fz, tx, tz)) return [[tx, tz]];
    const s0 = nearestFree(...toCell(fx, fz)), t0 = nearestFree(...toCell(tx, tz));
    if (!s0 || !t0) return null;
    run++;
    const start = idx(...s0), goal = idx(...t0);
    const heap = []; const push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const h = (n) => { const i = n % N, j = (n / N) | 0, dx = Math.abs(i - t0[0]), dz = Math.abs(j - t0[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    g[start] = 0; stamp[start] = run; came[start] = -1; push(start, h(start));
    let found = false, steps = 0;
    while (heap.length && steps++ < 60000) {
      const [, cur] = pop(); if (closedS[cur] === run) continue; closedS[cur] = run;
      if (cur === goal) { found = true; break; }
      const ci = cur % N, cj = (cur / N) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (!free(ni, nj)) continue;
        if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue; // không cắt góc
        const n = idx(ni, nj), cost = g[cur] + (di && dj ? 1.414 : 1);
        if (stamp[n] !== run || cost < g[n]) { stamp[n] = run; g[n] = cost; came[n] = cur; push(n, cost + h(n)); }
      }
    }
    if (!found) return null;
    const cells = []; for (let n = goal; n !== -1; n = came[n]) cells.push(n); cells.reverse();
    // làm mượt: bỏ các điểm giữa khi nhìn thẳng thấy được
    const pts = cells.map((n) => toWorld(n % N, (n / N) | 0));
    pts[pts.length - 1] = free(...toCell(tx, tz)) ? [tx, tz] : pts[pts.length - 1];
    const out = []; let a = [fx, fz], k = 0;
    while (k < pts.length - 1) { let far = k + 1; for (let m = pts.length - 1; m > k + 1; m--) if (clear(a[0], a[1], pts[m][0], pts[m][1])) { far = m; break; } out.push(pts[far]); a = pts[far]; k = far; }
    if (!out.length) out.push(pts[pts.length - 1]);
    return out;
  }
  return { find, clear, free: (x, z) => free(...toCell(x, z)) };
}
