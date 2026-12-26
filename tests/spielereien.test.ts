import { describe, expect, test } from 'vitest';
import { vehicleById } from '../code/daten/katalog';
import type { Input } from '../code/physik/fahrzeug';
import { Simulation } from '../code/physik/simulation';
import type { GroundPoint, LevelData, LevelObject } from '../code/physik/typen';

const GAS: Input = { gas: true, back: false };
const BACK: Input = { gas: false, back: true };
const HOLD: Input = { gas: true, back: true };
const NONE: Input = { gas: false, back: false };

/** Ebene Strecke, auf Wunsch mit Lücken: jede Zahl im Paar ist eine Kante. */
function create(vehicle: string, objects: LevelObject[], gaps: [number, number][] = []): Simulation {
  const edges = [-100, ...gaps.flat(), 600];
  const level: LevelData = {
    format: 1,
    id: 'test',
    name: 'Test',
    hint: '',
    vehicle,
    theme: 'wiese',
    start: [0, 1.5],
    goal: [500, 0],
    killY: -10,
    ground: Array.from({ length: edges.length / 2 }, (_, i) => ({
      surface: 'gras',
      points: [[edges[2 * i], 0, 'ecke'], [edges[2 * i + 1], 0, 'ecke']] as GroundPoint[],
    })),
    objects,
    checkpoints: [],
    stars: [],
  };
  return new Simulation(level, vehicleById(vehicle), undefined, vehicleById);
}

function run(sim: Simulation, seconds: number, input: Input | ((sim: Simulation) => Input)): Simulation {
  for (let i = 0; i < seconds * 120; i++) sim.step(typeof input === 'function' ? input(sim) : input);
  return sim;
}

const x = (sim: Simulation) => sim.vehicle.chassis.getPosition().x;
const y = (sim: Simulation) => sim.vehicle.chassis.getPosition().y;
/** Bis zur Stelle fahren und dort bremsen. */
const stopAfter = (to: number, speed = 5) => (sim: Simulation) => (x(sim) > to ? HOLD : sim.vehicle.forwardSpeed < speed ? GAS : NONE);

describe('Dynamit', () => {
  const crate: LevelObject = { type: 'dynamit', x: 12, y: 0.55, fuse: 2, radius: 6 };
  const rock: LevelObject = { type: 'brocken', x: 14.5, y: 1.5, w: 3, h: 3 };

  test('zerlegt ein Fahrzeug, das nach dem Anzünden stehen bleibt', () => {
    expect(run(create('kleinwagen', [crate, rock]), 8, GAS).lossReason).toBe('zerstoert');
  });

  test('räumt den Brocken weg, wenn man sich rechtzeitig verzieht', () => {
    const sim = create('kleinwagen', [crate, rock]);
    run(sim, 8, (s) => (s.parts[0].cracked ? (x(s) > 2 ? BACK : HOLD) : GAS));
    expect(sim.status).toBe('faehrt');
    expect(sim.parts[0].gone).toBe(true);
    expect(run(sim, 3, GAS).vehicle.chassis.getPosition().x).toBeGreaterThan(20);
  });

  test('unter dem Deckel wirft es das Fahrzeug heil nach oben und lädt nach', () => {
    const lid: LevelObject = { type: 'dynamit', x: 0, y: 0, fuse: 1, radius: 5, throw: [0, 13] };
    const sim = create('kleinwagen', [lid], [[-2, 2]]);
    let highest = 0;
    run(sim, 6, (s) => {
      highest = Math.max(highest, y(s));
      return NONE;
    });
    expect(highest).toBeGreaterThan(5);
    expect(sim.parts[0].signal).toBeGreaterThanOrEqual(2);
    expect(sim.status).toBe('faehrt');
  });
});

test('Kanone: feuert erst beim nächsten Druck auf Gas', () => {
  const sim = create('einrad', [{ type: 'kanone', x: 6, y: 1.2, from: 40, to: 60, period: 4, speed: 16 }]);
  run(sim, 6, GAS);
  expect(sim.vehicle.loaded).toBe(true);
  run(sim, 0.5, NONE);
  run(sim, 0.4, GAS);
  expect(sim.vehicle.loaded).toBe(false);
  expect(y(sim)).toBeGreaterThan(5);
});

