# python3 build.py → src/ic3/world/models/sea/sea.glb: mây, sinh vật biển, san hô, đồ bãi biển. Trục: x phải, y lên, z tới trước. Màu tuyến tính ở đỉnh.
import bpy, os, sys, math, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '../../src/ic3/world/models/sea'); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
lin = lambda h: np.array([((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]])
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def rot(rx=0, ry=0, rz=0):
    c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]]); return Y @ X @ Z
class G:
    def __init__(s): s.P, s.F, s.C, s.n = [], [], [], 0
    def add(s, P, F, C, at=(0, 0, 0), r=(0, 0, 0), k=1):
        P = np.asarray(P, float); C = np.broadcast_to(lin(C) if isinstance(C, str) else C, P.shape).copy()
        s.P.append(P * k @ rot(*r).T + np.array(at)); s.C.append(C); s.F.append(np.asarray(F, int) + s.n); s.n += len(P); return s
    # thân trơn: các vành [z, y, rộng, cao trên, cao dưới]; màu là hàm (góc, z, P)
    def loft(s, R, C, seg=10, sub=3, **k):
        R = np.array(R, float); t = np.linspace(0, len(R) - 1, (len(R) - 1) * sub + 1); i = np.clip(t.astype(int), 0, len(R) - 2); f = (t - i)[:, None]
        p = lambda j: R[np.clip(j, 0, len(R) - 1)]; a, b, c, d = p(i - 1), p(i), p(i + 1), p(i + 2)
        Q = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3); Q[:, 2:] = np.maximum(Q[:, 2:], .001); n = len(Q)
        A = np.arange(seg) / seg * 2 * np.pi; ca, sa = np.cos(A), np.sin(A); up = sa > 0
        P = np.stack([Q[:, 2:3] * ca, Q[:, 1:2] + np.where(up, Q[:, 3:4], Q[:, 4:5]) * sa, np.repeat(Q[:, :1], seg, 1)], -1).reshape(-1, 3)
        F = [(u * seg + j, u * seg + (j + 1) % seg, (u + 1) * seg + (j + 1) % seg) for u in range(n - 1) for j in range(seg)] + [(u * seg + j, (u + 1) * seg + (j + 1) % seg, (u + 1) * seg + j) for u in range(n - 1) for j in range(seg)]
        return s.add(P, F, C(np.tile(sa, n), P[:, 2], P) if callable(C) else C, **k)
    # vây: đường bao phẳng (x, z) có bề dày, mép mỏng
    def fin(s, O, C, th=.05, **k):
        O = np.array(O, float); m = len(O); c = O.mean(0); P = [[*x, 0] for x in O]; P = np.array([[x, 0, z] for x, z in O] + [[c[0] * .5 + x * .5, th * e, c[1] * .5 + z * .5] for e in (1, -1) for x, z in O] + [[c[0], th * e, c[1]] for e in (1, -1)])
        F = []
        for j in range(m):
            q = (j + 1) % m
            for e, o in ((0, m), (1, 2 * m)): T = [(j, q, o + q), (j, o + q, o + j), (o + j, o + q, 3 * m + e)]; F += T if e == 0 else [t[::-1] for t in T]
        return s.add(P, F, C, **k)
    def ball(s, C, r=1, n=8, m=5, sc=(1, 1, 1), **k):
        th = np.linspace(0, np.pi, m + 1); ph = np.arange(n) / n * 2 * np.pi; P = np.array([[np.sin(t) * np.cos(p) * sc[0], np.cos(t) * sc[1], np.sin(t) * np.sin(p) * sc[2]] for t in th for p in ph]) * r
        F = [x for i in range(m) for j in range(n) for x in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))]; return s.add(P, F, C, **k)
    def tube(s, pts, rad, C, n=6, cap=True):
        p = np.array(pts, float); rad = np.broadcast_to(rad, len(p)); P = []
        for i in range(len(p)):
            d = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]; t = d / np.linalg.norm(d) if np.linalg.norm(d) > 1e-6 else t; u = np.cross(t, [0, 0, 1] if abs(t[2]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(t, u); P += [p[i] + rad[i] * (np.cos(a) * u + np.sin(a) * v) for a in np.arange(n) / n * 2 * np.pi]
        F = [x for i in range(len(p) - 1) for j in range(n) for x in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))]
        if cap: P.append(p[-1]); P.append(p[0]); e = (len(p) - 1) * n; F += [(e + j, e + (j + 1) % n, len(P) - 2) for j in range(n)] + [((j + 1) % n, j, len(P) - 1) for j in range(n)]
        return s.add(P, F, C if not callable(C) else C(np.array(P)))
    def box(s, C, w, h, d, **k):
        P = np.array([[x * w / 2, y * h / 2, z * d / 2] for f in range(3) for e in (-1, 1) for a in (-1, 1) for b in (-1, 1) for x, y, z in [{0: (e, a, b), 1: (a, e, b), 2: (a, b, e)}[f]]]); F = []
        for q in range(6): o = q * 4; F += [(o, o + 1, o + 3), (o, o + 3, o + 2)]
        return s.add(P, F, C, **k)
