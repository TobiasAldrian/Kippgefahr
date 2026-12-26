import { heightOnLine } from '../../code/physik/bodenform';
import type { Simulation } from '../../code/physik/simulation';

/** Tasten wie in den Aufzeichnungen. */
export const NOTHING = 0;
export const GAS = 1;
export const BACK = 2;
export const HOLD = 3;

/** Ein Abschnitt der Fahrt: "keys" lenkt, bis "done" sagt, dass der nächste dran ist. */
export interface Phase {
  keys(sim: Simulation, seconds: number): number;
  done(sim: Simulation, seconds: number): boolean;
}

export interface Style {
  /** Zusätzliche Neigung in der Luft, zum Beispiel Nase hoch zum Fliegen, in rad. */
  tilt?: number;
  /** So schräg darf das Fahrzeug zum Boden stehen, bevor gebremst wird. Klettern braucht mehr. */
  lean?: number;
}

export const carX = (sim: Simulation) => sim.vehicle.chassis.getPosition().x;
const reached = (x: number) => (sim: Simulation) => carX(sim) >= x;

/** Mit Wunschtempo bis zur Stelle x fahren, in der Luft das Fahrzeug zur Landung ausrichten. */
export function drive(speed: number, x: number, style: Style = {}): Phase {
  return { keys: (sim) => cruise(sim, speed, style), done: reached(x) };
}

/** Mit Wunschtempo fahren, bis eine Bedingung erfüllt ist. */
export function driveUntil(speed: number, done: Phase['done'], style: Style = {}): Phase {
  return { keys: (sim) => cruise(sim, speed, style), done };
}

/** Eine Taste halten, bis zur Stelle x. */
export function hold(keys: number, x: number): Phase {
  return { keys: () => keys, done: keys === BACK ? (sim) => carX(sim) <= x : reached(x) };
}

/** Eine Taste für eine feste Zeit halten. */
export function press(keys: number, seconds: number): Phase {
  return { keys: () => keys, done: (_sim, t) => t >= seconds };
}

/** Bei x anhalten und dort warten, bis eine Bedingung erfüllt ist. */
export function waitAt(x: number, done: Phase['done']): Phase {
  return { keys: (sim) => stopAt(x, carX(sim), sim.vehicle.forwardSpeed), done: (sim, t) => Math.abs(carX(sim) - x) < 1.5 && done(sim, t) };
}

/** Bei x auf dem Stahldeckel warten, bis das Dynamit das Fahrzeug hochwirft. */
export function launchAt(x: number): Phase {
  return { ...waitAt(x, () => false), done: (sim) => sim.vehicle.airborne && sim.vehicle.chassis.getLinearVelocity().y > 5 };
}

export const after = (seconds: number): Phase['done'] => (_sim, t) => t >= seconds;

function cruise(sim: Simulation, wanted: number, { tilt = 0, lean = 0.6 }: Style): number {
  const car = sim.vehicle;
  if (car.data.balance) return balance(sim, wanted);
  const p = car.chassis.getPosition();
  // Nach einem Salto zählt nur, wie das Fahrzeug jetzt steht.
  const turns = car.chassis.getAngle();
  const angle = Math.atan2(Math.sin(turns), Math.cos(turns));
  const spin = car.chassis.getAngularVelocity();
  if (car.airborne) {
    const v = car.chassis.getLinearVelocity();
    const target = slopeAt(sim, p.x + Math.max(0.5, v.x * 0.4)) * 0.8 + tilt;
    const error = target - (angle + spin * 0.25);
    return error > 0.15 ? GAS : error < -0.15 ? BACK : NOTHING;
  }
  if (angle - slopeAt(sim, p.x) + spin * 0.2 > lean) return BACK;
  const speed = car.forwardSpeed;
  return speed < wanted ? GAS : speed > wanted + 2 ? BACK : NOTHING;
}

function balance(sim: Simulation, wanted: number): number {
  const car = sim.vehicle;
  const lean = ((car.chassis.getAngle() + car.chassis.getAngularVelocity() * 0.12) * 180) / Math.PI;
  if (car.airborne) return lean > 8 ? BACK : lean < -8 ? GAS : NOTHING;
  if (lean > 15) return BACK;
  if (lean < -15) return GAS;
  const speed = car.forwardSpeed;
  if (speed > wanted + 1.5) return lean > -8 ? BACK : NOTHING;
  return speed < wanted && lean < 8 ? GAS : NOTHING;
}

