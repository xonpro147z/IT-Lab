# Trường THCS IT Island: các mô-đun một gian / một tầng, ghép lại trong game theo đúng kích thước va chạm cũ. Một tầng cao 3,6 m, một phòng 9,6 × 11,5 m.
from kit import *
H, RW, D, CW = 3.6, 9.6, 11.5, 3.5   # cao tầng, rộng phòng, sâu phòng, sâu hành lang
IN = '#fff3d6'                       # tường trong phòng
def skirt(b, x0, x1, z, g=1, c='sky'): b.box((x0 + x1) / 2, .5, z, x1 - x0, 1.0, .03, c, 'paint', bev=0); b.box((x0 + x1) / 2, 1.02, z, x1 - x0, .05, .05, 'white', bev=0, small=1)
def back(b):   # mặt sau một phòng, tường tại z=0, mặt ngoài quay -z (đặt xoay 180° nên ở đây vẽ mặt ngoài +z)
    holes = [(.9 + i * 2.85, 1.0, 3.0 + i * 2.85, 2.75) for i in range(3)]; b.wall(RW, H, .3, holes, 'white', 'tint', IN)
    for x0, y0, x1, y1 in holes: b.window(x0, y0, x1 - x0, y1 - y0, curtain='mint', ny=2); b.box((x0 + x1) / 2, y1 + .16, .36, 2.5, .1, .5, 'white', bev=.03, small=2)
    b.box(RW / 2, .12, .17, RW, .24, .1, 'white', bev=.03); b.box(RW / 2, H - .1, .2, RW, .2, .16, 'white', bev=.04)
    for x in (0,): b.box(x, H / 2, .22, .5, H, .2, 'white', 'plaster', bev=.04)
    b.aircon(8.95 - .35, .62, .15)
def sea(b):    # mặt sau nhìn ra biển: vách kính lớn có ban công cạn
    holes = [(.55, .5, 4.55, 2.95), (5.05, .5, 9.05, 2.95)]; b.wall(RW, H, .3, holes, 'white', 'tint', IN)
    for x0, y0, x1, y1 in holes: b.window(x0, y0, x1 - x0, y1 - y0, nx=4, curtain='sky'); b.railing(x0, x1, .3, y0, .75, 'white', step=.36)
    b.box(RW / 2, H - .1, .24, RW, .2, .24, 'white', bev=.04); b.box(RW / 2, 3.12, .45, RW - .5, .1, .7, 'white', bev=.03)
    b.box(0, H / 2, .22, .5, H, .2, 'white', 'plaster', bev=.04)
def corr(b):   # tường hành lang một phòng: mặt hành lang +z, cửa ở đầu đông (x 6,9..9,3)
    holes = [(1.0, .95, 3.0, 2.6), (3.7, .95, 5.7, 2.6), (6.9, 0, 9.3, 2.4)]; b.wall(RW, H, .3, holes, 'cream', 'plaster', IN)
    for x0, y0, x1, y1 in holes[:2]: b.window(x0, y0, 2.0, y1 - y0, frame='white', ny=2)
    b.box(3.35, .45, .16, 6.6, .9, .05, 'tint' and 'white', 'tint', bev=.0)
    b.box(3.35, .92, .17, 6.7, .06, .08, 'white', bev=.02, small=2)
    for a in (6.84, 9.36): b.box(a, 1.2, 0, .14, 2.4, .4, 'wood2', 'wood', bev=.03)
    b.box(8.1, 2.46, 0, 2.66, .14, .4, 'wood2', 'wood', bev=.03)
    for x, o in ((6.9, 0), (9.3, 1)):   # hai cánh mở ép vào tường phía hành lang
        with b.at(x - (1.22 if o == 0 else 0), 0, .22): 
            if o == 0: b.door(0.06, 1.1, 2.25, 'blue', 'wood2', glass='glass')
    b.box(6.25, 1.65, .19, .9, .62, .04, 'paper', bev=.02, small=1)
    b.lamp(4.7 - 1.35, 2.75, .15)
def panel(b):  # vách ngăn giữa hai phòng, chạy theo z từ 0 tới D (đặt tại x của vách)
    with b.at(0, 0, D, math.pi / 2): b.wall(D, H, .26, (), IN, 'plaster')
    for g in (-1, 1): b.box(g * .14, .5, D / 2, .03, 1., D, 'mint', bev=0); b.box(g * .15, 1.02, D / 2, .05, .05, D, 'white', bev=0, small=1)
