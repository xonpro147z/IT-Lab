# Đạo cụ cho tranh minh hoạ năm chế độ (từ 2.21). Chỉ dùng để chụp tranh bằng tools/ui-studio/art.html, không đóng vào app. Thiết kế riêng của IT Island.
from show import *
def plot(b):   # hòn đảo nhỏ đặt nhân vật: đất, cỏ, vài tấm vảy mai rùa
    b.lathe([(0, -2.6), (1.2, -2.5), (3.0, -1.7), (4.6, -.9), (5.1, -.35), (0, -.35)], '#b98a52', 'stone', 40, hard=1.2); b.lathe([(5.2, -.4), (5.35, -.1), (5.2, .1), (4.9, .16), (0, .16)], '#86c769', 'leaf', 48)
    for i in range(-2, 3):
        for j in range(-2, 3):
            x, z = i * 1.76 * 1.05 + (j % 2) * .92, j * 1.53 * 1.05
            if math.hypot(x, z) < 3.7: slab(b, x, .14, z, .97, .1, ('#f3dfb4', '#ecd3a0', '#f7e6c2')[(i * 2 + j) % 3], 'pave', bev=.05)
def peak(b):   # núi bậc thang sáu cạnh, đỉnh phủ tuyết, lối lên uốn quanh
    lv = [(5.0, 1.1), (4.15, 1.2), (3.35, 1.3), (2.55, 1.35), (1.8, 1.4), (1.1, 1.5)]; y = 0
    for i, (r, h) in enumerate(lv):
        snow = i >= 3; slab(b, 0, y, 0, r, h, ('#5f8f63', '#6f9a72', '#8399a3', '#93a9b6', '#a6bbc8', '#b9ccd8')[i], 'stone', bev=.22, a0=i * .3); slab(b, 0, y + h - .1, 0, r * 1.0, .24, '#ffffff' if snow else ('#8fce72', '#a5d886', '#c9d8c0')[i], 'plaster' if snow else 'leaf', bev=.1, a0=i * .3)
        if snow:
            for k in range(6): a = k * math.pi / 3 + i * .3 + .5; b.ball(S(a) * r * .86, y + h - .22, C(a) * r * .86, .34, '#ffffff', 'plaster', 9, k=(1, 1.3, .6))
        y += h
    y = 0
    for i, (r, h) in enumerate(lv[:5]):   # thang gỗ lên từng bậc, xoay dần ở mặt trước
        a = (-.55, .4, -.35, .35, -.1)[i]; n = lv[i + 1][0] * .9
        with b.at(S(a) * n, y + h, C(a) * n, a):
            for g in (-1, 1): b.box(g * .3, lv[i + 1][1] / 2, .12, .09, lv[i + 1][1] + .1, .09, '#a87843', 'wood', bev=.02)
            for q in range(5): b.box(0, .15 + q * lv[i + 1][1] / 5, .12, .62, .08, .08, '#c79a5c', 'wood', bev=.02)
        y += h
def flag(b): b.cyl(0, 0, 0, .06, 2.6, NAVY, 'metal', 10); b.ball(0, 2.68, 0, .13, SUN, 'glow', 10); b.prism([(.05, 2.5), (1.35, 2.2), (.9, 1.95), (1.35, 1.65), (.05, 1.5)], .06, CORAL, 'paint', bev=.02)
def tent(b):
    b.prism([(-1.1, 0), (1.1, 0), (0, 1.45)], 1.9, SUN, 'fabric', bev=.05); b.prism([(-.42, .02), (.42, .02), (0, 1.0)], 1.94, NAVY, 'fabric', bev=.01)
    for g in (-1, 1): b.tube([(g * 1.05, .02, .9), (g * 1.6, .02, 1.2)], .03, CREAM, 'fabric', 5)
