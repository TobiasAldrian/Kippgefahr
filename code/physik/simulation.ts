import { Vec2, World, type Body } from './planck';
import { cargoLost } from './objekt-ladung';
import { buildGround, buildObjects, type Part } from './objekte';
import { Vehicle, type Input } from './fahrzeug';
import type { DriveValues, LevelData, SurfaceType, Vec, VehicleData } from './typen';

/** Fester Zeitschritt: Das Spiel rechnet immer 120-mal pro Sekunde, egal wie schnell der Bildschirm ist. */
export const STEPS_PER_SECOND = 120;
export const DT = 1 / STEPS_PER_SECOND;

const UPSIDE_DOWN_LIMIT = 0.5;
const STUCK_LIMIT = 2.5;
/** Wer so lange Gas oder Rückwärts drückt und dabei nicht vom Fleck kommt, steckt fest, zum Beispiel in einem Loch. */
const SPINNING_LIMIT = 5;
const SPINNING_DISTANCE = 0.8;
const GOAL_HEIGHT = 6;
/** So weit unter der Absturzhöhe werden lose Teile aus der Rechnung genommen. */
const ABYSS_DEPTH = 15;
/** So weit über dem höchsten Boden ist Schluss. */
const SKY_HEIGHT = 28;

export type LossReason = 'umgekippt' | 'abgestuerzt' | 'zerstoert' | 'festgefahren' | 'ladung-verloren' | 'vorbei';

export interface Pose {
  x: number;
  y: number;
  angle: number;
}

/** Ein kompletter Durchlauf eines Levels, ohne Grafik und ohne Browser. Gleiche Eingaben ergeben gleiche Fahrt. */
export class Simulation {
  readonly world: World;
  /** Das aktuelle Fahrzeug. Wechselt in Garagen (Objekt "wechsel"). */
  vehicle: Vehicle;
  readonly parts: Part[];
  private readonly cargo: Part[];
  private readonly garages: Part[];
  readonly groundLines: { surface: SurfaceType; line: Vec[] }[];
  status: 'faehrt' | 'geschafft' | 'verloren' = 'faehrt';
  lossReason: LossReason | null = null;
  steps = 0;
  /** Stärkster Aufprall des Aufbaus im letzten Schritt in m/s. */
  impact = 0;
  /** Das Fahrzeug stand zu nah an einer Explosion. */
  blownUp = false;
  /** Hoch über dem Ziel hinter dem letzten Boden oder noch viel höher: Wer hier noch fliegt, findet das Ziel nicht mehr. */
  private readonly limit: { x: number; y: number };
  private firstInputStep = -1;
  private endStep = -1;
  private upsideDownTime = 0;
  private stuckTime = 0;
  private spinningTime = 0;
  private spinningFrom = new Vec2(0, 0);
  private readonly previous = new Map<Body, Pose>();

  constructor(
    readonly level: LevelData,
    vehicleData: VehicleData,
    drive: DriveValues = vehicleData.drive,
    /** Sucht ein Fahrzeug nach seiner id. Nur für Level mit Fahrzeugwechsel nötig. */
    private readonly findVehicle?: (id: string) => VehicleData,
  ) {
    this.world = new World({ gravity: new Vec2(0, -drive.gravity), allowSleep: true });
    this.groundLines = level.ground.map((g) => ({ surface: g.surface, line: buildGround(this.world, g) }));
    const line = this.groundLines.flatMap((g) => g.line);
    this.limit = { x: Math.max(...line.map(([x]) => x)) + 3, y: Math.max(level.start[1], ...line.map(([, y]) => y)) + SKY_HEIGHT };
    this.parts = buildObjects(this.world, level);
    this.cargo = this.parts.filter((p) => p.kind === 'ladung');
    this.garages = this.parts.filter((p) => p.kind === 'wechsel');
    this.vehicle = new Vehicle(this.world, vehicleData, drive, level.start[0], level.start[1]);
    this.world.on('post-solve', (contact, impulse) => {
      const chassis = this.vehicle.chassis;
      if (contact.getFixtureA().getBody() !== chassis && contact.getFixtureB().getBody() !== chassis) return;
      const total = impulse.normalImpulses.reduce((a, b) => a + (b || 0), 0);
      this.impact = Math.max(this.impact, total / this.vehicle.totalMass);
    });
    this.rememberPoses();
  }

  /** Fahrzeit in Sekunden, gezählt ab der ersten Eingabe. */
  get time(): number {
    if (this.firstInputStep < 0) return 0;
    return ((this.endStep < 0 ? this.steps : this.endStep) - this.firstInputStep) * DT;
  }

  setDrive(drive: DriveValues): void {
    this.vehicle.drive = drive;
    this.world.setGravity(new Vec2(0, -drive.gravity));
  }

