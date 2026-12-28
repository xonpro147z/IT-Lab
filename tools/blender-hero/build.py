# python3 build.py → models/hero/hero.glb + hero_n.webp. Nặn → Blender giảm lưới 3 mức → trải UV chung → nướng normal → gắn xương → xuất GLB
import bpy, bmesh, sys, os, math, numpy as np
import parts, antigravity, eyes
from sculpt import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/ic3/world/models/hero'); os.makedirs(OUT, exist_ok=True); ATLAS = int(os.environ.get('ATLAS', 2048))
import tempfile; TMP = tempfile.mkdtemp()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
BONES = {'body':(None,(0,.9,0)),'head':('body',(0,1.82,0)),'armR':('body',(.4,1.69,0)),'elbowR':('armR',(.41,1.27,0)),'legR':('body',(.175,.9,0)),'kneeR':('legR',(.18,.5,0)),'footR':('kneeR',(.18,.16,0)),'legL':('body',(-.175,.9,0)),'lidR':('head',(.158*1.1,1.82+1.1*(.42-.045+.134),.349*1.1))}
B3 = lambda p: (p[0], -p[2], p[1])
arm = bpy.data.objects.new('rig', bpy.data.armatures.new('rig')); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n,(pa,h) in BONES.items(): b = arm.data.edit_bones.new(n); b.head = B3(h); b.tail = B3((h[0],h[1],h[2]+.1)); b.parent = arm.data.edit_bones[pa] if pa else None
bpy.ops.object.mode_set(mode='OBJECT')
ss = lambda a,b,v: (lambda t: t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def weights(name, j, P, Z):
    x,y,z = P.T; w = {}
    if j == 'armR': e = 1-ss(1.2,1.34,y); b = ss(1.62,1.74,y)*(1-ss(.3,.4,x)); w = {'elbowR':e*(1-b),'armR':(1-e)*(1-b),'body':b}
    elif j == 'legR': k = 1-ss(.43,.57,y); b = ss(.84,.95,y)*.75; w = {'kneeR':k*(1-b),'legR':(1-k)*(1-b),'body':b}
    elif j == 'head' and name == 'head': n = 1-ss(1.8,1.92,y); w = {'body':n,'head':1-n}
    elif name == 'eye': L = np.isin(Z,(eyes.LID,eyes.LID+100)).astype(float); w = {'lidR':L,'head':1-L}
    elif name == 'pelvis': s = (1-ss(.8,.95,y))*.6*ss(.02,.12,np.abs(x)); w = {'legR':s*(x>0),'legL':s*(x<0),'body':1-s}
    else: w = {j: np.ones(len(P))}
    return w
def mesh(name, P, F):
    me = bpy.data.meshes.new(name); me.from_pydata(np.stack([P[:,0],-P[:,2],P[:,1]],1).tolist(), [], F.tolist()); me.shade_smooth(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def only(*L):
    for o in bpy.data.objects: o.select_set(o in L)
    bpy.context.view_layer.objects.active = L[-1]
def apply(o, **m):
    only(o)
    for t,kw in m.items():
        q = o.modifiers.new(t, t)
        for a,v in kw.items(): setattr(q, a, v)
        bpy.ops.object.modifier_apply(modifier=q.name)
def co(o): v = np.empty(len(o.data.vertices)*3, np.float32); o.data.vertices.foreach_get('co', v); v = v.reshape(-1,3); return np.stack([v[:,0], v[:,2], -v[:,1]], 1)
XF = {'head': lambda P: P*1.1+[0,1.82+.462,0], 'footR': lambda P: P+[.18,0,.03]}; INV = {'head': lambda P: (P-[0,1.82+.462,0])/1.1, 'footR': lambda P: P-[.18,0,.03]}
low, high, info = [], {}, {}
only_ = [a for a in sys.argv[1:] if not a.startswith('-')]
for name,(f,lo,hi,h,j,tris) in parts.P.items():
    if name == 'eyes' or (only_ and name not in only_): continue
    s = Sculpt(lo, hi, h); f(s); P,F,N,z,ao = s.mesh(); X = XF.get(j, lambda P: P)
    lab = __import__('scipy.sparse.csgraph',fromlist=['x']).connected_components(__import__('scipy.sparse',fromlist=['x']).coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(P),)*2))[1]; big = np.bincount(lab); F = F[big[lab[F[:,0]]] > 60]   # bỏ mảnh vụn lơ lửng
    H = mesh(name+'_hi', X(P), F); apply(H, SMOOTH=dict(iterations=2, factor=.5)); high[name] = H; info[name] = (s, INV.get(j, lambda P: P), j)
    for lod,n in enumerate(tris):
        o = H.copy(); o.data = H.data.copy(); o.name = f'{name}_{lod}'; sc.collection.objects.link(o); apply(o, DECIMATE=dict(ratio=min(1, n/len(F)))); o['part'] = name; o['lod'] = lod; low.append(o)
    print('NAN', name, len(F), [len(o.data.polygons) for o in low[-3:]], flush=True)
