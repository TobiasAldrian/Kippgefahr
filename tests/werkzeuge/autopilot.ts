import type { Recording } from '../../code/physik/aufzeichnung';
import { Simulation } from '../../code/physik/simulation';
import type { LevelData, VehicleData } from '../../code/physik/typen';
import { decideSpecial } from './fahrhilfen';

/** Der Autopilot entscheidet nur alle 0,1 s neu, damit seine Fahrten auch für Menschen machbar sind. */
const DECISION_STEPS = 12;
const SECTION = 8;
const MAX_STEPS = 120 * 180;
/** So lange darf eine Probefahrt auf der Stelle stehen. Muss für eine Runde der langsamsten Aufzüge reichen. */
const STALL_STEPS = 120 * 15;
/** So schräg darf das Fahrzeug zum Boden stehen, bevor der Autopilot gegenlenkt. Klettern braucht mehr. */
const LEAN_LIMITS = [0.45, 0.9];

export type FindVehicle = (id: string) => VehicleData;

export interface Attempt {
  recording: Recording;
  won: boolean;
  /** Erreichte Strecke. */
  distance: number;
  reason: string | null;
}

/** Fährt mit einem Wunschtempo je Streckenabschnitt und richtet das Auto in der Luft zur Landung aus. */
export function drive(level: LevelData, vehicle: VehicleData, speeds: number[], findVehicle?: FindVehicle, leanLimit = LEAN_LIMITS[0]): Attempt {
  const sim = new Simulation(level, vehicle, vehicle.drive, findVehicle);
  const inputs: [number, number][] = [];
  let keys = 0;
  let distance = 0;
  let progressStep = 0;
  let progressX = 0;
  while (sim.status === 'faehrt' && sim.steps < MAX_STEPS && sim.steps - progressStep < STALL_STEPS) {
    if (sim.steps % DECISION_STEPS === 0) {
      const next = decide(sim, speeds, leanLimit);
      if (next !== keys || sim.steps === 0) inputs.push([sim.steps, next]);
      keys = next;
    }
    sim.step({ gas: (keys & 1) !== 0, back: (keys & 2) !== 0 });
    const x = sim.vehicle.chassis.getPosition().x;
    if (x > progressX + 0.5) {
      progressStep = sim.steps;
      progressX = x;
    }
    distance = Math.max(distance, x);
  }
  return {
    recording: { format: 1, level: level.id, time: Math.round(sim.time * 1000) / 1000, inputs },
    won: sim.status === 'geschafft',
    distance,
    reason: sim.lossReason,
  };
}

function decide(sim: Simulation, speeds: number[], leanLimit: number): number {
  const car = sim.vehicle;
  const p = car.chassis.getPosition();
  // Schnelle Fahrzeuge dürfen auch schneller geplant werden.
  const wanted = (speeds[Math.max(0, Math.floor(p.x / SECTION))] ?? 10) * Math.max(1, car.drive.topSpeed / 15);
  const special = decideSpecial(sim, wanted);
  if (special !== null) return special;
  const angle = car.chassis.getAngle();
  const spin = car.chassis.getAngularVelocity();
  if (car.airborne) {
    const v = car.chassis.getLinearVelocity();
    const target = slopeAt(sim, p.x + Math.max(0.5, v.x * 0.4)) * 0.8;
    const error = target - (angle + spin * 0.25);
    return error > 0.15 ? 1 : error < -0.15 ? 2 : car.data.rocket ? 1 : 0;
  }
  const lean = angle - slopeAt(sim, p.x);
  if (lean + spin * 0.2 > leanLimit) return 2;
  const speed = car.forwardSpeed;
  return speed < wanted ? 1 : speed > wanted + 2.5 ? 2 : 0;
}

function slopeAt(sim: Simulation, x: number): number {
  for (const { line } of sim.groundLines) {
    if (x < line[0][0] || x > line[line.length - 1][0]) continue;
    for (let i = 1; i < line.length; i++) {
      if (line[i][0] >= x) {
        const slope = Math.atan2(line[i][1] - line[i - 1][1], line[i][0] - line[i - 1][0]);
        return Math.max(-0.7, Math.min(0.7, slope));
      }
    }
  }
  return 0;
}

/** Kleiner Zufallsgenerator mit festem Startwert, damit die Suche wiederholbar ist. */
export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sucht eine Fahrt bis ins Ziel, indem sie das Wunschtempo rund um die Fehlerstelle verändert. */
export function findRun(level: LevelData, vehicle: VehicleData, findVehicle?: FindVehicle, tries = 1500): Attempt {
  const random = seededRandom(7);
  const sections = Math.ceil(level.goal[0] / SECTION) + 1;
  let bestSpeeds = Array.from({ length: sections }, () => 10);
  let best = drive(level, vehicle, bestSpeeds, findVehicle);
  let bestLimit = LEAN_LIMITS[0];
  for (let i = 0; i < tries && !best.won; i++) {
    const failedAt = Math.floor(best.distance / SECTION);
    // Der Fehler liegt oft schon ein Stück vor der Stelle, an der es schiefgeht.
    const back = 2 + Math.floor(random() * 7);
    const speeds = bestSpeeds.map((s, k) =>
      k >= failedAt - back && k <= failedAt + 1 && random() < 0.7 ? 3 + random() * 12 : s,
    );
    const leanLimit = i % 4 === 3 ? LEAN_LIMITS[Math.floor(random() * LEAN_LIMITS.length)] : bestLimit;
    const attempt = drive(level, vehicle, speeds, findVehicle, leanLimit);
    if (attempt.won || attempt.distance >= best.distance) {
      best = attempt;
      bestSpeeds = speeds;
      bestLimit = leanLimit;
    }
  }
  return best;
}
