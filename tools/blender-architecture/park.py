# Khu vui chơi và thể thao thế hệ mới: Cầu Rồng, đu quay ghế xích, sân bóng đá, cột bóng rổ, đàn piano, làng trên cây.
# Kích thước và gốc toạ độ trùng với khối cũ trong dragon.js, carousel.js, school.js, map.js, scenery.js nên va chạm, chỗ ngồi, điểm bấm E không đổi.
from kit import *
S, C = math.sin, math.cos
def cong(b, pts, r, *a, **k):   # ống cong mượt qua các điểm (Catmull-Rom), bán kính nội suy theo
    P = np.array(pts, float); r = np.broadcast_to(r, len(P)).astype(float); q = np.c_[P, r]; q = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]]); o = []; n = (6, 4, 2)[b.lod]
    for i in range(1, len(q) - 2):
        for t in np.arange(n) / n: p0, p1, p2, p3 = q[i - 1:i + 3]; o.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    o = np.array(o + [q[-2]]); b.tube([tuple(p) for p in o[:, :3]], list(np.maximum(o[:, 3], .008)), *a, **k)
# ---------- Cầu Rồng: đường sống lưng đúng công thức trong dragon.js ----------
L_ = math.hypot(94 - 60, 94 - 60); H_ = L_ / 2   # BRIDGE trong school.js
def spine(t): return np.array([S(t * math.pi * 4) * .55, 6.1 + C(t * math.pi * 5) * 1.05 + ((t - .9) * 22 if t > .9 else 0), -H_ + 5.5 + t * (L_ - 10)])
def rad(t): return 1.02 * (.8 + t * 1.7 if t < .12 else 1 - ((t - .12) / .88) ** 2.2 * .86)
def frame(t):
    p, d = spine(t), nrm(spine(min(1, t + .004)) - spine(max(0, t - .004))); r = nrm(np.cross([0, 1., 0], d)); return p, d, r, np.cross(d, r)
def rong(b):
    n, m = [(150, 26), (64, 14), (30, 8)][b.lod]; T = np.linspace(0, 1, n + 1); A = np.linspace(0, 2 * math.pi, m + 1); P, N, K = [], [], []; g1, g2, be, sh = col('#ffbe2e'), col('#f08a1c'), col('#fff0c0'), col('#d9701a')
    for t in T:   # thân: bụng sáng, lưng sẫm dần, vảy nổi theo hàng so le
        p, d, r, u = frame(t); R = rad(t)
        for j, a in enumerate(A):
            q = r * S(a) + u * C(a); up = C(a); row = t * L_ * 1.15; s = 0
            if b.lod == 0 and up > -.55: k = (row + (.5 if int(a / (2 * math.pi) * m) % 2 else 0)) % 1; s = .07 * R * (1 - k)
            P.append(p + q * R * (1 + s) * (1 if up > -.3 else .94)); N.append(q + d * (.5 * s / .07 / max(R, .2) * .25 if s else 0)); K.append(be if up < -.52 else g1 * (1 - max(0, up) * .55) + g2 * max(0, up) * .55 if s < .02 or b.lod else g1 * .7 + sh * .3 * (s / .07 / R) + g2 * .0)
    i = (np.arange(n)[:, None] * (m + 1) + np.arange(m)).ravel(); b.push(P, np.r_[np.c_[i, i + 1, i + m + 2], np.c_[i, i + m + 2, i + m + 1]], N, np.array(K), 'metal')
    for k in range(1, 44 if b.lod < 1 else 22):   # vây lưng hai lớp, lớp trong sáng về đêm
        t = k / (44 if b.lod < 1 else 22); p, d, r, u = frame(t); R = rad(t); h = R * 1.25 + .3; w = R * .5 + .14; o = p + u * R * .92
        for g, c_, f, mt in ((1, 'coral', 1, 'paint'), (0, 'orange', .62, 'glow')):
            if not g and b.lod: continue
            a, e, tp = o - d * w * f, o + d * w * f, o + u * h * f + d * w * 1.3 * f; th = r * (.07 if g else .1)
            for q in (-1, 1): v = [a + th * q, e + th * q, tp]; b.push(v, [(0, 1, 2)], np.broadcast_to(r * q, (3, 3)), c_, mt)
    p, d, r, u = frame(1)   # chóp đuôi hình ngọn lửa
    for k, (l, w) in enumerate(((3.0, .7), (2.0, .6), (2.0, .6), (1.3, .5))): a = (0, .55, -.55, 1.0)[k]; e = nrm(d * C(a) + u * S(a)); f = np.cross(e, r); [b.push([p - f * w * .5 + r * .08 * q, p + f * w * .5 + r * .08 * q, p + e * l], [(0, 1, 2)], np.broadcast_to(r * q, (3, 3)), 'coral' if k % 2 else 'red', 'paint') for q in (-1, 1)]
    for z in (-14.4, 4.8):   # bốn chân quắp vòm
        for s in (-1, 1):
            cong(b, [(s * .5, 5.9, z), (s * 1.45, 5.55, z - .3), (s * 1.9, 4.75, z), (s * 2.05, 4.45, z + .35)], [.42, .4, .26, .22], '#ffbe2e', 'metal', 10); b.ball(s * 1.5, 5.6, z - .3, .36, '#f08a1c', 'metal', 10, small=1)
            for k in (-1, 0, 1): cong(b, [(s * 2.05, 4.45, z + .3 + k * .18), (s * 2.3, 4.3, z + .5 + k * .28), (s * 2.32, 4.02, z + .55 + k * .3)], [.13, .11, .02], 'paper', 'paint', 6, small=2)
    head(b, spine(0) + np.array([0, .35, -.9]))
