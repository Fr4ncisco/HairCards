import headUrl from '../assets/head.bin?url';
import { parseHead, type HeadMesh, type Hairstyles } from '../core/hair';

export interface HairAssets { head: HeadMesh; styles: Hairstyles }
let pending: Promise<HairAssets> | null = null;

/** Head and hairstyles, downloaded once and only when needed. */
export function loadHairAssets(): Promise<HairAssets> {
  pending ??= Promise.all([
    fetch(headUrl).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }),
    import('../assets/hairstyles.json'),
  ]).then(([bin, json]) => ({ head: parseHead(bin), styles: json.default as Hairstyles }));
  pending.catch(() => { pending = null; });
  return pending;
}
