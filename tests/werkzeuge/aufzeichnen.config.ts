import { defineConfig } from 'vitest/config';

// "npm run aufzeichnen": fährt für jedes Level den Plan aus fahrplaene.ts und speichert die Eingaben neu.
// Nötig, wenn sich Level, Fahrwerte oder Physik geändert haben.
export default defineConfig({ test: { include: ['tests/werkzeuge/aufzeichnen.ts'], testTimeout: 60_000 } });
