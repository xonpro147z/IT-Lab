# Ảnh vân mặt đất tự vẽ bằng mã, lặp liền mép. Mỗi kênh là độ sáng/độ cao của một chất liệu; màu do game tô theo vùng.
# ground_a.webp: R cỏ, G đất, B cát. ground_b.webp: R đá, G gạch/bê tông, B lá vụn.
import numpy as np, cv2, os
N = 1024; R = np.random.RandomState(7); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/ic3/world/models/environment')
def noise(f, s): # nhiễu mượt lặp liền mép
    r = np.random.RandomState(s).rand(f, f).astype(np.float32); return cv2.resize(np.pad(r, ((0, 4), (0, 4)), mode='wrap'), None, fx=N / f, fy=N / f, interpolation=cv2.INTER_CUBIC)[:N, :N] if f >= 4 else np.zeros((N, N), np.float32)
def fbm(f, s, o=4): return sum(noise(f * 2 ** i, s + i) * .5 ** i for i in range(o)) / sum(.5 ** i for i in range(o))
n01 = lambda a: (a - a.min()) / (a.max() - a.min())
def stamp(img, pts, v, w): # vẽ đa giác lặp qua mép
    p = np.array(pts, float)
    for dx in (-N, 0, N):
        for dy in (-N, 0, N):
            q = p + [dx, dy]
            if q[:, 0].max() < 0 or q[:, 1].max() < 0 or q[:, 0].min() > N or q[:, 1].min() > N: continue
            cv2.fillPoly(img, [np.round(q * 16).astype(np.int32)], float(v), cv2.LINE_AA, 4) if w is None else cv2.line(img, *[tuple(int(c * 16) for c in k) for k in (q[0], q[1])], float(v), w, cv2.LINE_AA, 4)
# cỏ: nhiều lớp lá cong ngắn, tối trước sáng sau
g = (.36 + .16 * n01(fbm(8, 1))).astype(np.float32); cl = n01(fbm(6, 11))
for layer, (n, L, wd, lo, hi) in enumerate([(9000, 26, 3.2, .26, .42), (9000, 30, 3.0, .38, .6), (7000, 32, 2.8, .52, .78), (2600, 30, 2.4, .72, .98)]):
    for i in range(n):
        x, y = R.rand(2) * N
        if layer > 1 and R.rand() > cl[int(y), int(x)] * 1.5: continue
        a = -np.pi / 2 + R.randn() * .75 + (cl[int(y), int(x)] - .5) * 2; l = L * (.6 + R.rand() * .8); b = R.randn() * .4; d = np.array([np.cos(a), np.sin(a)]); e = np.array([np.cos(a + b), np.sin(a + b)]); s = np.array([-d[1], d[0]]) * wd * (.7 + R.rand() * .6); p = np.array([x, y]); m = p + d * l * .55; t = m + e * l * .5
        stamp(g, [p - s * .6, m - s, t, m + s, p + s * .6], lo + (hi - lo) * R.rand(), None)
g = cv2.GaussianBlur(g, (0, 0), .7)
# đất: mảng lớn, hạt, sỏi nhỏ, vết nứt mờ
d = .3 + .34 * n01(fbm(5, 21, 6)) + .1 * (noise(256, 31) - .5)
for i in range(620):
    x, y = R.rand(2) * N; r = 2 + R.rand() ** 3 * 11; an = R.rand() * 6.3; q = np.linspace(0, 6.283, 10)[:-1]; rr = r * (.8 + R.rand(9) * .35); P = np.stack([x + np.cos(q) * rr * 1.15, y + np.sin(q) * rr * .85], 1); v = .55 + R.rand() * .35; stamp(d, P + [1.2, 1.8], .22, None); stamp(d, P, v * .85, None); stamp(d, (P - [x, y]) * .62 + [x - r * .16, y - r * .2], v, None)
d = cv2.GaussianBlur(d.astype(np.float32), (0, 0), .8)
# cát: gợn sóng nhẹ + hạt lấp lánh
yy, xx = np.mgrid[0:N, 0:N] / N * 2 * np.pi; w = fbm(4, 41, 3); sd = .5 + .13 * np.sin(yy * 9 + 5.5 * np.sin(xx * 1 + 1) * .6 + w * 9) + .12 * (fbm(6, 51) - .5) + .11 * (R.rand(N, N) - .5) + (R.rand(N, N) > .9975) * .35; sd = cv2.GaussianBlur(sd.astype(np.float32), (0, 0), .75)
# đá: mảng vát kiểu Voronoi + khe nứt
def voro(k, s): 
    P = np.random.RandomState(s).rand(k, 2) * N; Q = np.concatenate([P + [a, b] for a in (-N, 0, N) for b in (-N, 0, N)]); X, Y = np.meshgrid(np.arange(0, N, 2), np.arange(0, N, 2)); wx = (fbm(6, s + 3)[::2, ::2] - .5) * 90; from scipy.spatial import cKDTree; D, I = cKDTree(Q).query(np.stack([(X + wx).ravel(), (Y - wx).ravel()], 1), 2); D = D.reshape(N // 2, N // 2, 2); up = lambda a: cv2.resize(a.astype(np.float32), (N, N)); return up(D[..., 1] - D[..., 0]), up((np.random.RandomState(s).rand(k)[I.reshape(N // 2, N // 2, 2)[..., 0] % k]))
e, c = voro(46, 5); e2, c2 = voro(190, 6); rk = .42 + .24 * c + .1 * c2 + .16 * (fbm(5, 61, 6) - .5) * 2; rk *= .55 + .45 * np.clip(e / 14, 0, 1); rk *= .84 + .16 * np.clip(e2 / 6, 0, 1); rk = cv2.GaussianBlur(rk.astype(np.float32), (0, 0), 1)
# gạch: hạt mịn, rỗ, loang
pv = .56 + .22 * (fbm(6, 71, 6) - .5) * 2 + .1 * (R.rand(N, N) - .5)
for i in range(900): x, y = R.rand(2) * N; r = 1 + R.rand() ** 4 * 5; cv2.circle(pv, (int(x), int(y)), int(r), .34 + R.rand() * .1, -1, cv2.LINE_AA)
pv = cv2.GaussianBlur(pv.astype(np.float32), (0, 0), .8)
# lá vụn dưới gốc cây
lf = np.zeros((N, N), np.float32)
for i in range(900):
    x, y = R.rand(2) * N; a = R.rand() * 6.3; l = 9 + R.rand() * 13; d_ = np.array([np.cos(a), np.sin(a)]); s = np.array([-d_[1], d_[0]]); p = np.array([x, y]); stamp(lf, [p - d_ * l, p - d_ * l * .3 + s * l * .42, p + d_ * l * .4 + s * l * .36, p + d_ * l, p + d_ * l * .4 - s * l * .36, p - d_ * l * .3 - s * l * .42], .45 + R.rand() * .55, None)
S = lambda *c: cv2.merge([np.clip(x * 255, 0, 255).astype(np.uint8) for x in c[::-1]])
cv2.imwrite(OUT + '/ground_a.webp', S(g, d, sd), [cv2.IMWRITE_WEBP_QUALITY, 86]); cv2.imwrite(OUT + '/ground_b.webp', S(rk, pv, lf), [cv2.IMWRITE_WEBP_QUALITY, 86])
print([round(float(x.mean()), 3) for x in (g, d, sd, rk, pv, lf)]); cv2.imwrite('/tmp/env/ground.jpg', np.hstack([np.clip(cv2.resize(x, (400, 400)) * 255, 0, 255).astype(np.uint8) for x in (g, d, sd, rk, pv, lf)]))
