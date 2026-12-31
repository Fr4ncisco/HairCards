import type { Piece } from './hair';
import { cardsByLayer } from './hair';
import { atlasHeight, type CardRect } from './layout';
import { add, cross, unit, type CardMesh, type V3 } from './mesh';
import { CARD_CHOICE, IMPORT_DEFAULTS, type Card, type ImportedPiece, type Project } from './project';
import { createRng, subSeed } from './rng';

/** Hair made elsewhere, in metres and Y up. Faces keep their corners, so quads stay quads. */
export interface ImportedMesh {
  name: string;
  positions: Float32Array;
  /** Corners of each face. */
  sizes: Uint32Array;
  /** Vertex of each corner. */
  corners: Uint32Array;
  /** Two values per corner, V growing downwards as in glTF. Null when it has none. */
  uvs: Float32Array | null;
  /** Three values per corner. */
  normals: Float32Array;
}

/** A card found in an imported mesh. Its number is its place in the list. */
export interface Found {
  faces: number[];
  length: number;
  width: number;
  /** 0 for the pieces that cover the head, 2 for thin ones on top. */
  level: 0 | 1 | 2;
  /** Centre and size of its place across the original texture. */
  from: [number, number];
  /** How low its root and its tip are: 0 at the top of the hair, 1 at the bottom. */
  low: [number, number];
}
export interface ImportedHair {
  mesh: ImportedMesh;
  key: string;
  pieces: Found[];
  /** Two values per corner: across the piece, and from root (0) to tip (1). */
  along: Float32Array;
  /** First corner of each face. */
  starts: Uint32Array;
  centre: V3;
  size: number;
}

export const MAX_FACES = 400_000;

/** Tells one mesh from another, to know whether saved choices belong to it. */
export function meshKey({ positions, corners }: Pick<ImportedMesh, 'positions' | 'corners'>): string {
  let a = 2166136261;
  const mix = (v: number) => { a = Math.imul(a ^ v, 16777619); };
  for (const p of positions) mix(Math.round(p * 1e4));
  for (const c of corners) mix(c);
  return `${corners.length}-${(a >>> 0).toString(36)}`;
}

function finder(n: number) {
  const parent = Uint32Array.from({ length: n }, (_, i) => i);
  const find = (a: number) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  return { find, join: (a: number, b: number) => { parent[find(a)] = find(b); } };
}

const range = (values: number[]): [number, number] => values.reduce<[number, number]>(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [Infinity, -Infinity]);

