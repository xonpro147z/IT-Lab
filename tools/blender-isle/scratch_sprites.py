# Nhân vật và đồ vật cho dự án Scratch (nền trong suốt). Chạy: Blender -b -P scratch_sprites.py -- <thư mục có kit, kit2, life, home .glb> x → out/nv-*.png
import os,sys; _d=os.path.dirname(os.path.abspath(__file__)); _s=open(os.path.join(_d,'home_scene.py')).read(); exec(_s[:_s.index("os.makedirs(BASE+'out'")])
X=math.pi/2; S.cycles.samples=56; S.view_settings.exposure=-.08; mood('sang'); c.type='ORTHO'; os.makedirs(BASE+'out',exist_ok=True); CHI=sys.argv[-1].split(',') if '=' not in sys.argv[-1] and sys.argv[-1]!='x' else None
def anh(n,f,cao=1.0,tam=.45,goc=12,px=240):
    if CHI and n not in CHI: return
    g=G(n); f(g); a=math.radians(goc); c.ortho_scale=cao; cam.location=(0,-12*math.cos(a),tam+12*math.sin(a)); cam.rotation_euler=(X-a,0,0); S.render.resolution_x=S.render.resolution_y=px; S.render.filepath=BASE+'out/nv-'+n+'.png'; bpy.ops.render.render(write_still=True); print('XONG',n,flush=True); g.show(False)
def star(g,R,r,y,z,c,n=5,d=.12,em=0):
    V=[((R if i%2==0 else r)*math.sin(i*math.pi/n),0,(R if i%2==0 else r)*math.cos(i*math.pi/n)) for i in range(2*n)]; m=2*n; me=bpy.data.meshes.new('s'); me.from_pydata(V+[(x,d,q) for x,_,q in V],[],[tuple(range(m)),tuple(range(2*m-1,m-1,-1))]+[(i,i+m,(i+1)%m+m,(i+1)%m) for i in range(m)]); me.materials.append(mat(c+'st'+str(em),c,.35,em)); o=bpy.data.objects.new('s',me); S.collection.objects.link(o); o.parent=g.r; o.location=(0,y,z); q=o.modifiers.new('b','BEVEL'); q.width=.035; q.segments=3; g.l.append(o); return o
P=lambda k,z=0,sc=1,x=0,y=0,h=0:(lambda g:pet(g,k,(x,y,h),z,sc))
anh('robot',P('robot',.35),.95,.42); 
def r2(g): pet(g,'robot',(0,0,.03),.10,1); g.r.rotation_euler=(0,.10,0)
anh('robot2',r2,.95,.42)
anh('rong',P('dragon',.75,1,0,0,.3),.98,.42); anh('rong2',P('dragon',.45,1,0,0,.36),.98,.42); anh('slime',P('slime',.2),.72,.27); anh('cuu',P('cloud',.7,1,0,0,.3),.86,.32); anh('cuu2',P('cloud',.45,1,0,0,.35),.86,.32); anh('kylan',P('unicorn',.8),1.15,.48); anh('ma',P('ghost',.2,1,0,0,.3),.76,.33)
def quai(g):
    pet(g,'slime',(0,0,0),-.2,1)
    for o in g.l:
        if o.type=='MESH' and 'face' not in o.name:
            o.data=o.data.copy(); o.data.materials.clear(); o.data.materials.append(mat('tim','#8d5be0',.35))
