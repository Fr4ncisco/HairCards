import './ui/style.css';
import {
  CARD_PARAMS, COLOR_PARAMS, MAPS, MAX_CARDS, PACK_SOURCES, PADDING, SIZES, createCard, defaultProject, parseProject, sanitizePrefix,
  type CardParam, type ColorParam, type PackSource,
} from './core/project';
import { editCards, resizeCards, type EditMode } from './core/edit';
import { exportZip } from './export/export';
import { HairRenderer } from './render/renderer';
import { download, h, select, slider, swatch } from './ui/dom';
import { t, type TextKey } from './ui/i18n';
import { Preview } from './ui/preview';
import { Store } from './ui/store';

const app = document.getElementById('app')!;

const GROUPS: [TextKey, CardParam[]][] = [
  ['g_strands', ['count', 'thickness', 'thicknessVar']],
  ['g_length', ['length', 'lengthVar', 'taper']],
  ['g_clumping', ['clumps', 'clumpRoot', 'clumpTip']],
  ['g_shape', ['waveAmp', 'waveFreq', 'curl', 'frizz', 'flyaways']],
];
const UNITLESS = new Set<string>(['count', 'clumps', 'waveFreq', 'seed', 'width']);
const HINTS: Partial<Record<string, TextKey>> = { thickness: 'h_thickness', width: 'h_width', curl: 'h_curl' };

