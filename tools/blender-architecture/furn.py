# Nội thất nhà riêng (2.18). Gốc ở giữa đáy, mặt trước quay +z; đồ treo tường gốc ở giữa, lưng ở z=0. Kích thước khớp FURN trong home-data.js.
import math
from kit import B
W, OAK, WAL, CR, NV, TL, CO, SU, PK, LV, GR, DK, ST = '#ffffff', '#d9a066', '#8a5a3a', '#fff1d6', '#33508f', '#2fb5a5', '#ff7a6b', '#ffc53d', '#ff9fbd', '#a78be8', '#58b368', '#2c3550', '#c3cbd9'
pi = math.pi
def legs(b, w, d, h, r=.05, c=WAL, dx=.12):
    for x in (-1, 1):
        for z in (-1, 1): b.cyl(x*(w/2-dx), 0, z*(d/2-dx), r*.8, h, c, 'wood', 10, r1=r*1.15)
def cushion(b, x, y, z, w, h, d, c, **k): b.box(x, y, z, w, h, d, c, 'fabric', bev=min(h, d, w)*.42, **k)
def leafy(b, y, n, L, w, c1='#4fa84a', c2='#7cc95a', tilt=.9, small=0):
    for i in range(n):
        a = i*2.4; t = tilt*(.55+.45*((i*7) % n)/n)
        with b.at(0, y, 0, a): b.quad((-w*.2, 0, 0), (w*.2, 0, 0), (w, L*.6*math.cos(t), L*.6*math.sin(t)), (-w, L*.6*math.cos(t), L*.6*math.sin(t)), c1 if i % 2 else c2, 'leaf'); b.quad((-w, L*.6*math.cos(t), L*.6*math.sin(t)), (w, L*.6*math.cos(t), L*.6*math.sin(t)), (w*.12, L*.86*math.cos(t), L*1.02*math.sin(t)), (-w*.12, L*.86*math.cos(t), L*1.02*math.sin(t)), c2 if i % 2 else c1, 'leaf'); b.quad((w*.2, 0, -.002), (-w*.2, 0, -.002), (-w, L*.6*math.cos(t), L*.6*math.sin(t)-.004), (w, L*.6*math.cos(t), L*.6*math.sin(t)-.004), c1, 'leaf'); b.quad((w, L*.6*math.cos(t), L*.6*math.sin(t)-.004), (-w, L*.6*math.cos(t), L*.6*math.sin(t)-.004), (-w*.12, L*.86*math.cos(t), L*1.02*math.sin(t)-.004), (w*.12, L*.86*math.cos(t), L*1.02*math.sin(t)-.004), c1, 'leaf')
def bed(b):
    b.box(0, .3, .05, 2.2, .3, 3.1, OAK, 'wood', bev=.08); legs(b, 2.2, 3.1, .2, .07); b.box(0, .72, -1.56, 2.3, 1.1, .16, OAK, 'wood', bev=.12)
    b.lathe([(.0, .0), (.36, .0), (.36, .05), (0, .05)], SU, 'wood', 20, 0, 0, 0) if 0 else None
    cushion(b, 0, .55, .04, 2.06, .3, 3.0, W); cushion(b, 0, .66, .52, 2.16, .22, 2.04, '#5c9ded'); cushion(b, 0, .74, -.42, 2.16, .16, .4, '#dcebff')
    for x in (-.5, .5): cushion(b, x, .82, -1.12, .86, .26, .52, W if x < 0 else '#ffe39a', rx=-.25)
    for i in range(5): b.box(-.8+i*.4, .775, .9, .16, .012, .16, W, 'fabric', bev=.004, ry=.78, small=1)
def desk(b):
    b.box(0, 1.1, 0, 2.3, .1, 1.1, OAK, 'wood', bev=.04); b.box(.78, .72, -.02, .64, .68, .96, CR, bev=.03)
    for i in range(3): b.box(.78, .5+i*.22, .47, .56, .19, .03, W, bev=.015, small=2); b.ball(.78, .5+i*.22, .5, .025, SU, 'metal', 8, small=1)
    b.box(.78, .19, -.02, .5, .38, .8, CR, bev=.02) if 0 else None
    for x, z in ((-1.03, -.42), (-1.03, .42), (1.03, -.42), (1.03, .42)): b.cyl(x, 0, z, .05, 1.06, WAL, 'wood', 10, r1=.06)
    b.box(-.3, .8, -.5, 1.4, .4, .05, OAK, 'wood', bev=.02)
def chair(b):
    b.cyl(0, 0, 0, .06, .5, DK, 'metal', 12)
    for i in range(5): a = i/5*2*pi; b.box(math.sin(a)*.19, .09, math.cos(a)*.19, .07, .06, .38, DK, 'metal', bev=.02, ry=a); b.ball(math.sin(a)*.36, .05, math.cos(a)*.36, .05, DK, 'metal', 8)
    cushion(b, 0, .62, .02, .76, .18, .74, TL); cushion(b, 0, 1.18, -.33, .7, .78, .16, TL, rx=-.08); b.box(0, .8, -.36, .1, .4, .05, DK, 'metal', bev=.02)
def lamp(b): b.cyl(0, 0, 0, .15, .05, NV, 'metal', 20); b.tube([(0, .05, 0), (0, .25, -.05), (0, .5, -.03), (0, .62, .07)], .022, NV, 'metal'); b.lathe([(.17, .46), (.09, .68), (0, .7)], SU, 'metal', 20, 0, 0, .1); b.ball(0, .5, .1, .075, '#fff2b8', 'glow', 12)
def disc(b, rs):
    for r, c, y in rs: b.lathe([(r, 0), (r, y), (0, y)], c, 'fabric', 40)