def end(b):    # đầu hồi 15 m: mặt ngoài +x, chạy z 0..15 ; ô kính đứng ở buồng thang, viền trắng
    with b.at(0, 0, 15, math.pi / 2):   # x cục bộ 0..15 ↔ z 15..0
        holes = [(5.2, .9, 6.4, 3.0), (7.2, .9, 8.4, 3.0), (9.2, .9, 10.4, 3.0)]; b.wall(15, H, .3, holes, 'white', 'tint', IN)
        for x0, y0, x1, y1 in holes: b.window(x0, y0, 1.2, y1 - y0, nx=1, ny=3)
        b.box(7.8, .12, .17, 14.6, .24, .1, 'white', bev=.03); b.box(7.5, H - .1, .2, 15, .2, .16, 'white', bev=.04)
        for x in (4.4, 11.2): b.box(x, H / 2, .22, .35, H, .18, 'white', bev=.04, small=2)
        b.box(.2, H / 2, .2, .5, H, .2, 'white', bev=.04); b.box(14.8, H / 2, .2, .5, H, .2, 'white', bev=.04)
def floor(b, ground=False):   # sàn một phòng (x 0..RW, z 0..D) mặt trên y=0
    if ground: b.quad((0, .03, D), (RW, .03, D), (RW, .03, 0), (0, .03, 0), '#ead9bd', 'floor', 6, 7)
    else:
        b.quad((0, 0, D), (RW, 0, D), (RW, 0, 0), (0, 0, 0), '#ead9bd', 'floor', 6, 7); b.quad((0, -.3, 0), (RW, -.3, 0), (RW, -.3, D), (0, -.3, D), 'white')
def corfl(b, ground=False, w=60):   # sàn hành lang dài w (z 0..CW)
    y = .06 if ground else 0; b.quad((0, y, CW), (w, y, CW), (w, y, 0), (0, y, 0), '#e4c9a2', 'pave', round(w / 1.6) if b.lod < 1 else 12, 3)
    for z in (.32, CW - .5): b.quad((0, y + .012, z + .09), (w, y + .012, z + .09), (w, y + .012, z - .09), (0, y + .012, z - .09), 'terracotta', 'floor', 1, 1)
    if not ground: b.quad((0, -.3, 0), (w, -.3, 0), (w, -.3, CW), (0, -.3, CW), 'white', 'plaster', 12, 1); b.box(w / 2, -.17, CW + .12, w + .2, .36, .34, 'white', bev=.05)
def bay(b, up=True):   # nhịp cột 8 m mặt trước hành lang (z=0), lan can khi ở lầu
    b.column(0, 0, H, .25, 'white', 'tint' and 'stone', square=True)
    b.box(4, H - .2, 0, 8, .4, .36, 'white', bev=.05)
    for g in (-1, 1): b.prism([(0, 0), (g * .9, 0), (0, -.75)], .26, 'white', 'plaster', 4 - g * 3.75, H - .4, 0, small=2)
    if up:
        b.box(4, .16, 0, 8, .32, .2, 'white', 'tint', bev=.03); b.railing(.25, 7.75, 0, .3, .66, 'white', 'wood', .4)
        for x in (2.6, 5.4): b.planter(x, .3, 1.7, .34, .3, .42, 'white', ('coral', 'pink') if x < 4 else ('yellow', 'coral')); 
    else: b.box(4, .1, .05, 8, .2, .3, 'stone', 'stone', bev=.05)
