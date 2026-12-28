# Khu nông trại, cửa hàng, trạm xe. Bố cục, kích thước và bảng màu do Codex đề xuất (bản dựng đầu); Claude rút gọn và chỉnh theo kit.py.
from kit import *
def ring(b, x, y, z, r, frame='cream', inner='glass2', mat='glass', cross='white', t=.14):   # cửa / cửa sổ tròn trên mặt tường z
    with b.at(x, y, z, 0, 1, math.pi / 2): b.cyl(0, 0, 0, r, t, frame, 'wood', 18, bev=.035); b.cyl(0, t, 0, r * .8, t * .5, inner, mat, 18, bev=.015)
    if cross: [b.box(x, y, z + t * 1.55, r * 1.6, .06, .05, cross, 'wood', bev=.012, rz=a, small=2) for a in (0, math.pi / 2)]
def win(b, x, y, z, w, h, frame='white', sill='wood'):   # cửa sổ ốp ngoài tường đặc
    b.box(x, y, z, w + .18, h + .18, .14, frame, 'wood', bev=.05); b.box(x, y, z + .06, w, h, .08, 'glass2', 'glass', bev=.02); b.box(x, y, z + .11, .06, h, .04, frame, bev=.01, small=2); b.box(x, y, z + .11, w, .05, .04, frame, bev=.01, small=2); b.box(x, y - h / 2 - .14, z + .08, w + .34, .1, .3, sill, 'wood', bev=.03, small=2)
def xdoor(b, x, y, z, w, h, c='red', t='white'):   # cánh cửa gỗ có nẹp chữ X
    b.box(x, y, z, w, h, .12, c, 'wood', bev=.03); a = math.atan2(h - .2, w - .16); L = math.hypot(h - .2, w - .16); [b.box(x, y, z + .08, L, .1, .06, t, 'wood', bev=.015, rz=g * a, small=2) for g in (-1, 1)]; [b.box(x, y + g * (h / 2 - .07), z + .08, w, .12, .08, t, 'wood', bev=.015, small=2) for g in (-1, 1)]; [b.box(x + g * (w / 2 - .06), y, z + .08, .11, h, .08, t, 'wood', bev=.015, small=2) for g in (-1, 1)]
