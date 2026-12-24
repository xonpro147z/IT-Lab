import bpy,bmesh,math,random,sys,numpy as np
from mathutils import Vector as V,Matrix as M,Quaternion,noise
sys.path.insert(0,'/tmp/h/isle'); from layout import *
random.seed(4); pi=math.pi; T='/tmp/h/isle/tex/'
bpy.ops.wm.open_mainfile(filepath='/tmp/h/isle/parts/turtle.blend'); S=bpy.context.scene; tur=bpy.data.objects['turtle']; tur.hide_render=True
D=np.load('pathD.npy')
def pd(x,y):
    j=int((x+42)/84*255);i=int((34-y)/68*255); return D[max(0,min(255,i)),max(0,min(255,j))]
# ===== vật liệu
def mat(n,c=None,nm=None,orm=None,rough=.8,metal=0,col=(1,1,1),emi=None,alpha=False,rt=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Base Color'].default_value=(*col,1)
    def im(f,data=False): t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+f,check_existing=True); t.image.colorspace_settings.name='Non-Color' if data else 'sRGB'; return t
    if c: t=im(c); nt.links.new(t.outputs[0],b.inputs['Base Color']); 
    if c and alpha: nt.links.new(t.outputs[1],b.inputs['Alpha'])
    if nm: t=im(nm,1); k=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0],k.inputs[1]); nt.links.new(k.outputs[0],b.inputs['Normal'])
    if orm: t=im(orm,1); s=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs[0],s.inputs[0]); nt.links.new(s.outputs[1],b.inputs['Roughness']); nt.links.new(s.outputs[2],b.inputs['Metallic'])
    if emi: b.inputs['Emission Color'].default_value=(*emi[:3],1); b.inputs['Emission Strength'].default_value=emi[3]
    return m
MT={'plas':mat('plas','plas_C.jpg','plas_N.jpg',rough=.75),'stone':mat('stone','stone_C.jpg','stone_N.jpg',rough=.85),'rock':mat('rock','rock_C.jpg','rock_N.jpg',rough=.95),'wood':mat('wood','wood_C.jpg','wood_N.jpg',rough=.7),
'bronze':mat('bronze',col=(.50,.27,.11),rough=.36,metal=.9),'gold':mat('gold',col=(.95,.60,.26),rough=.3,metal=.9),'glow':mat('glow',col=(1,.72,.32),rough=.3,emi=(1,.55,.16,1.6)),'glass':mat('glass',col=(.10,.26,.36),rough=.08,metal=.3),
'solar':mat('solar','solar.png',rough=.18,metal=.35),'dome':mat('dome','dome_C.jpg','dome_N.jpg',rough=.38,metal=.75),'dark':mat('dark',col=(.05,.045,.04),rough=.9),'soil':mat('soil',col=(.17,.09,.05),rough=1),'sail':mat('sail',col=(.93,.90,.82),rough=.8),'sand':mat('sand',col=(.80,.62,.38),rough=1),'pool':mat('pool','pool.png',rough=.06),
'leaf':mat('leaf','leaf.png',alpha=True,rough=.75),'frond':mat('frond','frond.png',alpha=True,rough=.7),'grass':mat('grass','grass.png',alpha=True,rough=.9),'flower':mat('flower','flower.png',alpha=True,rough=.8),'bark':mat('bark','bark_C.jpg','wood_N.jpg',rough=.95,col=(.6,.5,.4))}
TILE={'plas':4,'stone':3.2,'rock':9,'wood':2.2,'solar':2.4,'bark':2}
B={}; X=[M.Identity(4)]
def bm(k):
    if k not in B: b=bmesh.new(); b.loops.layers.uv.new('UVMap'); B[k]=b
    return B[k]
def put(k,vs,fs,smooth=False,uvs=None):
    b=bm(k); uvl=b.loops.layers.uv.active; vv=[b.verts.new(X[-1]@V(v)) for v in vs]
    for f in fs:
        try: q=b.faces.new([vv[i] for i in f])
        except ValueError: continue
        q.smooth=smooth
        if uvs:
            for l,i in zip(q.loops,f): l[uvl].uv=uvs[i]
        else:
            q.normal_update(); n=q.normal; t=TILE.get(k,2); a=max(range(3),key=lambda i:abs(n[i]))
            for l in q.loops:
                p=l.vert.co; l[uvl].uv=((p.y,p.z) if a==0 else (p.x,p.z) if a==1 else (p.x,p.y)); l[uvl].uv/=t
class at:
    def __init__(s,x=0,y=0,z=0,r=0,sc=1,m=None): s.m=M.Translation((x,y,z))@M.Rotation(r,4,'Z')@(m or M.Identity(4))@M.Scale(sc,4)
    def __enter__(s): X.append(X[-1]@s.m)
    def __exit__(s,*a): X.pop()
