# Dựng tranh mười ngọn núi cho Đỉnh cao tinh thông bằng Blender (bpy). Chạy: python peaks.py <thư mục ra> <tên,tên|all> [tỉ lệ cỡ] [số mẫu]
# Mỗi núi ra một ảnh PNG và một đường leo (phần trăm trên ảnh) trong paths.json. Hình núi theo dáng thật, không dùng dữ liệu hay ảnh của ai.
import bpy,sys,math,random,json,os
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
OUT,NAMES=sys.argv[1].rstrip('/')+'/',sys.argv[2]; PC=float(sys.argv[3]) if len(sys.argv)>3 else 1; SPP=int(sys.argv[4]) if len(sys.argv)>4 else 72
hx=lambda c:np.array([(int(c[i:i+2],16)/255)**2.2 for i in(1,3,5)])
def noise(x,y,sd=0):
    xi,yi=np.floor(x).astype(int),np.floor(y).astype(int); f=x-xi; g=y-yi; f=f*f*f*(f*(f*6-15)+10); g=g*g*g*(g*(g*6-15)+10)
    def h(i,j): n=(i*374761393+j*668265263+sd*1442695041)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535
    return (h(xi,yi)*(1-f)+h(xi+1,yi)*f)*(1-g)+(h(xi,yi+1)*(1-f)+h(xi+1,yi+1)*f)*g
def fbm(x,y,o=5,sd=0):
    s=0;a=.5
    for i in range(o): s=s+a*noise(x,y,sd+i); x=x*2.03+1.7; y=y*2.03-3.1; a*=.5
    return s
def ridge(x,y,o=5,sd=0):
    s=0;a=.5
    for i in range(o): n=1-np.abs(2*noise(x,y,sd+i)-1); s=s+a*n*n; x=x*2.07+1.3; y=y*2.07+4.1; a*=.5
    return s
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def smax(a,b,k): return np.log(np.exp(k*a)+np.exp(k*b))/k
R_=lambda x,y,px=0,py=0:np.hypot(x-px,y-py)
# mỗi núi: h(x,y) độ cao; m(x,y,z,dốc) màu; đỉnh (x,y); trời; nắng; cảnh gần
def col(*L): # [(trọng số, màu)] trộn lần lượt
    c=None
    for w,k in L: k=hx(k); c=(np.ones(w.shape+(3,))*k) if c is None else c*(1-w[...,None])+k*w[...,None]
    return c
one=lambda x:np.ones_like(x)
def far(x,y,a,b,sd,base=7): return a*ss(base,base+4,y)*(.35+ridge(x*.16,y*.1,5,sd))*b
M={}
def reg(n,**k): M[n]=k
def fuji(x,y): r=R_(x,y); h=6.6*np.exp(-(r/4.1)**1.05); h=np.minimum(h,5.95-.28*np.exp(-(r/.5)**2)); g=np.arctan2(y,x); return h+.16*(ridge(g*5,r*.25,4,3)-.5)*ss(.3,2,r)*np.clip(h,0,1.4)+.10*fbm(x*.8,y*.8,5,9)+far(x,y,1.2,1,31)
reg('fuji',h=fuji,m=lambda x,y,z,s:col((one(x),'#7fb35a'),(ss(.55,1.3,z+.5*fbm(x,y,4,2)),'#4f7f5b'),(ss(1.4,2.6,z+.6*fbm(x,y,4,5)),'#5d6a8a'),(ss(3.1,3.5,z+1.1*ridge(np.arctan2(y,x)*6,R_(x,y)*.3,4,7)-.55),'#ffffff')),sky=('#6fb6ee','#ffe3e6'),sun=(-38,2.9,'#fff0dc'),pro='fuji',lake=.12)
def everest(x,y): r=R_(x,y); a=np.arctan2(y,x); k=1+.28*np.cos(3*a+1.9); h=6.3*np.clip(1-(r*k/8.6),0,1)**1.18; h=h+1.35*(ridge(x*.42+2,y*.42,6,11)-.42)*ss(.15,2.2,r); h2=4.6*np.clip(1-R_(x,y,-4.9,2.6)/4.6,0,1)**1.1+.9*(ridge(x*.5,y*.5,6,4)-.4); h3=4.9*np.clip(1-R_(x,y,5,2.3)/4.9,0,1)**1.15+.9*(ridge(x*.5+4,y*.5,6,6)-.4); return np.maximum(smax(smax(h,h2,4),h3,4),.25*fbm(x*.5,y*.5,5,2))+far(x,y,3.2,1,41)+.35*ss(-5.5,-8,y)
reg('everest',h=everest,m=lambda x,y,z,s:col((one(x),'#8d8a86'),(ss(.2,1.1,z),'#6c6f7b'),(ss(1.35,.85,s+.35*fbm(x*2,y*2,4,8)-.1)*ss(.7,1.7,z+.6*fbm(x,y,4,5)),'#ffffff'),(ss(3.6,4.8,z)*ss(1.5,1.0,s),'#f4f9ff')),sky=('#2f6fc4','#cfe6fb'),sun=(-52,3.3,'#fff2df'),pro='everest')
def kili(x,y): r=R_(x*.72,y); h=5.0*np.exp(-(r/5.2)**1.7)*1.25; top=4.55+.16*fbm(x*1.2,y*1.2,4,6)-.25*np.exp(-(R_(x,y)/.9)**2); h=-smax(-h,-top,5); return h+.3*(ridge(np.arctan2(y,x)*4,r*.3,4,3)-.5)*ss(1.4,3.4,r)*ss(.3,1.4,h)+.10*fbm(x,y,5,2)+far(x,y,.6,1,13)
reg('kilimanjaro',h=kili,m=lambda x,y,z,s:col((one(x),'#d9b55c'),(ss(.5,.95,z+.4*fbm(x,y,4,2)),'#7d9a4c'),(ss(1.5,2.3,z+.4*fbm(x,y,4,5)),'#8a7460'),(ss(3.7,4.1,z+1.0*(ridge(np.arctan2(y,x)*5,R_(x,y)*.4,4,5)-.45)),'#ffffff')),sky=('#f0955a','#ffe2a8'),sun=(-60,3.2,'#ffcf96'),pro='kili')
fans_p=[(-4.6,1.4,3.6,4.6),(4.3,1.0,3.9,4.8),(-2.1,2.4,4.4,4.4),(2.3,2.8,4.2,4.6)]
def fansi(x,y):
    h=5.5*np.clip(1-R_(x*.95,y)/7.2,0,1)**1.2
    for px,py,a,w in fans_p: h=smax(h,a*np.clip(1-R_(x,y,px,py)/w,0,1)**1.15,4.5)
    t=.34; q=np.maximum(h+.9*(ridge(x*.34,y*.34,6,21)-.42)*ss(.2,2.4,R_(x,y)),.16*fbm(x*.6,y*.6,4,3)); w=ss(-1.6,-4.2,y)*ss(1.6,.7,q); st=.11; return q*(1-w)+(np.floor(q/st)+ss(.72,1,(q/st)%1))*st*w+far(x,y,3.0,1,23)