def head(b, p):   # đầu nhìn về -z, gốc trùng nhóm 'hd' cũ
    with b.at(*p, 0, 1, .12):
        G, O = '#ffbe2e', '#f08a1c'; b.ball(0, .15, .1, 1, G, 'metal', 24, (1.42, 1.22, 1.4)); b.ball(0, .0, -1.35, 1, G, 'metal', 22, (1.02, .66, 1.35)); b.ball(0, .3, -1.0, 1, O, 'metal', 18, (.5, .5, 1.5))   # sọ, mõm, sống mũi
        with b.at(0, -.95, -.95, 0, 1, -.3): b.ball(0, 0, -.2, 1, '#fff0c0', 'paint', 20, (.86, .3, 1.3)); b.ball(0, .2, -.35, 1, 'red', 'paint', 16, (.6, .16, 1.0)); cong(b, [(0, .3, -.2), (0, .42, -.9), (.12, .3, -1.5)], [.24, .2, .05], 'pink', 'paint', 8, small=1)
        for s in (-1, 1):
            b.ball(s * .7, .74, -.86, .5, 'paper', 'paint', 20, (.92, 1, .75)); b.ball(s * .72, .76, -1.18, .3, 'teal', 'glow', 16, (.8, 1, .5)); b.ball(s * .72, .76, -1.33, .15, 'black', 'paint', 12, (.8, 1.2, .5)); b.ball(s * .64, .9, -1.4, .07, 'paper', 'glow', 8, small=1)
            cong(b, [(s * .2, 1.12, -1.2), (s * .72, 1.42, -1.12), (s * 1.24, 1.22, -.7)], [.1, .17, .06], 'coral', 'paint', 8)   # lông mày
            b.ball(s * .42, .34, -2.45, .27, G, 'metal', 14); b.ball(s * .44, .36, -2.66, .11, 'wood3', 'paint', 10, small=1)
            cong(b, [(s * .5, 1.05, .1), (s * .9, 1.85, .55), (s * .82, 2.6, 1.2), (s * 1.15, 3.1, 1.9)], [.24, .2, .14, .03], '#fff0d2', 'paint', 10); cong(b, [(s * .87, 1.95, .62), (s * 1.35, 2.3, .55), (s * 1.6, 2.75, .8)], [.13, .1, .02], '#fff0d2', 'paint', 8, small=2)   # sừng có nhánh
            cong(b, [(s * .75, .05, -2.1), (s * 1.6, .45, -2.55), (s * 2.35, -.3, -2.2), (s * 3.05, .15, -1.55), (s * 3.5, -.1, -.9)], [.1, .09, .075, .05, .02], 'coral', 'paint', 7)   # râu
            for k in range(4): b.lathe([(.13, 0), (.02, -.36)] if k else [(.17, 0), (.02, -.58)], 'paper', 'paint', 8, s * (.78 - k * .13), -.42, -1.0 - k * .42, small=2)
            for k in range(3): a = .5 + k * .5; cong(b, [(s * 1.05, -.1 - k * .2, .2), (s * (1.75 + k * .1), .1 - k * .45, .7), (s * (2.2 + k * .1), .35 - k * .6, 1.5)], [.26, .2, .02], ('teal', 'orange', 'coral')[k], 'paint', 7, small=2 if k else 0)   # mang tai
        for k in range(17 if b.lod < 2 else 9):   # bờm hai lớp
            a = k / (17 if b.lod < 2 else 9) * 6.283; l = 1.0 + .35 * (k % 2); cong(b, [(S(a) * 1.0, .15 + C(a) * .95, .6), (S(a) * 1.75, .15 + C(a) * 1.6, 1.15), (S(a) * (1.9 + l * .4), .25 + C(a) * (1.75 + l * .4), 1.6 + l * .8)], [.4, .3, .03], 'coral' if k % 2 else 'orange', 'paint', 6)
def rong_vom(b):   # vòm đỡ thân rồng: cong kép, bệ mây ở chân, đèn dọc vòm
    a = np.linspace(0, math.pi, 25)
    for z, r, c_ in ((-.24, 3.2, 'white'), (.24, 3.2, 'white')): b.tube([(C(t) * r, .2 + S(t) * r * 1.5, z) for t in a], .17, c_, 'metal', 8)
    [b.box(C(t) * 3.2, .2 + S(t) * 4.8, 0, .16, .16, .5, 'gold', 'metal', bev=.03, rz=t, small=2) for t in a[1:-1:2]]; [b.ball(C(t) * 3.42, .2 + S(t) * 5.05, 0, .11, 'lamp', 'glow', 8, small=2) for t in a[2:-2:3]]
    for s in (-1, 1):
        b.lathe([(.78, 0), (.78, .3), (.55, .42), (.5, .9), (.62, 1.0)], 'teal', 'stone', 18, s * 3.2, 0, 0); [b.ball(s * 3.2 + x, .34, zz, r, 'white2', 'plaster', 12, small=2) for x, zz, r in ((.45, .35, .3), (-.4, .42, .34), (.1, .6, .28), (.3, -.5, .3), (-.35, -.42, .3))]; b.ball(s * 3.2, 1.14, 0, .3, 'gold', 'metal', 12)