def box(k,x0,y0,z0,x1,y1,z1,tap=0):
    t=tap; put(k,[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0+t,y0+t,z1),(x1-t,y0+t,z1),(x1-t,y1-t,z1),(x0+t,y1-t,z1)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def lathe(k,prof,n=48,a0=0,a1=2*pi,smooth=True,uvf=None):
    full=abs(a1-a0-2*pi)<1e-6; m=n if full else n+1; vs=[];uv=[];t=TILE.get(k,2); acc=0; accs=[]; rm=max(p[0] for p in prof)
    for i,(r,z) in enumerate(prof):
        if i: acc+=math.hypot(r-prof[i-1][0],z-prof[i-1][1])
        accs.append(acc)
    # đường nối UV: thêm một cột trùng
    m=n+1
    for j in range(m):
        a=a0+(a1-a0)*j/n
        for i,(r,z) in enumerate(prof): vs.append((r*math.cos(a),r*math.sin(a),z)); uv.append(uvf(vs[-1]) if uvf else (round(rm*(a1-a0)/t)*j/n,accs[i]/t))
    L=len(prof); fs=[(j*L+i,(j+1)*L+i,(j+1)*L+i+1,j*L+i+1) for j in range(n) for i in range(L-1)]
    # nếp gấp: tách đỉnh tại góc > 35° để cạnh sắc
    b=bm(k); uvl=b.loops.layers.uv.active; vv=[b.verts.new(X[-1]@V(v)) for v in vs]
    for f in fs:
        try:q=b.faces.new([vv[i] for i in f])
        except ValueError:continue
        q.smooth=smooth
        for l,i in zip(q.loops,f): l[uvl].uv=uv[i]
def disc(k,r,z,n=32): lathe(k,[(r,z),(0.001,z)],n)
def cyl(k,x,y,z0,z1,r,r1=None,n=12): 
    with at(x,y): lathe(k,[(r,z0),(r1 if r1 is not None else r,z1),(.001,z1)],n)
def archpts(w,h,n=8): # vòm nhọn nhẹ
    p=[(-w/2,0),(-w/2,h-w*.55)]+[(-w/2*math.cos(pi*i/n),h-w*.55+w*.55*math.sin(pi*i/n)) for i in range(1,n)]+[(w/2,h-w*.55),(w/2,0)]; return p
def arch(k,w,h,d,y=0):  # tấm vòm đặc quay mặt -y
    p=archpts(w,h); n=len(p); put(k,[(a,y-d,b) for a,b in p]+[(a,y,b) for a,b in p],[tuple(range(n))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)])
def archframe(k,w,h,t,d,y=0):
    p=archpts(w,h);q=[(a*(w+2*t)/w,b*(h+t)/h) for a,b in p]; n=len(p); vs=[(a,y-d,b) for a,b in p]+[(a,y-d,b) for a,b in q]+[(a,y,b) for a,b in p]+[(a,y,b) for a,b in q]
    fs=[];
    for i in range(n-1): fs+=[(i+n,i+1+n,i+1,i),(i+3*n,i+1+3*n,i+1+n,i+n),(i,i+1,i+1+2*n,i+2*n)]
    put(k,vs,fs)
def window(w,h): archframe('gold',w,h,.12,.16); arch('glow',w,h,.05); box('gold',-.03,-.1,0,.03,0,h*.95); box('gold',-w/2,-.1,h*.45,w/2,0,h*.45+.05)
# ===== tán lá: thẻ lá có pháp tuyến hướng ra ngoài
LV={'grass':([],[],[],[],[]),'flower':([],[],[],[],[]),'leaf':([],[],[],[],[]),'frond':([],[],[],[],[])}
def card(k,c,n,up,w,h,nor,col,anchor=.5):
    vs,fs,uv,no,co=LV[k]; n=n.normalized(); r=up.cross(n).normalized(); u=n.cross(r).normalized(); i=len(vs)
    for a,b in((-.5,0),(.5,0),(.5,1),(-.5,1)): p=c+r*a*w+u*(b-anchor)*h; vs.append(X[-1]@p); uv.append((a+.5,b)); no.append(((X[-1].to_3x3()@nor(p)).normalized())); co.append(col(p))
    fs.append((i,i+1,i+2,i+3))
def blob(c,r,n,s,tint=(1,1,1),flat=1.):
    c=V(c)
    for i in range(n):
        z=1-2*(i+.5)/n; a=i*2.39996+random.random()*.6; q=math.sqrt(1-z*z); d=V((q*math.cos(a),q*math.sin(a),z)); 
        if d.z<-.55: continue
        p=c+V((d.x*r,d.y*r,d.z*r*flat))*random.uniform(.72,1.02); nn=(d+V((random.uniform(-.5,.5),random.uniform(-.5,.5),random.uniform(-.2,.6)))); k=.50+.5*max(0,min(1,(d.z*.6+.55))); k*=random.uniform(.88,1.08)
        ss=s*random.uniform(.8,1.2); card('leaf',p,nn,V((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-1,1))),ss,ss,lambda q:(q-c)+V((0,0,r*.35)),lambda q:(k*tint[0],k*tint[1],k*tint[2]))
def tube(k,pts,rs,n=8):
    vs=[];uv=[];acc=0
    for i,p in enumerate(pts):
        p=V(p);d=(V(pts[min(i+1,len(pts)-1)])-V(pts[max(i-1,0)])).normalized(); a=d.cross(V((0,1,.01))).normalized(); b=d.cross(a)
        if i: acc+=(p-V(pts[i-1])).length
        for j in range(n+1): t=2*pi*j/n; vs.append(p+(a*math.cos(t)+b*math.sin(t))*rs[i]); uv.append((j/n*2,acc/2))
    m=n+1; put(k,vs,[(i*m+j,(i+1)*m+j,(i+1)*m+j+1,i*m+j+1) for i in range(len(pts)-1) for j in range(n)],True,uv)
