# python3 build.py [bộ] [tên,tên] → models/architecture/<bộ>.glb. Mỗi mô hình 3 mức + nướng bóng khe (AO) bằng Cycles vào màu đỉnh; chất liệu nằm ở alpha.
import bpy, sys, os, time, importlib, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from kit import B, nrm, MAT
OUT = os.path.join(H, '../../src/ic3/world/models/architecture'); SPP = int(os.environ.get('SPP', 16))
SETS = {'school': ('school', 'SCHOOL'), 'campus': ('campus', 'CAMPUS'), 'town': ('town', 'TOWN'), 'farm': ('farm', 'FARM'), 'mini': ('mini', 'MINI'), 'park': ('park', 'PARK'), 'furn': ('furn', 'FURN'), 'homes': ('homes', 'HOMES'), 'show': ('show', 'SHOW'), 'art': ('art', 'ART'), 'play5': ('play5', 'PLAY5')}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = 1.6; sc.render.bake.target = 'VERTEX_COLORS'
mat = bpy.data.materials.new('kt'); mat.use_nodes = True; B3 = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
def make(name, P, F, N, C, M, bake=True):
    me = bpy.data.meshes.new(name); me.from_pydata(B3(P).tolist(), [], F.tolist()); me.shade_smooth(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat)
    if bake:   # đo bóng khe trên bản sao thu nhẹ về giữa từng mặt và nhấc khỏi mặt 5 cm, để đỉnh nằm sát mép không bị tối oan
        ce = P[F].mean(1); S = np.zeros_like(P); K = np.zeros(len(P)); [np.add.at(S, F[:, i], ce) for i in range(3)]; [np.add.at(K, F[:, i], 1) for i in range(3)]; d = S / np.maximum(K, 1)[:, None] - P; L = np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
        t = bpy.data.meshes.new('t'); t.from_pydata(B3(P + d / L * np.minimum(L * .3, .3) + N * .05).tolist(), [], F.tolist()); t.shade_smooth(); q = bpy.data.objects.new('t', t); sc.collection.objects.link(q); t.materials.append(mat); t.normals_split_custom_set_from_vertices(B3(nrm(N)).tolist())
        ao = t.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); t.color_attributes.active_color = ao
        for x in bpy.context.selected_objects: x.select_set(False)
        for x in objs: x.hide_render = True
        q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.bake(type='AO'); v = np.empty(len(t.vertices) * 4, np.float32); ao.data.foreach_get('color', v); A = np.clip(v.reshape(-1, 4)[:, :1] * 1.3, 0, 1); bpy.data.objects.remove(q)
        q = np.where(np.isin(M, [MAT['glow'], MAT['screen']])[:, None], 1, .48 + .52 * A); C = C * q ** np.array([1.12, 1., .84])
    if len(me.vertices) != len(P): raise SystemExit(name + ': số đỉnh đổi')
    a = me.color_attributes.new('COLOR_0', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.clip(C, 0, 1), M / 32 + .004].astype(np.float32).ravel()); me.color_attributes.active_color = a; me.color_attributes.render_color_index = 0; me.normals_split_custom_set_from_vertices(B3(nrm(N)).tolist()); return o
what = sys.argv[1]; pick = sys.argv[2].split(',') if len(sys.argv) > 2 else None; f, d = SETS[what]; T = getattr(importlib.import_module(f), d); objs, t0, tot = [], time.time(), 0
for k, fn in T.items():
    if pick and k not in pick: continue
    n = []
    for lod in range(3): b = B(lod); fn(b); m = b.mesh(); n.append(len(m[1])); objs.append(make(f'{k}_{lod}', *m, bake=lod < 2 or SPP > 8)); lo, hi = m[0].min(0).round(1), m[0].max(0).round(1)
    print(k, n, lo, hi, round(time.time() - t0), 's', flush=True)
for x in bpy.data.objects: x.select_set(x in objs)
bpy.context.view_layer.objects.active = objs[0]; os.makedirs(OUT, exist_ok=True); p = f'{OUT}/{what}.glb'
bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='NONE', export_texcoords=False, export_materials='NONE')
print('XONG', p, os.path.getsize(p) // 1024, 'KB')
