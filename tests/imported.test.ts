import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { validateBytes } from 'gltf-validator';
import { describe, expect, it } from 'vitest';
import { readGlb } from '../src/core/glbread';
import { mergeMeshes } from '../src/core/hair';
import { assembleImported, dealCards, importedUvs, recognize, similar, type ImportedMesh } from '../src/core/imported';
import { columns } from '../src/core/layout';
import { defaultProject, parseProject, type ImportedPiece } from '../src/core/project';
import { writeGlb } from '../src/export/glb';
import { addonZip, pack, unpack } from '../src/ui/blender';

interface Strip { x: number; width: number; u: [number, number]; upside?: boolean }
const ROWS = 8;
/** Hanging strips of quads, 20 cm long. They share vertices at the root when `joined`. */
function hair(strips: Strip[], uvs = true): ImportedMesh {
  const positions: number[] = [];
  const corners: number[] = [];
  const uv: number[] = [];
  strips.forEach(({ x, width, u, upside }) => {
    const base = positions.length / 3;
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c < 3; c++) positions.push(x + (c / 2 - 0.5) * width, 1.7 - (r / ROWS) * 0.2, 0.02 * Math.sin(r / 3));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < 2; c++) for (const [a, b] of [[r, c], [r + 1, c], [r + 1, c + 1], [r, c + 1]]) {
      corners.push(base + a * 3 + b);
      const v = a / ROWS;
      uv.push(u[0] + (b / 2) * (u[1] - u[0]), 0.1 + 0.8 * (upside ? 1 - v : v));
    }
  });
  return {
    name: 'Hair', positions: new Float32Array(positions), corners: new Uint32Array(corners), sizes: new Uint32Array(corners.length / 4).fill(4),
    uvs: uvs ? new Float32Array(uv) : null, normals: new Float32Array(corners.flatMap(() => [0, 0, 1])),
  };
}
const three = (uvs = true) => hair([{ x: 0, width: 0.05, u: [0, 0.4] }, { x: 0.06, width: 0.02, u: [0.5, 0.7] }, { x: 0.1, width: 0.005, u: [0.5, 0.7], upside: true }], uvs);
const project = (pieces: Partial<ImportedPiece>[] = []) => {
  const p = defaultProject();
  p.hair.style = 'imported';
  p.imported = { key: 'k', name: 'Hair', shuffle: 1, pieces: pieces.map((x) => ({ id: 0, card: 'auto', flip: false, mirror: false, width: 100, shift: 50, ...x })) };
  return p;
};
/** Values of a piece at its corners, by height. */
const ends = (h: ReturnType<typeof recognize>, id: number, values: Float32Array) => {
  const [top, bottom]: number[][] = [[], []];
  for (const f of h.pieces[id].faces) for (let c = h.starts[f]; c < h.starts[f] + h.mesh.sizes[f]; c++) {
    const y = h.mesh.positions[h.mesh.corners[c] * 3 + 1];
    if (y > 1.699) top.push(values[c * 2 + 1]);
    if (y < 1.501) bottom.push(values[c * 2 + 1]);
  }
  return [top, bottom];
};

