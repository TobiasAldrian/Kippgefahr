import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import type { BoxBatch } from './kloetzchen';

/** Hütchen, Absperrungen, Bretterstapel und Erdhaufen. */
export function placeSiteProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 1.3) {
    const roll = random();
    const z = -2.6 - random() * 3;
    const y = heightOnLine(line, x);
    if (Math.abs(x - level.goal[0]) < 2) continue;
    if (roll < 0.22) {
      batch.add(x, y + 0.04, z, 0.62, 0.1, 0.62, '#ff6a2b');
      batch.add(x, y + 0.26, z, 0.38, 0.36, 0.38, '#ff6a2b');
      batch.add(x, y + 0.5, z, 0.28, 0.16, 0.28, '#ffffff');
      batch.add(x, y + 0.68, z, 0.18, 0.22, 0.18, '#ff6a2b');
    } else if (roll < 0.36) {
      batch.add(x - 0.6, y + 0.4, z, 0.12, 0.9, 0.12, '#5c6675');
      batch.add(x + 0.6, y + 0.4, z, 0.12, 0.9, 0.12, '#5c6675');
      for (let i = 0; i < 4; i++) batch.add(x - 0.6 + i * 0.4, y + 0.8, z + 0.05, 0.4, 0.3, 0.1, i % 2 ? '#ffffff' : '#e8413b');
    } else if (roll < 0.48) {
      for (let i = 0; i < 3; i++) batch.add(x, y + 0.14 + i * 0.26, z, 1.5 - i * 0.3, 0.24, 1.1, i % 2 ? '#d9a05f' : '#c98d4a');
    } else if (roll < 0.56) {
      const s = 0.8 + random() * 0.6;
      batch.add(x, y + s * 0.3, z, s * 1.8, s * 0.7, s * 1.2, '#b98a5c');
      batch.add(x, y + s * 0.8, z, s, s * 0.5, s * 0.7, '#c79a6b');
    }
  }
}

/** Baukräne am Horizont. */
export function placeCranes(batch: BoxBatch, from: number, to: number, random: () => number): void {
  for (let x = from + 30; x < to; x += 48) addCrane(batch, x + random() * 10, -36);
}

function addCrane(batch: BoxBatch, x: number, z: number): void {
  const color = '#ffc02e';
  const top = 11;
  for (let i = 0; i < 9; i++) batch.add(x, top - 1.6 - i * 1.7, z, 1.1, 1.7, 1.1, i % 2 ? color : '#f0a91e');
  batch.add(x + 4.5, top - 0.4, z, 16, 0.8, 0.9, color);
  batch.add(x - 3.2, top - 1.3, z, 2, 1.8, 1.4, '#6b7787');
  batch.add(x, top + 1, z, 0.8, 2.4, 0.8, '#f0a91e');
  batch.add(x + 9, top - 2.8, z, 0.15, 4.4, 0.15, '#5c6675');
  batch.add(x + 9, top - 5.4, z, 2, 1, 1.4, '#e8413b');
}
