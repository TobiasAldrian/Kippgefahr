import { vehicleById } from '../daten/katalog';
import type { View } from '../grafik/szene';
import { inputAt, type Recording } from '../physik/aufzeichnung';
import type { Input, Vehicle } from '../physik/fahrzeug';
import { DT, Simulation, type LossReason } from '../physik/simulation';
import type { DriveValues, LevelData, VehicleData } from '../physik/typen';
import { DriveWatcher, type DriveEvent } from './ereignisse';

/** So lange ist nach einem Fehlschlag die Meldung zu sehen, bevor es automatisch neu losgeht. */
const RESTART_DELAY = 1.1;

export interface GameEvents {
  onStart(level: LevelData): void;
  /** Man sitzt in diesem Fahrzeug: beim Start und nach jedem Fahrzeugwechsel. */
  onVehicle(vehicle: VehicleData): void;
  /** Erste Eingabe einer Fahrt: Ab jetzt zählt der Versuch. */
  onAttempt(level: LevelData): void;
  onTime(seconds: number): void;
  /** Etwas Hörbares ist passiert, zum Beispiel eine Landung. */
  onDriveEvent(event: DriveEvent): void;
  /** Einmal pro Bild. vehicle ist null, wenn gerade niemand fährt: Pause, verloren oder im Ziel. */
  onFrame(vehicle: Vehicle | null, input: Input): void;
  onLost(reason: LossReason): void;
  /** tuned: Die Fahrwerte waren verstellt, die Zeit ist nicht vergleichbar. */
  onWon(seconds: number, tuned: boolean): void;
}

/** Ablauf: Level laden, Physik im festen Takt rechnen, neu starten, gewinnen, verlieren. */
export class Game {
  sim!: Simulation;
  level!: LevelData;
  paused = true;
  private replay: Recording | null = null;
  private accumulator = 0;
  private lastFrame = 0;
  private sinceLoss = 0;
  private tuned = false;
  private watcher!: DriveWatcher;

  constructor(
    private readonly view: View,
    private readonly input: () => Input,
    /** Fahrwerte für ein Fahrzeug, eigene oder per Regler geänderte. */
    private readonly driveFor: (vehicle: VehicleData) => DriveValues,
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

  /** Geänderte Fahrwerte gelten sofort, auch mitten in der Fahrt. */
  refreshDrive(): void {
    const { data } = this.sim.vehicle;
    const drive = this.driveFor(data);
    this.sim.setDrive(drive);
    this.tuned ||= drive !== data.drive;
  }

  private createSimulation(): Simulation {
    const data = vehicleById(this.level.vehicle);
    const drive = this.driveFor(data);
    this.tuned = drive !== data.drive;
    return new Simulation(this.level, data, drive, vehicleById);
  }

  private begin(): void {
    this.view.attach(this.sim);
    this.watcher = new DriveWatcher(this.sim, (event) => this.events.onDriveEvent(event));
    this.accumulator = 0;
    this.sinceLoss = 0;
    this.events.onStart(this.level);
    this.events.onVehicle(this.sim.vehicle.data);
  }

  private frame(now: number): void {
    requestAnimationFrame((t) => this.frame(t));
    // Nach einem Hänger höchstens 0,1 s nachholen statt zu springen.
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (!this.sim) return;
    if (!this.paused) this.advance(dt);
    const driving = !this.paused && this.sim.status === 'faehrt';
    this.events.onFrame(driving ? this.sim.vehicle : null, this.currentInput());
    this.view.render(this.sim, this.accumulator / DT, dt);
  }

  private currentInput(): Input {
    return this.replay ? inputAt(this.replay, this.sim.steps) : this.input();
  }

  private advance(dt: number): void {
    this.accumulator += dt;
    while (this.accumulator >= DT) {
      this.accumulator -= DT;
      const before = this.sim.status;
      const waiting = this.sim.time === 0;
      const { vehicle } = this.sim;
      this.sim.step(this.currentInput());
      this.watcher.afterStep();
      if (this.sim.vehicle !== vehicle) this.vehicleChanged();
      if (waiting && this.sim.time > 0) this.events.onAttempt(this.level);
      if (before === 'faehrt' && this.sim.status !== 'faehrt') this.ended();
    }
    this.events.onTime(this.sim.time);
    if (this.sim.status === 'verloren') {
      this.sinceLoss += dt;
      if (this.sinceLoss > RESTART_DELAY) this.restart();
    }
  }

  /** Nach einer Garage gelten die Fahrwerte des neuen Fahrzeugs, auch die per Regler geänderten. */
  private vehicleChanged(): void {
    this.refreshDrive();
    this.events.onVehicle(this.sim.vehicle.data);
  }

  private ended(): void {
    if (this.sim.status === 'geschafft') {
      this.view.celebrate(...this.level.goal);
      this.events.onWon(this.sim.time, this.tuned);
    } else {
      this.view.explode(this.sim);
      this.events.onLost(this.sim.lossReason!);
    }
  }
}
