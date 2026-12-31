import type { ImportedMesh } from './imported';

interface Gltf {
  scene?: number;
  scenes?: { nodes?: number[] }[];
  nodes?: { name?: string; mesh?: number; skin?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  meshes?: { name?: string; primitives: { attributes: Record<string, number>; indices?: number; material?: number; mode?: number; extensions?: Record<string, unknown> }[] }[];
  materials?: { name?: string; alphaMode?: string }[];
  accessors?: { bufferView?: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean; sparse?: unknown }[];
  bufferViews?: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number; extensions?: Record<string, unknown> }[];
}

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const times = (a: number[], b: number[]) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0));

function local(n: NonNullable<Gltf['nodes']>[number]): number[] {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1];
  const [a, b, c] = n.scale ?? [1, 1, 1];
  const t = n.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
    2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...t, 1];
}

/** Reads the hair of a GLB: the meshes called hair or with transparency, or all of them when none stands out. */
export function readGlb(data: ArrayBuffer, name: string): ImportedMesh {
  const dv = new DataView(data);
  if (data.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) throw new Error('Not a GLB file.');
  const jsonLength = dv.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, jsonLength))) as Gltf;
  const bin = 28 + jsonLength;

  const read = (index: number, n: number): Float64Array => {
    const a = gltf.accessors?.[index];
    const view = a?.bufferView === undefined ? undefined : gltf.bufferViews?.[a.bufferView];
    if (!a || !view || view.extensions || a.sparse || view.buffer !== 0) throw new Error('This GLB is compressed. Export it without compression.');
    const kinds: Record<number, [number, (at: number) => number, number]> = {
      5120: [1, (i) => dv.getInt8(i), 127], 5121: [1, (i) => dv.getUint8(i), 255], 5122: [2, (i) => dv.getInt16(i, true), 32767],
      5123: [2, (i) => dv.getUint16(i, true), 65535], 5125: [4, (i) => dv.getUint32(i, true), 1], 5126: [4, (i) => dv.getFloat32(i, true), 1],
    };
    const [bytes, get, max] = kinds[a.componentType];
    const stride = view.byteStride ?? bytes * n;
    const start = bin + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const out = new Float64Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = get(start + i * stride + k * bytes) / (a.normalized ? max : 1);
    return out;
  };

  const found: { hair: boolean; matrix: number[]; part: NonNullable<Gltf['meshes']>[number]['primitives'][number] }[] = [];
  const visit = (index: number, parent: number[], depth: number) => {
    const node = gltf.nodes?.[index];
    if (!node || depth > 100) return;
    const matrix = times(parent, local(node));
    const mesh = node.mesh === undefined ? undefined : gltf.meshes?.[node.mesh];
    for (const part of mesh?.primitives ?? []) {
      if ((part.mode ?? 4) !== 4) continue;
      if (part.extensions?.KHR_draco_mesh_compression) throw new Error('This GLB is compressed. Export it without compression.');
      const material = part.material === undefined ? undefined : gltf.materials?.[part.material];
      const hair = /hair|pelo|card/i.test(`${node.name} ${mesh!.name} ${material?.name}`) || (!!material?.alphaMode && material.alphaMode !== 'OPAQUE');
      // the place of a skinned mesh comes from its bones
      found.push({ hair, matrix: node.skin === undefined ? matrix : IDENTITY, part });
    }
    for (const c of node.children ?? []) visit(c, matrix, depth + 1);
  };
  for (const n of gltf.scenes?.[gltf.scene ?? 0]?.nodes ?? gltf.nodes?.keys() ?? []) visit(n, IDENTITY, 0);
  const parts = found.some((f) => f.hair) ? found.filter((f) => f.hair) : found;
  if (!parts.length) throw new Error('The file has no mesh.');

  const positions: number[] = [];
  const corners: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  for (const { matrix: m, part } of parts) {
    const p = read(part.attributes.POSITION, 3);
    const uv = part.attributes.TEXCOORD_0 === undefined ? null : read(part.attributes.TEXCOORD_0, 2);
    const nor = part.attributes.NORMAL === undefined ? null : read(part.attributes.NORMAL, 3);
    const index = part.indices === undefined ? Float64Array.from({ length: p.length / 3 }, (_, i) => i) : read(part.indices, 1);
    const base = positions.length / 3;
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) positions.push(m[k] * p[i] + m[4 + k] * p[i + 1] + m[8 + k] * p[i + 2] + m[12 + k]);
    // normals need the inverse transpose, which the cofactors give
    const co = [0, 1, 2].map((c) => [0, 1, 2].map((r) => {
      const [c1, c2, r1, r2] = [(c + 1) % 3, (c + 2) % 3, (r + 1) % 3, (r + 2) % 3];
      return m[c1 * 4 + r1] * m[c2 * 4 + r2] - m[c1 * 4 + r2] * m[c2 * 4 + r1];
    }));
    const flipped = [0, 1, 2].reduce((s, r) => s + m[r] * co[0][r], 0) < 0;
    for (let i = 0; i + 2 < index.length; i += 3) {
      const tri = [index[i], index[i + 1], index[i + 2]];
      if (flipped) tri.reverse();
      const at = (v: number) => positions.slice((base + v) * 3, (base + v) * 3 + 3);
      const [a, b, c] = tri.map(at);
      const [e, f] = [b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])];
      const flat = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      for (const v of tri) {
        corners.push(base + v);
        uvs.push(uv ? uv[v * 2] : 0, uv ? uv[v * 2 + 1] : 0);
        const n = nor ? [0, 1, 2].map((r) => [0, 1, 2].reduce((s, k) => s + co[k][r] * nor[v * 3 + k], 0) * (flipped ? -1 : 1)) : flat;
        const l = Math.hypot(...n) || 1;
        normals.push(n[0] / l, n[1] / l, n[2] / l);
      }
    }
  }
  return {
    name, positions: new Float32Array(positions), corners: new Uint32Array(corners), sizes: new Uint32Array(corners.length / 3).fill(3),
    uvs: uvs.some((v) => v) ? new Float32Array(uvs) : null, normals: new Float32Array(normals),
  };
}