# UV chung cho các bản LOD0
L0 = [o for o in low if o['lod'] == 0]
for o in L0: o.data.uv_layers.new(name='UVMap')
only(*L0); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0, area_weight=.3); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin=.0025); bpy.ops.object.mode_set(mode='OBJECT')
img = bpy.data.images.new('hero_n', ATLAS, ATLAS, float_buffer=False, is_data=True); img.generated_color = (.5,.5,1,1); mat = bpy.data.materials.new('hero'); mat.use_nodes = True; t = mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; mat.node_tree.nodes.active = t
for o in low: o.data.materials.clear(); o.data.materials.append(mat)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = .012; sc.render.bake.max_ray_distance = .03; sc.render.bake.margin = 6; sc.render.bake.use_clear = False
if '-nobake' not in sys.argv:
    for o in L0: only(high[o['part']], o); bpy.ops.object.bake(type='NORMAL'); print('NUONG', o.name, flush=True)
    img.filepath_raw = TMP+'/hero_n.png'; img.file_format = 'PNG'; img.save(); from PIL import Image; Image.open(TMP+'/hero_n.png').convert('RGB').save(OUT+'/hero_n.webp', quality=88, method=6)
for o in high.values(): bpy.data.objects.remove(o)
# mắt dựng bằng công thức, chỉ mắt phải (bên trái soi gương trong game)
for lod in range(3): P,F,Z,S = eyes.build(lod); n = np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); o = mesh(f'eye_{lod}', XF['head'](P), F); o['part'] = 'eye'; o['lod'] = lod; o.data.materials.append(mat); o.data.uv_layers.new(name='UVMap'); info[f'eye{lod}'] = (Z,S); low.append(o)
# vùng màu theo từng mặt (tách đỉnh để ranh giới màu sắc nét), độ tối khe, trọng số xương
for o in low:
    name, lod = o['part'], o['lod']; me = o.data; P = co(o); nf = len(me.polygons); vi = np.empty(nf*3, np.int32); me.loops.foreach_get('vertex_index', vi); T = vi.reshape(-1,3)
    if name == 'eye': Z,S = info[f'eye{lod}']; fz = Z[T[:,0]]; ao = S; j = 'head'
    else:
        s,inv,j = info[name]; nr = np.empty(len(P)*3, np.float32); me.vertices.foreach_get('normal', nr); nr = nr.reshape(-1,3); nr = np.stack([nr[:,0],nr[:,2],-nr[:,1]],1); Q = inv(P); fz = s.at(Q[T].mean(1) - nr[T].mean(1)*s.h*.9, s.m, 0).astype(int); ao = np.ones(len(P))
        for r in (.02,.045,.09): ao -= .9*np.clip(r - s.at(Q+nr*r, s.d), 0, r)/r*.33
        ao = np.clip(ao,.4,1)
    ca = me.color_attributes.new('COLOR_0','FLOAT_COLOR','CORNER'); c = np.zeros((nf*3,4), np.float32); c[:,0] = np.repeat(np.where(fz>=100, eyes.LASH, fz),3)/32; c[:,1] = ao[vi]/1.6; c[:,2] = 0; c[:,3] = 1; ca.data.foreach_set('color', c.ravel()); me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
    zv = Z if name == 'eye' else None
    for b,w in weights(name, j, P, zv).items():
        g = o.vertex_groups.new(name=b)
        for i in np.nonzero(w > .004)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
    o.parent = arm; q = o.modifiers.new('rig','ARMATURE'); q.object = arm
bpy.ops.wm.save_as_mainfile(filepath=TMP+'/hero.blend', compress=True)
only(arm, *low); mat.node_tree.nodes.remove(t)
bpy.ops.export_scene.gltf(filepath=OUT+'/hero.glb', export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='NONE', export_skins=True, export_influence_nb=4, export_def_bones=False, export_morph=False)
print('XONG', os.path.getsize(OUT+'/hero.glb')//1024, 'KB', {f'LOD{k}': sum(len(o.data.polygons) for o in low if o['lod']==k) for k in range(3)})
