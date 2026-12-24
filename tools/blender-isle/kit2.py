# Đợt 2: sân khấu, bảng vàng, trạm xe, sân chơi, khu chuồng, khung thành… Dùng lại hàm dựng hình và vật liệu của kit.py; xuất không kèm ảnh (game lấy ảnh từ kit.glb)
import os; os.chdir('/tmp/h/isle')
_s=open('/tmp/h/isle/kit.py').read(); exec(_s[:_s.index('random.random=random.random')])
def solid(n,c,rough=.7,metal=0,emi=None): MT[n]=mat(n,col=tuple((x/255)**2.2 for x in bytes.fromhex(c[1:])),rough=rough,metal=metal,emi=emi)
solid('tile','#b5492f',.75); solid('straw','#c9a052',1); solid('sand','#e3c68e',1); solid('moss','#5f8f35',1); solid('coral2','#ef6a4c',.42); solid('teal','#1f9aa0',.42); solid('sun','#f7b733',.45); solid('cream','#f6ead2',.7); solid('velvet','#7a1f3d',.95); solid('rope','#c8a877',1); solid('net','#ffffff',1); solid('iron','#2c2f36',.45,.5)
SM=('gold','bronze','wood','stone','plas','glow','dark','dome','tile','coral2','teal','sun','cream','iron','velvet')
finish_=finish
def fin(n):
    global PLZ; PLZ=-30 if n in('crest','creeper','hwin','swingseat','plank','bridge','hdoor') else -.02
    for k,b in B.items():
        if k in SM: bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5)
    finish_(n)
# finish() gốc chỉ làm mượt nhóm vật liệu cũ → thêm nhóm mới
_f=_s[_s.index('def finish(name):'):_s.index('random.random=random.random')].replace("if k in('gold','bronze','wood','stone','plas','glow','dark','dome') else None","if k in SM else None").replace("if k in('plas','stone','wood','bronze','gold','dome','glow'):","if k in SM or k in('straw','moss'):").replace("if k in('plas','stone'):","if k in('plas','stone','wood','coral2','teal','sun','cream','iron'):").replace("m.width=.045","m.width=.045 if k in('plas','stone') else .03")
exec(_f.replace("location=(0,0,-.02)","location=(0,0,PLZ)"))
PLZ=-.02
G=lambda p,q,t:p+(q-p)*t
def rail(k,p,q,r,n=8,sag=0): tube(k,[(G(p[0],q[0],t),G(p[1],q[1],t),G(p[2],q[2],t)-sag*4*t*(1-t)) for t in[i/6 for i in range(7)]],[r]*7,n)
def ring(k,R,r,z=0,n=40,m=8,a0=0,a1=2*pi): tube(k,[(R*math.cos(a0+(a1-a0)*i/n),R*math.sin(a0+(a1-a0)*i/n),z) for i in range(n+1)],[r]*(n+1),m)
# mái ngói âm dương: nóc dọc trục x
def tiles(w,d,h,z,cv=.18,k='tile'):
    L=math.hypot(d/2,h); nr=max(4,int(L/.34)); nc=int(w/.13)
    for s in(-1,1):
        for r in range(nr):
            t0,t1=r/nr,(r+1.12)/nr; vs=[]
            for t,up in((t0,.10),(t1,.03)):
                t=min(t,1.0)
                for c in range(nc+1):
                    x=-w/2+w*c/nc; y=s*d/2*(1-t); zz=z+h*(t-cv*math.sin(pi*t)); vs.append((x,y,zz+up+.055*abs(math.sin(c*pi/3))))
            for c in range(nc+1): vs.append((vs[c][0],vs[c][1],vs[c][2]-.11))
            m=nc+1; put(k,vs,[(c,c+1,c+1+m,c+m) for c in range(nc)]+[(c+2*m,c+1+2*m,c+1,c) for c in range(nc)],True)
    rail(k,(-w/2-.05,0,z+h+.1),(w/2+.05,0,z+h+.1),.12); 
    for s in(-1,1): rail('gold',(s*(w/2+.02),0,z+h+.1),(s*(w/2+.02),0,z+h+.4),.05)
    for sx in(-1,1):
        for s in(-1,1): tube('wood',[(sx*w/2,s*d/2*(1-t),z-.02+h*(t-cv*math.sin(pi*t))) for t in[i/6 for i in range(7)]],[.07]*7,6)
def gablew(k,w,d,h,z,cv=.18,t=.12):  # tường hồi
    for sx in(-1,1):
        p=[(sx*w/2,-d/2,z)]+[(sx*w/2,-d/2*(1-q),z+h*(q-cv*math.sin(pi*q))) for q in(.2,.4,.6,.8,1)]+[(sx*w/2,d/2*(1-q),z+h*(q-cv*math.sin(pi*q))) for q in(.8,.6,.4,.2)]+[(sx*w/2,d/2,z)]
        put(k,p,[tuple(range(len(p)))[::sx]])
def straw(w,d,h,z,seed=1):   # mái rơm: 5 lớp xếp chồng mỗi bên, mép tua rua
    P=lambda t,x,up=0:(lambda a,e:(x,-math.cos(a)*(d/2*e+up),z+(h+up)*max(0,math.sin(a))**.8*e))(pi*t,1-.12*(abs(2*x/w)**4))
    nx=int(w/.075); R=[(0,.17),(.09,.25),(.18,.34),(.27,.43),(.36,.5)]
    for s in(0,1):
        for r,(t0,t1) in enumerate(R):
            vs=[];jt=[random.uniform(-.018,.018) for _ in range(nx+1)]
            for q in range(5):
                for c in range(nx+1):
                    x=-w/2+w*c/nx; t=G(t0+jt[c],t1+.03,q/4); up=G(.17,.03,q/4)+(.022 if c%2 else 0)+.05*noise.noise(V((x*1.3+seed,r,s))); t=max(-.05,t); vs.append(P(t if s==0 else 1-t,x,up))
            m=nx+1
            for c in range(nx+1): x,y,zz=vs[c]; vs.append((x,y*.96,zz-.16))
            put('straw',vs,[(q*m+c,q*m+c+1,(q+1)*m+c+1,(q+1)*m+c) for q in range(4) for c in range(nx)]+[(c+5*m,c+1+5*m,c+1,c) for c in range(nx)],True)
    N=14; put('wood',[P(i/N,sx*w*.46,-.02) for sx in(-1,1) for i in range(N+1)],[(i,i+1,i+N+2,i+N+1) for i in range(N)],True)
    for sx in(-1,1): q=[P(i/N,sx*w*.455,-.02) for i in range(N+1)]; put('plas',q,[tuple(range(N+1))]); put('plas',q,[tuple(range(N+1))[::-1]])
    tube('straw',[(-w/2-.1,0,z+h+.12)]+[(-w/2+w*i/8,0,z+h+.17) for i in range(9)]+[(w/2+.1,0,z+h+.12)],[.1]+[.19]*9+[.1],10)
    for i in range(9): x=-w/2+.25+(w-.5)*i/8; tube('rope',[(x,.36*math.sin(a),z+h+.17+.21*math.cos(a)-.05*abs(math.sin(a))) for a in(-1.5,-.9,-.3,.3,.9,1.5)],[.028]*6,5)