/** Finds the cards of a hair mesh: parts that are together in its UVs, or loose parts when the UVs do not help. */
export function recognize(mesh: ImportedMesh): ImportedHair {
  const { positions, sizes, corners, uvs } = mesh;
  if (!sizes.length) throw new Error('The mesh has no faces.');
  if (sizes.length > MAX_FACES) throw new Error(`The mesh has more than ${MAX_FACES} faces.`);
  const starts = new Uint32Array(sizes.length);
  for (let f = 1; f < sizes.length; f++) starts[f] = starts[f - 1] + sizes[f - 1];
  const at = (c: number): V3 => { const v = corners[c] * 3; return [positions[v], positions[v + 1], positions[v + 2]]; };
  const box = [0, 1, 2].map((k) => { let [a, b] = [Infinity, -Infinity]; for (const v of corners) { const p = positions[v * 3 + k]; a = Math.min(a, p); b = Math.max(b, p); } return [a, b]; });
  const centre = box.map(([a, b]) => (a + b) / 2) as V3;
  const size = Math.max(...box.map(([a, b]) => b - a)) || 1;

  // vertices split by the exporter count as one when they are in the same place
  const same = (withUv: boolean) => {
    const ids = new Map<string, number>();
    return Uint32Array.from(corners, (_, c) => {
      const p = at(c).map((v) => Math.round((v / size) * 1e5));
      const key = withUv ? `${p}|${Math.round(uvs![c * 2] * 1e4)},${Math.round(uvs![c * 2 + 1] * 1e4)}` : `${p}`;
      let id = ids.get(key);
      if (id === undefined) ids.set(key, id = ids.size);
      return id;
    });
  };
  const split = (ids: Uint32Array): number[][] => {
    const { find, join } = finder(sizes.length);
    const edges = new Map<number, number>();
    for (let f = 0; f < sizes.length; f++) for (let k = 0; k < sizes[f]; k++) {
      const [a, b] = [ids[starts[f] + k], ids[starts[f] + ((k + 1) % sizes[f])]];
      const edge = Math.min(a, b) * corners.length + Math.max(a, b);
      const other = edges.get(edge);
      if (other === undefined) edges.set(edge, f);
      else join(f, other);
    }
    const groups = new Map<number, number[]>();
    for (let f = 0; f < sizes.length; f++) {
      const g = groups.get(find(f));
      if (g) g.push(f);
      else groups.set(find(f), [f]);
    }
    return [...groups.values()];
  };

  const triangles = (faces: number[], use: (a: number, b: number, c: number) => void) => {
    for (const f of faces) for (let k = 2; k < sizes[f]; k++) use(starts[f], starts[f] + k - 1, starts[f] + k);
  };
  const cornersOf = (faces: number[]) => faces.flatMap((f) => Array.from({ length: sizes[f] }, (_, k) => starts[f] + k));
  const areaOf = (faces: number[]) => {
    let sum = 0;
    triangles(faces, (a, b, c) => { const p = at(a); sum += Math.hypot(...cross(add(at(b), p, -1), add(at(c), p, -1))) / 2; });
    return sum;
  };

  const along = new Float32Array(corners.length * 2);
  let groups: number[][] = [];
  if (uvs && uvs.some((v) => v !== uvs[0])) {
    groups = split(same(true));
    // faces unwrapped one by one say nothing about the cards
    if (groups.length > 3 && groups.length > sizes.length / 3) groups = [];
  }
  const useful = groups.length > 0;
  const areas: number[] = [];
  const from: [number, number][] = [];
  if (useful) {
    const info = groups.map((faces) => {
      const cs = cornersOf(faces);
      const [u, v] = [0, 1].map((k) => range(cs.map((c) => uvs![c * 2 + k])));
      const spans = [u[1] - u[0], v[1] - v[0]];
      const sum = [0, 0];
      let area = 0;
      triangles(faces, (a, b, c) => {
        const [e, f] = [add(at(b), at(a), -1), add(at(c), at(a), -1)];
        const [du, dv, eu, ev] = [uvs![b * 2] - uvs![a * 2], uvs![b * 2 + 1] - uvs![a * 2 + 1], uvs![c * 2] - uvs![a * 2], uvs![c * 2 + 1] - uvs![a * 2 + 1]];
        const det = du * ev - eu * dv;
        const w = Math.hypot(...cross(e, f)) / 2;
        if (Math.abs(det) < 1e-12) return;
        area += w;
        sum[0] += w * Math.hypot(...[0, 1, 2].map((k) => (e[k] * ev - f[k] * dv) / det));
        sum[1] += w * Math.hypot(...[0, 1, 2].map((k) => (f[k] * du - e[k] * eu) / det));
      });
      return { cs, u, v, long: [spans[0] * sum[0], spans[1] * sum[1]], area };
    });
    // hair runs the same way over most textures, so short pieces follow the rest
    const vertical = info.reduce((s, i) => s + (i.long[1] >= i.long[0] ? i.area : -i.area), 0) >= 0;
    for (const { cs, u, v, long } of info) {
      const ratio = long[1] / (long[0] || 1e-9);
      const down = ratio > 3 || (vertical && ratio > 1 / 3);
      const [s, t] = down ? [u, v] : [v, u];
      for (const c of cs) {
        along[c * 2] = (uvs![c * 2 + (down ? 0 : 1)] - s[0]) / (s[1] - s[0] || 1);
        along[c * 2 + 1] = (uvs![c * 2 + (down ? 1 : 0)] - t[0]) / (t[1] - t[0] || 1);
      }
      from.push([(s[0] + s[1]) / 2, s[1] - s[0]]);
    }
  } else {
    const ids = same(false);
    groups = split(ids);
    for (const faces of groups) { unroll(cornersOf(faces), faces, ids, { at, sizes, starts, area: areaOf(faces) }, along); from.push([0, 0]); }
  }
  groups.forEach((faces) => areas.push(areaOf(faces)));

  // The root is the higher end. Pieces that lie flat follow the direction of the others.
  const ends = groups.map((faces) => {
    const cs = cornersOf(faces);
    const bins = Array.from({ length: 10 }, () => ({ p: [0, 0, 0] as V3, t: 0, n: 0 }));
    for (const c of cs) { const b = bins[Math.min(9, Math.floor(along[c * 2 + 1] * 10))]; b.p = add(b.p, at(c), 1); b.t += along[c * 2 + 1]; b.n++; }
    const used = bins.filter((b) => b.n);
    const line = used.map(({ p, n }): V3 => [p[0] / n, p[1] / n, p[2] / n]);
    const last = used[used.length - 1];
    const seen = last.t / last.n - used[0].t / used[0].n; // part of the piece between the first and last steps
    const steps = line.slice(1).reduce((s, p, i) => s + Math.hypot(...add(p, line[i], -1)), 0);
    const length = Math.max(steps / (seen || 1), size * 1e-4);
    return { cs, length, drop: (line[0][1] - line[line.length - 1][1]) / length };
  });
  const vote = useful ? ends.reduce((s, e, i) => s + (Math.abs(e.drop) > 0.25 ? Math.sign(e.drop) * areas[i] : 0), 0) : 0;
  for (const { cs, drop } of ends) {
    if ((Math.abs(drop) > 0.25 || !vote ? drop : vote) < 0) for (const c of cs) along[c * 2 + 1] = 1 - along[c * 2 + 1];
  }

  // Pieces with others outside them, and the widest ones, cover the head.
  const shell = new Float32Array(16 * 8);
  const place = (c: number) => {
    const p = add(at(c), centre, -1);
    const r = Math.hypot(...p);
    return { r, bin: Math.min(15, Math.floor((Math.atan2(p[2], p[0]) / Math.PI + 1) * 8)) + 16 * Math.min(7, Math.floor((p[1] / (r || 1) + 1) * 4)) };
  };
  for (let c = 0; c < corners.length; c++) { const { r, bin } = place(c); shell[bin] = Math.max(shell[bin], r); }
  const widths = ends.map((e, i) => areas[i] / e.length);
  const level = groups.map((): 0 | 1 | 2 => 0);
  const outer = groups.map((_, i) => i).filter((i) => {
    const { cs } = ends[i];
    return cs.reduce((s, c) => { const { r, bin } = place(c); return s + shell[bin] - r; }, 0) / cs.length < size * 0.12;
  }).sort((a, b) => widths[b] - widths[a]);
  const total = outer.reduce((s, i) => s + areas[i], 0);
  let covered = 0;
  for (const i of outer) {
    level[i] = covered < total * 0.65 ? 0 : covered < total * 0.92 ? 1 : 2;
    covered += areas[i];
  }
  const [bottom, top] = box[1];
  const low = ends.map(({ cs }) => [0, 1].map((end) => {
    let [sum, n] = [0, 0];
    for (const c of cs) if (Math.abs(along[c * 2 + 1] - end) < 0.12) { sum += at(c)[1]; n++; }
    return n ? (top - sum / n) / (top - bottom || 1) : 0;
  }) as [number, number]);
  return {
    mesh, key: meshKey(mesh), along, starts, centre, size,
    pieces: groups.map((faces, i) => ({ faces, length: ends[i].length, width: widths[i], level: level[i], from: from[i], low: low[i] })),
  };
}

