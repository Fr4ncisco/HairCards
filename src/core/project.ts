export const PROJECT_VERSION = 1;
/** Pixel based settings (thickness, padding) are expressed at this atlas width. */
export const REFERENCE_WIDTH = 2048;
export const SIZES = [512, 1024, 2048, 4096] as const;
export const MAX_CARDS = 24;

export const MAPS = ['BaseColor', 'Alpha', 'Normal', 'Depth', 'AO', 'Root', 'ID', 'Flow', 'Packed'] as const;
export type MapName = (typeof MAPS)[number];

export const PACK_SOURCES = ['Black', 'White', 'Alpha', 'Depth', 'AO', 'Root', 'ID', 'FlowX', 'FlowY', 'NormalX', 'NormalY'] as const;
export type PackSource = (typeof PACK_SOURCES)[number];

export interface Range { min: number; max: number; step: number; def: number }

/** Percent values are stored as 0..100, exactly as shown in the UI. */
export const CARD_PARAMS = {
  width: { min: 2, max: 60, step: 0.5, def: 12.5 },
  count: { min: 5, max: 400, step: 1, def: 160 },
  thickness: { min: 0.5, max: 8, step: 0.1, def: 2.2 },
  thicknessVar: { min: 0, max: 100, step: 1, def: 40 },
  length: { min: 20, max: 100, step: 1, def: 97 },
  lengthVar: { min: 0, max: 100, step: 1, def: 25 },
  taper: { min: 0, max: 100, step: 1, def: 45 },
  /** How far down strands may start, so the root is not a straight line. */
  rootVar: { min: 0, max: 100, step: 1, def: 0 },
  clumps: { min: 1, max: 12, step: 1, def: 4 },
  clumpRoot: { min: 0, max: 100, step: 1, def: 10 },
  clumpTip: { min: 0, max: 100, step: 1, def: 65 },
  waveAmp: { min: 0, max: 100, step: 1, def: 10 },
  waveFreq: { min: 0, max: 12, step: 0.1, def: 1.2 },
  curl: { min: 0, max: 100, step: 1, def: 0 },
  frizz: { min: 0, max: 100, step: 1, def: 12 },
  flyaways: { min: 0, max: 100, step: 1, def: 5 },
  seed: { min: 0, max: 999999, step: 1, def: 1 },
  // Mesh. Lengths in centimetres, angles in degrees.
  meshLength: { min: 1, max: 100, step: 0.5, def: 25 },
  meshWidth: { min: 0, max: 30, step: 0.1, def: 0 },
  tipWidth: { min: 10, max: 150, step: 1, def: 100 },
  /** 0 rectangular, 1 pointed from tipStart on. */
  tipShape: { min: 0, max: 1, step: 1, def: 0 },
  tipStart: { min: 0, max: 90, step: 1, def: 50 },
  bend: { min: -180, max: 180, step: 1, def: 25 },
  bendPos: { min: 0, max: 100, step: 1, def: 50 },
  twist: { min: -360, max: 360, step: 1, def: 0 },
  cup: { min: 0, max: 180, step: 1, def: 30 },
  meshWave: { min: 0, max: 100, step: 1, def: 0 },
  meshWaveCycles: { min: 0, max: 8, step: 0.1, def: 2 },
  segLength: { min: 1, max: 32, step: 1, def: 8 },
  segWidth: { min: 1, max: 6, step: 1, def: 2 },
  planes: { min: 1, max: 3, step: 1, def: 1 },
  /** 0 keeps the card out of the automatic choices of a hairstyle. */
  auto: { min: 0, max: 1, step: 1, def: 1 },
} as const satisfies Record<string, Range>;
/** Parameters that only shape the mesh; changing them leaves the textures untouched. */
export const MESH_KEYS = [
  'meshLength', 'meshWidth', 'tipWidth', 'tipShape', 'tipStart', 'bend', 'bendPos', 'twist', 'cup', 'meshWave', 'meshWaveCycles', 'segLength', 'segWidth', 'planes', 'auto',
] as const satisfies readonly (keyof typeof CARD_PARAMS)[];
export type CardParam = keyof typeof CARD_PARAMS;
export type Card = { name: string } & Record<CardParam, number>;

