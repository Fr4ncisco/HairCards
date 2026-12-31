"""Distance to the skin of the head, without ears, in centimetres. X right, Y up, Z forward."""
import os
import numpy as np

V = lambda *a: np.array(a, float)
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '__pycache__', 'head_grid.npy')  # delete it after changing the head
LOW, HIGH, CELL = V(-15, -17, -18), V(15, 18.3, 17), 0.3
SIZE = np.ceil((HIGH - LOW) / CELL).astype(int) + 1


def _len(p):
    return np.sqrt((p * p).sum(-1))


def ellipsoid(p, c, r):
    q = p - V(*c)
    r = V(*r)
    k0 = _len(q / r)
    k1 = _len(q / (r * r))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def union(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def _build():
    import openvdb as vdb
    from mathutils.bvhtree import BVHTree
    from gnm_head import close, load, without_ears
    P, T, _, _, ears = load()
    P, T = close(without_ears(P, T, ears), T)
    # the sign comes from a level set, the distance from the mesh itself
    level = vdb.FloatGrid.createLevelSetFromPolygons(((P - LOW) / CELL).astype(np.float32), triangles=T.astype(np.uint32), transform=vdb.createLinearTransform(1.0), halfWidth=3.0)
    sign = np.zeros(SIZE, np.float32)
    level.copyToArray(sign)
    tree = BVHTree.FromPolygons(P.tolist(), T.tolist())
    points = np.stack(np.meshgrid(*(LOW[i] + np.arange(SIZE[i]) * CELL for i in range(3)), indexing='ij'), -1)
    d = np.array([tree.find_nearest(p)[3] for p in points.reshape(-1, 3).tolist()]).reshape(SIZE)
    d = np.where(sign < 0, -d, d)
    points[..., 0] = np.abs(points[..., 0])
    # smooth bump, so hair passes over the ear instead of following it
    d = union(d, ellipsoid(points, (7.5, -0.8, -2.7), (2.1, 3.3, 2.4)), 2.0)
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    np.save(CACHE, d.astype(np.float32))


if not os.path.exists(CACHE):
    _build()
GRID = np.load(CACHE)


def head(p):
    at = np.clip((np.asarray(p, float) - LOW) / CELL, 0, SIZE - 1.001)
    i = at.astype(int)
    f = at - i
    out = 0
    for k in range(8):
        o = np.array([k & 1, (k >> 1) & 1, k >> 2])
        j = i + o
        out = out + np.where(o, f, 1 - f).prod(-1) * GRID[j[..., 0], j[..., 1], j[..., 2]]
    return out


def normal(p, f=head, e=0.3):
    p = np.asarray(p, float)
    g = np.stack([f(p + V(*o)) - f(p - V(*o)) for o in ((e, 0, 0), (0, e, 0), (0, 0, e))], -1)
    return g / np.maximum(_len(g)[..., None], 1e-9)


# Hairline: lowest hair height by angle around the head (0 = face, 98 = ear, 180 = nape)
HAIRLINE = ((0, 30, 48, 60, 74, 84, 91, 110, 121, 145, 180), (9.4, 8.8, 6.6, 3.4, -0.8, -0.8, 2.4, 2.4, -2.5, -5.0, -5.5))


def angle(p):
    p = np.asarray(p, float)
    return np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2] + 1.2))


def hairline(theta):
    return np.interp(theta, *HAIRLINE)