def tree(x,y,s=1,tint=None,z=None):
    tint=tint or random.choice([(1,1,.95),(.86,1,.82),(1.08,1.04,.8),(.92,1.05,.9)])
    with at(x,y,z if z is not None else gz(x,y),random.random()*6.28,s):
        tube('bark',[(0,0,-.3),(.1,0,1.2),(-.05,.1,2.4),(.1,0,3.4)],[.42,.27,.22,.12]); 
        for a in range(3): t=a*2.1; tube('bark',[(0,0,1.9),(.6*math.cos(t),.6*math.sin(t),2.7),(1.2*math.cos(t),1.2*math.sin(t),3.3)],[.15,.11,.05],5)
        for c,r,n in(((0,0,4.4),1.55,60),((1.25,.2,3.6),1.05,34),((-.8,1.0,3.7),1.1,34),((-.5,-1.15,3.5),1.05,34)): blob(c,r,n,1.35,tint,.85)
def bush(x,y,s=.6,z=None,tint=None):
    with at(x,y,z if z is not None else gz(x,y),0,s): blob((0,0,.45),.95,22,1.15,tint or random.choice([(.9,1.05,.85),(1.05,1,.75),(.8,.95,.8)]),.75)
def palm(x,y,s=1,z=None,lean=None):
    a=random.random()*6.28
    with at(x,y,z if z is not None else gz(x,y),a,s):
        H=random.uniform(4.2,5.6); l=lean or random.uniform(.5,1.3); pts=[(l*(t*t),0,H*t) for t in(0,.2,.4,.6,.8,1)]; tube('bark',[(0,0,-.3)]+pts,[.36,.27,.2,.18,.16,.15,.17],7); c=V((l,0,H))
        for i in range(16):
            t=i*2.39996; el=.85-1.25*(i/16); d=V((math.cos(t),math.sin(t),0)); w=V((-d.y,d.x,0)); L=random.uniform(2.6,3.1); n=5; vs,fs,uv,no,co=LV['frond']; i0=len(vs); p=c.copy(); e=el
            for j in range(n+1):
                for sgn in(-1,0,1): vs.append(X[-1]@(p+w*sgn*.5+V((0,0,-.22*abs(sgn))))); uv.append((.5+.5*sgn,j/n)); no.append((X[-1].to_3x3()@(V((0,0,1))+d*.5+w*sgn*.35)).normalized()); k=.66+.34*(j/n)*(1-.35*i/13); co.append((k,k,k*.95))
                p=p+(d*math.cos(e)+V((0,0,math.sin(e))))*L/n; e-=.42
            for j in range(n):
                for g in(0,1): q=i0+j*3+g; fs.append((q,q+1,q+4,q+3))
from PIL import Image as I, ImageDraw as ID
im=I.new('RGB',(512,512),(52,74,62));d=ID.Draw(im)
e=lambda r,c,x=0,y=0:d.ellipse((256+x-r,256+y-r,256+x+r,256+y+r),fill=c)
e(214,(236,226,190));e(172,(92,52,20));e(160,(176,104,36));e(140,(214,142,54));e(104,(16,12,12));e(40,(255,255,255),-52,-62);e(18,(235,240,240),58,56)
im.save(T+'eye.png'); MT['eye']=mat('eye','eye.png',rough=.08)

MT['turtle']=mat('turtle','tk_c.jpg','tk_n.jpg',rough=.6); MT['ring']=mat('ring','ring_C.jpg','ring_N.jpg',rough=.7); MT['plaza']=mat('plaza','plaza.jpg',rough=.9); MT['coral']=mat('coral',col=(.86,.22,.13),rough=.7)
gz=lambda x,y:0
OUT=[]
def finish(name):
    global B,LV
    objs=[]
    
    for k,b in B.items():
        bmesh.ops.recalc_face_normals(b,faces=b.faces) if k in('gold','bronze','wood','stone','plas','glow','dark','dome') else None
        me=bpy.data.meshes.new(k); b.to_mesh(me); b.free(); o=bpy.data.objects.new(k,me); bpy.context.collection.objects.link(o); me.materials.append(MT[k]); objs.append(o)
        bpy.context.view_layer.objects.active=o; [q.select_set(False) for q in bpy.data.objects]; o.select_set(True)
        if k in('plas','stone','wood','bronze','gold','dome','glow'):
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
        if k in('plas','stone'):
            w=o.modifiers.new('w','WELD'); w.merge_threshold=.0005; m=o.modifiers.new('b','BEVEL'); m.width=.045; m.segments=1; m.limit_method='ANGLE'; m.angle_limit=math.radians(50); m.harden_normals=True; 
            for n in('w','b'): bpy.ops.object.modifier_apply(modifier=n)
    for k,(vs,fs,uv,no,co) in LV.items():
        me=bpy.data.meshes.new(k); me.from_pydata(vs,[],fs); ul=me.uv_layers.new(name='UVMap'); ca=me.color_attributes.new('Col','FLOAT_COLOR','CORNER')
        for l in me.loops: ul.data[l.index].uv=uv[l.vertex_index]; ca.data[l.index].color=(*co[l.vertex_index],1)
        me.normals_split_custom_set([no[l.vertex_index] for l in me.loops]); me.materials.append(MT[k]); o=bpy.data.objects.new(k,me); bpy.context.collection.objects.link(o)
    
    S.render.engine='CYCLES'; S.cycles.samples=20; S.world.light_settings.distance=4; S.render.bake.target='VERTEX_COLORS'
    bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,-.02)); pl=bpy.context.object
    for o in OUT: o.hide_render=True
    for o in objs:
        n=o.data.materials[0].name
        ca=o.data.color_attributes.new('Col','BYTE_COLOR','CORNER'); o.data.color_attributes.active_color=ca
        if n in('glow','eye','pool'):
            ca.data.foreach_set('color',np.ones(len(ca.data)*4,np.float32)); continue
        [q.select_set(False) for q in bpy.data.objects]; o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='AO')
        a=np.empty(len(ca.data)*4,np.float32); ca.data.foreach_get('color',a); a=a.reshape(-1,4); g=np.clip(a[:,0],0,1)[:,None]**.55; a[:,:3]=np.clip(g+(1-g)*np.array([.50,.42,.38]),0,1); ca.data.foreach_set('color',a.ravel())
    bpy.data.objects.remove(pl)
    al=[o for o in bpy.data.objects if o.type=='MESH' and o not in OUT and o is not tur]
    for o in al:
        for q in o.data.color_attributes:
            if q.name=='Col' and q.data_type!='BYTE_COLOR':   # cùng kiểu để gộp
                bpy.context.view_layer.objects.active=o; o.data.color_attributes.active_color=q; bpy.ops.geometry.color_attribute_convert(domain='CORNER',data_type='BYTE_COLOR')
    al=[o for o in al if len(o.data.vertices) or bpy.data.objects.remove(o)]
    [q.select_set(False) for q in bpy.data.objects]; [q.select_set(True) for q in al]; bpy.context.view_layer.objects.active=al[0]
    if len(al)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; o.name=name; o.data.name=name; OUT.append(o); o.data.calc_loop_triangles(); print('KIT',name,len(o.data.loop_triangles),len(o.data.materials))
    B={}; LV={k:([],[],[],[],[]) for k in LV}