export const COLOR_PARAMS = {
  gradientPos: { min: 0, max: 100, step: 1, def: 45 },
  gradientSoft: { min: 1, max: 100, step: 1, def: 70 },
  hueVar: { min: 0, max: 100, step: 1, def: 12 },
  valueVar: { min: 0, max: 100, step: 1, def: 35 },
  accentAmount: { min: 0, max: 100, step: 1, def: 0 },
  depthShade: { min: 0, max: 100, step: 1, def: 45 },
} as const satisfies Record<string, Range>;
export type ColorParam = keyof typeof COLOR_PARAMS;
export type ColorSettings = { root: string; tip: string; accent: string } & Record<ColorParam, number>;

/** Maps the hair material does not need. */
export const EXTRA_MAPS = MAPS.filter((m) => m !== 'BaseColor' && m !== 'Normal');

export const PADDING: Range = { min: 0, max: 64, step: 1, def: 16 };

export interface MeshSettings {
  trimUv: boolean; roundNormals: boolean; vertexColors: boolean;
  alpha: 'mask' | 'blend'; embedTextures: boolean; inZip: boolean;
}
const MESH_DEFAULTS: MeshSettings = { trimUv: true, roundNormals: false, vertexColors: false, alpha: 'mask', embedTextures: true, inZip: false };

export const HAIR_PARAMS = {
  length: { min: 60, max: 130, step: 1, def: 100 },
  width: { min: 50, max: 150, step: 1, def: 100 },
  volume: { min: 0, max: 100, step: 1, def: 0 },
} as const satisfies Record<string, Range>;
export type HairParam = keyof typeof HAIR_PARAMS;
/** Hair on the head: `custom` starts empty, the others are the included hairstyles. */
export const HEAD_STYLES = ['custom', 'female', 'male'] as const;
export type StyleName = (typeof HEAD_STYLES)[number];
/** What the 3D view and the GLB show: the loose cards or hair on the head. */
export const STYLES = ['cards', ...HEAD_STYLES, 'imported'] as const;
export type Shown = (typeof STYLES)[number];
/** Whether a style is hair on the head, whose strips can be edited. */
export const onHead = (style: Shown): style is StyleName => style !== 'cards' && style !== 'imported';
/** Parts of the head whose cards can be chosen. */
export const ZONES = ['front', 'top', 'sides', 'back'] as const;
export type Zone = (typeof ZONES)[number];
/** Card choices for a zone. A single card is stored as `card:` plus its name. */
export const ZONE_CHOICES = ['auto', 'dense', 'medium', 'sparse', 'random'] as const;
export const CARD_CHOICE = 'card:';
export type HairSettings = { style: (typeof STYLES)[number]; showHead: boolean; shuffle: number } & Record<HairParam, number> & Record<Zone, string>;
const hairDefaults = (): HairSettings => ({
  style: 'custom', showHead: true, length: 100, width: 100, volume: 0, front: 'auto', top: 'auto', sides: 'auto', back: 'auto', shuffle: 1,
});
const zoneChoice = (v: unknown) => (typeof v === 'string' && v.startsWith(CARD_CHOICE) ? v.slice(0, 45) : oneOf<string>(v, ZONE_CHOICES, 'auto'));

/** A strip changed or added by hand, in centimetres. `card` is `zone` or a card choice. */
export interface StripEdit {
  id: number; gone?: true; layer: number; width: number; points: number[][]; normals: number[][]; card: string;
  /** Width of each point, percent of the strip. Missing when all are 100. */
  widths?: number[];
  /** Turn of each point around the strip, in degrees. Missing when all are 0. */
  rolls?: number[];
  /** Hairstyle length it was drawn with, so it ends where the user stopped. Missing when it is 100. */
  drawn?: number;
}
/** Grid between a line of roots and a line of tips, filled with strips. In centimetres. */
export const SURFACE_COLS = 5;
export const MAX_SURFACES = 40;
export const SURFACE_PARAMS = {
  /** Strips of each layer. */
  count: { min: 1, max: 60, step: 1, def: 8 },
  width: { min: 0.5, max: 10, step: 0.1, def: 4 },
  layers: { min: 1, max: 3, step: 1, def: 2 },
  gap: { min: 0, max: 2, step: 0.05, def: 0.35 },
  height: { min: 0, max: 4, step: 0.1, def: 0.3 },
  spacing: { min: 0, max: 100, step: 1, def: 30 },
  lengthVar: { min: 0, max: 100, step: 1, def: 15 },
  seed: { min: 0, max: 999999, step: 1, def: 1 },
} as const satisfies Record<string, Range>;
export type SurfaceParam = keyof typeof SURFACE_PARAMS;
/** `points` go column by column, each from root to tip. `mirror` repeats it on the other side. */
export type Surface = { id: number; points: number[][]; card: string; mirror: boolean; drawn?: number } & Record<SurfaceParam, number>;

