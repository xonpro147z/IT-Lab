# Sau pets_sdf.py. Chạy trong Blender: giảm lưới thú tưởng tượng, gắn mắt/miệng/nón, dựng rau theo giai đoạn → out/life.glb
import bpy,numpy as np,math,random
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); D=np.load('/tmp/h/isle/parts/pets.npz')
def mk(n,two=False):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.8; m.use_backface_culling=not two
    v=m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name='Col'; m.node_tree.links.new(v.outputs[0],b.inputs[0]); return m
MT={n:mk(n,n in('crop','pet')) for n in('pet','peteye','petglow','crop')}
hx=lambda c:tuple((x/255)**2.2 for x in bytes.fromhex(c[1:]))
mix=lambda a,b,t:tuple(p+(q-p)*t for p,q in zip(a,b))
def obj(n,V,F,C,mat):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in V],[],F); k=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); k.data.foreach_set('color',[q for c in C for q in(*c[:3],1)]); me.materials.append(MT[mat]); me.shade_smooth(); me.color_attributes.active_color=k
    o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o); return o
def sel(l): [q.select_set(q in l) for q in bpy.data.objects]; bpy.context.view_layer.objects.active=l[0]
def join(l): sel(l); bpy.ops.object.join(); return l[0]
class B: # gom nhiều mảnh vào một lưới
    def __init__(s): s.V=[];s.F=[];s.C=[]
    def grid(s,P,C,nu,nv,wrap=False):
        b=len(s.V); s.V+=P; s.C+=C
        for i in range(nu-1):
            for j in range(nv if wrap else nv-1): k=(j+1)%nv; s.F.append((b+i*nv+j,b+i*nv+k,b+(i+1)*nv+k,b+(i+1)*nv+j))
    def tube(s,pts,rs,cols,n=8):
        P=[];C=[]
        for i,p in enumerate(pts):
            p=Vector(p); d=(Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)])).normalized(); a=d.orthogonal().normalized() if i==0 else (a-d*a.dot(d)).normalized(); e=d.cross(a)
            for j in range(n): t=j/n*math.tau; P.append(p+(a*math.cos(t)+e*math.sin(t))*rs[i]); C.append(cols[i])
        s.grid(P,C,len(pts),n,True)
    def lathe(s,prof,col,n=14,at=(0,0,0),rib=0,k=0,tilt=0,az=0,scale=1): # prof [(r,z)], col(t,góc)
        P=[];C=[]
        for i,(r,z) in enumerate(prof):
            for j in range(n):
                t=j/n*math.tau; q=r*(1-rib*abs(math.sin(k*t/2))**4 if k else 1); v=Vector((q*math.cos(t),q*math.sin(t),z))*scale
                if tilt: v.rotate(__import__('mathutils').Euler((tilt,0,az)))
                P.append(v+Vector(at)); C.append(col(i/(len(prof)-1),t))
        s.grid(P,C,len(prof),n,True)
    def leaf(s,base,az,L,W,rise,droop,c0,c1,nu=6,cup=.25,wave=0,shape=lambda t:math.sin(math.pi*min(1,t*.93+.05))**.8,lobes=0):
        P=[];C=[];x=Vector((math.cos(az),math.sin(az),0));y=Vector((-math.sin(az),math.cos(az),0))
        for i in range(nu):
            t=i/(nu-1); p=Vector(base)+x*(L*(math.cos(rise)*t))+Vector((0,0,L*(math.sin(rise)*t-droop*t*t))); w=W*shape(t)*(1+lobes*math.cos(t*math.pi*5))
            for j in range(5): u=j/2-1; P.append(p+y*(u*w)+Vector((0,0,abs(u)**1.5*w*cup+wave*w*math.sin(i*2.1+j*1.7)))); C.append(mix(mix(hx(c0),hx(c1),t*.7+.3*abs(u)),(.8,.95,.5),.22 if j==2 else 0))
        s.grid(P,C,nu,5)
    def out(s,n,mat): return obj(n,s.V,s.F,s.C,mat)
