import './ui/style.css';
import {
  CARD_CHOICE, CARD_PARAMS, CARD_TYPES, COLOR_PARAMS, HAIR_PARAMS, MESH_KEYS, MAPS, MAX_CARDS, PACK_SOURCES, PADDING, SIZES, HEAD_STYLES, ZONES, ZONE_CHOICES, STRIP_WIDTH, DRAW_HEIGHT, MAX_EDITS, MAX_SURFACES, STRIP_POINTS, SURFACE_PARAMS, POINT_ROLL, POINT_WIDTH, cardDefaults, createCard, defaultProject, exportStyle, onHead, parseProject, IMPORT_DEFAULTS, IMPORT_PARAMS, EXTRA_MAPS, HEAD_PARAMS, ROOT_SHADE, newImported, sanitizePrefix,
  type CardParam, type ColorParam, type HairParam, type MeshSettings, type PackSource, type ImportedPiece, type Shown, type StripEdit, type StyleName, type Surface, type SurfaceParam, type HeadParam, type MapName,
} from './core/project';
import { editCards, resizeCards, type EditMode } from './core/edit';
import { assemble, baseStrips, cardsByLayer, stripPath, zoneOf, type Piece } from './core/hair';
import { add, cross, triangleCount, widthFactor, type V3 } from './core/mesh';
import { FIRST_ADDED, castRay, copyStrip, deleteStrip, evenly, extendStroke, findStrip, nextId, saveStroke, startStroke, type Stroke, movePoint, pointRoll, pointWidth, saveStrip, shapePoint, toSkin } from './core/strips';
import { createSurface, moveSurface, nextSurfaceId, releaseSurface, startHanging, surfaceLines, surfaceOf, surfaceStrips } from './core/surface';
import { assembleImported, recognize, similar, type ImportedHair, type ImportedMesh } from './core/imported';
import { fitHead, type HeadFit } from './core/headfit';
import { readGlb } from './core/glbread';
import { exportGlb, exportZip, forBlender, type Progress } from './export/export';
import { ALPHA_CUTOFF } from './export/glb';
import { addonLink, addonZip, shareLink, cameFromBlender, findLink, meshFromBlender, sendToBlender } from './ui/blender';
import { keepMesh, keptMesh } from './ui/meshstore';
import { HairRenderer } from './render/renderer';
import { download, h, select, slider, swatch } from './ui/dom';
import { t, type TextKey } from './ui/i18n';
import { Preview } from './ui/preview';
import { loadHairAssets, type HairAssets } from './ui/assets';
import { Store } from './ui/store';
import type { PointChange, Shading, StripView, View3D } from './ui/view3d';
import type { GizmoMode } from './ui/gizmo';
import { SUPPORT_URL } from './ui/links';

const app = document.getElementById('app')!;

const GROUPS: [TextKey, CardParam[]][] = [
  ['g_strands', ['count', 'thickness', 'thicknessVar']],
  ['g_length', ['length', 'lengthVar', 'taper', 'rootVar']],
  ['g_clumping', ['clumps', 'clumpRoot', 'clumpTip']],
  ['g_shape', ['waveAmp', 'waveFreq', 'curl', 'frizz', 'flyaways']],
];
const MESH_GROUPS: [TextKey, CardParam[]][] = [
  ['g_size', ['meshLength', 'meshWidth']],
  ['tip', ['tipShape', 'tipStart', 'tipWidth']],
  ['g_bend', ['bend', 'bendPos', 'twist', 'cup', 'meshWave', 'meshWaveCycles']],
  ['g_topology', ['segLength', 'segWidth', 'planes']],
  ['g_use', ['auto']],
];
/** Settings with two named values instead of a slider. */
const CHOICES: Partial<Record<CardParam, [TextKey, TextKey]>> = { tipShape: ['rectangular', 'pointed'], auto: ['autoOff', 'autoOn'] };
/** Buttons and keys that choose what the gizmo of a point shows. */
const GIZMO_BUTTONS: [GizmoMode, TextKey, string][] = [['all', 'gizmoAll', ''], ['move', 'gizmoMove', 'G'], ['roll', 'gizmoRoll', 'R'], ['width', 'gizmoWidth', 'S']];
/** Card settings a hairstyle takes from its own curves instead. */
const CURVE_KEYS: CardParam[] = ['meshLength', 'meshWidth', 'bend', 'bendPos'];
const UNITS: Partial<Record<CardParam, string>> = {
  thickness: 'px', meshLength: 'cm', meshWidth: 'cm', bend: '°', twist: '°', cup: '°',
};
const UNITLESS = new Set<string>(['count', 'clumps', 'waveFreq', 'seed', 'width', 'meshWaveCycles', 'segLength', 'segWidth', 'planes']);
const HINTS: Partial<Record<string, TextKey>> = { thickness: 'h_thickness', width: 'h_width', curl: 'h_curl', meshWidth: 'h_meshWidth', bendPos: 'h_bendPos', planes: 'h_planes', rootVar: 'h_rootVar', auto: 'h_auto' };
const HEAD_KEYS = Object.keys(HEAD_PARAMS) as HeadParam[];
const isMeshKey = (k: CardParam) => (MESH_KEYS as readonly CardParam[]).includes(k);

