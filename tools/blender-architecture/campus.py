# Đảo Học đường: cổng, phòng tin học 48 máy, nhà thi đấu; và đồ quảng trường dùng cho cả hai đảo.
from kit import *
from school import poster, clock, base
def logo(b, x, y, z, k=1):   # biểu trưng riêng: con chip bo tròn, ở giữa là hòn đảo có cây dừa
    with b.at(x, y, z, 0, k):
        b.box(0, 0, 0, 1.9, 1.9, .2, 'blue', bev=.12); b.box(0, 0, .08, 1.5, 1.5, .14, 'sky', bev=.08)
        for i in (-.55, 0, .55):
            for g in (-1, 1): b.box(i, g * 1.1, 0, .2, .4, .12, 'gold', 'metal', bev=.03, small=2); b.box(g * 1.1, i, 0, .4, .2, .12, 'gold', 'metal', bev=.03, small=2)
        b.prism([(math.cos(t) * .58, -.42 + math.sin(t) * .32) for t in np.linspace(0, math.pi, 9)], .16, 'yellow', 'paint', 0, 0, .14); b.box(0, -.5, .13, 1.4, .14, .1, 'white', bev=.03, small=2)
        b.tube([(0, -.12, .18), (.05, .15, .18), (.16, .36, .18)], .05, 'wood2', 'wood', 6, small=2)
        for a in (.2, .9, 2.2, 2.9, -.4, 3.6): b.box(.16 + math.cos(a) * .22, .36 + math.sin(a) * .14, .2, .46, .13, .06, 'green', bev=.03, rz=a, small=2)
def gate(b):   # cổng trường: hai trụ ở x ±6,2 (thân ≤ 1,7 m), dầm mái ngói cong, biển chữ do game vẽ ở y 6,1..8,1
    for s in (-1, 1):
        with b.at(s * 6.2, 0, 0):
            b.box(0, .3, 0, 2.9, .6, 2.7, 'stone', 'stone', bev=.08, seg=1); b.box(0, 2.0, 0, 2.3, 2.9, 2.1, 'brick', 'brick', bev=.06, seg=.9); b.box(0, 3.5, 0, 2.6, .22, 2.4, 'white', bev=.05); b.box(0, 5.2, 0, 2.0, 3.3, 1.8, 'cream', 'plaster', bev=.1, seg=.9); b.box(0, 6.95, 0, 2.5, .28, 2.3, 'white', bev=.06)
            with b.at(0, 7.08, 0): b.hip(2.2, 2.0, 1.3, .35, 'terracotta')
            for g in (-1, 1): b.box(0, 2.1, g * 1.06, 1.3, 1.7, .1, 'cream', 'plaster', bev=.04); b.box(0, 2.1, g * 1.1, 1.0, 1.4, .08, 'blue' if s < 0 else 'coral', bev=.03); b.ball(0, 2.1, g * 1.12, .34, 'yellow', n=14, k=(1, 1, .25)); b.box(-.72, 5.2, g * .9, .1, 2.6, .08, 'gold', 'metal', bev=.02, small=1); b.box(.72, 5.2, g * .9, .1, 2.6, .08, 'gold', 'metal', bev=.02, small=1); b.lamp(0, 4.6, g * .9, g)
            b.planter(s * 1.95, 0, .9, 2.2, .7, 0, 'white', ('pink', 'yellow', 'coral'))
    # dầm cong hai lớp, nẹp vàng
    A = np.linspace(-1, 1, 15)
    for i in range(14):
        a, c = A[i], A[i + 1]; x0, x1 = a * 5.3, c * 5.3; y0, y1 = 5.75 + .5 * (1 - a * a), 5.75 + .5 * (1 - c * c)
        for zz, col_, dy, dz in ((0, 'white', 0, .9), (0, 'blue', -.26, 1.05), (0, 'gold', 2.55, 1.0)): b.prism([(x0, y0 + dy), (x1 + .01, y1 + dy), (x1 + .01, y1 + dy + .3), (x0, y0 + dy + .3)], dz, col_, 'metal' if col_ == 'gold' else 'paint', 0, 0, zz)
        b.prism([(x0, y0 + .28), (x1 + .01, y1 + .28), (x1 + .01, y1 + 2.6), (x0, y0 + 2.6)], .5, 'cream', 'plaster')
        for g in (-1, 1): b.quad((x0, y0 + 2.75, g * 1.05), (x1 + .01, y1 + 2.75, g * 1.05), (x1 + .01, y1 + 3.45, 0), (x0, y0 + 3.45, 0), 'terracotta', 'tile') if g > 0 else b.quad((x1 + .01, y1 + 2.75, -1.05), (x0, y0 + 2.75, -1.05), (x0, y0 + 3.45, 0), (x1 + .01, y1 + 3.45, 0), 'terracotta', 'tile')
        b.tube([(x0, y0 + 3.47, 0), (x1, y1 + 3.47, 0)], .13, 'terracotta', 'tile', 6, small=2)
    for g in (-1, 1): logo(b, 0, 10.55, g * .0 + .1 * g, .95) if g > 0 else None
    b.box(0, 9.6, 0, 2.6, .3, .7, 'white', bev=.06); [b.box(q, 10.3, 0, .16, 1.3, .3, 'white', bev=.04) for q in (-1.25, 1.25)]
    for s in (-1, 1):   # cánh cổng sắt mở sát trụ
        with b.at(s * 4.95, 0, 0, s * 1.25):
            for y in (.35, 1.9, 3.0): b.box(-s * 2.3, y, 0, 4.5, .1, .09, 'blue', 'metal', bev=.02)
            for k in range(13 if b.lod < 1 else 6): x = -s * (.2 + k * (.35 if b.lod < 1 else .8)); hh = 3.0 + .5 * math.sin(k / (12 if b.lod < 1 else 5) * math.pi); b.box(x, .25 + hh / 2, 0, .055, hh, .055, 'blue', 'metal', bev=0); b.ball(x, .3 + hh, 0, .07, 'gold', 'metal', 6, small=1)
            for y in (.35 + .75,): [b.tube([(-s * (1.1 + i * 1.2) + math.cos(t) * .3, y + .02 + math.sin(t) * .3, 0) for t in np.linspace(0, 6.283, 11)[:-1]], .035, 'gold', 'metal', 5, small=1, closed=True) for i in range(3)]
