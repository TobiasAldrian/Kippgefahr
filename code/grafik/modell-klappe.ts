import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

const DEPTH = 3.3;

/** Umklappbare Brücke. Der Nullpunkt ist das Scharnier, die Oberseite zeigt liegend nach oben. */
export function flapGeometry({ w, h, look }: Part): BufferGeometry {
  return buildModel(look === 'domino' ? dominoBridge(w, h) : steelPlate(w, h));
}

function steelPlate(w: number, h: number): ModelBox[] {
  const boxes: ModelBox[] = [
    [w / 2, -h / 2, 0, w, h, DEPTH - 0.2, '#7f8c9d'],
    [0, -0.1, 0, 0.5, 0.5, DEPTH, '#39404d'],
  ];
  for (const s of [-1, 1]) boxes.push([w / 2, -h / 2, (s * DEPTH) / 2, w, h + 0.1, 0.16, '#5c6675']);
  // Warnstreifen und Querrippen: hier dagegenfahren.
  const n = Math.round(w / 0.85);
  for (let i = 0; i < n; i++) {
    const x = (w / n) * (i + 0.5);
    boxes.push([x, 0, 0, 0.14, 0.08, DEPTH - 0.5, '#aab6c4']);
    boxes.push([x, -h / 2, DEPTH / 2 + 0.09, w / n, 0.2, 0.04, i % 2 ? '#2b2f3a' : '#ffc928']);
  }
  return boxes;
}

function dominoBridge(w: number, h: number): ModelBox[] {
  const boxes: ModelBox[] = [
    [w / 2, -h / 2, 0, w, h, DEPTH, '#fdf8ee'],
    [w / 2, -h / 2, 0, 0.12, h + 0.06, DEPTH + 0.06, '#e8413b'],
  ];
  for (const x of [0.12, 0.26, 0.4, 0.62, 0.86]) {
    boxes.push([x * w, 0, 0, 0.6, 0.06, 0.6, '#2b2f3a'], [x * w, -h / 2, DEPTH / 2, 0.4, h * 0.6, 0.06, '#2b2f3a']);
  }
  return boxes;
}
