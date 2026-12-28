"""รวมทุกชิ้นเป็นไฟล์ GLB สองไฟล์: su-brain.glb (เนื้อสมอง) และ su-vessels.glb (หลอดเลือดและกระดูกคอ)

พิกัดที่ส่งออก หน่วยเซนติเมตร: X = ซ้ายของผู้ป่วย, Y = ขึ้นบน, Z = ด้านหน้า
"""
import json
import struct
import sys
import numpy as np
from scipy.spatial import cKDTree
from cortex import noise
from field import adjacency, normals
from territory import cortical

folder, out = sys.argv[1:3]


class Glb:
    def __init__(self):
        self.bin = bytearray(); self.views, self.acc, self.meshes, self.nodes = [], [], [], []

    def data(self, a, ctype, kind, target, norm=False, stride=None, box=False):
        while len(self.bin) % 4: self.bin.append(0)
        view = {"buffer": 0, "byteOffset": len(self.bin), "byteLength": a.nbytes, "target": target}
        if stride: view["byteStride"] = stride
        self.bin += a.tobytes(); self.views.append(view)
        rec = {"bufferView": len(self.views) - 1, "componentType": ctype, "count": len(a), "type": kind}
        n = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}[kind]
        if n == 1: rec["count"] = a.size
        if norm: rec["normalized"] = True
        if box: rec["min"], rec["max"] = a[:, :n].min(0).tolist(), a[:, :n].max(0).tolist()
        self.acc.append(rec); return len(self.acc) - 1

    def add(self, name, v, n, f, color=None, region=None, inner=None):
        v = v[:, [0, 2, 1]] / 10; n = n[:, [0, 2, 1]]                 # (ซ้าย, หน้า, บน) -> (ซ้าย, บน, หน้า)
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        if (fn * n[f[:, 0]]).sum() < 0: f = f[:, ::-1]
        lo, hi = v.min(0), v.max(0); mid, half = (lo + hi) / 2, max((hi - lo).max() / 2, 1e-6)
        q = np.zeros((len(v), 4), "<i2"); q[:, :3] = np.round((v - mid) / half * 32767)
        m = np.zeros((len(v), 4), "i1"); m[:, :3] = np.round(np.clip(n, -1, 1) * 127)
        at = {"POSITION": self.data(q, 5122, "VEC3", 34962, True, 8, True), "NORMAL": self.data(m, 5120, "VEC3", 34962, True, 4)}
        if color is not None:
            c = np.full((len(v), 4), 255, "u1"); c[:, :3] = np.round(np.clip(color, 0, 1) * 255); at["COLOR_0"] = self.data(c, 5121, "VEC4", 34962, True, 4)
        if region is not None: at["_REGION"] = self.data(region.astype("u1"), 5121, "VEC4", 34962, False, 4)
        if inner is not None:                                          # ความลึกจากผิวสมอง ใช้แยกเนื้อเทาและเนื้อขาวที่หน้าตัด
            c = np.zeros((len(v), 4), "u1"); c[:, 0] = np.clip(inner * 25, 0, 255); at["_INNER"] = self.data(c, 5121, "VEC4", 34962, False, 4)
        big = len(v) > 65535; idx = f.astype("<u4" if big else "<u2").ravel()
        self.meshes.append({"name": name, "primitives": [{"attributes": at, "indices": self.data(idx, 5125 if big else 5123, "SCALAR", 34963)}]})
        self.nodes.append({"name": name, "mesh": len(self.meshes) - 1, "translation": mid.tolist(), "scale": [half] * 3})

    def save(self, path):
        while len(self.bin) % 4: self.bin.append(0)
        doc = {"asset": {"version": "2.0", "generator": "stroke-learning/modeling", "copyright": "Stroke Unit, Sawanpracharak Hospital. Original teaching model."},
               "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"], "scene": 0, "scenes": [{"nodes": list(range(len(self.nodes)))}],
               "nodes": self.nodes, "meshes": self.meshes, "accessors": self.acc, "bufferViews": self.views, "buffers": [{"byteLength": len(self.bin)}]}
        j = json.dumps(doc, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4)
        with open(path, "wb") as h:
            h.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(self.bin)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(self.bin), 0x004E4942) + self.bin)
        print(path, round((28 + len(j) + len(self.bin)) / 1e6, 2), "MB", len(self.meshes), "meshes")


