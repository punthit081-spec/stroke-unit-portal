"""Extract only named cortical and cerebellar external surfaces from the licensed Brain Project atlas.
No remesh, no subdivision, no invented anatomy. Output is a separate source/model space.
Usage: blender -b --python extract_cortex.py -- source.glb output.glb
"""
import bpy,sys,hashlib
from pathlib import Path
src=Path(sys.argv[sys.argv.index("--")+1])
out=Path(sys.argv[sys.argv.index("--")+2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
include=('gyrus','gyri','sulcus','sulci','lobule','precuneus','cuneus','occipital pole','frontal pole','temporal pole','insula','insular','cerebell')
exclude=('artery','arterial','vein','sinus','fascicul','nerve','tract','branches','white matter','ventricle','tentorium')
meshes=[o for o in bpy.data.objects if o.type=='MESH']
selected=[o for o in meshes if any(t in o.name.lower() for t in include) and not any(t in o.name.lower() for t in exclude)]
print("SELECTED",len(selected),"of",len(meshes),"TRIANGLES",sum(len(p.vertices)-2 for o in selected for p in o.data.polygons))
if not (70<len(selected)<300):raise ValueError("unexpected cortical mesh count")
# Remove everything not in cortical visual subset without altering selected source vertex positions.
for obj in list(bpy.data.objects):
 if obj.type=='MESH' and obj not in selected:
  bpy.data.objects.remove(obj,do_unlink=True)
material=bpy.data.materials.new("Cortical tissue - natural study")
material.use_nodes=True
material.diffuse_color=(0.46,0.26,0.26,1)
b=material.node_tree.nodes.get("Principled BSDF")
b.inputs["Base Color"].default_value=(0.46,0.26,0.26,1)
b.inputs["Roughness"].default_value=0.77
for obj in selected:
 obj.data.materials.clear()
 obj.data.materials.append(material)
 for face in obj.data.polygons:face.use_smooth=True
bpy.ops.object.select_all(action='DESELECT')
for obj in selected:obj.select_set(True)
bpy.context.view_layer.objects.active=selected[0]
out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",
 use_selection=True,export_apply=False,export_yup=True,
 export_normals=True,export_materials="EXPORT")
print("EXPORTED",out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
