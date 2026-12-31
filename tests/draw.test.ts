import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import json from '../src/assets/hairstyles.json';
import { assemble, curvePoint, stripPath, type Hairstyles } from '../src/core/hair';
import { columns, innerRect } from '../src/core/layout';
import { add, unit, type V3 } from '../src/core/mesh';
import { defaultProject, exportStyle, parseProject } from '../src/core/project';
import { parseSkull } from '../src/core/skull';
import { FIRST_ADDED, castRay, extendStroke, findStrip, nextId, saveStroke, startStroke, strokeStrip, type Sight } from '../src/core/strips';

const styles = json as Hairstyles;
const file = readFileSync('src/assets/skull.bin');
const skull = parseSkull(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const options = { width: 4, height: 0.3, card: 'zone', mirror: false };
const centre: V3 = [0, 2, 0];
/** What the pointer sees when it is over `target`. */
const sight = (eye: V3, target: V3): Sight => ({ eye, way: unit(add(target, eye, -1)), look: unit(add(centre, eye, -1)) });
const draw = (eye: V3, targets: V3[], height = 0.3) => {
  const stroke = startStroke(sight(eye, targets[0]), height, skull)!;
  for (let i = 1; i < targets.length; i++) for (let k = 1; k <= 12; k++) {
    extendStroke(stroke, sight(eye, add(targets[i - 1], add(targets[i], targets[i - 1], -1), k / 12)), height, skull);
  }
  return stroke;
};
const eyes: V3[] = [[0, 5, 80], [70, 10, 30], [-60, 40, -30], [10, 15, -80], [0, 90, 5]];

describe('drawing', () => {
  it('finds the skin at the chosen height, and nothing beside the head', () => {
    for (const eye of eyes) expect(skull.distance(castRay(sight(eye, centre), 1, skull)!)).toBeCloseTo(1, 1);
    expect(castRay(sight([0, 5, 80], [30, 5, 0]), 0.3, skull)).toBeNull();
  });

  it('strips stay out of the head from any side and height', () => {
    for (const eye of eyes) for (const height of [0.1, 1, 4]) {
      const right = unit([eye[2], 0, -eye[0] + 0.01]);
      for (const k of [-14, -5, 5, 14]) {
        const s = strokeStrip(1000, draw(eye, [centre, add([0, 5, 0], right, k / 2), add([0, -8, 0], right, k)], height), { ...options, height }, skull)!;
        expect(s).not.toBeNull();
        for (let i = 0; i <= 50; i++) expect(skull.distance(curvePoint(s.points, i / 10))).toBeGreaterThan(0);
        expect(skull.distance(s.points[0] as V3)).toBeLessThan(0.7);
        for (const [i, n] of s.normals.entries()) {
          expect(Math.hypot(...n)).toBeCloseTo(1, 2);
          if (i) expect(n.reduce((sum, v, c) => sum + v * s.normals[i - 1][c], 0)).toBeGreaterThan(-0.2);
        }
      }
    }
  });

  it('hangs in the air past the head instead of jumping to what is behind', () => {
    const { path, hanging } = draw([0, 5, 80], [[5, 9, 0], [14, 5, 0], [14, -14, 0], [3, -14, 0]]);
    expect(hanging).toBe(true);
    for (let i = 1; i < path.length; i++) expect(Math.hypot(...add(path[i], path[i - 1], -1))).toBeLessThan(5);
  });

  it('ignores a click without a line', () => {
    expect(strokeStrip(1000, startStroke(sight([0, 5, 80], centre), 0.3, skull)!, options, skull)).toBeNull();
  });
});

it('starts from an empty head, mirrors, and is saved with the design', () => {
  const p = defaultProject();
  const rects = columns(p).map((c) => innerRect(c, p.padding));
  expect(p.hair.style).toBe('custom');
  expect(exportStyle(p)).toBe('cards');
  expect(assemble(p, rects, styles, undefined, skull)).toEqual([]);
  const id = nextId(p, 'custom');
  expect(id).toBe(FIRST_ADDED);
  const stroke = draw([60, 20, 50], [[3, 10, 3], [9, 4, 3], [10, -8, 2]]);
  // drawing updates the same strips on every move
  for (let i = 0; i < 3; i++) expect(saveStroke(p, 'custom', id, stroke, { ...options, mirror: true }, skull)).toBe(true);
  const pieces = assemble(p, rects, styles, undefined, skull);
  expect(pieces.map((x) => x.strip)).toEqual([id, id + 1]);
  const [a, b] = [id, id + 1].map((i) => findStrip(p, styles, 'custom', i)!);
  expect(exportStyle(p)).toBe('custom');
  a.points.forEach((q, i) => expect(q[0] + b.points[i][0]).toBeCloseTo(0, 0));
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  expect(p.edits.female).toEqual([]);
});

it('ends where the user stopped, whatever the length of the hairstyle', () => {
  const p = defaultProject();
  p.hair.style = 'female';
  const tip = () => {
    const s = findStrip(p, styles, 'female', FIRST_ADDED)!;
    const c = stripPath(s, p.cards[0], p).frameAt(1).centre;
    return { off: Math.hypot(...c.map((v, i) => v * 100 - s.points[5][i])), length: stripPath(s, p.cards[0], p).length };
  };
  const stroke = draw([60, 20, 50], [[3, 10, 3], [9, 4, 3], [10, -8, 2]]);
  for (const length of [60, 100, 127]) {
    p.hair.length = length;
    saveStroke(p, 'female', FIRST_ADDED, stroke, { ...options, mirror: true }, skull);
    const [a, b] = [0, 1].map((i) => stripPath(findStrip(p, styles, 'female', FIRST_ADDED + i)!, p.cards[0], p).length);
    expect(b).toBeCloseTo(a, 2);
    const { off, length: size } = tip();
    expect(off).toBeLessThan(0.05);
    expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    // the control still works on it afterwards
    p.hair.length = 130;
    if (length < 130) expect(tip().length).toBeGreaterThan(size);
  }
});