def barn(b):   # chuồng bò: mái gambrel + tháp ủ
    c = -.52; b.box(c, .16, 0, 5.2, .32, 4.1, 'stone', 'stone', bev=.08); b.box(c, 1.55, 0, 5.0, 2.7, 3.9, 'brick', 'wood', bev=.05, seg=1.2); P = [(-2.72, 2.8), (-1.86, 4.36), (0, 5.16), (1.86, 4.36), (2.72, 2.8)]
    b.prism([(-2.48, 2.7), (2.48, 2.7), (1.8, 4.28), (0, 5.05), (-1.8, 4.28)], 3.88, 'brick', 'wood', c)
    for (x0, y0), (x1, y1) in zip(P, P[1:]): a = math.atan2(y1 - y0, x1 - x0); L = math.hypot(x1 - x0, y1 - y0) + .12; m = (c + (x0 + x1) / 2, (y0 + y1) / 2); b.box(*m, 0, L, .19, 4.5, 'terracotta', 'tile', bev=.045, rz=a); [b.box(m[0], m[1] - .02, z, L + .02, .24, .14, 'white', 'wood', bev=.03, rz=a) for z in (-2.27, 2.27)]
    b.box(c, 5.2, 0, .3, .2, 4.6, 'white', bev=.07); [b.box(c + s * 2.46, 1.6, t * 1.94, .2, 2.8, .2, 'white', 'wood', bev=.03) for s in (-1, 1) for t in (-1, 1)]
    b.box(c, 1.45, 1.98, 2.9, 2.7, .14, 'white', 'wood', bev=.05); [xdoor(b, c + s * .64, 1.4, 2.06, 1.24, 2.4) for s in (-1, 1)]; b.box(c, 3.7, 1.98, 1.5, 1.2, .14, 'white', 'wood', bev=.05); xdoor(b, c, 3.7, 2.06, 1.26, 1.0); b.box(c, 4.55, 2.3, .16, .16, .9, 'wood2', 'wood', bev=.03, small=2); [win(b, c + s * 1.98, 1.95, 1.96, .6, .75) for s in (-1, 1)]
    sx, sz = 3.23, -.5; b.lathe([(.95, 0), (.95, .28), (.84, .34), (.84, 4.1), (.94, 4.12), (.94, 4.26), (.78, 4.62), (.45, 4.9), (0, 5.02)], 'sky', 'metal', 20, sx, 0, sz); [b.lathe([(.85, y), (.9, y + .02), (.9, y + .1), (.85, y + .12)], 'steel', 'metal', 20, sx, 0, sz, small=2) for y in (.9, 1.8, 2.7, 3.6)]; [b.box(sx, .6 + j * .32, sz + .92, .44, .05, .06, 'steel', 'metal', bev=.01, small=1) for j in range(11)]; [b.box(sx + s * .2, 2.2, sz + .9, .05, 3.6, .06, 'steel', 'metal', bev=.01, small=2) for s in (-1, 1)]
    for x, y, z, a in ((2.4, .33, 1.9, -.1), (3.45, .33, 1.75, .12), (2.95, .95, 1.8, -.04)):
        with b.at(x, y, z, a): b.box(0, 0, 0, .95, .62, .78, 'yellow', 'fabric', bev=.11); [b.box(u, 0, 0, .07, .65, .81, 'wood2', 'fabric', bev=.02, small=2) for u in (-.26, .26)]
def coop(b):   # chuồng gà: nhà sàn, cầu ván, chong chóng gà
    c, z = -.2, -.3
    for s in (-1, 1):
        for t in (-1, 1): b.cyl(c + s * 1.3, 0, z + t * .95, .22, .2, 'stone', 'stone', 10); b.box(c + s * 1.3, .65, z + t * .95, .22, 1.1, .22, 'wood2', 'wood', bev=.03)
    b.box(c, 1.25, z, 3.35, .22, 2.6, 'lightwood', 'wood', bev=.05); b.box(c, 2.15, z, 3.0, 1.65, 2.28, 'yellow', 'wood', bev=.05, seg=1); [b.box(c + s * 1.48, 2.15, z + t * 1.13, .16, 1.7, .16, 'white', 'wood', bev=.03, small=2) for s in (-1, 1) for t in (-1, 1)]
    with b.at(c, 0, z, math.pi / 2): b.gable(2.28, 3.0, 1.05, .32, 'teal', y=2.95, end='yellow', thick=.16)
    xdoor(b, c, 2.0, .9, .85, 1.2, 'terracotta', 'white'); [win(b, c + s * 1.0, 2.25, .86, .5, .5) for s in (-1, 1)]; ring(b, c, 3.35, .82, .24)
    a = math.atan2(1.27, 1.8)
    with b.at(c, .7, 1.85, 0, 1, a): b.box(0, 0, 0, 1.0, .12, 2.2, 'lightwood', 'wood', bev=.03); [b.box(0, .09, -.9 + j * .26, .9, .07, .1, 'wood2', 'wood', bev=.015, small=2) for j in range(8)]
    for q in (-.75, .2): b.box(1.72, 1.6, z + q, .8, .5, .85, 'wood', 'wood', bev=.06); b.ball(1.74, 1.88, z + q, .34, 'gold', 'fabric', 10, (1, .35, 1)); [b.ball(1.74 + u, 2.0, z + q + v, .11, 'cream', n=8, k=(1, 1.35, 1), small=1) for u, v in ((-.12, -.1), (.12, -.08), (0, .13))]; b.box(1.72, 2.4, z + q, 1.0, .1, .98, 'teal', 'tile', bev=.03, rz=-.2)
    b.cyl(c, 4.0, z, .04, .5, 'steel', 'metal', 6); b.box(c, 4.4, z, .95, .05, .06, 'gold', 'metal', bev=.015, small=2); b.ball(c, 4.62, z, .2, 'coral', 'metal', 12, (1.35, .85, .5)); b.ball(c + .22, 4.78, z, .12, 'red', 'metal', 10); [b.box(c - .27, 4.7 + j * .05, z, .3, .09, .08, ('teal', 'green', 'gold')[j], 'metal', bev=.03, rz=-.6 - j * .2, small=1) for j in range(3)]
