# Sau home_sdf.py. Rùa bé (mắt thức / ngủ) và đảo nổi → out/home.glb
import os,re; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'life.py')).read(); exec(src[:src.index('# ---------- thú')].replace('pets.npz','home.npz'))
O={}
for n in('turtle','islet'):
    o=obj(n,D[n+'_v'].tolist(),D[n+'_f'].tolist(),D[n+'_c'].tolist(),'pet'); sel([o]); a=o.modifiers.new('s','SMOOTH'); a.iterations=3; a.factor=.5; a=o.modifiers.new('d','DECIMATE'); a.ratio=min(1,int(D[n+'_n'])/len(o.data.polygons)); [bpy.ops.object.modifier_apply(modifier=q) for q in('s','d')]; o.data.shade_smooth(); O[n]=o
i=src.index('def hit('); exec(src[i:src.index('def face(')].replace('(x,-2,z)','(x,-60,z)'))
def smile(b):
    pts=[hit(O['turtle'],u/6*1.05,.42+.30*(u/6)**2)[0]+Vector((0,-.02,0)) for u in range(-6,7)]; b.tube(pts,[.10*(1-.5*abs(u/6)) for u in range(-6,7)],[hx('#1f5f5c')]*13,6)
b=B(); smile(b)
for s in(-1,1):
    p,_=hit(O['turtle'],s*1.68,2.4); r=.74; c=p+Vector((0,.10,0)); dk,ir=hx('#1b1226'),hx('#e08a2c'); ball(b,c,r,(.86,.5,1.12),lambda t:mix(ir,dk,min(1,max(0,(t-.12)*2.3))),20,14); ball(b,c+Vector((r*.28,-r*.42,r*.44)),r*.32,(1,.5,1.1),lambda t:(1,1,1),10,8); ball(b,c+Vector((-r*.3,-r*.45,-r*.4)),r*.15,(1,.5,1),lambda t:(1,1,1),8,6)
b.out('turtle_awake','peteye'); b=B(); smile(b)
for s in(-1,1): b.tube([hit(O['turtle'],s*1.68+u/5*.70,2.2+.32*(u/5)**2)[0]+Vector((0,-.02,0)) for u in range(-5,6)],[.13*(1-.45*abs(u/5)) for u in range(-5,6)],[hx('#1b3b3f')]*11,6)
b.out('turtle_sleep','peteye')
for q,(c,d) in enumerate((('#ff8fb8','#ffe27a'),('#ffd24a','#e98a2b'),('#fffaf4','#ffc53d'),('#c79bff','#ffe27a'))): # khóm hoa
    b=B(); R=random.Random(q)
    for k in range(5):
        a=k*2.4+q; r=.10+.06*k; x,y,z=math.cos(a)*r,math.sin(a)*r,.42+.13*((k*2)%3); b.tube([(x*.3,y*.3,0),(x*.7,y*.7,z*.6),(x,y,z)],[.022,.018,.015],[hx('#5faa45')]*3,5); b.leaf((x*.3,y*.3,.02),a+.8,.30,.05,.9,.25,'#4f9a3e','#9ad564',5)
        for i in range(5): t=i*math.tau/5+a; ball(b,(x+math.cos(t)*.085,y+math.sin(t)*.085-.02,z+.02),.075,(1,1,.62),lambda u:mix(hx(c),(1,1,1),.25*u),8,6)
        ball(b,(x,y-.02,z+.05),.05,(1,1,.8),lambda u:hx(d),8,6)
    b.out(f'hoa{q}','crop')
bpy.ops.export_scene.gltf(filepath='/tmp/h/isle/out/home.glb',export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_yup=True); print('KIT',[(o.name,len(o.data.polygons)) for o in bpy.data.objects])
