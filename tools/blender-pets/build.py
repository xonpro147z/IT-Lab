# python3 build.py [anh.png] → src/ic3/world/models/pets/plush.glb. Mỗi mảnh 2 mức chi tiết (<loài>_<mảnh>_0/_1), thêm một khối gộp <loài>_far cho ở xa.
import bpy, sys, os, math, glob, numpy as np
from mathutils import Vector
H = os.path.dirname(os.path.abspath(__file__)); PD = os.environ.get('PARTS', os.path.join(H, 'parts')); OUT = os.path.join(H, '../../src/ic3/world/models/pets/plush.glb')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mk(n, r):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = r; v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; m.node_tree.links.new(v.outputs[0], b.inputs[0]); return m
MT = {'plush': mk('plush', .85), 'eye': mk('eye', .12)}; hx = lambda c: np.array([(x/255)**2.2 for x in bytes.fromhex(c[1:])]); mix = lambda a, b, t: a+(b-a)*t
def obj(n, V, F, C, mat):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); k = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); k.data.foreach_set('color', np.c_[np.asarray(C, float), np.ones(len(V))].astype(np.float32).ravel()); me.materials.append(MT[mat]); me.shade_smooth(); me.color_attributes.active_color = k; o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
def sel(l):
    for o in bpy.data.objects: o.select_set(o in l)
    bpy.context.view_layer.objects.active = l[0]
def mod(o, t, **kw):
    sel([o]); m = o.modifiers.new(t, t); [setattr(m, a, b) for a, b in kw.items()]; bpy.ops.object.modifier_apply(modifier=m.name)
def copy(o, n): c = o.copy(); c.data = o.data.copy(); c.name = n; sc.collection.objects.link(c); return c
class Mesh:   # gom mắt, miệng
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def grid(s, P, C, wrap=False):
        a, b = P.shape[:2]; i = np.arange(a*b).reshape(a, b); j = np.roll(i, -1, 1) if wrap else i[:, 1:]; i = i if wrap else i[:, :-1]; s.F.append(np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4)+s.n); s.V.append(P.reshape(-1, 3)); s.C.append(np.broadcast_to(C, P.shape).reshape(-1, 3)); s.n += a*b
    def ball(s, c, r, col, k=(1, 1, 1), n=16, m=12):
        t, a = np.linspace(0, np.pi, m), np.linspace(0, 2*np.pi, n, endpoint=False); T, A = np.meshgrid(t, a, indexing='ij'); s.grid(np.array(c)+np.stack([np.sin(T)*np.cos(A)*k[0], np.sin(T)*np.sin(A)*k[1], np.cos(T)*k[2]], -1)*r, np.stack([col(q) for q in (np.cos(t)*.5+.5)])[:, None, :], True)
    def tube(s, p, r, col, n=7):
        p = np.array([tuple(q) for q in p]); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, [0, 1., 0]); u /= np.linalg.norm(u, axis=1, keepdims=True)+1e-9; w = np.cross(d, u); a = np.linspace(0, 2*np.pi, n, endpoint=False); r = r*np.sqrt(np.clip(1-np.linspace(-1, 1, len(p))**4, .05, 1)); s.grid(p[:, None]+(u[:, None]*np.cos(a)[None, :, None]+w[:, None]*np.sin(a)[None, :, None])*r[:, None, None], hx(col), True)
    def out(s, n, mat):
        o = obj(n, np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.C), mat); sel([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.data.shade_smooth(); return o
def hit(o, x, z): ok, p, nr, _ = o.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0))); assert ok, (o.name, x, z); return p, nr
import json; AT = {}; g3 = lambda x, y, z: [round(float(v), 3) for v in (x, z, -y)]
def attach(sp, D, jo, eye):   # điểm gắn phụ kiện, toạ độ như trong game (y lên, z ra trước); hd tính từ khớp đầu, còn lại từ gốc
    h, b = D['head_v'], D['body_v']; top = h[(abs(h[:, 0]) < .05) & (abs(h[:, 1]+.02) < .07), 2].max(); top = min(top, .44); lv = h[abs(h[:, 2]-top+.09) < .02]; hr = np.percentile(abs(lv[:, 0]), 97); cy = (lv[:, 1].max()+lv[:, 1].min())/2
    J0 = jo['head']; nz = J0.z-.03; r = b[(abs(b[:, 2]-nz) < .03)]; two = 'arm' in jo; r = r if len(r) else b[b[:, 2] > b[:, 2].max()-.05]; fr = r[r[:, 1] < J0.y+.13] if len(r[r[:, 1] < J0.y+.13]) > 9 else r; nr = max(.12, np.percentile(abs(fr[:, 0]), 96)); ny = J0.y+(.03 if two else -.01)
    m = b[abs(b[:, 0]) < .05]; bk = m[abs(m[:, 1]-.05) < .03, 2].max() if not two else m[abs(m[:, 2]-.36) < .03, 1].max(); al = np.concatenate([b]+[D[p+'_v']+np.array(jo[p])*1 for p in jo if p != 'body' and p != 'ear'])
    AT[sp] = dict(hd=g3(0, cy, top), hr=round(float(hr/.185), 3), eye=g3(eye[0], eye[1], eye[2]), er=round(eye[0]/.105, 3), neck=g3(0, ny, nz), nr=round(float(min(nr*1.08/.15, .95 if sp == 'turtle' else 1.22)), 3), back=g3(0, bk if two else .05, .36 if two else bk), two=int(two), h=round(float(al[:, 2].max()), 3), w=round(float(abs(al[:, 0]).max()), 3))
