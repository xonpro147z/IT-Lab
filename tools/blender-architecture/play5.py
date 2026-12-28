# Năm trò Sân chơi 2.21.1: đảo nhỏ của Bảng ô tri thức, đạo cụ Đường đua đỉnh núi, phòng kho báu của Bí mật két sắt, trạm và đá của Đấu trường năng lượng.
# Thiết kế riêng của IT Island, dấu nhận là vảy mai rùa sáu cạnh. Gốc toạ độ ở mặt sàn, mặt trước quay ra +z, đơn vị mét.
from kit import *
from show import S, C, NAVY, TEAL, SUN, CORAL, CREAM, hexa, slab
R = np.random.RandomState
def rockrim(b, r, h, c, seed=1, n=18, y=0):   # khối đá dưới đảo: nhọn dần xuống, méo tự nhiên
    q = R(seed); b.lathe([(0, y - h), (r * .16, y - h * .96), (r * .4, y - h * .72), (r * .66, y - h * .44), (r * .9, y - h * .16), (r, y - .04), (0, y - .04)], c, 'stone', n, hard=.4)
    for i in range(7): a = i * .9 + q.rand() * .5; b.ball(S(a) * r * .72, y - h * (.22 + q.rand() * .25), C(a) * r * .72, r * (.18 + q.rand() * .1), c, 'stone', 8, k=(1, 1.25, 1), small=1)
def sq(r, k=.34):   # vuông vát góc
    return [(-r, -r + k), (-r + k, -r), (r - k, -r), (r, -r + k), (r, r - k), (r - k, r), (-r + k, r), (-r, r - k)]
def plate(b, r, y, h, c, mat='stone', bev=.08):
    with b.at(0, y + h / 2, 0, 0, 1, rx=-math.pi / 2): b.prism(sq(r), h, c, mat, bev=bev)
# ---------- Bảng ô ----------
def tile(b):   # một ô: đảo nổi vuông vát góc, viền nhuộm màu đội, mặt cỏ
    rockrim(b, 1.32, 1.5, '#a98560', 3); plate(b, 1.42, -.34, .3, 'white', 'tint', .09); plate(b, 1.24, -.1, .14, '#8fce72', 'leaf', .06)
    for i, (x, z) in enumerate(((-.95, -.9), (.98, -.82), (-.9, .96), (.9, .98))): b.ball(x, .06, z, .13, ('#6dbb52', '#5aa947')[i % 2], 'leaf', 8, small=1)
def win(b, x, y, z, w=.16, h=.22, ry=0):
    with b.at(x, y, z, ry): b.box(0, 0, 0, w, h, .04, '#fff2b8', 'glow', bev=.015, small=1)
def town1(b):   # nhà nhỏ mái nhuộm màu đội
    b.box(0, .34, 0, .92, .7, .8, CREAM, 'plaster', bev=.05); b.lathe([(.74, .68), (.7, .76), (0, 1.3)], 'white', 'tint', 4, a0=math.pi / 4, a1=math.pi / 4 + 6.2832); b.box(0, .24, .41, .2, .44, .05, '#7a4b25', 'wood', bev=.02); b.box(.26, 1.08, -.1, .13, .42, .13, '#c9653f', 'brick', bev=.02, small=1)
    for x in (-.29, .29): win(b, x, .42, .41)
def town2(b):   # tháp mai rùa: thân tròn, chóp nhuộm màu đội
    b.lathe([(.5, 0), (.5, .14), (.4, .2), (.37, 1.28), (.46, 1.36), (.46, 1.46), (0, 1.46)], CREAM, 'plaster', 18); b.lathe([(.56, 1.46), (.5, 1.56), (.2, 2.05), (.05, 2.28), (0, 2.3)], 'white', 'tint', 18, hard=1); b.ball(0, 2.36, 0, .08, SUN, 'metal', 10); b.lathe([(.405, .62), (.43, .66), (.405, .7)], SUN, 'metal', 18, small=1)
    for a in (0, 1.57, -1.57): win(b, S(a) * .39, .98, C(a) * .39, .15, .24, a); win(b, S(a) * .4, .4, C(a) * .4, .15, .2, a)