def desk(b):   # bàn thi: tờ bài, bút chì, đồng hồ cát
    b.box(0, 1.02, 0, 2.3, .14, 1.3, '#c79a5c', 'wood', bev=.05)
    for x in (-1, 1): [b.box(x * .98, .5, z * .5, .13, 1.0, .13, '#8a5a33', 'wood', bev=.03) for z in (-1, 1)]
    with b.at(-.2, 1.1, .1, .12): b.box(0, .02, 0, .95, .03, .78, 'white', 'paint', bev=.01); [b.box(.06, .04, -.26 + k * .13, .6 - (k % 2) * .16, .012, .03, '#9db4bd', 'paint', bev=.003) for k in range(5)]; [b.prism(hexa(.035), .02, TEAL if k != 2 else SUN, 'paint', x=-.36, y=0, z=0, bev=0) for k in range(0)]
    with b.at(.55, 1.13, .2, .5, 1, 0, 1.45): b.lathe([(.045, 0), (.045, .62)], SUN, 'paint', 6); b.lathe([(.045, .62), (0, .78)], '#f3d3a2', 'wood', 6); b.lathe([(0, -.08), (.05, -.08), (.05, 0)], CORAL, 'paint', 8)
def clock(b):   # đồng hồ đứng
    b.lathe([(0, 0), (.95, 0), (.9, .18), (.3, .3), (.22, 1.7), (0, 1.7)], NAVY, 'metal', 20)
    with b.at(0, 2.9, 0): b.prism(hexa(1.35), .42, NAVY, 'metal', bev=.09); b.prism(hexa(1.12), .5, CREAM, 'paint', bev=.03); [b.prism([(S(i * math.pi / 6) * .92 + dx, C(i * math.pi / 6) * .92 + dy) for dx, dy in ((-.05, -.05), (.05, -.05), (.05, .05), (-.05, .05))], .54, TEAL, 'paint', bev=0) for i in range(12)]; b.prism([(-.05, -.12), (.05, -.12), (.04, .62), (-.04, .62)], .58, NAVY, 'paint', bev=.01); b.prism([(-.1, .05), (-.1, -.05), (.48, -.04), (.48, .04)], .6, CORAL, 'paint', bev=.01); b.prism(hexa(.1), .64, SUN, 'metal', bev=.02)
def board(b):   # bảng bốn đáp án dựng trên giá
    for g in (-1, 1): b.box(g * 1.75, 1.6, -.1, .16, 3.2, .16, '#8a5a33', 'wood', bev=.03)
    b.box(0, 2.35, 0, 3.9, 2.2, .18, NAVY, 'metal', bev=.08)
    for i, c in enumerate(('#d8382b', '#1673d1', '#c98a00', '#2a8f4a')): b.box(-.92 + (i % 2) * 1.84, 2.82 - (i // 2) * .98, .12, 1.66, .8, .12, c, 'paint', bev=.06); b.prism(hexa(.2), .14, CREAM, 'paint', x=-1.45 + (i % 2) * 1.84, y=2.82 - (i // 2) * .98, z=.18, bev=.03)
def banner(b):   # cờ đội, phần 'tint' đổi màu
    b.cyl(0, 0, 0, .07, 3.3, NAVY, 'metal', 10); b.ball(0, 3.38, 0, .15, SUN, 'glow', 10); b.prism([(.06, 3.2), (1.25, 3.2), (1.25, 1.6), (.65, 1.95), (.06, 1.6)], .07, 'white', 'tint', bev=.02)
def ferris(b):   # vòng quay hội chợ
    for g in (-1, 1): b.tube([(g * 1.5, 0, -.4), (0, 3.6, -.3)], .13, NAVY, 'metal', 8)
    b.tube([(S(t) * 2.9, 3.6 + C(t) * 2.9, 0) for t in np.linspace(0, 6.283, 33)], .11, CORAL, 'paint', 8)
    for i in range(8): a = i * math.pi / 4; b.tube([(0, 3.6, 0), (S(a) * 2.9, 3.6 + C(a) * 2.9, 0)], .05, CREAM, 'metal', 6); b.lathe([(0, -.5), (.34, -.5), (.42, -.1), (.42, 0), (.5, .05), (0, .42)], (SUN, TEAL, CORAL, '#8f6be0')[i % 4], 'paint', 14, S(a) * 2.9, 3.45 + C(a) * 2.9, .1)
    with b.at(0, 3.6, .15): b.prism(hexa(.5), .3, SUN, 'glow', bev=.06)
ART = {f.__name__: f for f in (plot, peak, flag, tent, desk, clock, board, banner, ferris)}