reg('fansipan',h=fansi,m=lambda x,y,z,s:col((one(x),'#c9cf52'),(ss(.35,.5,(z/.11)%1)*ss(1.5,.8,z),'#8fbf45'),(ss(.7,1.2,z+.4*fbm(x,y,4,2)),'#3f8049'),(ss(2.2,3.6,z+.5*fbm(x,y,4,5)),'#4d7f6a'),(ss(1.35,2.0,s)*ss(2.6,4,z),'#8f8d84'),(ss(4.7,5.2,z),'#9db08a')),sky=('#7cc0ea','#fff1d2'),sun=(-45,2.7,'#fff0cf'),pro='fansi')
def badden(x,y): r=R_(x,y); h=5.0*np.exp(-(r/3.5)**1.5); h2=2.2*np.exp(-(R_(x,y,3.6,.8)/2.0)**1.7); h3=1.6*np.exp(-(R_(x,y,-3.9,1)/1.9)**1.7); return smax(smax(h,h2,5),h3,5)-.2+.55*(ridge(x*.5,y*.5,5,14)-.45)*ss(.2,1.2,h)+.03*fbm(x,y,4,2)+far(x,y,.5,1,3)
reg('badden',h=badden,m=lambda x,y,z,s:col((one(x),'#b6d451'),(((np.floor(x*1.1+.3*y)+np.floor(y*1.3))%2)*ss(.35,.2,z),'#8dc24a'),(((np.floor(x*1.1+.3*y)%3)==0)*ss(.35,.2,z),'#e3d05c'),(ss(.25,.6,z),'#4e9a46'),(ss(1.2,3,z+.5*fbm(x,y,4,5)),'#3b7f43'),(ss(1.6,2.2,s),'#9a958a')),sky=('#5db4ee','#fff3d9'),sun=(-35,3.0,'#fff1d4'),pro='badden')
def matter(x,y):
    px=x-.16*np.clip(3,0,3); a=.62; u=(x*math.cos(a)+y*math.sin(a)); v=(-x*math.sin(a)+y*math.cos(a)); d=np.maximum(np.abs(u),np.abs(v)*1.05); h=6.6-2.25*d**.86*1.28; base=1.5*np.exp(-(R_(x,y)/5.5)**2)+.9*(ridge(x*.3,y*.3,5,8)); s1=3.0*np.clip(1-R_(x,y,-5.3,2.4)/3.9,0,1)+.6*(ridge(x*.6,y*.6,5,3)-.4); s2=3.3*np.clip(1-R_(x,y,5.3,2.8)/4,0,1)+.6*(ridge(x*.6+3,y*.6,5,5)-.4); return smax(smax(smax(h+.55*(ridge(x*.9,y*.9,6,17)-.45)*ss(.1,1,d),base,3.2),s1,4),s2,4)+far(x,y,2.6,1,51)-.35