# ---------- đu quay ----------
def dq_de(b):   # bệ và hàng rào; cửa vào ở hướng +z của nhóm (góc 0)
    b.lathe([(5.35, 0), (5.35, .12), (5.15, .3), (0, .3)], 'teal', 'paint', 52); b.lathe([(4.8, .31), (4.8, .36), (0, .36)], 'cream', 'floor', 48); [b.lathe([(r, .37), (r - .5, .37)], c_, 'paint', 48) for r, c_ in ((4.6, 'coral'), (3.4, 'yellow'), (2.4, 'coral'))]; b.lathe([(1.85, .36), (1.7, .8), (1.5, .95), (0, .95)], 'gold', 'metal', 28)
    for i in range(32):
        if i in (0, 1, 31): continue
        a = i / 32 * 6.283; x, z = S(a) * 5.75, C(a) * 5.75; b.lathe([(.07, 0), (.05, .1), (.05, .72), (.09, .8), (0, .92)], 'white', 'metal', 8, x, 0, z); q = a + math.pi / 32
        if i != 30: b.box(S(q) * 5.75, .74, C(q) * 5.75, 1.14, .09, .09, 'coral' if i % 2 else 'teal', 'paint', bev=.03, ry=q); b.box(S(q) * 5.75, .4, C(q) * 5.75, 1.14, .05, .05, 'gold', 'metal', bev=.01, ry=q, small=2)
    for s in (-1, 1): a = s * .3; b.lathe([(.2, 0), (.16, .2), (.13, 2.2), (.24, 2.3), (0, 2.7)], 'gold', 'metal', 14, S(a) * 5.75, 0, C(a) * 5.75); b.ball(S(a) * 5.75, 2.75, C(a) * 5.75, .2, 'lamp', 'glow', 12)
    for i in range(2): b.box(0, .09 + i * .1, 5.75 - i * .3, 2.4, .18 + i * .2, .5, 'cream', 'stone', bev=.04)
def dq_quay(b):   # phần quay: trụ gương, vành đèn, mái sọc cong có diềm, khung thép tám cánh tay
    b.lathe([(.8, .6), (.72, .9), (.72, 2.6), (.92, 2.75), (.72, 2.95), (.72, 5.0), (1.15, 5.5), (1.2, 5.7)], 'cream', 'paint', 28); n = 16
    for i in range(8): a = i / 8 * 6.283; b.box(S(a) * .72, 1.75, C(a) * .72, .44, 1.3, .08, 'glass', 'glass', bev=.03, ry=a, small=2); b.box(S(a) * .7, 1.75, C(a) * .7, .54, 1.44, .06, 'gold', 'metal', bev=.03, ry=a, small=2); b.ball(S(a) * .95, 3.6, C(a) * .95, .14, 'coral' if i % 2 else 'teal', 'metal', 10, small=1); cong(b, [(S(a) * .7, 4.4, C(a) * .7), (S(a) * 2.2, 5.1, C(a) * 2.2), (S(a) * 3.8, 5.62, C(a) * 3.8)], [.09, .08, .07], 'gold', 'metal', 7); b.tube([(S(a) * .9, 5.62, C(a) * .9), (S(a) * 3.95, 5.72, C(a) * 3.95)], .1, 'white', 'metal', 8)
    b.lathe([(4.0, 5.6), (4.2, 5.66), (4.28, 5.95), (4.2, 6.2), (3.9, 6.24)], 'teal', 'paint', 48); [b.ball(S(i / 32 * 6.283) * 4.3, 5.94, C(i / 32 * 6.283) * 4.3, .1, 'lamp', 'glow', 8, small=2) for i in range(32)]
    pr = [(4.42, 6.05), (3.3, 6.72), (2.1, 7.25), (1.0, 7.9), (.32, 8.5)]
    for i in range(n): b.lathe(pr, 'coral' if i % 2 else 'cream', 'fabric', max(24, 3 * 1), a0=i / n * 6.283, a1=(i + 1) / n * 6.283, hard=1) if b.lod > 1 else [b.quad((S(a0) * r0, y0, C(a0) * r0), (S(a1) * r0, y0, C(a1) * r0), (S(a1) * r1, y1, C(a1) * r1), (S(a0) * r1, y1, C(a0) * r1), 'coral' if i % 2 else 'cream', 'fabric') for (r0, y0), (r1, y1) in zip(pr, pr[1:]) for a0, a1 in ((i / n * 6.283, (i + .5) / n * 6.283), ((i + .5) / n * 6.283, (i + 1) / n * 6.283))]
    b.lathe([(4.1, 6.1), (0, 6.12)], 'cream', 'fabric', 40)
    for i in range(24):
        a = (i + .5) / 24 * 6.283
        with b.at(S(a) * 4.42, 6.02, C(a) * 4.42, a): b.prism([(-.56, .08), (.56, .08), (.42, -.3), (0, -.5), (-.42, -.3)], .05, ('yellow', 'coral', 'teal')[i % 3], 'fabric', small=0)
    b.lathe([(0, 8.4), (.36, 8.5), (.2, 8.8), (.34, 9.1), (0, 9.4)], 'gold', 'metal', 16); b.tube([(0, 9.3, 0), (0, 10.3, 0)], .04, 'white', 'metal', 5, small=2); b.prism([(0, 0), (.9, .22), (0, .48)], .04, 'coral', 'fabric', 0, 9.8, 0, small=2)
