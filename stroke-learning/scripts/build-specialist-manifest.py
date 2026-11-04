#!/usr/bin/env python3
"""Build/verify a structure manifest directly from the pinned HRA GLB, without Blender GUI."""
import argparse, hashlib, json, re, struct
from pathlib import Path

BASE = Path(__file__).resolve().parents[1] / "public/models/specialist-v2"
MODEL = BASE / "allen-human-brain-v1.4.glb"
OUT = BASE / "manifest.json"

def group(name):
    s = name.lower()
    tests = [
        ("ventricles", r"ventricle|aqueduct|central_canal"),
        ("cerebellum", r"cerebell|vermis|floccul|dentate"),
        ("brainstem", r"pons|pontine|medulla|midbrain|collicul|tegmentum|inferior_olive|pretectal"),
        ("whiteMatter", r"white_matter|capsule|callosum|commissure|fornix|tract|radiation|peduncle|fascicul|optic_chiasm"),
        ("deepNuclei", r"caudate|putamen|pallid|thalam|hypothal|amygdal|claustrum|nucleus|nuclei|nuclear|substantia|accumbens|septal|basal_forebrain|pineal|zona_incerta|_of_hth"),
        ("cortex", r"cortex|cortical|gyrus|gyri|insula|insular|hippocamp|frontal|parietal|temporal|occipital|cuneus|precuneus|lobule|olfactory|cingulate|operculum|planum|limen|pretectal|piriform")
    ]
    return next((k for k,p in tests if re.search(p,s)), "other")

def build():
    blob = MODEL.read_bytes()
    if len(blob) < 20 or blob[:4] != b"glTF" or struct.unpack_from("<I",blob,8)[0] != len(blob):
        raise ValueError("Invalid GLB header")
    n, typ = struct.unpack_from("<I4s", blob, 12)
    if typ != b"JSON":
        raise ValueError("GLB lacks JSON chunk")
    model = json.loads(blob[20:20+n])
    meshes, acc = model["meshes"], model["accessors"]
    parts = []
    for node in model["nodes"]:
        if "mesh" not in node:
            continue
        name = node["name"]
        extra = node.get("extras") or {}
        label = str(extra.get("label") or "").strip()
        if not label or label == "-":
            label = re.sub("_+", " ", re.sub(r"^Allen_", "", re.sub(r"_[LR]$", "", name)))
        triangles = 0
        for p in meshes[node["mesh"]]["primitives"]:
            attrs = p.get("attributes", {})
            triangles += (acc[p["indices"]]["count"] if "indices" in p else acc[attrs["POSITION"]]["count"]) // 3
        parts.append({"id":name,"label":label,"side":"left" if name.endswith("_L") else "right" if name.endswith("_R") else "midline","group":group(name),"ontologyId":str(extra.get("ontologyid") or "").replace("-", ""),"triangles":triangles})
    if len(parts) < 100 or len({p["id"] for p in parts}) != len(parts):
        raise ValueError("Insufficient or duplicate meshes")
    return {
        "schemaVersion":1,"asset":"allen-human-brain-v1.4.glb",
        "sha256":hashlib.sha256(blob).hexdigest(),"bytes":len(blob),
        "totalTriangles":sum(p["triangles"] for p in parts),"structureCount":len(parts),
        "ontologyMappedCount":sum(bool(p["ontologyId"]) for p in parts),
        "clinicalReview":"required","arterialRegistration":"not_available",
        "source":{
            "title":"Allen Human Reference Atlas - 3D, 2020 / HRA Brain Male v1.4",
            "authors":"Ding et al.; Allen Institute for Brain Science / Human Reference Atlas",
            "uri":"https://cdn.humanatlas.io/digital-objects/ref-organ/brain-male/v1.4/assets/3d-allen-m-brain.glb",
            "reference":"https://humanatlas.io/3d-reference-library",
            "license":"CC BY 4.0","licenseUri":"https://creativecommons.org/licenses/by/4.0/",
            "notice":"Template-derived atlas; not patient-specific imaging or angiographic vessel reconstruction."
        },
        "structures":parts
    }

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    data=json.dumps(build(),ensure_ascii=False,indent=2)+"\n"
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != data:
            raise SystemExit("FAIL: model and manifest differ")
        print("PASS atlas manifest integrity and geometry")
    else:
        OUT.write_text(data,encoding="utf-8")
        print("WROTE",OUT)