function start(): void {
  const store = new Store();
  const canvas = h('canvas', {});
  const renderer = new HairRenderer(canvas);
  const preview = new Preview(canvas, renderer, () => store.project, (i, toggle) => pick(i, toggle ? 'toggle' : 'one'));
  let tab: 'card' | 'color' | 'atlas' = 'card';
  let busy = false;
  let editMode: EditMode = 'offset';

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
  const panel = h('div', { className: 'panel' });
  const tabs = h('div', { className: 'tabs' });
  const undoBtn = h('button', { onclick: () => { store.undo(); changed(); } }, t('undo'));
  const redoBtn = h('button', { onclick: () => { store.redo(); changed(); } }, t('redo'));
  const exportBtn = h('button', { className: 'primary', onclick: () => void runExport() }, t('export'));
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });

  canvas.addEventListener('webglcontextlost', () => { status.textContent = t('contextLost'); });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    try {
      store.replace(parseProject(JSON.parse(await f.text())));
      selectOnly(0);
      status.textContent = f.name;
      changed();
      preview.fit();
    } catch (e) {
      status.textContent = `${t('openFailed')}: ${(e as Error).message}`;
    }
  });

  const live = () => preview.invalidate();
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
    commit();
    drawPanel();
    live();
  };
  const selectOnly = (...ids: number[]) => { preview.selection = new Set(ids); preview.selected = ids[0]; };
  const showSelection = () => { tab = 'card'; drawChrome(); drawPanel(); preview.refresh(); };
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
      onclick: (e: MouseEvent) => pick(i, e.shiftKey ? 'range' : e.ctrlKey || e.metaKey ? 'toggle' : 'one'),
    }, h('b', {}, c.name), h('span', {}, `${c.count} ${t('strands')}`))));

    /** Inserts after the last selected card and selects the new ones. */
    const insert = (...added: typeof cards) => {
      const at = picked[picked.length - 1] + 1;
      cards.splice(at, 0, ...added);
      selectOnly(...added.map((_, i) => at + i));
      tab = 'card';
      changed();
    };
    const move = (d: number) => { cards.splice(sel + d, 0, ...cards.splice(sel, 1)); selectOnly(sel + d); changed(); };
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
    );

    mapBar.replaceChildren(...MAPS.map((m) => h('button', {
      'aria-pressed': String(preview.map === m), onclick: () => { preview.map = m; drawChrome(); preview.refresh(true); },
    }, m)));
    tabs.replaceChildren(...(['card', 'color', 'atlas'] as const).map((k) => h('button', {
      'aria-pressed': String(tab === k), onclick: () => { tab = k; drawChrome(); drawPanel(); },
    }, k === 'atlas' ? t('output') : t(k))));
  }

  function drawPanel(): void {
    const p = store.project;
    if (tab === 'card') {
      const card = p.cards[preview.selected];
      const ids = [...preview.selection].sort((a, b) => a - b);
      const picked = ids.map((i) => p.cards[i]);
      const lead = ids.indexOf(preview.selected);
      const many = picked.length > 1;
      let base: number[] | null = null;
      const param = (k: CardParam) => slider({
        label: t(k), hint: HINTS[k] && t(HINTS[k]), value: card[k], ...CARD_PARAMS[k],
        unit: k === 'thickness' ? 'px' : UNITLESS.has(k) ? '' : '%',
        onInput: (v) => { base ??= picked.map((c) => c[k]); editCards(picked, base, lead, k, v, editMode); live(); },
        onCommit: () => { base = null; commit(); },
      });
      const name = h('input', { type: 'text', value: card.name, maxLength: 40 });
      name.addEventListener('change', () => { card.name = name.value.trim() || card.name; name.value = card.name; commit(); preview.refresh(); });
      panel.replaceChildren(
        many
          ? h('div', { className: 'multi' }, h('b', {}, `${picked.length} ${t('cardsSelected')}`),
            select<EditMode>(t('editMode'), editMode, [['offset', t('offset')], ['match', t('match')]], (v) => { editMode = v; }, t('h_editMode')))
          : h('label', { className: 'row' }, h('span', { className: 'label' }, t('name')), name),
        ...GROUPS.map(([title, keys]) => group(t(title), ...keys.map(param))),
        group(t('g_layout'), param('width'), param('seed'),
          h('button', { className: 'wide', onclick: () => { for (const c of picked) c.seed = randomSeed(); changed(); } }, `${t('randomSeed')} ${t('seed').toLowerCase()}`)),
      );
    } else if (tab === 'color') {
      const c = p.color;
      panel.replaceChildren(
        h('div', { className: 'swatches' }, ...(['root', 'tip', 'accent'] as const).map((k) =>
          swatch(t(k), c[k], (v) => { c[k] = v; live(); }, commit))),
        ...(Object.keys(COLOR_PARAMS) as ColorParam[]).map((k) => slider({
          label: t(k), value: c[k], ...COLOR_PARAMS[k], unit: '%', onInput: (v) => { c[k] = v; live(); }, onCommit: commit,
        })),
      );
    } else {
      const prefix = h('input', { type: 'text', value: p.prefix, maxLength: 60 });
      prefix.addEventListener('change', () => { p.prefix = prefix.value = sanitizePrefix(prefix.value); commit(); });
      panel.replaceChildren(
        group(t('atlas'),
          select(t('size'), String(p.size), SIZES.filter((s) => s <= renderer.maxSize).map((s) => [String(s), `${s} px`] as const), (v) => { p.size = Number(v); commit(); }),
          select(t('aspect'), String(p.aspect), [['1', t('square')], ['2', t('wide')]], (v) => { p.aspect = v === '2' ? 2 : 1; commit(); live(); preview.fit(); }),
          slider({ label: t('padding'), hint: t('h_padding'), value: p.padding, ...PADDING, unit: 'px', onInput: (v) => { p.padding = v; live(); }, onCommit: commit }),
          select(t('normalFormat'), p.normalFormat, [['directx', 'DirectX'], ['opengl', 'OpenGL']], (v) => { p.normalFormat = v; commit(); preview.refresh(true); }, t('h_normalFormat')),
          h('label', { className: 'row' }, h('span', { className: 'label' }, t('prefix')), prefix)),
        group(t('packedTitle'), ...(['R', 'G', 'B', 'A'] as const).map((ch, i) =>
          select<PackSource>(ch, p.packed[i], PACK_SOURCES.map((s) => [s, s] as const), (v) => { p.packed[i] = v; commit(); preview.refresh(true); }))),
        group(t('mapsTitle'), h('div', { className: 'checks' }, ...MAPS.map((m) => {
          const box = h('input', { type: 'checkbox', checked: p.exportMaps.includes(m) });
          box.addEventListener('change', () => { p.exportMaps = MAPS.filter((x) => (x === m ? box.checked : p.exportMaps.includes(x))); commit(); });
          return h('label', {}, box, m);
        }))),
      );
    }
  }

  async function runExport(): Promise<void> {
    if (busy) return;
    const p = store.project;
    if (!p.exportMaps.length) { status.textContent = t('noMaps'); return; }
    busy = exportBtn.disabled = true;
    const total = p.exportMaps.length;
    const name = `${p.prefix}_${p.size}.zip`;
    status.textContent = `${t('zipping')}…`;
    try {
      await new Promise((r) => setTimeout(r, 30)); // let the status paint before the heavy work
      const zip = await exportZip(renderer, p, (i, m) => { status.textContent = `${t('exporting')} ${m} (${i + 1}/${total})`; });
      download(zip, name, 'application/zip');
      status.textContent = `${t('exported')} ${name} (${(zip.length / 1048576).toFixed(1)} MB)`;
    } catch (e) {
      status.textContent = `${t('exportFailed')}: ${(e as Error).message}`;
    } finally {
      busy = exportBtn.disabled = false;
      preview.refresh();
    }
  }

  const backColor = h('input', { type: 'color', value: '#c8a58c', 'aria-label': t('custom') });
  const setBack = (v: string) => { preview.back = v; preview.refresh(); };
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
    h('aside', { className: 'left' }, h('div', { className: 'cardhead' }, h('h2', {}, t('cards')), cardCount, selectAll), cardList, cardTools),
    h('main', {}, mapBar, preview.el,
      h('footer', {},
        h('button', { onclick: () => preview.fit() }, t('fit')),
        h('span', { className: 'spacer' }),
        h('span', {}, t('background')),
        h('button', { onclick: () => setBack('checker') }, t('checker')),
        h('button', { onclick: () => setBack('#000000') }, t('black')),
        backColor)),
    h('aside', { className: 'right' }, tabs, panel),
  );

  window.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).matches('input[type=text], input[type=number]')) return;
    const k = e.key.toLowerCase();
    if (k === 'a') { e.preventDefault(); pickAll(); return; }
    if (k === 'z' && !e.shiftKey) store.undo();
    else if (k === 'y' || (k === 'z' && e.shiftKey)) store.redo();
    else return;
    e.preventDefault();
    changed();
  });

  drawChrome();
  drawPanel();
  live();
  if (import.meta.env.DEV) Object.assign(window, { haircards: { store, renderer, preview, exportZip, changed } });
}

const randomSeed = () => Math.floor(Math.random() * (CARD_PARAMS.seed.max + 1));
const group = (title: string, ...rows: HTMLElement[]) => h('details', { open: true }, h('summary', {}, title), ...rows);

try {
  start();
} catch (e) {
  app.replaceChildren(h('p', { className: 'fatal' }, (e as Error).message));
}
