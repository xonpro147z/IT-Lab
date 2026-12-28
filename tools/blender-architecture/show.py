# Sân thi đấu giáo dục (từ 2.20): sân khấu Rung chuông vàng, khán đài, bục, hình học sinh vẽ gộp, đạo cụ Vịnh Tri Thức. Thiết kế riêng của IT Island, dấu nhận là vảy mai rùa sáu cạnh.
# Gốc toạ độ ở mặt sàn, mặt trước quay ra +z, đơn vị mét.
from kit import *
S, C = math.sin, math.cos
NAVY, TEAL, SUN, CORAL, CREAM = '#0d3f45', '#0b7f76', '#ffc53d', '#e2604a', '#fff3d9'
hexa = lambda r, a0=0: [(S(a0 + i * math.pi / 3) * r, C(a0 + i * math.pi / 3) * r) for i in range(6)]
def slab(b, x, y, z, r, h, c, mat='stone', bev=.06, a0=0):   # tấm sáu cạnh nằm
    with b.at(x, y + h / 2, z, 0, 1, rx=-math.pi / 2): b.prism(hexa(r, a0), h, c, mat, bev=bev)
def isle(b):   # mặt sân tròn lát vảy mai rùa, bờ đá, viền sáng
    b.lathe([(0, -1.6), (14, -1.6), (19.6, -1.0), (20.6, -.42), (20.4, -.12), (19.4, -.03), (0, -.03)], '#e8cf9c', 'pave', 64, hard=.5); b.lathe([(19.5, -.02), (19.5, .16), (20.1, .16), (20.2, -.1)], TEAL, 'stone', 64); b.lathe([(19.62, .15), (19.62, .2), (19.86, .2), (19.86, .15)], SUN, 'glow', 64)
    R = 2.05
    for i in range(-6, 7):
        for j in range(-6, 7):
            x = i * R * 1.76; z = j * R * 1.53 * 1.0 + 0; x += (j % 2) * R * .88; d = math.hypot(x, z)
            if d < 17.6: slab(b, x, -.03, z, R * .955, .06, ('#f3dfb4', '#ecd3a0', '#f7e6c2')[(i * 2 + j) % 3], 'pave', bev=.05)
def sidewing(b, g):   # cánh gà hai bên màn hình: vảy xếp tầng
    for k, (x, y, r, c) in enumerate(((7.6, 2.2, 1.5, TEAL), (8.7, 4.6, 1.35, NAVY), (7.7, 6.9, 1.2, TEAL), (9.6, 1.4, 1.1, SUN), (9.9, 6.3, .9, CORAL), (8.6, 8.9, .8, SUN))):
        with b.at(g * x, y, -.35 - .12 * k, 0): b.prism(hexa(r), .34, c, 'paint', bev=.09); b.prism(hexa(r * .62), .42, CREAM if k % 2 else SUN, 'glow' if k in (1, 4) else 'paint', bev=.06, small=2)
def stageset(b):   # bệ sân khấu có bậc, khung màn hình, giàn đèn, giàn chuông
    b.lathe([(0, 0), (9.4, 0), (9.4, .72), (9.2, .9), (0, .9)], '#b98a52', 'wood', 48, 0, 0, -2.2, a0=-1.25, a1=1.25); b.lathe([(9.42, .3), (9.5, .34), (9.5, .5), (9.42, .54)], SUN, 'glow', 48, 0, 0, -2.2, a0=-1.25, a1=1.25)
    b.box(0, .45, -1.4, 19.6, .9, 3.6, '#a87843', 'wood', bev=.12, seg=1.6)
    for k in range(3): b.box(0, .15 + .3 * k, 7.9 - .5 * k, 4.6 - .3 * k, .3, .62, CREAM, 'stone', bev=.05)
    for g in (-1, 1):
        b.box(g * 2.5, .5, 7.35, .34, 1.0, 1.5, TEAL, 'stone', bev=.08); b.ball(g * 2.5, 1.22, 7.9, .26, SUN, 'glow', 14); sidewing(b, g)
        for y in (3.0, 6.0, 8.9): b.box(g * 6.9, y, -.4, .34, 2.6, .5, NAVY, 'metal', bev=.07)
    b.box(0, 7.25, -.42, 13.3, 5.5, .5, NAVY, 'metal', bev=.16); b.box(0, 7.25, -.18, 12.75, 4.95, .12, '#123238', 'metal', bev=.04)   # khung màn hình 12.4 × 4.6, tâm y = 7.25
    b.box(0, 10.4, -.1, 15.6, .36, .7, SUN, 'metal', bev=.1)
    with b.at(0, 10.85, .1): b.prism(hexa(1.1), .5, TEAL, 'paint', bev=.1); b.prism(hexa(.72), .62, SUN, 'glow', bev=.08)
    for i in range(7):   # đèn sân khấu dưới giàn
        x = -6.6 + i * 2.2
        with b.at(x, 10.1, .5, 0, 1, .75): b.cyl(0, -.5, 0, .3, .6, NAVY, 'metal', 14, .2); b.cyl(0, -.56, 0, .25, .08, CREAM, 'glow', 14)
    for g in (-1, 1): b.box(g * 7.5, 5.35, -.1, .4, 10.1, .5, SUN, 'metal', bev=.08)
