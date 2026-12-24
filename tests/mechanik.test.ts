import { describe, expect, test } from 'vitest';
import { vehicleById } from '../code/daten/katalog';
import type { Input } from '../code/physik/fahrzeug';
import { Simulation } from '../code/physik/simulation';
import type { LevelData, LevelObject, SurfaceType } from '../code/physik/typen';

const GAS: Input = { gas: true, back: false };
const HOLD: Input = { gas: true, back: true };
const NONE: Input = { gas: false, back: false };

function level(vehicle: string, objects: LevelObject[] = [], surface: SurfaceType = 'gras', gap?: [number, number]): LevelData {
  const pieces: [number, number][] = gap ? [[-100, gap[0]], [gap[1], 600]] : [[-100, 600]];
  return {
    format: 1,
    id: 'test',
    name: 'Test',
    hint: '',
    vehicle,
    theme: 'wiese',
    start: [0, 1.5],
    goal: [500, 0],
    killY: -10,
    ground: pieces.map(([a, b]) => ({ surface, points: [[a, 0, 'ecke'], [b, 0, 'ecke']] })),
    objects,
    checkpoints: [],
    stars: [],
  };
}

const create = (data: LevelData) => new Simulation(data, vehicleById(data.vehicle), undefined, vehicleById);

function run(sim: Simulation, seconds: number, input: Input | ((sim: Simulation) => Input)): Simulation {
  for (let i = 0; i < seconds * 120; i++) sim.step(typeof input === 'function' ? input(sim) : input);
  return sim;
}

test('auf Eis kommt man viel langsamer in Fahrt als auf Gras', () => {
  const grass = run(create(level('eisauto')), 2, GAS).vehicle.chassis.getPosition().x;
  const ice = run(create(level('eisauto', [], 'eis')), 2, GAS).vehicle.chassis.getPosition().x;
  expect(ice).toBeLessThan(grass / 2);
});

describe('Bruchbrücke', () => {
  const bridge = (chase?: number): LevelObject => ({ type: 'bruchbruecke', from: [6, 0], to: [26, 0], planks: 10, delay: 0.4, look: 'holz', chase });

  test('trägt, solange man fährt, und stürzt ab, wenn man stehen bleibt', () => {
    expect(run(create(level('kleinwagen', [bridge()], 'gras', [6, 26])), 5, GAS).status).toBe('faehrt');
    const stopping = create(level('kleinwagen', [bridge()], 'gras', [6, 26]));
    run(stopping, 8, (s) => (s.vehicle.chassis.getPosition().x < 11 ? GAS : HOLD));
    expect(stopping.lossReason).toBe('abgestuerzt');
  });

  test('mit "chase" stürzt nach der ersten Berührung die ganze Brücke ein', () => {
    const sim = run(create(level('kleinwagen', [bridge(10)], 'gras', [6, 26])), 6, GAS);
    expect(sim.parts.every((p) => p.body.getPosition().y < -2)).toBe(true);
  });
});

describe('Aufzug', () => {
  test('fährt erst los, wenn jemand darauf steht, und nimmt ihn mit', () => {
    const lift: LevelObject = { type: 'aufzug', x: 0, y: -0.2, w: 7, to: [0, 5.8], speed: 3 };
    const waiting = create({ ...level('kleinwagen', [lift], 'gras', [-3.6, 3.6]), start: [20, 1.5] });
    run(waiting, 3, NONE);
    expect(waiting.parts[0].body.getPosition().y).toBeCloseTo(-0.2, 6);
    const riding = run(create(level('kleinwagen', [lift], 'gras', [-3.6, 3.6])), 5, NONE);
    expect(riding.parts[0].body.getPosition().y).toBeCloseTo(5.8, 3);
    expect(riding.vehicle.chassis.getPosition().y).toBeGreaterThan(6);
  });

  test('pendelt mit "period" von allein zurück zum Anfang', () => {
    const lift: LevelObject = { type: 'aufzug', x: 10, y: 5, w: 6, to: [20, 5], speed: 5, period: 8 };
    const sim = run(create(level('kleinwagen', [lift])), 3, NONE);
    expect(sim.parts[0].body.getPosition().x).toBeCloseTo(20, 3);
    run(sim, 5, NONE);
    expect(sim.parts[0].body.getPosition().x).toBeCloseTo(10, 3);
  });
});

describe('Tor mit Gong', () => {
  const gate: LevelObject = { type: 'tor', x: 24, y: 2.4, w: 0.7, h: 4.8, gong: [22, 3.3] };

  test('bleibt für Fahrzeuge ohne Abrissbirne zu', () => {
    const sim = run(create(level('kleinwagen', [gate])), 4, (s) => (s.vehicle.forwardSpeed < 5 ? GAS : NONE));
    expect(sim.parts[0].body.getPosition().y).toBeCloseTo(2.4, 6);
  });

  test('öffnet sich, wenn die Birne durch eine Vollbremsung den Gong trifft', () => {
    const sim = create(level('kran-auto', [gate]));
    run(sim, 6, (s) => (s.vehicle.chassis.getPosition().x < 11 ? GAS : HOLD));
    expect(sim.parts[0].body.getPosition().y).toBeLessThan(-2);
  });
});

describe('Fahrzeuge', () => {
  test('das Einrad steht von allein, kippt aber bei zu viel Neigung um', () => {
    expect(run(create(level('einrad')), 5, NONE).status).toBe('faehrt');
    const tilted = create(level('einrad'));
    tilted.vehicle.chassis.setAngularVelocity(14);
    expect(run(tilted, 5, NONE).lossReason).toBe('umgekippt');
  });

  test('das Raketenauto schiebt auch in der Luft', () => {
    const sim = create({ ...level('raketenauto'), start: [0, 60] });
    expect(run(sim, 1, GAS).vehicle.chassis.getLinearVelocity().x).toBeGreaterThan(2);
  });

  test('in der Garage wird das Fahrzeug getauscht, das Tempo bleibt', () => {
    const sim = create(level('kleinwagen', [{ type: 'wechsel', x: 12, y: 0, vehicle: 'raketenauto' }]));
    let before = 0;
    while (sim.vehicle.data.id === 'kleinwagen' && sim.steps < 1200) {
      before = sim.vehicle.forwardSpeed;
      sim.step(GAS);
    }
    expect(sim.vehicle.data.id).toBe('raketenauto');
    expect(sim.vehicle.forwardSpeed).toBeCloseTo(before, 0);
    expect(run(sim, 1, GAS).status).toBe('faehrt');
  });
});