def town3(b):   # toà thị chính: hai cánh, vòm giữa
    b.box(0, .38, 0, 1.7, .76, .82, CREAM, 'plaster', bev=.05); b.box(0, .8, 0, 1.82, .1, .94, SUN, 'metal', bev=.03); b.box(0, .62, .1, .76, 1.24, .86, '#fff6e6', 'plaster', bev=.05); b.lathe([(.5, 1.24), (.5, 1.34), (.4, 1.4)], SUN, 'metal', 20, 0, 0, .06); b.dome(.42, .46, 'white', 'tint', 1.38, 20, 0, .06); b.tube([(0, 1.8, .06), (0, 2.3, .06)], .03, NAVY, 'metal', 6); b.box(.17, 2.18, .06, .32, .2, .03, 'white', 'tint', bev=.01)
    b.box(0, .28, .54, .26, .5, .04, '#7a4b25', 'wood', bev=.02)
    for x in (-.62, .62): win(b, x, .42, .42); b.lathe([(.32, .84), (.05, 1.18), (0, 1.2)], 'white', 'tint', 4, x, 0, 0, a0=math.pi / 4, a1=math.pi / 4 + 6.2832)
def k_guard(b):   # khiên: tấm sáu cạnh dựng
    with b.at(0, .74, 0): b.prism([(-.44, .42), (-.44, -.05), (0, -.56), (.44, -.05), (.44, .42), (0, .52)], .16, '#3f8fd8', 'paint', bev=.05); b.prism([(-.27, .27), (-.27, -.02), (0, -.34), (.27, -.02), (.27, .27), (0, .33)], .24, CREAM, 'paint', bev=.04)
    b.lathe([(.36, 0), (.36, .08), (.12, .16), (.1, .24), (0, .24)], NAVY, 'metal', 16)
def coin(b, x, y, z, r=.34, ry=0):
    with b.at(x, y, z, ry): b.prism([(S(i / 20 * 6.2832) * r, C(i / 20 * 6.2832) * r) for i in range(20)], .14, SUN, 'metal', bev=.03); b.prism(hexa(r * .55), .2, '#fff0a8', 'metal', bev=.03, small=2)
def k_double(b): coin(b, -.2, .42, 0, .36, .25); coin(b, .24, .62, .1, .36, -.2)
def k_hard(b):   # vương miện
    b.lathe([(.42, .18), (.46, .22), (.44, .44)], SUN, 'metal', 20); b.lathe([(.38, .18), (.4, .44)], '#c98a00', 'metal', 20)
    for i in range(6): a = i / 6 * 6.2832; b.lathe([(.12, .4), (.02, .86), (0, .88)], SUN, 'metal', 8, S(a) * .4, 0, C(a) * .4); b.ball(S(a) * .4, .92, C(a) * .4, .07, CORAL if i % 2 else '#3fd0bd', 'glow', 10)
def k_help(b):   # phao cứu sinh
    for i in range(8): a0, a1 = i / 8 * 6.2832, (i + 1) / 8 * 6.2832; b.tube([(S(t) * .4, .6 + C(t) * .4, 0) for t in np.linspace(a0, a1, 5)], .13, 'white' if i % 2 else CORAL, 'paint', 10)
def k_again(b):   # mũi tên vòng
    b.tube([(S(t) * .38, .6 + C(t) * .38, 0) for t in np.linspace(.5, 5.6, 22)], .1, '#7cc65a', 'paint', 10)
    with b.at(S(.32) * .38, .6 + C(.32) * .38, 0, 0, 1, 0, 1.25): b.prism([(-.27, -.1), (.27, -.1), (0, .32)], .2, '#7cc65a', 'paint', bev=.04)
def k_mystery(b):   # hộp quà bí ẩn có dấu hỏi nổi
    b.box(0, .46, 0, .8, .8, .8, '#8f6be0', 'paint', bev=.1); [b.box(x, .46, z, w, .84, d, SUN, 'paint', bev=.03) for x, z, w, d in ((0, 0, .16, .84), (0, 0, .84, .16))]
    for g in (1, -1): b.tube([(-.13 * g, .66, .42 * g), (0, .74, .43 * g), (.13 * g, .62, .43 * g), (0, .48, .43 * g), (0, .4, .43 * g)], .045, CREAM, 'glow', 8); b.ball(0, .27, .43 * g, .05, CREAM, 'glow', 8)
