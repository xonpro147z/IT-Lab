# Đạo cụ trong các trò riêng của đảo: Đường đua Bo Mạch, Phòng pha Ánh sáng, Đảo Phao Lăn. Thiết kế riêng, không theo hãng nào.
# Đơn vị và gốc toạ độ giống khối cũ trong mg-design.js (đặt với tỉ lệ s), mặt trước quay ra +z.
from kit import *
S, C = math.sin, math.cos
def pads(b, w, n, y=.18):   # hàng chân mạ vàng quanh chip
    for i in range(n):
        o = -w + 2 * w * (i + .5) / n
        for g in (-1, 1): b.box(o, y, g * (w + .55), .42, .16, 1.1, 'gold', 'metal', bev=.05, small=2); b.box(g * (w + .55), y, o, 1.1, .16, .42, 'gold', 'metal', bev=.05, small=2)
def cpu(b):   # chip khổng lồ: đế xanh, nắp kim loại hai tầng, viền sáng, hình hòn đảo ở giữa
    b.box(0, .3, 0, 6.6, .5, 6.6, 'teal', 'paint', bev=.14, seg=1.6); pads(b, 3.05, 8); b.box(0, .62, 0, 5.9, .2, 5.9, 'navy', bev=.08)
    b.box(0, 1.05, 0, 5.2, .8, 5.2, 'white2', 'metal', bev=.22); b.box(0, 1.5, 0, 4.3, .22, 4.3, 'metal', 'metal', bev=.1); b.box(0, 1.6, 0, 3.3, .1, 3.3, 'sky', 'glow', bev=.04); b.box(0, 1.65, 0, 3.0, .14, 3.0, 'purple', bev=.06)
    b.lathe([(1.05, 0), (.9, .16), (.5, .26), (0, .3)], 'yellow', 'paint', 18, 0, 1.72, 0, hard=2); b.tube([(0, 1.9, 0), (.1, 2.35, 0), (.34, 2.75, 0)], [.12, .1, .08], 'wood2', 'wood', 7)
    for a in np.linspace(0, 6.283, 7)[:-1]: b.tube([(.34, 2.75, 0), (.34 + C(a) * .4, 2.82, S(a) * .4), (.34 + C(a) * .75, 2.6, S(a) * .75)], [.1, .12, .03], 'green', 'leaf', 5)
    for x in (-2.5, 2.5): b.box(x, .78, 2.62, .5, .3, .3, 'orange', bev=.06, small=1); b.box(x, .78, -2.62, .5, .3, .3, 'coral', bev=.06, small=1)
def ram(b):   # thanh nhớ dựng trong khe: tản nhiệt gợn sóng, dải sáng trên lưng, chân vàng
    b.box(0, .25, 0, 2.2, .5, 8, 'navy', bev=.12); [b.box(0, .62, s * 3.85, 1.5, .8, .5, 'white', bev=.12) for s in (-1, 1)]; b.box(0, .62, 0, .5, .5, 7, 'gold', 'metal', bev=.04)
    b.box(0, 2.5, 0, .5, 3.6, 7.2, 'green', bev=.05); b.box(0, 2.75, 0, 1.15, 2.7, 7.0, 'coral', bev=.18, seg=1.4)
    for i in range(9): z = -3 + i * .75; [b.box(g * .62, 2.75, z, .16, 2.2, .34, 'red', bev=.06, small=1) for g in (-1, 1)]
    for g in (-1, 1): b.box(g * .66, 2.75, 0, .08, .9, 3.2, 'cream', bev=.03); b.box(g * .7, 2.75, -.7, .06, .3, 1.2, 'navy', bev=.02, small=1); b.box(g * .7, 2.75, .8, .06, .3, .9, 'yellow', bev=.02, small=1)
    for i in range(6): b.box(0, 4.3, -2.75 + i * 1.1, .7, .34, .95, ('pink', 'yellow', 'mint', 'sky', 'lilac', 'orange')[i], 'glow', bev=.12)
