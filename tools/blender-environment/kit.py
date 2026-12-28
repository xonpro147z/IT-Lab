# Bộ dựng cây cho môi trường mới: thân ống cong, cụm lá có lá thật xếp lớp, tàu dừa có lá chét. Trục như trong game (x ngang, y lên, z trước), mét.
# Kết quả mỗi phần: đỉnh, mặt, pháp tuyến, màu (tuyến tính), gió 0..1. Mức 0 đầy đủ, 1 ít lá hơn, 2 chỉ còn khối.
import numpy as np, math
def lin(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
# bảng màu lá: tối, giữa, sáng, màu điểm xuyết, tỉ lệ lá điểm xuyết
PAL = {k: ([lin(c) for c in v[:4]], v[4]) for k, v in {
 'green': ('#2f7d43', '#5cb24a', '#a9dc62', '#c9ea7c', .08), 'deep': ('#1f6a45', '#3f9a50', '#7fca5e', '#a3dc70', .06), 'lime': ('#4c9a3c', '#86c94c', '#cdee74', '#e6f58e', .1), 'olive': ('#55823a', '#8fb04a', '#cddb74', '#e4e58c', .1), 'teal': ('#1f7360', '#3fa582', '#86d6a4', '#b0e8bc', .06),
 'phuong': ('#a81f1c', '#ea4326', '#ff8640', '#ffb347', .12), 'banglang': ('#6b3aa6', '#a565dc', '#dba6f7', '#f3cdfb', .14), 'cherry': ('#ee5f9c', '#ff94c0', '#ffc6dd', '#ffeaf3', .12), 'bang': ('#2c7a41', '#5aa947', '#a6d45e', '#e0633a', .07),
 'pine': ('#174f42', '#2f7f56', '#6db873', '#93d08a', .05), 'palm': ('#2c7d3f', '#5fb548', '#b6e064', '#d8ec80', .1), 'fern': ('#2a7a3c', '#57ad45', '#a7dc62', '#c8ea7c', .08), 'autumn': ('#b4521c', '#ea8f33', '#ffc95c', '#ffe08a', .12)}.items()}
for k in ('deep','lime','olive','teal'): PAL[k] = ([a * .55 + b * .45 for a, b in zip(PAL[k][0], PAL['green'][0])], PAL[k][1])   # các cụm trong một tán không lệch màu quá
COL = {k: lin(v) for k, v in {'bark': '#a8744f', 'bark_dark': '#875a42', 'bark_light': '#c4a07a', 'bark_palm': '#b08a60', 'reed': '#86a94c', 'stem': '#6fae4a', 'orange': '#ff9226', 'mango': '#ffc63a', 'apple': '#ea3d3a', 'coconut': '#8a5a34', 'flower_white': '#fffaf0', 'flower_yellow': '#ffd23f', 'flower_pink': '#ff7fb2', 'flower_orange': '#ff8a3c', 'flower_purple': '#a87cf0', 'flower_lilac': '#d3b4ff', 'green': '#5cae49', 'green2': '#86cc58'}.items()}
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def ico(n):
    t = (1 + 5 ** .5) / 2; V = nrm(np.array([(-1,t,0),(1,t,0),(-1,-t,0),(1,-t,0),(0,-1,t),(0,1,t),(0,-1,-t),(0,1,-t),(t,0,-1),(t,0,1),(-t,0,-1),(-t,0,1)], float)); F = [(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
    for _ in range(n):
        V = list(map(tuple, V)); C = {}; G = []
        def mid(a, b):
            k = (min(a,b), max(a,b))
            if k not in C: C[k] = len(V); V.append(tuple(nrm((np.array(V[a]) + V[b]) / 2)))
            return C[k]
        for a,b,c in F: d,e,f = mid(a,b),mid(b,c),mid(c,a); G += [(a,d,f),(b,e,d),(c,f,e),(d,e,f)]
        F = G; V = np.array(V)
    return np.array(V), np.array(F)
ICO = [ico(i) for i in range(3)]
OCT = (np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)], float), np.array([(0,2,4),(4,2,1),(1,2,5),(5,2,0),(4,3,0),(1,3,4),(5,3,1),(0,3,5)]))
def curve(P, m):
    P = np.array(P, float)
    if len(P) < 3: P = np.array([P[0], (P[0] + P[-1]) / 2, P[-1]])
    t = np.linspace(0, len(P) - 1, m); Q = np.concatenate([2*P[:1]-P[1:2], P, 2*P[-1:]-P[-2:-1]]); i = np.minimum(t.astype(int), len(P) - 2); u = (t - i)[:, None]; a,b,c,d = Q[i],Q[i+1],Q[i+2],Q[i+3]
    return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3), t
