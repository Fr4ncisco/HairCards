import { curvePoint } from './hair';
import { add, cross, unit, type V3 } from './mesh';
import { MAX_EDITS, STRIP_POINTS, STRIP_WIDTH, SURFACE_COLS, SURFACE_PARAMS, type Project, type StripEdit, type StyleName, type Surface } from './project';
import { createRng, subSeed } from './rng';
import type { Skull } from './skull';
import { apart, dot, evenly, facing, nextId, pushOut, reachOf, round, saveStrip, toHeight, type Sight, type Stroke } from './strips';

const ROWS = STRIP_POINTS;
/** Distance from the grid of a surface to the skin. */
const REST = 0.1;
/** Strips of surface `n` get ids from `n` times this on. */
const IDS = 1_000_000;
/** Surface a strip comes from, or null for the strips of the hairstyle itself. */
export const surfaceOf = (strip: number): number | null => (strip >= IDS ? Math.floor(strip / IDS) : null);
export const nextSurfaceId = (project: Project, style: StyleName) => Math.max(0, ...project.surfaces[style].map((s) => s.id)) + 1;

/** Starts a line in the air, at the distance of `through` from the camera. */
export function startHanging({ eye, way, look }: Sight, through: V3): Stroke {
  return { path: [add(eye, way, dot(add(through, eye, -1), look) / dot(way, look))], hanging: true };
}

/** Shortest way from `a` to `b` around the head, like hair pulled tight. It does not slip along `sideA` or `sideB`, the directions of the lines at both ends. */
function comb(a: V3, b: V3, sideA: V3, sideB: V3, skull: Skull): V3[] {
  const n = 18;
  const p = Array.from({ length: n + 1 }, (_, i) => add(a, add(b, a, -1), i / n));
  // clear of the head from the start: nothing to go around
  if (p.every((q, i) => i === 0 || i === n || skull.distance(q) >= REST)) return p;
  for (let pass = 0; pass < 60; pass++) {
    for (let i = 1; i < n; i++) {
      const q = pass ? add(add([0, 0, 0], p[i - 1], 0.5), p[i + 1], 0.5) : p[i];
      const d = skull.distance(q);
      p[i] = q;
      if (d >= REST) continue;
      const normal = skull.normal(q);
      const side = unit(add(add([0, 0, 0], sideA, 1 - i / n), sideB, i / n));
      const straight = add(normal, side, -dot(normal, side));
      const share = dot(straight, straight);
      // where the skin faces that side there is no other way out
      p[i] = share > 0.25 ? add(q, straight, (REST - d) / share) : add(q, normal, REST - d);
    }
  }
  return p;
}

/** Surface between the line of the roots and the line of the tips. Null when a line is too short. */
export function createSurface(id: number, roots: Stroke, tips: Stroke, skull: Skull): Surface | null {
  const top = evenly(roots.path, SURFACE_COLS);
  let end = evenly(tips.path, SURFACE_COLS);
  if (!top || !end) return null;
  const last = SURFACE_COLS - 1;
  // both lines may be drawn in any direction
  if (apart(top[0], end[0]) + apart(top[last], end[last]) > apart(top[0], end[last]) + apart(top[last], end[0])) end = end.reverse();
  const along = (l: V3[], i: number) => unit(add(l[Math.min(last, i + 1)], l[Math.max(0, i - 1)], -1));
  const points = top.flatMap((a, i) => {
    const column = evenly(comb(toHeight(a, REST, skull), end![i], along(top, i), along(end!, i), skull), ROWS, 0);
    return (column ?? Array.from({ length: ROWS }, (_, k) => add(a, add(end![i], a, -1), k / (ROWS - 1)))).map((p) => p.map(round));
  });
  const wide = Math.max(...[top, end].map((l) => l.slice(1).reduce((s, p, i) => s + apart(p, l[i]), 0)));
  const count = Math.min(20, Math.max(3, Math.round(wide / 2)));
  const width = Math.round(Math.min(STRIP_WIDTH.max, Math.max(1, (wide / count) * 1.7)) * 10) / 10;
  const def = Object.fromEntries(Object.entries(SURFACE_PARAMS).map(([k, r]) => [k, r.def])) as Pick<Surface, keyof typeof SURFACE_PARAMS>;
  return { id, points, card: 'zone', mirror: false, ...def, count, width };
}

const row = (s: Surface, r: number) => Array.from({ length: SURFACE_COLS }, (_, c) => s.points[c * ROWS + r]);

/** Lines of the grid, to show it. */
export function surfaceLines(s: Surface): V3[][] {
  const fine = (p: number[][]) => Array.from({ length: (p.length - 1) * 5 + 1 }, (_, i) => curvePoint(p, i / 5));
  return [
    ...Array.from({ length: SURFACE_COLS }, (_, c) => fine(s.points.slice(c * ROWS, (c + 1) * ROWS))),
    ...Array.from({ length: ROWS }, (_, r) => fine(row(s, r)))];
}

