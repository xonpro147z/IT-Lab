# Đảo chính: thư viện ôn luyện, đấu trường, tủ đồ, bảng vàng, sân khấu, nhà trò chơi, ba cổng trò chơi, nhà riêng, cầu, bến câu.
from kit import *
from campus import logo
def study(b):   # thư viện: sảnh gỗ kính cong, mái là một cuốn sách mở. Game phóng 0,74; thân trong bán kính 8,6
    b.lathe([(0, 0), (8.6, 0), (8.6, .22), (8.2, .24), (8.2, .46), (0, .46)], 'cream', 'stone', 40); b.stairs(0, 10.2, 4.6, 3, .155, .5, 'stone')
    A = np.linspace(-2.35, 2.35, 12) + math.pi   # vách sau và hai bên: vòng cung panel gỗ + kính cao
    for a, c in zip(A, A[1:]):
        m = (a + c) / 2; w = 2 * 7.2 * math.sin((c - a) / 2)
        with b.at(math.sin(m) * 7.2, .46, math.cos(m) * 7.2, m): b.box(0, .5, 0, w, 1.0, .34, 'wood', 'wood', bev=.03); b.box(0, 2.9, 0, w - .22, 3.8, .1, 'glass2', 'glass', bev=.02); b.box(-w / 2, 2.6, 0, .26, 5.2, .42, 'lightwood', 'wood', bev=.05); [b.box(0, y, .03, w, .09, .16, 'lightwood', 'wood', bev=.02, small=2) for y in (2.2, 3.5)]; b.box(0, 5.0, 0, w + .02, .5, .4, 'cream', bev=.05)
    for s in (-1, 1):   # mặt trước: hai mảng kính lớn, cột sách
        with b.at(s * 3.75, .46, 5.75, s * .22): b.box(0, .4, 0, 4.0, .8, .4, 'wood', 'wood', bev=.04); b.box(0, 2.7, 0, 3.8, 3.9, .1, 'glass2', 'glass', bev=.02); [b.box(x, 2.7, .02, .12, 3.9, .2, 'lightwood', 'wood', bev=.03) for x in (-1.9, -.63, .63, 1.9)]; b.box(0, 3.4, .03, 3.9, .1, .18, 'lightwood', 'wood', bev=.02, small=2); b.box(0, 4.9, 0, 4.2, .6, .5, 'cream', bev=.06)
        for i, (c, h, w) in enumerate((('red', 5.0, .62), ('blue', 4.55, .5), ('yellow', 5.25, .56))): x = s * (6.35 + (i - 1) * .58 * 1); b.box(x, .46 + h / 2, 5.0 - i * .25, w, h, 1.25, c, bev=.07); b.box(x, .46 + h / 2, 5.0 - i * .25 - .03, w - .16, h + .06, 1.18, 'paper', bev=.02, small=2); [b.box(x, .46 + h * q, 5.0 - i * .25 + .62, w + .02, .1, .06, 'gold', 'metal', bev=.02, small=2) for q in (.16, .84)]
        with b.at(s * 3.6, .46, 6.7, s * .15): b.bookcase(0, 0, 2.4, 1.5, .4, rows=3); b.box(0, 1.62, .2, 2.6, .08, .5, 'wood', 'wood', bev=.02)
        b.planter(s * 2.0, 8.0, 1.0, .8, .6, .0, 'white', ('pink', 'yellow')); b.lamp(s * 1.75, 3.3, 6.0)
    b.box(0, 2.15, 5.9, 3.3, 3.5, .3, 'lightwood', 'wood', bev=.06); [b.box(s * .72, 2.05, 6.02, 1.36, 3.1, .12, 'teal', 'wood', bev=.03) for s in (-1, 1)]; [b.box(s * .72, 2.4, 6.1, .95, 2.0, .06, 'glass', 'glass', bev=.02) for s in (-1, 1)]; [b.box(s * .16, 1.9, 6.14, .08, .6, .1, 'gold', 'metal', bev=.02, small=2) for s in (-1, 1)]; b.box(0, 5.35, 7.2, 5.6, .24, 3.0, 'lightwood', 'wood', bev=.06); [b.column(s * 2.5, 8.35, 4.8, .17, 'lightwood', 'stone', .46) for s in (-1, 1)]
    # mái sách mở: hai cánh cong, bìa xanh, ruột giấy nhiều lớp, dây đánh dấu
    n = (12, 7, 4)[b.lod]; Q = [(x, 6.6 + 2.6 * math.sin(min(1, x / 9.4) * 2.1) ** 1 * (1 - .32 * x / 9.4) - .25 * (x < .1)) for x in np.linspace(0, 9.3, n + 1)]
    for s in (-1, 1):
        for lay, (dy, zz, c, m) in enumerate(((-.55, 8.7, 'blue', 'paint'), (-.32, 8.2, 'paper', 'paint'), (-.12, 8.0, 'cream', 'paint'), (.1, 7.8, 'paper', 'paint'))):
            if b.lod and lay in (1, 2): continue
            for (x0, y0), (x1, y1) in zip(Q, Q[1:]): t = .24 if lay == 0 else .2; xs = 1 if lay == 0 else .955; b.box(s * (x0 + x1) / 2 * xs, (y0 + y1) / 2 + dy, -.3, math.hypot(x1 - x0, y1 - y0) * xs + .06, t, zz * 2, c, m, bev=.03, rz=s * math.atan2(y1 - y0, x1 - x0))
        for j in range(5):   # dòng chữ trên trang
            for (x0, y0), (x1, y1) in list(zip(Q, Q[1:]))[2:-2 if b.lod < 1 else None]: b.box(s * (x0 + x1) / 2 * .955, (y0 + y1) / 2 + .23, -5.5 + j * 2.6, math.hypot(x1 - x0, y1 - y0), .05, .3, 'sky' if j % 2 else 'lilac', bev=0, rz=s * math.atan2(y1 - y0, x1 - x0), small=1)
        b.box(s * 8.4, 5.9, -.3, .4, 1.3, 11, 'lightwood', 'wood', bev=.05) if False else None
    b.tube([(0, 6.35, 8.2), (0, 6.2, 9.0), (.1, 5.6, 9.15)], .16, 'red', 'fabric', 8, small=2); b.box(0, 6.3, -.3, 1.0, .5, 17.3, 'navy', bev=.12)
    for s in (-1, 1): [b.tube([(s * 5.4, 5.3, z), (s * 6.6, 7.6, z)], .13, 'lightwood', 'wood', 7) for z in (-4.5, 0, 4.2)]
    b.lathe([(0, 5.2), (7.3, 5.2), (7.5, 5.35), (7.3, 5.6), (0, 5.9)], 'cream', 'plaster', 36)
