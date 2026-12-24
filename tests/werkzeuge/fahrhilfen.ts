import { heightOnLine } from '../../code/physik/bodenform';
import type { Part } from '../../code/physik/objekte';
import type { Simulation } from '../../code/physik/simulation';
import type { LevelObject } from '../../code/physik/typen';

const NOTHING = 0;
const GAS = 1;
const BACK = 2;
const HOLD = 3;

/** Sonderfälle für den Autopiloten: Einrad balancieren, Aufzüge benutzen und den Gong treffen. null = normal weiterfahren. */
export function decideSpecial(sim: Simulation, wanted: number): number | null {
  return useLift(sim) ?? swingAtGong(sim, wanted) ?? (sim.vehicle.data.balance ? balance(sim, wanted) : null);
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

/** Anlauf nehmen und kurz vor dem Gong hart bremsen. Klappt es nicht, zurücksetzen und noch einmal. */
function swingAtGong(sim: Simulation, wanted: number): number | null {
  const { ball, forwardSpeed: speed, chassis } = sim.vehicle;
  if (!ball) return null;
  const x = chassis.getPosition().x;
  const gate = sim.parts.find((p) => p.look === 'gitter' && p.body.getPosition().x > x && p.body.getPosition().x < x + 26);
  if (!gate) return null;
  const { x: gateX } = gate.body.getPosition();
  const data = sim.level.objects.find((o) => o.type === 'tor' && Math.abs(o.x - gateX) < 0.1);
  if (data?.type !== 'tor') return null;
  // Tor offen oder auf dem Weg nach unten: warten, bis es ganz im Boden ist.
  const sunk = data.y - gate.body.getPosition().y;
  if (sunk > data.h - 0.1) return null;
  const distance = data.gong[0] - x;
  if (sunk > 0.05) return distance < 8 && speed > 0.5 ? BACK : HOLD;
  if (speed < 0.3 && distance < 15) return BACK;
  const stopping = 4 + (wanted - 3) * 0.2 + (speed * speed) / 26;
  return speed > 0 && distance < stopping ? BACK : speed < wanted + 3 ? GAS : NOTHING;
}

type Lift = Extract<LevelObject, { type: 'aufzug' }>;

function useLift(sim: Simulation): number | null {
  const car = sim.vehicle.chassis.getPosition();
  const speed = sim.vehicle.forwardSpeed;
  const data = sim.level.objects.filter((o): o is Lift => o.type === 'aufzug');
  const parts = sim.parts.filter((p) => p.kind === 'aufzug');
  for (let i = 0; i < parts.length; i++) {
    const lift = data[i];
    const p = parts[i].body.getPosition();
    const left = p.x - lift.w / 2;
    if (car.x > left + 1 && car.x < left + lift.w && Math.abs(car.y - p.y) < 2.5) {
      if (reached(parts[i], lift.to)) return null;
      return stopAt(p.x, car.x, speed);
    }
    const entry = lift.x - lift.w / 2;
    const ahead = entry - car.x;
    if (lift.period !== undefined && ahead > 0 && ahead < 12 && !boardable(sim, parts[i], lift)) return stopAt(entry - 3, car.x, speed);
  }
  return null;
}

/** Steht der Aufzug bündig an der Einstiegskante und fährt nicht gerade weg? */
function boardable(sim: Simulation, part: Part, lift: Lift): boolean {
  const p = part.body.getPosition();
  const v = part.body.getLinearVelocity();
  const near = Math.abs(p.x - lift.x) + Math.abs(p.y - lift.y);
  const leaving = v.x * (lift.to[0] - lift.x) + v.y * (lift.to[1] - lift.y) > 0;
  const line = sim.groundLines.map((g) => g.line).find((l) => Math.abs(l[l.length - 1][0] - (lift.x - lift.w / 2)) < 1);
  const step = line ? Math.abs(p.y + part.h / 2 - heightOnLine(line, lift.x)) : 0;
  return near < 1.5 && !leaving && step < 0.8;
}

function reached(part: Part, to: [number, number]): boolean {
  const p = part.body.getPosition();
  return Math.abs(p.x - to[0]) + Math.abs(p.y - to[1]) < 0.12;
}

/** Fährt langsam auf eine Stelle zu und hält dort. */
function stopAt(target: number, x: number, speed: number): number {
  const rest = target - x;
  const wanted = Math.max(-2, Math.min(6, rest * 1.2));
  if (Math.abs(rest) < 0.7) return HOLD;
  if (rest > 0) return speed < wanted ? GAS : speed > wanted + 0.8 ? BACK : NOTHING;
  return speed > 0.3 ? BACK : speed < wanted ? HOLD : BACK;
}