def load(name):
    """ผิวที่ลดหน้าแล้ว ใช้ normal และเงาในร่องจากผิวละเอียด"""
    hi, lo = np.load(f"{folder}/{name}.npz"), np.load(f"{folder}/low/{name}.npz")
    hn = normals(hi["v"].astype(float), hi["f"]); ln = normals(lo["v"].astype(float), lo["f"])
    d, i = cKDTree(hi["v"]).query(lo["v"], k=4)
    n = hn[i].mean(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    bad = (n * ln).sum(1) < .2; n[bad] = ln[bad]
    extra = (hi["ribbon"][i].mean(1),) if "ribbon" in hi else ()
    return (lo["v"].astype(float), n, lo["f"], hi["depth"][i].mean(1), *extra)


def shade(v, depth, deep, seed):
    """สีคูณ: สันสมองสว่าง ก้นร่องแดงคล้ำ มีจุดด่างเล็กน้อย"""
    t = np.clip((depth - .7) / deep, 0, 1)[:, None] ** .75
    c = np.array([1, 1, 1]) * (1 - t) + np.array([.50, .17, .19]) * t
    return c * (1 + .035 * noise(v, 14, seed) + .02 * noise(v, 4, seed + 1))[:, None]


def weights(ids, order, v, f):
    """น้ำหนักเขตเลี้ยง 4 ช่อง เกลี่ยขอบให้เรียบ"""
    a = adjacency(len(v), f); w = np.stack([(ids == k).astype(float) for k in order], 1)
    for _ in range(6): w = a @ w
    out = np.zeros((len(v), 4)); out[:, :len(order)] = np.round(w * 255); return out


brain = Glb()
for lobe, s, nm in ((k, *q) for q in ((1, "left"), (-1, "right")) for k in ("frontal", "parietal", "temporal", "occipital")):
    v, n, f, d, r = load(f"{lobe}_{nm}"); ter = cortical(v)
    # MCA แบ่งเป็นแขนงบน (12) และแขนงล่าง (13) ด้วยแนว Sylvian
    y, z = v[:, 1], v[:, 2]
    upper = np.where(y > -38, z > 3 + .30 * np.maximum(-y, 0) - .5 * np.maximum(y - 8, 0), z > 34 + .9 * np.maximum(-38 - y, 0))
    ids = np.where(ter == 2, np.where(upper, 12, 13), ter)
    reg = weights(ids, (1, 12, 13, 3), v, f)
    brain.add(f"cortex_{lobe}_{'L' if s > 0 else 'R'}", v * [s, 1, 1], n * [s, 1, 1], f, shade(v, d, 6.5, 5), reg, r)
v, n, f, d = load("cerebellum")
ax = np.abs(v[:, 0])
ids = np.where(v[:, 2] > -30 + noise(v, 25, 2) * 2, 4, np.where((v[:, 1] > -48) & (ax > 14), 5, 6))   # SCA, AICA, PICA
brain.add("cerebellum", v, n, f, shade(v, d, 2.2, 8), weights(ids, (4, 5, 6), v, f))
for nm in ("midbrain", "pons", "medulla", "corpus_callosum", "ventricles", "optic", "olfactory", "cranial_nerves"):
    v, n, f, _ = load(nm); brain.add(nm, v, n, f)
for nm in ("thalamus", "caudate", "putamen", "globus_pallidus", "internal_capsule", "hippocampus", "amygdala"):
    v, n, f, _ = load(nm)
    for s, L in ((1, "L"), (-1, "R")): brain.add(f"{nm}_{L}", v * [s, 1, 1], n * [s, 1, 1], f)
brain.save(f"{out}/su-brain.glb")

ves = Glb(); a = np.load(f"{folder}/arteries.npz")
for k in dict.fromkeys(x.split("|")[0] for x in a.files):
    ves.add(k, a[k + "|v"].astype(float), a[k + "|n"].astype(float), a[k + "|f"])
v, n, f, _ = load("spine"); ves.add("spine", v, n, f)
ves.save(f"{out}/su-vessels.glb")