G0, G1 = math.pi / 2 + .36, math.pi * 2.5 - .36   # khe cổng đấu trường ở phía +x
def arena(b):   # sân vận động tri thức: ba tầng ghế nhiều màu, tường ngoài kính, mái cánh trên khung trắng, ba màn hình lớn
    n = 60; b.lathe([(12.3, 0), (12.3, 1.0), (12.55, 1.08), (12.55, .95), (13.6, .95), (13.6, 1.75), (15.3, 1.75), (15.3, 2.6), (17.0, 2.6), (17.0, 3.45), (18.5, 3.45)][::-1], 'cream', 'stone', n, a0=G0, a1=G1); b.lathe([(18.8, 0), (18.8, .8), (18.6, .9), (18.6, 3.5), (18.85, 3.55), (18.85, 4.0), (18.4, 4.0), (18.4, 3.4)], 'white', 'plaster', n, a0=G0, a1=G1); b.lathe([(12.24, .82), (12.24, .2)], 'blue', 'paint', n, a0=G0, a1=G1); b.lathe([(18.68, 1.2), (18.68, 3.1)], 'glass2', 'glass', n, a0=G0, a1=G1)
    C = ('coral', 'yellow', 'blue')
    for i, (r, y, k) in enumerate(((14.4, 1.75, 46), (16.1, 2.6, 52), (17.7, 3.45, 58))):
        if b.lod: b.lathe([(r - .2, y + .42), (r + .2, y + .42), (r + .3, y + .85), (r + .36, y + .85), (r + .36, y)][::-1], C[i], 'paint', n, a0=G0 + .05, a1=G1 - .05); continue
        for a in np.linspace(G0 + .06, G1 - .06, k): 
            with b.at(math.sin(a) * r, y, math.cos(a) * r, a): b.box(0, .4, -.05, .72, .1, .5, C[(i + (int(a * 5) % 9 == 0)) % 3], bev=.0); b.box(0, .66, .22, .72, .46, .08, C[(i + (int(a * 5) % 9 == 0)) % 3], bev=0)
    for a in np.linspace(G0 + .02, G1 - .02, 17 if b.lod < 2 else 9):   # cột và tay đỡ mái
        with b.at(math.sin(a) * 18.7, 0, math.cos(a) * 18.7, a): b.tube([(0, 0, .3), (0, 4.6, .35), (0, 6.9, -.6), (0, 7.35, -3.6)], [.24, .2, .17, .1], 'white', 'metal', 8); b.box(0, .3, .3, .8, .6, .8, 'stone', 'stone', bev=.08, small=2)
    M = (G0 + .5, G1 - .5); b.lathe([(18.7, 6.72), (15.0, 7.42), (15.0, 7.2), (18.7, 6.5), (18.7, 6.72)], 'coral', 'fabric', n, a0=M[0], a1=M[1], hard=.2); b.lathe([(18.6, 6.6), (18.95, 6.7), (18.95, 7.0), (18.6, 7.05)], 'white', 'paint', n, a0=M[0], a1=M[1]); b.lathe([(15.05, 7.36), (14.9, 7.36), (14.9, 7.56), (15.05, 7.56)], 'yellow', 'paint', n, a0=M[0], a1=M[1])
    for a in (math.pi * 1.5, math.pi * 1.5 - 1.25, math.pi * 1.5 + 1.25):   # màn hình lớn
        with b.at(math.sin(a) * 14.8, 0, math.cos(a) * 14.8, a + math.pi):
            b.box(0, 5.4, 0, 5.4, 2.7, .3, 'navy', bev=.12); b.box(0, 5.4, .16, 5.0, 2.3, .04, '#3a62d8', 'glow', bev=0); [b.box(-1.75 + i * .7, 4.75 + h / 2, .2, .42, h, .04, c, 'glow', bev=0, small=2) for i, (h, c) in enumerate(((.6, 'coral'), (1.0, 'yellow'), (1.5, 'green')))]; b.box(1.15, 5.8, .2, 1.8, .22, .04, 'white', 'glow', bev=0, small=2); b.box(1.0, 5.35, .2, 1.5, .16, .04, 'sky', 'glow', bev=0, small=2); b.box(1.15, 4.95, .2, 1.8, .16, .04, 'sky', 'glow', bev=0, small=2); [b.box(s * 2.0, 2.6, -.2, .16, 3.2, .16, 'white', 'metal', bev=.03) for s in (-1, 1)]
