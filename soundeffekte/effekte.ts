import { pitchToHz, type Tone } from '../code/ton/klang';

/** Kurze Melodie: MIDI-Tonhöhen, eine nach der anderen. */
function melody(pitches: number[], step: number, volume: number, options: Partial<Tone> = {}): Tone[] {
  return pitches.map((pitch, i) => ({
    wave: 'puls',
    from: pitchToHz(pitch),
    at: i * step,
    length: step * 0.92,
    volume,
    ...options,
  }));
}

/** Alle Soundeffekte als Bauanleitung für den Klangchip in code/ton/klang.ts. Neue Effekte hier eintragen. */
export const EFFECTS = {
  klick: [{ wave: 'puls', from: 900, to: 1250, at: 0, length: 0.045, volume: 0.3, duty: 0.25, fade: 0.3 }],
  start: melody([67, 74], 0.06, 0.26, { duty: 0.25, fade: 0.4 }),
  landung: [
    { wave: 'dreieck', from: 130, to: 48, at: 0, length: 0.13, volume: 0.9, fade: 0.1 },
    { wave: 'rauschen', from: 2600, to: 700, at: 0, length: 0.09, volume: 0.3, fade: 0 },
  ],
  aufprall: [
    { wave: 'puls', from: 190, to: 70, at: 0, length: 0.1, volume: 0.45, duty: 0.25, fade: 0.1 },
    { wave: 'rauschen', from: 6500, to: 1500, at: 0, length: 0.14, volume: 0.5, fade: 0 },
  ],
  riss: [
    { wave: 'rauschen', from: 12000, at: 0, length: 0.03, volume: 0.4, fade: 0.2 },
    { wave: 'rauschen', from: 8000, at: 0.05, length: 0.05, volume: 0.35, fade: 0 },
    { wave: 'puls', from: 1500, to: 600, at: 0, length: 0.05, volume: 0.2, duty: 0.125, fade: 0 },
  ],
  einsturz: [
    { wave: 'rauschen', from: 3500, to: 350, at: 0, length: 0.4, volume: 0.45, fade: 0 },
    { wave: 'dreieck', from: 160, to: 40, at: 0, length: 0.35, volume: 0.5, fade: 0 },
  ],
  gong: [
    { wave: 'puls', from: 392, at: 0, length: 1.1, volume: 0.32, duty: 0.5, fade: 0 },
    { wave: 'puls', from: 587, at: 0, length: 0.8, volume: 0.22, duty: 0.25, fade: 0 },
    { wave: 'dreieck', from: 196, at: 0, length: 1.2, volume: 0.5, fade: 0 },
  ],
  tor: [
    { wave: 'rauschen', from: 900, to: 500, at: 0, length: 1.05, volume: 0.28, fade: 0.5 },
    { wave: 'puls', from: 62, to: 44, at: 0, length: 1.05, volume: 0.25, duty: 0.25 },
  ],
  aufzug: [
    { wave: 'puls', from: 523, at: 0, length: 0.09, volume: 0.25, duty: 0.25, fade: 0.5 },
    { wave: 'puls', from: 784, at: 0.1, length: 0.2, volume: 0.25, duty: 0.25, fade: 0 },
  ],
  wechsel: melody([60, 64, 67, 72, 76, 79, 84], 0.055, 0.32, { duty: 0.25 }),
  umgekippt: [
    ...melody([64, 63, 62], 0.13, 0.38, { fade: 0.6 }),
    { wave: 'puls', from: pitchToHz(61), to: pitchToHz(49), at: 0.39, length: 0.45, volume: 0.38, fade: 0.2, vibrato: 0.03 },
  ],
  abgestuerzt: [
    { wave: 'puls', from: 1500, to: 180, at: 0, length: 0.6, volume: 0.3, duty: 0.25, fade: 0.7 },
    { wave: 'rauschen', from: 2500, to: 400, at: 0.6, length: 0.3, volume: 0.5, fade: 0 },
    { wave: 'dreieck', from: 120, to: 40, at: 0.6, length: 0.25, volume: 0.7, fade: 0 },
  ],
  zerstoert: [
    { wave: 'rauschen', from: 9000, to: 500, at: 0, length: 0.75, volume: 0.45, fade: 0 },
    { wave: 'dreieck', from: 200, to: 35, at: 0, length: 0.5, volume: 0.65, fade: 0.1 },
    { wave: 'puls', from: 330, to: 50, at: 0.05, length: 0.45, volume: 0.2, duty: 0.125, fade: 0.1 },
  ],
  festgefahren: melody([57, 57, 51], 0.17, 0.38, { fade: 0.5 }),
  'ladung-verloren': [
    ...melody([76, 72, 69, 64], 0.08, 0.34, { duty: 0.25, fade: 0.5 }),
    { wave: 'rauschen', from: 3000, to: 900, at: 0.34, length: 0.2, volume: 0.45, fade: 0 },
  ],
  // Dreimal kurz, dann hoch: das Motiv, mit dem Lantern Peak anfängt.
  geschafft: [
    ...melody([79, 79, 79], 0.107, 0.34, { fade: 0.6 }),
    ...melody([76, 76, 76], 0.107, 0.22, { duty: 0.25, fade: 0.6 }),
    { wave: 'puls', from: pitchToHz(84), at: 0.321, length: 0.75, volume: 0.34, fade: 0, vibrato: 0.008 },
    { wave: 'puls', from: pitchToHz(79), at: 0.321, length: 0.75, volume: 0.22, duty: 0.25, fade: 0 },
    { wave: 'dreieck', from: pitchToHz(48), at: 0, length: 0.3, volume: 0.45 },
    { wave: 'dreieck', from: pitchToHz(60), at: 0.321, length: 0.6, volume: 0.45, fade: 0.2 },
  ],
} satisfies Record<string, Tone[]>;

export type EffectName = keyof typeof EFFECTS;