rng = np.random.default_rng(7); M = {}
S8 = lambda a, w: a > w
# ---- cá heo, cá voi, cá, rùa, chim, cua ----
def dolphin():
    g = G(); B, Y = lin('#5f8fb4'), lin('#eef4f2'); D = lin('#3f6a92')
    col = lambda sa, z, P: mix(mix(Y, B, ss(-.55, -.1, sa)), D, ss(.35, .85, sa) * .8)
    g.loft([[1.55, -.1, .03, .03, .03], [1.42, -.09, .1, .07, .06], [1.18, -.06, .15, .1, .1], [1.02, 0, .27, .25, .19], [.7, .02, .4, .36, .34], [.2, .03, .47, .42, .42], [-.35, .03, .38, .36, .34], [-.9, .04, .2, .22, .2], [-1.35, .05, .09, .12, .11], [-1.6, .05, .03, .04, .04]], col, 14, 2)
    g.fin([(0, .28), (.16, .1), (.42, -.34), (.38, -.4), (0, -.3)], D, .06, at=(0, .36, -.12), r=(0, 0, math.pi / 2))
    for s in (-1, 1): g.fin([(0, .2), (s * .3, .02), (s * .62, -.38), (s * .5, -.4), (0, -.14)], D, .05, at=(s * .33, -.2, .45), r=(0, 0, -s * .5)); g.fin([(0, .22), (s * .3, .02), (s * .6, -.3), (s * .3, -.24), (0, -.12)], D, .05, at=(0, .05, -1.5)); g.ball('#16202c', .045, 6, 4, at=(s * .32, .02, .93)); g.ball('#ffffff', .016, 4, 3, at=(s * .355, .04, .95))
    return g
def whale():
    g = G(); B, Y, D = lin('#3f6f9a'), lin('#e6eef0'), lin('#2c5279')
    def col(sa, z, P): c = mix(mix(Y, B, ss(-.5, -.25, sa)), D, ss(.3, .9, sa)); st = (np.sin(np.arctan2(sa, .4) * 30) > .2) & (sa < -.45) & (z > .3); c[st] *= .86; return c
    g.loft([[4.9, -.25, .2, .2, .2], [4.6, -.2, .95, .55, .6], [3.8, -.1, 1.45, .95, 1.1], [2.4, 0, 1.75, 1.25, 1.45], [.6, .05, 1.7, 1.3, 1.4], [-1.4, .1, 1.2, 1.05, 1.0], [-3.2, .15, .62, .65, .58], [-4.7, .2, .25, .32, .28], [-5.3, .2, .08, .1, .1]], col, 20, 2)
    g.fin([(0, .5), (.2, .2), (.5, -.5), (0, -.6)], D, .1, at=(0, 1.05, -2.0), r=(0, 0, math.pi / 2))
    for s in (-1, 1): g.fin([(0, .6), (s * 1.3, .1), (s * 2.6, -1.0), (s * 2.2, -1.2), (s * .9, -.6), (0, -.4)], D, .12, at=(s * 1.45, -.75, 2.0), r=(0, 0, -s * .35)); g.fin([(0, .7), (s * 1.0, .3), (s * 2.3, -.7), (s * 1.2, -.7), (0, -.35)], D, .12, at=(0, .2, -5.1)); g.ball('#10202c', .11, 6, 4, at=(s * 1.42, -.28, 3.55)); g.ball('#ffffff', .04, 4, 3, at=(s * 1.52, -.24, 3.6))
    return g
