"""ลดจำนวนสามเหลี่ยมด้วย Blender: blender -b -P reduce.py -- เข้า.npz ออก.npz จำนวนหน้า"""
import sys
import bpy
import numpy as np

src, dst, count = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
d = np.load(src); v, f = d["v"], d["f"]
m = bpy.data.meshes.new("m")
m.vertices.add(len(v)); m.vertices.foreach_set("co", v.ravel())
m.loops.add(len(f) * 3); m.loops.foreach_set("vertex_index", f.ravel())
m.polygons.add(len(f)); m.polygons.foreach_set("loop_start", np.arange(0, len(f) * 3, 3, dtype=np.int32))
m.update(calc_edges=True)
o = bpy.data.objects.new("o", m); bpy.context.scene.collection.objects.link(o)
mod = o.modifiers.new("d", "DECIMATE"); mod.ratio = min(1, int(count) / len(f)); mod.use_collapse_triangulate = True
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
nv = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get("co", nv)
e.calc_loop_triangles()
nf = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get("vertices", nf)
np.savez(dst, v=nv.reshape(-1, 3), f=nf.reshape(-1, 3))
print("reduced", src, len(f), "->", len(nf) // 3)