def sty(b):   # chuồng heo: mái vòm hồng, cửa tròn, vũng bùn
    z = -.36; b.box(0, .15, z, 4.6, .3, 2.7, 'stone2', 'stone', bev=.1); b.box(0, 1.0, z, 4.35, 1.5, 2.44, '#ffb8ad', 'plaster', bev=.1, seg=1); T = np.linspace(math.pi, 0, 13); A = [(math.cos(t) * 2.42, 1.62 + math.sin(t) * 1.36) for t in T]; b.prism([(x * .93, 1.55 + (y - 1.62) * .93) for x, y in A], 2.46, '#ffb8ad', 'plaster', 0, 0, z)
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(A, A[1:])): a = math.atan2(y1 - y0, x1 - x0); L = math.hypot(x1 - x0, y1 - y0) + .06; b.box((x0 + x1) / 2, (y0 + y1) / 2, z, L, .17, 2.86, '#f4788f' if i % 2 else '#fa8da2', bev=.04, rz=a); b.box((x0 + x1) / 2, (y0 + y1) / 2, 1.09, L + .02, .22, .13, 'white', bev=.03, rz=a)
    ring(b, -.35, 1.05, .85, .92, 'white', 'wood', 'wood', 'lightwood', .16); [ring(b, x, 1.2, .85, .38) for x in (-1.7, 1.35)]
    b.ball(-.35, 2.36, 1.05, .34, '#ffacb6', n=14, k=(1.35, .85, .5)); [b.ball(-.35 + s * .14, 2.36, 1.2, .08, 'brick', n=8, k=(.8, 1.1, .5), small=2) for s in (-1, 1)]
    with b.at(1.5, 0, 1.42): b.box(0, .2, 0, 1.5, .26, .6, 'wood2', 'wood', bev=.06); b.box(0, .34, 0, 1.36, .1, .46, 'gold', 'fabric', bev=.03, small=2); [b.box(0, .34, s * .3, 1.56, .34, .1, 'lightwood', 'wood', bev=.03) for s in (-1, 1)]
    b.ball(-1.85, .04, 1.36, .75, 'soil', n=16, k=(1, .07, .6)); b.cyl(1.35, 2.5, -.9, .16, .6, 'white', 'metal', 10); b.cyl(1.35, 3.05, -.9, .26, .2, 'coral', 'metal', 10, .08)
