import { describe, expect, test } from 'vitest';
import { formatTimeWithUnit } from '../code/oberflaeche/zeit';
import type { TextStore } from '../code/spielstand/speicher';
import { Progress } from '../code/spielstand/spielstand';

const ORDER = ['a', 'b', 'c'];

type MemoryStore = TextStore & { content: Record<string, string> };

function memoryStore(content: Record<string, string> = {}): MemoryStore {
  return {
    content,
    read: async (key) => (key in content ? [content[key]] : []),
    write: async (key, text) => {
      content[key] = text;
      return true;
    },
  };
}

async function reopen(store: TextStore): Promise<Progress> {
  const progress = new Progress(store);
  await progress.load();
  return progress;
}

describe('Freischaltung', () => {
  test('nur das erste Level ist am Anfang offen', () => {
    const progress = new Progress(memoryStore());
    expect(ORDER.map((_, i) => progress.isOpen(ORDER, i))).toEqual([true, false, false]);
    expect(progress.nextIndex(ORDER)).toBe(0);
  });

  test('ein Sieg öffnet genau das nächste Level', () => {
    const progress = new Progress(memoryStore());
    progress.addWin('a', 20, true);
    expect(ORDER.map((_, i) => progress.isOpen(ORDER, i))).toEqual([true, true, false]);
    expect(progress.nextIndex(ORDER)).toBe(1);
  });

  test('geschaffte Level bleiben offen, wenn davor ein neues dazukommt', () => {
    const progress = new Progress(memoryStore());
    progress.addWin('a', 20, true);
    const order = ['neu', ...ORDER];
    expect(order.map((_, i) => progress.isOpen(order, i))).toEqual([true, true, true, false]);
  });
});

describe('Bestzeit und Versuche', () => {
  test('nur schnellere Fahrten sind eine neue Bestzeit', () => {
    const progress = new Progress(memoryStore());
    expect(progress.addWin('a', 20, true)).toBe(true);
    expect(progress.addWin('a', 21, true)).toBe(false);
    expect(progress.addWin('a', 19, true)).toBe(true);
    expect(progress.of('a').best).toBe(19);
  });

  test('ungewertete Fahrten schalten frei, ändern aber keine Bestzeit', () => {
    const progress = new Progress(memoryStore());
    expect(progress.addWin('a', 5, false)).toBe(false);
    expect(progress.of('a')).toEqual({ done: true, best: null, attempts: 0 });
    expect(progress.isOpen(ORDER, 1)).toBe(true);
  });

  test('bleiben nach dem Neuladen erhalten', async () => {
    const store = memoryStore();
    const progress = new Progress(store);
    progress.addAttempt('a');
    progress.addAttempt('a');
    progress.addWin('a', 20, true);
    await progress.saved();
    expect((await reopen(store)).of('a')).toEqual({ done: true, best: 20, attempts: 2 });
  });
});

describe('Export und Import', () => {
  test('ein Export lässt sich auf einem leeren Gerät importieren', async () => {
    const one = new Progress(memoryStore());
    one.addAttempt('a');
    one.addWin('a', 20, true);
    const store = memoryStore();
    const two = new Progress(store);
    two.importText(one.exportText());
    await two.saved();
    expect((await reopen(store)).of('a')).toEqual({ done: true, best: 20, attempts: 1 });
  });

  test('pro Level bleibt das Bessere aus beiden Ständen', () => {
    const one = new Progress(memoryStore());
    one.addWin('a', 20, true);
    one.addAttempt('b');
    const two = new Progress(memoryStore());
    two.addAttempt('a');
    two.addWin('a', 25, true);
    two.addWin('b', 30, true);
    two.importText(one.exportText());
    expect(two.of('a')).toEqual({ done: true, best: 20, attempts: 1 });
    expect(two.of('b')).toEqual({ done: true, best: 30, attempts: 1 });
  });

  test.each(['', 'kein json', 'null', '{}', '{"format":1,"level":"a"}', '{"game":"kippgefahr","format":1,"levels":null}'])(
    'lehnt fremde Dateien ab und behält den Stand: %s',
    (text) => {
      const progress = new Progress(memoryStore());
      progress.addWin('a', 20, true);
      expect(() => progress.importText(text)).toThrow();
      expect(progress.of('a').best).toBe(20);
    },
  );

  test('unsinnige Werte werden verworfen', () => {
    const progress = new Progress(memoryStore());
    progress.importText('{"game":"kippgefahr","format":1,"levels":{"a":{"done":"ja","best":-3,"attempts":"x"},"b":null}}');
    expect(progress.of('a')).toEqual({ done: false, best: null, attempts: 0 });
  });
});

describe('Speicher', () => {
  test('ohne Speicher läuft das Spiel weiter und meldet es', async () => {
    const progress = await reopen({ read: async () => [], write: async () => false });
    expect(progress.persistent).toBe(false);
    progress.addWin('a', 20, true);
    await progress.saved();
    expect(progress.persistent).toBe(false);
    expect(progress.of('a').done).toBe(true);
  });

  test('liest der Browser beim Start leer, wird nichts überschrieben', async () => {
    const store = memoryStore();
    const before = await reopen(store);
    before.addWin('a', 20, true);
    await before.saved();

    let empty = true;
    const flaky: TextStore = { ...store, read: async (key) => (empty ? [] : store.read(key)) };
    const progress = await reopen(flaky);
    expect(progress.of('a').done).toBe(false);
    expect((await reopen(store)).of('a').best).toBe(20);

    empty = false;
    progress.addAttempt('b');
    await progress.saved();
    expect((await reopen(store)).of('a').best).toBe(20);
  });

  test('ein zweiter offener Tab löscht keinen Fortschritt', async () => {
    const store = memoryStore();
    const [one, two] = [await reopen(store), await reopen(store)];
    one.addWin('a', 20, true);
    await one.saved();
    two.addAttempt('b');
    await two.saved();
    const after = await reopen(store);
    expect(after.of('a').best).toBe(20);
    expect(after.of('b').attempts).toBe(1);
  });

  test('ein unlesbarer Spielstand wird aufgehoben', async () => {
    const store = memoryStore({ 'kippgefahr-spielstand': 'kaputt' });
    expect((await reopen(store)).of('a').done).toBe(false);
    expect(store.content['kippgefahr-spielstand-unlesbar']).toBe('kaputt');
  });
});

test('Zeiten ab einer Minute mit Minuten', () => {
  expect(formatTimeWithUnit(23.456)).toBe('23,46 s');
  expect(formatTimeWithUnit(59.999)).toBe('1:00,00 min');
  expect(formatTimeWithUnit(65.32)).toBe('1:05,32 min');
});
