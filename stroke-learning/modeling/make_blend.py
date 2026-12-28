"""ทำไฟล์ .blend ที่ถอดแยกชิ้นได้: blender -b -P make_blend.py -- โฟลเดอร์โมเดล ปลายทาง.blend

ทุกชิ้นเป็นวัตถุแยก จัดเป็น Collection กดรูปตาเพื่อซ่อนทั้งกลุ่ม
เลือกวัตถุ "CONTROL" แล้วเลื่อนค่า explode (0 ถึง 1) เพื่อแยกชิ้นออกจากกัน
"""
import json
import os
import sys
import bpy
import numpy as np

models, target = sys.argv[sys.argv.index("--") + 1:]
OFFSET = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/explode.json")))
GROUPS = [("1 Cerebrum L", lambda n: n.startswith("cortex") and n.endswith("_L")), ("2 Cerebrum R", lambda n: n.startswith("cortex")),
          ("3 Cerebellum", lambda n: n == "cerebellum"), ("4 Brainstem", lambda n: n in ("midbrain", "pons", "medulla")),
          ("5 Cranial nerves", lambda n: n in ("optic", "olfactory", "cranial_nerves")), ("6 Deep structures", lambda n: not vessel[n]),
          ("9 Cervical spine", lambda n: n == "spine"),
          ("8 Neck arteries", lambda n: n.startswith(("arch", "brachio", "subclav", "cca", "eca", "ica_bulb", "ica_cervical", "va_v1", "va_v2", "va_v3"))), ("7 Cerebral arteries", lambda n: True)]
COLOR = {"thalamus": (.26, .16, .68), "caudate": (.05, .28, .65), "putamen": (.03, .38, .26), "globus_pallidus": (.2, .5, .06), "internal_capsule": (.87, .39, .04), "hippocampus": (.69, .13, .33),
         "amygdala": (.58, .26, .15), "corpus_callosum": (.85, .76, .64), "ventricles": (.1, .4, .67), "midbrain": (.7, .4, .3), "pons": (.7, .4, .3), "medulla": (.7, .4, .3),
         "optic": (.88, .7, .26), "olfactory": (.88, .7, .26), "cranial_nerves": (.88, .7, .26), "spine": (.8, .72, .56)}
ARTERY = [(("aca",), (.03, .27, 1)), (("mca", "lsa"), (.87, .06, .04)), (("pca", "thalamo"), (.38, .15, 1)), (("va_", "basilar", "pontine"), (.01, .37, .1)), (("sca", "aica", "pica"), (.72, .08, .35)),
          (("acom", "pcom"), (.9, .9, .9)), (("ica", "cca", "oph", "acha"), (.62, .25, 0)), (("",), (.35, .38, .43))]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; vessel = {}
for file in ("su-brain.glb", "su-vessels.glb"):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(models, file))
    for o in set(bpy.data.objects) - before: vessel[o.name] = "vessels" in file


def read_inner(path):
    """ความลึกจากผิวสมอง (มม.) อ่านตรงจากไฟล์ เพราะตัวนำเข้าของ Blender ปัดค่านี้ทิ้ง"""
    raw = open(path, "rb").read(); size = int.from_bytes(raw[12:16], "little"); doc = json.loads(raw[20:20 + size]); start = 28 + size; out = {}
    for m in doc["meshes"]:
        at = m["primitives"][0]["attributes"]
        if "_INNER" in at:
            a = doc["accessors"][at["_INNER"]]; v = doc["bufferViews"][a["bufferView"]]
            out[m["name"]] = np.frombuffer(raw, "u1", a["count"] * 4, start + v["byteOffset"]).reshape(-1, 4)[:, 0] / 25
    return out


inner = read_inner(os.path.join(models, "su-brain.glb"))
control = bpy.data.objects.new("CONTROL", None); control.empty_display_size = 3; scene.collection.objects.link(control)
control["explode"] = 0.0; control.id_properties_ui("explode").update(min=0.0, max=1.0, description="0 = whole brain, 1 = separated")


