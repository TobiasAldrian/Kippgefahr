import { isLoaded, type Part } from '../physik/objekte';
import type { Simulation } from '../physik/simulation';

/** Was während der Fahrt zu hören ist. Jede Art hat einen gleichnamigen Effekt in soundeffekte/effekte.ts. */
export interface DriveEvent {
  kind:
    | 'landung'
    | 'aufprall'
    | 'riss'
    | 'einsturz'
    | 'gong'
    | 'tor'
    | 'aufzug'
    | 'wechsel'
    | 'plumps'
    | 'klappe'
    | 'sprung'
    | 'kanone'
    | 'lunte'
    | 'explosion'
    | 'grollen'
    | 'spender'
    | 'platte'
    | 'domino'
    | 'looping';
  /** Wie heftig, 0 bis 1. */
  strength: number;
}

/** So lange müssen alle Räder in der Luft sein, damit das Aufkommen als Landung zählt, in Schritten. */
const MIN_AIR_STEPS = 18;
const LANDING_SPEED = { from: 1.5, full: 9 };
const IMPACT = { from: 1.2, full: 8 };
/** Nach einem Aufprall kurz Ruhe, sonst rattert jedes Rutschen über den Boden. */
const IMPACT_PAUSE_STEPS = 14;
/** Erst wenn der Gong so lange nicht berührt wurde, klingt er beim nächsten Treffer wieder, in Schritten. */
const GONG_PAUSE_STEPS = 40;
/** Ab dieser Neigung fällt ein Dominostein wirklich um, in rad. */
const DOMINO_TILT = 0.3;
/** Was weiter vom Fahrzeug weg passiert, ist nicht zu sehen und bleibt still. */
const HEARING_DISTANCE = 16;
/** Riesenkugeln und Explosionen hört man auch, wenn sie noch nicht im Bild sind. */
const LOUD_DISTANCE = 32;
const LOUD: Part['kind'][] = ['kugel', 'dynamit'];

/**
 * Beobachtet die Simulation nach jedem Schritt und meldet, was gerade passiert ist.
 * Liest nur, die Physik weiß nichts davon. Neue Ereignisse, etwa Checkpoint oder Stern, kommen hier dazu.
 */
export class DriveWatcher {
  private vehicle;
  private airSteps = 0;
  private fallSpeed = 0;
  private quietUntil = 0;
  private readonly watched: { part: Part; state: number }[];

  constructor(
    private readonly sim: Simulation,
    private readonly report: (event: DriveEvent) => void,
  ) {
    this.vehicle = sim.vehicle;
    this.watched = sim.parts.filter((part) => WATCHERS[part.kind]).map((part) => ({ part, state: 0 }));
  }

  /** Nach jedem Physikschritt aufrufen. */
  afterStep(): void {
    if (this.sim.vehicle !== this.vehicle) {
      this.vehicle = this.sim.vehicle;
      this.airSteps = 0;
      this.report({ kind: 'wechsel', strength: 1 });
    }
    this.watchVehicle();
    const { x } = this.vehicle.chassis.getPosition();
    for (const entry of this.watched) {
      const near = Math.abs(entry.part.body.getPosition().x - x) < (LOUD.includes(entry.part.kind) ? LOUD_DISTANCE : HEARING_DISTANCE);
      entry.state = WATCHERS[entry.part.kind]!(entry.part, entry.state, near ? this.report : () => {});
    }
  }

  private watchVehicle(): void {
    const { vehicle, sim } = this;
    if (vehicle.airborne) {
      this.airSteps++;
      this.fallSpeed = -vehicle.chassis.getLinearVelocity().y;
    } else {
      const strength = scale(this.fallSpeed, LANDING_SPEED);
      // Das Absetzen am Start, noch vor der ersten Eingabe, bleibt still.
      if (this.airSteps >= MIN_AIR_STEPS && strength > 0 && sim.time > 0) this.report({ kind: 'landung', strength });
      this.airSteps = 0;
    }
    const strength = scale(sim.impact, IMPACT);
    if (strength > 0 && sim.steps >= this.quietUntil) {
      this.report({ kind: 'aufprall', strength });
      this.quietUntil = sim.steps + IMPACT_PAUSE_STEPS;
    }
  }
}

function scale(value: number, { from, full }: { from: number; full: number }): number {
  return value <= from ? 0 : Math.min(1, 0.25 + (0.75 * (value - from)) / (full - from));
}

/** Vergleicht ein Objekt mit seinem letzten Zustand und liefert den neuen. */
type PartWatcher = (part: Part, state: number, report: (event: DriveEvent) => void) => number;

/** Meldet jedes Mal, wenn das Teil neu ausgelöst hat. */
function onSignal(kind: DriveEvent['kind'], strength: number): PartWatcher {
  return ({ signal = 0 }, state, report) => {
    if (signal > state) report({ kind, strength });
    return signal;
  };
}

const WATCHERS: Partial<Record<Part['kind'], PartWatcher>> = {
  bruchbruecke({ body, cracked }, state, report) {
    const now = body.isDynamic() ? 2 : cracked ? 1 : 0;
    if (now > state) report({ kind: now === 2 ? 'einsturz' : 'riss', strength: 0.7 });
    return now;
  },
  tor({ body, look }, state, report) {
    if (look === 'gong') {
      if (!isLoaded(body)) return Math.max(0, state - 1);
      if (state === 0) report({ kind: 'gong', strength: 0.9 });
      return GONG_PAUSE_STEPS;
    }
    const moving = body.getLinearVelocity().y !== 0 ? 1 : 0;
    if (moving > state) report({ kind: 'tor', strength: 0.8 });
    return Math.max(moving, state);
  },
  aufzug({ body, look }, state, report) {
    if (look === 'pendel') return state;
    const moving = body.getLinearVelocity().length() > 0.001 ? 1 : 0;
    if (moving > state) report({ kind: 'aufzug', strength: 0.8 });
    return moving;
  },
  grube: onSignal('plumps', 0.9),
  klappe: onSignal('klappe', 1),
  trampolin: onSignal('sprung', 0.9),
  kanone: onSignal('kanone', 1),
  kugel: ({ signal = 0 }, state, report) => {
    if (signal === 1 && state === 0) report({ kind: 'grollen', strength: 1 });
    return signal;
  },
  spender: onSignal('spender', 0.8),
  looping: onSignal('looping', 0.8),
  // Gerade Zahl: ruhig, ungerade: Die Lunte brennt. Jede Explosion zählt zwei weiter.
  dynamit({ cracked, gone, signal = 0 }, state, report) {
    const now = 2 * signal + (cracked && !gone ? 1 : 0);
    if (now > state) report(now % 2 ? { kind: 'lunte', strength: 0.8 } : { kind: 'explosion', strength: 1 });
    return now;
  },
  schranke({ cracked, look }, state, report) {
    if (look !== 'platte') return state;
    if (cracked && !state) report({ kind: 'platte', strength: 0.8 });
    return cracked ? 1 : 0;
  },
  kiste({ body, look }, state, report) {
    if (look !== 'domino' || state || Math.abs(body.getAngle()) < DOMINO_TILT) return state;
    report({ kind: 'domino', strength: 0.8 });
    return 1;
  },
};
