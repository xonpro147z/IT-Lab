# Dựng và chụp ảnh trang chủ (chạy nền: Blender -b -P home_scene.py -- <thư mục có kit, kit2, life, home .glb> <việc,việc> [tỉ lệ]) – việc: sang chieu toi may dao
import bpy,sys,math,random,json,os
from mathutils import Vector,Euler,Color
from bpy_extras.object_utils import world_to_camera_view
A=sys.argv[sys.argv.index('--')+1:]; BASE,JOBS=A[0].rstrip('/')+'/',A[1].split(','); PC=float(A[2]) if len(A)>2 else 1
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; K={}
for f in('kit','kit2','life','home'):
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=BASE+f+'.glb')
    for o in set(bpy.data.objects)-old:
        if o.type!='MESH': continue
        K[o.name]=o
        for s in o.material_slots:
            b=bpy.data.materials.get(s.material.name.split('.')[0])
            if b and b is not s.material and s.material.name.split('.')[0] not in('sand',): s.material=b
for m in bpy.data.materials: # nhân màu đỉnh (đổ bóng khe, màu nặn) vào màu gốc
    if not m.node_tree: continue
    N=m.node_tree; b=next((n for n in N.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b: continue
    v=N.nodes.new('ShaderNodeVertexColor'); v.layer_name=''; i=b.inputs['Base Color']; n=m.name.split('.')[0]
    if i.is_linked:
        x=N.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; src=i.links[0].from_socket; N.links.new(src,x.inputs[6]); N.links.new(v.outputs[0],x.inputs[7]); g=N.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value=.82 if n not in('leaf','frond','flower') else .58; N.links.new(x.outputs[2],g.inputs[0]); N.links.new(g.outputs[0],i)
    elif n in('pet','peteye','crop','petglow','fur'): N.links.new(v.outputs[0],i)
    if n=='pet': b.inputs['Roughness'].default_value=.42; b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Scale'].default_value=.1
    if n=='peteye': b.inputs['Roughness'].default_value=.08
    if n=='petglow': N.links.new(v.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=2
for o in K.values(): o.hide_render=True; o.hide_viewport=True; o.parent=None
def tintmat(base,c,k=1.0):
    n=f'{base}|{c}'; m=bpy.data.materials.get(n)
    if not m:
        m=bpy.data.materials[base].copy(); m.name=n; N=m.node_tree; b=next(q for q in N.nodes if q.type=='BSDF_PRINCIPLED'); i=b.inputs['Base Color']; src=i.links[0].from_socket; h=N.nodes.new('ShaderNodeRGBToBW'); N.links.new(src,h.inputs[0]); r=N.nodes.new('ShaderNodeValToRGB'); cc=[(x/255)**2.2 for x in bytes.fromhex(c[1:])]; r.color_ramp.elements[0].color=(*[x*.28 for x in cc],1); r.color_ramp.elements[1].position=.34; r.color_ramp.elements[1].color=(*cc,1); N.links.new(h.outputs[0],r.inputs[0]); N.links.new(r.outputs[0],i)
    return m
nf=0
class G: # một nhóm vật
    def __init__(s,n): s.r=bpy.data.objects.new(n,None); S.collection.objects.link(s.r); s.l=[]
    def put(s,n,loc=(0,0,0),rz=0,sc=1,par=None,rot=None,tint=None,mir=1):
        global nf
        if n=='flower': nf+=1; n=f'hoa{nf*3%4}'; sc*=1.1
        o=K[n].copy(); o.hide_render=o.hide_viewport=False; o.name=n+'#'; S.collection.objects.link(o); o.parent=par or s.r; o.matrix_parent_inverse.identity(); o.location=loc; o.rotation_mode='XYZ'; o.rotation_euler=rot or (0,0,rz); o.scale=(sc*mir,sc,sc); s.l.append(o)
        if tint:
            o.data=o.data.copy()
            for i,m in enumerate(o.data.materials):
                if m.name=='leaf': o.data.materials[i]=tintmat('leaf',tint)
        return o
    def joint(s,loc,rz=0,sc=1,par=None): e=bpy.data.objects.new('j',None); S.collection.objects.link(e); e.parent=par or s.r; e.location=loc; e.rotation_euler=(0,0,rz); e.scale=(sc,)*3; s.l.append(e); return e
    def show(s,v):
        for o in s.l: o.hide_render=not v
def pet(g,k,loc,rz,sc):
    j=g.joint(loc,rz,sc); p=lambda *a,**q:g.put(*a,par=j,**q)
    if k=='dragon':
        p('pet_dragon'); [p(n,(0,-.18,.24),rot=(.1,.0,.12)) for n in('pet_dragon_head','pet_dragon_head_face')]; p('pet_dragon_tail',(0,.17,-.03),.3)
        for s in(-1,1): p('pet_dragon_wing',(s*.10,.05,.09),rot=(0,-s*.35,0),mir=s); p('pet_dragon_leg',(s*.105,-.10,-.11),rot=(-.5,0,0),mir=s); p('pet_dragon_leg',(s*.12,.12,-.12),rot=(-.7,0,0),mir=s)
    if k=='slime': p('pet_slime'); p('pet_slime_face'); p('pet_slime_leaf',(0,.05,.435))
    if k=='cloud':
        p('pet_cloud'); [p(n,(0,-.24,.09),.15) for n in('pet_cloud_head','pet_cloud_head_face')]
        for x in(-1,1):
            for y in(-1,1): p('pet_cloud_leg',(x*.1,y*.12,-.12),rot=(y*.35,0,0))
    if k=='robot':
        p('pet_robot'); p('pet_robot_glow'); [p(n,(0,0,.46),.12) for n in('pet_robot_head','pet_robot_head_glow','pet_robot_lamp')]
        for s in(-1,1): p('pet_robot_leg',(s*.16,0,.082),mir=s); p('pet_robot_arm',(s*.185,0,.27),rot=(0,-s*(.2 if s>0 else 2.4),0),mir=s)
    if k=='ghost':
        p('pet_ghost'); p('pet_ghost_face'); p('pet_ghost_hat',(0,.03,.27),rot=(-.12,.1,0)); [p('pet_ghost_wing',(s*.18,-.03,.03),mir=s) for s in(-1,1)]
    if k=='unicorn':
        z=.33; p('pet_unicorn',(0,0,z)); [p(n,(0,-.22,.67),.2) for n in('pet_unicorn_head','pet_unicorn_head_face','pet_unicorn_mane')]; p('pet_horn',(0,-.29,.81),rot=(.35,0,.2)); p('pet_unicorn_tail',(0,.2,.39))
        for x in(-1,1): p('pet_unicorn_leg',(x*.085,-.12,z-.08),mir=x); p('pet_unicorn_leg',(x*.085,.14,z-.08),mir=x)
def mat(n,c,rough=.55,em=0):
    m=bpy.data.materials.get(n)
    if not m: m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; k=[(x/255)**2.2 for x in bytes.fromhex(c[1:])]; b.inputs[0].default_value=(*k,1); b.inputs['Roughness'].default_value=rough; b.inputs['Emission Color'].default_value=(*k,1); b.inputs['Emission Strength'].default_value=em
    return m
def box(g,sz,loc,c,rot=(0,0,0),bv=.06,par=None,em=0,rough=.5):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=sz; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); q=o.modifiers.new('b','BEVEL'); q.width=min(bv,min(sz)*.49); q.segments=5; bpy.ops.object.shade_smooth(); o.data.materials.append(mat(c+str(em),c,rough,em)); o.parent=par or g.r; o.location=loc; o.rotation_euler=rot; g.l.append(o); return o
# ---------- đảo trên lưng rùa ----------
def turtle_isle():
    g=G('dao'); R=random.Random(5); T=g.joint((0,0,0),math.radians(-44)); g.put('turtle',par=T); g.awake=g.put('turtle_awake',par=T); g.sleep=g.put('turtle_sleep',par=T)
    H=lambda x,y:.15+1.35*max(0,1-(x*x+y*y)/96)**.8
    spots={'arena':(4.7,2.1),'study':(-5.2,2.2),'farm':(-3.9,-4.6),'house':(4.6,-4.2)}; C=(0,-1.0)
    def seg(px,py,a,b): dx,dy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy))); return math.hypot(px-a[0]-t*dx,py-a[1]-t*dy)
    path=lambda x,y:min([seg(x,y,C,(b[0]*.72,b[1]*.72)) for b in spots.values()]+[seg(x,y,C,(-.6,-8.6))])+.12*math.sin(x*3)*math.cos(y*3.3)
    n=150; V=[];F=[];col=[]; hx=lambda c:[(x/255)**2.2 for x in bytes.fromhex(c[1:])]; g1,g2,pp=hx('#6fb84a'),hx('#b4e06c'),hx('#f3dfae')
    for i in range(n+1):
        for j in range(n+1):
            u,v=i/n*2-1,j/n*2-1; x,y=u*math.sqrt(1-v*v/2),v*math.sqrt(1-u*u/2); d=math.hypot(x,y); x,y=x*10.25,y*10.95; q=x*math.cos(.663)-y*math.sin(.663)*-1; 
            a=math.radians(-44); X,Y=x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a); w=.5+.5*math.sin(X*1.3+2*math.sin(Y*.8))*math.cos(Y*1.1); p=max(0,min(1,(.62-path(X,Y))*7)); c=[r+(s-r)*w for r,s in zip(g1,g2)]; c=[r+(s-r)*p for r,s in zip(c,pp)]
            V.append((X,Y,H(X,Y)-(.6 if d>.985 else 0)-.05*p)); col.append((*c,1))
    for i in range(n):
        for j in range(n): a=i*(n+1)+j; F.append((a,a+n+1,a+n+2,a+1))
    me=bpy.data.meshes.new('co'); me.from_pydata(V,[],F); k=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); k.data.foreach_set('color',[q for c in col for q in c]); me.color_attributes.active_color=k; me.shade_smooth(); gm=mat('co','#ffffff',.9); q=gm.node_tree.nodes.new('ShaderNodeAttribute'); q.attribute_name='Col'; gm.node_tree.links.new(q.outputs[0],gm.node_tree.nodes['Principled BSDF'].inputs[0]); me.materials.append(gm); o=bpy.data.objects.new('co',me); S.collection.objects.link(o); o.parent=g.r; g.l.append(o)
    P=lambda n,x,y,rz=0,sc=1,dz=0,**q:g.put(n,(x,y,H(x,y)+dz),rz,sc,**q)
    P('banyan',-.3,5.0,.5,.74); P('arena',5.1,2.6,-.35,.32,-.05); P('study',-5.3,2.5,.35,.40,-.05); P('barn',-6.3,-3.2,.55,.60); P('fold',5.2,-4.0,-.45,.86); P('tower',-3.2,7.7,0,.55); P('gtower',2.2,7.6,0,.48)
    for r,(k,n_) in enumerate((('pumpkin',3),('carrot',3),('cabbage',3))):
        for i in range(4): P(f'crop_{k}_3',-4.5+i*.72+r*.10,-4.3-r*.78,R.random()*6,.62,-.02)
    for i in range(6): P('fence',-5.1+i*.62,-6.75+.06*i,-.05,.42)
    for x,y in((-1.0,-3.2),(1.1,-1.5),(-1.5,.9),(1.4,-5.2),(-1.4,-6.6)): P('lamp',x,y,0,.52)
    P('bench',1.5,-3.1,-.6,.55); P('swing',2.6,-7.2,.5,.36); P('pond',7.6,-.9,0,.24)
    for x,y,t,s,c in((-3.0,4.6,0,.52,None),(2.6,5.6,1,.55,'#ff9fc0'),(-7.6,.2,2,.42,'#ffb0cb'),(7.7,-2.8,0,.44,None),(-8.0,-1.4,1,.40,None),(6.6,-6.0,2,.50,'#ff9fc0'),(-2.6,-.2,1,.36,'#ffb0cb'),(2.7,.2,0,.34,None),(-7.4,3.9,0,.48,None),(8.4,1.6,1,.42,'#ffb0cb'),(3.4,-6.9,0,.36,None),(-6.6,-6.0,1,.40,'#ff9fc0'),(4.6,6.4,2,.5,None),(-4.6,6.5,1,.52,'#ff9fc0')): P(f'tree{t}',x,y,R.random()*6,s,tint=c)
    k=0
    while k<95:
        x,y=R.uniform(-9.5,9.5),R.uniform(-9.5,9.5)
        if math.hypot(x/9.6,y/9.9)<1 and path(x,y)>.75 and min(math.hypot(x-a,y-b) for a,b in((5,2.5),(-5.4,2.6),(-3.7,-5),(5,-4.2),(-6.2,-3)))>2.1: P('flower' if k%5 else 'bush0',x,y,R.random()*6,R.uniform(.55,.85) if k%5 else .42,-.03); k+=1
    pet(g,'unicorn',(.2,-4.9,H(.2,-4.9)),-.35,2.3); pet(g,'slime',(2.9,-1.9,H(2.9,-1.9)),-.3,1.9); pet(g,'robot',(-2.1,-2.1,H(-2.1,-2.1)),.35,2.0)
    g.spots={'turtle':(-10.4,-10.8,5.6),'arena':(5.1,2.6,4.2),'farm':(-6.0,-3.2,4.6),'house':(5.2,-4.0,5.0)}; return g
