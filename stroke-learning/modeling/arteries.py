"""ปั้นหลอดเลือดแบบที่เห็นใน CTA brain + neck ตั้งแต่ aortic arch ถึงแขนงบนผิวสมอง

เส้นกลางและขนาดของหลอดเลือดหลักเขียนพิกัดเอง แขนงบนผิวสมองหาเส้นทางสั้นสุดตามร่องสมองที่ปั้นไว้
เป็นแบบจำลองเพื่อการเรียน ไม่ได้มาจากภาพ CTA ของใคร
"""
import json
import sys
import numpy as np
from scipy import sparse
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from field import *
from territory import cortical, ACA, MCA, PCA

SEG = {}      # ชื่อส่วน -> [เส้น (x, y, z, r)]


def add(name, pts, step=1.0):
    SEG.setdefault(name, []).append(spline(pts, step))


def side(name, pts, s, **k):
    """เขียนพิกัดเป็นข้างซ้าย (x บวก) แล้วกลับข้างให้ด้านขวา พร้อมความต่างเล็กน้อย"""
    p = np.array(pts, float)
    if s < 0:
        p[:, 0] *= -1; p[:, 3] *= .97
    add(f"{name}_{'L' if s > 0 else 'R'}", p, **k)


# ---------- ช่องอกและคอ ----------
add("arch", [(-17, 12, -306, 13.5), (-16, 13, -285, 13.2), (-11, 9, -264, 12.6), (0, 0, -254, 12), (12, -13, -255, 11.4), (20, -26, -267, 11), (22, -33, -286, 10.8), (21, -35, -306, 10.6)])
add("brachiocephalic", [(-9, 8, -262, 5.2), (-13, 8, -246, 5.8), (-20, 5, -229, 5.7), (-26, 2, -216, 5.2)])
add("subclavian_R", [(-26, 2, -216, 4.8), (-34, -5, -206, 4.6), (-48, -8, -203, 4.4), (-66, -8, -210, 4.1), (-86, -10, -226, 3.8)])
add("subclavian_L", [(11, -13, -262, 4.6), (16, -17, -242, 4.9), (23, -18, -222, 4.8), (33, -14, -208, 4.7), (48, -10, -204, 4.4), (66, -8, -211, 4.1), (86, -10, -227, 3.8)])
add("cca_R", [(-26, 2, -216, 4.4), (-26, 3, -203, 3.7), (-24, 1, -180, 3.4), (-25, -2, -152, 3.4), (-27, -4, -130, 3.6), (-28, -5, -119, 4.3)])
add("cca_L", [(2, 1, -261, 4.2), (8, 4, -243, 3.9), (17, 4, -221, 3.6), (23, 2, -200, 3.4), (24, 0, -176, 3.4), (25, -2, -150, 3.4), (27, -4, -130, 3.6), (28, -5, -119, 4.3)])