reg('matterhorn',h=matter,m=lambda x,y,z,s:col((one(x),'#7cbf55'),(ss(1.0,1.6,z+.4*fbm(x,y,4,2)),'#6f8f5e'),(ss(1.5,2.1,z+.4*fbm(x,y,4,5)),'#7d7974'),(ss(1.75,1.2,s+.5*fbm(x*2.4,y*2.4,4,8)-.2)*ss(1.8,2.6,z+.5*fbm(x,y,4,9)),'#ffffff')),sky=('#3f8fdd','#dff0ff'),sun=(-50,3.3,'#fff1dd'),pro='matter')
def denali(x,y): h=5.9*np.clip(1-R_(x*.72,y)/7.2,0,1)**.95; h=smax(h,5.0*np.clip(1-R_(x*.8,y,-2.2,.9)/5.4,0,1),5); h=smax(h,4.1*np.clip(1-R_(x,y,4.8,1.8)/4.6,0,1),5); return np.maximum(h+1.0*(ridge(x*.38,y*.38,6,27)-.42)*ss(.2,2.4,R_(x,y)),.2*fbm(x*.5,y*.5,4,1))+far(x,y,2.4,1,61)
reg('denali',h=denali,m=lambda x,y,z,s:col((one(x),'#dfeaf4'),(ss(.25,.6,fbm(x*1.3,y*1.3,4,2))*ss(.9,.3,z),'#9fb7a4'),(ss(1.15,1.75,s),'#6a7488'),(ss(.9,1.8,z)*ss(1.5,1.0,s),'#ffffff')),sky=('#16285c','#7fd0c4'),sun=(-42,1.9,'#cfe0ff'),pro='denali',night=1)
def acon(x,y): h=5.8*np.clip(1-R_(x*.8,y)/7.4,0,1)**1.05; h=smax(h,4.3*np.clip(1-R_(x,y,3.4,1.2)/4.7,0,1),5); h=smax(h,3.6*np.clip(1-R_(x,y,-4.8,1.6)/4.3,0,1),5); q=h+.95*(ridge(x*.4,y*.4,6,33)-.42)*ss(.2,2.2,R_(x,y)); return np.maximum(q+.05*np.sin(q*9),.25*fbm(x*.5,y*.5,5,4))+far(x,y,2.2,1,71)
reg('aconcagua',h=acon,m=lambda x,y,z,s:col((one(x),'#d99a5f'),(.5+.5*np.sin(z*11+2*fbm(x,y,3,2)),'#b56a46'),(ss(1.6,2.8,z),'#8f5a4c'),(ss(.5,1,np.sin(z*7+3*fbm(x,y,3,6)))*ss(1,2,z),'#a98273'),(ss(3.5,4.3,z+.9*(ridge(x*.8,y*.8,4,5)-.4))*ss(1.9,1.2,s),'#ffffff')),sky=('#4aa0df','#ffe0bd'),sun=(-55,3.3,'#ffe6c4'),pro='acon')
def ban(x,y): w=np.maximum(np.abs(x)/5.2,np.abs(y-.9)/2.5)+.16*(ridge(x*.7,y*.7,5,3)-.5); h=4.1*ss(1.18,.9,w); slope=1.7*np.clip(1-(w-1)/1.0,0,1)**1.3; d=3.0*np.exp(-(R_(x,y,-7.2,.2)/1.35)**2); l=2.3*np.exp(-(R_(x,y,7.4,-.4)/1.5)**2); return smax(smax(smax(h+.1*fbm(x*2,y*2,4,8)*ss(1,2,h),slope,5),d,5),l,5)-.28+.22*fbm(x,y,4,2)*ss(-5,-3,y)-1.0*ss(-3.6,-5.0,y)
reg('ban',h=ban,m=lambda x,y,z,s:col((one(x),'#7fae57'),(ss(.9,1.5,z+.3*fbm(x,y,4,2)),'#5f8f55'),(ss(1.3,2.2,s)*ss(1.2,1.9,z),'#a39a8c'),(ss(.5,1,np.sin(z*13))*ss(1.6,2.4,s),'#837b70'),(ss(.22,.05,z),'#f2ddb0')),sky=('#4fb0ea','#fdf2da'),sun=(-40,3.2,'#fff3dd'),pro='ban',sea=-.06,path=(.0,-.15))
def vesu(x,y): r=R_(x,y); h=5.2*np.exp(-(r/3.5)**1.25); h=np.minimum(h,4.5+.1*np.sin(np.arctan2(y,x)*5))-.5*np.exp(-(r/.55)**2); s=3.5*np.exp(-((R_(x,y,-.6,.6)-3.1)/1.0)**2)*ss(-.5,1.6,y-.25*x); return smax(h,s,5)-.35+.45*(ridge(np.arctan2(y,x)*3.4,r*.3,5,3)-.5)*ss(.6,2.2,r)*ss(.2,1.2,h)+.16*fbm(x,y,4,2)-.9*ss(-3.9,-5.2,y)
reg('vesuvius',h=vesu,m=lambda x,y,z,s:col((one(x),'#86b553'),(ss(.9,1.7,z+.5*fbm(x,y,4,2)),'#5f7f4a'),(ss(1.7,2.7,z+.6*fbm(x,y,4,5)),'#7a5648'),(ss(3.0,3.9,z+.4*fbm(x*2,y*2,4,7)),'#5a4243'),(ss(.25,.08,z),'#e8cf9c')),sky=('#f08a5f','#ffe0a6'),sun=(-62,3.1,'#ffd09a'),pro='vesu',sea=-.06,smoke=1)
# ---------- dựng cảnh ----------
def mat(n,c,rough=.85,em=0,vc=False,bump=0):
    k=f'{n}{c}{em}'; m=bpy.data.materials.get(k)
    if m: return m
    m=bpy.data.materials.new(k); m.use_nodes=True; N=m.node_tree; b=N.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.2
    if vc: v=N.nodes.new('ShaderNodeVertexColor'); v.layer_name='c'; N.links.new(v.outputs[0],b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=(*hx(c),1)
    if em: b.inputs['Emission Color'].default_value=(*hx(c),1); b.inputs['Emission Strength'].default_value=em
    if bump: t=N.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; t.inputs['Detail'].default_value=8; q=N.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value=bump; q.inputs['Distance'].default_value=.08; N.links.new(t.outputs[0],q.inputs['Height']); N.links.new(q.outputs[0],b.inputs['Normal'])
    return m
def mesh(n,V,F,ms,smooth=True,C=None):
    me=bpy.data.meshes.new(n); me.from_pydata(V,[],F); [me.materials.append(m) for m in ms]
    if C is not None: a=me.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons)); return me
