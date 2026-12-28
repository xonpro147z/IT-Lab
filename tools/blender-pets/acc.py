# Phụ kiện thú cưng, dựng bằng bộ dựng của Architecture V2 (B). Trục như trong game: y lên, z ra trước.
# Gốc: đồ đội đầu ở đỉnh đầu bán kính ~0,27; đồ đeo cổ quanh cổ bán kính ~0,15; kính giữa hai mắt; đồ lưng ở lưng.
import sys, os, math, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../blender-architecture')); from kit import B
R, W, G, K = '#ef4a5a', '#ffffff', '#ffc93c', '#3a3a4a'
ring = lambda r, n=20, y=0, k=1: [(math.sin(a)*r, y, math.cos(a)*r*k) for a in np.linspace(0, 2*math.pi, n, endpoint=False)]
def bow(b):
    b.tube(ring(.152), .016, R, 'fabric', closed=True)
    for s in (-1, 1):
        with b.at(s*.012, 0, .165, 0, 1, 0, s*.12): b.lathe([(.012, 0), (.05, .035), (.058, .085), (.03, .1), (0, .1)], R, 'fabric', 14) if 0 else b.ball(s*.055, 0, 0, .05, R, 'fabric', 14, (1.05, .82, .5))
        b.tube([(s*.01, -.01, .168), (s*.035, -.06, .185), (s*.045, -.1, .19)], [.014, .02, .024], '#d33848', 'fabric')
    b.ball(0, 0, .175, .025, '#d33848', 'fabric', 12)
def bell(b): b.tube(ring(.152), .015, '#4a8df0', 'fabric', closed=True); b.ball(0, -.04, .17, .042, G, 'metal', 16); b.box(0, -.052, .205, .05, .006, .02, K, bev=.002); b.tube(ring(.043, 14, -.036), .006, '#e0a52a', 'metal', closed=True) if 0 else None
def party(b):
    b.lathe([(.12, -.02), (0, .24)], '#7c6cf0', 'paint', 24)
    for i in range(9): a = i*2.4; h = .02+i*.02; r = .12*(1-(h+.02)/.26); b.ball(math.sin(a)*r, h, math.cos(a)*r, .014, (G, R, W, '#55d6c2')[i % 4], 'paint', 8)
    b.ball(0, .245, 0, .036, G, 'fabric', 12); b.tube(ring(.122, 20, -.018), .014, W, 'fabric', closed=True)
def scarf(b):
    b.tube(ring(.158, 22, .012), .036, '#ff7a59', 'fabric', closed=True); b.tube(ring(.164, 22, -.02), .028, '#ffe0b8', 'fabric', closed=True)
    for i in range(4): b.box(.07, -.05-i*.04, .185-.004*i, .07, .042, .03, ('#ff7a59', '#ffe0b8')[i % 2], 'fabric', bev=.012, rz=.12)
def glasses(b):
    for s in (-1, 1): b.tube([(s*.105+math.cos(a)*.066, math.sin(a)*.066, 0) for a in np.linspace(0, 2*math.pi, 20, endpoint=False)], .0085, K, 'paint', closed=True); b.tube([(s*.17, .01, 0), (s*.235, .02, -.09), (s*.25, .02, -.17)], .007, K)
    b.tube([(-.04, .012, 0), (0, .026, .01), (.04, .012, 0)], .008, K)
def flower(b):
    b.tube(ring(.165, 22, -.05), .012, '#58a84e', 'leaf', closed=True)
    for i in range(9):
        a = i/9*2*math.pi; c = ('#ff8fb4', '#ffd24a', '#ffffff', '#b690ff')[i % 4]
        with b.at(math.sin(a)*.17, -.045, math.cos(a)*.17, a): [b.ball(math.cos(q)*.026, math.sin(q)*.026, .012, .021, c, 'fabric', 8, (1, 1, .55)) for q in np.linspace(0, 2*math.pi, 5, endpoint=False)]; b.ball(0, 0, .024, .014, '#ffb52e' if c != '#ffd24a' else '#e06a3a', 'paint', 8)