def col(b): b.lathe([(0, 0), (.68, 0), (.68, .3), (.5, .42), (.42, .5), (.42, 3.9), (.62, 4.1), (.7, 4.12), (.7, 4.45), (.4, 4.6), (0, 4.6)], 'white', 'plaster', 16); [b.lathe([(.43, y), (.47, y + .02), (.47, y + .2), (.43, y + .22)], c, 'paint', 16, small=2) for y, c in ((.7, 'coral'), (1.0, 'yellow'))]
def gtower(b):   # trụ cổng: khối tháp vát, dải đèn, tinh thể trên đỉnh
    b.box(0, .4, 0, 3.0, .8, 3.0, 'stone', 'stone', bev=.12); b.cyl(0, .7, 0, 1.35, 7.4, 'coral', 'plaster', 6, 1.0, bev=.08); [b.lathe([(r, y), (r + .12, y + .04), (r + .12, y + .3), (r - .02, y + .34)], 'white', 'paint', 6) for y, r in ((2.6, 1.27), (5.2, 1.15))]; b.lathe([(1.0, 8.0), (1.45, 8.35), (1.45, 8.75), (1.1, 8.8), (0, 8.8)], 'white', 'paint', 6)
    for i in range(6): a = i * 1.0472 + .5236; b.box(math.sin(a) * 1.02, 4.0, math.cos(a) * 1.02, .16, 1.9, .1, 'yellow', 'glow', bev=.03, ry=a, small=2)
    b.lathe([(0, 8.8), (.55, 9.35), (.42, 9.9), (0, 10.5)], 'sky', 'glass', 6)
def booth(b):   # tiệm thời trang: sân tròn, vách cong rèm nhung, mái vỏ sò hồng, móc áo khổng lồ
    b.lathe([(0, 0), (4.6, 0), (4.6, .14), (4.3, .16), (0, .16)], 'pink', 'floor', 36); b.lathe([(0, .17), (3.9, .17)][::-1], 'white', 'floor', 36); A0, A1 = math.pi - 1.75, math.pi + 1.75; b.lathe([(3.85, .15), (3.85, 4.3), (3.6, 4.3), (3.6, .15)], '#ffd9e8', 'plaster', 30, a0=A0, a1=A1); b.lathe([(3.9, .15), (3.9, .7)], 'white', 'paint', 30, a0=A0, a1=A1)
    for i, a in enumerate(np.linspace(A0 + .08, A1 - .08, 25 if b.lod < 1 else 13)): b.cyl(math.sin(a) * 3.48, .2, math.cos(a) * 3.48, .19 if b.lod < 1 else .36, 3.7, 'coral' if i % 2 else 'pink', 'fabric', 6, .12, bev=0)
    for s in (-1, 1): b.column(s * 3.75, .9, 4.2, .2, 'white', 'pink'); b.column(s * 2.5, 2.75, 3.9, .16, 'white', 'pink') if False else None; b.ball(s * 3.75, 4.75, .9, .24, 'lamp', 'glow', 12); b.planter(s * 3.6, 2.4, .9, .5, .4, .14, 'white', ('pink', 'purple'))
    N = 13
    for i in range(N):   # mái vỏ sò
        a0, a1 = -math.pi / 2 - .15 + i * (math.pi + .3) / N, -math.pi / 2 - .15 + (i + 1) * (math.pi + .3) / N; m = (a0 + a1) / 2; c = 'pink' if i % 2 else 'white'
        P = lambda a, r, y: (math.sin(a) * r, y, math.cos(a) * r * .72 - 1.6); b.quad(P(a0, 4.5, 4.35), P(a1, 4.5, 4.35), P(a1, 2.4, 5.5), P(a0, 2.4, 5.5), c, 'fabric'); b.quad(P(a0, 2.4, 5.5), P(a1, 2.4, 5.5), P(a1, .01, 5.95), P(a0, .01, 5.95), c, 'fabric'); b.quad(P(a1, 4.5, 4.33), P(a0, 4.5, 4.33), P(a0, .01, 5.9), P(a1, .01, 5.9), 'white', 'fabric'); x, y, z = P(m, 4.55, 4.3); b.ball(x, y, z, .5, c, 'fabric', 10, (1, .62, .3), small=0)
    with b.at(0, 4.35, -1.6): b.lathe([(4.5, 0), (3.0, .9), (0, 1.6)], 'pink', 'fabric', 20, a0=math.pi / 2, a1=math.pi * 1.5)
    with b.at(0, 5.75, -.6): b.tube([(-1.6, .35, 0), (0, 1.0, 0), (1.6, .35, 0), (-1.6, .35, 0)], .1, 'gold', 'metal', 8); b.tube([(0, 1.0, 0), (0, 1.2, 0), (.2, 1.35, 0), (.12, 1.55, 0), (-.12, 1.52, 0)], .08, 'gold', 'metal', 8); b.box(0, .3, 0, 3.4, .1, .1, 'gold', 'metal', bev=.03)
    b.box(2.4, 1.55, -2.18, 1.36, 2.6, .14, 'gold', 'metal', bev=.05); b.ball(-2.9, .75, -.9, .62, 'purple', 'fabric', 14, (1, .55, 1)); b.box(-2.6, 1.0, -2.3, .8, 1.7, .5, 'white', bev=.05, small=2)
