import { atlasHeight, type CardRect } from './layout';
import type { Card, Project } from './project';
import { createRng, subSeed } from './rng';

export interface CardMesh {
  positions: Float32Array; normals: Float32Array; uvs: Float32Array;
  /** XYZW, for an OpenGL (Y up) normal map. */
  tangents: Float32Array;
  /** RGBA. R: root to tip. G: random per card. */
  colors: Float32Array;
  indices: Uint16Array | Uint32Array;
  width: number;
}

export type V3 = [number, number, number];
const FINE = 256;
const RAD = Math.PI / 180;

export const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const triangleCount = (c: Card) => c.planes * c.segLength * c.segWidth * 2;

/** Mesh width in metres. Automatic width keeps the strands undistorted. */
export function meshWidth(card: Card, uv: CardRect): number {
  return card.meshWidth > 0 ? card.meshWidth / 100 : (card.meshLength / 100) * ((uv.x1 - uv.x0) / (uv.y1 - uv.y0));
}

/**
 * Card in metres, Y up: root at the origin, hanging towards -Y, facing +Z.
 * `uv` is the atlas area it shows, in atlas units.
 */
export function buildMesh(card: Card, uv: CardRect, project: Pick<Project, 'aspect' | 'mesh'>): CardMesh {
  const length = card.meshLength / 100;
  const width = meshWidth(card, uv);

  // The centre line is integrated finely, so the shape does not depend on the segment count.
  const line: V3[] = [];
  const power = Math.pow(2, (card.bendPos / 100 - 0.5) * 4);
  let p: V3 = [0, 0, 0];
  for (let i = 0; i <= FINE; i++) {
    const t = i / FINE;
    const a = card.bend * RAD * Math.pow(t, power);
    const wave = Math.sin(t * card.meshWaveCycles * Math.PI * 2) * (card.meshWave / 100) * 0.15 * length * Math.min(1, t * 4);
    line.push(add(p, [0, -Math.sin(a), Math.cos(a)], wave));
    const m = card.bend * RAD * Math.pow((i + 0.5) / FINE, power);
    p = add(p, [0, -Math.cos(m), -Math.sin(m)], length / FINE);
  }
  const at = (t: number): V3 => {
    const f = Math.min(FINE - 1e-6, t * FINE);
    const i = Math.floor(f);
    const [a, b] = [line[i], line[i + 1]];
    return [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i), a[2] + (b[2] - a[2]) * (f - i)];
  };

  const e = 1 / FINE;
  const frameAt = (t: number): Frame => {
    const tan = unit(add(at(Math.min(1, t + e)), at(Math.max(0, t - e)), -1));
    const front = cross(tan, [1, 0, 0]);
    const roll = card.twist * RAD * t;
    return {
      centre: at(t),
      side: add([Math.cos(roll), 0, 0], front, Math.sin(roll)),
      face: add([-Math.sin(roll), 0, 0], front, Math.cos(roll)),
    };
  };
  return sweep(card, uv, project, width, frameAt, createRng(subSeed(card.seed, 3, 0))());
}

/** Position along a strip: `side` runs across it, `face` points outwards. */
export interface Frame { centre: V3; side: V3; face: V3; /** Extra width factor. */ scale?: number }

/** Relative width along the card, including the tip shape. */
export function widthFactor(card: Card, t: number): number {
  const w = 1 + (card.tipWidth / 100 - 1) * t;
  const s = card.tipStart / 100;
  return card.tipShape && t > s ? w * Math.max(0.04, Math.pow(1 - (t - s) / (1 - s), 0.8)) : w;
}

/** Builds the surface of a strip that follows the given frames. */
export function sweep(
  card: Card, uv: CardRect, project: Pick<Project, 'aspect' | 'mesh'>, width: number, frameAt: (t: number) => Frame, random: number,
): CardMesh {
  const { segLength, segWidth, planes } = card;
  const perPlane = (segLength + 1) * (segWidth + 1);
  const positions = new Float32Array(perPlane * planes * 3);
  const normals = new Float32Array(perPlane * planes * 3);
  const tangents = new Float32Array(perPlane * planes * 4);
  const uvs = new Float32Array(perPlane * planes * 2);
  const colors = new Float32Array(perPlane * planes * 4);
  const indices = new Uint16Array(triangleCount(card) * 3);
  const cup = card.cup * RAD;
  const atlasH = atlasHeight(project);
  let v = 0;
  let io = 0;

  for (let plane = 0; plane < planes; plane++) {
    const base = v;
    for (let i = 0; i <= segLength; i++) {
      const t = i / segLength;
      const f = frameAt(t);
      const [c, n] = [Math.cos((plane * Math.PI) / planes), Math.sin((plane * Math.PI) / planes)];
      const { centre } = f;
      const side = add([f.side[0] * c, f.side[1] * c, f.side[2] * c], f.face, n);
      const face = add([f.face[0] * c, f.face[1] * c, f.face[2] * c], f.side, -n);
      const w = width * widthFactor(card, t) * (f.scale ?? 1);
      for (let j = 0; j <= segWidth; j++) {
        const s = (j / segWidth) * 2 - 1;
        const a = (s * cup) / 2;
        const x = cup > 1e-3 ? (w / cup) * Math.sin(a) : (s * w) / 2;
        const z = cup > 1e-3 ? (w / cup) * (Math.cos(a) - 1) : 0;
        const na = project.mesh.roundNormals ? s * Math.max(cup / 2, Math.PI / 3) : a;
        positions.set(add(add(centre, side, x), face, z), v * 3);
        normals.set(unit(add([side[0] * Math.sin(na), side[1] * Math.sin(na), side[2] * Math.sin(na)], face, Math.cos(na))), v * 3);
        const tx = unit(add([side[0] * Math.cos(na), side[1] * Math.cos(na), side[2] * Math.cos(na)], face, -Math.sin(na)));
        tangents.set([...tx, 1], v * 4);
        uvs[v * 2] = uv.x0 + ((s + 1) / 2) * (uv.x1 - uv.x0);
        uvs[v * 2 + 1] = (uv.y0 + t * (uv.y1 - uv.y0)) / atlasH;
        colors.set([t, random, 0, 1], v * 4);
        v++;
        if (i < segLength && j < segWidth) {
          const q = base + i * (segWidth + 1) + j;
          const r = q + segWidth + 1;
          indices.set([q, r, q + 1, q + 1, r, r + 1], io);
          io += 6;
        }
      }
    }
  }
  return { positions, normals, tangents, uvs, colors, indices, width };
}

/** Side by side positions (metres along X), centred on the origin. */
export function rowOffsets(widths: number[]): number[] {
  const gap = Math.max(0.01, ...widths) * 0.35;
  let x = 0;
  const out = widths.map((w) => { const c = x + w / 2; x += w + gap; return c; });
  return out.map((c) => c - (x - gap) / 2);
}