for s in (1, -1):
    # carotid
    side("ica_bulb", [(28, -5, -119, 4.3), (30.5, -9, -112, 4.2), (32, -12, -103, 3.1)], s)
    side("ica_cervical", [(32, -12, -103, 3.1), (31, -13, -90, 2.6), (28, -11, -76, 2.6), (27.5, -12, -62, 2.6), (27, -13, -52, 2.6)], s)
    side("ica_petrous", [(27, -13, -52, 2.6), (26.5, -13, -44, 2.6), (23, -10, -39.5, 2.6), (17.5, -4, -37.5, 2.5), (13.5, 0, -35, 2.5)], s)
    side("ica_cavernous", [(13.5, 0, -35, 2.5), (12.3, -.5, -30, 2.5), (11.8, 3, -26, 2.5), (12, 9, -25, 2.4), (12.2, 13.6, -22.5, 2.3), (11.8, 13.4, -18.3, 2.2)], s, step=.7)
    side("ica_supraclinoid", [(11.8, 13.4, -18.3, 2.2), (11.6, 10, -16, 2.1), (12.4, 6, -14.2, 2.05), (14.5, 3.2, -12, 2.0)], s, step=.7)
    side("ophthalmic", [(11.7, 11.6, -17, .8), (12.5, 18, -20, .75), (17, 27, -23, .7), (17, 38, -23.5, .55), (12, 48, -21, .4)], s)
    # ECA และแขนง
    side("eca", [(28, -5, -119, 3.0), (25.5, 0, -110, 2.7), (28, 3, -97, 2.5), (36, 2, -82, 2.3), (45, -3, -66, 2.1), (50, -7, -52, 1.9)], s)
    side("eca", [(50, -7, -52, 1.6), (56, -8, -38, 1.4), (65, -8, -22, 1.2), (72, -8, 2, 1.0), (75, 0, 24, .85), (71, 12, 48, .7), (60, 20, 68, .5)], s)
    side("eca", [(72, -8, 2, .85), (76, -20, 24, .75), (74, -34, 46, .6), (62, -44, 68, .45)], s)
    side("eca", [(50, -7, -52, 1.5), (45, 2, -50, 1.4), (38, 14, -48, 1.3), (32, 26, -44, 1.1), (30, 34, -40, .7)], s)
    side("eca", [(27, 3, -101, 1.5), (30, 14, -102, 1.4), (38, 28, -101, 1.35), (45, 38, -92, 1.2), (40, 52, -76, 1.0), (30, 63, -58, .8), (22, 66, -38, .55)], s)
    side("eca", [(25.6, 1, -109, 1.3), (19, 10, -107, 1.2), (12, 22, -101, 1.05), (8, 38, -92, .8), (6, 50, -86, .55)], s)
    side("eca", [(26, -2, -115, 1.2), (20, 5, -119, 1.1), (15, 10, -133, 1.0), (14, 8, -152, .8), (15, 3, -166, .55)], s)
    side("eca", [(28.5, 2, -96, 1.3), (35, -14, -86, 1.2), (43, -40, -70, 1.1), (42, -66, -56, 1.0), (34, -88, -36, .8), (28, -104, -12, .55)], s)
    # vertebral: ซ้ายเด่นกว่าเล็กน้อย
    k = 1.06 if s > 0 else .88
    va = lambda pts: [(x, y, z, r * k) for x, y, z, r in pts]
    ox = (34, -14, -207) if s > 0 else (38, -6, -204.5)
    side("va_v1", va([(*ox, 2.2), (28, -18, -200, 2.0), (22, -22, -192, 1.95), (17.5, -24, -183, 1.9)]), s)
    side("va_v2", va([(17.5, -24, -183, 1.9), (16.4, -24, -170, 1.9), (16.9, -24, -153, 1.9), (16.3, -24.3, -137, 1.9), (16.9, -24.6, -121, 1.9), (17.4, -26, -106, 1.9)]), s)
    side("va_v3", va([(17.4, -26, -106, 1.9), (18.6, -27, -98, 1.9), (25, -28, -90, 1.9), (27.6, -28.5, -81, 1.9), (28, -33, -74, 1.9), (22, -41, -71.5, 1.9), (15.5, -42.5, -69, 1.85), (12.5, -38, -62.5, 1.8)]), s, step=.7)
    side("va_v4", va([(12.5, -38, -62.5, 1.8), (11.5, -30, -57.5, 1.7), (8.5, -21.5, -53, 1.65), (4.5, -15.5, -48.5, 1.65), (0, -12.6, -45, 1.75)]), s, step=.7)
    side("pica", [(10.3, -26, -55.6, .95), (13.5, -31, -57, .9), (13.5, -39, -60, .85), (9, -42, -56, .8), (6, -42.5, -50, .75), (5, -47, -52, .7), (6, -55, -62, .65)], s, step=.7)
    # ท้ายสมอง
    side("aica", [(0, -8.8, -38, .8), (6, -8.2, -39.5, .75), (14, -14, -41, .7), (22, -23, -41.5, .7), (30, -34, -42, .65)], s, step=.7)
    side("sca", [(0, -7.4, -18.4, .95), (6, -9, -18.8, .9), (13, -14, -18.6, .85), (18.5, -24, -17, .8), (18.5, -35, -14.5, .75), (14, -43, -12, .7)], s, step=.7)
    side("pca_p1", [(0, -7.2, -15, 1.35), (4, -7.8, -13.4, 1.25), (8.5, -9.4, -12.8, 1.15), (11.5, -10.8, -12.3, 1.15)], s, step=.7)
    side("pca_p2", [(11.5, -10.8, -12.3, 1.2), (16.5, -16, -11, 1.15), (18.5, -24, -9.5, 1.1), (18, -33, -7, 1.05), (14.5, -42, -3, 1.0), (11, -50, 2, .95)], s, step=.7)
    side("pcom", [(12.8, 4.8, -13.6, .8), (12.6, 0, -13.8, .72), (12.2, -5, -13.3, .7), (11.5, -10.8, -12.3, .8)], s, step=.7)
    side("acha", [(13.8, 3.8, -12.7, .6), (17, -3, -13, .55), (20, -12, -12, .5), (23, -20, -9, .45), (27, -29, -4, .35)], s, step=.7)
    # ด้านหน้า
    side("aca_a1", [(14.5, 3.2, -12, 1.35), (11, 5.6, -11.2, 1.25), (6.5, 9, -11.6, 1.2), (2.4, 12.3, -12, 1.2)], s, step=.7)
    side("aca_a2", [(2.4, 12.3, -12, 1.15), (1.6, 18, -12.4, 1.1), (1.2, 27, -9, 1.05), (1.2, 35.5, 0, 1.05), (1.2, 37.4, 9, 1.0)], s, step=.7)
    side("aca_a3", [(1.2, 37.4, 9, .95), (1.2, 33.5, 19, .9), (1.2, 21, 26.5, .85), (1.2, 4, 30, .8), (1.2, -14, 30.4, .7), (1.2, -30, 26.5, .6), (1.2, -41, 19, .45)], s, step=.7)
    side("mca_m1", [(14.5, 3.2, -12, 1.55), (18, 3.4, -10.9, 1.52), (21, 4, -10.6, 1.5)], s, step=.7)
    side("mca_m1_distal", [(21, 4, -10.6, 1.5), (27, 5, -10.6, 1.45), (33, 5.4, -9.4, 1.4), (37.5, 5, -7.2, 1.35)], s, step=.7)
    # M2 บน insula: ขึ้นไปวนใต้ operculum แล้วออกที่ร่อง Sylvian
    m2s = [[(37.5, 5, -7.2, 1.1), (40.5, 10, -3, 1.05)], [(40.5, 10, -3, .85), (41, 16, 3, .8), (44, 18, 1, .8), (50, 13, -5, .75)],
           [(40.5, 10, -3, .95), (40.5, 9, 6, .9), (41, 5, 13, .85), (45, 1, 11, .8), (54, -1, 4, .8), (61, -3, 2.5, .75)],
           [(40.5, 10, -3, .85), (40, 4, 5, .85), (40, -5, 14, .85), (43, -9, 15.5, .8), (52, -13, 9, .8), (63, -15, 7.5, .75)]]
    m2i = [[(37.5, 5, -7.2, 1.15), (41, -1, -4, 1.1), (41, -7, 1, 1.05)], [(41, -7, 1, .9), (40, -16, 11, .9), (41, -24, 18, .85), (47, -28, 18, .8), (56, -30, 16, .8), (64, -31, 15, .75)],
           [(41, -7, 1, .9), (42, -18, 6, .9), (45, -30, 15, .85), (50, -40, 23, .85), (57, -48, 28, .8)],
           [(39, 2, -6, .8), (45, 2, -9, .75), (52, 6, -8, .7), (56, 6, -7, .65)], [(41, -7, 1, .75), (48, -12, -1, .7), (57, -14, 2, .7), (62, -14, 5, .65)]]
    for q in m2s: side("mca_m2_sup", q, s, step=.7)
    for q in m2i: side("mca_m2_inf", q, s, step=.7)
    # แขนงเจาะลึก
    rng = np.random.default_rng(4 if s > 0 else 9)
    for i, x in enumerate(np.linspace(18.5, 32, 7)):
        j = rng.normal(0, .8, 6); y0 = 3.8 + (x - 18) * .08
        side("lsa", [(x, y0, -9.8, .38), (x - 1.2 + j[0] * .5, y0 - 1.5, -6.6, .36), (x + 1.5 + j[1], y0 - 2 + j[2], 1, .33), (x + 1 + j[3], y0 - 5 + 1.4 * (i % 3) + j[4], 10, .28), (x - 3.5 + j[5], y0 - 7 + 2 * (i % 3), 18 + j[2], .2)], s, step=.8)
    for i in range(3):
        j = rng.normal(0, .5, 3)
        side("thalamoperf", [(3.5 + 2 * i, -7.8 - .6 * i, -12.9, .34), (3.6 + 1.7 * i, -10.5, -7, .31), (4.5 + 2 * i + j[0], -14 - 2 * i, 1, .28), (6 + 2.4 * i + j[1], -17 - 3 * i, 9 + j[2], .2)], s, step=.8)
    for z in np.linspace(-41, -21, 7):
        side("pontine_perf", [(.8, -8.9, z, .32), (2.0, -10.6, z + .3, .3), (2.8, -17, z + .8, .26), (3.4, -24, z + 1, .18)], s, step=.8)
        side("pontine_perf", [(1.0, -8.6, z + 1.4, .32), (7, -9.6, z + 1.6, .3), (14, -15, z + 1.4, .26), (17, -22, z + 1, .18)], s, step=.8)
