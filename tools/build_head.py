"""Builds src/assets/head.bin. Run: blender -b --factory-startup -P tools/build_head.py [-- preview.png]"""
import os, struct, sys
import bpy, numpy as np
import openvdb as vdb

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from head_sdf import angle, ellipsoid, hairline, head, normal

STEP, TRIS = 0.22, 9000
lo, hi = np.array([-15.0, -16.5, -14.0]), np.array([15.0, 14.0, 13.0])
n = np.ceil((hi - lo) / STEP).astype(int)
axes = [lo[i] + np.arange(n[i]) * STEP for i in range(3)]
grid = vdb.FloatGrid(background=3.0)
grid.copyFromArray(np.clip(head(np.stack(np.meshgrid(*axes, indexing='ij'), -1)), -3, 3).astype(np.float32))
pts, tris, quads = grid.convertToPolygons(isovalue=0.0, adaptivity=0.0)
pts = pts * STEP + lo

bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('Head')
me.from_pydata(pts.tolist(), [], [q[::-1] for q in quads.tolist()] + [t[::-1] for t in tris.tolist()])
ob = bpy.data.objects.new('Head', me)
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob
m = ob.modifiers.new('d', 'TRIANGULATE')
m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = TRIS / (len(quads) * 2); m.use_symmetry = True
ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
P = np.array([v.co[:] for v in ev.vertices])
P[P[:, 1] < -15.2, 1] = -15.5  # clean base edge
ev.calc_loop_triangles()
T = np.array([t.vertices[:] for t in ev.loop_triangles])
N = normal(np.stack([P[:, 0], np.maximum(P[:, 1], -14.9), P[:, 2]], -1))
face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
if (face * N[T].mean(1)).sum() < 0:
    T = T[:, ::-1]
out = os.path.join(HERE, '..', 'src', 'assets', 'head.bin')
os.makedirs(os.path.dirname(out), exist_ok=True)
C = P[T].mean(1)
ear = ellipsoid(np.abs(C) * [1, 0, 0] + C * [0, 1, 1], (8.0, -0.9, -0.9), (1.3, 3.1, 2.3)) < 0
scalp = (C[:, 1] > hairline(angle(C)) + np.where(angle(C) > 95, 2.0, 0.4)) & ~ear
with open(out, 'wb') as f:  # counts, positions (m), normals, indices, scalp flag per triangle
    f.write(struct.pack('<II', len(P), T.size))
    f.write((P / 100).astype('<f4').tobytes()); f.write(N.astype('<f4').tobytes()); f.write(T.astype('<u2').tobytes()); f.write(scalp.astype('u1').tobytes())
print('HEAD verts', len(P), 'tris', len(T), 'bytes', os.path.getsize(out))