def dq_ghe(b):   # ghế đôi hai chỗ, treo bốn xích; gốc ở mặt ghế, xích lên tới y 3,75; nhìn theo +x
    b.box(0, -.02, 0, .84, .16, 2.55, '#ffffff', 'tint', bev=.07); b.box(.02, .08, 0, .7, .1, 2.4, 'cream', 'fabric', bev=.05); b.box(-.42, .42, 0, .13, .84, 2.55, '#ffffff', 'tint', bev=.06, rz=.14); b.box(-.35, .42, 0, .1, .64, 2.36, 'cream', 'fabric', bev=.05, rz=.14); b.tube([(-.52, .9, -1.3), (-.56, 1.0, 0), (-.52, .9, 1.3)], .07, 'gold', 'metal', 8)
    b.tube([(.42, .5, -1.27), (.46, .5, 0), (.42, .5, 1.27)], .06, 'gold', 'metal', 8); b.box(0, .2, 0, .5, .3, .06, 'gold', 'metal', bev=.02, small=1)
    for s in (-1, 1):
        b.prism([(-.44, -.06), (.42, -.06), (.44, .3), (.1, .5), (-.4, .86)], .09, '#ffffff', 'tint', 0, 0, s * 1.28, bev=.02); [b.tube([(x, .3 if x > 0 else .8, s * 1.28), (0, 3.75, s * 1.1)], .022, 'steel', 'metal', 5) for x in (-.4, .4)]
    b.box(0, -.34, 0, .4, .07, 1.9, 'teal', 'metal', bev=.02, small=2); [b.box(.3, -.2, s * .8, .05, .32, .05, 'gold', 'metal', bev=.01, small=1) for s in (-1, 1)]
# ---------- sân bóng, bóng rổ ----------
def khan_dai_bong(b):   # bốn bậc, mái che cong, dài 30 m; ghế ở đúng chỗ ngồi cũ (bước 2,4 m). Gốc: mép trước bậc 1, giữa khán đài
    for t in range(4):
        y = .4 + t * .55; b.box(0, y / 2, t * 1.1, 30, y, 1.1, 'white2' if t % 2 else 'stone', 'stone', bev=.05, seg=2.4)
        for i in range(12): x = -13.5 + i * 2.4; c_ = ('teal', 'yellow', 'sky', 'coral')[t]; b.box(x, y + .3, t * 1.1 + .02, .95, .14, .62, c_, bev=.06, small=0); b.box(x, y + .62, t * 1.1 + .34, .95, .6, .11, c_, bev=.05, small=2); b.box(x, y + .12, t * 1.1 + .05, .3, .24, .3, 'steel', 'metal', bev=.02, small=1)
    b.box(0, 1.6, 4.1, 30.6, 3.2, .3, 'teal', bev=.06, seg=2); b.box(0, 3.24, 4.1, 30.8, .14, .5, 'gold', 'metal', bev=.04)
    for i in range(6): x = -14.6 + i * 5.84; cong(b, [(x, 0, 4.3), (x, 4.6, 4.3), (x, 5.9, 3.0), (x, 6.3, -.4)], [.17, .16, .13, .09], 'white', 'metal', 8)
    for i in range(15): a = -15 + i * 2; [b.quad((a + 2, y0, z0), (a, y0, z0), (a, y1, z1), (a + 2, y1, z1), 'cream' if i % 2 else 'coral', 'fabric') for (y0, z0), (y1, z1) in (((6.42, -.7), (6.36, 1.4)), ((6.36, 1.4), (5.9, 3.2)), ((5.9, 3.2), (4.9, 4.5)))]; [b.quad((a, y0 - .06, z0), (a + 2, y0 - .06, z0), (a + 2, y1 - .06, z1), (a, y1 - .06, z1), 'cream', 'fabric') for (y0, z0), (y1, z1) in (((6.42, -.7), (6.36, 1.4)), ((6.36, 1.4), (5.9, 3.2)), ((5.9, 3.2), (4.9, 4.5)))]
    b.box(0, 6.42, -.72, 30.2, .2, .12, 'gold', 'metal', bev=.03)
    for s in (-1, 1): [b.box(s * 15.2, .5 + t * .55, t * 1.1, .14, 1.0, 1.1, 'white', 'metal', bev=.04, small=2) for t in range(4)]
def den_san(b):   # cột đèn sân 9 m
    b.lathe([(.42, 0), (.42, .5), (.24, .7)], 'teal', 'stone', 14); b.tube([(0, .5, 0), (0, 8.6, 0)], [.2, .13], 'white2', 'metal', 10); b.box(0, 9, .1, 2.9, 1.7, .3, 'navy', bev=.1)
    for x in (-.95, 0, .95):
        for y in (-.4, .4): b.box(x, 9 + y, .3, .8, .62, .16, 'lamp', 'glow', bev=.08)
    for i in range(6): b.box(0, 5 + i * .55, -.2, .5, .06, .06, 'steel', 'metal', bev=.01, small=1)
