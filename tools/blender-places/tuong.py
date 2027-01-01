# Tượng Phật ngồi thiền (tự nặn bằng khối mềm), xuất thành src/ic3/world/models/architecture/tuong.glb
# Chạy: python tuong.py <tệp.glb> [ảnh xem thử.png]
import bpy, sys, math
from mathutils import Vector
out=sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
mb=bpy.data.metaballs.new('m'); mb.resolution=.035; mb.threshold=.1; ob=bpy.data.objects.new('m',mb); sc.collection.objects.link(ob)
def el(x,y,z,a,b,c,rx=0,ry=0,rz=0):
    e=mb.elements.new(); e.type='ELLIPSOID'; e.co=(x,y,z); e.radius=1.5; k=1.0; e.size_x,e.size_y,e.size_z=a*k,b*k,c*k; e.stiffness=6
    from mathutils import Euler; e.rotation=Euler((rx,ry,rz)).to_quaternion()
def limb(p,q,r0,r1,n=9):
    for i in range(n+1):
        t=i/n; c=Vector(p).lerp(Vector(q),t); r=r0+(r1-r0)*t; el(*c,r,r,r)
S=.78
el(0,.02,1.0,.44*S,.31*S,.36*S); el(0,0,1.32,.45*S,.3*S,.36*S); el(0,0,1.56,.42*S,.27*S,.2*S); el(0,.02,1.7,.24*S,.2*S,.14*S)
for s in(-1,1):
    limb((s*.37,.01,1.56),(s*.6,-.03,1.1),.15*S,.17*S); el(s*.42,-.06,1.1,.24*S,.26*S,.34*S); el(s*.4,-.26,.92,.3*S,.24*S,.2*S); el(s*.62,-.1,.9,.2*S,.24*S,.16*S); limb((s*.66,-.05,1.12),(s*.2,-.47,.86),.13*S,.1*S); limb((s*.16,-.5,.84),(s*-.1,-.54,.85),.085*S,.06*S,5)
    limb((s*.28,.02,.66),(s*.98,-.36,.52),.27*S,.2*S); limb((s*.98,-.4,.48),(s*-.1,-.66,.46),.19*S,.13*S); el(s*.16,-.63,.62,.2*S,.09*S,.06*S)
