import { describe, expect, test } from 'vitest';
import { vehicleById } from '../code/daten/katalog';
import { smoothGround } from '../code/physik/bodenform';
import { atan2, cos, sin } from '../code/physik/mathe';
import type { Input } from '../code/physik/fahrzeug';
import { Simulation } from '../code/physik/simulation';
import type { LevelData } from '../code/physik/typen';

const flat: LevelData = {
  format: 1,
  id: 'test-ebene',
  name: 'Ebene',
  hint: '',
  vehicle: 'kleinwagen',
  theme: 'wiese',
  start: [0, 1],
  goal: [500, 0],
  killY: -10,
  ground: [{ surface: 'gras', points: [[-100, 0], [600, 0]] }],
  objects: [],
  checkpoints: [],
  stars: [],
};
const car = vehicleById('kleinwagen');
const GAS: Input = { gas: true, back: false };
const BACK: Input = { gas: false, back: true };
const NONE: Input = { gas: false, back: false };

function run(level: LevelData, input: Input, seconds: number): Simulation {
  const sim = new Simulation(level, car);
  for (let i = 0; i < seconds * 120; i++) sim.step(input);
  return sim;
}

describe('Fahren', () => {
  test('Gas fährt vorwärts bis zum Höchsttempo, Rückwärts fährt zurück', () => {
    expect(run(flat, GAS, 4).vehicle.forwardSpeed).toBeCloseTo(car.drive.topSpeed, 0);
    expect(run(flat, BACK, 3).vehicle.forwardSpeed).toBeCloseTo(-car.drive.reverseSpeed, 0);
  });

  test('steht ohne Eingabe ruhig', () => {
    const sim = run(flat, NONE, 3);
    expect(Math.abs(sim.vehicle.chassis.getPosition().x)).toBeLessThan(0.02);
    expect(sim.time).toBe(0);
  });

  test('in der Luft hebt Gas die Nase und Rückwärts senkt sie', () => {
    const high: LevelData = { ...flat, start: [0, 40] };
    expect(run(high, GAS, 0.6).vehicle.chassis.getAngle()).toBeGreaterThan(0.4);
    expect(run(high, BACK, 0.6).vehicle.chassis.getAngle()).toBeLessThan(-0.4);
  });
});

describe('Verloren', () => {
  test('Absturz', () => {
    const sim = run({ ...flat, ground: [{ surface: 'gras', points: [[-20, 0], [10, 0]] }] }, GAS, 6);
    expect(sim.lossReason).toBe('abgestuerzt');
  });

  test('auf dem Dach liegen', () => {
    const sim = new Simulation(flat, car);
    // Auto auf den Kopf stellen: Aufbau und Räder um den Mittelpunkt drehen.
    const center = sim.vehicle.chassis.getPosition().clone();
    for (const body of [sim.vehicle.chassis, ...sim.vehicle.wheels.map((w) => w.body)]) {
      const p = body.getPosition();
      body.setTransform({ x: 2 * center.x - p.x, y: 2.2 + center.y - p.y }, Math.PI);
    }
    for (let i = 0; i < 120 * 4; i++) sim.step(NONE);
    expect(sim.lossReason).toBe('umgekippt');
  });
});

test('Bodenglättung: gerade Stücke bleiben gerade, Ecken bleiben Ecken', () => {
  const line = smoothGround([[0, 0], [10, 0], [20, 4], [30, 4, 'ecke'], [30, 0, 'ecke'], [40, 0]]);
  expect(line.filter(([x]) => x <= 10).every(([, y]) => y === 0)).toBe(true);
  expect(Math.max(...line.map(([, y]) => y))).toBe(4);
  expect(line).toContainEqual([30, 4]);
  expect(line).toContainEqual([30, 0]);
});

test('eigene Winkelfunktionen stimmen auf mindestens 14 Stellen', () => {
  for (let i = -500; i <= 500; i++) {
    const a = i * 0.0371;
    expect(sin(a) ** 2 + cos(a) ** 2).toBeCloseTo(1, 14);
    expect(atan2(sin(a), cos(a))).toBeCloseTo(a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), 13);
  }
  expect(sin(Math.PI / 6)).toBeCloseTo(0.5, 14);
  expect(cos(Math.PI / 3)).toBeCloseTo(0.5, 14);
  expect(atan2(1, 1)).toBeCloseTo(Math.PI / 4, 14);
});
