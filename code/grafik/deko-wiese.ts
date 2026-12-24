import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import { themeColors } from './farben';
import type { BoxBatch } from './kloetzchen';

/** Bäume, Büsche, Steine und Blumen. */
export function plantMeadow(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const leaves = themeColors[level.theme].leaves;
  const pick = (list: string[]) => list[Math.floor(random() * list.length)];
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 0.7) {
    const roll = random();
    const back = -2.6 - random() * 3.8;
    const y = heightOnLine(line, x);
    if (roll < 0.1) {
      const h = 1.2 + random() * 1.2;
      const size = 1.4 + random() * 0.8;
      const tone = pick(leaves);
      batch.add(x, y + h / 2 - 0.2, back, 0.4, h + 0.4, 0.4, '#8a5a34');
      batch.add(x, y + h + size * 0.35, back, size, size * 0.8, size, tone);
      batch.add(x + 0.1, y + h + size * 0.95, back, size * 0.6, size * 0.5, size * 0.6, tone);
    } else if (roll < 0.2) {
      const s = 0.5 + random() * 0.5;
      batch.add(x, y + s * 0.3, back, s * 1.5, s * 0.9, s, pick(leaves));
    } else if (roll < 0.25) {
      const s = 0.4 + random() * 0.5;
      batch.add(x, y + s * 0.25, back, s * 1.3, s * 0.8, s, '#a9b4bf');
    } else if (roll < 0.62) {
      const z = random() < 0.4 ? 1.35 : back;
      batch.add(x, y + 0.13, z, 0.08, 0.34, 0.08, '#4fa52a');
      batch.add(x, y + 0.34, z, 0.2, 0.16, 0.2, pick(['#ffffff', '#ffd23f', '#ff6fa3', '#ff5a36']));
    }
  }
}