add("acom", [(-2.4, 12.3, -12, .85), (0, 12.8, -11.9, .8), (2.4, 12.3, -12, .85)], step=.4)
add("basilar", [(0, -12.6, -45, 1.85), (.5, -9.6, -40, 1.75), (.9, -7.8, -33, 1.7)], step=.7)
add("basilar_top", [(.9, -7.8, -33, 1.7), (.4, -7.0, -25, 1.65), (0, -7.0, -18, 1.65), (0, -7.2, -15, 1.6)], step=.7)


# ---------- แขนงบนผิวสมอง ----------
def poisson(v, idx, gap, rng):
    keep, tree = [], []
    for i in rng.permutation(idx):
        if not tree or np.min(np.sum((np.array(tree) - v[i]) ** 2, 1)) > gap * gap:
            keep.append(i); tree.append(v[i])
    return np.array(keep)


def grow(v, f, u, sources, targets, name, s, rmax, rmin=.24, lift=.55, sulcal=5.0, block=None):
    """ต้นไม้เส้นทางสั้นสุดจากจุดออก ค่าเดินทางในร่องถูกกว่าบนสันสมอง"""
    n = len(v); nrm = normals(v, f)
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    cost = np.linalg.norm(v[e[:, 0]] - v[e[:, 1]], axis=1) * (1 + sulcal * np.clip((u[e].mean(1) + .45), 0, 1.2))
    if block is not None:
        cost = cost * np.where(block[e].any(1), 6, 1)
    g = sparse.coo_matrix((cost, (e[:, 0], e[:, 1])), shape=(n, n)).tocsr()
    g = g.maximum(g.T)
    src = np.unique(cKDTree(v).query(np.array(sources, float))[1])
    dist, pred, _ = dijkstra(g, directed=False, indices=src, return_predecessors=True, min_only=True)
    load = np.zeros(n)
    for t in targets:
        i = t
        while i >= 0:
            load[i] += 1; i = pred[i]
    done = np.zeros(n, bool); pos = v + nrm * lift
    for t in sorted(targets, key=lambda t: -dist[t]):
        path = [t]
        while not done[path[-1]] and pred[path[-1]] >= 0:
            done[path[-1]] = True; path.append(pred[path[-1]])
        done[path[-1]] = True
        if len(path) < 4: continue
        path = np.array(path[::-1]); q = pos[path].copy()
        for _ in range(3): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
        ld = load[path].copy(); ld[0] = ld[min(1, len(ld) - 1)]
        r = np.clip(rmin + (rmax - rmin) * ((ld - 1) / max(load[src].max() - 1, 1)) ** .42, rmin, rmax)
        r[-4:] = np.minimum(r[-4:], np.linspace(rmin, rmin * .45, 4)[-len(r[-4:]):])
        for _ in range(3): r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
        pts = np.c_[q, r]; pts[:, 0] *= s
        keep = np.r_[0:len(pts):2, len(pts) - 1]
        # แขนงปลายแยกเป็นชิ้นของตัวเอง หน้าเว็บจะได้ซ่อนไว้จนกว่าจะอยากดู
        fine = r.max() < rmin + (rmax - rmin) * .36
        SEG.setdefault(f"{name[:-2]}_fine{name[-2:]}" if fine else name, []).append(spline(pts[np.unique(keep)], .9))