def material(name, color=None, rough=.5):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough
    if color: b.inputs["Base Color"].default_value = (*color, 1); m.diffuse_color = (*color, 1)
    else:
        a = m.node_tree.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Tissue"; m.node_tree.links.new(a.outputs[0], b.inputs["Base Color"])
    if name == "ventricles": b.inputs["Alpha"].default_value = .35
    return m


boxes = {n: bpy.data.collections.new(n) for n, _ in sorted(GROUPS)}
for c in boxes.values(): scene.collection.children.link(c)
for name in list(vessel):
    o = bpy.data.objects[name]; me = o.data; base = name[:-2] if name.endswith(("_L", "_R")) else name
    for c in list(o.users_collection): c.objects.unlink(o)
    boxes[next(g for g, test in GROUPS if test(name))].objects.link(o)
    me.materials.clear()
    if name.startswith("cortex") or name == "cerebellum":
        n = len(me.vertices); src = me.color_attributes[0]; count = len(src.data); c = np.empty(count * 4, "f"); src.data.foreach_get("color", c); c = c.reshape(-1, 4)[:, :3]
        if src.domain == "CORNER":
            at = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", at); full = np.ones((n, 3)); full[at] = c; c = full
        c = c * np.array([.80, .50, .42])
        r = inner.get(name)
        if r is not None:
            g, w = np.clip((r - .9) / .6, 0, 1)[:, None], np.clip((r - 2.6) / .5, 0, 1)[:, None]
            c = c * (1 - g) + np.array([.42, .19, .17]) * g; c = c * (1 - w) + np.array([.88, .78, .66]) * w
        t = me.color_attributes.new("Tissue", "FLOAT_COLOR", "POINT"); t.data.foreach_set("color", np.hstack([c, np.ones((n, 1))]).astype("f").ravel()); me.color_attributes.active_color = t
        me.materials.append(material("Tissue"))
    elif vessel[name] and name != "spine":
        i = next(i for i, (keys, _) in enumerate(ARTERY) if name.startswith(keys)); me.materials.append(material(f"Artery {ARTERY[i][0][0] or 'other'}", ARTERY[i][1], .35))
    else: me.materials.append(material(base, COLOR.get(base, (.6, .6, .6))))
    if base in OFFSET:
        x, y, z = OFFSET[base]; move = (x if not name.endswith("_R") else -x, -z, y)        # แกนของ Blender: Z ขึ้นบน
        for axis in range(3):
            d = o.driver_add("location", axis).driver; d.type = "SCRIPTED"; v = d.variables.new(); v.name = "e"
            v.targets[0].id = control; v.targets[0].data_path = '["explode"]'; d.expression = f"{o.location[axis]:.6f} + e * {move[axis]:.4f}"
boxes["8 Neck arteries"].hide_viewport = boxes["8 Neck arteries"].hide_render = boxes["9 Cervical spine"].hide_viewport = boxes["9 Cervical spine"].hide_render = True

w = bpy.data.worlds.new("World"); scene.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.75, .72, .69, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
sun = bpy.data.lights.new("Key", "SUN"); sun.energy = 2.6; so = bpy.data.objects.new("Key", sun); so.rotation_euler = (.75, .2, 2.4); scene.collection.objects.link(so)
cam = bpy.data.cameras.new("Camera"); cam.lens = 60; co = bpy.data.objects.new("Camera", cam); co.location = (44, -38, 17); scene.collection.objects.link(co); scene.camera = co
aim = co.constraints.new("TRACK_TO"); aim.target = control; control.location = (0, 1.5, .5)
scene.view_settings.view_transform = "Standard"
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(target), compress=True)
print("saved", target, len(vessel), "objects")
if os.environ.get("SHOT"):
    scene.render.engine = "BLENDER_WORKBENCH"; scene.display.shading.light = "STUDIO"; scene.display.shading.color_type = "MATERIAL"; scene.render.resolution_x, scene.render.resolution_y = 800, 640
    scene.render.engine = "BLENDER_EEVEE"
    for e in (0.0, 1.0):
        control["explode"] = e; control.update_tag(); bpy.context.view_layer.update(); scene.frame_set(1)
        scene.render.filepath = f"{os.environ['SHOT']}{int(e)}.png"; bpy.ops.render.render(write_still=True)
