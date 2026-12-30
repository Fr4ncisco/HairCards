import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CARD_PARAMS, parseProject } from '../src/core/project';

const text = readFileSync('public/llms.txt', 'utf8');

it('llms.txt lists every card value with its real range', () => {
  for (const [k, r] of Object.entries(CARD_PARAMS)) expect(text).toContain(`| ${k} | ${r.min} | ${r.max} | ${r.def} |`);
});

it('the example design in llms.txt opens unchanged', () => {
  const raw = JSON.parse(/```json\r?\n([\s\S]*?)```/.exec(text)![1]);
  expect(parseProject(raw)).toMatchObject(raw);
});