only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None; ALL, J, SHOW = [], {}, []
for f in sorted(glob.glob(PD+'/*.npz')):
    sp = os.path.basename(f)[:-4]
    if only and sp not in only: continue
    D = np.load(f, allow_pickle=True); jo = {r[0]: Vector(map(float, r[1:])) for r in D['joints']}; J[sp] = jo; full = {}
    for p in jo:
        o = obj('t', D[p+'_v'], D[p+'_f'], D[p+'_c'], 'plush'); mod(o, 'SMOOTH', iterations=2, factor=.5); me = o.data   # bóng khe: đo bằng Cycles trên dáng ghép thì chậm, dùng hướng mặt + độ sâu là đủ mềm
        k = me.color_attributes['Col']; c = np.empty(len(me.vertices)*4, np.float32); k.data.foreach_get('color', c); c = c.reshape(-1, 4); nz = np.array([v.normal.z for v in me.vertices]); c[:, :3] *= (.80+.20*np.clip(nz*.9+.65, 0, 1))[:, None]; k.data.foreach_set('color', c.ravel()); full[p] = o
    h = full['head']; x, z, r, iris = D['eye'].tolist(); r = float(r)*1.12; dk, ir = hx('#15101d'), hx(iris); A = Mesh()   # mắt mở: tròn, lồng mắt sáng dần xuống dưới, hai đốm sáng
    for s in (-1, 1):
        p, _ = hit(h, s*x, z); c = np.array(p)+[0, r*.16, 0]; A.ball(c, r, lambda t: mix(ir, dk, np.clip((t-.10)*2.1, 0, 1)), (.9, .55, 1.14), 18, 14); A.ball(c+[r*.28, -r*.47, r*.46], r*.34, lambda t: np.ones(3), (1, .5, 1.1), 9, 7); A.ball(c+[-r*.30, -r*.50, -r*.42], r*.17, lambda t: np.ones(3), (1, .5, 1), 7, 5)
    attach(sp, D, jo, (x, p.y, z)); eye = A.out(sp+'_eye_0', 'eye'); B = Mesh()   # mắt nhắm cười: hai cung
    for s in (-1, 1): B.tube([hit(h, s*x+u*r*.95, z-r*.1+(1-u*u)*r*.55)[0]+Vector((0, -.004, 0)) for u in np.linspace(-1, 1, 11)], .0095, '#2a1c22')
    shut = B.out(sp+'_shut_0', 'eye'); mz = D['mouth'].tolist(); M_ = Mesh()
    for s in (-1, 1) if mz else (): mz = float(mz[1] if isinstance(mz, (tuple, list)) else mz); M_.tube([hit(h, s*(.021+u*.021), mz-.012*(1-u*u)+.004)[0]+Vector((0, -.002, 0)) for u in np.linspace(-1, 1, 9)], .0052, '#4a2a30', 6)
    mouth = M_.out('m', 'plush') if mz else None; L0 = {}
    for p, o in full.items():
        T = int(D[p+'_n']); n = len(o.data.polygons)
        for lod, q in enumerate((T, max(60, T*.28))):
            c = copy(o, f'{sp}_{p}_{lod}'); mod(c, 'DECIMATE', ratio=min(1, q/n))
            if p == 'head' and lod == 0 and mouth: m2 = copy(mouth, 'm2'); sel([c, m2]); bpy.ops.object.join()
            c.data.shade_smooth(); ALL.append(c); L0[p, lod] = c
    e1 = copy(eye, sp+'_eye_1'); mod(e1, 'DECIMATE', ratio=.35); ALL += [eye, e1, shut]
    # khối gộp ở xa: dáng đứng yên, một lượt vẽ
    parts = []
    def add(o, p, sx=1):
        c = copy(o, 'f'); c.data.transform(__import__('mathutils').Matrix.Diagonal((sx, 1, 1, 1)));
        if sx < 0: c.data.flip_normals()
        c.data.transform(__import__('mathutils').Matrix.Translation((jo[p].x*sx if p in ('legf', 'legb', 'arm', 'ear') else jo[p].x, jo[p].y, jo[p].z))); parts.append(c)
    for p in jo:
        if p in ('legf', 'legb', 'arm'): [add(L0[p, 1], p, s) for s in (1, -1)]
        elif p == 'ear': [parts.append(q) for q in ()]
        else: add(L0[p, 1], p)
    if 'ear' in jo:
        for s in (1, -1): c = copy(L0['ear', 1], 'f'); Mx = __import__('mathutils').Matrix; c.data.transform(Mx.Diagonal((s, 1, 1, 1))); (s < 0 and c.data.flip_normals()); c.data.transform(Mx.Translation(jo['head']+Vector((jo['ear'].x*s, jo['ear'].y, jo['ear'].z)))); parts.append(c)
    c = copy(e1, 'f'); c.data.transform(__import__('mathutils').Matrix.Translation(jo['head'])); c.data.materials[0] = MT['plush']; parts.append(c)
    sel(parts); bpy.ops.object.join(); far = parts[0]; far.name = sp+'_far'; n = len(far.data.polygons); mod(far, 'DECIMATE', ratio=min(1, 1100/n)); far.data.shade_smooth(); ALL.append(far)
    for o in list(full.values())+([mouth] if mouth else []): bpy.data.objects.remove(o)
    print(sp, 'LOD0', sum(len(L0[p, 0].data.polygons)*(2 if p in ('ear', 'legf', 'legb', 'arm') else 1) for p in jo)+len(eye.data.polygons)*2, 'LOD1', sum(len(L0[p, 1].data.polygons)*(2 if p in ('ear', 'legf', 'legb', 'arm') else 1) for p in jo)+len(e1.data.polygons), 'xa', len(far.data.polygons), flush=True)
