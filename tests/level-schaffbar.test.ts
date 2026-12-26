import { describe, expect, test } from 'vitest';
import { levels, vehicleById } from '../code/daten/katalog';
import { inputAt, type Recording } from '../code/physik/aufzeichnung';
import { Simulation } from '../code/physik/simulation';

const recordings = import.meta.glob<Recording>('./aufzeichnungen/*.json', { eager: true, import: 'default' });

function replay(level: (typeof levels)[number], recording: Recording): Simulation {
  const vehicle = vehicleById(level.vehicle);
  const sim = new Simulation(level, vehicle, vehicle.drive, vehicleById);
  const limit = recording.time * 120 + 1200;
  while (sim.status === 'faehrt' && sim.steps < limit) sim.step(inputAt(recording, sim.steps));
  return sim;
}

describe.each(levels)('$id', (level) => {
  const recording = recordings[`./aufzeichnungen/${level.id}.json`];

  test('hat eine Aufzeichnung', () => {
    expect(recording, 'fehlt, mit "npm run aufzeichnen" erstellen').toBeDefined();
  });

  test('ist mit der Aufzeichnung schaffbar', () => {
    const sim = replay(level, recording);
    expect(sim.lossReason).toBeNull();
    expect(sim.status).toBe('geschafft');
    expect(sim.time).toBeCloseTo(recording.time, 2);
  });

  test('ist mit Dauer-Vollgas nicht zu schaffen', () => {
    const vehicle = vehicleById(level.vehicle);
    const sim = new Simulation(level, vehicle, vehicle.drive, vehicleById);
    while (sim.status === 'faehrt' && sim.steps < 60 * 120) sim.step({ gas: true, back: false });
    expect(sim.status).not.toBe('geschafft');
  });
});

test('zu jeder Aufzeichnung gibt es ein Level', () => {
  expect(Object.keys(recordings).sort()).toEqual(levels.map(({ id }) => `./aufzeichnungen/${id}.json`).sort());
});