def surface_branches(folder):
    for s, nm in ((1, "left"), (-1, "right")):
        L = "L" if s > 0 else "R"; d = np.load(f"{folder}/{nm}_hull.npz")
        v, f, u = d["v"], d["f"], d["u"]; ter = cortical(v); rng = np.random.default_rng(12 + s)
        cavity = d["depth"] < 1.0
        tg = lambda t, extra=True: poisson(v, np.flatnonzero((ter == t) & ~cavity & extra), 9.5, rng)
        # MCA: แบ่งด้วยแนว Sylvian บน / ล่าง
        sup = [(52, 13, -6), (61, -3, 1), (63, -15, 7)]; inf = [(64, -31, 15), (58, -48, 28), (56, 6, -8), (62, -14, 4)]
        t = tg(MCA); a = cKDTree(np.vstack([sup, inf])).query(v[t])[1] < 3
        up = v[t][:, 2] > (.02 * -v[t][:, 1] + 4 + .28 * np.maximum(-v[t][:, 1], 0))
        front = v[t][:, 1] > -38
        a = up & front
        lower = np.zeros(len(v), bool); syl = 4 + .30 * np.maximum(-v[:, 1], 0)
        grow(v, f, u, sup, t[a], f"mca_m4_sup_{L}", s, .78, block=(v[:, 2] < syl - 7) & (v[:, 1] < 12))
        grow(v, f, u, inf, t[~a], f"mca_m4_inf_{L}", s, .78, block=(v[:, 2] > syl + 5) & (v[:, 1] > -36))
        # ACA: ออกจาก A2-A3 ตามผิวด้านใน
        path = np.vstack([SEG[f"aca_a2_{L}"][0][6:], SEG[f"aca_a3_{L}"][0]])[:, :3] * [s, 1, 1]
        starts = [path[int(len(path) * q)] + [1, 0, 0] for q in (.05, .22, .34, .45, .56, .68, .8, .95)]
        starts = [p + np.array([0, p[1] + 2, p[2] - 5]) * .16 for p in starts]
        grow(v, f, u, starts, tg(ACA), f"aca_a4_{L}", s, .7, block=ter == PCA)
        # PCA: P3 ที่ร่อง calcarine และแขนงใต้กลีบขมับ
        for st in ([(18, -33, -7), (22, -30, -15)], [(11, -50, 2), (8, -55, 5)]):
            hit = v[cKDTree(v).query(st[1])[1]]
            side("pca_p3", [(*st[0], .9), (*(np.array(st[0]) * .5 + hit * .5), .85), (*hit, .8)], s, step=.7)
            st[1] = hit
        hits = [v[cKDTree(v).query(p)[1]] for p in ((22, -30, -15), (8, -55, 5))]
        grow(v, f, u, hits, tg(PCA), f"pca_p4_{L}", s, .72, block=ter == ACA)
    # สมองน้อย
    d = np.load(f"{folder}/cerebellum.npz"); m = np.load(f"{folder}/low/cerebellum.npz"); v, f = m["v"], m["f"]
    v0 = smooth(v, f, 20, .6, 0); u = np.zeros(len(v))
    for s in (1, -1):
        L = "L" if s > 0 else "R"; w = v0 * [s, 1, 1]; rng = np.random.default_rng(3 + s); half = w[:, 0] > 1
        zone = np.where(w[:, 2] > -30, 0, np.where((w[:, 1] > -48) & (w[:, 0] > 14), 1, 2))
        for z, name, src in ((0, "sca", [(14, -43, -13)]), (1, "aica", [(30, -34, -42)]), (2, "pica", [(6, -55, -62)])):
            t = poisson(w, np.flatnonzero(half & (zone == z)), 11, rng)
            grow(w, f if s > 0 else f[:, ::-1], u, src, t, f"{name}_{L}", s, .55, .22, .5, 0, block=~half)


