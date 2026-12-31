import headUrl from '../assets/head.bin?url';
import skullUrl from '../assets/skull.bin?url';
import { parseHead, type HeadMesh, type Hairstyles } from '../core/hair';
import { parseSkull, type Skull } from '../core/skull';

export interface HairAssets { head: HeadMesh; styles: Hairstyles; skull: Skull }
const load = (url: string) => fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); });
let pending: Promise<HairAssets> | null = null;

/** Head and hairstyles, downloaded once and only when needed. */
export function loadHairAssets(): Promise<HairAssets> {
  pending ??= Promise.all([
    load(headUrl), load(skullUrl), import('../assets/hairstyles.json'),
  ]).then(([head, skull, json]) => ({ head: parseHead(head), skull: parseSkull(skull), styles: json.default as Hairstyles }));
  pending.catch(() => { pending = null; });
  return pending;
}