def board(b):   # bảng vàng: khung sân khấu, hai cột, vòng nguyệt quế, cúp trên nóc. Mặt bảng 6,1 × 3,55 tâm y 3, z .16
    b.box(0, .2, 0, 8.6, .4, 2.4, 'stone', 'stone', bev=.08); b.box(0, .5, 0, 7.8, .24, 1.8, 'white', 'stone', bev=.06); b.box(0, 3.0, -.1, 6.9, 4.3, .4, 'purple', bev=.12); b.box(0, 3.0, .06, 6.45, 3.9, .14, 'gold', 'metal', bev=.05)
    for s in (-1, 1): b.column(s * 3.75, 0, 4.7, .3, 'white', 'gold', .5); b.ball(s * 3.75, 5.55, 0, .36, 'gold', 'metal', 14); b.planter(s * 3.75, .95, 1.2, .5, .4, .4, 'white', ('yellow', 'coral')); [b.box(s * (2.35 - i * .3), 5.55 + math.sin(i * .5) * .7 + .1, .1, .5, .2, .12, 'green', 'leaf', bev=.05, rz=s * (.2 + i * .3), small=2) for i in range(6)]
    b.box(0, 5.25, -.05, 8.2, .4, 1.1, 'white', bev=.08); b.prism([(-2.9, 0), (2.9, 0), (1.9, .75), (-1.9, .75)], .9, 'purple', 'paint', 0, 5.42, -.05, bev=.06); b.lathe([(0, 0), (.52, 0), (.52, .14), (.2, .24), (.12, .5), (.5, .78), (.72, 1.2), (.74, 1.6), (.64, 1.6), (.6, 1.3), (0, .9)], 'gold', 'metal', 22, 0, 6.15, 0)
    for s in (-1, 1): b.tube([(s * .68, 7.55, 0), (s * 1.08, 7.5, 0), (s * 1.02, 7.05, 0), (s * .55, 6.95, 0)], .07, 'gold', 'metal', 7); [b.ball(s * (.6 + i * 1.02), 5.08, .52, .1, 'lamp', 'glow', 8, small=2) for i in range(4)]
def stage(b):   # sân khấu vỏ ốc: ba vòm lồng nhau đủ màu, sàn gỗ cao 1,05, thềm trước, loa, đèn giàn
    b.box(0, .5, -.9, 18.6, 1.0, 8.0, 'purple', bev=.08, seg=1.6); b.box(0, 1.02, -.9, 18.8, .07, 8.2, 'lightwood', 'wood', bev=.02, seg=2); [b.box(-8.4 + i * 1.4, .5, 3.13, .9, .6, .06, ('coral', 'yellow', 'teal', 'sky')[i % 4], bev=.03, small=2) for i in range(13)]; b.stairs(0, 4.5, 5, 4, .22, .34, 'cream')
    for i, (R, H, z0, z1, c) in enumerate(((10.2, 10.3, 0, 1.3, 'purple'), (9.0, 9.0, -2.0, .05, 'lilac'), (7.8, 7.7, -3.7, -1.95, 'pink'), (6.7, 6.5, -5.0, -3.65, 'cream'))):
        T = np.linspace(0, math.pi, (25, 13, 9)[b.lod])
        for t0, t1 in zip(T, T[1:]):
            f = lambda t, r, h: (math.cos(t) * r, 1.0 + math.sin(t) * h); (x0, y0), (x1, y1), (u0, v0), (u1, v1) = f(t0, R, H), f(t1, R, H), f(t0, R - .55, H - .55), f(t1, R - .55, H - .55)
            b.quad((x0, y0, z1), (x0, y0, z0), (x1, y1, z0), (x1, y1, z1), c); b.quad((u0, v0, z0), (u0, v0, z1), (u1, v1, z1), (u1, v1, z0), 'white' if i % 2 else 'cream'); b.quad((u0, v0, z1), (x0, y0, z1), (x1, y1, z1), (u1, v1, z1), 'white' if i == 0 else c)
        if i == 3: b.prism([f(t, 6.6, 6.4) for t in T], .3, '#6f8df2', 'fabric', 0, 0, -5.0); b.lathe([(0, 0), (1.9, 0), (1.9, .05)], 'sky', 'paint', 24) if False else None
    for r in range(3): b.tube([(math.cos(t) * (2.0 + r * 1.35), 1.4 + math.sin(t) * (1.9 + r * 1.3), -4.78) for t in np.linspace(.1, math.pi - .1, 13)], .12, ('yellow', 'coral', 'teal')[r], 'glow', 6)
    for s in (-1, 1):
        with b.at(s * 9.55, 0, 2.55): b.box(0, .25, 0, 1.4, .5, 1.3, 'stone', 'stone', bev=.06); b.box(0, 1.9, 0, 1.2, 2.8, 1.1, 'dark', bev=.08); [ (lambda y, r: b.at(0, y, .56, 0, 1, math.pi / 2))(y, r).__enter__() and None for y, r in ()]; [b.ball(0, y, .5, r, 'steel', 'metal', 16, (1, 1, .22)) for y, r in ((1.2, .42), (2.2, .42), (2.95, .22))]
        b.box(s * 7.4, 1.35, 2.4, .9, .6, .7, 'dark', bev=.06, rx=-.35)
    for x in (-4, -1.4, 1.4, 4): y = 1 + 10 * math.sqrt(1 - (x / 10) ** 2) - .85; b.box(x, y, 1.5, .4, .5, .5, 'dark', 'metal', bev=.08, small=2); b.ball(x, y - .22, 1.6, .17, 'lamp', 'glow', 8, small=2)
