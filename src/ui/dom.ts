type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && k !== 'list') (el as unknown as Props)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...children);
  return el;
}

interface SliderOptions {
  label: string; hint?: string; value: number; min: number; max: number; step: number; unit?: string;
  onInput: (v: number) => void; onCommit: () => void; reset?: HTMLElement;
}

export function slider(o: SliderOptions): HTMLElement {
  const clamp = (v: number) => Math.min(o.max, Math.max(o.min, v));
  const common = { min: String(o.min), max: String(o.max), step: String(o.step) };
  const range = h('input', { type: 'range', ...common, value: String(o.value), 'aria-label': o.label });
  const number = h('input', { type: 'number', ...common, value: String(o.value), 'aria-label': `${o.label} value` });
  const paint = () => range.style.setProperty('--fill', `${((Number(range.value) - o.min) / (o.max - o.min)) * 100}%`);
  range.addEventListener('input', () => { number.value = range.value; paint(); o.onInput(Number(range.value)); });
  range.addEventListener('change', o.onCommit);
  number.addEventListener('input', () => {
    if (number.value === '' || Number.isNaN(number.valueAsNumber)) return;
    const v = clamp(number.valueAsNumber);
    range.value = String(v); paint(); o.onInput(v);
  });
  number.addEventListener('change', () => { number.value = range.value; o.onCommit(); });
  paint();
  return h('div', { className: 'row slider', title: o.hint ?? '' },
    h('span', { className: 'label' }, o.label), range, h('span', { className: 'num' }, number, h('i', {}, o.unit ?? '')), o.reset ?? '');
}

export function select<T extends string>(label: string, value: T, options: readonly (readonly [T, string])[], onChange: (v: T) => void, hint = ''): HTMLElement {
  const el = h('select', { 'aria-label': label }, ...options.map(([v, text]) => h('option', { value: v }, text)));
  el.value = value;
  el.addEventListener('change', () => onChange(el.value as T));
  return h('label', { className: 'row', title: hint }, h('span', { className: 'label' }, label), el);
}

export function swatch(label: string, value: string, onInput: (v: string) => void, onCommit: () => void): HTMLElement {
  const el = h('input', { type: 'color', value });
  el.addEventListener('input', () => onInput(el.value));
  el.addEventListener('change', onCommit);
  return h('label', { className: 'swatch' }, el, label);
}

export function download(data: BlobPart, name: string, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