def cap(b):
    b.lathe([(.185, -.085), (.188, -.03), (.155, .04), (.09, .082), (0, .096)], '#3f8ee6', 'fabric', 24, hard=2); b.ball(0, .098, 0, .017, W, 'fabric', 10); b.box(0, -.075, .24, .24, .018, .17, '#2f6fc0', 'fabric', bev=.05, rx=.16)
    with b.at(0, -.01, .178, 0, 1, -.35): b.ball(0, 0, 0, .042, W, 'fabric', 16, (1, 1, .25)); b.box(0, 0, .012, .026, .03, .008, R, bev=.004)
def nonla(b):
    b.lathe([(.29, -.085), (.2, -.0), (0, .17)], '#f0dca4', 'wood', 28); b.lathe([(0, .155), (.285, -.09)], '#d9bd7a', 'wood', 28)
    for i in range(6): t = i/6; b.tube(ring(.285*(1-t)+.012, 24, -.08+.25*t), .0035, '#c9a35c', closed=True, small=1)
    for s in (-1, 1): b.tube([(s*.21, -.05, .0), (s*.23, -.16, .03), (s*.16, -.29, .08), (0, -.34, .1)], .008, '#ff7fa5', 'fabric')
def phones(b):
    b.tube([(math.cos(a)*.285, math.sin(a)*.27-.24, 0) for a in np.linspace(.12, math.pi-.12, 18)], .018, K); b.tube([(math.cos(a)*.275, math.sin(a)*.26-.24, 0) for a in np.linspace(.9, math.pi-.9, 10)], .024, '#4fd0e6', 'fabric')
    for s in (-1, 1):
        with b.at(s*.275, -.235, 0, 0, 1, 0, -s*math.pi/2): b.lathe([(0, .035), (.05, .035), (.066, .015), (.066, -.02), (0, -.02)], '#4fd0e6', 'paint', 18); b.lathe([(0, .042), (.032, .042), (.034, .034)], W, 'glow', 14)
def pack(b):
    b.box(0, .09, -.0, .2, .2, .13, '#ff9b3d', 'fabric', bev=.05); b.box(0, .055, -.075, .14, .1, .05, '#ffc276', 'fabric', bev=.025); b.box(0, .165, -.035, .17, .045, .1, '#e07b22', 'fabric', bev=.02); b.ball(0, .155, -.098, .014, G, 'metal', 10)
    for s in (-1, 1): b.tube([(s*.07, .16, .06), (s*.1, .14, .1), (s*.13, .02, .1), (s*.12, -.06, .05)], .014, '#e07b22', 'fabric')
def cape(b):
    n = 9; P = lambda i, t: np.array([(i/n-.5)*(.24+.22*t), .03-.2*t**1.4+.012*math.cos(i*2.1)*t, -.02-.30*t+.05*t*t+.02*math.sin(i*1.9)*t])
    for off, c in ((0, R), (-.012, '#a8283a')):
        for i in range(n):
            for k in range(5): a, z = k/5, (k+1)/5; o = np.array([0, off, 0]); b.quad(P(i, a)+o, P(i+1, a)+o, P(i+1, z)+o, P(i, z)+o, c, 'fabric') if off == 0 else b.quad(P(i+1, a)+o, P(i, a)+o, P(i, z)+o, P(i+1, z)+o, c, 'fabric')
    b.tube([P(i, 0) for i in range(n+1)], .014, G, 'metal'); b.ball(0, .03, .0, .022, G, 'metal', 12)
def crown(b):
    b.lathe([(.125, -.03), (.13, .05), (.12, .05), (.115, -.03)], G, 'metal', 28)
    for i in range(7): a = i/7*2*math.pi; b.lathe([(.032, 0), (.0, .085)], G, 'metal', 8, math.sin(a)*.122, .045, math.cos(a)*.122); b.ball(math.sin(a)*.122, .135, math.cos(a)*.122, .015, (R, '#4a8df0', '#55d6c2')[i % 3], 'glass', 10); b.ball(math.sin(a)*.133, .012, math.cos(a)*.133, .013, (W, R)[i % 2], 'glass', 8)
ACC = dict(bow=bow, bell=bell, party=party, scarf=scarf, glasses=glasses, flower=flower, cap=cap, nonla=nonla, phones=phones, pack=pack, cape=cape, crown=crown)