def capacitor(b):   # tụ điện: vỏ nhựa bo tròn, dải âm, nắp khía chữ thập
    b.cyl(0, 0, 0, 1.75, .3, 'navy', n=24, bev=.1); b.lathe([(0, .3), (1.42, .3), (1.5, .42), (1.5, .75), (1.38, .85), (1.38, .98), (1.5, 1.1), (1.5, 3.95), (1.4, 4.15), (1.2, 4.2)], 'blue', 'paint', 26); b.cyl(0, 4.12, 0, 1.24, .14, 'white2', 'metal', 24)
    b.lathe([(1.52, 1.12), (1.52, 3.94)], 'white', 'paint', 26, a0=-.42, a1=.42)
    for i in range(4): b.box(0, 1.55 + i * .62, 1.53, .5, .14, .06, 'navy', bev=.02, small=1)
    for r in (0, 1.571): b.box(0, 4.28, 0, 1.9, .07, .14, 'steel', 'metal', bev=.02, ry=r, small=1)
    b.lathe([(1.53, 3.2), (1.56, 3.24), (1.56, 3.46), (1.53, 3.5)], 'sky', 'glow', 26)
def caps(b):   # cụm ba tụ nhỏ
    for x, z, k, c in ((0, 0, .8, 'purple'), (1.9, .7, .6, 'teal'), (.6, 1.9, .5, 'orange')):
        with b.at(x, 0, z, .7 * x, k): b.cyl(0, 0, 0, 1.6, .28, 'navy', n=20, bev=.08); b.lathe([(0, .28), (1.4, .28), (1.4, 3.4), (1.28, 3.62), (0, 3.66)], c, 'paint', 20); b.lathe([(1.42, .5), (1.42, 3.36)], 'cream', 'paint', 20, a0=-.4, a1=.4); b.cyl(0, 3.6, 0, 1.05, .1, 'metal', 'metal', 18, small=2)
def fan(b):   # quạt tản nhiệt nằm: khung vuông khoét tròn, đèn viền; cánh là mô hình riêng
    for g in (-1, 1): b.box(g * 3.0, .6, 0, .5, 1.2, 4.3, 'white', bev=.12); b.box(0, .6, g * 3.0, 4.3, 1.2, .5, 'white', bev=.12)
    for a in (-1, 1):
        for c in (-1, 1): b.cyl(a * 2.72, 0, c * 2.72, .62, 1.24, 'white', n=16, bev=.08); b.cyl(a * 2.72, 1.2, c * 2.72, .3, .12, 'gold', 'metal', 10, small=2)
    b.lathe([(2.75, .1), (2.75, 1.2), (2.95, 1.2), (2.95, .1)], 'cream', 'paint', 36); b.lathe([(2.72, .86), (2.6, .9), (2.6, 1.06), (2.72, 1.1)], 'sky', 'glow', 36); b.cyl(0, .02, 0, 2.8, .1, 'navy', n=30)
    for i in range(4): b.box(C(i * 1.571 + .4) * 1.7, .3, S(i * 1.571 + .4) * 1.7, 2.2, .2, .22, 'steel', 'metal', bev=.05, ry=-(i * 1.571 + .4), small=2)
def fanblade(b):
    b.lathe([(0, .35), (.78, .35), (.82, .5), (.82, 1.0), (.6, 1.2), (0, 1.26)], 'coral', 'paint', 22); b.cyl(0, 1.22, 0, .4, .08, 'white', n=16)
    for i in range(7):
        a = i / 7 * 6.283; P = []
        for t in np.linspace(0, 1, 5): r = .7 + t * 1.72; q = a + t * .55; w = .34 + .26 * t; P.append([(S(q - w / r * 1.1) * r, .62 + .24 * (1 - t * .3), C(q - w / r * 1.1) * r), (S(q + w / r * 1.1) * r, .62 - .16 * (1 - t * .3), C(q + w / r * 1.1) * r)])
        for u, v in zip(P, P[1:]): c = 'pink' if i % 2 else 'coral'; b.quad(u[0], u[1], v[1], v[0], c); b.quad(u[1], u[0], v[0], v[1], c)
