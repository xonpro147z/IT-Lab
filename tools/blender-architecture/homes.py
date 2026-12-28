# Ngoại thất nhà riêng (2.18): mỗi kiểu gồm thân, mái, cửa, cửa sổ rời để đổi màu riêng. Nền nhà 9 x 7,5 m, mặt trước +z, sàn ở y = 0,5.
# Màu 'tint' (tường, cửa, khung) và 'tinttile' (mái) nhân với màu em chọn.
import math
from kit import B
W, OAK, WAL, CR, NV, TL, CO, SU, PK, LV, GR, DK, ST = '#ffffff', '#d9a066', '#8a5a3a', '#fff1d6', '#33508f', '#2fb5a5', '#ff7a6b', '#ffc53d', '#ff9fbd', '#a78be8', '#58b368', '#2c3550', '#c3cbd9'
pi = math.pi; F = 3.75; S = 4.5   # mặt trước, mặt bên
def base(b, c='#d9cbb8', w=9.6, d=8.1): b.box(0, .25, 0, w, .5, d, c, 'stone', bev=.08); [b.box(0, .16*(3-i)-.08, d/2+.18+i*.34, 2.4+i*.3, .16*(3-i), .36, c, 'stone', bev=.04) for i in range(3)]
def win1(b, x, y, z, w, h, ry=0, arch=False, box=None, round_=False):
    with b.at(x, y, z, ry):
        if round_:
            b.tube([(math.cos(a)*w/2, math.sin(a)*w/2, .05) for a in [i/22*2*pi for i in range(22)]], .08, W, 'tint', 7, closed=True)
            with b.at(0, 0, .02, 0, 1, pi/2): b.lathe([(w/2, 0), (0, 0)], '#bfe6f7', 'glass', 22)
            b.box(0, 0, .05, w, .06, .06, W, 'tint', bev=.01); b.box(0, 0, .05, .06, w, .06, W, 'tint', bev=.01); return
        b.quad((-w/2, -h/2, .03), (w/2, -h/2, .03), (w/2, h/2, .03), (-w/2, h/2, .03), '#bfe6f7', 'glass')
        for px, py, ww, hh in ((0, h/2, w+.2, .12), (0, -h/2, w+.2, .12), (w/2, 0, .12, h), (-w/2, 0, .12, h), (0, 0, .07, h), (0, h*.12, w, .07)): b.box(px, py, .05, ww, hh, .14, W, 'tint', bev=.03)
        b.box(0, -h/2-.1, .14, w+.34, .1, .32, W, 'tint', bev=.03)
        if box: b.box(0, -h/2-.02, .3, w, .24, .26, box, 'wood', bev=.04); [b.ball(-w/2+.14+i*(w-.28)/5, -h/2+.16+.04*(i % 2), .32, .11, (PK, SU, CO, W)[i % 4], 'leaf', 8, small=1) for i in range(6)]; b.box(0, -h/2+.1, .3, w-.08, .1, .22, GR, 'leaf', bev=.04)
def door1(b, w=1.3, h=2.35, arch=True, z=F+.02, glass=True):
    with b.at(0, .5, z):
        b.box(0, h/2, .02, w, h, .1, W, 'tint', bev=.03); [b.box(s*(w/2+.09), h/2+.04, .05, .16, h+.1, .2, W, bev=.04) for s in (-1, 1)]; b.box(0, h+.1, .05, w+.5, .18, .24, W, bev=.05)
        if glass: b.box(0, h*.7, .075, w*.56, h*.32, .03, '#bfe6f7', 'glass', bev=.01); b.box(0, h*.7, .095, .05, h*.32, .02, W, bev=.005)
        b.box(0, h*.28, .075, w*.62, h*.3, .04, W, 'tint', bev=.03); b.ball(w*.36, h*.45, .13, .06, SU, 'metal', 10); b.box(0, .03, .5, 1.3, .05, .7, '#c98a5a', 'fabric', bev=.02)