# ---------- mây ----------
def cloud(seed,w,h):
    R=random.Random(seed); mb=bpy.data.metaballs.new('m'); mb.resolution=mb.render_resolution=.10; mb.threshold=.35; o=bpy.data.objects.new('m',mb); S.collection.objects.link(o)
    for i in range(int(w*13)):
        x=R.uniform(-1,1); e=mb.elements.new(); q=(1-abs(x)**2.2); r=R.uniform(.55,1.15)*(.42+.75*q); e.co=(x*w,R.uniform(-.7,.7),r*.55+R.random()**1.5*h*q); e.radius=r
    bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); c=bpy.data.objects.new('may',me); S.collection.objects.link(c); me.materials.clear(); m=mat('may','#ffffff',1); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value=.6; b.inputs['Subsurface Scale'].default_value=.5; me.materials.append(m)
    d=c.modifiers.new('s','SUBSURF'); d.levels=d.render_levels=1; t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=.38; t.noise_depth=1; d=c.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=.13; d.texture_coords='GLOBAL'; me.shade_smooth(); return c
# ---------- sáu đảo nhỏ cho sáu khu ----------
def islets():
    L={}
    def new(n): g=G(n); g.put('islet'); L[n]=g; return g
    D=lambda g,l:[g.put(n,(x,y,.22),z,s*(1.35 if n=='flower' else 1.12),tint=c) for n,x,y,z,s,c in l]; PK='#ff9fc0'
    g=new('hw'); j=g.joint((-.1,.25,.25),.28); box(g,(1.75,.12,1.15),(0,0,1.15),'#f4f1ea',par=j,bv=.09); box(g,(1.55,.03,.94),(0,-.06,1.16),'#4fb7ff',par=j,bv=.02,em=.55); box(g,(.2,.1,.5),(0,.05,.4),'#cfd3e2',par=j); box(g,(.8,.5,.08),(0,.02,.12),'#e3e6f0',par=j); box(g,(.62,.95,1.45),(1.3,.35,.75),'#ff8f6b',par=j,bv=.12); box(g,(.4,.03,.06),(1.3,-.13,1.2),'#fff3d1',par=j,em=1.5); box(g,(.4,.03,.06),(1.3,-.13,1.05),'#5a3b46',par=j); box(g,(1.2,.45,.09),(-.1,-.75,.1),'#fffaf1',par=j,bv=.04)
    for x in range(8):
        for y in range(3): box(g,(.11,.10,.05),(-.1-.49+x*.14,-.88+y*.13,.16),['#8fb6ff','#ffd36b','#ff9f8a'][(x+y)%3],par=j,bv=.02)
    pet(g,'robot',(-1.35,-.8,.22),.35,1.55); D(g,[('tree1',-1.3,.95,0,.26,PK),('flower',1.3,-1.1,0,.6,None),('flower',-.6,-1.6,0,.5,None)])
    g=new('code'); j=g.joint((0,.1,.25),-.25)
    for i,(c,w,x) in enumerate((('#4c97ff',1.9,0),('#ffab19',1.6,.15),('#9966ff',1.75,.1),('#59c059',1.35,-.1))): box(g,(w,.55,.40),(x-.35+w/2-.8,.3,1.95-i*.47),c,par=j,bv=.12); box(g,(.34,.57,.14),(x-1.15+.42,.3,1.95-i*.47-.23),c,par=j,bv=.05); box(g,(.42,.03,.2),(x-.35+w-1.2,.01,1.95-i*.47),'#ffffff',par=j,bv=.09)
    pet(g,'dragon',(1.35,-.75,.62),-.45,1.82); D(g,[('tree0',1.25,1.0,0,.27,None),('flower',-1.2,-1.0,0,.6,None),('bush0',-1.5,.4,0,.3,None)])
    g=new('office')
    def sheet(x,y,rz,c,f): j=g.joint((x,y,.28),rz); box(g,(1.12,.09,1.5),(0,0,.78),'#ffffff',par=j,bv=.05); box(g,(1.12,.10,.26),(0,-.005,1.42),c,par=j,bv=.05); f(j)
    sheet(-.98,.25,.32,'#3f7fe0',lambda j:[box(g,(w,.03,.07),(-.42+w/2,-.05,1.08-i*.19),'#a9c4f5',par=j,bv=.03) for i,w in enumerate((.84,.7,.84,.5))]); sheet(.05,.55,0,'#2fa866',lambda j:[box(g,(.17,.06,h),(-.33+i*.22,-.05,.16+h/2),c,par=j,bv=.03) for i,(h,c) in enumerate(((.35,'#a5e3bf'),(.6,'#5fcf90'),(.45,'#ffd36b'),(.85,'#2fa866')))])
    def pie(j):
        for a,b,c in((0,2.6,'#f0764a'),(2.6,4.5,'#ffd36b'),(4.5,6.283,'#ffc2a8')):
            n=20; V=[(0,0,0)]+[(.36*math.cos(a+(b-a)*i/n),0,.36*math.sin(a+(b-a)*i/n)) for i in range(n+1)]; V+=[(x,-.06,z) for x,_,z in V]; m=n+2; F=[(0,i,i+1) for i in range(1,n+1)]+[(m,m+i+1,m+i) for i in range(1,n+1)]+[(i,m+i,m+i+1,i+1) for i in range(0,n+1)]+[(n+1,m+n+1,m,0)]; me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); me.materials.append(mat(c+'0',c)); o=bpy.data.objects.new('p',me); S.collection.objects.link(o); o.parent=j; o.location=(0,-.05,.7); g.l.append(o)
    sheet(1.08,.2,-.32,'#e8653a',pie); pet(g,'cloud',(-.1,-1.05,.62),.1,1.55); D(g,[('tree2',-1.35,1.05,0,.25,PK),('flower',1.3,-1.0,0,.6,None),('flower',-1.4,-.8,0,.5,None)])
    g=new('skill'); j=g.joint((0,.35,.62),.0); j.rotation_euler=(.42,0,.22); box(g,(2.9,1.35,.24),(0,0,0),'#fff6ea',par=j,bv=.11)
    pal=['#7fd8c8','#ffffff','#ffffff','#ffd36b','#ffffff','#ffffff','#ff9fb0']
    for y in range(3):
        for x in range(7): box(g,(.34,.32,.20),(-1.17+x*.39,.40-y*.37,.17),pal[(x+y*3)%7],par=j,bv=.07) if not(y==2 and 1<x<5) else None
    box(g,(1.12,.32,.20),(0,-.34,.17),'#8fb6ff',par=j,bv=.07); pet(g,'slime',(-1.15,-1.05,.2),.25,1.35); D(g,[('tree0',1.45,.95,0,.24,PK),('tree1',-1.4,1.0,0,.26,None),('flower',1.2,-1.1,0,.65,None),('flower',.3,-1.7,0,.5,None)])
    g=new('know'); j=g.joint((0,.25,.75),0); j.rotation_euler=(.55,0,.0)
    for s in(-1,1): box(g,(1.35,1.65,.08),(s*.67,0,-.02),'#c2477f',rot=(0,-s*.16,0),par=j,bv=.03); box(g,(1.25,1.52,.18),(s*.64,0,.10),'#fffaf0',rot=(0,-s*.16,0),par=j,bv=.05); [box(g,(w,.07,.02),(s*.66+(w-.95)/2,.5-i*.2,.215+abs(s*.0)),c,rot=(0,-s*.16,0),par=j,bv=.01) for i,(w,c) in enumerate(((.7,'#f59ac0'),(.95,'#d8cfe0'),(.95,'#d8cfe0'),(.8,'#d8cfe0'),(.95,'#d8cfe0')))]
    pet(g,'ghost',(1.35,-.75,.78),-.4,1.55); D(g,[('tree1',-1.35,1.0,0,.28,PK),('lamp',-1.45,-.35,0,.42,None),('flower',-.7,-1.5,0,.6,None),('flower',1.5,.6,0,.5,None)])
    g=new('career'); box(g,(.17,.17,2.6),(-.25,.3,1.5),'#a8744a',bv=.05)
    for z,rz,c,s in((2.35,.12,'#ffb84d',1),(1.80,-.14,'#7fc8ff',-1),(1.25,.08,'#ff9fb0',1)):
        V=[(-.75,-.25),(.55,-.25),(.88,0),(.55,.25),(-.75,.25)]; V=[(x*s,q) for x,q in V][::s]; me=bpy.data.meshes.new('b'); n=5; me.from_pydata([(x,0,q) for x,q in V]+[(x,.12,q) for x,q in V],[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]); o=bpy.data.objects.new('b',me); S.collection.objects.link(o); o.data.materials.append(mat(c+'0',c)); q=o.modifiers.new('b','BEVEL'); q.width=.04; q.segments=3; o.parent=g.r; o.location=(-.2,.14,z); o.rotation_euler=(0,0,rz); g.l.append(o); [box(g,(w,.02,.07),(-.2-.1*s,.125-.0,z+dz),'#ffffff',rot=(0,0,rz),bv=.03) for w,dz in((.7,.06),(.45,-.08))]
    pet(g,'unicorn',(.95,-.55,.24),-.45,1.82); D(g,[('tree2',1.35,1.1,0,.27,None),('tree0',-1.45,.9,0,.25,PK),('flower',-1.0,-1.1,0,.65,None),('flower',.0,-1.7,0,.5,None)])
    return L