random.random=random.random
for i,(sd,t) in enumerate(((3,(1,1,.95)),(8,(.86,1,.82)),(5,(1.05,1.03,.78)))): random.seed(sd); tree(0,0,1,t,0); finish('tree%d'%i)
random.seed(2)
for i in range(2): palm(0,0,1.15,0,.5+i*.7); finish('palm%d'%i)
bush(0,0,1,0,(.9,1.02,.82)); finish('bush0')
SCHOOL=(0,0)
SCH=r"""# ===== trường học
with at(SCHOOL[0],SCHOOL[1],.42,0):
    for i,r in enumerate((9.2,8.8,8.4)): lathe('stone',[(r,i*.2),(r,i*.2+.2),(r-.45,i*.2+.2)],56)
    disc('stone',8.4,.6,56); lathe('plas',[(7.0,.6),(6.7,4.4)],56); lathe('gold',[(6.78,4.25),(6.95,4.3),(6.95,4.45),(6.78,4.5)],56); lathe('plas',[(6.75,4.5),(7.35,4.7),(7.35,5.3),(7.05,5.3),(7.05,4.95),(5.4,4.95)],56)
    for i in range(12):
        a=-pi/2+2*pi*(i+.5)/12
        with at(0,0,0,a+pi/2):
            put('plas',[(-.62,-8.5,.6),(.62,-8.5,.6),(.62,-6.6,.6),(-.62,-6.6,.6),(-.42,-7.45,4.75),(.42,-7.45,4.75),(.42,-6.5,4.75),(-.42,-6.5,4.75)],[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); box('stone',-.72,-8.65,.6,.72,-6.8,1.0); box('gold',-.46,-7.6,4.75,.46,-6.6,4.9)
        if i<11:
            with at(0,0,0,a+pi/2+pi/12):
                with at(0,-6.86,1.5): window(1.25,2.3)
    for i in range(46):
        a=2*pi*i/46
        blob((6.55*math.cos(a),6.55*math.sin(a),5.4),.55,10,.95,random.choice([(.9,1.05,.85),(1.1,1.05,.75),(.78,.95,.8)]))
        if i%4==0:
            blob((6.4*math.cos(a+.05),6.4*math.sin(a+.05),6.0),.42,9,.8,(.7,.9,.75),1.7)
    lathe('plas',[(5.6,4.95),(5.6,5.5)],56); lathe('glow',[(5.25,5.4),(5.25,7.2)],56,smooth=True); lathe('bronze',[(5.7,5.45),(5.7,5.62),(5.3,5.62)],56)
    for i in range(28):
        with at(0,0,0,2*pi*i/28): box('bronze',-.13,-5.62,5.5,.13,-5.2,7.2); box('gold',-.6,-5.34,6.35,.6,-5.24,6.42)
    dm=[(5.4,7.1),(6.5,7.2),(6.75,7.35),(6.75,7.62)]; lathe('bronze',dm,64); 
    pr=[(6.72*math.cos(t)**.92 if t<pi/2 else .001,7.6+2.9*math.sin(t)) for t in[i/12*pi/2 for i in range(13)]]; pr[-1]=(.001,pr[-1][1]); lathe('dome',pr,64,uvf=lambda p:(.5+p[0]/6.75*.5,.5+p[1]/6.75*.5))
    lathe('gold',[(.7,10.4),(.5,10.6),(.22,10.8),(.42,11.1),(.12,11.4),(.05,12.6),(.001,12.7)],16)
    # cổng
    for i in range(4): box('stone',-2.3-.3*(3-i)*.6,-9.1-.42*(3-i),0,2.3+.3*(3-i)*.6,-7,.15*(i+1))
    with at(0,-7.0,.6):
        archframe('plas',2.3,3.7,.75,1.9); archframe('gold',2.3,3.7,.14,2.0); arch('wood',2.3,3.7,.25,-.5); archframe('gold',1.9,3.3,.1,.32,-.5); box('gold',-.04,-.82,0,.04,-.5,3.2)
        for s in(-1,1): box('bronze',s*.25-.05,-.85,1.2,s*.25+.05,-.7,1.7)
        with at(0,-2.02,3.9,0,1,M.Rotation(pi/2,4,'X')): lathe('gold',[(.42,0),(.42,.1),(.3,.12),(.001,.12)],20)
"""
exec(SCH.replace(',.42,0)',',0,0)',1)); finish('study')
SHOP=(0,0)
exec(r"""# ===== xưởng
with at(SHOP[0],SHOP[1],.42,0):
    box('stone',-6,-4,0,6,4,.5); box('plas',-5.4,-3.4,.5,5.4,3.4,4.2)
    for x in(-5.5,-2.75,0,2.75,5.5):
        for y in(-3.5,3.5): box('wood',x-.17,y-.17,.5,x+.17,y+.17,4.4)
    for y in(-3.5,3.5): box('wood',-5.8,y-.2,4.2,5.8,y+.2,4.6); box('wood',-5.6,y-.12,2.2,5.6,y+.12,2.4)
    N=14; vs=[];uv=[]
    for i in range(N+1):
        t=pi*i/N
        for x in(-6.1,6.1): vs.append((x,-3.95*math.cos(t),4.5+2.5*math.sin(t))); uv.append((x/2.4,i/N*10.4/2.4))
    put('solar',vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(N)],True,uv)
    for x in(-6.1,-3.05,0,3.05,6.1):
        for i in range(N):
            t0,t1=pi*i/N,pi*(i+1)/N; o=lambda t,r:(-(3.95+r)*math.cos(t),4.5+(2.5+r)*math.sin(t)); p=[o(t0,-.1),o(t0,.14),o(t1,.14),o(t1,-.1)]; put('bronze',[(x-.14,*q) for q in p]+[(x+.14,*q) for q in p],[(0,3,2,1),(4,5,6,7),(1,2,6,5),(0,4,7,3)])
    for s in(-1,1):
        q=[(s*5.95,-3.95*math.cos(pi*i/N),4.5+2.5*math.sin(pi*i/N)) for i in range(N+1)]; put('wood',q,[tuple(range(N+1)) if s<0 else tuple(reversed(range(N+1)))])
    def gear(R,n,w,k='bronze'):
        lathe(k,[(R*.72,-w/2),(R*.72,w/2),(R*.9,w/2),(R*.9,-w/2),(R*.72,-w/2)],40,smooth=False); lathe('gold',[(R*.2,-w*.8),(R*.2,w*.8),(.001,w*.8)],16)
        for i in range(n):
            with at(0,0,0,2*pi*i/n): box(k,R*.87,-R*.085,-w/2,R*1.08,R*.085,w/2,.02)
        for i in range(6):
            with at(0,0,0,2*pi*i/6): box(k,R*.12,-R*.06,-w*.35,R*.76,R*.06,w*.35)
    front=M.Rotation(pi/2,4,'X')
    with at(-2.4,-4.0,3.0,0,1,front): gear(2.5,18,.5)
    with at(1.0,-3.9,1.75,0,1,front@M.Rotation(.12,4,'Z')): gear(1.2,10,.4,'gold')
    with at(3.6,-3.42,.5): arch('wood',1.9,2.9,.12); archframe('bronze',1.9,2.9,.18,.3)
    with at(5.4,0,1.4,pi/2): 
        for d in(-2,0,2):
            with at(d,0,0): window(1.2,2)
    with at(6.9,1.5): lathe('bronze',[(1.15,0),(1.15,5.6),(1.3,5.7),(1.3,5.95),(1.1,6.0),(.8,6.7),(.3,7.0),(.3,7.7),(.45,7.8),(.45,7.95),(.001,8)],24); [lathe('gold',[(1.2,z),(1.24,z+.06),(1.2,z+.2)],24) for z in(.6,2.4,4.2)]; lathe('glow',[(1.17,3.1),(1.17,3.7)],24)
    tube('gold',[(5.4,1.5,5.2),(6.0,1.5,5.4),(6.9,1.5,5.2)],[.16]*3,8); tube('gold',[(6.9,-.0,.4),(6.9,-1.6,.6),(5.6,-3.3,1),(5.5,-3.6,3.6)],[.14]*4,8)
""".replace(',.42,0)',',0,0)',1)); finish('shop')
TOWERS=[(0,0,3.2,3)]; TW=r"""# ===== tháp xanh
for tx,ty,tr,nf in TOWERS:
    with at(tx,ty,.35,random.random()*6):
        z=0
        for f in range(nf):
            r=tr*(1-.16*f); ox=.22*f; h=2.15
            with at(ox,0,z):
                lathe('plas',[(r*.86,0),(r*.86,h)],36); lathe('plas',[(r*.8,h-.28),(r*1.02,h-.2),(r*1.08,h-.05),(r*1.08,h+.28),(r*.98,h+.32),(r*.96,h+.1),(.01,h+.1)],36)
                n=max(5,int(r*3))
                for i in range(n):
                    with at(0,0,0,2*pi*i/n+.2):
                        with at(0,-r*.865,.25): window(.62,1.35)
                for i in range(int(r*8)):
                    a=2*pi*i/int(r*8); blob((r*.97*math.cos(a),r*.97*math.sin(a),h+.32),.36,8,.7,random.choice([(.9,1.05,.85),(1.1,1.05,.75),(.78,.95,.8)]))
            z+=h
        with at(.22*nf,0,z):
            cyl('wood',0,0,0,6.2,.13,.07,8)
            for s in(-1,1):
                vs=[];uv=[]; n=8
                for i in range(n+1):
                    t=i/n; w=(1.75 if s>0 else 1.2)*(1-t*.62); b=.45*math.sin(t*pi)
                    for q in(0,.5,1): vs.append((s*(.12+w*q),b+.35*math.sin(q*pi)*(1-t*.5),.9+4.9*t-(.5*q))); uv.append((q*w/2.4*1.3,t*2))
                fs=[(i*3+q,i*3+q+1,i*3+q+4,i*3+q+3) for i in range(n) for q in(0,1)]; k='solar' if s>0 else 'sail'; put(k,vs,fs,True,uv); put(k,[(a,b-.02,c) for a,b,c in vs],[f[::-1] for f in fs],True,uv)
""".replace('.35,random.random()*6','0,0')
exec(TW); finish('tower')
TOWERS=[(0,0,2.5,3)]; exec(TW[:TW.index("        with at(.22*nf,0,z):")].replace('ox=.22*f','ox=0')); 
with at(0,0,6.45): lathe('bronze',[(1.95,0),(2.0,.15),(1.2,.9),(.5,1.5),(.12,1.9),(.1,2.4),(.001,2.45)],24)
finish('mill')
exec(r"""# ===== đa cổ thụ
with at(-17,17,.4,0,1.15):
    for i in range(9):
        a=2*pi*i/9+random.uniform(-.2,.2); r=random.uniform(1.6,2.6); tube('bark',[(r*math.cos(a),r*math.sin(a),-.4),(r*.55*math.cos(a+.15),r*.55*math.sin(a+.15),.7),(.55*math.cos(a+.4),.55*math.sin(a+.4),2.4),(.5*math.cos(a+.9),.5*math.sin(a+.9),4.2),(1.9*math.cos(a),1.9*math.sin(a),6),(3.4*math.cos(a),3.4*math.sin(a),7)],[.16,.34,.5,.42,.26,.12],7)
        tube('bark',[(2.9*math.cos(a+.3),2.9*math.sin(a+.3),-.3),(2.8*math.cos(a+.3),2.8*math.sin(a+.3),3),(2.7*math.cos(a+.3),2.7*math.sin(a+.3),6.6)],[.09,.06,.06],5); blob((3.5*math.cos(a),3.5*math.sin(a),7.3),1.9,52,1.7,(.82,.95,.78),.72)
    blob((0,0,8.8),2.6,90,1.8,(.9,1.02,.8),.7)
""".replace('at(-17,17,.4,0,1.15)','at(0,0,0,0,1)')); finish('banyan')
lathe('bronze',[(.2,0),(.16,.25),(.06,.35),(.05,2.3),(.16,2.35)],8); lathe('glow',[(.15,2.36),(.24,2.6),(.15,2.86)],8); lathe('bronze',[(.3,2.84),(.05,3.1),(.001,3.15)],8); finish('lamp')
# --- đấu trường R=12, cổng hướng +x hở 0,34 rad
g=.34; a0,a1=g,2*pi-g; pr=[(12.0,0),(12.0,2.5),(12.15,2.6),(12.5,2.6),(12.5,2.2)]
for i in range(6): r=12.5+i*.95; z=2.2+i*.55; pr+=[(r+.55,z),(r+.55,z+.55)]
pr+=[(18.2,5.5),(18.2,6.1),(18.75,6.1),(18.75,5.85),(18.45,5.7),(18.45,0)]; lathe('stone',pr,80,a0,a1,smooth=False)
lathe('gold',[(11.97,2.3),(11.93,2.36),(11.97,2.44)],80,a0,a1); lathe('plas',[(18.5,5.0),(18.62,5.1),(18.62,5.5),(18.5,5.6)],80,a0,a1)
for a in(a0,a1):
    with at(0,0,0,a): put('stone',[(r,0,z) for r,z in pr],[tuple(range(len(pr))) if a==a0 else tuple(reversed(range(len(pr))))])
