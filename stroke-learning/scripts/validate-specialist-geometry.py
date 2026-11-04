#!/usr/bin/env python3
"""Read-only GLB geometry QA: validate binary bounds, index references and finite positions."""
from __future__ import annotations
from array import array
from collections import Counter
import hashlib, json, math, struct, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILE = ROOT / "public/models/specialist-v2/allen-human-brain-v1.4.glb"
MANIFEST = ROOT / "public/models/specialist-v2/manifest.json"

def check():
    b = FILE.read_bytes()
    declared = struct.unpack_from("<I", b, 8)[0]
    assert b[:4] == b"glTF" and declared == len(b)
    json_len, json_type = struct.unpack_from("<I4s", b, 12)
    assert json_type == b"JSON"
    gltf = json.loads(b[20:20+json_len])
    bin_header = 20 + json_len
    binary_len, binary_type = struct.unpack_from("<I4s", b, bin_header)
    assert binary_type == b"BIN\\0".replace(b"\\0", b"\x00")
    binary_start = bin_header + 8
    assert binary_start + binary_len <= len(b)
    buffers = gltf["bufferViews"]
    accessors = gltf["accessors"]
    mesh_by_node = [(n["name"], gltf["meshes"][n["mesh"]]) for n in gltf["nodes"] if "mesh" in n]
    assert len(mesh_by_node) == 283 and len({name for name,_ in mesh_by_node}) == 283
    index_types=Counter()
    bad_indices=0
    degenerate_index_tris=0
    absent_normals=0
    vertices=0
    triangles=0
    def pointer(accessor_id, element_size):
        a=accessors[accessor_id]
        v=buffers[a["bufferView"]]
        offset=binary_start+v.get("byteOffset",0)+a.get("byteOffset",0)
        stride=v.get("byteStride",element_size)
        assert stride>=element_size
        assert offset+stride*(a["count"]-1)+element_size<=binary_start+v.get("byteOffset",0)+v["byteLength"]
        return a,offset,stride

    for name,mesh in mesh_by_node:
        for prim in mesh["primitives"]:
            attributes=prim["attributes"]
            assert "POSITION" in attributes and prim.get("mode",4)==4
            a,start,stride=pointer(attributes["POSITION"],12)
            assert a["componentType"]==5126 and a["type"]=="VEC3" and a["count"]>0
            vertices += a["count"]
            for k in range(a["count"]):
                pos=struct.unpack_from("<fff",b,start+stride*k)
                assert all(math.isfinite(v) for v in pos),f"Nonfinite vertex: {name}"
            if "NORMAL" not in attributes:
                absent_normals+=1
            else:
                normals,ns,st=pointer(attributes["NORMAL"],12)
                assert normals["count"]==a["count"] and normals["componentType"]==5126
            assert "indices" in prim
            idx,ix,step=pointer(prim["indices"],2 if accessors[prim["indices"]]["componentType"]==5123 else 4)
            assert idx["componentType"] in (5123,5125) and idx["count"]%3==0
            fmt="<H" if idx["componentType"]==5123 else "<I"
            index_types[idx["componentType"]]+=1
            indexed=[struct.unpack_from(fmt,b,ix+step*k)[0] for k in range(idx["count"])]
            bad_indices+=sum(i>=a["count"] for i in indexed)
            degenerate_index_tris+=sum(len({indexed[j],indexed[j+1],indexed[j+2]})<3 for j in range(0,len(indexed),3))
            triangles+=idx["count"]//3
    m=json.loads(MANIFEST.read_text(encoding="utf-8"))
    assert hashlib.sha256(b).hexdigest()==m["sha256"] and triangles==m["totalTriangles"] and bad_indices==0
    return dict(meshes=len(mesh_by_node),vertices=vertices,triangles=triangles,
                primitivesWithMissingNormals=absent_normals,
                indexTypes=dict(index_types),invalidIndexRefs=bad_indices,
                repeatedIndexTriangles=degenerate_index_tris,
                sourceSha256=m["sha256"],clinicalReview="required")

if __name__=="__main__":
    summary=check()
    print(json.dumps(summary,indent=2))
    if summary["repeatedIndexTriangles"]:
        sys.exit("FAIL: duplicate indexed triangles in anatomical geometry")
    print("PASS binary GLB geometry validation")
