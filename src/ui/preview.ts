import type { MapName, Project } from '../core/project';
import { columns } from '../core/layout';
import type { Atlas, HairRenderer } from '../render/renderer';
import { h } from './dom';

const DRAFT = 1024;
const FINE = 2048;

/** Draws the atlas in the centre panel: draft resolution while editing, finer once idle. */
export class Preview {
  readonly el: HTMLElement;
  map: MapName = 'BaseColor';
  back: 'checker' | string = 'checker';
  /** Card shown in the panel. Always part of `selection`. */
  selected = 0;
  selection = new Set([0]);
  /** When set, finished atlases go there instead of to this canvas (3D view). */
  onAtlas: ((a: Atlas) => void) | null = null;
  /** Time of the last draft redraw, for profiling. */
  lastMs = 0;
  private markers = h('div', { className: 'markers' });
  private atlases = new Map<string, Atlas>();
  private shown: Atlas | null = null;
  private view = { x: 0, y: 0, scale: 1 };
  private fitted = true;
  private dirty = false;
  private frame = 0;
  private idle = 0;

  constructor(private canvas: HTMLCanvasElement, private renderer: HairRenderer, private getProject: () => Project, private onPick: (i: number, toggle: boolean) => void) {
    this.el = h('div', { className: 'viewport' }, canvas, this.markers);
    new ResizeObserver(() => this.resize()).observe(this.el);
    this.pointer();
  }

  /** Strands or colours changed. */
  invalidate(): void { this.dirty = true; this.schedule(); }

  /** Only the map, the zoom or the selection changed. */
  refresh(recompose = false): void {
    if (recompose && this.shown && !this.onAtlas) this.compose(this.shown);
    this.schedule();
  }

  fit(): void {
    const p = this.getProject();
    const { width: cw, height: ch } = this.canvas;
    const scale = Math.min(cw * 0.94, ch * 0.94 * p.aspect);
    this.view = { scale, x: (cw - scale) / 2, y: (ch - scale / p.aspect) / 2 };
    this.fitted = true;
    this.schedule();
  }

  private schedule(): void {
    if (!this.frame) this.frame = requestAnimationFrame(() => this.tick());
  }

  private tick(): void {
    this.frame = 0;
    if (this.dirty) {
      this.dirty = false;
      const t0 = performance.now();
      this.draw(DRAFT);
      this.lastMs = performance.now() - t0;
      clearTimeout(this.idle);
      const fine = Math.min(FINE, this.renderer.maxSize);
      this.idle = window.setTimeout(() => { this.draw(fine); this.schedule(); }, 300);
    }
    if (this.onAtlas) return;
    if (this.shown) this.renderer.view(this.shown, { ...this.view, back: this.back }, this.map === 'BaseColor');
    this.placeMarkers();
  }

  private draw(w: number): void {
    const p = this.getProject();
    const key = `${w}x${w / p.aspect}`;
    let a = this.atlases.get(key);
    if (!a) {
      // Changing the atlas shape drops the previous targets.
      for (const [k, old] of this.atlases) {
        if (old.w / old.h !== p.aspect) { this.renderer.disposeAtlas(old); this.atlases.delete(k); }
      }
      a = this.renderer.createAtlas(w, w / p.aspect);
      this.atlases.set(key, a);
    }
    this.renderer.setProject(p);
    this.renderer.render(a);
    this.shown = a;
    if (this.onAtlas) this.onAtlas(a);
    else this.compose(a);
  }

  private compose(a: Atlas): void {
    const p = this.getProject();
    this.renderer.compose(a, this.map, p.packed, p.normalFormat === 'directx');
  }

  private resize(): void {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.max(1, Math.round(this.el.clientWidth * dpr));
    this.canvas.height = Math.max(1, Math.round(this.el.clientHeight * dpr));
    if (this.fitted) this.fit(); else this.schedule();
  }

  private placeMarkers(): void {
    const p = this.getProject();
    const cols = columns(p);
    const dpr = window.devicePixelRatio || 1;
    const { x, y, scale } = this.view;
    this.markers.replaceChildren(...[...this.selection].filter((i) => cols[i]).map((i) => {
      const el = h('div', { className: 'marker' });
      Object.assign(el.style, {
        left: `${(x + cols[i].x0 * scale) / dpr}px`, width: `${((cols[i].x1 - cols[i].x0) * scale) / dpr}px`,
        top: `${y / dpr}px`, height: `${scale / p.aspect / dpr}px`,
      });
      if (i === this.selected) el.dataset.name = p.cards[i].name;
      return el;
    }));
  }

  private pointer(): void {
    const pos = (e: MouseEvent) => {
      const r = this.canvas.getBoundingClientRect();
      const k = this.canvas.width / r.width;
      return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
    };
    let last: { x: number; y: number } | null = null;
    let moved = 0;
    this.canvas.addEventListener('pointerdown', (e) => { last = pos(e); moved = 0; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!last) return;
      const p = pos(e);
      moved += Math.abs(p.x - last.x) + Math.abs(p.y - last.y);
      if (moved > 4) {
        this.view.x += p.x - last.x;
        this.view.y += p.y - last.y;
        this.fitted = false;
        this.schedule();
      }
      last = p;
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (last && moved <= 4) {
        const u = (last.x - this.view.x) / this.view.scale;
        const i = columns(this.getProject()).findIndex((c) => u >= c.x0 && u < c.x1);
        if (i >= 0) this.onPick(i, e.ctrlKey || e.metaKey || e.shiftKey);
      }
      last = null;
    });
    this.canvas.addEventListener('pointercancel', () => { last = null; });
    this.canvas.addEventListener('dblclick', () => this.fit());
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = pos(e);
      const next = Math.min(this.canvas.width * 40, Math.max(120, this.view.scale * Math.exp(-e.deltaY * 0.0015)));
      const k = next / this.view.scale;
      this.view = { scale: next, x: p.x - (p.x - this.view.x) * k, y: p.y - (p.y - this.view.y) * k };
      this.fitted = false;
      this.schedule();
    }, { passive: false });
  }
}