def slab(b, x, y, z, w, d, ang, t=.22, mat='tinttile', ax='z', col=W):
    with b.at(x, y, z, 0, 1, ang if ax == 'x' else 0, ang if ax == 'z' else 0): b.box(0, 0, 0, w, t, d, col, mat, bev=.06)
def gab(b, w, h, z, y, c=W, mat='tint'): b.quad((-w/2, y, z), (w/2, y, z), (0, y+h, z), (0, y+h, z), c, mat); b.quad((w/2, y, z-.01), (-w/2, y, z-.01), (0, y+h, z-.01), (0, y+h, z-.01), c, mat)
def body(b, h, trim=W, w=9, d=7.5): b.box(0, .5+h/2, 0, w, h, d, W, 'tint', bev=.06, seg=1.5); b.box(0, .62, 0, w+.12, .24, d+.12, trim, bev=.04)
# ---- nhiệt đới: mái lá lớn xoè, hiên cột tre ----
def tropic(b):
    base(b, '#e8d3a4'); body(b, 3, '#c08a4f'); [b.cyl(x, .5, 4.75, .11, 2.75, '#e0b265', 'wood', 12) for x in (-4.3, -1.7, 1.7, 4.3)]; b.box(0, .52, 4.45, 9.4, .1, 1.5, '#c79058', 'wood', bev=.03); [b.railing(x0, x1, 5.05, .55, .75, '#e0b265', '#c08a4f', .5) for x0, x1 in ((-4.3, -1.7), (1.7, 4.3))]
    for x in (-3.2, 3.2): b.box(x, .82, 5.2, 1.6, .3, .34, '#a86f3c', 'wood', bev=.05); [b.ball(x-.6+i*.24, 1.1, 5.2, .15, (CO, SU, PK)[i % 3], 'leaf', 8, small=1) for i in range(6)]
def tropic_roof(b):
    T = 3.45; b.lathe([(6.9, T-.35), (6.6, T-.12), (3.6, T+1.35), (1.7, T+2.7), (0, T+2.9)], W, 'tinttile', 4, a0=pi/4, a1=2*pi+pi/4, hard=.2) if b.lod < 0 else None
    P = lambda k, r: [((-1, -1, 1, 1)[k]*(4.9*r+.0), (-1, 1, 1, -1)[k]*(4.6*r+.2)) for _ in (0,)][0]; L = ((1.16, T-.28), (.72, T+1.0), (.36, T+2.3), (.12, T+2.75))
    for (r0, y0), (r1, y1) in zip(L, L[1:]):
        for k in range(4): a, c, e, f = P(k, r0), P((k+1) % 4, r0), P((k+1) % 4, r1), P(k, r1); b.quad((a[0], y0, a[1]), (c[0], y0, c[1]), (e[0], y1, e[1]), (f[0], y1, f[1]), W, 'tinttile', 4, 2); b.quad((c[0], y0-.14, c[1]), (a[0], y0-.14, a[1]), (f[0], y1-.14, f[1]), (e[0], y1-.14, e[1]), WAL, 'wood')
        for k in range(4): a, f = P(k, r0), P(k, r1); b.tube([(a[0], y0+.03, a[1]), (f[0], y1+.03, f[1])], .13, W, 'tinttile', 7)
    b.ball(0, T+2.95, 0, .26, SU, 'wood', 12)
