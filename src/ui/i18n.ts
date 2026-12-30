/** All interface text lives here. To add a language, add a table with the same keys. */
const en = {
  undo: 'Undo', redo: 'Redo', newProject: 'New', open: 'Open', save: 'Save', export: 'Export ZIP',
  confirmNew: 'Discard the current design and start a new one?',
  cards: 'Cards', add: 'Add', duplicate: 'Duplicate', remove: 'Delete', strands: 'strands',
  moveLeft: 'Move left', moveRight: 'Move right',
  selectAll: 'Select all', cardCount: 'Number of cards', cardsSelected: 'cards selected',
  editMode: 'Edit as', offset: 'Keep differences', match: 'Same value',
  h_select: 'Ctrl+click adds or removes a card. Shift+click selects a range.',
  h_editMode: 'Keep differences moves every card by the same amount. Same value makes them equal.',
  fit: 'Fit', background: 'Background', checker: 'Checker', black: 'Black', custom: 'Color',
  card: 'Card', atlas: 'Atlas', color: 'Color', output: 'Export',
  name: 'Name', randomSeed: 'Random',
  g_strands: 'Strands', g_length: 'Length', g_clumping: 'Clumping', g_shape: 'Shape', g_layout: 'Layout and seed',
  width: 'Width in atlas', count: 'Count', thickness: 'Thickness', thicknessVar: 'Thickness variation',
  length: 'Length', lengthVar: 'Length variation', taper: 'Tip taper',
  clumps: 'Clumps', clumpRoot: 'Strength at root', clumpTip: 'Strength at tip',
  waveAmp: 'Wave', waveFreq: 'Wave / curl cycles', curl: 'Curl', frizz: 'Frizz', flyaways: 'Flyaways', seed: 'Seed',
  root: 'Root', tip: 'Tip', accent: 'Accent',
  gradientPos: 'Gradient position', gradientSoft: 'Gradient softness', hueVar: 'Hue variation', valueVar: 'Brightness variation',
  accentAmount: 'Accent strands', depthShade: 'Depth shading',
  size: 'Width', aspect: 'Shape', square: 'Square', wide: '2:1', padding: 'Padding',
  normalFormat: 'Normal and flow', prefix: 'File prefix', packedTitle: 'Packed channels', mapsTitle: 'Maps in the ZIP',
  h_thickness: 'Pixels at a 2048 atlas. Scales with the resolution.',
  h_padding: 'Gap between cards, in pixels at a 2048 atlas.',
  h_width: 'Relative to the other cards. The atlas is always filled.',
  h_curl: 'Needs at least some cycles.',
  h_normalFormat: 'Unreal uses DirectX. Blender uses OpenGL.',
  exporting: 'Exporting', exported: 'Exported', zipping: 'Preparing', noMaps: 'Choose at least one map to export.',
  openFailed: 'Could not open the file', exportFailed: 'Export failed',
  contextLost: 'The graphics context was lost. Reload the page; your design is saved.',
  saveFailed: 'Autosave is unavailable. Use Save to keep your design.',
};
export type TextKey = keyof typeof en;
const tables: Record<string, typeof en> = { en };
let current = en;
export const setLanguage = (code: string) => { current = tables[code] ?? en; };
export const t = (key: TextKey): string => current[key];
