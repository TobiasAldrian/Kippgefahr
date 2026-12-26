import type { Theme } from '../physik/typen';

/** Inhalt einer lied.json. */
export interface SongData {
  format: 1;
  title: string;
  bpm: number;
  introBars: number;
  loopBars: number;
  /** Umgebungen, in denen dieser Song läuft. */
  themes: Theme[];
}

/**
 * Jeder Song liegt als ein Stück im Speicher: Intro, Loop und noch einmal der Anfang des Loops.
 * Die Schleife beginnt LOOP_DELAY nach dem Loop-Anfang und ist exakt einen Loop lang. Fügt ein Browser beim
 * Dekodieren vorne Stille an, verschieben sich beide Schnittstellen gemeinsam, und der Übergang bleibt nahtlos.
 */
export const OVERLAP = 0.25;
const LOOP_DELAY = 0.12;

export interface SongTimes {
  intro: number;
  loop: number;
  loopStart: number;
  loopEnd: number;
}

export function songTimes({ bpm, introBars, loopBars }: SongData): SongTimes {
  const bar = 240 / bpm;
  const intro = introBars * bar;
  const loop = loopBars * bar;
  return { intro, loop, loopStart: intro + LOOP_DELAY, loopEnd: intro + LOOP_DELAY + loop };
}

/** Stelle im Stück, wenn es schon so viele Sekunden läuft. */
export function positionAfter({ loop, loopEnd }: SongTimes, seconds: number): number {
  return seconds < loopEnd ? seconds : loopEnd - loop + ((seconds - loopEnd) % loop);
}
