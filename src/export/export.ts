import { zipSync } from 'fflate';
import type { MapName, Project } from '../core/project';
import type { HairRenderer } from '../render/renderer';
import type { PngJob, PngReply } from './png.worker';

export const channelsOf = (map: MapName): 1 | 3 | 4 =>
  map === 'BaseColor' || map === 'Packed' ? 4 : map === 'Normal' || map === 'Flow' ? 3 : 1;

function encode(worker: Worker, job: PngJob): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((resolve, reject) => {
    worker.onmessage = (e: MessageEvent<PngReply>) => ('png' in e.data ? resolve(e.data.png) : reject(new Error(e.data.error)));
    worker.onerror = (e) => reject(new Error(e.message || 'PNG encoder failed'));
    worker.postMessage(job, [job.rgba.buffer]);
  });
}

/** Renders the maps at full size. Strands are drawn before the first await, so later edits cannot leak in. */
export async function exportMaps(
  renderer: HairRenderer, project: Project, maps: MapName[], onProgress: (done: number, map: MapName) => void,
): Promise<Record<string, Uint8Array<ArrayBuffer>>> {
  const p = structuredClone(project);
  const w = p.size;
  const h = p.size / p.aspect;
  if (w > renderer.maxSize) throw new Error(`This graphics card is limited to ${renderer.maxSize} px textures.`);
  renderer.setProject(p);
  const atlas = renderer.createAtlas(w, h);
  const worker = new Worker(new URL('./png.worker.ts', import.meta.url), { type: 'module' });
  const files: Record<string, Uint8Array<ArrayBuffer>> = {};
  try {
    renderer.render(atlas);
    for (const [i, map] of maps.entries()) {
      onProgress(i, map);
      renderer.compose(atlas, map, p.packed, p.normalFormat === 'directx');
      const rgba = renderer.readOut(atlas);
      if (renderer.gl.isContextLost()) throw new Error('The graphics context was lost. Try a smaller size.');
      files[`${p.prefix}_${map}.png`] = await encode(worker, { rgba, w, h, channels: channelsOf(map), srgb: map === 'BaseColor' });
    }
  } finally {
    worker.terminate();
    renderer.disposeAtlas(atlas);
  }
  return files;
}

export async function exportZip(renderer: HairRenderer, project: Project, onProgress: (done: number, map: MapName) => void): Promise<Uint8Array<ArrayBuffer>> {
  const json = new TextEncoder().encode(JSON.stringify(project, null, 2));
  const files = await exportMaps(renderer, project, project.exportMaps, onProgress);
  // PNGs are already compressed; storing them keeps the zip fast.
  return zipSync({ ...files, [`${project.prefix}_project.json`]: json }, { level: 0 });
}
