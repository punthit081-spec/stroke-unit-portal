"""ปั้นสมองน้อย ก้านสมอง โครงสร้างส่วนลึก และโพรงสมอง ใช้พิกัดชุดเดียวกับ cortex.py"""
import sys
import numpy as np
from scipy.ndimage import gaussian_filter
from field import *

mir = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)


def skew(p, about, ky=0.0, kz=0.0):
    q = p.copy(); q[..., 0] = p[..., 0] - ky * (p[..., 1] - about[1]) - kz * (p[..., 2] - about[2]); return q


def cerebellum(p):
    m = mir(p)
    d = ellipsoid(m, (25, -64, -36), (28, 30, 21))
    d = smin(d, ellipsoid(m, (0, -64, -35), (13, 27, 20)), 9)
    d = smax(d, -ellipsoid(m, (0, -90, -54), (6, 22, 19)), 5)      # ร่องกลางด้านหลังล่าง
    d = smax(d, -ellipsoid(m, (0, -36, -36), (15, 13, 30)), 5)      # โพรงที่สี่และก้านสมอง
    d = smin(d, ellipsoid(m, (9, -52, -54), (6, 9, 8)), 5)          # tonsil
    y, z = -(m[..., 1] + 40), m[..., 2] + 37 + .0035 * m[..., 0] ** 2
    ang = np.arctan2(z, y) + .035 * np.sin(m[..., 0] / 11.0) + .02 * np.sin(p[..., 0] / 13 + 2)
    r = np.hypot(y, z)
    t = -d
    s = ang * 25.0                                                  # folia
    leaf = np.abs(np.sin(s * np.pi / 2 + .6 * np.sin(p[..., 0] / 15)))
    groove = 1.25 * (1 - leaf) ** 1.6 * np.clip(r / 26, .35, 1)
    for a, depth in ((1.02, 3.6), (.55, 2.6), (.05, 5), (-.5, 3), (-.95, 3)):   # ร่องใหญ่
        groove = smax(groove, depth * np.exp(-(np.abs(ang - a) * r / 1.0) ** 2), .5)
    groove = np.maximum(groove, 2.5 * np.exp(-((m[..., 0] - 10) / 1.3) ** 2) * (z > 0))
    return np.maximum(d, (groove - t) * .6)


def midbrain(p):
    m = mir(p)
    d = ellipsoid(p, (0, -27, -9), (13.5, 10, 13))
    d = smin(d, tube(m, [(12.5, -13, -3, 5.0), (9.5, -16, -9, 6.6), (7, -20, -20, 6.4)]), 3)
    d = smax(d, -tube(p, [(0, -9, 4, 5.5), (0, -11, -10, 4.8), (0, -13, -20, 2.5)]), 2.5)
    for c, r in (((5.2, -37, -5), 4.6), ((5.0, -38, -13), 4.1)):
        d = smin(d, np.linalg.norm(m - np.array(c, np.float32), axis=-1) - r, 1.4)
    return np.maximum(smax(d, p[..., 2] - 3, 2), -20.5 - p[..., 2])


def pons(p):
    m = mir(p)
    d = ellipsoid(p, (0, -25, -31), (17, 13, 13.5))
    d = smin(d, ellipsoid(m, (6.5, -20, -31), (9, 9.5, 12)), 4)
    d = smin(d, tube(m, [(9, -25, -31, 9), (18, -34, -33, 8.6), (25, -46, -35, 8)]), 6)
    d = smax(d, -tube(p, [(0, -9.6, -17, 1.9), (0, -8.2, -31, 2.1), (0, -10, -45, 1.9)]), 1.6)
    front = np.clip((p[..., 1] + 30) / 6, 0, 1)
    d = d + .32 * front * np.sin(p[..., 2] * 2.3 + .02 * p[..., 0] ** 2 + .7 * np.sin(p[..., 0] * .5))
    return smax(np.maximum(d, p[..., 2] + 18.6), -45.5 - p[..., 2], 1)