/** Choices for a piece of imported hair. `card` is `auto`, a density, `random` or a card choice. */
export interface ImportedPiece {
  id: number; card: string;
  /** Root and tip exchanged. */
  flip: boolean;
  /** Left and right exchanged. */
  mirror: boolean;
  /** Part of the width of the card it shows, and where that part is. In percent. */
  width: number; shift: number;
}
export const IMPORT_DEFAULTS: Omit<ImportedPiece, 'id'> = { card: 'auto', flip: false, mirror: false, width: 100, shift: 50 };
export const IMPORT_PARAMS = {
  width: { min: 10, max: 100, step: 1, def: 100 },
  shift: { min: 0, max: 100, step: 1, def: 50 },
} as const satisfies Record<string, Range>;
/** Choices made over a mesh. The mesh itself stays out of the project; `key` tells which one it was. */
export interface Imported {
  key: string; name: string; shuffle: number; pieces: ImportedPiece[];
  /** How much of the dark root shows on pieces that start low on the head, percent. */
  rootShade: number;
  /** Changes over the size and place found for the head. */
  head: Record<HeadParam, number>;
}
export const ROOT_SHADE: Range = { min: 0, max: 100, step: 1, def: 0 };
export const HEAD_PARAMS = {
  /** Percent. */
  size: { min: 50, max: 200, step: 1, def: 100 },
  /** Centimetres. */
  up: { min: -15, max: 15, step: 0.1, def: 0 },
  forward: { min: -15, max: 15, step: 0.1, def: 0 },
  /** Degrees. */
  turn: { min: -180, max: 180, step: 1, def: 0 },
} as const satisfies Record<string, Range>;
export type HeadParam = keyof typeof HEAD_PARAMS;
const parseHeadPlace = (raw?: Partial<Record<HeadParam, number>> | null) =>
  Object.fromEntries((Object.keys(HEAD_PARAMS) as HeadParam[]).map((k) => [k, clamp(raw?.[k], HEAD_PARAMS[k])])) as Record<HeadParam, number>;
export const newImported = (key: string, name: string): Imported => ({ key, name: name.slice(0, 80), shuffle: 1, pieces: [], rootShade: ROOT_SHADE.def, head: parseHeadPlace() });

/** What the GLB contains: the loose cards while the head has no hair yet. */
export const exportStyle = ({ hair, edits, surfaces }: Pick<Project, 'hair' | 'edits' | 'surfaces'>): Shown => (hair.style === 'custom' && !edits.custom.length && !surfaces.custom.length ? 'cards' : hair.style);
export type StripEdits = Record<StyleName, StripEdit[]>;
export const STRIP_POINTS = 6;
/** Most strips changed or added in a hairstyle. */
export const MAX_EDITS = 1000;
/** Distance to the skin of a drawn strip, in centimetres. */
export const DRAW_HEIGHT: Range = { min: 0.1, max: 4, step: 0.1, def: 0.3 };
export const STRIP_WIDTH: Omit<Range, 'def'> = { min: 0.5, max: 10, step: 0.1 };
export const POINT_WIDTH: Range = { min: 25, max: 300, step: 1, def: 100 };
export const POINT_ROLL: Range = { min: -180, max: 180, step: 1, def: 0 };

export interface Project {
  version: number;
  prefix: string;
  size: number;
  aspect: 1 | 2;
  padding: number;
  normalFormat: 'directx' | 'opengl';
  color: ColorSettings;
  cards: Card[];
  packed: [PackSource, PackSource, PackSource, PackSource];
  exportMaps: MapName[];
  /** Maps that go with the color and the normal to Blender and with the GLB. */
  extraMaps: Record<'blender' | 'glb', MapName[]>;
  mesh: MeshSettings;
  hair: HairSettings;
  edits: StripEdits;
  surfaces: Record<StyleName, Surface[]>;
  imported: Imported | null;
}

export function createCard(name: string, overrides: Partial<Card> = {}): Card {
  const card = { name } as Card;
  for (const k of Object.keys(CARD_PARAMS) as CardParam[]) card[k] = CARD_PARAMS[k].def;
  return { ...card, ...overrides, name };
}

