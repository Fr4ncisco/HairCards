import { validateBytes } from 'gltf-validator';
import { describe, expect, it } from 'vitest';
import { columns, innerRect, meshRect } from '../src/core/layout';
import { buildMesh, rowOffsets, triangleCount } from '../src/core/mesh';
import { CARD_PARAMS, MESH_KEYS, createCard, defaultProject, parseProject } from '../src/core/project';
import { buildCard, FLOATS_PER_VERTEX } from '../src/core/strands';
import { writeGlb } from '../src/export/glb';
import { encodePng } from '../src/export/png';

const p = defaultProject();
const uv = { x0: 0.1, x1: 0.2, y0: 0.01, y1: 0.81 };
const flat = { bend: 0, cup: 0, twist: 0, meshWave: 0 };

describe('mesh', () => {
  it('has the advertised triangles', () => {
    expect(triangleCount(createCard('a'))).toBe(32);
    const c = createCard('a', { planes: 2 });
    expect(triangleCount(c)).toBe(64);
    const m = buildMesh(c, uv, p);
    expect(m.indices.length).toBe(64 * 3);
    expect(Math.max(...m.indices)).toBe(m.positions.length / 3 - 1);
  });

  it('is metric, starts at the root and keeps the strand proportions', () => {
    const m = buildMesh(createCard('a', { ...flat, meshLength: 40 }), uv, p);
    const ys = m.positions.filter((_, i) => i % 3 === 1);
    expect(Math.max(...ys)).toBeCloseTo(0);
    expect(Math.min(...ys)).toBeCloseTo(-0.4);
    expect(m.width).toBeCloseTo(0.4 * (0.1 / 0.8));
  });

  it('faces +Z, with winding that agrees with the normals', () => {
    for (const over of [flat, { bend: 90, twist: 60, cup: 90, planes: 3 }]) {
      const m = buildMesh(createCard('a', { segLength: 16, segWidth: 4, ...over }), uv, p);
      const v = (i: number) => [...m.positions.slice(i * 3, i * 3 + 3)];
      let bad = 0;
      for (let i = 0; i < m.indices.length; i += 3) {
        const [a, b, c] = [...m.indices.slice(i, i + 3)].map(v);
        const [e, f] = [b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k])];
        const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        const at = m.indices[i] * 3;
        if (n[0] * m.normals[at] + n[1] * m.normals[at + 1] + n[2] * m.normals[at + 2] <= 0) bad++;
      }
      expect(bad).toBe(0);
    }
    expect(buildMesh(createCard('a', flat), uv, p).normals[2]).toBeCloseTo(1);
  });

  it('trimmed UVs hold every strand and stay in their column', () => {
    const cols = columns(p);
    p.cards.forEach((card, i) => {
      const g = buildCard(card, innerRect(cols[i], p.padding));
      const r = meshRect(cols[i], p.padding, g.bounds, true);
      expect(r.x0).toBeGreaterThanOrEqual(cols[i].x0);
      expect(r.x1).toBeLessThanOrEqual(cols[i].x1);
      let bad = 0;
      for (let k = 0; k < g.vertices.length; k += FLOATS_PER_VERTEX) {
        const [x, y, w] = [g.vertices[k], g.vertices[k + 1], g.vertices[k + 8]];
        if (x - w < r.x0 || x + w > r.x1 || y < r.y0 || y > r.y1) bad++;
      }
      expect(bad).toBe(0);
    });
  });

  it('stays finite at every extreme', () => {
    for (const k of MESH_KEYS) for (const end of ['min', 'max'] as const) {
      const m = buildMesh(createCard(k, { [k]: CARD_PARAMS[k][end] }), uv, p);
      expect([...m.positions, ...m.normals].every(Number.isFinite), `${k} ${end}`).toBe(true);
    }
  });

  it('opens phase 1 projects with default meshes', () => {
    const old = JSON.parse(JSON.stringify(p));
    delete old.mesh;
    for (const c of old.cards) for (const k of MESH_KEYS) delete c[k];
    // Older cards keep the rectangular tip they were designed with.
    expect(parseProject(old)).toEqual({ ...p, cards: p.cards.map((c) => ({ ...c, tipShape: 0 })) });
  });
});

it.each([true, false])('writes a GLB the Khronos validator accepts (embedded: %s)', async (embed) => {
  const png = encodePng(new Uint8Array(4 * 4 * 4), 4, 4, 4, true);
  const meshes = p.cards.map((c) => buildMesh(c, uv, p));
  const xs = rowOffsets(meshes.map((m) => m.width));
  const glb = writeGlb(meshes.map((mesh, i) => ({ name: 'Same', mesh, x: xs[i] })), {
    materialName: 'M_Hair', alpha: 'mask', vertexColors: embed, baseColor: embed ? png : 'T Hair.png', normal: embed ? png : 'N.png',
  });
  const report = await validateBytes(glb, { externalResourceFunction: async () => png });
  expect(report.issues.messages.filter((m: { severity: number }) => m.severity <= 1)).toEqual([]);
  expect(report.info.totalTriangleCount).toBe(p.cards.reduce((s, c) => s + triangleCount(c), 0));
});
