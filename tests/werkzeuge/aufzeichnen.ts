import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { levels, vehicleById } from '../../code/daten/katalog';
import type { Recording } from '../../code/physik/aufzeichnung';
import { Simulation } from '../../code/physik/simulation';
import { follow, plans } from './fahrplaene';

/** So viele Entscheidungen (je 0,1 s) darf man zu spät reagieren und trotzdem ankommen. */
const LAGS = [0, 1, 2];

test.each(levels)('Fahrt aufzeichnen: $id', (level) => {
  const plan = plans[level.id];
  expect(plan, 'fehlt in fahrplaene.ts').toBeDefined();
  const runs = LAGS.map((lag) => {
    const vehicle = vehicleById(level.vehicle);
    const sim = new Simulation(level, vehicle, vehicle.drive, vehicleById);
    const inputs = follow(sim, plan(), lag);
    return { lag, sim, inputs };
  });
  for (const { lag, sim } of runs) {
    const x = sim.vehicle.chassis.getPosition().x.toFixed(0);
    console.log(`${level.id}, ${lag * 0.1} s zu spät: ${sim.status} ${sim.lossReason ?? ''} bei ${x} m nach ${sim.time.toFixed(1)} s`);
  }
  const won = runs.find(({ sim }) => sim.status === 'geschafft');
  expect(won, 'der Fahrplan führt nicht ins Ziel').toBeDefined();
  const recording: Recording = { format: 1, level: level.id, time: Math.round(won!.sim.time * 1000) / 1000, inputs: won!.inputs };
  writeFileSync(resolve('tests/aufzeichnungen', `${level.id}.json`), `${JSON.stringify(recording)}\n`);
});