el(0,.06,.62,.5*S,.34*S,.22*S)
limb((0,-.01,1.66),(0,-.03,1.9),.17*S,.15*S,4)
el(0,-.04,2.16,.25*S,.27*S,.32*S); el(0,-.09,2.02,.2*S,.2*S,.17*S); el(0,.0,2.5,.14*S,.14*S,.12*S)
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob); o=bpy.data.objects.new('tuong_0',me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
def add(obj): obj.select_set(True); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.join()
def tube(P,r,taper=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=2; c.resolution_u=6; s=c.splines.new('NURBS'); s.points.add(len(P)-1); s.use_endpoint_u=True; s.order_u=3
    for i,p in enumerate(P): s.points[i].co=(*p,1); s.points[i].radius=(math.sin((i+.5)/len(P)*math.pi) if taper else 1)
    q=bpy.data.objects.new('c',c); sc.collection.objects.link(q); bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active=q; bpy.ops.object.convert(target='MESH'); q=bpy.context.object; bpy.ops.object.select_all(action='DESELECT'); add(q)
def surf(x,z,y0=-3):
    bvh=surf.b; h=bvh.ray_cast(Vector((x,y0,z)),Vector((0,1,0))); return h[0].y if h[0] else None
from mathutils.bvhtree import BVHTree
surf.b=BVHTree.FromPolygons([v.co[:] for v in me.vertices],[p.vertices[:] for p in me.polygons])
def line(pts,r,off=.0,taper=True):
    P=[]
    for x,z in pts:
        y=surf(x,z)
        if y is not None: P.append((x,y+off,z))
    if len(P)>2: tube(P,r,taper)
# nếp áo cà sa vắt vai trái xuống hông phải, tà áo phủ đùi
for k in range(6): line([(.34-.055*k-t*(.66-.05*k),1.66-t*(.62-.02*k)-.07*math.sin(t*math.pi)) for t in[i/12 for i in range(13)]],.021,.004)
for s in(-1,1):
    for k in range(5): line([(s*(.5+.035*k+t*.1),1.5-.1*k-t*.34) for t in[i/8 for i in range(9)]],.017,.003)
    for k in range(4): line([(s*(.62-.1*k-t*.16),1.02-.05*k-.16*t) for t in[i/8 for i in range(9)]],.018,.003)
line([(.3-t*.62,1.7-t*.5-.06*math.sin(t*math.pi)) for t in[i/12 for i in range(13)]],.032,.006)
for s in(-1,1):
    for k in range(6): line([(s*(.16+t*.78),.76-.065*k-.1*t*t+.04*math.sin(t*math.pi)) for t in[i/10 for i in range(11)]],.02,.004)
# nét mặt hiền: mi khép, mũi, miệng, tai dài
for s in(-1,1):
    line([(s*(.045+t*.085),2.125-.02*math.sin(t*math.pi)) for t in[i/6 for i in range(7)]],.0125)
    line([(s*(.035+t*.11),2.19+.03*math.sin(t*math.pi)) for t in[i/6 for i in range(7)]],.0095)
    tube([(s*.215,-.05,2.2),(s*.25,-.04,2.13),(s*.235,-.05,2.0),(s*.21,-.07,1.93)],.026)
line([(0,2.17-t*.1) for t in[i/6 for i in range(7)]],.019,.0,False); line([(-.05+t*.1,2.0-.01*math.sin(t*math.pi)) for t in[i/6 for i in range(7)]],.014)
# tóc xoắn ốc: những hạt nhỏ trên đầu và nhục kế
bm=[]
for ring in range(9):
    ph=.1+ring*.155; n=max(1,int(26*math.sin(ph)))
    for i in range(n):
        a=i/n*math.tau+ring*.5; x=math.sin(ph)*math.cos(a); y=math.sin(ph)*math.sin(a); z=math.cos(ph)
        if y<-.5 and z<.52: continue
        c=Vector((x*.235,y*.25-.03,2.19+z*.285)); bm.append(c)
for ring in range(5):
    ph=.1+ring*.32; n=max(1,int(13*math.sin(ph)))
    for i in range(n): a=i/n*math.tau+ring; bm.append(Vector((math.sin(ph)*math.cos(a)*.115,math.sin(ph)*math.sin(a)*.115,2.5+math.cos(ph)*.1)))
for c in bm:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.036,location=c); q=bpy.context.object; bpy.ops.object.select_all(action='DESELECT'); add(q)
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
n0=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,15000/n0); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth()
print('tam giác',sum(len(p.vertices)-2 for p in o.data.polygons)); zs=[v.co.z for v in o.data.vertices]; print('cao',min(zs),max(zs))
bpy.ops.export_scene.gltf(filepath=out,use_selection=True,export_format='GLB',export_materials='NONE',export_apply=True)
if len(sys.argv)>2:
    mt=bpy.data.materials.new('g'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.8,.5,.12,1); b.inputs['Roughness'].default_value=.35; b.inputs['Metallic'].default_value=.6; o.data.materials.append(mt)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.5,.55,1)
    l=bpy.data.lights.new('l','AREA'); l.energy=300; l.size=3; lo=bpy.data.objects.new('l',l); lo.location=(-3,-4,4); lo.rotation_euler=(Vector((0,0,1.4))-lo.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(lo)
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); co.location=(0,-6,1.9); co.rotation_euler=(Vector((0,0,1.5))-co.location).to_track_quat('-Z','Y').to_euler(); c.lens=70; sc.collection.objects.link(co); sc.camera=co; sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.render.resolution_x=600; sc.render.resolution_y=640; sc.render.filepath=sys.argv[2]; bpy.ops.render.render(write_still=True)
