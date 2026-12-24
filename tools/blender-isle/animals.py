import bpy,numpy as np,math
bpy.ops.wm.read_factory_settings(use_empty=True); D=np.load('/tmp/h/isle/parts/animals.npz')
m=bpy.data.materials.new('fur'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.85
EY={'cow':(.235,-1.56,1.78,.062),'pig':(.17,-.93,1.04,.045),'sheep':(.125,-.955,1.23,.042),'chicken':(.118,-.385,1.0,.03),'rabbit':(.125,-.415,.645,.034),'duck':(.098,-.425,.545,.026)}
for n in sorted({k[:-2] for k in D.files if k.endswith('_v')}):
    me=bpy.data.meshes.new(n); me.from_pydata(D[n+'_v'].tolist(),[],D[n+'_f'].tolist()); ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); c=np.ones((len(me.vertices),4),np.float32); c[:,:3]=D[n+'_c']; ca.data.foreach_set('color',c.ravel()); me.materials.append(m)
    o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o); [q.select_set(False) for q in bpy.data.objects]; o.select_set(True); bpy.context.view_layer.objects.active=o
    a=o.modifiers.new('s','SMOOTH'); a.iterations=2; a.factor=.5; a=o.modifiers.new('d','DECIMATE'); a.ratio=min(1,int(D[n+'_n'])/len(me.polygons))
    for q in('s','d'): bpy.ops.object.modifier_apply(modifier=q)
    # tối nhẹ ở bụng, sáng ở lưng
    me=o.data; ca=me.color_attributes['Col']; N=len(me.vertices); c=np.empty(N*4,np.float32); ca.data.foreach_get('color',c); c=c.reshape(-1,4); nz=np.array([v.normal.z for v in me.vertices]); 
    if (nz*0+1).sum(): c[:,:3]*=(.80+.20*np.clip(nz*.9+.6,0,1))[:,None]; ca.data.foreach_set('color',c.ravel())
    ps=[o]
    if n in EY:
        x,y,z,r=EY[n]
        for s in(-1,1):
            for (dx,dy,dz),rr,col in(((0,0,0),r,(.012,.009,.009,1)),((-s*.0+ .30*r,-.72*r,.42*r),r*.34,(1,1,1,1))):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=12 if rr==r else 6,ring_count=8 if rr==r else 4,radius=rr,location=(s*x+dx,y+dy,z+dz)); e=bpy.context.object; e.scale=(.8,.7,1.12); e.data.materials.append(m); k=e.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); k.data.foreach_set('color',list(col)*len(e.data.vertices)); ps.append(e)
        [q.select_set(q in ps) for q in bpy.data.objects]; bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.shade_smooth(); o.data.color_attributes.active_color=o.data.color_attributes['Col']; print('KIT',n,len(o.data.polygons),[round(v,2) for v in o.dimensions])
nt=m.node_tree; vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Col'; nt.links.new(vc.outputs[0],nt.nodes['Principled BSDF'].inputs[0])
bpy.ops.wm.save_as_mainfile(filepath='/tmp/h/isle/animals.blend',compress=True)
bpy.ops.export_scene.gltf(filepath='/tmp/h/isle/out/animals.glb',export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_image_format='NONE',export_yup=True)
