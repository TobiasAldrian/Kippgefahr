import { Circle, Polygon, RevoluteJoint, Vec2, WheelJoint, type Body, type World } from './planck';
import { balanceAcceleration, buildWreckingBall } from './fahrzeug-zubehoer';
import { CATEGORY_LOOSE, rad } from './objekte';
import type { DriveValues, Vec, VehicleData, WheelData } from './typen';

/** So schnell beruhigt sich die Nase im Flug, Anteil je Sekunde. */
const FLIGHT_DAMPING = 5;

export interface Input {
  gas: boolean;
  back: boolean;
}

interface Wheel {
  body: Body;
  joint: WheelJoint;
  radius: number;
  mass: number;
  /** Anteil an der Motorkraft, alle Räder zusammen ergeben 1. */
  share: number;
  /** Wirksame Masse der Federung, wie Planck sie intern berechnet. */
  springMass: number;
  /** Anteil des Aufbaus, den dieses Rad trägt. */
  loadMass: number;
  grounded: boolean;
}

/** Aufbau, Räder, Federung und Motor. Kennt weder Level noch Grafik. */
export class Vehicle {
  readonly chassis: Body;
  readonly wheels: Wheel[];
  readonly totalMass: number;
  drive: DriveValues;
  /** Berührt der Aufbau (nicht die Räder) gerade etwas? */
  chassisTouching = false;
  /** Abrissbirne, nur beim Kran-Auto. */
  readonly ball: Body | null;
  /** Aufbauten der Anhänger, von vorn nach hinten. */
  readonly trailers: Body[] = [];
  /** Steckt gerade in einer Kanone. */
  loaded = false;
  /** Zündet gerade die Rakete? */
  boosting = false;

  constructor(
    private readonly world: World,
    readonly data: VehicleData,
    drive: DriveValues,
    x: number,
    y: number,
  ) {
    this.drive = drive;
    const driveSum = [data, ...(data.trailers ?? [])].flatMap((part) => part.wheels).reduce((sum, w) => sum + w.drive, 0);
    const front = this.buildSection({ ...data, center: data.centerOfMass, inertiaFactor: data.inertia }, x, y, driveSum);
    this.chassis = front.body;
    this.wheels = front.wheels;
    let previous = this.chassis;
    for (const t of data.trailers ?? []) {
      const { body, wheels } = this.buildSection({ ...t, center: data.centerOfMass, inertiaFactor: data.inertia }, x + t.at[0], y + t.at[1], driveSum);
      world.createJoint(
        new RevoluteJoint({ enableLimit: true, lowerAngle: -rad(t.bend), upperAngle: rad(t.sag) }, previous, body, new Vec2(x + t.joint[0], y + t.joint[1])),
      );
      this.trailers.push(body);
      this.wheels.push(...wheels);
      previous = body;
    }
    this.ball = data.crane ? buildWreckingBall(world, data.crane, this.chassis) : null;
    const trailerMass = (data.trailers ?? []).reduce((sum, t) => sum + t.mass, 0);
    this.totalMass = data.mass + trailerMass + this.wheels.reduce((sum, w) => sum + w.mass, 0) + (data.crane?.mass ?? 0);
  }