def bang_ti_so(b):   # khung bảng tỉ số; mặt số (5,2 × 2,2 tại y 4, z 0,16) do game vẽ
    [b.tube([(s * 2.3, 0, 0), (s * 2.3, 3, 0)], .16, 'white2', 'metal', 10) for s in (-1, 1)]; b.box(0, 4, 0, 5.8, 2.8, .3, 'navy', bev=.14); b.box(0, 5.55, 0, 3.0, .4, .34, 'coral', bev=.1); [b.box(s * 2.3, .12, 0, .8, .24, .8, 'teal', 'stone', bev=.05) for s in (-1, 1)]; b.ball(0, 6.0, 0, .34, 'white', 'paint', 14); b.box(0, 2.52, .1, 5.4, .1, .2, 'gold', 'metal', bev=.03)
def cot_ro(b):   # cột bóng rổ: bệ đệm, tay đòn, bảng kính, khung; vành ở (0; 3,05; 0,3) do game vẽ kèm lưới
    b.box(0, .2, -1.3, 1.0, .4, 1.5, 'navy', bev=.1); cong(b, [(0, .3, -1.1), (0, 2.6, -1.05), (0, 3.35, -.75), (0, 3.45, -.1)], [.17, .15, .13, .1], 'teal', 'metal', 10); b.box(0, 1.25, -.98, .48, 1.8, .42, 'coral', 'fabric', bev=.14); b.tube([(0, 2.5, -1.02), (0, 3.05, -.1)], .06, 'white', 'metal', 6, small=2)
    b.box(0, 3.52, 0, 1.86, 1.12, .06, 'white', 'paint', bev=.03); [b.box(x, 3.52, .02, .07, 1.16, .1, 'coral', bev=.02) for x in (-.93, .93)]; [b.box(0, y, .02, 1.93, .07, .1, 'coral', bev=.02) for y in (2.97, 4.07)]
    for x, y, w, h in ((-.28, 3.4, .05, .46), (.28, 3.4, .05, .46), (0, 3.61, .6, .05), (0, 3.19, .6, .05)): b.box(x, y, .04, w, h, .03, 'coral', bev=0, small=2)
    b.box(0, 3.05, .06, .3, .16, .12, 'coral', 'metal', bev=.03)
def dan_piano(b):   # đại dương cầm mini, phím quay ra +z, mặt phím ở z 0,38 cao 0,95
    P = [(-1.1, .1), (1.1, .1), (1.1, -.9), (.75, -1.5), (.1, -1.75), (-.55, -1.9), (-1.1, -1.6)]
    with b.at(0, 1.0, 0, 0, 1, math.pi / 2): b.prism([(x, z) for x, z in P], .44, 'navy', 'paint', 0, 0, 0, bev=.04)
    b.box(0, .86, .3, 2.2, .24, .62, 'navy', 'paint', bev=.05); b.box(0, 1.0, .4, 1.9, .05, .36, 'white', bev=.01); n = 14
    for i in range(n): b.box(-.9 + (i + .5) * 1.8 / n, 1.01, .41, 1.8 / n - .012, .05, .34, 'paper', bev=.01, small=1)
    for i in range(n - 1):
        if i % 7 not in (2, 6): b.box(-.9 + (i + 1) * 1.8 / n, 1.05, .33, .07, .06, .2, 'black', bev=.01, small=2)
    [b.box(s * 1.03, 1.02, .36, .12, .2, .5, 'navy', 'paint', bev=.04) for s in (-1, 1)]; b.box(0, 1.42, -.05, 1.1, .5, .05, 'gold', 'metal', bev=.02, rx=-.3); b.box(.02, 1.44, -.01, .8, .4, .03, 'paper', bev=0, rx=-.3, small=2)
    with b.at(-1.06, 1.24, 0, 0, 1, 0, .95):
        with b.at(1.1, 0, 0, 0, 1, math.pi / 2): b.prism([(x, z) for x, z in P[1:] + [(-1.1, .1)] if z < .11], .05, 'navy', 'paint', bev=.01)
    b.tube([(.35, 1.2, -.7), (.18, 2.55, -.75)], .025, 'gold', 'metal', 5, small=1)
    for x, z in ((-.85, 0), (.85, 0), (-.1, -1.45)): b.lathe([(.05, 0), (.07, .08), (.06, .3), (.11, .7), (.13, .8)], 'gold', 'metal', 12, x, 0, z)
    b.box(0, .5, 1.05, 1.2, .14, .5, 'coral', 'fabric', bev=.06); [b.box(x, .22, 1.05 + z, .08, .44, .08, 'navy', bev=.02, small=2) for x in (-.5, .5) for z in (-.17, .17)]