def rug(b): disc(b, ((1.6, '#b79bf5', .018), (1.36, '#fff0d8', .022), (1.12, '#ffcf73', .026), (.7, '#b79bf5', .03)))
def rugsq(b): b.box(0, .012, 0, 3.4, .024, 2.2, '#4f8fd6', 'fabric', bev=.01); b.box(0, .016, 0, 3.05, .024, 1.85, CR, 'fabric', bev=.008); [b.box(x*.72, .02, 0, .5, .024, .5, (CO, TL, SU, LV)[(x+1) % 4], 'fabric', bev=.008, ry=pi/4) for x in (-1, 0, 1)]
def rugturtle(b):
    b.lathe([(1.5, 0), (1.5, .016), (0, .016)], '#2f7d4f', 'fabric', 40)
    for i in range(7):
        a, r = (0, 0) if i == 0 else (i/6*2*pi, .92); b.lathe([(.5, 0), (.5, .024), (0, .024)], '#8ccb55' if i else '#d5e87a', 'fabric', 6, math.sin(a)*r, 0, math.cos(a)*r); b.lathe([(.34, 0), (.34, .028), (0, .028)], '#b4de73' if i else '#f2f3a8', 'fabric', 6, math.sin(a)*r, 0, math.cos(a)*r)
def pot(b, r, h, c=CO): b.lathe([(r*.72, 0), (r, h*.82), (r*1.12, h*.84), (r*1.12, h), (r*.95, h), (r*.9, h*.86), (0, h*.86)], c, 'plaster', 22)
def plant(b): pot(b, .3, .5); leafy(b, .4, 14, 1.15, .15, tilt=1.0)
def palm(b):
    pot(b, .34, .46, '#f3e7d2'); b.tube([(0, .4, 0), (.03, .9, .02), (-.02, 1.35, 0)], [.06, .05, .04], WAL, 'wood')
    for i in range(9):
        a = i*2.4; P = [(math.sin(a)*t*.62, 1.35+.55*t-.75*t*t+.12*(i % 3), math.cos(a)*t*.62) for t in (0, .3, .6, .85, 1.05)]; b.tube(P, [.014, .013, .011, .009, .004], '#3f8f3c', 'leaf', 5)
        for k in range(1, 5):
            for s in (-1, 1): p = P[k]; q = (math.cos(a)*s, -math.sin(a)*s); L = .24-.03*k; u, v = (p[0]+q[0]*L, p[1]-.09, p[2]+q[1]*L), P[k-1]; b.quad(v, p, u, u, '#5cb14c', 'leaf'); b.quad(p, v, u, u, '#4a9a40', 'leaf')
def books_row(b, x0, x1, y, z, h=.42, d=.3, seed=1, gap=.0):
    C = (CO, '#4a8fe0', SU, GR, LV, W, TL, '#e0567a'); x, i = x0, seed
    while x < x1-.05: w = .06+.035*((i*37) % 5)/4; hh = h*(.78+.22*((i*53) % 7)/6); b.box(x+w/2, y+hh/2, z, w*.94, hh, d, C[(i*5+seed) % 8], bev=.008, small=2 if i % 2 else 0); x += w; i += 1
def shelf(b):
    w, h, d = 2.1, 2.6, .58; b.box(0, h/2, -d/2+.02, w, h, .04, CR, 'wood', bev=.01); [b.box(s*(w/2-.04), h/2, 0, .08, h, d, OAK, 'wood', bev=.025) for s in (-1, 1)]; [b.box(0, .06+i*.625, 0, w-.1, .07, d-.02, OAK, 'wood', bev=.02) for i in range(5)]
    books_row(b, -.94, .5, .1, .02, seed=1); books_row(b, -.94, -.1, .72, .02, seed=4); books_row(b, .1, .94, 1.345, .02, seed=9); books_row(b, -.94, .1, 1.97, .02, seed=13); b.ball(.55, .92, .05, .18, '#6cc3f0', 'paint', 18); b.box(-.5, 1.54, .02, .34, .34, .22, SU, bev=.05); b.ball(.7, 2.12, .05, .13, PK, 'paint', 14); b.box(.75, .28, .02, .3, .32, .24, TL, bev=.04)
def cube(b):
    b.box(0, .8, -.25, 1.6, 1.6, .04, W, bev=.01); [b.box(x*.77, .8, 0, .06, 1.6, .54, W, bev=.02) for x in (-1, 0, 1)]; [b.box(0, .03+i*.77, 0, 1.6, .06, .54, W, bev=.02) for i in range(3)]; books_row(b, -.7, -.12, .07, .04, seed=2); books_row(b, .06, .7, .84, .04, seed=6); b.box(.39, .36, .03, .56, .56, .42, PK, 'fabric', bev=.07); b.box(.39, .42, .25, .2, .05, .02, W, bev=.01); b.ball(-.4, 1.02, .05, .17, SU, 'paint', 16)
def screen(b, w, h, x, y, z, pic=0):
    b.box(x, y, z, w, h, .06, DK, bev=.025); b.quad((x-w/2+.035, y-h/2+.035, z+.032), (x+w/2-.035, y-h/2+.035, z+.032), (x+w/2-.035, y+h/2-.035, z+.032), (x-w/2+.035, y+h/2-.035, z+.032), '#2f86e8' if pic == 0 else '#5b3fc0', 'screen')
    if pic == 0: b.box(x, y-h/2+.075, z+.034, w-.08, .05, .004, '#dcefff', 'screen', bev=0); [b.box(x-w*.36+i*.1, y+h*.22-(i % 2)*.13, z+.034, .055, .055, .004, (SU, W, CO, TL)[i], 'screen', bev=0) for i in range(4)]; b.box(x+w*.12, y+.02, z+.034, w*.46, h*.5, .004, W, 'screen', bev=0); b.box(x+w*.12, y+h*.22, z+.036, w*.46, h*.09, .004, TL, 'screen', bev=0)
def tower(b, x, z):
    b.box(x, .36, z, .28, .72, .62, DK, bev=.03); b.quad((x-.145, .08, z+.27), (x-.145, .08, z-.27), (x-.145, .64, z-.27), (x-.145, .64, z+.27), '#7fd3ff', 'glass'); [b.lathe([(.075, 0), (.095, 0), (.095, .012), (.075, .012)], c, 'glow', 18, x, 0, 0) if 0 else b.tube([(x+math.cos(a)*.085, yy+math.sin(a)*.085, z+.318) for a in [k/14*2*pi for k in range(14)]], .011, c, 'glow', 5, closed=True) for yy, c in ((.18, '#ff5fa8'), (.37, '#7c6cf0'), (.56, '#3fe0d0'))]