/** Fährt langsam auf eine Stelle zu und hält dort. */
function stopAt(target: number, x: number, speed: number): number {
  const rest = target - x;
  const wanted = Math.max(-3, Math.min(6, rest * 1.2));
  if (Math.abs(rest) < 0.4) return HOLD;
  if (rest > 0) return speed < wanted ? GAS : speed > wanted + 0.8 ? BACK : NOTHING;
  return speed > 0.3 ? BACK : speed < wanted ? HOLD : BACK;
}

function slopeAt(sim: Simulation, x: number): number {
  for (const { line } of sim.groundLines) {
    if (x < line[0][0] + 0.3 || x > line[line.length - 1][0] - 0.3) continue;
    const slope = Math.atan2(heightOnLine(line, x + 0.3) - heightOnLine(line, x - 0.3), 0.6);
    return Math.max(-0.7, Math.min(0.7, slope));
  }
  return 0;
}

/** Mit der Rakete fliegen: die Höhe y halten und bei x landen, oder mit "land" = false nur bis dorthin fliegen. */
export function fly(y: number, x: number, land = true): Phase {
  return {
    keys(sim) {
      const { chassis } = sim.vehicle;
      const p = chassis.getPosition();
      const pitch = chassis.getAngle() + chassis.getAngularVelocity() * 0.2;
      const climb = (land && p.x > x - 9 ? y - 3 : y) - p.y - chassis.getLinearVelocity().y * 0.5;
      // Zu tief: kurz zünden. Steht die Nase zu steil, loslassen, dann senkt die Flosse sie wieder.
      if (climb > 0 && pitch < 1.1) return GAS;
      return climb < -2 && pitch > 0.6 ? BACK : NOTHING;
    },
    done: (sim) => carX(sim) >= x && !(land && sim.vehicle.airborne),
  };
}

/** In der Kanone sitzen und feuern, sobald das Rohr beim Schwenken nach oben den Winkel erreicht. */
export const fireAbove = (degrees: number) => fire((angle, last) => angle >= degrees && angle > last);

/** Dasselbe beim Schwenken nach unten. */
export const fireBelow = (degrees: number) => fire((angle, last) => angle <= degrees && angle < last);

function fire(ready: (angle: number, last: number) => boolean): Phase {
  let last: number | null = null;
  return {
    keys(sim, seconds) {
      if (seconds < 0.1) last = null;
      const barrel = sim.parts.find((p) => p.kind === 'kanone' && Math.abs(p.body.getPosition().x - carX(sim)) < 4);
      const angle = ((barrel?.body.getAngle() ?? 0) * 180) / Math.PI;
      const now = last !== null && ready(angle, last);
      last = angle;
      return now ? GAS : NOTHING;
    },
    done: (sim, t) => t > 0.2 && !sim.vehicle.loaded,
  };
}

export const isLoaded = (sim: Simulation) => sim.vehicle.loaded;

/** Anlauf nehmen und kurz vor dem Gong an der Stelle x hart bremsen, damit die Abrissbirne ihn trifft. Bis das Tor offen ist. */
export function swingAt(x: number): Phase {
  let swinging = false;
  return {
    keys(sim, seconds) {
      if (seconds < 0.1) swinging = false;
      const speed = sim.vehicle.forwardSpeed;
      const distance = x - carX(sim);
      if (gateOpen(sim, x)) return distance < 7 ? stopAt(x - 7, carX(sim), speed) : HOLD;
      if (distance > 18) swinging = false;
      if (!swinging && speed > 0 && distance < 5 + (speed * speed) / 26) swinging = true;
      if (swinging) return BACK;
      return speed < 9 ? GAS : NOTHING;
    },
    done: (sim) => gateOpen(sim, x, true),
  };
}

function gateOpen(sim: Simulation, x: number, fully = false): boolean {
  const data = sim.level.objects.find((o) => o.type === 'tor' && Math.abs(o.x - x) < 5);
  const gate = sim.parts.find((p) => p.look === 'gitter' && Math.abs(p.body.getPosition().x - x) < 5);
  if (data?.type !== 'tor' || !gate) return true;
  return data.y - gate.body.getPosition().y > (fully ? data.h - 0.1 : 0.05);
}