/** Coordinates along and across a loose part without useful UVs, from the distance over its surface. */
function unroll(cs: number[], faces: number[], ids: Uint32Array, { at, sizes, starts, area }: { at(c: number): V3; sizes: Uint32Array; starts: Uint32Array; area: number }, along: Float32Array): void {
  const place = new Map<number, V3>();
  const near = new Map<number, Map<number, number>>();
  const normal = new Map<number, V3>();
  for (const c of cs) { place.set(ids[c], at(c)); if (!near.has(ids[c])) near.set(ids[c], new Map()); }
  const gap = (a: number, b: number) => Math.hypot(...add(place.get(a)!, place.get(b)!, -1));
  for (const f of faces) {
    const loop = Array.from({ length: sizes[f] }, (_, k) => ids[starts[f] + k]);
    const n = cross(add(place.get(loop[1])!, place.get(loop[0])!, -1), add(place.get(loop[loop.length - 1])!, place.get(loop[0])!, -1));
    for (const a of loop) {
      normal.set(a, add(normal.get(a) ?? [0, 0, 0], n, 1));
      for (const b of loop) if (a !== b) near.get(a)!.set(b, gap(a, b)); // diagonals of a face too
    }
  }
  const reach = (sources: number[]) => {
    const far = new Map(sources.map((s) => [s, 0]));
    const open = new Set(sources);
    while (open.size) {
      let v = -1;
      for (const o of open) if (v < 0 || far.get(o)! < far.get(v)!) v = o;
      open.delete(v);
      for (const [b, d] of near.get(v)!) if (far.get(v)! + d < (far.get(b) ?? Infinity) - 1e-12) { far.set(b, far.get(v)! + d); open.add(b); }
    }
    return far;
  };
  const last = (m: Map<number, number>) => [...m].reduce((a, b) => (b[1] > a[1] ? b : a));
  const all = [...place.keys()];
  const [corner] = last(reach([all[0]]));
  const first = reach([corner]);
  const [, length] = last(first);
  // the short edge at that end: close to the corner, and level with it along the way the hair goes
  const width = area / (length || 1);
  const o = place.get(corner)!;
  const ahead = all.filter((v) => first.get(v)! > width * 1.5 && first.get(v)! < width * 4);
  const way = unit((ahead.length ? ahead : all).reduce<V3>((sum, v) => add(sum, add(place.get(v)!, o, -1), 1), [0, 0, 0]));
  const start = all.filter((v) => {
    const d = add(place.get(v)!, o, -1);
    return v === corner || (first.get(v)! < width * 1.4 && d[0] * way[0] + d[1] * way[1] + d[2] * way[2] < width * 0.3);
  });
  const t = reach(start);
  const [, long] = last(t);
  // sideways position from the middle of every stretch
  const bins = Math.max(2, Math.min(24, Math.round(length / (width || 1)) * 2));
  const mid = Array.from({ length: bins + 1 }, () => ({ p: [0, 0, 0] as V3, n: [0, 0, 0] as V3, w: 0 }));
  for (const v of all) {
    const u = (t.get(v)! / (long || 1)) * bins;
    const i = Math.min(bins - 1, Math.floor(u));
    for (const [k, w] of [[i, 1 - (u - i)], [i + 1, u - i]]) { const m = mid[k]; m.p = add(m.p, place.get(v)!, w); m.n = add(m.n, normal.get(v)!, w); m.w += w; }
  }
  const line = mid.filter((m) => m.w > 1e-6).map((m) => ({ p: [m.p[0] / m.w, m.p[1] / m.w, m.p[2] / m.w] as V3, n: unit(m.n) }));
  const across = new Map<number, number>();
  for (const v of all) {
    const i = Math.min(line.length - 1, Math.round((t.get(v)! / (long || 1)) * (line.length - 1)));
    const way = unit(add(line[Math.min(line.length - 1, i + 1)].p, line[Math.max(0, i - 1)].p, -1));
    const side = unit(cross(line[i].n, way));
    const off = add(place.get(v)!, line[i].p, -1);
    across.set(v, off[0] * side[0] + off[1] * side[1] + off[2] * side[2]);
  }
  const half = Math.max(...[...across.values()].map(Math.abs)) || 1;
  for (const c of cs) {
    along[c * 2] = Math.min(1, Math.max(0, (across.get(ids[c])! / half + 1) / 2));
    along[c * 2 + 1] = t.get(ids[c])! / (long || 1);
  }
}

