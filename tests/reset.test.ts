import { expect, it } from 'vitest';
import { CARD_PARAMS, cardDefaults, defaultProject } from '../src/core/project';

it('starting cards and their copies reset to their own values', () => {
  const [dense] = defaultProject().cards;
  expect(cardDefaults(dense.name)).toEqual(dense);
  expect(cardDefaults(`${dense.name} copy copy`).count).toBe(dense.count);
});

it('other cards reset to the general values', () => {
  expect(cardDefaults('Fringe').count).toBe(CARD_PARAMS.count.def);
});