anh('quai',quai,.72,.27)
def tao(g): ball(g,.36,(-.06,0,.4),'#e8413a',sc=(.92,.95,.95)); ball(g,.34,(.10,0,.4),'#e8413a',sc=(.9,.95,.95)); cyl(g,.028,.22,(.02,0,.8),'#7a4a24',rot=(0,.25,0)); ball(g,.13,(.17,0,.84),'#5fb84a',sc=(1.2,.4,.55)); ball(g,.06,(-.2,-.31,.55),'#ffffff')
anh('tao',tao)
def cam_(g): ball(g,.38,(0,0,.42),'#ff9a1f'); cyl(g,.05,.05,(0,0,.8),'#4f8f35'); ball(g,.12,(.12,0,.84),'#5fb84a',sc=(1.2,.4,.55)); ball(g,.06,(-.15,-.32,.58),'#ffffff')
anh('cam',cam_)
anh('sao',lambda g:star(g,.48,.24,0,.45,'#ffc53d',em=.25)); anh('xu',lambda g:(cyl(g,.42,.1,(0,0,.45),'#ffb300',rot=(X,0,.25),rough=.25),cyl(g,.32,.12,(0,0,.45),'#ffd75e',rot=(X,0,.25),rough=.25)))
def tim(g):
    P=[(16*math.sin(t)**3,13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)) for t in[i*math.tau/48 for i in range(48)]]; V=[(x*.027,0,q*.027) for x,q in P]; m=48; me=bpy.data.meshes.new('h'); me.from_pydata(V+[(x,.2,q) for x,_,q in V],[],[tuple(range(m-1,-1,-1)),tuple(range(m,2*m))]+[(i,(i+1)%m,(i+1)%m+m,i+m) for i in range(m)]); me.materials.append(mat('timdo','#ff4d6d',.3)); o=bpy.data.objects.new('h',me); S.collection.objects.link(o); o.parent=g.r; o.location=(0,0,.48); q=o.modifiers.new('b','BEVEL'); q.width=.07; q.segments=4; g.l.append(o); ball(g,.05,(-.2,-.03,.68),'#ffffff',sc=(1,.4,1))
anh('tim',tim)
def tl(g): cyl(g,.17,.5,(0,0,.42),'#fffaf1',bv=.04); cyl(g,.17,.3,(0,0,.82),'#e2604a',r2=.01); cyl(g,.18,.05,(0,0,.18),'#e2604a'); ball(g,.075,(0,-.15,.5),'#4fb7ff',em=.3,sc=(1,.5,1)); [box(g,(.05,.2,.26),(.21*math.sin(a),.21*math.cos(a),.2),'#0b9a8c',rot=(0,0,-a),bv=.02) for a in(1.57,-1.57,3.14)]; cyl(g,.10,.22,(0,0,.02),'#ffb300',r2=.10,rot=(math.pi,0,0),em=1.2)
anh('tenlua',tl,1.15)
def tt(g):
    R=random.Random(4); ball(g,.34,(0,0,.45),'#8a7f86'); [ball(g,R.uniform(.12,.2),(math.cos(a)*.25,-.05+R.uniform(-.1,.1),.45+math.sin(a)*.25),'#8a7f86') for a in[i*.9 for i in range(7)]]; [ball(g,.07,(x,-.33,z),'#5f565e',sc=(1,.4,1)) for x,z in((-.12,.55),(.13,.42),(-.02,.3))]