test('Trampolin wirft jedes Mal gleich hoch', () => {
  const sim = create('buggy', [{ type: 'trampolin', x: 0, y: 0.4, w: 8, kick: 10 }]);
  const peaks: number[] = [];
  let last = 0;
  run(sim, 8, (s) => {
    const v = s.vehicle.chassis.getLinearVelocity().y;
    if (last > 0 && v <= 0 && y(s) > 3) peaks.push(y(s));
    last = v;
    return NONE;
  });
  expect(peaks.length).toBeGreaterThanOrEqual(3);
  expect(Math.max(...peaks) - Math.min(...peaks)).toBeLessThan(1);
});

test('Heuballen füllt die Grube und trägt danach das Auto', () => {
  const bale: LevelObject = { type: 'kiste', x: 9, y: 0.6, w: 3.1, h: 1.2, mass: 1, look: 'heu' };
  const sim = create('kleinwagen', [bale, { type: 'grube', x: 21.6, y: 0, layers: 1 }], [[20, 23.2]]);
  run(sim, 12, (s) => (s.vehicle.forwardSpeed < 4 ? GAS : NONE));
  expect(sim.parts[1].signal).toBe(1);
  expect(sim.status).toBe('faehrt');
  expect(x(sim)).toBeGreaterThan(25);
});

test('Klappe fällt um, wenn man dagegenfährt, und liegt dann als Brücke', () => {
  const flap: LevelObject = { type: 'klappe', x: 20, y: 0, length: 10.2, angle: 99, mass: 6, look: 'stahl' };
  const sim = run(create('monstertruck', [flap], [[20, 30]]), 7, GAS);
  expect(sim.parts[0].signal).toBe(1);
  expect(sim.status).toBe('faehrt');
  expect(x(sim)).toBeGreaterThan(32);
});

test('Rolltor: offen, solange jemand auf der Platte steht, sonst zu', () => {
  const gate: LevelObject = { type: 'schranke', x: 30, y: 2.5, w: 0.8, h: 5, plate: [10, 0] };
  const height = (sim: Simulation) => sim.parts[0].body.getPosition().y;
  const waiting = run(create('kleinwagen', [gate]), 7, stopAfter(8.6, 4));
  expect(height(waiting)).toBeGreaterThan(7);
  run(waiting, 2, BACK);
  expect(height(waiting)).toBeCloseTo(2.5, 1);
});

describe('Looping', () => {
  const loop: LevelObject = { type: 'looping', x: 40, y: 0, radius: 4 };

  test('mit Schwung geht es einmal rundherum', () => {
    const sim = run(create('raketenauto', [loop]), 5, GAS);
    expect(sim.status).toBe('faehrt');
    expect(sim.parts[0].signal).toBe(1);
    expect(x(sim)).toBeGreaterThan(48);
    expect(sim.vehicle.chassis.getAngle()).toBeGreaterThan(6);
  });

  test('zu langsam kommt man nicht herum', () => {
    const sim = run(create('raketenauto', [loop]), 9, (s) => (s.vehicle.forwardSpeed < 6 ? GAS : NONE));
    expect(sim.parts[0].signal).toBe(0);
  });
});

test('Riesenkugel rollt erst los, wenn das Fahrzeug den Auslöser erreicht', () => {
  const ball: LevelObject = { type: 'kugel', x: -12, y: 3, radius: 3, mass: 40, look: 'schnee', trigger: 5, push: 6 };
  const sim = run(create('kleinwagen', [ball]), 2, NONE);
  expect(sim.parts[0].body.getPosition().x).toBe(-12);
  run(sim, 4, GAS);
  expect(sim.parts[0].body.getPosition().x).toBeGreaterThan(-4);
});

test('mit dem Einkaufswagen kann man fliegen', () => {
  const sim = create('einkaufswagen', [], [[25, 90]]);
  run(sim, 5, (s) => (x(s) < 24 || y(s) < 3 ? GAS : NONE));
  expect(x(sim)).toBeGreaterThan(60);
  expect(y(sim)).toBeGreaterThan(-2);
});
