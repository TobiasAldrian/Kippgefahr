import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import type { BoxBatch } from './kloetzchen';

const CRYSTALS = ['#4fd0e0', '#b06fe0', '#ff7ac0', '#7dea9a'];

/** Stützbalken mit Laternen, Kristalle, Loren und Fässer. */
export function placeMineProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const pick = () => CRYSTALS[Math.floor(random() * CRYSTALS.length)];
  let step = 0;
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 1.3) {
    step++;
    if (Math.abs(x - level.goal[0] - 2) < 3.5) continue;
    const y = heightOnLine(line, x);
    if (step % 7 === 3) {
      supportFrame(batch, x, y);
      continue;
    }
    const roll = random();
    const z = -2.8 - random() * 3.2;
    if (roll < 0.26) {
      const tone = pick();
      const s = 0.6 + random() * 0.8;
      batch.add(x, y + s * 0.6, z, s * 0.4, s * 1.7, s * 0.4, tone, 0.12);
      batch.add(x + s * 0.4, y + s * 0.35, z + 0.1, s * 0.3, s, s * 0.3, tone, -0.4);
      batch.add(x - s * 0.4, y + s * 0.3, z, s * 0.3, s * 0.9, s * 0.3, tone, 0.5);
    } else if (roll < 0.44) {
      const s = 0.6 + random() * 0.9;
      batch.add(x, y + s * 0.3, z, s * 1.6, s * 0.9, s * 1.2, '#6f6488');
      batch.add(x + s * 0.3, y + s * 0.85, z, s * 0.8, s * 0.5, s * 0.7, '#82769d');
    } else if (roll < 0.5) {
      mineCart(batch, x, y, z, pick());
    } else if (roll < 0.57) {
      batch.add(x, y + 0.4, z, 0.6, 0.85, 0.6, '#8a5a34');
      for (const h of [0.2, 0.62]) batch.add(x, y + h, z, 0.66, 0.1, 0.66, '#4c5563');
    }
  }
}

function supportFrame(batch: BoxBatch, x: number, y: number): void {
  const z = -2.6;
  batch.add(x, y + 2, z, 0.36, 4.2, 0.36, '#8a5a34');
  batch.add(x, y + 2, z - 3.4, 0.36, 4.2, 0.36, '#7a4a22');
  batch.add(x, y + 4.2, z - 1.7, 0.5, 0.4, 4.4, '#a56c3e');
  batch.add(x, y + 3.5, z + 0.36, 0.06, 0.6, 0.06, '#4c5563');
  batch.add(x, y + 3.05, z + 0.36, 0.34, 0.42, 0.34, '#ffe27a');
  batch.add(x, y + 3.3, z + 0.36, 0.42, 0.1, 0.42, '#4c5563');
}

function mineCart(batch: BoxBatch, x: number, y: number, z: number, gem: string): void {
  batch.add(x, y + 0.7, z, 1.5, 0.75, 1, '#5c6675');
  batch.add(x, y + 1.1, z, 1.64, 0.12, 1.14, '#8b97a6');
  batch.add(x - 0.25, y + 1.25, z, 0.5, 0.42, 0.6, gem);
  batch.add(x + 0.35, y + 1.2, z, 0.44, 0.34, 0.5, gem);
  for (const side of [-0.45, 0.45]) batch.add(x + side, y + 0.22, z + 0.5, 0.42, 0.42, 0.12, '#2b2f3a');
}

/** Felssäulen, Tropfsteine und leuchtende Kristalladern im Dunkeln. */
export function placeCavern(batch: BoxBatch, from: number, to: number, random: () => number): void {
  for (let x = from; x < to; x += 8 + random() * 8) {
    const z = -16 - random() * 12;
    const w = 2 + random() * 3;
    const tone = random() < 0.5 ? '#4a3d6e' : '#54467a';
    if (random() < 0.45) {
      batch.add(x, 8, z, w, 44, 4, tone);
      batch.add(x, 2, z, w + 1.6, 3, 4.6, '#5f5188');
    } else {
      const length = 6 + random() * 9;
      for (let i = 0; i < 4; i++) batch.add(x, 32 - (i + 0.5) * (length / 2), z, w * (1 - i * 0.22), length / 2 + 0.2, 3 - i * 0.5, tone);
    }
    if (random() < 0.6) {
      const gem = CRYSTALS[Math.floor(random() * CRYSTALS.length)];
      const y = 1 + random() * 10;
      for (let i = 0; i < 3; i++) batch.add(x + (i - 1) * 0.7, y + i * 0.4, z + 2.4, 0.5, 1.8 - Math.abs(i - 1) * 0.6, 0.6, gem, (1 - i) * 0.35);
    }
  }
}