def put(me,loc,sc=1,rz=0,rot=None): o=bpy.data.objects.new(me.name,me); S.collection.objects.link(o); o.location=loc; o.scale=(sc,)*3 if not hasattr(sc,'__len__') else sc; o.rotation_euler=rot or (0,0,rz); return o
def lathe(P,n=10,jit=0,sd=1): # xoay hồ sơ (bán kính, cao) quanh trục z
    R=random.Random(sd); V=[];F=[]
    for r,z in P:
        for i in range(n): a=i/n*math.tau; k=1+(R.random()-.5)*jit; V.append((r*k*math.cos(a),r*k*math.sin(a),z+(R.random()-.5)*jit*.12))
    for j in range(len(P)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    return V,F
def join(parts,n): # [(V,F,vật liệu)] thành một lưới
    V=[];F=[];I=[];ms=[]
    for v,f,m in parts:
        b=len(V); V+=v; F+=[tuple(i+b for i in q) for q in f]; 
        if m not in ms: ms.append(m)
        I+=[ms.index(m)]*len(f)
    me=mesh(n,V,F,ms); me.polygons.foreach_set('material_index',I); return me
def blob(r,c,sd=0,sq=1,j=.22):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=3,radius=1); V=[]; 
    for v in b.verts: p=v.co; k=1+j*(float(fbm(np.array(p.x*1.6+sd*3.1+9),np.array(p.y*1.6+p.z*1.9+5),3,sd))-.45)*2; V.append((c[0]+p.x*r*k,c[1]+p.y*r*k,c[2]+p.z*r*k*sq))
    F=[tuple(v.index for v in f.verts) for f in b.faces]; b.free(); return V,F