def fold(b):   # chuồng cừu: đá kem, mái oải hương
    z = -.19; b.box(0, .16, z, 4.5, .32, 3.3, 'stone2', 'stone', bev=.09); b.box(0, 1.35, z, 4.25, 2.2, 3.05, 'cream', 'stone', bev=.08, seg=1); [b.box(s * 2.06, .6 + j * .45, 1.33 + z * 0, .42 if j % 2 else .3, .38, .16, 'white', 'stone', bev=.05, small=2) for s in (-1, 1) for j in range(4)]
    with b.at(0, 0, z): b.hip(4.2, 3.0, 1.35, .32, 'lilac', y=2.45)
    b.box(1.35, 3.3, -.85, .55, 1.3, .55, 'terracotta', 'brick', bev=.05); b.box(1.35, 4.0, -.85, .74, .18, .74, 'white', bev=.05); b.box(0, 1.25, 1.36, 1.75, 2.15, .14, 'white', 'wood', bev=.06); xdoor(b, 0, 1.2, 1.46, 1.45, 1.95, 'teal', 'lightwood'); [win(b, s * 1.47, 1.5, 1.35, .62, .75, 'white', 'lilac') for s in (-1, 1)]; b.box(0, .1, 1.62, 2.0, .2, .6, 'stone', 'stone', bev=.06)
    b.ball(0, 2.75, 1.7, .34, 'white', 'fabric', 14); [b.tube([(.3 * math.sin(t), 2.75 + j * .1 + .08 * math.sin(t), 1.7 + .32 * math.cos(t)) for t in np.linspace(-1.1, 1.1, 7)], .025, 'purple', 'fabric', 5, small=1) for j in (-1, 0, 1)]; [b.box(s * .18, 2.85, 1.72, .05, .85, .05, 'gold', 'wood', bev=.01, rz=s * .5, small=1) for s in (-1, 1)]
def burrow(b):   # nhà thỏ: gò cỏ, cửa tròn
    b.ball(0, .1, -.13, 2.55, 'green', 'leaf', 26, (1, .82, .81)); b.ball(-.6, .25, -.3, 1.8, 'leaf2', 'leaf', 18, (1, 1.07, .92)); b.prism([(-1.94, .1), (1.94, .1), (1.94, .94), (1.6, 1.35), (.9, 1.76), (0, 1.92), (-.9, 1.76), (-1.6, 1.35), (-1.94, .94)], .6, 'lightwood', 'wood', 0, 0, 1.25)
    b.tube([(math.cos(t) * 2.05, .75 + math.sin(t) * 1.22, 1.5) for t in np.linspace(0, math.pi, 13)], .16, 'leaf', 'leaf', 8); ring(b, 0, .95, 1.55, .9, 'wood3', 'wood', 'wood', 'lightwood', .18); b.ball(.4, .95, 1.88, .08, 'gold', 'metal', 8, small=2); [ring(b, s * 1.36, .92, 1.55, .38, 'white') for s in (-1, 1)]; b.box(0, .09, 2.05, 1.6, .18, .65, 'stone', 'stone', bev=.07)
    b.box(1.0, 2.05, -.45, .42, .75, .42, 'brick', 'brick', bev=.05); b.box(1.0, 2.42, -.45, .56, .15, .56, 'white', bev=.04)
    for x, z, k, t in ((-2.16, 1.7, 1, .16), (2.12, 1.62, 1.1, -.16), (2.45, 1.2, .7, -.2)):
        with b.at(x, .03, z, 0, k, 0, t): b.cyl(0, 0, 0, .05, .72, 'orange', n=10, r1=.19); [b.box(i * .09, .92, 0, .1, .38, .08, 'leaf2' if i else 'green', 'leaf', bev=.03, rz=-i * .45, small=2) for i in (-1, 0, 1)]
    for x, z in ((-1.6, .5), (-1.2, .1), (.3, .5), (1.6, .1), (-.4, -.8)): y = .1 + 2.09 * math.sqrt(max(0, 1 - (x / 2.55) ** 2 - ((z + .13) / 2.07) ** 2)); y = max(y, 1.95 if abs(x) < 1.3 else 0); [b.ball(x + .1 * math.cos(q), y + .03, z + .1 * math.sin(q), .07, 'white', n=6, small=1) for q in (0, 1.57, 3.14, 4.71)]; b.ball(x, y + .07, z, .06, 'yellow', n=6, small=1)