# ---------- phòng tin học 26 × 24, cao 4,4, cửa x -2..2 ở mặt trước z=12 ----------
def tin_tuong(b):
    W, D, H = 26, 24, 4.4; wc = dict(color='white', color2='#eef6ff')
    with b.at(-13, 0, 12):
        h = [(1.2, .8, 4.2, 3.2), (4.9, .8, 7.9, 3.2), (11, 0, 15, 3.0), (18.1, .8, 21.1, 3.2), (21.8, .8, 24.8, 3.2)]; b.wall(W, H, .4, h, **wc); [b.window(x0, y0, x1 - x0, y1 - y0, 'navy', nx=3, t=.4) for x0, y0, x1, y1 in h if y0 > 0]
    with b.at(13, 0, -12, math.pi):
        h = [(1.4 + i * 4, 1.5, 4.0 + i * 4, 3.3) for i in range(6)]; b.wall(W, H, .4, h, **wc); [b.window(x0, y0, x1 - x0, y1 - y0, 'navy', t=.4) for x0, y0, x1, y1 in h]; [b.aircon(5 + i * 8, .8, .2) for i in range(3)]
    for x, r in ((13, math.pi / 2), (-13, -math.pi / 2)):
        with b.at(x, 0, 12 if r > 0 else -12, r):
            h = [(1.6 + i * 4.4, 1.2, 4.4 + i * 4.4, 3.3) for i in range(5)]; b.wall(D, H, .4, h, **wc); [b.window(x0, y0, x1 - x0, y1 - y0, 'navy', t=.4) for x0, y0, x1, y1 in h]
            b.box(12, .35, .22, 24, .7, .1, 'blue', bev=.02); b.box(12, .74, .24, 24, .08, .12, 'sky', 'glow', bev=0, small=2)
    for a, e in ((-13, -2.1), (2.1, 13)): b.box((a + e) / 2, .35, 12.22, e - a, .7, .1, 'blue', bev=.02); b.box((a + e) / 2, .74, 12.24, e - a, .08, .12, 'sky', 'glow', bev=0, small=2)
    b.box(0, .35, -12.22, 26, .7, .1, 'blue', bev=.02)
    for x in (-13, 13):
        for z in (-12, 12): b.cyl(x, 0, z, .55, H + .1, 'blue', 'paint', 20)
def tin_sanh(b):   # sảnh vòm kính trước cửa + bậc thềm, cột
    for g in (-1, 1): b.box(g * 2.16, 1.55, 12, .3, 3.1, .6, 'navy', bev=.05); b.column(g * 3.6, 14.2, 3.3, .2, 'white', 'blue')
    b.box(0, 3.12, 12, 4.7, .26, .6, 'navy', bev=.05)
    P = [(math.cos(t) * 4.4, 3.3 + math.sin(t) * .95) for t in np.linspace(math.pi, 0, 13)]
    for (x0, y0), (x1, y1) in zip(P, P[1:]): b.quad((x0, y0, 14.7), (x1, y1, 14.7), (x1, y1, 12.1), (x0, y0, 12.1), 'white', 'paint'); b.quad((x1, y1 - .14, 14.7), (x0, y0 - .14, 14.7), (x0, y0 - .14, 12.1), (x1, y1 - .14, 12.1), 'sky', 'paint'); b.quad((x0, y0 - .14, 14.7), (x1, y1 - .14, 14.7), (x1, y1, 14.7), (x0, y0, 14.7), 'blue', 'paint')
    for g in (-1, 1): b.planter(g * 5.6, 13, 2.2, .7, .5, 0, 'white', ('yellow', 'pink'))
    for g in (-1, 1):   # cửa kính trượt mở
        b.box(g * 2.75, 1.45, 12.32, 1.3, 2.8, .06, 'glass', 'glass', bev=0); b.box(g * 2.75, 2.88, 12.32, 1.36, .08, .1, 'navy', bev=.02); b.box(g * 3.42, 1.45, 12.32, .07, 2.8, .1, 'navy', bev=.02)