for i in range(30):
    a=a0+(a1-a0)*(i+.5)/30
    with at(0,0,0,a+pi/2):
        with at(0,-18.45,0): archframe('plas',2.4,4.0,.34,.3); arch('dark',2.4,4.0,.06)
        with at(0,-11.95,0,pi): 
            if i%2: arch('dark',1.3,1.7,.04); archframe('stone',1.3,1.7,.16,.12)
    if i%2==0: blob((18.4*math.cos(a),18.4*math.sin(a),6.2),.7,12,1.2)
finish('arena')
lathe('stone',[(.62,0),(.62,.3),(.45,.45),(.38,3.9),(.55,4.1),(.62,4.3)],12); lathe('gold',[(.66,4.3),(.66,4.55),(.001,4.55)],12); finish('col')
lathe('stone',[(1.6,0),(1.6,.5),(1.4,.6),(1.25,6.4),(1.6,6.7),(1.6,7.3),(1.35,7.3)],20); disc('stone',1.4,7.2,20)
for i in range(8):
    with at(0,0,0,i*pi/4): box('stone',-.28,-1.62,7.3,.28,-1.25,7.75)
lathe('dome',[(1.5,7.9),(1.45,8.3),(1.05,8.9),(.4,9.4),(.12,9.7),(.08,10.4),(.001,10.5)],24,uvf=lambda p:(.5+p[0]/3.2,.5+p[1]/3.2)); lathe('bronze',[(1.0,7.2),(1.0,7.9)],16); lathe('glow',[(1.05,7.35),(1.05,7.8)],16); lathe('gold',[(1.30,3.4),(1.38,3.5),(1.30,3.62)],20); finish('gtower')
# --- quầy tủ đồ 7x5, cửa hướng -y
lathe('stone',[(4.6,0),(4.6,.3),(.01,.3)],36); box('plas',-3.4,1.9,.3,3.4,2.3,3.9)
for sx in(-1,1):
    box('plas',min(sx*3.4,sx*3.05),-1.6,.3,max(sx*3.4,sx*3.05),2.1,3.9)
    with at(sx*3.42,.3,1.2,sx*pi/2): window(1.2,1.9)
    for y in(-2.3,2.2): box('wood',sx*3.35-.14,y-.14,.3,sx*3.35+.14,y+.14,4.0)
