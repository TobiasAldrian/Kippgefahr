const DB_NAME = 'kippgefahr';
const TABLE = 'texte';
/** Manche iOS-Versionen antworten beim Öffnen der Datenbank nie. Dann geht es ohne sie weiter. */
const TIMEOUT_MS = 2000;

/** Dauerhafter Speicher für benannte Texte. */
export interface TextStore {
  /** Alle vorhandenen Fassungen, die verlässlichste zuerst. Leer, wenn nichts da ist. */
  read(key: string): Promise<string[]>;
  /** false, wenn nichts dauerhaft gespeichert werden konnte. */
  write(key: string, text: string): Promise<boolean>;
}

/**
 * Speichert doppelt, in IndexedDB und localStorage. Bei einer lokal geöffneten HTML-Datei liest
 * Chromium localStorage nach dem Laden manchmal leer, andere Browser sperren die Datenbank.
 */
export class BrowserStore implements TextStore {
  private readonly database = withTimeout(openDatabase()).catch(() => null);

  async read(key: string): Promise<string[]> {
    const found = [await this.readDatabase(key).catch(() => null), readLocal(key)];
    return found.filter((text) => typeof text === 'string');
  }

  async write(key: string, text: string): Promise<boolean> {
    const local = writeLocal(key, text);
    const database = await this.writeDatabase(key, text).catch(() => false);
    return local || database;
  }

  private async readDatabase(key: string): Promise<string | null> {
    const db = await this.database;
    return db && withTimeout(finished<string>(db.transaction(TABLE).objectStore(TABLE).get(key)));
  }

  private async writeDatabase(key: string, text: string): Promise<boolean> {
    const db = await this.database;
    if (!db) return false;
    await withTimeout(finished(db.transaction(TABLE, 'readwrite').objectStore(TABLE).put(text, key)));
    return true;
  }
}

async function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
  return finished(request);
}

function finished<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  return Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Zeit abgelaufen')), TIMEOUT_MS))]);
}

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}
