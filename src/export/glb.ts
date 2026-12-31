import type { CardMesh } from '../core/mesh';

export interface GlbCard { name: string; mesh: CardMesh; x: number }
/** Untextured object with one plain colour per part. */
export interface GlbSolid {
  name: string; positions: Float32Array; normals: Float32Array;
  parts: { indices: Uint16Array; material: string; color: [number, number, number] }[];
}

export interface GlbOptions {
  solid?: GlbSolid;
  materialName: string;
  alpha: 'mask' | 'blend';
  vertexColors: boolean;
  /** PNG bytes to embed, a file name to reference next to the GLB, or nothing. */
  baseColor: Uint8Array | string | null;
  /** Must be OpenGL (Y up), as the glTF format requires. */
  normal: Uint8Array | string | null;
}

export const ALPHA_CUTOFF = 0.35;

const pad4 = (n: number) => (n + 3) & ~3;

export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((n) => {
    let out = n;
    for (let i = 2; used.has(out); i++) out = `${n} ${i}`;
    used.add(out);
    return out;
  });
}

/**
 * Minimal GLB writer. three's GLTFExporter re-encodes textures through a canvas,
 * which erases the colour stored under alpha 0; here the PNG bytes are used as they are.
 */
export function writeGlb(cards: GlbCard[], o: GlbOptions): Uint8Array<ArrayBuffer> {
  const views: { buffer: 0; byteOffset: number; byteLength: number; target?: number }[] = [];
  const blobs: Uint8Array[] = [];
  let size = 0;
  const view = (data: Uint8Array, target?: number) => {
    views.push({ buffer: 0, byteOffset: size, byteLength: data.byteLength, ...(target ? { target } : {}) });
    blobs.push(data);
    size += pad4(data.byteLength);
    return views.length - 1;
  };
  const accessors: Record<string, unknown>[] = [];
  const accessor = (data: Float32Array | Uint16Array | Uint32Array, type: string, n: number, target: number, bounds = false) => {
    const minMax: Record<string, number[]> = {};
    if (bounds) {
      minMax.min = Array(n).fill(Infinity);
      minMax.max = Array(n).fill(-Infinity);
      data.forEach((x, i) => {
        minMax.min[i % n] = Math.min(minMax.min[i % n], x);
        minMax.max[i % n] = Math.max(minMax.max[i % n], x);
      });
    }
    accessors.push({
      bufferView: view(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), target),
      componentType: data instanceof Float32Array ? 5126 : data instanceof Uint32Array ? 5125 : 5123, count: data.length / n, type, ...minMax,
    });
    return accessors.length - 1;
  };
  const image = (src: Uint8Array | string, name: string) =>
    typeof src === 'string' ? { uri: encodeURI(src) } : { name, mimeType: 'image/png', bufferView: view(src) };

  const names = uniqueNames([...cards.map((c) => c.name), ...(o.solid ? [o.solid.name] : [])]);
  const meshes: { name: string; primitives: object[] }[] = cards.map(({ mesh: m }, i) => ({
    name: names[i],
    primitives: [{
      attributes: {
        POSITION: accessor(m.positions, 'VEC3', 3, 34962, true),
        NORMAL: accessor(m.normals, 'VEC3', 3, 34962),
        TANGENT: accessor(m.tangents, 'VEC4', 4, 34962),
        TEXCOORD_0: accessor(m.uvs, 'VEC2', 2, 34962),
        ...(o.vertexColors ? { COLOR_0: accessor(m.colors, 'VEC4', 4, 34962) } : {}),
      },
      indices: accessor(m.indices, 'SCALAR', 1, 34963),
      material: 0,
    }],
  }));
  const nodes = cards.map((c, i) => ({ name: names[i], mesh: i, translation: [c.x, 0, 0] }));
  if (o.solid) {
    const s = o.solid;
    const attributes = { POSITION: accessor(s.positions, 'VEC3', 3, 34962, true), NORMAL: accessor(s.normals, 'VEC3', 3, 34962) };
    const name = names[cards.length];
    meshes.push({ name, primitives: s.parts.map((p, i) => ({ attributes, indices: accessor(p.indices, 'SCALAR', 1, 34963), material: i + 1 })) });
    nodes.push({ name, mesh: cards.length, translation: [0, 0, 0] });
  }
  const textured = o.baseColor !== null && o.normal !== null;
  const images = textured ? [image(o.baseColor!, `${o.materialName}_BaseColor`), image(o.normal!, `${o.materialName}_Normal`)] : [];
  const json = {
    asset: { version: '2.0', generator: 'HairCards' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials: [{
      name: o.materialName,
      doubleSided: true,
      ...(o.alpha === 'mask' ? { alphaMode: 'MASK', alphaCutoff: ALPHA_CUTOFF } : { alphaMode: 'BLEND' }),
      pbrMetallicRoughness: { ...(textured ? { baseColorTexture: { index: 0 } } : {}), metallicFactor: 0, roughnessFactor: 0.5 },
      ...(textured ? { normalTexture: { index: 1 } } : {}),
    }, ...(o.solid?.parts ?? []).map((p) => ({
      name: p.material, pbrMetallicRoughness: { baseColorFactor: [...p.color, 1], metallicFactor: 0, roughnessFactor: 0.8 },
    }))],
    ...(textured ? {
      textures: [{ source: 0, sampler: 0 }, { source: 1, sampler: 0 }],
      samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images,
    } : {}),
    accessors, bufferViews: views, buffers: [{ byteLength: size }],
  };

  const text = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = pad4(text.length);
  const out = new Uint8Array(12 + 8 + jsonLen + 8 + size);
  const dv = new DataView(out.buffer);
  const u32 = (at: number, ...v: number[]) => v.forEach((x, i) => dv.setUint32(at + i * 4, x, true));
  u32(0, 0x46546c67, 2, out.length, jsonLen, 0x4e4f534a);
  out.fill(0x20, 20, 20 + jsonLen);
  out.set(text, 20);
  u32(20 + jsonLen, size, 0x004e4942);
  blobs.forEach((b, i) => out.set(b, 28 + jsonLen + views[i].byteOffset));
  return out;
}
