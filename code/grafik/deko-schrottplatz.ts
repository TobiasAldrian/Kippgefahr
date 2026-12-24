import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import type { BoxBatch } from './kloetzchen';

/** Blasser als die befahrbaren Wracks, damit man beides nicht verwechselt. */
const PAINT = ['#c08d80', '#8ba0b8', '#c9b382', '#94ab91', '#b0b6bd', '#a893ae', '#c4a085'];

/** Gestapelte Wracks, Reifenstapel, Ölfässer und Wellblechzaun. */
export function placeScrapProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const pick = () => PAINT[Math.floor(random() * PAINT.length)];
  const end = line[line.length - 1][0];
  for (let x = line[0][0] + 1; x < end - 1; x += 1.5) {
    const y = heightOnLine(line, x);
    // Zaun ganz hinten, aus versetzten Blechen.
    batch.add(x, y + 1, -6.6, 1.46, 2.2 + random() * 0.3, 0.12, random() < 0.5 ? '#9aa7b5' : '#b3714a');
    if (Math.abs(x - level.goal[0]) < 3) continue;
    const roll = random();
    const z = -4.4 - random() * 1.4;
    if (roll < 0.22) {
      const count = 1 + Math.floor(random() * 3);
      for (let i = 0; i < count; i++) wreck(batch, x + (random() - 0.5) * 0.5, y + 0.45 + i * 0.85, z, pick());
    } else if (roll < 0.42) {
      const count = 2 + Math.floor(random() * 3);
      for (let i = 0; i < count; i++) batch.add(x + (random() - 0.5) * 0.12, y + 0.14 + i * 0.27, z, 0.95, 0.25, 0.95, i % 2 ? '#3a404d' : '#2b2f3a');
    } else if (roll < 0.56) {
      const tone = random() < 0.5 ? '#6f97c4' : '#c47a70';
      batch.add(x, y + 0.45, z, 0.62, 0.95, 0.62, tone);
      batch.add(x, y + 0.45, z, 0.66, 0.1, 0.66, '#dfe3e8');
    }
  }
}

function wreck(batch: BoxBatch, x: number, y: number, z: number, color: string): void {
  batch.add(x, y - 0.12, z, 2.6, 0.42, 1.5, color);
  batch.add(x - 0.1, y + 0.22, z, 1.6, 0.34, 1.36, color);
  batch.add(x - 0.1, y + 0.2, z + 0.65, 1.2, 0.2, 0.1, '#a8d8ef');
  for (const side of [-0.85, 0.85]) batch.add(x + side, y - 0.28, z + 0.7, 0.46, 0.32, 0.16, '#22262f');
}

/** Schrottberge und ein Magnetkran am Horizont. */
export function placeScrapHeaps(batch: BoxBatch, from: number, to: number, random: () => number): void {
  for (let x = from; x < to; x += 9) {
    const height = 2 + Math.floor(random() * 5);
    for (let row = 0; row < height; row++) {
      for (let i = 0; i < height - row; i++) {
        if (random() < 0.15) continue;
        batch.add(x + (i - (height - row) / 2) * 2.7 + random() * 0.6, -0.5 + row * 1.15, -19 - random() * 2, 2.6, 1.1, 1.8, PAINT[Math.floor(random() * PAINT.length)]);
      }
    }
  }
  for (let x = from + 40; x < to; x += 62) {
    for (let i = 0; i < 8; i++) batch.add(x, i * 1.6, -26, 1.2, 1.6, 1.2, i % 2 ? '#c98a72' : '#bd7d66');
    batch.add(x + 4, 12.6, -26, 14, 0.8, 1, '#c98a72');
    batch.add(x + 10, 9.6, -26, 0.16, 5.4, 0.16, '#7d8593');
    batch.add(x + 10, 6.7, -26, 2.2, 0.6, 2.2, '#7d8593');
    batch.add(x + 10, 5.9, -26, 2.6, 1, 1.6, '#8ba0b8');
  }
}