function start(): void {
  const store = new Store();
  const canvas = h('canvas', {});
  const renderer = new HairRenderer(canvas);
  const preview = new Preview(canvas, renderer, () => store.project, (i, toggle) => pick(i, toggle ? 'toggle' : 'one'));
  let tab: 'card' | 'mesh' | 'color' | 'atlas' = 'card';
  let busy = false;
  let editMode: EditMode = 'offset';
  let view3d: View3D | null = null;
  let in3d = false;
  let assets: HairAssets | null = null;
  let shading: Shading = 'material';
  let onlySelected = false;
  let editing = false;
  let strip: number | null = null;
  let point: number | null = null;
  let gizmo: GizmoMode = 'all';
  let influence = 50;
  let drawing = false;
  /** What the lines drawn on the head make. */
  let tool: 'strip' | 'surface' = 'strip';
  /** Line of the roots of a new surface, while the one of the tips is missing. */
  let roots: Stroke | null = null;
  let surface: number | null = null;
  let draggedSurface: Surface | null = null;
  /** Hair the Head button goes back to. */
  let headStyle: Exclude<Shown, 'cards'> = 'custom';
  /** Meshes imported in this visit, by key. Undo may ask for an earlier one. */
  const meshes = new Map<string, ImportedHair>();
  const imported = () => meshes.get(store.project.imported?.key ?? '') ?? null;
  /** Selected pieces of the imported hair. */
  let pieces = new Set<number>();
  const { link: opened, fresh } = findLink();
  let link = opened;
  /** Where the export goes. */
  type Target = 'blender' | 'glb' | 'zip';
  let target: Target = link ? 'blender' : 'glb';
  let exportPicked = false;
  /** Place of the head in every imported hair. */
  const fits = new WeakMap<ImportedHair, HeadFit>();
  const headFit = (hair: ImportedHair) => {
    if (!assets) return null;
    let fit = fits.get(hair);
    if (!fit) fits.set(hair, fit = fitHead(hair, assets.skull));
    return fit;
  };
  const brush = { card: 'zone', width: 4, height: DRAW_HEIGHT.def, mirror: false };
  let stroke: (Stroke & { id: number }) | null = null;
  let dragged: StripEdit | null = null;

  const status = h('span', { className: 'status', role: 'status' });
  const cardCount = h('input', { type: 'number', min: '1', max: String(MAX_CARDS), step: '1', 'aria-label': t('cardCount'), title: t('cardCount') });
  cardCount.addEventListener('change', () => {
    if (Number.isFinite(cardCount.valueAsNumber)) store.project.cards = resizeCards(store.project.cards, cardCount.valueAsNumber, randomSeed);
    changed();
  });
  const selectAll = h('button', { title: `${t('selectAll')} (Ctrl+A)`, onclick: () => pickAll() }, t('selectAll'));
  const cardList = h('div', { className: 'cards' });
  const cardTools = h('div', { className: 'tools' });
  const mapBar = h('div', { className: 'maps', role: 'group', 'aria-label': 'Map' });
  const stage = h('div', { className: 'stage' }, preview.el);
  const trisLabel = h('span', {});
  const lightBox = h('label', { className: 'light' });
  const panel = h('div', { className: 'panel' });
  const tabs = h('div', { className: 'tabs' });
  const undoBtn = h('button', { onclick: () => { store.undo(); changed(); } }, t('undo'));
  const redoBtn = h('button', { onclick: () => { store.redo(); changed(); } }, t('redo'));
  const exportBtn = h('button', { className: 'primary', onclick: () => { tab = 'atlas'; drawChrome(); drawPanel(); } }, t('export'));
  const file = h('input', { type: 'file', accept: '.json,.glb,application/json,model/gltf-binary', hidden: true });

  canvas.addEventListener('webglcontextlost', () => { status.textContent = t('contextLost'); });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    try {
      if (/\.glb$/i.test(f.name)) { await importHair(readGlb(await f.arrayBuffer(), f.name.replace(/\.glb$/i, ''))); return; }
      store.replace(parseProject(JSON.parse(await f.text())));
      selectOnly(0);
      status.textContent = f.name;
      changed();
      preview.fit();
    } catch (e) {
      status.textContent = `${t('openFailed')}: ${(e as Error).message}`;
    }
  });

  /** Reset buttons of the current panel. They only show when there is something to reset. */
  let resets: { el: HTMLElement; same: () => boolean }[] = [];
  /** Refreshes other text of the panel that follows the edits. */
  let syncPanel = () => {};
  const syncResets = () => { syncPanel(); for (const r of resets) r.el.classList.toggle('off', r.same()); };
  const resetButton = (label: string, same: () => boolean, reset: () => void) => {
    const text = `${t('reset')} ${label}`;
    const el = h('button', {
      className: 'reset', title: text, 'aria-label': text,
      onclick: (e: Event) => { e.preventDefault(); reset(); changed(); }, // preventDefault keeps a section from folding
    }, '↺');
    resets.push({ el, same });
    return el;
  };
  /** Reset button for some keys of a settings object. */
  const resetKeys = <K extends string>(label: string, target: Record<K, unknown>, def: Record<K, unknown>, ...keys: K[]) =>
    resetButton(label, () => keys.every((k) => target[k] === def[k]), () => { for (const k of keys) target[k] = def[k]; });

  /** Selected strip while editing. */
  const currentStrip = () => {
    const { style } = store.project.hair;
    return editing && strip !== null && assets && onHead(style) ? findStrip(store.project, assets.styles, style, strip) : null;
  };
  const currentSurface = () => {
    const { style } = store.project.hair;
    return editing && surface !== null && onHead(style) ? store.project.surfaces[style].find((s) => s.id === surface) ?? null : null;
  };
  const saveSurface = (s: Surface) => {
    const { style } = store.project.hair;
    if (!onHead(style)) return;
    const list = store.project.surfaces[style];
    const i = list.findIndex((x) => x.id === s.id);
    if (i < 0) list.push(s);
    else list[i] = s;
  };
  /** Takes a surface out of the hairstyle. */
  const dropSurface = (id: number) => {
    const { style } = store.project.hair;
    if (onHead(style)) store.project.surfaces[style] = store.project.surfaces[style].filter((s) => s.id !== id);
  };
  const deselect = () => { strip = point = surface = null; };
  const pickStrip = (id: number | null) => { deselect(); if (id !== null) { surface = surfaceOf(id); strip = surface === null ? id : null; } drawPanel(); meshLive(); };
  const pickPoint = (i: number | null) => { point = i; drawPanel(); meshLive(); };
  const setGizmo = (mode: GizmoMode) => { gizmo = mode; drawPanel(); meshLive(); };
  const setEditing = (on: boolean) => {
    editing = on;
    drawing = false;
    roots = null;
    deselect();
    if (on) { onlySelected = false; tab = 'mesh'; }
    drawChrome();
    drawPanel();
    meshLive();
  };
  const setDrawing = (on: boolean, next = tool) => {
    if (on && !editing) setEditing(true);
    drawing = on;
    if (on) surface = null;
    if (on && next === 'surface') deselect();
    tool = next;
    roots = null;
    point = null;
    drawChrome();
    drawPanel();
    meshLive();
  };
  const drawLine = (step: 'start' | 'move' | 'end', sight: Parameters<typeof startStroke>[0]): boolean => {
    const { style } = store.project.hair;
    if (!assets || !onHead(style)) return false;
    if (tool === 'surface') return drawSurface(style, step, sight, assets.skull);
    if (step === 'start') {
      surface = null;
      const room = MAX_EDITS - store.project.edits[style].length;
      if (room < (brush.mirror ? 2 : 1)) { status.textContent = t('tooManyStrips'); return false; }
      const line = startStroke(sight, brush.height, assets.skull);
      stroke = line && { ...line, id: nextId(store.project, style) };
      return !!stroke;
    }
    if (!stroke) return false;
    extendStroke(stroke, sight, brush.height, assets.skull);
    const made = saveStroke(store.project, style, stroke.id, stroke, brush, assets.skull);
    strip = made ? stroke.id : null;
    if (step === 'end') {
      stroke = null;
      if (made) commit();
      drawPanel();
    }
    meshLive();
    return true;
  };
  /** First the line of the roots, then the one of the tips. The surface shows while the second one is drawn. */
  const drawSurface = (style: StyleName, step: 'start' | 'move' | 'end', sight: Parameters<typeof startStroke>[0], skull: HairAssets['skull']): boolean => {
    if (step === 'start') {
      if (store.project.surfaces[style].length >= MAX_SURFACES) { status.textContent = t('tooManySurfaces'); return false; }
      // hair may end in the air, so the second line starts anywhere
      const line = startStroke(sight, DRAW_HEIGHT.def, skull) ?? (roots && startHanging(sight, roots.path[roots.path.length >> 1]));
      stroke = line && { ...line, id: nextSurfaceId(store.project, style) };
      return !!stroke;
    }
    if (!stroke) return false;
    extendStroke(stroke, sight, DRAW_HEIGHT.def, skull);
    const make = () => {
      if (!stroke || !roots) return null;
      dropSurface(stroke.id);
      const made = createSurface(stroke.id, roots, stroke, skull);
      if (made) saveSurface({ ...made, ...(store.project.hair.length === 100 ? {} : { drawn: store.project.hair.length }) });
      surface = made && made.id;
      return made;
    };
    if (step === 'end') {
      const made = make();
      if (!roots) roots = evenly(stroke.path, 2) && { path: stroke.path, hanging: false };
      stroke = null;
      if (made) { roots = null; drawing = false; commit(); }
      drawPanel();
      meshLive();
    } else if (!waiting) {
      // several steps arrive in one frame, and the surface is only needed once
      waiting = true;
      requestAnimationFrame(() => { waiting = false; if (stroke) { make(); meshLive(); } });
    }
    return true;
  };
  let waiting = false;
  const dragPoint = (i: number, change: PointChange, done: boolean) => {
    const { style } = store.project.hair;
    if (currentSurface()) {
      draggedSurface ??= currentSurface()!;
      point = i;
      if (change.kind === 'move' && assets) saveSurface(moveSurface(draggedSurface, i, toSkin(add(draggedSurface.points[i] as V3, change.move, 1), change.eye, assets.skull), influence, assets.skull));
      meshLive();
      if (!done) return;
      draggedSurface = null;
      commit();
      drawPanel();
      return;
    }
    dragged ??= currentStrip();
    if (!dragged || !assets || !onHead(style)) return;
    point = i;
    saveStrip(store.project, style,
      change.kind === 'move' ? movePoint(dragged, i, toSkin(add(dragged.points[i] as V3, change.move, 1), change.eye, assets.skull), influence, assets.skull)
      : change.kind === 'roll' ? shapePoint(dragged, i, { roll: pointRoll(dragged, i) + change.degrees }, influence)
      : shapePoint(dragged, i, { width: pointWidth(dragged, i) * change.factor }, influence));
    meshLive();
    if (!done) return;
    dragged = null;
    commit();
    drawPanel();
  };
  const removeStrip = () => {
    const { style } = store.project.hair;
    if (currentSurface()) { dropSurface(surface!); deselect(); changed(); return; }
    if (!currentStrip() || !assets || !onHead(style)) return;
    deleteStrip(store.project, assets.styles, style, strip!);
    strip = point = null;
    changed();
  };
  /** Points and line of the selected strip, where the hair is drawn. */
  const stripView = (pieces: Piece[]): StripView | null => {
    if (!editing) return null;
    const grid = currentSurface();
    if (grid) {
      const points = grid.points as V3[];
      return {
        strip: null, drawing, row: STRIP_POINTS, handles: drawing ? [] : points, lines: surfaceLines(grid),
        gizmo: point === null || drawing ? null : { point, centre: points[point], axis: [0, 1, 0], side: [1, 0, 0], half: 1, mode: 'move' },
      };
    }
    if (drawing && tool === 'surface') return { strip: null, drawing, row: 1, handles: [], lines: [roots, stroke].flatMap((l) => (l && l.path.length > 1 ? [l.path] : [])), gizmo: null };
    const s = currentStrip();
    const card = store.project.cards[pieces.find((x) => x.strip === strip)?.index ?? -1];
    // between lines the last strip is not marked, or it would cover the head when the view turns
    if (!s || !card || (drawing && !stroke)) return { strip: null, handles: [], row: 1, lines: [], gizmo: null, drawing };
    const last = s.points.length - 1;
    const path = stripPath(s, card, store.project, assets!.skull);
    const at = (u: number) => path.frameAt(path.timeOf(u)).centre.map((v) => v * 100) as V3;
    let g: StripView['gizmo'] = null;
    if (point !== null && !drawing) {
      const { side, face, scale = 1 } = path.frameAt(path.timeOf(point));
      const half = path.width * 50 * widthFactor(card, Math.min(1, path.timeOf(point))) * scale;
      g = { point, centre: at(point), axis: cross(side, face), side, half, mode: gizmo };
    }
    // while drawing, the points of the last strip would be in the way of the next one
    return { strip, drawing, handles: drawing ? [] : s.points.map((_, i) => at(i)), row: STRIP_POINTS, lines: [Array.from({ length: last * 8 + 1 }, (_, k) => at(k / 8))], gizmo: g };
  };

  /** Shows a hair made elsewhere. Choices made before over the same mesh are kept. */
  async function importHair(mesh: ImportedMesh): Promise<void> {
    const hair = recognize(mesh);
    const p = store.project;
    meshes.set(hair.key, hair);
    void keepMesh(mesh);
    if (p.imported?.key !== hair.key) p.imported = newImported(hair.key, mesh.name);
    pieces = new Set();
    await setMode(true);
    await setStyle('imported');
    status.textContent = `${mesh.name}: ${hair.pieces.length} ${t('piecesFound')}`;
  }
  const pickPiece = (id: number | null, toggle: boolean) => {
    if (id === null) pieces.clear();
    else if (!toggle) pieces = new Set([id]);
    else if (!pieces.delete(id)) pieces.add(id);
    tab = 'mesh';
    drawChrome();
    drawPanel();
    meshLive();
  };
  /** Changes the selected pieces. Those left as they came are not stored. */
  const setPieces = (part: Partial<ImportedPiece>) => {
    const own = store.project.imported;
    if (!own) return;
    const all = new Map(own.pieces.map((x) => [x.id, x]));
    for (const id of pieces) {
      const next = { ...IMPORT_DEFAULTS, ...all.get(id), ...part, id };
      if ((Object.keys(IMPORT_DEFAULTS) as (keyof typeof IMPORT_DEFAULTS)[]).every((k) => next[k] === IMPORT_DEFAULTS[k])) all.delete(id);
      else all.set(id, next);
    }
    own.pieces = [...all.values()].sort((a, b) => a.id - b.id);
  };
  const live = () => { syncResets(); preview.invalidate(); };
  /** Rebuilds the 3D cards. Cheap: the textures are not touched. */
  const meshLive = () => {
    syncResets();
    if (!in3d || !view3d) return;
    renderer.setProject(store.project);
    view3d.setShading(shading);
    const own = store.project.hair.style === 'imported';
    const hair = imported();
    const shown = own ? (hair ? assembleImported(hair, store.project, renderer.meshRects()) : []) : assemble(store.project, renderer.meshRects(), assets?.styles ?? null, undefined, assets?.skull);
    const count = (list: typeof shown) => list.reduce((s, x) => s + x.mesh.indices.length / 3, 0);
    const picked = shown.filter((x) => preview.selection.has(x.index));
    trisLabel.textContent = `${count(shown)} ${t('triangles')} (${count(picked)} ${t('selectedTris')})`;
    view3d.setPieces(store.project, onlySelected ? picked : shown, preview.selection, assets?.head ?? null, stripView(shown), own && hair ? { centre: hair.centre, size: hair.size, fit: headFit(hair), picked: pieces } : null);
  };
  /** Downloads the head when the project needs it. False when it failed. */
  async function needAssets(): Promise<boolean> {
    if (assets || store.project.hair.style === 'cards') return true;
    try {
      assets = await loadHairAssets();
      return true;
    } catch (e) {
      status.textContent = `${t('failed3d')}: ${(e as Error).message}`;
      return false;
    }
  }
  async function setStyle(style: Shown): Promise<void> {
    store.project.hair.style = style;
    if (!await needAssets()) store.project.hair.style = 'cards';
    deselect();
    roots = null;
    if (!onHead(store.project.hair.style)) editing = false;
    tab = 'mesh';
    commit();
    drawPanel();
    meshLive();
    view3d?.fit();
  }
  async function setMode(to3d: boolean): Promise<void> {
    if (to3d === in3d) return;
    if (to3d && !view3d) {
      status.textContent = `${t('loading3d')}…`;
      try {
        const { View3D } = await import('./ui/view3d');
        view3d ??= new View3D((i, toggle) => pick(i, toggle ? 'toggle' : 'one'), { onDraw: drawLine, canDraw: (sight) => (tool === 'surface' && !!roots) || !!assets && !!castRay(sight, brush.height, assets.skull), onStrip: pickStrip, onPiece: pickPiece, onPoint: pickPoint, onDrag: dragPoint });
        view3d.setBackground(preview.back);
        stage.append(view3d.el);
        status.textContent = '';
      } catch (e) {
        status.textContent = `${t('failed3d')}: ${(e as Error).message}`;
        return;
      }
    }
    if (to3d && !await needAssets()) store.project.hair.style = 'cards';
    in3d = to3d;
    editing = false;
    preview.el.hidden = to3d;
    view3d!.el.hidden = !to3d;
    preview.onAtlas = to3d ? (a) => {
      const read = (map: 'BaseColor' | 'Normal') => { renderer.compose(a, map, store.project.packed, false); return renderer.readOut(a); };
      view3d!.setTextures(a.w, a.h, read('BaseColor'), read('Normal'));
      meshLive();
    } : null;
    if (to3d && tab === 'card') tab = 'mesh';
    if (!to3d && tab === 'mesh') tab = 'card';
    drawChrome();
    drawPanel();
    live();
  }
  const commit = () => {
    store.commit();
    if (!store.storageOk) status.textContent = t('saveFailed');
    drawChrome();
  };
  /** Full refresh after a structural change. */
  const changed = () => {
    const n = store.project.cards.length;
    preview.selected = Math.min(preview.selected, n - 1);
    preview.selection = new Set([...preview.selection].filter((i) => i < n)).add(preview.selected);
    if (!onHead(store.project.hair.style)) editing = false;
    commit();
    drawPanel();
    live();
    if (in3d) void needAssets().then(meshLive);
  };
  const selectOnly = (...ids: number[]) => { preview.selection = new Set(ids); preview.selected = ids[0]; };
  const showSelection = () => { if (tab !== 'mesh') tab = in3d ? 'mesh' : 'card'; drawChrome(); drawPanel(); preview.refresh(); meshLive(); };
  const pickAll = () => { preview.selection = new Set(store.project.cards.keys()); showSelection(); };
  const pick = (i: number, how: 'one' | 'toggle' | 'range') => {
    const sel = preview.selection;
    if (how === 'one') selectOnly(i);
    else if (how === 'range') {
      const [a, b] = [Math.min(i, preview.selected), Math.max(i, preview.selected)];
      preview.selection = new Set(Array.from({ length: b - a + 1 }, (_, k) => a + k));
    } else if (!sel.has(i)) { sel.add(i); preview.selected = i; }
    else if (sel.size > 1) {
      sel.delete(i);
      if (preview.selected === i) preview.selected = Math.min(...sel);
    }
    showSelection();
  };

  function drawChrome(): void {
    const { cards } = store.project;
    const sel = preview.selected;
    const picked = [...preview.selection].sort((a, b) => a - b);
    cardCount.value = String(cards.length);
    undoBtn.disabled = !store.canUndo;
    redoBtn.disabled = !store.canRedo;
    cardList.replaceChildren(...cards.map((c, i) => h('button', {
      className: 'card', 'aria-pressed': String(preview.selection.has(i)), title: t('h_select'),
      onclick: (e: MouseEvent) => { editing = false; pick(i, e.shiftKey ? 'range' : e.ctrlKey || e.metaKey ? 'toggle' : 'one'); },
    }, h('b', {}, c.name), h('span', {}, in3d ? `${triangleCount(c)} tris` : `${c.count} ${t('strands')}`))));

    /** Inserts after the last selected card and selects the new ones. */
    const insert = (...added: typeof cards) => {
      const at = picked[picked.length - 1] + 1;
      cards.splice(at, 0, ...added);
      selectOnly(...added.map((_, i) => at + i));
      if (tab !== 'mesh') tab = 'card';
      changed();
    };
    const move = (d: number) => { cards.splice(sel + d, 0, ...cards.splice(sel, 1)); selectOnly(sel + d); changed(); };
    const types = h('select', { disabled: cards.length >= MAX_CARDS, title: t('h_addType'), 'aria-label': t('addType') },
      h('option', { value: '' }, `${t('addType')}…`), ...CARD_TYPES.map((c, i) => h('option', { value: String(i) }, c.name)));
    types.addEventListener('change', () => {
      // zones and strips find cards by name, so every one needs its own
      const type = CARD_TYPES[Number(types.value)];
      let name = type.name;
      while (cards.some((c) => c.name === name)) name += ' copy';
      insert({ ...type, name: name.slice(0, 40), seed: name === type.name ? type.seed : randomSeed() });
    });
    cardTools.replaceChildren(
      h('button', { disabled: cards.length >= MAX_CARDS, onclick: () => insert(createCard(`Card ${cards.length + 1}`, { seed: randomSeed() })) }, t('add')),
      h('button', { disabled: cards.length + picked.length > MAX_CARDS, onclick: () => insert(...picked.map((i) => ({ ...cards[i], name: `${cards[i].name} copy`.slice(0, 40) }))) }, t('duplicate')),
      h('button', {
        disabled: cards.length <= picked.length,
        onclick: () => {
          store.project.cards = cards.filter((_, i) => !preview.selection.has(i));
          selectOnly(Math.min(picked[0], store.project.cards.length - 1));
          changed();
        },
      }, t('remove')),
      h('button', { disabled: picked.length > 1 || sel === 0, title: t('moveLeft'), 'aria-label': t('moveLeft'), onclick: () => move(-1) }, '←'),
      h('button', { disabled: picked.length > 1 || sel === cards.length - 1, title: t('moveRight'), 'aria-label': t('moveRight'), onclick: () => move(1) }, '→'),
      types,
    );

    trisLabel.hidden = lightBox.hidden = !in3d;
    const modes = h('div', { className: 'modes' }, ...[false, true].map((m) => h('button', {
      'aria-pressed': String(in3d === m), onclick: () => void setMode(m),
    }, t(m ? 'view3d' : 'texture'))));
    if (in3d) {
      const { style } = store.project.hair;
      const strips = onHead(style);
      if (style !== 'cards') headStyle = style;
      const shows = h('div', { className: 'modes' }, ...[false, true].map((head) => h('button', {
        'aria-pressed': String((style !== 'cards') === head), onclick: () => void setStyle(head ? headStyle : 'cards'),
      }, t(head ? 'head' : 's_cards'))));
      const hairstyles = h('select', { title: t('h_hairstyles'), 'aria-label': t('g_hair') },
        ...[...HEAD_STYLES, ...(store.project.imported ? ['imported' as const] : [])].map((s) => h('option', { value: s, selected: s === style }, t(`s_${s}`))));
      hairstyles.addEventListener('change', () => void setStyle(hairstyles.value as Shown));
      mapBar.replaceChildren(modes, shows, ...(style === 'cards' ? [] : [hairstyles, h('button', { title: t('h_importHair'), onclick: () => file.click() }, t('importHair'))]), ...(['material', 'wire', 'uv'] as const).map((s) => h('button', {
        'aria-pressed': String(shading === s), onclick: () => { shading = s; drawChrome(); meshLive(); },
      }, t(s))), ...(!strips ? [] : [h('button', {
        className: 'edit', title: t('h_editStrips'), 'aria-pressed': String(editing), onclick: () => setEditing(!editing),
      }, t('editStrips')), h('button', {
        title: `${t('h_draw')} (D)`, 'aria-pressed': String(editing && drawing && tool === 'strip'), onclick: () => setDrawing(!(editing && drawing && tool === 'strip'), 'strip'),
      }, t('draw')), h('button', {
        title: `${t('h_surface')} (F)`, 'aria-pressed': String(editing && drawing && tool === 'surface'), onclick: () => setDrawing(!(editing && drawing && tool === 'surface'), 'surface'),
      }, t('surface'))]), h('button', {
        className: 'end', 'aria-pressed': String(onlySelected),
        onclick: () => { onlySelected = !onlySelected; if (onlySelected) editing = false; drawChrome(); drawPanel(); meshLive(); view3d?.fit(); },
      }, t('onlySelected')));
    } else mapBar.replaceChildren(modes, ...MAPS.map((m) => h('button', {
      'aria-pressed': String(preview.map === m), onclick: () => { preview.map = m; drawChrome(); preview.refresh(true); },
    }, m)));
    tabs.replaceChildren(...(['card', 'mesh', 'color', 'atlas'] as const).map((k) => h('button', {
      'aria-pressed': String(tab === k), onclick: () => { tab = k; drawChrome(); drawPanel(); },
    }, k === 'atlas' ? t('output') : t(k))));
  }

  /** Mesh tab while editing the strips of a hairstyle. */
  function drawStripPanel(style: StyleName): void {
    const p = store.project;
    const s = currentStrip();
    const update = (part: Partial<StripEdit>) => { const now = currentStrip(); if (now) saveStrip(p, style, { ...now, ...part }); };
    const copy = (mirror: boolean) => { strip = copyStrip(p, style, s!, mirror, assets!.skull); changed(); };
    const names = [...new Set(p.cards.map((c) => c.name))].map((n) => [CARD_CHOICE + n, n] as const);
    const full = p.edits[style].length >= MAX_EDITS;
    const mirror = h('input', { type: 'checkbox', checked: brush.mirror });
    mirror.addEventListener('change', () => { brush.mirror = mirror.checked; });
    const drawRows = () => [group(t('draw'),
      select<string>(t('stripCard'), names.some(([v]) => v === brush.card) ? brush.card : 'zone', [['zone', t('stripZone')], ...names], (card) => { brush.card = card; }, t('h_stripCard')),
      slider({ label: t('stripWidth'), value: brush.width, ...STRIP_WIDTH, unit: 'cm', onInput: (v) => { brush.width = v; }, onCommit: () => {} }),
      slider({ label: t('drawHeight'), hint: t('h_drawHeight'), value: brush.height, ...DRAW_HEIGHT, unit: 'cm', onInput: (v) => { brush.height = v; }, onCommit: () => {} }),
      h('label', { className: 'check', title: t('h_mirror') }, mirror, t('mirror')),
      h('p', { className: 'note' }, t('drawNote')))];
    const grid = currentSurface();
    const patch = (part: Partial<Surface>) => { const now = currentSurface(); if (now) saveSurface({ ...now, ...part }); };
    const surfaceRow = (k: SurfaceParam, label: TextKey, unit = '', hint?: TextKey) => slider({
      label: t(label), value: grid![k], ...SURFACE_PARAMS[k], unit, hint: hint && t(hint), onInput: (v) => { patch({ [k]: v }); meshLive(); }, onCommit: commit,
    });
    const surfaceRows = () => {
      const both = h('input', { type: 'checkbox', checked: grid!.mirror });
      both.addEventListener('change', () => { patch({ mirror: both.checked }); changed(); });
      return [group(t('surface'),
        select<string>(t('stripCard'), names.some(([v]) => v === grid!.card) ? grid!.card : 'zone', [['zone', t('stripZone')], ...names], (card) => { patch({ card }); changed(); }, t('h_stripCard')),
        surfaceRow('count', 'strips'), surfaceRow('width', 'stripWidth', 'cm'), surfaceRow('layers', 'layers'), surfaceRow('gap', 'layerGap', 'cm'), surfaceRow('height', 'drawHeight', 'cm', 'h_drawHeight'),
        surfaceRow('spacing', 'spacing', '%'), surfaceRow('lengthVar', 'lengthVar', '%'),
        h('label', { className: 'check', title: t('h_mirrorSurface') }, both, t('mirror')),
        slider({ label: t('influence'), hint: t('h_influence'), value: influence, min: 0, max: 100, step: 1, unit: '%', onInput: (v) => { influence = v; }, onCommit: () => {} }),
        h('div', { className: 'strip' },
          h('button', { title: t('h_shuffleSurface'), onclick: () => { patch({ seed: randomSeed() }); changed(); } }, t('shuffle')),
          h('button', { onclick: removeStrip }, t('remove'))),
        h('button', { className: 'wide', title: t('h_release'), onclick: () => {
          if (!releaseSurface(p, style, grid!.id, assets!.skull)) { status.textContent = t('tooManyStrips'); return; }
          deselect();
          changed();
        } }, t('release')),
        h('p', { className: 'note' }, t('surfaceNote')))];
    };
    const surfaceSteps = () => [group(t('surface'), h('p', { className: 'note' }, t(roots ? 'tipsNote' : 'rootsNote')))];
    const rows = s ? [
      select<string>(t('stripCard'), names.some(([v]) => v === s.card) ? s.card : 'zone', [['zone', t('stripZone')], ...names], (card) => { update({ card }); changed(); }, t('h_stripCard')),
      slider({ label: t('stripWidth'), value: s.width, ...STRIP_WIDTH, unit: 'cm', onInput: (width) => { update({ width }); meshLive(); }, onCommit: commit }),
      slider({ label: t('influence'), hint: t('h_influence'), value: influence, min: 0, max: 100, step: 1, unit: '%', onInput: (v) => { influence = v; }, onCommit: () => {} }),
      h('div', { className: 'strip' },
        h('button', { disabled: full, onclick: () => copy(false) }, t('duplicate')),
        h('button', { disabled: full, title: t('h_mirror'), onclick: () => copy(true) }, t('mirror')),
        h('button', { onclick: removeStrip }, t('remove'))),
      h('p', { className: 'note' }, t('stripNote')),
    ] : [h('p', { className: 'note' }, t('stripHint'))];
    const shape = (i: number, change: Parameters<typeof shapePoint>[2]) => {
      dragged ??= currentStrip();
      if (dragged) saveStrip(p, style, shapePoint(dragged, i, change, influence));
      meshLive();
    };
    const pointRow = (i: number, key: 'width' | 'roll', label: TextKey, range: typeof POINT_WIDTH, unit: string) => {
      const value = () => { const now = currentStrip(); return now ? (key === 'width' ? pointWidth : pointRoll)(now, i) : range.def; };
      const done = () => { dragged = null; };
      return slider({
        label: t(label), value: value(), ...range, unit, hint: t('h_pointShape'),
        onInput: (v) => shape(i, { [key]: v }), onCommit: () => { done(); commit(); },
        reset: resetButton(t(label), () => Math.abs(value() - range.def) < 0.05, () => { shape(i, { [key]: range.def }); done(); }),
      });
    };
    const pointGroup = s && point !== null ? [group(`${t('g_point')} ${point + 1}`,
      h('div', { className: 'strip' }, ...GIZMO_BUTTONS.map(([mode, label, key]) => h('button', {
        'aria-pressed': String(gizmo === mode), title: key ? `${t(label)} (${key})` : t(label), onclick: () => setGizmo(mode),
      }, t(label)))),
      pointRow(point, 'width', 'pointWidth', POINT_WIDTH, '%'),
      pointRow(point, 'roll', 'pointRoll', POINT_ROLL, '°'),
      h('p', { className: 'note' }, t('pointNote')))] : [];
    const count = h('p', { className: 'note' });
    const resetAll = h('button', { className: 'wide', title: t(style === 'custom' ? 'h_clearHair' : 'h_resetStyle'), onclick: () => { p.edits[style] = []; p.surfaces[style] = []; deselect(); changed(); } }, t(style === 'custom' ? 'clearHair' : 'resetStyle'));
    syncPanel = () => { count.textContent = `${t('strips')}: ${(assets ? baseStrips(assets.styles, style).length : 0) + p.edits[style].reduce((n, e) => n + (e.id >= FIRST_ADDED ? 1 : e.gone ? -1 : 0), 0)}${p.surfaces[style].length ? ` · ${t('surfaces')}: ${p.surfaces[style].length}` : ''}`; resetAll.disabled = !p.edits[style].length && !p.surfaces[style].length; };
    const original = s && strip! < FIRST_ADDED;
    panel.replaceChildren(...(drawing ? (tool === 'surface' ? surfaceSteps() : drawRows()) : grid ? surfaceRows() : [
      group(original ? [t('g_strip'), resetButton(t('g_strip'), () => !p.edits[style].some((e) => e.id === strip), () => { p.edits[style] = p.edits[style].filter((e) => e.id !== strip); })] : t('g_strip'), ...rows),
      ...pointGroup]),
      group(t(`s_${style}`), count, resetAll));
  }

  /** Dropped on Blender, this link installs the add-on. */
  const addonDrag = () => h('a', {
    className: 'dragaddon', href: addonLink(new URL('.', location.href).href), draggable: true, title: t('h_dragAddon'),
    onclick: (e: MouseEvent) => { e.preventDefault(); status.textContent = t('h_dragAddon'); },
  }, t('dragAddon'));
  const addonRows = () => [addonDrag(), h('p', { className: 'note' }, t('addonNote')), addonButton()];
  /** Takes the place of the button until Blender is connected. */
  const connectSteps = () => h('div', { className: 'connect' },
    h('h3', {}, t('notConnected')),
    h('ol', {}, h('li', {}, t('step_install'), ...addonRows()), h('li', {}, t('step_panel')), h('li', {}, t('step_open'))));
  const addonButton = () => h('button', { className: 'wide', onclick: () => download(addonZip(location.origin + location.pathname), 'haircards_bridge.zip', 'application/zip') }, t('getAddon'));

  function drawImportPanel(): void {
    const p = store.project;
    const own = p.imported;
    const hair = imported();
    if (!own || !hair) {
      panel.replaceChildren(group(t('s_imported'), h('p', { className: 'note' }, `${own?.name ?? ''}. ${t('importAgain')}`), h('button', { className: 'wide', onclick: () => file.click() }, t('importHair'))));
      return;
    }
    pieces = new Set([...pieces].filter((i) => i < hair.pieces.length));
    const chosen = new Map(own.pieces.map((x) => [x.id, x]));
    const list = [...pieces].map((id): ImportedPiece => ({ ...IMPORT_DEFAULTS, id, ...chosen.get(id) }));
    const first = list[0];
    const sizes = cardsByLayer(p.cards).map((l) => l.length);
    const names = [...new Set(p.cards.map((c) => c.name))];
    const cards = [...ZONE_CHOICES.map((c, i) => [c, i > 0 && i < 4 ? `${t(`z_${c}`)} (${sizes[i - 1]})` : t(`z_${c}`)] as const), ...names.map((n) => [CARD_CHOICE + n, n] as const)];
    const tick = (k: 'flip' | 'mirror', label: TextKey, hint: TextKey) => {
      const box = h('input', { type: 'checkbox', checked: list.every((x) => x[k]), indeterminate: list.some((x) => x[k]) && !list.every((x) => x[k]) });
      box.addEventListener('change', () => { setPieces({ [k]: box.checked }); changed(); });
      return h('label', { className: 'check', title: t(hint) }, box, t(label));
    };
    const part = (k: 'width' | 'shift', label: TextKey, hint: TextKey) => slider({
      label: t(label), hint: t(hint), value: first[k], ...IMPORT_PARAMS[k], unit: '%', onInput: (v) => { setPieces({ [k]: v }); meshLive(); }, onCommit: commit,
    });
    const shade = slider({
      label: t('rootShade'), hint: t('h_rootShade'), value: own.rootShade, ...ROOT_SHADE, unit: '%', onInput: (v) => { own.rootShade = v; meshLive(); }, onCommit: commit,
      reset: resetButton(t('rootShade'), () => own.rootShade === ROOT_SHADE.def, () => { own.rootShade = ROOT_SHADE.def; }),
    });
    const box = h('input', { type: 'checkbox', checked: p.hair.showHead });
    box.addEventListener('change', () => { p.hair.showHead = box.checked; changed(); });
    const alike = () => { pieces = new Set([...pieces].flatMap((i) => similar(hair, i))); drawPanel(); meshLive(); };
    panel.replaceChildren(
      group(first ? `${t('piece')}: ${list.length}` : t('piece'), ...(first ? [
        select<string>(t('stripCard'), cards.some(([v]) => v === first.card) ? first.card : 'auto', cards, (card) => { setPieces({ card }); changed(); }, t('h_pieceCard')),
        tick('flip', 'flipPiece', 'h_flipPiece'), tick('mirror', 'mirrorPiece', 'h_mirrorPiece'),
        part('width', 'partWidth', 'h_partWidth'), part('shift', 'partShift', 'h_partShift'),
        h('div', { className: 'strip' },
          h('button', { title: t('h_similar'), onclick: alike }, t('similar')),
          h('button', { onclick: () => { setPieces(IMPORT_DEFAULTS); changed(); } }, t('reset'))),
      ] : [h('p', { className: 'note' }, t('pieceNote'))])),
      group(own.name || t('s_imported'),
        h('p', { className: 'note' }, `${t('piecesTotal')}: ${hair.pieces.length} · ${t('piecesChanged')}: ${own.pieces.length}`),
        h('button', { className: 'wide', title: t('h_shufflePieces'), onclick: () => { own.shuffle = randomSeed(); changed(); } }, t('shuffle')),
        h('button', { className: 'wide', disabled: !own.pieces.length, onclick: () => { own.pieces = []; changed(); } }, t('resetPieces')),
        shade,
        h('p', { className: 'note' }, t('importNote'))),
      group([t('head'), resetButton(t('head'), () => p.hair.showHead && HEAD_KEYS.every((k) => own.head[k] === HEAD_PARAMS[k].def), () => { p.hair.showHead = true; own.head = newImported('', '').head; })],
        h('label', { className: 'check', title: t('h_showHeadImported') }, box, t('showHead')),
        ...HEAD_KEYS.map((k) => slider({
          label: t(`head_${k}`), value: own.head[k], ...HEAD_PARAMS[k], unit: { size: '%', up: 'cm', forward: 'cm', turn: '°' }[k], onInput: (v) => { own.head[k] = v; meshLive(); }, onCommit: commit,
          reset: resetButton(t(`head_${k}`), () => own.head[k] === HEAD_PARAMS[k].def, () => { own.head[k] = HEAD_PARAMS[k].def; }),
        })),
        h('p', { className: 'note' }, t('headNote'))));
  }

  function drawPanel(): void {
    const p = store.project;
    const def = defaultProject();
    resets = [];
    syncPanel = () => {};
    const check = (k: keyof MeshSettings & ('trimUv' | 'roundNormals' | 'vertexColors' | 'inZip'), hint = '') => {
      const box = h('input', { type: 'checkbox', checked: p.mesh[k] });
      box.addEventListener('change', () => { p.mesh[k] = box.checked; commit(); meshLive(); });
      return h('label', { className: 'check', title: hint }, box, t(k));
    };
    if (tab === 'mesh' && p.hair.style === 'imported') drawImportPanel();
    else if (tab === 'mesh' && editing && onHead(p.hair.style)) drawStripPanel(p.hair.style);
    else if (tab === 'card' || tab === 'mesh') {
      const card = p.cards[preview.selected];
      const ids = [...preview.selection].sort((a, b) => a - b);
      const picked = ids.map((i) => p.cards[i]);
      const lead = ids.indexOf(preview.selected);
      const many = picked.length > 1;
      const defs = picked.map((c) => cardDefaults(c.name));
      const resetCards = (label: string, keys: CardParam[]) => resetButton(label,
        () => picked.every((c, i) => keys.every((k) => c[k] === defs[i][k])),
        () => picked.forEach((c, i) => { for (const k of keys) c[k] = defs[i][k]; }));
      let base: number[] | null = null;
      const hair = p.hair;
      const styled = tab === 'mesh' && onHead(hair.style);
      const hairParam = (k: HairParam, label: TextKey) => slider({
        label: t(label), value: hair[k], ...HAIR_PARAMS[k], unit: '%', onInput: (v) => { hair[k] = v; meshLive(); }, onCommit: commit, reset: resetKeys(t(label), hair, def.hair, k),
      });
      const headBox = h('input', { type: 'checkbox', checked: hair.showHead });
      headBox.addEventListener('change', () => { hair.showHead = headBox.checked; commit(); meshLive(); });
      const param = (k: CardParam) => CHOICES[k] ? select(t(k), String(card[k]), CHOICES[k].map((text, i) => [String(i), t(text)] as const), (v) => {
        for (const c of picked) c[k] = Number(v);
        changed();
      }, HINTS[k] && t(HINTS[k])) : slider({
        label: t(k), hint: HINTS[k] && t(HINTS[k]), value: card[k], ...CARD_PARAMS[k],
        unit: UNITS[k] ?? (UNITLESS.has(k) ? '' : '%'),
        onInput: (v) => { base ??= picked.map((c) => c[k]); editCards(picked, base, lead, k, v, editMode); if (isMeshKey(k)) meshLive(); else live(); },
        onCommit: () => { base = null; commit(); },
        reset: resetCards(t(k), [k]),
      });
      const name = h('input', { type: 'text', value: card.name, maxLength: 40 });
      name.addEventListener('change', () => {
        const old = card.name;
        card.name = name.value.trim() || old;
        name.value = card.name;
        // zones and strips point to cards by name
        if (!p.cards.some((c) => c.name === old)) for (const z of ZONES) if (hair[z] === CARD_CHOICE + old) hair[z] = CARD_CHOICE + card.name;
        if (!p.cards.some((c) => c.name === old)) for (const e of [...Object.values(p.edits), ...Object.values(p.surfaces), p.imported?.pieces ?? []].flat()) if (e.card === CARD_CHOICE + old) e.card = CARD_CHOICE + card.name;
        commit();
        preview.refresh();
      });
      const strips = !onHead(hair.style) || !assets ? [] : [...baseStrips(assets.styles, hair.style), ...p.edits[hair.style].filter((e) => e.id >= FIRST_ADDED), ...p.surfaces[hair.style].flatMap((x) => surfaceStrips(x, assets!.skull))];
      const used = ZONES.filter((z) => strips.some((s) => zoneOf(s) === z));
      const zones = () => {
        const sizes = cardsByLayer(p.cards).map((l) => l.length);
        const names = [...new Set(p.cards.map((c) => c.name))];
        const options = [
          ...ZONE_CHOICES.map((c, i) => [c, i > 0 && i < 4 ? `${t(`z_${c}`)} (${sizes[i - 1]})` : t(`z_${c}`)] as const),
          ...names.map((n) => [CARD_CHOICE + n, n] as const)];
        return group([t('g_zones'), resetKeys(t('g_zones'), hair, def.hair, ...ZONES, 'shuffle')],
          ...used.map((z) => select<string>(t(z), options.some(([v]) => v === hair[z]) ? hair[z] : 'auto', options, (v) => { hair[z] = v; changed(); }, t('h_zone'))),
          h('button', { className: 'wide', title: t('h_shuffle'), disabled: !used.some((z) => hair[z] === 'random'), onclick: () => { hair.shuffle = randomSeed(); changed(); } }, t('shuffle')));
      };
      panel.replaceChildren(
        many
          ? h('div', { className: 'multi' }, h('b', {}, `${picked.length} ${t('cardsSelected')}`),
            select<EditMode>(t('editMode'), editMode, [['offset', t('offset')], ['match', t('match')]], (v) => { editMode = v; }, t('h_editMode')))
          : h('label', { className: 'row' }, h('span', { className: 'label' }, t('name')), name),
        ...(styled ? [group([t('g_hair'), resetKeys(t('g_hair'), hair, def.hair, 'length', 'width', 'volume', 'showHead')], hairParam('length', 'hairLength'), hairParam('width', 'hairWidth'), hairParam('volume', 'hairVolume'),
          h('label', { className: 'check', title: t('h_showHead') }, headBox, t('showHead')), h('p', { className: 'note' }, t(used.length ? 'hairNote' : 'emptyNote'))), ...(used.length ? [zones()] : [])] : []),
        ...(tab === 'mesh' ? MESH_GROUPS : GROUPS)
          .map(([title, keys]) => [title, keys.filter((k) => !styled || !CURVE_KEYS.includes(k))] as const)
          .filter(([, keys]) => keys.length)
          .map(([title, keys]) => group([t(title), resetCards(t(title), keys)], ...keys.map(param))),
        tab === 'mesh'
          ? group(t('g_meshAll'), check('trimUv'), check('roundNormals', t('h_roundNormals')), check('vertexColors', t('h_vertexColors')))
          : group([t('g_layout'), resetCards(t('g_layout'), ['width', 'seed'])], param('width'), param('seed'),
          h('button', { className: 'wide', onclick: () => { for (const c of picked) c.seed = randomSeed(); changed(); } }, `${t('randomSeed')} ${t('seed').toLowerCase()}`)),
      );
    } else if (tab === 'color') {
      const c = p.color;
      panel.replaceChildren(
        h('div', { className: 'swatches' }, ...(['root', 'tip', 'accent'] as const).map((k) =>
          swatch(t(k), c[k], (v) => { c[k] = v; live(); }, commit)), resetKeys(t('color'), c, def.color, 'root', 'tip', 'accent')),
        ...(Object.keys(COLOR_PARAMS) as ColorParam[]).map((k) => slider({
          label: t(k), value: c[k], ...COLOR_PARAMS[k], unit: '%', onInput: (v) => { c[k] = v; live(); }, onCommit: commit, reset: resetKeys(t(k), c, def.color, k),
        })),
      );
    } else {
      const prefix = h('input', { type: 'text', value: p.prefix, maxLength: 60 });
      prefix.addEventListener('change', () => { p.prefix = prefix.value = sanitizePrefix(prefix.value); commit(); });
      panel.replaceChildren(
        exportGroup(check),
        group(t('atlas'),
          select(t('size'), String(p.size), SIZES.filter((s) => s <= renderer.maxSize).map((s) => [String(s), `${s} px`] as const), (v) => { p.size = Number(v); commit(); }),
          select(t('aspect'), String(p.aspect), [['1', t('square')], ['2', t('wide')]], (v) => { p.aspect = v === '2' ? 2 : 1; commit(); live(); preview.fit(); }),
          slider({ label: t('padding'), hint: t('h_padding'), value: p.padding, ...PADDING, unit: 'px', onInput: (v) => { p.padding = v; live(); }, onCommit: commit, reset: resetKeys(t('padding'), p, def, 'padding') }),
          select(t('normalFormat'), p.normalFormat, [['directx', 'DirectX'], ['opengl', 'OpenGL']], (v) => { p.normalFormat = v; commit(); preview.refresh(true); }, t('h_normalFormat')),
          h('label', { className: 'row' }, h('span', { className: 'label' }, t('prefix')), prefix)),
        group(t('packedTitle'), ...(['R', 'G', 'B', 'A'] as const).map((ch, i) =>
          select<PackSource>(ch, p.packed[i], PACK_SOURCES.map((s) => [s, s] as const), (v) => { p.packed[i] = v; commit(); preview.refresh(true); }))),
      );
    }
    syncResets();
  }

  /** Button that exports, in the Export tab. */
  let goButton = h('button', {});
  const progress: Progress = (i, total, file) => { status.textContent = `${t('exporting')} ${file} (${i + 1}/${total})`; };

  /** One slow job at a time, with its errors in the status. */
  async function work(job: () => Promise<string>): Promise<void> {
    if (busy) return;
    busy = goButton.disabled = true;
    status.textContent = `${t('zipping')}…`;
    try {
      await new Promise((r) => setTimeout(r, 30)); // let the status paint before the heavy work
      status.textContent = await job();
    } catch (e) {
      status.textContent = `${t('exportFailed')}: ${(e as Error).message}`;
    } finally {
      busy = goButton.disabled = false;
      preview.refresh();
    }
  }

  const run = (job: () => Promise<{ data: Uint8Array<ArrayBuffer>; name: string }>) => work(async () => {
    const { data, name } = await job();
    download(data, name, name.endsWith('.zip') ? 'application/zip' : 'model/gltf-binary');
    return `${t('exported')} ${name} (${(data.length / 1048576).toFixed(1)} MB)`;
  });
  /** A mesh sent by Blender only needs its new UVs. Any other hair goes there as a new object. */
  const onlyUvs = () => store.project.hair.style === 'imported' && cameFromBlender(imported()?.key);
  const only = () => (exportPicked ? new Set(preview.selection) : undefined);
  const exportAssets = async (needed: boolean) => (needed && onHead(store.project.hair.style) ? loadHairAssets() : null);
  const EXPORTS: Record<Target, () => Promise<void>> = {
    blender: () => work(async () => {
      if (!link) throw new Error(t('noLink'));
      const design = await forBlender(renderer, store.project, await exportAssets(true), imported(), onlyUvs(), only(), progress);
      await sendToBlender(link, { alpha: store.project.mesh.alpha, cutoff: ALPHA_CUTOFF }, design);
      return t('sentBlender');
    }),
    glb: () => run(async () => exportGlb(renderer, store.project, await exportAssets(true), imported(), only(), progress)),
    zip: async () => {
      const p = store.project;
      if (!p.exportMaps.length && !p.mesh.inZip) { status.textContent = t('noMaps'); return; }
      await run(async () => ({ name: `${p.prefix}_${p.size}.zip`, data: await exportZip(renderer, p, await exportAssets(p.mesh.inZip), imported(), progress) }));
    },
  };

  /** Where the hair goes, what goes with it and the button that sends it. */
  function exportGroup(check: (k: 'inZip') => HTMLElement): HTMLElement {
    const p = store.project;
    const to: Target = target;
    const maps = MAPS.map((m) => {
      const extra = (EXTRA_MAPS as readonly MapName[]).includes(m);
      const list = to === 'zip' ? p.exportMaps : p.extraMaps[to];
      const box = h('input', { type: 'checkbox', checked: list.includes(m) || (to !== 'zip' && !extra), disabled: to !== 'zip' && !extra });
      box.addEventListener('change', () => {
        const now = MAPS.filter((x) => (x === m ? box.checked : list.includes(x)));
        if (to === 'zip') p.exportMaps = now;
        else p.extraMaps[to] = now;
        commit();
        drawPanel();
      });
      return h('label', {}, box, m);
    });
    const picked = h('input', { type: 'checkbox', checked: exportPicked });
    picked.addEventListener('change', () => { exportPicked = picked.checked; });
    goButton = h('button', { className: 'primary wide', disabled: busy, onclick: () => void EXPORTS[to]() }, t(`go_${to}`));
    const uvs = to === 'blender' && onlyUvs();
    const alpha = select(t('alphaMode'), p.mesh.alpha, [['mask', t('mask')], ['blend', t('blend')]], (v) => { p.mesh.alpha = v; commit(); meshLive(); }, t('h_alphaMode'));
    return group(t('exportTo'),
      select(t('target'), to, [['blender', t('to_blender')], ['glb', t('to_glb')], ['zip', t('to_zip')]], (v) => { target = v; drawPanel(); }),
      ...(to === 'zip' ? [] : [
        alpha,
        ...(to === 'glb' ? [select(t('textures'), p.mesh.embedTextures ? 'in' : 'out', [['in', t('embedded')], ['out', t('separate')]], (v) => { p.mesh.embedTextures = v === 'in'; commit(); })] : []),
        ...(uvs ? [] : [h('label', { className: 'check', title: t('h_onlyPicked') }, picked, t('onlyPicked'))])]),
      h('h3', {}, t('maps')),
      h('div', { className: 'checks' }, ...maps),
      ...(to === 'zip' ? [check('inZip')] : []),
      ...(to === 'zip' ? [] : [h('p', { className: 'note' }, uvs ? t('blenderNote') : `${t('willSend')}: ${t(`s_${exportStyle(p)}`)}${to === 'glb' && p.extraMaps.glb.length ? `. ${t('glbInZip')}` : ''}`)]),
      ...(to === 'blender' && !link ? [connectSteps()] : [goButton]),
      ...(to === 'blender' && link ? [h('details', { className: 'addon' }, h('summary', {}, t('addonTitle')), ...addonRows())] : []));
  }

  const backColor = h('input', { type: 'color', value: '#c8a58c', 'aria-label': t('custom') });
  const setBack = (v: string) => { preview.back = v; preview.refresh(); view3d?.setBackground(v); };
  const light = h('input', { type: 'range', min: '-180', max: '180', value: '-40', 'aria-label': t('light') });
  light.addEventListener('input', () => view3d?.setLight(Number(light.value)));
  lightBox.append(t('light'), light);
  backColor.addEventListener('input', () => setBack(backColor.value));

  app.append(
    h('header', {},
      h('h1', {}, 'HairCards'),
      h('div', { className: 'bar' },
        h('button', { onclick: () => { if (confirm(t('confirmNew'))) { store.replace(defaultProject()); selectOnly(0); changed(); preview.fit(); } } }, t('newProject')),
        h('button', { onclick: () => file.click() }, t('open')),
        h('button', { onclick: () => download(JSON.stringify(store.project, null, 2), `${store.project.prefix}_project.json`, 'application/json') }, t('save')),
        undoBtn, redoBtn),
      status, exportBtn, file),
    h('aside', { className: 'left' }, h('div', { className: 'cardhead' }, h('h2', {}, t('cards')), cardCount, selectAll), cardList, cardTools,
      ...(SUPPORT_URL ? [h('a', { className: 'support', href: SUPPORT_URL, target: '_blank', rel: 'noopener noreferrer' }, t('support'))] : [])),
    h('main', {}, mapBar, stage,
      h('footer', {},
        h('button', { onclick: () => (in3d ? view3d?.fit() : preview.fit()) }, t('fit')),
        trisLabel, lightBox,
        h('span', { className: 'spacer' }),
        h('span', {}, t('background')),
        h('button', { onclick: () => setBack('checker') }, t('checker')),
        h('button', { onclick: () => setBack('#000000') }, t('black')),
        backColor)),
    h('aside', { className: 'right' }, tabs, panel),
  );

  window.addEventListener('keydown', (e) => {
    const letter = e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).matches('input, select') ? '' : e.key.toUpperCase();
    if ((letter === 'D' || letter === 'F') && in3d && onHead(store.project.hair.style)) {
      const next = letter === 'D' ? 'strip' : 'surface';
      setDrawing(!(editing && drawing && tool === next), next);
      return;
    }
    if (e.key === 'Escape' && in3d && store.project.hair.style === 'imported' && pieces.size) { pickPiece(null, false); return; }
    if (editing && !(e.target as HTMLElement).matches('input, select')) {
      if (e.key === 'Escape' && drawing) { if (roots) { roots = null; drawPanel(); meshLive(); } else setDrawing(false); return; }
      if (e.key === 'Escape') { if (strip === null && !currentSurface()) setEditing(false); else if (point !== null) pickPoint(null); else pickStrip(null); return; }
      const mode = !e.ctrlKey && !e.metaKey && !e.altKey && point !== null && strip !== null && GIZMO_BUTTONS.find(([, , key]) => key === e.key.toUpperCase());
      if (mode) { setGizmo(gizmo === mode[0] ? 'all' : mode[0]); return; }
      if (e.key === 'Delete') { removeStrip(); return; }
    }
    if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).matches('input[type=text], input[type=number]')) return;
    const k = e.key.toLowerCase();
    const hair = in3d && store.project.hair.style === 'imported' ? imported() : null;
    if (k === 'a') { e.preventDefault(); if (hair) { pieces = new Set(hair.pieces.keys()); drawPanel(); meshLive(); } else pickAll(); return; }
    if (k === 'z' && !e.shiftKey) store.undo();
    else if (k === 'y' || (k === 'z' && e.shiftKey)) store.redo();
    else return;
    e.preventDefault();
    changed();
  });

  drawChrome();
  drawPanel();
  live();
  shareLink(() => link, fresh, (found) => {
    link = found;
    target = 'blender';
    status.textContent = t('connected');
    if (tab === 'atlas') drawPanel();
  });
  if (link && fresh) {
    status.textContent = `${t('fromBlender')}…`;
    meshFromBlender(link).then(async (mesh) => {
      if (mesh) { await importHair(mesh); cameFromBlender(store.project.imported?.key, true); drawPanel(); return; }
      status.textContent = t('connected');
      tab = 'atlas';
      drawChrome();
      drawPanel();
    }).catch((e: Error) => { status.textContent = `${t('openFailed')}: ${e.message}`; });
  } else if (store.project.imported) {
    void keptMesh().then(async (mesh) => {
      if (!mesh) return;
      const hair = recognize(mesh);
      meshes.set(hair.key, hair);
      if (store.project.hair.style === 'imported') await needAssets();
      if (in3d) { drawPanel(); meshLive(); view3d?.fit(); }
    });
  }
  if (import.meta.env.DEV) Object.assign(window, { haircards: { store, renderer, preview, exportZip, changed, get view3d() { return view3d; } } });
}

const randomSeed = () => Math.floor(Math.random() * (CARD_PARAMS.seed.max + 1));
const group = (title: string | [string, HTMLElement], ...rows: HTMLElement[]) => h('details', { open: true }, h('summary', {}, ...[title].flat()), ...rows);

try {
  start();
} catch (e) {
  app.replaceChildren(h('p', { className: 'fatal' }, (e as Error).message));
}
