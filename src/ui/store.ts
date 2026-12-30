import { defaultProject, parseProject, type Project } from '../core/project';

const KEY = 'haircards.project';
const LIMIT = 100;

/** Current project plus undo history. History holds JSON snapshots. */
export class Store {
  project: Project;
  storageOk = true;
  private past: string[] = [];
  private future: string[] = [];
  private current: string;

  constructor() {
    this.project = defaultProject();
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) this.project = parseProject(JSON.parse(saved));
    } catch { /* unreadable autosave: start fresh */ }
    this.current = JSON.stringify(this.project);
  }

  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }

  commit(): void {
    const next = JSON.stringify(this.project);
    if (next === this.current) return;
    this.past.push(this.current);
    if (this.past.length > LIMIT) this.past.shift();
    this.future = [];
    this.current = next;
    this.persist();
  }

  replace(p: Project): void { this.project = p; this.commit(); }
  undo(): void { this.travel(this.past, this.future); }
  redo(): void { this.travel(this.future, this.past); }

  private travel(from: string[], to: string[]): void {
    this.commit();
    const s = from.pop();
    if (!s) return;
    to.push(this.current);
    this.current = s;
    this.project = JSON.parse(s) as Project;
    this.persist();
  }

  private persist(): void {
    try { localStorage.setItem(KEY, this.current); this.storageOk = true; } catch { this.storageOk = false; }
  }
}