def box(x0,y0,z0,x1,y1,z1): return [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def roof(w,d,z,h,o=.1): a=w/2+o;b=d/2+o; return [(-a,-b,z),(a,-b,z),(a,b,z),(-a,b,z),(-a,0,z+h),(a,0,z+h)],[(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5),(0,3,2,1)]
T={}
def trees():
    br=mat('go','#7a4d2e')
    def pine(k,c,snow=0):
        P=[(*lathe([(.05,0),(.045,.25)],8),br)]
        for i in range(4): z=.16+i*.21; r=.30-.062*i; P.append((*lathe([(.02,z+.03),(r,z),(r*.55,z+.16),(.015,z+.34)],14,.24,i+3),mat('la',c)))
        if snow:
            for i in range(4): z=.20+i*.21; r=.25-.055*i; P.append((*lathe([(r,z),(r*.5,z+.16),(.01,z+.33)],14,.3,i+9),mat('tuyet','#ffffff')))
        T[k]=join(P,k)
    pine('thong','#2f6b45'); pine('thong2','#3f7f4b'); pine('thongt','#3a6658',1)
    def la(k,cs,sq=.85): T[k]=join([(*lathe([(.06,0),(.05,.4)],8),br)]+[(*blob(r,c,i+len(k),sq),mat('la',cs[i%len(cs)])) for i,(r,c) in enumerate([(.26,(0,0,.56)),(.20,(.2,.05,.46)),(.19,(-.19,.04,.48)),(.17,(.05,-.13,.72)),(.15,(-.1,.05,.78))])],k)
    la('cay',['#5fa84a','#77bd55']); la('cay2',['#4b9455','#5fa860']); la('dao',['#ffb3cd','#ffd0e0','#ff9fc0']); 
    T['keo']=join([(*lathe([(.05,0),(.035,.5),(.03,.72)],8),br)]+[(*blob(r,c,i+30,.2,.3),mat('la',x)) for i,(r,c,x) in enumerate([(.44,(0,0,.78),'#7f9a3e'),(.27,(.27,.05,.70),'#93ad48'),(.25,(-.28,0,.72),'#718c38')])],'keo')
    T['o']=join([(*lathe([(.045,0),(.035,.85)],8),br)]+[(*blob(r,c,i+50,.34,.25),mat('la',x)) for i,(r,c,x) in enumerate([(.34,(0,0,.95),'#3f7a46'),(.22,(.22,0,.9),'#4f8c50'),(.2,(-.22,.03,.92),'#376e40')])],'o')
    V=[];F=[]
    for i in range(9):
        a=i/9*math.tau; pts=[(t*.5,.86+.22*math.sin(t*2.4)-.34*t*t) for t in np.linspace(0,1,7)]; b=len(V)
        for j,(r,z) in enumerate(pts): w=.075*math.sin(math.pi*min(1,.15+j/6.4)); V+=[(r*math.cos(a)-w*math.sin(a),r*math.sin(a)+w*math.cos(a),z-.03),(r*math.cos(a),r*math.sin(a),z+.02),(r*math.cos(a)+w*math.sin(a),r*math.sin(a)-w*math.cos(a),z-.03)]
        for j in range(6): F+=[(b+j*3,b+j*3+3,b+j*3+4,b+j*3+1),(b+j*3+1,b+j*3+4,b+j*3+5,b+j*3+2)]
    T['co']=join([(*lathe([(.05,0),(.035,.45),(.032,.9)],8,.12),br),(V,F,mat('la','#4f9a48'))],'co')
    T['xr']=join([(*lathe([(.07,0),(.085,.3),(.08,.62),(.03,.72)],12),mat('la','#5f8f55')),(*lathe([(.045,.0),(.05,.16),(.02,.22)],10),mat('la','#5f8f55'))],'xr')
    T['da']=join([(*blob(.2,(0,0,.06),7,.7,.4),mat('da','#8f8a84'))],'da')
def house(w,d,h,rh,wall,rf,nm): 
    P=[(*box(-w/2,-d/2,0,w/2,d/2,h),mat('tuong',wall)),(*roof(w,d,h,rh,.09),mat('mai',rf))]
    for x in np.linspace(-w*.3,w*.3,3): P.append((*box(x-.035,-d/2-.012,h*.45,x+.035,-d/2,h*.78),mat('den','#ffd98a',.5,1.2)))
    me=join(P,nm); me.polygons.foreach_set('use_smooth',[False]*len(me.polygons)); return me
def pagoda(): # chùa năm tầng, mái cong
    P=[]; z=0
    for i in range(5): w=.34-.045*i; P.append((*box(-w,-w,z,w,w,z+.26),mat('tuong','#fbeede'))); P.append((*box(-w-.012,-w-.012,z+.02,w+.012,w+.012,z+.05),mat('do','#c8402f'))); P.append((*lathe([(w*2.15,z+.24),(w*1.5,z+.30),(w*.9,z+.42)],4),mat('mai','#3c4654'))); z+=.38
    P.append((*lathe([(.03,z),(.02,z+.4)],8),mat('vang','#e9b84a'))); me=join(P,'thap'); return me
def cloud(x,y,z,s,sd,fl=.5,a=1):
    R=random.Random(sd); me=join([(*blob(R.uniform(.45,.85),(R.uniform(-1.3,1.3),R.uniform(-.25,.25),R.uniform(-.1,.28)),sd*7+i,.72,.18),mat('may','#ffffff',1,.28)) for i in range(7)],'may'); o=put(me,(x,y,z),(s,s*.7,s*fl)); return o
def build(n):
    global S; bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; D=M[n]; R=random.Random(len(n)*7+3); T.clear(); trees(); night=D.get('night')
    st=.034; X=np.concatenate([np.arange(-20,-11,st*3),np.arange(-11,11,st),np.arange(11,20.1,st*3)]); Y=np.concatenate([np.arange(-13,-9,st*2),np.arange(-9,5,st),np.arange(5,15,st*2.4)]); x,y=np.meshgrid(X,Y); H=D['h']; z=H(x,y); e=.03; sl=np.hypot((H(x+e,y)-H(x-e,y))/(2*e),(H(x,y+e)-H(x,y-e))/(2*e)); c=np.clip(D['m'](x,y,z,sl),0,1)
    # đường leo: với mỗi độ cao, đi từ đỉnh ra theo hướng đang rẽ tới khi gặp độ cao đó
    px,py=D.get('path',(0,0)); top=float(H(np.array(px),np.array(py))); z0=.16; rr=np.arange(0,9,.02); P=[]; ZZ=6
    for t in np.linspace(0,1,420):
        ph=t*ZZ; tri=2*abs(2*((ph/2+.25)%1)-1)-1; tri=math.sin(tri*math.pi/2)*.35+tri*.65; A=(.80*(1-t)+.42*t)*tri; dx,dy=math.sin(A),-math.cos(A); hh=H(px+rr*dx,py+rr*dy); w=z0+(top-z0)*t; k=np.argmax(hh<w) if (hh<w).any() else len(rr)-1; P.append((px+rr[k]*dx,py+rr[k]*dy,float(hh[k])))
    P=np.array(P); 
    for _ in range(10): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    P[:,2]=H(P[:,0],P[:,1]); d=np.full(x.shape,9.); 
    for i in range(0,len(P)-1): 
        a,b=P[i],P[i+1]; mk=(np.abs(x-(a[0]+b[0])/2)<.5)&(np.abs(y-(a[1]+b[1])/2)<.5)&(np.abs(z-(a[2]+b[2])/2)<.5); ux,uy=b[0]-a[0],b[1]-a[1]; L=ux*ux+uy*uy+1e-9; tt=np.clip(((x[mk]-a[0])*ux+(y[mk]-a[1])*uy)/L,0,1); d[mk]=np.minimum(d[mk],np.sqrt((x[mk]-a[0]-tt*ux)**2+(y[mk]-a[1]-tt*uy)**2+(.9*(z[mk]-a[2]-tt*(b[2]-a[2])))**2))
    w=ss(.115,.07,d)[...,None]; ed=ss(.16,.11,d)[...,None]*.5; c=c*(1-ed)+hx('#6e5b45')*ed; c=c*(1-w)+hx('#ffe9b8')*w; z=z-.03*w[...,0]
    nx,ny=len(X),len(Y); V=np.stack([x,y,z],-1).reshape(-1,3); I=np.arange(nx*ny).reshape(ny,nx); F=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
    me=bpy.data.meshes.new('nui'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); a=me.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([c.reshape(-1,3),np.ones((len(V),1))],1).astype(np.float32).ravel()); me.materials.append(mat('dat','#ffffff',.95,0,True,.35)); S.collection.objects.link(bpy.data.objects.new('nui',me))
    hz=lambda a,b: float(H(np.array(float(a)),np.array(float(b)))); near=lambda a,b: float(np.min(np.hypot(P[:,0]-a,P[:,1]-b)))
    def scatter(ks,N,f,lo,hi,sc=(.5,.8),ymax=3,gap=.32):
        L=[];tr=0
        while len(L)<N and tr<N*60:
            tr+=1; a,b=R.uniform(-11,11),R.uniform(-8.5,ymax); q=hz(a,b)
            if q<lo or q>hi or near(a,b)<.34 or not f(a,b,q) or any((a-u)**2+(b-v)**2<gap*gap for u,v in L): continue
            L.append((a,b)); put(T[R.choice(ks)],(a,b,q-.03),R.uniform(*sc),R.uniform(0,6.28))
    ok=lambda a,b,q:True; gr=lambda a,b,q: float(fbm(np.array(a*.5+7),np.array(b*.5),3,3))>.47; p=D['pro']
    if p=='fuji': scatter(['dao'],46,lambda a,b,q:abs(a)>1.6 or b<-6.3,.02,1.0,(.85,1.25),-3.4,.6); scatter(['thong2','cay2'],210,gr,.35,2.2,(.35,.55),2,.24); put(pagoda(),(-5.3,-5.6,hz(-5.3,-5.6)),.92,.5)
    if p=='everest':
        scatter(['da'],70,ok,.05,1.5,(.4,1.2),1); cs=['#3b73d1','#ffffff','#e2453c','#3fa35a','#f5c33b']
        for (a0,b0),(a1,b1) in[((-6.6,-6.2),(-1.7,-7.2)),((2.1,-7.1),(7,-5.9))]:
            A=Vector((a0,b0,hz(a0,b0)+1.25));B=Vector((a1,b1,hz(a1,b1)+1.15)); [put(join([(*lathe([(.03,0),(.03,1.3)],8),mat('go','#7a4d2e'))],'cot'),(q.x,q.y,q.z-1.3)) for q in(A,B)]
            for i in range(17): t=(i+.5)/17; q=A.lerp(B,t); q.z-=.55*math.sin(math.pi*t); put(mesh('co',[(-.11,0,0),(.11,0,0),(.11,.02,-.2),(-.11,.02,-.2)],[(0,1,2,3)],[mat('vai',cs[i%5],.9)]),q,1,0,(R.uniform(-.35,.35),0,R.uniform(-.1,.1)))
        put(join([(*box(-.5,-.5,0,.5,.5,.16),mat('trang','#f6f1e6')),(*lathe([(.42,.16),(.46,.3),(.36,.5),(.14,.62)],20),mat('trang','#f6f1e6')),(*box(-.12,-.12,.6,.12,.12,.78),mat('vang','#e9b84a')),(*lathe([(.12,.78),(.02,1.15)],12),mat('vang','#e9b84a'))],'thapn'),(-4.3,-5.7,hz(-4.3,-5.7)),.95)
    if p=='kili': scatter(['keo'],26,ok,.0,.75,(.8,1.45),0,.9); scatter(['cay2'],110,gr,.8,1.9,(.3,.5),2,.25); scatter(['da'],20,ok,0,.6,(.3,.7),-2)
    if p=='fansi':
        scatter(['thong','thong2','cay2'],330,gr,.95,3.3,(.3,.5),2.5,.2); wl=house(.5,.34,.26,.24,'#c79a63','#7a5a3c','nhas'); [put(wl,(a,b,hz(a,b)),.95,rz) for a,b,rz in((-5.1,-4.9,.3),(-4.3,-5.3,-.2),(4.6,-5.0,.2),(5.4,-4.5,-.4))]
        A=Vector((7.4,-4.6,hz(7.4,-4.6)+.6));B=Vector((1.2,.6,hz(1.2,.6)+.5)); cv=bpy.data.curves.new('cap','CURVE'); cv.dimensions='3D'; cv.bevel_depth=.012; sp=cv.splines.new('POLY'); sp.points.add(20)
        for i in range(21): q=A.lerp(B,i/20); q.z-=.35*math.sin(math.pi*i/20); sp.points[i].co=(*q,1)
        cv.materials.append(mat('cap','#3a3f4a')); S.collection.objects.link(bpy.data.objects.new('cap',cv))
        for t in(.18,.42,.66): q=A.lerp(B,t); q.z-=.35*math.sin(math.pi*t); put(join([(*box(-.13,-.1,-.34,.13,.1,-.12),mat('cabin','#e2453c',.4)),(*box(-.01,-.01,-.12,.01,.01,0),mat('cap','#3a3f4a'))],'cabin'),q,1.25,.6)
    if p=='badden':
        scatter(['co'],26,lambda a,b,q:abs(a)>1.4,-.4,.35,(1.0,1.5),-1,.7); scatter(['cay','cay2'],300,gr,.4,4.2,(.28,.46),2.5,.2); [put(house(.6,.38,.3,.24,'#fff3d6','#c8553d','nhab'),(a,b,hz(a,b)),1,rz) for a,b,rz in((-4.6,-5.2,.3),(4.2,-5.6,-.2))]; put(house(.34,.24,.16,.2,'#ffe7a8','#c8402f','chua'),(.55,-1.55,hz(.55,-1.55)),1.3)
    if p=='matter': scatter(['thong','thong2'],190,lambda a,b,q:gr(a,b,q) and (abs(a)>1.5 or b<-6.6),.0,1.5,(.5,.95),1.5,.3); ch=house(.66,.5,.3,.3,'#a86f42','#5b3a28','chalet'); [put(ch,(a,b,hz(a,b)),1.15,rz) for a,b,rz in((-4.7,-5.3,.35),(-3.6,-6.1,-.15),(4.3,-5.4,-.3),(5.6,-5.9,.2))]
    if p=='denali': scatter(['thongt'],130,lambda a,b,q:abs(a)>1.2 or b<-6.9,-.2,.6,(.7,1.35),-2.2,.42); lg=house(.7,.46,.28,.34,'#8a5a36','#eef4fb','cabin'); put(lg,(-4.2,-5.7,hz(-4.2,-5.7)),1.25,.3)
    if p=='acon': scatter(['xr'],34,ok,.0,.7,(.7,1.5),-1.5,.5); scatter(['da'],80,ok,0,1.6,(.4,1.3),0); put(house(.56,.4,.28,.16,'#f1d3a2','#b5533c','nhaa'),(4.5,-5.4,hz(4.5,-5.4)),1.1,-.3)
    if p=='ban': scatter(['o','cay2'],120,gr,.1,1.5,(.5,.85),2,.3); hs=[house(.36,.3,.26,.14,c,'#c8553d','n'+c) for c in('#fff6e2','#ffd9a8','#cfe6f2','#f7c5b0')]; [put(R.choice(hs),(a,b,hz(a,b)),.9,R.uniform(-.3,.3)) for a,b in((R.uniform(-8,8),R.uniform(-4.4,-3.1)) for _ in range(70)) if hz(a,b)>.05 and near(a,b)>.4]
    if p=='vesu': scatter(['o','cay2'],130,gr,.1,1.6,(.5,.95),2,.32); hs=[house(.4,.32,.28,.14,c,'#c0583c','v'+c) for c in('#fff0d2','#ffd59c','#f4b58e')]; [put(R.choice(hs),(a,b,hz(a,b)),.9,R.uniform(-.3,.3)) for a,b in((R.uniform(-8,8),R.uniform(-4.3,-2.9)) for _ in range(46)) if hz(a,b)>.05 and near(a,b)>.4]
    sea=D.get('sea',D.get('lake'))
    if sea is not None: wm=mat('nuoc','#2f93b8' if D.get('sea') is not None else '#5f9fd0',.08); put(mesh('nuoc',[(-60,-20,sea),(60,-20,sea),(60,60,sea),(-60,60,sea)],[(0,1,2,3)],[wm]),(0,0,0)) if D.get('sea') is not None else put(mesh('nuoc',[(-60,-30,0),(60,-30,0),(60,-7.2,0),(-60,-7.2,0)],[(0,1,2,3)],[wm]),(0,0,sea))
    if D.get('sea') is not None:
        for a,b in((-5,-7),(5.6,-7.6),(8,-5.9)): put(join([(*box(-.3,-.1,0,.3,.1,.1),mat('thuyen','#7a4327')),([(0,0,.1),(.3,0,.16),(0,0,.95)],[(0,1,2)],mat('buom','#fff6e6')),([(-.03,0,.1),(-.26,0,.16),(-.03,0,.75)],[(0,1,2)],mat('buom','#ffcf8a'))],'thuyen'),(a,b,-.06),1.15,R.uniform(-.4,.4))
    if not night: [cloud(a,b,c,s,i+len(n),.95) for i,(a,b,c,s) in enumerate([(-7.6,5,5.2,1.15),(-10.4,8,7.4,1.5),(6.9,5,6.4,1.2),(10.6,9,4.8,1.4),(3.2,11,8.3,1.3),(-3.8,10,8.6,1.0)])]
    if D.get('smoke'): 
        for i in range(5): me=join([(*blob(.34+.17*i,(0,0,0),i+60,.8,.3),mat('khoi',['#fff0e2','#f2ddd2'][i%2],1,.15))],'khoi'); put(me,(.2*i+.1*i*i,.2,4.75+.52*i),1)
    # trời, nắng, máy ảnh
    W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; N=W.node_tree; bg=N.nodes['Background']; tc=N.nodes.new('ShaderNodeTexCoord'); sp=N.nodes.new('ShaderNodeSeparateXYZ'); rp=N.nodes.new('ShaderNodeValToRGB'); N.links.new(tc.outputs['Generated'],sp.inputs[0]); mp=N.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-.02; mp.inputs[2].default_value=.25; N.links.new(sp.outputs['Z'],mp.inputs[0]); N.links.new(mp.outputs[0],rp.inputs[0]); rp.color_ramp.elements[0].color=(*hx(D['sky'][1]),1); rp.color_ramp.elements[1].color=(*hx(D['sky'][0]),1); N.links.new(rp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0 if not night else .75
    if night:
        for i in range(230): a,b=R.uniform(-22,22),R.uniform(5.2,17); put(mesh('sao',[(-.5,0,0),(0,0,.5),(.5,0,0),(0,0,-.5)],[(0,1,2,3)],[mat('sao','#ffffff',1,3)]),(a,24,b),R.uniform(.04,.12))
        for k,(c1,z1) in enumerate([('#58ffc0',8.2),('#4fd8ff',9.7),('#9b7bff',11.0)]):
            V=[];F=[]; m=bpy.data.materials.new('cq%d'%k); m.use_nodes=True; n3=m.node_tree; n3.nodes.clear(); ou=n3.nodes.new('ShaderNodeOutputMaterial'); em=n3.nodes.new('ShaderNodeEmission'); tr=n3.nodes.new('ShaderNodeBsdfTransparent'); mx=n3.nodes.new('ShaderNodeMixShader'); vc=n3.nodes.new('ShaderNodeVertexColor'); vc.layer_name='c'; em.inputs[0].default_value=(*hx(c1),1); em.inputs[1].default_value=1.5; n3.links.new(vc.outputs[0],mx.inputs[0]); n3.links.new(tr.outputs[0],mx.inputs[1]); n3.links.new(em.outputs[0],mx.inputs[2]); n3.links.new(mx.outputs[0],ou.inputs[0]); Cc=[]
            for i in range(141):
                u=i/140*44-22; yy=22+1.5*math.sin(u*.28+k*2); zz=z1+1.1*math.sin(u*.21+k*1.4)+.3*math.sin(u*.9+k); hh=2.6+1.2*math.sin(u*.37+k); al=.55*(.45+.55*float(noise(np.array(u*1.6+k*9),np.array(3.1),k)))*max(0,1-(u/22)**2)
                for j,(f,g) in enumerate([(0,0),(.12,1),(1,0)]): V.append((u,yy,zz+f*hh)); Cc.append([al*g]*3)
                if i<140: q=i*3; F+=[(q,q+3,q+4,q+1),(q+1,q+4,q+5,q+2)]
            put(mesh('cq',V,F,[m],True,np.array(Cc)),(0,0,0))
    sn=D['sun']; L=bpy.data.lights.new('s','SUN'); o=bpy.data.objects.new('s',L); S.collection.objects.link(o); o.rotation_euler=(math.radians(50),0,math.radians(sn[0])); L.energy=sn[1]; L.color=[x for x in hx(sn[2])**.6]; L.angle=.03
    cm=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cm); S.collection.objects.link(cam); S.camera=cam; cam.location=(0,-20,3.9); cam.rotation_euler=(Vector((0,0,3.05))-cam.location).to_track_quat('-Z','Y').to_euler(); cm.lens=38.5
    S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.max_bounces=4; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.resolution_x=int(1920*PC); S.render.resolution_y=int(1080*PC); S.render.filepath=OUT+n+'.png'
    bpy.context.view_layer.update(); Q=[world_to_camera_view(S,cam,Vector(P[i])) for i in range(0,420,7)]+[world_to_camera_view(S,cam,Vector(P[-1]))]; f=OUT+'paths.json'; J=json.load(open(f)) if os.path.exists(f) else {}; J[n]=[[round(q.x*100,2),round((1-q.y)*100,2)] for q in Q]; json.dump(J,open(f,'w')); bpy.ops.render.render(write_still=True)
if __name__=='__main__':
  for n in(list(M) if NAMES=='all' else NAMES.split(',')): build(n); print('XONG',n,flush=True)
