import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { levels, vehicleById } from '../../code/daten/katalog';
import { findRun } from './autopilot';

test.each(levels)('Fahrt aufzeichnen: $id', (level) => {
  const run = findRun(level, vehicleById(level.vehicle), vehicleById);
  expect(run.won, `keine Fahrt gefunden, bester Versuch endet bei ${run.distance.toFixed(0)} m (${run.reason})`).toBe(true);
  writeFileSync(resolve('tests/aufzeichnungen', `${level.id}.json`), `${JSON.stringify(run.recording)}\n`);
});
