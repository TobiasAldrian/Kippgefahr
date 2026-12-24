import { defineConfig } from 'vitest/config';

// "npm run aufzeichnen": sucht für jedes Level eine Fahrt ins Ziel und speichert sie neu.
// Nötig, wenn sich Level, Fahrwerte oder Physik geändert haben.
export default defineConfig({ test: { include: ['tests/werkzeuge/aufzeichnen.ts'], testTimeout: 60_000 } });