def stair(b, last=False):   # một buồng thang rộng 6 m: x 0..6, z 0 (bắc) .. D ; vế A x 0..3 đi lên phía bắc, vế B x 3..6
    ZN, n = 2.5, 11; L = D - ZN
    if last: b.box(1.5, .5, D, 3, 1.0, .12, 'cream', 'plaster', bev=.03); b.box(1.5, 1.03, D, 3.1, .09, .22, 'wood', 'wood', bev=.02); return
    b.box(3, H / 2 - .15, ZN / 2, 6, .3, ZN, '#e7dccb', 'floor', bev=0, seg=1.2)
    for i in range(n):
        tA, zA = (i + 1) / n * H / 2, D - (i + .5) / n * L; b.box(1.5, tA / 2, zA, 3, tA, L / n + .02, '#e8e2d6', 'stone', bev=0); b.box(1.5, tA + .012, zA + L / n / 2 - .06, 3, .03, .1, 'terracotta', 'floor', bev=0, small=2)
        tB, zB = H / 2 + (i + 1) / n * H / 2, ZN + (i + .5) / n * L; b.box(4.5, tB - .16, zB, 3, .32, L / n + .02, '#e8e2d6', 'stone', bev=0); b.box(4.5, tB + .012, zB - L / n / 2 + .06, 3, .03, .1, 'terracotta', 'floor', bev=0, small=2)
    b.prism([(-ZN, H / 2 - .1), (-D, .3), (-D, .95), (-ZN, H / 2 + .85)], .14, 'cream', 'plaster') if False else None
    for g, ya, yb in ((-.02, 0, H / 2), (.02, H, H / 2)):   # tay vịn hai vế
        P = [(3 + g * 5, ya + .95, D - .1), (3 + g * 5, yb + .95, ZN)]; b.tube(P, .06, 'wood', 'wood', 6, small=2)
        for i in range(7): t = i / 6; z = D - .1 - t * (L - .1); y = ya + (yb - ya) * t; b.box(3 + g * 5, y + .47, z, .05, .95, .05, 'white', 'metal', bev=0, small=1)
def roof(b, main=False, L=60, W=15):   # mái ngói cả dãy, gốc tại góc (0, 0, 0) là (X0, đỉnh tầng 4, Z0)
    with b.at(L / 2, 0, W / 2):
        b.box(0, .2, 0, L + 1.0, .4, W + 1.0, 'white', 'plaster', bev=.08); b.box(0, .48, 0, L + 1.7, .16, W + 1.7, 'white', bev=.05)
        b.hip(L, W, 3.9, .95, 'white', 'tinttile', .85)
        for g in (-1, 1): b.tube([(-L / 2 - .6, .5, g * (W / 2 + .9)), (L / 2 + .6, .5, g * (W / 2 + .9))], .1, 'white2', 'metal', 6, small=2)
        for x in ([-21, -12.5, 12.5, 21] if main else [-20, -10, 10, 20]):   # cửa trời nhỏ trên mái
            with b.at(x, 1.35, W / 2 - 2.0):
                b.box(0, .55, -.6, 2.0, 1.5, 2.4, 'cream', 'tint', bev=.04); b.cyl(0, .35, .62, .001, .001); b.box(0, .7, .62, 1.3, .9, .06, 'glass2', 'glass', bev=.02); b.box(0, .7, .66, .08, .9, .06, 'white', bev=0, small=1); b.box(0, .7, .66, 1.3, .07, .06, 'white', bev=0, small=1); b.box(0, 1.2, .66, 1.6, .12, .14, 'white', bev=.03); b.box(0, .2, .66, 1.6, .12, .14, 'white', bev=.03)
                with b.at(0, 1.3, -.7, math.pi / 2): b.gable(2.6, 2.1, .8, .22, 'white', 'tinttile', end='cream', thick=.12)
        if main:   # khối giữa: trán tường có đồng hồ và tháp chuông
            with b.at(0, 0, W / 2 + .55):
                b.box(0, 1.5, -1.6, 24.5, 3.0, 3.2, 'cream', 'tint', bev=.1, seg=2); b.box(0, 3.08, -1.6, 25.1, .28, 3.7, 'white', bev=.06); b.box(0, .15, .1, 25, .3, .3, 'white', bev=.05)
                for x in (-12, 12): b.box(x, 1.55, .06, .8, 3.1, .5, 'white', 'plaster', bev=.06); b.box(x, 3.5, -.1, 1.1, .3, 1.1, 'white', bev=.05); b.ball(x, 4.05, -.1, .45, 'yellow', 'paint', 14)
                b.prism([(-5.4, 0), (5.4, 0), (5.4, 1.2), (3.6, 1.5), (2.6, 3.4), (-2.6, 3.4), (-3.6, 1.5), (-5.4, 1.2)], 2.6, 'cream', 'tint', 0, 3.2, -1.5, bev=.1)
                b.cyl(0, 0, 0, .001, .001)
                with b.at(0, 5.0, -.15, 0, 1, math.pi / 2): b.lathe([(0, 0), (1.45, 0), (1.45, .22), (1.2, .28), (1.2, .2), (0, .2)], 'white', 'paint', 32); b.lathe([(1.2, .19), (1.2, .21), (0, .21)], 'paper', 'glow', 32)
                for i in range(12): a = i * math.pi / 6; b.box(math.sin(a) * 1.0, 5 + math.cos(a) * 1.0, .1, .08, .2 if i % 3 else .3, .05, 'navy', bev=0, rz=-a, small=2)
                b.box(-.18, 5.22, .13, .1, .62, .05, 'navy', bev=.02, rz=.75, small=2); b.box(.33, 5.2, .15, .08, .85, .05, 'coral', bev=.02, rz=-1.05, small=2)
                # tháp chuông
                with b.at(0, 6.6, -1.5):
                    b.box(0, .25, 0, 4.4, .5, 3.4, 'white', bev=.08)
                    for x in (-1.45, 1.45):
                        for z in (-1.05, 1.05): b.box(x, 1.7, z, .42, 2.5, .42, 'white', bev=.06)
                    b.box(0, 2.95, 0, 3.9, .3, 3.1, 'white', bev=.06); b.lathe([(0, 1.0), (.62, 1.0), (.66, 1.12), (.42, 1.5), (.36, 1.95), (.16, 2.15), (0, 2.18)], 'gold', 'metal', 20); b.ball(0, .95, 0, .14, 'wood3', 'metal', 8); b.box(0, 2.35, 0, 2.9, .16, .16, 'wood2', 'wood', bev=.03)
                    b.hip(3.6, 2.8, 2.1, .45, 'white', 'tinttile', 3.35)
        else:
            with b.at(0, 0, W / 2 + .55):
                b.prism([(-6.2, 0), (6.2, 0), (6.2, 1.9), (0, 3.7), (-6.2, 1.9)], 1.4, 'cream', 'tint', 0, .3, -.8, bev=.08)
                for g in (-1, 1): b.box(g * 3.15, 3.27, -.75, 6.75, .26, 1.9, 'white', bev=.05, rz=-g * .283)
                with b.at(0, 2.55 + .15, -.1, 0, 1, math.pi / 2): b.lathe([(0, 0), (.72, 0), (.72, .16), (.55, .2), (.55, .14), (0, .14)], 'white', 'paint', 24); b.lathe([(.55, .15), (0, .15)], 'glass2', 'glass', 24)
                b.ball(0, 4.3, -.75, .38, 'yellow', 'paint', 14)
        # bồn nước và cột thu lôi phía sau
        for x in (-24, 24): b.cyl(x, 1.4, -4.4, .1, 1.2, 'steel', 'metal', 8, small=2)
