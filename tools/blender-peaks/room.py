# Phòng máy bí mật (nền của trò Hacker) và các vật rời nền trong suốt. python room.py <thư mục ra> <phong|vat|tên vật,…> [tỉ lệ] [số mẫu]
import sys,os; A=sys.argv[:]; sys.argv=[A[0],'/tmp','all']; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import peaks as K, bpy, math, random
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
OUT,JOB=A[1].rstrip('/')+'/',A[2]; PC=float(A[3]) if len(A)>3 else 1; SPP=int(A[4]) if len(A)>4 else 96; hx=K.hx
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True); K.S=bpy.context.scene; K.T.clear()
def M(c,r=.5,em=0,me=0): m=K.mat('p',c,r,em); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=me; m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.45; return m
def done(o,c,r,em,bv,me,rot,loc):
    if bv: q=o.modifiers.new('b','BEVEL'); q.width=bv; q.segments=5; q.limit_method='ANGLE'
    bpy.ops.object.shade_smooth(); o.data.materials.append(M(c,r,em,me)); o.location=loc; o.rotation_euler=rot; return o
def box(sz,loc,c,r=.5,em=0,bv=.04,rot=(0,0,0),me=0): bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=sz; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return done(o,c,r,em,min(bv,min(sz)*.49),me,rot,loc)
def cyl(ra,h,loc,c,r=.5,em=0,bv=.03,rot=(0,0,0),r2=None,me=0,n=48): bpy.ops.mesh.primitive_cone_add(radius1=ra,radius2=ra if r2 is None else r2,depth=h,vertices=n); return done(bpy.context.object,c,r,em,bv,me,rot,loc)
def ball(ra,loc,c,r=.5,em=0,sc=(1,1,1),me=0): bpy.ops.mesh.primitive_uv_sphere_add(radius=ra,segments=40,ring_count=24); o=bpy.context.object; o.scale=sc; return done(o,c,r,em,0,me,(0,0,0),loc)
def tor(R,ra,loc,c,rot=(0,0,0),r=.4,me=0): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=ra,major_segments=64,minor_segments=20); return done(bpy.context.object,c,r,0,0,me,rot,loc)
def prism(P,d,loc,c,r=.5,bv=.03,em=0,rot=(0,0,0)): # đa giác phẳng đứng (x,z) kéo dày theo y
    n=len(P); V=[(x,-d/2,z) for x,z in P]+[(x,d/2,z) for x,z in P]; F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]; me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); o=bpy.data.objects.new('p',me); K.S.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); return done(o,c,r,em,bv,0,rot,loc)
def area(loc,tgt,sz,e,c): L=bpy.data.lights.new('a','AREA'); L.size=sz; L.energy=e; L.color=hx(c)**.6; o=bpy.data.objects.new('a',L); K.S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def cam(loc,tgt,lens,w,h,f,tr=False,world='#8fb0d8',ws=.6):
    S=K.S; W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; b=W.node_tree.nodes['Background']; b.inputs[0].default_value=(*hx(world),1); b.inputs[1].default_value=ws; cm=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cm); S.collection.objects.link(o); S.camera=o; o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cm.lens=lens
    S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.render.film_transparent=tr; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA' if tr else 'RGB'; S.render.resolution_x=int(w*PC); S.render.resolution_y=int(h*PC); S.render.filepath=f; return o