def frame(k,x0,x1,z0,z1,y,t=.09,d=.06,mid=()): # khung gỗ ốp tường mặt trước
    for a in(x0,x1): box(k,a-t,y-d,z0,a+t,y+d,z1)
    for z in(z0,z1): box(k,x0-t,y-d,z-t,x1+t,y+d,z+t)
    for z in mid: box(k,x0,y-d,z-t*.7,x1,y+d,z+t*.7)
def rdoor(R,y,z=0): # cửa tròn
    with at(0,y,z+R,0,1,M.Rotation(pi/2,4,'X')):
        lathe('wood',[(R,0),(R,.1),(.001,.13)],36); ring('gold',R+.05,.09,.1,36); ring('stone',R+.26,.17,.03,30); 
        for i in range(-2,3): h=math.sqrt(max(.01,R*R-(i*R*.36)**2)); box('dark',i*R*.36-.012,-h,.115,i*R*.36+.012,h,.135)
        lathe('gold',[(.12,.12),(.1,.2),(.001,.21)],16)
def lantern(x,y,z,s=1):
    with at(x,y,z,0,s): lathe('bronze',[(.02,.42),(.16,.3),(.18,.26)],10); lathe('glow',[(.1,.26),(.15,.12),(.1,-.02)],10); lathe('bronze',[(.12,0),(.07,-.08),(.001,-.1)],10)
def vine(pts,r=.42,n=9,s=.75):
    for p in pts: blob(p,r*random.uniform(.8,1.2),n,s,random.choice([(.9,1.05,.85),(1.1,1.05,.75),(.78,.95,.8)]))
def drum(R,z=0,h=.12,k='dome'): lathe(k,[(R,z),(R,z+h),(.001,z+h+.02)],48,uvf=lambda p:(.5+p[0]/R*.5,.5+p[1]/R*.5)); ring('gold',R,.05,z+h,48,6)
FR=M.Rotation(pi/2,4,'X')
def flowers(l,s=1): 
    for x,y,z in l:
        for a in(0,1.05,2.1): card('flower',V((x,y,z)),V((math.cos(a),math.sin(a),0)),V((0,0,1)),.7*s,.7*s,lambda p:V((0,0,1)),lambda p:(1,1,1),0)

ONLY=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
def item(n):
    def w(f):
        if not ONLY or n in ONLY: random.seed(hash(n)%999 if 0 else sum(map(ord,n))); f(); fin(n)
    return w
@item('stage')
def _():  # tâm mặt sàn ở (0,0), sàn 16×9 cao 1,05; vỏ sân khấu là mai rùa đồng nhiều vòng
    box('stone',-8.4,-4.9,0,8.4,4.6,.35); box('stone',-8.15,-4.65,.35,8.15,4.5,.9); box('wood',-8,-4.5,.9,8,4.5,1.05); box('gold',-8.03,-4.56,.93,8.03,-4.5,1.03)
    for i in range(3): box('stone',-2.6,-5.7+.35*i,0,2.6,-4.6,.3*(i+1))
    for i in range(13): box('bronze',-7.6+i*1.27-.36,-4.68,.42,-7.6+i*1.27+.36,-4.64,.82)
    y=-1.2; dy=1.35
    for i in range(5):
        a,b=8.6-i*1.0,8.2-i*.95; y0=y+i*dy; N=30
        def arc(ax,az,yy): return [(ax*math.cos(pi*j/N),yy,.95+az*math.sin(pi*j/N)) for j in range(N+1)]
        P=arc(a,b,y0)+arc(a,b,y0+dy+.3)+arc(a+.42,b+.42,y0+dy+.3)+arc(a+.42,b+.42,y0); m=N+1
        put('dome' if 0 else ('cream' if i%2==0 else 'teal'),P[:2*m],[(j,j+1,j+1+m,j+m) for j in range(N)],True); put('bronze',P[2*m:],[(j,j+1,j+1+m,j+m) for j in range(N)],True)
        put('plas',P[3*m:]+P[:m],[(j,j+1,j+1+m,j+m) for j in range(N)],True); tube('gold',arc(a+.02,b+.02,y0-.03),[.09]*(N+1),6); tube('gold',arc(a+.42,b+.42,y0-.02),[.07]*(N+1),6)
        if i<4:
            for j in range(3,N-2,2): 
                p=arc(a-.03,b-.03,y0+dy*.55)[j]; lathe_at=p
                with at(*p): lathe('glow',[(.001,-.09),(.09,0),(.001,.09)],8)
    a,b=8.6-4*1.0,8.2-4*.95; N=30; pp=[(a*math.cos(pi*j/N),4.5+.55,.95+b*math.sin(pi*j/N)) for j in range(N+1)]; put('velvet',pp,[tuple(range(N+1))])
    for i in range(16): x=-a*.93+a*1.86*i/15; h=b*math.sqrt(max(.02,1-(x/a)**2)); rail('velvet',(x,4.9,1.0),(x,4.9,.95+h*.97),.17,7)
    with at(0,4.72,.95+b*.52,0,1,FR): drum(1.35,0,.14)
    with at(0,-1.35,9.45,0,1,FR): drum(1.25,0,.2); ring('gold',1.42,.09,.1)
    for s in(-1,1):
        for q in range(2):
            with at(s*(9.6),-2.6+q*2.4,0): lathe('stone',[(.62,0),(.62,.35),(.5,.45)],16); lathe('bronze',[(.42,.45),(.4,1.7),(.55,1.95),(.55,2.15),(.001,2.15)],16)
        with at(s*9.6,-2.6,2.95,0,1,FR@M.Rotation(-s*.25,4,'Y')): lathe('bronze',[(.95,-.9),(1.0,-.2),(1.02,0)],28); lathe('dark',[(.95,-.05),(.3,-.35),(.001,-.36)],28); ring('gold',1.0,.07,0,32); lathe('gold',[(.32,-.3),(.2,-.12),(.001,-.08)],16)
        with at(s*9.6,-.2,2.7,0,1,FR@M.Rotation(-s*.25,4,'Y')): lathe('bronze',[(.62,-.6),(.66,0)],24); lathe('dark',[(.62,-.04),(.001,-.25)],24); ring('gold',.65,.055,0,28)
    vine([(8.95*math.cos(t),-.6+random.uniform(0,3),.95+8.55*math.sin(t)+.1) for t in[x*pi/26 for x in range(1,26)]],.62,14,1.0); vine([(s*(8.9+random.random()*.4),random.uniform(-1,3.5),random.uniform(.4,3)) for s in(-1,1) for _ in range(9)],.7,14,1.0)
