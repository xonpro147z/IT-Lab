# python3 textures.py → models/architecture/detail.webp: 8 vân 256×256 xếp dọc, lặp liền mạch. Kênh R = sáng tối (0,5 là giữ nguyên màu), G = độ cao để tính gồ ghề.
import numpy as np, os
from PIL import Image
N = 256; R = np.random.RandomState(3); yy, xx = np.mgrid[0:N, 0:N] / N
def noise(f, s=0, ax=(1, 1)):   # nhiễu mềm lặp được
    q = np.random.RandomState(s).randn(N, N); F = np.fft.fft2(q); u = np.fft.fftfreq(N)[:, None] * N * ax[0]; v = np.fft.fftfreq(N)[None] * N * ax[1]; F *= np.exp(-((np.hypot(u, v) - f) / (f * .6)) ** 2); o = np.real(np.fft.ifft2(F)); return o / o.std()
def rnd(i, j, s=1): return (np.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453) % 1
def cells(nx, ny, off, gap, rad):   # viên gạch: (độ sâu khe 0..1, mã ngẫu nhiên, toạ độ trong viên)
    r = np.floor(yy * ny); u = xx * nx + off * (r % 2); c = np.floor(u) % nx; fx, fy = u % 1 - .5, yy * ny % 1 - .5; ax, ay = N / nx, N / ny; dx = np.maximum(np.abs(fx) * ax - (ax / 2 - gap - rad), 0); dy = np.maximum(np.abs(fy) * ay - (ay / 2 - gap - rad), 0); return np.clip((rad - np.hypot(dx, dy)) / rad + .0, 0, 1), rnd(c, r), fx, fy
L = []
L.append((.5 + .014 * noise(5, 1) + .014 * noise(40, 2), .5 + .05 * noise(14, 3)))                               # 0 vữa
r = np.floor(yy * 4); g = noise(6, 5, (1, .18)) * .05 + noise(26, 6, (1, .1)) * .035; e = np.clip(np.minimum(yy * 4 % 1, 1 - yy * 4 % 1) * 22, 0, 1); L.append(((.5 + g + (rnd(r, 2) - .5) * .14) * (.62 + .38 * e), .5 * e + g))   # 1 gỗ ván ngang
a, k, fx, fy = cells(8, 6, .5, 1, 9); sh = np.sqrt(np.clip(1 - (fx * 1.9) ** 2, 0, 1)); v = yy * 6 % 1; L.append(((.36 + .2 * sh + .1 * v + (k - .5) * .12) * (.72 + .28 * np.clip((1 - v) * 9, 0, 1)), .55 * sh * (.45 + .55 * v)))   # 2 ngói
a, k, fx, fy = cells(4, 8, .5, 2, 4); L.append((np.where(a > .12, .46 + (k - .5) * .22 + .03 * noise(24, 7), .78), a * .7 + .04 * noise(30, 8)))   # 3 gạch
a, k, fx, fy = cells(3, 4, .5, 1.6, 7); L.append(((.5 + (k - .5) * .12 + .03 * noise(12, 9) + .02 * noise(50, 10)) * (.74 + .26 * np.clip(a * 3, 0, 1)), np.clip(a * 1.6, 0, 1) * .6 + .06 * noise(16, 11)))   # 4 đá
a, k, fx, fy = cells(4, 4, 0, 1.4, 5); L.append(((.5 + (rnd(np.floor(xx * 4), np.floor(yy * 4), 5) - .5) * .16 + .02 * noise(40, 12)) * (.7 + .3 * np.clip(a * 3, 0, 1)), np.clip(a * 2, 0, 1) * .5))   # 5 lát sân
L.append((.5 + .05 * np.sin(xx * 2 * np.pi * 32) * np.sin(yy * 2 * np.pi * 32) + .02 * noise(8, 13), .5 + .2 * np.sin(xx * 2 * np.pi * 32) * np.sin(yy * 2 * np.pi * 32)))   # 6 vải
a, k, fx, fy = cells(2, 2, 0, 1, 3); L.append(((.5 + ((np.floor(xx * 2) + np.floor(yy * 2)) % 2 - .5) * .09 + .012 * noise(10, 14)) * (.82 + .18 * np.clip(a * 3, 0, 1)), np.clip(a * 3, 0, 1) * .3))   # 7 gạch bông
L = [(c - c.mean() + .5, h) for c, h in L]   # trung bình đúng 0,5 để không làm tối màu gốc
im = np.concatenate([np.stack([c, h, h * 0], -1) for c, h in L]); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/ic3/world/models/architecture/detail.webp'); Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(f, quality=90, method=6); print(os.path.getsize(f) // 1024, 'KB')
