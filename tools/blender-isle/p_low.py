import bpy,numpy as np,math
bpy.ops.wm.read_factory_settings(use_empty=True)
d=np.load('parts/raw.npz'); me=bpy.data.meshes.new('turtle'); 
me.from_pydata(d['v'].tolist(),[],d['f'].tolist()); me.update()
o=bpy.data.objects.new('turtle',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
m=o.modifiers.new('s','SMOOTH'); m.iterations=3; m.factor=.5
m=o.modifiers.new('d','DECIMATE'); m.ratio=9000/len(me.polygons); m.use_symmetry=True; m.symmetry_axis='Y'
for n in ['s','d']: bpy.ops.object.modifier_apply(modifier=n)
bpy.ops.object.shade_smooth()

import bmesh
bm=bmesh.new(); bm.from_mesh(o.data); uv=bm.loops.layers.uv.new('UVMap')
def rr(p): return math.hypot(p.x/42,p.y/34)
bm.normal_update(); grp={}
for f in bm.faces:
    c=f.calc_center_median(); r=rr(c); ang=math.atan2(c.y/34,c.x/42); ay=abs(c.y)
    g='head' if c.x>10 and ay<13 else ('fT' if f.normal.z>0 else 'fB')+str(int(c.x>0))+str(int(c.y>0))
    grp[f.index]=g
    for l in f.loops:
        p=l.vert.co
        if g[0]=='s':
            a=math.atan2(p.y/34,p.x/42); a+=2*math.pi*round((ang-a)/(2*math.pi)); l[uv].uv=(a*38.5/100,(p.z*1.0-(rr(p)-1)*9*(1 if p.z>-4 else -1))/100+int(g[1])*.2)
        elif g[0]=='f': k=1 if g[1]=='T' else .45; l[uv].uv=(p.x/100*k+3+int(g[2]),p.y/100*k+ (0 if g[1]=='T' else 3))
    f.select=g=='head'
bm.to_mesh(o.data); bm.free()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=math.radians(75),island_margin=.002,scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')
# đưa đầu về cùng tỉ lệ (gấp 1.5 vì hay nhìn gần)
import numpy as np
me=o.data; ul=me.uv_layers.active.data
hd=[p for p in me.polygons if grp[p.index]=='head']
A3=sum(p.area for p in hd); 
def a2(p): q=[ul[i].uv for i in p.loop_indices]; return abs((q[1]-q[0]).cross(q[2]-q[0]))/2
k=math.sqrt(A3/1e4/max(1e-9,sum(map(a2,hd))))*1.5
for p in hd:
    for i in p.loop_indices: ul[i].uv=(ul[i].uv.x*k+9,ul[i].uv.y*k)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.003,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
print('tris',len(o.data.polygons))
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'
mt=bpy.data.materials.new('b'); mt.use_nodes=True; nt=mt.node_tree; nt.nodes.clear(); o.data.materials.append(mt)
out=nt.nodes.new('ShaderNodeOutputMaterial'); em=nt.nodes.new('ShaderNodeEmission'); g=nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(em.outputs[0],out.inputs[0]); im=nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active=im
R=2048
def bake(name,src,samples=1,kind='EMIT'):
    i=bpy.data.images.new(name,R,R,float_buffer=True,is_data=True); im.image=i; s.cycles.samples=samples
    if src: nt.links.new(g.outputs[src],em.inputs[0])
    bpy.ops.object.bake(type=kind,margin=6); a=np.empty(R*R*4,np.float32); i.pixels.foreach_get(a); return a.reshape(R,R,4)[...,:3].copy()
P=bake('P','Position'); N=bake('N','Normal'); 
w=bpy.data.worlds.new('w'); s.world=w; w.light_settings.distance=9
A=bake('A',None,24,'AO')
np.savez('parts/bake.npz',P=P,N=N,A=A[...,0])
# tangent/bitangent theo UV: suy ra từ đạo hàm P khi vẽ
bpy.ops.wm.save_as_mainfile(filepath='/tmp/h/isle/parts/turtle.blend')