# ---------- แปลงเส้นเป็นท่อ ----------
def sweep(path):
    p, r = path[:, :3], path[:, 3]
    n = len(p); sides = 14 if r.max() > 3 else 10 if r.max() > 1.2 else 7 if r.max() > .6 else 5
    keep = [0]
    for i in range(1, n - 1):                                  # ลดจุดบนช่วงตรง
        a, b = p[i] - p[keep[-1]], p[i + 1] - p[i]
        la = np.linalg.norm(a); c = a @ b / (la * np.linalg.norm(b) + 1e-9)
        if la > 7 * max(r[i], .45) or c < (.997 if r[i] > 1 else .988): keep.append(i)
    keep.append(n - 1); p, r = p[keep], r[keep]; n = len(p)
    t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    nrm = np.cross(t[0], [0, 0, 1.0] if abs(t[0][2]) < .9 else [1.0, 0, 0]); nrm /= np.linalg.norm(nrm)
    ang = np.linspace(0, 2 * np.pi, sides, endpoint=False); V, N = [], []
    for i in range(n):
        nrm = nrm - t[i] * (nrm @ t[i]); nrm /= np.linalg.norm(nrm) + 1e-9
        bi = np.cross(t[i], nrm); ring = np.outer(np.cos(ang), nrm) + np.outer(np.sin(ang), bi)
        V.append(p[i] + ring * r[i]); N.append(ring)
    V, N = np.vstack(V + [p[:1], p[-1:]]), np.vstack(N + [-t[:1], t[-1:]])
    i, j = np.meshgrid(np.arange(n - 1), np.arange(sides), indexing="ij"); i, j = i.ravel(), j.ravel(); k = (j + 1) % sides
    a, b, c, d = i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j
    F = np.vstack([np.c_[a, b, c], np.c_[a, c, d]]); e = np.arange(sides); g = (e + 1) % sides
    F = np.vstack([F, np.c_[np.full(sides, n * sides), g, e], np.c_[np.full(sides, n * sides + 1), (n - 1) * sides + e, (n - 1) * sides + g]])
    return V, N, F


def build(folder):
    surface_branches(folder)
    out = {}
    for name, lines in SEG.items():
        V, N, F, o = [], [], [], 0
        for l in lines:
            v, n, f = sweep(l); V.append(v); N.append(n); F.append(f + o); o += len(v)
        out[name] = (np.vstack(V), np.vstack(N), np.vstack(F))
    return out


if __name__ == "__main__":
    folder = sys.argv[1]; m = build(folder); flat = {}
    for k, (v, n, f) in m.items(): flat[k + "|v"], flat[k + "|n"], flat[k + "|f"] = v.astype("f4"), n.astype("f4"), f.astype("i4")
    np.savez(f"{folder}/arteries.npz", **flat)
    print(len(m), "segments", sum(len(x[2]) for x in m.values()), "faces", sum(len(x[0]) for x in m.values()), "verts")
    # ไฟล์รวมไว้ดูภาพ
    V, F, o = [], [], 0
    for v, n, f in m.values(): V.append(v); F.append(f + o); o += len(v)
    np.savez(f"{folder}/art_all.npz", v=np.vstack(V), f=np.vstack(F), color=np.array([.78, .16, .13]))
