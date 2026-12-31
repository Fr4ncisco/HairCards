import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import json from '../src/assets/hairstyles.json';
import { assemble, curvePoint, type Hairstyles } from '../src/core/hair';
import { columns, innerRect } from '../src/core/layout';
import { add, unit, type V3 } from '../src/core/mesh';
import { STRIP_POINTS, SURFACE_COLS, defaultProject, exportStyle, parseProject, type Surface } from '../src/core/project';
import { parseSkull } from '../src/core/skull';
import { extendStroke, startStroke, type Sight, type Stroke } from '../src/core/strips';
import { createSurface, moveSurface, nextSurfaceId, releaseSurface, startHanging, surfaceOf, surfaceStrips } from '../src/core/surface';

const styles = json as Hairstyles;
const file = readFileSync('src/assets/skull.bin');
const skull = parseSkull(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const centre: V3 = [0, 2, 0];
const sight = (eye: V3, target: V3): Sight => ({ eye, way: unit(add(target, eye, -1)), look: unit(add(centre, eye, -1)) });
const draw = (eye: V3, a: V3, b: V3, through?: V3): Stroke => {
  const stroke = startStroke(sight(eye, a), 0.2, skull) ?? startHanging(sight(eye, a), through!);
  for (let k = 1; k <= 20; k++) extendStroke(stroke, sight(eye, add(a, add(b, a, -1), k / 20)), 0.2, skull);
  return stroke;
};
const side: V3 = [80, 10, 0];
const back: V3 = [0, 10, -80];
/** Over the ear, down the nape into the air, and from one side of the top to the other. */
const cases: [string, () => Surface][] = [
  ['side', () => createSurface(1, draw(side, [7, 9, 5], [7, 9, -5]), draw(side, [7, -2, 4], [7, -2, -6]), skull)!],
  ['back, hanging', () => createSurface(1, draw(back, [-6, 6, -8], [6, 6, -8]), draw(back, [-12, -14, -8], [12, -14, -8], [0, 6, -8]), skull)!],
  ['across the top', () => createSurface(1, draw([-60, 40, 20], [-5, 9, 4], [-5, 9, -4]), draw([60, 40, 20], [6, 6, 4], [6, 6, -4]), skull)!],
];

describe.each(cases)('surface: %s', (_, make) => {
  it('goes around the head from the roots to the tips', () => {
    const s = make();
    expect(s.points).toHaveLength(SURFACE_COLS * STRIP_POINTS);
    for (const p of s.points) expect(skull.distance(p as V3)).toBeGreaterThan(0);
    for (let c = 0; c < SURFACE_COLS; c++) expect(skull.distance(s.points[c * STRIP_POINTS] as V3)).toBeLessThan(0.3);
  });

  it('fills it with strips that stay out of the head and face outwards', () => {
    for (const change of [{}, { count: 1, layers: 1 }, { count: 30, layers: 3, spacing: 100, lengthVar: 100, height: 2 }, { width: 6, height: 0 }]) {
      const s = { ...make(), ...change };
      const strips = surfaceStrips(s, skull);
      expect(strips).toHaveLength(s.count * s.layers);
      for (const { id, points, normals } of strips) {
        expect(surfaceOf(id)).toBe(1);
        expect(points.flat().concat(normals.flat()).every(Number.isFinite)).toBe(true);
        for (let i = 0; i <= 25; i++) expect(skull.distance(curvePoint(points, i / 5))).toBeGreaterThan(0);
        expect(normals.reduce((n, q, i) => n + q[0] * points[i][0] + q[1] * (points[i][1] - 4) + q[2] * (points[i][2] + 1), 0)).toBeGreaterThan(0);
      }
    }
  });
});

it('gives the same surface whichever way the tips are drawn', () => {
  const roots = draw(side, [7, 9, 5], [7, 9, -5]);
  const [a, b] = [draw(side, [7, -2, 4], [7, -2, -6]), draw(side, [7, -2, -6], [7, -2, 4])].map((tips) => createSurface(1, roots, tips, skull)!);
  a.points.forEach((p, i) => p.forEach((v, c) => expect(Math.abs(v - b.points[i][c])).toBeLessThan(0.4)));
  expect(createSurface(1, roots, { path: [[7, -2, 4]], hanging: false }, skull)).toBeNull();
});

it('is saved, mirrored, mixed with a hairstyle and turned into strips', () => {
  const p = defaultProject();
  const rects = columns(p).map((c) => innerRect(c, p.padding));
  const s = { ...cases[0][1](), mirror: true };
  p.surfaces.custom.push(s);
  expect(exportStyle(p)).toBe('custom');
  expect(nextSurfaceId(p, 'custom')).toBe(2);
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  const before = assemble(p, rects, styles, undefined, skull);
  expect(before).toHaveLength(s.count * s.layers * 2);
  const middle = (list: typeof before) => list.reduce((n, { mesh: { positions: q } }) => n + q[0] + q[3] + q[6], 0) / list.length;
  expect(middle(before)).toBeCloseTo(0, 2);
  p.surfaces.female.push(s);
  p.hair.style = 'female';
  expect(assemble(p, rects, styles, undefined, skull)).toHaveLength(styles.female.strips.length + before.length);
  p.hair.style = 'custom';
  expect(releaseSurface(p, 'custom', 1, skull)).toBe(true);
  expect(p.surfaces.custom).toEqual([]);
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  assemble(p, rects, styles, undefined, skull).forEach((x, i) => expect(x.mesh.positions.length).toBe(before[i].mesh.positions.length));
  p.edits.custom = Array.from({ length: 990 }, (_, i) => ({ ...p.edits.custom[0], id: 1000 + i }));
  p.surfaces.custom.push(s);
  expect(releaseSurface(p, 'custom', 1, skull)).toBe(false);
  expect(p.surfaces.custom).toHaveLength(1);
});

it('moves the grid without entering the head, and the roots only when they are dragged', () => {
  const s = cases[0][1]();
  for (const [index, target] of [[14, [0, 2, 0]], [17, [14, -6, 0]], [12, [8, 6, 3]]] as [number, V3][]) {
    const moved = moveSurface(s, index, target, 60, skull);
    for (const q of moved.points) expect(skull.distance(q as V3)).toBeGreaterThan(0);
    const roots = moved.points.filter((_, i) => i % STRIP_POINTS === 0);
    if (index % STRIP_POINTS) expect(roots).toEqual(s.points.filter((_, i) => i % STRIP_POINTS === 0));
    else for (const q of roots) expect(skull.distance(q as V3)).toBeLessThan(0.3);
  }
});

it('drops broken surfaces from a file', () => {
  const good = cases[0][1]();
  const { surfaces } = parseProject({ cards: [{}], surfaces: { custom: [good, good, null, { ...good, id: 2, points: [[1]] }, { ...good, id: 3, count: 9999 }], male: 'x' } });
  expect(surfaces.custom.map((s) => [s.id, s.count])).toEqual([[1, good.count], [3, 60]]);
  expect(surfaces.male).toEqual([]);
});
