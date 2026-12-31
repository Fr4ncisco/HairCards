import { baseStrips, curvePoint, type Hairstyles, type Strip } from './hair';
import { add, unit, type V3 } from './mesh';
import { POINT_ROLL, POINT_WIDTH, STRIP_POINTS, type Project, type StripEdit, type StyleName } from './project';
import type { Skull } from './skull';

/** Strips added by hand get ids from here on. Smaller ids are positions in the original hairstyle. */
export const FIRST_ADDED = 1000;
const GAP = 0.08;
export const round = (v: number) => Math.round(v * 1000) / 1000 + 0; // never -0, which a saved design would lose

/** The strip as it is now, or null when it does not exist or was deleted. */
export function findStrip(project: Project, styles: Hairstyles, style: StyleName, id: number): StripEdit | null {
  const edit = project.edits[style].find((e) => e.id === id);
  if (edit) return edit.gone ? null : edit;
  const base: Strip | undefined = baseStrips(styles, style)[id];
  return base ? { ...structuredClone(base), id, card: 'zone' } : null;
}

/** Stores a changed strip, replacing its previous edit. */
export function saveStrip(project: Project, style: StyleName, strip: StripEdit): void {
  const list = project.edits[style];
  const i = list.findIndex((e) => e.id === strip.id);
  if (i < 0) list.push(strip);
  else list[i] = strip;
}

export function deleteStrip(project: Project, styles: Hairstyles, style: StyleName, id: number): void {
  const strip = findStrip(project, styles, style, id);
  if (!strip) return;
  if (id >= FIRST_ADDED) project.edits[style] = project.edits[style].filter((e) => e.id !== id);
  else saveStrip(project, style, { ...strip, gone: true });
}

/** Id for the next strip added by hand. */
export const nextId = (project: Project, style: StyleName) => Math.max(FIRST_ADDED - 1, ...project.edits[style].map((e) => e.id)) + 1;

/** Direction the hair faces at a point. */
export function facing(q: V3, skull: Skull): V3 {
  const skin = skull.normal(q);
  // hanging hair faces away from the head instead of following the neck
  const away = unit([q[0], 0, q[2] + 1.5]);
  const k = Math.min(1, Math.max(0, (skull.distance(q) - 1) / 2));
  return unit(add([skin[0] * (1 - k), skin[1] * (1 - k), skin[2] * (1 - k)], away, k));
}

/** Moves a point along the skin's direction until it is `height` away from it. */
export function toHeight(p: V3, height: number, skull: Skull): V3 {
  for (let i = 0; i < 12; i++) p = add(p, skull.normal(p), height - skull.distance(p));
  return p;
}

/**
 * Pushes a curve out of the head. Null when it cannot, for example when it goes from one side to the other.
 * The point `held` by the user gives way less than the others.
 */
export function pushOut(points: V3[], skull: Skull, held: number): V3[] | null {
  const p = points.map((q) => (skull.distance(q) < GAP ? toHeight(q, GAP, skull) : q));
  const last = p.length - 1;
  for (let pass = 0; pass < 40; pass++) {
    const need: { d: number; n: V3 }[] = p.map(() => ({ d: 0, n: [0, 0, 0] }));
    let worst = 0;
    for (let k = 0; k <= last * 10; k++) {
      const u = k / 10;
      const at = curvePoint(p, u);
      const d = GAP - skull.distance(at);
      worst = Math.max(worst, d);
      if (d > 0.01) for (let i = 0; i <= last; i++) if (Math.abs(u - i) <= 0.6 && d > need[i].d) need[i] = { d, n: skull.normal(at) };
    }
    if (worst <= 0.01) return p;
    need.forEach(({ d, n }, i) => { if (d) p[i] = add(p[i], n, d * (i === held && pass < 25 ? 0.2 : 1.2)); });
  }
  return null;
}

/**
 * Moves a curve from `from`, which is outside the head, towards `to`, and stops where it can no longer stay outside.
 * Normals turn as much as the surface does on the way.
 */
function settle(from: V3[], to: V3[], normals: V3[], skull: Skull, held = -1): { points: number[][]; normals: number[][] } {
  let p = pushOut(to, skull, held);
  if (!p) {
    p = from;
    for (let step = 0, low = 0, high = 1; step < 7; step++) {
      const part = (low + high) / 2;
      const found = pushOut(from.map((q, i) => add(q, add(to[i], q, -1), part)), skull, held);
      if (found) { p = found; low = part; } else high = part;
    }
  }
  const turned = p.map((q, i) => unit(add(add(normals[i], facing(q, skull), 1), facing(from[i], skull), -1)).map(round));
  return { points: p.map((q) => q.map(round)), normals: turned };
}

