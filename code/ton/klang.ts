/** Kleiner 8-Bit-Klangchip: rechnet Töne direkt in einen Puffer. Läuft auch ohne Browser. */

export interface Tone {
  wave: 'puls' | 'dreieck' | 'rauschen';
  /** Tonhöhe in Hz am Anfang und, falls sie gleitet, am Ende. Bei Rauschen: wie hell es klingt. */
  from: number;
  to?: number;
  /** Beginn und Länge in Sekunden. */
  at: number;
  length: number;
  volume: number;
  /** Anteil der hohen Hälfte einer Pulswelle: 0,5 klingt hohl, 0,125 dünn. */
  duty?: number;
  /** Lautstärke am Ende des Tons, 1 = bleibt gleich laut. */
  fade?: number;
  /** Zittern der Tonhöhe, das nach kurzer Zeit einsetzt, als Anteil der Tonhöhe. */
  vibrato?: number;
}

const ATTACK_SECONDS = 0.002;
const RELEASE_SECONDS = 0.006;
const VIBRATO_HZ = 6;
const VIBRATO_DELAY = 0.22;

/** Addiert einen Ton in den Puffer. */
export function addTone(out: Float32Array, sampleRate: number, tone: Tone): void {
  const { wave, from, to = from, volume, duty = 0.5, fade = 1, vibrato = 0 } = tone;
  const first = Math.round(tone.at * sampleRate);
  const count = Math.min(Math.round(tone.length * sampleRate), out.length - first);
  const attack = Math.max(1, Math.round(ATTACK_SECONDS * sampleRate));
  const release = Math.max(1, Math.round(RELEASE_SECONDS * sampleRate));
  let phase = 0;
  let noise = 1;
  let held = 1;
  for (let i = 0; i < count; i++) {
    const progress = i / count;
    let step = (from + (to - from) * progress) / sampleRate;
    if (vibrato > 0 && i > VIBRATO_DELAY * sampleRate) {
      step *= 1 + vibrato * Math.sin((2 * Math.PI * VIBRATO_HZ * i) / sampleRate);
    }
    let value: number;
    if (wave === 'puls') {
      value = (phase < duty ? 1 : -1) + edge(phase, step) - edge((phase + 1 - duty) % 1, step);
      // Der Gleichanteil schmaler Pulse würde beim Ein- und Ausschalten knacken.
      value -= 2 * duty - 1;
    } else if (wave === 'dreieck') {
      value = Math.round((4 * Math.abs(phase - 0.5) - 1) * 7.5) / 7.5;
    } else {
      value = held;
    }
    phase += step;
    while (phase >= 1) {
      phase -= 1;
      if (wave === 'rauschen') {
        // Schieberegister wie im NES, aber mit festem Startwert: klingt jedes Mal gleich.
        noise = (noise >> 1) | (((noise ^ (noise >> 1)) & 1) << 14);
        held = noise & 1 ? 1 : -1;
      }
    }
    const envelope = Math.min(1, (i + 1) / attack, (count - i) / release) * (1 + (fade - 1) * progress);
    out[first + i] += value * envelope * volume;
  }
}

/** Glättet die Sprünge der Pulswelle (PolyBLEP), sonst klirren hohe Töne. */
function edge(phase: number, step: number): number {
  if (phase < step) {
    const t = phase / step;
    return 2 * t - t * t - 1;
  }
  if (phase > 1 - step) {
    const t = (phase - 1) / step;
    return t * t + 2 * t + 1;
  }
  return 0;
}

export function renderTones(tones: Tone[], sampleRate: number): Float32Array<ArrayBuffer> {
  const seconds = Math.max(...tones.map((t) => t.at + t.length));
  const out = new Float32Array(Math.ceil(seconds * sampleRate) + 1);
  for (const tone of tones) addTone(out, sampleRate, tone);
  return out;
}

export function pitchToHz(pitch: number): number {
  return 440 * 2 ** ((pitch - 69) / 12);
}
