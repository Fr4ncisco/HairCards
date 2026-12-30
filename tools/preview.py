"""Renders head.bin and, when present, a hairstyle as plain strips. blender -b -P tools/preview.py -- out.png [style]"""
import json, os, struct, sys
import bpy, numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, '..', 'src', 'assets')
args = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def add(name, P, F, col, N=None):
    me = bpy.data.meshes.new(name); me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], F); me.shade_smooth()
    if N is not None: me.normals_split_custom_set_from_vertices([(p[0], -p[2], p[1]) for p in N])
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (*col, 1); me.materials.append(m)
b = open(os.path.join(A, 'head.bin'), 'rb').read(); nv, ni = struct.unpack('<II', b[:8])
P = np.frombuffer(b, '<f4', nv * 3, 8).reshape(-1, 3) * 100; N = np.frombuffer(b, '<f4', nv * 3, 8 + nv * 12).reshape(-1, 3); T = np.frombuffer(b, '<u2', ni, 8 + nv * 24).reshape(-1, 3)
add('head', P.tolist(), T.tolist(), (.55, .55, .55), N.tolist())
if len(args) > 1:
    from colorsys import hsv_to_rgb
    for i, s in enumerate(json.load(open(os.path.join(A, 'hairstyles.json')))[args[1]]['strips']):
        C, Nn = np.array(s['points']), np.array(s['normals']); n = len(C); V = []; w = s['width']
        t = np.linspace(0, n - 1, 13)
        def cat(X, u):
            k = min(int(u), n - 2); f = u - k; g = lambda j: X[j] if 0 <= j < n else (2 * X[0] - X[1] if j < 0 else 2 * X[-1] - X[-2]); a, b_, c, d = g(k - 1), g(k), g(k + 1), g(k + 2)
            return .5 * (2 * b_ + (c - a) * f + (2 * a - 5 * b_ + 4 * c - d) * f * f + (3 * b_ - a - 3 * c + d) * f ** 3)
        for u in t:
            c = cat(C, u); tan = cat(C, min(n - 1, u + .05)) - cat(C, max(0, u - .05)); nn = cat(Nn, u); side = np.cross(tan, nn); side /= np.linalg.norm(side); nn = np.cross(side, tan); nn /= np.linalg.norm(nn)
            tw = w * (1 if u < (n - 1) * .6 else max(.1, 1 - (u / (n - 1) - .6) / .4) ** .7) if s['layer'] else w
            for a in (-1, 0, 1): V.append(c + side * a * tw / 2 - nn * abs(a) * tw * .07)
        F = [(r * 3 + j, r * 3 + j + 1, r * 3 + j + 4, r * 3 + j + 3) for r in range(12) for j in range(2)]
        add(f's{i}', V, F, hsv_to_rgb(.07 + .02 * (i % 3), .5, [.12, .25, .45][s['layer']]))
for e, rot in ((3.5, (55, 0, 35)), (1.2, (70, 0, -60)), (1.5, (60, 0, 180))):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; lo = bpy.data.objects.new('s', l); lo.rotation_euler = [np.radians(x) for x in rot]; sc.collection.objects.link(lo)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.12, .12, .13, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 6; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = 480; sc.render.resolution_y = 520; sc.render.use_persistent_data = True
cam = bpy.data.cameras.new('c'); cam.lens = 70; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 1000
ims = []
for k, (x, y, z) in enumerate(((0, 2, 1), (.75, 5, .75), (1, 2, 0), (-.8, 6, .6), (.35, 6, -1), (0, 62, 45))):
    d = Vector((x, -z, 0)).normalized() * 72 if k < 5 else Vector((10, -45, 0))
    co.location = Vector((0, 0, y)) + d; co.rotation_euler = (Vector((0, 0, -1)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    f = args[0] + f'.{k}.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f); a = np.empty(480 * 520 * 4, np.float32); im.pixels.foreach_get(a); ims.append(a.reshape(520, 480, 4)); os.remove(f)
sheet = np.vstack([np.hstack(ims[3:]), np.hstack(ims[:3])]); im = bpy.data.images.new('s', 1440, 1040); im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = args[0]; im.file_format = 'PNG'; im.save()