def medulla(p):
    m = mir(p)
    d = tube(p, [(0, -29, -38, 9.6), (0, -32, -52, 8.8), (0, -35, -62, 7.0), (0, -38, -74, 5.8), (0, -40, -88, 5.5)])
    d = smin(d, tube(m, [(3.4, -21, -41, 3.4), (3.3, -24, -56, 3.2), (2.4, -29, -68, 2.2)]), 1.2)
    d = smin(d, ellipsoid(m, (8.2, -28, -51.5), (2.9, 3.4, 6.8)), .9)
    d = smin(d, tube(m, [(3.5, -40.5, -54, 2.6), (2.4, -42, -66, 2.2), (2, -44, -80, 1.6)]), 1.2)
    d = smax(d, -tube(p, [(0, -17.6, -44, .9), (0, -20.5, -58, .9), (0, -27, -72, .7)]), 1)
    return np.maximum(np.maximum(d, p[..., 2] + 40.5), -86 - p[..., 2])


THAL = lambda m: smin(ellipsoid(skew(m, (11, -16, 8), -.22), (11, -16, 8), (8, 14.5, 8.8)), ellipsoid(m, (15.5, -27, 7.5), (7.4, 7, 7)), 4)
CAUD = lambda m: tube(m, [(11, 23, 1, 5), (12, 18, 6, 7.3), (13, 10, 13, 6.4), (14.5, 0, 18, 4.8), (17, -14, 20.5, 3.6), (23, -29, 17, 2.9), (30, -37, 6, 2.4), (33, -29, -6, 2.1), (31, -14, -14, 2.0)])
PUT = lambda m: smax(ellipsoid(skew(m, (26, 3, 3), -.2), (26, 3, 3), (6.0, 17.5, 11.5)), -(ellipsoid(skew(m, (18, 1, 3), -.2), (15.5, 1, 3), (6.6, 25, 17))), 1.5)
GP = lambda m: smax(ellipsoid(skew(m, (19.5, -2, 1), -.25), (19.6, -2, 1), (4.7, 10.5, 7.6)), -PUT(m) + .7, .5)


def capsule(m):
    med, lat = np.minimum(THAL(m), CAUD(m)), np.minimum(PUT(m), GP(m))
    d = np.abs(med - lat) * .5 - 1.7
    d = smax(d, np.maximum(med, lat) - 8.5, 1.5)
    d = np.maximum(d, np.maximum(.6 - med, .6 - lat))
    d = smax(d, ellipsoid(m, (18, -4, 8), (22, 27, 19)), 2)
    return np.maximum(d, 6 - m[..., 0])


def callosum(p):
    path = np.array([(0, 17, -5, 1.6), (0, 26, -1, 2.6), (0, 31.5, 7, 4.6), (0, 27, 16, 4.0), (0, 14, 22.5, 3.0), (0, -6, 25, 2.8),
                     (0, -22, 23, 3.0), (0, -34, 16.5, 4.8), (0, -36.5, 10, 4.6)], float)
    q = p.copy(); q[..., 0] = 0; q[..., 2] -= .012 * p[..., 0] ** 2
    return smax(tube(q, path), np.abs(p[..., 0]) - 13, 2)


def ventricle(p):
    m = mir(p)
    d = tube(m, [(6, 29, 4, 2.6), (6.5, 20, 13, 3.6), (7.5, 4, 19.5, 3.4), (9, -14, 21, 3.4), (15, -29, 18, 4.6), (23, -39, 9, 5.6)])
    d = smin(d, tube(m, [(22, -39, 9, 5), (24, -54, 8, 3.4), (22, -70, 6, 1.2)]), 3)
    d = smin(d, tube(m, [(24, -39, 7, 4.8), (33, -32, -6, 3.0), (34, -16, -16, 2.3), (31, -7, -19, 1.6)]), 3)
    d = smin(d, ellipsoid(p, (0, -11, 3), (1.7, 14, 10.5)), 1)
    d = np.minimum(d, tube(p, [(0, -24, 1, 1.2), (0, -33, -10, .9), (0, -37, -22, 1.2)]))
    return smin(d, ellipsoid(p, (0, -39.5, -33), (6.5, 3.4, 10)), 1.5)


HIPP = lambda m: tube(m, [(22, -8, -21, 5.2), (26, -14, -21, 5.6), (29, -24, -16, 4.6), (30, -32, -8, 3.6), (25, -39, 1, 2.8)])
AMYG = lambda m: ellipsoid(m, (22, 0, -19), (7, 7.5, 7))