def fish(a, b, c, tall=1, stripes=0):
    A, Bc, Cc = lin(a), lin(b), lin(c); g = G()
    def col(sa, z, P):
        q = mix(Bc, A, ss(-.6, .1, sa)); 
        if stripes: q[np.sin(z * stripes) > .35] = Cc
        return q
    g.loft([[.5, 0, .02, .02, .02], [.42, 0, .07, .09 * tall, .08 * tall], [.2, 0, .12, .2 * tall, .19 * tall], [-.08, 0, .1, .19 * tall, .18 * tall], [-.32, 0, .04, .07 * tall, .07 * tall], [-.42, 0, .015, .05, .05]], col, 8, 2)
    g.fin([(0, .06), (.2 * tall, -.22), (.05, -.16), (0, -.17), (-.05, -.16), (-.2 * tall, -.22)], Cc, .012, at=(0, 0, -.42), r=(0, 0, math.pi / 2)); g.fin([(0, .22), (.13 * tall, 0), (.1, -.2), (0, -.24)], Cc, .012, at=(0, .15 * tall, .02), r=(0, 0, math.pi / 2)); g.fin([(0, .1), (-.1 * tall, -.06), (0, -.16)], Cc, .012, at=(0, -.14 * tall, -.05), r=(0, 0, math.pi / 2))
    for s in (-1, 1): g.ball('#ffffff', .042, 6, 4, at=(s * .075, .04 * tall, .34)); g.ball('#111820', .026, 5, 3, at=(s * .105, .04 * tall, .35)); g.fin([(0, .05), (s * .14, -.08), (0, -.08)], Cc, .01, at=(s * .1, -.04, .12), r=(0, 0, -s * .5))
    return g
def turtle():
    g = G(); s1, s2, sk = lin('#5e8a45'), lin('#8a6b3a'), lin('#9cc27a')
    def shell(sa, z, P): d = np.abs(np.sin(P[:, 0] * 7)) * np.abs(np.sin(P[:, 2] * 6 + .8)); return np.where((sa < -.1)[:, None], lin('#ead9a0'), mix(lin('#3f5f33'), mix(s1, s2, ss(-.3, .4, np.sin(P[:, 0] * 3 + P[:, 2] * 2))), ss(.08, .3, d)))
    g.loft([[.72, 0, .05, .03, .03], [.6, .02, .32, .14, .08], [.25, .04, .52, .29, .12], [-.2, .04, .5, .29, .12], [-.58, .02, .26, .13, .07], [-.75, 0, .05, .03, .03]], shell, 16, 3)
    g.loft([[1.15, .06, .03, .03, .03], [1.08, .06, .11, .1, .08], [.92, .06, .13, .12, .1], [.72, .03, .09, .08, .08], [.55, 0, .08, .07, .07]], sk, 8, 2)
    for s in (-1, 1): g.fin([(0, .16), (s * .35, .12), (s * .85, -.22), (s * .8, -.32), (s * .35, -.14), (0, -.08)], sk * .85, .035, at=(s * .38, -.02, .42)); g.fin([(0, .1), (s * .28, -.05), (s * .36, -.24), (0, -.1)], sk * .85, .03, at=(s * .28, -.02, -.52)); g.ball('#10181c', .025, 5, 3, at=(s * .11, .1, 1.02))
    return g
def gull():
    g = G(); W, Gy, K = lin('#fbfbf7'), lin('#a9b8c4'), lin('#39424c')
    g.loft([[.34, .03, .02, .02, .02], [.27, .04, .06, .06, .05], [.18, .03, .06, .06, .06], [.02, 0, .1, .09, .09], [-.18, 0, .07, .06, .06], [-.34, .01, .02, .02, .02]], W, 8, 2); g.loft([[.46, .015, .005, .005, .005], [.4, .025, .015, .015, .015], [.32, .03, .025, .02, .02]], '#f5a623', 5, 1); g.fin([(-.09, -.12), (.09, -.12), (.03, .08), (-.03, .08)], W, .01, at=(0, .01, -.32))
    for s in (-1, 1): g.fin([(0, .1), (s * .35, .13), (s * .8, -.02), (s * .72, -.07), (s * .35, -.05), (0, -.09)], Gy, .014, at=(s * .06, .04, .02)); g.fin([(s * .0, .035), (s * .16, -.03), (s * .02, -.04)], K, .012, at=(s * .74, .04, 0)); g.ball('#15181c', .012, 4, 3, at=(s * .05, .06, .26))
    return g