def gantry(b):   # giàn treo chuông: hai cột sơn son, xà cong đầu rồng cách điệu bằng vảy
    for g in (-1, 1):
        b.lathe([(0, 0), (.62, 0), (.62, .3), (.44, .42), (.3, .62), (.27, 3.6), (.34, 3.75), (0, 3.8)], CORAL, 'paint', 18, g * 1.75); b.lathe([(.47, .34), (.5, .38), (.5, .48), (.44, .52)], SUN, 'metal', 18, g * 1.75)
        b.tube([(g * 1.75, 3.7, 0), (g * 2.3, 3.95, 0), (g * 2.75, 4.35, 0), (g * 2.85, 4.75, 0)], [.24, .22, .16, .05], SUN, 'metal', 10)
    b.tube([(-1.9, 3.72, 0), (-1, 3.95, 0), (0, 4.05, 0), (1, 3.95, 0), (1.9, 3.72, 0)], .26, CORAL, 'paint', 12); b.box(0, 3.55, 0, 3.4, .16, .3, SUN, 'metal', bev=.05)
    with b.at(0, 4.35, 0): b.prism(hexa(.42), .34, SUN, 'metal', bev=.07)
def bell(b):   # chuông: gốc ở móc treo, thân buông xuống 2.1 m
    b.tube([(-.16, -.02, 0), (-.13, .13, 0), (0, .2, 0), (.13, .13, 0), (.16, -.02, 0)], .06, '#a86f14', 'metal', 8)
    b.lathe([(1.02, -2.02), (1.06, -2.1), (1.16, -2.1), (1.2, -2.0), (1.06, -1.72), (.9, -1.2), (.82, -.62), (.68, -.24), (.4, -.06), (0, 0)], '#ffbf2e', 'metal', 36, hard=.75); b.lathe([(1.0, -2.05), (.84, -1.2), (.72, -.5), (0, -.2)], '#8a5a10', 'metal', 28)
    for y, r in ((-1.74, 1.07), (-1.62, 1.03), (-.56, .82)): b.lathe([(r, y - .05), (r + .06, y), (r, y + .05)], '#d98f12', 'metal', 36)
    for i in range(12): a = i / 12 * 6.283; b.ball(S(a) * .93, -1.06, C(a) * .93, .07, '#fff0a8', 'metal', 8, small=1)
    for a in (0, 2.094, 4.189):   # sao trống đồng ba mặt
        with b.at(S(a) * .9, -1.12, C(a) * .9, a, rx=-.14): b.prism([(S(i / 16 * 6.283) * (.3 if i % 2 == 0 else .13), C(i / 16 * 6.283) * (.3 if i % 2 == 0 else .13)) for i in range(16)], .1, '#fff0a8', 'metal', bev=.02)
