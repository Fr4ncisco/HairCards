"""Lays the strips of both hairstyles over the head and writes src/assets/hairstyles.json.
Run: blender -b --factory-startup -P tools/build_hair.py   (only needs numpy)"""
import json, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from head_sdf import V, angle, hairline, head, normal

body = lambda p: head(p, ears=False)
C = V(0, 4.0, -1.2)


def lift(p, off, stick):
    """Moves a point to `off` cm from the skin. Without stick, only when it is closer than that."""
    p = V(*p)
    for _ in range(8):
        d = float(body(p))
        if stick or d < off:
            p = p + normal(p, body) * (off - d)
    return p


def around(theta, elev, off):
    """Point over the scalp seen from the centre of the skull."""
    t, e = np.radians(theta), np.radians(elev)
    return lift(C + V(np.sin(t) * np.cos(e), np.sin(e), np.cos(t) * np.cos(e)) * 9.0, off, True)


def catmull(P, u):
    n = len(P)
    k = np.minimum(u.astype(int), n - 2)
    f = (u - k)[:, None]
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    a, b, c, d = (Q[k + i] for i in range(4))
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


def strip(layer, pts, width, gap=0.15):
    """Finishes a strip: even spacing, no part under the skin, outward normals."""
    P = np.array(pts)
    fine = catmull(P, np.linspace(0, len(P) - 1, 80))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))]
    P = np.stack([np.interp(np.linspace(0, s[-1], 6), s, fine[:, i]) for i in range(3)], -1)
    for _ in range(12):
        u = np.linspace(0, 5, 41)
        d = body(catmull(P, u))
        if d.min() >= gap - 0.02:
            break
        for i in range(6):
            near = np.abs(u - i) <= 0.6
            need = gap - d[near].min()
            if need > 0:
                P[i] += normal(P[i], body) * need
    N = normal(P, body)
    # hanging hair faces away from the head, not along the noisy neck gradient
    away = P - V(0, 0, -1.5)
    away[:, 1] = 0
    away /= np.maximum(np.linalg.norm(away, axis=1)[:, None], 1e-6)
    k = np.clip((body(P) - 1.0) / 2.0, 0, 1)[:, None]
    N = N * (1 - k) + away * k
    N /= np.linalg.norm(N, axis=1)[:, None]
    return {'layer': layer, 'width': round(float(width), 2), 'points': np.round(P, 3).tolist(), 'normals': np.round(N, 3).tolist()}


rng = np.random.default_rng(7)
jit = lambda a: float(rng.uniform(-a, a))


def female():
    out = []
    part = -1.8

    def fall(layer, theta, off, tip, width):
        t = np.radians(theta)
        d = V(np.sin(t), 0, np.cos(t))
        root = lift((part * (0.5 + 0.5 * np.cos(t)) + d[0] * 0.4, 12, 4.6 * np.cos(t) - 0.6), off * 0.6, True)
        a, b, c = around(theta, 58, off), around(theta, 30, off), around(theta, 4, off + 0.1)
        h = c * [1, 0, 1]
        e = lift(h * 0.99 + V(0, -4.0, 0), off, False)
        f = lift(h * [0.9, 0, 0.9] + V(0, tip, 0), off, False)
        out.append(strip(layer, [root, a, b, c, e, f], width))

    for th in np.linspace(62, 298, 13):
        fall(0, th, 0.35, -10.0 + jit(0.4), 5.4)
    for th in np.linspace(56, 304, 12):
        fall(1, th, 0.85 + jit(0.1), -9.0 + jit(0.8), 4.4)
    # dense base under the fringe, on both sides of the parting
    for i in range(5):
        z, k = 5.8 - i * 1.3, i / 4
        out.append(strip(0, [
            lift((part - 0.3, 11, z), 0.25, True), lift((0.8, 11, z + 0.5), 0.35, True), lift((3.4, 9.6, z + 0.1), 0.35, True),
            lift((5.8, 7.0, z - 0.7), 0.35, True), lift((7.2, 3.4, z - 1.4), 0.35, True), lift((7.8, -1.0, z - 1.8), 0.35, False)], 3.8))
    for i in range(3):
        z = 5.4 - i * 1.6
        out.append(strip(0, [
            lift((part + 0.3, 11, z), 0.25, True), lift((-3.6, 9.6, z + 0.1), 0.35, True), lift((-5.8, 7.0, z - 0.5), 0.35, True),
            lift((-7.2, 3.4, z - 1.2), 0.35, True), lift((-7.8, -1.0, z - 1.6), 0.35, False)], 3.8))
    # fringe: from the parting across the forehead, then down in front of the ear
    for i in range(6):
        z, off, k = 6.6 - i * 0.75, 0.45 + i * 0.13, i / 5
        out.append(strip(1, [
            lift((part, 11, z), 0.3, True), lift((0.4 + k * 0.4, 8.6 + k * 2.0, 8.6 - k), off + 0.35, True),
            lift((3.3 + k, 5.0 + k * 3.6, 7.6 - k), off + 0.35, True), lift((5.9 + k * 0.6, 1.9 + k * 3.2, 5.8 - k), off + 0.25, True),
            lift((7.4, -1.2 + k * 1.6, 4.4 - k * 0.8), off, False), lift((7.7, -4.4 + k * 0.4, 3.9 - k * 0.8), off, False)], 3.7))
    for i in range(3):
        z, off = 6.2 - i * 0.9, 0.5 + i * 0.15
        out.append(strip(1, [
            lift((part, 11, z), 0.3, True), lift((-3.8, 9.0, z + 0.5), off + 0.2, True), lift((-6.0, 5.4, 5.4 - i * 0.6), off + 0.2, True),
            lift((-7.5, 1.0, 4.4 - i * 0.6), off, False), lift((-7.7, -4.2, 3.8 - i * 0.6), off, False)], 3.5))
    for th in (75, 130, 180, 230, 285):
        fall(2, th, 1.2, -9.6 + jit(1.0), 3.6)
    return out


