import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import json from '../src/assets/hairstyles.json';
import { assemble, curvePoint, type Hairstyles } from '../src/core/hair';
import { columns, innerRect } from '../src/core/layout';
import type { V3 } from '../src/core/mesh';
import { defaultProject, parseProject } from '../src/core/project';
import { parseSkull } from '../src/core/skull';
import { copyStrip, deleteStrip, findStrip, movePoint, saveStrip, shapePoint, toSkin } from '../src/core/strips';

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
  }, 30_000);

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

describe('width and turn of a point', () => {
  const setup = (style: 'female' | 'male') => {
    const p = defaultProject();
    p.hair.style = style;
    return { p, rects: columns(p).map((c) => innerRect(c, p.padding)) };
  };
  const build = ({ p, rects }: ReturnType<typeof setup>) => assemble(p, rects, styles, undefined, skull);
  const across = (m: { positions: Float32Array }, row: number) => {
    const at = (j: number) => m.positions.slice((row * 3 + j) * 3, (row * 3 + j) * 3 + 3);
    const [a, b] = [at(0), at(2)];
    return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  };

  it('widens only near the point, and neighbours follow with influence', () => {
    const s = findStrip(defaultProject(), styles, 'female', 4)!;
    expect(shapePoint(s, 4, { width: 200 }, 0).widths).toEqual([100, 100, 100, 100, 200, 100]);
    const soft = shapePoint(s, 4, { width: 200 }, 50).widths!;
    expect(soft[4]).toBe(200);
    expect(soft[3]).toBeGreaterThan(soft[2]);
    const t = setup('female');
    const before = build(t).find((x) => x.strip === 4)!.mesh;
    saveStrip(t.p, 'female', shapePoint(s, 5, { width: 200 }, 0));
    const after = build(t).find((x) => x.strip === 4)!.mesh;
    expect(across(after, 8) / across(before, 8)).toBeCloseTo(2, 2);
    expect(across(after, 1) / across(before, 1)).toBeCloseTo(1, 2);
  });

  it('going back to the starting values leaves no trace', () => {
    const s = findStrip(defaultProject(), styles, 'male', 9)!;
    const changed = shapePoint(shapePoint(s, 2, { width: 160 }, 60), 2, { roll: 50 }, 60);
    expect(shapePoint(shapePoint(changed, 2, { width: 100 }, 60), 2, { roll: 0 }, 60)).toEqual(s);
  });

  it.each(['female', 'male'] as const)('never pushes the edges of %s deeper into the head', (style) => {
    const depth = (m: { positions: Float32Array }) => {
      let d = 9;
      for (let i = 0; i < m.positions.length; i += 3) d = Math.min(d, skull.distance([0, 1, 2].map((k) => m.positions[i + k] * 100) as V3));
      return d;
    };
    const plain = build(setup(style));
    for (const [point, change] of [[0, { roll: 90 }], [2, { roll: -120 }], [2, { width: 300 }], [4, { width: 300, roll: 60 }]] as const) {
      const t = setup(style);
      styles[style].strips.forEach((_, id) => saveStrip(t.p, style, shapePoint(findStrip(t.p, styles, style, id)!, point, change, 50)));
      let worst = 0;
      build(t).forEach((x, i) => {
        expect(x.mesh.positions.every(Number.isFinite)).toBe(true);
        worst = Math.max(worst, Math.min(0, depth(plain[i].mesh)) - depth(x.mesh));
      });
      expect(worst, JSON.stringify([point, change])).toBeLessThan(0.15);
    }
  });

  it('a mirrored strip turns the other way and everything is saved', () => {
    const { p, rects } = setup('female');
    const s = shapePoint(findStrip(p, styles, 'female', 4)!, 3, { roll: 40, width: 150 }, 0);
    saveStrip(p, 'female', s);
    const id = copyStrip(p, 'female', s, true, skull);
    p.edits.female = parseProject(JSON.parse(JSON.stringify(p))).edits.female;
    expect(findStrip(p, styles, 'female', id)!.rolls![3]).toBe(-40);
    const meshes = assemble(p, rects, styles, undefined, skull);
    const [a, b] = [4, id].map((i) => meshes.find((x) => x.strip === i)!);
    if (a.index === b.index) for (let r = 0; r <= 8; r++) {
      const mid = (m: typeof a) => m.mesh.positions.slice((r * 3 + 1) * 3, (r * 3 + 1) * 3 + 3);
      expect(Math.abs(mid(a)[0] + mid(b)[0])).toBeLessThan(0.004);
    }
  });

  it('drops broken widths and turns', () => {
    const good = { id: 2, layer: 1, width: 4, points: Array(6).fill([1, 2, 3]), normals: Array(6).fill([0, 1, 0]), card: 'zone' };
    const read = (part: object) => parseProject({ cards: [{}], edits: { female: [{ ...good, ...part }] } }).edits.female[0];
    expect(read({ widths: [1], rolls: 'x' })).toEqual(good);
    expect(read({ widths: [100, 1e9, 'x', 100, 100, 100] }).widths).toEqual([100, 300, 100, 100, 100, 100]);
  });
});