def nha_choi(b):   # nhà trò chơi: vòm tròn mở, vách sau dãy máy thùng, tay cầm khổng lồ trên nóc. Bàn giữa bán kính 1,5; ghế bán kính 2,2
    b.lathe([(0, 0), (4.8, 0), (4.8, .12), (4.6, .15), (0, .15)], 'purple', 'floor', 40); b.lathe([(4.2, .16), (0, .16)], '#6fb7ff', 'floor', 40); b.lathe([(3.1, .168), (2.9, .168)], 'yellow', 'floor', 40); A0, A1 = math.pi - .82, math.pi + .82
    b.lathe([(4.35, .1), (4.35, 3.9), (4.1, 3.9), (4.1, .1)], 'purple', 'plaster', 22, a0=A0, a1=A1); b.lathe([(4.08, 2.7), (4.08, 2.95)][::-1], 'pink', 'glow', 22, a0=A0 + .03, a1=A1 - .03)
    for i, a in enumerate((math.pi - .3, math.pi, math.pi + .3)): arcade(b, math.sin(a) * 3.72, math.cos(a) * 3.72, a + math.pi, ('coral', 'yellow', 'teal')[i])
    for x, z, c in ((-3.5, -1.2, 'sky'), (3.72, -.5, 'orange')): arcade(b, x, z, math.atan2(-x, -z), c)
    for x, z in ((-3.3, 1.35), (3.45, 1.35)): b.column(x, z, 3.75, .26, 'white', 'yellow', .12); [b.lathe([(.27, y), (.31, y + .02), (.31, y + .16), (.27, y + .18)], c, 'glow', 14, x, 0, z, small=2) for y, c in ((1.4, 'coral'), (2.0, 'yellow'), (2.6, 'teal'))]
    b.lathe([(3.6, 3.78), (4.75, 3.82), (5.0, 3.98), (5.0, 4.3), (4.75, 4.45), (4.4, 4.45), (3.6, 5.2), (2.2, 5.75), (0, 5.95)], '#7a5cf0', 'paint', 40, hard=.75); b.lathe([(4.9, 3.84), (0, 4.0)][::-1], 'lilac', 'paint', 40); b.lathe([(5.02, 4.05), (5.07, 4.08), (5.07, 4.2), (5.02, 4.23)], 'yellow', 'glow', 40); [b.ball(math.sin(a) * 4.62, 4.52, math.cos(a) * 4.62, .11, ('coral', 'yellow', 'sky', 'green')[i % 4], 'glow', 8, small=2) for i, a in enumerate(np.arange(24) * .2618)]
    b.lathe([(0, 1.02), (1.32, 1.02), (1.38, 1.06), (1.38, 1.14), (1.32, 1.18), (0, 1.18)][0:], 'lightwood', 'wood', 28); b.lathe([(1.15, 1.186), (0, 1.186)], 'green', 'fabric', 28); b.lathe([(.55, .15), (.55, .22), (.2, .32), (.2, 1.02)], 'white', 'paint', 16)
    for i in range(4): a = i * math.pi / 2 + math.pi / 4; c = ('red', 'yellow', 'green', 'blue')[i]; b.lathe([(0, .15), (.4, .15), (.44, .22), (.38, .5), (.48, .6), (.48, .7), (0, .72)], c, 'paint', 16, math.sin(a) * 2.2, 0, math.cos(a) * 2.2); b.box(math.sin(a + .4) * .75, 1.2, math.cos(a + .4) * .75, .32, .02, .46, c, bev=0, ry=a, small=2)
    with b.at(0, 6.7, .4, 0, 1.15, -.25):   # tay cầm
        for s in (-1, 1): b.ball(s * 1.15, -.28, 0, .72, 'white', n=18, k=(.95, 1.15, .62)); b.lathe([(0, 0), (.24, 0), (.2, .12), (.27, .16), (.27, .24), (0, .26)], 'dark', 'paint', 14, s * .5, -.32, .3) if False else None; b.ball(s * .5, -.32, .4, .2, 'dark', n=12, k=(1, 1, .6)); b.box(s * 1.1, .52, -.05, .7, .22, .4, 'purple', bev=.08)
        b.box(0, .05, 0, 2.6, .95, .82, 'white', bev=.24); [b.box(-1.05, .12, .42, w, h, .12, 'dark', bev=.03) for w, h in ((.5, .17), (.17, .5))]; [b.ball(1.05 + dx, .12 + dy, .44, .115, c, n=10) for dx, dy, c in ((0, .2, 'yellow'), (.2, 0, 'red'), (0, -.2, 'green'), (-.2, 0, 'blue'))]; b.box(0, .2, .42, .5, .26, .06, 'sky', 'glow', bev=.03)
