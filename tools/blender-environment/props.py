# Chạy các hàm nặn trong antigravity.py: SDF → lưới mịn → Blender giảm lưới 3 mức → pháp tuyến và bóng khe chuyển từ bản mịn xuống → màu đỉnh.
import sys, os, numpy as np, time
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../blender-hero'))
from sculpt import Sculpt
from kit import lin, nrm, bumps
COL = {'stone':'#d9cbb4','stone_light':'#f0e5d0','stone_dark':'#bfae9d','moss':'#7fae4c','wood':'#c08a56','wood_light':'#dfb27c','wood_dark':'#8a5c3a','metal':'#5b6ea6','metal_dark':'#3c4a78','gold':'#f2bd4a','cream':'#fff3dc','coral':'#ff8570','teal':'#36bfae','sun':'#ffc93f','leaf':'#4fa648','leaf_light':'#98d45c','soil':'#7d553a','white':'#ffffff','red':'#e8453f','glow':'#ffe9a0','shell':'#ffe3c8','shell_pink':'#ffb3b0','starfish':'#ff9560','mushroom_red':'#e4483e','mushroom_tan':'#ead2ab','navy':'#33477a','flower_pink':'#ff83b4','flower_yellow':'#ffd23f','flower_white':'#fffaf0','flower_purple':'#a97be8'}
IDX = {k: i for i, k in enumerate(COL)}; RGB = np.array([lin(v) for v in COL.values()])
class S2(Sculpt):
    def ell(s, c, r, m='stone', *a, **k): super().ell(c, r, IDX[m], *a, **k)
    def tube(s, p, r, m='stone', *a, **k): super().tube(p, r, IDX[m], *a, **k)
    def box(s, c, h, r=.02, m='stone', *a, **k): super().box(c, h, r, IDX[m], *a, **k)
    def rough(s, amp, freq, seed=0):   # sóng nhiễu nhiều tầng, cắt phẳng một phần để ra mặt đá đẽo
        def f(x, y, z, d): q = lambda k, o: np.sin(x*k+o)*np.sin(y*k*1.1+o*2.3+1)*np.sin(z*k*.93+o*1.7+2); n = q(freq, seed) + .5*q(freq*2.1, seed*3+1) + .25*q(freq*4.3, seed+5); return d + amp * np.clip(n * 1.4, -.8, .8)
        s.warp(f)
BUD = {'cliff':(3200,1100,300),'planter':(3600,1500,420),'hedge':(3000,1000,260),'lamp':(2600,1300,420),'sign':(5200,2200,700),'bench':(1500,700,260),'bench_wood':(2400,1200,420),'board':(3800,1600,500),'bikerack':(1600,700,240),'bin':(1800,900,320),'pot':(2200,1000,300),'techcrate':(1500,700,260)}
def main_part(F, n, keep=.012):   # bỏ mảnh vụn lơ lửng
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(n, n)))[1]; c = np.bincount(l); return F[c[l[F[:, 0]]] > c.max() * keep]
def run(make, decimate, finish, objs, pick):
    import antigravity as A
    t0 = time.time()
    for name, (f, lo, hi) in A.PROPS.items():
        if pick and name not in pick: continue
        lo, hi = np.array(lo, float), np.array(hi, float); size = (hi - lo).max(); s = S2(lo - .06, hi + .06, float(np.clip(size / 170, .004, .022))); f(s); P, F, N, z, ao = s.mesh(); F = main_part(F, len(P), .5 if name == 'stump' else .012); bud = BUD.get(name, (1100, 500, 180) if size > .7 else (420, 160, 60)); L = []
        for lod, n in enumerate(bud):
            o = make(f'{name}_{lod}', P, F, N, np.zeros((len(P), 3)), np.zeros(len(P))); decimate(o, n); me = o.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1)
            nf = len(me.polygons); T = np.empty(nf * 3, np.int32); me.loops.foreach_get('vertex_index', T); T = T.reshape(-1, 3); g = np.stack(np.gradient(s.d, s.h), -1); nn = lambda Q: nrm(np.stack([s.at(Q, g[..., i]) for i in range(3)], 1))
            fc = V[T].mean(1); fn = nn(fc); zone = s.at(fc - fn * (s.at(fc, s.d)[:, None] + s.h * .7), s.m, 0).astype(int)   # vùng màu theo mặt: tách đỉnh để ranh giới sắc nét
            key = {}; NV, NF, NC, NN = [], [], [], []; vn = nn(V); fl = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); fl = nrm(fl); soft = name in ('hedge', 'planter', 'pot'); y = V[:, 1:2]; tone = .86 + .2 * np.clip((V[:, 1:2] - lo[1]) / (hi[1] - lo[1]), 0, 1) + .07 * bumps(V, 7 if size > 1 else 16, 2)[:, None]
            for i in range(nf):
                r = []
                for v in T[i]:
                    k = (v, zone[i])
                    if k not in key: key[k] = len(NV); NV.append(V[v]); NC.append(RGB[zone[i]] * tone[v]); NN.append(vn[v])
                    r.append(key[k])
                NF.append(r)
            import bpy; bpy.data.objects.remove(o); NV = np.array(NV); W = np.where([k[1] == IDX['glow'] for k in key], .0009, 0.)   # đèn: đánh dấu để sáng ban đêm
            q = make(f'{name}_{lod}', NV, np.array(NF), np.array(NN), np.array(NC), W); finish(q, .46); objs.append(q); L.append(nf)
        print(name, L, round(time.time() - t0), 's', flush=True)
