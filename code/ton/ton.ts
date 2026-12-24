import { EFFECTS, type EffectName } from '../../soundeffekte/effekte';
import type { Vehicle } from '../physik/fahrzeug';
import { renderTones } from './klang';
import { MusicPlayer } from './musik';
import { EngineSound } from './motor';

export type Channel = 'music' | 'effects';

/** Lautstärke bei vollem Regler. Lantern Peak ist sehr laut abgemischt, deshalb weniger als 1. */
const FULL_VOLUME: Record<Channel, number> = { music: 0.6, effects: 1 };
/** Beim Jubel wird die Musik kurz leiser. */
const DUCK = { volume: 0.25, seconds: 1.3 };
/** Derselbe Effekt klingt höchstens so oft, sonst summiert sich ein Einsturz zu Lärm. */
const REPEAT_SECONDS = 0.07;
/** So lange darf die Uhr der Tonausgabe höchstens stehen, bevor sie als eingefroren gilt. */
const PROBE_MS = 700;
/** Nur diese Eingaben erlauben auf dem iPhone, den Ton zu starten. */
const GESTURES = ['touchend', 'pointerup', 'mousedown', 'click', 'keydown'];

interface Output {
  context: AudioContext;
  channels: Record<Channel, GainNode>;
  duck: GainNode;
  engine: EngineSound;
  effects: Map<EffectName, AudioBuffer>;
  lastPlayed: Map<EffectName, number>;
}

/**
 * Tonausgabe mit getrennten Kanälen für Musik und Effekte.
 *
 * Startet erst mit der ersten Berührung. Im Hintergrund ist Ruhe. iPhones wecken den Ton nach einem App-Wechsel
 * oder nach dem Sperren nicht immer wieder auf: Bleibt die Uhr stehen, wird die Ausgabe bei der nächsten Eingabe
 * neu aufgebaut (WebKit-Fehler 276016 und 291892).
 */
export class Sound {
  readonly music = new MusicPlayer();
  private readonly volumes: Record<Channel, number> = { music: 0, effects: 0 };
  private output: Output | null = null;
  private frozen = false;

  constructor() {
    for (const type of GESTURES) window.addEventListener(type, () => this.wake(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      const context = this.output?.context;
      if (!context) return;
      if (document.hidden) void context.suspend().catch(() => {});
      else this.resume(false);
    });
  }

  /** 0 bis 1. Leise Stufen liegen enger beisammen, das entspricht dem Gehör. */
  setVolume(channel: Channel, value: number): void {
    this.volumes[channel] = value * value * FULL_VOLUME[channel];
    const { output } = this;
    output?.channels[channel].gain.setTargetAtTime(this.volumes[channel], output.context.currentTime, 0.02);
  }

  effect(name: EffectName, strength = 1): void {
    const { output } = this;
    if (output?.context.state !== 'running') return;
    const { context, channels, effects, duck, lastPlayed } = output;
    if (context.currentTime - (lastPlayed.get(name) ?? -1) < REPEAT_SECONDS) return;
    lastPlayed.set(name, context.currentTime);
    const source = new AudioBufferSourceNode(context, { buffer: effects.get(name) });
    const volume = new GainNode(context, { gain: strength });
    source.connect(volume).connect(channels.effects);
    source.start();
    if (name === 'geschafft') {
      duck.gain.setTargetAtTime(DUCK.volume, context.currentTime, 0.03);
      duck.gain.setTargetAtTime(1, context.currentTime + DUCK.seconds, 0.3);
    }
  }

  engine(vehicle: Vehicle | null, gas: boolean): void {
    this.output?.engine.update(vehicle, gas);
  }

  /** Jede Eingabe weckt den Ton, falls er schläft. */
  private wake(): void {
    if (document.hidden) return;
    if (!this.output || this.frozen) this.build();
    if (this.output!.context.state !== 'running') this.resume(true);
  }

  private build(): void {
    this.frozen = false;
    const old = this.output;
    const context = new AudioContext();
    const channels = {
      music: new GainNode(context, { gain: this.volumes.music }),
      effects: new GainNode(context, { gain: this.volumes.effects }),
    };
    const duck = new GainNode(context);
    duck.connect(channels.music).connect(context.destination);
    channels.effects.connect(context.destination);
    const effects = new Map<EffectName, AudioBuffer>();
    for (const [name, tones] of Object.entries(EFFECTS)) {
      const samples = renderTones(tones, context.sampleRate);
      const buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      effects.set(name as EffectName, buffer);
    }
    this.output = { context, channels, duck, effects, lastPlayed: new Map(), engine: new EngineSound(context, channels.effects) };
    this.music.attach(context, duck);
    void old?.context.close().catch(() => {});
  }

  /** resume() antwortet auf iPhones manchmal nie. Deshalb zählt nur, ob die Uhr danach wirklich läuft. */
  private resume(byGesture: boolean): void {
    const { context } = this.output!;
    void context.resume().catch(() => {});
    const before = context.currentTime;
    setTimeout(() => {
      if (context !== this.output?.context || document.hidden || context.currentTime > before) return;
      // Ohne Eingabe darf der Browser ablehnen, dann reicht es, es bei der nächsten noch einmal zu versuchen.
      if (byGesture || context.state === 'running') this.frozen = true;
    }, PROBE_MS);
  }
}