def entry(b):   # sảnh đón giữa dãy A: gốc tại (tâm x, 0, Z1), nhô ra trước 2,2 m; chừa trống lối đi
    for x in (-3.4, 3.4): b.column(x, 1.75, 3.3, .3, 'white', 'stone')
    b.box(0, 3.42, .95, 8.2, .3, 2.5, 'white', bev=.08); b.box(0, 3.68, .95, 7.6, .22, 2.0, 'white', 'tint', bev=.06); b.box(0, 3.42, 2.24, 7.9, .5, .1, 'blue', bev=.04)
    for x in (-3.4, 3.4): b.planter(x, 2.55, 1.3, .8, .55, 0, 'white', ('coral', 'yellow'))
# ---------- nội thất ----------
def chair(b, x, z, c='sky', y=0, ry=0):   # ghế học sinh: mặt ngồi cao .46, lưng ở phía +x
    with b.at(x, y, z, ry):
        b.box(0, .45, 0, .38, .05, .38, c, bev=.02); b.box(.19, .7, 0, .05, .34, .36, c, bev=.02)
        for i in (-.15, .15):
            for j in (-.15, .15): b.box(i, .22, j, .035, .44, .035, 'steel', 'metal', bev=0, small=1)
        for j in (-.15, .15): b.box(.19, .55, j, .03, .2, .03, 'steel', 'metal', bev=0, small=1)
def desk2(b, x, z):   # bàn đôi quay về bảng (-x)
    b.box(x, .74, z, .58, .05, 1.28, 'lightwood', 'wood', bev=.02); b.box(x - .02, .6, z, .46, .04, 1.16, 'wood', 'wood', bev=0, small=2)
    for j in (-.58, .58): b.box(x, .37, z + j, .46, .72, .05, 'white2', 'metal', bev=.01, small=2)
    b.box(x - .2, .45, z, .04, .4, 1.12, 'mint', bev=.01, small=1)
    b.box(x - .02, .785, z - .3, .3, .03, .22, 'blue', bev=0, small=1); b.box(x + .04, .78, z + .32, .24, .02, .32, 'paper', bev=0, small=1); b.box(x - .16, .78, z + .05, .03, .03, .2, 'yellow', bev=0, small=1)