export function defaultProject(): Project {
  const color = { root: '#2a1a12', tip: '#8a5a36', accent: '#c9c4bd' } as ColorSettings;
  for (const k of Object.keys(COLOR_PARAMS) as ColorParam[]) color[k] = COLOR_PARAMS[k].def;
  return {
    version: PROJECT_VERSION,
    prefix: 'T_Hair',
    size: 2048,
    aspect: 1,
    padding: PADDING.def,
    normalFormat: 'directx',
    color,
    cards: [
      createCard('Dense A', { width: 16, count: 360, thickness: 3.4, clumps: 5, clumpTip: 45, seed: 11 }),
      createCard('Dense B', { width: 16, count: 340, thickness: 3.2, clumps: 6, clumpTip: 55, waveAmp: 14, seed: 22 }),
      createCard('Dense C', { width: 14, count: 300, thickness: 3, clumps: 4, clumpTip: 70, lengthVar: 35, seed: 33 }),
      createCard('Medium A', { tipShape: 1, width: 13, count: 150, thickness: 2.6, clumps: 4, clumpTip: 75, lengthVar: 35, seed: 44 }),
      createCard('Medium B', { tipShape: 1, width: 13, count: 130, thickness: 2.6, clumps: 5, clumpTip: 80, waveAmp: 18, seed: 55 }),
      createCard('Sparse A', { tipShape: 1, width: 10, count: 45, clumps: 3, clumpTip: 70, lengthVar: 45, seed: 66 }),
      createCard('Sparse B', { tipShape: 1, width: 10, count: 32, clumps: 2, clumpTip: 60, waveAmp: 22, lengthVar: 50, seed: 77 }),
      createCard('Flyaways', { width: 8, count: 12, thickness: 1.8, clumps: 3, clumpTip: 15, frizz: 40, flyaways: 60, lengthVar: 60, seed: 88 }),
    ],
    packed: ['AO', 'Root', 'ID', 'Alpha'],
    exportMaps: [...MAPS],
    extraMaps: { blender: [], glb: [] },
    mesh: { ...MESH_DEFAULTS },
    hair: hairDefaults(),
    edits: { custom: [], female: [], male: [] },
    surfaces: { custom: [], female: [], male: [] },
    imported: null,
  };
}

/** Special cards the user can add. They only go where they are chosen, so adding one never changes a hairstyle. */
export const CARD_TYPES: readonly Card[] = [
  createCard('Soft Dense', { auto: 0, width: 16, count: 300, thickness: 3.2, rootVar: 70, clumps: 6, clumpTip: 60, lengthVar: 40, seed: 101 }),
  createCard('Light', { auto: 0, tipShape: 1, width: 12, count: 80, thickness: 2.4, rootVar: 50, clumps: 5, clumpTip: 65, lengthVar: 45, seed: 102 }),
  createCard('Bangs', { auto: 0, width: 14, count: 170, thickness: 2.6, rootVar: 25, clumps: 6, clumpRoot: 0, clumpTip: 96, lengthVar: 35, taper: 60, waveAmp: 4, frizz: 6, flyaways: 4, meshLength: 12, seed: 103 }),
  createCard('Loose', { auto: 0, width: 8, count: 8, thickness: 2, rootVar: 60, clumps: 4, clumpTip: 25, waveAmp: 24, waveFreq: 0.8, frizz: 8, flyaways: 40, lengthVar: 60, seed: 104 }),
  createCard('Crossed', { auto: 0, width: 10, count: 26, thickness: 2, rootVar: 80, clumps: 5, clumpTip: 10, waveAmp: 22, waveFreq: 0.7, frizz: 10, flyaways: 100, lengthVar: 60, seed: 105 }),
  createCard('Neck Hair', { auto: 0, tipShape: 1, tipStart: 40, width: 9, count: 60, thickness: 2.2, rootVar: 100, clumps: 7, clumpTip: 55, waveAmp: 30, waveFreq: 0.6, frizz: 25, flyaways: 35, lengthVar: 80, taper: 80, meshLength: 6, segLength: 5, seed: 106 }),
];

/** Values a card resets to: its own for the cards of a new project and the special ones (also their copies), general ones for the rest. */
export function cardDefaults(name: string): Card {
  const own = name.replace(/( copy)+$/, '');
  return { ...([...defaultProject().cards, ...CARD_TYPES].find((c) => c.name === own) ?? createCard(name)) };
}

const clamp = (v: unknown, r: Range): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return r.def;
  return Math.min(r.max, Math.max(r.min, v));
};
const hex = (v: unknown, def: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : def);
const oneOf = <T>(v: unknown, list: readonly T[], def: T): T => (list.includes(v as T) ? (v as T) : def);