def phong():
    fresh(); S=K.S; R=random.Random(4)
    box((16,.3,9),(0,3.4,3.2),'#2b3566',.9); box((16,9,.2),(0,0,-1.5),'#4a3350',.8); box((9.6,2.5,.22),(0,1.1,0),'#b9784a',.45,bv=.08); [box((.2,2.1,1.5),(x,1.1,-.8),'#8a5636',.5) for x in(-4.5,4.5)]
    box((6.96,.26,4.0),(0,1.75,2.55),'#232a45',.35,bv=.12); box((6.56,.05,3.62),(0,1.61,2.57),'#0d1830',.25,.0,bv=.05); box((.7,.2,.9),(0,1.9,.4),'#1c2238'); box((2.2,.9,.08),(0,1.75,.15),'#1c2238',bv=.05); scr=[(-3.28,1.58,.76),(3.28,1.58,4.38)]
    # bàn phím, chuột, cốc
    box((2.9,.95,.12),(-.2,.45,.18),'#e9edf7',.4,bv=.05,rot=(.06,0,0)); cs=['#ffffff','#ffffff','#ffffff','#7fd6c8','#ffb86b']
    for j in range(4):
        for i in range(13): box((.18,.17,.09),(-1.48+i*.214,.12+j*.215,.25+j*.013),cs[R.randrange(5)] if j in(0,3) else '#ffffff',.5,bv=.03)
    ball(.24,(1.85,.35,.2),'#e9edf7',.35,sc=(.75,1.1,.55)); box((1.1,1.0,.02),(1.85,.4,.125),'#2fb3a3',.9,bv=.01)
    cyl(.23,.5,(3.0,.45,.37),'#ff8a5c',.4,r2=.25); tor(.14,.045,(3.26,.45,.38),'#ff8a5c',(math.pi/2,0,0)); cyl(.2,.02,(3.0,.45,.62),'#5a3322',.3)
    # tủ máy chủ bên trái
    box((1.7,1.5,5.2),(-5.1,2.1,1.3),'#1f2747',.5,bv=.1)
    for k in range(7):
        z=3.5-k*.62; box((1.44,.1,.5),(-5.1,1.33,z),'#33406f',.45,bv=.04)
        for i in range(5): box((.12,.04,.06),(-5.6+i*.18,1.27,z+.1),R.choice(['#4dffb0','#4dffb0','#ffc53d','#5fd0ff','#ff6b6b']),.4,5,bv=.015)
        for i in range(4): box((.05,.04,.3),(-4.75+i*.1,1.27,z),'#1a2140',.6,bv=.01)
    # kệ bên phải: sách, robot, cây
    for z in(1.0,2.6,4.2): box((2.1,1.0,.1),(5.1,2.6,z),'#b9784a',.5)
    x=4.2
    for i in range(7): w=R.uniform(.12,.2); h=R.uniform(.7,1.05); box((w,.6,h),(x+w/2,2.55,2.65+h/2),R.choice(['#e2604a','#ffc53d','#2fb3a3','#4a90e2','#8f6be0','#fffaf0']),.6,bv=.02); x+=w+.015
    box((.55,.45,.5),(5.05,2.5,1.5),'#f5f8ff',.35,bv=.14); box((.42,.05,.25),(5.05,2.26,1.53),'#14213d',.3,bv=.08); [ball(.05,(5.05+s*.1,2.22,1.54),'#5fe0ff',.4,6) for s in(-1,1)]; box((.38,.32,.28),(5.05,2.5,1.16),'#2fb3a3',.4,bv=.1); cyl(.015,.2,(5.05,2.5,1.85),'#59607a'); ball(.05,(5.05,2.5,1.98),'#ff5d5d',.4,3)
    cyl(.26,.4,(4.55,2.5,4.45),'#e2604a',.6,r2=.32); [ball(.2,(4.55+.22*math.cos(a),2.5+.1*math.sin(a),4.85+.14*(i%2)),'#57b06a',.8,sc=(1,.7,1.3)) for i,a in enumerate([0,1.3,2.5,3.7,5])]; cyl(.2,.3,(5.6,2.5,4.4),'#ffc53d',.3,r2=.12,me=.4); ball(.2,(5.6,2.5,4.72),'#ffc53d',.25,me=.5)
    # đèn bàn, dây đèn, giấy nhớ
    cyl(.34,.08,(-3.6,.95,.15),'#ffc53d',.4); cyl(.04,1.5,(-3.6,.95,.85),'#ffc53d',.4,rot=(0,.25,0)); cyl(.42,.42,(-3.25,.9,1.72),'#ffc53d',.4,r2=.16,rot=(0,-.5,0)); ball(.15,(-3.15,.85,1.56),'#fff3c4',.5,14)
    for i in range(15): t=i/14; ball(.075,(-7+14*t,3.1,6.15-.55*math.sin(math.pi*((t*3)%1))),['#ffd66b','#ff9db8','#7fe0d0','#9db8ff'][i%4],.5,9)
    [box((.5,.02,.5),(x,3.22,z),c,.9,rot=(0,r,0),bv=.005) for x,z,c,r in((-3.0,5.35,'#ffe27a',.1),(-2.35,5.5,'#ff9db8',-.12),(2.7,5.4,'#8fe0d0',.08))]
    area((0,-4.5,6.5),(0,1,1),5,520,'#b9ceff'); area((-3.2,.2,2.2),(-2.5,1,0),.8,26,'#ffd08a'); area((6.2,-1.5,5),(5,2.5,2),2,170,'#ffb48a'); area((0,1.2,2.5),(0,-2,.2),3.2,42,'#7fd6ff')
    c=cam((0,-8.6,3.15),(0,1.6,2.38),35,1920,1080,OUT+'phong.png',False,'#4a5ea0',.95); bpy.context.view_layer.update(); print('MAN',[[round(q.x*100,2),round((1-q.y)*100,2)] for q in(world_to_camera_view(S,c,Vector(p)) for p in scr)]); bpy.ops.render.render(write_still=True)
