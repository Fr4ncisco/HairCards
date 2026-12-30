import { CARD_PARAMS, MAX_CARDS, type Card, type CardParam } from './project';

/** offset: every card moves by the same amount. match: every card gets the same value. */
export type EditMode = 'offset' | 'match';

/**
 * Applies a slider value to several cards. `base` holds the values from before the drag, so dragging
 * past a limit and back does not lose the differences. base[lead] belongs to the card shown in the UI.
 */
export function editCards(cards: Card[], base: number[], lead: number, param: CardParam, value: number, mode: EditMode): void {
  const { min, max } = CARD_PARAMS[param];
  const delta = value - base[lead];
  cards.forEach((c, i) => {
    const v = i === lead || mode === 'match' ? value : base[i] + delta;
    c[param] = Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  });
}

/** Grows by repeating the existing cards with new seeds, shrinks from the end. */
export function resizeCards(cards: Card[], count: number, nextSeed: () => number): Card[] {
  const n = Math.min(MAX_CARDS, Math.max(1, Math.round(count)));
  const out = cards.slice(0, n);
  while (out.length < n) out.push({ ...cards[out.length % cards.length], name: `Card ${out.length + 1}`, seed: nextSeed() });
  return out;
}
