import { zipSync, strToU8 } from 'fflate';
import addon from '../../blender/haircards_bridge/__init__.py?raw';
import manifest from '../../blender/haircards_bridge/blender_manifest.toml?raw';
import type { ImportedMesh } from '../core/imported';
import type { BlenderDesign } from '../export/export';
import { t } from './i18n';

/** Where the add-on listens, on this computer. */
export interface Link { port: number; token: string }
const KEY = 'haircards.blender';
const MESH = 'haircards.blender.mesh';
const MAGIC = 'HCRD';

/** Whether a mesh is the one Blender sent. With `note`, remembers that it is. */
export function cameFromBlender(key: string | undefined, note = false): boolean {
  if (!key) return false;
  try {
    if (note) sessionStorage.setItem(MESH, key);
    return sessionStorage.getItem(MESH) === key;
  } catch { return false; }
}

/** Reads the address the add-on opened the page with, and takes it out of the address bar. */
export function findLink(): { link: Link | null; fresh: boolean } {
  const found = /^#blender=(\d{2,5})\.([\w-]{16,80})$/.exec(location.hash);
  try {
    if (found) {
      history.replaceState(null, '', location.pathname + location.search);
      sessionStorage.removeItem(MESH);
      sessionStorage.setItem(KEY, `${found[1]}.${found[2]}`);
    }
    const [port, token] = (found ? [found[1], found[2]] : sessionStorage.getItem(KEY)?.split('.') ?? []);
    return { link: port && token ? { port: Number(port), token } : null, fresh: !!found };
  } catch { return { link: found ? { port: Number(found[1]), token: found[2] } : null, fresh: !!found }; }
}

/** Shares the connection between the tabs of this page, as Blender only opens one of them. `found` gets one from another tab. */
export function shareLink(mine: () => Link | null, fresh: boolean, found: (link: Link) => void): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(KEY);
  const tell = () => { const link = mine(); if (link) channel.postMessage(link); };
  channel.onmessage = ({ data }) => {
    if (data === 'ask') { tell(); return; }
    if (!Number.isInteger(data?.port) || typeof data.token !== 'string') return;
    try { sessionStorage.setItem(KEY, `${data.port}.${data.token}`); } catch { /* this tab keeps it until it closes */ }
    found({ port: data.port, token: data.token });
  };
  if (fresh) tell();
  else if (!mine()) channel.postMessage('ask');
}

/** Header, JSON and binary parts in one message. Every part starts at a multiple of 4. */
export function pack(info: object, parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const json = strToU8(JSON.stringify({ ...info, parts: parts.map((p) => p.byteLength) }));
  const pad = (n: number) => (n + 3) & ~3;
  const out = new Uint8Array(8 + pad(json.length) + parts.reduce((s, p) => s + pad(p.byteLength), 0));
  out.set(strToU8(MAGIC));
  new DataView(out.buffer).setUint32(4, json.length, true);
  out.set(json, 8);
  let at = 8 + pad(json.length);
  for (const p of parts) { out.set(p, at); at += pad(p.byteLength); }
  return out;
}

export function unpack(data: ArrayBuffer): { info: Record<string, unknown>; parts: ArrayBuffer[] } {
  if (data.byteLength < 8 || new TextDecoder().decode(new Uint8Array(data, 0, 4)) !== MAGIC) throw new Error('Unexpected answer from Blender.');
  const length = new DataView(data).getUint32(4, true);
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, length))) as Record<string, unknown>;
  let at = 8 + ((length + 3) & ~3);
  const parts = (info.parts as number[]).map((size) => { const p = data.slice(at, at + size); at += (size + 3) & ~3; return p; });
  return { info, parts };
}

async function call({ port, token }: Link, path: string, body?: Uint8Array<ArrayBuffer>): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(`http://127.0.0.1:${port}/${path}`, { method: body ? 'POST' : 'GET', headers: { 'X-HairCards': token }, body, cache: 'no-store' });
  } catch { throw new Error('Blender does not answer. Keep it open and allow this page to reach apps on your computer.'); }
  if (r.status === 400) throw new Error(t('oldAddon'));
  if (!r.ok) throw new Error((await r.text()).slice(0, 200) || `HTTP ${r.status}`);
  return r;
}

/** The hair Blender sent, or null when it only opened the page. */
export async function meshFromBlender(link: Link): Promise<ImportedMesh | null> {
  const { info, parts } = unpack(await (await call(link, 'mesh')).arrayBuffer());
  if (!parts.length) return null;
  const [positions, sizes, corners, uvs, normals] = parts;
  return {
    name: String(info.name), positions: new Float32Array(positions), sizes: new Uint32Array(sizes), corners: new Uint32Array(corners),
    uvs: uvs.byteLength ? new Float32Array(uvs) : null, normals: new Float32Array(normals),
  };
}

export async function sendToBlender(link: Link, look: { alpha: 'mask' | 'blend'; cutoff: number }, { kind, material, maps, parts }: BlenderDesign): Promise<string> {
  return (await call(link, 'apply', pack({ kind, material, maps, ...look }, parts))).text();
}

const PAGE = 'https://fr4ncisco.github.io/HairCards/';
/** The add-on as Blender installs it. It opens the page it was downloaded from. */
export const addonZip = (page = PAGE) => zipSync({ '__init__.py': strToU8(addon.replace(`PAGE = "${PAGE}"`, () => `PAGE = ${JSON.stringify(page)}`)), 'blender_manifest.toml': strToU8(manifest) }) as Uint8Array<ArrayBuffer>;

const VERSION = /^version = "(.+)"/m.exec(manifest)![1];
/** Link that Blender installs when it is dragged into its window. It takes the updates from the same place. */
export const addonLink = (page: string) => `${page}addon/haircards_bridge-${VERSION}.zip?repository=./index.json&blender_version_min=4.2.0`;
