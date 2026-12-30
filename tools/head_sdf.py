"""Unisex mannequin head as a signed distance field. Centimetres, X right, Y up, Z forward."""
import numpy as np

V = lambda *a: np.array(a, float)


def _len(p):
    return np.sqrt((p * p).sum(-1))


def ellipsoid(p, c, r):
    q = p - V(*c)
    r = V(*r)
    k0 = _len(q / r)
    k1 = _len(q / (r * r))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def capsule(p, a, b, ra, rb):
    a, b = V(*a), V(*b)
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return _len(p - a - t[..., None] * ab) - (ra + (rb - ra) * t)


def union(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def cut(a, b, k):
    """a minus b"""
    return -union(-a, b, k)


def head(p, ears=True):
    p = np.asarray(p, float)
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])  # symmetric
    d = ellipsoid(q, (0, 4.0, -1.4), (7.4, 8.3, 9.4))                       # cranium
    d = union(d, ellipsoid(q, (0, 3.6, 2.2), (6.3, 6.6, 6.6)), 2.0)         # forehead
    d = union(d, ellipsoid(q, (0, -3.6, 2.4), (5.6, 6.2, 5.9)), 2.5)        # face
    d = union(d, capsule(q, (5.0, -4.6, 0.2), (1.0, -9.0, 6.0), 1.2, 1.3), 2.4)   # jaw
    d = union(d, ellipsoid(q, (0, -8.9, 6.5), (1.8, 1.5, 1.8)), 1.8)        # chin
    d = union(d, ellipsoid(q, (4.0, -1.9, 4.8), (1.9, 1.5, 2.1)), 2.2)      # cheekbone
    d = union(d, capsule(q, (0.8, 2.3, 8.1), (4.6, 2.4, 6.2), 0.6, 0.55), 1.6)    # brow
    d = cut(d, ellipsoid(q, (3.1, 0.5, 9.3), (2.0, 1.35, 2.3)), 1.1)        # eye socket
    d = union(d, ellipsoid(q, (3.1, 0.35, 6.1), (1.55, 1.25, 1.4)), 0.35)   # closed eye
    d = union(d, capsule(q, (0, 1.6, 8.0), (0, -2.6, 10.0), 0.55, 0.85), 0.9)     # nose
    d = union(d, ellipsoid(q, (0.85, -3.0, 9.1), (0.8, 0.65, 0.95)), 0.5)   # nostril wing
    d = union(d, ellipsoid(q, (0, -5.6, 7.6), (2.7, 1.9, 1.5)), 1.2)        # mouth area
    d = union(d, ellipsoid(q, (0.5, -5.1, 8.75), (1.5, 0.42, 0.5)), 0.35)  # upper lip
    d = union(d, ellipsoid(q, (0, -6.0, 8.65), (1.5, 0.5, 0.55)), 0.25)    # lower lip
    d = union(d, capsule(q, (0, -6.0, -2.0), (0, -16, -3.0), 4.5, 4.9), 2.8)      # neck
    d = union(d, ellipsoid(q, (0, -20.0, -3.0), (13, 5.0, 6.0)), 3.5)       # shoulders
    if not ears:  # smooth bump, so hair passes over the ear instead of following it
        d = union(d, ellipsoid(q, (7.0, -0.9, -0.9), (1.2, 3.0, 2.2)), 2.0)
        return d
    # ear: tilted flat dish
    e = q - V(7.35, -0.9, -0.9)
    a, b = np.radians(-22), np.radians(-14)
    ex, ez = e[..., 0] * np.cos(a) + e[..., 2] * np.sin(a), -e[..., 0] * np.sin(a) + e[..., 2] * np.cos(a)
    ey, ez = e[..., 1] * np.cos(b) - ez * np.sin(b), e[..., 1] * np.sin(b) + ez * np.cos(b)
    e = np.stack([ex, ey, ez], -1)
    ear = ellipsoid(e, (0.35, 0, -0.3), (0.7, 2.8, 1.65))
    ear = cut(ear, ellipsoid(e, (1.15, 0.35, -0.2), (0.75, 1.9, 1.0)), 0.3)
    d = union(d, ear, 0.45)
    return np.maximum(d, -15.5 - p[..., 1])  # flat base


def normal(p, f=head, e=0.05):
    p = np.asarray(p, float)
    g = np.stack([f(p + V(*o)) - f(p - V(*o)) for o in ((e, 0, 0), (0, e, 0), (0, 0, e))], -1)
    return g / np.maximum(_len(g)[..., None], 1e-9)


# Hairline: lowest hair height by angle around the head (0 = face, 90 = ear, 180 = nape)
HAIRLINE = ((0, 35, 52, 62, 70, 78, 84, 108, 120, 150, 180), (9.6, 8.8, 5.6, 2.5, -1.2, -1.2, 2.6, 2.6, -2.5, -5.0, -5.5))


def angle(p):
    p = np.asarray(p, float)
    return np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2] + 1.2))


def hairline(theta):
    return np.interp(theta, *HAIRLINE)
