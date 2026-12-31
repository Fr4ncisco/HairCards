import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import json from '../src/assets/hairstyles.json';
import { assemble, curvePoint, type Hairstyles } from '../src/core/hair';
import { columns, innerRect } from '../src/core/layout';
import type { V3 } from '../src/core/mesh';
import { defaultProject, parseProject } from '../src/core/project';
import { parseSkull } from '../src/core/skull';
import { copyStrip, deleteStrip, findStrip, movePoint, saveStrip, toSkin } from '../src/core/strips';

const styles = json as Hairstyles;
const file = readFileSync('src/assets/skull.bin');
const skull = parseSkull(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const closest = (points: number[][]) => Math.min(...Array.from({ length: 51 }, (_, k) => skull.distance(curvePoint(points, k / 10))));

describe.each(['female', 'male'] as const)('editing %s', (style) => {
  const setup = () => {
    const p = defaultProject();
    p.hair.style = style;
    return { p, rects: columns(p).map((c) => innerRect(c, p.padding)) };
  };
  const ids = styles[style].strips.map((_, i) => i);

  it('the distance grid agrees with the original strips', () => {
    for (const s of styles[style].strips) expect(closest(s.points)).toBeGreaterThan(0.05);
  });

  it('touching a strip without moving it changes nothing visible', () => {
    const { p, rects } = setup();
    const before = assemble(p, rects, styles);
    for (const id of ids) {
      const s = findStrip(p, styles, style, id)!;
      saveStrip(p, style, movePoint(s, 3, s.points[3] as V3, 50, skull));
    }
    const after = assemble(p, rects, styles);
    let most = 0;
    after.forEach((x, i) => {
      expect(x.index).toBe(before[i].index);
      x.mesh.positions.forEach((v, k) => { most = Math.max(most, Math.abs(v - before[i].mesh.positions[k])); });
    });
    expect(most).toBeLessThan(0.0015);
  });

  it('never lets a curve into the head, wherever a point is dragged', () => {
    const { p } = setup();
    for (const id of ids) {
      for (const [point, target] of [[0, [3, 9, 6]], [2, [0, 3, 0]], [3, [-5, 2, 3]], [5, [0, -4, 0]], [5, [14, -8, 2]]] as [number, V3][]) {
        for (const influence of [0, 50, 100]) {
          const moved = movePoint(findStrip(p, styles, style, id)!, point, target, influence, skull);
          expect(closest(moved.points)).toBeGreaterThan(0);
          expect(moved.normals.flat().every(Number.isFinite)).toBe(true);
        }
      }
    }
  });

  it('moves, copies, mirrors and deletes only the chosen strip', () => {
    const { p, rects } = setup();
    const before = assemble(p, rects, styles);
    const s = findStrip(p, styles, style, 4)!;
    saveStrip(p, style, movePoint(s, 5, [s.points[5][0] * 1.4, s.points[5][1], s.points[5][2]], 30, skull));
    const copy = copyStrip(p, style, findStrip(p, styles, style, 4)!, false, skull);
    const mirror = copyStrip(p, style, findStrip(p, styles, style, 4)!, true, skull);
    expect(mirror).toBe(copy + 1);
    deleteStrip(p, styles, style, 7);
    deleteStrip(p, styles, style, copy);
    const after = assemble(p, rects, styles);
    expect(after).toHaveLength(before.length);
    expect(after.map((x) => x.strip)).toEqual([...ids.filter((i) => i !== 7), mirror]);
    for (const x of after) if (x.strip! < 1000 && x.strip !== 4) expect(x).toEqual(before[x.strip!]);
    expect(findStrip(p, styles, style, 7)).toBeNull();
    expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
});

it('a point dragged over the head comes out on the side of the camera', () => {
  for (const eye of [[0, 5, 80], [80, 5, 0], [-40, 60, -40]] as V3[]) {
    const p = toSkin([0, 3, 0], eye, skull);
    expect(skull.distance(p)).toBeGreaterThan(0);
    expect(skull.distance(p)).toBeLessThan(0.5);
    const [a, b] = [p.map((v, i) => v - [0, 3, 0][i]), eye.map((v, i) => v - [0, 3, 0][i])];
    expect(a.reduce((s, v, i) => s + v * b[i], 0) / Math.hypot(...a) / Math.hypot(...b)).toBeCloseTo(1, 5);
  }
  expect(toSkin([0, 30, 0], [0, 5, 80], skull)).toEqual([0, 30, 0]);
});

it('drops broken edits', () => {
  const good = { id: 2, layer: 1, width: 99, points: Array(6).fill([1, 2, 3]), normals: Array(6).fill([0, 1, 0]), card: 'x' };
  const { edits } = parseProject({ cards: [{}], edits: { female: [good, good, { ...good, id: 3, points: [[1]] }, null, { ...good, id: -1 }], male: 'x' } });
  expect(edits.male).toEqual([]);
  expect(edits.female).toEqual([{ ...good, width: 10, card: 'zone' }]);
});