@item('pew')
def _():
    for s in(-1,1): put('stone',[(s*1.6-.16,-.4,0),(s*1.6+.16,-.4,0),(s*1.6+.16,.4,0),(s*1.6-.16,.4,0),(s*1.6-.12,-.34,.45),(s*1.6+.12,-.34,.45),(s*1.6+.12,.34,.45),(s*1.6-.12,.34,.45)],[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    for y in(-.28,-.02,.24): box('wood',-2,y-.115,.46,2,y+.115,.56)
    for s in(-1.5,0,1.5): tube('bronze',[(s,.36,.4),(s,.44,.75),(s,.56,1.2)],[.045]*3,6)
    for z,y in((.82,.44),(1.06,.51)): box('wood',-2,y-.03,z-.1,2,y+.03,z+.1)
@item('board')
def _():  # mặt bảng 6.1×3.55 tâm cao 3, mặt trước ở y=-0.16
    box('stone',-4.1,-.8,0,4.1,.8,.32); box('stone',-3.8,-.6,.32,3.8,.6,.55); box('wood',-3.35,-.1,.9,3.35,.22,4.95)
    for s in(-1,1): lathe_p=[(.3,.55),(.3,.8),(.22,.9),(.2,4.8),(.3,4.95),(.3,5.15)]; X.append(X[-1]@M.Translation((s*3.55,0,0))); lathe('wood',lathe_p,16); lathe('gold',[(.33,.55),(.33,.7),(.25,.76)],16); lathe('gold',[(.24,4.7),(.34,4.86),(.34,5.0)],16); X.pop()
    frame('gold',-3.12,3.12,1.16,4.84,-.2,.07,.07); frame('bronze',-3.3,3.3,1.0,5.0,-.08,.12,.12)
    with at(0,.05,0): tiles(8.6,2.2,1.15,5.05)
    with at(0,-.75,6.45,0,1,M.Rotation(pi/2-.35,4,'X')): drum(.92,0,.16); ring('gold',1.05,.1,.08)
    for i in range(12):
        with at(0,-.72,6.45,0,1,M.Rotation(pi/2-.35,4,'X')@M.Rotation(i*pi/6,4,'Z')): put('gold',[(1.08,-.13,.05),(1.08,.13,.05),(1.5,0,.08),(1.1,0,.16)],[(0,2,3),(2,1,3),(0,1,2)])
    for s in(-1,1): lantern(s*3.9,-.75,4.45,1.3); rail('iron',(s*3.9,-.75,5.0),(s*3.9,-.75,5.2),.03,5)
    vine([(s*(3.4+random.random()*.9),random.uniform(-.7,.5),random.uniform(.5,1.1)) for s in(-1,1) for _ in range(6)],.42); flowers([(s*(3.2+i*.35),-.85,.3) for s in(-1,1) for i in range(4)])
@item('garage')
def _():  # phòng 15×9, nền cao 0.3, trần 4.6
    box('stone',-8.1,-6.1,0,8.1,5.0,.3); box('gold',-7.6,-4.62,.3,7.6,-4.5,.34)
    box('plas',-7.6,4.3,.3,7.6,4.75,4.8)
    for i in range(6):
        with at(-6.25+i*2.5,4.3,.9): archframe('bronze',1.7,3.1,.12,.12); arch('wood',1.7,3.1,.05)
    for x in(-7.45,-3.1,3.1,7.45):
        for y in((-4.5,4.4) if abs(x)<5 else(-4.5,0,4.4)):
            if abs(x)<5 and y>0: continue
            with at(x,y,.3): lathe('stone',[(.34,0),(.34,.3),(.26,.38)],14); lathe('wood',[(.17,.38),(.15,4.0),(.27,4.25)],14); lathe('gold',[(.2,3.75),(.29,4.0),(.29,4.1)],14)
    N=20; R=lambda t,o=0:(-6.6*math.cos(t)*(1+o/6.6),4.62+o+1.95*math.sin(t)**.9)
    vs=[];uv=[]
    for i in range(N+1):
        t=pi*i/N; y,z=R(t)
        for x in(-8.5,8.5): vs.append((x,y,z)); uv.append((x/2.4,i/N*14/2.4))
    F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(N)]; put('wood',[(x,y,z-.2) for x,y,z in vs],[f[::-1] for f in F],True); put('solar',vs,F,True,uv)
    for x in(-8.5,-5.1,-1.7,1.7,5.1,8.5): tube('bronze',[(x,*R(pi*i/N,.03)) for i in range(N+1)],[.17]*(N+1),7)
    for s in(-1,1): rail('gold',(-8.6,s*6.6,4.66),(8.6,s*6.6,4.66),.13); 
    for sx in(-1,1):
        q=[(sx*8.3,*R(pi*i/N,-.1)) for i in range(N+1)]; put('cream',q,[tuple(range(N+1))[::sx]]); 
        with at(sx*8.34,0,5.35,sx*pi/2): 
            with at(0,0,0,0,1,FR): drum(.75,0,.1)
    for i in range(4): 
        with at(-4.8+i*3.2,0,4.35): lathe('bronze',[(.02,.3),(.5,.1),(.55,0)],20); lathe('glow',[(.45,.02),(.001,-.02)],20)
    vine([(x+random.uniform(-.2,.2),s*6.55,4.78) for s in(-1,1) for x in[-8.2+i*.75 for i in range(23)]],.42,9,.8)
    for s in(-1,1):
        with at(s*8.3,-5.6,0): lathe('stone',[(.5,0),(.62,.7),(.7,.85),(.6,.88),(.001,.8)],16); blob((0,0,1.35),.75,26,.95,(.9,1.05,.85))
@item('slide')
def _():  # tháp cầu trượt: sàn cao 3; thang ở sau (+y), máng trượt ra trước (-y) từ (0,-1,2.95) tới (0,-5.1,.1)
    for a in range(4): 
        x,y=1.0*(1 if a%2 else -1),1.0*(1 if a>1 else -1); tube('wood',[(x*1.1,y*1.1,0),(x,y,2.9),(x*.96,y*.96,4.9)],[.17,.15,.12],10); lathe_p=0
    lathe('wood',[(1.55,2.78),(1.6,2.84),(1.6,2.96),(.001,3.0)],28); ring('gold',1.6,.05,2.9,28)
    lathe('dome',[(1.75,4.75),(1.7,5.0),(1.35,5.55),(.75,5.95),(.001,6.1)],32,uvf=lambda p:(.5+p[0]/3.6,.5+p[1]/3.6)); ring('gold',1.74,.07,4.76,32); lathe('gold',[(.16,6.05),(.24,6.25),(.06,6.5),(.001,6.9)],12)
    for a0,a1 in((-pi/2+.55,pi/2-.45),(pi/2+.45,3*pi/2-.55)):
        for z in(3.35,3.8): tube('coral2',[(1.45*math.cos(a0+(a1-a0)*i/12),1.45*math.sin(a0+(a1-a0)*i/12),z) for i in range(13)],[.05]*13,7)
        for i in range(5): a=a0+(a1-a0)*(i+.5)/5; rail('sun',(1.45*math.cos(a),1.45*math.sin(a),2.95),(1.45*math.cos(a),1.45*math.sin(a),3.8),.035,6)
    P=[(-.7,3.02),(-1.1,2.93),(-1.6,2.62),(-2.6,1.88),(-3.6,1.14),(-4.4,.58),(-4.9,.33),(-5.5,.27)]; n=10; vs=[];o=[]
    for i,(y,z) in enumerate(P):
        for j in range(n+1): t=pi*j/n; vs.append((-.68*math.cos(t),y,z+.42-.42*math.sin(t))); o.append((-.76*math.cos(t),y,z+.42-.5*math.sin(t)))
    m=n+1; fs=[(i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j) for i in range(len(P)-1) for j in range(n)]; put('sun',vs,fs,True); put('coral2',o,[f[::-1] for f in fs],True)
    for s in(-1,1): tube('coral2',[(s*.72,y,z+.44) for y,z in P],[.07]*len(P),8)
    for y,z in(P[3],P[5]): 
        for s in(-1,1): rail('wood',(s*.55,y,0),(s*.5,y,z),.07,7)
    for s in(-1,1): rail('wood',(s*.55,2.35,0),(s*.5,1.45,3.1),.075,8); tube('coral2',[(s*.55,2.45,.9),(s*.52,1.75,3.6),(s*.5,1.45,3.8)],[.045]*3,7)
    for i in range(8): t=(i+.7)/8.4; rail('teal',(-.52,G(2.35,1.45,t),3.1*t),(.52,G(2.35,1.45,t),3.1*t),.055,7)
    vine([(1.3*math.cos(a),1.3*math.sin(a),.3) for a in(.6,1.0,2.2,2.6,3.6)],.45); lantern(0,0,4.3,1)
@item('swing')
def _():  # khung xích đu: xà ở z=3.8, dài 5.2
    for s in(-1,1):
        for q in(-1,1): tube('wood',[(s*2.75,q*1.25,0),(s*2.55,q*.5,2.2),(s*2.4,0,3.95)],[.16,.14,.12],10)
        ring_=0; rail('gold',(s*2.62,-.78,1.5),(s*2.62,.78,1.5),.055,7)
        with at(s*2.4,0,3.95,s*pi/2): 
            with at(0,0,0,0,1,FR): drum(.42,.1,.1)
    tube('bronze',[(-2.5,0,3.8),(-1.2,0,3.88),(0,0,3.9),(1.2,0,3.88),(2.5,0,3.8)],[.13]*5,10); vine([(-2.3+i*.42,0,4.02) for i in range(12)],.3,8,.65)
    for s in(-1,1):
        for d in(-.35,.35): 
            with at(s*1.1+d,0,3.8,0,1,M.Rotation(pi/2,4,'Y')): ring('gold',.17,.035,0,14,6)
@item('swingseat')
def _():  # gốc ở xà, ghế ở z=-2.8
    for s in(-1,1): rail('rope',(s*.35,0,-.05),(s*.4,0,-2.75),.03,6)
    vs=[]; 
    for i in range(9): x=-.5+i/8; z=-2.82+.22*(2*x)**4*.5; vs+=[(x,-.24,z),(x,.24,z),(x,.24,z-.07),(x,-.24,z-.07)]
    put('coral2',vs,[(i*4+a,i*4+(a+1)%4,i*4+4+(a+1)%4,i*4+4+a) for i in range(8) for a in range(4)]+[(3,2,1,0),(32,33,34,35)],True); 
    for s in(-1,1): vine([(s*.36,0,-1.0)],.12,5,.35)
@item('plank')
def _():  # ván bập bênh, gốc ở trục quay
    vs=[]; n=16
    for i in range(n+1): x=-2.6+5.2*i/n; z=.10*(x/2.6)**2-.02; w=.27+.05*(abs(x)/2.6)**3; vs+=[(x,-w,z+.05),(x,w,z+.05),(x,w,z-.05),(x,-w,z-.05)]
    put('teal',vs,[(i*4+a,i*4+(a+1)%4,i*4+4+(a+1)%4,i*4+4+a) for i in range(n) for a in range(4)]+[(3,2,1,0),(n*4,n*4+1,n*4+2,n*4+3)],True)
    for s in(-1,1): tube('sun',[(s*1.7,-.22,.05),(s*1.7,-.22,.42),(s*1.7,0,.55),(s*1.7,.22,.42),(s*1.7,.22,.05)],[.04]*5,7); lathe_=0
    for s in(-1,1): 
        with at(s*2.1,0,.12): lathe('coral2',[(.3,0),(.3,.05),(.2,.09),(.001,.09)],20)
    with at(0,0,0,0,1,FR): lathe('gold',[(.13,-.36),(.13,.36),(.001,.36)],14)
@item('seebase')
def _(): 
    for s in(-1,1): put('stone',[(-.45,s*.34-.08,0),(.45,s*.34-.08,0),(.45,s*.34+.08,0),(-.45,s*.34+.08,0),(-.14,s*.34-.07,.72),(.14,s*.34-.07,.72),(.14,s*.34+.07,.72),(-.14,s*.34+.07,.72)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
@item('sandbox')
def _():
    N=14
    for i in range(N):
        a=2*pi*i/N; r=2.55+.1*math.sin(i*5); x,y=r*math.cos(a),r*math.sin(a)
        with at(x,y,0): lathe('wood',[(.3,0),(.32,.36+.1*(i%3)),(.26,.42+.1*(i%3)),(.001,.43+.1*(i%3))],12)
    lathe('sand',[(2.5,.2),(1.7,.26),(.9,.3),(.001,.34)],36)
    with at(-.8,.7,.3): 
        lathe('sand',[(.62,0),(.55,.5),(.001,.5)],20); 
        for i in range(4): 
            with at(.46*math.cos(i*pi/2+.8),.46*math.sin(i*pi/2+.8),.3): lathe('sand',[(.2,0),(.18,.5),(.001,.52)],12)
        with at(0,0,.5): lathe('sand',[(.3,0),(.26,.4),(.001,.75)],16); rail('iron',(0,0,.6),(0,0,1.15),.015,4); put('coral2',[(0,0,1.15),(.34,0,1.05),(0,0,.92)],[(0,1,2),(2,1,0)])
    with at(1.0,-.7,.3): lathe('teal',[(.2,0),(.28,.36),(.25,.36),(.18,.05),(.001,.05)],18); tube('sun',[(-.27,0,.34),(-.18,0,.6),(.18,0,.6),(.27,0,.34)],[.02]*4,6)
@item('bench')
def _():
    for s in(-1,1): put('stone',[(s*.82-.17,-.3,0),(s*.82+.17,-.3,0),(s*.82+.17,.3,0),(s*.82-.17,.3,0),(s*.82-.12,-.24,.5),(s*.82+.12,-.24,.5),(s*.82+.12,.24,.5),(s*.82-.12,.24,.5)],[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    vs=[];n=10
    for i in range(n+1): x=-1.25+2.5*i/n; e=.40-.05*(abs(x)/1.25)**4; z=.58+.03*(x/1.25)**2; vs+=[(x,-e,z+.08),(x,e,z+.08),(x,e,z-.08),(x,-e,z-.08)]
    put('stone',vs,[(i*4+a,i*4+(a+1)%4,i*4+4+(a+1)%4,i*4+4+a) for i in range(n) for a in range(4)]+[(3,2,1,0),(n*4,n*4+1,n*4+2,n*4+3)]); 
    box('bronze',-.5,-.405,.55,.5,-.39,.63)
@item('fence')
def _():  # một nhịp 1,5 m theo trục x, cột ở x=0
    lathe('wood',[(.13,0),(.115,1.15),(.13,1.2),(.09,1.33),(.001,1.36)],10); lathe('gold',[(.135,1.02),(.145,1.07),(.13,1.12)],10)
    for z in(.45,.9): tube('wood',[(0,.0,z),(.75,.02,z-.03),(1.5,0,z)],[.065,.055,.065],8)
@item('coop')
def _():
    for x in(-1.35,1.35):
        for y in(-.95,.95): tube('wood',[(x*1.06,y*1.06,0),(x,y,.8)],[.14,.12],8)
    box('wood',-1.8,-1.4,.72,1.8,1.4,.86); box('plas',-1.55,-1.15,.86,1.55,1.15,2.5); 
    for s in(-1,1):
        with at(0,0,0,0 if s<0 else pi): frame('wood',-1.5,1.5,.95,2.45,-1.17,.09,.05,(1.75,)); 
    for sx in(-1,1):
        with at(sx*1.57,0,0,sx*pi/2): frame('wood',-1.1,1.1,.95,2.45,0,.09,.05)
    gablew('plas',3.1,2.4,1.25,2.45); tiles(4.0,3.3,1.45,2.35)
    with at(.7,-1.17,.87): arch('dark',.75,1.05,.03); archframe('gold',.75,1.05,.08,.1)
    with at(-.7,-1.2,1.75,0,1,FR): lathe('glow',[(.33,0),(.33,.03),(.001,.04)],24); ring('gold',.36,.07,.03,24); box('gold',-.02,-.33,.03,.02,.33,.07); box('gold',-.33,-.02,.03,.33,.02,.07)
    for i in range(7): t=i/6; box('wood',.35,-1.3-1.5*t-.05,.80-.72*t-.02,1.05,-1.3-1.5*t+.05,.84-.72*t+.03)
    for x in(.38,1.02): rail('wood',(x,-1.25,.78),(x,-2.85,.04),.05,6)
    box('wood',1.55,-.75,1.1,2.2,.75,1.6); put('tile',[(1.5,-.85,1.95),(2.35,-.85,1.6),(2.35,.85,1.6),(1.5,.85,1.95),(1.5,-.85,1.88),(2.35,-.85,1.53),(2.35,.85,1.53),(1.5,.85,1.88)],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)])
    with at(0,-.0,3.9): lathe('gold',[(.05,0),(.05,.5),(.001,.55)],8); put('gold',[(-.3,0,.75),(.05,0,.55),(.35,0,.7),(.28,0,.95),(.12,0,.85),(-.1,0,.8),(-.28,0,1.05)],[(0,1,2,3,4,5,6),(6,5,4,3,2,1,0)])
    vine([(-1.6,-1.2,.95),(-1.7,-1.2,1.3),(-1.55,-1.25,1.7),(1.6,1.2,1)],.35); flowers([(-1.2+i*.3,-1.35,.86) for i in range(4)],.8)
@item('barn')
def _():
    box('stone',-2.75,-2.0,0,2.75,2.0,.35); box('plas',-2.4,-1.65,.35,2.4,1.65,2.7)
    for s in(-1,1):
        with at(0,0,0,0 if s<0 else pi): frame('wood',-2.35,2.35,.45,2.65,-1.67,.12,.07)
    for sx in(-1,1):
        with at(sx*2.42,0,0,sx*pi/2): frame('wood',-1.6,1.6,.45,2.65,0,.12,.07); 
        with at(sx*2.44,0,1.0,sx*pi/2): window(.9,1.35)
    # mái gãy, nóc theo trục y (cửa ở hồi trước)
    pr=[(-2.85,2.45),(-2.35,3.75),(-1.35,4.6),(0,5.05),(1.35,4.6),(2.35,3.75),(2.85,2.45)]
    for y,sg in((-1.66,1),(1.66,-1)): put('plas',[(a*.86,y,max(2.6,b-.12)) for a,b in pr],[tuple(range(7))[::sg]])
    nc=int(4.4/.13)
    for q in range(6):
        (a0,b0),(a1,b1)=pr[q],pr[q+1]
        if q>=3: (a0,b0),(a1,b1)=(a1,b1),(a0,b0)
        for r in range(4):
            vs=[]
            for t,up in((r/4,.12),(min(1,(r+1.1)/4),.04)):
                for c in range(nc+1): y=-2.2+4.4*c/nc; vs.append((G(a0,a1,t),y,G(b0,b1,t)+up+.05*abs(math.sin(c*pi/3))))
            for c in range(nc+1): vs.append((vs[c][0],vs[c][1],vs[c][2]-.12))
            m=nc+1; put('tile',vs,[(c,c+1,c+1+m,c+m) for c in range(nc)]+[(c+2*m,c+1+2*m,c+1,c) for c in range(nc)],True)
    for y in(-2.22,2.22): tube('gold',[(a,y,b+.1) for a,b in pr],[.09]*7,7)
    rail('tile',(0,-2.3,5.2),(0,2.3,5.2),.13)
    with at(0,-1.68,.35): 
        archframe('stone',2.0,2.35,.2,.16); arch('wood',2.0,2.35,.08)
        for s in(-1,1): 
            for z0,z1 in((.15,1.0),(1.0,.15)): rail('cream',(s*.1,-.11,z0),(s*.9,-.11,z1),.05,6)
        box('gold',-.03,-.13,0,.03,-.08,2.2)
    with at(0,-1.7,3.55,0,1,FR): drum(.55,0,.1)
    with at(3.35,1.0): lathe('stone',[(.85,0),(.85,.4),(.75,.45)],20); lathe('bronze',[(.7,.45),(.7,3.4),(.8,3.45),(.8,3.6)],24); lathe('dome',[(.82,3.6),(.75,3.95),(.4,4.3),(.001,4.4)],24,uvf=lambda p:(.5+p[0]/1.7,.5+p[1]/1.7)); [lathe('gold',[(.72,z),(.76,z+.05),(.72,z+.12)],24) for z in(1.2,2.2,3.1)]
    with at(-2.0,-2.5,0): lathe('straw',[(.5,0),(.55,.1),(.55,.6),(.5,.7),(.001,.7)],16)
    vine([(-2.5,-1.8,.5),(-2.6,-1.7,1.0),(-2.5,-1.7,1.5),(2.5,-1.8,.5),(2.6,1.5,.6)],.42)
@item('sty')
def _():
    for x0,x1,y0,y1 in((-1.9,1.9,.85,1.25),(-1.95,-1.6,-1.1,1.1),(1.6,1.95,-1.1,1.1)): box('stone',x0,y0,0,x1,y1,1.15)
    for x in(-1.75,1.75):
        for y in(-1.1,1.05): tube('wood',[(x,y,0),(x,y,1.75)],[.14,.12],9)
    for y in(-1.1,1.05): rail('wood',(-2,y,1.72),(2,y,1.72),.11)
    straw(4.7,3.3,1.35,1.6,3); box('wood',-1.3,-.2,0,.5,.5,.12); lathe_=0
    with at(.9,.35,0): lathe('straw',[(.55,0),(.5,.22),(.001,.3)],14)
    with at(-1.35,-1.4,0): lathe('bronze',[(.35,0),(.42,.4),(.38,.4),(.3,.1),(.001,.1)],18)
    vine([(-2.0,-1.0,1.2),(-2.05,.2,1.2),(2.05,.8,1.1),(1.9,1.3,.5)],.34)
@item('fold')
def _():
    for x in(-1.85,1.85):
        for y in(-1.25,1.25): lathe_=0; tube('wood',[(x*1.04,y*1.04,0),(x,y,2.15)],[.15,.13],10); tube('wood',[(x,y,1.5),(x*.72,y*.72,2.1)],[.07,.07],7)
    for y in(-1.25,1.25): rail('wood',(-2.1,y,2.12),(2.1,y,2.12),.11)
    box('plas',-1.9,1.18,0,1.9,1.4,1.3); box('wood',-1.95,1.12,1.25,1.95,1.45,1.38); straw(5.0,3.7,1.7,2.0,7)
    for x,y,z in((-1.05,.65,0),(-.2,.7,0),(-.65,.68,.55),(1.1,.6,0)):
        with at(x,y,z,random.uniform(-.2,.2)): box('straw',-.42,-.28,0,.42,.28,.52,.03); [tube('rope',[(a,-.29,0),(a,-.29,.53),(a,.29,.53),(a,.29,0)],[.018]*4,4) for a in(-.2,.2)]
    lantern(0,-1.25,1.85,.9); vine([(1.95,1.4,.4),(2.0,1.3,.9),(-1.95,1.45,.4)],.35)
@item('burrow')
def _():  # hang thỏ: gò cỏ có cửa tròn
    N=36;K=12; vs=[]
    for j in range(K+1):
        t=j/K*pi/2
        for i in range(N): a=2*pi*i/N; r=math.cos(t); n=1+.10*noise.noise(V((math.cos(a)*1.5,math.sin(a)*1.5,t*2))); y=1.75*r*math.sin(a)*n; vs.append((2.25*r*math.cos(a)*n,max(-1.15,y),1.95*math.sin(t)**.9*n))
    put('moss',vs,[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(K) for i in range(N)],True)
    for _ in range(330):
        t=random.random()**.7*pi/2*.96; a=random.random()*2*pi; n=V((math.cos(t)*math.cos(a)/2.25,math.cos(t)*math.sin(a)/1.75,math.sin(t)/1.95)).normalized(); p=V((2.25*math.cos(t)*math.cos(a),1.75*math.cos(t)*math.sin(a),1.95*math.sin(t)**.9))
        if p.y<-1.05 and p.z<1.45: continue
        g=random.uniform(.8,1.15); card('grass',p-n*.05,V((random.uniform(-1,1),random.uniform(-1,1),.1)),n+V((0,0,.6)),.75,.5,lambda q,n=n:n+V((0,0,.5)),lambda q,g=g:(.8*g,1.05*g,.62*g),0)
    rdoor(.62,-1.2,.05)
    for s in(-1,1):
        with at(s*1.35,-1.12,.95,0,1,FR): lathe('glow',[(.24,0),(.24,.06),(.001,.07)],20); ring('wood',.27,.07,.06,20); box('wood',-.02,-.24,.06,.02,.24,.1); box('wood',-.24,-.02,.06,.24,.02,.1)
    with at(.9,.5,1.6): lathe('stone',[(.22,0),(.2,.6),(.27,.65),(.27,.78),(.001,.78)],10)
    for i in range(3): box('stone',-.55-.1*i,-1.75-.4*i,0,.55+.1*i,-1.4-.4*i,.07)
    flowers([(1.9*math.cos(a)*random.uniform(.6,1),1.4*math.sin(a),1.5*random.uniform(.3,.9)) for a in(.3,.9,1.6,2.3,2.8)]+[(-1.6,-1.4,0),(1.6,-1.45,0),(1.95,-1.2,0)])
@item('trough')
def _():
    N=10; vs=[]
    for s in(-1,1): vs+=[(s*1.0,-.36*math.cos(pi*i/N),.5-.36*math.sin(pi*i/N)) for i in range(N+1)]
    m=N+1; put('wood',vs,[(i,i+1,i+1+m,i+m) for i in range(N)],True); put('wood',[(a*.97,b*.85,c+.03) for a,b,c in vs],[(i+m,i+1+m,i+1,i) for i in range(N)],True)
    for k in(0,m): put('wood',vs[k:k+m],[tuple(range(m)),tuple(range(m))[::-1]])
    for s in(-.8,.8): box('stone',s-.13,-.36,0,s+.13,.36,.2)
    lathe_=0; X.append(X[-1]@M.Diagonal((1,.33,1,1))); lathe('straw',[(.9,.42),(.6,.52),(.001,.58)],20); X.pop()
@item('sign')
def _():  # biển tên: mặt biển 2,8×0,7 tâm cao 1,75, mặt trước y=-0.06
    for s in(-1,1): lathe_=0; tube('wood',[(s*1.5,0,0),(s*1.5,0,2.2)],[.1,.085],9); lathe_p=0
    for s in(-1,1): 
        with at(s*1.5,0,2.2): lathe('gold',[(.11,0),(.13,.08),(.001,.2)],10)
    box('wood',-1.5,-.045,1.36,1.5,.06,2.14); frame('gold',-1.43,1.43,1.38,2.12,-.05,.035,.035); vine([(-1.5,0,.2),(1.5,0,.15)],.3)
@item('goal')
def _():  # khung thành rộng 3,6 cao 1,6, mở về phía -y
    for s in(-1,1): tube('cream',[(s*1.8,0,0),(s*1.8,0,1.45),(s*1.72,0,1.6),(s*1.5,0,1.64)],[.075]*4,9); tube('cream',[(s*1.8,0,1.5),(s*1.8,.55,1.45),(s*1.8,1.0,0)],[.04]*3,6)
    rail('cream',(-1.55,0,1.64),(1.55,0,1.64),.075); rail('cream',(-1.8,1.0,.04),(1.8,1.0,.04),.04)
    for i in range(19): x=-1.8+3.6*i/18; tube('net',[(x,0,1.6),(x,.55,1.4),(x,1.0,.04)],[.009]*3,3)
    for q in range(8): t=q/7; y,z=(t*1.1,1.6-.36*t) if t<.5 else (G(.55,1.0,(t-.5)*2),G(1.4,.04,(t-.5)*2)); rail('net',(-1.8,y,z),(1.8,y,z),.009,3)
@item('hedge')
def _(): # bồn cây thấp dài 4 m theo x
    box('stone',-2,-.24,0,2,.24,.3); vine([(-1.8+i*.45,0,.48) for i in range(9)],.36,12,.7); flowers([(-1.5+i*.75,random.uniform(-.15,.15),.62) for i in range(5)],.8)
@item('pond')
def _(): # bờ đá ao, bán kính trong 5
    for i in range(34):
        a=2*pi*i/34+random.uniform(-.04,.04); r=5.35+random.uniform(-.12,.12)
        with at(r*math.cos(a),r*math.sin(a),0,a+random.uniform(-.3,.3)):
            s=random.uniform(.75,1.1); vs=[]; q=8
            for j,(f,h) in enumerate(((1,0),(1.05,.1),(.86,.24),(.4,.3))): vs+=[(.42*s*f*math.cos(2*pi*k/q)*(1+.15*math.sin(k*3+i)),.55*s*f*math.sin(2*pi*k/q),h*s) for k in range(q)]
            put('stone',vs,[(j*q+k,j*q+(k+1)%q,(j+1)*q+(k+1)%q,(j+1)*q+k) for j in range(3) for k in range(q)]+[tuple(range(3*q,4*q))])
    for a in(.9,1.1,2.7,4.4,4.6):
        for _ in range(5): p=V((5.0*math.cos(a)+random.uniform(-.4,.4),5.0*math.sin(a)+random.uniform(-.4,.4),0)); card('grass',p,V((random.uniform(-1,1),random.uniform(-1,1),0)),V((0,0,1)),.9,1.5,lambda q:V((0,0,1)),lambda q:(.75,1,.6),0)
    flowers([(5.9*math.cos(a),5.9*math.sin(a),0) for a in(.5,1.6,2.4,3.6,5.6)])
@item('lily')
def _():
    N=18; put('moss',[(0,0,.02)]+[(.62*math.cos(.25+(2*pi-.5)*i/N),.62*math.sin(.25+(2*pi-.5)*i/N),.03+.03*math.sin(i)) for i in range(N+1)],[(0,i+1,i+2) for i in range(N)],True)
    for r,h,n,k in((.2,.12,8,'cream'),(.13,.2,6,'coral2')):
        for i in range(n):
            a=2*pi*i/n+h; c,s=math.cos(a),math.sin(a); put(k,[(.03*c,.03*s,.05),(r*.7*c-.07*s,r*.7*s+.07*c,.07+h*.4),(r*1.25*c,r*1.25*s,.05+h),(r*.7*c+.07*s,r*.7*s-.07*c,.07+h*.4)],[(0,1,2,3),(3,2,1,0)],True)
solid('paint','#ffffff',.6)
SM=SM+('paint',)
@item('bridge')
def _():  # một nhịp cầu dài 4 m theo trục y, rộng 6, mặt cầu z=0.3
    box('stone',-3.2,-2,-.12,3.2,2,.22); box('stone',-2.7,-2,.22,2.7,2,.31)
    for i in range(4): box('wood',-1.6,-2+i,.30,1.6,-1.03+i,.335)
    for s in(-1,1):
        x=s*3.0; box('stone',x-.2,-2,.2,x+.2,2,.36); box('stone',x-.17,-2,1.08,x+.17,2,1.24)
        for i in range(7): 
            with at(x,-1.55+i*.5,.36): lathe('stone',[(.09,0),(.07,.08),(.13,.28),(.06,.52),(.09,.72)],10)
        box('stone',x-.26,-2.0,.1,x+.26,-1.6,1.36); 
        with at(x,-1.8,1.36): lathe('bronze',[(.24,0),(.26,.05),(.12,.12),(.17,.28),(.001,.42)],14)
        P=[(x+s*.05,1.9*math.cos(pi*i/12),-.35-1.6+1.55*math.sin(pi*i/12)) for i in range(13)]
        vs=P+[(a,b,-.05) for a,b,c in P]; put('stone',vs,[(i,i+1,i+14,i+13) if s>0 else (i+13,i+14,i+1,i) for i in range(12)]); 
    for x in(-2.4,2.4): 
        with at(x,2,-2.6): lathe('stone',[(.75,0),(.6,2.4),(.75,2.6)],14)
    vine([(-3.2,-1.2,.1),(3.25,.9,.0),(3.2,1.3,.35)],.3,8,.6)
@item('crest')
def _():  # trống đồng mặt trời bán kính 1.3, mặt trước y=-0.2
    with at(0,0,0,0,1,FR):
        drum(1.3,0,.2); ring('gold',1.46,.1,.1); 
        for i in range(12):
            with at(0,0,0,0,1,M.Rotation(i*pi/6,4,'Z')): put('gold',[(1.5,-.16,.05),(1.5,.16,.05),(1.98,0,.08),(1.52,0,.2)],[(0,2,3),(2,1,3),(0,1,2)])
@item('creeper')
def _():  # dây leo rủ dài 4 m theo x, bám mép mái
    for i in range(11): x=-1.9+i*.38; vine([(x,random.uniform(-.1,.1),0)],.34,9,.75)
    for x,L in((-1.6,1.1),(-.9,.6),(-.2,1.5),(.6,.8),(1.3,1.3),(1.8,.5)):
        for k in range(int(L/.28)): blob((x+random.uniform(-.08,.08),-.12,-.28*(k+1)),.2-.02*k,6,.5,random.choice([(.9,1.05,.85),(1.1,1.05,.75)]))
    flowers([(-1.3,-.3,-.1),(.3,-.35,-.15),(1.5,-.3,-.05)],.7)
@item('hdoor')
def _():  # cửa nhà: chân ở z=0, tường ở y=0
    archframe('stone',1.5,2.45,.24,.22); arch('wood',1.5,2.45,.08); archframe('gold',1.3,2.25,.06,.13)
    box('gold',-.02,-.14,0,.02,-.08,2.2); 
    for s in(-1,1): 
        with at(s*.16,-.12,1.1,0,1,FR): lathe('gold',[(.05,0),(.07,.05),(.001,.09)],10)
    for i in range(3): box('stone',-1.5+.16*i,-1.5+.38*i,-.5,1.5-.16*i,0,-.5+.165*(i+1))
    for s in(-1,1): 
        with at(s*1.35,-1.2,-.1): lathe('stone',[(.17,-.4),(.17,.1),(.12,.16)],12); lathe('wood',[(.09,.16),(.08,2.75),(.15,2.95)],12)
        lantern(s*1.35,-1.38,2.2,.8); rail('iron',(s*1.35,-1.2,2.6),(s*1.35,-1.42,2.56),.02,5)
    vs=[];N=14
    for y in(-1.55,.1):
        for i in range(N+1): t=pi*i/N; vs.append((-1.75*math.cos(t),y,2.85+.75*math.sin(t)))
    m=N+1; put('dome',vs,[(i,i+1,i+1+m,i+m) for i in range(N)],True); put('wood',[(a*.96,b,c-.08) for a,b,c in vs],[(i+m,i+1+m,i+1,i) for i in range(N)],True); tube('gold',vs[:m],[.07]*m,7)
    with at(0,-1.5,3.05,0,1,FR): drum(.42,0,.08)
@item('hwin')
def _():  # cửa sổ vòm 1.1×1.5, chân z=0, có cánh chớp sơn màu và bồn hoa
    archframe('wood',1.1,1.5,.11,.13); arch('glow',1.1,1.5,.03); box('wood',-.03,-.08,0,.03,-.02,1.42); box('wood',-.54,-.08,.66,.54,-.02,.72)
    for s in(-1,1):
        x0,x1=sorted((s*.68,s*1.16)); box('paint',x0,-.09,-.02,x1,-.03,1.36); 
        for i in range(8): box('paint',x0+.05,-.125,.08+i*.155,x1-.05,-.08,.17+i*.155)
    box('wood',-.72,-.34,-.3,.72,-.04,-.06); vine([(-.5+i*.25,-.2,-.02) for i in range(5)],.16,7,.36); flowers([(-.5+i*.2,-.24,-.02) for i in range(6)],.55)
for o in OUT: o.hide_render=False
bpy.data.objects.remove(tur)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/h/isle/kit2.blend',compress=True)
bpy.ops.export_scene.gltf(filepath='/tmp/h/isle/out/kit2.glb',export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_image_format='NONE',export_yup=True)
print('GLB',os.path.getsize('/tmp/h/isle/out/kit2.glb')/1e6)
