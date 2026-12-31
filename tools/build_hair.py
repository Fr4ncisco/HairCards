"""Lays the strips of both hairstyles over the head and writes src/assets/hairstyles.json.
Run: blender -b --factory-startup -P tools/build_hair.py   (only needs numpy)"""
import json, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from head_sdf import V, angle, hairline, head, normal

body = head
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


def settle(P, N, width):
    """Tilts and lifts a strip until its edges, bent as the default cards are, stay out of the skin."""
    half, cup, u = width / 2, np.radians(30), np.linspace(0, 5, 41)
    out, drop = half / (cup / 2) * np.sin(cup / 2), half / (cup / 2) * (1 - np.cos(cup / 2))
    for i in range(30):
        c, n = catmull(P, u), catmull(N, u)
        tan = np.gradient(c, axis=0)
        tan /= np.linalg.norm(tan, axis=1)[:, None]
        side = np.cross(n, tan)
        side /= np.linalg.norm(side, axis=1)[:, None]
        n = np.cross(tan, side)
        left, right = (body(c + side * k * out - n * drop) for k in (-1, 1))
        low = np.minimum(np.minimum(left, right), body(c))
        if low.min() > 0.03:
            break
        for k in range(6):
            near = (np.abs(u - k) <= 0.6) & (low < 0.05)
            if not near.any():
                continue
            j = np.nonzero(near)[0][low[near].argmin()]
            if i < 12:  # first level both edges with the skin
                a = np.clip((left[j] - right[j]) / (2 * out), -0.15, 0.15)
                N[k] = N[k] * np.cos(a) - side[j] * np.sin(a)
                N[k] /= np.linalg.norm(N[k])
            else:
                P[k] = P[k] + N[k] * max(0.0, 0.06 - low[j]) * 0.8
    return P, N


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
    P, N = settle(P, N, width)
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


def scalp_points():
    g = [(t, e) for e in np.arange(-60, 90, 4) for t in np.arange(-180, 180, 4 / max(0.15, np.cos(np.radians(e))))]
    Q = np.array([C + V(np.sin(t) * np.cos(e), np.sin(e), np.cos(t) * np.cos(e)) * 9.0 for t, e in np.radians(g)])
    for _ in range(6):
        Q = Q - normal(Q, body) * body(Q)[:, None]
    a = angle(Q)
    return Q[Q[:, 1] > hairline(a) + np.where(a > 95, 2.0, 0.6)]


def covers(s, Q):
    """Which points lie under a strip, for the worst case: narrow strips with pointed tips."""
    P, N = np.array(s['points']), np.array(s['normals'])
    u = np.linspace(0, 5, 61)
    c = catmull(P, u)
    tan = np.gradient(c, axis=0)
    step = np.linalg.norm(tan, axis=1)
    tan /= step[:, None]
    side = np.cross(catmull(N, u), tan)
    side /= np.linalg.norm(side, axis=1)[:, None]
    tip = np.where(u > 2.5, np.clip(1 - (u - 2.5) / 2.5, 0, 1) ** 0.8, 1)
    d = Q[:, None] - c[None]
    # the outer edge of a card is mostly transparent, so only its middle counts
    over = (np.abs((d * side).sum(-1)) < s['width'] * 0.36 * tip) & (np.abs((d * tan).sum(-1)) < step * 0.8) & (np.linalg.norm(d, axis=-1) < 5)
    return over.any(1)


def bare(strips):
    """Scalp points and how many strips pass over each."""
    Q = scalp_points()
    return Q, sum(covers(s, Q).astype(int) for s in strips)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


PART = 3.4


def comb(P):
    """Combing direction: away from the parting, turning back over the sides and down at the nape."""
    x, y, z = P.T
    away = np.where(x > PART, 1.0, -1.0)
    s = np.abs(x - PART)
    lateral = away * smooth(z, -7, -1) - 0.02 * x * smooth(z, -4, -8)
    back = 0.3 + 0.9 * np.minimum(1, s / 7) + 0.7 * smooth(z, 3, -5)
    down = 1.3 * smooth(y, 10, 4)
    D = np.stack([lateral, -down, -back], -1)
    n = normal(P, body)
    D -= n * (D * n).sum(-1)[:, None]
    return D / np.linalg.norm(D, axis=1)[:, None], n


def trace(P, turn, sign=1, steps=40, h=0.35):
    """Follows the combing direction over the skin. `turn` is the angle of each path in degrees at every step."""
    out = [P]
    for i in range(steps):
        D, n = comb(P)
        a = np.radians(turn[:, min(i, turn.shape[1] - 1)])[:, None]
        D = D * np.cos(a) + np.cross(n, D) * np.sin(a)
        P = P + D * h * sign
        P = P - normal(P, body) * body(P)[:, None]
        out.append(P)
    return np.stack(out, 1)