def arcade(b, x, z, ry, c):
    with b.at(x, .15, z, ry): b.prism([(-.4, 0), (.42, 0), (.42, .85), (.18, 1.0), (.1, 1.55), (.3, 1.7), (.3, 2.05), (-.4, 2.05)], .08, c, 'paint') if False else None; b.box(0, .5, 0, .86, 1.0, .74, c, bev=.05); b.box(0, 1.5, -.12, .86, 1.15, .5, c, bev=.05); b.box(0, 1.02, .3, .84, .1, .36, 'dark', bev=.03, rx=.22); b.box(0, 1.48, .15, .68, .56, .03, 'sky', 'glow', bev=0); b.box(0, 1.95, .16, .8, .24, .12, 'lamp', 'glow', bev=.03); b.cyl(-.2, 1.05, .32, .02, .16, 'steel', 'metal', 6, small=1); b.ball(-.2, 1.24, .32, .055, 'red', n=8, small=2); [b.cyl(.08 + i * .13, 1.06, .32, .045, .04, ('yellow', 'green', 'coral')[i], 'glow', 8, small=1) for i in range(3)]; b.box(0, .5, .38, .3, .34, .03, 'black', bev=.01, small=2)
def cong_dua(b):   # cổng Đường đua Bo Mạch: khung giàn xuất phát, đèn, cờ ca-rô
    for s in (-1, 1): b.box(s * 2.6, .3, 0, 1.6, .6, 1.6, 'dark', bev=.1); [b.tube([(s * 2.6 + i * .3, .5, j * .3), (s * 2.6 + i * .3, 5.2, j * .3)], .07, 'yellow', 'metal', 6) for i in (-1, 1) for j in (-1, 1)]; [b.tube([(s * 2.6 - .3 * g, .8 + k * .7, .3), (s * 2.6 + .3 * g, 1.5 + k * .7, .3)], .04, 'yellow', 'metal', 5, small=2) for k, g in enumerate((1, -1, 1, -1, 1, -1))]; [b.lathe([(.36, 0), (.6, .02), (.66, .14), (.6, .28), (.36, .3)], 'black' if i % 2 else 'red', 'fabric', 14, s * 3.6, i * .3, .5) for i in range(3)]
    b.box(0, 5.35, 0, 7.0, 1.3, .7, 'navy', bev=.12); [b.box(-3 + i * .5, 5.95 + j * .28, .37, .5, .28, .04, 'white' if (i + j) % 2 else 'black', bev=0, small=0 if b.lod < 2 else 2) for i in range(13) for j in range(-4, -2)]; [b.ball(-1.6 + i * .8, 5.65, .38, .24, ('red', 'red', 'yellow', 'green', 'green')[i], 'glow', 12, (1, 1, .5)) for i in range(5)]
    for s in (-1, 1): b.tube([(s * 3.0, 6.0, 0), (s * 3.0, 7.2, 0)], .05, 'white', 'metal', 6); b.box(s * 3.45, 6.9, 0, .9, .55, .05, 'coral', 'fabric', bev=.01)
def cong_mau(b):   # cổng Phòng pha Ánh sáng: lăng kính và cầu vồng
    for s in (-1, 1): b.cyl(s * 2.6, 0, 0, .85, .5, 'white', 'stone', 6); b.lathe([(0, .4), (.6, .9), (.52, 2.4), (0, 3.4)], ('#ff8aa0', '#7fc4ff')[s > 0], 'glass', 6, s * 2.6, 0, 0); b.lathe([(0, .4), (.3, .7), (.24, 1.3), (0, 1.8)], ('yellow', 'mint')[s > 0], 'glass', 6, s * 3.25, 0, .4, small=2)
    for i, c in enumerate(('#ff5a66', '#ffa53c', '#ffd83c', '#4fcf7a', '#4b8dff', '#9a6cf0')): r = 2.95 - i * .17; b.tube([(math.cos(t) * r, 2.7 + math.sin(t) * r * .95, 0) for t in np.linspace(0, math.pi, 21)], .1, c, 'glow', 7, small=0 if i % 2 == 0 else 2)
    b.prism([(-1.0, 0), (1.0, 0), (0, 1.75)], .8, 'white', 'glass', 0, 5.1, 0); b.tube([(-1.05, 5.1, .42), (1.05, 5.1, .42), (0, 6.9, .42), (-1.05, 5.1, .42)], .07, 'gold', 'metal', 6)
    for i, c in enumerate(('red', 'green', 'blue')): b.lathe([(0, 0), (.34, 0), (.36, .08), (.14, .5), (.14, .72), (.18, .75)], c, 'glow', 12, (i - 1) * 1.0, .1, -1.0, small=2)
def cong_phao(b):   # cổng Đảo Phao Lăn: vòng phao khổng lồ, sóng, phao bi
    for k in range(12): a = k * math.pi / 6; T = np.linspace(a, a + math.pi / 6, 4 if b.lod < 2 else 3); b.tube([(math.cos(t) * 2.35, 2.75 + math.sin(t) * 2.35, 0) for t in T], .55, 'white' if k % 3 == 0 else 'coral', 'paint', 14)
    b.tube([(math.cos(t) * 2.95, 2.75 + math.sin(t) * 2.95, 0) for t in np.linspace(0, 6.283, 33)[:-1]], .06, 'yellow', 'fabric', 6, closed=True)
    for i in range(7): b.lathe([(0, 0), (.75, 0), (.7, .3), (.4, .62), (0, .7)], 'sky' if i % 2 else 'blue', 'paint', 14, -3.3 + i * 1.1, 0, .75 * (-1 if i % 2 else 1)*.4)
    for s in (-1, 1): b.cyl(s * 3.2, 0, -.2, .5, .5, 'white', 'stone', 14); b.cyl(s * 3.2, .5, -.2, .1, 2.4, 'white', 'metal', 8); b.ball(s * 3.2, 3.2, -.2, .55, 'yellow' if s < 0 else 'teal', n=16); b.lathe([(.56, -.08), (.58, 0), (.56, .08)], 'white', 'paint', 16, s * 3.2, 3.2, -.2, small=2)
