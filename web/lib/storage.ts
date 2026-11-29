import { createCareerStorage } from '@core/storage/careerStorage';

const databaseName = 'matchroom-web';
const storeName = 'saves';
const slot = 'career';

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? Error('Could not open game storage.'));
    request.onblocked = () => reject(Error('Close other Matchroom tabs and reload to open storage.'));
  });
}

export function createBrowserCareer() {
  let database: Promise<IDBDatabase> | undefined;
  let readSnapshot: string | null | undefined;
  const getDatabase = () => database ??= openDatabase().catch(error => {
    database = undefined;
    throw error;
  });

  return createCareerStorage({
    async read() {
      const db = await getDatabase();
      return new Promise<string | null>((resolve, reject) => {
        const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(slot);
        request.onsuccess = () => {
          if (request.result !== undefined && typeof request.result !== 'string') {
            reject(Error('The local save has an unexpected format.'));
            return;
          }
          readSnapshot = request.result ?? null;
          resolve(readSnapshot ?? null);
        };
        request.onerror = () => reject(request.error);
      });
    },
    async write(next) {
      const db = await getDatabase();
      return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.get(slot);
        let conflict = false;
        request.onsuccess = () => {
          if (readSnapshot !== undefined && (request.result ?? null) !== readSnapshot) {
            conflict = true;
            transaction.abort();
            return;
          }
          store.put(next, slot);
        };
        transaction.oncomplete = () => {
          readSnapshot = next;
          resolve();
        };
        transaction.onabort = () => reject(conflict
          ? Error('Another Matchroom tab updated this save. Reload to continue.')
          : transaction.error ?? Error('Could not write the local save.'));
      });
    },
  });
}

export type WebSettings = {
  theme: 'classic' | 'obsidian' | 'walnut' | 'ivory';
  pace: 'natural' | 'faster' | 'slower' | 'instant';
  legalMoves: boolean;
  autoRoll: boolean;
};

export const defaultWebSettings: WebSettings = {
  theme: 'classic',
  pace: 'natural',
  legalMoves: true,
  autoRoll: false,
};

const settingsKey = 'matchroom.web.preferences.v1';

export function readWebSettings(): WebSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) ?? 'null');
    if (!saved || typeof saved !== 'object') return defaultWebSettings;
    const { theme, pace, legalMoves, autoRoll } = saved;
    return {
      theme: ['classic', 'obsidian', 'walnut', 'ivory'].includes(theme)
        ? theme : defaultWebSettings.theme,
      pace: ['natural', 'faster', 'slower', 'instant'].includes(pace)
        ? pace : defaultWebSettings.pace,
      legalMoves: typeof legalMoves === 'boolean' ? legalMoves : defaultWebSettings.legalMoves,
      autoRoll: typeof autoRoll === 'boolean' ? autoRoll : defaultWebSettings.autoRoll,
    };
  } catch {
    return defaultWebSettings;
  }
}

export function saveWebSettings(next: WebSettings) {
  try { localStorage.setItem(settingsKey, JSON.stringify(next)); } catch {
    // Unavailable preferences must not prevent a local match.
  }
}
