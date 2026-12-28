"""ปั้นสมองใหญ่หนึ่งซีก

1. ปั้นทรงรวมจากรูปรี: กลีบหน้า ข้าง ท้ายทอย ขมับ
2. วางร่องหลักตามตำแหน่งทางกายวิภาคที่เขียนพิกัดเอง
3. ให้สมการ Swift-Hohenberg สร้างรอยหยักส่วนที่เหลือบนผิว แต่ละซีกจึงไม่เหมือนกัน
4. เซาะร่องลงเนื้อจริงในปริมาตร แล้วแปลงเป็นผิว
"""
import sys
import numpy as np
from scipy import sparse
from scipy.ndimage import gaussian_filter
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from field import *

WAVE = 11.4  # ระยะร่องถึงร่อง (มม.)

# ร่องหลัก: จุดตามแนวร่อง, ความลึก, ความกว้างปากร่อง
SULCI = {
    "sylvian": ([(40, 18, -13), (52, 8, -4), (60, -8, 3), (64, -24, 11), (62, -38, 20), (57, -47, 28)], 17, 1.5),
    "central": ([(4, -36, 73), (18, -33, 71), (32, -26, 62), (40, -20, 53), (47, -15, 42), (55, -9, 28), (60, -6, 15)], 11, 1.0),
    "precentral": ([(20, -16, 69), (30, -9, 58), (42, -3, 45), (50, 4, 32), (56, 8, 17)], 8.5, .8),
    "postcentral": ([(16, -49, 69), (30, -43, 60), (43, -33, 50), (54, -26, 38), (62, -20, 25)], 8.5, .8),
    "superior_frontal": ([(24, -6, 60), (24, 14, 53), (23, 32, 42), (21, 48, 28), (18, 60, 14)], 8, .7),
    "inferior_frontal": ([(44, 8, 36), (45, 24, 27), (41, 38, 18), (34, 51, 8)], 8, .7),
    "intraparietal": ([(44, -38, 47), (36, -50, 49), (29, -62, 45), (25, -75, 34), (27, -85, 20)], 10, .9),
    "superior_temporal": ([(53, 10, -24), (60, -8, -14), (65, -26, -4), (62, -44, 6), (55, -58, 18), (48, -64, 30)], 10, .9),
    "inferior_temporal": ([(52, 4, -36), (59, -16, -28), (61, -36, -18), (56, -54, -8), (46, -72, -2)], 7.5, .7),
    "cingulate": ([(2, 26, -8), (2, 42, 2), (2, 45, 17), (2, 35, 32), (2, 16, 41), (2, -6, 45), (2, -26, 48), (3, -39, 58), (4, -45, 69)], 9, .8),
    "parieto_occipital": ([(3, -56, 12), (3, -67, 24), (4, -76, 36), (12, -79, 42)], 11, 1.0),
    "calcarine": ([(3, -52, 6), (3, -66, 8), (3, -82, 4), (6, -98, 2), (14, -103, 3)], 11, 1.0),
    "collateral": ([(30, -8, -36), (31, -30, -24), (29, -50, -14), (24, -70, -10), (20, -86, -9)], 8, .8),
    "occipitotemporal": ([(46, -10, -40), (47, -34, -28), (42, -56, -15), (36, -74, -10)], 7, .7),
    "olfactory": ([(11, 12, -20), (11, 32, -22), (12, 50, -16)], 6, .7),
    "orbital": ([(25, 14, -17), (25, 32, -18), (26, 46, -10)], 6, .7),
    "lunate": ([(36, -84, 24), (37, -90, 8), (32, -92, -6)], 6.5, .7),
}