anh('thienthach',tt)
def bong(g): ball(g,.42,(0,0,.45),'#ffffff'); [ball(g,.13,(math.cos(a)*.27,-.31,.45+math.sin(a)*.27),'#26324f',sc=(1,.35,1)) for a in[i*math.tau/5+.3 for i in range(5)]]; ball(g,.12,(0,-.39,.45),'#26324f',sc=(1,.3,1))
anh('bong',bong)
def gio(g): cyl(g,.34,.42,(0,0,.28),'#d9964a',r2=.46,bv=.03); tor(g,.45,.045,(0,0,.49),'#a8692c'); [tor(g,.37+i*.035,.02,(0,0,.17+i*.12),'#b87a38') for i in range(3)]
anh('gio',gio,1.1,.36)
def xe(g,c='#e2604a'): box(g,(1.0,.5,.26),(0,0,.28),c,bv=.1); box(g,(.56,.44,.26),(-.04,0,.5),c,bv=.1); box(g,(.44,.46,.17),(-.04,0,.52),'#bfe6ff',bv=.05); [cyl(g,.13,.1,(x,-.24,.15),'#2c3040',rot=(X,0,0)) for x in(-.3,.3)]; [cyl(g,.06,.12,(x,-.25,.15),'#e9edf8',rot=(X,0,0)) for x in(-.3,.3)]; ball(g,.05,(.49,-.12,.3),'#ffe27a',em=1)
anh('xe',xe,1.15,.35); anh('xe2',lambda g:xe(g,'#3f7fe0'),1.15,.35)
def xetren(c):
    def f(g): box(g,(.5,1.0,.2),(0,0,.1),c,bv=.09); box(g,(.4,.46,.16),(0,-.04,.26),'#bfe6ff',bv=.07); box(g,(.36,.34,.06),(0,-.04,.35),c,bv=.03); [box(g,(.10,.2,.12),(x,y,.06),'#2c3040',bv=.03) for x in(-.25,.25) for y in(-.3,.3)]; [ball(g,.045,(x,.48,.13),'#ffe27a',em=1) for x in(-.15,.15)]
    return f
anh('duaxe',xetren('#e2604a'),1.12,.1,89); anh('duaxe2',xetren('#3f7fe0'),1.12,.1,89)
def ca(c):
    def f(g): ball(g,.3,(0,0,.45),c,sc=(1.25,.6,.85)); [ball(g,.16,(-.42,0,.45+s*.1),c,sc=(.8,.3,1)) for s in(-1,1)]; ball(g,.13,(0,0,.72),c,sc=(1.2,.3,.8)); ball(g,.07,(.2,-.16,.52),'#ffffff'); ball(g,.038,(.225,-.215,.52),'#1b1226')
    return f
anh('ca',ca('#ff9a3d')); anh('ca2',ca('#4fb7ff'))
def den(k):
    def f(g): box(g,(.42,.26,1.0),(0,0,.62),'#2c3448',bv=.08); cyl(g,.05,.3,(0,0,.02),'#59607a'); [ball(g,.135,(0,-.11,z),c if i==k else '#4a5168',sc=(1,.5,1),em=1.4 if i==k else 0) for i,(z,c) in enumerate(((.93,'#ff4d4d'),(.62,'#ffc53d'),(.31,'#3fd08a')))]
    return f
for i,n in enumerate(('dendo','denvang','denxanh')): anh(n,den(i),1.3,.52)
anh('cay',lambda g:g.put('tree0',(0,0,0),0,.15),1.15,.5); anh('nha',lambda g:g.put('barn',(0,0,0),.5,.14),1.25,.42)
for n in('pumpkin','carrot','cabbage','tomato'): anh({'pumpkin':'bingo','carrot':'carot','cabbage':'bapcai','tomato':'cachua'}[n],lambda g:g.put(f'crop_{n}_3',(0,0,0),.3,.62 if n=='tomato' else 1),1.15,.42 if n=='tomato' else .36)
anh('mam',lambda g:g.put('crop_sprout',(0,0,0),0,1.3),.8,.22)
def banh(g): cyl(g,.46,.3,(0,0,.2),'#ffc2d4'); cyl(g,.34,.26,(0,0,.47),'#fffaf1'); [ball(g,.055,(math.cos(a)*.44,math.sin(a)*.44,.36),'#ff7aa8') for a in[i*math.tau/12 for i in range(12)]]; [(cyl(g,.022,.2,(x,0,.69),c),ball(g,.04,(x,0,.83),'#ffb300',em=2,sc=(1,1,1.5))) for x,c in((-.16,'#4fb7ff'),(0,'#ffc53d'),(.16,'#3fd08a'))]
anh('banh',banh,1.15,.46)
def bb(g): ball(g,.33,(0,0,.6),'#ff5d7a',sc=(1,1,1.18)); cyl(g,.05,.06,(0,0,.2),'#e0405f',r2=.01); cyl(g,.008,.3,(0,0,.04),'#8a8f9c'); ball(g,.06,(-.12,-.28,.74),'#ffffff')
anh('bongbay',bb,1.1)
def td(g):
    ball(g,.44,(0,0,.45),'#3f9be8'); [ball(g,r,(x,y,z),'#5fb84a',sc=(1.2,.5,1)) for x,y,z,r in((-.17,-.33,.58,.15),(.15,-.36,.4,.17),(.02,-.33,.72,.09),(-.22,-.33,.3,.09))]
