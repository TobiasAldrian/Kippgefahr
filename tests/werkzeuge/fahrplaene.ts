import type { Part } from '../../code/physik/objekte';
import type { Simulation } from '../../code/physik/simulation';
import { after, drive, driveUntil, fireAbove, fireBelow, fly, GAS, hold, BACK, isLoaded, launchAt, NOTHING, press, swingAt, waitAt, type Phase } from './fahrplan';

const part = (sim: Simulation, kind: Part['kind'], index = 0) => sim.parts.filter((p) => p.kind === kind)[index];
const lit = (index: number) => (sim: Simulation) => part(sim, 'dynamit', index).cracked === true;
const exploded = (index: number) => (sim: Simulation) => part(sim, 'dynamit', index).gone === true;
const bridgeDown = (sim: Simulation) => part(sim, 'klappe').signal === 1;
const ballBeyond = (x: number) => (sim: Simulation) => part(sim, 'kugel').body.getPosition().x > x;
const standsAbove = (y: number) => (sim: Simulation) => sim.vehicle.chassis.getPosition().y > y && !sim.vehicle.airborne;

/** Die Lösung jedes Levels, Abschnitt für Abschnitt. Schlüssel ist die id des Levels. */
export const plans: Record<string, () => Phase[]> = {
  // Heuballen langsam in die Löcher schieben.
  'level-01-lueckenbuesser': () => [drive(4, 38), drive(12, 62), drive(4, 100), drive(9, 200)],
  // Mauer umfahren, Stahlplatte umstoßen, Schrottturm in die Grube schieben, dann langsam unter dem Magneten durch.
  'level-02-platz-da': () => [drive(8, 66), drive(8, 92, { lean: 0.95 }), drive(4, 107, { lean: 0.95 }), drive(8, 200)],
  // Unter den Greifern anhalten und die Melonen fangen.
  'level-03-melonen-express': () => [waitAt(23, after(1.5)), drive(4, 44), waitAt(50, after(1.5)), drive(3.5, 83), drive(6.4, 104), drive(4, 200)],
  // Mit dem Heck auf der Druckplatte warten, bis das Tor offen ist.
  'level-04-raupenbus': () => [drive(7, 70), waitAt(80.6, after(1)), drive(7, 200)],
  'level-05-rabatt-rakete': () => [
    drive(12, 27),
    fly(5, 44),
    drive(12, 66),
    fly(5, 102),
    drive(12, 118),
    fly(4.8, 143, false),
    fly(2.2, 164, false),
    fly(3.5, 187),
    drive(8, 300),
  ],
  'level-06-kanonenclown': () => [
    driveUntil(5, isLoaded),
    fireAbove(43),
    driveUntil(5, isLoaded),
    fireAbove(62),
    driveUntil(5, isLoaded),
    fireBelow(8),
    drive(5, 300),
  ],
  // Den ersten Domino mit der Abrissbirne anstoßen und warten, bis der letzte als Brücke liegt.
  'level-07-dominotag': () => [drive(8, 40), swingAt(56), drive(7, 92), waitAt(94, bridgeDown), drive(7, 300)],
  // Im Graben unter dem Eisdach verstecken und die Kugel vorlassen, sie räumt den Weg frei.
  'level-08-eine-kugel-zu-viel': () => [drive(12, 60), drive(7, 74), waitAt(82.5, ballBeyond(136)), drive(8, 110), drive(14, 136), drive(10, 300)],
  'level-09-kurze-lunte': () => [
    // Anzünden, weglaufen, auf dem Deckel nach oben fliegen.
    driveUntil(5, lit(0)),
    waitAt(31, exploded(0)),
    launchAt(68),
    press(NOTHING, 0.6),
    driveUntil(4, standsAbove(4.6)),
    // Oben ist kein Platz zum Weglaufen: wieder hinunter und noch einmal hoch.
    driveUntil(4, lit(2)),
    hold(BACK, 71),
    waitAt(64, exploded(2)),
    launchAt(68),
    press(NOTHING, 0.6),
    driveUntil(4, standsAbove(4.6)),
    drive(5, 88),
    drive(14, 140),
    launchAt(152),
    press(NOTHING, 0.3),
    drive(8, 300),
  ],
  'level-10-alles-auf-einmal': () => [
    drive(5, 100),
    drive(9, 126, { lean: 0.95 }),
    driveUntil(5, isLoaded),
    fireAbove(45),
    drive(8, 192, { lean: 0.95 }),
    hold(GAS, 258),
    drive(24, 300),
    drive(12, 400),
  ],
};

/** Der Fahrer entscheidet nur alle 0,1 s neu, damit seine Fahrten auch für Menschen machbar sind. */
const DECISION_STEPS = 12;
const MAX_STEPS = 120 * 180;

/** Fährt einen Plan ab. Mit "lag" reagiert der Fahrer so viele Entscheidungen zu spät. */
export function follow(sim: Simulation, plan: Phase[], lag = 0): [step: number, keys: number][] {
  const inputs: [number, number][] = [];
  const pending: number[] = Array(lag).fill(NOTHING);
  let phase = 0;
  let phaseStart = 0;
  let keys = -1;
  while (sim.status === 'faehrt' && sim.steps < MAX_STEPS) {
    if (sim.steps % DECISION_STEPS === 0) {
      while (phase < plan.length && plan[phase].done(sim, (sim.steps - phaseStart) / 120)) {
        phase++;
        phaseStart = sim.steps;
      }
      pending.push(plan[phase]?.keys(sim, (sim.steps - phaseStart) / 120) ?? GAS);
      const next = pending.shift()!;
      if (next !== keys) inputs.push([sim.steps, next]);
      keys = next;
    }
    sim.step({ gas: (keys & GAS) !== 0, back: (keys & BACK) !== 0 });
  }
  return inputs;
}