  /** Ein Aufbau mit seinen Rädern: das Zugfahrzeug oder ein Anhänger. */
  private buildSection(
    part: { body: Vec[][]; mass: number; wheels: WheelData[]; center: Vec; inertiaFactor: number },
    x: number,
    y: number,
    driveSum: number,
  ): { body: Body; wheels: Wheel[] } {
    const chassis = this.world.createBody({ type: 'dynamic', position: new Vec2(x, y), bullet: true });
    for (const outline of part.body) {
      chassis.createFixture({
        shape: new Polygon(outline.map(([px, py]) => new Vec2(px, py))),
        density: 1,
        friction: 0.35,
        restitution: 0.05,
        filterGroupIndex: -1,
        filterCategoryBits: CATEGORY_LOOSE,
      });
    }
    const xs = part.body.flat().map((p) => p[0]);
    const ys = part.body.flat().map((p) => p[1]);
    const width = Math.max(...xs) - Math.min(...xs);
    const height = Math.max(...ys) - Math.min(...ys);
    const [cx, cy] = part.center;
    // Planck erwartet die Trägheit bezogen auf den Ursprung, nicht auf den Schwerpunkt.
    const inertia = (part.mass * (width * width + height * height) * part.inertiaFactor) / 12;
    chassis.setMassData({ mass: part.mass, center: new Vec2(cx, cy), I: inertia + part.mass * (cx * cx + cy * cy) });

    const wheels = part.wheels.map((w) => {
      const body = this.world.createBody({ type: 'dynamic', position: new Vec2(x + w.x, y + w.y), bullet: true });
      body.createFixture({
        shape: new Circle(w.radius),
        density: w.mass / (Math.PI * w.radius * w.radius),
        friction: this.drive.grip,
        restitution: 0,
        filterGroupIndex: -1,
        filterCategoryBits: CATEGORY_LOOSE,
      });
      const joint = this.world.createJoint(
        new WheelJoint({ enableMotor: true, maxMotorTorque: 0, motorSpeed: 0 }, chassis, body, body.getPosition(), new Vec2(0, 1)),
      )!;
      const lever = w.x - cx;
      return {
        body,
        joint,
        radius: w.radius,
        mass: w.mass,
        share: w.drive / driveSum,
        springMass: 1 / (1 / part.mass + 1 / w.mass + (lever * lever) / inertia),
        loadMass: part.mass / part.wheels.length,
        grounded: false,
      };
    });
    return { body: chassis, wheels };
  }

  get airborne(): boolean {
    return this.wheels.every((w) => !w.grounded);
  }

  /** Tempo in Blickrichtung des Fahrzeugs in m/s. */
  get forwardSpeed(): number {
    const v = this.chassis.getLinearVelocity();
    const a = this.chassis.getAngle();
    return v.x * Math.cos(a) + v.y * Math.sin(a);
  }

  /** 1 = steht aufrecht, -1 = liegt auf dem Dach. */
  get uprightness(): number {
    return Math.cos(this.chassis.getAngle());
  }

  /** Alle Körper des Fahrzeugs. */
  get bodies(): Body[] {
    return [this.chassis, ...this.trailers, ...this.wheels.map((w) => w.body), ...(this.ball ? [this.ball] : [])];
  }

  /** Setzt das ganze Fahrzeug waagerecht in Fahrt, mit passend rollenden Rädern. */
  setSpeed(speed: number): void {
    for (const body of this.bodies) body.setLinearVelocity(new Vec2(speed, 0));
    for (const w of this.wheels) w.body.setAngularVelocity(-speed / w.radius);
  }

  /** Vor jedem Physikschritt aufrufen. */
  update(input: Input, dt: number): void {
    if (this.loaded) return;
    this.readContacts();
    // Beide Tasten zugleich: bremsen bis zum Stillstand.
    const direction = input.gas === input.back ? 0 : input.gas ? 1 : -1;
    this.updateMotor(direction, input.gas && input.back);
    this.updateSuspension();
    this.updateAirControl(direction, dt);
    this.updateBalance(dt);
    this.updateRocket(direction);
    this.updateDrag();
  }

  private readContacts(): void {
    this.chassisTouching = isTouching(this.chassis);
    for (const w of this.wheels) {
      w.grounded = isTouching(w.body);
      for (let f = w.body.getFixtureList(); f; f = f.getNext()) f.setFriction(this.drive.grip);
    }
  }