def male():
    out = []
    part = 3.4

    def side(layer, theta, top, drop, off, width):
        """Short hair running down and back, ending near the hairline."""
        th = theta if theta <= 180 else 360 - theta
        sgn = 1 if theta <= 180 else -1
        end = hairline(th) + drop
        back = 16 * np.clip((180 - th) / 60, 0, 1) if th > 100 else 5
        P = []
        for t in np.linspace(0, 1, 5):
            y = top + (end - top) * t
            a = np.radians((th + back * (t - 0.6)) * sgn)
            r = 9.0 * np.sqrt(max(0.05, 1 - ((y - 4) / 9.5) ** 2)) if y > 4 else 8.5
            P.append(lift((np.sin(a) * r, y, np.cos(a) * r - 1.2), off * (1 - 0.6 * t), True))
        out.append(strip(layer, P, width, 0.08))

    angles = (61, 71, 92, 115, 135, 157, 180, 203, 225, 245, 268, 289, 299)
    for th in angles:
        back = min(th, 360 - th) > 105
        side(0, th, hairline(min(th, 360 - th)) + 6.5, -1.4 if back else -0.2, 0.3, 2.8 if min(th, 360 - th) < 90 else 5.2)
    for th in angles:
        side(0, th, 10.2, 3.2, 0.5, 5.4)

    def top(layer, z, shift, high, width):
        """From the parting over the crown to the other side."""
        xs = (part, 1.6, -0.8, -3.4, -5.6, -7.0)
        ys = (11, 12, 12, 11, 8.6, 5.6)
        lifts = (0.25, high * 0.8, high, high * 0.85, high * 0.5, 0.35)
        out.append(strip(layer, [lift((x, y, z + shift * (i / 5) ** 0.8 * -1), o, True) for i, (x, y, o) in enumerate(zip(xs, ys, lifts))], width))

    for i, z in enumerate(np.linspace(6.6, -7.0, 8)):
        top(0, z, 1.6, (0.45, 0.9, 1.3, 1.3, 1.1, 0.9, 0.8, 0.7)[i], 3.6)
    for i, z in enumerate(np.linspace(7.0, -6.0, 8)):
        top(1, z, 2.6, (0.8, 1.5, 1.9, 1.8, 1.5, 1.3, 1.1, 1.0)[i], 3.0)
    for z in np.linspace(5.8, -5.5, 5):  # near side of the parting
        out.append(strip(1, [lift((part, 11, z), 0.3, True), lift((5.2, 9.4, z - 0.4), 0.8, True), lift((6.6, 7.0, z - 1.0), 0.8, True), lift((7.4, 4.4, z - 1.6), 0.5, True)], 4.2))
    return out


def bare(strips):
    """Points of the scalp that no strip passes over."""
    g = [(t, e) for e in np.arange(-60, 90, 4) for t in np.arange(-180, 180, 4 / max(0.15, np.cos(np.radians(e))))]
    Q = np.array([C + V(np.sin(t) * np.cos(e), np.sin(e), np.cos(t) * np.cos(e)) * 9.0 for t, e in np.radians(g)])
    for _ in range(6):
        Q = Q - normal(Q, body) * body(Q)[:, None]
    a = angle(Q)
    Q = Q[Q[:, 1] > hairline(a) + np.where(a > 95, 2.0, 0.6)]
    hit = np.zeros(len(Q), int)
    for s in strips:
        P, N = np.array(s['points']), np.array(s['normals'])
        u = np.linspace(0, 5, 61)
        c = catmull(P, u)
        tan = np.gradient(c, axis=0)
        step = np.linalg.norm(tan, axis=1)
        tan /= step[:, None]
        n = catmull(N, u)
        side = np.cross(n, tan)
        side /= np.linalg.norm(side, axis=1)[:, None]
        d = Q[:, None] - c[None]
        # the outer edge of a card is mostly transparent, so only its middle counts
        over = (np.abs((d * side).sum(-1)) < s['width'] * 0.4) & (np.abs((d * tan).sum(-1)) < step * 0.8) & (np.linalg.norm(d, axis=-1) < 5)
        hit += over.any(1)
    return Q, hit


styles = {k: {'strips': f()} for k, f in (('female', female), ('male', male))}
path = os.path.join(HERE, '..', 'src', 'assets', 'hairstyles.json')
json.dump(styles, open(path, 'w'), separators=(',', ':'))
for k, s in styles.items():
    d = [body(catmull(np.array(x['points']), np.linspace(0, 5, 41))).min() for x in s['strips']]
    print('HAIR', k, len(s['strips']), 'strips, closest to skin', round(min(d), 2), 'cm')
    Q, hit = bare(s['strips'])
    print('HAIR   bare scalp points', (hit == 0).sum(), 'of', len(Q), 'single cover', (hit == 1).sum(), np.round(Q[hit == 0][:14], 1).tolist())
