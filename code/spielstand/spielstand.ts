import type { TextStore } from './speicher';

/** Was über ein Level gespeichert wird. */
export interface LevelProgress {
  done: boolean;
  /** Bestzeit in Sekunden, null = noch keine gewertete Fahrt. */
  best: number | null;
  attempts: number;
}

/** So liegt der Spielstand im Browser und in der exportierten Datei. */
export interface SaveData {
  game: 'kippgefahr';
  format: 1;
  /** Fortschritt je Level, Schlüssel ist die id des Levels. */
  levels: Record<string, LevelProgress>;
}

const STORAGE_KEY = 'kippgefahr-spielstand';
const UNREADABLE_KEY = 'kippgefahr-spielstand-unlesbar';
const PROBE_KEY = 'kippgefahr-speichertest';
const NOTHING: Readonly<LevelProgress> = { done: false, best: null, attempts: 0 };

/** Fortschritt des Spielers. Jede Änderung wird sofort gespeichert. */
export class Progress {
  /** false, wenn der Browser nichts dauerhaft speichern lässt. */
  persistent = true;
  private levels = new Map<string, LevelProgress>();
  /** Lädt und speichert nacheinander, nie durcheinander. */
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly store: TextStore) {}

  /** Einmal beim Start aufrufen. */
  load(): Promise<void> {
    return this.enqueue(async () => {
      await this.mergeStored();
      this.persistent = await this.store.write(PROBE_KEY, 'ok');
    });
  }

  /** Fertig, sobald alle bisherigen Änderungen gespeichert sind. */
  saved(): Promise<void> {
    return this.queue;
  }

  of(levelId: string): Readonly<LevelProgress> {
    return this.levels.get(levelId) ?? NOTHING;
  }

  addAttempt(levelId: string): void {
    const old = this.of(levelId);
    this.set(levelId, { ...old, attempts: old.attempts + 1 });
  }

  /** Level geschafft. Meldet, ob es eine neue Bestzeit ist. Ungewertete Fahrten schalten nur frei. */
  addWin(levelId: string, seconds: number, counts: boolean): boolean {
    const old = this.of(levelId);
    const record = counts && (old.best === null || seconds < old.best);
    this.set(levelId, { ...old, done: true, best: record ? seconds : old.best });
    return record;
  }

  /** Das erste Level ist immer offen, jedes weitere, sobald das davor geschafft ist. */
  isOpen(order: readonly string[], index: number): boolean {
    return index === 0 || this.of(order[index]).done || this.of(order[index - 1]).done;
  }

  /** Das erste offene, noch nicht geschaffte Level. Ist alles geschafft: das letzte. */
  nextIndex(order: readonly string[]): number {
    const next = order.findIndex((id, i) => !this.of(id).done && this.isOpen(order, i));
    return next < 0 ? order.length - 1 : next;
  }

  exportText(): string {
    const data: SaveData = { game: 'kippgefahr', format: 1, levels: Object.fromEntries(this.levels) };
    return JSON.stringify(data, null, 2);
  }

  /**
   * Übernimmt einen exportierten Spielstand. Pro Level bleibt das Bessere aus beiden,
   * ein Import kann also nie Fortschritt löschen. Wirft einen Fehler, wenn die Datei nicht passt.
   */
  importText(text: string): void {
    this.merge(readLevels(text));
    this.save();
  }

  private merge(others: Map<string, LevelProgress>): void {
    for (const [id, other] of others) {
      const own = this.of(id);
      const times = [own.best, other.best].filter((t) => t !== null);
      this.levels.set(id, {
        done: own.done || other.done,
        best: times.length ? Math.min(...times) : null,
        attempts: Math.max(own.attempts, other.attempts),
      });
    }
  }

  private set(levelId: string, value: LevelProgress): void {
    this.levels.set(levelId, value);
    this.save();
  }

  /** Vor dem Schreiben wird immer gelesen, damit kein Stand aus einem anderen Tab verloren geht. */
  private save(): void {
    void this.enqueue(async () => {
      await this.mergeStored();
      this.persistent = await this.store.write(STORAGE_KEY, this.exportText());
    });
  }

  private async mergeStored(): Promise<void> {
    for (const text of await this.store.read(STORAGE_KEY)) {
      try {
        this.merge(readLevels(text));
      } catch {
        // Unlesbarer Spielstand: ohne ihn weiterspielen, aber eine Kopie behalten.
        await this.store.write(UNREADABLE_KEY, text);
      }
    }
  }

  private enqueue(work: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(work);
    return this.queue;
  }
}

function readLevels(text: string): Map<string, LevelProgress> {
  const data = JSON.parse(text) as Partial<SaveData> | null;
  if (data?.game !== 'kippgefahr' || data.format !== 1 || typeof data.levels !== 'object' || data.levels === null) {
    throw new Error('Das ist kein Spielstand von Kippgefahr.');
  }
  const levels = new Map<string, LevelProgress>();
  for (const [id, raw] of Object.entries(data.levels) as [string, Partial<LevelProgress> | null][]) {
    if (!raw) continue;
    levels.set(id, {
      done: raw.done === true,
      best: isPositive(raw.best) ? raw.best : null,
      attempts: isPositive(raw.attempts) ? Math.floor(raw.attempts) : 0,
    });
  }
  return levels;
}

function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}