def bubble(b): b.dome(1.18, 1.35, '#a8dcff', 'glass', 0, 24)
# ---------- Đỉnh núi ----------
def pine(b):
    b.lathe([(.2, 0), (.14, .7), (0, .7)], '#7a4b25', 'wood', 8)
    for y, r, h, c in ((.5, 1.05, 1.15, '#2f7d4f'), (1.2, .82, 1.05, '#38905a'), (1.9, .56, 1.0, '#46a368')): b.lathe([(0, y + .05), (r, y), (r * .5, y + h * .55), (.02, y + h), (0, y + h)], c, 'leaf', 10, hard=.5)
def snowpine(b):
    b.lathe([(.2, 0), (.14, .7), (0, .7)], '#6b4630', 'wood', 8)
    for y, r, h in ((.5, 1.05, 1.15), (1.2, .82, 1.05), (1.9, .56, 1.0)): b.lathe([(0, y + .05), (r, y), (r * .72, y + h * .32)], '#4f8f86', 'leaf', 10); b.lathe([(r * .82, y + h * .24), (r * .5, y + h * .58), (.02, y + h), (0, y + h)], '#f4fbff', 'leaf', 10, hard=.5)
def tent(b):   # lều trạm nghỉ, cửa mở
    for g in (-1, 1): b.quad((g * 1.25, 0, -1.1), (g * 1.25, 0, 1.1), (0, 1.75, 1.0), (0, 1.75, -1.0), CORAL if g > 0 else '#c94d39', 'fabric', 3, 3); b.quad((g * 1.2, 0, 1.05), (g * 1.2, 0, -1.05), (0, 1.68, -.98), (0, 1.68, .98), '#7f3226', 'fabric', 1, 1)
    b.quad((-1.2, 0, -1.05), (1.2, 0, -1.05), (0, 1.7, -1), (0, 1.7, -1), SUN, 'fabric'); b.quad((1.2, 0, -1.08), (-1.2, 0, -1.08), (0, 1.7, -1.02), (0, 1.7, -1.02), SUN, 'fabric')
    for z in (-1.05, 1.05): b.tube([(-1.3, 0, z), (0, 1.8, z * .95), (1.3, 0, z)], .05, NAVY, 'metal', 6)
    b.tube([(0, 1.8, -1.05), (0, 1.8, 1.05)], .05, NAVY, 'metal', 6); b.box(0, .05, .2, 1.5, .1, 1.3, '#ffe2a0', 'fabric', bev=.04)
def campsign(b):   # cờ trạm
    b.lathe([(.3, 0), (.26, .16), (.09, .22), (.07, 3.2), (0, 3.2)], '#7a4b25', 'wood', 10); b.ball(0, 3.26, 0, .13, SUN, 'metal', 10); b.box(.55, 2.7, 0, 1.0, .66, .06, 'white', 'tint', bev=.03)
    with b.at(.55, 2.7, .04): b.prism(hexa(.2), .06, CREAM, 'paint', bev=.02, small=2)
def crystal(b):   # cụm pha lê
    for x, z, h, r, t, c in ((0, 0, 2.6, .44, 0, 'white'), (.6, .2, 1.7, .32, -.32, 'white'), (-.55, .1, 1.9, .34, .28, 'white'), (.1, -.55, 1.3, .26, .1, 'white'), (-.15, .6, 1.0, .22, -.1, 'white')):
        with b.at(x, 0, z, 0, 1, z * .3, t): b.lathe([(r * .7, 0), (r, h * .55), (r * .85, h * .72), (0, h)], c, 'tint', 6, hard=.2)
def jumppad(b):   # bệ nhảy: lò xo và mặt nấm
    b.lathe([(.7, 0), (.7, .12), (.5, .2), (0, .2)], NAVY, 'metal', 20); b.tube([(S(t) * .32, .2 + t * .035, C(t) * .32) for t in np.linspace(0, 12.5, [50, 26, 14][b.lod])], .05, '#cfd9de', 'metal', 6); b.lathe([(.3, .62), (.72, .66), (.7, .78), (.3, .92), (0, .94)], CORAL, 'paint', 22, hard=2)
    for i in range(6): a = i * 1.047; b.ball(S(a) * .45, .82, C(a) * .45, .1, CREAM, 'paint', 8, k=(1, .5, 1), small=2)
