"""Builds src/assets/head.bin from the GNM head. Run: blender -b --factory-startup -P tools/build_head.py"""
import os, struct, sys
import bmesh, bpy, numpy as np
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gnm_head import close, load
from head_sdf import angle, hairline

TRIS, BASE = 12000, -12.2
P, skin, eyes, mouth, ears = load()
P, skin = close(P, np.vstack([skin, mouth]), keep=lambda c: 1 < c[1] < 2.5 or c[1] < -14)  # eyes and shoulders stay open
T = np.vstack([skin, eyes])


def smooth_normals(P, T):
    face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    N = np.zeros_like(P)
    for i in range(3):
        np.add.at(N, T[:, i], face)
    return N / np.maximum(np.linalg.norm(N, axis=1)[:, None], 1e-12)


full, fullT, fullN = P, T, smooth_normals(P, T)
tree = BVHTree.FromPolygons(full.tolist(), fullT.tolist())
ear_tree = BVHTree.FromPolygons(full.tolist(), skin[np.append(ears, np.zeros(len(P) - len(ears), bool))[skin].all(1)].tolist())


def normal_at(p):
    """Normal of the full mesh, so the light one shades the same."""
    at, _, i, _ = tree.find_nearest(p)
    a, b, c = full[fullT[i]]
    w = np.linalg.lstsq(np.stack([a, b, c], 1), np.array(at), rcond=None)[0]
    n = np.clip(w, 0, 1) @ fullN[fullT[i]]
    return n / np.linalg.norm(n)


bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('Head')
me.from_pydata(P.tolist(), [], T.tolist())
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, BASE, 0), plane_no=(0, -1, 0), clear_outer=True)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
bmesh.ops.triangulate(bm, faces=bm.faces[:])
bm.to_mesh(me)
ob = bpy.data.objects.new('Head', me)
bpy.context.scene.collection.objects.link(ob)
# the lips and eyelids keep every vertex: simplified, their edges look torn
fine = ob.vertex_groups.new(name='fine')
fine.add([v.index for v in me.vertices if v.co.z > 5 and abs(v.co.x) < 5 and (-6.8 < v.co.y < -3.6 or 0.6 < v.co.y < 2.8)], 1, 'REPLACE')
m = ob.modifiers.new('d', 'DECIMATE')
m.vertex_group, m.invert_vertex_group = 'fine', True
m.ratio, m.use_symmetry = TRIS / len(me.polygons), True
ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
ev.calc_loop_triangles()
P = [np.array(v.co[:]) for v in ev.vertices]
T = [tuple(t.vertices) for t in ev.loop_triangles]


def scalp_height(p):
    """Above 0 where hair grows."""
    if ear_tree.find_nearest(p)[3] < 0.05:
        return -1.0
    a = angle(p)
    return p[1] - hairline(a) - np.interp(a, (80, 115), (0.4, 2.0))


# triangles are cut along the hairline, so it is a clean line
S = [scalp_height(p) for p in P]
S = [1e-3 if abs(s) < 1e-3 else s for s in S]
cuts, tris, scalp = {}, [], []
def cut(a, b):
    key = (min(a, b), max(a, b))
    if key not in cuts:
        cuts[key] = len(P)
        P.append(P[a] + (P[b] - P[a]) * S[a] / (S[a] - S[b]))
    return cuts[key]
for t in T:
    up = [S[v] > 0 for v in t]
    if all(up) or not any(up):
        tris.append(t); scalp.append(up[0]); continue
    k = up.index(sum(up) == 1)  # the vertex alone on its side
    a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
    ab, ca = cut(a, b), cut(c, a)
    tris += [(a, ab, ca), (ab, b, c), (ab, c, ca)]
    scalp += [up[k], not up[k], not up[k]]
N = [normal_at(p) for p in P]

# flat base with its own vertices
edges = {(a, b) for t in tris for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}
rim = [(a, b) for a, b in edges if (b, a) not in edges and P[a][1] < BASE + 0.05 and P[b][1] < BASE + 0.05]
twin = {}
for v in {v for e in rim for v in e}:
    twin[v] = len(P); P.append(P[v]); N.append(np.array([0.0, -1.0, 0.0]))
centre = len(P)
P.append(np.mean([P[v] for v in twin], 0)); N.append(np.array([0.0, -1.0, 0.0]))
tris += [(twin[b], twin[a], centre) for a, b in rim]
scalp += [False] * len(rim)

P, N, T, scalp = np.array(P), np.array(N), np.array(tris), np.array(scalp)
face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
print('HEAD wrong side', int(((face * N[T].mean(1)).sum(1) < 0).sum()), 'base', len(rim))
with open(os.path.join(HERE, '..', 'src', 'assets', 'head.bin'), 'wb') as f:  # counts, positions (m), normals, indices, scalp flag per triangle
    f.write(struct.pack('<II', len(P), T.size))
    f.write((P / 100).astype('<f4').tobytes()); f.write(N.astype('<f4').tobytes()); f.write(T.astype('<u2').tobytes()); f.write(scalp.astype('u1').tobytes())
    print('HEAD verts', len(P), 'tris', len(T), 'scalp', int(scalp.sum()), 'bytes', f.tell())
