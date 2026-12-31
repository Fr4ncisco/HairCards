import type { ImportedMesh } from '../core/imported';

const open = () => new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open('haircards', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('meshes');
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});

async function run<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const r = job(db.transaction('meshes', mode).objectStore('meshes'));
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  } finally { db.close(); }
}

/** Keeps the last imported mesh in this browser. It is too large for the project. */
export const keepMesh = (mesh: ImportedMesh) => run('readwrite', (s) => s.put(mesh, 'last')).then(() => {}, () => {});
export const keptMesh = () => run<ImportedMesh | undefined>('readonly', (s) => s.get('last')).catch(() => undefined);