def cave(b):   # miệng hang đá
    for i, a in enumerate(np.linspace(-1.5, 1.5, 9)): b.ball(S(a) * 2.3, C(a) * 2.5 + .3, 0, .85 + (i % 3) * .12, ('#6f6a8c', '#7d779b', '#625d7e')[i % 3], 'stone', 10, k=(1, 1, 1.1))
def plank(b):   # một thanh ván cầu treo, dài theo x
    b.box(0, 0, 0, 1.9, .1, .36, '#b98a52', 'wood', bev=.03); [b.ball(g * .84, .07, 0, .05, NAVY, 'metal', 6, small=1) for g in (-1, 1)]
def peakflag(b):   # cờ lớn trên đỉnh, đế vảy
    slab(b, 0, 0, 0, 1.5, .3, CREAM, 'stone', .08); slab(b, 0, .3, 0, 1.1, .26, TEAL, 'stone', .08); slab(b, 0, .56, 0, .7, .2, SUN, 'metal', .05); b.lathe([(.12, .7), (.08, 6.4), (0, 6.4)], CREAM, 'metal', 12); b.ball(0, 6.5, 0, .22, SUN, 'metal', 14)
def boulder(b): b.ball(0, .55, 0, .95, '#8d8a83', 'stone', 12, k=(1.15, .85, 1)); b.ball(.75, .3, .35, .5, '#9b9890', 'stone', 10); b.ball(-.7, .28, .3, .46, '#7f7c76', 'stone', 10); b.ball(.1, 1.18, -.05, .5, '#6dbb52', 'leaf', 10, k=(1.3, .4, 1.2), small=2)
# ---------- Phòng kho báu ----------
def vault(b):   # thân két: khung thép, lòng két sâu, chân sư tử cách điệu. Cửa là mô hình riêng, bản lề ở x=-1.18, z=.9
    b.box(0, 1.6, -.92, 3.2, 3.0, .24, '#1a5560', 'metal', bev=.1)
    for g in (-1, 1): b.box(g * 1.46, 1.6, 0, .3, 3.0, 1.9, '#1f6470', 'metal', bev=.1); b.box(0, 1.6 + g * 1.36, 0, 3.2, .3, 1.9, '#1f6470', 'metal', bev=.1)
    b.box(0, 1.6, -.78, 2.6, 2.4, .06, '#e8b64a', 'fabric', bev=.02)
    for y in (.62, 1.55): b.box(0, y, -.1, 2.6, .07, 1.5, '#c98a00', 'metal', bev=.02)
    for x in (-1.46, 1.46):
        for y in (.24, 2.96): b.ball(x, y, .95, .11, SUN, 'metal', 10)
        b.lathe([(.26, 0), (.3, .06), (.2, .18), (0, .18)], SUN, 'metal', 14, x * .85, -.02, .5)
    b.box(0, 3.28, 0, 2.2, .22, 1.2, SUN, 'metal', bev=.07)
    with b.at(0, 3.62, .2): b.prism(hexa(.42), .26, TEAL, 'paint', bev=.07); b.prism(hexa(.25), .36, SUN, 'glow', bev=.05)
def vaultdoor(b):   # cửa két: gốc ở bản lề trái, dày .3, tay quay và ô mã ở giữa
    with b.at(1.18, 0, 0):
        b.prism([(-1.24, -1.18), (1.24, -1.18), (1.24, 1.18), (-1.24, 1.18)], .28, '#2a7f8c', 'metal', bev=.08); b.prism([(-1.0, -.95), (1.0, -.95), (1.0, .95), (-1.0, .95)], .36, '#1f6470', 'metal', bev=.05)
        for x in (-1.1, 1.1):
            for y in (-1.02, 0, 1.02): b.ball(x, y, .16, .07, SUN, 'metal', 8, small=2)
        b.box(0, .52, .2, 1.62, .54, .08, '#0d2f35', 'metal', bev=.05); b.box(0, .52, .22, 1.72, .62, .04, SUN, 'metal', bev=.03)
        for y in (-.7, .0, .7): b.box(-1.28, y, 0, .22, .36, .3, SUN, 'metal', bev=.06)
