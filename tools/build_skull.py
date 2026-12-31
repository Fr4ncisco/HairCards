"""Writes src/assets/skull.bin: distance to the skin, without ears, on a grid. The app uses it to keep edited hair outside.
Run: blender -b --factory-startup -P tools/build_skull.py   (only needs numpy)

Layout: 3 uint32 sizes (x, y, z), 4 float32 (origin x, y, z and cell size, in cm), then int16 distances in 1/500 cm, x fastest."""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from head_sdf import head

LOW, HIGH, CELL = np.array([-14.0, -16.0, -17.0]), np.array([14.0, 17.5, 16.0]), 0.8
axes = [np.arange(a, b + CELL, CELL) for a, b in zip(LOW, HIGH)]
z, y, x = np.meshgrid(axes[2], axes[1], axes[0], indexing='ij')
d = np.asarray(head(np.stack([x, y, z], -1).reshape(-1, 3), ears=False))
path = os.path.join(HERE, '..', 'src', 'assets', 'skull.bin')
with open(path, 'wb') as f:
    f.write(np.array([len(a) for a in axes], '<u4').tobytes())
    f.write(np.array([*LOW, CELL], '<f4').tobytes())
    f.write(np.clip(np.round(d * 500), -32767, 32767).astype('<i2').tobytes())
print('SKULL', [len(a) for a in axes], os.path.getsize(path), 'bytes', round(d.min(), 2), round(d.max(), 2))
