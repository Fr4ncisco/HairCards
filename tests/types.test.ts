import { expect, it } from 'vitest';
import styles from '../src/assets/hairstyles.json';
import { assignCards, buildStrip, type Hairstyles } from '../src/core/hair';
import { CARD_TYPES, cardDefaults, createCard, defaultProject, parseProject } from '../src/core/project';
import { buildCard } from '../src/core/strands';

const { strips } = (styles as Hairstyles).female;
const rect = { x0: 0, x1: 0.1, y0: 0, y1: 1 };

it('adding special cards never changes a hairstyle, unless a zone asks for one', () => {
  const p = defaultProject();
  for (const front of ['auto', 'dense', 'random']) {
    p.hair.front = front;
    const before = assignCards(p, strips);
    expect(assignCards({ ...p, cards: [...p.cards, ...CARD_TYPES] }, strips)).toEqual(before);
  }
  p.cards.push(...CARD_TYPES);
  p.hair.front = 'card:Bangs';
  expect(assignCards(p, strips)).toContain(p.cards.findIndex((c) => c.name === 'Bangs'));
});

it('still works when no card is automatic', () => {
  const p = { ...defaultProject(), cards: [...CARD_TYPES] };
  for (const back of ['auto', 'random']) {
    p.hair.back = back;
    expect(assignCards(p, strips).every((i) => p.cards[i])).toBe(true);
  }
});

it('special cards are valid and reset to their own values', () => {
  const p = { ...defaultProject(), cards: CARD_TYPES.map((c) => ({ ...c })) };
  expect(parseProject(JSON.parse(JSON.stringify(p))).cards).toEqual(p.cards);
  for (const c of CARD_TYPES) expect(cardDefaults(c.name)).toEqual(c);
});

it('root variation spreads the roots and leaves other cards alone', () => {
  const roots = (rootVar: number) => {
    const v = buildCard(createCard('a', { count: 40, rootVar }), rect).vertices;
    const each = v.length / 40;
    return Array.from({ length: 40 }, (_, s) => v[s * each + 1]);
  };
  const spread = (y: number[]) => Math.max(...y) - Math.min(...y);
  expect(spread(roots(0))).toBeLessThan(0.01);
  expect(spread(roots(100))).toBeGreaterThan(0.2);
});

it('designs saved before these options open the same', () => {
  const card = parseProject({ cards: [{ name: 'Old' }] }).cards[0];
  expect([card.rootVar, card.auto]).toEqual([0, 1]);
});

it('short strips keep the uneven roots of a card', () => {
  const p = defaultProject();
  p.hair.style = 'male';
  const uv = { x0: 0, x1: 0.1, y0: 0, y1: 1 };
  const short = (styles as Hairstyles).male.strips[0];
  const top = (rootVar: number) => Math.min(...buildStrip(short, createCard('a', { rootVar }), uv, p, 0).uvs.filter((_, i) => i % 2));
  expect(top(50)).toBeCloseTo(0);
});
