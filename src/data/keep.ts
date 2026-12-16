import { DB_NAME, getSetting, setSetting, type Db } from './db';

/** Settings key of the time of the last export the owner made. */
const LAST_EXPORT = 'lastExport';

export const getLastExport = (db: Db): Promise<number | undefined> => getSetting<number>(db, LAST_EXPORT);

export const markExported = (db: Db, now = Date.now()): Promise<void> => setSetting(db, LAST_EXPORT, now);

/** Asks the browser not to evict this device's data; true when the storage is (now) protected. */
export async function protectStorage(): Promise<boolean> {
  const storage = navigator.storage;
  if (!storage?.persisted) return false;
  if (await storage.persisted()) return true;
  return (await storage.persist?.()) ?? false;
}

export async function isStorageProtected(): Promise<boolean> {
  return (await navigator.storage?.persisted?.()) ?? false;
}

/** Removes the database, every cache, the stored flags and the service worker of this device. */
export async function eraseAll(db: Db): Promise<void> {
  db.close();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
  if ('caches' in globalThis) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  localStorage.clear();
  sessionStorage.clear();
  const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
  await Promise.all(regs.map((r) => r.unregister()));
}