/** Card every piece shows: its own choice, or one that suits its size and place. */
export function dealCards(hair: ImportedHair, project: Project): number[] {
  const { cards } = project;
  const own = new Map(project.imported?.pieces.map((p) => [p.id, p]));
  const layers = cardsByLayer(cards);
  const all = [...new Set(layers.flat())];
  return hair.pieces.map((piece, i) => {
    const choice = own.get(i)?.card ?? 'auto';
    const named = cards.findIndex((c) => CARD_CHOICE + c.name === choice);
    if (named >= 0) return named;
    const level = ['dense', 'medium', 'sparse'].indexOf(choice);
    const pool = choice === 'random' ? all : layers[level < 0 ? piece.level : level];
    return pool[Math.floor(createRng(subSeed(project.imported?.shuffle ?? 1, 7, i))() * pool.length)];
  });
}

/**
 * Part of the card, from its root, that a piece leaves out. The root of the texture is dark. On pieces that start
 * far below the crown it would show as a dark patch in the middle of the hair.
 */
export const skipRoot = (low: number, shade: number) => Math.min(0.45, Math.max(0, (low - 0.12) / 0.88)) * (1 - shade / 100);

/** Turns the place on a piece into a place in the texture, V downwards from 0 to 1. */
function mapping(piece: Found, set: ImportedPiece | undefined, card: Card, rect: CardRect, height: number, shade: number): (s: number, t: number) => [number, number] {
  const { flip, mirror, width, shift } = { ...IMPORT_DEFAULTS, ...set };
  // as in the hairstyles: short pieces show the lower part, so strands are not squashed too much
  const share = card.rootVar ? 1 : Math.min(1, Math.max(0.55, (piece.length / piece.width) * ((rect.x1 - rect.x0) / (rect.y1 - rect.y0))));
  // cards with uneven roots are left whole, as cutting them would leave a straight root
  const top = rect.y1 - share * (1 - (card.rootVar ? 0 : skipRoot(piece.low[flip ? 1 : 0], shade))) * (rect.y1 - rect.y0);
  const part = width / 100;
  const left = (1 - part) * (shift / 100);
  return (s, t) => [
    rect.x0 + (left + part * (mirror ? 1 - s : s)) * (rect.x1 - rect.x0),
    (top + (flip ? 1 - t : t) * (rect.y1 - top)) / height,
  ];
}