export function sanitizePrefix(v: unknown): string {
  const s = typeof v === 'string' ? v.trim().replace(/[^\w-]+/g, '_').slice(0, 60) : '';
  return s || 'T_Hair';
}

/** Points in space with every value within the limit, or null. */
function parsePoints(v: unknown, count: number, limit: number): number[][] | null {
  const ok = Array.isArray(v) && v.length === count
    && v.every((p) => Array.isArray(p) && p.length === 3 && p.every((n) => typeof n === 'number' && Number.isFinite(n)));
  return ok ? (v as number[][]).map((p) => p.map((n) => Math.min(limit, Math.max(-limit, n)))) : null;
}
const parseCard = (v: unknown) => (typeof v === 'string' && v.startsWith(CARD_CHOICE) ? v.slice(0, 45) : 'zone');

function parseSurfaces(input: unknown): Surface[] {
  const seen = new Set<number>();
  return (Array.isArray(input) ? input.slice(0, MAX_SURFACES) : []).flatMap((raw: Partial<Surface> | null) => {
    const points = parsePoints(raw?.points, SURFACE_COLS * STRIP_POINTS, 100);
    const id = raw?.id;
    if (!raw || !points || typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 1e6 || seen.has(id)) return [];
    seen.add(id);
    const values = Object.fromEntries((Object.keys(SURFACE_PARAMS) as SurfaceParam[]).map((k) => [k, clamp(raw[k], SURFACE_PARAMS[k])])) as Record<SurfaceParam, number>;
    for (const k of ['count', 'layers', 'seed'] as const) values[k] = Math.round(values[k]);
    const drawn = clamp(raw.drawn, HAIR_PARAMS.length);
    return [{ id, points, card: parseCard(raw.card), mirror: raw.mirror === true, ...values, ...(drawn !== HAIR_PARAMS.length.def ? { drawn } : {}) }];
  });
}

function parseEdits(input: unknown): StripEdit[] {
  const seen = new Set<number>();
  return (Array.isArray(input) ? input.slice(0, MAX_EDITS) : []).flatMap((raw: Partial<StripEdit> | null) => {
    const [points, normals] = [parsePoints(raw?.points, STRIP_POINTS, 100), parsePoints(raw?.normals, STRIP_POINTS, 1)];
    const id = raw?.id;
    if (!raw || !points || !normals || typeof id !== 'number' || !Number.isInteger(id) || id < 0 || seen.has(id)) return [];
    seen.add(id);
    const each = (v: unknown, r: Range) => {
      const out = Array.isArray(v) && v.length === STRIP_POINTS ? v.map((n) => clamp(n, r)) : [];
      return out.some((n) => n !== r.def) ? out : null;
    };
    const drawn = clamp(raw.drawn, HAIR_PARAMS.length);
    const [widths, rolls] = [each(raw.widths, POINT_WIDTH), each(raw.rolls, POINT_ROLL)];
    return [{
      id, ...(raw.gone === true ? { gone: true as const } : {}), layer: Math.round(clamp(raw.layer, { min: 0, max: 2, step: 1, def: 0 })),
      width: clamp(raw.width, { ...STRIP_WIDTH, def: 4 }), points, normals,
      card: parseCard(raw.card),
      ...(widths ? { widths } : {}), ...(rolls ? { rolls } : {}),
      ...(drawn !== HAIR_PARAMS.length.def ? { drawn } : {}),
    }];
  });
}

function parseImported(raw: Partial<Imported> | null | undefined): Imported | null {
  if (!raw || typeof raw !== 'object' || typeof raw.key !== 'string') return null;
  const seen = new Set<number>();
  const pieces = (Array.isArray(raw.pieces) ? raw.pieces.slice(0, 20_000) : []).flatMap((p: Partial<ImportedPiece> | null) => {
    const id = p?.id;
    if (!p || typeof id !== 'number' || !Number.isInteger(id) || id < 0 || seen.has(id)) return [];
    seen.add(id);
    return [{ id, card: zoneChoice(p.card), flip: p.flip === true, mirror: p.mirror === true, width: clamp(p.width, IMPORT_PARAMS.width), shift: clamp(p.shift, IMPORT_PARAMS.shift) }];
  });
  return {
    ...newImported(raw.key.slice(0, 60), typeof raw.name === 'string' ? raw.name : ''), shuffle: Math.round(clamp(raw.shuffle, CARD_PARAMS.seed)), pieces,
    rootShade: clamp(raw.rootShade, ROOT_SHADE), head: parseHeadPlace(raw.head),
  };
}