def poster(b, k, z, y=1.75, x=None):   # tranh treo vách đông (mặt quay -x)
    C = ('coral', 'yellow', 'teal', 'purple', 'orange', 'blue'); x = RW - .16 if x is None else x
    b.box(x, y, z, .03, 1.0, .74, 'white', bev=.01, small=2); b.box(x - .02, y + .1, z, .02, .62, .62, C[k % 6], bev=0, small=2); b.ball(x - .02, y + .12, z, .17, C[(k + 2) % 6], n=10, k=(.15, 1, 1), small=1); b.box(x - .025, y - .36, z, .02, .06, .5, 'steel', bev=0, small=1)
def base(b, k=0, wallcol=None):   # đồ chung mọi phòng: đèn, quạt trần, đồng hồ
    for x in (2.4, 7.2): b.box(x, H - .12, D / 2 - 2.6, 1.6, .08, .3, 'lamp', 'glow', bev=.02, small=2); b.box(x, H - .12, D / 2 + 2.6, 1.6, .08, .3, 'lamp', 'glow', bev=.02, small=2)
    for x in (3.0, 6.8):
        b.cyl(x, H - .5, D / 2, .03, .36, 'white', 'metal', 6, small=1); b.cyl(x, H - .6, D / 2, .16, .16, 'white', 'paint', 12, small=1)
        for i in range(4): a = i * math.pi / 2 + .4; b.box(x + math.sin(a) * .55, H - .54, D / 2 + math.cos(a) * .55, .16, .02, .9, 'cream', bev=0, ry=a, small=1)
def clock(b, x, y, z, ry=0):
    with b.at(x, y, z, ry, 1, math.pi / 2): b.lathe([(0, 0), (.24, 0), (.24, .07), (.2, .08), (.2, .05), (0, .05)], 'navy', 'paint', 20, small=2); b.lathe([(.2, .055), (0, .055)], 'paper', 'paint', 20, small=2)
    with b.at(x, y, z, ry): b.box(.03, .05, .07, .03, .16, .015, 'black', bev=0, rz=-.5, small=1); b.box(-.05, .02, .07, .02, .14, .015, 'red', bev=0, rz=1.1, small=1)
