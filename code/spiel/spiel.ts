import { vehicleById } from '../daten/katalog';
import type { View } from '../grafik/szene';
import { inputAt, type Recording } from '../physik/aufzeichnung';
import type { Input } from '../physik/fahrzeug';
import { DT, Simulation, type LossReason } from '../physik/simulation';
import type { DriveValues, LevelData } from '../physik/typen';

/** So lange ist nach einem Fehlschlag die Meldung zu sehen, bevor es automatisch neu losgeht. */
const RESTART_DELAY = 1.1;

export interface GameEvents {
  onStart(level: LevelData): void;
  onTime(seconds: number): void;
  onLost(reason: LossReason): void;
  onWon(seconds: number): void;
}

/** Ablauf: Level laden, Physik im festen Takt rechnen, neu starten, gewinnen, verlieren. */
export class Game {
  sim!: Simulation;
  level!: LevelData;
  paused = true;
  private drive: DriveValues | null = null;
  private replay: Recording | null = null;
  private accumulator = 0;
  private lastFrame = 0;
  private sinceLoss = 0;

  constructor(
    private readonly view: View,
    private readonly input: () => Input,
    private readonly events: GameEvents,
  ) {
    requestAnimationFrame((t) => this.frame(t));
  }

  load(level: LevelData): void {
    this.level = level;
    this.replay = null;
    this.sim = this.createSimulation();
    this.view.loadLevel(level, this.sim);
    this.begin();
  }

  restart(): void {
    this.sim = this.createSimulation();
    this.begin();
  }

  /** Spielt eine aufgezeichnete Fahrt ab. */
  play(recording: Recording): void {
    this.replay = recording;
    this.restart();
  }

  /** Geänderte Fahrwerte gelten sofort, auch mitten in der Fahrt. null = Werte des Fahrzeugs. */
  setDrive(drive: DriveValues | null): void {
    this.drive = drive;
    this.sim?.setDrive(drive ?? this.sim.vehicle.data.drive);
  }

  private createSimulation(): Simulation {
    const data = vehicleById(this.level.vehicle);
    return new Simulation(this.level, data, this.drive ?? data.drive, vehicleById);
  }

  private begin(): void {
    this.view.attach(this.sim);
    this.accumulator = 0;
    this.sinceLoss = 0;
    this.events.onStart(this.level);
  }

  private frame(now: number): void {
    requestAnimationFrame((t) => this.frame(t));
    // Nach einem Hänger höchstens 0,1 s nachholen statt zu springen.
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (!this.sim) return;
    if (!this.paused) this.advance(dt);
    this.view.render(this.sim, this.accumulator / DT, dt);
  }

  private advance(dt: number): void {
    this.accumulator += dt;
    while (this.accumulator >= DT) {
      this.accumulator -= DT;
      const before = this.sim.status;
      this.sim.step(this.replay ? inputAt(this.replay, this.sim.steps) : this.input());
      if (before === 'faehrt' && this.sim.status !== 'faehrt') this.ended();
    }
    this.events.onTime(this.sim.time);
    if (this.sim.status === 'verloren') {
      this.sinceLoss += dt;
      if (this.sinceLoss > RESTART_DELAY) this.restart();
    }
  }

  private ended(): void {
    if (this.sim.status === 'geschafft') {
      this.view.celebrate(...this.level.goal);
      this.events.onWon(this.sim.time);
    } else {
      this.view.explode(this.sim);
      this.events.onLost(this.sim.lossReason!);
    }
  }
}