def gpu(b):   # card đồ hoạ nằm nghiêng như toà nhà: hai quạt, tản nhiệt, cổng màn hình
    b.box(0, .3, 0, 11, .6, 5.6, 'navy', bev=.12); b.box(0, 1.9, 0, 10.6, 2.6, 4.6, 'white2', bev=.34, seg=1.8); b.box(0, 1.9, 0, 10.75, .34, 4.75, 'purple', 'glow', bev=.06)
    for i in range(20): b.box(-4.9 + i * .515, 1.0, 0, .1, .8, 4.72, 'steel', 'metal', bev=0, small=1)
    for x in (-2.7, 2.7):
        b.cyl(x, 3.1, 0, 2.05, .3, 'dark', n=30, bev=.08); b.lathe([(2.05, 0), (2.2, .1), (2.2, .3), (1.98, .36), (1.94, .1)], 'sky', 'glow', 30, x, 3.12, 0); b.cyl(x, 3.35, 0, .5, .24, 'white', n=16)
        for i in range(9): a = i / 9 * 6.283; b.box(x + C(a) * 1.18, 3.42, S(a) * 1.18, 1.35, .07, .5, 'coral' if i % 3 else 'yellow', bev=.02, ry=-a + .35, rx=.4, small=2)
    b.box(-5.45, 2.2, 0, .16, 3.8, 5.0, 'metal', 'metal', bev=.04); [b.box(-5.56, 2.6, z, .1, .6, 1.1, 'black', bev=.05, small=2) for z in (-1.5, 0, 1.5)]
def heatsink(b):   # tháp tản nhiệt: các lá nhôm xuyên bốn ống đồng
    b.box(0, .4, 0, 4.2, .8, 3.2, 'metal', 'metal', bev=.14); n = 13 if b.lod < 1 else 7
    for i in range(n): b.box(0, 1.5 + i * 5.2 / (n - 1), 0, 4.6, .15, 2.9, 'white2' if i % 2 else 'sky', 'metal', bev=.03)
    for x in (-1.5, -.5, .5, 1.5):
        for z in (-.8, .8): b.tube([(x, .5, z), (x, 7.1, z)], .17, 'orange', 'metal', 8); b.ball(x, 7.15, z, .2, 'orange', 'metal', 8, small=1)
    b.box(0, 7.0, 0, 4.8, .3, 3.1, 'purple', bev=.1); b.box(0, 7.2, 0, 3.6, .1, 2.1, 'lilac', 'glow', bev=.03)
def led(b):   # đèn báo: bóng nhựa trong màu trên hai chân
    [b.tube([(x, 0, 0), (x, 1.3, 0)], .1, 'metal', 'metal', 7) for x in (-.4, .4)]; b.cyl(0, 1.25, 0, 1.15, .3, 'cream', n=22, bev=.08); b.lathe([(0, 1.5), (.95, 1.5), (.98, 1.6), (.98, 2.6), (.8, 3.25), (.42, 3.62), (0, 3.72)], 'yellow', 'glow', 22, hard=1.2)
def start(b):   # cổng xuất phát như khe cắm: hai trụ, dầm có dải caro do game vẽ ở mặt trước (y 6,2..7,8)
    for s in (-1, 1):
        x = s * 7.6; b.box(x, .3, 0, 2.6, .6, 2.6, 'navy', bev=.12); b.box(x, 3.7, 0, 1.6, 6.4, 1.6, 'purple', bev=.2, seg=1.2); b.box(x, 3.7, 0, 1.72, 5.4, .5, 'lilac', 'glow', bev=.08); [b.box(x, 1.2 + i * 1.1, .84, 1.0, .34, .12, 'gold', 'metal', bev=.05, small=2) for i in range(5)]
        b.lathe([(0, 0), (.85, 0), (.85, .3), (.6, .5), (.6, .9), (.42, 1.3), (0, 1.4)], 'yellow', 'glow', 18, x, 8.0, 0)
    b.box(0, 7.0, 0, 16.4, 2.1, 1.1, 'navy', bev=.24, seg=2); [b.box(0, 7.0 + g * 1.12, 0, 16.6, .16, 1.24, 'gold', 'metal', bev=.05) for g in (-1, 1)]
def light3(b):   # hộp đèn hiệu treo dưới dầm; ba mắt đèn do game bật
    b.box(0, 0, 0, 4.6, 1.5, .7, 'black', bev=.28);
    for x in (-1.45, 0, 1.45):
        with b.at(x, 0, .34, 0, 1, math.pi / 2): b.lathe([(.6, 0), (.6, .34), (.5, .34), (.48, .06), (0, .02)], 'dark', 'paint', 20)
    for x in (-1.7, 1.7): b.box(x, 1.0, 0, .16, .8, .16, 'metal', 'metal', bev=.03)