def tin_mai(b):   # mái hai tầng: đĩa trắng bo góc, dải sáng xanh, giếng trời, pin mặt trời, chảo thu phát
    with b.at(0, 4.4, 0):
        b.box(0, .2, 0, 27.6, .5, 25.6, 'white', bev=.2, seg=None); b.box(0, .52, 0, 26.6, .16, 24.6, 'blue', bev=.05); b.box(0, .85, -.4, 25, .6, 22.4, 'white', 'plaster', bev=.2)
        b.box(0, .17, 12.83, 26, .1, .06, 'sky', 'glow', bev=0)
        for i in range(4):   # răng cưa lấy sáng
            z = -8.4 + i * 4.6
            with b.at(-3.6, 1.1, z): b.prism([(-1.7, 0), (1.7, 0), (-1.5, 1.75)], 15.5, 'white', 'plaster') if False else None; n = 15.5; b.quad((-n/2, 0, 1.7), (n/2, 0, 1.7), (n/2, 1.7, -1.4), (-n/2, 1.7, -1.4), 'blue', 'paint', 4, 1); b.quad((n/2, 0, -1.6), (-n/2, 0, -1.6), (-n/2, 1.7, -1.4), (n/2, 1.7, -1.4), 'glass2', 'glass', 8, 1); [b.quad(*((g * n/2, 0, 1.7), (g * n/2, 0, -1.6), (g * n/2, 1.7, -1.4), (g * n/2, 1.7, -1.4))[::1], 'white', 'plaster') for g in (-1, 1)]; b.box(0, 1.72, -1.42, n + .3, .16, .24, 'white', bev=.04); [b.box(-n/2 + 1.1 + k * 1.9, .86, .13, 1.7, .05, 3.1, '#27407a', 'metal', bev=.02, rx=.503) for k in range(8)]; [b.box(-n/2 + 1.1 + k * 1.9, .9, .15, .04, .05, 3.0, 'sky', bev=0, rx=.503, small=1) for k in range(8)]
        # tháp chip ở góc đông
        with b.at(9, .9, 6.6):
            b.lathe([(0, 0), (2.7, 0), (2.7, 2.4), (2.4, 2.75), (0, 2.75)], 'cream', 'plaster', 28); b.lathe([(2.74, .8), (2.74, 1.8)], 'glass2', 'glass', 28); b.lathe([(2.72, 2.35), (2.95, 2.35), (2.95, 2.6), (2.7, 2.6)], 'blue', 'paint', 28); b.dome(2.35, 1.5, 'sky', 'glass', 2.75, 24); [b.tube([(math.cos(a) * 2.37 * math.cos(t), 2.75 + 1.52 * math.sin(t), math.sin(a) * 2.37 * math.cos(t)) for t in np.linspace(0, 1.57, 7)], .06, 'white', 'paint', 5, small=1) for a in np.arange(0, 6.28, .785)]; b.cyl(0, 4.2, 0, .08, 1.9, 'white', 'metal', 8); b.ball(0, 6.15, 0, .22, 'coral', 'glow', 10)
        with b.at(9.3, 1.1, -6.5, .7): b.cyl(0, 0, 0, .3, 1.0, 'steel', 'metal', 10); b.lathe([(0, 0), (.7, .12), (1.3, .5), (1.36, .5), (.7, .02), (0, -.1)], 'white', 'metal', 20, 0, 1.2, 0); b.tube([(0, 1.2, 0), (0, 2.1, 0)], .04, 'steel', 'metal', 5, small=2); b.ball(0, 2.1, 0, .1, 'coral', 'paint', 8, small=2)
