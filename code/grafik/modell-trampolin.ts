import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

const DEPTH = 3.2;

/** Sprungtuch in einem gepolsterten Rahmen. Der Nullpunkt liegt in der Mitte des Tuchs. */
export function trampolineGeometry({ w, h }: Part): BufferGeometry {
  const boxes: ModelBox[] = [
    [0, h / 2 - 0.06, 0, w - 0.3, 0.12, DEPTH - 0.3, '#2b2f3a'],
    [0, h / 2 - 0.01, 0, w * 0.3, 0.06, DEPTH * 0.34, '#ffd23f'],
    [0, -h * 0.35, 0, w - 0.5, h * 0.4, DEPTH - 0.6, '#1d5fb8'],
  ];
  const n = Math.max(4, Math.round(w / 0.7));
  for (let i = 0; i < n; i++) {
    for (const s of [-1, 1]) boxes.push([-w / 2 + (w / n) * (i + 0.5), h / 2 - 0.1, (s * DEPTH) / 2, w / n, 0.24, 0.3, i % 2 ? '#ffffff' : '#2f7de1']);
  }
  for (const s of [-1, 1]) boxes.push([(s * (w - 0.24)) / 2, h / 2 - 0.1, 0, 0.24, 0.22, DEPTH, '#2f7de1']);
  return buildModel(boxes);
}
