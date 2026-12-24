import type { Theme } from '../physik/typen';
import { addTone, pitchToHz, type Tone } from './klang';
import { readMidi, type Note } from './midi';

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

/** Die vier Spuren im NES-Stil. Die MIDI-Dateien enden auf genau diese Namen. */
export const TRACKS = ['p1-lead', 'p2-harmony', 'tri-bass', 'noise-drums'] as const;
export type Track = (typeof TRACKS)[number];

/**
 * Jeder Song liegt als ein Stück im Speicher: Intro, Loop und noch einmal der Anfang des Loops.
 * Die Schleife beginnt LOOP_DELAY nach dem Loop-Anfang und ist exakt einen Loop lang. Fügt ein Browser beim
 * Dekodieren vorne Stille an, verschieben sich beide Schnittstellen gemeinsam, und der Übergang bleibt nahtlos.
 */
export const OVERLAP = 0.25;
const LOOP_DELAY = 0.12;
/** Hebt die Platzhalter auf die Lautstärke der fertigen Aufnahmen. */
const PLACEHOLDER_GAIN = 1.7;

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

/** Klingt wie die Spuren in FL Studio gedacht sind, nur schlichter. */
function toTones(track: Track, note: Note, secondsPerBeat: number): Tone[] {
  const at = note.start * secondsPerBeat;
  const length = note.length * secondsPerBeat;
  const from = pitchToHz(note.pitch);
  switch (track) {
    case 'p1-lead':
      return [{ wave: 'puls', from, at, length, volume: 0.21 * note.velocity, duty: 0.5, fade: 0.65, vibrato: 0.006 }];
    case 'p2-harmony':
      return [{ wave: 'puls', from, at, length, volume: 0.2 * note.velocity, duty: 0.25, fade: 0.6 }];
    case 'tri-bass':
      return [{ wave: 'dreieck', from, at, length, volume: 0.4 * note.velocity }];
    case 'noise-drums':
      // Drei Klänge wie in Lantern Peak: C3 Bassdrum, E4 Snare, C6 Hi-Hat.
      if (note.pitch < 56) {
        return [
          { wave: 'dreieck', from: 170, to: 45, at, length: 0.11, volume: 0.6 * note.velocity, fade: 0.1 },
          { wave: 'rauschen', from: 1800, at, length: 0.02, volume: 0.2 * note.velocity, fade: 0 },
        ];
      }
      if (note.pitch < 74) {
        return [
          { wave: 'rauschen', from: 9000, at, length: Math.min(length, 0.13), volume: 0.24 * note.velocity, fade: 0 },
          { wave: 'dreieck', from: 240, to: 150, at, length: 0.05, volume: 0.3 * note.velocity, fade: 0 },
        ];
      }
      return [{ wave: 'rauschen', from: 20000, at, length: 0.035, volume: 0.22 * note.velocity, fade: 0 }];
  }
}

/** Spielt die MIDI-Spuren als Platzhalter, solange es keine fertige Aufnahme gibt. "pause" hält die Grafik flüssig. */
export async function renderSong(
  song: SongData,
  midi: Record<Track, Uint8Array>,
  sampleRate: number,
  pause: () => Promise<void> = async () => {},
): Promise<Float32Array<ArrayBuffer>> {
  const { intro, loop } = songTimes(song);
  const out = new Float32Array(Math.ceil((intro + loop + OVERLAP) * sampleRate));
  for (const track of TRACKS) {
    let rendered = 0;
    for (const note of readMidi(midi[track])) {
      for (const quiet of toTones(track, note, 60 / song.bpm)) {
        const tone = { ...quiet, volume: quiet.volume * PLACEHOLDER_GAIN };
        addTone(out, sampleRate, tone);
        // Der Anfang des Loops kommt am Ende noch einmal.
        if (tone.at >= intro - 0.001 && tone.at < intro + OVERLAP) addTone(out, sampleRate, { ...tone, at: tone.at + loop });
        rendered += tone.length;
      }
      if (rendered > 4) {
        rendered = 0;
        await pause();
      }
    }
  }
  return out;
}