def stand(b):   # khán đài ba bậc có mái, ghế màu
    for i in range(3): b.box(0, .45 + i * .75, -i * 1.5, 13, .9, 1.5, 'white2', 'stone', bev=.06, seg=2); b.box(0, .2 + i * .37, -i * 1.5, 13, .4 + i * .75, 1.5, 'stone2', 'stone', bev=.02)
    for i in range(3):
        for k in range(12): b.box(-5.95 + k * 1.08, 1.02 + i * .75, -i * 1.5 - .1, .82, .22, .8, ('coral', 'yellow', 'teal', 'sky')[(k + i) % 4], bev=.07, small=2); b.box(-5.95 + k * 1.08, 1.4 + i * .75, -i * 1.5 - .5, .82, .62, .16, ('coral', 'yellow', 'teal', 'sky')[(k + i) % 4], bev=.06, small=2)
    for s in (-1, 1): b.tube([(s * 6.3, 0, -3.9), (s * 6.3, 5.6, -3.9), (s * 6.3, 6.0, -1.0)], .16, 'navy', 'metal', 8); b.box(s * 6.55, .9, -1.5, .16, 1.8, 4.6, 'navy', bev=.05)
    n = 8
    for i in range(n): b.box(-5.85 + i * 13.4 / n - .0 + .02, 6.0, -1.9, 13.4 / n, .18, 5.4, 'coral' if i % 2 else 'cream', 'fabric', bev=.05, rx=-.1)
def wall(b):   # một đoạn rào dài 4 m (dọc z): khối mềm hai màu, dải sáng trên đỉnh; mặt trong ở x = 0
    for i in (0, 1): b.box(.36, .5, -1 + i * 2, .72, 1.0, 1.96, 'white' if i else 'coral', 'paint', bev=.18)
    b.box(.36, 1.06, 0, .2, .12, 3.9, 'sky', 'glow', bev=.04)
def sign(b):   # biển mũi tên chỉ hướng rẽ (mũi tên chỉ về -x)
    b.box(0, .15, 0, 1.0, .3, 1.0, 'navy', bev=.08); [b.tube([(s * 1.3, 0, 0), (s * 1.3, 2.4, 0)], .1, 'metal', 'metal', 8) for s in (-1, 1)]; b.box(0, 2.3, 0, 4.4, 1.7, .22, 'yellow', bev=.16)
    for x in (-1.2, 0, 1.2):
        for g in (-1, 1): b.box(x, 2.3 + g * .28, .13, .82, .24, .08, 'navy', bev=.03, rz=g * .75)
def mast(b):   # cột đèn cao: bốn bóng
    b.cyl(0, 0, 0, .55, .4, 'navy', n=14); b.tube([(0, .3, 0), (0, 8.4, 0)], [.2, .13], 'white2', 'metal', 10); b.box(0, 8.6, .1, 3.0, 1.2, .3, 'navy', bev=.1)
    for x in (-.75, .75):
        for y in (-.28, .28): b.box(x, 8.6 + y, .28, 1.1, .42, .14, 'lamp', 'glow', bev=.05)
def pylon(b):   # trụ cầu vượt: hình chữ H
    for s in (-1, 1): b.box(s * 5.4, -2.5, 0, 1.1, 5, 1.1, 'teal', bev=.14); b.box(s * 5.4, -.3, 0, 1.6, .5, 1.6, 'gold', 'metal', bev=.08)
    b.box(0, -.35, 0, 11.6, .5, .9, 'teal', bev=.1)
