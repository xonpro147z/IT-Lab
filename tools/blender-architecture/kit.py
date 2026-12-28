# Bộ dựng kiến trúc IT Island. Trục như trong game: x ngang, y lên, z ra trước, đơn vị mét. Chỉ cần numpy; build.py mới dùng Blender.
# B(lod): lod 0 đầy đủ, 1 bỏ chi tiết nhỏ, 2 chỉ còn khối chính. Mỗi đỉnh có màu + mã chất liệu (MAT) để shader chọn vân.
import numpy as np, math
from contextlib import contextmanager
def lin(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
MAT = {k: i for i, k in enumerate(['paint', 'plaster', 'wood', 'tile', 'brick', 'stone', 'pave', 'fabric', 'glass', 'metal', 'glow', 'leaf', 'tint', 'tinttile', 'screen', 'floor'])}
# tint, tinttile: nhân với màu riêng của từng công trình lúc đặt. glow: sáng ban đêm.
PAL = dict(white='#fffaf0', cream='#fff0d2', sand='#f0d9ae', stone='#d9cbb8', stone2='#b9ac9c', granite='#7d8391', dark='#3c4668', navy='#2f4a86', blue='#3f8ee6', sky='#8ccaf7', teal='#2fb5a5', mint='#a5e3c6', green='#58b368', leaf='#5aa947', leaf2='#8ccb55', yellow='#ffc93c', gold='#f3b32f', orange='#ff9440', coral='#ff7a62', red='#e2503f', terracotta='#d8674a', brick='#c9694c', pink='#ff9cc0', purple='#8b6cf0', lilac='#c7b3ff', wood='#c98a52', wood2='#a66b3e', wood3='#7d4f33', lightwood='#e6b77e', glass='#8fd0f2', glass2='#5fb4e6', metal='#aeb9c9', steel='#6d7a92', black='#2a3048', soil='#6b4a36', lamp='#ffe2a0', board='#2f6b4f', paper='#fffdf6', white2='#eef1f6')
def col(c): return lin(PAL.get(c, c)) if isinstance(c, str) else np.asarray(c, float)
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def rot(rx=0, ry=0, rz=0):
    a, b, c = math.cos(rx), math.cos(ry), math.cos(rz); A, D, E = math.sin(rx), math.sin(ry), math.sin(rz)
    return np.array([[b, 0, D], [0, 1, 0], [-D, 0, b]]) @ np.array([[1, 0, 0], [0, a, -A], [0, A, a]]) @ np.array([[c, -E, 0], [E, c, 0], [0, 0, 1]])
class B:
    def __init__(s, lod=0): s.lod = lod; s.R = np.eye(3); s.T = np.zeros(3); s.out = []; s.seed = np.random.RandomState(7)
    @contextmanager
    def at(s, x=0, y=0, z=0, ry=0, k=1, rx=0, rz=0):   # đặt cụm chi tiết vào chỗ khác, xoay quanh trục đứng, phóng k lần
        R, T = s.R, s.T; s.T = T + R @ np.array([x, y, z], float); s.R = R @ rot(rx, ry, rz) * (np.diag(k) if hasattr(k, '__len__') else k)
        try: yield s
        finally: s.R, s.T = R, T
    def push(s, P, F, N, c, mat):
        P = np.asarray(P, float); F = np.asarray(F, int).reshape(-1, 3); N = np.asarray(N, float); C = np.broadcast_to(col(c), (len(P), 3)) if np.ndim(c) < 2 else c
        P = P @ s.R.T + s.T; N = nrm(N @ np.linalg.inv(s.R)); fl = (np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]) * N[F].mean(1)).sum(1) < 0; F = F.copy(); F[fl] = F[fl][:, ::-1]
        s.out.append((P, F, N, C, np.full(len(P), MAT[mat])))
    def quad(s, a, b, c, d, color, mat='paint', nu=1, nv=1):   # mặt phẳng a-b-c-d chia lưới nu×nv
        a, b, c, d = (np.array(q, float) for q in (a, b, c, d)); u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); u, v = u.ravel()[:, None], v.ravel()[:, None]; P = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
        i = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)).ravel(); F = np.r_[np.c_[i, i + 1, i + nu + 2], np.c_[i, i + nu + 2, i + nu + 1]]; s.push(P, F, np.broadcast_to(np.cross(b - a, d - a), P.shape), color, mat)
    def box(s, x, y, z, w, h, d, color='white', mat='paint', bev=.04, ry=0, rx=0, rz=0, small=0, seg=None):
        """khối bo cạnh: (x,y,z) là TÂM, w×h×d là rộng×cao×sâu. small=1: bỏ ở lod 1+, small=2: bỏ ở lod 2"""
        if (small == 1 and s.lod > 0) or (small == 2 and s.lod > 1): return
        H = np.array([w, h, d]) / 2; b = min(bev, H.min() * .6) if s.lod < 1 + (bev >= .1) else 0
        with s.at(x, y, z, ry, 1, rx, rz):
            if seg and s.lod < 2:   # mặt lớn chia lưới để bóng khe mịn
                n = [max(1, min(24, round(2 * q / seg))) for q in H]
            else: n = (1, 1, 1)
            if b == 0 or seg and max(n) > 1:
                for ax in range(3):
                    u, v = (ax + 1) % 3, (ax + 2) % 3
                    for g in (-1, 1):
                        q = [np.zeros(3) for _ in range(4)]
                        for k, (p, t) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))): q[k][ax] = g * H[ax]; q[k][u] = p * H[u]; q[k][v] = t * H[v]
                        s.quad(*q, color, mat, n[u], n[v]) if g > 0 else s.quad(q[1], q[0], q[3], q[2], color, mat, n[u], n[v])
                return
            P, N, F = [], [], []; K = {}
            for ax in range(3):
                for g in (-1, 1):
                    for sx in (-1, 1):
                        for sy in (-1, 1):
                            u, v = (ax + 1) % 3, (ax + 2) % 3; p = np.zeros(3); p[ax] = g * H[ax]; p[u] = sx * (H[u] - b); p[v] = sy * (H[v] - b); n = np.zeros(3); n[ax] = g; sg = [0] * 3; sg[ax], sg[u], sg[v] = g, sx, sy; K[(ax, *sg)] = len(P); P.append(p); N.append(n)
            for ax in range(3):
                u, v = (ax + 1) % 3, (ax + 2) % 3
                def k(a, g, p, q): t = [0] * 3; t[ax], t[u], t[v] = g, p, q; return K[(a, *t)]
                for g in (-1, 1): a = [k(ax, g, -1, -1), k(ax, g, 1, -1), k(ax, g, 1, 1), k(ax, g, -1, 1)]; F += [(a[0], a[1], a[2]), (a[0], a[2], a[3])]
                for p in (-1, 1):
                    for q in (-1, 1): a = [k(u, -1, p, q), k(u, 1, p, q), k(v, 1, p, q), k(v, -1, p, q)]; F += [(a[0], a[1], a[2]), (a[0], a[2], a[3])]
            for x_ in (-1, 1):
                for y_ in (-1, 1):
                    for z_ in (-1, 1): F.append(tuple(K[(a, x_, y_, z_)] for a in range(3)))
            s.push(P, F, N, color, mat)
    def lathe(s, pts, color='white', mat='paint', n=24, x=0, y=0, z=0, a0=0, a1=2*math.pi, small=0, hard=.6):
        """tiện tròn quanh trục đứng: pts = [(bán kính, cao)…] từ dưới lên hoặc theo biên ngoài; gãy góc hơn `hard` rad thì cạnh sắc"""
        if (small == 1 and s.lod > 0) or (small == 2 and s.lod > 1): return
        n = max(5, int(n * (1, .6, .4)[s.lod])); pts = np.array(pts, float); a = np.linspace(a0, a1, n + 1); d = pts[1:] - pts[:-1]; sn = nrm(np.c_[d[:, 1], -d[:, 0]])
        with s.at(x, y, z):
            for i in range(len(d)):   # mỗi đoạn riêng để giữ cạnh sắc, trộn pháp tuyến ở chỗ cong đều
                if np.linalg.norm(d[i]) < 1e-6: continue
                n0 = sn[i] + sn[i-1] if i and np.dot(sn[i], sn[i-1]) > math.cos(hard) else sn[i]; n1 = sn[i] + sn[i+1] if i + 1 < len(d) and np.dot(sn[i], sn[i+1]) > math.cos(hard) else sn[i]
                P, N = [], []
                for (r, h), m in ((pts[i], n0), (pts[i+1], n1)): P.append(np.c_[np.sin(a) * r, np.full(n + 1, h), np.cos(a) * r]); N.append(np.c_[np.sin(a) * m[0], np.full(n + 1, m[1]), np.cos(a) * m[0]])
                j = np.arange(n); s.push(np.concatenate(P), np.r_[np.c_[j, j + 1, j + n + 2], np.c_[j, j + n + 2, j + n + 1]], np.concatenate(N) + 1e-7, color, mat)
    def cyl(s, x, y, z, r, h, color='white', mat='paint', n=16, r1=None, bev=.03, small=0):   # y là đáy, r1 bán kính đỉnh
        r1 = r if r1 is None else r1; b = min(bev, r1 * .4, h * .3); s.lathe([(0, 0), (r, 0), (r1 + (r - r1) * b / h, h - b), (max(0, r1 - b), h), (0, h)] if s.lod < 1 else [(r, 0), (r1, h), (0, h)], color, mat, n, x, y, z, small=small)
    def ball(s, x, y, z, r, color='white', mat='paint', n=16, k=(1, 1, 1), small=0):
        t = np.linspace(-math.pi / 2, math.pi / 2, (7, 5, 4)[s.lod] + (n > 18) * 3)
        with s.at(x, y, z, 0, k): s.lathe([(math.cos(q) * r + 1e-6, math.sin(q) * r) for q in t], color, mat, n, small=small, hard=2)
    def tube(s, pts, r, color='white', mat='paint', n=8, small=0, closed=False):
        """ống theo đường gấp khúc pts; r số hoặc dãy"""
        if (small == 1 and s.lod > 0) or (small == 2 and s.lod > 1): return
        P = np.array(pts, float); m = len(P); n = max(3, int(n * (1, .7, .5)[s.lod])); r = np.broadcast_to(np.array(r, float), (m,)); d = nrm((np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)); ref = np.array([0, 1., 0]) if np.abs(d[:, 1]).mean() < .8 else np.array([1., 0, 0]); u = nrm(np.cross(d, ref)); w = np.cross(d, u); a = np.arange(n) / n * 2 * math.pi
        N = (u[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None]).reshape(-1, 3); V = np.repeat(P, n, 0) + N * np.repeat(r, n)[:, None]; F = []
        for i in range(m if closed else m - 1): j = np.arange(n); I, J = i * n, ((i + 1) % m) * n; F += [np.c_[I + j, J + j, J + (j + 1) % n], np.c_[I + j, J + (j + 1) % n, I + (j + 1) % n]]
        s.push(V, np.concatenate(F), N, color, mat)
        if not closed:
            for e, g in ((0, -1), (m - 1, 1)): s.push(np.r_[V[e*n:e*n+n], P[e:e+1]], [(j, (j + 1) % n, n) for j in range(n)], np.broadcast_to(d[e] * g, (n + 1, 3)), color, mat)
    def prism(s, poly, depth, color='white', mat='paint', x=0, y=0, z=0, small=0, holes=None, bev=0):
        """đa giác LỒI (hoặc hình sao nhìn từ trọng tâm) trong mặt xy, dày depth theo z (tâm tại z)"""
        if (small == 1 and s.lod > 0) or (small == 2 and s.lod > 1): return
        p = np.array(poly, float); n = len(p); c = p.mean(0); q = np.roll(p, -1, 0)
        if np.sum(p[:, 0] * q[:, 1] - q[:, 0] * p[:, 1]) < 0: p = p[::-1]; q = np.roll(p, -1, 0)
        i = c + (p - c) * (1 - bev / max(1e-6, np.linalg.norm(p - c, axis=1).mean())) if bev and s.lod < 1 else p
        with s.at(x, y, z):
            for g in (-1, 1): s.push(np.r_[np.c_[i, np.full(n, g * depth / 2)], [[*c, g * depth / 2]]], [(j, (j + 1) % n, n) for j in range(n)], np.broadcast_to([0, 0, g], (n + 1, 3)), color, mat)
            zb = depth / 2 - (bev if bev and s.lod < 1 else 0); e = q - p; m = nrm(np.c_[e[:, 1], -e[:, 0]]); mp = np.roll(m, 1, 0); mn = np.roll(m, -1, 0)
            A = np.where((m * mp).sum(1)[:, None] > .75, nrm(m + mp), m); C = np.where((m * mn).sum(1)[:, None] > .75, nrm(m + mn), m); j = np.arange(n); Z = np.zeros((n, 1))
            s.push(np.r_[np.c_[p, Z - zb], np.c_[q, Z - zb], np.c_[q, Z + zb], np.c_[p, Z + zb]], np.r_[np.c_[j, j + n, j + 2*n], np.c_[j, j + 2*n, j + 3*n]], np.r_[np.c_[A, Z], np.c_[C, Z], np.c_[C, Z], np.c_[A, Z]], color, mat)
            if bev and s.lod < 1:
                k = np.roll(i, -1, 0)
                for g in (-1, 1): s.push(np.r_[np.c_[p, Z + g*zb], np.c_[q, Z + g*zb], np.c_[k, Z + g*depth/2], np.c_[i, Z + g*depth/2]], np.r_[np.c_[j, j + n, j + 2*n], np.c_[j, j + 2*n, j + 3*n]], np.r_[np.c_[A, Z], np.c_[C, Z], np.c_[C, Z + g], np.c_[A, Z + g]] , color, mat)
    # ---------- khối kiến trúc ----------
    def wall(s, w, h, t=.3, holes=(), color='white', mat='plaster', color2=None, seg=1.3, ends=True, mat2=None):
        """tường rộng w (x 0→w), cao h (y 0→h), dày t (tâm z=0), khoét lỗ thật holes=[(x0,y0,x1,y1)]; color2: màu mặt trong (z âm)"""
        xs = sorted({0, w, *[q for o in holes for q in (o[0], o[2])]}); ys = sorted({0, h, *[q for o in holes for q in (o[1], o[3])]})
        if s.lod < 2:
            fine = lambda a: sorted({round(x, 4) for p, q in zip(a, a[1:]) for x in np.linspace(p, q, max(1, math.ceil((q - p) / (seg * (1 + s.lod)))) + 1)}); xs, ys = fine(xs), fine(ys)
        X, Y = np.meshgrid(xs, ys); nx = len(xs); cx = lambda a: (np.array(a[1:]) + np.array(a[:-1])) / 2; F = []
        for j, yc in enumerate(cx(ys)):
            for i, xc in enumerate(cx(xs)):
                if any(o[0] < xc < o[2] and o[1] < yc < o[3] for o in holes): continue
                a = j * nx + i; F += [(a, a + 1, a + nx + 1), (a, a + nx + 1, a + nx)]
        F = np.array(F); us = np.unique(F); mp = np.zeros(X.size, int); mp[us] = range(len(us)); F = mp[F]; Q = np.c_[X.ravel(), Y.ravel()][us]
        for g, c, m in ((1, color, mat), (-1, color2 or color, mat2 or ('plaster' if color2 else mat))): s.push(np.c_[Q, np.full(len(Q), g * t / 2)], F, np.broadcast_to([0, 0, g], (len(Q), 3)), c, m)
        z = t / 2
        for x0, y0, x1, y1 in holes:
            if y0 > 0: s.quad((x0, y0, -z), (x0, y0, z), (x1, y0, z), (x1, y0, -z), color, mat)
            if y1 < h: s.quad((x0, y1, z), (x0, y1, -z), (x1, y1, -z), (x1, y1, z), color, mat)
            s.quad((x0, y0, z), (x0, y0, -z), (x0, y1, -z), (x0, y1, z), color, mat); s.quad((x1, y0, -z), (x1, y0, z), (x1, y1, z), (x1, y1, -z), color, mat)
        s.quad((0, h, z), (w, h, z), (w, h, -z), (0, h, -z), color, mat)
        if ends: s.quad((0, 0, -z), (0, 0, z), (0, h, z), (0, h, -z), color, mat); s.quad((w, 0, z), (w, 0, -z), (w, h, -z), (w, h, z), color, mat)
    def window(s, x, y, w, h, frame='white', glass='glass2', nx=2, ny=1, t=.3, sill='white', curtain=None, awning=None):
        """cửa sổ lắp vào lỗ (x,y là góc dưới trái, trong mặt tường z=0 dày t): khung sâu, nan, bậu cửa, rèm trong, mái hắt"""
        s.quad((x, y, 0), (x + w, y, 0), (x + w, y + h, 0), (x, y + h, 0), glass, 'glass', 1, 2)
        s.quad((x + w, y, -.02), (x, y, -.02), (x, y + h, -.02), (x + w, y + h, -.02), glass, 'glass', 1, 2)
        f = .09
        for a, b, c, d in ((x + w/2, y + f/2, w, f), (x + w/2, y + h - f/2, w, f), (x + f/2, y + h/2, f, h), (x + w - f/2, y + h/2, f, h)): s.box(a, b, .01, c, d, .14, frame, bev=.02, small=2)
        for i in range(1, nx): s.box(x + w * i / nx, y + h / 2, .01, .07, h, .1, frame, bev=.015, small=2 if nx < 3 else 1)
        for i in range(1, ny): s.box(x + w / 2, y + h * i / ny, .01, w, .06, .1, frame, bev=.015, small=1)
        if sill: s.box(x + w / 2, y - .06, t / 2 + .06, w + .3, .12, .28, sill, 'stone', bev=.03, small=2)
        if curtain:
            for g in (0, 1): s.box(x + (.12 * w if g == 0 else .88 * w), y + h / 2 + .02, -t / 2 - .06, w * .2, h + .15, .07, curtain, 'fabric', bev=.03, small=1)
        if awning: s.box(x + w / 2, y + h + .12, t / 2 + .28, w + .4, .1, .7, awning, bev=.03, rx=.12, small=2)
    def door(s, x, w=1.2, h=2.3, color='wood', frame='white', z=0, y=0, glass=None, open=0):   # cánh cửa có pa-nô, tay nắm; x là mép trái
        with s.at(x, y, z):
            s.box(w / 2, h + .06, 0, w + .24, .12, .22, frame, bev=.03, small=2)
            for a in (-.06, w + .06): s.box(a, h / 2, 0, .12, h, .22, frame, bev=.03, small=2)
            with s.at(0, 0, 0, open):
                s.box(w / 2, h / 2, 0, w, h, .07, color, 'wood', bev=.02)
                if glass: s.box(w / 2, h * .68, 0, w * .62, h * .42, .085, glass, 'glass', bev=.01, small=2)
                for yy, hh in (((h * .24, h * .3),) if glass else ((h * .24, h * .3), (h * .68, h * .42))): s.box(w / 2, yy, 0, w * .66, hh, .1, color, 'wood', bev=.03, small=1)
                s.ball(w - .14, h * .45, .08, .05, 'gold', 'metal', 8, small=1); s.ball(w - .14, h * .45, -.08, .05, 'gold', 'metal', 8, small=1)
    def column(s, x, z, h, r=.24, color='white', base='stone', y=0, square=False, cap='white'):
        if square: s.box(x, y + h / 2, z, r * 2, h, r * 2, color, 'plaster', bev=.05); s.box(x, y + .22, z, r * 2 + .16, .44, r * 2 + .16, base, 'stone', bev=.05, small=2); s.box(x, y + h - .14, z, r * 2 + .16, .16, r * 2 + .16, cap, bev=.04, small=2)
        else: s.lathe([(0, 0), (r * 1.5, 0), (r * 1.5, .18), (r * 1.12, .3), (r, .5), (r * .92, h - .4), (r * 1.1, h - .28), (r * 1.45, h - .1), (r * 1.45, h)], color, 'plaster', 14, x, y, z)
    def railing(s, x0, x1, z, y=0, h=.95, color='white', top='wood', step=.32, axis='x'):   # lan can song sắt
        L = x1 - x0; put = (lambda u, yy, w, hh, d, c, m, sm: s.box(u, yy, z, w, hh, d, c, m, bev=.02, small=sm)) if axis == 'x' else (lambda u, yy, w, hh, d, c, m, sm: s.box(z, yy, u, d, hh, w, c, m, bev=.02, small=sm))
        put((x0 + x1) / 2, y + h, L, .09, .16, top, 'wood', 0); put((x0 + x1) / 2, y + .12, L, .06, .07, color, 'metal', 2)
        n = max(1, round(L / step))
        for i in range(n + 1): put(x0 + L * i / n, y + h / 2, .045, h, .045, color, 'metal', 1)
        if s.lod == 1: put((x0 + x1) / 2, y + h * .55, L, .05, .05, color, 'metal', 0)
    def gable(s, w, d, h, over=.7, color='terracotta', mat='tile', y=0, end='cream', thick=.22, ridge=None, curl=0.):
        """mái dốc hai bên, nóc dọc trục x, phủ nhà w×d, cao h; over là phần vươn; end: màu tường đầu hồi (None: để hở)"""
        W, D = w / 2 + over, d / 2 + over; k = h / (d / 2); e = -over * k; n = [6, 3, 1][s.lod]; t = np.linspace(0, 1, n + 1); Y = lambda q: y + e + (h - e) * q - curl * math.sin(math.pi * q)
        for g in (-1, 1):
            for a, b in zip(t, t[1:]):
                p = [(-W, Y(a), g * D * (1 - a)), (W, Y(a), g * D * (1 - a)), (W, Y(b), g * D * (1 - b)), (-W, Y(b), g * D * (1 - b))]
                q = p if g > 0 else [p[1], p[0], p[3], p[2]]; s.quad(*q, color, mat, max(1, round(w / 3)) if s.lod == 0 else 1, 1); dn = [(u, v - thick, r) for u, v, r in q]; s.quad(dn[1], dn[0], dn[3], dn[2], 'cream', 'wood', 1, 1)
            s.box(0, Y(0) - thick / 2, g * D, 2 * W + .1, thick + .12, .16, 'white', bev=.03, small=0)
        for g in (-1, 1):   # diềm đầu hồi
            for a, b in zip(t, t[1:]):
                for f in (-1, 1): p0, p1 = (g * W, Y(a) - thick / 2, f * D * (1 - a)), (g * W, Y(b) - thick / 2, f * D * (1 - b)); L = math.hypot(p1[1] - p0[1], p1[2] - p0[2]); s.box(g * W, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2, .16, thick + .14, L + .06, 'white', bev=.03, rx=f * math.atan2(p1[1] - p0[1], D * (b - a)))
            if end: s.prism([(-d / 2, y - .05), (d / 2, y - .05), (0, y + h - .12)], .2, end, 'plaster') if False else s._tri(g * (w / 2 - .1), d, h, y, end)
        s.tube([(-W, y + h + .02, 0), (W, y + h + .02, 0)], .17, ridge or color, mat, 8)
        for g in (-1, 1): s.ball(g * W, y + h + .1, 0, .24, 'gold', 'metal', 10, small=1)
    def _tri(s, x, d, h, y, color):
        with s.at(x, 0, 0, math.pi / 2): s.prism([(-d / 2, y - .05), (d / 2, y - .05), (0, y + h - .1)], .2, color, 'plaster')
    def hip(s, w, d, h, over=.7, color='terracotta', mat='tile', y=0, thick=.22, flat=0.):
        """mái bốn dốc phủ nhà w×d; nóc dài w-d (hoặc chóp nếu vuông); flat: bớt nóc"""
        W, D = w / 2 + over, d / 2 + over; r = max(0, W - D) + flat; k = h / D * over; y0, y1 = y - k * .6, y + h; nu = max(1, round(w / 3)) if s.lod == 0 else 1; nv = [3, 2, 1][s.lod]
        for dy, c, m, f in ((0, color, mat, 1), (-thick, 'cream', 'wood', -1)):
            for g in (-1, 1):
                a, b, e, q = (-W * g, y0 + dy, D * g), (W * g, y0 + dy, D * g), (r * g, y1 + dy, 0), (-r * g, y1 + dy, 0); s.quad(*((a, b, e, q) if f > 0 else (b, a, q, e)), c, m, nu, nv)
                a, b, e = (W * g, y0 + dy, D * g), (W * g, y0 + dy, -D * g), (r * g, y1 + dy, 0); s.quad(*((a, b, e, e) if f > 0 else (b, a, e, e)), c, m, max(1, nu // 2), nv)
        for g in (-1, 1): s.box(0, y0 - thick / 2, g * D, 2 * W + .14, thick + .1, .16, 'white', bev=.03); s.box(g * W, y0 - thick / 2, 0, .16, thick + .1, 2 * D, 'white', bev=.03)
        for i in (-1, 1):
            for j in (-1, 1): s.tube([(i * W, y0 + .03, j * D), (i * r, y1 + .03, 0)], .13, color, mat, 6, small=2)
        if r > .1: s.tube([(-r, y1 + .03, 0), (r, y1 + .03, 0)], .15, color, mat, 8, small=2)
        else: s.lathe([(0, 0), (.3, 0), (.12, .3), (.24, .55), (0, .95)], 'gold', 'metal', 10, 0, y1, 0, small=2)
    def dome(s, r, h, color='blue', mat='paint', y=0, n=32, x=0, z=0, rings=8, start=0.): s.lathe([(math.cos(q) * r, math.sin(q) * h) for q in np.linspace(start, math.pi / 2, [rings, rings // 2 + 1, 4][s.lod] + 1)][:-1] + [(1e-4, h)], color, mat, n, x, y, z, hard=1.2)
    def stairs(s, x, z, w, n, rise=.15, run=.32, color='stone', y=0):   # bậc tam cấp đi lên theo -z, mép ngoài cùng tại z
        for i in range(n): d = (n - i) * run; s.box(x, y + rise * (i + .5), z - i * run - d / 2, w, rise, d, color, 'stone', bev=.03)
    def lamp(s, x, y, z, side=1):   # đèn tường kiểu lồng đèn
        s.box(x, y, z + .1 * side, .08, .08, .24, 'dark', 'metal', bev=.02, small=1); s.box(x, y - .06, z + .24 * side, .2, .3, .2, 'lamp', 'glow', bev=.05, small=1); s.box(x, y + .12, z + .24 * side, .28, .06, .28, 'dark', 'metal', bev=.02, small=1)
    def planter(s, x, z, w=1.6, d=.5, h=.45, y=0, color='white', fl=('coral', 'yellow'), bush=True):
        s.box(x, y + h / 2, z, w, h, d, color, 'stone', bev=.05); s.box(x, y + h, z, w - .1, .06, d - .1, 'soil', bev=0, small=1)
        if bush:
            n = max(1, round(w / .42)); q = s.seed
            for i in range(n):
                bx = x - w / 2 + w * (i + .5) / n; s.ball(bx, y + h + .14, z, .27, 'leaf' if i % 2 else 'leaf2', 'leaf', 8, (1, .85, .9), small=0 if s.lod < 1 or i % 2 == 0 else 1)
                for j in range(3): s.ball(bx + q.uniform(-.17, .17), y + h + .3 + q.uniform(0, .08), z + q.uniform(-.15, .18), .065, fl[(i + j) % len(fl)], 'paint', 6, small=1)
    def awning(s, x, y, z, w, d, colors=('red', 'white'), drop=.45, n=None):   # mái bạt sọc có diềm sóng, treo tại mặt tường z, vươn ra trước
        n = n or max(4, round(w / .45)); n = n if s.lod < 2 else max(2, n // 2)
        for i in range(n):
            a, b = x - w / 2 + w * i / n, x - w / 2 + w * (i + 1) / n; c = colors[i % len(colors)]; s.quad((a, y - drop, z + d), (b, y - drop, z + d), (b, y, z), (a, y, z), c, 'fabric'); s.quad((b, y - drop - .03, z + d), (a, y - drop - .03, z + d), (a, y - .03, z), (b, y - .03, z), c, 'fabric')
            if s.lod < 2: m = (a + b) / 2; r = (b - a) / 2; s.prism([(a, y - drop + .02), (b, y - drop + .02)] + [(m + math.cos(t) * r, y - drop - .1 - math.sin(t) * r * .7) for t in np.linspace(0, math.pi, 5)], .03, c, 'fabric', 0, 0, z + d)
    def aircon(s, x, y, z): s.box(x, y, z + .2, .9, .62, .38, 'white2', bev=.05, small=1); s.cyl(0, 0, 0, .001, .001, small=1); s.box(x - .1, y, z + .4, .5, .5, .02, 'steel', 'metal', bev=.01, small=1); s.box(x, y - .36, z + .2, .8, .05, .3, 'steel', 'metal', bev=.01, small=1)
    def pipe(s, x, z, h): s.tube([(x, 0, z), (x, h, z)], .06, 'white2', 'metal', 6, small=1)
    def books(s, x, y, z, w, h=.32, d=.22, step=.075):   # một hàng sách đủ màu, quay gáy ra +z
        C = ('red', 'blue', 'yellow', 'green', 'purple', 'orange', 'teal', 'pink', 'cream', 'navy'); q = s.seed; u = 0
        if s.lod: s.box(x + w / 2, y + h * .45, z, w * .92, h * .85, d, C[int(q.randint(10))], bev=0, small=2); return
        while u < w - step: t = step * q.uniform(.7, 1.5); hh = h * q.uniform(.72, 1); s.box(x + u + t / 2, y + hh / 2, z, t * .92, hh, d * q.uniform(.8, 1), C[int(q.randint(10))], bev=0, rz=-.18 if q.rand() < .07 else 0); u += t
    def bookcase(s, x, z, w=2.2, h=2.2, d=.4, y=0, rows=4, ry=0, color='lightwood'):   # tủ sách: lưng tại z, quay ra +z
        with s.at(x, y, z, ry):
            for g in (-1, 1): s.box(g * (w / 2 - .03), h / 2, d / 2, .06, h, d, color, 'wood', bev=.02)
            s.box(0, h / 2, .03, w, h, .05, 'wood', 'wood', bev=0); s.box(0, h + .03, d / 2, w + .1, .08, d + .08, color, 'wood', bev=.02)
            for i in range(rows): yy = .08 + i * (h - .1) / rows; s.box(0, yy, d / 2, w - .08, .05, d - .02, color, 'wood', bev=0, small=2); s.books(-w / 2 + .1, yy + .03, d * .55, w - .25, min(.36, h / rows - .12))
    def mesh(s):   # gộp: đỉnh, mặt, pháp tuyến, màu, chất liệu
        o = 0; F = []
        for p in s.out: F.append(p[1] + o); o += len(p[0])
        return (np.concatenate([p[0] for p in s.out]), np.concatenate(F), np.concatenate([p[2] for p in s.out]), np.concatenate([p[3] for p in s.out]), np.concatenate([p[4] for p in s.out]))
