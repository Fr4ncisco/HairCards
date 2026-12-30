import { zipSync } from 'fflate';
import { buildMesh, rowOffsets } from '../core/mesh';
import type { MapName, Project } from '../core/project';
import type { HairRenderer } from '../render/renderer';
import { writeGlb } from './glb';
import type { PngJob, PngReply } from './png.worker';

type Bytes = Uint8Array<ArrayBuffer>;
type Files = Record<string, Bytes>;
interface MapJob { file: string; map: MapName; directx: boolean }
export type Progress = (done: number, total: number, file: string) => void;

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
async function renderMaps(renderer: HairRenderer, p: Project, jobs: MapJob[], onProgress: Progress): Promise<Files> {
  const w = p.size;
  const h = p.size / p.aspect;
  if (w > renderer.maxSize) throw new Error(`This graphics card is limited to ${renderer.maxSize} px textures.`);
  renderer.setProject(p);
  const atlas = renderer.createAtlas(w, h);
  const worker = new Worker(new URL('./png.worker.ts', import.meta.url), { type: 'module' });
  const files: Files = {};
  try {
    renderer.render(atlas);
    for (const [i, { file, map, directx }] of jobs.entries()) {
      onProgress(i, jobs.length, file);
      renderer.compose(atlas, map, p.packed, directx);
      const rgba = renderer.readOut(atlas);
      if (renderer.gl.isContextLost()) throw new Error('The graphics context was lost. Try a smaller size.');
      files[file] = await encode(worker, { rgba, w, h, channels: channelsOf(map), srgb: map === 'BaseColor' });
    }
  } finally {
    worker.terminate();
    renderer.disposeAtlas(atlas);
  }
  return files;
}

/** Texture files a GLB needs. Its normal is always OpenGL, so it gets its own file when the maps use DirectX. */
function glbJobs(p: Project): [MapJob, MapJob] {
  const dx = p.normalFormat === 'directx';
  return [
    { file: `${p.prefix}_BaseColor.png`, map: 'BaseColor', directx: false },
    { file: `${p.prefix}_Normal${dx ? '_GL' : ''}.png`, map: 'Normal', directx: false },
  ];
}

function makeGlb(renderer: HairRenderer, p: Project, files: Files, only?: Set<number>): Bytes {
  renderer.setProject(p);
  const rects = renderer.meshRects();
  const ids = p.cards.map((_, i) => i).filter((i) => !only || only.has(i));
  const meshes = ids.map((i) => buildMesh(p.cards[i], rects[i], p));
  const xs = rowOffsets(meshes.map((m) => m.width));
  const [color, normal] = glbJobs(p).map((j) => j.file);
  const embed = p.mesh.embedTextures;
  return writeGlb(meshes.map((mesh, k) => ({ name: p.cards[ids[k]].name, mesh, x: xs[k] })), {
    materialName: p.prefix.replace(/^T_/, 'M_'),
    alpha: p.mesh.alpha,
    vertexColors: p.mesh.vertexColors,
    baseColor: embed ? files[color] : color,
    normal: embed ? files[normal] : normal,
  });
}

/** Everything in one ZIP. PNGs are already compressed; storing them keeps it fast. */
export async function exportZip(renderer: HairRenderer, project: Project, onProgress: Progress): Promise<Bytes> {
  const p = structuredClone(project);
  const jobs: MapJob[] = p.exportMaps.map((map) => ({ file: `${p.prefix}_${map}.png`, map, directx: p.normalFormat === 'directx' }));
  const wanted = new Set(jobs.map((j) => j.file));
  if (p.mesh.inZip) jobs.push(...glbJobs(p).filter((j) => !wanted.has(j.file)));
  const files = await renderMaps(renderer, p, jobs, onProgress);
  if (p.mesh.inZip) {
    const glb = makeGlb(renderer, p, files);
    // Textures rendered only to be embedded do not need a loose copy.
    if (p.mesh.embedTextures) for (const f of Object.keys(files)) if (!wanted.has(f)) delete files[f];
    files[`${p.prefix}_Cards.glb`] = glb;
  }
  files[`${p.prefix}_project.json`] = new TextEncoder().encode(JSON.stringify(p, null, 2));
  return zipSync(files, { level: 0 }) as Bytes;
}

/** A single GLB, or a ZIP with the GLB and its two textures when they are kept separate. */
export async function exportGlb(renderer: HairRenderer, project: Project, only: Set<number> | undefined, onProgress: Progress): Promise<{ data: Bytes; name: string }> {
  const p = structuredClone(project);
  const files = await renderMaps(renderer, p, glbJobs(p), onProgress);
  const glb = makeGlb(renderer, p, files, only);
  const name = `${p.prefix}_Cards`;
  if (p.mesh.embedTextures) return { data: glb, name: `${name}.glb` };
  return { data: zipSync({ ...files, [`${name}.glb`]: glb }, { level: 0 }) as Bytes, name: `${name}.zip` };
}