box('wood',-3.6,-2.45,3.85,3.6,-2.15,4.15); box('bronze',-3.7,-2.5,4.15,3.7,2.5,4.35)
X.append(X[-1]@M.Diagonal((1.42,1,1,1))); lathe('dome',[(2.75,4.3),(2.7,4.7),(2.2,5.3),(1.3,5.8),(.001,6.0)],40,uvf=lambda p:(.5+p[0]/7.8,.5+p[1]/5.6)); lathe('gold',[(2.78,4.28),(2.86,4.4),(2.78,4.52)],40); X.pop(); lathe('gold',[(.3,5.9),(.12,6.2),(.2,6.45),(.04,6.6),(.001,7.2)],12); finish('booth')

# --- cảnh vịnh: núi đá vôi, đảo ruộng bậc thang (z=0 là mặt nước)
def karst(R,H,seed,x=0,y=0,lean=0,fol=26):
    nz,na=15,30; pf=lambda t:np.interp(t,[-.16,0,.07,.14,.55,.8,.93,1],[1.02,.84,.80,.98,.90,.68,.42,.02]); P={};vs=[]
    for i in range(nz+1):
        t=-.16+1.16*i/nz
        for j in range(na):
            a=2*pi*j/na; c,s=math.cos(a),math.sin(a); r=R*pf(t)*(1+.42*noise.noise(V((c*1.2+seed,s*1.2,t*2.2)))+.26*noise.noise(V((c*4+seed,s*4,t*1.2)))); P[i,j]=len(vs); vs.append((x+r*c+lean*t*t,y+r*s,H*t+ (.9*noise.noise(V((c*2,s*2,t*6+seed))) if 0<i<nz else 0)))
    put('rock',vs,[(P[i,j],P[i,(j+1)%na],P[i+1,(j+1)%na],P[i+1,j]) for i in range(nz) for j in range(na)],True)
    for k in range(fol):
        i=random.choices(range(5,nz+1),weights=[1,1,1.5,2,2.5,3,3,4,5,6,6])[0]; v=vs[P[i,random.randrange(na)]]; q=random.uniform(.8,1.5)*(R/6)**.5; blob((v[0],v[1],v[2]+.2),q,12,1.7*(R/6)**.4,random.choice([(.8,.98,.8),(1,1.02,.78),(.72,.9,.78)]),.8)