def crab():
    g = G(); R, L = lin('#ef6a4a'), lin('#ffd2b0'); g.ball(R, .2, 12, 6, sc=(1.25, .55, .9), at=(0, .16, 0)); g.C[-1] = mix(L, R, ss(.08, .16, g.P[-1][:, 1]))
    for s in (-1, 1):
        for i in range(3): z = -.1 + i * .09; g.tube([(s * .18, .14, z), (s * .33, .2, z * 1.4), (s * .42, .0, z * 1.9)], [.025, .022, .008], R * .85, 5)
        g.tube([(s * .18, .15, .1), (s * .3, .18, .22), (s * .24, .22, .32)], [.03, .03, .03], R, 5); g.ball(R, .08, 7, 5, sc=(.9, .7, 1.2), at=(s * .22, .24, .37)); g.tube([(s * .07, .22, .13), (s * .08, .32, .16)], .014, R, 4); g.ball('#ffffff', .035, 6, 4, at=(s * .08, .34, .16)); g.ball('#111111', .02, 5, 3, at=(s * .085, .345, .188))
    return g
M.update(dolphin=dolphin(), whale=whale(), turtle=turtle(), gull=gull(), crab=crab(), fish0=fish('#ff8a3c', '#ffb35c', '#fff6ea', 1.05, 13), fish1=fish('#ffd84a', '#fff0a0', '#3f6fd0', 1.45, 9), fish2=fish('#3f8fe8', '#a6dcff', '#ffd14a', 1.15), fish3=fish('#ff7fae', '#ffd3e0', '#a45fd6', 1.0), fish4=fish('#8fb4c8', '#eef6f8', '#6f94aa', .72), koi=fish('#ff7a35', '#ffffff', '#fff3e6', .85, 6))
# ---- san hô, rong, đá, vỏ sò ----
def branch(c, n=5, seed=1):
    g = G(); r = np.random.default_rng(seed); c0, c1 = lin(c), lin('#fff1e0')
    def grow(p, d, L, w, k):
        q = p + d * L; g.tube([p, (p + q) / 2 + r.normal(0, .03, 3), q], [w, w * .85, w * .7], lambda P: mix(c0, c1, ss(.35, 1.1, P[:, 1]) * .7), 6)
        if k:
            for _ in range(2 + (k > 1)): e = d + r.normal(0, .55, 3); e[1] = abs(e[1]) + .35; e /= np.linalg.norm(e); grow(q, e, L * .72, w * .7, k - 1)
    for i in range(n): a = i / n * 6.28; d = np.array([np.cos(a) * .5, 1, np.sin(a) * .5]); grow(np.array([np.cos(a) * .1, -.1, np.sin(a) * .1]), d / np.linalg.norm(d), .34, .07, 1)
    return g
def lump(c, c2, amp, fr, sc=(1, .7, 1), n=16, m=9):
    g = G(); g.ball(c, 1, n, m, sc=sc); P = g.P[0]; a = np.arctan2(P[:, 2], P[:, 0]); q = np.sin(a * fr + np.sin(P[:, 1] * 6) * 1.5) * np.cos(P[:, 1] * fr); g.P[0] = P * (1 + amp * q)[:, None]; g.C[0] = mix(lin(c), lin(c2), ss(-.5, .8, q)); return g
def fan(c):
    g = G(); c0 = lin(c)
    for i in range(9): a = -1.05 + i * .2625; L = 1.05 - abs(a) * .25; g.tube([(0, 0, 0), (np.sin(a) * L * .55, np.cos(a) * L * .55, .03 * np.sin(i * 2)), (np.sin(a * 1.15) * L, np.cos(a * 1.15) * L, .06 * np.sin(i))], [.035, .028, .012], lambda P: mix(c0, lin('#ffe4f0'), ss(.4, 1.1, P[:, 1])), 4)
    for R in (.42, .66, .88): t = np.linspace(-1.0, 1.0, 9); g.tube([(np.sin(x) * R, np.cos(x) * R, .02) for x in t], .012, c0, 4)
    return g