anh('traidat',td); anh('mattroi',lambda g:(ball(g,.33,(0,0,.45),'#ffb300',em=.6),star(g,.48,.37,.1,.45,'#ff8a1f',12,.06,.3))); anh('saohoa',lambda g:(ball(g,.4,(0,0,.45),'#d9603a'),[ball(g,r,(x,-.33,z),'#b4472a',sc=(1,.4,1)) for x,z,r in((-.12,.6,.08),(.14,.42,.1),(-.08,.28,.06))])); anh('mattrang',lambda g:(ball(g,.4,(0,0,.45),'#d9dbe6'),[ball(g,r,(x,-.33,z),'#b4b8c8',sc=(1,.4,1)) for x,z,r in((-.14,.58,.1),(.15,.45,.08),(0,.26,.07))]))
anh('giot',lambda g:(ball(g,.27,(0,0,.34),'#4fb7ff'),cyl(g,.245,.5,(0,0,.62),'#4fb7ff',r2=.01),ball(g,.06,(-.1,-.22,.42),'#ffffff')),.95); anh('may',lambda g:[ball(g,r,(x,0,z),'#ffffff') for x,z,r in((-.3,.38,.2),(-.06,.48,.28),(.24,.42,.23),(.02,.34,.24))],1.15)
def phao(g): cyl(g,.36,.16,(0,0,.1),'#59607a'); ball(g,.27,(0,0,.32),'#0b9a8c'); cyl(g,.11,.5,(.24,-.02,.42),'#26324f',rot=(0,1.35,0)); star(g,.12,.06,-.27,.34,'#ffc53d',d=.03)
anh('phao',phao,1.1,.32); anh('dan',lambda g:ball(g,.3,(0,0,.45),'#ffc53d',em=.8)); anh('vot',lambda g:box(g,(1.0,.16,.18),(0,0,.45),'#7c4dff',bv=.07),1.1)
def dh(g): cyl(g,.47,.1,(0,.05,.47),'#e2604a',rot=(X,0,0)); cyl(g,.40,.12,(0,.03,.47),'#fffaf1',rot=(X,0,0)); [box(g,(.035 if i%3 else .05,.04,.06 if i%3 else .1),(.33*math.sin(i*math.pi/6),-.04,.47+.33*math.cos(i*math.pi/6)),'#26324f',rot=(0,i*math.pi/6,0),bv=.01) for i in range(12)]
anh('dongho',dh,1.02,.47,0)
def kim(w,h,c):
    def f(g): box(g,(w,.05,h),(0,0,.5+h/2),c,bv=.02); cyl(g,.05,.06,(0,0,.5),c,rot=(X,0,0))
    return f