# ---------- thú ----------
O={}
for n in sorted({k[:-2] for k in D.files if k.endswith('_v')}):
    o=obj(n,D[n+'_v'].tolist(),D[n+'_f'].tolist(),D[n+'_c'].tolist(),'pet'); sel([o])
    a=o.modifiers.new('s','SMOOTH'); a.iterations=1 if 'robot' in n else 2; a.factor=.5; a=o.modifiers.new('d','DECIMATE'); a.ratio=min(1,int(D[n+'_n'])/len(o.data.polygons))
    for q in('s','d'): bpy.ops.object.modifier_apply(modifier=q)
    if 'wing' not in n and 'slime' not in n and 'ghost' not in n: # tối nhẹ ở mặt dưới
        me=o.data; k=me.color_attributes['Col']; N=len(me.vertices); c=np.empty(N*4,np.float32); k.data.foreach_get('color',c); c=c.reshape(-1,4); nz=np.array([v.normal.z for v in me.vertices]); c[:,:3]*=(.82+.18*np.clip(nz*.9+.6,0,1))[:,None]; k.data.foreach_set('color',c.ravel())
    o.data.validate(); o.data.shade_smooth(); O[n]=o
def hit(o,x,z):
    ok,p,nr,_=o.ray_cast(Vector((x,-2,z)),Vector((0,1,0))); assert ok,(o.name,x,z); return p,nr
def ball(b,c,r,sc,col,seg=14,rg=10): # col(t) theo độ cao 0..1
    b.lathe([(max(1e-4,math.sin(math.pi*i/rg))*r,-math.cos(math.pi*i/rg)*r) for i in range(rg+1)],lambda t,_:col(t),seg); 
    for i in range(len(b.V)-seg*(rg+1),len(b.V)): v=Vector(b.V[i]); b.V[i]=Vector((v.x*sc[0],v.y*sc[1],v.z*sc[2]))+Vector(c)
def face(n,x,z,r,iris,mouth=None,mc='#5a2a35',open_=0,lash=False):
    o=O[n]; b=B()
    for s in(-1,1):
        p,_=hit(o,s*x,z); c=p+Vector((0,r*.12,0)); dk=hx('#140f1c'); ir=hx(iris)
        ball(b,c,r,(.86,.52,1.14),lambda t:mix(ir,dk,min(1,max(0,(t-.12)*2.3))))
        ball(b,c+Vector((r*.28,-r*.44,r*.44)),r*.32,(1,.5,1.1),lambda t:(1,1,1),8,6); ball(b,c+Vector((-r*.30,-r*.47,-r*.40)),r*.15,(1,.5,1),lambda t:(1,1,1),6,4)
    if mouth:
        w,mz,d=mouth; pts=[]
        for i in range(11): u=i/5-1; q=hit(o,u*w,mz+d*u*u)[0]; pts.append(q+Vector((0,-.001,0)))
        b.tube(pts,[.0045*(1-.5*abs(i/5-1)) for i in range(11)],[hx(mc)]*11,6)
    if open_: p,_=hit(o,0,open_[1]); ball(b,p+Vector((0,.004,0)),open_[0],(1,.45,1.25),lambda t:mix(hx('#ff7f8e'),hx('#54203a'),min(1,t*2.4)),12,8)
    return b.out(n+'_face','peteye')
face('pet_dragon_head',.070,.040,.040,'#ff9d1e',(.045,-.050,.016))
face('pet_slime',.088,.195,.040,'#1c9a5b',None,open_=(.024,.128))
face('pet_cloud_head',.052,.012,.024,'#7d5bd0',(.020,-.050,.010))
face('pet_ghost',.075,.175,.038,'#6a7bff',None,open_=(.021,.098))
face('pet_unicorn_head',.070,.030,.040,'#a55be0',(.030,-.085,.010))
# robot: mắt, bảng ngực, đèn phát sáng
b=B(); T=hx('#5ffcf0')
for s in(-1,1):
    pts=[]
    for i in range(9): u=i/4-1; q=hit(O['pet_robot_head'],s*.060+u*.030,.022+.022*(1-u*u))[0]; pts.append(q+Vector((0,-.002,0)))
    b.tube(pts,[.0085]*9,[T]*9,6)