/** Turns untrusted JSON into a valid project. Throws when it is not a project at all. */
export function parseProject(input: unknown): Project {
  const raw = input as Partial<Project> | null;
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cards) || raw.cards.length === 0) {
    throw new Error('Not a HairCards project');
  }
  if (typeof raw.version === 'number' && raw.version > PROJECT_VERSION) {
    throw new Error('Project was made with a newer version');
  }
  const def = defaultProject();
  const rawColor = (raw.color ?? {}) as Partial<ColorSettings>;
  const color = {
    root: hex(rawColor.root, def.color.root),
    tip: hex(rawColor.tip, def.color.tip),
    accent: hex(rawColor.accent, def.color.accent),
  } as ColorSettings;
  for (const k of Object.keys(COLOR_PARAMS) as ColorParam[]) color[k] = clamp(rawColor[k], COLOR_PARAMS[k]);
  const cards = raw.cards.slice(0, MAX_CARDS).map((c, i) => {
    const src = (c ?? {}) as Partial<Card>;
    const card = createCard(typeof src.name === 'string' && src.name.trim() ? src.name.slice(0, 40) : `Card ${i + 1}`);
    for (const k of Object.keys(CARD_PARAMS) as CardParam[]) card[k] = clamp(src[k], CARD_PARAMS[k]);
    for (const k of ['count', 'clumps', 'seed', 'segLength', 'segWidth', 'planes', 'tipShape', 'auto'] as const) card[k] = Math.round(card[k]);
    return card;
  });
  const rawMesh = (raw.mesh ?? {}) as Partial<MeshSettings>;
  const bool = (k: keyof MeshSettings) => (typeof rawMesh[k] === 'boolean' ? rawMesh[k] : MESH_DEFAULTS[k]) as boolean;
  const rawHair = (raw.hair ?? {}) as Partial<HairSettings>;
  const hair = hairDefaults();
  for (const k of Object.keys(HAIR_PARAMS) as HairParam[]) hair[k] = clamp(rawHair[k], HAIR_PARAMS[k]);
  hair.style = oneOf(rawHair.style, STYLES, hair.style);
  const imported = parseImported(raw.imported);
  if (hair.style === 'imported' && !imported) hair.style = 'custom';
  hair.showHead = rawHair.showHead !== false;
  for (const z of ZONES) hair[z] = zoneChoice(rawHair[z]);
  hair.shuffle = Math.round(clamp(rawHair.shuffle, CARD_PARAMS.seed));
  const extras = (v: unknown) => EXTRA_MAPS.filter((m) => Array.isArray(v) && v.includes(m));
  const rawPacked: unknown[] = Array.isArray(raw.packed) ? raw.packed : [];
  return {
    version: PROJECT_VERSION,
    prefix: sanitizePrefix(raw.prefix),
    size: oneOf<number>(raw.size, SIZES, def.size),
    aspect: oneOf<1 | 2>(raw.aspect, [1, 2], 1),
    padding: clamp(raw.padding, PADDING),
    normalFormat: oneOf(raw.normalFormat, ['directx', 'opengl'] as const, 'directx'),
    color,
    cards,
    packed: def.packed.map((d, i) => oneOf(rawPacked[i], PACK_SOURCES, d)) as Project['packed'],
    exportMaps: Array.isArray(raw.exportMaps) ? MAPS.filter((m) => raw.exportMaps!.includes(m)) : def.exportMaps,
    extraMaps: { blender: extras(raw.extraMaps?.blender), glb: extras(raw.extraMaps?.glb) },
    mesh: {
      trimUv: bool('trimUv'), roundNormals: bool('roundNormals'), vertexColors: bool('vertexColors'),
      alpha: oneOf(rawMesh.alpha, ['mask', 'blend'] as const, 'mask'), embedTextures: bool('embedTextures'), inZip: bool('inZip'),
    },
    hair,
    edits: { custom: parseEdits(raw.edits?.custom), female: parseEdits(raw.edits?.female), male: parseEdits(raw.edits?.male) },
    surfaces: { custom: parseSurfaces(raw.surfaces?.custom), female: parseSurfaces(raw.surfaces?.female), male: parseSurfaces(raw.surfaces?.male) },
    imported,
  };
}
