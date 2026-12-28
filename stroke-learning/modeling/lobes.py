"""แยกสมองใหญ่หนึ่งซีกเป็นกลีบ แต่ละกลีบเป็นชิ้นตัน เห็นเนื้อเทาและเนื้อขาวที่หน้าตัด

1. แบ่งผิวตามร่องจริง: central, Sylvian, parieto-occipital
2. ขยายเส้นแบ่งเข้าเนื้อด้านในให้เป็นผิวเรียบ
3. เว้นโพรงตรงกลางไว้ให้โครงสร้างส่วนลึก ถอดกลีบแล้วจึงเห็นของข้างใน
"""
import sys
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from cortex import SULCI, build
from field import *
from parts import AMYG, HIPP

LOBES = ("frontal", "parietal", "temporal", "occipital")


def curve(name, extra=()):
    return spline(np.array(list(SULCI[name][0]) + list(extra), float), 2)


def at(line, key, value, col):
    o = np.argsort(line[:, key]); return np.interp(value, line[o, key], line[o, col])


def label(p):
    """0 หน้า 1 ข้าง 2 ขมับ 3 ท้ายทอย ใช้กับจุดบนผิว"""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    central, sylvian = curve("central", [(61, -5, 8)]), curve("sylvian")
    front = y > at(central, 2, z, 1)
    # ด้านใน: ร่อง central ข้ามขอบบนมาเล็กน้อย แล้วลงตามขอบ cingulate
    front = np.where(x < 9, y > np.where(z > 48, -34, -30 + .25 * (48 - z)), front)
    # หลังเส้น parieto-occipital ถึง preoccipital notch
    back = np.where(x < 14, y < np.interp(z, [-10, 6, 12, 24, 36, 44], [-56, -56, -57, -67, -76, -80]), y < np.interp(z, [-14, 10, 44], [-68, -74, -82]))
    under = np.where(x > 30, z < at(sylvian, 1, y, 2), z < -6 + .12 * np.maximum(-y - 20, 0))
    orbital = (z > -23) & (((x < 24) & (y > 6)) | ((x < 30) & (y > 14)))          # ใต้กลีบหน้า ไม่ใช่ขั้วขมับ
    temporal = under & ~orbital & ~((x < 14) & (z > -8)) & ~((z > -24) & (y > 24))
    out = np.where(front, 0, 1); out = np.where(temporal, 2, out)
    return np.where(back, 3, out)


def cut(side, seed, out, h=.6):
    v, f, _, (hv, hf, u, depth), d, lo = build(seed, h, field=True)
    # น้ำหนักของแต่ละกลีบบนผิว เกลี่ยแล้วกระจายเข้าเนื้อใน
    lab = label(hv); a = adjacency(len(hv), hf)
    w = np.stack([(lab == k).astype(float) for k in range(4)], 1)
    for _ in range(6): w = a @ w
    c = 2.4; shape = np.array(d.shape); axes = [np.arange(0, n * h + c, c) for n in shape]
    cp = np.stack(np.meshgrid(*axes, indexing="ij"), -1) + np.array(lo)
    dist, i = cKDTree(hv).query(cp.reshape(-1, 3), k=12, workers=-1)
    k = 1 / (dist ** 2 + 2); k /= k.sum(1, keepdims=True)
    g = (w[i] * k[..., None]).sum(1).reshape(cp.shape[:3] + (4,))
    fixed = (dist[:, 0] < 2.6).reshape(cp.shape[:3]); keep = g.copy()
    for _ in range(160):                                                # คลายแบบ harmonic ให้ผิวตัดเรียบ
        for q in range(4): g[..., q] = gaussian_filter(g[..., q], 1)
        g[fixed] = keep[fixed]
    solid = np.pad(d < 0, 1); ribbon = distance_transform_edt(solid)[1:-1, 1:-1, 1:-1] * h
    ribbon = gaussian_filter(ribbon.astype(np.float32), .8)
    # โพรงของโครงสร้างส่วนลึก
    p = grid(lo, (np.array(lo) + (shape - 1) * h + h * .4), h)[:shape[0], :shape[1], :shape[2]]
    near = (p[..., 0] < 46) & (p[..., 1] > -50) & (p[..., 1] < 36) & (p[..., 2] > -32) & (p[..., 2] < 32)
    q = p[near]; hole = np.full(d.shape, 20, np.float32)
    body = ellipsoid(q, (18, -2, 7), (16.5, 33, 19))
    for fn in (HIPP, AMYG): body = smin(body, fn(q), 10)
    hole[near] = np.maximum(body - 1.2, d[near] + 2.6)                  # เหลือผนังไว้ ไม่ให้ทะลุออกผิวนอก
    for n, name in enumerate(LOBES):
        rest = np.max(np.delete(g, n, -1), -1) - g[..., n]
        slope = np.sqrt(sum(s ** 2 for s in np.gradient(rest, c))) + .004
        wall = gaussian_filter(np.clip(rest / slope, -12, 12), 1)
        fine = [np.minimum(np.arange(s) * h / c, m - 1.001) for s, m in zip(shape, wall.shape)]
        j = [np.floor(t).astype(int) for t in fine]; e = [(t - b).astype(np.float32) for t, b in zip(fine, j)]
        full = np.zeros(d.shape, np.float32)
        for o in np.ndindex(2, 2, 2):
            part = wall[np.ix_(*[b + t for b, t in zip(j, o)])].astype(np.float32)
            for ax in range(3): part = part * (e[ax] if o[ax] else 1 - e[ax]).reshape([-1 if t == ax else 1 for t in range(3)])
            full += part
        s = np.maximum(np.maximum(d, full + .12), -hole)
        pv, pf = largest(*surface_nets(np.pad(s, 1, constant_values=5), np.array(lo) - h, h))
        pv = smooth(pv, pf, 5)
        ix = tuple(np.clip(((pv - lo) / h).round().astype(int), 0, shape - 1).T)
        # โพรงลึกแค่ไหนจากผิวสมองเดิม (ร่องจริงเป็น 0) และเงาในร่อง
        t = np.linalg.norm(pv - hv[cKDTree(hv).query(pv)[1]], axis=1)
        # เนื้อขาวบุ๋มกว่าเนื้อเทาเล็กน้อย ขอบจึงคมหลังลดจำนวนหน้า
        r = ribbon[ix]; pv = pv - normals(pv, pf) * (.45 * np.clip((r - 2.5) / .9, 0, 1))[:, None]
        np.savez(f"{out}/{name}_{side}.npz", v=pv.astype(np.float32), f=pf.astype(np.int32), depth=t.astype(np.float32), ribbon=ribbon[ix].astype(np.float32))
        print(side, name, len(pf), pv.min(0).round(), pv.max(0).round(), flush=True)


if __name__ == "__main__":
    side, out = sys.argv[1:3]
    cut(side, {"left": 23, "right": 3}[side], out)