def tubes(c, c2):
    g = G()
    for i in range(7): a = i * 2.4; r = .1 + .05 * i; h = .75 - .07 * i; x, z = np.cos(a) * r, np.sin(a) * r; g.tube([(x * .6, 0, z * .6), (x, h * .6, z), (x * 1.25, h, z * 1.25), (x * 1.2, h * .86, z * 1.2)], [.07, .085, .11, .06], lambda P: mix(lin(c), lin(c2), ss(.1, .75, P[:, 1])), 7)
    return g
def weed():
    g = G()
    for i in range(6):
        a = i * 1.05 + .3; x, z = np.cos(a) * .16, np.sin(a) * .16; h = 1.0 + .45 * np.sin(i * 2.1); w = .06; P, F = [], []; dx, dz = np.cos(a + 1.2), np.sin(a + 1.2)
        for k in range(6): t = k / 5; o = np.sin(t * 5 + i) * .1; u = w * (1 - t ** 3) + .004; P += [[x + dx * u + dz * o, t * h, z + dz * u - dx * o], [x - dx * u + dz * o, t * h, z - dz * u - dx * o]]
        for k in range(5): F += [(2 * k, 2 * k + 1, 2 * k + 3), (2 * k, 2 * k + 3, 2 * k + 2)]
        P = np.array(P); g.add(P, F, mix(lin('#2f7f58'), lin('#9fd86a'), P[:, 1] / 1.4))
    return g
def rock(seed, sc):
    r = np.random.default_rng(seed); g = G(); g.ball('#ffffff', 1, 14, 9, sc=sc); P = g.P[0]
    for _ in range(11): d = r.normal(0, 1, 3); d[1] = d[1] * .7 + .15; d /= np.linalg.norm(d); h = (P @ d); lim = np.percentile(h, 84); P -= np.maximum(h - lim, 0)[:, None] * d * .85
    y = (P[:, 1] / sc[1]); g.C[0] = mix(lin('#6f7f5e'), mix(lin('#8f867f'), lin('#d9cdbd'), ss(-.1, .8, y)), ss(-.35, -.1, y)); return g
def shell():
    g = G(); P, F, C = [[0, .02, -.16]], [], [lin('#ffe9dc')]; n = 15
    for k, (R, h) in enumerate(((.17, .085), (.32, .02))):
        for i in range(n): a = -1.15 + i * 2.3 / (n - 1); rr = R * (1 + (.05 if i % 2 else -.03) * (k + 1)); P.append([np.sin(a) * rr, h + (.012 if i % 2 else 0), -.16 + np.cos(a) * rr]); C.append(lin('#ff9d8a' if i % 2 else '#ffe1d0'))
    F += [(0, 1 + i, 2 + i) for i in range(n - 1)] + [x for i in range(n - 1) for x in ((1 + i, 1 + n + i, 2 + n + i), (1 + i, 2 + n + i, 2 + i))]; return g.add(P, F, np.array(C))
def conch():
    g = G(); g.loft([[.3, .1, .02, .02, .02], [.18, .11, .1, .1, .1], [.02, .12, .15, .14, .11], [-.1, .11, .09, .09, .09], [-.2, .1, .05, .05, .05], [-.3, .1, .01, .01, .01]], lambda sa, z, P: mix(lin('#fff0dc'), lin('#e79a6a'), .5 + .5 * np.sin(z * 45)), 9, 3); return g
def star(c):
    g = G(); P = [[0, .075, 0]]; n = 10
    for k in (.5, 1): 
        for i in range(n): a = i / n * 2 * np.pi; R = (.27 if i % 2 == 0 else .1) * k; P.append([np.cos(a) * R, .055 if k < 1 else .0, np.sin(a) * R])
    F = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [x for i in range(n) for x in ((1 + i, 1 + (i + 1) % n, 11 + (i + 1) % n), (1 + i, 11 + (i + 1) % n, 11 + i))]; P = np.array(P); return g.add(P, F, mix(lin(c), lin('#ffe0b0'), ss(.03, .075, P[:, 1])))
