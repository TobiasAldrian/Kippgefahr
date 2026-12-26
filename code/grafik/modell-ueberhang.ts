import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

const COLORS: Record<string, [main: string, dark: string, light: string]> = {
  eisblock: ['#9adcf2', '#78c3e0', '#cdf2fc'],
  mauer: ['#8a7fb0', '#766b9d', '#a095c4'],
  sandstein: ['#e0935a', '#c87a45', '#f0ad75'],
};

/** Hängender Klotz mit Warnkante: Wer zu hoch springt, stößt dagegen. */
export function overhangGeometry({ w, h, look }: Part): BufferGeometry {
  const ice = look === 'eisblock';
  const [main, dark, light] = COLORS[look!] ?? COLORS.mauer;
  const boxes: ModelBox[] = [[0, 0.15, -1.6, w, h - 0.3, 6, main]];
  for (let row = 0; row * 1.2 < h - 1.6; row++) {
    const y = -h / 2 + 1.1 + row * 1.2;
    const shift = row % 2 ? 0.8 : -0.5;
    boxes.push([shift, y, 1.4, w * 0.36, 0.8, 0.12, row % 2 ? dark : light]);
  }
  const n = Math.max(4, Math.round(w / 0.6));
  for (let i = 0; i < n; i++) boxes.push([-w / 2 + (w / n) * (i + 0.5), -h / 2 + 0.2, -1.55, w / n, 0.4, 6.2, i % 2 ? '#ffffff' : '#e8413b']);
  if (ice) for (let i = 0; i < 4; i++) boxes.push([-w * 0.36 + i * w * 0.24, -h / 2 - 0.12, 1, 0.16, 0.3 + (i % 2) * 0.16, 0.16, light]);
  return buildModel(boxes);
}
