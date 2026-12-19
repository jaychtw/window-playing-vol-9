"""blender -b -t 4 -P source/blender_import.py"""
import bpy as b,os,base64,json,numpy as np
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.read_factory_settings(use_empty=True)
data=json.load(open('joints.json'))
def decode(s,t):return np.frombuffer(base64.b64decode(s),dtype=t)
scene=b.context.scene
collection=b.data.collections.new('CALDERA   •   IX')
scene.collection.children.link(collection)
mat=b.data.materials.new('Basalt  /  hot seams')
mat.use_nodes=True
nodes=mat.node_tree.nodes
p=nodes.get('Principled BSDF')
c=nodes.new('ShaderNodeVertexColor');c.layer_name='Obsidian';c.location=(-580,200)
a=nodes.new('ShaderNodeAttribute');a.attribute_name='Heat';a.location=(-600,-180)
m=nodes.new('ShaderNodeMath');m.operation='MULTIPLY';m.inputs[1].default_value=3;m.location=(-335,-170)
for out,inp in [(c.outputs[0],p.inputs['Base Color']),(c.outputs[0],p.inputs['Emission Color']),(a.outputs['Fac'],m.inputs[0]),(m.outputs[0],p.inputs['Emission Strength'])]:mat.node_tree.links.new(out,inp)
p.inputs['Roughness'].default_value=.41
parts={}
def cv(a):return Vector((a[0],-a[2],a[1]))
for name,j in data.items():
 verts=decode(j['p'],'<i2').reshape(-1,3).astype(float)/4096.
 faces=decode(j['i'],'<u2').reshape(-1,3)
 colors=decode(j['c'],'u1').reshape(-1,4).astype('f')/255.
 geo=b.data.meshes.new(name)
 geo.from_pydata([tuple(cv(v)) for v in verts],[],faces.tolist())
 geo.update();geo.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
 heat=geo.attributes.new('Heat','FLOAT','POINT')
 heat.data.foreach_set('value',colors[:,3].copy())
 col=geo.color_attributes.new(name='Obsidian',type='FLOAT_COLOR',domain='POINT')
 colors[:,3]=1
 col.data.foreach_set('color_srgb',colors.flatten())
 ob=b.data.objects.new(name,geo);parts[name]=ob;collection.objects.link(ob);geo.materials.append(mat)
 ob.location=cv(j['pivot'])
 if j['parent']:
  ob.parent=parts[j['parent']];ob.location-=cv(data[j['parent']]['pivot'])
parts['Skull'].rotation_euler.z=.22
world=b.data.worlds.new('Twilight')
world.color=(.03,.044,.073);scene.world=world
def aim(o):
 o.rotation_euler=(Vector((0,0,3.45))-o.location).to_track_quat('-Z','Y').to_euler()
for p,c,e,size in [((-6,-6,10),(.68,.83,1),1480,5),((2,5,8),(1,.23,.06),2650,4),((7,-4,5),(.86,.91,1),490,5)]:
 b.ops.object.light_add(type='AREA',location=p)
 l=b.context.object;l.data.energy=e;l.data.color=c;l.data.shape='DISK';l.data.size=size;aim(l);l.hide_set(True)
b.ops.object.camera_add(location=(9,-12,5.5));cam=b.context.object;aim(cam);scene.camera=cam;cam.data.lens=48;cam.hide_set(True)
scene.render.resolution_x=1400;scene.render.resolution_y=1080
b.ops.object.select_all(action='DESELECT')
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  v=area.spaces.active;v.shading.color_type='VERTEX';v.shading.show_cavity=True;v.shading.cavity_type='BOTH';v.overlay.show_overlays=False
  v.region_3d.view_rotation=cam.rotation_euler.to_quaternion();v.region_3d.view_location=(0,0,3.55);v.region_3d.view_distance=11.5
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('../Caldera.blend'),compress=True)
