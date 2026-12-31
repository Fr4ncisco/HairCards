import type { CardRect } from './layout';
import { add, buildMesh, cross, rowOffsets, sweep, unit, widthFactor, type CardMesh, type Frame, type V3 } from './mesh';
import { CARD_CHOICE, onHead, type Card, type Project, type StripEdit, type StyleName, type Zone } from './project';
import { createRng, subSeed } from './rng';
import type { Skull } from './skull';
import { surfaceStrips } from './surface';

/** One strip of a hairstyle, in centimetres. Layer 0 lies closest to the head. */
export interface Strip { layer: number; width: number; points: number[][]; normals: number[][]; widths?: number[]; rolls?: number[]; drawn?: number }
export type Hairstyles = Record<Exclude<StyleName, 'custom'>, { strips: Strip[] }>;
/** Strips a hairstyle starts with. */
export const baseStrips = (styles: Hairstyles, style: StyleName): Strip[] => (style === 'custom' ? [] : styles[style].strips);

/** `index` is the card it shows. `strip` identifies the strip in a hairstyle. */
export interface Piece { index: number; mesh: CardMesh; x: number; strip?: number }

/** Point of a curve that passes through all of `p`; `u` goes from 0 to the last index. */
export function curvePoint(p: number[][], u: number): V3 {
  const n = p.length;
  const k = Math.min(n - 2, Math.max(0, Math.floor(u)));
  const f = u - k;
  const at = (i: number, c: number) => (i < 0 ? 2 * p[0][c] - p[1][c] : i >= n ? 2 * p[n - 1][c] - p[n - 2][c] : p[i][c]);
  return [0, 1, 2].map((c) => {
    const [a, b, d, e] = [at(k - 1, c), at(k, c), at(k + 1, c), at(k + 2, c)];
    return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f);
  }) as V3;
}

/** Cards a hairstyle may use on its own. All of them when every one was left out. */
function automatic(cards: Card[]): number[] {
  const all = cards.map((_, i) => i);
  const some = all.filter((i) => cards[i].auto);
  return some.length ? some : all;
}

/** Automatic cards sorted from densest to sparsest and split among the three layers. */
export function cardsByLayer(cards: Card[]): [number[], number[], number[]] {
  const density = (c: Card) => (c.count * c.thickness) / c.width;
  const order = automatic(cards).sort((a, b) => density(cards[b]) - density(cards[a]) || a - b);
  const a = Math.ceil(order.length * 0.375);
  const b = Math.ceil(order.length * 0.625);
  const [dense, mid, sparse] = [order.slice(0, a), order.slice(a, b), order.slice(b)];
  return [dense, mid.length ? mid : dense, sparse.length ? sparse : mid.length ? mid : dense];
}

/** How far the volume setting pushes a strip outwards at `t`, in centimetres. */
export const volumeLift = (project: Project, t: number) => (project.hair.volume / 100) * 2 * Math.min(1, 0.15 + t * 2.5);

/** Value between the points of a strip. Smooth, and never beyond the values at both sides. */
function between(values: number[], u: number): number {
  const k = Math.min(values.length - 2, Math.max(0, Math.floor(u)));
  const f = Math.min(1, Math.max(0, u - k));
  return values[k] + (values[k + 1] - values[k]) * f * f * (3 - 2 * f);
}

