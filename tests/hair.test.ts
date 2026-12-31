import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { describe, expect, it } from 'vitest';
import styles from '../src/assets/hairstyles.json';
import { assemble, assignCards, buildStrip, cardsByLayer, zoneOf, mergeMeshes, parseHead, type Hairstyles } from '../src/core/hair';
import { columns, innerRect } from '../src/core/layout';
import { widthFactor } from '../src/core/mesh';
import { createCard, defaultProject, parseProject, ZONES } from '../src/core/project';
import { writeGlb } from '../src/export/glb';
import { encodePng } from '../src/export/png';

const hs = styles as Hairstyles;
const file = readFileSync('src/assets/head.bin');
const head = parseHead(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const setup = (style: 'female' | 'male', hair = {}) => {
  const p = defaultProject();
  Object.assign(p.hair, { style, ...hair });
  return { p, rects: columns(p).map((c) => innerRect(c, p.padding)) };
};

describe.each(['female', 'male'] as const)('%s', (style) => {
  it('gives finite meshes with UVs inside each card, also at the extremes', () => {
    for (const hair of [{}, { length: 60, width: 50 }, { length: 130, width: 150, volume: 100 }]) {
      const { p, rects } = setup(style, hair);
      const pieces = assemble(p, rects, hs);
      expect(pieces).toHaveLength(hs[style].strips.length);
      for (const { index, mesh } of pieces) {
        expect([...mesh.positions, ...mesh.normals, ...mesh.tangents].every(Number.isFinite)).toBe(true);
        const u = mesh.uvs.filter((_, i) => i % 2 === 0);
        expect(Math.min(...u)).toBeGreaterThanOrEqual(rects[index].x0 - 1e-6);
        expect(Math.max(...u)).toBeLessThanOrEqual(rects[index].x1 + 1e-6);
      }
    }
  });

  it('points the strips away from the head', () => {
    const { p, rects } = setup(style);
    for (const { mesh } of assemble(p, rects, hs)) {
      let out = 0;
      for (let i = 0; i < mesh.normals.length; i += 3) {
        const [x, y, z] = mesh.positions.slice(i, i + 3);
        out += x * mesh.normals[i] + Math.max(0, y - 0.04) * mesh.normals[i + 1] + (z + 0.012) * mesh.normals[i + 2];
      }
      expect(out).toBeGreaterThan(0);
    }
  });

  it('wave and twist only push the hair outwards', () => {
    const { p, rects } = setup(style);
    for (const s of hs[style].strips) {
      const flat = createCard('a', { segWidth: 2, segLength: 16, cup: 0 });
      const plain = buildStrip(s, flat, rects[0], p, 0);
      const wavy = buildStrip(s, { ...flat, meshWave: 100, meshWaveCycles: 4, twist: 200 }, rects[0], p, 0);
      const middle = (m: typeof plain, i: number) => m.positions.slice((i * 3 + 1) * 3, (i * 3 + 1) * 3 + 3);
      let most = 0;
      for (let i = 0; i <= 16; i++) {
        const n = plain.normals.slice((i * 3 + 1) * 3, (i * 3 + 1) * 3 + 3);
        const [a, b] = [middle(plain, i), middle(wavy, i)];
        const out = n.reduce((sum, v, k) => sum + v * (b[k] - a[k]), 0);
        expect(out).toBeGreaterThan(-1e-4);
        most = Math.max(most, out);
      }
      expect(most).toBeGreaterThan(0.004);
    }
  });

  it('a zone changes only its own strips', () => {
    const { p } = setup(style);
    const { strips } = hs[style];
    const before = assignCards(p, strips);
    for (const zone of ZONES.filter((z) => strips.some((s) => zoneOf(s) === z))) {
      const after = assignCards({ ...p, hair: { ...p.hair, [zone]: 'card:Flyaways' } }, strips);
      after.forEach((k, i) => expect(k).toBe(zoneOf(strips[i]) === zone ? 7 : before[i]));
    }
  });

  it('winds the triangles the same way as the normals', () => {
    const { p, rects } = setup(style);
    for (const { mesh: m } of assemble(p, rects, hs)) {
      let sum = 0;
      for (let i = 0; i < m.indices.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => m.positions.slice(m.indices[i + k] * 3, m.indices[i + k] * 3 + 3));
        const [e, f] = [b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k])];
        const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        const l = Math.hypot(...n) || 1;
        sum += n.reduce((s, x, k) => s + (x / l) * m.normals[m.indices[i] * 3 + k], 0);
      }
      expect(sum / (m.indices.length / 3)).toBeGreaterThan(0.7);
    }
  });

  it('exports one hair object plus the head as valid glTF', async () => {
    const { p, rects } = setup(style);
    const png = encodePng(new Uint8Array(64), 4, 4, 4, true);
    const mesh = mergeMeshes(assemble(p, rects, hs).map((x) => x.mesh));
    const glb = writeGlb([{ name: 'Hair', mesh, x: 0 }], {
      materialName: 'M', alpha: 'mask', vertexColors: false, baseColor: png, normal: png,
      solid: { name: 'Head', positions: head.positions, normals: head.normals, parts: [
        { indices: head.skin, material: 'A', color: [1, 1, 1] }, { indices: head.scalp, material: 'B', color: [0, 0, 0] }] },
    });
    const report = await validateBytes(glb);
    expect(report.issues.messages.filter((m: { severity: number }) => m.severity <= 1)).toEqual([]);
    expect(report.info.totalTriangleCount).toBe((mesh.indices.length + head.skin.length + head.scalp.length) / 3);
  });
});

it('fills every layer, even with a single card', () => {
  expect(cardsByLayer([createCard('a')])).toEqual([[0], [0], [0]]);
  const [dense, mid, sparse] = cardsByLayer(defaultProject().cards);
  expect([dense, mid, sparse]).toEqual([[1, 2, 0].sort((a, b) => dense.indexOf(a) - dense.indexOf(b)), mid, sparse]);
  expect(sparse).toContain(7);
});

it('pointed tips narrow, rectangular ones do not', () => {
  expect(widthFactor(createCard('a'), 1)).toBe(1);
  const c = createCard('a', { tipShape: 1, tipStart: 50 });
  expect(widthFactor(c, 0.5)).toBe(1);
  expect(widthFactor(c, 1)).toBeLessThan(0.05);
});

it('zones take cards by density, at random or by name', () => {
  const { p } = setup('male');
  const { strips } = hs.male;
  const use = (choice: string, shuffle = 1) => new Set(assignCards({ ...p, hair: { ...p.hair, back: choice, shuffle } }, strips).filter((_, i) => zoneOf(strips[i]) === 'back'));
  const [dense, , sparse] = cardsByLayer(p.cards);
  expect([...use('dense')].sort()).toEqual([...dense].sort());
  expect([...use('sparse')].sort()).toEqual([...sparse].sort());
  expect(use('random').size).toBeGreaterThan(5);
  const mix = (shuffle: number) => assignCards({ ...p, hair: { ...p.hair, back: 'random', shuffle } }, strips);
  expect(mix(1)).toEqual(mix(1));
  expect(mix(1)).not.toEqual(mix(2));
  expect(use('card:Gone')).toEqual(use('auto'));
});

it('zones survive saving, and bad values become auto', () => {
  const p = defaultProject();
  Object.assign(p.hair, { front: 'random', top: 'card:Dense B', shuffle: 9 });
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  expect(parseProject({ cards: [{}], hair: { front: 'x', top: 3 } }).hair).toMatchObject({ front: 'auto', top: 'auto', shuffle: 1 });
});