  private updateMotor(direction: number, hold: boolean): void {
    const d = this.drive;
    const speed = this.forwardSpeed;
    let target = 0;
    let accel = hold ? d.braking : d.coasting;
    if (direction !== 0) {
      const braking = direction * speed < -0.5;
      target = direction > 0 ? d.topSpeed : -d.reverseSpeed;
      accel = braking ? d.braking : d.acceleration;
    }
    for (const w of this.wheels) {
      w.joint.setMotorSpeed(-target / w.radius);
      w.joint.setMaxMotorTorque(accel * this.totalMass * w.radius * w.share);
    }
  }

  /** Feder mit weichem Anfang und hartem Ende, damit das Rad nicht durch den Aufbau schlägt. */
  private updateSuspension(): void {
    const d = this.drive;
    const omega = 2 * Math.PI * d.springHz;
    for (const w of this.wheels) {
      const softness = w.loadMass * omega * omega;
      const damping = 2 * w.loadMass * d.springDamping * omega;
      const compression = Math.max(0, w.joint.getJointTranslation()) / this.data.suspensionTravel;
      const over = Math.max(0, compression - 0.6);
      const stiffness = softness * (1 + 20 * over * over);
      const jointOmega = Math.sqrt(stiffness / w.springMass);
      w.joint.setSpringFrequencyHz(jointOmega / (2 * Math.PI));
      w.joint.setSpringDampingRatio(damping / (2 * w.springMass * jointOmega));
    }
  }

  private updateAirControl(direction: number, dt: number): void {
    if (!this.airborne) return;
    const d = this.drive;
    const spin = this.chassis.getAngularVelocity();
    const { flight } = this.data;
    if (flight && direction >= 0) {
      const v = this.chassis.getLinearVelocity();
      const wanted = direction > 0 ? rad(flight.climb) : Math.atan2(v.y, v.x);
      const off = wanted - this.chassis.getAngle();
      const turn = Math.atan2(Math.sin(off), Math.cos(off));
      this.chassis.setAngularVelocity((spin + flight.turn * turn * dt) / (1 + FLIGHT_DAMPING * dt));
      return;
    }
    if (direction !== 0) {
      // Gas hebt die Nase, Rückwärts senkt sie.
      const limit = direction * d.airSpinMax;
      if (direction * spin < d.airSpinMax) {
        const next = spin + direction * d.airSpin * dt;
        this.chassis.setAngularVelocity(direction * next > d.airSpinMax ? limit : next);
      }
    } else {
      this.chassis.setAngularVelocity(spin / (1 + 1.2 * dt));
    }
  }

  private updateDrag(): void {
    if (!this.data.flight || !this.airborne) return;
    const v = this.chassis.getLinearVelocity();
    const force = -this.totalMass * this.data.flight.drag;
    this.chassis.applyForceToCenter(new Vec2(v.x * force, v.y * force), true);
  }

  private updateBalance(dt: number): void {
    if (!this.data.balance || this.airborne) return;
    const spin = this.chassis.getAngularVelocity();
    this.chassis.setAngularVelocity(spin + balanceAcceleration(this.data.balance, this.chassis.getAngle(), spin) * dt);
    for (const w of this.wheels) this.chassis.applyTorque(w.joint.getMotorTorque(1 / dt) * this.data.balance.relief, true);
  }

  private updateRocket(direction: number): void {
    const { rocket } = this.data;
    this.boosting = rocket !== undefined && direction > 0;
    if (!rocket || !this.boosting) return;
    const force = this.totalMass * rocket.thrust * Math.max(0, 1 - this.forwardSpeed / rocket.topSpeed);
    const angle = this.chassis.getAngle();
    this.chassis.applyForceToCenter(new Vec2(Math.cos(angle) * force, Math.sin(angle) * force), true);
  }

  destroy(): void {
    for (const body of this.bodies) this.world.destroyBody(body);
  }
}

function isTouching(body: Body): boolean {
  for (let edge = body.getContactList(); edge; edge = edge.next ?? null) {
    if (edge.contact.isTouching()) return true;
  }
  return false;
}