random.seed(21); karst(6.5,23,1.3,lean=2,fol=30); karst(3.6,11,5.1,6.5,3.5,fol=10)
with at(2.0,0,22.3):
    lathe('stone',[(2.3,-2),(2.2,.3),(.001,.3)],6,smooth=False)
    for i in range(6): cyl('wood',1.6*math.cos(i*pi/3),1.6*math.sin(i*pi/3),.3,2.7,.13,n=6)
    for k_,z_ in((2.5,2.6),(1.5,3.8)): lathe('bronze',[(k_*1.05,z_+.05),(k_*.62,z_+.4),(k_*.3,z_+.95),(.05,z_+1.3)],6,smooth=False)
    lathe('gold',[(.12,5.0),(.2,5.2),(.001,5.7)],8)
finish('karst0')
random.seed(22); karst(5.2,17,9.4,fol=24); karst(4.2,12.5,3.7,-8.2,2,fol=16); karst(2.2,5.5,7.7,4.5,-6,fol=5); finish('karst1')
random.seed(23); karst(4.4,8.5,12.2,lean=-1.2,fol=16); karst(2.0,4.2,2.9,5.6,2,fol=5); finish('karst2')
random.seed(24)
lathe('rock',[(13.6,-3),(13.2,-.2),(12.4,.5),(11.2,.75)],40,uvf=None)
for i,(r,h) in enumerate(((11.6,1.0),(9.0,2.1),(6.4,3.2),(3.9,4.3))):
    X.append(X[-1]@M.Diagonal((1,.86,1,1))); lathe('stone',[(r+.15,h-1.4),(r+.05,h),(r+.05,h+.2),(r-.25,h+.2),(r-.25,h)],48); disc('pool',r-.2,h+.04,40); X.pop()
    if i<3:
        for rr in(r-.7,r-1.35,r-2.0):
            for j in range(int(rr*4.6)):
                a=2*pi*j/int(rr*4.6)+rr; cx,cy=rr*math.cos(a),rr*.86*math.sin(a); g=random.uniform(.85,1.1); tt=(g*1.05,g*1.12,g*.7) if i%2==0 else (g*1.45,g*1.2,g*.55)
                card('grass',V((cx,cy,h)),V((math.cos(a),math.sin(a),0)),V((0,0,1)),.95,.85,lambda p:V((0,0,1)),lambda p:tt,0)
