# Ảnh nháp bằng Cycles để soi khối: python3 preview.py out.png tên1,tên2 góc
import sys,bpy,math,numpy as np; from sculpt import *; import parts,antigravity,eyes
def mk(f,lo,hi,h): s=Sculpt(lo,hi,h); f(s); return s.mesh()
def look(out,names,yaw=.5,size=640,c=(0,1.4,0),r=1.5,extra=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; COL=[(.9,.62,.42),(.85,.86,.9),(.55,.6,.75),(.07,.1,.22),(.03,.05,.12),(.9,.9,.92),(.95,.95,.95),(.1,.35,.8),(.05,.03,.025),(.75,.03,.04),(.95,.95,.95),(.02,.02,.03),(.8,.55,.1)]
    COL+=[(1,1,1),(.12,.05,.03),(.55,.25,.1),(.01,.008,.008),(.03,.015,.012),(.9,.62,.42),(1,1,1),(.06,.03,.02)]
    for n in names:
        f,lo,hi,h,j,_=(extra or {}).get(n) or parts.P[n]; P,F,N,z,ao=f(0) if n=='eyes' else mk(f,lo,hi,h*1.3)
        if j=='head': P=P*1.1+[0,1.82+.462,0]
        if j=='footR': P=P+[.18,0,.03]
        for sg in ((1,-1) if j in('armR','legR','footR') else (1,)):
            Q=P*[sg,1,1]; me=bpy.data.meshes.new(n); me.from_pydata(np.stack([Q[:,0],-Q[:,2],Q[:,1]],1).tolist(),[],(F if sg>0 else F[:,::-1]).tolist()); a=me.color_attributes.new('C','FLOAT_COLOR','POINT'); k=np.ones((len(P),4),np.float32); k[:,:3]=np.array(COL)[z]*ao[:,None]; a.data.foreach_set('color',k.ravel()); me.shade_smooth(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; v=nt.nodes.new('ShaderNodeVertexColor'); v.layer_name='C'; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.6; nt.links.new(v.outputs[0],b.inputs[0]); me.materials.append(m)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    l=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); l.data.energy=3; l.data.angle=.2; l.rotation_euler=(.8,.1,.6); sc.collection.objects.link(l)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); cam.data.type='ORTHO'; cam.data.ortho_scale=r*2; cam.location=(c[0]+6*math.sin(yaw),-c[2]-6*math.cos(yaw),c[1]+.9); d=__import__('mathutils').Vector((c[0],-c[2],c[1]))-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(cam); sc.camera=cam
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Standard'; sc.render.resolution_x=sc.render.resolution_y=size; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
if __name__=='__main__': look(sys.argv[1],sys.argv[2].split(','),float(sys.argv[3]) if len(sys.argv)>3 else .5,c=eval(sys.argv[4]) if len(sys.argv)>4 else (0,1.4,0),r=float(sys.argv[5]) if len(sys.argv)>5 else 1.5)