anh('kimgio',kim(.07,.24,'#26324f'),1.0,.5,0); anh('kimphut',kim(.05,.36,'#26324f'),1.0,.5,0); anh('kimgiay',kim(.025,.40,'#e2604a'),1.0,.5,0)
def ruong(g): box(g,(.8,.5,.4),(0,0,.22),'#b8763a',bv=.05); cyl(g,.25,.8,(0,0,.42),'#c98a4a',rot=(0,X,0),bv=.04); [box(g,(.07,.54,.62),(x,0,.33),'#ffc53d',bv=.02) for x in(-.3,.3)]; box(g,(.14,.06,.18),(0,-.27,.38),'#ffc53d',bv=.02)
anh('ruong',ruong,1.05,.32)
def co_(g): cyl(g,.18,.07,(0,0,.03),'#fff6e2'); cyl(g,.03,.95,(-.12,0,.5),'#a8744a'); box(g,(.5,.03,.32),(.16,0,.8),'#ff5d5d',bv=.02)
anh('co',co_,1.15,.5); anh('thung',lambda g:(box(g,(.8,.8,.8),(0,0,.42),'#d9964a',bv=.05),[box(g,(.86,.86,.1),(0,0,z),'#a8692c',bv=.03) for z in(.07,.78)],box(g,(.1,.87,.62),(0,0,.42),'#a8692c',bv=.03)),1.15,.42)
def nut(c): return lambda g:box(g,(.9,.16,.5),(0,0,.45),c,bv=.16)
anh('nutxanh',nut('#3fd08a'),1.05,.45,0); anh('nutdo',nut('#ff6a5d'),1.05,.45,0)
def meo(b=0):
    def f(g):
        c='#f2a04a'; ball(g,.27,(-.12,.05,.28),c,sc=(1.25,.8,.85)); ball(g,.25,(.2,-.05,.55),c,sc=(1.1,.95,.95)); [cyl(g,.085,.17,(.2+s*.15,-.05,.79),c,r2=.01,rot=(0,s*.25,0)) for s in(-1,1)]; [ball(g,.036,(.2+s*.09,-.275,.58),'#1b1226',sc=(1,.5,1.2)) for s in(-1,1)]; ball(g,.075,(.2,-.265,.48),'#fff3df',sc=(1.3,.5,.8)); ball(g,.022,(.2,-.31,.51),'#e0607a')
        [box(g,(.05,.1,.02),(.2+x,-.17,.77),'#c9722a',bv=.008) for x in(-.05,0,.05)]; [cyl(g,.055,.2,(x+(b*.05 if i%2 else -b*.05),y,.09),c) for i,(x,y) in enumerate(((-.3,-.1),(-.3,.18),(.06,-.1),(.06,.18)))]; [ball(g,.05,(-.42-.03*i,.05,.33+.055*i),c if i<6 else '#fff3df') for i in range(8)]
    return f
anh('meo',meo(),1.12,.45); anh('meo2',meo(1.4),1.12,.45)
def chuot(g): c='#a7afc4'; ball(g,.24,(-.05,0,.28),c,sc=(1.35,.85,.9)); ball(g,.17,(.26,-.03,.34),c); [ball(g,.115,(.2+s*.13,.0-.02*s,.52),c,sc=(1,.4,1)) for s in(-1,1)]; [ball(g,.075,(.2+s*.13,-.045-.02*s,.52),'#ffb9c8',sc=(1,.3,1)) for s in(-1,1)]; ball(g,.032,(.34,-.17,.38),'#1b1226'); ball(g,.032,(.22,-.19,.38),'#1b1226'); ball(g,.035,(.42,-.1,.32),'#ff7a94'); [ball(g,.022,(-.38-.04*i,0,.24+.03*math.sin(i*.9)),'#ffb9c8') for i in range(9)]; [ball(g,.055,(x,-.12,.07),'#ffb9c8',sc=(1.3,1,.6)) for x in(-.2,.12)]
anh('chuot',chuot,1.05,.32)
def lua(g): ball(g,.25,(0,0,.3),'#ff7a1f',em=.5); cyl(g,.235,.5,(0,0,.56),'#ff7a1f',r2=.01,em=.5); cyl(g,.12,.3,(-.19,0,.42),'#ff7a1f',r2=.01,rot=(0,-.4,0),em=.5); cyl(g,.12,.3,(.19,0,.42),'#ff7a1f',r2=.01,rot=(0,.4,0),em=.5); ball(g,.15,(0,-.18,.26),'#ffd75e',em=1.2); cyl(g,.13,.26,(0,-.18,.4),'#ffd75e',r2=.01,em=1.2)
anh('lua',lua,1.0,.42)
print('HET',flush=True)
