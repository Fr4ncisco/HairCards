import type { V3 } from './mesh';

/** Distance to the skin in centimetres, without ears. Negative inside the head. */
export interface Skull { distance(p: V3): number; normal(p: V3): V3 }

/** Reads skull.bin, written by tools/build_skull.py. */
export function parseSkull(buffer: ArrayBuffer): Skull {
  const size = new Uint32Array(buffer, 0, 3);
  const [ox, oy, oz, cell] = new Float32Array(buffer, 12, 4);
  const grid = new Int16Array(buffer, 28);
  const origin = [ox, oy, oz];
  const distance = (p: V3) => {
    const at = [0, 1, 2].map((c) => Math.min(size[c] - 1.001, Math.max(0, (p[c] - origin[c]) / cell)));
    const [x, y, z] = at.map(Math.floor);
    const [fx, fy, fz] = [at[0] - x, at[1] - y, at[2] - z];
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const [i, j, l] = [k & 1, (k >> 1) & 1, k >> 2];
      sum += (i ? fx : 1 - fx) * (j ? fy : 1 - fy) * (l ? fz : 1 - fz) * grid[x + i + size[0] * (y + j + size[1] * (z + l))];
    }
    return sum / 500;
  };
  const normal = (p: V3): V3 => {
    const e = 0.4;
    const g = [0, 1, 2].map((c) => {
      const [a, b] = [[...p] as V3, [...p] as V3];
      a[c] += e;
      b[c] -= e;
      return distance(a) - distance(b);
    });
    const l = Math.hypot(...g) || 1;
    return [g[0] / l, g[1] / l, g[2] / l];
  };
  return { distance, normal };
}
