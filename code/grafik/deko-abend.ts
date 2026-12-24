import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import { themeColors } from './farben';
import type { BoxBatch } from './kloetzchen';

/** Lichterketten, Laternen, runde Bäume und Zuschauer mit Fähnchen. */
export function placeFestivalProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const leaves = themeColors[level.theme].leaves;
  const shirts = ['#ff5a36', '#ffd23f', '#3fae49', '#2f7de1', '#ff6fa3', '#ffffff'];
  const pick = (list: string[]) => list[Math.floor(random() * list.length)];
  const end = line[line.length - 1][0];
  for (let x = line[0][0] + 1; x + 8 < end - 1; x += 8) lightChain(batch, line, x, 8);
  for (let x = line[0][0] + 1.5; x < end - 1; x += 1.1) {
    if (Math.abs(x - level.goal[0] - 2) < 3.2) continue;
    const roll = random();
    const z = -2.7 - random() * 2.2;
    const y = heightOnLine(line, x);
    if (roll < 0.1) {
      const h = 1.3 + random();
      const tone = pick(leaves);
      batch.add(x, y + h / 2, z - 1.4, 0.36, h + 0.3, 0.36, '#6b4a3a');
      batch.add(x, y + h + 0.6, z - 1.4, 1.7, 1.4, 1.7, tone);
      batch.add(x, y + h + 1.5, z - 1.4, 1, 0.6, 1, tone);
    } else if (roll < 0.3) {
      const shirt = pick(shirts);
      batch.add(x, y + 0.24, z, 0.32, 0.5, 0.28, '#3b4a78');
      batch.add(x, y + 0.72, z, 0.42, 0.5, 0.34, shirt);
      batch.add(x, y + 1.14, z, 0.32, 0.32, 0.32, pick(['#f3c59b', '#c98d5a', '#8a5a3c', '#ffe0c2']));
      if (random() < 0.5) {
        batch.add(x + 0.3, y + 1.2, z, 0.05, 0.9, 0.05, '#ffffff');
        batch.add(x + 0.5, y + 1.5, z, 0.4, 0.28, 0.04, pick(shirts));
      }
    } else if (roll < 0.38) {
      const s = 0.5 + random() * 0.4;
      batch.add(x, y + s * 0.3, z, s * 1.6, s * 0.9, s, pick(leaves));
    }
  }
}

function lightChain(batch: BoxBatch, line: Vec[], x: number, step: number): void {
  const z = -5;
  const height = 4;
  const y0 = heightOnLine(line, x) + height;
  const y1 = heightOnLine(line, x + step) + height;
  batch.add(x, y0 - height / 2, z, 0.18, height + 0.2, 0.18, '#4a3f66');
  const bulbs = 9;
  for (let i = 1; i < bulbs; i++) {
    const t = i / bulbs;
    const y = y0 + (y1 - y0) * t - 4 * t * (1 - t);
    batch.add(x + step * t, y, z, step / bulbs, 0.05, 0.05, '#4a3f66');
    batch.add(x + step * t, y - 0.18, z, 0.24, 0.28, 0.24, i % 2 ? '#fff3b0' : '#ffb15a');
  }
}

/** Stadt mit beleuchteten Fenstern vor der untergehenden Sonne. */
export function placeEveningSkyline(batch: BoxBatch, from: number, to: number, random: () => number): void {
  for (let x = from; x < to; ) {
    const w = 3 + Math.floor(random() * 3) * 1.2;
    const floors = 3 + Math.floor(random() * 7);
    const z = -21 - random() * 3;
    batch.add(x + w / 2, floors * 0.75 - 5, z, w, floors * 1.5 + 10, 4, random() < 0.5 ? '#6a4f94' : '#7c5aa3');
    for (let floor = 0; floor < floors; floor++) {
      for (let wx = 0.7; wx < w - 0.3; wx += 1.1) {
        if (random() < 0.6) batch.add(x + wx, floor * 1.5 + 0.6, z + 2, 0.5, 0.7, 0.1, random() < 0.8 ? '#ffd98a' : '#ff9f6b');
      }
    }
    x += w + (random() < 0.3 ? 4 : 0.4);
  }
  for (let x = from + 50; x < to; x += 95) {
    for (let i = -6; i <= 6; i++) {
      const h = 2 * Math.sqrt(49 - i * i);
      batch.add(x + i, 9, -47, 1.02, h, 1, '#ffe08a');
    }
  }
}