def goal(b):   # khung thành: miệng quay ra +z, rộng 3,6, cao 1,9, sâu 1,1; lưới do game vẽ
    R = .075; b.tube([(-1.8, 0, 0), (-1.8, 1.95, 0), (1.8, 1.95, 0), (1.8, 0, 0)], R, 'white', 'metal', 10); [b.ball(s * 1.8, 1.95, 0, R * 1.02, 'white', 'metal', 10) for s in (-1, 1)]
    for s in (-1, 1): b.tube([(s * 1.8, 1.95, 0), (s * 1.8, 1.5, -.75), (s * 1.8, .05, -1.1)], .04, 'steel', 'metal', 7); b.tube([(s * 1.8, .05, 0), (s * 1.8, .05, -1.1)], .04, 'steel', 'metal', 7); b.box(s * 1.8, .06, .02, .34, .12, .3, 'teal', bev=.04, small=2)
    b.tube([(-1.8, .05, -1.1), (1.8, .05, -1.1)], .04, 'steel', 'metal', 7); b.tube([(-1.8, 1.5, -.75), (1.8, 1.5, -.75)], .03, 'steel', 'metal', 6, small=2)
def tower(b):   # làng nhỏ trên cây: ba chòi tròn quanh thân cổ thụ, cầu treo, thang, đèn lồng
    b.lathe([(2.7, -.6), (1.9, .3), (1.45, 1.6), (1.3, 4), (1.15, 7), (1.35, 9)], 'wood2', 'wood', 14, hard=.9)
    for i in range(6): a = i * 1.05 + .3; cong(b, [(S(a) * 1.3, .9, C(a) * 1.3), (S(a) * 2.4, .1, C(a) * 2.4), (S(a) * 3.3, -.5, C(a) * 3.3)], [.55, .4, .12], 'wood2', 'wood', 8)
    for i, (a, y, r) in enumerate(((.2, 3.0, 1.5), (2.4, 5.0, 1.35), (4.4, 6.8, 1.25))):
        x, z = S(a) * 2.7, C(a) * 2.7; c_ = ('coral', 'teal', 'yellow')[i]; b.tube([(S(a) * 1.0, y - 1.5, C(a) * 1.0), (x, y - .15, z)], [.2, .12], 'wood3', 'wood', 7)
        with b.at(x, y, z, a):
            b.cyl(0, -.16, 0, r + .55, .18, 'lightwood', 'wood', 22, bev=.05); b.lathe([(r, 0), (r + .08, .9), (r, 1.9)], 'cream', 'plaster', 20, hard=1); b.lathe([(r + .75, 1.65), (r * .75, 2.7), (.18, 3.7), (0, 3.95)], c_, 'tile', 20, hard=.8); b.ball(0, 3.98, 0, .16, 'gold', 'metal', 10, small=2); b.box(0, .75, r + .02, .75, 1.5, .14, 'wood2', 'wood', bev=.05); b.ball(.22, .75, r + .12, .06, 'gold', 'metal', 8, small=1)
            for q in (-.95, .95): b.box(S(q) * (r + .04), 1.1, C(q) * (r + .04), .5, .55, .1, 'lamp', 'glow', bev=.05, ry=q)
            for k in range(14 if b.lod < 1 else 8): t = k / (14 if b.lod < 1 else 8) * 6.283; b.box(S(t) * (r + .5), .35, C(t) * (r + .5), .07, .7, .07, 'wood2', 'wood', bev=.02, small=2) if abs(t - .0) > .3 else None
            b.tube([(S(t) * (r + .5), .7, C(t) * (r + .5)) for t in np.linspace(.35, 5.93, 18)], .045, 'wood3', 'wood', 6, small=2); b.ball(.7, 1.5, r + .45, .17, 'lamp', 'glow', 10, small=2)
    for (a0, y0), (a1, y1) in (((.9, 3.0), (1.75, 5.0)), ((3.05, 5.0), (3.8, 6.8))):   # cầu thang treo uốn quanh thân
        for k in range(9): t = k / 8; a = a0 + (a1 - a0) * t; b.box(S(a) * 3.0, y0 + (y1 - y0) * t - S(t * 3.14) * .25, C(a) * 3.0, .95, .08, .34, 'lightwood', 'wood', bev=.02, ry=a + 1.57)
    for s in (-1, 1): b.tube([(S(.2) * 4.75 + s * .3, 0, C(.2) * 4.75), (S(.2) * 4.6 + s * .3, 3.05, C(.2) * 4.6)], .05, 'wood3', 'wood', 6)
    for k in range(8): b.box(S(.2) * 4.7, .3 + k * .36, C(.2) * 4.7, .64, .07, .08, 'lightwood', 'wood', bev=.02, ry=.2)
    for x, y, z, r in ((0, 11.6, 0, 3.7), (2.9, 10.2, 1.0, 2.6), (-2.7, 10.5, .8, 2.7), (.6, 10.0, -2.9, 2.6), (-.4, 13.4, .4, 2.5), (1.9, 12.2, -1.6, 2.2)): b.ball(x, y, z, r, 'leaf' if r > 2.6 else 'green', 'leaf', 20, (1, .74, 1))
