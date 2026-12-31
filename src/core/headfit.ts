import type { ImportedHair } from './imported';
import type { V3 } from './mesh';
import type { Skull } from './skull';

/** Where the head goes inside imported hair: a point of the head, in metres, times `scale` plus `offset`. */
export interface HeadFit { scale: number; offset: V3 }

/**
 * Finds the size and place of the head inside the hair: roots should touch the scalp and no hair should go
 * under it. Hair is expected to look at +Z, as glTF asks.
 */
export function fitHead({ mesh: { positions, corners }, along }: Pick<ImportedHair, 'mesh' | 'along'>, skull: Skull): HeadFit {
  const [roots, rest]: [V3[], V3[]] = [[], []];
  const take = (list: V3[], wanted: (t: number) => boolean, most: number) => {
    const found: number[] = [];
    for (let c = 0; c < corners.length; c++) if (wanted(along[c * 2 + 1])) found.push(corners[c] * 3);
    const step = Math.max(1, found.length / most);
    for (let i = 0; i < found.length; i += step) { const v = found[Math.floor(i)]; list.push([positions[v], positions[v + 1], positions[v + 2]]); }
  };
  take(roots, (t) => t < 0.05, 400);
  take(rest, (t) => t >= 0.05, 500);
  const span = (k: number) => { const s = roots.map((p) => p[k]).sort((a, b) => a - b); return [s[Math.floor(s.length * 0.03)], s[Math.floor(s.length * 0.97)]]; };
  const [x, y, z] = [0, 1, 2].map(span);
  const top = Math.max(...rest.map((p) => p[1]), y[1]);

  // [scale, x, y, z]: distances in centimetres of the head
  const cost = ([s, ox, oy, oz]: number[]) => {
    const far = (p: V3) => skull.distance([(p[0] - ox) / s * 100, (p[1] - oy) / s * 100, (p[2] - oz) / s * 100]);
    let sum = 0;
    for (const p of roots) { const d = far(p); sum += Math.min(4, d < 0 ? -1.5 * d : d) / roots.length; }
    for (const p of rest) { const d = far(p); if (d < 0) sum += (Math.min(4, -d) * 3) / rest.length; }
    return sum;
  };
  let best: { at: number[]; cost: number } | null = null;
  const crown = topOf(skull);
  for (const wide of [0.7, 0.9, 1.1, 1.4]) {
    // the head is about 15 cm wide and 19 deep; roots cover most of it
    const s = Math.max((x[1] - x[0]) / 0.15, (z[1] - z[0]) / 0.19, 1e-6) * wide;
    let at = [s, (x[0] + x[1]) / 2, top - ((crown + 0.8) / 100) * s, (z[0] + z[1]) / 2];
    let value = cost(at);
    for (let step = 0.02; step > 0.0005; step /= 2) {
      for (let go = true, n = 0; go && n < 40; n++) {
        go = false;
        for (let k = 0; k < 4; k++) for (const d of [-1, 1]) {
          const next = [...at];
          if (k) next[k] += d * step * at[0];
          else { // the crown stays in place while the size changes
            next[0] *= 1 + d * step * 2;
            next[2] += (crown / 100) * (at[0] - next[0]);
          }
          const c = cost(next);
          if (c < value - 1e-6) { at = next; value = c; go = true; }
        }
      }
    }
    if (!best || value < best.cost) best = { at, cost: value };
  }
  const [scale, ...offset] = best!.at;
  return { scale, offset: offset as V3 };
}

/** Height of the top of the head, in centimetres. */
function topOf(skull: Skull): number {
  let y = 30;
  while (y > 0 && skull.distance([0, y, 0]) > 0) y -= 0.25;
  return y;
}
