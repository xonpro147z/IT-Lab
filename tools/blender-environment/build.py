# python3 build.py [trees|props] → models/environment/{trees,props}.glb. Dựng mức 0-3 trong Blender, nướng bóng khe (AO) bằng Cycles vào màu đỉnh, xuất GLB.
import bpy, sys, os, numpy as np, time
from kit import Tree, nrm
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/ic3/world/models/environment'); os.makedirs(OUT, exist_ok=True)
SPP = int(os.environ.get('SPP', 20)); what = sys.argv[1] if len(sys.argv) > 1 else 'trees'; pick = sys.argv[2].split(',') if len(sys.argv) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = 2.2; sc.render.bake.target = 'VERTEX_COLORS'
mat = bpy.data.materials.new('env'); mat.use_nodes = True
B3 = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
def only(o):
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def make(name, P, F, N, C, W):
    W = np.where((W < .004) & (np.abs(W - .0009) > 1e-6), 0, W)   # khoảng này dành riêng để đánh dấu lồng đèn
    me = bpy.data.meshes.new(name); me.from_pydata(B3(P).tolist(), [], F.tolist()); me.shade_smooth(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat)
    a = me.color_attributes.new('COLOR_0', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, W].astype(np.float32).ravel()); n = me.attributes.new('nn', 'FLOAT_VECTOR', 'POINT'); n.data.foreach_set('vector', B3(N).astype(np.float32).ravel()); return o
def get(me, k, d, f): v = np.empty(len(me.vertices) * d, np.float32); me.attributes[k].data.foreach_get(f, v); return v.reshape(-1, d)
def decimate(o, n):
    if len(o.data.polygons) <= n: return
    only(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
def finish(o, k=.62, floor=True):
    me = o.data; gl = None
    if floor: bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -.03)); gl = bpy.context.object
    ao = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ao; only(o); bpy.ops.object.bake(type='AO'); 
    if gl: bpy.data.objects.remove(gl)
    A = np.clip(get(me, 'ao', 4, 'color')[:, :1] * 1.45, 0, 1); C = get(me, 'COLOR_0', 4, 'color'); q = (1 - k) + k * A; C[:, :3] = np.clip(C[:, :3] * q ** np.array([1.12, 1., .86]), 0, 1); me.color_attributes['COLOR_0'].data.foreach_set('color', C.ravel())   # khe tối ngả lạnh
    N = nrm(get(me, 'nn', 3, 'vector')); me.color_attributes.remove(me.color_attributes['ao']); me.attributes.remove(me.attributes['nn']); me.normals_split_custom_set_from_vertices(N.tolist()); me.color_attributes.active_color = me.color_attributes['COLOR_0']; me.color_attributes.render_color_index = 0
def export(f, objs):
    for x in bpy.data.objects: x.select_set(x in objs)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='NONE', export_texcoords=False)
    print('XONG', f, os.path.getsize(f) // 1024, 'KB', flush=True)
objs, t0 = [], time.time()
if what == 'trees':
    import trees
    for k, (f, n) in trees.TREES.items():
        if pick and k not in pick: continue
        for v in range(n):
            t = Tree(v + 1); f(t, v); L = []
            for lod in range(4):
                o = make(f'{k}{v}_{lod}', *t.build(min(lod, 2))); lod > 1 and decimate(o, (520 if k != 'dua' else 360) if lod == 2 else 150); finish(o, .12 if k == 'hoa' else .4 if k in ('dao', 'phuong', 'banglang') else .5); L.append(len(o.data.polygons)); objs.append(o)
            o = make(f'{k}{v}_4', *t.build(2, .8)); decimate(o, 330); finish(o, .1); objs.append(o)
            print(k, v, L, round(time.time() - t0), 's', flush=True)
else:
    import props
    props.run(make, decimate, finish, objs, pick)
export(OUT + f'/{what}.glb', objs)
