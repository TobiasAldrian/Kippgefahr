import type { Input } from './fahrzeug';

/** Eingaben einer Fahrt: nur die Schritte, an denen sich etwas ändert. 0 = nichts, 1 = Gas, 2 = Rückwärts, 3 = beides. */
export interface Recording {
  format: 1;
  level: string;
  /** Fahrzeit in Sekunden, zur Kontrolle. */
  time: number;
  inputs: [step: number, keys: number][];
}

export function inputAt(recording: Recording, step: number): Input {
  let keys = 0;
  for (const [s, k] of recording.inputs) {
    if (s > step) break;
    keys = k;
  }
  return { gas: (keys & 1) !== 0, back: (keys & 2) !== 0 };
}