def lop(b, kind='lop'):   # lớp học: đúng chỗ bàn ghế của game
    m = D / 2; base(b)
    b.box(.2, 1.65, m, .06, 1.35, 3.7, 'board', bev=0); 
    for yy, hh in ((2.35, .08), (.95, .08)): b.box(.2, yy, m, .12, hh, 3.86, 'wood', 'wood', bev=.02)
    for zz in (-1.9, 1.9): b.box(.2, 1.65, m + zz, .12, 1.4, .08, 'wood', 'wood', bev=.02)
    b.box(.32, .92, m, .16, .04, 3.6, 'wood2', 'wood', bev=0, small=1)
    for i, (w, q) in enumerate(((1.1, .45), (.7, .15), (1.4, -.2))): b.box(.24, 1.65 + q, m - .9 + i * .25, .012, .035, w, 'white', bev=0, small=1)
    b.box(.22, 1.75, m + 3.3, .1, 1.3, 2.2, 'white', bev=.03); b.box(.28, 1.75, m + 3.3, .02, 1.12, 2.0, 'sky', 'glow', bev=0, small=2); b.box(3.4, H - .42, m + 3.3, .36, .16, .32, 'white', bev=.04, small=1); b.box(3.4, H - .2, m + 3.3, .05, .4, .05, 'steel', bev=0, small=1)
    clock(b, .18, 2.75, m, math.pi / 2)
    with b.at(1.5, 0, m + 2.2):   # bàn giáo viên
        b.box(0, .76, 0, .74, .06, 1.5, 'wood', 'wood', bev=.02); b.box(-.02, .38, 0, .6, .74, 1.34, 'lightwood', 'wood', bev=.03); b.box(-.05, .82, .3, .26, .03, .36, 'steel', bev=.01, small=1); b.box(.08, .95, .3, .02, .24, .36, 'steel', bev=.01, small=1, rz=-.2); b.cyl(-.1, .79, -.4, .05, .12, 'coral', n=8, small=1); b.box(.05, .81, -.15, .22, .06, .3, 'red', bev=.01, small=1)
    C = {'lop': 'sky', 'nhac': 'lilac', 've': 'coral', 'tn': 'mint'}[kind]
    for rx in (2.9, 4.7, 6.5):
        for cz in (m - 3.2, m, m + 3.2):
            desk2(b, rx, cz)
            for o in (-.3, .3): chair(b, rx + .6, cz + o, C)
    with b.at(RW - .16, 0, 1.6, -math.pi / 2): b.bookcase(0, 0, 2.0, 1.5, .34, rows=3, color='lightwood')
    if kind == 'lop':
        for i in range(4): poster(b, i, 4.0 + i * 1.05)
        b.box(RW - .17, 1.7, 9.4, .04, 1.1, 1.9, 'lightwood', 'wood', bev=.01, small=2)
        for i in range(6): b.box(RW - .2, 1.95 - .5 * (i % 2), 8.75 + .32 * i * .8, .02, .3, .22, ('paper', 'yellow', 'pink')[i % 3], bev=0, small=1, rx=.06 * (i % 3 - 1))
    if kind == 'nhac':
        for i in range(5): b.ball(RW - .3, 2.0, 3.6 + i * .9, .24, ('wood', 'orange', 'wood2')[i % 3], 'wood', 12, (.35, 1.25, 1), small=2); b.box(RW - .3, 2.5, 3.6 + i * .9, .05, .7, .09, 'wood3', 'wood', bev=.01, small=2)
        with b.at(RW - .55, 0, 9.3, -math.pi / 2): b.box(0, .6, 0, 1.5, 1.2, .5, 'black', bev=.05); b.box(0, .74, .36, 1.4, .08, .3, 'paper', bev=.01); b.box(0, .795, .32, 1.3, .03, .14, 'black', bev=0, small=1)
    if kind == 've':
        for i in range(6): poster(b, i * 5 + 1, 3.6 + i * .92, 1.9)
        for i in range(3):
            with b.at(RW - .6, 0, 4.2 + i * 1.7, -math.pi / 2, 1, -.18): b.box(0, 1.15, .1, .8, 1.0, .05, 'paper', bev=.01); b.ball(.05, 1.2, .13, .22, ('coral', 'teal', 'yellow')[i], n=10, k=(1, 1, .1)); [b.box(q, .8, .02, .05, 1.6, .05, 'lightwood', 'wood', bev=0) for q in (-.36, .36)]; b.box(0, .62, .12, .84, .05, .16, 'wood', 'wood', bev=0)
    if kind == 'tn':
        with b.at(RW - .42, 0, 6.4, -math.pi / 2):
            b.box(0, .43, 0, 5, .86, .5, 'white', bev=.03); b.box(0, .89, 0, 5.1, .06, .58, 'steel', bev=.02)
            for i in range(9): c = ('teal', 'pink', 'yellow', 'purple', 'orange')[i % 5]; x = -2.2 + i * .55; b.lathe([(0, 0), (.13, 0), (.13, .03), (.05, .24), (.05, .34), (.07, .36), (0, .36)], c, 'glass' if i % 2 else 'paint', 12, x, .92, 0, small=1)
            b.cyl(1.9, .92, .05, .07, .3, 'black', n=8, small=1); b.box(1.9, 1.24, .1, .1, .12, .3, 'black', bev=.02, small=1, rx=.5)
        for i in range(3): poster(b, i + 2, 4.6 + i * 1.6, 2.2)