pts=[hit(O['pet_robot_head'],(i/4-1)*.018,-.022+.008*(i/4-1)**2)[0]+Vector((0,-.002,0)) for i in range(9)]; b.tube(pts,[.005]*9,[T]*9,6); b.out('pet_robot_head_glow','petglow')
b=B(); y=hit(O['pet_robot'],0,.225)[0].y-.002; H=[(-.075,0),(-.04,0),(-.025,.03),(-.004,-.032),(.016,.018),(.028,0),(.075,0)]; b.tube([(x,y,.228+z) for x,z in H],[.0055]*7,[T]*7,6); b.out('pet_robot_glow','petglow')
b=B(); ball(b,(0,0,.243),.030,(1,1,1),lambda t:hx('#ff5a4a')); b.out('pet_robot_lamp','petglow')
# nón lá cho bé ma, mầm lá cho slime
b=B(); st,sd=hx('#f0d9a0'),hx('#c79f5c'); b.lathe([(.235,-.004),(.232,.002)]+[(.232*(1-i/10)+.002,.002+.150*(i/10)**.96) for i in range(1,11)],lambda t,a:mix(st,sd,.75 if int(t*12)%2 else .1),28); b.lathe([(.001,.138),(.228,-.002)],lambda t,a:mix(sd,st,.3),28)
for s in(-1,1): b.tube([(s*.185,-.01,.02),(s*.200,-.045,-.07),(s*.120,-.115,-.165),(0,-.150,-.195)],[.006]*4,[hx('#ff6f91')]*4,5)
b.out('pet_ghost_hat','pet')
b=B(); b.tube([(0,0,0),(.004,.004,.03),(.0,.01,.06)],[.009,.008,.006],[hx('#3c8a3a')]*3,6)
for a,l in((.25,.15),(2.9,.13)): b.leaf((0,.01,.055),a,l,.045,.75,.35,'#3f9b3c','#9be35a',7,.5)
b.out('pet_slime_leaf','crop')
# sừng xoắn + bờm cầu vồng cho kỳ lân
b=B(); g1,g2=hx('#ffe08a'),hx('#f2a21c'); P=[];C=[]
for i in range(25):
    t=i/24
    for j in range(14): a=j/14*math.tau; q=.050*(1-t)**.9*(1+.16*math.cos(a*2-t*20))+.0008; P.append(Vector((q*math.cos(a),q*math.sin(a),t*.36))); C.append(mix(g2,g1,.5+.5*math.cos(a*2-t*20)))
b.grid(P,C,25,14,True); b.out('pet_horn','pet')
RB=['#ff6b7d','#ffab5e','#ffe571','#7fdc8c','#6fb9ff','#b78bff']
def lock(b,q,f,r,c): # lọn bờm thon dần
    c=hx(c); b.tube([Vector(q)+Vector(f(k/9)) for k in range(10)],[r*(1-k/9)**.55*min(1,.5+k*.35/2)+.001 for k in range(10)],[mix(c,(1,1,1),.10+.30*k/9) for k in range(10)],8)
b=B() # bờm: 3 lọn mái trước trán, 6 cặp lọn chạy dọc gáy
for i,(x,c) in enumerate(((-.045,0),(.0,2),(.045,4))): lock(b,(x*.6,-.02,.165),lambda t,x=x:(x*1.5*t+.02*math.sin(t*5),-.115*math.sin(t*1.7),.035*math.sin(t*3.1)-.095*t*t),.030,RB[c])
for i in range(6):
    for s_ in(-1,1): lock(b,(s_*.012,.045+i*.026,.170-i*.052),lambda t,s_=s_,i=i:(s_*(.105*math.sin(t*1.7)+.02*math.sin(t*6+i)),.085*math.sin(t*2.2),.04*math.sin(t*3.1)-.17*t*t),.042,RB[i])
b.out('pet_unicorn_mane','pet')
b=B()
for i in range(6): a=i*math.tau/6; lock(b,(.018*math.cos(a),0,.018*math.sin(a)),lambda t,a=a,i=i:(.055*math.cos(a)*math.sin(t*2.6)+.03*math.sin(t*5+i)*t,.20*math.sin(t*1.9),.055*math.sin(t*3)+.04*math.sin(a)*math.sin(t*2.6)-.30*t*t),.040,RB[i])
b.out('pet_unicorn_tail','pet')
# ---------- rau ----------
R=random.Random(7); TA=math.tau
def leaves(b,n,base,L,W,rise,droop,c0,c1,j=.15,**k):
    for i in range(n): b.leaf(base,i*TA/n+R.uniform(-j,j)*2,L*R.uniform(1-j,1+j),W,rise+R.uniform(-j,j),droop,c0,c1,**k)
