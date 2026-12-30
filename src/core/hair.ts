import type { CardRect } from './layout';
import { add, buildMesh, cross, rowOffsets, sweep, unit, type CardMesh, type Frame, type V3 } from './mesh';
import type { Card, Project } from './project';
import { createRng, subSeed } from './rng';

/** One strip of a hairstyle, in centimetres. Layer 0 lies closest to the head. */
export interface Strip { layer: number; width: number; points: number[][]; normals: number[][] }
export type Hairstyles = Record<'female' | 'male', { strips: Strip[] }>;

export interface Piece { index: number; mesh: CardMesh; x: number }

function catmull(p: number[][], u: number): V3 {
  const n = p.length;
  const k = Math.min(n - 2, Math.max(0, Math.floor(u)));
  const f = u - k;
  const at = (i: number, c: number) => (i < 0 ? 2 * p[0][c] - p[1][c] : i >= n ? 2 * p[n - 1][c] - p[n - 2][c] : p[i][c]);
  return [0, 1, 2].map((c) => {
    const [a, b, d, e] = [at(k - 1, c), at(k, c), at(k + 1, c), at(k + 2, c)];
    return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f);
  }) as V3;
}

/** Cards sorted from densest to sparsest and split among the three layers. */
export function cardsByLayer(cards: Card[]): [number[], number[], number[]] {
  const density = (c: Card) => (c.count * c.thickness) / c.width;
  const order = cards.map((_, i) => i).sort((a, b) => density(cards[b]) - density(cards[a]) || a - b);
  const a = Math.ceil(order.length * 0.375);
  const b = Math.ceil(order.length * 0.625);
  const [dense, mid, sparse] = [order.slice(0, a), order.slice(a, b), order.slice(b)];
  return [dense, mid.length ? mid : dense, sparse.length ? sparse : mid.length ? mid : dense];
}

export function buildStrip(strip: Strip, card: Card, uv: CardRect, project: Project, random: number): CardMesh {
  const last = strip.points.length - 1;
  const lift = project.hair.volume / 100 * 2;
  const centre = (t: number): V3 => {
    const u = t * (project.hair.length / 100) * last;
    let p = catmull(strip.points, Math.min(u, last));
    if (u > last) p = add(p, add(strip.points[last] as V3, strip.points[last - 1] as V3, -1), u - last);
    const n = unit(catmull(strip.normals, Math.min(u, last)));
    const m = add(p, n, lift * Math.min(1, 0.15 + t * 2.5));
    return [m[0] / 100, m[1] / 100, m[2] / 100];
  };
  const frameAt = (t: number): Frame => {
    const tan = unit(add(centre(Math.min(1, t + 0.02)), centre(Math.max(0, t - 0.02)), -1));
    const n = unit(catmull(strip.normals, Math.min(last, t * (project.hair.length / 100) * last)));
    const side = unit(cross(n, tan));
    return { centre: centre(t), side, face: cross(tan, side) };
  };
  let length = 0;
  for (let i = 0, a = centre(0); i < 24; i++) {
    const b = centre((i + 1) / 24);
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    a = b;
  }
  const width = (strip.width / 100) * (project.hair.width / 100);
  // Short strips show only the lower part of the texture, so strands are not squashed too much.
  const share = Math.min(1, Math.max(0.55, (length / width) * ((uv.x1 - uv.x0) / (uv.y1 - uv.y0))));
  return sweep(card, { ...uv, y0: uv.y1 - share * (uv.y1 - uv.y0) }, project, width, frameAt, random);
}

/** Meshes for the current style: loose cards in a row, or the strips of a hairstyle. */
export function assemble(project: Project, rects: CardRect[], styles: Hairstyles | null, only?: Set<number>): Piece[] {
  const { style } = project.hair;
  if (style === 'cards' || !styles) {
    const ids = project.cards.map((_, i) => i).filter((i) => !only || only.has(i));
    const meshes = ids.map((i) => buildMesh(project.cards[i], rects[i], project));
    const xs = rowOffsets(meshes.map((m) => m.width));
    return meshes.map((mesh, k) => ({ index: ids[k], mesh, x: xs[k] }));
  }
  const layers = cardsByLayer(project.cards);
  const used = [0, 0, 0];
  return styles[style].strips.flatMap((s, i) => {
    const pool = layers[s.layer];
    const index = pool[used[s.layer]++ % pool.length];
    if (only && !only.has(index)) return [];
    return [{ index, mesh: buildStrip(s, project.cards[index], rects[index], project, createRng(subSeed(1, 4, i))()), x: 0 }];
  });
}

export function mergeMeshes(meshes: CardMesh[]): CardMesh {
  const join = (k: 'positions' | 'normals' | 'tangents' | 'uvs' | 'colors') => {
    const out = new Float32Array(meshes.reduce((s, m) => s + m[k].length, 0));
    let at = 0;
    for (const m of meshes) { out.set(m[k], at); at += m[k].length; }
    return out;
  };
  const indices = new Uint16Array(meshes.reduce((s, m) => s + m.indices.length, 0));
  let at = 0;
  let base = 0;
  for (const m of meshes) {
    m.indices.forEach((v) => { indices[at++] = v + base; });
    base += m.positions.length / 3;
  }
  if (base > 65535) throw new Error('Too many vertices. Lower the segments.');
  return { positions: join('positions'), normals: join('normals'), tangents: join('tangents'), uvs: join('uvs'), colors: join('colors'), indices, width: 0 };
}

export interface HeadMesh { positions: Float32Array; normals: Float32Array; skin: Uint16Array; scalp: Uint16Array }

/** Reads head.bin, written by tools/build_head.py. */
export function parseHead(buffer: ArrayBuffer): HeadMesh {
  const [nv, ni] = new Uint32Array(buffer, 0, 2);
  const at = 8 + nv * 24;
  const all = new Uint16Array(buffer, at, ni);
  const flags = new Uint8Array(buffer, at + ni * 2, ni / 3);
  const pick = (f: number) => all.filter((_, i) => flags[Math.floor(i / 3)] === f);
  return { positions: new Float32Array(buffer, 8, nv * 3), normals: new Float32Array(buffer, 8 + nv * 12, nv * 3), skin: pick(0), scalp: pick(1) };
}