describe('imported hair', () => {
  it.each([true, false])('finds the cards, their size and their root (UVs: %s)', (uvs) => {
    const h = recognize(three(uvs));
    expect(h.pieces.map((p) => p.faces.length)).toEqual([16, 16, 16]);
    h.pieces.forEach((p, i) => {
      expect(p.length).toBeGreaterThan(0.17);
      expect(p.length).toBeLessThan(0.26);
      expect(p.width / [0.05, 0.02, 0.005][i]).toBeGreaterThan(0.75);
      expect(p.width / [0.05, 0.02, 0.005][i]).toBeLessThan(1.1);
      const [top, bottom] = ends(h, i, h.along);
      for (const t of top) expect(t).toBeLessThan(0.05);
      for (const t of bottom) expect(t).toBeGreaterThan(0.95);
    });
    expect(Math.min(...h.along)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...h.along)).toBeLessThanOrEqual(1);
    expect(h.pieces[0].level).toBe(0);
  });

  it('separates cards joined in one mesh by their UVs', () => {
    const m = hair([{ x: 0, width: 0.04, u: [0, 0.4] }, { x: 0.04, width: 0.04, u: [0.5, 0.9] }]);
    // the right edge of the first is the left edge of the second
    m.corners = m.corners.map((v) => (v >= 27 && (v - 27) % 3 === 0 ? v - 27 + 2 : v));
    expect(recognize(m).pieces).toHaveLength(2);
  });

  it('keeps every UV inside the card of its piece', () => {
    const h = recognize(three());
    const p = project([{ id: 1, card: 'card:Flyaways' }]);
    const rects = columns(p);
    const dealt = dealCards(h, p);
    expect(p.cards[dealt[1]].name).toBe('Flyaways');
    const uvs = importedUvs(h, p, rects);
    h.pieces.forEach((piece, i) => {
      for (const f of piece.faces) for (let c = h.starts[f] * 2; c < (h.starts[f] + 4) * 2; c += 2) {
        expect(uvs[c]).toBeGreaterThanOrEqual(rects[dealt[i]].x0 - 1e-6);
        expect(uvs[c]).toBeLessThanOrEqual(rects[dealt[i]].x1 + 1e-6);
        expect(uvs[c + 1]).toBeGreaterThanOrEqual(-1e-6);
        expect(uvs[c + 1]).toBeLessThanOrEqual(1 + 1e-6);
      }
    });
  });

  it('swaps root and tip, and mirrors, only the chosen piece', () => {
    const h = recognize(three());
    const plain = importedUvs(h, project(), columns(project()));
    const p = project([{ id: 0, flip: true, mirror: true }]);
    const turned = importedUvs(h, p, columns(p));
    const [before, after] = [ends(h, 0, plain), ends(h, 0, turned)];
    expect(after[0][0]).toBeCloseTo(before[1][0]);
    expect(after[1][0]).toBeCloseTo(before[0][0]);
    expect(ends(h, 1, turned)).toEqual(ends(h, 1, plain));
    expect(turned[0]).not.toBeCloseTo(plain[0]);
  });

  it('does not change the shape', () => {
    const m = three();
    const mesh = mergeMeshes(assembleImported(recognize(m), project(), columns(project())).map((x) => x.mesh));
    expect(mesh.positions.length).toBe(m.positions.length);
    expect(mesh.indices.length).toBe(m.sizes.length * 6);
    for (let i = 0; i < mesh.tangents.length; i += 4) expect(Math.hypot(...mesh.tangents.subarray(i, i + 3))).toBeCloseTo(1);
    // strands go right and the texture goes up in the normal map, as in the other cards
    expect([...mesh.tangents.subarray(0, 4)].map(Math.round)).toEqual([1, 0, 0, 1]);
  });

  it('writes a valid GLB and reads it back', async () => {
    const h = recognize(three());
    const mesh = mergeMeshes(assembleImported(h, project(), columns(project())).map((x) => x.mesh));
    const data = writeGlb([{ name: 'Hair', mesh, x: 0 }], { materialName: 'M', alpha: 'mask', vertexColors: true, baseColor: 'a.png', normal: 'b.png' });
    const report = await validateBytes(data);
    expect(report.issues.messages.filter((m: { severity: number; code: string }) => m.severity === 0 && m.code !== 'IO_ERROR')).toEqual([]);
    const back = recognize(readGlb(data.buffer, 'x'));
    expect(back.pieces).toHaveLength(3);
    expect(back.mesh.sizes).toHaveLength(96);
  });

  it('explains files it cannot read', () => {
    expect(() => readGlb(new ArrayBuffer(40), 'x')).toThrow('Not a GLB');
    expect(() => recognize({ ...three(), sizes: new Uint32Array(), corners: new Uint32Array() })).toThrow('no faces');
  });

  it('selects pieces from the same place of the old texture', () => {
    const h = recognize(three());
    expect(similar(h, 1)).toEqual([1, 2]);
    expect(similar(h, 0)).toEqual([0]);
  });

  it('keeps the choices in the project, but never the mesh', () => {
    const p = parseProject(JSON.parse(JSON.stringify(project([{ id: 3, card: 'dense', width: 900 }, { id: 3 }, { id: -1 }]))));
    expect(p.imported?.pieces).toEqual([{ id: 3, card: 'dense', flip: false, mirror: false, width: 100, shift: 50 }]);
    expect(parseProject({ ...defaultProject(), hair: { ...defaultProject().hair, style: 'imported' } }).hair.style).toBe('custom');
  });
});

describe('Blender link', () => {
  it('packs and unpacks messages of any size', () => {
    const { info, parts } = unpack(pack({ name: 'ñ' }, [new Uint8Array([1, 2, 3]), new Uint8Array(), new Uint8Array([4])]).buffer);
    expect(info.name).toBe('ñ');
    expect(parts.map((p) => [...new Uint8Array(p)])).toEqual([[1, 2, 3], [], [4]]);
  });

  it('gives the add-on as a ZIP with its files at the root', () => {
    const files = unzipSync(addonZip());
    expect(Object.keys(files).sort()).toEqual(['__init__.py', 'blender_manifest.toml']);
    expect(strFromU8(files['__init__.py'])).toBe(readFileSync('blender/haircards_bridge/__init__.py', 'utf8'));
    expect(strFromU8(unzipSync(addonZip('http://localhost:5187/'))['__init__.py'])).toContain('PAGE = "http://localhost:5187/"');
  });
});