def mill(b):   # cối xay: tháp tám cạnh, ban công, mái chóp; trục cánh ở (0, 6,1, 2,2)
    e = lambda r0, r1, y0, y1, c, m: [b.quad(*[(math.sin(a) * r, y, math.cos(a) * r) for a, r, y in ((q, r0, y0), (q + .7854, r0, y0), (q + .7854, r1, y1), (q, r1, y1))], c, m, 1, max(1, round((y1 - y0) / 1.3))) for q in np.arange(8) * .7854 + .3927]
    b.cyl(0, 0, 0, 2.3, .25, 'stone2', 'stone', 24); e(2.1, 1.98, .2, 1.45, 'terracotta', 'brick'); b.lathe([(2.06, 1.4), (2.12, 1.45), (2.08, 1.6), (1.9, 1.62)], 'white', 'stone', 24); e(1.95, 1.36, 1.5, 7.1, 'cream', 'plaster')
    b.lathe([(1.7, 3.2), (2.4, 3.36), (2.46, 3.42), (2.46, 3.55), (1.6, 3.56)], 'lightwood', 'wood', 28); [b.tube([(math.sin(a) * 1.78, 2.6, math.cos(a) * 1.78), (math.sin(a) * 2.3, 3.36, math.cos(a) * 2.3)], .08, 'wood', 'wood', 6, small=2) for a in np.arange(8) * .7854]; [b.box(math.sin(a) * 2.34, 3.95, math.cos(a) * 2.34, .08, .8, .08, 'white', 'wood', bev=.02, ry=a, small=2) for a in np.arange(16) * .3927]; b.lathe([(2.28, 4.32), (2.42, 4.32), (2.42, 4.42), (2.28, 4.42), (2.28, 4.32)], 'wood', 'wood', 28)
    for y in (5.3, 7.0): r = 1.95 - (y - 1.5) * .1054; b.lathe([(r - .02, y), (r + .07, y + .02), (r + .07, y + .14), (r - .04, y + .16)], 'wood', 'wood', 24)
    b.box(0, 1.2, 1.9, 1.5, 2.35, .3, 'white', 'stone', bev=.1); xdoor(b, 0, 1.15, 2.1, 1.15, 2.05, 'teal', 'lightwood'); b.box(0, .1, 2.2, 1.7, .2, .7, 'stone', 'stone', bev=.06)
    for y, r, A in ((2.35, 1.72, (1.571, -1.571, 3.1416)), (4.75, 1.47, (.785, -.785, 2.356, -2.356)), (6.2, 1.33, (1.571, -1.571, 3.1416))):
        for a in A:
            with b.at(0, 0, 0, a): win(b, 0, y, r * .99, .5, .72)
    b.lathe([(1.4, 7.0), (1.76, 7.08), (1.76, 7.22), (1.5, 7.42), (.95, 8.05), (.38, 8.6), (.1, 8.78), (0, 8.8)], 'blue', 'paint', 28); [b.tube([(math.sin(a) * r, y + .03, math.cos(a) * r) for r, y in ((1.74, 7.24), (1.5, 7.44), (.95, 8.07), (.38, 8.62), (.1, 8.8))], .05, 'sky', 'paint', 5, small=2) for a in np.arange(8) * .7854]; b.ball(0, 8.9, 0, .15, 'gold', 'metal', 10)
    b.box(0, 6.1, 1.45, .8, .8, .7, 'wood2', 'wood', bev=.09)
    with b.at(0, 6.1, 1.75, 0, 1, math.pi / 2): b.cyl(0, 0, 0, .24, .75, 'wood', 'wood', 14); b.cyl(0, .5, 0, .34, .14, 'gold', 'metal', 14)
