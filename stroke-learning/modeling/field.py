"""เครื่องมือปั้นรูปทรงจากสมการ (signed distance) ใช้เฉพาะ numpy + scipy

พิกัดภายใน หน่วยมิลลิเมตร: x = ออกด้านข้าง, y = ไปด้านหน้า, z = ขึ้นบน
ไม่มีการอ่านโมเดล ภาพสแกน หรือ atlas จากภายนอก
"""
import numpy as np
from scipy import sparse
from scipy.spatial import cKDTree


def ellipsoid(p, c, r, tilt=0.0):
    """tilt = เอียงรอบแกนข้าง (องศา) ค่าบวกทำให้ด้านหน้าต่ำลง"""
    q = p - np.asarray(c, np.float32)
    if tilt:
        a = np.radians(tilt); y, z = q[..., 1].copy(), q[..., 2].copy()
        q = q.copy()
        q[..., 1] = y * np.cos(a) - z * np.sin(a)
        q[..., 2] = y * np.sin(a) + z * np.cos(a)
    r = np.asarray(r, np.float32)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def spline(points, step=0.6):
    """Catmull-Rom ผ่านทุกจุด แล้วแบ่งระยะเท่ากัน รับค่าพ่วง (เช่นรัศมี) เป็นคอลัมน์ต่อท้ายได้"""
    p = np.asarray(points, float)
    if len(p) == 2:
        out = p[0] + (p[1] - p[0]) * np.linspace(0, 1, 40)[:, None]
    else:
        ext = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
        out = []
        for i in range(len(p) - 1):
            a, b, c, d = ext[i:i + 4]
            t = np.linspace(0, 1, 40, endpoint=False)[:, None]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
        out = np.vstack(out + [p[-1:]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out[:, :3], axis=0), axis=1))]
    n = max(2, int(round(s[-1] / step)) + 1)
    return np.stack([np.interp(np.linspace(0, s[-1], n), s, out[:, k]) for k in range(out.shape[1])], 1)


def tube(p, path, step=0.5):
    """ระยะถึงท่อที่รัศมีเปลี่ยนได้ path = [[x, y, z, r], ...]"""
    s = spline(path, step)
    d, i = cKDTree(s[:, :3]).query(p.reshape(-1, 3), workers=-1)
    return (d - s[i, 3]).reshape(p.shape[:-1]).astype(np.float32)


def grid(lo, hi, h):
    ax = [np.arange(a, b + h, h, dtype=np.float32) for a, b in zip(lo, hi)]
    return np.stack(np.meshgrid(*ax, indexing="ij"), -1)


def surface_nets(f, lo, h):
    """แปลงสนามระยะเป็นผิว (naive surface nets) f < 0 คือด้านใน"""
    s = f < 0
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    cut = lambda a, o: a[o[0]:a.shape[0] - 1 + o[0], o[1]:a.shape[1] - 1 + o[1], o[2]:a.shape[2] - 1 + o[2]]
    count = sum(cut(s, o).astype(np.int8) for o in corners)
    active = np.argwhere((count > 0) & (count < 8))
    index = np.full(count.shape, -1, np.int32)
    index[tuple(active.T)] = np.arange(len(active))
    vals = {o: f[tuple((active + o).T)] for o in corners}
    acc = np.zeros((len(active), 3)); n = np.zeros(len(active))
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = tuple(1 if t == axis else a[t] for t in range(3))
            va, vb = vals[a], vals[b]
            m = (va < 0) != (vb < 0)
            t = va[m] / (va[m] - vb[m])
            pt = np.tile(np.array(a, float), (m.sum(), 1)); pt[:, axis] = t
            acc[m] += pt; n[m] += 1
    verts = (active + acc / n[:, None]) * h + np.asarray(lo)
    faces = []
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        a = np.take(s, range(s.shape[axis] - 1), axis); b = np.take(s, range(1, s.shape[axis]), axis)
        e = np.argwhere(a != b)
        e = e[(e[:, u] > 0) & (e[:, v] > 0) & (e[:, u] < s.shape[u] - 1) & (e[:, v] < s.shape[v] - 1)]
        inside = s[tuple(e.T)]
        du, dv = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[v]
        q = np.stack([index[tuple((e - o).T)] for o in (0 * du, du, du + dv, dv)], 1)
        q[~inside] = q[~inside][:, ::-1]
        faces += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    return verts, np.vstack(faces)


def largest(v, f):
    n, lab = sparse.csgraph.connected_components(
        sparse.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(v),) * 2), directed=False)
    keep = lab == np.bincount(lab).argmax()
    m = np.cumsum(keep) - 1
    return v[keep], m[f[keep[f[:, 0]]]]


def adjacency(n, f):
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    a = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n))
    a = ((a + a.T) > 0).astype(float).tocsr()
    return sparse.diags(1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1)) @ a


def smooth(v, f, rounds=10, lam=0.5, mu=-0.53):
    a = adjacency(len(v), f)
    for _ in range(rounds):
        v = v + lam * (a @ v - v)
        if mu:
            v = v + mu * (a @ v - v)
    return v


def normals(v, f):
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        for c in range(3):
            n[:, c] += np.bincount(f[:, k], fn[:, c], len(v))
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def laplacian(v, f):
    """cotangent Laplacian หารด้วยพื้นที่ของแต่ละจุด"""
    n = len(v); rows, cols, w = [], [], []; area = np.zeros(n)
    for k in range(3):
        i, j, o = f[:, k], f[:, (k + 1) % 3], f[:, (k + 2) % 3]
        a, b = v[i] - v[o], v[j] - v[o]
        cr = np.linalg.norm(np.cross(a, b), axis=1)
        c = np.clip((a * b).sum(1) / np.maximum(cr, 1e-9), -3, 3) / 2
        rows += [i, j]; cols += [j, i]; w += [c, c]
        area += np.bincount(i, cr / 6, n)
    m = sparse.coo_matrix((np.concatenate(w), (np.concatenate(rows), np.concatenate(cols))), shape=(n, n)).tocsr()
    m = m - sparse.diags(np.asarray(m.sum(1)).ravel())
    return sparse.diags(1 / np.maximum(area, 1e-6)) @ m
