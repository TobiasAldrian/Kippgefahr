import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import { themeColors } from './farben';
import type { BoxBatch } from './kloetzchen';

const WALLS = ['#ff9e7a', '#ffd27a', '#8ecff0', '#f7a8c4', '#a8dba0', '#c9b6f2'];

/** Laternen, Haltestellen, Stadtbäume, Bänke und Hydranten. */
export function placeCityProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const leaves = themeColors[level.theme].leaves;
  let step = 0;
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 2) {
    step++;
    if (Math.abs(x - level.goal[0] - 2) < 4) continue;
    const y = heightOnLine(line, x);
    if (step % 6 === 0) {
      batch.add(x, y + 1.9, -2.4, 0.16, 4, 0.16, '#4c5563');
      batch.add(x + 0.4, y + 3.9, -2.4, 1, 0.12, 0.16, '#4c5563');
      batch.add(x + 0.75, y + 3.78, -2.4, 0.42, 0.16, 0.3, '#fff3b0');
      continue;
    }
    const roll = random();
    const z = -3.2 - random() * 2.6;
    if (roll < 0.26) {
      const tone = leaves[Math.floor(random() * leaves.length)];
      batch.add(x, y + 0.2, z, 1, 0.5, 1, '#c9d2dc');
      batch.add(x, y + 1, z, 0.28, 1.4, 0.28, '#8a5a34');
      batch.add(x, y + 2.2, z, 1.5, 1.4, 1.5, tone);
      batch.add(x, y + 3.05, z, 0.9, 0.6, 0.9, tone);
    } else if (roll < 0.36) {
      batch.add(x, y + 0.42, z, 1.5, 0.1, 0.5, '#c98d4a');
      batch.add(x, y + 0.75, z - 0.22, 1.5, 0.4, 0.08, '#c98d4a');
      for (const side of [-0.6, 0.6]) batch.add(x + side, y + 0.2, z, 0.1, 0.44, 0.44, '#4c5563');
    } else if (roll < 0.44) {
      batch.add(x, y + 0.3, z, 0.3, 0.65, 0.3, '#e8413b');
      batch.add(x, y + 0.4, z, 0.5, 0.16, 0.2, '#e8413b');
    } else if (roll < 0.52) {
      busStop(batch, x, y, z);
    }
  }
}

function busStop(batch: BoxBatch, x: number, y: number, z: number): void {
  batch.add(x, y + 2.3, z, 2, 0.14, 1.2, '#e8413b');
  batch.add(x, y + 1.15, z - 0.5, 1.9, 2.2, 0.08, '#c9e8f7');
  for (const side of [-0.9, 0.9]) batch.add(x + side, y + 1.1, z + 0.4, 0.1, 2.3, 0.1, '#4c5563');
  batch.add(x, y + 0.45, z - 0.2, 1.4, 0.1, 0.4, '#c98d4a');
}

/** Bunte Häuserzeile mit Fenstern. */
export function placeSkyline(batch: BoxBatch, from: number, to: number, random: () => number): void {
  for (let x = from; x < to; ) {
    const w = 4 + Math.floor(random() * 3) * 1.4;
    const floors = 3 + Math.floor(random() * 5);
    const z = -13 - random() * 4;
    const base = -8;
    const top = floors * 1.7;
    const color = WALLS[Math.floor(random() * WALLS.length)];
    batch.add(x + w / 2, (base + top) / 2, z, w, top - base, 5, color);
    batch.add(x + w / 2, top + 0.15, z, w + 0.4, 0.4, 5.4, '#ffffff');
    for (let floor = 0; floor < floors; floor++) {
      for (let wx = 0.9; wx < w - 0.5; wx += 1.4) {
        batch.add(x + wx, floor * 1.7 + 0.7, z + 2.5, 0.7, 0.9, 0.12, random() < 0.25 ? '#fff3b0' : '#5f86a8');
      }
    }
    x += w + 0.3 + (random() < 0.25 ? 3 : 0);
  }
}