def shop(b):   # cửa hàng nông sản: bạt sọc, sáu sạp rau củ, củ cà rốt khổng lồ
    c, z = -.58, -.69; b.box(c, .18, z, 10.4, .36, 5.9, 'stone', 'stone', bev=.1); b.box(c, 2.05, z, 10, 3.6, 5.5, 'mint', 'plaster', bev=.08, seg=1.2); b.box(c, .56, z, 10.16, .36, 5.66, 'cream', 'brick', bev=.05, small=2); [b.box(c + s * 4.96, 2.1, z + t * 2.74, .28, 3.7, .28, 'white', 'wood', bev=.05) for s in (-1, 1) for t in (-1, 1)]
    with b.at(c, 0, z): b.gable(10, 5.5, 2.1, .5, 'orange', y=3.88, end='cream')
    for x in (-4.0, 2.9):
        b.box(x, 4.55, 1.2, 1.5, 1.2, 1.6, 'cream', 'wood', bev=.05); win(b, x, 4.55, 1.98, .95, .75)
        with b.at(x, 0, 1.1, math.pi / 2): b.gable(1.9, 1.5, .55, .22, 'terracotta', y=5.12, end='cream', thick=.12)
    b.box(c, 4.62, 2.72, 4.4, 1.3, .16, 'wood2', 'wood', bev=.08); [b.box(c + s * 1.7, 4.0, 2.5, .14, .9, .5, 'wood', 'wood', bev=.03) for s in (-1, 1)]
    b.box(c, 1.68, 2.1, 2.1, 2.95, .16, 'white', 'wood', bev=.06)
    for s in (-1, 1): b.box(c + s * .46, 1.65, 2.2, .86, 2.7, .1, 'teal', 'wood', bev=.03); b.box(c + s * .46, 2.0, 2.26, .62, 1.5, .06, 'glass2', 'glass', bev=.02); b.box(c + s * .12, 1.5, 2.3, .07, .4, .08, 'gold', 'metal', bev=.02, small=2); win(b, c + s * 3.0, 2.0, 2.06, 2.9, 1.7)
    b.awning(c, 3.72, 2.08, 10.4, 1.9, ('teal', 'white'), .52, 20); [b.box(c + s * 5.0, 1.6, 3.85, .13, 3.2, .13, 'white', 'wood', bev=.03) for s in (-1, 1)]
    C = ('red', 'orange', 'yellow', 'green', 'purple', 'coral')
    for s in (-1, 1):
        x = c + s * 3.0; b.box(x, .5, 3.25, 3.6, .95, 1.3, 'wood', 'wood', bev=.05); b.box(x, 1.0, 3.25, 3.75, .12, 1.45, 'lightwood', 'wood', bev=.03)
        for j in range(3):
            u = x + (j - 1) * 1.18; i = j + (3 if s > 0 else 0)
            with b.at(u, 1.2, 3.3, 0, 1, .22):
                b.box(0, .1, 0, 1.08, .28, 1.1, 'lightwood', 'wood', bev=.03); b.box(0, .24, 0, .96, .06, .98, 'wood3', 'wood', bev=0, small=2)
                if b.lod < 1: [b.ball((p - 1.5) * .24, .33 + .05 * ((p + q) % 2), (q - 1.5) * .24, .14, C[i], n=8, k=(1, 1.3 if i == 4 else .95, 1.4 if i == 1 else 1)) for p in range(4) for q in range(4)]; [b.box((p - 1.5) * .24, .5, (p % 3 - 1) * .24, .06, .1, .05, 'leaf', 'leaf', bev=.01) for p in range(4)]
                else: b.ball(0, .24, 0, .5, C[i], n=8, k=(1, .5, 1))
    with b.at(c, 6.55, z, 0, 1, 0, -.8): b.lathe([(0, -1.35), (.1, -1.28), (.32, -.65), (.55, .12), (.66, .62), (.62, .82), (.4, .95), (0, .97)], 'orange', n=20); [b.box(.05, y, r, .42, .06, .06, 'terracotta', bev=.02, rz=.12, small=2) for y, r in ((-.45, .37), (.05, .52), (.48, .62))]; [b.ball(i * .3, 1.35 - abs(i) * .1, 0, .27, 'green' if i else 'leaf2', 'leaf', 10, (.75, 1.9, .6)) for i in (-1, 0, 1)]
    x, z = 6.36, -.4; b.box(x, .15, z, 3.2, .3, 4.3, 'stone', 'stone', bev=.07); b.box(x, 1.5, z, 2.9, 2.6, 4, 'sand', 'wood', bev=.06, seg=1.2); xdoor(b, x, 1.35, 1.64, 1.5, 2.2, 'terracotta', 'cream')
    with b.at(x, 0, z, math.pi / 2): b.gable(4, 2.9, 1.05, .3, 'teal', y=2.75, end='cream', thick=.16)
    for x, z in ((-5.75, 3.1), (4.9, 2.9), (7.5, 2.5)): b.cyl(x, 0, z, .3, .6, 'terracotta', n=12, r1=.42); [b.ball(x + math.cos(a) * .22, .95, z + math.sin(a) * .22, .28, 'green' if i % 2 else 'leaf2', 'leaf', 8, (.8, 1.5, .8)) for i, a in enumerate((0, 1.57, 3.14, 4.71))]
