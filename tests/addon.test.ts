import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { addonLink } from '../src/ui/blender';
import { addonRepo } from '../tools/addon-repo';

describe('repository of the add-on', () => {
  const files = addonRepo('.');
  const { data: [entry] } = JSON.parse(files['addon/index.json'] as string);

  it('lists the file it serves', () => {
    const zip = files[`addon/${entry.archive_url.slice(2)}`] as Uint8Array;
    expect(Object.keys(unzipSync(zip)).sort()).toEqual(['__init__.py', 'blender_manifest.toml']);
    expect(entry).toMatchObject({ id: 'haircards_bridge', type: 'add-on', blender_version_min: '4.2.0', archive_size: zip.length, permissions: { files: expect.any(String) } });
    expect(entry.archive_hash).toBe('sha256:' + createHash('sha256').update(zip).digest('hex'));
    expect(addonRepo('.')['addon/index.json']).toBe(files['addon/index.json']);
  });

  it('is where the link of the page points', () => {
    const url = new URL(addonLink('https://example.com/HairCards/'));
    expect(url.pathname).toBe(`/HairCards/addon/${entry.archive_url.slice(2)}`);
    expect(url.searchParams.get('repository')).toBe('./index.json');
  });
});
