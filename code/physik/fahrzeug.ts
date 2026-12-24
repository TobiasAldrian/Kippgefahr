import { Circle, Polygon, Vec2, WheelJoint, type Body, type World } from './planck';
import { balanceAcceleration, buildWreckingBall } from './fahrzeug-zubehoer';
import { CATEGORY_LOOSE } from './objekte';
import type { DriveValues, VehicleData } from './typen';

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
    this.chassis = world.createBody({ type: 'dynamic', position: new Vec2(x, y), bullet: true });
    for (const outline of data.body) {
      this.chassis.createFixture({
        shape: new Polygon(outline.map(([px, py]) => new Vec2(px, py))),
        density: 1,
        friction: 0.35,
        restitution: 0.05,
        filterGroupIndex: -1,
        filterCategoryBits: CATEGORY_LOOSE,
      });
    }
    const xs = data.body.flat().map((p) => p[0]);
    const ys = data.body.flat().map((p) => p[1]);
    const width = Math.max(...xs) - Math.min(...xs);
    const height = Math.max(...ys) - Math.min(...ys);
    const [cx, cy] = data.centerOfMass;
    // Planck erwartet die Trägheit bezogen auf den Ursprung, nicht auf den Schwerpunkt.
    const inertia = (data.mass * (width * width + height * height) * data.inertia) / 12;
    this.chassis.setMassData({
      mass: data.mass,
      center: new Vec2(cx, cy),
      I: inertia + data.mass * (cx * cx + cy * cy),
    });

    const driveSum = data.wheels.reduce((sum, w) => sum + w.drive, 0);
    this.wheels = data.wheels.map((w) => {
      const body = world.createBody({ type: 'dynamic', position: new Vec2(x + w.x, y + w.y), bullet: true });
      body.createFixture({
        shape: new Circle(w.radius),
        density: w.mass / (Math.PI * w.radius * w.radius),
        friction: drive.grip,
        restitution: 0,
        filterGroupIndex: -1,
        filterCategoryBits: CATEGORY_LOOSE,
      });
      const joint = world.createJoint(
        new WheelJoint({ enableMotor: true, maxMotorTorque: 0, motorSpeed: 0 }, this.chassis, body, body.getPosition(), new Vec2(0, 1)),
      )!;
      const lever = w.x - cx;
      return {
        body,
        joint,
        radius: w.radius,
        mass: w.mass,
        share: w.drive / driveSum,
        springMass: 1 / (1 / data.mass + 1 / w.mass + (lever * lever) / inertia),
        grounded: false,
      };
    });
    this.ball = data.crane ? buildWreckingBall(world, data.crane, this.chassis) : null;
    this.totalMass = data.mass + data.wheels.reduce((sum, w) => sum + w.mass, 0) + (data.crane?.mass ?? 0);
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
    return [this.chassis, ...this.wheels.map((w) => w.body), ...(this.ball ? [this.ball] : [])];
  }

  /** Setzt das ganze Fahrzeug waagerecht in Fahrt, mit passend rollenden Rädern. */
  setSpeed(speed: number): void {
    for (const body of this.bodies) body.setLinearVelocity(new Vec2(speed, 0));
    for (const w of this.wheels) w.body.setAngularVelocity(-speed / w.radius);
  }

  /** Vor jedem Physikschritt aufrufen. */
  update(input: Input, dt: number): void {
    this.readContacts();
    // Beide Tasten zugleich: bremsen bis zum Stillstand.
    const direction = input.gas === input.back ? 0 : input.gas ? 1 : -1;
    this.updateMotor(direction, input.gas && input.back);
    this.updateSuspension();
    this.updateAirControl(direction, dt);
    this.updateBalance(dt);
    this.updateRocket(direction);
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
    const loadMass = this.data.mass / this.wheels.length;
    const softness = loadMass * omega * omega;
    const damping = 2 * loadMass * d.springDamping * omega;
    for (const w of this.wheels) {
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