function mappings(hair: ImportedHair, project: Project, rects: CardRect[]) {
  const own = new Map(project.imported?.pieces.map((p) => [p.id, p]));
  const dealt = dealCards(hair, project);
  return hair.pieces.map((piece, i) => ({ index: dealt[i], flip: !!own.get(i)?.flip, map: mapping(piece, own.get(i), project.cards[dealt[i]], rects[dealt[i]], atlasHeight(project), project.imported?.rootShade ?? 0) }));
}

/** New UVs, two values per corner of the original mesh. */
export function importedUvs(hair: ImportedHair, project: Project, rects: CardRect[]): Float32Array<ArrayBuffer> {
  const out = new Float32Array(hair.along.length);
  mappings(hair, project, rects).forEach(({ map }, i) => {
    for (const f of hair.pieces[i].faces) for (let c = hair.starts[f]; c < hair.starts[f] + hair.mesh.sizes[f]; c++) out.set(map(hair.along[c * 2], hair.along[c * 2 + 1]), c * 2);
  });
  return out;
}

/** The imported hair with the cards of the project. */
export function assembleImported(hair: ImportedHair, project: Project, rects: CardRect[], only?: Set<number>): Piece[] {
  return mappings(hair, project, rects).flatMap(({ index, map, flip }, i) =>
    (only && !only.has(index) ? [] : [{ index, strip: i, x: 0, mesh: pieceMesh(hair, i, map, flip) }]));
}