/** Lifts the parts of a strip whose edges would go under the skin. */
function clear(points: V3[], normals: V3[], width: number, skull: Skull): V3[] {
  const p = [...points];
  const last = p.length - 1;
  for (let pass = 0; pass < 8; pass++) {
    const need = p.map(() => 0);
    for (let k = 0; k <= last * 4; k++) {
      const u = k / 4;
      const c = curvePoint(p, u);
      const n = unit(curvePoint(normals, u));
      const side = unit(cross(n, add(curvePoint(p, Math.min(last, u + 0.1)), curvePoint(p, Math.max(0, u - 0.1)), -1)));
      // the edges bend inwards as those of the default cards do
      const low = Math.min(...[-1, 1].map((e) => skull.distance(add(add(c, side, (e * width) / 2), n, -0.065 * width))));
      for (let i = 0; i <= last; i++) if (Math.abs(u - i) <= 0.6) need[i] = Math.max(need[i], 0.05 - low);
    }
    if (Math.max(...need) < 0.02) break;
    need.forEach((d, i) => { if (d > 0) p[i] = add(p[i], normals[i], d); });
  }
  return p;
}

function build(s: Surface, skull: Skull | null): StripEdit[] {
  const out: StripEdit[] = [];
  const rows = Array.from({ length: ROWS }, (_, r) => row(s, r));
  /** Curve over the surface, `u` from 0 to 1 across it. */
  const column = (u: number) => rows.map((p) => curvePoint(p, u * (SURFACE_COLS - 1)));
  // the side that looks away from the head is the outside, for the whole surface
  let outside = 0;
  const flat = (u: number): V3[] => {
    const [a, b, c] = [column(Math.max(0, u - 0.04)), column(Math.min(1, u + 0.04)), column(u)];
    return c.map((_, r) => unit(cross(add(b[r], a[r], -1), add(c[Math.min(ROWS - 1, r + 1)], c[Math.max(0, r - 1)], -1))));
  };
  for (const u of [0.1, 0.5, 0.9]) {
    const c = column(u);
    flat(u).forEach((n, r) => { outside += dot(n, skull ? facing(c[r], skull) : unit([c[r][0], c[r][1] - 4, c[r][2]])); });
  }
  const sign = outside < 0 ? -1 : 1;
  for (let layer = 0; layer < s.layers; layer++) {
    for (let k = 0; k < s.count; k++) {
      const id = layer * s.count + k;
      const rng = createRng(subSeed(s.seed, 6, layer * 100 + k));
      // every second layer covers the gaps of the one below
      const place = (k + 0.5 + (layer % 2) * 0.5 * (s.count > 1 ? 1 : 0) + (rng() - 0.5) * (s.spacing / 100) * 1.2) / s.count;
      const u = Math.min(1 - 0.25 / s.count, Math.max(0.25 / s.count, place));
      const part = 1 - rng() * (s.lengthVar / 100) * 0.6;
      const [centre, normal] = [column(u), flat(u).map((n): V3 => [n[0] * sign, n[1] * sign, n[2] * sign])];
      const off = s.height + layer * s.gap;
      const root = Math.min(off, 0.12 + layer * 0.08);
      const normals: V3[] = [];
      let points = centre.map((_, i) => {
        const at = i * part;
        const n = unit(curvePoint(normal, at));
        normals.push(n);
        return add(curvePoint(centre, at), n, root + (off - root) * Math.min(1, i / 2) - REST);
      });
      if (skull) points = clear(pushOut(points, skull, -1) ?? points, normals, s.width, skull);
      const strip: StripEdit = {
        id: s.id * IDS + id, layer, width: s.width, card: s.card, points: points.map((p) => p.map(round)), normals: normals.map((n) => n.map(round)),
        ...(s.drawn ? { drawn: s.drawn } : {}),
      };
      out.push(strip);
      if (s.mirror) {
        const flip = (p: number[]) => [round(-p[0]), p[1], p[2]];
        out.push({ ...strip, id: strip.id + IDS / 2, points: strip.points.map(flip), normals: strip.normals.map(flip) });
      }
    }
  }
  return out;
}

const made = new Map<string, StripEdit[]>();

/** Strips of a surface. Remembered, because the view asks for them again on every change of anything. */
export function surfaceStrips(s: Surface, skull: Skull | null): StripEdit[] {
  const key = `${skull ? 1 : 0}${JSON.stringify(s)}`;
  let strips = made.get(key);
  if (!strips) {
    strips = build(s, skull);
    if (made.size > 100) made.clear();
    made.set(key, strips);
  }
  return strips;
}

/** Moves a point of the grid. The others follow as they do in a strip, and none enters the head. */
export function moveSurface(s: Surface, index: number, target: V3, influence: number, skull: Skull): Surface {
  const [col, line] = [Math.floor(index / ROWS), index % ROWS];
  const move = add(target, s.points[index] as V3, -1);
  const points = (s.points as V3[]).map((p, i) => {
    const [c, r] = [Math.floor(i / ROWS), i % ROWS];
    // the roots only move when one of them is dragged
    if (r === 0 && line !== 0) return p;
    const by = reachOf(Math.hypot(c - col, r - line), influence);
    if (!by) return p;
    const q = add(p, move, by);
    return (r === 0 || skull.distance(q) < REST ? toHeight(q, REST, skull) : q).map(round) as V3;
  });
  return { ...s, points };
}

/** Turns a surface into strips that are edited one by one. False when they do not fit. */
export function releaseSurface(project: Project, style: StyleName, id: number, skull: Skull): boolean {
  const surface = project.surfaces[style].find((s) => s.id === id);
  if (!surface) return false;
  const strips = surfaceStrips(surface, skull);
  if (project.edits[style].length + strips.length > MAX_EDITS) return false;
  for (const s of strips) saveStrip(project, style, { ...structuredClone(s), id: nextId(project, style) });
  project.surfaces[style] = project.surfaces[style].filter((s) => s.id !== id);
  return true;
}
