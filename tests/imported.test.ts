import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { validateBytes } from 'gltf-validator';
import { describe, expect, it } from 'vitest';
import { readGlb } from '../src/core/glbread';
import { mergeMeshes } from '../src/core/hair';
import { assembleImported, dealCards, importedUvs, recognize, similar, type ImportedMesh } from '../src/core/imported';
import { fitHead } from '../src/core/headfit';
import { columns } from '../src/core/layout';
import type { V3 } from '../src/core/mesh';
import { parseSkull } from '../src/core/skull';
import { defaultProject, newImported, parseProject, type ImportedPiece } from '../src/core/project';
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
  p.imported = { ...newImported('k', 'Hair'), pieces: pieces.map((x) => ({ id: 0, card: 'auto', flip: false, mirror: false, width: 100, shift: 50, ...x })) };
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
    // with the whole root, or turning a piece would also change where its card starts
    const whole = (pieces: Parameters<typeof project>[0] = []) => { const p = project(pieces); p.imported!.rootShade = 100; return p; };
    const plain = importedUvs(h, whole(), columns(whole()));
    const p = whole([{ id: 0, flip: true, mirror: true }]);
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

describe('head and low roots', () => {
  const file = readFileSync('src/assets/skull.bin');
  const skull = parseSkull(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

  it('finds the head inside hair of any size and place', () => {
    // hair that grows from the scalp and hangs out of it, in metres
    const strips: V3[][] = [];
    for (let a = 0; a < 24; a++) for (const up of [0.35, 0.7, 1.1]) {
      const way: V3 = [Math.sin((a / 24) * 2 * Math.PI) * Math.cos(up), Math.sin(up), Math.cos((a / 24) * 2 * Math.PI) * Math.cos(up)];
      let d = 4;
      while (skull.distance([way[0] * d, way[1] * d + 3, way[2] * d]) < 0.2) d += 0.1;
      strips.push(Array.from({ length: 5 }, (_, i): V3 => [way[0] * (d + i * 0.8), way[1] * (d + i * 0.8) + 3 - i * 0.4, way[2] * (d + i * 0.8)]));
    }
    const all = strips.flat();
    for (const [scale, offset] of [[1, [0, 1.6, 0]], [1.3, [0.5, 0, -2]]] as [number, V3][]) {
      const fit = fitHead({
        mesh: { positions: new Float32Array(all.flatMap((p) => p.map((v, k) => (v / 100) * scale + offset[k]))), corners: Uint32Array.from(all.keys()) } as ImportedMesh,
        along: new Float32Array(all.flatMap((_, i) => [0.5, (i % 5) / 4])),
      }, skull);
      expect(fit.scale / scale).toBeGreaterThan(0.93);
      expect(fit.scale / scale).toBeLessThan(1.07);
      fit.offset.forEach((v, k) => expect(Math.abs(v - offset[k])).toBeLessThan(0.012 * scale));
    }
  });

  it('skips the dark root only on pieces that start low', () => {
    const m = three();
    // the second strip starts where the others end
    for (let v = 27; v < 54; v++) m.positions[v * 3 + 1] -= 0.2;
    const h = recognize(m);
    expect(h.pieces[0].low[0]).toBeLessThan(0.05);
    expect(h.pieces[1].low[0]).toBeGreaterThan(0.45);
    const at = (shade: number, id: number, flip = false) => {
      const p = project(flip ? [{ id, flip }] : []);
      p.imported!.rootShade = shade;
      return Math.min(...h.pieces[id].faces.flatMap((f) => [...importedUvs(h, p, columns(p)).subarray(h.starts[f] * 2, h.starts[f] * 2 + 8)].filter((_, i) => i % 2)));
    };
    expect(at(0, 0)).toBeCloseTo(at(100, 0));
    expect(at(0, 1)).toBeGreaterThan(at(100, 1) + 0.2);
    expect(at(0, 1, true)).toBeGreaterThan(at(0, 1) - 0.01);
  });

  it('keeps the place of the head and the extra maps within limits', () => {
    const raw = { ...project(), extraMaps: { blender: ['AO', 'BaseColor', 'x'], glb: 3 }, imported: { key: 'k', head: { size: 999, up: 'a' }, rootShade: -4 } };
    const p = parseProject(JSON.parse(JSON.stringify(raw)));
    expect(p.extraMaps).toEqual({ blender: ['AO'], glb: [] });
    expect(p.imported).toMatchObject({ rootShade: 0, head: { size: 200, up: 0, forward: 0, turn: 0 } });
  });

  it('writes a GLB without textures for Blender', async () => {
    const mesh = mergeMeshes(assembleImported(recognize(three()), project(), columns(project())).map((x) => x.mesh));
    const report = await validateBytes(writeGlb([{ name: 'Hair', mesh, x: 0 }], { materialName: 'M', alpha: 'mask', vertexColors: false, baseColor: null, normal: null }));
    expect(report.issues.numErrors).toBe(0);
    expect(report.info.resources ?? []).not.toContainEqual(expect.objectContaining({ mimeType: 'image/png' }));
  });
});