def wheel5(b):   # tay quay năm nan, tâm ở gốc
    b.tube([(S(t) * .4, C(t) * .4, .12) for t in np.linspace(0, 6.2832, 25)], .055, SUN, 'metal', 8); b.ball(0, 0, .1, .13, SUN, 'metal', 12)
    for i in range(5): a = i / 5 * 6.2832; b.tube([(0, 0, .1), (S(a) * .4, C(a) * .4, .12)], .04, '#ffe08a', 'metal', 6); b.ball(S(a) * .52, C(a) * .52, .12, .075, CORAL, 'paint', 8)
def gems(b):   # đống pha lê và xu trong két
    q = R(4); C5 = ('#3fd0bd', '#ff8f7d', '#54a8ff', '#c7b3ff', SUN)
    for i in range(26): a = q.rand() * 6.28; r = q.rand() ** .6 * 1.0; y = .06 + (1 - r) * .42; b.push(*coinmesh(S(a) * r, y, C(a) * r * .55, .16, q.rand() * .7), SUN, 'metal') if i % 2 else gem(b, S(a) * r, y + .06, C(a) * r * .55, .15 + q.rand() * .08, C5[i % 5])
def coinmesh(x, y, z, r, t):
    n = 10; a = np.arange(n) / n * 6.2832; P = np.r_[np.c_[np.cos(a) * r, np.full(n, .03), np.sin(a) * r], np.c_[np.cos(a) * r, np.full(n, -.03), np.sin(a) * r], [[0, .03, 0], [0, -.03, 0]]]; F = []
    for i in range(n): j = (i + 1) % n; F += [(i, n + i, j), (j, n + i, n + j), (2 * n, j, i), (2 * n + 1, n + i, n + j)]
    N = nrm(P * [1, 3, 1]); Q = P @ rot(t, x * 3, 0).T + [x, y, z]; return Q, F, N @ rot(t, x * 3, 0).T
def gem(b, x, y, z, r, c, mat='paint'):
    with b.at(x, y, z, x * 5, 1, .3): b.lathe([(0, -r), (r * .9, .1 * r), (r * .62, r * .55), (0, r * .55)], c, mat, 6, hard=.2)
def gem1(b): gem(b, 0, 0, 0, .3, 'white', 'tint')
def chest(b):   # rương mở
    b.box(0, .36, 0, 1.5, .7, .95, '#a5643a', 'wood', bev=.07)
    for x in (-.55, .55): b.box(x, .36, 0, .14, .74, 1.0, SUN, 'metal', bev=.03)
    with b.at(0, .72, -.46, 0, 1, -1.05): b.box(0, .02, .46, 1.54, .3, .95, '#8a4f2b', 'wood', bev=.12); [b.box(x, .03, .46, .14, .34, 1.0, SUN, 'metal', bev=.03) for x in (-.55, .55)]
    q = R(2); [gem(b, -.55 + q.rand() * 1.1, .76 + q.rand() * .1, -.25 + q.rand() * .5, .14, ('#3fd0bd', '#ff8f7d', '#54a8ff', SUN)[i % 4]) for i in range(11)]
def pillar(b): b.lathe([(.62, 0), (.62, .3), (.46, .42), (.38, .6), (.34, 3.9), (.46, 4.1), (.6, 4.2), (.6, 4.5), (0, 4.5)], '#d9c39a', 'stone', 20); b.lathe([(.4, .7), (.44, .76), (.4, .82)], SUN, 'metal', 20); b.lathe([(.36, 3.7), (.41, 3.76), (.36, 3.82)], SUN, 'metal', 20)
def torch(b): b.lathe([(.1, 0), (.24, .36), (.2, .42), (0, .42)], '#8a5a10', 'metal', 10); b.ball(0, .56, 0, .2, '#ffb02e', 'glow', 10, k=(1, 1.5, 1)); b.ball(0, .52, .03, .12, '#fff0a8', 'glow', 8, k=(1, 1.5, 1))
def minisafe(b):   # két nhỏ của các bạn, mặt cửa nhuộm màu
    b.box(0, .62, 0, 1.2, 1.2, 1.0, '#1f6470', 'metal', bev=.09); b.box(0, .62, .5, .98, .98, .1, 'white', 'tint', bev=.06); b.tube([(S(t) * .22, .62 + C(t) * .22, .6) for t in np.linspace(0, 6.2832, 17)], .035, SUN, 'metal', 6); b.ball(0, .62, .58, .08, SUN, 'metal', 8); [b.box(x, .03, 0, .2, .1, .8, SUN, 'metal', bev=.03) for x in (-.4, .4)]