# ---------- đảo bay của Đấu trường năng lượng: chín bệ tháp, in toạ độ từng bệ trên tranh ----------
BE=[(0,0)]+[(5.1*math.cos(a),4.3*math.sin(a)) for a in(math.radians(d) for d in(90,42,0,-42,-90,-138,180,138))]
def dao():
    fresh(); S=K.S; R=random.Random(9); K.trees(); H=lambda a:7.9+.5*math.sin(a*3+1)+.35*math.sin(a*7)
    V=[];F=[];n=96; prof=[(.0,0),(.5,0),(.93,0),(1.0,-.10),(1.0,-.45),(.86,-1.3),(.62,-2.7),(.36,-4.0),(.0,-5.0)]
    for k,(r,z) in enumerate(prof):
        for i in range(n): a=i/n*math.tau; q=H(a)*r*(1+(.16*(K.noise(K.np.array(math.cos(a)*3+9),K.np.array(k*1.7+math.sin(a)*3+9),k)-.5)*2 if k>4 else 0)); V.append((q*1.08*math.cos(a),q*.92*math.sin(a),z))
    for k in range(len(prof)-1):
        for i in range(n): F.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    F=[f[::-1] for f in F]; me=bpy.data.meshes.new('d'); me.from_pydata(V,[],F); [me.materials.append(M(c,.9)) for c in('#86cf5f','#8a6547','#6e4d3a')]; me.polygons.foreach_set('material_index',[0 if f//n<3 else 1 if f//n<6 else 2 for f in range(len(F))]); me.polygons.foreach_set('use_smooth',[True]*len(F)); S.collection.objects.link(bpy.data.objects.new('d',me))
    cyl(6.3,.14,(0,0,.03),'#f0dfb6',.85,n=6,bv=.05).scale=(1.06,.92,1); cyl(3.1,.10,(0,0,.11),'#e3c98f',.85,n=6,bv=.05); tor(3.35,.07,(0,0,.14),'#5fe0d0',r=.3)
    for i in range(1,9): # đường ánh sáng nối các bệ
        a,b=BE[0],BE[i]; L=math.hypot(b[0],b[1]); box((L,.16,.05),((a[0]+b[0])/2,(a[1]+b[1])/2,.15),'#7fe9dc',.3,.9,bv=.02,rot=(0,0,math.atan2(b[1],b[0]))); c=BE[i%8+1]; d=math.hypot(c[0]-b[0],c[1]-b[1]); box((d,.13,.05),((c[0]+b[0])/2,(c[1]+b[1])/2,.14),'#ffd98a',.3,.5,bv=.02,rot=(0,0,math.atan2(c[1]-b[1],c[0]-b[0])))
    for i,(x,y) in enumerate(BE): k=1.35 if not i else 1; cyl(.98*k,.34,(x,y,.24),'#b9c4cf',.7,bv=.07,r2=.86*k,n=8); cyl(.74*k,.12,(x,y,.47),'#8d9aa9',.6,bv=.04,n=8); tor(.6*k,.045,(x,y,.54),'#ffffff',r=.3)
    for i in range(54):
        a=R.uniform(0,math.tau); r=H(a)*R.uniform(.86,.955); x,y=r*1.08*math.cos(a),r*.92*math.sin(a)
        if y<-4.6 and abs(x)<5: continue
        K.put(K.T[R.choice(['cay','cay2','thong2','dao','cay'])],(x,y,0),R.uniform(.9,1.5),R.uniform(0,6))
    for i in range(70): a=R.uniform(0,math.tau); r=R.uniform(6.6,7.3); ball(R.uniform(.05,.09),(r*1.08*math.cos(a),r*.92*math.sin(a),.06),R.choice(['#ff9dbd','#ffe27a','#ffffff','#b79bff']),.7)
    for s,x,y,z in((1.5,-13,7,-2.5),(1.1,12.6,6,.6),(.8,10.8,-5.2,-3.4),(.9,-11.5,-4.4,-3.0)): # đảo con
        vv,ff=K.lathe([(.0,0),(1.0,0),(1.05,-.18),(.7,-.9),(.3,-1.5),(.02,-1.8)],26,.12,int(x)); o=K.put(K.join([(vv,ff,M('#8a6547',.9))],'dc'),(x,y,z),s*1.25); cyl(1.27*s,.12,(x,y,z+.02),'#86cf5f',.9,n=26,bv=.05); [K.put(K.T[t],(x+u*s,y+v*s,z+.05),1.25*s) for t,u,v in(('dao',.3,.2),('thong2',-.45,.1),('cay',.1,-.4))]
    for x in(-5.6,5.2): # thác đổ khỏi mép đảo
        y=-math.sqrt(max(0,1-(x/8.6)**2))*7.2; box((1.2,.14,4.2),(x,y-.16,-2.05),'#a8ecff',.1,.35,bv=.06); [ball(R.uniform(.25,.5),(x+R.uniform(-.7,.7),y-.3,-4.1+R.uniform(-.3,.3)),'#ffffff',1,.25) for _ in range(9)]
    for i,(x,y,z,s) in enumerate([(-15,12,5.5,2.4),(14.5,14,6.5,2.6),(3,18,9,2.2),(-17,2,-5,2.2),(16,1,-4.5,2.3),(-5,15,10.5,1.7),(0,-4,-9,3.2),(-9,-3,-8.5,2.4),(9.5,-2,-8.8,2.6)]): K.cloud(x,y,z,s,i+70,.9)
    L=bpy.data.lights.new('s','SUN'); L.energy=3.1; L.color=hx('#fff0d6')**.6; L.angle=.05; o=bpy.data.objects.new('s',L); S.collection.objects.link(o); o.rotation_euler=(math.radians(42),0,math.radians(-38))
    c=cam((0,-17.5,15.2),(0,-.35,-.6),33,1920,1080,OUT+'dao.png',False,'#6fc3f2',1.0); bpy.context.view_layer.update(); print('BE',[[round(q.x*100,2),round((1-q.y)*100,2)] for q in(world_to_camera_view(S,c,Vector((x,y,.55))) for x,y in BE)],flush=True); bpy.ops.render.render(write_still=True)
def thap(c,k=1): # tháp pha lê: đế đá, pha lê to giữa, bốn mảnh nhỏ
    def gem(x,y,z,s,rz): vv,ff=K.lathe([(.01,0),(.42,.55),(.46,1.15),(.01,2.1)],6); o=K.put(K.join([(vv,ff,M(c,.10,.06))],'g'),(x,y,z),s,rz); o.data.polygons.foreach_set('use_smooth',[False]*len(o.data.polygons))
    cyl(.95,.3,(0,0,.15),'#c9d2dc',.6,r2=.78,bv=.06,n=8); cyl(.62,.2,(0,0,.38),'#93a0b0',.5,bv=.05,n=8); gem(0,0,.5,1.12,.3); [gem(.62*math.cos(a),.62*math.sin(a),.3,.44,a) for a in(.5,2.1,3.6,5.2)]
def bag(c1,c2,c3): box((1.5,.95,1.75),(0,0,.95),c1,.7,bv=.34); box((1.1,.4,.8),(0,-.55,.6),c2,.7,bv=.18); box((1.54,1.0,.5),(0,-.02,1.72),c2,.7,bv=.22); [box((.16,.06,.5),(s*.36,-.56,1.42),c3,.5,bv=.02) for s in(-1,1)]; [box((.22,.08,.16),(s*.36,-.6,1.2),'#ffd873',.3,bv=.02,me=.5) for s in(-1,1)]; cyl(.25,1.75,(0,0,2.12),c3,.8,rot=(0,math.pi/2,0),bv=.06); tor(.17,.05,(0,0,2.45),c1,(math.pi/2,0,0))
def drive(c,on=None): # ổ dữ liệu: hộp bo tròn có đèn và khe; on: màu sáng khi đã mở
    box((1.9,.8,2.3),(0,0,1.2),c,.38,bv=.2); box((1.5,.1,1.15),(0,-.4,1.55),'#14213d' if not on else on,.3,0 if not on else 1.4,bv=.07); box((1.3,.08,.16),(0,-.42,.62),'#14213d',.4,bv=.04); [ball(.075,(-.55+i*.24,-.43,.32),x,.4,5) for i,x in enumerate(('#4dffb0','#ffc53d','#ff6b6b'))]; [box((.5,.5,.14),(s*.55,0,.02),'#2b3566',.5,bv=.04) for s in(-1,1)]
def coin(x,y,z,r=.42,t=.13,rot=(1.35,0,.25)): cyl(r,t,(x,y,z),'#ffc83a',.25,bv=.04,rot=rot,me=.55)
def key(): tor(.5,.15,(-.75,0,1.25),'#ffc83a',(math.pi/2,0,0),.25,.55); cyl(.13,1.7,(.5,0,1.25),'#ffc83a',.25,rot=(0,math.pi/2,0),me=.55); [box((.16,.2,.42),(x,0,.98),'#ffc83a',.25,bv=.04,me=.55) for x in(.9,1.2)]
def lock(op=False): box((1.5,.6,1.2),(0,0,.65),'#ffc53d' if not op else '#4cc38a',.3,bv=.2); tor(.46,.12,(0 if not op else .28,0,1.28 if not op else 1.5),'#dfe6f5',(math.pi/2,0,0),.25,.6); ball(.15,(0,-.32,.72),'#14213d'); box((.1,.06,.3),(0,-.31,.54),'#14213d',bv=.03)
TC={'x':'#8fa0b0','do':'#d3202a','xanh':'#1266d6','vang':'#e69a00','luc':'#1f9a45','tim':'#7436d8','cam':'#e65f00','hong':'#dc2f86','ngoc':'#089688'}
V={ **{'t-'+k:((lambda c:lambda:thap(c))(c),300,1.35,8.4) for k,c in TC.items()}, # vật: (dựng, cỡ ảnh, máy ảnh nhìn vào độ cao z, khoảng cách)
 'leu':(lambda:(prism([(-1.15,0),(1.15,0),(0,1.65)],1.9,(0,0,0),'#ff8a3d',.8,.05),prism([(-.42,0),(.42,0),(0,1.12)],.05,(0,-.96,0),'#5b2f1c',.9,.01),box((.07,2.05,.07),(0,0,1.67),'#fff6e2',bv=.02),box((2.9,2.3,.08),(0,0,-.03),'#c9a06a',.9,bv=.03)),300,.75,7.6),
 'co':(lambda:(cyl(.07,2.7,(0,0,1.35),'#fff6e2'),ball(.13,(0,0,2.75),'#ffc83a',.3,me=.5),prism([(.05,1.5),(1.55,1.72),(1.25,2.1),(1.6,2.5),(.05,2.6)],.07,(0,0,0),'#e2453c',.7,.03),cyl(.62,.25,(0,0,.1),'#dfe8f0',.8,r2=.4)),300,1.4,8.6),
 'balo':(lambda:bag('#e2604a','#c8452f','#2fb3a3'),420,1.2,8.2),'bao':(lambda:bag('#4a90e2','#3a74c2','#ffc53d'),420,1.2,8.2),'hom':(lambda:bag('#57a86a','#3f8a55','#ff9db8'),420,1.2,8.2),
 'o1':(lambda:drive('#3fa9e0'),420,1.2,8.2),'o2':(lambda:drive('#8f6be0'),420,1.2,8.2),'o3':(lambda:drive('#2fb3a3'),420,1.2,8.2),
 'tien':(lambda:(coin(0,-.3,.95,.72,.2,(1.3,0,0)),[coin(x,y,.12+k*.17,.5,.15,(0,0,0)) for x,y,n in((-.95,.3,3),(.95,.35,5),(.1,.7,7)) for k in range(n)]),360,.85,7.4),
 'khoa':(lambda:lock(),360,1.0,7.4),'mo':(lambda:lock(True),360,1.0,7.4),'chia':(lambda:key(),360,1.1,7.0),
}
def vat(n):
    f,px,z,d=V[n]; fresh(); f(); area((-3.5,-4,5.5),(0,0,1),3,330,'#fff0d8'); area((4,-2.5,3),(0,0,1),3,150,'#cfe0ff'); area((0,4,4),(0,0,1),2,160,'#ffd9b0'); cam((d*.28,-d*.92,z+d*.30),(0,0,z),62,px,px,OUT+n+'.png',True,'#dbe8ff',.75); bpy.ops.render.render(write_still=True); print('XONG',n,flush=True)
if JOB=='phong': phong()
elif JOB=='dao': dao()
else: [vat(n) for n in(V if JOB=='vat' else JOB.split(','))]