def clapper(b): b.cyl(0, -1.9, 0, .045, 1.7, '#8a5a10', 'metal', 8); b.ball(0, -1.95, 0, .22, '#a86f14', 'metal', 14)
def pod(b):   # bục đứng của một em: đế sáu cạnh, mặt trước có ô gắn số; phần 'tint' đổi màu theo trạng thái
    slab(b, 0, 0, 0, .74, .2, NAVY, 'metal', bev=.05, a0=math.pi / 6); slab(b, 0, .2, 0, .66, .26, 'white', 'tint', bev=.05, a0=math.pi / 6); slab(b, 0, .46, 0, .7, .08, CREAM, 'stone', bev=.03, a0=math.pi / 6)
    with b.at(0, .3, .6, 0, 1, -.12): b.box(0, 0, 0, .52, .36, .08, CREAM, 'paint', bev=.04)
def tiers(b):   # một nhịp khán đài 6 m, ba bậc, ghế mai rùa; mặt trước quay +z, bậc cao dần về -z
    for k in range(3):
        b.box(0, .25 + .55 * k, -1.35 * k, 6.0, .5 + 1.1 * k, 1.35, ('#d9cbb8', '#cfbfa8', '#c5b39a')[k], 'stone', bev=.07); b.box(0, .53 + 1.1 * k * 1.0 - .0, -1.35 * k - .25, 5.8, .1, .7, (TEAL, CORAL, TEAL)[k], 'paint', bev=.04)
    b.box(0, 2.2, -3.55, 6.0, 4.4, .24, NAVY, 'paint', bev=.08)
    for x in (-2, 0, 2):
        with b.at(x, 3.7, -3.4): b.prism(hexa(.5), .16, SUN if x else CORAL, 'paint', bev=.05)
    b.box(0, 4.48, -3.55, 6.1, .16, .34, SUN, 'metal', bev=.05)
def rescue(b):   # sân cứu trợ: bệ tròn, phao cứu sinh dựng thành cổng
    b.lathe([(0, 0), (1.9, 0), (1.9, .1), (1.75, .2), (0, .2)], CREAM, 'stone', 36); b.lathe([(1.2, .2), (1.2, .25), (1.5, .25), (1.5, .2)], CORAL, 'glow', 36)
    for i in range(8):
        a0, a1 = i / 8 * 6.283, (i + 1) / 8 * 6.283; b.tube([(S(t) * 1.25, 1.75 + C(t) * 1.25, -1.1) for t in np.linspace(a0, a1, 6)], .27, 'white' if i % 2 else CORAL, 'paint', 12)
def winpod(b):   # bục vinh danh ba bậc
    for x, h, c, w in ((0, 1.15, SUN, 1.7), (-1.65, .8, '#cfd9de', 1.5), (1.65, .5, '#e39a5f', 1.5)):
        b.box(x, h / 2, 0, w, h, 1.5, NAVY, 'metal', bev=.08); b.box(x, h - .05, 0, w + .08, .14, 1.58, c, 'metal', bev=.05)
        with b.at(x, h * .5, .78): b.prism(hexa(min(.42, h * .44)), .1, c, 'metal', bev=.03)
# hình học sinh vẽ gộp: cao 1.75 m, đứng, mắt nướng sẵn. tint = màu áo / da / tóc
def figbody(b):
    for g in (-1, 1): b.box(g * .12, .07, .04, .19, .14, .3, '#f4f1ea', bev=.05); b.lathe([(.1, .12), (.115, .5), (.12, .62)], '#30466b', 'fabric', 10, g * .12)
    b.lathe([(.27, .52), (.3, .6), (.29, .85), (.22, 1.08), (.1, 1.14), (0, 1.14)], 'white', 'tint', 16, hard=2); b.lathe([(.29, .5), (.31, .54), (.3, .62)], '#30466b', 'fabric', 16)
