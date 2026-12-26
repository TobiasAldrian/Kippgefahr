import { addTone, pitchToHz, type Tone } from '../ton/klang';
import { OVERLAP, songTimes, type SongData } from '../ton/lied';
import type { Note } from './midi';

/** Die vier Spuren im NES-Stil. Die MIDI-Dateien enden auf genau diese Namen. */
export const TRACKS = ['p1-lead', 'p2-harmony', 'tri-bass', 'noise-drums'] as const;
export type Track = (typeof TRACKS)[number];

/** Hebt die Platzhalter auf die Lautstärke der fertigen Aufnahmen. */
const PLACEHOLDER_GAIN = 1.7;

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

/** Meldet Töne, die sich in einer Spur überlappen oder über das Ende des Songs ragen. */
export function checkNotes(song: SongData, track: Track, notes: Note[]): void {
  const beats = (song.introBars + song.loopBars) * 4;
  // Die letzte Snare eines Wirbels darf in den nächsten Takt klingen, so ist es in Lantern Peak.
  const spill = track === 'noise-drums' ? 0.25 : 0;
  notes.forEach((note, i) => {
    if (note.start + note.length > (notes[i + 1]?.start ?? beats) + spill) {
      throw new Error(`${song.title}, ${track}: Der Ton auf Schlag ${note.start} ist zu lang`);
    }
  });
}

/** Rechnet einen Song mit dem 8-Bit-Klangchip, solange es keine fertige Aufnahme gibt. */
export function renderSong(song: SongData, notes: Record<Track, Note[]>, sampleRate: number): Float32Array<ArrayBuffer> {
  const { intro, loop } = songTimes(song);
  const out = new Float32Array(Math.ceil((intro + loop + OVERLAP) * sampleRate));
  for (const track of TRACKS) {
    for (const note of notes[track]) {
      for (const quiet of toTones(track, note, 60 / song.bpm)) {
        const tone = { ...quiet, volume: quiet.volume * PLACEHOLDER_GAIN };
        addTone(out, sampleRate, tone);
        // Der Anfang des Loops kommt am Ende noch einmal.
        if (tone.at >= intro - 0.001 && tone.at < intro + OVERLAP) addTone(out, sampleRate, { ...tone, at: tone.at + loop });
      }
    }
  }
  return out;
}
