import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { zipSync } from 'fflate';
import type { Plugin } from 'vite';

type Table = Record<string, unknown>;

/** Reads the small part of TOML that the manifest uses: text, lists of text and one level of tables. */
export function readManifest(text: string): Table {
  const root: Table = {};
  let table = root;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const head = /^\[(\w+)\]$/.exec(line);
    const pair = /^(\w+)\s*=\s*(.+)$/.exec(line);
    if (head) root[head[1]] = table = {};
    else if (pair) table[pair[1]] = JSON.parse(pair[2]);
    else throw new Error(`Unknown line in the manifest: ${line}`);
  }
  return root;
}

/** The add-on and the list that Blender reads when its link is dragged from the page: a repository of extensions. */
export function addonRepo(root: string, page?: string): Record<string, Uint8Array | string> {
  const read = (name: string) => readFileSync(resolve(root, 'blender/haircards_bridge', name), 'utf8').replaceAll('\r\n', '\n');
  const manifest = read('blender_manifest.toml');
  // a copy served somewhere else opens the page there
  const code = read('__init__.py').replace(/^PAGE = ".*"$/m, (line) => (page ? `PAGE = ${JSON.stringify(page)}` : line));
  const bytes = (s: string) => new Uint8Array(Buffer.from(s, 'utf8'));
  // a fixed date, so the file only changes when the add-on does
  const zip = zipSync({ '__init__.py': bytes(code), 'blender_manifest.toml': bytes(manifest) }, { mtime: '2026-01-01T00:00:00' });
  const info = readManifest(manifest);
  const name = `${info.id}-${info.version}.zip`;
  const entry = { ...info, archive_url: `./${name}`, archive_size: zip.length, archive_hash: `sha256:${createHash('sha256').update(zip).digest('hex')}` };
  return { [`addon/${name}`]: zip, 'addon/index.json': JSON.stringify({ version: 'v1', blocklist: [], data: [entry] }, null, 2) };
}

/** Serves the repository next to the page, and adds it to the build. */
export const addonRepoPlugin = (): Plugin => ({
  name: 'haircards-addon-repo',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = (req.url ?? '').split('?')[0].slice(1);
      if (!path.startsWith('addon/')) { next(); return; }
      const file = addonRepo(server.config.root, `http://${req.headers.host}/`)[path];
      if (!file) { next(); return; }
      res.setHeader('Content-Type', path.endsWith('.zip') ? 'application/zip' : 'application/json');
      res.end(file);
    });
  },
  generateBundle() {
    for (const [fileName, source] of Object.entries(addonRepo(import.meta.dirname + '/..'))) this.emitFile({ type: 'asset', fileName, source });
  },
});
