import { expect, it } from 'vitest';
import { editCards, resizeCards } from '../src/core/edit';
import { createCard } from '../src/core/project';

const cards = () => [100, 80, 25].map((length, i) => createCard(`c${i}`, { length }));

it('offset keeps the differences, clamps, and recovers within one drag', () => {
  const c = cards();
  const base = c.map((x) => x.length);
  editCards(c, base, 0, 'length', 60, 'offset');
  expect(c.map((x) => x.length)).toEqual([60, 40, 20]);
  editCards(c, base, 0, 'length', 90, 'offset');
  expect(c.map((x) => x.length)).toEqual([90, 70, 20]);
  editCards(c, base, 0, 'length', 100, 'offset');
  expect(c.map((x) => x.length)).toEqual(base);
});

it('match gives every card the same value', () => {
  const c = cards();
  editCards(c, c.map((x) => x.length), 1, 'length', 50, 'match');
  expect(c.map((x) => x.length)).toEqual([50, 50, 50]);
});

it('resizes within limits and leaves the kept cards alone', () => {
  const c = cards();
  let s = 100;
  const more = resizeCards(c, 5, () => s++);
  expect(more.slice(0, 3)).toEqual(c);
  expect(more.slice(3).map((x) => [x.length, x.seed])).toEqual([[100, 100], [80, 101]]);
  expect(resizeCards(c, 0, () => 1)).toHaveLength(1);
  expect(resizeCards(c, 999, () => 1)).toHaveLength(24);
});
