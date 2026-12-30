import { REFERENCE_WIDTH, type Project } from './project';

/** Atlas space: x in 0..1, y in 0..height (height = 1 / aspect), y grows downwards, roots at the top. */
export interface CardRect { x0: number; x1: number; y0: number; y1: number }

export const atlasHeight = (p: Pick<Project, 'aspect'>) => 1 / p.aspect;

/** Full columns, before padding. Widths are relative, so the atlas is always filled. */
export function columns(p: Project): CardRect[] {
  const total = p.cards.reduce((s, c) => s + c.width, 0);
  let x = 0;
  return p.cards.map((c) => {
    const x0 = x / total;
    x += c.width;
    return { x0, x1: x / total, y0: 0, y1: atlasHeight(p) };
  });
}

/** Area strands may occupy: the column minus half the padding on every side. */
export function innerRect(col: CardRect, padding: number): CardRect {
  const pad = Math.min(padding / 2 / REFERENCE_WIDTH, (col.x1 - col.x0) * 0.25);
  return { x0: col.x0 + pad, x1: col.x1 - pad, y0: col.y0 + pad, y1: col.y1 - pad };
}