def optic(p):
    """เส้นประสาทตา จุดไขว้ (chiasm) และก้านต่อมใต้สมอง อยู่กลางวง Circle of Willis"""
    m = mir(p)
    d = tube(m, [(16, 31, -24.5, 2.0), (10.5, 20, -20.5, 2.0), (5, 10.5, -17, 2.1), (1.5, 5.5, -15, 2.3), (4.5, .5, -13.6, 1.9), (9.5, -6, -11.6, 1.6), (14.5, -13, -9, 1.4), (19, -20, -6, 1.1)])
    d = smin(d, ellipsoid(p, (0, 5, -15), (5, 3.4, 1.9)), 1.5)
    return smin(d, tube(p, [(0, 2.5, -14.5, 1.4), (0, 4, -18, 1.1), (0, 4.6, -20.5, 1.0)]), 1)


def olfactory(p):
    m = mir(p)
    return smin(tube(m, [(11, 14, -20.6, 1.1), (9.5, 24, -21.6, 1.0), (8, 36, -23.6, 1.0), (7, 44, -25, 1.1)]), ellipsoid(m, (6.6, 48.5, -25.6), (2.5, 6, 1.8)), 2)


def nerves(p):
    """เส้นประสาทสมองคู่ที่เห็นชัดจากฐานสมอง: III, V, VI, VII-VIII และกลุ่ม IX-XII"""
    m = mir(p); d = np.full(p.shape[:-1], 50, np.float32)
    for path in ([(3.4, -12, -17.3, 1.1), (7, -3, -19, 1.05), (10.5, 8, -22, 1.0)],
                 [(15.5, -20, -30, 2.4), (20, -12, -29, 2.3), (23.5, -4, -30, 2.5)],
                 [(5.5, -16, -44, .7), (8, -9, -40, .65), (11, 0, -34, .6)],
                 [(13, -23.5, -44, 1.0), (21, -23, -42.5, 1.0), (30, -24, -40, .95)], [(13.4, -26, -45.5, 1.15), (21, -25.6, -44.4, 1.1), (30, -26.5, -42, 1.0)],
                 [(10.4, -30, -50, .65), (17, -29, -50, .6), (25, -30, -49, .55)], [(10.2, -31.5, -54, .65), (17, -31, -53, .6), (25, -32, -51, .55)], [(5.6, -24, -57, .6), (12, -21, -59, .55), (19, -19, -61, .5)]):
        d = np.minimum(d, tube(m, path))
    return d


LEVELS = {"C3": -121, "C4": -137, "C5": -153, "C6": -170, "C7": -187, "T1": -205}


def spine(p):
    """กระดูกคออย่างง่าย ไว้บอกระดับ C1-T1 และแนว transverse foramen"""
    m = mir(p); d = np.full(p.shape[:-1], 50, np.float32)
    def hole(e, x, y, z, r=3.0):
        return smax(e, r - np.hypot(m[..., 0] - x, m[..., 1] - y) - np.maximum(np.abs(p[..., 2] - z) - 12, 0), 1)
    for name, z in LEVELS.items():
        near = np.abs(p[..., 2] - z) < 19
        q, mm = p[near], m[near]
        b = np.maximum(np.hypot(q[:, 0] / 1.35, q[:, 1] + 21) - 7.4, np.abs(q[:, 2] - z) - 5.9 - .35 * np.maximum(np.abs(q[:, 0]) - 6, 0))
        b = smin(b, ellipsoid(mm, (16, -24, z), (7.4, 6.4, 4)), 2)
        b = smin(b, ellipsoid(mm, (16.5, -34.5, z), (6.4, 6.4, 8.2)), 2)
        b = smin(b, tube(mm, [(15, -37, z, 3.2), (8, -46, z - 1, 2.7), (0, -51, z - 2, 3)]), 2)
        long = {"C7": 78, "T1": 80, "C6": 70}.get(name, 63)
        b = smin(b, tube(q, [(0, -51, z - 2, 2.9), (0, -long, z - 8, 3.0)]), 2)
        b = smax(b, 3.0 - np.hypot(mm[:, 0] - 16.6, mm[:, 1] + 24.2), .8)
        d[near] = np.minimum(d[near], b)
    z = -104                                                          # C2 และ dens
    c2 = np.maximum(np.hypot(p[..., 0] / 1.3, p[..., 1] + 21) - 7.6, np.abs(p[..., 2] - z) - 7)
    c2 = smin(c2, tube(p, [(0, -20, -98, 5.6), (0, -19, -84, 5.2), (0, -19, -74, 3.8)]), 2)
    c2 = smin(c2, ellipsoid(m, (15.5, -27, -98), (9.5, 8, 6.5)), 2)
    c2 = smin(c2, tube(m, [(15, -35, -101, 3.6), (8, -47, -103, 3.4), (0, -54, -104, 4)]), 2)
    c2 = smin(c2, tube(p, [(0, -54, -104, 4), (0, -66, -108, 4.4)]), 2)
    c2 = smax(c2, 3.0 - np.hypot(m[..., 0] - 18.2, m[..., 1] + 26.8) - .3 * np.maximum(p[..., 2] + 97, 0), .8)
    c1 = tube(m, [(16, -17, -81, 3.6), (9, -11.5, -80, 3.2), (0, -9.6, -80, 3.4)])
    c1 = smin(c1, ellipsoid(m, (17, -25, -81), (7, 9, 6.5)), 2)
    c1 = smin(c1, ellipsoid(m, (27.5, -28, -81), (9, 6, 4)), 2)
    c1 = smin(c1, tube(m, [(18, -33, -80, 3.2), (15, -47, -78.5, 2.5), (0, -56, -79, 3)]), 1.5)
    c1 = smax(c1, 3.0 - np.hypot(m[..., 0] - 27.4, m[..., 1] + 28.4), .8)
    return np.minimum(np.minimum(d, c2), c1)


