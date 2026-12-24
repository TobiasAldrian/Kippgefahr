import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import { themeColors } from './farben';
import type { BoxBatch } from './kloetzchen';

/** Kakteen, Felsen, Knochen und trockene Büsche. */
export function placeDesertProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const leaves = themeColors[level.theme].leaves;
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 1.2) {
    if (Math.abs(x - level.goal[0] - 2) < 3.5) continue;
    const roll = random();
    const z = -2.6 - random() * 3.6;
    const y = heightOnLine(line, x);
    if (roll < 0.13) {
      const h = 1.6 + random() * 1.5;
      const tone = leaves[Math.floor(random() * leaves.length)];
      batch.add(x, y + h / 2 - 0.1, z, 0.5, h + 0.2, 0.5, tone);
      batch.add(x - 0.5, y + h * 0.45, z, 0.6, 0.3, 0.32, tone);
      batch.add(x - 0.72, y + h * 0.62, z, 0.3, 0.7, 0.32, tone);
      batch.add(x + 0.5, y + h * 0.6, z, 0.6, 0.3, 0.32, tone);
      batch.add(x + 0.72, y + h * 0.75, z, 0.3, 0.6, 0.32, tone);
      if (random() < 0.5) batch.add(x, y + h + 0.08, z, 0.26, 0.2, 0.26, '#ff6fa3');
    } else if (roll < 0.25) {
      const s = 0.5 + random() * 0.9;
      batch.add(x, y + s * 0.25, z, s * 1.7, s * 0.8, s * 1.2, '#c97c4b');
      batch.add(x + s * 0.2, y + s * 0.75, z, s * 0.9, s * 0.5, s * 0.8, '#dc935f');
    } else if (roll < 0.33) {
      for (let i = 0; i < 3; i++) batch.add(x + (i - 1) * 0.2, y + 0.2, z, 0.08, 0.5 - Math.abs(i - 1) * 0.12, 0.08, '#b98a4a');
    } else if (roll < 0.36) {
      batch.add(x, y + 0.2, z, 0.5, 0.36, 0.4, '#fbf4e6');
      batch.add(x + 0.32, y + 0.12, z, 0.24, 0.2, 0.28, '#fbf4e6');
      batch.add(x + 0.05, y + 0.45, z + 0.24, 0.12, 0.3, 0.1, '#e8dcc4');
      batch.add(x + 0.05, y + 0.45, z - 0.24, 0.12, 0.3, 0.1, '#e8dcc4');
    }
  }
}

/** Tafelberge mit Gesteinsschichten. */
export function placeMesas(batch: BoxBatch, from: number, to: number, random: () => number): void {
  const layers = ['#c9693f', '#dd8350', '#c9693f', '#eb9d66'];
  for (let x = from + 10; x < to; x += 24 + random() * 14) {
    const w = 8 + random() * 7;
    const z = -24 - random() * 5;
    layers.forEach((color, i) => batch.add(x + i * 0.3, -1 + i * 2.6, z, w - i * 1.1, 2.7, 6, color));
    batch.add(x, -8, z, w + 2, 11.5, 7, '#b85e38');
  }
}