function pieceMesh({ mesh, pieces, along, starts }: ImportedHair, id: number, map: (s: number, t: number) => [number, number], flip: boolean): CardMesh {
  const { positions: P, normals: N, corners, sizes } = mesh;
  const ids = new Map<string, number>();
  const from: number[] = [];
  const indices: number[] = [];
  const vertex = (c: number) => {
    const key = `${corners[c]},${along[c * 2]},${along[c * 2 + 1]},${N[c * 3].toFixed(3)},${N[c * 3 + 1].toFixed(3)},${N[c * 3 + 2].toFixed(3)}`;
    let v = ids.get(key);
    if (v === undefined) { ids.set(key, v = from.length); from.push(c); }
    return v;
  };
  for (const f of pieces[id].faces) {
    const loop = Array.from({ length: sizes[f] }, (_, k) => vertex(starts[f] + k));
    for (let k = 2; k < loop.length; k++) indices.push(loop[0], loop[k - 1], loop[k]);
  }
  const n = from.length;
  const out: CardMesh = {
    positions: new Float32Array(n * 3), normals: new Float32Array(n * 3), tangents: new Float32Array(n * 4), uvs: new Float32Array(n * 2), colors: new Float32Array(n * 4),
    indices: n > 65535 ? new Uint32Array(indices) : new Uint16Array(indices), width: pieces[id].width,
  };
  const random = createRng(subSeed(1, 8, id))();
  from.forEach((c, v) => {
    out.positions.set(P.subarray(corners[c] * 3, corners[c] * 3 + 3), v * 3);
    out.normals.set(N.subarray(c * 3, c * 3 + 3), v * 3);
    out.uvs.set(map(along[c * 2], along[c * 2 + 1]), v * 2);
    out.colors.set([flip ? 1 - along[c * 2 + 1] : along[c * 2 + 1], random, 0, 1], v * 4);
  });
  const [us, vs] = [new Float32Array(n * 3), new Float32Array(n * 3)];
  const pos = (v: number) => [...out.positions.subarray(v * 3, v * 3 + 3)] as V3;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const [e, f] = [add(pos(b), pos(a), -1), add(pos(c), pos(a), -1)];
    const [du, dv, eu, ev] = [out.uvs[b * 2] - out.uvs[a * 2], out.uvs[b * 2 + 1] - out.uvs[a * 2 + 1], out.uvs[c * 2] - out.uvs[a * 2], out.uvs[c * 2 + 1] - out.uvs[a * 2 + 1]];
    const det = Math.sign(du * ev - eu * dv);
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) {
      us[v * 3 + k] += (e[k] * ev - f[k] * dv) * det;
      vs[v * 3 + k] += (f[k] * du - e[k] * eu) * det;
    }
  }
  for (let v = 0; v < n; v++) {
    const normal = unit([...out.normals.subarray(v * 3, v * 3 + 3)] as V3);
    const u = [...us.subarray(v * 3, v * 3 + 3)] as V3;
    let side = add(u, normal, -(u[0] * normal[0] + u[1] * normal[1] + u[2] * normal[2]));
    if (Math.hypot(...side) < 1e-12) side = cross(normal, Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
    side = unit(side);
    const up = cross(normal, side);
    out.normals.set(normal, v * 3);
    // green points to the top of the texture, against V
    out.tangents.set([...side, up[0] * vs[v * 3] + up[1] * vs[v * 3 + 1] + up[2] * vs[v * 3 + 2] > 0 ? -1 : 1], v * 4);
  }
  return out;
}

/** Pieces that used the same part of the original texture, or of the same kind when there was none. */
export function similar(hair: ImportedHair, id: number): number[] {
  const a = hair.pieces[id];
  return hair.pieces.flatMap((b, i) => {
    const alike = a.from[1] ? Math.abs(a.from[0] - b.from[0]) < 0.05 && Math.max(a.from[1], b.from[1]) < 1.6 * Math.min(a.from[1], b.from[1]) : a.level === b.level;
    return alike || i === id ? [i] : [];
  });
}