# ---------- nhà riêng của em: thân 9 × 7,5 (tint = màu tường), mái rời (tint = màu ngói) ----------
def nha(b, two):
    H = 3.3; b.box(0, .25, 0, 10.2, .5, 8.7, 'stone', 'stone', bev=.08, seg=1.6); L = 2 if two else 1
    for k in range(L):
        y = .5 + k * H
        for z, r in ((3.75, 0), (-3.75, math.pi)):
            with b.at(-4.5 if r == 0 else 4.5, y, z, r):
                if r == 0: ho = [(.75, .9, 2.45, 2.4), (6.55, .9, 8.25, 2.4)] + ([(3.4, .1, 5.6, 2.35)] if k else [])
                else: ho = [(1, .15, 8, 2.5)] if not k else [(1, .9, 3, 2.4), (6, .9, 8, 2.4)]
                b.wall(9, H, .3, ho, 'white', 'tint'); [b.window(x0, y0, x1 - x0, y1 - y0, nx=4 if x1 - x0 > 5 else 2, ny=2 if x1 - x0 < 2 else 1, curtain='mint' if y0 > .5 else None) for x0, y0, x1, y1 in ho]
                if r == 0: [b.box((x0 if g < 0 else x1) + g * .32, (y0 + y1) / 2, .19, .5, y1 - y0, .07, 'teal', 'wood', bev=.03, small=2) for x0, y0, x1, y1 in ho[:2] for g in (-1, 1)]; [b.planter((x0 + x1) / 2, .38, 1.9, .36, .28, y0 - .36, 'wood', ('pink', 'yellow', 'coral')) for x0, y0, x1, y1 in ho[:2]]
        for x, r in ((4.5, math.pi / 2), (-4.5, -math.pi / 2)):
            with b.at(x, y, 3.75 * (1 if r > 0 else -1), r): ho = [(1.4, .9, 2.9, 2.4), (4.6, .9, 6.1, 2.4)]; b.wall(7.5, H, .3, ho, 'white', 'tint'); [b.window(x0, y0, x1 - x0, y1 - y0, ny=2) for x0, y0, x1, y1 in ho]
        b.box(0, y + H - .08, 0, 9.5, .2, 8.0, 'white', bev=.05)
    for x in (-4.5, 4.5):
        for z in (-3.75, 3.75): b.box(x, .5 + L * H / 2, z, .36, L * H, .36, 'white', bev=.05)
    b.door(-.65, 1.3, 2.3, 'coral', 'white', 3.95, .5, 'glass'); b.box(0, .25, 4.9, 3.2, .5, 1.4, 'stone', 'stone', bev=.06); b.stairs(0, 6.2, 2.4, 2, .2, .35, 'stone')
    for s in (-1, 1): b.column(s * 1.4, 5.3, 2.5, .13, 'white', 'stone', .5); b.lamp(s * 1.05, 2.45, 3.92)
    if two: b.box(0, 3.72, 4.65, 3.4, .22, 1.7, 'white', bev=.05); b.railing(-1.6, 1.6, 5.42, 3.8, .85, 'white', step=.3); [b.railing(3.95, 5.4, s * 1.62, 3.8, .85, 'white', step=.36, axis='z') for s in (-1, 1)]
    else:
        with b.at(0, 0, 4.6, math.pi / 2): b.gable(1.9, 3.0, .9, .22, 'white', 'tinttile', 3.0, 'cream', .12)
def mai(b, kind):   # đặt ở đỉnh tường
    if kind == 'flat':
        b.box(0, .12, 0, 10.4, .3, 8.9, 'white', bev=.08); [b.box(0, .5, s * 4.3, 10.2, .5, .16, 'white', 'tint', bev=.03) for s in (-1, 1)]; [b.box(s * 5.05, .5, 0, .16, .5, 8.6, 'white', 'tint', bev=.03) for s in (-1, 1)]; [b.planter(x, 3.8, 2.6, .6, .4, .27, 'wood', ('pink', 'yellow')) for x in (-3.2, 0, 3.2)]
        for i in range(3): b.box(-2.6 + i * 1.9, .85, -1.4, 1.7, .07, 2.4, '#27407a', 'metal', bev=.02, rx=.4); b.box(-2.6 + i * 1.9, .55, -2.2, .1, .6, .1, 'steel', bev=0, small=2)
        for x in (2.2, 4.4): [b.box(x, 1.4, z, .12, 2.3, .12, 'wood', 'wood', bev=.02) for z in (-.4, 2.4)]
        [b.box(3.3, 2.6, -.5 + i * .5, 2.8, .1, .1, 'lightwood', 'wood', bev=.02) for i in range(7)]; return
    if kind == 'gable': b.gable(9, 7.5, 3.1, .75, 'white', 'tinttile', 0, 'cream', curl=.18)
    else: b.hip(9, 7.5, 3.2, .8, 'white', 'tinttile', 0)
    with b.at(-1.9 if kind == 'gable' else 0, .95, 2.15): b.box(0, .4, -.2, 1.7, 1.3, 1.9, 'cream', 'plaster', bev=.04); b.box(0, .5, .77, 1.1, .8, .06, 'glass2', 'glass', bev=.02); [b.box(0, .5, .81, w, h, .05, 'white', bev=.01, small=2) for w, h in ((.07, .8), (1.1, .07))]; b.box(0, .04, .82, 1.4, .1, .16, 'white', bev=.02)
    with b.at(-1.9 if kind == 'gable' else 0, 2.0, 1.9, math.pi / 2): b.gable(2.1, 1.7, .7, .2, 'white', 'tinttile', 0, 'cream', .12)