def figarm(b): [b.tube([(g * .22, 1.02, 0), (g * .35, .84, .02), (g * .37, .62, .05)], [.085, .075, .07], 'white', 'tint', 8) for g in (-1, 1)]
def figup(b): [b.tube([(g * .22, 1.0, 0), (g * .42, 1.18, .02), (g * .5, 1.48, .03)], [.085, .075, .07], 'white', 'tint', 8) for g in (-1, 1)]
def figpull(b): [b.tube(p, [.085, .075, .075], 'white', 'tint', 8) for p in ([(-.22, 1.02, 0), (-.33, .9, .28), (-.22, .81, .56)], [(.22, 1.02, 0), (.1, .9, .27), (-.2, .868, .373)])]   # hai tay nắm dây bên hông, khớp dây cao 0.94 m khi người ngả 0.3 rad
def figseat(b):   # người ngồi lái: thân và hai tay đưa ra vô lăng, không có chân
    b.lathe([(.27, .52), (.3, .6), (.29, .85), (.22, 1.08), (.1, 1.14), (0, 1.14)], 'white', 'tint', 16, hard=2); [b.tube([(g * .22, 1.0, 0), (g * .34, .86, .2), (g * .2, .84, .44)], [.085, .075, .07], 'white', 'tint', 8) for g in (-1, 1)]
def fighead(b):
    b.ball(0, 1.4, 0, .31, 'white', 'tint', 18, k=(1, .97, .95))
    for g in (-1, 1): b.ball(g * .115, 1.41, .275, .043, '#22262e', 'paint', 8, k=(1, 1.35, .5), small=2); b.ball(g * .1, 1.433, .297, .013, 'white', 'glow', 6, small=1)
    b.tube([(-.055, 1.3, .285), (0, 1.283, .295), (.055, 1.3, .285)], .013, '#8a3b2e', 'paint', 5, small=1)
def fighair(b): b.lathe([(.318, 1.46), (.345, 1.53), (.33, 1.62), (.22, 1.735), (0, 1.765)], 'white', 'tint', 18, 0, 0, -.025, hard=2); b.lathe([(.325, 1.27), (.335, 1.46)], 'white', 'tint', 14, 0, 0, -.02, a0=1.75, a1=4.53)
# ---------- Vịnh Tri Thức: đạo cụ quanh đường đua ----------
def books(b):   # chồng sách khổng lồ
    y = 0
    for i, (w, d, h, c) in enumerate(((5.2, 3.8, 1.0, TEAL), (4.7, 3.5, .8, SUN), (4.9, 3.4, 1.1, CORAL), (4.0, 3.0, .7, '#5aa0e8'))):
        with b.at(0, y, 0, (.1, -.22, .16, -.05)[i]): b.box(0, h / 2, 0, w - .3, h - .24, d - .2, '#fff6e2', 'fabric', bev=.05); [b.box(0, q, 0, w, .13, d, c, 'paint', bev=.05) for q in (.065, h - .065)]; b.box(-w / 2, h / 2, 0, .16, h, d, c, 'paint', bev=.06); b.box(-w / 2 - .06, h / 2, 0, .1, h * .5, d * .5, CREAM, 'paint', bev=.03, small=1)
        y += h
def pencil(b):   # bút chì cắm nghiêng làm cột mốc
    with b.at(0, 0, 0, 0, 1, 0, .12): b.lathe([(.55, 0), (.55, 6.2)], SUN, 'paint', 6); b.lathe([(.55, 6.2), (.2, 7.4)], '#f3d3a2', 'wood', 6); b.lathe([(.2, 7.4), (0, 8.0)], NAVY, 'paint', 6); b.lathe([(.6, .4), (.6, 1.0)], '#cfd9de', 'metal', 12); b.lathe([(0, 0), (.56, 0), (.56, .4)], CORAL, 'paint', 12)
def globe(b):   # quả địa cầu trên giá
    b.lathe([(0, 0), (1.6, 0), (1.5, .35), (.4, .6), (.3, 1.2), (0, 1.2)], '#a87843', 'wood', 24); b.ball(0, 3.5, 0, 1.9, '#4db6d8', 'paint', 28)
    for a, e, r in ((.3, .3, .9), (1.4, -.2, .7), (2.6, .5, .8), (3.9, 0, 1.0), (5.1, -.5, .6), (.9, .9, .5), (4.6, .8, .55)): b.ball(S(a) * C(e) * 1.42, 3.5 + S(e) * 1.42, C(a) * C(e) * 1.42, r * .72, '#7cc65a', 'leaf', 12)
    b.tube([(S(t) * 2.25, 3.5 + C(t) * 2.25, 0) for t in np.linspace(.35, 3.5, 14)], .13, SUN, 'metal', 8)