  step(input: Input): void {
    this.rememberPoses();
    const running = this.status === 'faehrt';
    const active = running ? input : { gas: false, back: false };
    if (running && this.firstInputStep < 0 && (input.gas || input.back)) this.firstInputStep = this.steps;
    this.vehicle.update(active, DT);
    for (const part of this.parts) {
      part.update?.(this.steps, this, active);
      // Was abgestürzt ist, braucht nicht mehr gerechnet zu werden.
      const { body } = part;
      if (body.isDynamic() && body.isActive() && body.getPosition().y < this.level.killY - ABYSS_DEPTH) body.setActive(false);
    }
    this.impact = 0;
    this.world.step(DT, 8, 4);
    this.steps++;
    if (running) {
      this.checkEnd();
      this.checkSpinning(active);
      this.checkGarage();
    }
  }

  /** Lage zwischen zwei Physikschritten, für flüssige Bewegung auf jedem Bildschirm. */
  interpolated(body: Body, alpha: number, out: Pose): Pose {
    const now = body.getPosition();
    const angle = body.getAngle();
    const before = this.previous.get(body);
    out.x = before ? before.x + (now.x - before.x) * alpha : now.x;
    out.y = before ? before.y + (now.y - before.y) * alpha : now.y;
    out.angle = before ? before.angle + (angle - before.angle) * alpha : angle;
    return out;
  }

  private rememberPoses(): void {
    for (let b = this.world.getBodyList(); b; b = b.getNext()) {
      if (b.isStatic()) continue;
      const p = b.getPosition();
      const pose = this.previous.get(b);
      if (pose) {
        pose.x = p.x;
        pose.y = p.y;
        pose.angle = b.getAngle();
      } else {
        this.previous.set(b, { x: p.x, y: p.y, angle: b.getAngle() });
      }
    }
  }

  /** Tauscht das Fahrzeug, sobald seine Mitte durch die nächste Garage fährt. Es rollt mit dem alten Tempo weiter. */
  private checkGarage(): void {
    const garage = this.garages[0];
    if (!garage || this.status !== 'faehrt') return;
    const gate = garage.body.getPosition();
    const old = this.vehicle;
    const p = old.chassis.getPosition();
    if (p.x < gate.x || p.y < gate.y || p.y > gate.y + garage.h) return;
    this.garages.shift();
    if (!this.findVehicle) throw new Error('Level mit Fahrzeugwechsel brauchen eine Fahrzeugsuche');
    const data = this.findVehicle(garage.look!);
    const speed = Math.max(0, Math.min(data.drive.topSpeed, old.chassis.getLinearVelocity().x));
    for (const body of old.bodies) this.previous.delete(body);
    old.destroy();
    this.world.setGravity(new Vec2(0, -data.drive.gravity));
    const clearance = Math.max(...data.wheels.map((w) => w.radius - w.y)) + 0.02;
    this.vehicle = new Vehicle(this.world, data, data.drive, p.x, gate.y + clearance);
    this.vehicle.setSpeed(speed);
    this.upsideDownTime = 0;
    this.stuckTime = 0;
  }

  private checkEnd(): void {
    const v = this.vehicle;
    const p = v.chassis.getPosition();
    const [gx, gy] = this.level.goal;
    if (p.x >= gx && p.y > gy - 1 && p.y < gy + GOAL_HEIGHT) return this.finish('geschafft');
    if ((p.x > this.limit.x && p.y > gy + GOAL_HEIGHT) || p.y > this.limit.y) return this.finish('verloren', 'vorbei');
    if (p.y < this.level.killY) return this.finish('verloren', 'abgestuerzt');
    if (this.blownUp || this.impact > v.data.crashSpeed) return this.finish('verloren', 'zerstoert');
    if (this.cargo.some((c) => cargoLost(c, v.chassis))) return this.finish('verloren', 'ladung-verloren');

    this.upsideDownTime = v.chassisTouching && v.uprightness < this.tippedLimit ? this.upsideDownTime + DT : 0;
    if (this.upsideDownTime > UPSIDE_DOWN_LIMIT) return this.finish('verloren', 'umgekippt');

    const helpless = v.chassisTouching && v.airborne && v.chassis.getLinearVelocity().length() < 0.4;
    this.stuckTime = helpless ? this.stuckTime + DT : 0;
    if (this.stuckTime > STUCK_LIMIT) this.finish('verloren', 'festgefahren');
  }

  private checkSpinning({ gas, back }: Input): void {
    const p = this.vehicle.chassis.getPosition();
    if (this.vehicle.loaded || Vec2.distance(p, this.spinningFrom) > SPINNING_DISTANCE) {
      this.spinningFrom = p.clone();
      this.spinningTime = 0;
    } else if (gas !== back) {
      this.spinningTime += DT;
    }
    if (this.spinningTime > SPINNING_LIMIT && this.status === 'faehrt') this.finish('verloren', 'festgefahren');
  }

  private get tippedLimit(): number {
    const { tippedAngle } = this.vehicle.data;
    return tippedAngle === undefined ? -0.2 : Math.cos((tippedAngle * Math.PI) / 180);
  }

  private finish(status: 'geschafft' | 'verloren', reason: LossReason | null = null): void {
    this.status = status;
    this.lossReason = reason;
    this.endStep = this.steps;
  }
}
