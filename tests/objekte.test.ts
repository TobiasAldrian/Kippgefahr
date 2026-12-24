import { expect, test } from 'vitest';
import { vehicleById } from '../code/daten/katalog';
import { Simulation } from '../code/physik/simulation';
import type { LevelData, LevelObject } from '../code/physik/typen';

const NONE = { gas: false, back: false };

function simulate(vehicle: string, objects: LevelObject[], seconds: number, gas = false): Simulation {
  const level: LevelData = {
    format: 1,
    id: 'test-objekte',
    name: '',
    hint: '',
    vehicle,
    theme: 'baustelle',
    start: [0, 1],
    goal: [500, 0],
    killY: -10,
    ground: [{ surface: 'erde', points: [[-50, 0], [600, 0]] }],
    objects,
    checkpoints: [],
    stars: [],
  };
  const sim = new Simulation(level, vehicleById(vehicle));
  for (let i = 0; i < seconds * 120; i++) sim.step({ ...NONE, gas });
  return sim;
}

test('Ladung bleibt im Stand auf dem LKW, neben dem LKW ist sie verloren', () => {
  const onTruck: LevelObject = { type: 'ladung', x: -1, y: 0.68, w: 1.1, h: 0.9, mass: 0.6 };
  expect(simulate('lkw', [onTruck], 4).status).toBe('faehrt');
  expect(simulate('lkw', [onTruck, { ...onTruck, x: -6 }], 2).lossReason).toBe('ladung-verloren');
});

test('Motorwippe folgt genau ihrer Schwingung', () => {
  const seesaw: LevelObject = { type: 'motorwippe', x: 100, y: 5, length: 10, maxAngle: 20, period: 4 };
  const angle = (seconds: number) => (simulate('buggy', [seesaw], seconds).parts[0].body.getAngle() * 180) / Math.PI;
  expect(angle(1)).toBeCloseTo(20, 1);
  expect(angle(3)).toBeCloseTo(-20, 1);
  expect(angle(8)).toBeCloseTo(0, 1);
});

test('Durchfahrt: der Bus passt darunter, gegen einen zu tiefen Balken prallt er', () => {
  const gate = (y: number): LevelObject => ({ type: 'durchfahrt', x: 40, y, ground: 0 });
  expect(simulate('bus', [gate(3.6)], 6, true).vehicle.chassis.getPosition().x).toBeGreaterThan(50);
  expect(simulate('bus', [gate(2)], 6, true).lossReason).toBe('zerstoert');
});