# ชื่อ: (สมการ, ขอบเขตต่ำสุด, ขอบเขตสูงสุด, ความละเอียด, ทำสองข้างหรือไม่)
PARTS = {
    "cerebellum": (cerebellum, (-56, -98, -66), (56, -30, -8), .5, False),
    "midbrain": (midbrain, (-24, -46, -23), (24, -2, 6), .45, False),
    "pons": (pons, (-38, -58, -48), (38, -6, -15), .45, False),
    "medulla": (medulla, (-14, -48, -90), (14, -12, -38), .4, False),
    "thalamus": (THAL, (0, -38, -4), (28, 4, 20), .5, True),
    "caudate": (CAUD, (0, -44, -20), (40, 32, 28), .5, True),
    "putamen": (PUT, (10, -20, -12), (38, 26, 18), .5, True),
    "globus_pallidus": (GP, (8, -18, -10), (30, 14, 12), .5, True),
    "internal_capsule": (capsule, (2, -34, -14), (42, 28, 30), .5, True),
    "hippocampus": (HIPP, (12, -46, -30), (38, 2, 8), .5, True),
    "amygdala": (AMYG, (12, -10, -28), (32, 10, -10), .5, True),
    "corpus_callosum": (callosum, (-16, -46, -10), (16, 40, 34), .5, False),
    "optic": (optic, (-24, -26, -28), (24, 36, -2), .35, False),
    "olfactory": (olfactory, (-16, 8, -31), (16, 58, -17), .35, False),
    "cranial_nerves": (nerves, (-36, -38, -66), (36, 14, -12), .35, False),
    "spine": (spine, (-40, -86, -218), (40, -4, -68), .7, False),
    "ventricles": (ventricle, (-42, -76, -48), (42, 36, 28), .55, False),
}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or PARTS:
        fn, lo, hi, h, pair = PARTS[name]
        p = grid(lo, hi, h)
        f = gaussian_filter(np.pad(fn(p).astype(np.float32), 1, constant_values=4), .6)
        lo2 = np.array(lo) - h
        v, t = surface_nets(f, lo2, h)
        if name not in ("spine", "olfactory", "cranial_nerves"): v, t = largest(v, t)
        v = smooth(v, t, 5)
        d = np.zeros(len(v), np.float32)
        if name == "cerebellum":            # ความลึกในร่อง ใช้ลงสีเงา
            m = mir(v); base = ellipsoid(m.astype(np.float32), (25, -64, -36), (28, 30, 21))
            n = normals(v, t); a = adjacency(len(v), t); low = v.copy()
            for _ in range(30): low = a @ low
            d = np.clip(((low - v) * n).sum(1) * 6, 0, 7)
        np.savez(f"{out}/{name}.npz", v=v.astype(np.float32), f=t.astype(np.int32), depth=d, pair=pair)
        print(name, len(v), flush=True)