def pc(b): b.cyl(-.18, 0, -.18, .16, .03, DK, 'metal', 18); b.box(-.18, .14, -.2, .07, .26, .05, DK, 'metal', bev=.015); screen(b, .92, .56, -.18, .5, -.16); b.box(-.18, .02, .18, .66, .035, .22, W, bev=.012); [b.box(-.46+i*.07, .042, .11+j*.055, .055, .012, .042, ('#e6ebf5', '#cfe0ff')[(i+j) % 2], bev=.004, small=1) for i in range(9) for j in range(4)]; b.ball(.25, .025, .2, .05, W, 'paint', 12, (.8, .55, 1.2)); tower(b, .5, -.02)
def monitor(b): b.cyl(0, 0, -.02, .15, .03, DK, 'metal', 18); b.box(0, .13, -.05, .07, .24, .05, DK, 'metal', bev=.015); screen(b, .9, .54, 0, .44, 0)
def keymouse(b): b.box(-.12, .02, 0, .68, .035, .24, DK, bev=.012); [b.box(-.4+i*.07, .044, -.075+j*.052, .055, .014, .04, ((CO, SU, TL, '#5c9ded', LV)[(i+j) % 5]) if (i*j) % 3 == 0 else '#eef2fb', bev=.004, small=1) for i in range(9) for j in range(4)]; b.ball(.36, .025, .02, .055, CO, 'paint', 12, (.8, .55, 1.25))
def laptop(b): b.box(0, .02, .08, .6, .035, .4, ST, 'metal', bev=.012); b.box(0, .041, .02, .5, .006, .19, DK, bev=.002); b.box(0, .041, .2, .18, .005, .1, '#aab4c6', bev=.002)
def laptop2(b):
    laptop(b)
    with b.at(0, .035, -.12, 0, 1, -.28): screen(b, .6, .4, 0, .2, 0)
def books(b): [b.box((i % 2)*.03-.015, .04+i*.075, 0, .42-.02*i, .068, .3, (CO, '#4a8fe0', SU, TL)[i], bev=.012, ry=(-.12, .1, -.05, .2)[i]) for i in range(4)]; [b.box((i % 2)*.03-.015, .04+i*.075, .01, .4-.02*i, .05, .296, W, bev=.004, ry=(-.12, .1, -.05, .2)[i], small=1) for i in range(4)]
def note(b):
    b.box(0, 0, .02, 1.3, .95, .04, OAK, 'wood', bev=.02); b.box(0, 0, .035, 1.18, .83, .03, '#e3b27a', 'fabric', bev=.005)
    for i, (x, y, c, a) in enumerate(((-.4, .2, '#fff08a', .08), (-.1, .24, '#ffb9cf', -.06), (.3, .18, '#b8e6ff', .05), (-.33, -.18, '#c8f0b5', -.08), (.1, -.14, W, .03), (.42, -.2, '#ffd9a0', -.05))): b.box(x, y, .055, .24, .24, .006, c, bev=.002, rz=a); b.ball(x, y+.09, .064, .018, (CO, TL, NV)[i % 3], 'paint', 8, small=1); [b.box(x, y+.02-k*.05, .06, .15, .012, .003, '#7a8296', bev=0, rz=a, small=1) for k in range(3)]
def clock(b):
    with b.at(0, 0, 0, 0, 1, pi/2): b.lathe([(.34, 0), (.35, .06), (.31, .08), (.29, .05), (0, .05)], CO, 'paint', 30); b.lathe([(.29, .055), (0, .055)], W, 'paint', 30)
    for i in range(12): a = i/12*2*pi; b.box(math.sin(a)*.24, math.cos(a)*.24, .06, .022 if i % 3 else .035, .045 if i % 3 else .06, .006, NV, bev=.002, rz=-a, small=1)
    b.box(-.05, .055, .067, .028, .17, .008, NV, bev=.003, rz=.75); b.box(.07, .06, .072, .02, .24, .008, NV, bev=.003, rz=-.85); b.ball(0, 0, .072, .025, SU, 'metal', 10)
def wardrobe(b):
    b.box(0, 1.36, -.03, 1.7, 2.6, .66, CR, 'wood', bev=.06); b.box(0, 2.66, 0, 1.76, .1, .74, OAK, 'wood', bev=.035); b.box(0, .08, 0, 1.7, .16, .7, OAK, 'wood', bev=.03)
    for s in (-1, 1): b.box(s*.41, 1.62, .31, .76, 1.86, .05, W, bev=.03); b.box(s*.41, 1.62, .325, .56, 1.62, .045, '#ffe9ee', bev=.03, small=2); b.cyl(s*.1, 1.5, .37, .02, .26, SU, 'metal', 8); b.box(s*.41, .44, .31, .76, .4, .05, W, bev=.03); b.ball(s*.41, .44, .36, .035, SU, 'metal', 10)