/** Position on a curve by length, so the hair does not stretch where its points are far apart. `partOf` is the way back. */
function byLength(points: number[][]): { place(part: number): number; partOf(point: number): number } {
  const last = points.length - 1;
  const n = last * 12;
  const sums = [0];
  for (let i = 1, a = curvePoint(points, 0); i <= n; i++) {
    const b = curvePoint(points, (i / n) * last);
    sums.push(sums[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    a = b;
  }
  const total = sums[n] || 1;
  const end = Math.hypot(...[0, 1, 2].map((c) => points[last][c] - points[last - 1][c])) || 1;
  const place = (part: number) => {
    const s = part * total;
    if (s >= total) return last + (s - total) / end;
    let i = 1;
    while (sums[i] < s) i++;
    return ((i - 1 + (s - sums[i - 1]) / (sums[i] - sums[i - 1] || 1)) / n) * last;
  };
  const partOf = (point: number) => {
    const at = Math.min(n, Math.max(0, (point / last) * n));
    const i = Math.min(n - 1, Math.floor(at));
    return (sums[i] + (sums[i + 1] - sums[i]) * (at - i)) / total;
  };
  return { place, partOf };
}

/** Where a strip is and which way it faces, in metres. `width` leaves out the changes along the strip. */
export interface StripPath { width: number; length: number; frameAt(t: number): Frame; /** `t` of a point of the curve. */ timeOf(point: number): number }

export function stripPath(strip: Strip, card: Card, project: Project, skull: Skull | null = null): StripPath {
  const last = strip.points.length - 1;
  const scale = project.hair.length / (strip.drawn ?? 100);
  const { place, partOf } = byLength(strip.points);
  const width = (strip.width / 100) * (project.hair.width / 100);
  const curve = (t: number): V3 => {
    const u = place(t * scale);
    let p = curvePoint(strip.points, Math.min(u, last));
    if (u > last) p = add(p, add(strip.points[last] as V3, strip.points[last - 1] as V3, -1), u - last);
    const m = add(p, unit(curvePoint(strip.normals, Math.min(u, last))), volumeLift(project, t));
    return [m[0] / 100, m[1] / 100, m[2] / 100];
  };
  let length = 0;
  for (let i = 0, a = curve(0); i < 24; i++) {
    const b = curve((i + 1) / 24);
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    a = b;
  }
  const normal = (t: number) => unit(curvePoint(strip.normals, Math.min(last, place(t * scale))));
  const roll = (t: number) => (card.twist * Math.PI / 180) * t;
  const { widths, rolls } = strip;
  const own = (t: number) => (rolls ? (between(rolls, place(t * scale)) * Math.PI) / 180 : 0);
  const wide = (t: number) => (widths ? between(widths, place(t * scale)) / 100 : 1);
  // Wave and twist of the card. Both only push outwards, so they never enter the head.
  // Waves keep the size in centimetres they have on the card, so short hair does not get cramped.
  const cycles = card.meshWaveCycles * (length * 100 / card.meshLength);
  const base = (t: number): V3 => {
    const wave = (1 + Math.sin(t * cycles * Math.PI * 2)) * (card.meshWave / 100) * 0.15 * length * Math.min(1, t * 4);
    const edge = Math.abs(Math.sin(roll(t))) * (width / 2) * widthFactor(card, t);
    return wave + edge ? add(curve(t), normal(t), wave + edge) : curve(t);
  };
  const step = card.meshWave ? Math.min(0.02, 0.02 / Math.max(cycles, 1)) : 0.02;
  const axes = (t: number, middle: (t: number) => V3, angle: number) => {
    const tan = unit(add(middle(Math.min(Math.max(1, t), t + step)), middle(Math.max(0, t - step)), -1));
    const side = unit(cross(normal(t), tan));
    const face = cross(tan, side);
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return { side: add([side[0] * c, side[1] * c, side[2] * c], face, s), face: add([face[0] * c, face[1] * c, face[2] * c], side, -s) };
  };
  // A point turned or widened by hand moves away from the head only when its edges would go deeper than before.
  const cup = (card.cup * Math.PI) / 180;
  const shaped = !!skull && !!(widths || rolls);
  const depth = (p: V3, { side, face }: Pick<Frame, 'side' | 'face'>, half: number) => {
    const [x, z] = cup > 1e-3 ? [(2 * half / cup) * Math.sin(cup / 2), (2 * half / cup) * (Math.cos(cup / 2) - 1)] : [half, 0];
    return Math.min(...[-1, 1].map((k) => {
      const q = add(add(p, side, k * x), face, z);
      return skull!.distance([q[0] * 100, q[1] * 100, q[2] * 100]);
    }));
  };
  const lift = (p: V3, t: number, frame: Pick<Frame, 'side' | 'face'>): V3 => {
    if (!shaped || (Math.abs(own(t)) < 1e-3 && wide(t) <= 1)) return p;
    const half = (width / 2) * widthFactor(card, t);
    const goal = Math.min(0.05, depth(base(t), axes(t, base, roll(t)), half));
    const n = normal(t);
    for (let i = 0; i < 20; i++) {
      const need = goal - depth(p, frame, half * wide(t));
      if (need < 0.005) break;
      p = add(p, n, (need * 1.2) / 100);
    }
    return p;
  };
  const centre = (t: number): V3 => (shaped ? lift(base(t), t, axes(t, base, roll(t) + own(t))) : base(t));
  const frameAt = (t: number): Frame => {
    const frame = axes(t, centre, roll(t) + own(t));
    // moving away tilts the strip a little, so its edges are checked again
    return { centre: lift(centre(t), t, frame), ...frame, scale: wide(t) };
  };
  return { width, length, frameAt, timeOf: (point) => partOf(point) / scale };
}

export function buildStrip(strip: Strip, card: Card, uv: CardRect, project: Project, random: number, skull: Skull | null = null): CardMesh {
  const { width, length, frameAt } = stripPath(strip, card, project, skull);
  // Short strips show only the lower part of the texture, so strands are not squashed too much.
  // Cards with uneven roots show it all: cutting the texture would leave a straight root.
  const share = card.rootVar ? 1 : Math.min(1, Math.max(0.55, (length / width) * ((uv.x1 - uv.x0) / (uv.y1 - uv.y0))));
  return sweep(card, { ...uv, y0: uv.y1 - share * (uv.y1 - uv.y0) }, project, width, frameAt, random);
}

/** Part of the head a strip belongs to. Uses only its curve, so it works for any hairstyle. */
export function zoneOf({ points }: Pick<Strip, 'points'>): Zone {
  const [x, y, z] = [0, 1, 2].map((c) => points.reduce((s, p) => s + p[c], 0) / points.length);
  if (z > 4.5 || (points[0][2] > 4.5 && points[0][1] > 7)) return 'front';
  if (y > 8) return 'top';
  return Math.atan2(Math.abs(x), z + 1.2) > (120 * Math.PI) / 180 ? 'back' : 'sides';
}

function randomCard({ cards, hair }: Project, id: number): number {
  const pool = automatic(cards);
  return pool[Math.floor(createRng(subSeed(hair.shuffle, 5, id))() * pool.length)];
}

/** Card for a strip added by hand: the choice of its zone, on its own turn. */
function cardForAdded(project: Project, strip: Strip, id: number): number {
  const layers = cardsByLayer(project.cards);
  const choice = project.hair[zoneOf(strip)];
  if (choice === 'random') return randomCard(project, id);
  const named = project.cards.findIndex((c) => CARD_CHOICE + c.name === choice);
  const level = ['dense', 'medium', 'sparse'].indexOf(choice);
  const pool = layers[level < 0 ? strip.layer : level];
  return named >= 0 ? named : pool[id % pool.length];
}

/** Card index for every strip of the original hairstyle. Changing one zone leaves the others as they were. */
export function assignCards(project: Project, strips: Strip[]): number[] {
  const { cards, hair } = project;
  const layers = cardsByLayer(cards);
  const perLayer = [0, 0, 0];
  const perZone: Record<Zone, number> = { front: 0, top: 0, sides: 0, back: 0 };
  return strips.map((s, i) => {
    const pool = layers[s.layer];
    const auto = pool[perLayer[s.layer]++ % pool.length];
    const zone = zoneOf(s);
    const turn = perZone[zone]++;
    const choice = hair[zone];
    if (choice === 'random') return randomCard(project, i);
    if (choice.startsWith(CARD_CHOICE)) {
      const k = cards.findIndex((c) => c.name === choice.slice(CARD_CHOICE.length));
      return k < 0 ? auto : k;
    }
    const level = ['dense', 'medium', 'sparse'].indexOf(choice);
    return level < 0 ? auto : layers[level][turn % layers[level].length];
  });
}

/** Meshes for the current style: loose cards in a row, or the strips of a hairstyle. With `skull`, changed strips keep out of the head. */
export function assemble(project: Project, rects: CardRect[], styles: Hairstyles | null, only?: Set<number>, skull: Skull | null = null): Piece[] {
  const { style } = project.hair;
  if (!onHead(style) || !styles) {
    const ids = project.cards.map((_, i) => i).filter((i) => !only || only.has(i));
    const meshes = ids.map((i) => buildMesh(project.cards[i], rects[i], project));
    const xs = rowOffsets(meshes.map((m) => m.width));
    return meshes.map((mesh, k) => ({ index: ids[k], mesh, x: xs[k] }));
  }
  const strips = baseStrips(styles, style);
  // Cards are dealt over the original strips, so moving or deleting one never changes the others.
  const chosen = assignCards(project, strips);
  const edits = new Map(project.edits[style].map((e) => [e.id, e]));
  const added = [...project.edits[style].filter((e) => e.id >= strips.length), ...project.surfaces[style].flatMap((s) => surfaceStrips(s, skull))];
  const all: [number, Strip, StripEdit | undefined][] = [
    ...strips.map((s, i): [number, Strip, StripEdit | undefined] => [i, edits.get(i) ?? s, edits.get(i)]),
    ...added.map((e): [number, Strip, StripEdit] => [e.id, e, e])];
  return all.flatMap(([id, s, edit]) => {
    if (edit?.gone) return [];
    const own = edit ? project.cards.findIndex((c) => CARD_CHOICE + c.name === edit.card) : -1;
    const index = own >= 0 ? own : chosen[id] ?? cardForAdded(project, s, id);
    if (only && !only.has(index)) return [];
    return [{ index, strip: id, mesh: buildStrip(s, project.cards[index], rects[index], project, createRng(subSeed(1, 4, id))(), skull), x: 0 }];
  });
}

export function mergeMeshes(meshes: CardMesh[]): CardMesh {
  const join = (k: 'positions' | 'normals' | 'tangents' | 'uvs' | 'colors') => {
    const out = new Float32Array(meshes.reduce((s, m) => s + m[k].length, 0));
    let at = 0;
    for (const m of meshes) { out.set(m[k], at); at += m[k].length; }
    return out;
  };
  const count = meshes.reduce((s, m) => s + m.positions.length / 3, 0);
  const indices = new (count > 65535 ? Uint32Array : Uint16Array)(meshes.reduce((s, m) => s + m.indices.length, 0));
  let at = 0;
  let base = 0;
  for (const m of meshes) {
    m.indices.forEach((v) => { indices[at++] = v + base; });
    base += m.positions.length / 3;
  }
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