def hull(p):
    d = ellipsoid(p, (28, -24, 21), (39, 66, 54))
    d = smin(d, ellipsoid(p, (25, 26, 20), (34, 45, 47)), 16)
    d = smin(d, ellipsoid(p, (23, -68, 15), (29, 37, 35)), 14)
    # ฐานกลีบหน้าแบน อยู่เหนือเบ้าตา
    d = smax(d, -(p[..., 2] + 20 + 0.16 * np.maximum(p[..., 1] - 25, 0)), 9)
    t = ellipsoid(p, (45, -16, -20), (21, 43, 20), tilt=14)
    t = smin(t, ellipsoid(p, (41, 8, -27), (16, 17, 14)), 9)
    d = smin(d, t, 3.5)
    # ที่ว่างของก้านสมอง สมองน้อย และส่วนใต้ corpus callosum
    d = smax(d, -ellipsoid(p, (0, -24, -26), (21, 27, 36)), 6)
    d = smax(d, -ellipsoid(p, (14, -66, -40), (52, 42, 29)), 6)
    d = smax(d, -ellipsoid(p, (0, -4, 4), (9, 39, 25)), 4)
    # แอ่งน้ำไขสันหลังที่ฐานสมอง เป็นทางของ Circle of Willis และ M1
    d = smax(d, -ellipsoid(p, (0, 5, -20), (21, 13, 12)), 3)
    d = smax(d, -tube(p, [(12, 2, -12, 4), (24, 4, -11, 3.4), (36, 5, -8, 3), (44, 8, -6, 2.4)], 1.5), 2)
    return smax(d, 1.7 - p[..., 0], 2.5)


def noise(p, scale, seed, octaves=2):
    """คลื่นไซน์หลายทิศซ้อนกัน เรียบและทำซ้ำได้"""
    rng = np.random.default_rng(seed); out = np.zeros(p.shape[:-1])
    for o in range(octaves):
        for _ in range(9):
            k = rng.normal(size=3); k *= 2 * np.pi / (scale / 2 ** o) / np.linalg.norm(k)
            out += np.sin(p @ k + rng.uniform(0, 7)) / 2 ** o
    return out / 3.2


def folding(v, f, seed):
    rng = np.random.default_rng(seed)
    n = len(v); q = 2 * np.pi / WAVE
    # ความกว้างรอยหยักต่างกันไปในแต่ละบริเวณ
    local = 1 + .16 * noise(v, 46, seed + 3)
    op = sparse.identity(n) + sparse.diags(local ** 2 / q ** 2) @ laplacian(v, f)
    dt = 0.6
    lu = splu((sparse.identity(n) + dt * (op @ op)).tocsc())
    pin = np.zeros(n); goal = np.zeros(n); extra = np.zeros(n)
    tree = cKDTree(v)
    dist_all = np.full(n, 99.0)
    for name, (pts, depth, _) in SULCI.items():
        pts = spline(np.array(pts, float), 5)
        wob = np.array([noise(pts, 26, seed * 7 + k) for k in range(3)]).T * 2.6
        if name in ("cingulate", "parieto_occipital", "calcarine"):
            wob[:, 0] = 0
        line = spline(pts + wob, 1.0)
        line = v[tree.query(line)[1]]
        line = spline(line[::4], 0.8)
        d = cKDTree(line).query(v)[0]
        k = np.exp(-(d / (WAVE * 0.42)) ** 4)
        better = d < dist_all
        goal = np.where(better, -np.cos(np.minimum(d, WAVE * .7) * q), goal)
        pin = np.maximum(pin, k); dist_all = np.minimum(dist_all, d)
        extra = np.maximum(extra, depth * np.exp(-(d / 5) ** 4))
    a = adjacency(n, f)
    for _ in range(4):
        goal, pin = a @ goal, a @ pin
    u = rng.normal(0, .3, n) + goal * pin
    r, g = 0.5, 0.06
    # แรงรบกวนคงที่ ทำให้แนวร่องคดและขาดเป็นช่วง ไม่ขนานเป็นลายนิ้วมือ
    stir = .15 * noise(v, 15, seed + 21, 1)
    for i in range(420):
        push = 1.4 * pin * (0.75 * goal - u)
        u = lu.solve(u + dt * (r * u + g * u * u - u ** 3 + push + stir * (1 - pin)))
    # ความชันของลายบนผิว ใช้คู่กับค่า u เพื่อหาระยะจากกลางร่อง
    e1, e2 = v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]
    c = np.cross(e1, e2); c2 = (c * c).sum(1, keepdims=True) + 1e-9
    fg = (np.cross(e2, c) * (u[f[:, 1]] - u[f[:, 0]])[:, None] + np.cross(c, e1) * (u[f[:, 2]] - u[f[:, 0]])[:, None]) / c2
    grad = np.stack([sum(np.bincount(f[:, k], fg[:, i], n) for k in range(3)) for i in range(3)], 1)
    grad = a @ (grad / np.bincount(f.ravel(), minlength=n)[:, None]) * (WAVE / 2 / np.pi) / local[:, None]
    minor = 6.2 + 1.8 * noise(v, 38, seed + 50)
    depth = np.maximum(minor, extra)
    # หลุมเดี่ยวที่ไม่ต่อเป็นร่อง ถมให้ตื้น
    low = u < -.12
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = e[low[e].all(1)]
    _, lab = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(e)), e.T), shape=(n, n)), directed=False)
    size = np.bincount(lab)[lab]
    keep = np.where(low & (size < 45), .12, 1.0)
    for _ in range(5):
        keep = np.minimum(a @ keep, keep + .15)
    depth = depth * keep
    # ผิวในโพรงใต้ corpus callosum และผิวที่ติดก้านสมองไม่มีรอยหยัก
    core = np.minimum(ellipsoid(v, (0, -4, 4), (12, 42, 28)), ellipsoid(v, (0, -24, -26), (23, 29, 38)))
    return u, grad, depth * np.clip(core / 4, 0, 1)