# ---------- sân chơi: tên trùng mô hình cũ trong kit2.glb nên put() tự thay ----------
def dai(b, P, w, h, c1, c2, mat='paint'):   # máng chữ U chạy theo đường P (y, z), rộng w, thành cao h
    P = np.array(P, float); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; U = np.c_[D[:, 1], -D[:, 0]]; U *= np.sign(U[:, :1] + 1e-9)
    q = lambda x, i, k: (x, P[i, 0] + U[i, 0] * k, P[i, 1] + U[i, 1] * k)
    for i in range(len(P) - 1):
        b.quad(q(-w, i, .05), q(-w, i + 1, .05), q(w, i + 1, .05), q(w, i, .05), c1, mat); b.quad(q(w, i, -.06), q(w, i + 1, -.06), q(-w, i + 1, -.06), q(-w, i, -.06), c2, mat)
        for s in (-1, 1):
            a, o = s * w, s * (w + .1); f = [q(a, i, .05), q(a, i + 1, .05), q(a, i + 1, h), q(a, i, h)], [q(o, i, -.06), q(o, i, h), q(o, i + 1, h), q(o, i + 1, -.06)], [q(a, i, h), q(a, i + 1, h), q(o, i + 1, h), q(o, i, h)]
            for e in f: b.quad(*(e if s < 0 else e[::-1]), c2, mat)
def slide(b):   # tháp cầu trượt: thang ở z -2 lên sàn 3 m, máng dốc xuống z 5,1
    for x in (-.95, .95):
        for z in (-.95, .95): b.tube([(x, 0, z), (x, 4.95, z)], .1, 'teal', 'metal', 10); b.lathe([(.2, 0), (.2, .12), (.12, .2)], 'gold', 'metal', 12, x, 0, z, small=1)
    b.box(0, 2.9, 0, 2.1, .16, 2.1, 'lightwood', 'wood', bev=.04); b.lathe([(1.85, 4.75), (1.3, 5.45), (.5, 6.15), (0, 6.5)], 'coral', 'tile', 8, hard=.9); b.lathe([(1.86, 4.66), (1.92, 4.72), (1.85, 4.8)], 'cream', 'paint', 8); b.ball(0, 6.55, 0, .16, 'gold', 'metal', 12); b.tube([(0, 6.6, 0), (0, 7.3, 0)], .03, 'white', 'metal', 5, small=1); b.prism([(0, 0), (.6, .16), (0, .34)], .04, 'yellow', 'fabric', 0, 6.95, 0, small=1)
    for s in (-1, 1): b.box(s * .95, 3.4, 0, .1, .8, 1.7, 'yellow', bev=.05); b.ball(s * 1.0, 3.42, 0, .26, 'sky', 'glass', 14, (.25, 1, 1), small=1); b.box(s * .68, 3.45, .95, .42, .9, .1, 'coral', bev=.05); b.box(s * .72, 3.45, -.95, .36, .9, .1, 'coral', bev=.05)
    for s in (-1, 1): b.tube([(s * .42, .05, -2.05), (s * .42, 2.95, -1.02), (s * .42, 3.75, -.98)], .055, 'coral', 'metal', 8)
    for k in range(8): t = (k + .5) / 8; b.box(0, .05 + 2.9 * t, -2.05 + 1.03 * t, .82, .08, .2, 'yellow', bev=.03)
    t = np.linspace(0, 1, 20 if b.lod < 1 else 9); y = 2.95 - 2.83 * (t * t * (3 - 2 * t)) ** .92; dai(b, np.c_[y, 1.0 + 4.3 * t], .42, .34, 'yellow', 'orange'); [b.tube([(s * .3, 0, 3.0), (s * .3, 1.55, 3.0)], .06, 'teal', 'metal', 8, small=2) for s in (-1, 1)]
def swing(b):   # khung xích đu: trục treo ở y 3,8, hai ghế ở x ±1,1
    for s in (-1, 1): [b.tube([(s * 2.55, 0, q * 1.3), (s * 2.35, 3.95, 0)], [.13, .11], 'coral', 'metal', 10) for q in (-1, 1)]; b.tube([(s * 2.47, 1.6, -.78), (s * 2.47, 1.6, .78)], .07, 'yellow', 'metal', 8); b.ball(s * 2.4, 3.95, 0, .24, 'gold', 'metal', 14); [b.box(s * 2.55, .05, q * 1.3, .36, .1, .36, 'teal', bev=.03, small=2) for q in (-1, 1)]
    b.tube([(-2.4, 3.9, 0), (2.4, 3.9, 0)], .12, 'teal', 'metal', 12); [b.lathe([(.18, -.1), (.18, .1)], 'gold', 'metal', 12, x, 3.86, 0, small=1) for x in (-1.45, -.75, .75, 1.45)]; [b.prism([(-.3, 0), (.3, 0), (0, -.42)], .03, c_, 'fabric', x, 3.78, 0, small=1) for x, c_ in ((-2, 'yellow'), (0, 'coral'), (2, 'yellow'))]
def swingseat(b):   # ghế treo, gốc ở trục quay
    b.box(0, -2.83, 0, 1.0, .1, .44, 'yellow', bev=.05); [b.tube([(s * .45, -2.8, 0), (s * .38, 0, 0)], .025, 'steel', 'metal', 5) for s in (-1, 1)]; [b.tube([(s * .43, -2.1, 0), (s * .41, -1.5, 0)], .045, 'teal', 'fabric', 7, small=2) for s in (-1, 1)]
