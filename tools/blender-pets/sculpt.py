# Thú bông chibi (2.18): mỗi loài một bộ mảnh nặn riêng (thân, đầu, chân, tai, đuôi, tay/cánh). Gốc toạ độ của mỗi mảnh là khớp quay.
# Trục: x ngang, y âm = phía trước, z lên; cao khoảng 1 đơn vị. python3 sculpt.py [loài…] → parts/<loài>.npz
import os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(H, '../blender-isle/animals_sdf.py')).read(); exec(src[:src.index('W,PK,HO,DK=')])
OD = os.environ.get('PARTS', os.path.join(H, 'parts')); os.makedirs(OD, exist_ok=True)
F0cap = F.cap
def cap(s, a, b, ra, rb, col, k=.05, **q):   # mảnh lệch một bên (tai, tay, chân) không soi gương
    if not getattr(s, 'one', False): return F0cap(s, a, b, ra, rb, col, k, **q)
    a, b = np.array(a, float), np.array(b, float); d = b-a; t = np.clip(((s.x-a[0])*d[0]+(s.y-a[1])*d[1]+(s.z-a[2])*d[2])/(d@d), 0, 1); s.add(np.sqrt((s.x-a[0]-t*d[0])**2+(s.y-a[1]-t*d[1])**2+(s.z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t), col, k, **q)
F.cap = cap
def path(s, pts, r0, r1, col, k=.03, **q):
    n = len(pts) - 1
    for i in range(n): s.cap(pts[i], pts[i+1], r0+(r1-r0)*i/n, r0+(r1-r0)*(i+1)/n, col, k, **q)
def tint(s, m, col): m = np.clip(m, 0, 1)[..., None]; s.c = s.c*(1-m)+hexc(col)*m
def noise(s, f=9, a=.05): s.c *= (1 + a*np.sin(s.x*f*7+np.sin(s.y*f*5))*np.sin(s.y*f*6.1+s.z*f*3)*np.sin(s.z*f*6.7+s.x*f*2))[..., None]
dist = lambda s, c, r, mir=True: np.sqrt((((np.abs(s.x) if mir else s.x)-c[0])/r[0])**2+((s.y-c[1])/r[1])**2+((s.z-c[2])/r[2])**2)
def blush(s, x, z, r=.05, col='#ff93a4'): tint(s, (1.25-np.hypot((np.abs(s.x)-x)/r, (s.z-z)/(r*.65)))*1.6*(s.y < -.03)*.75, col)
class S:
    """một loài: at() mở một mảnh mới, khớp và mắt ghi vào INFO để build.py gắn"""
    def __init__(s, n): global OUT; OUT.clear(); s.n = n; s.J = {}; s.E = None; s.M = None
    def part(s, n, lo, hi, tris, joint=(0, 0, 0), h=.0105): s.f = F(lo, hi, h); s.f.p = n; s.f.t = tris; s.f.one = n in ('ear', 'arm', 'legf', 'legb'); s.J[n] = joint; return s.f
    def done(s, f): noise(f); f.out(f.p, f.t)
    def save(s, k=1.13):   # đầu to hơn cho dáng chibi
        for p in ('head_v', 'ear_v'):
            if p in OUT: OUT[p] = OUT[p]*k
        if 'ear' in s.J: s.J['ear'] = tuple(v*k for v in s.J['ear'])
        s.E = (*(v*k for v in s.E[:3]), s.E[3]); s.M = s.M and (s.M[0], s.M[1]*k)
        np.savez(f'{OD}/{s.n}.npz', joints=np.array([(k, *map(str, v)) for k, v in s.J.items()]), eye=np.array(s.E, dtype=object), mouth=np.array(s.M, dtype=object), **OUT)
# thân bốn chân chung: b = nửa kích thước thân, hd = khớp đầu
def quad(q, C, B, leg, sock=None, b=(.20, .27, .19), z=.33, hips=.02, L=.22, lr=.078, belly=None):
    f = q.part('body', (-.42, -.5, .02), (.42, .5, .72), 2600); f.ell((0, .03, z), b, C); f.ell((0, .17, z-.01), (b[0]*1.02+hips, b[1]*.62, b[2]*1.04), C, .1); f.ell((0, -.15, z+.05), (b[0]*.86, b[1]*.56, b[2]*.98), C, .1); f.ell((0, -.2, z+.14), (.13, .11, .13), C, .1)
    if B: tint(f, (1-dist(f, (0, -.17, z-.09), (b[0]*.78, b[1]*.95, b[2]*.98)))*5, B)
    yield f
    for n, y in (('legf', -.13), ('legb', .19)):
        g = q.part(n, (-.16, -.2, -.32), (.16, .16, .14), 420, (b[0]*.58, y, z-.09), .009); g.ell((0, 0, 0), (lr*1.25, lr*1.35, lr*1.3), leg, .05, mir=False); g.cap((0, 0, 0), (0, 0, -L+lr*.85), lr*1.02, lr*.95, leg, .05); g.ell((0, -.028, -L+lr*.72), (lr*1.12, lr*1.32, lr*.78), sock or leg, .035)
        if sock: tint(g, (-g.z-L*.42)*16, sock)
        for x in (-.022, .022): g.cap((x, -.03-lr*1.28, -L+lr*1.0), (x, -.05-lr*1.18, -L+lr*.55), .006, .006, '#5b4236', .003, sharp=True)
        g.d = np.maximum(g.d, -(g.z+L)); q.done(g)
def head(q, C, joint, r=(.25, .215, .215), cheek=.07, tris=3600, lo=(-.42, -.44, -.16), hi=(.42, .3, .56)):
    f = q.part('head', lo, hi, tris, joint); f.ell((0, -.02, .17), r, C); f.ell((r[0]*.5, -.07, .10), (r[0]*.52, r[1]*.62, r[2]*.5), C, cheek); return f
def nose(f, y, z, w=.034, col='#3a2a2a'): f.ell((0, y, z), (w, w*.7, w*.72), col, .008, sharp=True)
def ear(q, j, tris=360, lo=(-.16, -.12, -.06), hi=(.16, .12, .34)): return q.part('ear', lo, hi, tris, j, .008)
def tail(q, j, tris=700, lo=(-.2, -.12, -.24), hi=(.2, .46, .5)): return q.part('tail', lo, hi, tris, j, .0095)
SP = {}
def sp(fn): SP[fn.__name__] = fn; return fn

def dog(q, C, W, dk, husky=False):
    g = quad(q, C, W, C if not husky else W, W); f = next(g); tint(f, (f.z-.42)*7*(f.y > -.12), dk); q.done(f); list(g)
    f = head(q, C, (0, -.2, .5)); f.ell((0, -.21, .085), (.098, .092, .075), W, .05); nose(f, -.298, .118); tint(f, (1-dist(f, (.105, -.2, .075), (.125, .2, .115)))*5, W); tint(f, (1-dist(f, (.075, -.235, .285), (.034, .1, .026)))*4, W); tint(f, (f.z-.27)*7*(f.y > -.165+.0*f.z), dk)
    if husky: m = (np.abs(f.x) < .035+(f.z-.2)*.12) & (f.z > .15) & (f.y < 0); tint(f, m*1., W); tint(f, (1-dist(f, (.12, -.2, .2), (.085, .2, .075)))*5, W)
    blush(f, .165, .085); q.done(f); q.E = (.098, .165, .046, '#5a3524' if not husky else '#4fb4ff'); q.M = ('w', .062)
    e = ear(q, (.145, .0, .31)); e.cap((0, 0, 0), (.035, 0, .125), .072, .018, C, .02); e.ell((.012, .012, .02), (.075, .036, .05), C, .04, mir=False); e.d = np.maximum(e.d, np.abs(e.y)-.032); tint(e, (1-dist(e, (.016, -.035, .035), (.036, .03, .062), False))*5, '#ffc3b4' if not husky else W); tint(e, (e.y > .0)*1., dk); q.done(e)
    t = tail(q, (0, .27, .42)); path(t, [(0, 0, 0), (0, .07, .07), (0, .08, .17), (0, .0, .21), (0, -.05, .15)] if not husky else [(0, 0, 0), (0, .09, .05), (0, .16, .14), (0, .14, .24)], .062, .05 if not husky else .035, C, .03); tint(t, (t.z-.14)*9 if husky else (.05-t.y)*9*(t.z > .09), W if not husky else dk); q.done(t)
@sp
def shiba(q): dog(q, '#eda253', '#fff6e8', '#d98436')
@sp
def husky(q): dog(q, '#9fb1c8', '#ffffff', '#5d6f8c', True)
@sp
def wolf(q):
    C, W, dk = '#8f93a6', '#e9e9f2', '#5b5f78'; g = quad(q, C, W, C, W, b=(.195, .28, .195)); f = next(g)
    for i in range(7): a = (i/6-.5)*2.6; f.ell((.15*np.sin(a), -.24, .44+.10*np.cos(a)), (.06, .09, .07), W if abs(a) > .9 else C, .03, mir=False)
    tint(f, (f.z-.44)*8, dk); q.done(f); list(g)
    f = head(q, C, (0, -.21, .52)); f.ell((0, -.225, .085), (.082, .11, .066), W, .045); nose(f, -.33, .112, .03); tint(f, (1-dist(f, (.12, -.19, .06), (.13, .2, .12)))*5, W); tint(f, (f.z-.25)*6, dk)
    for i, z in enumerate((.02, .07, .12)): f.cap((.2, .0, z+.03), (.275-.01*i, .03, z-.02), .05, .012, W, .03)
    q.done(f); q.E = (.098, .175, .042, '#ffc33d'); q.M = ('w', .062)
    e = ear(q, (.135, .0, .32)); e.cap((0, 0, 0), (.03, 0, .16), .07, .012, C, .02); e.d = np.maximum(e.d, np.abs(e.y)-.03); tint(e, (1-dist(e, (.012, -.035, .045), (.034, .03, .08), False))*5, W); q.done(e)
    t = tail(q, (0, .29, .38)); path(t, [(0, 0, 0), (0, .1, -.02), (0, .2, -.05), (0, .3, -.02)], .055, .03, C); t.ell((0, .17, -.035), (.085, .14, .08), C, .05); tint(t, (t.y-.2)*9, dk); q.done(t)
@sp
def cat(q):
    C, W, dk = '#f6b15e', '#fff7ea', '#d9823a'; g = quad(q, C, W, C, W, b=(.175, .26, .175), lr=.066); f = next(g)
    for y in (.0, .1, .2): tint(f, (.026-np.abs(f.y-y-.05*np.abs(f.x)))*60*(f.z > .40-.0*f.x), dk)
    q.done(f); list(g)
    f = head(q, C, (0, -.19, .48), (.262, .205, .205)); f.ell((.036, -.2, .078), (.052, .045, .042), W, .03); f.ell((0, -.2, .045), (.05, .05, .035), W, .03); nose(f, -.238, .108, .021, '#f08a93'); tint(f, (1-dist(f, (0, -.21, .055), (.13, .14, .075)))*5, W)
    for x in (0, .062): tint(f, (.017-np.abs(np.abs(f.x)-x))*80*(f.z > .285)*(f.y < .05), dk)
    for z in (.10, .15): tint(f, (.011-np.abs(f.z-z-.12*(np.abs(f.x)-.2)))*90*(np.abs(f.x) > .205), dk)
    blush(f, .17, .075, .045); q.done(f); q.E = (.105, .165, .052, '#3fae6a'); q.M = ('w', .03)
    e = ear(q, (.155, .0, .3)); e.cap((0, 0, 0), (.045, 0, .115), .078, .014, C, .02); e.d = np.maximum(e.d, np.abs(e.y)-.026); tint(e, (1-dist(e, (.02, -.03, .035), (.04, .03, .06), False))*5, '#ffb9b9'); q.done(e)
    t = tail(q, (0, .25, .38)); path(t, [(0, 0, 0), (0, .1, .02), (0, .17, .1), (0, .18, .21), (0, .13, .3), (0, .15, .36)], .045, .04, C); [tint(t, (.018-np.abs(t.z-z))*70, dk) for z in (.06, .14, .22)]; tint(t, (t.z-.28)*20, W); q.done(t)
@sp
def fox(q):
    C, W, dk = '#f0813c', '#fff5e6', '#4a2f2a'; g = quad(q, C, W, C, dk, b=(.175, .26, .175), lr=.064); f = next(g); f.ell((0, -.25, .42), (.12, .09, .11), W, .05); q.done(f); list(g)
    f = head(q, C, (0, -.2, .49), (.262, .2, .195)); f.ell((0, -.21, .078), (.07, .115, .052), W, .05); nose(f, -.322, .098, .026); f.cap((.16, -.05, .1), (.275, -.0, .06), .085, .02, W, .05); tint(f, (1-dist(f, (.15, -.17, .055), (.16, .2, .095)))*5, W); q.done(f); q.E = (.102, .172, .044, '#8a5a1e'); q.M = ('w', .046)
    e = ear(q, (.15, .01, .29)); e.cap((0, 0, 0), (.045, 0, .175), .08, .012, C, .02); e.d = np.maximum(e.d, np.abs(e.y)-.028); tint(e, (1-dist(e, (.02, -.03, .05), (.04, .03, .085), False))*5, W); tint(e, (e.z-.115)*28, dk); q.done(e)
    t = tail(q, (0, .25, .36), 900); path(t, [(0, 0, 0), (0, .08, .02), (0, .2, .09), (0, .28, .2), (0, .28, .32)], .045, .02, C, .04); t.ell((0, .2, .12), (.11, .13, .13), C, .06); t.ell((0, .27, .24), (.09, .09, .13), C, .05); tint(t, (t.z-.215+.03*np.sin(t.x*70))*26, W); q.done(t)
@sp
def rabbit(q):
    C, W, P = '#f7efe6', '#ffffff', '#ffb7c2'; f = q.part('body', (-.42, -.5, .02), (.42, .5, .72), 2600); f.ell((0, .06, .29), (.2, .24, .2), C); f.ell((0, -.12, .33), (.155, .15, .18), C, .1); f.ell((.13, .12, .2), (.1, .16, .14), C, .05); f.ell((0, -.2, .4), (.14, .08, .09), W, .06); tint(f, (f.y-.02)*4*(f.z > .25), '#eadbc9'); q.done(f)
    for n, y, r, L in (('legf', -.17, .052, .18), ('legb', .1, .062, .15)): g = q.part(n, (-.16, -.24, -.32), (.16, .16, .14), 420, (.1 if y < 0 else .135, y, L), .009); g.cap((0, 0, 0), (0, -.01, -L+.045), r*1.05, r*.9, C); g.ell((0, -.045 if y < 0 else -.075, -L+.04), (r*1.02, r*1.15 if y < 0 else r*2.1, .042), W, .03); g.d = np.maximum(g.d, -(g.z+L)); q.done(g)
    f = head(q, C, (0, -.17, .46), (.235, .2, .2), .06); f.ell((.034, -.195, .085), (.05, .042, .042), W, .025); nose(f, -.232, .118, .018, '#f08a98'); f.cap((.0, -.215, .048), (.0, -.21, .02), .024, .018, '#fffdf6', .004, sharp=True); blush(f, .155, .09, .05); q.done(f); q.E = (.1, .172, .048, '#a04c6a'); q.M = ('w', .062)
    e = ear(q, (.085, .02, .32), 520, (-.14, -.1, -.08), (.2, .1, .5)); e.cap((0, 0, 0), (.035, .0, .2), .044, .062, C, .03); e.cap((.035, 0, .2), (.05, .01, .36), .062, .03, C, .03); e.d = np.maximum(e.d, np.abs(e.y)-.03); tint(e, (1-dist(e, (.034, -.035, .2), (.036, .03, .16), False))*5, P); q.done(e)
    t = tail(q, (0, .28, .3), 260); t.ell((0, .03, .02), (.075, .07, .075), W); q.done(t)
@sp
def panda(q):
    W, K = '#fbf8f2', '#35323c'; g = quad(q, W, None, K, b=(.215, .27, .215), z=.35, lr=.09); f = next(g); tint(f, (.11-np.abs(f.y+.17))*14*(f.z > .2), K); q.done(f); list(g)
    f = head(q, W, (0, -.2, .52), (.272, .22, .22), .08); f.ell((0, -.21, .085), (.08, .06, .055), W, .05); nose(f, -.268, .112, .03, '#2b2730')
    a = np.abs(f.x)-.108; b = f.z-.165; c, s_ = np.cos(.5), np.sin(.5); u, v = a*c+b*s_, -a*s_+b*c; tint(f, (1-np.hypot(u/.066, v/.088))*7*(f.y < 0), K); blush(f, .185, .07, .045); q.done(f); q.E = (.1, .168, .038, '#6a4a30'); q.M = ('w', .062)
    e = ear(q, (.185, .01, .32), 320); e.ell((.02, 0, .03), (.078, .045, .075), K, mir=False); tint(e, (1-dist(e, (.02, -.045, .025), (.045, .03, .042), False))*3, '#575263'); q.done(e)
    t = tail(q, (0, .32, .34), 200); t.ell((0, .02, 0), (.065, .06, .06), W); q.done(t)
@sp
def capy(q):
    C, B, dk = '#b98556', '#cf9f6d', '#7c5334'; g = quad(q, C, B, dk, b=(.235, .32, .215), z=.36, L=.2, lr=.078); f = next(g); tint(f, (f.z-.46)*4, '#a06f44'); q.done(f); list(g)
    f = q.part('head', (-.42, -.46, -.16), (.42, .3, .56), 3400, (0, -.26, .5)); f.ell((0, .0, .17), (.2, .2, .175), C); f.ell((0, -.17, .135), (.155, .17, .13), C, .1); f.ell((0, -.27, .13), (.135, .085, .105), B, .06); f.ell((.045, -.35, .165), (.017, .012, .013), dk, .006, sharp=True); f.ell((0, -.335, .185), (.1, .035, .05), dk, .04); tint(f, (f.z-.23)*4, '#a06f44'); blush(f, .15, .09, .045); q.done(f); q.E = (.122, .222, .034, '#3b2a1c'); q.M = ('w', .075)
    e = ear(q, (.135, .06, .315), 200); e.ell((.01, 0, .015), (.045, .03, .045), C, mir=False); tint(e, (1-dist(e, (.01, -.03, .012), (.026, .02, .026), False))*3, dk); q.done(e)
@sp
def turtle(q):
    G, B, SH, L = '#8fd06a', '#f7e8b0', '#c98a4b', '#e9b56b'; f = q.part('body', (-.44, -.5, .02), (.44, .5, .72), 3600); f.ell((0, 0, .2), (.27, .33, .13), G); tint(f, (.2-f.z)*12, B); s2 = f.d.copy(); f.ell((0, .02, .25), (.315, .37, .055), L, .01); 
    d0 = F((-.44, -.5, .02), (.44, .5, .72), .0105); d0.ell((0, .02, .25), (.3, .355, .27), SH); m = d0.d; m = np.maximum(m, .245-f.z)
    px, py = f.x/.3, (f.y-.02)/.355; R = np.hypot(px, py); an = np.arctan2(py, px); hexr = R*np.cos((an+np.pi/6) % (np.pi/3)-np.pi/6); ring = np.abs(hexr-.40); spoke = np.abs(((an/(np.pi/3)) % 1)-.5)*R*.9; g = np.minimum(ring*1.2, np.where(hexr > .40, np.abs(((an+np.pi/6)/(np.pi/3)) % 1-.5)*R, 9.)); m = m+.022*np.clip(1-g/.045, 0, 1); f.add(m, SH, .008, sharp=True)
    shell = (m < .012) & (f.z > .27); tint(f, shell*np.clip((g-.03)*14, 0, 1)*(.75+.25*np.sin(an*3)), '#efb268'); tint(f, shell*np.clip(1.5-g/.026, 0, 1), '#6b4020'); q.done(f)
    for n, y in (('legf', -.2), ('legb', .2)): h = q.part(n, (-.16, -.2, -.24), (.2, .2, .14), 360, (.21, y, .17), .009); h.cap((0, 0, 0), (.035, -.02 if y < 0 else .02, -.09), .078, .07, G, .04); h.ell((.04, -.04, -.12), (.078, .085, .05), G, .04); tint(h, (-h.z-.11)*20, B); h.d = np.maximum(h.d, -(h.z+.17)); q.done(h)
    f = head(q, G, (0, -.27, .3), (.21, .19, .19), .07, 3000); f.cap((0, .08, .0), (0, -.0, .08), .09, .1, G, .06); f.ell((.028, -.205, .155), (.009, .008, .008), '#4d7c39', .004, sharp=True); tint(f, (1-dist(f, (0, -.2, .05), (.14, .12, .075)))*4, B); blush(f, .145, .1, .046); q.done(f); q.E = (.092, .2, .044, '#3b5a2a'); q.M = ('w', .098)
    t = tail(q, (0, .33, .17), 160); path(t, [(0, 0, 0), (0, .07, -.02)], .045, .012, G); q.done(t)
@sp
def penguin(q):
    K, W, O = '#3f5d8c', '#ffffff', '#ffa726'; f = q.part('body', (-.42, -.42, .0), (.42, .42, .76), 2600); f.ell((0, .0, .30), (.235, .21, .27), K); f.ell((0, 0, .15), (.215, .2, .12), K, .08); tint(f, (1-dist(f, (0, -.2, .27), (.185, .2, .255)))*7, W); q.done(f)
    g = q.part('legb', (-.16, -.26, -.14), (.16, .14, .12), 300, (.105, -.03, .075), .008); g.ell((0, -.045, -.045), (.075, .105, .032), O, mir=False); [g.ell((x, -.13, -.045), (.03, .045, .028), O, .02, mir=False) for x in (-.045, 0, .045)]; g.cap((0, 0, 0), (0, -.01, -.05), .035, .035, O, .02); g.d = np.maximum(g.d, -(g.z+.075)); q.done(g)
    f = head(q, K, (0, -.01, .52), (.235, .205, .2), .05, 3200); f.ell((0, -.205, .125), (.052, .06, .03), O, .012, sharp=True); tint(f, (1-dist(f, (.082, -.18, .15), (.115, .16, .135)))*7, W); f.c = np.where(((np.abs(f.x) < .062) & (f.y < -.19) & (np.abs(f.z-.125) < .04))[..., None], hexc(O), f.c); blush(f, .145, .095, .042); path(f, [(0, .02, .35), (.0, .0, .41), (.03, -.02, .43)], .03, .008, K, .03); q.done(f); q.E = (.092, .19, .042, '#2b4a78')
    a = q.part('arm', (-.08, -.14, -.36), (.16, .14, .08), 420, (.215, .0, .43), .008); a.cap((0, 0, 0), (.05, .0, -.14), .05, .065, K, .03); a.cap((.05, 0, -.14), (.065, .01, -.25), .065, .03, K, .03); a.d = np.maximum(a.d, np.abs(a.x-.02+a.z*.28)-.026); tint(a, (.0-(a.x-.02+a.z*.28))*60, W); q.done(a)
    t = tail(q, (0, .19, .14), 140); path(t, [(0, 0, 0), (0, .08, -.02)], .05, .015, K); q.done(t)
@sp
def dino(q):
    G, B, SP_, dk = '#5fc9a2', '#fff0b8', '#ff9f5a', '#3fa583'; f = q.part('body', (-.42, -.44, .02), (.42, .46, .8), 2800); f.ell((0, .02, .33), (.21, .2, .24), G); f.ell((0, .05, .22), (.22, .22, .16), G, .09); f.cap((0, -.02, .45), (0, -.05, .56), .13, .12, G, .08); tint(f, (1-dist(f, (0, -.2, .3), (.15, .19, .25)))*7, B); tint(f, (1-dist(f, (0, -.2, .3), (.15, .19, .25)) > .06)*(np.abs((f.z/.062) % 1-.5) < .09)*.8, '#f0cf86')
    for y, z, r in ((.17, .53, .035), (.235, .42, .042), (.255, .3, .042)): f.cap((0, y-.03, z), (0, y+.05, z+.045), r, .008, SP_, .008, sharp=True)
    for x, y, z, r in ((.15, .1, .42, .03), (.19, .08, .3, .036), (.13, .19, .3, .026)): tint(f, (1-dist(f, (x, y, z), (r, r*1.6, r)))*4, dk)
    q.done(f)
    g = q.part('legb', (-.17, -.2, -.24), (.17, .18, .16), 460, (.13, .04, .2), .009); g.ell((0, 0, 0), (.095, .11, .11), G, mir=False); g.cap((0, 0, 0), (0, -.01, -.13), .08, .075, G); g.ell((0, -.05, -.155), (.085, .115, .05), G, .03); [g.cap((x, -.14, -.165), (x, -.165, -.175), .02, .012, B, .006, sharp=True) for x in (0, .05)]; g.d = np.maximum(g.d, -(g.z+.2)); q.done(g)
    a = q.part('arm', (-.1, -.2, -.16), (.12, .1, .08), 260, (.165, -.1, .42), .008); a.cap((0, 0, 0), (.02, -.075, -.05), .046, .036, G, .02); [a.cap((x, -.1, -.055), (x, -.125, -.065), .013, .006, B, .005, sharp=True) for x in (0, .03)]; q.done(a)
    f = head(q, G, (0, -.05, .55), (.235, .21, .19), .07, 3600); f.ell((0, -.19, .115), (.15, .12, .085), G, .07); f.ell((.045, -.302, .15), (.012, .01, .01), dk, .004, sharp=True); tint(f, (.07-f.z)*14*(f.y < .02), B)
    for y, z, r in ((-.06, .345, .034), (.05, .345, .038), (.145, .28, .036)): f.cap((0, y, z), (0, y+.04, z+.06), r, .008, SP_, .008, sharp=True)
    blush(f, .165, .1, .05); q.done(f); q.E = (.118, .205, .044, '#c4622d'); q.M = ('w', .066)
    t = tail(q, (0, .22, .22), 800, (-.2, -.14, -.2), (.2, .5, .3)); path(t, [(0, 0, 0), (0, .12, -.05), (0, .24, -.06), (0, .35, .0), (0, .42, .08)], .135, .022, G, .05); [t.cap((0, y, z), (0, y+.035, z+.055), r, .006, SP_, .006, sharp=True) for y, z, r in ((.08, .07, .034), (.18, .02, .03), (.27, .01, .026))]; tint(t, (-t.z-.07)*14, B); q.done(t)
def hoof(q, C, HF, b, z, leg=.25, lr=.052): return quad(q, C, None, C, HF, b=b, z=z, L=leg, lr=lr)
@sp
def deer(q):
    C, W, dk = '#cf8f55', '#fff3e0', '#6d4630'; g = hoof(q, C, dk, (.165, .25, .165), .37); f = next(g); tint(f, (1-dist(f, (0, -.15, .27), (.13, .25, .14)))*5, W); tint(f, (f.z-.47)*6, '#b87743')
    for x, y, z in ((.09, .0, .52), (.12, .12, .49), (.06, .2, .51), (.14, .02, .43), (.15, .2, .42), (.1, -.1, .5)): tint(f, (1-dist(f, (x, y, z), (.026, .03, .03)))*5, W)
    f.cap((0, -.18, .46), (0, -.23, .56), .12, .11, C, .06); q.done(f); list(g)
    f = head(q, C, (0, -.21, .56), (.225, .195, .195)); f.ell((0, -.2, .08), (.085, .1, .068), W, .05); nose(f, -.298, .105, .03); tint(f, (1-dist(f, (.12, -.16, .06), (.1, .16, .08)))*4, W); [f.cap((.075, .02, .33), (.095, .03, .4), .024, .02, dk, .01, sharp=True), f.cap((.09, .03, .385), (.13, .02, .44), .017, .01, dk, .008, sharp=True)]; blush(f, .15, .08, .045); q.done(f); q.E = (.1, .16, .05, '#5a3524'); q.M = ('w', .055)
    e = ear(q, (.155, .02, .26)); e.cap((0, 0, 0), (.115, .02, .075), .05, .016, C, .03); e.d = np.maximum(e.d, np.abs(e.y-.01)-.028); tint(e, (1-dist(e, (.05, -.03, .032), (.05, .025, .03), False))*4, '#ffc9b5'); q.done(e)
    t = tail(q, (0, .27, .42), 240); t.ell((0, .03, .02), (.045, .05, .06), C); tint(t, (-t.z+.01)*20, W); q.done(t)
@sp
def alpaca(q):
    C, W, dk = '#f3e2c6', '#fffaf0', '#a98660'; g = quad(q, C, None, '#e6cfa9', dk, b=(.205, .27, .19), z=.38, L=.24, lr=.062); f = next(g)
    for i in range(26): z = 1-2*(i+.5)/26; a = i*2.4; r = np.sqrt(1-z*z); f.ell((.185*r*np.cos(a), .03+.24*r*np.sin(a), .39+.165*z), (.075, .075, .075), C, .03, mir=False)
    f.cap((0, -.2, .46), (0, -.23, .72), .125, .115, C, .06); [f.ell((x, -.24, z), (.06, .06, .06), C, .03) for x, z in ((.08, .52), (.08, .62), (.0, .57))]; q.done(f); list(g)
    f = q.part('head', (-.4, -.42, -.12), (.4, .3, .52), 3200, (0, -.24, .68)); f.ell((0, .0, .14), (.17, .165, .165), C); f.ell((0, -.14, .10), (.1, .12, .085), W, .06); f.ell((0, -.245, .125), (.03, .018, .02), '#7a5a42', .008, sharp=True); [f.ell((x, y, z), (.075, .075, .07), C, .025) for x, y, z in ((0, -.05, .3), (.07, .0, .29), (.05, .06, .28), (.0, .04, .33), (.13, .05, .16))]; blush(f, .12, .075, .04); q.done(f); q.E = (.095, .155, .043, '#4a3524'); q.M = ('w', .06)
    e = ear(q, (.105, .03, .27), 260); e.cap((0, 0, 0), (.035, .0, .13), .036, .014, C, .02); e.d = np.maximum(e.d, np.abs(e.y)-.024); tint(e, (1-dist(e, (.016, -.03, .06), (.02, .02, .05), False))*4, '#ffc9b5'); q.done(e)
    t = tail(q, (0, .3, .44), 220); t.ell((0, .03, 0), (.07, .07, .07), C); q.done(t)
def horse(q, C, mz, mane, hf, E, star=False, long=.0):
    g = hoof(q, C, hf, (.18, .27, .18), .39, .27, .06); f = next(g); f.cap((0, -.2, .47), (0, -.26, .62), .13, .115, C, .06); path(f, [(0, -.13, .66), (0, -.07, .58), (0, -.02, .53)], .05, .04, mane, .015, sharp=True); q.done(f); list(g)
    f = q.part('head', (-.42, -.46, -.16), (.42, .3, .56), 3600, (0, -.25, .6)); f.ell((0, -.0, .165), (.195, .185, .18), C); f.ell((0, -.17, .095), (.125, .15, .105), C, .09); f.ell((0, -.245, .085), (.118, .09, .092), mz, .04); f.ell((.045, -.325, .115), (.016, .012, .014), '#5a4038', .005, sharp=True); [f.ell((x, y, z), (.05, .06, .055), mane, .02, sharp=True) for x, y, z in ((0, -.1, .345), (.03, -.13, .3), (0, .0, .355), (0, .09, .31), (0, .15, .22))]
    if star: tint(f, (1-dist(f, (0, -.2, .2), (.035, .14, .05)))*4, '#ffffff')
    blush(f, .145, .1, .042); q.done(f); q.E = (.11, .19, .046, E); q.M = ('w', .04)
    e = ear(q, (.115, .04, .3), 260); e.cap((0, 0, 0), (.03+long*.2, .0, .1+long), .042, .014, C, .02); e.d = np.maximum(e.d, np.abs(e.y)-.024); tint(e, (1-dist(e, (.014+long*.1, -.03, .05+long*.5), (.022, .02, .045+long*.5), False))*4, '#ffc3b4'); q.done(e)
@sp
def pony(q):
    M = '#fff0cf'; horse(q, '#b9713f', '#f3d3ae', M, '#5f4034', '#4a2f22', True); t = tail(q, (0, .28, .46), 700); path(t, [(0, 0, 0), (0, .09, .02), (0, .14, -.08), (0, .13, -.2)], .045, .06, M, .03); q.done(t)
@sp
def donkey(q):
    horse(q, '#9aa0ad', '#f3f0ea', '#5b6070', '#4a4e5a', '#3a3040', False, .1); t = tail(q, (0, .28, .44), 400); path(t, [(0, 0, 0), (0, .07, -.02), (0, .09, -.12)], .03, .022, '#9aa0ad'); t.ell((0, .09, -.16), (.04, .04, .055), '#5b6070', .01, sharp=True); q.done(t)
if __name__ == '__main__':
    for n in sys.argv[1:] or SP: q = S(n); SP[n](q); q.save(); print('XONG', n, flush=True)