# ---------- Đấu trường năng lượng ----------
def station(b):   # trạm: đế vảy, ba cánh ôm viên pha lê (vẽ riêng)
    slab(b, 0, 0, 0, 2.2, .18, NAVY, 'stone', .06); slab(b, 0, .18, 0, 1.75, .14, 'white', 'tint', .05); b.lathe([(1.1, .3), (1.0, .55), (.5, .72), (0, .72)], CREAM, 'stone', 24)
    for i in range(3): a = i * 2.0944; b.tube([(S(a) * 1.05, .4, C(a) * 1.05), (S(a) * 1.3, 1.2, C(a) * 1.3), (S(a) * 1.05, 2.1, C(a) * 1.05), (S(a) * .55, 2.65, C(a) * .55)], [.2, .17, .13, .05], SUN, 'metal', 10)
def core(b): b.lathe([(0, -.75), (.42, -.12), (.5, .1), (.4, .32), (0, .8)], 'white', 'tint', 6, hard=.2)
def rock5(b):   # khối đá bán kính 1, đầu phủ rêu và mảng vảy
    b.lathe([(1.02, 0), (1.05, .5), (.92, 1.2), (.62, 1.75), (0, 1.95)], '#8b8478', 'stone', 9, hard=.35)
    b.lathe([(.8, 1.42), (.66, 1.78), (.3, 2.02), (0, 2.06)], '#6dbb52', 'leaf', 9, hard=2)
    for i, a in enumerate((.4, 2.3, 4.2)):
        with b.at(S(a) * .98, .75, C(a) * .98, a, 1, -.16): b.prism(hexa(.28), .16, TEAL if i % 2 else SUN, 'paint', bev=.04, small=2)
def bridge5(b):   # cầu bắc qua hào, dài 3.4 theo z, rộng 4.2
    for i in range(9): b.box(0, .12 + .16 * (1 - ((i - 4) / 4.2) ** 2), -1.6 + i * .4, 4.2, .14, .36, ('#c99a5e', '#b98a52')[i % 2], 'wood', bev=.03)
    for g in (-1, 1):
        b.tube([(g * 2.05, .5 + .16 * (1 - (t / 1.7) ** 2), t) for t in np.linspace(-1.7, 1.7, 7)], .07, CORAL, 'paint', 8)
        for z in (-1.6, 1.6): b.lathe([(.15, 0), (.13, .8), (.18, .88), (0, 1.0)], CORAL, 'paint', 10, g * 2.05, 0, z); b.ball(g * 2.05, 1.05, z, .12, SUN, 'glow', 8)
def spa(b):   # suối hồi phục
    b.lathe([(2.5, 0), (2.5, .3), (2.3, .4), (2.1, .3), (2.1, .16)], CREAM, 'stone', 30); b.lathe([(2.12, .2), (0, .2)], '#54d6c4', 'glow', 30); b.lathe([(.4, .15), (.28, .7), (.75, .95), (.7, 1.05), (0, .98)], CREAM, 'stone', 20)
    with b.at(0, 1.4, 0): b.box(0, 0, 0, .22, .66, .22, CORAL, 'glow', bev=.05); b.box(0, 0, 0, .66, .22, .22, CORAL, 'glow', bev=.05)
def orb(b): b.ball(0, 0, 0, .34, 'white', 'tint', 14); [b.tube([(S(t) * .46, C(t) * .46 * S(k), C(t) * .46 * C(k)) for t in np.linspace(0, 6.2832, 17)], .035, CREAM, 'glow', 6, small=2) for k in (.4, 2.0)]
PLAY5 = {f.__name__: f for f in (tile, town1, town2, town3, k_guard, k_double, k_hard, k_help, k_again, k_mystery, bubble, pine, snowpine, tent, campsign, crystal, jumppad, cave, plank, peakflag, boulder, vault, vaultdoor, wheel5, gems, gem1, chest, pillar, torch, minisafe, station, core, rock5, bridge5, spa, orb)}
