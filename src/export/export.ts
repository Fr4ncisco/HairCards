import { zipSync } from 'fflate';
import { assemble, mergeMeshes } from '../core/hair';
import { assembleImported, importedUvs, type ImportedHair } from '../core/imported';
import { exportStyle, onHead, type MapName, type Project } from '../core/project';
import type { HairRenderer } from '../render/renderer';
import type { HairAssets } from '../ui/assets';
import { writeGlb, type GlbSolid } from './glb';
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

const linear = (hex: string) => [1, 3, 5].map((i) => {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}) as [number, number, number];

function headSolid(p: Project, { head }: HairAssets): GlbSolid {
  return {
    name: 'Head', positions: head.positions, normals: head.normals,
    parts: [
      { indices: head.skin, material: 'M_Head', color: linear('#a8a09a') },
      { indices: head.scalp, material: 'M_Scalp', color: linear(p.color.root) },
    ],
  };
}

function makeGlb(renderer: HairRenderer, p: Project, files: Files, assets: HairAssets | null, imported: ImportedHair | null, only?: Set<number>, textures = true): Bytes {
  p.hair.style = exportStyle(p);
  renderer.setProject(p);
  const own = p.hair.style === 'imported';
  if (own && !imported) throw new Error('Import the hair again to export it.');
  const pieces = own ? assembleImported(imported!, p, renderer.meshRects(), only) : assemble(p, renderer.meshRects(), assets?.styles ?? null, only, assets?.skull);
  if (!pieces.length) throw new Error(only ? 'The selected cards are not used in this hairstyle.' : 'This hairstyle has no hair.');
  const { style, showHead } = p.hair;
  const styled = style !== 'cards';
  const [color, normal] = glbJobs(p).map((j) => j.file);
  const embed = p.mesh.embedTextures;
  const texture = (f: string) => (textures ? (embed ? files[f] : f) : null);
  const objects = styled
    ? [{ name: { custom: 'Hair', female: 'Hair_Female', male: 'Hair_Male', imported: imported?.mesh.name || 'Hair' }[style], mesh: mergeMeshes(pieces.map((x) => x.mesh)), x: 0 }]
    : pieces.map(({ index, mesh, x }) => ({ name: p.cards[index].name, mesh, x }));
  return writeGlb(objects, {
    solid: onHead(style) && showHead && assets ? headSolid(p, assets) : undefined,
    materialName: p.prefix.replace(/^T_/, 'M_'),
    alpha: p.mesh.alpha,
    vertexColors: p.mesh.vertexColors,
    baseColor: texture(color),
    normal: texture(normal),
  });
}

/** Everything in one ZIP. PNGs are already compressed; storing them keeps it fast. */
export async function exportZip(renderer: HairRenderer, project: Project, assets: HairAssets | null, imported: ImportedHair | null, onProgress: Progress): Promise<Bytes> {
  const p = structuredClone(project);
  const jobs: MapJob[] = p.exportMaps.map((map) => ({ file: `${p.prefix}_${map}.png`, map, directx: p.normalFormat === 'directx' }));
  const wanted = new Set(jobs.map((j) => j.file));
  if (p.mesh.inZip) jobs.push(...glbJobs(p).filter((j) => !wanted.has(j.file)));
  const files = await renderMaps(renderer, p, jobs, onProgress);
  if (p.mesh.inZip) {
    const glb = makeGlb(renderer, p, files, assets, imported);
    // Textures rendered only to be embedded do not need a loose copy.
    if (p.mesh.embedTextures) for (const f of Object.keys(files)) if (!wanted.has(f)) delete files[f];
    files[`${p.prefix}_Cards.glb`] = glb;
  }
  files[`${p.prefix}_project.json`] = new TextEncoder().encode(JSON.stringify(p, null, 2));
  return zipSync(files, { level: 0 }) as Bytes;
}

/** What the add-on needs: new UVs for a mesh that came from Blender, or else the hair in a GLB without textures. */
export interface BlenderDesign { kind: 'uvs' | 'glb'; material: string; maps: MapName[]; parts: Bytes[] }
export async function forBlender(renderer: HairRenderer, project: Project, assets: HairAssets | null, imported: ImportedHair | null, onlyUvs: boolean, only: Set<number> | undefined, onProgress: Progress): Promise<BlenderDesign> {
  const p = structuredClone(project);
  const maps = p.extraMaps.blender;
  const jobs = [...glbJobs(p), ...maps.map((map) => ({ file: `extra_${map}`, map, directx: false }))];
  const files = await renderMaps(renderer, p, jobs, onProgress);
  renderer.setProject(p);
  const first = onlyUvs ? new Uint8Array(importedUvs(imported!, p, renderer.meshRects()).buffer) : makeGlb(renderer, p, files, assets, imported, only, false);
  return { kind: onlyUvs ? 'uvs' : 'glb', material: p.prefix.replace(/^T_/, 'M_'), maps, parts: [first, ...jobs.map((j) => files[j.file])] };
}

/** A single GLB, or a ZIP when its textures are kept separate or other maps go with it. */
export async function exportGlb(renderer: HairRenderer, project: Project, assets: HairAssets | null, imported: ImportedHair | null, only: Set<number> | undefined, onProgress: Progress): Promise<{ data: Bytes; name: string }> {
  const p = structuredClone(project);
  const own = glbJobs(p);
  const extra: MapJob[] = p.extraMaps.glb.map((map) => ({ file: `${p.prefix}_${map}.png`, map, directx: p.normalFormat === 'directx' }));
  const files = await renderMaps(renderer, p, [...own, ...extra], onProgress);
  const glb = makeGlb(renderer, p, files, assets, imported, only);
  const name = `${p.prefix}_Cards`;
  if (p.mesh.embedTextures) {
    if (!extra.length) return { data: glb, name: `${name}.glb` };
    for (const j of own) delete files[j.file];
  }
  return { data: zipSync({ ...files, [`${name}.glb`]: glb }, { level: 0 }) as Bytes, name: `${name}.zip` };
}
