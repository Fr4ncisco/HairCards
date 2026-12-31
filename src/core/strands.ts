import { createNoise, createRng, subSeed } from './rng';
import { REFERENCE_WIDTH, type Card } from './project';
import type { CardRect } from './layout';

/** x, y, z, tangent xyz, side, t, half width, id, tone, accent roll */
export const FLOATS_PER_VERTEX = 12;

export interface CardGeometry { vertices: Float32Array; indices: Uint32Array; bounds: CardRect }

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Linear up to 75% of the limit, then eases towards it without ever crossing. */
export const softLimit = (v: number, limit: number) => {
  const a = Math.abs(v);
  const k = limit * 0.75;
  if (a <= k) return v;
  const room = limit - k;
  return Math.sign(v) * (k + room * (1 - Math.exp(-(a - k) / room)));
};

/** Builds camera-facing ribbons for one card. Pure: same card and rect, same output. */
export function buildCard(card: Card, rect: CardRect): CardGeometry {
  const maxHalfWidth = card.thickness / 2 / REFERENCE_WIDTH;
  const halfW = (rect.x1 - rect.x0) / 2;
  const cx = (rect.x0 + rect.x1) / 2;
  const limit = Math.max(halfW * 0.1, halfW - maxHalfWidth);
  const curl = card.curl / 100;
  const freq = card.waveFreq;
  // In half card widths. More clumps mean thinner locks, so tighter coils.
  const curlRad = freq > 0 ? curl * (0.2 + 0.35 / Math.sqrt(card.clumps)) : 0;
  const waveRad = freq > 0 ? (card.waveAmp / 100) * 0.6 : 0;
  const curlRadius = curlRad * halfW;
  // Leaves room for the sideways motion instead of flattening it against the card edge.
  const spread = Math.max(0.3, 1 - curlRad - waveRad * 0.8);
  const usableH = (rect.y1 - rect.y0) - maxHalfWidth - curlRadius;
  const turns = card.waveAmp > 0 || curl > 0 ? freq : 0;
  const segments = Math.ceil(32 + turns * (curl > 0 ? 28 : 12) + card.frizz * 0.32);
  const ptsPer = segments + 1;
  const count = Math.round(card.count);

  const clumpCount = Math.round(card.clumps);
  const clumps = Array.from({ length: clumpCount }, (_, i) => {
    const r = createRng(subSeed(card.seed, 1, i));
    const slot = ((i + 0.5) / clumpCount) * 2 - 1;
    return {
      x: slot * 0.88 + (r() - 0.5) * (1.1 / clumpCount),
      z: (r() * 2 - 1) * 0.45,
      phase: r() * TAU,
      freq: 0.88 + r() * 0.24,
      len: r(),
      drift: createNoise(r, 8),
    };
  });

  // The longest clump always reaches the full length, so the card height is not wasted.
  const minLen = Math.min(...clumps.map((c) => c.len));
  for (const c of clumps) c.len -= minLen;

  const vertices = new Float32Array(count * ptsPer * 2 * FLOATS_PER_VERTEX);
  const indices = new Uint32Array(count * segments * 6);
  const px = new Float32Array(ptsPer);
  const py = new Float32Array(ptsPer);
  const pz = new Float32Array(ptsPer);
  const bounds: CardRect = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  let vo = 0;
  let io = 0;

  for (let s = 0; s < count; s++) {
    const r = createRng(subSeed(card.seed, 2, s));
    const root = r() * 2 - 1;
    let clump = clumps[0];
    // Slightly fuzzy nearest clump, so partings are not perfectly clean.
    let best = Infinity;
    const fuzz = (r() - 0.5) * (0.9 / clumpCount);
    for (const c of clumps) {
      const d = Math.abs(root + fuzz - c.x);
      if (d < best) { best = d; clump = c; }
    }
    const isFly = r() < card.flyaways / 100;
    const baseZ = r() * 2 - 1;
    const lenRand = mix(Math.pow(r(), 1.5), clump.len, 0.4);
    const len = (card.length / 100) * (1 - (card.lengthVar / 100) * 0.8 * lenRand * (isFly ? 1.15 : 1));
    const thick = maxHalfWidth * (1 - (card.thicknessVar / 100) * 0.8 * r()) * (isFly ? 0.75 : 1);
    const inner = (r() - 0.5) * 0.28;
    const phaseJit = (r() - 0.5) * (isFly ? 3 : 0.9 - 0.45 * curl);
    const ampJit = 0.75 + r() * 0.5;
    const flyDrift = (r() - 0.5) * 1.5;
    const id = r();
    const tone = r();
    const accent = r();
    const frizzNoise = createNoise(r, 32);
    const slowNoise = createNoise(r, 8);
    const frizz = (card.frizz / 100) * (isFly ? 1.8 : 1);
    const rootY = r() * 0.006 * usableH;
    // Own generator, so cards without it keep their strands.
    const start = card.rootVar ? (card.rootVar / 100) * 0.35 * Math.pow(createRng(subSeed(card.seed, 6, s))(), 1.5) : 0;

    for (let i = 0; i < ptsPer; i++) {
      const t = start + (1 - start) * (i / segments);
      const grow = smooth(0, 0.22, t);
      const hold = isFly ? 0.25 : 1;
      const pull = mix(card.clumpRoot, card.clumpTip, Math.pow(t, 0.8)) / 100 * hold;
      let x = mix(root, clump.x + inner * (1 - 0.6 * t), pull);
      let z = mix(baseZ, clump.z + baseZ * 0.4, pull * 0.8);
      x *= mix(1, spread, grow);
      x += clump.drift(t * 2.2) * 0.16 * grow * hold;
      x += slowNoise(t * 2.5) * 0.09 * grow;
      if (isFly) x += flyDrift * t * t;
      const theta = TAU * freq * clump.freq * t + clump.phase + phaseJit * (0.4 + 0.6 * t);
      if (waveRad > 0) x += Math.sin(theta) * waveRad * ampJit * grow;
      x += (frizzNoise(t * 14) * 0.09 + frizzNoise(t * 30 + 7) * 0.035) * frizz * (0.3 + 0.7 * t);
      let y = t * len * usableH + rootY * (1 - t);
      if (curlRadius > 0) {
        const rad = curlRad * (0.85 + 0.3 * (ampJit - 0.75)) * grow;
        x += Math.cos(theta) * rad;
        z = z * (1 - 0.5 * curl) + Math.sin(theta) * 0.55 * Math.min(1, curl * 2) * grow;
        // Seen slightly from above, a helix draws real loops that cross themselves.
        y += (Math.sin(theta) * 0.8 + 0.2) * rad * halfW * 0.8;
      }
      px[i] = cx + softLimit(x * halfW, limit);
      py[i] = Math.min(rect.y1 - maxHalfWidth, Math.max(rect.y0, rect.y0 + y));
      pz[i] = softLimit(z, 1);
    }

    const base = vo / FLOATS_PER_VERTEX;
    const taper = card.taper / 100;
    for (let i = 0; i < ptsPer; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(segments, i + 1);
      let tx = px[b] - px[a];
      let ty = py[b] - py[a];
      let tz = (pz[b] - pz[a]) * halfW * 0.5;
      const l = Math.hypot(tx, ty, tz) || 1;
      tx /= l; ty /= l; tz /= l;
      const t = start + (1 - start) * (i / segments);
      const thin = start > 0 ? Math.min(1, 0.15 + (t - start) / 0.12) : 1;
      const w = thin * (taper > 0 && t > 1 - taper ? Math.pow((1 - t) / taper, 0.7) : 1);
      const hw = thick * w;
      bounds.x0 = Math.min(bounds.x0, px[i] - hw);
      bounds.x1 = Math.max(bounds.x1, px[i] + hw);
      bounds.y0 = Math.min(bounds.y0, py[i] - hw);
      bounds.y1 = Math.max(bounds.y1, py[i] + hw);
      for (let side = -1; side <= 1; side += 2) {
        vertices[vo++] = px[i];
        vertices[vo++] = py[i];
        vertices[vo++] = pz[i];
        vertices[vo++] = tx;
        vertices[vo++] = ty;
        vertices[vo++] = tz;
        vertices[vo++] = side;
        vertices[vo++] = t;
        vertices[vo++] = hw;
        vertices[vo++] = id;
        vertices[vo++] = tone;
        vertices[vo++] = accent;
      }
      if (i < segments) {
        const v = base + i * 2;
        indices[io++] = v; indices[io++] = v + 1; indices[io++] = v + 2;
        indices[io++] = v + 2; indices[io++] = v + 1; indices[io++] = v + 3;
      }
    }
  }
  return { vertices, indices, bounds };
}
