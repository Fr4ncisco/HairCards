"""Average head of Google's GNM model (Apache 2.0, https://github.com/google/GNM), in centimetres. X right, Y up, Z forward.
Reads gnm_head.npz of https://huggingface.co/google/gnm-v4 from GNM's cache, or from the path in GNM_HEAD."""
import collections, os
import numpy as np

SOURCE = os.environ.get('GNM_HEAD') or os.path.expanduser('~/.cache/gnm/models/v4_0/gnm_head.npz')
OFFSET = np.array([0.0, -28.4, -4.2])  # puts the centre of the skull near the origin


def load():
    """Vertices, triangles of the outer skin, of the eyes and of the inside of the mouth, and which vertices are ears."""
    z = np.load(SOURCE)
    P = z['template_vertex_positions'].astype(float) * 100 + OFFSET
    group = dict(zip(z['vertex_group_names'].tolist(), z['vertex_groups'] > 0.5))
    T = z['triangles'].astype(int)
    part = lambda name: T[group[name][T].all(1)]
    return P, part('skin_exterior'), part('eye_exteriors'), T[(group['skin_exterior'] | group['mouth_sock'])[T].all(1) & ~group['skin_exterior'][T].all(1)], group['ears']


def close(P, T, keep=lambda centre: False):
    """Fills the holes of a mesh with fans, except the ones `keep` accepts."""
    once = collections.Counter(tuple(sorted(e)) for t in T.tolist() for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])))
    after = {b: a for t in T.tolist() for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])) if once[tuple(sorted((a, b)))] == 1}
    P, T = [P], [T]
    size = len(P[0])
    while after:
        first, at = after.popitem()
        loop = [first]
        while at != first:
            loop.append(at)
            at = after.pop(at)
        centre = P[0][loop].mean(0)
        if keep(centre):
            continue
        P.append(centre[None])
        T.append(np.array([[a, b, size] for a, b in zip(loop, loop[1:] + loop[:1])]))
        size += 1
    return np.vstack(P), np.vstack(T)


def without_ears(P, T, ears):
    """Replaces the ears with the smoothest surface that fits the skin around them."""
    near = collections.defaultdict(set)
    for a, b, c in T.tolist():
        near[a] |= {b, c}; near[b] |= {a, c}; near[c] |= {a, b}
    free = set(np.nonzero(ears)[0].tolist())
    for _ in range(2):
        free |= {n for v in free for n in near[v]}
    free = sorted(v for v in free if v in near)
    row = {v: i for i, v in enumerate(free)}
    A, B = np.zeros((len(free), len(free))), np.zeros((len(free), 3))
    for v, i in row.items():
        A[i, i] = len(near[v])
        for n in near[v]:
            if n in row: A[i, row[n]] -= 1
            else: B[i] += P[n]
    out = P.copy()
    out[free] = np.linalg.solve(A, B)
    return out