import acc; from kit import B as KB, MAT
for n, fn in acc.ACC.items():
    for lod in (0, 1): b = KB(lod); fn(b); P, F, N, C, M = b.mesh(); o = obj(f'acc_{n}_{lod}', np.c_[P[:, 0], -P[:, 2], P[:, 1]], F, C, 'plush'); o.data.normals_split_custom_set_from_vertices(np.c_[N[:, 0], -N[:, 2], N[:, 1]].tolist()); ALL.append(o)
    print(n, len(F), flush=True)
json.dump(dict(at=AT), open(os.path.join(os.path.dirname(OUT), 'plush.json'), 'w'), separators=(',', ':'))
# khớp quay ghi vào tên nút rỗng: <loài>_j_<mảnh>
E = []
for sp, jo in J.items():
    for p, v in jo.items(): e = bpy.data.objects.new(f'{sp}_j_{p}', None); e.location = v; sc.collection.objects.link(e); E.append(e)
if len(sys.argv) > 1:   # ảnh xem nhanh
    import bpy as _; I = 0; Mx = __import__('mathutils').Matrix; names = list(J); show = []
    for k, sp in enumerate(names):
        ox, oy = (k % 6)*1.05, -(k//6)*1.35
        for p, v in J[sp].items():
            for s in ((1, -1) if p in ('ear', 'legf', 'legb', 'arm') else (1,)):
                o = copy(bpy.data.objects[f'{sp}_{p}_0'], 'show'); base = J[sp]['head'] if p == 'ear' else Vector((0, 0, 0)); o.matrix_world = Mx.Translation((ox, oy, 0)) @ Mx.Rotation(math.radians(28), 4, 'Z') @ Mx.Translation(base+Vector((v.x*s, v.y, v.z))) @ Mx.Diagonal((s, 1, 1, 1)); show.append(o)
        o = copy(bpy.data.objects[sp+'_eye_0'], 'show'); o.matrix_world = Mx.Translation((ox, oy, 0)) @ Mx.Rotation(math.radians(28), 4, 'Z') @ Mx.Translation(J[sp]['head']); show.append(o)
        a, bj = AT[sp], J[sp]['head']; ids = list(acc.ACC); V3 = lambda v: Vector((v[0], -v[2], v[1]))
        for n in (ids[k % 12],)+((('bell', 'glasses', 'pack', 'scarf', 'cape'))[k % 5],):
            o = copy(bpy.data.objects[f'acc_{n}_0'], 'show'); kd = 'hd' if n in ('party', 'flower', 'cap', 'nonla', 'phones', 'crown') else 'eye' if n == 'glasses' else 'back' if n in ('pack', 'cape') else 'neck'
            L = V3(a[kd]); kk = a['hr'] if kd == 'hd' else a['er'] if kd == 'eye' else a['nr'] if kd == 'neck' else 1
            if kd == 'eye': L.x = 0; L.y -= .02
            if kd in ('hd', 'eye'): L += bj
            o.matrix_world = Mx.Translation((ox, oy, 0)) @ Mx.Rotation(math.radians(28), 4, 'Z') @ Mx.Translation(L) @ Mx.Scale(kk, 4); show.append(o)
    for o in ALL: o.hide_render = True
    nx = min(6, len(names)); ny = (len(names)-1)//6+1; bpy.ops.mesh.primitive_plane_add(size=30); g = bpy.context.object; w = bpy.data.materials.new('g'); w.use_nodes = True; w.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.45, .72, .45, 1); g.data.materials.append(w); sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .7
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; l.angle = .2; lo = bpy.data.objects.new('s', l); lo.rotation_euler = (.7, -.4, .3); sc.collection.objects.link(lo)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(nx*1.08, 2.2); co = bpy.data.objects.new('c', c); cx, cy = (nx-1)*1.05/2, -(ny-1)*1.35/2; co.location = (cx, cy-10, 4.6); co.rotation_euler = (Vector((cx, cy, .42))-co.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.render.resolution_x = 1500; sc.render.resolution_y = int(1500*max(.42, ny*.24)); sc.view_settings.view_transform = 'Standard'; sc.render.filepath = os.path.abspath(sys.argv[1]); bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(o) for o in show+[g, lo, co]]
sel(ALL+E); bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='NONE', export_texcoords=False); print('XONG', os.path.getsize(OUT)//1024, 'KB')