def tropic_door(b): door1(b)
def tropic_win(b): [win1(b, x, 2.0, F, 1.5, 1.35) for x in (-2.9, 2.9)]; [win1(b, s*S, 2.0, z, 1.3, 1.3, s*pi/2) for s in (-1, 1) for z in (-1.8, 1.6)]; win1(b, 0, 2, -F, 3.4, 1.7, pi)
# ---- nhà gỗ: thân gỗ tròn, mái dốc, ống khói đá ----
def cottage(b):
    base(b, '#b9ac9c'); b.box(0, 2.0, 0, 8.7, 3, 7.2, W, 'tint', bev=.04, seg=1.5)
    for i in range(9): [b.cyl(0, 0, 0, .2, 9.2, W, 'tint', 9) if 0 else b.tube([(-4.6, .68+i*.36, s*F), (4.6, .68+i*.36, s*F)], .19, W, 'tint', 8) for s in (-1, 1)]; [b.tube([(s*S, .68+i*.36, -3.95), (s*S, .68+i*.36, 3.95)], .19, W, 'tint', 8) for s in (-1, 1)]
    [gab(b, 8.6, 3.3, z, 3.6) if 0 else (b.quad((s*S+s*.02, 3.6, -3.7), (s*S+s*.02, 3.6, 3.7), (s*S+s*.02, 6.35, 0), (s*S+s*.02, 6.35, 0), W, 'tint')) for z, s in ((0, -1), (0, 1))]
    b.box(3.1, 3.6, -3.9, 1.15, 6.6, .9, '#a59c94', 'stone', bev=.08); b.box(3.1, 6.95, -3.9, 1.35, .24, 1.1, '#8d857e', 'stone', bev=.05); b.box(-2.9, .75, 4.6, 1.8, .14, .5, OAK, 'wood', bev=.03); [b.box(-2.9+s*.7, .6, 4.6, .12, .3, .4, WAL, 'wood', bev=.02) for s in (-1, 1)]
    [b.cyl(3.0+(i % 3)*.42, .5+.35*(i//3)+0, 4.3, .17, .01, OAK) if 0 else b.tube([(2.6+(i % 3)*.4+.2*(i//3), .7+.33*(i//3), 4.1), (2.6+(i % 3)*.4+.2*(i//3), .7+.33*(i//3), 4.9)], .17, OAK if i % 2 else '#c08a55', 'wood', 9) for i in range(5)]
def cottage_roof(b):
    for s in (-1, 1): slab(b, 0, 4.9, s*2.15, 10.3, 5.35, s*.64, .26, ax='x')
    b.tube([(-5.2, 6.62, 0), (5.2, 6.62, 0)], .2, W, 'tinttile', 8); b.box(0, 4.55, 3.4, 2.0, 1.5, 1.6, CR, bev=.05); [slab(b, sx*.62, 5.6, 3.35, 1.6, 2.1, -sx*.62, .16) for sx in (-1, 1)]
def cottage_door(b): door1(b, 1.35, 2.3)
def cottage_win(b): [win1(b, x, 2.0, F+.16, 1.45, 1.3, box=WAL) for x in (-2.8, 2.8)]; win1(b, 0, 4.6, 4.2, 1.0, .9); [win1(b, s*(S+.16), 2, z, 1.3, 1.25, s*pi/2) for s in (-1, 1) for z in (-1.7, 1.7)]; win1(b, -.8, 2, -F-.16, 3, 1.6, pi)
# ---- kẹo ngọt: hai tầng bo tròn, mái chóp, mây ----
def pastel(b):
    base(b, '#ffe3ee'); b.box(0, 2.15, 0, 9, 3.3, 7.5, W, 'tint', bev=.55); b.box(-1.2, 5.0, -.5, 5.6, 2.7, 5.4, W, 'tint', bev=.5); b.cyl(3.2, .5, 1.9, 1.75, 5.6, W, 'tint', 28); b.lathe([(1.86, 3.5), (1.98, 3.6), (1.98, 3.8), (1.86, 3.9)], W, 'paint', 28, 3.2, 0, 1.9)
    for i in range(15): x = -4.3+i*.44; (b.ball(x, 3.78, 3.55, .26, W, 'paint', 10) if x < 1.4 else None)
    [b.ball(x, y, 3.78, .09, (PK, SU, TL, LV)[i % 4], 'paint', 8, small=1) for i, (x, y) in enumerate(((-3.9, 1.1), (-1.5, 3.1), (-4, 2.9), (-1.35, 1.2), (1.2, 3.2)))]
def pastel_roof(b):
    b.lathe([(2.35, 5.95), (2.2, 6.25), (1.3, 7.6), (.5, 9.0), (0, 9.5)], W, 'tinttile', 28, 3.2, 0, 1.9); b.ball(3.2, 9.6, 1.9, .24, SU, 'metal', 14); b.box(-1.2, 6.5, -.5, 6.2, .5, 6, W, 'tinttile', bev=.24); b.box(-1.2, 6.95, -.5, 5.0, .6, 4.8, W, 'tinttile', bev=.28); b.box(-1.2, 7.4, -.5, 3.4, .5, 3.2, W, 'tinttile', bev=.24); [b.ball(-1.2+math.sin(a)*2.95, 6.5, -.5+math.cos(a)*2.85, .24, W, 'paint', 10) for a in [i/20*2*pi for i in range(20)]] if b.lod < 1 else None; b.box(-1.2, 3.95, .2, 7.2, .35, 7.2, W, 'tinttile', bev=.17)
def pastel_door(b): door1(b, 1.35, 2.3); b.lathe([(1.15, 3.05), (.95, 3.35), (0, 3.6)], W, 'tint', 20, 0, 0, F+.3)
def pastel_win(b): win1(b, -2.7, 2.1, F, 1.5, 1.5, box=PK); [win1(b, x, 5.1, 2.2, 1.15, 1.2) for x in (-2.7, -.2)]; win1(b, 3.2, 2.2, 3.66, 1.0, 1.4); win1(b, 3.2, 4.9, 3.66, 1.1, 1.1, round_=True); [win1(b, -S, 2.1, z, 1.3, 1.4, -pi/2) for z in (-1.7, 1.7)]; win1(b, 0, 2.1, -F, 3.2, 1.7, pi)
# ---- hiện đại: hai khối lệch, kính lớn ----
def modern(b):
    base(b, '#cfd5de'); b.box(0, 2.1, 0, 9, 3.2, 7.5, W, 'tint', bev=.05, seg=1.5); b.box(1.2, 5.05, -.35, 7.4, 2.7, 6.6, W, 'tint', bev=.05, seg=1.5); b.box(-3.1, 2.1, .1, 2.6, 3.15, 7.7, '#b98556', 'wood', bev=.04); b.box(1.2, 3.75, .05, 7.8, .22, 7.9, W, 'paint', bev=.05); [b.box(-4.1+i*.5, 2.1, 3.99, .08, 3.0, .08, '#96683f', 'wood', bev=.02, small=1) for i in range(5)]; b.box(-3.1, 3.95, -.4, 2.5, .5, 6.2, '#d7dde6', bev=.05); [b.ball(-3.9+i*.55, 4.3, 2.1, .32, GR, 'leaf', 9) for i in range(4)]
def modern_roof(b): b.box(1.2, 6.5, -.35, 8.1, .3, 7.3, W, 'tinttile', bev=.06); b.box(1.2, 6.72, -.35, 7.2, .2, 6.4, '#e8ecf2', bev=.04); [b.box(-.4+i*1.65, 6.98, -.6, 1.5, .06, 2.4, '#274a86', 'glass', bev=.02, rx=.2) for i in range(3)]; b.box(0, 3.4, 4.5, 3.4, .16, 1.6, W, 'tinttile', bev=.05)
def modern_door(b): door1(b, 1.5, 2.5, glass=False); b.box(.0, 1.9, F+.12, .14, 1.4, .03, '#bfe6f7', 'glass', bev=0)
def modern_win(b):
    b.quad((1.3, .75, F+.03), (4.2, .75, F+.03), (4.2, 3.4, F+.03), (1.3, 3.4, F+.03), '#bfe6f7', 'glass'); [b.box(1.3+i*.967, 2.08, F+.05, .1, 2.7, .12, W, 'tint', bev=.02) for i in range(4)]; [b.box(2.75, y, F+.05, 3.0, .1, .12, W, 'tint', bev=.02) for y in (.75, 3.4)]
    b.quad((-1.9, 4.1, 2.98), (4.3, 4.1, 2.98), (4.3, 6.1, 2.98), (-1.9, 6.1, 2.98), '#bfe6f7', 'glass'); [b.box(-1.9+i*1.24, 5.1, 3.0, .1, 2.05, .12, W, 'tint', bev=.02) for i in range(6)]; [b.box(1.2, y, 3.0, 6.3, .1, .12, W, 'tint', bev=.02) for y in (4.1, 6.1)]; win1(b, S, 2.1, 0, 3, 1.8, pi/2); win1(b, 0, 2.1, -F, 5, 2, pi)
# ---- công nghệ: khối bo góc, viền sáng, chảo vệ tinh, màn hình ----
def tech(b):
    base(b, '#8a97b5'); b.box(0, 2.25, 0, 9, 3.5, 7.5, W, 'tint', bev=.35); b.box(0, 5.2, -.3, 6.4, 2.6, 5.6, W, 'tint', bev=.35); b.box(0, 4.05, 0, 9.1, .16, 7.6, '#5ff0ff', 'glow', bev=.05); b.box(0, .66, 0, 9.06, .1, 7.56, '#5ff0ff', 'glow', bev=.02)
    for s in (-1, 1): b.box(s*4.1, 2.25, F, .5, 3.4, .3, NV, 'metal', bev=.08); [b.box(s*4.1, 1.1+i*.5, F+.16, .3, .12, .02, ('#5ff0ff', '#ff7ac0', '#7af0a8')[i % 3], 'glow', bev=0) for i in range(5)]
    b.box(-2.55, 2.55, F+.08, 2.1, 1.5, .12, DK, bev=.04); b.quad((-3.5, 1.88, F+.15), (-1.6, 1.88, F+.15), (-1.6, 3.22, F+.15), (-3.5, 3.22, F+.15), '#214a9c', 'screen'); [b.box(-3.2+.12*(i % 2), 3.0-i*.2, F+.16, (.9, 1.3, .7, 1.1, .5)[i], .07, .01, ('#5ff0c8', '#ffd86b', '#ff9fc6', '#9fd0ff', '#5ff0c8')[i], 'screen', bev=0) for i in range(5)]
def tech_roof(b):
    b.box(0, 6.7, -.3, 6.9, .45, 6.1, W, 'tinttile', bev=.2); b.box(0, 4.22, 0, 9.4, .26, 7.9, W, 'tinttile', bev=.12); b.cyl(1.9, 6.9, -1, .1, .7, ST, 'metal', 10)
    with b.at(1.9, 7.75, -.9, .5, 1, .8): b.lathe([(0, 0), (.4, .06), (.75, .24), (.95, .5), (.9, .5), (.7, .28), (0, .06)], W, 'paint', 24); b.cyl(0, .05, 0, .03, .55, ST, 'metal', 8); b.ball(0, .62, 0, .08, CO, 'glow', 10)
    b.cyl(-2, 6.9, -1.2, .05, 1.9, ST, 'metal', 8); b.ball(-2, 8.85, -1.2, .12, '#ff5f7a', 'glow', 10); [b.box(-.5+i*.0, 6.98, .9-i*1.3, 2.6, .05, 1.1, '#274a86', 'glass', bev=.02, rx=.1) for i in range(2)]
def tech_door(b): door1(b, 1.6, 2.5, glass=False); b.box(0, 1.75, F+.14, .1, 2.3, .02, '#5ff0ff', 'glow', bev=0); b.box(1.15, 1.7, F+.1, .26, .4, .06, DK, bev=.03); b.box(1.15, 1.74, F+.135, .18, .2, .01, '#7af0a8', 'glow', bev=0)
def tech_win(b): win1(b, 2.6, 2.4, F, 1.5, 1.5, round_=True); [win1(b, x, 5.3, 2.5, 1.3, 1.3, round_=True) for x in (-1.8, 0, 1.8)]; [win1(b, s*S, 2.3, z, 1.4, 1.4, s*pi/2, round_=True) for s in (-1, 1) for z in (-1.8, 1.6)]; win1(b, 0, 2.2, -F, 4, 1.8, pi)
# ---- nhà trên cây: thân cây lớn, nhà sàn gỗ, tán lá ----
def tree(b):
    base(b, '#a9c98a', 9.2, 7.7); b.lathe([(2.9, .4), (2.3, 1.1), (1.95, 2.4), (2.0, 3.6), (2.5, 4.5)], '#9a6a42', 'wood', 14, 0, 0, -.4)
    for i in range(7): a = i/7*2*pi+.3; (b.tube([(math.sin(a)*1.7, 1.5, math.cos(a)*1.7-.4), (math.sin(a)*3.0, .75, math.cos(a)*2.7-.4), (math.sin(a)*3.9, .45, math.cos(a)*3.2-.4)], [.62, .4, .12], '#8d5f3a', 'wood', 8) if abs(math.sin(a)) > .3 or math.cos(a) < 0 else None)
    b.cyl(0, 4.35, 0, 4.5, .28, '#c08a55', 'wood', 28); b.box(.2, 6.0, -.5, 5.6, 3, 4.8, W, 'tint', bev=.06, seg=1.5); [b.box(.2+x*2.8, 6, -.5+z*2.4, .3, 3.1, .3, WAL, 'wood', bev=.05) for x in (-1, 1) for z in (-1, 1)]
    for i in range(22):
        a = i/22*2*pi; b.cyl(math.sin(a)*4.3, 4.6, math.cos(a)*4.3, .05, .85, '#e0b265', 'wood', 7, small=1 if i % 2 else 0)
    b.tube([(math.sin(a)*4.3, 5.45, math.cos(a)*4.3) for a in [i/30*2*pi for i in range(30)]], .07, OAK, 'wood', 7, closed=True)
    for i in range(12): t = i/11; a = 1.15+t*1.45; b.box(math.sin(a)*4.6*(1-.0*t), .75+t*3.55, math.cos(a)*4.35, 1.3, .12, .6, OAK, 'wood', bev=.03, ry=a+pi/2)
    [b.ball(x, y, z, r, c, 'leaf', 12, (1, .78, 1)) for x, y, z, r, c in ((-3.6, 7.6, -2.0, 1.9, '#58ae4c'), (3.9, 7.4, -2.4, 1.8, '#6cc257'), (-3.0, 9.3, -2.6, 1.7, '#7fd063'), (3.0, 9.4, -2.6, 1.8, '#5fb551'), (0, 9.6, -3.2, 2.1, '#6cc257'))]
def tree_roof(b):
    for s in (-1, 1): slab(b, .2+s*1.72, 8.35, -.5, 4.15, 6.2, -s*.62, .24)
    b.tube([(.2, 9.6, -3.65), (.2, 9.6, 2.65)], .17, W, 'tinttile', 8); b.quad((-2.6, 7.45, 1.92), (3.0, 7.45, 1.92), (.2, 9.45, 1.92), (.2, 9.45, 1.92), CR, 'wood'); b.quad((3.0, 7.45, -2.92), (-2.6, 7.45, -2.92), (.2, 9.45, -2.92), (.2, 9.45, -2.92), CR, 'wood')
def tree_door(b):
    with b.at(0, 0, -2.15): door1(b, 1.5, 2.1, glass=True)
    b.lathe([(1.3, 0), (1.3, .0)], W, 'tint', 8) if 0 else None
    with b.at(.2, 4.12, -1.82): door1(b, 1.2, 2.1)
def tree_win(b): [win1(b, .2+x, 6.1, 1.9, 1.05, 1.1, box=WAL) for x in (-1.75, 1.75)]; win1(b, .2, 8.4, 1.95, .8, .8, round_=True); [win1(b, .2+s*2.8, 6.1, -.6, 1.6, 1.3, s*pi/2) for s in (-1, 1)]; win1(b, .2, 6.1, -2.9, 2.2, 1.3, pi)
# ---- chi tiết rời ----
def bal(b, c, m, thin):   # ban công trên cửa, sàn ở y = 0
    b.box(0, 0, .7, 3.2, .18, 1.5, OAK if m == 'wood' else W, m if m == 'wood' else 'paint', bev=.04); [b.box(s*1.2, -.28, .5, .14, .5, .9, WAL if m == 'wood' else ST, 'wood' if m == 'wood' else 'metal', bev=.04, rx=.6) for s in (-1, 1)]; b.railing(-1.55, 1.55, 1.4, .09, .8, c, 'wood', thin)
    for s in (-1, 1): b.railing(.05, 1.4, s*1.55, .09, .8, c, 'wood', thin, 'z')
def balcony1(b): bal(b, OAK, 'wood', .34)
def balcony2(b): bal(b, W, 'metal', .2); [b.ball(-1.2+i*.4, .5, 1.5, .13, (PK, W, CO)[i % 3], 'leaf', 8, small=1) for i in range(7)]
def fence1(b): [b.box(-.8+i*.32, .42, 0, .2, .84, .06, W, bev=.03) for i in range(6)]; [b.quad((-.9+i*.32, .84, .03), (-.7+i*.32, .84, .03), (-.8+i*.32, .97, .03), (-.8+i*.32, .97, .03), W) for i in range(6)]; [b.box(0, y, -.05, 1.92, .1, .05, W, bev=.02) for y in (.28, .62)]
def fence3(b): [b.cyl(-.84+i*.21, 0, 0, .075, .95+.08*(i % 2), '#d8c26a' if i % 2 else '#c4b257', 'wood', 9) for i in range(9)]; [b.tube([(-.95, y, .08), (.95, y, .08)], .04, '#a8913f', 'wood', 6) for y in (.35, .75)]
def garden1(b): b.box(0, .1, 0, 2.6, .2, 1.2, '#8a5f3c', 'stone', bev=.05); [(b.tube([(x, .15, z), (x, .55+.1*(k % 2), z)], .02, '#3f8f3c', 'leaf', 5), b.ball(x, .62+.1*(k % 2), z, .14, ('#ef4a6a', '#ff8fb0', W)[k % 3], 'leaf', 10), b.ball(x, .3, z, .15, '#4fa84a', 'leaf', 8, small=1)) for k, (x, z) in enumerate([(-1+i*.4, -.25+.5*(i % 2)) for i in range(6)])]
def garden2(b):
    b.box(0, .1, 0, 2.6, .2, 1.0, '#8a5f3c', 'stone', bev=.05)
    for k in range(5):
        x, h = -1+k*.5, 1.15+.22*(k % 2); b.tube([(x, .15, 0), (x, h, .03)], .032, '#4a9a40', 'leaf', 6); [b.quad((x, h*.5+.12*s, 0), (x+s*.3, h*.5+.2, .06), (x+s*.34, h*.5+.1, .1), (x, h*.5, .02), '#5cb14c', 'leaf') for s in (-1, 1)]
        with b.at(x, h, .06, 0, 1, .25): [b.ball(math.cos(q)*.17, math.sin(q)*.17, 0, .085, SU, 'leaf', 7, (1, 1, .4)) for q in [i/9*2*pi for i in range(9)]]; b.ball(0, 0, .02, .12, '#7a4a24', 'leaf', 12, (1, 1, .5))
def garden3(b): b.box(0, .12, 0, 2.6, .24, 1.3, '#a9764a', 'wood', bev=.04); b.box(0, .22, 0, 2.44, .08, 1.14, '#6e4a30', 'stone', bev=.02); [b.ball(-1+i*.5, .36, -.3, .17, '#8ccb55', 'leaf', 10, (1, .8, 1)) for i in range(5)]; [(b.ball(-1+i*.4, .3, .28, .09, '#ff8a3d', 'leaf', 8), b.tube([(-1+i*.4, .34, .28), (-1.04+i*.4, .52, .28)], .02, '#4fa84a', 'leaf', 4)) for i in range(6)]
def garden4(b): [b.ball(x, r*.5, z, r, c, 'stone', 10, (1.2, .8, 1)) for x, z, r, c in ((-.9, 0, .35, '#b5b0aa'), (-.45, .3, .2, '#cfc9c0'), (.95, -.1, .28, '#a8a39d'))]; [(b.lathe([(.09, 0), (.07, h*.7), (0, h*.72)], CR, 'plaster', 12, x, 0, z), b.lathe([(r, h*.62), (r*.85, h*.85), (r*.4, h), (0, h*1.03)], c, 'leaf', 18, x, 0, z, hard=2), [b.ball(x+math.sin(a)*r*.62, h*.88, z+math.cos(a)*r*.62, .045, W, 'leaf', 6, small=1) for a in (0, 1.6, 3.2, 4.7)]) for x, z, h, r, c in ((0, 0, .8, .34, CO), (.45, .3, .5, .22, '#ff9f5a'), (-.2, .45, .36, .16, PK))]
def lamp1(b): b.cyl(0, 0, 0, .07, 2.0, WAL, 'wood', 10); b.tube([(0, 1.95, 0), (.0, 2.1, .2), (0, 2.05, .42)], .04, WAL, 'wood', 7); b.ball(0, 1.72, .42, .24, CO, 'glow', 16, (1, .85, 1)); [b.cyl(0, y, .42, .11, .06, SU, 'metal', 12) for y in (1.48, 1.9)]
def lamp2(b): b.lathe([(.12, 0), (.09, .7), (0, .72)], CR, 'plaster', 14); b.lathe([(.36, .6), (.32, .8), (.18, .96), (0, 1.0)], '#ffd98a', 'glow', 20, hard=2)
def lamp3(b): b.cyl(0, 0, 0, .16, .14, NV, 'metal', 14); b.cyl(0, .14, 0, .05, 2.0, NV, 'metal', 10); b.box(0, 2.35, 0, .3, .4, .3, '#fff0c0', 'glow', bev=.04); b.lathe([(.28, 2.55), (0, 2.8)], NV, 'metal', 4, a0=pi/4, a1=2*pi+pi/4)
def path1(b): b.lathe([(.5, 0), (.48, .07), (0, .08)], '#c9c2b6', 'stone', 9)
def path2(b): b.cyl(0, 0, 0, .46, .08, '#c08a55', 'wood', 18); b.lathe([(.36, .083), (.3, .083)], '#8a5a34', 'wood', 18); b.lathe([(.18, .083), (.13, .083)], '#8a5a34', 'wood', 14)
def path3(b): [b.ball(math.sin(i*2.4)*.13*math.sqrt(i), .02, math.cos(i*2.4)*.13*math.sqrt(i), .09, ('#ffffff', '#ece6da', '#f7f2e8')[i % 3], 'stone', 6, (1, .5, 1), small=1 if i % 2 else 0) for i in range(16)]
HOMES = {}
for s in ('tropic', 'cottage', 'pastel', 'modern', 'tech', 'tree'):
    for p in ('', '_roof', '_door', '_win'): HOMES['h_'+s+p] = globals()[s+p]
for n in ('balcony1', 'balcony2', 'fence1', 'fence3', 'garden1', 'garden2', 'garden3', 'garden4', 'lamp1', 'lamp2', 'lamp3', 'path1', 'path2', 'path3'): HOMES['e_'+n] = globals()[n]
