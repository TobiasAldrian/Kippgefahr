import type { Vehicle } from '../physik/fahrzeug';
import { renderTones } from './klang';

/** Leerlauf eines 10 kg schweren Fahrzeugs in Hz. Schwerere brummen tiefer, leichtere surren höher. */
const IDLE_HZ = 58;
const REFERENCE_MASS = 10;
const VOLUME = { idle: 0.03, gas: 0.075, rocket: 0.17 };
/** So träge folgt der Klang, in Sekunden. */
const SMOOTH = 0.05;

/** Motorgeräusch: Die Tonhöhe folgt den Rädern, die in der Luft hörbar hochdrehen. */
export class EngineSound {
  private readonly high: OscillatorNode;
  private readonly low: OscillatorNode;
  private readonly rocket: AudioBufferSourceNode;
  private readonly volume: GainNode;
  private readonly rocketVolume: GainNode;

  constructor(private readonly context: AudioContext, target: AudioNode) {
    this.volume = new GainNode(context, { gain: 0 });
    const muffler = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1100, Q: 0.5 });
    this.volume.connect(muffler).connect(target);
    this.high = new OscillatorNode(context, { type: 'square', frequency: IDLE_HZ });
    this.low = new OscillatorNode(context, { type: 'triangle', frequency: IDLE_HZ / 2 });
    this.high.connect(this.volume);
    this.low.connect(this.volume);

    const noise = renderTones([{ wave: 'rauschen', from: 5000, at: 0, length: 1.5, volume: 0.6 }], context.sampleRate);
    const buffer = context.createBuffer(1, noise.length, context.sampleRate);
    buffer.copyToChannel(noise, 0);
    // Ein- und Ausschwingen am Rand bleiben außerhalb der Schleife.
    this.rocket = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart: 0.1, loopEnd: 1.4 });
    this.rocketVolume = new GainNode(context, { gain: 0 });
    this.rocket.connect(this.rocketVolume).connect(target);
    for (const source of [this.high, this.low, this.rocket]) source.start();
  }

  /** Einmal pro Bild aufrufen, mit null, wenn gerade niemand fährt. */
  update(vehicle: Vehicle | null, gas: boolean): void {
    const now = this.context.currentTime;
    if (!vehicle) {
      this.volume.gain.setTargetAtTime(0, now, SMOOTH);
      this.rocketVolume.gain.setTargetAtTime(0, now, SMOOTH);
      return;
    }
    const driven = vehicle.wheels.filter((wheel) => wheel.share > 0);
    const speed = driven.reduce((sum, w) => sum + Math.abs(w.body.getAngularVelocity()) * w.radius, 0) / driven.length;
    const revs = Math.min(1.2, speed / vehicle.drive.topSpeed);
    const idle = IDLE_HZ * Math.sqrt(REFERENCE_MASS / vehicle.data.mass);
    const pitch = idle * (1 + 2.4 * revs + (gas ? 0.25 : 0));
    this.high.frequency.setTargetAtTime(pitch, now, SMOOTH);
    this.low.frequency.setTargetAtTime(pitch / 2, now, SMOOTH);
    this.volume.gain.setTargetAtTime(gas ? VOLUME.gas : VOLUME.idle + 0.02 * revs, now, SMOOTH);
    this.rocketVolume.gain.setTargetAtTime(vehicle.boosting ? VOLUME.rocket : 0, now, SMOOTH);
  }
}