def locks(roots, layer, length, width, bend, off):
    """Strips from the given roots. Every one gets its own angle, bend, length and width."""
    n = len(roots)
    t = np.linspace(-1, 1, 41)[None]
    turn = rng.uniform(-bend, bend, (n, 1)) + rng.uniform(-bend, bend, (n, 1)) * t
    paths = trace(roots, turn)
    a = angle(paths.reshape(-1, 3))
    limit = (hairline(a) - np.where(a > 105, 1.3, 0.7)).reshape(n, -1)
    out = []
    for path, lim in zip(paths, limit):
        p0 = path[0]
        cm = length * (1 + 0.5 * smooth(p0[1], 7, 11) * (p0[0] < PART)) * rng.uniform(0.8, 1.2)
        k = min(int(cm / 0.35), 40)
        low = np.nonzero(path[:, 1] < lim + jit(0.5))[0]
        if len(low):
            k = min(k, low[0])
        if k < 8:
            continue
        path = path[:k + 1]
        u = np.linspace(0, 1, len(path))
        # the top stands up, more at the front and on the wide side of the parting
        puff = 1.1 * smooth(path[:, 1], 7.5, 11) * smooth(path[:, 2], -8, 4) * np.where(p0[0] < PART, 1, 0.4)
        o = 0.12 + (off + jit(0.12)) * u ** 0.6 + puff * np.sin(np.pi * np.minimum(u * 0.75 + 0.02, 1)) * rng.uniform(0.8, 1.2)
        path = path + normal(path, body) * o[:, None]
        out.append(strip(layer, path[np.linspace(0, len(path) - 1, 6).round().astype(int)], width * rng.uniform(0.8, 1.15), 0.08))
    return out


def male():
    Q = scalp_points()
    still = np.zeros((len(Q), 1))
    # possible roots: a little upstream of every scalp point
    S = Q[::3]
    up = trace(S, still[::3], -1, 12)
    roots = up[np.arange(len(S)), rng.integers(1, 12, len(S))]
    a = angle(roots)
    roots = np.where((roots[:, 1] > hairline(a) + np.where(a < 95, 0.45, -0.1))[:, None], roots, S)
    pool = locks(roots, 0, 7.0, 4.6, 9, 0.4)
    hits = np.array([covers(s, Q) for s in pool])
    # base along the parting, where the hair of both sides separates
    out = [strip(0, [lift((x, 12, z), 0.12 + 0.15 * i / 5, True) for i, z in enumerate(np.linspace(a, a - 6.5, 6))], 3.6, 0.08)
           for x, a in ((PART - 0.5, 7.2), (PART + 0.6, 6.6), (PART, 3.0))]
    left = 2 - sum(covers(s, Q).astype(int) for s in out)  # every point under two strips
    while (left > 0).any() and len(out) < 62:
        gain = (hits * np.where(left == 2, 1.0, 0.35) * (left > 0)).sum(1)
        i = int(gain.argmax())
        if gain[i] < 1:
            break
        out.append(pool[i])
        left = left - hits[i]
        hits[i] = False
    # fine locks along the front hairline hide the square roots of the wide ones
    edge = []
    for th in np.radians(np.arange(-88, 89, 5.5)):
        ys = np.linspace(-6, 12, 91)
        R = np.stack([np.sin(th) * 9 + 0 * ys, ys, np.cos(th) * 9 + C[2] + 0 * ys], -1)
        for _ in range(8):
            R = R - normal(R, body) * body(R)[:, None]
        gap = np.abs(R[:, 1] - hairline(angle(R)) - rng.uniform(-0.35, 0.3))
        edge.append(R[gap.argmin()])
    out += locks(np.array(edge), 1, 4.0, 1.7, 14, 0.3)
    # loose locks on top, with more freedom
    pick = Q[(Q[:, 1] > 7) & (np.abs(Q[:, 0] - PART) > 0.5)]
    out += locks(pick[rng.choice(len(pick), 16, replace=False)], 1, 7.5, 2.8, 18, 0.8)
    pick = Q[Q[:, 1] > 5]
    out += locks(pick[rng.choice(len(pick), 8, replace=False)], 2, 7.0, 2.6, 24, 1.1)
    return out


styles = {k: {'strips': f()} for k, f in (('female', female), ('male', male))}
path = os.path.join(HERE, '..', 'src', 'assets', 'hairstyles.json')
json.dump(styles, open(path, 'w'), separators=(',', ':'))
for k, s in styles.items():
    d = [body(catmull(np.array(x['points']), np.linspace(0, 5, 41))).min() for x in s['strips']]
    edge = []
    for x in s['strips']:
        P, N, u = np.array(x['points']), np.array(x['normals']), np.linspace(0, 5, 41)
        c, n = catmull(P, u), catmull(N, u)
        side = np.cross(n, np.gradient(c, axis=0))
        side /= np.linalg.norm(side, axis=1)[:, None]
        edge.append(min(body(c + side * e * x['width'] / 2).min() for e in (-1, 1)))
    print('HAIR', k, 'edges under the skin', sum(e < -0.1 for e in edge), 'deepest', round(min(edge), 2))
    print('HAIR', k, len(s['strips']), 'strips, closest to skin', round(min(d), 2), 'cm')
    Q, hit = bare(s['strips'])
    print('HAIR   bare scalp points', (hit == 0).sum(), 'of', len(Q), 'single cover', (hit == 1).sum(), np.round(Q[hit == 0][:14], 1).tolist())
