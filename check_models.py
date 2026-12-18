import bpy,sys,os
from mathutils import Vector
for name in sys.argv[sys.argv.index('--')+1:]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 result=bpy.ops.import_scene.gltf(filepath=name)
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 print('GLB CHECK',name,result,len(meshes),sum(len(o.data.polygons) for o in meshes),len(bpy.data.images),len(bpy.data.materials))
 pts=[o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
 print('BBOX',[(min(c[i] for c in pts), max(c[i] for c in pts))for i in range(3)])
 for img in bpy.data.images:assert img.size[0]>0