/** Where a point inside the head comes out when it moves towards `eye`, so it stays under the pointer. */
export function toSkin(p: V3, eye: V3, skull: Skull): V3 {
  if (skull.distance(p) >= GAP) return p;
  const way = unit(add(eye, p, -1));
  let far = 0;
  // the last crossing counts: that is the side the user sees
  for (let d = 0; d < 40; d += 0.25) if (skull.distance(add(p, way, d)) < GAP) far = d + 0.25;
  return add(p, way, far);
}

/**
 * Moves one point of a strip to `target`. The others follow less the further they are; `influence` (0..100) sets how much.
 * The root slides over the skin, and only moves when it is the one being dragged.
 */
export function movePoint(strip: StripEdit, index: number, target: V3, influence: number, skull: Skull): StripEdit {
  const from = strip.points as V3[];
  let to = target;
  if (index === 0) to = toHeight(to, Math.max(GAP, skull.distance(from[0])), skull);
  const move = add(to, from[index], -1);
  const points = from.map((p, i) => add(p, move, i === 0 && index !== 0 ? 0 : reachOf(Math.abs(i - index), influence)));
  return { ...strip, ...settle(from, points, strip.normals as V3[], skull, index) };
}

export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const apart = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A line from the camera through the pointer. `look` is the direction of the camera. In centimetres. */
export interface Sight { eye: V3; way: V3; look: V3 }

/** First point on the way that is `height` away from the skin. */
export function castRay({ eye, way }: Sight, height: number, skull: Skull): V3 | null {
  for (let t = 0; t < 400;) {
    const d = skull.distance(add(eye, way, t)) - height;
    if (d < 0.01) return add(eye, way, t);
    t += Math.max(0.05, d * 0.7);
  }
  return null;
}

/** Line drawn by the user so far. `hanging` is true once it left the head. */
export interface Stroke { path: V3[]; hanging: boolean }

/** Starts a line on the head, or gives null when the pointer is not over it. */
export function startStroke(sight: Sight, height: number, skull: Skull): Stroke | null {
  const p = castRay(sight, height, skull);
  return p && { path: [p], hanging: false };
}

/** Follows the skin while it can. Past the edge of the head the line hangs at the same distance from the camera. */
export function extendStroke(stroke: Stroke, sight: Sight, height: number, skull: Skull): void {
  const last = stroke.path[stroke.path.length - 1];
  const { eye, way, look } = sight;
  const flat = add(eye, way, dot(add(last, eye, -1), look) / dot(way, look));
  const hit = castRay(sight, height, skull);
  const hidden = !!hit && dot(add(hit, flat, -1), way) < 0;
  // a hit far behind is another part of the head, such as the neck behind a lock over the jaw
  const near = !!hit && !stroke.hanging && apart(hit, last) <= 0.8 + 3 * apart(flat, last);
  stroke.hanging = !(near || hidden);
  const next = near || hidden ? hit! : flat;
  if (apart(next, last) > 0.15) stroke.path.push(next);
}

/** Smooths a line and gives `count` points of it at even distances, or null when it is too short. */
export function evenly(path: V3[], count: number, passes = 3): V3[] | null {
  let line = path;
  for (let pass = 0; pass < passes; pass++) {
    line = line.map((p, i) => (i && i < line.length - 1 ? add(add([p[0] / 2, p[1] / 2, p[2] / 2], line[i - 1], 0.25), line[i + 1], 0.25) : p));
  }
  const sums = [0];
  for (let i = 1; i < line.length; i++) sums.push(sums[i - 1] + apart(line[i], line[i - 1]));
  const total = sums[sums.length - 1];
  if (total < 1.5) return null;
  return Array.from({ length: count }, (_, k) => {
    const s = (total * k) / (count - 1) - 1e-6;
    const i = Math.max(1, sums.findIndex((v) => v >= s));
    return add(line[i - 1], add(line[i], line[i - 1], -1), (s - sums[i - 1]) / (sums[i] - sums[i - 1] || 1));
  });
}