def pillow(b): b.ball(0, .18, 0, .3, SU, 'fabric', 20, (1, .58, 1)); [b.ball(math.cos(a)*.11, .335, math.sin(a)*.11, .05, W, 'fabric', 8, (1, .2, 1), small=1) for a in [k/5*2*pi for k in range(5)]]; b.ball(0, .345, 0, .045, CO, 'fabric', 8, (1, .25, 1), small=1)
def curtain(b):
    b.tube([(-1.55, 1.05, .1), (1.55, 1.05, .1)], .032, OAK, 'wood'); [b.ball(s*1.55, 1.05, .1, .06, OAK, 'wood', 12) for s in (-1, 1)]
    for s in (-1, 1):
        n = 14; X = [s*(1.5-i*.052) for i in range(n+1)]; Z = [.09+.045*math.cos(i*1.45) for i in range(n+1)]; k = lambda x, t: s*1.42+(x-s*1.42)*(1-.45*math.sin(min(1, t*1.15)*pi)*.9)
        for i in range(n):
            for j in range(6): t0, t1 = j/6, (j+1)/6; y0, y1 = 1.03-2.15*t0, 1.03-2.15*t1; P = [(k(X[i], t0), y0, Z[i]), (k(X[i], t1), y1, Z[i]), (k(X[i+1], t1), y1, Z[i+1]), (k(X[i+1], t0), y0, Z[i+1])]; P = P if s < 0 else P[::-1]; b.quad(*P, '#8fc6f5' if (i//2) % 2 else '#a9d5fa', 'fabric')
        b.tube([(k(s*1.5, .5), -.08, .12), (k(s*1.15, .5), -.08, .16), (k(s*.77, .5), -.06, .12)], .03, SU, 'fabric')
def nightlamp(b): b.cyl(0, 0, 0, .13, .05, OAK, 'wood', 18); b.cyl(0, .05, 0, .06, .05, OAK, 'wood', 12); b.ball(0, .28, 0, .19, '#fff0b8', 'glow', 20); [b.ball(math.sin(a)*.175*math.cos(t), .28+math.sin(t)*.175, math.cos(a)*.175*math.cos(t), r, '#ffd98a', 'glow', 8) for a, t, r in ((.3, .3, .035), (-.5, -.2, .045), (.1, -.5, .03), (-.3, .6, .03), (1.0, 0, .03))]
def seat(b, w, c, c2):
    legs(b, w, .95, .16, .05, WAL, .14); b.box(0, .27, 0, w-.1, .24, .98, c, 'fabric', bev=.09); cushion(b, 0, .74, -.36, w-.16, .78, .3, c, rx=-.1); [cushion(b, s*(w/2-.13), .48, .02, .27, .52, 1.02, c) for s in (-1, 1)]; n = 2 if w > 2 else 1; ww = (w-.54)/n
    for i in range(n): cushion(b, (i-(n-1)/2)*ww, .45, .08, ww-.02, .2, .8, c2)
def sofa(b): seat(b, 2.6, '#2ba395', '#43bcae'); cushion(b, -.72, .72, -.12, .5, .44, .2, SU, rx=-.3, rz=.12); cushion(b, .74, .72, -.12, .48, .44, .2, CO, rx=-.3, rz=-.1)
def armchair(b): seat(b, 1.2, '#f08a5d', '#ffa77d')
def beanbag(b): b.lathe([(.36, 0), (.53, .16), (.52, .34), (.4, .52), (.2, .68), (.08, .76), (0, .78)], LV, 'fabric', 26, hard=2); b.ball(0, .79, 0, .05, '#8b6ed6', 'fabric', 8); b.lathe([(.535, .17), (.545, .2), (.53, .23)], '#8b6ed6', 'fabric', 26, hard=2)
def table(b): b.box(0, .56, 0, 1.6, .08, .95, OAK, 'wood', bev=.038); b.box(0, .26, 0, 1.3, .05, .7, CR, 'wood', bev=.02); legs(b, 1.6, .95, .53, .05); books_row(b, -.5, -.1, .285, 0, .16, .3, 3)
def tv(b):
    b.box(0, .28, 0, 2, .4, .56, OAK, 'wood', bev=.05); legs(b, 2, .5, .1, .05); [b.box(s*.62, .28, .28, .66, .28, .03, W, bev=.02) for s in (-1, 1)]; b.box(0, .28, .28, .5, .22, .02, DK, bev=.01); b.box(0, .5, 0, .5, .04, .24, DK, bev=.01); b.box(0, .58, -.02, .1, .14, .06, DK, bev=.01); screen(b, 1.86, 1.06, 0, 1.16, 0, 1)
    z = .036; b.ball(.45, 1.3, z, .16, SU, 'screen', 14, (1, 1, .02)); b.quad((-.88, .68, z), (.88, .68, z), (.88, .9, z), (-.88, .84, z), '#3fbf7a', 'screen'); b.quad((-.7, .84, z-.002), (.1, .86, z-.002), (-.2, 1.25, z-.002), (-.35, 1.25, z-.002), '#8d6ff0', 'screen')
def aquarium(b):
    b.box(0, .3, 0, 1.4, .56, .6, OAK, 'wood', bev=.04); [b.box(s*.34, .3, .3, .6, .42, .03, W, bev=.02) for s in (-1, 1)]; b.box(0, .63, 0, 1.36, .1, .56, '#e9d6a5', 'stone', bev=.01)
    for i in range(6): b.ball(-.5+i*.2, .7, .08*(-1)**i, .05, (W, CO, '#b9a2f0')[i % 3], 'stone', 8, small=1)
    for x in (-.45, .1, .48): [b.tube([(x+k*.05, .68, -.08), (x+k*.05+.03, .85, -.06), (x+k*.05-.02, 1.05+.08*k, -.08)], [.018, .015, .004], '#45b36b', 'leaf', 5) for k in range(3)]
    b.cyl(-.08, .68, -.1, .1, .22, '#ff9a6b', 'stone', 10); b.lathe([(.14, 0), (0, .14)], '#e06a4a', 'stone', 10, -.08, .9, -.1)
    for y in (.67, 1.42): b.box(0, y, 0, 1.4, .05, .6, NV, bev=.02)
    b.box(0, 1.33, 0, 1.33, .01, .53, '#bdf0ff', 'glow', bev=0)
def tank(b): b.box(0, 1.02, 0, 1.34, .68, .54, '#9fe0f7', 'glass', bev=.01)
def fish(b): b.ball(0, 0, 0, .055, '#ff8a3d', 'paint', 10, (.6, 1, 1.5)); b.quad((0, 0, -.07), (0, .05, -.14), (0, 0, -.12), (0, -.05, -.14), '#ffb36b', 'paint'); b.quad((0, -.05, -.14), (0, 0, -.12), (0, .05, -.14), (0, 0, -.07), '#ffb36b', 'paint'); [b.ball(s*.028, .015, .045, .012, DK, 'paint', 6) for s in (-1, 1)]
def piano(b):
    b.box(0, .72, -.16, 1.8, 1.4, .46, '#2b2e3f', bev=.05); b.box(0, 1.43, -.14, 1.86, .06, .54, '#2b2e3f', bev=.02); b.box(0, .76, .2, 1.76, .12, .42, '#2b2e3f', bev=.03); [b.box(s*.84, .38, .3, .1, .74, .1, '#2b2e3f', bev=.03) for s in (-1, 1)]; b.box(0, .835, .24, 1.6, .03, .3, W, bev=.005); [b.box(-.75+i*.103, .853, .24, .006, .004, .3, '#9aa2b5', bev=0, small=1) for i in range(1, 15)]; [b.box(-.75+i*.103, .862, .18, .055, .035, .17, '#15161f', bev=.008, small=1) for i in range(1, 15) if i % 7 not in (3, 0)]
    b.box(0, 1.14, .09, .9, .4, .03, W, bev=.01, rx=-.15); [b.box(0, 1.05+i*.07, .115-.01*i, .7, .008, .004, NV, bev=0, rx=-.15, small=1) for i in range(4)]; [b.box(x, .1, .12, .05, .03, .12, SU, 'metal', bev=.01) for x in (-.1, .1)]; b.box(0, .42, .72, .8, .1, .34, CO, 'fabric', bev=.04) if 0 else None
def telescope(b):
    for i in range(3): a = i/3*2*pi+.5; b.tube([(0, .95, 0), (math.sin(a)*.42, 0, math.cos(a)*.42)], [.03, .022], OAK, 'wood')
    b.ball(0, .98, 0, .07, SU, 'metal', 12)
    with b.at(0, 1.12, 0, 0, 1, .95): b.cyl(0, -.42, 0, .1, .9, W, r1=.125, n=20); b.cyl(0, .46, 0, .145, .12, NV, n=20); b.cyl(0, -.5, 0, .06, .12, NV, n=14); b.cyl(0, -.1, 0, .112, .06, SU, 'metal', 20); b.lathe([(.12, .585), (0, .585)], '#9fdcff', 'glass', 18); b.cyl(.0, -.1, -.16, .03, .34, DK, n=10)
def arcade(b):
    b.box(0, .5, 0, .9, 1, .86, '#4a3fb5', bev=.05); b.box(0, 1.45, -.18, .9, .95, .5, '#4a3fb5', bev=.05); b.box(0, 1.98, -.03, .9, .24, .78, '#ff5f9e', bev=.04); b.box(0, 1.98, .37, .74, .15, .02, '#ffe27a', 'glow', bev=.005); b.box(0, 1.04, .22, .84, .1, .5, DK, bev=.03, rx=.18)
    with b.at(0, 1.46, .1, 0, 1, -.16): screen(b, .74, .62, 0, 0, 0, 1); [b.ball(x, y, .036, .035, c, 'screen', 8, (1, 1, .1)) for x, y, c in ((-.2, .12, SU), (0, .04, '#5ff0c8'), (.18, .15, CO), (.05, -.15, W))]
    b.cyl(-.2, 1.07, .3, .014, .13, ST, 'metal', 8); b.ball(-.2, 1.22, .28, .05, CO, 'paint', 12); [b.cyl(.06+i*.13, 1.07-.012*(i % 2), .32-(i % 2)*.08, .042, .03, c, n=12) for i, c in enumerate((SU, TL, '#ff5f9e'))]; [b.box(s*.455, 1.1, .05, .01, 1.5, .1, '#5ff0ff', 'glow', bev=0, small=1) for s in (-1, 1)]; b.box(0, .5, .435, .5, .5, .01, '#332a85', bev=.004); b.box(0, .6, .445, .16, .05, .01, SU, 'glow', bev=0)
def trophycase(b):
    b.box(0, .26, 0, 1.7, .5, .6, WAL, 'wood', bev=.05); [b.box(s*.42, .28, .3, .74, .34, .03, OAK, 'wood', bev=.02) for s in (-1, 1)]; b.box(0, 2.24, 0, 1.7, .12, .6, WAL, 'wood', bev=.04); b.box(0, 1.35, -.28, 1.66, 1.72, .03, '#ffefd0', bev=.01); [b.box(sx*.81, 1.35, sz*.26, .06, 1.72, .06, WAL, 'wood', bev=.015) for sx in (-1, 1) for sz in (-1, 1)]; b.box(0, 1.36, 0, 1.6, .035, .52, '#d7ecff', 'glass', bev=.005); b.box(0, 2.165, 0, 1.5, .02, .3, '#fff3c9', 'glow', bev=0)
def chandelier(b):
    b.cyl(0, -.07, 0, .16, .07, SU, 'metal', 20); b.cyl(0, -.62, 0, .018, .56, SU, 'metal', 8); b.ball(0, -.68, 0, .12, SU, 'metal', 16)
    for i in range(6): a = i/6*2*pi; P = [(math.sin(a)*r, y, math.cos(a)*r) for r, y in ((.08, -.7), (.3, -.86), (.52, -.82), (.62, -.68))]; b.tube(P, .02, SU, 'metal', 6); b.lathe([(.02, 0), (.09, .02), (.075, .05)], SU, 'metal', 12, P[3][0], -.68, P[3][2]); b.ball(P[3][0], -.54, P[3][2], .085, '#fff3c4', 'glow', 12, (1, 1.25, 1)); [b.ball(math.sin(a)*(.2+k*.16), -.96+.03*k, math.cos(a)*(.2+k*.16), .028, '#cfefff', 'glass', 8, (1, 1.5, 1), small=1) for k in range(3)]
    b.ball(0, -.98, 0, .06, '#cfefff', 'glass', 10, (1, 1.6, 1))
def floorlamp(b): b.cyl(0, 0, 0, .24, .06, OAK, 'wood', 22); b.cyl(0, .06, 0, .025, 1.65, OAK, 'wood', 10); b.lathe([(.3, 1.62), (.2, 2.14)], '#ffe6b0', 'fabric', 24); b.lathe([(.19, 2.13), (.29, 1.63)], '#fff2cc', 'fabric', 24); b.ball(0, 1.82, 0, .1, '#fff3c4', 'glow', 12)
def frame(b, w, h, c=OAK, d=.05): [b.box(x, y, d/2, ww, hh, d, c, 'wood', bev=.02) for x, y, ww, hh in ((0, h/2-.035, w, .07), (0, -h/2+.035, w, .07), (w/2-.035, 0, .07, h-.1), (-w/2+.035, 0, .07, h-.1))]
def painting(b):
    frame(b, 1.3, .9); Q = lambda y0, y1, c, z=.02: b.quad((-.6, y0, z), (.6, y0, z), (.6, y1, z), (-.6, y1, z), c); Q(-.4, .4, '#9fdcff'); Q(-.4, -.1, '#3f9fd0', .022); b.ball(.32, .2, .024, .1, '#ffd95a', 'paint', 16, (1, 1, .02)); b.quad((-.6, -.12, .024), (.02, -.12, .024), (-.22, .2, .024), (-.3, .2, .024), '#4f9f7a'); b.quad((-.2, -.12, .026), (.4, -.12, .026), (.12, .1, .026), (.04, .1, .026), '#6bbf86'); b.quad((-.6, -.4, .028), (.6, -.4, .028), (.6, -.27, .028), (-.6, -.22, .028), '#f2dca0'); b.quad((.08, -.24, .03), (.36, -.24, .03), (.3, -.31, .03), (.13, -.31, .03), CO); b.quad((.21, -.22, .03), (.35, -.22, .03), (.21, 0, .03), (.21, 0, .03), W)
def wallshelf(b): b.box(0, -.2, .17, 1.4, .06, .34, OAK, 'wood', bev=.02); [b.box(s*.5, -.25, .1, .05, .1, .2, SU, 'metal', bev=.01) for s in (-1, 1)]; books_row(b, -.62, -.12, -.17, .16, .32, .22, 5); pot2 = b.at(.12, -.17, .17); pot2.__enter__(); pot(b, .08, .13, W); leafy(b, .1, 7, .26, .05); pot2.__exit__(None, None, None); b.ball(.42, -.08, .17, .09, PK, 'paint', 14)
def flowerpot(b):
    pot(b, .12, .18, TL)
    for i, c in enumerate((PK, SU, W, CO, LV)): a = i*1.256; x, z, h = math.sin(a)*.075, math.cos(a)*.075, .3+.035*(i % 3); b.tube([(x*.4, .14, z*.4), (x, h, z)], .008, '#4fa84a', 'leaf', 5); [b.ball(x+math.cos(q)*.032, h+.02, z+math.sin(q)*.032, .026, c, 'fabric', 7, (1, .6, 1)) for q in [k/5*2*pi for k in range(5)]]; b.ball(x, h+.035, z, .018, '#ffb52e' if c != SU else '#d9603a', 'paint', 7)
def globe(b): b.cyl(0, 0, 0, .15, .05, OAK, 'wood', 18); b.tube([(math.sin(a)*.215, .34-math.cos(a)*.215, 0) for a in [i/12*pi-.05 for i in range(13)]], .012, SU, 'metal', 6); b.ball(0, .34, 0, .185, '#4fb0ea', 'paint', 22); [b.ball(math.sin(a)*.12*math.cos(t), .34+math.sin(t)*.12, math.cos(a)*.12*math.cos(t), r, '#6cc067', 'paint', 10, (1, .8, 1)) for a, t, r in ((.2, .4, .085), (.9, -.2, .08), (2.4, .5, .09), (3.6, -.3, .08), (4.8, .3, .085), (5.6, -.6, .07))]
def guitar(b):
    with b.at(0, 0, 0, 0, 1, -.13): b.tube([(-.22, 0, .1), (0, .22, -.0), (.22, 0, .1)], .02, DK, 'metal') ; b.ball(0, .4, 0, .25, '#e8964a', 'wood', 20, (1, .92, .22)); b.ball(0, .7, 0, .19, '#e8964a', 'wood', 20, (1, .92, .28)); b.ball(0, .56, .035, .075, DK, 'paint', 14, (1, 1, .3)); b.box(0, 1.04, .02, .06, .62, .035, WAL, 'wood', bev=.01); b.box(0, 1.4, .0, .11, .2, .03, WAL, 'wood', bev=.02); b.box(0, .33, .06, .16, .03, .02, WAL, 'wood', bev=.005); [b.tube([(x*.014, .33, .072), (x*.012, 1.42, .046)], .0025, W, 'metal', 4, small=1) for x in (-1.5, -.5, .5, 1.5)]
def lantern(b):
    b.cyl(0, -.35, 0, .008, .35, DK, n=6); R = [(math.sin(k*pi/5)*(.4 if k % 2 == 0 else .17), math.cos(k*pi/5)*(.4 if k % 2 == 0 else .17)-.75) for k in range(10)]
    for k in range(10): p, q = R[k], R[(k+1) % 10]; b.quad((0, -.75, .13), (q[0], q[1], 0), (p[0], p[1], 0), (p[0], p[1], 0), CO if k % 2 else '#ff9a5f', 'glow'); b.quad((0, -.75, -.13), (p[0], p[1], 0), (q[0], q[1], 0), (q[0], q[1], 0), CO if k % 2 else '#ff9a5f', 'glow')
    b.tube([(x, y, 0) for x, y in R], .014, SU, 'paint', 6, closed=True); [b.tube([(x, -1.05, 0), (x*1.4, -1.19, 0)], .008, SU, 'fabric', 4) for x in (-.03, 0, .03)]
def led(b): b.box(0, 0, .02, 2.6, .07, .04, W, bev=.01); [b.box(-1.2+i*.2, 0, .045, .18, .04, .012, ('#ff6f9f', '#ffb85a', '#fff07a', '#7af0a8', '#6fd0ff', '#b08cff')[i//2 % 6], 'glow', bev=.004) for i in range(13)]
def petbed(b): b.tube([(math.sin(a)*.47, .15, math.cos(a)*.42) for a in [i/22*2*pi for i in range(22)]], .13, '#ff9f7a', 'fabric', 10, closed=True); b.lathe([(.46, 0), (.46, .1), (0, .13)], CR, 'fabric', 24, hard=2); cushion(b, 0, .3, -.4, .5, .2, .14, '#ffb99c')
def petbowl(b):
    for x, c, f in ((-.18, CO, '#b9793f'), (.18, '#4a9fe0', '#8fdcff')): b.lathe([(.17, 0), (.135, .11), (.115, .11), (.1, .06), (0, .06)], c, 'paint', 20, x, 0, 0); b.lathe([(.108, .085), (0, .1 if f[1] == 'b' else .085)], f, 'paint' if f[1] == 'b' else 'glass', 16, x, 0, 0)
def pettoy(b): b.ball(-.18, .13, .02, .13, '#d4e157', 'fabric', 18); b.tube([(-.18+math.cos(a)*.131, .13+math.sin(a)*.09, .02+math.sin(a)*.095) for a in [i/14*2*pi for i in range(14)]], .009, W, 'fabric', 5, closed=True); b.tube([(.08, .05, .08), (.28, .05, -.04)], .032, CR, 'paint'); [b.ball(x+dx, .055, z+dz, .05, CR, 'paint', 10) for x, z in ((.06, .09), (.3, -.05)) for dx, dz in ((.02, .035), (-.02, -.035))]
def pethouse(b):
    b.box(0, .06, 0, 1.3, .12, 1.3, WAL, 'wood', bev=.03); b.box(0, .55, -.6, 1.16, .9, .06, '#ffd98f', 'wood', bev=.02); [b.box(s*.56, .55, 0, .06, .9, 1.2, '#ffd98f', 'wood', bev=.02) for s in (-1, 1)]; [b.box(s*.43, .55, .57, .3, .9, .06, '#ffd98f', 'wood', bev=.02) for s in (-1, 1)]; b.box(0, .92, .57, .6, .18, .06, '#ffd98f', 'wood', bev=.02); b.quad((-.58, 1, .56), (.58, 1, .56), (0, 1.42, .56), (0, 1.42, .56), '#ffd98f', 'wood'); b.quad((.58, 1, -.62), (-.58, 1, -.62), (0, 1.42, -.62), (0, 1.42, -.62), '#ffd98f', 'wood')
    for s in (-1, 1): b.box(s*.35, 1.21, 0, .86, .09, 1.42, CO, 'tile', bev=.03, rz=-s*.63)
    b.ball(0, 1.12, .58, .07, W, 'paint', 12, (1, .8, .3)); [b.ball(x, 1.2, .58, .03, W, 'paint', 8, (1, 1, .3)) for x in (-.07, 0, .07)]; cushion(b, 0, .2, .02, .96, .16, 1, '#7fc6f2')
def petmat(b): b.box(0, .02, 0, 1.5, .035, 1.1, '#7fd0a8', 'fabric', bev=.016); b.ball(0, .036, .1, .2, W, 'fabric', 16, (1.15, .03, .85)); [b.ball(x, .036, z, .08, W, 'fabric', 12, (1, .05, 1.15)) for x, z in ((-.25, -.12), (-.09, -.23), (.09, -.23), (.25, -.12))]
def cattree(b): b.box(0, .05, 0, 1.1, .1, .9, CR, 'fabric', bev=.04); [b.cyl(x, .1, z, .08, h, '#e3c08f', 'fabric', 14) for x, z, h in ((-.32, -.2, 1.62), (.32, .1, .85), (.3, -.25, 1.2))]; b.box(.28, .98, .02, .56, .08, .62, '#ffb3c6', 'fabric', bev=.035); b.box(-.25, 1.74, -.15, .62, .08, .56, '#ffb3c6', 'fabric', bev=.035); b.tube([(-.25+math.sin(a)*.27, 1.82, -.15+math.cos(a)*.24) for a in [i/16*2*pi for i in range(16)]], .06, '#ff93b0', 'fabric', 8, closed=True); b.box(.24, .32, -.1, .5, .42, .5, '#9fd8f0', 'fabric', bev=.06); b.ball(.24, .32, .16, .13, DK, 'paint', 16, (1, 1, .1)); b.tube([(-.05, 1.7, .1), (-.03, 1.45, .13)], .006, W, 'fabric', 4); b.ball(-.03, 1.4, .13, .06, SU, 'fabric', 10)
def poster(b, w, h, bg): b.box(0, 0, .012, w, h, .02, W, bev=.004); b.box(0, 0, .022, w-.07, h-.07, .008, bg, bev=.002); [b.box(x*(w/2-.07), h/2-.05, .03, .1, .05, .006, '#ffe28a', bev=.001, rz=x*.5) for x in (-1, 1)]
def postcpu(b):
    poster(b, .9, 1.2, '#163a5f'); b.box(0, .12, .032, .5, .5, .02, ST, 'metal', bev=.01); b.box(0, .12, .046, .34, .34, .014, '#eef3fb', 'metal', bev=.008); b.box(0, .12, .055, .2, .05, .004, '#2f86e8', bev=0)
    for i in range(7):
        for s in (-1, 1): t = -.21+i*.07; b.box(t, .12+s*.28, .03, .025, .07, .006, SU, 'metal', bev=0); b.box(s*.28, .12+t, .03, .07, .025, .006, SU, 'metal', bev=0)
    [b.box(-.05+.05*(i % 2), -.32-i*.08, .03, .55-.12*i, .035, .004, ('#5ff0d0', W, '#9fc6ff')[i], bev=0) for i in range(3)]
def postnet(b):
    poster(b, .9, 1.2, '#fff4dc'); b.ball(0, .08, .026, .2, '#4fb0ea', 'paint', 22, (1, 1, .08)); [b.ball(x, y, .036, r, '#6cc067', 'paint', 10, (1, 1, .1)) for x, y, r in ((-.07, .14, .07), (.08, .03, .08), (-.02, -.05, .05))]
    for i in range(5): a = i/5*2*pi+.3; x, y = math.sin(a)*.32, .08+math.cos(a)*.36; b.tube([(math.sin(a)*.2, .08+math.cos(a)*.2, .03), (x, y, .03)], .006, NV, n=4); b.box(x, y, .034, .14, .1, .012, (CO, TL, LV, SU, NV)[i], bev=.004); b.box(x, y, .042, .1, .06, .003, W, bev=0)
    [b.box(0, -.44-i*.06, .03, .5-.16*i, .03, .004, NV, bev=0) for i in range(2)]
def postkey(b):
    poster(b, 1.3, .9, '#6a55c9')
    for r, row in enumerate(((CO, W, W), (SU, W, W), (TL, W, W))):
        for k, c in enumerate(row[:2]): x = -.38+k*.3; y = .24-r*.25; b.box(x, y, .04, .22, .18, .03, '#d6ccff', bev=.02); b.box(x, y+.01, .058, .17, .13, .012, c, bev=.01)
        b.box(.33, .24-r*.25, .03, .36, .05, .004, W, bev=0); b.box(-.23, .24-r*.25, .034, .04, .012, .004, W, bev=0); b.box(-.23, .24-r*.25, .034, .012, .04, .004, W, bev=0)
def stand(b, w): b.box(0, .03, 0, w, .06, .3, WAL, 'wood', bev=.02); b.box(0, .045, .152, w*.5, .035, .004, SU, 'metal', bev=0)
def modelcpu(b):
    stand(b, .48)
    with b.at(0, .28, 0, 0, 1, -.12): b.box(0, 0, 0, .38, .38, .03, '#2f8f5f', bev=.008); b.box(0, 0, .024, .28, .28, .03, ST, 'metal', bev=.012); b.box(0, .02, .041, .16, .03, .003, NV, bev=0); b.box(0, -.04, .041, .1, .018, .003, NV, bev=0); [b.ball(-.15+i*.05, -.15+j*.05, -.018, .012, SU, 'metal', 6, small=1) for i in range(7) for j in range(7)]
def modelgpu(b):
    stand(b, .8); b.box(0, .27, .0, .78, .36, .15, DK, bev=.03); [b.lathe([(.135, 0), (.135, .012), (.12, .012)], '#7af0ff', 'glow', 20, 0, 0, 0) if 0 else None for _ in (0,)]
    for x in (-.2, .2): b.tube([(x+math.cos(a)*.13, .27+math.sin(a)*.13, .078) for a in [i/18*2*pi for i in range(18)]], .011, '#7af0ff' if x < 0 else '#ff7ac0', 'glow', 5, closed=True); b.ball(x, .27, .08, .035, ST, 'metal', 10, (1, 1, .4)); [b.box(x+math.cos(a)*.075, .27+math.sin(a)*.075, .08, .085, .03, .01, '#6b7690', bev=.003, rz=a+.4) for a in [i/7*2*pi for i in range(7)]]
    b.box(-.41, .27, 0, .02, .42, .16, ST, 'metal', bev=.004); b.box(.05, .08, 0, .4, .03, .02, SU, 'metal', bev=.002)
def modelmobo(b):
    stand(b, .66)
    with b.at(0, .39, 0, 0, 1, -.1): b.box(0, 0, 0, .62, .66, .025, '#1f5f4f', bev=.006); b.box(-.06, .14, .025, .17, .17, .025, ST, 'metal', bev=.006); [b.box(.12+i*.045, .14, .028, .025, .3, .035, (NV, DK)[i % 2], bev=.004) for i in range(4)]; [b.box(-.05, -.08-i*.09, .022, .4, .028, .022, (W, DK, W)[i], bev=.004) for i in range(3)]; b.box(-.25, .2, .04, .09, .24, .06, '#4a5470', 'metal', bev=.01); [b.cyl(-.13+i*.05, -.02, .02, .014, .02, SU, 'metal', 8, small=1) for i in range(4)]; b.box(.22, -.2, .025, .1, .1, .02, '#4a5470', 'metal', bev=.006); b.box(-.05, -.31, .02, .4, .008, .006, '#5ff0c8', 'glow', bev=0)
# cúp và huy chương để bày trong tủ kính
def cup(b, c='#ffc93c'): b.box(0, .035, 0, .2, .07, .2, WAL, 'wood', bev=.015); b.lathe([(.07, .07), (.025, .12), (.025, .18), (.09, .24), (.125, .4), (.11, .4), (.08, .26), (0, .22)], c, 'metal', 22); [b.tube([(s*.115, .37, 0), (s*.18, .35, 0), (s*.17, .27, 0), (s*.09, .24, 0)], .013, c, 'metal', 6) for s in (-1, 1)]
def cup2(b): cup(b, '#d5dce8')
def cup3(b): cup(b, '#e59a5f')
def plaque(b): b.box(0, .2, 0, .3, .38, .03, WAL, 'wood', bev=.02, rx=-.18); b.box(0, .21, .02, .2, .26, .01, SU, 'metal', bev=.006, rx=-.18); b.box(0, .03, -.05, .14, .06, .12, WAL, 'wood', bev=.01)
FURN = dict(bed=bed, desk=desk, chair=chair, lamp=lamp, rug=rug, plant=plant, shelf=shelf, pc=pc, wardrobe=wardrobe, sofa=sofa, tv=tv, aquarium=aquarium, piano=piano, telescope=telescope, arcade=arcade, trophycase=trophycase, chandelier=chandelier, laptop=laptop2, monitor=monitor, keymouse=keymouse, books=books, note=note, clock=clock, cube=cube, pillow=pillow, curtain=curtain, nightlamp=nightlamp, rugsq=rugsq, rugturtle=rugturtle, table=table, armchair=armchair, beanbag=beanbag, floorlamp=floorlamp, painting=painting, wallshelf=wallshelf, palm=palm, flowerpot=flowerpot, globe=globe, guitar=guitar, lantern=lantern, led=led, petbed=petbed, petbowl=petbowl, pettoy=pettoy, pethouse=pethouse, petmat=petmat, cattree=cattree, postcpu=postcpu, postnet=postnet, postkey=postkey, modelcpu=modelcpu, modelgpu=modelgpu, modelmobo=modelmobo, x_tank=tank, x_fish=fish, x_cup=cup, x_cup2=cup2, x_cup3=cup3, x_plaque=plaque)