with at(0,0,4.3,-pi/2):
    disc('stone',3.6,.1,32); box('plas',-1.7,-1.2,.1,1.7,1.2,1.9); 
    with at(0,-1.2,.1): arch('wood',.9,1.5,.06)
    for s in(-1,1):
        with at(s*1.15,-1.2,.7): window(.5,.8)
    put('bronze',[(-2.2,-1.8,1.8),(2.2,-1.8,1.8),(2.2,1.8,1.8),(-2.2,1.8,1.8),(-1.5,0,3.3),(1.5,0,3.3)],[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4),(3,2,1,0)])
tree(-2.4,1.2,.8,(1,1,.95),4.3); palm(2.5,1.4,.7,4.3)
for a in range(9): b=a*.7+.3; bush(12.0*math.cos(b),11*math.sin(b),.8,.5)
finish('terrace')
for a in(0,1.05,2.1): card('flower',V((0,0,0)),V((math.cos(a),math.sin(a),0)),V((0,0,1)),.85,.85,lambda p:V((0,0,1)),lambda p:(1,1,1),0)
finish('flower')
# --- vành mai quanh đảo (R=92), chừa bãi biển
R0=91.6; pf=[(R0,-.02),(R0+1.0,.06),(R0+4.0,-.06),(R0+7.2,-.42),(R0+9.0,-1.05),(R0+9.9,-2.2),(R0+10,-4)]; ac=[0]
for i in range(1,len(pf)): ac.append(ac[-1]+math.hypot(pf[i][0]-pf[i-1][0],pf[i][1]-pf[i-1][1]))
N=45; vs=[];uv=[];fs=[]; sub=6; b0=pi*1.2; b1=pi*2.8; 
nn=int(round(N*.8))*sub   # góc trong three = -góc Blender, bãi biển đối xứng quanh pi
for j in range(nn+1):
    a=-pi*.8+1.6*pi*j/nn; f=(j%sub)/sub
    for i,(r,z) in enumerate(pf): 
        e=min(j%sub,sub-j%sub); q=1-.0 if e else .994
        vs.append((r*q*math.cos(a),r*q*math.sin(a),z-(0 if e else .10))); uv.append((j/sub/2,1-ac[i]/10.0))
L=len(pf); fs=[(j*L+i,j*L+i+1,(j+1)*L+i+1,(j+1)*L+i) for j in range(nn) for i in range(L-1)]
put('ring',vs,fs,True,uv); 
finish('ring')
# --- đầu + chèo rùa: lấy từ lưới rùa, đặt lại theo đảo thật
me=tur.data; uvl=me.uv_layers.active.data
def part(test,xf):
    ids={};vs=[];fs=[];uv=[];b=bm('turtle'); ul=b.loops.layers.uv.active; vm={}
    for p in me.polygons:
        c=p.center
        if not test(c): continue
        q=[]
        for i in p.vertices:
            if i not in vm: vm[i]=b.verts.new(xf(me.vertices[i].co))
            q.append(vm[i])
        try: f=b.faces.new(q)
        except ValueError: continue
        f.smooth=True
        for l,li in zip(f.loops,p.loop_indices): l[ul].uv=uvl[li].uv
hx=lambda v:V((91+(v.x-41.5)*1.4+15*(lambda t:t*t*(3-2*t))(max(0,min(1,(v.x-41)/11))),v.y*1.4,v.z*1.25+4.6-22*(1-(lambda t:t*t*(3-2*t))(max(0,min(1,(v.x-40)/10))))))
part(lambda c:c.x>37 and abs(c.y)<13,hx)
for s in(-1,1):
    X.append(M.Translation(hx(V((57.4,s*6.9,4.1))))@M.Diagonal((1.4,1.4,1.25,1))@M.Rotation(-s*(pi/2-.18),4,'X')@M.Rotation(.42,4,'Y')); lathe('eye',[(2.2*math.cos(t),2.05*math.sin(t)-.1) for t in[i/8*pi/2 for i in range(9)]],24,uvf=lambda p:(.5+(X[-1].inverted()@V((0,0,0))).x*0+p[0]/4.4,.5+p[1]/4.4)); X.pop()
finish('head')
def flipper(front,s,ang,name,k):   # ang: hướng trên đảo (độ, hệ Blender); đẩy gốc chèo vào dưới vành mai
    t=(lambda c:c.x>0 and c.y*s>13) if front else (lambda c:c.x<0 and c.y*s>0)
    base=V((28,s*26,0)) if front else V((-29,s*21,0)); th=math.radians(ang); d0=math.atan2(base.y,base.x); Rz=M.Rotation(th-d0,4,'Z'); o=V((104*math.cos(th),104*math.sin(th),0))
    part(t,lambda v:(lambda q:V((q.x*k+o.x,q.y*k+o.y,(v.z+6.8)*.6-.55)))(Rz@(V((v.x,v.y,0))-base))); finish(name)
flipper(True,1,75,'flipA',1.5); flipper(True,-1,-65,'flipB',1.5); flipper(False,1,125,'flipC',1.5); flipper(False,-1,-133,'flipD',1.35)
for o in OUT: o.hide_render=False
tur.select_set(True); bpy.data.objects.remove(tur)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/h/isle/kit.blend')
bpy.ops.export_scene.gltf(filepath='/tmp/h/isle/out/kit.glb',export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_image_format='AUTO',export_yup=True)