def garage(b):   # trạm xe: khung thép mở trước, mái cánh vểnh viền vàng, lòng nhà để trống cho xe
    b.box(0, -.1, 0, 18.2, .3, 14.3, 'stone', 'pave', bev=.08, seg=3); [b.box(0, .06, s * 6.9, 16.8, .05, .3, 'yellow', bev=0, small=2) for s in (-1, 1)]; b.box(0, .58, -6.6, 17.4, 1.1, .3, 'teal', 'brick', bev=.04, seg=1.4); b.box(0, 1.16, -6.6, 17.6, .12, .42, 'white', bev=.03)
    b.box(0, 4.0, -6.6, 16.4, 1.5, .14, 'white', bev=.03); [b.box(-7.0 + j * 2, 4.0, -6.5, 1.8, 1.25, .1, 'glass2', 'glass', bev=.02) for j in range(8)]; [b.box(-7.0 + j * 2, 4.0, -6.7, 1.8, 1.25, .1, 'glass2', 'glass', bev=.02) for j in range(8)]
    for s in (-1, 1):
        for z in (-6.3, 0, 6.3):
            x = s * 8.2; b.box(x, .3, z, 1.0, .55, 1.0, 'granite', 'stone', bev=.1); b.tube([(x, .5, z), (x, 3.9, z), (x - s * .9, 4.95, z)], .24, 'white', 'metal', 10); b.tube([(x, 3.6, z), (x + s * .7, 4.9, z)], .16, 'white', 'metal', 8, small=2); b.lathe([(.3, 0), (.34, .02), (.34, .4), (.3, .42)], 'yellow', 'metal', 14, x, 1.1, z, small=2)
    for (x0, y0), (x1, y1) in zip([(-9.3, 5.9), (-6, 5.2), (0, 4.95), (6, 5.2)], [(-6, 5.2), (0, 4.95), (6, 5.2), (9.3, 5.9)]):
        a = math.atan2(y1 - y0, x1 - x0); L = math.hypot(x1 - x0, y1 - y0); m = ((x0 + x1) / 2, (y0 + y1) / 2 + .15); b.box(*m, 0, L + .08, .32, 14.3, 'teal', 'metal', bev=.05, rz=a, seg=None); [b.box(*m, g * 7.2, L + .1, .5, .16, 'yellow', 'metal', bev=.05, rz=a) for g in (-1, 1)]; [b.box(m[0] - .16 * math.sin(a) * -1, m[1] + .19, -6.2 + k * 1.55, L, .07, .1, 'sky', 'metal', bev=.02, rz=a, small=2) for k in range(9)]
    [b.box(s * 9.3, 6.05, 0, .16, .5, 14.5, 'yellow', 'metal', bev=.05) for s in (-1, 1)]; [b.box(x, 4.85, z, 2.4, .1, .4, 'lamp', 'glow', bev=.03, small=2) for x in (-4.8, 0, 4.8) for z in (-3, 3)]
    b.box(0, 5.95, 6.7, 6.4, 1.6, .3, 'navy', 'metal', bev=.12); b.box(0, 5.95, 6.6, 6.7, 1.9, .2, 'yellow', 'metal', bev=.1)
    for s in (-1, 1):
        with b.at(s * 4.4, 5.95, 6.75, 0, 1, math.pi / 2): b.lathe([(.3, -.14), (.62, -.14), (.72, 0), (.62, .14), (.3, .14), (.3, .02), (0, .02)], 'black', 'fabric', 20); b.lathe([(.3, .05), (.12, .12), (0, .12)], 'metal', 'metal', 12)
        for j in range(3):
            with b.at(s * (5.6 + j * .9), .62, -5.8, 0, 1, math.pi / 2): b.lathe([(.27, -.2), (.5, -.2), (.6, 0), (.5, .2), (.27, .2), (.27, -.2)], 'black', 'fabric', 16)