def drift():
    g = G(); c = lambda P: mix(lin('#8d7763'), lin('#d8c7ae'), ss(.0, .28, P[:, 1] + .05 * np.sin(P[:, 0] * 23))); g.tube([(-1.1, .1, 0), (-.5, .16, .1), (.1, .15, .02), (.75, .2, -.12), (1.15, .34, -.1)], [.1, .15, .15, .11, .04], c, 8); g.tube([(.1, .2, .02), (.35, .5, .16), (.42, .72, .3)], [.07, .045, .015], c, 6); g.tube([(-.4, .18, .08), (-.55, .4, -.14)], [.06, .015], c, 6); return g
# ---- đồ bãi biển ----
def umbrella(a, b):
    g = G(); g.tube([(0, 0, 0), (0, 2.75, 0)], .045, '#f3ead8', 8); n, m = 16, 5; P, C = [[0, 3.0, 0]], [lin(a)]; F = []
    for k in range(1, m + 1):
        for i in range(n * 2): t = k / m; A = i / (n * 2) * 2 * np.pi; r = 2.05 * np.sin(t * 1.35) / np.sin(1.35); dip = .07 * t * (np.cos(A * 8) - 1) ; P.append([np.cos(A) * r, 3.0 - .8 * t ** 2 + dip, np.sin(A) * r]); C.append(lin(a if (i // 2 // 2) % 2 == 0 else b))
    N = n * 2; F += [(0, 1 + (i + 1) % N, 1 + i) for i in range(N)] + [x for k in range(m - 1) for i in range(N) for o in [1 + k * N] for x in ((o + i, o + (i + 1) % N, o + N + (i + 1) % N), (o + i, o + N + (i + 1) % N, o + N + i))]
    g.add(P, F, np.array(C)); g.ball(b, .07, 6, 4, at=(0, 3.04, 0))
    for i in range(8): A = i / 8 * 2 * np.pi; g.tube([(0, 2.3, 0), (np.cos(A) * 1.2, 2.68, np.sin(A) * 1.2)], .014, '#f3ead8', 4, False)
    return g
def lounger(c):
    g = G(); w = '#e9d3ad'
    for s in (-1, 1): g.box(w, .07, .08, 1.9, at=(s * .42, .36, 0)); [g.box(w, .07, .36, .07, at=(s * .42, .18, z)) for z in (-.8, .8)]
    for i in range(6): g.box('#f7e8c8', .8, .035, .15, at=(0, .41, .85 - i * .2))
    g.box(c, .74, .09, 1.2, at=(0, .47, .32)); g.box(c, .74, .09, .85, at=(0, .69, -.62), r=(.62, 0, 0)); g.box('#ffffff', .5, .1, .24, at=(0, .94, -.86), r=(.62, 0, 0)); return g
def ringbuoy(at=(0, 1.5, .1), R=.36):
    g = G(); t = np.linspace(0, 2 * np.pi, 25); g.tube([(np.cos(x) * R + at[0], np.sin(x) * R + at[1], at[2]) for x in t], .095, '#ffffff', 8, False); P = g.P[-1]; a = np.arctan2(P[:, 1] - at[1], P[:, 0]); g.C[-1] = np.where((np.sin(a * 4 + .8) > .35)[:, None], lin('#f04e3e'), lin('#fdfaf2')); return g
def rescue():
    g = ringbuoy(); g.box('#c99a63', .12, 2.2, .12, at=(0, 1.1, 0)); g.box('#d9ad74', .95, .3, .07, at=(0, 2.1, .04)); g.box('#f04e3e', .8, .06, .08, at=(0, 2.1, .06)); return g
def signpost():
    g = G(); g.tube([(0, 0, 0), (.03, 2.4, 0)], [.09, .07], '#9b7350', 7)
    for i, (c, a, y) in enumerate((('#4cc0c4', .3, 2.05), ('#ffc655', -.45, 1.65), ('#ff8f7a', .1, 1.25))): g.box(c, 1.05, .28, .06, at=(np.cos(a) * .3 * (1 if i % 2 == 0 else -1), y, .08), r=(0, a, .04 * (i - 1))); g.box('#fff6e2', .6, .05, .065, at=(np.cos(a) * .3 * (1 if i % 2 == 0 else -1), y, .085), r=(0, a, .04 * (i - 1)))
    return g
def surf(a, b): g = G(); g.loft([[1.15, .06, .02, .02, .02], [.95, .03, .15, .03, .03], [.4, 0, .28, .035, .035], [-.4, 0, .28, .035, .035], [-.95, 0, .17, .03, .03], [-1.1, 0, .05, .02, .02]], lambda sa, z, P: np.where((np.abs(P[:, 0]) < .05)[:, None], lin('#ffffff'), np.where((np.abs(z) < .28)[:, None], lin(b), lin(a))), 12, 4); return g
def castle():
    g = G(); c = lambda P: mix(lin('#d8b97f'), lin('#f8e6b8'), ss(0, 1.5, P[:, 1])); g.tube([(0, 0, 0), (0, .55, 0), (0, .55, 0)], [1.45, 1.2, 1.2], c, 20)
    for x, z, h, r in ((0, 0, 1.7, .42), (.75, .5, 1.15, .27), (-.75, .5, 1.15, .27), (.7, -.6, 1.05, .25), (-.7, -.6, 1.05, .25)): g.tube([(x, .4, z), (x, h, z), (x, h, z), (x, h + r * 1.6, z)], [r, r * .88, r * 1.15, .01], c, 12)
    g.tube([(0, 2.3, 0), (0, 2.8, 0)], .02, '#fff6e2', 4); g.box('#ff6b6b', .32, .2, .02, at=(.17, 2.68, 0)); g.box('#8c6a43', .34, .42, .05, at=(0, .3, 1.27), r=(-.42, 0, 0)); return g
def bucket(): g = G(); g.tube([(0, 0, 0), (0, .3, 0), (0, .3, 0), (0, .08, 0)], [.13, .18, .16, .11], '#3fa9e8', 12); g.tube([(np.cos(t) * .18, .3 + np.sin(t) * .17, 0) for t in np.linspace(0, np.pi, 8)], .012, '#ffffff', 4, False); g.box('#ffd043', .05, .02, .34, at=(.32, .03, .05), r=(0, .5, 0)); g.box('#ffd043', .14, .02, .16, at=(.42, .03, .24), r=(0, .5, 0)); return g
def towel(a, b):
    g = G()
    for i in range(8): g.box(a if i % 2 else b, .95, .025, .24, at=(0, .02 + .006 * np.sin(i), -.84 + i * .24))
    return g
def lily(fl):
    g = G(); n = 18; P = [[0, .02, 0]] + [[np.cos(a) * .42, .03 + .015 * np.sin(a * 5), np.sin(a) * .42] for a in np.linspace(.18, 2 * np.pi - .18, n)]; P = np.array(P); g.add(P, [(0, i + 1, i) for i in range(1, n)], mix(lin('#4fa85a'), lin('#8fd36a'), ss(0, .42, np.hypot(P[:, 0], P[:, 2]))))
    if fl:
        for k, (m, t, L) in enumerate(((8, .45, .24), (6, .95, .19))):
            for i in range(m): a = i / m * 6.283 + k * .4; d = np.array([np.cos(a) * np.cos(t), np.sin(t), np.sin(a) * np.cos(t)]); s = np.array([-np.sin(a), 0, np.cos(a)]) * .055; o = np.array([.08, .05, .05]); g.add([o, o + d * L * .55 + s, o + d * L, o + d * L * .55 - s], [(0, 1, 2), (0, 2, 3)], np.array([lin('#ff9cc4'), lin('#ffd0e2'), lin('#fff4f8'), lin('#ffd0e2')]))
        g.ball('#ffd043', .045, 6, 4, at=(.08, .09, .05))
    return g
M.update(coral0=branch('#ff7a6a', 5, 3), coral1=branch('#c987f0', 5, 9), coral2=lump('#ffb347', '#ffe1a0', .07, 7), coral3=fan('#f25f95'), coral4=tubes('#4a8fe0', '#a6f0e6'), coral5=lump('#6fcf9a', '#d6f7c0', .06, 9, (1, .55, 1)), weed=weed(), rock0=rock(3, (1.2, .85, 1)), rock1=rock(8, (.8, 1.15, .9)), rock2=rock(21, (1.5, .5, 1.1)), shell=shell(), conch=conch(), star0=star('#ff8a4a'), star1=star('#e86a8f'), drift=drift(), umb0=umbrella('#ff7a6b', '#fff6e8'), umb1=umbrella('#3fb4d8', '#fff6e8'), umb2=umbrella('#ffc845', '#fff6e8'), umb3=umbrella('#59c08a', '#fff6e8'), lounge0=lounger('#4cc0c4'), lounge1=lounger('#ff9d7a'), rescue=rescue(), sign=signpost(), surf0=surf('#ff8f5a', '#ffe08a'), surf1=surf('#4fb8e8', '#fff4d8'), castle=castle(), bucket=bucket(), towel0=towel('#5fc3d9', '#fff4e0'), towel1=towel('#ff9aa2', '#fff4e0'), lily0=lily(False), lily1=lily(True))
B3 = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); objs = []
for k, g in M.items():
    P, F, C = np.concatenate(g.P), np.concatenate(g.F), np.concatenate(g.C); me = bpy.data.meshes.new(k); me.from_pydata(B3(P).tolist(), [], F.tolist())
    me.shade_smooth(); a = me.color_attributes.new('COLOR_0', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.clip(C, 0, 1), np.ones(len(C))].astype(np.float32).ravel()); me.color_attributes.active_color = a; me.color_attributes.render_color_index = 0
    o = bpy.data.objects.new(k, me); sc.collection.objects.link(o); objs.append(o); print(k, len(F), end=' · ')
# ---- mây: khối bi hoà vào nhau, đáy phẳng; bản nhẹ cho máy yếu ----
def cloud(name, seed, L, H_, n, tris):
    r = np.random.default_rng(seed); mb = bpy.data.metaballs.new(name); mb.resolution = .16; mb.threshold = .28; o = bpy.data.objects.new('mb' + name, mb); sc.collection.objects.link(o)
    for i in range(n):
        u = (i + .5) / n * 2 - 1; u += r.normal(0, .08); top = (1 - abs(u) ** 1.7); 
        for j in range(1 + int(top * 3.2)): e = mb.elements.new(); rad = (.42 + .45 * top * r.uniform(.7, 1.1)) * (1 - .14 * j); e.co = (u * L, r.normal(0, .32), .3 + j * H_ * .33 * top + r.uniform(-.05, .1)); e.radius = rad * 1.5
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); z = v[:, 2]; v[:, 2] = np.where(z < .12, .12 + (z - .12) * .22, z); me.vertices.foreach_set('co', v.ravel())
    for suf, t in (('', tris), ('L', tris // 4)):
        m2 = me.copy(); q = bpy.data.objects.new(name + suf, m2); sc.collection.objects.link(q); m2.calc_loop_triangles(); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, t / max(1, len(m2.loop_triangles))); bpy.context.view_layer.update(); m3 = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); q.modifiers.clear(); q.data = m3; m3.shade_smooth(); w = np.empty(len(m3.vertices) * 3, np.float32); m3.vertices.foreach_get('co', w); w = w.reshape(-1, 3); h = ss(0, w[:, 2].max(), w[:, 2]); a = m3.color_attributes.new('COLOR_0', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[h, h, h, np.ones(len(h))].astype(np.float32).ravel()); m3.color_attributes.active_color = a; objs.append(q); print(name + suf, len(m3.polygons), end=' · ')
for i, a in enumerate(((3, 2.4, 1.7, 7, 1300), (5, 3.4, 1.3, 9, 1300), (11, 1.7, 1.9, 5, 1000), (14, 4.6, 1.0, 11, 1300), (23, 1.3, .9, 4, 600), (31, 3.0, 2.3, 8, 1500))): cloud(f'cloud{i}', *a)
for x in bpy.data.objects: x.select_set(x in objs)
bpy.context.view_layer.objects.active = objs[0]; p = OUT + '/sea.glb'
bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='NONE', export_texcoords=False, export_materials='NONE')
print('\nXONG', os.path.getsize(p) // 1024, 'KB')