def beacon(b):   # hải đăng đầu vịnh
    b.lathe([(0, 0), (2.4, 0), (2.2, .8), (1.7, 1.0), (1.05, 8.4), (0, 8.4)], CREAM, 'plaster', 28); [b.lathe([(1.66 - y * .083 + .03, y), (1.66 - (y + 1.2) * .083 + .03, y + 1.2)], CORAL, 'plaster', 28) for y in (1.9, 4.3, 6.7)]
    b.cyl(0, 8.4, 0, 1.6, .24, NAVY, 'metal', 28); b.cyl(0, 8.6, 0, .85, 1.3, '#ffe9a0', 'glow', 20); b.lathe([(1.3, 9.9), (1.1, 10.3), (0, 11.2)], CORAL, 'tile', 24); b.ball(0, 11.3, 0, .18, SUN, 'metal', 10)
def shell(b):   # mai rùa giữa vịnh: vòm vảy lớn
    b.lathe([(15, 0), (14.6, .9), (12.8, 3.3), (9.6, 5.6), (5.2, 7.1), (0, 7.7)], '#3f7f63', 'leaf', 48, hard=2)
    for n, t, r in ((1, 0, 2.9), (6, .36, 2.5), (12, .72, 2.35), (18, 1.08, 2.0)):
        for i in range(n):
            a = (i + (.5 if n == 12 else 0)) / n * 6.283; x, y, z = S(a) * S(t) * 15.2, C(t) * 7.75, C(a) * S(t) * 15.2; e = math.atan2(S(t) * 7.75, C(t) * 15.2)
            with b.at(x, y - .12, z, a, 1, e): slab(b, 0, 0, 0, r, .42, ('#6fb06a', '#8cc77a', '#5b9e74')[(i + n) % 3], 'stone', bev=.16)
def tree(b):   # cây tán tròn ba tầng lá
    b.lathe([(.34, 0), (.22, .4), (.18, 1.7), (0, 1.8)], '#8a5a33', 'wood', 9)
    for x, y, z, r, c in ((0, 2.5, 0, 1.25, '#5aa947'), (.75, 2.05, .35, .8, '#4c9a44'), (-.7, 2.15, .3, .78, '#6dbb52'), (.1, 3.35, -.1, .85, '#7cc65a'), (-.1, 2.1, -.75, .75, '#4c9a44')): b.ball(x, y, z, r, c, 'leaf', 12)
def blossom(b):   # cây hoa hồng nhạt
    b.lathe([(.3, 0), (.2, .4), (.16, 1.5), (0, 1.6)], '#7a4b35', 'wood', 9)
    for x, y, z, r, c in ((0, 2.2, 0, 1.1, '#ff9fb4'), (.7, 1.9, .3, .7, '#ffb7c5'), (-.65, 2.0, .2, .72, '#ff8fa8'), (0, 2.95, 0, .72, '#ffc7d1')): b.ball(x, y, z, r, c, 'leaf', 12)
def drum(b):   # trống cổ vũ
    b.lathe([(0, .5), (.8, .5), (1.02, .9), (1.05, 1.3), (1.02, 1.7), (.8, 2.1), (0, 2.1)], CORAL, 'paint', 24, hard=2); b.cyl(0, 2.08, 0, .8, .08, CREAM, 'fabric', 24); b.lathe([(.8, 2.02), (.88, 2.06), (.88, 2.18), (.8, 2.2)], SUN, 'metal', 24)
    for i in range(3): a = i * 2.094; b.tube([(S(a) * 1.15, 0, C(a) * 1.15), (S(a) * .8, .8, C(a) * .8)], .1, '#7a4b25', 'wood', 8)
SHOW = {f.__name__: f for f in (isle, stageset, gantry, bell, clapper, pod, tiers, rescue, winpod, figbody, figarm, figup, figpull, figseat, fighead, fighair, books, pencil, globe, beacon, shell, tree, blossom, drum)}