def gieng(b):   # giếng nước có mái
    b.lathe([(1.3, 0), (1.34, .1), (1.22, .2), (1.2, .95), (1.36, 1.0), (1.36, 1.14), (1.0, 1.16), (.98, .5)], 'stone', 'stone', 20); b.lathe([(1.0, .72), (0, .72)], 'sky', 'glass', 20); [b.box(s * 1.12, 1.9, 0, .18, 1.9, .18, 'wood', 'wood', bev=.03) for s in (-1, 1)]; b.tube([(-1.1, 2.3, 0), (1.1, 2.3, 0)], .1, 'wood2', 'wood', 8); b.gable(2.5, 1.7, .75, .25, 'terracotta', y=2.8, end='lightwood', thick=.12); b.tube([(0, 2.3, 0), (0, 1.75, 0)], .025, 'cream', 'fabric', 5, small=2); b.cyl(0, 1.4, 0, .2, .36, 'wood', 'wood', 12, .24)
def bu_nhin(b):   # bù nhìn rơm mặt cười
    b.cyl(0, 0, 0, .08, 2.9, 'wood2', 'wood', 8); b.tube([(-1.2, 2.25, 0), (1.2, 2.25, 0)], .09, 'wood2', 'wood', 8); b.lathe([(.5, 1.2), (.42, 1.8), (.3, 2.45), (0, 2.5)], 'blue', 'fabric', 14); [b.box(x, y, .42, .22, .22, .05, c, 'fabric', bev=.02, small=2) for x, y, c in ((-.15, 1.6, 'yellow'), (.18, 1.95, 'coral'))]
    for s in (-1, 1): b.tube([(s * .2, 2.25, 0), (s * 1.0, 2.25, 0)], .17, 'blue', 'fabric', 8); [b.box(s * 1.15, 2.25 + i * .07, i * .05, .32, .04, .04, 'yellow', 'fabric', bev=0, rz=i * .3 * s, small=2) for i in (-1, 0, 1)]
    b.ball(0, 2.9, 0, .42, '#ffe2ab', 'fabric', 16); [b.ball(s * .15, 2.96, .38, .055, 'black', n=8) for s in (-1, 1)]; b.ball(0, 2.86, .42, .06, 'orange', n=8); b.tube([(-.16, 2.76, .36), (0, 2.7, .39), (.16, 2.76, .36)], .02, 'brick', n=5, small=2); b.lathe([(.78, 3.12), (.8, 3.16), (.4, 3.24), (.3, 3.6), (.05, 3.85), (0, 3.86)], 'gold', 'fabric', 18); b.lathe([(.41, 3.24), (.43, 3.26), (.4, 3.36), (.36, 3.38)], 'coral', 'fabric', 18)
FARM = {'gieng': gieng, 'bu_nhin': bu_nhin, 'barn': barn, 'coop': coop, 'sty': sty, 'fold': fold, 'burrow': burrow, 'mill': mill, 'shop': shop, 'garage': garage}