def thuvien(b):   # phòng thư viện trong trường
    m = D / 2; base(b)
    for s in range(3): b.bookcase(1.4 + s * 2.9, .2, 2.4, 2.3, .44, rows=5, color='lightwood')
    for tx, tz in ((3.2, m + 1.2), (6.6, m + 1.2), (4.9, m - 2.6)):
        b.lathe([(0, .7), (.72, .7), (.75, .74), (.72, .78), (0, .78)], 'lightwood', 'wood', 24, tx, 0, tz); b.lathe([(.34, 0), (.34, .04), (.07, .1), (.07, .7)], 'white', 'metal', 12, tx, 0, tz)
        for i in range(3): b.box(tx - .25 + i * .22, .81, tz + .1 * (i % 2), .2, .05, .28, ('red', 'blue', 'yellow')[i], bev=.01, ry=i * .5, small=1)
        for ox, oz, r in ((-1, 0, math.pi), (1, 0, 0), (0, -1, math.pi / 2), (0, 1, -math.pi / 2)): chair(b, tx + ox, tz + oz, 'orange', 0, r)
        b.lathe([(.05, 0), (.3, -.22), (.32, -.22)], 'yellow', 'paint', 14, tx, 2.75, tz); b.box(tx, 3.1, tz, .02, .8, .02, 'steel', bev=0, small=1); b.ball(tx, 2.55, tz, .1, 'lamp', 'glow', 8, small=1)
    with b.at(.18, 0, m, math.pi / 2): b.bookcase(-1.6, 0, 2.6, 1.6, .34, rows=3, color='lightwood'); b.bookcase(1.6, 0, 2.6, 1.6, .34, rows=3, color='lightwood')
    for i in range(3): poster(b, i + 1, 4.2 + i * 1.5)
    clock(b, .18, 2.7, m, math.pi / 2)
def vp(b, yte=False):   # văn phòng / y tế
    m = D / 2; base(b)
    for dx, dz in ((2, 1.6), (5, 1.6), (2, m + 1.2)):
        b.box(dx, .76, dz, 1.6, .06, .8, 'lightwood', 'wood', bev=.02); b.box(dx, .4, dz - .34, 1.5, .7, .05, 'white', bev=.01); [b.box(dx + g * .72, .37, dz, .06, .74, .7, 'white', bev=.01, small=2) for g in (-1, 1)]
        b.box(dx, 1.08, dz - .17, .66, .42, .04, 'black', bev=.02); b.box(dx, 1.08, dz - .14, .6, .36, .01, 'sky', 'glow', bev=0, small=2); b.box(dx, .84, dz - .19, .08, .14, .06, 'steel', bev=0, small=1); b.box(dx, .8, dz + .1, .46, .02, .16, 'white2', bev=.01, small=1); b.box(dx + .55, .85, dz + .05, .2, .12, .28, 'coral', bev=.01, small=1)
        with b.at(dx, 0, dz + .75, -math.pi / 2): chair(b, 0, 0, 'navy')
    with b.at(RW - .3, 0, 1.2, -math.pi / 2): b.box(0, .9, .2, 1.7, 1.8, .46, 'mint' if yte else 'steel', bev=.03); [b.box(g * .42, .9, .45, .78, 1.7, .03, 'white2', bev=.02, small=2) for g in (-1, 1)]
    if yte:
        with b.at(RW - .75, 0, 7.2): b.box(0, .45, 0, .95, .12, 2.1, 'white', bev=.05); b.box(0, .56, 0, .9, .14, 2.0, 'mint', 'fabric', bev=.06); b.box(0, .68, -.75, .7, .14, .4, 'white', 'fabric', bev=.06); [b.box(i * .4, .2, j * .9, .06, .4, .06, 'steel', 'metal', bev=0) for i in (-1, 1) for j in (-1, 1)]
        b.box(RW - .16, 2.2, 7.2, .04, .7, .7, 'white', bev=.02); b.box(RW - .19, 2.2, 7.2, .03, .5, .16, 'red', bev=0); b.box(RW - .195, 2.2, 7.2, .03, .16, .5, 'red', bev=0)
    else:
        for i in range(3): poster(b, i + 3, 4.6 + i * 1.6)
    clock(b, .18, 2.6, m, math.pi / 2); b.planter(4.7, 11.0, .8, .5, .5, 0, 'white', ('pink', 'yellow'))
SCHOOL = {'tr_sau': back, 'tr_bien': sea, 'tr_hl': corr, 'tr_vach': panel, 'tr_hoi': end, 'tr_san': floor, 'tr_san0': lambda b: floor(b, True), 'tr_hls': corfl, 'tr_hls0': lambda b: corfl(b, True), 'tr_cot': bay, 'tr_cot0': lambda b: bay(b, False), 'tr_thang': stair, 'tr_thangt': lambda b: stair(b, True), 'tr_mai': roof, 'tr_maiA': lambda b: roof(b, True), 'tr_sanh': entry,
  'p_lop': lop, 'p_nhac': lambda b: lop(b, 'nhac'), 'p_ve': lambda b: lop(b, 've'), 'p_tn': lambda b: lop(b, 'tn'), 'p_tv': thuvien, 'p_vp': vp, 'p_yte': lambda b: vp(b, True)}
