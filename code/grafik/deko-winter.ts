import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import { themeColors } from './farben';
import type { BoxBatch } from './kloetzchen';

/** Verschneite Tannen, Schneemänner, Pinguine und Eisblöcke. */
export function placeWinterProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const leaves = themeColors[level.theme].leaves;
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 1.1) {
    if (Math.abs(x - level.goal[0] - 2) < 3.5) continue;
    const roll = random();
    const z = -2.8 - random() * 3.4;
    const y = heightOnLine(line, x);
    if (roll < 0.24) {
      fir(batch, x, y, z, 0.8 + random() * 0.6, leaves[Math.floor(random() * leaves.length)]);
    } else if (roll < 0.28) {
      snowman(batch, x, y, z);
    } else if (roll < 0.35) {
      penguin(batch, x, y, random() < 0.5 ? -2.4 : z);
    } else if (roll < 0.42) {
      const s = 0.5 + random() * 0.7;
      batch.add(x, y + s * 0.4, z, s * 1.2, s, s, '#a5e3f5');
      batch.add(x + s * 0.5, y + s * 0.25, z + 0.3, s * 0.7, s * 0.6, s * 0.7, '#c9f1fb');
    } else if (roll < 0.52) {
      batch.add(x, y + 0.1, z, 1.4 + random(), 0.36, 1.1, '#ffffff');
    }
  }
}

function fir(batch: BoxBatch, x: number, y: number, z: number, s: number, color: string): void {
  batch.add(x, y + 0.3 * s, z, 0.3 * s, 0.8 * s, 0.3 * s, '#7a4a2c');
  for (let i = 0; i < 3; i++) {
    const w = (1.7 - i * 0.48) * s;
    const h = (0.9 + i * 0.75) * s;
    batch.add(x, y + h, z, w, 0.56 * s, w, color);
    batch.add(x, y + h + 0.32 * s, z, w * 0.86, 0.14 * s, w * 0.86, '#ffffff');
  }
}

function snowman(batch: BoxBatch, x: number, y: number, z: number): void {
  batch.add(x, y + 0.4, z, 0.95, 0.85, 0.95, '#ffffff');
  batch.add(x, y + 1.1, z, 0.7, 0.62, 0.7, '#f4faff');
  batch.add(x, y + 1.65, z, 0.5, 0.46, 0.5, '#ffffff');
  batch.add(x, y + 1.4, z, 0.6, 0.12, 0.6, '#e8413b');
  batch.add(x, y + 1.63, z + 0.32, 0.1, 0.1, 0.24, '#ff8a2b');
  for (const side of [-0.12, 0.12]) batch.add(x + side, y + 1.74, z + 0.26, 0.07, 0.07, 0.04, '#2b2f3a');
  batch.add(x, y + 1.92, z, 0.66, 0.08, 0.66, '#2b2f3a');
  batch.add(x, y + 2.12, z, 0.42, 0.36, 0.42, '#2b2f3a');
}

function penguin(batch: BoxBatch, x: number, y: number, z: number): void {
  batch.add(x, y + 0.42, z, 0.46, 0.66, 0.42, '#2b3245');
  batch.add(x, y + 0.38, z + 0.2, 0.32, 0.5, 0.08, '#ffffff');
  batch.add(x, y + 0.84, z, 0.4, 0.32, 0.38, '#2b3245');
  batch.add(x, y + 0.8, z + 0.24, 0.14, 0.08, 0.16, '#ff9f2e');
  for (const side of [-0.11, 0.11]) {
    batch.add(x + side, y + 0.9, z + 0.2, 0.07, 0.08, 0.03, '#ffffff');
    batch.add(x + side, y + 0.06, z + 0.12, 0.16, 0.08, 0.26, '#ff9f2e');
  }
}

/** Schneebedeckte Gipfel und Iglus. */
export function placeSnowPeaks(batch: BoxBatch, from: number, to: number, random: () => number): void {
  for (let x = from; x < to; x += 15 + random() * 10) {
    const rows = 6 + Math.floor(random() * 4);
    const z = -30 - random() * 4;
    for (let i = 0; i < rows; i++) {
      const snow = i >= rows - 3;
      batch.add(x + (i % 2) * 0.4, -3 + i * 1.9, z, (rows - i) * 2.6, 2, 6, snow ? '#ffffff' : i % 2 ? '#9db8d8' : '#8facd0');
    }
  }
  for (let x = from + 22; x < to; x += 41 + random() * 12) {
    batch.add(x, 0.4, -12, 4.4, 2.2, 3, '#eaf8ff');
    batch.add(x, 1.9, -12, 3.2, 0.9, 2.4, '#ffffff');
    batch.add(x + 2.2, 0.1, -11.6, 1.4, 1.5, 1.6, '#d5eef9');
    batch.add(x + 2.4, -0.1, -10.8, 0.8, 1, 0.1, '#3b5a80');
  }
}