def soil(b,r=.34,h=.10): b.lathe([(r,-.03),(r*.86,h*.45),(r*.5,h*.9),(.001,h)],lambda t,a:mix(hx('#4a321f'),hx('#76533a'),t*.7+.15*math.sin(a*5)),12)
b=B(); soil(b); b.out('crop_seed','crop')
b=B(); soil(b); b.tube([(0,0,.06),(.01,0,.16),(0,.01,.24)],[.022,.018,.014],[hx('#8fcf5a')]*3,6); leaves(b,2,(0,.01,.23),.24,.075,.55,.35,'#58ab3c','#a9e06a',.05); b.leaf((0,.01,.23),1.2,.10,.03,1.2,.1,'#7fce4e','#c5f08a',4); b.out('crop_sprout','crop')
def carrot(b,big):
    soil(b); z=.20 if big else .1
    if big: b.lathe([(.10,.02),(.145,.10),(.150,.17),(.12,.215),(.05,.225),(.001,.215)],lambda t,a:mix(hx('#f0681c'),hx('#ff9a45'),.5+.4*math.sin(t*22)),16)
    for i in range(9 if big else 6):
        a=i*2.4; L=(.62 if big else .42)*R.uniform(.85,1.1); r=1.15-.045*i; pts=[Vector((0,0,z))+Vector((math.cos(a)*math.cos(r),math.sin(a)*math.cos(r),math.sin(r)))*L*t+Vector((math.cos(a),math.sin(a),-1))*.10*t*t for t in(0,.33,.66,1)]
        b.tube(pts,[.014,.011,.008,.004],[hx('#6fae3f')]*4,5)
        for k,t in enumerate((.35,.5,.65,.8,.95)):
            p=pts[0].lerp(pts[3],t); [b.leaf(p,a+s*1.0,.17*(1.25-t*.7),.032,.5,.3,'#3d8f35','#7cc850',5,.2,lobes=.35) for s in(-1,1)]
        b.leaf(pts[3],a,.10,.035,.6,.3,'#4fa33a','#93d85c',5,lobes=.3)
def cabbage(b,big):
    soil(b); k=1 if big else .62; sh=lambda t:(.35+.65*math.sin(math.pi*min(1,t*.72+.12)))*(1 if t<.8 else 1-(t-.8)*2.4)
    for n,L,r,c0,c1 in((7,.50,.30,'#3f8f4a','#79bf62'),(6,.44,.70,'#5aa851','#9ed777'),(5,.36,1.05,'#86c866','#c6eb98')): leaves(b,n,(0,0,.07),L*k,.21*k,r,.12,c0,c1,.08,nu=8,cup=.55,wave=.09,shape=sh)
    if big: b.lathe([(.001,.10)]+[(.225*math.sin(math.pi*(i+1)/11),.30-.20*math.cos(math.pi*(i+1)/11)) for i in range(10)]+[(.001,.50)],lambda t,a:mix(hx('#a6d97c'),hx('#eafac4'),.35+.45*abs(math.sin(a*2.5+t*5))),18,rib=.06,k=5)
def tomato(b,big):
    soil(b); H=1.15 if big else .8; b.tube([(.05,.05,0),(.05,.05,H+.12)],[.022,.020],[hx('#b98d5a')]*2,6); st=[(.03*math.sin(i*1.3),.03*math.cos(i*1.7),H*i/6) for i in range(7)]; b.tube(st,[.028-.003*i for i in range(7)],[hx('#5d9a3c')]*7,6)
    for i in range(11 if big else 8): t=(i+1.4)/(12 if big else 9); a=i*2.4; [b.leaf((0,0,H*t),a+d,.34*(1.15-t*.5)*q,.085,.45,.55,'#2f7d37','#6dbb4a',7,.2,lobes=.22) for d,q in((0,1),(.8,.62),(-.8,.62))]
    if big:
        for i in range(8):
            a=i*2.4+.9; z=.30+i*.095; r=.17+.03*(i%3); p=(math.cos(a)*r,math.sin(a)*r,z); q=.088-.003*i; c=['#e5322b','#ef4a2f','#f0862f'][0 if i<5 else 1 if i<7 else 2]; b.tube([(0,0,z+.13),(p[0]*.7,p[1]*.7,z+.13),(p[0],p[1],z+q*.8)],[.008]*3,[hx('#5d9a3c')]*3,5)
            b.lathe([(max(.001,math.sin(math.pi*k/8))*q,-math.cos(math.pi*k/8)*q*.88) for k in range(9)],lambda t,_:mix(hx(c),hx('#ffb199'),max(0,t-.55)*.7),12,at=p,rib=.05,k=5); [b.leaf((p[0],p[1],z+q*.80),k*TA/5,.075,.016,.1,.5,'#3f8f35','#5fae45',4) for k in range(5)]
