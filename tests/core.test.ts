import { describe, expect, it } from 'vitest';
import { columns, innerRect } from '../src/core/layout';
import { CARD_PARAMS, createCard, defaultProject, parseProject, type CardParam } from '../src/core/project';
import { buildCard, FLOATS_PER_VERTEX } from '../src/core/strands';

const rect = { x0: 0.25, x1: 0.375, y0: 0.004, y1: 0.996 };

describe('strands', () => {
  it('is deterministic and seed dependent', () => {
    const a = buildCard(createCard('a', { seed: 5 }), rect).vertices;
    expect(buildCard(createCard('a', { seed: 5 }), rect).vertices).toEqual(a);
    expect(buildCard(createCard('a', { seed: 6 }), rect).vertices).not.toEqual(a);
  });

  it('keeps existing strands when the count grows', () => {
    const a = buildCard(createCard('a', { count: 20 }), rect).vertices;
    const b = buildCard(createCard('a', { count: 40 }), rect).vertices;
    expect(b.slice(0, a.length)).toEqual(a);
  });

  it('never leaves its card, even with every parameter at an extreme', () => {
    const keys = (Object.keys(CARD_PARAMS) as CardParam[]).filter((k) => k !== 'count');
    const cases = [
      ...keys.map((k) => createCard(k, { count: 60, [k]: CARD_PARAMS[k].max })),
      createCard('all', { ...Object.fromEntries(keys.map((k) => [k, CARD_PARAMS[k].max])), count: 60 }),
    ];
    const eps = 1e-6;
    for (const card of cases) {
      const { vertices: v } = buildCard(card, rect);
      let bad = 0;
      for (let i = 0; i < v.length; i += FLOATS_PER_VERTEX) {
        const [x, y, z] = [v[i], v[i + 1], v[i + 2]];
        const w = v[i + 8];
        if (!(x - w >= rect.x0 - eps && x + w <= rect.x1 + eps && y >= rect.y0 - eps && y <= rect.y1 + eps && Math.abs(z) <= 1)) bad++;
      }
      expect(bad, card.name).toBe(0);
    }
  });

  it('indexes only existing vertices', () => {
    const g = buildCard(createCard('a', { count: 7 }), rect);
    expect(g.indices.reduce((m, i) => Math.max(m, i), 0)).toBe(g.vertices.length / FLOATS_PER_VERTEX - 1);
  });
});

describe('layout', () => {
  it('fills the atlas and keeps the padding between neighbours', () => {
    const p = defaultProject();
    const cols = columns(p);
    expect(cols[0].x0).toBe(0);
    expect(cols.at(-1)!.x1).toBeCloseTo(1);
    const a = innerRect(cols[0], p.padding);
    const b = innerRect(cols[1], p.padding);
    expect((b.x0 - a.x1) * 2048).toBeCloseTo(p.padding);
  });
});

describe('project', () => {
  it('survives a JSON round trip', () => {
    const p = defaultProject();
    expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it('clamps bad values and rejects unrelated files', () => {
    const p = parseProject({ cards: [{ count: 1e9, thickness: 'x' }], size: 7, prefix: '../a b', color: { root: 'red' } });
    expect(p.cards[0].count).toBe(400);
    expect(p.cards[0].thickness).toBe(CARD_PARAMS.thickness.def);
    expect(p.size).toBe(2048);
    expect(p.prefix).toBe('_a_b');
    expect(p.color.root).toBe('#2a1a12');
    expect(() => parseProject({ hello: 1 })).toThrow();
    expect(() => parseProject({ version: 99, cards: [{}] })).toThrow(/newer/);
  });
});