def bumps(P, f, s=0): return (np.sin(P[:,0]*f+s)*np.sin(P[:,1]*f*1.13+s*2.1+1)*np.sin(P[:,2]*f*.93+s*1.7+2) + .5*np.sin(P[:,0]*f*2.1+s*3)*np.sin(P[:,1]*f*2.3+4)*np.sin(P[:,2]*f*1.9+s))
class Tree:
    def __init__(s, seed=1): s.seed = seed; s.T = []; s.C = []; s.F = []; s.B = []; s.L = []
    def trunk(s, pts, radii, col='bark'): s.T.append((pts, radii, col))
    def clump(s, c, r, n=40, leaf=.4, pal='green', up=0.): s.C.append((np.array(c, float), np.array(r if hasattr(r, '__len__') else (r,)*3, float), int(n), leaf, pal, up))
    def frond(s, base, az, length, width, lift, droop, pal='palm'): s.F.append((np.array(base, float), az, length, width, lift, droop, pal))
    def petals(s, c, r, n, col, cup=.3, w=.42, tip=None): s.L.append((np.array(c, float), r, n, col, cup, w, tip))   # vòng cánh hoa hoặc lá gốc; cup rad: cụp lên
    def ball(s, c, r, col): s.B.append((np.array(c, float), np.array(r if hasattr(r, '__len__') else (r,)*3, float), col))
    def build(s, lod, core=.98):   # core nhỏ hơn: khối chỉ để đổ bóng, nằm lọt trong tán
        R = np.random.RandomState(s.seed); out = []; top = max([c[0][1] + c[1][1] for c in s.C] + [f[0][1] + .5 for f in s.F] + [1.]); low = min([c[0][1] - c[1][1] for c in s.C] + [0 if not s.C else 9e9] + [0. if s.F and not s.C else 9e9]); cen = np.mean([c[0] for c in s.C], 0) if s.C else np.zeros(3); H = max(top, 1.)
        def push(P, F, N, C, W):
            P = np.asarray(P, float); F = np.array(F, int); N = np.asarray(N, float); fl = (np.cross(P[F[:,1]]-P[F[:,0]], P[F[:,2]]-P[F[:,0]]) * N[F].mean(1)).sum(1) < 0; F[fl] = F[fl][:, ::-1]   # mặt luôn quay ra ngoài để nướng bóng đúng
            out.append((P, F, nrm(N), np.clip(C, 0, 1), np.broadcast_to(W, (len(P),)).astype(float)))
        # thân, nhánh, rễ
        for pts, rad, col in s.T:
            rad = np.broadcast_to(np.array(rad, float), (len(pts),)); big = rad.max() > .13; thin = rad.max() < .05
            if lod == 2 and not big and col != 'stem': continue
            if lod == 1 and rad.max() < .035 and col not in ('reed', 'stem'): continue
            m = [(len(pts)-1)*(4 if big else 3)+1, (len(pts)-1)*2+1, len(pts)][lod]; k = [(10 if big else 6), 6 if big else 4, 4][lod]; k = 4 if thin else k
            if col == 'stem': m, k = [len(pts), 2, 2][lod], 3
            P, t = curve(pts, m); r = np.interp(np.linspace(0, len(pts)-1, m), range(len(pts)), rad); d = nrm(np.gradient(P, axis=0)); ref = np.array([.0,.0,1.]) if abs(d[0][2]) < .9 else np.array([1.,0,0]); u = nrm(np.cross(d, ref)); w = np.cross(d, u); a = np.arange(k) / k * 2 * np.pi
            ridge = 1 + (.07 * np.cos(a * 5)[None] if big and lod == 0 and col != 'bark_palm' else 0) + (.1 * (np.arange(m) % 2)[:, None] if col == 'bark_palm' and lod < 2 else 0)
            V = P[:, None] + (u[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None]) * (r[:, None] * ridge)[..., None]; N = (V - P[:, None]).reshape(-1, 3); V = V.reshape(-1, 3)
            F = [f for i in range(m-1) for j in range(k) for f in ((i*k+j, (i+1)*k+j, (i+1)*k+(j+1)%k), (i*k+j, (i+1)*k+(j+1)%k, i*k+(j+1)%k))]; e = len(V); V = np.r_[V, P[-1:] + d[-1:] * r[-1] * .4]; N = np.r_[N, d[-1:]]; F += [((m-1)*k+j, e, (m-1)*k+(j+1)%k) for j in range(k)]
            c0 = COL[col]; h = np.clip(V[:, 1:2] / H, 0, 1); tone = .72 + .5 * h + .16 * bumps(V, 6, 1)[:, None] + (.1 * np.r_[np.repeat(np.arange(m) % 2, k), 0][:, None] if col == 'bark_palm' else 0); C = c0 * tone
            if big and col != 'bark_palm': g = np.clip(1 - V[:, 1:2] / 1.1, 0, 1) * np.clip(.5 + bumps(V, 3.1, 4)[:, None] * 1.4, 0, 1) * .55; C = C * (1 - g) + lin('#7fae4c') * g
            push(V, F, N, C, (np.clip(V[:, 1] / H, 0, 1) ** 2 * (.9 if col == 'reed' else .25)))
        # cụm lá: lõi tối + lá bo tròn xếp lớp, pháp tuyến theo mặt cụm để tán mềm
        E = [(c, r) for c, r, *_ in s.C]
        def buried(P, me, f=.86): b = np.zeros(len(P)); [np.maximum(b, 1 - np.linalg.norm((P - c) / (r * f), axis=1), out=b) for i, (c, r) in enumerate(E) if i != me]; return b
        for i, (c, r, n, lf, pal, up) in enumerate(s.C):
            (D, M, L, X), px = PAL[pal]; V, F = ICO[1 if lod != 1 or max(r) > .95 else 0]; f = [.8, .86, core][lod]; P = V * (1 + .1 * bumps(V, 3.2, i)[:, None]) * r * f + c
            def shade(P, N, j=0): t = np.clip(.26 + .4 * (N[:, 1] * .5 + .5) + .42 * (P[:, 1] - low) / max(top - low, .5) + j, 0, 1)[:, None]; return np.where(t < .5, D + (M - D) * t * 2, M + (L - M) * (t * 2 - 1))
            N = nrm(nrm(V / r) * .8 + nrm(P - cen + 1e-6) * .35); keep = buried(P, i, .8) < .25; F = F[keep[F].any(1)]; wd = lambda P: .35 + .65 * np.clip(np.linalg.norm((P - [0, P[:, 1].min(), 0])[:, [0, 2]], axis=1) / 4, 0, 1)
            if len(F): push(P, F, N, shade(P, N, -.12 if lod < 2 else .0) * (.93 if lod < 2 else 1.), wd(P))
            if lod == 2: continue
            fine = lod == 0 and pal != 'pine'; q = [int(n * (2.5 if fine else 1.6)), max(9, int(n * .62))][lod]; k = np.arange(q) + .5; ph = np.arccos(1 - 2 * k / q); th = np.pi * (1 + 5 ** .5) * k + i; S = nrm(np.stack([np.cos(th)*np.sin(ph), np.cos(ph), np.sin(th)*np.sin(ph)], 1) + R.randn(q, 3) * .13); S = S[S[:, 1] > -.9]
            Q = c + S * r * (.93 + R.rand(len(S), 1) * .12); S = S[buried(Q, i) < .1]; Q = c + S * r * (.86 + R.rand(len(S), 1) * .12)
            NN = nrm(nrm(S / r) * .8 + nrm(Q - cen) * .3); ax = nrm(np.cross(NN, R.randn(len(S), 3) * .8 + [0, .0, 0]) + 1e-6); dn = nrm(NN * (.3 + R.rand(len(S), 1) * .5) + ax * .8 + np.array([0, -.3 + up * .8, 0])); side = nrm(np.cross(dn, NN)); fn = nrm(np.cross(side, dn)); sz = lf * [.92 if fine else 1.0, 1.35][lod] * (.78 + R.rand(len(S)) * .46)
            # hình lá: 0 cuống, bụng rộng, chót tròn; gập nhẹ dọc gân
            sh = [np.array([(0,-.44,0),(.31,-.14,-.05),(.28,.24,-.1),(0,.64,-.2),(-.28,.24,-.1),(-.31,-.14,-.05)]), np.array([(0,-.46,0),(.37,-.02,-.05),(0,.66,-.18),(-.37,-.02,-.05)])][0 if fine else 1]; sf = [[(0,1,5),(1,2,5),(2,4,5),(2,3,4)], [(0,1,2),(0,2,3)]][0 if fine else 1]; m = len(sh)
            P = (Q[:, None] + (side[:, None] * sh[None, :, :1] + dn[:, None] * sh[None, :, 1:2] + fn[:, None] * sh[None, :, 2:]) * sz[:, None, None]).reshape(-1, 3); F = (np.array(sf)[None] + np.arange(len(S))[:, None, None] * m).reshape(-1, 3)
            N = np.repeat(nrm(NN * .86 + fn * .3), m, 0); j = np.repeat(R.rand(len(S)) * .16 - .06, m) + np.tile(sh[:, 1] * .16, len(S)); C = shade(P, N, j); xx = np.repeat(R.rand(len(S)) < px, m); C[xx] = C[xx] * .25 + X * .75; push(P, F, N, C, np.clip(wd(P) + np.tile(np.clip(sh[:, 1], 0, 1) * .25, len(S)), 0, 1))
        # tàu dừa, dương xỉ
        for i, (b, az, Ln, wi, lift, droop, pal) in enumerate(s.F):
            (D, M, L, X), px = PAL[pal]; sg = [9, 6, 4][lod]; t = np.linspace(0, 1, sg + 1); an = lift - droop * t ** 1.35; st = Ln / sg; hz = np.r_[0, np.cumsum(np.cos((an[1:] + an[:-1]) / 2) * st)]; vt = np.r_[0, np.cumsum(np.sin((an[1:] + an[:-1]) / 2) * st)]; o = np.array([math.cos(az), 0, math.sin(az)]); sd = np.array([-o[2], 0, o[0]]); P = b + o * hz[:, None] + np.array([0, 1., 0]) * vt[:, None]
            nn = np.stack([-np.sin(an) * o[0], np.cos(an), -np.sin(an) * o[2]], 1); prof = np.sin(np.clip(t * .9 + .1, 0, 1) * np.pi) ** .55
            if lod == 2:
                V = np.concatenate([P + sd * (prof * wi * .8)[:, None] - nn * .1 * wi, P + nn * .03, P - sd * (prof * wi * .8)[:, None] - nn * .1 * wi]); q = sg + 1; F = [g for a in range(sg) for x in (0, q) for g in ((x+a, x+a+1, x+q+a+1), (x+a, x+q+a+1, x+q+a))]; tt = np.tile(t, 3)[:, None]; push(V, F, np.tile(nn, (3, 1)) + [0, .5, 0], M * (1 - tt) + L * tt * .95, np.tile(t ** 1.3, 3)); continue
            rr = .035 * Ln / 2.6 + .008; V = np.concatenate([P + sd * rr, P + nn * rr, P - sd * rr]); q = sg + 1; F = [g for a in range(sg) for x in (0, q) for g in ((x+a, x+a+1, x+q+a+1), (x+a, x+q+a+1, x+q+a))]; push(V, F, np.tile(nn, (3, 1)), np.tile(L * .9, (len(V), 1)), np.tile(t ** 1.3, 3))
            pr = [15, 8][lod]; tp = np.linspace(.1, .99, pr); A = np.stack([np.interp(tp, t, P[:, x]) for x in range(3)], 1); NN = nrm(np.stack([np.interp(tp, t, nn[:, x]) for x in range(3)], 1)); aa = np.interp(tp, t, an); fw = np.stack([np.cos(aa) * o[0], np.sin(aa), np.cos(aa) * o[2]], 1); pf = np.sin(np.clip(tp * .86 + .14, 0, 1) * np.pi) ** .5; wl = Ln / pr * [.66, .8][lod]
            for x in (-1, 1):
                dr = nrm(sd * x + fw * (.35 + tp[:, None] * .7) - NN * .22 + R.randn(pr, 3) * .05); le = (wi * pf * (.92 + R.rand(pr) * .16))[:, None]; m = A + dr * le * .5 + NN * le * .05; e = A + dr * le - NN * le * .28 - [0, .03, 0]; V = np.stack([A - fw * wl * .4, A + fw * wl * .4, m + fw * wl * .62, m - fw * wl * .5, e], 1).reshape(-1, 3); F = (np.array([(0,1,2),(0,2,3),(3,2,4)])[None] + np.arange(pr)[:, None, None] * 5).reshape(-1, 3)
                tt = np.clip(np.repeat(tp * .55 + R.rand(pr) * .2, 5) + np.tile([0, 0, .16, .16, .32], pr), 0, 1)[:, None]; C = np.where(tt < .5, D + (M - D) * tt * 2, M + (L - M) * (tt * 2 - 1)); push(V, F, np.repeat(NN + dr * .35 + [0, .4, 0], 5, 0), C, np.repeat(tp ** 1.2, 5) * .85 + np.tile([0, 0, .08, .08, .15], pr))
        for i, (c, r, n, col, cup, w, tip) in enumerate(s.L):
            if lod == 2 and i % 2: continue
            for k in range(n if lod < 2 else max(3, n // 2)):
                a = k / n * 2 * np.pi * (1 if lod < 2 else n / max(3, n // 2)) + i * 1.3; o = np.array([math.cos(a), 0, math.sin(a)]); sd = np.array([-o[2], 0, o[0]]); f = lambda u, v, d: c + (o * math.cos(cup) + np.array([0, math.sin(cup), 0])) * u * r + sd * v * r - np.array([0, d * r, 0]); V = np.array([f(.08, 0, 0), f(.62, w, .05), f(1, 0, .2), f(.62, -w, .05)]); F = [(0, 1, 2), (0, 2, 3)]; C = np.stack([COL[col] * q for q in (.72, 1., 1.06, .95)]); C[2] = COL[tip] if tip else C[2]; push(V, F, np.tile([0, 1., 0], (4, 1)) + o * .3, C, np.clip(V[:, 1] / .5, 0, 1) * .55)
        for c, r, col in s.B:
            if lod == 2 and max(r) < .13: continue
            V, F = OCT if max(r) < .06 else ICO[1 if lod == 0 and max(r) > .1 else 0]; P = V * r + c; push(P, F, V / r, COL[col] * (.8 + .3 * (V[:, 1:2] * .5 + .5)) + .08 * np.clip(V[:, 1:2] - .5, 0, 1), .35 * np.clip(P[:, 1] / H, 0, 1))
        o = np.cumsum([0] + [len(p[0]) for p in out]); return tuple(np.concatenate(z) for z in ([p[0] for p in out], [p[1] + o[i] for i, p in enumerate(out)], [p[2] for p in out], [p[3] for p in out], [p[4] for p in out]))