def ongkhoi(b): b.box(0, 1.3, 0, .8, 2.6, .8, 'brick', 'brick', bev=.05); b.box(0, 2.65, 0, 1.05, .2, 1.05, 'white', bev=.05); [b.cyl(x, 2.7, 0, .14, .35, 'terracotta', n=10) for x in (-.2, .2)]
def bridge(b):   # một nhịp cầu 4 m: mặt cầu y .3, lan can cong ở x ±3
    b.box(0, .17, 0, 6.4, .26, 4.0, 'stone', 'pave', bev=0, seg=1.3); b.box(0, .305, 0, 1.1, .02, 4.0, 'sky', 'pave', bev=0); [b.box(s * 2.95, .36, 0, .5, .3, 4.0, 'white', 'stone', bev=0) for s in (-1, 1)]; [b.box(s * 3.1, -.1, 0, .3, .5, 4.0, 'blue', bev=0) for s in (-1, 1)]
    for s in (-1, 1): b.box(s * 2.95, .85, 0, .34, 1.1, .34, 'white', bev=.06); b.ball(s * 2.95, 1.5, 0, .2, 'yellow', n=12); b.tube([(s * 2.95, 1.3, -2), (s * 2.95, 1.02, -1), (s * 2.95, 1.3, -.17)], .07, 'blue', 'metal', 6); b.tube([(s * 2.95, 1.3, .17), (s * 2.95, 1.02, 1), (s * 2.95, 1.3, 2)], .07, 'blue', 'metal', 6); [b.box(s * 2.95, .78, z, .06, .6, .06, 'blue', 'metal', bev=0, small=2) for z in (-1.5, -1, -.5, .5, 1, 1.5)]; b.box(s * 2.95, .55, 0, .06, .06, 4, 'blue', 'metal', bev=0, small=2)
    b.box(0, -1.4, 0, 4.4, 2.6, .8, 'stone2', 'stone', bev=.1); [b.cyl(s * 2.2, -2.7, 0, .55, 2.7, 'stone2', 'stone', 12) for s in (-1, 1)]
def ben_cau(b):   # bến câu dài 21 m chạy dọc x (0 → -21), rộng 3, mặt y .3; chòi câu ở cuối
    b.box(-10.5, .16, 0, 21, .1, 3.0, 'wood2', 'wood', bev=0)
    n = (42, 21, 7)[b.lod]
    for i in range(n): w = 21 / n; b.box(-(i + .5) * w, .24, 0, w - .05 * (b.lod < 2), .1, 3.1 + .12 * math.sin(i * 2.3), 'lightwood' if i % 3 else 'wood', 'wood', bev=0)
    for i in range(8):
        for s in (-1, 1): b.cyl(-.3 - i * 2.9, -2.4, s * 1.45, .14, 3.7, 'wood2', 'wood', 8); b.ball(-.3 - i * 2.9, 1.36, s * 1.45, .17, 'white', n=8)
    for s in (-1, 1): [b.tube([(-.3 - i * 2.9, 1.1, s * 1.45), (-1.75 - i * 2.9, .85, s * 1.45), (-3.2 - i * 2.9, 1.1, s * 1.45)], .045, 'cream', 'fabric', 5) for i in range(1, 7)]
    with b.at(-4.5, .3, 1.25): b.lathe([(.24, 0), (.3, .3), (.27, .55)], 'wood', 'wood', 12); b.ball(0, .5, 0, .2, 'sky', 'glass', 8, (1, .3, 1))
    for s in (-1, 1): b.tube([(-19, 1.1, s * 1.4), (-19, 3.0, s * 1.4)], .1, 'white', 'wood', 8); b.tube([(-20.8, 1.1, s * 1.4), (-20.8, 3.0, s * 1.4)], .1, 'white', 'wood', 8)
    with b.at(-19.9, 2.95, 0): b.hip(2.0, 3.0, 1.0, .45, 'coral', 'tile')
    with b.at(-20.9, 1.9, 0, -math.pi / 2): b.ball(0, 0, 0, .3, 'teal', n=12, k=(1.6, 1, .4)); b.prism([(0, -.25), (.4, 0), (0, .25)], .1, 'teal', 'paint', .4, 0, 0)
TOWN = {'study': study, 'arena': arena, 'col': col, 'gtower': gtower, 'booth': booth, 'board': board, 'stage': stage, 'nha_choi': nha_choi, 'cong_dua': cong_dua, 'cong_mau': cong_mau, 'cong_phao': cong_phao, 'nha1': lambda b: nha(b, False), 'nha2': lambda b: nha(b, True), 'mai_gable': lambda b: mai(b, 'gable'), 'mai_hip': lambda b: mai(b, 'hip'), 'mai_flat': lambda b: mai(b, 'flat'), 'ong_khoi': ongkhoi, 'bridge': bridge, 'ben_cau': ben_cau}