# ---------- sáu đảo nhỏ của trang chủ 3.0 (việc: dao2) ----------
def cyl(g,r,h,loc,c,rot=(0,0,0),par=None,em=0,rough=.45,r2=None,n=48,bv=.03):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h); o=bpy.context.object; q=o.modifiers.new('b','BEVEL'); q.width=bv; q.segments=3; q.limit_method='ANGLE'; bpy.ops.object.shade_smooth(); o.data.materials.append(mat(c+str(em)+str(rough),c,rough,em)); o.parent=par or g.r; o.location=loc; o.rotation_euler=rot; g.l.append(o); return o
def ball(g,r,loc,c,par=None,em=0,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=r); o=bpy.context.object; o.scale=sc; bpy.ops.object.shade_smooth(); o.data.materials.append(mat(c+str(em)+'s',c,.35,em)); o.parent=par or g.r; o.location=loc; g.l.append(o); return o
def tor(g,R,r,loc,c,rot=(0,0,0),par=None,rough=.35):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=48,minor_segments=16); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(mat(c+'t',c,rough)); o.parent=par or g.r; o.location=loc; o.rotation_euler=rot; g.l.append(o); return o
def islets2():
    L={}; X=math.pi/2
    def new(n): g=G(n); g.put('islet'); L[n]=g; return g
    D=lambda g,l:[g.put(n,(x,y,.22),z,s*(1.35 if n=='flower' else 1.12),tint=c) for n,x,y,z,s,c in l]; PK='#ff9fc0'
    g=new('lab'); j=g.joint((-.15,.3,.3),.16); box(g,(2.5,.16,1.6),(0,0,1.0),'#26324f',par=j,bv=.12); box(g,(2.5,.17,.26),(0,-.005,1.68),'#e9edf8',par=j,bv=.08)
    for i,c in enumerate(('#ff7a6b','#ffc53d','#4cc38a')): ball(g,.055,(-1.08+i*.17,-.1,1.68),c,par=j)
    for i,(ind,ws) in enumerate(((0,((.5,'#ff9fd0'),(.62,'#8fd3ff'))),(.25,((.36,'#ffd36b'),(.8,'#a8f0c6'))),(.25,((.95,'#8fd3ff'),)),(.5,((.4,'#ff9fd0'),(.5,'#ffd36b'))),(0,((.6,'#a8f0c6'),)))):
        x=-1.02+ind
        for w,c in ws: box(g,(w,.05,.1),(x+w/2,-.1,1.4-i*.215),c,par=j,bv=.045,em=.35); x+=w+.09
    box(g,(.9,.5,.1),(0,.0,.02),'#cfd6ea',par=j); pet(g,'robot',(1.25,-.8,.22),-.35,1.75); D(g,[('tree1',-1.45,.9,0,.25,PK),('flower',-1.0,-1.2,0,.62,None),('bush0',1.55,.55,0,.28,None),('flower',.1,-1.6,0,.5,None)])
    g=new('ic3'); g.put('arena',(-.15,.35,.24),.1,.098); cyl(g,.42,.07,(1.25,-.75,.95),'#ffc53d',rot=(X,0,-.25)); cyl(g,.32,.09,(1.25,-.76,.95),'#fff3cf',rot=(X,0,-.25))
    for s in(-1,1): box(g,(.17,.05,.5),(1.25+s*.14,-.7,.45),'#e2604a',rot=(0,s*.2,-.25),bv=.02)
    pet(g,'slime',(-1.2,-1.0,.2),.3,1.25); D(g,[('tree2',-1.5,.7,0,.24,PK),('flower',.2,-1.55,0,.6,None),('flower',1.55,.4,0,.5,None)])
    g=new('arcade'); j=g.joint((-.15,.25,.22),.32); box(g,(1.35,.95,1.0),(0,0,.5),'#7a5af0',par=j,bv=.1); box(g,(1.35,.75,1.25),(0,.1,1.45),'#7a5af0',par=j,bv=.1); box(g,(1.37,.8,.34),(0,.03,2.1),'#ffc53d',par=j,bv=.08,em=.4); box(g,(1.08,.05,.74),(0,-.28,1.5),'#17324a',par=j,bv=.03)
    for x,z,c in((-.32,1.68,'#ff9f8a'),(-.1,1.68,'#ff9f8a'),(.12,1.68,'#ff9f8a'),(.34,1.68,'#ff9f8a'),(-.2,1.5,'#8fe3ff'),(.2,1.5,'#8fe3ff'),(0,1.25,'#a8f0c6')): box(g,(.13,.04,.1),(x,-.32,z),c,par=j,bv=.02,em=1.1)
    box(g,(1.35,.55,.12),(0,-.5,1.02),'#5a3fc9',rot=(.2,0,0),par=j,bv=.05); cyl(g,.035,.3,(-.38,-.52,1.2),'#e9edf8',par=j); ball(g,.11,(-.38,-.52,1.38),'#ff5d5d',par=j)
    for x,c in((.05,'#4cc38a'),(.3,'#ffc53d'),(.5,'#ff7ab0')): cyl(g,.085,.09,(x,-.52,1.1),c,rot=(.2,0,0),par=j)
    pet(g,'unicorn',(1.25,-.7,.24),-.5,1.6); D(g,[('tree0',1.35,1.0,0,.25,PK),('flower',-1.25,-1.0,0,.6,None),('bush0',-1.5,.4,0,.28,None)])
    g=new('cup'); cyl(g,.95,.3,(0,.15,.36),'#f3e3c0'); cyl(g,.7,.26,(0,.15,.62),'#fff6e2'); cyl(g,.42,.16,(0,.15,.83),'#e0a21c',rough=.25); cyl(g,.13,.5,(0,.15,1.12),'#ffc53d',rough=.22); cyl(g,.32,.78,(0,.15,1.68),'#ffc53d',r2=.66,rough=.22); cyl(g,.60,.06,(0,.15,2.05),'#e0a21c',rough=.3)
    for s in(-1,1): tor(g,.27,.06,(s*.64,.15,1.74),'#ffc53d',rot=(X,0,0))
    V=[]; [V.append((r*math.sin(a),0,r*math.cos(a))) for i in range(10) for r,a in(((.23 if i%2==0 else .1),i*math.pi/5),)]; me=bpy.data.meshes.new('s'); me.from_pydata(V+[(x,.08,z) for x,_,z in V],[],[tuple(range(10)),tuple(range(19,9,-1))]+[(i,i+10,(i+1)%10+10,(i+1)%10) for i in range(10)]); me.materials.append(mat('#ffffffs2','#ffffff',.4,.2)); o=bpy.data.objects.new('s',me); S.collection.objects.link(o); o.parent=g.r; o.location=(0,-.44,1.72); o.rotation_euler=(-.42,0,0); g.l.append(o)
    pet(g,'cloud',(1.2,-.85,.6),-.35,1.35); D(g,[('tree1',-1.4,.9,0,.26,PK),('flower',-1.05,-1.0,0,.62,None),('flower',1.5,.5,0,.5,None)])
    g=new('desk'); j=g.joint((-.1,.25,.22),.18); box(g,(2.5,1.1,.14),(0,0,.86),'#e2a868',par=j,bv=.05)
    for x in(-1.08,1.08):
        for y in(-.4,.4): box(g,(.13,.13,.8),(x,y,.4),'#c98d4f',par=j,bv=.04)
    box(g,(1.0,.66,.05),(-.35,-.1,.96),'#dfe4f2',par=j,bv=.02); k=g.joint((-.35,.24,.98),0,par=j); k.rotation_euler=(-.25,0,0); box(g,(1.0,.05,.66),(0,0,.33),'#dfe4f2',par=k,bv=.02); box(g,(.9,.02,.55),(0,-.03,.34),'#4fb7ff',par=k,bv=.01,em=.6); box(g,(.4,.02,.2),(-.15,-.045,.38),'#ffffff',par=k,bv=.02,em=.5)
    box(g,(.8,.62,.1),(.8,0,.98),'#ffb84d',par=j,bv=.04); box(g,(.3,.2,.1),(.58,.33,.99),'#ffb84d',par=j,bv=.03); box(g,(.7,.5,.04),(.8,-.02,1.05),'#ffffff',rot=(0,0,.08),par=j,bv=.01); box(g,(.8,.6,.06),(.8,-.03,1.11),'#ffc970',rot=(.12,0,0),par=j,bv=.03)
    pet(g,'ghost',(1.35,-.95,.72),-.4,1.35); D(g,[('tree2',1.4,1.05,0,.25,PK),('flower',-1.25,-1.05,0,.62,None),('lamp',-1.5,.35,0,.42,None)])
    g=new('duan'); j=g.joint((0,.2,.28),0); j.rotation_euler=(.05,.2,.0); cyl(g,.42,1.35,(0,0,1.25),'#fffaf1',par=j,bv=.06); cyl(g,.42,.75,(0,0,2.3),'#e2604a',r2=.03,par=j); cyl(g,.44,.12,(0,0,.62),'#e2604a',par=j); cyl(g,.26,.24,(0,0,.45),'#5a6684',r2=.18,par=j); tor(g,.2,.05,(0,-.42,1.5),'#ffc53d',rot=(X,0,0),par=j); ball(g,.19,(0,-.36,1.5),'#4fb7ff',par=j,em=.3,sc=(1,.45,1))
    for a in(0,2.09,4.19): box(g,(.1,.5,.62),(.55*math.sin(a),.55*math.cos(a),.72),'#0b9a8c',rot=(0,0,-a),par=j,bv=.045)
    for x,y,r in((-.55,-.25,.3),(.5,-.2,.34),(0,-.55,.3),(-.3,.4,.3),(.45,.45,.28),(-.9,.1,.22),(.95,.1,.2)): ball(g,r,(x,y+.2,.34),'#ffffff')
    pet(g,'dragon',(-1.35,-.75,.55),.45,1.5); D(g,[('tree0',1.4,.95,0,.26,PK),('flower',1.25,-1.0,0,.62,None),('flower',-.3,-1.6,0,.5,None)])
    return L
