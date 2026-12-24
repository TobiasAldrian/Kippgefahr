import { heightOnLine } from '../physik/bodenform';
import type { LevelData, Vec } from '../physik/typen';
import type { BoxBatch } from './kloetzchen';

const BRIGHT = ['#ff5a36', '#ffd23f', '#3fae49', '#2f7de1', '#ff6fa3', '#7b4fd0'];

/** Wimpelketten, Podeste, Luftballons, Scheinwerfer und Popcornwagen. */
export function placeCircusProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const pick = () => BRIGHT[Math.floor(random() * BRIGHT.length)];
  const end = line[line.length - 1][0];
  const poleStep = 7;
  for (let x = line[0][0] + 1; x + poleStep < end - 1; x += poleStep) pennants(batch, line, x, poleStep, pick);
  for (let x = line[0][0] + 2; x < end - 1.5; x += 1.7) {
    if (Math.abs(x - level.goal[0] - 2) < 3.5) continue;
    const roll = random();
    const z = -2.7 - random() * 2;
    const y = heightOnLine(line, x);
    if (roll < 0.14) {
      const tone = pick();
      batch.add(x, y + 0.25, z, 1.5, 0.6, 1.5, tone);
      batch.add(x, y + 0.6, z, 1.6, 0.12, 1.6, '#ffffff');
      batch.add(x, y + 0.9, z, 1, 0.5, 1, pick());
      batch.add(x, y + 1.2, z, 1.1, 0.12, 1.1, '#ffffff');
    } else if (roll < 0.34) {
      for (let i = 0; i < 3; i++) {
        const h = 1.7 + i * 0.45 + random() * 0.3;
        const bx = x + (i - 1) * 0.42;
        batch.add(bx, y + h / 2, z, 0.04, h, 0.04, '#ffffff');
        batch.add(bx, y + h + 0.2, z, 0.46, 0.54, 0.46, pick());
      }
    } else if (roll < 0.42) {
      batch.add(x, y + 0.9, z, 0.14, 1.9, 0.14, '#4c5563');
      batch.add(x, y + 1.95, z, 0.6, 0.5, 0.5, '#4c5563');
      batch.add(x + 0.34, y + 1.95, z, 0.1, 0.4, 0.4, '#fff3b0');
    } else if (roll < 0.48) {
      popcornCart(batch, x, y, z);
    }
  }
}

function pennants(batch: BoxBatch, line: Vec[], x: number, step: number, pick: () => string): void {
  const z = -5.4;
  const height = 4.2;
  const y0 = heightOnLine(line, x) + height;
  const y1 = heightOnLine(line, x + step) + height;
  batch.add(x, y0 - height / 2, z, 0.2, height + 0.3, 0.2, '#ffffff');
  batch.add(x, y0 + 0.25, z, 0.32, 0.32, 0.32, '#ffd23f');
  const flags = 10;
  for (let i = 1; i < flags; i++) {
    const t = i / flags;
    const sag = 4 * t * (1 - t) * 0.9;
    const y = y0 + (y1 - y0) * t - sag;
    batch.add(x + step * t, y, z, step / flags, 0.05, 0.05, '#ffffff');
    batch.add(x + step * t, y - 0.22, z, 0.4, 0.36, 0.05, pick());
  }
}

function popcornCart(batch: BoxBatch, x: number, y: number, z: number): void {
  batch.add(x, y + 0.65, z, 1.5, 0.8, 1, '#e8413b');
  batch.add(x, y + 1.3, z, 1.3, 0.6, 0.9, '#fff3b0');
  batch.add(x, y + 2.1, z, 1.7, 0.2, 1.2, '#ffffff');
  for (const side of [-0.7, 0.7]) batch.add(x + side, y + 1.5, z, 0.08, 1.2, 0.08, '#ffd23f');
  for (const side of [-0.45, 0.45]) batch.add(x + side, y + 0.2, z + 0.52, 0.44, 0.44, 0.1, '#ffd23f');
}

/** Gestreifte Zelte und ein Riesenrad am Horizont. */
export function placeCircusTents(batch: BoxBatch, from: number, to: number, random: () => number): void {
  for (let x = from; x < to; x += 19 + random() * 8) {
    const z = -20 - random() * 4;
    const w = 9 + random() * 4;
    const [a, b] = random() < 0.5 ? ['#e8413b', '#fff7ea'] : ['#2f7de1', '#ffe9b0'];
    const stripes = 9;
    for (let i = 0; i < stripes; i++) batch.add(x + (i - (stripes - 1) / 2) * (w / stripes), -2, z, w / stripes, 9, 5, i % 2 ? b : a);
    for (let row = 0; row < 5; row++) {
      const rw = w * (1.08 - row * 0.21);
      for (let i = 0; i < stripes; i++) batch.add(x + (i - (stripes - 1) / 2) * (rw / stripes), 2.9 + row * 0.85, z, rw / stripes, 0.86, 5.2 - row, i % 2 ? b : a);
    }
    batch.add(x, 7.8, z, 0.2, 2, 0.2, '#ffffff');
    batch.add(x + 0.7, 8.4, z, 1.3, 0.7, 0.1, '#ffd23f');
  }
  for (let x = from + 34; x < to; x += 74) ferrisWheel(batch, x, 7, -33);
}

function ferrisWheel(batch: BoxBatch, x: number, y: number, z: number): void {
  const r = 7;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    const cx = x + Math.cos(a) * r;
    const cy = y + Math.sin(a) * r;
    batch.add(cx, cy, z, 0.35, (2 * Math.PI * r) / n + 0.2, 0.5, '#ffffff', a);
    if (i % 2 === 0) batch.add(x + (Math.cos(a) * r) / 2, y + (Math.sin(a) * r) / 2, z, r, 0.16, 0.2, '#dfe6ee', a);
    batch.add(cx, cy - 0.9, z + 0.5, 1.3, 1, 1.1, BRIGHT[i % BRIGHT.length]);
  }
  batch.add(x, y, z + 0.4, 1.4, 1.4, 0.8, '#ffd23f');
  batch.add(x - 2.2, y - 6.5, z, 0.5, 14, 0.5, '#ff6fa3', -0.33);
  batch.add(x + 2.2, y - 6.5, z, 0.5, 14, 0.5, '#ff6fa3', 0.33);
}