def corn(b,big):
    soil(b); H=2.0 if big else 1.2; b.tube([(0,0,H*i/8) for i in range(9)],[.050-.0035*i for i in range(9)],[hx('#7fb24a') if i%2 else hx('#9cc65e') for i in range(9)],8)
    for i in range(8 if big else 6): t=.12+i*(.11 if big else .13); b.leaf((0,0,H*t),i*math.pi+R.uniform(-.5,.5),(.85 if big else .62)*(1-.3*abs(t-.5)),.075,1.0,.95,'#3f8a35','#8cc653',10,.45,shape=lambda u:(1-u**2.2)*.95+.05)
    if big:
        for i in range(9): a=i*TA/8; b.tube([(0,0,H),(math.cos(a)*.05,math.sin(a)*.05,H+.14),(math.cos(a)*.16,math.sin(a)*.16,H+.22)] if i<8 else [(0,0,H),(0,0,H+.16),(0,0,H+.32)],[.010,.014,.006],[hx('#e2bf62')]*3,5)
        for s,z in((-1,.95),(1,1.22)):
            at=(s*.10,0,z); az=0 if s<0 else math.pi; prof=[(.03,0),(.075,.06),(.088,.16),(.084,.28),(.06,.38),(.001,.43)]
            b.lathe(prof,lambda t,a:mix(hx('#f7b21c'),hx('#ffe270'),.5+.5*math.sin(a*9)*math.cos(t*40)),18,at=at,tilt=-.42,az=-s*math.pi/2)
            [b.leaf((s*.07,0,z-.03),az+math.pi+d if s<0 else d,.40,.085,1.12,.02,'#6fae45','#b9de7c',7,.7) for d in(-1.2,0,1.2)]
def vine(b,big,leafc,n=7):
    for i in range(n if big else 5):
        a=i*TA/(n if big else 5)+.3; r=.42 if big else .28; p=(math.cos(a)*r*.6,math.sin(a)*r*.6,.22+.06*(i%3)); b.tube([(0,0,.05),(p[0]*.5,p[1]*.5,p[2]*.95),p],[.016,.013,.010],[hx('#7aa848')]*3,5); b.leaf(p,a,.36,.17,.25,.45,*leafc,nu=8,cup=.18,wave=.10,lobes=.10)
def pumpkin(b,big):
    soil(b); vine(b,big,('#2f7a38','#74b84c'))
    if big: b.lathe([(.05,.09),(.22,.03),(.36,.11),(.415,.25),(.37,.40),(.23,.48),(.09,.455),(.001,.43)],lambda t,a:mix(hx('#ea6a12'),hx('#ffa63d'),abs(math.cos(a*4.5))*.8+.1),45,rib=.16,k=9); b.tube([(0,0,.42),(.01,0,.52),(.05,.02,.59),(.09,.03,.60)],[.055,.036,.032,.036],[hx('#7d8a3c'),hx('#8f9a4a'),hx('#8f9a4a'),hx('#b7b06c')],7)
def melon(b,big):
    soil(b); vine(b,big,('#3b8240','#86bf5c'))
    if big:
        k=len(b.V); b.lathe([(max(.001,math.sin(math.pi*i/16))*.36,-math.cos(math.pi*i/16)*.50) for i in range(17)],lambda t,a:mix(hx('#1f6b34'),hx('#9ed66a'),1 if math.sin(a*8+1.1*math.sin(t*19)+.6*math.sin(t*43))>.25 else 0),48)
        for i in range(k,len(b.V)): v=b.V[i]; b.V[i]=Vector((v.z,v.y,v.x*.97+.34))
        b.tube([(.49,0,.34),(.56,.02,.38),(.58,.08,.33)],[.018,.014,.010],[hx('#7aa848')]*3,5)
for n,f in(('carrot',carrot),('cabbage',cabbage),('tomato',tomato),('corn',corn),('pumpkin',pumpkin),('watermelon',melon)):
    for q in(2,3): b=B(); f(b,q==3); b.out(f'crop_{n}_{q}','crop')
import bmesh
for o in bpy.data.objects: # mặt phải hướng ra ngoài (thể tích dương)
    if o.name.startswith('pet_') and not o.name.endswith('_leaf'):
        m=bmesh.new(); m.from_mesh(o.data); v=m.calc_volume(signed=True)
        if v<0: print('LẬT',o.name); bmesh.ops.reverse_faces(m,faces=m.faces); m.to_mesh(o.data)
        m.free()
print('KIT',{o.name:len(o.data.polygons) for o in bpy.data.objects})
bpy.ops.wm.save_as_mainfile(filepath='/tmp/h/isle/life.blend',compress=True)
bpy.ops.export_scene.gltf(filepath='/tmp/h/isle/out/life.glb',export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_image_format='NONE',export_yup=True)