def tin_noi(b):   # nội thất cố định, gốc tâm nhà; bàn máy đặt riêng
    b.quad((-12.8, .05, 11.8), (12.8, .05, 11.8), (12.8, .05, -11.8), (-12.8, .05, -11.8), '#dbe9f6', 'floor', 14, 14); b.quad((-2.2, .062, 11.6), (-.6, .062, 11.6), (-.6, .062, -8.6), (-2.2, .062, -8.6), 'sky', 'floor', 1, 10); b.quad((5.6, .062, 11), (12.6, .062, 11), (12.6, .062, -9), (5.6, .062, -9), '#f6dfae', 'floor', 5, 10)
    z = -11.7
    b.box(-6.5, 2.2, z, 6.7, 2.3, .1, 'white', bev=.04); [b.box(-6.5, y, z + .04, 6.9, .1, .12, 'steel', 'metal', bev=.02) for y in (1.02, 3.38)]; b.box(-6.5, .98, z + .12, 3, .05, .14, 'steel', 'metal', bev=0, small=1)
    b.box(1.5, 2.4, z, 5.4, 3.1, .1, 'navy', bev=.04); b.box(1.5, 4.05, z + .1, 5.6, .24, .24, 'white', bev=.06)
    b.box(1.5, 3.9, -7, .6, .24, .5, 'white', bev=.06); b.cyl(1.5, 3.85, -6.72, .1, .08, 'sky', 'glow', 10, small=1); b.box(1.5, 4.2, -7, .07, .4, .07, 'steel', bev=0)
    with b.at(-5, 0, -9.4):   # bàn điều khiển giáo viên: hai màn hình, bảng nút
        b.box(0, .4, 0, 3.0, .78, 1.0, 'white', bev=.08); b.box(0, .42, .52, 2.6, .5, .04, 'blue', bev=.03); b.box(0, .82, 0, 3.2, .07, 1.15, 'lightwood', 'wood', bev=.03)
        for x in (-.6, .35): b.box(x, 1.22, -.2, .86, .54, .05, 'black', bev=.02); b.box(x, 1.22, -.17, .78, .46, .01, 'sky', 'glow', bev=0); b.box(x, .93, -.24, .1, .2, .08, 'steel', bev=0)
        b.box(1.15, .9, .05, .6, .12, .5, 'navy', bev=.03, rx=.2); [b.cyl(1.0 + (i % 3) * .15, .93, -.08 + (i // 3) * .14, .045, .06, ('coral', 'yellow', 'green')[i % 3], 'glow', 8, small=1) for i in range(6)]; b.box(-.1, .87, .22, .5, .03, .18, 'white2', bev=.01, small=1)
    with b.at(-12.1, 0, -10.6, math.pi / 2):   # tủ mạng: switch, router
        b.box(0, 1.05, 0, 1.0, 2.1, .9, 'black', bev=.05); b.box(0, 1.05, .46, .86, 1.9, .03, 'dark', bev=.01)
        for i in range(7): b.box(0, .35 + i * .25, .48, .78, .15, .04, 'steel' if i % 2 else 'navy', 'metal', bev=.01, small=2); [b.box(-.3 + k * .1, .35 + i * .25, .505, .04, .04, .01, ('green', 'yellow', 'sky')[(i + k) % 3], 'glow', bev=0, small=1) for k in range(7)]
        for g in (-.3, .3): b.box(g, 2.3, -.1, .03, .4, .03, 'white', bev=0, small=1)
        b.box(0, 2.14, 0, .7, .08, .4, 'white', bev=.03)
    b.box(-12.72, .16, 0, .12, .14, 20, 'white2', bev=.02)   # máng cáp chạy chân tường
    for i in range(6): b.box(-12.4, .16, -6 + i * 2.7 - .55, .7, .1, .14, 'white2', bev=.02, small=1)
    for z in (-6, -.5, 5):   # góc lắp ráp: bàn thợ, thùng máy mở, bo mạch, khay ốc
        with b.at(10.2, 0, z):
            b.box(0, .9, 0, 1.36, .1, 2.86, 'wood', 'wood', bev=.03); b.box(0, .3, 0, 1.1, .06, 2.5, 'lightwood', 'wood', bev=.02); [b.box(x, .45, q, .1, .9, .1, 'blue', 'metal', bev=.02) for x in (-.55, .55) for q in (-1.3, 1.3)]
            with b.at(.05, .95, -.7): b.box(0, .5, -.24, 1.0, 1.0, .04, 'navy', bev=.02); [b.box(g * .48, .5, 0, .04, 1.0, .5, 'navy', bev=.01) for g in (-1, 1)]; b.box(0, .98, 0, 1.0, .04, .5, 'navy', bev=.01); b.box(0, .02, 0, 1.0, .04, .5, 'navy', bev=.01); b.box(-.05, .55, -.2, .66, .7, .03, 'green', bev=0); b.box(-.1, .68, -.12, .2, .2, .14, 'metal', 'metal', bev=.02, small=2); b.lathe([(.09, 0), (.07, .03), (0, .03)], 'sky', 'glow', 10, -.1, .66, -.04, small=1); [b.box(.12 + i * .06, .68, -.15, .025, .3, .08, 'coral', bev=0, small=1) for i in range(4)]; b.box(-.02, .36, -.08, .56, .1, .2, 'black', bev=.02, small=2); b.box(.3, .12, 0, .3, .2, .4, 'steel', bev=.02, small=1)
            b.box(0, .97, .4, .5, .04, .7, 'green', bev=.01, small=2); [b.box(-.14 + i * .14, 1.01, .3 + (i % 2) * .22, .1, .05, .14, ('black', 'gold', 'steel')[i], bev=.01, small=1) for i in range(3)]; b.box(-.32, 1.0, 1.0, .3, .1, .5, 'yellow', bev=.03, small=2); b.cyl(.35, .95, 1.05, .1, .22, 'coral', n=10, small=1); [b.box(.33 + i * .04, 1.25, 1.05, .02, .24, .02, 'steel', 'metal', bev=0, small=1) for i in range(3)]
    with b.at(12.65, 0, 9.4, -math.pi / 2):   # kệ linh kiện
        b.box(0, 1.15, .02, 3.6, 2.3, .05, 'wood', 'wood', bev=0); [b.box(g * 1.77, 1.15, .27, .06, 2.3, .5, 'lightwood', 'wood', bev=.02) for g in (-1, 1)]
        for i in range(5): b.box(0, .06 + i * .54, .27, 3.5, .06, .5, 'lightwood', 'wood', bev=.01); [b.box(-1.4 + k * .56, .26 + i * .54, .28, .46, .3, .38, ('coral', 'sky', 'mint', 'yellow', 'lilac', 'orange')[(i * 2 + k) % 6], bev=.04, small=2) for k in range(6 if i < 4 else 0)]
    for i in range(5):   # tranh linh kiện trên tường tây
        b.box(-12.74, 2.4, -6.2 + i * 3.4, .05, 1.3, 1.9, 'white', bev=.02); b.box(-12.7, 2.45, -6.2 + i * 3.4, .03, 1.0, 1.7, ('sky', 'mint', 'yellow', 'pink', 'lilac')[i], bev=0); b.box(-12.67, 2.45, -6.2 + i * 3.4, .04, .5, .8, ('navy', 'white', 'coral', 'purple', 'teal')[i], bev=.02, small=1)
    for x in (-8.7, 1.7, 9.6):
        for z in (-7, 0, 7): b.box(x, 4.3, z, 2.8, .09, .5, 'lamp', 'glow', bev=.02, small=2)
def tin_ban(b):   # một khối bàn 4 máy: dài 6,4, mặt bàn .76
    b.box(0, .76, 0, 6.4, .07, .92, 'white', bev=.025); b.box(0, .79, 0, 6.42, .02, .94, 'sky', bev=0, small=1)
    for x in (-3.12, 0, 3.12): b.box(x, .37, 0, .07, .72, .84, 'blue', bev=.02)
    b.box(0, .47, -.4, 6.3, .5, .04, 'sky', bev=.01); b.box(0, .66, -.3, 6.2, .06, .14, 'white2', bev=.01, small=1); b.box(0, 1.0, -.44, 6.3, .42, .03, 'mint', 'fabric', bev=.01)
def tin_may(b):   # một máy: gốc giữa màn hình trên mặt sàn; màn sáng vẽ riêng bằng ảnh
    b.box(0, 1.22, -.225, .97, .62, .05, 'black', bev=.02); b.box(0, 1.22, -.262, .6, .36, .05, 'navy', bev=.02, small=2); b.box(0, .92, -.26, .09, .26, .05, 'steel', 'metal', bev=.01, small=2); b.box(0, .8, -.22, .36, .02, .22, 'steel', 'metal', bev=.01, small=2)
    b.box(-.03, .812, .1, .58, .03, .2, 'white', bev=.01, small=2)
    if b.lod < 1:
        for j in range(4): b.box(-.03, .832, .03 + j * .044, .54, .012, .034, 'white2' if j % 2 else 'sky', bev=0)
    b.box(.45, .8, .1, .24, .008, .24, 'purple', 'fabric', bev=0, small=1); b.ball(.45, .81, .1, .055, 'white', n=8, k=(.8, .6, 1.3), small=1)
    b.box(.58, .36, -.1, .24, .54, .54, 'dark', bev=.03, small=2); b.box(.58, .36, .175, .2, .48, .01, 'black', bev=0, small=1); b.cyl(.58, .55, .175, .02, .02, 'green', 'glow', 6, small=1); b.box(.58, .28, .185, .14, .012, .01, 'sky', 'glow', bev=0, small=1)
    # tai nghe treo cạnh màn
    b.tube([(-.62 + math.cos(t) * .11, 1.02 + math.sin(t) * .13, -.12) for t in np.linspace(0, math.pi, 7)], .02, 'coral', n=5, small=1); [b.ball(-.62 + g * .11, .99, -.12, .055, 'dark', n=8, k=(.6, 1.2, 1), small=1) for g in (-1, 1)]; b.box(-.62, .92, -.12, .03, .28, .03, 'steel', bev=0, small=1)
    # ghế xoay: tâm z .85, mặt .5, lưng z 1.1
    b.box(0, .49, .85, .48, .09, .46, 'blue', 'fabric', bev=.04, small=0); b.box(0, .84, 1.09, .46, .5, .07, 'blue', 'fabric', bev=.035); b.cyl(0, .1, .85, .035, .36, 'steel', 'metal', 6, small=2)
    for i in range(5): a = i * 1.2566; b.box(math.sin(a) * .13, .07, .85 + math.cos(a) * .13, .045, .04, .26, 'dark', bev=.01, ry=a, small=1); b.ball(math.sin(a) * .25, .04, .85 + math.cos(a) * .25, .04, 'black', n=6, small=1)
# ---------- nhà thi đấu 36 × 28, cao 9, cửa x -2..2 ----------
def vault(t, w=14.9, h=4.8): return (-math.cos(t) * w, math.sin(t) ** .85 * h)
def thi_tuong(b):
    W, D, H = 36, 28, 9
    for x, z, r, L in ((-18, 14, 0, W), (18, -14, math.pi, W), (18, 14, math.pi / 2, D), (-18, -14, -math.pi / 2, D)):
        front = r == 0
        with b.at(x, 0, z, r):
            n = round(L / 4.5); s = L / n; h = [(i * s + .7, 5.2, i * s + s - .7, 7.8) for i in range(n)]
            if front: h += [(16, 0, 20, 3)] + [(i * s + .7, 1.0, i * s + s - .7, 3.2) for i in range(n) if not 3 <= i <= 4]
            b.wall(L, H, .4, h, 'white', 'plaster', '#f4ead6', seg=2)
            for x0, y0, x1, y1 in h:
                if y0 > 0: b.window(x0, y0, x1 - x0, y1 - y0, 'white', 'glass2', nx=3, t=.4, sill='white' if y0 < 3 else None)
            if front: [b.box((p + q) / 2, .5, .24, q - p, 1.0, .12, 'coral', bev=.02) for p, q in ((0, 15.8), (20.2, 36))]
            else: b.box(L / 2, .5, .24, L, 1.0, .12, 'coral', bev=.02)
            b.box(L / 2, 4.3, .3, L, .7, .24, 'tint' and 'coral', bev=.05); b.box(L / 2, 4.74, .34, L, .14, .3, 'white', bev=.03); b.box(L / 2, 3.86, .34, L, .14, .3, 'white', bev=.03)
            for i in range(n + 1):
                if front and abs(i * s - 18) < 2.4: b.box(i * s, 6.4, .35, .5, 5, .5, 'white', bev=.06); continue
                b.prism([(0, 0), (.95, 0), (.42, 8.7), (0, 8.7)], .5, 'white', 'plaster', 0, 0, 0) if False else b.box(i * s, H / 2, .35, .5, H, .5, 'white', bev=.06)
    for x in (-18, 18):
        for z in (-14, 14): b.box(x, H / 2, z, 1.1, H + .2, 1.1, 'coral', 'plaster', bev=.12)
def thi_mai(b):   # mái vòm lớn chạy dọc trục x, sườn trắng nổi, đầu hồi kính hình quạt
    T = np.linspace(0, math.pi, (21, 13, 9)[b.lod]); L = 18.8
    with b.at(0, 9.05, 0):
        for t0, t1 in zip(T, T[1:]):
            (z0, y0), (z1, y1) = vault(t0), vault(t1); band = min(t0, t1) < .5 or max(t0, t1) > math.pi - .5; b.quad((-L, y0, z0), (-L, y1, z1), (L, y1, z1), (L, y0, z0), 'coral' if band else 'white', 'metal', 1, 8 if b.lod < 1 else 3); b.quad((L, y0 - .2, z0), (L, y1 - .2, z1), (-L, y1 - .2, z1), (-L, y0 - .2, z0), 'cream', 'wood', 1, 4)
        for i in range(9): x = -L + .1 + i * (2 * L - .2) / 8; b.tube([(x, vault(t)[1] + .08, vault(t)[0]) for t in T], .2, 'white' if i % 8 else 'blue', 'paint', 6)
        for g in (-1, 1):
            Q = [vault(t, 14.4, 4.55) for t in T]
            with b.at(g * 17.9, 0, 0, g * math.pi / 2): b.prism([(-z * 1.0, y) for z, y in Q], .16, 'glass2', 'glass'); [b.box(0, 0, .1, .14, .14, .14, 'white') for _ in ()]; [b.tube([(0, .1, .1), (math.cos(a) * 14 * .98, .1 + math.sin(a) ** .9 * 4.3, .1)], .09, 'white', 'paint', 5) for a in np.linspace(.35, math.pi - .35, 7)]; b.tube([(math.cos(a) * 5, .1 + math.sin(a) * 2.2, .1) for a in np.linspace(0, math.pi, 11)], .09, 'white', 'paint', 5); b.box(0, .05, .1, 28.8, .3, .3, 'white', bev=.05)
            b.tube([(-L, .05, g * 14.9), (L, .05, g * 14.9)], .22, 'white', 'paint', 8)
        for x in (-9, 0, 9): b.box(x, 4.95, 0, 4.4, .3, 2.4, 'glass2', 'glass', bev=.05); b.box(x, 4.86, 0, 4.8, .24, 2.8, 'white', bev=.05)
def thi_sanh(b):   # sảnh: hai cột nghiêng, mái đón vểnh, cúp
    b.prism([(-6.4, 0), (6.4, 0), (7.2, .5), (-7.2, .5)], 3.4, 'coral', 'paint', 0, 3.45, 15.7, bev=.08); b.prism([(-6.6, 0), (6.6, 0), (6.7, .12), (-6.7, .12)], 3.6, 'white', 'paint', 0, 3.34, 15.7)
    for g in (-1, 1): b.tube([(g * 4.6, 0, 16.6), (g * 5.9, 3.5, 17)], .2, 'white', 'paint', 10); b.cyl(g * 4.6, 0, 16.6, .4, .25, 'stone', 'stone', 14); b.box(g * 2.15, 1.5, 14, .3, 3.0, .6, 'navy', bev=.05); b.planter(g * 7.6, 15.2, 2.4, .8, .55, 0, 'white', ('coral', 'yellow'))
    b.box(0, 3.05, 14, 4.6, .24, .6, 'navy', bev=.05)
def thi_noi(b):   # khán đài 4 bậc phía bắc + hàng ghế, bàn bóng bàn, dầm đèn; sàn sân vẫn là ảnh của game
    C = ('red', 'blue', 'yellow', 'green')
    for t in range(4):
        z, h = -12.8 + (3 - t) * 1.1, .5 + t * .6; b.box(0, h / 2, z, 29, h, 1.1, 'cream', 'stone', bev=.02, seg=2); b.box(0, h + .005, z + .5, 29, .03, .1, 'coral', bev=0, small=2)
        x = -13.5
        while x <= 13.51: b.box(x, h + .22, z, .86, .1, .56, C[t], bev=.04); b.box(x, h + .46, z - .27, .86, .42, .07, C[t], bev=.03, small=2); b.box(x, h + .09, z, .3, .18, .3, 'steel', bev=0, small=1); x += 2
    b.railing(-14.5, 14.5, -8.75, 0, 1.0, 'white', 'blue', .5)
    for g in (-1, 1):   # bàn bóng bàn
        with b.at(g * 14, 0, 11): b.box(0, .76, 0, 2.74, .06, 1.52, 'blue', bev=.015); b.box(0, .795, 0, 2.7, .005, .03, 'white', bev=0, small=1); b.box(0, .88, 0, .02, .17, 1.7, 'white', bev=0); [b.box(x, .37, q, .07, .74, .07, 'steel', 'metal', bev=.01) for x in (-1.1, 1.1) for q in (-.6, .6)]; b.box(.7, .8, .3, .16, .015, .2, 'red', bev=0, small=1)
    for i in range(7):   # giàn mái gỗ cong
        x = -16.2 + i * 5.4; b.tube([(x, 8.75 + vault(t, 13.6, 4.3)[1], vault(t, 13.6, 4.3)[0]) for t in np.linspace(.05, math.pi - .05, 13)], .22, 'wood', 'wood', 6); 
        if i < 6: [b.box(x + 2.7, 9.6, z, 1.6, .16, .6, 'lamp', 'glow', bev=.03) for z in (-6, 1, 8)]
    for g in (-1, 1): [b.box(g * 17.72, 3.0, z, .08, 1.7, 2.6, c, 'fabric', bev=.02, small=2) for z, c in ((-6, 'yellow'), (7, 'sky'))]
# ---------- quảng trường ----------
def bieu_tuong(b):   # biểu tượng công nghệ trên đài phun: ba dải cong nâng quả cầu đảo
    for i in range(3):
        a = i * 2.0944 + .5; P = []; R = []
        for t in np.linspace(0, 1, 15): r = 2.62 * (1 - t) ** .8 + .95 * math.sin(math.pi * t) * .55 + .72 * t; q = a + t * 1.25; P.append((math.sin(q) * r, .62 + 5.0 * t, math.cos(q) * r)); R.append(.24 - .1 * t)
        b.tube(P, R, ('blue', 'coral', 'yellow')[i], 'paint', 10); b.cyl(P[0][0], .55, P[0][2], .42, .22, 'white', 'stone', 14)
        for k in (4, 7, 10): b.ball(P[k][0] * 1.06, P[k][1], P[k][2] * 1.06, .1, 'lamp', 'glow', 8, small=1)
    b.lathe([(.5, 5.55), (.85, 5.6), (.85, 5.75), (.5, 5.8)], 'white', 'paint', 20)
    b.ball(0, 6.75, 0, 1.12, 'sky', 'paint', 26)
    for x, y, z, r in ((.5, .5, .75, .5), (-.75, .25, .6, .42), (.2, -.45, .95, .36), (.8, .1, -.6, .5), (-.5, .55, -.65, .46), (-.2, -.5, -.9, .4), (-.95, -.25, -.1, .35), (1.0, -.35, .2, .32)):
        v = np.array([x, y, z]); v = v / np.linalg.norm(v) * .98; b.ball(v[0], 6.75 + v[1], v[2], r * .55, 'green', 'paint', 12)
    b.tube([(math.cos(t) * 1.75, 6.75 + math.sin(t) * .5, math.sin(t) * 1.68) for t in np.linspace(0, 2 * math.pi, 33)[:-1]], .07, 'gold', 'metal', 8, closed=True); b.ball(1.75 * math.cos(.7), 6.75 + .5 * math.sin(.7), 1.68 * math.sin(.7), .2, 'coral', 'paint', 12); b.box(1.75 * math.cos(3.6), 6.75 + .5 * math.sin(3.6), 1.68 * math.sin(3.6), .34, .34, .34, 'white', bev=.05, ry=.5)
    b.tube([(0, 7.8, 0), (0, 8.5, 0)], .05, 'white', 'metal', 6); b.prism([(0, 0), (.8, .22), (0, .45)], .05, 'coral', 'fabric', 0, 8.05, 0)
def be_phun(b):   # bồn đài phun: vành ghế đá, gờ, tám trụ thấp có đèn
    b.lathe([(2.95, 0), (2.95, .1), (2.72, .16), (2.72, .5), (2.95, .56), (2.95, .74), (2.5, .76), (2.44, .7), (2.44, .3)], 'cream', 'stone', 40); b.lathe([(2.74, .2), (2.76, .2), (2.76, .44), (2.74, .44)], 'sky', 'paint', 40)
    for i in range(8): a = i * .785 + .39; b.box(math.sin(a) * 2.78, .4, math.cos(a) * 2.78, .5, .8, .46, 'white', 'stone', bev=.06, ry=a); b.ball(math.sin(a) * 2.78, .92, math.cos(a) * 2.78, .15, 'lamp', 'glow', 10, small=2)
def dong_ho(b):   # tháp đồng hồ quảng trường, chân bán kính .55
    b.lathe([(0, 0), (.75, 0), (.75, .2), (.6, .3), (.55, .9), (.3, 1.2), (.22, 1.5), (.2, 3.6), (.34, 3.75), (.34, 3.9), (0, 3.9)], 'blue', 'paint', 20); b.lathe([(.61, .45), (.63, .45), (.6, .75), (.58, .75)], 'gold', 'metal', 20)
    for r in (0, math.pi / 2):
        with b.at(0, 4.65, 0, r): b.box(0, 0, 0, 1.5, 1.5, 1.5 if r == 0 else 1.0, 'white', bev=.14) if r == 0 else None; [clockface(b, g) for g in (-1, 1)]
    with b.at(0, 5.4, 0): b.hip(1.4, 1.4, .8, .3, 'coral')
def clockface(b, g):
    with b.at(0, 0, 0, 0 if g > 0 else math.pi):
        with b.at(0, 0, .74, 0, 1, math.pi / 2): b.lathe([(0, 0), (.62, 0), (.62, .06), (.54, .08), (.54, .05), (0, .05)], 'navy', 'paint', 24); b.lathe([(.54, .055), (0, .055)], 'paper', 'glow', 24)
        for i in range(12): a = i * math.pi / 6; b.box(math.sin(a) * .45, math.cos(a) * .45, .81, .035, .1, .015, 'navy', bev=0, rz=-a, small=1)
        b.box(-.09, .1, .82, .05, .3, .02, 'navy', bev=0, rz=.75, small=2); b.box(.14, .09, .83, .04, .38, .02, 'coral', bev=0, rz=-1.05, small=2)
def bang_tin(b):   # bảng tin điện tử hai mặt 3,4 × 1,9, chữ do game vẽ
    for x in (-1.55, 1.55): b.box(x, .95, 0, .24, 1.9, .3, 'white', bev=.05); b.box(x, .1, 0, .6, .2, .9, 'stone', 'stone', bev=.05)
    b.box(0, 2.25, 0, 3.7, 2.2, .34, 'blue', bev=.14); b.box(0, 3.5, 0, 3.9, .2, .9, 'white', bev=.06); b.box(0, 3.66, 0, 3.2, .14, .6, 'coral', bev=.05); [b.box(0, 2.25, g * .165, 3.35, 1.85, .03, 'black', bev=.01) for g in (-1, 1)]; [b.ball(x, 3.85, 0, .14, 'lamp', 'glow', 10) for x in (-1.2, 0, 1.2)]
GLY = {'I': [(.25, 0, .5, 1)], 'T': [(0, .76, 1, .24), (.36, 0, .28, .8)], 'S': [(0, .76, 1, .24), (0, .4, .28, .5), (0, .4, 1, .22), (.72, 0, .28, .5), (0, 0, 1, .22)], 'L': [(0, 0, .28, 1), (0, 0, .95, .24)], 'A': [(0, 0, .28, .95), (.72, 0, .28, .95), (.1, .76, .8, .24), (.2, .34, .6, .2)], 'N': [(0, 0, .28, 1), (.72, 0, .28, 1)], 'D': [(0, 0, .28, 1), (.1, .78, .72, .22), (.1, 0, .72, .22), (.72, .12, .28, .76)]}
def chu(b):   # chữ nổi IT ISLAND để chụp ảnh, dài ~8,6 m
    b.box(0, .14, 0, 9.4, .28, 1.3, 'white', 'stone', bev=.08); b.box(0, .3, 0, 9.1, .06, 1.0, 'mint', bev=0); C = ('coral', 'yellow', 'green', 'sky', 'purple', 'orange', 'pink', 'blue'); x = -4.3; i = 0
    for ch in 'IT ISLAND':
        if ch == ' ': x += .5; continue
        w = .62 if ch == 'I' else .92
        for (gx, gy, gw, gh) in GLY[ch]: b.box(x + (gx + gw / 2) * w, .33 + (gy + gh / 2) * 1.35, 0, gw * w, gh * 1.35, .46, C[i % 8], bev=.07)
        if ch == 'N': b.box(x + .5 * w, .33 + .675, 0, .27, 1.42, .44, C[i % 8], bev=.06, rz=.38)
        x += w + .15; i += 1
    for g in (-1, 1): b.planter(g * 4.1, .95, .9, .5, .4, 0, 'white', ('pink', 'yellow'))
def bien_chi(b): b.cyl(0, 0, 0, .34, .24, 'stone', 'stone', 12); b.cyl(0, .2, 0, .1, 3.0, 'wood2', 'wood', 10); b.ball(0, 3.3, 0, .2, 'coral', 'paint', 12)   # cột chỉ đường, cánh gắn riêng
def bien_canh(b): b.prism([(-.2, -.19), (1.5, -.19), (1.8, 0), (1.5, .19), (-.2, .19)], .1, 'white', 'tint', bev=.02)   # một cánh chỉ về +x
def flagpole(b): b.lathe([(0, 0), (1.9, 0), (1.9, .25), (1.5, .25), (1.5, .5), (1.1, .5), (1.1, .75), (0, .75)], 'cream', 'stone', 8); b.lathe([(1.92, .05), (1.93, .05), (1.93, .2), (1.92, .2)], 'coral', 'paint', 8); b.cyl(0, .7, 0, .14, 8.6, 'white', 'metal', 10, .08); b.ball(0, 9.35, 0, .18, 'gold', 'metal', 10); [b.planter(math.sin(a) * 1.3, math.cos(a) * 1.3, .5, .4, .3, .5, 'white') for a in (.785, 2.356, 3.927, 5.498)]
def san(b):   # sân trường 60 × 16,5 lát hoa văn: gạch hai màu, vạch xếp hàng, vòng tròn, ô nhảy lò cò
    y = .035; Q = lambda x0, z0, x1, z1, c, dy=0, m='pave', n=1, k=1: b.quad((x0, y + dy, z1), (x1, y + dy, z1), (x1, y + dy, z0), (x0, y + dy, z0), c, m, n, k)
    Q(-30, -8.25, 30, 8.25, '#f0dcb8', 0, 'pave', 30, 8)
    for g in (-1, 1): Q(-30, g * 7.9 - .3, 30, g * 7.9 + .3, 'terracotta', .008, 'pave', 20); Q(g * 29.6 - .3, -8.2, g * 29.6 + .3, 8.2, 'terracotta', .008, 'pave', 1, 6)
    for i in range(12): Q(-29 + i * 5.1, -1.4, -29 + i * 5.1 + 2.4, 1.4, ('#a9d8f0', '#ffd98a')[i % 2], .006)
    if b.lod > 1: return
    for g in (-1, 1):   # hai vòng tròn sinh hoạt
        for r, c in ((4.2, 'white'), (3.9, 'sky' if g < 0 else 'coral'), (2.3, 'white'), (2.1, 'yellow')): b.lathe([(r, y + .012 + (4.3 - r) * .004), (0, y + .012 + (4.3 - r) * .004)], c, 'pave', 36, g * 17, 0, 1.2)
    for i in range(9): Q(-9 + i * 2.2, 3.2, -9 + i * 2.2 + .08, 7.2, 'white', .012, 'floor')
    for i, c in enumerate(('coral', 'yellow', 'mint', 'sky', 'lilac', 'orange', 'pink')): Q(7 + (0 if i % 3 else -.45), -6.8 + i * .8, 7.8 + (0 if i % 3 else .45), -6.05 + i * .8, c, .014, 'floor')
CAMPUS = dict(cong=gate, tin_tuong=tin_tuong, tin_sanh=tin_sanh, tin_mai=tin_mai, tin_noi=tin_noi, tin_ban=tin_ban, tin_may=tin_may, thi_tuong=thi_tuong, thi_mai=thi_mai, thi_sanh=thi_sanh, thi_noi=thi_noi, bieu_tuong=bieu_tuong, be_phun=be_phun, dong_ho=dong_ho, bang_tin=bang_tin, chu=chu, bien_chi=bien_chi, bien_canh=bien_canh, cot_co=flagpole, san=san)