def itembox(b):   # hộp vật phẩm: khối bo tròn có khung, dấu cộng sáng
    b.box(0, 0, 0, 1.12, 1.12, 1.12, 'lilac', 'glow', bev=.2); [b.ball(x * .5, y * .5, z * .5, .17, 'gold', 'metal', 10) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; [b.box(x * .5, y * .5, 0, .2, .2, 0.86, 'white', bev=.07) for x in (-1, 1) for y in (-1, 1)]; [b.box(x * .5, 0, z * .5, .2, .86, .2, 'white', bev=.07) for x in (-1, 1) for z in (-1, 1)]; [b.box(0, y * .5, z * .5, .86, .2, .2, 'white', bev=.07) for y in (-1, 1) for z in (-1, 1)]
    for r in range(4):
        with b.at(0, 0, 0, r * 1.571): b.box(0, 0, .6, .5, .16, .06, 'gold', bev=.03); b.box(0, 0, .6, .16, .5, .06, 'gold', bev=.03)
def kart(b):   # xe đua nhỏ, mũi về +z. Phần 'tint' lấy màu của từng tay đua
    b.box(0, .34, .05, 1.36, .22, 2.6, 'dark', bev=.09); b.box(0, .56, .05, 1.22, .3, 2.5, '#ffffff', 'tint', bev=.14)
    with b.at(0, .62, 1.12): b.ball(0, 0, 0, .62, '#ffffff', 'tint', 18, (.92, .5, 1.15)); b.box(0, .2, .12, .26, .06, 1.0, 'white', bev=.03, rx=.28)
    for s in (-1, 1): b.box(s * .74, .5, .02, .34, .34, 1.15, '#ffffff', 'tint', bev=.15); b.box(s * .74, .5, .02, .38, .1, .9, 'white', bev=.04); b.ball(s * .4, .72, 1.6, .15, 'lamp', 'glow', 10); b.box(s * .42, .62, -1.3, .34, .16, .1, 'red', 'glow', bev=.04)
    b.box(0, .36, 1.78, 1.6, .2, .34, 'white', bev=.09); b.box(0, .38, -1.4, 1.5, .22, .26, 'white', bev=.09)
    b.box(0, .98, -.72, .98, .82, .2, 'navy', bev=.1, rx=-.18); b.box(0, .74, -.3, .92, .12, .8, 'navy', bev=.05); [b.box(s * .48, .82, -.35, .14, .3, .8, 'navy', bev=.06, small=1) for s in (-1, 1)]
    b.tube([(0, .7, .72), (0, 1.02, .5)], .045, 'metal', 'metal', 6); T = np.linspace(0, 6.283, 13)[:-1]; b.tube([(C(t) * .23, 1.06 + S(t) * .17, .47 - S(t) * .13) for t in T], .035, 'black', 'paint', 6, closed=True)
    for s in (-1, 1): b.tube([(s * .3, .5, -1.25), (s * .3, .6, -1.62)], .1, 'metal', 'metal', 10); b.box(s * .5, 1.28, -1.28, .09, .5, .26, 'dark', bev=.03)
    b.box(0, 1.54, -1.34, 1.72, .1, .5, '#ffffff', 'tint', bev=.04, rx=-.12); [b.box(s * .87, 1.56, -1.34, .08, .34, .58, 'white', bev=.03) for s in (-1, 1)]
def wheel(b):   # bánh nằm dọc trục x, tâm ở gốc, bán kính 0,42
    with b.at(0, 0, 0, 0, 1, 0, math.pi / 2):
        b.lathe([(.2, -.19), (.36, -.21), (.42, -.14), (.42, .14), (.36, .21), (.2, .19)], 'black', 'paint', 20, hard=.9); [b.lathe([(0, g * .14), (.24, g * .14), (.27, g * .2)] if g > 0 else [(.27, -.2), (.24, -.14), (0, -.14)], 'white', 'metal', 16) for g in (-1, 1)]
        for i in range(5): a = i / 5 * 6.283; [b.box(C(a) * .14, g * .17, S(a) * .14, .16, .05, .07, 'gold', 'metal', bev=.015, ry=-a, small=1) for g in (-1, 1)]
# ---------- phao lăn ----------
def tube(b):   # phao bơi có bốn dải trắng và dây, bán kính vòng 0,82
    n = 28 if b.lod < 1 else 18; a = np.linspace(0, 6.283, n + 1)[:-1]; P, N, F, K = [], [], [], []; m = 12 if b.lod < 1 else 8
    for i, t in enumerate(a):
        for j in range(m): q = j / m * 6.283; n_ = (S(t) * C(q), S(q), C(t) * C(q)); P.append((S(t) * (.82 + .34 * C(q)), .95 + .34 * S(q), C(t) * (.82 + .34 * C(q)))); N.append(n_)
    I, J = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); I, J = I.ravel(), J.ravel(); u = I * m + J; v = ((I + 1) % n) * m + J; u2 = I * m + (J + 1) % m; v2 = ((I + 1) % n) * m + (J + 1) % m; w = (I * 8 // n) % 2 == 1
    F = np.r_[np.c_[u, v, v2], np.c_[u, v2, u2]]; W = np.r_[w, w]; P, N = np.array(P), np.array(N); [b.push(P, F[W == k], N, '#ffffff', 'paint' if k else 'tint') for k in (False, True)]
    b.tube([(S(t) * 1.2, 1.0 + .05 * C(t * 8), C(t) * 1.2) for t in np.linspace(0, 6.283, 33)[:-1]], .035, 'cream', 'fabric', 5, closed=True, small=1)
def buoy(b):   # phao tiêu có đèn
    b.lathe([(0, -.7), (.9, -.55), (1.1, 0), (.95, .35), (.5, .55)], 'red', 'paint', 20, hard=1.2); b.lathe([(1.11, -.14), (1.13, 0), (1.05, .18)], 'white', 'paint', 20); b.lathe([(.5, .5), (.3, 1.9), (.4, 1.95), (.4, 2.05), (0, 2.05)], 'white', 'paint', 14); b.lathe([(.26, 2.05), (.26, 2.45), (0, 2.6)], 'yellow', 'glow', 12); b.lathe([(.43, 1.0), (.39, 1.35)], 'red', 'paint', 14)
def rock(b, x, z, r, h, c='stone2'): b.lathe([(r * 1.05, -1.5), (r, 0), (r * .8, h * .6), (r * .4, h), (0, h * 1.05)], c, 'stone', 9, x, 0, z, hard=.2)
def palm(b, x, z, h, a):
    P = [(x + S(a) * t * t * h * .28, t * h, z + C(a) * t * t * h * .28) for t in np.linspace(0, 1, 7)]; b.tube(P, np.linspace(.3, .17, 7), 'wood', 'wood', 9); tx, ty, tz = P[-1]
    for i in range(8):
        q = i / 8 * 6.283 + .2; W = [(.05, 0, 0), (.42, .8, .28), (.5, 1.7, .1), (.36, 2.5, -.55), (.03, 3.0, -1.2)]
        for (w0, r0, y0), (w1, r1, y1) in zip(W, W[1:]):
            for g in (-1, 1): e = lambda w, r, y, k: (tx + S(q) * r + C(q) * w * k, ty + y - abs(k) * w * .3, tz + C(q) * r - S(q) * w * k); pts = (e(w0, r0, y0, 0), e(w0, r0, y0, g), e(w1, r1, y1, g), e(w1, r1, y1, 0)); b.quad(*pts, 'green' if i % 2 else 'leaf2', 'leaf'); b.quad(*pts[::-1], 'leaf', 'leaf')
    [b.ball(tx + S(k * 2.1) * .28, ty - .2, tz + C(k * 2.1) * .28, .2, 'wood3', 'wood', 9, small=1) for k in range(3)]
def islet(b):   # đảo nhỏ phía xa: cát, cỏ, dừa, chòi lá
    b.lathe([(9.5, -1.6), (8.2, -.5), (7.2, .25), (5.4, .7)], 'sand', 'plaster', 30, hard=1.5); b.lathe([(5.5, .62), (4.6, 1.15), (2.6, 1.6), (0, 1.75)], 'green', 'leaf', 28, hard=1.5); palm(b, 1.8, 1.0, 6.2, .8); palm(b, -2.4, -.6, 5.0, -1.4); palm(b, .2, -2.6, 5.6, 2.8); rock(b, 5.2, -3.6, 1.7, 1.9); rock(b, -5.6, 2.8, 1.3, 1.2)
    with b.at(-.6, 1.5, 2.2, .3): [b.tube([(x, -.6, z), (x, 2.0, z)], .1, 'wood2', 'wood', 6) for x in (-1.2, 1.2) for z in (-1, 1)]; b.lathe([(2.3, 1.7), (1.2, 2.9), (0, 3.4)], 'yellow', 'fabric', 14, hard=.3); b.box(0, .5, 0, 2.6, .12, 2.2, 'lightwood', 'wood', bev=.03)
def light(b):   # hải đăng
    b.lathe([(6, -1.6), (5, -.2), (3.6, .8), (0, 1.0)], 'stone2', 'stone', 14, hard=.3); [b.lathe([(2.2 - i * .24, 1 + i * 1.7), (2.2 - (i + 1) * .24, 1 + (i + 1) * 1.7)], 'coral' if i % 2 else 'white', 'paint', 24) for i in range(5)]
    b.cyl(0, 9.5, 0, 1.6, .3, 'navy', n=22); b.lathe([(.85, 9.8), (.85, 11.2)], 'yellow', 'glow', 16); b.lathe([(1.25, 11.2), (1.1, 11.6), (.3, 12.4), (0, 12.9)], 'coral', 'paint', 20); [b.tube([(S(t) * 1.45, 9.8, C(t) * 1.45), (S(t) * 1.45, 10.5, C(t) * 1.45)], .05, 'white', 'metal', 5, small=2) for t in np.linspace(0, 6.283, 13)[:-1]]; b.tube([(S(t) * 1.45, 10.5, C(t) * 1.45) for t in np.linspace(0, 6.283, 21)[:-1]], .06, 'white', 'metal', 6, closed=True)
def cloud(b): [b.ball(x, y, z, r, 'white', 'plaster', 18, (1, .72, .9)) for x, y, z, r in ((0, 0, 0, 3.2), (3.2, -.5, .4, 2.3), (-3.3, -.4, .2, 2.5), (1.3, 1.3, -.4, 2.4), (-1.5, 1.0, .5, 2.1), (5.3, -1.0, 0, 1.4), (-5.4, -1.0, 0, 1.5))]
# ---------- phòng ánh sáng ----------
def bench(b):   # bàn thí nghiệm: mặt trắng, thân xanh, ngăn kéo, rãnh dẫn sáng
    b.box(0, 1.0, 0, 11.6, .22, 4.2, 'white', bev=.09, seg=1.2); b.box(0, .5, 0, 11.0, .84, 3.7, 'teal', 'wood', bev=.06, seg=1.2); b.box(0, .06, 0, 10.6, .12, 3.3, 'navy', bev=.02)
    for i in range(4):
        for y in (.33, .7): b.box(-4.05 + i * 2.7, y, 1.87, 2.4, .3, .08, 'mint', 'wood', bev=.04, small=2); b.box(-4.05 + i * 2.7, y, 1.95, .6, .07, .08, 'gold', 'metal', bev=.02, small=1)
def lampbox(b):   # đèn chiếu trên đế xoay; ống kính hướng -z, thân 'tint' theo màu đèn
    b.cyl(0, 0, 0, .55, .16, 'navy', n=20, bev=.05); b.cyl(0, .16, 0, .16, .5, 'metal', 'metal', 12); [b.box(s * .52, .95, 0, .1, .8, .34, 'metal', 'metal', bev=.03) for s in (-1, 1)]; b.box(0, .6, 0, 1.12, .1, .34, 'metal', 'metal', bev=.03)
    with b.at(0, 1.05, 0, 0, 1, -math.pi / 2): b.lathe([(0, -.85), (.36, -.85), (.45, -.7), (.45, .5), (.56, .62), (.56, .84), (.46, .84), (.42, .7), (0, .68)], '#ffffff', 'tint', 24); [b.lathe([(.47, y), (.5, y + .02), (.5, y + .07), (.47, y + .09)], 'white', 'paint', 24, small=2) for y in (-.5, -.3, -.1)]
def screen(b):   # khung màn chiếu, mặt màn (z = 0,06) do game vẽ
    b.box(0, 2.75, -.12, 6.6, 4.3, .2, 'navy', bev=.09); b.box(0, 2.75, -.02, 6.2, 3.9, .1, 'black', 'paint', bev=.02)
    for s in (-1, 1): b.box(s * 2.4, .3, -.1, .3, .7, .3, 'metal', 'metal', bev=.05)
    b.box(0, 5.05, -.1, 3.0, .3, .3, 'gold', 'metal', bev=.08)
def flask(b):   # bình thí nghiệm
    b.lathe([(0, 0), (.42, .02), (.46, .1), (.16, .72), (.16, 1.0), (.22, 1.04), (.22, 1.1), (.12, 1.1)], 'glass', 'glass', 18, hard=.8); b.lathe([(0, .06), (.4, .08), (.24, .42), (0, .43)], '#ffffff', 'tint', 18)
def plant(b): b.lathe([(0, 0), (.3, 0), (.4, .5), (.44, .56), (.34, .56), (.3, .48), (0, .48)], 'coral', 'plaster', 16); [b.tube([(0, .45, 0), (S(a) * .2, .95, C(a) * .2), (S(a) * .55, 1.15 - .1 * (i % 2), C(a) * .55)], [.05, .12, .02], 'green' if i % 2 else 'leaf2', 'leaf', 6) for i, a in enumerate(np.linspace(0, 6.283, 9)[:-1])]
MINI = {f.__name__: f for f in (cpu, ram, capacitor, caps, fan, fanblade, gpu, heatsink, led, start, light3, stand, wall, sign, mast, pylon, itembox, kart, wheel, tube, buoy, islet, light, cloud, bench, lampbox, screen, flask, plant)}