/** Strip along a drawn line, or null when the line is too short or cannot stay out of the head. */
export function strokeStrip(id: number, { path }: Stroke, options: { width: number; height: number; card: string }, skull: Skull): StripEdit | null {
  const raw = evenly(path, STRIP_POINTS);
  if (!raw) return null;
  raw[0] = toHeight(raw[0], Math.min(options.height, 0.2), skull); // hair grows from the skin
  let points: V3[] | null = null;
  for (let out = 0; out < 4 && !points; out++) points = pushOut(raw.map((p) => (skull.distance(p) < out * 0.6 ? toHeight(p, out * 0.6, skull) : p)), skull, -1);
  if (!points) return null;
  // Normals across the strip. Where it points straight out of the head they carry on from the previous point.
  let before: V3 | null = null;
  const normals = points.map((p, i, all) => {
    const along = unit(add(all[Math.min(all.length - 1, i + 1)], all[Math.max(0, i - 1)], -1));
    const across = (v: V3) => add(v, along, -dot(v, along));
    let n = across(facing(p, skull));
    if (before) n = add(n, across(before), 0.35);
    if (Math.hypot(...n) < 0.05) n = across(Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]);
    before = unit(n);
    return before;
  });
  const layer = options.height < 0.6 ? 0 : options.height < 1.3 ? 1 : 2;
  return { id, layer, width: options.width, points: points.map((p) => p.map(round)), normals: normals.map((n) => n.map(round)), card: options.card };
}

/** Saves the strip of a drawn line with the given id, and its mirror with the next one. False when there is no strip yet. */
export function saveStroke(project: Project, style: StyleName, id: number, stroke: Stroke, options: { width: number; height: number; card: string; mirror: boolean }, skull: Skull): boolean {
  project.edits[style] = project.edits[style].filter((e) => e.id < id);
  const line = strokeStrip(id, stroke, options, skull);
  if (!line) return false;
  const { length } = project.hair;
  const strip: StripEdit = length === 100 ? line : { ...line, drawn: length };
  saveStrip(project, style, strip);
  // a line along the middle would only repeat itself
  if (options.mirror && strip.points.some((p) => Math.abs(p[0]) > 0.7)) copyStrip(project, style, strip, true, skull);
  return true;
}

/** Part of a change that reaches a point `d` places away. */
export const reachOf = (d: number, influence: number) => {
  const reach = (influence / 100) * 2.5;
  return d === 0 ? 1 : reach < 0.05 ? 0 : Math.exp(-(d * d) / (2 * reach * reach));
};

export const pointWidth = (s: StripEdit, i: number) => s.widths?.[i] ?? POINT_WIDTH.def;
export const pointRoll = (s: StripEdit, i: number) => s.rolls?.[i] ?? POINT_ROLL.def;

/** Sets the width (percent) or turn (degrees) of a point. The others follow as they do when it moves, the root too. */
export function shapePoint(strip: StripEdit, index: number, change: { width?: number; roll?: number }, influence: number): StripEdit {
  const out = { ...strip };
  const all = Array.from({ length: STRIP_POINTS }, (_, i) => i);
  const fit = (v: number, { min, max }: { min: number; max: number }) => Math.round(Math.min(max, Math.max(min, v)) * 10) / 10;
  if (change.width !== undefined) {
    const by = fit(change.width, POINT_WIDTH) / pointWidth(strip, index);
    out.widths = all.map((i) => fit(pointWidth(strip, i) * by ** reachOf(Math.abs(i - index), influence), POINT_WIDTH));
    if (out.widths.every((v) => Math.abs(v - POINT_WIDTH.def) < 0.3)) delete out.widths;
  }
  if (change.roll !== undefined) {
    const by = fit(change.roll, POINT_ROLL) - pointRoll(strip, index);
    out.rolls = all.map((i) => fit(pointRoll(strip, i) + by * reachOf(Math.abs(i - index), influence), POINT_ROLL));
    if (out.rolls.every((v) => Math.abs(v) < 0.3)) delete out.rolls;
  }
  return out;
}

/** Copy placed next to the original, or on the other side of the head. Returns its id. */
export function copyStrip(project: Project, style: StyleName, strip: StripEdit, mirror: boolean, skull: Skull): number {
  const side = unit(add(strip.points[1] as V3, strip.points[0] as V3, -1));
  const n = strip.normals[1];
  const across: V3 = [n[1] * side[2] - n[2] * side[1], n[2] * side[0] - n[0] * side[2], n[0] * side[1] - n[1] * side[0]];
  const flip = (p: V3): V3 => (mirror ? [-p[0], p[1], p[2]] : p);
  const from = (strip.points as V3[]).map(flip);
  const points = mirror ? from : from.map((p) => add(p, across, strip.width * 0.5));
  const id = nextId(project, style);
  const rolls = mirror && strip.rolls ? { rolls: strip.rolls.map((v) => 0 - v) } : {};
  saveStrip(project, style, { ...structuredClone(strip), ...rolls, id, ...settle(from, points, (strip.normals as V3[]).map(flip), skull) });
  return id;
}