# ---------- ánh sáng, máy ảnh ----------
W=bpy.data.worlds.new('w'); W.use_nodes=True; S.world=W; bg=W.node_tree.nodes['Background']
def lamp(n,rx,rz,e,c,a=.06): L=bpy.data.lights.new(n,'SUN'); o=bpy.data.objects.new(n,L); S.collection.objects.link(o); o.rotation_euler=(math.radians(rx),0,math.radians(rz)); L.energy=e; L.color=c; L.angle=a; return o
sun=lamp('sun',48,-38,3.2,(1,.93,.8)); rim=lamp('rim',62,150,1.2,(1,.7,.8),.4)
def mood(m):
    a={'sang':((.66,.80,1),.95,48,-38,3.3,(1,.93,.80),1.0,(1,.78,.86)),'chieu':((.95,.62,.70),.70,68,-62,3.6,(1,.60,.36),1.6,(1,.45,.62)),'toi':((.20,.27,.62),.62,42,-30,1.25,(.62,.74,1),1.1,(.55,.45,1))}[m]
    bg.inputs[0].default_value=(*a[0],1); bg.inputs[1].default_value=a[1]; sun.rotation_euler=(math.radians(a[2]),0,math.radians(a[3])); sun.data.energy=a[4]; sun.data.color=a[5]; rim.data.energy=a[6]; rim.data.color=a[7]
    if bpy.data.materials.get('glow'):
        b=next(q for q in bpy.data.materials['glow'].node_tree.nodes if q.type=='BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value=(1,.62,.22,1); b.inputs['Emission Strength'].default_value={'sang':.4,'chieu':2.5,'toi':7}[m]
c=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',c); S.collection.objects.link(cam); S.camera=cam; c.clip_end=500
S.render.engine='CYCLES'; S.cycles.samples=int(110*PC) if PC<1 else 110; S.cycles.use_denoising=True; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
try:
    pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices(); [setattr(d,'use',True) for d in pr.devices]; S.cycles.device='GPU'
except Exception as e: print('CPU',e); S.cycles.device='CPU'
def shot(f,w,h,loc,tgt,lens=50):
    c.lens=lens; cam.location=loc; cam.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.render.resolution_x,S.render.resolution_y=int(w*PC),int(h*PC); S.render.filepath=BASE+'out/'+f; bpy.ops.render.render(write_still=True); print('XONG',f,flush=True)
os.makedirs(BASE+'out',exist_ok=True)
M=[j for j in JOBS if j in('sang','chieu','toi')]
if M:
    g=turtle_isle(); night=[]
    for x,y,z in((-1,-3.2,2.6),(1.1,-1.5,2.8),(5,-5.6,2.2),(-5.4,-.8,2.6),(1.4,-5.2,2.4),(-1.4,-6.6,2.2),(5,2.5,3)): L=bpy.data.lights.new('d','POINT'); L.color=(1,.62,.25); L.shadow_soft_size=.3; o=bpy.data.objects.new('d',L); S.collection.objects.link(o); o.location=(x,y,z); night.append(L)
    for m in M:
        mood(m); g.awake.hide_render=m=='toi'; g.sleep.hide_render=m!='toi'
        for L in night: L.energy={'sang':0,'chieu':60,'toi':170}[m]
        shot(f'dao-{m}.png',1500,1320,(0,-48,25),(-1.3,-2.6,.1),49)
    bpy.context.view_layer.update(); json.dump({k:[round(v,4) for v in world_to_camera_view(S,cam,Vector(p))[:2]] for k,p in g.spots.items()},open(BASE+'out/spots.json','w')); g.show(False)
for L in bpy.data.lights: L.energy=0 if L.type=='POINT' else L.energy # đèn trên đảo không hắt vào mây, thú
if 'may' in JOBS:
    S.view_settings.exposure=-.42
    for i,(sd,w,h) in enumerate(((3,3.4,1.5),(8,5.4,1.3),(21,2.2,1.2))):
        o=cloud(sd,w,h)
        for m in('sang','chieu','toi'): mood(m); shot(f'may{i+1}-{m}.png',900 if i<2 else 600,420 if i<2 else 380,(0,-30,3.2),(0,0,.85),{0:112,1:78,2:120}[i])
        bpy.data.objects.remove(o)
S.view_settings.exposure=0
if 'thu' in JOBS:
    for k,z in(('dragon',-.45),('cloud',.55)):
        g=G(k); pet(g,k,(0,0,0),z,1)
        for m in('sang','chieu','toi'): mood(m); shot(f'{k}-{m}.png',420,420,(0,-6,1.0),(0,0,.12),150 if k=='dragon' else 210)
        g.show(False)
if 'dao' in JOBS:
    S.view_settings.exposure=-.22; mood('sang'); L=islets(); [g.show(False) for g in L.values()]
    for n,g in L.items(): g.show(True); shot(f'khu-{n}.png',820,820,(-1.6,-13.5,5.6),(0,0,.32),68); g.show(False)
if 'dao2' in JOBS:
    S.view_settings.exposure=-.22; mood('sang'); L=islets2(); [g.show(False) for g in L.values()]
    for n,g in L.items(): g.show(True); shot(f'khu-{n}.png',820,820,(-1.6,-13.5,5.6),(0,0,.32),68); g.show(False)
if 'robot' in JOBS: # hình cho Robot phiêu lưu: mỗi ô một ảnh, máy ảnh trực giao 2:1
    S.view_settings.exposure=-.12; mood('sang'); c.type='ORTHO'; c.ortho_scale=2.0; X=math.pi/2
    def anh(n,f,cao=.42):
        g=G(n); f(g); cam.location=(8,-8,8*math.sqrt(2)*math.tan(math.pi/6)+cao); cam.rotation_euler=(math.radians(60),0,math.radians(45)); S.render.resolution_x=S.render.resolution_y=int(300*PC); S.render.filepath=BASE+'out/rb-'+n+'.png'; bpy.ops.render.render(write_still=True); print('XONG',n,flush=True); g.show(False)
    def san(g,a,b): box(g,(.98,.98,.30),(0,0,-.15),b,bv=.07); box(g,(.92,.92,.05),(0,0,-.02),a,bv=.03)
    anh('san1',lambda g:san(g,'#f6e7c4','#c9a26a')); anh('san2',lambda g:san(g,'#eed9ad','#c9a26a'))
    def ho(g): box(g,(.98,.98,.30),(0,0,-.15),'#8a6a4a',bv=.07); cyl(g,.38,.04,(0,0,.0),'#1d1730',bv=.01); tor(g,.38,.045,(0,0,.01),'#7a5a3c')
    anh('ho',ho)
    def da(g): san(g,'#8cc665','#6f9a4a'); box(g,(.80,.80,.62),(0,0,.30),'#9fb0b8',bv=.16,rough=.8); box(g,(.52,.5,.22),(.05,.04,.66),'#b7c6cc',bv=.1,rough=.8); g.put('bush0',(-.26,-.3,.0),.4,.20)
    anh('tuong1',da)
    def cay(g): san(g,'#8cc665','#6f9a4a'); g.put('tree1',(0,0,0),.6,.135)
    anh('tuong2',cay)
    def thung(g): san(g,'#8cc665','#6f9a4a'); box(g,(.66,.66,.60),(0,0,.31),'#d9964a',bv=.05); [box(g,(.70,.70,.08),(0,0,z),'#a8692c',bv=.03) for z in(.06,.56)]; box(g,(.09,.70,.52),(0,0,.31),'#a8692c',bv=.03); box(g,(.70,.09,.52),(0,0,.31),'#a8692c',bv=.03)
    anh('tuong3',thung)
    def co_(g): cyl(g,.16,.06,(0,0,.03),'#fff6e2'); cyl(g,.025,.95,(0,0,.5),'#a8744a'); box(g,(.42,.03,.28),(.22,0,.80),'#ff5d5d',bv=.02); cyl(g,.05,.05,(0,0,.98),'#ffc53d')
    anh('co',co_)
    def pin(g): cyl(g,.15,.36,(0,0,.30),'#2fc27a',bv=.04); cyl(g,.155,.12,(0,0,.17),'#1b7a4b',bv=.02); cyl(g,.07,.07,(0,0,.51),'#f1f4f8'); tor(g,.24,.02,(0,0,.06),'#ffe27a')
    anh('pin',pin)
    def may(ok):
        def f(g):
            box(g,(.6,.44,.42),(0,0,.24),'#5a8fe0' if ok else '#8b8f9c',bv=.07); box(g,(.36,.03,.2),(-.02,-.225,.28),'#a8f0c6' if ok else '#3a3040',bv=.02,em=.9 if ok else 0); cyl(g,.08,.22,(.17,.05,.54),'#d5dbe8'); ball(g,.075,(-.18,.02,.50),'#4cc38a' if ok else '#ff4d4d',em=1.2)
            if not ok: [ball(g,r,(.17+x,.05,z),'#6b6675') for x,z,r in((0,.74,.08),(.07,.86,.10),(-.03,.99,.07))]; box(g,(.3,.02,.05),(.05,-.24,.12),'#ff8a3d',rot=(0,.6,0),bv=.01)
        return f
    anh('may0',may(0)); anh('may1',may(1))
    def nut(on):
        def f(g): cyl(g,.27,.10,(0,0,.05),'#59607a'); cyl(g,.18,.06 if on else .16,(0,0,.12 if on else .16),'#4cc38a' if on else '#ff5d5d',bv=.03,em=.8 if on else .1)
        return f
    anh('nut0',nut(0)); anh('nut1',nut(1))
    def cua(mo):
        def f(g):
            for q in(-1,1): box(g,(.14,.14,.86),(0,q*.40,.43),'#8a5a34',bv=.03)
            box(g,(.18,.98,.13),(0,0,.90),'#a8692c',bv=.04)
            if mo: cyl(g,.05,.03,(.1,0,.90),'#4cc38a',rot=(0,X,0),em=1.5)
            else: [box(g,(.06,.10,.74),(0,y,.42),'#e2604a',bv=.02) for y in(-.26,-.09,.09,.26)]; cyl(g,.05,.03,(.1,0,.90),'#ff4d4d',rot=(0,X,0),em=1.5)
        return f
    anh('cua0',cua(0)); anh('cua1',cua(1))
    for h,z in((0,math.pi),(1,X),(2,0),(3,-X)): anh(f'robot{h}',lambda g:pet(g,'robot',(0,0,.0),z,1.02))
print('HET',flush=True)