def seebase(b): b.lathe([(.5, 0), (.5, .1), (.3, .18)], 'teal', 'paint', 20); [b.prism([(-.32, 0), (.32, 0), (.1, .66), (-.1, .66)], .1, 'coral', 'paint', 0, .08, z, bev=.02) for z in (-.24, .24)]; b.tube([(0, .68, -.34), (0, .68, .34)], .07, 'gold', 'metal', 10)
def plank(b):   # thanh bập bênh
    b.box(0, 0, 0, 5.2, .13, .42, 'teal', bev=.06); [b.box(x, .08, 0, .12, .04, .44, 'yellow', bev=.01, small=2) for x in (-1.4, -.7, .7, 1.4)]
    for s in (-1, 1): b.box(s * 2.15, .1, 0, .7, .12, .5, 'coral', bev=.06); b.tube([(s * 1.62, .05, -.0), (s * 1.62, .55, 0)], .04, 'gold', 'metal', 8); b.tube([(s * 1.62, .52, -.26), (s * 1.62, .52, .26)], .045, 'gold', 'metal', 8); b.ball(s * 2.6, -.12, 0, .16, 'orange', 'paint', 12, small=1)
def sandbox(b):   # hố cát hình lục giác, dù che, xô xẻng
    n = 8; P = [(S(i / n * 6.283 + .39) * 2.65, C(i / n * 6.283 + .39) * 2.65) for i in range(n)]
    for i in range(n): (x0, z0), (x1, z1) = P[i], P[(i + 1) % n]; b.box((x0 + x1) / 2, .2, (z0 + z1) / 2, math.hypot(x1 - x0, z1 - z0) + .1, .4, .34, ('coral', 'yellow', 'teal', 'sky')[i % 4], bev=.08, ry=math.atan2(x1 - x0, z1 - z0) + math.pi / 2)
    b.lathe([(2.5, .2), (1.6, .26), (.6, .34), (0, .36)], '#f2dca4', 'plaster', 24); b.ball(-1.1, .3, .7, .55, '#f2dca4', 'plaster', 14, (1, .6, 1)); b.cyl(.9, .3, .9, .26, .42, 'coral', n=16, r1=.33); b.tube([(.58, .72, .9), (.9, 1.05, .9), (1.22, .72, .9)], .025, 'white', 'metal', 5, small=2); b.box(.3, .45, 1.3, .22, .04, .3, 'sky', bev=.02, rx=.5, small=1); b.tube([(.3, .5, 1.15), (.3, .95, .8)], .035, 'yellow', 'paint', 6, small=1)
    b.lathe([(.3, .3), (.24, .55), (.12, .6), (.2, .75), (.0, .9)], '#ecd394', 'plaster', 12, -.2, .1, -.7); b.tube([(-1.5, .2, -1.5), (-1.5, 2.3, -1.5)], .05, 'white', 'metal', 7); o_du(b, -1.5, 2.1, -1.5, 1.35)
def o_du(b, x, y, z, r, c1='coral', c2='cream', n=8, mat='fabric'):   # tán ô tám múi căng cong, mép lượn, hai mặt
    pr = [(1, 0), (.8, .2), (.52, .36), (.25, .45), (0, .5)]
    for i in range(n):
        A = [i / n * 6.283, (i + .5) / n * 6.283, (i + 1) / n * 6.283]; c_ = c2 if i % 2 else c1; pt = lambda a, k, m: (x + S(a) * r * k * (.94 if m else 1), y + pr_y(k) * r - (0 if m else .06 * r * k), z + C(a) * r * k * (.94 if m else 1))
        for (k0, _), (k1, _) in zip(pr, pr[1:]):
            for j in (0, 1): a0, a1 = A[j], A[j + 1]; e = [pt(a0, k0, j), pt(a1, k0, 1 - j), pt(a1, k1, 1 - j), pt(a0, k1, j)]; b.quad(*e, c_, mat if c_ == c1 else 'fabric'); b.quad(*[(u, v - .025, w) for u, v, w in e[::-1]], c_, mat if c_ == c1 else 'fabric')
    b.ball(x, y + .54 * r, z, .08 * r, 'gold', 'metal', 10, small=1)
def pr_y(k): return .5 * (1 - k ** 1.9)
def o_bien(b):   # ô che nắng: cột gỗ nghiêng nhẹ, đế cát, tán 2,1 m cao hơn đầu người ngồi
    b.lathe([(.5, 0), (.34, .14), (.1, .26)], '#f2dca4', 'plaster', 16); b.tube([(0, 0, 0), (0, 3.55, 0)], .06, 'white', 'paint', 9); b.lathe([(.1, 1.2), (.13, 1.24), (.13, 1.36), (.1, 1.4)], 'gold', 'metal', 10, small=1); o_du(b, 0, 2.75, 0, 2.1, '#ffffff', 'cream', mat='tint')
    [b.tube([(0, 2.5, 0), (S(i * .785) * 1.1, 3.05, C(i * .785) * 1.1)], .025, 'white', 'metal', 5, small=2) for i in range(8)]
PARK = {f.__name__: f for f in (rong, rong_vom, dq_de, dq_quay, dq_ghe, khan_dai_bong, den_san, bang_ti_so, goal, cot_ro, dan_piano, tower, slide, swing, swingseat, seebase, plank, sandbox, o_bien)}