def build(seed, h=0.56, field=False):
    lo, hi = (-3, -112, -48), (74, 78, 82)
    g = grid(lo, hi, 1.5)
    hv, hf = largest(*surface_nets(hull(g), lo, 1.5))
    hv = smooth(hv, hf, 12)
    u, grad, depth = folding(hv, hf, seed)
    print("hull", len(hv), "u", np.percentile(u, [1, 10, 50, 90, 99]).round(2), flush=True)
    p = grid(lo, hi, h)
    d = hull(p).astype(np.float32)
    band = (d < 3) & (d > -20)
    q = p[band]
    dist, idx = cKDTree(hv).query(q, k=6, workers=-1)
    w = 1 / (dist ** 2 + .4); w /= w.sum(1, keepdims=True)
    uu = (u[idx] * w).sum(1); gg = np.linalg.norm((grad[idx] * w[..., None]).sum(1), axis=1); dep = (depth[idx] * w).sum(1)
    t = -d[band]
    phase = np.arctan2(gg, -uu) / np.pi        # 0 = ก้นร่อง, 1 = ยอดรอยหยัก
    x = phase * WAVE / 2
    flat = np.clip(dep / 4, 0, 1)
    lip = flat * 3.1 * (1 - phase) ** 2                          # ยอดโค้งมนก่อนลงร่อง
    wall = 0.75
    prof = lip + dep / (1 + np.exp((x - .62) / (wall * .32)))
    slope = 6.2 * (1 - phase) / (WAVE / 2) + dep / (4 * wall * .32) / np.cosh(np.clip((x - .62) / (wall * .64), -20, 20)) ** 2
    fold = (prof - t) / np.sqrt(1 + slope ** 2)
    out = d.copy()
    out[band] = np.maximum(d[band], fold)
    out = gaussian_filter(out, .5)
    if field: return None, None, None, (hv, hf, u, depth), out, lo
    v, f = largest(*surface_nets(out, lo, h))
    v = smooth(v, f, 6)
    i = np.clip(((v - lo) / h).round().astype(int), 0, np.array(d.shape) - 1)
    return v, f, np.maximum(-d[tuple(i.T)], 0), (hv, hf, u, depth)


if __name__ == "__main__":
    side, out = sys.argv[1], sys.argv[2]
    v, f, t, hull_mesh = build({"left": 23, "right": 3}[side])
    print(side, len(v), "verts", len(f), "faces", v.min(0).round(), v.max(0).round())
    np.savez(out, v=v.astype(np.float32), f=f.astype(np.int32), depth=t.astype(np.float32))
    np.savez(out.replace(".npz", "_hull.npz"), v=hull_mesh[0], f=hull_mesh[1], u=hull_mesh[2], depth=hull_mesh[3])
